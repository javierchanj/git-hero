// UI: the stat window (stats + equipment) and the HUD bar along the bottom.
import { Canvas, darken, lighten, text, textWidth } from './pixel.mjs';
import { image, bbox, fromCanvas, paste } from './raster.mjs';

const INK = '#3b2433', MUTED = '#9a8aa0', PAPER = '#fffaf0', LOCKED = '#d8d0de';
export const ACCENT = { Warrior: '#c4483f', Mage: '#7257c4', Archer: '#4d9a4a', Thief: '#4a4f6a' };
export const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(n));
const TIERS = ['WOODEN', 'IRON', 'GOLDEN', 'EPIC'];

function bar(cv, x, y, w, frac, fill, label, back = '#3a2c40') {
  cv.rect(x, y, w, 7, '#1d1622').rect(x + 1, y + 1, w - 2, 5, back);
  const fw = Math.round((w - 2) * Math.max(0, Math.min(1, frac)));
  if (fw > 0) cv.rect(x + 1, y + 1, fw, 5, fill).rect(x + 1, y + 1, fw, 1, lighten(fill, 0.5)).rect(x + 1, y + 5, fw, 1, darken(fill, 0.2));
  text(cv, label, x + Math.round((w - textWidth(label)) / 2), y + 1, '#ffffff');
}

// shrink a sprite by an integer factor (nearest pixel) so it fits a slot
function fit(img, w, h) {
  const b = bbox(img), k = Math.max(1, Math.ceil(Math.max(b.w / w, b.h / h)));
  const out = image(Math.ceil(b.w / k), Math.ceil(b.h / k));
  for (let y = 0; y < out.height; y++) for (let x = 0; x < out.width; x++) {
    const si = ((b.y + y * k) * img.width + b.x + x * k) * 4;
    out.data.set(img.data.subarray(si, si + 4), (y * out.width + x) * 4);
  }
  return out;
}
const greyed = (img) => { const o = image(img.width, img.height); for (let i = 3; i < img.data.length; i += 4) if (img.data[i]) o.data.set([216, 208, 222, 255], i - 3); return o; };

// The stat window. d: derive(...) output; icons: { weapon, cape, pet, crown } RGBA sprites.
export function drawWindow(W, H, x0, y0, w, h, d, icons) {
  const cv = new Canvas(W, H), accent = ACCENT[d.cls], right = x0 + w - 4;
  cv.rect(x0 + 1, y0, w - 2, h, INK).rect(x0, y0 + 1, w, h - 2, INK).rect(x0 + 1, y0 + 1, w - 2, h - 2, PAPER);
  cv.rect(x0 + 1, y0 + 1, w - 2, 9, accent).rect(x0 + 1, y0 + 1, w - 2, 1, lighten(accent, 0.35)).rect(x0 + 1, y0 + 10, w - 2, 1, darken(accent, 0.3));
  text(cv, 'STAT', x0 + 4, y0 + 3, '#ffffff');
  for (let i = 0; i < 3; i++) cv.rect(right - 2 - i * 4, y0 + 4, 2, 3, lighten(accent, 0.6));

  text(cv, d.cls, x0 + 4, y0 + 14, darken(accent, 0.1));
  text(cv, TIERS[d.tier], right - textWidth(TIERS[d.tier]), y0 + 14, MUTED);
  for (let x = x0 + 4; x < right; x += 2) cv.put(x, y0 + 22, LOCKED);
  [['STR', 'COMMITS', d.str], ['DEX', 'PRS', d.dex], ['INT', 'REVIEWS', d.int], ['LUK', 'STARS', d.luk]].forEach(([k, label, v], i) => {
    const y = y0 + 26 + i * 8, s = fmt(v);
    text(cv, k, x0 + 4, y, darken(accent, 0.1));
    text(cv, label, x0 + 19, y, MUTED);
    text(cv, s, right - textWidth(s), y, INK);
  });
  for (let x = x0 + 4; x < right; x += 2) cv.put(x, y0 + 60, LOCKED);

  const slots = [['weapon', ['WOOD', 'IRON', 'GOLD', 'EPIC'][d.tier], false], ['cape', '30D', d.longest < 30], ['pet', '100D', d.longest < 100], ['crown', '365D', d.longest < 365]];
  const sw = 16, sh = 22, gap = Math.floor((w - 8 - sw * 4) / 3), placed = [];
  slots.forEach(([key, label, locked], i) => {
    const sx = x0 + 4 + i * (sw + gap), sy = y0 + 64;
    cv.rect(sx, sy, sw, sh, locked ? LOCKED : '#f0d58a').rect(sx + 1, sy + 1, sw - 2, sh - 2, locked ? '#f3eff6' : '#fff4d1');
    text(cv, label, sx + Math.round((sw - textWidth(label)) / 2), sy + sh + 2, locked ? LOCKED : INK);
    placed.push({ key, locked, sx, sy });
  });
  const next = slots.find(([, , locked]) => locked);
  const hint = next ? `NEXT: ${next[0].toUpperCase()} ${next[1]}` : 'ALL GEAR GET!';
  text(cv, hint, x0 + Math.round((w - textWidth(hint)) / 2), y0 + h - 8, MUTED);

  const out = fromCanvas(cv);
  for (const { key, locked, sx, sy } of placed) {
    if (!icons[key]) continue;
    let ic = fit(icons[key], sw - 4, sh - 4);
    if (locked) ic = greyed(ic);
    paste(out, ic, sx + Math.floor((sw - ic.width) / 2), sy + Math.floor((sh - ic.height) / 2));
  }
  return out;
}

// The HUD bar: level, name, HP (= streak) and EXP.
export function drawHud(W, H, y0, d) {
  const cv = new Canvas(W, H), h = H - y0;
  cv.rect(0, y0, W, h, '#2b2533').rect(0, y0, W, 1, '#4a4058').rect(0, y0 + 1, W, 1, '#3a3245');
  // level badge
  cv.rect(3, y0 + 3, 36, h - 6, '#1d1622');
  text(cv, 'LV.', 6, y0 + 9, '#ffd54a');
  text(cv, d.level, 18, y0 + 5, '#ffd54a', 2);
  const name = d.login.length > 16 ? d.login.slice(0, 15) + '.' : d.login;
  text(cv, name, 44, y0 + 5, '#ffffff');
  text(cv, `${d.cls} · ${Math.max(0, Math.floor(d.years))} YRS`.replace('·', '-'), 44, y0 + 13, '#a89cb4');
  const bx = 116, bw = W - bx - 6;
  text(cv, 'HP', bx, y0 + 5, '#ff8fa6');
  bar(cv, bx + 14, y0 + 4, bw - 14, d.longest ? d.current / d.longest : 0, '#d8304f', (d.longest >= 1000 ? '' : 'STREAK ') + `${fmt(d.current)}/${fmt(d.longest)}`);
  text(cv, 'EXP', bx, y0 + 13, '#ffe27a');
  bar(cv, bx + 14, y0 + 12, bw - 14, d.progress, '#c98a10', `${(d.progress * 100).toFixed(1)}%`);
  return fromCanvas(cv);
}
