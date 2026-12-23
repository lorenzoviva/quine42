// T744 (ADR-0413), C22 of the chain of the scales: the ways of the field in the world the kernel lays. A universe of hills born with its
// hydrography and with a railway and a high road that leave the borders out of town (the kinds of reference off the grid, as its modules):
// the places a way crosses carve it from the mark of their plan, the same in whatever order they are composed; no lot stands on it; a body
// walks it from the node of a ward to the next; a tram rides its track through the arcs and the straights askew of the lattice, its bow
// turning little by little; a wanderer walks it on foot; what goes to a thin client reads back the same track; the way of a line of trains
// goes along it from stop to stop.
import { describe, expect, it } from 'vitest';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { LEVEL } from '../src/kernel/relief';
import { STEP } from '../src/kernel/network';
import { wayRaster, type WayPiece } from '../src/kernel/fieldway';
import { WAY_NODE } from '../src/kernel/netseat';
import { readPlanNets, readWayText } from '../src/kernel/netsign';
import { NO_WORK } from '../src/kernel/seatworks';
import { placeTrack, readTrack, tracksOf, trackView, type TrackPath } from '../src/kernel/track';
import { lineWay, stretchOf } from '../src/kernel/trains';
import { toWorld, turnBetween } from '../src/kernel/vehicle';
import type { NetSpan, WorldNets } from '../src/kernel/worldnet';
import type { Action } from '../src/kernel/input';
import { wateredFiles } from './idrografia-mondo';
import { netsOf, orders, placeDiff, placeText, planAll, signedSeat, unwalkedSpans } from './reti-luoghi-criteri';
import { TRAM, withTram } from './tram-criteri';
import { LONG } from './treno-criteri';
import { OFF_GRID } from './fuori-griglia-criteri';

type Files = Record<string, string>;
const KINDS = ['net.rail', 'net.road', 'net.street'];
const SEED = 42;

/** The files of a universe with the kinds of reference off the grid as its modules. */
function withOffGrid(files: Files, kinds: readonly string[]): Files {
  const out = { ...files };
  for (const r of OFF_GRID.filter((k) => kinds.includes(k.id))) out[`modules/${r.id}/manifest.json`] = JSON.stringify({ id: r.id, name: r.name, kind: 'data', version: '0.1.0', description: r.name, net: r.net }, null, 2) + '\n';
  return out;
}

const worldFiles = (): Files => withTram(withOffGrid(wateredFiles('hills', SEED), KINDS));
const boot = (): Promise<Kernel> => Kernel.boot({ files: worldFiles(), store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });

/** The pieces of the way of a span, in their order, from the places it comes near. */
function piecesOf(nets: WorldNets, span: NetSpan): WayPiece[] {
  const out = new Map<string, WayPiece>();
  for (const [x, y] of span.field!.places) for (const p of nets.waysNear(x, y)) if (p.net === span.net && p.span === `${span.i},${span.j},${span.d}`) out.set(p.id, p);
  return [...out.values()].sort((a, b) => a.at - b.at);
}

/** The places a span is laid on: those around its corners and those its way comes near, and one more around each. */
function placesOf(span: NetSpan): Array<[number, number]> {
  const out = new Map<string, [number, number]>();
  const around: Array<[number, number]> = span.field!.places.map(([x, y]) => [x, y]);
  for (const [x, y] of span.corners!) around.push([x, y], [x - 1, y], [x, y - 1], [x - 1, y - 1]);
  for (const [x, y] of around) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) out.set(`${x + dx},${y + dy}`, [x + dx, y + dy]);
  return [...out.values()];
}

