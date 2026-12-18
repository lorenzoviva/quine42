// The interior of a complex (T592, M2; ADR-0297): the author's 29/11 asked that the functions of the rooms reach whoever furnishes, so the
// Scenografo's rules say a function (`InteriorRule.use`: the kitchen, a bedroom, the tavern…) and the kernel places them where the complex's
// record says that room is. A complex is many buildings: it is furnished building by building, each on a crop of the complex with a bay
// around it (the street or the yard one enters from), with the way of data of T410 (`furnishWithRules`: the guard of T409 keeps the doors,
// the stairs and every storey reached), only the rooms that are the building's own, each with the function the record gives it. The crop's
// furniture goes back into the complex. Everything is a function of (complex, rules, furniture, seed): the same voxels on every machine.
// The cellars of its underground (T683, ADR-0368) are furnished with their building: on the crop, the underground that is not the building's
// cellar is left out (the earth of the place) and the earth under the cellar made solid, so the world's cellar rule holds there and the guard
// keeps what leaves it holding; a rule that names the cellar furnishes it (the kernel's after the Scenografo's, `cellarSeedRule`).

import type { PaletteEntry } from '../mj/engine';
import type { VoxelGrid } from '../mj/mesh';
import { hash32 } from './rng';
import { BAY, STOREY } from './bricks';
import type { RoomUse } from './brickfabric';
import { complexStoreyAt, furnishingRooms, roomUseAt, type ComplexInfo } from './complex';
import { furnishable, furnishWithRulesSteps, interiorPieces, INTERIOR_LIMITS, nearestLetter, type InteriorData, type InteriorRule, type InteriorSpec, type RoomsOf } from './furnish';
import { BED_WORDS, CHAIR_WORDS, CUPBOARD_WORDS, ESSENTIAL_FURNITURE, furnitureKind, isKind, SOFA_WORDS, STOVE_WORDS, TABLE_WORDS, WARDROBE_WORDS } from './furniture';
import { interiorPlan, type Furnished } from './interior';
import { drain, type Steps } from './steps';

/**
 * The most buildings of a complex furnished, in their order (each is a crop the guard walks, a few seconds on a block): the rest stay as they
 * were woven. Only a building with a room some rule may take is furnished at all. 12 since T682 (6 before): a block of neapolis has up to
 * eleven buildings, and with their corridors (`furnishingRooms`) almost all have a room to furnish.
 */
export const COMPLEX_FURNISHING = { buildings: 12 } as const;

/** The bays around a building its crop takes, tried in order until the walk reaches all its rooms (T646): the one that reaches most is furnished. */
const CROP_MARGINS = [1, 2, 3] as const;

/** A colour as it is drawn (its colour, its light, its glass): two letters with the same are the same to the eye. */
const lookKey = (e: PaletteEntry | undefined): string => JSON.stringify(e ? [e.color, e.glow ?? null, typeof e.alpha === 'number' ? e.alpha : null] : null);

/** A crop of a grid (a copy, all its layers), the columns [x0, x1) × [y0, y1). */
function crop(g: VoxelGrid, x0: number, y0: number, x1: number, y1: number): VoxelGrid {
  const X = x1 - x0, Y = y1 - y0, Z = g.Z;
  const cells = new Uint8Array(X * Y * Z);
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) cells.set(g.cells.subarray(x0 + (y0 + y) * g.X + z * g.X * g.Y, x1 + (y0 + y) * g.X + z * g.X * g.Y), y * X + z * X * Y);
  return { X, Y, Z, cells, alphabet: [...g.alphabet] };
}

/**
 * The underground of a crop as the furnishing of one building sees it (T683): in the columns of its cellar (`mine`) the layer under the street
 * that has something there keeps it and the layer under it is solid (`solid`); everywhere else nothing under the ground (the earth of the
 * place). In place.
 */
