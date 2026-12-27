// The castle of aurora's complexes (T837): the author's fort as a massing, walls with a way on top, towers and a keep of the medieval set. What the
// kernel had not: a stair that winds in one bay, a building that encloses, merlons and slits, the great work of a land, chosen by a field declared and
// never by a name. A hundred seeds of each massing laid out and walked on the plan, a few on the voxels as a body walks them (`CASTELLO_SEMI=100` for
// all: what lab/banco/castello/semi.ts measures); the complexes there were, the same voxel by voxel; a world born before that takes it. Offline.

import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { caseKey, CASES, printOf } from '../lab/banco/castello/impronte';
import { readAtlas, regionAt } from '../src/kernel/atlas';
import { MERLONS, merlonAt } from '../src/kernel/battlements';
import { BAY, brickSetErrors, STOREY } from '../src/kernel/bricks';
import { bundledFiles } from '../src/kernel/bundle';
import { COMUNE } from '../src/kernel/cards';
import { MemoryChunks } from '../src/kernel/chunks';
import { buildComplex, complexErrors, complexHomes, complexModules, complexSet, massingFor, moduleFiles, quarterOf, runMassing, type ComplexModule, type ComplexResult } from '../src/kernel/complex';
import { onceOnly } from '../src/kernel/complexinterior';
import { checkPlan, mendWays, outerGround, planErrors, planLibrary, planOf } from '../src/kernel/complexplan';
import { DISTRIBUTIONS_MODULE, leadingRole, wardOf } from '../src/kernel/distributions';
import { walkIn } from '../src/kernel/forms';
import { furnishing, isKind, SEED_FURNISHING, SEED_FURNITURE } from '../src/kernel/furniture';
import { homeUnits } from '../src/kernel/homes';
import { Kernel } from '../src/kernel/kernel';
import { hash32 } from '../src/kernel/rng';
import { apartBuildings, measureMassing, premisesFor, proveMassing } from '../src/kernel/massing';
import { namePlace } from '../src/kernel/names';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap } from '../src/kernel/types';
import { prepareUniverse } from '../src/kernel/universes';
import { MockAiModels } from '../src/kernel/ai/mock';
import { castleWalk } from './castello-criteri';
import { modelOf, seatsOn } from './posti';
import { NoComplexes } from './reti-sottosuolo-criteri';

const DIR = 'modules/bricks.aurora/';
const aurora = (files: FileMap = bundledFiles): ComplexModule => complexModules(files).find((m) => m.setting === 'aurora')!;
const mod = aurora();
const mf = moduleFiles(bundledFiles, mod.dir);
const lib = planLibrary(mod, mf);
const CASTLES = ['castle-lot', 'castle-block'] as const;
const quarter = quarterOf(mod, 'castello')!;
const spec = (name: string) => mod.massings.find((m) => m.name === name)!;
const xmlOf = (name: string) => bundledFiles[mod.dir + spec(name).program];
/** A castle's massing and the plan of its storeys, as the complex makes them before the wave. */
const laid = (name: string, seed: number) => {
  const run = runMassing(mod, spec(name), xmlOf(name), seed, 10_000, quarter);
  const mended = mendWays(run.massing, run.buildings);
  return { ...mended, small: run.small, plan: planOf(mended.massing, mended.buildings, seed, lib) };
};
const built = new Map<string, ComplexResult>();
const castle = (name: string, seed: number): ComplexResult => {
  const key = `${name}#${seed}`;
  if (!built.has(key)) built.set(key, buildComplex(mod, mf, name, seed, { quarter: 'castello' }));
  return built.get(key)!;
};
const HUNDRED = Array.from({ length: 100 }, (_, i) => i + 1);

