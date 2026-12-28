import { afterEach, describe, expect, it, vi } from "vitest";
import {
  analyzeImportItems,
  extractYouTubeArtistMap,
  fetchImportTracks,
  parseImportUrl,
  pickYouTubeMusicSearchArtist,
} from "./import";

describe("playlist import", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  it("identifica URLs de playlist e faixa do YouTube e Spotify", () => {
    expect(
      parseImportUrl(
        "https://www.youtube.com/playlist?list=PL123abc",
      ),
    ).toEqual({
      provider: "youtube",
      kind: "playlist",
      playlistId: "PL123abc",
    });
    expect(
      parseImportUrl(
        "https://music.youtube.com/playlist?list=PL123abc",
      ),
    ).toEqual({
      provider: "youtube",
      kind: "playlist",
      playlistId: "PL123abc",
    });
    expect(
      parseImportUrl(
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL999",
      ),
    ).toEqual({ provider: "youtube", kind: "track", trackId: "dQw4w9WgXcQ" });
    expect(parseImportUrl("https://youtu.be/dQw4w9WgXcQ?si=abc")).toEqual({
      provider: "youtube",
      kind: "track",
      trackId: "dQw4w9WgXcQ",
    });
    expect(
      parseImportUrl("https://www.youtube.com/shorts/dQw4w9WgXcQ"),
    ).toBeNull();
    expect(
      parseImportUrl(
        "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=x",
      ),
    ).toEqual({
      provider: "spotify",
      kind: "playlist",
      playlistId: "37i9dQZF1DXcBWIGoYBM5M",
    });
    expect(
      parseImportUrl(
        "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT?si=x",
      ),
    ).toEqual({
      provider: "spotify",
      kind: "track",
      trackId: "4cOdK2wGLETKBW3PvgPWqT",
    });
    expect(
      parseImportUrl(
        "https://open.spotify.com/intl-pt/track/4cOdK2wGLETKBW3PvgPWqT",
      ),
    ).toEqual({
      provider: "spotify",
      kind: "track",
      trackId: "4cOdK2wGLETKBW3PvgPWqT",
    });
    expect(
      parseImportUrl(
        "https://open.spotify.com/intl-pt/playlist/37i9dQZF1DXcBWIGoYBM5M",
      ),
    ).toEqual({
      provider: "spotify",
      kind: "playlist",
      playlistId: "37i9dQZF1DXcBWIGoYBM5M",
    });
    expect(parseImportUrl("https://example.com/playlist")).toBeNull();
    expect(parseImportUrl("https://www.youtube.com/watch")).toBeNull();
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

    const result = await fetchImportTracks(
      "https://www.youtube.com/playlist?list=PL123",
      { YOUTUBE_API_KEY: "key" },
    );

    expect(result.tracks).toHaveLength(150);
    expect(pageCalls).toBe(3);
  });

  it("carrega uma música única do YouTube", async () => {
    const fetchMock = vi.fn(async (input: unknown) => {
      const url = String(input);
      if (url.startsWith("https://music.youtube.com/")) {
        return new Response(JSON.stringify({}), { status: 200 });
      }
      if (url.startsWith("https://www.googleapis.com/youtube/v3/videos")) {
        return new Response(
          JSON.stringify({
            items: [
              {
                snippet: {
                  title: "A Casa É Sua",
                  channelTitle: "Casa Worship",
                },
              },
            ],
          }),
          { status: 200 },
        );
      }
      return new Response("{}", { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchImportTracks(
      "https://www.youtube.com/watch?v=abc123",
      { YOUTUBE_API_KEY: "key" },
    );

    expect(result).toEqual({
      provider: "youtube",
      tracks: [
        {
          title: "A Casa É Sua",
          mainArtist: "Casa Worship",
          versionUrl: "https://www.youtube.com/watch?v=abc123",
          originalKey: "",
          chordsUrl: "",
        },
      ],
    });
  });

  it("carrega uma música única do Spotify", async () => {
    const fetchMock = vi.fn(async (input: unknown) => {
      const url = String(input);
      if (url.includes("accounts.spotify.com")) {
        return new Response(JSON.stringify({ access_token: "token" }), {
          status: 200,
        });
      }
      if (url.startsWith("https://api.spotify.com/v1/tracks/")) {
        return new Response(
          JSON.stringify({
            name: "A Casa É Sua",
            artists: [{ name: "Casa Worship" }],
            external_urls: {
              spotify: "https://open.spotify.com/track/abc123",
            },
          }),
          { status: 200 },
        );
      }
      return new Response("{}", { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchImportTracks(
      "https://open.spotify.com/track/abc123",
      { SPOTIFY_CLIENT_ID: "id", SPOTIFY_CLIENT_SECRET: "secret" },
    );

    expect(result).toEqual({
      provider: "spotify",
      tracks: [
        {
          title: "A Casa É Sua",
          mainArtist: "Casa Worship",
          versionUrl: "https://open.spotify.com/track/abc123",
          originalKey: "",
          chordsUrl: "",
        },
      ],
    });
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

    const result = await fetchImportTracks(
      "https://open.spotify.com/playlist/abc",
      { SPOTIFY_CLIENT_ID: "id", SPOTIFY_CLIENT_SECRET: "secret" },
    );

    expect(result.tracks).toHaveLength(200);
    expect(itemCalls).toBe(2);
  });

  it("escolhe o artista do catálogo com melhor correspondência para vídeos UGC", () => {
    const searchPayload = {
      contents: {
        sectionListRenderer: {
          contents: [
            {
              musicShelfRenderer: {
                contents: [
                  {
                    musicResponsiveListItemRenderer: {
                      flexColumns: [
                        {
                          musicResponsiveListItemFlexColumnRenderer: {
                            text: { runs: [{ text: "Te Agradeço" }] },
                          },
                        },
                        {
                          musicResponsiveListItemFlexColumnRenderer: {
                            text: {
                              runs: [{ text: "Música • Ministério Jovem" }],
                            },
                          },
                        },
                      ],
                    },
                  },
                  {
                    musicResponsiveListItemRenderer: {
                      flexColumns: [
                        {
                          musicResponsiveListItemFlexColumnRenderer: {
                            text: { runs: [{ text: "Te Agradeço (Ao Vivo)" }] },
                          },
                        },
                        {
                          musicResponsiveListItemFlexColumnRenderer: {
                            text: {
                              runs: [{ text: "Música • Diante do Trono" }],
                            },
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
    };

    expect(
      pickYouTubeMusicSearchArtist(
        searchPayload,
        "Te Agradeço Diante do Trono (Legendado)",
      ),
    ).toBe("Diante do Trono");
    expect(
      pickYouTubeMusicSearchArtist(
        searchPayload,
        "SANTO... (JULIANO SON) LIVRES PARA ADORAR",
      ),
    ).toBeNull();
  });

  it("usa o artista presente no título quando o catálogo só tem músicas desse artista", () => {
    const searchPayload = {
      contents: {
        sectionListRenderer: {
          contents: [
            {
              musicShelfRenderer: {
                contents: [
                  {
                    musicResponsiveListItemRenderer: {
                      flexColumns: [
                        {
                          musicResponsiveListItemFlexColumnRenderer: {
                            text: { runs: [{ text: "Santificado" }] },
                          },
                        },
                        {
                          musicResponsiveListItemFlexColumnRenderer: {
                            text: { runs: [{ text: "Música • Juliano Son" }] },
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
    };

    expect(
      pickYouTubeMusicSearchArtist(
        searchPayload,
        "SANTO... EU NÃO CONHEÇO OUTRA CANÇÃO (JULIANO SON) LIVRES PARA ADORAR",
      ),
    ).toBe("Juliano Son");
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
