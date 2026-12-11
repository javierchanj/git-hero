// Downloads the LPC sheets git-hero uses, keeps only the facing-right rows, and writes
// assets/lpc/manifest.json + CREDITS.md. Run once by maintainers: `node scripts/fetch-lpc.mjs`
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { decodePng, encodePng } from '../src/png.mjs';
import { everything, SOURCE_ROWS, CUSTOM, CUSTOM_ROW } from '../src/catalog.mjs';

const REPO = 'https://raw.githubusercontent.com/sanderfrenken/Universal-LPC-Spritesheet-Character-Generator/master';
const OUT = new URL('../assets/lpc/', import.meta.url).pathname;
const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return Buffer.from(await r.arrayBuffer()); };

const manifest = {}, credits = new Map(), missing = [];
for (const [def, variants] of everything()) {
  const d = JSON.parse(await get(`${REPO}/sheet_definitions/${def}.json`));
  const layers = Object.entries(d).filter(([k, v]) => k.startsWith('layer_') && (!v.custom_animation || CUSTOM[v.custom_animation]))
    .map(([, v]) => ({ z: v.zPos, male: v.male ?? v.female, female: v.female ?? v.male, ...(v.custom_animation && { custom: v.custom_animation }) }));
  manifest[def] = { layers, variants: [] };
  for (const c of d.credits ?? []) credits.set(c.file, c);
  const paths = new Map(layers.flatMap((l) => [[l.male, l.custom], [l.female, l.custom]]));
  for (const v of variants) {
    const file = v.replace(/ /g, '_') + '.png';
    let ok = true;
    for (const [p, custom] of paths) {
      try {
        const src = decodePng(await get(`${REPO}/spritesheets/${p}${file}`));
        // normal sheets: keep the facing-right row of each animation; custom sheets: just their facing-right row
        const size = custom ? CUSTOM[custom].size : 64, rows = custom ? [CUSTOM_ROW] : SOURCE_ROWS;
        const out = { width: src.width, height: size * rows.length, data: new Uint8Array(src.width * size * rows.length * 4) };
        rows.forEach((row, i) => {
          if ((row + 1) * size > src.height) return; // sheet without this animation: leave it empty
          out.data.set(src.data.subarray(row * size * src.width * 4, (row + 1) * size * src.width * 4), i * size * src.width * 4);
        });
        mkdirSync(join(OUT, p), { recursive: true });
        writeFileSync(join(OUT, p, file), encodePng(out));
      } catch (e) { ok = false; missing.push(`${def} ${v} ${p}: ${e.message}`); }
    }
    if (ok) manifest[def].variants.push(v);
  }
  console.log(def, manifest[def].variants.length, 'variants');
}
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));

let md = '# Art credits\n\nAll character art comes from the [Liberated Pixel Cup](https://lpc.opengameart.org/) collection, gathered by the\n[Universal LPC Spritesheet Character Generator](https://github.com/sanderfrenken/Universal-LPC-Spritesheet-Character-Generator).\nThe sprites in this folder are cropped copies, under the licences below (CC-BY-SA 3.0 / GPL 3.0 and others as listed).\nThe images git-hero generates are derived from them and carry the same terms.\n\n';
for (const c of [...credits.values()].sort((a, b) => a.file.localeCompare(b.file)))
  md += `- **${c.file}**: ${c.authors.join(', ')}. Licences: ${c.licenses.join(', ')}.${c.notes ? ' ' + c.notes.replace(/\s+/g, ' ') : ''}${c.urls?.length ? ' ' + c.urls.join(' ') : ''}\n`;
writeFileSync(join(OUT, 'CREDITS.md'), md);
if (missing.length) { console.log('\nmissing:\n' + missing.join('\n')); }