describe('il set e la massa', () => {
  it('il modulo di aurora regge, e il castello è un suo quartiere con un ruolo, le sue masse, le sue tipologie per nome', () => {
    const man = JSON.parse(bundledFiles[`${DIR}manifest.json`]);
    expect(complexErrors(man)).toEqual([]);
    expect(planErrors(man, bundledFiles, DIR)).toEqual([]);
    expect(quarter.role).toBe('defense');
    for (const name of CASTLES) {
      expect(spec(name)).toMatchObject({ weight: 0, landmark: true, under: expect.any(String), typologies: expect.arrayContaining(['castello-cortina', 'castello-torre', 'castello-mastio']), wings: { 'castello-torre': 'castello-cortina' } });
      expect(quarter.massings[name]).toBeGreaterThan(0);
    }
    // Never drawn for a place of houses, whatever the draw.
    for (let pick = 0; pick < 1_000_000; pick += 9973) for (const g of ['lot', 'block'] as const) expect(massingFor(mod, g, pick)!.name).toBe(g);
    // The stair that winds in one bay, the gate: bricks of the set, for the letters of a massing that has them.
    const names = mod.spec.bricks.map((b) => b.name);
    expect(names).toEqual(expect.arrayContaining(['chiocciola-terra', 'chiocciola-piano', 'chiocciola-cima', 'portone']));
    expect(complexSet(mod, mf).problems).toEqual([]);
  });

  it('le masse passano la prova del kernel: le loro premesse al posto di quelle delle case, l’onda, il cammino', { timeout: 120_000 }, () => {
    const premises = premisesFor(mod, spec('castle-block'));
    // The keep is taller than a house of aurora may be, its walls longer; what a landmark does not say stays the module's.
    expect(mod.premises!.storeys!.max).toBe(3);
    expect(premises.storeys).toEqual({ max: 4 });
    expect(premises.touching).toEqual({ min: 0.5 });
    expect(premises.storeyShares).toBeUndefined();
    expect(premisesFor(mod, { landmark: true, premises: { storeys: { max: 9 } } }).footprint).toEqual(mod.premises!.footprint);
    expect(proveMassing(mod, bundledFiles, spec('castle-lot'), xmlOf('castle-lot'), { weave: true }).errors).toEqual([]);
    expect(proveMassing(mod, bundledFiles, spec('castle-block'), xmlOf('castle-block')).errors).toEqual([]);
  });

  it('un manifest che dice male le mura torna col motivo', () => {
    const man = JSON.parse(bundledFiles[`${DIR}manifest.json`]);
    const with_ = (patch: (m: any) => void) => {
      const m = structuredClone(man);
      patch(m);
      return complexErrors(m).join('\n');
    };
    const block = (m: any) => m.massings.find((x: any) => x.name === 'castle-block');
    const wall = (m: any) => m.typologies.find((x: any) => x.id === 'castello-cortina');
    expect(with_((m) => (block(m).typologies = ['castello-cortina', 'torre-che-non-c-e']))).toMatch(/typologies che il modulo non ha: torre-che-non-c-e/);
    expect(with_((m) => (block(m).typology = 'castello-cortina'))).toMatch(/typology o typologies/);
    expect(with_((m) => (block(m).wings = { 'castello-torre': 'castello-torre' }))).toMatch(/wings/);
    expect(with_((m) => (block(m).wings = { 'castello-torre': 'castello-cortina', 'castello-cortina': 'castello-mastio' }))).toMatch(/mai un'ala di un'ala/);
    expect(with_((m) => (block(m).props = { bare: 2 }))).toMatch(/props/);
    expect(with_((m) => (wall(m).entry = 'street'))).toMatch(/entry/);
    expect(with_((m) => (wall(m).relief = 40))).toMatch(/relief/);
    expect(with_((m) => (wall(m).parapet = 'spine'))).toMatch(/parapet/);
    expect(with_((m) => (wall(m).cellar = 'cantina'))).toMatch(/cellar/);
    expect(with_((m) => (m.quarters.find((q: any) => q.name === 'castello').role = 'castle'))).toMatch(/role/);
    // Merlons where one enters from the street are no defence, a shop has no slit.
    expect(with_((m) => delete wall(m).entry)).toMatch(/merlons/);
    expect(with_((m) => (wall(m).ground = 'shops'))).toMatch(/slit/);
  });
});

describe('cento castelli, sulla pianta', () => {
  it.each(CASTLES)('%s: a cento semi una cinta sola, la porta fra due torri, il mastio lontano, ogni vano raggiunto, le stanze che il castello deve avere', { timeout: 180_000 }, (name) => {
    let far = 0;
    const shapes = new Set<string>();
    for (const seed of HUNDRED) {
      const { massing: m, buildings, plan, small } = laid(name, seed);
      const at = `${name}, seme ${seed}`;
      expect(small, at).toMatchObject({ merged: 0, terraces: 0 });
      const wall = buildings.filter((b) => b.typology.walk);
      expect(wall, at).toHaveLength(1);
      // Its towers and its gate are its wings: one building, one plan.
      expect(new Set([...wall[0].looks!.values()].map((t) => t.id)), at).toEqual(new Set(['castello-torre']));
      const columns: Array<[number, number, string]> = wall[0].columns.map((c) => [c.x, c.y, m.letter(c.x, c.y, 0)]);
      const gate = columns.filter(([, , L]) => L === 'p');
      expect(gate, at).toHaveLength(1);
      const [gx, gy] = gate[0];
      // The gate between two towers, on a straight stretch.
      const beside = (dx: number, dy: number) => m.letter(gx + dx, gy + dy, 0) === 'i' && m.letter(gx - dx, gy - dy, 0) === 'i';
      expect(beside(1, 0) || beside(0, 1), at).toBe(true);
      // The wall goes all round: from outside one comes into the court only by the gate.
      const outer = outerGround(m);
      const courts: number[] = [];
      for (let y = 0; y < m.Y; y++) for (let x = 0; x < m.X; x++) if (m.building(x, y) < 0 && !outer.has(x + y * m.X)) courts.push(x + y * m.X);
      expect(courts.length, at).toBeGreaterThanOrEqual(name === 'castle-lot' ? 6 : 16);
      const court = new Set(courts), first = [courts[0]];
      const seen = new Set(first);
      while (first.length) {
        const c = first.pop()!;
        for (const n of [c + 1, c - 1, c + m.X, c - m.X]) if (court.has(n) && !seen.has(n)) seen.add(n), first.push(n);
      }
      expect(seen.size, `${at}: la corte è una`).toBe(courts.length);
      // A tower on every corner of the wall toward the land, or beside it (the gate's, where the wall turns next to it).
      for (const [x, y] of columns) {
        const out = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([dx, dy]) => outer.has(x + dx + (y + dy) * m.X));
        if ([0, 1, 2, 3].some((d) => out[d] && out[(d + 1) % 4])) expect([[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]].some(([dx, dy]) => m.letter(x + dx, y + dy, 0) === 'i'), `${at}: spigolo ${x},${y}`).toBe(true);
      }
      // The keep, the tallest, away from the gate.
      const keep = buildings.find((b) => b.typology.id === 'castello-mastio')!;
      expect(keep.storeys, at).toBe(Math.max(...buildings.map((b) => b.storeys)));
      const away = Math.min(...keep.columns.map((c) => Math.abs(c.x - gx) + Math.abs(c.y - gy)));
      if (away >= (name === 'castle-lot' ? 3 : 5)) far++;
      // The plan: every room and landing reached on foot, one door each, and none of them on the land outside.
      expect(checkPlan(plan, m), at).toMatchObject({ unreached: 0, noDoor: 0 });
      expect(plan.problems, at).toEqual([]);
      for (const d of plan.doors) {
        const [x, y, z] = d.at;
        const nx = x + [1, 0, -1, 0][d.d], ny = y + [0, 1, 0, -1][d.d];
        if (z === 0 && m.building(nx, ny) < 0) expect(outer.has(nx + ny * m.X), `${at}: una porta sulla campagna in ${d.at}`).toBe(false);
      }
      const types = new Set(plan.units.map((u) => u.type));
      for (const t of ['sala-grande', 'sala-guardie', 'cappella', 'camerata', 'armeria', 'appartamento']) expect(types.has(t), `${at}: ${t}`).toBe(true);
      expect(plan.made.storeys.rule + plan.made.units.rule, at).toBe(0);
      let shape = '';
      for (let y = 0; y < m.Y; y++) for (let x = 0; x < m.X; x++) shape += m.letter(x, y, 0);
      shapes.add(shape);
    }
    expect(far).toBeGreaterThanOrEqual(name === 'castle-lot' ? 80 : 90);
    // Every seed another castle.
    expect(shapes.size).toBeGreaterThanOrEqual(name === 'castle-lot' ? 20 : 100);
  });

  it('chi ci abita: il signore nel mastio, le guardie nelle camerate', () => {
    for (const name of CASTLES) {
      expect(complexHomes(mod, bundledFiles, name, 1, quarter), name).toBeGreaterThanOrEqual(3);
      const info = castle(name, 1).info;
      const homes = homeUnits(info.plan!).map((k) => info.plan!.units[k].type);
      expect(homes[0], name).toBe('appartamento');
      expect(homes.slice(1).every((t) => t === 'camerata'), homes.join()).toBe(true);
    }
  });
});