/** A span of a net off the grid near the start of the world, with a way that turns on an arc and runs askew of the lattice for a stretch. */
function pick(nets: WorldNets, net: string, atNode: boolean): NetSpan {
  const spans = nets.spansIn(-2, -2, 1, 1).filter((s) => s.made && s.field && s.net === net && s.field.len >= 40 && (s.field.gap === 0) === atNode);
  const bent = spans.filter((s) => {
    const pieces = piecesOf(nets, s);
    return pieces.some((p) => p.arc) && pieces.some((p) => !p.arc && Math.abs(p.x1 - p.x0) > 1 && Math.abs(p.y1 - p.y0) > 1);
  });
  const far = (s: NetSpan) => Math.hypot(...s.field!.places[0]);
  const got = bent.sort((a, b) => far(a) - far(b) || (a.id < b.id ? -1 : 1))[0];
  if (!got) throw new Error(`nessuna tratta fuori griglia di ${net} con una curva attorno alla partenza`);
  return got;
}

/** The way of a span along its track, from the middle of its first border to the middle of its last. */
function rideOf(nets: WorldNets, span: NetSpan): { path: TrackPath; from: number; to: number } {
  const S = nets.S;
  const corners = span.corners!;
  const places = new Map<string, [number, number]>();
  for (const [x, y] of corners) for (const p of [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]] as Array<[number, number]>) places.set(p.join(','), p);
  for (const [x, y] of span.field!.places) places.set(`${x},${y}`, [x, y]);
  const index = tracksOf(nets, places.values());
  const mids: Array<{ x: number; y: number; heading: number }> = [];
  corners.forEach(([x1, y1], k) => {
    if (!k) return;
    const [x0, y0] = corners[k - 1];
    if (k - 1 === span.field!.gap) mids.push(...span.field!.points);
    else mids.push({ x: ((x0 + x1) / 2) * S, y: ((y0 + y1) / 2) * S, heading: Math.atan2(x1 - x0, y1 - y0) });
  });
  const path = index.through(mids);
  if (!path) throw new Error(`il binario di ${span.id} non è una linea sola`);
  return { path, from: path.near(mids[0].x, mids[0].y, mids[0].heading)!, to: path.near(mids[mids.length - 1].x, mids[mids.length - 1].y, mids[mids.length - 1].heading)! };
}

/** Ticks of the world, its places loaded as the wanderer goes, the middle of the carpet kept on the wanderer. */
const settler = (k: Kernel) => async (n: number, each?: () => void) => {
  for (let i = 0; i < n; i++) {
    k.tick(1 / 60);
    if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0));
    const w = k.wandererPos(), c = k.carpet()!;
    (c.ox += w.x), (c.oy += w.y), (w.x = 0), (w.y = 0);
    each?.();
  }
};

