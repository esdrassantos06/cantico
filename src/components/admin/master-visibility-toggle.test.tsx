import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

import { MasterVisibilityToggle } from "./master-visibility-toggle";

describe("MasterVisibilityToggle", () => {
  it("mostra o interruptor ligado quando o admin master está visível", () => {
    const html = renderToStaticMarkup(
      <MasterVisibilityToggle
        organizationId="org-1"
        organizationName="Igreja"
        visible
      />,
    );

    expect(html).toContain('role="switch"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('aria-label="Aparecer como membro em Igreja"');
    expect(html).toContain("Aparecer como membro");
  });

  it("mostra o interruptor desligado quando o admin master está oculto", () => {
    const html = renderToStaticMarkup(
      <MasterVisibilityToggle
        organizationId="org-1"
        organizationName="Igreja"
        visible={false}
      />,
    );

    expect(html).toContain('aria-checked="false"');
    expect(html).toContain('aria-label="Aparecer como membro em Igreja"');
  });
});
