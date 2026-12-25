// T767: who rides standing keeps their place on the deck, in a multiplayer game with a real delay between the server and the clients
// (`ritardo.ts`). The author's two tabs of T744 showed two jumps on the carriage, neither seen where what is said arrives at once:
//
// - (a) eight tiles from where they last walked. Who gets on from the menu walks no step on the deck: the last one the server read stays on the
//   platform, and the client, comparing it with where the server had them in the world, took the ride for a wanderer put elsewhere
//   (`ThinClient.carried`). Now the server says where on the deck it has them (`Me.on`), and the two are compared there.
// - (b) where the words of the server are late. After a silence of more than a second every car of the mirror leaps to where the server's is, one
//   after the other: the first moved came down where the next still was, and whoever stood there was from then on of the other car (six tiles and
//   more along the train). Now who stands on a deck is of that one, whatever comes over it, and another car of a mirror pushes nobody.
//   And at a switch met from its other side the mirror held each car until a word of the server said its branch: the first waited, the next came
//   over it. Now a car of a run takes the branch the switch is set to (its driver turned it before getting there).
//   A leap longer than the circle is wide (a tab that slept while the train went on) moves the carpet: moved on their circle, the wanderer was out of
//   it, in the corona.
//
// The run is of the railway of the tests (`treno-criteri.ts`), from a stop beside a node whose way has two such switches.
import { beforeAll, describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { lineWay, nextAt, runAt, spansServed, stretchKey, stretchOf, type Timetable } from '../src/kernel/trains';
import { offDeck, onDeck } from '../src/kernel/vehicle';
import { SessionServer } from '../src/session/server';
import type { ThinClient } from '../src/session/thin';
import { netsOf, planAll } from './reti-luoghi-criteri';
import { CAR, LONG, SERVICE, TRAIL, trainFiles } from './treno-criteri';
import { lateRun, lateThin, Wire } from './ritardo';

/** A tenth of a second each way and a little more now and then: a server at home. */
const DELAY = { up: 0.08, down: 0.08, jitter: 0.04 };
/** How long nothing is heard as a car gets to a switch (seconds), and on the open track: as when a place comes in, or the page draws nothing for a while. */
const SILENCE = 0.6;
const SILENCES = [1.5, 1.7, 1.9];

/** Two wanderers standing on a run of the railway, each from a late client: the first on the middle car, the other on the one that goes first. */
async function ride() {
  const base = trainFiles(42, SERVICE);
  const cfg = JSON.parse(base['universe.json']);
  const files = { ...base, 'universe.json': JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3 } }, null, 2) };
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
  const nets = netsOf(k), s = stretchOf(nets, 'net.rail', 0, -2, -1, spansServed(SERVICE, { speed: 4, accel: 2 }, 18), 42)!;
  const way = lineWay(nets, s, LONG, 6)!, key = stretchKey(s);
  const from = way.stops[way.stops.length - 1];
  const places = new Set<string>();
  for (let u = from - 90; u <= way.path.len; u += 6) {
    const p = way.path.pose(u);
    for (const ox of [-14, 0, 14]) for (const oy of [-14, 0, 14]) places.add(`${Math.floor((p.x + ox) / 18)},${Math.floor((p.y + oy) / 18)}`);
  }
  await planAll(k, [...places].map((p) => p.split(',').map(Number) as [number, number]));
  k.carpet()!.active = false;
  const server = new SessionServer(k), wire = new Wire();
  const anna = await lateThin(server, wire, 'anna', 'Anna', DELAY), bruno = await lateThin(server, wire, 'bruno', 'Bruno', DELAY);
  const all = [anna, bruno];
  const run = (frames: number, each?: () => void) => lateRun(server, wire, all, frames, each);
  /** Puts a wanderer somewhere in the world, as the world would: their client is told. */
  const put = async (id: string, x: number, y: number) => {
    k.as(id, () => {
      const c = k.wandererCarpet();
      Object.assign(k.carpet()!, { ox: k.carpet()!.ox + x - c.x, oy: k.carpet()!.oy + y - c.y });
    });
    k.bus.emit('wanderer:pushed', { id });
    await run(30);
  };
  const stop = way.path.pose(from);
  const nx = Math.cos(stop.heading), ny = -Math.sin(stop.heading);
  await put('anna', stop.x + nx * 2.6, stop.y + ny * 2.6);
  await put('bruno', stop.x - nx * 2.6, stop.y - ny * 2.6);
  for (let i = 0; i < 40; i++) await run(10);
  k.pumpLines(true);
  // The hour leaps to when the train stands there, a dozen seconds before it leaves: its cars come in where they are due then.
  const inside = k as unknown as { time: number; runs: Map<string, { plan: { tt: Timetable } }> };
  const { tt } = inside.runs.get(key)!.plan;
  let hour = inside.time + 10;
  hour += nextAt(tt, way.stops.length - 1, hour)!.wait + 1;
  while (runAt(tt, hour + 14).standing) hour++;
  inside.time = hour;
  await run(30);
  for (const kk of [k, anna.k, bruno.k])
    for (const id of kk.ecs.query('vehicle', 'form')) {
      const f = kk.ecs.get(id, 'form');
      await kk.forms.wait(f.model, f.seed, f.tint);
    }
  await run(12);
  const line = () => k.runsSeen().find((r) => r.key === key)!;
  // Its cars too: one whose form was still to come is tried again a moment later (the lines are read sooner than they were, T743).
  for (let n = 0; n < 900 && !(line().now.open && line().cars.every((c) => c !== undefined)); n++) await run(1);
  await run(20);
  const cars = line().cars as number[];
  // A step toward the train, on their own feet: the last one the server reads of them before the ride.
  // The last car is the first of the train on its way back.
  const seats = [cars[1], cars[2]];
  for (const [n, side] of [1, -1].entries()) {
    const p = k.vehiclePose(seats[n])!;
    await put(all[n].session.id, p.x + nx * 2.6 * side, p.y + ny * 2.6 * side);
  }
  const across = Math.abs(nx) > 0.5 ? (['left', 'right'] as const) : (['up', 'down'] as const);
  const plus = Math.abs(nx) > 0.5 ? nx > 0 : ny > 0;
  for (const [c, dir] of [[anna, across[plus ? 0 : 1]], [bruno, across[plus ? 1 : 0]]] as const) {
    const was = c.k.wandererCarpet();
    c.k.input.setHeld(dir, true);
    await run(12);
    c.k.input.setHeld(dir, false);
    await run(30);
    expect(Math.hypot(c.k.wandererCarpet().x - was.x, c.k.wandererCarpet().y - was.y)).toBeGreaterThan(0.5);
  }
  /** A car of the server in a mirror. */
  const here = (c: ThinClient, id: number): number => (c as unknown as { local: Map<number, number> }).local.get(id)!;
  /** The point of a deck nearest its end toward the car behind where a body stands. */
  const endOf = (id: string, car: number, behind: number) =>
    k.as(id, () => {
      const pose = k.vehiclePose(car)!, q = k.vehiclePose(behind)!;
      const side = Math.sign(onDeck(pose, q.x, q.y)[1]);
      for (let d = CAR / 2; d > 0; d -= 0.05) {
        const [x, y] = offDeck(pose, 0, side * d);
        const z = k.wandererPos().z;
        if (k.deckAt(x, y, z) === car && k.bodyFree(x, y, 0.3, z)) return [0, side * d] as const;
      }
      throw new Error('nessun posto sul pianale');
    });
  for (const [n, c] of all.entries()) {
    const id = here(c, seats[n]);
    expect(c.k.actionsFor(id).find((o) => o.id === 'board')).toMatchObject({ enabled: true });
    let done = false;
    void (c.k.perform(id, 'board') as Promise<void>).finally(() => (done = true));
    for (let i = 0; i < 200 && !done; i++) await run(1);
    await run(20);
    expect(c.k.aboard()).toBe(id);
    expect(k.as(c.session.id, () => k.aboard())).toBe(seats[n]);
    const [lx, ly] = endOf(c.session.id, seats[n], cars[n]);
    await put(c.session.id, ...offDeck(k.vehiclePose(seats[n])!, lx, ly));
    expect(c.k.aboard()).toBe(id);
  }
  /** Where along the way a car of the server is. */
  const along = (car: number): number => {
    const at = k.railAt(car)!, step = way.path.steps.find((e) => e.p.id === at.piece)!;
    return step.at + (step.fwd ? at.s : step.p.len - at.s);
  };
  /** What a stretch of the ride does to the two: how far each slides on their deck (here and on the server), the cars found under their feet, how near two cars come. */
  const watch = () => {
    const start = all.map((c, n) => {
      const at = c.k.wandererCarpet();
      return { mirror: onDeck(c.k.vehiclePose(here(c, seats[n]))!, at.x, at.y), world: k.as(c.session.id, () => k.carriedOn(k.wandererEntity))!, corrections: c.session.corrections };
    });
    const seen = { slid: 0, slidThere: 0, other: 0, near: Infinity, corrections: () => all.reduce((sum, c, n) => sum + c.session.corrections - start[n].corrections, 0) };
    const each = () => {
      all.forEach((c, n) => {
        const at = c.k.wandererCarpet();
        const [lx, ly] = onDeck(c.k.vehiclePose(here(c, seats[n]))!, at.x, at.y);
        seen.slid = Math.max(seen.slid, Math.hypot(lx - start[n].mirror[0], ly - start[n].mirror[1]));
        if (c.k.aboard() !== here(c, seats[n])) seen.other++;
        const there = k.as(c.session.id, () => k.carriedOn(k.wandererEntity));
        seen.slidThere = Math.max(seen.slidThere, there?.vehicle === seats[n] ? Math.hypot(there.lx - start[n].world.lx, there.ly - start[n].world.ly) : Infinity);
        const poses = cars.map((id) => c.k.vehiclePose(here(c, id))!);
        for (const i of [0, 1]) seen.near = Math.min(seen.near, Math.hypot(poses[i].x - poses[i + 1].x, poses[i].y - poses[i + 1].y));
      });
    };
    return { seen, each };
  };
  return { k, server, wire, anna, bruno, all, run, line, cars, seats, here, along, way, from, watch };
}

