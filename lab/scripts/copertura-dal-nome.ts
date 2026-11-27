// Which terrains of the universes on the disk take the cover by their name (T546, ADR-0275, D6 A of T509): for every terrain of the ground
// one walks, what its manifest says (a cover, `[]`, nothing), the kind its name says (`coverKind`) and the seed's cover it takes
// (`coverByName`) among the programs of the class `cover` its library has; the switch of the master (`coverByName: false`). Read from the
// universe's git (HEAD) as the kernel would take it (`prepareUniverse` with the seed), nothing written, no calls.
//
//   npx vite-node lab/scripts/copertura-dal-nome.ts -- universes/<nome> [universes/<altro> …] [--json f]

import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { coverByName, coverKind, coversGround, readCover } from '../../src/kernel/cover';
import type { FileMap, TerrainDef } from '../../src/kernel/types';

const args = process.argv.slice(2).filter((a) => a !== '--');
const jsonAt = args.indexOf('--json');
const jsonOut = jsonAt >= 0 ? args.splice(jsonAt, 2)[1] : undefined;
const dirs = args.length ? args : [];

function filesOf(dir: string): FileMap {
  const git = (...a: string[]) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', maxBuffer: 1e9 });
  const out: FileMap = {};
  for (const p of git('ls-files', '-z').split('\0').filter(Boolean)) {
    if (p.startsWith('maps/') || p.startsWith('.')) continue;
    if (!/^(universe\.json|models\/index\.json|models\/[^/]+\.xml|modules\/[^/]+\/manifest\.json|prompts\/theme\.md|seed\.json)$/.test(p)) continue;
    out[p] = git('show', `HEAD:${p}`);
  }
  return out;
}

const report: Array<Record<string, unknown>> = [];
const say = (s: string) => console.log(s);
for (const dir of dirs.length ? dirs : ['(seme)']) {
  const files = dir === '(seme)' ? { ...bundledFiles } : prepareUniverse(filesOf(dir), bundledFiles).files;
  const index = JSON.parse(files['models/index.json'] ?? '{}') as Record<string, { class?: string }>;
  const has = (m: string) => index[m]?.class === 'cover' && files[`models/${m}.xml`] !== undefined;
  const terrainPath = Object.keys(files).find((p) => p.endsWith('manifest.json') && /"kind":\s*"generator"/.test(files[p]!));
  const man = terrainPath ? JSON.parse(files[terrainPath]!) : { tiles: {} };
  const on = man.coverByName !== false;
  say(`\n## ${dir === '(seme)' ? 'il seme' : path.basename(dir)}${on ? '' : ' (copertura dal nome spenta dal master)'}`);
  say('| codice | terreno | il manifest dice | il nome dice | prende |');
  say('|---|---|---|---|---|');
  let taken = 0;
  for (const [code, t] of Object.entries<TerrainDef>(man.tiles ?? {})) {
    if (!coversGround(t)) continue;
    const said = t.cover === undefined ? 'niente' : (readCover(t.cover) ?? []).map((k) => `${k.model} ${k.density}`).join(', ') || '`[]`';
    const kind = coverKind(t) ?? '—';
    const by = t.cover === undefined && on ? coverByName(t, has) : undefined;
    if (by) taken++;
    say(`| ${code} | ${t.name} | ${said} | ${kind} | ${by ? by.map((k) => `${k.model} ${k.density}`).join(', ') : '—'} |`);
    report.push({ universe: dir, code, name: t.name, said: t.cover ?? null, kind: coverKind(t) ?? null, takes: by ?? null });
  }
  say(`\n${taken} terreni prendono la copertura dal nome.`);
}
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(report, null, 1) + '\n');
