import { isHttpUrl, isMusicalKey } from "./policy";

export type PlaylistSource = {
  provider: "youtube" | "spotify";
  playlistId: string;
};

export type ImportedTrack = {
  title: string;
  mainArtist: string;
  versionUrl: string;
  originalKey: string;
  chordsUrl: string;
};

export type SongIdentity = {
  title: string;
  mainArtist: string;
  versionUrl: string;
};

export function parsePlaylistUrl(value: string): PlaylistSource | null {
  try {
    const url = new URL(value);
    if (
      (url.hostname === "www.youtube.com" ||
        url.hostname === "youtube.com" ||
        url.hostname === "m.youtube.com") &&
      url.pathname === "/playlist"
    ) {
      const listId = url.searchParams.get("list");
      if (listId) return { provider: "youtube", playlistId: listId };
    }
    if (
      url.hostname === "open.spotify.com" &&
      url.pathname.startsWith("/playlist/")
    ) {
      const id = url.pathname.split("/")[2]?.split("?")[0];
      if (id) return { provider: "spotify", playlistId: id };
    }
    return null;
  } catch {
    return null;
  }
}

function normalizeIdentity(value: string): string {
  return value.trim().toLowerCase();
}

export function analyzeImportItems(
  items: ImportedTrack[],
  existing: SongIdentity[],
): { index: number; issues: string[] }[] {
  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  const existingUrls = new Set(
    existing.map((item) => normalizeIdentity(item.versionUrl)),
  );
  const existingTitles = new Set(
    existing.map(
      (item) =>
        `${normalizeIdentity(item.title)}|${normalizeIdentity(item.mainArtist)}`,
    ),
  );

  return items.map((item, index) => {
    const issues: string[] = [];
    const title = item.title.trim();
    const artist = item.mainArtist.trim();
    const url = item.versionUrl.trim();
    if (!title) issues.push("Título em falta.");
    if (!artist) issues.push("Artista em falta.");
    if (!url || !isHttpUrl(url)) issues.push("URL inválida.");
    if (!isMusicalKey(item.originalKey)) issues.push("Tom original inválido.");
    if (item.chordsUrl?.trim() && !isHttpUrl(item.chordsUrl.trim())) {
      issues.push("URL da cifra inválida.");
    }
    const urlKey = normalizeIdentity(url);
    const titleKey = `${normalizeIdentity(title)}|${normalizeIdentity(artist)}`;
    if (urlKey && seenUrls.has(urlKey)) issues.push("URL repetida na lista.");
    if (titleKey !== "|" && seenTitles.has(titleKey)) {
      issues.push("Música repetida na lista.");
    }
    if (urlKey && existingUrls.has(urlKey)) {
      issues.push("URL já existe no repertório.");
    }
    if (titleKey !== "|" && existingTitles.has(titleKey)) {
      issues.push("Música já existe no repertório.");
    }
    if (urlKey) seenUrls.add(urlKey);
    if (titleKey !== "|") seenTitles.add(titleKey);
    return { index, issues };
  });
}

async function fetchYouTubePlaylist(
  playlistId: string,
  apiKey: string,
): Promise<ImportedTrack[]> {
  const tracks: ImportedTrack[] = [];
  let nextPageToken = "";
  for (let page = 0; page < 4; page += 1) {
    const url = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
    url.searchParams.set("part", "snippet");
    url.searchParams.set("maxResults", "50");
    url.searchParams.set("playlistId", playlistId);
    url.searchParams.set("key", apiKey);
    if (nextPageToken) url.searchParams.set("pageToken", nextPageToken);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Falha ao consultar o YouTube (${response.status}).`);
    }
    const data = (await response.json()) as {
      nextPageToken?: string;
      items?: {
        snippet?: {
          title?: string;
          videoOwnerChannelTitle?: string;
          channelTitle?: string;
          resourceId?: { videoId?: string };
        };
      }[];
    };
    for (const entry of data.items ?? []) {
      const snippet = entry.snippet;
      const videoId = snippet?.resourceId?.videoId;
      if (!snippet || !videoId) continue;
      tracks.push({
        title: snippet.title?.trim() || "Sem título",
        mainArtist:
          snippet.videoOwnerChannelTitle?.trim() ||
          snippet.channelTitle?.trim() ||
          "",
        versionUrl: `https://www.youtube.com/watch?v=${videoId}`,
        originalKey: "",
        chordsUrl: "",
      });
    }
    if (!data.nextPageToken) break;
    nextPageToken = data.nextPageToken;
  }
  return tracks;
}

