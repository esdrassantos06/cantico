import { describe, expect, it } from "vitest";
import { buildPageMetadata, SITE_DESCRIPTION } from "./metadata";

describe("buildPageMetadata", () => {
  it("compõe título, descrição e Open Graph da página", () => {
    const metadata = buildPageMetadata(
      "Repertório",
      "Consulte o Repertório Oficial e as Músicas Externas.",
    );

    expect(metadata.title).toBe("Repertório");
    expect(metadata.description).toBe(
      "Consulte o Repertório Oficial e as Músicas Externas.",
    );
    expect(metadata.openGraph).toMatchObject({
      title: "Repertório · Cântico",
      description: "Consulte o Repertório Oficial e as Músicas Externas.",
      siteName: "Cântico",
      locale: "pt_PT",
      type: "website",
    });
    expect(metadata.twitter).toMatchObject({
      card: "summary",
      title: "Repertório · Cântico",
      description: "Consulte o Repertório Oficial e as Músicas Externas.",
    });
  });

  it("usa a descrição do site como fallback", () => {
    const metadata = buildPageMetadata("Início");

    expect(metadata.description).toBe(SITE_DESCRIPTION);
    expect(metadata.openGraph).toMatchObject({
      description: SITE_DESCRIPTION,
    });
  });
});


describe("buildPageMetadata com marca da organização", () => {
  it("usa título absoluto e ícones da organização", () => {
    const metadata = buildPageMetadata("Evento", "Descrição", {
      brandName: "Igreja A",
      brandLogoUrl: "/api/media/logo.png",
      faviconUrl: "/api/media/favicon.png",
    });

    expect(metadata.title).toEqual({ absolute: "Evento · Igreja A" });
    expect(metadata.icons).toEqual({
      icon: [{ url: "/api/media/favicon.png" }],
      apple: [{ url: "/api/media/favicon.png" }],
    });
    expect(metadata.openGraph).toMatchObject({
      title: "Evento · Igreja A",
      siteName: "Igreja A",
    });
  });
});
