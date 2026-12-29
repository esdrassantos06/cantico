import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/app/repertorio/actions", () => ({
  createSongAction: vi.fn(),
}));

import { SongCreateForm } from "./song-create-form";

describe("SongCreateForm", () => {
  it("mostra a cifra apenas na primeira versão", () => {
    const html = renderToStaticMarkup(<SongCreateForm />);

    expect(html.match(/Link da cifra/g)).toHaveLength(1);
    expect(html.match(/Cifra verificada/g)).toHaveLength(1);
    expect(html).not.toContain('id="chordsUrl"');
    expect(html).toContain('id="version-chords"');
  });
});
