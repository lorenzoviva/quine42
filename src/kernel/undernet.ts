// The networks under the ground of the world (T613, U3 of docs/design/sottosuolo-a-blocchi.md § 7; the author's D2 A to T598; ADR-0316): the
// lines of the metro and the backbones of the sewers are the kernel's, drawn on the scale of the world as the wide streets are (ADR-0271),
// and every complex with an underground receives its piece of them. Pure geometry from the world's seed and the block, the same for the world,
// a thin client and the tests:
//
//   - a **line** runs along a row of places (axis 0, along x: the places of one `cy`) or a column (axis 1, along y: one `cx`), one every
//     `UNDER_NET[net]` places, the first from the seed (`lineAt`); the backbones of the sewers are closer than the lines of the metro;
//   - the **piece** of a complex (`underPiece`): the sides of its block a backbone crosses (a line through one of its rows leaves it east and
//     west, through one of its columns north and south), the axis of the metro's line through it (a block only, D4 A to T598: the lot of one
//     place has no metro), turned into the complex's own frame by the yaw of its form; where two lines of the metro cross in one block the
//     piece takes one and says the other renounces;
//   - the **seams** where a network leaves the complex are where its piece says: the middle of a side for the sewers, the two ends of its row
//     for the metro (src/kernel/complexunder.ts, `preparedUnder`);
//   - the **row of a line of the metro** (T635, U3b): fixed for the line (`lineBay`), the bay beside the lane on the side of its place, the
//     same tile for every block it crosses on the same rows, so the galleries of two blocks side by side along it meet;
//   - the **underpasses** (T635, U3b; `underpassesBetween`): where two complexes of the same shape side by side both have a network's seam on
//     the sides that face, the voxels under the ring between their lots join them, a bay wide, as long as the ring;
//   - the **rule by network** (the study's § 5, point 9): a space under the ground is reached from the ground storey of its own block or, by a
//     seam, from the next block's that is: the piece's `fed` seams are the ones the next block reaches, the program of the underground grows
//     its networks from them as from its own stairs, and the proof and the world's cellar rule start from them as from the street. The world
//     gives `fed` only where an underpass joins the two blocks and the next block reaches its seam from its own stairs (the kernel, T635);
//     a network that reaches neither is not dug and is said (`renounced`, the shortfalls, ADR-0130).
//
// The piece is part of the model a complex wears (`complexModelId`, `~u<code>`), so two places with another piece weave two forms.

import { hash32 } from './rng';
import { DX, DY } from '../mj/wfc';
import { blockLot, lotSideOf, sideOf, type BlockMark, type TileRect } from './block';

/** The task a shortfall of the world's networks is noted under (ADR-0130): the underground of a complex, whose programs the Architect will write (U4). */
export const UNDER_NET_TASK = 'complex.under';

/** The networks under the ground the world draws. */
export const UNDER_NETS = ['sewer', 'metro'] as const;
export type UnderNet = (typeof UNDER_NETS)[number];

/** Places between two lines of a network (T613): the backbones of the sewers every other row and column, the lines of the metro every fourth. */
export const UNDER_NET: Readonly<Record<UnderNet, number>> = { sewer: 2, metro: 4 };

/** A seam of a piece the next block feeds (U3b): its side, and for the metro the bay along that side where the next block's line arrives. */
export interface FedSeam {
  side: number;
  /** The bay along the side (the metro's row or column); the sewers' seam is always the middle. */
  at?: number;
}

/**
 * The piece of the world's networks a complex receives (T613), in its own frame (sides as `DX`/`DY`: 0 +x, 1 +y, 2 −x, 3 −y).
 */
export interface UnderPiece {
  /** The sides a backbone of the sewers crosses: its seams, in the middle of each. None: the sewers do not reach the block. */
  sewer: number[];
  /** The axis of the metro's line through the block (0 along x, 1 along y), if one passes. */
  metro?: 0 | 1;
  /**
   * The bay across its axis where the line runs (T635, U3b), in the complex's frame: fixed for the line (`lineBay`), so the blocks along it
   * meet. Absent (a piece without the world's size, a test): the program chooses.
   */
  row?: number;
  /** The seams the next block reaches under the ground (the rule by network): the program grows from them, the proof starts from them. */
  fed?: { sewer?: number[]; metro?: FedSeam[] };
  /** What the world offered the block that it cannot take (a second line of the metro crossing it): said as a shortfall. */
  renounced?: string[];
}

