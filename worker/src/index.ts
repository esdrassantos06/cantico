import { Pool, type PoolClient } from "pg";
import { z } from "zod";
import { createDatabaseSslConfig, stripSslModeFromUrl } from "./db-ssl.js";
import { logWorker } from "./logger.js";
import { sendNotification, setVapidDetails } from "./push.js";
import {
  buildNotificationPayload,
  buildOrganizationNotificationPayload,
  buildRehearsalNotificationPayload,
  buildSetlistNotificationPayload,
  buildSubstitutionNotificationPayload,
  computeBackoffSeconds,
  isSubscriptionGone,
  type WorkerNotificationType,
} from "./notifications.js";
import { cleanupRetainedData } from "./retention.js";

const workerEnvSchema = z.object({
  DATABASE_URL: z
    .url()
    .refine(
      (url) => url.startsWith("postgres://") || url.startsWith("postgresql://"),
    ),
  DATABASE_SSL: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  DATABASE_SSL_CA: z.string().optional(),
  DATABASE_SSL_REJECT_UNAUTHORIZED: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
  APP_TIMEZONE: z.string().min(1).default("Europe/Lisbon"),
  NOTIFICATION_RETENTION_DAYS: z.coerce
    .number()
    .int()
    .min(1)
    .max(3650)
    .default(90),
  AUDIT_RETENTION_DAYS: z.coerce.number().int().min(1).max(3650).default(365),
  WORKER_BATCH_SIZE: z.coerce.number().int().min(1).max(200).default(50),
  WORKER_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(20).default(5),
  WORKER_LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().optional(),
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().optional(),
});

type JobRow = {
  id: string;
  event_id: string | null;
  rehearsal_id: string | null;
  organization_id: string | null;
  user_id: string;
  notification_type: WorkerNotificationType;
  subject_user_id: string | null;
  attempts: number;
};

type RehearsalRow = {
  status: string;
  name: string;
  kind: string;
  date: string | null;
  weekday: number | null;
  start_time: string;
  cancelled_at: string | null;
  replaces_rehearsal_id: string | null;
  replaces_name: string | null;
};

type EventRow = {
  organization_id: string;
  suborganization_id: string | null;
  status: string;
  name: string;
  event_date: string;
  minister_id: string | null;
  subject_name: string | null;
};

type SubscriptionRow = {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
};