describe('sui voxel, come cammina un corpo', () => {
  const all = Number(process.env.CASTELLO_SEMI ?? 0);
  const walked: Array<[string, number[]]> = [['castle-lot', all ? HUNDRED.slice(0, all) : [1, 2, 3, 4, 5, 6]], ['castle-block', all ? HUNDRED.slice(0, all) : [1, 2]]];
  it.each(walked)('%s: dal portone alla corte, al camminatoio, alla cima delle torri e del mastio, alle segrete', { timeout: all ? 1_800_000 : 240_000 }, (name, seeds) => {
    for (const seed of seeds) {
      const r = castle(name, seed);
      if (all) built.clear();
      const at = `${name}, seme ${seed}`;
      expect(r.info.seed, at).toBe(seed);
      expect(r.info.proof, at).toMatchObject({ groundOut: [], storeysOut: [] });
      expect(castleWalk(r), at).toEqual([]);
      // The dungeons under the keep, reached by its stair.
      expect(r.info.underProblem, at).toBeUndefined();
      expect(r.info.proof.under, at).toMatchObject({ missing: [], cellar: true });
      expect(r.info.under!.stairs.some((s) => s.kind === 'cellar'), at).toBe(true);
    }
  });

  it('si entra solo dal portone: murato quello, dalla campagna non si arriva in nessun vano del castello', { timeout: 120_000 }, () => {
    const r = castle('castle-lot', 2);
    const { grid, info } = r;
    const base = info.under?.base ?? 0;
    const gate = info.record.bays.find((b) => b.brick === 'portone' && b.at[2] === 0)!;
    const cells = new Uint8Array(grid.cells);
    const stone = cells.find((c) => c !== 0)!;
    for (let z = base; z < base + STOREY; z++)
      for (let y = 0; y < BAY; y++) for (let x = 0; x < BAY; x++) cells[gate.at[0] * BAY + x + (gate.at[1] * BAY + y) * grid.X + z * grid.X * grid.Y] = stone;
    const arrived = new Set<string>();
    for (const c of walkIn({ ...grid, cells }, r.palette, 16, base, [], 1, { jumps: false }).celle) if (c.z >= base) arrived.add(`${Math.floor(c.x / BAY)},${Math.floor(c.y / BAY)}`);
    const m = laid('castle-lot', 2).massing;
    const outer = outerGround(m);
    // The ring outside alone.
    expect([...arrived].filter((k) => { const [x, y] = k.split(',').map(Number); return !outer.has(x + y * m.X); })).toEqual([]);
    expect(arrived.size).toBeGreaterThan(10);
  });

  it('merli e feritoie stanno su ciò che difende: le mura, le torri, il mastio; mai sulla sala, sulla casa delle guardie, sulla cappella, sulle case', { timeout: 120_000 }, () => {
    for (const m of complexModules(bundledFiles))
      for (const t of m.typologies) {
        const defends = ['castello-cortina', 'castello-torre', 'castello-mastio'].includes(t.id);
        expect([t.parapet === 'merlons', t.window === 'slit', t.walk === true], `${m.setting} ${t.id}`).toEqual([defends, defends, defends && t.id !== 'castello-mastio']);
      }
    // On the voxels: the names of the colours say what a voxel is.
    const names = (r: ComplexResult) => new Set(Object.values(r.palette).map((e) => e.name ?? ''));
    const fort = names(castle('castle-block', 1));
    expect([...fort].some((n) => n.includes('merlo'))).toBe(true);
    expect([...fort].some((n) => n.includes('feritoia'))).toBe(true);
    const houses = names(buildComplex(mod, mf, 'lot', 11, { quarter: 'borgo' }));
    expect([...houses].filter((n) => n.includes('merlo') || n.includes('feritoia'))).toEqual([]);
    // One step from bay to bay, and round a corner.
    expect(BAY % MERLONS.step).toBe(0);
    for (let u = -16; u < 64; u++) expect(merlonAt(u)).toBe(merlonAt(u + BAY));
  });

  it('nella corte un pozzo e un carro, non un orto: al più due della stessa cosa, metà dei posti vuoti', () => {
    for (const name of CASTLES) expect(spec(name).props, name).toEqual({ bare: 0.5, most: 2 });
    expect(mod.massings.filter((m) => m.props).map((m) => m.name)).toEqual(['castle-block', 'castle-lot']);
  });

  it('le segrete solo sotto chi le chiede: sotto le case cantine come prima', { timeout: 120_000 }, () => {
    expect(mod.typologies.filter((t) => t.cellar).map((t) => [t.id, t.cellar])).toEqual([['castello-mastio', 'cell']]);
    const under = (r: ComplexResult) => r.info.buildings.map((b) => b.cellar).filter(Boolean);
    expect(under(castle('castle-lot', 1))).toEqual(['cell']);
    expect(under(buildComplex(mod, mf, 'lot', 11, { quarter: 'borgo' }))).toEqual([]);
  });
});

