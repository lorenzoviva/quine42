// T737 (ADR-0410): what the tests of the rails with a vehicle on them share (tests/tram.test.ts, tests/tram-molti.test.ts): the tram of
// the tests (`fixtures/tram-prova.xml`, a module whose `vehicle` says `rail`), a universe born with the railway of reference as its
// module, and a **ride** found on its graph: from a few places before a switch of a junction of the railway, onto the arc the switch
// leads to, a few places on. Where the ride goes is said by the pure track (`tracksOf` on the graph): the kernel must take the vehicle
// there, by its own pieces from the plans of its places.
import { readFileSync } from 'node:fs';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { SessionServer } from '../src/session/server';
import type { ThinClient } from '../src/session/thin';
import { DT, ask, thin } from './fleet';
import { centredTrack, tracksOf, type RailAt, type TrackIndex, type TrackSwitch } from '../src/kernel/track';
import type { WorldNets } from '../src/kernel/worldnet';
import { wateredFiles } from './idrografia-mondo';
import { netsOf, planAll, withNets } from './reti-luoghi-criteri';

export const TRAM_XML = readFileSync(new URL('./fixtures/tram-prova.xml', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
export const TRAM = 'veicolo.tram';

/** The manifest of the tram of the tests: a thing of the world one rides, on rails. */
export const tramManifest = (): Record<string, unknown> => ({
  id: TRAM,
  name: 'Tram',
  kind: 'entity',
  description: 'Un tram aperto per le prove.',
  appearance: { glyph: 'T', color: '#b3262a', model: 'tram-prova', class: 'object' },
  physics: { solid: true, radius: 0.6 },
  vehicle: { medium: 'rail', speed: 4, accel: 2 },
});

/** The files of a universe with the tram of the tests: its program, its entry, its module. */
export function withTram(files: Record<string, string>): Record<string, string> {
  const index = JSON.parse(files['models/index.json'] ?? bundledFiles['models/index.json']);
  index['tram-prova'] = { class: 'object', name: 'Tram di prova' };
  return { ...files, 'models/index.json': JSON.stringify(index, null, 1), 'models/tram-prova.xml': TRAM_XML, [`modules/${TRAM}/manifest.json`]: JSON.stringify(tramManifest(), null, 1) };
}

/** The files of a hills world born with its hydrography, the railway of reference as its module, and the tram of the tests. */
export const railFiles = (seed: number): Record<string, string> => withTram(withNets(wateredFiles('hills', seed), ['net.rail']));

/** A ride on the rails (the header): where it starts, the switch it turns at and the branch it takes there, where it ends, the places it needs. */
export interface Ride {
  index: TrackIndex;
  sw: TrackSwitch;
  /** The branch of the switch it takes: an arc. */
  branch: number;
  start: RailAt;
  /** Tiles from its start to the switch, and to its end. */
  toSwitch: number;
  length: number;
  /** Where it is every tile of the way, from its start: the point, the heading of the bow. */
  points: Array<{ x: number; y: number; heading: number }>;
  /** The places within a few tiles of its way: what a kernel plans to ride it. */
  places: Array<[number, number]>;
  /** The places its way goes through, in their order. */
  through: string[];
}

const KEYS: ReadonlyArray<readonly [string, number, number]> = [['right', 1, 0], ['left', -1, 0], ['down', 0, 1], ['up', 0, -1]];

/** The key that says a way of the world (the nearest of the four). */
export function keyOf(tx: number, ty: number): 'right' | 'left' | 'down' | 'up' {
  let best = KEYS[0], d = -Infinity;
  for (const k of KEYS) if (k[1] * tx + k[2] * ty > d) (d = k[1] * tx + k[2] * ty), (best = k);
  return best[0] as 'right' | 'left' | 'down' | 'up';
}

/**
 * A ride on the railway of a world, found on its graph near its start: a junction (three or four borders of the railway at a corner), one
 * of its switches whose first branch goes straight on and another turns off on an arc; from `before` tiles before the switch along its
 * track to `after` tiles beyond the arc. Undefined where no junction within `reach` places has such a ride whole.
 */
export function findRide(nets: WorldNets, before = 46, after = 46, reach = 14): Ride | undefined {
  const S = nets.S;
  const corners: Array<[number, number]> = [];
  for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++) corners.push([x, y]);
  corners.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]) || a[1] - b[1] || a[0] - b[0]);
  for (const [x, y] of corners) {
    const node = nets.node(x, y);
    const arms = node?.arms.filter((a) => a.seat.level === 'ground' && a.seat.net === 'net.rail' && centredTrack(a.seat.section)) ?? [];
    if (arms.length < 3 || (node?.curves.length ?? 0) < 2) continue;
    const around: Array<[number, number]> = [];
    for (let dy = -5; dy <= 4; dy++) for (let dx = -5; dx <= 4; dx++) around.push([x + dx, y + dy]);
    const index = tracksOf(nets, around);
    for (const sw of index.switches()) {
      if (sw.layer !== 'ground' || Math.hypot(sw.x - x * S, sw.y - y * S) > 9 || sw.branches[0].arc) continue;
      const branch = sw.branches.findIndex((p) => !!p.arc);
      if (branch < 0) continue;
      // Just before the switch on the track that reaches it, the bow toward it.
      const back = sw.side === 1 ? -1 : 1;
      const [ax, ay] = sw.axis === 0 ? [1, 0] : [0, 1];
      const at = index.locate(sw.x + ax * back * 0.5, sw.y + ay * back * 0.5, { heading: Math.atan2(-ax * back, -ay * back), layer: 'ground', reach: 0.01 });
      if (!at) continue;
      const pick = (s: TrackSwitch) => (s.key === sw.key ? branch : 0);
      const start = index.move({ piece: at.piece, s: at.s, fwd: at.fwd }, -(before - 0.5), () => 0);
      const length = before + sw.branches[branch].len + after;
      const whole = index.move(start.at, length, pick);
      if (start.end || whole.end) continue;
      const points: Ride['points'] = [];
      const places = new Set<string>(), through: string[] = [];
      for (let d = 0; d <= length; d++) {
        const p = index.pose(index.move(start.at, d, pick).at)!;
        points.push({ x: p.x, y: p.y, heading: p.heading });
        for (const ox of [-6, 0, 6]) for (const oy of [-6, 0, 6]) places.add(`${Math.floor((p.x + ox) / S)},${Math.floor((p.y + oy) / S)}`);
        // The places its way goes by: those on either hand of the border it runs on.
        for (const hand of [-0.5, 0.5]) {
          const key = `${Math.floor((p.x - Math.cos(p.heading) * hand) / S)},${Math.floor((p.y + Math.sin(p.heading) * hand) / S)}`;
          if (!through.includes(key)) through.push(key);
        }
      }
      return { index, sw, branch, start: start.at, toSwitch: before, length, points, places: [...places].map((k) => k.split(',').map(Number) as [number, number]), through };
    }
  }
  return undefined;
}

