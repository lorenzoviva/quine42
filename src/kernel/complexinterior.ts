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
import { complexStoreyAt, furnishingRooms, roomUseAt, type BayAt, type ComplexInfo } from './complex';
import type { UnitKind, ZoneKind } from './complexplan';
import { furnishable, furnishWithRulesSteps, interiorPieces, INTERIOR_LIMITS, nearestLetter, type InteriorData, type InteriorRule, type InteriorSpec, type RoomsOf } from './furnish';
import { BATH_WORDS, BED_WORDS, CHAIR_WORDS, COUNTER_WORDS, CUPBOARD_WORDS, ESSENTIAL_FURNITURE, FITTING_WORDS, furnitureKind, isKind, SHELF_WORDS, SOFA_WORDS, STOVE_WORDS, TABLE_WORDS, TILL_WORDS, VENDING_WORDS, WARDROBE_WORDS } from './furniture';
import { InteriorGuard, interiorPlan, type Furnished } from './interior';
import { drain, type Steps } from './steps';
import { walkIn } from './forms';

/**
 * The places of a bay a body stands in that make it one it stands in (T725): a patch of a quarter of a tile by a quarter (the walk's places
 * are the voxels the middle of the body stands on). What the furniture of a complex leaves of every bay of a room the body stood in.
 */
export const standingPatch = (vpt: number): number => Math.round((vpt / 4) ** 2);

/** Where the body stands in a complex's grid, walked from outside on foot (`walkIn`): how many places in every bay, by column and storey. */
function standing(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base: number, storey: number): Map<string, number> {
  const out = new Map<string, number>();
  for (const c of walkIn(g, palette, vpt, base, [], 1, { jumps: false }).celle) {
    if (c.z < base) continue;
    const k = `${Math.floor(c.x / BAY)},${Math.floor(c.y / BAY)},${Math.floor((c.z - base) / storey)}`;
    out.set(k, (out.get(k) ?? 0) + 1);
  }
  return out;
}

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
 * What the unit of every bay of a complex is (T727, C5), from its plan: `x,y,storey` → its kind; and, building by building, the kind of the
 * unit its cellar is a room of: the one whose bay on the ground the cellar's stair goes down from (a home's cellar, a shop's store), the
 * building's first unit on the ground where that bay is no unit's (the common hall). Empty without a plan.
 */
export function planUnits(info: Pick<ComplexInfo, 'plan' | 'record' | 'under'>): { at: Map<string, UnitKind>; cellar: Map<number, UnitKind> } {
  const at = new Map<string, UnitKind>();
  const cellar = new Map<number, UnitKind>();
  const plan = info.plan;
  if (!plan) return { at, cellar };
  const unitOf = new Map<string, number>();
  plan.units.forEach((u, k) => {
    for (const b of u.bays) {
      at.set(b.join(), u.kind);
      unitOf.set(b.join(), k);
    }
  });
  const buildingAt = new Map<string, number>();
  for (const r of info.record.bays) if (r.building !== undefined && r.building >= 0 && r.at[2] === 0) buildingAt.set(`${r.at[0]},${r.at[1]}`, r.building);
  for (const s of info.under?.stairs ?? []) {
    if (s.kind !== 'cellar') continue;
    const b = buildingAt.get(`${s.at[0]},${s.at[1]}`);
    if (b === undefined || cellar.has(b)) continue;
    const k = unitOf.get(`${s.at[0]},${s.at[1]},0`);
    const own = k !== undefined && plan.units[k].kind !== 'common' ? plan.units[k] : plan.units.find((u) => u.building === b && u.storey === 0 && u.kind !== 'common');
    if (own) cellar.set(b, own.kind);
  }
  return { at, cellar };
}

