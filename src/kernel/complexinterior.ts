// The interior of a complex (T592, M2; ADR-0297): the author's 29/11 asked that the functions of the rooms reach whoever furnishes, so the
// Scenografo's rules say a function (`InteriorRule.use`: the kitchen, a bedroom, the tavern…) and the kernel places them where the complex's
// record says that room is. A complex is many buildings: it is furnished building by building, each on a crop of the complex with a bay
// around it (the street or the yard one enters from), with the way of data of T410 (`furnishWithRules`: the guard of T409 keeps the doors,
// the stairs and every storey reached), only the rooms that are the building's own, each with the function the record gives it. The crop's
// furniture goes back into the complex. Everything is a function of (complex, rules, furniture, seed): the same voxels on every machine.

import type { PaletteEntry } from '../mj/engine';
import type { VoxelGrid } from '../mj/mesh';
import { hash32 } from './rng';
import { BAY } from './bricks';
import type { RoomUse } from './brickfabric';
import { roomUseAt, type ComplexInfo } from './complex';
import { furnishable, furnishWithRules, interiorPieces, INTERIOR_LIMITS, type InteriorData, type InteriorRule, type InteriorSpec, type RoomsOf } from './furnish';
import { interiorPlan, type Furnished } from './interior';
import { drain, type Steps } from './steps';

/**
 * The most buildings of a complex furnished, in their order (each is a crop the guard walks, about a second to two on a block): the rest stay
 * as they were woven. Only a building with a room some rule may take is furnished at all.
 */
export const COMPLEX_FURNISHING = { buildings: 6 } as const;

/** The bays around a building its crop takes, tried in order until the walk reaches all its rooms (T646): the one that reaches most is furnished. */
const CROP_MARGINS = [1, 2, 3] as const;

/** A colour as it is drawn (its colour, its light, its glass): two letters with the same are the same to the eye. */
const lookKey = (e: PaletteEntry | undefined): string => JSON.stringify(e ? [e.color, e.glow ?? null, typeof e.alpha === 'number' ? e.alpha : null] : null);

/** The letter of a grid whose colour is nearest to a piece's (T646), when the 255 letters are taken: the first of the nearest, never the air. */
function nearest(e: PaletteEntry | undefined, alphabet: readonly string[], palette: Record<string, PaletteEntry>): number {
  const rgb = (c: string | undefined) => {
    const n = /^#?([0-9a-f]{6})$/i.exec(c ?? '') ? parseInt(c!.replace('#', ''), 16) : 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [r, g, b] = rgb(e?.color);
  let best = 1, far = Infinity;
  for (let code = 1; code < alphabet.length; code++) {
    const o = palette[alphabet[code]];
    if (!o?.color || typeof o.alpha === 'number') continue;
    const [r2, g2, b2] = rgb(o.color);
    const d = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2;
    if (d < far) [best, far] = [code, d];
  }
  return best;
}

/** A crop of a grid (a copy, all its layers), the columns [x0, x1) × [y0, y1). */
function crop(g: VoxelGrid, x0: number, y0: number, x1: number, y1: number): VoxelGrid {
  const X = x1 - x0, Y = y1 - y0, Z = g.Z;
  const cells = new Uint8Array(X * Y * Z);
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) cells.set(g.cells.subarray(x0 + (y0 + y) * g.X + z * g.X * g.Y, x1 + (y0 + y) * g.X + z * g.X * g.Y), y * X + z * X * Y);
  return { X, Y, Z, cells, alphabet: [...g.alphabet] };
}

/**
 * The complex furnished as its interior says (`FormRequest.interior`), building by building with the functions of its rooms; undefined when
 * nothing could be placed or something threw: the complex stays as it was woven (rule 7: an interior never breaks a building).
 */
export function furnishComplex(i: InteriorData, built: { grid: VoxelGrid; palette: Record<string, PaletteEntry> }, vpt: number, info: ComplexInfo): Furnished | undefined {
  return drain(furnishComplexSteps(i, built, vpt, info));
}

/**
 * `furnishComplex` in steps (T650): it yields after the plan of every crop and after every building furnished, the steps of a second or more
 * a block takes (the guard walks the whole crop): in the world's process each is a turn of its own (`TurnRunner`).
 */
