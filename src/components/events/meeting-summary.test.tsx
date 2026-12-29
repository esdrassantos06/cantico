import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MeetingSummary } from "./meeting-summary";

describe("MeetingSummary", () => {
  it("renderiza os blocos do sumário como uma página", () => {
    const html = renderToStaticMarkup(
      <MeetingSummary
        blocks={[
          { type: "heading", text: "Decisões da reunião" },
          { type: "subheading", text: "Escala de janeiro" },
          { type: "paragraph", text: "Ficou combinada a nova escala." },
          { type: "quote", text: "Manter os ensaios às quintas." },
          { type: "list", text: "Confirmar equipa\nAvisar membros" },
        ]}
      />,
    );

    expect(html).toContain("Sumário da reunião");
    expect(html).toContain("<h3");
    expect(html).toContain("Decisões da reunião");
    expect(html).toContain("<h4");
    expect(html).toContain("Escala de janeiro");
    expect(html).toContain("Ficou combinada a nova escala.");
    expect(html).toContain("<blockquote");
    expect(html).toContain("Manter os ensaios às quintas.");
    expect(html).toContain("Confirmar equipa");
    expect(html).toContain("Avisar membros");
  });

  it("não renderiza sem blocos", () => {
    expect(renderToStaticMarkup(<MeetingSummary blocks={[]} />)).toBe("");
  });
});
