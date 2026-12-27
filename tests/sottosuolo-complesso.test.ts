// The underground of a complex in the game (T612, U2 of docs/design/sottosuolo-a-blocchi.md § 7; ADR-0314): the program of the underground of
// a massing (`massings[].under`, MarkovJunior on the grid the kernel prepares under the complex, the mouths first), the masks and the wave of
// the set of the underground, the joints with the complex (the core that goes down, the mouth, the cover), the earth by column, the proof of
// the seed on the voxels joined (the world's cellar rule and the body's walk), the form laid lower with its hole on the dug columns, the
// manhole climbed by the rungs of its ladder (T610's ladder on the voxels of a form), the clients. Offline: no model is called.

import { beforeAll, describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { BAY, STOREY, UNDER_ROLES, walkable } from '../src/kernel/bricks';
import { cellMasks } from '../src/kernel/brickfabric';
import { buildComplex, complexErrors, complexModules, complexSet, complexUnderSet, fabricSources, moduleFiles, runMassing, stitch, wantedBay, weave, weaveUnderground, type ComplexModule, type ComplexResult } from '../src/kernel/complex';
import { UNDER_BASE, UNDER_INPUT, buildingColours, coresOf, mouthAllowed, preparedUnder, readUnder } from '../src/kernel/complexunder';
import { holesOf } from '../src/kernel/forms';
import { CLIMB_ACTION, MANHOLE_LEVEL, MANHOLE_WORDS, climbable, manholeWay } from '../src/kernel/climb';
import { LEVEL } from '../src/kernel/relief';
import { Validator } from '../src/kernel/validator';
import { playerFiles } from '../src/session/files';
import { seedFiles } from '../tools/bricks/seme';
import { underBlockXml, underLotXml } from '../tools/bricks/undermassing';
import type { Fabric } from '../src/kernel/bricks';
import type { ComplexMassing } from '../src/kernel/complex';
import type { Kernel } from '../src/kernel/kernel';
import { DX, DY } from '../src/mj/wfc';
import { boot, many, run, standAt } from './cliff';

const files = bundledFiles;
const mod: ComplexModule = complexModules(files).find((m) => m.setting === 'neapolis')!;
const mf = moduleFiles(files, mod.dir);
const manifest = JSON.parse(files[`${mod.dir}manifest.json`]);

/** A complex of neapolis with its underground, built once for the file. */
const built = new Map<string, ComplexResult>();
const complex = (massing: string, seed: number): ComplexResult => {
  const key = `${massing}|${seed}`;
  if (!built.has(key)) built.set(key, buildComplex(mod, mf, massing, seed));
  return built.get(key)!;
};

/** The surface of a seed as `buildComplex` weaves it before its underground: the massing, its buildings and the fabric stitched. */
function surface(massing: string, seed: number): { m: ComplexMassing; f: Fabric } {
  const spec = mod.massings.find((x) => x.name === massing)!;
  const { massing: m, buildings } = runMassing(mod, spec, mf[mod.dir + spec.program], seed);
  const set = complexSet(mod, mf);
  const masks = cellMasks(set, { X: m.X, Y: m.Y, Z: m.Z, letter: m.letter, building: m.building, shops: (b) => buildings[b]?.typology.ground === 'shops' });
  const w = weave(set, masks, m.X, m.Y, m.Z, seed);
  const f: Fabric = { set, X: m.X, Y: m.Y, Z: m.Z, at: w.at! };
  stitch(f, masks, fabricSources(f, m), (p, i) => wantedBay(m)(p, i, m.X, m.Y));
  return { m, f };
}

describe('il formato: il programma del sottosuolo di una massa (T612)', () => {
  it('le masse di neapolis hanno il loro, scritto dai costruttori; la stazione del vuoto no', () => {
    expect(Object.fromEntries(mod.massings.map((m) => [m.name, m.under ?? null]))).toEqual({ lot: 'massings/under-lot.xml', villa: 'massings/under-lot.xml', tower: 'massings/under-lot.xml', block: 'massings/under-block.xml', station: null, galleria: null });
    expect(mod.under?.layer).toBe('under');
    const seed = seedFiles();
    expect(files[`${mod.dir}massings/under-block.xml`]).toBe(seed[`${mod.dir}massings/under-block.xml`]);
    expect(files[`${mod.dir}massings/under-block.xml`]).toContain(underBlockXml());
    expect(files[`${mod.dir}massings/under-lot.xml`]).toContain(underLotXml());
    // aurora and the steampunk have theirs since T614 (U4): on the lot and on the block, never on the station; aurora's castles their dungeon (T837).
    const castles = { 'castle-block': 'massings/under-castle.xml', 'castle-lot': 'massings/under-castle.xml' };
    for (const m of complexModules(files)) if (m.setting !== 'neapolis') expect(Object.fromEntries(m.massings.map((x) => [x.name, x.under ?? null]))).toEqual({ lot: 'massings/under-lot.xml', block: 'massings/under-block.xml', station: null, ...(m.setting === 'aurora' ? castles : {}) });
  });

  it('il validatore: un percorso del modulo, non quello della massa, mai su una stazione, solo accanto al set del sottosuolo', () => {
    const v = new Validator({ check: () => undefined } as never);
    expect(v.parseManifest(`${mod.dir}manifest.json`, files[`${mod.dir}manifest.json`]).errors).toEqual([]);
    const with_ = (patch: Record<string, unknown>, i = 3) => ({ ...manifest, massings: manifest.massings.map((m: Record<string, unknown>, k: number) => (k === i ? { ...m, ...patch } : m)) });
    expect(complexErrors(with_({ under: '../segreti.xml' })).join()).toMatch(/under, il programma del sottosuolo/);
    expect(complexErrors(with_({ under: manifest.massings[3].program })).join()).toMatch(/un programma suo/);
    expect(complexErrors(with_({ under: 'massings/under-lot.xml' }, 4)).join()).toMatch(/stazione del vuoto non ha sottosuolo/);
    const { under: _u, ...alone } = manifest;
    expect(complexErrors(alone).join()).toMatch(/massings\[\]\.under vuole il set del sottosuolo/);
    // A module whose underground does not read keeps its complexes, without the underground.
    const broken = { ...files, [`${mod.dir}manifest.json`]: JSON.stringify({ ...manifest, under: { ...manifest.under, layer: undefined } }) };
    const m = complexModules(broken).find((x) => x.setting === 'neapolis')!;
    expect(m.under).toBeUndefined();
    expect(m.massings.find((x) => x.name === 'block')?.under).toBe('massings/under-block.xml');
  });
});

describe('la griglia che il kernel prepara e il programma (T612)', () => {
  let block: { m: ComplexMassing; f: Fabric };
  beforeAll(() => {
    block = surface('block', 1);
  });

  it('la proiezione del complesso: il vicolo, le strade, gli edifici coi colori, i nuclei che scendono, dove una bocca può aprirsi', () => {
    const { m, f } = block;
    const prep = preparedUnder(m, f);
    const g = prep.grid;
    expect([g.X, g.Y, g.Z]).toEqual([15, 15, 3]);
    const at = (x: number, y: number, z: number) => g.alphabet[g.cells[x + y * g.X + z * g.X * g.Y]];
    const I = UNDER_INPUT;
    for (let y = 0; y < 15; y++)
      for (let x = 0; x < 15; x++) {
        const top = at(x, y, 2);
        const ring = x === 0 || y === 0 || x === 14 || y === 14;
        if (m.building(x, y) >= 0) expect([I.building, I.coreLanding, I.coreFlights]).toContain(top);
        else if (ring) expect([I.lane, I.laneMouth]).toContain(top);
        // A mouth only where nothing of a building looks onto the bay with a passage (ADR-0064).
        expect([I.laneMouth, I.streetMouth, I.yardMouth].includes(top as never)).toBe(mouthAllowed(m, f, x, y));
        // The metro's layer is all earth; the layer right under the street has the sewers' candidates under the streets.
        expect(at(x, y, 0)).toBe('.');
        if (!ring && m.building(x, y) < 0 && m.letter(x, y, 0) === 'S') expect(at(x, y, 1)).toBe(I.sewer);
      }
    // The seams in the middle of the sides where the cross of streets arrives.
    for (const [x, y] of [[7, 0], [7, 14], [0, 7], [14, 7]]) expect(at(x, y, 1)).toBe(I.sewer);
    // Two buildings that touch never have one colour: a cellar grows under its own building.
    const colours = buildingColours(m);
    for (let y = 0; y < 15; y++)
      for (let x = 0; x < 15; x++)
        for (let d = 0; d < 2; d++) {
          const nx = x + DX[d], ny = y + DY[d];
          const a = m.building(x, y), b = m.building(nx, ny);
          if (a >= 0 && b >= 0 && a !== b) expect(colours[x + y * 15]).not.toBe(colours[nx + ny * 15]);
        }
    expect(Math.max(...colours)).toBeLessThan(6);
    // The cores of the ground storey with a storey over them, as the massing says them (q the landing, Q the flights).
    const cores = coresOf(m, f);
    expect(cores.length).toBeGreaterThan(2);
    for (const c of cores) {
      expect(m.letter(...c.landing, 0)).toBe('q');
      expect(m.letter(...c.flights, 0)).toBe('Q');
      expect(at(...c.landing, 2)).toBe(I.coreLanding);
    }
    expect(prep.sewers).toBe(true);
  });

  it('il programma: le bocche prima, poi le reti cresciute dalle loro scale, le cantine sotto il loro edificio; una lettera per vano', () => {
    // The first seed whose surface lets the sewers' service stair open (T721: since the small palazzi join the one beside, the block of seed 1
    // has no two free bays for its mouth; the blocks of seeds 1-6 dig the sewers 5 times out of 6, as before the pass).
    const { m, f, um } = [1, 2, 3]
      .map((s) => {
        const b = s === 1 ? block : surface('block', s);
        const prep = preparedUnder(b.m, b.f);
        return { ...b, prep, um: readUnder(files[`${mod.dir}massings/under-block.xml`], prep, b.m, s) };
      })
      .find((x) => x.um.stairs.some((st) => st.kind === 'service'))!;
    const kinds = um.stairs.map((s) => s.kind);
    expect(kinds.filter((k) => k === 'service')).toHaveLength(1);
    expect(kinds.filter((k) => k === 'metro').length).toBeLessThanOrEqual(1);
    expect(um.nets.sewer).toBe(true);
    for (let z = 0; z < 2; z++) for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) expect(UNDER_ROLES).toHaveProperty(um.letter(x, y, z));
    // A cellar is under its stair's building; the foot of its stair under the core, turned as the core.
    for (let y = 0; y < 15; y++)
      for (let x = 0; x < 15; x++) if (um.letter(x, y, 1) === 'C') expect(um.stairs.some((s) => s.kind === 'cellar' && s.building === m.building(x, y))).toBe(true);
    for (const s of um.stairs.filter((st) => st.kind === 'cellar')) expect(coresOf(m, f).find((c) => c.landing.join() === s.landing.join())?.t).toBe(s.t);
    // The metro's stair: its foot by the platform, its segment over it under two mouths; the line from one end of the block to the other.
    const metro = um.stairs.find((s) => s.kind === 'metro');
    if (metro) {
      expect(metro.layers).toEqual([0, 1]);
      expect(um.letter(metro.landing[0] + DX[metro.door], metro.landing[1] + DY[metro.door], 0)).toBe('P');
      expect(um.exits.filter((e) => e.at[2] === 0)).toHaveLength(2);
    }
    // Every bay a body stands in grows from a stair: the wave of the set and the graph from the tops of the stairs reach them all.
    const woven = weaveUnderground(complexSetUnder(), files[`${mod.dir}massings/under-block.xml`], m, f, 1)!;
    expect(woven.um.dug).toBe(um.dug);
  });

  it('ciò che il programma lascia di sbagliato non entra: una lettera che non è del sottosuolo, un pianerottolo senza rampe', () => {
    const { m, f } = block;
    const prep = preparedUnder(m, f);
    // The kernel's letters a program must leave as the underground's: the candidates of the sewers, the colours of the buildings.
    expect(() => readUnder('<sequence values="Ew"><one in="E" out="E" steps="1"/></sequence>', prep, m, 1)).toThrow(/lascia "w"/);
    const bad = tiny('<one in="E" out="x" steps="1"/>', 'x');
    expect(() => readUnder(bad, prep, m, 1)).toThrow(/lascia "x"/);
    const lonely = tiny('<one in="E" out="s" steps="1"/>', 's');
    expect(() => readUnder(lonely, prep, m, 1)).toThrow(/vuole le sue rampe/);
    // A cellar dug where no stair comes down: the graph says nobody reaches it.
    expect(() => weaveUnderground(complexSetUnder(), HIDDEN, m, f, 1)).toThrow(/nessuna scala porta/);
  });
});

