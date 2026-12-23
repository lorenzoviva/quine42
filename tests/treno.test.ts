// T738 (ADR-0411), C16 of the chain of the scales: the train. Cars one behind the other along the track, each at its distance from the one it
// follows (`carrier.trail`): not stiff behind the first, but each on the rails under it. First as data (the distance read without trusting it,
// what the save keeps); then in the world of the tram of T737: a motor car with three carriages coupled from the menu takes the wide arc of a
// junction, forward and astern, no car off its rails nor away from the others; who stands on a carriage goes with it; let go, it stays.
import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { readCarrierView, saneCarrier } from '../src/kernel/carrier';
import { readVehicles, readVehicleView, saneTrail, toWorld, TRAIL_LIMITS } from '../src/kernel/vehicle';
import { TRAIN_WORDS } from '../src/kernel/trains';
import type { Action } from '../src/kernel/input';
import { planAll } from './reti-luoghi-criteri';
import { keyOf, rideOf } from './tram-criteri';
import { CARROZZA, MOTRICE, settler, stander, TRAIL, trainCheck, trainFiles } from './treno-criteri';

describe('la coda di un treno, come dato (T738)', () => {
  it('la distanza lungo il binario si legge senza fidarsi, nel componente, sul filo e nel salvataggio', () => {
    expect(saneTrail(4.5)).toBe(4.5);
    expect(saneTrail(-4.5)).toBe(-4.5);
    for (const bad of [0, 0.1, TRAIL_LIMITS[1] + 1, Number.NaN, Infinity, '4', null, undefined, {}]) expect(saneTrail(bad), String(bad)).toBeUndefined();
    // The point of a frame does not count, the bow looks one way or the other.
    expect(saneCarrier({ by: 7, lx: 3, ly: 2, lz: 1, yaw: 0.4, trail: 4.5 })).toEqual({ by: 7, lx: 0, ly: 0, lz: 0, yaw: 0, trail: 4.5 });
    expect(saneCarrier({ by: 7, yaw: 3, trail: -4.5 })).toEqual({ by: 7, lx: 0, ly: 0, lz: 0, yaw: Math.PI, trail: -4.5 });
    // A distance that is none makes it no carrier at all: never a car held stiff at the middle of another.
    expect(saneCarrier({ by: 7, trail: 'dietro' })).toBeUndefined();
    expect(saneCarrier({ by: 7, trail: 1e9 })).toBeUndefined();
    expect(readCarrierView({ by: 7, lx: 0, ly: 0, lz: 0, yaw: 0, trail: 4.5 })).toEqual({ by: 7, lx: 0, ly: 0, lz: 0, yaw: 0, trail: 4.5 });
    expect(readCarrierView({ by: 7, trail: Number.NaN })).toBeUndefined();
    const car = { module: CARROZZA, origin: 'a', x: 1, y: 2, heading: 0, anchored: true };
    expect(readVehicles([{ ...car, trail: { of: 'b', d: 4.5, turned: true } }])[0].trail).toEqual({ of: 'b', d: 4.5, turned: true });
    for (const trail of [{ of: '', d: 4.5 }, { of: 'b' }, { of: 'b', d: 99 }, { of: 'x'.repeat(500), d: 4 }, 'b', [1]]) expect(readVehicles([{ ...car, trail }])[0].trail, JSON.stringify(trail)).toBeUndefined();
    // The doors of a run on the wire: one of two words.
    expect(readVehicleView({ heading: 0, run: 'open' })?.run).toBe('open');
    expect(readVehicleView({ heading: 0, run: 'aperta' })?.run).toBeUndefined();
  });
});

