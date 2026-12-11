import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from './sprites.mjs';
import { derive, render } from './render.mjs';

test('every sprite row has the same width', () => {
  const grids = [S.BODY, S.BLINK, ...S.HAIR, ...Object.values(S.WEAPONS).map((w) => w.rows), S.CAPE, S.CROWN, S.PLASTER, S.PET, S.SPARKLE, S.CLOUD];
  for (const g of grids) assert.equal(new Set(g.map((r) => r.length)).size, 1, g.join('\n'));
});

const day = (i, count) => ({ date: new Date(Date.UTC(2026, 0, 1) + i * 864e5).toISOString().slice(0, 10), count });
const now = new Date('2026-12-31');

test('streaks, gaps and class come from history', () => {
  // 10 active, 70 empty, 5 active, rest empty except the last 3 days
  const days = Array.from({ length: 365 }, (_, i) => day(i, i < 10 || (i >= 80 && i < 85) || i >= 362 ? 2 : 0));
  const d = derive({ login: 'a', createdAt: '2026-01-01T00:00:00Z', days, languages: { Rust: 10, Python: 5 } }, now);
  assert.equal(d.longest, 10);
  assert.equal(d.current, 3);
  assert.equal(d.gaps, 2); // the 70-day gap and the 277-day gap
  assert.equal(d.cls, 'Thief');
  assert.equal(d.total, 36);
});

test('unknown language falls back to Warrior; render is deterministic and escapes the name', () => {
  const s = { login: 'x<y', createdAt: '2020-01-01T00:00:00Z', days: [day(0, 1)], languages: { COBOL: 1 } };
  assert.equal(derive(s, now).cls, 'Warrior');
  const a = render(s, now);
  assert.equal(a, render(s, now));
  assert.ok(!a.includes('x<y') && a.includes('x&#60;y'));
});
