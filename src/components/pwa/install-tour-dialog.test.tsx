import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InstallTourDialog } from "./install-tour-dialog";

describe("InstallTourDialog", () => {
  it("abre como diálogo modal no primeiro passo com ação principal e fecho", () => {
    const html = renderToStaticMarkup(
      <InstallTourDialog
        context={{ platform: "ios", browser: "safari", standalone: false }}
        onCloseAction={() => undefined}
      />,
    );

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain("Toque em Partilhar");
    expect(html).toContain("Passo 1 de 4");
    expect(html).toContain("Continuar");
    expect(html).toContain('aria-label="Fechar tutorial"');
  });

  it("oferece copiar o endereço quando o iPhone está noutro navegador", () => {
    const html = renderToStaticMarkup(
      <InstallTourDialog
        context={{ platform: "ios", browser: "other", standalone: false }}
        onCloseAction={() => undefined}
      />,
    );

    expect(html).toContain("Abra o Cântico no Safari");
    expect(html).toContain("Copiar endereço");
  });

  it("oferece copiar o endereço quando o Android está noutro navegador", () => {
    const html = renderToStaticMarkup(
      <InstallTourDialog
        context={{ platform: "android", browser: "other", standalone: false }}
        onCloseAction={() => undefined}
      />,
    );

    expect(html).toContain("Abra o Cântico no Chrome");
    expect(html).toContain("Copiar endereço");
  });
});
