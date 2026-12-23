// V-062 (T738, ADR-0411): the trains and the runs of the lines. What is new on the wire is the distance a car trails another at
// (`carrier.trail`) and the doors of a run (`vehicle.run`), read by a client as a stranger's (rule 7), and in the save the car a car follows;
// two actions of a vehicle's menu (`couple`, `uncouple`), which the server does on its own world as the wanderer, only on what is at hand,
// never taking a car from the hands of who drives it (rule 8b); and a run of a line, which nobody drives, holds, breaks or couples, whatever a
// client sends or a module asks (rule 1): it goes by the hour. What a kind of net says of its service stays within the kernel's ceilings.

import { describe, expect, it } from 'vitest';
import { readCarrierView, saneCarrier } from '../../src/kernel/carrier';
import { lineWay, MAX_RUN_CARS, nextAt, SERVICE_LIMITS, spansServed, stretchKey, stretchOf, timetable, type Timetable } from '../../src/kernel/trains';
import { MAX_VEHICLES, newVehicle, readVehicles, readVehicleView, saneVehicle, TRAIL_LIMITS, vehicleSpecOf } from '../../src/kernel/vehicle';
import { netErrors, readNet } from '../../src/kernel/worldnet';
import { LUA_API } from '../../src/kernel/validator';
import { ask } from '../fleet';
import { netsOf } from '../reti-luoghi-criteri';
import { REFERENCE } from '../reti-mondo-criteri';
import { rideOf, run } from '../tram-criteri';
import { CARROZZA, carIn, LONG, MOTRICE, SERVICE, TRAIL, trainGame } from '../treno-criteri';

