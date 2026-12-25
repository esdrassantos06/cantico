import { describe, expect, it } from "vitest";
import {
  analyzeImportItems,
  extractYouTubeArtistMap,
  parsePlaylistUrl,
} from "./import";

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
        originalKey: "",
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

  it("extrai artistas do metadata do YouTube Music por vídeo", () => {
    const payload = {
      contents: {
        twoColumnBrowseResultsRenderer: {
          secondaryContents: {
            sectionListRenderer: {
              contents: [
                {
                  musicPlaylistShelfRenderer: {
                    contents: [
                      {
                        musicResponsiveListItemRenderer: {
                          playlistItemData: { videoId: "abc123" },
                          flexColumns: [
                            {
                              musicResponsiveListItemFlexColumnRenderer: {
                                text: { runs: [{ text: "BELLAKEO" }] },
                              },
                            },
                            {
                              musicResponsiveListItemFlexColumnRenderer: {
                                text: {
                                  runs: [
                                    { text: "Peso Pluma" },
                                    { text: " e " },
                                    { text: "Anitta" },
                                  ],
                                },
                              },
                            },
                          ],
                        },
                      },
                      {
                        musicResponsiveListItemRenderer: {
                          playlistItemData: { videoId: "def456" },
                          flexColumns: [
                            {
                              musicResponsiveListItemFlexColumnRenderer: {
                                text: { runs: [{ text: "FN8" }] },
                              },
                            },
                            {
                              musicResponsiveListItemFlexColumnRenderer: {
                                text: { runs: [{ text: "Arcangel" }] },
                              },
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        },
      },
    };
    expect(extractYouTubeArtistMap(payload)).toEqual({
      abc123: "Peso Pluma e Anitta",
      def456: "Arcangel",
    });
  });
});
