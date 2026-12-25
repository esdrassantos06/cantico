import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HistoryList } from "./history-list";
import type { EventDetail } from "@/lib/events/types";

function event(id: string, name: string, eventDate: string): EventDetail {
  return {
    id,
    name,
    eventDate,
    startTime: null,
    status: "finalized",
    responsibleId: null,
    responsibleName: null,
    ministers: [],
    songs: [],
  };
}

describe("HistoryList", () => {
  it("separa os eventos em secções por mês", () => {
    const html = renderToStaticMarkup(
      <HistoryList
        events={[
          event("1", "Culto de Dezembro", "2026-12-20"),
          event("2", "Ensaio de Dezembro", "2026-12-06"),
          event("3", "Culto de Novembro", "2026-11-29"),
        ]}
      />,
    );

    expect(html).toContain("dezembro de 2026");
    expect(html).toContain("novembro de 2026");
    expect(html.indexOf("dezembro de 2026")).toBeLessThan(
      html.indexOf("novembro de 2026"),
    );
    expect(html).toContain("2 eventos");
    expect(html).toContain("1 evento");
  });
});
