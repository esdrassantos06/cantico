import { describe, expect, it } from "vitest";
import {
  addEventSongSchema,
  addNewExternalEventSongSchema,
  createEventSchema,
  formatMeetingTypes,
  formatSetlistVersionOption,
  instrumentTagsSchema,
  parseMeetingTypes,
  reorderEventSongsSchema,
  isDuplicateSetlistSong,
  isValidDateString,
  isValidTimeString,
  meetingSummarySchema,
  sanitizeMeetingSummary,
  toggleMeetingType,
  validateSetlist,
} from "./policy";

describe("events policy", () => {
  it("valida datas e horários", () => {
    expect(isValidDateString("2026-12-28")).toBe(true);
    expect(isValidDateString("2026-02-30")).toBe(false);
    expect(isValidDateString("28/12/2026")).toBe(false);
    expect(isValidTimeString("10:00")).toBe(true);
    expect(isValidTimeString("24:00")).toBe(false);
  });

  it("exige data no formulário de evento", () => {
    expect(
      createEventSchema.safeParse({
        name: "Culto de Domingo",
        eventDate: "2026-12-28",
        startTime: "10:00",
        responsibleId: "",
      }).success,
    ).toBe(true);
    expect(
      createEventSchema.safeParse({
        name: "Culto de Domingo",
        eventDate: "",
      }).success,
    ).toBe(false);
  });

  it("permite um tipo de reunião com ensaio técnico e exige pelo menos um", () => {
    const base = {
      name: "Reunião mensal com ensaio técnico",
      eventDate: "2026-12-28",
      startTime: "",
      responsibleId: "",
      eventType: "meeting" as const,
    };
    const multiple = createEventSchema.safeParse({
      ...base,
      meetingTypes: ["monthly_meeting", "technical_rehearsal"],
    });
    expect(multiple.success).toBe(true);

    expect(
      createEventSchema.safeParse({
        ...base,
        name: "Reunião extraordinária com ensaio técnico",
        meetingTypes: ["extraordinary_meeting", "technical_rehearsal"],
      }).success,
    ).toBe(true);

    expect(
      createEventSchema.safeParse({
        ...base,
        name: "Reunião sem tipo",
        meetingTypes: [],
      }).success,
    ).toBe(false);

    expect(
      createEventSchema.safeParse({
        ...base,
        name: "Reunião repetida",
        meetingTypes: ["monthly_meeting", "monthly_meeting"],
      }).success,
    ).toBe(false);

    expect(
      createEventSchema.safeParse({
        ...base,
        name: "Reunião mensal e extraordinária",
        meetingTypes: ["monthly_meeting", "extraordinary_meeting"],
      }).success,
    ).toBe(false);
  });

  it("troca entre reunião mensal e extraordinária mantendo ensaio técnico", () => {
    expect(
      toggleMeetingType(
        ["monthly_meeting", "technical_rehearsal"],
        "extraordinary_meeting",
      ),
    ).toEqual(["extraordinary_meeting", "technical_rehearsal"]);
    expect(
      toggleMeetingType(["monthly_meeting"], "technical_rehearsal"),
    ).toEqual(["monthly_meeting", "technical_rehearsal"]);
    expect(
      toggleMeetingType(
        ["monthly_meeting", "technical_rehearsal"],
        "monthly_meeting",
      ),
    ).toEqual(["technical_rehearsal"]);
  });

  it("valida e limpa blocos do sumário da reunião", () => {
    expect(
      meetingSummarySchema.safeParse([
        { type: "heading", text: "Decisões" },
        { type: "paragraph", text: "Resumo da reunião." },
      ]).success,
    ).toBe(true);
    expect(
      meetingSummarySchema.safeParse([{ type: "video", text: "Inválido" }])
        .success,
    ).toBe(false);
    expect(
      sanitizeMeetingSummary([
        { type: "heading", text: "  Decisões  " },
        { type: "paragraph", text: "   " },
        { type: "list", text: "Item 1\r\nItem 2" },
      ]),
    ).toEqual([
      { type: "heading", text: "Decisões" },
      { type: "list", text: "Item 1\nItem 2" },
    ]);
  });

  it("guarda e lê vários tipos de reunião com compatibilidade para o valor único antigo", () => {
    const stored = formatMeetingTypes([
      "technical_rehearsal",
      "monthly_meeting",
      "technical_rehearsal",
    ]);
    expect(stored).toBe(
      JSON.stringify(["monthly_meeting", "technical_rehearsal"]),
    );
    expect(parseMeetingTypes(stored)).toEqual([
      "monthly_meeting",
      "technical_rehearsal",
    ]);
    expect(parseMeetingTypes("extraordinary_meeting")).toEqual([
      "extraordinary_meeting",
    ]);
    expect(parseMeetingTypes("monthly_meeting,technical_rehearsal")).toEqual([
      "monthly_meeting",
      "technical_rehearsal",
    ]);
    expect(parseMeetingTypes("invalid")).toEqual([]);
    expect(parseMeetingTypes(null)).toEqual([]);
    expect(formatMeetingTypes([])).toBeNull();
  });

  it("aplica limites de músicas numeradas e categorias especiais", () => {
    const numbered = Array.from({ length: 10 }, () => ({
      category: "numbered" as const,
      isExternal: false,
    }));
    expect(validateSetlist(numbered).ok).toBe(true);
    expect(
      validateSetlist([
        ...numbered,
        { category: "numbered", isExternal: false },
      ]).ok,
    ).toBe(false);
    expect(
      validateSetlist([
        { category: "offering", isExternal: false },
        { category: "offering", isExternal: false },
      ]).ok,
    ).toBe(false);
  });

  it("exige tom ao adicionar música ao evento", () => {
    expect(
      addEventSongSchema.safeParse({
        eventId: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        songId: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        versionId: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        category: "numbered",
        musicalKey: "",
      }).success,
    ).toBe(false);
    expect(
      addEventSongSchema.safeParse({
        eventId: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        songId: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        versionId: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        category: "numbered",
        musicalKey: "G",
      }).success,
    ).toBe(true);
  });

  it("aceita BPM opcional ao criar música externa no evento", () => {
    const base = {
      eventId: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
      title: "Música Externa",
      mainArtist: "Artista",
      versionUrl: "https://youtube.com/watch?v=1",
      category: "numbered",
      musicalKey: "G",
    };
    expect(addNewExternalEventSongSchema.safeParse(base).success).toBe(true);
    expect(
      addNewExternalEventSongSchema.safeParse({ ...base, bpm: "" }).success,
    ).toBe(true);
    expect(
      addNewExternalEventSongSchema.safeParse({ ...base, bpm: "140" }).success,
    ).toBe(true);
    expect(
      addNewExternalEventSongSchema.safeParse({ ...base, bpm: "0" }).success,
    ).toBe(false);
  });

  it("valida reordenação e tags de instrumentos", () => {
    expect(
      reorderEventSongsSchema.safeParse({
        eventId: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        orderedIds: [],
      }).success,
    ).toBe(true);
    expect(
      reorderEventSongsSchema.safeParse({
        eventId: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        orderedIds: ["not-uuid"],
      }).success,
    ).toBe(false);
    expect(instrumentTagsSchema.safeParse(["Violão", "Vocal"]).success).toBe(
      true,
    );
    expect(instrumentTagsSchema.safeParse(["Violão", "Violão"]).success).toBe(
      false,
    );
    expect(instrumentTagsSchema.safeParse(["Piano"]).success).toBe(false);
  });

  it("descreve versões no setlist com artista de fallback e plataforma", () => {
    expect(
      formatSetlistVersionOption(
        {
          label: null,
          performer: null,
          url: "https://www.youtube.com/watch?v=1",
        },
        "FHOP Music e Emi Sousa",
        0,
      ),
    ).toBe("Original · FHOP Music e Emi Sousa · YouTube");
    expect(
      formatSetlistVersionOption(
        {
          label: "Fernanda Ferro // DVD Céu Na Terra",
          performer: "Fernanda Ferro",
          url: "https://youtu.be/2",
        },
        "FHOP Music e Emi Sousa",
        1,
      ),
    ).toBe("Fernanda Ferro // DVD Céu Na Terra · YouTube");
    expect(
      formatSetlistVersionOption(
        {
          label: null,
          performer: "Coro",
          url: "https://open.spotify.com/track/3",
        },
        "Artista",
        1,
      ),
    ).toBe("Versão · Coro · Spotify");
  });

  it("deteta músicas repetidas no setlist", () => {
    const existing = [
      {
        songId: "song-1",
        title: "Teu Toque",
        mainArtist: "Get Worship",
        versionUrl: "https://youtu.be/abc",
      },
    ];
    expect(
      isDuplicateSetlistSong(existing, {
        songId: "song-1",
        title: "Outro título",
        mainArtist: "Outro",
        versionUrl: "https://youtu.be/outra",
      }),
    ).toBe(true);
    expect(
      isDuplicateSetlistSong(existing, {
        songId: "song-2",
        title: "teu toque",
        mainArtist: "get worship",
        versionUrl: "https://youtu.be/outra",
      }),
    ).toBe(true);
    expect(
      isDuplicateSetlistSong(existing, {
        songId: "song-2",
        title: "Outra música",
        mainArtist: "Outro artista",
        versionUrl: "https://youtu.be/outra",
      }),
    ).toBe(false);
  });

  it("aplica limites de músicas externas independentemente da ordem", () => {
    expect(
      validateSetlist([
        { category: "numbered", isExternal: true },
        { category: "offering", isExternal: true },
      ]).ok,
    ).toBe(false);
    expect(
      validateSetlist([
        { category: "numbered", isExternal: true },
        { category: "communion", isExternal: true },
        { category: "post_word", isExternal: true },
      ]).ok,
    ).toBe(true);
    expect(
      validateSetlist([
        { category: "offering", isExternal: true },
        { category: "communion", isExternal: true },
        { category: "post_word", isExternal: true },
      ]).ok,
    ).toBe(true);
    expect(
      validateSetlist([
        { category: "numbered", isExternal: true },
        { category: "numbered", isExternal: true },
      ]).ok,
    ).toBe(false);
  });
});
