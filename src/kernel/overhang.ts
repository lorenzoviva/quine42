/**
 * The visible footprint of the structures of a place past their lots (T676b): a model stands in the middle of its lot at its own box, which may
 * be larger than the lot (a Large common house, 6.25 tiles at 16 voxels a tile, on a lot of 5 × 5 goes past it by 0.6 tiles on every side).
 * What a plan puts outside the lots avoids the tiles that box covers, or it stands inside the house's mesh (the cast-iron pump of orichalcum at
 * (-1.5; 0.5), T675). Pure: from the lots and the boxes of their classes at their sizes, never from the library, so a place is the same when the
 * ghost of a structure becomes its model and when one comes back to it (ADR-0353).
 */

/** A lot of a place, in its cells (inclusive), with the side of its structure's box in tiles (0: none, as a complex's, which fits its lot). */
export interface StructureBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** The side of the visible box of its structure, in tiles, a square around the lot's middle. */
  side: number;
}

/** How much of a tile a box must cover to take it: a box exactly as wide as its lot covers nothing past it. */
export const OVERHANG_MIN = 0.05;

/**
 * The cells of a place of side `size` that the box of a lot's structure covers, not counting `inside` (the floors of the lots, where what
 * goes inside stands anyway): past the lot, and the lot's own edge (its walls) under a box that reaches it. A cell is covered if the box takes more than `OVERHANG_MIN` of it in both directions.
 */
export function overhangCells(lots: readonly StructureBox[], size: number, inside: ReadonlySet<number> = new Set()): Set<number> {
  const out = new Set<number>();
  for (const l of lots) {
    const half = l.side / 2;
    if (!(half > 0) || !Number.isFinite(half)) continue;
    const mx = (l.x0 + l.x1 + 1) / 2, my = (l.y0 + l.y1 + 1) / 2;
    const ax = mx - half, bx = mx + half, ay = my - half, by = my + half;
    for (let r = Math.max(0, Math.floor(ay)); r <= Math.min(size - 1, Math.ceil(by) - 1); r++)
      for (let c = Math.max(0, Math.floor(ax)); c <= Math.min(size - 1, Math.ceil(bx) - 1); c++) {
        const i = r * size + c;
        if (inside.has(i)) continue;
        if (Math.min(c + 1, bx) - Math.max(c, ax) > OVERHANG_MIN && Math.min(r + 1, by) - Math.max(r, ay) > OVERHANG_MIN) out.add(i);
      }
  }
  return out;
}
