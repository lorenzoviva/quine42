// T744 (ADR-0413), C22 of the chain of the scales: a run of a line over a way of the field, in a multiplayer game. The server moves the train
// along its track; the tracks of every place go to the clients with the place, the pieces of the ways among them (straights askew of the
// lattice, arcs), and each mirror keeps the cars on them between two words of the server. Anna and Bruno get on the carriage from their
// clients at a stop by a node and ride as passengers the whole stretch out of town to the stop after: each stands where they stood on its
// floor (beside one of its low sides) in their mirror and on the server, never left behind, without a correction.
import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { lineWay, nextAt, spansServed, stretchKey, stretchOf, type Timetable } from '../src/kernel/trains';
import { offDeck, onDeck } from '../src/kernel/vehicle';
import { SessionServer } from '../src/session/server';
import { DT, ask, thin } from './fleet';
import { netsOf, planAll } from './reti-luoghi-criteri';
import { run } from './tram-criteri';
import { carIn, LONG, SERVICE, trainCheck } from './treno-criteri';
import { lineFiles, longestWayLeg, pickRail, wayBetween } from './fuori-griglia-corsa-criteri';

describe('una corsa di linea lungo una via del campo, in molti (T744)', () => {
  it('Anna e Bruno salgono dal loro client e percorrono da passeggeri la tratta fuori città: ogni specchio tiene il treno sulla via e chi viaggia sul suo pianale', async () => {
    const base = lineFiles();
    const cfg = JSON.parse(base['universe.json']);
    const files = { ...base, 'universe.json': JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3 } }, null, 2) };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    const nets = netsOf(k);
    const rail = pickRail(nets);
    const seed = k.config.seed;
    const s = stretchOf(nets, 'net.rail', rail.d, rail.d === 0 ? rail.j : rail.i, rail.d === 0 ? rail.i : rail.j, spansServed(SERVICE, { speed: 4, accel: 2 }, 18), seed)!;
    const way = lineWay(nets, s, LONG, 6)!;
    const key = stretchKey(s);
    const first = longestWayLeg(way);
    expect(wayBetween(way, way.stops[first], way.stops[first + 1])).toBeGreaterThan(30);
    const places = new Set<string>();
    for (let u = Math.max(0, way.stops[first] - 24); u <= Math.min(way.path.len, way.stops[first + 1] + 24); u += 6) {
      const p = way.path.pose(u);
      for (const ox of [-14, 0, 14]) for (const oy of [-14, 0, 14]) places.add(`${Math.floor((p.x + ox) / 18)},${Math.floor((p.y + oy) / 18)}`);
    }
    const list = [...places].map((p) => p.split(',').map(Number) as [number, number]);
    await planAll(k, list);
    k.carpet()!.active = false;
    const server = new SessionServer(k);
    const anna = await thin(server, 'anna', 'Anna'), bruno = await thin(server, 'bruno', 'Bruno');
    const all = [anna, bruno];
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
    const stop = way.path.pose(way.stops[first]);
    const nx = Math.cos(stop.heading), ny = -Math.sin(stop.heading);
    await put('anna', stop.x + nx * 1.6, stop.y + ny * 1.6);
    await put('bruno', stop.x - nx * 1.6, stop.y - ny * 1.6);
    for (let i = 0; i < 60 && list.some(([cx, cy]) => Math.hypot(cx * 18 + 9 - stop.x, cy * 18 + 9 - stop.y) < 30 && k.chunks.get(`${cx},${cy}`)?.stage !== 'planned'); i++) await run(server, all, 10);
    k.pumpLines(true);
    // Its hour: a little before it comes to stand there on its way on (the clock leaps, its cars come in where they are due then).
    const inside = k as unknown as { time: number; runs: Map<string, { plan: { tt: Timetable } }>; rails(): Parameters<typeof trainCheck>[1] };
    const tt = inside.runs.get(key)!.plan.tt;
    let leap = 10;
    for (let n = 0; n < 8; n++) {
      const next = nextAt(tt, first, inside.time + leap)!;
      if (next.way === 1) {
        leap += next.wait;
        break;
      }
      leap += next.wait + 30;
    }
    inside.time += leap - 10;
    await run(server, all, 12);
    const forms = async () => {
      for (const kk of [k, anna.k, bruno.k])
        for (const id of kk.ecs.query('vehicle', 'form')) {
          const f = kk.ecs.get(id, 'form');
          await kk.forms.wait(f.model, f.seed, f.tint);
        }
      await run(server, all, 6);
    };
    await forms();
    const line = () => k.runsSeen().find((r) => r.key === key)!;
    for (let n = 0; n < 1500 && !(line().now.standing && line().now.open && line().now.stop === first); n++) await run(server, all, 1);
    await run(server, all, 20);
    await forms();
    expect(line().now).toMatchObject({ standing: true, open: true, stop: first, way: 1 });
    let cars = line().cars as number[];
    expect(cars.every((c) => c !== undefined)).toBe(true);
    for (const c of all) {
      const id = carIn(k, c, cars[1]);
      expect(c.k.actionsFor(id).find((o) => o.id === 'board')).toMatchObject({ enabled: true });
      await ask(server, all, c.k.perform(id, 'board') as Promise<void>);
      await run(server, all, 6);
      expect(c.k.aboard()).toBe(id);
    }
    expect(k.as('anna', () => k.aboard())).toBe(cars[1]);
    expect(k.as('bruno', () => k.aboard())).toBe(cars[1]);
    // Each beside a low side of its floor, as far off its middle as a body rides a straight along the lattice: turned with the carriage on a
    // way askew of it, the box of a body is wider in the frame of the carriage, and whoever stood there was left behind on the first arc.
    const seat = async (id: string, lx: number, ly: number) => {
      k.as(id, () => {
        const [x, y] = offDeck(k.vehiclePose(cars[1])!, lx, ly);
        const c = k.wandererCarpet();
        expect(k.bodyFree(x, y, 0.25, k.wandererPos().z), id).toBe(true);
        Object.assign(k.carpet()!, { ox: k.carpet()!.ox + x - c.x, oy: k.carpet()!.oy + y - c.y });
      });
      k.bus.emit('wanderer:pushed', { id });
      await run(server, all, 8);
    };
    await seat('anna', 0.3, 0);
    await seat('bruno', -0.3, 0);
    for (const c of all) {
      const id = carIn(k, c, cars[1]);
      expect(c.k.aboard()).toBe(id);
      expect(Math.abs(onDeck(c.k.vehiclePose(id)!, c.k.wandererCarpet().x, c.k.wandererCarpet().y)[0])).toBeCloseTo(0.3, 1);
    }

    // The pieces of the ways are in every mirror as the server has them: the straights askew and the arcs.
    let free = 0;
    for (const ch of k.chunks.values()) {
      if (!ch.track?.pieces.some((p) => p.free)) continue;
      for (const c of all) {
        const mine = c.k.chunks.get(ch.key);
        // The places this client was sent, as the server has them now.
        if (!mine || mine.version !== ch.version) continue;
        // (What the lines read of a place, `spans`, stays on the server: a mirror runs no line.)
        expect(JSON.stringify(mine.track?.pieces), ch.key).toBe(JSON.stringify(ch.track.pieces));
        free += ch.track.pieces.filter((p) => p.free).length;
      }
    }
    expect(free).toBeGreaterThan(4);

    let off = 0, far = 0, apart = 0, drift = 0, onWay = 0, arcs = 0, left = '';
    const from = { anna: anna.session.corrections, bruno: bruno.session.corrections };
    const spots = all.map((c) => onDeck(c.k.vehiclePose(carIn(k, c, cars[1]))!, c.k.wandererCarpet().x, c.k.wandererCarpet().y));
    const stood = ['anna', 'bruno'].map((id) => k.as(id, () => k.carriedOn(k.wandererEntity))!);
    const each = () => {
      if (line().cars.some((c) => c === undefined)) return;
      cars = line().cars as number[];
      const at = k.railAt(cars[1]);
      if (at?.piece.startsWith('f')) onWay++;
      if (at?.piece.startsWith('f') && at.arc) arcs++;
      all.forEach((c, n) => {
        const ids = cars.map((id) => carIn(k, c, id));
        const here = trainCheck(c.k, inside.rails(), ids);
        (off = Math.max(off, here.off, here.askew)), (apart = Math.max(apart, here.apart));
        const a = k.vehiclePose(cars[1])!, b = c.k.vehiclePose(ids[1])!;
        far = Math.max(far, Math.hypot(a.x - b.x, a.y - b.y));
        const me = onDeck(b, c.k.wandererCarpet().x, c.k.wandererCarpet().y);
        const d = Math.hypot(me[0] - spots[n][0], me[1] - spots[n][1]);
        // On the server: on the same carriage, at the same point of its floor.
        const who = n ? 'bruno' : 'anna';
        const now = k.as(who, () => k.carriedOn(k.wandererEntity));
        const slid = now?.vehicle === cars[1] ? Math.hypot(now.lx - stood[n].lx, now.ly - stood[n].ly) : Infinity;
        if ((d > 0.05 || slid > 0.05) && !left) left = JSON.stringify({ who, d, slid, mirror: c.k.wandererCarpet(), car: b, server: k.wandererAt(who), serverCar: a, rail: at, aboardHere: c.k.aboard() ?? null });
        drift = Math.max(drift, d, slid);
      });
    };
    for (let n = 0; n < 300 && !(line().now.standing && line().now.stop === first + 1 && line().now.open) && !left; n++) await run(server, all, 30, each);
    expect(left).toBe('');
    expect(line().now).toMatchObject({ standing: true, stop: first + 1 });
    expect(onWay).toBeGreaterThan(300);
    expect(arcs).toBeGreaterThan(100);
    expect(off).toBeLessThan(0.02);
    expect(far).toBeLessThan(0.7);
    expect(apart).toBeLessThan(0.15);
    expect(drift).toBeLessThan(0.05);
    expect([anna.session.corrections, bruno.session.corrections]).toEqual([from.anna, from.bruno]);
    expect(k.faults.list()).toEqual([]);
  }, 900_000);
});
