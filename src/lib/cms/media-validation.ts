export const MAX_CMS_IMAGE_BYTES = 8 * 1024 * 1024;
export const CMS_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export type CmsImageInfo = {
  mimeType: (typeof CMS_IMAGE_TYPES)[number];
  extension: "jpg" | "png" | "webp";
  width: number | null;
  height: number | null;
};

function validDimensions(width: number, height: number) {
  return (
    width > 0 &&
    height > 0 &&
    width <= 16_000 &&
    height <= 16_000 &&
    width * height <= 40_000_000
  );
}

function readPngDimensions(bytes: Uint8Array) {
  if (
    bytes.length < 45 ||
    bytes[0] !== 0x89 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x4e ||
    bytes[3] !== 0x47 ||
    bytes[4] !== 0x0d ||
    bytes[5] !== 0x0a ||
    bytes[6] !== 0x1a ||
    bytes[7] !== 0x0a
  ) {
    return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 8;
  let dimensions: { width: number; height: number } | null = null;
  let hasImageData = false;
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset, false);
    if (length > bytes.length || offset + length + 12 > bytes.length) return null;
    const type = String.fromCharCode(...bytes.slice(offset + 4, offset + 8));
    if (offset === 8 && (type !== "IHDR" || length !== 13)) return null;
    if (type === "IHDR") {
      const width = view.getUint32(offset + 8, false);
      const height = view.getUint32(offset + 12, false);
      if (!validDimensions(width, height)) return null;
      dimensions = { width, height };
    } else if (type === "IDAT") {
      hasImageData = true;
    } else if (type === "IEND") {
      if (length !== 0 || !dimensions || !hasImageData || offset + 12 !== bytes.length) {
        return null;
      }
      return dimensions;
    }
    offset += length + 12;
  }
  return null;
}

function readJpegDimensions(bytes: Uint8Array) {
  if (bytes.length < 12 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    return null;
  }
  const startOfFrameMarkers = new Set([
    0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
  ]);
  let offset = 2;
  while (offset < bytes.length - 4) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    while (bytes[offset] === 0xff) offset += 1;
    const marker = bytes[offset];
    offset += 1;
    if (marker === undefined || marker === 0xd9 || marker === 0xda) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (offset + 2 > bytes.length) return null;
    const segmentLength = (bytes[offset] << 8) | bytes[offset + 1];
    if (segmentLength < 2 || offset + segmentLength > bytes.length) return null;
    if (startOfFrameMarkers.has(marker)) {
      if (segmentLength < 7) return null;
      const height = (bytes[offset + 3] << 8) | bytes[offset + 4];
      const width = (bytes[offset + 5] << 8) | bytes[offset + 6];
      return validDimensions(width, height) ? { width, height } : null;
    }
    offset += segmentLength;
  }
  return null;
}

function readWebpDimensions(bytes: Uint8Array) {
  if (
    bytes.length < 30 ||
    String.fromCharCode(...bytes.slice(0, 4)) !== "RIFF" ||
    String.fromCharCode(...bytes.slice(8, 12)) !== "WEBP"
  ) {
    return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(4, true) + 8 !== bytes.length) return null;
  const chunk = String.fromCharCode(...bytes.slice(12, 16));
  if (chunk === "VP8X") {
    const width =
      1 + bytes[20] + (bytes[21] << 8) + (bytes[22] << 16);
    const height =
      1 + bytes[23] + (bytes[24] << 8) + (bytes[25] << 16);
    return validDimensions(width, height) ? { width, height } : null;
  }
  if (
    chunk === "VP8L" &&
    bytes[16] === 0x2f
  ) {
    const width = 1 + (((bytes[18] & 0x3f) << 8) | bytes[17]);
    const height =
      1 +
      (((bytes[20] & 0x0f) << 10) |
        (bytes[19] << 2) |
        ((bytes[18] & 0xc0) >> 6));
    return validDimensions(width, height) ? { width, height } : null;
  }
  if (
    chunk === "VP8 " &&
    bytes[23] === 0x9d &&
    bytes[24] === 0x01 &&
    bytes[25] === 0x2a
  ) {
    const width = ((bytes[27] & 0x3f) << 8) | bytes[26];
    const height = ((bytes[29] & 0x3f) << 8) | bytes[28];
    return width > 0 && height > 0 ? { width, height } : null;
  }
  return null;
}

export function inspectCmsImage(
  bytes: Uint8Array,
  declaredMimeType: string,
): CmsImageInfo | null {
  if (
    bytes.byteLength < 16 ||
    bytes.byteLength > MAX_CMS_IMAGE_BYTES
  ) {
    return null;
  }

  const png = readPngDimensions(bytes);
  if (png) {
    return declaredMimeType === "image/png"
      ? { mimeType: "image/png", extension: "png", ...png }
      : null;
  }

  const jpeg = readJpegDimensions(bytes);
  if (jpeg) {
    return declaredMimeType === "image/jpeg" &&
      bytes[bytes.length - 2] === 0xff &&
      bytes[bytes.length - 1] === 0xd9
      ? { mimeType: "image/jpeg", extension: "jpg", ...jpeg }
      : null;
  }

  const webp = readWebpDimensions(bytes);
  if (webp) {
    return declaredMimeType === "image/webp"
      ? { mimeType: "image/webp", extension: "webp", ...webp }
      : null;
  }

  return null;
}

export function validateCmsAltText(value: unknown) {
  if (typeof value !== "string") return null;
  const cleaned = value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
  return cleaned.length > 0 && cleaned.length <= 500 ? cleaned : null;
}
