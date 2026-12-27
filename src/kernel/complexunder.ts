// The underground of a complex (T612, U2 of docs/design/sottosuolo-a-blocchi.md § 7; ADR-0314): under the bays of a complex, two layers of bays
// of the same measure (2 × 2 tiles and a storey of 32), the layer −1 right under the street (the cellars, the sewers) and the layer −2 (the
// metro); one letter a bay (`UNDER_ROLES`), so two spaces under the ground never overlap. It is the kernel's from the complex above to the
// voxels joined under it:
//
//   1. the **grid** the kernel prepares (`preparedUnder`): the two layers of earth and, on top, the projection of the complex — the lane round
//      the lot, the streets, the yards, the buildings, the bays of the stair cores that go down, where a mouth may open (no door looks onto it,
//      ADR-0064) — the candidates of the sewers under the streets and the seams where they leave the block, the colour of every building
//      (never two touching with one), so a cellar grows under its own building only;
//   2. the **program of the underground** of the massing (`massings[].under`, MarkovJunior, the author's D5 A to T598), the mouths first: the
//      service stair of the sewers, then the metro with its station and its stair; then the networks grown from their stairs (the sewers, the
//      line), the manholes, the cellars from the cores last. What grows from no stair is not dug (the author's D2 B: every block on its own);
//   3. the **reading** (`readUnder`): the letters of the two layers, the stairs (landing and flights, the side of the door, the core's turn
//      for a cellar's), the manholes, the seams; the **masks** (`underMasks`), as `cellMasks` does for the surface, and the wave of the set of
//      the underground (`weave` of complex.ts);
//   4. the **joints** (`joinUnder`), the only voxels of the complex this touches: the core that goes on down (its ground segment becomes the
//      one of a storey), the mouth over the flights of a stair that comes up (the slab open, a railing), the iron cover of a manhole;
//   5. the **earth by column** (`stackUnder`): the underground's voxels only in the columns where something is dug (the earth there too, under
//      a cellar, over the metro); every other column is the earth of the place, its strata, as the terrain draws it (study § 5, points 8 and
//      10). The form's `base` is the two layers, its hole the dug columns (`groundOfForm` finds them).
//
// The proof (complex.ts, `proveComplex`) walks the voxels joined, once, from the street: the world's cellar rule (every floor under the ground
// reached from the ground storey) and the body's walk into every bay under the ground. A manhole is climbed by the rungs of its ladder
// (`ManholeClimb`, T610's ladder brought onto the voxels of a form): no means of one's own, and the climb opens the cover.

import { compileMjx } from '../mj/model';
import { runOn, type Grid3 } from '../mj/engine';
import { FORM_LIMITS } from '../mj/run';
import { DX, DY } from '../mj/wfc';
import { hash32 } from './rng';
import { ASKED_TAGS, BAY, STOREY, UNDER_ROLES, faceKey, rolesOf, walkable, type BrickSet, type Face, type Fabric, type Pattern } from './bricks';
import { downTwin } from './planfabric';
import type { Masks } from './brickfabric';
import type { ComplexMassing } from './complex';
import type { FedSeam } from './undernet';

/** The layers of bays under a complex: −1 (z 1, right under the street) and −2 (z 0, the metro). */
export const UNDER_LAYERS = 2;
/** The voxels under the ground of a complex with its underground: the layers at the bricks' storey (the underground is never stretched). */
export const UNDER_BASE = UNDER_LAYERS * STOREY;
const UPPER = 1;

/**
 * The letters of the grid the kernel prepares for the program of the underground (T612): the earth of the two layers, the sewers' candidates
 * and the colours of the buildings on the layer −1, and the projection of the complex on top. Disjoint from the letters the program writes
 * under (`UNDER_ROLES` and its own), so a rule of one layer never reads another.
 */
export const UNDER_INPUT = {
  /** The layers under the ground: the grid's empty cell, the program's first value. */
  earth: 'E',
  /** A bay of the layer −1 under a street of the complex, or a seam where the sewers leave the block (the world's network). */
  sewer: 'w',
  /** The colours of the buildings on the layer −1, under their columns: two buildings that touch never have one. */
  colours: 'abcdef',
  /** The projection: the lane round the lot, a street of the complex, another open bay (a yard, a garden), with a mouth or not. */
  lane: 'L',
  laneMouth: 'l',
  street: 'T',
  streetMouth: 't',
  yard: 'Y',
  yardMouth: 'y',
  /** A column of a building; the landing and the flights of a stair core that may go down (its ground segment under a storey's). */
  building: 'B',
  coreLanding: 'N',
  coreFlights: 'F',
  /**
   * The world's networks (T613, U3; ADR-0316), only for a program that says these letters among its values: the candidates of the metro's
   * line on the layer −2 along x (`h`) or along y (`v`), where a line of the world crosses the block; a seam the next block feeds, of the
   * sewers (`u`, on the layer −1) and of the metro (`n`, on the layer −2), from which the program grows the network as from a stair.
   */
  metroAlong: 'h',
  metroAcross: 'v',
  sewerFed: 'u',
  metroFed: 'n',
  /**
   * The bays beside the row of the metro's line the world fixed (T635, U3b), where the platform may go: then the candidates of the line are
   * that row only. Only for a program that says it; one that does not has the candidates over all the layer, as before.
   */
  metroBeside: 'j',
} as const;

/** The most colours of buildings (a map of a grid is coloured with six, the smallest last: it is planar). */
export const UNDER_COLOURS = UNDER_INPUT.colours.length;

/** The bounds of the program of an underground (rule 7: the Council will write them, U4). */
export const UNDER_LIMITS = { program: 30_000, steps: 400_000, ms: 4_000 } as const;

const ring = (x: number, y: number, X: number, Y: number) => x === 0 || y === 0 || x === X - 1 || y === Y - 1;
const passage = (f: Face) => f.k === 'P' || f.k === 'D';
const dirOf = (from: readonly [number, number], to: readonly [number, number]): number => [0, 1, 2, 3].find((d) => from[0] + DX[d] === to[0] && from[1] + DY[d] === to[1]) ?? -1;

/** A stair core of the ground storey of a complex: its landing and flights (bays), its turn, its building. */
export interface UnderCore {
  landing: [number, number];
  flights: [number, number];
  t: number;
  building: number;
  /**
   * The patterns of the set's segment of a storey (landing, flights), in the core's turn, that the ground segment becomes when the core
   * goes down (T614): for a core under the top of its stair (a house of two storeys, aurora's), with no segment of a storey over it to copy.
   */
  segment?: [number, number];
}

/** A seam of the underground: where a network leaves the grid toward the next block (U3), the bay and the side, and whether the next block feeds it. */
export interface UnderSeam {
  net: 'sewer' | 'metro';
  at: [number, number, number];
  side: number;
  fed?: true;
}

/**
 * What the world asks of the underground of a complex (T613; `UnderPiece` of undernet.ts in the complex's frame): the sides of the sewers'
 * backbones (absent: as before the world's networks, the middle of every side where a street arrives, or the lane of the first side), the
 * axis of the metro's line (absent: no metro), the seams the next block feeds, what the world offered and the block cannot take.
 */
export interface UnderAsk {
  sewer?: readonly number[];
  metro?: 0 | 1;
  /** The bay across the line where the world fixed its row (T635): the line's candidates there, the platform's beside it. */
  row?: number;
  fed?: { sewer?: readonly number[]; metro?: readonly FedSeam[] };
  renounced?: readonly string[];
}

