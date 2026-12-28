export type IdentityAssetKind = "logo-small" | "logo-large" | "favicon";

export type ImageDimensions = {
  width: number;
  height: number;
};

export const IDENTITY_IMAGE_MAX_BYTES = 1024 * 1024;

export const IDENTITY_IMAGE_RULES = {
  logo: {
    minWidth: 32,
    minHeight: 32,
    maxWidth: 4096,
    maxHeight: 2048,
    maxAspectRatio: 20,
  },
  favicon: {
    minWidth: 16,
    minHeight: 16,
    maxWidth: 1024,
    maxHeight: 1024,
  },
} as const;

function readUint16BE(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>>
    0
  );
}

function readPngDimensions(bytes: Uint8Array): ImageDimensions | null {
  if (bytes.length < 24) return null;
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (signature.some((value, index) => bytes[index] !== value)) return null;
  return {
    width: readUint32BE(bytes, 16),
    height: readUint32BE(bytes, 20),
  };
}

function isJpegStartOfFrame(marker: number): boolean {
  return (
    marker >= 0xc0 &&
    marker <= 0xcf &&
    marker !== 0xc4 &&
    marker !== 0xc8 &&
    marker !== 0xcc
  );
}

function readJpegDimensions(bytes: Uint8Array): ImageDimensions | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return null;
  }
  let offset = 2;
  while (offset + 3 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    let marker = bytes[offset + 1];
    offset += 2;
    while (marker === 0xff && offset < bytes.length) {
      marker = bytes[offset];
      offset += 1;
    }
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01) continue;
    if (marker >= 0xd0 && marker <= 0xd7) continue;
    if (marker === 0xff) continue;
    if (offset + 2 > bytes.length) break;
    const length = readUint16BE(bytes, offset);
    if (length < 2) break;
    if (isJpegStartOfFrame(marker)) {
      if (offset + 7 > bytes.length) return null;
      return {
        height: readUint16BE(bytes, offset + 3),
        width: readUint16BE(bytes, offset + 5),
      };
    }
    offset += length;
  }
  return null;
}

function readWebpDimensions(bytes: Uint8Array): ImageDimensions | null {
  if (bytes.length < 30) return null;
  const ascii = (start: number, end: number) =>
    String.fromCharCode(...bytes.slice(start, end));
  if (ascii(0, 4) !== "RIFF" || ascii(8, 12) !== "WEBP") return null;
  const chunk = ascii(12, 16);
  if (chunk === "VP8 ") {
    return {
      width: (bytes[26] | (bytes[27] << 8)) & 0x3fff,
      height: (bytes[28] | (bytes[29] << 8)) & 0x3fff,
    };
  }
  if (chunk === "VP8L") {
    if (bytes[20] !== 0x2f) return null;
    const bits = readUint32LE(bytes, 21);
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1,
    };
  }
  if (chunk === "VP8X") {
    return {
      width: 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16)),
      height: 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16)),
    };
  }
  return null;
}

function readIcoDimensions(bytes: Uint8Array): ImageDimensions | null {
  if (bytes.length < 8) return null;
  const reserved = bytes[0] | (bytes[1] << 8);
  const type = bytes[2] | (bytes[3] << 8);
  const count = bytes[4] | (bytes[5] << 8);
  if (reserved !== 0 || type !== 1 || count === 0) return null;
  return {
    width: bytes[6] === 0 ? 256 : bytes[6],
    height: bytes[7] === 0 ? 256 : bytes[7],
  };
}

