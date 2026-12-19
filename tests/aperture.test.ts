// The openings from the pool of the library (T725, C3 of the chain of docs/design/catena-delle-scale.md §§ 5.1-5.2; ADR-0392): the class
// `opening` and its tags, the six of the seed for every setting with complexes, the draw by type and typology, the place and the proof in both
// states (shut it closes the opening, open it leaves the passage), the doors of a complex that wear them (the walk as before), the windows by
// the plan, the shortfall «un'apertura senza voci» of the director of the library. Offline.

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { BAY, STOREY } from '../src/kernel/bricks';
import { buildComplex, COMPLEX_VERSION, complexModelId, complexModules, moduleFiles, type ComplexModule, type ComplexResult } from '../src/kernel/complex';
import { complexOpenings, Forms, InlineRunner, type ModelInfo } from '../src/kernel/forms';
import { furniturePiece, type FurniturePiece } from '../src/kernel/furnish';
import { checkProgram, specialtyOf } from '../src/kernel/agents/sculptor';
import { classOf } from '../src/mj/classes';
import { BLIND_USES } from '../src/kernel/complexpasses';
import { libraryDeficits, LIBRARY_GENRES, LIBRARY_TASKS, type LibraryState } from '../src/kernel/library';
import {
  apronOf,
  drawOpening,
  fitOpening,
  gapOf,
  OPENING_FILL,
  openingModelId,
  openingPool,
  openingsLacking,
  readOpening,
  SEED_OPENING_TYPES,
  type OpeningEntry,
  type OpeningGrid,
} from '../src/kernel/openings';
import { openingEntry, openingProgram, SEED } from '../tools/bricks/aperture';

const SETTINGS = ['neapolis', 'aurora', 'steampunk'] as const;
const index = JSON.parse(bundledFiles['models/index.json']) as Record<string, ModelInfo>;
const has = (id: string) => bundledFiles[`models/${id}.xml`] !== undefined;
const modules = complexModules(bundledFiles);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;
const forms = new Forms(new InlineRunner());
forms.load(bundledFiles);
const poolOf = (setting: string, massing = 'lot') => complexOpenings(forms.request(complexModelId(setting, massing), 1, undefined, { bare: true })?.complex?.openings);

describe('la classe delle aperture e i suoi tag', () => {
  it('una classe del Capomastro; i tag si leggono su assi chiusi, il resto non è una voce', () => {
    const cls = classOf('opening')!;
    expect(cls).toBeDefined();
    expect(specialtyOf(cls)).toBe('mason');
    expect(readOpening({ type: 'main', light: 14, how: 'fold', stuff: ['wood', 'gold'], setting: 'aurora' })).toEqual({ type: 'main', light: 14, how: 'fold', stuff: ['wood'], setting: 'aurora' });
    expect(readOpening({ type: 'gate', light: 20, how: 'swing' })).toEqual({ type: 'gate', light: 20, how: 'swing', stuff: [] });
    for (const bad of [undefined, null, [], { type: 'window', light: 14, how: 'swing' }, { type: 'main', light: 13, how: 'swing' }, { type: 'main', light: 14, how: 'spin' }]) expect(readOpening(bad)).toBeUndefined();
    // The setting is a plain name or nothing.
    expect(readOpening({ type: 'main', light: 14, how: 'fold', setting: '../x' })).toEqual({ type: 'main', light: 14, how: 'fold', stuff: [] });
  });
});