describe('le vie del campo nei luoghi che il kernel posa (T744)', () => {
  it('tre ordini di caricamento lo stesso mondo; ogni luogo incide la stessa linea dal segno del suo piano; nessun lotto sulla fascia; un corpo da nodo a nodo', async () => {
    const first = await boot();
    const nets = netsOf(first);
    const rail = pick(nets, 'net.rail', false), road = pick(nets, 'net.road', true);
    const places = new Map<string, [number, number]>();
    for (const p of [...placesOf(rail), ...placesOf(road)]) places.set(p.join(','), p);
    const list = [...places.values()];
    const xs = list.map((p) => p[0]), ys = list.map((p) => p[1]);
    const [o1, o2, o3] = orders(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), SEED).map((o) => o.filter(([x, y]) => places.has(`${x},${y}`)));
    await planAll(first, o1);
    expect(first.faults.list()).toEqual([]);
    for (const order of [o2, o3]) {
      const k = await boot();
      await planAll(k, order);
      for (const [x, y] of list) expect(placeDiff(placeText(first, x, y), placeText(k, x, y)), `${x},${y}`).toBe('');
    }

    // Every place carves, from its own mark, the line the whole world has: tile by tile.
    const S = nets.S;
    const all = new Map<string, WayPiece>();
    for (const [x, y] of list) for (const p of nets.waysNear(x, y)) all.set(p.id, p);
    const whole = [...all.values()];
    let tiles = 0, fields = 0, lots = 0;
    for (const [x, y] of list) {
      const ch = first.chunks.get(`${x},${y}`) as Chunk;
      const mark = readPlanNets(ch.plan?.nets);
      const own = (mark?.fields ?? []).map((t) => readWayText(t, S, x, y)).filter((p): p is WayPiece => !!p);
      fields += own.length;
      // What it signed is what the graph gave it, and reads back whole.
      expect(own.map((p) => p.id).sort(), `${x},${y}`).toEqual(nets.waysNear(x, y).map((p) => p.id).sort());
      const mine = wayRaster(own, x * S, y * S, S), oracle = wayRaster(whole, x * S, y * S, S);
      const ground = signedSeat(first, x, y)?.layers.ground;
      for (let i = 0; i < S * S; i++) {
        expect(!!mine[i], `${x},${y} casella ${i}`).toBe(!!oracle[i]);
        if (!mine[i] || ground?.node[i] !== WAY_NODE) continue;
        tiles++;
        // The tile is the seat's: held, walked (or of a deck, of a bore), at the level of the profile of the way.
        expect(ch.seat?.held.has(i), `${x},${y} casella ${i}`).toBe(true);
        const work = !!ch.works && (ch.works.deck[i] !== NO_WORK || ch.works.bore[i] !== NO_WORK);
        if (!work) {
          expect(first.palette[ch.tiles[i]]?.solid, `${x},${y} casella ${i} (${ch.tiles[i]})`).toBe(false);
          expect(Math.round(first.groundAt(x * S + (i % S) + 0.5, y * S + Math.floor(i / S) + 0.5) / LEVEL), `${x},${y} casella ${i}`).toBe(ground.level[i]);
        }
      }
      // No lot on the strip of a way: the lots of the country stay beside it.
      for (const lot of ch.lots) {
        lots++;
        for (const i of [...lot.floor, ...lot.walls, ...lot.doors]) expect(ground?.node[i] === WAY_NODE && !!mine[i], `${x},${y}: un lotto sulla via alla casella ${i}`).toBe(false);
      }
    }
    expect(fields).toBeGreaterThan(20);
    expect(tiles).toBeGreaterThan(600);
    expect(lots).toBeGreaterThan(0);

    // Across the side of two places the tiles of a way face each other at the same level, within a step.
    let faced = 0;
    for (const [x, y] of list)
      for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
        if (!places.has(`${x + dx},${y + dy}`)) continue;
        const a = signedSeat(first, x, y)?.layers.ground, b = signedSeat(first, x + dx, y + dy)?.layers.ground;
        for (let t = 0; t < S; t++) {
          const i = dx ? t * S + S - 1 : (S - 1) * S + t, j = dx ? t * S : t;
          if (a?.node[i] !== WAY_NODE || b?.node[j] !== WAY_NODE) continue;
          faced++;
          expect(Math.abs(a.level[i] - b.level[j]), `${x},${y} → ${x + dx},${y + dy} casella ${t}`).toBeLessThanOrEqual(STEP);
        }
      }
    expect(faced).toBeGreaterThan(20);

    // A body walks the two spans from node to node, on the tiles the kernel laid.
    const walked = unwalkedSpans(first, nets, [rail, road], list);
    expect(walked.stopped).toEqual([]);
    expect(walked.walked).toBe(2);
    // The road leaves its node on its way; the railway by a border, where its platforms are.
    expect(road.field!.gap).toBe(0);
    expect(rail.field!.gap).toBeGreaterThan(0);
  }, 600_000);

  it('un tram percorre l’intera tratta fuori griglia da nodo a nodo, la prua che gira a poco a poco; poi un viandante a piedi', async () => {
    const k = await boot();
    const nets = netsOf(k);
    const rail = pick(nets, 'net.rail', false);
    const { path, from, to } = rideOf(nets, rail);
    expect(to - from).toBeGreaterThan(rail.field!.len + 10);
    await planAll(k, placesOf(rail));
    k.carpet()!.active = false;
    const settle = settler(k);
    const standAt = async (x: number, y: number) => {
      const p = k.wandererPos();
      Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
      delete p.z;
      await settle(1);
    };
    const start = path.pose(from), goal = path.pose(to);
    const S = nets.S;
    const loaded = async (x: number, y: number) => {
      for (let i = 0; i < 60 && placesOf(rail).some(([cx, cy]) => Math.hypot(cx * S + 9 - x, cy * S + 9 - y) < 30 && k.chunks.get(`${cx},${cy}`)?.stage !== 'planned'); i++) await settle(10);
    };
    await standAt(start.x + 0.5, start.y + 2.5);
    await loaded(start.x, start.y);

    // The tram on the track at the start, the wanderer aboard, the key of the way the span runs held all along.
    const tram = k.spawnModuleEntity(k.modules.get(TRAM)!, start.x, start.y);
    k.ecs.get(tram, 'vehicle').heading = start.heading;
    const fc = k.ecs.get(tram, 'form');
    fc.yaw = start.heading;
    await k.forms.wait(fc.model, fc.seed, fc.tint);
    await settle(2);
    const b = k.ecs.get(tram, 'pos');
    const [sx, sy] = toWorld(1.4, 0, start.heading);
    await standAt(b.x + sx, b.y + sy);
    await k.perform(tram, 'board');
    await settle(1);
    await k.perform(tram, 'helm');
    expect(k.atHelm()).toBe(tram);
    expect(k.railAt(tram)).toBeDefined();
    const key: Action = rail.d === 0 ? 'right' : 'down';
    k.input.setHeld(key, true);
    let last = k.vehiclePose(tram)!.heading, worst = 0, off = 0, arcs = 0, askew = 0, arrived = false;
    const ridden = new Set<string>();
    for (let step = 0; step < 6000 && !arrived; step += 5) {
      await settle(5, () => {
        const pose = k.vehiclePose(tram)!;
        const at = k.railAt(tram);
        // On its track at every step: no farther from the line than a hair, the bow along it and never turned at once.
        const s = path.near(pose.x, pose.y, pose.heading);
        if (s === undefined || !at) return void (off = Infinity);
        const on = path.pose(s);
        off = Math.max(off, Math.hypot(on.x - pose.x, on.y - pose.y));
        worst = Math.max(worst, Math.abs(turnBetween(last, pose.heading)));
        last = pose.heading;
        ridden.add(at.piece);
        if (at.arc) arcs++;
        else if (at.piece.startsWith('f') && Math.abs(Math.sin(2 * pose.heading)) > 0.9) askew++;
        if (Math.hypot(pose.x - goal.x, pose.y - goal.y) < 1) arrived = true;
      });
    }
    k.input.setHeld(key, false);
    expect(arrived, JSON.stringify({ pose: k.vehiclePose(tram), goal, off, worst, arcs, askew, at: k.railAt(tram), speed: k.ecs.get(tram, 'vehicle').speed, bumped: k.ecs.get(tram, 'vehicle').bumped, start })).toBe(true);
    expect(off).toBeLessThan(0.05);
    // Four tiles a second on an arc of radius six at the tightest: a hundredth of a radian a step, never an elbow.
    expect(worst).toBeLessThan(0.02);
    expect(arcs).toBeGreaterThan(20);
    expect(askew).toBeGreaterThan(50);
    expect([...ridden].filter((id) => id.startsWith('f')).length).toBeGreaterThan(5);
    expect([...ridden].some((id) => id.startsWith('s'))).toBe(true);
    // The wanderer rode with it: aboard, at the end of the span.
    await settle(90);
    const w = k.carpet()!;
    expect(Math.hypot(w.ox - goal.x, w.oy - goal.y)).toBeLessThan(6);

    // What goes to a thin client of the tracks of a place on the way reads back the same pieces: the straights askew and the arcs.
    const [px, py] = rail.field!.places[Math.floor(rail.field!.places.length / 2)];
    const ch = k.chunks.get(`${px},${py}`) as Chunk | undefined;
    const track = ch?.track ?? placeTrack(nets, px, py);
    expect(track?.pieces.some((p) => p.free)).toBe(true);
    const read = readTrack(JSON.parse(JSON.stringify(trackView(track, px, py))), S, px, py).track!;
    expect(read.pieces.map((p) => [p.id, p.from, p.fromSide, p.to, p.toSide, p.len, p.levels])).toEqual(track!.pieces.map((p) => [p.id, p.from, p.fromSide, p.to, p.toSide, p.len, p.levels]));

    // On foot, back along the way: off the tram, the wanderer walks the track from the end of the span to its start.
    await k.perform(tram, 'leave').catch(() => undefined);
    await settle(2);
    const points: Array<{ x: number; y: number }> = [];
    for (let s = to; s > from; s -= 2) points.push(path.pose(s));
    points.push(path.pose(from));
    await standAt(points[0].x, points[0].y);
    let next = 1, strayed = 0;
    const held = new Set<Action>();
    const steer = () => {
      const c = k.carpet()!, w2 = k.wandererPos();
      const x = c.ox + w2.x, y = c.oy + w2.y;
      while (next < points.length - 1 && Math.hypot(points[next].x - x, points[next].y - y) < 1) next++;
      const dx = points[next].x - x, dy = points[next].y - y;
      const want = new Set<Action>();
      if (Math.abs(dx) > 0.2) want.add(dx > 0 ? 'right' : 'left');
      if (Math.abs(dy) > 0.2) want.add(dy > 0 ? 'down' : 'up');
      for (const a of ['right', 'left', 'down', 'up'] as const) {
        if (want.has(a) !== held.has(a)) k.input.setHeld(a, want.has(a));
        if (want.has(a)) held.add(a);
        else held.delete(a);
      }
      // Never far from the line: on the seat of the way all along.
      let near = Infinity;
      for (const p of points.slice(Math.max(0, next - 2), next + 2)) near = Math.min(near, Math.hypot(p.x - x, p.y - y));
      strayed = Math.max(strayed, near);
    };
    const end = points[points.length - 1];
    let there = false;
    for (let step = 0; step < 9000 && !there; step += 5) {
      await settle(5, steer);
      const c = k.carpet()!;
      there = Math.hypot(c.ox - end.x, c.oy - end.y) < 1.5;
    }
    for (const a of held) k.input.setHeld(a, false);
    expect(there).toBe(true);
    expect(strayed).toBeLessThan(3);
    expect(k.faults.list()).toEqual([]);
  }, 600_000);

  it('la via di una linea di treni percorre i tratti fuori griglia da fermata a fermata', async () => {
    const k = await boot();
    const nets = netsOf(k);
    const rail = pick(nets, 'net.rail', false);
    // The stretch of its line the span is of, as a run every four minutes serves it.
    const s = stretchOf(nets, 'net.rail', rail.d, rail.d === 0 ? rail.j : rail.i, rail.d === 0 ? rail.i : rail.j, 3, SEED);
    expect(s).toBeDefined();
    const way = lineWay(nets, s!, LONG, 6);
    expect(way).toBeDefined();
    const free = way!.path.steps.filter((e) => e.p.free);
    expect(free.length).toBeGreaterThan(5);
    expect(free.some((e) => e.p.arc)).toBe(true);
    // Its stops stand on the borders beside the nodes of the wards, never on a way of the field; one after the other along the way.
    expect(way!.stops.length).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < way!.stops.length; i++) {
      const at = way!.path.at(way!.stops[i]);
      expect(at.piece.startsWith('s'), `fermata ${i} su ${at.piece}`).toBe(true);
      if (i) expect(way!.stops[i]).toBeGreaterThan(way!.stops[i - 1]);
    }
    // The way is one line: a bow that goes along it never turns at once.
    let last = way!.path.pose(0).heading, worst = 0;
    for (let d = 0.5; d <= way!.path.len; d += 0.5) {
      const h = way!.path.pose(d).heading;
      worst = Math.max(worst, Math.abs(turnBetween(last, h)));
      last = h;
    }
    expect(worst).toBeLessThan(0.12);
  }, 300_000);
});