export function* furnishComplexSteps(i: InteriorData, built: { grid: VoxelGrid; palette: Record<string, PaletteEntry> }, vpt: number, info: ComplexInfo): Steps<Furnished | undefined> {
  try {
    const pieces = interiorPieces(i, vpt);
    if (!pieces.size) return undefined;
    const useAt = roomUseAt(info);
    const g0 = built.grid;
    const cells = new Uint8Array(g0.cells);
    const alphabet = [...g0.alphabet];
    const palette: Record<string, PaletteEntry> = { ...built.palette };
    // The colours of the furniture, one letter a look for the whole complex (T646): every building is furnished on the grid as woven, and
    // the same piece in two buildings is one colour, not two (before, each building added its own and the last found the 255 letters full).
    // A look the complex has already is its letter; past the 255 letters a colour is the nearest one the grid has (a block uses most).
    const byLook = new Map<string, number>();
    alphabet.forEach((sym, code) => {
      const e = code ? palette[sym] : undefined;
      if (e?.color && !byLook.has(lookKey(e))) byLook.set(lookKey(e), code);
    });
    const taken = new Set<string>([...alphabet, ...Object.keys(palette)]);
    let next = 0xe000;
    const voxels = new Set<number>();
    const items: NonNullable<Furnished['items']> = [];
    const refused: Furnished['refused'] = { wall: 0, animals: 0, cellar: 0, room: 0, cut: 0 };
    let placed = 0;
    const own = new Set<string>();
    // The buildings with a room a rule may take: one with its function (a rule that names none takes any room with a function).
    const any = i.rules.some((r) => !r.use);
    const wanted = new Set(i.rules.flatMap((r) => (r.use ? [r.use] : [])));
    const chosen = info.buildings.map((b, k) => ({ b, k })).filter(({ k }) => info.record.rooms.some((r) => r.building === k && r.use && (any || wanted.has(r.use)))).slice(0, COMPLEX_FURNISHING.buildings);
    for (const { b, k } of chosen) {
      own.clear();
      for (const r of info.record.bays) if (r.building === k) own.add(`${r.at[0]},${r.at[1]}`);
      // The rooms of the building a rule may take, by their bays: the crop must reach them (T646).
      const rooms = info.record.rooms.filter((r) => r.building === k && r.use && (any || wanted.has(r.use)));
      const base = info.under?.base ?? 0;
      let best: { plan: ReturnType<typeof interiorPlan>; x0: number; y0: number; x1: number; y1: number; of: RoomsOf; reached: number } | undefined;
      for (const m of CROP_MARGINS) {
        const cx0 = Math.max(0, (b.box[0] - m) * BAY), cy0 = Math.max(0, (b.box[1] - m) * BAY);
        const cx1 = Math.min(g0.X, (b.box[2] + 1 + m) * BAY), cy1 = Math.min(g0.Y, (b.box[3] + 1 + m) * BAY);
        const part = crop(g0, cx0, cy0, cx1, cy1);
        // A complex with its underground (T612) has its ground `base` voxels up the grid: the guard walks it from there, its cellars are not furnished.
        const plan = interiorPlan({ grid: part, palette: built.palette, vpt, base, actions: [], seed: i.seed });
        yield;
        if (!furnishable(plan)) continue;
        const of: RoomsOf = { useOf: (x, y, z) => useAt(x + cx0, y + cy0, z), keep: (x, y) => own.has(`${Math.floor((x + cx0) / BAY)},${Math.floor((y + cy0) / BAY)}`) };
        // The bays the walk reaches, storey by storey; a room is reached when one of its bays is.
        const bays = new Set<string>();
        const W = cx1 - cx0;
        for (const p of plan.storeys) {
          if (p.cellar) continue;
          const bz = Math.floor((p.z + 1 - base) / info.storey);
          for (const c of p.centres) bays.add(`${Math.floor(((c % W) + cx0) / BAY)},${Math.floor((Math.floor(c / W) + cy0) / BAY)},${bz}`);
        }
        const reached = rooms.filter((r) => r.bays.some(([x, y, z]) => bays.has(`${x},${y},${z}`))).length;
        if (!best || reached > best.reached) best = { plan, x0: cx0, y0: cy0, x1: cx1, y1: cy1, of, reached };
        // A building whose way in passes farther than the bay around it (the tower's stairs, reached across its lot) is walked on a wider crop.
        if (reached >= rooms.length || (cx0 === 0 && cy0 === 0 && cx1 === g0.X && cy1 === g0.Y)) break;
      }
      if (!best) continue;
      const { plan, x0, y0, x1, y1, of } = best;
      const f = furnishWithRules(plan, i.rules, pieces, hash32(i.seed, k, 5921), undefined, undefined, of);
      yield;
      if (!f.pieces) continue;
      // The building's new letters as the complex's: by their look, a new one only for a look not met yet, the nearest colour past 255.
      const codeOf = (c: number): number => {
        if (c < g0.alphabet.length) return c;
        const entry = f.palette[f.grid.alphabet[c]];
        const look = lookKey(entry);
        const known = byLook.get(look);
        if (known !== undefined) return known;
        if (alphabet.length >= 255) return nearest(entry, alphabet, palette);
        let sym = String.fromCharCode(next++);
        while (taken.has(sym)) sym = String.fromCharCode(next++);
        taken.add(sym);
        palette[sym] = entry;
        const code = alphabet.push(sym) - 1;
        byLook.set(look, code);
        return code;
      };
      const X = x1 - x0, Y = y1 - y0;
      for (const at of f.voxels) {
        const x = at % X, y = Math.floor(at / X) % Y, z = Math.floor(at / (X * Y));
        const to = x + x0 + (y + y0) * g0.X + z * g0.X * g0.Y;
        cells[to] = codeOf(f.grid.cells[at]);
        voxels.add(to);
      }
      placed += f.pieces;
      for (const [why, n] of Object.entries(f.refused)) refused[why as keyof typeof refused] += n;
      const move = (at: number) => {
        const x = at % X, y = Math.floor(at / X) % Y, z = Math.floor(at / (X * Y));
        return x + x0 + (y + y0) * g0.X + z * g0.X * g0.Y;
      };
      for (const it of f.items ?? []) items.push({ ...it, box: [it.box[0] + x0, it.box[1] + y0, it.box[2], it.box[3] + x0, it.box[4] + y0, it.box[5]], ...(it.cells ? { cells: it.cells.map(move) } : {}) });
    }
    if (!placed) return undefined;
    return { grid: { X: g0.X, Y: g0.Y, Z: g0.Z, cells, alphabet }, palette, voxels, pieces: placed, refused, items };
  } catch {
    return undefined;
  }
}

