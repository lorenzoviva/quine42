// T687: where a world has water that ends at different heights (a body of water with steps), without writing anything:
//   npx vite-node lab/scripts/acqua-gradini.ts -- universes/<nome> [--esempi 12]
//   npx vite-node lab/scripts/acqua-gradini.ts -- western|pirates|… [--griglia 4] [--esempi 12]
// A kernel on the local models loads every plan of the universe's name and seed in maps/ (`reloadPlanned`, no call), or makes the world of
// an ambientazione offline (a Genesis on the local models) and plans the places of a square around the start; then it reads every two
// tiles of water beside each other (the liquid layer, across the places' borders too) and their surface as the feet have it (`groundAt`).
// Each step is told by where it is (inside a place, on the border of two) and by what the relief has there: a cascade of its still water
// (`Relief.still`, T687: two bodies more than a step apart, at a cliff of the relief) or not.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { readConfig } from '../../src/kernel/universe';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { LEVEL } from '../../src/kernel/relief';
import { STEP } from '../../src/kernel/network';
import { WORLD_THEMES } from '../../src/kernel/themes';
import type { ChunkRecord, ChunkStore } from '../../src/kernel/chunks';

const args = process.argv.filter((a) => a !== '--').slice(2);
const shown = Number(args[args.indexOf('--esempi') + 1]) || 12;
const theme = WORLD_THEMES.find((t) => t.id === args[0]);
const k = theme ? await offline(theme.text, Number(args[args.indexOf('--griglia') + 1]) || 4) : await fromDisk(path.resolve(args[0]));

/** The world of an ambientazione on the local models, the places of a square of side 2g + 1 around the start planned. */
async function offline(text: string, g: number): Promise<Kernel> {
  const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
  await k.runGenesis(text);
  for (let cy = -g; cy <= g; cy++) for (let cx = -g; cx <= g; cx++) await k.planAhead(cx, cy);
  console.log(`${args[0]} offline, seme ${k.config.seed}: ${(2 * g + 1) ** 2} luoghi pianificati`);
  return k;
}

/** A universe on disk, every plan of its name and seed loaded as it is. */
async function fromDisk(dir: string): Promise<Kernel> {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const files: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = await fs.readFile(path.join(dir, p), 'utf8');
  const up = prepareUniverse(files, bundledFiles);
  const cfg = readConfig(up.files).config;
  const store: ChunkStore = {
    async load(key) {
      const t = await fs.readFile(path.join(dir, 'maps', `${key.replace(/[:,]/g, '_')}.json`), 'utf8').catch(() => undefined);
      return t ? (JSON.parse(t) as ChunkRecord) : undefined;
    },
    async save() {},
    async clear() {},
  };
  const k = await Kernel.boot({ files: up.files, store: memoryStore(), ai: new MockAiModels(), chunks: store });
  const maps = (await fs.readdir(path.join(dir, 'maps'))).filter((f) => f.endsWith('.json'));
  const places = maps.map((f) => /_(-?\d+)_(-?\d+)\.json$/.exec(f)).filter((m): m is RegExpExecArray => !!m).map((m) => [Number(m[1]), Number(m[2])] as const);
  let loaded = 0;
  for (const [cx, cy] of places) if (await k.reloadPlanned(cx, cy)) loaded++;
  console.log(`${cfg.name} seme ${cfg.seed}: ${loaded} luoghi caricati su ${places.length} piani`);
  return k;
}
const S = k.config.chunkSize;
const liquid = (col: number, row: number) => {
  const code = k.tileAt(col, row);
  return !!code && k.palette[code]?.layer === 'liquid';
};
const lv = (col: number, row: number) => Math.round(k.groundAt(col + 0.5, row + 0.5) / LEVEL);
const chunks = [...k.chunks.values()].filter((ch) => ch.stage === 'planned');
const has = new Set(chunks.map((ch) => ch.key));
console.log(`mare ${k.seaLevel}, rilievo ${k.nature().relief ?? 'collinare'}`);

interface Step { a: [number, number]; b: [number, number]; la: number; lb: number; border: boolean; cascade: boolean }
const steps: Step[] = [];
let pairs = 0;
for (const ch of chunks)
  for (let i = 0; i < S * S; i++) {
    const col = ch.cx * S + (i % S), row = ch.cy * S + Math.floor(i / S);
    if (!liquid(col, row)) continue;
    for (const [dc, dr] of [[1, 0], [0, 1]]) {
      const nc = col + dc, nr = row + dr;
      if (!has.has(`${Math.floor(nc / S)},${Math.floor(nr / S)}`) || !liquid(nc, nr)) continue;
      pairs++;
      const la = lv(col, row), lb = lv(nc, nr);
      if (la === lb) continue;
      // A cascade of the relief: both tiles still water of the relief, on two bodies more than a step apart.
      const sa = k.relief.still(col, row), sb = k.relief.still(nc, nr);
      const cascade = sa !== undefined && sb !== undefined && Math.abs(sa - sb) > STEP;
      steps.push({ a: [col, row], b: [nc, nr], la, lb, border: Math.floor(nc / S) !== ch.cx || Math.floor(nr / S) !== ch.cy, cascade });
    }
  }

