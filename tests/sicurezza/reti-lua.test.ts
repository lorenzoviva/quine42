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
import { NET_LUA, readAsks, readPoints, routeOn } from '../../src/kernel/netlua';
import type { Host } from '../../src/kernel/sandbox';
import { playerFiles, publicFiles } from '../../src/session/files';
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
});
