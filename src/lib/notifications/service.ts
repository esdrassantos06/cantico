import { and, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  event,
  eventMinister,
  notificationJob,
} from "@/lib/db/schema";
import { parseServerEnv } from "@/lib/env";
import {
  EVENT_UPDATE_GROUPING_MS,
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