/** A program of the underground of a test: the kernel's letters taken away (the candidates, the colours), then what it says. */
function tiny(rules: string, letters: string): string {
  return `<sequence values="Ew${UNDER_INPUT.colours}${letters}"><prl in="w" out="E"/>${[...UNDER_INPUT.colours].map((c) => `<prl in="${c}" out="E"/>`).join('')}${rules}</sequence>`;
}
/** A cellar dug where no stair comes down. */
const HIDDEN = tiny('<one in="E" out="C" steps="1"/>', 'C');

/** The set of the underground of neapolis, as the complex reads it. */
const complexSetUnder = () => complexUnderSet(mod, mf)!;

describe('il complesso col suo sottosuolo (T612)', () => {
  it('il blocco: le cantine dai nuclei, le fogne con la scala di servizio e i tombini, la metropolitana; il collaudo sui voxel uniti', () => {
    // The first seed that digs the sewers (T721: the block of seed 1 renounces them since its small palazzi joined; 5 seeds of 6 dig them).
    const r = [1, 2, 3].map((s) => complex('block', s)).find((x) => x.info.under?.nets.sewer)!;
    expect(r).toBeDefined();
    const u = r.info.under!;
    expect(u.base).toBe(UNDER_BASE);
    expect(r.grid.Z).toBe(5 * STOREY + UNDER_BASE);
    expect(u.nets).toMatchObject({ sewer: true });
    expect(u.nets.cellars).toBeGreaterThan(0);
    expect(u.stairs.some((s) => s.kind === 'service')).toBe(true);
    // The world's cellar rule holds and the body walks into every bay under the ground, from the street.
    expect(r.info.proof.under).toMatchObject({ cellar: true, missing: [] });
    expect(r.info.proof.under!.both).toBeGreaterThan(20);
    expect(r.info.proof.onlyGraph).toEqual([]);
    expect(r.info.proof.groundOut).toEqual([]);
    expect(r.info.underProblem).toBeUndefined();
    // The manholes: a climb beyond a step and within the climb's reach, from the walkway up to the street.
    expect(u.manholes.length).toBeGreaterThan(0);
    for (const m of u.manholes) {
      expect(m.top - m.foot).toBe(29);
      expect(climbable((m.top - m.foot) / 16 / LEVEL)).toBe(true);
    }
    expect(r.ms.total).toBeLessThan(30_000);
  }, 120_000);

  it('la terra per colonna: il sottosuolo è scritto solo nelle colonne dove qualcosa è scavato, il resto è la terra del luogo', () => {
    const r = complex('block', 1);
    const u = r.info.under!;
    const hole = holesOf(r.grid, r.palette, UNDER_BASE)!;
    let columns = 0;
    for (const v of hole) columns += v;
    // A bay is 32 × 32 columns; the dug columns of bays are those with any letter but the earth in one of the two layers.
    const dug = columns / (BAY * BAY);
    expect(Number.isInteger(dug)).toBe(true);
    const all = 15 * 15;
    expect(dug).toBeGreaterThan(10);
    // The cellars under all their building (T683, `spreadCellars`): more than half the bays of a block may be dug, never all of them.
    expect(dug).toBeLessThan(all * 0.8);
    expect(u.bays.E).toBeGreaterThan(200);
  }, 120_000);

  it('il lotto di un luogo: la fogna sotto il vicolo del primo lato con la sua scala e il tombino; è lo stesso a ogni corsa', () => {
    const seeds = [1, 2, 3, 4];
    const withSewer = seeds.map((s) => complex('lot', s)).filter((r) => r.info.under?.nets.sewer);
    expect(withSewer.length).toBeGreaterThan(0);
    const r = withSewer[0];
    expect(r.info.under!.manholes.length).toBeGreaterThan(0);
    expect(r.info.proof.under).toMatchObject({ cellar: true, missing: [] });
    const again = buildComplex(mod, mf, 'lot', r.info.seed);
    expect(Buffer.from(again.grid.cells).equals(Buffer.from(r.grid.cells))).toBe(true);
  }, 120_000);

  it('senza il sottosuolo (bare, o il programma che non regge) il complesso è quello di prima, e dice perché', () => {
    const bare = buildComplex(mod, mf, 'lot', 2, { bare: true });
    expect(bare.info.under).toBeUndefined();
    expect(bare.grid.Z).toBe(5 * STOREY);
    // A program that digs a cellar nobody reaches: the complex stands on the ground, the problem said.
    const hidden = { ...mf, [`${mod.dir}massings/under-lot.xml`]: HIDDEN };
    const r = buildComplex(mod, hidden, 'lot', 2);
    expect(r.info.under).toBeUndefined();
    expect(r.info.underProblem).toMatch(/nessuna scala porta/);
    expect(r.grid.Z).toBe(5 * STOREY);
    expect(r.info.proof.onlyGraph).toEqual([]);
  }, 120_000);
});

