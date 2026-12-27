// T813 (ADR-0455): the weather of the seed, `sys.weather`. A sky for every region from its climate, the day and the seed of the world, asked of the
// kernel with what T774 and T784 gave to Lua; the people know what the sky does over them, and who is only out in the square goes home when it
// comes down hard. What must hold: the same day and the same seed give the same weather again and to everybody, every climate only what is its own,
// nothing among the stars nor under the ground, within the ceilings of the kernel; and a world takes the module once, and never again when it
// took it away.

import { describe, expect, it } from 'vitest';
import { weatherWords, type AmbientLook } from '../src/kernel/ambient';
import { Council } from '../src/kernel/agents/council';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks } from '../src/kernel/chunks';
import { LUA_LIMITS } from '../src/kernel/contract';
import { worldSounds, type WorldCue } from '../src/kernel/cues';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap } from '../src/kernel/types';
import { upgradeFromSeed } from '../src/kernel/universes';
import { developAll } from './espressivita/banco';
import { DT, manyPlayers } from './eventi';

const MANIFEST = 'modules/sys.weather/manifest.json';
type Data = { hours: number; fair: number; lands: number; shelter: number; climates: Array<{ id: string; odds: Record<string, number>; codes?: string; share?: number }>; kinds: Array<{ id: string; precip?: string }> };
const DATA = JSON.parse(bundledFiles[MANIFEST]!).singleton.weather as Data;
const DAY = Kernel.DAY_SECONDS;

/** The seed with the numbers of its weather changed, as the master changes them. */
function weatherWith(change: (d: Data) => void, files: FileMap = bundledFiles): FileMap {
  const m = JSON.parse(files[MANIFEST]!);
  change(m.singleton.weather);
  return { ...files, [MANIFEST]: JSON.stringify(m, null, 2) };
}
/** Nothing but one kind of weather, in every climate and from the first hour. */
const always = (kind: string, files?: FileMap): FileMap =>
  weatherWith((d) => {
    d.fair = 0;
    for (const c of d.climates) c.odds = { [kind]: 1 };
    for (const k of d.kinds as Array<{ id: string; least?: number }>) if (k.id === kind && k.least !== undefined) k.least = 0.8;
  }, files);

const open = (files: FileMap = bundledFiles, chunks = new MemoryChunks()): Promise<Kernel> => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks });
const inner = (k: Kernel) => k as unknown as { time: number; ambience: { toSave(): Array<{ by: string; key: string; region?: string }> }; files: FileMap };
const play = (k: Kernel, seconds: number, dt = 1 / 20): void => {
  for (let i = 0; i < seconds / dt; i++) k.tick(dt);
};
interface Look { kind: string; amount: number; sky?: [string]; precip?: [string, number]; fog?: [number]; tint?: [string, number]; ground?: [string, number] }
const look = (k: Kernel, land: string, climates: Record<string, number>, t: number, data: unknown = DATA): Look => {
  const r = k.runModule('sys.weather', 'look', data, land, climates, t, DAY);
  if (r.failed) throw new Error(k.faults.list().map((f) => `${f.key}: ${f.message}`).join('; '));
  return r.value as Look;
};
const faults = (k: Kernel) => k.faults.list().filter((f) => f.key.includes('sys.weather'));

