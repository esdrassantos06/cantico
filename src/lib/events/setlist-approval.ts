import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { eventSetlistReview, eventSong } from "@/lib/db/schema";
import type { EventSongSnapshot } from "./types";

type DbClient = ReturnType<typeof getDb>;
type Transaction = Parameters<Parameters<DbClient["transaction"]>[0]>[0];

export function isSetlistApprover(role: string): boolean {
  return role === "master" || role === "admin" || role === "leader";
}

export function setlistMutationMessage(
  needsApproval: boolean,
  directMessage: string,
  pendingMessage = "Alteração enviada para aprovação de um líder ou administrador.",
): string {
  return needsApproval ? pendingMessage : directMessage;
}

export async function snapshotEventSetlist(
  tx: Transaction,
  eventId: string,
): Promise<EventSongSnapshot[]> {
  const rows = await tx
    .select({
      id: eventSong.id,
      slot: eventSong.slot,
      category: eventSong.category,
      position: eventSong.position,
      songId: eventSong.songId,
      versionId: eventSong.versionId,
      songBank: eventSong.songBank,
      title: eventSong.title,
      mainArtist: eventSong.mainArtist,
      versionLabel: eventSong.versionLabel,
      versionPerformer: eventSong.versionPerformer,
      versionUrl: eventSong.versionUrl,
      musicalKey: eventSong.musicalKey,
      bpm: eventSong.bpm,
    })
    .from(eventSong)
    .where(eq(eventSong.eventId, eventId))
    .orderBy(
      asc(eventSong.position),
      asc(eventSong.createdAt),
      asc(eventSong.id),
    );
  return rows.map((row) => ({
    ...row,
    category: row.category as EventSongSnapshot["category"],
  }));
}

export async function queueEventSetlistReview(
  tx: Transaction,
  input: {
    eventId: string;
    organizationId: string;
    requestedBy: string;
  },
): Promise<void> {
  const snapshot = await snapshotEventSetlist(tx, input.eventId);
  await tx
    .insert(eventSetlistReview)
    .values({
      eventId: input.eventId,
      organizationId: input.organizationId,
      requestedBy: input.requestedBy,
      snapshot,
    })
    .onConflictDoUpdate({
      target: eventSetlistReview.eventId,
      set: {
        requestedBy: input.requestedBy,
        requestedAt: new Date(),
      },
    });
}

export async function clearEventSetlistReview(
  tx: Transaction,
  eventId: string,
): Promise<void> {
  await tx
    .delete(eventSetlistReview)
    .where(eq(eventSetlistReview.eventId, eventId));
}

export async function restoreEventSetlistSnapshot(
  tx: Transaction,
  eventId: string,
  snapshot: EventSongSnapshot[],
): Promise<void> {
  await tx.delete(eventSong).where(eq(eventSong.eventId, eventId));
  if (snapshot.length === 0) return;
  await tx.insert(eventSong).values(
    snapshot.map((row) => ({
      id: row.id,
      eventId,
      slot: row.slot,
      category: row.category,
      position: row.position,
      songId: row.songId,
      versionId: row.versionId,
      songBank: row.songBank,
      title: row.title,
      mainArtist: row.mainArtist,
      versionLabel: row.versionLabel,
      versionPerformer: row.versionPerformer,
      versionUrl: row.versionUrl,
      musicalKey: row.musicalKey,
      bpm: row.bpm,
    })),
  );
}
