// The cellar as large as its house (T683, ADR-0367). In the run 4 of the beta the cellars of every universe were small and bare: the Sculptor's
// part (`part-cellar`) digs under the rooms it marks, 3-6 tiles² under a house of 12-23, and the room beside its stair, kept free for whoever
// comes down (`interiorPlan`), was all the room there was: no piece of the Scenografo's ever stood there. Two rules of the kernel:
//
//   - **the cellar under the whole house** (`widenCellar`): after a building's program, where its cellar holds, the kernel digs the rest of
//     the covered floor of its ground storey down to the cellar's floor, with the cellar's own floor and walls (their letters, two voxels of
//     wall under the house's outer walls), opening the walls of the old cellar toward it: one room the stair reaches all of (rule 10), checked
//     by the world's cellar rule (`groundOfForm`: every floor under the ground reached from the ground storey), or the cellar stays as it was;
//   - **the kernel's cellar rule** (`cellarSeedRule`): a building with a cellar the Scenografo has not furnished (no rule names the cellar, or
//     it has no interior at all) takes one rule for it from the library's furniture, by the words of their ids and names: the barrels, the
//     shelves and racks, the crates, the tools, the pantry; in a world of the void the storeroom first (crates, lockers, racks, drums).
//
// Everything is a function of the building and the library: no draw, the same voxels on every machine (rule 4 of the forms, ADR-0108).

import type { Grid3, PaletteEntry } from '../mj/engine';
import { colorTable, type VoxelGrid } from '../mj/mesh';
import type { MjxClip } from '../mj/model';
import { act } from '../mj/run';
import { cellarStoreys, groundOfForm, holesOf, stepOf, storeysOf, walkIn, type Walked } from './forms';
import type { InteriorRule } from './furnish';

/** What the kernel makes of a cellar, in the key of every form with one (`formKey`): raised when it changes, so a form kept before is made again. */
export const CELLAR_RULE = 1;

/** Voxels of the cellar's wall the kernel digs around the cellar it widens: under the house's outer wall (two thick, as `part-cellar`'s). */
export const CELLAR_WALL = 2;

/** The most common of some letters, the smaller code on a tie; 0 if none. */
function mostOf(count: Map<number, number>): number {
  let best = 0, n = 0;
  for (const [c, k] of count) if (k > n || (k === n && c < best)) [best, n] = [c, k];
  return best;
}

/** What the kernel did to a cellar: its floor a body stands on before and after, in tiles² of voxel columns. */
export interface WidenedCellar {
  grid: VoxelGrid;
  /** Columns of the cellar's room before (air over its floor, under the ground), tiles². */
  before: number;
  after: number;
}

/**
 * The cellar of a building widened under the covered floor of its ground storey (T683), or undefined where there is nothing to widen or the
 * cellar would not hold. `base` voxels of the grid are under the ground (`Form.base`). What it reads of the building:
 *   - the cellar's room: the air of the columns with something under the ground, over their floor; its floor's height (the most common), the
 *     letter of its floor (the most common under it) and of its walls (the most common of the columns solid from the floor to the ground);
 *   - the house: the columns whose voxel on the soil's layer has a colour with the doors open (`actions`: a doorway over the cellar would be
 *     its stairwell, `rampBlocks`) and something with a colour over it past a body's head, within the walls: not reached from the grid's edge
 *     through the air a voxel over the soil with the doors shut (a garden under the trees, a covered porch are outside; a house with a doorway
 *     and no door is all reached, and then the covered floor is the house);
 *   - the cellar to be: those columns and the cellar's own, `CELLAR_WALL` voxels in from their edge, the part joined to the old room.
 * It writes air from the floor to the ground there (the stair, its solid and what the program put in the cellar stay: only the old walls and
 * the earth go), the floor under it, and the wall around it. A cellar that would not hold, would change the storeys a body reaches (the kernel's
 * walk, `walkIn`) or would not grow is left as it was.
 */
