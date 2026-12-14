import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface ImageSize {
  width: number;
  height: number;
}

// Resolved from the project root: import.meta.url points into the bundled
// build output during `astro build`, not at src/lib.
const publicDir = join(process.cwd(), 'public');
const cache = new Map<string, ImageSize | undefined>();

function pngSize(buf: Buffer): ImageSize | undefined {
  if (buf.length < 24 || buf.toString('ascii', 12, 16) !== 'IHDR') return undefined;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function jpegSize(buf: Buffer): ImageSize | undefined {
  let offset = 2;
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) return undefined;
    const marker = buf[offset + 1];
    // SOF0-SOF15 carry the frame size; C4 (DHT), C8 (JPG) and CC (DAC) do not.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buf.readUInt16BE(offset + 5), width: buf.readUInt16BE(offset + 7) };
    }
    offset += 2 + buf.readUInt16BE(offset + 2);
  }
  return undefined;
}

function svgSize(text: string): ImageSize | undefined {
  const root = text.match(/<svg\b[^>]*>/i)?.[0];
  if (!root) return undefined;
  const attr = (name: string) => root.match(new RegExp(`\\s${name}="([\\d.]+)(px)?"`))?.[1];
  const width = attr('width');
  const height = attr('height');
  if (width && height) return { width: Math.round(+width), height: Math.round(+height) };
  const viewBox = root.match(/viewBox="[\d.-]+[\s,]+[\d.-]+[\s,]+([\d.]+)[\s,]+([\d.]+)"/);
  return viewBox ? { width: Math.round(+viewBox[1]), height: Math.round(+viewBox[2]) } : undefined;
}

/**
 * Intrinsic size of an image served from public/, read at build time so
 * <img> tags can carry width/height and the browser reserves their space
 * before they load (no layout shift, which Core Web Vitals penalise).
 */
export function imageSize(src: string | undefined): Partial<ImageSize> {
  if (!src || /^[a-z]+:/i.test(src)) return {};
  if (!cache.has(src)) {
    let size: ImageSize | undefined;
    try {
      const file = join(publicDir, decodeURIComponent(src.replace(/^\//, '')));
      const buf = readFileSync(file);
      if (/\.png$/i.test(src)) size = pngSize(buf);
      else if (/\.jpe?g$/i.test(src)) size = jpegSize(buf);
      else if (/\.svg$/i.test(src)) size = svgSize(buf.toString('utf8'));
    } catch {
      size = undefined;
    }
    cache.set(src, size);
  }
  return cache.get(src) ?? {};
}