describe('i complessi che c’erano', () => {
  const before = JSON.parse(readFileSync('tests/fixtures/complessi-prima-t837.json', 'utf8')) as Record<string, ReturnType<typeof printOf>>;
  // All of them with lab/banco/castello/impronte.ts --confronta; here what weaves in a second or two, of every setting.
  const quick = CASES.filter((c) => ['aurora/lot#1', 'aurora/lot#2', 'aurora/lot#7', 'aurora/station#3', 'aurora/lot.borgo#11', 'aurora/lot.contrada#12', 'neapolis/lot#2', 'neapolis/villa#4', 'steampunk/lot#2'].includes(caseKey(c)));
  it('sono gli stessi, voxel per voxel, col loro registro e la loro pianta', { timeout: 240_000 }, () => {
    expect(quick).toHaveLength(9);
    const mods = complexModules(bundledFiles);
    for (const c of quick) expect(printOf(mods.find((m) => m.setting === c.setting)!, bundledFiles, c), caseKey(c)).toEqual(before[caseKey(c)]);
  });
});

// ---------------------------------------------------------------- who asks it

/** The seed's universe building complexes, with a land of radius 1 around 20,24 (dry, far from the start) of an environment and of a distribution. */
const world = (o: { environment?: string; layout?: Record<string, unknown>; structures?: Record<string, number>; quarter?: string; center?: [number, number]; radius?: number; files?: FileMap } = {}): FileMap => {
  const base = o.files ?? bundledFiles;
  const cfg = JSON.parse(base['universe.json']);
  const atlas = JSON.parse(base['world/atlas.json']);
  const environment = o.environment ?? 'village';
  atlas.regions.push({ id: 'terra', name: 'La Terra di Prova', description: 'una terra', environment, center: o.center ?? [20, 24], radius: o.radius ?? 1, ...(o.structures ? { distribution: 'prova' } : {}), ...(o.quarter ? { quarter: o.quarter } : {}) });
  const path = `modules/${DISTRIBUTIONS_MODULE}/manifest.json`;
  const dist = JSON.parse(base[path] ?? JSON.stringify({ id: DISTRIBUTIONS_MODULE, name: 'Distribuzioni', kind: 'data', distributions: [] }));
  if (o.structures) dist.distributions = [...(dist.distributions ?? []), { id: 'prova', name: 'La terra di prova', structures: o.structures, things: { other: 1 } }];
  const layouts = JSON.parse(base['modules/world.layouts/manifest.json']);
  if (o.layout) layouts.layouts[environment] = o.layout;
  return {
    ...base,
    'world/atlas.json': JSON.stringify(atlas, null, 2) + '\n',
    'universe.json': JSON.stringify({ ...cfg, complexes: true, ai: { ...cfg.ai, maxModels: 0 } }, null, 2) + '\n',
    ...(dist.distributions?.length ? { [path]: JSON.stringify(dist, null, 2) + '\n' } : {}),
    'modules/world.layouts/manifest.json': JSON.stringify(layouts, null, 2) + '\n',
  };
};
/** A world whose complexes are never woven: what is asked here is where they stand. */
const boot = (files: FileMap, chunks = new MemoryChunks()) => {
  const ai = new MockAiModels();
  ai.corruptRate = 0;
  return Kernel.boot({ files, store: memoryStore(), ai, chunks, forms: new NoComplexes() });
};
const LAND = [19, 20, 21].flatMap((x) => [23, 24, 25].map((y): [number, number] => [x, y]));
/** The complexes of the land, place by place, once all its places are composed in an order. */
const compose = async (k: Kernel, order: Array<[number, number]> = LAND, land = LAND) => {
  for (const [x, y] of order) await k.planAhead(x, y);
  return land.flatMap(([x, y]) => (k.chunks.get(`${x},${y}`)?.plan?.structures ?? []).flatMap((s) => (s.complex ? [{ at: `${x},${y}`, complex: s.complex, quarter: s.quarter }] : [])));
};
const works = <T extends { quarter?: string }>(list: T[]): T[] => list.filter((c) => c.quarter === 'castello');
const village = (k: string) => JSON.parse(bundledFiles['modules/world.layouts/manifest.json']).layouts[k];