function underOf(g: VoxelGrid, base: number, mine: (x: number, y: number) => boolean, solid: number): void {
  const XY = g.X * g.Y;
  const upper = Math.max(0, base - STOREY);
  for (let y = 0; y < g.Y; y++)
    for (let x = 0; x < g.X; x++) {
      const i = x + y * g.X;
      // A column of its cellar with something under the street (one with nothing is the earth of the place, as the world has it).
      let dug = false;
      if (mine(x, y)) for (let z = upper; z < base && !dug; z++) if (g.cells[i + z * XY]) dug = true;
      for (let z = 0; z < base; z++) g.cells[i + z * XY] = dug && z < upper ? solid : dug ? g.cells[i + z * XY] : 0;
    }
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
    const storeyAt = complexStoreyAt(info);
    // The rooms of the record and the corridors of the storeys without one (T682): what is furnished, and by which function.
    const furnished = furnishingRooms(info);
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
    // The buildings over a cellar (T683): the bay of the landing of every cellar's stair, of its building by the bays of the record. Before
    // T724 by the boxes of the buildings: in a block the box of an L-shaped building holds its neighbours', and every stair went to the first
    // box; the cellars of the buildings they were under became earth on their crops, the walk no longer climbed the flights over that
    // well, and their upper storeys stayed bare (seen in the browser in a block of neapolis). The cellar stays on its building's crop
    // whether a rule names the cellar or not (`over`); it is furnished if one does (`cellars`).
    const cellarRule = i.rules.some((r) => r.room === 'cellar');
    const base = info.under?.base ?? 0;
    const buildingAt = new Map<string, number>();
    for (const r of info.record.bays) if (r.building !== undefined && r.building >= 0 && r.at[2] === 0) buildingAt.set(`${r.at[0]},${r.at[1]}`, r.building);
    const over = new Set(base ? (info.under?.stairs ?? []).filter((s) => s.kind === 'cellar').map((s) => buildingAt.get(`${s.at[0]},${s.at[1]}`) ?? -1).filter((k) => k >= 0) : []);
    const cellars = cellarRule ? over : new Set<number>();
    const chosen = info.buildings.map((b, k) => ({ b, k })).filter(({ k }) => cellars.has(k) || furnished.some((r) => r.building === k && r.use && (any || wanted.has(r.use)))).slice(0, COMPLEX_FURNISHING.buildings);
    const above = i.rules.filter((r) => r.room !== 'cellar');
    const below = i.rules.filter((r) => r.room === 'cellar');
    /** A plain colour of the complex, for the earth made solid under a cellar on the crop the guard walks. */
    const solid = nearestLetter(undefined, g0.alphabet, built.palette) ?? 1;
    for (const { b, k } of chosen) {
      own.clear();
      for (const r of info.record.bays) if (r.building === k) own.add(`${r.at[0]},${r.at[1]}`);
      // The rooms of the building a rule may take, by their bays: the crop must reach them (T646).
      const rooms = furnished.filter((r) => r.building === k && r.use && (any || wanted.has(r.use)));
      let best: { plan: ReturnType<typeof interiorPlan>; x0: number; y0: number; x1: number; y1: number; of: RoomsOf; reached: number } | undefined;
      for (const m of CROP_MARGINS) {
        const cx0 = Math.max(0, (b.box[0] - m) * BAY), cy0 = Math.max(0, (b.box[1] - m) * BAY);
        const cx1 = Math.min(g0.X, (b.box[2] + 1 + m) * BAY), cy1 = Math.min(g0.Y, (b.box[3] + 1 + m) * BAY);
        const part = crop(g0, cx0, cy0, cx1, cy1);
        // A complex with its underground (T612) has its ground `base` voxels up the grid: the guard walks it from there. Its cellar (T683): only
        // the building's own, the layer under the street of its bays, with the earth under it solid; the rest of the underground on the crop is
        // the earth of the place (the sewers and the metro have their stairs elsewhere: the world's cellar rule would not hold there).
        if (base) underOf(part, base, over.has(k) ? (x, y) => own.has(`${Math.floor((x + cx0) / BAY)},${Math.floor((y + cy0) / BAY)}`) : () => false, solid);
        const plan = interiorPlan({ grid: part, palette: built.palette, vpt, base, actions: [], seed: i.seed });
        yield;
        if (!furnishable(plan)) continue;
        const of: RoomsOf = { useOf: (x, y, z) => useAt(x + cx0, y + cy0, z), storeyOf: storeyAt, keep: (x, y) => own.has(`${Math.floor((x + cx0) / BAY)},${Math.floor((y + cy0) / BAY)}`), bayOf: (x, y) => Math.floor((x + cx0) / BAY) + 4096 * Math.floor((y + cy0) / BAY) };
        // The bays the walk reaches, storey by storey; a room is reached when one of its bays is.
        const bays = new Set<string>();
        const W = cx1 - cx0;
        for (const p of plan.storeys) {
          if (p.cellar) continue;
          const bz = storeyAt(p.z);
          for (const c of p.centres) bays.add(`${Math.floor(((c % W) + cx0) / BAY)},${Math.floor((Math.floor(c / W) + cy0) / BAY)},${bz}`);
        }
        const reached = rooms.filter((r) => r.bays.some(([x, y, z]) => bays.has(`${x},${y},${z}`))).length;
        if (!best || reached > best.reached) best = { plan, x0: cx0, y0: cy0, x1: cx1, y1: cy1, of, reached };
        // A building whose way in passes farther than the bay around it (the tower's stairs, reached across its lot) is walked on a wider crop.
        if (reached >= rooms.length || (cx0 === 0 && cy0 === 0 && cx1 === g0.X && cy1 === g0.Y)) break;
      }
      if (!best) continue;
      const { plan, x0, y0, x1, y1, of } = best;
      // The rooms over the ground first, as before (T682); then the cellar (T683), on its own (the caps of a building, `FURNISH_CAPS`, are
      // taken by the rooms above in a building of many), on the building as furnished, with the cellar's rules only.
      let f = yield* furnishWithRulesSteps(plan, above, pieces, hash32(i.seed, k, 5921), undefined, i.stratum, of);
      yield;
      if (cellars.has(k) && below.length) {
        const down = f.pieces ? interiorPlan({ grid: f.grid, palette: f.palette, vpt, base, actions: [], seed: i.seed }) : plan;
        yield;
        if (down.storeys.some((p) => p.cellar)) {
          const c = yield* furnishWithRulesSteps(down, below, pieces, hash32(i.seed, k, 6011), undefined, i.stratum, of);
          yield;
          if (c.pieces) {
            const refusedBoth = { ...f.refused };
            for (const [why, n] of Object.entries(c.refused)) refusedBoth[why as keyof typeof refusedBoth] += n;
            // The cellar's grid holds the pieces above too (it was furnished on them), its alphabet after theirs.
            f = { grid: c.grid, palette: c.palette, voxels: new Set([...f.voxels, ...c.voxels]), pieces: f.pieces + c.pieces, refused: refusedBoth, items: [...(f.items ?? []), ...(c.items ?? [])] };
          }
        }
      }
      if (!f.pieces) continue;
      // The building's new letters as the complex's: by their look, a new one only for a look not met yet, the nearest colour past 255.
      const codeOf = (c: number): number => {
        if (c < g0.alphabet.length) return c;
        const entry = f.palette[f.grid.alphabet[c]];
        const look = lookKey(entry);
        const known = byLook.get(look);
        if (known !== undefined) return known;
        if (alphabet.length >= 255) return nearestLetter(entry, alphabet, palette) ?? 1;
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
  { use: 'bedroom', words: [BED_WORDS, WARDROBE_WORDS], count: 2 },
  { use: 'hotel-room', words: [/\b(lett[oi]|bed|branda)/, /\b(armad|wardrobe|cassettone|comò)/], count: 2 },
  { use: 'kitchen', words: [STOVE_WORDS, CUPBOARD_WORDS, TABLE_WORDS, CHAIR_WORDS], count: 3 },
  { use: 'living', words: [/\b(credenz|madia|cupboard|dresser)/, SOFA_WORDS, TABLE_WORDS, CHAIR_WORDS, /\b(armad|wardrobe)/], count: 3 },
  { use: 'dining-hall', words: [/\b(tavol|table|desco|pan(c|ch)[ae]|bench)/, CHAIR_WORDS, /\b(credenz|madia|cupboard)/, /\b(banco|bancone|counter)\b/], count: 3 },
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
    // The first piece of every word, then the second of every word… (T682): the room is furnished first with one of each (`USE_ROUND`),
    // the bed and the wardrobe, not two beds of the library.
    const byWord = room.words.map((w) => list.filter((p) => w.test(p.text)).map((p) => p.id));
    const furniture: string[] = [];
    for (let n = 0; byWord.some((ids) => n < ids.length); n++) for (const ids of byWord) if (n < ids.length && !furniture.includes(ids[n])) furniture.push(ids[n]);
    // One of each thing the function asks first (T711): a kitchen with its stove, cupboard, table and chair takes four, not three.
    const kinds = byWord.filter((ids) => ids.length).length;
    if (furniture.length) rules.push({ use: room.use, furniture: furniture.slice(0, INTERIOR_LIMITS.furniture), count: Math.min(INTERIOR_LIMITS.count, Math.max(room.count, kinds)) });
  }
  return rules.length ? { rules: rules.slice(0, INTERIOR_LIMITS.rules), author: COMPLEX_SEED_AUTHOR } : undefined;
}

/** Who the seed's interior of a complex says wrote it (T646): the kernel, never a model; the Scenografo replaces it. */
export const COMPLEX_SEED_AUTHOR = 'kernel';

/**
 * The Scenografo's rules of a complex completed with what a function must have (T711, ADR-0389): a rule of a room's function (`use`, never the
 * cellar) that names no piece of a kind `ESSENTIAL_FURNITURE` says for it (the table and the chair of a kitchen and of a living room, the bed of a
 * bedroom) takes the library's first of that kind, after its own, within `INTERIOR_LIMITS.furniture`, and its count grows by one for each.
 * The Scenografo chose among what the library had then: what the library has since (the director's `furniture`) enters without asking it
 * again. And a function none of its rules names, whose rooms a rule without a function would take first (a kitchen furnished with the
 * cupboard, the bed and the wardrobe of «every room»), takes the kernel's rule for it (`seed`, `complexSeedInterior`) before that rule, when
 * the kernel's has a piece of such a kind. A library without such a piece leaves the rules as they are (the same form, the same key).
 */
export function completeUseRules(rules: readonly InteriorRule[], catalogue: readonly CataloguedPiece[], seed: readonly InteriorRule[] = []): InteriorRule[] {
  const name = new Map(catalogue.map((p) => [p.id, p.name]));
  const essentialIn = (rule: InteriorRule) =>
    (ESSENTIAL_FURNITURE[rule.use!] ?? []).some((key) => {
      const kind = furnitureKind(key);
      return !!kind && rule.furniture.some((id) => isKind(kind, { id, name: name.get(id) ?? id }));
    });
  const named = new Set(rules.flatMap((r) => (r.use ? [r.use] : [])));
  const ahead = seed.filter((r) => r.use && !named.has(r.use) && ESSENTIAL_FURNITURE[r.use] && essentialIn(r));
  const generic = rules.findIndex((r) => !r.use && r.room !== 'cellar');
  const own = completed(rules, catalogue, name);
  return ahead.length && generic >= 0 ? [...own.slice(0, generic), ...ahead, ...own.slice(generic)] : own;
}

/** The rules of a function with what it must have (T711), each a new rule only where something was added. */
function completed(rules: readonly InteriorRule[], catalogue: readonly CataloguedPiece[], name: ReadonlyMap<string, string>): InteriorRule[] {
  return rules.map((rule) => {
    const essential = rule.use && rule.room !== 'cellar' ? ESSENTIAL_FURNITURE[rule.use] ?? [] : [];
    let furniture = rule.furniture;
    let count = rule.count;
    for (const key of essential) {
      const kind = furnitureKind(key);
      if (!kind || furniture.length >= INTERIOR_LIMITS.furniture || furniture.some((id) => isKind(kind, { id, name: name.get(id) ?? id }))) continue;
      const piece = catalogue.find((p) => isKind(kind, p));
      if (!piece) continue;
      furniture = [...furniture, piece.id];
      count = Math.min(INTERIOR_LIMITS.count, count + 1);
    }
    return furniture === rule.furniture ? rule : { ...rule, furniture, count };
  });
}
