// T738 (ADR-0411), C16 of the chain of the scales: the train and the run of a line in a multiplayer game. The server moves them; every mirror
// keeps each car on its own rails, a coupled one at its distance behind the one it follows as the mirror has that one (`carrier.trail` on
// the wire), so that a train is whole on every screen. Anna couples two carriages from her client and drives them through the wide arc with
// Bruno standing on the last; then both wait at a stop: the run comes at its hour, its gates open on every screen, they get on from their
// clients, nobody drives it, and they get off at the next stop.
import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { lineWay, nextAt, spansServed, stretchKey, stretchOf, TRAIN_WORDS, type Timetable } from '../src/kernel/trains';
import { onDeck } from '../src/kernel/vehicle';
import { SessionServer } from '../src/session/server';
import type { ThinClient } from '../src/session/thin';
import { ask, DT, thin } from './fleet';
import { netsOf, planAll } from './reti-luoghi-criteri';
import { keyOf, rideOf, run } from './tram-criteri';
import { CARROZZA, LONG, MOTRICE, SERVICE, TRAIL, trainCheck, trainFiles } from './treno-criteri';

/** A world of many with the railway of the tests, some places of it planned; Anna and Bruno each from a client of their own, put at a point. */
async function game(places: (k: Kernel) => Array<[number, number]>, service?: Record<string, unknown>) {
  const base = trainFiles(42, service);
  const cfg = JSON.parse(base['universe.json']);
  const files = { ...base, 'universe.json': JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3 } }, null, 2) };
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
  const list = places(k);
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
  const loaded = async (x: number, y: number) => {
    for (let i = 0; i < 40 && list.some(([cx, cy]) => Math.hypot(cx * 18 + 9 - x, cy * 18 + 9 - y) < 30 && k.chunks.get(`${cx},${cy}`)?.stage !== 'planned'); i++) await run(server, all, 10);
  };
  /** The forms of the vehicles in the world, ready on the server and in every mirror. */
  const forms = async () => {
    for (const kk of [k, anna.k, bruno.k])
      for (const id of kk.ecs.query('vehicle', 'form')) {
        const f = kk.ecs.get(id, 'form');
        await kk.forms.wait(f.model, f.seed, f.tint);
      }
    await run(server, all, 6);
  };
  return { k, server, anna, bruno, all, put, loaded, forms };
}

/** The car of the server in a mirror: the vehicle of that module nearest to where the server has it. */
const carIn = (k: Kernel, c: ThinClient, id: number): number => {
  const p = k.ecs.get(id, 'pos'), module = k.ecs.get(id, 'module').id;
  return c.k.ecs.query('vehicle', 'pos').filter((e) => c.k.ecs.get(e, 'module')?.id === module).sort((a, b) => Math.hypot(c.k.ecs.get(a, 'pos').x - p.x, c.k.ecs.get(a, 'pos').y - p.y) - Math.hypot(c.k.ecs.get(b, 'pos').x - p.x, c.k.ecs.get(b, 'pos').y - p.y))[0];
};

