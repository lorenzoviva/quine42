// The works of the nets on a place (T734, C12 of the chain of docs/design/catena-delle-scale.md § 8.2; docs/design/reti-su-piu-blocchi.md
// § 6.2; ADR-0400): what a seat that does not lie on the ground is on the tiles of a place, and how a body stands there.
//
// - A **deck** (`deck`): the tiles of a viaduct over the land and of a high bridge over a water a boat sails. Its walkway at the level of
//   the profile; under it the ground (or the water) as it is, never earth heaped up to it. Its **pillars** (`pillar`) stand on the land of its
//   outer rows, every `PILLAR_EVERY` tiles of the world along the border. Who stands on it walks it from one end to the other; who stands
//   under it passes where the deck clears a body (`BODY_LEVELS` under its slab, `DECK_THICK` thick); a pillar is a wall on the ground.
// - A **bore** (`bore`): the tiles of a tunnel, the covered dig. Its floor at the level of the profile, `BORE_CLEAR` levels to its vault; the
//   ground over it intact, walked as before. It opens only at its two ends, the **portals**, where it meets the seat on the ground (a
//   cutting): the terrain's face there is drawn open (render/terrainmesh.ts).
// - A **span** (`span`, T740): the tiles of a seat over the ground (`above`: a tube, a line on its pylons), at the level of its underside.
//   Nobody stands on it and nothing on the ground stops who passes under it: the graph keeps it `AERIAL_CLEAR` levels over the ground at
//   least, so a body walks under it (rule 10). Its **masts** (`mast`) stand on the ground on the kerb of the border it runs along, every few
//   tiles of the world (the kind's `supports.every`): a wall on the ground, its top at the level of the span it carries.
// - A deck or a bore is entered and left **only along its seat**: from a tile of the seat that lies on the ground, within a step. Its other
//   sides are its parapets and its walls (rule 10: what looks like a wall is one).
//
// Pure: what the place derives from the mark of its plan (`seatGround`, netseat.ts), what goes to the thin clients (`worksView`,
// `readWorks`), and the floor a body stands on at a tile (`workFloor`). The flanks of a seat on the ground (a retaining wall where it lies
// more than a step off the land beside it) are not data: the terrain draws them from the pins (render/terrainmesh.ts).

import { STEP } from './network';
import type { PlaceUnder } from './netunder';

/** The level of a tile no deck, or no bore, is on (as `NO_SEAT`, netseat.ts). */
export const NO_WORK = -32768;

/** Tiles of the world between two pillars of a viaduct, along its border. */
export const PILLAR_EVERY = 6;
/** Levels from the floor of a bore to its vault (a tile and a quarter: a body walks it, and the cut of who stands in it opens it, 1.15 tiles). */
export const BORE_CLEAR = 5;
/** Levels a deck is thick: its slab under the walkway. */
export const DECK_THICK = 1;
/** Levels a body stands tall (0.7 tiles, rounded up): what a deck must clear over the feet of who passes under it. */
export const BODY_LEVELS = 3;
/** Levels the parapet of a deck rises over its walkway: drawn; a body does not go over it (it does not leave a deck but along its seat). */
export const PARAPET_LEVELS = 2;

/**
 * What a bore of a net under the ground is (T735, netunder.ts): its index plus one in the arrays of a place (0 none). Here, with what the
 * mesh of a place reads of it (`UnderAt`), so the worker that draws it imports nothing more. The floors of a delve (T736, delve.ts) are bores
 * too: a hall and a corridor of a dungeon (`hall`, `way`), of a mine (`stope`, `adit`), the foot of a shaft with its rungs (`shaft`); their
 * stairs are `stair`. Appended: the index of a kind is on the wire.
 */
export const UNDER_KINDS = ['gallery', 'track', 'platform', 'stair', 'link', 'spur', 'hall', 'way', 'adit', 'stope', 'shaft'] as const;
export type UnderKind = (typeof UNDER_KINDS)[number];

