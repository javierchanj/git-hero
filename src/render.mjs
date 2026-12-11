import { text, textWidth, Canvas } from './pixel.mjs';
import { ANIMS, MOVES, BODIES, SKINS, HAIR_STYLES, HAIR_COLORS, EYES, GLASSES } from './catalog.mjs';
import { layersOf, frame, FRAME } from './lpc.mjs';
import { drawStage, seasonOf, PETS, monsterFrames, GROUND } from './stage.mjs';
import { drawWindow, drawHud, fmt } from './panel.mjs';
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
  const recent = days.slice(-30).reduce((s, d) => s + d.count, 0); // the damage number: last 30 days
  const xp = total + Math.floor(years * 100);
  const raw = Math.sqrt(xp / 4);
  const level = Math.max(1, Math.floor(raw));
  const t = stats.totals ?? {};
  return {
    login: stats.login, total, recent, years, longest, current, gaps,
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
const HUD_Y = 124;
// where the target stands, relative to the hero, and which action frame lands the hit
const FIGHT = { Warrior: { gap: 22, hit: 3 }, Mage: { gap: 34, hit: 5 }, Archer: { gap: 58, hit: 9 }, Thief: { gap: 18, hit: 4 } };

// big outlined damage digits, MapleStory-style (drawn with our own font)
function damage(label) {
  const w = textWidth(label, 2) + 4, cv = new Canvas(w, 14);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) text(cv, label, 2 + dx, 2 + dy, '#5a1a00', 2);
  text(cv, label, 2, 2, '#ff9b1f', 2);
  for (let y = 2; y < 5; y++) for (let x = 0; x < w; x++) if (cv.get(x, y) === '#ff9b1f') cv.put(x, y, '#ffd24a');
  for (let y = 8; y < 12; y++) for (let x = 0; x < w; x++) if (cv.get(x, y) === '#ff9b1f') cv.put(x, y, '#f06a10');
  return fromCanvas(cv);
}

