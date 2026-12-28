import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_FAVICON_LINKS,
  faviconLinksFor,
  syncFaviconInDocument,
} from "./favicon";

describe("favicon", () => {
  it("usa os ícones predefinidos quando não há favicon personalizado", () => {
    expect(faviconLinksFor(null)).toEqual(DEFAULT_FAVICON_LINKS);
    expect(faviconLinksFor("   ")).toEqual(DEFAULT_FAVICON_LINKS);
  });

  it("usa o favicon da organização como icon e apple-touch-icon", () => {
    expect(faviconLinksFor("/api/media/favicon.png")).toEqual([
      { rel: "icon", href: "/api/media/favicon.png" },
      { rel: "apple-touch-icon", href: "/api/media/favicon.png" },
    ]);
  });

  it("atualiza os ícones existentes sem os remover", () => {
    const icon = {
      rel: "icon",
      href: "/icon.svg",
      type: "image/svg+xml",
      sizes: "any",
      removeAttribute: vi.fn(),
    };
    const apple = {
      rel: "apple-touch-icon",
      href: "/icons/apple-touch-icon.png",
      type: "image/png",
      sizes: "180x180",
      removeAttribute: vi.fn(),
    };
    const doc = {
      querySelectorAll: vi.fn(() => [icon, apple]),
      createElement: vi.fn(),
      head: { appendChild: vi.fn() },
    } as unknown as Document;

    syncFaviconInDocument(doc, "/api/media/favicon.png");
    expect(icon).toMatchObject({
      rel: "icon",
      href: "/api/media/favicon.png",
    });
    expect(icon.removeAttribute).toHaveBeenCalledWith("type");
    expect(icon.removeAttribute).toHaveBeenCalledWith("sizes");
    expect(apple.rel).toBe("apple-touch-icon");

    syncFaviconInDocument(doc, null);
    expect(icon.href).toBe("/icon.svg");
    expect(icon.type).toBe("image/svg+xml");
  });
});