/** The columns of a strip of a bay against its side `d` (0 +x, 1 +y, 2 -x, 3 -y), `depth` voxels deep, as `x,y` of the complex's grid. */
function stripOf(bay: Readonly<BayAt>, d: number, depth: number, put: (x: number, y: number) => void, u0 = 0, u1 = BAY - 1): void {
  const x0 = bay[0] * BAY, y0 = bay[1] * BAY;
  for (let t = 0; t < depth; t++)
    for (let u = Math.max(0, u0); u <= Math.min(BAY - 1, u1); u++) {
      const [lx, ly] = d === 0 ? [BAY - 1 - t, u] : d === 2 ? [t, u] : d === 1 ? [u, BAY - 1 - t] : [u, t];
      put(x0 + lx, y0 + ly);
    }
}

/**
 * The zones of a complex's plan as columns (T727): `x,y,storey` → the zone, only of the kinds in `kinds` (those some rule names: a zone no
 * rule furnishes is its room's floor). A strip half a bay deep (a tile) against the zone's wall, the bay's width.
 */
export function zoneColumns(info: Pick<ComplexInfo, 'plan'>, kinds: ReadonlySet<ZoneKind>): Map<string, ZoneKind> {
  const out = new Map<string, ZoneKind>();
  for (const z of info.plan?.zones ?? []) if (kinds.has(z.zone)) stripOf(z.bay, z.d, BAY / 2, (x, y) => out.set(`${x},${y},${z.bay[2]}`, z.zone));
  return out;
}

/**
 * The columns a complex's doors keep free (T727, C5: from its plan, `PlanInfo.doors`, in place of the reading of the voxels of T681), storey by
 * storey as `x + y·X` of its grid: on both bays a door joins, the wall, the tile in front of the door and a body beyond (`DOOR_DEEP`), the door's
 * width and a body each side, where the plan put it along the side (`off`); and what its leaf sweeps (`OpeningRecord.arc`, T726).
 */
export function doorColumns(info: Pick<ComplexInfo, 'plan'>, X: number, Y: number): Map<number, Set<number>> {
  const out = new Map<number, Set<number>>();
  for (const door of info.plan?.doors ?? []) {
    const z = door.at[2];
    const set = out.get(z) ?? out.set(z, new Set()).get(z)!;
    const put = (x: number, y: number) => x >= 0 && y >= 0 && x < X && y < Y && set.add(x + y * X);
    const want = door.off === 'lo' ? BAY * 0.25 : door.off === 'hi' ? BAY * 0.75 : (BAY - 1) / 2;
    const u0 = Math.floor(want - DOOR_HALF), u1 = Math.ceil(want + DOOR_HALF);
    const [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][door.d];
    // The door's width and a body each side, a tile and the wall deep; in its middle, a body wide, a body deeper: who stands a tile past it.
    for (const [deep, a0, a1] of [[DOOR_DEEP, u0, u1], [DOOR_DEEP + DOOR_BODY, Math.floor(want - DOOR_BODY - 1), Math.ceil(want + DOOR_BODY + 1)]]) {
      stripOf(door.at, door.d, deep, put, a0, a1);
      stripOf([door.at[0] + dx, door.at[1] + dy, z], (door.d + 2) % 4, deep, put, a0, a1);
    }
    const a = door.opening?.arc ?? door.opening?.box;
    if (a) for (let y = a[1]; y <= a[3]; y++) for (let x = a[0]; x <= a[2]; x++) put(x, y);
  }
  return out;
}

/** Half the width a door of a plan keeps along its side, in voxels: the set's door (14 at the most, ADR-0388) and a body each side. */
const DOOR_HALF = 11;
/**
 * How deep a door of a plan keeps each bay it joins, in voxels from the line between them: the wall's layers in the bay, the tile in front
 * of the door and a body beyond it (what a body standing in that tile touches), as the reading of the voxels kept (`keepDoors`, T681).
 */
