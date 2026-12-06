// No piece of furniture closes a door (T681, rule 10): in the run 4 of the beta a bed stood half across a bedroom's door in a complex of
// neapolis. The plan kept only the front door; the other doors were left to the guard's walk, which lets a piece narrow a door to a body's
// width, or close it where the room has a second way in. Now every door of every storey is kept with the tile in front of it on both sides
// (`keepDoors`). The complexes are furnished on many seeds and every piece is measured against the doors of the walls between bays, where a
// complex's doors are (its bricks' sides), on the grid as woven: no voxel of furniture in a door nor in the tile before it, either side.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { BAY, BODY_H } from '../src/kernel/bricks';
import { buildComplex, complexModelId, complexModules, type ComplexInfo } from '../src/kernel/complex';
import { furnishComplex } from '../src/kernel/complexinterior';
import { Forms, InlineRunner } from '../src/kernel/forms';
import { DOOR_SPAN, keepDoors } from '../src/kernel/interior';
import type { VoxelGrid } from '../src/mj/mesh';

/** A tile at the complexes' density, and how far across the line between two bays a wall stands (its voxels and the jambs). */
const TILE = 16;
const BAND = [-4, 3] as const;

/** Every door a piece stands in or in front of: a gap in the wall on a line between bays, as wide as a door, open from the feet to a body up. */
function blocked(g: VoxelGrid, cells: readonly number[]): { doors: number; blocked: string[] } {
  const { X, Y } = g, XY = X * Y;
  const air = (x: number, y: number, z: number) => x < 0 || y < 0 || x >= X || y >= Y || g.cells[x + y * X + z * XY] === 0;
  const pts = cells.map((v) => [v % X, Math.floor(v / X) % Y, Math.floor(v / XY)]);
  const feet = Math.min(...pts.map((p) => p[2]));
  const lo = [0, 1].map((a) => Math.min(...pts.map((p) => p[a]))), hi = [0, 1].map((a) => Math.max(...pts.map((p) => p[a])));
  let doors = 0;
  const out: string[] = [];
  for (const a of [0, 1]) {
    const b = 1 - a;
    for (let L = Math.ceil((lo[a] - 2 * TILE) / BAY) * BAY; L <= hi[a] + 2 * TILE; L += BAY) {
      // Through the wall at `u` along the line: air across its band, from the feet to a body up.
      const open = (u: number) => {
        for (let w = L + BAND[0]; w <= L + BAND[1]; w++) for (let z = feet; z < feet + BODY_H - 4; z++) if (!(a === 0 ? air(w, u, z) : air(u, w, z))) return false;
        return true;
      };
      for (let u = lo[b] - 3 * TILE; u <= hi[b] + 3 * TILE; ) {
        if (!open(u)) {
          u++;
          continue;
        }
        let e = u;
        while (e < hi[b] + 6 * TILE && open(e + 1)) e++;
        // A door: a gap as wide as one, a wall at both its ends (a wider one is the open side of a room, or no wall at all).
        if (e - u + 1 >= 6 && e - u + 1 <= Math.round(DOOR_SPAN * TILE) + 4) {
          doors++;
          const hit = pts.some((p) => p[b] >= u && p[b] <= e && p[a] >= L + BAND[0] - TILE && p[a] <= L + BAND[1] + TILE && p[2] < feet + BODY_H);
          if (hit) out.push(`${a ? 'y' : 'x'}=${L} ${u}..${e}`);
        }
        u = e + 1;
      }
    }
  }
  return { doors, blocked: out };
}