const SALT: Readonly<Record<UnderNet, number>> = { sewer: 6131, metro: 6137 };

/** The first line of a network on an axis, from the world's seed. */
const offsetOf = (seed: number, net: UnderNet, axis: 0 | 1): number => hash32(seed | 0, axis, SALT[net]) % UNDER_NET[net];

/** Whether the row (axis 0, the places of one `cy`) or the column (axis 1, one `cx`) `k` carries a line of the network (T613). */
export function lineAt(seed: number, net: UnderNet, axis: 0 | 1, k: number): boolean {
  if (!Number.isSafeInteger(k)) return false;
  const s = UNDER_NET[net];
  return (((k - offsetOf(seed, net, axis)) % s) + s) % s === 0;
}

/** The lines of a network through the places of a block: the rows (axis 0) and the columns (axis 1) it has, each that carries one. */
function linesThrough(seed: number, net: UnderNet, b: BlockMark): { rows: number[]; cols: number[] } {
  const n = b.side ?? 2;
  const rows: number[] = [], cols: number[] = [];
  for (let i = 0; i < n; i++) {
    if (lineAt(seed, net, 0, b.y + i)) rows.push(b.y + i);
    if (lineAt(seed, net, 1, b.x + i)) cols.push(b.x + i);
  }
  return { rows, cols };
}

/** Tiles a side of a bay of a complex (32 voxels at 16 a tile). */
export const BAY_TILES = 2;

/**
 * The bay across its axis where the line of the metro of the row (axis 0) or column (axis 1) `k` runs under a block (T635, U3b), in the world's
 * frame from the lot's first: the bay beside the lane round the lot on the side of the line's own place (the top one where the line crosses the
 * block's first row of places, the bottom one where it crosses its last), where the station finds the mouths of its stair on the lane. Fixed
 * for the line: every block it crosses on the same rows of places has it on the same tile, so two blocks side by side along it meet.
 * Undefined if the line does not cross the block.
 */
export function lineBay(mark: BlockMark, axis: 0 | 1, k: number, S: number): number | undefined {
  const side = sideOf(mark), first = axis === 0 ? mark.y : mark.x;
  const i = k - first;
  if (!Number.isSafeInteger(k) || i < 0 || i >= side || !(S > 0)) return undefined;
  const n = Math.floor(lotSideOf(mark, S) / BAY_TILES);
  if (n < 3) return undefined;
  return 2 * i < side - 1 ? 1 : 2 * i > side - 1 ? n - 2 : Math.floor(n / 2);
}

/** A bay across the axis of a line (`along`: 0 the line along x, the bays are rows) of a lot of `n` bays, in the frame of a form turned by `yaw`. */
export function localBay(along: 0 | 1, bay: number, n: number, yaw: number): number {
  const a = Number.isFinite(yaw) ? yaw : 0, c = Math.cos(a), s = Math.sin(a);
  const off = bay + 0.5 - n / 2;
  const vx = along === 0 ? 0 : off, vy = along === 0 ? off : 0;
  // As `localSide` turns a world offset into the form's frame.
  const x = vx * c - vy * s, y = vx * s + vy * c;
  return Math.round((Math.abs(x) > Math.abs(y) ? x : y) + n / 2 - 0.5);
}

/** A side of the world (0 east, 1 south, 2 west, 3 north) in the frame of a form turned by `yaw` (`toLocal`). */
export function localSide(side: number, yaw: number): number {
  const a = Number.isFinite(yaw) ? yaw : 0, c = Math.cos(a), s = Math.sin(a);
  // As `toLocal` of forms.ts turns a world offset into the form's frame.
  const x = DX[side] * c - DY[side] * s, y = DX[side] * s + DY[side] * c;
  const rx = Math.round(x), ry = Math.round(y);
  const d = [0, 1, 2, 3].find((k) => DX[k] === rx && DY[k] === ry);
  return d ?? side;
}

/** The seams the next blocks feed (T635), in the world's sides: the sewers' by side, the metro's by side (its bay is the line's row). */
export interface WorldFed {
  sewer?: number[];
  metro?: number[];
}

/**
 * The piece of the world's networks a complex receives (T613): of its block (`mark`; a lot of one place is a block of 1 × 1), its ground (the
 * metro only under a block), turned by the yaw of its form. In the world's sides first, then in the form's frame. With the size of a place
 * (`S`, T635) the row of the metro's line, fixed for the line; with `fed` the seams the next blocks feed (the kernel's, from the underpasses),
 * only those the piece has.
 */
