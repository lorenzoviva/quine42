// V-084 (T839, ADR-0461): the vehicles a module sends along the roads. The kernel drives them (`world.net_drive`), so what a module can do with that is bounded: only what it made itself with
// `world.spawn`, never the car of a wanderer, a parked one, another module's, never a wanderer at the controls (rule 1); so many of them in the world, so many ways, within the loaded places (rule 8e);
// whatever it says they run onto nobody and leave no road; an option that is none is a no, not an error (rule 7). Who gets on one is not driven away against their will: they sit, and get off where it stands.
import { beforeAll, describe, expect, it } from 'vitest';
import { MemoryChunks } from '../../src/kernel/chunks';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { DRIVE_REASONS, LUA_LIMITS } from '../../src/kernel/contract';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { awayFrom, type Rolling, type WheelRides } from '../../src/kernel/wheelrides';
import { ENTITY_PARTS } from '../../src/session/protocol';
import { wateredFiles } from '../idrografia-mondo';
import { planAll, townSite, withNets, withTown } from '../reti-luoghi-criteri';
import { SAID } from '../strade';

type Id = number;
interface Road { half: number; laid: boolean; points: Array<{ x: number; y: number }>; from: { x: number; y: number } }
interface Inner {
  wheels: WheelRides;
  luaModule?: string;
  rolling(id: Id): Rolling | undefined;
  sandbox: { host: { spawn_module(m: string, x: number, y: number): Id | undefined; net_drive(id: unknown, via: unknown, o?: unknown): unknown; net_roads(x: unknown, y: unknown, r: unknown): unknown; release(id: unknown): unknown } };
  manyPlayers(): boolean;
}
const CAR = 'obj.prova-auto', MINE = 'sys.wander', THEIRS = 'sys.follow';

