import { describe, expect, it, vi } from "vitest";
import { syncBrandMetadataInDocument } from "./metadata";

describe("syncBrandMetadataInDocument", () => {
  it("substitui Cântico pelo nome da organização no título e metadados", () => {
    const metas = new Map<
      string,
      { setAttribute: ReturnType<typeof vi.fn>; value: string }
    >();
    const createMeta = (selector: string, content: string) => {
      const element = {
        value: content,
        getAttribute: () => element.value,
        setAttribute: vi.fn((_attr: string, value: string) => {
          element.value = value;
        }),
      };
      metas.set(selector, element);
      return element;
    };
    createMeta('meta[name="application-name"]', "Cântico");
    createMeta('meta[name="apple-mobile-web-app-title"]', "Cântico");
    createMeta('meta[property="og:site_name"]', "Cântico");
    createMeta('meta[property="og:title"]', "Início · Cântico");
    createMeta('meta[name="twitter:title"]', "Início · Cântico");

    const doc = {
      title: "Início · Cântico",
      querySelector: (selector: string) => metas.get(selector) ?? null,
    } as unknown as Document;

    syncBrandMetadataInDocument(doc, "Igreja A");

    expect(doc.title).toBe("Início · Igreja A");
    expect(metas.get('meta[name="application-name"]')?.value).toBe("Igreja A");
    expect(metas.get('meta[property="og:site_name"]')?.value).toBe("Igreja A");
    expect(metas.get('meta[property="og:title"]')?.value).toBe(
      "Início · Igreja A",
    );
    expect(metas.get('meta[name="twitter:title"]')?.value).toBe(
      "Início · Igreja A",
    );
  });

  it("usa o nome predefinido quando a organização não tem nome", () => {
    const doc = {
      title: "Cântico · Repertório e Escalas",
      querySelector: () => null,
    } as unknown as Document;
    syncBrandMetadataInDocument(doc, null);
    expect(doc.title).toBe("Cântico · Repertório e Escalas");
  });
});
