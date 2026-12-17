// The sheet of a district (T729, C7 of the chain of docs/design/catena-delle-scale.md §§ 3.2, 6.3; ADR-0390): the sheet (`sheet.ts`) at
// the scale of the places, on a **double mesh**. A cell is a place, between two cells lies the cell of their border, and where four places
// meet the cell of their corner: so a program of the library can say something of a border (a net takes it) as well as of a place (what a
// place of a town is: the layer of the district, which comes next), on one grid, with the same engine.
//
// A sheet covers one cell of the lattice of the wards (`WARD_SPACING` places a side) with a ring of one place of context around it. Every
// border of the world is **owned** by exactly one sheet: the one of the place that names it (the place east of a border between two
// columns, the place south of one between two rows: as the gates name their sides, `gates`). A program decides only the borders its sheet
// owns; the others are context. So two sheets never decide the same border, and none waits for another: whatever the order they are asked.
//
// Here only the mesh: where the cells are, the sheet prepared with the letters its layer gives, the run within the sheet's ceilings by
// steps (the next seed where a program does not hold), the reading of the cells owned. What a letter means is the layer's (`worldnet.ts`).

import { WARD_SPACING } from './distributions';
import { SHEET_LIMITS, letterAt, newSheet, put, runSheet, type Sheet } from './sheet';
import { hash32 } from './rng';

/** Places a side of what a district sheet owns, and of the ring of context around it. */
export const DISTRICT_PLACES = WARD_SPACING;
export const DISTRICT_RING = 1;
/** Cells a side of the mesh: a cell a place and a cell a border, the corners between. */
export const DISTRICT_MESH = 2 * (DISTRICT_PLACES + 2 * DISTRICT_RING) + 1;

/** What a cell of the mesh is. */
export type MeshKind = 'place' | 'corner' | 'across' | 'along';

/** A cell of the mesh: what it is and which place, corner or border of the world (`across`: a border between two columns of places, `along`: between two rows). */
export interface MeshCell {
  mx: number;
  my: number;
  kind: MeshKind;
  /** The place; the corner (the north-west corner of that place); the place that names the border. */
  x: number;
  y: number;
  /** Whether the sheet owns it (a border, a place): what a program decides. A corner is nobody's. */
  owned: boolean;
}

/** The sheet of a cell of the wards' lattice (the one that holds the place asked for). */
export const districtOf = (cx: number, cy: number): [number, number] => [Math.floor(cx / DISTRICT_PLACES), Math.floor(cy / DISTRICT_PLACES)];

/** The cells of the mesh of the district (i, j), row by row. */
export function districtCells(i: number, j: number): MeshCell[] {
  const x0 = i * DISTRICT_PLACES - DISTRICT_RING, y0 = j * DISTRICT_PLACES - DISTRICT_RING;
  const own = (x: number, y: number) => x >= i * DISTRICT_PLACES && x < (i + 1) * DISTRICT_PLACES && y >= j * DISTRICT_PLACES && y < (j + 1) * DISTRICT_PLACES;
  const out: MeshCell[] = [];
  for (let my = 0; my < DISTRICT_MESH; my++)
    for (let mx = 0; mx < DISTRICT_MESH; mx++) {
      const ox = mx % 2 === 1, oy = my % 2 === 1;
      const x = x0 + Math.floor(mx / 2), y = y0 + Math.floor(my / 2);
      if (ox && oy) out.push({ mx, my, kind: 'place', x, y, owned: own(x, y) });
      else if (!ox && !oy) out.push({ mx, my, kind: 'corner', x, y, owned: false });
      // A border named by a place of the ring's last row or column lies on the edge of the mesh and has no place beyond it there: context.
      else if (!ox) out.push({ mx, my, kind: 'across', x, y, owned: own(x, y) });
      else out.push({ mx, my, kind: 'along', x, y, owned: own(x, y) });
    }
  return out;
}

/** The cell of the mesh of the district (i, j) that holds a border (`across` or `along`, by the place that names it), a place, a corner. */
export function meshOf(i: number, j: number, kind: MeshKind, x: number, y: number): [number, number] {
  const x0 = i * DISTRICT_PLACES - DISTRICT_RING, y0 = j * DISTRICT_PLACES - DISTRICT_RING;
  const bx = 2 * (x - x0), by = 2 * (y - y0);
  return kind === 'place' ? [bx + 1, by + 1] : kind === 'corner' ? [bx, by] : kind === 'across' ? [bx, by + 1] : [bx + 1, by];
}

/**
 * The sheet of a district prepared: `letters` the letters its layer prepares (the order of the sheet's alphabet), `letter` what each cell
 * of the mesh is (undefined: the cell stays empty, the first value of a program).
 */
export function districtSheet(i: number, j: number, letters: string, letter: (cell: MeshCell) => string | undefined): Sheet {
  const s = newSheet(letters, { x0: 0, y0: 0, x1: DISTRICT_MESH - 1, y1: DISTRICT_MESH - 1 });
  for (const c of districtCells(i, j)) {
    const l = letter(c);
    if (l !== undefined) put(s, c.mx, c.my, 0, l);
  }
  return s;
}

/** What a program left on a district: the letter of every cell of the mesh it owns (borders and places), in the order of the mesh. */
export interface DistrictRead {
  cells: Array<MeshCell & { letter: string }>;
  /** The try that held (0 the first seed). */
  at: number;
}

/**
 * Runs a program of the library on the sheet of a district, by steps (the study's § 2.3, point 10): at the seed of the district and of the
 * `salt`, then at the next ones, within the tries of a sheet; the first run that ends is read. `prepare` gives a fresh sheet for each try
 * (a run writes in place). Undefined, with the reason of the first try, where none holds: who asked goes on to its own rule, or to nothing.
 */
export function runDistrict(i: number, j: number, prepare: () => Sheet, xml: string, seed: number, salt: number): DistrictRead | { why: string } {
  let first = '';
  for (let k = 0; k < SHEET_LIMITS.tries; k++) {
    const sheet = prepare();
    const why = runSheet(sheet, xml, hash32(seed, i, j, salt, k));
    if (why === undefined) return { cells: districtCells(i, j).filter((c) => c.owned).map((c) => ({ ...c, letter: letterAt(sheet, c.mx, c.my, 0) })), at: k };
    first ||= why;
  }
  return { why: first };
}
