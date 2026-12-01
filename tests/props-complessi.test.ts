// The props of the complexes replaced afterwards (T645, the author's 1/12): the wave puts them where the building wants them, the kernel never
// draws the set's voxels of a prop (the «transenne», the low trees, the cubic bushes of neapolis) and in their place sets a model of the
// library chosen by the place and the building's height (the laundry, the wash-house, on a tall building the antenna) or nothing. Offline.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { buildComplex, complexModules, complexSet, moduleFiles, type ComplexModule } from '../src/kernel/complex';
import { dressProps, pickWeighted, propShown, propStandIn, propVariants, variantsOf, wantedProps, type PropPiece } from '../src/kernel/complexprops';
import { BAY, STOREY, type BrickProp, type BrickSet, type Fabric } from '../src/kernel/bricks';
import { Forms, InlineRunner } from '../src/kernel/forms';
import type { FileMap } from '../src/kernel/types';

const files = bundledFiles;
const modules = complexModules(files);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;

/** A piece of the library made by hand: a box of `X × Y × Z` voxels of a colour, with a band of a second one on top. */
function piece(model: string, X: number, Y: number, Z: number, colour = '#7a5a3a', top = '#c04030'): PropPiece {
  const cells = new Uint8Array(X * Y * Z);
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) cells[x + y * X + z * X * Y] = z >= Z - 2 ? 2 : x === 0 || y === 0 || x === X - 1 || y === Y - 1 ? 1 : z === 0 ? 1 : 0;
  return { id: model, model, X, Y, Z, cells, alphabet: ['.', 'a', 'b'], palette: { a: { name: 'legno', color: colour }, b: { name: 'tetto', color: top } } };
}

const PIECES: Partial<Record<BrickProp, PropPiece>> = {
  laundry: piece('prop-neapolis-laundry', 24, 4, 26, '#6b4a2e', '#f4f1e8'),
  washhouse: piece('prop-neapolis-washhouse', 36, 28, 30, '#b8ad98', '#8a5a32'),
  antenna: piece('prop-neapolis-antenna', 6, 6, 28, '#4a4a4a', '#e8e8e8'),
};

/** One bay of a brick of the set, alone (t = 0), with its voxels as the grid (the set's codes): what `dressProps` dresses. */
function oneBay(set: BrickSet, brick: string): { fabric: Fabric; cells: () => Uint8Array; code: (key: string) => number } {
  const at = set.patterns.findIndex((p) => p.brick.name === brick && p.t === 0);
  expect(at, brick).toBeGreaterThanOrEqual(0);
  const codes = new Map<string, number>();
  return {
    fabric: { set, X: 1, Y: 1, Z: 1, at: Int32Array.of(at) },
    cells: () => new Uint8Array(set.patterns[at].voxels.cells),
    code: (key: string) => {
      if (!codes.has(key)) codes.set(key, 200 + codes.size);
      return codes.get(key)!;
    },
  };
}

/** How many voxels of the set's letters are in a grid. */
const lettersIn = (set: BrickSet, cells: Uint8Array, letters: string) => {
  const codes = new Set([...letters].map((l) => set.alphabet.indexOf(l)));
  return cells.reduce((n, c) => n + (codes.has(c) ? 1 : 0), 0);
};

