import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  event,
  eventMinister,
  notificationJob,
} from "@/lib/db/schema";
import { parseServerEnv } from "@/lib/env";
import {
  getReminderSchedule,
  notificationJobKey,
} from "./policy";

export async function syncEventNotifications(eventId: string): Promise<void> {
  const env = parseServerEnv();
  const db = getDb();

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

    if (currentEvent.status !== "finalized") {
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

    const ministers = await tx
      .select({ userId: eventMinister.userId })
      .from(eventMinister)
      .where(eq(eventMinister.eventId, eventId));
    const schedule = getReminderSchedule(
      currentEvent.eventDate,
      currentEvent.startTime,
      env.APP_TIMEZONE,
      env.DEFAULT_EVENT_TIME,
    );
    const now = new Date();
    const desired = new Map<
      string,
      {
        userId: string;
        type: "event_published" | "reminder_24h" | "reminder_day";
        scheduledAt: Date;
      }
    >();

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
    }

    const existing = await tx
      .select({
        id: notificationJob.id,
        idempotencyKey: notificationJob.idempotencyKey,
        status: notificationJob.status,
        scheduledAt: notificationJob.scheduledAt,
      })
      .from(notificationJob)
      .where(eq(notificationJob.eventId, eventId));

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
