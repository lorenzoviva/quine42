// T851 (ADR-0464): the underground railway runs. The same service as a line of the ground (T738, ADR-0411), on the rails of the galleries under it
// (T735, ADR-0404). First as data: which kind of net may say one, what the premises of the seed say, how a world born before takes it. Then in the world:
// from the platform onto the car and off at the next stop, through the arcs, at the level of the gallery and never up in the street; who stands in the
// street over it neither meets nor sees it; who stands on the rails is pushed along, never crushed; two lines that cross at a node; where the gallery is
// not dug no train goes through the earth; the boards say the next run; who opens the world again finds the train where it is at that hour; a world whose
// line says no service is what it was, and what a place signed does not change.
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { LEVEL } from '../src/kernel/relief';
import { NET_PREMISES_PATH, netPremisesOf, newServices, onePremisesErrors, seedAnswer, assembleNet } from '../src/kernel/netgenesis';
import { BORE_CLEAR, NO_WORK } from '../src/kernel/seatworks';
import { lineService, runAt, RUN_PATIENCE, TRAIN_WORDS } from '../src/kernel/trains';
import { netErrors, readNet } from '../src/kernel/worldnet';
import { upgradeFromSeed } from '../src/kernel/universes';
import { RAILCAR_ROOM } from '../src/mj/classes';
import { classFor, describe as describeRequest } from '../src/kernel/agents/sculptor';
import { CROSS_KEY, dugAt, METRO, METRO_NET, metroFiles, metroWorld, RUN_KEY, S, type Inside } from './metropolitana-criteri';
import { placeText } from './reti-luoghi-criteri';
import { NoComplexes } from './reti-sottosuolo-criteri';
import { CARROZZA, MOTRICE, SERVICE, TRAIL, trainCheck } from './treno-criteri';

