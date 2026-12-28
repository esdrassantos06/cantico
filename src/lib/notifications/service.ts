import { and, eq, inArray, or, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  event,
  eventMinister,
  notificationJob,
  organizationMember,
  rehearsal,
  user,
} from "@/lib/db/schema";
import { parseServerEnv } from "@/lib/env";
import {
  EVENT_UPDATE_GROUPING_MS,
  availabilityNotificationJobKey,
  getReminderSchedule,
  notificationJobKey,
  type NotificationType,
} from "./policy";

export type SyncEventNotificationsOptions = {
  notifyUpdate?: boolean;
  now?: Date;
};

type DesiredJob = {
  userId: string;
  type: NotificationType;
  scheduledAt: Date;
};

export async function syncEventNotifications(
  eventId: string,
  options: SyncEventNotificationsOptions = {},
): Promise<void> {
  const env = parseServerEnv();
  const db = getDb();
  const now = options.now ?? new Date();

  await db.transaction(async (tx) => {
    const [currentEvent] = await tx
      .select({
        id: event.id,
        status: event.status,
        eventDate: event.eventDate,
        startTime: event.startTime,
      })
      .from(event)
      .where(eq(event.id, eventId))
      .limit(1);
    if (!currentEvent) return;

    if (
      currentEvent.status !== "finalized" &&
      currentEvent.status !== "cancelled"
    ) {
      await tx
        .update(notificationJob)
        .set({ status: "cancelled", updatedAt: new Date() })
        .where(
          and(
            eq(notificationJob.eventId, eventId),
            inArray(notificationJob.status, ["pending", "failed"]),
          ),
        );
      return;
    }

    if (currentEvent.status === "finalized" && options.notifyUpdate) {
      await tx
        .update(event)
        .set({ calendarSequence: sql`${event.calendarSequence} + 1` })
        .where(eq(event.id, eventId));
    }

    const ministers = await tx
      .select({ userId: eventMinister.userId })
      .from(eventMinister)
      .where(eq(eventMinister.eventId, eventId));

    const existing = await tx
      .select({
        id: notificationJob.id,
        idempotencyKey: notificationJob.idempotencyKey,
        status: notificationJob.status,
        scheduledAt: notificationJob.scheduledAt,
      })
      .from(notificationJob)
      .where(eq(notificationJob.eventId, eventId));

    const desired = new Map<string, DesiredJob>();

    if (currentEvent.status === "cancelled") {
      for (const minister of ministers) {
        if (!minister.userId) continue;
        const key = notificationJobKey(
          "event_cancelled",
          eventId,
          minister.userId,
        );
        desired.set(key, {
          userId: minister.userId,
          type: "event_cancelled",
          scheduledAt: now,
        });
      }
    } else {
      const schedule = getReminderSchedule(
        currentEvent.eventDate,
        currentEvent.startTime,
        env.APP_TIMEZONE,
        env.DEFAULT_EVENT_TIME,
      );
      const updateBucket = Math.floor(now.getTime() / EVENT_UPDATE_GROUPING_MS);

      for (const minister of ministers) {
        if (!minister.userId) continue;
        const publishedKey = notificationJobKey(
          "event_published",
          eventId,
          minister.userId,
        );
        desired.set(publishedKey, {
          userId: minister.userId,
          type: "event_published",
          scheduledAt: now,
        });

        for (const [type, scheduledAt] of [
          ["reminder_24h", schedule.reminder24hAt],
          ["reminder_day", schedule.reminderDayAt],
        ] as const) {
          const key = notificationJobKey(
            type,
            eventId,
            minister.userId,
            schedule.eventInstant.getTime(),
          );
          desired.set(key, {
            userId: minister.userId,
            type,
            scheduledAt,
          });
        }

        if (options.notifyUpdate) {
          const key = notificationJobKey(
            "event_updated",
            eventId,
            minister.userId,
            updateBucket,
          );
          desired.set(key, {
            userId: minister.userId,
            type: "event_updated",
            scheduledAt: new Date(
              now.getTime() + EVENT_UPDATE_GROUPING_MS,
            ),
          });
        }
      }
    }

    for (const job of existing) {
      if (desired.has(job.idempotencyKey)) continue;
      if (job.status === "pending" || job.status === "failed") {
        await tx
          .update(notificationJob)
          .set({ status: "cancelled", updatedAt: new Date() })
          .where(eq(notificationJob.id, job.id));
      }
    }

    const existingByKey = new Map(
      existing.map((job) => [job.idempotencyKey, job]),
    );
    for (const [key, item] of desired) {
      const found = existingByKey.get(key);
      if (!found) {
        await tx
          .insert(notificationJob)
          .values({
            eventId,
            userId: item.userId,
            notificationType: item.type,
            scheduledAt: item.scheduledAt,
            idempotencyKey: key,
          })
          .onConflictDoNothing();
        continue;
      }
      if (found.status === "cancelled") {
        await tx
          .update(notificationJob)
          .set({
            status: "pending",
            scheduledAt: item.scheduledAt,
            nextAttemptAt: null,
            lockedAt: null,
            sentAt: null,
            errorMessage: null,
            attempts: 0,
            updatedAt: new Date(),
          })
          .where(eq(notificationJob.id, found.id));
      } else if (
        found.status === "pending" &&
        found.scheduledAt.getTime() !== item.scheduledAt.getTime()
      ) {
        await tx
          .update(notificationJob)
          .set({ scheduledAt: item.scheduledAt, updatedAt: new Date() })
          .where(eq(notificationJob.id, found.id));
      }
    }
  });
}

