// T738 (ADR-0411), C16 of the chain of the scales: the service of a line. A kind of net says which train runs on it and how often
// (`net.service`); where a run is is a function of the hour of the world. First as data: the timetable, the hour, the stretches of a line on
// the graph of a real world (no two trains ever on the same track). Then in the world: at a stop the train of three cars comes at its hour and
// opens its gates, the wanderer gets on, rides through the wide curve and gets off at the next stop; nobody drives it, holds it or breaks it;
// what stands on its track holds it, and it makes the time up; who opens the world again finds it where it is at that hour.
import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { WARD_SPACING } from '../src/kernel/distributions';
import { legAt, legTime, lateness, lineService, lineWay, nextAt, RUN_PATIENCE, runAt, SERVICE_LIMITS, spansServed, stretchKey, stretchOf, timetable, TRAIN_WORDS, turnedBack, type Stretch } from '../src/kernel/trains';
import { netErrors, readNet } from '../src/kernel/worldnet';
import { VEHICLE_WORDS } from '../src/kernel/vehicle';
import type { WorldNets } from '../src/kernel/worldnet';
import { REFERENCE } from './reti-mondo-criteri';
import { netsOf, planAll } from './reti-luoghi-criteri';
import { CARROZZA, LONG, MOTRICE, SERVICE, settler, stander, TRAIL, trainCheck, trainFiles } from './treno-criteri';

const RAIL = REFERENCE.find((r) => r.id === 'net.rail')!.net;