async function claimJobs(pool: Pool, batchSize: number): Promise<JobRow[]> {
  const client: PoolClient = await pool.connect();
  try {
    await client.query("BEGIN");
    const selected = await client.query<{ id: string }>(
      `SELECT id
       FROM notification_job
       WHERE status = 'pending'
         AND scheduled_at <= now()
         AND (next_attempt_at IS NULL OR next_attempt_at <= now())
       ORDER BY scheduled_at ASC
       LIMIT $1
       FOR UPDATE SKIP LOCKED`,
      [batchSize],
    );
    const ids = selected.rows.map((row) => row.id);
    if (ids.length === 0) {
      await client.query("COMMIT");
      return [];
    }
    const updated = await client.query<JobRow>(
      `UPDATE notification_job
       SET status = 'processing', locked_at = now(), updated_at = now()
       WHERE id = ANY($1::uuid[])
       RETURNING id, event_id, rehearsal_id, organization_id, user_id, notification_type, subject_user_id, attempts`,
      [ids],
    );
    await client.query("COMMIT");
    return updated.rows;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function completeJob(
  pool: Pool,
  job: JobRow,
  status: "sent" | "skipped" | "cancelled",
  errorMessage?: string,
): Promise<void> {
  await pool.query(
    `UPDATE notification_job
     SET status = $2,
         attempts = attempts + 1,
         locked_at = NULL,
         next_attempt_at = NULL,
         sent_at = CASE WHEN $2 = 'sent' THEN now() ELSE sent_at END,
         error_message = $3,
         updated_at = now()
     WHERE id = $1`,
    [job.id, status, errorMessage ?? null],
  );
}

async function retryOrFailJob(
  pool: Pool,
  job: JobRow,
  maxAttempts: number,
  errorMessage: string,
): Promise<"pending" | "failed"> {
  const attempts = job.attempts + 1;
  const exhausted = attempts >= maxAttempts;
  const status = exhausted ? "failed" : "pending";
  await pool.query(
    `UPDATE notification_job
     SET status = $2,
         attempts = $3,
         locked_at = NULL,
         next_attempt_at = CASE WHEN $2 = 'pending' THEN now() + make_interval(secs => $4) ELSE NULL END,
         error_message = $5,
         updated_at = now()
     WHERE id = $1`,
    [
      job.id,
      status,
      attempts,
      computeBackoffSeconds(job.attempts),
      errorMessage,
    ],
  );
  return status;
}

function todayInTimeZone(timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

async function processJob(
  pool: Pool,
  job: JobRow,
  maxAttempts: number,
  timeZone: string,
): Promise<string> {
  const isRehearsal =
    job.notification_type === "rehearsal_created" ||
    job.notification_type === "rehearsal_replaced" ||
    job.notification_type === "rehearsal_updated" ||
    job.notification_type === "rehearsal_cancelled" ||
    job.notification_type === "rehearsal_reminder_24h";
  const isAvailability =
    job.notification_type === "member_unavailable" ||
    job.notification_type === "member_available";
  const isSetlistRequested =
    job.notification_type === "setlist_review_requested";
  const isSetlistDecision =
    job.notification_type === "setlist_review_approved" ||
    job.notification_type === "setlist_review_rejected";
  const isOrganizationNotification =
    job.notification_type === "song_suggestion_created" ||
    job.notification_type === "song_suggestion_added" ||
    job.notification_type === "song_suggestion_removed" ||
    job.notification_type === "member_approval_requested";
  const isSubstituted = job.notification_type === "member_substituted";
  const isMeetingSummary = job.notification_type === "event_meeting_summary";
  const isCancellation = job.notification_type === "event_cancelled";

  if (isOrganizationNotification) {
    const organization = job.organization_id
      ? await pool.query<{ name: string }>(
          `SELECT name FROM organization WHERE id = $1`,
          [job.organization_id],
        )
      : null;
    const organizationName = organization?.rows[0]?.name;
    const recipient = organization?.rows[0]
      ? await pool.query<{ allowed: boolean }>(
          `SELECT (
             EXISTS (
               SELECT 1 FROM organization_member om
               WHERE om.user_id = $1
                 AND om.organization_id = $2
                 ${
                   job.notification_type === "song_suggestion_added" ||
                   job.notification_type === "song_suggestion_removed"
                     ? ""
                     : "AND om.role IN ('master', 'admin', 'leader')"
                 }
             )
             OR EXISTS (
               SELECT 1 FROM "user" u
               WHERE u.id = $1 AND u.is_master_admin = true
             )
           ) AS allowed`,
          [job.user_id, job.organization_id],
        )
      : null;
    if (!organizationName || !recipient?.rows[0]?.allowed) {
      await completeJob(
        pool,
        job,
        "cancelled",
        "Destinatário não autorizado ou organização inválida",
      );
      return "cancelled";
    }
    const subscriptions = await pool.query<SubscriptionRow>(
      `SELECT id, endpoint, p256dh, auth
       FROM push_subscription
       WHERE user_id = $1 AND revoked_at IS NULL`,
      [job.user_id],
    );
    if (subscriptions.rows.length === 0) {
      await completeJob(pool, job, "skipped");
      return "skipped";
    }
    const payload = buildOrganizationNotificationPayload(
      job.notification_type as
        | "song_suggestion_created"
        | "song_suggestion_added"
        | "song_suggestion_removed"
        | "member_approval_requested",
      organizationName,
    );
    let orgSent = 0;
    let orgFailed = 0;
    let orgError = "";
    for (const subscription of subscriptions.rows) {
      try {
        await sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          JSON.stringify(payload),
          { TTL: 3600 },
        );
        orgSent += 1;
        await pool.query(
          "UPDATE push_subscription SET last_used_at = now(), updated_at = now() WHERE id = $1",
          [subscription.id],
        );
        await pool.query(
          `INSERT INTO notification_log
           (user_id, event_id, rehearsal_id, notification_type, subscription_id, status, sent_at)
           VALUES ($1, $2, $3, $4, $5, 'sent', now())`,
          [
            job.user_id,
            job.event_id,
            job.rehearsal_id,
            job.notification_type,
            subscription.id,
          ],
        );
      } catch (caught) {
        orgFailed += 1;
        const statusCode =
          typeof caught === "object" &&
          caught !== null &&
          "statusCode" in caught
            ? Number((caught as { statusCode?: unknown }).statusCode)
            : undefined;
        orgError = `Push delivery failed (status ${statusCode ?? "unknown"})`;
        if (isSubscriptionGone(statusCode)) {
          await pool.query(
            "UPDATE push_subscription SET revoked_at = now(), updated_at = now() WHERE id = $1",
            [subscription.id],
          );
        }
        await pool.query(
          `INSERT INTO notification_log
           (user_id, event_id, rehearsal_id, notification_type, subscription_id, status, error_message)
           VALUES ($1, $2, $3, $4, $5, 'failed', $6)`,
          [
            job.user_id,
            job.event_id,
            job.rehearsal_id,
            job.notification_type,
            subscription.id,
            orgError,
          ],
        );
      }
    }
    if (orgSent > 0 || orgFailed === 0) {
      await completeJob(pool, job, "sent");
      return "sent";
    }
    return retryOrFailJob(pool, job, maxAttempts, orgError);
  }

  if (isRehearsal) {
    const detail = await pool.query<RehearsalRow>(
      `SELECT r.cancelled_at::text AS cancelled_at,
              r.name,
              r.kind,
              to_char(r.date, 'YYYY-MM-DD') AS date,
              r.weekday,
              r.start_time,
              r.replaces_rehearsal_id,
              replaced.name AS replaces_name
       FROM rehearsal r
       LEFT JOIN rehearsal replaced ON replaced.id = r.replaces_rehearsal_id
       WHERE r.id = $1`,
      [job.rehearsal_id],
    );
    const item = detail.rows[0];
    const participant = item
      ? await pool.query<{ allowed: boolean }>(
          `SELECT (
             EXISTS (
               SELECT 1 FROM rehearsal r
               JOIN organization_member om
                 ON om.organization_id = COALESCE(r.suborganization_id, r.organization_id)
               WHERE r.id = $1 AND om.user_id = $2
             )
             OR EXISTS (
               SELECT 1 FROM "user" u
               WHERE u.id = $2 AND u.is_master_admin = true
             )
           ) AS allowed`,
          [job.rehearsal_id, job.user_id],
        )
      : null;
    const cancelled = Boolean(item?.cancelled_at);
    if (
      !item ||
      !participant?.rows[0]?.allowed ||
      (job.notification_type === "rehearsal_cancelled" ? !cancelled : cancelled)
    ) {
      await completeJob(
        pool,
        job,
        "cancelled",
        "Destinatário não autorizado ou ensaio em estado inválido",
      );
      return "cancelled";
    }
    const subscriptions = await pool.query<SubscriptionRow>(
      `SELECT id, endpoint, p256dh, auth
       FROM push_subscription
       WHERE user_id = $1 AND revoked_at IS NULL`,
      [job.user_id],
    );
    if (subscriptions.rows.length === 0) {
      await completeJob(pool, job, "skipped");
      return "skipped";
    }
    const payload = buildRehearsalNotificationPayload(
      job.notification_type as
        | "rehearsal_created"
        | "rehearsal_replaced"
        | "rehearsal_updated"
        | "rehearsal_cancelled"
        | "rehearsal_reminder_24h",
      {
        id: job.rehearsal_id ?? "",
        name: item.name,
        kind: item.kind,
        date: item.date,
        weekday: item.weekday,
        startTime: item.start_time,
        replacesName: item.replaces_name,
      },
    );
    let rehearsalSent = 0;
    let rehearsalFailed = 0;
    let rehearsalError = "";
    for (const subscription of subscriptions.rows) {
      try {
        await sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          JSON.stringify(payload),
          { TTL: 3600 },
        );
        rehearsalSent += 1;
        await pool.query(
          "UPDATE push_subscription SET last_used_at = now(), updated_at = now() WHERE id = $1",
          [subscription.id],
        );
        await pool.query(
          `INSERT INTO notification_log
           (user_id, rehearsal_id, notification_type, subscription_id, status, sent_at)
           VALUES ($1, $2, $3, $4, 'sent', now())`,
          [
            job.user_id,
            job.rehearsal_id,
            job.notification_type,
            subscription.id,
          ],
        );
      } catch (caught) {
        rehearsalFailed += 1;
        const statusCode =
          typeof caught === "object" &&
          caught !== null &&
          "statusCode" in caught
            ? Number((caught as { statusCode?: unknown }).statusCode)
            : undefined;
        rehearsalError = `Push delivery failed (status ${statusCode ?? "unknown"})`;
        if (isSubscriptionGone(statusCode)) {
          await pool.query(
            "UPDATE push_subscription SET revoked_at = now(), updated_at = now() WHERE id = $1",
            [subscription.id],
          );
        }
        await pool.query(
          `INSERT INTO notification_log
           (user_id, rehearsal_id, notification_type, subscription_id, status, error_message)
           VALUES ($1, $2, $3, $4, 'failed', $5)`,
          [
            job.user_id,
            job.rehearsal_id,
            job.notification_type,
            subscription.id,
            rehearsalError,
          ],
        );
      }
    }
    if (rehearsalSent > 0 || rehearsalFailed === 0) {
      await completeJob(pool, job, "sent");
      return "sent";
    }
    const status = await retryOrFailJob(pool, job, maxAttempts, rehearsalError);
    return status;
  }

  const detail = await pool.query<EventRow>(
    `SELECT e.organization_id,
            e.suborganization_id,
            e.status,
            e.name,
            to_char(e.event_date, 'YYYY-MM-DD') AS event_date,
            em.id AS minister_id,
            subject.name AS subject_name
     FROM event e
     LEFT JOIN event_minister em
       ON em.event_id = e.id AND em.user_id = $2
     LEFT JOIN "user" subject
       ON subject.id = $3
     WHERE e.id = $1`,
    [job.event_id, job.user_id, job.subject_user_id],
  );
  const event = detail.rows[0];

  if (isAvailability) {
    const recipient = await pool.query<{ is_admin: boolean }>(
      `SELECT (
         EXISTS (
           SELECT 1 FROM organization_member om
           WHERE om.user_id = $1
             AND om.organization_id = $2
             AND om.role IN ('admin', 'leader')
         )
         OR EXISTS (
           SELECT 1 FROM "user" u
           WHERE u.id = $1 AND u.is_master_admin = true
         )
       ) AS is_admin`,
      [job.user_id, event?.organization_id ?? null],
    );
    if (
      !event ||
      event.status !== "finalized" ||
      event.event_date < todayInTimeZone(timeZone) ||
      !recipient.rows[0]?.is_admin
    ) {
      await completeJob(
        pool,
        job,
        "cancelled",
        "Destinatário não autorizado ou evento em estado inválido",
      );
      return "cancelled";
    }
  } else if (isSetlistRequested || isSetlistDecision) {
    const recipient = event
      ? await pool.query<{ allowed: boolean }>(
          `SELECT (
             EXISTS (
               SELECT 1 FROM organization_member om
               WHERE om.user_id = $1
                 AND om.organization_id = ANY($2::uuid[])
                 ${isSetlistRequested ? "AND om.role IN ('master', 'admin', 'leader')" : ""}
             )
             OR EXISTS (
               SELECT 1 FROM "user" u
               WHERE u.id = $1 AND u.is_master_admin = true
             )
             ${isSetlistDecision ? "OR $3::uuid IS NOT NULL" : ""}
           ) AS allowed`,
          [
            job.user_id,
            [event.organization_id, event.suborganization_id].filter(Boolean),
            isSetlistDecision ? event.minister_id : null,
          ],
        )
      : null;
    if (
      !event ||
      event.status === "cancelled" ||
      !recipient?.rows[0]?.allowed
    ) {
      await completeJob(
        pool,
        job,
        "cancelled",
        "Destinatário não autorizado ou evento em estado inválido",
      );
      return "cancelled";
    }
  } else if (isMeetingSummary) {
    const recipient = event
      ? await pool.query<{ allowed: boolean }>(
          `SELECT (
             EXISTS (
               SELECT 1 FROM organization_member om
               WHERE om.user_id = $1
                 AND om.organization_id = ANY($2::uuid[])
             )
             OR EXISTS (
               SELECT 1 FROM "user" u
               WHERE u.id = $1 AND u.is_master_admin = true
             )
           ) AS allowed`,
          [
            job.user_id,
            [event.organization_id, event.suborganization_id].filter(Boolean),
          ],
        )
      : null;
    if (
      !event ||
      event.status === "cancelled" ||
      !recipient?.rows[0]?.allowed
    ) {
      await completeJob(
        pool,
        job,
        "cancelled",
        "Destinatário não autorizado ou evento em estado inválido",
      );
      return "cancelled";
    }
  } else if (isSubstituted) {
    if (
      !event ||
      event.status === "cancelled" ||
      job.user_id !== job.subject_user_id
    ) {
      await completeJob(
        pool,
        job,
        "cancelled",
        "Destinatário não autorizado ou evento em estado inválido",
      );
      return "cancelled";
    }
  } else if (
    !event ||
    !event.minister_id ||
    (isCancellation
      ? event.status !== "cancelled"
      : event.status !== "finalized")
  ) {
    await completeJob(
      pool,
      job,
      "cancelled",
      "Destinatário não autorizado ou evento em estado inválido",
    );
    return "cancelled";
  }

  const subscriptions = await pool.query<SubscriptionRow>(
    `SELECT id, endpoint, p256dh, auth
     FROM push_subscription
     WHERE user_id = $1 AND revoked_at IS NULL`,
    [job.user_id],
  );
  if (subscriptions.rows.length === 0) {
    await completeJob(pool, job, "skipped");
    return "skipped";
  }

  const payload = isSubstituted
    ? buildSubstitutionNotificationPayload({
        id: job.event_id ?? "",
        name: event.name,
      })
    : isSetlistRequested || isSetlistDecision
      ? buildSetlistNotificationPayload(
          job.notification_type as
            | "setlist_review_requested"
            | "setlist_review_approved"
            | "setlist_review_rejected",
          { id: job.event_id ?? "", name: event.name },
          event.subject_name,
        )
      : buildNotificationPayload(
          job.notification_type,
          {
            id: job.event_id ?? "",
            name: event.name,
            eventDate: event.event_date,
          },
          isAvailability
            ? {
                name: event.subject_name ?? "Um membro",
                startDate: event.event_date,
                endDate: event.event_date,
              }
            : undefined,
        );
  let sentCount = 0;
  let failedCount = 0;
  let lastError = "";

  for (const subscription of subscriptions.rows) {
    try {
      await sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        },
        JSON.stringify(payload),
        { TTL: 3600 },
      );
      sentCount += 1;
      await pool.query(
        "UPDATE push_subscription SET last_used_at = now(), updated_at = now() WHERE id = $1",
        [subscription.id],
      );
      await pool.query(
        `INSERT INTO notification_log
         (user_id, event_id, notification_type, subscription_id, status, sent_at)
         VALUES ($1, $2, $3, $4, 'sent', now())`,
        [job.user_id, job.event_id, job.notification_type, subscription.id],
      );
    } catch (caught) {
      failedCount += 1;
      const statusCode =
        typeof caught === "object" && caught !== null && "statusCode" in caught
          ? Number((caught as { statusCode?: unknown }).statusCode)
          : undefined;
      lastError = `Push delivery failed (status ${statusCode ?? "unknown"})`;
      if (isSubscriptionGone(statusCode)) {
        await pool.query(
          "UPDATE push_subscription SET revoked_at = now(), updated_at = now() WHERE id = $1",
          [subscription.id],
        );
      }
      await pool.query(
        `INSERT INTO notification_log
         (user_id, event_id, notification_type, subscription_id, status, error_message)
         VALUES ($1, $2, $3, $4, 'failed', $5)`,
        [
          job.user_id,
          job.event_id,
          job.notification_type,
          subscription.id,
          lastError,
        ],
      );
    }
  }

  if (sentCount > 0 || failedCount === 0) {
    await completeJob(pool, job, "sent");
    return "sent";
  }
  const status = await retryOrFailJob(pool, job, maxAttempts, lastError);
  return status;
}