describe('il servizio di una linea sotto il suolo, come dato (T851)', () => {
  it('lo dice un binario in una galleria, con le sue banchine; non un tubo, non una linea senza stazioni', () => {
    expect(netErrors({ ...METRO_NET, service: SERVICE })).toEqual([]);
    expect(lineService(readNet(METRO, 'la metropolitana', { ...METRO_NET, service: SERVICE })!)).toEqual({ net: METRO, vehicle: MOTRICE, coach: CARROZZA, cars: 3, every: 160, stop: 10 });
    // Right under the street too, where it is deep enough for a body.
    expect(netErrors({ ...METRO_NET, level: 'under', offset: -7, service: SERVICE })).toEqual([]);
    expect(netErrors({ ...METRO_NET, level: 'under', offset: -4, service: SERVICE }).join()).toMatch(/un servizio corre su binari .* a terra o in galleria/);
    const { station: _s, ...bare } = METRO_NET;
    expect(netErrors({ ...bare, service: SERVICE }).join()).toMatch(/dice le banchine/);
    expect(netErrors(bare)).toEqual([]);
    expect(netErrors({ rank: 7, level: 'above', route: 'line', section: 'tube', slope: 1, offset: 12, supports: { every: 6 }, service: SERVICE }).join()).toMatch(/un servizio corre su binari/);
    // The vault of a gallery is what a car of it is told of: its box as tall as that, and nothing over the heads.
    expect(RAILCAR_ROOM.low).toBe(BORE_CLEAR * LEVEL);
    const car = { id: 'obj-convoglio', nome: 'Convoglio', aspetto: 'un vagoncino basso', classe: 'railcar' };
    const said = describeRequest({ ...car, low: RAILCAR_ROOM.low }, classFor({ ...car, low: RAILCAR_ROOM.low }));
    expect(said).toContain('size="30 70 25"');
    expect(said).toContain('No roof, no post');
    expect(describeRequest(car, classFor(car))).not.toMatch(/gallery|30 70 25/);
  });

  it('le premesse del seme lo danno alla metropolitana di neapolis e alla sotterranea dello steampunk, e la risposta del Concilio lo porta', () => {
    const raw = JSON.parse(bundledFiles[NET_PREMISES_PATH]).netPremises;
    for (const setting of ['neapolis', 'steampunk']) {
      expect(onePremisesErrors(raw[setting], setting)).toEqual([]);
      const metro = netPremisesOf(bundledFiles, setting).seed.find((s) => s.net.level === 'deep')!;
      const type = readNet(metro.id, metro.name, metro.net)!;
      expect(lineService(type)).toMatchObject({ net: metro.id, cars: 3 });
      expect(lineService(type)!.ride!.length).toBeGreaterThan(20);
      expect(assembleNet(seedAnswer(metro))!.net).toEqual(metro.net);
    }
  });

  it('un universo già nato con la sua linea riceve il servizio con le premesse nuove, una volta sola, e nient’altro cambia', () => {
    const before = JSON.parse(bundledFiles[NET_PREMISES_PATH]);
    for (const p of Object.values<{ seed: Array<{ net: Record<string, unknown> }> }>(before.netPremises)) for (const s of p.seed) if (s.net.level === 'deep') delete s.net.service;
    const old = JSON.stringify(before, null, 2) + '\n';
    const line = (net: Record<string, unknown>, id = METRO) => ({ [`modules/${id}/manifest.json`]: JSON.stringify({ id, name: 'la linea verde', kind: 'data', origin: 'genesi', description: 'la linea verde', net }, null, 2) + '\n' });
    const mine = { rank: 6, route: 'line', section: 'subway', slope: 0.125, level: 'deep', station: 'station', radius: 6, every: 3, offset: -14 };
    const now = bundledFiles[NET_PREMISES_PATH];
    const got = newServices(line(mine), old, now, 'neapolis');
    const man = JSON.parse(got[`modules/${METRO}/manifest.json`]);
    const seed = netPremisesOf(bundledFiles, 'neapolis').seed.find((s) => s.id === METRO)!.net.service;
    expect(man).toEqual({ id: METRO, name: 'la linea verde', kind: 'data', origin: 'genesi', description: 'la linea verde', net: { ...mine, service: seed } });
    // Whatever the world calls it; not one that says its own, one with no platforms, a sewer, a world of another setting; nor again once it knows.
    expect(Object.keys(newServices(line(mine, 'net.sotterranea'), old, now, 'neapolis'))).toEqual(['modules/net.sotterranea/manifest.json']);
    expect(newServices(line({ ...mine, service: { every: 600 } }), old, now, 'neapolis')).toEqual({});
    const { station: _s, ...bare } = mine;
    expect(newServices(line(bare), old, now, 'neapolis')).toEqual({});
    expect(newServices(line({ rank: 5, level: 'under', route: 'grid', section: 'sewer', slope: 0.5, offset: -7 }), old, now, 'neapolis')).toEqual({});
    expect(newServices(line(mine), old, now, 'aurora')).toEqual({});
    expect(newServices(line(mine), now, now, 'neapolis')).toEqual({});
    expect(newServices(line(mine), undefined, now, undefined)).toEqual({});

    // As a universe is opened: the premises follow the seed, the line has its trains; opened again nothing changes, and one it took away stays away.
    const seedOld = { ...bundledFiles, [NET_PREMISES_PATH]: old };
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const born = upgradeFromSeed({ ...seedOld, ...line(mine), 'universe.json': JSON.stringify({ ...cfg, setting: 'neapolis' }, null, 2) }, seedOld).files;
    const up = upgradeFromSeed(born, bundledFiles);
    expect(up.updated).toContain(`modules/${METRO}/manifest.json`);
    expect(JSON.parse(up.files[`modules/${METRO}/manifest.json`]).net.service).toEqual(seed);
    expect(upgradeFromSeed(up.files, bundledFiles).changes).toEqual({});
    const without = { ...up.files, ...line(mine) };
    expect(upgradeFromSeed(without, bundledFiles).changes).toEqual({});
  });
});

