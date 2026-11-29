// The station of the void as a complex (T597, M7 of docs/design/strutture-modulari.md § 11; ADR-0304): for every setting of the seed, the
// massing `station` proved as the kernel proves a massing (`proveMassing`: the shape, the premises of the setting, the wave and the walk on six
// seeds), its typologies proved (`proveTypology`), and the complexes woven on a few seeds: how many buildings, which typologies, the roofs (the
// dome of the hall), what the proof of the seed found, how long; with `--foto` a sheet of the seeds from two sides, in
// lab/strutture-modulari/stazione/foto/. No call to any model.
//
//   npx vite-node lab/scripts/strutture-stazione.ts -- [--semi 4] [--foto]

import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { buildComplex, complexModules, moduleFiles, proveTypology } from '../../src/kernel/complex';
import { proveMassing } from '../../src/kernel/massing';
import { DEFAULT_RENDER, render, sheet, shrink, type Picture } from '../../src/mj/photo';
import { png } from './png';

const args = process.argv.slice(2);
const at = args.indexOf('--semi');
const seeds = at >= 0 ? Number(args[at + 1]) || 4 : 4;
const photos = args.includes('--foto');
const here = path.resolve('lab/strutture-modulari/stazione');
const bg: [number, number, number] = [236, 233, 226];

for (const mod of complexModules(bundledFiles)) {
  const files = moduleFiles(bundledFiles, mod.dir);
  const spec = mod.massings.find((m) => m.body === 'station');
  if (!spec) continue;
  console.log(`\n## ${mod.setting}`);
  const proof = proveMassing(mod, files, spec, files[mod.dir + spec.program], { weave: true });
  console.log(`massa ${spec.name}: ${proof.errors.length ? proof.errors.join('; ') : 'regge'} (${proof.measures.length} semi)`);
  for (const t of mod.typologies.filter((x) => x.id.startsWith('stazione-'))) {
    const p = proveTypology(mod, files, t);
    console.log(`tipologia ${t.id}: ${p.problems.length ? p.problems.join('; ') : 'regge'} (${Math.round(p.ms)} ms)`);
  }
  const pics: Picture[] = [];
  for (let seed = 1; seed <= seeds; seed++) {
    const r = buildComplex(mod, files, spec.name, seed);
    const types = r.info.buildings.map((b) => `${b.typology}(${b.storeys})`).join(' ');
    const out = [...r.info.proof.onlyGraph, ...r.info.proof.groundOut];
    console.log(`seme ${seed}: ${r.info.buildings.length} edifici ${types}; tetti ${r.roofKinds.join(' ')}; prova ${out.length ? out.join(', ') : 'piena'}; tentativi ${r.tries}; ${Math.round(r.ms.total)} ms`);
    if (photos) for (const view of [0, 2]) pics.push(shrink(render(r.grid, r.palette, view, DEFAULT_RENDER), 420));
  }
  if (photos) {
    fs.mkdirSync(path.join(here, 'foto'), { recursive: true });
    fs.writeFileSync(path.join(here, 'foto', `${mod.setting}-stazione.png`), png(sheet(pics, 1, 10, bg)));
  }
}
