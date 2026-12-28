import MiniSearch from "minisearch";
import type { SongWithVersions } from "@/lib/repertoire/types";

const SEARCH_STOP_WORDS = new Set([
  "a",
  "as",
  "com",
  "da",
  "das",
  "de",
  "do",
  "dos",
  "e",
  "em",
  "na",
  "nas",
  "no",
  "nos",
  "o",
  "os",
  "para",
  "por",
  "que",
  "um",
  "uma",
]);

function normalizeText(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function prepareQuery(query: string): string | null {
  const trimmed = query.trim();
  if (!trimmed) return null;
  const tokens = normalizeText(trimmed);
  const meaningful = tokens.filter(
    (token) => !SEARCH_STOP_WORDS.has(token),
  );
  return (meaningful.length > 0 ? meaningful : tokens).join(" ");
}

export function createSongsSearchIndex(songs: SongWithVersions[]) {
  const index = new MiniSearch<{
    id: string;
    title: string;
    mainArtist: string;
    versionText: string;
    tagsText: string;
  }>({
    fields: ["title", "mainArtist", "versionText", "tagsText"],
    storeFields: ["id"],
    tokenize: normalizeText,
    searchOptions: {
      prefix: true,
      fuzzy: 0.2,
      combineWith: "AND",
      boost: { title: 2, mainArtist: 1.5 },
    },
  });

  index.addAll(
    songs.map((song) => ({
      id: song.id,
      title: song.title,
      mainArtist: song.mainArtist,
      versionText: song.versions
        .map(
          (version) =>
            `${version.label ?? ""} ${version.performer ?? ""}`.trim(),
        )
        .join(" "),
      tagsText: (song.tags ?? []).map((tag) => tag.name).join(" "),
    })),
  );
  return index;
}

export function searchSongIds(
  index: ReturnType<typeof createSongsSearchIndex>,
  query: string,
): string[] {
  const prepared = prepareQuery(query);
  if (!prepared) return [];
  return index.search(prepared).map((result) => String(result.id));
}

export function createUsersSearchIndex(
  users: { id: string; name: string; email: string }[],
) {
  const index = new MiniSearch<{
    id: string;
    name: string;
    email: string;
  }>({
    fields: ["name", "email"],
    storeFields: ["id"],
    tokenize: normalizeText,
    searchOptions: {
      prefix: true,
      fuzzy: 0.2,
      combineWith: "AND",
      boost: { name: 2 },
    },
  });

  index.addAll(
    users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
    })),
  );
  return index;
}

export function searchUserIds(
  index: ReturnType<typeof createUsersSearchIndex>,
  query: string,
): string[] {
  const prepared = prepareQuery(query);
  if (!prepared) return [];
  return index.search(prepared).map((result) => String(result.id));
}
