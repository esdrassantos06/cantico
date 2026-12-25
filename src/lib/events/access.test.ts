import { describe, expect, it } from "vitest";
import { canViewEventStatus } from "./access";

describe("event visibility", () => {
  it("mostra eventos publicados a qualquer utilizador", () => {
    expect(canViewEventStatus("finalized", "user")).toBe(true);
    expect(canViewEventStatus("finalized", "admin")).toBe(true);
  });

  it("esconde rascunhos apenas de utilizadores comuns", () => {
    expect(canViewEventStatus("draft", "user")).toBe(false);
    expect(canViewEventStatus("draft", "admin")).toBe(true);
  });
});
