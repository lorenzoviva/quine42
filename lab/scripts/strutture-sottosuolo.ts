// The underground in blocks (T598, docs/design/sottosuolo-a-blocchi.md): under the complexes of neapolis (the block of 2 × 2 places and the lot of
// one), a massing of the underground (cellars under the buildings with a stair core, sewers under the streets with manholes and a service
// stair, the metro with its station under the lane), one letter a bay so nothing overlaps; woven with the structural set of the underground
// (the kernel's `brickSet` and `weave`), joined to the complex (the core going on down, the mouths, the covers), and proved with the kernel's
// walk from the street on the joined voxels, with the world's cellar rule (every floor under the ground reached from the ground storey).
// No calls to a model; what it writes is in lab/strutture-modulari/sottosuolo/.
//
//   npx vite-node lab/scripts/strutture-sottosuolo.ts -- [--foto] [--semi 3] [--json lab/strutture-modulari/sottosuolo/misure.json]

import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { BAY, STOREY, reachedBays, structuralSet, walkable, type Fabric } from '../../src/kernel/bricks';
import { walkBrick } from '../../src/kernel/brickproof';
import { buildComplex, complexModules, moduleFiles, runMassing, weave } from '../../src/kernel/complex';
import { groundOfForm, walkIn } from '../../src/kernel/forms';
import { climbable } from '../../src/kernel/climb';
import { DEFAULT_RENDER, render, sheet, shrink, type Picture } from '../../src/mj/photo';
import type { Grid3, PaletteEntry } from '../../src/mj/engine';
import { underSet } from '../strutture-modulari/sottosuolo/tasselli';
import { underMasks, underMassing, UNDER_ROLES, type UnderMassing } from '../strutture-modulari/sottosuolo/massa';
import { join } from '../strutture-modulari/sottosuolo/giunti';
import { png } from './png';

const args = process.argv.slice(2);
const photos = args.includes('--foto');
const seedsAt = args.indexOf('--semi');
const seeds = Array.from({ length: seedsAt >= 0 ? Number(args[seedsAt + 1]) : 3 }, (_v, i) => i + 1);
const jsonAt = args.indexOf('--json');
const jsonOut = jsonAt >= 0 ? args[jsonAt + 1] : undefined;
const here = path.resolve('lab/strutture-modulari/sottosuolo');
const bg: [number, number, number] = [236, 233, 226];
const mb = (n: number) => Math.round(n / 2 ** 20);

const files = bundledFiles;
const mod = complexModules(files).find((m) => m.setting === 'neapolis')!;
const mf = moduleFiles(files, mod.dir);
const surfaceSet = structuralSet(mod.spec, files, mod.dir).set!;

// The set: its bricks, its patterns, what the format of T591 does not know yet, and the kernel's walk on every brick alone.
const u = underSet();
const brickWalks: Record<string, string[]> = {};
for (const b of u.set.bricks) {
  const w = walkBrick(u.set, b);
  if (w.length) brickWalks[b.name] = w;
}
console.log(`set del sottosuolo: ${u.set.bricks.length} tasselli, ${u.set.patterns.length} motivi, ${Math.round(u.ms)} ms; errori ${u.errors.length}; formato: ${u.formatErrors.length} motivi`);
for (const e of u.formatErrors.slice(0, 12)) console.log(`  formato: ${e}`);
for (const [b, w] of Object.entries(brickWalks)) console.log(`  cammino del tassello ${b}: ${w[0]}`);

/** The bays of the underground a walk reached, from its cells under the ground. */
function bayOfCells(celle: ReadonlyArray<{ x: number; y: number; z: number }>, um: UnderMassing, base: number): { under: Uint8Array; surface: Set<number> } {
  const under = new Uint8Array(um.X * um.Y * um.Z);
  const surface = new Set<number>();
  for (const c of celle) {
    const bx = Math.floor(c.x / BAY), by = Math.floor(c.y / BAY);
    if (bx < 0 || by < 0 || bx >= um.X || by >= um.Y) continue;
    if (c.z < base) under[bx + by * um.X + Math.min(um.Z - 1, Math.floor(c.z / STOREY)) * um.X * um.Y] = 1;
    else surface.add(bx + by * um.X + Math.floor((c.z - base) / STOREY) * um.X * um.Y);
  }
  return { under, surface };
}

const out: Record<string, unknown> = { set: { bricks: u.set.bricks.length, patterns: u.set.patterns.length, ms: Math.round(u.ms), errors: u.errors, format: u.formatErrors, brickWalks } };
const kept: Array<{ name: string; seed: number; kinds: number; grid: Grid3; palette: Record<string, PaletteEntry>; under: Grid3; earth: string; rows: number[] }> = [];
/** The grid up to the middle of a row of bays (rows 0..y1): the cut is its front, seen from +y. */
const section = (g: Grid3, row: number): Grid3 => {
  const Y = Math.min(g.Y, row * BAY + BAY / 2);
  const cells = new Uint8Array(g.X * Y * g.Z);
  for (let z = 0; z < g.Z; z++) cells.set(g.cells.subarray(z * g.X * g.Y, z * g.X * g.Y + g.X * Y), z * g.X * Y);
  return { X: g.X, Y, Z: g.Z, cells, alphabet: g.alphabet, log: [], epoch: 0 };
};

