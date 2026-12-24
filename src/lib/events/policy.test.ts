import { describe, expect, it } from "vitest";
import {
  addEventSongSchema,
  createEventSchema,
  instrumentTagsSchema,
  reorderEventSongsSchema,
  isDuplicateSetlistSong,
  isValidDateString,
  isValidTimeString,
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
    expect(instrumentTagsSchema.safeParse(["Violão", "Vocal"]).success).toBe(true);
    expect(instrumentTagsSchema.safeParse(["Violão", "Violão"]).success).toBe(false);
    expect(instrumentTagsSchema.safeParse(["Piano"]).success).toBe(false);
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
