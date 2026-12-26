// T780 (ADR-0446): the shapes of the stamps a program draws (`StampDef.program`, src/kernel/stampprogram.ts), looked at while one writes them. Read only.
//
//   npx vite-node lab/scripts/timbri-a-programma.ts -- [--forma dungeon] [--file prova.xml] [--semi 1000] [--mostra 6] [--terra aperta]
//       the drawing on seven lands (open, a river's bed across, a brook, a street on one side, on two, on four, a shore): how often, its box, its halls, the
//       time of one; with --mostra some of them, tile by tile, on the land of --terra. --file, a program not in the seed yet, in place of the shape's.
//   npx vite-node lab/scripts/timbri-a-programma.ts -- --universo ../mondi-t743/universes/orichalcum --ambiente miniere-valle-bruna [--raggio 5]
//       an environment of a universe laid, as if composed now, on its places around the start: where it draws, the doors nobody reaches, the halls a
//       cliff parts, the time of a place. The universe is read, never written.

import fs from 'node:fs';
import path from 'node:path';
import type { ChunkPlan } from '../../src/kernel/agents/cartography';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { bundledFiles } from '../../src/kernel/bundle';
import { COEFFICIENT_KEYS } from '../../src/kernel/coefficients';
import { Kernel } from '../../src/kernel/kernel';
import type { LayoutResult } from '../../src/kernel/layout';
import { STEP } from '../../src/kernel/network';
import type { Relief } from '../../src/kernel/relief';
import { memoryStore, Repo } from '../../src/kernel/repo';
import { drawProgram, stampLand, STAMP_PROGRAM_LETTERS, type StampDrawing, type StampProgram } from '../../src/kernel/stampprogram';
import { SEED_STAMPS, stampProgramOf } from '../../src/kernel/stamps';
import type { FileMap } from '../../src/kernel/types';
import { prepareUniverse } from '../../src/kernel/universes';
import { STRUCTURE_VPT } from '../../src/mj/classes';

const S = 18;
const argv = process.argv.slice(2).filter((a) => a !== '--');
const opt = (n: string, d: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : d);

/** The lands: `h` a tile that is not the stamp's, `w` a water it may cover, `g` its own. */
const LANDS: Record<string, (x: number, y: number, seed: number) => 'g' | 'w' | 'h'> = {
  aperta: () => 'g',
  fiume: (x, y, seed) => (Math.abs(y - (8 + Math.round(3 * Math.sin((x + seed) / 4)))) <= 1 ? 'h' : 'g'),
  ruscello: (x, y, seed) => (Math.abs(x + ((seed % 3) - 1) * (y - 9) - 7 - (seed % 5)) <= 1 ? 'w' : 'g'),
  via: (x) => (x < 5 ? 'h' : 'g'),
  incrocio: (x, y) => (x < 5 || y < 5 ? 'h' : 'g'),
  isolato: (x, y) => (x < 5 || y < 5 || x > 12 || y > 12 ? 'h' : 'g'),
  riva: (x, y, seed) => (x + y + (seed % 5) < 14 ? 'w' : 'g'),
};

function landOf(kind: string, seed: number): Uint8Array {
  const cells = Array.from({ length: S * S }, (_, i) => LANDS[kind](i % S, Math.floor(i / S), seed));
  const held = new Set(cells.flatMap((c, i) => (c === 'h' ? [i] : [])));
  return stampLand(cells, S, S, held, undefined, { vpt: STRUCTURE_VPT, ground: { walked: 'g', swum: 'w', deep: '' } });
}

const quantile = (a: number[], p: number) => (a.length ? [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(p * a.length))] : NaN);
const spread = (a: number[]) => `${quantile(a, 0)}-${quantile(a, 0.5)}-${quantile(a, 1)}`;

function print(some: Array<{ head: string; tiles: string }>): void {
  for (let i = 0; i < some.length; i += 6) {
    const row = some.slice(i, i + 6);
    console.log(`\n${row.map((p) => p.head.padEnd(S + 3)).join('')}`);
    for (let y = 0; y < S; y++) console.log(row.map((p) => p.tiles.slice(y * S, y * S + S)).join('   '));
  }
}

