import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  event,
  eventMinister,
  eventSetlistReview,
  eventShare,
  eventSong,
  organization,
  song,
  songVersion,
  user,
} from "@/lib/db/schema";
import {
  parseLogoInvertTheme,
  type LogoInvertTheme,
} from "@/lib/brand/logo-invert";
import {
  canViewPublicEvent,
  hashShareToken,
  isShareTokenFormat,
} from "./policy";
import {
  sanitizeMeetingSummary,
  type MeetingSummaryBlock,
} from "@/lib/events/policy";
import {
  EMPTY_EVENT_SONG_LINKS,
  resolveEventSongLinks,
  type EventSongLinkFields,
} from "@/lib/events/song-links";

export type PublicEventMinister = {
  name: string;
  assignment: string;
  isMinister: boolean;
};

export type PublicEventSong = EventSongLinkFields & {
  id: string;
  slot: string;
  category: "numbered" | "offering" | "communion" | "post_word";
  position: number | null;
  title: string;
  mainArtist: string;
  versionLabel: string | null;
  versionPerformer: string | null;
  versionUrl: string;
  musicalKey: string | null;
  bpm: number | null;
};

export type PublicEvent = {
  organizationName: string;
  organizationLogoSmallUrl: string | null;
  organizationLogoLargeUrl: string | null;
  organizationFaviconUrl: string | null;
  organizationLogoSmallInvertTheme: LogoInvertTheme;
  organizationLogoLargeInvertTheme: LogoInvertTheme;
  organizationHideBrandName: boolean;
  id: string;
  name: string;
  eventDate: string;
  startTime: string | null;
  status: "draft" | "finalized" | "cancelled";
  calendarSequence: number;
  updatedAt: Date;
  responsibleName: string | null;
  meetingSummary: MeetingSummaryBlock[];
  ministers: PublicEventMinister[];
  songs: PublicEventSong[];
};

export type PublicSong = {
  organizationName: string;
  organizationLogoSmallUrl: string | null;
  organizationLogoLargeUrl: string | null;
  organizationFaviconUrl: string | null;
  organizationLogoSmallInvertTheme: LogoInvertTheme;
  organizationLogoLargeInvertTheme: LogoInvertTheme;
  organizationHideBrandName: boolean;
  id: string;
  title: string;
  mainArtist: string;
  bank: "official" | "external";
  originalKey: string | null;
  bpm: number | null;
  chordsUrl: string | null;
  chordsVerified: boolean;
  versions: {
    id: string;
    label: string | null;
    performer: string | null;
    url: string;
    youtubeUrl: string | null;
    youtubeMusicUrl: string | null;
    spotifyUrl: string | null;
    originalKey: string | null;
    bpm: number | null;
    chordsUrl: string | null;
    chordsVerified: boolean;
  }[];
};

export async function getActiveEventShare(eventId: string) {
  const [share] = await getDb()
    .select({
      id: eventShare.id,
      createdAt: eventShare.createdAt,
    })
    .from(eventShare)
    .where(and(eq(eventShare.eventId, eventId), isNull(eventShare.revokedAt)))
    .orderBy(desc(eventShare.createdAt))
    .limit(1);
  return share ?? null;
}

