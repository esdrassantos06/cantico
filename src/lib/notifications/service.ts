import { createHash } from "node:crypto";
import { and, eq, inArray, or, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  sanitizeMeetingSummary,
  type MeetingSummaryBlock,
} from "@/lib/events/policy";
import {
  event,
  eventMinister,
  notificationJob,
  organizationMember,
  rehearsal,
  rehearsalParticipant,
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
            scheduledAt: new Date(now.getTime() + EVENT_UPDATE_GROUPING_MS),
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
            eq(organizationMember.organizationId, currentEvent.organizationId),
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
  const utc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const diff = (weekday - utc.getUTCDay() + 7) % 7;
  for (let i = 0; i < count; i += 1) {
    const d = new Date(utc.getTime() + (diff + i * 7) * 86400000);
    result.push(d.toISOString().slice(0, 10));
  }
  return result;
}

type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

async function getOrganizationMemberIds(tx: Tx, organizationId: string) {
  const rows = await tx
    .select({ userId: organizationMember.userId })
    .from(organizationMember)
    .where(eq(organizationMember.organizationId, organizationId));
  return rows.map((row) => row.userId);
}

async function getRehearsalParticipantIds(tx: Tx, rehearsalId: string) {
  const rows = await tx
    .select({ userId: rehearsalParticipant.userId })
    .from(rehearsalParticipant)
    .where(eq(rehearsalParticipant.rehearsalId, rehearsalId));
  return rows.map((row) => row.userId);
}

async function getScheduledUserIdsForDate(
  tx: Tx,
  organizationId: string,
  date: string,
  suborganizationId?: string | null,
) {
  const rows = await tx
    .selectDistinct({ userId: eventMinister.userId })
    .from(eventMinister)
    .innerJoin(event, eq(event.id, eventMinister.eventId))
    .where(
      and(
        eq(event.organizationId, organizationId),
        ...(suborganizationId
          ? [eq(event.suborganizationId, suborganizationId)]
          : []),
        eq(event.eventDate, date),
        sql`${event.status} <> 'cancelled'`,
      ),
    );
  return rows
    .map((row) => row.userId)
    .filter((id): id is string => Boolean(id));
}