describe('the weather of a land', () => {
  it('is of the day and of the seed: the same again in another kernel, another in another world, another over another land', async () => {
    const a = await open(), b = await open();
    const other = await open({ ...bundledFiles, 'universe.json': JSON.stringify({ ...JSON.parse(bundledFiles['universe.json']!), seed: 4242 }) });
    const hours = Array.from({ length: 80 }, (_, i) => DAY * 2 + i * 97.3);
    const seen = (k: Kernel, land = 'La Conca') => hours.map((t) => look(k, land, { temperate: 1 }, t));
    const first = seen(a);
    play(b, 3);
    expect(seen(b)).toEqual(first);
    expect(seen(other)).not.toEqual(first);
    expect(seen(a, 'Il Colle')).not.toEqual(first);
    // Neighbours mostly have the same sky.
    const same = seen(a, 'Il Colle').filter((l, i) => l.kind === first[i]!.kind).length;
    expect(same).toBeGreaterThan(hours.length * 0.4);
  }, 60_000);

  it('every climate has only what is its own, about as often as its odds say; the first spell of a world is clear', async () => {
    const k = await open();
    for (const c of DATA.climates) {
      const seen = new Map<string, number>();
      const n = 600;
      for (let i = 0; i < n; i++) {
        const l = look(k, 'La Conca', { [c.id]: 1 }, DAY * 3 + i * (DATA.hours / 24) * DAY + 30);
        seen.set(l.kind, (seen.get(l.kind) ?? 0) + 1);
        const kind = DATA.kinds.find((q) => q.id === l.kind)!;
        if (l.precip) expect(l.precip[0], c.id).toBe(kind.precip);
      }
      const total = Object.values(c.odds).reduce((s, v) => s + v, 0);
      for (const kind of DATA.kinds) {
        const share = (seen.get(kind.id) ?? 0) / n;
        if (!c.odds[kind.id]) expect(share, `${c.id}: ${kind.id}`).toBe(0);
        else expect(Math.abs(share - c.odds[kind.id]! / total), `${c.id}: ${kind.id} ${share}`).toBeLessThan(0.08);
      }
      expect(look(k, 'La Conca', { [c.id]: 1 }, 60)).toMatchObject({ kind: 'clear', amount: 0 });
    }
  }, 60_000);

  it('where two climates meet there is only what both admit; the edge of the snow is of the snow', async () => {
    const k = await open();
    const kinds = (climates: Record<string, number>) => new Set(Array.from({ length: 200 }, (_, i) => look(k, 'Il Confine', climates, DAY * 3 + i * 211).kind));
    expect([...kinds({ desert: 4, jungle: 4 })].sort()).toEqual(['clear', 'overcast']);
    expect([...kinds({ temperate: 20, frozen: 2 })].sort()).toEqual(['clear', 'fog', 'overcast']);
    expect(kinds({ temperate: 8, frozen: 8 })).toContain('snow');
    expect(kinds({ temperate: 8, frozen: 8 })).not.toContain('rain');
  }, 60_000);

  it('a few far places of another climate do not stop the rain; standing in one of them does, and what falls goes little by little', async () => {
    const k = await open(always('rain'));
    inner(k).time = DAY * 2;
    play(k, 5);
    const now = () => k.ecs.get(k.ecs.query('weather_now')[0]!, 'weather_now') as { places: Record<string, string>; lands: Record<string, { places: number; climates: Record<string, number>; look?: Look }> };
    const [land, l] = Object.entries(now().lands)[0]!;
    expect(l.look).toMatchObject({ kind: 'rain' });
    // Snow in the odds of the frozen land only.
    const cold = k.ecs.get(k.ecs.query('weather')[0]!, 'weather') as Data;
    cold.climates.find((c) => c.id === 'frozen')!.odds = { clear: 1 };
    l.places = 20;
    l.climates = { temperate: 19, frozen: 1 };
    play(k, 5);
    const full = l.look!.amount;
    expect(full).toBeGreaterThan(0.7);
    for (const ch of k.chunks.values()) ch.tiles = 'n'.repeat(ch.tiles.length);
    for (const key of Object.keys(now().places)) if (key !== '?') now().places[key] = `${land}|frozen`;
    const seen: number[] = [];
    for (let i = 0; i < 30; i++) play(k, 1), seen.push(l.look!.amount);
    expect(seen.at(-1)).toBe(0);
    for (let i = 1; i < seen.length; i++) expect(seen[i - 1]! - seen[i]!).toBeLessThanOrEqual(0.26);
  }, 60_000);

  it('comes and goes slowly: never a jump of what falls, of the mist or of what lies on the ground', async () => {
    const k = await open();
    for (const climate of ['temperate', 'frozen', 'desert', 'burnt']) {
      let before: Look | undefined;
      for (let t = DAY * 2; t < DAY * 6; t += 5) {
        const l = look(k, 'La Conca', { [climate]: 1 }, t);
        if (before) {
          expect(Math.abs((l.precip?.[1] ?? 0) - (before.precip?.[1] ?? 0)), `${climate} ${t}`).toBeLessThanOrEqual(0.201);
          expect(Math.abs((l.fog?.[0] ?? 0) - (before.fog?.[0] ?? 0)), `${climate} ${t}`).toBeLessThanOrEqual(0.151);
          expect(Math.abs((l.ground?.[1] ?? 0) - (before.ground?.[1] ?? 0)), `${climate} ${t}`).toBeLessThanOrEqual(0.101);
          if (l.precip && before.precip) expect(l.precip[0]).toBe(before.precip[0]);
        }
        before = l;
      }
    }
  }, 60_000);
});

