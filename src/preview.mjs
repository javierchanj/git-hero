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
    totals: { commits: Math.round(total * 0.8), prs: Math.round(total * prs), reviews: Math.round(total * reviews) }, stars,
  };
}

const at = (m) => new Date(Date.UTC(2026, m, 15));
export const SAMPLES = {
  'sprout-mage': [fake('sprout-dev', 1, 0.2, 'Python', at(3), { perDay: 1 }), at(3)],
  'iron-archer': [fake('pixel-ranger', 3, 0.85, 'TypeScript', at(6), { gap: 70, stars: 42 }), at(6)],
  'golden-thief': [fake('kernel-kat', 6, 0.97, 'Rust', at(9), { perDay: 4, stars: 310 }), at(9)],
  'epic-warrior': [fake('oldknight', 12, 1, 'Java', at(11), { perDay: 6, stars: 12800, reviews: 0.3 }), at(11)],
};

mkdirSync('examples', { recursive: true });
let html = '<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(2,800px);gap:8px">';
for (const [name, [stats, now]] of Object.entries(SAMPLES)) {
  writeFileSync(`examples/${name}.svg`, render(stats, now));
  html += `<img src="${name}.svg">`;
}
writeFileSync('examples/index.html', html);

// wardrobe sheet: every hairstyle, class and accessory at least once
import { drawHero } from './hero.mjs';
import { lookOf } from './render.mjs';
const outfits = [
  ['Warrior', { hair: 'fluffy', hairColor: 'brown', skin: 'fair', eyes: 'brown', hairAcc: 'ahoge', faceAcc: 'none', shoes: 'brown' }, 1, {}],
  ['Mage', { hair: 'long', hairColor: 'lavender', skin: 'porcelain', eyes: 'purple', hairAcc: 'star', faceAcc: 'hearts', shoes: 'pink' }, 2, { cape: true }],
  ['Archer', { hair: 'twintails', hairColor: 'pink', skin: 'fair', eyes: 'green', hairAcc: 'ribbon', faceAcc: 'none', shoes: 'white' }, 1, {}],
  ['Thief', { hair: 'spiky', hairColor: 'black', skin: 'tan', eyes: 'amber', hairAcc: 'none', faceAcc: 'star', shoes: 'black' }, 2, { plaster: true }],
  ['Warrior', { hair: 'bob', hairColor: 'blonde', skin: 'brown', eyes: 'blue', hairAcc: 'flower', faceAcc: 'glasses', shoes: 'red' }, 3, { cape: true, crown: true }],
  ['Mage', { hair: 'twintails', hairColor: 'mint', skin: 'tan', eyes: 'green', hairAcc: 'ribbon', faceAcc: 'none', shoes: 'blue' }, 0, {}],
  ['Archer', { hair: 'spiky', hairColor: 'ginger', skin: 'brown', eyes: 'brown', hairAcc: 'none', faceAcc: 'glasses', shoes: 'brown' }, 3, { cape: true }],
  ['Thief', { hair: 'long', hairColor: 'silver', skin: 'porcelain', eyes: 'blue', hairAcc: 'flower', faceAcc: 'hearts', shoes: 'white' }, 1, { crown: true }],
];
let cells = '';
outfits.forEach(([cls, choices, tier, extra], i) => {
  const look = lookOf('wardrobe', choices);
  const { canvas } = drawHero({ ...look, cls, tier, ...extra }, 0);
  cells += `<g transform="translate(${(i % 4) * 46} ${Math.floor(i / 4) * 52})">${canvas.svg()}</g>`;
});
writeFileSync('examples/wardrobe.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 184 104" width="736" height="416" shape-rendering="crispEdges">${cells}</svg>\n`);
