import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/repertorio/actions", () => ({
  updateSongAction: vi.fn(),
}));

import { SongEditForm } from "./song-edit-form";

describe("SongEditForm", () => {
  it("não duplica campos de cifra nos dados da música", () => {
    const html = renderToStaticMarkup(
      <SongEditForm
        id="8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f"
        bank="official"
        title="Teu Toque"
        mainArtist="Get Worship"
      />,
    );

    expect(html).not.toContain("Link da cifra");
    expect(html).not.toContain("Cifra verificada");
    expect(html).not.toContain('id="chordsUrl"');
    expect(html).not.toContain("Tom original");
    expect(html).not.toContain('id="bpm"');
    expect(html).toContain("Guardar alterações");
  });
});
