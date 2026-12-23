// T740 (C18 of the chain of docs/design/catena-delle-scale.md §§ 6.3, 8.2): the nets over the ground on a universe of the disk with places
// planned before them (a copy prepared by lab/banco/reti-aeree/prepara.mjs: the streets of T733 and the pneumatic tubes, a module of the
// universe). It is opened as the browser takes it and **never written**: the land is surveyed, the ladder decides the works sites, their
// stages go on a day at a time; what must not change is compared before and after (no lot, no structure, no level off the strips, a tile
// changed only where the works hold it), the masts and the spans are counted, the mouths found where the kernel furnished their spots, and
// a wanderer enters a mouth and rides the tubes to another one (`k.perform(…, 'act:entra')`: the universe's Lua does the rest).
//
//   npx vite-node lab/scripts/reti-aeree.ts -- universes/<nome> [--json <file>] [--viaggi 3]
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { Kernel, type Chunk } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MemoryChunks } from '../../src/kernel/chunks';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { LEVEL } from '../../src/kernel/relief';
import { NO_SITE, SITE_DONE, readLand, readPlanWorks } from '../../src/kernel/netsite';
import { NO_WORK } from '../../src/kernel/seatworks';

const args = process.argv.slice(2).filter((a) => a !== '--');
const valued = new Set(['--json', '--viaggi']);
const dir = args.find((a, i) => !a.startsWith('--') && !valued.has(args[i - 1]));
if (!dir) {
  console.error('uso: npx vite-node lab/scripts/reti-aeree.ts -- universes/<nome> [--json <file>] [--viaggi 3]');
  process.exit(1);
}
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);

const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
const raw: Record<string, string> = {};
for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) raw[p] = readFileSync(path.join(dir, p), 'utf8');
const prepared = prepareUniverse(raw, bundledFiles);
const chunks = new MemoryChunks();
const stored: Array<[number, number]> = [];
for (const f of readdirSync(path.join(dir, 'maps'))) {
  const m = /^(.+)_(-?\d+)_(-?\d+)\.json$/.exec(f);
  if (!m) continue;
  const head = m[1].split('_');
  const key = `${head.slice(0, -2).join('_')}:${head[head.length - 2]}:${head[head.length - 1]}:${m[2]},${m[3]}`;
  const rec = JSON.parse(readFileSync(path.join(dir, 'maps', f), 'utf8'));
  await chunks.save(key, rec.plan ? rec : { plan: rec });
  stored.push([Number(m[2]), Number(m[3])]);
}
const t0 = Date.now();
const k = await Kernel.boot({ files: prepared.files, store: memoryStore(), ai: new MockAiModels(), chunks });
type Inner = { prepareNets(): Promise<void>; advanceWorks(ch: Chunk): boolean; rideTick(dt: number): void; rides: Map<number, unknown> };
const inner = k as unknown as Inner;
const S = k.config.chunkSize;
console.log(`universo ${path.basename(dir)}: ${stored.length} luoghi con un piano; tipi di rete: ${k.netKinds().map((t) => `${t.id} (${t.level}, ${typeof t.route === 'string' ? t.route : 'programma'})`).join(', ') || 'nessuno'}`);
if (!k.netKinds().some((t) => t.level === 'above')) {
  console.error('questo universo non ha una rete aerea: prima lab/banco/reti-aeree/prepara.mjs');
  process.exit(1);
}

