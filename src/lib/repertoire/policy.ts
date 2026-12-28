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
  "Cm",
  "C#m",
  "Dm",
  "Ebm",
  "Em",
  "Fm",
  "F#m",
  "Gm",
  "Abm",
  "Am",
  "Bbm",
  "Bm",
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

export const BPM_MIN = 20;
export const BPM_MAX = 400;

export function isValidBpm(value: string): boolean {
  if (value === "") return true;
  if (!/^\d+$/.test(value)) return false;
  const bpm = Number(value);
  return bpm >= BPM_MIN && bpm <= BPM_MAX;
}

export function parseBpm(value: string | null | undefined): number | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) return null;
  const bpm = Number(trimmed);
  return bpm >= BPM_MIN && bpm <= BPM_MAX ? bpm : null;
}

export function formatBpm(bpm: number | null | undefined): string | null {
  return typeof bpm === "number" ? `${bpm} BPM` : null;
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

const optionalOriginalKeySchema = z
  .string()
  .refine(
    (value) =>
      value === "" || (MUSICAL_KEYS as readonly string[]).includes(value),
    "Tom inválido.",
  )
  .optional();

export const optionalBpmInputSchema = z
  .string()
  .trim()
  .refine(
    isValidBpm,
    `BPM deve ser um número inteiro entre ${BPM_MIN} e ${BPM_MAX}.`,
  )
  .optional();

const optionalChordsUrlSchema = z
  .union([
    z.literal(""),
    z
      .string()
      .url("Informe uma URL válida")
      .max(2048, "URL muito longa.")
      .refine(isHttpUrl, "Informe uma URL http(s) válida"),
  ])
  .optional();

export const songDetailsSchema = z.object({
  id: z.uuid(),
  bank: z.enum(SONG_BANKS),
  title: z.string().min(1, "Informe o título.").max(160),
  mainArtist: z.string().min(1, "Informe o artista principal.").max(160),
  originalKey: optionalOriginalKeySchema,
  bpm: optionalBpmInputSchema,
  chordsUrl: optionalChordsUrlSchema,
  chordsVerified: z.boolean().optional(),
});
export type SongDetailsInput = z.infer<typeof songDetailsSchema>;

export const createSongSchema = z.object({
  bank: z.enum(SONG_BANKS),
  title: z.string().min(1, "Informe o título.").max(160),
  mainArtist: z.string().min(1, "Informe o artista principal.").max(160),
  originalKey: optionalOriginalKeySchema,
  bpm: optionalBpmInputSchema,
  chordsUrl: optionalChordsUrlSchema,
  chordsVerified: z.boolean().optional(),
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

export const updateVersionSchema = createVersionSchema.extend({
  versionId: z.uuid("Versão inválida."),
});
export type UpdateVersionInput = z.infer<typeof updateVersionSchema>;

export const setPreferenceSchema = z.object({
  songId: z.uuid(),
  key: z
    .string()
    .refine((value) => isMusicalKey(value), "Tom inválido.")
    .nullable(),
});

export const bulkImportItemSchema = z.object({
  title: z.string().min(1, "Informe o título.").max(160),
  mainArtist: z.string().min(1, "Informe o artista principal.").max(160),
  versionUrl: httpUrlSchema,
  originalKey: optionalOriginalKeySchema,
  chordsUrl: optionalChordsUrlSchema,
  chordsVerified: z.boolean().optional(),
});
export type BulkImportItemInput = z.infer<typeof bulkImportItemSchema>;

export const bulkImportSchema = z.object({
  bank: z.enum(SONG_BANKS),
  items: z
    .array(bulkImportItemSchema)
    .min(1, "Adicione pelo menos uma música."),
});
export type BulkImportInput = z.infer<typeof bulkImportSchema>;

export const importDraftItemSchema = z.object({
  title: z.string().max(160),
  mainArtist: z.string().max(160),
  versionUrl: z.string().max(2048),
  originalKey: z.string().max(8),
  chordsUrl: z.string().max(2048).optional(),
  chordsVerified: z.boolean().optional(),
});
export type ImportDraftItem = z.infer<typeof importDraftItemSchema>;

