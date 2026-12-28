import type { MinistryType } from "./ministry";

export const MINISTRY_ICON_KEYS = [
  "music",
  "heart",
  "kids",
  "users",
  "book",
  "mic",
  "sparkles",
  "handheart",
  "church",
] as const;

export type MinistryIconKey = (typeof MINISTRY_ICON_KEYS)[number];

export const MINISTRY_ICON_LABELS: Record<MinistryIconKey, string> = {
  music: "Música",
  heart: "Coração",
  kids: "Crianças",
  users: "Pessoas",
  book: "Ensino",
  mic: "Voz",
  sparkles: "Destaque",
  handheart: "Apoio",
  church: "Igreja",
};

export function isMinistryIconKey(value: unknown): value is MinistryIconKey {
  return (
    typeof value === "string" &&
    (MINISTRY_ICON_KEYS as readonly string[]).includes(value)
  );
}

export function parseMinistryIconKey(value: unknown): MinistryIconKey {
  return isMinistryIconKey(value) ? value : "users";
}

export function defaultMinistryIconForType(
  type: MinistryType,
): MinistryIconKey {
  if (type === "worship") return "music";
  if (type === "diaconate") return "heart";
  if (type === "kids") return "kids";
  return "users";
}
