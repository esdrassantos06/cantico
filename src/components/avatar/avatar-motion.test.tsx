import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AVATAR_DEFAULTS } from "@/lib/avatar/config";
import { AvatarMotion } from "./avatar-motion";

describe("AvatarMotion", () => {
  it("renderiza o avatar com animação de palco e pulse do instrumento", () => {
    const html = renderToStaticMarkup(
      <AvatarMotion
        config={{ ...AVATAR_DEFAULTS, instrument: "guitar" }}
        name="Ana Silva"
        size={72}
        className="h-auto w-[68px]"
      />,
    );

    expect(html).toContain("avatar-motion");
    expect(html).toContain("Avatar de Ana Silva");
    expect(html).toContain("<svg");
  });
});
