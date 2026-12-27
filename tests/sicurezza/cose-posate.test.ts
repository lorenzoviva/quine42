// V-070 (T775, ADR-0428): what the modules put in the world and the forms they change. What must hold: a module that puts things down, makes
// entities or changes forms without end stops at its ceilings, in a tick, in an hour, in a place, in the universe (rules 7, 8e); no way is
// closed by what it puts down, one thing at a time or all around somebody (rule 10); a thing is taken away only by who put it there, and the plan
// says who that was (rule 8b); a plan written by hand is read without trusting it; a line of the carpet, a mirror and a wanderer's body are
// out of its reach.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { LUA_LIMITS, LUA_PLACE_REASONS } from '../../src/kernel/contract';
import { Kernel, MOVE_AREA, type KernelOptions } from '../../src/kernel/kernel';
import { walkGroups, type TileArea } from '../../src/kernel/moving';
import { placedOrigin } from '../../src/kernel/placedthings';
import { memoryStore } from '../../src/kernel/repo';
import { MemoryChunks } from '../../src/kernel/chunks';
import type { FileMap } from '../../src/kernel/types';
import { alone, byOrigin, formsReady, freeSpots, HAND, placedOf, run, world } from '../cose-posate';
import { developAll } from '../espressivita/banco';

const DT = 1 / 60;
const T = LUA_LIMITS.things, F = LUA_LIMITS.forms;

const boot = (opts: Partial<KernelOptions> = {}): Promise<Kernel> => Kernel.boot({ files: world(), store: memoryStore(), ai: new MockAiModels(), ...opts });
const opened = async (ready = true, opts: Partial<KernelOptions> = {}): Promise<Kernel> => {
  const k = await boot(opts);
  await developAll(k);
  if (ready) await formsReady(k, 'obj.chest', 'prova.cancello', 'prova.masso', 'prova.scrigno');
  k.carpet()!.active = false;
  alone(k);
  k.tick(DT);
  return k;
};
const faults = (k: Kernel): string[] => k.faults.list().map((f) => f.key).filter((key) => key.startsWith('module:prova.'));
const pass = (k: Kernel, ticks: number): void => {
  for (let i = 0; i < ticks; i++) k.tick(DT);
};
/** A line written on the carpet, run as the kernel runs one. */
const line = (k: Kernel, src: string): string | null => {
  expect(k.sandbox.setLine('prova', src)).toBeNull();
  const self = k as unknown as { lineRunning: boolean };
  self.lineRunning = true;
  try {
    return k.sandbox.runLine('prova', true);
  } finally {
    self.lineRunning = false;
  }
};

/** The tiles a body walks from the wanderer's, around them: what it reaches in the area the kernel looks at. */
function reached(k: Kernel, reach = MOVE_AREA): Set<string> {
  const c = k.wandererCarpet();
  const area: TileArea = { col: Math.floor(c.x) - reach, row: Math.floor(c.y) - reach, cols: 2 * reach + 1, rows: 2 * reach + 1 };
  const steps = k as unknown as { stepsBetween(c: number, r: number, nc: number, nr: number, body: number): boolean };
  const groups = walkGroups(area, { passable: (x, y) => k.tileAt(x, y) !== undefined && k.free(x + 0.5, y + 0.5, 0.35), step: (x, y, nx, ny) => steps.stepsBetween(x, y, nx, ny, 0.35) });
  const own = groups[reach * area.cols + reach];
  const out = new Set<string>();
  for (let i = 0; i < groups.length; i++) if (own >= 0 && groups[i] === own) out.add(`${area.col + (i % area.cols)},${area.row + Math.floor(i / area.cols)}`);
  return out;
}

