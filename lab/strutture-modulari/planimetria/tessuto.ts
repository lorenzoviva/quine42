// The plan woven (T680, docs/design/planimetria-complessi.md § 5): what the set would need to dress a plan, tried with the kernel's own
// wave, passes and walk. Nothing of the game is changed: the bricks the plan asks are made here from the walls of the set's own rooms.
//
// - **The rooms by their walls**: a bay of a room is its slab and four sides, each open, a wall or a wall with a door (in the middle, or
//   at an end where the landing of a stair core lies). The seed's sets write 8 of them (12 the steampunk's); the plan asks whichever the
//   storey needs, so they are composed here (`roomBrick`), one a class under the eight symmetries, as the builders of the seed would
//   write them (tools/bricks/builders.ts, `room`).
// - **The stair core with doors on its flanks**: the landing is 12 voxels deep at the front of its bay; a door on a flank opens on it
//   (voxels 2-13 along the side). Three more segments a kind (`-sx`, `-dx`, `-sxdx`), carved from the set's own.
// - **The masks** (`planMasks`): the kernel's hard ones (the letter of the massing, the party wall, a brick of more bays inside the grid
//   and one building, the fences) and, on every bay the plan decides, the pattern whose four sides are the plan's.
// - **The complex** (`weavePlanned`): the kernel's steps as they are (`weave`, `stitch`, `assemble`, the props without models, the facades,
//   the roofs, the stretch, `proveComplex`), with the plan's masks in place of `cellMasks`.

import { BAY, BRICK_VPT, STOREY, BrickVoxels, brickSet, reachedBays, rolesOf, stretchVoxels, walkable, type Brick, type BrickSet, type Fabric, type Pattern } from '../../../src/kernel/bricks';
import { builtRole, type Masks } from '../../../src/kernel/brickfabric';
import { assemble, complexStorey, fabricSources, proveComplex, stitch, wantedBay, weave, type ComplexBuilding, type ComplexMassing, type ComplexModule, type ComplexProof, type MassingSpec } from '../../../src/kernel/complex';
import { dressFacades, roofComplex, roofPlans, type FacadeRun } from '../../../src/kernel/complexpasses';
import { dressProps } from '../../../src/kernel/complexprops';
import { walkIn } from '../../../src/kernel/forms';
import type { Grid3, PaletteEntry } from '../../../src/mj/engine';
import { DX, DY } from '../../../src/mj/wfc';
import type { Plan, PlanSide } from './pianta';

const C = BAY, H = STOREY;

/** A side as a letter: `P` open, `W` a wall, `D` a door in the middle, `l` a door at the low end, `h` at the high end. */
const letterOf = (s: PlanSide): string => (s.kind === 'open' ? 'P' : s.kind === 'wall' ? 'W' : s.off === 'lo' ? 'l' : s.off === 'hi' ? 'h' : 'D');
export const sidesKey = (s: readonly PlanSide[]): string => s.map(letterOf).join('');

const flip = (ch: string) => (ch === 'l' ? 'h' : ch === 'h' ? 'l' : ch);
/** The four sides of a bay under a symmetry of the solver (the mirror on x if t ≥ 4, then t % 4 quarter turns counter-clockwise). */
function turnKey(key: string, t: number): string {
  let k = [...key];
  // The mirror on x swaps +x and -x; along +y and -y the coordinate runs the other way.
  if (t >= 4) k = [k[2], flip(k[1]), k[0], flip(k[3])];
  // A quarter turn (x → y): the side d goes to d + 1; what was along y (on ±x) runs the other way along x.
  for (let r = 0; r < t % 4; r++) k = [k[3], flip(k[0]), k[1], flip(k[2])];
  return k.join('');
}
export const canonicalKey = (key: string): string => [0, 1, 2, 3, 4, 5, 6, 7].map((t) => turnKey(key, t)).sort()[0];

/** Where a door lies along a side, in voxels. */
const DOOR_AT: Record<string, [number, number]> = { D: [10, 21], l: [2, 13], h: [18, 29] };

