// The cellar as large as its house (T683, ADR-0368). In the run 4 of the beta the cellars of every universe were small and bare: the Sculptor's
// part (`part-cellar`) digs under the rooms it marks, 3-6 tiles² under a house of 12-23, and the room beside its stair, kept free for whoever
// comes down (`interiorPlan`), was all the room there was: no piece of the Scenografo's ever stood there. Three rules of the kernel:
//
//   - **the cellar under the whole house** (`widenCellar`): after a building's program, where its cellar holds, the kernel digs the rest of
//     the covered floor of its ground storey down to the cellar's floor, with the cellar's own floor and walls (their letters, two voxels of
//     wall under the house's outer walls), opening the walls of the old cellar toward it: one room the stair reaches all of (rule 10), checked
//     by the world's cellar rule (`groundOfForm`: every floor under the ground reached from the ground storey), or the cellar stays as it was;
//   - **the kernel's cellar rule** (`cellarSeedRule`): a building with a cellar the Scenografo has not furnished (no rule names the cellar, or
//     it has no interior at all) takes one rule for it from the library's furniture, by the words of their ids and names: the barrels, the
//     shelves and racks, the crates, the tools, the pantry; in a world of the void the storeroom first (crates, lockers, racks, drums);
//   - **the way down to it** (`houseCellar`, T820, ADR-0442): what the program left, `widenCellar` on it, and where a body still does not go down
//     from the door the kernel opens the way: the old walls beside the stair's foot, a doorway in a dividing wall, the stair moved where one
//     arrives. After the program and before the Sculptor's checks, the validator and the world, which read the same house.
//
// Everything is a function of the building and the library: no draw, the same voxels on every machine (rule 4 of the forms, ADR-0108).

import type { Grid3, PaletteEntry } from '../mj/engine';
import { colorTable, type VoxelGrid } from '../mj/mesh';
import type { MjxClip } from '../mj/model';
import { act } from '../mj/run';
import { CLOSED_ROOM } from '../mj/check';
import { partVoxels } from '../mj/classes';
import { BODY_R, cellarStoreys, groundOfForm, habitablePartsOf, headroomAbove, holesOf, largestSquare, stepOf, storeysOf, walkIn, type Walked } from './forms';
import type { InteriorRule } from './furnish';
import { roomsReached, type GroundRoom } from './interior';

/** What the kernel makes of a cellar, in the key of every form with one (`formKey`): raised when it changes, so a form kept before is made again. */
export const CELLAR_RULE = 2;

/** Voxels of the cellar's wall the kernel digs around the cellar it widens: under the house's outer wall (two thick, as `part-cellar`'s). */
export const CELLAR_WALL = 2;

/** The most common of some letters, the smaller code on a tie; 0 if none. */
function mostOf(count: Map<number, number>): number {
  let best = 0, n = 0;
  for (const [c, k] of count) if (k > n || (k === n && c < best)) [best, n] = [c, k];
  return best;
}

const add = (count: Map<number, number>, k: number) => count.set(k, (count.get(k) ?? 0) + 1);

/** What the kernel did to a cellar: its floor a body stands on before and after, in tiles² of voxel columns. */
export interface WidenedCellar {
  grid: VoxelGrid;
  /** Columns of the cellar's room before (air over its floor, under the ground), tiles². */
  before: number;
  after: number;
}

/** A program's cellar as the kernel reads it: its room, its walls, its stair (what is neither), the height of its floor and its letters. */
interface CellarRead {
  hole: Uint8Array;
  room: Uint8Array;
  wallCol: Uint8Array;
  /** Columns of the room. */
  size: number;
  /** The height a body stands at on its floor. */
  zf: number;
  floor: number;
  wall: number;
}

/**
 * The cellar's room: the air of the columns with something under the ground, over their floor; its floor's height (the most common), the letter
 * of its floor (the most common under it) and of its walls (the most common of the columns solid from the floor to the ground).
 */
function readCellar(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base: number): CellarRead | undefined {
  const { X, Y } = g;
  const XY = X * Y;
  const hole = holesOf(g, palette, base);
  if (!hole) return undefined;
  const seen = colorTable(g.alphabet, palette);
  const at = (i: number, z: number) => g.cells[i + z * XY];
  const head = Math.ceil(0.7 * vpt);
  // The floor of the old room: per column of the hole, the lowest air over a solid under the ground; the most common height.
  const heights = new Map<number, number>();
  for (let i = 0; i < XY; i++) {
    if (!hole[i]) continue;
    for (let z = 1; z < base; z++)
      if (!at(i, z) && seen[at(i, z - 1)]) {
        add(heights, z);
        break;
      }
  }
  const zf = mostOf(heights);
  if (!(zf >= 1) || base - zf < head) return undefined;
  // The room: the columns of the hole with air from the floor up to a body's head; the floor's letter under them.
  const room = new Uint8Array(XY);
  const wallCol = new Uint8Array(XY);
  const floors = new Map<number, number>();
  const walls = new Map<number, number>();
  let size = 0;
  for (let i = 0; i < XY; i++) {
    if (!hole[i]) continue;
    let open = seen[at(i, zf - 1)] !== null;
    for (let z = zf; z < zf + head && open; z++) if (at(i, z)) open = false;
    if (open) {
      room[i] = 1;
      size++;
      add(floors, at(i, zf - 1));
      continue;
    }
    // A wall: solid with a colour from the floor to the ground.
    let wall = true;
    for (let z = zf; z < base && wall; z++) if (!seen[at(i, z)]) wall = false;
    if (wall) {
      wallCol[i] = 1;
      add(walls, at(i, zf + 1));
    }
  }
  const floor = mostOf(floors), wall = mostOf(walls) || floor;
  return size && floor ? { hole, room, wallCol, size, zf, floor, wall } : undefined;
}