const DOOR_DEEP = BAY / 2 + 4;
/** A body's half width in voxels (`BODY_R` at 16 a tile): how much deeper the middle of a door is kept, for who stands a tile past it. */
const DOOR_BODY = 6;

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
    // The leaves of the doors standing open (T725): lifted for the furnishing, which plans on the complex as it was before them (a leaf is
    // solid, and a piece leaned on it as on a wall: in a room of one bay two pieces and a leaf closed it to the body); put back after it.
    const lifted = liftLeaves(built.grid, info);
    // Their columns, storey by storey: no piece stands there (`RoomsOf.leaf`); with what each sweeps between shut and open (T726, `arc`): a
    // door one shuts and opens moves through nothing.
    const leafAt = new Set<string>();
    for (const d of info.plan?.doors ?? []) {
      const b = d.opening?.arc ?? d.opening?.box, bz = d.opening?.into?.[2];
      if (b && bz !== undefined) for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) leafAt.add(`${x},${y},${bz}`);
    }
    // The rooms of the record (the plan's): what is furnished, and by which function.
    const furnished = furnishingRooms(info);
    // The units and the zones of the plan (T727): what the rules by unit and by zone read; the doors it keeps free.
    const units = planUnits(info);
    const zoneKinds = new Set(i.rules.flatMap((r) => (r.zone ? [r.zone] : [])));
    const zones = zoneColumns(info, zoneKinds);
    const zoneUses = new Set((info.plan?.zones ?? []).filter((z) => zoneKinds.has(z.zone)).flatMap((z) => (info.plan!.rooms[z.room]?.use ? [info.plan!.rooms[z.room].use] : [])));
    const g0 = lifted.grid;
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
    const any = i.rules.some((r) => !r.use && !r.zone);
    const wanted = new Set<RoomUse>([...i.rules.flatMap((r) => (r.use ? [r.use] : [])), ...zoneUses]);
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
    const doorsOf = info.plan ? doorColumns(info, g0.X, g0.Y) : undefined;
    for (const { b, k } of chosen) {
      own.clear();
      for (const r of info.record.bays) if (r.building === k) own.add(`${r.at[0]},${r.at[1]}`);
      // The rooms of the building a rule may take, by their bays: the crop must reach them (T646).
      const rooms = furnished.filter((r) => r.building === k && r.use && (any || wanted.has(r.use)));
      let best: { plan: ReturnType<typeof interiorPlan>; x0: number; y0: number; x1: number; y1: number; of: RoomsOf; reached: number; leaves?: VoxelGrid } | undefined;
      for (const m of CROP_MARGINS) {
        const cx0 = Math.max(0, (b.box[0] - m) * BAY), cy0 = Math.max(0, (b.box[1] - m) * BAY);
        const cx1 = Math.min(g0.X, (b.box[2] + 1 + m) * BAY), cy1 = Math.min(g0.Y, (b.box[3] + 1 + m) * BAY);
        const part = crop(g0, cx0, cy0, cx1, cy1);
        // A complex with its underground (T612) has its ground `base` voxels up the grid: the guard walks it from there. Its cellar (T683): only
        // the building's own, the layer under the street of its bays, with the earth under it solid; the rest of the underground on the crop is
        // the earth of the place (the sewers and the metro have their stairs elsewhere: the world's cellar rule would not hold there).
        if (base) underOf(part, base, over.has(k) ? (x, y) => own.has(`${Math.floor((x + cx0) / BAY)},${Math.floor((y + cy0) / BAY)}`) : () => false, solid);
        // The crop with its leaves (T725), what the guard walks: a piece that closes a way with a leaf is refused.
        const withLeaves = lifted.leaves.length ? crop(built.grid, cx0, cy0, cx1, cy1) : undefined;
        if (withLeaves && base) underOf(withLeaves, base, over.has(k) ? (x, y) => own.has(`${Math.floor((x + cx0) / BAY)},${Math.floor((y + cy0) / BAY)}`) : () => false, solid);
        // The doors of the plan on the crop (T727): the storey's columns, in the crop's.
        const W0 = cx1 - cx0;
        const doorsAt = doorsOf
          ? (z: number) => {
              if (z < base) return undefined;
              const list: number[] = [];
              for (const c of doorsOf.get(storeyAt(z)) ?? []) {
                const x = (c % g0.X) - cx0, y = Math.floor(c / g0.X) - cy0;
                if (x >= 0 && y >= 0 && x < W0 && y < cy1 - cy0) list.push(x + y * W0);
              }
              return list;
            }
          : undefined;
        const plan = interiorPlan({ grid: part, palette: built.palette, vpt, base, actions: [], seed: i.seed, ...(doorsAt ? { doorsAt } : {}) });
        yield;
        if (!furnishable(plan)) continue;
        const bayKey = (x: number, y: number) => `${Math.floor((x + cx0) / BAY)},${Math.floor((y + cy0) / BAY)}`;
        const unitOf = (x: number, y: number, z: number): UnitKind | undefined => (z < base ? units.cellar.get(k) : units.at.get(`${bayKey(x, y)},${storeyAt(z)}`));
        const of: RoomsOf = { useOf: (x, y, z) => useAt(x + cx0, y + cy0, z), storeyOf: storeyAt, keep: (x, y) => own.has(bayKey(x, y)), bayOf: (x, y) => Math.floor((x + cx0) / BAY) + 4096 * Math.floor((y + cy0) / BAY), ...(leafAt.size ? { leaf: (x: number, y: number, z: number) => leafAt.has(`${x + cx0},${y + cy0},${storeyAt(z)}`) } : {}), ...(info.plan ? { unitOf } : {}), ...(zones.size ? { zoneOf: (x: number, y: number, z: number) => (z < base ? undefined : zones.get(`${x + cx0},${y + cy0},${storeyAt(z)}`)) } : {}) };
        // The bays the walk reaches, storey by storey; a room is reached when one of its bays is.
        const bays = new Set<string>();
        const W = cx1 - cx0;
        for (const p of plan.storeys) {
          if (p.cellar) continue;
          const bz = storeyAt(p.z);
          for (const c of p.centres) bays.add(`${Math.floor(((c % W) + cx0) / BAY)},${Math.floor((Math.floor(c / W) + cy0) / BAY)},${bz}`);
        }
        const reached = rooms.filter((r) => r.bays.some(([x, y, z]) => bays.has(`${x},${y},${z}`))).length;
        if (!best || reached > best.reached) best = { plan, x0: cx0, y0: cy0, x1: cx1, y1: cy1, of, reached, ...(withLeaves ? { leaves: withLeaves } : {}) };
        // A building whose way in passes farther than the bay around it (the tower's stairs, reached across its lot) is walked on a wider crop.
        if (reached >= rooms.length || (cx0 === 0 && cy0 === 0 && cx1 === g0.X && cy1 === g0.Y)) break;
      }
      if (!best) continue;
      const { plan, x0, y0, x1, y1, of } = best;
      // The rooms over the ground first, as before (T682); then the cellar (T683), on its own (the caps of a building, `FURNISH_CAPS`, are
      // taken by the rooms above in a building of many), on the building as furnished, with the cellar's rules only.
      // The plan is the building's without the leaves (its rooms and its doors as before them); the guard walks it with them.
      const guard = best.leaves ? new InteriorGuard({ ...plan, walked: { ...plan.walked, g: { ...plan.walked.g, cells: best.leaves.cells } } }) : undefined;
      let f = yield* furnishWithRulesSteps(plan, above, pieces, hash32(i.seed, k, 5921), guard, i.stratum, of);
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
    // The leaves back (T725): each where no piece took a voxel of it; else its door stays a bare opening (`fit`), as the form says.
    putLeavesBack(lifted, cells, voxels, info);
    if (!placed) return undefined;
    // The bays of the rooms the body stood in on the complex as woven stand so with its furniture (T725, `keepStanding`): the guard of every
    // building walks its own crop, and a long shelf in a shop of neapolis took the last free row of a bay the crop's walk still reached
    // from elsewhere and the complex's did not. The pieces of such a bay go (all of them), and the walk is made again, twice at most.
    yield;
    yield* keepStanding(info, built.grid, built.palette, { X: g0.X, Y: g0.Y, Z: g0.Z, cells, alphabet }, palette, voxels, items, vpt, base, g0.cells, lifted);
    // What it gave back is in the cells and the form (the leaves left out): the grid goes, with no piece left if so.
    placed = items.length || (voxels.size ? placed : 0);
    return { grid: { X: g0.X, Y: g0.Y, Z: g0.Z, cells, alphabet }, palette, voxels, pieces: placed, refused, items };
  } catch {
    return undefined;
  }
}

