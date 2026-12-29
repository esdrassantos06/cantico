import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/app/repertorio/actions", () => ({
  addVersionAction: vi.fn(),
}));

import { VersionAddDialog } from "./version-add-dialog";

describe("VersionAddDialog", () => {
  it("mostra apenas o botão e guarda o formulário para o diálogo", () => {
    const html = renderToStaticMarkup(
      <VersionAddDialog songId="8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f" />,
    );

    expect(html).toContain("Adicionar versão");
    expect(html).not.toContain("<dialog");
    expect(html).not.toContain('id="new-version-youtube"');
  });
});
