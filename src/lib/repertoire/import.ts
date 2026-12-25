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
    const originalKey = item.originalKey.trim();
    if (originalKey && !isMusicalKey(originalKey)) {
      issues.push("Tom original inválido.");
    }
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

type YouTubeMusicItemInfo = {
  artist: string;
  musicVideoType: string | null;
};

const YOUTUBE_MUSIC_CONTEXT = {
  client: {
    clientName: "WEB_REMIX",
    clientVersion: "1.20250101.00.00",
    hl: "pt",
    gl: "BR",
  },
};

const YOUTUBE_MUSIC_STOP_WORDS = new Set([
  "a",
  "ao",
  "aos",
  "as",
  "com",
  "da",
  "das",
  "de",
  "do",
  "dos",
  "e",
  "em",
  "feat",
  "letra",
  "legendado",
  "lyrics",
  "na",
  "nas",
  "no",
  "nos",
  "o",
  "oficial",
  "os",
  "para",
  "part",
  "por",
  "que",
  "the",
  "and",
  "video",
  "vídeo",
  "clipe",
  "dvd",
]);

function getFlexColumnText(columns: unknown[], index: number): string {
  const column = columns[index] as Record<string, unknown> | undefined;
  const rendererColumn = column?.musicResponsiveListItemFlexColumnRenderer as
    | Record<string, unknown>
    | undefined;
  const text = rendererColumn?.text as Record<string, unknown> | undefined;
  const runs = Array.isArray(text?.runs) ? text.runs : [];
  return runs
    .map((run) =>
      run &&
      typeof run === "object" &&
      typeof (run as Record<string, unknown>).text === "string"
        ? ((run as Record<string, unknown>).text as string)
        : "",
    )
    .join("")
    .trim();
}

function findStringField(node: unknown, key: string): string | null {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findStringField(item, key);
      if (found) return found;
    }
    return null;
  }
  const record = node as Record<string, unknown>;
  if (typeof record[key] === "string") return record[key] as string;
  for (const value of Object.values(record)) {
    const found = findStringField(value, key);
    if (found) return found;
  }
  return null;
}

function extractYouTubeItemInfoMap(
  payload: unknown,
): Record<string, YouTubeMusicItemInfo> {
  const items: Record<string, YouTubeMusicItemInfo> = {};
  function visit(node: unknown) {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    const record = node as Record<string, unknown>;
    const renderer = record.musicResponsiveListItemRenderer;
    if (renderer && typeof renderer === "object") {
      const item = renderer as Record<string, unknown>;
      const itemData = item.playlistItemData as Record<string, unknown> | undefined;
      const videoId = typeof itemData?.videoId === "string" ? itemData.videoId : "";
      const columns = Array.isArray(item.flexColumns) ? item.flexColumns : [];
      const artist = getFlexColumnText(columns, 1).split(" • ")[0].trim();
      if (videoId && artist) {
        items[videoId] = {
          artist,
          musicVideoType: findStringField(item, "musicVideoType"),
        };
      }
    }
    for (const value of Object.values(record)) visit(value);
  }
  visit(payload);
  return items;
}

export function extractYouTubeArtistMap(payload: unknown): Record<string, string> {
  return Object.fromEntries(
    Object.entries(extractYouTubeItemInfoMap(payload)).map(
      ([videoId, info]) => [videoId, info.artist],
    ),
  );
}

function normalizeSearchTokens(value: string): Set<string> {
  return new Set(
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .split(" ")
      .filter(
        (token) => token.length > 1 && !YOUTUBE_MUSIC_STOP_WORDS.has(token),
      ),
  );
}

/**
 * Vídeos UGC só expõem o canal; procura no catálogo do YouTube Music um
 * artista que corresponda ao título e ao nome presente no próprio título.
 */
