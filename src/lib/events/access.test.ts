import { describe, expect, it } from "vitest";
import { canViewEventStatus } from "./access";

describe("event visibility", () => {
  it("mostra eventos publicados a qualquer membro", () => {
    expect(canViewEventStatus("finalized", "member")).toBe(true);
    expect(canViewEventStatus("finalized", "admin")).toBe(true);
  });

  it("esconde rascunhos a membros e ministros", () => {
    expect(canViewEventStatus("draft", "member")).toBe(false);
    expect(canViewEventStatus("draft", "minister")).toBe(false);
    expect(canViewEventStatus("draft", "leader")).toBe(true);
    expect(canViewEventStatus("draft", "admin")).toBe(true);
  });
});
