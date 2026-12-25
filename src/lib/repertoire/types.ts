import type { SongBank } from "./policy";

export type SongVersionDto = {
  id: string;
  label: string | null;
  performer: string | null;
  url: string;
};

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
};
