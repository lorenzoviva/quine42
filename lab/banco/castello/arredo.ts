// What stands in the rooms of a castle (T837): the complex furnished as the world furnishes it, on the library of a universe of the disk (brought to the
// seed of now, never written) or on the seed's; every room of its plan with its pieces, then what stands under the ground, and what the body no
// longer reaches once the furniture is in. No calls.
//
//   npx vite-node lab/banco/castello/arredo.ts -- [universes/aurora] [--massa castle-block] [--semi 1,2]

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../../src/kernel/bundle';
import { complexModelId, furnishingRooms, type ComplexInfo } from '../../../src/kernel/complex';
import { BAY } from '../../../src/kernel/bricks';
import { FormCache, Forms, InlineRunner, runForm, walkIn } from '../../../src/kernel/forms';
import type { FileMap } from '../../../src/kernel/types';
import { prepareUniverse } from '../../../src/kernel/universes';

const args = process.argv.slice(2).filter((a) => a !== '--');
const opt = (name: string, otherwise: string) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : otherwise);
const dir = args.find((a, k) => !a.startsWith('--') && !args[k - 1]?.startsWith('--'));
const seeds = opt('semi', '1').split(',').map(Number);

let files: FileMap = bundledFiles;
if (dir) {
  const raw: Record<string, string> = {};
  for (const p of execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean)) if (!p.startsWith('maps/') && !p.startsWith('.') && existsSync(path.join(dir, p))) raw[p] = readFileSync(path.join(dir, p), 'utf8');
  files = prepareUniverse(raw, bundledFiles).files;
}
const forms = new Forms(new InlineRunner(new FormCache()));
forms.load(files);
const id = complexModelId('aurora', opt('massa', 'castle-block'), 'castello');
for (const seed of seeds) {
  const q = forms.request(id, seed);
  if (!q) throw new Error(`${id}: nessuna richiesta`);
  const bare = runForm({ ...q, interior: undefined });
  const t = performance.now();
  const f = runForm(q);
  const info = (f.complex ?? bare.complex) as ComplexInfo;
  const base = info.under?.base ?? 0;
  console.log(`${id} seme ${info.seed}: ${f.furniture?.length ?? 0} mobili in ${Math.round(performance.now() - t)} ms`);
  const rooms = furnishingRooms(info).map((r) => ({ ...r, has: [] as string[] }));
  const under: string[] = [], lost: string[] = [];
  for (const it of f.furniture ?? []) {
    const bx = Math.floor((it.box[0] + it.box[3]) / 2 / BAY), by = Math.floor((it.box[1] + it.box[4]) / 2 / BAY), bz = Math.floor((it.box[2] + 1 - base) / info.storey);
    if (it.box[2] < base) under.push(`${it.id}@${bx},${by}`);
    else (rooms.find((r) => r.bays.some((b) => b[0] === bx && b[1] === by && b[2] === bz))?.has ?? lost).push(it.id);
  }
  for (const r of rooms) console.log(`  edificio ${r.building} (${info.buildings[r.building]?.typology}) piano ${r.bays[0][2]} ${r.use ?? '-'} vani ${r.bays.length}: ${r.has.join(', ') || '—'}`);
  console.log('  sotto:', under.join(' ') || '—', '· fuori dalle stanze:', lost.join(' ') || '—');
  const stood = (g: typeof f) => new Set(walkIn(g.grid, g.palette, q.vpt, base, [], 1, { jumps: false }).celle.map((c) => `${Math.floor(c.x / BAY)},${Math.floor(c.y / BAY)},${Math.floor((c.z - base) / info.storey)}`));
  const before = stood(bare), after = stood(f);
  console.log('  vani persi coi mobili:', [...before].filter((k) => !after.has(k)).join(' ') || '—');
}
