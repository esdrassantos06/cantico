import type { EventStatus, SetlistCategory } from "./policy";

export type EventListItem = {
  id: string;
  name: string;
  eventDate: string;
  startTime: string | null;
  status: EventStatus;
  responsibleId: string | null;
  responsibleName: string | null;
};

export type EventMinisterDto = {
  id: string;
  userId: string;
  name: string;
  email: string;
  assignment: string;
  isMinister: boolean;
};

export type EventSongDto = {
  id: string;
  eventId: string;
  slot: string;
  category: SetlistCategory;
  position: number | null;
  songId: string | null;
  versionId: string | null;
  songBank: "official" | "external";
  title: string;
  mainArtist: string;
  versionLabel: string | null;
  versionPerformer: string | null;
  versionUrl: string;
  musicalKey: string | null;
  bpm: number | null;
};

export type EventUnavailabilityDto = {
  userId: string;
  name: string;
  email: string;
  substitutedAt: string | null;
};

export type EventDetail = EventListItem & {
  ministers: EventMinisterDto[];
  songs: EventSongDto[];
  unavailabilities: EventUnavailabilityDto[];
};

export type UserOption = {
  id: string;
  name: string;
  email: string;
};
