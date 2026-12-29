import { z } from "zod";
import { MUSICAL_KEYS, optionalBpmInputSchema } from "@/lib/repertoire/policy";

export const MAX_NUMBERED_SONGS = 10;
export const DEFAULT_VISIBLE_NUMBERED_SONGS = 4;
export const MAX_EXTERNAL_SONGS = 3;

export const SETLIST_CATEGORIES = [
  "numbered",
  "offering",
  "communion",
  "post_word",
] as const;
export type SetlistCategory = (typeof SETLIST_CATEGORIES)[number];

export const SPECIAL_CATEGORIES = [
  "offering",
  "communion",
  "post_word",
] as const;
export type SpecialCategory = (typeof SPECIAL_CATEGORIES)[number];

export const SETLIST_CATEGORY_LABELS: Record<SetlistCategory, string> = {
  numbered: "Numerada",
  offering: "Oferta",
  communion: "Ceia",
  post_word: "Pós Palavra",
};

export const EVENT_STATUSES = ["draft", "finalized", "cancelled"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  draft: "Rascunho",
  finalized: "Publicado",
  cancelled: "Cancelado",
};

export const EVENT_TYPES = ["service", "meeting"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const MEETING_TYPES = [
  "extraordinary_meeting",
  "monthly_meeting",
  "technical_rehearsal",
] as const;
export type MeetingType = (typeof MEETING_TYPES)[number];

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  service: "Culto ou evento",
  meeting: "Reunião",
};

export const MEETING_TYPE_LABELS: Record<MeetingType, string> = {
  extraordinary_meeting: "Reunião Extraordinária",
  monthly_meeting: "Reunião Mensal",
  technical_rehearsal: "Ensaio Técnico",
};

export const MEETING_SUMMARY_BLOCK_TYPES = [
  "heading",
  "subheading",
  "paragraph",
  "quote",
  "list",
] as const;
export type MeetingSummaryBlockType =
  (typeof MEETING_SUMMARY_BLOCK_TYPES)[number];

export type MeetingSummaryBlock = {
  type: MeetingSummaryBlockType;
  text: string;
};

export const MEETING_SUMMARY_BLOCK_LABELS: Record<
  MeetingSummaryBlockType,
  string
> = {
  heading: "Título",
  subheading: "Subtítulo",
  paragraph: "Parágrafo",
  quote: "Citação",
  list: "Lista",
};

export function toggleMeetingType(
  current: readonly MeetingType[],
  type: MeetingType,
): MeetingType[] {
  const selected = new Set(current);
  if (selected.has(type)) {
    selected.delete(type);
  } else {
    if (type === "monthly_meeting") selected.delete("extraordinary_meeting");
    if (type === "extraordinary_meeting") selected.delete("monthly_meeting");
    selected.add(type);
  }
  return MEETING_TYPES.filter((item) => selected.has(item));
}

const meetingSummaryBlockSchema = z.object({
  type: z.enum(MEETING_SUMMARY_BLOCK_TYPES),
  text: z.string().max(4000, "Bloco do sumário demasiado longo."),
});

export const meetingSummarySchema = z
  .array(meetingSummaryBlockSchema)
  .max(40, "O sumário aceita no máximo 40 blocos.");

export function sanitizeMeetingSummary(
  blocks: readonly MeetingSummaryBlock[] | null | undefined,
): MeetingSummaryBlock[] {
  return (blocks ?? [])
    .map((block) => ({
      type: block.type,
      text: block.text.replace(/\r\n/g, "\n").trim(),
    }))
    .filter((block) => block.text.length > 0);
}

export function parseMeetingTypes(
  value: string | null | undefined,
): MeetingType[] {
  if (!value) return [];
  const trimmed = value.trim();
  if (!trimmed) return [];
  let rawValues: string[];
  if (trimmed.startsWith("[")) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      rawValues = Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === "string")
        : [];
    } catch {
      rawValues = [];
    }
  } else {
    rawValues = trimmed.split(",").map((item) => item.trim());
  }
  const types: MeetingType[] = [];
  for (const raw of rawValues) {
    if (
      (MEETING_TYPES as readonly string[]).includes(raw) &&
      !types.includes(raw as MeetingType)
    ) {
      types.push(raw as MeetingType);
    }
  }
  return MEETING_TYPES.filter((type) => types.includes(type));
}

export function formatMeetingTypes(
  types: readonly MeetingType[],
): string | null {
  const unique = MEETING_TYPES.filter((type) => types.includes(type));
  return unique.length > 0 ? JSON.stringify(unique) : null;
}

