import { and, asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { getDb } from "@/lib/db";
import { song, songVersion, userSongPreference } from "@/lib/db/schema";
import type { SongBank } from "./policy";
import type { SongWithVersions } from "./types";

export async function getSongsByBank(
  bank: SongBank,
  organizationId: string,
): Promise<SongWithVersions[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    bank === "official" ? CACHE_TAGS.officialSongs : CACHE_TAGS.externalSongs,
  );

  const db = getDb();
  const rows = await db
    .select({
      id: song.id,
      bank: song.bank,
      title: song.title,
      mainArtist: song.mainArtist,
      originalKey: song.originalKey,
      bpm: song.bpm,
      chordsUrl: song.chordsUrl,
      chordsVerified: song.chordsVerified,
      versionId: songVersion.id,
      versionLabel: songVersion.label,
      versionPerformer: songVersion.performer,
      versionUrl: songVersion.url,
    })
    .from(song)
    .leftJoin(songVersion, eq(songVersion.songId, song.id))
    .where(
      and(
        eq(song.bank, bank),
        eq(song.organizationId, organizationId),
      ),
    )
    .orderBy(asc(song.title), asc(songVersion.createdAt));

  const songs = new Map<string, SongWithVersions>();
  for (const row of rows) {
    let entry = songs.get(row.id);
    if (!entry) {
      entry = {
        id: row.id,
        bank: row.bank,
        title: row.title,
        mainArtist: row.mainArtist,
        originalKey: row.originalKey,
        bpm: row.bpm,
        chordsUrl: row.chordsUrl,
        chordsVerified: row.chordsVerified,
        versions: [],
      };
      songs.set(row.id, entry);
    }
    if (row.versionId) {
      entry.versions.push({
        id: row.versionId,
        label: row.versionLabel ?? null,
        performer: row.versionPerformer ?? null,
        url: row.versionUrl ?? "",
      });
    }
  }

  return Array.from(songs.values());
}

export async function getUserPreferredKeys(
  userId: string,
): Promise<Record<string, string>> {
  const rows = await getDb()
    .select({
      songId: userSongPreference.songId,
      preferredKey: userSongPreference.preferredKey,
    })
    .from(userSongPreference)
    .where(eq(userSongPreference.userId, userId));

  return Object.fromEntries(
    rows.map((row) => [row.songId, row.preferredKey]),
  );
}

export async function getSongById(songId: string, organizationId: string) {
  const db = getDb();
  const [found] = await db
    .select({
      id: song.id,
      bank: song.bank,
      title: song.title,
      mainArtist: song.mainArtist,
      originalKey: song.originalKey,
      bpm: song.bpm,
      chordsUrl: song.chordsUrl,
      chordsVerified: song.chordsVerified,
    })
    .from(song)
    .where(
      and(eq(song.id, songId), eq(song.organizationId, organizationId)),
    )
    .limit(1);
  if (!found) return null;

  const versions = await db
    .select({
      id: songVersion.id,
      label: songVersion.label,
      performer: songVersion.performer,
      url: songVersion.url,
    })
    .from(songVersion)
    .where(eq(songVersion.songId, songId))
    .orderBy(asc(songVersion.createdAt));

  return { ...found, versions };
}
