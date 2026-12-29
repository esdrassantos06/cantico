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

function hostMatches(value: string, hosts: string[]): boolean {
  if (!isHttpUrl(value)) return false;
  try {
    const host = new URL(value).hostname.toLowerCase().replace(/^www\./, "");
    return hosts.includes(host);
  } catch {
    return false;
  }
}

export const youtubeUrlSchema = z
  .union([
    z.literal(""),
    z
      .string()
      .url("Informe uma URL válida.")
      .max(2048, "URL muito longa.")
      .refine(
        (value) =>
          hostMatches(value, [
            "youtube.com",
            "m.youtube.com",
            "youtu.be",
            "youtube-nocookie.com",
          ]),
        "Informe um link do YouTube.",
      ),
  ])
  .optional();

export const youtubeMusicUrlSchema = z
  .union([
    z.literal(""),
    z
      .string()
      .url("Informe uma URL válida.")
      .max(2048, "URL muito longa.")
      .refine(
        (value) => hostMatches(value, ["music.youtube.com"]),
        "Informe um link do YouTube Music.",
      ),
  ])
  .optional();

export const spotifyUrlSchema = z
  .union([
    z.literal(""),
    z
      .string()
      .url("Informe uma URL válida.")
      .max(2048, "URL muito longa.")
      .refine(
        (value) => hostMatches(value, ["open.spotify.com", "spotify.com"]),
        "Informe um link do Spotify.",
      ),
  ])
  .optional();

const versionFieldsShape = {
  label: z.string().max(160, "Nome da versão muito longo.").optional(),
  performer: z.string().max(160, "Intérprete muito longo.").optional(),
  youtubeUrl: youtubeUrlSchema,
  youtubeMusicUrl: youtubeMusicUrlSchema,
  spotifyUrl: spotifyUrlSchema,
  originalKey: optionalOriginalKeySchema,
  bpm: optionalBpmInputSchema,
  musicalKey: optionalOriginalKeySchema,
  chordsUrl: optionalChordsUrlSchema,
  chordsVerified: z.boolean().optional(),
};

function requireMediaLink(
  data: { youtubeUrl?: string; youtubeMusicUrl?: string; spotifyUrl?: string },
  ctx: z.RefinementCtx,
) {
  if (!data.youtubeUrl && !data.youtubeMusicUrl && !data.spotifyUrl) {
    ctx.addIssue({
      code: "custom",
      path: ["youtubeUrl"],
      message: "Informe pelo menos um link YouTube, YouTube Music ou Spotify.",
    });
  }
}

const extraVersionSchema = z
  .object({
    ...versionFieldsShape,
    label: z
      .string({ error: "Dê um nome à versão." })
      .trim()
      .min(1, "Dê um nome à versão.")
      .max(160, "Nome da versão muito longo."),
  })
  .superRefine(requireMediaLink);

export const createSongSchema = z
  .object({
    bank: z.enum(SONG_BANKS),
    title: z.string().min(1, "Informe o título.").max(160),
    mainArtist: z.string().min(1, "Informe o artista principal.").max(160),
    originalKey: optionalOriginalKeySchema,
    bpm: optionalBpmInputSchema,
    chordsUrl: optionalChordsUrlSchema,
    chordsVerified: z.boolean().optional(),
    suggestionId: z.uuid().optional(),
    versionUrl: httpUrlSchema.optional(),
    version: z.object(versionFieldsShape).optional(),
    extraVersions: z.array(extraVersionSchema).max(10).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.version) {
      requireMediaLink(
        data.version as typeof data.version & {
          youtubeUrl?: string;
          youtubeMusicUrl?: string;
          spotifyUrl?: string;
        },
        ctx,
      );
    } else if (!data.versionUrl) {
      ctx.addIssue({
        code: "custom",
        path: ["versionUrl"],
        message:
          "Informe pelo menos um link YouTube, YouTube Music ou Spotify.",
      });
    }
    for (const [index, extra] of (data.extraVersions ?? []).entries()) {
      if (!extra.youtubeUrl && !extra.youtubeMusicUrl && !extra.spotifyUrl) {
        ctx.addIssue({
          code: "custom",
          path: ["extraVersions", index, "youtubeUrl"],
          message: "Informe pelo menos um link de mídia.",
        });
      }
    }
  });
export type CreateSongInput = z.infer<typeof createSongSchema>;

export const versionFormSchema = z
  .object(versionFieldsShape)
  .superRefine(requireMediaLink);
export type VersionFormInput = z.infer<typeof versionFormSchema>;

export const createVersionSchema = z
  .object({
    ...versionFieldsShape,
    songId: z.uuid(),
    label: z
      .string({ error: "Dê um nome à versão." })
      .trim()
      .min(1, "Dê um nome à versão.")
      .max(160, "Nome da versão muito longo."),
  })
  .superRefine(requireMediaLink);
export type CreateVersionInput = z.infer<typeof createVersionSchema>;

export const updateVersionSchema = z
  .object({
    ...versionFieldsShape,
    songId: z.uuid(),
    versionId: z.uuid("Versão inválida."),
  })
  .superRefine(requireMediaLink);
export type UpdateVersionInput = z.infer<typeof updateVersionSchema>;

export function primaryVersionUrl(input: {
  youtubeUrl?: string | null;
  youtubeMusicUrl?: string | null;
  spotifyUrl?: string | null;
  url?: string | null;
}): string {
  return (
    input.youtubeUrl?.trim() ||
    input.youtubeMusicUrl?.trim() ||
    input.spotifyUrl?.trim() ||
    input.url?.trim() ||
    ""
  );
}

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