describe('chi viaggia in piedi su un treno, col ritardo fra server e client (T767)', () => {
  let g!: Awaited<ReturnType<typeof ride>>;
  beforeAll(async () => void (g = await ride()), 600_000);

  it('salito dopo aver camminato, a otto caselle dalla banchina e oltre resta al suo posto sul pianale', async () => {
    const { seen, each } = g.watch();
    for (let n = 0; n < 1500 && g.along(g.cars[1]) > g.from - 11; n++) await g.run(1, each);
    const at = g.k.wandererAt('anna')!, stop = g.way.path.pose(g.from);
    expect(Math.hypot(at.x - stop.x, at.y - stop.y)).toBeGreaterThan(8);
    expect(seen.slid).toBeLessThan(0.02);
    expect(seen.slidThere).toBeLessThan(0.02);
    expect(seen.other).toBe(0);
    expect(seen.corrections()).toBe(0);
  }, 300_000);

  it('a un deviatoio, con la rete che tace mentre le carrozze ci arrivano, nessuna va addosso all’altra e ognuno resta sulla sua', async () => {
    // The switch it meets from its other side on this stretch: the way comes to it from the vertex with more pieces ahead.
    const index = (g.k as unknown as { rails(): { switchAt(v: string): { branches: Array<{ id: string }> } | undefined } }).rails();
    const { steps } = g.way.path;
    const faced = steps.flatMap((s, i) => {
      const sw = i ? index.switchAt(s.fwd ? s.p.from : s.p.to) : undefined;
      return sw?.branches.some((b) => b.id === steps[i - 1].p.id) ? [s.at] : [];
    });
    const point = faced.filter((u) => u < g.along(g.cars[2])).pop()!;
    expect(point).toBeGreaterThan(g.from - 40);
    const { seen, each } = g.watch();
    const held = new Set<number>();
    const watch = () => {
      each();
      // As each car gets there, before the clients hear it did: then nothing for a while.
      for (const car of g.cars) if (!held.has(car) && g.along(car) <= point - 0.1) (held.add(car), g.wire.hold(SILENCE));
    };
    for (let n = 0; n < 1500 && g.along(g.cars[0]) > point - 8; n++) await g.run(1, watch);
    expect(held.size).toBe(3);
    expect(seen.near).toBeGreaterThan(TRAIL - 0.2);
    expect(seen.other).toBe(0);
    expect(seen.slid).toBeLessThan(0.02);
    expect(seen.slidThere).toBeLessThan(0.02);
    expect(seen.corrections()).toBe(0);
  }, 300_000);

  it('dopo un silenzio le carrozze saltano tutte dov’è il treno, una dopo l’altra: ognuna con chi ci sta', async () => {
    for (let n = 0; n < 1500 && g.along(g.cars[1]) > g.from - 39; n++) await g.run(1);
    for (const silence of SILENCES) {
      const { seen, each } = g.watch();
      let leapt = 0, was = g.anna.k.vehiclePose(g.here(g.anna, g.seats[0]))!;
      g.wire.hold(silence);
      await g.run(Math.round((silence + 1) * 60), () => {
        each();
        const now = g.anna.k.vehiclePose(g.here(g.anna, g.seats[0]))!;
        leapt = Math.max(leapt, Math.hypot(now.x - was.x, now.y - was.y));
        was = now;
      });
      // The train went on without a word, and got its cars back in one frame: from more than the gap of two of them.
      if (silence > SILENCES[0]) expect(leapt).toBeGreaterThan(TRAIL);
      expect(seen.other, `${silence} s`).toBe(0);
      expect(seen.slid, `${silence} s`).toBeLessThan(0.02);
      expect(seen.slidThere, `${silence} s`).toBeLessThan(0.02);
      expect(seen.corrections(), `${silence} s`).toBe(0);
    }
  }, 300_000);

  it('un’altra carrozza addosso alla sua, in uno specchio, non gli prende chi ci sta: resta sulla sua e va con lei', async () => {
    const k = g.anna.k, own = g.here(g.anna, g.seats[0]), other = g.here(g.anna, g.cars[2]), behind = g.here(g.anna, g.cars[0]);
    const at = k.wandererCarpet(), pose = k.vehiclePose(own)!;
    const spot = onDeck(pose, at.x, at.y);
    // Both of the others in its place, and it goes on half a tile.
    for (const id of [other, behind]) k.carryMirrored(id, pose);
    expect(k.aboard()).toBe(own);
    for (let n = 1; n <= 5; n++) k.carryMirrored(own, { x: pose.x + Math.sin(pose.heading) * 0.1 * n, y: pose.y + Math.cos(pose.heading) * 0.1 * n, heading: pose.heading });
    const now = k.wandererCarpet(), got = onDeck(k.vehiclePose(own)!, now.x, now.y);
    expect(Math.hypot(now.x - at.x, now.y - at.y)).toBeCloseTo(0.5, 2);
    expect(Math.hypot(got[0] - spot[0], got[1] - spot[1])).toBeLessThan(0.01);
    expect(k.aboard()).toBe(own);
    // The next words of the server put them all back where they are.
    const { seen, each } = g.watch();
    await g.run(60);
    await g.run(30, each);
    expect(seen.near).toBeGreaterThan(TRAIL - 0.2);
    expect(seen.slidThere).toBeLessThan(0.02);
  }, 300_000);

  it('una pagina che ha dormito mentre il treno è andato lontano si sveglia col viandante al suo posto, mai fuori dal cerchio', async () => {
    const { k } = g, own = g.here(g.anna, g.seats[0]);
    const { seen, each } = g.watch();
    const from = k.wandererAt('anna')!;
    // Her page draws nothing, as a tab out of sight; what is said comes in. The train goes farther than the circle is wide.
    for (let n = 0; n < 900 && Math.hypot(k.wandererAt('anna')!.x - from.x, k.wandererAt('anna')!.y - from.y) < k.config.circleRadius + 4; n++) await lateRun(g.server, g.wire, [g.bruno], 10);
    const slept = g.anna.k.wandererCarpet();
    expect(Math.hypot(slept.x - from.x, slept.y - from.y)).toBeLessThan(1);
    const zones = new Set<string>();
    await g.run(90, () => {
      each();
      zones.add(g.anna.k.zone);
      expect(g.anna.k.coronaRevealed()).toBe(false);
    });
    const now = g.anna.k.wandererCarpet();
    expect(Math.hypot(now.x - slept.x, now.y - slept.y)).toBeGreaterThan(k.config.circleRadius);
    expect([...zones]).toEqual(['sim']);
    expect(g.anna.k.aboard()).toBe(own);
    expect(seen.other).toBe(0);
    expect(seen.slid).toBeLessThan(0.02);
    expect(seen.slidThere).toBeLessThan(0.02);
    expect(seen.corrections()).toBe(0);
  }, 300_000);

  it('dove sta lo dice sempre il server: messo altrove sul treno o lasciato a terra, il suo client ci va', async () => {
    const { k, bruno, anna } = g;
    // Left on the ground beside the track, and nothing said but where they are: the train of the mirror does not take them with it.
    k.as('bruno', () => {
      const pose = k.vehiclePose(g.seats[1])!, c = k.wandererCarpet();
      const [x, y] = offDeck(pose, 2.6, 0);
      Object.assign(k.carpet()!, { ox: k.carpet()!.ox + x - c.x, oy: k.carpet()!.oy + y - c.y });
      delete k.wandererPos().z;
    });
    await g.run(1);
    expect(k.as('bruno', () => k.aboard())).toBeUndefined();
    const left = k.wandererAt('bruno')!;
    await g.run(240);
    expect(bruno.k.aboard()).toBeUndefined();
    expect(Math.hypot(bruno.k.wandererCarpet().x - left.x, bruno.k.wandererCarpet().y - left.y)).toBeLessThan(0.05);
    expect(k.wandererAt('bruno')).toMatchObject({ x: left.x, y: left.y });
    // Anna goes on: where the server has her on her carriage, her mirror has her.
    const there = k.as('anna', () => k.carriedOn(k.wandererEntity))!;
    const mine = anna.k.wandererCarpet(), car = g.here(anna, g.seats[0]);
    expect(there.vehicle).toBe(g.seats[0]);
    expect(anna.k.aboard()).toBe(car);
    const [lx, ly] = onDeck(anna.k.vehiclePose(car)!, mine.x, mine.y);
    expect(Math.hypot(lx - there.lx, ly - there.ly)).toBeLessThan(0.02);
    expect(k.faults.list()).toEqual([]);
  }, 300_000);
});
