// The massing of the underground (T598): the layers of bays under a complex, one letter a bay, so two spaces under the ground never overlap — a
// bay is a cellar, a sewer, a stair, the metro or the earth, never two of them. It is read from the complex above (its massing's letters, its
// buildings, the record of its stair cores): the cellars under the buildings with a stair core, the core going on down; the sewers under the
// streets, out of the grid in the middle of every side; the metro under the lane round the block, its station and the stair to the lane.
//
// In the lab it is TypeScript, the choices from the seed: in the game it would be a MarkovJunior program of the module (`massings[].under`, the
// study § 4), on a grid the kernel prepares with the projection of the complex and the world's seams (where the sewers and the line leave the
// block), as the surface's (`preparedGround`). The order of the claims is the order of what cannot move: the stairs under the cores, the line
// and its station, the sewers under the streets, the service stair and the manholes, the cellars last; a claim on a bay already taken is
// refused and counted (`refused`), and the plan looks for another place.
//
// Layers: z 0 the metro (-2), z 1 the cellars and the sewers (-1), right under the street.

import { DX, DY } from '../../../src/mj/wfc';
import { moveCell, rolesOf, type BrickSet, type Face, type Pattern } from '../../../src/kernel/bricks';
import type { Masks } from '../../../src/kernel/brickfabric';
import type { ComplexMassing, ComplexResult } from '../../../src/kernel/complex';

export const UNDER_LAYERS = 2;
const METRO = 0, CELLAR = 1;

/** The letters of the underground massing (the roles of tasselli.ts). */
export const UNDER_ROLES: Record<string, string> = {
  E: 'terra',
  C: 'cantina',
  q: 'piede della scala della cantina (pianerottolo)',
  Q: 'piede della scala della cantina (rampe)',
  W: 'fogna',
  M: 'tombino',
  s: 'scala di servizio della fogna (pianerottolo)',
  Z: 'scala di servizio della fogna (rampe)',
  G: 'galleria',
  I: 'binario della stazione',
  P: 'banchina',
  p: 'scala della metropolitana, piede (pianerottolo)',
  X: 'scala della metropolitana, piede (rampe)',
  k: 'scala della metropolitana sotto la bocca (pianerottolo)',
  K: 'scala della metropolitana sotto la bocca (rampe)',
};

type Want = 'open' | 'closed' | 'door' | 'any';

/** A stair of the underground: its landing and its flights (bays), the layer of its top, where its door looks. */
export interface UnderStair {
  kind: 'cellar' | 'service' | 'metro';
  landing: [number, number];
  flights: [number, number];
  /** The layers it stands in (the metro's two). */
  layers: number[];
  /** The direction (0-3) its landing's door looks to, from the landing. */
  door: number;
  /** The symmetry the foot must take (a cellar stair: its core's). */
  t?: number;
  building?: number;
}

export interface UnderMassing {
  X: number;
  Y: number;
  Z: number;
  letter: (x: number, y: number, z: number) => string;
  /** The building of a bay (cellars), -1 none. */
  owner: (x: number, y: number, z: number) => number;
  want: (x: number, y: number, z: number, d: number) => Want;
  stairs: UnderStair[];
  manholes: Array<[number, number]>;
  /** Where the network leaves the grid (the seams with the next block): bay and side. */
  exits: Array<{ at: [number, number, number]; side: number; what: 'sewer' | 'metro' }>;
  /** Claims refused because the bay was taken (the plan moved them). */
  refused: number;
  /** Bays by letter. */
  counts: Record<string, number>;
  /** What the plan gave up (the metro where no mouth opens, the sewers with no service stair). */
  dropped: string[];
}