export function widenCellar(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, base: number, actions: readonly MjxClip[] = [], seed = 1): WidenedCellar | undefined {
  if (!(base > 1) || base >= g.Z || !(vpt > 0)) return undefined;
  const { X, Y, Z } = g;
  const XY = X * Y;
  const hole = holesOf(g, palette, base);
  if (!hole) return undefined;
  // The cellar must hold as the program made it: one that does not is not a cellar the world keeps (the model enters without it, T417).
  if (!groundOfForm(g, palette, vpt, base).hole) return undefined;
  const seen = colorTable(g.alphabet, palette);
  const at = (i: number, z: number) => g.cells[i + z * XY];
  const head = Math.ceil(0.7 * vpt);
  // 1. The floor of the old room: per column of the hole, the lowest air over a solid under the ground; the most common height.
  const heights = new Map<number, number>();
  for (let i = 0; i < XY; i++) {
    if (!hole[i]) continue;
    for (let z = 1; z < base; z++)
      if (!at(i, z) && seen[at(i, z - 1)]) {
        heights.set(z, (heights.get(z) ?? 0) + 1);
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
  let before = 0;
  for (let i = 0; i < XY; i++) {
    if (!hole[i]) continue;
    let open = seen[at(i, zf - 1)] !== null;
    for (let z = zf; z < zf + head && open; z++) if (at(i, z)) open = false;
    if (open) {
      room[i] = 1;
      before++;
      floors.set(at(i, zf - 1), (floors.get(at(i, zf - 1)) ?? 0) + 1);
      continue;
    }
    // A wall: solid with a colour from the floor to the ground.
    let wall = true;
    for (let z = zf; z < base && wall; z++) if (!seen[at(i, z)]) wall = false;
    if (wall) {
      wallCol[i] = 1;
      walls.set(at(i, zf + 1), (walls.get(at(i, zf + 1)) ?? 0) + 1);
    }
  }
  const floor = mostOf(floors), wall = mostOf(walls) || floor;
  if (!before || !floor) return undefined;
  // 2. The house: a voxel with a colour on the soil's layer with the doors open, something with a colour over it past a body's head, within
  // the walls if the walls close it.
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
  // 3. The cellar to be: the house `CELLAR_WALL` voxels in from its edge (the grid's edge is an edge), the part joined to the old room.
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
  let grown = 0;
  for (let i = 0; i < XY; i++) if (cellar[i] && !room[i]) grown++;
  if (!grown) return undefined;
  // 4. Dig: air from the floor to the ground where there was earth (with nothing seen: a hidden letter of the program goes too) or the old
  // wall, the floor and the solid under it where there was earth. The stair, its solid and what stands in the cellar stay, and so does the old
  // wall the stair leans on (`CELLAR_WALL` voxels from its solid): a stair in the middle of the room keeps the floor free on both its sides
  // (`interiorPlan`), and the furniture would find no wall.
  const stairCol = (i: number) => hole[i] && !room[i] && !wallCol[i];
  const leans = new Uint8Array(XY);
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
  // 5. The wall around it: `CELLAR_WALL` voxels, from the bottom to the ground, where there was earth (the old cellar's columns stay: its
  // walls, its stair and its stairwell).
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
  const grid: VoxelGrid = { X, Y, Z, cells, alphabet: g.alphabet };
  // 6. The world's cellar rule on the cellar widened: it still holds (every floor under the ground reached from the ground storey), and the
  // kernel's walk finds the same storeys over the ground (a doorway over the cellar would have closed the way in), or nothing.
  if (!groundOfForm(grid, palette, vpt, base).hole) return undefined;
  // The storeys over the ground (the cellar widened may become large enough to count as one, `storeysOf`), and a body reaches the cellar.
  const over = (w: Walked) => storeysOf(w, vpt).filter((z) => z >= base - stepOf(vpt)).join();
  const after = walkIn(grid, palette, vpt, base, actions, seed);
  if (over(after) !== over(walkIn(g, palette, vpt, base, actions, seed)) || !cellarStoreys(after, base, vpt).length) return undefined;
  const t = vpt * vpt;
  return { grid, before: +(before / t).toFixed(2), after: +((before + grown) / t).toFixed(2) };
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
