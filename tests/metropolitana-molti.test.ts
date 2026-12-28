// T851 (ADR-0464): the underground railway in a multiplayer game. The server moves the trains; every mirror keeps each car on the rails of the gallery it is
// in, whatever track of the ground runs over it. Anna and Bruno wait on the platform, get on from their clients and ride through the arcs, each where they
// stood on the floor of the car, on both screens; Anna gets off at the next stop, on the platform; who stands in the street sees none of it.
import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { LEVEL } from '../src/kernel/relief';
import type { TrackIndex } from '../src/kernel/track';
import { nextAt, TRAIN_WORDS } from '../src/kernel/trains';
import { onDeck } from '../src/kernel/vehicle';
import { SessionServer } from '../src/session/server';
import { ask, DT, thin } from './fleet';
import { dugAt, metroFiles, metroWays, placesAlong, RUN_KEY, S, type Inside } from './metropolitana-criteri';
import { planAll } from './reti-luoghi-criteri';
import { NoComplexes } from './reti-sottosuolo-criteri';
import { run } from './tram-criteri';
import { carIn, SERVICE, trainCheck } from './treno-criteri';

describe('la metropolitana in molti (T851)', () => {
  it('la stessa corsa su due client: si sale dalla banchina, si va per gli archi della galleria, si scende alla fermata dopo; dalla strada non si vede e non si sale', async () => {
    const base = metroFiles(42, SERVICE);
    const cfg = JSON.parse(base['universe.json']);
    const files = { ...base, 'universe.json': JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3 } }, null, 2) };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks(), forms: new NoComplexes() });
    const { way } = metroWays(k, 1).find((w) => w.key === RUN_KEY)!;
    const places = placesAlong(way, 0, way.stops[1] + 24);
    await planAll(k, places);
    k.carpet()!.active = false;
    const server = new SessionServer(k);
    const anna = await thin(server, 'anna', 'Anna'), bruno = await thin(server, 'bruno', 'Bruno');
    const all = [anna, bruno];
    const stop = way.path.pose(way.stops[0]), nx = Math.cos(stop.heading), ny = -Math.sin(stop.heading);
    const put = async (id: string, side: number, up = false) => {
      k.as(id, () => {
        const p = k.wandererPos();
        Object.assign(k.carpet()!, { ox: stop.x + nx * side - p.x, oy: stop.y + ny * side - p.y });
        if (up) delete p.z;
        else p.z = k.floorAt(stop.x + nx * side, stop.y + ny * side, (stop.level + 1) * LEVEL);
      });
      k.tick(DT);
      k.bus.emit('wanderer:pushed', { id });
      await run(server, all, 6);
      // As if they had come down the stair with their own feet: a client walks its own wanderer, and knows on what floor.
      const c = all[id === 'anna' ? 0 : 1].k, p = c.wandererPos(), at = c.wandererCarpet();
      if (up) delete p.z;
      else p.z = c.floorAt(at.x, at.y, (stop.level + 1) * LEVEL);
      await run(server, all, 6);
    };
    await put('anna', 1.6);
    await put('bruno', -1.6);
    for (let i = 0; i < 40 && places.some(([cx, cy]) => Math.hypot(cx * S + 9 - stop.x, cy * S + 9 - stop.y) < 30 && k.chunks.get(`${cx},${cy}`)?.stage !== 'planned'); i++) await run(server, all, 10);
    k.pumpLines(true);
    const inside = k as unknown as Inside;
    inside.time += nextAt(inside.runs.get(RUN_KEY)!.plan.tt, 0, inside.time + 10)!.wait;
    await run(server, all, 12);
    for (const kk of [k, anna.k, bruno.k])
      for (const id of kk.ecs.query('vehicle', 'form')) {
        const f = kk.ecs.get(id, 'form');
        await kk.forms.wait(f.model, f.seed, f.tint);
      }
    await run(server, all, 6);
    const line = () => k.runsSeen().find((r) => r.key === RUN_KEY)!;
    let cars = line().cars as number[];
    expect(cars.every((c) => c !== undefined)).toBe(true);
    for (let n = 0; n < 900 && !line().now.open; n++) await run(server, all, 1);
    await run(server, all, 20);

    // From the street over it, the middle of the car right under the feet: nothing to get on, on the server and in the mirror.
    await put('bruno', 0.4, true);
    const under = carIn(k, bruno, cars[1]);
    expect(bruno.k.canBoard(under)).toBe(false);
    expect(bruno.k.outOfSight(under, bruno.k.groundAt(stop.x, stop.y))).toBe(true);
    await ask(server, all, bruno.session.act({ t: 'action', entity: cars[1], action: 'board' }));
    await run(server, all, 6);
    expect(k.as('bruno', () => k.aboard())).toBeUndefined();
    expect(bruno.k.aboard()).toBeUndefined();
    await put('bruno', -1.6);

    const mine = (c: typeof anna, n = 1) => carIn(k, c, cars[n]);
    for (const c of all) {
      expect(c.k.ecs.get(mine(c), 'vehicle')).toMatchObject({ run: 'open', layer: 'deep' });
      expect(c.k.restsAt(mine(c))).toBeCloseTo(k.restsAt(cars[1]), 6);
      expect(c.k.actionsFor(mine(c)).find((o) => o.id === 'board')).toMatchObject({ enabled: true });
      await ask(server, all, c.k.perform(mine(c), 'board') as Promise<void>);
      await run(server, all, 6);
      expect(c.k.aboard()).toBe(mine(c));
      expect(c.k.actionsFor(mine(c)).find((o) => o.id === 'helm')).toMatchObject({ enabled: false, reason: TRAIN_WORDS.helm });
    }
    const index = () => (k as unknown as { rails(): TrackIndex }).rails();
    let off = 0, far = 0, drift = 0, sunk = 0, arcs = 0;
    const from = all.map((c) => c.session.corrections);
    const spots = all.map((c) => onDeck(c.k.vehiclePose(mine(c))!, c.k.wandererCarpet().x, c.k.wandererCarpet().y));
    const each = () => {
      if (line().cars.some((c) => c === undefined)) return;
      cars = line().cars as number[];
      if (cars.some((id) => k.railAt(id)?.arc)) arcs++;
      all.forEach((c, n) => {
        const ids = cars.map((id) => carIn(k, c, id));
        const here = trainCheck(c.k, index(), ids, undefined, 'deep');
        off = Math.max(off, here.off, here.askew);
        const a = k.vehiclePose(cars[1])!, b = c.k.vehiclePose(ids[1])!;
        far = Math.max(far, Math.hypot(a.x - b.x, a.y - b.y));
        const me = onDeck(b, c.k.wandererCarpet().x, c.k.wandererCarpet().y);
        drift = Math.max(drift, Math.hypot(me[0] - spots[n][0], me[1] - spots[n][1]));
        // The feet on the floor of the car in the gallery, never on the ground over the vault.
        sunk = Math.max(sunk, Math.abs(c.k.wandererPos().z! - c.k.restsAt(ids[1]) - 0.2));
      });
    };
    for (let n = 0; n < 200 && !(line().now.standing && line().now.stop === 1 && line().now.open); n++) await run(server, all, 30, each);
    expect(line().now).toMatchObject({ standing: true, stop: 1 });
    expect(arcs).toBeGreaterThan(100);
    expect(off).toBeLessThan(0.02);
    expect(far).toBeLessThan(0.7);
    expect(drift).toBeLessThan(0.05);
    expect(sunk).toBeLessThan(0.3);
    expect(all.map((c) => c.session.corrections)).toEqual(from);
    // Off at the other stop, from her client, on its platform; he goes on.
    await ask(server, all, anna.k.perform(mine(anna), 'over') as Promise<void>);
    await run(server, all, 12);
    expect(k.as('anna', () => k.aboard())).toBeUndefined();
    const at = k.wandererAt('anna')!;
    expect(dugAt(k, at.x, at.y)?.kind).toBe('platform');
    expect(anna.k.wandererPos().z).toBeCloseTo(dugAt(k, at.x, at.y)!.level * LEVEL, 6);
    expect(k.as('bruno', () => k.aboard())).toBe(cars[1]);
    expect(bruno.k.aboard()).toBe(mine(bruno));
    expect(k.faults.list()).toEqual([]);
  }, 1_800_000);
});
