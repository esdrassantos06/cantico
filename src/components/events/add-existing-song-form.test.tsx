import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AddExistingSongForm } from "./add-existing-song-form";
import type { SongWithVersions } from "@/lib/repertoire/types";

const songs: SongWithVersions[] = [
  {
    id: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
    bank: "official",
    title: "Música com várias versões",
    mainArtist: "Artista A",
    originalKey: "G",
    bpm: 120,
    chordsUrl: null,
    chordsVerified: false,
    versions: [
      {
        id: "1b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        label: "Original",
        performer: "Artista A",
        url: "https://youtube.com/watch?v=1",
      },
      {
        id: "2b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        label: "Ao vivo",
        performer: "Artista A",
        url: "https://youtube.com/watch?v=2",
      },
    ],
  },
  {
    id: "9b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
    bank: "official",
    title: "Música com uma versão",
    mainArtist: "Artista B",
    originalKey: "C",
    bpm: null,
    chordsUrl: null,
    chordsVerified: false,
    versions: [
      {
        id: "3b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
        label: "Original",
        performer: "Artista B",
        url: "https://youtube.com/watch?v=3",
      },
    ],
  },
];

describe("AddExistingSongForm", () => {
  it("indica na pesquisa apenas as músicas com mais de uma versão", () => {
    const html = renderToStaticMarkup(
      <AddExistingSongForm
        eventId="8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f"
        songs={songs}
        preferredKeys={{}}
      />,
    );

    expect(html).toContain("Música com várias versões");
    expect(html).toContain("2 versões");
    expect(html).not.toContain("1 versão");
  });
});
