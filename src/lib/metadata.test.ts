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
      locale: "pt_BR",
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