describe('una corsa sotto il suolo nel mondo (T851)', () => {
  it('dalla banchina al pianale, per gli archi della galleria, giù alla fermata dopo; chi sta in strada non la incontra; chi sta sui binari è spinto avanti; due linee si incrociano', async () => {
    const { k, inside, way, run, settle, stand, before, formsReady } = await metroWorld();
    expect(k.faults.list()).toEqual([]);
    const tt = await before(12, 0);
    await formsReady();
    const rails = () => inside.rails();
    const said: string[] = [];
    k.bus.on('ui:message', (m: { text: string }) => said.push(m.text));

    // The platform is a level over the rails, and the floor of the car at its height.
    await stand(way.stops[0], 1.6);
    const rail = way.path.pose(way.stops[0]).level;
    const me = k.wandererCarpet();
    expect(dugAt(k, me.x, me.y)).toEqual({ level: rail + 1, kind: 'platform' });
    expect(k.wandererPos().z).toBeCloseTo((rail + 1) * LEVEL, 6);
    for (let n = 0; n < 1200 && !run().now.open; n++) await settle(1);
    let cars = run().cars as number[];
    expect(cars.map((c) => k.ecs.get(c, 'module').id)).toEqual([MOTRICE, CARROZZA, CARROZZA]);
    for (const id of cars) {
      expect(k.ecs.get(id, 'vehicle').layer).toBe('deep');
      expect(k.restsAt(id)).toBeCloseTo(rail * LEVEL, 6);
    }
    const mid = k.ecs.get(cars[1], 'pos') as { x: number; y: number };
    const steps = Array.from({ length: 21 }, (_, n) => ({ x: me.x + ((mid.x - me.x) * n) / 20, y: me.y + ((mid.y - me.y) * n) / 20 }));
    expect(steps.every((q) => k.bodyFree(q.x, q.y, 0.25, k.floorAt(q.x, q.y, (rail + 1) * LEVEL)))).toBe(true);
    expect(k.actionsFor(cars[1]).find((o) => o.id === 'board')).toMatchObject({ enabled: true });

    // Over it, in the street: the ground is the ground, the way free, nothing to get on, nothing seen; and nobody is carried.
    const up = await stand(way.stops[0], 0, true);
    const ground = k.groundAt(up.x, up.y);
    expect(k.wandererPos().z ?? ground).toBeCloseTo(ground, 6);
    expect(k.floorAt(up.x, up.y)).toBeCloseTo(ground, 6);
    expect(k.free(up.x, up.y, 0.25)).toBe(true);
    expect(k.bodyFree(up.x, up.y, 0.25, ground)).toBe(true);
    expect(k.canBoard(cars[1])).toBe(false);
    expect(k.boardDeck(cars[1])).toBe(false);
    expect(k.aboard()).toBeUndefined();
    expect(k.outOfSight(cars[1], ground)).toBe(true);
    expect(k.tileMenu(Math.floor(up.x), Math.floor(up.y)).entity).toBeUndefined();
    expect(k.hoverAt(k.wandererPos().x + 0.7, k.wandererPos().y)?.kind).toBe('tile');
    await settle(30);
    expect(k.wandererCarpet()).toMatchObject({ x: expect.closeTo(up.x, 6), y: expect.closeTo(up.y, 6) });

    // Nor does what goes along the street meet who waits under it: only who stands in the street is pushed aside.
    const cart = k.spawnModuleEntity(k.modules.get('vehicle.omnibus')!, up.x, up.y);
    await formsReady();
    const here = k.ecs.get(cart, 'pos') as { x: number; y: number }, pass = () => (k as unknown as { pushAside(m: unknown): void }).pushAside({ id: cart, from: { ...here, x: here.x - 1, heading: 0 }, to: { ...here, heading: 0 }, aboard: [], things: [] });
    for (const street of [false, true]) {
      const at = await stand(way.stops[0], 1.2, street);
      pass();
      expect(Math.hypot(k.wandererCarpet().x - at.x, k.wandererCarpet().y - at.y) > 0.1).toBe(street);
      expect(k.aboard()).toBeUndefined();
    }
    k.ecs.destroy(cart);
    await settle(1);

    // Aboard, through the two arcs, at the level of the gallery all the way: never left behind, never up on the ground over the vault.
    await stand(way.stops[0], 1.6);
    expect(k.outOfSight(cars[1], k.wandererPos().z!)).toBe(false);
    await k.perform(cars[1], 'board');
    await settle(1);
    expect(k.aboard()).toBe(cars[1]);
    let off = 0, apart = 0, late = 0, arcs = 0, high = 0, shallow = Infinity, crossed = 0, drift = 0;
    const on = k.carriedOn(k.wandererEntity)!;
    const dig = (id: number) => {
      const p = k.ecs.get(id, 'pos') as { x: number; y: number }, at = dugAt(k, p.x + 0.01, p.y + 0.01);
      return at && Math.abs(at.level * LEVEL - k.restsAt(id)) <= 0.51;
    };
    const each = () => {
      expect(k.aboard()).toBe(cars[1]);
      const c = trainCheck(k, rails(), cars, TRAIL, 'deep');
      (off = Math.max(off, c.off)), (apart = Math.max(apart, c.apart));
      cars.forEach((id, n) => {
        const due = way.path.pose(runAt(tt, inside.time).s + [TRAIL, 0, -TRAIL][n]), p = k.ecs.get(id, 'pos') as { x: number; y: number };
        late = Math.max(late, Math.hypot(p.x - due.x, p.y - due.y));
        expect(dig(id)).toBe(true);
        // Of its own line all the way: where two cross nobody turns onto the other, one changes on the platforms.
        expect(way.path.has(k.railAt(id)!.piece)).toBe(true);
      });
      if (cars.some((id) => k.railAt(id)?.arc)) arcs++;
      // Where they stood on its floor, on the outside of a curve too, where its side leans over the earth.
      const now = k.carriedOn(k.wandererEntity)!;
      drift = Math.max(drift, Math.hypot(now.lx - on.lx, now.ly - on.ly));
      const z = k.wandererPos().z!;
      high = Math.max(high, Math.abs(z - k.restsAt(cars[1]) - 0.2));
      shallow = Math.min(shallow, k.underground()?.depth ?? 0);
      // The other line that crosses this one at the node before the second stop: both have their trains here, never on one tile.
      const other = k.runsSeen().find((r) => r.key === CROSS_KEY)?.cars.filter((id): id is number => id !== undefined) ?? [];
      if (other.length) crossed++;
      for (const id of other) for (const mine of cars) {
        const a = k.ecs.get(id, 'pos'), b = k.ecs.get(mine, 'pos');
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(1.6);
      }
    };
    for (let n = 0; n < 6000 && !(run().now.standing && run().now.stop === 1 && run().now.open); n++) {
      await settle(1, each);
      cars = run().cars as number[];
    }
    expect(run().now).toMatchObject({ standing: true, open: true, stop: 1 });
    expect(off).toBeLessThan(1e-6);
    expect(apart).toBeLessThan(1e-6);
    expect(late).toBeLessThan(1e-6);
    expect(arcs).toBeGreaterThan(200);
    expect(high).toBeLessThan(0.06);
    expect(drift).toBeLessThan(1e-6);
    expect(shallow).toBeGreaterThan(1.5);
    expect(crossed).toBeGreaterThan(100);
    expect(said).toContain(TRAIN_WORDS.leaves);

    // Off at its side, on the platform; it goes on without them.
    await k.perform(cars[1], 'over');
    await settle(1);
    expect(k.aboard()).toBeUndefined();
    const there = k.wandererCarpet();
    expect(dugAt(k, there.x, there.y)?.kind).toBe('platform');
    expect(k.wandererPos().z).toBeCloseTo(dugAt(k, there.x, there.y)!.level * LEVEL, 6);
    for (let n = 0; n < 1500 && run().now.standing; n++) await settle(1);
    await settle(120);
    expect(Math.hypot(k.wandererCarpet().x - there.x, k.wandererCarpet().y - there.y)).toBeLessThan(0.01);

    // On the rails between two stops, the run on its way: pushed along before it as far as the station, never under it, never in the rock.
    await before(8, 0);
    await stand(way.stops[0] + 40, 0.2);
    let pushed = 0;
    k.bus.on('wanderer:pushed', () => pushed++);
    for (let n = 0; n < 3600 && !(run().now.standing && run().now.stop === 1); n++)
      await settle(1, () => {
        expect(k.aboard()).toBeUndefined();
        const c = k.wandererCarpet();
        expect(dugAt(k, c.x, c.y)).toBeDefined();
      });
    expect(pushed).toBeGreaterThan(50);
    expect(run().late).toBeCloseTo(0, 6);
    expect(k.faults.list()).toEqual([]);

    // The save has no car of it; who opens the world again finds it where it is at that hour, a function of the hour alone.
    k.saveState();
    const saved = JSON.parse(k.repo.working['world/state.json']);
    expect(saved.vehicles).toBeUndefined();
    const hour = saved.time as number;
    const files = { ...k.repo.working };
    const again = await metroWorld(files);
    const b = again.k as unknown as Inside;
    b.time = hour + 30;
    await again.settle(2);
    await again.formsReady();
    const due = way.path.pose(runAt(tt, b.time).s), seen = again.run();
    expect(seen.key).toBe(RUN_KEY);
    expect(seen.now.s).toBeCloseTo(runAt(tt, b.time).s, 6);
    const car = seen.cars[1];
    if (car !== undefined) expect(again.k.ecs.get(car, 'pos')).toMatchObject({ x: expect.closeTo(due.x, 6), y: expect.closeTo(due.y, 6) });
  }, 1_800_000);

  it('i tabelloni delle banchine dicono la prossima corsa della loro linea; dove la galleria non è scavata il treno si ferma e torna indietro, mai per la terra', async () => {
    const { k, way, run, settle, stand, before, formsReady } = await metroWorld();
    const boards = k.ecs.query('timetable').filter((id) => k.ecs.get(id, 'module').id === 'object.platform-board');
    expect(boards.length).toBeGreaterThan(3);
    for (const id of boards) {
      const p = k.ecs.get(id, 'pos') as { x: number; y: number; z: number };
      expect(dugAt(k, p.x, p.y)).toEqual({ level: p.z / LEVEL, kind: 'platform' });
      expect(k.stopBoard(id)).toMatch(/verso (est|ovest|sud|nord): (in arrivo|è ferma ora|fra (un minuto|\d+ minuti))/i);
      // The row beside the rails is free: one waits there, and walks past it.
      const [x, y] = [Math.floor(p.x), Math.floor(p.y)];
      const beside = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).filter(([dx, dy]) => dugAt(k, x + dx, y + dy)?.kind === 'platform' && k.free(x + dx + 0.5, y + dy + 0.5, 0.25, p.z));
      expect(beside.length).toBeGreaterThan(0);
    }
    // Read from the platform, as one does; not from the street over it.
    const near = boards.map((id) => ({ id, p: k.ecs.get(id, 'pos') })).sort((a, b) => Math.hypot(a.p.x - way.path.pose(way.stops[0]).x, a.p.y) - Math.hypot(b.p.x - way.path.pose(way.stops[0]).x, b.p.y))[0];
    await before(6, 0);
    await formsReady();
    expect(k.stopBoard(near.id)).toMatch(/verso est: in arrivo/i);
    await stand(way.stops[0], 1.6);
    expect(k.tileMenu(Math.floor(near.p.x), Math.floor(near.p.y)).entity).toBe(near.id);
    await stand(way.stops[0], 1.6, true);
    expect(k.tileMenu(Math.floor(near.p.x), Math.floor(near.p.y)).entity).not.toBe(near.id);

    // A cutting of the ground took the place of the gallery beyond the second arc (`placeUnder`): there the line has rails and no tunnel.
    const gap = way.stops[0] + 60, at = way.path.pose(gap);
    for (const side of [-0.5, 0.5]) {
      const x = Math.floor(at.x + Math.cos(at.heading) * side), y = Math.floor(at.y - Math.sin(at.heading) * side);
      const ch = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`)!;
      ch.under!.lower[(y - ch.cy * S) * S + (x - ch.cx * S)] = NO_WORK;
    }
    await before(4, 0);
    await stand(way.stops[0], 1.6);
    for (let n = 0; n < 1200 && !run().now.open; n++) await settle(1);
    await k.perform(run().cars[1]!, 'board');
    await settle(1);
    expect(k.aboard()).toBe(run().cars[1]);
    const heard: string[] = [];
    for (const e of ['run:held', 'run:back']) k.bus.on(e, () => heard.push(e));
    let far = -Infinity;
    for (let n = 0; n < 60 * (RUN_PATIENCE + 60) && !heard.includes('run:back'); n++)
      await settle(1, () => {
        far = Math.max(far, run().now.s + TRAIL);
        expect(k.aboard()).toBe(run().cars[1]);
      });
    expect(heard).toEqual(['run:held', 'run:back']);
    expect(far).toBeLessThan(gap);
    await settle(240);
    expect(run().now.way).toBe(-1);
    expect(k.aboard()).toBe(run().cars[1]);
    expect(k.faults.list()).toEqual([]);
  }, 1_800_000);

  it('una linea che non dice un servizio resta com’era: rotaie senza treni né tabelloni; e il servizio non cambia un luogo', async () => {
    const boot = (files: Record<string, string>) => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks(), forms: new NoComplexes() });
    const bare = metroFiles(42);
    const path = `modules/${METRO}/manifest.json`, man = JSON.parse(bare[path]);
    delete man.net.service;
    const [still, served] = [await boot({ ...bare, [path]: JSON.stringify(man, null, 2) + '\n' }), await boot(bare)];
    for (const k of [still, served]) for (const [cx, cy] of [[0, 0], [1, -1], [1, 0], [2, 1]] as const) await k.planAhead(cx, cy);
    still.pumpLines(true);
    expect(still.runsSeen()).toEqual([]);
    expect(still.ecs.query('timetable')).toEqual([]);
    expect(served.ecs.query('timetable').length).toBeGreaterThan(0);
    for (const [cx, cy] of [[0, 0], [1, -1], [1, 0], [2, 1]] as const) expect(placeText(served, cx, cy)).toBe(placeText(still, cx, cy));
  }, 900_000);
});
