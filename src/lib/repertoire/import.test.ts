import { describe, expect, it } from "vitest";
import { analyzeImportItems, parsePlaylistUrl } from "./import";

describe("playlist import", () => {
  it("identifica URLs de playlist YouTube e Spotify", () => {
    expect(
      parsePlaylistUrl(
        "https://www.youtube.com/playlist?list=PL123abc",
      ),
    ).toEqual({ provider: "youtube", playlistId: "PL123abc" });
    expect(
      parsePlaylistUrl(
        "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=x",
      ),
    ).toEqual({
      provider: "spotify",
      playlistId: "37i9dQZF1DXcBWIGoYBM5M",
    });
    expect(parsePlaylistUrl("https://example.com/playlist")).toBeNull();
  });

  it("deteta problemas, repetidos e duplicados existentes", () => {
    const existing = [
      {
        title: "A Casa É Sua",
        mainArtist: "Casa Worship",
        versionUrl: "https://youtube.com/watch?v=1",
      },
    ];
    const items = [
      {
        title: "Nova Música",
        mainArtist: "Artista",
        versionUrl: "https://youtube.com/watch?v=2",
        originalKey: "G",
        chordsUrl: "",
      },
      {
        title: "Nova Música",
        mainArtist: "Artista",
        versionUrl: "https://youtube.com/watch?v=2",
        originalKey: "",
        chordsUrl: "",
      },
      {
        title: "A Casa É Sua",
        mainArtist: "Casa Worship",
        versionUrl: "https://youtube.com/watch?v=1",
        originalKey: "G",
        chordsUrl: "",
      },
    ];
    const result = analyzeImportItems(items, existing);
    expect(result[0].issues).toEqual([]);
    expect(result[1].issues.length).toBeGreaterThanOrEqual(2);
    expect(result[2].issues.length).toBeGreaterThanOrEqual(2);
  });
});
