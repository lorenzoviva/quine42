// T744 (ADR-0413): a passenger on a run of a line of a universe on the disk, in Node: what the proof in the browser sees, said in numbers.
//   npx vite-node lab/banco/fuori-griglia/corsa.ts -- universes/<nome> [--corsa net.rail:0:0:-2] [--da 0] [--verso 1] [--passo 60] [--posto lx,ly]
// The universe is read and not written. The run named (`vie.ts --corse` lists them; the first with a way of the field without `--corsa`) is
// waited at its stop `--da` going `--verso` (1 toward its last stop, -1 back), the wanderer gets on its middle car and rides to the stop
// after; `--posto`: at that point of its floor (tiles from its middle: across, along), where a body stands there. Printed: the stops, how far the passenger drifts on the floor of the car (0: carried all along), where they left it, and what stopped
// their body where it was not carried (the tiles under its corners, the works, the forms).
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../../src/kernel/bundle';
import { prepareUniverse } from '../../../src/kernel/universes';
import { Kernel } from '../../../src/kernel/kernel';
import { memoryStore } from '../../../src/kernel/repo';
import { MemoryChunks } from '../../../src/kernel/chunks';
import { MockAiModels } from '../../../src/kernel/ai/mock';
import { lineWay, nextAt, stretchKey, stretchOf, type Stretch, type Timetable } from '../../../src/kernel/trains';
import { offDeck, onDeck } from '../../../src/kernel/vehicle';
import type { WorldNets } from '../../../src/kernel/worldnet';

const args = process.argv.filter((a) => a !== '--').slice(2);
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const dir = path.resolve(args[0] ?? '');
const dt = 1 / Number(opt('--passo') ?? 60);

const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
const raw: Record<string, string> = {};
for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) raw[p] = await fs.readFile(path.join(dir, p), 'utf8');
const files = prepareUniverse(raw, bundledFiles).files;
// Alone, whatever the game of the universe: the kernel of the page, its one wanderer.
const cfg = JSON.parse(files['universe.json']);
files['universe.json'] = JSON.stringify({ ...cfg, game: { ...cfg.game, mode: 'single' } }, null, 2);
const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
interface Inside {
  time: number;
  runs: Map<string, { plan: { tt: Timetable } }>;
  worldNets(): WorldNets | undefined;
  servedLines(): ReadonlyArray<{ service: { net: string }; n: number; long: number }>;
  worksBox(x: number, y: number, r: number, z: number | undefined): { lifted: Set<string>; blocked: boolean } | undefined;
  formsUnder(x: number, y: number, r: number): Array<{ s: { id: number; x: number; y: number; yaw: number } }>;
  formBlocks(x: number, y: number, r: number, z?: number): boolean;
  levelAtTile(col: number, row: number): number;
  bodyTile(col: number, row: number, heavy: boolean, under?: boolean): boolean;
  acrossRise(x: number, y: number, r: number): boolean;
}
const inside = k as unknown as Inside;
const nets = inside.worldNets();
if (!nets) throw new Error('il mondo non ha reti');
const S = nets.S;

// The run: the one named, or the first whose way runs on a way of the field.
const wanted = opt('--corsa');
let stretch: Stretch | undefined, way: ReturnType<typeof lineWay>;
// As the kernel serves its lines (`servedLines`): how many spans a run goes, how long its train is.
for (const line of inside.servedLines()) {
  const type = nets.types.find((t) => t.id === line.service.net);
  if (!type) continue;
  for (const s of nets.spansIn(-4, -4, 3, 3).filter((x) => x.net === type.id && x.made)) {
    const st = stretchOf(nets, type.id, s.d, s.d === 0 ? s.j : s.i, s.d === 0 ? s.i : s.j, line.n, k.config.seed);
    if (!st || (wanted && stretchKey(st) !== wanted)) continue;
    const w = lineWay(nets, st, line.long, type.radius);
    if (!w || (!wanted && !w.path.steps.some((e) => e.p.free))) continue;
    (stretch = st), (way = w);
    break;
  }
  if (stretch) break;
}
if (!stretch || !way) throw new Error(`nessuna corsa ${wanted ?? 'con una via del campo'}`);
const key = stretchKey(stretch);
const from = Number(opt('--da') ?? 0), dir1 = Number(opt('--verso') ?? 1) < 0 ? -1 : 1;
const to = from + dir1;
if (!(from >= 0 && to >= 0 && from < way.stops.length && to < way.stops.length)) throw new Error(`la corsa ha ${way.stops.length} fermate`);
console.log(`# corsa ${key}: fermate ${way.stops.map((u) => `${way!.path.pose(u).x.toFixed(0)},${way!.path.pose(u).y.toFixed(0)}`).join(' → ')}; da ${from} a ${to}`);