describe('chi lo prende: un campo dichiarato, mai il nome', () => {
  const chance = Kernel.COMPLEX_CHANCE, blocks = Kernel.COMPLEX_BLOCKS;
  afterEach(() => {
    Kernel.COMPLEX_CHANCE = chance;
    Kernel.COMPLEX_BLOCKS = blocks;
  });

  it('il ruolo che guida una distribuzione: quello più pesato, mai alla pari', () => {
    const of = (o: Record<string, number>) => leadingRole(new Map(Object.entries(o)));
    expect(of({ defense: 40, dwelling: 20, none: 10 })).toBe('defense');
    expect(of({ dwelling: 40, defense: 8, inn: 6 })).toBe('dwelling');
    expect(of({ defense: 20, dwelling: 20 })).toBeUndefined();
    expect(of({ none: 50, defense: 20 })).toBeUndefined();
    expect(leadingRole(undefined)).toBeUndefined();
  });

  it('una terra il cui ambiente dichiara la difesa ha un castello, uno solo, e attorno la sua terra senza il disegno a caselle', { timeout: 120_000 }, async () => {
    const k = await boot(world({ environment: 'castle' }));
    const all = await compose(k);
    expect(works(all)).toHaveLength(1);
    expect(['castle-lot', 'castle-block']).toContain(works(all)[0].complex);
    const plans = LAND.map(([x, y]) => k.chunks.get(`${x},${y}`)!.plan!);
    expect(plans.every((p) => p.land === true)).toBe(true);
    // The region is called after its work; the houses round it are of a quarter of houses.
    const seat = plans.find((p) => p.structures?.some((s) => s.quarter === 'castello'))!;
    expect(seat.place.name).toBe('La Terra di Prova');
    expect(all.filter((c) => c.quarter !== 'castello').every((c) => c.quarter === undefined || !quarterOf(mod, c.quarter)?.role)).toBe(true);
    // The stamp of the environment (its moat, its walls in tiles) is nowhere: what is on the ground is the draft and the lot.
    const without = await boot(world({ environment: 'castle', layout: { ...village('castle'), role: undefined } }));
    await compose(without);
    const codes = (kk: Kernel) => new Set(LAND.flatMap(([x, y]) => [...(kk.chunks.get(`${x},${y}`)!.tiles ?? '')]));
    expect(codes(without).has('z')).toBe(true);
    expect(codes(k).has('z')).toBe(false);
  });

  it('è lo stesso da qualunque luogo si arrivi', { timeout: 120_000 }, async () => {
    const files = world({ environment: 'castle' });
    const one = await compose(await boot(files), LAND);
    const other = await compose(await boot(files), [...LAND].reverse());
    expect(works(other)).toEqual(works(one));
  });

  it('una terra già scritta a metà ha il castello dove nessuno è ancora stato; una scritta col suo castello non ne ha un secondo', { timeout: 120_000 }, async () => {
    const files = world({ environment: 'castle' });
    const session = async (chunks: MemoryChunks, order: Array<[number, number]>) => compose(await boot(files, chunks), order);
    // A world of before: the middle of the land and what is under it written when no complex was built.
    const old = new MemoryChunks();
    const cfg = JSON.parse(files['universe.json']);
    const before = await boot({ ...files, 'universe.json': JSON.stringify({ ...cfg, complexes: false }) }, old);
    const walked: Array<[number, number]> = [[20, 24], [20, 25], [21, 25]];
    for (const [x, y] of walked) await before.planAhead(x, y);
    const there = works(await session(old, LAND));
    expect(there).toHaveLength(1);
    expect(walked.map((p) => p.join())).not.toContain(there[0].at);
    // Another session on the same places: the same castle, however it is come to.
    expect(works(await session(old, [...LAND].reverse()))).toEqual(there);
    // And where a session ended with the castle written alone, the next lays the land round it.
    const half = new MemoryChunks();
    const [first] = works(await compose(await boot(files)));
    await session(half, [first.at.split(',').map(Number) as [number, number]]);
    expect(works(await session(half, [...LAND].reverse()))).toEqual([first]);
  });

  it('una regione che vuole una difesa più di tutto ha il suo castello, anche se il suo ambiente non lo dice (un mondo nato prima)', { timeout: 120_000 }, async () => {
    const plain = { ...village('village'), name: 'Rocca del Vento' };
    const k = await boot(world({ environment: 'rocca-del-vento', layout: plain, structures: { defense: 40, dwelling: 15, none: 20 } }));
    expect(works(await compose(k))).toHaveLength(1);
  });

  it('un abitato con la sua grande opera resta un abitato: attorno il disegno del borgo coi suoi complessi, e nessuno di loro le toglie il posto', { timeout: 240_000 }, async () => {
    // Every place asks a complex, and of a block: whoever comes first, the ground of the castle is the castle's.
    Kernel.COMPLEX_CHANCE = 1;
    Kernel.COMPLEX_BLOCKS = 1;
    const files = world({ environment: 'village', quarter: 'castello', radius: 2 });
    const land = [18, 19, 20, 21, 22].flatMap((x) => [22, 23, 24, 25, 26].map((y): [number, number] => [x, y]));
    const laid = async (order: Array<[number, number]>, of = files) => {
      const k = await boot(of);
      for (const [x, y] of order) await k.planAhead(x, y);
      return land.map(([x, y]) => k.chunks.get(`${x},${y}`)!);
    };
    const seats: string[] = [];
    for (const order of [land, [...land].reverse(), [...land].sort((a, b) => hash32(7, ...a) - hash32(7, ...b))]) {
      const plans = (await laid(order)).map((ch) => ch.plan!);
      const seat = land.filter((_, i) => plans[i].structures?.some((st) => st.quarter === 'castello'));
      expect(seat).toHaveLength(1);
      seats.push(`${seat[0].join()} ${plans[land.indexOf(seat[0])].structures![0].complex}`);
      expect(plans.some((p) => p.structures?.some((st) => st.complex && st.quarter !== 'castello'))).toBe(true);
    }
    expect(new Set(seats).size).toBe(1);
    expect(seats[0]).toMatch(/castle-block$/);
    // Without them everywhere but under the castle the village is the one its environment draws, tile by tile, as where no castle is asked.
    Kernel.COMPLEX_CHANCE = 0;
    const plain = await laid(land, world({ environment: 'village', radius: 2 }));
    const round = (await laid(land)).map((ch, i) => [ch, plain[i]] as const).filter(([ch]) => !ch.plan!.block);
    expect(round).toHaveLength(land.length - 4);
    for (const [ch, was] of round) expect(ch.tiles, ch.key).toBe(was.tiles);
    expect(round.some(([ch]) => ch.lots.length > 0)).toBe(true);
  });

  it('una promessa detta nella sua terra gli sta accanto, non gli toglie il suolo', { timeout: 120_000 }, async () => {
    const files = world({ environment: 'castle', center: [24, 24] });
    const land = LAND.map(([x, y]): [number, number] => [x + 4, y]);
    const [castle] = works(await compose(await boot(files), land, land));
    expect(castle.complex).toBe('castle-block');
    // The nearest free place to the middle is where a promise goes: here it is the castle's.
    const k = await boot(files);
    const [promise] = await k.declarePromises([{ name: 'Mulino del Salice', kind: 'structure', role: 'craft', in: 'La Terra di Prova' }], { task: 'npc.dialogue', chi: COMUNE });
    expect(land.map((p) => p.join())).toContain(promise.at?.join());
    expect(works(await compose(k, land, land))).toEqual([castle]);
    expect(k.chunks.get(promise.at!.join())!.plan!.place.name).toBe('Mulino del Salice');
  });

  it('un borgo con la torre di guardia resta un borgo, una caserma una caserma, un «castello» che non dichiara niente un luogo come gli altri', { timeout: 240_000 }, async () => {
    Kernel.COMPLEX_CHANCE = 1;
    Kernel.COMPLEX_BLOCKS = 0;
    const borough = await boot(world({ environment: 'village', structures: { dwelling: 40, defense: 8, inn: 6, none: 5 } }));
    const houses = await compose(borough);
    expect(houses.length).toBeGreaterThan(0);
    expect(works(houses)).toEqual([]);
    const barracks = await boot(world({ environment: 'barracks' }));
    expect(works(await compose(barracks))).toEqual([]);
    const named = await boot(world({ environment: 'castello-del-drago', layout: { ...village('village'), name: 'Castello del Drago', description: 'un castello con le mura e le torri' } }));
    expect(works(await compose(named))).toEqual([]);
  });

  it('una regione può chiederlo per nome del quartiere; il Cartografo che sceglie il quartiere di una regione di case non se lo vede offrire', { timeout: 120_000 }, async () => {
    const k = await boot(world({ environment: 'village', quarter: 'castello' }));
    expect(works(await compose(k))).toHaveLength(1);
    let offered: Record<string, unknown> | undefined;
    class Asked extends MockAiModels {
      async text(call: Parameters<MockAiModels['text']>[0]): Promise<string> {
        if (call.task === 'region.quarter') offered = call.data as Record<string, unknown>;
        return super.text(call);
      }
    }
    const ai = new Asked();
    ai.corruptRate = 0;
    const h = await Kernel.boot({ files: world({ environment: 'village' }), store: memoryStore(), ai, chunks: new MemoryChunks() });
    expect(await h.enrich({ genre: 'quarter', target: 'terra', key: 'quarter:terra', distance: 0, want: 1, lack: 1 })).toBe(true);
    expect(offered).toBeDefined();
    expect(JSON.stringify(offered)).not.toMatch(/castello|castle-/);
    expect(readAtlas(h.files).regions.find((r) => r.id === 'terra')!.quarter).not.toBe('castello');
  });

  it('senza complessi, o col set di un’ambientazione che non ne ha, il castello resta il disegno del suo ambiente', { timeout: 120_000 }, async () => {
    const files = world({ environment: 'castle' });
    const cfg = JSON.parse(files['universe.json']);
    const k = await boot({ ...files, 'universe.json': JSON.stringify({ ...cfg, complexes: false }) });
    expect(works(await compose(k))).toEqual([]);
    expect(LAND.every(([x, y]) => k.chunks.get(`${x},${y}`)!.plan!.land === undefined)).toBe(true);
  });

  it('fuori dalle regioni sta fra i luoghi del suo ambiente, ed è della sua terra anche l’angolo che da solo sarebbe altro; uno solo anche alla sessione dopo', { timeout: 240_000 }, async () => {
    // A world without regions, whose castle stands on grassland alone: the other places of its wards are fields and ruins.
    const base = world();
    const layouts = JSON.parse(base['modules/world.layouts/manifest.json']);
    layouts.layouts.castle.biome = ['grassland'];
    const files: FileMap = {
      ...base,
      'world/atlas.json': JSON.stringify({ ...JSON.parse(base['world/atlas.json']), regions: [] }, null, 2) + '\n',
      'modules/world.layouts/manifest.json': JSON.stringify(layouts, null, 2) + '\n',
      [`modules/${DISTRIBUTIONS_MODULE}/manifest.json`]: JSON.stringify({ id: DISTRIBUTIONS_MODULE, name: 'Distribuzioni', kind: 'data', distributions: [], commons: { environments: { castle: 50, ruins: 20, fields: 20 }, structures: { none: 60, dwelling: 40 }, things: { nature: 1 } } }, null, 2) + '\n',
    };
    type Asked = { greatLand(x: number, y: number): { places(): Array<[number, number]>; own?(x: number, y: number): boolean } | undefined; greatWorkOf(x: number, y: number): { seat: [number, number]; block?: { x: number; y: number } } | undefined };
    const chunks = new MemoryChunks();
    const k = await boot(files, chunks);
    const asked = k as unknown as Asked;
    // A ward whose castle has its first place, the one that is written with it, on ground another environment would take.
    let ward: ReturnType<Asked['greatLand']>, block: { x: number; y: number } | undefined;
    for (let y = 38; y < 70 && !block; y++)
      for (let x = -14; x < 14 && !block; x++) {
        const land = asked.greatLand(x, y), work = land && asked.greatWorkOf(x, y);
        if (!work) continue;
        // Its seat is of its environment, and with it half the places of its block at least.
        expect(land.own!(...work.seat)).toBe(true);
        const four = work.block ? [0, 1].flatMap((dy) => [0, 1].map((dx): [number, number] => [work.block!.x + dx, work.block!.y + dy])) : [];
        if (work.block) expect(four.filter((p) => land.own!(...p)).length).toBeGreaterThanOrEqual(2);
        if (work.block && !land.own!(...four[0])) [ward, block] = [land, work.block];
      }
    expect(block, 'nessuna contrada col castello a cavallo di due suoli').toBeDefined();
    const places = ward!.places();
    const castles = (kk: Kernel) => places.flatMap(([x, y]) => (kk.chunks.get(`${x},${y}`)?.plan?.structures ?? []).flatMap((st) => (st.quarter === 'castello' ? [`${x},${y} ${st.complex}`] : [])));
    // Half the ward now, the castle with it, the rest at another session: one castle, all of it of its land.
    const four = [0, 1].flatMap((dy) => [0, 1].map((dx): [number, number] => [block!.x + dx, block!.y + dy]));
    for (const [x, y] of [...four.reverse(), ...places.slice(0, places.length >> 1)]) await k.planAhead(x, y);
    expect(castles(k)).toEqual([`${block!.x},${block!.y} castle-block`]);
    for (const p of four) expect(k.chunks.get(p.join())!.plan).toMatchObject({ layout: 'castle', land: true });
    const next = await boot(files, chunks);
    for (const [x, y] of [...places].reverse()) await next.planAhead(x, y);
    expect(castles(next)).toEqual([`${block!.x},${block!.y} castle-block`]);
    // Round it the places of another ground are what they would be.
    expect(places.some(([x, y]) => !ward!.own!(x, y) && next.chunks.get(`${x},${y}`)!.plan!.layout !== 'castle')).toBe(true);
  });

  it('fuori dalle regioni uno per contrada, e tutta la sua terra ha un nome solo', () => {
    const entries = [
      { name: 'Rocca di Prova', kind: 'place' as const, fits: 'castle' },
      { name: 'Castel di Mezzo', kind: 'place' as const, fits: 'castle' },
    ];
    const plan = { place: { name: 'Castello', description: '' }, layout: 'castle', objects: [], ground: [], fresh: [], runes: [], land: true, unnamed: true as const };
    const ward = wardOf(7, 9, 9);
    const land = { key: `land:ward:${ward.i},${ward.j}`, at: [ward.cx, ward.cy] as [number, number] };
    const first = namePlace({ plan, entries, seed: 7, cx: 9, cy: 9, fits: ['castle'], complex: true, land });
    expect(first.taken).toEqual([{ name: first.plan.place.name, at: land.key }]);
    const given = entries.find((e) => e.name === first.plan.place.name)!;
    const second = namePlace({ plan, entries: entries.map((e) => (e === given ? { ...e, at: land.key } : e)), seed: 7, cx: 10, cy: 9, fits: ['castle'], land: { ...land, given } });
    expect(second.plan.place.name).toBe(first.plan.place.name);
    expect(second.taken).toEqual([]);
    expect(second.plan.unnamed).toBeUndefined();
  });
});