/** The networks of the world a set of the underground has bricks for (T614): the sewers (a sewer, `W`), the metro (a tunnel, `G`). */
export interface UnderNets {
  sewer: boolean;
  metro: boolean;
}

/** The networks a set of the underground can dig (T614, by the letters of its bricks): read from the set, which the clients have too. */
export function underNetsOf(spec: { bricks?: ReadonlyArray<{ roles?: Readonly<Record<string, string>> }> } | undefined): UnderNets {
  const letters = new Set((spec?.bricks ?? []).flatMap((b) => Object.values(b.roles ?? {}).flatMap((l) => [...String(l)])));
  return { sewer: letters.has('W'), metro: letters.has('G') };
}

/**
 * What the world asks of an underground within the networks its set has (T614): the world never offers a network a universe does not dig
 * (aurora's cellars have no sewer, no metro), so nothing is renounced that was never there. Absent sewers' sides with no sewer: none.
 */
export function askWithin<T extends UnderAsk>(ask: T, nets: UnderNets): T {
  const out: T = { ...ask };
  if (!nets.sewer) {
    (out as UnderAsk).sewer = [];
    if (out.fed?.sewer) out.fed = { ...(out.fed.metro ? { metro: out.fed.metro } : {}) };
  }
  if (!nets.metro) {
    delete out.metro;
    if (out.fed?.metro) out.fed = { ...(out.fed.sewer ? { sewer: out.fed.sewer } : {}) };
    if (out.renounced) {
      const r = out.renounced.filter((x) => x !== 'metro-crossing');
      if (r.length) out.renounced = r;
      else delete out.renounced;
    }
  }
  if (out.fed && !out.fed.sewer && !out.fed.metro) delete out.fed;
  return out;
}

/** What the kernel prepares for the program of the underground, and what it keeps of the complex to read what the program wrote. */
export interface PreparedUnder {
  grid: Grid3;
  cores: UnderCore[];
  /** Whether the layer −1 has candidates of the sewers (the world's network reaches the block). */
  sewers: boolean;
  /** Whether the layer −2 has the candidates of a line of the metro (T613: a line of the world crosses the block). */
  metro?: boolean;
  /** The seams the kernel wrote (T613): the sewers' where the piece says, the fed ones of the metro. */
  seams: UnderSeam[];
  /** Whether the world said the sewers' seams (T613): then they are the only ones, never a corner of the lane that touches the edge. */
  sewerSeams?: boolean;
}

/** The letters a program of the underground says among its values (its root's `values`): the kernel writes the world's only for one that knows them. */
export function programLetters(xml: string): Set<string> {
  const m = /<[a-z]+\b[^>]*?\svalues="([^"]*)"/i.exec(xml);
  return new Set(m ? [...m[1]] : []);
}

/**
 * The cores of the ground storey of a complex that may go on down (T612): a landing (`q`) and its flights (`Q`) of one core brick, with a
 * segment of the same core over them (a storey above, whose segment the joint lays on the ground's).
 */
export function coresOf(m: ComplexMassing, f: Fabric): UnderCore[] {
  const out: UnderCore[] = [];
  const P = f.set.patterns;
  const at = (x: number, y: number, z: number) => (x < 0 || y < 0 || x >= f.X || y >= f.Y || z < 0 || z >= f.Z ? undefined : P[f.at[x + y * f.X + z * f.X * f.Y]]);
  for (let y = 0; y < m.Y; y++)
    for (let x = 0; x < m.X; x++) {
      if (m.letter(x, y, 0) !== 'q') continue;
      const p = at(x, y, 0);
      if (!p || p.brick.family !== 'core' || p.brick.size[1] !== 2 || p.orig !== '0,0,0') continue;
      // The flights: the brick's bay 0,1,0 in its turn, beside the landing.
      const d = [0, 1, 2, 3].find((k) => {
        const q = at(x + DX[k], y + DY[k], 0);
        return q?.brick === p.brick && q.t === p.t && q.orig === '0,1,0';
      });
      if (d === undefined) continue;
      const fx = x + DX[d], fy = y + DY[d];
      const up = at(x, y, 1), upF = at(fx, fy, 1);
      if (!up || !upF) continue;
      if (m.letter(fx, fy, 0) !== 'Q' || m.building(x, y) < 0 || m.building(fx, fy) !== m.building(x, y)) continue;
      const core = { landing: [x, y] as [number, number], flights: [fx, fy] as [number, number], t: p.t, building: m.building(x, y) };
      // The segment over it goes on down as it is where its doors are the ground's (a set's own segments: one door, before the landing).
      const sameDoors = [0, 1, 2, 3].every((k) => (p.faces[k].k === 'L') === (up.faces[k].k === 'L') && (p.faces[k].k === 'L' || faceKey(p.faces[k]) === faceKey(up.faces[k])));
      if (up.brick.family === 'core' && upF.brick === up.brick && up.t === p.t && sameDoors) {
        out.push(core);
        continue;
      }
      // Under the top of its stair (T614: a house of two storeys; the top's shaft open below, in the core's turn, never the air), or under a
      // segment with other doors than the ground's (T724: the doors of every landing are its plan's): the set's segment of a storey, in the
      // core's turn and with the ground's doors, if the set has one that goes on down (its shaft open below).
      if (!up.brick.shaft?.bottom || upF.brick !== up.brick || up.t !== p.t) continue;
      const twin = downTwin(f.set, p);
      if (twin) out.push({ ...core, segment: [twin[0].index, twin[1].index] });
    }
  return out;
}

/**
 * Whether a mouth may open on a bay of the ground storey (T612, the study's `mouthOk`; ADR-0064, nothing before a door): an open bay (no
 * building), its brick a street or a yard (never an outdoor stair, a portico, a bridge, a garden's fence; what stands on it, a tree, a bench,
 * goes with the slab: `joinUnder`), and no building beside it that looks onto it with a passage or a door.
 */
export function mouthAllowed(m: ComplexMassing, f: Fabric, x: number, y: number): boolean {
  if (m.building(x, y) >= 0) return false;
  const p = f.set.patterns[f.at[x + y * f.X]];
  if (p.brick.family !== 'street' && p.brick.family !== 'yard') return false;
  if (p.brick.tags.includes('fence')) return false;
  for (let d = 0; d < 4; d++) {
    const nx = x + DX[d], ny = y + DY[d];
    if (nx < 0 || ny < 0 || nx >= m.X || ny >= m.Y || m.building(nx, ny) < 0) continue;
    if (passage(f.set.patterns[f.at[nx + ny * f.X]].faces[(d + 2) % 4])) return false;
  }
  return true;
}

/**
 * The colour of every building (T612): a building never has the colour of one beside it (the smallest last, so six are always enough on a
 * map of a grid); -1 where there is none.
 */
export function buildingColours(m: ComplexMassing): Int8Array {
  const { X, Y } = m;
  const n = Math.max(-1, ...Array.from({ length: X * Y }, (_, i) => m.building(i % X, Math.floor(i / X)))) + 1;
  const near: Array<Set<number>> = Array.from({ length: n }, () => new Set());
  for (let y = 0; y < Y; y++)
    for (let x = 0; x < X; x++) {
      const b = m.building(x, y);
      if (b < 0) continue;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const c = m.building(x + dx, y + dy);
        if (c >= 0 && c !== b) near[b].add(c), near[c].add(b);
      }
    }
  // The smallest last: take away the building with the fewest neighbours left, then colour back from the last taken.
  const left = new Set(Array.from({ length: n }, (_, b) => b));
  const order: number[] = [];
  while (left.size) {
    let best = -1, deg = Infinity;
    for (const b of left) {
      let d = 0;
      for (const c of near[b]) if (left.has(c)) d++;
      if (d < deg) (best = b), (deg = d);
    }
    left.delete(best);
    order.push(best);
  }
  const colour = new Int8Array(n).fill(-1);
  for (const b of order.reverse()) {
    const used = new Set([...near[b]].map((c) => colour[c]));
    let k = 0;
    while (used.has(k)) k++;
    if (k >= UNDER_COLOURS) throw new Error(`gli edifici del complesso vogliono più di ${UNDER_COLOURS} colori`);
    colour[b] = k;
  }
  const out = new Int8Array(X * Y).fill(-1);
  for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) out[x + y * X] = m.building(x, y) >= 0 ? colour[m.building(x, y)] : -1;
  return out;
}