/**
 * The columns of the house a cellar goes under: the cellar's own and those whose voxel on the soil's layer has a colour with the doors open
 * (`actions`: a doorway over the cellar would be its stairwell, `rampBlocks`) and something with a colour over it past a body's head, within
 * the walls: not reached from the grid's edge through the air a voxel over the soil with the doors shut (a garden under the trees, a covered
 * porch are outside; a house with a doorway and no door is all reached, and then the covered floor is the house).
 */
function houseOver(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base: number, { hole, room }: Pick<CellarRead, 'hole' | 'room'>, actions: readonly MjxClip[], seed: number): Uint8Array {
  const { X, Y, Z } = g;
  const XY = X * Y;
  const seen = colorTable(g.alphabet, palette);
  const at = (i: number, z: number) => g.cells[i + z * XY];
  const head = Math.ceil(0.7 * vpt);
  const clip = actions.find((a) => /^(open|apr)/i.test(a.name));
  let open = g;
  if (clip) {
    const copy: Grid3 = { ...g, cells: new Uint8Array(g.cells), alphabet: [...g.alphabet], log: [], epoch: 0 };
    act(copy, clip, seed);
    open = copy;
  }
  const openSeen = open === g ? seen : colorTable(open.alphabet, palette);
  const covered = new Uint8Array(XY);
  for (let i = 0; i < XY; i++) {
    if (hole[i] || !seen[at(i, base)] || !openSeen[open.cells[i + base * XY]]) continue;
    for (let z = base + head; z < Z; z++)
      if (seen[at(i, z)]) {
        covered[i] = 1;
        break;
      }
  }
  // Outside: what the air a voxel over the soil reaches from the grid's edge, the doors shut.
  const outside = new Uint8Array(XY);
  const feet = base + 1 < Z ? base + 1 : base;
  const flood: number[] = [];
  for (let i = 0; i < XY; i++) {
    const x = i % X, y = Math.floor(i / X);
    if ((x === 0 || y === 0 || x === X - 1 || y === Y - 1) && !at(i, feet)) (outside[i] = 1), flood.push(i);
  }
  for (let q = 0; q < flood.length; q++) {
    const i = flood[q], x = i % X;
    for (const j of [x > 0 ? i - 1 : -1, x < X - 1 ? i + 1 : -1, i - X, i + X]) if (j >= 0 && j < XY && !outside[j] && !at(j, feet)) (outside[j] = 1), flood.push(j);
  }
  // The walls close the house when some of the old room is under what the air outside does not reach.
  let closed = false;
  for (let i = 0; i < XY && !closed; i++) if (room[i] && !outside[i]) closed = true;
  const house = new Uint8Array(XY);
  for (let i = 0; i < XY; i++) if (hole[i] || (covered[i] && (!closed || !outside[i]))) house[i] = 1;
  return house;
}

/** The cellar to be: the house `CELLAR_WALL` voxels in from its edge (the grid's edge is an edge), the part joined to the old room. */
function cellarUnder(house: Uint8Array, room: Uint8Array, X: number, Y: number): Uint8Array {
  const XY = X * Y;
  const w = CELLAR_WALL;
  const inside = new Uint8Array(XY);
  for (let y = w; y < Y - w; y++)
    for (let x = w; x < X - w; x++) {
      let all = true;
      for (let dy = -w; dy <= w && all; dy++) for (let dx = -w; dx <= w && all; dx++) if (!house[x + dx + (y + dy) * X]) all = false;
      if (all) inside[x + y * X] = 1;
    }
  const cellar = new Uint8Array(XY);
  const queue: number[] = [];
  for (let i = 0; i < XY; i++) if (room[i] && inside[i]) (cellar[i] = 1), queue.push(i);
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], x = i % X;
    for (const j of [x > 0 ? i - 1 : -1, x < X - 1 ? i + 1 : -1, i - X, i + X])
      if (j >= 0 && j < XY && inside[j] && !cellar[j]) (cellar[j] = 1), queue.push(j);
  }
  return cellar;
}

/**
 * Which of the old walls stay beside the stair: those it leans on all along it (a stair in the middle of the room keeps the floor free on both
 * its sides, `interiorPlan`, and the furniture would find no wall); those beside its treads only, its foot open (T820: a cellar as wide as its
 * stair has nowhere else to go from its foot); none.
 */
type Leans = 'stair' | 'treads' | 'none';

/**
 * Digs the cellar: air from the floor to the ground where there was earth (with nothing seen: a hidden letter of the program goes too) or the old
 * wall, the floor and the solid under it where there was earth, and `CELLAR_WALL` voxels of wall around it, from the bottom to the ground, where
 * there was earth (the old cellar's columns stay: its walls, its stair and its stairwell). What stands in the cellar stays.
 */