export function underPiece(seed: number, mark: BlockMark, ground: 'lot' | 'block', yaw: number, S?: number, fed?: WorldFed): UnderPiece {
  const sewer = linesThrough(seed, 'sewer', mark);
  const world: number[] = [];
  if (sewer.rows.length) world.push(0, 2);
  if (sewer.cols.length) world.push(1, 3);
  const piece: UnderPiece = { sewer: world.map((s) => localSide(s, yaw)).sort((a, b) => a - b) };
  let worldAxis: 0 | 1 | undefined;
  if (ground === 'block') {
    const metro = linesThrough(seed, 'metro', mark);
    const along = metro.rows.length > 0, across = metro.cols.length > 0;
    // Two lines crossing in one block: one, by the block's hash; the other renounces (an interchange is not of this program).
    const axis: 0 | 1 | undefined = along && across ? (hash32(seed | 0, mark.x, mark.y, 6141) % 2 === 0 ? 0 : 1) : along ? 0 : across ? 1 : undefined;
    if (axis !== undefined) {
      // The world's axis in the form's frame: a turn of a quarter swaps them.
      const side = localSide(axis === 0 ? 0 : 1, yaw);
      piece.metro = side % 2 === 0 ? 0 : 1;
      worldAxis = axis;
      const k = axis === 0 ? metro.rows[0] : metro.cols[0];
      const bay = S && k !== undefined ? lineBay(mark, axis, k, S) : undefined;
      if (bay !== undefined) piece.row = localBay(axis, bay, Math.floor(lotSideOf(mark, S!) / BAY_TILES), yaw);
    }
    if (along && across) piece.renounced = ['metro-crossing'];
  }
  // The seams the next blocks feed (T635): of the sides the piece has, the metro's only at the ends of its line.
  const fs = [...new Set((fed?.sewer ?? []).filter((d) => world.includes(d)))].map((d) => localSide(d, yaw)).sort((a, b) => a - b);
  const fm = [...new Set((fed?.metro ?? []).filter((d) => worldAxis !== undefined && d >= 0 && d < 4 && d % 2 === worldAxis))].map((d) => ({ side: localSide(d, yaw) })).sort((a, b) => a.side - b.side);
  if (fs.length || fm.length) piece.fed = { ...(fs.length ? { sewer: fs } : {}), ...(fm.length ? { metro: fm } : {}) };
  return piece;
}

/**
 * The piece a complex receives where the sewers of the world run along the borders (T735, C13; ADR-0404; netunder.ts): its seams on the
 * sides of its lot beside which a gallery runs under the street (`sides`: a mask of the world's sides, bit 0 east, 1 south, 2 west, 3
 * north), every one of them fed (the line has its manholes and the stairs of its stations: it is always reached, whatever is loaded),
 * turned into the frame of its form. No metro: the stations are the world's, under the nodes.
 */
export function borderPiece(sides: number, yaw: number): UnderPiece {
  const local = [0, 1, 2, 3].filter((d) => sides & (1 << d)).map((d) => localSide(d, yaw)).sort((a, b) => a - b);
  return { sewer: local, ...(local.length ? { fed: { sewer: [...local] } } : {}) };
}

/**
 * An underpass (T635, U3b): the voxels under the ring between the lots of two complexes side by side that join a network's seams, a bay wide
 * and as long as the ring. From the first complex (`a`) toward the second, east (side 0) or south (side 1), in world tiles.
 */
export interface Underpass {
  net: UnderNet;
  side: 0 | 1;
  /** The tiles under the ring it takes, inclusive. */
  rect: TileRect;
  /** Bays along it (the ring's width). */
  bays: number;
}

/** A complex as the underpasses see it: its block (a lot of one place is a block of 1 × 1) and its ground. */
export interface UnderpassEnd {
  mark: BlockMark;
  ground: 'lot' | 'block';
}

/**
 * The underpasses between two complexes (T635, U3b), `b` east or south of `a` and of the same shape (the same places a side, the same lot):
 * the sewers' where a backbone crosses the sides that face (the middle bay of both), the metro's where the same line runs along both blocks (its
 * row fixed for the line). Pure, in the world's frame: whatever way the forms look, their seams are there (the middle of a side of an odd
 * number of bays is the middle turned; the line's row is the world's). None for any other pair. Only the networks `nets` says (the set's).
 */
