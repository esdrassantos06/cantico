import { INSTRUMENT_TAGS, type InstrumentTag } from "./policy";

function normalize(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const TAG_BY_NORMALIZED = new Map(
  INSTRUMENT_TAGS.map((tag) => [normalize(tag), tag]),
);

export function parseAssignment(value: string): {
  tags: InstrumentTag[];
  other: string;
} {
  const trimmed = value.trim();
  if (!trimmed) return { tags: [], other: "" };
  const parts = trimmed
    .split(/\s*(?:,|;|\/|\+|\be\b)\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);
  const tags: InstrumentTag[] = [];
  const otherParts: string[] = [];
  for (const part of parts) {
    const tag = TAG_BY_NORMALIZED.get(normalize(part));
    if (tag) {
      if (!tags.includes(tag)) tags.push(tag);
    } else {
      otherParts.push(part);
    }
  }
  return { tags, other: otherParts.join(" e ") };
}

export function formatAssignment(tags: string[], other: string): string {
  const items = [
    ...tags,
    ...(other.trim() ? [other.trim()] : []),
  ].filter(Boolean);
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} e ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} e ${items.at(-1)}`;
}
