export type MediaPreview =
  | { provider: "youtube"; embedUrl: string }
  | { provider: "spotify"; embedUrl: string };

export type MediaVersionFields = {
  youtubeUrl?: string;
  youtubeMusicUrl?: string;
  spotifyUrl?: string;
};

export function parseMediaUrl(rawUrl: string): MediaPreview | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, "");

  if (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com" ||
    host === "youtube-nocookie.com"
  ) {
    let id = "";
    if (url.pathname === "/watch") id = url.searchParams.get("v") ?? "";
    else if (url.pathname.startsWith("/embed/")) {
      id = url.pathname.slice("/embed/".length).split("/")[0] ?? "";
    }
    if (/^[A-Za-z0-9_-]{6,20}$/.test(id)) {
      return {
        provider: "youtube",
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
      };
    }
    return null;
  }
  if (host === "youtu.be") {
    const id = url.pathname.slice(1).split("/")[0] ?? "";
    if (/^[A-Za-z0-9_-]{6,20}$/.test(id)) {
      return {
        provider: "youtube",
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
      };
    }
    return null;
  }
  if (host === "open.spotify.com") {
    const match = url.pathname.match(
      /^(?:\/intl-[a-z]{2})?\/track\/([A-Za-z0-9]{10,30})\/?$/,
    );
    if (match?.[1]) {
      return {
        provider: "spotify",
        embedUrl: `https://open.spotify.com/embed/track/${match[1]}`,
      };
    }
  }
  return null;
}


export function mediaFieldsFromUrl(
  rawUrl: string | null | undefined,
): MediaVersionFields {
  if (!rawUrl) return {};
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return {};
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return {};
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (host === "music.youtube.com") return { youtubeMusicUrl: rawUrl };
  if (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "youtu.be" ||
    host === "youtube-nocookie.com"
  ) {
    return { youtubeUrl: rawUrl };
  }
  if (host === "open.spotify.com" || host === "spotify.com") {
    return { spotifyUrl: rawUrl };
  }
  return {};
}