describe('le sei aperture del seme per ambientazione', () => {
  it('il seme è quello del costruttore (tools/bricks/aperture.ts)', () => {
    for (const o of SEED) {
      const id = openingModelId(o.setting, o.type);
      expect(bundledFiles[`models/${id}.xml`], id).toBe(openingProgram(o));
      expect(index[id], id).toEqual(openingEntry(o));
    }
  });

  it('ogni ambientazione coi complessi ha una voce per ognuno dei sei tipi, e nient’altro le manca', () => {
    for (const setting of SETTINGS) {
      const pool = openingPool(index, has, setting);
      expect(pool.map((e) => e.tags.type).sort(), setting).toEqual([...SEED_OPENING_TYPES].sort());
      expect(pool.every((e) => e.tags.setting === setting && e.tags.light === 14), setting).toBe(true);
      expect(openingsLacking(pool), setting).toEqual([]);
      // The garage of the medieval town is a carriage house's two leaves; the others' a shutter that rolls up.
      expect(pool.find((e) => e.tags.type === 'garage')!.tags.how, setting).toBe(setting === 'aurora' ? 'fold' : 'roll');
    }
    // A voice of another setting is not in the pool; one without tags is no voice.
    expect(openingPool({ ...index, 'opening-x': { class: 'opening' } }, () => true, 'neapolis').some((e) => e.model === 'opening-x')).toBe(false);
  });

  it('passano i controlli dello Scultore e il seme cambia un dettaglio', () => {
    const cls = classOf('opening')!;
    for (const o of SEED) {
      const id = openingModelId(o.setting, o.type);
      expect(checkProgram(bundledFiles[`models/${id}.xml`], cls, undefined, {}).error, id).toBeUndefined();
      const a = furniturePiece(id, forms.request(id, 1, undefined, { bare: true })!, 20)!;
      const b = furniturePiece(id, forms.request(id, 2, undefined, { bare: true })!, 20)!;
      expect([a.X, a.Y, a.Z], id).toEqual([20, 2, 40]);
      expect(a.cells.some((v, i) => v !== b.cells[i]), id).toBe(true);
    }
    // A leaf with holes does not pass: a body would go through it shut.
    const holed = bundledFiles['models/opening-neapolis-inner.xml'].replace('</sequence>', '  <box at="9.5 1.5 5" size="12 2 30" color="B"/>\n</sequence>');
    expect(checkProgram(holed, cls, undefined, {}).error).toMatch(/copre/);
  });
});

describe('il sorteggio', () => {
  const entry = (model: string, type: 'main' | 'front', stuff: Array<'wood' | 'steel'>, light = 14): OpeningEntry => ({ model, tags: { type, light, how: 'swing', stuff }, weight: 1 });
  it('per tipo e per luce; i muri della tipologia pesano ciò di cui è fatta', () => {
    const pool = [entry('a', 'front', ['wood']), entry('b', 'front', ['steel']), entry('c', 'main', ['wood']), entry('d', 'front', ['wood'], 20)];
    expect(drawOpening(pool, 'gate' as never, 14, undefined, 1, 0)).toBeUndefined();
    const picks = (texture: string) => Array.from({ length: 400 }, (_v, b) => drawOpening(pool, 'front', 14, { texture } as never, 7, b)!.model);
    for (const m of picks('concrete')) expect(['a', 'b']).toContain(m);
    const share = (list: string[], m: string) => list.filter((x) => x === m).length / list.length;
    expect(share(picks('concrete'), 'b')).toBeGreaterThan(0.6);
    expect(share(picks('brick'), 'a')).toBeGreaterThan(0.6);
    // A light no voice has: the type's voices of any light.
    expect(['a', 'b', 'd']).toContain(drawOpening(pool, 'front', 12, undefined, 1, 0)!.model);
    expect(drawOpening(pool, 'front', 20, undefined, 1, 0)!.model).toBe('d');
  });

  it('una voce nuova prende solo le porte che vince: le altre restano', () => {
    const pool = [entry('a', 'front', ['wood']), entry('b', 'front', ['wood'])];
    const before = Array.from({ length: 300 }, (_v, b) => drawOpening(pool, 'front', 14, undefined, 3, b)!.model);
    const after = Array.from({ length: 300 }, (_v, b) => drawOpening([...pool, entry('c', 'front', ['wood'])], 'front', 14, undefined, 3, b)!.model);
    after.forEach((m, i) => expect(m === before[i] || m === 'c').toBe(true));
    expect(after.filter((m) => m === 'c').length).toBeGreaterThan(50);
  });
});

