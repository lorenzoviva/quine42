// T831 (ADR-0448): a world being born is born whole. The Genesis takes away the example world's modules; what the base modules count on stays:
// the horse of the races, what stands in the halls of the crypts and the mines, the board and the shelter of a platform. Which ones is read from
// the manifests and the Lua of the seed, never listed. A thing of the world's own takes the place of the seed's; a universe born before takes
// them back when it is opened, and its delves and its stops are furnished; at night the horses are in their stalls; a town always has its sewers.
import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks } from '../src/kernel/chunks';
import { DELVES_FILE, readDelves } from '../src/kernel/delve';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { dueNets, netIdsOf, netPremisesOf, onePremisesErrors, seedAnswer } from '../src/kernel/netgenesis';
import { readBound } from '../src/kernel/precinct';
import { memoryStore } from '../src/kernel/repo';
import { seedDrift } from '../src/kernel/seeddrift';
import { EXAMPLE_ORIGIN, lackingExamples, neededExamples, standsFor } from '../src/kernel/seedthings';
import { BOARD_SPOT, SHELTER_SPOT, stopSides } from '../src/kernel/stations';
import { WORLD_THEMES } from '../src/kernel/themes';
import type { FileMap, Manifest } from '../src/kernel/types';
import { prepareUniverse, SEED_FILE, seedHashes } from '../src/kernel/universes';
import { netsOf } from './reti-luoghi-criteri';

const S = 18;
const RUNNER_SPOT = 'race.runner';
const SPOT_THINGS = ['npc.cavallo', 'npc.driver', 'object.mine-cart', 'object.mouth-sign', 'object.ore-vein', 'object.platform-board', 'object.road-stop', 'object.sarcophagus', 'object.shelter', 'object.signal', 'object.signpost', 'object.timetable', 'object.wall-torch', 'vehicle.bus', 'vehicle.coach', 'vehicle.omnibus'];

const boot = (files: FileMap, chunks = new MemoryChunks(), seed?: FileMap, ai: MockAiModels = new MockAiModels()) => Kernel.boot({ files, seed, store: memoryStore(), ai, chunks });
const without = (files: FileMap, ...dirs: string[]): FileMap => Object.fromEntries(Object.entries(files).filter(([p]) => !dirs.some((d) => p.startsWith(`modules/${d}/`))));
const manifest = (m: Partial<Manifest> & { id: string }): FileMap => ({ [`modules/${m.id}/manifest.json`]: JSON.stringify({ kind: 'entity', version: '0.1.0', ...m }) });

/** The seed as a universe of a setting: what a Genesis writes (`setting`, `complexes`), no model asked. */
function worldOf(setting: string, more: FileMap = {}): FileMap {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  return { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, setting, complexes: true, ai: { ...cfg.ai, maxModels: 0 } }, null, 2) + '\n', ...more };
}
/** A universe born before T831: the Genesis took away every module of the example world, and `seed.json` remembers them. */
function bornBefore(setting: string): FileMap {
  const examples = Object.entries(bundledFiles).filter(([p, t]) => p.endsWith('/manifest.json') && JSON.parse(t).origin === EXAMPLE_ORIGIN).map(([p]) => p.split('/')[1]);
  return { ...without(worldOf(setting), ...examples), [SEED_FILE]: JSON.stringify(seedHashes(bundledFiles), null, 1) + '\n' };
}

const runners = (k: Kernel) => k.ecs.query('track_runner', 'pos');
const setTime = (k: Kernel, t: number) => ((k as unknown as { time: number }).time = t);
const madeFor = (k: Kernel, spot: string) => (k as unknown as { madeFor(n: string, f: () => boolean): Array<{ id: string }> }).madeFor(spot, () => true).map((m) => m.id);
const keepNear = (k: Kernel, x: number, y: number) => {
  const c = k.carpet()!, p = k.wandererPos();
  c.active = false;
  Object.assign(c, { ox: x - p.x, oy: y - p.y });
};
async function hippodrome(k: Kernel) {
  await k.planAhead(0, 0);
  const hip = readBound(k.files).find((b) => b.id === 'ippodromo')!;
  for (let j = 0; j < hip.h; j++) for (let i = 0; i < hip.w; i++) await k.planAhead(hip.x + i, hip.y + j);
  keepNear(k, (hip.x + 1.5) * S, (hip.y + 0.7) * S);
  return hip;
}
/** The box of the stables (the model's 14 × 4 tiles) around a point of the world. */
function inStables(k: Kernel, id: number): boolean {
  const p = k.ecs.get(id, 'pos') as { x: number; y: number };
  const st = k.ecs.query('structure', 'form', 'pos').find((e) => k.ecs.get(e, 'form').model === 'impianto-scuderia');
  if (st === undefined) return false;
  const at = k.ecs.get(st, 'pos'), yaw = k.ecs.get(st, 'form').yaw ?? 0;
  const dx = p.x - at.x, dy = p.y - at.y;
  const lx = dx * Math.cos(yaw) - dy * Math.sin(yaw), ly = dx * Math.sin(yaw) + dy * Math.cos(yaw);
  return Math.abs(lx) < 7 && Math.abs(ly) < 2;
}
const things = (k: Kernel) => k.delvesBound().flatMap((b) => Object.values(b.marks).flatMap((m) => (m.k ?? []).map((t) => t[2])));

