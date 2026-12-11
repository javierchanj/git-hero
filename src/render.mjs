import { text, textWidth, Canvas } from './pixel.mjs';
import { ANIMS, MOVES, BODIES, SKINS, HAIR_STYLES, HAIR_COLORS, EYES, GLASSES } from './catalog.mjs';
import { layersOf, frame, FRAME } from './lpc.mjs';
import { drawMap, seasonOf, PETS, petFrames } from './map.mjs';
import { drawPanel } from './panel.mjs';
import { image, blit, crop, bbox, paste, fromCanvas } from './raster.mjs';
import { encodePng } from './png.mjs';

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

// character creation: every option can be chosen; anything left out is picked from the username
export const WARDROBE = { body: BODIES, skin: SKINS, hair: HAIR_STYLES, hairColor: HAIR_COLORS, eyes: EYES, glasses: GLASSES, pet: PETS };
export function lookOf(login, choices = {}) {
  const seed = login.toLowerCase(), look = {};
  for (const [k, options] of Object.entries(WARDROBE)) {
    const want = choices[k];
    if (want && !options.includes(want)) throw new Error(`unknown ${k} "${want}"; pick one of: ${options.join(', ')}`);
    look[k] = want || (k === 'glasses' ? (hash(seed + ':glasses') % 5 === 0 ? 'round' : 'none') : pick(options, seed, k));
  }
  return look;
}