/** A small generator from a seed (the lab's: the game would draw in the massing's program). */
export function rng(seed: number): () => number {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The stair cores of the ground storey of a complex, from its record: landing, flights, symmetry, building. */
export function coresOf(r: ComplexResult): Array<{ landing: [number, number]; flights: [number, number]; t: number; building: number }> {
  const out = new Map<string, { landing?: [number, number]; flights?: [number, number]; t: number; building: number }>();
  for (const b of r.info.record.bays) {
    if (b.brick !== 'nucleo-terra' || b.at[2] !== 0) continue;
    // The two bays of one core: the landing is the brick's 0,0,0, the flights 0,1,0; the pair is found by the symmetry and the place.
    const [dx, dy] = moveCell(0, 1, 1, 2, b.t);
    const [lx, ly] = moveCell(0, 0, 1, 2, b.t);
    const ox = b.at[0] - (b.cell === '0,0,0' ? lx : dx), oy = b.at[1] - (b.cell === '0,0,0' ? ly : dy);
    const key = `${ox},${oy},${b.t}`;
    const c = out.get(key) ?? { t: b.t, building: b.building ?? -1 };
    if (b.cell === '0,0,0') c.landing = [b.at[0], b.at[1]];
    else c.flights = [b.at[0], b.at[1]];
    out.set(key, c);
  }
  return [...out.values()].filter((c) => c.landing && c.flights) as Array<{ landing: [number, number]; flights: [number, number]; t: number; building: number }>;
}

const dirOf = (from: [number, number], to: [number, number]): number => [0, 1, 2, 3].find((d) => from[0] + DX[d] === to[0] && from[1] + DY[d] === to[1])!;

/**
 * The underground of a complex at a seed: the plan of the header. `surface` is the complex's massing (its letters, its buildings), `r` the
 * complex (its record says where the cores stand and how they turn). `metro` lays the line and the station (a block); without, cellars and
 * sewers only (the lot of a place).
 */
export function underMassing(surface: ComplexMassing, r: ComplexResult, seed: number, o: { metro: boolean; surfaceSet: BrickSet; cellarChance?: number }): UnderMassing {
  const { X, Y } = surface;
  const Z = UNDER_LAYERS;
  const random = rng(seed * 7919 + 17);
  const L = new Array<string>(X * Y * Z).fill('E');
  const own = new Int32Array(X * Y * Z).fill(-1);
  const idx = (x: number, y: number, z: number) => x + y * X + z * X * Y;
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < X && y < Y;
  let refused = 0;
  const free = (x: number, y: number, z: number) => inside(x, y) && L[idx(x, y, z)] === 'E';
  const claim = (x: number, y: number, z: number, letter: string, owner = -1): boolean => {
    if (!free(x, y, z)) {
      refused++;
      return false;
    }
    L[idx(x, y, z)] = letter;
    own[idx(x, y, z)] = owner;
    return true;
  };
  const claimAll = (bays: Array<[number, number, number, string]>, owner = -1): boolean => {
    if (!bays.every(([x, y, z]) => free(x, y, z))) {
      refused++;
      return false;
    }
    for (const [x, y, z, l] of bays) claim(x, y, z, l, owner);
    return true;
  };
  const onRing = (x: number, y: number) => x === 0 || y === 0 || x === X - 1 || y === Y - 1;
  const outdoor = (x: number, y: number) => inside(x, y) && surface.building(x, y) < 0 && 'SY'.includes(surface.letter(x, y, 0));
  // Where a mouth may open (rule 10, ADR-0064: nothing before a door): a plain bay of street or lane (no outdoor stair, no portico), and no
  // building beside it with a passage toward it. The faces are the surface set's, of the brick the record says, turned as it is.
  const record = new Map(r.info.record.bays.filter((b) => b.at[2] === 0).map((b) => [b.at[0] + b.at[1] * X, b]));
  const faceOf = (x: number, y: number, d: number) => {
    const b = record.get(x + y * X);
    const p = b && o.surfaceSet.byBrick.get(b.brick)?.find((q) => q.t === b.t && q.orig === b.cell);
    return p?.faces[d];
  };
  const mouthOk = (x: number, y: number, end = -1) => {
    if (!outdoor(x, y)) return false;
    const b = record.get(x + y * X);
    const fam = b && o.surfaceSet.bricks.find((k) => k.name === b.brick)?.family;
    if (fam !== 'street' && fam !== 'yard') return false;
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], ny = y + DY[d];
      // The end of the landing (away from the flights) keeps its floor: a door may give onto it.
      if (d === end || !inside(nx, ny) || surface.building(nx, ny) < 0) continue;
      const f = faceOf(nx, ny, (d + 2) % 4);
      if (!f || f.k === 'P' || f.k === 'D') return false;
    }
    return true;
  };
  const stairs: UnderStair[] = [];
  const exits: UnderMassing['exits'] = [];
  const manholes: Array<[number, number]> = [];

  // 1. The cellar stairs under the stair cores: the core goes on down, turned as it is (the joint swaps its ground segment).
  const chance = o.cellarChance ?? 0.75;
  const cores = coresOf(r).filter(() => random() < chance);
  for (const c of cores) {
    const door = dirOf(c.flights, c.landing);
    if (claimAll([[...c.landing, CELLAR, 'q'], [...c.flights, CELLAR, 'Q']], c.building)) stairs.push({ kind: 'cellar', landing: c.landing, flights: c.flights, layers: [CELLAR], door, t: c.t, building: c.building });
  }

  // 2. The metro: the line along a row of the grid (z 0, under everything), the station of three bays with its platform on the row beside,
  //    the stair from the platform's end up through the cellars' layer to a mouth on a lane, a street or a yard. The line goes where a
  //    mouth may open (in the world the line would come first, drawn over many blocks, and the station where its block has room: § 4).
  const dropped: string[] = [];
  if (o.metro) {
    const tries: Array<{ yl: number; yp: number; x0: number; side: 1 | -1 }> = [];
    for (let yl = 1; yl < Y - 1; yl++) for (const yp of [yl - 1, yl + 1]) for (let x0 = 1; x0 + 2 < X - 1; x0++) for (const side of [1, -1] as const) tries.push({ yl, yp, x0, side });
    tries.sort(() => random() - 0.5);
    let placed = false;
    for (const { yl, yp, x0, side } of tries) {
      // The landing beside the platform's end, the flights beyond it, along the platform's row.
      const lx = side > 0 ? x0 + 3 : x0 - 1, fx = lx + side;
      if (!inside(fx, yp) || fx === 0 || fx === X - 1 || lx === 0 || lx === X - 1) continue;
      const end = side > 0 ? 2 : 0;
      if (!(mouthOk(lx, yp, end) && mouthOk(fx, yp)) || ![lx, fx].every((x) => free(x, yp, CELLAR) && free(x, yp, METRO))) continue;
      // The sewers leave the grid in the middle of every side: the stair keeps off the bay where they do.
      const mid = Math.floor(X / 2);
      if (lx === mid || fx === mid) continue;
      for (let x = 0; x < X; x++) claim(x, yl, METRO, x >= x0 && x < x0 + 3 ? 'I' : 'G');
      for (let x = x0; x < x0 + 3; x++) claim(x, yp, METRO, 'P');
      claimAll([[lx, yp, METRO, 'p'], [fx, yp, METRO, 'X'], [lx, yp, CELLAR, 'k'], [fx, yp, CELLAR, 'K']]);
      stairs.push({ kind: 'metro', landing: [lx, yp], flights: [fx, yp], layers: [METRO, CELLAR], door: side > 0 ? 2 : 0 });
      exits.push({ at: [0, yl, METRO], side: 2, what: 'metro' }, { at: [X - 1, yl, METRO], side: 0, what: 'metro' });
      placed = true;
      break;
    }
    if (!placed) dropped.push('metro');
  }

  // 3. The sewers under the streets of the complex, and through the ring where a street meets it, out of the grid (the next block's sewer).
  for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) if (surface.letter(x, y, 0) === 'S' && surface.building(x, y) < 0 && !onRing(x, y)) claim(x, y, CELLAR, 'W');
  const mid = Math.floor(X / 2);
  const ends: Array<[number, number, number]> = [[mid, 0, 3], [mid, Y - 1, 1], [0, mid, 2], [X - 1, mid, 0]];
  for (const [x, y, side] of ends) {
    // A ring bay where a street arrives (a block); on a lot, the middle of the ring's first side carries the sewer of the place.
    const inward: [number, number] = [x - DX[side], y - DY[side]];
    const street = L[idx(inward[0], inward[1], CELLAR)] === 'W';
    if (!street) continue;
    if (claim(x, y, CELLAR, 'W')) exits.push({ at: [x, y, CELLAR], side, what: 'sewer' });
  }
  if (!exits.some((e) => e.what === 'sewer')) {
    // No street (the lot of a place): a sewer under the lane of its first side, out of the grid at both ends.
    for (let x = 0; x < X; x++) claim(x, 0, CELLAR, 'W');
    exits.push({ at: [0, 0, CELLAR], side: 2, what: 'sewer' }, { at: [X - 1, 0, CELLAR], side: 0, what: 'sewer' });
  }

  // 4. The service stair of the sewers: on the ring beside a sewer, its door onto it, its mouth on the lane.
  const sewerRing: Array<[number, number]> = [];
  for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) if (onRing(x, y) && L[idx(x, y, CELLAR)] === 'W') sewerRing.push([x, y]);
  const choices: Array<[number, number, number]> = [];
  for (const [x, y] of sewerRing) for (let d = 0; d < 4; d++) choices.push([x, y, d]);
  choices.sort(() => random() - 0.5);
  for (const [x, y, d] of choices) {
    const lx = x + DX[d], ly = y + DY[d], fx = lx + DX[d], fy = ly + DY[d];
    if (!inside(fx, fy) || !onRing(lx, ly) || !onRing(fx, fy) || !mouthOk(lx, ly, (d + 2) % 4) || !mouthOk(fx, fy)) continue;
    if (!claimAll([[lx, ly, CELLAR, 's'], [fx, fy, CELLAR, 'Z']])) continue;
    stairs.push({ kind: 'service', landing: [lx, ly], flights: [fx, fy], layers: [CELLAR], door: (d + 2) % 4 });
    break;
  }
  // A sewer no one walks down to is not dug (the world's cellar rule: every floor under the ground reached from the ground floor; § 4 says
  // how the network of many blocks would be reached through its seams instead).
  if (!stairs.some((st) => st.kind === 'service')) {
    for (let i = 0; i < L.length; i++) if (L[i] === 'W') L[i] = 'E';
    for (let k = exits.length - 1; k >= 0; k--) if (exits[k].what === 'sewer') exits.splice(k, 1);
    dropped.push('sewer');
  }

  // 5. The manholes: on the straight sewers under a street, one an arm, two to four bays from where the arm starts.
  const isSewer = (x: number, y: number) => inside(x, y) && 'WM'.includes(L[idx(x, y, CELLAR)]);
  const straight = (x: number, y: number) => {
    const n = [0, 1, 2, 3].map((d) => isSewer(x + DX[d], y + DY[d]) || stairs.some((s) => s.kind === 'service' && s.landing[0] === x + DX[d] && s.landing[1] === y + DY[d]));
    return (n[0] && n[2] && !n[1] && !n[3]) || (n[1] && n[3] && !n[0] && !n[2]);
  };
  for (const [ex, ey, side] of ends) {
    const k = 2 + Math.floor(random() * 3);
    const x = ex - DX[side] * k, y = ey - DY[side] * k;
    if (isSewer(x, y) && !onRing(x, y) && straight(x, y) && surface.letter(x, y, 0) === 'S') {
      L[idx(x, y, CELLAR)] = 'M';
      manholes.push([x, y]);
    }
  }
  if (!manholes.length) {
    for (let x = 2; x < X - 2; x++)
      if (isSewer(x, 0) && straight(x, 0) && outdoor(x, 0)) {
        L[idx(x, 0, CELLAR)] = 'M';
        manholes.push([x, 0]);
        break;
      }
  }

  // 6. The cellars: from the landing of every cellar stair, through its door, into the building's columns that are still earth.
  for (const s of stairs) {
    if (s.kind !== 'cellar') continue;
    const first: [number, number] = [s.landing[0] + DX[s.door], s.landing[1] + DY[s.door]];
    const b = s.building!;
    if (!inside(...first) || surface.building(...first) !== b || !claim(...first, CELLAR, 'C', b)) {
      // The door would open on another building, or on what is already dug: the stair stays a core without a cellar.
      L[idx(...s.landing, CELLAR)] = 'E';
      L[idx(...s.flights, CELLAR)] = 'E';
      s.kind = 'cellar';
      s.layers = [];
      continue;
    }
    const n = 2 + Math.floor(random() * 5);
    const grown: Array<[number, number]> = [first];
    for (let k = 0; k < grown.length && grown.length < n; k++) {
      const [x, y] = grown[k];
      for (let d = 0; d < 4 && grown.length < n; d++) {
        const nx = x + DX[d], ny = y + DY[d];
        if (surface.building(nx, ny) === b && free(nx, ny, CELLAR) && claim(nx, ny, CELLAR, 'C', b)) grown.push([nx, ny]);
      }
    }
  }
  const realStairs = stairs.filter((s) => s.layers.length);

  const letter = (x: number, y: number, z: number) => (inside(x, y) && z >= 0 && z < Z ? L[idx(x, y, z)] : 'E');
  const owner = (x: number, y: number, z: number) => (inside(x, y) && z >= 0 && z < Z ? own[idx(x, y, z)] : -1);
  const stairAt = (x: number, y: number, z: number) => realStairs.find((s) => s.layers.includes(z) && ((s.landing[0] === x && s.landing[1] === y) || (s.flights[0] === x && s.flights[1] === y)));
  const want = (x: number, y: number, z: number, d: number): Want => {
    const l = letter(x, y, z);
    if (l === 'E') return 'any';
    const nx = x + DX[d], ny = y + DY[d];
    const out = !inside(nx, ny);
    if (out) return exits.some((e) => e.at[0] === x && e.at[1] === y && e.at[2] === z && e.side === d) ? 'open' : 'closed';
    const n = letter(nx, ny, z);
    const s = stairAt(x, y, z);
    if (s) {
      const partner = s.landing[0] === x && s.landing[1] === y ? s.flights : s.landing;
      if (partner[0] === nx && partner[1] === ny) return 'any';
      const isLanding = s.landing[0] === x && s.landing[1] === y;
      // The foot's door (the lowest layer of the stair); the segment that passes a layer has none.
      if (isLanding && d === s.door && z === Math.min(...s.layers)) return 'door';
      return 'closed';
    }
    const t = stairAt(nx, ny, z);
    if (t) return t.landing[0] === nx && t.landing[1] === ny && (t.door + 2) % 4 === d && z === Math.min(...t.layers) ? (l === 'C' ? 'door' : 'open') : 'closed';
    if (l === 'C') return n === 'C' && owner(nx, ny, z) === owner(x, y, z) ? 'open' : 'closed';
    if (l === 'W' || l === 'M') return n === 'W' || n === 'M' ? 'open' : 'closed';
    if (l === 'G' || l === 'I') return n === 'G' || n === 'I' || (l === 'I' && n === 'P') ? 'open' : 'closed';
    if (l === 'P') return n === 'P' || n === 'I' ? 'open' : 'closed';
    return 'closed';
  };
  const counts: Record<string, number> = {};
  for (const l of L) counts[l] = (counts[l] ?? 0) + 1;
  return { X, Y, Z, letter, owner, want, stairs: realStairs, manholes, exits, refused, counts, dropped };
}