/** The world of the tram of T737 with a motor car at the start of its ride and three carriages behind it, the wanderer beside. */
async function trainWorld() {
  const k = await Kernel.boot({ files: trainFiles(42), store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
  const ride = rideOf(k, 46, 46);
  if (!ride) throw new Error('nessuna corsa sul grafo');
  await planAll(k, ride.places);
  k.carpet()!.active = false;
  const settle = settler(k), standAt = stander(k, settle);
  const at = (d: number) => ride.points[d];
  await standAt(at(16).x + 0.5, at(16).y + 2.5);
  for (let i = 0; i < 40 && ride.places.some(([cx, cy]) => Math.hypot(cx * 18 + 9 - at(16).x, cy * 18 + 9 - at(16).y) < 30 && k.chunks.get(`${cx},${cy}`)?.stage !== 'planned'); i++) await settle(10);
  const spawn = async (module: string, d: number) => {
    const id = k.spawnModuleEntity(k.modules.get(module)!, at(d).x, at(d).y);
    k.ecs.get(id, 'vehicle').heading = at(d).heading;
    const fc = k.ecs.get(id, 'form');
    fc.yaw = at(d).heading;
    await k.forms.wait(fc.model, fc.seed, fc.tint);
    return id;
  };
  const cars = [await spawn(MOTRICE, 16)];
  for (const d of [12, 8, 4]) cars.push(await spawn(CARROZZA, d));
  await settle(2);
  const pose = (id: number) => ({ ...(k.ecs.get(id, 'pos') as { x: number; y: number }), heading: k.ecs.get(id, 'vehicle').heading as number });
  /** The wanderer beside a car, at its gate. */
  const beside = async (id: number, side = 1.4) => {
    const b = pose(id), [wx, wy] = toWorld(side, 0, b.heading);
    await standAt(b.x + wx, b.y + wy);
  };
  const board = async (id: number) => {
    await beside(id);
    await k.perform(id, 'board');
    await settle(1);
  };
  const hold = async (key: Action, ticks: number, each?: () => void) => {
    k.input.setHeld(key, true);
    await settle(ticks, each);
    k.input.setHeld(key, false);
  };
  return { k, ride, cars, settle, standAt, pose, beside, board, hold };
}

describe('un treno di più carrozze sul binario (T738)', () => {
  it('tre carrozze agganciate dal menu affrontano la curva di raggio sei dietro la motrice, avanti e indietro, senza deragliare né staccarsi', async () => {
    const { k, ride, cars, settle, pose, beside, board, hold } = await trainWorld();
    const [motor, ...coaches] = cars;
    const said: string[] = [];
    k.bus.on('ui:message', (m: { text: string }) => said.push(m.text));
    // Coupled one after the other from the menu of the car ahead: the gaps of a tile close to that of a train.
    for (let i = 0; i < coaches.length; i++) {
      await beside(cars[i]);
      expect(k.actionsFor(cars[i]).map((o) => o.label)).toContain(TRAIN_WORDS.couple);
      await k.perform(cars[i], 'couple');
      expect(said.at(-1)).toBe(TRAIN_WORDS.coupled);
      await settle(2);
      expect(k.carrierOf(cars[i + 1])).toMatchObject({ by: cars[i], trail: TRAIL, yaw: 0 });
    }
    expect(trainCheck(k, ride.index, cars)).toMatchObject({ off: expect.closeTo(0, 6), apart: expect.closeTo(0, 6) });
    // A car of a train has no helm of its own; its menu lets it go.
    await board(coaches[1]);
    expect(k.aboard()).toBe(coaches[1]);
    expect(k.actionsFor(coaches[1]).slice(0, 2).map((o) => o.id)).toEqual(['uncouple', 'over']);
    expect(k.takeHelm(coaches[1])).toBe(false);
    await k.perform(coaches[1], 'over');
    await board(motor);
    await k.perform(motor, 'helm');
    expect(k.atHelm()).toBe(motor);
    // What every step is checked for: every car on the rails, its bow along them, each at its distance behind the one before.
    let off = 0, askew = 0, apart = 0, arcs = 0, bent = 0;
    const each = () => {
      const c = trainCheck(k, ride.index, cars);
      (off = Math.max(off, c.off)), (askew = Math.max(askew, c.askew)), (apart = Math.max(apart, c.apart));
      const on = cars.filter((id) => k.railAt(id)?.arc).length;
      arcs = Math.max(arcs, on);
      // The train bends: in the curve its first car looks more than a radian away from its last.
      bent = Math.max(bent, Math.abs(Math.sin((pose(motor).heading - pose(coaches[2]).heading) / 2)));
      expect(k.ecs.get(motor, 'vehicle').bumped).toBeFalsy();
      expect(k.aboard()).toBe(motor);
    };
    const sw = ride.sw;
    const keyAt = (d: number) => keyOf(Math.sin(ride.points[d].heading), Math.cos(ride.points[d].heading)) as Action;
    const toSwitch = () => Math.hypot(pose(motor).x - sw.x, pose(motor).y - sw.y);
    for (let n = 0; n < 60 && toSwitch() > 3; n++) await hold(keyAt(0), 30, each);
    const [lx, ly] = ride.index.lead(sw, ride.branch);
    const turn = keyOf(lx, ly) as Action;
    const end = ride.points[ride.points.length - 1];
    const toEnd = () => Math.hypot(pose(motor).x - end.x, pose(motor).y - end.y);
    for (let n = 0; n < 120 && toEnd() > 1; n++) await hold(turn, 30, each);
    expect(toEnd()).toBeLessThanOrEqual(1.2);
    // Two cars and more at once on the nine tiles of the arc; the whole train through it, on the branch the first took.
    expect(arcs).toBeGreaterThanOrEqual(2);
    expect(bent).toBeGreaterThan(0.6);
    expect(off).toBeLessThan(1e-6);
    expect(askew).toBeLessThan(1e-6);
    expect(apart).toBeLessThan(1e-6);
    for (const id of cars) expect(Math.abs(Math.sin((pose(id).heading - end.heading) / 2))).toBeLessThan(1e-6);
    // Astern: the last car goes first; at the switch of the arc (from the straight it went down) the course says the branch, and the train
    // goes back whole the way it came, the motor car last through it. The switch turned under it changes nothing for the cars after.
    await settle(150);
    expect(k.ecs.get(motor, 'vehicle').speed).toBe(0);
    const back = keyOf(-Math.sin(end.heading), -Math.cos(end.heading)) as Action;
    const arc = ride.index.pieces.get(ride.sw.branches[ride.branch].id)!;
    const far = arc.from === sw.key ? [arc.x1, arc.y1] : [arc.x0, arc.y0];
    const tail = coaches[2];
    for (let n = 0; n < 160 && Math.hypot(pose(tail).x - far[0], pose(tail).y - far[1]) > 3; n++) await hold(back, 15, each);
    const start = ride.points[0];
    const home = keyOf(-Math.sin(start.heading), -Math.cos(start.heading)) as Action;
    for (let n = 0; n < 160 && Math.hypot(pose(tail).x - start.x, pose(tail).y - start.y) > 4; n++) await hold(home, 15, each);
    expect(Math.hypot(pose(tail).x - start.x, pose(tail).y - start.y)).toBeLessThan(5);
    expect(off).toBeLessThan(1e-6);
    expect(askew).toBeLessThan(1e-6);
    expect(apart).toBeLessThan(1e-6);
    for (const id of cars) expect(Math.abs(Math.sin((pose(id).heading - start.heading) / 2))).toBeLessThan(1e-6);
    expect(k.faults.list()).toEqual([]);
  }, 900_000);

  it('chi sta su una carrozza va con lei; il salvataggio tiene il treno; sganciata resta dov’è; un codice la aggancia con `trail`', async () => {
    const { k, ride, cars, settle, pose, board, hold } = await trainWorld();
    const [motor, a, b, c] = cars;
    const lua = k as unknown as { carryAsked(id: unknown, by: unknown, lx: unknown, ly: unknown, lz: unknown, yaw: unknown, leave: unknown, trail?: unknown): boolean; askVehicle(id: number, o: Record<string, unknown>): boolean };
    const trail = (id: number, by: number, t: unknown) => lua.carryAsked(id, by, undefined, undefined, undefined, undefined, undefined, t);
    // What a module asks (`world.carry(id, by, {trail = …})`): where it stands, or at a distance; never one that is none, nor a circle.
    expect(trail(a, motor, 'dietro')).toBe(false);
    expect(trail(a, motor, 50)).toBe(false);
    expect(trail(a, motor, true)).toBe(true);
    expect(trail(motor, a, true)).toBe(false);
    await settle(1);
    expect(trail(b, a, TRAIL + 0.5)).toBe(true);
    await settle(1);
    expect(k.carrierOf(b)).toMatchObject({ by: a, trail: TRAIL + 0.5 });
    // The third too far behind now to be coupled where it stands; from the menu nothing is offered either.
    expect(trail(c, motor, 4.5)).toBe(false);
    await board(b);
    expect(k.aboard()).toBe(b);
    const lift = k.wandererPos().z! - k.restsAt(b);
    const before = pose(b), me = { ...k.wandererCarpet() };
    // Nobody at the controls, somebody aboard the last car: a module drives the first, and the passenger goes with their carriage.
    expect(lua.askVehicle(motor, { anchored: false, thrust: 1 })).toBe(true);
    await settle(240, () => expect(k.aboard()).toBe(b));
    expect(lua.askVehicle(motor, { anchored: true })).toBe(true);
    await settle(120);
    const now = pose(b), mine = k.wandererCarpet();
    expect(Math.hypot(now.x - before.x, now.y - before.y)).toBeGreaterThan(8);
    expect(Math.hypot(mine.x - me.x - (now.x - before.x), mine.y - me.y - (now.y - before.y))).toBeLessThan(0.02);
    expect(k.wandererPos().z! - k.restsAt(b)).toBeCloseTo(lift, 3);
    // The save keeps the train: a world opened again has each car after the one it followed, and drives them as one.
    k.saveState();
    const saved = JSON.parse(k.repo.working['world/state.json']).vehicles as Array<{ origin: string; trail?: { of: string; d: number } }>;
    const origin = (id: number) => k.ecs.get(id, 'origin').key as string;
    expect(saved.find((v) => v.origin === origin(a))?.trail).toEqual({ of: origin(motor), d: TRAIL });
    expect(saved.find((v) => v.origin === origin(b))?.trail).toEqual({ of: origin(a), d: TRAIL + 0.5 });
    expect(saved.find((v) => v.origin === origin(c))?.trail).toBeUndefined();
    const again = await Kernel.boot({ files: { ...k.repo.working }, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    const by = new Map(again.ecs.query('vehicle').map((id) => [again.ecs.get(id, 'origin').key as string, id]));
    expect(again.carrierOf(by.get(origin(a))!)).toMatchObject({ by: by.get(origin(motor)), trail: TRAIL });
    expect(again.carrierOf(by.get(origin(b))!)).toMatchObject({ by: by.get(origin(a)), trail: TRAIL + 0.5 });
    // Let go from its menu, not while the train moves: it stays where it is, and the others go on without it.
    k.ecs.get(b, 'vehicle').speed = 2;
    expect(k.uncouple(b)).toBe(false);
    k.ecs.get(b, 'vehicle').speed = 0;
    await k.perform(b, 'uncouple');
    expect(k.carrierOf(b)).toBeUndefined();
    const left = pose(b);
    await k.perform(b, 'over');
    await board(motor);
    await k.perform(motor, 'helm');
    await hold(keyOf(Math.sin(pose(motor).heading), Math.cos(pose(motor).heading)) as Action, 180);
    expect(pose(b)).toEqual(left);
    expect(trainCheck(k, ride.index, [motor, a]).apart).toBeLessThan(1e-6);
    expect(k.faults.list()).toEqual([]);
  }, 900_000);
});
