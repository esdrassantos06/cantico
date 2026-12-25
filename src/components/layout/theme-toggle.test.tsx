import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ThemeToggle } from "./theme-toggle";

describe("ThemeToggle", () => {
  it("renderiza um label estável e alterna os ícones apenas por CSS", () => {
    const html = renderToStaticMarkup(<ThemeToggle />);

    expect(html).toContain('aria-label="Alternar tema"');
    expect(html).toContain('title="Alternar tema"');
    expect(html).toContain("dark:hidden");
    expect(html).toContain("dark:inline-block");
  });
});