export const INSTRUMENT_TAGS = [
  "Bateria",
  "Baixo",
  "Teclado",
  "Guitarra",
  "Violão",
  "Vocal",
  "Backing vocal",
] as const;
export type InstrumentTag = (typeof INSTRUMENT_TAGS)[number];

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === value;
}

export function isValidTimeString(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function formatEventDate(value: string): string {
  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
}

export function isSpecialCategory(
  category: SetlistCategory,
): category is SpecialCategory {
  return category !== "numbered";
}

export function slotForCategory(
  category: SetlistCategory,
  position?: number | null,
): string {
  if (category === "numbered") {
    if (!position || position < 1 || position > MAX_NUMBERED_SONGS) {
      throw new Error("Posição numerada inválida");
    }
    return `numbered:${position}`;
  }
  return category;
}

export type SetlistItemPolicyInput = {
  category: SetlistCategory;
  isExternal: boolean;
};

export type SetlistSongIdentity = {
  songId?: string | null;
  title: string;
  mainArtist: string;
  versionUrl: string;
};

export function formatSetlistVersionOption(
  version: {
    label?: string | null;
    performer?: string | null;
    url: string;
  },
  mainArtist: string,
  versionIndex: number,
): string {
  const label =
    version.label?.trim() || (versionIndex === 0 ? "Original" : "Versão");
  const performer = version.performer?.trim() || mainArtist.trim();
  const labelKey = label.toLowerCase();
  const showPerformer =
    Boolean(performer) && !labelKey.includes(performer.toLowerCase());
  let source = "";
  try {
    const host = new URL(version.url).hostname.replace(/^www\./, "");
    if (host === "youtu.be" || host.endsWith("youtube.com")) source = "YouTube";
    else if (host.endsWith("spotify.com")) source = "Spotify";
    else source = host;
  } catch {
    source = "";
  }
  return [label, showPerformer ? performer : "", source]
    .filter(Boolean)
    .join(" · ");
}

export function isDuplicateSetlistSong(
  existing: readonly SetlistSongIdentity[],
  candidate: SetlistSongIdentity,
): boolean {
  const normalize = (value: string) => value.trim().toLowerCase();
  return existing.some((row) => {
    if (candidate.songId && row.songId === candidate.songId) return true;
    if (normalize(row.versionUrl) === normalize(candidate.versionUrl)) {
      return true;
    }
    return (
      normalize(row.title) === normalize(candidate.title) &&
      normalize(row.mainArtist) === normalize(candidate.mainArtist)
    );
  });
}

export function validateSetlist(
  items: readonly SetlistItemPolicyInput[],
): { ok: true } | { ok: false; error: string } {
  const specialCounts: Record<SpecialCategory, number> = {
    offering: 0,
    communion: 0,
    post_word: 0,
  };
  let numberedCount = 0;
  let numberedAndOfferingExternal = 0;
  let communionExternal = 0;
  let postWordExternal = 0;

  for (const item of items) {
    if (item.category === "numbered") numberedCount += 1;
    else specialCounts[item.category] += 1;

    if (item.isExternal) {
      if (item.category === "numbered" || item.category === "offering") {
        numberedAndOfferingExternal += 1;
      } else if (item.category === "communion") {
        communionExternal += 1;
      } else {
        postWordExternal += 1;
      }
    }
  }

  if (numberedCount > MAX_NUMBERED_SONGS) {
    return {
      ok: false,
      error: `O setlist aceita no máximo ${MAX_NUMBERED_SONGS} músicas numeradas.`,
    };
  }
  for (const category of SPECIAL_CATEGORIES) {
    if (specialCounts[category] > 1) {
      return {
        ok: false,
        error: `${SETLIST_CATEGORY_LABELS[category]} aceita no máximo uma música.`,
      };
    }
  }
  if (numberedAndOfferingExternal > 1) {
    return {
      ok: false,
      error:
        "Músicas numeradas e Oferta, somadas, aceitam no máximo uma música externa.",
    };
  }
  if (communionExternal > 1) {
    return {
      ok: false,
      error: "Ceia aceita no máximo uma música externa.",
    };
  }
  if (postWordExternal > 1) {
    return {
      ok: false,
      error: "Pós Palavra aceita no máximo uma música externa.",
    };
  }
  if (
    numberedAndOfferingExternal + communionExternal + postWordExternal >
    MAX_EXTERNAL_SONGS
  ) {
    return {
      ok: false,
      error: `O evento aceita no máximo ${MAX_EXTERNAL_SONGS} músicas externas.`,
    };
  }

  return { ok: true };
}

const optionalTimeSchema = z.union([
  z.literal(""),
  z.string().refine(isValidTimeString, "Formato de hora inválido."),
]);

const optionalUserIdSchema = z.union([z.literal(""), z.uuid()]);

export const eventDetailsSchema = z
  .object({
    name: z.string().min(1, "Informe o nome do evento.").max(160),
    eventDate: z
      .string()
      .refine(isValidDateString, "Informe uma data válida (AAAA-MM-DD)."),
    startTime: optionalTimeSchema,
    responsibleId: optionalUserIdSchema,
    eventType: z.enum(EVENT_TYPES).optional(),
    meetingTypes: z
      .array(z.enum(MEETING_TYPES))
      .refine(
        (items) => new Set(items).size === items.length,
        "Não repita o tipo de reunião.",
      )
      .optional(),
    meetingSummary: meetingSummarySchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.eventType === "meeting" &&
      (!data.meetingTypes || data.meetingTypes.length === 0)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["meetingTypes"],
        message: "Escolha pelo menos um tipo de reunião.",
      });
    }
    if (
      data.meetingTypes?.includes("monthly_meeting") &&
      data.meetingTypes.includes("extraordinary_meeting")
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["meetingTypes"],
        message: "Escolha Reunião Extraordinária ou Reunião Mensal, não ambas.",
      });
    }
  });
