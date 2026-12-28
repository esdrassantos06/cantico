import { describe, expect, it } from "vitest";
import {
  applyThemeSelectionInBrowser,
  DEFAULT_THEME_SELECTION,
  EARLY_THEME_SELECTION_SCRIPT,
  parseUserThemeSelection,
  THEME_SCHEMES,
} from "./themes";

describe("themes", () => {
  it("inclui vários esquemas completos para claro e escuro", () => {
    expect(THEME_SCHEMES.length).toBeGreaterThanOrEqual(7);
    expect(THEME_SCHEMES.find((scheme) => scheme.id === "oled")).toMatchObject({
      label: "OLED / Off-white",
      preview: { dark: { background: "#000000" } },
    });
    for (const scheme of THEME_SCHEMES) {
      for (const mode of ["light", "dark"] as const) {
        const preview = scheme.preview[mode];
        expect(preview.background).toMatch(/^#[0-9a-f]{6}$/i);
        expect(preview.card).toMatch(/^#[0-9a-f]{6}$/i);
        expect(preview.primary).toMatch(/^#[0-9a-f]{6}$/i);
        expect(preview.accent).toMatch(/^#[0-9a-f]{6}$/i);
        expect(preview.foreground).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it("faz parse da seleção por esquema em modo claro e escuro", () => {
    expect(
      parseUserThemeSelection(
        JSON.stringify({ light: "blue", dark: "violet" }),
      ),
    ).toEqual({ light: "blue", dark: "violet" });
    expect(parseUserThemeSelection(null)).toEqual(DEFAULT_THEME_SELECTION);
    expect(parseUserThemeSelection("inválido")).toEqual(
      DEFAULT_THEME_SELECTION,
    );
  });

  it("migra as cores antigas para o esquema mais próximo", () => {
    expect(
      parseUserThemeSelection(
        JSON.stringify({ light: "#1d4ed8", dark: "#f472b6" }),
      ),
    ).toEqual({ light: "blue", dark: "rose" });
    expect(
      parseUserThemeSelection(
        JSON.stringify({ light: "#0f766e", dark: "#2dd4bf" }),
      ),
    ).toEqual({ light: "teal", dark: "teal" });
  });

  it("gera o script precoce com os atributos dos dois modos", () => {
    expect(EARLY_THEME_SELECTION_SCRIPT).toContain("data-theme-light");
    expect(EARLY_THEME_SELECTION_SCRIPT).toContain("data-theme-dark");
    expect(EARLY_THEME_SELECTION_SCRIPT).toContain("teal");
  });
});


describe("themes edge cases", () => {
  it("lida com valores nulos, arrays e tipos inválidos", () => {
    expect(parseUserThemeSelection("null")).toEqual(DEFAULT_THEME_SELECTION);
    expect(parseUserThemeSelection("[]")).toEqual(DEFAULT_THEME_SELECTION);
    expect(
      parseUserThemeSelection(
        JSON.stringify({ light: 42, dark: "desconhecido" }),
      ),
    ).toEqual(DEFAULT_THEME_SELECTION);
    expect(
      parseUserThemeSelection(
        JSON.stringify({ light: "blue", dark: "#000000" }),
      ).light,
    ).toBe("blue");
  });

  it("aplica os atributos de tema no elemento html", () => {
    const previous = globalThis.document;
    const dataset: Record<string, string> = {};
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: { documentElement: { dataset } },
    });
    try {
      applyThemeSelectionInBrowser({ light: "blue", dark: "rose" });
      expect(dataset).toEqual({ themeLight: "blue", themeDark: "rose" });
    } finally {
      Object.defineProperty(globalThis, "document", {
        configurable: true,
        value: previous,
      });
    }
  });
});
