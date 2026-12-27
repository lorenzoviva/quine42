// The outdoor things in the complexes (T595, T645, T834; ADR-0302, ADR-0327, ADR-0450): the set of a complex only says the places, its voxels of a
// prop are never drawn; what stands in a place is drawn from the list of the universe, at its measure (one of three tiles in two bays in a row),
// never made smaller, with its light and its glass, off the doors and leaving the ways; nothing where nothing fits, or no model is. Offline.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { buildComplex, complexModelId, complexModules, complexSet, complexThings, moduleFiles, openRing, ringBays, type ComplexModule } from '../src/kernel/complex';
import { dressProps, pickWeighted, placesOf, PROP_BAND, propShown, propStandIn, type PropLook, type PropPiece, type PropsAt, type PropVoice } from '../src/kernel/complexprops';
import { BAY, fabricVoxels, STOREY, type BrickProp, type BrickSet, type Fabric } from '../src/kernel/bricks';
import { formKey, Forms, InlineRunner, propPieceOf } from '../src/kernel/forms';
import type { FileMap } from '../src/kernel/types';
import { propModelId, propsFor, propsOf, SEED_PROPS, type PropPlace } from '../src/kernel/worldprops';
import type { PaletteEntry } from '../src/mj/engine';

const files = bundledFiles;
const modules = complexModules(files);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;

/** A piece of the library made by hand: a box of `X × Y × Z` voxels of a colour, open where \`leg\` says so many voxels from the floor. */
function piece(model: string, X: number, Y: number, Z: number, o: { color?: string; look?: Partial<PaletteEntry>; leg?: number } = {}): PropPiece {
  const cells = new Uint8Array(X * Y * Z);
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) cells[x + y * X + z * X * Y] = z >= Z - 2 ? 2 : z >= (o.leg ?? 0) || ((x < 2 || x >= X - 2) && (y < 2 || y >= Y - 2)) ? 1 : 0;
  return { id: model, model, X, Y, Z, cells, alphabet: ['.', 'a', 'b'], palette: { a: { name: 'corpo', color: o.color ?? '#7a5a3a' }, b: { name: 'cima', color: '#c04030', ...o.look } } };
}
const ALL: PropPlace[] = ['roof', 'yard', 'garden', 'lane', 'street'];
const voice = (key: string, p: PropPiece, o: Partial<PropVoice> = {}): PropVoice => ({ key, places: ALL, weight: 1, piece: p, ...o });

/** A fabric of the bricks named, row by row, each as written; its voxels as the grid (the set's codes), four storeys of air over it. */
function woven(set: BrickSet, rows: string[][], storeys = 4): { fabric: Fabric; grid: () => { X: number; Y: number; Z: number; cells: Uint8Array } } {
  const at = Int32Array.from(rows.flat().map((n) => set.patterns.findIndex((p) => p.brick.name === n && p.t === 0)));
  expect(at.every((i) => i >= 0), rows.flat().join()).toBe(true);
  const fabric: Fabric = { set, X: rows[0].length, Y: rows.length, Z: 1, at };
  const v = fabricVoxels(fabric);
  return {
    fabric,
    grid: () => {
      const cells = new Uint8Array(v.X * v.Y * STOREY * storeys);
      cells.set(v.cells);
      return { X: v.X, Y: v.Y, Z: STOREY * storeys, cells };
    },
  };
}

/** Dresses a fabric: the run, the grid, the look of every code the things took. */
function dress(set: BrickSet, w: ReturnType<typeof woven>, voices: PropVoice[], seed: number, o: PropsAt = {}) {
  const g = w.grid();
  const looks = new Map<number, PropLook>();
  const run = dressProps(set, w.fabric, { ...g, code: (l) => (looks.set(150 + looks.size, l), 149 + looks.size) }, voices, seed, o);
  return { run, g, looks };
}