function dig(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base: number, read: CellarRead, cellar: Uint8Array, lean: Leans): VoxelGrid {
  const { X, Y, Z } = g;
  const XY = X * Y;
  const w = CELLAR_WALL;
  const { hole, room, wallCol, zf, floor, wall } = read;
  const seen = colorTable(g.alphabet, palette);
  const foot = zf + 2 * stepOf(vpt);
  const stairCol = (i: number) => hole[i] && !room[i] && !wallCol[i] && (lean === 'stair' || !!g.cells[i + foot * XY]);
  const leans = new Uint8Array(XY);
  if (lean !== 'none')
    for (let i = 0; i < XY; i++) {
      if (!wallCol[i]) continue;
      const x = i % X, y = Math.floor(i / X);
      for (let dy = -w; dy <= w && !leans[i]; dy++)
        for (let dx = -w; dx <= w && !leans[i]; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < X && ny < Y && stairCol(nx + ny * X)) leans[i] = 1;
        }
    }
  const cells = new Uint8Array(g.cells);
  for (let i = 0; i < XY; i++) {
    if (!cellar[i] || room[i]) continue;
    const fresh = !hole[i];
    for (let z = 0; z < zf; z++) if (fresh ? !seen[cells[i + z * XY]] : !cells[i + z * XY]) cells[i + z * XY] = floor;
    for (let z = zf; z < base; z++) if (fresh ? !seen[cells[i + z * XY]] : wallCol[i] && !leans[i] && cells[i + z * XY] === wall) cells[i + z * XY] = 0;
  }
  for (let y = 0; y < Y; y++)
    for (let x = 0; x < X; x++) {
      const i = x + y * X;
      if (cellar[i] || hole[i]) continue;
      let near = false;
      for (let dy = -w; dy <= w && !near; dy++)
        for (let dx = -w; dx <= w && !near; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < X && ny < Y && cellar[nx + ny * X]) near = true;
        }
      if (!near) continue;
      for (let z = 0; z < base; z++) if (!seen[cells[i + z * XY]]) cells[i + z * XY] = wall;
    }
  return { X, Y, Z, cells, alphabet: g.alphabet };
}

/** The storeys over the ground of a walk (a cellar widened may become large enough to count as one, `storeysOf`), as one text. */
const over = (w: Walked, base: number, vpt: number) => storeysOf(w, vpt).filter((z) => z >= base - stepOf(vpt)).join();

/** What `widenCellar` tried: the cellar, the walk on it and the one on the building as its program left it. */
interface Tried extends WidenedCellar {
  walk: Walked;
}

function widen(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base: number, actions: readonly MjxClip[], seed: number, leans: readonly Leans[], walked: () => Walked): Tried | undefined {
  if (!(base > 1) || base >= g.Z || !(vpt > 0)) return undefined;
  // The cellar must hold as the program made it: one that does not is not a cellar the world keeps (the model enters without it, T417).
  if (!holesOf(g, palette, base) || !groundOfForm(g, palette, vpt, base).hole) return undefined;
  const read = readCellar(g, palette, vpt, base);
  if (!read) return undefined;
  const cellar = cellarUnder(houseOver(g, palette, vpt, base, read, actions, seed), read.room, g.X, g.Y);
  let grown = 0;
  for (let i = 0; i < cellar.length; i++) if (cellar[i] && !read.room[i]) grown++;
  if (!grown) return undefined;
  for (const lean of leans) {
    const grid = dig(g, palette, vpt, base, read, cellar, lean);
    // The world's cellar rule on the cellar widened: it still holds (every floor under the ground reached from the ground storey), and the
    // kernel's walk finds the same storeys over the ground (a doorway over the cellar would have closed the way in), and a body reaches the cellar.
    if (!groundOfForm(grid, palette, vpt, base).hole) continue;
    const walk = walkIn(grid, palette, vpt, base, actions, seed);
    if (over(walk, base, vpt) !== over(walked(), base, vpt) || !cellarStoreys(walk, base, vpt).length) continue;
    const t = vpt * vpt;
    return { grid, walk, before: +(read.size / t).toFixed(2), after: +((read.size + grown) / t).toFixed(2) };
  }
  return undefined;
}

/**
 * The cellar of a building widened under the covered floor of its ground storey (T683), or undefined where there is nothing to widen or the
 * cellar would not hold. `base` voxels of the grid are under the ground (`Form.base`). What it reads of the building: the cellar
 * (`readCellar`), the house over it (`houseOver`) and the cellar to be (`cellarUnder`); what it writes, `dig`. A cellar that would not hold,
 * would change the storeys a body reaches (the kernel's walk, `walkIn`) or would not grow is left as it was.
 */
export function widenCellar(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base: number, actions: readonly MjxClip[] = [], seed = 1): WidenedCellar | undefined {
  const made = widen(g, palette, vpt, base, actions, seed, ['stair'], () => walkIn(g, palette, vpt, base, actions, seed));
  return made && { grid: made.grid, before: made.before, after: made.after };
}

// ---------------------------------------------------------------- the way down

/** What the kernel did so that a body goes down from the door: the old walls beside the stair's foot, a doorway in a dividing wall, a stair of its own. */
export type CellarWay = 'foot' | 'door' | 'stair';