/** The leaves of a complex's doors taken out of its grid (T725): the grid without them and, door by door, their voxels and what they were. */
interface Lifted {
  grid: VoxelGrid;
  leaves: Array<{ door: number; at: number[]; was: number[] }>;
}

/**
 * The leaves of the doors standing open taken out of a furnished complex's grid (T725, `OpeningRecord.box`): in the columns a leaf stands on
 * in its room (air there from the floor to the next one, but for the leaf), every voxel over the storey's slab. A copy; the grid as it was
 * when there is none.
 */
function liftLeaves(g: VoxelGrid, info: ComplexInfo): Lifted {
  const doors = info.plan?.doors ?? [];
  if (!doors.some((d) => d.opening?.box)) return { grid: g, leaves: [] };
  const cells = new Uint8Array(g.cells);
  const base = info.under?.base ?? 0, s = info.storey, XY = g.X * g.Y;
  const leaves: Lifted['leaves'] = [];
  doors.forEach((d, k) => {
    const b = d.opening?.box, bz = d.opening?.into?.[2];
    if (!b || bz === undefined) return;
    const at: number[] = [], was: number[] = [];
    for (let z = base + bz * s; z < Math.min(g.Z, base + (bz + 1) * s); z++) {
      // The storey's own slab stays (its first two rows before the stretch).
      if (Math.floor(((z - base - bz * s) * STOREY) / s) < 2) continue;
      for (let y = b[1]; y <= b[3]; y++)
        for (let x = b[0]; x <= b[2]; x++) {
          const i = x + y * g.X + z * XY;
          if (!cells[i]) continue;
          at.push(i), was.push(cells[i]);
          cells[i] = 0;
        }
    }
    if (at.length) leaves.push({ door: k, at, was });
  });
  return { grid: { ...g, cells }, leaves };
}

