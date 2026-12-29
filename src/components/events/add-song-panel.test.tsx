import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SongWithVersions } from "@/lib/repertoire/types";

vi.mock("@/app/eventos/actions", () => ({
  addEventSongAction: vi.fn(),
  addNewExternalEventSongAction: vi.fn(),
}));

import { AddSongPanel } from "./add-song-panel";

function song(
  id: string,
  bank: "official" | "external",
  title: string,
): SongWithVersions {
  return {
    id,
    bank,
    title,
    mainArtist: "Artista",
    originalKey: null,
    bpm: null,
    chordsUrl: null,
    chordsVerified: false,
    versions: [
      {
        id: `${id}-v1`,
        label: "Original",
        performer: "Artista",
        url: "https://youtube.com/watch?v=1",
      },
    ],
  };
}

describe("AddSongPanel", () => {
  it("separa Oficial, Externa e Criar nova em tabs", () => {
    const html = renderToStaticMarkup(
      <AddSongPanel
        eventId="8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f"
        officialSongs={[song("official-1", "official", "Música oficial")]}
        externalSongs={[song("external-1", "external", "Música externa")]}
        preferredKeys={{}}
      />,
    );

    expect(html).toContain("Oficial");
    expect(html).toContain("Externa");
    expect(html).toContain("Criar nova");
    expect(html).toContain("Música oficial");
    expect(html).not.toContain("Música externa");
  });
});