// The bodies of water of the loaded world (joined by their sides across the borders) and how many surfaces each has.
const seen = new Set<string>();
const bodies: Array<{ tiles: number; levels: Map<number, number>; places: Set<string>; at: [number, number] }> = [];
for (const ch of chunks)
  for (let i = 0; i < S * S; i++) {
    const col = ch.cx * S + (i % S), row = ch.cy * S + Math.floor(i / S);
    if (seen.has(`${col},${row}`) || !liquid(col, row)) continue;
    const body = { tiles: 0, levels: new Map<number, number>(), places: new Set<string>(), at: [col, row] as [number, number] };
    const queue: Array<[number, number]> = [[col, row]];
    seen.add(`${col},${row}`);
    while (queue.length) {
      const [c, r] = queue.pop()!;
      body.tiles++;
      body.levels.set(lv(c, r), (body.levels.get(lv(c, r)) ?? 0) + 1);
      body.places.add(`${Math.floor(c / S)},${Math.floor(r / S)}`);
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr, key = `${nc},${nr}`;
        if (seen.has(key) || !has.has(`${Math.floor(nc / S)},${Math.floor(nr / S)}`) || !liquid(nc, nr)) continue;
        seen.add(key);
        queue.push([nc, nr]);
      }
    }
    bodies.push(body);
  }

const inside = steps.filter((s) => !s.border), border = steps.filter((s) => s.border);
const by = (list: Step[]) => {
  const out: Record<number, number> = {};
  for (const s of list) out[Math.abs(s.la - s.lb)] = (out[Math.abs(s.la - s.lb)] ?? 0) + 1;
  return JSON.stringify(out);
};
const falls = steps.filter((s) => s.cascade);
console.log(`coppie d'acqua accanto: ${pairs}; a livelli diversi: ${steps.length} (dentro un luogo ${inside.length} ${by(inside)}, sul bordo di due ${border.length} ${by(border)}; dislivello: coppie)`);
console.log(`di queste, cascate del rilievo (dirupo fra due masse d'acqua ferma): ${falls.length} ${by(falls)}; altre: ${steps.length - falls.length} ${by(steps.filter((s) => !s.cascade))}`);
// How far under the surface the relief gives it the water lies (its banks over it): the deepest, and how many tiles more than 8 levels under.
let deepest = 0, sunk = 0;
for (const ch of chunks)
  for (let i = 0; i < S * S; i++) {
    const col = ch.cx * S + (i % S), row = ch.cy * S + Math.floor(i / S);
    if (!liquid(col, row)) continue;
    const under = Math.max(k.seaLevel, k.relief.level(col, row)) - lv(col, row);
    deepest = Math.max(deepest, under);
    if (under > 8) sunk++;
  }
console.log(`acqua sotto la superficie del rilievo: al più ${deepest} livelli; caselle a più di 8: ${sunk}`);
const stepped = bodies.filter((b) => b.levels.size > 1).sort((a, b) => b.tiles - a.tiles);
console.log(`masse d'acqua: ${bodies.length}; con più di un pelo: ${stepped.length}`);
for (const b of stepped.slice(0, shown))
  console.log(`  da (${b.at}) ${b.tiles} caselle in ${b.places.size} luoghi, peli ${JSON.stringify(Object.fromEntries([...b.levels].sort((x, y) => x[0] - y[0])))}`);
const sample = (s: Step) => {
  const tile = (c: number, r: number) => `${k.tileAt(c, r)} rilievo ${k.relief.level(c, r)} letto ${k.relief.bed(c, r)} acqua ${lv(c, r)}`;
  return `  ${s.cascade ? 'C' : ' '} (${s.a}) ${tile(...s.a)} | (${s.b}) ${tile(...s.b)}`;
};
console.log('esempi sul bordo (C: cascata del rilievo):');
for (const s of border.sort((x, y) => Math.abs(y.la - y.lb) - Math.abs(x.la - x.lb)).slice(0, shown)) console.log(sample(s));
if (inside.length) {
  console.log('esempi dentro un luogo:');
  for (const s of inside.slice(0, shown)) console.log(sample(s));
}
process.exit(0);
