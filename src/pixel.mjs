// A tiny pixel canvas: draw text-grid sprites, auto-outline them, export merged SVG rects.

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const toHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
export const darken = (c, t) => mix(c, '#2a1b2e', t);
export const lighten = (c, t) => mix(c, '#ffffff', t);

export const mirror = (half) => half.map((r) => r + [...r].reverse().join(''));
export const flip = (rows) => rows.map((r) => [...r].reverse().join(''));

export class Canvas {
  constructor(w, h) { this.w = w; this.h = h; this.px = new Array(w * h).fill(null); }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.px[y * this.w + x] : null; }
  put(x, y, c) { if (c && x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, c); return this; }

  // rows: array of strings, pal: char -> colour. Chars missing from pal are transparent.
  sprite(rows, pal, x0, y0) {
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) this.put(x0 + x, y0 + y, pal[r[x]]); });
    return this;
  }

  // Draw `fn` on its own layer, give that layer a soft coloured outline, then paste it on top.
  // Outlining each part separately is what draws the lines between hair, face, arms and body.
  layer(fn, outline = 0.62) {
    const l = new Canvas(this.w, this.h);
    fn(l);
    if (outline) l.outline(outline);
    return this.paste(l);
  }

  outline(t) {
    const src = this.px.slice();
    const at = (x, y) => (x >= 0 && y >= 0 && x < this.w && y < this.h ? src[y * this.w + x] : null);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (src[y * this.w + x]) continue;
      const n = at(x, y + 1) ?? at(x, y - 1) ?? at(x - 1, y) ?? at(x + 1, y);
      if (n) this.px[y * this.w + x] = darken(n, t);
    }
    return this;
  }

  paste(o, dx = 0, dy = 0) {
    for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) this.put(x + dx, y + dy, o.px[y * o.w + x]);
    return this;
  }

  // greedy rectangles (grow right, then down), one <path> per colour: keeps the SVG small
  svg(ox = 0, oy = 0) {
    const done = new Uint8Array(this.w * this.h), paths = new Map();
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const i = y * this.w + x, c = this.px[i];
      if (!c || done[i]) continue;
      let w = 1;
      while (x + w < this.w && !done[i + w] && this.px[i + w] === c) w++;
      let h = 1;
      grow: while (y + h < this.h) {
        for (let k = 0; k < w; k++) { const j = (y + h) * this.w + x + k; if (done[j] || this.px[j] !== c) break grow; }
        h++;
      }
      for (let r = 0; r < h; r++) done.fill(1, (y + r) * this.w + x, (y + r) * this.w + x + w);
      paths.set(c, (paths.get(c) ?? '') + `M${x + ox} ${y + oy}h${w}v${h}h-${w}z`);
    }
    let s = '';
    for (const [c, d] of paths) s += `<path fill="${c}" d="${d}"/>`;
    return s;
  }
}

// 3x5 pixel font (uppercase; lowercase is drawn as uppercase)
const GLYPHS = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
  9: '111101111001110', '-': '000000111000000', '.': '000000000000010', ':': '000010000010000', '/': '001001010100100',
  '%': '101001010100101', '+': '000010111010000', '(': '010100100100010', ')': '010001001001010', '!': '010010010000010',
  '?': '110001010000010', "'": '010010000000000', '_': '000000000000111', '#': '101111101111101', ' ': '000000000000000',
};
export const textWidth = (s, scale = 1) => Math.max(0, String(s).length * 4 - 1) * scale;
export function text(cv, s, x, y, color, scale = 1) {
  [...String(s).toUpperCase()].forEach((ch, i) => {
    const g = GLYPHS[ch] ?? GLYPHS['?'];
    for (let k = 0; k < 15; k++) if (g[k] === '1') cv.rect(x + (i * 4 + (k % 3)) * scale, y + Math.floor(k / 3) * scale, scale, scale, color);
  });
}