async function fetchSpotifyPlaylist(
  playlistId: string,
  clientId: string,
  clientSecret: string,
  market: string,
): Promise<ImportedTrack[]> {
  const tokenResponse = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
    },
    body: new URLSearchParams({ grant_type: "client_credentials" }),
  });
  if (!tokenResponse.ok) {
    throw new Error("Falha ao autenticar no Spotify.");
  }
  const tokenData = (await tokenResponse.json()) as { access_token?: string };
  if (!tokenData.access_token) throw new Error("Token Spotify ausente.");

  const tracks: ImportedTrack[] = [];
  for (let offset = 0; offset < 200; offset += 100) {
    const url = new URL(
      `https://api.spotify.com/v1/playlists/${playlistId}/items`,
    );
    url.searchParams.set("limit", "100");
    url.searchParams.set("offset", String(offset));
    url.searchParams.set("market", market);
    const response = await fetch(url, {
      headers: { authorization: `Bearer ${tokenData.access_token}` },
    });
    if (response.status === 404) {
      throw new Error(
        "Playlist do Spotify não encontrada (playlists editoriais não são acessíveis pela API).",
      );
    }
    if (response.status === 403) {
      throw new Error(
        "Playlist do Spotify privada ou sem permissão. Use uma playlist pública ou cole a lista manualmente.",
      );
    }
    if (!response.ok) {
      throw new Error(`Falha ao consultar o Spotify (${response.status}).`);
    }
    const data = (await response.json()) as {
      next?: string | null;
      items?: {
        item?: {
          name?: string;
          artists?: { name?: string }[];
          external_urls?: { spotify?: string };
        } | null;
        track?: {
          name?: string;
          artists?: { name?: string }[];
          external_urls?: { spotify?: string };
        } | null;
      }[];
    };
    for (const entry of data.items ?? []) {
      const track = entry.item ?? entry.track;
      if (!track?.name || !track.external_urls?.spotify) continue;
      tracks.push({
        title: track.name.trim(),
        mainArtist:
          track.artists
            ?.map((artist) => artist.name?.trim())
            .filter(Boolean)
            .join(", ") ?? "",
        versionUrl: track.external_urls.spotify,
        originalKey: "",
        chordsUrl: "",
      });
    }
    if (!data.next) break;
  }
  return tracks;
}

export async function fetchPlaylistTracks(
  playlistUrl: string,
  env: {
    YOUTUBE_API_KEY?: string;
    SPOTIFY_CLIENT_ID?: string;
    SPOTIFY_CLIENT_SECRET?: string;
    SPOTIFY_MARKET?: string;
  },
): Promise<{ provider: "youtube" | "spotify"; tracks: ImportedTrack[] }> {
  const parsed = parsePlaylistUrl(playlistUrl);
  if (!parsed) {
    throw new Error("Use um link de playlist do YouTube ou Spotify.");
  }
  if (parsed.provider === "youtube") {
    if (!env.YOUTUBE_API_KEY) {
      throw new Error(
        "YOUTUBE_API_KEY não configurada. Configure ou cole a lista manualmente.",
      );
    }
    return {
      provider: "youtube",
      tracks: await fetchYouTubePlaylist(parsed.playlistId, env.YOUTUBE_API_KEY),
    };
  }
  if (!env.SPOTIFY_CLIENT_ID || !env.SPOTIFY_CLIENT_SECRET) {
    throw new Error(
      "SPOTIFY_CLIENT_ID/SPOTIFY_CLIENT_SECRET não configurados. Configure ou cole a lista manualmente.",
    );
  }
  return {
    provider: "spotify",
    tracks: await fetchSpotifyPlaylist(
      parsed.playlistId,
      env.SPOTIFY_CLIENT_ID,
      env.SPOTIFY_CLIENT_SECRET,
      env.SPOTIFY_MARKET || "PT",
    ),
  };
}
