// The prints of the complexes of the seed, voxel by voxel (T837): what a complex is at a seed (its cells, its palette, its record, its plan),
// as hashes, so a change of the engine that must not move the complexes there are says so. The prints of before T837 are kept in
// `tests/fixtures/complessi-prima-t837.json`, made with this script on the commit T837 was born from (6dfcd4d1).
//
//   npx vite-node lab/banco/castello/impronte.ts -- --salva <file.json> [--solo aurora,neapolis]   writes the prints
//   npx vite-node lab/banco/castello/impronte.ts -- --confronta <file.json>                        compares them with the engine of now

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { buildComplex, complexModules, moduleFiles, type ComplexModule } from '../../../src/kernel/complex';

const ROOT = path.resolve(__dirname, '../../..');

/** The files of the seed's modules, universe-relative. */
export function seedModules(root = path.join(ROOT, 'universe')): Record<string, string> {
  const files: Record<string, string> = {};
  const walk = (dir: string) => {
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      if (fs.statSync(p).isDirectory()) walk(p);
      else files[path.relative(root, p).split(path.sep).join('/')] = fs.readFileSync(p, 'utf8');
    }
  };
  walk(path.join(root, 'modules'));
  return files;
}

export interface Case {
  setting: string;
  massing: string;
  seed: number;
  quarter?: string;
}

/** The cases a print is kept of: every massing the seed had before T837, at a few seeds, and in its quarters. */
export const CASES: Case[] = [
  ...['neapolis', 'aurora', 'steampunk'].flatMap((setting) => [
    ...[1, 2, 7].map((seed) => ({ setting, massing: 'lot', seed })),
    { setting, massing: 'station', seed: 3 },
    { setting, massing: 'block', seed: 5 },
  ]),
  { setting: 'neapolis', massing: 'villa', seed: 4 },
  { setting: 'neapolis', massing: 'tower', seed: 4 },
  { setting: 'neapolis', massing: 'galleria', seed: 4 },
  { setting: 'aurora', massing: 'lot', seed: 11, quarter: 'borgo' },
  { setting: 'aurora', massing: 'lot', seed: 12, quarter: 'contrada' },
  { setting: 'aurora', massing: 'block', seed: 13, quarter: 'borgo' },
  { setting: 'neapolis', massing: 'lot', seed: 11, quarter: 'periferia' },
  { setting: 'steampunk', massing: 'lot', seed: 11, quarter: 'viali' },
];

export const caseKey = (c: Case): string => `${c.setting}/${c.massing}${c.quarter ? `.${c.quarter}` : ''}#${c.seed}`;
const sha = (b: Uint8Array | string) => createHash('sha256').update(b).digest('hex').slice(0, 24);

/** The print of a complex: its voxels with their colours, its record, its plan. */
export function printOf(mod: ComplexModule, files: Record<string, string>, c: Case): { cells: string; record: string; plan: string; seed: number } {
  const r = buildComplex(mod, moduleFiles(files, mod.dir), c.massing, c.seed, c.quarter ? { quarter: c.quarter } : {});
  return { cells: sha(Buffer.concat([Buffer.from(`${r.grid.X}|${r.grid.Y}|${r.grid.Z}|${JSON.stringify(r.palette)}|`), Buffer.from(r.grid.cells)])), record: sha(JSON.stringify(r.info.record)), plan: sha(JSON.stringify(r.info.plan ?? null)), seed: r.info.seed };
}

const args = process.argv.slice(2);
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const main = () => {
  const files = seedModules();
  const mods = complexModules(files);
  const only = opt('solo')?.split(',');
  const out: Record<string, ReturnType<typeof printOf>> = {};
  const was = opt('confronta') ? (JSON.parse(fs.readFileSync(opt('confronta')!, 'utf8')) as typeof out) : undefined;
  let bad = 0;
  for (const c of CASES) {
    if (only && !only.includes(c.setting)) continue;
    const t0 = performance.now();
    const key = caseKey(c);
    out[key] = printOf(mods.find((m) => m.setting === c.setting)!, files, c);
    const same = !was || JSON.stringify(was[key]) === JSON.stringify(out[key]);
    if (!same) bad++;
    console.log(`${same ? (was ? 'uguale  ' : '        ') : 'DIVERSO '} ${key} ${JSON.stringify(out[key])} ${Math.round(performance.now() - t0)} ms`);
  }
  if (opt('salva')) fs.writeFileSync(opt('salva')!, JSON.stringify(out, null, 1) + '\n');
  if (was) console.log(bad ? `${bad} complessi diversi da prima` : 'tutti uguali a prima, voxel per voxel');
};
if (opt('salva') || opt('confronta')) main();