export function underpassesBetween(seed: number, a: UnderpassEnd, b: UnderpassEnd, S: number, nets: { sewer: boolean; metro: boolean } = { sewer: true, metro: true }): Underpass[] {
  const n = sideOf(a.mark);
  if (a.ground !== b.ground || sideOf(b.mark) !== n || lotSideOf(a.mark, S) !== lotSideOf(b.mark, S)) return [];
  const side: 0 | 1 | undefined = b.mark.x === a.mark.x + n && b.mark.y === a.mark.y ? 0 : b.mark.y === a.mark.y + n && b.mark.x === a.mark.x ? 1 : undefined;
  if (side === undefined) return [];
  const la = blockLot(a.mark, S), lb = blockLot(b.mark, S);
  const gap = side === 0 ? lb.x0 - la.x1 - 1 : lb.y0 - la.y1 - 1;
  if (gap < BAY_TILES || gap % BAY_TILES) return [];
  const bays = gap / BAY_TILES;
  const pa = underPiece(seed, a.mark, a.ground, 0, S), pb = underPiece(seed, b.mark, b.ground, 0, S);
  const out: Underpass[] = [];
  // Across the ring at the bay `k` of the side (from the lot's first along it).
  const at = (k: number): TileRect =>
    side === 0
      ? { x0: la.x1 + 1, x1: lb.x0 - 1, y0: la.y0 + k * BAY_TILES, y1: la.y0 + k * BAY_TILES + BAY_TILES - 1 }
      : { x0: la.x0 + k * BAY_TILES, x1: la.x0 + k * BAY_TILES + BAY_TILES - 1, y0: la.y1 + 1, y1: lb.y0 - 1 };
  const mid = Math.floor(lotSideOf(a.mark, S) / BAY_TILES / 2);
  if (nets.sewer && pa.sewer.includes(side) && pb.sewer.includes(side + 2)) out.push({ net: 'sewer', side, rect: at(mid), bays });
  if (nets.metro && pa.metro === side && pb.metro === side && pa.row !== undefined && pa.row === pb.row) out.push({ net: 'metro', side, rect: at(pa.row), bays });
  return out;
}

/** What comes before the code of a piece in the id of a complex's model (`complexModelId`): no simple name, no quarter holds it. */
export const PIECE_MARK = '~u';

/** The code of a piece in a model's id (`~u<code>`): the sides of the sewers as a mask, the metro's axis, the fed seams. Short, stable. */
export function pieceCode(p: UnderPiece): string {
  const mask = (sides: readonly number[] | undefined) => (sides ?? []).reduce((m, s) => m | (1 << (s & 3)), 0);
  let code = `s${mask(p.sewer).toString(16)}m${p.metro === undefined ? '-' : p.metro}${p.metro !== undefined && p.row !== undefined ? `@${p.row}` : ''}`;
  const fs = mask(p.fed?.sewer), fm = p.fed?.metro ?? [];
  if (fs || fm.length) code += `f${fs.toString(16)}${fm.map((f) => `.${f.side & 3}${f.at !== undefined ? `@${f.at}` : ''}`).join('')}`;
  if (p.renounced?.length) code += 'r';
  return code;
}

/** A piece from its code (`pieceCode`), or undefined if it is not one: read without trusting (ids come from plans and from the wire). */
export function readPieceCode(code: string): UnderPiece | undefined {
  const m = /^s([0-9a-f])m([-01])(?:@(\d{1,2}))?(?:f([0-9a-f])((?:\.[0-3](?:@\d{1,2})?){0,4}))?(r)?$/.exec(code);
  if (!m) return undefined;
  const sides = (mask: number) => [0, 1, 2, 3].filter((s) => mask & (1 << s));
  const piece: UnderPiece = { sewer: sides(parseInt(m[1], 16)) };
  if (m[2] !== '-') piece.metro = m[2] === '0' ? 0 : 1;
  if (m[3] !== undefined) {
    if (piece.metro === undefined) return undefined;
    piece.row = Number(m[3]);
  }
  if (m[4] !== undefined) {
    const sewer = sides(parseInt(m[4], 16));
    const metro: FedSeam[] = (m[5] ?? '').split('.').filter(Boolean).map((s) => {
      const [side, at] = s.split('@');
      return { side: Number(side), ...(at !== undefined ? { at: Number(at) } : {}) };
    });
    if (sewer.length || metro.length) piece.fed = { ...(sewer.length ? { sewer } : {}), ...(metro.length ? { metro } : {}) };
  }
  if (m[6]) piece.renounced = ['metro-crossing'];
  return piece;
}
