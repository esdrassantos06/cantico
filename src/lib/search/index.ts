import MiniSearch from "minisearch";
import type { SongWithVersions } from "@/lib/repertoire/types";

function normalizeText(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

export function createSongsSearchIndex(songs: SongWithVersions[]) {
  const index = new MiniSearch<{
    id: string;
    title: string;
    mainArtist: string;
    versionText: string;
  }>({
    fields: ["title", "mainArtist", "versionText"],
    storeFields: ["id"],
    tokenize: normalizeText,
    searchOptions: {
      prefix: true,
      fuzzy: 0.2,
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
    })),
  );
  return index;
}

export function searchSongIds(
  index: ReturnType<typeof createSongsSearchIndex>,
  query: string,
): string[] {
  const trimmed = query.trim();
  if (!trimmed) return [];
  return index.search(trimmed).map((result) => String(result.id));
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
    searchOptions: { prefix: true, fuzzy: 0.2, boost: { name: 2 } },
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
  const trimmed = query.trim();
  if (!trimmed) return [];
  return index.search(trimmed).map((result) => String(result.id));
}