/** A bay of a room by its four sides (+x, +y, -x, -y), as the seed's builders write a room: the slab, the walls two voxels thick, the doors with their frame. */
export function roomBrick(set: BrickSet, key: string): Brick {
  const code = (ch: string) => {
    const i = set.alphabet.indexOf(ch);
    if (i < 0) throw new Error(`il set non ha la lettera ${ch}`);
    return i;
  };
  const F = code('F'), W = code('W'), N = code('N');
  const v = new BrickVoxels(C, C, H);
  const put = (x: number, y: number, z: number, c: number) => {
    if (x >= 0 && y >= 0 && z >= 0 && x < C && y < C && z < H) v.cells[x + y * C + z * C * C] = c;
  };
  for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) for (let z = 0; z < 2; z++) put(x, y, z, F);
  const at = (d: number, a: number, depth: number): [number, number] => (d === 0 ? [C - 1 - depth, a] : d === 1 ? [a, C - 1 - depth] : d === 2 ? [depth, a] : [a, depth]);
  [...key].forEach((ch, d) => {
    if (ch === 'P') return;
    for (let z = 2; z < H; z++) for (let a = 0; a < C; a++) for (let depth = 0; depth < 2; depth++) put(...at(d, a, depth), z, W);
  });
  // The doors after every wall, so the wall of the next side never closes one at its end.
  [...key].forEach((ch, d) => {
    const door = DOOR_AT[ch];
    if (!door) return;
    const [a0, a1] = door;
    for (let z = 2; z <= 28; z++) for (let a = a0; a <= a1; a++) for (let depth = 0; depth < 2; depth++) put(...at(d, a, depth), z, 0);
    for (let z = 2; z <= 29; z++) for (const a of [a0 - 1, a1 + 1]) put(...at(d, a, 0), z, N);
    for (let a = a0 - 1; a <= a1 + 1; a++) put(...at(d, a, 0), 29, N);
  });
  const doors = [...key].some((ch) => ch in DOOR_AT);
  return { name: `stanza-${key.toLowerCase()}-${[...key].map((ch) => (ch === 'l' ? '1' : ch === 'h' ? '2' : '0')).join('')}`, family: 'room', size: [1, 1, 1], weight: 1, indoor: true, covered: true, roles: { '*': 'HB' }, tags: doors ? ['room', 'door'] : ['room'], program: 'bricks/stanza.xml', voxels: v };
}

/** A segment of the stair core with a door on a flank of its landing (`sx` the -x side as written, `dx` the +x): carved from the set's own. */
function coreVariant(set: BrickSet, base: Brick, flanks: Array<'sx' | 'dx'>): Brick {
  const N = set.alphabet.indexOf('N');
  const v = new BrickVoxels(base.voxels.X, base.voxels.Y, base.voxels.Z, new Uint8Array(base.voxels.cells));
  const put = (x: number, y: number, z: number, c: number) => (v.cells[x + y * v.X + z * v.X * v.Y] = c);
  for (const f of flanks) {
    const xs = f === 'sx' ? [0, 1] : [C - 2, C - 1];
    const outer = f === 'sx' ? 0 : C - 1;
    for (let z = 2; z <= 28; z++) for (let y = 2; y <= 13; y++) for (const x of xs) put(x, y, z, 0);
    for (let z = 2; z <= 29; z++) for (const y of [1, 14]) put(outer, y, z, N);
    for (let y = 1; y <= 14; y++) put(outer, y, 29, N);
  }
  return { ...base, name: `${base.name}-${flanks.join('')}`, voxels: v };
}

/**
 * The set of a setting with what the plans ask: the rooms by their walls of every class the plans use, the stair core with the doors on
 * its flanks; without the set's own rooms, corridors and straight stairs, which a plan never places.
 */
export function planSet(base: BrickSet, plans: readonly Plan[]): { set: BrickSet; rooms: string[] } {
  const keys = new Set<string>();
  for (const p of plans) for (let i = 0; i < p.unitOf.length; i++) if (p.unitOf[i] >= 0) keys.add(canonicalKey(sidesKey(p.sides(i)!)));
  const kept = base.bricks.filter((b) => !['room', 'corridor', 'stair'].includes(b.family));
  const cores = kept.filter((b) => ['nucleo-terra', 'nucleo-piano', 'nucleo-cima'].includes(b.name));
  const extra: Brick[] = [...keys].sort().map((k) => roomBrick(base, k));
  for (const c of cores) for (const flanks of [['sx'], ['dx'], ['sx', 'dx']] as Array<Array<'sx' | 'dx'>>) extra.push(coreVariant(base, c, flanks));
  // The variants of the set's open bays (T595) go with it as they are.
  const variants = [...base.variants.values()].flat();
  return { set: brickSet(base.spec, [...kept, ...variants, ...extra]), rooms: [...keys].sort() };
}

const passage = (k: string) => k === 'P' || k === 'D';

/** Whether a face is what the plan says of a side. */
function faceIs(p: Pattern, d: number, s: PlanSide): boolean {
  const f = p.faces[d];
  if (s.kind === 'open') return f.k === 'P' && f.io === 'i';
  if (s.kind === 'wall') return f.k === 'W';
  if (f.k !== 'D') return false;
  return s.off === 'lo' ? f.u0 === 2 : s.off === 'hi' ? f.u0 === 18 : f.u0 === 10;
}

