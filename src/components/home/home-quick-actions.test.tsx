import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HomeQuickActions } from "./home-quick-actions";

describe("HomeQuickActions", () => {
  it("mostra apenas ações dos módulos ativos", () => {
    const html = renderToStaticMarkup(
      <HomeQuickActions
        modules={["repertoire", "events"]}
        canManage={false}
      />,
    );

    expect(html).toContain("Repertório");
    expect(html).toContain("Eventos");
    expect(html).not.toContain("Novo evento");
    expect(html).not.toContain("Agenda");
  });

  it("inclui criação de evento para quem gere", () => {
    const html = renderToStaticMarkup(
      <HomeQuickActions modules={["events"]} canManage />,
    );

    expect(html).toContain("Novo evento");
  });
});
