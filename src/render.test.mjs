import test from 'node:test';
import assert from 'node:assert/strict';
import { decodePng, encodePng } from './png.mjs';
import { derive, render, lookOf, WARDROBE } from './render.mjs';
import { layersOf, frame } from './lpc.mjs';
import { everything } from './catalog.mjs';
import { manifest } from './lpc.mjs';

test('png round-trips', () => {
  const data = new Uint8Array(3 * 2 * 4).map((_, i) => (i * 37) % 256);
  const back = decodePng(encodePng({ width: 3, height: 2, data }));
  assert.deepEqual([back.width, back.height, [...back.data]], [3, 2, [...data]]);
});

test('every piece of art the catalog can ask for was fetched', () => {
  for (const [def, variants] of everything()) for (const v of variants) assert.ok(manifest[def]?.variants.includes(v), `${def} ${v}`);
});

const day = (i, count) => ({ date: new Date(Date.UTC(2026, 0, 1) + i * 864e5).toISOString().slice(0, 10), count });
const now = new Date('2026-12-31');

test('streaks, gaps, class and stats come from history', () => {
  // 10 active, 70 empty, 5 active, quiet, then the last 3 days
  const days = Array.from({ length: 365 }, (_, i) => day(i, i < 10 || (i >= 80 && i < 85) || i >= 362 ? 2 : 0));
  const d = derive({ login: 'a', createdAt: '2026-01-01T00:00:00Z', days, languages: { Rust: 10, Python: 5 }, totals: { prs: 4, reviews: 2, issues: 1 }, stars: 9 }, now);
  assert.equal(d.longest, 10);
  assert.equal(d.current, 3);
  assert.equal(d.gaps, 2); // the 70-day gap and the 277-day gap
  assert.equal(d.cls, 'Thief');
  assert.equal(d.total, 36);
  assert.deepEqual([d.str, d.dex, d.int, d.luk], [29, 4, 2, 9]);
});

test('look: seeded by default, choices override, bad choices are rejected', () => {
  assert.deepEqual(lookOf('Someone'), lookOf('someone'));
  assert.equal(lookOf('someone', { hair: 'bob' }).hair, 'bob');
  assert.throws(() => lookOf('someone', { hair: 'mohawk' }), /pick one of/);
});

test('every class, tier, body and unlock composes a visible hero', () => {
  for (const cls of ['Warrior', 'Mage', 'Archer', 'Thief']) for (let tier = 0; tier < 4; tier++) for (const body of WARDROBE.body) {
    const px = frame(layersOf({ ...lookOf(cls + tier + body), body, cls, tier, cape: true, crown: true }), 'walk', 0);
    assert.ok(px.some((v, i) => i % 4 === 3 && v), `${cls} ${tier} ${body}`);
  }
});

test('render is deterministic, escapes the name and stays small', () => {
  const s = { login: 'x<y', createdAt: '2020-01-01T00:00:00Z', days: Array.from({ length: 400 }, (_, i) => day(i - 35, 1)), languages: { COBOL: 1 } };
  assert.equal(derive(s, now).cls, 'Warrior');
  const a = render(s, now);
  assert.equal(a, render(s, now));
  assert.ok(!a.includes('x<y') && a.includes('x&#60;y'));
  assert.ok(a.length < 120_000, `svg is ${a.length} bytes`);
  for (const m of [0, 3, 6, 9]) render(s, new Date(Date.UTC(2026, m, 1)), { pet: 'bee' }); // every season
});
