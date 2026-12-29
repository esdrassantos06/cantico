import { and, asc, desc, eq, lte } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { getDb } from "@/lib/db";
import {
  event,
  eventSong,
  song,
  songTag,
  songTagLink,
  songVersion,
  userSongPreference,
} from "@/lib/db/schema";
import type { SongBank } from "./policy";
import type { SongWithVersions } from "./types";

function todayInTimeZone(): string {
  const timeZone = process.env.APP_TIMEZONE?.trim() || "Europe/Lisbon";
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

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
      versionYoutubeUrl: songVersion.youtubeUrl,
      versionYoutubeMusicUrl: songVersion.youtubeMusicUrl,
      versionSpotifyUrl: songVersion.spotifyUrl,
      versionOriginalKey: songVersion.originalKey,
      versionBpm: songVersion.bpm,
      versionMusicalKey: songVersion.musicalKey,
      versionChordsUrl: songVersion.chordsUrl,
      versionChordsVerified: songVersion.chordsVerified,
    })
    .from(song)
    .leftJoin(songVersion, eq(songVersion.songId, song.id))
    .where(and(eq(song.bank, bank), eq(song.organizationId, organizationId)))
    .orderBy(asc(song.title), asc(songVersion.createdAt));

  const [tagRows, lastSungRows] = await Promise.all([
    db
      .select({
        songId: songTagLink.songId,
        id: songTag.id,
        name: songTag.name,
        color: songTag.color,
      })
      .from(songTagLink)
      .innerJoin(songTag, eq(songTag.id, songTagLink.tagId))
      .innerJoin(song, eq(song.id, songTagLink.songId))
      .where(eq(song.organizationId, organizationId))
      .orderBy(asc(songTag.name)),
    db
      .select({
        songId: eventSong.songId,
        eventId: event.id,
        eventDate: event.eventDate,
      })
      .from(eventSong)
      .innerJoin(event, eq(event.id, eventSong.eventId))
      .where(
        and(
          eq(event.organizationId, organizationId),
          eq(event.status, "finalized"),
          lte(event.eventDate, todayInTimeZone()),
          eq(eventSong.songBank, "official"),
        ),
      )
      .orderBy(desc(event.eventDate)),
  ]);
  const tagsBySong = new Map<
    string,
    { id: string; name: string; color: string | null }[]
  >();
  for (const tag of tagRows) {
    tagsBySong.set(tag.songId, [
      ...(tagsBySong.get(tag.songId) ?? []),
      { id: tag.id, name: tag.name, color: tag.color },
    ]);
  }
  const lastSungBySong = new Map<string, { date: string; eventId: string }>();
  for (const row of lastSungRows) {
    if (!row.songId || lastSungBySong.has(row.songId)) continue;
    lastSungBySong.set(row.songId, {
      date: row.eventDate,
      eventId: row.eventId,
    });
  }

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
        tags: tagsBySong.get(row.id) ?? [],
        lastSung: lastSungBySong.get(row.id) ?? null,
      };
      songs.set(row.id, entry);
    }
    if (row.versionId) {
      const versionOriginalKey =
        row.versionMusicalKey ?? row.versionOriginalKey ?? null;
      entry.originalKey ??= versionOriginalKey;
      entry.bpm ??= row.versionBpm ?? null;
      if (!entry.chordsUrl && row.versionChordsUrl) {
        entry.chordsUrl = row.versionChordsUrl;
        entry.chordsVerified = row.versionChordsVerified ?? false;
      }
      entry.versions.push({
        id: row.versionId,
        label: row.versionLabel ?? null,
        performer: row.versionPerformer ?? null,
        url: row.versionUrl ?? "",
        youtubeUrl: row.versionYoutubeUrl,
        youtubeMusicUrl: row.versionYoutubeMusicUrl,
        spotifyUrl: row.versionSpotifyUrl,
        originalKey: versionOriginalKey,
        bpm: row.versionBpm,
        chordsUrl: row.versionChordsUrl,
        chordsVerified: row.versionChordsVerified ?? false,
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

  return Object.fromEntries(rows.map((row) => [row.songId, row.preferredKey]));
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
    .where(and(eq(song.id, songId), eq(song.organizationId, organizationId)))
    .limit(1);
  if (!found) return null;

  const versionRows = await db
    .select({
      id: songVersion.id,
      label: songVersion.label,
      performer: songVersion.performer,
      url: songVersion.url,
      youtubeUrl: songVersion.youtubeUrl,
      youtubeMusicUrl: songVersion.youtubeMusicUrl,
      spotifyUrl: songVersion.spotifyUrl,
      versionOriginalKey: songVersion.originalKey,
      versionMusicalKey: songVersion.musicalKey,
      bpm: songVersion.bpm,
      chordsUrl: songVersion.chordsUrl,
      chordsVerified: songVersion.chordsVerified,
    })
    .from(songVersion)
    .where(eq(songVersion.songId, songId))
    .orderBy(asc(songVersion.createdAt));
  const versions = versionRows.map(
    ({ versionOriginalKey, versionMusicalKey, ...version }) => ({
      ...version,
      originalKey: versionMusicalKey ?? versionOriginalKey,
    }),
  );

  const tags = await db
    .select({ id: songTag.id, name: songTag.name, color: songTag.color })
    .from(songTagLink)
    .innerJoin(songTag, eq(songTag.id, songTagLink.tagId))
    .where(eq(songTagLink.songId, songId))
    .orderBy(asc(songTag.name));

  return { ...found, versions, tags };
}

export async function getSongTags(organizationId: string) {
  return getDb()
    .select({ id: songTag.id, name: songTag.name, color: songTag.color })
    .from(songTag)
    .where(eq(songTag.organizationId, organizationId))
    .orderBy(asc(songTag.name));
}
