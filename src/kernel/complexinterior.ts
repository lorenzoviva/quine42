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
import { roomUseAt, type ComplexInfo } from './complex';
import { furnishable, furnishWithRules, interiorPieces, type InteriorData } from './furnish';
import { interiorPlan, type Furnished } from './interior';

/**
 * The most buildings of a complex furnished, in their order (each is a crop the guard walks, about a second to two on a block): the rest stay
 * as they were woven. Only a building with a room some rule may take is furnished at all.
 */
export const COMPLEX_FURNISHING = { buildings: 6 } as const;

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
  try {
    const pieces = interiorPieces(i, vpt);
    if (!pieces.size) return undefined;
    const useAt = roomUseAt(info);
    const g0 = built.grid;
    const cells = new Uint8Array(g0.cells);
    let alphabet = [...g0.alphabet];
    let palette: Record<string, PaletteEntry> = { ...built.palette };
    const voxels = new Set<number>();
    const items: NonNullable<Furnished['items']> = [];
    const refused: Furnished['refused'] = { wall: 0, animals: 0, cellar: 0, room: 0, cut: 0 };
    let placed = 0;
    const own = new Set<string>();
    // The buildings with a room a rule may take: one with its function (a rule that names none takes any room with a function).
    const any = i.rules.some((r) => !r.use);
    const wanted = new Set(i.rules.flatMap((r) => (r.use ? [r.use] : [])));
    const chosen = info.buildings.map((b, k) => ({ b, k })).filter(({ k }) => info.record.rooms.some((r) => r.building === k && r.use && (any || wanted.has(r.use)))).slice(0, COMPLEX_FURNISHING.buildings);
    chosen.forEach(({ b, k }) => {
      own.clear();
      for (const r of info.record.bays) if (r.building === k) own.add(`${r.at[0]},${r.at[1]}`);
      const x0 = Math.max(0, (b.box[0] - 1) * BAY), y0 = Math.max(0, (b.box[1] - 1) * BAY);
      const x1 = Math.min(g0.X, (b.box[2] + 2) * BAY), y1 = Math.min(g0.Y, (b.box[3] + 2) * BAY);
      const part = crop({ ...g0, cells, alphabet }, x0, y0, x1, y1);
      // A complex with its underground (T612) has its ground `base` voxels up the grid: the guard walks it from there, its cellars are not furnished.
      const plan = interiorPlan({ grid: part, palette, vpt, base: info.under?.base ?? 0, actions: [], seed: i.seed });
      if (!furnishable(plan)) return;
      const f = furnishWithRules(plan, i.rules, pieces, hash32(i.seed, k, 5921), undefined, undefined, {
        useOf: (x, y, z) => useAt(x + x0, y + y0, z),
        keep: (x, y) => own.has(`${Math.floor((x + x0) / BAY)},${Math.floor((y + y0) / BAY)}`),
      });
      if (!f.pieces) return;
      const X = x1 - x0, Y = y1 - y0;
      for (const at of f.voxels) {
        const x = at % X, y = Math.floor(at / X) % Y, z = Math.floor(at / (X * Y));
        const to = x + x0 + (y + y0) * g0.X + z * g0.X * g0.Y;
        cells[to] = f.grid.cells[at];
        voxels.add(to);
      }
      alphabet = [...f.grid.alphabet];
      palette = f.palette;
      placed += f.pieces;
      for (const [why, n] of Object.entries(f.refused)) refused[why as keyof typeof refused] += n;
      const move = (at: number) => {
        const x = at % X, y = Math.floor(at / X) % Y, z = Math.floor(at / (X * Y));
        return x + x0 + (y + y0) * g0.X + z * g0.X * g0.Y;
      };
      for (const it of f.items ?? []) items.push({ ...it, box: [it.box[0] + x0, it.box[1] + y0, it.box[2], it.box[3] + x0, it.box[4] + y0, it.box[5]], ...(it.cells ? { cells: it.cells.map(move) } : {}) });
    });
    if (!placed) return undefined;
    return { grid: { X: g0.X, Y: g0.Y, Z: g0.Z, cells, alphabet }, palette, voxels, pieces: placed, refused, items };
  } catch {
    return undefined;
  }
}
