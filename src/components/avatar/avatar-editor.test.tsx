import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AVATAR_DEFAULTS } from "@/lib/avatar/config";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/app/perfil/avatar-actions", () => ({
  updateAvatarAction: vi.fn(),
}));

import { AvatarEditor, previewConfigForOption } from "./avatar-editor";

describe("AvatarEditor", () => {
  it("abre no passo da cabeça com pré-visualização e todos os passos visíveis", () => {
    const html = renderToStaticMarkup(
      <AvatarEditor
        initialConfig={AVATAR_DEFAULTS}
        name="Ana Silva"
        userId="user-1"
      />,
    );

    expect(html).toContain("Editar avatar");
    expect(html).toContain("<ol");
    expect(html).not.toContain("Passo 1 de 7");
    expect(html).not.toContain("1 / 7");
    expect(html).toContain("Cabeça");
    expect(html).toContain("Pré-visualização do avatar de Ana Silva");
    expect(html).toContain("Guardado");
    for (const title of [
      "Cabelo",
      "Rosto",
      "Chapéu",
      "Acessórios",
      "Roupa",
      "Ténis",
      "Instrumento",
    ]) {
      expect(html).toContain(title);
    }
    expect(html).toContain('aria-label="Etapas do avatar"');
    expect(html).toContain("Surpreender-me");
    expect(html).toContain("Repor padrão");
  });

  it("mostra o chapéu escolhido na pré-visualização da etapa Chapéu", () => {
    const preview = previewConfigForOption(
      { ...AVATAR_DEFAULTS, accessory: "glasses" },
      "hat",
      "bucket",
    );

    expect(preview.hat).toBe("bucket");
    expect(preview.accessory).toBe("none");
  });
});
