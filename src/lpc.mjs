// Composes LPC layers into hero frames (RGBA), back to front by each layer's zPos.
import { readFileSync } from 'node:fs';
import { decodePng, encodePng } from './png.mjs';
import { ANIMS, CUSTOM, wardrobe } from './catalog.mjs';

const DIR = new URL('../assets/lpc/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.json', DIR)));
const cache = new Map();
const sheet = (path) => {
  if (!cache.has(path)) cache.set(path, decodePng(readFileSync(new URL(path, DIR))));
  return cache.get(path);
};

// layers for one look, sorted back to front
export function layersOf(look) {
  const out = [];
  for (const [def, variant] of wardrobe(look)) {
    const m = manifest[def];
    if (!m || !m.variants.includes(variant)) throw new Error(`missing art: ${def} ${variant}`);
    for (const l of m.layers) out.push({ def, z: l.z, custom: l.custom, path: l[look.body] + variant.replace(/ /g, '_') + '.png' });
  }
  return out.sort((a, b) => a.z - b.z);
}

export const FRAME = 192; // big enough for oversize weapon swings; the 64px character sits in the middle

// one FRAME x FRAME RGBA frame of `anim`
export function frame(layers, anim, i) {
  const px = new Uint8Array(FRAME * FRAME * 4);
  for (const l of layers) {
    let size = 64, row = ANIMS[anim].row;
    if (l.custom) { if (CUSTOM[l.custom].anim !== anim) continue; size = CUSTOM[l.custom].size; row = 0; }
    const s = sheet(l.path), off = (FRAME - size) / 2;
    if ((i + 1) * size > s.width) continue;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const si = ((row * size + y) * s.width + i * size + x) * 4, a = s.data[si + 3] / 255;
      if (!a) continue;
      const o = ((y + off) * FRAME + x + off) * 4, b = px[o + 3] / 255, outA = a + b * (1 - a);
      for (let c = 0; c < 3; c++) px[o + c] = Math.round((s.data[si + c] * a + px[o + c] * b * (1 - a)) / outA);
      px[o + 3] = Math.round(outA * 255);
    }
  }
  return px;
}

export const pngDataUri = (px, w = FRAME, h = FRAME) => 'data:image/png;base64,' + encodePng({ width: w, height: h, data: px }).toString('base64');
export { manifest };
