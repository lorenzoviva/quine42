// The cellars of the universes on the disk (T683): how large they are and what they hold, as the world makes them now. For every universe
// (its tracked files as the browser takes them, `prepareUniverse` with this kernel's seed): the common house (does it have a cellar?), every
// structure with a cellar (each seed: the covered floor of its ground storey, the cellar's floor a body reaches, the pieces of furniture down
// there and their ids), every complex of its library (a seed: the cellars, their bays, the ground bays of their buildings, the pieces in them).
// No model is called, no browser.
//
//   npx vite-node lab/scripts/cantine-universi.ts -- <cartella universo> [<altra>…] [--semi 2] [--complessi 1] [--json f] [--solo id]
//
// The cellar's floor is measured as `misura-cantine.ts` does (the floors under the ground the kernel's ground reaches); the footprint is the
// covered floor of the ground storey: a voxel on the soil's layer with a colour, something over it past a body's head.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { bodyGround, Forms, holesOf, InlineRunner, stepOf, type ModelInfo } from '../../src/kernel/forms';
import { colorTable, surfaces, type VoxelGrid } from '../../src/mj/mesh';
import type { PaletteEntry } from '../../src/mj/engine';
import { BAY } from '../../src/kernel/bricks';

const args = process.argv.slice(2).filter((a) => a !== '--');
const opt = (k: string) => (args.includes(`--${k}`) ? args[args.indexOf(`--${k}`) + 1] : undefined);
const seeds = Number(opt('semi') ?? 2);
const complexSeeds = Number(opt('complessi') ?? 1);
const only = opt('solo');
const dirs = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));

/** The universe's tracked files, as the browser takes them. */
function filesOf(dir: string): Record<string, string> {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const files: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = readFileSync(path.join(dir, p), 'utf8');
  return prepareUniverse(files, bundledFiles).files;
}

/** Tiles² of the covered floor of the ground storey: a voxel with a colour on the soil's layer, a visible voxel over it past a body's head. */
function footprint(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base: number): number {
  const seen = colorTable(g.alphabet, palette);
  const XY = g.X * g.Y;
  const head = Math.ceil(0.7 * vpt);
  let n = 0;
  for (let i = 0; i < XY; i++) {
    if (!seen[g.cells[i + base * XY]]) continue;
    for (let z = base + head; z < g.Z; z++)
      if (seen[g.cells[i + z * XY]]) {
        n++;
        break;
      }
  }
  return n / (vpt * vpt);
}

/** Tiles² of the floor under the ground a body stands on and the kernel's ground reaches (as `misura-cantine.ts`). */
function cellarFloor(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base: number): { hole: number; reached: number; unreached: number } {
  const hole = holesOf(g, palette, base);
  if (!hole) return { hole: 0, reached: 0, unreached: 0 };
  const step = stepOf(vpt);
  const fill = new Uint16Array(hole.length);
  for (let i = 0; i < hole.length; i++) fill[i] = hole[i] ? 0 : base;
  const standing = surfaces(g, palette, step + 1, Math.ceil(0.7 * vpt), fill).block;
  const { start, z, block } = bodyGround(g, palette, vpt, base, hole).levels;
  let cols = 0, reached = 0, unreached = 0;
  for (let i = 0; i < hole.length; i++) {
    if (!hole[i]) continue;
    cols++;
    for (let l = start[i]; l < start[i + 1]; l++) {
      if (z[l] >= base - step || standing[l]) continue;
      if (block[l]) unreached++;
      else reached++;
    }
  }
  const t = vpt * vpt;
  return { hole: +(cols / t).toFixed(2), reached: +(reached / t).toFixed(2), unreached: +(unreached / t).toFixed(2) };
}

