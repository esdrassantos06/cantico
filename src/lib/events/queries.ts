import { and, asc, eq, gte, lte } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  event,
  eventMinister,
  eventSetlistReview,
  memberUnavailability,
  eventSong,
  organizationMember,
  song,
  songVersion,
  user,
  userInstrumentTag,
  userSongPreference,
} from "@/lib/db/schema";
import type {
  EventDetail,
  EventListItem,
  EventMinisterDto,
  EventSongDto,
  UserOption,
} from "./types";
import { parseMeetingTypes, sanitizeMeetingSummary } from "./policy";
import {
  EMPTY_EVENT_SONG_LINKS,
  resolveEventSongLinks,
  type EventSongLinkFields,
} from "./song-links";

export type AgendaItem = EventListItem & {
  assignment: string | null;
  isMinister: boolean | null;
};

export async function getAgendaEventsForRange(
  userId: string,
  isAdmin: boolean,
  startDate: string,
  endDate: string,
  organizationId: string,
  suborganizationId?: string | null,
): Promise<AgendaItem[]> {
  const rows = await getDb()
    .select({
      id: event.id,
      name: event.name,
      eventDate: event.eventDate,
      startTime: event.startTime,
      status: event.status,
      responsibleId: event.responsibleId,
      responsibleName: user.name,
      assignment: eventMinister.assignment,
      isMinister: eventMinister.isMinister,
    })
    .from(event)
    .leftJoin(user, eq(user.id, event.responsibleId))
    .leftJoin(
      eventMinister,
      and(
        eq(eventMinister.eventId, event.id),
        eq(eventMinister.userId, userId),
      ),
    )
    .where(
      and(
        eq(event.organizationId, organizationId),
        gte(event.eventDate, startDate),
        lte(event.eventDate, endDate),
        ...(suborganizationId
          ? [eq(event.suborganizationId, suborganizationId)]
          : []),
        ...(isAdmin ? [] : [eq(event.status, "finalized")]),
      ),
    )
    .orderBy(asc(event.eventDate), asc(event.startTime));
  return rows;
}

export async function getUpcomingAgendaEvents(
  userId: string,
  isAdmin: boolean,
  fromDate: string,
  organizationId: string,
  suborganizationId?: string | null,
  limit = 6,
): Promise<AgendaItem[]> {
  const rows = await getDb()
    .select({
      id: event.id,
      name: event.name,
      eventDate: event.eventDate,
      startTime: event.startTime,
      status: event.status,
      responsibleId: event.responsibleId,
      responsibleName: user.name,
      assignment: eventMinister.assignment,
      isMinister: eventMinister.isMinister,
    })
    .from(event)
    .leftJoin(user, eq(user.id, event.responsibleId))
    .leftJoin(
      eventMinister,
      and(
        eq(eventMinister.eventId, event.id),
        eq(eventMinister.userId, userId),
      ),
    )
    .where(
      and(
        eq(event.organizationId, organizationId),
        gte(event.eventDate, fromDate),
        ...(suborganizationId
          ? [eq(event.suborganizationId, suborganizationId)]
          : []),
        ...(isAdmin ? [] : [eq(event.status, "finalized")]),
      ),
    )
    .orderBy(asc(event.eventDate), asc(event.startTime))
    .limit(limit);
  return rows;
}

export async function getEventsList(options: {
  organizationId: string;
  suborganizationId?: string | null;
  publishedOnly?: boolean;
  userId?: string;
}): Promise<AgendaItem[]> {
  const rows = await getDb()
    .select({
      id: event.id,
      name: event.name,
      eventDate: event.eventDate,
      startTime: event.startTime,
      status: event.status,
      responsibleId: event.responsibleId,
      responsibleName: user.name,
      assignment: eventMinister.assignment,
      isMinister: eventMinister.isMinister,
    })
    .from(event)
    .leftJoin(user, eq(user.id, event.responsibleId))
    .leftJoin(
      eventMinister,
      and(
        eq(eventMinister.eventId, event.id),
        eq(eventMinister.userId, options.userId ?? ""),
      ),
    )
    .where(
      and(
        eq(event.organizationId, options.organizationId),
        ...(options.suborganizationId
          ? [eq(event.suborganizationId, options.suborganizationId)]
          : []),
        ...(options.publishedOnly ? [eq(event.status, "finalized")] : []),
      ),
    )
    .orderBy(asc(event.eventDate), asc(event.startTime));

  return rows;
}

