import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EventMinisterForm } from "./event-minister-form";

const users = [
  {
    id: "8b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f",
    name: "Ana Silva",
    email: "ana@example.com",
  },
];

describe("EventMinisterForm", () => {
  it("mostra o convidado sem conta e a seleção de membro disponível por omissão", () => {
    const html = renderToStaticMarkup(
      <EventMinisterForm
        eventId="1b5f0f8a-5e1f-4c1a-9d4c-6a1b2c3d4e5f"
        users={users}
      />,
    );

    expect(html).toContain("Membro da organização");
    expect(html).toContain("Convidado(a) sem conta");
    expect(html).not.toContain("A seleção de membro fica bloqueada");
  });
});
