// T744 (ADR-0413), C22 of the chain of the scales: a run of a line over a way of the field. The railway off the grid says a service; its
// train of three cars comes to a stop by a node at its hour, the wanderer gets on its carriage and rides, as a passenger, the whole stretch
// out of town to the next stop: through the arcs and the straights askew of the lattice, standing where they stood on its floor at every
// step (beside its low side, where a body turned with the carriage is nearest to it), never left behind.
import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { lineWay, nextAt, spansServed, stretchKey, stretchOf, type Timetable } from '../src/kernel/trains';
import { offDeck } from '../src/kernel/vehicle';
import { netsOf, planAll } from './reti-luoghi-criteri';
import { LONG, SERVICE, settler, stander, trainCheck } from './treno-criteri';
import { lineFiles, LINE_SEED, longestWayLeg, pickRail, wayBetween } from './fuori-griglia-corsa-criteri';

interface Inside {
  time: number;
  runs: Map<string, { plan: { tt: Timetable } }>;
  rails(): Parameters<typeof trainCheck>[1];
}

/** Where the passenger stands on the floor of the carriage (tiles from its middle: across, along): beside its low side. */
const SEAT = [0.3, 0] as const;

describe('una corsa di linea lungo una via del campo (T744)', () => {
  it('si sale a una fermata e si percorre da passeggeri, accanto alla sponda, tutta la tratta fuori città fino alla fermata dopo: mai lasciati a terra', async () => {
    const k = await Kernel.boot({ files: lineFiles(), store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    const inside = k as unknown as Inside;
    const nets = netsOf(k);
    const rail = pickRail(nets);
    const s = stretchOf(nets, 'net.rail', rail.d, rail.d === 0 ? rail.j : rail.i, rail.d === 0 ? rail.i : rail.j, spansServed(SERVICE, { speed: 4, accel: 2 }, 18), LINE_SEED)!;
    expect(s).toBeDefined();
    const way = lineWay(nets, s, LONG, 6)!;
    expect(way).toBeDefined();
    // The two stops with the most of a way of the field between them.
    const first = longestWayLeg(way);
    expect(wayBetween(way, way.stops[first], way.stops[first + 1])).toBeGreaterThan(30);
    const places = new Set<string>();
    for (let u = Math.max(0, way.stops[first] - 24); u <= Math.min(way.path.len, way.stops[first + 1] + 24); u += 6) {
      const p = way.path.pose(u);
      for (const ox of [-14, 0, 14]) for (const oy of [-14, 0, 14]) places.add(`${Math.floor((p.x + ox) / 18)},${Math.floor((p.y + oy) / 18)}`);
    }
    await planAll(k, [...places].map((p) => p.split(',').map(Number) as [number, number]));
    expect(k.faults.list()).toEqual([]);
    k.carpet()!.active = false;
    const settle = settler(k), standAt = stander(k, settle);
    const at0 = way.path.pose(way.stops[first]);
    await standAt(at0.x + Math.cos(at0.heading) * 2, at0.y - Math.sin(at0.heading) * 2);
    for (let i = 0; i < 60 && [...places].some((p) => k.chunks.get(p)?.stage !== 'planned' && Math.hypot(+p.split(',')[0] * 18 + 9 - at0.x, +p.split(',')[1] * 18 + 9 - at0.y) < 30); i++) await settle(10);
    k.pumpLines(true);
    const key = stretchKey(s);
    const run = () => k.runsSeen().find((r) => r.key === key)!;
    expect(run()).toBeDefined();
    const tt = inside.runs.get(key)!.plan.tt;
    // The hour of the world a dozen seconds before the run next stands at the stop on its way on (toward the last stop of its stretch).
    let leap = 12;
    for (let n = 0; n < 8; n++) {
      const next = nextAt(tt, first, inside.time + leap)!;
      if (next.way === 1) {
        leap += next.wait;
        break;
      }
      leap += next.wait + 30;
    }
    inside.time += leap - 12;
    await settle(1);
    for (const id of k.ecs.query('vehicle', 'form')) {
      const f = k.ecs.get(id, 'form');
      await k.forms.wait(f.model, f.seed, f.tint);
    }
    await settle(1);
    for (let n = 0; n < 2400 && !(run().now.standing && run().now.open && run().now.stop === first); n++) await settle(1);
    expect(run().now).toMatchObject({ standing: true, open: true, stop: first, way: 1 });
    let cars = run().cars as number[];
    expect(cars.every((c) => c !== undefined)).toBe(true);
    expect(k.actionsFor(cars[1]).find((o) => o.id === 'board')).toMatchObject({ enabled: true });
    await k.perform(cars[1], 'board');
    await settle(1);
    expect(k.aboard()).toBe(cars[1]);

    // Beside the low side of its floor, as far off its middle as a body rides a straight along the lattice: turned with the carriage on a way
    // askew of it, the box of a body is wider in the frame of the carriage, and whoever stood there was left behind on the first arc.
    {
      const [x, y] = offDeck(k.vehiclePose(cars[1])!, SEAT[0], SEAT[1]);
      const c = k.wandererCarpet();
      expect(k.bodyFree(x, y, 0.25, k.wandererPos().z)).toBe(true);
      Object.assign(k.carpet()!, { ox: k.carpet()!.ox + x - c.x, oy: k.carpet()!.oy + y - c.y });
      await settle(1);
    }
    const on = k.carriedOn(k.wandererEntity)!;
    expect(on.vehicle).toBe(cars[1]);
    expect(on.lx).toBeCloseTo(SEAT[0], 2);
    let off = 0, apart = 0, arcs = 0, askew = 0, drift = 0, left = '';
    const ridden = new Set<string>();
    for (let n = 0; n < 9000 && !(run().now.standing && run().now.stop === first + 1 && run().now.open) && !left; n++) {
      await settle(1, () => {
        const c = trainCheck(k, inside.rails(), cars);
        (off = Math.max(off, c.off)), (apart = Math.max(apart, c.apart));
        const at = k.railAt(cars[1]);
        if (at) ridden.add(at.piece);
        if (at?.arc && at.piece.startsWith('f')) arcs++;
        const pose = k.vehiclePose(cars[1])!;
        if (at && !at.arc && at.piece.startsWith('f') && Math.abs(Math.sin(2 * pose.heading)) > 0.9) askew++;
        const now = k.carriedOn(k.wandererEntity);
        if (k.aboard() !== cars[1] || !now || now.vehicle !== cars[1]) left ||= JSON.stringify({ aboard: k.aboard(), now, me: k.wandererCarpet(), z: k.wandererPos().z, pose, at });
        else drift = Math.max(drift, Math.hypot(now.lx - on.lx, now.ly - on.ly));
      });
      cars = run().cars as number[];
    }
    expect(left).toBe('');
    expect(run().now).toMatchObject({ standing: true, open: true, stop: first + 1 });
    expect(off).toBeLessThan(1e-6);
    expect(apart).toBeLessThan(0.05);
    expect(arcs).toBeGreaterThan(100);
    expect(askew).toBeGreaterThan(100);
    expect([...ridden].filter((id) => id.startsWith('f')).length).toBeGreaterThan(5);
    // Where they stood on its floor, all along.
    expect(drift).toBeLessThan(0.05);
    expect(k.faults.list()).toEqual([]);
  }, 900_000);
});