/** One bay of a room 32 × 32 × 32 inside a grid of 3 × 3 bays: its floor, its four walls, a door on its side -y; what stands is solid (1). */
function room(): { g: OpeningGrid; bx: number; by: number } {
  const X = BAY * 3, Y = BAY * 3, Z = STOREY;
  const cells = new Uint8Array(X * Y * Z);
  const set = (x: number, y: number, z: number) => (cells[x + y * X + z * X * Y] = 1);
  const ox = BAY, oy = BAY;
  for (let y = 0; y < BAY; y++) for (let x = 0; x < BAY; x++) for (let z = 0; z < 2; z++) set(ox + x, oy + y, z);
  for (let z = 2; z < Z; z++)
    for (let u = 0; u < BAY; u++)
      for (let v = 0; v < 2; v++) {
        set(ox + u, oy + v, z);
        set(ox + u, oy + BAY - 1 - v, z);
        set(ox + v, oy + u, z);
        set(ox + BAY - 1 - v, oy + u, z);
      }
  // The door: columns 9…22, from the floor 27 high, through the wall of -y.
  for (let z = 2; z < 29; z++) for (let u = 9; u <= 22; u++) for (let v = 0; v < 2; v++) cells[ox + u + (oy + v) * X + z * X * Y] = 0;
  return { g: { X, Y, Z, cells }, bx: 1, by: 1 };
}

const piece = (fill: (x: number, z: number) => boolean): FurniturePiece => {
  const X = 20, Y = 2, Z = 40;
  const cells = new Uint8Array(X * Y * Z);
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) cells[x + y * X + z * X * Y] = fill(x, z) ? 1 : 0;
  return { id: 'prova', X, Y, Z, cells, alphabet: ['.', 'L'], palette: { L: { color: '#7a5232', name: 'anta' } } };
};

describe('il posto e la prova nei due stati', () => {
  it('il vano si misura sui voxel: le colonne, il pavimento, l’architrave', () => {
    const { g, bx, by } = room();
    expect(gapOf(g, bx, by, 0, 3, 0)).toMatchObject({ u0: 9, u1: 22, z0: 2, z1: 28, outer: 0 });
    // A side with no opening has none.
    expect(gapOf(g, bx, by, 0, 1, 0)).toBeUndefined();
  });

  it('chiusa riempie il vano, aperta sta nell’aria della stanza accanto allo stipite e lascia il vano libero', () => {
    const { g, bx, by } = room();
    const gap = gapOf(g, bx, by, 0, 3, 0)!;
    const fit = fitOpening(g, gap, piece(() => true), 'swing', new Set(), 'lo')!;
    expect(fit.fill).toBe(1);
    expect(fit.hinge).toBe('lo');
    expect(fit.shut.at.length).toBe(14 * 27 * 2);
    // Shut: every voxel in the opening; open: none of them, all in the air of the room.
    const shut = new Set(fit.shut.at);
    for (const i of fit.open.at) {
      expect(shut.has(i)).toBe(false);
      expect(g.cells[i]).toBe(0);
    }
    for (const i of fit.shut.at) expect(g.cells[i]).toBe(0);
    expect(fit.open.at.length).toBe(14 * 27);
    // A shutter rolls up: open it is nothing in the room.
    expect(fitOpening(g, gap, piece(() => true), 'roll', new Set())!.open.at.length).toBe(0);
    // Two leaves turn on their two jambs.
    expect(fitOpening(g, gap, piece(() => true), 'fold', new Set())!.open.at.length).toBe(14 * 27);
  });

  it('un’anta che non regge nei due stati non si posa', () => {
    const { g, bx, by } = room();
    const gap = gapOf(g, bx, by, 0, 3, 0)!;
    // Shut, a leaf with a hole a body passes: no.
    expect(fitOpening(g, gap, piece((x, z) => !(x > 4 && x < 15 && z > 4 && z < 34)), 'swing', new Set())).toBeUndefined();
    expect(OPENING_FILL).toBeGreaterThanOrEqual(0.9);
    // Open, where the room has no air before the opening (a cupboard across it): no.
    const full = { ...g, cells: new Uint8Array(g.cells) };
    for (let z = 2; z < 30; z++) for (let y = BAY + 4; y < BAY + 20; y++) for (let x = BAY + 2; x < BAY + 30; x++) full.cells[x + y * g.X + z * g.X * g.Y] = 1;
    expect(fitOpening(full, gap, piece(() => true), 'swing', new Set())).toBeUndefined();
    // Open, on the apron of another door of the bay (one on the side -x, its end toward this one): the other jamb; with one on +x too, none.
    const apron = new Set(apronOf({ side: 2, u0: 2, u1: 15 }));
    expect(fitOpening(g, gap, piece(() => true), 'swing', apron, 'lo')?.hinge).toBe('hi');
    const both = new Set([...apron, ...apronOf({ side: 0, u0: 2, u1: 15 })]);
    expect(fitOpening(g, gap, piece(() => true), 'swing', both, 'lo')).toBeUndefined();
  });
});

