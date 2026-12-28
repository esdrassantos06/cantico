import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/app/organizacoes/actions", () => ({
  createOrganizationAction: vi.fn(),
}));

import { OrganizationCreateDialog } from "./organization-create-dialog";

describe("OrganizationCreateDialog", () => {
  it("mostra apenas o botão e um dialog fechado com o formulário", () => {
    const html = renderToStaticMarkup(<OrganizationCreateDialog />);

    expect(html).toContain("Nova organização");
    expect(html).toContain("<dialog");
    expect(html).toContain("Nova organização principal");
    expect(html).toContain('name="name"');
    expect(html).toContain("Criar organização");
    expect(html).not.toContain(" open");
  });
});
