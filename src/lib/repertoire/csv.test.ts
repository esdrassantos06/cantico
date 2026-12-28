import { describe, expect, it } from "vitest";
import { parseSongsCsv, songsToCsv } from "./csv";
import type { SongWithVersions } from "./types";

const songs: SongWithVersions[] = [
  {
    id: "1",
    bank: "official",
    title: 'Casa, "É Sua"',
    mainArtist: "Casa Worship",
    originalKey: "G",
    bpm: 72,
    chordsUrl: "https://example.com/cifra",
    chordsVerified: true,
    versions: [
      {
        id: "v1",
        label: "Original",
        performer: "Casa Worship",
        url: "https://youtu.be/abc123",
      },
    ],
    tags: [{ id: "t1", name: "Adoração", color: "#000000" }],
  },
];

describe("csv do repertório", () => {
  it("exporta e volta a ler os campos essenciais", () => {
    const csv = songsToCsv(songs);
    expect(csv).toContain('"Casa, ""É Sua"""');
    const { items, errors } = parseSongsCsv(csv);
    expect(errors).toEqual([]);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      title: 'Casa, "É Sua"',
      mainArtist: "Casa Worship",
      versionUrl: "https://youtu.be/abc123",
      originalKey: "G",
      chordsVerified: true,
    });
  });

  it("aceita cabeçalhos alternativos e ponto e vírgula", () => {
    const csv =
      "Título;Artista;URL;Tom\nA Casa É Sua;Casa Worship;https://youtu.be/xyz;G\n";
    const { items, errors } = parseSongsCsv(csv);
    expect(errors).toEqual([]);
    expect(items[0]?.title).toBe("A Casa É Sua");
    expect(items[0]?.originalKey).toBe("G");
  });

  it("assinala linhas incompletas", () => {
    const csv = "titulo,artista,versao_url\nSó título,,\n";
    const { items, errors } = parseSongsCsv(csv);
    expect(items[0]?.issues.length).toBeGreaterThan(0);
    expect(errors).toHaveLength(1);
  });

  it("rejeita CSV sem colunas obrigatórias", () => {
    const { items, errors } = parseSongsCsv("foo,bar\n1,2\n");
    expect(items).toEqual([]);
    expect(errors[0]).toContain("titulo");
  });
});