export interface HouseCellar {
  grid: VoxelGrid;
  /** Absent where the program's own way holds (the cellar only widened). */
  way?: CellarWay;
}

/** Half a body in voxels, the column of its middle counted apart (`rampBlocks` reads a square around it). */
const halfOf = (vpt: number) => Math.ceil(BODY_R * vpt);

/** The treads of the kernel's stair, how long and how wide: 5 and 10 at 16 voxels a tile, as `part-cellar`'s; the body always has room on them. */
const stairOf = (vpt: number) => ({ tread: Math.max(halfOf(vpt) + 1, Math.round((5 * vpt) / 16)), wide: Math.max(2 * halfOf(vpt) + 2, Math.round((5 * vpt) / 8)) });

/**
 * What a stair of the kernel's wants, voxels: the free floor of the ground storey (its stairwell, four treads, and a body past its top) by its width,
 * and how long the cellar under it is (a body at its foot and all its treads) for a cellar `base` voxels deep.
 */
export const cellarSeat = (vpt: number, base: number): { floor: number; wide: number; under: number } => {
  const { tread, wide } = stairOf(vpt), body = 2 * halfOf(vpt) + 1;
  return { floor: 4 * tread + body, wide, under: (Math.ceil(base / stepOf(vpt)) - 1) * tread + body };
};

/** The most seats of the stair the kernel walks (T820): each is a walk of the whole house. */
const SEATS_WALKED = 6;
/** The most seats it looks at on the ground storey's plan alone, the ones that take less floor first. */
const SEATS_SEEN = 400;
/** The most of the ground storey's floor a stairwell may cut off without a walk telling (slivers between it and a wall), tiles². */
const SLIVER = 0.25;

/** What the kernel wants of a house with its cellar, on one walk: the cellar reached, the storeys, the widest room, the rooms nobody gets into. */
interface HouseRead {
  walk: Walked;
  cellar: boolean;
  storeys: number[];
  room: number;
  shut: GroundRoom[];
}

/** The same storeys, a voxel or two apart: a floor of bare earth beside one of boards is one storey, and which of the two is wider may change. */
const sameStoreys = (a: readonly number[], b: readonly number[], vpt: number) => a.length === b.length && a.every((z, k) => Math.abs(z - b[k]) <= stepOf(vpt));

function readHouse(walk: Walked, vpt: number, base: number): HouseRead {
  const parts = habitablePartsOf(walk, vpt, partVoxels(vpt).storey.clear, base);
  return {
    walk,
    cellar: parts.cellar.length > 0,
    storeys: parts.storeys,
    room: Math.max(0, ...parts.rooms.map((r) => r.room)),
    shut: roomsReached(walk, vpt, base).rooms.filter((r) => !r.reached && r.area >= CLOSED_ROOM),
  };
}

/**
 * The cellar of a house as the world makes it (T820): what `widenCellar` digs and, where a body still does not go down from the door or the
 * stairwell took a room from the house, the way the kernel opens, after the program and before anyone looks at it: the Sculptor's checks, the
 * validator and the world read the same house. The program's own way first, always: a house whose cellar is reached, with a room as large as a
 * room must be and no room its stairwell shut, stays voxel by voxel what `widenCellar` made. Then, the first that holds:
 *   1. the old walls beside the foot of the program's stair go (`Leans`): the cellar as wide as its stair had no floor to stand on;
 *   2. a doorway through the inner wall between the rooms the door reaches and the one the stair comes up in (`doorway`);
 *   3. the stair moved where one arrives (`seatStair`): the program's stairwell gets its floor back, and the kernel lays a stair of the same
 *      measures along the walls, where it takes the least floor.
 * What it makes holds the world's cellar rule, reaches the storeys the house has without a cellar, leaves a room and shuts none; a cellar nothing
 * opens is what `widenCellar` left, and goes back to the Sculptor. A function of the building: no draw, the same at every seed.
 */