describe('V-084 · i mezzi che un modulo manda per le strade', () => {
  let k: Kernel, K: Inner, road: Road, at: [number, number];
  /** What a module of the world would do, as it. */
  const as = <T,>(module: string | undefined, fn: () => T): T => {
    const was = K.luaModule;
    K.luaModule = module;
    try {
      return fn();
    } finally {
      K.luaModule = was;
    }
  };
  const drive = (module: string, id: unknown, via: unknown, o?: unknown): unknown => as(module, () => (K as unknown as { netDrive(id: unknown, via: unknown, o?: unknown): unknown }).netDrive(id, via, o));
  const spawn = (module: string, x: number, y: number): Id => as(module, () => K.sandbox.host.spawn_module(CAR, x, y))!;
  const turn = () => new Promise<void>((r) => void setImmediate(r));
  const run = async (seconds: number, each?: () => void) => {
    for (let i = 0; i < seconds * 30; i++) (k.tick(1 / 30), each?.(), i % 8 || (await turn()));
  };
  const stand = (x: number, y: number) => (Object.assign(k.wandererPos(), { x: 0, y: 0 }), Object.assign(k.carpet()!, { ox: x, oy: y }));

  beforeAll(async () => {
    const boot = (files: Record<string, string>) => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    const base = wateredFiles('hills', 1337);
    at = townSite(await boot(base));
    const files: Record<string, string> = { ...withTown(withNets(base, ['net.road', 'net.street']), at, 3) };
    files[`modules/${CAR}/manifest.json`] = JSON.stringify({ id: CAR, name: 'Auto di prova', kind: 'entity', version: '0.1.0', origin: 'agente', description: 'prova', appearance: { glyph: 'M', color: '#888888', look: 'x', model: 'landcraft-car', class: 'landcraft' }, physics: { solid: true, radius: 0.4 }, vehicle: { medium: 'land', kind: 'car', ...SAID.car } });
    // The seed's own traffic is not at home: here only who tries it is.
    const path = 'modules/sys.traffic/manifest.json', m = JSON.parse(files[path]);
    m.singleton.traffic.most = 0;
    files[path] = JSON.stringify(m);
    k = await boot(files);
    K = k as unknown as Inner;
    k.carpet()!.active = false;
    await planAll(k, Array.from({ length: 25 }, (_, i) => [at[0] - 2 + (i % 5), at[1] - 2 + Math.floor(i / 5)] as [number, number]));
    stand(at[0] * 18 + 6, at[1] * 18 + 6);
    await run(3);
    const seen = K.sandbox.host.net_roads(at[0] * 18, at[1] * 18, 40) as { value?: Road[] } | Road[];
    road = (Array.isArray(seen) ? seen : seen.value!).find((r) => r.laid && r.points.length === 2 && Math.hypot(r.points[1].x - r.points[0].x, r.points[1].y - r.points[0].y) > 17)!;
    expect(road).toBeDefined();
  }, 300_000);

  /** A stretch of the road, well within it. */
  const along = (a: number, b: number) => ((p, q, l) => [a, b].map((d) => ({ x: p.x + ((q.x - p.x) * d) / l, y: p.y + ((q.y - p.y) * d) / l })))(road.points[0], road.points[1], 18);

  it('V-084 un modulo guida solo ciò che ha fatto lui: non il mezzo di un viandante, non uno parcheggiato, non quello di un altro modulo, non una persona', () => {
    const [p] = along(5, 13), mine = spawn(MINE, p.x, p.y), parked = k.spawnModuleEntity(k.modules.get(CAR)!, p.x + 40, p.y);
    expect(drive(THEIRS, mine, along(5, 13))).toBe('made');
    expect(drive(MINE, parked, along(5, 13))).toBe('made');
    expect(drive(MINE, k.wandererEntity, along(5, 13))).toBe('made');
    for (const junk of [undefined, null, '7', NaN, Infinity, 1e9, {}, { valueOf: () => mine }]) expect(drive(MINE, junk, along(5, 13))).toBe('made');
    // Nobody but a body it made sits at its controls: never a wanderer.
    expect(drive(MINE, mine, along(5, 13), { start: true, driver: k.wandererEntity })).toBe('way');
    expect(drive(MINE, mine, along(5, 13), { start: true, driver: parked })).toBe('way');
    // One somebody holds the helm of is theirs.
    k.ecs.get(mine, 'vehicle').helm = 'me';
    expect(drive(MINE, mine, along(5, 13))).toBe('driven');
    delete k.ecs.get(mine, 'vehicle').helm;
    // No module at all: not from the console of a rune.
    expect(as(undefined, () => (K as unknown as { netDrive(id: unknown, via: unknown): unknown }).netDrive(mine, along(5, 13)))).toBe('made');
    k.ecs.destroy(mine);
    k.ecs.destroy(parked);
    expect(Object.keys(DRIVE_REASONS).sort()).toEqual(['driven', 'made', 'many', 'moving', 'road', 'taken', 'way']);
  });

  it('V-084 un mezzo che dice di andare da sé, e che nessuno manda, è un mezzo che si guida', async () => {
    const [p] = along(5, 13);
    for (const said of ['open', 'shut', 'x', {}, true]) {
      const id = spawn(MINE, p.x, p.y);
      k.ecs.get(id, 'vehicle').run = said;
      await run(0.1);
      expect(k.ecs.get(id, 'vehicle').run, String(said)).toBeUndefined();
      // Of one the kernel drives it is the kernel that says it.
      expect(drive(MINE, id, along(5, 13), { start: true })).toBe(true);
      expect(k.ecs.get(id, 'vehicle').run).toBe('shut');
      as(MINE, () => K.sandbox.host.release(id));
      expect(k.ecs.get(id, 'vehicle').run).toBeUndefined();
      k.ecs.destroy(id);
      await run(0.1);
    }
  });

  it('V-084 una via che non è una via, un’opzione che non è un’opzione, un posto fuori dalle strade: un no, mai un errore', () => {
    const [p] = along(5, 13), id = spawn(MINE, p.x, p.y), before = k.faults.list().length;
    for (const via of [undefined, null, 3, 'x', [], [{}], [{ x: 0, y: 0 }], [{ x: NaN, y: 0 }, { x: 1, y: 0 }], [{ x: 0, y: 0 }, { x: Infinity, y: 0 }], { length: 1e9 }, Array.from({ length: 5000 }, (_, x) => ({ x, y: 0 }))]) expect(drive(MINE, id, via), JSON.stringify(via)?.slice(0, 40)).toBe('way');
    for (const o of [{ speed: 1e9 }, { speed: -1 }, { lane: 50 }, { wait: 1e9 }, { near: NaN }, { patience: 0 }, { gate: { from: 0, open: 1, every: 0 } }, { gate: 'x' }, { toString: 1 }, { strada: true }, 7]) expect(drive(MINE, id, along(5, 13), o), JSON.stringify(o)).toBe('way');
    // Off the roads, through the houses, into places that are not here.
    expect(drive(MINE, id, [{ x: p.x + 7, y: p.y + 7 }, { x: p.x + 14, y: p.y + 9 }])).toBe('road');
    expect(drive(MINE, id, [{ x: 1e6, y: 1e6 }, { x: 1e6 + 9, y: 1e6 }])).toBe('road');
    for (const [x, y, r] of [[NaN, 0, 9], ['0', 0, 9], [0, 0, Infinity], [{}, [], null]]) expect(K.sandbox.host.net_roads(x, y, r)).toMatchObject({ value: [] });
    const seen = K.sandbox.host.net_roads(at[0] * 18, at[1] * 18, 1e9) as { value?: unknown[] } | unknown[];
    expect((Array.isArray(seen) ? seen : seen.value!).length).toBeLessThanOrEqual(LUA_LIMITS.roads.stretches.value);
    expect(k.faults.list().length).toBe(before);
    k.ecs.destroy(id);
  });

  it('V-084 quanti ne vuole un modulo, il mondo ne tiene sedici, con quattro vie ciascuno', async () => {
    const ids: Id[] = [];
    let ok = 0, many = 0;
    for (let i = 0; i < 40; i++) {
      const id = spawn(MINE, road.points[0].x, road.points[0].y);
      if (id === undefined) break;
      ids.push(id);
      const r = drive(MINE, id, along(5, 13));
      if (r === true) ok++;
      else expect(r).toBe('many'), many++;
    }
    expect(ok).toBe(LUA_LIMITS.roads.vehicles.value);
    expect(many).toBeGreaterThan(0);
    const more = Array.from({ length: 10 }, () => drive(MINE, ids[0], along(13, 5), { after: true }));
    expect(more.filter((r) => r === true)).toHaveLength(LUA_LIMITS.roads.ahead.value - 1);
    // Another module does not stop them, their own does: they are vehicles as the others, and the world has room again.
    as(MINE, () => ids.forEach((id) => K.sandbox.host.release(id)));
    expect(K.wheels.size).toBe(0);
    for (const id of ids) k.ecs.destroy(id);
  });

  it('V-084 mandato contro un viandante si ferma prima di lui, quanto a lungo insista chi lo manda', async () => {
    const [p, q] = along(4, 14), l = Math.hypot(q.x - p.x, q.y - p.y), [ux, uy] = [(q.x - p.x) / l, (q.y - p.y) / l];
    const id = spawn(MINE, p.x, p.y);
    // In the middle of its lane, where it means to go.
    stand(p.x + ux * 7 - uy, p.y + uy * 7 + ux);
    expect(drive(MINE, id, along(3, 15), { start: true, lane: 1, speed: 9, patience: 60 })).toBe(true);
    let near = Infinity, moved = 0;
    await run(12, () => {
      const r = K.rolling(id), w = k.wandererAt('me')!;
      if (!r) return;
      near = Math.min(near, awayFrom(r.box, r.pose, w.x, w.y));
      moved = Math.max(moved, K.wheels.seen(id)?.s ?? 0);
      // It asks again and again, faster: no, it goes already; or it stands, and is asked the same.
      drive(MINE, id, along(3, 15), { lane: 1, speed: 9, patience: 60 });
    });
    expect(near).toBeGreaterThan(0.3);
    k.ecs.destroy(id);
    await run(0.2);
    expect(K.wheels.size).toBe(0);
  }, 60_000);

  it('V-084 il modulo tolto lascia i suoi mezzi al mondo, e a un client non arriva niente di chi li manda', async () => {
    const [p] = along(4, 14), id = spawn(MINE, p.x, p.y);
    stand(p.x + 30, p.y + 30);
    expect(drive(MINE, id, along(3, 15), { start: true, lane: 1 })).toBe(true);
    const entry = k.modules.get(MINE)!;
    k.modules.delete(MINE);
    await run(11);
    expect(K.wheels.has(id)).toBe(false);
    k.modules.set(MINE, entry);
    for (const part of ['on_road', 'drives', 'traffic', 'traffic_now']) expect(ENTITY_PARTS).not.toContain(part as never);
    // In a mirror nobody drives.
    const mirror = await Kernel.boot({ files: k.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
    expect((mirror as unknown as { netDrive(id: unknown, via: unknown): unknown }).netDrive(id, along(3, 15))).toBe('made');
    expect((mirror as unknown as Inner).wheels.size).toBe(0);
  }, 120_000);
});