/**
 * The grid of the program of the underground (T612): X × Y bays of the complex and three layers, z 0 the metro's (−2), z 1 the one right under
 * the street (−1), z 2 the projection of the complex (`UNDER_INPUT`). On z 1 the candidates of the sewers: under the streets of the complex and,
 * where a street meets the lane in the middle of a side, the seam there (the next block's sewer); a lot with no street has them under the lane.
 * With the world's piece (T613, `ask`): the seams only on the sides a backbone crosses (a lot with no street: the lane from seam to seam, round
 * by its first side), none where no backbone reaches the block; on z 0 the candidates of the metro's line along its axis; the seams the next
 * block feeds. The world's letters only for a program that says them (`letters`): one of before keeps the grid of before.
 */
export function preparedUnder(m: ComplexMassing, f: Fabric, ask?: UnderAsk, letters?: ReadonlySet<string>): PreparedUnder {
  const { X, Y } = m;
  const Z = UNDER_LAYERS + 1;
  const I = UNDER_INPUT;
  const knows = (ch: string) => !!letters?.has(ch);
  // The earth is the grid's empty cell: a program's first value (its `values` start with it, as a massing's start with the air).
  const list: string[] = ['.', I.sewer, ...I.colours, I.lane, I.laneMouth, I.street, I.streetMouth, I.yard, I.yardMouth, I.building, I.coreLanding, I.coreFlights];
  for (const ch of [I.metroAlong, I.metroAcross, I.sewerFed, I.metroFed, I.metroBeside]) if (knows(ch)) list.push(ch);
  const code = new Map(list.map((ch, i) => [ch, i]));
  const cells = new Uint8Array(X * Y * Z);
  const at = (x: number, y: number, z: number) => x + y * X + z * X * Y;
  const colours = buildingColours(m);
  const cores = coresOf(m, f);
  const street = (x: number, y: number) => !ring(x, y, X, Y) && m.building(x, y) < 0 && m.letter(x, y, 0) === 'S';
  let sewers = false, streets = false;
  for (let y = 0; y < Y; y++)
    for (let x = 0; x < X; x++) {
      const mouth = mouthAllowed(m, f, x, y);
      let top: string;
      if (m.building(x, y) >= 0) top = I.building;
      else if (ring(x, y, X, Y)) top = mouth ? I.laneMouth : I.lane;
      else if (street(x, y)) top = mouth ? I.streetMouth : I.street;
      else top = mouth ? I.yardMouth : I.yard;
      cells[at(x, y, 2)] = code.get(top)!;
      if (colours[x + y * X] >= 0) cells[at(x, y, UPPER)] = code.get(I.colours[colours[x + y * X]])!;
      if (street(x, y)) streets = true;
    }
  for (const c of cores) {
    cells[at(...c.landing, 2)] = code.get(I.coreLanding)!;
    cells[at(...c.flights, 2)] = code.get(I.coreFlights)!;
  }
  const seams: UnderSeam[] = [];
  const mid = Math.floor(X / 2), midY = Math.floor(Y / 2);
  // The seam in the middle of every side, with the bay inside it: east, south, west, north (as DX, DY).
  const sideSeam: Array<[number, number, number, number]> = [[X - 1, midY, X - 2, midY], [mid, Y - 1, mid, Y - 2], [0, midY, 1, midY], [mid, 0, mid, 1]];
  const sides = ask?.sewer;
  const fedSewer = new Set(knows(I.sewerFed) ? (ask?.fed?.sewer ?? []).filter((d) => sides?.includes(d)) : []);
  const sew = (x: number, y: number) => {
    if (m.building(x, y) >= 0) return;
    cells[at(x, y, UPPER)] = code.get(I.sewer)!;
    sewers = true;
  };
  const seamAt = (d: number) => {
    const [x, y] = sideSeam[d];
    if (fedSewer.has(d)) cells[at(x, y, UPPER)] = code.get(I.sewerFed)!;
    seams.push({ net: 'sewer', at: [x, y, UPPER], side: d, ...(fedSewer.has(d) ? { fed: true as const } : {}) });
  };
  if (sides === undefined) {
    // As before the world's networks (T612): the streets, the seam where one arrives in the middle of a side; a lot with no street, its first lane.
    for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) if (street(x, y)) sew(x, y);
    for (const [x, y, ix, iy] of [sideSeam[3], sideSeam[1], sideSeam[2], sideSeam[0]]) if (street(ix, iy)) cells[at(x, y, UPPER)] = code.get(I.sewer)!;
    if (!sewers) for (let x = 0; x < X; x++) sew(x, 0);
  } else if (sides.length && streets) {
    // The backbones of the world through a block with streets: its streets, the seams of the sides they cross where a street arrives.
    for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) if (street(x, y)) sew(x, y);
    for (const d of sides) {
      const [x, y, ix, iy] = sideSeam[d];
      if (!street(ix, iy) || m.building(x, y) >= 0) continue;
      sew(x, y);
      seamAt(d);
    }
  } else if (sides.length) {
    // A lot with no street (T613): the sewer under the lane, from the seam of every side round by the first side of its axis (y 0 for the
    // seams east and west, x 0 for those north and south), so the seams of the block are joined as the backbones go through it.
    const lane = new Set<number>();
    const run = (x0: number, y0: number, x1: number, y1: number) => {
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) lane.add(x + y * X);
    };
    if (sides.includes(0) || sides.includes(2)) {
      if (sides.includes(2)) run(0, midY, 0, 0);
      if (sides.includes(0)) run(X - 1, midY, X - 1, 0);
      run(sides.includes(2) ? 0 : mid, 0, sides.includes(0) ? X - 1 : mid, 0);
    }
    if (sides.includes(1) || sides.includes(3)) {
      if (sides.includes(3)) run(mid, 0, 0, 0);
      if (sides.includes(1)) run(mid, Y - 1, 0, Y - 1);
      run(0, sides.includes(3) ? 0 : midY, 0, sides.includes(1) ? Y - 1 : midY);
    }
    for (const i of [...lane].sort((a, b) => a - b)) sew(i % X, Math.floor(i / X));
    for (const d of sides) if (m.building(sideSeam[d][0], sideSeam[d][1]) < 0) seamAt(d);
  }
  // The metro's line (T613): its candidates over all the layer −2, of its axis (the program lays the station along it, the line to both ends).
  let metro = false;
  const axisLetter = ask?.metro === 0 ? I.metroAlong : ask?.metro === 1 ? I.metroAcross : undefined;
  if (axisLetter && knows(axisLetter)) {
    metro = true;
    // The row the world fixed for the line (T635), for a program that knows the platform's bays beside it: the line's candidates there only.
    const across = ask!.metro === 0 ? Y : X;
    const row = knows(I.metroBeside) && Number.isInteger(ask?.row) && ask!.row! > 0 && ask!.row! < across - 1 ? ask!.row! : undefined;
    if (row === undefined) cells.fill(code.get(axisLetter)!, 0, X * Y);
    else
      for (let y = 0; y < Y; y++)
        for (let x = 0; x < X; x++) {
          const k = ask!.metro === 0 ? y : x;
          if (k === row) cells[at(x, y, 0)] = code.get(axisLetter)!;
          else if (Math.abs(k - row) === 1) cells[at(x, y, 0)] = code.get(I.metroBeside)!;
        }
    if (knows(I.metroFed))
      for (const fs of ask?.fed?.metro ?? []) {
        // A fed seam of the line's own axis, on its side, at a bay along it that is not a corner: the line's row, if the world fixed it.
        if (!(fs.side >= 0 && fs.side < 4) || fs.side % 2 !== ask!.metro) continue;
        const along = fs.side % 2 === 0 ? Y : X;
        const k = Number.isInteger(fs.at) && fs.at! > 0 && fs.at! < along - 1 ? fs.at! : (row ?? Math.floor(along / 2));
        const x = fs.side === 0 ? X - 1 : fs.side === 2 ? 0 : k, y = fs.side === 1 ? Y - 1 : fs.side === 3 ? 0 : k;
        cells[at(x, y, 0)] = code.get(I.metroFed)!;
        seams.push({ net: 'metro', at: [x, y, 0], side: fs.side, fed: true });
      }
  }
  return { grid: { X, Y, Z, cells, alphabet: list, log: [], epoch: 0 }, cores, sewers, ...(metro ? { metro } : {}), seams, ...(sides !== undefined ? { sewerSeams: true } : {}) };
}