function todayInTimeZone(timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function queueMemberAvailabilityNotification(input: {
  eventId: string;
  subjectUserId: string;
  available: boolean;
  now?: Date;
}): Promise<void> {
  const env = parseServerEnv();
  const db = getDb();
  const now = input.now ?? new Date();
  const type = input.available ? "member_available" : "member_unavailable";

  await db.transaction(async (tx) => {
    const [currentEvent] = await tx
      .select({
        id: event.id,
        organizationId: event.organizationId,
        status: event.status,
        eventDate: event.eventDate,
      })
      .from(event)
      .where(eq(event.id, input.eventId))
      .limit(1);
    if (
      !currentEvent ||
      currentEvent.status !== "finalized" ||
      currentEvent.eventDate < todayInTimeZone(env.APP_TIMEZONE)
    ) {
      return;
    }

    const [admins, masters] = await Promise.all([
      tx
        .selectDistinct({ userId: organizationMember.userId })
        .from(organizationMember)
        .where(
          and(
            eq(
              organizationMember.organizationId,
              currentEvent.organizationId,
            ),
            inArray(organizationMember.role, ["admin", "leader"]),
          ),
        ),
      tx
        .select({ userId: user.id })
        .from(user)
        .where(eq(user.isMasterAdmin, true)),
    ]);
    const recipients = Array.from(
      new Set([
        ...admins.map((row) => row.userId),
        ...masters.map((row) => row.userId),
      ]),
    );

    const desired = new Map<
      string,
      {
        userId: string;
        type: "member_unavailable" | "member_available";
        scheduledAt: Date;
      }
    >();
    for (const recipientId of recipients) {
      desired.set(
        availabilityNotificationJobKey(
          type,
          input.eventId,
          recipientId,
          input.subjectUserId,
          now.getTime(),
        ),
        { userId: recipientId, type, scheduledAt: now },
      );
    }

    const existing = await tx
      .select({
        id: notificationJob.id,
        idempotencyKey: notificationJob.idempotencyKey,
        status: notificationJob.status,
        scheduledAt: notificationJob.scheduledAt,
      })
      .from(notificationJob)
      .where(
        and(
          eq(notificationJob.eventId, input.eventId),
          eq(notificationJob.subjectUserId, input.subjectUserId),
          or(
            eq(notificationJob.notificationType, "member_unavailable"),
            eq(notificationJob.notificationType, "member_available"),
          ),
        ),
      );

    for (const job of existing) {
      if (desired.has(job.idempotencyKey)) continue;
      if (job.status === "pending" || job.status === "failed") {
        await tx
          .update(notificationJob)
          .set({ status: "cancelled", updatedAt: new Date() })
          .where(eq(notificationJob.id, job.id));
      }
    }

    const existingByKey = new Map(
      existing.map((job) => [job.idempotencyKey, job]),
    );
    for (const [key, item] of desired) {
      const found = existingByKey.get(key);
      if (!found) {
        await tx
          .insert(notificationJob)
          .values({
            eventId: input.eventId,
            userId: item.userId,
            subjectUserId: input.subjectUserId,
            notificationType: item.type,
            scheduledAt: item.scheduledAt,
            idempotencyKey: key,
          })
          .onConflictDoNothing();
        continue;
      }
      if (found.status === "cancelled") {
        await tx
          .update(notificationJob)
          .set({
            status: "pending",
            scheduledAt: item.scheduledAt,
            nextAttemptAt: null,
            lockedAt: null,
            sentAt: null,
            errorMessage: null,
            attempts: 0,
            updatedAt: new Date(),
          })
          .where(eq(notificationJob.id, found.id));
      } else if (
        found.status === "pending" &&
        found.scheduledAt.getTime() !== item.scheduledAt.getTime()
      ) {
        await tx
          .update(notificationJob)
          .set({ scheduledAt: item.scheduledAt, updatedAt: new Date() })
          .where(eq(notificationJob.id, found.id));
      }
    }
  });
}

function weekdayDateOccurrences(weekday: number, count: number): string[] {
  const now = new Date();
  const result: string[] = [];
  const utc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const diff = (weekday - utc.getUTCDay() + 7) % 7;
  for (let i = 0; i < count; i += 1) {
    const d = new Date(utc.getTime() + (diff + i * 7) * 86400000);
    result.push(d.toISOString().slice(0, 10));
  }
  return result;
}

async function syncRehearsalReminderJobs(
  tx: Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0],
  rehearsalId: string,
  now: Date,
  env: ReturnType<typeof parseServerEnv>,
): Promise<void> {
  const [row] = await tx
    .select({
      id: rehearsal.id,
      organizationId: rehearsal.organizationId,
      kind: rehearsal.kind,
      weekday: rehearsal.weekday,
      date: rehearsal.date,
      startTime: rehearsal.startTime,
      cancelledAt: rehearsal.cancelledAt,
      replacesRehearsalId: rehearsal.replacesRehearsalId,
    })
    .from(rehearsal)
    .where(eq(rehearsal.id, rehearsalId))
    .limit(1);
  if (!row) return;
  const existing = await tx
    .select({
      id: notificationJob.id,
      idempotencyKey: notificationJob.idempotencyKey,
      status: notificationJob.status,
    })
    .from(notificationJob)
    .where(
      and(
        eq(notificationJob.rehearsalId, rehearsalId),
        eq(notificationJob.notificationType, "rehearsal_reminder_24h"),
      ),
    );
  const desired = new Map<string, { userId: string; scheduledAt: Date }>();
  if (!row.cancelledAt) {
    const members = await tx
      .select({ userId: organizationMember.userId })
      .from(organizationMember)
      .where(eq(organizationMember.organizationId, row.organizationId));
    const candidates: { date: string | null; instantMs: number }[] = [];
    if (row.kind === "extraordinary" && row.date) {
      const schedule = getReminderSchedule(
        row.date,
        row.startTime,
        env.APP_TIMEZONE,
        env.DEFAULT_EVENT_TIME,
      );
      if (schedule.eventInstant.getTime() > now.getTime()) {
        candidates.push({
          date: row.date,
          instantMs: schedule.eventInstant.getTime(),
        });
      }
    } else if (row.kind === "fixed" && row.weekday !== null) {
      const replacedDates = new Set<string>();
      const extras = await tx
        .select({ date: rehearsal.date })
        .from(rehearsal)
        .where(
          and(
            eq(rehearsal.replacesRehearsalId, rehearsalId),
            eq(rehearsal.kind, "extraordinary"),
            sql`${rehearsal.cancelledAt} IS NULL`,
          ),
        );
      for (const extra of extras) if (extra.date) replacedDates.add(extra.date);
      for (const date of weekdayDateOccurrences(row.weekday, 8)) {
        if (replacedDates.has(date)) continue;
        const schedule = getReminderSchedule(
          date,
          row.startTime,
          env.APP_TIMEZONE,
          env.DEFAULT_EVENT_TIME,
        );
        if (schedule.eventInstant.getTime() > now.getTime()) {
          candidates.push({ date, instantMs: schedule.eventInstant.getTime() });
        }
      }
    }
    for (const candidate of candidates) {
      const reminderAt = new Date(candidate.instantMs - 24 * 60 * 60 * 1000);
      const scheduledAt = reminderAt.getTime() < now.getTime() ? now : reminderAt;
      for (const member of members) {
        const key = `rehearsal_reminder_24h:${rehearsalId}:${member.userId}:${candidate.instantMs}`;
        desired.set(key, { userId: member.userId, scheduledAt });
      }
    }
  }
  for (const job of existing) {
    if (desired.has(job.idempotencyKey)) continue;
    if (job.status === "pending" || job.status === "failed") {
      await tx
        .update(notificationJob)
        .set({ status: "cancelled", updatedAt: new Date() })
        .where(eq(notificationJob.id, job.id));
    }
  }
  const existingByKey = new Map(existing.map((job) => [job.idempotencyKey, job]));
  for (const [key, item] of desired) {
    const found = existingByKey.get(key);
    if (!found) {
      await tx
        .insert(notificationJob)
        .values({
          rehearsalId,
          userId: item.userId,
          notificationType: "rehearsal_reminder_24h",
          scheduledAt: item.scheduledAt,
          idempotencyKey: key,
        })
        .onConflictDoNothing();
    } else if (found.status === "cancelled") {
      await tx
        .update(notificationJob)
        .set({
          status: "pending",
          scheduledAt: item.scheduledAt,
          nextAttemptAt: null,
          lockedAt: null,
          sentAt: null,
          errorMessage: null,
          attempts: 0,
          updatedAt: new Date(),
        })
        .where(eq(notificationJob.id, found.id));
    }
  }
}

