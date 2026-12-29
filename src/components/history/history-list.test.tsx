import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HistoryList } from "./history-list";
import type { EventDetail } from "@/lib/events/types";

function event(id: string, name: string, eventDate: string): EventDetail {
  return {
    id,
    name,
    eventDate,
    startTime: null,
    status: "finalized",
    responsibleId: null,
    responsibleName: null,
    eventType: "service",
    meetingTypes: [],
    ministers: [],
    songs: [],
    unavailabilities: [],
  };
}

function song(bpm: number | null) {
  return {
    id: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
    eventId: "1",
    slot: "numbered-1",
    category: "numbered" as const,
    position: 1,
    songId: null,
    versionId: null,
    songBank: "official" as const,
    title: "Música do histórico",
    mainArtist: "Artista",
    versionLabel: null,
    versionPerformer: null,
    versionUrl: "https://example.com/video",
    musicalKey: "G",
    bpm,
    youtubeUrl: null,
    youtubeMusicUrl: null,
    spotifyUrl: null,
    chordsUrl: null,
    chordsVerified: false,
  };
}

describe("HistoryList", () => {
  it("separa os eventos em secções por mês", () => {
    const html = renderToStaticMarkup(
      <HistoryList
        events={[
          event("1", "Culto de Dezembro", "2026-12-20"),
          event("2", "Ensaio de Dezembro", "2026-12-06"),
          event("3", "Culto de Novembro", "2026-11-29"),
        ]}
      />,
    );

    expect(html).toContain("dezembro de 2026");
    expect(html).toContain("novembro de 2026");
    expect(html.indexOf("dezembro de 2026")).toBeLessThan(
      html.indexOf("novembro de 2026"),
    );
    expect(html).toContain("2 eventos");
    expect(html).toContain("1 evento");
    expect(html).toContain("<h3");
    expect(html).toContain("Culto de Dezembro");
  });

  it("abre o detalhe do evento ao clicar no snapshot", () => {
    const html = renderToStaticMarkup(
      <HistoryList
        events={[event("abc-123", "Culto de Dezembro", "2026-12-20")]}
      />,
    );

    expect(html).toContain('href="/historico/abc-123"');
    expect(html).toContain("Ver detalhes");
  });

  it("mostra BPM no histórico tal como o tom", () => {
    const withSong = event("1", "Culto de Dezembro", "2026-12-20");
    withSong.songs = [song(120)];
    const html = renderToStaticMarkup(<HistoryList events={[withSong]} />);

    expect(html).toContain("G");
    expect(html).toContain('data-song-bpm="120"');
  });
});
