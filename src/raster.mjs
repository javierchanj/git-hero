// RGBA image helpers: { width, height, data: Uint8Array } like decodePng returns.
import { readFileSync } from 'node:fs';
import { decodePng } from './png.mjs';

export const image = (width, height) => ({ width, height, data: new Uint8Array(width * height * 4) });
const cache = new Map();
export const load = (path) => {
  if (!cache.has(path)) cache.set(path, decodePng(readFileSync(new URL(`../assets/${path}`, import.meta.url))));
  return cache.get(path);
};

// draw src[sx, sy, w, h] onto dst at (dx, dy) with alpha blending; optional per-pixel colour transform
export function blit(dst, src, sx, sy, w, h, dx, dy, tint) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = dx + x, Y = dy + y;
    if (X < 0 || Y < 0 || X >= dst.width || Y >= dst.height || sx + x >= src.width || sy + y >= src.height) continue;
    const si = ((sy + y) * src.width + sx + x) * 4, a = src.data[si + 3] / 255;
    if (!a) continue;
    let r = src.data[si], g = src.data[si + 1], b = src.data[si + 2];
    if (tint) [r, g, b] = tint(r, g, b);
    const o = (Y * dst.width + X) * 4, da = dst.data[o + 3] / 255, oa = a + da * (1 - a);
    dst.data[o] = Math.round((r * a + dst.data[o] * da * (1 - a)) / oa);
    dst.data[o + 1] = Math.round((g * a + dst.data[o + 1] * da * (1 - a)) / oa);
    dst.data[o + 2] = Math.round((b * a + dst.data[o + 2] * da * (1 - a)) / oa);
    dst.data[o + 3] = Math.round(oa * 255);
  }
  return dst;
}
export const paste = (dst, src, dx, dy, tint) => blit(dst, src, 0, 0, src.width, src.height, dx, dy, tint);

export function crop(src, x, y, w, h) {
  const out = image(w, h);
  return blit(out, src, x, y, w, h, 0, 0);
}

// tightest box around non-transparent pixels, across one or more images of the same size
export function bbox(...imgs) {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (const im of imgs) for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++)
    if (im.data[(y * im.width + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return x1 < 0 ? { x: 0, y: 0, w: 1, h: 1 } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// Canvas (hex colour per pixel) -> RGBA image
export function fromCanvas(cv) {
  const out = image(cv.w, cv.h);
  cv.px.forEach((c, i) => {
    if (!c) return;
    out.data[i * 4] = parseInt(c.slice(1, 3), 16); out.data[i * 4 + 1] = parseInt(c.slice(3, 5), 16);
    out.data[i * 4 + 2] = parseInt(c.slice(5, 7), 16); out.data[i * 4 + 3] = 255;
  });
  return out;
}

// colour helpers for seasonal tints
export function hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
export function rgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [r, g, b].map((v) => Math.round((v + m) * 255));
}