export async function notifyRehearsal(input: {
  rehearsalId: string;
  type: "rehearsal_replaced" | "rehearsal_updated" | "rehearsal_cancelled";
  now?: Date;
}): Promise<void> {
  const env = parseServerEnv();
  const db = getDb();
  const now = input.now ?? new Date();
  await db.transaction(async (tx) => {
    const [row] = await tx
      .select({
        id: rehearsal.id,
        organizationId: rehearsal.organizationId,
        replacesRehearsalId: rehearsal.replacesRehearsalId,
      })
      .from(rehearsal)
      .where(eq(rehearsal.id, input.rehearsalId))
      .limit(1);
    if (!row) return;
    if (input.type !== "rehearsal_cancelled") {
      const members = await tx
        .select({ userId: organizationMember.userId })
        .from(organizationMember)
        .where(eq(organizationMember.organizationId, row.organizationId));
      for (const member of members) {
        await tx
          .insert(notificationJob)
          .values({
            rehearsalId: input.rehearsalId,
            userId: member.userId,
            notificationType: input.type,
            scheduledAt: now,
            idempotencyKey: `${input.type}:${input.rehearsalId}:${member.userId}:${now.getTime()}`,
          })
          .onConflictDoNothing();
      }
    } else {
      const members = await tx
        .select({ userId: organizationMember.userId })
        .from(organizationMember)
        .where(eq(organizationMember.organizationId, row.organizationId));
      for (const member of members) {
        await tx
          .insert(notificationJob)
          .values({
            rehearsalId: input.rehearsalId,
            userId: member.userId,
            notificationType: input.type,
            scheduledAt: now,
            idempotencyKey: `${input.type}:${input.rehearsalId}:${member.userId}:${now.getTime()}`,
          })
          .onConflictDoNothing();
      }
    }
    await syncRehearsalReminderJobs(tx, input.rehearsalId, now, env);
    if (row.replacesRehearsalId) {
      await syncRehearsalReminderJobs(tx, row.replacesRehearsalId, now, env);
    }
  });
}