describe('the weather in the world', () => {
  it('the kernel shows it, the same for two wanderers and after a reopening; without the module the sky is clear', async () => {
    const files = weatherWith((d) => (d.fair = 0), manyPlayers());
    const k = await open(files);
    inner(k).time = DAY * 2.3;
    play(k, 6);
    k.addWanderer('anna', 'Anna');
    play(k, 5);
    const at = (kernel: Kernel, id: string) => kernel.as(id, () => kernel.wandererCarpet());
    const p = at(k, k.wanderer().id), q = at(k, 'anna');
    expect(k.ambientViewAt(q.x, q.y)).toEqual(k.ambientViewAt(p.x, p.y));
    const again = await open(files);
    inner(again).time = DAY * 2.3;
    play(again, 11);
    expect(again.ambientViewAt(p.x, p.y)).toEqual(k.ambientViewAt(p.x, p.y));

    const wet = await open(always('rain'));
    inner(wet).time = DAY * 2;
    play(wet, 5);
    expect(wet.ambientSeen()!.looks[0]).toMatchObject({ sky: 'storm', precip: ['rain', expect.any(Number)] });
    for (const f of ['manifest.json', 'logic.lua']) wet.repo.write(`modules/sys.weather/${f}`, null);
    wet.applyFiles({ ...wet.repo.working });
    wet.tick(DT);
    expect(wet.ambientSeen()).toBeUndefined();
  }, 60_000);

  it('knows the climate of a place from its terrains, within what the nature admits; among the stars there is none', async () => {
    const k = await open();
    await developAll(k);
    const land = (code: string) => {
      const ch = k.chunkAt(1, 1)!;
      ch.tiles = code.repeat(ch.tiles.length);
      const S = k.config.chunkSize;
      return k.runModule('sys.weather', 'climate_at', (ch.cx + 0.5) * S, (ch.cy + 0.5) * S, 8).value;
    };
    expect(['g', 'n', 's', 'j', 'v'].map(land)).toEqual(['temperate', 'frozen', 'desert', 'jungle', 'burnt']);
    const nature = k.config.nature as { climates?: string[]; sky: string };
    nature.climates = ['temperate', 'desert'];
    expect(['n', 'j', 's', 'v'].map(land)).toEqual(['temperate', 'temperate', 'desert', 'burnt']);
    nature.climates = ['frozen'];
    expect(land('k')).toBe('frozen');
    delete nature.climates;
    nature.sky = 'stars';
    expect(land('g')).toBeFalsy();
  }, 120_000);

  it('a number the master writes again counts at once, and what goes on stays', async () => {
    const k = await open();
    play(k, 1);
    const c = () => k.ecs.query('weather').map((id) => k.ecs.get(id, 'weather') as Data & { mine?: number })[0]!;
    c().mine = 7;
    k.applyFiles({ ...k.files, ...weatherWith((d) => (d.shelter = 0.1)) });
    expect(c()).toMatchObject({ shelter: 0.1, hours: DATA.hours, mine: 7 });
    expect(k.ecs.query('weather_now')).toHaveLength(1);
  }, 60_000);

  it('stays within the ceilings of the kernel, going fast through many regions; what is far gives back what it asked', async () => {
    const regions = Array.from({ length: 14 }, (_, i) => ({ id: `r${i}`, name: `Regione ${i}`, description: '', environment: 'fields', center: [1 + i, 0], radius: 0 }));
    const k = await open({ ...always('ash'), 'world/atlas.json': JSON.stringify({ regions }) });
    const S = k.config.chunkSize, c = k.carpet()!;
    c.active = false;
    let most = 0;
    for (let i = 0; i < 14; i++) {
      Object.assign(c, { ox: (i + 1.5) * S, oy: S / 2 });
      for (const dx of [-1, 0, 1]) await k.planAhead(i + 1 + dx, 0);
      play(k, 6);
      most = Math.max(most, inner(k).ambience.toSave().filter((a) => a.by === 'sys.weather').length);
    }
    expect(most).toBeGreaterThan(8);
    expect(most).toBeLessThanOrEqual(LUA_LIMITS.ambient.module.value);
    expect(faults(k)).toEqual([]);
    expect(k.faults.list().filter((f) => /:ambient$|:cue$|:sight$/.test(f.key))).toEqual([]);
  }, 120_000);

  it('the rain is heard, a program of the library that passed the validator; one rain for two who are together, none under the ground', async () => {
    expect(worldSounds(bundledFiles).has('rain')).toBe(true);
    const k = await open(always('rain', manyPlayers()));
    k.addWanderer('anna', 'Anna');
    const heard: WorldCue[] = [];
    k.bus.on('world:cue', (c: WorldCue) => heard.push(c));
    play(k, 21);
    expect(heard.length).toBeGreaterThanOrEqual(4);
    expect(heard.length).toBeLessThanOrEqual(6);
    expect(new Set(heard.map((c) => 'sound' in c && c.sound))).toEqual(new Set(['sound-effect-rain']));
    heard.length = 0;
    // The feet of everybody three tiles under the ground around them, as in a cellar.
    for (let i = 0; i < 20 * 13; i++) {
      for (const w of k.ecs.query('player', 'pos')) k.ecs.get(w, 'pos').z = -3;
      k.tick(1 / 20);
    }
    expect(heard).toEqual([]);
    expect(k.ecs.get(k.wandererEntity, 'weather_here')).toMatchObject({ kind: 'none', amount: 0 });
  }, 60_000);
});

