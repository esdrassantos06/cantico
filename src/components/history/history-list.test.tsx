import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HistoryList, historyCategoriesForEvent } from "./history-list";
import type { EventDetail } from "@/lib/events/types";
import type { MeetingType } from "@/lib/events/policy";

function event(
  id: string,
  name: string,
  eventDate: string,
  options: {
    eventType?: EventDetail["eventType"];
    meetingTypes?: MeetingType[];
  } = {},
): EventDetail {
  return {
    id,
    name,
    eventDate,
    startTime: null,
    status: "finalized",
    responsibleId: null,
    responsibleName: null,
    eventType: options.eventType ?? "service",
    meetingTypes: options.meetingTypes ?? [],
    meetingSummary: [],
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

  it("classifica eventos, reuniões e ensaios", () => {
    const service = event("1", "Culto", "2026-12-20");
    const meeting = event("2", "Reunião mensal", "2026-12-15", {
      eventType: "meeting",
      meetingTypes: ["monthly_meeting"],
    });
    const rehearsal = event("3", "Ensaio técnico", "2026-12-10", {
      eventType: "meeting",
      meetingTypes: ["technical_rehearsal"],
    });
    const combined = event("4", "Reunião mensal + Ensaio", "2027-01-03", {
      eventType: "meeting",
      meetingTypes: ["monthly_meeting", "technical_rehearsal"],
    });

    expect(historyCategoriesForEvent(service)).toEqual(["events"]);
    expect(historyCategoriesForEvent(meeting)).toEqual(["meetings"]);
    expect(historyCategoriesForEvent(rehearsal)).toEqual(["rehearsals"]);
    expect(historyCategoriesForEvent(combined)).toEqual([
      "meetings",
      "rehearsals",
    ]);
  });

  it("mostra separadores por eventos, reuniões e ensaios com contagem", () => {
    const html = renderToStaticMarkup(
      <HistoryList
        events={[
          event("1", "Culto de Dezembro", "2026-12-20"),
          event("2", "Reunião mensal", "2026-12-15", {
            eventType: "meeting",
            meetingTypes: ["monthly_meeting"],
          }),
          event("3", "Ensaio técnico", "2026-12-10", {
            eventType: "meeting",
            meetingTypes: ["technical_rehearsal"],
          }),
        ]}
      />,
    );

    expect(html).toContain("Eventos · 1");
    expect(html).toContain("Reuniões · 1");
    expect(html).toContain("Ensaios · 1");
    expect(html).toContain("Culto de Dezembro");
    expect(html).not.toContain("Reunião mensal");
    expect(html).not.toContain("Ensaio técnico");
  });

  it("conta reuniões com ensaio técnico nas duas categorias", () => {
    const html = renderToStaticMarkup(
      <HistoryList
        events={[
          event("1", "Reunião mensal + Ensaio", "2027-01-03", {
            eventType: "meeting",
            meetingTypes: ["monthly_meeting", "technical_rehearsal"],
          }),
        ]}
      />,
    );

    expect(html).toContain("Eventos · 0");
    expect(html).toContain("Reuniões · 1");
    expect(html).toContain("Ensaios · 1");
    expect(html).toContain("Reunião mensal + Ensaio");
  });

  it("abre na primeira categoria que tem eventos", () => {
    const html = renderToStaticMarkup(
      <HistoryList
        events={[
          event("1", "Reunião mensal", "2026-12-15", {
            eventType: "meeting",
            meetingTypes: ["monthly_meeting"],
          }),
        ]}
      />,
    );

    expect(html).toContain("Reunião mensal");
    expect(html).toContain("1 reunião");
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