// ---------------------------------------------------------------- what the program wrote

/**
 * The cellars as large as their building (T683, ADR-0368): the kernel's rule after any program of the underground (the seed's or the
 * Architect's). Every cellar a program dug under a building grows, bay by bay on the layer under the street, through the earth under that
 * same building, joined to it: the cellar of a building is under all its bays one reaches from its stair. Before, the seed's programs grew it
 * two bays from its stair at most, by chance: 33-56 % of the building's ground. The masks keep it to its building (two cellars of two
 * buildings never open into each other, `underWant`); the wave and the proof decide as before (rule 7: what does not hold is taken away).
 * In place, on the letters as `readUnder` holds them.
 */
function spreadCellars(L: string[], X: number, Y: number, owner: (x: number, y: number) => number, stairs: readonly UnderStair[]): void {
  const at = (x: number, y: number) => x + y * X + UPPER * X * Y;
  const buildings = new Set(stairs.flatMap((s) => (s.kind === 'cellar' && s.building !== undefined && s.building >= 0 ? [s.building] : [])));
  if (!buildings.size) return;
  const queue: Array<[number, number]> = [];
  for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) if (L[at(x, y)] === 'C' && buildings.has(owner(x, y))) queue.push([x, y]);
  for (let q = 0; q < queue.length; q++) {
    const [x, y] = queue[q];
    const b = owner(x, y);
    for (let d = 0; d < 4; d++) {
      const nx = x + DX[d], ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= X || ny >= Y || L[at(nx, ny)] !== 'E' || owner(nx, ny) !== b) continue;
      L[at(nx, ny)] = 'C';
      queue.push([nx, ny]);
    }
  }
}

/** A stair of the underground: its landing and flights (bays), the layers it stands in, where its foot's door looks, a cellar's core. */
export interface UnderStair {
  kind: 'cellar' | 'service' | 'metro';
  landing: [number, number];
  flights: [number, number];
  /** The layers it stands in (the metro's two), bottom first. */
  layers: number[];
  /** The side (0-3) its landing's door looks to: away from its flights, on its lowest layer. */
  door: number;
  /** The turn its foot takes (a cellar's: its core's, so the flights go on down). */
  t?: number;
  building?: number;
  /** A cellar's under the top of its stair (T614): the set's segment of a storey its core's ground segment becomes (`UnderCore.segment`). */
  segment?: [number, number];
}

/** The massing of the underground as the kernel reads it (T612). */
export interface UnderMassing {
  X: number;
  Y: number;
  Z: number;
  /** The letter of a bay (`UNDER_ROLES`); out of the grid, the earth. */
  letter: (x: number, y: number, z: number) => string;
  /** The building over a column (a cellar is its building's), -1 none. */
  owner: (x: number, y: number) => number;
  stairs: UnderStair[];
  manholes: Array<[number, number]>;
  /** Where a network leaves the grid (the seams with the next block, U3): the bay and the side, and whether the next block feeds it (T613). */
  exits: Array<{ at: [number, number, number]; side: number; net?: 'sewer' | 'metro'; fed?: true }>;
  /** Bays by letter. */
  counts: Record<string, number>;
  /** Bays dug (every letter but the earth). */
  dug: number;
  /** What the networks are: the cellars, the sewers, the metro. */
  nets: { cellars: number; sewer: boolean; metro: boolean };
  /** What the program left undug that the world offered (the sewers with no stair to them, the metro's line with no station, T613). */
  dropped: string[];
  /** The cores of the ground storey that could go down to a cellar (T614: the share the author's premises bound). */
  cores: number;
  /**
   * Whether every exit is reached from the stairs of the block alone (T635, by the exits' order), not from a seam the next block feeds: only
   * those feed the next block in turn (one block further, never a ring of blocks feeding one another with no stair among them). Once woven.
   */
  own?: boolean[];
}

const LANDING: Record<string, { flights: string; kind: UnderStair['kind'] }> = { q: { flights: 'Q', kind: 'cellar' }, s: { flights: 'Z', kind: 'service' }, p: { flights: 'X', kind: 'metro' }, k: { flights: 'K', kind: 'metro' } };
const compiled = new Map<string, ReturnType<typeof compileMjx>>();

/**
 * Runs the program of the underground of a massing on the grid the kernel prepared (T612) and reads it: the letters of the two layers, which
 * must be the underground's (`UNDER_ROLES`); the stairs (a landing with its flights beside it, the metro's foot under its segment, a cellar's
 * under a core); the manholes; the seams. Throws why not.
 */
