// The signature of the nets on a place (T730, C8 of the chain of docs/design/catena-delle-scale.md §§ 2.3 point 8, 3.6;
// docs/design/reti-su-piu-blocchi.md § 5.4 point 4; ADR-0396): what a plan writes of the seats of its four sides and of the nodes of its
// four corners, as texts. **What is written wins over what is computed**:
//
// - a place laid again (a reload, a new session, a thin client's server) reads its seat from its own plan (`SignedNets`), never from the
//   graph: the kinds of net, the library, the map of the world may have changed since, and the place is the one that was seen. It costs
//   nothing: the ground of the world is not read again;
// - a place composed beside one already written takes from it the text of the side they share and of the corners they share (`adopt`),
//   so that a seam is never broken: the two lay the same seat on the two halves of their border, whatever the graph says now.
//
// A text is the same for whoever writes it: the seats of a border are a function of the border, the node of a corner of the corner. Of
// the borders beyond a corner (the arms of its node that are not a side of the place) a node keeps only the tiles beside it (`SIGN_NEAR`:
// as far as the square of a node reaches). Read without trusting (rule 7): a text that is not one reads as nothing, and the place has a
// seat less, never a broken one.

import { NET_LEVELS, NET_LIMITS, STRIPS, WORKS, sectionWidth, sideBorder, type Border, type BorderSeat, type NetCurve, type NetNode, type NetSide, type NetsView, type NodeArm, type Strip, type StripKind } from './worldnet';
import { PLACE_ROLES, type PlaceRole } from './district';
import { WAY_LIMITS, WAY_Q, WAY_REACH, curveReach, geomOf, wayId, type WayCurve, type WayJoint, type WayPiece } from './fieldway';

/** The tiles of an arm beside a node its text keeps: the widest half a section has, as far as the square of a node reaches. */
export const SIGN_NEAR = NET_LIMITS.half;

/** The ceilings of a signature (rule 7): the characters of a text, the seats of a border (one a level), the curves and the arms of a node. */
export const SIGN_LIMITS = { text: 6000, seats: NET_LEVELS.length, curves: 8, arms: 4 * NET_LEVELS.length, ends: 8, level: [-256, 512] as const } as const;

/** The version of the mark a plan carries (`PlanNets.v`). */
export const NETS_MARK = 3;

/**
 * The mark from which a plan digs the galleries of its nets under the ground and gives its complexes the seams of the sewers of its
 * borders (T735, ADR-0404; `netunder.ts`): a plan signed before keeps what it had (nothing dug along its borders, the lines of
 * `undernet.ts` under its complexes).
 */
export const UNDER_MARK = 2;
/** The mark from which the platforms beside the rails of a line on the ground stand over them (T739); a plan signed before keeps them flat, as it was seen. */
export const PLATFORM_MARK = 3;

/**
 * The mark of the nets in a plan (`ChunkPlan.nets`): the texts of its four sides (west, east, north, south: the seats of each border) and
 * of its four corners (north-west, north-east, south-west, south-east: the node of each), empty where nothing is there; and what the
 * district made of the place (`role`: a block of houses if it says none). Written only by the kernel, once, when the plan is made.
 */
export interface PlanNets {
  v: number;
  sides: [string, string, string, string];
  corners: [string, string, string, string];
  role?: PlaceRole;
  /**
   * The nets along the rivers laid on the place (T707, `BankSign`), as texts (`bankText`): which net, its strips, the sides it shares
   * with the places across them, its spots. None: no such net (a place of before them, a place no such net reaches).
   */
  banks?: string[];
  /**
   * The pieces of the ways of the field the place carves (T744, `WayPiece`), as texts (`wayText`), in the order of their names: those that
   * come within `WAY_REACH` tiles of its square. None: no way passes near (a place of before them, a town).
   */
  fields?: string[];
}

/** A net along the rivers as a plan signs it: its id, its section (the strips of a bank are its first half), the sides (west, east, north, south) where it goes on into the place across, the spots of the bank it names. */
export interface BankSign {
  net: string;
  section: Strip[];
  sides: [boolean, boolean, boolean, boolean];
  spots: Array<{ spot: string; name: string }>;
}