/** The middle of seven tiles by seven a body walks all over, in the places loaded. */
function clearing(k: Kernel): { x: number; y: number } {
  const S = k.config.chunkSize;
  const plain = (c: number, r: number): boolean => k.palette[k.tileAt(c, r) ?? '']?.layer === 'ground' && k.free(c + 0.5, r + 0.5, 0.45);
  for (const ch of k.chunks.values()) {
    if (ch.stage !== 'planned' || Math.max(Math.abs(ch.cx), Math.abs(ch.cy)) > 1) continue;
    for (let r = 3; r < S - 3; r++)
      for (let c = 3; c < S - 3; c++) {
        let ok = true;
        for (let j = -3; j <= 3 && ok; j++) for (let i = -3; i <= 3 && ok; i++) ok = plain(ch.cx * S + c + i, ch.cy * S + r + j);
        if (ok) return { x: ch.cx * S + c + 0.5, y: ch.cy * S + r + 0.5 };
      }
  }
  throw new Error('nessuna radura');
}

describe('V-070 · ciò che i moduli mettono nel mondo', () => {
  it('V-070 i tetti sono questi: chi ne allarga uno lo dice qui', () => {
    expect(Object.fromEntries(Object.entries(T).map(([n, l]) => [n, l.value]))).toEqual({ asks: 8, minute: 120, hour: 60, place: 48, universe: 4000, state: 1024, alive: 256 });
    expect(Object.fromEntries(Object.entries(F).map(([n, l]) => [n, l.value]))).toEqual({ changes: 8, shows: 64, reads: 16, minute: 240, voxels: 128_000 });
    expect(Object.keys(LUA_PLACE_REASONS)).toEqual(['module', 'often', 'thing', 'unique', 'nowhere', 'ground', 'taken', 'lying', 'rune', 'someone', 'door', 'split', 'state', 'full', 'hour', 'world']);
  });

  it('V-070 chi posa senza fine si ferma: alla quota del tick, col suo guasto, che passa; all’ora; al luogo; all’universo', async () => {
    const k = await opened();
    const c = k.wandererCarpet();
    const flood = run(k, 'many', 'prova.scrigno', Math.floor(c.x) + 0.5, Math.floor(c.y) + 3.5, 500);
    expect(flood.put).toBeLessThanOrEqual(T.asks.value);
    expect(flood.whys.often).toBe(500 - T.asks.value);
    expect(faults(k)).toEqual([`module:${HAND}:place`]);
    // Its share alone: another module puts its own.
    expect(k.runModule('prova.altra', 'many', 'prova.scrigno', c.x, c.y + 5, 1).value).not.toMatchObject({ whys: { often: 1 } });
    pass(k, 70);
    expect(faults(k)).toEqual([]);
    // Asking at every tick where it does not go is work as well (whether a way is closed is found by walking it): so many a minute.
    const [wall] = freeSpots(k, 'prova.masso', 1);
    k.time += 61;
    k.tick(DT);
    expect(run(k, 'put', 'prova.masso', wall.x, wall.y, 0).id).toBeTypeOf('number');
    const said: Record<string, number> = {};
    for (let i = 0; i < 200; i++) {
      k.tick(DT);
      const { why } = run(k, 'put', 'prova.masso', wall.x, wall.y, 0);
      said[why] = (said[why] ?? 0) + 1;
    }
    expect(said).toEqual({ taken: T.minute.value - 1, often: 200 - T.minute.value + 1 });
    k.time += 61;
    pass(k, 70);

    // The place: whoever asks, so many and no more; what is refused is not in the plan.
    const S = k.config.chunkSize;
    const fill = (key: string, by = HAND): Record<string, number> => {
      const [cx, cy] = key.split(',').map(Number);
      const whys: Record<string, number> = {};
      for (let i = 0; i < S * S; i++) {
        // Six a tick, three seconds and a half apart: within the shares of the tick and of the minute.
        if (i % 6 === 0) (k.time += 3.5), k.tick(DT);
        const r = k.runModule(by, 'put', 'prova.scrigno', cx * S + (i % S) + 0.5, cy * S + Math.floor(i / S) + 0.5, 0).value as { id?: number; why?: string };
        whys[r.why ?? 'put'] = (whys[r.why ?? 'put'] ?? 0) + 1;
      }
      return whys;
    };
    // Its hour first: one module does not fill the world.
    const hour = fill('0,0');
    expect(hour.full ?? 0).toBeGreaterThan(0);
    expect(placedOf(k)).toHaveLength(T.place.value);
    fill('1,0');
    const mine = [...k.chunks.keys()].flatMap((key) => placedOf(k, key)).filter((t) => t.by === HAND);
    expect(mine).toHaveLength(T.hour.value);
    expect(fill('0,1').hour).toBeGreaterThan(0);
    k.time += 3601;
    expect(fill('0,1').put).toBeGreaterThan(0);
    // The shortfalls keep what a module could not do (T776).
    expect(k.shortfalls.list().filter((s) => s.needs?.name === 'world.place').length).toBeGreaterThan(0);

    // The universe: the places nobody sees count as well.
    const save = k as unknown as { placeWritten(key: string, plan: unknown): void; worldKey(): string };
    const thing = { module: 'prova.scrigno', x: 0, y: 0, yaw: 0, by: HAND };
    for (let i = 0; i < 90; i++) save.placeWritten(`${save.worldKey()}${1000 + i},0`, { place: { name: 'Lontano' }, layout: 'village', placed: Array.from({ length: T.place.value }, (_, n) => ({ ...thing, n })) });
    k.time += 3601;
    const last = fill('-1,0');
    expect(last.put ?? 0).toBe(0);
    expect(last.world).toBeGreaterThan(0);
  }, 240_000);

  it('V-070 le entità create da un modulo hanno un tetto: oltre non nasce niente, e ciò che se ne va lascia il posto', async () => {
    const k = await opened();
    const c = k.wandererCarpet();
    const before = k.ecs.alive.size;
    // The two ways count together.
    expect(run(k, 'spawn', 'prova.scrigno', c.x + 4, c.y, 200)).toBe(200);
    expect(run(k, 'bareSpawn', 5000)).toBe(T.alive.value - 200);
    expect(k.ecs.alive.size - before).toBe(T.alive.value);
    expect(faults(k)).toEqual([`module:${HAND}:spawn`]);
    // Each module its own share; the kernel's own things are no module's.
    expect(k.runModule('prova.altra', 'bareSpawn', 3).value).toBe(3);
    expect(k.spawnModuleEntity(k.modules.get('prova.masso')!, c.x + 6, c.y)).toBeTypeOf('number');
    const some = k.ecs.query('prova_nuda').slice(0, 10);
    for (const id of some) k.runModule(HAND, 'drop', id);
    expect(run(k, 'bareSpawn', 50)).toBe(10);
    pass(k, 70);
    expect(faults(k)).toEqual([]);
    // What the effects of an action make is a wanderer's doing, one at a time: the ceiling is not theirs to meet.
    for (let i = 0; i < 300; i++) k.runModule('core.effects', 'apply', undefined, k.wandererEntity, { type: 'create_item', item: 'item.pane', quantity: 1 }, c.x, c.y);
    expect(k.ecs.query('pickup').filter((id) => k.ecs.get(id, 'pickup').item === 'item.pane').length).toBeGreaterThanOrEqual(300);
  }, 120_000);

  it('V-070 una riga del tappeto non posa niente, e le sue entità hanno un tetto solo per tutte', async () => {
    const k = await opened();
    const [at] = freeSpots(k, 'prova.scrigno', 1);
    expect(line(k, `world.place("prova.scrigno", ${at.x}, ${at.y})`)).toBe('nil');
    expect(placedOf(k)).toEqual([]);
    const before = k.ecs.alive.size;
    // A line runs at every tick: without the ceiling, sixty entities a second for ever.
    for (let i = 0; i < T.alive.value + 100; i++) line(k, 'ecs.spawn({ prova_nuda = { n = 1 } })');
    expect(k.ecs.alive.size - before).toBe(T.alive.value);
  }, 120_000);

  it('V-070 un luogo non si chiude: attorno a chi sta lì resta sempre una via, coi modelli pronti e senza', async () => {
    for (const ready of [true, false]) {
      const k = await opened(ready);
      // In the open: seven tiles by seven with nothing on them.
      const at = clearing(k);
      const c = k.wandererCarpet();
      Object.assign(k.carpet()!, { ox: k.carpet()!.ox + at.x - c.x, oy: k.carpet()!.oy + at.y - c.y });
      k.tick(DT);
      const before = reached(k);
      expect(before.size).toBeGreaterThan(40);
      // A ring of blocks two tiles around them, asked tile by tile, more than once, by two modules.
      const col = Math.floor(at.x), row = Math.floor(at.y);
      const whys: Record<string, number> = {};
      let put = 0;
      for (let round = 0; round < 3; round++)
        for (let i = 0; i < 16; i++) {
          const side = Math.floor(i / 4), n = (i % 4) - 2;
          const [dc, dr] = [[n, -2], [2, n], [-n, 2], [-2, -n]][side];
          k.tick(DT);
          const r = k.runModule(round % 2 ? 'prova.altra' : HAND, 'put', 'prova.masso', col + dc + 0.5, row + dr + 0.5, 0).value as { id?: number; why?: string };
          if (r.id !== undefined) put++;
          else whys[r.why!] = (whys[r.why!] ?? 0) + 1;
        }
      expect(put, `pronti: ${ready}`).toBeGreaterThan(5);
      expect(whys.split ?? 0, `pronti: ${ready} ${JSON.stringify(whys)}`).toBeGreaterThan(0);
      // With every form ready at last: what they walked to and is not under a block, they still walk to.
      await formsReady(k, 'prova.masso');
      k.tick(DT);
      const after = reached(k);
      const blocked = new Set([...k.chunks.keys()].flatMap((key) => placedOf(k, key)).map((t) => `${Math.floor(t.x)},${Math.floor(t.y)}`));
      expect([...before].filter((t) => !after.has(t) && !blocked.has(t)), `pronti: ${ready}`).toEqual([]);
    }
  }, 240_000);

  it('V-070 il piano dice chi ha posato, e toglie solo chi ha posato; ciò che un modulo tiene di una cosa è suo', async () => {
    const k = await opened();
    const [a] = freeSpots(k, 'prova.scrigno', 1);
    const id = run(k, 'put', 'prova.scrigno', a.x, a.y, 0, { di: 'Berta' }).id;
    expect(placedOf(k)[0].by).toBe(HAND);
    expect(k.runModule('prova.altra', 'away', id).value).toBe(false);
    expect(k.runModule('prova.altra', 'kept', placedOrigin('0,0', 0)).value ?? undefined).toBeUndefined();
    // An origin a module writes on an entity of its own does not make it a thing of another's.
    k.runModule('prova.altra', 'bareSpawn', 1);
    const fake = k.ecs.query('prova_nuda')[0];
    k.ecs.set(fake, 'origin', { key: '0,0#p0' });
    expect(k.runModule('prova.altra', 'away', fake).value).toBe(false);
    expect(placedOf(k)).toHaveLength(1);
    expect(run(k, 'away', id)).toBe(true);
  }, 60_000);

  it('V-070 un piano scritto a mano si legge senza fidarsi: ciò che non è una cosa posata non c’è, e il resto entro il tetto', async () => {
    const chunks = new MemoryChunks();
    const first = await opened(true, { chunks });
    const [at] = freeSpots(first, 'prova.scrigno', 1);
    run(first, 'put', 'prova.scrigno', at.x, at.y, 0);
    await new Promise((r) => setTimeout(r, 700));
    const key = (await chunks.keys()).find((x) => /[^-\d]0,0$/.test(x))!;
    const { plan } = (await chunks.load(key))!;
    const thing = { module: 'prova.scrigno', x: at.x, y: at.y, yaw: 0, by: HAND };
    const wild = [null, 'x', { ...thing, n: 1e300 }, { ...thing, n: 0, module: '../../x' }, { ...thing, n: 1, x: 1e9 }, { ...thing, n: 2, module: 'npc.villager' }, { ...thing, n: 3, module: 'vehicle.capsule' }, { ...thing, n: 4, module: 'non.esiste' }];
    await chunks.save(key, { plan: { ...plan, placedNext: NaN, placed: [...wild, ...Array.from({ length: 5000 }, (_, i) => ({ ...thing, n: 10 + i }))] as never } });
    const k = await opened(true, { chunks, files: { ...first.files } as FileMap });
    const made = k.ecs.query('origin').filter((id) => String(k.ecs.get(id, 'origin').key).startsWith('0,0#p'));
    expect(made.length).toBeGreaterThan(0);
    expect(made.length).toBeLessThanOrEqual(T.place.value);
    for (const id of made) expect(k.ecs.get(id, 'module').id).toBe('prova.scrigno');
    expect(k.faults.list().filter((f) => !f.key.startsWith('tick:'))).toEqual([]);
    // Full: nothing more goes there, and what goes away leaves its room.
    k.tick(DT);
    expect(run(k, 'put', 'prova.scrigno', at.x, at.y, 0).why).toBe('full');
    expect(run(k, 'away', byOrigin(k, '0,0#p10'))).toBe(true);
    expect(placedOf(k).length).toBeLessThan(T.place.value);
  }, 120_000);

  it('V-070 uno specchio non posa, non toglie e non cambia forme', async () => {
    const k = await opened();
    const [at] = freeSpots(k, 'prova.cancello', 1);
    const mirror = await boot({ mirror: true, files: { ...k.files } as FileMap });
    expect(run(mirror, 'put', 'prova.scrigno', at.x, at.y, 0).why).toBe('module');
    const gate = mirror.spawnModuleEntity(mirror.modules.get('prova.cancello')!, at.x, at.y);
    await formsReady(mirror, 'prova.cancello');
    expect(run(mirror, 'act', gate, 'close')).toBe(false);
    expect(run(mirror, 'reset', gate)).toBe(false);
    expect(Array.from(run(mirror, 'acts', gate) ?? [])).toEqual([]);
    expect(run(mirror, 'away', gate)).toBe(false);
  }, 120_000);

  it('V-070 le forme: tante a tick per modulo e al minuto in tutto; una lettura ripetuta non costa; nessuno cambia il corpo di un viandante', async () => {
    const k = await opened();
    const [at] = freeSpots(k, 'prova.cancello', 1);
    const gate = run(k, 'put', 'prova.cancello', at.x, at.y, 0).id;
    k.tick(DT);
    expect(run(k, 'toggle', gate, 1000)).toBe(F.changes.value);
    expect(run(k, 'look', gate, 1000)).toBe(F.reads.value);
    expect(faults(k)).toEqual([`module:${HAND}:form`]);
    // In a minute of the world, all the modules together.
    let done = F.changes.value;
    for (let i = 0; i < 60; i++) {
      k.time -= DT;
      k.tick(DT);
      done += run(k, 'toggle', gate, 8);
      done += k.runModule('prova.altra', 'toggle', gate, 8).value as number;
    }
    expect(done).toBe(F.minute.value);
    k.time += 61;
    k.tick(DT);
    expect(run(k, 'toggle', gate, 2)).toBe(2);
    // A form as big as a house counts for as many voxels as it has, and the first of a tick is always done.
    const cost = (cells: number, steps: number): number => (k as unknown as { formCost(it: unknown): number }).formCost({ fc: { done: Array(steps).fill('open') }, f: { result: { grid: { cells: { length: cells } } } } });
    expect([cost(8000, 0), cost(1_000_000, 0), cost(1_000_000, 3), cost(40_000_000, 31)]).toEqual([1, 8, 32, F.minute.value]);
    k.tick(DT);
    expect(run(k, 'act', k.wandererEntity, 'close')).toBe(false);
    k.ecs.set(gate, 'remote', { id: 'anna' });
    expect(run(k, 'act', gate, 'close')).toBe(false);
  }, 120_000);
});