/** A door's leaf left out of a furnished complex (T725): the door a bare opening (`fit`), as the form says. */
function leafOut(info: ComplexInfo, door: number): void {
  const d = info.plan!.doors[door];
  const model = d.opening?.model;
  d.opening = { bare: 'fit' };
  if (info.openings && model) {
    info.openings.placed--;
    info.openings.bare++;
    info.openings.models[model] = (info.openings.models[model] ?? 1) - 1;
  }
}

/** The leaves lifted put back in the furnished cells (T725): those a piece took a voxel of stay out, their doors bare (`fit`). */
function putLeavesBack(lifted: Lifted, cells: Uint8Array, voxels: ReadonlySet<number>, info: ComplexInfo): void {
  for (const l of lifted.leaves) {
    if (l.at.some((i) => voxels.has(i))) {
      leafOut(info, l.door);
      l.at.length = 0;
      continue;
    }
    l.at.forEach((i, n) => (cells[i] = l.was[n]));
  }
}

/**
 * What a furnished complex gives back where the body stood in a bay of a room on the complex as woven and no longer does (T725): first its
 * pieces (their voxels back to `restore`, the woven grid without the leaves, out of `voxels` and `items`), then, if it is still closed, the
 * leaves of the doors of that bay, then of the bays beside it (a leaf and a piece could close a room between them: the door stays a bare
 * opening), then the pieces again; walked again after each round, `KEEP_ROUNDS` at most.
 */
