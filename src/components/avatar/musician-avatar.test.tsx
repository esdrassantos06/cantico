import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AVATAR_OPTIONS, parseAvatarConfig } from "@/lib/avatar/config";
import { MusicianAvatar } from "./musician-avatar";

describe("MusicianAvatar", () => {
  it("renderiza o avatar predefinido como ilustração acessível", () => {
    const html = renderToStaticMarkup(<MusicianAvatar size={96} />);
    expect(html).toContain("<svg");
    expect(html).toContain('aria-label="Avatar de músico"');
    expect(html).toContain('width="96"');
    expect(html).toContain('height="113"');
  });

  it("renderiza variações de cabelo, chapéu, roupa e instrumento", () => {
    const html = renderToStaticMarkup(
      <MusicianAvatar
        decorative
        config={{
          hair: "long",
          hat: "wide",
          accessory: "sunglasses",
          top: "jacket",
          bottom: "skirt",
          shoes: "boots",
          instrument: "bass",
        }}
      />,
    );
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("<path");
    expect(html).toContain("<ellipse");
  });

  it("alinha a barba cheia e a barba por fazer com o contorno de cada rosto", () => {
    const expectedStart = {
      round: "M66 92",
      oval: "M68 93",
      square: "M68 94",
    } as const;
    for (const head of ["round", "oval", "square"] as const) {
      for (const facialHair of ["full", "stubble"] as const) {
        const html = renderToStaticMarkup(
          <MusicianAvatar
            decorative
            config={parseAvatarConfig({ head, facialHair })}
          />,
        );
        expect(html).toContain(`d="${expectedStart[head]}`);
      }
    }
  });

  it("renderiza todas as opções de cada camada sem falhar", () => {
    const variants: Record<string, string[]> = {
      head: AVATAR_OPTIONS.head.map((item) => item.value),
      eyes: AVATAR_OPTIONS.eyes.map((item) => item.value),
      hair: AVATAR_OPTIONS.hair.map((item) => item.value),
      facialHair: AVATAR_OPTIONS.facialHair.map((item) => item.value),
      makeup: AVATAR_OPTIONS.makeup.map((item) => item.value),
      hat: AVATAR_OPTIONS.hat.map((item) => item.value),
      accessory: AVATAR_OPTIONS.accessory.map((item) => item.value),
      top: AVATAR_OPTIONS.top.map((item) => item.value),
      bottom: AVATAR_OPTIONS.bottom.map((item) => item.value),
      shoes: AVATAR_OPTIONS.shoes.map((item) => item.value),
      instrument: AVATAR_OPTIONS.instrument.map((item) => item.value),
    };
    for (const [key, values] of Object.entries(variants)) {
      const rendered = new Set<string>();
      for (const value of values) {
        const html = renderToStaticMarkup(
          <MusicianAvatar
            decorative
            config={parseAvatarConfig({ [key]: value })}
          />,
        );
        expect(html).toContain("<svg");
        rendered.add(html);
      }
      expect(rendered.size).toBe(values.length);
    }
  });
});