export function readUnder(xml: string, prep: PreparedUnder, m: ComplexMassing, seed: number, deadline: number = UNDER_LIMITS.ms): UnderMassing {
  if (xml.length > UNDER_LIMITS.program) throw new Error('il programma del sottosuolo è troppo lungo');
  const grid: Grid3 = { ...prep.grid, cells: new Uint8Array(prep.grid.cells), alphabet: [...prep.grid.alphabet], log: [], epoch: 0 };
  const { X, Y } = grid;
  const key = `${X},${Y},${grid.Z}|${xml}`;
  let p = compiled.get(key);
  if (!p) {
    p = compileMjx(xml, { size: [X, Y, grid.Z], semantics: 'mj' });
    if (compiled.size > 16) compiled.delete(compiled.keys().next().value!);
    compiled.set(key, p);
  }
  const r = runOn(grid, p.program, hash32(seed, 4423), UNDER_LIMITS.steps, FORM_LIMITS, { deadline, semantics: 'mj' });
  if (!r.finished) throw new Error('la massa del sottosuolo non finisce');
  if (grid.X !== X || grid.Y !== Y || grid.Z !== UNDER_LAYERS + 1) throw new Error('la massa del sottosuolo cambia la griglia');
  const Z = UNDER_LAYERS;
  const L = new Array<string>(X * Y * Z);
  const idx = (x: number, y: number, z: number) => x + y * X + z * X * Y;
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < X && y < Y;
  // A seam the next block feeds that the program left undecided (T697: it did not grow from it) is the earth: what is dug around it holds,
  // and the seam left so is said among what the networks renounce; before, the whole underground fell. Only those: a seam fed exists only in
  // the world, never on the seeds of the proof (`proveUnder`), and every other letter left is the program's error, which goes back to it.
  const undecided = new Set<string>();
  const fedSeams = new Set<string>([UNDER_INPUT.sewerFed, UNDER_INPUT.metroFed]);
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const raw = grid.alphabet[grid.cells[idx(x, y, z)]];
        let ch = raw === '.' ? UNDER_INPUT.earth : raw;
        if (!(ch in UNDER_ROLES)) {
          if (!fedSeams.has(ch)) throw new Error(`la massa del sottosuolo lascia "${ch}" in ${x},${y},${z - Z}`);
          undecided.add(ch);
          ch = UNDER_INPUT.earth;
        }
        L[idx(x, y, z)] = ch;
      }
  const leftSeams = [...(undecided.has(UNDER_INPUT.sewerFed) ? ['sewer-seam'] : []), ...(undecided.has(UNDER_INPUT.metroFed) ? ['metro-seam'] : [])];
  const letter = (x: number, y: number, z: number) => (inside(x, y) && z >= 0 && z < Z ? L[idx(x, y, z)] : 'E');
  const owner = (x: number, y: number) => m.building(x, y);
  // The stairs: a landing and its flights beside it on one layer; the metro's segment (k K) over its foot (p X).
  const stairs: UnderStair[] = [];
  const taken = new Set<number>();
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const l = L[idx(x, y, z)];
        const s = LANDING[l];
        if (!s) continue;
        const d = [0, 1, 2, 3].filter((k) => inside(x + DX[k], y + DY[k]) && L[idx(x + DX[k], y + DY[k], z)] === s.flights && !taken.has(idx(x + DX[k], y + DY[k], z)));
        if (d.length !== 1) throw new Error(`il pianerottolo ${l} in ${x},${y},${z - Z} vuole le sue rampe ${s.flights} accanto, una volta`);
        const fl: [number, number] = [x + DX[d[0]], y + DY[d[0]]];
        taken.add(idx(...fl, z));
        if (l === 'k') {
          // The segment under a mouth stands over the foot of its stair.
          const foot = stairs.find((st) => st.kind === 'metro' && st.landing[0] === x && st.landing[1] === y && st.flights[0] === fl[0] && st.flights[1] === fl[1] && st.layers[0] === z - 1);
          if (!foot) throw new Error(`la scala della metropolitana in ${x},${y} non ha il piede sotto`);
          foot.layers.push(z);
          continue;
        }
        const door = dirOf(fl, [x, y]);
        const stair: UnderStair = { kind: s.kind, landing: [x, y], flights: fl, layers: [z], door };
        if (s.kind === 'cellar') {
          const core = prep.cores.find((c) => c.landing[0] === x && c.landing[1] === y && c.flights[0] === fl[0] && c.flights[1] === fl[1]);
          if (!core || z !== UPPER) throw new Error(`la scala della cantina in ${x},${y} non sta sotto un nucleo`);
          stair.t = core.t;
          stair.building = core.building;
          if (core.segment) stair.segment = core.segment;
        }
        stairs.push(stair);
      }
  for (const st of stairs) if (st.kind === 'metro' && st.layers.length !== 2) throw new Error(`la scala della metropolitana in ${st.landing.join(',')} non sale fino allo strato di sopra`);
  spreadCellars(L, X, Y, owner, stairs);
  for (let i = 0; i < L.length; i++) if ((L[i] === 'Q' || L[i] === 'Z' || L[i] === 'X' || L[i] === 'K') && !taken.has(i)) throw new Error(`le rampe ${L[i]} in ${i % X},${Math.floor(i / X) % Y} non hanno il loro pianerottolo`);
  // A manhole on a seam (T635) reads as the sewer it stands on: the seam is a junction of the lane and the way out, which no manhole's brick
  // has, and the wave would close the way to the next block.
  for (const e of prep.seams) if (e.net === 'sewer' && e.at[2] === UPPER && L[idx(e.at[0], e.at[1], UPPER)] === 'M') L[idx(e.at[0], e.at[1], UPPER)] = 'W';
  // The manholes, the seams: a network open out of the grid where it comes straight from inside.
  const manholes: Array<[number, number]> = [];
  for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) if (L[idx(x, y, UPPER)] === 'M') manholes.push([x, y]);
  const exits: UnderMassing['exits'] = [];
  const net = (l: string) => (l === 'W' || l === 'M' ? 'sewer' : l === 'G' || l === 'I' ? 'metro' : '');
  const seamOf = (x: number, y: number, z: number, d: number) => prep.seams.find((e) => e.at[0] === x && e.at[1] === y && e.at[2] === z && e.side === d);
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const n = net(L[idx(x, y, z)]);
        if (!n) continue;
        for (let d = 0; d < 4; d++) {
          if (inside(x + DX[d], y + DY[d])) continue;
          // Where the network comes straight from inside, or where the world's piece put its seam (the lane of a lot turns there, T613).
          const seam = seamOf(x, y, z, d);
          if (seam ? seam.net === n : !(n === 'sewer' && prep.sewerSeams) && net(letter(x - DX[d], y - DY[d], z)) === n) exits.push({ at: [x, y, z], side: d, net: n, ...(seam?.fed ? { fed: true as const } : {}) });
        }
      }
  const counts: Record<string, number> = {};
  for (const l of L) counts[l] = (counts[l] ?? 0) + 1;
  const dug = L.length - (counts.E ?? 0);
  const nets = { cellars: stairs.filter((s) => s.kind === 'cellar').length, sewer: (counts.W ?? 0) + (counts.M ?? 0) > 0, metro: (counts.G ?? 0) + (counts.I ?? 0) > 0 };
  const dropped = [...(prep.sewers && !nets.sewer ? ['sewer'] : []), ...(prep.metro && !nets.metro ? ['metro'] : []), ...leftSeams];
  return { X, Y, Z, letter, owner, stairs, manholes, exits, counts, dug, nets, dropped, cores: prep.cores.length };
}

// ---------------------------------------------------------------- the masks of the wave

type Want = 'open' | 'closed' | 'door' | 'any';

/** What a bay of the underground wants on its side d: open, closed, a door (the foot of a stair), or anything (the earth). */
export function underWant(um: UnderMassing): (x: number, y: number, z: number, d: number) => Want {
  const stairAt = (x: number, y: number, z: number) => um.stairs.find((s) => s.layers.includes(z) && ((s.landing[0] === x && s.landing[1] === y) || (s.flights[0] === x && s.flights[1] === y)));
  return (x, y, z, d) => {
    const l = um.letter(x, y, z);
    if (l === 'E') return 'any';
    const nx = x + DX[d], ny = y + DY[d];
    if (nx < 0 || ny < 0 || nx >= um.X || ny >= um.Y) return um.exits.some((e) => e.at[0] === x && e.at[1] === y && e.at[2] === z && e.side === d) ? 'open' : 'closed';
    const n = um.letter(nx, ny, z);
    const s = stairAt(x, y, z);
    if (s) {
      const partner = s.landing[0] === x && s.landing[1] === y ? s.flights : s.landing;
      if (partner[0] === nx && partner[1] === ny) return 'any';
      // The foot's door (the lowest layer of the stair); the segment that passes a layer has none.
      if (s.landing[0] === x && s.landing[1] === y && d === s.door && z === s.layers[0]) return 'door';
      return 'closed';
    }
    const t = stairAt(nx, ny, z);
    if (t) return t.landing[0] === nx && t.landing[1] === ny && (t.door + 2) % 4 === d && z === t.layers[0] ? (l === 'C' ? 'door' : 'open') : 'closed';
    if (l === 'C') return n === 'C' && um.owner(nx, ny) === um.owner(x, y) ? 'open' : 'closed';
    if (l === 'W' || l === 'M') return n === 'W' || n === 'M' ? 'open' : 'closed';
    if (l === 'G' || l === 'I') return n === 'G' || n === 'I' || (l === 'I' && n === 'P') ? 'open' : 'closed';
    if (l === 'P') return n === 'P' || n === 'I' ? 'open' : 'closed';
    return 'closed';
  };
}

