import { Canvas, text, textWidth } from './pixel.mjs';
import { drawHero, HAIR_STYLES, PALETTES, HAIR_ACCESSORIES, FACE_ACCESSORIES, SHOES } from './hero.mjs';
import { rng, seasonOf, seasonPalette, drawBackdrop, drawCloud, drawIsland, drawProps, drawPet, PET_KINDS } from './scene.mjs';
import { drawPanel } from './panel.mjs';

const DAY = 864e5;

export const CLASS_OF = {
  Warrior: ['Java', 'Kotlin', 'C#', 'Go', 'Scala', 'Swift', 'Dart', 'PHP', 'Objective-C'],
  Mage: ['Python', 'Jupyter Notebook', 'R', 'Julia', 'Haskell', 'Elixir', 'Ruby', 'MATLAB', 'OCaml', 'Clojure'],
  Archer: ['JavaScript', 'TypeScript', 'HTML', 'CSS', 'SCSS', 'Vue', 'Svelte', 'Astro', 'MDX'],
  Thief: ['C', 'C++', 'Rust', 'Assembly', 'Zig', 'Shell', 'Lua', 'Nix', 'Dockerfile', 'HCL'],
};
const classOf = (lang) => Object.keys(CLASS_OF).find((c) => CLASS_OF[c].includes(lang)) ?? 'Warrior';
export const TIER_NAMES = ['Wooden', 'Iron', 'Golden', 'Epic'];

// stats: { login, createdAt, days: [{ date, count }], languages: { name: bytes },
//          totals?: { commits, prs, reviews, issues }, stars? }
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
  let current = 0; // today may still be empty
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].count > 0) current++;
    else if (i === days.length - 1) continue;
    else break;
  }

  const langs = Object.entries(stats.languages ?? {}).sort((a, b) => b[1] - a[1]);
  const xp = total + Math.floor(years * 100);
  const raw = Math.sqrt(xp / 4);
  const level = Math.max(1, Math.floor(raw));
  const t = stats.totals ?? {};
  return {
    login: stats.login, total, years, longest, current, gaps,
    topLanguage: langs[0]?.[0] ?? null,
    cls: classOf(langs[0]?.[0]),
    level, progress: raw < 1 ? raw : raw - level,
    tier: level < 10 ? 0 : level < 25 ? 1 : level < 50 ? 2 : 3,
    // private contributions can't be split by type, so STR is everything that isn't a PR, review or issue
    str: Math.max(0, total - (t.prs ?? 0) - (t.reviews ?? 0) - (t.issues ?? 0)), dex: t.prs ?? 0, int: t.reviews ?? 0, luk: stats.stars ?? 0,
  };
}

// FNV-1a: the username is the seed, so every hero looks different but never changes look
export const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const pick = (arr, seed, salt) => arr[hash(seed + ':' + salt) % arr.length];

export const PET_COLORS = { snow: '#fff4f8', peach: '#ffc8dc', mint: '#c9f2df', butter: '#fff0b3', lilac: '#d9ccff' };

// What can be chosen (character creation). Every option is also picked from the username when not given.
export const WARDROBE = {
  hair: HAIR_STYLES, hairColor: Object.keys(PALETTES.hair), skin: Object.keys(PALETTES.skin), eyes: Object.keys(PALETTES.eyes),
  hairAcc: HAIR_ACCESSORIES, faceAcc: FACE_ACCESSORIES, shoes: Object.keys(SHOES), petColor: Object.keys(PET_COLORS), petKind: PET_KINDS,
};

// choices: { hair: 'long', hairColor: 'pink', ... } (names from WARDROBE); anything unset comes from the seed
export function lookOf(login, choices = {}) {
  const seed = login.toLowerCase();
  const name = {};
  for (const [k, options] of Object.entries(WARDROBE)) {
    const want = choices[k];
    if (want && !options.includes(want)) throw new Error(`unknown ${k} "${want}"; pick one of: ${options.join(', ')}`);
    name[k] = want || pick(options, seed, k);
  }
  return {
    ...name,
    hairColor: PALETTES.hair[name.hairColor], skin: PALETTES.skin[name.skin], eyes: PALETTES.eyes[name.eyes],
    shoes: SHOES[name.shoes], petColor: PET_COLORS[name.petColor], names: name,
  };
}

