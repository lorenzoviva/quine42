// The facades of the fifth trial (T568), a pass of dressing over the mass (the author's point 2: the detail is not in the bricks). The wave
// leaves plain walls and the doors of the structure; here every facade of every building is dressed as its building chose once (edifici.ts):
//
// - the **kernel lays it out**, the same for all the building's facades and all its storeys: the window axes from the rhythm of its bays
//   (one in the middle of a bay, two, or one every other bay, always on the same columns, so the windows stand one over the other), their
//   kind, sill and height; the storeys of the balconies; the storey lines of the string courses; the cornice's rows; the plinth's; the
//   downpipes at the ends; the signs beside a shop's door; the timber frame of a medieval house and the seeds of its braces; the fins of a
//   tower; the panels under a ribbon;
// - **one MarkovJunior program draws it** (`FACADE_XML`, one for every facade of every setting): frames, shutters, sills and lintels, the
//   pediment of a framed window, the arch of a medieval one, the round of a porthole, balconies with their railing, string courses, cornices
//   in one to three steps, the plinth and its rustication, gutters and downpipes, the signs, the braces of the timber frame grown along the
//   diagonal, the fins, and last the grain of the wall (stone, brick, concrete). It runs on a sheet with all the facades of a complex side by
//   side (one run, within the world's ceilings), in neutral letters; the kernel puts every facade back in its building's palette.
//
// A facade is the outer two voxels of the walls of a building's bays that give onto the open (a street, a yard, the air over a lower
// neighbour), never a party wall; in front of it six voxels of the outside, where what the program adds stands only over air.

import { compileMjx } from '../../../src/mj/model';
import { runOn, type Grid3 } from '../../../src/mj/engine';
import { hash32 } from '../../../src/kernel/rng';
import type { Semantics } from '../../../src/mj/random';
import type { Fabric } from '../grande/misure';
import { builtRole, type Typology, type Building } from './edifici';
import type { Massing } from './masse';
import { ALPHABET as STRUCTURE_ALPHABET, C, H } from './tasselli';
import type { Voxels } from './voxel';

/** Voxels of the outside in front of a facade, and of the wall. */
export const OUT = 6;
const WALL = 2;
/** Rows of a strip on the sheet: the outside, the wall, a row of blocked between two strips. */
const STRIP = OUT + WALL + 1;

/**
 * The program of the facades. Neutral letters; the kernel's marks: `~` any wall (W smooth, R stone, M brick, E concrete), N a door's frame,
 * D a doorway, F a storey line with its string course, K J I the cornice's rows (one, two, three voxels out), Z the plinth, j its joints, the
 * windows a (shutters) b (framed) c (French, over a balcony) n (ribbon) v (great glass) p (small, shutters) i (twin lights) r (arched)
 * o (porthole), B a balcony's slab, P a downpipe, S a sign, T the timber frame, X H the braces (up to the right, up to the left), V a fin,
 * U a panel. What it writes: L glass, f g frames, G shutters, k sills and lintels, C cornice, m string course, z plinth, b balcony, y railing,
 * h pipe, s sign, t timber, u panel, w the grain of the wall.
 */
