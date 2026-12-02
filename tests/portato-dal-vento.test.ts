// What the wind carries (T551, C7 of docs/design/terreno-ricco.md, ADR-0294): the two levels of one primitive. The particles a terrain or its
// cover sheds (only how it looks: read without trusting, by the name for the universes of before, the spray only at the shore, never on the
// wire but as the terrain's field, stepped on the client) and the things the wind rolls (`physics.drift`: the kernel's step, few under a cap,
// pushed by a wanderer, stopped by what is solid, on the server in a multiplayer game; the seed's tumbleweed on an arid ground; the Physicist
// writes it).

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { DEFAULT_NATURE } from '../src/kernel/nature';
import { readCover } from '../src/kernel/cover';
import { Validator } from '../src/kernel/validator';
import {
  DRIFT,
  driftErrors,
  driftOf,
  driftWay,
  PARTICLE_KINDS,
  readDrift,
  readWindborne,
  saysDrift,
  sheddingOf,
  thingsOnPlace,
  TUMBLEWEED,
  windborneByName,
  windborneErrors,
  WINDBORNE_LIMITS,
} from '../src/kernel/windborne';
import { breaking, lighter, moteScale, moteStep, PARTICLE_LOOK, WINDBORNE, type Mote } from '../src/render/windbornestep';
import { playerFiles } from '../src/session/files';
import { fakeLink } from '../src/session/protocol';
import { SessionServer } from '../src/session/server';
import { SessionClient } from '../src/session/client';
import { ThinClient } from '../src/session/thin';
import type { AutomatonSpec } from '../src/kernel/automata';
import type { FileMap } from '../src/kernel/types';

const DT = 1 / 60;

