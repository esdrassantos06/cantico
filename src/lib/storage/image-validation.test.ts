import { describe, expect, it } from "vitest";
import { readImageDimensions, validateIdentityImage } from "./image-validation";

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
        svg(
          '<svg width="800" height="300" xmlns="http://www.w3.org/2000/svg"/>',
        ),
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
        kind: "logo-small",
        bytes: png(1200, 400),
        mimeType: "image/png",
      }),
    ).toBeNull();
    expect(
      validateIdentityImage({
        kind: "logo-small",
        bytes: png(2000, 100),
        mimeType: "image/png",
      }),
    ).toBeNull();
    expect(
      validateIdentityImage({
        kind: "logo-small",
        bytes: png(5000, 1000),
        mimeType: "image/png",
      }),
    ).toContain("4096 x 2048 px");
    expect(
      validateIdentityImage({
        kind: "logo-small",
        bytes: png(1000, 40),
        mimeType: "image/png",
      }),
    ).toContain("proporção");
    expect(
      validateIdentityImage({
        kind: "logo-small",
        bytes: png(16, 16),
        mimeType: "image/png",
      }),
    ).toContain("mínimo");
  });

  it("valida a logo grande com as mesmas regras", () => {
    expect(
      validateIdentityImage({
        kind: "logo-large",
        bytes: png(1200, 400),
        mimeType: "image/png",
      }),
    ).toBeNull();
    expect(
      validateIdentityImage({
        kind: "logo-large",
        bytes: png(5000, 1000),
        mimeType: "image/png",
      }),
    ).toContain("logo grande");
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
        kind: "logo-small",
        bytes: new Uint8Array(1024 * 1024 + 1),
        mimeType: "image/png",
      }),
    ).toContain("1 MB");
    expect(
      validateIdentityImage({
        kind: "logo-small",
        bytes: svg("<not-an-svg/>"),
        mimeType: "image/svg+xml",
      }),
    ).toContain("dimensões");
  });
});

function webpVp8(width: number, height: number): Uint8Array {
  const bytes = webpVp8x(width, height);
  bytes.set([0x56, 0x50, 0x38, 0x20], 12);
  bytes[26] = width & 0xff;
  bytes[27] = (width >> 8) & 0xff;
  bytes[28] = height & 0xff;
  bytes[29] = (height >> 8) & 0xff;
  return bytes;
}

function webpVp8l(width: number, height: number): Uint8Array {
  const bytes = webpVp8x(width, height);
  bytes.set([0x56, 0x50, 0x38, 0x4c], 12);
  bytes[20] = 0x2f;
  const bits = ((width - 1) & 0x3fff) | (((height - 1) & 0x3fff) << 14);
  bytes[21] = bits & 0xff;
  bytes[22] = (bits >> 8) & 0xff;
  bytes[23] = (bits >> 16) & 0xff;
  bytes[24] = (bits >> 24) & 0xff;
  return bytes;
}