const rows: Record<string, unknown>[] = [];
const n2 = (v: number) => v.toFixed(2).replace('.', ',');
for (const dir of dirs) {
  const name = path.basename(dir);
  const files = filesOf(dir);
  const index = JSON.parse(files['models/index.json'] ?? '{}') as Record<string, ModelInfo>;
  const forms = new Forms(new InlineRunner());
  forms.load(files);
  console.log(`\n== ${name}`);
  // The common house: the library's entry with `commonHouse`, or the ids of the common houses.
  const common = Object.keys(index).filter((id) => id.startsWith('casa-comune'));
  for (const id of common) {
    const under = forms.cellarVoxelsOf(id);
    rows.push({ universe: name, kind: 'common', id, cellar: under });
    console.log(`casa comune ${id}: cantina ${under ? `${under} voxel` : 'nessuna'}, regole della cantina ${JSON.stringify((index[id]?.interior as { rules?: Array<{ room?: string }> } | undefined)?.rules?.filter((r) => r.room === 'cellar') ?? [])}`);
  }
  // The structures with a cellar.
  const withCellar = Object.keys(index).filter((id) => !id.startsWith('part-') && index[id]?.class === 'structure' && forms.cellarVoxelsOf(id) > 0 && (!only || id === only));
  for (const id of withCellar) {
    for (let seed = 1; seed <= Math.min(seeds, forms.seedsOf(id)); seed++) {
      const t0 = Date.now();
      const f = await forms.settled(id, seed, undefined, 600_000);
      if (!f?.result || f.status !== 'ready') {
        rows.push({ universe: name, kind: 'structure', id, seed, status: f?.status, error: f?.error });
        console.log(`${id} #${seed}: ${f?.status} ${f?.error ?? ''}`);
        continue;
      }
      const g = f.result.grid, pal = f.result.palette;
      const foot = footprint(g, pal, f.vpt, f.base);
      const cel = cellarFloor(g, pal, f.vpt, f.base);
      const down = (f.result.furniture ?? []).filter((p) => p.box[2] < f.base);
      const row = { universe: name, kind: 'structure', id, seed, vpt: f.vpt, base: f.base, held: !!f.hole, furnished: !!f.furnished, footprint: +foot.toFixed(2), ...cel, share: foot ? +(cel.reached / foot).toFixed(2) : 0, pieces: down.length, ids: down.map((p) => p.id), ms: Date.now() - t0 };
      rows.push(row);
      console.log(`${id} #${seed}: impronta ${n2(foot)} caselle², cantina ${n2(cel.reached)} raggiunte (${Math.round(row.share * 100)} %), buco ${n2(cel.hole)}, ${f.furnished ? `arredata: ${down.length} pezzi giù ${JSON.stringify(down.map((p) => p.id))}` : 'senza interno'}${f.hole ? '' : ', la cantina non regge'}`);
    }
  }
  // The complexes of its library.
  const complexes = Object.keys(index).filter((id) => id.startsWith('complex-') && forms.complexOf(id) && (!only || id === only));
  for (const id of complexes) {
    for (let seed = 1; seed <= complexSeeds; seed++) {
      const t0 = Date.now();
      const f = await forms.settled(id, seed, undefined, 900_000);
      const info = f?.result?.complex;
      if (!f?.result || !info) {
        rows.push({ universe: name, kind: 'complex', id, seed, status: f?.status, error: f?.error });
        console.log(`${id} #${seed}: ${f?.status} ${f?.error ?? ''}`);
        continue;
      }
      const u = info.under;
      const cellars = (u?.stairs ?? []).filter((s) => s.kind === 'cellar');
      // The ground bays of the buildings with a cellar: the bays of the record of that building, once each column.
      const inBox = (b: (typeof info.buildings)[number], [x, y]: [number, number]) => x >= b.box[0] && x <= b.box[2] && y >= b.box[1] && y <= b.box[3];
      const owners = new Set(cellars.map((s) => info.buildings.findIndex((b) => inBox(b, s.at))).filter((k) => k >= 0));
      let groundBays = 0;
      for (const k of owners) groundBays += new Set(info.record.bays.filter((r) => r.building === k).map((r) => `${r.at[0]},${r.at[1]}`)).size;
      const cBays = u?.bays?.C ?? 0;
      const down = (f.result.furniture ?? []).filter((p) => p.box[2] < f.base);
      const row = { universe: name, kind: 'complex', id, seed, base: f.base, under: !!u, underProblem: info.underProblem, cellars: cellars.length, cellarBays: cBays, stairBays: cellars.length * 2, ownerGroundBays: groundBays, share: groundBays ? +((cBays + cellars.length * 2) / groundBays).toFixed(2) : 0, bayTiles: +((BAY / f.vpt) ** 2).toFixed(2), pieces: (f.result.furniture ?? []).length, piecesDown: down.length, idsDown: down.map((p) => p.id), ms: Date.now() - t0 };
      rows.push(row);
      // The ground bays of the record count the rooms of a building, not its walls and cores: a share over 100 % is a building with few rooms.
      console.log(`${id} #${seed}: ${u ? `${cellars.length} cantine, ${cBays} vani C (${cellars.length ? (cBays / cellars.length).toFixed(1) : 0} per cantina, +2 della scala), i vani delle stanze a terra dei loro edifici ${groundBays}` : `niente sottosuolo (${info.underProblem ?? '-'})`}; pezzi ${row.pieces}, giù ${down.length}; ${row.ms} ms`);
    }
  }
}
const out = opt('json');
if (out) writeFileSync(out, JSON.stringify(rows, null, 1) + '\n');
process.exit(0);
