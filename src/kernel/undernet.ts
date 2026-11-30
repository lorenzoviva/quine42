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
//   - the **rule by network** (the study's § 5, point 9): a space under the ground is reached from the ground floor of its own block or, by a
//     seam, from the next block's that is: the piece's `fed` seams are the ones the next block reaches, the program of the underground grows
//     its networks from them as from its own stairs, and the proof and the world's cellar rule start from them as from the street. The world
//     gives `fed` only where a stitch joins the two blocks under the ground (the voxels under the ring between two complexes): none yet, so
//     today every block stands on its own (D2 B) and a network that reaches no stair of its block is not dug and is said (`renounced`, the
//     shortfalls, ADR-0130).
//
// The piece is part of the model a complex wears (`complexModelId`, `~u<code>`), so two places with another piece weave two forms.

import { hash32 } from './rng';
import { DX, DY } from '../mj/wfc';
import type { BlockMark } from './block';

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

/** A side of the world (0 east, 1 south, 2 west, 3 north) in the frame of a form turned by `yaw` (`toLocal`). */
export function localSide(side: number, yaw: number): number {
  const a = Number.isFinite(yaw) ? yaw : 0, c = Math.cos(a), s = Math.sin(a);
  // As `toLocal` of forms.ts turns a world offset into the form's frame.
  const x = DX[side] * c - DY[side] * s, y = DX[side] * s + DY[side] * c;
  const rx = Math.round(x), ry = Math.round(y);
  const d = [0, 1, 2, 3].find((k) => DX[k] === rx && DY[k] === ry);
  return d ?? side;
}

/**
 * The piece of the world's networks a complex receives (T613): of its block (`mark`; a lot of one place is a block of 1 × 1), its ground (the
 * metro only under a block), turned by the yaw of its form. In the world's sides first, then in the form's frame.
 */
export function underPiece(seed: number, mark: BlockMark, ground: 'lot' | 'block', yaw: number): UnderPiece {
  const sewer = linesThrough(seed, 'sewer', mark);
  const world: number[] = [];
  if (sewer.rows.length) world.push(0, 2);
  if (sewer.cols.length) world.push(1, 3);
  const piece: UnderPiece = { sewer: world.map((s) => localSide(s, yaw)).sort((a, b) => a - b) };
  if (ground === 'block') {
    const metro = linesThrough(seed, 'metro', mark);
    const along = metro.rows.length > 0, across = metro.cols.length > 0;
    // Two lines crossing in one block: one, by the block's hash; the other renounces (an interchange is not of this program).
    const axis: 0 | 1 | undefined = along && across ? (hash32(seed | 0, mark.x, mark.y, 6141) % 2 === 0 ? 0 : 1) : along ? 0 : across ? 1 : undefined;
    if (axis !== undefined) {
      // The world's axis in the form's frame: a turn of a quarter swaps them.
      const side = localSide(axis === 0 ? 0 : 1, yaw);
      piece.metro = side % 2 === 0 ? 0 : 1;
    }
    if (along && across) piece.renounced = ['metro-crossing'];
  }
  return piece;
}

/** What comes before the code of a piece in the id of a complex's model (`complexModelId`): no simple name, no quarter holds it. */
export const PIECE_MARK = '~u';

/** The code of a piece in a model's id (`~u<code>`): the sides of the sewers as a mask, the metro's axis, the fed seams. Short, stable. */
export function pieceCode(p: UnderPiece): string {
  const mask = (sides: readonly number[] | undefined) => (sides ?? []).reduce((m, s) => m | (1 << (s & 3)), 0);
  let code = `s${mask(p.sewer).toString(16)}m${p.metro === undefined ? '-' : p.metro}`;
  const fs = mask(p.fed?.sewer), fm = p.fed?.metro ?? [];
  if (fs || fm.length) code += `f${fs.toString(16)}${fm.map((f) => `.${f.side & 3}${f.at !== undefined ? `@${f.at}` : ''}`).join('')}`;
  if (p.renounced?.length) code += 'r';
  return code;
}

/** A piece from its code (`pieceCode`), or undefined if it is not one: read without trusting (ids come from plans and from the wire). */
export function readPieceCode(code: string): UnderPiece | undefined {
  const m = /^s([0-9a-f])m([-01])(?:f([0-9a-f])((?:\.[0-3](?:@\d{1,2})?){0,4}))?(r)?$/.exec(code);
  if (!m) return undefined;
  const sides = (mask: number) => [0, 1, 2, 3].filter((s) => mask & (1 << s));
  const piece: UnderPiece = { sewer: sides(parseInt(m[1], 16)) };
  if (m[2] !== '-') piece.metro = m[2] === '0' ? 0 : 1;
  if (m[3] !== undefined) {
    const sewer = sides(parseInt(m[3], 16));
    const metro: FedSeam[] = (m[4] ?? '').split('.').filter(Boolean).map((s) => {
      const [side, at] = s.split('@');
      return { side: Number(side), ...(at !== undefined ? { at: Number(at) } : {}) };
    });
    if (sewer.length || metro.length) piece.fed = { ...(sewer.length ? { sewer } : {}), ...(metro.length ? { metro } : {}) };
  }
  if (m[5]) piece.renounced = ['metro-crossing'];
  return piece;
}