export function render(stats, now = new Date(), choices = {}) {
  const d = derive(stats, now);
  const look = lookOf(d.login, choices);
  const rand = mulberry(hash(d.login.toLowerCase()));
  const season = seasonOf(now);
  const cape = d.longest >= 30, pet = d.longest >= 100, crown = d.longest >= 365;
  const cx = 82, feet = GROUND + 1, fight = FIGHT[d.cls];

  // stage + name tag under the hero's feet
  const bg = drawStage(W, H, season, rand);
  const tag = new Canvas(W, H), name = d.login.slice(0, 20), tw = textWidth(name) + 6, tx = cx - Math.round(tw / 2), ty = feet + 2;
  tag.rect(tx + 1, ty, tw - 2, 9, '#2b1d2a').rect(tx, ty + 1, tw, 7, '#2b1d2a');
  text(tag, name, tx + 3, ty + 2, '#ffffff');
  paste(bg, fromCanvas(tag), 0, 0);

  // hero: idle, then the class move
  const layers = layersOf({ ...look, cls: d.cls, tier: d.tier, cape, crown });
  const move = MOVES[d.cls], n = ANIMS[move.action].frames;
  const raw = [frame(layers, ...move.idle), ...Array.from({ length: n }, (_, i) => frame(layers, move.action, i))].map(asImage);
  const box = bbox(...raw);
  const heroFrames = raw.map((f) => crop(f, box.x, box.y, box.w, box.h));
  const IDLE = 24, seq = [...Array(IDLE).fill(0), ...heroFrames.slice(1).map((_, i) => i + 1), 0, 0, 0, 0, 0, 0];
  const STEP = 0.1, cycle = (seq.length * STEP).toFixed(2), pct = (i) => ((i * 100) / seq.length).toFixed(2);
  const hero = animate('h', heroFrames, seq, STEP, cx - 96 + box.x, feet - 124 + box.y);
  const hit = IDLE + fight.hit;

  // the target: a slime that bobs, blinks when struck, and shows the damage
  const slime = monsterFrames('slime', 1).map((p) => crop(p.sheet, p.x, p.y, 32, 32));
  const ex = cx + fight.gap, ey = feet - 29;
  const foe = animate('m', slime, [0, 1, 2, 1], 0.2, ex, ey);
  const dmg = damage(d.recent ? fmt(d.recent) : 'MISS');
  let arrow = '';
  if (d.cls === 'Archer') {
    const from = hit - 3;
    arrow = `<g class="ar"><rect x="${cx + 10}" y="${feet - 33}" width="9" height="1" fill="#8a5a2b"/><rect x="${cx + 19}" y="${feet - 34}" width="2" height="3" fill="#d9dde6"/><rect x="${cx + 8}" y="${feet - 34}" width="2" height="3" fill="#f2f2f2"/></g>`;
    arrow += `<style>@keyframes ar{0%,${pct(from)}%{opacity:0;transform:translateX(0)}${pct(from + 0.01)}%{opacity:1;transform:translateX(0)}${pct(hit)}%{opacity:1;transform:translateX(${fight.gap - 18}px)}${pct(hit + 0.01)}%,100%{opacity:0}}.ar{animation:ar ${cycle}s linear infinite}</style>`;
  }
  const fx = `@keyframes dm{0%,${pct(hit)}%{opacity:0;transform:translateY(0)}${pct(hit + 0.01)}%{opacity:1;transform:translateY(0)}${pct(hit + 9)}%{opacity:1;transform:translateY(-10px)}${pct(hit + 12)}%,100%{opacity:0;transform:translateY(-12px)}}.dm{animation:dm ${cycle}s linear infinite}
@keyframes hit{0%,${pct(hit)}%{opacity:1}${pct(hit + 0.01)}%{opacity:.25}${pct(hit + 1)}%{opacity:1}${pct(hit + 2)}%{opacity:.25}${pct(hit + 3)}%,100%{opacity:1}}.hit{animation:hit ${cycle}s step-end infinite}`;

  // pet: follows behind the hero
  const pf = monsterFrames(look.pet, 1).map((p) => crop(p.sheet, p.x, p.y, 32, 32));
  const petSvg = pet ? animate('p', pf, [0, 0, 1, 2, 1, 0], 0.18, cx - 44, feet - (look.pet === 'slime' ? 29 : 40)) : { css: '', out: '' };

  // icons for the equipment slots, cut from the hero's own layers
  const lookAll = layersOf({ ...look, cls: d.cls, tier: d.tier, cape: true, crown: true });
  const weaponLayers = layers.filter((l) => l.def.startsWith('weapon_'));
  let weapon = asImage(frame(weaponLayers, ...move.idle));
  for (let i = 0; i < n; i++) { // the weapon reads best in whichever frame shows the most of it
    const f = asImage(frame(weaponLayers, move.action, i)), b = bbox(f), cur = bbox(weapon);
    if (b.w * b.h > cur.w * cur.h * 1.3) weapon = f;
  }
  const icons = {
    weapon,
    cape: asImage(frame(lookAll.filter((l) => l.def === 'cape_solid'), 'walk', 0)),
    pet: monsterFrames(look.pet, 2).map((p) => crop(p.sheet, p.x, p.y, 32, 32))[0],
    crown: asImage(frame(lookAll.filter((l) => l.def === 'hat_formal_crown'), 'walk', 0)),
  };
  const win = drawWindow(W, H, 174, 4, 78, 104, d, icons);
  const hud = drawHud(W, H, HUD_Y, d);

  // weather and sparkles
  const parts = [];
  const pcol = { winter: ['#ffffff', '#e8f1ff'], spring: ['#ffc2dc', '#ff9ec7'], autumn: ['#f29a4a', '#d8642f'], summer: ['#fff59a', '#fff59a'] }[season];
  for (let i = 0; i < 22; i++) {
    const x = Math.floor(rand() * 190), y = Math.floor(rand() * 110), dur = (6 + rand() * 6).toFixed(1), delay = (rand() * 12).toFixed(1);
    if (season === 'summer') { parts.push(`<rect class="tw" style="animation-delay:-${delay}s" x="${x % 170}" y="${y}" width="1" height="1" fill="${pcol[0]}"/>`); continue; }
    const s = season === 'winter' && i % 3 ? 1 : 2;
    parts.push(`<g style="animation:fall ${dur}s linear -${delay}s infinite"><rect x="${x}" y="-4" width="${s}" height="${season === 'winter' ? s : 1}" fill="${pcol[0]}"/>${s > 1 ? `<rect x="${x + 1}" y="-3" width="1" height="1" fill="${pcol[1]}"/>` : ''}</g>`);
  }
  const sparkles = d.longest >= 7
    ? [[cx - 22, feet - 52], [cx + 14, feet - 60], [cx - 18, feet - 22], [cx + 20, feet - 36]].map(([x, y], i) =>
        `<g class="tw" style="animation-delay:-${(i * 0.4).toFixed(1)}s"><rect x="${x}" y="${y + 1}" width="3" height="1" fill="#fff7c2"/><rect x="${x + 1}" y="${y}" width="1" height="3" fill="#fff7c2"/></g>`).join('')
    : '';

  const title = `${d.login}: Lv.${d.level} ${TIER_NAMES[d.tier]} ${d.cls}, ${d.longest}-day best streak`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * SCALE}" height="${H * SCALE}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<desc>Made with git-hero (github.com/javierchanj/git-hero). Character and monster art from the Liberated Pixel Cup (LPC) by its contributors, CC-BY-SA 3.0 / GPL 3.0; tiles by Kenney (CC0). Full credits in the git-hero repository: assets/lpc/CREDITS.md, assets/lpc-base/CREDITS.TXT, assets/kenney/License.txt.</desc>
<style>
@keyframes fall{from{transform:translate(0,0)}to{transform:translate(-18px,${HUD_Y + 8}px)}}
@keyframes tw{0%{opacity:1}50%{opacity:0}}
.tw{animation:tw 1.6s step-end infinite}
${fx}
${hero.css}${foe.css}${petSvg.css}</style>
${img(bg, 0, 0)}
${sparkles}
<g class="hit">${foe.out}</g>
${petSvg.out}
${hero.out}
${arrow}
${img(dmg, ex + 16 - Math.round(dmg.width / 2), ey - 10, 'class="dm" ')}
${parts.join('')}
${img(win, 0, 0)}
${img(hud, 0, 0)}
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
