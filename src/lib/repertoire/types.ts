import type { SongBank } from "./policy";

export type SongVersionDto = {
  id: string;
  label: string | null;
  performer: string | null;
  url: string;
  youtubeUrl?: string | null;
  youtubeMusicUrl?: string | null;
  spotifyUrl?: string | null;
  musicalKey?: string | null;
  originalKey?: string | null;
  bpm?: number | null;
  chordsUrl?: string | null;
  chordsVerified?: boolean;
};

export type SongTagDto = { id: string; name: string; color: string | null };

export type SongWithVersions = {
  id: string;
  bank: SongBank;
  title: string;
  mainArtist: string;
  originalKey: string | null;
  bpm: number | null;
  chordsUrl: string | null;
  chordsVerified: boolean;
  versions: SongVersionDto[];
  tags?: SongTagDto[];
  lastSung?: { date: string; eventId: string } | null;
};