export type EventDetailsInput = z.infer<typeof eventDetailsSchema>;

export const createEventSchema = eventDetailsSchema.extend({
  duplicateFromId: z.union([z.literal(""), z.uuid()]).optional(),
});
export type CreateEventInput = z.infer<typeof createEventSchema>;

export const updateEventSchema = eventDetailsSchema.extend({
  id: z.uuid(),
});
export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const eventMinisterSchema = z
  .object({
    eventId: z.uuid(),
    userId: z.string().optional().nullable(),
    isGuest: z.boolean(),
    assignment: z
      .string()
      .min(1, "Selecione o instrumento ou indique qual vai tocar.")
      .max(80),
    isMinister: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (!data.isGuest && !data.userId) {
      ctx.addIssue({
        code: "custom",
        path: ["userId"],
        message: "Selecione um membro.",
      });
    }
  });
export type EventMinisterInput = z.infer<typeof eventMinisterSchema>;

const musicalKeyInputSchema = z
  .string()
  .refine(
    (value) => (MUSICAL_KEYS as readonly string[]).includes(value),
    "Informe o tom.",
  );

export const addEventSongSchema = z.object({
  eventId: z.uuid(),
  songId: z.uuid("Selecione uma música."),
  versionId: z.uuid("Selecione uma versão."),
  category: z.enum(SETLIST_CATEGORIES),
  musicalKey: musicalKeyInputSchema,
});
export type AddEventSongInput = z.infer<typeof addEventSongSchema>;

export const addNewExternalEventSongSchema = z.object({
  eventId: z.uuid(),
  title: z.string().min(1, "Informe o título.").max(160),
  mainArtist: z.string().min(1, "Informe o artista principal.").max(160),
  versionUrl: z
    .string()
    .url("Informe uma URL válida")
    .max(2048, "URL muito longa.")
    .refine((value) => {
      try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    }, "Informe uma URL http(s) válida"),
  category: z.enum(SETLIST_CATEGORIES),
  musicalKey: musicalKeyInputSchema,
  bpm: optionalBpmInputSchema,
});
export type AddNewExternalEventSongInput = z.infer<
  typeof addNewExternalEventSongSchema
>;

export const updateEventSongKeySchema = z.object({
  eventSongId: z.uuid(),
  musicalKey: musicalKeyInputSchema,
});
export type UpdateEventSongKeyInput = z.infer<typeof updateEventSongKeySchema>;

export const updateEventStatusSchema = z.object({
  eventId: z.uuid(),
  status: z.enum(EVENT_STATUSES),
});

export const instrumentTagsSchema = z
  .array(z.enum(INSTRUMENT_TAGS))
  .max(INSTRUMENT_TAGS.length)
  .refine((tags) => new Set(tags).size === tags.length, "Tags duplicadas.");

export const deleteEventSongSchema = z.object({
  eventId: z.uuid(),
  eventSongId: z.uuid(),
});

export const moveEventSongSchema = z.object({
  eventId: z.uuid(),
  eventSongId: z.uuid(),
  direction: z.enum(["up", "down"]),
});

export const reorderEventSongsSchema = z.object({
  eventId: z.uuid(),
  orderedIds: z.array(z.uuid()).max(MAX_NUMBERED_SONGS),
});