export function houseCellar(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base: number, actions: readonly MjxClip[] = [], seed = 1): HouseCellar | undefined {
  if (!(base > 1) || base >= g.Z || !(vpt > 0) || !holesOf(g, palette, base)) return undefined;
  const walkOn = (grid: VoxelGrid) => walkIn(grid, palette, vpt, base, actions, seed);
  let own: Walked | undefined;
  const wide = widen(g, palette, vpt, base, actions, seed, ['stair'], () => (own ??= walkOn(g)));
  const made: HouseCellar | undefined = wide && { grid: wide.grid };
  const now = readHouse(wide?.walk ?? (own ??= walkOn(g)), vpt, base);
  const least = partVoxels(vpt).room.side;
  if (now.cellar && now.room >= least && !now.shut.length) return made;
  // What the house is without its cellar: the storeys and the rooms its way must leave.
  const read = readCellar(g, palette, vpt, base);
  const plug = read && plugged(g, palette, vpt, base, read, actions, seed);
  if (!read || !plug) return made;
  const bare = readHouse(plug.walk, vpt, base);
  const better = (h: HouseRead, floor = bare) => h.cellar && sameStoreys(h.storeys, floor.storeys, vpt) && h.room >= Math.min(least, floor.room) && h.shut.length <= floor.shut.length;
  if (better(now)) return made;
  // 1. The foot of the stair open.
  if (!now.cellar) {
    const foot = widen(g, palette, vpt, base, actions, seed, ['treads', 'none'], () => (own ??= walkOn(g)));
    if (foot && better(readHouse(foot.walk, vpt, base))) return { grid: foot.grid, way: 'foot' };
  }
  // 2. A doorway to the room over the cellar nobody gets into; the program's stair as it is, or its foot open.
  let house = plug.grid, floor = bare;
  const shut = bare.shut.filter((r) => r.cells.some(([i]) => read.hole[i]));
  const cut = shut.length ? doorway(plug.grid, palette, vpt, bare, shut) : undefined;
  if (cut) {
    const without = (grid: VoxelGrid): VoxelGrid => {
      const cells = new Uint8Array(grid.cells);
      for (const c of cut) cells[c] = 0;
      return { X: grid.X, Y: grid.Y, Z: grid.Z, cells, alphabet: grid.alphabet };
    };
    const open = without(plug.grid);
    const entered = readHouse(walkOn(open), vpt, base);
    if (entered.shut.length < bare.shut.length) {
      const through = without(g);
      let walked: Walked | undefined;
      const w = widen(through, palette, vpt, base, actions, seed, ['stair', 'treads', 'none'], () => (walked ??= walkOn(through)));
      if (w && better(readHouse(w.walk, vpt, base), entered)) return { grid: w.grid, way: 'door' };
      house = open;
      floor = entered;
    }
  }
  // 3. The stair where one arrives.
  for (const grid of seatStair(house, palette, vpt, base, read, plug, floor))
    if (groundOfForm(grid, palette, vpt, base).hole && better(readHouse(walkOn(grid), vpt, base), floor)) return { grid, way: 'stair' };
  return made;
}

/** The house with its program's cellar dug under all of it, no stair in it and the ground storey's floor whole over it. */
interface Plugged {
  grid: VoxelGrid;
  walk: Walked;
  /** The columns of the cellar. */
  cellar: Uint8Array;
  /** The height a body stands at on the ground storey. */
  ztop: number;
  /** The letter of the program's stair. */
  stair: number;
}

function plugged(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base: number, read: CellarRead, actions: readonly MjxClip[], seed: number): Plugged | undefined {
  const { X, Y, Z } = g;
  const XY = X * Y;
  const step = stepOf(vpt);
  const seen = colorTable(g.alphabet, palette);
  const { hole, room, wallCol, zf, floor, wall } = read;
  // The ground storey's floor: the height most of the house's covered floor has within a step of the soil, and its letter.
  const house = houseOver(g, palette, vpt, base, read, actions, seed);
  const tops = new Map<number, number>();
  const letters = new Map<number, number>();
  const topAt = (i: number) => {
    let z = base - 1;
    while (z + 1 < Z && seen[g.cells[i + (z + 1) * XY]]) z++;
    return seen[g.cells[i + z * XY]] ? z + 1 : base;
  };
  for (let i = 0; i < XY; i++) {
    if (!house[i] || hole[i]) continue;
    const z = topAt(i);
    if (z > base + step) continue;
    add(tops, z);
    if (z > base) add(letters, g.cells[i + (z - 1) * XY]);
  }
  for (let i = 0; i < XY && !tops.size; i++) if (hole[i] && topAt(i) > base && topAt(i) <= base + step) add(tops, topAt(i)), add(letters, g.cells[i + (topAt(i) - 1) * XY]);
  const ztop = tops.size ? mostOf(tops) : base;
  const boards = mostOf(letters) || floor;
  // The stair: the letter most of what stands in the cellar is of, neither its walls nor its floor.
  const steps = new Map<number, number>();
  for (let i = 0; i < XY; i++) if (hole[i] && !room[i] && !wallCol[i]) for (let z = zf; z < base; z++) if (seen[g.cells[i + z * XY]] && g.cells[i + z * XY] !== wall && g.cells[i + z * XY] !== floor) add(steps, g.cells[i + z * XY]);
  const stair = mostOf(steps) || floor;
  // The stair goes, up to the floor in its stairwell; the cellar is dug under all the house; then the floor closes over it.
  const cells = new Uint8Array(g.cells);
  const well = (i: number, but = -1) => {
    for (let z = Math.max(0, base - step); z <= Math.min(Z - 1, ztop); z++) if (seen[cells[i + z * XY]] && cells[i + z * XY] !== but) return false;
    return true;
  };
  for (let i = 0; i < XY; i++) if (hole[i] && !wallCol[i]) for (let z = zf, to = well(i, stair) ? ztop : base; z < to; z++) if (cells[i + z * XY] === stair) cells[i + z * XY] = 0;
  const bared: VoxelGrid = { X, Y, Z, cells, alphabet: g.alphabet };
  const whole = readCellar(bared, palette, vpt, base);
  if (!whole) return undefined;
  const cellar = cellarUnder(house, whole.room, X, Y);
  const grid = dig(bared, palette, vpt, base, whole, cellar, 'none');
  cells.set(grid.cells);
  for (let i = 0; i < XY; i++) {
    if (whole.room[i]) cellar[i] = 1;
    if (cellar[i] && well(i)) for (let z = Math.min(base, ztop - 1); z < ztop; z++) grid.cells[i + z * XY] = boards;
  }
  return { grid, walk: walkIn(grid, palette, vpt, base, actions, seed), cellar, ztop, stair };
}