/** The ride of a kernel's world (`findRide` on its graph). */
export const rideOf = (k: Kernel, before?: number, after?: number): Ride | undefined => findRide(netsOf(k), before, after);

// --- In a multiplayer game: the server, two clients, the tram ---------------------------------------------------------------------

/** The frames of the world and of its clients, the places loaded as they go. */
export async function run(server: SessionServer, clients: ThinClient[], frames: number, each?: () => void) {
  for (let i = 0; i < frames; i++) {
    for (const c of clients) {
      c.k.tick(DT);
      c.frame(DT);
    }
    server.tick(DT);
    if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0));
    each?.();
  }
}

/** A world born with the railway in a multiplayer game, the places of a ride planned, the tram at its start; Anna and Bruno each from a client of their own, aboard. */
export async function tramFleet() {
  const base = railFiles(42);
  const cfg = JSON.parse(base['universe.json']);
  const files = { ...base, 'universe.json': JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3 } }, null, 2) };
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
  const ride = rideOf(k, 30, 30);
  if (!ride) throw new Error('nessuna corsa sul grafo');
  await planAll(k, ride.places);
  k.carpet()!.active = false;
  const server = new SessionServer(k);
  const anna = await thin(server, 'anna', 'Anna');
  const bruno = await thin(server, 'bruno', 'Bruno');
  const all = [anna, bruno];
  /** Puts a wanderer somewhere in the world (their carpet under them), as the world would: their client is told. */
  const put = async (id: string, x: number, y: number) => {
    k.as(id, () => {
      const p = k.wandererPos();
      delete p.z;
      Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
    });
    k.tick(DT);
    k.bus.emit('wanderer:pushed', { id });
    await run(server, all, 6);
  };
  const first = ride.points[0];
  await put('anna', first.x + 0.5, first.y + 2.5);
  await put('bruno', first.x - 0.5, first.y + 2.5);
  for (let i = 0; i < 40 && ride.places.some(([cx, cy]) => Math.hypot(cx * 18 + 9 - first.x, cy * 18 + 9 - first.y) < 30 && k.chunks.get(`${cx},${cy}`)?.stage !== 'planned'); i++) await run(server, all, 10);
  const tram = k.spawnModuleEntity(k.modules.get(TRAM)!, first.x, first.y);
  k.ecs.get(tram, 'vehicle').heading = first.heading;
  const fc = k.ecs.get(tram, 'form');
  fc.yaw = first.heading;
  await k.forms.wait(fc.model, fc.seed, fc.tint);
  await run(server, all, 12);
  const tramIn = (c: ThinClient) => c.k.ecs.query('vehicle')[0];
  for (const t of all) {
    const f = t.k.ecs.get(tramIn(t), 'form');
    await t.k.forms.wait(f.model, f.seed, f.tint);
  }
  await run(server, all, 4);
  /** A wanderer beside the tram climbs aboard from the menu of their own client («Sali»). */
  const board = async (c: ThinClient, id: string, side: number) => {
    const pose = k.vehiclePose(tram)!;
    await put(id, pose.x + Math.cos(pose.heading) * side, pose.y - Math.sin(pose.heading) * side);
    await ask(server, all, c.k.perform(tramIn(c), 'board') as Promise<void>);
    await run(server, all, 6);
  };
  return { k, server, anna, bruno, all, ride, tram, tramIn, put, board };
}