const SPOT_NAME_RE = /^[a-z][a-z0-9-]{0,19}(\.[a-z][a-z0-9-]{0,19}){0,2}$/;

/** A net along the rivers as a text: `net;section;sides;spot=name,…` (the sides a mask, west the first bit). */
export const bankText = (b: BankSign): string => [b.net, sectionText(b.section), b.sides.reduce((m, on, k) => m | (on ? 1 << k : 0), 0), b.spots.map((x) => `${x.spot}=${x.name}`).join(',')].join(';');

/** The part of a bank's text both places of a side agree on: the net and its strips. */
export const bankKey = (b: Pick<BankSign, 'net' | 'section'>): string => `${b.net};${sectionText(b.section)}`;

/** A net along the rivers read from its text without trusting it (rule 7): undefined where it does not read. */
export function readBankText(text: unknown): BankSign | undefined {
  if (typeof text !== 'string' || text.length > SIGN_LIMITS.text) return undefined;
  const f = text.split(';');
  if (f.length !== 4) return undefined;
  const section = readSection(f[1]);
  const mask = int(f[2]);
  if (!ID_RE.test(f[0]) || !section || mask === undefined || mask < 0 || mask > 15) return undefined;
  const spots: BankSign['spots'] = [];
  for (const part of f[3] ? f[3].split(',').slice(0, NET_LIMITS.spots) : []) {
    const [spot, name] = part.split('=');
    if (spot && name && /^[a-z]{1,12}$/.test(spot) && SPOT_NAME_RE.test(name)) spots.push({ spot, name });
  }
  return { net: f[0], section, sides: [0, 1, 2, 3].map((k) => (mask & (1 << k)) !== 0) as BankSign['sides'], spots };
}

const ID_RE = /^net\.[a-z0-9][a-z0-9-]{0,39}$/;
const LINE_RE = /^[a-z0-9.:,-]{0,80}$/;
const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const int = (s: string | undefined): number | undefined => (s !== undefined && /^-?\d{1,6}$/.test(s) ? Number(s) : undefined);

/** Whole numbers as a short text: runs of the same value as `value*count`. */
function runs(values: ArrayLike<number>): string {
  const out: string[] = [];
  for (let i = 0; i < values.length; ) {
    let j = i;
    while (j < values.length && values[j] === values[i]) j++;
    out.push(j - i > 1 ? `${values[i]}*${j - i}` : `${values[i]}`);
    i = j;
  }
  return out.join(',');
}

/** The numbers of a text of runs: exactly `count` of them within a range, else undefined. */
function readRuns(text: string | undefined, count: number, lo: number, hi: number): number[] | undefined {
  if (text === undefined) return undefined;
  const out: number[] = [];
  for (const part of text.split(',')) {
    const [a, b] = part.split('*');
    const v = int(a), n = b === undefined ? 1 : int(b);
    if (v === undefined || n === undefined || v < lo || v > hi || n < 1 || out.length + n > count) return undefined;
    for (let k = 0; k < n; k++) out.push(v);
  }
  return out.length === count ? out : undefined;
}

const sectionText = (s: readonly Strip[]): string => s.map((x) => `${x.strip}:${x.width}${x.tile !== undefined ? `:${x.tile.codePointAt(0)}` : ''}`).join(',');

function readSection(text: string | undefined): Strip[] | undefined {
  if (!text) return undefined;
  const out: Strip[] = [];
  for (const part of text.split(',')) {
    const [strip, width, tile] = part.split(':');
    const w = int(width), cp = tile === undefined ? undefined : int(tile);
    if (!(STRIPS as readonly string[]).includes(strip) || w === undefined || w < 1 || w > 2 * NET_LIMITS.half || (tile !== undefined && (cp === undefined || cp < 1 || cp > 0x10ffff))) return undefined;
    out.push({ strip: strip as StripKind, width: w, ...(cp !== undefined ? { tile: String.fromCodePoint(cp) } : {}) });
  }
  const width = sectionWidth(out);
  return out.length <= NET_LIMITS.strips && width >= 2 && width <= 2 * NET_LIMITS.half && width % 2 === 0 ? out : undefined;
}

// --- The ways of the field (T744, fieldway.ts) -------------------------------------------------------------------------------------

