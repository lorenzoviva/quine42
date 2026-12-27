// The two passes over the mass of a complex (T592, M2; docs/design/strutture-modulari.md § 14.2, ADR-0297): the dressing of the facades and
// the roofs, programs of the kernel (the author's D2 A to T568: one for every setting, in the kernel, never in a brick). Ported from the
// fifth trial (lab/strutture-modulari/coerenti/facciate.ts, tetti.ts), the values in English (ADR-0153).
//
// - **The facades**: the kernel lays out every facade of every building as its typology says, the same for all its facades and storeys (the
//   window axes from the rhythm of its bays, always on the same columns, so the windows stand one over the other; the storeys of the
//   balconies; the string courses, the cornice, the plinth; the downpipes; the signs beside a shop's door; the timber frame and the seeds of
//   its braces; the fins; the panels under a ribbon), and **one MarkovJunior program** (`FACADE_XML`) draws it on a sheet with all the
//   facades of the complex side by side; the kernel puts every facade back in its building's palette. A facade is the outer two voxels of
//   the walls of a building's bays that give onto the open (a street, a yard, the air over a lower neighbour), never a party wall.
// - **The roofs**: for every building the tops of its columns, joined by side at the same layer; a top a stair leads to (a reached bay of a
//   terrace) stays a terrace (the author's D7 A: never a terrace by chance), the others are roofed, pitched across the long axis of a
//   rectangle or hipped on any other outline; **one MarkovJunior program** a kind and a slope (`roofXml`) raises the roof level by level on
//   a crop of the complex (a voxel of roof where all under it is roof or solid), with the chimneys and the dormers its typology asks.
//
// - **What defends** (T837): the slits of a wall that is not lived behind (the window `slit`), the arch of a gate through a building, a wing of a
//   building in its own typology (`ComplexBuilding.looks`: the towers of a wall); the merlons over its parapets are battlements.ts's.
// - **The ornaments of a typology** (T616, ADR-0318: the Victorian London of orichalcum): the facades lay out the clock's dial on the top
//   storey, the gears and flywheels between two bays, the copper pipes from a storey to the next (`clockOf`, `layGears`, `layPipes`); the
//   roofs grow the iron stacks of a works in their program and lay the lantern on a dome's crown (`crownLantern`); never on the ground
//   storey, before a floor a body stands on or over a door.
//
// Both run in the engine within the world's limits (`FORM_LIMITS`), under the contract's semantics; what they write is only look: a body's
// way is decided by the bricks and proved by the kernel's walk on the voxels they leave (complex.ts).

import { compileMjx } from '../mj/model';
import { runOn, type Grid3 } from '../mj/engine';
import { FORM_LIMITS } from '../mj/run';
import { hash32 } from './rng';
import { BAY, STOREY, type Fabric } from './bricks';
import { builtRole } from './brickfabric';
import type { ComplexBuilding, ComplexMassing, ComplexVoxels, TypologySpec } from './complex';
import type { ComplexPlan, DoorType, PlanUse } from './complexplan';

const C = BAY, H = STOREY;
const DXs = [1, 0, -1, 0], DYs = [0, 1, 0, -1];

// ---------------------------------------------------------------- the facades

/** Voxels of the outside in front of a facade, and of the wall. */
export const FACADE_OUT = 6;
const WALL = 2;
/** Rows of a strip on the sheet: the outside, the wall, a row of blocked between two strips. */
const STRIP = FACADE_OUT + WALL + 1;

/**
 * The program of the facades. Neutral letters; the kernel's marks: `~` any wall (W smooth, R stone, M brick, E concrete), N a door's frame,
 * D a doorway, F a storey line with its string course, K J I the cornice's rows (one, two, three voxels out), Z the plinth, j its joints, the
 * windows a (shutters) b (framed) c (French, over a balcony) n (ribbon) v (great glass) p (small, shutters) i (twin lights) r (arched)
 * o (porthole) l (a slit, T837: cut through the outer half of the wall, dark behind: d), B a balcony's slab, P a downpipe, S a sign, T the timber frame, X H the braces (up to the right, up to the left), V a fin,
 * U a panel; the steampunk's ornaments (T616) O a clock's dial, Q its brass (the bezel, the hub, a gear, a flange), Y a copper pipe, which
 * stay as the kernel lays them out. What it writes: L glass, f g frames, G shutters, k sills and lintels, C cornice, m string course, z
 * plinth, b balcony, y railing, h pipe, s sign, t timber, u panel, w the grain of the wall.
 */
export const FACADE_XML = `<sequence values="AxWRMENDFKJIZjabcnvpiroBPSTXHVUOQYLfgGkCmzyhstuwqeld" symmetry="(x)">
  <union symbol="~" values="WRME"/>
  <union symbol="?" values="abcnvpiro"/>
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
  <!-- the slits (T837): the outer half of the wall cut away, the dark behind -->
  <all in="l/~" out="d/l"/>
  <!-- the windows: glass through the wall -->
  <all in="?/~" out="L/L"/>
  <all in="?" out="L"/>
  <!-- the grain of the wall: stone, brick, a little on concrete -->
  <prl in="./R" out="*/w" p="0.3" steps="1"/>
  <prl in="./M" out="*/w" p="0.35" steps="1"/>
  <prl in="./E" out="*/w" p="0.08" steps="1"/>
</sequence>`;

/** The letters of the sheet before the program, in order: the program's values and the kernel's marks. */
const SHEET_LETTERS = ['.', 'x', 'W', 'R', 'M', 'E', 'N', 'D', 'F', 'K', 'J', 'I', 'Z', 'j', 'a', 'b', 'c', 'n', 'v', 'p', 'i', 'r', 'o', 'B', 'P', 'S', 'T', 'X', 'H', 'V', 'U', 'O', 'Q', 'Y', 'l'];

let facadeProgram: ReturnType<typeof compileMjx> | undefined;
const facadeProgramOf = () => (facadeProgram ??= compileMjx(FACADE_XML, { size: [64, 64, 64] }));

/** A side of a bay of a building that gives onto the open, at a storey. */
interface Side {
  b: number;
  d: number;
  bx: number;
  by: number;
  z: number;
  /** A side of the stair core or of its turret (T593: the typology's `stairwell`). */
  core: boolean;
  /** An end of a gate through the building (T837). */
  gate?: true;
  /** What it wears (T837): its wing's typology, else its building's. */
  look: TypologySpec;
}

export interface FacadeRun {
  facades: number;
  /** Cells of the sheet, its size; the windows and the balconies laid out. */
  cells: number;
  sheet: { X: number; Y: number; Z: number };
  ms: number;
  windows: number;
  balconies: number;
  /** The program of the facades did not finish on the sheet. */
  failed: number;
  /** The steampunk's ornaments laid out (T616): the clocks' dials, the gears and the flywheels, the copper pipes. */
  ornaments: { clocks: number; gears: number; pipes: number };
}

const INDOOR = new Set(['room', 'corridor', 'stair', 'core', 'turret']);
/** What a column of a building wears (T837): its wing's typology, else the building's. */
export const lookAt = (b: Pick<ComplexBuilding, 'typology' | 'looks'>, x: number, y: number, X: number): TypologySpec => b.looks?.get(x + y * X) ?? b.typology;
const wallLetter = (a: TypologySpec) => (a.texture === 'stone' ? 'R' : a.texture === 'brick' ? 'M' : a.texture === 'concrete' ? 'E' : 'W');

/** The window axes of a bay (voxels from its start along the facade) as the rhythm of the building's bays says. */
function axesOf(a: TypologySpec, bayIndex: number): number[] {
  if (a.window === 'ribbon' || a.window === 'glazing') return [16];
  if (a.pitch === 2) return [8, 24];
  if (a.pitch === 0.5) return bayIndex % 2 ? [] : [16];
  return [16];
}

