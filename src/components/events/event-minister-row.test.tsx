import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EventMinisterRow } from "./event-minister-row";
import type { EventMinisterDto } from "@/lib/events/types";

const minister: EventMinisterDto = {
  id: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
  userId: "7b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
  name: "Ana Silva",
  email: "ana@example.com",
  assignment: "Violão e vocal",
  isMinister: true,
  isGuest: false,
};

describe("EventMinisterRow", () => {
  it("mostra função, marca de ministro e ações de edição para admin", () => {
    const html = renderToStaticMarkup(
      <EventMinisterRow
        eventId="6b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f"
        minister={minister}
        canEdit
      />,
    );

    expect(html).toContain("Ana Silva");
    expect(html).toContain("Violão e vocal");
    expect(html).toContain("Ministro");
    expect(html).toContain('aria-label="Editar Ana Silva"');
    expect(html).toContain('aria-label="Remover Ana Silva da equipe"');
  });

  it("não mostra ações de edição sem permissão", () => {
    const html = renderToStaticMarkup(
      <EventMinisterRow
        eventId="6b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f"
        minister={minister}
        canEdit={false}
      />,
    );

    expect(html).not.toContain('aria-label="Editar Ana Silva"');
    expect(html).not.toContain('aria-label="Remover Ana Silva da equipe"');
  });
});