const SPAN_RE = /^-?\d{1,6},-?\d{1,6},[01]$/;
const bigInt = (t: string | undefined): number | undefined => (t !== undefined && /^-?\d{1,10}$/.test(t) ? Number(t) : undefined);

/**
 * A piece of a way as a text: `net;line;span;section;geometry;at;ends;levels;works`. The geometry is its two points (and, of an arc, its
 * centre and the way it turns) in the fixed point of the ways (`WAY_Q` a tile): whoever reads it has the same line.
 */
export function wayText(p: WayPiece): string {
  const n = (v: number) => Math.round(v * WAY_Q);
  const geom = [n(p.x0), n(p.y0), n(p.x1), n(p.y1), ...(p.arc ? [n(p.arc.ox), n(p.arc.oy), p.arc.turn > 0 ? 1 : 0] : [])].join(',');
  return [p.net, p.line, p.span, sectionText(p.section), geom, n(p.at), `${p.ends[0]}${p.ends[1]}`, runs(p.levels), runs(p.works)].join(';');
}

/**
 * A piece of a way read from its text without trusting it (rule 7), for a place (`cx`, `cy`, `S` tiles a side): a straight or an arc within
 * two places of it, no longer than a piece is, an arc of a radius a way may have and no more than a quarter of a circle, a level and a
 * work for each of its tiles. Undefined where it does not read.
 */
export function readWayText(text: unknown, S: number, cx: number, cy: number): WayPiece | undefined {
  if (typeof text !== 'string' || text.length > SIGN_LIMITS.text) return undefined;
  const f = text.split(';');
  if (f.length !== 9) return undefined;
  const [net, line, span, sectionT, geomT, atT, endsT, levelsT, worksT] = f;
  const section = readSection(sectionT);
  const g = geomT.split(',').map(bigInt);
  const at = bigInt(atT);
  if (!ID_RE.test(net) || !LINE_RE.test(line) || !SPAN_RE.test(span) || !section || (g.length !== 4 && g.length !== 7) || g.some((v) => v === undefined) || at === undefined || at < 0 || !/^[012][012]$/.test(endsT)) return undefined;
  const [x0, y0, x1, y1, ox, oy, turn] = (g as number[]).map((v, k) => (k < 6 ? v / WAY_Q : v));
  const near = (x: number, y: number) => Math.abs(x - (cx + 0.5) * S) <= 3 * S && Math.abs(y - (cy + 0.5) * S) <= 3 * S;
  if (!near(x0, y0) || !near(x1, y1)) return undefined;
  const curve: WayCurve = { x0, y0, x1, y1, ...(g.length === 7 ? { arc: { ox, oy, turn: turn === 1 ? (1 as const) : (-1 as const) } } : {}) };
  if (curve.arc) {
    const r0 = Math.hypot(x0 - ox, y0 - oy), r1 = Math.hypot(x1 - ox, y1 - oy);
    if ((turn !== 0 && turn !== 1) || !near(ox, oy) || Math.abs(r0 - r1) > 0.25 || r0 < WAY_LIMITS.radius[0] || r0 > WAY_LIMITS.radius[1]) return undefined;
  }
  const geom = geomOf(curve);
  if (!(geom.len >= 1 / 64) || geom.len > WAY_LIMITS.len || (curve.arc && Math.abs(geom.da) > Math.PI / 2 + 0.01)) return undefined;
  const count = Math.max(1, Math.ceil(geom.len - 1e-9));
  const levels = readRuns(levelsT, count, SIGN_LIMITS.level[0], SIGN_LIMITS.level[1]), works = readRuns(worksT, count, 0, WORKS.length - 1);
  if (!levels || !works) return undefined;
  return { ...curve, id: wayId(curve), net, line, span, section, half: sectionWidth(section) / 2, at: at / WAY_Q, len: geom.len, levels, works, ends: [Number(endsT[0]) as WayJoint, Number(endsT[1]) as WayJoint] };
}

