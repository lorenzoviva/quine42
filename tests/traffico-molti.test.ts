// T839, ADR-0461: who goes along the roads by itself, in a game of many. The server drives them, for everybody: Anna and Bruno at two corners of a crossing see the same ones in the same places, turning
// at the same time, each with the same person at its controls; the line stands at its stop for both, Bruno gets on from his client and goes with it; no client sends anything along a road.
import { describe, expect, it } from 'vitest';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { turnBetween } from '../src/kernel/vehicle';
import type { Rolling, WheelRides } from '../src/kernel/wheelrides';
import { SessionServer } from '../src/session/server';
import type { ThinClient } from '../src/session/thin';
import type { LandKind } from '../src/mj/classes';
import { ask, thin } from './fleet';
import { wateredFiles } from './idrografia-mondo';
import { planAll, townSite, withNets, withTown } from './reti-luoghi-criteri';
import { SAID } from './strade';
import { carIn } from './treno-criteri';

type Id = number;
interface End { main?: true; here: boolean; ways?: number; x: number; y: number }
interface Inner { wheels: WheelRides; rolling(id: Id): Rolling | undefined; netRoadsSeen(x: number, y: number, r: number): Array<{ from: End; to: End }>; netDrive(id: unknown, via: unknown, o?: unknown): unknown }
const inner = (k: Kernel) => k as unknown as Inner;
const DT = 1 / 30;
const vehicle = (kind: LandKind): [string, string] => [`modules/obj.prova-${kind}/manifest.json`, JSON.stringify({ id: `obj.prova-${kind}`, name: `Mezzo di prova ${kind}`, kind: 'entity', version: '0.1.0', origin: 'agente', description: 'Un mezzo per le prove.', appearance: { glyph: 'M', color: '#888888', look: 'x', model: `landcraft-${kind}`, class: 'landcraft' }, physics: { solid: true, radius: 0.4 }, vehicle: { medium: 'land', kind, ...SAID[kind] } })];