/**
 * The voxels of a doorway from the floor the door reaches to a room it does not (T820): straight through the thinnest inner wall between them, as
 * wide as the doors of the plans (three cells of five voxels) or as a door must be at least, with wall over it, in the middle of the longest stretch
 * that takes one. A window, a shelf or a stair in the way is no wall. Undefined where no wall takes it.
 */
function doorway(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, house: HouseRead, shut: readonly GroundRoom[]): number[] | undefined {
  const { X, Y, Z } = g;
  const XY = X * Y;
  const seen = colorTable(g.alphabet, palette);
  const door = partVoxels(vpt).door;
  const half = halfOf(vpt);
  for (const target of shut)
    for (const width of [Math.max(door.width, Math.round((15 * vpt) / 16)), door.width]) {
      const side = Math.floor(width / 2);
      const zs = new Map<number, number>();
      for (const [, z] of target.cells) add(zs, z);
      const z0 = mostOf(zs);
      const there = new Uint8Array(XY);
      for (const [i, z] of target.cells) if (Math.abs(z - z0) <= 1) there[i] = 1;
      const here = new Uint8Array(XY);
      for (const c of house.walk.celle) if (Math.abs(c.z - z0) <= 1 && headroomAbove(house.walk.levels, c.x + c.y * X, c.z) !== undefined) here[c.x + c.y * X] = 1;
      // A column of wall from the floor to over the door (1), of air a person passes in (0), or something else (-1): only the first is cut.
      const tall = Math.ceil(1.5 * vpt);
      const kind = (i: number) => {
        let first = Z;
        for (let z = z0; z <= z0 + door.height && z < Z; z++) if (!!seen[g.cells[i + z * XY]] !== !!seen[g.cells[i + z0 * XY]] && first === Z) first = z;
        return seen[g.cells[i + z0 * XY]] ? (first > z0 + door.height ? 1 : -1) : first >= z0 + tall ? 0 : -1;
      };
      let best: { cut: number[]; thick: number; run: number } | undefined;
      for (const alongX of [true, false]) {
        const [U, V] = alongX ? [X, Y] : [Y, X];
        const idx = (u: number, v: number) => (alongX ? u + v * X : v + u * X);
        const runs = new Map<number, number[]>();
        for (let v = side; v < V - side; v++)
          for (let u = 0; u < U; u++) {
            const a = idx(u, v);
            if (!here[a] && !there[a]) continue;
            let e = u + 1;
            while (e < U && !here[idx(e, v)] && !there[idx(e, v)]) e++;
            if (e >= U || e - u - 1 > 2 * half + door.width) continue;
            if (here[a] ? !there[idx(e, v)] : !here[idx(e, v)]) continue;
            let walls = 0, ok = true;
            for (let k = -side; k <= side && ok; k++)
              for (let q = u + 1; q < e && ok; q++) {
                const c = kind(idx(q, v + k));
                if (c < 0) ok = false;
                else if (c && k === 0) walls++;
              }
            if (ok && walls) (runs.get(u * 4096 + e) ?? runs.set(u * 4096 + e, []).get(u * 4096 + e)!).push(v);
          }
        for (const [key, vs] of [...runs].sort((a, b) => a[0] - b[0])) {
          const u = Math.floor(key / 4096), e = key % 4096;
          for (let s = 0; s < vs.length; ) {
            let t = s;
            while (t + 1 < vs.length && vs[t + 1] === vs[t] + 1) t++;
            const v = vs[(s + t) >> 1], run = t - s + 1;
            s = t + 1;
            if (best && (e - u > best.thick || (e - u === best.thick && run <= best.run))) continue;
            const cut: number[] = [];
            for (let k = -side; k <= side; k++) for (let q = u + 1; q < e; q++) if (kind(idx(q, v + k)) === 1) for (let z = z0; z < z0 + door.height; z++) cut.push(idx(q, v + k) + z * XY);
            best = { cut, thick: e - u, run };
          }
        }
      }
      if (best) return best.cut;
    }
  return undefined;
}

/**
 * The houses with a stair of the kernel's down to the cellar (T820), the ones that take less floor of the ground storey first, `SEATS_WALKED` at
 * most: treads of 5 and risers of 3 at 16 voxels a tile, as `part-cellar`'s (over a cellar a body wants a floor within a step on every column under
 * it), solid under them, from a landing on the cellar's floor to one on the ground storey's, the floor open over the treads a body's head would
 * meet it from. A seat has the cellar's air under it, the ground storey's free floor over its stairwell and past its top, on what the door
 * reaches, and cuts off nothing a body stands on.
 */