/** The pieces of a signature in the order of their names: the same list whoever signs it, from whatever it was put together. */
const byName = (list: readonly string[], S: number, cx: number, cy: number): string[] => {
  const named = list.map((t) => ({ t, id: readWayText(t, S, cx, cy)?.id })).filter((e): e is { t: string; id: string } => e.id !== undefined);
  return [...new Map(named.map((e) => [e.id, e.t])).entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map((e) => e[1]).slice(0, WAY_LIMITS.pieces);
};

/**
 * The pieces of the ways of the field a place composed now signs (T744), with what the places written around it signed (`written`, as
 * `adopt`): a piece of its own that comes near a place written, and that place did not sign, is left out (the way ends before the land
 * that was seen without it); a piece a place written signed that comes near this one is taken, whatever the graph says now. What is
 * written wins over what is computed: the tiles of a way meet on the side of two places because both carve the same pieces.
 */
export function adoptWays(fresh: readonly string[], written: (dx: number, dy: number) => Pick<PlanNets, 'fields'> | null | undefined, S: number, cx: number, cy: number): string[] {
  let mine = fresh.map((t) => ({ t, p: readWayText(t, S, cx, cy) })).filter((e): e is { t: string; p: WayPiece } => !!e.p);
  const taken: string[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const w = written(dx, dy);
      if (w === undefined) continue;
      const theirs = new Map<string, string>();
      for (const t of w?.fields ?? []) {
        // Read as that place reads it; a piece of it near this one is read here again when the signature is.
        const p = readWayText(t, S, cx + dx, cy + dy);
        if (p) theirs.set(p.id, t);
      }
      mine = mine.filter((e) => theirs.has(e.p.id) || curveReach(e.p, (cx + dx) * S, (cy + dy) * S, S) >= WAY_REACH);
      for (const [, t] of theirs) {
        const p = readWayText(t, S, cx, cy);
        if (p && curveReach(p, cx * S, cy * S, S) < WAY_REACH) taken.push(t);
      }
    }
  return byName([...mine.map((e) => e.t), ...taken], S, cx, cy);
}

/** A seat as a text: `count` of its tiles from `from`, going `step` (the whole border, or the tiles beside a node from the node outward). */
function seatText(seat: BorderSeat, from: number, step: 1 | -1, count: number): string {
  const levels: number[] = [], works: number[] = [];
  for (let k = 0; k < count; k++) (levels.push(seat.levels[from + step * k]), works.push(seat.works[from + step * k]));
  return [seat.net, seat.also ?? '', seat.alsoLine ?? '', NET_LEVELS.indexOf(seat.level), seat.line, sectionText(seat.section), runs(levels), runs(works), (seat.pinned[0] ? 1 : 0) + (seat.pinned[1] ? 2 : 0), seat.station ? 1 : ''].join(';');
}

/** A seat read from its text on a border: `count` tiles written from `from` going `step`; the tiles beyond them are as the last written. */
function readSeat(text: string, b: Border, S: number, from: number, step: 1 | -1, count: number): BorderSeat | undefined {
  const f = text.split(';');
  if (f.length !== 10) return undefined;
  const [net, also, alsoLine, lv, line, section, levelsText, worksText, pins, station] = f;
  const level = NET_LEVELS[int(lv) ?? -1];
  const strips = readSection(section);
  const levels = readRuns(levelsText, count, SIGN_LIMITS.level[0], SIGN_LIMITS.level[1]), works = readRuns(worksText, count, 0, WORKS.length - 1);
  const pinned = int(pins);
  if (!ID_RE.test(net) || (also && !ID_RE.test(also)) || !LINE_RE.test(alsoLine) || !LINE_RE.test(line) || !level || !strips || !levels || !works || pinned === undefined || pinned < 0 || pinned > 3) return undefined;
  const allLevels = new Int16Array(S), allWorks = new Uint8Array(S);
  for (let t = 0; t < S; t++) {
    // The tile `t` is the `k`-th written, or beyond the last of them.
    const k = Math.min(count - 1, Math.max(0, step === 1 ? t - from : from - t));
    allLevels[t] = levels[k];
    allWorks[t] = works[k];
  }
  return { net, ...(also ? { also } : {}), ...(also && alsoLine ? { alsoLine } : {}), level, line, border: { x: b.x, y: b.y, axis: b.axis }, section: strips, half: sectionWidth(strips) / 2, levels: allLevels, works: allWorks, pinned: [(pinned & 1) === 1, (pinned & 2) === 2], ...(station === '1' ? { station: true as const } : {}) };
}

/** What a border carries, as a text (its seats, one a level at most): the same for the two places it parts; empty where it carries nothing. */
export function borderText(seats: readonly BorderSeat[]): string {
  return seats.map((s) => seatText(s, 0, 1, s.levels.length)).join('|');
}

/** The seats of a border read from its text (rule 7: one that does not read is left out; a text out of the ceilings reads as nothing). */
export function readBorderText(text: unknown, b: Border, S: number): BorderSeat[] {
  if (typeof text !== 'string' || !text || text.length > SIGN_LIMITS.text) return [];
  const out: BorderSeat[] = [];
  for (const part of text.split('|').slice(0, SIGN_LIMITS.seats)) {
    const seat = readSeat(part, b, S, 0, 1, S);
    if (seat && !out.some((o) => o.level === seat.level)) out.push(seat);
  }
  return out;
}

/** The border of an arm of the node at a corner, and whether its first tile is the one beside the node. */
function armBorder(x: number, y: number, side: NetSide): { border: Border; first: boolean } {
  return side === 1 ? { border: { x, y, axis: 0 }, first: true } : side === 3 ? { border: { x, y, axis: 1 }, first: true } : side === 0 ? { border: { x: x - 1, y, axis: 0 }, first: false } : { border: { x, y: y - 1, axis: 1 }, first: false };
}

/** The node of a corner as a text: its level, its square, its curves, the lines that end there, and of each of its arms the tiles beside it. Empty where nothing reaches the corner. */
export function nodeText(node: NetNode | undefined, S: number): string {
  if (!node || !node.arms.length) return '';
  const head = [node.level ?? '', node.half, node.pinned ? 1 : 0, node.master ? 1 : 0].join(',');
  const curves = node.curves.map((c) => [c.net, c.radius, c.cx, c.cy, c.ox, c.oy, c.arms[0], c.arms[1], c.section ? sectionText(c.section) : ''].join('~')).join('!');
  const near = Math.min(SIGN_NEAR, S);
  const arms = node.arms.map((a) => `${a.side}=${armBorder(node.x, node.y, a.side).first ? seatText(a.seat, 0, 1, near) : seatText(a.seat, S - 1, -1, near)}`).join('!');
  return [head, curves, node.ends.join('!'), arms].join('@');
}

/** The node of the corner (x, y) read from its text; undefined where it is empty or does not read. */
export function readNodeText(text: unknown, x: number, y: number, S: number): NetNode | undefined {
  if (typeof text !== 'string' || !text || text.length > SIGN_LIMITS.text) return undefined;
  const parts = text.split('@');
  if (parts.length !== 4) return undefined;
  const [head, curvesText, endsText, armsText] = parts;
  const h = head.split(',');
  const half = int(h[1]);
  if (h.length !== 4 || half === undefined || half < 0 || half > NET_LIMITS.half) return undefined;
  const level = h[0] === '' ? undefined : int(h[0]);
  if (h[0] !== '' && (level === undefined || level < SIGN_LIMITS.level[0] || level > SIGN_LIMITS.level[1])) return undefined;
  const near = Math.min(SIGN_NEAR, S);
  const arms: NodeArm[] = [];
  for (const part of armsText ? armsText.split('!').slice(0, SIGN_LIMITS.arms) : []) {
    const cut = part.indexOf('=');
    const side = int(part.slice(0, cut));
    if (cut < 1 || side === undefined || side < 0 || side > 3) continue;
    const at = armBorder(x, y, side as NetSide);
    const seat = at.first ? readSeat(part.slice(cut + 1), at.border, S, 0, 1, near) : readSeat(part.slice(cut + 1), at.border, S, S - 1, -1, near);
    if (seat) arms.push({ side: side as NetSide, seat });
  }
  if (!arms.length) return undefined;
  const curves: NetCurve[] = [];
  for (const part of curvesText ? curvesText.split('!').slice(0, SIGN_LIMITS.curves) : []) {
    const c = part.split('~');
    const n = c.slice(1, 8).map(int);
    if (c.length !== 9 || !ID_RE.test(c[0]) || n.some((v) => v === undefined)) continue;
    const [radius, cx, cy, ox, oy, a0, a1] = n as number[];
    const section = c[8] ? readSection(c[8]) : undefined;
    if (radius < 1 || radius > NET_LIMITS.radius || (a0 !== 0 && a0 !== 1) || (a1 !== 2 && a1 !== 3) || (c[8] && !section)) continue;
    curves.push({ net: c[0], radius, cx, cy, ox, oy, arms: [a0, a1], ...(section ? { section } : {}) });
  }
  const ends = (endsText ? endsText.split('!') : []).filter((e) => LINE_RE.test(e)).slice(0, SIGN_LIMITS.ends);
  return { x, y, ...(h[3] === '1' ? { master: true as const } : {}), arms, ...(level !== undefined ? { level } : {}), half, pinned: h[2] === '1', curves, ends };
}

/**
 * The levels of the seats of the nets on a place, as the wire says them (`ChunkView.pins`): tiles of the place (their index as a key)
 * and whole levels within what a seat may have; anything else is left out, nothing is none. Never throws (rule 7).
 */
export function readPins(v: unknown, size: number): Record<string, number> | undefined {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const out: Record<string, number> = {};
  let n = 0;
  for (const [k, d] of Object.entries(v as Record<string, unknown>)) {
    const i = Number(k);
    if (!Number.isInteger(i) || i < 0 || i >= size * size || String(i) !== k) continue;
    if (!isInt(d) || d < SIGN_LIMITS.level[0] || d > SIGN_LIMITS.level[1]) continue;
    out[k] = d;
    if (++n >= size * size) break;
  }
  return n ? out : undefined;
}

/** The four corners of a place, in the order of a signature: north-west, north-east, south-west, south-east. */
export const placeCorners = (cx: number, cy: number): Array<[number, number]> => [[cx, cy], [cx + 1, cy], [cx, cy + 1], [cx + 1, cy + 1]];

/** The texts of a place as its nets are now (`nets`: the graph of the world): its four sides and its four corners. */
export function signOf(nets: NetsView, cx: number, cy: number): Pick<PlanNets, 'sides' | 'corners' | 'fields'> {
  const fields = byName((nets.waysNear?.(cx, cy) ?? []).map(wayText), nets.S, cx, cy);
  return {
    sides: ([0, 1, 2, 3] as const).map((side) => borderText(nets.seatsOn(sideBorder(cx, cy, side)))) as PlanNets['sides'],
    corners: placeCorners(cx, cy).map(([x, y]) => nodeText(nets.node(x, y), nets.S)) as PlanNets['corners'],
    ...(fields.length ? { fields } : {}),
  };
}

/** Whether a signature holds nothing: no seat on a side, no node at a corner, no way of the field near. */
export const emptySign = (n: Pick<PlanNets, 'sides' | 'corners' | 'fields'>): boolean => n.sides.every((s) => !s) && n.corners.every((c) => !c) && !n.fields?.length;

/** The mark of the nets of a plan read without trusting it (rule 7): four texts and four texts within the ceilings, a role of the axis; else none. */
export function readPlanNets(raw: unknown): PlanNets | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as { v?: unknown; sides?: unknown; corners?: unknown; role?: unknown; banks?: unknown; fields?: unknown };
  const four = (v: unknown): v is [string, string, string, string] => Array.isArray(v) && v.length === 4 && v.every((t) => typeof t === 'string' && t.length <= SIGN_LIMITS.text);
  if (!isInt(r.v) || r.v < 1 || !four(r.sides) || !four(r.corners)) return undefined;
  const role = (PLACE_ROLES as readonly unknown[]).includes(r.role) ? (r.role as PlaceRole) : undefined;
  const banks = Array.isArray(r.banks) ? r.banks.slice(0, NET_LIMITS.types).filter((t): t is string => readBankText(t) !== undefined) : [];
  // The pieces of the ways of the field (T744): texts within the ceilings; each is read, without trusting it, by the place that carves it.
  const fields = Array.isArray(r.fields) ? r.fields.slice(0, WAY_LIMITS.pieces).filter((t): t is string => typeof t === 'string' && t.length <= SIGN_LIMITS.text) : [];
  return { v: r.v, sides: [...r.sides], corners: [...r.corners], ...(role && role !== 'block' ? { role } : {}), ...(banks.length ? { banks } : {}), ...(fields.length ? { fields } : {}) };
}