describe('ciò che del mondo d’esempio resta alla Genesi (T831)', () => {
  it('si legge dai manifest e dal Lua di base: chi è nominato, chi ha un posto, il relitto; non le scene della Sala sistemi', () => {
    expect([...neededExamples(bundledFiles)].sort()).toEqual([...SPOT_THINGS, 'object.sign', 'object.wreck'].sort());
    // Named by a base module in its Lua, or in its manifest, but not in its cases.
    const lua = 'modules/sys.fire/logic.lua', man = 'modules/sys.fire/manifest.json';
    expect(neededExamples({ ...bundledFiles, [lua]: `${bundledFiles[lua]}\nlocal seat = "obj.bed"\n` })).toContain('obj.bed');
    expect(neededExamples({ ...bundledFiles, [man]: JSON.stringify({ ...JSON.parse(bundledFiles[man]), feeds: ['object.bush'] }) })).toContain('object.bush');
    expect(JSON.stringify(JSON.parse(bundledFiles[man]).cases)).toContain('object.bush');
  });

  it('un posto che una cosa del mondo riempie non tiene quella del seme; un cavallo del Concilio si riconosce dai tag e dalla classe', () => {
    const own = { ...bundledFiles, ...manifest({ id: 'obj.fiaccola', name: 'Fiaccola', origin: 'genesi', spot: ['delve.torch'] }) };
    expect(neededExamples(own)).not.toContain('object.wall-torch');
    expect(neededExamples(own)).toContain('object.sarcophagus');
    const seeds = JSON.parse(bundledFiles['modules/npc.cavallo/manifest.json']) as Manifest;
    const horse = (name: string, more: Partial<Manifest> = {}) => standsFor({ kind: 'entity', name, appearance: { class: 'animal' } as Manifest['appearance'], ...more }, seeds);
    expect(horse('Cavallo da tiro')).toBe(true);
    expect(horse('Destriero pezzato', { tags: ['animale', 'Cavallo'] })).toBe(true);
    for (const [n, more] of [['Gatto', {}], ['Cavalletto', {}], ['Cavallo', { unique: true }], ['Cavallo a dondolo', { appearance: { class: 'furniture' } }], ['Stalliere', { tags: ['cavallo'], appearance: { class: 'person' } }], ['Cavallo', { origin: EXAMPLE_ORIGIN }]] as Array<[string, Partial<Manifest>]>) expect(horse(n, more), n).toBe(false);
    // The seed's horse stays beside it: it says what a horse of the races is.
    expect(neededExamples({ ...bundledFiles, ...manifest({ id: 'npc.destriero', name: 'Destriero', tags: ['cavallo'], origin: 'genesi', appearance: { class: 'animal' } as Manifest['appearance'] }) })).toContain('npc.cavallo');
  });

  it.each(WORLD_THEMES.map((t) => [t.id, t.text] as const))('una Genesi offline di «%s» ha chi corre, ciò che sta nelle sale dei suoi ipogei e sulle sue banchine', async (_id, text) => {
    const k = await boot(bundledFiles);
    expect(await k.runGenesis(text)).toBe(true);
    const left = [...k.modules.values()].filter((m) => m.manifest.origin === EXAMPLE_ORIGIN).map((m) => m.manifest.id);
    expect(left).toEqual(expect.arrayContaining([...SPOT_THINGS, 'object.sign', 'object.wreck']));
    for (const gone of ['npc.villager', 'npc.cat', 'object.well', 'object.crate', 'obj.chest', 'items.base']) expect(left).not.toContain(gone);
    for (const spot of [RUNNER_SPOT, BOARD_SPOT, SHELTER_SPOT]) expect(madeFor(k, spot).length, spot).toBeGreaterThan(0);
    for (const v of readDelves(k.files)) for (const u of v.units.values()) for (const s of u.spots ?? []) expect(madeFor(k, s.name).length, s.name).toBeGreaterThan(0);
    // The Council is not told of them: no place draws them, and most worlds have no use for them.
    const told = k.catalog().map((c) => c.id);
    for (const id of SPOT_THINGS) expect(told).not.toContain(id);
    expect(k.faults.list()).toEqual([]);
  }, 300_000);
});