describe('ciò che il vento porta: le particelle dichiarate (T551)', () => {
  it('si leggono senza fidarsi: un tipo che il kernel conosce o un modulo, il tasso nel suo intervallo, il primo di ognuno, al più tre', () => {
    expect(readWindborne(undefined)).toBeUndefined();
    expect(readWindborne('foglie')).toBeUndefined();
    expect(readWindborne([])).toBeNull();
    expect(readWindborne([{ kind: 'leaf', rate: 0 }])).toBeNull();
    expect(readWindborne([{ kind: 'leaf' }])).toEqual([{ kind: 'leaf', rate: WINDBORNE_LIMITS.rate0 }]);
    expect(readWindborne([{ kind: 'leaf', rate: 7, color: '#AA3311' }, { kind: 'leaf', rate: 0.2 }, { kind: 'brace', rate: 1 }, { kind: 'dust', rate: 0.333 }])).toEqual([
      { kind: 'leaf', rate: 1, color: '#aa3311' },
      { kind: 'dust', rate: 0.35 },
    ]);
    expect(readWindborne([{ module: TUMBLEWEED, rate: 0.4 }])).toEqual([{ module: TUMBLEWEED, rate: 0.4 }]);
    // Of a cover only particles, at most two; a thing of the world is the terrain's.
    expect(readWindborne([{ module: TUMBLEWEED, rate: 0.4 }], false)).toBeNull();
    expect(readWindborne([{ kind: 'leaf' }, { kind: 'pollen' }, { kind: 'fluff' }], false)).toHaveLength(2);
    expect(readWindborne([{ kind: 'leaf' }, { kind: 'pollen' }, { kind: 'fluff' }, { kind: 'dust' }])).toHaveLength(3);
    // Both or neither: not an entry.
    expect(readWindborne([{ kind: 'leaf', module: TUMBLEWEED }, { rate: 0.5 }])).toBeNull();
    expect(readWindborne([{ kind: 'leaf', rate: Number.NaN }])).toBeNull();
  });

  it('il validatore dice che cosa non va: il tipo, la spruzzaglia solo su un liquido, il modulo solo sul terreno, il tasso', () => {
    expect(windborneErrors('g', undefined)).toEqual([]);
    expect(windborneErrors('g', [{ kind: 'leaf', rate: 0.4 }, { module: TUMBLEWEED, rate: 0.5 }])).toEqual([]);
    expect(windborneErrors('w', [{ kind: 'spray' }], 'tile', true)).toEqual([]);
    expect(windborneErrors('g', 'foglie').join(' ')).toMatch(/elenco/);
    expect(windborneErrors('g', [{ kind: 'brace' }]).join(' ')).toMatch(/kind è uno tra/);
    expect(windborneErrors('g', [{ kind: 'spray' }]).join(' ')).toMatch(/spray solo su un liquido/);
    expect(windborneErrors('g', [{ module: TUMBLEWEED }], 'cover').join(' ')).toMatch(/solo sul terreno/);
    expect(windborneErrors('g', [{ kind: 'leaf', rate: 2 }]).join(' ')).toMatch(/rate fra 0 e 1/);
    expect(windborneErrors('g', [{ kind: 'leaf' }, { kind: 'leaf' }]).join(' ')).toMatch(/due volte/);
    expect(windborneErrors('g', [{ kind: 'leaf' }, { kind: 'dust' }, { kind: 'sand' }, { kind: 'snow' }]).join(' ')).toMatch(/al più 3/);
    const manifest = (windborne: unknown, cover?: unknown) =>
      JSON.stringify({ id: 'world.prova', name: 'prova', kind: 'generator', tiles: { g: { name: 'prato', color: '#5a9e48', solid: false, layer: 'ground', cross: 'walk', windborne, ...(cover ? { cover } : {}) } } });
    const v = new Validator({ check: () => undefined } as never);
    expect(v.parseManifest('modules/world.prova/manifest.json', manifest([{ kind: 'pollen', rate: 0.3 }])).errors).toEqual([]);
    expect(v.parseManifest('modules/world.prova/manifest.json', manifest([{ kind: 'spray' }])).errors.join(' ')).toMatch(/spray/);
    expect(v.parseManifest('modules/world.prova/manifest.json', manifest(undefined, [{ model: 'cover-shrub', density: 1, windborne: [{ kind: 'nebbia' }] }])).errors.join(' ')).toMatch(/cover\.windborne/);
  });

  it('la copertura dichiara le sue particelle: il campo resta nel tipo letto, la sua densità ne pesa il tasso', () => {
    expect(readCover([{ model: 'cover-shrub', density: 0.5, windborne: [{ kind: 'leaf', rate: 0.6 }] }])).toEqual([{ model: 'cover-shrub', density: 0.5, windborne: [{ kind: 'leaf', rate: 0.6 }] }]);
    expect(readCover([{ model: 'cover-shrub', density: 0.5, windborne: [] }])).toEqual([{ model: 'cover-shrub', density: 0.5, windborne: [] }]);
    expect(readCover([{ model: 'cover-shrub', density: 0.5 }])).toEqual([{ model: 'cover-shrub', density: 0.5 }]);
    const meadow = { name: 'radura', layer: 'ground', solid: false, windborne: [] };
    // The terrain sheds nothing of its own; the shrubs of its cover their leaves (a quarter of them: half a shrub a tile), the tufts unsaid their fluff.
    const s = sheddingOf(meadow, [{ model: 'cover-shrub', density: 0.5, windborne: [{ kind: 'leaf', rate: 0.6 }] }, { model: 'cover-tuft', density: 4 }]);
    expect(s.things).toEqual([]);
    expect(s.particles).toEqual([
      { kind: 'leaf', rate: 0.15, shore: false, cover: true },
      { kind: 'fluff', rate: 0.15, shore: false, cover: true },
    ]);
    // A cover that says none: none.
    expect(sheddingOf(meadow, [{ model: 'cover-shrub', density: 2, windborne: [] }]).particles).toEqual([]);
  });

  it('dal nome, per gli universi di prima: le terre di mesa, il bosco, il mare e non il fiume, mai l’asfalto', () => {
    const has = (id: string): boolean => id === TUMBLEWEED;
    const kinds = (t: Record<string, unknown>, h: (id: string) => boolean = has) => (windborneByName(t, h) ?? []).map((w) => w.kind ?? w.module);
    const ground = (name: string) => ({ name, layer: 'ground', solid: false, cross: 'walk' });
    expect(kinds(ground('prateria'))).toEqual(['pollen', 'fluff', TUMBLEWEED]);
    expect(kinds(ground('sabbia del deserto'))).toEqual(['sand', TUMBLEWEED]);
    expect(kinds(ground('sabbia del deserto'), () => false)).toEqual(['sand']);
    expect(kinds(ground('pista battuta'))).toEqual(['dust']);
    expect(kinds(ground("brina d'altura"))).toEqual(['snow']);
    expect(kinds(ground('grano maturo'))).toEqual(['chaff']);
    expect(kinds(ground('prato'))).toEqual(['pollen', 'fluff']);
    expect(kinds(ground('strada asfaltata'))).toEqual([]);
    expect(kinds(ground('marciapiede di assi'))).toEqual([]);
    expect(kinds({ name: 'macchia di pioppi e arbusti', layer: 'vegetation', solid: true })).toEqual(['leaf']);
    expect(kinds({ name: 'cactus fitti', layer: 'vegetation', solid: true })).toEqual([]);
    expect(kinds({ name: 'frutteto in fiore', layer: 'vegetation', solid: true })).toEqual(['petal']);
    expect(kinds({ name: 'acqua profonda', layer: 'liquid', solid: true, cross: 'swim' })).toEqual(['spray']);
    expect(kinds({ name: 'secca', layer: 'liquid', solid: true, cross: 'swim', depth: 'reef' })).toEqual(['spray']);
    expect(kinds({ name: 'fiume torbido', layer: 'liquid', solid: true, cross: 'swim' })).toEqual([]);
    expect(kinds({ name: 'acqua bassa', layer: 'liquid', solid: true, cross: 'swim', depth: 'shallow' })).toEqual([]);
    expect(kinds({ name: 'mare basso', layer: 'liquid', solid: true, cross: 'swim', depth: 'shallow' })).toEqual(['spray']);
    expect(kinds({ name: 'lava', layer: 'liquid', solid: true, cross: 'none' })).toEqual([]);
    expect(kinds({ name: 'parete di assi', layer: 'wall', solid: true })).toEqual([]);
    // What a terrain says wins over its name; an empty list is none.
    expect(sheddingOf({ ...ground('prateria'), windborne: [] }, undefined, has)).toEqual({ particles: [], things: [] });
    expect(sheddingOf({ ...ground('prateria'), windborne: [{ kind: 'petal', rate: 0.2 }] }, undefined, has).particles.map((p) => p.kind)).toEqual(['petal']);
    // The spray is the shore's: said of a liquid, at the shore; of a ground nothing.
    expect(sheddingOf({ name: 'mare', layer: 'liquid', solid: true, cross: 'swim' }, undefined).particles).toEqual([{ kind: 'spray', rate: 0.6, shore: true, cover: false }]);
    expect(sheddingOf({ ...ground('prato'), windborne: [{ kind: 'spray' }] }, undefined).particles).toEqual([]);
    // Every kind has its look on the client.
    for (const kind of PARTICLE_KINDS) expect(PARTICLE_LOOK[kind], kind).toBeDefined();
  });
});