describe('un treno in molti (T738)', () => {
  it('Anna aggancia due carrozze dal suo client e guida per la curva, Bruno sta sull’ultima: in ogni specchio il treno è intero sul binario', async () => {
    let ride!: NonNullable<ReturnType<typeof rideOf>>;
    const { k, server, anna, bruno, all, put, loaded, forms } = await game((k) => (ride = rideOf(k, 34, 30)!).places);
    const at = (d: number) => ride.points[d];
    await put('anna', at(12).x + 0.5, at(12).y + 2.5);
    await put('bruno', at(12).x - 0.5, at(12).y + 2.5);
    await loaded(at(12).x, at(12).y);
    const cars = [12, 8, 4].map((d, n) => {
      const id = k.spawnModuleEntity(k.modules.get(n ? CARROZZA : MOTRICE)!, at(d).x, at(d).y);
      k.ecs.get(id, 'vehicle').heading = at(d).heading;
      k.ecs.get(id, 'form').yaw = at(d).heading;
      return id;
    });
    await run(server, all, 12);
    await forms();
    const mine = (c: ThinClient) => cars.map((id) => carIn(k, c, id));
    const beside = async (id: string, car: number, side: number) => {
      const p = k.vehiclePose(car)!;
      await put(id, p.x + Math.cos(p.heading) * side, p.y - Math.sin(p.heading) * side);
    };
    // Coupled from the menu of her mirror, which knows the car beside from its own tracks.
    for (const n of [0, 1]) {
      await beside('anna', cars[n], 1.3);
      expect(anna.k.actionsFor(mine(anna)[n]).map((o) => o.label)).toContain(TRAIN_WORDS.couple);
      await ask(server, all, anna.k.perform(mine(anna)[n], 'couple') as Promise<void>);
      await run(server, all, 20);
      expect(k.carrierOf(cars[n + 1])).toMatchObject({ by: cars[n], trail: TRAIL });
      for (const c of all) expect(c.k.carrierOf(mine(c)[n + 1])).toMatchObject({ by: mine(c)[n], trail: TRAIL });
    }
    await beside('bruno', cars[2], -1.3);
    await ask(server, all, bruno.k.perform(mine(bruno)[2], 'board') as Promise<void>);
    await beside('anna', cars[0], 1.3);
    await ask(server, all, anna.k.perform(mine(anna)[0], 'board') as Promise<void>);
    await run(server, all, 6);
    await ask(server, all, anna.k.perform(mine(anna)[0], 'helm') as Promise<void>);
    expect(k.ecs.get(cars[0], 'vehicle').helm).toBe('anna');
    expect(bruno.k.aboard()).toBe(mine(bruno)[2]);
    expect(bruno.k.actionsFor(mine(bruno)[2]).slice(0, 2).map((o) => o.id)).toEqual(['uncouple', 'over']);
    const corrections = bruno.session.corrections;
    const on = k.carriedOn(k.wandererAt('bruno')!.entity)!;
    let far = 0, off = 0, apart = 0, drift = 0, arcs = 0;
    const locals = all.map((c) => ({ c, ids: mine(c) }));
    const each = () => {
      const there = trainCheck(k, ride.index, cars);
      expect(Math.max(there.off, there.askew, there.apart)).toBeLessThan(1e-6);
      if (cars.filter((id) => k.railAt(id)?.arc).length > 1) arcs++;
      for (const { c, ids } of locals) {
        const here = trainCheck(c.k, ride.index, ids);
        (off = Math.max(off, here.off, here.askew)), (apart = Math.max(apart, here.apart));
        cars.forEach((id, n) => {
          const a = k.vehiclePose(id)!, b = c.k.vehiclePose(ids[n])!;
          far = Math.max(far, Math.hypot(a.x - b.x, a.y - b.y));
        });
      }
      const me = bruno.k.wandererCarpet();
      const [lx, ly] = onDeck(bruno.k.vehiclePose(locals[1].ids[2])!, me.x, me.y);
      drift = Math.max(drift, Math.hypot(lx - on.lx, ly - on.ly));
    };
    const pos = () => k.ecs.get(cars[0], 'pos') as { x: number; y: number };
    const sw = ride.sw, h0 = at(0).heading, end = at(ride.points.length - 1);
    const drive = async (key: ReturnType<typeof keyOf>, done: () => boolean) => {
      anna.k.input.setHeld(key, true);
      for (let n = 0; n < 80 && !done(); n++) await run(server, all, 30, each);
      anna.k.input.setHeld(key, false);
    };
    await drive(keyOf(Math.sin(h0), Math.cos(h0)), () => Math.hypot(pos().x - sw.x, pos().y - sw.y) <= 3);
    const [lx, ly] = ride.index.lead(sw, ride.branch);
    await drive(keyOf(lx, ly), () => Math.hypot(pos().x - end.x, pos().y - end.y) <= 1);
    expect(Math.hypot(pos().x - end.x, pos().y - end.y)).toBeLessThanOrEqual(1.2);
    await run(server, all, 150, each);
    expect(arcs).toBeGreaterThan(30);
    // In every mirror: each car on its rails, the train whole at every frame, near where the server has it; Bruno where he stood, uncorrected.
    expect(off).toBeLessThan(0.02);
    expect(apart).toBeLessThan(0.01);
    expect(far).toBeLessThan(0.6);
    expect(drift).toBeLessThan(0.05);
    expect(bruno.session.corrections).toBe(corrections);
  }, 900_000);

  it('una corsa di linea: arriva alla sua ora, i cancelletti si aprono in ogni specchio, si sale e si scende dal client; nessuno la guida', async () => {
    let way!: NonNullable<ReturnType<typeof lineWay>>, key = '';
    const { k, server, anna, bruno, all, put, loaded, forms } = await game((k) => {
      const nets = netsOf(k), s = stretchOf(nets, 'net.rail', 0, 0, 0, spansServed(SERVICE, { speed: 4, accel: 2 }, 18), 42)!;
      way = lineWay(nets, s, LONG, 6)!;
      key = stretchKey(s);
      const places = new Set<string>();
      for (let u = 0; u <= Math.min(way.path.len, way.stops[1] + 24); u += 6) {
        const p = way.path.pose(u);
        for (const ox of [-14, 0, 14]) for (const oy of [-14, 0, 14]) places.add(`${Math.floor((p.x + ox) / 18)},${Math.floor((p.y + oy) / 18)}`);
      }
      return [...places].map((p) => p.split(',').map(Number) as [number, number]);
    }, SERVICE);
    const stop = way.path.pose(way.stops[0]);
    const nx = Math.cos(stop.heading), ny = -Math.sin(stop.heading);
    await put('anna', stop.x + nx * 1.6, stop.y + ny * 1.6);
    await put('bruno', stop.x - nx * 1.6, stop.y - ny * 1.6);
    await loaded(stop.x, stop.y);
    k.pumpLines(true);
    // Its hour: a little before it comes to stand there.
    const inside = k as unknown as { time: number; runs: Map<string, { plan: { tt: Timetable }; cars: Array<number | undefined> }>; dropCar(id: number): void };
    for (const r of inside.runs.values()) r.cars.forEach((id, n) => id !== undefined && (inside.dropCar(id), (r.cars[n] = undefined)));
    inside.time += nextAt(inside.runs.get(key)!.plan.tt, 0, inside.time + 10)!.wait;
    await run(server, all, 12);
    await forms();
    const line = () => k.runsSeen().find((r) => r.key === key)!;
    let cars = line().cars as number[];
    expect(cars.every((c) => c !== undefined)).toBe(true);
    const annaCar = () => carIn(k, anna, cars[1]), brunoCar = () => carIn(k, bruno, cars[1]);
    // On its way in: the menu of the mirrors says to wait; whatever a client sends, the server does not let it on.
    for (let n = 0; n < 600 && Math.hypot(k.ecs.get(cars[1], 'pos').x - stop.x, k.ecs.get(cars[1], 'pos').y - stop.y) > 1.2; n++) await run(server, all, 1);
    expect(Math.abs(k.ecs.get(cars[1], 'vehicle').speed)).toBeGreaterThan(0.1);
    expect(anna.k.actionsFor(annaCar()).find((o) => o.id === 'board')).toMatchObject({ enabled: false, reason: TRAIN_WORDS.board });
    await ask(server, all, anna.session.act({ t: 'action', entity: (anna as unknown as { server: Map<number, number> }).server.get(annaCar())!, action: 'board' }));
    expect(k.as('anna', () => k.aboard())).toBeUndefined();
    for (let n = 0; n < 900 && !line().now.open; n++) await run(server, all, 1);
    await run(server, all, 20);
    for (const [c, id] of [[anna, annaCar()], [bruno, brunoCar()]] as const) {
      expect(c.k.ecs.get(id, 'vehicle').run).toBe('open');
      expect(c.k.ecs.get(id, 'form').done).toEqual(['open']);
      expect(c.k.actionsFor(id).find((o) => o.id === 'board')).toMatchObject({ enabled: true });
      await ask(server, all, c.k.perform(id, 'board') as Promise<void>);
      await run(server, all, 6);
      expect(c.k.aboard()).toBe(id);
      expect(c.k.actionsFor(id).find((o) => o.id === 'helm')).toMatchObject({ enabled: false, reason: TRAIN_WORDS.helm });
    }
    // The master neither (who frees every helm): a run is the world's.
    const annaServer = (anna as unknown as { server: Map<number, number> }).server.get(annaCar())!;
    await ask(server, all, anna.session.act({ t: 'action', entity: annaServer, action: 'helm' }));
    await ask(server, all, anna.session.act({ t: 'action', entity: annaServer, action: 'anchor' }));
    expect(k.ecs.get(cars[1], 'vehicle').helm).toBeUndefined();
    const index = () => (k as unknown as { rails(): Parameters<typeof trainCheck>[1] }).rails();
    let off = 0, far = 0, apart = 0, drift = 0;
    const from = { anna: anna.session.corrections, bruno: bruno.session.corrections };
    const spots = [anna, bruno].map((c) => onDeck(c.k.vehiclePose(carIn(k, c, cars[1]))!, c.k.wandererCarpet().x, c.k.wandererCarpet().y));
    const each = () => {
      if (line().cars.some((c) => c === undefined)) return;
      cars = line().cars as number[];
      [anna, bruno].forEach((c, n) => {
        const ids = cars.map((id) => carIn(k, c, id));
        const here = trainCheck(c.k, index(), ids);
        (off = Math.max(off, here.off, here.askew)), (apart = Math.max(apart, here.apart));
        const a = k.vehiclePose(cars[1])!, b = c.k.vehiclePose(ids[1])!;
        far = Math.max(far, Math.hypot(a.x - b.x, a.y - b.y));
        const me = onDeck(b, c.k.wandererCarpet().x, c.k.wandererCarpet().y);
        drift = Math.max(drift, Math.hypot(me[0] - spots[n][0], me[1] - spots[n][1]));
      });
    };
    for (let n = 0; n < 200 && !(line().now.standing && line().now.stop === 1 && line().now.open); n++) await run(server, all, 30, each);
    expect(line().now).toMatchObject({ standing: true, stop: 1 });
    expect(off).toBeLessThan(0.02);
    expect(far).toBeLessThan(0.7);
    // Not coupled to one another: each carried on along its own rails, they keep their gap within a hand's width.
    expect(apart).toBeLessThan(0.15);
    expect(drift).toBeLessThan(0.05);
    expect([anna.session.corrections, bruno.session.corrections]).toEqual([from.anna, from.bruno]);
    // Off at the other stop, from her client.
    await ask(server, all, anna.k.perform(annaCar(), 'over') as Promise<void>);
    await run(server, all, 6);
    expect(k.as('anna', () => k.aboard())).toBeUndefined();
    expect(k.as('bruno', () => k.aboard())).toBe(cars[1]);
    const at = k.wandererAt('anna')!, next = way.path.pose(way.stops[1]);
    expect(Math.hypot(at.x - next.x, at.y - next.y)).toBeLessThan(6);
    expect(k.faults.list()).toEqual([]);
  }, 900_000);
});
