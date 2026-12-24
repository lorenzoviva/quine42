// T785 (ADR-0422): what the modules read of the registries of the world, also where nobody is: the places written, the individuals, the
// ventures, field by field and as copies; the one line they write, in a chronicle; the draw that is the universe's own, the number of a text,
// the knobs of the lobby. The lists of the fields, the ceilings and what must never come out are in `sicurezza/registri-lua.test.ts`.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks, type ChunkStore } from '../src/kernel/chunks';
import { COEFFICIENT_KEYS } from '../src/kernel/coefficients';
import { LUA_KNOBS, LUA_LIMITS } from '../src/kernel/contract';
import { Kernel } from '../src/kernel/kernel';
import { MAX_KEPT } from '../src/kernel/npc/ventures';
import { memoryStore } from '../src/kernel/repo';
import { hash32, hashStr, steadyDraw } from '../src/kernel/rng';
import { Sandbox, type Host } from '../src/kernel/sandbox';
import type { FileMap } from '../src/kernel/types';
import { developAll } from './espressivita/banco';
import { withModules, type TestModule } from './eventi';
import { fakeHost } from './helpers';
import { peopleFile, READER, venturesFile } from './registri-lua';

const STEP = 1 / 20;

async function open(files: FileMap, chunks: ChunkStore = new MemoryChunks()): Promise<Kernel> {
  return Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks });
}

const LISTS = new Set(['places', 'people', 'ventures']);
const ask = (k: Kernel, fn: string, ...args: unknown[]): any => {
  const r = k.runModule('prova.lettore', fn, ...args);
  expect(r.failed, k.faults.list().map((f) => `${f.key}: ${f.message}`).join('; ')).toBe(false);
  // A reader asks many times in these tests: each time in a tick of its own.
  (k as unknown as { registryReads: { at: number } }).registryReads.at = -1;
  // Nothing is `null` out of Lua, and an empty list there is an empty table.
  if (LISTS.has(fn)) return Array.isArray(r.value) ? r.value : [];
  return r.value ?? undefined;
};

/** The wanderer goes far along x until `until` holds: the kernel lets the places go when many more are loaded than seen. */
async function goAway(k: Kernel, places: number, until: () => boolean): Promise<void> {
  for (let jump = 0; jump < 4 && !until(); jump++) {
    k.carpet()!.ox += places * k.config.chunkSize;
    for (let i = 0; i < 400 && !until(); i++) {
      k.tick(STEP);
      await new Promise((r) => setTimeout(r, 2));
    }
  }
  expect(until()).toBe(true);
}

const world = (extra: Record<string, TestModule> = {}): FileMap => ({ ...withModules(bundledFiles, { 'prova.lettore': READER, ...extra }), 'world/people.json': peopleFile(), 'world/ventures.json': venturesFile() });

