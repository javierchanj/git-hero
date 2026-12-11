// A tiny pixel canvas (one hex colour per pixel) and a 3x5 pixel font, used for the status window.

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const toHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
export const darken = (c, t) => mix(c, '#2a1b2e', t);
export const lighten = (c, t) => mix(c, '#ffffff', t);

export class Canvas {
  constructor(w, h) { this.w = w; this.h = h; this.px = new Array(w * h).fill(null); }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.px[y * this.w + x] : null; }
  put(x, y, c) { if (c && x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, c); return this; }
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