describe('le cose che il vento porta: la deriva (T551)', () => {
  it('la deriva si legge entro 0-1, solo per una cosa leggera; dal nome per un cespuglio rotolante; mai qualcuno, un oggetto, un veicolo', () => {
    expect(readDrift(0.857)).toBe(0.86);
    expect(readDrift(3)).toBe(1);
    expect(readDrift('molto')).toBeUndefined();
    expect(driftErrors({ drift: 0.8, mass: 0.4 })).toEqual([]);
    expect(driftErrors({ drift: 1.5 })).toHaveLength(1);
    expect(driftErrors({ drift: 0.5, mass: 40 }).join(' ')).toMatch(/leggera/);
    for (const name of ['Cespuglio rotolante', 'cespugli rotolanti del canyon', 'Tumbleweed', 'Palla di sterpi', 'Rotolacampo']) expect(saysDrift(name), name).toBe(true);
    for (const name of ['Cespuglio di more', 'Masso rotolante', 'Botte', 'Rotolo di stoffa']) expect(saysDrift(name), name).toBe(false);
    const seed = JSON.parse(bundledFiles[`modules/${TUMBLEWEED}/manifest.json`]!);
    expect(driftOf(seed)).toBe(0.85);
    expect(driftOf({ name: 'Cespuglio rotolante', kind: 'entity', physics: { pushable: true, mass: 0.5 } })).toBe(DRIFT.byName);
    expect(driftOf({ name: 'Cespuglio rotolante', kind: 'entity', physics: { drift: 0, pushable: true } })).toBe(0);
    expect(driftOf({ name: 'Cespuglio rotolante', kind: 'item' })).toBe(0);
    expect(driftOf({ name: 'Cespuglio rotolante', kind: 'entity', persona: 'chi rotola' })).toBe(0);
    expect(driftOf({ name: 'Cespuglio rotolante', kind: 'entity', vehicle: { medium: 'land' } })).toBe(0);
    expect(driftOf({ name: 'Cespuglio rotolante', kind: 'entity', physics: { mass: 30, drift: 1 } })).toBe(0);
    expect(driftOf({ name: 'Cespuglio rotolante', kind: 'entity', physics: { solid: true } })).toBe(0);
  });

  it('il passo: la via va verso quella del vento quanto la presa lascia; quante cose una terra mette in un luogo', () => {
    let way = { vx: 0, vy: 0 };
    for (let i = 0; i < 600; i++) way = driftWay(way, { vx: 1, vy: 0 }, 1, DT);
    expect(way.vx).toBeCloseTo(DRIFT.speed, 3);
    expect(driftWay({ vx: 0, vy: 0 }, { vx: 1, vy: 0 }, 0.5, DT).vx).toBeCloseTo(DRIFT.speed * 0.5 * DRIFT.grip * DT, 6);
    // Without wind it comes to rest; the gust within its share.
    for (let i = 0; i < 600; i++) way = driftWay(way, undefined, 1, DT);
    expect(Math.abs(way.vx)).toBeLessThan(1e-3);
    expect(driftWay({ vx: Number.NaN, vy: 0 }, { vx: Number.NaN, vy: 1 }, 1, 1, 5)).toEqual({ vx: 0, vy: DRIFT.speed * (1 + DRIFT.gust) });
    expect(thingsOnPlace(0, 1, 0)).toBe(0);
    expect(thingsOnPlace(324, 0.5, 0.99)).toBe(1);
    expect(thingsOnPlace(324, 0.5, 0.1)).toBe(2);
    expect(thingsOnPlace(324, 1, 0)).toBe(3);
    expect(thingsOnPlace(324, 1, 0, 1)).toBe(1);
  });
});