export const FACADE_XML = `<sequence values="AxWRMENDFKJIZjabcnvpiroBPSTXHVULfgGkCmzyhstuwqe" symmetry="(x)">
  <union symbol="~" values="WRME"/>
  <union symbol="?" values="abcnvpiro"/>
  <color symbol="x" value="555555"/>
  <color symbol="W" value="d9a54a"/>
  <color symbol="R" value="c9a86a"/>
  <color symbol="M" value="a4523a"/>
  <color symbol="E" value="a39d90"/>
  <color symbol="N" value="2e2a26"/>
  <color symbol="D" value="000000"/>
  <color symbol="F" value="e6cf96"/>
  <color symbol="K" value="e6cf96"/>
  <color symbol="J" value="e6cf96"/>
  <color symbol="I" value="e6cf96"/>
  <color symbol="Z" value="6e6a64"/>
  <color symbol="j" value="5a5650"/>
  <color symbol="a" value="4f7fa8"/>
  <color symbol="b" value="4f7fa8"/>
  <color symbol="c" value="4f7fa8"/>
  <color symbol="n" value="4f7fa8"/>
  <color symbol="v" value="4f7fa8"/>
  <color symbol="p" value="4f7fa8"/>
  <color symbol="i" value="4f7fa8"/>
  <color symbol="r" value="4f7fa8"/>
  <color symbol="o" value="4f7fa8"/>
  <color symbol="B" value="e6cf96"/>
  <color symbol="P" value="3a3a3a"/>
  <color symbol="S" value="7a2e22"/>
  <color symbol="T" value="4a3424"/>
  <color symbol="X" value="4a3424"/>
  <color symbol="H" value="4a3424"/>
  <color symbol="V" value="c9a04a"/>
  <color symbol="U" value="5b8aa0"/>
  <color symbol="L" value="4f7fa8"/>
  <color symbol="f" value="2e2a26"/>
  <color symbol="g" value="5a3a22"/>
  <color symbol="G" value="2a6b34"/>
  <color symbol="k" value="e6cf96"/>
  <color symbol="C" value="e6cf96"/>
  <color symbol="m" value="e6cf96"/>
  <color symbol="z" value="6e6a64"/>
  <color symbol="y" value="2a2a2a"/>
  <color symbol="h" value="3a3a3a"/>
  <color symbol="s" value="7a2e22"/>
  <color symbol="t" value="4a3424"/>
  <color symbol="u" value="5b8aa0"/>
  <color symbol="w" value="c99a44"/>
  <color symbol="q" value="e6cf96"/>
  <color symbol="e" value="e6cf96"/>
  <!-- the arches of the medieval windows and the round of the portholes: their corners become wall -->
  <all in="*~ ~i" out="** *W" steps="1"/>
  <all in="*~ ~r" out="** *W" steps="2"/>
  <all in="*~ ~o" out="** *W" steps="2"/>
  <all in="~o *~" out="*W **" steps="2"/>
  <!-- the frames: a voxel of frame around every window (a great glass has a dark wooden one) -->
  <all>
    <rule in="~a" out="fa"/>
    <rule in="~ a" out="f a"/>
    <rule in="a ~" out="a f"/>
    <rule in="~b" out="fb"/>
    <rule in="~ b" out="f b"/>
    <rule in="b ~" out="b f"/>
    <rule in="~c" out="fc"/>
    <rule in="~ c" out="f c"/>
    <rule in="~p" out="fp"/>
    <rule in="~ p" out="f p"/>
    <rule in="p ~" out="p f"/>
    <rule in="~i" out="ki"/>
    <rule in="~ i" out="k i"/>
    <rule in="i ~" out="i k"/>
    <rule in="~r" out="kr"/>
    <rule in="~ r" out="k r"/>
    <rule in="r ~" out="r k"/>
    <rule in="~o" out="ho"/>
    <rule in="~ o" out="h o"/>
    <rule in="o ~" out="o h"/>
    <rule in="~v" out="gv"/>
    <rule in="~ v" out="g v"/>
    <rule in="v ~" out="v g"/>
    <rule in="~ n" out="k n"/>
    <rule in="n ~" out="n k"/>
  </all>
  <!-- sills under the windows, lintels over them: a voxel out -->
  <all>
    <rule in="*/a ./f" out="*/* k/*"/>
    <rule in="*/b ./f" out="*/* k/*"/>
    <rule in="*/p ./f" out="*/* k/*"/>
    <rule in="*/i ./k" out="*/* k/*"/>
    <rule in="*/r ./k" out="*/* k/*"/>
    <rule in="*/n ./k" out="*/* k/*"/>
    <rule in="./f */a" out="k/* */*"/>
    <rule in="./f */b" out="k/* */*"/>
    <rule in="./f */p" out="k/* */*"/>
  </all>
  <!-- the pediment of a framed window: a second step over its lintel, a voxel wider each side -->
  <all in="./~ k/f */b" out="q/* */* */*"/>
  <all in="q./*~" out="qq/**" steps="2"/>
  <!-- the deep reveal of a great glass: a ring of concrete a voxel out around its frame -->
  <all>
    <rule in="../~g" out="k*/**"/>
    <rule in="./~ */g" out="k/* */*"/>
  </all>
  <!-- the shutters: open against the wall either side of the window, four voxels wide -->
  <all>
    <rule in=".../~fa" out="G**/***"/>
    <rule in=".../~fp" out="G**/***"/>
  </all>
  <all in="G./*~" out="GG/**" steps="3"/>
  <!-- the balconies: the slab, its edge, a railing six voxels high on the edge -->
  <all>
    <rule in="./B" out="./e"/>
    <rule in=".B" out=".e"/>
  </all>
  <all in=". e" out="y e"/>
  <all in=". y" out="y y" steps="5"/>
  <all in="B" out="b"/>
  <all in="e" out="b"/>
  <!-- the string courses at the storey lines, a voxel out -->
  <all in="./F" out="m/m"/>
  <!-- the cornices: the rows a voxel out, two, three -->
  <all in="./K" out="C/C"/>
  <all in="././J" out="C/C/C"/>
  <all in="./././I" out="C/C/C/C"/>
  <!-- the plinth a voxel out; its joints stay in -->
  <all in="./Z" out="z/z"/>
  <!-- the timber frame, its braces grown along the diagonal until they meet a beam or a window -->
  <all in="T" out="t"/>
  <all symmetry="()">
    <rule in="*~ X*" out="*X **"/>
    <rule in="~* *H" out="H* **"/>
  </all>
  <all>
    <rule in="X" out="t"/>
    <rule in="H" out="t"/>
  </all>
  <!-- the fins of a tower, three voxels out -->
  <all in="./V" out="V/V" steps="3"/>
  <all in="V" out="t"/>
  <!-- the panels under the ribbons, the downpipes, the signs -->
  <all in="U" out="u"/>
  <all in="P" out="h"/>
  <all in="S" out="s"/>
  <!-- the windows: glass through the wall -->
  <all in="?/~" out="L/L"/>
  <all in="?" out="L"/>
  <!-- the grain of the wall: stone, brick, a little on concrete -->
  <prl in="./R" out="*/w" p="0.3" steps="1"/>
  <prl in="./M" out="*/w" p="0.35" steps="1"/>
  <prl in="./E" out="*/w" p="0.08" steps="1"/>
</sequence>`;

