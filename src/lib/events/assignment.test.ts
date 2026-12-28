import { describe, expect, it } from "vitest";
import { formatAssignment, parseAssignment } from "./assignment";

describe("assignment", () => {
  it("interpreta combinações de tags e texto personalizado", () => {
    expect(parseAssignment("Violão e vocal")).toEqual({
      tags: ["Violão", "Vocal"],
      other: "",
    });
    expect(parseAssignment("Bateria, violão e flauta")).toEqual({
      tags: ["Bateria", "Violão"],
      other: "flauta",
    });
    expect(parseAssignment("Saxofone")).toEqual({
      tags: [],
      other: "Saxofone",
    });
    expect(parseAssignment("")).toEqual({ tags: [], other: "" });
  });

  it("formata uma ou várias opções", () => {
    expect(formatAssignment([], "")).toBe("");
    expect(formatAssignment(["Violão"], "")).toBe("Violão");
    expect(formatAssignment(["Violão", "Vocal"], "")).toBe("Violão e Vocal");
    expect(formatAssignment(["Bateria", "Violão", "Vocal"], "")).toBe(
      "Bateria, Violão e Vocal",
    );
    expect(formatAssignment(["Violão"], "flauta")).toBe("Violão e flauta");
  });
});