function* seatStair(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base: number, read: CellarRead, plug: Plugged, house: HouseRead): Generator<VoxelGrid> {
  const { X, Y, Z } = g;
  const XY = X * Y;
  const { zf } = read;
  const { ztop, stair, cellar } = plug;
  const seen = colorTable(g.alphabet, palette);
  const step = stepOf(vpt), head = Math.ceil(0.7 * vpt), half = halfOf(vpt), body = 2 * half + 1;
  const { tread, wide } = stairOf(vpt);
  const n = Math.ceil((ztop - zf) / step) - 1;
  if (n < 1) return;
  const under = Math.min(base, ztop - 1);
  // The first tread the floor opens over: a head higher than the slab's underside.
  let first = 1;
  while (first < n && under - (zf + first * step) >= head) first++;
  const long = n * tread, well = (n - first + 1) * tread;
  // Where the ground storey is walked, and the outside with it.
  const ground = new Uint8Array(XY);
  for (const c of house.walk.celle) if (Math.abs(c.z - base) <= step) ground[c.x + c.y * X] = 1;
  const inside = (i: number) => ground[i] && headroomAbove(house.walk.levels, i, ztop) !== undefined;
  // Per column: the cellar's air, whole, and the ground storey's floor with a body's air over it.
  const air = new Uint8Array(XY), free = new Uint8Array(XY);
  for (let i = 0; i < XY; i++) {
    air[i] = cellar[i] && seen[g.cells[i + (zf - 1) * XY]] ? 1 : 0;
    for (let z = zf; z < under && air[i]; z++) if (seen[g.cells[i + z * XY]]) air[i] = 0;
    free[i] = seen[g.cells[i + (ztop - 1) * XY]] ? 1 : 0;
    for (let z = ztop; z < Math.min(Z, ztop + head) && free[i]; z++) if (seen[g.cells[i + z * XY]]) free[i] = 0;
  }
  const sums = (m: ArrayLike<number>) => {
    const s = new Uint32Array((X + 1) * (Y + 1));
    for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) s[x + 1 + (y + 1) * (X + 1)] = s[x + (y + 1) * (X + 1)] + s[x + 1 + y * (X + 1)] - s[x + y * (X + 1)] + (m[x + y * X] ? 1 : 0);
    return (x0: number, y0: number, x1: number, y1: number) => {
      const [a, b, c, d] = [Math.max(0, x0), Math.max(0, y0), Math.min(X, x1), Math.min(Y, y1)];
      return c > a && d > b ? s[c + d * (X + 1)] - s[a + d * (X + 1)] - s[c + b * (X + 1)] + s[a + b * (X + 1)] : 0;
    };
  };
  const covered = Uint8Array.from(ground, (_, i) => (inside(i) ? 1 : 0));
  // The feet of the stairs that go up from it, each a piece: a body still walks onto every one.
  const up = new Set<number>();
  const above = new Set(house.walk.celle.filter((c) => c.z > base + step && c.z <= base + 2 * step).map((c) => c.x + c.y * X));
  for (const j of above) for (const i of [j % X > 0 ? j - 1 : -1, j % X < X - 1 ? j + 1 : -1, j - X, j + X]) if (i >= 0 && i < XY && ground[i]) up.add(i);
  const feet: number[][] = [];
  for (const s of up) {
    if (!up.delete(s)) continue;
    const piece = [s];
    for (const i of piece) for (const j of [i - 1, i + 1, i - X, i + X, i - X - 1, i - X + 1, i + X - 1, i + X + 1]) if (up.delete(j)) piece.push(j);
    feet.push(piece);
  }
  const airIn = sums(air), freeIn = sums(free), floorIn = sums(covered);
  /** A rectangle `from`-`to` along the climb and as wide as the stair, from its foot at (x, y): [x0, y0, x1, y1), the ends excluded. */
  const along = (x: number, y: number, d: number, from: number, to: number): [number, number, number, number] =>
    d === 0 ? [x + from, y, x + to, y + wide] : d === 1 ? [x - to, y, x - from, y + wide] : d === 2 ? [x, y + from, x + wide, y + to] : [x, y - to, x + wide, y - from];
  const full = (count: (a: number, b: number, c: number, d: number) => number, [a, b, c, d]: [number, number, number, number]) => a >= 0 && b >= 0 && c <= X && d <= Y && count(a, b, c, d) === (c - a) * (d - b);
  const seats: Array<{ x: number; y: number; d: number; loss: number }> = [];
  for (let d = 0; d < 4; d++)
    for (let y = 0; y <= Y; y++)
      for (let x = 0; x <= X; x++) {
        if (!full(airIn, along(x, y, d, -body, long)) || !full(freeIn, along(x, y, d, long - well, long + body))) continue;
        const [a, b, c, e] = along(x, y, d, long - well, long);
        seats.push({ x, y, d, loss: floorIn(a - half, b - half, c + half, e + half) });
      }
  seats.sort((a, b) => a.loss - b.loss || a.d - b.d || a.y - b.y || a.x - b.x);
  const least = partVoxels(vpt).room.side, total = covered.reduce((s, v) => s + v, 0);
  const room = largestSquare(covered, X, Y);
  const walked: Array<{ x: number; y: number; d: number }> = [];
  for (const { x, y, d } of seats.slice(0, SEATS_SEEN)) {
    // One a few voxels from one that did not hold is the same seat.
    if (walked.some((w) => w.d === d && Math.abs(w.x - x) + Math.abs(w.y - y) < body)) continue;
    const [a, b, c, e] = along(x, y, d, long - well, long);
    const left = Uint8Array.from(ground), rest = Uint8Array.from(covered);
    for (let v = Math.max(0, b - half); v < Math.min(Y, e + half); v++) for (let u = Math.max(0, a - half); u < Math.min(X, c + half); u++) left[u + v * X] = rest[u + v * X] = 0;
    // A room as large as a room must be stays (the body counted, as `habitablePartsOf` does), if there was one.
    if (largestSquare(rest, X, Y) + 2 * half < Math.min(least, room + 2 * half)) continue;
    // What the door reached is still reached, but slivers, and so is the landing past the top.
    const [p, q, r, s] = along(x, y, d, long + half, long + body);
    const queue: number[] = [], got = new Uint8Array(XY);
    for (let i = 0; i < XY; i++) if (left[i] && (i % X === 0 || i % X === X - 1 || i < X || i >= XY - X)) (got[i] = 1), queue.push(i);
    let floor = 0;
    for (let k = 0; k < queue.length; k++) {
      const i = queue[k], u = i % X;
      if (rest[i]) floor++;
      for (const j of [u > 0 ? i - 1 : -1, u < X - 1 ? i + 1 : -1, i - X, i + X]) if (j >= 0 && j < XY && left[j] && !got[j]) (got[j] = 1), queue.push(j);
    }
    let landing = false;
    for (let v = q; v < s && !landing; v++) for (let u = p; u < r && !landing; u++) if (got[u + v * X]) landing = true;
    if (!landing || total - floorIn(a - half, b - half, c + half, e + half) - floor > SLIVER * vpt * vpt) continue;
    if (feet.some((f) => !f.some((i) => got[i]))) continue;
    walked.push({ x, y, d });
    const cells = new Uint8Array(g.cells);
    for (let k = 1; k <= n; k++) {
      const [x0, y0, x1, y1] = along(x, y, d, (k - 1) * tread, k * tread);
      for (let v = y0; v < y1; v++)
        for (let u = x0; u < x1; u++) {
          const i = u + v * X;
          for (let z = zf; z < zf + k * step; z++) cells[i + z * XY] = stair;
          if (k >= first) for (let z = Math.max(zf + k * step, under); z < ztop; z++) cells[i + z * XY] = 0;
        }
    }
    yield { X, Y, Z, cells, alphabet: g.alphabet };
    if (walked.length >= SEATS_WALKED) return;
  }
}