const lo = Math.min(way.stops[from], way.stops[to]), hi = Math.max(way.stops[from], way.stops[to]);
const places = new Set<string>();
for (let u = Math.max(0, lo - 24); u <= Math.min(way.path.len, hi + 24); u += 6) {
  const p = way.path.pose(u);
  for (const ox of [-14, 0, 14]) for (const oy of [-14, 0, 14]) places.add(`${Math.floor((p.x + ox) / S)},${Math.floor((p.y + oy) / S)}`);
}
for (const p of places) await k.planAhead(...(p.split(',').map(Number) as [number, number]));
k.carpet()!.active = false;
const settle = async (n: number, each?: () => void) => {
  for (let i = 0; i < n; i++) {
    k.tick(dt);
    if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0));
    const w = k.wandererPos(), c = k.carpet()!;
    (c.ox += w.x), (c.oy += w.y), (w.x = 0), (w.y = 0);
    each?.();
  }
};
const at0 = way.path.pose(way.stops[from]);
{
  const p = k.wandererPos();
  Object.assign(k.carpet()!, { ox: at0.x + Math.cos(at0.heading) * 2 - p.x, oy: at0.y - Math.sin(at0.heading) * 2 - p.y });
  delete p.z;
}
await settle(1);
for (let i = 0; i < 80 && [...places].some((p) => k.chunks.get(p)?.stage !== 'planned' && Math.hypot(+p.split(',')[0] * S + 9 - at0.x, +p.split(',')[1] * S + 9 - at0.y) < 30); i++) await settle(10);
k.pumpLines(true);
const run = () => k.runsSeen().find((r) => r.key === key);
for (let i = 0; i < 40 && !run(); i++) {
  await settle(30);
  k.pumpLines(true);
}
if (!run()) throw new Error(`la corsa non è nel mondo: ci sono ${k.runsSeen().map((r) => r.key).join(' ') || 'nessuna'}; il viandante a ${JSON.stringify(k.wandererCarpet())}`);
const tt = inside.runs.get(key)!.plan.tt;
let leap = 12;
for (let n = 0; n < 8; n++) {
  const next = nextAt(tt, from, inside.time + leap)!;
  if (next.way === dir1 || from === 0 || from === way.stops.length - 1) {
    leap += next.wait;
    break;
  }
  leap += next.wait + 30;
}
inside.time += leap - 12;
await settle(1);
for (const id of k.ecs.query('vehicle', 'form')) {
  const f = k.ecs.get(id, 'form');
  await k.forms.wait(f.model, f.seed, f.tint);
}
for (let n = 0; n < 4000 && !(run()!.now.standing && run()!.now.open && run()!.now.stop === from); n++) await settle(1);
let cars = run()!.cars as number[];
console.log(`alla fermata: ${JSON.stringify(run()!.now)}; carrozze ${cars.map((c) => `${k.ecs.get(c, 'pos').x.toFixed(1)},${k.ecs.get(c, 'pos').y.toFixed(1)}`).join(' ')}`);
await k.perform(cars[1], 'board');
await settle(1);
if (k.aboard() !== cars[1]) throw new Error(`non si sale: ${JSON.stringify(k.actionsFor(cars[1]).find((o) => o.id === 'board'))}`);
// The place asked on its floor, where a body stands there.
const seat = opt('--posto')?.split(',').map(Number);
if (seat?.length === 2 && seat.every(Number.isFinite)) {
  const pose = k.vehiclePose(cars[1])!;
  const [x, y] = offDeck(pose, seat[0], seat[1]);
  const c = k.wandererCarpet(), z = k.wandererPos().z;
  if (!k.bodyFree(x, y, 0.25, z) || k.deckAt(x, y, z) !== cars[1]) throw new Error(`a ${seat} del pianale non si sta`);
  Object.assign(k.carpet()!, { ox: k.carpet()!.ox + x - c.x, oy: k.carpet()!.oy + y - c.y });
  await settle(1);
}
console.log(`a bordo a ${onDeck(k.vehiclePose(cars[1])!, k.wandererCarpet().x, k.wandererCarpet().y).map((n) => n.toFixed(2))} del pianale (di traverso, per lungo)`);

