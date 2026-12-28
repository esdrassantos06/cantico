import { describe, expect, it } from "vitest";
import { isSetlistApprover, setlistMutationMessage } from "./setlist-approval";

describe("setlist approval", () => {
  it("identifica quem pode aprovar alterações ao setlist", () => {
    expect(isSetlistApprover("master")).toBe(true);
    expect(isSetlistApprover("admin")).toBe(true);
    expect(isSetlistApprover("leader")).toBe(true);
    expect(isSetlistApprover("minister")).toBe(false);
    expect(isSetlistApprover("member")).toBe(false);
  });

  it("devolve a mensagem direta ou de aprovação pendente", () => {
    expect(setlistMutationMessage(false, "Música adicionada.")).toBe(
      "Música adicionada.",
    );
    expect(setlistMutationMessage(true, "Música adicionada.")).toContain(
      "aprovação",
    );
    expect(
      setlistMutationMessage(true, "x", "Remoção enviada para aprovação."),
    ).toBe("Remoção enviada para aprovação.");
  });
});