/** The nets under the ground at a tile, for who draws them (`Kernel.worksAt`): the floors of its bores (levels) and what they are, the level of its pit, its manhole. */
export interface UnderAt {
  upper?: number;
  upperKind?: UnderKind;
  lower?: number;
  lowerKind?: UnderKind;
  pit?: number;
  manhole?: true;
  /** The bores of the floors of a delve at the tile (T736): [floor, what it is], the highest first. */
  deeper?: Array<[number, UnderKind]>;
  /** The foot of a shaft of a delve at the tile (T736): the floor its rungs go up to. */
  shaft?: number;
}

/** Levels a span stands over the ground at least (T740): a body under it, its slab and a little air (`BODY_LEVELS` + `DECK_THICK`). */
export const AERIAL_CLEAR = 4;

/** The works on a place: per tile, row by row. */
export interface PlaceWorks {
  size: number;
  /** The level of a deck's walkway (`NO_WORK`: none). */
  deck: Int16Array;
  /** The level of a bore's floor (`NO_WORK`: none). */
  bore: Int16Array;
  /** 1 where a pillar of a deck stands. */
  pillar: Uint8Array;
  /** The terrain the walkway of a deck or the floor of a bore is paved with: the code point of a code of the palette (its strip's). */
  top: Uint32Array;
  /** How many tiles have a deck, and a bore. */
  decks: number;
  bores: number;
  /** The level of the underside of a span over the ground (`NO_WORK`: none; T740). */
  span: Int16Array;
  /** Where a mast of a span stands: the level of the span its top carries (`NO_WORK`: none). A wall on the ground. */
  mast: Int16Array;
  /** How many tiles have a span, and a mast. */
  spans: number;
  masts: number;
}

/** No works on a place of `S` tiles a side. */
export function emptyWorks(S: number): PlaceWorks {
  return { size: S, deck: new Int16Array(S * S).fill(NO_WORK), bore: new Int16Array(S * S).fill(NO_WORK), pillar: new Uint8Array(S * S), top: new Uint32Array(S * S), decks: 0, bores: 0, span: new Int16Array(S * S).fill(NO_WORK), mast: new Int16Array(S * S).fill(NO_WORK), spans: 0, masts: 0 };
}

/** Whether a tile has a work a body meets: a deck, a bore, a pillar, a mast, a span (T740: who passes under it, where it hangs too low). */
export const hasWork = (w: PlaceWorks | undefined, i: number): boolean => !!w && (w.deck[i] !== NO_WORK || w.bore[i] !== NO_WORK || w.pillar[i] === 1 || w.mast[i] !== NO_WORK || w.span[i] !== NO_WORK);

/** Whether a span hangs too low over the feet of who passes under it (T740): never where the graph laid it, but the ground of a place may rise. */
export const spanTooLow = (w: PlaceWorks | undefined, i: number, feet: number): boolean => !!w && w.span[i] !== NO_WORK && w.span[i] - feet < BODY_LEVELS;

/**
 * What the levels of a place pin (`chunkLevels`, relief.ts): the seats on the ground at the level of their profile (T730, `pins`), and the
 * ground under a deck and over a bore (T734) at the level of the relief there (`level`): kept as it is, never bent towards the seat beside
 * it (the terrain over a tunnel intact, the land under a viaduct the land). With the nets under the ground (`under`, T735, netunder.ts): the
 * pits of their mouths at the level of their steps, and the ground over their bores as the relief has it, never under their cover.
 * Undefined where the place has none of these.
 */