function parseSvgLength(value: string | undefined): number | null {
  if (!value) return null;
  const match = value.trim().match(/^(\d+(?:\.\d+)?)(px)?$/i);
  if (!match) return null;
  const parsed = Number.parseFloat(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function readSvgDimensions(bytes: Uint8Array): ImageDimensions | null {
  const text = new TextDecoder("utf-8", { fatal: false }).decode(
    bytes.slice(0, 128 * 1024),
  );
  const svgTag = text.match(/<svg\b[^>]*>/i)?.[0];
  if (!svgTag) return null;
  const widthAttr = svgTag.match(/\bwidth\s*=\s*["']([^"']+)["']/i)?.[1];
  const heightAttr = svgTag.match(/\bheight\s*=\s*["']([^"']+)["']/i)?.[1];
  const width = parseSvgLength(widthAttr);
  const height = parseSvgLength(heightAttr);
  if (width && height) return { width, height };
  const viewBox = svgTag.match(/\bviewBox\s*=\s*["']([^"']+)["']/i)?.[1];
  if (viewBox) {
    const parts = viewBox
      .trim()
      .split(/[\s,]+/)
      .map((part) => Number.parseFloat(part));
    if (
      parts.length === 4 &&
      parts.every((part) => Number.isFinite(part)) &&
      parts[2] > 0 &&
      parts[3] > 0
    ) {
      return { width: parts[2], height: parts[3] };
    }
  }
  return null;
}

export function readImageDimensions(
  bytes: Uint8Array,
  mimeType: string,
): ImageDimensions | null {
  let dimensions: ImageDimensions | null = null;
  switch (mimeType) {
    case "image/png":
      dimensions = readPngDimensions(bytes);
      break;
    case "image/jpeg":
      dimensions = readJpegDimensions(bytes);
      break;
    case "image/webp":
      dimensions = readWebpDimensions(bytes);
      break;
    case "image/x-icon":
      dimensions = readIcoDimensions(bytes);
      break;
    case "image/svg+xml":
      dimensions = readSvgDimensions(bytes);
      break;
    default:
      return null;
  }
  if (
    !dimensions ||
    !Number.isFinite(dimensions.width) ||
    !Number.isFinite(dimensions.height) ||
    dimensions.width <= 0 ||
    dimensions.height <= 0
  ) {
    return null;
  }
  return {
    width: Math.round(dimensions.width),
    height: Math.round(dimensions.height),
  };
}

export function validateIdentityImage(input: {
  kind: IdentityAssetKind;
  bytes: Uint8Array;
  mimeType: string;
}): string | null {
  if (input.bytes.byteLength > IDENTITY_IMAGE_MAX_BYTES) {
    return "A imagem deve ter no máximo 1 MB.";
  }
  const dimensions = readImageDimensions(input.bytes, input.mimeType);
  if (!dimensions) {
    return "Não foi possível ler as dimensões da imagem. Use um ficheiro PNG, JPG, WEBP, SVG ou ICO válido.";
  }
  const { width, height } = dimensions;
  if (input.kind === "favicon") {
    const rules = IDENTITY_IMAGE_RULES.favicon;
    if (
      width < rules.minWidth ||
      height < rules.minHeight ||
      width > rules.maxWidth ||
      height > rules.maxHeight
    ) {
      return `O favicon tem ${width} x ${height} px. Use entre ${rules.minWidth} e ${rules.maxWidth} px de largura e altura.`;
    }
    if (width !== height) {
      return "O favicon deve ser quadrado (largura igual à altura).";
    }
    return null;
  }
  const rules = IDENTITY_IMAGE_RULES.logo;
  const label =
    input.kind === "logo-small" ? "A logo pequena" : "A logo grande";
  if (width < rules.minWidth || height < rules.minHeight) {
    return `${label} tem ${width} x ${height} px. O mínimo é ${rules.minWidth} x ${rules.minHeight} px.`;
  }
  if (width > rules.maxWidth || height > rules.maxHeight) {
    return `${label} tem ${width} x ${height} px. O máximo é ${rules.maxWidth} x ${rules.maxHeight} px.`;
  }
  const aspectRatio = Math.max(width / height, height / width);
  if (aspectRatio > rules.maxAspectRatio) {
    return `${label} tem uma proporção demasiado larga ou alta. O máximo é ${rules.maxAspectRatio}:1.`;
  }
  return null;
}
