// The roofs of the fifth trial (T568), a pass of their own on the outline of the mass (the author's point 3): pitched or hipped, with
// dormers or chimneys, never a terrace by chance. A terrace stays only where a stair leads to it (the rule 10 of the reachable roofs: a
// roof of T543's reached after the stitching, through a turret, a door or an outdoor stair); every other top of a building is roofed.
//
// The roof is a MarkovJunior program (`roofXml`), run by the game's engine on a crop of the complex around the roof: the kernel writes the
// footprint on the slab (the roof's bays, two voxels more where an eave hangs over the street), the seeds of the chimneys and of the dormers
// the building's typology asks, everything else solid as `x`. The program raises the dormers, then the roof level by level — a voxel of
// roof stands where the voxels under it and around it are roof or solid (a wall it leans on, a chimney, a dormer): on any outline it is the
// hipped roof (a pyramid on a square, a ridge on a rectangle, valleys in an L), and across one axis only the pitched one with its gables;
// the tiles alternate from a row to the next; the gables are wall; the chimneys rise through the roof and above it, capped; the dormers'
// fronts glazed, their own little hipped roof from the same rule.

import { compileMjx } from '../../../src/mj/model';
import { runOn, type Grid3 } from '../../../src/mj/engine';
import { hash32 } from '../../../src/kernel/rng';
import type { Semantics } from '../../../src/mj/random';
import type { Fabric } from '../grande/misure';
import { builtRole, type Building } from './edifici';
import type { Massing } from './masse';
import { C, H } from './tasselli';
import type { Voxels } from './voxel';

export type RoofKind = 'terrazza' | 'padiglione' | 'falde-x' | 'falde-y';

export interface RoofPlan {
  building: Building;
  /** The layer of bays of the roof: its slab at z = layer · 32. */
  layer: number;
  bays: Array<[number, number]>;
  kind: RoofKind;
  /** A stair leads to it (a terrace), or nothing does. */
  reached: boolean;
}

/**
 * The roofs of a complex: for every building the bays at the top of its columns (a terrace's or a pitched roof's slab, not the turret),
 * joined by side at the same layer. A roof a stair leads to (a reached bay of a terrace, `R`) stays a terrace; the others are pitched as
 * the building's typology says: across the long axis of a rectangle, hipped on any other outline.
 */
export function roofPlans(m: Massing, buildings: Building[], f: Fabric, reached: Uint8Array): RoofPlan[] {
  const X = m.grid.X, Y = m.grid.Y;
  const out: RoofPlan[] = [];
  for (const b of buildings) {
    const tops = new Map<string, number>();
    for (const c of b.columns) {
      const L = m.letter(c.x, c.y, c.top);
      if (L === 'R' || L === 'F') tops.set(`${c.x},${c.y}`, c.top);
    }
    const seen = new Set<string>();
    for (const [k, layer] of tops) {
      if (seen.has(k)) continue;
      const bays: Array<[number, number]> = [];
      const stack = [k];
      seen.add(k);
      while (stack.length) {
        const [x, y] = stack.pop()!.split(',').map(Number);
        bays.push([x, y]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const n = `${x + dx},${y + dy}`;
          if (!seen.has(n) && tops.get(n) === layer) seen.add(n), stack.push(n);
        }
      }
      const isReached = bays.some(([x, y]) => m.letter(x, y, layer) === 'R' && reached[x + y * X + layer * X * Y] && f.set.patterns[f.at[x + y * X + layer * X * Y]].brick.family === 'roof');
      let kind: RoofKind;
      if (isReached) kind = 'terrazza';
      else if (b.typology.roof === 'padiglione') kind = 'padiglione';
      else {
        const xs = bays.map((p) => p[0]), ys = bays.map((p) => p[1]);
        const w = Math.max(...xs) - Math.min(...xs) + 1, d = Math.max(...ys) - Math.min(...ys) + 1;
        kind = w * d !== bays.length ? 'padiglione' : w >= d ? 'falde-x' : 'falde-y';
      }
      out.push({ building: b, layer, bays, kind, reached: isReached });
    }
  }
  return out;
}