describe("image validation edge cases", () => {
  it("rejeita assinaturas, formatos e ficheiros truncados", () => {
    expect(readImageDimensions(new Uint8Array(10), "image/png")).toBeNull();
    expect(readImageDimensions(new Uint8Array(24), "image/png")).toBeNull();
    expect(readImageDimensions(png(0, 100), "image/png")).toBeNull();
    expect(readImageDimensions(new Uint8Array(3), "image/jpeg")).toBeNull();
    expect(
      readImageDimensions(new Uint8Array([0xff, 0xd8]), "image/jpeg"),
    ).toBeNull();
    expect(readImageDimensions(new Uint8Array(29), "image/webp")).toBeNull();
    expect(readImageDimensions(new Uint8Array(8), "image/x-icon")).toBeNull();
    expect(readImageDimensions(new Uint8Array(8), "image/gif")).toBeNull();
  });

  it("lê JPEG com segmentos antes do SOF e marcadores ignorados", () => {
    const bytes = new Uint8Array([
      0xff, 0xd8, 0xff, 0xd9, 0xff, 0x01, 0xff, 0xd0, 0xff, 0xc0, 0x00, 0x11,
      0x08, 0x02, 0x58, 0x03, 0x20,
    ]);
    expect(readImageDimensions(bytes, "image/jpeg")).toEqual({
      width: 800,
      height: 600,
    });
    expect(
      readImageDimensions(
        new Uint8Array([
          0xff, 0xd8, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x0a,
          0x00, 0x14,
        ]),
        "image/jpeg",
      ),
    ).toEqual({ width: 20, height: 10 });
  });

  it("rejeita JPEG truncado ou com comprimento inválido", () => {
    expect(
      readImageDimensions(
        new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x01]),
        "image/jpeg",
      ),
    ).toBeNull();
    expect(
      readImageDimensions(
        new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11]),
        "image/jpeg",
      ),
    ).toBeNull();
  });

  it("lê WEBP VP8 e VP8L e rejeita cabeçalhos inválidos", () => {
    expect(readImageDimensions(webpVp8(320, 240), "image/webp")).toEqual({
      width: 320,
      height: 240,
    });
    expect(readImageDimensions(webpVp8l(640, 480), "image/webp")).toEqual({
      width: 640,
      height: 480,
    });
    const badSignature = webpVp8l(100, 100);
    badSignature[20] = 0;
    expect(readImageDimensions(badSignature, "image/webp")).toBeNull();
    const unknownChunk = webpVp8x(100, 100);
    unknownChunk.set([0x41, 0x42, 0x43, 0x44], 12);
    expect(readImageDimensions(unknownChunk, "image/webp")).toBeNull();
    const badRiff = webpVp8x(100, 100);
    badRiff[0] = 0;
    expect(readImageDimensions(badRiff, "image/webp")).toBeNull();
  });

  it("lê ICO 256 e rejeita cabeçalhos inválidos", () => {
    expect(readImageDimensions(ico(0, 0), "image/x-icon")).toEqual({
      width: 256,
      height: 256,
    });
    expect(
      readImageDimensions(
        new Uint8Array([1, 0, 1, 0, 1, 0, 32, 32]),
        "image/x-icon",
      ),
    ).toBeNull();
    expect(
      readImageDimensions(
        new Uint8Array([0, 0, 2, 0, 1, 0, 32, 32]),
        "image/x-icon",
      ),
    ).toBeNull();
    expect(
      readImageDimensions(
        new Uint8Array([0, 0, 1, 0, 0, 0, 32, 32]),
        "image/x-icon",
      ),
    ).toBeNull();
  });

  it("lê SVG com px, percentagem e viewBox inválido", () => {
    expect(
      readImageDimensions(
        svg('<svg width="640px" height="320px"/>'),
        "image/svg+xml",
      ),
    ).toEqual({ width: 640, height: 320 });
    expect(
      readImageDimensions(
        svg('<svg width="100%" height="100%" viewBox="0 0 320 160"/>'),
        "image/svg+xml",
      ),
    ).toEqual({ width: 320, height: 160 });
    expect(
      readImageDimensions(svg('<svg viewBox="0 0 0 100"/>'), "image/svg+xml"),
    ).toBeNull();
    expect(readImageDimensions(svg("<div/>"), "image/svg+xml")).toBeNull();
    expect(
      readImageDimensions(svg('<svg width="0" height="0"/>'), "image/svg+xml"),
    ).toBeNull();
  });

  it("cobre limites de altura e proporção da logo e favicon", () => {
    expect(
      validateIdentityImage({
        kind: "logo-small",
        bytes: png(100, 16),
        mimeType: "image/png",
      }),
    ).toContain("mínimo");
    expect(
      validateIdentityImage({
        kind: "logo-small",
        bytes: png(100, 3000),
        mimeType: "image/png",
      }),
    ).toContain("4096 x 2048");
    expect(
      validateIdentityImage({
        kind: "logo-small",
        bytes: png(1000, 40),
        mimeType: "image/png",
      }),
    ).toContain("proporção");
    expect(
      validateIdentityImage({
        kind: "favicon",
        bytes: png(8, 8),
        mimeType: "image/png",
      }),
    ).toContain("16 e 1024");
    expect(
      validateIdentityImage({
        kind: "favicon",
        bytes: png(2000, 2000),
        mimeType: "image/png",
      }),
    ).toContain("16 e 1024");
  });
});
