// The side-view stage: sky, hills, a giant mushroom, a cloud platform with a rope, and the ground.
// Tiles: Kenney "Pixel Platformer" (CC0, assets/kenney). Monsters/pets: LPC base assets (assets/lpc-base).
import { image, load, blit } from './raster.mjs';

export const seasonOf = (date) => ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][date.getUTCMonth()];

const T = 18, B = 24; // tile sizes: tiles, backgrounds
const tile = (out, i, x, y, tint) => blit(out, load('kenney/tiles.png'), (i % 20) * T, Math.floor(i / 20) * T, T, T, x, y, tint);
const bgTile = (out, i, x, y) => blit(out, load('kenney/backgrounds.png'), (i % 8) * B, Math.floor(i / 8) * B, B, B, x, y);

const THEME = {
  //        background columns   ground top   flowers
  spring: { cols: [6, 7], top: 22, plants: [124, 125, 128], sky: [154, 230, 168] },
  summer: { cols: [6, 7], top: 22, plants: [124, 125, 126], sky: [154, 230, 168] },
  autumn: { cols: [4, 5], top: 42, plants: [128, 125, 129], sky: [251, 203, 129] },
  winter: { cols: [0, 1, 2, 3], top: 82, plants: [145, 126, 144], sky: [221, 244, 243] },
};

export const GROUND = 112; // y of the ground surface

export function drawStage(W, H, season, rand) {
  const th = THEME[season], out = image(W, H);
  // sky colour above the background strip, then the strip (sky / hills / ground rows) tiled across
  for (let i = 0; i < W * H; i++) out.data.set([...th.sky, 255], i * 4);
  const bandY = GROUND - 3 * B + 6;
  for (let x = 0, k = 0; x < W; x += B, k++) for (let r = 0; r < 3; r++) bgTile(out, th.cols[k % th.cols.length] + r * 8, x, bandY + r * B);

  // a cloud platform with a rope hanging from it
  for (const [i, dx] of [[153, 0], [154, 18], [155, 36]]) tile(out, i, 112 + dx, 30);
  for (let y = 46, k = 0; y < GROUND - 10; y += T, k++) tile(out, k === 0 ? 69 : 89, 148, y);
  // a giant red mushroom on the left (cap + stem)
  [12, 13, 15].forEach((i, k) => tile(out, i, -12 + k * T, 50));
  for (let y = 68; y < GROUND; y += T) tile(out, y === 68 ? 32 : 52, 6, y);
  // a sign and some plants on the ground
  tile(out, 86, 24, GROUND - T);
  for (let i = 0; i < 6; i++) tile(out, th.plants[i % th.plants.length], 40 + Math.floor(rand() * 7) * 18 + (i > 2 ? 8 : 0), GROUND - T);

  // ground: a top row then plain dirt below
  for (let x = 0; x < W; x += T) {
    tile(out, th.top, x, GROUND);
    for (let y = GROUND + T; y < H; y += T) tile(out, 4, x, y);
  }
  return out;
}

// LPC monsters: three 32x32 frames in the given row
export const PETS = ['slime', 'bee', 'bat'];
export const monsterFrames = (kind, row = 0) => [0, 1, 2].map((i) => ({ sheet: load(`lpc-base/${kind}.png`), x: i * 32, y: row * 32 }));