/** Whether a body `w` voxels wide goes in a grid from a column to another over the floor at `z0`: the middles, on the columns free at a man's height. */
function goes(g: { X: number; Y: number; cells: Uint8Array }, w: number, from: [number, number], to: [number, number]): boolean {
  const free = (x: number, y: number) => {
    for (let j = y; j < y + w; j++) for (let i = x; i < x + w; i++) for (let z = 5; z < 28; z++) if (i < 0 || j < 0 || i >= g.X || j >= g.Y || g.cells[i + j * g.X + z * g.X * g.Y]) return false;
    return true;
  };
  const key = (x: number, y: number) => x + y * g.X;
  const [fx, fy] = [from[0] - (w >> 1), from[1] - (w >> 1)];
  if (!free(fx, fy)) return false;
  const seen = new Set([key(fx, fy)]);
  const queue: Array<[number, number]> = [[fx, fy]];
  for (const [x, y] of queue) {
    if (Math.abs(x + (w >> 1) - to[0]) <= 2 && Math.abs(y + (w >> 1) - to[1]) <= 2) return true;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as Array<[number, number]>) if (!seen.has(key(nx, ny)) && free(nx, ny)) seen.add(key(nx, ny)), queue.push([nx, ny]);
  }
  return false;
}

describe('i posti di un complesso e ciò che ci sta (T645, T834)', () => {
  const m = mod('neapolis');
  const set = complexSet(m, moduleFiles(files, m.dir));

  it('il tassello dice solo il posto: i posti di ogni set, il lucernario resta del suo tetto', () => {
    expect(placesOf(mod('neapolis').spec.bricks)).toEqual(['garden', 'roof', 'street', 'yard']);
    expect(placesOf(mod('aurora').spec.bricks)).toEqual(['garden', 'lane', 'yard']);
    expect(propShown('skylight')).toBe(false);
    for (const k of ['tree', 'laundry', 'well', 'barrier', 'antenna'] as BrickProp[]) expect(propShown(k), k).toBe(true);
    const w = woven(set, [['tetto-skylight']]);
    const { run, g } = dress(set, w, [voice('cosa', piece('m', 8, 8, 8))], 1);
    expect(run).toMatchObject({ dressed: [], none: [], kept: 1 });
    expect(Buffer.from(g.cells).equals(Buffer.from(w.grid().cells))).toBe(true);
    // The draw by weight: the same number, the same pick; every weight reached.
    const opts = [{ k: 'a', weight: 3 }, { k: 'b', weight: 1 }];
    expect(pickWeighted(opts, 0)!.k).toBe('a');
    expect(pickWeighted(opts, 0xffffffff)!.k).toBe('b');
    expect(pickWeighted([], 5)).toBeUndefined();
  });

  it('un posto dà una cosa del suo elenco o niente, mai ciò che l’elenco non dice lì; col seme sempre la stessa; i voxel del tassello mai', () => {
    // The place of a well in a yard: the list has a bin for the yards and an aerial for the roofs, and no well.
    const w = woven(set, [['cortile', 'cortile', 'cortile'], ['cortile', 'cortile-well', 'cortile'], ['cortile', 'cortile', 'cortile']]);
    const letters = new Set([...'Sw'].map((l) => set.alphabet.indexOf(l)));
    const count = (cells: Uint8Array) => cells.reduce((n, c) => n + (letters.has(c) ? 1 : 0), 0);
    expect(count(w.grid().cells)).toBeGreaterThan(0);
    const list = [voice('bin', piece('bin', 8, 8, 14), { places: ['yard'] }), voice('aerial', piece('aerial', 6, 6, 24), { places: ['roof'] })];
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const { run, g } = dress(set, w, list, seed);
      kinds.add(run.dressed[0]?.kind ?? 'niente');
      expect(count(g.cells)).toBe(0);
      expect(Buffer.from(dress(set, w, list, seed).g.cells).equals(Buffer.from(g.cells))).toBe(true);
    }
    expect([...kinds].sort()).toEqual(['bin', 'niente']);
    // Without a model of its places: the place is empty, the rest of the bays as it was.
    const { run, g } = dress(set, w, [list[1]], 3);
    expect(run).toMatchObject({ dressed: [], none: [{ bay: 4, prop: 0 }] });
    const was = w.grid().cells;
    for (let i = 0; i < was.length; i++) expect(g.cells[i]).toBe(letters.has(was[i]) ? 0 : was[i]);
  });

  it('ciò che è solo di un edificio alto sta solo lì; sotto un tetto a falde e sulla bocca di una scala non sta niente', () => {
    const w = woven(set, [['tetto', 'tetto', 'tetto'], ['tetto', 'tetto-tank', 'tetto'], ['tetto', 'tetto', 'tetto']]);
    const list = [voice('mast', piece('mast', 6, 6, 24), { tall: true })];
    const some = (o: PropsAt) => Array.from({ length: 20 }, (_, s) => dress(set, w, list, s, o).run.dressed.length).reduce((a, b) => a + b, 0);
    expect(some({})).toBe(0);
    expect(some({ tall: () => true })).toBeGreaterThan(10);
    expect(some({ tall: () => true, shut: (i) => i === 4 })).toBe(0);
    expect(some({ tall: () => true, only: (i) => i !== 4 })).toBe(0);
  });

  it('una panca da tre posti in un cortile sta in due vani in fila, lunga com’è, e il cortile si attraversa', () => {
    const w = woven(set, [['cortile', 'cortile', 'cortile'], ['cortile', 'cortile-tree', 'cortile'], ['cortile', 'cortile', 'cortile']]);
    const bench = piece('bench', 46, 9, 13);
    let seen = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const { run, g } = dress(set, w, [voice('bench', bench, { back: true })], seed);
      const d = run.dressed[0];
      if (!d) continue;
      seen++;
      const [x0, y0, z0, x1, y1, z1] = d.box;
      // As large as it is, whichever way it is turned; its cells are its own, one each.
      expect([x1 - x0 + 1, y1 - y0 + 1].sort((a, b) => b - a)).toEqual([46, 9]);
      expect([z0, z1]).toEqual([1, 13]);
      expect(d.cells).toHaveLength(bench.cells.filter(Boolean).length);
      expect(d.beside).toBeDefined();
      expect(Math.floor(x0 / BAY) !== Math.floor(x1 / BAY) || Math.floor(y0 / BAY) !== Math.floor(y1 / BAY)).toBe(true);
      // Out of the band of the sides of its two bays, where they do not meet.
      const across = x1 - x0 > y1 - y0;
      expect((across ? y0 : x0) % BAY).toBeGreaterThanOrEqual(PROP_BAND);
      expect((across ? y1 : x1) % BAY).toBeLessThanOrEqual(BAY - 1 - PROP_BAND);
      // A person of the world goes from a corner of the yard to the others.
      for (const to of [[88, 8], [8, 88], [88, 88]] as Array<[number, number]>) expect(goes(g, 12, [8, 8], to), `${seed} ${to}`).toBe(true);
    }
    expect(seen).toBeGreaterThan(5);
  });

  it('niente si rimpicciolisce: dove una cosa non sta se ne sceglie un’altra, e una via resta larga quanto una persona', () => {
    // A lane a bay wide between two walls: a fountain as deep as the lane does not stand there, the post does, and one still goes by.
    const a = mod('aurora');
    const own = complexSet(a, moduleFiles(files, a.dir));
    const lane = Array.from({ length: 5 }, (_, i) => (i === 2 ? 'strada-cart' : 'strada'));
    const w = woven(own, [lane]);
    const fountain = piece('fountain', 26, 22, 16), post = piece('post', 6, 6, 30);
    const keys = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
      const { run, g } = dress(own, w, [voice('fountain', fountain, { weight: 5 }), voice('post', post)], seed);
      for (const d of run.dressed) keys.add(d.kind);
      expect(goes(g, 12, [8, 16], [150, 16])).toBe(true);
    }
    expect([...keys]).toEqual(['post']);
    // Where there is room round it, the fountain as it is.
    const square = woven(own, Array.from({ length: 5 }, (_, y) => Array.from({ length: 5 }, (_v, x) => (x === 2 && y === 2 ? 'strada-cart' : 'strada'))));
    const boxes = Array.from({ length: 20 }, (_, s) => dress(own, square, [voice('fountain', piece('fountain', 14, 22, 16))], s).run.dressed[0]?.box).filter(Boolean);
    expect(boxes.length).toBeGreaterThan(10);
    for (const b of boxes) expect([b[3] - b[0] + 1, b[4] - b[1] + 1].sort((x, y) => x - y)).toEqual([14, 22]);
  });

  it('una cosa più alta di un piano sta sotto il cielo; con qualcosa sopra non ci sta', () => {
    const w = woven(set, [['strada', 'strada', 'strada'], ['strada', 'strada-lamp', 'strada'], ['strada', 'strada', 'strada']]);
    const lamp = [voice('lamp', piece('lamp', 6, 6, 46))];
    const open = Array.from({ length: 10 }, (_, s) => dress(set, w, lamp, s).run.dressed[0]).filter(Boolean);
    expect(open.length).toBeGreaterThan(5);
    expect(open.every((d) => d.box[5] === 46)).toBe(true);
    // A bridge over the whole street: nothing taller than a storey.
    const g = w.grid();
    g.cells.fill(1, 40 * g.X * g.Y, 41 * g.X * g.Y);
    expect(Array.from({ length: 10 }, (_, s) => dressProps(set, w.fabric, { ...g, cells: new Uint8Array(g.cells), code: () => 200 }, lamp, s).dressed.length)).toEqual(Array(10).fill(0));
  });

  it('la fiamma dietro il vetro resta fiamma e il vetro resta vetro; oltre i colori che le cose possono avere, il più vicino dello stesso genere', () => {
    const w = woven(set, [['strada', 'strada', 'strada'], ['strada', 'strada-lamp', 'strada'], ['strada', 'strada', 'strada']]);
    const lamp = piece('lamp', 6, 6, 40);
    lamp.alphabet.push('g', 'f');
    Object.assign(lamp.palette, { g: { name: 'vetro', color: '#d8eef2', alpha: 0.35 }, f: { name: 'fiamma', color: '#ffcc55', glow: true } });
    for (let i = 0; i < lamp.cells.length; i++) {
      const z = Math.floor(i / 36);
      if (z >= 30 && z < 38) lamp.cells[i] = [14, 15, 20, 21].includes(i % 36) ? 4 : 3;
    }
    const { run, looks } = [1, 2, 3, 4, 5].map((s) => dress(set, w, [voice('lamp', lamp)], s)).find((r) => r.run.dressed.length)!;
    const said = [...looks.values()];
    expect(said).toContainEqual({ color: 'ffcc55', glow: true });
    expect(said).toContainEqual({ color: 'd8eef2', alpha: 0.35 });
    // Its light in the finished grid: the colour of the flame, as high as it hangs.
    const d = run.dressed[0];
    const g = w.grid();
    d.cells.forEach((i, n) => (g.cells[i] = d.codes[n]));
    const alphabet = Array.from({ length: 256 }, (_, i) => `c${i}`);
    const palette = Object.fromEntries([...looks].map(([c, l]) => [`c${c}`, { name: 'arredo', color: `#${l.color}`, ...(l.glow ? { glow: true } : {}) }]));
    const [thing] = complexThings({ ...g, alphabet }, palette, run.dressed, STOREY, 0);
    expect(thing).toMatchObject({ id: 'lamp', prop: 'lamp', light: { color: '#ffcc55' } });
    expect(thing.light!.high).toBeGreaterThanOrEqual(32);
    expect(thing.cells).toHaveLength(d.cells.length);
    // What took most of it away leaves no thing.
    d.cells.slice(0, Math.ceil(d.cells.length * 0.6)).forEach((i) => (g.cells[i] = 0));
    expect(complexThings({ ...g, alphabet }, palette, run.dressed, STOREY, 0)).toEqual([]);
  });

  it('alberi e cespugli senza un modello loro prendono quello della libreria della loro classe, il migliore approvato; le altre cose no', () => {
    const lib = { tree: { class: 'tree' }, quercia: { class: 'tree', score: 8 }, palma: { class: 'tree', score: 9 }, betulla: { class: 'tree', score: 5 }, 'corona-albero-luce': { class: 'tree', score: 10 }, 'terreno-x': { class: 'tree', score: 10 }, bush: { class: 'bush' } };
    const all = () => true;
    expect(propStandIn('tree', lib, all)).toBe('palma');
    expect(propStandIn('tree', lib, (id) => id !== 'palma')).toBe('quercia');
    expect(propStandIn('tree', { tree: { class: 'tree' }, betulla: { class: 'tree', score: 5 } }, all)).toBe('tree');
    expect(propStandIn('bush', lib, all)).toBe('bush');
    expect(propStandIn('furniture', lib, all)).toBeUndefined();
    expect(propStandIn('tree', {}, all)).toBeUndefined();
  });
});

