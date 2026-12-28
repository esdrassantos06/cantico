import type { ImportedTrack } from "./import";
import type { SongWithVersions } from "./types";

export const SONG_CSV_HEADERS = [
  "titulo",
  "artista",
  "banco",
  "tom_original",
  "bpm",
  "cifra_url",
  "cifra_verificada",
  "versao_label",
  "versao_interprete",
  "versao_url",
  "tags",
] as const;

export type CsvSongItem = ImportedTrack & {
  chordsVerified: boolean;
  issues: string[];
};

function escapeCsvCell(
  value: string | number | boolean | null | undefined,
): string {
  const text = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

export function songsToCsv(songs: SongWithVersions[]): string {
  const lines = [SONG_CSV_HEADERS.join(",")];
  for (const song of songs) {
    const version = song.versions[0];
    lines.push(
      [
        song.title,
        song.mainArtist,
        song.bank,
        song.originalKey ?? "",
        song.bpm ?? "",
        song.chordsUrl ?? "",
        song.chordsVerified ? "sim" : "nao",
        version?.label ?? "",
        version?.performer ?? "",
        version?.url ?? "",
        (song.tags ?? []).map((tag) => tag.name).join(";"),
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }
  return `${lines.join("\r\n")}\r\n`;
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  const input = text.replace(/^\uFEFF/, "");

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (inQuotes) {
      if (char === '"') {
        if (input[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
    } else if (char === "," || char === ";") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[index + 1] === "\n") index += 1;
      row.push(cell);
      if (row.some((value) => value.trim() !== "")) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  row.push(cell);
  if (row.some((value) => value.trim() !== "")) rows.push(row);
  return rows;
}

function normalizeHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

const HEADER_ALIASES: Record<string, string[]> = {
  title: ["titulo", "title", "nome", "musica"],
  mainArtist: [
    "artista",
    "artista_principal",
    "artist",
    "main_artist",
    "intérprete",
    "interprete",
  ],
  versionUrl: ["versao_url", "version_url", "url", "link", "gravacao_url"],
  originalKey: ["tom_original", "tom", "original_key"],
  chordsUrl: ["cifra_url", "cifra", "chords_url"],
  chordsVerified: ["cifra_verificada", "verificada", "chords_verified"],
};

export function parseSongsCsv(text: string): {
  items: CsvSongItem[];
  errors: string[];
} {
  const rows = parseCsv(text);
  const errors: string[] = [];
  if (rows.length === 0) {
    return { items: [], errors: ["O ficheiro CSV está vazio."] };
  }
  const headers = rows[0].map(normalizeHeader);
  const columns = new Map<string, number>();
  for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
    const index = headers.findIndex((header) => aliases.includes(header));
    if (index >= 0) columns.set(field, index);
  }
  const get = (row: string[], field: string) => {
    const index = columns.get(field);
    return index === undefined ? "" : (row[index] ?? "").trim();
  };
  if (
    !columns.has("title") ||
    !columns.has("mainArtist") ||
    !columns.has("versionUrl")
  ) {
    return {
      items: [],
      errors: [
        "O CSV precisa das colunas titulo, artista e versao_url. Descarregue o modelo na exportação.",
      ],
    };
  }
  const items: CsvSongItem[] = [];
  for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    const title = get(row, "title");
    const mainArtist = get(row, "mainArtist");
    const versionUrl = get(row, "versionUrl");
    const issues: string[] = [];
    if (!title) issues.push("Título em falta.");
    if (!mainArtist) issues.push("Artista em falta.");
    if (!versionUrl) issues.push("URL da gravação em falta.");
    const verifiedRaw = get(row, "chordsVerified").toLowerCase();
    const chordsVerified = ["sim", "true", "1", "yes", "verdadeiro"].includes(
      verifiedRaw,
    );
    const chordsUrl = get(row, "chordsUrl");
    const originalKey = get(row, "originalKey");
    if (issues.some((issue) => !issue.includes("URL"))) {
      errors.push(`Linha ${rowIndex + 1}: ${issues.join(" ")}`);
    }
    if (!title && !mainArtist && !versionUrl) continue;
    items.push({
      title,
      mainArtist,
      versionUrl,
      originalKey,
      chordsUrl,
      chordsVerified,
      issues,
    });
  }
  if (items.length === 0) {
    errors.push("Nenhuma música encontrada no CSV.");
  }
  return { items, errors };
}