// frame sequences, one step = STEP seconds
const STEP = 0.45;
const HERO_SEQ = [0, 1, 0, 1, 0, 1, 2, 1];
const PET_SEQ = [0, 1, 0, 0, 1, 0, 2, 0];
function frames(name, seq, svgs, x, y) {
  let css = '', out = '';
  svgs.forEach((s, f) => {
    if (!seq.includes(f)) return;
    css += `@keyframes ${name}${f}{${seq.map((v, i) => `${(i * 100) / seq.length}%{opacity:${v === f ? 1 : 0}}`).join('')}}\n`;
    css += `.${name}${f}{animation:${name}${f} ${seq.length * STEP}s step-end infinite}\n`;
    out += `<g class="${name}${f}" transform="translate(${x} ${y})">${s}</g>`;
  });
  return { css, out };
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const W = 200, H = 124;

export function render(stats, now = new Date(), choices = {}) {
  const d = derive(stats, now);
  const look = lookOf(d.login, choices);
  const rand = rng(hash(d.login.toLowerCase()));
  const season = seasonOf(now);
  const S = seasonPalette(season);
  // the world is drawn at 2x behind a 1x UI, so the hero is the star of the card
  const WW = W / 2, WH = H / 2, cx = 28, top = 50;

  // static world
  const bg = drawBackdrop(WW, WH, season, rand);
  const island = drawIsland(WW, WH, cx, top, 23, season, rand, 12);
  drawProps(island, cx, top, season, rand);

  // clouds drift behind the island
  const clouds = [[4, 60, 0, 1], [14, 85, 30, 2], [1, 110, 70, 2]].map(([y, dur, delay, scale]) =>
    `<g style="animation:drift ${dur}s linear -${delay}s infinite"><g transform="translate(0 ${y})">${drawCloud(scale).svg()}</g></g>`).join('');

  // weather
  const particles = [];
  for (let i = 0; i < 18; i++) {
    const x = Math.floor(rand() * (WW + 20)), dur = 7 + rand() * 6, delay = rand() * 13;
    const [c1, c2] = S.particle;
    if (season === 'summer') { // fireflies twinkle instead of falling
      const y = 20 + Math.floor(rand() * 30);
      particles.push(`<rect class="tw" style="animation-delay:-${delay.toFixed(2)}s" x="${x % 58}" y="${y}" width="1" height="1" fill="${c1}"/>`);
      continue;
    }
    const shape = season === 'winter'
      ? (i % 3 ? `<rect x="${x}" y="0" width="1" height="1" fill="${c1}"/>` : `<rect x="${x - 1}" y="1" width="3" height="1" fill="${c1}"/><rect x="${x}" y="0" width="1" height="3" fill="${c1}"/>`)
      : `<rect x="${x}" y="0" width="2" height="1" fill="${c1}"/><rect x="${x + 1}" y="1" width="1" height="1" fill="${c2}"/>`;
    particles.push(`<g style="animation:fall ${dur.toFixed(1)}s linear -${delay.toFixed(1)}s infinite">${shape}</g>`);
  }

  // hero + pet
  const opts = { ...look, cls: d.cls, tier: d.tier, cape: d.longest >= 30, crown: d.longest >= 365, plaster: d.gaps > 0 };
  const heroFrames = [0, 1, 2].map((f) => drawHero(opts, f));
  const { feet } = heroFrames[0];
  const hero = frames('h', HERO_SEQ, heroFrames.map((h) => h.canvas.svg()), cx - 4 - feet.x, top - feet.y);
  const pet = d.longest >= 100
    ? frames('p', PET_SEQ, [0, 1, 2].map((f) => drawPet(look.petColor, look.petKind, f).svg()), cx + 9, top - 14)
    : { css: '', out: '' };

  // sparkles around a hero with a 7+ day best streak
  const sparkles = d.longest >= 7
    ? [[cx - 24, top - 34], [cx + 14, top - 42], [cx - 20, top - 16], [cx + 20, top - 26]].map(([x, y], i) =>
        `<g class="tw" style="animation-delay:-${(i * 0.4).toFixed(1)}s"><rect x="${x}" y="${y + 1}" width="3" height="1" fill="#fff7c2"/><rect x="${x + 1}" y="${y}" width="1" height="3" fill="#fff7c2"/></g>`).join('')
    : '';

  // name tag under the feet
  const tag = new Canvas(W, H);
  const tw = textWidth(d.login.slice(0, 20)) + 6, tx = cx * 2 - 2 - Math.round(tw / 2), ty = top * 2 + 3;
  tag.rect(tx + 1, ty, tw - 2, 9, '#3b2433').rect(tx, ty + 1, tw, 7, '#3b2433');
  text(tag, d.login.slice(0, 20), tx + 3, ty + 2, '#ffffff');

  const panel = drawPanel(W, H, 118, 4, 78, 116, d, look);
  const title = `${d.login}: Lv.${d.level} ${TIER_NAMES[d.tier]} ${d.cls}, ${d.longest}-day best streak`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 4}" height="${H * 4}" shape-rendering="crispEdges" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>
@keyframes drift{from{transform:translateX(${WW + 10}px)}to{transform:translateX(-40px)}}
@keyframes fall{from{transform:translate(0,-4px)}to{transform:translate(-14px,${WH + 4}px)}}
@keyframes tw{0%{opacity:1}50%{opacity:0}}
.tw{animation:tw 1.6s step-end infinite}
${hero.css}${pet.css}</style>
<g transform="scale(2)">
<g>${bg.svg()}</g>
${clouds}
<g>${island.svg()}</g>
${sparkles}
${hero.out}
${pet.out}
${particles.join('')}
</g>
<g>${tag.svg()}</g>
<g>${panel.svg()}</g>
</svg>
`;
}
