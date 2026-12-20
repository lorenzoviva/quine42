// T732 (ADR-0398, C10 of the chain of docs/design/catena-delle-scale.md § 6.3, level 3): the low primitives of the nets for Lua, behind
// `Host` (rule 1), read only and copies of the loaded places, within the ceilings (rule 7), against invalid inputs; the ask of a span kept
// and counted (rule 8e); the ride along a net (rule 10). And criterion 11 of § 8.1: a kind of net added with the world on is laid in the
// new places and does not change those already composed.

import { describe, expect, it } from 'vitest';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { apiErrors } from '../src/kernel/validator';
import { readPlanNets } from '../src/kernel/netsign';
import { sideBorder } from '../src/kernel/worldnet';
import { NET_LUA, askErrors, nearestOn, readAsks, readCorner, readPoints, routeOn } from '../src/kernel/netlua';
import type { Host } from '../src/kernel/sandbox';
import { wateredFiles } from './idrografia-mondo';
import { placeDiff, placeText, planAll, townSite, withNets, withTown } from './reti-luoghi-criteri';

const boot = (files: Record<string, string>, chunks = new MemoryChunks()) => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks });
const square = (cx: number, cy: number, r: number): Array<[number, number]> => {
  const out: Array<[number, number]> = [];
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) out.push([x, y]);
  return out;
};
const hostOf = (k: Kernel): Host => (k as unknown as { sandbox: { host: Host } }).sandbox.host;

describe('le primitive delle reti per Lua, pure (T732)', () => {
  it('il validatore conosce i nomi nuovi', () => {
    expect(apiErrors('local b = world.border(1, 2, 0); local t = world.net_at(3, 4); local n = world.net_near("net.road", 1, 2, 8); local r = world.net_route("net.road", 1, 2, 3, 4); local s = world.net_spots(1, 2, 8); local id, why = world.net_ask("net.road", {x=0, y=0}, {x=4, y=0}); local ok = world.net_ride(1, r)')).toEqual([]);
    expect(apiErrors('world.net_teleport(1)').length).toBeGreaterThan(0);
  });

  it('la via lungo una rete: ogni passo entro il gradino, solo sulle sue caselle, entro i tetti; il punto più vicino', () => {
    // A road along y = 0 from x = 0 to 9, one level a tile up to 4 then a cliff of 6 levels at x = 5.
    const level = (x: number, y: number) => (y !== 0 || x < 0 || x > 9 ? undefined : x <= 4 ? x : x + 6);
    expect(routeOn(0, 0, 4, 0, level)?.map((p) => p.x)).toEqual([0, 1, 2, 3, 4]);
    expect(routeOn(0, 0, 9, 0, level)).toBeUndefined();
    expect(routeOn(0, 1, 4, 0, level)).toBeUndefined();
    expect(routeOn(2, 0, 2, 0, level)).toEqual([{ x: 2, y: 0 }]);
    expect(nearestOn(3, 5, 8, level)).toEqual({ x: 3, y: 0, level: 3 });
    expect(nearestOn(3, 50, 8, level)).toBeUndefined();
    expect(nearestOn(3, 50, 1e9, level)).toBeUndefined();
    // An endless field is cut at the ceiling of the visits.
    let asked = 0;
    expect(routeOn(0, 0, 30, 20, (x, y) => (x >= 0 && y >= 0 ? 0 : undefined))?.length).toBe(51);
    expect(routeOn(0, 0, 300, 100, () => (asked++, 0))).toBeUndefined();
    expect(routeOn(0, 0, 10_000, 0, () => 0)).toBeUndefined();
    expect(asked).toBeLessThanOrEqual(NET_LUA.visits * 4 + 8);
  });

  it('i punti di un viaggio, i nodi, le richieste: tutto ciò che non regge è niente', () => {
    expect(readPoints([{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 2.7, y: 2.2 }])).toEqual([[1, 1], [2, 1], [2, 2]]);
    expect(readPoints({ 1: { x: 0, y: 0 }, 2: { x: 1, y: 0 } })).toEqual([[0, 0], [1, 0]]);
    expect(readPoints([[0, 0], [0, 1]])).toEqual([[0, 0], [0, 1]]);
    expect(readPoints([{ x: 1, y: 1 }])).toBeUndefined();
    expect(readPoints([{ x: 1, y: 1 }, { x: 3, y: 1 }])).toBeUndefined();
    expect(readPoints([{ x: 1, y: 1 }, { x: 1, y: 1 }])).toBeUndefined();
    expect(readPoints([{ x: NaN, y: 1 }, { x: 1, y: 2 }])).toBeUndefined();
    expect(readPoints('1,2;3,4')).toBeUndefined();
    expect(readPoints(Array.from({ length: NET_LUA.points + 1 }, (_, i) => ({ x: i, y: 0 })))).toBeUndefined();
    expect(readCorner({ x: 2, y: -3 })).toEqual([2, -3]);
    expect(readCorner({ x: 2.5, y: 0 })).toBeUndefined();
    expect(readCorner({ x: 1e9, y: 0 })).toBeUndefined();
    expect(readCorner(null)).toBeUndefined();
    const road = { support: 'border' as const };
    expect(askErrors(undefined, [0, 0], [4, 0], [], 'net.road')).toMatch(/nessun tipo/);
    expect(askErrors({ support: 'field' }, [0, 0], [4, 0], [], 'net.riverside')).toMatch(/campo/);
    expect(askErrors(road, [0, 0], [0, 0], [], 'net.road')).toMatch(/stesso/);
    expect(askErrors(road, [0, 0], [NET_LUA.reach + 1, 0], [], 'net.road')).toMatch(/distano/);
    expect(askErrors(road, [0, 0], undefined, [], 'net.road')).toMatch(/due nodi/);
    const kept = [{ id: 'ask-1', net: 'net.road', from: [4, 0] as [number, number], to: [0, 0] as [number, number], by: 'm', at: 0 }];
    expect(askErrors(road, [0, 0], [4, 0], kept, 'net.road')).toMatch(/già chiesta/);
    expect(askErrors(road, [0, 0], [4, 0], [], 'net.road')).toBeUndefined();
    expect(readAsks([...kept, { id: 'x', net: 'net.road' }, { id: 'ask-2', net: 'net.road', from: [0, 0], to: [1, 1], by: 'm', at: NaN }])).toEqual(kept);
    expect(readAsks('no')).toEqual([]);
  });
});