describe('il servizio di una linea, come dato (T738)', () => {
  it('`net.service` dice il mezzo, quante carrozze e ogni quanto: solo per binari a terra fra le contrade; il resto si rifiuta', () => {
    expect(netErrors({ ...RAIL, service: SERVICE })).toEqual([]);
    expect(lineService(readNet('net.rail', 'la ferrovia', { ...RAIL, service: SERVICE })!)).toEqual({ net: 'net.rail', vehicle: MOTRICE, coach: CARROZZA, cars: 3, every: 160, stop: 10 });
    // What it does not say is the kernel's: three cars, twelve seconds at a stop, a vehicle on rails of the library.
    expect(lineService(readNet('net.rail', 'la ferrovia', { ...RAIL, service: { every: 300 } })!)).toEqual({ net: 'net.rail', cars: 3, every: 300, stop: 12 });
    expect(lineService(readNet('net.rail', 'la ferrovia', { ...RAIL, service: { every: 300, stop: 0 } })!)!.stop).toBe(SERVICE_LIMITS.stand);
    expect(lineService(readNet('net.rail', 'la ferrovia', RAIL)!)).toBeUndefined();
    for (const service of [{}, { every: 5 }, { every: 240, cars: 0 }, { every: 240, cars: 9 }, { every: 240, cars: 2.5 }, { every: 240, coach: '' }, { every: 240, vehicle: 7 }, 'spesso']) expect(netErrors({ ...RAIL, service }).join(), JSON.stringify(service)).toMatch(/net\.service: \{ vehicle/);
    const road = REFERENCE.find((r) => r.id === 'net.road')!.net;
    expect(netErrors({ ...road, service: SERVICE }).join()).toMatch(/un servizio corre su binari a terra/);
    expect(netErrors({ ...RAIL, level: 'deep', offset: -14, service: SERVICE }).join()).toMatch(/un servizio corre su binari a terra/);
    expect(netErrors({ ...RAIL, route: 'grid', service: SERVICE }).join()).toMatch(/un servizio corre su binari a terra/);
  });

  it('una tratta va da ferma a ferma: accelera, corre, frena; la posizione è continua e la velocità mai oltre quella del mezzo', () => {
    for (const len of [3, 8, 60, 140]) {
      const total = legTime(len, 4, 2);
      let last = 0, top = 0;
      for (let t = 0; t <= total + 0.5; t += 1 / 60) {
        const at = legAt(len, 4, 2, t);
        expect(at.s).toBeGreaterThanOrEqual(last - 1e-9);
        expect(at.s - last).toBeLessThanOrEqual(4 / 60 + 1e-6);
        (last = at.s), (top = Math.max(top, at.speed));
      }
      expect(last).toBeCloseTo(len, 9);
      expect(top).toBeLessThanOrEqual(4 + 1e-9);
      expect(legAt(len, 4, 2, total).speed).toBe(0);
    }
  });

  it('la corsa è una funzione dell’ora: ferma a ogni fermata, torna indietro ai capolinea, una ogni `every` secondi; uguale a ogni giro', () => {
    const tt = timetable([10, 70, 180], { speed: 4, accel: 2, stop: 10, every: 240, phase: 17 })!;
    // The round is shorter than what is asked: the rest at the two ends.
    expect(tt.cycle).toBeCloseTo(240, 9);
    expect(timetable([10, 70, 180], { speed: 4, accel: 2, stop: 10, every: 30 })!.cycle).toBeCloseTo(2 * (legTime(60, 4, 2) + legTime(110, 4, 2)) + 40, 9);
    let last = runAt(tt, 0).s;
    const stood = new Set<string>();
    for (let t = 1 / 60; t < 240; t += 1 / 60) {
      const now = runAt(tt, t);
      expect(Math.abs(now.s - last)).toBeLessThanOrEqual(4 / 60 + 1e-6);
      last = now.s;
      if (now.standing) stood.add(`${now.stop}:${now.way}`);
      // The doors are open only while it stands, and shut before it leaves.
      if (now.open) expect(now.standing && now.speed === 0 && now.left > 1).toBe(true);
      if (now.standing) expect(tt.stops[now.stop]).toBeCloseTo(now.s, 9);
    }
    expect([...stood].sort()).toEqual(['0:1', '1:-1', '1:1', '2:-1']);
    for (const t of [0, 33.3, 190, 1e6 + 0.25]) expect(runAt(tt, t + 240 * 7).s).toBeCloseTo(runAt(tt, t).s, 5);
    // When it is next at a stop, seen from any hour.
    for (const t of [0, 50, 111, 239])
      for (const stop of [0, 1, 2]) {
        const next = nextAt(tt, stop, t)!;
        expect(runAt(tt, t + next.wait + 0.01)).toMatchObject({ standing: true, stop });
        if (next.wait > 0.02) expect(runAt(tt, t + next.wait - 0.02).standing).toBe(false);
      }
    // Held up on its way and gone back: the same place, the other way.
    for (let t = 0; t < 240; t += 7) {
      const a = runAt(tt, t), b = runAt(tt, turnedBack(tt, t));
      expect(b.s).toBeCloseTo(a.s, 6);
      if (!a.standing) expect(b.way).toBe(-a.way);
    }
    expect(lateness(tt, 100, 90)).toBeCloseTo(10, 9);
    expect(lateness(tt, 100, 105)).toBeCloseTo(-5, 9);
    expect(lateness(tt, 100 + 240 * 3, 90)).toBeCloseTo(10, 9);
    expect(timetable([10], { speed: 4, accel: 2, stop: 10, every: 60 })).toBeUndefined();
    expect(timetable([10, 5], { speed: 4, accel: 2, stop: 10, every: 60 })).toBeUndefined();
  });

  it('sul grafo di un mondo vero due treni non stanno mai sullo stesso binario: ogni confine è di una tratta servita sola, le fermate accanto ai nodi', async () => {
    const k = await Kernel.boot({ files: trainFiles(42), store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    const nets: WorldNets = netsOf(k);
    const long = LONG;
    const stretches = new Map<string, Stretch>();
    for (const d of [0, 1] as const)
      for (let row = -2; row <= 2; row++)
        for (let o = -3; o <= 3; o++) {
          const s = stretchOf(nets, 'net.rail', d, row, o, 3, 42);
          if (!s) continue;
          expect(o >= s.from && o <= s.to && s.to - s.from < 3).toBe(true);
          stretches.set(stretchKey(s), s);
          // Whichever of its spans is asked, the same stretch.
          for (let q = s.from; q <= s.to; q++) expect(stretchOf(nets, 'net.rail', d, row, q, 3, 42)).toEqual(s);
        }
    expect(stretches.size).toBeGreaterThan(5);
    const owner = new Map<string, string>();
    let ways = 0, curved = 0;
    for (const [key, s] of stretches) {
      const way = lineWay(nets, s, long, 6);
      if (!way) continue;
      ways++;
      if (way.path.steps.some((e) => e.p.arc)) curved++;
      // The bow is continuous along the whole way: never an elbow, never a piece run back.
      let last = way.path.pose(0);
      for (let u = 0.25; u <= way.path.len; u += 0.25) {
        const p = way.path.pose(u);
        expect(Math.hypot(p.x - last.x, p.y - last.y)).toBeLessThan(0.26);
        expect(Math.cos(p.heading - last.heading)).toBeGreaterThan(Math.cos(0.25 / 6 + 0.01));
        last = p;
      }
      // Where its cars may be, from its first stop to its last, is of no other stretch, but the tiles where two lines cross at a node.
      for (let u = way.stops[0] - long / 2; u <= way.stops[way.stops.length - 1] + long / 2; u += 1) {
        const p = way.path.pose(u);
        const node = nets.node(Math.round(p.x / 18), Math.round(p.y / 18));
        if (node && Math.hypot(p.x - node.x * 18, p.y - node.y * 18) < 7) continue;
        const tile = `${Math.floor(p.x + 0.01)},${Math.floor(p.y + 0.01)}`;
        expect(owner.get(tile) ?? key, `${tile}`).toBe(key);
        owner.set(tile, key);
      }
      // A train at a stop stands beside the node of a ward, off its crossing and off its arcs.
      way.stops.forEach((u, n) => {
        const [x, y] = way.nodes[n];
        for (const o of [-long / 2, 0, long / 2]) {
          const p = way.path.pose(u + o), far = Math.hypot(p.x - x * 18, p.y - y * 18);
          expect(far).toBeGreaterThan(6);
          expect(far).toBeLessThan(WARD_SPACING * 18);
        }
        if (n) expect(u - way.stops[n - 1]).toBeGreaterThanOrEqual(SERVICE_LIMITS.leg - 1e-9);
      });
    }
    expect(ways).toBeGreaterThan(5);
    expect(curved).toBeGreaterThan(2);
  }, 900_000);
});

/** What the tests reach of the kernel beside its public part. */
type Inside = { time: number; runs: Map<string, { cars: Array<number | undefined>; clock: number }>; setAnchor(id: number, on: boolean): boolean; askVehicle(id: number, o: Record<string, unknown>): boolean; damageVehicle(id: number, n: number, whole?: boolean): number | undefined };

/** A world whose railway has a service, the places along the first curve of the line of the start planned, the wanderer beside its first stop. */
async function lineWorld() {
  const k = await Kernel.boot({ files: trainFiles(42, SERVICE), store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
  const inside = k as unknown as Inside;
  const nets = netsOf(k);
  const s = stretchOf(nets, 'net.rail', 0, 0, 0, spansServed(SERVICE, { speed: 4, accel: 2 }, 18), 42)!;
  const way = lineWay(nets, s, LONG, 6)!;
  const places = new Set<string>();
  for (let u = 0; u <= Math.min(way.path.len, way.stops[1] + 24); u += 6) {
    const p = way.path.pose(u);
    for (const ox of [-14, 0, 14]) for (const oy of [-14, 0, 14]) places.add(`${Math.floor((p.x + ox) / 18)},${Math.floor((p.y + oy) / 18)}`);
  }
  await planAll(k, [...places].map((p) => p.split(',').map(Number) as [number, number]));
  k.carpet()!.active = false;
  const settle = settler(k), standAt = stander(k, settle);
  /** Beside a point of the way, `side` tiles off its middle. */
  const beside = (u: number, side: number) => {
    const p = way.path.pose(u);
    return standAt(p.x + Math.cos(p.heading) * side, p.y - Math.sin(p.heading) * side);
  };
  await beside(way.stops[0], 2);
  for (let i = 0; i < 60 && [...places].some((p) => k.chunks.get(p)?.stage !== 'planned' && Math.hypot(...(p.split(',').map((n, a) => +n * 18 + 9 - (a ? way.path.pose(way.stops[0]).y : way.path.pose(way.stops[0]).x)) as [number, number])) < 30); i++) await settle(10);
  k.pumpLines(true);
  const key = stretchKey(s);
  const run = () => k.runsSeen().find((r) => r.key === key)!;
  /** The hour of the world `secs` before the run next stands at a stop: a leap of the clock, its cars come in where they are due then. */
  const before = async (secs: number, stop: number) => {
    const tt = (inside.runs.get(key) as unknown as { plan: { tt: Parameters<typeof runAt>[0] } }).plan.tt;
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
  return { k, inside, way, key, run, settle, standAt, beside, before, formsReady };
}

describe('una corsa di linea nel mondo (T738)', () => {
  it('arriva alla sua ora e apre i cancelletti; si sale a una fermata, si percorre la curva, si scende a un’altra; nessuno la guida, la frena o la rompe', async () => {
    const { k, inside, way, run, settle, before, formsReady } = await lineWorld();
    expect(k.faults.list()).toEqual([]);
    const tt = await before(12, 0);
    await formsReady();
    const said: string[] = [];
    k.bus.on('ui:message', (m: { text: string }) => said.push(m.text));
    // On its way in: its cars where the hour has them, one behind the other, its gates shut; one does not get on it yet.
    let cars = run().cars as number[];
    expect(cars.every((c) => c !== undefined)).toBe(true);
    expect(cars.map((c) => k.ecs.get(c, 'module').id)).toEqual([MOTRICE, CARROZZA, CARROZZA]);
    expect(Math.abs(k.ecs.get(cars[0], 'vehicle').speed)).toBeGreaterThan(0.5);
    const due = (n: number) => way.path.pose(runAt(tt, inside.time).s + [TRAIL, 0, -TRAIL][n]);
    const pose = (id: number) => k.ecs.get(id, 'pos') as { x: number; y: number };
    const offHour = () => Math.max(...cars.map((c, n) => Math.hypot(pose(c).x - due(n).x, pose(c).y - due(n).y)));
    expect(offHour()).toBeLessThan(1e-6);
    // It comes to stand where the wanderer waits, and opens.
    for (let n = 0; n < 1200 && !run().now.open; n++) await settle(1, () => expect(offHour()).toBeLessThan(1e-6));
    expect(run().now).toMatchObject({ standing: true, open: true, stop: 0, way: 1 });
    expect(k.ecs.get(cars[1], 'vehicle').run).toBe('open');
    expect(k.ecs.get(cars[1], 'form').done).toEqual(['open']);
    // Its gate is open: from the platform one walks onto it (rule 10: what looks walkable is), and its menu says «Sali».
    const mid = pose(cars[1]), side = k.wandererCarpet();
    const steps = Array.from({ length: 21 }, (_, n) => ({ x: side.x + ((mid.x - side.x) * n) / 20, y: side.y + ((mid.y - side.y) * n) / 20 }));
    expect(steps.every((q) => k.bodyFree(q.x, q.y, 0.25, k.floorAt(q.x, q.y)))).toBe(true);
    expect(k.actionsFor(cars[1]).find((o) => o.id === 'board')).toMatchObject({ enabled: true });
    await k.perform(cars[1], 'board');
    await settle(1);
    expect(k.aboard()).toBe(cars[1]);
    // Ridden, not driven: the menu says why; nor by a module, nor held, nor broken, nor coupled.
    const helm = k.actionsFor(cars[1]).find((o) => o.id === 'helm');
    expect(helm).toMatchObject({ label: VEHICLE_WORDS.rail.take, enabled: false, reason: TRAIN_WORDS.helm });
    expect(k.actionsFor(cars[1]).some((o) => ['weigh', 'anchor', 'couple', 'uncouple', 'modello:close'].includes(o.id))).toBe(false);
    for (const id of cars) {
      expect(k.takeHelm(id)).toBe(false);
      expect(k.setAnchor(id, true)).toBe(false);
      expect(inside.askVehicle(id, { thrust: 1, anchored: false })).toBe(false);
      expect(inside.damageVehicle(id, 100, true)).toBeUndefined();
      expect(k.carry(id, cars[0], { lx: 0, ly: 1 })).toBe(false);
      expect(k.doModelAction(id, 'close')).toBe(false);
    }
    expect(said).toContain(TRAIN_WORDS.helm);
    expect(k.atHelm()).toBeUndefined();
    // It leaves at its time, the gates shut (one does not walk off it), through the curve, whole; the wanderer where they stand on their carriage.
    const index = (k as unknown as { rails(): Parameters<typeof trainCheck>[1] }).rails.bind(k);
    let arcs = 0, off = 0, apart = 0, late = 0, tried = 0;
    const each = () => {
      expect(k.aboard()).toBe(cars[1]);
      const now = run().now;
      if (!now.standing) {
        expect(k.ecs.get(cars[1], 'vehicle').run).toBe('shut');
        if (Math.abs(now.speed) > 1 && !tried++) {
          const at = pose(cars[1]), h = k.ecs.get(cars[1], 'vehicle').heading as number;
          expect(k.bodyFree(at.x + Math.cos(h) * 0.55, at.y - Math.sin(h) * 0.55, 0.25, k.wandererPos().z)).toBe(false);
          expect(k.actionsFor(cars[1]).find((o) => o.id === 'over')).toMatchObject({ enabled: false, reason: TRAIN_WORDS.off });
          expect(k.leaveDeck(cars[1])).toBe(false);
        }
      }
      const c = trainCheck(k, index(), cars);
      (off = Math.max(off, c.off)), (apart = Math.max(apart, c.apart));
      if (cars.some((id) => k.railAt(id)?.arc)) arcs++;
      late = Math.max(late, offHour());
    };
    for (let n = 0; n < 6000 && !(run().now.standing && run().now.stop === 1 && run().now.open); n++) {
      await settle(1, each);
      cars = run().cars as number[];
    }
    expect(run().now).toMatchObject({ standing: true, open: true, stop: 1 });
    expect(tried).toBeGreaterThan(0);
    expect(arcs).toBeGreaterThan(200);
    expect(off).toBeLessThan(1e-6);
    expect(apart).toBeLessThan(1e-6);
    // Never late: at every step where the hour of the world has it.
    expect(late).toBeLessThan(1e-6);
    expect(said).toContain(TRAIN_WORDS.leaves);
    expect(said).toContain(TRAIN_WORDS.stop);
    // Off at the other stop, beside it; it goes on without them.
    await k.perform(cars[1], 'over');
    await settle(1);
    expect(k.aboard()).toBeUndefined();
    const me = k.wandererCarpet(), stop = way.path.pose(way.stops[1]);
    expect(Math.hypot(me.x - stop.x, me.y - stop.y)).toBeLessThan(6);
    expect(Math.hypot(stop.x - way.path.pose(way.stops[0]).x, stop.y - way.path.pose(way.stops[0]).y)).toBeGreaterThan(70);
    for (let n = 0; n < 1500 && run().now.standing; n++) await settle(1);
    await settle(120);
    expect(k.aboard()).toBeUndefined();
    expect(Math.hypot(k.wandererCarpet().x - me.x, k.wandererCarpet().y - me.y)).toBeLessThan(0.01);
    expect(k.faults.list()).toEqual([]);
    // The save has no car of it: who opens the world again finds it where it is at that hour.
    k.saveState();
    const saved = JSON.parse(k.repo.working['world/state.json']);
    expect(saved.vehicles).toBeUndefined();
    expect(saved.time).toBeCloseTo(inside.time, 0);
  }, 900_000);

  it('ciò che sta sul binario la ferma: aspetta, poi torna indietro; tolto l’ostacolo recupera il ritardo; chi non è nel mondo non si simula', async () => {
    const { k, inside, way, key, run, settle, beside, before, formsReady } = await lineWorld();
    await before(2, 0);
    await formsReady();
    for (let n = 0; n < 900 && !(run().now.standing && run().now.stop === 0); n++) await settle(1);
    // A motor car somebody left on the line, thirty tiles on: a train that stands is anybody's to drive, the run waits before it.
    const at = way.path.pose(way.stops[0] + 24);
    const left = k.spawnModuleEntity(k.modules.get(MOTRICE)!, at.x, at.y);
    k.ecs.get(left, 'vehicle').heading = at.heading;
    k.ecs.get(left, 'form').yaw = at.heading;
    await formsReady();
    await beside(way.stops[0] + 12, 3);
    const events: string[] = [];
    for (const e of ['run:held', 'run:back']) k.bus.on(e, () => events.push(e));
    // It slows as it draws near: never from its whole way to nothing in a step.
    let brusque = 0, was = 0;
    for (let n = 0; n < 4000 && !events.includes('run:held'); n++)
      await settle(1, () => {
        const id = run().cars[0];
        const v = id === undefined ? 0 : (k.ecs.get(id, 'vehicle').speed as number);
        if (was > 0) brusque = Math.max(brusque, was - v);
        was = v;
      });
    expect(brusque).toBeLessThan(0.7);
    expect(events).toEqual(['run:held']);
    const cars = run().cars as number[];
    const nose = k.ecs.get(cars[0], 'pos');
    expect(Math.hypot(nose.x - at.x, nose.y - at.y)).toBeGreaterThan(3.1);
    expect(Math.hypot(nose.x - at.x, nose.y - at.y)).toBeLessThan(3.6);
    expect(k.ecs.get(cars[0], 'vehicle').speed).toBe(0);
    expect(run().late).toBeGreaterThan(1.5);
    for (let n = 0; n < (RUN_PATIENCE + 2) * 60 && !events.includes('run:back'); n++) await settle(1);
    expect(events).toEqual(['run:held', 'run:back']);
    await settle(180);
    expect(run().now.way).toBe(-1);
    expect(k.ecs.get(cars[0], 'vehicle').speed).toBeLessThan(-1);
    // The one left there is driven away (here: taken away); the run makes up what it lost, a little faster than its timetable, never at once.
    k.ecs.destroy(left);
    const late = Math.abs(run().late);
    let jump = 0, last: { id: number; x: number; y: number } | undefined, seen = 0;
    expect(late).toBeGreaterThan(5);
    for (let n = 0; n < 900; n++) {
      await settle(1);
      const id = run().cars[1];
      const p = id === undefined ? undefined : k.ecs.get(id, 'pos');
      if (last && p && last.id === id) (jump = Math.max(jump, Math.hypot(p.x - last.x, p.y - last.y))), seen++;
      last = p && { id: id!, x: p.x, y: p.y };
    }
    expect(seen).toBeGreaterThan(300);
    expect(Math.abs(run().late)).toBeLessThan(late - 2);
    expect(jump).toBeLessThan((4 * 1.25) / 60);
    // Far from it nobody simulates it: its cars go with their places, and it comes back where it is due at that hour.
    const n0 = k.ecs.query('vehicle').length;
    expect(n0).toBeGreaterThanOrEqual(3);
    const p = way.path.pose(way.stops[0]);
    await stander(k, settle)(p.x, p.y + 900);
    for (let n = 0; n < 40 && k.ecs.query('vehicle').some((id) => Math.hypot(k.ecs.get(id, 'pos').x - p.x, k.ecs.get(id, 'pos').y - p.y) < 300); n++) await settle(30);
    expect(k.ecs.query('vehicle').filter((id) => Math.hypot(k.ecs.get(id, 'pos').x - p.x, k.ecs.get(id, 'pos').y - p.y) < 300)).toEqual([]);
    expect(inside.runs.get(key)?.cars.every((c) => c === undefined) ?? true).toBe(true);
  }, 900_000);

  it('un universo senza un mezzo su rotaia ha i binari vuoti; uno che non dice quale prende quello della libreria', async () => {
    const bare = trainFiles(42, { every: 240 });
    for (const id of [MOTRICE, CARROZZA, 'veicolo.tram']) delete bare[`modules/${id}/manifest.json`];
    const k = await Kernel.boot({ files: bare, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    expect((k as unknown as { servedLines(): unknown[] }).servedLines()).toEqual([]);
    const other = await Kernel.boot({ files: trainFiles(42, { every: 240 }), store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    const served = (other as unknown as { servedLines(): Array<{ lead: { manifest: { id: string } }; service: { cars: number } }> }).servedLines();
    expect(served).toHaveLength(1);
    expect([MOTRICE, CARROZZA, 'veicolo.tram']).toContain(served[0].lead.manifest.id);
    // A world without nets has no line at all.
    const none = await Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    none.pumpLines(true);
    expect(none.runsSeen()).toEqual([]);
  }, 300_000);
});