describe('i props dei complessi sostituiti a posteriori (T645)', () => {
  it('le varianti per posto: la transenna sul tetto dà panni, lavatoio, antenna solo su un edificio alto, o niente', () => {
    expect(propVariants('laundry', 'roof').map((v) => v.kind)).toEqual(['laundry', 'washhouse', 'none']);
    expect(propVariants('laundry', 'roof', true).map((v) => v.kind)).toEqual(['laundry', 'washhouse', 'antenna', 'none']);
    // Every kind the library replaces has nothing among its variants; the skylight is the roof's and stays the set's.
    for (const k of ['tree', 'bush', 'lamp', 'bench', 'well', 'antenna', 'tank'] as BrickProp[]) expect(propVariants(k, 'yard').some((v) => v.kind === 'none'), k).toBe(true);
    expect(propVariants('skylight', 'roof')).toEqual([]);
    expect(propShown('skylight')).toBe(false);
    expect(propShown('tree')).toBe(true);
    // The Sculptor is asked for the new variants too.
    expect(variantsOf('laundry', 'roof')).toContain('antenna');
    expect(wantedProps(mod('neapolis').spec.bricks)).toEqual(expect.arrayContaining(['laundry', 'washhouse', 'antenna', 'tree', 'bush']));
    // The draw by weight: the same number, the same pick; every weight reached.
    const opts = [{ k: 'a', weight: 3 }, { k: 'b', weight: 1 }];
    expect(pickWeighted(opts, 0)!.k).toBe('a');
    expect(pickWeighted(opts, 0xffffffff)!.k).toBe('b');
    expect(pickWeighted([], 5)).toBeUndefined();
  });

  it('un posto di transenna sul tetto: fili, lavatoio, antenna solo se alto, o niente; deterministico col seme; il voxel del tassello mai', () => {
    const m = mod('neapolis');
    const set = complexSet(m, moduleFiles(files, m.dir));
    const bay = oneBay(set, 'tetto-laundry');
    const run = (seed: number, tall: boolean, pieces = PIECES) => {
      const cells = bay.cells();
      const r = dressProps(set, bay.fabric, { X: BAY, Y: BAY, cells, code: bay.code }, pieces, seed, STOREY, undefined, () => tall);
      return { r, cells, kind: r.dressed[0]?.kind ?? (r.none.length ? 'none' : 'kept') };
    };
    expect(lettersIn(set, bay.cells(), 'npq')).toBeGreaterThan(0);
    const low = new Set<string>(), high = new Set<string>();
    for (let seed = 1; seed <= 80; seed++) {
      const a = run(seed, false), b = run(seed, true);
      low.add(a.kind);
      high.add(b.kind);
      // The poles and the striped line of the set are never in the grid, whatever stands there.
      expect(lettersIn(set, a.cells, 'npq')).toBe(0);
      expect(lettersIn(set, b.cells, 'npq')).toBe(0);
      // The same seed, the same bay.
      expect(Buffer.from(run(seed, false).cells).equals(Buffer.from(a.cells))).toBe(true);
    }
    expect([...low].sort()).toEqual(['laundry', 'none', 'washhouse']);
    expect([...high].sort()).toEqual(['antenna', 'laundry', 'none', 'washhouse']);
    // Offline, without models: the place is empty, nothing painted, the rest of the bay as it was.
    for (let seed = 1; seed <= 10; seed++) {
      const { r, cells } = run(seed, true, {});
      expect(r.dressed).toEqual([]);
      expect(r.none).toEqual([{ bay: 0, prop: 0 }]);
      const was = bay.cells();
      const props = new Set([...'npq'].map((l) => set.alphabet.indexOf(l)));
      for (let i = 0; i < cells.length; i++) expect(cells[i]).toBe(props.has(was[i]) ? 0 : was[i]);
    }
    // Only the antenna's model in the library: on a low roof the place stays empty, on a tall one the antenna or nothing.
    const only = { antenna: PIECES.antenna };
    const kinds = new Set(Array.from({ length: 40 }, (_, s) => run(s, false, only).kind));
    expect([...kinds]).toEqual(['none']);
    expect(new Set(Array.from({ length: 40 }, (_, s) => run(s, true, only).kind))).toEqual(new Set(['antenna', 'none']));
  });

  it('il lucernario resta del tassello; un albero senza modello non si disegna', () => {
    const m = mod('neapolis');
    const set = complexSet(m, moduleFiles(files, m.dir));
    const sky = oneBay(set, 'tetto-skylight');
    const cells = sky.cells();
    const r = dressProps(set, sky.fabric, { X: BAY, Y: BAY, cells, code: sky.code }, {}, 1);
    expect(r.kept).toBe(1);
    expect(Buffer.from(cells).equals(Buffer.from(sky.cells()))).toBe(true);
    const tree = oneBay(set, 'cortile-tree');
    const t = tree.cells();
    dressProps(set, tree.fabric, { X: BAY, Y: BAY, cells: t, code: tree.code }, {}, 1);
    expect(lettersIn(set, tree.cells(), 'nh')).toBeGreaterThan(0);
    expect(lettersIn(set, t, 'nh')).toBe(0);
  });

  it('un complesso di neapolis senza la libreria: nessun voxel di prop del tassello arriva alla griglia, i posti restano nella distinta', { timeout: 90_000 }, () => {
    const m = mod('neapolis');
    const set = complexSet(m, moduleFiles(files, m.dir));
    const r = buildComplex(m, moduleFiles(files, m.dir), 'block', 3);
    expect(r.info.proof.groundOut).toEqual([]);
    const places = r.info.record.bays.flatMap((b) => b.props ?? []);
    const shown = places.filter((p) => propShown(p.kind as BrickProp));
    expect(shown.length).toBeGreaterThan(3);
    expect(shown.every((p) => p.none && !p.model)).toBe(true);
    expect(r.info.props).toMatchObject({ dressed: 0, none: shown.length });
    // The letters only the props of the set use (the poles and the cloths, the crowns and the trunks, the flowers, the antenna): their colour
    // is in no voxel of the complex.
    const only = new Set<string>();
    for (const b of set.bricks) for (const p of b.props ?? []) if (propShown(p.kind)) for (const l of p.letters) only.add(l);
    for (const b of set.bricks) {
      const mine = new Set((b.props ?? []).filter((p) => propShown(p.kind)).flatMap((p) => [...p.letters]));
      for (const l of [...only]) if (!mine.has(l) && b.voxels.cells.includes(set.alphabet.indexOf(l))) only.delete(l);
    }
    expect([...only].sort()).toEqual(expect.arrayContaining(['A', 'h', 'n', 'p', 'q']));
    // (Not the panels: the facades name a colour of theirs «pannello», and a typology's accent may be the set's.)
    const looks = new Set([...only].filter((l) => set.spec.letters[l].name !== 'pannello').map((l) => `${set.spec.letters[l].name}|#${set.spec.letters[l].color}`));
    const used = new Set(r.grid.cells);
    const seen = Object.entries(r.palette).filter(([ch, e]) => used.has(r.grid.alphabet.indexOf(ch)) && looks.has(`${e.name}|${e.color}`)).map(([, e]) => e.name);
    expect(seen).toEqual([]);
  });

  it('alberi e cespugli senza modello proprio prendono quello della libreria della loro classe, il migliore approvato', () => {
    const lib = { tree: { class: 'tree' }, quercia: { class: 'tree', score: 8 }, palma: { class: 'tree', score: 9 }, betulla: { class: 'tree', score: 5 }, 'corona-albero-luce': { class: 'tree', score: 10 }, 'terreno-x': { class: 'tree', score: 10 }, bush: { class: 'bush' } };
    const all = () => true;
    expect(propStandIn('tree', lib, all)).toBe('palma');
    expect(propStandIn('tree', lib, (id) => id !== 'palma')).toBe('quercia');
    expect(propStandIn('tree', { tree: { class: 'tree' }, betulla: { class: 'tree', score: 5 } }, all)).toBe('tree');
    expect(propStandIn('bush', lib, all)).toBe('bush');
    expect(propStandIn('laundry', lib, all)).toBeUndefined();
    expect(propStandIn('tree', {}, all)).toBeUndefined();
    // In the forms: the universe's own model wins over the stand-in.
    const forms = new Forms(new InlineRunner());
    forms.load(files);
    const id = 'complex-neapolis-lot';
    expect(forms.request(id, 2)!.complex!.props!.tree!.model).toBe('tree');
    const index = JSON.parse(files['models/index.json']);
    const grown: FileMap = { ...files, 'models/prop-neapolis-tree.xml': files['models/quercia.xml'], 'models/index.json': JSON.stringify({ ...index, 'prop-neapolis-tree': { ...index.quercia, score: 7 } }) };
    forms.load(grown);
    expect(forms.request(id, 2)!.complex!.props!.tree!.model).toBe('prop-neapolis-tree');
  });
});
