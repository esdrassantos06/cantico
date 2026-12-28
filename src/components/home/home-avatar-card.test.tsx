import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AVATAR_DEFAULTS } from "@/lib/avatar/config";
import { HomeAvatarCard } from "./home-avatar-card";

describe("HomeAvatarCard", () => {
  it("mostra o avatar, o nome e a descrição curta", () => {
    const html = renderToStaticMarkup(
      <HomeAvatarCard
        name="Ana Silva"
        bio="Guitarrista e vocalista."
        avatarConfig={AVATAR_DEFAULTS}
      />,
    );

    expect(html).toContain("Avatar de Ana Silva");
    expect(html).toContain("Ana Silva");
    expect(html).toContain("Guitarrista e vocalista.");
    expect(html).toContain('href="/perfil/avatar"');
    expect(html).not.toContain("Curto ·");
  });

  it("usa um fallback quando não existe descrição", () => {
    const html = renderToStaticMarkup(
      <HomeAvatarCard
        name="Ana Silva"
        bio={null}
        avatarConfig={AVATAR_DEFAULTS}
      />,
    );

    expect(html).toContain("Sem descrição.");
  });
});
