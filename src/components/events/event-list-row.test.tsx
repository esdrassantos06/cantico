import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EventListRow } from "./event-list-row";
import type { AgendaItem } from "@/lib/events/queries";

function item(overrides: Partial<AgendaItem> = {}): AgendaItem {
  return {
    id: "evento-1",
    name: "Culto",
    eventDate: "2026-12-28",
    startTime: null,
    status: "finalized",
    responsibleId: null,
    responsibleName: null,
    assignment: null,
    isMinister: null,
    ...overrides,
  };
}

describe("EventListRow", () => {
  it("leva eventos passados para o histórico", () => {
    const html = renderToStaticMarkup(
      <EventListRow
        item={item({ id: "passado-1", eventDate: "2026-12-20" })}
        todayKey="2026-12-28"
        isAdmin={false}
      />,
    );

    expect(html).toContain('href="/historico/passado-1"');
    expect(html).toContain("Passado");
  });

  it("mantém rascunho com data passada na rota de eventos", () => {
    const html = renderToStaticMarkup(
      <EventListRow
        item={item({
          id: "rascunho-1",
          eventDate: "2026-12-20",
          status: "draft",
        })}
        todayKey="2026-12-28"
        isAdmin
      />,
    );

    expect(html).toContain('href="/eventos/rascunho-1"');
    expect(html).toContain("Rascunho");
    expect(html).not.toContain("Passado");
  });

  it("mantém eventos de hoje e futuros na rota de eventos", () => {
    const html = renderToStaticMarkup(
      <EventListRow
        item={item({ id: "futuro-1", eventDate: "2026-12-31" })}
        todayKey="2026-12-28"
        isAdmin={false}
      />,
    );

    expect(html).toContain('href="/eventos/futuro-1"');
    expect(html).toContain("Publicado");
    expect(html).not.toContain("Passado");
  });
});