/**
 * The masks of the wave from the plan: the kernel's hard ones (`cellMasks`: the letter, the party wall, a brick of more bays inside the
 * grid and one building, a garden's fence on the street) and on every bay the plan decides the patterns whose sides are the plan's. Throws
 * where the set has none (the plan asks a brick the set cannot give).
 */
export function planMasks(set: BrickSet, m: ComplexMassing, plan: Plan): Masks {
  const { X, Y, Z } = m;
  const P = set.patterns;
  const byRole = new Map<string, Uint8Array>();
  const fenceCode = set.alphabet.indexOf('f');
  const fenced = (p: Pattern, d: number): boolean => {
    if (fenceCode < 0 || !p.brick.tags.includes('fence')) return false;
    for (let u = 0; u < BAY; u++) {
      const [x, y] = d === 0 ? [BAY - 1, u] : d === 2 ? [0, u] : d === 1 ? [u, BAY - 1] : [u, 0];
      for (let z = 1; z < 7; z++) if (p.voxels.get(x, y, z) === fenceCode) return true;
    }
    return false;
  };
  const fences = P.map((p) => [0, 1, 2, 3].map((d) => fenced(p, d)));
  const at: Uint8Array[] = [];
  const counts = { partyWalls: 0, shopDoors: 0, stairDoors: 0, fences: 0 };
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const L = m.letter(x, y, z);
        let base = byRole.get(L);
        if (!base) {
          base = Uint8Array.from(P, (p) => (rolesOf(p).includes(L) ? 1 : 0));
          if (!base.some((v) => v)) throw new Error(`nessun tassello del set sta su "${L}"`);
          byRole.set(L, base);
        }
        const b = m.building(x, y);
        const i = x + y * X + z * X * Y;
        const want: Array<(p: Pattern) => boolean> = [];
        for (let d = 0; d < 4; d++) {
          const nx = x + DX[d], ny = y + DY[d];
          const nb = nx >= 0 && ny >= 0 && nx < X && ny < Y ? m.building(nx, ny) : -1;
          if (b >= 0 && nb >= 0 && nb !== b && builtRole(L)) (want.push((p) => !passage(p.faces[d].k)), counts.partyWalls++);
        }
        want.push((p) => {
          const [sx, sy, sz] = p.brick.size;
          if (sx === 1 && sy === 1 && sz === 1) return true;
          const [TX, TY] = p.t % 2 ? [sy, sx] : [sx, sy];
          const [cx, cy, cz] = p.cell;
          if (!(x - cx >= 0 && y - cy >= 0 && z - cz >= 0 && x - cx + TX <= X && y - cy + TY <= Y && z - cz + sz <= Z)) return false;
          if (b >= 0) for (let j = 0; j < TY; j++) for (let k = 0; k < TX; k++) if (m.building(x - cx + k, y - cy + j) !== b) return false;
          return true;
        });
        if (L === 'G') {
          const street = [0, 1, 2, 3].map((d) => m.letter(x + DX[d], y + DY[d], 0) === 'S');
          const exact = (p: Pattern) => [0, 1, 2, 3].every((d) => fences[p.index][d] === street[d]);
          const within = (p: Pattern) => [0, 1, 2, 3].every((d) => !fences[p.index][d] || street[d]);
          const own = base;
          want.push(P.some((p) => own[p.index] && exact(p)) ? exact : within);
        }
        // The plan: the sides of a bay of a room, of the landing of a stair core.
        const sides = plan.sides(i);
        if (sides) {
          const room = plan.unitOf[i] >= 0;
          want.push((p) => (!room || (p.brick.family === 'room' && p.brick.size.every((n) => n === 1))) && [0, 1, 2, 3].every((d) => (!room && sides[d].kind === 'open') || faceIs(p, d, sides[d])));
        }
        const own = base;
        let mask = Uint8Array.from(P, (p) => (own[p.index] && want.every((w) => w(p)) ? 1 : 0));
        if (!mask.some((v) => v)) {
          // A bay the plan decides must have its brick; any other keeps what its letter allows, as the kernel's masks do (the wave says no).
          if (sides) throw new Error(`nessun tassello per ${L} in ${x},${y},${z} coi lati ${sidesKey(sides)}`);
          mask = own;
        }
        at[i] = mask;
      }
  return { at, index: new Int32Array(X * Y * Z), distinct: [], counts };
}

/**
 * The bays inside the buildings (rooms, corridors, stairs, the stair cores) where no body arrives: the kernel's walk on the final voxels
 * from outside, the one `proveComplex` makes, bay by bay. What a complex leaves sealed, on every storey (the kernel's proof asks only the
 * rooms of the ground and that the graph and the walk agree).
 */