function* keepStanding(info: ComplexInfo, bare: VoxelGrid, barePalette: Record<string, PaletteEntry>, g: VoxelGrid, palette: Record<string, PaletteEntry>, voxels: Set<number>, items: NonNullable<Furnished['items']>, vpt: number, base: number, restore: Uint8Array, lifted: Lifted): Steps<void> {
  const rooms = new Set<string>();
  for (const r of info.plan?.rooms ?? info.record.rooms) for (const b of r.bays) rooms.add(b.join());
  const patch = standingPatch(vpt);
  const was = standing(bare, barePalette, vpt, base, info.storey);
  for (let round = 0; round < KEEP_ROUNDS; round++) {
    yield;
    const now = standing(g, palette, vpt, base, info.storey);
    const closed = new Set([...rooms].filter((k) => (was.get(k) ?? 0) >= patch && (now.get(k) ?? 0) < patch));
    if (!closed.size) return;
    // Its pieces go first (where the furniture moved, a piece closed the way into a home the guard of its crop saw open), then the leaves of
    // the closed bay, then those of the bays beside it, then the pieces again.
    if (round % 3 === 0) {
      dropPieces(closed);
      continue;
    }
    const reach = round === 1 ? 0 : 1;
    const near = (b: readonly number[]) => [...closed].some((k) => {
      const [x, y, z] = k.split(',').map(Number);
      return z === b[2] && Math.abs(x - b[0]) <= reach && Math.abs(y - b[1]) <= reach;
    });
    for (const l of lifted.leaves) {
      const d = info.plan?.doors[l.door];
      if (!l.at.length || !d?.opening?.into || !(near(d.opening.into) || near(d.at))) continue;
      for (const i of l.at) if (!voxels.has(i)) g.cells[i] = 0;
      l.at.length = 0;
      leafOut(info, l.door);
    }
  }
  /** The pieces of the bays given taken away. */
  function dropPieces(closed: ReadonlySet<string>): void {
    const XY = g.X * g.Y;
    const storeyOf = (z: number) => Math.floor((z - base) / info.storey);
    for (let n = items.length - 1; n >= 0; n--) {
      const it = items[n];
      const k = `${Math.floor((it.box[0] + it.box[3]) / 2 / BAY)},${Math.floor((it.box[1] + it.box[4]) / 2 / BAY)},${storeyOf(it.box[2])}`;
      if (!closed.has(k)) continue;
      const at: number[] = it.cells ? [...it.cells] : [];
      if (!it.cells)
        for (let z = it.box[2]; z <= it.box[5]; z++) for (let y = it.box[1]; y <= it.box[4]; y++) for (let x = it.box[0]; x <= it.box[3]; x++) at.push(x + y * g.X + z * XY);
      for (const i of at) {
        if (!voxels.has(i)) continue;
        g.cells[i] = restore[i];
        voxels.delete(i);
      }
      items.splice(n, 1);
    }
  }
}

/** The rounds of `keepStanding`: a walk of the whole complex each. */
const KEEP_ROUNDS = 5;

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
  // The living room's sofa first (T727): a living room of one bay holds one piece, and a cupboard alone was no living room.
  { use: 'living', words: [SOFA_WORDS, /\b(credenz|madia|cupboard|dresser)/, TABLE_WORDS, CHAIR_WORDS, /\b(armad|wardrobe)/], count: 3 },
  { use: 'dining-hall', words: [/\b(tavol|table|desco|pan(c|ch)[ae]|bench)/, CHAIR_WORDS, /\b(credenz|madia|cupboard)/, /\b(banco|bancone|counter)\b/], count: 3 },
  { use: 'tavern', words: [/\b(bancone|banco|counter)\b/, BARRELS, /\b(tavol|table)/], count: 3 },
  { use: 'bar', words: [/\b(bancone|banco|counter)\b/, BARRELS, /\b(tavol|table)/], count: 2 },
  { use: 'saloon', words: [/\b(bancone|banco|counter)\b/, BARRELS, /\b(tavol|table)/], count: 3 },
  { use: 'shop', words: [/\b(bancone|banco|counter)\b/, /\b(bancarell|stall|vetrin|scaffal|shelf)/, /\b(cassa|crate)\b/], count: 2 },
  { use: 'storeroom', words: [BARRELS, /\b(cassa|casse|crate|furniture)\b/, /\b(scaffal|shelf|rastrellier|rack)/], count: 3 },
  // The functions the plan gives since T727 (C5): the bathroom, the fitting rooms, the vending machines. The garage stays free for its
  // vehicle, the common hall is a passage.
  { use: 'bathroom', words: [BATH_WORDS], count: 1 },
  { use: 'fitting', words: [FITTING_WORDS], count: 2 },
  { use: 'vending', words: [VENDING_WORDS, SHELF_WORDS], count: 2 },
];

