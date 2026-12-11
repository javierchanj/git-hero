// The status window: name, level, EXP/streak bars, stats and the equipment slots.
import { Canvas, darken, lighten, text, textWidth } from './pixel.mjs';
import { TIER_COLORS, CLASS_LOOK } from './hero.mjs';

const INK = '#3b2433', MUTED = '#9a8aa0', PAPER = '#fffaf0', LOCKED = '#cfc6d6';

const ICONS = {
  Warrior: ['........LG', '.......LGg', '......LGg.', '.....LGg..', '..Y.LGg...', '...YGg....', '...hY.....', '..h..Y....', '.h........', 'h.........'],
  Mage: ['......GGG.', '.....GLGGg', '.....GGGgg', '......ggg.', '.....h....', '....h.....', '...h......', '..h.......', '.h........', 'h.........'],
  Archer: ['...GG.....', '...GsG....', '....s.G...', '....s..G..', '...Ys..h..', '....s..h..', '....s..G..', '....s.G...', '...GsG....', '...GG.....'],
  Thief: ['..........', '.......LG.', '......LGg.', '.....LGg..', '....LGg...', '..YYGg....', '...hY.....', '..h.......', '..........', '..........'],
  cape: ['..CCCCCC..', '.CCCCCCCC.', '.CCCCCCCC.', '.CCCCCCCC.', 'CCCCCCCCCC', 'CCCCCCCCCC', 'CCCCCCCCCC', 'cCcCcCcCcC'],
  pet: ['.B......B.', 'BBB....BBB', 'BBBBBBBBBB', 'BBKBBBBKBB', 'BRBBMMBBRB', 'BBBBBBBBBB', '.bbbbbbbb.'],
  crown: ['Y...Y...Y', 'YY.YYY.YY', 'YYYJYJYYY', 'YYYYYYYYY', 'yyyyyyyyy'],
};

const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(n));

function bar(cv, x, y, w, frac, fill, label) {
  cv.rect(x, y, w, 7, INK);
  cv.rect(x + 1, y + 1, w - 2, 5, '#5a4458');
  const fw = Math.round((w - 2) * Math.max(0, Math.min(1, frac)));
  if (fw > 0) { cv.rect(x + 1, y + 1, fw, 5, fill); cv.rect(x + 1, y + 1, fw, 1, lighten(fill, 0.5)); cv.rect(x + 1, y + 5, fw, 1, darken(fill, 0.2)); }
  const lx = x + Math.round((w - textWidth(label)) / 2);
  text(cv, label, lx + 1, y + 1, INK); // shadow keeps it readable on both the fill and the empty part
  text(cv, label, lx, y + 1, '#ffffff');
}

function icon(cv, rows, pal, x, y, locked) {
  const p = locked ? Object.fromEntries(Object.keys(pal).map((k) => [k, LOCKED])) : pal;
  cv.layer((l) => l.sprite(rows, p, x, y), locked ? 0.25 : 0.55);
}

