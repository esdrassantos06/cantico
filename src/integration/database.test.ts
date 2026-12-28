import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  event,
  eventMinister,
  eventShare,
  eventSong,
  memberUnavailability,
  notificationJob,
  organizationMember,
  song,
  songVersion,
  user,
} from "@/lib/db/schema";
import {
  queueMemberAvailabilityNotification,
  syncEventNotifications,
} from "@/lib/notifications/service";
import { generateShareToken, hashShareToken } from "@/lib/sharing/policy";
import { getPublicEventByToken } from "@/lib/sharing/queries";

const runIntegration =
  process.env.RUN_INTEGRATION_TESTS === "1" &&
  Boolean(process.env.DATABASE_URL);

describe.skipIf(!runIntegration)("integração com PostgreSQL", () => {
  let db: ReturnType<typeof getDb>;
  const suffix = randomUUID();
  const organizationId = "00000000-0000-0000-0000-000000000001";
  const userId = `test-user-${suffix}`;
  const adminUserId = `test-admin-${suffix}`;
  const eventIds: string[] = [];
  const songIds: string[] = [];

  beforeAll(() => {
    db = getDb();
  });

  afterAll(async () => {
    if (!db) return;
    for (const eventId of eventIds) {
      await db.delete(event).where(eq(event.id, eventId));
    }
    for (const songId of songIds) {
      await db.delete(song).where(eq(song.id, songId));
    }
    await db.delete(user).where(eq(user.id, userId));
    await db.delete(user).where(eq(user.id, adminUserId));
  });

  async function createTestUser() {
    await db
      .insert(user)
      .values({
        id: userId,
        name: "Teste Integração",
        email: `test-${suffix}@example.test`,
        emailVerified: true,
        role: "user",
      })
      .onConflictDoNothing();
  }

  it("sincroniza jobs de notificação com idempotência, reagendamento e remoção de membro", async () => {
    await createTestUser();
    const [createdEvent] = await db
      .insert(event)
      .values({
        organizationId,
        name: "Evento Teste Notificações",
        eventDate: "2026-12-28",
        startTime: "10:00",
        status: "finalized",
      })
      .returning({ id: event.id });
    eventIds.push(createdEvent.id);
    await db.insert(eventMinister).values({
      eventId: createdEvent.id,
      userId,
      assignment: "Violão",
      isMinister: true,
    });

    await syncEventNotifications(createdEvent.id);
    const firstJobs = await db
      .select({ type: notificationJob.notificationType })
      .from(notificationJob)
      .where(eq(notificationJob.eventId, createdEvent.id));
    expect(firstJobs.map((job) => job.type).sort()).toEqual([
      "event_published",
      "reminder_24h",
      "reminder_day",
    ]);

    await syncEventNotifications(createdEvent.id);
    const secondJobs = await db
      .select({ id: notificationJob.id })
      .from(notificationJob)
      .where(eq(notificationJob.eventId, createdEvent.id));
    expect(secondJobs).toHaveLength(3);

    await db
      .update(event)
      .set({ eventDate: "2027-01-05" })
      .where(eq(event.id, createdEvent.id));
    await syncEventNotifications(createdEvent.id);
    const afterDateChange = await db
      .select({
        id: notificationJob.id,
        status: notificationJob.status,
        type: notificationJob.notificationType,
      })
      .from(notificationJob)
      .where(eq(notificationJob.eventId, createdEvent.id));
    expect(
      afterDateChange.filter(
        (job) => job.status === "cancelled" && job.type !== "event_published",
      ).length,
    ).toBe(2);
    expect(
      afterDateChange.filter(
        (job) => job.status === "pending" && job.type !== "event_published",
      ).length,
    ).toBe(2);

    await db
      .delete(eventMinister)
      .where(eq(eventMinister.eventId, createdEvent.id));
    await syncEventNotifications(createdEvent.id);
    const afterRemoval = await db
      .select({ status: notificationJob.status })
      .from(notificationJob)
      .where(eq(notificationJob.eventId, createdEvent.id));
    expect(afterRemoval.every((job) => job.status === "cancelled")).toBe(true);
  });

  it("revoga link público de imediato e bloqueia eventos em rascunho", async () => {
    await createTestUser();
    const [createdEvent] = await db
      .insert(event)
      .values({
        organizationId,
        name: "Evento Teste Partilha",
        eventDate: "2026-12-29",
        status: "finalized",
      })
      .returning({ id: event.id });
    eventIds.push(createdEvent.id);
    const token = generateShareToken();
    const [share] = await db
      .insert(eventShare)
      .values({ eventId: createdEvent.id, tokenHash: hashShareToken(token) })
      .returning({ id: eventShare.id });

    const active = await getPublicEventByToken(token);
    expect(active?.name).toBe("Evento Teste Partilha");
    expect(active?.ministers).toEqual([]);

    await db
      .update(eventShare)
      .set({ revokedAt: new Date() })
      .where(eq(eventShare.eventId, createdEvent.id));
    expect(await getPublicEventByToken(token)).toBeNull();

    const newToken = generateShareToken();
    await db.insert(eventShare).values({
      eventId: createdEvent.id,
      tokenHash: hashShareToken(newToken),
    });
    await db
      .update(event)
      .set({ status: "draft" })
      .where(eq(event.id, createdEvent.id));
    expect(await getPublicEventByToken(newToken)).toBeNull();
    expect(share.id).toBeTruthy();
  });

  it("agrupa alterações, recalcula lembretes e cria cancelamento idempotente", async () => {
    await createTestUser();
    const [createdEvent] = await db
      .insert(event)
      .values({
        organizationId,
        name: "Evento Teste Atualização",
        eventDate: "2027-06-15",
        startTime: "10:00",
        status: "finalized",
      })
      .returning({ id: event.id });
    eventIds.push(createdEvent.id);
    await db.insert(eventMinister).values({
      eventId: createdEvent.id,
      userId,
      assignment: "Voz",
      isMinister: false,
    });

    await syncEventNotifications(createdEvent.id);
    const firstNow = new Date("2027-06-01T10:00:00.000Z");
    await syncEventNotifications(createdEvent.id, {
      notifyUpdate: true,
      now: firstNow,
    });
    const afterUpdate = await db
      .select({
        id: notificationJob.id,
        type: notificationJob.notificationType,
        status: notificationJob.status,
        scheduledAt: notificationJob.scheduledAt,
        idempotencyKey: notificationJob.idempotencyKey,
      })
      .from(notificationJob)
      .where(eq(notificationJob.eventId, createdEvent.id));
    const updatedJobs = afterUpdate.filter(
      (job) => job.type === "event_updated",
    );
    expect(updatedJobs).toHaveLength(1);
    expect(updatedJobs[0]).toMatchObject({ status: "pending" });
    expect(updatedJobs[0]?.scheduledAt.toISOString()).toBe(
      "2027-06-01T10:02:00.000Z",
    );

    await syncEventNotifications(createdEvent.id, {
      notifyUpdate: true,
      now: new Date("2027-06-01T10:00:30.000Z"),
    });
    const sameBucket = await db
      .select({ id: notificationJob.id })
      .from(notificationJob)
      .where(eq(notificationJob.eventId, createdEvent.id));
    expect(
      sameBucket.filter((job) => job.id === updatedJobs[0]?.id),
    ).toHaveLength(1);
    expect(
      (
        await db
          .select({ id: notificationJob.id })
          .from(notificationJob)
          .where(eq(notificationJob.eventId, createdEvent.id))
      ).filter((job) => job.id === updatedJobs[0]?.id),
    ).toHaveLength(1);

    await syncEventNotifications(createdEvent.id, {
      notifyUpdate: true,
      now: new Date("2027-06-01T10:03:00.000Z"),
    });
    const afterSecondBucket = await db
      .select({
        id: notificationJob.id,
        status: notificationJob.status,
        type: notificationJob.notificationType,
      })
      .from(notificationJob)
      .where(eq(notificationJob.eventId, createdEvent.id));
    const updatedAfterSecond = afterSecondBucket.filter(
      (job) => job.type === "event_updated",
    );
    expect(updatedAfterSecond).toHaveLength(2);
    expect(
      updatedAfterSecond.filter((job) => job.status === "pending"),
    ).toHaveLength(1);
    expect(
      updatedAfterSecond.filter((job) => job.status === "cancelled"),
    ).toHaveLength(1);

    await db
      .update(event)
      .set({ status: "cancelled" })
      .where(eq(event.id, createdEvent.id));
    await syncEventNotifications(createdEvent.id);
    const afterCancel = await db
      .select({
        type: notificationJob.notificationType,
        status: notificationJob.status,
      })
      .from(notificationJob)
      .where(eq(notificationJob.eventId, createdEvent.id));
    expect(afterCancel.filter((job) => job.status === "pending")).toEqual([
      { type: "event_cancelled", status: "pending" },
    ]);
    expect(
      afterCancel.filter(
        (job) => job.type !== "event_cancelled" && job.status !== "cancelled",
      ),
    ).toEqual([]);

    await syncEventNotifications(createdEvent.id);
    const afterSecondCancel = await db
      .select({ id: notificationJob.id })
      .from(notificationJob)
      .where(eq(notificationJob.eventId, createdEvent.id));
    expect(afterSecondCancel).toHaveLength(afterCancel.length);
  });

  it("notifica admins sobre indisponibilidade por evento e resolve sem reabrir jobs", async () => {
    await createTestUser();
    await db
      .insert(user)
      .values({
        id: adminUserId,
        name: "Admin Integração",
        email: `admin-${suffix}@example.test`,
        emailVerified: true,
        role: "user",
      })
      .onConflictDoNothing();
    await db
      .insert(organizationMember)
      .values({
        organizationId,
        userId: adminUserId,
        role: "admin",
      })
      .onConflictDoNothing();
    const [createdEvent] = await db
      .insert(event)
      .values({
        organizationId,
        name: "Evento Teste Disponibilidade",
        eventDate: "2099-12-28",
        startTime: "10:00",
        status: "finalized",
      })
      .returning({ id: event.id });
    eventIds.push(createdEvent.id);
    await db.insert(eventMinister).values({
      eventId: createdEvent.id,
      userId,
      assignment: "Voz",
      isMinister: false,
    });
    await db.insert(memberUnavailability).values({
      eventId: createdEvent.id,
      userId,
    });

    await queueMemberAvailabilityNotification({
      eventId: createdEvent.id,
      subjectUserId: userId,
      available: false,
      now: new Date("2099-12-01T10:00:00.000Z"),
    });
    const unavailableJobs = await db
      .select({
        type: notificationJob.notificationType,
        status: notificationJob.status,
        userId: notificationJob.userId,
        subjectUserId: notificationJob.subjectUserId,
      })
      .from(notificationJob)
      .where(eq(notificationJob.eventId, createdEvent.id));
    expect(
      unavailableJobs.filter((job) => job.type === "member_unavailable"),
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          userId: adminUserId,
          subjectUserId: userId,
          status: "pending",
        }),
      ]),
    );

    await queueMemberAvailabilityNotification({
      eventId: createdEvent.id,
      subjectUserId: userId,
      available: true,
      now: new Date("2099-12-01T10:05:00.000Z"),
    });
    const afterAvailable = await db
      .select({
        type: notificationJob.notificationType,
        status: notificationJob.status,
        userId: notificationJob.userId,
      })
      .from(notificationJob)
      .where(eq(notificationJob.eventId, createdEvent.id));
    expect(
      afterAvailable.filter(
        (job) =>
          job.type === "member_unavailable" &&
          job.userId === adminUserId &&
          job.status === "pending",
      ),
    ).toEqual([]);
    expect(
      afterAvailable.filter(
        (job) =>
          job.type === "member_available" &&
          job.userId === adminUserId &&
          job.status === "pending",
      ),
    ).toHaveLength(1);

    await db
      .update(event)
      .set({ status: "cancelled" })
      .where(eq(event.id, createdEvent.id));
    await syncEventNotifications(createdEvent.id);
    const afterCancel = await db
      .select({
        type: notificationJob.notificationType,
        status: notificationJob.status,
      })
      .from(notificationJob)
      .where(eq(notificationJob.eventId, createdEvent.id));
    expect(
      afterCancel.filter(
        (job) => job.type === "member_available" && job.status === "pending",
      ),
    ).toEqual([]);
  });

  it("preserva snapshots do setlist após alterações no repertório", async () => {
    await createTestUser();
    const songId = randomUUID();
    const versionId = randomUUID();
    songIds.push(songId);
    await db.insert(song).values({
      organizationId,
      id: songId,
      bank: "official",
      title: "Título Original",
      mainArtist: "Artista Original",
    });
    await db.insert(songVersion).values({
      id: versionId,
      songId,
      label: "Original",
      performer: "Artista Original",
      url: "https://example.test/original",
    });
    const [createdEvent] = await db
      .insert(event)
      .values({
        organizationId,
        name: "Evento Teste Snapshot",
        eventDate: "2026-12-30",
        status: "finalized",
      })
      .returning({ id: event.id });
    eventIds.push(createdEvent.id);
    await db.insert(eventSong).values({
      eventId: createdEvent.id,
      slot: "numbered:1",
      category: "numbered",
      position: 1,
      songId,
      versionId,
      songBank: "official",
      title: "Título Original",
      mainArtist: "Artista Original",
      versionLabel: "Original",
      versionPerformer: "Artista Original",
      versionUrl: "https://example.test/original",
      musicalKey: "G",
    });

    await db
      .update(song)
      .set({ title: "Título Alterado" })
      .where(eq(song.id, songId));
    await db
      .update(songVersion)
      .set({ url: "https://example.test/alterado" })
      .where(eq(songVersion.id, versionId));

    const [snapshot] = await db
      .select({
        title: eventSong.title,
        versionUrl: eventSong.versionUrl,
        musicalKey: eventSong.musicalKey,
      })
      .from(eventSong)
      .where(eq(eventSong.eventId, createdEvent.id));
    expect(snapshot).toEqual({
      title: "Título Original",
      versionUrl: "https://example.test/original",
      musicalKey: "G",
    });
  });
});