/** The proof's numbers the seed is chosen by, and the seed taken. */
const proofOf = (r: ComplexResult) => ({ seed: r.info.seed, onlyGraph: r.info.proof.onlyGraph, groundOut: r.info.proof.groundOut, storeysOut: r.info.proof.storeysOut, openOut: r.info.proof.openOut });

describe('le porte di un complesso dal pool', () => {
  const CASES: Array<[string, string, number]> = [
    ['neapolis', 'lot', 1],
    ['neapolis', 'lot', 2],
    ['aurora', 'lot', 1],
    ['steampunk', 'lot', 1],
  ];
  for (const [setting, massing, seed] of CASES)
    it(`${setting}/${massing} al seme ${seed}: ogni porta ha il suo tipo e quasi tutte il modello del seme; il cammino passa come prima`, () => {
      const pool = poolOf(setting, massing);
      expect(pool.map((p) => p.model).sort()).toEqual(SEED_OPENING_TYPES.map((t) => openingModelId(setting, t)).sort());
      const m = mod(setting), mf = moduleFiles(bundledFiles, m.dir);
      const r = buildComplex(m, mf, massing, seed, { openings: pool, under: false });
      const bare = buildComplex(m, mf, massing, seed, { under: false });
      expect(proofOf(r)).toEqual(proofOf(bare));
      const doors = r.info.plan!.doors;
      expect(doors.length).toBeGreaterThan(5);
      let placed = 0;
      for (const d of doors) {
        expect(d.type).toBeTruthy();
        const o = d.opening!;
        expect(o, `${d.type} ${d.at}`).toBeDefined();
        if (o.model) {
          placed++;
          // The model of its type from the seed's pool, and how it opens is its voice's.
          const voice = pool.find((p) => p.model === o.model)!;
          expect(voice.tags.type).toBe(d.type === 'stair' ? 'inner' : d.type);
          expect(o.how).toBe(voice.tags.how);
        } else expect(['stair', 'fit', 'gap', 'pool', 'away']).toContain(o.bare);
        // Only the stair's own door is bare for being the stair's.
        if (o.bare === 'stair') expect(d.type).toBe('stair');
      }
      expect(placed / doors.length).toBeGreaterThan(0.8);
      expect(r.info.openings!.placed).toBe(placed);
      // The doors of a building of the same type wear one voice.
      const byBuilding = new Map<string, Set<string>>();
      for (const d of doors) if (d.opening?.model) byBuilding.set(`${d.building}|${d.type}`, new Set([...(byBuilding.get(`${d.building}|${d.type}`) ?? []), d.opening.model]));
      for (const [k, s] of byBuilding) expect(s.size, k).toBe(1);
    });

  it('senza il pool le porte restano vani nudi, come prima; le forme dei complessi portano il pool', () => {
    const m = mod('neapolis'), mf = moduleFiles(bundledFiles, m.dir);
    const r = buildComplex(m, mf, 'lot', 1, { under: false });
    expect(r.info.openings).toBeUndefined();
    expect(r.info.plan!.doors.every((d) => !d.opening)).toBe(true);
    const q = forms.request(complexModelId('neapolis', 'lot'), 1)!;
    expect(q.complex!.openings!.map((o) => o.model).sort()).toEqual(SEED_OPENING_TYPES.map((t) => openingModelId('neapolis', t)).sort());
    expect(COMPLEX_VERSION).toBeGreaterThanOrEqual(15);
  });
});

