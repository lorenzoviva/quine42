// The joints of the underground with the complex above it (T598): the woven underground under the complex's voxels, bay under bay, and the
// three places where the two meet, the only voxels of the complex this touches:
// - the stair core of a building with a cellar goes on down: its ground segment becomes the segment of a storey (the surface set's own
//   `nucleo-piano`, turned as the core), so its flights go on under the ground floor to the foot in the cellar;
// - the mouth of a stair that comes up to the lane (the metro's, the sewers' service stair): the slab of the lane open over the flights, a
//   railing round the opening, the landing and the arrival kept;
// - the manhole: an iron cover in the slab of the street over the ladder (closed: it is climbed, and opened, not walked; study § 3).

import { BAY, STOREY, transform, BrickVoxels, fabricVoxels, moveCell, type BrickSet, type Fabric } from '../../../src/kernel/bricks';
import type { ComplexResult } from '../../../src/kernel/complex';
import type { Grid3, PaletteEntry } from '../../../src/mj/engine';
import { UNDER_LETTERS } from './tasselli';
import type { UnderMassing } from './massa';

export interface Joined {
  grid: Grid3;
  palette: Record<string, PaletteEntry>;
  /** Voxels under the ground (the underground's layers). */
  base: number;
  /** The symbol of every letter of the underground in the joined grid. */
  symbol: Record<string, string>;
  /** Voxels of the complex the joints changed, by joint. */
  changed: { cores: number; mouths: number; covers: number };
  /** The rise a body climbs from a manhole's walkway to the street (voxels). */
  climbs: number[];
}

const POOL = [...'ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖØÙÚÛÜÝÞßàáâãäåæçèéêëìíîï'];

