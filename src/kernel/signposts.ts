// The signposts of the crossroads (T835, ADR-0455): what is written on the post where the streets of the nets cross, and what whoever lives there says to
// who asks the way. The author's note on the fifth run: the underground found by chance, the racecourse only with the map of the studio open in
// another window. The kernel writes them with what the world knows already, without a call: the stops of its lines, its precincts, its delves, its
// regions, the places that have a name. Of each the way (an arrow, the same as the board of the post that points there) and how far it is on foot.
//
// How far one walks is what the crow flies, a little more: measured in the places of three worlds (`lab/banco/strada/cammino.ts`), the shortest way of a
// body is between nine tenths and a fifth more, in a town as in the fields, because one cuts across. A pace is a tile.
//
// Pure: the landmarks, the point of the post and its streets in; the lines, the boards, the words out.

import { direction } from './atlas';

/** What a sign may name: a stop on the ground, the mouth of a line under it, a precinct, a delve, a region, a place with a name of its own. */
export const LANDMARKS = ['stop', 'mouth', 'precinct', 'delve', 'region', 'place'] as const;
export type LandmarkKind = (typeof LANDMARKS)[number];

/** Something of the world one asks the way to: a point (tiles of the world), and how far around it one is there already. */
export interface Landmark {
  kind: LandmarkKind;
  name: string;
  x: number;
  y: number;
  /** Within this many tiles one is there: nothing is written. */
  r: number;
  /** Of a stop, the kind of net: the nearest of each is enough. */
  net?: string;
}

/** How a kind is written: how far it is said (tiles), how many of it at most. A precinct is said from far off: there is one in a world. */
export const SIGN_REACH: Readonly<Record<LandmarkKind, { reach: number; most: number }>> = {
  mouth: { reach: 180, most: 1 },
  stop: { reach: 180, most: 2 },
  precinct: { reach: 900, most: 2 },
  delve: { reach: 360, most: 1 },
  region: { reach: 240, most: 3 },
  place: { reach: 90, most: 2 },
};

/** The most lines of a post, and what a way on foot is longer than the crow's. */
export const SIGN_LINES = 7;
export const ON_FOOT = 1.05;

/** The four ways a board points, as the actions of the post's model (`SPOT_ACTS`), in the order of the sides of a place: west, east, north, south. */
export const BOARDS = ['west', 'east', 'north', 'south'] as const;
export type Board = (typeof BOARDS)[number];
const TOWARD: Readonly<Record<Board, readonly [number, number]>> = { west: [-1, 0], east: [1, 0], north: [0, -1], south: [0, 1] };

const ARROWS: Readonly<Record<string, string>> = { north: '↑', 'north-east': '↗', east: '→', 'south-east': '↘', south: '↓', 'south-west': '↙', west: '←', 'north-west': '↖' };

/** The words of a signpost, in the language of the worlds of today (the others are T239's, as `BOARD_WORDS`). */
export const SIGN_WORDS = { paces: 'passi', stop: 'Stazione', halt: 'Fermata' } as const;

/** Paces on foot between two points, as a sign says them: by tens, by fifties past three hundred. */
export function pacesTo(dx: number, dy: number): number {
  const d = Math.hypot(dx, dy) * ON_FOOT;
  const by = d > 300 ? 50 : 10;
  return Math.max(by, Math.round(d / by) * by);
}

/** A line of a post: what, which way (a direction of the compass, an id), how far, the board it is on. */
export interface SignLine {
  name: string;
  way: string;
  paces: number;
  board: Board;
}

/**
 * The board that points to something: of the streets of the crossing (`arms`: west, east, north, south) the one that goes most that way, if one brings
 * nearer; where none does, the way of the compass nearest to it, across the fields.
 */
export function boardFor(dx: number, dy: number, arms: readonly boolean[] = [true, true, true, true]): Board {
  const d = Math.hypot(dx, dy) || 1;
  const best = (list: readonly Board[]) => list.reduce<{ b: Board; k: number } | undefined>((o, b) => {
    const k = (TOWARD[b][0] * dx + TOWARD[b][1] * dy) / d;
    return !o || k > o.k + 1e-9 ? { b, k } : o;
  }, undefined);
  const street = best(BOARDS.filter((_, i) => arms[i]));
  return street && street.k >= 0.35 ? street.b : best(BOARDS)!.b;
}

