import { describe, expect, it } from "vitest";
import { filterVisibleGivingOptions } from "./settings";

describe("filterVisibleGivingOptions", () => {
  it("mostra apenas opções com método e dados preenchidos", () => {
    expect(
      filterVisibleGivingOptions([
        { method: "MB Way", details: "912 345 678" },
        { method: "IBAN", details: "   " },
        { method: " ", details: "PT50 0000" },
        { method: "PIX", details: "chave-pix" },
      ]),
    ).toEqual([
      { method: "MB Way", details: "912 345 678" },
      { method: "PIX", details: "chave-pix" },
    ]);
  });

  it("devolve lista vazia quando não há opções completas", () => {
    expect(
      filterVisibleGivingOptions([
        { method: "PIX", details: "" },
        { method: "", details: "IBAN" },
      ]),
    ).toEqual([]);
  });
});