/**
 * The furniture of each function of a room, when the Scenografo has not furnished a complex yet (T646): words of the pieces' ids and names
 * (the seed's English and Italian ones), the first that the library has first, and how many of them a room takes. The entrance and the
 * bathroom stay bare: the one is a passage, the other has no piece of the library that would be one.
 */
/** The barrels, whole words: «bottega» is not a «botte». */
const BARRELS = /\b(botte|botti|barile|barili|barrel|cask)\b/;

const SEED_ROOMS: ReadonlyArray<{ use: RoomUse; words: readonly RegExp[]; count: number }> = [
  { use: 'bedroom', words: [/\b(lett[oi]|bed|branda|giaciglio|culla)/, /\b(armad|wardrobe|cassettone|comò|cassapanca|baule|chest)/], count: 2 },
  { use: 'hotel-room', words: [/\b(lett[oi]|bed|branda)/, /\b(armad|wardrobe|cassettone|comò)/], count: 2 },
  { use: 'kitchen', words: [/\b(forn[oi]|stove|oven|fornell|focolare|camino)/, /\b(credenz|madia|cupboard|dresser|dispensa)/, /\b(tavol|table)/], count: 2 },
  { use: 'living', words: [/\b(credenz|madia|cupboard|dresser)/, /\b(divan|sofa|poltron|armchair)/, /\b(tavol|table|sedi[ae]|chair)/, /\b(armad|wardrobe)/], count: 2 },
  { use: 'dining-hall', words: [/\b(tavol|table|pan(c|ch)[ae]|bench)/, /\b(credenz|madia|cupboard)/, /\b(banco|bancone|counter)\b/], count: 3 },
  { use: 'tavern', words: [/\b(bancone|banco|counter)\b/, BARRELS, /\b(tavol|table)/], count: 3 },
  { use: 'bar', words: [/\b(bancone|banco|counter)\b/, BARRELS, /\b(tavol|table)/], count: 2 },
  { use: 'saloon', words: [/\b(bancone|banco|counter)\b/, BARRELS, /\b(tavol|table)/], count: 3 },
  { use: 'shop', words: [/\b(bancone|banco|counter)\b/, /\b(bancarell|stall|vetrin|scaffal|shelf)/, /\b(cassa|crate)\b/], count: 2 },
  { use: 'storeroom', words: [BARRELS, /\b(cassa|casse|crate|furniture)\b/, /\b(scaffal|shelf|rastrellier|rack)/], count: 3 },
];

/** A piece of the library the seed's rules may name: its id and its name in the world's language. */
export interface CataloguedPiece {
  id: string;
  name: string;
}

/**
 * The interior a complex wears while its entry has none of the Scenografo's (T646): one rule a function of a room, with the pieces of the
 * library whose id or name say a thing of that room (`SEED_ROOMS`), in the order of the catalogue (the same on every machine). Undefined
 * when the library has nothing for any room. Its author is `kernel`: the Scenografo is still asked for the complex wherever it may be.
 */
export function complexSeedInterior(catalogue: readonly CataloguedPiece[]): InteriorSpec | undefined {
  // The parts of the library (`part-*`) are pieces of models, not things one puts in a room.
  const list = catalogue.filter((p) => !p.id.startsWith('part-')).map((p) => ({ id: p.id, text: `${p.id.replace(/[-_]/g, ' ')} ${p.name}`.toLowerCase() }));
  const rules: InteriorRule[] = [];
  for (const room of SEED_ROOMS) {
    const furniture: string[] = [];
    for (const w of room.words) for (const p of list) if (w.test(p.text) && !furniture.includes(p.id)) furniture.push(p.id);
    if (furniture.length) rules.push({ use: room.use, furniture: furniture.slice(0, INTERIOR_LIMITS.furniture), count: room.count });
  }
  return rules.length ? { rules: rules.slice(0, INTERIOR_LIMITS.rules), author: COMPLEX_SEED_AUTHOR } : undefined;
}

/** Who the seed's interior of a complex says wrote it (T646): the kernel, never a model; the Scenografo replaces it. */
export const COMPLEX_SEED_AUTHOR = 'kernel';