stored.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
for (const [cx, cy] of stored) await k.planAhead(cx, cy);
await inner.prepareNets();
const said = JSON.parse(k.repo.working[Kernel.NETS_FILE]) as { before: string[]; land: Record<string, string> };
const land = new Map(said.before.map((key) => [key, readLand(said.land[key], S)]));
const places = stored.filter(([cx, cy]) => k.chunks.get(`${cx},${cy}`)?.stage === 'planned' && land.get(`${cx},${cy}`));
const built = (ch: Chunk): string => {
  const free = land.get(ch.key)!;
  const held: string[] = [], levels: number[] = [];
  for (let i = 0; i < S * S; i++) {
    if (free[i]) continue;
    held.push(ch.tiles[i]);
    levels.push(Math.round(k.groundAt(ch.cx * S + (i % S) + 0.5, ch.cy * S + Math.floor(i / S) + 0.5) / LEVEL));
  }
  const structures = k.ecs.query('structure', 'pos', 'chunk').filter((id) => k.ecs.get(id, 'chunk').key === ch.key).map((id) => `${k.ecs.get(id, 'origin')?.key}@${k.ecs.get(id, 'pos').x},${k.ecs.get(id, 'pos').y}`).sort();
  return JSON.stringify([ch.lots.map((l) => [l.x0, l.y0, l.x1, l.y1]), held.join(''), levels, structures]);
};
const before = new Map(places.map(([cx, cy]) => {
  const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
  return [ch.key, { built: built(ch), tiles: ch.tiles }];
}));

let began = 0;
for (const [cx, cy] of places) began += await k.decideWorks(cx, cy);
const sites = k.netSites();
const byNet = new Map<string, number>();
for (const s of sites) byNet.set(s.net, (byNet.get(s.net) ?? 0) + 1);
const revised = places.filter(([cx, cy]) => (k.chunks.get(`${cx},${cy}`) as Chunk).plan?.works);
console.log(`scala: ${began} cantieri (${[...byNet].map(([n, c]) => `${n} ${c}`).join(', ')}), ${revised.length} luoghi rivisti su ${places.length}`);

const problems: string[] = [];
const day = k.daySeconds();
const stageNames = ['transenne', 'fondo', 'sede', 'finito'];
const aerial = () => {
  let masts = 0, spans = 0, low = 0, unfree = 0;
  for (const [cx, cy] of revised) {
    const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
    const w = ch.works;
    if (!w) continue;
    for (let i = 0; i < S * S; i++) {
      if (w.mast[i] !== NO_WORK) (masts++, land.get(ch.key)![i] === 1 || unfree++);
      if (w.span[i] !== NO_WORK) {
        spans++;
        if (w.span[i] - k.groundAt(cx * S + (i % S) + 0.5, cy * S + Math.floor(i / S) + 0.5) / LEVEL < 4) low++;
      }
    }
  }
  return { masts, spans, low, unfree };
};
for (let n = 0; n < 4; n++) {
  if (n) k.time += day;
  let moved = 0;
  for (const ch of k.chunks.values()) if (ch.stage === 'planned' && ch.plan?.works && inner.advanceWorks(ch)) moved++;
  let changed = 0;
  for (const [cx, cy] of places) {
    const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
    const was = before.get(ch.key)!;
    if (built(ch) !== was.built) problems.push(`${ch.key} ${stageNames[n]}: il costruito è cambiato`);
    for (let i = 0; i < S * S; i++)
      if (ch.tiles[i] !== was.tiles[i]) {
        changed++;
        if (!(ch.site && ch.site.stage[i] !== NO_SITE && land.get(ch.key)![i] === 1)) problems.push(`${ch.key} ${stageNames[n]}: casella ${i} cambiata fuori dal cantiere`);
      }
  }
  const a = aerial();
  if (a.low) problems.push(`${stageNames[n]}: ${a.low} caselle di campata a meno di quattro livelli dal suolo`);
  if (a.unfree) problems.push(`${stageNames[n]}: ${a.unfree} sostegni su terra non libera`);
  console.log(`  ${stageNames[n]}: ${moved} luoghi avanzano, ${changed} caselle cambiate; sostegni ${a.masts}, caselle di tubo ${a.spans}`);
}
for (const [cx, cy] of revised) if (readPlanWorks((k.chunks.get(`${cx},${cy}`) as Chunk).plan!.works)!.parts.some((p) => p.stage < SITE_DONE)) problems.push(`${cx},${cy}: un cantiere non è finito`);

