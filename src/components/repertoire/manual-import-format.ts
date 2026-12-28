export type ManualImportField =
  "title" | "mainArtist" | "versionUrl" | "originalKey" | "chordsUrl";

export const MANUAL_IMPORT_FIELDS: {
  key: ManualImportField;
  label: string;
  required: boolean;
  placeholder: string;
  example: string;
}[] = [
  {
    key: "title",
    label: "Título",
    required: true,
    placeholder: "A Casa É Sua",
    example: "A Casa É Sua",
  },
  {
    key: "mainArtist",
    label: "Artista",
    required: true,
    placeholder: "Casa Worship",
    example: "Casa Worship",
  },
  {
    key: "versionUrl",
    label: "URL",
    required: true,
    placeholder: "https://youtu.be/...",
    example: "https://youtu.be/...",
  },
  {
    key: "originalKey",
    label: "Tom",
    required: false,
    placeholder: "G",
    example: "G",
  },
  {
    key: "chordsUrl",
    label: "Cifra",
    required: false,
    placeholder: "https://www.cifraclub.com.br/...",
    example: "https://www.cifraclub.com.br/...",
  },
];

export const MANUAL_IMPORT_EXAMPLE = MANUAL_IMPORT_FIELDS.map(
  (field) => field.example,
).join(" | ");

export function parseManualLines(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split("|").map((part) => part.trim());
      return {
        title: parts[0] ?? "",
        mainArtist: parts[1] ?? "",
        versionUrl: parts[2] ?? "",
        originalKey: parts[3] ?? "",
        chordsUrl: parts[4] ?? "",
      };
    });
}
