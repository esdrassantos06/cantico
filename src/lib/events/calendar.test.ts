import { describe, expect, it } from "vitest";
import {
  formatMonthLabel,
  getMonthGrid,
  groupEventsByMonth,
  isValidMonth,
  shiftMonth,
} from "./calendar";

describe("isValidMonth", () => {
  it("aceita meses no formato YYYY-MM", () => {
    expect(isValidMonth("2026-01")).toBe(true);
    expect(isValidMonth("2026-12")).toBe(true);
  });

  it("rejeita formatos e meses inválidos", () => {
    expect(isValidMonth("2026-00")).toBe(false);
    expect(isValidMonth("2026-13")).toBe(false);
    expect(isValidMonth("2026-1")).toBe(false);
    expect(isValidMonth("agenda")).toBe(false);
  });
});

describe("shiftMonth", () => {
  it("navega entre anos", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
  });

  it("mantém o mês no intervalo correto", () => {
    expect(shiftMonth("2026-03", -1)).toBe("2026-02");
    expect(shiftMonth("2026-03", 1)).toBe("2026-04");
  });
});

describe("getMonthGrid", () => {
  it("começa a semana na segunda-feira", () => {
    const grid = getMonthGrid("2026-02");
    expect(grid.slice(0, 6)).toEqual([null, null, null, null, null, null]);
    expect(grid[6]).toBe(1);
  });

  it("respeita anos bissextos", () => {
    const grid = getMonthGrid("2024-02");
    expect(grid.filter((day) => day !== null)).toHaveLength(29);
    expect(grid.filter((day) => day !== null).at(-1)).toBe(29);
  });

  it("inclui todos os dias do mês", () => {
    const grid = getMonthGrid("2026-03");
    expect(grid.filter((day) => day !== null)).toHaveLength(31);
    expect(grid.at(-1)).toBe(31);
  });
});

describe("formatMonthLabel", () => {
  it("formata o mês por extenso em português", () => {
    expect(formatMonthLabel("2026-12")).toBe("dezembro de 2026");
    expect(formatMonthLabel("2026-01")).toBe("janeiro de 2026");
  });
});

describe("groupEventsByMonth", () => {
  it("agrupa eventos por mês preservando a ordem recebida", () => {
    const events = [
      { id: "c", eventDate: "2026-12-20" },
      { id: "b", eventDate: "2026-12-06" },
      { id: "a", eventDate: "2026-11-29" },
    ];
    const groups = groupEventsByMonth(events);
    expect(groups).toEqual([
      {
        month: "2026-12",
        label: "dezembro de 2026",
        events: [
          { id: "c", eventDate: "2026-12-20" },
          { id: "b", eventDate: "2026-12-06" },
        ],
      },
      {
        month: "2026-11",
        label: "novembro de 2026",
        events: [{ id: "a", eventDate: "2026-11-29" }],
      },
    ]);
  });
});