describe('nel mondo: la forma più in basso, il buco sulle colonne scavate, il tombino per la sua scala (T612)', () => {
  let k: Kernel;
  let id: number;
  const at = { x: 30, y: 30 };
  /** The feet of the wanderer: their height, else the floor where they stand. */
  const feet = () => {
    const z = k.wandererPos().z;
    const c = k.wandererCarpet();
    return typeof z === 'number' && Number.isFinite(z) ? z : k.floorAt(c.x, c.y);
  };
  beforeAll(async () => {
    k = await boot(() => 0);
    // The ground of the test clear of what the places put there: the complex alone on it.
    for (const e of k.ecs.query('pos')) {
      const p = k.ecs.get(e, 'pos');
      if (e !== k.wandererEntity && Math.abs(p.x - at.x) < 9 && Math.abs(p.y - at.y) < 9) k.ecs.destroy(e);
    }
    // A lot of neapolis whose seed has the service stair and a manhole (the forms' seeds are the game's).
    let seed = 0;
    for (let s = 1; s <= 8 && !seed; s++) if ((await k.forms.settled('complex-neapolis-lot', s))?.result?.complex?.under?.manholes.length) seed = s;
    expect(seed).toBeGreaterThan(0);
    id = k.ecs.spawn({ pos: { ...at }, body: { r: 1, solid: true }, form: { model: 'complex-neapolis-lot', seed, yaw: 0 }, structure: { concept: 'un isolato di palazzine', class: 'structure', size: 'huge' } });
    run(k, 0.1);
  }, 120_000);

  it('la forma: più in basso dei due strati, il buco sulle sole colonne scavate, la terra del luogo altrove', () => {
    const fc = k.ecs.get(id, 'form');
    const f = k.forms.ready(fc.model, fc.seed)!;
    expect(f.base).toBe(UNDER_BASE);
    expect(f.hole).toBeDefined();
    expect(k.sunk(id)).toBe(UNDER_BASE / 16);
    let n = 0;
    for (const v of f.hole!) n += v;
    // The cellars under all their building (T683): the hole is most of the lot's buildings, never the whole grid.
    expect(n).toBeLessThan(f.hole!.length * 0.8);
    // Where nothing is dug the terrain stays, under a sewer the floor is the walkway.
    const m = f.result!.complex!.under!.manholes[0];
    const face = k.manholesAround(at.x, at.y).find((x) => x.id === id)!;
    expect(face).toBeDefined();
    expect(k.floorAt(face.face.x, face.face.y, face.foot)).toBeCloseTo(face.foot, 1);
    expect(face.top - face.foot).toBeCloseTo((m.top - m.foot) / 16);
    // The feet in the slab of the street over a dug column (from a terrain lower than the edge of the complex): the floor over them, never
    // no floor at all (rule 7; before, -Infinity).
    const inSlab = k.floorAt(face.face.x, face.face.y, face.top - 0.4);
    expect(Number.isFinite(inSlab)).toBe(true);
    expect(inSlab).toBeCloseTo(face.top, 1);
  });

  it('il tombino: «Apri il tombino e scendi» dalla strada, giù per i pioli senza mezzo; sotto, il taglio; «Sali la scala» e di nuovo in strada', async () => {
    const hole = k.manholesAround(at.x, at.y).find((x) => x.id === id)!;
    standAt(k, hole.out.x, hole.out.y);
    run(k, 0.2);
    expect(Math.abs(feet() - hole.top)).toBeLessThan(MANHOLE_LEVEL);
    expect(k.climbReach()).toBe(0);
    const col = Math.floor(hole.face.x), row = Math.floor(hole.face.y);
    const down = k.tileMenu(col, row).options.find((o) => o.id === `t:${CLIMB_ACTION}`);
    expect(down).toMatchObject({ label: MANHOLE_WORDS.down, enabled: true });
    expect(manholeWay(hole, k.wandererCarpet(), feet())).toBe('down');
    await k.performMenu(`t:${CLIMB_ACTION}`, -1, col, row);
    expect(k.climbing()).toBeDefined();
    run(k, 6);
    expect(k.climbing()).toBeUndefined();
    expect(Math.abs(feet() - hole.foot)).toBeLessThan(0.1);
    // Under the ground: the renderer cuts what is over the head.
    const under = k.underground();
    expect(under?.depth).toBeGreaterThan(1);
    const up = k.tileMenu(col, row).options.find((o) => o.id === `t:${CLIMB_ACTION}`);
    expect(up).toMatchObject({ label: MANHOLE_WORDS.up, enabled: true });
    expect(k.climbTo(col, row)).toBe(true);
    run(k, 8);
    expect(k.climbing()).toBeUndefined();
    expect(Math.abs(feet() - hole.top)).toBeLessThan(0.1);
    expect(k.underground()).toBeUndefined();
  }, 60_000);
});

