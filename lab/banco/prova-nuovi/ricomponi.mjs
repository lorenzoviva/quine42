// T743: takes back the places a universe of the proof has composed, so that the next run of the generator composes them again with today's kernel
// (the people of the city, after `UNIT_ROLES`): its plans, the names they took (never those of the waters), the people they settled, the steps
// `luogo:` and `interno:` of its progress. One commit in the universe. Only for a universe nobody has played.
//   node lab/banco/prova-nuovi/ricomponi.mjs universes/<name> [--impianti]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
const git = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8' });
if (git('status', '--porcelain').trim()) throw new Error('the universe has something not committed');
const people = JSON.parse(fs.readFileSync(path.join(dir, 'world/people.json'), 'utf8'));
// Who was settled in those places goes back to the reserve: the registry as it was before the first of them.
if (people.people?.length) {
  // The last time they were taken back says the registry then; else the commit before the first place.
  const back = git('log', '-1', '--format=%H', '--grep=i luoghi composti si rifanno').trim();
  const first = back || `${git('log', '--reverse', '--format=%H', '--', 'maps').split(String.fromCharCode(10))[0]}^`;
  const before = JSON.parse(git('show', `${first}:world/people.json`));
  if (before.people?.length) throw new Error(`${before.people.length} people were settled before the places: they would be lost`);
  // With who was written after them, and is in no place yet.
  const key = (n) => n.members.map((m) => m.name).join('|');
  const had = new Set((before.reserve ?? []).map(key));
  before.reserve = [...(before.reserve ?? []), ...(people.reserve ?? []).filter((n) => !had.has(key(n)))];
  fs.writeFileSync(path.join(dir, 'world/people.json'), JSON.stringify(before, null, 2) + String.fromCharCode(10));
}
for (const f of fs.readdirSync(path.join(dir, 'maps'))) fs.rmSync(path.join(dir, 'maps', f));
const file = path.join(dir, 'world/names.json');
const names = JSON.parse(fs.readFileSync(file, 'utf8'));
for (const n of Array.isArray(names) ? names : names.names) if (/^-?\d+,-?\d+$/.test(n.at ?? '')) delete n.at;
fs.writeFileSync(file, JSON.stringify(names, null, 2) + '\n');
// `--impianti`: the precincts and the delves too, bound again (their regions were of an environment the world has no more).
if (process.argv.includes('--impianti')) {
  for (const f of ['precincts', 'delves']) fs.rmSync(path.join(dir, `world/${f}.json`), { force: true });
  const at = path.join(dir, 'world/atlas.json');
  const atlas = JSON.parse(fs.readFileSync(at, 'utf8'));
  atlas.regions = atlas.regions.filter((r) => !/^(precinct|delve)-/.test(r.id));
  fs.writeFileSync(at, JSON.stringify(atlas, null, 2) + String.fromCharCode(10));
}
git('add', '-A');
git('-c', 'user.name=Kernel', '-c', 'user.email=kernel@rune.local', 'commit', '-qm', 'prova T743: i luoghi composti si rifanno col kernel di oggi');
const progress = path.join(path.dirname(dir), '.generation', `${path.basename(dir)}.json`);
const p = JSON.parse(fs.readFileSync(progress, 'utf8'));
p.passi = p.passi.filter((s) => !/^(luogo|interno):/.test(s));
fs.writeFileSync(progress, JSON.stringify(p, null, 1) + '\n');
console.log(git('log', '-1', '--stat').split('\n').slice(-3).join('\n'));
