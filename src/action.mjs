// GitHub Action entry: fetch stats, draw the hero card, commit it.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fetchStats } from './stats.mjs';
import { render, derive, TIER_NAMES } from './render.mjs';

const input = (name, def = '') => process.env[`INPUT_${name.toUpperCase()}`]?.trim() || def;
const token = input('github-token');
const login = input('user', process.env.GITHUB_REPOSITORY_OWNER);
const dir = input('output-dir', 'output');
if (!token) throw new Error('github-token is required');
if (!login) throw new Error('user is required outside GitHub Actions');

// character creation: anything left empty is picked from the username
const choices = {
  hair: input('hair'), hairColor: input('hair-color'), skin: input('skin'), eyes: input('eyes'),
  hairAcc: input('hair-accessory'), faceAcc: input('face-accessory'), shoes: input('shoes'),
  petColor: input('pet-color'), petKind: input('pet'),
};

const stats = await fetchStats(login, token);
const file = join(dir, 'hero.svg');
mkdirSync(dir, { recursive: true });
writeFileSync(file, render(stats, new Date(), choices));

const d = derive(stats);
console.log(`${d.login}: Lv.${d.level} ${TIER_NAMES[d.tier]} ${d.cls} · ${d.total} contributions · best streak ${d.longest} · current ${d.current}`);
if (process.env.GITHUB_OUTPUT) writeFileSync(process.env.GITHUB_OUTPUT, `level=${d.level}\nclass=${d.cls}\n`, { flag: 'a' });

if (input('commit', 'true') === 'true') {
  const git = (...a) => execFileSync('git', a, { stdio: 'inherit' });
  git('config', 'user.name', 'github-actions[bot]');
  git('config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com');
  git('add', file);
  try { execFileSync('git', ['diff', '--cached', '--quiet']); console.log('hero unchanged'); }
  catch { git('commit', '-m', input('commit-message', 'chore: level up the hero ⚔️')); git('push'); }
}