export function pinnedLevels(pins: Readonly<Record<string, number>> | undefined, works: PlaceWorks | undefined, level: (c: number, r: number) => number, under?: PlaceUnder, wet?: (i: number) => boolean): ((i: number) => number | undefined) | undefined {
  if (!pins && !works && !under) return undefined;
  return (i) => {
    // The pits of the mouths of the nets under the ground (T735): the ground itself laid lower, whatever seat holds the tile.
    const pit = under?.pits[i];
    if (pit !== undefined) return pit;
    const p = pins?.[i];
    if (p !== undefined) return p;
    if (works && (works.deck[i] !== NO_WORK || works.bore[i] !== NO_WORK)) return level(i % works.size, Math.floor(i / works.size));
    // The ground over a bore under it (T735) that no seat pins: as the relief has it, never under the cover of the bore; not a water.
    if (under) {
      const f = Math.max(under.upper[i], under.lower[i]);
      if (f !== NO_WORK && !wet?.(i)) return Math.max(level(i % under.size, Math.floor(i / under.size)), f + BORE_CLEAR + 1);
      // The layers of a delve (T736): only where one of its bores lies near the ground (the steps of its mouth), the same; its floors are
      // deep, and the ground over them is the place's as ever (a lot is laid over a hall).
      if (under.more && !wet?.(i)) {
        let top = NO_WORK;
        for (const l of under.more) if (l.level[i] > top) top = l.level[i];
        const rl = level(i % under.size, Math.floor(i / under.size));
        if (top !== NO_WORK && top + BORE_CLEAR + 1 + STEP > rl) return Math.max(rl, top + BORE_CLEAR + 1);
      }
    }
    return undefined;
  };
}

/** What a body stands on at a tile: the level of the floor, and which. */
export interface WorkFloor {
  level: number;
  /** `under` (T735): a bore of a net under the ground (netunder.ts), the upper or the lower one of its tile. */
  on: 'ground' | 'deck' | 'bore' | 'under';
}

/**
 * The floor a body whose feet are `feet` levels high stands on at a tile (T734): of the ground of the tile (`ground`), its deck and its bore,
 * the nearest to the feet of those no more than a step over them (a work before the ground at par); the ground where there is none, or no
 * feet are said (the ground storey). Under a deck that does not clear a body there is no room: who reaches its walkway is on it. So who walks
 * a deck stays on it, who walks under it stays on the ground, who walks a bore stays in it and who walks over it on the ground. `under`,
 * the nets under the ground of the place (T735): their bores are floors as a tunnel's is.
 */
export function workFloor(w: PlaceWorks | undefined, i: number, ground: number, feet?: number, under?: PlaceUnder): WorkFloor {
  const ground0: WorkFloor = { level: ground, on: 'ground' };
  if ((!w && !under) || feet === undefined || !Number.isFinite(feet)) return ground0;
  const d = w ? w.deck[i] : NO_WORK, b = w ? w.bore[i] : NO_WORK;
  // The bores of the nets under the ground (T735): two floors more a tile may have, each as a tunnel's; and those of the floors of a delve (T736).
  const up = under ? under.upper[i] : NO_WORK, lo = under ? under.lower[i] : NO_WORK;
  const more = under?.more;
  if (d === NO_WORK && b === NO_WORK && up === NO_WORK && lo === NO_WORK && !more?.some((l) => l.level[i] !== NO_WORK)) return ground0;
  const low = d !== NO_WORK && d - feet <= STEP && d - DECK_THICK - ground < BODY_LEVELS;
  let best = ground0, gap = ground - feet > STEP || low ? Infinity : Math.abs(ground - feet);
  for (const [lv, on] of [[d, 'deck'], [b, 'bore'], [up, 'under'], [lo, 'under']] as const) {
    if (lv === NO_WORK || lv - feet > STEP) continue;
    const g = Math.abs(lv - feet);
    if (g <= gap) (gap = g), (best = { level: lv, on });
  }
  if (more)
    for (const l of more) {
      const lv = l.level[i];
      if (lv === NO_WORK || lv - feet > STEP) continue;
      const g = Math.abs(lv - feet);
      if (g <= gap) (gap = g), (best = { level: lv, on: 'under' });
    }
  return best;
}

/** Whether a deck stands too low over the feet of who passes under it on the ground of its tile: its slab under a body's head. */
export const deckTooLow = (w: PlaceWorks | undefined, i: number, feet: number): boolean => !!w && w.deck[i] !== NO_WORK && w.deck[i] - DECK_THICK - feet < BODY_LEVELS;

