// What defends, laid on the voxels of a complex (T837; the author's fort, lab/mjx/models/handmade/forte-handmade-mj.xml, whose walls, towers and keep are
// toothed all round and whose towers stand out of the line of the walls), after the facades and the roofs, where a typology says it:
//
// - **the relief** (`TypologySpec.relief`): the walls of a building toward the land outside, a few voxels out of their bays, with their slits cut
//   through: a tower stands out of its wall;
// - **the merlons** (`TypologySpec.parapet`): over the parapets the set's bricks leave at the edge of a terrace a stair leads to and at the top of a
//   tower. The parapet comes two voxels out of the wall on a row of corbels, the merlons stand on it at one step from bay to bay and round the
//   corners; never where the parapet is not (the side a stair comes up on, a door, the wall of a taller part) nor against another building at that
//   height.
//
// Only look: what a body walks on is the bricks', a parapet nobody passes stays one, and what stands out stands on the land outside, a bay of it
// at least from the edge of the lot.

import { BAY, STOREY, type Fabric } from './bricks';
import { lookAt, shade, type RoofPlan } from './complexpasses';
import type { ComplexBuilding, ComplexMassing, ComplexVoxels, TypologySpec } from './complex';
import { outerGround } from './complexplan';

const C = BAY, H = STOREY;
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

/**
 * The merlons in voxels at 16 a tile: one every `step` along the edge, `wide` across, `tall` over the parapet (its top `rail` over the slab); the
 * parapet and the merlons `out` voxels out of the wall, on corbels `corbel` voxels deep under the slab.
 */
export const MERLONS = { step: 8, wide: 5, tall: 7, rail: 8, out: 2, corbel: 4 } as const;

export interface BattlementRun {
  /** The sides of the bays that have them, the merlons laid. */
  sides: number;
  merlons: number;
}

/** Whether a merlon stands at a voxel along the side of a bay: at one step on every bay, so a row goes on from a bay to the next and meets round a corner. */
export const merlonAt = (u: number): boolean => (((u + (MERLONS.wide >> 1)) % MERLONS.step) + MERLONS.step) % MERLONS.step < MERLONS.wide;

/** What the buildings of a complex wear, their wings' too. */
const looksOf = (buildings: readonly ComplexBuilding[]): TypologySpec[] => buildings.flatMap((b) => [b.typology, ...(b.looks?.values() ?? [])]);

/** A point of the grid from its place along a side of a bay (`u`) and its depth from the side's outer face (0 the wall's outer layer, under 0 outside). */
const at = (bx: number, by: number, d: number, u: number, depth: number): [number, number] =>
  d === 0 ? [bx * C + C - 1 - depth, by * C + u] : d === 2 ? [bx * C + depth, by * C + u] : d === 1 ? [bx * C + u, by * C + C - 1 - depth] : [bx * C + u, by * C + depth];

/** The side before a side along its line and the one after it: where `u` goes under 0, where it goes past the bay. */
const turns = (d: number): [number, number] => (d % 2 === 0 ? [3, 1] : [2, 0]);

/** How thick the skin of what stands out is, its floor and its lid, in voxels: a wall's. */
const SKIN = 2;

/** How far a side of a bay stands out (`relief`): only toward the land outside every court, where nothing is built. */
function reliefOf(m: ComplexMassing, outer: ReadonlySet<number>, look: TypologySpec, bx: number, by: number, d: number): number {
  const x = bx + DX[d], y = by + DY[d];
  return look.relief && x >= 0 && y >= 0 && x < m.X && y < m.Y && outer.has(x + y * m.X) ? look.relief : 0;
}

/**
 * Takes the walls of what says it (`relief`) out of their bays toward the land outside, in place: the outer layer of the wall, with its slits, as
 * many voxels out, from the ground to the slab of its roof; round the corner where two sides stand out. A shell (`SKIN`): the outer skin, a floor and a
 * lid, hollow between them and the wall, where nobody arrives; so whoever stands inside the tower, with the building cut over their head, sees the
 * thickness of a stone wall and not the grass through it (what is solid has no face inside).
 */
export function layRelief(v: ComplexVoxels, m: ComplexMassing, buildings: readonly ComplexBuilding[]): void {
  if (!looksOf(buildings).some((t) => t.relief)) return;
  const g = v.grid;
  const plane = g.X * g.Y;
  const outer = outerGround(m);
  for (const b of buildings)
    for (const c of b.columns) {
      const look = lookAt(b, c.x, c.y, m.X);
      const out = [0, 1, 2, 3].map((d) => reliefOf(m, outer, look, c.x, c.y, d));
      const top = Math.min(g.Z, c.top * H);
      for (let d = 0; d < 4; d++) {
        if (!out[d]) continue;
        const [before, after] = turns(d);
        for (let u = -out[before]; u < C + out[after]; u++) {
          // Round the corner the last column of the wall goes on.
          const [sx, sy] = at(c.x, c.y, d, Math.max(0, Math.min(C - 1, u)), 0);
          // The skin at the ends of the strip: where the side beside it does not stand out, its last columns; round a corner, the corner's own.
          const end = u < (out[before] ? SKIN - out[before] : SKIN) || u >= C + (out[after] ? out[after] - SKIN : -SKIN);
          for (let o = 1; o <= out[d]; o++) {
            const [x, y] = at(c.x, c.y, d, u, -o);
            if (x < 0 || y < 0 || x >= g.X || y >= g.Y) continue;
            const skin = end || o > out[d] - SKIN;
            for (let z = 1; z < top; z++) {
              if (!skin && z >= SKIN && z < top - SKIN) continue;
              const code = g.cells[sx + sy * g.X + z * plane];
              const i = x + y * g.X + z * plane;
              if (code && !g.cells[i]) g.cells[i] = code;
            }
          }
        }
      }
    }
}