function onLands(shape: string): void {
  const file = opt('file', '');
  const seed = stampProgramOf(shape, { programs: true, stamps: SEED_STAMPS });
  const def: StampProgram | undefined = file ? { ...seed, program: fs.readFileSync(file, 'utf8').replace(/\r/g, '').trim().split('\n') } : seed;
  if (!def) throw new Error(`${shape} non è una forma a programma: ${Object.keys(SEED_STAMPS).filter((id) => SEED_STAMPS[id].program).join(', ')}`);
  const seeds = Number(opt('semi', '300'));
  console.log(`${shape}${file ? ` (${file})` : ''}, ${seeds} semi per terra\n`);
  console.log('| Terra | Disegnata | Larghezza (min-metà-max) | Altezza | Caselle di sale | Sotto il minimo | Tempo |');
  console.log('|---|---:|---:|---:|---:|---:|---:|');
  for (const kind of Object.keys(LANDS)) {
    const good: StampDrawing[] = [];
    const why = new Map<string, number>();
    const t0 = performance.now();
    for (let r = 1; r <= seeds; r++) {
      const d = drawProgram(def, landOf(kind, r), S, S, r * 7919);
      if (typeof d === 'string') why.set(d, (why.get(d) ?? 0) + 1);
      else good.push(d);
    }
    const ms = (performance.now() - t0) / seeds;
    const small = def.least ? good.filter((d) => d.box[0] < def.least![0] || d.box[1] < def.least![1]).length : 0;
    console.log(`| ${kind} | ${good.length} | ${spread(good.map((d) => d.box[0]))} | ${spread(good.map((d) => d.box[1]))} | ${spread(good.map((d) => d.halls.length))} | ${small} | ${ms.toFixed(1)} ms |`);
    for (const [w, n] of why) console.log(`  ${n} volte: ${w}`);
  }
  const show = Number(opt('mostra', '6'));
  const kind = opt('terra', 'aperta');
  const some: Array<{ head: string; tiles: string }> = [];
  for (let r = 1; r <= show; r++) {
    const land = landOf(kind, r);
    const d = drawProgram(def, land, S, S, r * 7919);
    const tiles = Array.from({ length: S * S }, (_, i) => {
      const role = typeof d === 'string' ? undefined : d.roles.get(i);
      return role ? STAMP_PROGRAM_LETTERS[role] : land[i] === 0 ? ' ' : land[i] === 2 ? '~' : '.';
    }).join('');
    some.push({ head: typeof d === 'string' ? `${r}: niente` : `${r}: ${d.box.join('×')}, ${d.halls.length}`, tiles });
  }
  print(some);
}

async function onUniverse(dir: string, layoutId: string): Promise<void> {
  (Repo.prototype as unknown as { persist: () => void }).persist = () => undefined;
  const files: FileMap = {};
  const walk = (d: string, base: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('.')) continue;
      const rel = base ? `${base}/${e.name}` : e.name;
      if (!e.isDirectory()) files[rel] = fs.readFileSync(path.join(d, e.name), 'utf8').replace(/\r\n/g, '\n');
      else if (rel !== 'maps') walk(path.join(d, e.name), rel);
    }
  };
  walk(dir, '');
  const up = prepareUniverse(files, bundledFiles).files;
  const cfg = JSON.parse(up['universe.json']);
  up['universe.json'] = JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: Object.fromEntries(COEFFICIENT_KEYS.map((k) => [k, 0])), actor: { on: false } } });
  const k = await Kernel.boot({ files: up, store: memoryStore(), ai: new MockAiModels() });
  if (!k.content.layouts[layoutId]) throw new Error(`${dir} non ha l'ambiente ${layoutId}: ${Object.keys(k.content.layouts).join(', ')}`);
  const priv = k as unknown as {
    genDraft(cx: number, cy: number): string;
    hasHydro(band: number): boolean;
    pathCode(): string;
    relief: Relief;
    layoutOf(ch: unknown, plan: ChunkPlan, path: string, quiet: boolean): { result: LayoutResult; tiles: string };
  };
  const R = Number(opt('raggio', '5'));
  const some: Array<{ head: string; tiles: string }> = [];
  let places = 0, drawn = 0, shut = 0, parted = 0, ms = 0;
  for (let cy = -R; cy <= R; cy++)
    for (let cx = -R; cx <= R; cx++) {
      const draft = priv.genDraft(cx, cy);
      if ([...draft].filter((c) => k.palette[c] && k.palette[c].layer !== 'liquid' && k.palette[c].layer !== 'void').length < (S * S) / 2) continue;
      const plan: ChunkPlan = { place: { name: '', description: '' }, layout: layoutId, objects: [], ground: [], fresh: [], runes: [], vpt: STRUCTURE_VPT, swim: true, climates: true, nature: true, ...(priv.hasHydro(0) ? { hydro: true } : {}), streets: true, cuts: true, metric: true, stampPrograms: true, carved: true, footDoors: true };
      const t0 = performance.now();
      const { result, tiles } = priv.layoutOf({ cx, cy, key: `${cx},${cy}`, draft }, plan, priv.pathCode(), true);
      ms += performance.now() - t0;
      places++;
      if (!result.halls) continue;
      drawn++;
      shut += [...tiles].filter((c, i) => k.palette[c]?.layer === 'door' && !result.reachable.has(i)).length;
      const level = (i: number) => priv.relief.level(cx * S + (i % S), cy * S + Math.floor(i / S));
      for (const i of result.halls) for (const d of [1, S]) if (result.halls.has(i + d) && Math.abs(level(i) - level(i + d)) > STEP) parted++;
      if (some.length < Number(opt('mostra', '6'))) some.push({ head: `${cx},${cy}: ${result.halls.size}`, tiles });
    }
  console.log(`${dir}, ${layoutId}: ${places} luoghi con almeno metà terra, disegnati ${drawn}; porte che nessuno raggiunge ${shut}, sale divise da un dirupo ${parted}; ${(ms / Math.max(1, places)).toFixed(1)} ms a luogo.`);
  print(some);
}

async function main(): Promise<void> {
  if (argv.includes('--universo')) await onUniverse(path.resolve(opt('universo', '')), opt('ambiente', 'dungeon'));
  else onLands(opt('forma', 'dungeon'));
  process.exit(0);
}

main().catch((e) => {
  console.error((e as Error).stack ?? (e as Error).message);
  process.exit(1);
});