/**
 * The nets of a place as its signature has them (the header): the seats of its four sides, the nodes of its four corners; nothing of any
 * other border nor corner. What `placeSeat` reads a written place through.
 */
export class SignedNets implements NetsView {
  readonly S: number;
  readonly flat?: boolean;
  private sides: BorderSeat[][];
  private nodes: Array<NetNode | undefined>;
  private ways: WayPiece[];
  private cx: number;
  private cy: number;

  /** `sign.v`, the mark of the plan it was signed with (none: as one signed now). */
  constructor(S: number, cx: number, cy: number, sign: Pick<PlanNets, 'sides' | 'corners' | 'fields'> & { v?: number }) {
    this.S = S;
    if (sign.v !== undefined && sign.v < PLATFORM_MARK) this.flat = true;
    this.cx = cx;
    this.cy = cy;
    this.sides = ([0, 1, 2, 3] as const).map((side) => readBorderText(sign.sides[side], sideBorder(cx, cy, side), S));
    this.nodes = placeCorners(cx, cy).map(([x, y], q) => readNodeText(sign.corners[q], x, y, S));
    // Each piece once, whatever the text says twice.
    const ways = new Map<string, WayPiece>();
    for (const t of (sign.fields ?? []).slice(0, WAY_LIMITS.pieces)) {
      const w = readWayText(t, S, cx, cy);
      if (w && !ways.has(w.id)) ways.set(w.id, w);
    }
    this.ways = [...ways.values()];
  }

