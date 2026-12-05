// T669 (ADR-0354): the structures the round of the library renamed before `was` existed get their concept of before back as `was`, so the plans of
// before still find them (`reusableOf`). Compares `models/index.json` with the tag `prima-del-giro-della-libreria`; one commit in the universe.
//   node lab/scripts/giro-was.mjs <universes/nome> [--scrivi]
// Never with a world lit nor with the round running on that universe.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [dir, flag] = process.argv.slice(2);
if (!dir) {
  console.error('uso: node lab/scripts/giro-was.mjs <universes/nome> [--scrivi]');
  process.exit(1);
}
const git = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 });
const before = JSON.parse(git('show', 'prima-del-giro-della-libreria:models/index.json'));
const file = path.join(dir, 'models/index.json');
const text = fs.readFileSync(file, 'utf8');
const now = JSON.parse(text);
const changed = [];
for (const [id, e] of Object.entries(now)) {
  const was = before[id]?.name;
  if (!e || typeof e !== 'object' || !e.role || e.was || typeof was !== 'string' || was === e.name) continue;
  e.was = was;
  changed.push(`${id}: «${was}» → «${e.name}»`);
}
console.log(`${path.basename(dir)}: ${changed.length} voci${changed.length ? `\n  ${changed.join('\n  ')}` : ''}`);
if (flag === '--scrivi' && changed.length) {
  // The kernel writes the index with one space of indent.
  fs.writeFileSync(file, JSON.stringify(now, null, 1) + '\n');
  git('add', 'models/index.json');
  git('-c', 'user.name=lorenzoviva', '-c', 'user.email=lorenzo.vaccaro@hotmail.com', 'commit', '-q', '-m', `T669: il concetto di prima delle strutture col nome comune (was), ${changed.length} voci`);
  console.log(`commit ${git('log', '-1', '--format=%h').trim()}`);
}
