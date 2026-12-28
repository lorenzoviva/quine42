// T851 (ADR-0464): what the tests of the runs under the ground share (tests/metropolitana.test.ts, tests/metropolitana-molti.test.ts): a universe of the
// hills with the streets of a town, its sewers and its underground railway as modules, the train of the tests on it, and one stretch of its line.
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { LEVEL } from '../src/kernel/relief';
import type { TrackIndex } from '../src/kernel/track';
import { NO_WORK } from '../src/kernel/seatworks';
import { UNDER_KINDS } from '../src/kernel/netunder';
import { lineWay, nextAt, stretchKey, stretchOf, type LineWay, type Stretch, type Timetable } from '../src/kernel/trains';
import { wateredFiles } from './idrografia-mondo';
import { netsOf, planAll } from './reti-luoghi-criteri';
import { NoComplexes } from './reti-sottosuolo-criteri';
import { SERVICE, settler, withTrain } from './treno-criteri';

export const S = 18;
export const METRO = 'net.metro';
export const METRO_NET = { rank: 6, level: 'deep', route: 'line', section: 'subway', station: 'station', slope: 0.125, radius: 6, every: 1, offset: -14 } as const;
const KINDS: ReadonlyArray<{ id: string; name: string; net: Record<string, unknown> }> = [
  { id: 'net.street', name: 'la via', net: { rank: 3, route: 'grid', section: 'street', slope: 0.5, works: { bridge: 8 } } },
  { id: 'net.sewer', name: 'le fogne', net: { rank: 5, level: 'under', route: 'grid', section: 'sewer', slope: 0.5, offset: -7 } },
  { id: METRO, name: 'la metropolitana', net: METRO_NET },
];

/** The files of the world: \`service\`, what its underground railway says of its runs (none: rails without trains). */
export function metroFiles(seed: number, service: Record<string, unknown> | undefined = SERVICE, extra: ReadonlyArray<{ id: string; name: string; net: Record<string, unknown> }> = []): Record<string, string> {
  const base = withTrain(wateredFiles('hills', seed));
  const cfg = JSON.parse(base['universe.json']);
  const out: Record<string, string> = { ...base, 'universe.json': JSON.stringify({ ...cfg, setting: 'neapolis', ai: { ...cfg.ai, maxModels: 0 } }, null, 2) + '\n' };
  for (const k of [...KINDS, ...extra]) out[`modules/${k.id}/manifest.json`] = JSON.stringify({ id: k.id, name: k.name, kind: 'data', version: '0.1.0', description: k.name, net: k.id === METRO && service ? { ...k.net, service } : k.net }, null, 2) + '\n';
  return out;
}

/** The stretches of the line under the ground around the start as the kernel serves them, with their ways. */
export function metroWays(k: Kernel, reach = 2): Array<{ s: Stretch; way: LineWay; key: string }> {
  const nets = netsOf(k);
  const line = (k as unknown as { servedLines(): Array<{ service: { net: string }; n: number; long: number }> }).servedLines().find((l) => l.service.net === METRO)!;
  const out = new Map<string, { s: Stretch; way: LineWay; key: string }>();
  for (const x of nets.spansIn(-reach, -reach, reach - 1, reach - 1)) {
    if (x.net !== METRO || !x.made) continue;
    const s = stretchOf(nets, METRO, x.d, x.d === 0 ? x.j : x.i, x.d === 0 ? x.i : x.j, line.n, k.config.seed);
    if (!s || out.has(stretchKey(s))) continue;
    const way = lineWay(nets, s, line.long, METRO_NET.radius, 'deep');
    if (way) out.set(stretchKey(s), { s, way, key: stretchKey(s) });
  }
  return [...out.values()];
}

/** The places along a way between two points of it, those beside its rails and those around. */
export function placesAlong(way: LineWay, from: number, to: number, reach = 14): Array<[number, number]> {
  const places = new Set<string>();
  for (let u = Math.max(0, from); u <= Math.min(way.path.len, to); u += 6) {
    const p = way.path.pose(u);
    for (const ox of [-reach, 0, reach]) for (const oy of [-reach, 0, reach]) places.add(`${Math.floor((p.x + ox) / S)},${Math.floor((p.y + oy) / S)}`);
  }
  return [...places].map((p) => p.split(',').map(Number) as [number, number]);
}

/** What is dug at a point of the world on the lower layer: the level of the floor and what it is; undefined where nothing is. */
export function dugAt(k: Kernel, x: number, y: number): { level: number; kind: string } | undefined {
  const ch = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`), u = ch?.under;
  if (!ch || !u) return undefined;
  const i = (Math.floor(y) - ch.cy * S) * S + (Math.floor(x) - ch.cx * S);
  return u.lower[i] === NO_WORK ? undefined : { level: u.lower[i], kind: UNDER_KINDS[u.lowerKind[i] - 1] };
}

/** The stretch of the tests: two arcs between its first two stops, and at the node before the second another line of the same net crosses it. */
export const RUN_KEY = 'net.metro:0:0:0';
export const CROSS_KEY = 'net.metro:1:1:0';

/** What the tests reach of the kernel beside its public part. */
export interface Inside {
  time: number;
  runs: Map<string, { plan: { tt: Timetable; layer?: string }; cars: Array<number | undefined>; clock: number }>;
  rails(): TrackIndex;
  railHeight(id: number, p: { x: number; y: number }): number | undefined;
}

/** A world with the line of the tests, the places along its first leg composed, the wanderer on the platform of its first stop. */
export async function metroWorld(files: Record<string, string> = metroFiles(42), to = 1) {
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks(), forms: new NoComplexes() });
  const inside = k as unknown as Inside;
  const { way } = metroWays(k, 1).find((w) => w.key === RUN_KEY)!;
  const places = placesAlong(way, 0, way.stops[to] + 24);
  await planAll(k, places);
  k.carpet()!.active = false;
  const settle = settler(k);
  /** The wanderer beside a point of the way, on the floor of the gallery there (\`up\`: on the ground over it). */
  const stand = async (u: number, side: number, up = false) => {
    const p = way.path.pose(u), x = p.x + Math.cos(p.heading) * side, y = p.y - Math.sin(p.heading) * side, w = k.wandererPos();
    Object.assign(k.carpet()!, { ox: x - w.x, oy: y - w.y });
    if (up) delete w.z;
    else w.z = k.floorAt(x, y, (p.level + 1) * LEVEL);
    await settle(1);
    return { x, y };
  };
  await stand(way.stops[0], 1.6);
  const at = way.path.pose(way.stops[0]);
  for (let i = 0; i < 80 && places.some(([cx, cy]) => Math.hypot(cx * S + 9 - at.x, cy * S + 9 - at.y) < 30 && k.chunks.get(`${cx},${cy}`)?.stage !== 'planned'); i++) await settle(10);
  k.pumpLines(true);
  const run = (key = RUN_KEY) => k.runsSeen().find((r) => r.key === key)!;
  /** The hour of the world \`secs\` before the run next stands at a stop: its cars come in where they are due then. */
  const before = async (secs: number, stop: number, key = RUN_KEY) => {
    const tt = inside.runs.get(key)!.plan.tt;
    inside.time += nextAt(tt, stop, inside.time + secs)!.wait;
    await settle(1);
    return tt;
  };
  const formsReady = async () => {
    for (const id of k.ecs.query('vehicle', 'form')) {
      const f = k.ecs.get(id, 'form');
      await k.forms.wait(f.model, f.seed, f.tint);
    }
    await settle(1);
  };
  return { k, inside, way, run, settle, stand, before, formsReady };
}