describe('un mondo appena nato è intero (T831)', () => {
  it('il medievale: la corsa di giorno, le stalle di notte, le cripte coi sarcofagi', async () => {
    const k = await boot(bundledFiles);
    expect(await k.runGenesis(WORLD_THEMES.find((t) => t.id === 'medievale')!.text)).toBe(true);
    await hippodrome(k);
    setTime(k, 0);
    k.tick(0.05);
    expect(runners(k)).toHaveLength(4);
    for (const e of runners(k)) expect(k.ecs.get(e, 'module').id).toBe('npc.cavallo');
    expect(things(k)).toEqual(expect.arrayContaining(['object.sarcophagus', 'object.wall-torch']));
  }, 300_000);

  it('lo steampunk: la miniera coi suoi filoni e i carrelli, le banchine con la pensilina e il tabellone', async () => {
    const k = await boot(bundledFiles);
    expect(await k.runGenesis(WORLD_THEMES.find((t) => t.id === 'steampunk')!.text)).toBe(true);
    await k.planAhead(0, 0);
    expect(things(k)).toEqual(expect.arrayContaining(['object.ore-vein', 'object.wall-torch', 'object.mine-cart']));
    const spots = await stopSpots(k);
    expect(spots).toEqual(expect.arrayContaining([BOARD_SPOT, SHELTER_SPOT]));
    // A sign of a street never goes on the board of the trains.
    for (const ch of k.chunks.values()) for (const s of (ch as Chunk).plan?.spots ?? []) if (s.module === 'object.timetable') expect(s.name).toBe(BOARD_SPOT);
  }, 300_000);
});

/** The names of what stands on the platforms of the first stops found around the start, planned now. */
async function stopSpots(k: Kernel, most = 2): Promise<string[]> {
  const nets = netsOf(k);
  const out: string[] = [];
  let found = 0;
  for (let r = 1; r < 14 && found < most; r++)
    for (let y = -r; y <= r && found < most; y++)
      for (let x = -r; x <= r && found < most; x++) {
        if (Math.max(Math.abs(x), Math.abs(y)) !== r || !stopSides(nets, x, y).length) continue;
        await k.planAhead(x, y);
        const names = ((k.chunks.get(`${x},${y}`) as Chunk | undefined)?.plan?.spots ?? []).map((s) => s.name).filter((n) => n.startsWith('station.'));
        if (names.length) found++;
        out.push(...names);
      }
  return out;
}

