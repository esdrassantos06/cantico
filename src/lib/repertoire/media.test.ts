import { describe, expect, it } from "vitest";
import { mediaFieldsFromUrl, parseMediaUrl } from "./media";

describe("parseMediaUrl", () => {
  it("aceita YouTube watch, youtu.be e embed", () => {
    expect(
      parseMediaUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    ).toEqual({
      provider: "youtube",
      embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    });
    expect(parseMediaUrl("https://youtu.be/dQw4w9WgXcQ")).toEqual({
      provider: "youtube",
      embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    });
    expect(parseMediaUrl("https://www.youtube.com/embed/dQw4w9WgXcQ")).toEqual({
      provider: "youtube",
      embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    });
  });

  it("aceita faixas Spotify com prefixo de idioma", () => {
    expect(
      parseMediaUrl(
        "https://open.spotify.com/intl-pt/track/4cOdK2wGLETKBW3PvgPWqT",
      ),
    ).toEqual({
      provider: "spotify",
      embedUrl: "https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT",
    });
  });

  it("rejeita domínios, protocolos e IDs inválidos", () => {
    expect(parseMediaUrl("https://example.com/watch?v=abc")).toBeNull();
    expect(parseMediaUrl("javascript:alert(1)")).toBeNull();
    expect(parseMediaUrl("https://open.spotify.com/playlist/abc")).toBeNull();
    expect(parseMediaUrl("https://youtu.be/")).toBeNull();
  });
});

describe("mediaFieldsFromUrl", () => {
  it("mapeia links de sugestões para os campos de versão", () => {
    expect(
      mediaFieldsFromUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    ).toEqual({ youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" });
    expect(
      mediaFieldsFromUrl("https://music.youtube.com/watch?v=dQw4w9WgXcQ"),
    ).toEqual({
      youtubeMusicUrl: "https://music.youtube.com/watch?v=dQw4w9WgXcQ",
    });
    expect(
      mediaFieldsFromUrl(
        "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT",
      ),
    ).toEqual({
      spotifyUrl: "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT",
    });
  });

  it("ignora links vazios, inválidos ou de outros domínios", () => {
    expect(mediaFieldsFromUrl(null)).toEqual({});
    expect(mediaFieldsFromUrl("javascript:alert(1)")).toEqual({});
    expect(mediaFieldsFromUrl("https://www.cifraclub.com.br/musica/")).toEqual(
      {},
    );
  });
});

describe("mediaFieldsFromUrl edge cases", () => {
  it("cobre HTTP, YouTube Music, YouTube nocookie e Spotify", () => {
    expect(mediaFieldsFromUrl("ftp://youtube.com/watch?v=x")).toEqual({});
    expect(mediaFieldsFromUrl("http://youtu.be/dQw4w9WgXcQ")).toEqual({
      youtubeUrl: "http://youtu.be/dQw4w9WgXcQ",
    });
    expect(
      mediaFieldsFromUrl("https://music.youtube.com/watch?v=dQw4w9WgXcQ"),
    ).toHaveProperty("youtubeMusicUrl");
    expect(
      mediaFieldsFromUrl("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"),
    ).toEqual({
      youtubeUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    });
    expect(mediaFieldsFromUrl("https://spotify.com/track/abc")).toEqual({
      spotifyUrl: "https://spotify.com/track/abc",
    });
    expect(mediaFieldsFromUrl("not-a-url")).toEqual({});
  });
});
