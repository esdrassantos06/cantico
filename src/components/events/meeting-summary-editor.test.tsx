import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MeetingSummaryEditor } from "./meeting-summary-editor";

describe("MeetingSummaryEditor", () => {
  it("mostra os blocos e os tipos disponíveis", () => {
    const html = renderToStaticMarkup(
      <MeetingSummaryEditor
        id="meetingSummary"
        value={[
          { type: "heading", text: "Decisões" },
          { type: "paragraph", text: "Resumo da reunião." },
        ]}
        onChange={() => undefined}
      />,
    );

    expect(html).toContain("Sumário da reunião (opcional)");
    expect(html).toContain("Decisões");
    expect(html).toContain("Resumo da reunião.");
    expect(html).toContain("Adicionar bloco");
    expect(html).toContain("Título");
    expect(html).toContain("Parágrafo");
    expect(html).toContain("Citação");
    expect(html).toContain("Lista");
    expect(html).toContain("todos os membros recebem");
  });

  it("mostra o estado vazio e o erro", () => {
    const html = renderToStaticMarkup(
      <MeetingSummaryEditor
        id="meetingSummary"
        value={[]}
        onChange={() => undefined}
        error="O sumário aceita no máximo 40 blocos."
      />,
    );

    expect(html).toContain("Ainda sem conteúdo");
    expect(html).toContain('role="alert"');
    expect(html).toContain("O sumário aceita no máximo 40 blocos.");
  });
});
