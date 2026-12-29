import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HomeFirstSteps } from "./home-first-steps";

describe("HomeFirstSteps", () => {
  it("não mostra nada antes de confirmar o primeiro acesso", () => {
    const html = renderToStaticMarkup(
      <HomeFirstSteps
        userId="user-1"
        steps={[
          {
            id: "avatar",
            label: "Personalizar o avatar",
            description: "Escolha instrumento, roupa e estilo.",
            href: "/perfil/avatar",
            icon: "avatar",
          },
        ]}
      />,
    );

    expect(html).toBe("");
  });
});