describe('in molti: il server scende per il tombino che lo specchio chiede (T612)', () => {
  it('lo specchio tesse il sottosuolo dai file che riceve; dal suo menu il server porta Anna giù per i pioli, e lì sta', async () => {
    const w = await many(() => 0);
    const at = { x: 30, y: 30 };
    for (const e of w.k.ecs.query('pos')) {
      const p = w.k.ecs.get(e, 'pos');
      if (!w.k.ecs.has(e, 'remote') && !w.k.ecs.has(e, 'player') && Math.abs(p.x - at.x) < 9 && Math.abs(p.y - at.y) < 9) w.k.ecs.destroy(e);
    }
    let seed = 0;
    for (let s = 1; s <= 8 && !seed; s++) if ((await w.k.forms.settled('complex-neapolis-lot', s))?.result?.complex?.under?.manholes.length) seed = s;
    expect(seed).toBeGreaterThan(0);
    w.k.ecs.spawn({ pos: { ...at }, glyph: { ch: '#', color: '#b8b2a6' }, body: { r: 1, solid: true }, form: { model: 'complex-neapolis-lot', seed, yaw: 0 }, structure: { concept: 'un isolato di palazzine', class: 'structure', size: 'huge' } });
    // Anna by it: the server sends the mirror what stands around its wanderer.
    w.frames(2);
    const server = w.k.manholesAround(at.x, at.y)[0];
    expect(server).toBeDefined();
    w.put(server.out.x, server.out.y);
    w.frames(12);
    // The mirror weaves the same complex from what it received (`under`, under/, the massings' programs): the same manholes.
    expect((await w.mirror.forms.settled('complex-neapolis-lot', seed))?.result?.complex?.under?.manholes.length).toBeGreaterThan(0);
    w.frames(12);
    const hole = w.mirror.manholesAround(at.x, at.y)[0];
    expect(hole).toBeDefined();
    expect(Math.hypot(server.face.x - hole.face.x, server.face.y - hole.face.y)).toBeLessThan(1e-6);
    const col = Math.floor(hole.face.x), row = Math.floor(hole.face.y);
    expect(w.mirror.tileMenu(col, row).options.find((o) => o.id === `t:${CLIMB_ACTION}`)).toMatchObject({ label: MANHOLE_WORDS.down, enabled: true });
    const asked = w.mirror.performMenu(`t:${CLIMB_ACTION}`, -1, col, row);
    w.frames(2);
    await asked;
    expect(w.k.carriedBody('anna')).toBe(true);
    w.frames(60 * 6);
    expect(w.k.carriedBody('anna')).toBe(false);
    expect(w.k.as('anna', () => w.k.wandererPos().z)).toBeCloseTo(server.foot, 1);
  }, 240_000);
});

describe('ai client (regola 8f)', () => {
  it('il programma del sottosuolo di ogni massa e il campo arrivano: il client tesse il sottosuolo del complesso che disegna', () => {
    const shown = playerFiles(files);
    for (const p of [`${mod.dir}massings/under-block.xml`, `${mod.dir}massings/under-lot.xml`]) expect(shown[p], p).toBe(files[p]);
    const man = JSON.parse(shown[`${mod.dir}manifest.json`]);
    expect(man.massings.find((m: { name: string }) => m.name === 'block').under).toBe('massings/under-block.xml');
    expect(complexModules(shown).find((m) => m.setting === 'neapolis')?.under).toBeDefined();
  });
});

// The walk is pure: what is walkable in the woven underground is what `walkable` says.
void walkable;
