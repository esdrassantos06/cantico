import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EventSongRow } from "./event-song-row";
import type { EventSongDto } from "@/lib/events/types";

const item: EventSongDto = {
  id: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
  eventId: "7b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
  slot: "numbered-1",
  category: "numbered",
  position: 1,
  songId: "6b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
  versionId: "5b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
  songBank: "official",
  title: "Música de teste",
  mainArtist: "Artista",
  versionLabel: "Original",
  versionPerformer: "Artista",
  versionUrl: "https://example.com/video",
  musicalKey: "G",
  bpm: 120,
  youtubeUrl: "https://example.com/video",
  youtubeMusicUrl: null,
  spotifyUrl: null,
  chordsUrl: null,
  chordsVerified: false,
};

describe("EventSongRow", () => {
  it("mostra tom e BPM em setlist editável", () => {
    const html = renderToStaticMarkup(
      <EventSongRow eventId={item.eventId} item={item} label="1" canEdit />,
    );

    expect(html).toContain("Tom de Música de teste neste evento");
    expect(html).toContain("Remover Música de teste do setlist");
    expect(html).toContain('data-song-bpm="120"');
  });

  it("mostra tom e BPM em setlist só de leitura", () => {
    const html = renderToStaticMarkup(
      <EventSongRow
        eventId={item.eventId}
        item={item}
        label="1"
        canEdit={false}
      />,
    );

    expect(html).toContain("G");
    expect(html).toContain('data-song-bpm="120"');
  });

  it("coloca o título acima das ações no telemóvel", () => {
    const html = renderToStaticMarkup(
      <EventSongRow eventId={item.eventId} item={item} label="1" canEdit />,
    );

    expect(html).toContain("flex-col");
    expect(html).toContain("sm:flex-row");
    expect(html).toContain("break-words");
  });

  it("mostra os três links de mídia e a cifra quando existem", () => {
    const html = renderToStaticMarkup(
      <EventSongRow
        eventId={item.eventId}
        item={{
          ...item,
          youtubeUrl: "https://youtube.com/watch?v=1",
          youtubeMusicUrl: "https://music.youtube.com/watch?v=2",
          spotifyUrl: "https://open.spotify.com/track/3",
          chordsUrl: "https://www.cifraclub.com.br/artista/musica/",
          chordsVerified: true,
        }}
        label="1"
        canEdit={false}
      />,
    );

    expect(html).toContain("Ouvir Música de teste no YouTube");
    expect(html).toContain("Ouvir Música de teste no YouTube Music");
    expect(html).toContain("Ouvir Música de teste no Spotify");
    expect(html).toContain('data-media-icon="youtube"');
    expect(html).toContain('data-media-icon="youtube-music"');
    expect(html).toContain('data-media-icon="spotify"');
    expect(html).toContain("Abrir cifra verificada de Música de teste");
  });

  it("mostra travessão quando a música não tem BPM", () => {
    const html = renderToStaticMarkup(
      <EventSongRow
        eventId={item.eventId}
        item={{ ...item, bpm: null }}
        label="1"
        canEdit={false}
      />,
    );

    expect(html).toContain('data-song-bpm="none"');
  });
});
