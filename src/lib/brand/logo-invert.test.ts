import { describe, expect, it } from "vitest";
import {
  isLogoInvertTheme,
  logoInvertClass,
  parseLogoInvertTheme,
  shouldInvertLogo,
} from "./logo-invert";

describe("inversão de cores da logo por tema", () => {
  it("normaliza valores desconhecidos para nunca inverter", () => {
    expect(parseLogoInvertTheme(undefined)).toBe("none");
    expect(parseLogoInvertTheme("auto")).toBe("none");
    expect(parseLogoInvertTheme("dark")).toBe("dark");
    expect(isLogoInvertTheme("both")).toBe(true);
    expect(isLogoInvertTheme("light")).toBe(true);
  });

  it("aplica a inversão apenas nos temas escolhidos", () => {
    expect(shouldInvertLogo("none", "light")).toBe(false);
    expect(shouldInvertLogo("none", "dark")).toBe(false);
    expect(shouldInvertLogo("dark", "light")).toBe(false);
    expect(shouldInvertLogo("dark", "dark")).toBe(true);
    expect(shouldInvertLogo("light", "light")).toBe(true);
    expect(shouldInvertLogo("light", "dark")).toBe(false);
    expect(shouldInvertLogo("both", "light")).toBe(true);
    expect(shouldInvertLogo("both", "dark")).toBe(true);
  });

  it("devolve as classes CSS correspondentes", () => {
    expect(logoInvertClass("none")).toBeUndefined();
    expect(logoInvertClass("dark")).toBe("dark:invert");
    expect(logoInvertClass("light")).toBe("invert dark:invert-0");
    expect(logoInvertClass("both")).toBe("invert");
  });
});