// ---------------------------------------------------------------- the kernel's cellar rule

/** The barrels, whole words: «bottega» is not a «botte». */
const BARRELS = /\b(botte|botti|barile|barili|barrel|barrels|cask|casks|tino|tini)\b/;

/**
 * What a cellar holds, word by word (T683): the barrels, the shelves, the racks, the crates and chests, the tools, the pantry. A world of the
 * void (`void`) has the storeroom first: crates and drums, lockers, racks.
 */
const CELLAR_WORDS: readonly RegExp[] = [
  BARRELS,
  /\b(scaffal|shelf|shelves|mensol)/,
  /\b(rastrellier|rack|portabottigli)/,
  /\b(cass[ae]|crate|baule|bauli|cassapanc|chest|forzier)/,
  /\b(attrezz|tool|banco da lavoro|workbench|incudine|anvil)/,
  /\b(dispens|pantry|madia|credenz|cupboard|giar[ae]|jar|anfor|orci)/,
];
const STOREROOM_WORDS: readonly RegExp[] = [
  /\b(cass[ae]|crate|container|contenitor|baule|chest|fust[oi]|drum|bidon|cilindr|bombol|canister)/,
  /\b(armadiett|locker|stipett)/,
  /\b(scaffal|shelf|shelves|rastrellier|rack)/,
  BARRELS,
  /\b(attrezz|tool|banco da lavoro|workbench)/,
  /\b(dispens|pantry|riserv|scort[ae])/,
];

/** How many pieces the kernel's rule asks of a cellar (it grows with the cellar, `CELLAR_ROUND`). */
export const CELLAR_SEED_COUNT = 3;

/** Who the kernel's cellar rule says wrote it: the kernel, never a model; the Scenografo's own rules come first. */
export const CELLAR_SEED_AUTHOR = 'kernel';

/** A piece of the library the kernel's rules may name: its id and its name in the world's language. */
export interface CellarPiece {
  id: string;
  name: string;
}

/**
 * The kernel's rule for a cellar (T683): the pieces of the library whose id or name say a thing of the cellar, one of each word first (a
 * barrel, a shelf, a rack, a crate…), in the order of the catalogue (the same on every machine); in a world of the void the storeroom's.
 * Undefined when the library has none. At most `limit` ids.
 */
export function cellarSeedRule(catalogue: readonly CellarPiece[], voidWorld = false, limit = 8): InteriorRule | undefined {
  const list = catalogue.filter((p) => !p.id.startsWith('part-')).map((p) => ({ id: p.id, text: `${p.id.replace(/[-_]/g, ' ')} ${p.name}`.toLowerCase() }));
  const byWord = (voidWorld ? STOREROOM_WORDS : CELLAR_WORDS).map((w) => list.filter((p) => w.test(p.text)).map((p) => p.id));
  const furniture: string[] = [];
  for (let n = 0; byWord.some((ids) => n < ids.length); n++) for (const ids of byWord) if (n < ids.length && !furniture.includes(ids[n])) furniture.push(ids[n]);
  return furniture.length ? { room: 'cellar', furniture: furniture.slice(0, limit), count: CELLAR_SEED_COUNT } : undefined;
}