const uri = (img) => 'data:image/png;base64,' + encodePng(img).toString('base64');
const img = (im, x, y, extra = '') => `<image x="${x}" y="${y}" width="${im.width}" height="${im.height}" style="image-rendering:pixelated" ${extra}href="${uri(im)}"/>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const asImage = (px) => ({ width: FRAME, height: FRAME, data: px });

// frame sequence -> one <image> per distinct frame, shown in turn by step-end opacity keyframes
function animate(name, frames, seq, step, x, y) {
  let css = '', out = '';
  frames.forEach((im, f) => {
    const steps = seq.map((v) => (v === f ? 1 : 0));
    if (!steps.includes(1)) return;
    const kf = steps.map((v, i) => (i && v === steps[i - 1] ? '' : `${((i * 100) / seq.length).toFixed(3)}%{opacity:${v}}`)).join('');
    css += `@keyframes ${name}${f}{${kf}}.${name}${f}{animation:${name}${f} ${(seq.length * step).toFixed(2)}s step-end infinite}\n`;
    out += img(im, x, y, `class="${name}${f}" `);
  });
  return { css, out };
}

export const W = 256, H = 144, SCALE = 3;

export function render(stats, now = new Date(), choices = {}) {
  const d = derive(stats, now);
  const look = lookOf(d.login, choices);
  const rand = mulberry(hash(d.login.toLowerCase()));
  const season = seasonOf(now);
  const cape = d.longest >= 30, pet = d.longest >= 100, crown = d.longest >= 365;

  // world + name tag
  const bg = drawMap(W, H, season, rand);
  const cx = 80, feet = 118;
  const tag = new Canvas(W, H), name = d.login.slice(0, 20), tw = textWidth(name) + 6, tx = cx - Math.round(tw / 2), ty = feet + 5;
  tag.rect(tx + 1, ty, tw - 2, 9, '#2b1d2a').rect(tx, ty + 1, tw, 7, '#2b1d2a');
  text(tag, name, tx + 3, ty + 2, '#ffffff');
  paste(bg, fromCanvas(tag), 0, 0);

  // hero: idle pose, then the class move
  const layers = layersOf({ ...look, cls: d.cls, tier: d.tier, cape, crown });
  const move = MOVES[d.cls];
  const raw = [frame(layers, ...move.idle), ...Array.from({ length: ANIMS[move.action].frames }, (_, i) => frame(layers, move.action, i))].map(asImage);
  const box = bbox(...raw);
  const heroFrames = raw.map((f) => crop(f, box.x, box.y, box.w, box.h));
  const IDLE = 26, seq = [...Array(IDLE).fill(0), ...heroFrames.slice(1).map((_, i) => i + 1), 0, 0];
  // the 64px character stands in the middle of the 192px frame with its feet at y=124
  const hero = animate('h', heroFrames, seq, 0.1, cx - 96 + box.x, feet - 124 + box.y);

  // pet
  let petSvg = { css: '', out: '' }, petIcon;
  const pf = petFrames(look.pet).map((p) => crop(p.sheet, p.x, p.y, 32, 32));
  petIcon = pf[0];
  if (pet) petSvg = animate('p', pf, [0, 0, 1, 2, 1, 0], 0.18, cx + 22, feet - 30);

  // icons for the equipment slots, cut from the hero's own layers
  const only = (pred) => asImage(frame(layers.filter(pred), ...move.idle));
  const lookAll = layersOf({ ...look, cls: d.cls, tier: d.tier, cape: true, crown: true });
  const icons = {
    weapon: only((l) => l.def.startsWith('weapon_')),
    cape: asImage(frame(lookAll.filter((l) => l.def === 'cape_solid'), 'walk', 0)),
    pet: petIcon,
    crown: asImage(frame(lookAll.filter((l) => l.def === 'hat_formal_crown'), 'walk', 0)),
  };
  // the weapon is easiest to read in whichever frame shows the most of it
  const weaponLayers = layers.filter((l) => l.def.startsWith('weapon_'));
  for (let i = 0; i < ANIMS[move.action].frames; i++) {
    const f = asImage(frame(weaponLayers, move.action, i)), b = bbox(f), cur = bbox(icons.weapon);
    if (b.w * b.h > cur.w * cur.h * 1.3) icons.weapon = f;
  }
  const panel = drawPanel(W, H, 166, 4, 86, 136, d, icons);

  // weather and sparkles
  const parts = [];
  const pcol = { winter: ['#ffffff', '#e8f1ff'], spring: ['#ffc2dc', '#ff9ec7'], autumn: ['#f29a4a', '#d8642f'], summer: ['#fff59a', '#fff59a'] }[season];
  for (let i = 0; i < 22; i++) {
    const x = Math.floor(rand() * 190), y = Math.floor(rand() * 140), dur = (6 + rand() * 6).toFixed(1), delay = (rand() * 12).toFixed(1);
    if (season === 'summer') { parts.push(`<rect class="tw" style="animation-delay:-${delay}s" x="${x % 160}" y="${y}" width="1" height="1" fill="${pcol[0]}"/>`); continue; }
    const s = season === 'winter' && i % 3 ? 1 : 2;
    parts.push(`<g style="animation:fall ${dur}s linear -${delay}s infinite"><rect x="${x}" y="-4" width="${s}" height="${season === 'winter' ? s : 1}" fill="${pcol[0]}"/>${s > 1 ? `<rect x="${x + 1}" y="-3" width="1" height="1" fill="${pcol[1]}"/>` : ''}</g>`);
  }
  const sparkles = d.longest >= 7
    ? [[cx - 24, feet - 52], [cx + 18, feet - 60], [cx - 20, feet - 24], [cx + 24, feet - 36]].map(([x, y], i) =>
        `<g class="tw" style="animation-delay:-${(i * 0.4).toFixed(1)}s"><rect x="${x}" y="${y + 1}" width="3" height="1" fill="#fff7c2"/><rect x="${x + 1}" y="${y}" width="1" height="3" fill="#fff7c2"/></g>`).join('')
    : '';

  const title = `${d.login}: Lv.${d.level} ${TIER_NAMES[d.tier]} ${d.cls}, ${d.longest}-day best streak`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * SCALE}" height="${H * SCALE}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<desc>Made with git-hero (github.com/javierchanj/git-hero). Character and tile art from the Liberated Pixel Cup (LPC) by its contributors, CC-BY-SA 3.0 / GPL 3.0; full credits in the git-hero repository, assets/lpc/CREDITS.md and assets/lpc-base/CREDITS.TXT.</desc>
<style>
@keyframes fall{from{transform:translate(0,0)}to{transform:translate(-18px,${H + 8}px)}}
@keyframes tw{0%{opacity:1}50%{opacity:0}}
.tw{animation:tw 1.6s step-end infinite}
${hero.css}${petSvg.css}</style>
${img(bg, 0, 0)}
${sparkles}
${hero.out}
${petSvg.out}
${parts.join('')}
${img(panel, 0, 0)}
</svg>
`;
}

function mulberry(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
