// Renders sample heroes into examples/ so you can eyeball the art: `npm run preview`
import { mkdirSync, writeFileSync } from 'node:fs';
import { render } from './render.mjs';

// fake history: active with probability p, an optional quiet gap, perDay contributions
function fake(login, years, p, lang, now, { gap = 0, perDay = 3, prs = 0.1, reviews = 0.05, stars = 0 } = {}) {
  const days = [];
  for (let i = Math.round(365 * years); i >= 0; i--) {
    const date = new Date(now - i * 864e5).toISOString().slice(0, 10);
    const inGap = gap && i > 120 && i < 120 + gap;
    const r = Math.abs(Math.sin(i * 12.9898 + login.length) * 43758.5453) % 1;
    days.push({ date, count: !inGap && r < p ? perDay : 0 });
  }
  const total = days.reduce((s, d) => s + d.count, 0);
  return {
    login, createdAt: new Date(now - years * 365 * 864e5).toISOString(), days, languages: { [lang]: 1 },
    totals: { prs: Math.round(total * prs), reviews: Math.round(total * reviews) }, stars,
  };
}

const at = (m) => new Date(Date.UTC(2026, m, 15));
export const SAMPLES = {
  'sprout-mage': [fake('sprout-dev', 1, 0.2, 'Python', at(3), { perDay: 1 }), at(3), { body: 'female', hair: 'pigtails', hairColor: 'pink' }],
  'iron-archer': [fake('pixel-ranger', 3, 0.85, 'TypeScript', at(6), { gap: 70, stars: 42 }), at(6), { body: 'male', hair: 'messy1', hairColor: 'blonde' }],
  'golden-thief': [fake('kernel-kat', 6, 0.97, 'Rust', at(9), { perDay: 4, stars: 310 }), at(9), { body: 'female', hair: 'ponytail', hairColor: 'black', pet: 'bat' }],
  'epic-warrior': [fake('oldknight', 12, 1, 'Java', at(11), { perDay: 6, stars: 12800, reviews: 0.3 }), at(11), { body: 'male', hair: 'spiked', hairColor: 'platinum', pet: 'slime' }],
};

mkdirSync('examples', { recursive: true });
let html = '<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(2,768px);gap:8px">';
for (const [name, [stats, now, choices]] of Object.entries(SAMPLES)) {
  writeFileSync(`examples/${name}.svg`, render(stats, now, choices));
  html += `<img src="${name}.svg">`;
}
writeFileSync('examples/index.html', html);

// wardrobe sheet: a spread of bodies, hairstyles, classes and gear
import { layersOf, frame, FRAME } from './lpc.mjs';
import { image, crop, paste } from './raster.mjs';
import { encodePng } from './png.mjs';
const dressed = [
  ['Warrior', 0, { body: 'male', skin: 'amber', hair: 'messy1', hairColor: 'dark brown', eyes: 'brown' }, {}],
  ['Mage', 1, { body: 'female', skin: 'light', hair: 'long', hairColor: 'violet', eyes: 'purple' }, {}],
  ['Archer', 2, { body: 'female', skin: 'olive', hair: 'pigtails', hairColor: 'pink', eyes: 'green' }, { cape: true }],
  ['Thief', 1, { body: 'male', skin: 'bronze', hair: 'spiked', hairColor: 'black', eyes: 'gray', glasses: 'round' }, {}],
  ['Warrior', 3, { body: 'female', skin: 'light', hair: 'ponytail', hairColor: 'ginger', eyes: 'blue' }, { cape: true, crown: true }],
  ['Mage', 3, { body: 'male', skin: 'brown', hair: 'curly_short', hairColor: 'platinum', eyes: 'blue' }, { cape: true }],
  ['Archer', 0, { body: 'male', skin: 'light', hair: 'bob', hairColor: 'blonde', eyes: 'green' }, {}],
  ['Thief', 3, { body: 'female', skin: 'black', hair: 'princess', hairColor: 'rose', eyes: 'brown' }, { cape: true, crown: true }],
];
const sheet = image(8 * 56, 64);
dressed.forEach(([cls, tier, look, extra], i) => {
  const px = frame(layersOf({ glasses: 'none', ...look, cls, tier, ...extra }), cls === 'Archer' ? 'shoot' : 'walk', 0);
  paste(sheet, crop({ width: FRAME, height: FRAME, data: px }, 68, 64, 56, 64), i * 56, 0);
});
writeFileSync('examples/wardrobe.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sheet.width} ${sheet.height}" width="${sheet.width * 2}" height="${sheet.height * 2}"><image width="${sheet.width}" height="${sheet.height}" style="image-rendering:pixelated" href="data:image/png;base64,${encodePng(sheet).toString('base64')}"/></svg>\n`);