async function runWorkerTick(): Promise<void> {
  const env = workerEnvSchema.parse(process.env);
  const pool = new Pool({
    connectionString: stripSslModeFromUrl(env.DATABASE_URL),
    ssl: createDatabaseSslConfig(
      env.DATABASE_SSL,
      env.DATABASE_SSL_CA,
      env.DATABASE_SSL_REJECT_UNAUTHORIZED,
    ),
    max: 3,
    connectionTimeoutMillis: 5_000,
  });

  try {
    await pool.query(
      `UPDATE notification_job
       SET status = 'pending', locked_at = NULL, updated_at = now()
       WHERE status = 'processing'
         AND locked_at < now() - interval '10 minutes'`,
    );

    const pendingBefore = await pool.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM notification_job WHERE status = 'pending'",
    );
    const hasVapid = Boolean(
      env.VAPID_PRIVATE_KEY &&
      env.VAPID_SUBJECT &&
      env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    );
    if (pendingBefore.rows[0]?.count > 0 && !hasVapid) {
      throw new Error(
        "VAPID_PRIVATE_KEY, VAPID_SUBJECT e chave pública são obrigatórias para enviar notificações",
      );
    }
    if (hasVapid) {
      setVapidDetails(
        env.VAPID_SUBJECT!,
        env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
        env.VAPID_PRIVATE_KEY!,
      );
    }

    const jobs = await claimJobs(pool, env.WORKER_BATCH_SIZE);
    const counts = { sent: 0, skipped: 0, cancelled: 0, pending: 0, failed: 0 };
    for (const job of jobs) {
      const outcome = await processJob(
        pool,
        job,
        env.WORKER_MAX_ATTEMPTS,
        env.APP_TIMEZONE,
      );
      if (outcome in counts) {
        counts[outcome as keyof typeof counts] += 1;
      }
    }
    const pendingAfter = await pool.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM notification_job WHERE status = 'pending'",
    );

    let retention: Awaited<ReturnType<typeof cleanupRetainedData>> | null =
      null;
    try {
      retention = await cleanupRetainedData(pool, {
        notificationRetentionDays: env.NOTIFICATION_RETENTION_DAYS,
        auditRetentionDays: env.AUDIT_RETENTION_DAYS,
      });
    } catch (error) {
      logWorker("error", "Retention cleanup failed", {
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }

    logWorker("info", "Worker tick concluded", {
      timezone: env.APP_TIMEZONE,
      processed: jobs.length,
      ...counts,
      pendingRemaining: pendingAfter.rows[0]?.count ?? 0,
      retention,
    });
  } finally {
    await pool.end();
  }
}

runWorkerTick().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : "Unknown worker error";
  logWorker("error", "Worker tick failed", { error: message });
  process.exitCode = 1;
});