/** The program of a roof of a kind and a slope (a voxel up for one inward, or for two). */
export function roofXml(kind: Exclude<RoofKind, 'terrazza'>, slope: 1 | 0.5): string {
  const r = slope === 1 ? 1 : 2;
  const n = 2 * r + 1;
  // The window of a rule: n × n under the hipped roof, n along y (the ridge along x) or along x (the ridge along y) under the pitched one.
  const [nx, ny] = kind === 'padiglione' ? [n, n] : kind === 'falde-x' ? [1, n] : [n, 1];
  const [cx, cy] = kind === 'padiglione' ? [r, r] : kind === 'falde-x' ? [0, r] : [r, 0];
  const layer = (f: (x: number, y: number) => string) => [...Array(ny)].map((_v, y) => [...Array(nx)].map((_w, x) => f(x, y)).join('')).join('/');
  // The cells under the new one all roof or solid (U), the one right under it roof (u a b); the new one alternates a and b.
  const rise = (center: string, write: string) => {
    const at = (x: number, y: number) => x === cx && y === cy;
    const inTop = layer((x, y) => (at(x, y) ? '.' : '*'));
    const inBottom = layer((x, y) => (at(x, y) ? center : 'U'));
    const outTop = layer((x, y) => (at(x, y) ? write : '*'));
    const outBottom = layer(() => '*');
    return `<rule in="${inTop} ${inBottom}" out="${outTop} ${outBottom}"/>`;
  };
  const gable = kind === 'falde-x' ? ['<rule in=".a" out=".w"/>', '<rule in=".b" out=".w"/>', '<rule in="a." out="w."/>', '<rule in="b." out="w."/>'] : kind === 'falde-y' ? ['<rule in="./a" out="./w"/>', '<rule in="./b" out="./w"/>', '<rule in="a/." out="w/."/>', '<rule in="b/." out="w/."/>'] : [];
  return `<sequence values="Oxucdgabwk" symmetry="()">
  <union symbol="U" values="uabxcdgw"/>
  <color symbol="x" value="555555"/>
  <color symbol="u" value="b5562f"/>
  <color symbol="a" value="b5562f"/>
  <color symbol="b" value="9c4527"/>
  <color symbol="c" value="8c8273"/>
  <color symbol="k" value="4a4640"/>
  <color symbol="d" value="d8d0c0"/>
  <color symbol="g" value="4f7fa8"/>
  <color symbol="w" value="d8d0c0"/>
  <!-- the dormers: their walls and their window rise from the slab -->
  <all in=". d" out="d d" steps="12"/>
  <all in=". g" out="g g" steps="10"/>
  <all in="[.ab] g" out="* d" steps="2"/>
  <!-- the roof, a level at a time: a voxel where all under it is roof or solid, the tiles of a row and of the next -->
  <all>
    ${rise('[ub]', 'a')}
    ${rise('a', 'b')}
    ${rise('d', 'a')}
  </all>
  ${gable.length ? `<!-- the gables are wall -->\n  <all>\n    ${gable.join('\n    ')}\n  </all>` : ''}
  <!-- the chimneys through the roof, above it, capped -->
  <all in="[abu] c" out="c c"/>
  <all in=". c" out="c c" steps="7"/>
  <all in=". c" out="k c" steps="1"/>
</sequence>`;
}

const compiled = new Map<string, ReturnType<typeof compileMjx>>();
const SEM: Semantics = 'mj';
function programOf(kind: Exclude<RoofKind, 'terrazza'>, slope: 1 | 0.5) {
  const k = `${kind}|${slope}`;
  if (!compiled.has(k)) compiled.set(k, compileMjx(roofXml(kind, slope), { size: [64, 64, 64], semantics: SEM }));
  return compiled.get(k)!;
}

export interface RoofRun {
  plans: RoofPlan[];
  ms: number;
  /** The largest crop a roof ran on, its cells; the chimneys and the dormers written. */
  cells: number;
  chimneys: number;
  dormers: number;
  /** Roofs whose program did not finish (none expected). */
  failed: number;
}

/**
 * Roofs a complex in place: every pitched plan in its crop (a bay around it, from its slab up), the program run by the engine, what it
 * wrote put back in the building's palette. A terrace stays as the wave and the stitching left it.
 */
