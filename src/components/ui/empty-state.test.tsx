import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EmptyState } from "./empty-state";

describe("EmptyState", () => {
  it("permite usar o título como h1 quando o estado vazio é o conteúdo principal", () => {
    const html = renderToStaticMarkup(
      <EmptyState title="Nada encontrado" titleAs="h1" />,
    );

    expect(html).toContain("<h1");
    expect(html).toContain("Nada encontrado");
    expect(html).not.toContain('<p class="text-sm font-medium');
  });
});
