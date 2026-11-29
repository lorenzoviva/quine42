// The voxels of a complex of the fifth trial (T568): every bay of the wave written in the palette of the building it belongs to (the
// structure's neutral letters become the building's wall, slab, trim, frame…), the bays outside the buildings in the setting's (its streets,
// lanes, yards, gardens). One grid for the complex, the letters of `Colours` (at most 255): what the roof pass and the facade pass write on,
// what the photos and the measures read.

import type { Grid3 } from '../../../src/mj/engine';
import type { BrickSet } from '../grande/facce';
import { buildingMap, Colours, structureTable, type Building } from './edifici';
import type { Massing, Setting } from './masse';
import { C, H } from './tasselli';

export interface Voxels {
  grid: Grid3;
  colours: Colours;
  /** The building of every column of bays (-1 none). */
  bmap: Int32Array;
}

/** The complex's grid from the wave (`at`, a pattern per bay), every bay in its building's palette. */
export function assemble(set: BrickSet, m: Massing, buildings: Building[], at: Int32Array, setting: Setting, colours = new Colours()): Voxels {
  const X = m.grid.X, Y = m.grid.Y, Z = m.storeys;
  const GX = X * C, GY = Y * C, GZ = Z * H;
  const cells = new Uint8Array(GX * GY * GZ);
  const bmap = buildingMap(m, buildings);
  const outside = structureTable(colours, setting, undefined);
  const tables = buildings.map((b) => structureTable(colours, setting, b.typology));
  for (let bz = 0; bz < Z; bz++)
    for (let by = 0; by < Y; by++)
      for (let bx = 0; bx < X; bx++) {
        const p = set.patterns[at[bx + by * X + bz * X * Y]];
        if (p.brick.family === 'air') continue;
        let b = bmap[bx + by * X];
        // An outdoor stair is of the building it climbs to (the one beside its bays); a bridge, a street, a yard the setting's.
        if (b < 0 && p.brick.family === 'xstair')
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = bx + dx, ny = by + dy;
            if (nx >= 0 && ny >= 0 && nx < X && ny < Y && bmap[nx + ny * X] >= 0) {
              b = bmap[nx + ny * X];
              break;
            }
          }
        const table = b >= 0 && p.brick.family !== 'bridge' ? tables[b] : outside;
        const v = p.voxels.cells;
        for (let z = 0; z < H; z++)
          for (let y = 0; y < C; y++) {
            const row = bx * C + (by * C + y) * GX + (bz * H + z) * GX * GY;
            const src = y * C + z * C * C;
            for (let x = 0; x < C; x++) {
              const c = v[src + x];
              if (c) cells[row + x] = table[c];
            }
          }
      }
  return { grid: { X: GX, Y: GY, Z: GZ, cells, alphabet: colours.alphabet, log: [], epoch: 0 }, colours, bmap };
}

/** A crop of a grid (a copy), the box [x0, x1) × [y0, y1) × [z0, z1) clipped to it. */
export function crop(g: Grid3, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Grid3 {
  x0 = Math.max(0, x0), y0 = Math.max(0, y0), z0 = Math.max(0, z0);
  x1 = Math.min(g.X, x1), y1 = Math.min(g.Y, y1), z1 = Math.min(g.Z, z1);
  const X = x1 - x0, Y = y1 - y0, Z = z1 - z0;
  const cells = new Uint8Array(X * Y * Z);
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) cells.set(g.cells.subarray(x0 + (y0 + y) * g.X + (z0 + z) * g.X * g.Y, x1 + (y0 + y) * g.X + (z0 + z) * g.X * g.Y), y * X + z * X * Y);
  return { X, Y, Z, cells, alphabet: g.alphabet, log: [], epoch: 0 };
}