describe('le forme portano al complesso l’elenco del suo universo (T834)', () => {
  const own = { props: [{ key: 'obelisk', name: 'obelisco', description: 'Un obelisco corto.', look: 'a short obelisk', class: 'monument', places: ['garden', 'yard', 'lane', 'street'], tiles: [1, 1, 2], weight: 2 }] };
  const XML = '<sequence values="Bw" size="20 20 40"><color symbol="w" value="aaaaaa"/><box at="10 10 0" size="12 12 38" color="w"/></sequence>';
  const having = (list: unknown, models: Record<string, string> = {}): FileMap => {
    const index = JSON.parse(files['models/index.json']);
    for (const id of Object.keys(models)) index[id] = { class: 'monument', name: id, score: 7 };
    return { ...files, ...(list ? { 'world/props.json': JSON.stringify(list) } : {}), ...Object.fromEntries(Object.entries(models).map(([id, x]) => [`models/${id}.xml`, x])), 'models/index.json': JSON.stringify(index) };
  };

  it('senza elenco quello da cui parte la sua epoca, coi modelli che la libreria ha; con un elenco suo solo quello; la chiave cambia con loro', () => {
    const id = complexModelId('aurora', 'lot');
    const forms = new Forms(new InlineRunner());
    forms.load(files);
    const before = forms.request(id, 2)!;
    // Without a model of their own only the trees and the bushes of the list, with the library's of their class.
    const kinds = new Set(before.complex!.props!.map((p) => p.class));
    expect([...kinds].sort()).toEqual(['bush', 'tree']);
    expect(before.complex!.props!.find((p) => p.key === 'tree')!.request.model).toBe('tree');
    const print = forms.hashOf(id);
    // Its own list: nothing of the seed's any more, and nothing at all until its model is there.
    forms.load(having(own));
    expect(forms.request(id, 2)!.complex!.props).toBeUndefined();
    expect(forms.hashOf(id)).not.toBe(print);
    forms.load(having(own, { 'prop-aurora-obelisk': XML }));
    const after = forms.request(id, 2)!;
    expect(after.complex!.props!.map((p) => [p.key, p.request.model, p.weight])).toEqual([['obelisk', 'prop-aurora-obelisk', 2]]);
    expect(formKey(after)).not.toBe(formKey(before));
    // The same model, another weight: another complex.
    const heavier = structuredClone(own);
    heavier.props[0].weight = 5;
    forms.load(having(heavier, { 'prop-aurora-obelisk': XML }));
    expect(formKey(forms.request(id, 2)!)).not.toBe(formKey(after));
  });

  it('il modello alla misura dell’elenco: com’è scolpito, o più piccolo se la sua scatola è più grande; mai più grande', () => {
    const forms = new Forms(new InlineRunner());
    forms.load(having(own, { 'prop-aurora-obelisk': XML }));
    const q = forms.request('prop-aurora-obelisk', 1, undefined, { bare: true })!;
    const as = propPieceOf(q, [1, 1, 2])!;
    expect([as.X, as.Y, as.Z]).toEqual([9, 9, 30]);
    expect(propPieceOf(q, [3, 1, 3])!.Z).toBe(30);
    const less = propPieceOf(q, [1, 1, 1])!;
    expect(less.Z).toBeLessThanOrEqual(16);
    expect(less.X).toBeLessThan(as.X);
  });

  it('un complesso di neapolis coi modelli di tutto il suo elenco: niente che l’elenco non dica, nessun pozzo, ogni cosa coi suoi voxel; gli edifici quelli di prima', { timeout: 240_000 }, () => {
    const m = mod('neapolis');
    const mf = moduleFiles(files, m.dir);
    const list = propsFor(propsOf(files, 'neapolis'), placesOf(m.spec.bricks));
    expect(list).toEqual(SEED_PROPS.moderno.filter((t) => t.places.some((p) => p !== 'lane')));
    const voices = list.map((t, n): PropVoice => ({ key: t.key, places: t.places, weight: t.weight ?? 1, back: t.class === 'furniture', piece: piece(propModelId('neapolis', t.key), Math.round(t.tiles[0] * 15), Math.round(t.tiles[1] * 13), Math.round(t.tiles[2] * 15), { color: `#${(0x305070 + n * 0x050307).toString(16)}`, leg: t.class === 'tree' || t.key === 'pergola' ? 24 : 0 }) }));
    const bare = buildComplex(m, mf, 'block', 3);
    const r = buildComplex(m, mf, 'block', 3, { props: voices });
    expect(bare.info.props).toMatchObject({ dressed: 0 });
    expect(r.info.props!.dressed).toBeGreaterThan(20);
    expect(r.things).toHaveLength(r.info.props!.dressed);
    const said = new Map(list.map((t) => [t.key, t]));
    const worn = r.info.record.bays.flatMap((b) => (b.props ?? []).filter((p) => p.model).map((p) => ({ kind: p.kind, tags: b.tags, model: p.model })));
    expect(worn).toHaveLength(r.info.props!.dressed);
    for (const w of worn) {
      expect(said.has(w.kind), w.kind).toBe(true);
      expect(w.tags.some((t) => (said.get(w.kind)!.places as string[]).includes(t)), `${w.kind} ${w.tags}`).toBe(true);
    }
    expect(worn.some((w) => w.kind === 'well' || w.kind === 'washhouse')).toBe(false);
    expect(new Set(worn.map((w) => w.kind)).size).toBeGreaterThan(6);
    // The same seed, the same buildings, rooms and doors: only the places changed.
    expect(r.info.seed).toBe(bare.info.seed);
    expect(r.info.buildings).toEqual(bare.info.buildings);
    expect(r.info.plan?.doors.length).toBe(bare.info.plan?.doors.length);
    expect(r.info.proof.groundOut).toEqual([]);
    expect(r.info.proof.openOut ?? []).toEqual(bare.info.proof.openOut ?? []);
    // Every thing in the finished grid, on the ground of its bay: its voxels are its own, no two things share one.
    const things = complexThings(r.grid, r.palette, r.things!, r.info.storey, r.info.under?.base ?? 0);
    expect(things.length).toBeGreaterThan(0.9 * r.things!.length);
    const all = things.flatMap((t) => t.cells);
    expect(new Set(all).size).toBe(all.length);
    expect(all.every((i) => r.grid.cells[i] !== 0)).toBe(true);
    // Pure: the same things, the same complex.
    const again = buildComplex(m, mf, 'block', 3, { props: voices });
    expect(Buffer.from(again.grid.cells).equals(Buffer.from(r.grid.cells))).toBe(true);
  });

  it('coi piani più alti di trentadue voxel una cosa ha i voxel della griglia stirata', { timeout: 120_000 }, () => {
    const m = mod('steampunk');
    const r = buildComplex(m, moduleFiles(files, m.dir), 'lot', 2, { props: [voice('post', piece('post', 6, 6, 40))] });
    expect(r.info.storey).toBe(34);
    const things = complexThings(r.grid, r.palette, r.things!, r.info.storey, r.info.under?.base ?? 0);
    expect(things.length).toBeGreaterThan(3);
    for (const t of things) expect(t.box[5] - t.box[2] + 1).toBeGreaterThanOrEqual(41);
  });
});

