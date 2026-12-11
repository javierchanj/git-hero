import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_SPRITES, drawHero } from './hero.mjs';
import { Canvas } from './pixel.mjs';
import { derive, render, lookOf, WARDROBE } from './render.mjs';

test('every sprite grid is rectangular', () => {
  for (const [name, g] of Object.entries(ALL_SPRITES)) assert.equal(new Set(g.map((r) => r.length)).size, 1, name);
});

test('svg export reproduces every pixel', () => {
  const cv = new Canvas(8, 6);
  cv.rect(0, 0, 5, 3, '#ff0000').rect(2, 2, 6, 4, '#00ff00').put(7, 0, '#0000ff');
  const back = new Canvas(8, 6);
  for (const [, fill, d] of cv.svg().matchAll(/fill="([^"]+)" d="([^"]+)"/g))
    for (const [, x, y, w, h] of d.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)/g)) back.rect(+x, +y, +w, +h, fill);
  assert.deepEqual(back.px, cv.px);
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
  assert.deepEqual(lookOf('Someone').names, lookOf('someone').names);
  assert.equal(lookOf('someone', { hair: 'bob' }).names.hair, 'bob');
  assert.throws(() => lookOf('someone', { hair: 'mohawk' }), /pick one of/);
  for (const [k, opts] of Object.entries(WARDROBE)) for (const o of opts) lookOf('x', { [k]: o });
});

test('every class, tier and unlock draws', () => {
  for (const cls of ['Warrior', 'Mage', 'Archer', 'Thief']) for (let tier = 0; tier < 4; tier++) for (const f of [0, 1, 2])
    assert.ok(drawHero({ ...lookOf(cls + tier), cls, tier, cape: true, crown: true, plaster: true }, f).canvas.px.some(Boolean));
});

test('render is deterministic, escapes the name and stays small', () => {
  const s = { login: 'x<y', createdAt: '2020-01-01T00:00:00Z', days: Array.from({ length: 400 }, (_, i) => day(i - 35, 1)), languages: { COBOL: 1 } };
  assert.equal(derive(s, now).cls, 'Warrior');
  const a = render(s, now);
  assert.equal(a, render(s, now));
  assert.ok(!a.includes('x<y') && a.includes('x&#60;y'));
  assert.ok(a.length < 150_000, `svg is ${a.length} bytes`);
  for (const m of [0, 3, 6, 9]) render(s, new Date(Date.UTC(2026, m, 1))); // every season
});