describe('V-062 · i treni e le corse: il filo, il salvataggio, ciò che un client chiede', () => {
  it('V-062 la distanza della coda, i cancelletti di una corsa e il servizio di una rete si leggono senza fidarsi, entro i tetti', () => {
    const hostile = [null, 'x', '4.5', Number.NaN, Infinity, -Infinity, 0, 0.01, TRAIL_LIMITS[1] + 0.1, 1e300, {}, [], [4.5], true];
    for (const trail of hostile) {
      expect(saneCarrier({ by: 3, trail }), String(trail)).toBeUndefined();
      expect(readCarrierView({ by: 3, trail }), String(trail)).toBeUndefined();
      expect(readVehicles([{ module: CARROZZA, origin: 'a', x: 0, y: 0, heading: 0, trail: { of: 'b', d: trail } }])[0].trail, String(trail)).toBeUndefined();
    }
    // A save that says a circle, a car after itself, one after what is not there: read as text, never followed (the kernel breaks what closes).
    const flood = Array.from({ length: 5000 }, (_, n) => ({ module: CARROZZA, origin: `o${n}`, x: n, y: 0, heading: 0, trail: { of: `o${n + 1}`, d: 4 } }));
    expect(readVehicles(flood)).toHaveLength(MAX_VEHICLES);
    const spec = vehicleSpecOf({ medium: 'rail' })!, cart = vehicleSpecOf({ medium: 'land' })!;
    for (const run of hostile) {
      expect(readVehicleView({ heading: 0, run })?.run).toBeUndefined();
      expect(saneVehicle({ ...newVehicle(0), run } as never, spec).run).toBeUndefined();
    }
    // Only what runs on rails may be of a run: a cart that says so is a cart one drives.
    expect(saneVehicle({ ...newVehicle(0), run: 'shut' }, cart).run).toBeUndefined();
    const rail = REFERENCE.find((r) => r.id === 'net.rail')!.net;
    for (const service of [{ every: 1 }, { every: 1e9 }, { every: Number.NaN }, { every: 240, cars: 1e6 }, { every: 240, cars: -1 }, { every: 240, vehicle: 'x'.repeat(500) }, { every: 240, coach: {} }]) {
      expect(netErrors({ ...rail, service }).length, JSON.stringify(service)).toBeGreaterThan(0);
      expect(readNet('net.rail', 'x', { ...rail, service })).toBeUndefined();
    }
    // A timetable that would not go on is none, never a loop.
    for (const o of [{ speed: 0, accel: 1, stop: 5, every: 60 }, { speed: 4, accel: 0, stop: 5, every: 60 }, { speed: Number.NaN, accel: 1, stop: 5, every: 60 }, { speed: 4, accel: 1, stop: -1, every: 60 }]) expect(timetable([0, 50], o)).toBeUndefined();
    expect(timetable([0, Number.NaN], { speed: 4, accel: 1, stop: 5, every: 60 })).toBeUndefined();
    expect(SERVICE_LIMITS.cars[1]).toBeLessThanOrEqual(8);
    expect(MAX_RUN_CARS).toBeLessThanOrEqual(64);
    for (const name of LUA_API.world) expect(name).not.toMatch(/run|train|couple|trail/i);
  });

  it('V-062 agganciare e sganciare si fa da accanto e da fermi, mai un mezzo ai cui comandi c’è un altro; uno specchio non lo fa da sé', async () => {
    let ride!: NonNullable<ReturnType<typeof rideOf>>;
    const { k, server, anna, bruno, all, put, loaded, forms } = await trainGame((k) => (ride = rideOf(k, 34, 30)!).places);
    const at = (d: number) => ride.points[d];
    await put('anna', at(12).x + 0.5, at(12).y + 2.5);
    await put('bruno', at(12).x - 0.5, at(12).y + 2.5);
    await loaded(at(12).x, at(12).y);
    const cars = [12, 8].map((d, n) => {
      const id = k.spawnModuleEntity(k.modules.get(n ? CARROZZA : MOTRICE)!, at(d).x, at(d).y);
      k.ecs.get(id, 'vehicle').heading = at(d).heading;
      k.ecs.get(id, 'form').yaw = at(d).heading;
      return id;
    });
    await run(server, all, 12);
    await forms();
    const act = (c: typeof anna, entity: unknown, action: string) => ask(server, all, c.session.act({ t: 'action', entity: entity as number, action }));
    const beside = async (id: string, car: number, side: number) => {
      const p = k.vehiclePose(car)!;
      await put(id, p.x + Math.cos(p.heading) * side, p.y - Math.sin(p.heading) * side);
    };
    // From afar, on what is not there, on what is not a vehicle: an answer, and nothing coupled.
    await put('bruno', at(12).x + 20, at(12).y + 14);
    expect(await act(bruno, cars[0], 'couple')).toMatchObject({ ok: false });
    for (const bad of [-1, 1e9, Number.NaN, '1', null, {}]) await act(bruno, bad, 'couple');
    expect(k.carrierOf(cars[1])).toBeUndefined();
    // Anna at the controls of the first car: Bruno, beside the carriage, does not take it from her hands by coupling it after the carriage. He may
    // only put the carriage behind hers.
    await beside('anna', cars[0], 1.3);
    await ask(server, all, anna.k.perform(carIn(k, anna, cars[0]), 'board') as Promise<void>);
    await ask(server, all, anna.k.perform(carIn(k, anna, cars[0]), 'helm') as Promise<void>);
    expect(k.ecs.get(cars[0], 'vehicle').helm).toBe('anna');
    await beside('bruno', cars[1], 1.3);
    await act(bruno, cars[1], 'couple');
    await run(server, all, 6);
    expect(k.ecs.get(cars[0], 'vehicle').helm).toBe('anna');
    expect(k.carrierOf(cars[0])).toBeUndefined();
    expect(k.carrierOf(cars[1])).toMatchObject({ by: cars[0], trail: TRAIL });
    // While it goes nobody lets a car go; a mirror never does it by itself.
    k.ecs.get(cars[0], 'vehicle').speed = 1;
    k.ecs.get(cars[1], 'vehicle').speed = 1;
    expect(k.as('bruno', () => k.uncouple(cars[1]))).toBe(false);
    expect(bruno.k.uncouple(carIn(k, bruno, cars[1]))).toBe(false);
    expect(bruno.k.coupleNear(carIn(k, bruno, cars[1]))).toBe(false);
    expect(k.carrierOf(cars[1])).toBeDefined();
    expect(k.faults.list()).toEqual([]);
  }, 900_000);

  it('V-062 una corsa non si guida, non si frena, non si sgancia, non si rompe e non si prende, qualunque cosa un client mandi o un codice chieda', async () => {
    let way!: NonNullable<ReturnType<typeof lineWay>>, key = '';
    const { k, server, anna, all, put, loaded, forms } = await trainGame((k) => {
      const nets = netsOf(k), s = stretchOf(nets, 'net.rail', 0, 0, 0, spansServed(SERVICE, { speed: 4, accel: 2 }, 18), 42)!;
      way = lineWay(nets, s, LONG, 6)!;
      key = stretchKey(s);
      const p = way.path.pose(way.stops[0]);
      const c = [Math.floor(p.x / 18), Math.floor(p.y / 18)];
      const places: Array<[number, number]> = [];
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 3; x++) places.push([c[0] + x, c[1] + y]);
      return places;
    }, SERVICE);
    const stop = way.path.pose(way.stops[0]);
    await put('anna', stop.x + Math.cos(stop.heading) * 1.6, stop.y - Math.sin(stop.heading) * 1.6);
    await loaded(stop.x, stop.y);
    k.pumpLines(true);
    const inside = k as unknown as { time: number; runs: Map<string, { plan: { tt: Timetable } }>; askVehicle(id: number, o: Record<string, unknown>): boolean; damageVehicle(id: number, n: number, whole?: boolean): unknown; carryAsked(...a: unknown[]): boolean };
    inside.time += nextAt(inside.runs.get(key)!.plan.tt, 0, inside.time)!.wait + 1;
    await run(server, all, 20);
    await forms();
    const line = () => k.runsSeen().find((r) => r.key === key)!;
    const cars = line().cars as number[];
    expect(cars.every((c) => c !== undefined)).toBe(true);
    await ask(server, all, anna.k.perform(carIn(k, anna, cars[1]), 'board') as Promise<void>);
    expect(k.as('anna', () => k.aboard())).toBe(cars[1]);
    const wire = (id: number) => (anna as unknown as { server: Map<number, number> }).server.get(carIn(k, anna, id))!;
    for (const id of cars) for (const action of ['helm', 'anchor', 'weigh', 'couple', 'uncouple', 'modello:close', 'modello:open', 'prendi']) await ask(server, all, anna.session.act({ t: 'action', entity: wire(id), action }));
    anna.session.keys(['right', 'up'] as never);
    await run(server, all, 30);
    // A module neither: an order, a carry, a blow of its whole hull; the component is a copy, `set` refuses it.
    for (const id of cars) {
      expect(inside.askVehicle(id, { thrust: -1, anchored: false, helm: k.wandererAt('anna')!.entity })).toBe(false);
      expect(inside.carryAsked(id, cars[0], undefined, undefined, undefined, undefined, undefined, true)).toBe(false);
      expect(inside.carryAsked(id, k.wandererAt('anna')!.entity, 0, 1)).toBe(false);
      expect(inside.damageVehicle(id, 100)).toBeUndefined();
      expect(inside.damageVehicle(id, 100, true)).toBeUndefined();
      expect(k.ecs.get(id, 'vehicle')).toMatchObject({ hull: 100, run: line().now.open ? 'open' : 'shut' });
      expect(k.ecs.get(id, 'vehicle').helm).toBeUndefined();
      expect(k.carrierOf(id)).toBeUndefined();
    }
    expect(Math.abs(line().late)).toBeLessThan(0.05);
    expect(line().cars).toEqual(cars);
    // Destroyed by a module it comes back where it is due: it is the hour's, not a thing. And it is in no save.
    k.ecs.destroy(cars[2]);
    await run(server, all, 150);
    expect(line().cars[2]).toBeDefined();
    expect(line().cars[2]).not.toBe(cars[2]);
    k.saveState();
    expect(JSON.parse(k.repo.working['world/state.json']).vehicles).toBeUndefined();
    expect(k.faults.list()).toEqual([]);
  }, 900_000);
});
