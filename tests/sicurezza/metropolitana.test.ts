// V-086 (T851, ADR-0464): the trains under the ground. What is new on the wire is the level of the track a car is on (`vehicle.layer`), read by a client as a
// stranger's (rule 7); what a kind of net says of the trains of a gallery stays where one is dug, with its platforms, within the ceilings of every service
// (rule 2). Only the kernel puts a car down there, for a run of a line: a vehicle that says so by itself, or a module that asks, stays on its ground (rule 1).
// And the vault of a gallery is a floor both ways (rule 10): whatever a client in the street sends, it does nothing to the train under its feet.
import { describe, expect, it } from 'vitest';
import { MemoryChunks } from '../../src/kernel/chunks';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { Kernel } from '../../src/kernel/kernel';
import { NET_PREMISES_PATH, newServices } from '../../src/kernel/netgenesis';
import { memoryStore } from '../../src/kernel/repo';
import { LEVEL } from '../../src/kernel/relief';
import { lineService, nextAt } from '../../src/kernel/trains';
import { LUA_API } from '../../src/kernel/validator';
import { newVehicle, readVehicleView, saneVehicle, vehicleSpecOf } from '../../src/kernel/vehicle';
import { netErrors, readNet } from '../../src/kernel/worldnet';
import { bundledFiles } from '../../src/kernel/bundle';
import { SessionServer } from '../../src/session/server';
import { ask, DT, thin } from '../fleet';
import { METRO, METRO_NET, metroFiles, metroWays, placesAlong, RUN_KEY, S, type Inside } from '../metropolitana-criteri';
import { planAll } from '../reti-luoghi-criteri';
import { NoComplexes } from '../reti-sottosuolo-criteri';
import { run } from '../tram-criteri';
import { carIn, MOTRICE, SERVICE } from '../treno-criteri';

