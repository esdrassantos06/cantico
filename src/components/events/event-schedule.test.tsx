import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EventSchedule } from "./event-schedule";

describe("EventSchedule", () => {
  it("mostra equipa, atribuições e setlist com tom, bpm e link", () => {
    const html = renderToStaticMarkup(
      <EventSchedule
        ministers={[
          { name: "Ana", assignment: "Vocal", isMinister: true },
          { name: "João", assignment: "Violão", isMinister: false },
        ]}
        songs={[
          {
            id: "song-1",
            category: "numbered",
            position: 1,
            title: "Grande é o Senhor",
            mainArtist: "Artista",
            versionLabel: "Ao vivo",
            versionPerformer: "Banda",
            versionUrl: "https://youtu.be/dQw4w9WgXcQ",
            musicalKey: "G",
            bpm: 120,
            youtubeUrl: "https://youtu.be/dQw4w9WgXcQ",
            youtubeMusicUrl: "https://music.youtube.com/watch?v=dQw4w9WgXcQ",
            spotifyUrl: "https://open.spotify.com/track/abc",
            chordsUrl:
              "https://www.cifraclub.com.br/artista/grande-e-o-senhor/",
            chordsVerified: true,
          },
          {
            id: "song-2",
            category: "offering",
            position: null,
            title: "Oferta",
            mainArtist: "Artista 2",
            versionLabel: null,
            versionPerformer: null,
            versionUrl: "https://example.com/oferta",
            musicalKey: "D",
            bpm: null,
          },
        ]}
      />,
    );

    expect(html).toContain("Equipa e atribuições");
    expect(html).toContain("Ana");
    expect(html).toContain("Ministro");
    expect(html).toContain("Programação");
    expect(html).toContain("Grande é o Senhor");
    expect(html).toContain('data-song-bpm="120"');
    expect(html).toContain("https://youtu.be/dQw4w9WgXcQ");
    expect(html).toContain("https://music.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(html).toContain("https://open.spotify.com/track/abc");
    expect(html).toContain(
      "https://www.cifraclub.com.br/artista/grande-e-o-senhor/",
    );
    expect(html).toContain("Abrir cifra verificada de Grande é o Senhor");
    expect(html).toContain('aria-label="Ouvir aqui Grande é o Senhor"');
    expect(html).toContain("https://example.com/oferta");
  });

  it("mostra estado vazio quando não há músicas", () => {
    const html = renderToStaticMarkup(
      <EventSchedule ministers={[]} songs={[]} />,
    );

    expect(html).not.toContain("Equipa e atribuições");
    expect(html).toContain("Sem músicas definidas.");
  });
});
