import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RepertoireClient } from "./repertoire-client";
import type { SongWithVersions } from "@/lib/repertoire/types";

const baseSong: SongWithVersions = {
  id: "song-1",
  bank: "official",
  title: "Grande é o Senhor",
  mainArtist: "Artista",
  originalKey: "G",
  bpm: 120,
  chordsUrl: null,
  chordsVerified: false,
  versions: [
    {
      id: "version-1",
      label: "Original",
      performer: "Artista",
      url: "https://youtu.be/dQw4w9WgXcQ",
    },
  ],
  tags: [],
  lastSung: null,
};

describe("RepertoireClient", () => {
  it("mostra dois blocos expansíveis com descrições e contagens", () => {
    const html = renderToStaticMarkup(
      <RepertoireClient
        officialSongs={[baseSong]}
        externalSongs={[{ ...baseSong, id: "song-2", bank: "external" }]}
        preferredKeys={{}}
        allTags={[]}
        isAdmin={false}
      />,
    );

    expect(html).toContain("Repertório Oficial");
    expect(html).toContain(
      "Músicas aprovadas para a organização. É o banco principal usado nas escalas e setlists dos eventos.",
    );
    expect(html).toContain("Músicas Externas");
    expect(html).toContain(
      "Músicas fora do repertório oficial, usadas pontualmente em eventos ou como alternativa.",
    );
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("Grande é o Senhor");
    expect(html).toContain("1 música");
  });

  it("destaca o botão de abrir cifra na versão", () => {
    const html = renderToStaticMarkup(
      <RepertoireClient
        officialSongs={[
          {
            ...baseSong,
            versions: [
              {
                id: "version-1",
                label: "Original",
                performer: "Artista",
                url: "https://youtu.be/dQw4w9WgXcQ",
                chordsUrl:
                  "https://www.cifraclub.com.br/artista/grande-e-o-senhor/",
                chordsVerified: true,
              },
            ],
          },
        ]}
        externalSongs={[]}
        preferredKeys={{}}
        allTags={[]}
        isAdmin={false}
      />,
    );

    expect(html).toContain("Abrir cifra");
    expect(html).toContain("Abrir cifra verificada de Grande é o Senhor");
  });

  it("não mostra indicadores vazios quando faltam tom e BPM", () => {
    const html = renderToStaticMarkup(
      <RepertoireClient
        officialSongs={[
          {
            ...baseSong,
            originalKey: null,
            bpm: null,
            versions: [],
          },
        ]}
        externalSongs={[]}
        preferredKeys={{}}
        allTags={[]}
        isAdmin={false}
      />,
    );

    expect(html).not.toContain('data-song-bpm="none"');
    expect(html).not.toContain(">-<");
    expect(html).not.toContain("Tom original:");
    expect(html).not.toContain("BPM:");
  });
});
