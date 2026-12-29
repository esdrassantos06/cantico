import { describe, expect, it } from "vitest";
import {
  buildCalendarDays,
  formatIsoToBrDate,
  isValidDateParts,
  localTodayIso,
  maskDateInput,
  maskTimeInput,
  normalizeHex,
  pad2,
  parseIsoOrBrDate,
  parseIsoParts,
  parseTimeValue,
  toIsoDate,
} from "./form-controls";

describe("helpers dos campos de data, hora e cor", () => {
  it("formata e valida datas e horas", () => {
    expect(pad2(7)).toBe("07");
    expect(isValidDateParts(31, 12, 2026)).toBe(true);
    expect(isValidDateParts(30, 2, 2026)).toBe(false);
    expect(toIsoDate(31, 12, 2026)).toBe("2026-12-31");
    expect(parseIsoParts("2026-12-31")).toEqual({
      year: 2026,
      monthIndex: 11,
      day: 31,
    });
    expect(parseIsoParts("2026-02-30")).toBeNull();
    expect(parseIsoOrBrDate("31/12/2026")).toBe("2026-12-31");
    expect(parseIsoOrBrDate("2026-12-31")).toBe("2026-12-31");
    expect(parseIsoOrBrDate("inválida")).toBe("");
    expect(formatIsoToBrDate("2026-12-31")).toBe("31/12/2026");
    expect(maskDateInput("31122026")).toBe("31/12/2026");
    expect(localTodayIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(parseTimeValue("9:05")).toBe("09:05");
    expect(parseTimeValue("24:00")).toBe("");
    expect(maskTimeInput("0930")).toBe("09:30");
    expect(normalizeHex("#0F766E")).toBe("#0f766e");
    expect(normalizeHex("invalida")).toBeNull();
  });

  it("constrói a grelha do calendário com seis semanas", () => {
    const days = buildCalendarDays(2026, 11);
    expect(days).toHaveLength(42);
    expect(days.some((day) => day.iso === "2026-12-31")).toBe(true);
    expect(days.some((day) => day.inMonth)).toBe(true);
  });
});
