import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NumberedSetlist } from "./numbered-setlist";
import type { EventSongDto } from "@/lib/events/types";

function song(index: number): EventSongDto {
  return {
    id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    eventId: "7b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
    slot: `numbered-${index}`,
    category: "numbered",
    position: index,
    songId: `10000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    versionId: `20000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    songBank: "official",
    title: `Música ${index}`,
    mainArtist: "Artista",
    versionLabel: "Original",
    versionPerformer: "Artista",
    versionUrl: "https://example.com/video",
    musicalKey: "G",
    bpm: 120,
    youtubeUrl: null,
    youtubeMusicUrl: null,
    spotifyUrl: null,
    chordsUrl: null,
    chordsVerified: false,
  };
}

describe("NumberedSetlist", () => {
  it("mostra contagem sobre 4 e quatro posições com uma música", () => {
    const html = renderToStaticMarkup(
      <NumberedSetlist
        eventId="7b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f"
        items={[song(1)]}
        canEdit
      />,
    );

    expect(html).toContain("1/4");
    expect(html).toContain("Posição disponível");
    expect(html).toContain(">2<");
    expect(html).toContain(">3<");
    expect(html).toContain(">4<");
    expect(html).not.toContain(">5<");
    expect(html).not.toContain("Adicionar mais músicas");
  });

  it("mostra opção de adicionar mais depois de preencher as 4 posições", () => {
    const html = renderToStaticMarkup(
      <NumberedSetlist
        eventId="7b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f"
        items={[song(1), song(2), song(3), song(4)]}
        canEdit
      />,
    );

    expect(html).toContain("4/4");
    expect(html).toContain("Adicionar mais músicas");
    expect(html).not.toContain("Posição disponível");
  });

  it("mostra todas as posições até 10 quando passa das 4 músicas", () => {
    const html = renderToStaticMarkup(
      <NumberedSetlist
        eventId="7b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f"
        items={[song(1), song(2), song(3), song(4), song(5)]}
        canEdit
      />,
    );

    expect(html).toContain("5/10");
    expect(html).not.toContain("Adicionar mais músicas");
    expect(html).toContain(">10<");
  });
});
