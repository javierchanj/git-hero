// The world around the hero: sky, hills, floating island, clouds, weather and the pet.
import { Canvas, mirror, mix, darken, lighten } from './pixel.mjs';

export const rng = (seed) => () => { // mulberry32
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const seasonOf = (date) => ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][date.getUTCMonth()];

const SEASONS = {
  spring: { sky: ['#8fcfff', '#a3d8ff', '#b9e1ff', '#d0e9ff', '#ecebff', '#ffe6f0'], far: '#b9c9f0', hill: '#8ed27a', hill2: '#6fbe62', tree: ['#ffb3d1', '#f28bb4'], grass: ['#a8ec7c', '#7fd35a', '#5fb74a'], particle: ['#ffc2dc', '#ff9ec7'] },
  summer: { sky: ['#6fc3ff', '#86ccff', '#9fd7ff', '#b9e2ff', '#d4eeff', '#ecf8ff'], far: '#a9c4ec', hill: '#7ccb6a', hill2: '#5db356', tree: ['#5db356', '#3f9444'], grass: ['#a8ec7c', '#7fd35a', '#5fb74a'], particle: ['#fff59a', '#fff59a'] },
  autumn: { sky: ['#8cc4f0', '#a7cdf0', '#c3d7ee', '#e3dfe3', '#f8e3cf', '#ffe7c4'], far: '#c7b8d8', hill: '#d6b25a', hill2: '#c48c45', tree: ['#f29a4a', '#d86a3a'], grass: ['#d9d47a', '#b9b656', '#97953f'], particle: ['#f29a4a', '#e0633f'] },
  winter: { sky: ['#9fc2ea', '#b1cdef', '#c4d8f2', '#d6e3f5', '#e6edf8', '#f3f6fb'], far: '#c5d0e8', hill: '#e9f0fa', hill2: '#cfdbee', tree: ['#7aa891', '#5b8c78'], grass: ['#ffffff', '#e6eef8', '#c9d8ec'], particle: ['#ffffff', '#ffffff'] },
};
export const seasonPalette = (s) => SEASONS[s];

export function drawBackdrop(W, H, season, rand) {
  const S = SEASONS[season];
  const cv = new Canvas(W, H);
  // sky in bands, with a checkerboard dither row between bands
  const band = Math.ceil((H * 0.7) / S.sky.length);
  for (let y = 0; y < H; y++) {
    const i = Math.min(S.sky.length - 1, Math.floor(y / band));
    for (let x = 0; x < W; x++) {
      const edge = y % band === 0 && i > 0 && (x + y) % 2 === 0;
      cv.put(x, y, edge ? S.sky[i - 1] : S.sky[i]);
    }
  }
  // sun
  const [sx, sy] = [12, 10];
  for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) {
    const d = Math.hypot(x, y);
    if (d < 5.5) cv.put(sx + x, sy + y, d < 4 ? '#fff7d1' : '#ffeaa0');
    else if (d < 6.6) cv.put(sx + x, sy + y, mix(cv.get(sx + x, sy + y), '#fff3c0', 0.45));
  }
  // far mountains, then near hills with round trees
  const ridge = (base, amp, f1, f2, ph) => (x) => Math.round(base - amp * (0.6 * Math.sin(x * f1 + ph) + 0.4 * Math.sin(x * f2 + ph * 2)));
  const far = ridge(H * 0.62, 7, 0.06, 0.17, rand() * 6);
  const near = ridge(H * 0.74, 4, 0.045, 0.11, rand() * 6);
  for (let x = 0; x < W; x++) {
    for (let y = far(x); y < H; y++) cv.put(x, y, y === far(x) ? lighten(S.far, 0.3) : S.far);
    for (let y = near(x); y < H; y++) cv.put(x, y, y < near(x) + 2 ? S.hill : y > H - 12 && (x + y) % 2 ? S.hill2 : S.hill);
  }
  for (let x = 3; x < W; x += 7 + Math.floor(rand() * 9)) {
    const ty = near(x) - 1, r = 2 + Math.floor(rand() * 2);
    for (let y = -r; y <= r; y++) for (let i = -r; i <= r; i++) if (i * i + y * y <= r * r + 1) cv.put(x + i, ty - r + y, y < 0 && i < 0 ? S.tree[0] : S.tree[1]);
    cv.put(x, ty + 1, '#8a6a4a');
  }
  return cv;
}

const CLOUD = [
  '.......WWWW...........',
  '.....WWWWWWW..WWW.....',
  '...WWWWWWWWWWWWWWWW...',
  '..WWWWWWWWWWWWWWWWWWW.',
  'WWWWWWWWWWWWWWWWWWWWWW',
  '.ccccccccWWWWWccccccc.',
  '...cccccccccccccccc...',
];
export function drawCloud(scale = 1) {
  const rows = scale === 1 ? CLOUD : CLOUD.filter((_, i) => i % 2 === 0).map((r) => r.replace(/(.)./g, '$1'));
  const cv = new Canvas(rows[0].length + 2, rows.length + 2);
  cv.layer((l) => l.sprite(rows, { W: '#ffffff', c: '#e1eefc' }, 1, 1), 0.12);
  return cv;
}