const SEM: Semantics = 'mj';
let program: ReturnType<typeof compileMjx> | undefined;
const programOf = () => (program ??= compileMjx(FACADE_XML, { size: [64, 64, 64], semantics: SEM }));

/** A side of a bay of a building that gives onto the open, at a storey. */
interface Side {
  b: number;
  d: number;
  bx: number;
  by: number;
  z: number;
}

export interface FacadeRun {
  facades: number;
  /** Cells of the largest sheet; the sheet's size; the windows and the balconies laid out. */
  cells: number;
  sheet: { X: number; Y: number; Z: number };
  ms: number;
  windows: number;
  balconies: number;
  /** Sheets whose program did not finish. */
  failed: number;
  side: number;
}

const DXs = [1, 0, -1, 0], DYs = [0, 1, 0, -1];
const INDOOR = new Set(['room', 'corridor', 'stair', 'core', 'turret']);
const wallLetter = (a: Typology) => (a.texture === 'pietra' ? 'R' : a.texture === 'mattoni' ? 'M' : a.texture === 'cemento' ? 'E' : 'W');

/** The window axes of a bay (voxels from its start along the facade) as the rhythm of the building's bays says. */
function axesOf(a: Typology, bayIndex: number): number[] {
  if (a.window === 'nastro' || a.window === 'vetrata') return [16];
  if (a.pitch === 2) return [8, 24];
  if (a.pitch === 0.5) return bayIndex % 2 ? [] : [16];
  return [16];
}

