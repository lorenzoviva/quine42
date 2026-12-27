// The walkable balconies of a complex (T728, C6 of the chain of docs/design/catena-delle-scale.md § 4.8; the author's D7 C of T680). Until
// now a balcony was a drawing of the facade: a slab four voxels out under a French window, nobody stood on it. A walkable balcony is a slab
// one tile deep out of the wall, with its railing, and a door of the plan's kind `terrace` in the room behind it (the French window of the
// pool, ADR-0392): who lives there steps out on it, and the proof of the complex walks on it as on a terrace.
//
// It stands in the voxels of the bay beside the room (the air over the street, the yard, the garden), where no brick of the set stands: so
// the wave never sees it (a door onto the air is no face it can match) and the kernel lays it after the wave, in three steps over the voxels
// of the complex, a pure function of the plan, the massing and the seed:
//
//   - **where** (`balconyPlaces`): on the storeys the typology's balconies say (`first`, `all`, `top`; never the ground), one a home a storey
//     at most, on a room one steps out of (the living room first, a bedroom, the kitchen, a room to let; never a bathroom, a storeroom, the
//     fitting rooms), on a side the plan leaves a wall and that gives onto the air down to the open ground; the same column and side on every
//     storey where it can (the balconies stand one over the other);
//   - **the guard** (`balconyClear`), before the facades and after the props of the ground: nothing of a street or of a garden (a lamp, a
//     tree, a cart) rises to the slab nor stands in its room; what does keeps the window;
//   - **the balcony** (`layBalconies`), after the facades (which leave that wall without windows): the set's door through the wall (the same
//     a room's has, frame included), the slab as thick as the room's floor and flush with it, the railing on its three free sides, what the
//     facade drew in its room taken away.
//
// The leaf of its door comes from the pool with the plan's other doors; the proof of the complex says the balconies the walk does not reach
// (`ComplexProof.balconiesOut`).

import { BAY, STOREY } from './bricks';
import type { ComplexBuilding, ComplexMassing } from './complex';
import type { ComplexPlan, PlanDoor, PlanUse } from './complexplan';
import { doorVoxels, floorHeight, sidePoint, type PlanKit } from './planfabric';
import { hash32 } from './rng';

const C = BAY, H = STOREY;
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

/**
 * The measures of a balcony in voxels at 16 a tile (before the stretch to the universe's storeys): one tile deep out of the wall, the bay
 * less `margin` on either end, the railing `rail` high (above a body's step, `stepOf(16)`), its posts every `posts`; `clear` the voxels
 * under the slab nothing may rise into.
 */
export const BALCONY = { depth: 16, margin: 3, rail: 10, posts: 3, clear: 8 } as const;

/** The rooms one steps out of onto a balcony, in the order they are chosen. */
const OUT_OF: readonly PlanUse[] = ['living', 'bedroom', 'hotel-room', 'kitchen'];

/** The open ground a balcony may stand over: the street, a yard or a lane, a garden. */
const OVER = new Set([...'SYG']);

/** A balcony: the room's bay and its side, the building, the home and the room. */
export interface BalconyPlace {
  at: [number, number, number];
  d: number;
  building: number;
  unit: number;
  room: number;
}

/** Whether a typology's balconies stand on storey `z` of a building of `storeys` storeys (as the facades lay their French windows out). */
export function balconyStorey(kind: string | undefined, z: number, storeys: number): boolean {
  if (z < 1) return false;
  return kind === 'all' || (kind === 'first' && z === 1) || (kind === 'top' && z === storeys - 1);
}

/**
 * Where the walkable balconies of a complex stand (the header): pure, never the clock. A home (a dwelling, rooms to let) has at most one a
 * storey, on the storeys its typology's balconies say; on the room one steps out of first, on a side of its bay the plan leaves a wall that
 * gives onto the air over the open ground of no building; among those the one the seed ranks first by its column and side (not its storey:
 * the balconies of a home stand one over the other where they can).
 */
export function balconyPlaces(m: ComplexMassing, buildings: readonly ComplexBuilding[], plan: ComplexPlan, seed: number): BalconyPlace[] {
  const out: BalconyPlace[] = [];
  const plane = plan.X * plan.Y;
  const open = (x: number, y: number, z: number): boolean => {
    if (x < 0 || y < 0 || x >= m.X || y >= m.Y || m.building(x, y) >= 0) return false;
    if (!OVER.has(m.letter(x, y, 0))) return false;
    for (let k = 1; k <= Math.min(z + 1, m.Z - 1); k++) if (m.letter(x, y, k) !== 'A') return false;
    return true;
  };
  plan.units.forEach((u, k) => {
    if (u.kind !== 'dwelling' && u.kind !== 'lodging') return;
    const b = buildings[u.building];
    if (!b || b.annex) return;
    const kind = b.typology.balconies;
    if (!kind || kind === 'none') return;
    const byStorey = new Map<number, Array<{ place: BalconyPlace; rank: number; draw: number }>>();
    for (const i of u.bays) {
      const x = i % plan.X, y = Math.floor(i / plan.X) % plan.Y, z = Math.floor(i / plane);
      if (!balconyStorey(kind, z, b.storeys)) continue;
      const r = plan.roomOf[i];
      if (r < 0) continue;
      const rank = OUT_OF.indexOf(plan.rooms[r].use);
      if (rank < 0) continue;
      const sides = plan.sides(i);
      for (let d = 0; d < 4; d++) {
        if (sides && sides[d].kind !== 'wall') continue;
        if (!open(x + DX[d], y + DY[d], z)) continue;
        const list = byStorey.get(z) ?? [];
        list.push({ place: { at: [x, y, z], d, building: u.building, unit: k, room: r }, rank, draw: hash32(seed, 7282, x, y, d) });
        byStorey.set(z, list);
      }
    }
    for (const z of [...byStorey.keys()].sort((a, c) => a - c)) {
      const best = byStorey.get(z)!.sort((a, c) => a.rank - c.rank || a.draw - c.draw)[0];
      out.push(best.place);
    }
  });
  return out;
}