export function pickYouTubeMusicSearchArtist(
  payload: unknown,
  queryTitle: string,
): string | null {
  const queryTokens = normalizeSearchTokens(queryTitle);
  if (queryTokens.size === 0) return null;

  const candidates: { title: string; artist: string }[] = [];
  function visit(node: unknown) {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    const record = node as Record<string, unknown>;
    const renderer = record.musicResponsiveListItemRenderer;
    if (renderer && typeof renderer === "object") {
      const item = renderer as Record<string, unknown>;
      const columns = Array.isArray(item.flexColumns) ? item.flexColumns : [];
      const title = getFlexColumnText(columns, 0);
      const subtitle = getFlexColumnText(columns, 1);
      const match = subtitle.match(/^(?:Música|Song)\s*•\s*(.+)$/i);
      if (title && match) {
        const artist = match[1].split(" • ")[0].trim();
        if (artist) candidates.push({ title, artist });
      }
    }
    for (const value of Object.values(record)) visit(value);
  }
  visit(payload);

  let best: { artist: string; score: number } | null = null;
  for (const candidate of candidates) {
    const titleTokens = normalizeSearchTokens(candidate.title);
    const artistTokens = normalizeSearchTokens(candidate.artist);
    let titleOverlap = 0;
    for (const token of titleTokens) {
      if (queryTokens.has(token)) titleOverlap += 1;
    }
    let artistOverlap = 0;
    for (const token of artistTokens) {
      if (queryTokens.has(token)) artistOverlap += 1;
    }
    const score = titleOverlap * 2 + artistOverlap;
    const matchesArtist =
      artistOverlap >= 2 || (artistOverlap >= 1 && titleOverlap >= 1);
    if (!matchesArtist) continue;
    if (!best || score > best.score) {
      best = { artist: candidate.artist, score };
    }
  }
  return best?.artist ?? null;
}

async function fetchYouTubeMusicSearchArtist(
  queryTitle: string,
): Promise<string | null> {
  try {
    const response = await fetch("https://music.youtube.com/youtubei/v1/search", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        context: YOUTUBE_MUSIC_CONTEXT,
        query: queryTitle,
      }),
    });
    if (!response.ok) return null;
    const data: unknown = await response.json();
    return pickYouTubeMusicSearchArtist(data, queryTitle);
  } catch {
    return null;
  }
}

function extractYouTubeContinuationToken(payload: unknown): string | null {
  let token: string | null = null;
  function visit(node: unknown) {
    if (token || !node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    const record = node as Record<string, unknown>;
    const command = record.continuationCommand as Record<string, unknown> | undefined;
    if (typeof command?.token === "string") {
      token = command.token;
      return;
    }
    for (const value of Object.values(record)) visit(value);
  }
  visit(payload);
  return token;
}

/**
 * A Data API do YouTube só devolve o canal; o YouTube Music expõe o artista
 * nos itens da playlist. Qualquer falha aqui deixa o fallback para o canal.
 */
async function fetchYouTubeMusicItemInfoMap(
  playlistId: string,
): Promise<Record<string, YouTubeMusicItemInfo>> {
  const items: Record<string, YouTubeMusicItemInfo> = {};
  const seenTokens = new Set<string>();
  let continuation: string | null = null;
  while (true) {
    const response = await fetch("https://music.youtube.com/youtubei/v1/browse", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(
        continuation
          ? { context: YOUTUBE_MUSIC_CONTEXT, continuation }
          : { context: YOUTUBE_MUSIC_CONTEXT, browseId: `VL${playlistId}` },
      ),
    });
    if (!response.ok) break;
    const data: unknown = await response.json();
    Object.assign(items, extractYouTubeItemInfoMap(data));
    const next = extractYouTubeContinuationToken(data);
    if (!next || seenTokens.has(next)) break;
    seenTokens.add(next);
    continuation = next;
  }
  return items;
}

async function fetchYouTubePlaylist(
  playlistId: string,
  apiKey: string,
): Promise<ImportedTrack[]> {
  const musicInfo: Record<string, YouTubeMusicItemInfo> =
    await fetchYouTubeMusicItemInfoMap(playlistId).catch(() => ({}));
  const tracks: ImportedTrack[] = [];
  const ugcTracks: ImportedTrack[] = [];
  const seenPageTokens = new Set<string>();
  let nextPageToken = "";
  while (true) {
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
      const info = musicInfo[videoId];
      const track: ImportedTrack = {
        title: snippet.title?.trim() || "Sem título",
        mainArtist:
          info?.artist ||
          snippet.videoOwnerChannelTitle?.trim() ||
          snippet.channelTitle?.trim() ||
          "",
        versionUrl: `https://www.youtube.com/watch?v=${videoId}`,
        originalKey: "",
        chordsUrl: "",
      };
      if (info?.musicVideoType === "MUSIC_VIDEO_TYPE_UGC") {
        ugcTracks.push(track);
      }
      tracks.push(track);
    }
    if (!data.nextPageToken || seenPageTokens.has(data.nextPageToken)) break;
    seenPageTokens.add(data.nextPageToken);
    nextPageToken = data.nextPageToken;
  }
  for (let index = 0; index < ugcTracks.length; index += 4) {
    await Promise.all(
      ugcTracks.slice(index, index + 4).map(async (track) => {
        const artist = await fetchYouTubeMusicSearchArtist(track.title);
        if (artist) track.mainArtist = artist;
      }),
    );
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
  for (let offset = 0; ; offset += 100) {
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