const passage = (f: Face) => f.k === 'P' || f.k === 'D';

/**
 * The patterns every bay of the underground may hold: those whose roles have its letter, whose sides are what the massing wants (open, closed,
 * a door), a cellar stair turned as its core, and no brick of two bays hanging out of the grid. As `cellMasks` (brickfabric.ts) does for the
 * surface; one that nothing fits keeps what its letter allows (the wave says no).
 */
export function underMasks(set: BrickSet, m: UnderMassing): Masks {
  const { X, Y, Z } = m;
  const P = set.patterns;
  const at: Uint8Array[] = [];
  const index = new Int32Array(X * Y * Z);
  const distinct: Uint8Array[] = [];
  const keyOf = new Map<string, number>();
  const fits = (p: Pattern, x: number, y: number, z: number, wants: Want[], t?: number): boolean => {
    if (t !== undefined && p.t !== t) return false;
    for (let d = 0; d < 4; d++) {
      const f = p.faces[d], w = wants[d];
      if (w === 'any') continue;
      if (f.k === 'L') return false;
      if (w === 'open' && !passage(f)) return false;
      if (w === 'closed' && passage(f)) return false;
      if (w === 'door' && f.k !== 'D') return false;
    }
    const [sx, sy, sz] = p.brick.size;
    if (sx === 1 && sy === 1 && sz === 1) return true;
    const [TX, TY] = p.t % 2 ? [sy, sx] : [sx, sy];
    const [cx, cy, cz] = p.cell;
    return x - cx >= 0 && y - cy >= 0 && z - cz >= 0 && x - cx + TX <= X && y - cy + TY <= Y && z - cz + sz <= Z;
  };
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const l = m.letter(x, y, z);
        const wants = [0, 1, 2, 3].map((d) => m.want(x, y, z, d));
        const s = m.stairs.find((st) => st.t !== undefined && st.layers.includes(z) && ((st.landing[0] === x && st.landing[1] === y) || (st.flights[0] === x && st.flights[1] === y)));
        const base = Uint8Array.from(P, (p) => (rolesOf(p).includes(l) ? 1 : 0));
        if (!base.some((v) => v)) throw new Error(`nessun tassello del sottosuolo sta su "${l}"`);
        let mask = Uint8Array.from(P, (p, i) => (base[i] && fits(p, x, y, z, wants, s?.t) ? 1 : 0));
        if (!mask.some((v) => v)) mask = base;
        let key = '';
        for (let i = 0; i < mask.length; i++) if (mask[i]) key += `${i},`;
        let k = keyOf.get(key);
        if (k === undefined) {
          k = distinct.length;
          keyOf.set(key, k);
          distinct.push(mask);
        }
        const i = x + y * X + z * X * Y;
        index[i] = k;
        at[i] = distinct[k];
      }
  return { at, index, distinct, counts: { partyWalls: 0, shopDoors: 0, stairDoors: 0, fences: 0 } };
}