describe('V-086 · i treni sotto il suolo: il filo, i dati, ciò che si chiede da un altro piano', () => {
  it('V-086 lo strato del binario si legge senza fidarsi, solo di una corsa su rotaia; il servizio sta in una galleria con le sue banchine, entro i tetti', () => {
    const rail = vehicleSpecOf({ medium: 'rail' })!, cart = vehicleSpecOf({ medium: 'land' })!;
    for (const layer of [null, 'ground', 'above', 'x', '', 'deep ', '__proto__', 0, 1, Number.NaN, {}, [], ['deep'], true]) {
      expect(readVehicleView({ heading: 0, run: 'shut', layer })?.layer, String(layer)).toBeUndefined();
      expect(saneVehicle({ ...newVehicle(0), run: 'shut', layer } as never, rail).layer, String(layer)).toBeUndefined();
    }
    for (const layer of ['under', 'deep'] as const) {
      expect(readVehicleView({ heading: 0, run: 'shut', layer })?.layer).toBe(layer);
      expect(saneVehicle({ ...newVehicle(0), run: 'open', layer }, rail).layer).toBe(layer);
      // Not of what nobody runs on a line, nor of what has no rails.
      expect(saneVehicle({ ...newVehicle(0), layer }, rail).layer).toBeUndefined();
      expect(saneVehicle({ ...newVehicle(0), run: 'open', layer }, cart).layer).toBeUndefined();
    }
    for (const name of LUA_API.world) expect(name).not.toMatch(/(^|_)layer|gallery|metro/i);

    const { station: _platforms, ...bare } = METRO_NET;
    const refused: Array<Record<string, unknown>> = [
      { ...METRO_NET, offset: -9e9 }, { ...METRO_NET, offset: Number.NaN }, { ...METRO_NET, offset: '-14' }, { ...METRO_NET, level: 'under', offset: -3 }, { ...METRO_NET, level: 'above', offset: 8 },
      { ...METRO_NET, route: 'grid' }, { ...METRO_NET, section: 'sewer' }, { ...METRO_NET, station: 'subway' }, { ...METRO_NET, station: { length: 1e9 } }, bare,
    ];
    for (const net of refused) expect(netErrors({ ...net, service: SERVICE }).length, JSON.stringify(net)).toBeGreaterThan(0);
    for (const service of [{ every: 1 }, { every: 1e9 }, { every: Number.NaN }, { every: 240, cars: 1e6 }, { every: 240, cars: -1 }, { every: 240, vehicle: 'x'.repeat(500) }, { every: 240, ride: 'x'.repeat(5000) }, [], 'x', 7]) {
      expect(netErrors({ ...METRO_NET, service }).length, JSON.stringify(service)?.slice(0, 80)).toBeGreaterThan(0);
      expect(readNet(METRO, 'x', { ...METRO_NET, service })).toBeUndefined();
    }
    expect(lineService(readNet(METRO, 'x', { ...METRO_NET })!)).toBeUndefined();
  });

  it('V-086 il servizio che un universo riceve dal seme non scrive altro che le sue linee, qualunque file trovi', () => {
    const now = bundledFiles[NET_PREMISES_PATH], old = now.replaceAll('"service"', '"servizio"');
    const at = (id: string) => `modules/${id}/manifest.json`;
    const text = (net: unknown) => JSON.stringify({ id: METRO, name: 'x', kind: 'data', net });
    for (const junk of ['', '{', 'null', '[]', '7', '{"net":null}', '{"net":[]}', '{"net":"x"}', '{"net":{}}', text({ level: 'deep' }), text({ ...METRO_NET, every: 1e9 }), text({ ...METRO_NET, service: null }), text({ ...METRO_NET, section: {} })]) {
      const got = newServices({ [at(METRO)]: junk }, old, now, 'neapolis');
      for (const [path, content] of Object.entries(got)) {
        expect(path).toBe(at(METRO));
        expect(netErrors(JSON.parse(content).net), junk).toEqual([]);
      }
    }
    // Premises nobody can read bring nothing.
    for (const [was, is] of [[old, '{'], [old, 'null'], ['{', '{'], [old, '{"netPremises":{"neapolis":7}}']] as const) expect(newServices({ [at(METRO)]: text(METRO_NET) }, was, is, 'neapolis')).toEqual({});
    for (const setting of ['__proto__', 'constructor', '', 'x'.repeat(1e4)]) expect(newServices({ [at(METRO)]: text(METRO_NET) }, old, now, setting)).toEqual({});
  });

  it('V-086 dalla strada un client non fa niente al treno che gli passa sotto; un mezzo che si dice in galleria da sé resta dov’è', async () => {
    const base = metroFiles(42, SERVICE);
    const files = { ...base, 'universe.json': JSON.stringify({ ...JSON.parse(base['universe.json']), game: { mode: 'multiplayer', death: 3 } }, null, 2) };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks(), forms: new NoComplexes() });
    const { way } = metroWays(k, 1).find((w) => w.key === RUN_KEY)!;
    const stop = way.path.pose(way.stops[0]);
    const places = placesAlong(way, Math.max(0, way.stops[0] - 12), way.stops[0] + 12);
    await planAll(k, places);
    k.carpet()!.active = false;
    const server = new SessionServer(k);
    const anna = await thin(server, 'anna', 'Anna'), all = [anna];
    k.as('anna', () => {
      const p = k.wandererPos();
      Object.assign(k.carpet()!, { ox: stop.x - p.x, oy: stop.y - p.y });
      delete p.z;
    });
    k.tick(DT);
    k.bus.emit('wanderer:pushed', { id: 'anna' });
    await run(server, all, 12);
    for (let i = 0; i < 40 && places.some(([cx, cy]) => Math.hypot(cx * S + 9 - stop.x, cy * S + 9 - stop.y) < 30 && k.chunks.get(`${cx},${cy}`)?.stage !== 'planned'); i++) await run(server, all, 10);
    k.pumpLines(true);
    const inside = k as unknown as Inside & { askVehicle(id: number, o: Record<string, unknown>): boolean; damageVehicle(id: number, n: number, whole?: boolean): unknown };
    inside.time += nextAt(inside.runs.get(RUN_KEY)!.plan.tt, 0, inside.time + 4)!.wait;
    await run(server, all, 12);
    for (const kk of [k, anna.k])
      for (const id of kk.ecs.query('vehicle', 'form')) {
        const f = kk.ecs.get(id, 'form');
        await kk.forms.wait(f.model, f.seed, f.tint);
      }
    const line = () => k.runsSeen().find((r) => r.key === RUN_KEY)!;
    for (let n = 0; n < 900 && !line().now.open; n++) await run(server, all, 1);
    await run(server, all, 20);
    const cars = line().cars as number[];
    expect(cars.every((c) => c !== undefined)).toBe(true);
    const street = k.groundAt(stop.x, stop.y), rests = cars.map((c) => k.restsAt(c));
    expect(street - rests[1]!).toBeGreaterThan(2);

    // Everything the menu of a car has, and what it has not, asked right over it.
    for (const id of cars)
      for (const action of ['board', 'helm', 'over', 'couple', 'uncouple', 'anchor', 'ride', 'open', 'close', '_switch', 'x', '__proto__']) await ask(server, all, anna.session.act({ t: 'action', entity: id, action }));
    await run(server, all, 12);
    expect(k.as('anna', () => k.aboard())).toBeUndefined();
    expect(anna.k.aboard()).toBeUndefined();
    const at = k.wandererAt('anna')!;
    expect(Math.hypot(at.x - stop.x, at.y - stop.y)).toBeLessThan(0.5);
    expect(k.as('anna', () => k.wandererPos().z) ?? street).toBeCloseTo(street, 6);
    for (const id of cars) {
      expect(k.ecs.get(id, 'vehicle')).toMatchObject({ layer: 'deep', anchored: true });
      expect(k.ecs.get(id, 'vehicle').helm).toBeUndefined();
      expect(k.carrierOf(id)).toBeUndefined();
      expect(anna.k.canBoard(carIn(k, anna, id))).toBe(false);
      // Nor does a module: it neither drives, breaks nor moves it to another level.
      expect(inside.askVehicle(id, { thrust: 1, steer: 1, layer: 'ground', run: 'open' })).toBe(false);
    }

    // A car on rails that says by itself that it is down there, in the street over the gallery: a car in the street.
    const p = way.path.pose(way.stops[0] + 6), liar = k.spawnModuleEntity(k.modules.get(MOTRICE)!, p.x, p.y);
    k.ecs.get(liar, 'vehicle').layer = 'deep';
    await run(server, all, 12);
    expect(k.ecs.get(liar, 'vehicle').layer).toBeUndefined();
    expect(k.restsAt(liar)).toBeGreaterThan(rests[1]! + 4 * LEVEL);
    expect(k.faults.list()).toEqual([]);
  }, 900_000);
});
