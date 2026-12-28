import { describe, expect, it } from "vitest";
import { parseMediaUrl } from "./media";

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
      parseMediaUrl("https://open.spotify.com/intl-pt/track/4cOdK2wGLETKBW3PvgPWqT"),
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