const real = k.bodyFree.bind(k);
const stops = new Map<string, string>();
let riding = false, failed = 0;
(k as unknown as { bodyFree: typeof k.bodyFree }).bodyFree = (x, y, r, z, fromAt) => {
  const ok = real(x, y, r, z, fromAt);
  if (!ok && riding) {
    failed++;
    const corners = [[-r, -r], [r, -r], [-r, r], [r, r]].map(([dx, dy]) => `${Math.floor(x + dx)},${Math.floor(y + dy)}: ponte ${k.deckAt(x + dx, y + dy, z, 0.5) ?? '-'} livello ${inside.levelAtTile(Math.floor(x + dx), Math.floor(y + dy))} libera ${inside.bodyTile(Math.floor(x + dx), Math.floor(y + dy), false)}`);
    const works = inside.worksBox(x, y, r, z);
    const forms = inside.formBlocks(x, y, r, z);
    const under = inside.formsUnder(x, y, r).map(({ s }) => `${s.id}:${k.ecs.get(s.id, 'module')?.id ?? '?'}@${s.x.toFixed(1)},${s.y.toFixed(1)} yaw ${s.yaw.toFixed(2)}`);
    const why = works?.blocked ? 'opere' : forms ? 'forme' : inside.acrossRise(x, y, r) ? 'salto' : 'caselle';
    const place = `${why} ${Math.floor(x)},${Math.floor(y)}`;
    if (!stops.has(place) && stops.size < 12)
      stops.set(place, JSON.stringify({ x: +x.toFixed(2), y: +y.toFixed(2), z: z === undefined ? null : +z.toFixed(3), corners, works: works && { blocked: works.blocked, lifted: [...works.lifted] }, forms, under, car: k.vehiclePose(cars[1]), rail: k.railAt(cars[1]), ground: +k.groundAt(x, y).toFixed(3), floor: +k.floorAt(x, y, z).toFixed(3) }));
  }
  return ok;
};
const on = k.carriedOn(k.wandererEntity)!;
let drift = 0, left = '', ticks = 0;
const ridden = new Set<string>();
riding = true;
for (let n = 0; n < 12000 && !(run()!.now.standing && run()!.now.stop === to && run()!.now.open); n++) {
  await settle(1, () => {
    ticks++;
    const at = k.railAt(cars[1]);
    if (at) ridden.add(at.piece);
    const now = k.carriedOn(k.wandererEntity);
    if (now?.vehicle === cars[1]) drift = Math.max(drift, Math.hypot(now.lx - on.lx, now.ly - on.ly));
    else left ||= JSON.stringify({ tick: ticks, aboard: k.aboard() ?? null, me: k.wandererCarpet(), car: k.vehiclePose(cars[1]), rail: at });
  });
  cars = run()!.cars as number[];
}
riding = false;
console.log(`arrivo: ${JSON.stringify(run()!.now)} dopo ${ticks} passi; pezzi percorsi ${ridden.size} (${[...ridden].filter((p) => p.startsWith('f')).length} di via)`);
console.log(`a bordo fino in fondo: ${left ? 'NO' : 'sì'}; deriva sul pianale ${drift.toFixed(3)} caselle; passi in cui il corpo non è stato portato ${failed}`);
if (left) console.log(`lasciato: ${left}`);
for (const [place, what] of stops) console.log(`fermo (${place}): ${what}`);
console.log(`guasti: ${JSON.stringify(k.faults.list())}`);
process.exit(0);
