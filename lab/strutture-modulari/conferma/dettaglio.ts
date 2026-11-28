// The detail of a district in numbers (T559): the author judged T557's extracts «less detailed than T543», and T559's measure is T543's
// detail. A photo says it best; these numbers say it the same way for every grid, from the voxels alone, so that the extracts and T543's
// districts (and the static models they come from) can be set side by side:
//
// - `materials`: the letters that make at least 1 % of the surface (what the eye sees: walls, glass, roofs, frames, trims);
// - `edges`: the share of the surface where a voxel touches one of another letter (a frame round a window, a trim, a beam, a stripe);
// - `relief`: the share of the facades' surface where the facade breaks in depth beside a voxel (a jamb, a pilaster, a balcony, a recess);
// - `surfacePerVolume`: surface voxels to solid voxels (how articulated the masses are: a cube is low, a building of parts high).
//
// Above the ground only (z ≥ 2: the paving and the slab of the ground floor are no detail). Pure, no calls.

import type { Grid3 } from '../../../src/mj/engine';

export interface Detail {
  surface: number;
  materials: number;
  edges: number;
  relief: number;
  surfacePerVolume: number;
}

export function detailOf(g: Grid3): Detail {
  const { X, Y, Z, cells } = g;
  const XY = X * Y;
  const air = (x: number, y: number, z: number) => x < 0 || y < 0 || x >= X || y >= Y || z >= Z || (z >= 0 && cells[x + y * X + z * XY] === 0);
  const at = (x: number, y: number, z: number) => (x < 0 || y < 0 || x >= X || y >= Y || z < 0 || z >= Z ? 0 : cells[x + y * X + z * XY]);
  const D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  let solid = 0, surface = 0, edges = 0, sideFaces = 0, breaks = 0;
  const byLetter = new Map<number, number>();
  for (let z = 2; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const c = cells[x + y * X + z * XY];
        if (!c) continue;
        solid++;
        let exposed = false, edge = false;
        for (const [dx, dy, dz] of D) {
          if (air(x + dx, y + dy, z + dz)) exposed = true;
          else {
            const n = at(x + dx, y + dy, z + dz);
            if (n && n !== c) edge = true;
          }
        }
        if (!exposed) continue;
        surface++;
        if (edge) edges++;
        byLetter.set(c, (byLetter.get(c) ?? 0) + 1);
        // The facade's depth beside this voxel: for each side it faces, the two voxels beside it along the facade face the same way at the
        // same depth, or the facade breaks there (a jamb, a recess, a balcony, a corner).
        for (let d = 0; d < 4; d++) {
          const [dx, dy] = D[d];
          if (!air(x + dx, y + dy, z)) continue;
          sideFaces++;
          const [px, py] = dx ? [0, 1] : [1, 0];
          for (const s of [1, -1]) {
            const ax = x + s * px, ay = y + s * py;
            const flat = !air(ax, ay, z) && air(ax + dx, ay + dy, z);
            if (!flat) {
              breaks++;
              break;
            }
          }
        }
      }
  let materials = 0;
  for (const n of byLetter.values()) if (n >= 0.01 * surface) materials++;
  const r = (v: number) => Math.round(1000 * v) / 1000;
  return { surface, materials, edges: r(surface ? edges / surface : 0), relief: r(sideFaces ? breaks / sideFaces : 0), surfacePerVolume: r(solid ? surface / solid : 0) };
}