export function roofComplex(v: Voxels, m: Massing, plans: RoofPlan[], seed: number): RoofRun {
  const t0 = performance.now();
  const g = v.grid;
  const X = m.grid.X, Y = m.grid.Y;
  let cells = 0, chimneys = 0, dormers = 0, failed = 0;
  for (const plan of plans) {
    if (plan.kind === 'terrazza') continue;
    const a = plan.building.typology;
    const own = new Set(plan.bays.map(([x, y]) => `${x},${y}`));
    const xs = plan.bays.map((p) => p[0]), ys = plan.bays.map((p) => p[1]);
    const bx0 = Math.min(...xs) - 1, by0 = Math.min(...ys) - 1, bx1 = Math.max(...xs) + 1, by1 = Math.max(...ys) + 1;
    const z0 = plan.layer * H + 2;
    // The roof's height: what its outline asks at its slope, within the grid (a deep footprint at 45° may not fit: then the low slope).
    const depth = Math.min(bx1 - bx0 - 1, by1 - by0 - 1) * C;
    let slope: 1 | 0.5 = a.slope;
    const room = g.Z - z0 - 1;
    if (slope === 1 && depth / 2 + 10 > room) slope = 0.5;
    const top = Math.min(g.Z, z0 + Math.ceil((slope * depth) / 2) + 14);
    const ox = bx0 * C, oy = by0 * C;
    const W = (bx1 - bx0 + 1) * C, D = (by1 - by0 + 1) * C, Z = top - z0;
    if (Z < 4) continue;
    cells = Math.max(cells, W * D * Z);
    // The crop: solid is x, air is air; the roof's own bays cleared above the slab (their parapets and what stood on them go).
    const alphabet = ['.', 'x', 'u', 'c', 'd', 'g'];
    const L = (ch: string) => alphabet.indexOf(ch);
    const cellsOf = new Uint8Array(W * D * Z);
    const inside = (gx: number, gy: number) => gx >= 0 && gy >= 0 && gx < g.X && gy < g.Y;
    for (let z = 0; z < Z; z++)
      for (let y = 0; y < D; y++)
        for (let x = 0; x < W; x++) {
          const gx = ox + x, gy = oy + y, gz = z0 + z;
          const mine = own.has(`${Math.floor(gx / C)},${Math.floor(gy / C)}`);
          if (mine) g.cells[gx + gy * g.X + gz * g.X * g.Y] = 0;
          cellsOf[x + y * W + z * W * D] = inside(gx, gy) && g.cells[gx + gy * g.X + gz * g.X * g.Y] ? L('x') : L('.');
        }
    // The footprint on the slab, and the eaves: two voxels over a side that gives onto the open (no building at that height there).
    const isOpen = (bx: number, by: number) => {
      if (bx < 0 || by < 0 || bx >= X || by >= Y) return true;
      if (own.has(`${bx},${by}`)) return false;
      return !builtRole(m.letter(bx, by, plan.layer));
    };
    const eave = plan.kind === 'padiglione' ? [true, true, true, true] : plan.kind === 'falde-x' ? [false, true, false, true] : [true, false, true, false];
    const foot = (x: number, y: number) => {
      if (x < 0 || y < 0 || x >= W || y >= D) return;
      if (cellsOf[x + y * W] === L('.')) cellsOf[x + y * W] = L('u');
    };
    for (const [bx, by] of plan.bays) {
      for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) cellsOf[(bx - bx0) * C + x + ((by - by0) * C + y) * W] = L('u');
      const DXs = [1, 0, -1, 0], DYs = [0, 1, 0, -1];
      for (let d = 0; d < 4; d++) {
        if (!eave[d] || !isOpen(bx + DXs[d], by + DYs[d])) continue;
        for (let k = 0; k < C; k++)
          for (let o = 1; o <= 2; o++) {
            const lx = (bx - bx0) * C, ly = (by - by0) * C;
            if (d === 0) foot(lx + C - 1 + o, ly + k);
            if (d === 2) foot(lx - o, ly + k);
            if (d === 1) foot(lx + k, ly + C - 1 + o);
            if (d === 3) foot(lx + k, ly - o);
          }
      }
    }
    // The chimneys: the typology's number, on the bays farthest from the eaves (by a hash among the equal ones), 4 × 4 in the bay's middle.
    const dist = new Map<string, number>();
    for (const [bx, by] of plan.bays) {
      let dmin = 99;
      for (let r = 0; r < 8 && dmin === 99; r++)
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && !own.has(`${bx + dx},${by + dy}`)) dmin = Math.min(dmin, r);
      dist.set(`${bx},${by}`, dmin);
    }
    const ranked = [...plan.bays].sort((p, q) => dist.get(`${q[0]},${q[1]}`)! - dist.get(`${p[0]},${p[1]}`)! || hash32(seed, p[0], p[1], 7) - hash32(seed, q[0], q[1], 7));
    for (const [bx, by] of ranked.slice(0, Math.min(a.chimneys, Math.max(1, Math.floor(plan.bays.length / 2))))) {
      const lx = (bx - bx0) * C + 9 + (hash32(seed, bx, by, 3) % 10), ly = (by - by0) * C + 9 + (hash32(seed, bx, by, 5) % 10);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) cellsOf[lx + x + (ly + y) * W] = L('c');
      chimneys++;
    }
    // The dormers: on the eaves of a roof at least two bays deep, one in every bay of an eave, in its middle (over the facade's windows).
    if (a.dormers && Math.min(bx1 - bx0 - 1, by1 - by0 - 1) >= 2)
      for (const [bx, by] of plan.bays)
        for (let d = 0; d < 4; d++) {
          const DXs = [1, 0, -1, 0], DYs = [0, 1, 0, -1];
          if (!eave[d] || !isOpen(bx + DXs[d], by + DYs[d])) continue;
          if ((bx + by) % 2) continue;
          const lx = (bx - bx0) * C, ly = (by - by0) * C;
          // u along the eave (10 wide, 11-20), v inward from the facade (0-9); the window the middle 4, from the third voxel up.
          for (let v2 = 0; v2 < 10; v2++)
            for (let u = 11; u <= 20; u++) {
              const [x, y] = d === 0 ? [lx + C - 1 - v2, ly + u] : d === 2 ? [lx + v2, ly + u] : d === 1 ? [lx + u, ly + C - 1 - v2] : [lx + u, ly + v2];
              cellsOf[x + y * W] = L('d');
              if (v2 === 0 && u >= 14 && u <= 17) cellsOf[x + y * W + 2 * W * D] = L('g');
            }
          dormers++;
        }
    const grid: Grid3 = { X: W, Y: D, Z, cells: cellsOf, alphabet, log: [], epoch: 0 };
    const p = programOf(plan.kind, slope);
    const r = runOn(grid, p.program, hash32(seed, plan.building.index, plan.layer), 2_000_000, { side: 1024, cells: 64_000_000 }, { deadline: 20_000, semantics: SEM });
    if (!r.finished) failed++;
    // Back into the complex, in the building's palette.
    const code = (key: string, name: string, color: string) => v.colours.code(`${a.id}:roof:${key}`, name, color);
    const write: Record<string, number> = {
      u: code('a', `tegole (${a.id})`, a.palette.roof),
      a: code('a', `tegole (${a.id})`, a.palette.roof),
      b: code('b', `tegole, l'altro filare (${a.id})`, a.palette.roof2),
      w: code('w', `timpano (${a.id})`, a.palette.wall),
      d: code('w', `timpano (${a.id})`, a.palette.wall),
      c: code('c', `comignolo (${a.id})`, a.palette.wall2),
      k: code('k', `cappello del comignolo (${a.id})`, a.palette.trim),
      g: v.colours.code('shared:L', 'vetro', '4f7fa8'),
    };
    for (let z = 0; z < Z; z++)
      for (let y = 0; y < D; y++)
        for (let x = 0; x < W; x++) {
          const ch = grid.alphabet[grid.cells[x + y * W + z * W * D]];
          const to = write[ch];
          if (to === undefined) continue;
          const gx = ox + x, gy = oy + y;
          if (inside(gx, gy)) g.cells[gx + gy * g.X + (z0 + z) * g.X * g.Y] = to;
        }
  }
  g.alphabet = v.colours.alphabet;
  return { plans, ms: performance.now() - t0, cells, chimneys, dormers, failed };
}