describe('dove l’orlo del lotto è della strada (T730, T834)', () => {
  it('niente sta nei vani che la strada toglie: ogni cosa vestita è una cosa intera', { timeout: 120_000 }, () => {
    const m = mod('neapolis');
    const mf = moduleFiles(files, m.dir);
    const voices = [voice('bin', piece('bin', 8, 8, 14)), voice('bench', piece('bench', 46, 9, 13), { back: true })];
    const n = 7, ring = new Set(ringBays(n, 255).map(([x, y]) => x + y * n));
    expect(ring.size).toBe(4 * (n - 1));
    const r = buildComplex(m, mf, 'lot', 1, { props: voices, open: 255 });
    openRing(r.grid, 255, r.info.under?.base ?? 0);
    expect(r.things!.length).toBeGreaterThan(0);
    for (const t of r.things!) for (const b of [t.bay, t.beside ?? t.bay]) expect(ring.has(b % (n * n))).toBe(false);
    expect(complexThings(r.grid, r.palette, r.things!, r.info.storey, r.info.under?.base ?? 0)).toHaveLength(r.things!.length);
    // Without saying it, some would have stood there.
    const all = buildComplex(m, mf, 'lot', 1, { props: voices });
    expect(all.things!.some((t) => ring.has(t.bay % (n * n)))).toBe(true);
  });
});
