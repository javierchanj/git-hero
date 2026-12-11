import { BODY, BLINK, HAIR, HAND, WEAPONS, CAPE, CROWN, PLASTER, PET, SPARKLE, CLOUD } from './sprites.mjs';

const DAY = 864e5;

export const CLASS_OF = {
  Warrior: ['Java', 'Kotlin', 'C#', 'Go', 'Scala', 'Swift', 'Dart', 'PHP'],
  Mage: ['Python', 'Jupyter Notebook', 'R', 'Julia', 'Haskell', 'Elixir', 'Ruby', 'MATLAB'],
  Archer: ['JavaScript', 'TypeScript', 'HTML', 'CSS', 'SCSS', 'Vue', 'Svelte', 'Astro'],
  Thief: ['C', 'C++', 'Rust', 'Assembly', 'Zig', 'Shell', 'Lua'],
};
const classOf = (lang) => Object.keys(CLASS_OF).find((c) => CLASS_OF[c].includes(lang)) ?? 'Warrior';

// stats: { login, createdAt, days: [{ date, count }] (any order), languages: { name: bytes } }
export function derive(stats, now = new Date()) {
  const days = [...stats.days].sort((a, b) => (a.date < b.date ? -1 : 1));
  const total = days.reduce((s, d) => s + d.count, 0);
  const years = (now - new Date(stats.createdAt)) / (365.25 * DAY);

  let longest = 0, run = 0, gaps = 0, zero = 0, seenActive = false;
  for (const d of days) {
    if (d.count > 0) {
      run++; longest = Math.max(longest, run);
      if (seenActive && zero > 60) gaps++;
      zero = 0; seenActive = true;
    } else { run = 0; zero++; }
  }
  if (seenActive && zero > 60) gaps++; // gone quiet right now
  // current streak: today may still be empty
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].count > 0) current++;
    else if (i === days.length - 1) continue;
    else break;
  }

  const langs = Object.entries(stats.languages ?? {}).sort((a, b) => b[1] - a[1]);
  const xp = total + Math.floor(years * 100);
  const raw = Math.sqrt(xp / 4);
  const level = Math.max(1, Math.floor(raw));
  return {
    login: stats.login, total, years, longest, current, gaps,
    topLanguage: langs[0]?.[0] ?? null,
    cls: classOf(langs[0]?.[0]),
    level, progress: level === 1 && raw < 1 ? raw : raw - level,
    tier: level < 10 ? 0 : level < 25 ? 1 : level < 50 ? 2 : 3,
  };
}

// FNV-1a: the username is the seed, so every hero is unique but stable
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const pick = (arr, seed, salt) => arr[(hash(seed + salt)) % arr.length];

const HAIR_COLORS = [['#6b4630', '#4e321f'], ['#2f2a3a', '#1d1926'], ['#ffd977', '#e8b84a'], ['#ff9ec7', '#e57aa8'], ['#b9a3ff', '#927ae6'], ['#8ee3c8', '#5cc2a4'], ['#ff9f5a', '#e07a35']];
const SKINS = ['#ffe3cc', '#f9cfae', '#e9b088', '#c98c60'];
const EYES = ['#5a3a2a', '#3a6fd8', '#3c9a5f', '#8a4fd0'];
const PETS = ['#fff4f8', '#ffc8dc', '#c9f2df', '#fff0b3'];
const OUTFITS = {
  Warrior: ['#ef6f62', '#c04a42', '#5b3b3b'],
  Mage: ['#a68bea', '#7459bf', '#3f3566'],
  Archer: ['#77c97a', '#4b9a50', '#5a4a36'],
  Thief: ['#5c6a99', '#3b4570', '#2c2f45'],
};
const TIERS = [['#c8935a', '#9c6a3c'], ['#e6edf5', '#a9b4c2'], ['#ffd54a', '#e0a92a'], ['#ff8be0', '#b56cff']];
export const TIER_NAMES = ['Wooden', 'Iron', 'Golden', 'Legendary'];