describe('chi corre all’ippodromo (T831)', () => {
  it('di notte e fra due corse sta nei box delle scuderie, all’ora della corsa esce, corre e torna', async () => {
    const chunks = new MemoryChunks();
    const k = await boot(worldOf('aurora'), chunks);
    await hippodrome(k);
    setTime(k, 300); // night
    for (let i = 0; i < 3; i++) k.tick(0.05);
    const horses = runners(k);
    expect(horses).toHaveLength(4);
    for (const e of horses) {
      expect(inStables(k, e)).toBe(true);
      expect(k.ecs.get(e, 'activity')).toEqual({ kind: 'stand', still: true });
    }
    // Each in a stall of its own.
    const xs = horses.map((e) => k.ecs.get(e, 'pos').x).sort((a, b) => a - b);
    for (let i = 1; i < 4; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThan(1.5);
    for (let i = 0; i < 40; i++) k.tick(0.05);
    for (const e of horses) expect(inStables(k, e)).toBe(true);
    // The morning: they walk out, step by step, and the race starts when the last is on the track.
    setTime(k, 505);
    let started = 0;
    const last = new Map<number, { x: number; y: number }>(horses.map((e) => [e, { ...k.ecs.get(e, 'pos') }]));
    for (let i = 0; i < 600 && !started; i++) {
      k.tick(0.05);
      for (const e of horses) {
        const p = k.ecs.get(e, 'pos'), q = last.get(e)!;
        expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeLessThan(0.6);
        last.set(e, { ...p });
      }
      if (horses.every((e) => k.ecs.get(e, 'track_runner').running)) started = i;
    }
    expect(started).toBeGreaterThan(40);
    let home = false;
    for (let i = 0; i < 2400 && !home; i++) {
      k.tick(0.05);
      home = horses.every((e) => k.ecs.get(e, 'track_runner').state === 'stall');
    }
    expect(home).toBe(true);
    for (const e of horses) expect(inStables(k, e)).toBe(true);
    expect(k.faults.list()).toEqual([]);
    // Opened again between two races: in their stalls at once.
    const again = await boot({ ...k.repo.working }, chunks);
    await hippodrome(again);
    setTime(again, 170);
    again.tick(0.05);
    expect(runners(again)).toHaveLength(4);
    for (const e of runners(again)) expect(inStables(again, e)).toBe(true);
  }, 300_000);

  it('un cavallo del Concilio prende il posto di quello del seme, e in pista non è un individuo', async () => {
    const own = manifest({ id: 'npc.destriero-pezzato', name: 'Destriero pezzato', tags: ['animale', 'cavallo'], origin: 'genesi', persona: 'Un cavallo.', interaction: { type: 'talk' }, components: { wander: { dx: 0, dy: 0, t: 0, speed: 1.2 }, mind: { mode: 'wander', mood: 'tranquillo' } }, appearance: { glyph: 'D', color: '#886644', class: 'animal', size: 'large', look: 'un cavallo pezzato', model: 'cavallo' }, physics: { solid: false, radius: 0.4, speed: 1.2 } } as never);
    const k = await boot(worldOf('aurora', own));
    await hippodrome(k);
    setTime(k, 0);
    for (let i = 0; i < 20; i++) k.tick(0.05);
    expect(runners(k)).toHaveLength(4);
    for (const e of runners(k)) {
      expect(k.ecs.get(e, 'module').id).toBe('npc.destriero-pezzato');
      for (const c of ['mind', 'wander', 'interact']) expect(k.ecs.has(e, c), c).toBe(false);
      expect(k.ecs.get(e, 'activity')).toEqual({ kind: 'run', still: false });
    }
    expect(k.faults.list()).toEqual([]);
  }, 300_000);
});

describe('un universo nato prima (T831)', () => {
  it('all’apertura riprende dal seme ciò che gli manca, una volta, e il resto degli esempi resta via', () => {
    const files = bornBefore('aurora');
    const up = prepareUniverse(files, bundledFiles);
    const back = new Set(up.updated.filter((p) => p.startsWith('modules/')).map((p) => p.split('/')[1]));
    expect([...back].sort()).toEqual([...SPOT_THINGS, 'object.sign', 'object.wreck'].sort());
    expect(up.files['modules/object.ore-vein/logic.lua']).toBe(bundledFiles['modules/object.ore-vein/logic.lua']);
    expect(prepareUniverse(up.files, bundledFiles).updated).toEqual([]);
    expect(seedDrift(up.files, bundledFiles).deleted.some((p) => p.startsWith('modules/object.sarcophagus/'))).toBe(false);
    // One of its own: the seed's does not come.
    const own = { ...files, ...manifest({ id: 'obj.tomba', name: 'Tomba', origin: 'genesi', spot: ['delve.tomb'] }) };
    expect(Object.keys(lackingExamples(own, bundledFiles)).some((p) => p.includes('object.sarcophagus'))).toBe(false);
    // A universe of another contract takes nothing.
    const cfg = JSON.parse(files['universe.json']);
    expect(prepareUniverse({ ...files, 'universe.json': JSON.stringify({ ...cfg, kernel: '9.9.0', kernels: { from: '9.9' } }) }, bundledFiles).updated).toEqual([]);
  });

  it('le sue cripte già scavate ricevono le cose delle sale, anche dove un luogo è già scritto; lo scavo non cambia', async () => {
    const chunks = new MemoryChunks();
    const before = await boot(bornBefore('aurora'), chunks);
    await before.planAhead(1, 0);
    const bare = before.delvesBound()[0];
    expect(things(before)).toEqual([]);
    const written = Object.keys(bare.marks)[0].split(',').map(Number) as [number, number];
    await before.planAhead(...written);
    const k = await boot(prepareUniverse({ ...before.repo.working }, bundledFiles).files, chunks);
    await k.planAhead(1, 0);
    expect(things(k).length).toBeGreaterThan(4);
    const now = k.delvesBound()[0];
    for (const [key, m] of Object.entries(bare.marks)) expect({ ...now.marks[key], k: undefined }).toEqual({ ...m, k: undefined });
    expect(k.repo.log().some((c) => /riceve le cose delle sue sale/.test(c.message))).toBe(true);
    for (const key of Object.keys(bare.marks)) await k.planAhead(...(key.split(',').map(Number) as [number, number]));
    const standing = k.ecs.query('module', 'origin').filter((e) => /#d\d+$/.test(k.ecs.get(e, 'origin').key));
    expect(standing.length).toBe(things(k).length);
    expect(standing.some((e) => k.ecs.get(e, 'origin').key.startsWith(`${written.join(',')}#`))).toBe((now.marks[written.join(',')].k ?? []).length > 0);
    // Once: the next opening has nothing to write.
    const text = k.repo.working[DELVES_FILE];
    const later = await boot({ ...k.repo.working }, chunks);
    await later.planAhead(1, 0);
    expect(later.repo.working[DELVES_FILE]).toBe(text);
  }, 300_000);

  it('una banchina già scritta senza riceve la pensilina e il tabellone, e ciò che aveva resta al suo posto', async () => {
    const theme = WORLD_THEMES.find((t) => t.id === 'steampunk')!;
    const chunks = new MemoryChunks();
    const born = await boot(bundledFiles, chunks);
    expect(await born.runGenesis(theme.text)).toBe(true);
    const old = await boot(without({ ...born.repo.working }, 'object.timetable', 'object.shelter'), chunks);
    expect(await stopSpots(old, 1)).not.toContain(BOARD_SPOT);
    const plans = [...old.chunks.values()].map((c) => c as Chunk).filter((c) => c.plan?.spots && c.seat);
    const k = await boot({ ...born.repo.working }, chunks);
    let furnished = 0;
    for (const c of plans) {
      await k.planAhead(c.cx, c.cy);
      const now = (k.chunks.get(c.key) as Chunk).plan!.spots!;
      expect(now.slice(0, c.plan!.spots!.length)).toEqual(c.plan!.spots);
      if (now.length > c.plan!.spots!.length) furnished++;
      for (const s of now.slice(c.plan!.spots!.length)) expect([BOARD_SPOT, SHELTER_SPOT]).toContain(s.name);
    }
    expect(furnished).toBeGreaterThan(0);
  }, 300_000);
});

/** A Cartographer that leaves the sewers out of the kinds of net of a town: six others. */
class NoSewers extends MockAiModels {
  async text(call: TextCall): Promise<string> {
    if (call.task !== 'genesis.nets') return super.text(call);
    return JSON.stringify({ nets: netPremisesOf(bundledFiles, 'neapolis').seed.filter((n) => n.id !== 'net.sewer').map(seedAnswer) });
  }
}

describe('le fogne di una città (T831)', () => {
  it('le ha sempre: oltre i sei tipi del Cartografo; mai due volte, mai dove l’ambientazione non le vuole', () => {
    for (const s of ['neapolis', 'steampunk']) {
      const p = netPremisesOf(bundledFiles, s);
      expect(dueNets(p, []).map((n) => n.id), s).toEqual(['net.sewer']);
      expect(dueNets(p, [{ id: 'net.fognature', level: 'under', route: 'grid' }])).toEqual([]);
      expect(dueNets(p, [{ id: 'net.metro', level: 'deep', route: 'line' }]).map((n) => n.id)).toEqual(['net.sewer']);
    }
    expect(dueNets(netPremisesOf(bundledFiles, 'aurora'), [])).toEqual([]);
    const raw = JSON.parse(bundledFiles['modules/world.nets/manifest.json']).netPremises.neapolis;
    raw.seed[0].always = 'sì';
    expect(onePremisesErrors(raw, 'neapolis').join()).toMatch(/always/);
  });

  it('una Genesi col Cartografo che ne sceglie altri sei le ha lo stesso, e un mondo già nato le prende con --rigenera reti', async () => {
    const k = await boot(bundledFiles, new MemoryChunks(), undefined, new NoSewers());
    expect(await k.runGenesis(WORLD_THEMES.find((t) => t.id === 'moderno')!.text)).toBe(true);
    expect(netIdsOf(k.repo.working)).toEqual(['net.metro', 'net.power', 'net.rail', 'net.riverside', 'net.road', 'net.sewer', 'net.street']);
    expect(k.netKinds().map((t) => t.id)).toContain('net.sewer');
    expect(await k.regenerateNets()).toMatchObject({ written: [] });
    const before = await boot(without({ ...k.repo.working }, 'net.sewer'), new MemoryChunks(), undefined, new NoSewers());
    expect((await before.regenerateNets()).written).toEqual(['net.sewer']);
    expect(before.repo.log()[0].message).toMatch(/net\.sewer/);
    expect(before.faults.list()).toEqual([]);
  }, 300_000);
});