describe('un mondo già nato, col set arricchito dal suo Concilio (T837)', () => {
  /** What a universe of before had: the seed's module without what T837 adds, and what its Council wrote in it. */
  const born = (): { files: FileMap; before: any } => {
    const man = JSON.parse(bundledFiles[`${DIR}manifest.json`]);
    const late = (id: string) => id.startsWith('castello') || id.startsWith('castle');
    man.massings = man.massings.filter((m: any) => !late(m.name));
    man.typologies = man.typologies.filter((t: any) => !late(t.id));
    man.quarters = man.quarters.filter((q: any) => !q.role);
    man.bricks.bricks = man.bricks.bricks.filter((b: any) => !/^(chiocciola|portone)/.test(b.name));
    man.under.bricks = man.under.bricks.filter((b: any) => !b.name.startsWith('segreta'));
    const plans = ['mura', 'piano-guardie', 'terra-armeria', 'terra-guardie', 'piano-sala', 'piano-cappella', 'piano-signore', 'terra-sala', 'terra-cappella'];
    man.plans = man.plans.filter((p: any) => !plans.includes(p.name));
    man.units = man.units.filter((u: any) => !(u.tags ?? []).includes('castle'));
    // The Council's: a typology and a quarter of its own, a premise tightened.
    man.typologies.push({ ...man.typologies[0], id: 'casa-del-concilio', name: 'casa scritta dal Concilio', massings: ['lot'] });
    man.quarters.push({ name: 'contrada-nuova', concept: 'la contrada del Concilio', massings: { lot: 1 }, typologies: { 'casa-del-concilio': 1 } });
    const files: FileMap = {};
    for (const [p, c] of Object.entries(bundledFiles)) if (!p.startsWith(DIR) || !/castle|chiocciola|portone|segreta/.test(p)) files[p] = c;
    files[`${DIR}manifest.json`] = JSON.stringify(man, null, 2) + '\n';
    return { files, before: man };
  };

  it('il quartiere nuovo entra coi suoi pezzi al caricamento, ciò che il Concilio ha scritto resta, una volta sola', { timeout: 120_000 }, () => {
    const { files, before } = born();
    expect(complexErrors(before)).toEqual([]);
    const up = prepareUniverse(files, bundledFiles);
    const man = JSON.parse(up.files[`${DIR}manifest.json`]);
    expect(complexErrors(man)).toEqual([]);
    expect(planErrors(man, up.files, DIR)).toEqual([]);
    expect(brickSetErrors(man.bricks)).toEqual([]);
    expect(man.quarters.map((q: any) => q.name)).toEqual(expect.arrayContaining(['borgo', 'contrada', 'contrada-nuova', 'castello']));
    expect(man.typologies.map((t: any) => t.id)).toEqual(expect.arrayContaining(['casa-del-concilio', 'castello-cortina', 'castello-mastio']));
    expect(man.massings.map((m: any) => m.name)).toEqual(expect.arrayContaining(CASTLES as unknown as string[]));
    for (const m of man.massings) expect(up.files[DIR + m.program], m.name).toBeDefined();
    for (const b of [...man.bricks.bricks, ...man.under.bricks]) expect(up.files[DIR + b.program], b.name).toBeDefined();
    // What was there is as it was: the lists begin with it, entry by entry.
    for (const k of ['massings', 'typologies', 'quarters', 'units', 'plans'] as const) expect(man[k].slice(0, before[k].length), k).toEqual(before[k]);
    // Again, nothing more.
    const again = prepareUniverse(up.files, bundledFiles);
    expect(again.files[`${DIR}manifest.json`]).toBe(up.files[`${DIR}manifest.json`]);
  });

  it('i suoi complessi sono gli stessi, voxel per voxel, e il castello si tesse', { timeout: 120_000 }, () => {
    const { files } = born();
    const up = prepareUniverse(files, bundledFiles).files;
    const was = aurora(files), now = aurora(up);
    for (const c of [{ setting: 'aurora', massing: 'lot', seed: 7 }, { setting: 'aurora', massing: 'lot', seed: 12, quarter: 'contrada-nuova' }]) expect(printOf(now, up, c), JSON.stringify(c)).toEqual(printOf(was, files, c));
    const r = buildComplex(now, moduleFiles(up, now.dir), 'castle-lot', 3, { quarter: 'castello', bare: true });
    expect(r.info.seed).toBe(3);
    expect(castleWalk(r)).toEqual([]);
  });

  it('una regione di prima guidata dalla difesa lo prende, senza che nessuno riscriva il suo ambiente', { timeout: 120_000 }, async () => {
    const { files } = born();
    const k = await boot(prepareUniverse(world({ environment: 'castle', structures: { defense: 40, dwelling: 10 }, layout: { ...village('castle'), role: undefined }, files }), bundledFiles).files);
    expect(works(await compose(k))).toHaveLength(1);
    expect(regionAt(readAtlas(k.files), 20, 24)?.id).toBe('terra');
  });
});

