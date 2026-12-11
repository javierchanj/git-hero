// Renders sample heroes into examples/ so you can eyeball the art: `node src/preview.mjs`
import { mkdirSync, writeFileSync } from 'node:fs';
import { render } from './render.mjs';

const now = new Date('2026-12-11');
// fake history: `n` days, active with probability `p`, a gap of `gap` days in the middle
function fake(login, years, p, lang, gap = 0, perDay = 3) {
  const days = [];
  for (let i = 365 * years; i >= 0; i--) {
    const date = new Date(now - i * 864e5).toISOString().slice(0, 10);
    const inGap = gap && i > 200 && i < 200 + gap;
    const r = Math.abs(Math.sin(i * 12.9898 + login.length) * 43758.5453) % 1;
    days.push({ date, count: !inGap && r < p ? perDay : 0 });
  }
  return { login, createdAt: new Date(now - years * 365 * 864e5).toISOString(), days, languages: { [lang]: 1 } };
}

const samples = {
  newbie: fake('sprout-dev', 1, 0.15, 'Python', 0, 1),
  archer: fake('javierchanj', 3, 0.5, 'TypeScript', 90),
  thief: fake('kernel-kat', 5, 0.8, 'Rust'),
  legend: fake('oldwizard', 12, 1, 'Java', 0, 6),
};
mkdirSync('examples', { recursive: true });
let html = '<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(2,432px);gap:8px">';
for (const [name, s] of Object.entries(samples)) {
  writeFileSync(`examples/${name}.svg`, render(s, now));
  html += `<img src="${name}.svg">`;
}
writeFileSync('examples/index.html', html);