/** The joined grid: the underground's voxels under the complex's, and the joints. */
export function join(r: ComplexResult, um: UnderMassing, fabric: Fabric, surfaceSet: BrickSet): Joined {
  const S = r.grid;
  if (S.X !== um.X * BAY || S.Y !== um.Y * BAY) throw new Error(`il complesso è ${S.X}×${S.Y}, il sottosuolo ${um.X * BAY}×${um.Y * BAY}`);
  const under = fabricVoxels(fabric);
  const base = um.Z * STOREY;
  const alphabet = [...S.alphabet];
  const palette: Record<string, PaletteEntry> = { ...r.palette };
  const symbol: Record<string, string> = {};
  const codeOf = new Map<number, number>();
  const pool = POOL.filter((ch) => !alphabet.includes(ch));
  fabric.set.alphabet.forEach((ch, i) => {
    if (i === 0) return;
    const sym = alphabet.includes(ch) ? pool.shift()! : ch;
    symbol[ch] = sym;
    codeOf.set(i, alphabet.length);
    alphabet.push(sym);
    palette[sym] = { name: UNDER_LETTERS[ch]?.name ?? ch, color: `#${UNDER_LETTERS[ch]?.color ?? '888888'}` };
  });
  if (alphabet.length > 255) throw new Error(`troppi colori: ${alphabet.length}`);
  const X = S.X, Y = S.Y, Z = base + S.Z, XY = X * Y;
  const cells = new Uint8Array(XY * Z);
  for (let i = 0; i < under.cells.length; i++) if (under.cells[i]) cells[i] = codeOf.get(under.cells[i])!;
  cells.set(S.cells, base * XY);
  const at = (x: number, y: number, z: number) => x + y * X + z * XY;
  const changed = { cores: 0, mouths: 0, covers: 0 };

  // 1. The cores that go on down: what differs between the ground segment and a storey's, written as a storey's, in the core's colours.
  const terra = surfaceSet.bricks.find((b) => b.name === 'nucleo-terra')!.voxels;
  const piano = surfaceSet.bricks.find((b) => b.name === 'nucleo-piano')!.voxels;
  for (const s of um.stairs) {
    if (s.kind !== 'cellar' || s.t === undefined) continue;
    const a = transform(terra, s.t), b = transform(piano, s.t);
    const [lx, ly] = moveCell(0, 0, 1, 2, s.t);
    const ox = (s.landing[0] - lx) * BAY, oy = (s.landing[1] - ly) * BAY;
    // The colour the complex gave each letter of the core: where the ground segment has it, the complex's voxel there.
    const colour = new Map<number, number>();
    for (let z = 0; z < a.Z; z++)
      for (let y = 0; y < a.Y; y++)
        for (let x = 0; x < a.X; x++) {
          const ch = a.get(x, y, z), c = cells[at(ox + x, oy + y, base + z)];
          if (ch && c && !colour.has(ch)) colour.set(ch, c);
        }
    for (let z = 0; z < a.Z; z++)
      for (let y = 0; y < a.Y; y++)
        for (let x = 0; x < a.X; x++) {
          const u = a.get(x, y, z), v = b.get(x, y, z);
          if (u === v) continue;
          cells[at(ox + x, oy + y, base + z)] = v ? (colour.get(v) ?? colour.get(u) ?? 1) : 0;
          changed.cores++;
        }
  }

  // 2. The mouths: over the flights of a stair that comes up to the lane, the slab open (x 2..29, y 18..61 in the stair's frame), a railing.
  const rail = alphabet.indexOf(symbol.Y);
  const mouth = new BrickVoxels(BAY, 2 * BAY, STOREY);
  const m = (x: number, y: number, z: number, v: number) => (mouth.cells[x + y * BAY + z * BAY * 2 * BAY] = v);
  for (let z = 0; z < STOREY; z++) for (let y = 18; y <= 61; y++) for (let x = 2; x <= 29; x++) m(x, y, z, 1);
  // The railing over the wall between the flights stands from the cut slab; the others on the slab that stays.
  for (let z = 0; z < 9; z++) for (let y = 18; y <= 61; y++) for (const x of [15, 16]) m(x, y, z, 2);
  for (let z = 2; z < 9; z++) {
    for (let y = 18; y <= 63; y++) for (const x of [0, 1, 30, 31]) m(x, y, z, 2);
    for (let x = 0; x < BAY; x++) for (const y of [62, 63]) m(x, y, z, 2);
    for (let x = 0; x <= 16; x++) m(x, 17, z, 2);
  }
  for (const s of um.stairs) {
    if (s.kind === 'cellar') continue;
    const top = Math.max(...s.layers);
    const p = fabric.set.patterns[fabric.at[s.landing[0] + s.landing[1] * um.X + top * um.X * um.Y]];
    const t = p.t;
    const k = transform(mouth, t);
    const [lx, ly] = moveCell(0, 0, 1, 2, t);
    const ox = (s.landing[0] - lx) * BAY, oy = (s.landing[1] - ly) * BAY;
    for (let z = 0; z < k.Z; z++)
      for (let y = 0; y < k.Y; y++)
        for (let x = 0; x < k.X; x++) {
          const v = k.get(x, y, z);
          if (!v) continue;
          const i = at(ox + x, oy + y, base + z);
          const was = cells[i];
          if (v === 1) cells[i] = 0;
          else if (z < 2 || !cells[i]) cells[i] = rail;
          if (cells[i] !== was) changed.mouths++;
        }
  }

  // 3. The manholes: an iron cover in the street's slab over the ladder, from its rungs a hand inward.
  const iron = alphabet.indexOf(symbol.J);
  const climbs: number[] = [];
  for (const [bx, by] of um.manholes) {
    const p = fabric.set.patterns[fabric.at[bx + by * um.X + (um.Z - 1) * um.X * um.Y]];
    const J = fabric.set.alphabet.indexOf('J');
    let x0 = BAY, y0 = BAY, x1 = -1, y1 = -1, top = 0;
    for (let z = 0; z < STOREY; z++)
      for (let y = 0; y < BAY; y++)
        for (let x = 0; x < BAY; x++)
          if (p.voxels.get(x, y, z) === J) (x0 = Math.min(x0, x)), (y0 = Math.min(y0, y)), (x1 = Math.max(x1, x)), (y1 = Math.max(y1, y)), (top = Math.max(top, z));
    if (x1 < 0) continue;
    // Toward the middle of the bay, along the shorter side of the rungs' box.
    if (x1 - x0 < y1 - y0) x0 < BAY / 2 ? (x1 += 7) : (x0 -= 7);
    else y0 < BAY / 2 ? (y1 += 7) : (y0 -= 7);
    for (let z = base; z < base + 2; z++)
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const i = at(bx * BAY + x, by * BAY + y, z);
          if (cells[i] !== iron) (cells[i] = iron), changed.covers++;
        }
    // The walkway of the sewer is at 5 over its layer's floor; the street's floor at base + 2.
    climbs.push(base + 2 - ((um.Z - 1) * STOREY + 5));
  }
  return { grid: { X, Y, Z, cells, alphabet, log: [], epoch: 0 }, palette, base, symbol, changed, climbs };
}
