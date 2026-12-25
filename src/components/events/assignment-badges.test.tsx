import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EscaladoBadge, MinisterBadge } from "./assignment-badges";

describe("Badges de equipa", () => {
  it("mostra o título de Ministro com a cor de destaque da app", () => {
    const html = renderToStaticMarkup(<MinisterBadge />);

    expect(html).toContain("Ministro");
    expect(html).toContain("bg-primary");
    expect(html).toContain("text-primary-foreground");
  });

  it("mostra Escalado com borda grossa na cor da app e a atribuição", () => {
    const html = renderToStaticMarkup(
      <EscaladoBadge assignment="Violão e vocal" />,
    );

    expect(html).toContain("Escalado");
    expect(html).toContain("Violão e vocal");
    expect(html).toContain("border-2");
    expect(html).toContain("border-primary");
    expect(html).toContain("text-primary");
  });
});