export async function getPublicEventByToken(
  token: string,
): Promise<PublicEvent | null> {
  if (!isShareTokenFormat(token)) return null;
  const db = getDb();
  const [row] = await db
    .select({
      eventId: event.id,
      name: event.name,
      eventDate: event.eventDate,
      startTime: event.startTime,
      status: event.status,
      meetingSummary: event.meetingSummary,
      calendarSequence: event.calendarSequence,
      updatedAt: event.updatedAt,
      revokedAt: eventShare.revokedAt,
      responsibleName: user.name,
      organizationName: organization.name,
      organizationLogoSmallUrl: organization.logoSmallUrl,
      organizationLogoLargeUrl: organization.logoLargeUrl,
      organizationFaviconUrl: organization.faviconUrl,
      organizationLogoSmallInvertTheme: organization.logoSmallInvertTheme,
      organizationLogoLargeInvertTheme: organization.logoLargeInvertTheme,
      organizationHideBrandName: organization.hideBrandName,
    })
    .from(eventShare)
    .innerJoin(event, eq(event.id, eventShare.eventId))
    .innerJoin(organization, eq(organization.id, event.organizationId))
    .leftJoin(user, eq(user.id, event.responsibleId))
    .where(eq(eventShare.tokenHash, hashShareToken(token)))
    .limit(1);
  if (!row || !canViewPublicEvent(row.status, row.revokedAt)) return null;

  const [ministers, songs, reviewRows] = await Promise.all([
    db
      .select({
        name: user.name,
        assignment: eventMinister.assignment,
        isMinister: eventMinister.isMinister,
        isGuest: eventMinister.isGuest,
      })
      .from(eventMinister)
      .leftJoin(user, eq(user.id, eventMinister.userId))
      .where(eq(eventMinister.eventId, row.eventId))
      .orderBy(asc(user.name)),
    db
      .select({
        id: eventSong.id,
        slot: eventSong.slot,
        category: eventSong.category,
        position: eventSong.position,
        songId: eventSong.songId,
        versionId: eventSong.versionId,
        title: eventSong.title,
        mainArtist: eventSong.mainArtist,
        versionLabel: eventSong.versionLabel,
        versionPerformer: eventSong.versionPerformer,
        versionUrl: eventSong.versionUrl,
        musicalKey: eventSong.musicalKey,
        bpm: eventSong.bpm,
        liveYoutubeUrl: songVersion.youtubeUrl,
        liveYoutubeMusicUrl: songVersion.youtubeMusicUrl,
        liveSpotifyUrl: songVersion.spotifyUrl,
        liveVersionChordsUrl: songVersion.chordsUrl,
        liveVersionChordsVerified: songVersion.chordsVerified,
        liveSongChordsUrl: song.chordsUrl,
        liveSongChordsVerified: song.chordsVerified,
      })
      .from(eventSong)
      .leftJoin(songVersion, eq(songVersion.id, eventSong.versionId))
      .leftJoin(song, eq(song.id, eventSong.songId))
      .where(eq(eventSong.eventId, row.eventId)),
    db
      .select({ snapshot: eventSetlistReview.snapshot })
      .from(eventSetlistReview)
      .where(eq(eventSetlistReview.eventId, row.eventId))
      .limit(1),
  ]);

  const order: Record<string, number> = {
    numbered: 0,
    offering: 1,
    communion: 2,
    post_word: 3,
  };
  const liveLinksByVersion = new Map<string, EventSongLinkFields>();
  const liveLinksBySong = new Map<string, EventSongLinkFields>();
  const songsWithLinks: PublicEventSong[] = songs.map((item) => {
    const {
      songId,
      versionId,
      liveYoutubeUrl,
      liveYoutubeMusicUrl,
      liveSpotifyUrl,
      liveVersionChordsUrl,
      liveVersionChordsVerified,
      liveSongChordsUrl,
      liveSongChordsVerified,
      ...songFields
    } = item;
    const links = resolveEventSongLinks({
      youtubeUrl: liveYoutubeUrl,
      youtubeMusicUrl: liveYoutubeMusicUrl,
      spotifyUrl: liveSpotifyUrl,
      versionChordsUrl: liveVersionChordsUrl,
      versionChordsVerified: liveVersionChordsVerified,
      songChordsUrl: liveSongChordsUrl,
      songChordsVerified: liveSongChordsVerified,
    });
    if (versionId) liveLinksByVersion.set(versionId, links);
    if (songId) liveLinksBySong.set(songId, links);
    return { ...songFields, ...links };
  });
  const approvedSnapshot = reviewRows[0]?.snapshot;
  const visibleSongs: PublicEventSong[] = approvedSnapshot
    ? approvedSnapshot.map((item) => ({
        id: item.id,
        slot: item.slot,
        category: item.category,
        position: item.position,
        title: item.title,
        mainArtist: item.mainArtist,
        versionLabel: item.versionLabel,
        versionPerformer: item.versionPerformer,
        versionUrl: item.versionUrl,
        musicalKey: item.musicalKey,
        bpm: item.bpm,
        ...((item.versionId
          ? liveLinksByVersion.get(item.versionId)
          : undefined) ??
          (item.songId ? liveLinksBySong.get(item.songId) : undefined) ??
          EMPTY_EVENT_SONG_LINKS),
      }))
    : songsWithLinks;
  visibleSongs.sort((left, right) => {
    const categoryDiff = order[left.category] - order[right.category];
    if (categoryDiff !== 0) return categoryDiff;
    return (left.position ?? 0) - (right.position ?? 0);
  });

  return {
    organizationName: row.organizationName,
    organizationLogoSmallUrl: row.organizationLogoSmallUrl,
    organizationLogoLargeUrl: row.organizationLogoLargeUrl,
    organizationFaviconUrl: row.organizationFaviconUrl,
    organizationLogoSmallInvertTheme: parseLogoInvertTheme(
      row.organizationLogoSmallInvertTheme,
    ),
    organizationLogoLargeInvertTheme: parseLogoInvertTheme(
      row.organizationLogoLargeInvertTheme,
    ),
    organizationHideBrandName: row.organizationHideBrandName,
    id: row.eventId,
    name: row.name,
    eventDate: row.eventDate,
    startTime: row.startTime,
    status: row.status,
    calendarSequence: row.calendarSequence,
    updatedAt: row.updatedAt,
    responsibleName: row.responsibleName,
    meetingSummary: sanitizeMeetingSummary(row.meetingSummary),
    ministers: ministers.map((item) => ({
      name: item.isGuest ? "Convidado(a)" : (item.name ?? "Membro"),
      assignment: item.assignment,
      isMinister: item.isMinister,
    })),
    songs: visibleSongs,
  };
}

export async function getPublicSongById(
  songId: string,
): Promise<PublicSong | null> {
  if (!/^[0-9a-f-]{36}$/i.test(songId)) return null;
  const db = getDb();
  const [found] = await db
    .select({
      id: song.id,
      title: song.title,
      mainArtist: song.mainArtist,
      bank: song.bank,
      originalKey: song.originalKey,
      bpm: song.bpm,
      chordsUrl: song.chordsUrl,
      chordsVerified: song.chordsVerified,
      organizationName: organization.name,
      organizationLogoSmallUrl: organization.logoSmallUrl,
      organizationLogoLargeUrl: organization.logoLargeUrl,
      organizationFaviconUrl: organization.faviconUrl,
      organizationLogoSmallInvertTheme: organization.logoSmallInvertTheme,
      organizationLogoLargeInvertTheme: organization.logoLargeInvertTheme,
      organizationHideBrandName: organization.hideBrandName,
    })
    .from(song)
    .innerJoin(organization, eq(organization.id, song.organizationId))
    .where(eq(song.id, songId))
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
  return {
    ...found,
    organizationLogoSmallInvertTheme: parseLogoInvertTheme(
      found.organizationLogoSmallInvertTheme,
    ),
    organizationLogoLargeInvertTheme: parseLogoInvertTheme(
      found.organizationLogoLargeInvertTheme,
    ),
    versions,
  };
}
