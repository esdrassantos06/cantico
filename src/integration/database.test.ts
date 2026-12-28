import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  event,
  eventMinister,
  eventShare,
  eventSong,
  notificationJob,
  song,
  songVersion,
  user,
} from "@/lib/db/schema";
import { syncEventNotifications } from "@/lib/notifications/service";
import { generateShareToken, hashShareToken } from "@/lib/sharing/policy";
import { getPublicEventByToken } from "@/lib/sharing/queries";

const runIntegration =
  process.env.RUN_INTEGRATION_TESTS === "1" &&
  Boolean(process.env.DATABASE_URL);

describe.skipIf(!runIntegration)("integração com PostgreSQL", () => {
  let db: ReturnType<typeof getDb>;
  const suffix = randomUUID();
  const userId = `test-user-${suffix}`;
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
  });

  async function createTestUser() {
    await db.insert(user).values({
      id: userId,
      name: "Teste Integração",
      email: `test-${suffix}@example.test`,
      emailVerified: true,
      role: "user",
    }).onConflictDoNothing();
  }

  it("sincroniza jobs de notificação com idempotência, reagendamento e remoção de membro", async () => {
    await createTestUser();
    const [createdEvent] = await db
      .insert(event)
      .values({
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

  it("preserva snapshots do setlist após alterações no repertório", async () => {
    await createTestUser();
    const songId = randomUUID();
    const versionId = randomUUID();
    songIds.push(songId);
    await db.insert(song).values({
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
