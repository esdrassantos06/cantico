import { describe, expect, it } from "vitest";
import {
  isPastEvent,
  isPastEventDate,
  orderAgendaEvents,
  shouldShowUpcomingSection,
} from "./agenda";

describe("agenda helpers", () => {
  it("identifica eventos de dias que já passaram", () => {
    expect(isPastEventDate("2026-12-27", "2026-12-28")).toBe(true);
    expect(isPastEventDate("2026-12-28", "2026-12-28")).toBe(false);
    expect(isPastEventDate("2026-12-29", "2026-12-28")).toBe(false);
  });

  it("não considera rascunho como evento passado", () => {
    expect(
      isPastEvent(
        { eventDate: "2026-12-20", status: "draft" },
        "2026-12-28",
      ),
    ).toBe(false);
    expect(
      isPastEvent(
        { eventDate: "2026-12-20", status: "finalized" },
        "2026-12-28",
      ),
    ).toBe(true);
  });

  it("coloca os próximos eventos primeiro e os passados depois", () => {
    const events = [
      { id: "passado-1", eventDate: "2026-12-06" },
      { id: "passado-2", eventDate: "2026-12-20" },
      { id: "hoje", eventDate: "2026-12-28" },
      { id: "futuro", eventDate: "2026-12-31" },
    ];
    expect(
      orderAgendaEvents(events, "2026-12-28").map((item) => item.id),
    ).toEqual(["hoje", "futuro", "passado-2", "passado-1"]);
  });

  it("mostra próximas escalas quando o mês já passou ou não tem eventos futuros", () => {
    const eventosDoMes = [
      { eventDate: "2026-12-06" },
      { eventDate: "2026-12-20" },
    ];
    expect(
      shouldShowUpcomingSection(
        "2026-11",
        "2026-12",
        [{ eventDate: "2026-11-29" }],
        "2026-12-28",
      ),
    ).toBe(true);
    expect(
      shouldShowUpcomingSection(
        "2026-12",
        "2026-12",
        eventosDoMes,
        "2026-12-28",
      ),
    ).toBe(true);
    expect(
      shouldShowUpcomingSection(
        "2026-12",
        "2026-12",
        [...eventosDoMes, { eventDate: "2026-12-30" }],
        "2026-12-28",
      ),
    ).toBe(false);
    expect(
      shouldShowUpcomingSection("2027-01", "2026-12", [], "2026-12-28"),
    ).toBe(false);
  });
});
