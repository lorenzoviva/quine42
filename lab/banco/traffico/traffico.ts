// npx vite-node lab/banco/traffico/traffico.ts -- universes/<copia> <cx>,<cy> [secondi] [ogni]
// T839: the traffic of the seed in a copy of a world, offline: who comes in and goes away, who touches whom, who stands for how long, what it costs. The first jam (JAM=40: two that wait for
// each other for so many seconds, or one that stands for sixty) ends the run, with what each was doing and a picture (lab/out/traffico.png). Who stands for more than twenty is said, with who is
// before them; at the end the longest stands: a jam or not, that is what who looks sees.
import fs from 'node:fs';
import { awayFrom, hullsMeet } from '../../../src/kernel/wheelrides';
import { open } from '../gente-cammina/mondo';
import { draw } from './disegno';

/* eslint-disable @typescript-eslint/no-explicit-any */
const [dir, at = '0,0', seconds = '600', every = '60'] = process.argv.slice(2).filter((a) => a !== '--');
const [cx, cy] = at.split(',').map(Number), JAM = Number(process.env.JAM ?? 40);
const { k, keep, turn } = await open(dir, cx, cy, 30);
const K = k as any, W = K.wheels, on = (id: number) => k.ecs.get(id, 'on_road');
console.log('tema', K.themeId(), 'linea', K.lineRide(), '| mezzi', K.ridesSeen().map((r: any) => `${r.id} (${r.kind ?? r.medium})`).join(', '));

const heard = new Map<number, string[]>(), counts = new Map<string, number>(), say = W.world.say;
W.world.say = (event: string, data: any) => {
  const what = `${event}${data.why ? `:${data.why}` : ''}`;
  counts.set(what, (counts.get(what) ?? 0) + 1);
  (heard.get(data.who) ?? heard.set(data.who, []).get(data.who)!).push(`${k.time.toFixed(1)} ${what}${data.by !== undefined ? ` (${data.by})` : ''}`);
  say(event, data);
};
const wheels: number[] = [], ticks: number[] = [], lua: number[] = [], tick = K.wheelsTick.bind(K), hear = K.sandbox.hear.bind(K.sandbox);
K.wheelsTick = (dt: number) => ((t, out) => (wheels.push(performance.now() - t), out))(performance.now(), tick(dt));
K.sandbox.hear = (id: string, name: string, data: unknown, seed: number) => ((t, out) => (id === 'sys.traffic' && lua.push(performance.now() - t), out))(performance.now(), hear(id, name, data, seed));

const seen = new Set<number>(), moved = new Set<number>(), touched: string[] = [], over: string[] = [], stood = new Map<number, number>();
let most = 0;
for (let n = 1, t0 = k.time; k.time - t0 < Number(seconds); n++) {
  const t = performance.now();
  k.tick(1 / 30);
  ticks.push(performance.now() - t);
  keep();
  if (n % 8 === 0) await turn();
  const ids = W.ids() as number[];
  most = Math.max(most, ids.length);
  for (const id of ids) {
    const s = W.seen(id), p = k.ecs.get(id, 'pos'), was = stood.get(id) ?? 0;
    seen.add(id), s.v > 0 && moved.add(id);
    // At a stop with its doors open it means to.
    if (s.open || !p) continue;
    if (was <= 20 && s.still > 20) console.log(`${k.time.toFixed(0)} fermo da 20 s: ${id} ${k.nameOf(id).split(' ')[0]} a ${p.x.toFixed(1)},${p.y.toFixed(1)}, ${s.why ?? ''} ${s.by === undefined ? '' : `${s.by} ${k.nameOf(s.by)}`} | ${heard.get(id)?.slice(-4).join('; ')}`);
    stood.set(id, Math.max(was, s.still));
  }
  const here = ids.filter((id) => moved.has(id)).flatMap((id) => ((r) => (r ? [{ id, r }] : []))(K.rolling(id)));
  for (const [i, a] of here.entries()) {
    for (const b of here.slice(i + 1)) if (hullsMeet(a.r.box, a.r.pose, b.r.box, b.r.pose, -0.05)) touched.push(`${k.time.toFixed(1)}: ${a.id} ${b.id}`);
    // One that stands does nobody any harm, whoever walks up to it.
    if (W.seen(a.id).v > 0.2) for (const id of k.ecs.query('mind', 'pos')) ((w) => w && awayFrom(a.r.box, a.r.pose, w.x, w.y) < w.r - 0.12 && over.push(`${k.time.toFixed(1)}: ${a.id} su ${id}`))(K.walkerNow(id));
  }
  if (n % (30 * Number(every)) === 0) console.log(k.time.toFixed(0), ids.map((id) => ((s, p) => `${id} ${on(id)?.role} ${p.x.toFixed(0)},${p.y.toFixed(0)} v${s.v.toFixed(1)}${s.why ? ` ${s.why}:${s.by ?? ''}` : ''}${s.open ? ' porte aperte' : ''}`)(W.seen(id), k.ecs.get(id, 'pos'))).join(' | '));
  const jam = ids.find((id) => ((s) => s.still > 60 || (s.still > JAM && s.by !== undefined && W.seen(s.by)?.by === id))(W.seen(id)));
  if (jam === undefined) continue;
  console.log(k.time.toFixed(1), 'INGORGO attorno a', jam);
  for (const id of ids) console.log(' ', id, k.ecs.get(id, 'module')?.id, JSON.stringify({ ...W.seen(id), fa: on(id)?.kind }), heard.get(id)?.slice(-8).join('; '));
  const p = k.ecs.get(jam, 'pos');
  fs.mkdirSync('lab/out', { recursive: true });
  draw(K, p.x - 24, p.y - 24, 48, 48, 'lab/out/traffico.png');
  break;
}
const q = (a: number[], f: number) => ([...a].sort((x, y) => x - y)[Math.floor(a.length * f)] ?? 0).toFixed(2), mean = (a: number[], of = a.length) => (a.reduce((s, v) => s + v, 0) / Math.max(1, of)).toFixed(3);
const long = [...stood.values()].sort((a, b) => b - a);
console.log(`fermi più a lungo: ${long.slice(0, 10).map((v) => v.toFixed(0)).join(' ')} secondi; oltre venti ${long.filter((v) => v > 20).length}`);
console.log(`${seen.size} mezzi, al più ${most} insieme; si toccano ${touched.length} volte, addosso a qualcuno ${over.length}`, touched.slice(0, 4), over.slice(0, 4));
console.log(`il tick ${mean(ticks)} ms (p95 ${q(ticks, 0.95)}); chi va da sé ${mean(wheels)} (p95 ${q(wheels, 0.95)}, p99 ${q(wheels, 0.99)}); Lua ${mean(lua, ticks.length)} a tick, ${lua.length} chiamate (p50 ${q(lua, 0.5)}, p95 ${q(lua, 0.95)})`);
console.log([...counts].map(([e, n]) => `${e} ${n}`).join(', '), '| guasti', JSON.stringify(k.faults.list().slice(0, 4)));
process.exit(0);