// d = derive(...) output; look = { petColor }
export function drawPanel(W, H, x0, y0, w, h, d, look) {
  const cv = new Canvas(W, H);
  const accent = CLASS_LOOK[d.cls][4];
  // window frame with rounded corners
  cv.rect(x0 + 1, y0, w - 2, h, INK).rect(x0, y0 + 1, w, h - 2, INK);
  cv.rect(x0 + 1, y0 + 1, w - 2, h - 2, PAPER);
  cv.rect(x0 + 1, y0 + 1, w - 2, 9, accent).rect(x0 + 1, y0 + 1, w - 2, 1, lighten(accent, 0.35)).rect(x0 + 1, y0 + 10, w - 2, 1, darken(accent, 0.3));
  const name = d.login.length > 17 ? d.login.slice(0, 16) + '.' : d.login;
  text(cv, name, x0 + 4, y0 + 3, '#ffffff');
  for (let i = 0; i < 3; i++) cv.rect(x0 + w - 6 - i * 4, y0 + 4, 2, 3, lighten(accent, 0.6));

  // level + class
  const [T, t, Tl] = TIER_COLORS[d.tier];
  icon(cv, ICONS[d.cls], { G: T, g: t, L: Tl, Y: '#ffcf40', h: '#8a5a3b', s: '#c9c2b0' }, x0 + 4, y0 + 14, false);
  text(cv, 'LV', x0 + 17, y0 + 19, MUTED);
  text(cv, d.level, x0 + 25, y0 + 14, INK, 2);
  const cx = x0 + w - 4;
  text(cv, d.cls, cx - textWidth(d.cls), y0 + 14, darken(accent, 0.2));
  const tierName = ['WOODEN', 'IRON', 'GOLDEN', 'EPIC'][d.tier];
  text(cv, tierName, cx - textWidth(tierName), y0 + 21, MUTED);

  // bars
  text(cv, 'EXP', x0 + 4, y0 + 30, INK);
  bar(cv, x0 + 18, y0 + 29, w - 22, d.progress, '#f5c43a', `${Math.floor(d.progress * 100)}%`);
  text(cv, 'HP', x0 + 4, y0 + 39, INK);
  bar(cv, x0 + 18, y0 + 38, w - 22, d.longest ? d.current / d.longest : 0, '#ff6b8b', `${fmt(d.current)}/${fmt(d.longest)}D`);
  text(cv, 'STREAK', x0 + 18, y0 + 46, MUTED);
  const yrs = `${Math.max(0, Math.floor(d.years))} YRS`;
  text(cv, yrs, cx - textWidth(yrs), y0 + 46, MUTED);

  // stats
  for (let x = x0 + 4; x < x0 + w - 4; x += 2) cv.put(x, y0 + 53, LOCKED);
  const rows = [['STR', 'COMMITS', d.str], ['DEX', 'PRS', d.dex], ['INT', 'REVIEWS', d.int], ['LUK', 'STARS', d.luk]];
  rows.forEach(([k, label, v], i) => {
    const y = y0 + 57 + i * 8;
    text(cv, k, x0 + 4, y, darken(accent, 0.2));
    text(cv, label, x0 + 19, y, MUTED);
    const s = fmt(v);
    text(cv, s, cx - textWidth(s), y, INK);
  });
  for (let x = x0 + 4; x < x0 + w - 4; x += 2) cv.put(x, y0 + 89, LOCKED);

  // equipment slots: weapon tier, then the streak unlocks
  const slots = [
    [ICONS[d.cls], { G: T, g: t, L: Tl, Y: '#ffcf40', h: '#8a5a3b', s: '#c9c2b0' }, ['WOOD', 'IRON', 'GOLD', 'EPIC'][d.tier], false],
    [ICONS.cape, { C: accent, c: darken(accent, 0.25) }, '30D', d.longest < 30],
    [ICONS.pet, { B: look.petColor, b: darken(look.petColor, 0.18), K: INK, R: '#ff9fb0', M: '#c45a62' }, '100D', d.longest < 100],
    [ICONS.crown, { Y: '#ffcf40', y: '#e0a92a', J: '#ff6b8b' }, '365D', d.longest < 365],
  ];
  const sw = 16, gap = Math.floor((w - 8 - sw * 4) / 3);
  slots.forEach(([rows, pal, label, locked], i) => {
    const sx = x0 + 4 + i * (sw + gap), sy = y0 + 92;
    cv.rect(sx, sy, sw, 14, locked ? '#efe9f2' : '#fff1c9');
    cv.rect(sx, sy, sw, 1, locked ? LOCKED : '#f0d58a').rect(sx, sy + 13, sw, 1, locked ? LOCKED : '#f0d58a');
    cv.rect(sx, sy, 1, 14, locked ? LOCKED : '#f0d58a').rect(sx + sw - 1, sy, 1, 14, locked ? LOCKED : '#f0d58a');
    icon(cv, rows, pal, sx + Math.floor((sw - rows[0].length) / 2), sy + Math.floor((14 - rows.length) / 2), locked);
    text(cv, label, sx + Math.round((sw - textWidth(label)) / 2), sy + 16, locked ? LOCKED : INK);
  });
  return cv;
}