// Floating island centred on cx with its grass top at y. Returns the canvas.
export function drawIsland(W, H, cx, top, half, season, rand, rows = 18) {
  const S = SEASONS[season];
  const cv = new Canvas(W, H);
  const dirt = ['#c98d5c', '#b57b4d', '#a06a42', '#8a5a39'];
  cv.layer((l) => {
    for (let k = 0; k < rows; k++) {
      const shrink = k < 3 ? 0 : Math.round(Math.pow((k - 2) / (rows - 3), 1.7) * (half - 4)) + (k > 3 ? Math.floor(rand() * 2) : 0);
      for (let x = cx - half + shrink; x <= cx + half - shrink; x++) {
        let c;
        if (k < 3) c = S.grass[k];
        else {
          const strata = Math.min(3, Math.floor((k - 3) / 3));
          c = (k - 3) % 3 === 0 && (x + k) % 2 === 0 && strata > 0 ? dirt[strata - 1] : dirt[strata];
          if (rand() < 0.04) c = '#d9b089'; // pebble
          if (k === 3 && rand() < 0.35) c = S.grass[2]; // grass hanging over the edge
        }
        l.put(x, top + k, c);
      }
    }
    // tufts on top
    for (let x = cx - half; x <= cx + half; x++) if (rand() < 0.3) l.put(x, top - 1, S.grass[0]);
  }, 0.55);
  // hanging roots with leaves
  for (let i = 0; i < 5; i++) {
    const x = cx - 10 + Math.floor(rand() * 20), y0 = top + rows - 3;
    let y = y0;
    while (!cv.get(x, y) && y > top) y--;
    const len = 4 + Math.floor(rand() * 7);
    for (let j = 1; j <= len; j++) {
      cv.put(x + (j > len / 2 ? (i % 2 ? 1 : -1) : 0), y + j, '#7a5232');
      if (j % 3 === 0) cv.put(x + (i % 2 ? 2 : -2), y + j, S.grass[1]);
    }
  }
  return cv;
}

const FLOWER = ['.p.', 'pYp', '.g.', '.g.'];
const MUSHROOM = ['.RRRR.', 'RWRRWR', 'RRRRRR', '..ss..', '..ss..'];
export function drawProps(cv, cx, top, season, rand) {
  const S = SEASONS[season];
  const petals = season === 'autumn' ? ['#ffb347', '#ffffff'] : ['#ff9ec7', '#ffffff', '#fff3a0', '#b9a3ff'];
  for (const dx of [-19, -14, 12, 19]) {
    if (season === 'winter') continue;
    cv.layer((l) => l.sprite(FLOWER, { p: petals[Math.floor(rand() * petals.length)], Y: '#ffd54a', g: S.grass[2] }, cx + dx, top - 4), 0.4);
  }
  cv.layer((l) => l.sprite(MUSHROOM, { R: season === 'winter' ? '#ffffff' : '#ff6b6b', W: season === 'winter' ? '#e6eef8' : '#ffffff', s: '#f3e3c8' }, cx - 22, top - 5), 0.55);
  const rock = ['.rrr.', 'rrLrr', 'rrrrr'];
  cv.layer((l) => l.sprite(rock, { r: '#a7a3b8', L: '#d0cce0' }, cx + 15, top - 3), 0.5);
}

// The pet: a round mochi buddy. Ears are seeded. frame 0 idle, 1 hop, 2 blink.
const PET_BODY = mirror([
  '...BBBB',
  '.BBBBBB',
  'BBBBBBB',
  'BBBKBBB',
  'BBBKBBB',
  'BRRBBBM',
  'BBBBBBB',
  '.bbbbbb',
]);
const PET_EARS = {
  cat: mirror(['.B.....', 'BBB....']),
  bunny: mirror(['..B....', '..B....', '..BB...']),
  none: [],
  leaf: ['.......gg.....', '.......g......'],
};
export const PET_KINDS = Object.keys(PET_EARS);
export function drawPet(color, kind, frame) {
  const cv = new Canvas(20, 18);
  const dy = frame === 1 ? -2 : 0;
  const ears = PET_EARS[kind];
  const pal = { B: color, b: darken(color, 0.18), K: '#3b2433', R: '#ff9fb0', M: '#c45a62', g: '#5fb74a' };
  cv.layer((l) => {
    l.sprite(ears, pal, 3, 5 - ears.length + dy);
    l.sprite(PET_BODY, pal, 3, 5 + dy);
    if (frame === 2) l.sprite(mirror(['.......', '.......', '.......', '...B...', '..KKK..']), pal, 3, 5 + dy);
  }, 0.55);
  return cv;
}
