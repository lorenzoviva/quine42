// The massings of neapolis on the lot of a place (T615, D1 of T596): how many buildings the seed's massings lay on the lot, measured on many
// seeds with the kernel's measures (`measureMassing`: the buildings as one sees them), and photographed as the fifth trial and the typologies
// did (lab/strutture-modulari/tipologie/foto, T568, T593). No calls to a model; what it writes is in lab/strutture-modulari/neapolis-lotto/.
//
//   npx vite-node lab/scripts/strutture-neapolis-lotto.ts -- [--foto dopo] [--semi 24] [--json lab/strutture-modulari/neapolis-lotto/misure-dopo.json]
//   npx vite-node lab/scripts/strutture-neapolis-lotto.ts -- --da dd3dd92c --foto prima --json …/misure-prima.json   the module of a commit

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { buildComplex, complexModules, moduleFiles, runMassing } from '../../src/kernel/complex';
import { measureMassing, premisesBroken, premisesFor } from '../../src/kernel/massing';
import { DEFAULT_RENDER, render, sheet, type Picture } from '../../src/mj/photo';
import { png } from './png';

const args = process.argv.slice(2);
const at = (flag: string) => args.indexOf(flag);
const photos = at('--foto') >= 0 ? args[at('--foto') + 1] : undefined;
const seeds = Array.from({ length: at('--semi') >= 0 ? Number(args[at('--semi') + 1]) : 24 }, (_v, i) => i + 1);
const jsonOut = at('--json') >= 0 ? args[at('--json') + 1] : undefined;
const here = path.resolve('lab/strutture-modulari/neapolis-lotto');
const bg: [number, number, number] = [236, 233, 226];

// `--da <commit>`: the module of neapolis as that commit had it (the photos before), the rest of the seed as it is.
const rev = at('--da') >= 0 ? args[at('--da') + 1] : undefined;
const all: Record<string, string> = { ...bundledFiles };
if (rev) {
  const dir = 'universe/modules/bricks.neapolis/';
  for (const k of Object.keys(all)) if (k.startsWith('modules/bricks.neapolis/')) delete all[k];
  const listed = execFileSync('git', ['ls-tree', '-r', '--name-only', rev, dir], { encoding: 'utf8' }).split('\n').filter(Boolean);
  for (const p of listed) all[p.slice('universe/'.length)] = execFileSync('git', ['show', `${rev}:${p}`], { encoding: 'utf8', maxBuffer: 1 << 26 }).replace(/\r\n/g, '\n');
}
const mod = complexModules(all).find((m) => m.setting === 'neapolis')!;
const files = moduleFiles(all, mod.dir);
const out: Record<string, unknown> = {};

for (const spec of mod.massings) {
  const xml = files[mod.dir + spec.program];
  const counts: number[] = [];
  const storeys: number[] = [];
  const premises = premisesFor(mod, spec);
  const broken: number[] = [];
  const measures: ReturnType<typeof measureMassing>[] = [];
  for (const seed of seeds) {
    const r = runMassing(mod, spec, xml, seed);
    const m = measureMassing(r.massing, r.buildings, seed);
    counts.push(m.buildings);
    storeys.push(m.storeys.max - m.storeys.min);
    measures.push(m);
    if (premises.buildings && premisesBroken([m], { buildings: premises.buildings }).length) broken.push(seed);
  }
  const hist: Record<number, number> = {};
  for (const n of counts) hist[n] = (hist[n] ?? 0) + 1;
  const single = counts.filter((n) => n < 2).length;
  out[spec.name] = { seeds: seeds.length, buildings: hist, single, mean: Math.round((counts.reduce((a, b) => a + b, 0) / counts.length) * 100) / 100, heightsDiffer: storeys.filter((d) => d > 0).length, premises, broken, why: premisesBroken(measures, premises) };
  console.log(`${spec.name}: edifici ${JSON.stringify(hist)} (media ${(out[spec.name] as { mean: number }).mean}, uno solo su ${single} semi di ${seeds.length}; altezze diverse su ${storeys.filter((d) => d > 0).length}); premesse ${JSON.stringify(premises)}${broken.length ? `, edifici fuori dalla premessa ai semi ${broken.join(' ')}` : ''}${measures.length && premisesBroken(measures, premises).length ? `; rotte: ${premisesBroken(measures, premises).join('; ')}` : ''}`);
}

if (photos) {
  // The lots at the first four seeds, a row for every massing of the lot, as the typologies' photos (the same render).
  const rows: Picture[] = [];
  for (const spec of mod.massings.filter((m) => m.ground === 'lot')) {
    const pics = [1, 2, 3, 4].map((seed) => {
      const r = buildComplex(mod, files, spec.name, seed);
      return render(r.grid, r.palette, 0, DEFAULT_RENDER);
    });
    rows.push(sheet(pics, 1, 10, bg));
  }
  fs.mkdirSync(path.join(here, 'foto'), { recursive: true });
  for (const [i, spec] of mod.massings.filter((m) => m.ground === 'lot').entries()) fs.writeFileSync(path.join(here, 'foto', `${photos}-${spec.name}.png`), png(rows[i]));
  console.log(`foto in ${path.join(here, 'foto')}`);
}

if (jsonOut) {
  fs.mkdirSync(path.dirname(path.resolve(jsonOut)), { recursive: true });
  fs.writeFileSync(path.resolve(jsonOut), JSON.stringify(out, null, 1) + '\n');
  console.log(`misure in ${jsonOut}`);
}
