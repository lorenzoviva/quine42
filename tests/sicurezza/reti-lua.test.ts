// V-060 (T732, ADR-0398): the low primitives of the nets for Lua. Reads are copies of the loaded places within ceilings (rule 7); an ask
// of a span is checked, kept within a ceiling of the world and of the hour of a module, and counted in the contents of the hour (rule 8e),
// in a file of the world no client receives (rule 8f); a ride carries a wanderer only by their own doing in a game of many (as «carried
// by»).

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { bundledFiles } from '../../src/kernel/bundle';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { LUA_API } from '../../src/kernel/validator';
import { NET_LUA, isClosedWay, readAsks, readPoints, readRideOptions, routeOn } from '../../src/kernel/netlua';
import type { Host } from '../../src/kernel/sandbox';
import { playerFiles, publicFiles } from '../../src/session/files';
import { ENTITY_PARTS } from '../../src/session/protocol';
import { withNets } from '../reti-luoghi-criteri';

const hostOf = (k: Kernel): Host => (k as unknown as { sandbox: { host: Host } }).sandbox.host;

describe('V-060 · le primitive delle reti per Lua', () => {
  it('V-060 i nomi passano dal validatore, i tetti sono del kernel, le letture che non reggono sono niente', () => {
    for (const name of ['border', 'net_at', 'net_near', 'net_route', 'net_spots', 'net_ask', 'net_ride']) expect(LUA_API.world).toContain(name);
    expect(NET_LUA.near).toBeLessThanOrEqual(32);
    expect(NET_LUA.visits).toBeLessThanOrEqual(10_000);
    expect(NET_LUA.route).toBeLessThanOrEqual(512);
    expect(NET_LUA.asks).toBeLessThanOrEqual(64);
    expect(NET_LUA.hourly).toBeLessThanOrEqual(4);
    expect(NET_LUA.riders).toBeLessThanOrEqual(32);
    // An endless way is cut at the ceiling of the visits, whatever the module asks.
    let visits = 0;
    expect(routeOn(0, 0, 500, 0, () => (visits++, 0))).toBeUndefined();
    expect(visits).toBeLessThanOrEqual(NET_LUA.visits * 4 + 8);
    for (const junk of [null, 5, 'a', {}, [{}], [{ x: 0, y: 0 }, { x: 1e308 * 10, y: 0 }], Array.from({ length: 600 }, (_, i) => ({ x: i, y: 0 }))]) expect(readPoints(junk)).toBeUndefined();
    expect(readAsks(Array.from({ length: 200 }, (_, i) => ({ id: `ask-${i}`, net: 'net.road', from: [0, 0], to: [1, 0], by: 'm', at: 0 }))).length).toBe(NET_LUA.asks);
  });

  it('V-060 una tratta chiesta: solo di un tipo del mondo, entro i tetti del mondo e dell’ora; il file non esce a un client', async () => {
    const k = await Kernel.boot({ files: withNets(bundledFiles, ['net.road']), store: memoryStore(), ai: new MockAiModels() });
    const host = hostOf(k);
    expect(host.net_ask('net.road', { x: 0, y: 0 }, { x: 4, y: 0 })).toEqual({ id: 'ask-1' });
    expect(host.net_ask({ toString: () => 'net.road' }, { x: 0, y: 0 }, { x: 4, y: 1 })).toMatchObject({ why: expect.any(String) });
    expect(host.net_ask('net.road', { x: 0, y: 0, __proto__: { x: 9 } }, { x: 1e12, y: 0 })).toMatchObject({ why: expect.any(String) });
    // The world keeps at most so many asks: a file that says more is read up to the ceiling, and nothing more is kept.
    const full = { asks: Array.from({ length: NET_LUA.asks }, (_, i) => ({ id: `ask-${i + 1}`, net: 'net.road', from: [0, i], to: [4, i], by: 'altro', at: -1e9 })) };
    k.applyFiles({ ...k.repo.working, [Kernel.NETS_FILE]: JSON.stringify(full) });
    expect(host.net_ask('net.road', { x: 0, y: 100 }, { x: 4, y: 100 })).toMatchObject({ why: expect.stringMatching(/già/) });
    expect(k.netAsks()).toHaveLength(NET_LUA.asks);
    // What the world keeps of the nets stays home.
    expect(playerFiles(k.files)[Kernel.NETS_FILE]).toBeUndefined();
    expect(publicFiles(k.files)[Kernel.NETS_FILE]).toBeUndefined();
  });

  it('V-060 in una partita di molti un viandante viaggia su una rete solo per una sua azione', async () => {
    const k = await Kernel.boot({ files: withNets(bundledFiles, ['net.road']), store: memoryStore(), ai: new MockAiModels() });
    const host = hostOf(k);
    const many = k as unknown as { manyPlayers(): boolean; wandererEntity: number; rides: Map<number, unknown> };
    many.manyPlayers = () => true;
    const p = k.wandererPos();
    const way = [{ x: Math.floor(p.x), y: Math.floor(p.y) }, { x: Math.floor(p.x) + 1, y: Math.floor(p.y) }];
    expect(host.net_ride(many.wandererEntity, way)).toBe(false);
    expect(many.rides.size).toBe(0);
  });

  it('V-060 world.net_ride rifiuta velocità, giri o corsie fuori misura, giri su vie aperte, corsie fuori sede e chiavi sconosciute', async () => {
    expect(NET_LUA.maxSpeed).toBeLessThanOrEqual(16);
    expect(NET_LUA.maxLaps).toBeLessThanOrEqual(16);
    expect(NET_LUA.maxLane).toBeLessThanOrEqual(4);
    expect(ENTITY_PARTS).not.toContain('service' as never);
    expect(ENTITY_PARTS).not.toContain('track_runner' as never);

    // Pure option bounds: invalid speeds, laps, lanes, types, unknown keys are rejected.
    expect(readRideOptions(undefined)).toEqual({ speed: NET_LUA.speed, laps: 1, lane: 0 });
    expect(readRideOptions({})).toEqual({ speed: NET_LUA.speed, laps: 1, lane: 0 });
    expect(readRideOptions({ speed: 5, laps: 2, lane: -1.5 })).toEqual({ speed: 5, laps: 2, lane: -1.5 });
    for (const bad of [
      { speed: 0 },
      { speed: -3 },
      { speed: NaN },
      { speed: Infinity },
      { speed: NET_LUA.maxSpeed + 0.1 },
      { speed: 'veloce' },
      { laps: 0 },
      { laps: -1 },
      { laps: 1.5 },
      { laps: NaN },
      { laps: NET_LUA.maxLaps + 1 },
      { laps: '2' },
      { lane: NET_LUA.maxLane + 0.1 },
      { lane: -NET_LUA.maxLane - 0.1 },
      { lane: NaN },
      { lane: Infinity },
      { lane: 'destra' },
      { speed: 5, extra: 1 },
      'fast',
      42,
      [5],
    ]) {
      expect(readRideOptions(bad), JSON.stringify(bad)).toBeUndefined();
    }
    expect(isClosedWay([[0, 0], [1, 0], [2, 0], [3, 0]])).toBe(false);
    expect(isClosedWay([[0, 0], [1, 0], [1, 1], [0, 1]])).toBe(true);
    expect(isClosedWay([[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]])).toBe(true);

    // On a real world with a precinct track: out-of-range options, laps on an open way, and a lane stepping off the seat are refused.
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, setting: 'aurora', complexes: true, ai: { ...cfg.ai, maxModels: 0 } }, null, 2) + '\n' };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    await k.planAhead(0, 0);
    const { readBound } = await import('../../src/kernel/precinct');
    const hip = readBound(k.files)[0];
    for (let j = 0; j < hip.h; j++) for (let i = 0; i < hip.w; i++) await k.planAhead(hip.x + i, hip.y + j);
    const host = hostOf(k);
    const S = k.config.chunkSize;
    const south = host.net_near('precinct.ippodromo.1', (hip.x + 1.5) * S, (hip.y + 2.5) * S, 8) as { x: number; y: number };
    const openWay = host.net_route('precinct.ippodromo.1', south.x, south.y, south.x + 6, south.y) as Array<{ x: number; y: number }>;
    expect(openWay && openWay.length).toBeGreaterThan(4);
    const runner = k.ecs.spawn({ pos: { x: south.x + 0.5, y: south.y + 0.5, z: k.groundAt(south.x + 0.5, south.y + 0.5) }, body: { r: 0.25 } });
    // Out-of-bounds speed / laps / lane refused.
    expect(host.net_ride(runner, openWay, { speed: NET_LUA.maxSpeed + 5 })).toBe(false);
    expect(host.net_ride(runner, openWay, { speed: -1 })).toBe(false);
    expect(host.net_ride(runner, openWay, { speed: NaN })).toBe(false);
    expect(host.net_ride(runner, openWay, { laps: NET_LUA.maxLaps + 1 })).toBe(false);
    expect(host.net_ride(runner, openWay, { laps: 0 })).toBe(false);
    expect(host.net_ride(runner, openWay, { lane: NET_LUA.maxLane + 1 })).toBe(false);
    expect(host.net_ride(runner, openWay, { lane: NaN })).toBe(false);
    // Multiple laps on an open way refused (would jump from end to start).
    expect(host.net_ride(runner, openWay, { laps: 2 })).toBe(false);
    // A lane within maxLane that steps off the net onto non-net tiles is refused (rule 10).
    expect(host.net_ride(runner, openWay, { lane: 3 })).toBe(false);
    // Valid options on the same open way succeed.
    expect(host.net_ride(runner, openWay, { speed: 4, laps: 1, lane: 0.5 })).toBe(true);
  }, 120_000);
});
