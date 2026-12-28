import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  getCurrentUser: mocks.getCurrentUser,
}));

import { buildOrganizationPageMetadata } from "./organization-metadata";

describe("metadata das páginas autenticadas", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("usa o nome da organização no título, Open Graph e ícones", async () => {
    mocks.getCurrentUser.mockResolvedValue({
      brandName: "Igreja Central",
      brandLogoSmallUrl: "/api/media/logo-small.png",
      brandLogoLargeUrl: "/api/media/logo-large.png",
      brandFaviconUrl: "/api/media/favicon.png",
    });

    const metadata = await buildOrganizationPageMetadata(
      "Configurações",
      "Definições da organização.",
    );

    expect(metadata.title).toEqual({
      absolute: "Configurações · Igreja Central",
    });
    expect(metadata.openGraph).toMatchObject({
      title: "Configurações · Igreja Central",
      siteName: "Igreja Central",
    });
    expect(metadata.icons).toEqual({
      icon: [{ url: "/api/media/favicon.png" }],
      apple: [{ url: "/api/media/favicon.png" }],
    });
    expect(metadata.openGraph).toMatchObject({
      images: [{ url: "/api/media/logo-large.png", alt: "Igreja Central" }],
    });
  });

  it("mantém o título simples quando não há sessão", async () => {
    mocks.getCurrentUser.mockResolvedValue(null);

    const metadata = await buildOrganizationPageMetadata("Configurações");

    expect(metadata.title).toBe("Configurações");
  });
});
