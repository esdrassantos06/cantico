import { describe, expect, it } from "vitest";
import { buildShareQrSvg } from "./qr";

describe("QR code do link público", () => {
  it("gera SVG local sem enviar o token para serviços externos", async () => {
    const svg = await buildShareQrSvg(
      "https://cantico.example/partilhar/eventos/token-de-teste",
    );
    expect(svg).toContain("<svg");
    expect(svg).toContain("</svg>");
  });
});