/**
 * The patterns every bay of the underground may hold (T612, the study's `underMasks`): those whose roles have its letter, whose sides are
 * what the massing wants (open, closed, a door), the foot of a cellar's stair turned as its core, no brick of two bays out of the grid. As
 * `cellMasks` does for the surface; a bay nothing fits keeps what its letter allows (the wave says no, and the seed is the next one). Throws if
 * a letter of the massing has no brick in the set. `asks` (T837): the tag of the bricks the building over a bay wants under it; a brick only who
 * asks for has (`ASKED_TAGS`) stands under no other, and where none of them fits the bay is as any.
 */
export function underMasks(set: BrickSet, um: UnderMassing, asks?: (building: number) => string | undefined): Masks {
  const { X, Y, Z } = um;
  const P = set.patterns;
  const want = underWant(um);
  const at: Uint8Array[] = [];
  const index = new Int32Array(X * Y * Z);
  const distinct: Uint8Array[] = [];
  const keyOf = new Map<string, number>();
  const byRole = new Map<string, Uint8Array>();
  const asked = (p: Pattern) => p.brick.tags.some((t) => ASKED_TAGS.includes(t));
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
        const l = um.letter(x, y, z);
        let base = byRole.get(l);
        if (!base) {
          base = Uint8Array.from(P, (p) => (rolesOf(p).includes(l) && !asked(p) ? 1 : 0));
          if (!base.some((v) => v)) throw new Error(`nessun tassello del sottosuolo di ${set.spec.setting} sta su "${l}"`);
          byRole.set(l, base);
        }
        const wants = [0, 1, 2, 3].map((d) => want(x, y, z, d));
        const s = um.stairs.find((st) => st.t !== undefined && st.layers.includes(z) && ((st.landing[0] === x && st.landing[1] === y) || (st.flights[0] === x && st.flights[1] === y)));
        const tag = l === 'E' ? undefined : asks?.(um.owner(x, y));
        const own = tag ? Uint8Array.from(P, (p) => (rolesOf(p).includes(l) && (p.brick.tags as readonly string[]).includes(tag) && fits(p, x, y, z, wants, s?.t) ? 1 : 0)) : undefined;
        let mask = own?.some((v) => v) ? own : l === 'E' ? base : Uint8Array.from(P, (p, i) => (base![i] && fits(p, x, y, z, wants, s?.t) ? 1 : 0));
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

/**
 * The bays of the underground a body comes to: the top of every stair (under a core, under a mouth), and the seams the next block feeds (T613,
 * the rule by network: reached from a block that is).
 */
export const underTops = (um: UnderMassing): number[] => [
  ...um.stairs.map((s) => s.landing[0] + s.landing[1] * um.X + s.layers[s.layers.length - 1] * um.X * um.Y),
  ...um.exits.filter((e) => e.fed).map((e) => e.at[0] + e.at[1] * um.X + e.at[2] * um.X * um.Y),
];

/** The tops of the stairs only (T635): what the block reaches from its own ground storey, without the seams the next block feeds. */
export const stairTops = (um: UnderMassing): number[] => um.stairs.map((s) => s.landing[0] + s.landing[1] * um.X + s.layers[s.layers.length - 1] * um.X * um.Y);

/** Whether the woven bay of an exit is open on its side (T635): the wave may close what the massing said (a bay nothing fits keeps its letter's). */
export function exitOpen(f: Fabric, um: UnderMassing, e: UnderMassing['exits'][number]): boolean {
  return passage(f.set.patterns[f.at[e.at[0] + e.at[1] * um.X + e.at[2] * um.X * um.Y]].faces[e.side]);
}

/** Which exits of a woven underground its own stairs reach (T635, `UnderMassing.own`), by the graph of its faces. */
export function ownExits(f: Fabric, um: UnderMassing, reach: (w: Fabric, from: Iterable<number>) => Uint8Array): boolean[] {
  const seen = reach(f, stairTops(um));
  return um.exits.map((e) => !!seen[e.at[0] + e.at[1] * um.X + e.at[2] * um.X * um.Y]);
}

/** The walkable bays of a woven underground the graph of its faces does not reach from the tops of its stairs (T612): what nobody comes down to. */
export function underCut(f: Fabric, um: UnderMassing, reach: (w: Fabric, from: Iterable<number>) => Uint8Array): string[] {
  const seen = reach(f, underTops(um));
  const out: string[] = [];
  for (let i = 0; i < f.at.length; i++) {
    const p = f.set.patterns[f.at[i]];
    if (walkable(p) && !seen[i]) out.push(`${i % f.X},${Math.floor(i / f.X) % f.Y},${Math.floor(i / (f.X * f.Y)) - um.Z} ${p.brick.name}`);
  }
  return out;
}

// ---------------------------------------------------------------- the joints and the earth by column

/** A grid of voxels of a complex as the joints read and write it (`ComplexVoxels.grid`, its codes the complex's `Colours`). */
export interface JointGrid {
  X: number;
  Y: number;
  Z: number;
  cells: Uint8Array;
}

/** A complex's colours as the joints ask them (`Colours.code`). */
export type ColourCode = (key: string, name: string, color: string) => number;

/** The voxels a joint changed, to put back (the seed whose underground does not hold keeps the complex as it was woven). */
export interface JointUndo {
  at: number[];
  was: number[];
}

/**
 * The climb of a manhole (T612): the face of its ladder (the rungs of the brick, x and y in the voxels of the joined grid), the floor at its
 * foot (the walkway of the sewer) and at its top (the street over the cover), heights from the bottom of the joined grid, and where a body
 * steps off on the street beside the opening and on the walkway beside the ladder.
 */
export interface ManholeClimb {
  bay: [number, number];
  face: [number, number];
  foot: number;
  top: number;
  out: [number, number];
  down: [number, number];
}

/**
 * The opening of a mouth over the flights of a stair in its frame (t 0: the landing at y 0-31, the flights at 32-63; the study's join): 1 the
 * air (the slab over the flights, and what stood on the slab of the two bays, a tree, a bench), 2 the railing round the opening.
 */
function mouthMask(): (x: number, y: number, z: number) => 0 | 1 | 2 {
  return (x, y, z) => {
    if (x >= 2 && x <= 29 && y >= 18 && y <= 61) {
      // The railing over the wall between the flights stands from the cut slab; the rest of the opening is air.
      if ((x === 15 || x === 16) && z < 9) return 2;
      return 1;
    }
    if (z >= 2 && z < 9) {
      if ((x <= 1 || x >= 30) && y >= 18 && y <= 63) return 2;
      if (y === 62 || y === 63) return 2;
      if (y === 17 && x <= 16) return 2;
    }
    // What stood on the slab of the two bays, off their sides' band (the props keep off it): gone with the opening, never half a tree.
    return z >= 2 && x >= 2 && x <= 29 ? 1 : 0;
  };
}

/** Where a voxel of a bay's frame of `sx × sy` bays goes under the turn t (as `transform` moves it). */
function turned(x: number, y: number, SX: number, SY: number, t: number): [number, number] {
  let X = SX, Y = SY;
  if (t >= 4) x = SX - 1 - x;
  for (let r = 0; r < t % 4; r++) {
    [x, y] = [Y - 1 - y, x];
    [X, Y] = [Y, X];
  }
  return [x, y];
}

/**
 * The joints of an underground with the complex over it (T612; the study's `join`), on the complex's voxels as they were woven and dressed,
 * before the stretch (its ground storey at z 0-31): (1) the core that goes on down: on its two bays, where the ground segment differs from the
 * segment over it, that one's voxels in its building's colours (`ownColours`), so the flights go on under the ground storey; (2) the mouth of a
 * stair that comes up (the service stair, the metro's): over its flights the slab and what stood on it open, a railing round; (3) the manhole:
 * an iron cover in the street's slab over the rungs. In place; what it changed, to put back, and the climbs of the manholes.
 */
export function joinUnder(
  g: JointGrid,
  surface: Fabric,
  under: Fabric,
  um: UnderMassing,
  ownColours: (building: number) => Uint16Array,
  code: ColourCode,
): { undo: JointUndo; changed: { cores: number; mouths: number; covers: number }; manholes: ManholeClimb[] } {
  const undo: JointUndo = { at: [], was: [] };
  const changed = { cores: 0, mouths: 0, covers: 0 };
  const XY = g.X * g.Y;
  const write = (x: number, y: number, z: number, v: number): boolean => {
    if (x < 0 || y < 0 || z < 0 || x >= g.X || y >= g.Y || z >= g.Z) return false;
    const i = x + y * g.X + z * XY;
    if (g.cells[i] === v) return false;
    undo.at.push(i);
    undo.was.push(g.cells[i]);
    g.cells[i] = v;
    return true;
  };
  const SP = surface.set.patterns;
  const surfaceAt = (x: number, y: number, z: number) => SP[surface.at[x + y * surface.X + z * surface.X * surface.Y]];
  // 1. The cores that go on down.
  for (const s of um.stairs) {
    if (s.kind !== 'cellar' || s.building === undefined) continue;
    const table = ownColours(s.building);
    for (const [k, [bx, by]] of [s.landing, s.flights].entries()) {
      // The segment of the storey over it, or the set's (T614: a core under the top of its stair).
      const ground = surfaceAt(bx, by, 0).voxels, over = s.segment ? SP[s.segment[k]].voxels : surfaceAt(bx, by, 1).voxels;
      for (let z = 0; z < STOREY; z++)
        for (let y = 0; y < BAY; y++)
          for (let x = 0; x < BAY; x++) {
            const u = ground.get(x, y, z), v = over.get(x, y, z);
            if (u !== v && write(bx * BAY + x, by * BAY + y, z, v ? table[v] : 0)) changed.cores++;
          }
    }
  }
  // 2. The mouths, in the stair's frame of its top segment (its turn): the landing's bay first, then the flights'.
  const rail = code('under:Y', under.set.spec.letters.Y?.name ?? 'ringhiera', under.set.spec.letters.Y?.color ?? '4a4d52');
  const mask = mouthMask();
  const UP = under.set.patterns;
  for (const s of um.stairs) {
    if (s.kind === 'cellar') continue;
    const top = s.layers[s.layers.length - 1];
    const t = UP[under.at[s.landing[0] + s.landing[1] * um.X + top * um.X * um.Y]].t;
    // The stair's box of 1 × 2 bays in the grid: its corner is the smaller of the two bays.
    const ox = Math.min(s.landing[0], s.flights[0]) * BAY, oy = Math.min(s.landing[1], s.flights[1]) * BAY;
    const [TX, TY] = t % 2 ? [2 * BAY, BAY] : [BAY, 2 * BAY];
    for (let y = 0; y < 2 * BAY; y++)
      for (let x = 0; x < BAY; x++) {
        const [gx, gy] = turned(x, y, BAY, 2 * BAY, t);
        if (gx < 0 || gy < 0 || gx >= TX || gy >= TY) continue;
        for (let z = 0; z < STOREY; z++) {
          const v = mask(x, y, z);
          if (!v) continue;
          const i = ox + gx + (oy + gy) * g.X + z * XY;
          // The railing on the sides' band stands where nothing is (a fence, a neighbour's plinth stay); inside it takes the place of what stood there.
          if (v === 1 ? write(ox + gx, oy + gy, z, 0) : (z < 2 || !g.cells[i] || (x >= 2 && x <= 29)) && write(ox + gx, oy + gy, z, rail)) changed.mouths++;
        }
      }
  }
  // 3. The manholes: an iron cover in the street's slab over the rungs, from them a hand inward; the climb of each.
  const iron = code('under:J', under.set.spec.letters.J?.name ?? 'ferro', under.set.spec.letters.J?.color ?? '3e4247');
  const J = under.set.alphabet.indexOf('J');
  const manholes: ManholeClimb[] = [];
  for (const [bx, by] of um.manholes) {
    const p = UP[under.at[bx + by * um.X + UPPER * um.X * um.Y]];
    let x0 = BAY, y0 = BAY, x1 = -1, y1 = -1;
    for (let z = 0; z < STOREY; z++)
      for (let y = 0; y < BAY; y++)
        for (let x = 0; x < BAY; x++) if (p.voxels.get(x, y, z) === J) (x0 = Math.min(x0, x)), (y0 = Math.min(y0, y)), (x1 = Math.max(x1, x)), (y1 = Math.max(y1, y));
    if (x1 < 0) continue;
    // The rungs stand along a wall: the side of the bay they are by is where the cover starts, toward the middle along the shorter side.
    const alongX = x1 - x0 >= y1 - y0;
    const wall = alongX ? (y0 < BAY / 2 ? -1 : 1) : x0 < BAY / 2 ? -1 : 1;
    const cx0 = alongX ? x0 : wall < 0 ? x0 : x0 - 7, cx1 = alongX ? x1 : wall < 0 ? x1 + 7 : x1;
    const cy0 = alongX ? (wall < 0 ? y0 : y0 - 7) : y0, cy1 = alongX ? (wall < 0 ? y1 + 7 : y1) : y1;
    for (let z = 0; z < 2; z++) for (let y = cy0; y <= cy1; y++) for (let x = cx0; x <= cx1; x++) if (write(bx * BAY + x, by * BAY + y, z, iron)) changed.covers++;
    // The climb: the face a body's half and a voxel off the rungs, inward; the walkway under it; the street a body's step beyond the cover.
    const fx = alongX ? (x0 + x1) / 2 + 0.5 : x0 - wall * 5 + 0.5, fy = alongX ? y0 - wall * 5 + 0.5 : (y0 + y1) / 2 + 0.5;
    let foot = 0;
    const vx = Math.floor(fx), vy = Math.floor(fy);
    while (foot < STOREY && p.voxels.get(vx, vy, foot)) foot++;
    const ox = alongX ? fx : wall < 0 ? cx1 + 6 : cx0 - 5, oy = alongX ? (wall < 0 ? cy1 + 6 : cy0 - 5) : fy;
    const dx = alongX ? fx : fx - wall * 2, dy = alongX ? fy - wall * 2 : fy;
    manholes.push({ bay: [bx, by], face: [bx * BAY + fx, by * BAY + fy], foot: UPPER * STOREY + foot, top: UNDER_BASE + 2, out: [bx * BAY + ox, by * BAY + oy], down: [bx * BAY + dx, by * BAY + dy] });
  }
  return { undo, changed, manholes };
}

/** Puts back what the joints changed (the seed's underground did not hold: the complex is as it was woven). */
export function undoJoints(g: JointGrid, undo: JointUndo): void {
  for (let k = undo.at.length - 1; k >= 0; k--) g.cells[undo.at[k]] = undo.was[k];
}

/**
 * The voxels of a complex with its underground (T612): the underground's two layers under the complex's voxels (stretched to its storeys), the
 * underground written only in the columns of bays where something is dug, the earth of those columns too (under a cellar, over the metro); the
 * others are the place's own earth, its strata, as the terrain draws them (`Form.hole` is the dug columns). Its codes the complex's.
 */
/**
 * The codes of the underground's set its dug columns hold (T697), in the order `stackUnder` meets them: the letters the complex takes for
 * it, and no other.
 */
export function underCodes(under: Fabric, um: UnderMassing): number[] {
  const seen = new Uint8Array(under.set.alphabet.length);
  const out: number[] = [];
  for (let by = 0; by < um.Y; by++)
    for (let bx = 0; bx < um.X; bx++) {
      let dug = false;
      for (let z = 0; z < um.Z; z++) dug ||= um.letter(bx, by, z) !== 'E';
      if (!dug) continue;
      for (let bz = 0; bz < um.Z; bz++)
        for (const c of under.set.patterns[under.at[bx + by * um.X + bz * um.X * um.Y]].voxels.cells)
          if (c && !seen[c]) {
            seen[c] = 1;
            out.push(c);
          }
    }
  return out;
}

export function stackUnder<T extends { X: number; Y: number; Z: number; cells: Uint8Array }>(surface: T, under: Fabric, um: UnderMassing, code: ColourCode): T {
  const X = surface.X, Y = surface.Y, XY = X * Y;
  if (X !== um.X * BAY || Y !== um.Y * BAY) throw new Error(`il complesso è ${X}×${Y}, il sottosuolo ${um.X * BAY}×${um.Y * BAY}`);
  const Z = UNDER_BASE + surface.Z;
  const cells = new Uint8Array(XY * Z);
  const letters = under.set.spec.letters;
  // Only the letters the dug columns hold take a colour (T697): `underCodes`, the ones the complex reserved before its passes.
  const table = new Array<number>(under.set.alphabet.length).fill(0);
  for (const i of underCodes(under, um)) table[i] = code(`under:${under.set.alphabet[i]}`, letters[under.set.alphabet[i]]?.name ?? under.set.alphabet[i], letters[under.set.alphabet[i]]?.color ?? '888888');
  for (let by = 0; by < um.Y; by++)
    for (let bx = 0; bx < um.X; bx++) {
      let dug = false;
      for (let z = 0; z < um.Z; z++) dug ||= um.letter(bx, by, z) !== 'E';
      if (!dug) continue;
      for (let bz = 0; bz < um.Z; bz++) {
        const v = under.set.patterns[under.at[bx + by * um.X + bz * um.X * um.Y]].voxels.cells;
        for (let z = 0; z < STOREY; z++)
          for (let y = 0; y < BAY; y++) {
            const row = bx * BAY + (by * BAY + y) * X + (bz * STOREY + z) * XY;
            const src = y * BAY + z * BAY * BAY;
            for (let x = 0; x < BAY; x++) {
              const c = v[src + x];
              if (c) cells[row + x] = table[c];
            }
          }
      }
    }
  cells.set(surface.cells, UNDER_BASE * XY);
  return { ...surface, Z, cells };
}

/** What a complex says of its underground (`ComplexInfo.under`): its base, what is dug, its stairs and manholes, what the program left out. */
export interface UnderInfo {
  /** Voxels under the ground (the form is laid that much lower, its hole the dug columns). */
  base: number;
  layers: number;
  /** Bays by what they are. */
  bays: Record<string, number>;
  /** The stairs: the bay of the landing (`at`) and of the flights (T710: over a mouth's, the joints opened the ground). */
  stairs: Array<{ kind: UnderStair['kind']; at: [number, number]; flights?: [number, number] }>;
  manholes: ManholeClimb[];
  /** The seams where a network reaches the edge of the block (T613: where the world's piece said; the stitches to the next block, U3b). */
  seams: number;
  /**
   * The seams one by one (T613): the network, the bay and the side (in the complex's frame), whether the next block feeds it, whether the
   * block's own stairs reach it (T635: only those feed the next block).
   */
  edges?: Array<{ net: 'sewer' | 'metro'; at: [number, number, number]; side: number; fed?: true; own?: true }>;
  /**
   * The floors where the next block's networks come in (T613, the rule by network): voxels of the grid joined (x, y, the height), from which
   * the world's cellar rule and the walk start as from the street. Only where the world fed a seam.
   */
  fed?: Array<[number, number, number]>;
  nets: UnderMassing['nets'];
  dropped?: string[];
}

/**
 * The floors of the seams the next block feeds (T613): along the edge of every fed seam's bay, the top of the solid from the bottom of its layer
 * where a body has room over it, in the voxels of the grid joined (`stackUnder`: the underground's layers at the bottom).
 */
/** Voxels in from the edge of a bay where the floor of a fed seam is taken: past a body's half (0.4 tiles at 16) and two more. */
const FED_IN = 9;

export function fedFloors(under: Fabric, um: UnderMassing): Array<[number, number, number]> {
  const out: Array<[number, number, number]> = [];
  for (const e of um.exits) {
    if (!e.fed) continue;
    const [bx, by, bz] = e.at;
    const v = under.set.patterns[under.at[bx + by * um.X + bz * um.X * um.Y]].voxels;
    for (let t = 0; t < BAY; t++) {
      // A body's width in from the edge (the walk takes what is past the grid for the ground of the place), along the side.
      const cx = e.side === 0 ? BAY - 1 - FED_IN : e.side === 2 ? FED_IN : t, cy = e.side === 1 ? BAY - 1 - FED_IN : e.side === 3 ? FED_IN : t;
      let k = 0;
      while (k < STOREY && v.get(cx, cy, k)) k++;
      // A floor with a body's room over it (more than half the storey of air): not a wall, not the earth.
      let air = 0;
      for (let z = k; z < STOREY && !v.get(cx, cy, z); z++) air++;
      if (k > 0 && air >= STOREY / 2) out.push([bx * BAY + cx, by * BAY + cy, bz * STOREY + k]);
    }
  }
  return out;
}

/** The underground's part of a complex's info (T612): with the seams one by one and the floors of those the next block feeds (T613). */
export function underInfo(um: UnderMassing, manholes: ManholeClimb[], fed: Array<[number, number, number]> = []): UnderInfo {
  const bays: Record<string, number> = {};
  for (const [l, n] of Object.entries(um.counts)) bays[l] = n;
  const edges = um.exits.flatMap((e, i) => (e.net ? [{ net: e.net, at: e.at, side: e.side, ...(e.fed ? { fed: true as const } : {}), ...(um.own?.[i] ? { own: true as const } : {}) }] : []));
  return {
    base: UNDER_BASE,
    layers: UNDER_LAYERS,
    bays,
    stairs: um.stairs.map((s) => ({ kind: s.kind, at: s.landing, flights: s.flights })),
    manholes,
    seams: um.exits.length,
    ...(edges.length ? { edges } : {}),
    ...(fed.length ? { fed } : {}),
    nets: um.nets,
    ...(um.dropped.length ? { dropped: um.dropped } : {}),
  };
}