for (const name of ['block', 'lot']) {
  const m = mod.massings.find((x) => x.name === name)!;
  for (const seed of seeds) {
    const mem0 = process.memoryUsage();
    const t0 = performance.now();
    const r = buildComplex(mod, mf, name, seed);
    const tComplex = performance.now() - t0;
    let ta = performance.now();
    const { massing } = runMassing(mod, m, mf[mod.dir + m.program], r.info.seed);
    const um = underMassing(massing, r, seed, { metro: m.ground === 'block', surfaceSet });
    const tMassing = performance.now() - ta;
    ta = performance.now();
    const masks = underMasks(u.set, um);
    let w = weave(u.set, masks, um.X, um.Y, um.Z, seed);
    let wseed = seed;
    for (let k = 1; !w.at && k <= 3; k++) w = weave(u.set, masks, um.X, um.Y, um.Z, (wseed = seed + 1000 * k));
    const tWave = performance.now() - ta;
    if (!w.at) {
      console.log(`${name} seme ${seed}: l'onda del sottosuolo non si chiude (${w.why})`);
      out[`${name}|${seed}`] = { wave: w.why };
      continue;
    }
    const fabric: Fabric = { set: u.set, X: um.X, Y: um.Y, Z: um.Z, at: w.at };
    // The graph of the faces, from the top of every stair that comes up (to a core, a mouth).
    const tops = um.stairs.map((s) => s.landing[0] + s.landing[1] * um.X + Math.max(...s.layers) * um.X * um.Y);
    const graph = reachedBays(fabric, tops);
    ta = performance.now();
    const j = join(r, um, fabric, surfaceSet);
    const tJoin = performance.now() - ta;
    // The world's cellar rule on the joined voxels (ADR-0091, T417): every floor under the ground reached from the ground storey.
    ta = performance.now();
    const ground = groundOfForm(j.grid, j.palette, 16, j.base);
    const tGround = performance.now() - ta;
    ta = performance.now();
    const walked = walkIn(j.grid, j.palette, 16, j.base, [], 1);
    const tWalk = performance.now() - ta;
    const byWalk = bayOfCells(walked.celle, um, j.base);
    // The complex alone, walked the same way: what the joints took from it, what they gave.
    ta = performance.now();
    const before = walkIn(r.grid, r.palette, 16, 0, [], 1);
    const tBefore = performance.now() - ta;
    const surfaceBefore = new Set<number>();
    for (const c of before.celle) {
      const bx = Math.floor(c.x / BAY), by = Math.floor(c.y / BAY);
      if (bx >= 0 && by >= 0 && bx < um.X && by < um.Y) surfaceBefore.add(bx + by * um.X + Math.floor(c.z / STOREY) * um.X * um.Y);
    }
    const brickAt = new Map(r.info.record.bays.map((b) => [b.at[0] + b.at[1] * um.X + b.at[2] * um.X * um.Y, b.brick]));
    const named = (i: number) => `${i % um.X},${Math.floor(i / um.X) % um.Y},${Math.floor(i / (um.X * um.Y))} ${brickAt.get(i) ?? '?'}`;
    const lostBays = [...surfaceBefore].filter((i) => !byWalk.surface.has(i)).map(named);
    const gainedBays = [...byWalk.surface].filter((i) => !surfaceBefore.has(i)).map(named);
    const lost = lostBays.length, gained = gainedBays.length;
    // Bay by bay: every bay a body stands in, reached by the walk and by the graph.
    const missing: string[] = [], onlyGraph: string[] = [], onlyWalk: string[] = [];
    let wanted = 0, reached = 0;
    for (let i = 0; i < um.X * um.Y * um.Z; i++) {
      const p = u.set.patterns[w.at[i]];
      if (!walkable(p)) continue;
      wanted++;
      const x = i % um.X, y = Math.floor(i / um.X) % um.Y, z = Math.floor(i / (um.X * um.Y));
      const a = !!graph[i], b = !!byWalk.under[i];
      if (b) reached++;
      else missing.push(`${x},${y},${z} ${p.brick.name}`);
      if (a && !b) onlyGraph.push(`${x},${y},${z} ${p.brick.name}`);
      if (b && !a) onlyWalk.push(`${x},${y},${z} ${p.brick.name}`);
    }
    const climbs = j.climbs.map((v) => ({ voxels: v, tiles: v / 16, climbable: climbable(v / 4) }));
    const mem1 = process.memoryUsage();
    const total = performance.now() - t0;
    const byKind: Record<string, number> = {};
    for (const [l, n] of Object.entries(um.counts)) byKind[UNDER_ROLES[l] ?? l] = n;
    const res = {
      surfaceSeed: r.info.seed,
      waveSeed: wseed,
      bays: byKind,
      stairs: um.stairs.map((s) => `${s.kind} ${s.landing.join(',')}→${s.flights.join(',')}`),
      manholes: um.manholes.length,
      exits: um.exits.map((e) => `${e.what} ${e.at.join(',')} ${'+x +y -x -y'.split(' ')[e.side]}`),
      refused: um.refused,
      dropped: um.dropped,
      overlaps: 0,
      wave: { tries: w.tries, ms: Math.round(tWave) },
      walk: { wanted, reached, missing: missing.slice(0, 12), onlyGraph: onlyGraph.slice(0, 12), onlyWalk: onlyWalk.length },
      // Without anything under the ground the rule says nothing (the world lays the complex on its ground).
      cellarRule: wanted ? !!(ground as { cellar?: boolean }).cellar : null,
      surface: { before: surfaceBefore.size, lost, gained, lostBays, gainedBays },
      changed: j.changed,
      climbs,
      grid: { voxels: `${j.grid.X}×${j.grid.Y}×${j.grid.Z}`, mb: mb(j.grid.cells.length), underMb: mb(um.X * um.Y * um.Z * BAY * BAY * STOREY) },
      memory: { rssMb: mb(mem1.rss), heapDeltaMb: mb(mem1.heapUsed - mem0.heapUsed), buffersDeltaMb: mb(mem1.arrayBuffers - mem0.arrayBuffers) },
      ms: { complex: Math.round(tComplex), massing: Math.round(tMassing), wave: Math.round(tWave), join: Math.round(tJoin), ground: Math.round(tGround), walk: Math.round(tWalk), walkBefore: Math.round(tBefore), total: Math.round(total) },
    };
    out[`${name}|${seed}`] = res;
    console.log(
      `${name} seme ${seed}: ${um.stairs.length} scale (${res.stairs.join('; ')}), ${um.manholes.length} tombini, rifiutati ${um.refused}${um.dropped.length ? `, rinunciati ${um.dropped.join(' ')}` : ''}; ` +
        `cammino ${reached}/${wanted} vani${missing.length ? ` (mancano ${missing.slice(0, 4).join(', ')})` : ''}, solo grafo ${onlyGraph.length}, regola della cantina ${res.cellarRule === null ? '—' : res.cellarRule ? 'sì' : 'NO'}; ` +
        `superficie ${surfaceBefore.size} vani, persi ${lost} [${lostBays.join('; ')}], nuovi ${gained} [${gainedBays.join('; ')}]; giunti ${JSON.stringify(j.changed)}; salite ${climbs.map((c) => `${c.tiles.toFixed(2)} caselle${c.climbable ? '' : ' NO'}`).join(', ')}; ` +
        `griglia ${res.grid.voxels} ${res.grid.mb} MB; tempi ${JSON.stringify(res.ms)}`,
    );
    // The photos of a massing: the seed whose underground has the most kinds of stairs (the first, at a tie).
    const kinds = new Set(um.stairs.map((st) => st.kind)).size;
    if (photos && kinds > (kept.find((k) => k.name === name)?.kinds ?? -1)) {
      const earth = j.symbol.E;
      const underGrid: Grid3 = { X: j.grid.X, Y: j.grid.Y, Z: j.base, cells: j.grid.cells.subarray(0, j.grid.X * j.grid.Y * j.base), alphabet: j.grid.alphabet, log: [], epoch: 0 };
      // The sections: through the metro's platform (the first metro stair's row) and through the middle row (a sewer under its street).
      const metro = um.stairs.find((st) => st.kind === 'metro');
      const rows = [...(metro ? [metro.landing[1]] : []), Math.floor(um.Y / 2)];
      const at = kept.findIndex((k) => k.name === name);
      if (at >= 0) kept.splice(at, 1);
      kept.push({ name, seed, kinds, grid: j.grid, palette: j.palette, under: underGrid, earth, rows });
    }
  }
}