/** The grid of a complex as the balconies read and write it (before the stretch): its size and its cells. */
export interface BalconyGrid {
  X: number;
  Y: number;
  Z: number;
  cells: Uint8Array;
}

/** A point of the room of a balcony in the grid: `u` along the wall, `v` out of it (0 the first voxel beyond the wall), `z` up from the floor of its storey. */
function pointOf(p: Pick<BalconyPlace, 'at' | 'd'>, u: number, v: number, z: number): [number, number, number] {
  const nx = p.at[0] + DX[p.d], ny = p.at[1] + DY[p.d];
  const [lx, ly] = sidePoint((p.d + 2) % 4, u, v);
  return [nx * C + lx, ny * C + ly, p.at[2] * H + z];
}

/**
 * Whether a balcony's room is free (the guard, before the facades and after the props): from `BALCONY.clear` voxels under its slab to the top
 * of its storey, over its whole slab, nothing stands (a lamp, a tree, a cart, a model of the library that rises from the ground).
 */
export function balconyClear(g: BalconyGrid, p: Pick<BalconyPlace, 'at' | 'd'>): boolean {
  return balconyRoom(p, (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < g.X && y < g.Y && z < g.Z && !g.cells[x + y * g.X + z * g.X * g.Y]);
}

/** Every voxel of the room a balcony wants free, while `each` says true of them; whether it did of all (T834: the outdoor things keep out of it). */
export function balconyRoom(p: Pick<BalconyPlace, 'at' | 'd'>, each: (x: number, y: number, z: number) => boolean): boolean {
  for (let z = -BALCONY.clear; z < H; z++)
    for (let v = 0; v < BALCONY.depth; v++) for (let u = BALCONY.margin; u < C - BALCONY.margin; u++) if (!each(...pointOf(p, u, v, z))) return false;
  return true;
}

/** The codes a balcony is drawn with: the set's codes of its building (`structureTable`), the slab's and the railing's. */
export interface BalconyCodes {
  table: (building: number) => Uint16Array;
  slab: (building: number) => number;
  rail: number;
}

/**
 * Lays the balconies (after the facades, which left their walls without windows): the set's door through the wall of the room, as a room's
 * has it in the middle of a side; the slab as thick as the room's floor and flush with it; the railing on its outer edge and its two ends, a
 * rail at the bottom and one at the top with posts between; above the slab, in its room, nothing the facade drew. In place.
 */
export function layBalconies(g: BalconyGrid, kit: PlanKit, places: readonly BalconyPlace[], codes: BalconyCodes): void {
  const floor = Math.max(1, floorHeight(kit));
  const set = (x: number, y: number, z: number, c: number) => {
    if (x >= 0 && y >= 0 && z >= 0 && x < g.X && y < g.Y && z < g.Z) g.cells[x + y * g.X + z * g.X * g.Y] = c;
  };
  for (const p of places) {
    const table = codes.table(p.building);
    // The door: the set's own, through the wall of the room's bay.
    for (const [x, y, z, c] of doorVoxels(kit, p.d)) set(p.at[0] * C + x, p.at[1] * C + y, p.at[2] * H + z, c ? table[c] : 0);
    const u0 = BALCONY.margin, u1 = C - 1 - BALCONY.margin, v1 = BALCONY.depth - 1;
    const slab = codes.slab(p.building);
    for (let v = 0; v <= v1; v++)
      for (let u = u0; u <= u1; u++) {
        for (let z = 0; z < floor; z++) set(...pointOf(p, u, v, z), slab);
        for (let z = floor; z < H; z++) set(...pointOf(p, u, v, z), 0);
      }
    // The railing: on the outer edge and the two ends, a rail at the floor and one at the top, posts between.
    const edge = (u: number, v: number, post: boolean) => {
      for (let z = floor; z < floor + BALCONY.rail; z++) if (post || z === floor || z === floor + BALCONY.rail - 1) set(...pointOf(p, u, v, z), codes.rail);
    };
    for (let u = u0; u <= u1; u++) edge(u, v1, u === u0 || u === u1 || (u - u0) % BALCONY.posts === 0);
    for (let v = 0; v < v1; v++) {
      edge(u0, v, v % BALCONY.posts === 0);
      edge(u1, v, v % BALCONY.posts === 0);
    }
  }
}

/** The doors of the balconies as the plan's (`terrace`, in the middle of the side): what the leaves of the pool and the record read. */
export const balconyDoors = (places: readonly BalconyPlace[]): PlanDoor[] => places.map((p) => ({ at: [...p.at] as [number, number, number], d: p.d, type: 'terrace' as const, building: p.building }));

/**
 * Where a body stands on a balcony, in the voxels of the complex stretched to its storeys (`storey` a storey, `base` the voxels under the
 * ground): the slab inside its railing, x and y, and the height of its floor.
 */
export function balconyFloor(p: Pick<BalconyPlace, 'at' | 'd'>, storey: number, base: number): { x0: number; y0: number; x1: number; y1: number; z: number } {
  const a = pointOf(p, BALCONY.margin + 1, 0, 0), b = pointOf(p, C - 2 - BALCONY.margin, BALCONY.depth - 2, 0);
  return { x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]), z: base + p.at[2] * storey };
}
