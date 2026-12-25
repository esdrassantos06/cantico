import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import NotFound from "@/app/not-found";
import RouteError from "@/app/error";

describe("estados de erro e 404", () => {
  it("mostra a página 404 com recuperação para o início e repertório", () => {
    const html = renderToStaticMarkup(<NotFound />);

    expect(html).toContain("404");
    expect(html).toContain("Página não encontrada");
    expect(html).toContain('href="/"');
    expect(html).toContain("Voltar ao início");
    expect(html).toContain('href="/repertorio"');
    expect(html).toContain("Abrir repertório");
  });

  it("mostra o erro de rota com tentativa novamente e referência quando existe", () => {
    const html = renderToStaticMarkup(
      <RouteError
        error={Object.assign(new Error("falhou"), { digest: "abc123" })}
        reset={vi.fn()}
      />,
    );

    expect(html).toContain("Não foi possível carregar esta página");
    expect(html).toContain("Tentar novamente");
    expect(html).toContain("abc123");
    expect(html).toContain('href="/"');
  });

  it("mostra o erro de rota sem referência quando o digest não existe", () => {
    const html = renderToStaticMarkup(
      <RouteError error={new Error("falhou")} reset={vi.fn()} />,
    );

    expect(html).toContain("Não foi possível carregar esta página");
    expect(html).not.toContain("Referência");
  });
});
