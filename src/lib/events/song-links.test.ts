import { describe, expect, it } from "vitest";
import { resolveEventSongLinks } from "./song-links";

describe("resolveEventSongLinks", () => {
  it("usa a cifra da versão e faz fallback para a cifra da música", () => {
    expect(
      resolveEventSongLinks({
        youtubeUrl: " https://youtu.be/a ",
        youtubeMusicUrl: " ",
        spotifyUrl: "https://open.spotify.com/track/b",
        versionChordsUrl: "https://www.cifraclub.com.br/versao/",
        versionChordsVerified: true,
        songChordsUrl: "https://www.cifraclub.com.br/musica/",
        songChordsVerified: false,
      }),
    ).toEqual({
      youtubeUrl: "https://youtu.be/a",
      youtubeMusicUrl: null,
      spotifyUrl: "https://open.spotify.com/track/b",
      chordsUrl: "https://www.cifraclub.com.br/versao/",
      chordsVerified: true,
    });

    expect(
      resolveEventSongLinks({
        songChordsUrl: " https://www.cifraclub.com.br/musica/ ",
        songChordsVerified: true,
      }),
    ).toMatchObject({
      chordsUrl: "https://www.cifraclub.com.br/musica/",
      chordsVerified: true,
    });
  });
});