/** The works of a place as they go to a thin client (T734, `ChunkView.works`): only the tiles that have one. */
export interface WorksView {
  /** tile → the level of a deck's walkway. */
  d?: Record<string, number>;
  /** tile → the level of a bore's floor. */
  b?: Record<string, number>;
  /** The tiles of the pillars. */
  p?: number[];
  /** tile → the code its deck or its bore is paved with (T740: and its span). */
  t?: Record<string, string>;
  /** tile → the level of the underside of a span (T740). */
  s?: Record<string, number>;
  /** tile → the level a mast carries its span at (T740). */
  m?: Record<string, number>;
}

/** The works of a place for the wire: undefined where it has none. */
export function worksView(w: PlaceWorks | undefined): WorksView | undefined {
  if (!w || (!w.decks && !w.bores && !w.spans && !w.masts)) return undefined;
  const d: Record<string, number> = {}, b: Record<string, number> = {}, t: Record<string, string> = {}, p: number[] = [], sp: Record<string, number> = {}, m: Record<string, number> = {};
  for (let i = 0; i < w.size * w.size; i++) {
    if (w.deck[i] !== NO_WORK) d[i] = w.deck[i];
    if (w.bore[i] !== NO_WORK) b[i] = w.bore[i];
    if (w.span[i] !== NO_WORK) sp[i] = w.span[i];
    if (w.mast[i] !== NO_WORK) m[i] = w.mast[i];
    if (w.pillar[i]) p.push(i);
    if (w.top[i] && (w.deck[i] !== NO_WORK || w.bore[i] !== NO_WORK || w.span[i] !== NO_WORK)) t[i] = String.fromCodePoint(w.top[i]);
  }
  return { ...(w.decks ? { d } : {}), ...(w.bores ? { b } : {}), ...(p.length ? { p } : {}), ...(Object.keys(t).length ? { t } : {}), ...(w.spans ? { s: sp } : {}), ...(w.masts ? { m } : {}) };
}

/** The levels a work may be at on the wire: what the signature of a seat reads (`SIGN_LIMITS.level`, netsign.ts) and no more. */
const LEVEL_RANGE = 4096;

/**
 * The works of a place as a thin client receives them, read without trusting them (rule 7; what the server sends is its own, but a field on
 * the wire is read as a stranger's): tiles within the place, levels within range, codes of one character; undefined where nothing reads.
 */
export function readWorks(raw: unknown, S: number): PlaceWorks | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Number.isInteger(S) || S <= 0 || S > 256) return undefined;
  const v = raw as Record<string, unknown>;
  const w = emptyWorks(S);
  const tileOf = (k: string): number | undefined => {
    const i = Number(k);
    return Number.isInteger(i) && i >= 0 && i < S * S && String(i) === k ? i : undefined;
  };
  const levels = (src: unknown, into: Int16Array): number => {
    let n = 0;
    if (!src || typeof src !== 'object' || Array.isArray(src)) return 0;
    for (const [k, lv] of Object.entries(src as Record<string, unknown>)) {
      const i = tileOf(k);
      if (i === undefined || typeof lv !== 'number' || !Number.isInteger(lv) || Math.abs(lv) > LEVEL_RANGE) continue;
      if (into[i] === NO_WORK) n++;
      into[i] = lv;
    }
    return n;
  };
  w.decks = levels(v.d, w.deck);
  w.bores = levels(v.b, w.bore);
  w.spans = levels(v.s, w.span);
  w.masts = levels(v.m, w.mast);
  if (Array.isArray(v.p)) for (const i of v.p) if (Number.isInteger(i) && i >= 0 && i < S * S && w.deck[i] !== NO_WORK) w.pillar[i] = 1;
  if (v.t && typeof v.t === 'object' && !Array.isArray(v.t))
    for (const [k, code] of Object.entries(v.t as Record<string, unknown>)) {
      const i = tileOf(k);
      if (i !== undefined && typeof code === 'string' && [...code].length === 1) w.top[i] = code.codePointAt(0) ?? 0;
    }
  return w.decks || w.bores || w.spans || w.masts ? w : undefined;
}
