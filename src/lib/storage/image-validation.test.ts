import { describe, expect, it } from "vitest";
import {
  readImageDimensions,
  validateIdentityImage,
} from "./image-validation";

function png(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(24);
  bytes.set([137, 80, 78, 71, 13, 10, 26, 10]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

function jpeg(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(11);
  bytes.set([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08], 0);
  bytes[7] = height >> 8;
  bytes[8] = height & 0xff;
  bytes[9] = width >> 8;
  bytes[10] = width & 0xff;
  return bytes;
}

function webpVp8x(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(30);
  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) {
      bytes[offset + i] = text.charCodeAt(i);
    }
  };
  ascii(0, "RIFF");
  ascii(8, "WEBP");
  ascii(12, "VP8X");
  const w = width - 1;
  const h = height - 1;
  bytes[24] = w & 0xff;
  bytes[25] = (w >> 8) & 0xff;
  bytes[26] = (w >> 16) & 0xff;
  bytes[27] = h & 0xff;
  bytes[28] = (h >> 8) & 0xff;
  bytes[29] = (h >> 16) & 0xff;
  return bytes;
}

function ico(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(8);
  bytes[2] = 1;
  bytes[4] = 1;
  bytes[6] = width > 255 ? 0 : width;
  bytes[7] = height > 255 ? 0 : height;
  return bytes;
}

function svg(content: string): Uint8Array {
  return new TextEncoder().encode(content);
}

describe("image validation", () => {
  it("lê dimensões de PNG, JPEG, WEBP, ICO e SVG", () => {
    expect(readImageDimensions(png(1200, 400), "image/png")).toEqual({
      width: 1200,
      height: 400,
    });
    expect(readImageDimensions(jpeg(800, 600), "image/jpeg")).toEqual({
      width: 800,
      height: 600,
    });
    expect(readImageDimensions(webpVp8x(640, 480), "image/webp")).toEqual({
      width: 640,
      height: 480,
    });
    expect(readImageDimensions(ico(64, 64), "image/x-icon")).toEqual({
      width: 64,
      height: 64,
    });
    expect(
      readImageDimensions(
        svg('<svg width="800" height="300" xmlns="http://www.w3.org/2000/svg"/>'),
        "image/svg+xml",
      ),
    ).toEqual({ width: 800, height: 300 });
    expect(
      readImageDimensions(
        svg('<svg viewBox="0 0 512 256" xmlns="http://www.w3.org/2000/svg"/>'),
        "image/svg+xml",
      ),
    ).toEqual({ width: 512, height: 256 });
  });

  it("valida dimensões e proporção da logo", () => {
    expect(
      validateIdentityImage({
        kind: "logo",
        bytes: png(1200, 400),
        mimeType: "image/png",
      }),
    ).toBeNull();
    expect(
      validateIdentityImage({
        kind: "logo",
        bytes: png(3000, 1000),
        mimeType: "image/png",
      }),
    ).toContain("2000 x 2000 px");
    expect(
      validateIdentityImage({
        kind: "logo",
        bytes: png(1200, 200),
        mimeType: "image/png",
      }),
    ).toContain("proporção");
    expect(
      validateIdentityImage({
        kind: "logo",
        bytes: png(16, 16),
        mimeType: "image/png",
      }),
    ).toContain("mínimo");
  });

  it("exige favicon quadrado dentro dos limites", () => {
    expect(
      validateIdentityImage({
        kind: "favicon",
        bytes: ico(64, 64),
        mimeType: "image/x-icon",
      }),
    ).toBeNull();
    expect(
      validateIdentityImage({
        kind: "favicon",
        bytes: png(64, 32),
        mimeType: "image/png",
      }),
    ).toContain("quadrado");
    expect(
      validateIdentityImage({
        kind: "favicon",
        bytes: png(2048, 2048),
        mimeType: "image/png",
      }),
    ).toContain("1024 px");
  });

  it("rejeita ficheiros acima de 1 MB e imagens inválidas", () => {
    expect(
      validateIdentityImage({
        kind: "logo",
        bytes: new Uint8Array(1024 * 1024 + 1),
        mimeType: "image/png",
      }),
    ).toContain("1 MB");
    expect(
      validateIdentityImage({
        kind: "logo",
        bytes: svg("<not-an-svg/>"),
        mimeType: "image/svg+xml",
      }),
    ).toContain("dimensões");
  });
});