describe('le stanze arredate', () => {
  it('sulle panche ci si siede (T832), su un altare e su un portalance no', () => {
    expect(seatsOn(modelOf('panca')).map((s) => s.posture)).toEqual(['sit', 'sit', 'lie']);
    for (const id of ['altare', 'portalance']) expect(seatsOn(modelOf(id)), id).toEqual([]);
  });

  it('un altare solo in una cappella, quante panche servono', () => {
    const catalogue = [{ id: 'altare', name: 'Altare di pietra' }, { id: 'obj-altare-di-legno', name: 'Altare di legno' }, { id: 'panca', name: 'Panca di legno' }];
    const rules = [{ use: 'worship' as const, furniture: ['altare', 'obj-altare-di-legno', 'panca'], count: 3 }, { use: 'kitchen' as const, furniture: ['panca'], count: 2 }];
    expect(onceOnly(rules, catalogue)).toEqual([{ use: 'worship', furniture: ['altare', 'panca'], count: 3, once: ['altare'] }, rules[1]]);
    // The runic altar of a sorcerer is no altar of a chapel, the rack of the cellars no rack of arms.
    const kind = (key: string) => SEED_FURNISHING.kinds.find((k) => k.key === key)!;
    expect(kind('altar').once).toBe(true);
    const uses = ['worship', 'armoury', 'dormitory', 'great-hall'];
    expect(SEED_FURNISHING.rooms.filter((r) => uses.includes(r.use ?? '')).map((r) => r.use)).toEqual(uses);
    // The seed's library has a piece of every kind a castle asks for.
    const seed = Object.entries(JSON.parse(bundledFiles['models/index.json']) as Record<string, { class?: string; name?: string }>).filter(([, e]) => e.class === 'furniture').map(([id, e]) => ({ id, name: e.name ?? id }));
    for (const key of ['altar', 'pew', 'throne', 'weapon-rack', 'bed']) expect(seed.some((p) => isKind(kind(key), p)), key).toBe(true);
    expect(furnishing(SEED_FURNITURE.furniture, SEED_FURNITURE.rooms).kinds.filter((k) => k.once).map((k) => k.key)).toEqual(['altar', 'throne']);
  });
});

describe('le misure di una massa', () => {
  it('le ali di una cinta sono un edificio per chi la misura: la porta e le torri con le mura', () => {
    const run = runMassing(mod, spec('castle-block'), xmlOf('castle-block'), 1, 10_000, quarter);
    expect(apartBuildings(run.buildings)).toHaveLength(run.buildings.length);
    const m = measureMassing(run.massing, run.buildings, 1, run.small);
    expect(m.buildings).toBe(5);
    expect(m.storeys.max).toBe(4);
    expect(m.touching).toBe(1);
  });
});
