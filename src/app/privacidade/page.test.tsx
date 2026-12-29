import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({
  parseServerEnv: () => ({
    NOTIFICATION_RETENTION_DAYS: 90,
    AUDIT_RETENTION_DAYS: 365,
    PRIVACY_CONTACT_EMAIL: "privacidade@example.test",
  }),
  parsePublicEnv: () => ({ NEXT_PUBLIC_APP_NAME: "Cântico" }),
}));
vi.mock("@/lib/metadata", () => ({
  buildPageMetadata: () => ({}),
}));

import PrivacyPage from "./page";

describe("página de privacidade", () => {
  it("descreve os dados atuais, retenção e contacto", () => {
    const html = renderToStaticMarkup(<PrivacyPage />);

    expect(html).toContain("Presença online");
    expect(html).toContain("Avatar de músico");
    expect(html).toContain("avatar, descrição, tags");
    expect(html).toContain("Sugestões de louvores");
    expect(html).toContain("primeiros passos ignorados");
    expect(html).toContain("Armazenamento de imagens S3-compatible");
    expect(html).toContain("90");
    expect(html).toContain("365");
    expect(html).toContain("privacidade@example.test");
  });
});