/**
 * The furniture of each zone (T727, catena § 4.6): the fitting booths, the till's counter and register, a vending machine, the stove and the
 * cupboard of a corner where one cooks, the wardrobe or the shelf of a closet. A zone of any room (the rule names no function).
 */
const SEED_ZONES: ReadonlyArray<{ zone: ZoneKind; words: readonly RegExp[]; count: number }> = [
  { zone: 'fitting', words: [FITTING_WORDS], count: 2 },
  { zone: 'till', words: [TILL_WORDS, COUNTER_WORDS], count: 1 },
  { zone: 'vending', words: [VENDING_WORDS], count: 1 },
  { zone: 'kitchenette', words: [STOVE_WORDS, CUPBOARD_WORDS], count: 2 },
  { zone: 'closet', words: [WARDROBE_WORDS, SHELF_WORDS], count: 1 },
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
  // The zones (T727): the first piece of each of their words first, as the rooms'.
  for (const z of SEED_ZONES) {
    const byWord = z.words.map((w) => list.filter((p) => w.test(p.text)).map((p) => p.id));
    const furniture: string[] = [];
    for (let n = 0; byWord.some((ids) => n < ids.length); n++) for (const ids of byWord) if (n < ids.length && !furniture.includes(ids[n])) furniture.push(ids[n]);
    if (furniture.length) rules.push({ zone: z.zone, furniture: furniture.slice(0, INTERIOR_LIMITS.furniture), count: z.count });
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

/**
 * The rules of a function with what it must have (T711), each a new rule only where something was added. A part of a model (`part-*`) a rule
 * names is no thing for a room (T727: the Scenografo of the run 4 put the lids of a test cupboard in every bathroom of neapolis's block): it
 * goes where the rule names something else. The piece of a function the plan gives since T727 (the bath, the booth, the vending machine,
 * `FurnitureKind.used`) comes first: in a room of one bay one piece stands, and it is that one; the table and the chair after the rule's own.
 */
function completed(rules: readonly InteriorRule[], catalogue: readonly CataloguedPiece[], name: ReadonlyMap<string, string>): InteriorRule[] {
  return rules.map((rule) => {
    const essential = rule.use && rule.room !== 'cellar' ? ESSENTIAL_FURNITURE[rule.use] ?? [] : [];
    const things = rule.furniture.filter((id) => !id.startsWith('part-'));
    let furniture = things.length && things.length < rule.furniture.length ? things : rule.furniture;
    let count = rule.count;
    for (const key of essential) {
      const kind = furnitureKind(key);
      if (!kind || furniture.length >= INTERIOR_LIMITS.furniture || furniture.some((id) => isKind(kind, { id, name: name.get(id) ?? id }))) continue;
      const piece = catalogue.find((p) => isKind(kind, p));
      if (!piece) continue;
      furniture = kind.used ? [piece.id, ...furniture] : [...furniture, piece.id];
      count = Math.min(INTERIOR_LIMITS.count, count + 1);
    }
    return furniture === rule.furniture ? rule : { ...rule, furniture, count };
  });
}