describe('what Lua reads of what is written, loaded or not', () => {
  it('the places, the individuals and the ventures are the same with their places loaded and with nobody there; only `loaded` changes', async () => {
    const chunks = new MemoryChunks();
    const k = await open(world(), chunks);
    await developAll(k);
    const S = k.config.chunkSize;
    const [x, y] = [S / 2, S / 2];
    const here = ask(k, 'places', x, y, 2 * S);
    expect(here.length).toBeGreaterThan(4);
    expect(here[0]).toMatchObject({ key: '0,0', cx: 0, cy: 0, loaded: true });
    expect(here.every((p: any) => typeof p.name === 'string' && p.name && p.loaded === true)).toBe(true);
    // The nearest first: from the middle of a place its four neighbours come before the corners.
    expect(new Set(here.slice(1, 5).map((p: any) => p.key))).toEqual(new Set(['1,0', '-1,0', '0,1', '0,-1']));
    // The region is the atlas's, as `world.region_at` says it.
    for (const p of here) expect(p.region, p.key).toBe(k.regionInfoAt((p.cx + 0.5) * S, (p.cy + 0.5) * S)?.name);
    const people = ask(k, 'people', '0,0');
    const ventures = ask(k, 'ventures', '0,0');
    expect(people.map((p: any) => p.name)).toEqual(['Berta', 'Tìlda', 'Ugo']);
    expect(ventures).toHaveLength(1);

    // Far from there: the places are written, and none of them is loaded.
    await goAway(k, 40, () => !['0,0', '1,0', '-1,0', '0,1', '0,-1'].some((key) => k.chunks.has(key)) && here.every((p: any) => !k.chunks.has(p.key)));
    const gone = ask(k, 'places', x, y, 2 * S);
    expect(gone.every((p: any) => p.loaded === false)).toBe(true);
    const still = (list: any[]) => list.map(({ loaded: _, ...p }) => p);
    expect(still(gone)).toEqual(still(here));
    expect(ask(k, 'people', '0,0')).toEqual(people);
    expect(ask(k, 'ventures', '0,0')).toEqual(ventures);
    expect(ask(k, 'person', 'Berta')).toEqual(people[0]);

    // The universe opened again, with the same plans and nobody near: the places written are those it has.
    const again = await open({ ...k.files }, chunks);
    for (let i = 0; i < 40 && (ask(again, 'places', x, y, 2 * S) as unknown[]).length < here.length; i++) await new Promise((r) => setTimeout(r, 10));
    expect(still(ask(again, 'places', x, y, 2 * S))).toEqual(still(here));
  }, 120_000);

  it('a place that is not written is not there, and a point says its own place', async () => {
    const k = await open(world());
    await developAll(k);
    const S = k.config.chunkSize;
    expect(ask(k, 'places', 5000 * S, 5000 * S, 5 * S)).toEqual([]);
    expect(ask(k, 'places', 1, 1).map((p: any) => p.key)).toEqual(['0,0']);
    expect(ask(k, 'places', -1, 1).map((p: any) => p.key)).toEqual(['-1,0']);
    // On the corner of four places the one of the point comes first, whatever the distances.
    expect(ask(k, 'places', 0, 0, 1)[0].key).toBe('0,0');
  }, 60_000);

  it('after a Genesis the places of the world of before are nobody’s: another world has its own', async () => {
    const k = await open(world());
    await developAll(k);
    expect(k.placesSeen(1, 1)).toHaveLength(1);
    // What a Genesis changes of the head of the keys: the bible (its title).
    const bible = JSON.parse(k.files['world/bible.json']);
    k.applyFiles({ ...k.files, 'world/bible.json': JSON.stringify({ ...bible, title: 'Un altro mondo' }) });
    expect(k.placesSeen(1, 1)).toEqual([]);
  }, 60_000);

  it('an individual: where they belong, how old they are, whether they live; the living first, a place by its key', async () => {
    const k = await open(world());
    expect(ask(k, 'person', 'Berta')).toEqual({ name: 'Berta', kind: 'npc.villager', job: 'fornaia', home: '0,0', stage: 'adult', alive: true });
    expect(ask(k, 'person', 'Ugo')).toEqual({ name: 'Ugo', kind: 'npc.villager', job: 'pescatore', home: '0,0', stage: 'old', alive: false });
    expect(ask(k, 'person', 'Tìlda')).toMatchObject({ stage: 'child', home: '0,0' });
    // Who a wedding brought elsewhere belongs there, met or not.
    expect(ask(k, 'person', 'Nives')).toMatchObject({ home: '3,-2', alive: true });
    expect(ask(k, 'people', ' 3, -2 ').map((p: any) => p.name)).toEqual(['Nives']);
    expect(ask(k, 'person', 'berta')).toBeUndefined();
    expect(ask(k, 'people', '9,9')).toEqual([]);
    // Without a place, everybody: the dead last.
    expect(ask(k, 'people').map((p: any) => p.name)).toEqual(['Berta', 'Tìlda', 'Nives', 'Olga', 'Ugo']);
    // The registry written again is read again: nothing is kept past what the file says.
    k.npc.chronicle('Berta', 'ha acceso il forno');
    const file = JSON.parse(k.files['world/people.json']);
    file.people.find((p: any) => p.name === 'Berta').job = 'mugnaia';
    k.applyFiles({ ...k.files, 'world/people.json': JSON.stringify(file) });
    expect(ask(k, 'person', 'Berta').job).toBe('mugnaia');
  }, 60_000);

  it('a venture: the phase it is at and how far along it is', async () => {
    const k = await open(world());
    const [v] = ask(k, 'ventures', '0,0');
    // Two phases of a hundred seconds: the first done, the second at its half.
    expect(v).toEqual({ id: 'i-prova', title: 'Si ricostruisce il forno', type: 'construction', state: 'active', place: '0,0', phase: 'tetto', progress: 0.75, x: 9, y: 9 });
    const [done] = ask(k, 'ventures', '3,-2');
    expect(done).toMatchObject({ state: 'finished', progress: 1 });
    expect(done.phase).toBeUndefined();
    expect(ask(k, 'ventures')).toHaveLength(2);
    expect(LUA_LIMITS.registries.ventures.value).toBe(MAX_KEPT);
  }, 60_000);

  it('what comes back is a table of the module: what it writes there is its own', async () => {
    const k = await open(world());
    expect(ask(k, 'spoil', 'Berta')).toEqual({ kind: 'table', list: 'table' });
    expect(ask(k, 'person', 'Berta')).toMatchObject({ job: 'fornaia', alive: true });
  }, 60_000);
});