export function unwalkedBays(f: Fabric, grid: Grid3, palette: Record<string, PaletteEntry>, storey: number): string[] {
  const { X, Y, Z } = f;
  const walked = walkIn({ X: grid.X, Y: grid.Y, Z: grid.Z, cells: grid.cells, alphabet: grid.alphabet }, palette, BRICK_VPT, 0, [], 1, {});
  const byWalk = new Uint8Array(X * Y * Z);
  for (const c of walked.celle) {
    const bx = Math.floor(c.x / BAY), by = Math.floor(c.y / BAY);
    if (bx < 0 || by < 0 || bx >= X || by >= Y) continue;
    byWalk[bx + by * X + Math.min(Z - 1, Math.max(0, Math.floor(c.z / storey))) * X * Y] = 1;
  }
  const out: string[] = [];
  for (let i = 0; i < f.at.length; i++) {
    const p = f.set.patterns[f.at[i]];
    if (walkable(p) && ['room', 'corridor', 'stair', 'core'].includes(p.brick.family) && !byWalk[i]) out.push(`${i % X},${Math.floor(i / X) % Y},${Math.floor(i / (X * Y))} ${p.brick.name}`);
  }
  return out;
}

export interface PlannedComplex {
  grid: Grid3;
  palette: Record<string, PaletteEntry>;
  fabric: Fabric;
  plan: Plan;
  proof: ComplexProof;
  /** Bays the stitching dressed again (none, if the plan holds by itself), wanted bays the graph does not reach. */
  stitched: number;
  unreachedGraph: number;
  /** Those bays: where, and their brick. */
  unreachedBays: string[];
  facades: FacadeRun;
  storey: number;
  ms: { masks: number; wave: number; passes: number; proof: number; total: number };
  tries: number;
}

/**
 * A complex woven on its plan: the kernel's steps as `buildComplex` runs them for one seed, the plan's masks in place of `cellMasks`, no
 * props nor underground. Throws why not (the wave refuses, the set lacks a brick).
 */
export function weavePlanned(mod: ComplexModule, spec: MassingSpec, set: BrickSet, massing: ComplexMassing, buildings: ComplexBuilding[], plan: Plan, seed: number, dress?: (grid: Grid3, fabric: Fabric, code: (key: string, name: string, colour: string) => number) => void): PlannedComplex {
  const t0 = performance.now();
  const { X, Y, Z } = massing;
  let ta = performance.now();
  const masks = planMasks(set, massing, plan);
  const msMasks = performance.now() - ta;
  ta = performance.now();
  const w = weave(set, masks, X, Y, Z, seed);
  const msWave = performance.now() - ta;
  if (!w.at) throw new Error(`l'onda non si chiude (${w.why ?? 'nessun tentativo'})`);
  const fabric: Fabric = { set, X, Y, Z, at: w.at };
  const sources = fabricSources(fabric, massing);
  const wanted = wantedBay(massing);
  const st = stitch(fabric, masks, sources, (p, i) => wanted(p, i, X, Y));
  const reached = reachedBays(fabric, sources);
  const unreachedBays: string[] = [];
  for (let i = 0; i < fabric.at.length; i++) {
    const p = set.patterns[fabric.at[i]];
    if (walkable(p) && wanted(p, i, X, Y) && !reached[i] && p.brick.family !== 'roof') unreachedBays.push(`${i % X},${Math.floor(i / X) % Y},${Math.floor(i / (X * Y))} ${p.brick.name}`);
  }
  const unreachedGraph = unreachedBays.length;
  ta = performance.now();
  const voxels = assemble(set, massing, buildings, fabric.at);
  const storey = complexStorey(mod, spec);
  // The props as the game has them without models of the library (T645): the set's voxels of a prop are never drawn, the place stays empty.
  const colour = (key: string, name: string, c: string) => {
    try {
      return voxels.colours.code(key, name, c);
    } catch {
      return undefined;
    }
  };
  dressProps(set, fabric, { X: voxels.grid.X, Y: voxels.grid.Y, cells: voxels.grid.cells, code: colour }, {}, seed, storey);
  const roofs = roofPlans(massing, buildings, fabric, reached);
  const facades = dressFacades(voxels, massing, buildings, fabric, seed);
  roofComplex(voxels, massing, roofs, seed);
  dress?.(voxels.grid, fabric, (key, name, colour) => voxels.colours.code(key, name, colour));
  voxels.grid.alphabet = voxels.colours.alphabet;
  const msPasses = performance.now() - ta;
  const grid = stretchVoxels(voxels.grid, storey);
  ta = performance.now();
  const proof = proveComplex(fabric, massing, reached, grid, voxels.colours.palette, storey);
  const msProof = performance.now() - ta;
  return { grid, palette: voxels.colours.palette, fabric, plan, proof, stitched: st.opened, unreachedGraph, unreachedBays, facades, storey, ms: { masks: msMasks, wave: msWave, passes: msPasses, proof: msProof, total: performance.now() - t0 }, tries: w.tries };
}