// --- In the kernel ------------------------------------------------------------------------------------------------------------------

/** The seed with a wind blowing east (and a little south), its meadow said to roll tumbleweeds where `roll` is. */
function filesWith(opts: { wind?: [number, number]; roll?: number; multiplayer?: boolean } = {}): FileMap {
  const cfg = JSON.parse(bundledFiles['universe.json']!);
  const automata: AutomatonSpec[] = opts.wind ? [{ id: 'wind', family: 'wind', cell: 1, hz: 10, prevailing: opts.wind, layerHeight: 32 }] : [];
  const next = { ...cfg, ...(opts.multiplayer ? { game: { mode: 'multiplayer', death: 3 } } : {}), ...(automata.length ? { nature: { ...DEFAULT_NATURE, automata } } : {}) };
  const out: FileMap = { ...bundledFiles, 'universe.json': JSON.stringify(next, null, 2) + '\n' };
  if (opts.roll !== undefined) {
    const path = 'modules/world.terrain/manifest.json';
    const m = JSON.parse(out[path]!);
    m.tiles.g.windborne = [{ kind: 'pollen', rate: 0.3 }, { module: TUMBLEWEED, rate: opts.roll }];
    out[path] = JSON.stringify(m, null, 1);
  }
  return out;
}

async function boot(files: FileMap) {
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
  for (let i = 0; i < 120 && k.chunks.get('0,0')?.stage !== 'planned'; i++) {
    k.tick(DT);
    await new Promise((r) => setTimeout(r, 15));
  }
  k.tick(DT);
  return k;
}

/** A clear field of meadow around the wanderer (no thing on it), the carpet off; a tumbleweed `dx, dy` from them. */
function field(k: Kernel, dx = 3, dy = 0, size = 14) {
  k.carpet()!.active = false;
  const c = k.wandererCarpet();
  const x0 = Math.floor(c.x) - size, y0 = Math.floor(c.y) - size;
  for (let r = 0; r <= 2 * size; r++) for (let col = 0; col <= 2 * size; col++) k.setTile(x0 + col, y0 + r, 'g');
  for (const id of k.ecs.query('pos')) {
    const p = k.ecs.get(id, 'pos');
    if (id !== k.wandererEntity && Math.abs(p.x - c.x) < size + 4 && Math.abs(p.y - c.y) < size + 4) k.ecs.destroy(id);
  }
  k.tick(DT);
  const id = k.spawnModuleEntity(k.modules.get(TUMBLEWEED)!, Math.floor(c.x) + dx + 0.5, Math.floor(c.y) + dy + 0.5);
  return { id, c, x0, y0 };
}

const run = (k: Kernel, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) k.tick(DT);
};

