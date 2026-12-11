// The clearing the hero stands in, built from LPC base tiles (assets/lpc-base, by Lanea Zimmerman).
import { image, load, blit, hsl, rgb } from './raster.mjs';

export const seasonOf = (date) => ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][date.getUTCMonth()];

// seasonal recolours of foliage; `kind` is 'grass', 'oak' or 'pine'
const green = (h, s) => h > 45 && h < 175 && s > 0.12;
const TINTS = {
  spring: {
    grass: (h, s, l) => [h - 8, s, Math.min(0.9, l * 1.08)],
    oak: (h, s, l) => [345, s * 0.4 + 0.12, Math.min(0.93, l * 1.25 + 0.12)], // cherry blossom
  },
  summer: {},
  autumn: {
    grass: (h, s, l) => [h * 0.55 + 10, s * 0.85, l],
    oak: (h, s, l) => [h * 0.25 + 8, Math.min(1, s * 1.1), l * 1.05],
    pine: (h, s, l) => [h * 0.9, s * 0.8, l],
  },
  winter: {
    grass: (h, s, l) => [210, s * 0.18, Math.min(0.97, 0.72 + l * 0.35)],
    oak: (h, s, l) => [210, s * 0.15, Math.min(0.97, 0.66 + l * 0.4)],
    pine: (h, s, l) => (l > 0.18 ? [205, 0.3, 0.9] : [h + 15, s * 0.6, l]), // snow on the boughs
  },
};
const tinter = (season, kind) => {
  const f = TINTS[season][kind];
  if (!f) return undefined;
  return (r, g, b) => {
    const [h, s, l] = hsl(r, g, b);
    if (!green(h, s) && !(kind === 'grass' && season === 'winter')) return [r, g, b];
    const [H, S, L] = f(h, s, l);
    return rgb(((H % 360) + 360) % 360, Math.max(0, Math.min(1, S)), Math.max(0, Math.min(1, L)));
  };
};

// trees: [kind, x of the trunk, y of its base]
const TREES = [['pine', 2, 52], ['oak', 46, 34], ['pine', 128, 44], ['oak', 104, 18], ['pine', 170, 40], ['oak', 214, 30], ['pine', 252, 58], ['oak', -24, 84]];

export function drawMap(W, H, season, rand) {
  const out = image(W, H);
  const grass = load('lpc-base/grass.png'), dirt = load('lpc-base/dirt.png');
  const trunk = load('lpc-base/trunk.png'), tops = load('lpc-base/treetop.png');
  const gt = tinter(season, 'grass');

  for (let y = 0; y < H; y += 32) for (let x = 0; x < W; x += 32)
    blit(out, grass, 32 * Math.floor(rand() * 3), 160, 32, 32, x, y, gt);
  // a worn dirt clearing where the hero stands
  blit(out, dirt, 0, 64, 96, 96, 32, 74, season === 'winter' ? (r, g, b) => { const [h, s, l] = hsl(r, g, b); return rgb(h, s * 0.45, Math.min(0.95, l * 1.12)); } : undefined);
  // little tufts
  for (let i = 0; i < 6; i++) { // keep them out of the clearing
    const x = Math.floor(rand() * 150) - 10, y = 50 + Math.floor(rand() * 90);
    if (x > 12 && x < 120 && y > 64) continue;
    blit(out, grass, 0, 0, 32, 32, x - 16, y - 16, gt);
  }

  for (const [kind, x, base] of [...TREES].sort((a, b) => a[2] - b[2])) {
    blit(out, trunk, 0, 0, 96, 72, x - 44, base - 60);
    if (kind === 'oak' && season !== 'winter') blit(out, tops, 0, 0, 96, 96, x - 48, base - 112, tinter(season, 'oak'));
    else blit(out, tops, 0, 96, 96, 112, x - 48, base - 104, tinter(season, 'pine'));
  }
  return out;
}

// the pet monsters: 3 frames of 32x32 in the top row of each sheet
export const PETS = ['slime', 'bee', 'bat'];
export const petFrames = (kind) => [0, 1, 2].map((i) => ({ sheet: load(`lpc-base/${kind}.png`), x: i * 32, y: 0 }));