/**
 * Dresses the facades of a complex in place: lays out every facade of every building as its typology says, runs the program of the
 * facades on a sheet with all of them, puts them back in the buildings' palettes.
 */
export function dressFacades(v: Voxels, m: Massing, buildings: Building[], f: Fabric, seed: number): FacadeRun {
  const t0 = performance.now();
  const g = v.grid;
  const X = m.grid.X, Y = m.grid.Y;
  const bmap = v.bmap;
  const P = f.set.patterns;
  const sides: Side[] = [];
  for (const b of buildings)
    for (const c of b.columns)
      for (let z = 0; z < c.top; z++) {
        const p = P[f.at[c.x + c.y * X + z * X * Y]];
        if (!INDOOR.has(p.brick.family)) continue;
        for (let d = 0; d < 4; d++) {
          const nx = c.x + DXs[d], ny = c.y + DYs[d];
          const inside = nx >= 0 && ny >= 0 && nx < X && ny < Y;
          const nb = inside ? bmap[nx + ny * X] : -1;
          // Its own bay at that storey, or another building's: an inner wall or a party wall, never dressed.
          if (nb >= 0 && builtRole(m.letter(nx, ny, z))) continue;
          if (p.faces[d].k !== 'W' && p.faces[d].k !== 'D') continue;
          sides.push({ b: b.index, d, bx: c.x, by: c.y, z });
        }
      }
  // The facades: the sides of a building on one line and one orientation.
  const byLine = new Map<string, Side[]>();
  for (const s of sides) {
    const line = s.d % 2 === 0 ? s.bx : s.by;
    const k = `${s.b}|${s.d}|${line}`;
    byLine.set(k, [...(byLine.get(k) ?? []), s]);
  }
  // The voxel of the complex at (u, v, z) of a facade: u along it (from the start of its first bay), v from the far outside (0) to the wall.
  type Facade = { b: Building; d: number; line: number; a0: number; nb: number; zTop: number; sides: Side[] };
  const facades: Facade[] = [];
  for (const [k, ss] of byLine) {
    const [bi, d, line] = k.split('|').map(Number);
    const along = ss.map((s) => (d % 2 === 0 ? s.by : s.bx));
    const a0 = Math.min(...along), a1 = Math.max(...along);
    const zTop = Math.max(...ss.map((s) => s.z)) + 1;
    facades.push({ b: buildings[bi], d, line, a0, nb: a1 - a0 + 1, zTop, sides: ss });
  }
  const at = (fc: Facade, u: number, vv: number, z: number): [number, number, number] => {
    const along = fc.a0 * C + u;
    const off = vv - OUT; // 0, 1 the wall; < 0 the outside
    const base = fc.line * C;
    if (fc.d === 3) return [along, base + off, z];
    if (fc.d === 1) return [along, base + C - 1 - off, z];
    if (fc.d === 2) return [base + off, along, z];
    return [base + C - 1 - off, along, z];
  };
  // The sheet: the facades as strips, side by side along x up to 512 voxels, rows of strips along y.
  const W = Math.min(512, Math.max(...facades.map((fc) => fc.nb * C), 32));
  let cx = 0, cy = 0, rowH = 0;
  const place: Array<{ fc: Facade; x: number; y: number }> = [];
  for (const fc of [...facades].sort((a, b) => b.nb - a.nb)) {
    const w = fc.nb * C;
    if (cx + w > W) cx = 0, cy += STRIP, rowH = 0;
    place.push({ fc, x: cx, y: cy });
    cx += w;
    rowH = STRIP;
  }
  const SX = W, SY = cy + rowH, SZ = Math.max(...facades.map((fc) => fc.zTop * H + 2), 1);
  const letters = ['.', 'x', 'W', 'R', 'M', 'E', 'N', 'D', 'F', 'K', 'J', 'I', 'Z', 'j', 'a', 'b', 'c', 'n', 'v', 'p', 'i', 'r', 'o', 'B', 'P', 'S', 'T', 'X', 'H', 'V', 'U'];
  const L = (ch: string) => letters.indexOf(ch);
  const sheet = new Uint8Array(SX * SY * SZ).fill(L('x'));
  const put = (x: number, y: number, z: number, ch: string) => {
    if (x >= 0 && y >= 0 && z >= 0 && x < SX && y < SY && z < SZ) sheet[x + y * SX + z * SX * SY] = L(ch);
  };
  const get = (x: number, y: number, z: number) => (x >= 0 && y >= 0 && z >= 0 && x < SX && y < SY && z < SZ ? letters[sheet[x + y * SX + z * SX * SY]] : 'x');
  const solidAt = (gx: number, gy: number, gz: number) => gx < 0 || gy < 0 || gz < 0 || gx >= g.X || gy >= g.Y || gz >= g.Z || g.cells[gx + gy * g.X + gz * g.X * g.Y] !== 0;
  let windows = 0, balconies = 0;
  for (const { fc, x: sx, y: sy } of place) {
    const a = fc.b.typology;
    const wl = wallLetter(a);
    const exposed = new Set(fc.sides.map((s) => `${(fc.d % 2 === 0 ? s.by : s.bx) - fc.a0},${s.z}`));
    // The wall and the outside, from the wave's bricks and the complex's voxels.
    for (const s of fc.sides) {
      const k = (fc.d % 2 === 0 ? s.by : s.bx) - fc.a0;
      const p = P[f.at[s.bx + s.by * X + s.z * X * Y]];
      for (let z = 0; z < H; z++)
        for (let u = 0; u < C; u++) {
          const U = k * C + u, Z = s.z * H + z;
          for (let vv = 0; vv < OUT + WALL; vv++) {
            const [gx, gy, gz] = at(fc, U, vv, Z);
            if (vv >= OUT) {
              // The wall: the bay's own voxels on that side (u along the facade, the depth into the bay).
              const lx = gx - s.bx * C, ly = gy - s.by * C;
              const ch = STRUCTURE_ALPHABET[p.voxels.get(lx, ly, z)];
              put(sx + U, sy + vv, Z, ch === '.' ? 'D' : z < 2 ? 'F' : ch === 'N' ? 'N' : wl);
            } else put(sx + U, sy + vv, Z, solidAt(gx, gy, gz) ? 'x' : '.');
          }
        }
    }
    // The cornice's rows at the top of every column of the facade (under its roof's slab, the slab's edge).
    const tops = new Map<number, number>();
    for (const s of fc.sides) {
      const k = (fc.d % 2 === 0 ? s.by : s.bx) - fc.a0;
      tops.set(k, Math.max(tops.get(k) ?? 0, s.z + 1));
    }
    for (const [k, top] of tops) {
      const zt = top * H;
      // The roof's slab over the top storey, in the wall's plane: the cornice's top rows.
      for (let u = 0; u < C; u++)
        for (let z = zt; z < zt + 2; z++) for (let vv = OUT; vv < OUT + WALL; vv++) put(sx + k * C + u, sy + vv, z, wl);
      for (let u = 0; u < C; u++)
        for (let z = zt - 4; z < zt + 2; z++) {
          if (get(sx + k * C + u, sy + OUT, z) === 'D') continue;
          const row = z - zt;
          let ch: string | undefined;
          if (a.cornice === 'cornicione') ch = row >= 0 ? 'I' : row >= -2 ? 'J' : 'K';
          else if (a.cornice === 'semplice') ch = row >= -2 ? 'K' : undefined;
          else if (a.cornice === 'gronda') ch = row >= 0 ? 'K' : undefined;
          if (ch) put(sx + k * C + u, sy + OUT, z, ch);
        }
      // The gutter under the eave of a pitched roof: a channel two voxels out, at the slab.
      if (a.cornice === 'gronda') for (let u = 0; u < C; u++) if (get(sx + k * C + u, sy + OUT - 2, zt + 1) === '.') put(sx + k * C + u, sy + OUT - 2, zt + 1, 'P');
    }
    for (const s of fc.sides) {
      const k = (fc.d % 2 === 0 ? s.by : s.bx) - fc.a0;
      const z0 = s.z * H;
      const wallAt = (u: number, z: number) => '~WRME'.includes(get(sx + k * C + u, sy + OUT, z)) && '~WRME'.includes(get(sx + k * C + u, sy + OUT + 1, z));
      // The storey line: the string course (or the wall's own grain).
      for (let u = 0; u < C; u++)
        for (const z of [z0, z0 + 1]) if (get(sx + k * C + u, sy + OUT, z) === 'F') put(sx + k * C + u, sy + OUT, z, a.courses && s.z > 0 ? 'F' : wl);
      // The timber frame: posts at the bay's edges, beams over the storey line and under the next.
      if (a.timber)
        for (let u = 0; u < C; u++)
          for (let z = 2; z < H; z++) {
            const post = u <= 1 || u >= C - 2;
            const beam = z <= 3 || z >= H - 2;
            if ((post || beam) && wallAt(u, z0 + z)) put(sx + k * C + u, sy + OUT, z0 + z, 'T');
          }
      // The windows, on the axes of the rhythm: the same columns on every storey.
      const ground = s.z === 0;
      const balconyHere = !ground && (a.balconies === 'all' || (a.balconies === 'nobile' && s.z === 1) || (a.balconies === 'top' && s.z === fc.b.storeys - 1));
      const bayIndex = fc.d % 2 === 0 ? s.by : s.bx;
      const kind = a.window;
      const rects: Array<{ u0: number; u1: number; z0: number; z1: number; ch: string }> = [];
      if (kind === 'nastro') rects.push({ u0: 3, u1: 28, z0: z0 + a.sill, z1: z0 + a.sill + a.height - 1, ch: 'n' });
      else if (kind === 'vetrata') rects.push({ u0: 16 - a.width / 2, u1: 16 + a.width / 2 - 1, z0: z0 + a.sill, z1: z0 + a.sill + a.height - 1, ch: 'v' });
      else
        for (const ax of axesOf(a, bayIndex)) {
          const w = a.width;
          const ch = balconyHere && (kind === 'persiane' || kind === 'cornice') ? 'c' : kind === 'persiane' ? 'a' : kind === 'cornice' ? 'b' : kind === 'piccola' ? 'p' : kind === 'bifora' ? 'i' : kind === 'arco' ? 'r' : 'o';
          const zs = ch === 'c' ? z0 + 2 : z0 + a.sill;
          const ze = ch === 'c' ? z0 + 2 + 24 : z0 + a.sill + a.height - 1;
          if (kind === 'bifora') {
            rects.push({ u0: ax - 6, u1: ax - 2, z0: zs, z1: ze, ch });
            rects.push({ u0: ax + 1, u1: ax + 5, z0: zs, z1: ze, ch });
          } else rects.push({ u0: ax - Math.floor(w / 2), u1: ax + Math.ceil(w / 2) - 1, z0: zs, z1: ze, ch });
        }
      for (const r of rects) {
        // Only on a wall whole around it (never over a door, a frame, the corner of the bay).
        let ok = true;
        // (A French window goes down to the storey line: no margin under it.)
        for (let z = r.ch === 'c' ? r.z0 : r.z0 - 1; z <= r.z1 + 1 && ok; z++) for (let u = r.u0 - 1; u <= r.u1 + 1 && ok; u++) if (u < 0 || u >= C || (!wallAt(u, z) && !(a.timber && get(sx + k * C + u, sy + OUT, z) === 'T'))) ok = false;
        if (!ok) continue;
        windows++;
        for (let z = r.z0; z <= r.z1; z++) for (let u = r.u0; u <= r.u1; u++) put(sx + k * C + u, sy + OUT, z, r.ch);
        // A ribbon's mullions every eight voxels; the panels under it (the case popolari) or the fins at the bay's edges (the tower).
        if (r.ch === 'n') {
          for (let z = r.z0; z <= r.z1; z++) for (let u = r.u0 + 6; u < r.u1; u += 7) put(sx + k * C + u, sy + OUT, z, 'N');
          if (a.style === 'popolare') for (let z = z0 + 3; z < r.z0 - 1; z++) for (let u = r.u0; u <= r.u1; u++) if (wallAt(u, z)) put(sx + k * C + u, sy + OUT, z, 'U');
        }
        // The braces of a timber frame: from the lower corners of the panels either side of the window, up toward it.
        if (a.timber) {
          if (r.u0 >= 7) put(sx + k * C + 2, sy + OUT, z0 + 5, 'X');
          if (r.u1 <= C - 8) put(sx + k * C + C - 3, sy + OUT, z0 + 5, 'H');
        }
        // The balcony: a slab four voxels out, two wider than the window each side, at the storey line; only over the open.
        if (r.ch === 'c') {
          let free = true;
          for (let vv = OUT - 4; vv < OUT && free; vv++) for (let u = r.u0 - 2; u <= r.u1 + 2 && free; u++) for (let z = z0; z < z0 + 9; z++) if (get(sx + k * C + u, sy + vv, z) !== '.') free = false;
          if (free) {
            balconies++;
            for (let vv = OUT - 4; vv < OUT; vv++) for (let u = r.u0 - 2; u <= r.u1 + 2; u++) for (const z of [z0, z0 + 1]) put(sx + k * C + u, sy + vv, z, 'B');
          }
        }
      }
      // The plinth of the ground storey, on the wall the windows and the doors left (it never takes their place).
      if (s.z === 0 && a.plinth !== 'none') {
        const top = a.plinth === 'bugnato' ? H - 3 : a.plinth === 'pietra' ? 10 : 7;
        for (let u = 0; u < C; u++)
          for (let z = 2; z <= top; z++) {
            if (!wallAt(u, z)) continue;
            const joint = a.plinth === 'bugnato' && (z % 6 === 1 || (u + (Math.floor(z / 6) % 2) * 4) % 8 === 0);
            put(sx + k * C + u, sy + OUT, z, joint ? 'j' : 'Z');
          }
      }
      // The fins of a tower: at the bay's edges, the whole storey.
      if (a.style === 'torre') for (const u of [0, 1, C - 2, C - 1]) for (let z = z0 + 2; z < z0 + H; z++) if (wallAt(u, z)) put(sx + k * C + u, sy + OUT, z, 'V');
      // A sign beside a shop's door on the street: a board hung out of the wall.
      if (ground && a.signs && get(sx + k * C + 16, sy + OUT, 10) === 'D' && hash32(seed, s.bx, s.by, s.d) % 3 !== 0)
        for (let vv = OUT - 5; vv < OUT; vv++) for (let z = 18; z <= 24; z++) for (const u of [24, 25]) if (get(sx + k * C + u, sy + vv, z) === '.') put(sx + k * C + u, sy + vv, z, 'S');
    }
    // The downpipes at the two ends of the facade, from the cornice to the ground (a pitched roof's gutter, a terrace's drain).
    if (a.cornice !== 'none')
      for (const U of [2, fc.nb * C - 3]) {
        const k = Math.floor(U / C);
        const top = tops.get(k);
        if (top === undefined) continue;
        for (let z = 2; z < top * H; z++) if (get(sx + U, sy + OUT - 1, z) === '.' && exposed.has(`${k},${Math.floor(z / H)}`)) put(sx + U, sy + OUT - 1, z, 'P');
      }
  }
  // The program, on the sheet.
  const grid: Grid3 = { X: SX, Y: SY, Z: SZ, cells: sheet, alphabet: letters, log: [], epoch: 0 };
  const r = runOn(grid, programOf().program, hash32(seed, 777), 4_000_000, { side: 1024, cells: 64_000_000 }, { deadline: 60_000, semantics: SEM });
  // Back into the complex, in every building's palette.
  const shade = (hex: string, k: number) => {
    const n = parseInt(hex, 16);
    const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k)));
    return ((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0');
  };
  for (const { fc, x: sx, y: sy } of place) {
    const a = fc.b.typology, p = a.palette;
    const c = (key: string, name: string, color: string) => v.colours.code(`${a.id}:fac:${key}`, `${name} (${a.id})`, color);
    const glass = v.colours.code('shared:L', 'vetro', '4f7fa8');
    const iron = v.colours.code('shared:Y', 'ringhiera', '2a2a2a');
    const table: Record<string, number> = {
      W: c('W', 'muro', p.wall), R: c('W', 'muro', p.wall), M: c('W', 'muro', p.wall), E: c('W', 'muro', p.wall), F: c('W', 'muro', p.wall),
      w: c('w', 'muro, la grana', shade(p.wall, a.texture === 'mattoni' ? 0.82 : 0.9)),
      N: c('f', 'telaio', p.frame), f: c('f', 'telaio', p.frame), g: c('g', 'telaio di legno', p.accent),
      L: glass, G: c('G', 'persiana', p.shutter),
      k: c('k', 'davanzale', p.trim), q: c('k', 'davanzale', p.trim), C: c('C', 'cornice', p.trim), m: c('m', 'marcapiano', p.trim),
      z: c('z', 'zoccolo', p.wall2), j: c('j', 'giunto dello zoccolo', shade(p.wall2, 0.8)), Z: c('z', 'zoccolo', p.wall2),
      b: c('b', 'balcone', p.trim), y: iron, h: c('h', 'pluviale', a.texture === 'mattoni' ? 'b87333' : '4a4a4a'),
      s: c('s', 'insegna', p.sign), t: c('t', 'legno del graticcio', p.accent), u: c('u', 'pannello', p.accent),
    };
    for (const s of fc.sides) {
      const k = (fc.d % 2 === 0 ? s.by : s.bx) - fc.a0;
      // The bay's side and, over the top storey, the slab's edge (the cornice's top rows).
      const zEnd = s.z * H + H + (s.z + 1 === (fc.sides.filter((q) => (fc.d % 2 === 0 ? q.by : q.bx) - fc.a0 === k).reduce((mz, q) => Math.max(mz, q.z), 0) + 1) ? 2 : 0);
      for (let z = s.z * H; z < zEnd; z++)
        for (let u = 0; u < C; u++)
          for (let vv = 0; vv < OUT + WALL; vv++) {
            const ch = grid.alphabet[grid.cells[sx + k * C + u + (sy + vv) * SX + z * SX * SY]];
            if (ch === '.' || ch === 'x' || ch === 'D') continue;
            const to = table[ch];
            if (to === undefined) continue;
            const [gx, gy, gz] = at(fc, k * C + u, vv, z);
            if (gx < 0 || gy < 0 || gz < 0 || gx >= g.X || gy >= g.Y || gz >= g.Z) continue;
            g.cells[gx + gy * g.X + gz * g.X * g.Y] = to;
          }
    }
  }
  g.alphabet = v.colours.alphabet;
  return { facades: facades.length, cells: SX * SY * SZ, sheet: { X: SX, Y: SY, Z: SZ }, ms: performance.now() - t0, windows, balconies, failed: r.finished ? 0 : 1, side: W };
}
