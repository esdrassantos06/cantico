import { afterEach, describe, expect, it, vi } from "vitest";
import {
  LAST_TAB_STORAGE_KEY,
  activeTabHref,
  clearLastTab,
  readLastTab,
  resolveLaunchHref,
  saveLastTab,
} from "./last-tab";

function stubStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  const localStorage = {
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      store.delete(key);
    }),
  };
  vi.stubGlobal("window", {
    localStorage,
    matchMedia: vi.fn(() => ({ matches: false })),
    navigator: {},
  });
  return localStorage;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("activeTabHref", () => {
  it("identifica a aba principal pela rota, incluindo subrotas", () => {
    expect(activeTabHref("/")).toBe("/");
    expect(activeTabHref("/repertorio")).toBe("/repertorio");
    expect(activeTabHref("/repertorio/importar")).toBe("/repertorio");
    expect(activeTabHref("/eventos/abc/editar")).toBe("/eventos");
    expect(activeTabHref("/historico/123")).toBe("/historico");
  });

  it("devolve null fora das abas principais", () => {
    expect(activeTabHref("/perfil")).toBeNull();
    expect(activeTabHref("/notificacoes")).toBeNull();
    expect(activeTabHref("/admin/membros")).toBeNull();
  });
});

describe("resolveLaunchHref", () => {
  it("restaura a última aba apenas quando a app abre no início", () => {
    expect(resolveLaunchHref("/", "/repertorio")).toBe("/repertorio");
    expect(resolveLaunchHref("/", "/")).toBeNull();
    expect(resolveLaunchHref("/", null)).toBeNull();
    expect(resolveLaunchHref("/eventos", "/repertorio")).toBeNull();
  });
});

describe("armazenamento da última aba", () => {
  it("guarda, lê e limpa a aba", () => {
    const localStorage = stubStorage();

    saveLastTab("/agenda");
    expect(localStorage.setItem).toHaveBeenCalledWith(
      LAST_TAB_STORAGE_KEY,
      "/agenda",
    );
    expect(readLastTab()).toBe("/agenda");

    clearLastTab();
    expect(readLastTab()).toBeNull();
  });

  it("ignora valores inválidos e falhas de armazenamento", () => {
    stubStorage({ [LAST_TAB_STORAGE_KEY]: "https://exemplo.com" });
    expect(readLastTab()).toBeNull();

    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => {
          throw new Error("indisponível");
        },
        setItem: () => {
          throw new Error("indisponível");
        },
        removeItem: () => {
          throw new Error("indisponível");
        },
      },
    });
    expect(readLastTab()).toBeNull();
    expect(() => saveLastTab("/eventos")).not.toThrow();
    expect(() => clearLastTab()).not.toThrow();
  });
});