describe('the line a module writes in a chronicle', () => {
  it('is the individual’s, of today, written as the kernel writes its own', async () => {
    const k = await open(world());
    k.time = 3 * Kernel.DAY_SECONDS + 5;
    expect(ask(k, 'chronicle', 'Berta', '  ha vinto   la gara\ndei remi ')).toEqual({ ok: true });
    const berta = JSON.parse(k.files['world/people.json']).people.find((p: any) => p.name === 'Berta');
    expect(berta.chronicle).toEqual([{ day: k.npc['host'].day(), text: 'ha vinto la gara dei remi', weight: 1 }]);
    // The memories, the bonds and the rest are as they were.
    expect(berta.memories).toHaveLength(1);
    expect(ask(k, 'chronicle', 'Ugo', 'ha pescato una trota')).toMatchObject({ ok: false, why: expect.stringContaining('non vive più') });
    expect(ask(k, 'chronicle', 'Nessuno', 'ha pescato una trota')).toMatchObject({ ok: false, why: expect.stringContaining('nessuno') });
  }, 60_000);
});

describe('the draw of the universe, the number of a text, the knobs', () => {
  it('`hash_str` is the kernel’s `hashStr`, also on names with accents and on signs beyond them', async () => {
    const sandbox = await Sandbox.create(fakeHost().host as Host);
    expect(sandbox.loadModule('prova.numero', 'local M = {}\nfunction M.of(s) return hash_str(s) end\nfunction M.pick(s, n) return hash_str(s) % n end\nfunction M.raw() return hash_str("a" .. string.char(0xff, 0x80)) end\nfunction M.zero() return hash_str("a" .. string.char(0) .. "b") end\nreturn M')).toBeNull();
    const names = ['', 'a', 'Berta', 'Tìlda', 'Bàrbara «la rossa»', 'Žofie Ångström', 'naïve café', 'Ελένη', 'Дарья', '小野', 'é', 'é', '𝔉austo', '🐈 Micio 🐾', '\u{10ffff}', 'riga\ne\ttab', 'x'.repeat(5000)];
    for (const n of names) expect(sandbox.run('prova.numero', 'of', n), JSON.stringify(n.slice(0, 20))).toBe(hashStr(n));
    for (const n of names) expect(sandbox.run('prova.numero', 'pick', n, 7)).toBe(hashStr(n) % 7);
    // A number is hashed as it is written; bytes that are no text do not stop it.
    expect(sandbox.run('prova.numero', 'of', 12)).toBe(hashStr('12'));
    expect(typeof sandbox.run('prova.numero', 'raw')).toBe('number');
    expect(sandbox.run('prova.numero', 'zero')).toBe(hashStr('a\0b'));
    sandbox.close();
  });

  it('`world.draw` is of the universe’s seed: the same whenever it is asked and in another kernel, another in another universe', async () => {
    const k = await open(world());
    const seed = k.config.seed;
    const first = ask(k, 'draw', 'rain', 3);
    expect(first).toBe(hash32(seed, hashStr('rain'), 3, 0) / 2 ** 32);
    for (let i = 0; i < 30; i++) k.tick(STEP);
    expect(ask(k, 'draw', 'rain', 3)).toBe(first);
    expect(ask(k, 'draw', 'rain', 3, 0)).toBe(first);
    const other = await open(world());
    expect(ask(other, 'draw', 'rain', 3)).toBe(first);
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const elsewhere = await open({ ...world(), 'universe.json': JSON.stringify({ ...cfg, seed: seed + 1 }) });
    expect(ask(elsewhere, 'draw', 'rain', 3)).not.toBe(first);
    // Not a number, none: 0; a tile that is not whole: the one it is in.
    expect(steadyDraw(seed, 'rain', NaN, Infinity)).toBe(steadyDraw(seed, 'rain'));
    expect(steadyDraw(seed, 'rain', -0.5)).toBe(steadyDraw(seed, 'rain', -1));
  }, 60_000);

  it('the draws of days in a row are not one near the other, however the day is said', () => {
    for (const of of [(d: number) => steadyDraw(42, 'rain', d), (d: number) => steadyDraw(42, `rain|${d}`)]) {
      const days = Array.from({ length: 400 }, (_, d) => of(d));
      expect(days.every((v) => v >= 0 && v < 1)).toBe(true);
      const mean = days.reduce((a, b) => a + b, 0) / days.length;
      expect(Math.abs(mean - 0.5)).toBeLessThan(0.06);
      const jump = days.slice(1).reduce((s, v, i) => s + Math.abs(v - days[i]), 0) / (days.length - 1);
      // Of two draws at random: a third.
      expect(Math.abs(jump - 1 / 3)).toBeLessThan(0.05);
    }
  });

  it('`world.knob` reads the knobs of the lobby, every one and nothing else', async () => {
    expect([...LUA_KNOBS].sort()).toEqual([...COEFFICIENT_KEYS].sort());
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const k = await open({ ...world(), 'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: { ...cfg.ai?.coefficients, lives: 0.5, plots: 0 } } }) });
    expect(ask(k, 'knob', 'lives')).toBe(0.5);
    expect(ask(k, 'knob', 'plots')).toBe(0);
    for (const name of LUA_KNOBS) expect(ask(k, 'knob', name), name).toBe(k.coefficients()[name]);
    for (const name of ['textModel', 'maxText', 'provider', 'constructor', '__proto__', '', 7]) expect(ask(k, 'knob', name), String(name)).toBeUndefined();
  }, 60_000);
});
