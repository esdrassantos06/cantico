import { z } from "zod";

export const SONG_BANKS = ["official", "external"] as const;
export type SongBank = (typeof SONG_BANKS)[number];

export const MUSICAL_KEYS = [
  "C",
  "C#",
  "Db",
  "D",
  "D#",
  "Eb",
  "E",
  "F",
  "F#",
  "Gb",
  "G",
  "G#",
  "Ab",
  "A",
  "A#",
  "Bb",
  "B",
] as const;
export type MusicalKey = (typeof MUSICAL_KEYS)[number];

export function isSongBank(value: unknown): value is SongBank {
  return value === "official" || value === "external";
}

export function isMusicalKey(value: unknown): value is MusicalKey {
  return (
    typeof value === "string" &&
    (MUSICAL_KEYS as readonly string[]).includes(value)
  );
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const httpUrlSchema = z
  .string()
  .url("Informe uma URL válida")
  .max(2048, "URL muito longa.")
  .refine(isHttpUrl, "Informe uma URL http(s) válida");

export const songDetailsSchema = z.object({
  id: z.uuid(),
  bank: z.enum(SONG_BANKS),
  title: z.string().min(1, "Informe o título.").max(160),
  mainArtist: z.string().min(1, "Informe o artista principal.").max(160),
});
export type SongDetailsInput = z.infer<typeof songDetailsSchema>;

export const createSongSchema = z.object({
  bank: z.enum(SONG_BANKS),
  title: z.string().min(1, "Informe o título.").max(160),
  mainArtist: z.string().min(1, "Informe o artista principal.").max(160),
  versionUrl: httpUrlSchema,
});
export type CreateSongInput = z.infer<typeof createSongSchema>;

export const createVersionSchema = z.object({
  songId: z.uuid(),
  label: z.string().max(160, "Nome da versão muito longo.").optional(),
  performer: z.string().max(160, "Intérprete muito longo.").optional(),
  url: httpUrlSchema,
});
export type CreateVersionInput = z.infer<typeof createVersionSchema>;

export const setPreferenceSchema = z.object({
  songId: z.uuid(),
  key: z
    .string()
    .refine((value) => isMusicalKey(value), "Tom inválido.")
    .nullable(),
});
