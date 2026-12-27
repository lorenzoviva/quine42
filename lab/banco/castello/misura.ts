// How much the castles of aurora's complexes are like the author's fort (T837): the traits of `fortTraits` (lab/banco/riferimento/ottima.ts) of a few
// seeds of each massing, item by item against the reference, and the total of its scale.
//
//   npx vite-node lab/banco/castello/misura.ts -- [--massa castle-block,castle-lot] [--semi 1,2,3] [--json lab/banco/castello/misure.json]

import fs from 'node:fs';
import { buildComplex, complexModules, moduleFiles } from '../../../src/kernel/complex';
import { UNDER_BASE } from '../../../src/kernel/complexunder';
import type { Grid3 } from '../../../src/mj/engine';
import { fortTraits, meanTraits, referencePath, SCALE, scoreOf, type FortTraits, type Reference } from '../riferimento/ottima';
import { seedModules } from './impronte';

const args = process.argv.slice(2);
const opt = (name: string, otherwise: string) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : otherwise);
const ref = JSON.parse(fs.readFileSync(referencePath(), 'utf8')) as Reference;
const files = seedModules();
const mod = complexModules(files).find((m) => m.setting === 'aurora')!;

/** A castle on the ground alone, as the fort is measured: what is dug under it aside, and the green round it, which no fort of the bench has. */
export function above(g: Grid3, base: number): Grid3 {
  const plane = g.X * g.Y;
  return { ...g, Z: g.Z - base, cells: g.cells.slice(base * plane), log: [], epoch: 0 };
}

const out: Record<string, { traits: FortTraits; score: number; seeds: Array<{ seed: number; score: number; traits: FortTraits }> }> = {};
const rows: string[] = [];
for (const massing of opt('massa', 'castle-block,castle-lot').split(',')) {
  const all: Array<{ seed: number; score: number; traits: FortTraits }> = [];
  for (const seed of opt('semi', '1,2,3').split(',').map(Number)) {
    const r = buildComplex(mod, moduleFiles(files, mod.dir), massing, seed, { quarter: 'castello' });
    const traits = fortTraits(above(r.grid, r.info.under ? UNDER_BASE : 0), r.palette, 16);
    all.push({ seed, score: scoreOf(traits, ref.traits).total, traits });
  }
  const mean = meanTraits(all.map((a) => a.traits));
  const s = scoreOf(mean, ref.traits);
  out[massing] = { traits: mean, score: s.total, seeds: all };
  rows.push(`${massing}: ${s.total} su 10 (semi ${all.map((a) => `${a.seed}: ${a.score}`).join(', ')})`);
  for (const i of s.items) rows.push(`  ${i.name.padEnd(28)} ${String(i.value).padStart(8)}  forte ${String(i.reference).padStart(8)}  ${Math.round(100 * i.score)} %`);
  rows.push(`  pianta ${mean.footprintTiles} caselle, il forte ${ref.traits.footprintTiles}`);
}
console.log(rows.join('\n'));
console.log(SCALE.length, 'tratti');
if (opt('json', '')) fs.writeFileSync(opt('json', ''), JSON.stringify({ reference: ref.version, vpt: 16, ...out }, null, 1) + '\n');