/**
 * What a post at (x, y) says (T835): of every kind the nearest within its reach, never what one stands at, one line a name; regions in different ways
 * before two the same way; at most `SIGN_LINES`, the nearest first. Empty where there is nothing to say: there no post stands.
 */
export function signLines(x: number, y: number, marks: readonly Landmark[], arms?: readonly boolean[]): SignLine[] {
  const seen = new Set<string>();
  const picked: Array<Landmark & { d: number }> = [];
  for (const kind of LANDMARKS_BY_WORTH) {
    const { reach, most } = SIGN_REACH[kind];
    const list = marks
      .filter((m) => m.kind === kind && m.name)
      .map((m) => ({ ...m, d: Math.hypot(m.x - x, m.y - y) }))
      .filter((m) => m.d > m.r && m.d <= reach)
      .sort((a, b) => a.d - b.d || (a.name < b.name ? -1 : a.name > b.name ? 1 : a.x - b.x || a.y - b.y));
    const boards = new Set<Board>(), nets = new Set<string>();
    let n = 0;
    // First one a way, then whatever is nearest.
    for (const turn of [0, 1])
      for (const m of list) {
        if (n >= most || picked.length >= SIGN_LINES || seen.has(m.name)) continue;
        const board = boardFor(m.x - x, m.y - y, arms);
        if (m.net !== undefined && nets.has(m.net)) continue;
        if (!turn && (kind === 'region' || kind === 'place') && boards.has(board)) continue;
        boards.add(board);
        if (m.net !== undefined) nets.add(m.net);
        seen.add(m.name);
        picked.push(m);
        n++;
      }
  }
  return picked
    .sort((a, b) => a.d - b.d || (a.name < b.name ? -1 : 1))
    .map((m) => ({ name: m.name, way: direction(m.x - x, m.y - y), paces: pacesTo(m.x - x, m.y - y), board: boardFor(m.x - x, m.y - y, arms) }));
}

/** The order in which the lines of a post are taken: what one looks for in a street before the lands around it. */
const LANDMARKS_BY_WORTH: readonly LandmarkKind[] = ['mouth', 'stop', 'precinct', 'delve', 'region', 'place'];

/** What is written on a post: the names of its streets, if it has them, then a line for each thing. */
export const signText = (lines: readonly SignLine[], streets: readonly string[] = []): string =>
  [...(streets.length ? [streets.join(' · ')] : []), ...lines.map((l) => `${ARROWS[l.way] ?? ''} ${l.name}, ${l.paces} ${SIGN_WORDS.paces}`.trim())].join('\n');

/** The boards of a post: the ways its lines point, in the order of `BOARDS`. */
export const boardsOf = (lines: readonly SignLine[]): Board[] => BOARDS.filter((b) => lines.some((l) => l.board === b));

/** What whoever lives there says of the way to what one asks for most (`npc.reply`): the stops, the precincts, the delves; one short line, or none. */
export function waysKnown(x: number, y: number, marks: readonly Landmark[], word: (dir: string) => string): string | undefined {
  const lines = signLines(x, y, marks.filter((m) => m.kind !== 'region' && m.kind !== 'place'));
  return lines.length ? `${lines.slice(0, 5).map((l) => `${l.name}: ${word(l.way)}, ${l.paces}`).join('; ')} (${SIGN_WORDS.paces})` : undefined;
}

const ARTICLES = /^(?:il|lo|la|i|gli|le|un|uno|una|the)\s+|^l['’]\s*/i;
/** A name as a sign writes it: without its article, its first letter large («la metropolitana» → «Metropolitana»). */
export function bareName(name: string): string {
  const bare = name.trim().replace(ARTICLES, '').trim();
  return bare ? bare[0].toUpperCase() + bare.slice(1) : '';
}