describe('i mobili non chiudono le porte (T681)', () => {
  it('keepDoors tiene la porta fra due stanze e la casella davanti, da entrambi i lati, e non il resto delle stanze', () => {
    // Two rooms 40 centres wide, one above the other, joined by a gap of 4 centres (a door of 11 voxels less a body) through a wall.
    const X = 60, Y = 90, vpt = 16, r = 4;
    const centres = new Set<number>();
    for (let y = 2; y < 88; y++) for (let x = 10; x < 50; x++) if (y < 40 || y > 47 || (x >= 28 && x < 32)) centres.add(x + y * X);
    /** The air at the feet: the centres and a body around them (the walls stand past it). */
    const airOf = (c: Set<number>) => (x: number, y: number) => {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (c.has(x + dx + (y + dy) * X)) return true;
      return false;
    };
    const keptOf = (c: Set<number>, air = airOf(c)) => {
      const kept = new Set<number>();
      keepDoors(c, X, Y, vpt, r, (x, y) => kept.add(x + y * X), air);
      return kept;
    };
    const kept = keptOf(centres);
    // The door's whole width, through the wall and a tile into each room.
    for (let y = 40 - vpt; y <= 47 + vpt; y++) for (let x = 28 - r; x < 32 + r; x++) expect(kept.has(x + y * X), `${x},${y}`).toBe(true);
    // Nothing of the rooms past it: the corners, the walls' feet away from the door.
    for (const [x, y] of [[10, 2], [49, 87], [12, 39], [45, 48], [29, 10], [29, 80]]) expect(kept.has(x + y * X), `${x},${y}`).toBe(false);
    // The door to the street: the room's floor ends in the gap, outside there is air (the street is not covered floor).
    const front = new Set([...centres].filter((i) => Math.floor(i / X) < 48));
    const street = keptOf(front, (x, y) => y >= 40 || airOf(front)(x, y));
    for (let y = 40 - vpt; y <= 47; y++) for (let x = 28 - r; x < 32 + r; x++) expect(street.has(x + y * X), `${x},${y}`).toBe(true);
    // A niche narrow both ways is not a door, nor a narrow room closed at its end (a cellar of a tile, its stair at the other end).
    const niche = new Set<number>();
    for (let y = 10; y < 14; y++) for (let x = 10; x < 14; x++) niche.add(x + y * X);
    expect(keptOf(niche).size).toBe(0);
    const cellar = new Set<number>();
    for (let y = 10; y < 40; y++) for (let x = 10; x < 18; x++) cellar.add(x + y * X);
    expect(keptOf(cellar, (x, y) => y >= 40 + r || airOf(cellar)(x, y)).size).toBe(0);
  });

  // The seeds where, before T681, a piece stood in a door or in the tile before it (15 pieces in 8 complexes): lots, a villa, every setting.
  const CASES: Array<[string, string, number]> = [
    ['neapolis', 'lot', 2], ['neapolis', 'lot', 4], ['neapolis', 'lot', 5], ['neapolis', 'villa', 3],
    ['aurora', 'lot', 2], ['aurora', 'lot', 3], ['steampunk', 'lot', 1], ['steampunk', 'lot', 3],
  ];

  it('su molti semi di complessi arredati nessun mobile sta in una porta né sulla casella davanti', () => {
    const forms = new Forms(new InlineRunner());
    forms.load(bundledFiles);
    let pieces = 0, doors = 0;
    const bad: string[] = [];
    for (const [setting, massing, seed] of CASES) {
      const q = forms.request(complexModelId(setting, massing), seed)!;
      expect(q?.complex && q.interior, `${setting} ${massing} ${seed}`).toBeTruthy();
      const mod = complexModules(q.complex!.files).find((m) => m.dir === q.complex!.dir)!;
      const r = buildComplex(mod, q.complex!.files, q.complex!.massing, q.seed);
      const g = r.grid as VoxelGrid;
      const f = furnishComplex(q.interior!, { grid: g, palette: r.palette }, q.vpt, r.info as ComplexInfo);
      for (const it of f?.items ?? []) {
        pieces++;
        const m = blocked(g, it.cells ?? []);
        doors += m.doors;
        for (const d of m.blocked) bad.push(`${setting} ${massing} ${seed}: ${it.id} @${it.box.join(',')} door ${d}`);
      }
    }
    expect(bad).toEqual([]);
    // Not by chance: the complexes have their pieces, and doors near them that the measure sees.
    expect(pieces).toBeGreaterThan(40);
    expect(doors).toBeGreaterThan(20);
  }, 300_000);
});