  /** The pieces of the ways of the field the place signed (T744): its own, and nothing of any other place. */
  waysNear(cx: number, cy: number): WayPiece[] {
    return cx === this.cx && cy === this.cy ? this.ways : [];
  }

  seatsOn(b: Border): BorderSeat[] {
    for (const side of [0, 1, 2, 3] as const) {
      const own = sideBorder(this.cx, this.cy, side);
      if (own.x === b.x && own.y === b.y && own.axis === b.axis) return this.sides[side];
    }
    return [];
  }

  node(x: number, y: number): NetNode | undefined {
    const q = x - this.cx + 2 * (y - this.cy);
    return (x === this.cx || x === this.cx + 1) && (y === this.cy || y === this.cy + 1) ? this.nodes[q] : undefined;
  }
}

/**
 * What a place composed now takes from the places written around it (the header): `fresh`, its texts as the graph has them now;
 * `written(dx, dy)`, the mark of the plan of the place at that step from it where one is written (`null`: written before the nets, with
 * nothing on its sides; undefined: not written). A side is the one of the place across it; a corner the one of the first place written
 * around it (those that share a side with the place first): they agree, each having taken it from the one before.
 */
export function adopt<T extends Pick<PlanNets, 'sides' | 'corners'>>(fresh: T, written: (dx: number, dy: number) => Pick<PlanNets, 'sides' | 'corners'> | null | undefined): Pick<PlanNets, 'sides' | 'corners'> {
  const sides = [...fresh.sides] as PlanNets['sides'], corners = [...fresh.corners] as PlanNets['corners'];
  // West, east, north, south: the place across each side, and the side of it that is the same border.
  const across: ReadonlyArray<readonly [number, number, number]> = [[-1, 0, 1], [1, 0, 0], [0, -1, 3], [0, 1, 2]];
  across.forEach(([dx, dy, theirs], side) => {
    const w = written(dx, dy);
    if (w !== undefined) sides[side] = w === null ? '' : w.sides[theirs];
  });
  // Each corner (dx, dy from the place's own) among the other three places around it: the step to each and which corner of it this one is.
  const around = (qx: number, qy: number): Array<[number, number]> => {
    const sx = qx ? 1 : -1, sy = qy ? 1 : -1;
    return [[sx, 0], [0, sy], [sx, sy]];
  };
  for (let q = 0; q < 4; q++) {
    const qx = q & 1, qy = q >> 1;
    for (const [dx, dy] of around(qx, qy)) {
      const w = written(dx, dy);
      if (!w) continue;
      // The corner in that place's own order: the same point of the world, from its own top-left corner.
      corners[q] = w.corners[qx - dx + 2 * (qy - dy)];
      break;
    }
  }
  return { sides, corners };
}