describe('the people and the weather', () => {
  it('the words of a look', () => {
    const say = (l?: AmbientLook) => weatherWords(l);
    expect(say()).toBe('a clear sky, dry');
    expect(say({ precip: ['rain', 0.9], sky: 'storm' })).toBe('heavy rain, a stormy sky');
    expect(say({ precip: ['snow', 0.2], sky: 'overcast' })).toBe('light snow, an overcast sky');
    expect(say({ precip: ['ash', 0.5] })).toBe('steady ash falling from the sky');
    expect(say({ precip: ['dust', 0.5], fog: 0.2 })).toBe('steady dust driven by the wind, a light mist');
    // The colours are a module's own business.
    expect(say({ tint: ['#ff0000', 0.3], ground: [['#ffffff', 1]] })).toBe('a clear sky, dry');
  });

  it('who is asked knows what the sky does over them, and two who talk too; nothing under the ground, nothing among the stars', async () => {
    const k = await open(always('rain'));
    inner(k).time = DAY * 2;
    play(k, 5);
    const p = k.wandererCarpet();
    expect(k.weatherAt(p)).toMatch(/^heavy rain, a stormy sky$/);
    const { underground } = k;
    k.underground = () => ({ depth: 3 }) as ReturnType<Kernel['underground']>;
    expect(k.weatherAt(p)).toBeUndefined();
    k.underground = underground;
    const { npcReply, npcDialogue } = await import('../src/kernel/agents/minds');
    const calls: TextCall[] = [];
    const ai = new (class extends MockAiModels {
      override async text(call: TextCall): Promise<string> {
        calls.push(call);
        return super.text(call);
      }
    })();
    const c = new Council(ai, () => ({ files: bundledFiles, palette: {}, catalog: [] }));
    await npcReply(c, { name: 'Nereo', persona: 'un fabbro', mood: 'calmo', mode: 'wander', carrying: [], place: 'Piazza', history: [], facts: {}, weather: k.weatherAt(p) }, 'che tempo fa?');
    const one = { name: 'A', job: '', does: '', memories: '', secrets: '' };
    await npcDialogue(c, one, { ...one, name: 'B' }, 'Piazza', undefined, undefined, 'light snow');
    expect(calls[0]!.prompt).toContain('The weather here, now: heavy rain, a stormy sky.');
    expect(calls.at(-1)!.prompt).toContain('The weather here, now: light snow.');
    (k.config.nature as { sky: string }).sky = 'stars';
    for (const f of ['manifest.json', 'logic.lua']) k.repo.write(`modules/sys.weather/${f}`, null);
    k.applyFiles({ ...k.repo.working });
    expect(k.weatherAt(p)).toBeUndefined();
  }, 60_000);

  it('when it comes down hard who would only be in the square goes home and waits there, and goes back when it is over', async () => {
    const k = await open(always('rain'));
    await developAll(k);
    for (const id of k.ecs.query('mind')) k.ecs.destroy(id);
    play(k, 6);
    const p = k.wandererCarpet();
    const id = k.spawnModuleEntity(k.modules.get('npc.villager')!, p.x + 1, p.y)!;
    const S = k.config.chunkSize, chunk = `${Math.floor(p.x / S)},${Math.floor(p.y / S)}`;
    const home = { x: p.x + 4, y: p.y }, square = { x: p.x - 3, y: p.y };
    const evening = () => k.ecs.set(id, 'job', { id: 'clerk', phase: 'evening', day: 1, chunk, forks: [], tasks: [{ does: 'go', where: 'square' }, { does: 'chat' }], home, square });
    const step = (n: number) => {
      for (let i = 0; i < n; i++) k.sandbox.run('sys.work', 'update', 1 / 20), k.runModule('sys.wander', 'update', 1 / 20), k.tick(1 / 20);
    };
    k.ecs.remove(id, 'mind');
    evening();
    step(200);
    const at = () => k.ecs.get(id, 'pos') as { x: number; y: number };
    expect(Math.hypot(at().x - home.x, at().y - home.y)).toBeLessThan(1.5);
    expect(k.ecs.get(id, 'work')).toMatchObject({ riparo: true });
    // The rain is over.
    k.applyFiles({ ...k.files, ...weatherWith((d) => d.climates.forEach((c) => (c.odds = { clear: 1 }))) });
    step(300);
    expect(k.ecs.get(id, 'work').riparo).toBeUndefined();
    expect(Math.hypot(at().x - square.x, at().y - square.y)).toBeLessThan(2);
  }, 120_000);
});

describe('the universes already born', () => {
  it('take the weather and its sound at the first opening, and one that took it away does not get it back', () => {
    const mine = (p: string) => p.startsWith('modules/sys.weather/') || p === 'models/sound-effect-rain.xml';
    const old = Object.fromEntries(Object.entries(bundledFiles).filter(([p]) => !mine(p)));
    const index = JSON.parse(old['models/index.json']!);
    delete index['sound-effect-rain'];
    old['models/index.json'] = JSON.stringify(index, null, 1);
    const up = upgradeFromSeed(upgradeFromSeed(old, old).files, bundledFiles);
    for (const p of Object.keys(bundledFiles).filter(mine)) expect(up.files[p], p).toBe(bundledFiles[p]);
    expect(worldSounds(up.files).has('rain')).toBe(true);
    const without = Object.fromEntries(Object.entries(up.files).filter(([p]) => !p.startsWith('modules/sys.weather/')));
    expect(Object.keys(upgradeFromSeed(without, bundledFiles).files).filter((p) => p.startsWith('modules/sys.weather/'))).toEqual([]);
  });
});