async function syncRehearsalReminderJobs(
  tx: Tx,
  rehearsalId: string,
  now: Date,
  env: ReturnType<typeof parseServerEnv>,
): Promise<void> {
  const [row] = await tx
    .select({
      id: rehearsal.id,
      organizationId: rehearsal.organizationId,
      suborganizationId: rehearsal.suborganizationId,
      kind: rehearsal.kind,
      weekday: rehearsal.weekday,
      date: rehearsal.date,
      startTime: rehearsal.startTime,
      cancelledAt: rehearsal.cancelledAt,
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
  const scopeId = row.suborganizationId ?? row.organizationId;
  if (!row.cancelledAt) {
    if (row.kind === "extraordinary" && row.date) {
      const participants = await getRehearsalParticipantIds(tx, rehearsalId);
      const recipients =
        participants.length > 0
          ? participants
          : await getOrganizationMemberIds(tx, scopeId);
      const schedule = getReminderSchedule(
        row.date,
        row.startTime,
        env.APP_TIMEZONE,
        env.DEFAULT_EVENT_TIME,
      );
      if (schedule.eventInstant.getTime() > now.getTime()) {
        const instantMs = schedule.eventInstant.getTime();
        const reminderAt = new Date(instantMs - 24 * 60 * 60 * 1000);
        const scheduledAt =
          reminderAt.getTime() < now.getTime() ? now : reminderAt;
        for (const userId of recipients) {
          desired.set(
            `rehearsal_reminder_24h:${rehearsalId}:${userId}:${instantMs}`,
            {
              userId,
              scheduledAt,
            },
          );
        }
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
        const scheduled = await getScheduledUserIdsForDate(
          tx,
          row.organizationId,
          date,
          row.suborganizationId,
        );
        if (scheduled.length === 0) continue;
        const schedule = getReminderSchedule(
          date,
          row.startTime,
          env.APP_TIMEZONE,
          env.DEFAULT_EVENT_TIME,
        );
        if (schedule.eventInstant.getTime() <= now.getTime()) continue;
        const instantMs = schedule.eventInstant.getTime();
        const reminderAt = new Date(instantMs - 24 * 60 * 60 * 1000);
        const scheduledAt =
          reminderAt.getTime() < now.getTime() ? now : reminderAt;
        for (const userId of scheduled) {
          desired.set(
            `rehearsal_reminder_24h:${rehearsalId}:${userId}:${instantMs}`,
            {
              userId,
              scheduledAt,
            },
          );
        }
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
  type:
    | "rehearsal_created"
    | "rehearsal_replaced"
    | "rehearsal_updated"
    | "rehearsal_cancelled";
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
        suborganizationId: rehearsal.suborganizationId,
        kind: rehearsal.kind,
        weekday: rehearsal.weekday,
        date: rehearsal.date,
        replacesRehearsalId: rehearsal.replacesRehearsalId,
        cancelledAt: rehearsal.cancelledAt,
      })
      .from(rehearsal)
      .where(eq(rehearsal.id, input.rehearsalId))
      .limit(1);
    if (!row) return;
    const scopeId = row.suborganizationId ?? row.organizationId;
    const orgMembers = await getOrganizationMemberIds(tx, scopeId);
    const recipientSet = new Set<string>();
    if (row.kind === "extraordinary") {
      const participants = await getRehearsalParticipantIds(
        tx,
        input.rehearsalId,
      );
      for (const id of participants.length > 0 ? participants : orgMembers) {
        recipientSet.add(id);
      }
      if (row.replacesRehearsalId && row.date) {
        const replacedScheduled = await getScheduledUserIdsForDate(
          tx,
          row.organizationId,
          row.date,
          row.suborganizationId,
        );
        for (const id of replacedScheduled) recipientSet.add(id);
      }
    } else if (row.weekday !== null) {
      for (const date of weekdayDateOccurrences(row.weekday, 8)) {
        const scheduled = await getScheduledUserIdsForDate(
          tx,
          row.organizationId,
          date,
          row.suborganizationId,
        );
        for (const id of scheduled) recipientSet.add(id);
      }
      if (recipientSet.size === 0) {
        for (const id of orgMembers) recipientSet.add(id);
      }
    } else {
      for (const id of orgMembers) recipientSet.add(id);
    }
    for (const userId of recipientSet) {
      await tx
        .insert(notificationJob)
        .values({
          rehearsalId: input.rehearsalId,
          userId,
          notificationType: input.type,
          scheduledAt: now,
          idempotencyKey: `${input.type}:${input.rehearsalId}:${userId}:${now.getTime()}`,
        })
        .onConflictDoNothing();
    }
    await syncRehearsalReminderJobs(tx, input.rehearsalId, now, env);
    if (row.replacesRehearsalId) {
      await syncRehearsalReminderJobs(tx, row.replacesRehearsalId, now, env);
    }
  });
}

async function getOrganizationApproverIds(
  tx: Tx,
  organizationId: string,
): Promise<string[]> {
  const [members, masters] = await Promise.all([
    tx
      .selectDistinct({ userId: organizationMember.userId })
      .from(organizationMember)
      .where(
        and(
          eq(organizationMember.organizationId, organizationId),
          inArray(organizationMember.role, ["admin", "leader"]),
        ),
      ),
    tx
      .select({ userId: user.id })
      .from(user)
      .where(eq(user.isMasterAdmin, true)),
  ]);
  return Array.from(
    new Set([
      ...members.map((row) => row.userId),
      ...masters.map((row) => row.userId),
    ]),
  );
}

async function queueImmediateNotification(
  tx: Tx,
  input: {
    userId: string;
    type: NotificationType;
    idempotencyKey: string;
    scheduledAt: Date;
    eventId?: string;
    organizationId?: string;
    subjectUserId?: string;
  },
): Promise<void> {
  await tx
    .insert(notificationJob)
    .values({
      eventId: input.eventId ?? null,
      organizationId: input.organizationId ?? null,
      userId: input.userId,
      notificationType: input.type,
      subjectUserId: input.subjectUserId ?? null,
      scheduledAt: input.scheduledAt,
      idempotencyKey: input.idempotencyKey,
    })
    .onConflictDoNothing();
}

export async function notifySetlistReviewRequested(input: {
  eventId: string;
  requestedBy: string;
  now?: Date;
}): Promise<void> {
  const now = input.now ?? new Date();
  const db = getDb();
  await db.transaction(async (tx) => {
    const [row] = await tx
      .select({
        organizationId: event.organizationId,
        suborganizationId: event.suborganizationId,
      })
      .from(event)
      .where(eq(event.id, input.eventId))
      .limit(1);
    if (!row) return;
    const recipients = new Set<string>();
    for (const organizationId of [
      row.organizationId,
      ...(row.suborganizationId ? [row.suborganizationId] : []),
    ]) {
      for (const userId of await getOrganizationApproverIds(
        tx,
        organizationId,
      )) {
        recipients.add(userId);
      }
    }
    recipients.delete(input.requestedBy);
    const bucket = Math.floor(now.getTime() / EVENT_UPDATE_GROUPING_MS);
    for (const userId of recipients) {
      await queueImmediateNotification(tx, {
        eventId: input.eventId,
        userId,
        subjectUserId: input.requestedBy,
        type: "setlist_review_requested",
        scheduledAt: now,
        idempotencyKey: notificationJobKey(
          "setlist_review_requested",
          input.eventId,
          userId,
          bucket,
        ),
      });
    }
  });
}

export async function notifySetlistReviewDecision(input: {
  eventId: string;
  requestedBy: string;
  approved: boolean;
  now?: Date;
}): Promise<void> {
  const now = input.now ?? new Date();
  const type = input.approved
    ? "setlist_review_approved"
    : "setlist_review_rejected";
  const db = getDb();
  await db.transaction(async (tx) => {
    await queueImmediateNotification(tx, {
      eventId: input.eventId,
      userId: input.requestedBy,
      type,
      scheduledAt: now,
      idempotencyKey: `${type}:${input.eventId}:${input.requestedBy}:${now.getTime()}`,
    });
  });
}

export async function notifySongSuggestionCreated(input: {
  organizationId: string;
  actorUserId: string;
  now?: Date;
}): Promise<void> {
  const now = input.now ?? new Date();
  const db = getDb();
  await db.transaction(async (tx) => {
    const recipients = await getOrganizationApproverIds(
      tx,
      input.organizationId,
    );
    for (const userId of recipients) {
      if (userId === input.actorUserId) continue;
      await queueImmediateNotification(tx, {
        organizationId: input.organizationId,
        userId,
        subjectUserId: input.actorUserId,
        type: "song_suggestion_created",
        scheduledAt: now,
        idempotencyKey: `song_suggestion_created:${input.organizationId}:${input.actorUserId}:${userId}:${now.getTime()}`,
      });
    }
  });
}

export async function notifySongSuggestionAdded(input: {
  organizationId: string;
  suggestionId: string;
  recipientUserId: string;
  actorUserId: string;
  now?: Date;
}): Promise<void> {
  if (input.recipientUserId === input.actorUserId) return;
  const now = input.now ?? new Date();
  const db = getDb();
  await db.transaction(async (tx) => {
    await queueImmediateNotification(tx, {
      organizationId: input.organizationId,
      userId: input.recipientUserId,
      type: "song_suggestion_added",
      scheduledAt: now,
      idempotencyKey: `song_suggestion_added:${input.organizationId}:${input.suggestionId}:${input.recipientUserId}`,
    });
  });
}

export async function notifyMemberApprovalRequested(input: {
  organizationId: string;
  pendingId: string;
  now?: Date;
}): Promise<void> {
  const now = input.now ?? new Date();
  const db = getDb();
  await db.transaction(async (tx) => {
    const recipients = await getOrganizationApproverIds(
      tx,
      input.organizationId,
    );
    for (const userId of recipients) {
      await queueImmediateNotification(tx, {
        organizationId: input.organizationId,
        userId,
        type: "member_approval_requested",
        scheduledAt: now,
        idempotencyKey: `member_approval_requested:${input.organizationId}:${input.pendingId}:${userId}`,
      });
    }
  });
}

export async function notifySongSuggestionRemoved(input: {
  organizationId: string;
  recipientUserId: string;
  actorUserId: string;
  now?: Date;
}): Promise<void> {
  if (input.recipientUserId === input.actorUserId) return;
  const now = input.now ?? new Date();
  const db = getDb();
  await db.transaction(async (tx) => {
    await queueImmediateNotification(tx, {
      organizationId: input.organizationId,
      userId: input.recipientUserId,
      type: "song_suggestion_removed",
      scheduledAt: now,
      idempotencyKey: `song_suggestion_removed:${input.organizationId}:${input.recipientUserId}:${now.getTime()}`,
    });
  });
}

export async function notifyMeetingSummaryWritten(input: {
  eventId: string;
  blocks: MeetingSummaryBlock[];
  now?: Date;
}): Promise<void> {
  const summary = sanitizeMeetingSummary(input.blocks);
  if (summary.length === 0) return;
  const now = input.now ?? new Date();
  const digest = createHash("sha256")
    .update(JSON.stringify(summary))
    .digest("hex")
    .slice(0, 16);
  const db = getDb();
  await db.transaction(async (tx) => {
    const [row] = await tx
      .select({
        organizationId: event.organizationId,
        suborganizationId: event.suborganizationId,
      })
      .from(event)
      .where(
        and(eq(event.id, input.eventId), sql`${event.status} <> 'cancelled'`),
      )
      .limit(1);
    if (!row) return;
    const recipients = new Set<string>();
    for (const organizationId of [
      row.organizationId,
      ...(row.suborganizationId ? [row.suborganizationId] : []),
    ]) {
      for (const userId of await getOrganizationMemberIds(tx, organizationId)) {
        recipients.add(userId);
      }
    }
    const masters = await tx
      .select({ userId: user.id })
      .from(user)
      .where(eq(user.isMasterAdmin, true));
    for (const master of masters) recipients.add(master.userId);
    for (const userId of recipients) {
      await queueImmediateNotification(tx, {
        eventId: input.eventId,
        userId,
        type: "event_meeting_summary",
        scheduledAt: now,
        idempotencyKey: `event_meeting_summary:${input.eventId}:${userId}:${digest}`,
      });
    }
  });
}

export async function notifyMemberSubstituted(input: {
  eventId: string;
  userId: string;
  now?: Date;
}): Promise<void> {
  const now = input.now ?? new Date();
  const db = getDb();
  await db.transaction(async (tx) => {
    await queueImmediateNotification(tx, {
      eventId: input.eventId,
      userId: input.userId,
      subjectUserId: input.userId,
      type: "member_substituted",
      scheduledAt: now,
      idempotencyKey: `member_substituted:${input.eventId}:${input.userId}:${now.getTime()}`,
    });
  });
}