// The mouths the kernel furnished on the spots at the foot of the masts (the kind's rule `pole`).
const mouths = k.ecs.query('module', 'pos').filter((id) => k.ecs.get(id, 'module').id === 'tubi.bocca');
console.log(`bocche: ${mouths.length} (${mouths.slice(0, 12).map((id) => `${Math.floor(k.ecs.get(id, 'pos').x)},${Math.floor(k.ecs.get(id, 'pos').y)}`).join(' · ')}${mouths.length > 12 ? ' …' : ''})`);

// The rides: from a mouth, as a wanderer does with «Entra nel tubo».
const me = k.wandererEntity;
let arrived = false, left = false;
k.bus.on('net:arrived', (e: { id: number }) => void (e.id === me && (arrived = true)));
k.bus.on('net:left', (e: { id: number }) => void (e.id === me && (left = true)));
const rides: Array<{ from: string; to: string; tiles: number; high: number; nearest: number }> = [];
const want = Number(opt('--viaggi') ?? 3);
for (const id of mouths) {
  if (rides.length >= want) break;
  const p = k.ecs.get(id, 'pos');
  const spot = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: Math.floor(p.x) + dx + 0.5, y: Math.floor(p.y) + dy + 0.5 })).find((q) => k.bodyFree(q.x, q.y, 0.3));
  if (!spot) continue;
  const w = k.wandererAt('me')!;
  const c = k.carpet()!;
  Object.assign(c, { ox: c.ox + spot.x - w.x, oy: c.oy + spot.y - w.y });
  k.wandererPos().z = k.groundAt(spot.x, spot.y);
  arrived = left = false;
  await k.perform(id, 'act:entra');
  if (!inner.rides.has(me)) continue;
  const start = { ...k.wandererAt('me')! };
  let high = 0, steps = 0;
  for (; steps < 4000 && !arrived && !left; steps++) {
    inner.rideTick(0.05);
    const at = k.wandererAt('me')!;
    if (!arrived) high = Math.max(high, (k.wandererPos().z! - k.groundAt(at.x, at.y)) / LEVEL);
  }
  const end = k.wandererAt('me')!;
  const nearest = Math.min(...mouths.filter((o) => o !== id).map((o) => Math.hypot(k.ecs.get(o, 'pos').x - end.x, k.ecs.get(o, 'pos').y - end.y)));
  if (!arrived) problems.push(`viaggio da ${Math.floor(p.x)},${Math.floor(p.y)}: non arriva (${left ? 'sceso' : 'troppo lungo'})`);
  rides.push({ from: `${Math.floor(start.x)},${Math.floor(start.y)}`, to: `${Math.floor(end.x)},${Math.floor(end.y)}`, tiles: Math.round(steps * 0.05 * 6), high, nearest: Math.round(nearest * 10) / 10 });
}
for (const r of rides) console.log(`viaggio: da ${r.from} a ${r.to}, circa ${r.tiles} caselle, fino a ${r.high} livelli da terra, a ${r.nearest} caselle da un'altra bocca`);
if (!rides.length) problems.push('nessun viaggio: nessuna bocca porta a un’altra');
console.log(problems.length ? `PROBLEMI (${problems.length}):\n  ${problems.slice(0, 20).join('\n  ')}` : 'niente di costruito è cambiato, ogni casella cambiata è di un cantiere, ogni sostegno su terra libera');
console.log(`guasti: ${k.faults.list().map((f) => f.key).join(', ') || 'nessuno'}; ${(Date.now() - t0) / 1000} s in tutto`);
const json = opt('--json');
if (json) writeFileSync(json, JSON.stringify({ universe: path.basename(dir), places: places.length, sites: sites.length, byNet: Object.fromEntries(byNet), revised: revised.length, aerial: aerial(), mouths: mouths.length, rides, problems }, null, 2) + '\n');
process.exit(problems.length ? 1 : 0);