/** Lays the merlons of a complex in place, over the parapets its bricks left (`f`, a pattern a bay): the terraces a stair leads to, the tops of the towers. */
export function layMerlons(v: ComplexVoxels, m: ComplexMassing, buildings: readonly ComplexBuilding[], f: Fabric, plans: readonly RoofPlan[]): BattlementRun {
  const run: BattlementRun = { sides: 0, merlons: 0 };
  if (!looksOf(buildings).some((t) => t.parapet)) return run;
  const g = v.grid;
  const X = m.X, Y = m.Y;
  const plane = g.X * g.Y;
  const outer = outerGround(m);
  const terrace = new Set(plans.filter((p) => p.kind === 'terrace').flatMap((p) => p.bays.map(([x, y]) => x + y * X + p.layer * X * Y)));
  // The turret of a stair core on such a terrace: its flat lid of the terrace's floor, toothed at the rim.
  for (const b of buildings)
    if (b.typology.parapet === 'merlons')
      for (const c of b.columns) {
        const L = m.letter(c.x, c.y, c.top);
        if (L !== 'T' && L !== 'V') continue;
        const crest = v.colours.near(`${b.typology.id}:merlon`, 'merlo', b.typology.palette.trim);
        const floor = v.colours.near(`${b.typology.id}:lid`, 'lastrico', b.typology.palette.terrace);
        const rim = [0, 1, 2, 3].map((d) => !'TV'.includes(m.letter(c.x + DX[d], c.y + DY[d], c.top)));
        for (let y = 0; y < C; y++)
          for (let x = 0; x < C; x++) {
            // How far a voxel of the lid is from its nearest edge, and where along it.
            const near = [C - 1 - x, C - 1 - y, x, y].map((q, d) => (rim[d] ? q : C));
            const d = near.indexOf(Math.min(...near));
            for (const z of [H - 2, H - 1]) {
              const k = c.x * C + x + (c.y * C + y) * g.X + (c.top * H + z) * plane;
              if (!g.cells[k]) continue;
              if (near[d] >= 2) g.cells[k] = z === H - 1 ? 0 : floor;
              else g.cells[k] = z === H - 1 && !merlonAt(d % 2 === 0 ? y : x) ? 0 : crest;
            }
          }
      }
  for (const b of buildings)
    for (const c of b.columns) {
      const look = lookAt(b, c.x, c.y, X);
      if (look.parapet !== 'merlons') continue;
      const L = m.letter(c.x, c.y, c.top);
      const i = c.x + c.y * X + c.top * X * Y;
      const stone = v.colours.near(`${look.id}:facade:W`, 'muro', look.palette.wall);
      const dark = v.colours.near(`${look.id}:facade:w`, 'muro', shade(look.palette.wall, 0.9));
      const crest = v.colours.near(`${look.id}:merlon`, 'merlo', look.palette.trim);
      const z0 = c.top * H;
      const put = (x: number, y: number, z: number, colour: number) => {
        if (x < 0 || y < 0 || x >= g.X || y >= g.Y || z0 + z < 0 || z0 + z >= g.Z) return;
        const k = x + y * g.X + (z0 + z) * plane;
        if (!g.cells[k]) g.cells[k] = colour;
      };
      if (L !== 'W' && !(L === 'R' && terrace.has(i))) continue;
      const faces = f.set.patterns[f.at[i]].faces;
      // The sides with a parapet that look on the air: never against what stands as high.
      const edged = [0, 1, 2, 3].map((d) => faces[d].k === 'R' && m.letter(c.x + DX[d], c.y + DY[d], c.top) === 'A');
      // How far out the crown of each side goes: past the relief of its wall, on its corbels.
      const reach = [0, 1, 2, 3].map((d) => (edged[d] ? reliefOf(m, outer, look, c.x, c.y, d) + MERLONS.out : 0));
      for (let d = 0; d < 4; d++) {
        if (!edged[d]) continue;
        run.sides++;
        const [before, after] = turns(d);
        for (let u = -reach[before]; u < C + reach[after]; u++) {
          const tooth = merlonAt(u);
          for (let o = 1; o <= reach[d]; o++) {
            const [x, y] = at(c.x, c.y, d, u, -o);
            for (let z = 0; z < MERLONS.rail; z++) put(x, y, z, z === MERLONS.rail - 1 ? crest : stone);
            // The corbels, one under every merlon, a voxel less out at their foot.
            const over = o - (reach[d] - MERLONS.out);
            if (tooth && over >= 1) for (let z = 1; z <= MERLONS.corbel; z++) if (over === 1 || z <= MERLONS.corbel >> 1) put(x, y, -z, dark);
          }
          if (!tooth) continue;
          // The merlon on the outer edge of the parapet, as thick as the wall of a parapet and its overhang.
          for (let o = 0; o < 2 + MERLONS.out; o++) {
            const [x, y] = at(c.x, c.y, d, u, o - reach[d]);
            for (let z = MERLONS.rail; z < MERLONS.rail + MERLONS.tall; z++) put(x, y, z, z === MERLONS.rail + MERLONS.tall - 1 ? crest : stone);
          }
          if (u >= 0 && u < C && !merlonAt(u - 1)) run.merlons++;
        }
      }
    }
  g.alphabet = v.colours.alphabet;
  return run;
}