describe('il traffico in molti (T839)', () => {
  it('Anna e Bruno vedono gli stessi mezzi agli stessi posti, con le stesse persone alla guida; Bruno sale sulla diligenza alla fermata e va con lei', async () => {
    const boot = (files: Record<string, string>) => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    const base = wateredFiles('hills', 1337, 'medievale'), at = townSite(await boot(base));
    const cfg = JSON.parse(base['universe.json']);
    const files: Record<string, string> = { ...withTown(withNets(base, ['net.road', 'net.street']), at, 3), ...Object.fromEntries((['carriage', 'cart', 'bicycle'] as const).map(vehicle)), 'universe.json': JSON.stringify({ ...cfg, game: { ...cfg.game, mode: 'multiplayer', death: 3 } }, null, 2) };
    const path = 'modules/sys.traffic/manifest.json', m = JSON.parse(files[path]);
    m.singleton.traffic.themes = [{ id: 'medievale', most: 6, one: 40 }];
    files[path] = JSON.stringify(m, null, 2);
    const k = await boot(files), K = inner(k), S = k.config.chunkSize;
    await planAll(k, Array.from({ length: 49 }, (_, i) => [at[0] - 3 + (i % 7), at[1] - 4 + Math.floor(i / 7)] as [number, number]));
    k.carpet()!.active = false;
    const server = new SessionServer(k), anna = await thin(server, 'anna', 'Anna'), bruno = await thin(server, 'bruno', 'Bruno'), all: ThinClient[] = [anna, bruno];
    const node = K.netRoadsSeen(at[0] * S, at[1] * S, 54).flatMap((r) => [r.from, r.to]).find((e) => e.main)!;
    const put = (id: string, x: number, y: number) => {
      k.as(id, () => {
        const p = k.wandererPos();
        delete p.z;
        Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
      });
      k.bus.emit('wanderer:pushed', { id });
    };
    const run = async (seconds: number, each?: () => void) => {
      for (let i = 0; i < seconds / DT; i++) {
        for (const c of all) (c.k.tick(DT), c.frame(DT));
        server.tick(DT);
        for (const id of k.ecs.query('needs')) for (const f of ['hunger', 'thirst', 'energy', 'health', 'oxygen']) if (typeof k.ecs.get(id, 'needs')[f] === 'number') k.ecs.get(id, 'needs')[f] = 100;
        each?.();
        if (i % 6 === 0) await new Promise<void>((r) => void setImmediate(r));
      }
    };
    put('anna', node.x + 7, node.y + 7);
    put('bruno', node.x - 7, node.y + 7);
    await run(20);
    // For a minute and a half, and as many again as it takes for two kinds to have gone by: each that is near them, in both their eyes.
    let far = 0, askew = 0, looks = 0, drivers = 0, moved = 0, missed = 0;
    const kinds = new Set<string>();
    const look = () => {
      for (const id of K.wheels.ids()) {
        const p = K.rolling(id)?.pose, s = K.wheels.seen(id)!;
        // Near both of them: farther than that a client is told of nothing.
        if (!p || !['anna', 'bruno'].every((w) => ((q) => Math.hypot(q.x - p.x, q.y - p.y) < 20)(k.wandererAt(w)!))) continue;
        const o = k.ecs.get(id, 'on_road'), mirrored = all.map((c) => carIn(k, c, id));
        if (!mirrored.every((e, i) => e !== undefined && ((q) => !!q && Math.hypot(q.x - p.x, q.y - p.y) < 4)(all[i].k.vehiclePose(e)))) {
          missed++;
          continue;
        }
        looks++;
        moved += Number(s.v > 1);
        kinds.add(String(k.ecs.get(id, 'module').id));
        for (const [i, c] of all.entries()) {
          const q = c.k.vehiclePose(mirrored[i])!;
          far = Math.max(far, Math.hypot(q.x - p.x, q.y - p.y));
          askew = Math.max(askew, Math.abs(turnBetween(q.heading, p.heading)));
          // The one at its controls sits in it on their screens too.
          if (o?.driver !== undefined) drivers += Number(c.k.ecs.query('carrier', 'module').some((e) => c.k.ecs.get(e, 'carrier').by === mirrored[i] && c.k.postureOf(e).seated));
        }
      }
    };
    for (let n = 0; n < 5 && (!n || kinds.size < 2); n++) await run(90, look);
    expect(looks).toBeGreaterThan(300);
    expect(missed).toBeLessThan(0.05 * looks);
    expect(moved).toBeGreaterThan(100);
    expect(kinds.size).toBeGreaterThan(1);
    expect(far).toBeLessThan(1.2);
    expect(askew).toBeLessThan(0.6);
    expect(drivers).toBeGreaterThan(1.8 * looks);
    // A client drives nobody along the roads: that is the world's.
    expect(inner(bruno.k).netDrive(carIn(k, bruno, K.wheels.ids()[0]), [{ x: 0, y: 0 }, { x: 9, y: 0 }])).toBe('made');
    // The line at one of its stops: Bruno gets on from his client.
    const open = () => K.wheels.ids().find((id) => K.wheels.seen(id)!.open);
    for (let n = 0; n < 260 && open() === undefined; n++) await run(1);
    const coach = open()!, v = K.rolling(coach)!, h = v.pose.heading;
    expect(coach).toBeDefined();
    put('bruno', v.pose.x - Math.cos(h) * (v.box[1] + 0.8), v.pose.y + Math.sin(h) * (v.box[1] + 0.8));
    await run(0.7);
    const his = carIn(k, bruno, coach);
    expect(bruno.k.actionsFor(his)[0]).toMatchObject({ id: 'board', enabled: true });
    // On his screen too E is for what has come.
    expect(bruno.k.targetInFront()).toBe(his);
    await ask(server, all, bruno.k.perform(his, 'board') as Promise<void>);
    expect(k.as('bruno', () => k.aboard())).toBe(coach);
    const from = { ...K.rolling(coach)!.pose };
    let away = 0;
    for (let n = 0; n < 60 && away < 8; n++) await run(1, () => (away = Math.max(away, Math.hypot(K.rolling(coach)!.pose.x - from.x, K.rolling(coach)!.pose.y - from.y))));
    expect(away).toBeGreaterThan(7);
    const b = k.wandererAt('bruno')!, now = K.rolling(coach)!.pose;
    expect(Math.hypot(b.x - now.x, b.y - now.y)).toBeLessThan(4);
    expect(bruno.k.aboard()).toBe(his);
    expect(k.faults.list()).toEqual([]);
  }, 900_000);
});