describe('le finestre dalla planimetria', () => {
  it('nessuna finestra su un box o un ripostiglio', () => {
    let blind = 0;
    for (const [setting, massing, seed] of [['neapolis', 'lot', 1], ['neapolis', 'villa', 1], ['aurora', 'lot', 2], ['neapolis', 'station', 1]] as const) {
      const m = mod(setting), mf = moduleFiles(bundledFiles, m.dir);
      const r = buildComplex(m, mf, massing, seed, { under: false });
      const plan = r.info.plan!;
      const glass = new Set(Object.entries(r.palette).filter(([, e]) => /vetr|glass/i.test(e.name ?? '')).map(([ch]) => r.grid.alphabet.indexOf(ch)));
      const g = r.grid, s = r.info.storey;
      for (const room of plan.rooms) {
        if (!BLIND_USES.has(room.use)) continue;
        for (const [bx, by, bz] of room.bays) {
          // The bay's outer two layers on every side: no glass.
          for (let z = bz * s; z < (bz + 1) * s; z++)
            for (let u = 0; u < BAY; u++)
              for (let v = 0; v < 2; v++)
                for (const [x, y] of [[bx * BAY + u, by * BAY + v], [bx * BAY + u, by * BAY + BAY - 1 - v], [bx * BAY + v, by * BAY + u], [bx * BAY + BAY - 1 - v, by * BAY + u]]) {
                  const c = g.cells[x + y * g.X + z * g.X * g.Y];
                  expect(glass.has(c), `${setting} ${seed}: vetro su ${room.use} ${bx},${by},${bz}`).toBe(false);
                }
          blind++;
        }
      }
    }
    expect(blind).toBeGreaterThan(0);
  });
});

describe('la mancanza «un’apertura senza voci»', () => {
  it('un tipo del seme senza voci è un genere del direttore della libreria, scritto dallo Scultore', () => {
    expect(LIBRARY_GENRES).toContain('openings');
    expect(LIBRARY_TASKS.openings).toBe('model.sculpt');
    const pool = openingPool(index, has, 'neapolis').filter((e) => e.tags.type !== 'garage' && e.tags.type !== 'shop');
    expect(openingsLacking(pool)).toEqual(['shop', 'garage']);
    const state = { wanderers: [], lands: [], regions: 0, rolesUsed: [], roleInteriors: [], furniture: false, structures: {}, kinds: 0, kindsWanted: 0, items: 0, itemsWanted: 0, session: false, promises: [], openingsLacking: ['neapolis:shop', 'neapolis:garage'] } as unknown as LibraryState;
    expect(libraryDeficits(state).filter((d) => d.genre === 'openings').map((d) => d.key)).toEqual(['openings:neapolis:shop', 'openings:neapolis:garage']);
  });
});

it('il costruttore del seme sta nel suo file', () => {
  expect(fs.existsSync(path.join(__dirname, '..', 'tools', 'bricks', 'aperture.ts'))).toBe(true);
});