if (photos) {
  fs.mkdirSync(path.join(here, 'foto'), { recursive: true });
  const write = (pic: Picture, name: string) => fs.writeFileSync(path.join(here, 'foto', name), png(pic));
  for (const k of kept) {
    const noEarth = Object.fromEntries(Object.entries(k.palette).filter(([ch]) => ch !== k.earth));
    // The underground alone, the earth hidden (from the front and from the back); the joined complex cut through a row, the earth kept.
    const shots = [render(k.under, noEarth, 0, DEFAULT_RENDER), render(k.under, noEarth, 2, DEFAULT_RENDER)];
    const width = k.grid.X > 224 ? 620 : 420;
    console.log(`foto: ${k.name} seme ${k.seed}`);
    write(sheet(shots.map((s) => shrink(s, width)), 1, 10, bg), `${k.name}-sottosuolo.png`);
    write(sheet(k.rows.map((row) => shrink(render(section(k.grid, row), k.palette, 0, DEFAULT_RENDER), width)), 1, 10, bg), `${k.name}-sezioni.png`);
    write(shrink(render(k.grid, k.palette, 0, DEFAULT_RENDER), width), `${k.name}-da-fuori.png`);
  }
}

if (jsonOut) {
  fs.mkdirSync(path.dirname(path.resolve(jsonOut)), { recursive: true });
  fs.writeFileSync(path.resolve(jsonOut), JSON.stringify(out, null, 1) + '\n');
  console.log(`misure in ${jsonOut}`);
}