/** A hex colour a shade darker (k < 1) or lighter. */
export function shade(hex: string, k: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k)));
  return ((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0');
}

// ---------------------------------------------------------------- the steampunk's ornaments (T616)

/** A facade on the sheet as its ornaments see it: `U` along it from the start of its first bay, `vv` from the far outside (0) to the wall. */
interface FacadeSheet {
  get: (U: number, vv: number, z: number) => string;
  put: (U: number, vv: number, z: number, ch: string) => void;
}

/** A clock's dial (T616): its centre along the facade and in height, its radius, the storey it stands on. */
export interface Dial {
  u: number;
  z: number;
  r: number;
  storey: number;
}

/** The ornaments' bounds (T616): the radius of a clock's dial, of a gear, the width of a pipe, its collars every so many voxels. */
export const ORNAMENTS = { dial: 11, gear: 6, pipe: 3, pipeEvery: 10 } as const;

const wallish = (ch: string) => '~WRMET'.includes(ch);
/** A floor a body stands on before a storey of a facade over [U0, U1] (a landing, a terrace, a bridge, the ground): ornaments keep away. */
function floorBefore(s: FacadeSheet, U0: number, U1: number, z0: number): boolean {
  for (let U = U0; U <= U1; U++) for (let vv = 0; vv < FACADE_OUT; vv++) for (const z of [z0, z0 + 1, z0 + 2]) if (s.get(U, vv, z) === 'x') return true;
  return false;
}

/**
 * Where a facade's clock stands (T616, the author's «orologi a quadrante sulle torri d'angolo e sulle facciate»): on its top storey, on the
 * axis of its middle bay (of the one left of the middle on an even facade) in place of its window, so the windows stay one over the other and
 * the bays at one step (its dial of opal glass reads as a window to the measures, `facadeCoherence`); where the wall behind the whole dial
 * is whole, the air before it free, and no floor a body stands on before that storey. Undefined where it does not fit.
 */
function clockOf(nb: number, storey: number, wall: (U: number, z: number) => boolean, s: FacadeSheet): Dial | undefined {
  if (storey < 1) return undefined;
  const r = ORNAMENTS.dial;
  const u = Math.floor((nb - 1) / 2) * C + C / 2, z = storey * H + 16;
  for (let dz = -r; dz <= r; dz++)
    for (let du = -r; du <= r; du++) {
      if (du * du + dz * dz > (r + 0.5) ** 2) continue;
      if (!wall(u + du, z + dz)) return undefined;
      for (let vv = FACADE_OUT - 3; vv < FACADE_OUT; vv++) if (s.get(u + du, vv, z + dz) !== '.') return undefined;
    }
  if (floorBefore(s, u - r - 2, u + r + 2, storey * H)) return undefined;
  return { u, z, r, storey };
}

/**
 * Draws a clock (T616): its dial of opal glass in the wall itself (marks `O`, where the window was: the measures read it as one), its bezel of
 * brass in the wall and a voxel out (`Q`), before the dial the hours and the hands (`N`, the frame's colour) and the hub of brass.
 */
function drawClock(s: FacadeSheet, d: Dial): number {
  const { u, z, r } = d;
  const out = FACADE_OUT - 1;
  for (let dz = -r; dz <= r; dz++)
    for (let du = -r; du <= r; du++) {
      const q = Math.hypot(du, dz);
      if (q > r + 0.5) continue;
      if (q > r - 1.5) for (const vv of [FACADE_OUT, out]) s.put(u + du, vv, z + dz, 'Q');
      else s.put(u + du, FACADE_OUT, z + dz, 'O');
    }
  for (let h = 0; h < 12; h++) {
    const a = (h * Math.PI) / 6;
    s.put(u + Math.round(Math.sin(a) * (r - 3)), out, z + Math.round(Math.cos(a) * (r - 3)), 'N');
  }
  // The hands: the hours toward ten, the minutes toward two, as the clocks of the shops show them; the hub of brass.
  const hand = (a: number, len: number) => {
    for (let t = 0; t <= len; t += 0.5) s.put(u + Math.round(Math.sin(a) * t), out, z + Math.round(Math.cos(a) * t), 'N');
  };
  hand(-Math.PI / 3, r - 5);
  hand(Math.PI / 3, r - 3);
  for (const vv of [out, out - 1]) s.put(u, vv, z, 'Q');
  return 1;
}

/**
 * Lays gears and flywheels of brass on a facade (T616): at the edge between two bays of a storey above the ground, between their windows,
 * on about two edges in five, where the wall (or its timber) is whole around it, the air before it free and no floor before the storey.
 */
function layGears(s: FacadeSheet, nb: number, exposed: ReadonlySet<string>, seed: number): number {
  let n = 0;
  const R = ORNAMENTS.gear;
  for (const key of exposed) {
    const [k, sz] = key.split(',').map(Number);
    if (sz < 1 || k + 1 >= nb || !exposed.has(`${k + 1},${sz}`) || hash32(seed, k, sz) % 5 >= 2) continue;
    const u = (k + 1) * C, z = sz * H + 15;
    let ok = !floorBefore(s, u - R - 2, u + R + 2, sz * H);
    for (let dz = -R - 1; dz <= R + 1 && ok; dz++)
      for (let du = -R - 1; du <= R + 1 && ok; du++) {
        if (!wallish(s.get(u + du, FACADE_OUT, z + dz))) ok = false;
        else for (let vv = FACADE_OUT - 2; vv < FACADE_OUT; vv++) if (s.get(u + du, vv, z + dz) !== '.') ok = false;
      }
    if (!ok) continue;
    const flywheel = hash32(seed, k, sz, 1) % 3 === 0;
    for (let dz = -R; dz <= R; dz++)
      for (let du = -R; du <= R; du++) {
        const q = Math.hypot(du + 0.5, dz + 0.5);
        const a = Math.atan2(dz + 0.5, du + 0.5);
        const tooth = Math.floor(((a + Math.PI) / (2 * Math.PI)) * 20) % 2 === 0;
        const spoke = Math.abs(du + 0.5) < 1 || Math.abs(dz + 0.5) < 1;
        const solid = flywheel ? (q >= R - 1.6 && q <= R + 0.4) || (q < R - 1.6 && spoke) : q <= R - 1.6 ? q <= 1.8 || q >= 3.4 || spoke : q <= R + 0.4 && tooth;
        if (solid) s.put(u + du, FACADE_OUT - 1, z + dz, 'Q');
        if (q <= 1.2) s.put(u + du, FACADE_OUT - 2, z + dz, 'Q');
      }
    n++;
  }
  return n;
}

/**
 * Lays the copper pipes of a facade (T616, the author's «tubi che escono dalla facciata e rientrano in altri punti»): from a storey above the
 * ground to the one over it, on about one storey in two, a pipe leaves the wall between two windows (or at an end of the facade), rises
 * before the facade three voxels out past the storey line, on some runs along over the windows to the next place between two windows, and
 * goes back into the wall a storey higher; its flanges and collars of brass. Only where the wall is whole at its two ends, the air of its way
 * free, no doorway behind it and no floor before its storeys (a body never meets it).
 */
function layPipes(s: FacadeSheet, nb: number, exposed: ReadonlySet<string>, top: number, seed: number): number {
  const P = ORNAMENTS.pipe;
  // Where a pipe may leave or enter the wall: the edges between two bays, and the two ends of the facade inside its downpipes.
  const legs = [5, ...Array.from({ length: Math.max(0, nb - 1) }, (_v, e) => (e + 1) * C - 1), nb * C - 6 - P];
  const deep = [FACADE_OUT - 3, FACADE_OUT - 2];
  let n = 0;
  for (let sz = 1; sz < top; sz++) {
    if (hash32(seed, sz) % 3 === 0) continue;
    // The places to leave the wall in an order of the seed's, until one has its way.
    const first = hash32(seed, sz, 1) % legs.length;
    for (let j = 0; j < legs.length && !laid(sz, legs[(first + j) % legs.length], (first + j) % legs.length); j++);
  }
  return n;

  function laid(sz: number, A: number, i: number): boolean {
    // On some, the run over the windows to the next place (an L); else straight up (a ⊐).
    const B = hash32(seed, sz, 2) % 2 && legs[i + 1] !== undefined ? legs[i + 1] : A;
    const low = sz * H + 12, high = low + H;
    const lo = Math.min(A, B), hi = Math.max(A, B) + P - 1;
    let ok = !floorBefore(s, lo - 2, hi + 2, sz * H) && !floorBefore(s, lo - 2, hi + 2, (sz + 1) * H);
    for (let U = lo - 1; U <= hi + 1 && ok; U++) for (const z of [sz, sz + 1]) if (!exposed.has(`${Math.floor(Math.max(0, Math.min(nb * C - 1, U)) / C)},${z}`)) ok = false;
    for (const [L, z0] of [[A, low], [B, high]])
      for (let z = z0 - 1; z <= z0 + P && ok; z++) for (let U = L - 1; U <= L + P; U++) if (!wallish(s.get(U, FACADE_OUT, z))) ok = false;
    const way: Array<[number, number, number]> = [];
    for (let z = low; z < high + P; z++) for (let U = A; U < A + P; U++) for (const vv of deep) way.push([U, vv, z]);
    for (let U = lo; U <= hi; U++) for (let z = high; z < high + P; z++) for (const vv of deep) way.push([U, vv, z]);
    for (const [L, z0] of [[A, low], [B, high]]) for (let U = L; U < L + P; U++) for (let z = z0; z < z0 + P; z++) way.push([U, FACADE_OUT - 1, z]);
    for (const [U, , z] of way) if (ok && s.get(U, FACADE_OUT, z) === 'D') ok = false;
    for (const [U, vv, z] of way) if (ok && s.get(U, vv, z) !== '.') ok = false;
    if (!ok) return false;
    for (const [U, vv, z] of way) s.put(U, vv, z, 'Y');
    // The flanges where it leaves and enters the wall, the collars along its rise.
    for (const [L, z0] of [[A, low], [B, high]]) for (let z = z0 - 1; z <= z0 + P; z++) for (let U = L - 1; U <= L + P; U++) if (s.get(U, FACADE_OUT - 1, z) === '.') s.put(U, FACADE_OUT - 1, z, 'Q');
    for (let z = low + ORNAMENTS.pipeEvery; z < high - 2; z += ORNAMENTS.pipeEvery)
      for (let vv = FACADE_OUT - 4; vv < FACADE_OUT; vv++) for (let U = A - 1; U <= A + P; U++) if (s.get(U, vv, z) === '.') s.put(U, vv, z, 'Q');
    n++;
    return true;
  }
}

/** How wide a slit is (T837), in voxels: a body never sees through it, nor passes. */
export const SLIT = 2;

/** The functions of a room no window gives onto the open (T725): a garage, a storeroom. */
export const BLIND_USES: ReadonlySet<PlanUse> = new Set(['garage', 'storeroom']);
/** The functions of a room on the ground whose walls on the open are a shop window (T725): a shop, a public hall. */
export const SHOP_WINDOW_USES: ReadonlySet<PlanUse> = new Set(['shop', 'vending', 'bar', 'tavern', 'saloon', 'dining-hall']);

/**
 * Dresses the facades of a complex in place: lays out every facade of every building as its typology says, runs the program of the
 * facades on a sheet with all of them, puts them back in the buildings' palettes. `deadline` the milliseconds the program may run.
 * With its `plan` (T725, C3 of docs/design/catena-delle-scale.md § 5.2): the windows by the function of the room behind them (none on a
 * garage or a storeroom, the small one of a bathroom high on the axis, the shop window on the ground of a shop or a public hall) and the
 * masonry of the doors on the open by their type (the surround of a portone, the shop window grown either side of a shop's door, the box of a
 * garage's shutter, the plate of a home's door): what the leaves from the pool stand in (openings.ts). `walkable` (T728): the sides of the
 * bays (`x,y,z,d`) a walkable balcony opens from, left without windows.
 */
export function dressFacades(v: ComplexVoxels, m: ComplexMassing, buildings: readonly ComplexBuilding[], f: Fabric, seed: number, deadline = 20_000, plan?: ComplexPlan, walkable?: ReadonlySet<string>): FacadeRun {
  const t0 = performance.now();
  const g = v.grid;
  const X = m.X, Y = m.Y;
  const bmap = v.bmap;
  const P = f.set.patterns;
  const alphabet = f.set.alphabet;
  const sides: Side[] = [];
  for (const b of buildings)
    for (const c of b.columns)
      for (let z = 0; z < c.top; z++) {
        const p = P[f.at[c.x + c.y * X + z * X * Y]];
        const gate = 'po'.includes(m.letter(c.x, c.y, z));
        if (!INDOOR.has(p.brick.family) && !gate) continue;
        for (let d = 0; d < 4; d++) {
          const nx = c.x + DXs[d], ny = c.y + DYs[d];
          const inside = nx >= 0 && ny >= 0 && nx < X && ny < Y;
          const nb = inside ? bmap[nx + ny * X] : -1;
          // Its own bay at that storey, or another building's: an inner wall or a party wall, never dressed.
          if (nb >= 0 && builtRole(m.letter(nx, ny, z))) continue;
          if (p.faces[d].k !== 'W' && p.faces[d].k !== 'D' && !(gate && p.faces[d].k === 'P')) continue;
          sides.push({ b: b.index, d, bx: c.x, by: c.y, z, core: p.brick.family === 'core' || p.brick.family === 'turret', look: lookAt(b, c.x, c.y, X), ...(gate ? { gate: true as const } : {}) });
        }
      }
  const empty: FacadeRun = { facades: 0, cells: 0, sheet: { X: 0, Y: 0, Z: 0 }, ms: performance.now() - t0, windows: 0, balconies: 0, failed: 0, ornaments: { clocks: 0, gears: 0, pipes: 0 } };
  if (!sides.length) return empty;
  // The facades: the sides of a building on one line and one orientation.
  const byLine = new Map<string, Side[]>();
  for (const s of sides) {
    const line = s.d % 2 === 0 ? s.bx : s.by;
    const k = `${s.b}|${s.d}|${line}|${s.look.id}`;
    const l = byLine.get(k);
    if (l) l.push(s);
    else byLine.set(k, [s]);
  }
  type Facade = { b: ComplexBuilding; look: TypologySpec; d: number; line: number; a0: number; nb: number; zTop: number; sides: Side[] };
  const facades: Facade[] = [];
  const byIndex = new Map(buildings.map((b) => [b.index, b]));
  for (const [k, ss] of byLine) {
    const [bi, d, line] = k.split('|', 3).map(Number);
    const along = ss.map((s) => (d % 2 === 0 ? s.by : s.bx));
    const a0 = Math.min(...along), a1 = Math.max(...along);
    const zTop = Math.max(...ss.map((s) => s.z)) + 1;
    facades.push({ b: byIndex.get(bi)!, look: ss[0].look, d, line, a0, nb: a1 - a0 + 1, zTop, sides: ss });
  }
  // The voxel of the complex at (u, v, z) of a facade: u along it (from the start of its first bay), v from the far outside (0) to the wall.
  const at = (fc: Facade, u: number, vv: number, z: number): [number, number, number] => {
    const along = fc.a0 * C + u;
    const off = vv - FACADE_OUT; // 0, 1 the wall; < 0 the outside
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
  for (const fc of [...facades].sort((a, b) => b.nb - a.nb || a.b.index - b.b.index || a.d - b.d || a.line - b.line)) {
    const w = fc.nb * C;
    if (cx + w > W) (cx = 0), (cy += STRIP), (rowH = 0);
    place.push({ fc, x: cx, y: cy });
    cx += w;
    rowH = STRIP;
  }
  const SX = W, SY = cy + rowH, SZ = Math.max(...facades.map((fc) => fc.zTop * H + 2), 1);
  if (SX * SY * SZ > FORM_LIMITS.cells) return { ...empty, failed: 1 };
  const L = (ch: string) => SHEET_LETTERS.indexOf(ch);
  const sheet = new Uint8Array(SX * SY * SZ).fill(L('x'));
  const put = (x: number, y: number, z: number, ch: string) => {
    if (x >= 0 && y >= 0 && z >= 0 && x < SX && y < SY && z < SZ) sheet[x + y * SX + z * SX * SY] = L(ch);
  };
  const get = (x: number, y: number, z: number) => (x >= 0 && y >= 0 && z >= 0 && x < SX && y < SY && z < SZ ? SHEET_LETTERS[sheet[x + y * SX + z * SX * SY]] : 'x');
  const solidAt = (gx: number, gy: number, gz: number) => gx < 0 || gy < 0 || gz < 0 || gx >= g.X || gy >= g.Y || gz >= g.Z || g.cells[gx + gy * g.X + gz * g.X * g.Y] !== 0;
  let windows = 0, balconies = 0;
  const ornaments = { clocks: 0, gears: 0, pipes: 0 };
  // The plan's doors on the open, by the bay they are of and their side (T725), and what the room behind every bay is.
  const doorOn = new Map<string, DoorType>();
  if (plan) for (const d of plan.doors) doorOn.set(`${d.at[0]},${d.at[1]},${d.at[2]},${d.d}`, d.type);
  const useAt = (bx: number, by: number, z: number): PlanUse | undefined => {
    if (!plan) return undefined;
    const r = plan.roomOf[bx + by * X + z * X * Y];
    return r >= 0 ? plan.rooms[r]?.use : undefined;
  };
  for (const { fc, x: sx, y: sy } of place) {
    const a = fc.look;
    const wl = wallLetter(a);
    const exposed = new Set(fc.sides.map((s) => `${(fc.d % 2 === 0 ? s.by : s.bx) - fc.a0},${s.z}`));
    // The wall and the outside, from the wave's bricks and the complex's voxels.
    for (const s of fc.sides) {
      const k = (fc.d % 2 === 0 ? s.by : s.bx) - fc.a0;
      const p = P[f.at[s.bx + s.by * X + s.z * X * Y]];
      for (let z = 0; z < H; z++)
        for (let u = 0; u < C; u++) {
          const U = k * C + u, Z = s.z * H + z;
          for (let vv = 0; vv < FACADE_OUT + WALL; vv++) {
            const [gx, gy, gz] = at(fc, U, vv, Z);
            if (vv >= FACADE_OUT) {
              // The wall: the bay's own voxels on that side (u along the facade, the depth into the bay).
              const ch = alphabet[p.voxels.get(gx - s.bx * C, gy - s.by * C, z)];
              put(sx + U, sy + vv, Z, ch === '.' ? 'D' : z < 2 ? 'F' : ch === 'N' ? 'N' : s.gate && ch === 'C' ? 'K' : wl);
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
      for (let u = 0; u < C; u++) for (let z = zt; z < zt + 2; z++) for (let vv = FACADE_OUT; vv < FACADE_OUT + WALL; vv++) put(sx + k * C + u, sy + vv, z, wl);
      for (let u = 0; u < C; u++)
        for (let z = zt - 4; z < zt + 2; z++) {
          if (get(sx + k * C + u, sy + FACADE_OUT, z) === 'D') continue;
          const row = z - zt;
          let ch: string | undefined;
          if (a.cornice === 'cornice') ch = row >= 0 ? 'I' : row >= -2 ? 'J' : 'K';
          else if (a.cornice === 'plain') ch = row >= -2 ? 'K' : undefined;
          else if (a.cornice === 'eaves') ch = row >= 0 ? 'K' : undefined;
          if (ch) put(sx + k * C + u, sy + FACADE_OUT, z, ch);
        }
      // The gutter under the eave of a pitched roof: a channel two voxels out, at the slab.
      if (a.cornice === 'eaves') for (let u = 0; u < C; u++) if (get(sx + k * C + u, sy + FACADE_OUT - 2, zt + 1) === '.') put(sx + k * C + u, sy + FACADE_OUT - 2, zt + 1, 'P');
    }
    // The clock (T616): its dial in the middle of the facade's top storey, where the wall behind it is whole and nothing stands in front of
    // it; the windows it covers give way to it.
    const sheetOf: FacadeSheet = { get: (U, vv, z) => get(sx + U, sy + vv, z), put: (U, vv, z, ch) => put(sx + U, sy + vv, z, ch) };
    const clock = a.clock ? clockOf(fc.nb, fc.zTop - 1, (U, z) => '~WRME'.includes(get(sx + U, sy + FACADE_OUT, z)) && exposed.has(`${Math.floor(U / C)},${fc.zTop - 1}`), sheetOf) : undefined;
    for (const s of fc.sides) {
      const k = (fc.d % 2 === 0 ? s.by : s.bx) - fc.a0;
      const z0 = s.z * H;
      const wallAt = (u: number, z: number) => '~WRME'.includes(get(sx + k * C + u, sy + FACADE_OUT, z)) && '~WRME'.includes(get(sx + k * C + u, sy + FACADE_OUT + 1, z));
      // The storey line: the string course (or the wall's own grain).
      for (let u = 0; u < C; u++) for (const z of [z0, z0 + 1]) if (get(sx + k * C + u, sy + FACADE_OUT, z) === 'F') put(sx + k * C + u, sy + FACADE_OUT, z, a.courses && s.z > 0 ? 'F' : wl);
      // The timber frame: posts at the bay's edges, beams over the storey line and under the next; over a ground of shops only above it
      // (T616: the beams in sight over the shop of brick).
      const timber = a.timber && !(s.z === 0 && a.ground === 'shops');
      if (timber)
        for (let u = 0; u < C; u++)
          for (let z = 2; z < H; z++) {
            const post = u <= 1 || u >= C - 2;
            const beam = z <= 3 || z >= H - 2;
            if ((post || beam) && wallAt(u, z0 + z)) put(sx + k * C + u, sy + FACADE_OUT, z0 + z, 'T');
          }
      // The windows, on the axes of the rhythm: the same columns on every storey.
      const ground = s.z === 0;
      const balconyHere = !ground && (a.balconies === 'all' || (a.balconies === 'first' && s.z === 1) || (a.balconies === 'top' && s.z === fc.b.storeys - 1));
      const bayIndex = fc.d % 2 === 0 ? s.by : s.bx;
      const kind = a.window;
      const rects: Array<{ u0: number; u1: number; z0: number; z1: number; ch: string; slit?: boolean }> = [];
      // The stair core as its typology says (T593): a tall slit a storey, one over the other (the stairwell read from outside), or none.
      if (s.core && a.stairwell === 'strip') rects.push({ u0: 13, u1: 18, z0: z0 + 4, z1: z0 + 27, ch: 'n', slit: true });
      else if (s.core && a.stairwell === 'blind') {
        // a blind core: no window
      } else if (s.gate) {
        // the end of a gate through the building: its arch
      } else if (kind === 'ribbon') rects.push({ u0: 3, u1: 28, z0: z0 + a.sill, z1: z0 + a.sill + a.height - 1, ch: 'n' });
      else if (kind === 'glazing') rects.push({ u0: 16 - Math.floor(a.width / 2), u1: 16 + Math.ceil(a.width / 2) - 1, z0: z0 + a.sill, z1: z0 + a.sill + a.height - 1, ch: 'v' });
      else
        for (const ax of axesOf(a, bayIndex)) {
          const w = a.width;
          const ch = balconyHere && (kind === 'shutters' || kind === 'framed') ? 'c' : kind === 'shutters' ? 'a' : kind === 'framed' ? 'b' : kind === 'small' ? 'p' : kind === 'twin' ? 'i' : kind === 'arched' ? 'r' : kind === 'slit' ? 'l' : 'o';
          const zs = ch === 'c' ? z0 + 2 : z0 + a.sill;
          const ze = ch === 'c' ? z0 + 2 + 24 : z0 + a.sill + a.height - 1;
          if (kind === 'twin') {
            rects.push({ u0: ax - 6, u1: ax - 2, z0: zs, z1: ze, ch });
            rects.push({ u0: ax + 1, u1: ax + 5, z0: zs, z1: ze, ch });
          } else if (kind === 'slit') rects.push({ u0: ax - (SLIT >> 1), u1: ax + (SLIT >> 1) - 1, z0: zs, z1: ze, ch });
          else rects.push({ u0: ax - Math.floor(w / 2), u1: ax + Math.ceil(w / 2) - 1, z0: zs, z1: ze, ch });
        }
      // By the plan (T725): no window on a garage or a storeroom; a bathroom's small one, high on its axis; on the ground of a shop or of a
      // public hall the shop window, wide (the medieval kinds an arch, the others the great glass).
      const use = s.core ? undefined : useAt(s.bx, s.by, s.z);
      // (the slits of a wall that defends are there whatever is kept behind, T837).
      if (use && BLIND_USES.has(use) && kind !== 'slit') rects.length = 0;
      else if (use === 'bathroom' && kind !== 'slit')
        for (const [n, r] of rects.entries()) {
          if (r.slit) continue;
          const w = Math.max(3, Math.round((r.u1 - r.u0 + 1) / 2)), mid = Math.floor((r.u0 + r.u1 + 1) / 2);
          const top = r.ch === 'c' ? z0 + a.sill + a.height - 1 : r.z1;
          rects[n] = { u0: mid - Math.floor(w / 2), u1: mid - Math.floor(w / 2) + w - 1, z0: top - Math.max(4, Math.floor(a.height / 2)) + 1, z1: top, ch: r.ch === 'c' ? (kind === 'framed' ? 'b' : 'a') : r.ch };
        }
      else if (ground && a.entry !== 'court' && use && SHOP_WINDOW_USES.has(use) && !doorOn.has(`${s.bx},${s.by},${s.z},${s.d}`)) {
        rects.length = 0;
        rects.push({ u0: 4, u1: C - 5, z0: z0 + 6, z1: z0 + 25, ch: kind === 'twin' || kind === 'arched' || kind === 'small' || kind === 'porthole' ? 'r' : 'v' });
      }
      // A walkable balcony's wall (T728): no window, its French window comes after the facade (balconies.ts).
      if (walkable?.has(`${s.bx},${s.by},${s.z},${s.d}`)) rects.length = 0;
      for (const r of rects) {
        // Only on a wall whole around it (never over a door, a frame, the corner of the bay); a French window goes down to the storey line.
        // The stairwell's slit glazes the core's own openings it covers (T593): a hole inside it, never one of its border.
        let ok = true;
        const inside = (u: number, z: number) => u >= r.u0 && u <= r.u1 && z >= r.z0 && z <= r.z1;
        // The clock's dial takes the place of the windows it covers (T616).
        if (clock && s.z === clock.storey && k * C + r.u1 >= clock.u - clock.r - 1 && k * C + r.u0 <= clock.u + clock.r + 1) continue;
        for (let z = r.ch === 'c' ? r.z0 : r.z0 - 1; z <= r.z1 + 1 && ok; z++)
          for (let u = r.u0 - 1; u <= r.u1 + 1 && ok; u++) {
            if (u < 0 || u >= C) ok = false;
            else if (r.slit && inside(u, z) && get(sx + k * C + u, sy + FACADE_OUT, z) === 'D') continue;
            else if (!wallAt(u, z) && !(timber && get(sx + k * C + u, sy + FACADE_OUT, z) === 'T')) ok = false;
          }
        if (!ok) continue;
        windows++;
        for (let z = r.z0; z <= r.z1; z++) for (let u = r.u0; u <= r.u1; u++) put(sx + k * C + u, sy + FACADE_OUT, z, r.ch);
        // The arms of a slit (T837), two thirds up it: it looks to the sides as well.
        if (r.ch === 'l') for (const z of [r.z0 + Math.round((r.z1 - r.z0) * 0.6)]) for (const u of [r.u0 - 2, r.u0 - 1, r.u1 + 1, r.u1 + 2]) for (const zz of [z, z + 1]) if (wallAt(u, zz)) put(sx + k * C + u, sy + FACADE_OUT, zz, 'l');
        // A ribbon's mullions every seven voxels; the panels under it.
        if (r.ch === 'n' && !r.slit) {
          for (let z = r.z0; z <= r.z1; z++) for (let u = r.u0 + 6; u < r.u1; u += 7) put(sx + k * C + u, sy + FACADE_OUT, z, 'N');
          if (a.panels) for (let z = z0 + 3; z < r.z0 - 1; z++) for (let u = r.u0; u <= r.u1; u++) if (wallAt(u, z)) put(sx + k * C + u, sy + FACADE_OUT, z, 'U');
        }
        // The braces of a timber frame: from the lower corners of the panels either side of the window, up toward it.
        if (timber) {
          if (r.u0 >= 7) put(sx + k * C + 2, sy + FACADE_OUT, z0 + 5, 'X');
          if (r.u1 <= C - 8) put(sx + k * C + C - 3, sy + FACADE_OUT, z0 + 5, 'H');
        }
        // The balcony: a slab four voxels out, two wider than the window each side, at the storey line; only over the open.
        if (r.ch === 'c') {
          let free = true;
          for (let vv = FACADE_OUT - 4; vv < FACADE_OUT && free; vv++) for (let u = r.u0 - 2; u <= r.u1 + 2 && free; u++) for (let z = z0; z < z0 + 9; z++) if (get(sx + k * C + u, sy + vv, z) !== '.') free = false;
          if (free) {
            balconies++;
            for (let vv = FACADE_OUT - 4; vv < FACADE_OUT; vv++) for (let u = r.u0 - 2; u <= r.u1 + 2; u++) for (const z of [z0, z0 + 1]) put(sx + k * C + u, sy + vv, z, 'B');
          }
        }
      }
      // The masonry of a door on the open by its type (T725), on the wall around its opening: the surround of a portone (the cornice's
      // rows, a voxel out), the shop window grown either side of a shop's door, the box of a garage's shutter over it, a home's plate.
      const type = doorOn.get(`${s.bx},${s.by},${s.z},${s.d}`);
      if (type) {
        let u0 = -1, u1 = -1;
        for (let u = 0; u < C; u++) if (get(sx + k * C + u, sy + FACADE_OUT, z0 + 10) === 'D') (u0 < 0 && (u0 = u)), (u1 = u);
        let top = z0 + 10;
        while (u0 >= 0 && top + 1 < z0 + H && get(sx + k * C + ((u0 + u1) >> 1), sy + FACADE_OUT, top + 1) === 'D') top++;
        const mark = (u: number, z: number, ch: string) => {
          if (u >= 0 && u < C && wallAt(u, z)) put(sx + k * C + u, sy + FACADE_OUT, z, ch);
        };
        if (u0 >= 0 && type === 'main') {
          for (let z = z0 + 2; z <= Math.min(z0 + H - 1, top + 3); z++) for (const u of [u0 - 3, u0 - 2, u1 + 2, u1 + 3]) mark(u, z, 'K');
          for (const z of [top + 2, top + 3]) if (z < z0 + H) for (let u = u0 - 3; u <= u1 + 3; u++) mark(u, z, 'K');
        } else if (u0 >= 0 && type === 'garage') {
          for (let z = top + 2; z < Math.min(z0 + H, top + 5); z++) for (let u = u0 - 2; u <= u1 + 2; u++) mark(u, z, 'K');
        } else if (u0 >= 0 && type === 'front') {
          for (let z = z0 + 15; z <= z0 + 17; z++) for (let u = u1 + 3; u <= u1 + 5; u++) mark(u, z, 'S');
        } else if (u0 >= 0 && type === 'shop') {
          const ch = kind === 'twin' || kind === 'arched' || kind === 'small' || kind === 'porthole' ? 'r' : 'v';
          for (const [a0, a1] of [[2, u0 - 3], [u1 + 3, C - 3]])
            if (a1 - a0 + 1 >= 3) {
              let whole = true;
              for (let z = z0 + 5; z <= z0 + 25 && whole; z++) for (let u = a0 - 1; u <= a1 + 1 && whole; u++) whole = wallAt(u, z);
              if (!whole) continue;
              windows++;
              for (let z = z0 + 6; z <= z0 + 24; z++) for (let u = a0; u <= a1; u++) put(sx + k * C + u, sy + FACADE_OUT, z, ch);
            }
        }
      }
      // The plinth of the ground storey, on the wall the windows and the doors left (it never takes their place).
      if (s.z === 0 && a.plinth !== 'none') {
        // The whole storey in brick (T543's palazzine, the author's «facades of marble of Rome», T593): courses of three, joints staggered.
        const top = a.plinth === 'rusticated' || a.plinth === 'brick' ? H - 3 : a.plinth === 'stone' ? 10 : 7;
        for (let u = 0; u < C; u++)
          for (let z = 2; z <= top; z++) {
            if (!wallAt(u, z)) continue;
            const joint =
              a.plinth === 'rusticated' ? z % 6 === 1 || (u + (Math.floor(z / 6) % 2) * 4) % 8 === 0 : a.plinth === 'brick' ? z % 3 === 1 || (u + (Math.floor(z / 3) % 2) * 3) % 6 === 0 : false;
            put(sx + k * C + u, sy + FACADE_OUT, z, joint ? 'j' : 'Z');
          }
      }
      // The fins: at the bay's edges, the whole storey.
      if (a.fins) for (const u of [0, 1, C - 2, C - 1]) for (let z = z0 + 2; z < z0 + H; z++) if (wallAt(u, z)) put(sx + k * C + u, sy + FACADE_OUT, z, 'V');
      // A sign beside a shop's door on the street: a board hung out of the wall.
      if (ground && a.signs && get(sx + k * C + 16, sy + FACADE_OUT, 10) === 'D' && hash32(seed, s.bx, s.by, s.d) % 3 !== 0)
        for (let vv = FACADE_OUT - 5; vv < FACADE_OUT; vv++) for (let z = 18; z <= 24; z++) for (const u of [24, 25]) if (get(sx + k * C + u, sy + vv, z) === '.') put(sx + k * C + u, sy + vv, z, 'S');
    }
    // The steampunk's ornaments (T616), after the windows, only on the wall they leave and never before a floor a body stands on.
    if (clock) ornaments.clocks += drawClock(sheetOf, clock);
    if (a.gears) ornaments.gears += layGears(sheetOf, fc.nb, exposed, hash32(seed, fc.b.index, fc.d, fc.line, 31));
    if (a.pipes) ornaments.pipes += layPipes(sheetOf, fc.nb, exposed, fc.zTop - 1, hash32(seed, fc.b.index, fc.d, fc.line, 37));
    // The downpipes at the two ends of the facade, from the cornice to the ground.
    if (a.cornice !== 'none')
      for (const U of [2, fc.nb * C - 3]) {
        const k = Math.floor(U / C);
        const top = tops.get(k);
        if (top === undefined) continue;
        for (let z = 2; z < top * H; z++) if (get(sx + U, sy + FACADE_OUT - 1, z) === '.' && exposed.has(`${k},${Math.floor(z / H)}`)) put(sx + U, sy + FACADE_OUT - 1, z, 'P');
      }
  }
  // The program, on the sheet.
  const grid: Grid3 = { X: SX, Y: SY, Z: SZ, cells: sheet, alphabet: [...SHEET_LETTERS], log: [], epoch: 0 };
  const r = runOn(grid, facadeProgramOf().program, hash32(seed, 777), 4_000_000, FORM_LIMITS, { deadline });
  if (!r.finished) return { ...empty, facades: facades.length, cells: SX * SY * SZ, sheet: { X: SX, Y: SY, Z: SZ }, ms: performance.now() - t0, failed: 1 };
  // Back into the complex, in every building's palette.
  for (const { fc, x: sx, y: sy } of place) {
    const a = fc.look, p = a.palette;
    const c = (key: string, name: string, color: string) => v.colours.near(`${a.id}:facade:${key}`, name, color);
    // The glass every complex shares, or the typology's own (T616: the warm light of the steampunk's windows), named the same.
    const glass = p.glass ? c('L', 'vetro', p.glass) : v.colours.near('shared:glass', 'vetro', '4f7fa8');
    const iron = v.colours.near('shared:railing', 'ringhiera', '2a2a2a');
    const table: Record<string, number> = {
      // The steampunk's ornaments (T616), only where the typology has them: the dial, the brass of the typology, the copper of every pipe.
      ...(a.clock ? { O: v.colours.near('shared:dial', 'quadrante di vetro', 'ece4c8') } : {}),
      ...(a.clock || a.gears || a.pipes ? { Q: c('Q', 'ingranaggio', p.accent) } : {}),
      ...(a.pipes ? { Y: v.colours.near('shared:copper', 'tubo', 'c27838') } : {}),
      // A slit (T837): the air of its cut, the dark behind (its name reads as a window to the measures).
      ...(a.window === 'slit' ? { d: 0, l: v.colours.near('shared:slit', 'finestra a feritoia', '24211e') } : {}),
      W: c('W', 'muro', p.wall), R: c('W', 'muro', p.wall), M: c('W', 'muro', p.wall), E: c('W', 'muro', p.wall), F: c('W', 'muro', p.wall),
      w: c('w', 'muro', shade(p.wall, a.texture === 'brick' ? 0.82 : 0.9)),
      N: c('f', 'telaio', p.frame), f: c('f', 'telaio', p.frame), g: c('g', 'telaio di legno', p.accent),
      L: glass, G: c('G', 'persiana', p.shutter),
      k: c('k', 'davanzale', p.trim), q: c('k', 'davanzale', p.trim), C: c('C', 'cornice', p.trim), m: c('m', 'marcapiano', p.trim),
      z: c('z', 'zoccolo', p.wall2), j: c('j', 'zoccolo', shade(p.wall2, 0.8)), Z: c('z', 'zoccolo', p.wall2),
      b: c('b', 'balcone', p.trim), y: iron, h: c('h', 'pluviale', a.texture === 'brick' ? 'b87333' : '4a4a4a'),
      s: c('s', 'insegna', p.sign), t: c('t', 'travi', p.accent), u: c('u', 'pannello', p.accent),
    };
    const topOf = new Map<number, number>();
    for (const s of fc.sides) {
      const k = (fc.d % 2 === 0 ? s.by : s.bx) - fc.a0;
      topOf.set(k, Math.max(topOf.get(k) ?? 0, s.z));
    }
    for (const s of fc.sides) {
      const k = (fc.d % 2 === 0 ? s.by : s.bx) - fc.a0;
      // The bay's side and, over the top storey, the slab's edge (the cornice's top rows).
      const zEnd = s.z * H + H + (s.z === topOf.get(k) ? 2 : 0);
      for (let z = s.z * H; z < zEnd; z++)
        for (let u = 0; u < C; u++)
          for (let vv = 0; vv < FACADE_OUT + WALL; vv++) {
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
  return { facades: facades.length, cells: SX * SY * SZ, sheet: { X: SX, Y: SY, Z: SZ }, ms: performance.now() - t0, windows, balconies, failed: 0, ornaments };
}

// ---------------------------------------------------------------- the roofs

export const ROOF_KINDS = ['terrace', 'hipped', 'pitched-x', 'pitched-y', 'dome'] as const;
export type RoofKind = (typeof ROOF_KINDS)[number];

export interface RoofPlan {
  building: ComplexBuilding;
  /** What it wears (T837): its wing's typology, else its building's. */
  look: TypologySpec;
  /** The layer of bays of the roof: its slab at z = layer · 32. */
  layer: number;
  bays: Array<[number, number]>;
  kind: RoofKind;
  /** A stair leads to it (a terrace), or nothing does. */
  reached: boolean;
}

/**
 * The roofs of a complex: for every building the bays at the top of its columns (a terrace's or a pitched roof's slab, not the turret),
 * joined by side at the same layer. A roof a stair leads to (a reached bay of a terrace, `R`, after the stitching) stays a terrace (D7 A);
 * the others are roofed as the building's typology says: pitched across the long axis of a rectangle, hipped on any other outline.
 */
export function roofPlans(m: ComplexMassing, buildings: readonly ComplexBuilding[], f: Fabric, reached: Uint8Array): RoofPlan[] {
  const X = m.X, Y = m.Y;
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
      const look = lookAt(b, ...(k.split(',').map(Number) as [number, number]), X);
      seen.add(k);
      while (stack.length) {
        const [x, y] = stack.pop()!.split(',').map(Number);
        bays.push([x, y]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const n = `${x + dx},${y + dy}`;
          if (!seen.has(n) && tops.get(n) === layer && (!b.looks || lookAt(b, x + dx, y + dy, X) === look)) seen.add(n), stack.push(n);
        }
      }
      bays.sort((p, q) => p[1] - q[1] || p[0] - q[0]);
      const isReached = bays.some(([x, y]) => m.letter(x, y, layer) === 'R' && reached[x + y * X + layer * X * Y] && f.set.patterns[f.at[x + y * X + layer * X * Y]].brick.family === 'roof');
      let kind: RoofKind;
      if (isReached) kind = 'terrace';
      else if (look.roof === 'hipped') kind = 'hipped';
      else if (look.roof === 'dome') kind = 'dome';
      else {
        const xs = bays.map((p) => p[0]), ys = bays.map((p) => p[1]);
        const w = Math.max(...xs) - Math.min(...xs) + 1, d = Math.max(...ys) - Math.min(...ys) + 1;
        kind = w * d !== bays.length ? 'hipped' : w >= d ? 'pitched-x' : 'pitched-y';
      }
      out.push({ building: b, look, layer, bays, kind, reached: isReached });
    }
  }
  return out;
}

/**
 * The program of a dome (T597, M7: the halls of a station of the void): on its round footprint (the kernel's, the ellipse in the outline of the
 * building's top) the drum rises straight, then the shell closes in, steep at first and flatter at the top (a voxel in for two up, for one,
 * for two in), the bands of its panes in turn. A level at a time, as the other roofs.
 */
export function domeXml(drum: number, steep: number): string {
  const ring = (r: number, center: string, write: string) => {
    const n = 2 * r + 1;
    const layer = (fn: (x: number, y: number) => string) => [...Array(n)].map((_v, y) => [...Array(n)].map((_w, x) => fn(x, y)).join('')).join('/');
    const at = (x: number, y: number) => x === r && y === r;
    return `<rule in="${layer((x, y) => (at(x, y) ? '.' : '*'))} ${layer((x, y) => (at(x, y) ? center : 'U'))}" out="${layer((x, y) => (at(x, y) ? write : '*'))} ${layer(() => '*')}"/>`;
  };
  const straight = `<all>
    <rule in=". [ub]" out="a *"/>
    <rule in=". a" out="b *"/>
  </all>`;
  return `<sequence values="Oxucdgabwk" symmetry="()">
  <union symbol="U" values="uabx"/>
  <!-- the drum: the footprint rises straight -->
  ${straight.replace('<all>', `<all steps="${drum}">`)}
  <!-- the shell, steep: a level straight, a level in, ${steep} times -->
  ${[...Array(steep)].map(() => `${straight.replace('<all>', '<all steps="1">')}
  <all steps="1">
    ${ring(1, '[ub]', 'a')}
    ${ring(1, 'a', 'b')}
  </all>`).join('\n  ')}
  <!-- then a voxel in for one up, ${steep} times, and the crown, flatter -->
  <all steps="${steep}">
    ${ring(1, '[ub]', 'a')}
    ${ring(1, 'a', 'b')}
  </all>
  <all>
    ${ring(2, '[ub]', 'a')}
    ${ring(2, 'a', 'b')}
  </all>
</sequence>`;
}

/** The program of a roof of a kind and a slope (a voxel up for one inward, or for two). */
export function roofXml(kind: Exclude<RoofKind, 'terrace' | 'dome'>, slope: 1 | 0.5): string {
  const r = slope === 1 ? 1 : 2;
  const n = 2 * r + 1;
  // The window of a rule: n × n under the hipped roof, n along y (the ridge along x) or along x (the ridge along y) under the pitched one.
  const [nx, ny] = kind === 'hipped' ? [n, n] : kind === 'pitched-x' ? [1, n] : [n, 1];
  const [cx, cy] = kind === 'hipped' ? [r, r] : kind === 'pitched-x' ? [0, r] : [r, 0];
  const layer = (fn: (x: number, y: number) => string) => [...Array(ny)].map((_v, y) => [...Array(nx)].map((_w, x) => fn(x, y)).join('')).join('/');
  // The cells under the new one all roof or solid (U), the one right under it roof; the new one alternates a and b.
  const rise = (center: string, write: string) => {
    const at = (x: number, y: number) => x === cx && y === cy;
    const inTop = layer((x, y) => (at(x, y) ? '.' : '*'));
    const inBottom = layer((x, y) => (at(x, y) ? center : 'U'));
    const outTop = layer((x, y) => (at(x, y) ? write : '*'));
    const outBottom = layer(() => '*');
    return `<rule in="${inTop} ${inBottom}" out="${outTop} ${outBottom}"/>`;
  };
  const gable = kind === 'pitched-x' ? ['<rule in=".a" out=".w"/>', '<rule in=".b" out=".w"/>', '<rule in="a." out="w."/>', '<rule in="b." out="w."/>'] : kind === 'pitched-y' ? ['<rule in="./a" out="./w"/>', '<rule in="./b" out="./w"/>', '<rule in="a/." out="w/."/>', '<rule in="b/." out="w/."/>'] : [];
  return `<sequence values="Oxucdgabwksr" symmetry="()">
  <union symbol="U" values="uabxcdgwsr"/>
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
  <!-- the iron stacks of a works (T616): through the roof, tall above it, a ring every five voxels, the rim at the top -->
  <all in="[abu] s" out="s s"/>
  ${[...Array(STACK.rings)].map(() => `<all in=". s" out="s s" steps="${STACK.every - 1}"/>
  <all in=". s" out="r s" steps="1"/>
  <all in=". r" out="s r" steps="1"/>`).join('\n  ')}
  <all in=". s" out="r s" steps="1"/>
  <all in=". r" out="r r" steps="1"/>
</sequence>`;
}

/** The iron stacks of a works (T616): how many rings, a ring every so many voxels, how much higher than a chimney their crop goes. */
export const STACK = { rings: 4, every: 5, above: 30 } as const;
/** The lantern on a dome (T616): its drum's radius as a share of the dome's, its height, the cap's, the pinnacle's. */
export const LANTERN = { share: 0.17, drum: 6, cap: 4, pinnacle: 5 } as const;

const roofPrograms = new Map<string, ReturnType<typeof compileMjx>>();
function roofProgramOf(kind: Exclude<RoofKind, 'terrace'>, slope: 1 | 0.5) {
  const k = `${kind}|${slope}`;
  let p = roofPrograms.get(k);
  if (!p) roofPrograms.set(k, (p = compileMjx(kind === 'dome' ? domeXml(DOME.drum, DOME.steep) : roofXml(kind, slope), { size: [64, 64, 64] })));
  return p;
}

/** The dome of a hall (T597): the voxels of its drum, the steep steps of its shell; its height, a share of its round footprint's width. */
export const DOME = { drum: 6, steep: 5, height: 0.62 } as const;

export interface RoofRun {
  plans: RoofPlan[];
  ms: number;
  /** The largest crop a roof ran on, its cells; the chimneys and the dormers written. */
  cells: number;
  chimneys: number;
  dormers: number;
  /** Roofs whose program did not finish (none expected): the slab stays flat. */
  failed: number;
  /** The iron stacks written and the lanterns on the domes (T616). */
  stacks: number;
  lanterns: number;
}

/**
 * The lantern on a dome's crown (T616, the author's «cupole bombate di rame, con lanterna o pinnacolo in cima»): on the highest voxel of the
 * dome near its axis, a drum of brass posts and glass (`k`, `g`), its cap of the dome's second colour (`b`), the pinnacle and its knob of brass;
 * written in the crop the dome's program left (the kernel lays it out on the program's crown, as the chimneys' marks under the roofs).
 * False if the crop has no room for it or the dome no crown.
 */
function crownLantern(grid: Grid3, cx: number, cy: number, radius: number): boolean {
  const { X, Y, Z, cells, alphabet } = grid;
  const code = (ch: string) => alphabet.indexOf(ch);
  const [a, b, k, g] = ['a', 'b', 'k', 'g'].map(code);
  if ([a, b, k, g].some((c) => c < 0)) return false;
  let crown = -1;
  for (let z = Z - 1; z >= 0 && crown < 0; z--)
    for (let y = Math.floor(cy) - 2; y <= Math.ceil(cy) + 2 && crown < 0; y++)
      for (let x = Math.floor(cx) - 2; x <= Math.ceil(cx) + 2; x++) {
        const c = cells[x + y * X + z * X * Y];
        if (c === a || c === b) {
          crown = z;
          break;
        }
      }
  const r = Math.max(3, Math.round(radius * LANTERN.share));
  const need = crown + 1 + LANTERN.drum + LANTERN.cap + LANTERN.pinnacle + 3;
  if (crown < 0 || need > Z) return false;
  const disc = (z: number, rr: number, pick: (x: number, y: number, q: number) => number | undefined) => {
    for (let y = Math.floor(cy - rr - 1); y <= Math.ceil(cy + rr + 1); y++)
      for (let x = Math.floor(cx - rr - 1); x <= Math.ceil(cx + rr + 1); x++) {
        if (x < 0 || y < 0 || x >= X || y >= Y) continue;
        const q = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (q > rr + 0.5) continue;
        const c = pick(x, y, q);
        if (c !== undefined) cells[x + y * X + z * X * Y] = c;
      }
  };
  let z = crown + 1;
  // The drum's floor of brass, then its posts of brass with the glass between, open inside.
  disc(z++, r, () => k);
  for (let i = 0; i < LANTERN.drum - 1; i++, z++)
    disc(z, r, (x, y, q) => (q < r - 1.2 ? undefined : Math.floor(((Math.atan2(y + 0.5 - cy, x + 0.5 - cx) + Math.PI) / (2 * Math.PI)) * 8) % 2 ? g : k));
  // The cap, a voxel in at every layer, of the dome's second colour.
  for (let i = 0; i < LANTERN.cap; i++, z++) disc(z, Math.max(0.6, r + 1 - (i * (r + 1)) / LANTERN.cap), () => b);
  // The pinnacle and its knob.
  for (let i = 0; i < LANTERN.pinnacle; i++, z++) disc(z, 0.4, () => k);
  disc(z, 1.2, () => k);
  return true;
}

/**
 * Roofs a complex in place: every pitched plan in its crop (a bay around it, from its slab up), the program run by the engine, what it
 * wrote put back in the building's palette. A terrace stays as the wave and the stitching left it. `deadline` the milliseconds of each roof.
 */
export function roofComplex(v: ComplexVoxels, m: ComplexMassing, plans: readonly RoofPlan[], seed: number, deadline = 10_000): RoofRun {
  const t0 = performance.now();
  const g = v.grid;
  const X = m.X, Y = m.Y;
  let cells = 0, chimneys = 0, dormers = 0, failed = 0, stacks = 0, lanterns = 0;
  for (const plan of plans) {
    if (plan.kind === 'terrace') continue;
    const a = plan.look;
    const own = new Set(plan.bays.map(([x, y]) => `${x},${y}`));
    const xs = plan.bays.map((p) => p[0]), ys = plan.bays.map((p) => p[1]);
    const bx0 = Math.min(...xs) - 1, by0 = Math.min(...ys) - 1, bx1 = Math.max(...xs) + 1, by1 = Math.max(...ys) + 1;
    const z0 = plan.layer * H + 2;
    // The roof's height: what its outline asks at its slope, within the grid (a deep footprint at 45° may not fit: then the low slope).
    const depth = Math.min(bx1 - bx0 - 1, by1 - by0 - 1) * C;
    let slope: 1 | 0.5 = a.slope;
    const room = g.Z - z0 - 1;
    if (slope === 1 && depth / 2 + 10 > room) slope = 0.5;
    const dome = plan.kind === 'dome';
    const lantern = dome && !!a.lantern;
    const top = Math.min(g.Z, z0 + (dome ? Math.ceil(depth * DOME.height) + 4 + (lantern ? LANTERN.drum + LANTERN.cap + LANTERN.pinnacle + 4 : 0) : Math.ceil((slope * depth) / 2) + 14 + (a.stacks ? STACK.above : 0)));
    const ox = bx0 * C, oy = by0 * C;
    const W = (bx1 - bx0 + 1) * C, D = (by1 - by0 + 1) * C, Z = top - z0;
    if (Z < 4) continue;
    cells = Math.max(cells, W * D * Z);
    // The crop: solid is x, air is air; the roof's own bays cleared above the slab (their parapets and what stood on them go).
    const alphabet = ['.', 'x', 'u', 'c', 'd', 'g', 's'];
    const L = (ch: string) => alphabet.indexOf(ch);
    const cellsOf = new Uint8Array(W * D * Z);
    const inside = (gx: number, gy: number) => gx >= 0 && gy >= 0 && gx < g.X && gy < g.Y;
    for (let z = 0; z < Z; z++)
      for (let y = 0; y < D; y++)
        for (let x = 0; x < W; x++) {
          const gx = ox + x, gy = oy + y, gz = z0 + z;
          if (!inside(gx, gy)) continue;
          if (own.has(`${Math.floor(gx / C)},${Math.floor(gy / C)}`)) g.cells[gx + gy * g.X + gz * g.X * g.Y] = 0;
          cellsOf[x + y * W + z * W * D] = g.cells[gx + gy * g.X + gz * g.X * g.Y] ? L('x') : L('.');
        }
    // The footprint on the slab, and the eaves: two voxels over a side that gives onto the open (no building at that height there).
    const isOpen = (bx: number, by: number) => {
      if (bx < 0 || by < 0 || bx >= X || by >= Y) return true;
      if (own.has(`${bx},${by}`)) return false;
      return !builtRole(m.letter(bx, by, plan.layer));
    };
    const eave = dome ? [false, false, false, false] : plan.kind === 'hipped' ? [true, true, true, true] : plan.kind === 'pitched-x' ? [false, true, false, true] : [true, false, true, false];
    const foot = (x: number, y: number) => {
      if (x < 0 || y < 0 || x >= W || y >= D) return;
      if (cellsOf[x + y * W] === L('.')) cellsOf[x + y * W] = L('u');
    };
    // A dome stands on the ellipse inside the outline of its bays (a voxel in from their edge), round; the slab around it stays a slab.
    const ex = ((bx1 - bx0 - 1) * C) / 2 - 1, ey = ((by1 - by0 - 1) * C) / 2 - 1;
    const round = (x: number, y: number) => ((x + 0.5 - C - ex - 1) / ex) ** 2 + ((y + 0.5 - C - ey - 1) / ey) ** 2 <= 1;
    for (const [bx, by] of plan.bays) {
      for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) if (!dome || round((bx - bx0) * C + x, (by - by0) * C + y)) cellsOf[(bx - bx0) * C + x + ((by - by0) * C + y) * W] = L('u');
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
    const nChimneys = Math.min(a.chimneys, Math.max(1, Math.floor(plan.bays.length / 2)));
    for (const [bx, by] of ranked.slice(0, nChimneys)) {
      const lx = (bx - bx0) * C + 9 + (hash32(seed, bx, by, 3) % 10), ly = (by - by0) * C + 9 + (hash32(seed, bx, by, 5) % 10);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) cellsOf[lx + x + (ly + y) * W] = L('c');
      chimneys++;
    }
    // The iron stacks (T616): round, six voxels across, on the next bays farthest from the eaves, in the middle of each.
    if (a.stacks && !dome)
      for (const [bx, by] of ranked.slice(nChimneys, nChimneys + a.stacks)) {
        const lx = (bx - bx0) * C + 13, ly = (by - by0) * C + 13;
        for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) if ((x - 2.5) ** 2 + (y - 2.5) ** 2 <= 7.6) cellsOf[lx + x + (ly + y) * W] = L('s');
        stacks++;
      }
    // The dormers: on the eaves of a roof at least two bays deep, one in every other bay of an eave, in its middle.
    if (a.dormers && Math.min(bx1 - bx0 - 1, by1 - by0 - 1) >= 2)
      for (const [bx, by] of plan.bays)
        for (let d = 0; d < 4; d++) {
          if (!eave[d] || !isOpen(bx + DXs[d], by + DYs[d])) continue;
          if ((bx + by) % 2) continue;
          const lx = (bx - bx0) * C, ly = (by - by0) * C;
          for (let v2 = 0; v2 < 10; v2++)
            for (let u = 11; u <= 20; u++) {
              const [x, y] = d === 0 ? [lx + C - 1 - v2, ly + u] : d === 2 ? [lx + v2, ly + u] : d === 1 ? [lx + u, ly + C - 1 - v2] : [lx + u, ly + v2];
              cellsOf[x + y * W] = L('d');
              if (v2 === 0 && u >= 14 && u <= 17) cellsOf[x + y * W + 2 * W * D] = L('g');
            }
          dormers++;
        }
    const grid: Grid3 = { X: W, Y: D, Z, cells: cellsOf, alphabet, log: [], epoch: 0 };
    const r = runOn(grid, roofProgramOf(plan.kind, slope).program, hash32(seed, plan.building.index, plan.layer), 2_000_000, FORM_LIMITS, { deadline });
    if (!r.finished) failed++;
    else if (lantern && crownLantern(grid, C + ex + 0.5, C + ey + 0.5, Math.min(ex, ey))) lanterns++;
    // Back into the complex, in the building's palette.
    const code = (key: string, name: string, color: string) => v.colours.near(`${a.id}:roof:${key}`, name, color);
    const write: Record<string, number> = {
      u: code('a', dome ? 'cupola' : 'tegole', a.palette.roof),
      a: code('a', dome ? 'cupola' : 'tegole', a.palette.roof),
      b: code('b', dome ? 'cupola' : 'tegole', a.palette.roof2),
      w: code('w', 'timpano', a.palette.wall),
      d: code('w', 'timpano', a.palette.wall),
      c: code('c', 'comignolo', a.palette.wall2),
      k: code('k', dome ? 'lanterna' : 'comignolo', a.palette.trim),
      g: a.palette.glass ? code('g', 'vetro', a.palette.glass) : v.colours.near('shared:glass', 'vetro', '4f7fa8'),
      // The iron stacks and their rings of the typology's brass (T616), only where it has them.
      ...(a.stacks ? { s: v.colours.near('shared:stack', 'ciminiera', '35302c'), r: code('r', 'cerchio della ciminiera', a.palette.accent) } : {}),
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
  return { plans: [...plans], ms: performance.now() - t0, cells, chimneys, dormers, failed, stacks, lanterns };
}