describe('le primitive delle reti nel mondo (T732)', () => {
  it('Lua legge le reti dei luoghi caricati (copie), chiede una tratta e porta un corpo lungo una via; gli input che non reggono sono niente', async () => {
    const base = wateredFiles('hills', 42);
    const town = townSite(await boot(base));
    const k = await boot(withTown(withNets(base, ['net.road', 'net.street']), town, 2));
    await planAll(k, square(town[0], town[1], 2));
    const host = hostOf(k);
    const S = k.config.chunkSize;
    // A tile of a street one walks, and a second one far along the same street.
    let start: { x: number; y: number } | undefined;
    for (const [cx, cy] of square(town[0], town[1], 1)) {
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
      for (const i of ch.seat?.held ?? []) {
        const x = cx * S + (i % S), y = cy * S + Math.floor(i / S);
        const at = host.net_at(x + 0.5, y + 0.5) as Array<{ net: string; walk: boolean; layer: string; level: number; name: string }>;
        if (at.some((t) => t.net === 'net.street' && t.walk && t.layer === 'ground')) {
          start = { x, y };
          break;
        }
      }
      if (start) break;
    }
    expect(start).toBeDefined();
    const here = host.net_at(start!.x, start!.y) as Array<{ net: string; name: string; level: number }>;
    expect(here.find((t) => t.net === 'net.street')).toMatchObject({ name: 'la via', layer: 'ground' });
    // A copy: what Lua does with it changes nothing.
    here[0].level = 999;
    expect((host.net_at(start!.x, start!.y) as Array<{ level: number }>)[0].level).not.toBe(999);
    for (const bad of [[NaN, 1], ['a', 1], [1e9, 1e9], [undefined, undefined]] as const) expect(host.net_at(bad[0], bad[1])).toEqual([]);
    // The nearest tile of a net, within the ceiling.
    expect(host.net_near('net.street', start!.x + 0.5, start!.y + 0.5, 3)).toMatchObject({ x: start!.x, y: start!.y });
    expect(host.net_near('net.nessuna', start!.x, start!.y, 8)).toBeUndefined();
    expect(host.net_near('net.street', NaN, 0, 8)).toBeUndefined();
    expect(host.net_near(7, 0, 0, 8)).toBeUndefined();
    // The way along the street to a tile of it a few tiles away.
    let far: { x: number; y: number } | undefined;
    for (let r = 12; r >= 3 && !far; r--)
      for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]] as const) {
        const at = host.net_at(start!.x + dx, start!.y + dy) as Array<{ net: string; walk: boolean; layer: string }>;
        if (at.some((t) => t.net === 'net.street' && t.walk && t.layer === 'ground') && host.net_route('net.street', start!.x, start!.y, start!.x + dx, start!.y + dy)) far = { x: start!.x + dx, y: start!.y + dy };
      }
    expect(far).toBeDefined();
    const way = host.net_route('net.street', start!.x, start!.y, far!.x, far!.y) as Array<{ x: number; y: number }>;
    expect(way[0]).toEqual(start);
    expect(way[way.length - 1]).toEqual(far);
    for (let i = 1; i < way.length; i++) expect(Math.abs(way[i].x - way[i - 1].x) + Math.abs(way[i].y - way[i - 1].y)).toBe(1);
    for (const p of way) expect((host.net_at(p.x, p.y) as Array<{ net: string }>).some((t) => t.net === 'net.street')).toBe(true);
    expect(host.net_route('net.street', start!.x, start!.y, 1e9, 0)).toBeUndefined();
    expect(host.net_route('net.street', 'x', 0, 1, 1)).toBeUndefined();
    // A border that carries a seat, as its places signed it.
    let seen: { decided: boolean; seats: Array<{ net: string; levels: number[]; section: unknown[] }>; size: number } | undefined;
    for (const [cx, cy] of square(town[0], town[1], 1)) {
      const mark = readPlanNets((k.chunks.get(`${cx},${cy}`) as Chunk).plan?.nets);
      const side = mark?.sides.findIndex((s) => s.length > 0) ?? -1;
      if (side < 0) continue;
      const b = sideBorder(cx, cy, side as 0 | 1 | 2 | 3);
      seen = host.net_border(b.x, b.y, b.axis) as typeof seen;
      break;
    }
    expect(seen).toMatchObject({ decided: true, size: S });
    expect(seen!.seats.length).toBeGreaterThan(0);
    expect(seen!.seats[0].levels).toHaveLength(S);
    for (const bad of [[0, 0, 2], [0.5, 0, 0], [NaN, 0, 1], [1e9, 0, 0], ['a', 0, 0]] as const) expect(host.net_border(bad[0], bad[1], bad[2])).toBeUndefined();
    expect(host.net_border(5000, 5000, 0)).toBeUndefined();
    expect(Array.isArray(host.net_spots(start!.x, start!.y, 8))).toBe(true);
    expect(host.net_spots('x', 0, 8)).toEqual([]);
    expect(host.net_spots(0, 0, 8, 7)).toEqual([]);

    // The ask of a span: kept in world/nets.json, never twice, at most a few an hour of a module, never what is not a kind of the world.
    const node = (x: number, y: number) => ({ x, y });
    expect(host.net_ask('net.nessuna', node(0, 0), node(4, 0))).toMatchObject({ why: expect.stringMatching(/nessun tipo/) });
    expect(host.net_ask('../x', node(0, 0), node(4, 0))).toMatchObject({ why: expect.any(String) });
    expect(host.net_ask('net.road', node(0, 0), 'no')).toMatchObject({ why: expect.any(String) });
    expect(host.net_ask('net.road', node(0, 0), node(4, 0))).toEqual({ id: 'ask-1' });
    expect(host.net_ask('net.road', node(4, 0), node(0, 0))).toMatchObject({ why: expect.stringMatching(/già chiesta/) });
    for (let i = 2; i <= NET_LUA.hourly; i++) expect(host.net_ask('net.road', node(0, i), node(4, i))).toEqual({ id: `ask-${i}` });
    expect(host.net_ask('net.road', node(0, 9), node(4, 9))).toMatchObject({ why: expect.stringMatching(/un'ora/) });
    expect(k.netAsks().map((a) => a.id)).toEqual(['ask-1', 'ask-2', 'ask-3', 'ask-4']);
    expect(JSON.parse(k.repo.working[Kernel.NETS_FILE]).asks).toHaveLength(NET_LUA.hourly);

    // A ride along the way: a body beside its first tile is carried to its last; what is not a way of the nets is refused.
    const p0 = way[0];
    const id = k.ecs.spawn({ pos: { x: p0.x + 0.5, y: p0.y + 0.5, z: k.groundAt(p0.x + 0.5, p0.y + 0.5) }, body: { r: 0.25 } });
    expect(host.net_ride(id, [{ x: p0.x, y: p0.y }])).toBe(false);
    expect(host.net_ride(id, [{ x: p0.x, y: p0.y }, { x: p0.x + 3, y: p0.y }])).toBe(false);
    expect(host.net_ride(id + 9999, way)).toBe(false);
    expect(host.net_ride('x', way)).toBe(false);
    let arrived = false;
    k.bus.on('net:arrived', (e: { id: number }) => {
      if (e.id === id) arrived = true;
    });
    let left = '';
    k.bus.on('net:left', (e: { id: number }) => {
      if (e.id === id) left = JSON.stringify(k.ecs.get(id, 'pos'));
    });
    expect(host.net_ride(id, way)).toBe(true);
    // The ride as the world ticks it (`rideTick`, called by `tick` after what is carried): the places stay as the test planned them.
    const ticking = k as unknown as { rideTick(dt: number): void };
    for (let t = 0; t < 200 && !arrived && !left; t++) ticking.rideTick(0.05);
    expect({ arrived, left, way: way.length }).toEqual({ arrived: true, left: '', way: way.length });
    const end = k.ecs.get(id, 'pos');
    expect(Math.hypot(end.x - (far!.x + 0.5), end.y - (far!.y + 0.5))).toBeLessThan(0.6);
    // Off the nets nobody rides: two tiles side by side that are no net, beside the body.
    let off: Array<{ x: number; y: number }> | undefined;
    for (let dy = -3; dy <= 3 && !off; dy++)
      for (let dx = -3; dx <= 3 && !off; dx++) {
        const x = Math.floor(end.x) + dx, y = Math.floor(end.y) + dy;
        if (!(host.net_at(x, y) as unknown[]).length && !(host.net_at(x + 1, y) as unknown[]).length) off = [{ x, y }, { x: x + 1, y }];
      }
    if (off) expect(host.net_ride(id, off)).toBe(false);
    expect(k.faults.list()).toEqual([]);
  }, 600_000);

  it('criterio 11: un tipo di rete aggiunto a mondo acceso vale per i luoghi nuovi e non cambia quelli già composti', async () => {
    const base = wateredFiles('hills', 1337);
    const town = townSite(await boot(base));
    const store = new MemoryChunks();
    const k = await boot(withTown(withNets(base, ['net.road']), town, 2), store);
    const old = square(town[0], town[1], 1);
    await planAll(k, old);
    const before = new Map(old.map(([cx, cy]) => [`${cx},${cy}`, placeText(k, cx, cy)]));
    for (const [cx, cy] of old) expect(readPlanNets((k.chunks.get(`${cx},${cy}`) as Chunk).plan?.nets)?.sides.join('')).not.toContain('net.street');
    // The streets come into the library with the world on: the places composed are the same, the new ones are laid with them.
    const again = await boot(withNets({ ...k.repo.working }, ['net.street']), store);
    expect(again.netKinds().map((t) => t.id).sort()).toEqual(['net.road', 'net.street']);
    const around = square(town[0], town[1], 3);
    await planAll(again, around);
    for (const [cx, cy] of old) expect(placeDiff(before.get(`${cx},${cy}`)!, placeText(again, cx, cy)), `${cx},${cy} composto prima`).toBe('');
    const fresh = around.filter(([cx, cy]) => !old.some(([x, y]) => x === cx && y === cy));
    const streets = fresh.filter(([cx, cy]) => {
      const mark = readPlanNets((again.chunks.get(`${cx},${cy}`) as Chunk).plan?.nets);
      return !!mark && [...mark.sides, ...mark.corners].some((t) => t.includes('net.street'));
    });
    expect(streets.length).toBeGreaterThan(0);
    // A side toward a place composed before carries what that place signed, never the new kind.
    for (const [cx, cy] of fresh) {
      const mark = readPlanNets((again.chunks.get(`${cx},${cy}`) as Chunk).plan!.nets)!;
      ([[-1, 0], [1, 0], [0, -1], [0, 1]] as const).forEach(([dx, dy], side) => {
        if (!old.some(([x, y]) => x === cx + dx && y === cy + dy)) return;
        const theirs = readPlanNets((again.chunks.get(`${cx + dx},${cy + dy}`) as Chunk).plan!.nets)!;
        expect(mark.sides[side], `${cx},${cy} lato ${side}`).toBe(theirs.sides[[1, 0, 3, 2][side]]);
      });
    }
    expect(again.faults.list()).toEqual([]);
  }, 600_000);
});