// grid -> <rect>s, merging horizontal runs of the same colour
function draw(rows, pal, x0, y0) {
  let out = '';
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const c = row[x];
      let n = 1;
      while (row[x + n] === c) n++;
      if (c !== '.' && c !== ' ' && pal[c]) out += `<rect x="${x0 + x}" y="${y0 + y}" width="${n}" height="1" fill="${pal[c]}"/>`;
      x += n;
    }
  });
  return out;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function render(stats, now = new Date()) {
  const d = derive(stats, now);
  const seed = d.login.toLowerCase();
  const [H, h] = pick(HAIR_COLORS, seed, 'hair');
  const [O, o, P] = OUTFITS[d.cls];
  const [G, g] = TIERS[d.tier];
  const pal = {
    K: '#3d2b3a', W: '#ffffff', Y: '#ffcf40', R: '#ff9aa8', M: '#c2575c',
    S: pick(SKINS, seed, 'skin'), E: pick(EYES, seed, 'eyes'), H, h, O, o, P, B: '#7a4a2e',
    G, g, C: o, s: '#f4f0e6', p: '#fff1d6', q: '#e8c79a',
  };

  const x0 = 38, y0 = 24; // hero top-left; feet land on the island at y=48
  const w = WEAPONS[d.cls];
  let hero = '';
  if (d.longest >= 30) hero += draw(CAPE, pal, x0, y0 + 16);
  hero += draw(BODY, pal, x0, y0);
  hero += `<g class="blink">${draw(BLINK, pal, x0, y0)}</g>`;
  hero += draw(pick(HAIR, seed, 'style'), pal, x0, y0 - 1);
  if (d.gaps > 0) hero += draw(PLASTER, pal, x0 + 13, y0 + 12);
  if (d.longest >= 365) hero += draw(CROWN, pal, x0 + 6, y0 - 5);
  hero += draw(w.rows, pal, x0 + HAND.x - w.at.x, y0 + HAND.y - w.at.y);

  const petPal = { ...pal, P: pick(PETS, seed, 'pet'), E: '#3d2b3a' };
  const pet = d.longest >= 100 ? `<g class="pet">${draw(PET, petPal, 62, 42)}</g>` : '';

  const sparkles = d.longest >= 7
    ? [[29, 27], [66, 24], [33, 41], [71, 35]].map(([x, y], i) =>
        `<g class="tw" style="animation-delay:${i * 0.35}s">${draw(SPARKLE, { W: d.tier === 3 ? '#ffd6f5' : '#fff6b0' }, x, y)}</g>`).join('')
    : '';

  // floating island
  let island = '';
  for (let i = 0; i < 8; i++) {
    const inset = i < 2 ? 0 : (i - 1) * 3;
    const fill = i === 0 ? '#a6eb7c' : i === 1 ? '#72cf55' : i < 6 ? '#c98d5c' : '#a06a42';
    island += `<rect x="${20 + inset}" y="${48 + i}" width="${56 - inset * 2}" height="1" fill="${fill}"/>`;
  }
  island += [[24, '#ff9ec7'], [31, '#fff6b0'], [58, '#ffffff'], [72, '#ff9ec7']]
    .map(([x, c]) => `<rect x="${x}" y="47" width="1" height="1" fill="${c}"/>`).join('');

  const clouds = [0, 1].map((i) => `<g class="cloud" style="animation-delay:-${i * 21}s">${draw(CLOUD, { W: '#ffffff', c: '#dcefff' }, 0, 6 + i * 10)}</g>`).join('');

  const barW = 25, fill = Math.max(1, Math.round(barW * d.progress));
  const title = `${d.login}: Lv.${d.level} ${TIER_NAMES[d.tier]} ${d.cls}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="12 15 72 65" width="432" height="390" shape-rendering="crispEdges" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>
.hero{animation:bob 1s steps(1) infinite}
@keyframes bob{50%{transform:translateY(1px)}}
.blink{opacity:0;animation:blink 4s steps(1) infinite}
@keyframes blink{0%{opacity:0}92%{opacity:1}96%{opacity:0}}
.pet{animation:hop .8s steps(1) infinite .2s}
@keyframes hop{50%{transform:translateY(-2px)}}
.cloud{animation:drift 42s linear infinite}
@keyframes drift{from{transform:translateX(100px)}to{transform:translateX(-20px)}}
.tw{animation:tw 1.4s steps(1) infinite}
@keyframes tw{50%{opacity:0}}
text{font:bold 4px monospace}
</style>
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe6ff"/><stop offset="1" stop-color="#fff3d6"/></linearGradient></defs>
<rect width="96" height="80" fill="url(#sky)"/>
${clouds}
${island}
${sparkles}
<g class="hero">${hero}</g>
${pet}
<rect x="18" y="58" width="60" height="7" rx="1.5" fill="#3d2b3a" opacity=".85"/>
<text x="48" y="62.9" text-anchor="middle" fill="#ffffff">${esc(d.login)}</text>
<text x="18" y="72" fill="#3d2b3a">Lv.${d.level} ${d.cls}</text>
<rect x="${78 - barW}" y="69" width="${barW}" height="3" fill="#3d2b3a"/>
<rect x="${78 - barW}" y="69" width="${fill}" height="3" fill="#ffd54a"/>
<text x="48" y="78" text-anchor="middle" fill="#7a6a78" style="font-size:3px">${TIER_NAMES[d.tier]} gear · ${d.longest}-day best streak</text>
</svg>
`;
}
