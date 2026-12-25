import { afterEach, describe, expect, it, vi } from "vitest";
import {
  analyzeImportItems,
  extractYouTubeArtistMap,
  fetchPlaylistTracks,
  parsePlaylistUrl,
} from "./import";

describe("playlist import", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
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

  it("carrega todas as faixas de playlists grandes do YouTube", async () => {
    let pageCalls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: unknown) => {
        const url = String(input);
        if (url.startsWith("https://music.youtube.com/")) {
          return new Response(JSON.stringify({}), { status: 200 });
        }
        pageCalls += 1;
        const items = Array.from({ length: 50 }, (_, index) => ({
          snippet: {
            title: `Música ${pageCalls}-${index}`,
            videoOwnerChannelTitle: "Canal",
            resourceId: { videoId: `v-${pageCalls}-${index}` },
          },
        }));
        return new Response(
          JSON.stringify({
            items,
            nextPageToken: pageCalls < 3 ? `next-${pageCalls}` : undefined,
          }),
          { status: 200 },
        );
      }),
    );

    const result = await fetchPlaylistTracks(
      "https://www.youtube.com/playlist?list=PL123",
      { YOUTUBE_API_KEY: "key" },
    );

    expect(result.tracks).toHaveLength(150);
    expect(pageCalls).toBe(3);
  });

  it("carrega todas as faixas de playlists grandes do Spotify", async () => {
    let itemCalls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: unknown) => {
        const url = String(input);
        if (url.includes("accounts.spotify.com")) {
          return new Response(JSON.stringify({ access_token: "token" }), {
            status: 200,
          });
        }
        itemCalls += 1;
        const items = Array.from({ length: 100 }, (_, index) => ({
          item: {
            name: `Track ${itemCalls}-${index}`,
            artists: [{ name: "Artista" }],
            external_urls: {
              spotify: `https://open.spotify.com/track/${itemCalls}-${index}`,
            },
          },
        }));
        return new Response(
          JSON.stringify({
            items,
            next: itemCalls < 2 ? "next-page" : undefined,
          }),
          { status: 200 },
        );
      }),
    );

    const result = await fetchPlaylistTracks(
      "https://open.spotify.com/playlist/abc",
      { SPOTIFY_CLIENT_ID: "id", SPOTIFY_CLIENT_SECRET: "secret" },
    );

    expect(result.tracks).toHaveLength(200);
    expect(itemCalls).toBe(2);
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
