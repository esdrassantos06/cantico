import { describe, expect, it } from "vitest";
import {
  SONG_BANKS,
  bulkImportSchema,
  createSongSchema,
  createVersionSchema,
  formatBpm,
  isHttpUrl,
  isMusicalKey,
  isValidBpm,
  parseBpm,
  isSongBank,
  setPreferenceSchema,
  songDetailsSchema,
  updateVersionSchema,
} from "./policy";

describe("repertoire policy", () => {
  it("aceita apenas os dois bancos independentes", () => {
    expect(SONG_BANKS).toEqual(["official", "external"]);
    expect(isSongBank("official")).toBe(true);
    expect(isSongBank("external")).toBe(true);
    expect(isSongBank("other")).toBe(false);
  });

  it("valida tons musicais incluindo sustenidos e bemóis", () => {
    expect(isMusicalKey("G")).toBe(true);
    expect(isMusicalKey("Ab")).toBe(true);
    expect(isMusicalKey("F#")).toBe(true);
    expect(isMusicalKey("H")).toBe(false);
  });

  it("aceita apenas URLs http(s) para versões", () => {
    expect(isHttpUrl("https://youtube.com/watch?v=1")).toBe(true);
    expect(isHttpUrl("http://example.com")).toBe(true);
    expect(isHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isHttpUrl("not-a-url")).toBe(false);
  });

  it("valida criação de música com primeira versão só por link", () => {
    const result = createSongSchema.safeParse({
      bank: "official",
      title: "A Casa É Sua",
      mainArtist: "Casa Worship",
      originalKey: "G",
      versionUrl: "https://youtube.com/watch?v=1",
    });
    expect(result.success).toBe(true);

    const invalid = createSongSchema.safeParse({
      bank: "official",
      title: "",
      mainArtist: "Casa Worship",
      originalKey: "G",
      versionUrl: "ftp://example.com",
    });
    expect(invalid.success).toBe(false);
  });

  it("aceita tom original opcional mas rejeita tom inválido", () => {
    const baseSong = {
      bank: "official",
      title: "A Casa É Sua",
      mainArtist: "Casa Worship",
      versionUrl: "https://youtube.com/watch?v=1",
    };
    expect(
      createSongSchema.safeParse({ ...baseSong, originalKey: "" }).success,
    ).toBe(true);
    expect(createSongSchema.safeParse(baseSong).success).toBe(true);
    expect(
      createSongSchema.safeParse({ ...baseSong, originalKey: "H" }).success,
    ).toBe(false);
    expect(
      songDetailsSchema.safeParse({
        id: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        ...baseSong,
        originalKey: "",
      }).success,
    ).toBe(true);
    expect(
      bulkImportSchema.safeParse({
        bank: "official",
        items: [{ ...baseSong, chordsUrl: "", chordsVerified: true }],
      }).success,
    ).toBe(true);
  });

  it("aceita cifra verificada ao criar e importar músicas", () => {
    const baseSong = {
      bank: "official",
      title: "A Casa É Sua",
      mainArtist: "Casa Worship",
      versionUrl: "https://youtube.com/watch?v=1",
      chordsUrl: "https://www.cifraclub.com.br/casa-worship/a-casa-e-sua/",
    };
    expect(
      createSongSchema.safeParse({ ...baseSong, chordsVerified: true }).success,
    ).toBe(true);
    expect(createSongSchema.safeParse(baseSong).success).toBe(true);
    expect(
      bulkImportSchema.safeParse({
        bank: "official",
        items: [{ ...baseSong, chordsVerified: false }],
      }).success,
    ).toBe(true);
  });

  it("valida BPM opcional como inteiro entre 20 e 400", () => {
    const baseSong = {
      bank: "official",
      title: "A Casa É Sua",
      mainArtist: "Casa Worship",
      versionUrl: "https://youtube.com/watch?v=1",
    };
    expect(createSongSchema.safeParse({ ...baseSong, bpm: "" }).success).toBe(
      true,
    );
    expect(
      createSongSchema.safeParse({ ...baseSong, bpm: "120" }).success,
    ).toBe(true);
    expect(
      createSongSchema.safeParse({ ...baseSong, bpm: "60.5" }).success,
    ).toBe(false);
    expect(createSongSchema.safeParse({ ...baseSong, bpm: "19" }).success).toBe(
      false,
    );
    expect(
      createSongSchema.safeParse({ ...baseSong, bpm: "401" }).success,
    ).toBe(false);
    expect(
      createSongSchema.safeParse({ ...baseSong, bpm: "acelerado" }).success,
    ).toBe(false);
    expect(
      songDetailsSchema.safeParse({
        id: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        ...baseSong,
        bpm: "72",
      }).success,
    ).toBe(true);
    expect(isValidBpm("")).toBe(true);
    expect(parseBpm("120")).toBe(120);
    expect(parseBpm("")).toBeNull();
    expect(parseBpm("19")).toBeNull();
    expect(formatBpm(120)).toBe("120 BPM");
    expect(formatBpm(null)).toBeNull();
  });

  it("não limita o total de músicas na importação em lote", () => {
    const items = Array.from({ length: 150 }, (_, index) => ({
      bank: "official",
      title: `Música ${index}`,
      mainArtist: "Artista",
      versionUrl: `https://youtube.com/watch?v=${index}`,
    }));
    expect(
      bulkImportSchema.safeParse({ bank: "official", items }).success,
    ).toBe(true);
  });

  it("valida versão adicional e preferência de tom", () => {
    expect(
      createVersionSchema.safeParse({
        songId: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        label: "Acústico",
        performer: "Julliany Souza",
        youtubeUrl: "https://youtube.com/watch?v=2",
      }).success,
    ).toBe(true);
    expect(
      createVersionSchema.safeParse({
        songId: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        youtubeUrl: "https://youtube.com/watch?v=3",
      }).success,
    ).toBe(false);
    expect(
      setPreferenceSchema.safeParse({
        songId: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        key: "Ab",
      }).success,
    ).toBe(true);
    expect(
      setPreferenceSchema.safeParse({
        songId: "not-uuid",
        key: "Ab",
      }).success,
    ).toBe(false);
  });

  it("valida edição de versão", () => {
    expect(
      updateVersionSchema.safeParse({
        songId: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        versionId: "1b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        label: "Acústico",
        performer: "Banda",
        youtubeUrl: "https://youtube.com/watch?v=2",
      }).success,
    ).toBe(true);
    expect(
      updateVersionSchema.safeParse({
        songId: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        versionId: "1b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        youtubeUrl: "ftp://youtube.com",
      }).success,
    ).toBe(false);
  });

  it("limita o tamanho dos campos de repertório e URLs", () => {
    expect(
      createSongSchema.safeParse({
        bank: "official",
        title: "a".repeat(161),
        mainArtist: "Casa Worship",
        originalKey: "G",
        versionUrl: "https://youtube.com/watch?v=1",
      }).success,
    ).toBe(false);
    expect(
      createVersionSchema.safeParse({
        songId: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        label: "Original",
        performer: "Casa Worship",
        url: `https://youtube.com/${"a".repeat(2050)}`,
      }).success,
    ).toBe(false);
  });
});