export async function getEventDetail(
  eventId: string,
  organizationId: string,
  suborganizationId?: string | null,
  options: { includePendingSetlist?: boolean } = {},
): Promise<EventDetail | null> {
  const db = getDb();
  const [found] = await db
    .select({
      id: event.id,
      name: event.name,
      eventDate: event.eventDate,
      startTime: event.startTime,
      status: event.status,
      eventType: event.eventType,
      meetingType: event.meetingType,
      meetingSummary: event.meetingSummary,
      responsibleId: event.responsibleId,
      responsibleName: user.name,
    })
    .from(event)
    .leftJoin(user, eq(user.id, event.responsibleId))
    .where(
      and(
        eq(event.id, eventId),
        eq(event.organizationId, organizationId),
        ...(suborganizationId
          ? [eq(event.suborganizationId, suborganizationId)]
          : []),
      ),
    )
    .limit(1);
  if (!found) return null;

  const [ministers, songs, unavailabilities, reviewRows] = await Promise.all([
    db
      .select({
        id: eventMinister.id,
        userId: eventMinister.userId,
        userName: user.name,
        userEmail: user.email,
        assignment: eventMinister.assignment,
        isMinister: eventMinister.isMinister,
        isGuest: eventMinister.isGuest,
      })
      .from(eventMinister)
      .leftJoin(user, eq(user.id, eventMinister.userId))
      .where(eq(eventMinister.eventId, eventId))
      .orderBy(asc(user.name)),
    db
      .select({
        id: eventSong.id,
        eventId: eventSong.eventId,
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
      .where(eq(eventSong.eventId, eventId)),
    db
      .select({
        userId: memberUnavailability.userId,
        name: user.name,
        email: user.email,
        substitutedAt: memberUnavailability.substitutedAt,
      })
      .from(memberUnavailability)
      .innerJoin(user, eq(user.id, memberUnavailability.userId))
      .where(eq(memberUnavailability.eventId, eventId))
      .orderBy(asc(user.name)),
    db
      .select({ snapshot: eventSetlistReview.snapshot })
      .from(eventSetlistReview)
      .where(eq(eventSetlistReview.eventId, eventId))
      .limit(1),
  ]);

  const categoryOrder: Record<string, number> = {
    numbered: 0,
    offering: 1,
    communion: 2,
    post_word: 3,
  };
  const liveLinksByVersion = new Map<string, EventSongLinkFields>();
  const liveLinksBySong = new Map<string, EventSongLinkFields>();
  const songsWithLinks: EventSongDto[] = songs.map((row) => {
    const {
      liveYoutubeUrl,
      liveYoutubeMusicUrl,
      liveSpotifyUrl,
      liveVersionChordsUrl,
      liveVersionChordsVerified,
      liveSongChordsUrl,
      liveSongChordsVerified,
      ...songFields
    } = row;
    const links = resolveEventSongLinks({
      youtubeUrl: liveYoutubeUrl,
      youtubeMusicUrl: liveYoutubeMusicUrl,
      spotifyUrl: liveSpotifyUrl,
      versionChordsUrl: liveVersionChordsUrl,
      versionChordsVerified: liveVersionChordsVerified,
      songChordsUrl: liveSongChordsUrl,
      songChordsVerified: liveSongChordsVerified,
    });
    if (row.versionId) liveLinksByVersion.set(row.versionId, links);
    if (row.songId) liveLinksBySong.set(row.songId, links);
    return { ...songFields, ...links };
  });
  const approvedSnapshot = reviewRows[0]?.snapshot;
  const visibleSongs: EventSongDto[] =
    approvedSnapshot && !options.includePendingSetlist
      ? approvedSnapshot.map((row) => ({
          ...row,
          eventId,
          ...((row.versionId
            ? liveLinksByVersion.get(row.versionId)
            : undefined) ??
            (row.songId ? liveLinksBySong.get(row.songId) : undefined) ??
            EMPTY_EVENT_SONG_LINKS),
        }))
      : songsWithLinks;
  visibleSongs.sort((left: EventSongDto, right: EventSongDto) => {
    const categoryDiff =
      categoryOrder[left.category] - categoryOrder[right.category];
    if (categoryDiff !== 0) return categoryDiff;
    return (left.position ?? 0) - (right.position ?? 0);
  });

  const {
    meetingType: rawMeetingType,
    meetingSummary: rawMeetingSummary,
    ...eventFields
  } = found;
  return {
    ...eventFields,
    meetingTypes: parseMeetingTypes(rawMeetingType),
    meetingSummary: sanitizeMeetingSummary(rawMeetingSummary),
    ministers: ministers.map((row) => ({
      id: row.id,
      userId: row.userId,
      name: row.userName ?? "Convidado(a)",
      email: row.userEmail ?? "",
      assignment: row.assignment,
      isMinister: row.isMinister,
      isGuest: row.isGuest,
    })),
    songs: visibleSongs,
    unavailabilities: unavailabilities.map((row) => ({
      ...row,
      substitutedAt: row.substitutedAt ? row.substitutedAt.toISOString() : null,
    })),
  };
}

export async function getEventSetlistReview(
  eventId: string,
): Promise<{ requestedByName: string; requestedAt: string } | null> {
  const [row] = await getDb()
    .select({
      requestedByName: user.name,
      requestedAt: eventSetlistReview.requestedAt,
    })
    .from(eventSetlistReview)
    .leftJoin(user, eq(user.id, eventSetlistReview.requestedBy))
    .where(eq(eventSetlistReview.eventId, eventId))
    .limit(1);
  if (!row) return null;
  return {
    requestedByName: row.requestedByName ?? "Membro",
    requestedAt: row.requestedAt.toISOString(),
  };
}

export async function getUsersList(
  organizationId: string,
): Promise<UserOption[]> {
  return getDb()
    .select({ id: user.id, name: user.name, email: user.email })
    .from(organizationMember)
    .innerJoin(user, eq(user.id, organizationMember.userId))
    .where(eq(organizationMember.organizationId, organizationId))
    .orderBy(asc(user.name));
}

export async function getEventDates(
  organizationId: string,
  suborganizationId?: string | null,
): Promise<string[]> {
  const rows = await getDb()
    .select({ eventDate: event.eventDate })
    .from(event)
    .where(
      and(
        eq(event.organizationId, organizationId),
        ...(suborganizationId
          ? [eq(event.suborganizationId, suborganizationId)]
          : []),
      ),
    );
  return rows.map((row) => row.eventDate);
}

export async function getUserInstrumentTags(userId: string): Promise<string[]> {
  const rows = await getDb()
    .select({ tag: userInstrumentTag.tag })
    .from(userInstrumentTag)
    .where(eq(userInstrumentTag.userId, userId));
  return rows.map((row) => row.tag);
}

export async function getUserPreferredSongs(
  userId: string,
  organizationId: string,
) {
  return getDb()
    .select({
      songId: userSongPreference.songId,
      preferredKey: userSongPreference.preferredKey,
      title: song.title,
      mainArtist: song.mainArtist,
      bpm: song.bpm,
    })
    .from(userSongPreference)
    .innerJoin(song, eq(song.id, userSongPreference.songId))
    .where(
      and(
        eq(userSongPreference.userId, userId),
        eq(song.organizationId, organizationId),
      ),
    )
    .orderBy(asc(song.title));
}

export async function getSongWithVersionForEvent(
  songId: string,
  versionId: string,
  organizationId: string,
) {
  const [row] = await getDb()
    .select({
      songId: song.id,
      bank: song.bank,
      title: song.title,
      mainArtist: song.mainArtist,
      versionId: songVersion.id,
      versionLabel: songVersion.label,
      versionPerformer: songVersion.performer,
      versionUrl: songVersion.url,
      versionBpm: songVersion.bpm,
      bpm: song.bpm,
    })
    .from(song)
    .innerJoin(songVersion, eq(songVersion.songId, song.id))
    .where(
      and(
        eq(song.id, songId),
        eq(songVersion.id, versionId),
        eq(song.organizationId, organizationId),
      ),
    )
    .limit(1);

  if (!row) return null;
  const { versionBpm, ...songFields } = row;
  return { ...songFields, bpm: versionBpm ?? songFields.bpm };
}

export type EventMinisterRow = EventMinisterDto;
