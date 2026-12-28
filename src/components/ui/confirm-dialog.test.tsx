import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ConfirmDialog } from "./confirm-dialog";

describe("ConfirmDialog", () => {
  it("renderiza um dialog modal acessível com título, descrição e ações", () => {
    const html = renderToStaticMarkup(
      <ConfirmDialog
        open
        onOpenChange={() => undefined}
        onConfirm={() => undefined}
        title="Apagar membro?"
        description="Esta ação não pode ser anulada."
        confirmLabel="Apagar membro"
        pendingLabel="Apagando..."
        pending
      />,
    );

    expect(html).toContain("<dialog");
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain("Apagar membro?");
    expect(html).toContain("Esta ação não pode ser anulada.");
    expect(html).toContain("Cancelar");
    expect(html).toContain("Apagando...");
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-label="Fechar"');
  });
});