describe('la deriva nel kernel (T551)', () => {
  it('il cespuglio rotolante del seme nasce con la sua deriva, senza vel: lo porta il kernel, non sys.physics', async () => {
    const k = await boot(filesWith({ wind: [0.06, 0.02] }));
    const { id } = field(k);
    expect(k.ecs.get(id, 'body')).toMatchObject({ drift: 0.85, solid: false, pushable: true });
    expect(k.ecs.get(id, 'drift')).toEqual({ vx: 0, vy: 0 });
    expect(k.ecs.has(id, 'vel')).toBe(false);
    // A crate is as before.
    const crate = k.spawnModuleEntity(k.modules.get('object.crate')!, 0, 0);
    expect(k.ecs.has(crate, 'vel')).toBe(true);
    expect(k.ecs.has(crate, 'drift')).toBe(false);
  }, 60_000);

  it('il vento lo porta sottovento; senza vento resta, ma il viandante che ci cammina contro lo sposta', async () => {
    const k = await boot(filesWith({ wind: [0.06, 0.02] }));
    const { id } = field(k, 2, 4);
    const p0 = { ...k.ecs.get(id, 'pos') };
    run(k, 3);
    const p1 = k.ecs.get(id, 'pos');
    const wind = k.worldWind(p1.x, p1.y)!;
    const moved = { x: p1.x - p0.x, y: p1.y - p0.y };
    // Downwind, more than a few tiles in three seconds.
    expect((moved.x * wind.vx + moved.y * wind.vy) / wind.speed).toBeGreaterThan(2);
    const still = await boot(filesWith());
    const s = field(still, 2, 0);
    const q0 = { ...still.ecs.get(s.id, 'pos') };
    run(still, 2);
    expect(still.ecs.get(s.id, 'pos')).toMatchObject({ x: q0.x, y: q0.y });
    // The wanderer stands where it is: it is pushed out of them, away.
    const w = still.wandererCarpet();
    const pos = still.ecs.get(s.id, 'pos');
    Object.assign(pos, { x: w.x + 0.2, y: w.y });
    run(still, 0.5);
    expect(still.ecs.get(s.id, 'pos').x - w.x).toBeGreaterThan(0.5);
  }, 120_000);

  it('ciò che è solido lo ferma: contro un muro di roccia non passa, e non va dove il mondo non è caricato', async () => {
    const k = await boot(filesWith({ wind: [0.08, 0] }));
    const { id, c } = field(k, 0, 3);
    const wall = Math.floor(c.x) + 5;
    for (let r = -14; r <= 14; r++) k.setTile(wall, Math.floor(c.y) + r, 'r');
    run(k, 6);
    const p = k.ecs.get(id, 'pos');
    expect(p.x).toBeLessThan(wall - 0.3 + 1e-6);
    expect(p.x).toBeGreaterThan(wall - 1.5);
  }, 120_000);

  it('al più DRIFT.moving si muovono, i più vicini a un viandante; il ritmo fermo del mondo li lascia', async () => {
    const k = await boot(filesWith({ wind: [0.06, 0.02] }));
    const { c } = field(k, -10, -10, 14);
    const ids: number[] = [];
    for (let i = 0; i < DRIFT.moving + 4; i++) ids.push(k.spawnModuleEntity(k.modules.get(TUMBLEWEED)!, Math.floor(c.x) - 10 + (i % 6) * 1.5 + 0.5, Math.floor(c.y) - 10 + Math.floor(i / 6) * 1.5 + 0.5));
    const before = new Map<number, { x: number; y: number }>(ids.map((id) => [id, { ...k.ecs.get(id, 'pos') }]));
    k.tick(DT);
    const moving = ids.filter((id) => {
      const w = k.ecs.get(id, 'drift');
      return w.vx !== 0 || w.vy !== 0;
    });
    expect(moving.length).toBeLessThanOrEqual(DRIFT.moving);
    expect(moving.length).toBeGreaterThan(DRIFT.moving - 4);
    // The farthest from the wanderer are the ones left.
    const dist = (id: number) => Math.hypot(before.get(id)!.x - c.x, before.get(id)!.y - c.y);
    const still = ids.filter((id) => !moving.includes(id));
    expect(Math.min(...still.map(dist))).toBeGreaterThanOrEqual(Math.max(...moving.map(dist)) - 1e-9);
    // The world held (`pace: hold`): the wind takes none of them, what way they had dies away.
    k.paceHeld = () => true;
    run(k, 5);
    const after = new Map<number, { x: number; y: number }>(ids.map((id) => [id, { ...k.ecs.get(id, 'pos') }]));
    run(k, 1);
    for (const id of ids) expect(Math.hypot(k.ecs.get(id, 'pos').x - after.get(id)!.x, k.ecs.get(id, 'pos').y - after.get(id)!.y)).toBeLessThan(0.02);
  }, 120_000);

  it('una terra che lo dice mette i cespugli rotolanti nei suoi luoghi, dal seme, al più tre a luogo; senza vento nessuno', async () => {
    const count = (k: Kernel) => k.ecs.query('module', 'origin').filter((e) => k.ecs.get(e, 'module').id === TUMBLEWEED && /#w\d+$/.test(k.ecs.get(e, 'origin').key));
    const k = await boot(filesWith({ wind: [0.06, 0.02], roll: 1 }));
    run(k, 1);
    const all = count(k);
    expect(all.length).toBeGreaterThan(0);
    const byPlace = new Map<string, number>();
    for (const e of all) {
      const key = String(k.ecs.get(e, 'origin').key).split('#')[0]!;
      byPlace.set(key, (byPlace.get(key) ?? 0) + 1);
    }
    for (const n of byPlace.values()) expect(n).toBeLessThanOrEqual(DRIFT.perPlace);
    // The same world from the seed: the same things in the places both have planned.
    const again = await boot(filesWith({ wind: [0.06, 0.02], roll: 1 }));
    const planned = (kk: Kernel) => new Set([...kk.chunks.values()].filter((ch) => ch.stage === 'planned').map((ch) => ch.key));
    const both = [...planned(k)].filter((key) => planned(again).has(key));
    const born = (kk: Kernel) => count(kk).map((e) => `${kk.ecs.get(e, 'origin').key}`).filter((o) => both.includes(o.split('#')[0]!)).sort();
    expect(both.length).toBeGreaterThan(0);
    expect(born(again)).toEqual(born(k));
    expect(count(await boot(filesWith({ roll: 1 })))).toHaveLength(0);
    // The seed's meadow says nothing: its name says pollen, not tumbleweeds.
    expect(count(await boot(filesWith({ wind: [0.06, 0.02] })))).toHaveLength(0);
    expect(k.shedding('g').things).toEqual([{ module: TUMBLEWEED, rate: 1 }]);
  }, 180_000);

  it('in molti lo muove il server, e lo specchio lo vede muoversi; lo specchio non lo muove da sé', async () => {
    const k = await boot(filesWith({ wind: [0.07, 0.02], multiplayer: true }));
    const server = new SessionServer(k);
    const { server: s, client: c } = fakeLink();
    server.connect(s);
    const session = new SessionClient(c, { id: 'anna' });
    await session.ready;
    const mirror = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
    const thin = new ThinClient(mirror, session);
    const frames = (n: number) => {
      for (let i = 0; i < n; i++) {
        thin.k.tick(DT);
        thin.frame(DT);
        server.tick(DT);
      }
    };
    frames(30);
    const at = k.wandererAt('anna')!;
    const id = k.spawnModuleEntity(k.modules.get(TUMBLEWEED)!, Math.floor(at.x) + 2.5, Math.floor(at.y) + 2.5);
    // Its way clear of what the place has: the tiles east of it are meadow.
    for (let col = 0; col < 12; col++) for (let r = -2; r <= 2; r++) k.setTile(Math.floor(at.x) + 2 + col, Math.floor(at.y) + 2 + r, 'g');
    frames(30);
    // The one the server made: of the tumbleweeds the mirror has, the nearest to where the server has it.
    const seen = () => {
      const p = k.ecs.get(id, 'pos');
      const list = [...mirror.ecs.query('module', 'pos')].filter((e) => mirror.ecs.get(e, 'module').id === TUMBLEWEED);
      return list.sort((a, b) => Math.hypot(mirror.ecs.get(a, 'pos').x - p.x, mirror.ecs.get(a, 'pos').y - p.y) - Math.hypot(mirror.ecs.get(b, 'pos').x - p.x, mirror.ecs.get(b, 'pos').y - p.y))[0];
    };
    const there = seen();
    expect(there).toBeDefined();
    expect(mirror.ecs.get(there!, 'body')?.drift).toBe(0.85);
    expect(mirror.ecs.has(there!, 'drift')).toBe(false);
    const x0 = mirror.ecs.get(there!, 'pos').x;
    frames(120);
    const server1 = k.ecs.get(id, 'pos');
    const mirror1 = mirror.ecs.get(seen()!, 'pos');
    expect(server1.x - (Math.floor(at.x) + 2.5)).toBeGreaterThan(1);
    expect(mirror1.x - x0).toBeGreaterThan(1);
    expect(Math.abs(mirror1.x - server1.x)).toBeLessThan(1);
    // The client's files carry what the wind takes from a terrain, and nothing more of it.
    const files = playerFiles(filesWith({ roll: 0.5 }));
    const tiles = JSON.parse(files['modules/world.terrain/manifest.json']!).tiles;
    expect(tiles.g.windborne).toEqual([{ kind: 'pollen', rate: 0.3 }, { module: TUMBLEWEED, rate: 0.5 }]);
  }, 180_000);

  it('il Fisico della Fucina scrive la deriva di ciò che il vento fa rotolare, e nient’altro la prende', async () => {
    const k = await boot(filesWith());
    const r = await k.forgeModule('un cespuglio rotolante di sterpi secchi', 'agente', 'object');
    expect(r.ok).toBe(true);
    const m = k.modules.get(r.id!)!.manifest;
    expect(m.physics).toMatchObject({ drift: 0.8, pushable: true });
    expect(driftOf(m)).toBe(0.8);
    const s = await k.forgeModule('una panca di legno', 'agente', 'object');
    expect(k.modules.get(s.id!)!.manifest.physics?.drift).toBeUndefined();
  }, 120_000);
});

describe('le particelle a schermo (T551)', () => {
  const mote = (over: Partial<Mote> = {}): Mote => ({ x: 0, y: 0, h: 1, vx: 0, vy: 0, vh: 0, age: 0, life: 6, ground: 0, lying: -1, phase: 0, ...over });

  it('una foglia va col vento, scende e si posa, poi svanisce; la spruzzaglia sale e ricade, e muore', () => {
    const leaf = mote();
    let alive = true, t = 0;
    for (let i = 0; i < 240 && leaf.lying < 0; i++) alive = moteStep(leaf, PARTICLE_LOOK.leaf, DT, [1, 0], (t += DT));
    expect(alive).toBe(true);
    expect(leaf.lying).toBeGreaterThanOrEqual(0);
    expect(leaf.h).toBe(0);
    expect(leaf.x).toBeGreaterThan(1);
    const x = leaf.x;
    for (let i = 0; i < 30; i++) moteStep(leaf, PARTICLE_LOOK.leaf, DT, [1, 0], (t += DT));
    expect(leaf.x).toBe(x);
    expect(moteScale(leaf, PARTICLE_LOOK.leaf)).toBeLessThan(1);
    for (let i = 0; i < 60 * PARTICLE_LOOK.leaf.rest && alive; i++) alive = moteStep(leaf, PARTICLE_LOOK.leaf, DT, [1, 0], (t += DT));
    expect(alive).toBe(false);
    const spray = mote({ h: 0, vh: PARTICLE_LOOK.spray.lift, life: 3 });
    let top = 0;
    alive = true;
    for (let i = 0; i < 180 && alive; i++) {
      alive = moteStep(spray, PARTICLE_LOOK.spray, DT, [0.5, 0], i * DT);
      top = Math.max(top, spray.h);
    }
    expect(alive).toBe(false);
    expect(top).toBeGreaterThan(0.2);
  });

  it('il polline resta in aria, la sabbia salta; l’onda rompe col respiro della schiuma; i colori schiariti', () => {
    const pollen = mote({ h: 0.5, life: 4 });
    for (let i = 0; i < 120; i++) moteStep(pollen, PARTICLE_LOOK.pollen, DT, [0.8, 0.2], i * DT);
    expect(pollen.h).toBeGreaterThan(0.5);
    expect(pollen.lying).toBe(-1);
    expect(breaking(0, Math.PI / 2 / 1)).toBeCloseTo(1, 6);
    expect(breaking(0, -Math.PI / 2)).toBeCloseTo(0, 6);
    expect(lighter('#000000', 0.5)).toEqual([0.5, 0.5, 0.5]);
    expect(lighter('#ff0000', 0)).toEqual([1, 0, 0]);
    expect(WINDBORNE.max).toBeGreaterThan(16);
  });
});
