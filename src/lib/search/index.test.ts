import { describe, expect, it } from "vitest";
import { createSongsSearchIndex, searchSongIds } from "./index";
import type { SongWithVersions } from "@/lib/repertoire/types";

function song(id: string, title: string, mainArtist: string): SongWithVersions {
  return {
    id,
    bank: "official",
    title,
    mainArtist,
    originalKey: null,
    bpm: null,
    chordsUrl: null,
    chordsVerified: false,
    versions: [],
  };
}

const songs = [
  song("deus-impossivel", "DEUS DO IMPOSSIVEL", "Toque no Altar"),
  song("a-ele-a-gloria", "A Ele a Glória", "Diante do Trono"),
  song("deus-promessas", "Deus de Promessas", "Toque no Altar"),
  song("dono-barco", "Dono do Meu Barco", "Arena Louvor"),
  song("deus-forte", "Deus Forte", "Kleber Lucas"),
];

describe("repertoire search", () => {
  it("exige todos os termos significativos em vez de juntar resultados por OR", () => {
    const index = createSongsSearchIndex(songs);
    const ids = searchSongIds(index, "Deus do Impossível");

    expect(ids).toContain("deus-impossivel");
    expect(ids).not.toContain("a-ele-a-gloria");
    expect(ids).not.toContain("deus-promessas");
    expect(ids).not.toContain("dono-barco");
    expect(ids).not.toContain("deus-forte");
  });

  it("ignora conectores quando existem termos significativos", () => {
    const index = createSongsSearchIndex(songs);

    expect(searchSongIds(index, "A Ele a Glória")).toEqual(["a-ele-a-gloria"]);
    expect(searchSongIds(index, "Deus Impossivel")).toEqual([
      "deus-impossivel",
    ]);
  });

  it("continua a encontrar por artista", () => {
    const index = createSongsSearchIndex(songs);
    expect(searchSongIds(index, "Toque no Altar")).toEqual(
      expect.arrayContaining(["deus-impossivel", "deus-promessas"]),
    );
    expect(searchSongIds(index, "Toque no Altar")).toHaveLength(2);
  });
});
