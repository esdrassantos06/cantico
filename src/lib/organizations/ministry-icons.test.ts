import { describe, expect, it } from "vitest";
import {
  defaultMinistryIconForType,
  isMinistryIconKey,
  parseMinistryIconKey,
} from "./ministry-icons";

describe("ícones de ministério", () => {
  it("sugere um ícone predefinido para cada tipo de ministério", () => {
    expect(defaultMinistryIconForType("worship")).toBe("music");
    expect(defaultMinistryIconForType("diaconate")).toBe("heart");
    expect(defaultMinistryIconForType("kids")).toBe("kids");
    expect(defaultMinistryIconForType("other")).toBe("users");
    expect(defaultMinistryIconForType("none")).toBe("users");
  });

  it("valida e normaliza a chave do ícone", () => {
    expect(isMinistryIconKey("handheart")).toBe(true);
    expect(isMinistryIconKey("inexistente")).toBe(false);
    expect(parseMinistryIconKey("church")).toBe("church");
    expect(parseMinistryIconKey(null)).toBe("users");
  });
});
