// The tracks of the nets (T737, C15 of the chain of docs/design/catena-delle-scale.md § 8.2; docs/design/reti-su-piu-blocchi.md §§ 5.3,
// 6.1, 8; ADR-0410): the rails of the world as a **path of one dimension**. A seat whose section carries a rail at its middle (`track`
// astride its border: a railway, a street with its tram, a station) has its track on the line of the border itself; at a node the track
// goes on straight, ends, or turns on the **arc** of a curve (`NetCurve`: a quarter of a circle of the radius of its net, six tiles at
// least, tangent to the two borders it joins: never an elbow, the author's decision of 15/12). Where an arc leaves a track that goes on
// (another arc, the straight through the node) there is a **switch**.
//
// - A **piece** (`TrackPiece`) is a straight along a border or an arc, between two **vertices**. A vertex is a point of a straight track
//   (the corner of four places, or the point where an arc is tangent to a border) with the way the track runs through it, and it has two
//   sides: a vehicle that reaches it by a piece on one side goes on by a piece on the other, never back by one on the same side (two arcs
//   that leave one point are no way from one to the other). Everything of a vertex is read from the geometry of its pieces alone.
// - A **switch** (`TrackSwitch`) is a vertex with more than one piece on a side: who comes from the other side takes the one it is set to
//   (its state: an index among its branches, the straight first), who comes from a branch passes whatever it is set to.
// - A place derives its pieces from the texts its plan signed (`placeTrack` on `SignedNets`, as its seat): its four sides and the nodes of
//   its four corners. Two places that share a border, four that share a corner, derive the same pieces: the index keeps one of each.
//
// Pure: the geometry (`pointAt`, `project`), the pieces of a place, what goes to the thin clients (`trackView`, `readTrack`, read without
// trusting them), the index of the pieces loaded (`TrackIndex`: where a point is on the track, a step along it through its vertices), the
// states of the switches as a save keeps them (`readSwitches`). Who moves a vehicle on it is the kernel (`Kernel.driveRail`).

import { NET_LEVELS, STRIP_TRAITS, sideBorder, stripsAcross, workLaid, type BorderSeat, type NetLevel, type NetNode, type NetSide, type NetsView, type Strip } from './worldnet';
import { WAY_LIMITS, WAY_Q, geomOf, wayId, type WayCurve, type WayJoint } from './fieldway';

/** The level of a tile of track that has none of its own: a seat laid on the land already seen lies on the ground as it is (`laid`). */
export const NO_LEVEL = -32768;

/** The ceilings of the tracks (rule 7): pieces of a place, switches a save keeps, vertices a step passes, tiles a look ahead reaches. */
export const TRACK_LIMITS = { pieces: 192, switches: 512, hops: 16, text: 400, level: [-256, 512] as const } as const;

/** How far from its track a point is still on it (tiles), for who looks for the track under a vehicle. */
export const TRACK_REACH = 1.5;

/** A piece of track (the header): a straight from its low end to its high end, or an arc from the border it leaves along x to the one along y. */
export interface TrackPiece {
  id: string;
  layer: NetLevel;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** An arc: its centre, its radius, the angle of its first point from the centre and how far it turns (a quarter, either way). */
  arc?: { ox: number; oy: number; r: number; a0: number; da: number };
  len: number;
  /** The level of the track: one for the whole piece, or one a tile along a straight from its first; `NO_LEVEL` where the ground's own. */
  levels: number[];
  /** Its two vertices, and the side of each it lies on. */
  from: string;
  fromSide: 0 | 1;
  to: string;
  toSide: 0 | 1;
  /**
   * A piece of a way of the field (T744, `fieldway.ts`): a straight along any of the eight headings, or an arc of less than a quarter of a
   * circle, its points in the fixed point of the ways; its levels one a tile along it.
   */
  free?: true;
}

/** The tracks of a place: the pieces along its four sides and at its four corners, and those of the ways of the field that pass near it. */
export interface PlaceTrack {
  size: number;
  pieces: TrackPiece[];
  /** The spans whose ways of the field lay rails near the place (T744): the net and its span (`i,j,d`), for who looks for the runs of their lines. */
  spans?: Array<{ net: string; span: string }>;
}

/** Where something is on the track: the piece, how far along it, whether its bow points the way the piece runs. */
export interface RailAt {
  piece: string;
  s: number;
  fwd: boolean;
}

/** A switch: a vertex with more than one piece on a side (its branches, the straight first), where it is and how the track runs through it. */
export interface TrackSwitch {
  key: string;
  x: number;
  y: number;
  axis: 0 | 1;
  layer: NetLevel;
  /** The side of the vertex its branches lie on. */
  side: 0 | 1;
  branches: TrackPiece[];
}

const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);

/** Whether a section carries a rail astride its middle: the two tiles beside its border are rails. Its track runs on the border. */
export function centredTrack(section: readonly Strip[]): boolean {
  const across = stripsAcross(section);
  const n = across.length;
  return n >= 2 && n % 2 === 0 && !!STRIP_TRAITS[across[n / 2 - 1]]?.rail && !!STRIP_TRAITS[across[n / 2]]?.rail;
}

const vertexKey = (layer: number, x: number, y: number, axis: 0 | 1): string => `${layer}:${x},${y}:${axis}`;

/** A vertex read back from its key (a save's, the wire's): undefined where it is not one. */
export function readVertex(key: unknown): { layer: NetLevel; x: number; y: number; axis: 0 | 1 } | undefined {
  const m = typeof key === 'string' ? /^([0-3]):(-?\d{1,7}),(-?\d{1,7}):([01])$/.exec(key) : null;
  return m ? { layer: NET_LEVELS[Number(m[1])], x: Number(m[2]), y: Number(m[3]), axis: Number(m[4]) as 0 | 1 } : undefined;
}

/**
 * A straight piece between two points of one line of the lattice (whole tiles), whichever comes first: from its low end to its high end.
 * `levels`: one, or one a tile from the low end. Undefined where the two are not on one line, or are one point.
 */
export function straightPiece(layer: NetLevel, ax: number, ay: number, bx: number, by: number, levels: readonly number[]): TrackPiece | undefined {
  if (![ax, ay, bx, by].every(isInt) || (ax === bx) === (ay === by)) return undefined;
  const flip = ax > bx || ay > by;
  const [x0, y0, x1, y1] = flip ? [bx, by, ax, ay] : [ax, ay, bx, by];
  const axis: 0 | 1 = y0 === y1 ? 0 : 1;
  const len = axis === 0 ? x1 - x0 : y1 - y0;
  const L = NET_LEVELS.indexOf(layer);
  if (L < 0 || !levels.length || (levels.length !== 1 && levels.length !== len)) return undefined;
  return { id: `s${L}:${x0},${y0}:${x1},${y1}`, layer, x0, y0, x1, y1, len, levels: [...levels], from: vertexKey(L, x0, y0, axis), fromSide: 1, to: vertexKey(L, x1, y1, axis), toSide: 0 };
}

/**
 * An arc piece: from the point where it is tangent to a border along x (`hx`, `hy`) to the point where it is tangent to one along y
 * (`vx`, `vy`), around its centre: a quarter of a circle. Undefined where the three are not that.
 */
export function arcPiece(layer: NetLevel, hx: number, hy: number, vx: number, vy: number, ox: number, oy: number, level: number): TrackPiece | undefined {
  if (![hx, hy, vx, vy, ox, oy].every(isInt) || !isInt(level)) return undefined;
  const r = Math.abs(hy - oy);
  const L = NET_LEVELS.indexOf(layer);
  if (L < 0 || r < 1 || hx !== ox || vy !== oy || Math.abs(vx - ox) !== r) return undefined;
  const a0 = Math.atan2(hy - oy, 0), a1 = Math.atan2(0, vx - ox);
  let da = a1 - a0;
  while (da > Math.PI) da -= 2 * Math.PI;
  while (da <= -Math.PI) da += 2 * Math.PI;
  const turn = Math.sign(da);
  // The way it leaves its first point (along x) and the way it reaches its last (along y): each vertex has it on the side it lies on.
  const leaveX = -turn * Math.sin(a0), reachY = turn * Math.cos(a1);
  return { id: `a${L}:${hx},${hy}:${vx},${vy}`, layer, x0: hx, y0: hy, x1: vx, y1: vy, arc: { ox, oy, r, a0, da }, len: (r * Math.PI) / 2, levels: [level], from: vertexKey(L, hx, hy, 0), fromSide: leaveX > 0 ? 1 : 0, to: vertexKey(L, vx, vy, 1), toSide: reachY > 0 ? 0 : 1 };
}

/** The side of a vertex of the field a piece lies on: by the way it leaves the vertex (never across the line the two sides are told by, for the eight headings). */
const freeSide = (ax: number, ay: number): 0 | 1 => (ax + ay * 0.31831 > 0 ? 1 : 0);

/**
 * A piece of track along a piece of a way of the field (T744): a straight between any two points, or an arc, its two ends each a point of
 * the way (a vertex of the field, named by the point) or the corner where the way leaves or joins a track along a border (the vertex of
 * that track: the piece goes on from it). `levels`: one a tile along it. Undefined where the curve is no line.
 */
export function wayTrack(layer: NetLevel, c: WayCurve, levels: readonly number[], ends: readonly [WayJoint, WayJoint]): TrackPiece | undefined {
  const L = NET_LEVELS.indexOf(layer);
  const g = geomOf(c);
  if (L < 0 || ![c.x0, c.y0, c.x1, c.y1].every(Number.isFinite) || !(g.len >= 1 / 64) || !levels.length || !levels.every(isInt)) return undefined;
  const n = (v: number) => Math.round(v * WAY_Q);
  const turn = Math.sign(g.da);
  // The way the piece runs at its first point and at its last.
  const t0: readonly [number, number] = c.arc ? [-turn * Math.sin(g.a0), turn * Math.cos(g.a0)] : [(c.x1 - c.x0) / g.len, (c.y1 - c.y0) / g.len];
  const t1: readonly [number, number] = c.arc ? [-turn * Math.sin(g.a0 + g.da), turn * Math.cos(g.a0 + g.da)] : t0;
  const vertex = (joint: WayJoint, x: number, y: number, ax: number, ay: number): { key: string; side: 0 | 1 } | undefined => {
    if (!joint) return { key: `w${L}:${n(x)},${n(y)}`, side: freeSide(ax, ay) };
    // Where it joins a track along a border: that track's own vertex, and the side of it the way leaves by.
    if (!isInt(x) || !isInt(y)) return undefined;
    const along = joint === 1 ? ax : ay;
    return { key: vertexKey(L, x, y, joint === 1 ? 0 : 1), side: along > 0 ? 1 : 0 };
  };
  const from = vertex(ends[0], c.x0, c.y0, t0[0], t0[1]), to = vertex(ends[1], c.x1, c.y1, -t1[0], -t1[1]);
  if (!from || !to) return undefined;
  return { id: `f${L}:${wayId(c).slice(1)}`, layer, x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1, ...(c.arc ? { arc: { ox: c.arc.ox, oy: c.arc.oy, r: g.r, a0: g.a0, da: g.da } } : {}), len: g.len, levels: [...levels], from: from.key, fromSide: from.side, to: to.key, toSide: to.side, free: true };
}

/** A point of a piece, `s` tiles from its first: where it is, the way the piece runs there (a unit), the level of the track. */
export function pointAt(p: TrackPiece, s: number): { x: number; y: number; tx: number; ty: number; level: number } {
  const u = Math.min(p.len, Math.max(0, Number.isFinite(s) ? s : 0));
  const level = p.levels.length === 1 ? p.levels[0] : p.levels[Math.min(p.levels.length - 1, Math.floor(u))];
  if (!p.arc) {
    const tx = (p.x1 - p.x0) / p.len, ty = (p.y1 - p.y0) / p.len;
    return { x: p.x0 + tx * u, y: p.y0 + ty * u, tx, ty, level };
  }
  const { ox, oy, r, a0, da } = p.arc;
  const a = a0 + (da * u) / p.len, turn = Math.sign(da);
  return { x: ox + r * Math.cos(a), y: oy + r * Math.sin(a), tx: -turn * Math.sin(a), ty: turn * Math.cos(a), level };
}

/** The point of a piece nearest a point of the world: how far along it, and how far from it. */
export function project(p: TrackPiece, x: number, y: number): { s: number; d: number } {
  let s: number;
  if (!p.arc) s = Math.min(p.len, Math.max(0, ((x - p.x0) * (p.x1 - p.x0) + (y - p.y0) * (p.y1 - p.y0)) / p.len));
  else {
    const { ox, oy, a0, da } = p.arc;
    let rel = Math.atan2(y - oy, x - ox) - a0;
    while (rel > Math.PI) rel -= 2 * Math.PI;
    while (rel <= -Math.PI) rel += 2 * Math.PI;
    s = (Math.min(Math.abs(da), Math.max(0, rel * Math.sign(da))) / Math.abs(da)) * p.len;
  }
  const at = pointAt(p, s);
  return { s, d: Math.hypot(x - at.x, y - at.y) };
}

/** The heading of a vehicle that looks along a way of the world (`vehicle.ts`: the bow looks toward (sin, cos)). */
export const headingOf = (tx: number, ty: number): number => Math.atan2(tx, ty);

// --- The pieces of a place ---------------------------------------------------------------------------------------------------------

/** The way each side of a node lies from its corner: west, east, north, south. */
const DIR: ReadonlyArray<readonly [number, number]> = [[-1, 0], [1, 0], [0, -1], [0, 1]];

/** The level of an arm's seat at its `k`-th tile from the corner (`NO_LEVEL` where the seat is laid on the ground as it is). */
function armLevel(seat: BorderSeat, side: NetSide, k: number, S: number): number {
  const t = side === 1 || side === 3 ? k : S - 1 - k;
  const i = Math.min(S - 1, Math.max(0, t));
  return workLaid(seat.works[i]) ? NO_LEVEL : seat.levels[i];
}

/** The rails of a node on one level: the arms that carry a track, the arcs that join two of them. */
interface NodeRails {
  arms: Map<NetSide, BorderSeat>;
  curves: Array<{ h: NetSide; v: NetSide; r: number }>;
}

function nodeRails(node: NetNode | undefined, layer: NetLevel): NodeRails {
  const arms = new Map<NetSide, BorderSeat>();
  const curves: NodeRails['curves'] = [];
  if (!node) return { arms, curves };
  for (const a of node.arms) if (a.seat.level === layer && !arms.has(a.side) && centredTrack(a.seat.section)) arms.set(a.side, a.seat);
  for (const c of node.curves) {
    const [h, v] = c.arms;
    const sh = arms.get(h), sv = arms.get(v);
    if (!sh || !sv || !isInt(c.radius) || c.radius < 1 || h > 1 || v < 2) continue;
    const on = (s: BorderSeat) => s.net === c.net || s.also === c.net;
    if (!on(sh) || !on(sv) || !centredTrack(c.section ?? sh.section)) continue;
    if (!curves.some((o) => o.h === h && o.v === v)) curves.push({ h, v, r: c.radius });
  }
  return { arms, curves };
}

/** How far from the corner the straight of an arm ends: where the widest of its arcs is tangent to it; at the corner where it has none. */
const stopOf = (rails: NodeRails, side: NetSide): number => rails.curves.reduce((d, c) => (c.h === side || c.v === side ? Math.max(d, c.r) : d), 0);

/** Whether two border seats carry the same rail net (T821): two different nets turning whole at a corner never connect straight across. */
const sameNet = (a: BorderSeat, b: BorderSeat): boolean =>
  a.net === b.net || (!!a.also && a.also === b.net) || (!!b.also && (a.net === b.also || a.also === b.also));

/**
 * The tracks of a place (the header): on every level, the straights along its four sides between the nodes at their ends, and at each of
 * its four corners the straights of the arms through the node and the arcs of its curves. `nets`, the graph of the world or the texts a
 * plan signed (`SignedNets`). Undefined where the place has no track.
 */
export function placeTrack(nets: NetsView, cx: number, cy: number): PlaceTrack | undefined {
  const S = nets.S;
  const pieces = new Map<string, TrackPiece>();
  const add = (p: TrackPiece | undefined) => {
    if (p && !pieces.has(p.id) && pieces.size < TRACK_LIMITS.pieces) pieces.set(p.id, p);
  };
  const corners: ReadonlyArray<readonly [number, number]> = [[cx, cy], [cx + 1, cy], [cx, cy + 1], [cx + 1, cy + 1]];
  const nodes = corners.map(([x, y]) => nets.node(x, y));
  /** The corners at the first and at the last tile of each side (west, east, north, south), and the side of each node the border is. */
  const ends: ReadonlyArray<readonly [number, number, NetSide, NetSide]> = [[0, 2, 3, 2], [1, 3, 3, 2], [0, 1, 1, 0], [2, 3, 1, 0]];
  // The ways of the field near the place whose section carries a rail at its middle (T744), and the corners where one leaves or joins a
  // track along a border: the side of the corner the way lies on.
  const ways = (nets.waysNear?.(cx, cy) ?? []).filter((w) => centredTrack(w.section));
  const joined = new Set<string>();
  for (const w of ways) {
    if (w.ends[0]) joined.add(`${w.x0},${w.y0}:${w.ends[0] === 1 ? (w.x1 > w.x0 ? 1 : 0) : w.y1 > w.y0 ? 3 : 2}`);
    if (w.ends[1]) joined.add(`${w.x1},${w.y1}:${w.ends[1] === 1 ? (w.x0 > w.x1 ? 1 : 0) : w.y0 > w.y1 ? 3 : 2}`);
  }
  for (const layer of NET_LEVELS) {
    const rails = nodes.map((n) => nodeRails(n, layer));
    rails.forEach((r, q) => {
      const [nx, ny] = corners[q];
      const px = nx * S, py = ny * S;
      for (const [side, seat] of r.arms) {
        const [dx, dy] = DIR[side];
        // Where its arcs leave it, from the farthest to the nearest, then the corner where the track goes on beyond it.
        const stops = [...new Set(r.curves.filter((c) => c.h === side || c.v === side).map((c) => c.r))].sort((a, b) => b - a);
        if (!stops.length) continue;
        // (A way of the field that leaves the corner the other way is where the track goes on, too.)
        const opp = r.arms.get((side ^ 1) as NetSide);
        if ((opp && sameNet(seat, opp)) || (layer === 'ground' && joined.has(`${px},${py}:${side ^ 1}`))) stops.push(0);
        for (let k = 0; k + 1 < stops.length; k++) {
          const far = stops[k], near = stops[k + 1];
          const levels: number[] = [];
          for (let t = near; t < far; t++) levels.push(armLevel(seat, side, t, S));
          // From the low end to the high end: an arm that lies toward the west or the north is read from its far tile.
          if (side === 0 || side === 2) levels.reverse();
          add(straightPiece(layer, px + dx * far, py + dy * far, px + dx * near, py + dy * near, levels));
        }
      }
      for (const c of r.curves) {
        // Tangent to the border along x a radius from the corner, to the one along y a radius from it; its centre in the place it cuts.
        const hx = DIR[c.h][0], vy = DIR[c.v][1];
        add(arcPiece(layer, px + hx * c.r, py, px, py + vy * c.r, px + hx * c.r, py + vy * c.r, armLevel(r.arms.get(c.h)!, c.h, 0, S)));
      }
    });
    for (const side of [0, 1, 2, 3] as const) {
      const b = sideBorder(cx, cy, side);
      const seat = nets.seatsOn(b).find((s) => s.level === layer && centredTrack(s.section));
      if (!seat) continue;
      const [q0, q1, arm0, arm1] = ends[side];
      const d0 = stopOf(rails[q0], arm0), d1 = stopOf(rails[q1], arm1);
      if (d0 + d1 >= S) continue;
      const levels: number[] = [];
      for (let t = d0; t < S - d1; t++) levels.push(workLaid(seat.works[t]) ? NO_LEVEL : seat.levels[t]);
      const [ax, ay] = corners[q0], [bx, by] = corners[q1];
      const along: readonly [number, number] = b.axis === 0 ? [1, 0] : [0, 1];
      add(straightPiece(layer, ax * S + along[0] * d0, ay * S + along[1] * d0, bx * S - along[0] * d1, by * S - along[1] * d1, levels));
    }
  }
  // The ways of the field near the place (T744) whose section carries a rail at its middle: their track is their line.
  const spans = new Map<string, { net: string; span: string }>();
  for (const w of ways) {
    add(wayTrack('ground', w, w.levels.map((lv, k) => (workLaid(w.works[k]) ? NO_LEVEL : lv)), w.ends));
    spans.set(`${w.net}|${w.span}`, { net: w.net, span: w.span });
  }
  return pieces.size ? { size: S, pieces: [...pieces.values()], ...(spans.size ? { spans: [...spans.values()] } : {}) } : undefined;
}

// --- The wire: what a thin client gets of the tracks of a place ---------------------------------------------------------------------

/**
 * The tracks of a place as they go to a thin client (`ChunkView.track`): `p`, its pieces, each `[level of the nets, x0, y0, x1, y1,
 * levels]` and for an arc its centre too, in tiles from the place's first; `s`, its switches that are not as they lie by themselves,
 * each `[x, y, the way the track runs, level of the nets, state]`.
 */
export interface TrackView {
  p: Array<Array<number | string>>;
  s?: number[][];
}

/** Whole numbers as a short text: runs of the same value as `value*count`. */
function runs(values: readonly number[]): string {
  const out: string[] = [];
  for (let i = 0; i < values.length; ) {
    let j = i;
    while (j < values.length && values[j] === values[i]) j++;
    out.push(j - i > 1 ? `${values[i]}*${j - i}` : `${values[i]}`);
    i = j;
  }
  return out.join(',');
}

/** The levels of a piece read from a text of runs: one, or exactly `count`; each within the levels of a seat, or `NO_LEVEL`. */
function readLevels(text: unknown, count: number): number[] | undefined {
  if (typeof text !== 'string' || !text || text.length > TRACK_LIMITS.text) return undefined;
  const out: number[] = [];
  for (const part of text.split(',')) {
    const m = /^(-?\d{1,6})(?:\*(\d{1,3}))?$/.exec(part);
    if (!m) return undefined;
    const v = Number(m[1]), n = m[2] === undefined ? 1 : Number(m[2]);
    if ((v !== NO_LEVEL && (v < TRACK_LIMITS.level[0] || v > TRACK_LIMITS.level[1])) || n < 1 || out.length + n > Math.max(1, count)) return undefined;
    for (let k = 0; k < n; k++) out.push(v);
  }
  return out.length === 1 || out.length === count ? out : undefined;
}

/** The tracks of a place for a thin client (`TrackView`): `states`, the switches of the world that are not as they lie by themselves. */
export function trackView(track: PlaceTrack | undefined, cx: number, cy: number, states?: ReadonlyMap<string, number>): TrackView | undefined {
  if (!track?.pieces.length) return undefined;
  const X = cx * track.size, Y = cy * track.size;
  const q = (v: number) => Math.round(v * WAY_Q);
  const joint = (key: string): number => (key.startsWith('w') ? 0 : (readVertex(key)?.axis ?? 0) + 1);
  const p = track.pieces.map((t) => {
    // A piece of a way of the field (T744): `w`, its points in the fixed point of the ways, what its two ends are, and of an arc its centre and its turn.
    if (t.free) return ['w', NET_LEVELS.indexOf(t.layer), q(t.x0 - X), q(t.y0 - Y), q(t.x1 - X), q(t.y1 - Y), runs(t.levels), joint(t.from) + 3 * joint(t.to), ...(t.arc ? [q(t.arc.ox - X), q(t.arc.oy - Y), t.arc.da > 0 ? 1 : 0] : [])];
    const head: Array<number | string> = [NET_LEVELS.indexOf(t.layer), t.x0 - X, t.y0 - Y, t.x1 - X, t.y1 - Y, runs(t.levels)];
    return t.arc ? [...head, t.arc.ox - X, t.arc.oy - Y] : head;
  });
  const s: number[][] = [];
  if (states?.size) {
    const seen = new Set<string>();
    for (const t of track.pieces)
      for (const key of [t.from, t.to]) {
        const state = states.get(key);
        const v = state ? readVertex(key) : undefined;
        if (!v || seen.has(key)) continue;
        seen.add(key);
        s.push([v.x - X, v.y - Y, v.axis, NET_LEVELS.indexOf(v.layer), state!]);
      }
  }
  return { p, ...(s.length ? { s } : {}) };
}

/**
 * The tracks of a place as a thin client receives them, read without trusting them (rule 7): pieces within reach of the place (a place
 * and those around it), straights along the lattice and quarters of a circle, levels within range, at most `TRACK_LIMITS.pieces`; the
 * states of its switches (a vertex of the place's own pieces, a small index). What does not read is left out.
 */
export function readTrack(raw: unknown, S: number, cx: number, cy: number): { track?: PlaceTrack; states: Array<[string, number]> } {
  const none = { states: [] as Array<[string, number]> };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !isInt(S) || S <= 0 || S > 256 || !isInt(cx) || !isInt(cy)) return none;
  const v = raw as { p?: unknown; s?: unknown };
  if (!Array.isArray(v.p)) return none;
  const X = cx * S, Y = cy * S;
  const near = (n: unknown): n is number => isInt(n) && n >= -S && n <= 2 * S;
  const pieces = new Map<string, TrackPiece>();
  for (const e of v.p.slice(0, TRACK_LIMITS.pieces * 2)) {
    if (Array.isArray(e) && e[0] === 'w') {
      const piece = readWayPiece(e, S, X, Y);
      if (piece && !pieces.has(piece.id)) pieces.set(piece.id, piece);
      if (pieces.size >= TRACK_LIMITS.pieces) break;
      continue;
    }
    if (!Array.isArray(e) || (e.length !== 6 && e.length !== 8)) continue;
    const [L, x0, y0, x1, y1, text, ox, oy] = e as unknown[];
    const layer = isInt(L) ? NET_LEVELS[L] : undefined;
    if (!layer || !near(x0) || !near(y0) || !near(x1) || !near(y1)) continue;
    let piece: TrackPiece | undefined;
    if (e.length === 8) {
      const lv = readLevels(text, 1);
      if (near(ox) && near(oy) && lv?.length === 1) piece = arcPiece(layer, X + x0, Y + y0, X + x1, Y + y1, X + ox, Y + oy, lv[0]);
    } else {
      const len = Math.abs(x1 - x0) + Math.abs(y1 - y0);
      const lv = readLevels(text, len);
      if (lv) piece = straightPiece(layer, X + x0, Y + y0, X + x1, Y + y1, lv);
    }
    if (piece && !pieces.has(piece.id)) pieces.set(piece.id, piece);
    if (pieces.size >= TRACK_LIMITS.pieces) break;
  }
  if (!pieces.size) return none;
  const vertices = new Set<string>();
  for (const p of pieces.values()) (vertices.add(p.from), vertices.add(p.to));
  const states: Array<[string, number]> = [];
  for (const e of Array.isArray(v.s) ? v.s.slice(0, TRACK_LIMITS.pieces) : []) {
    if (!Array.isArray(e) || e.length !== 5) continue;
    const [x, y, axis, L, state] = e as unknown[];
    if (!near(x) || !near(y) || (axis !== 0 && axis !== 1) || !isInt(L) || !NET_LEVELS[L] || !isInt(state) || state < 1 || state > 3) continue;
    const key = vertexKey(L, X + x, Y + y, axis);
    if (vertices.has(key)) states.push([key, state]);
  }
  return { track: { size: S, pieces: [...pieces.values()] }, states };
}

/**
 * A piece of a way of the field as the wire says it (`trackView`), read without trusting it (rule 7): points within reach of the place, a
 * straight no longer than a piece is or an arc of a radius a way may have and no more than a quarter of a circle, levels within range.
 */
function readWayPiece(e: readonly unknown[], S: number, X: number, Y: number): TrackPiece | undefined {
  if (e.length !== 8 && e.length !== 11) return undefined;
  const [, L, x0, y0, x1, y1, text, ends, ox, oy, turn] = e;
  const layer = isInt(L) ? NET_LEVELS[L] : undefined;
  const near = (n: unknown, far = 1): n is number => isInt(n) && n >= -far * S * WAY_Q && n <= (far + 1) * S * WAY_Q;
  if (!layer || !near(x0) || !near(y0) || !near(x1) || !near(y1) || !isInt(ends) || ends < 0 || ends > 8) return undefined;
  const c: WayCurve = { x0: X + x0 / WAY_Q, y0: Y + y0 / WAY_Q, x1: X + x1 / WAY_Q, y1: Y + y1 / WAY_Q };
  if (e.length === 11) {
    if (!near(ox, 3) || !near(oy, 3) || (turn !== 0 && turn !== 1)) return undefined;
    c.arc = { ox: X + ox / WAY_Q, oy: Y + oy / WAY_Q, turn: turn === 1 ? 1 : -1 };
    const r0 = Math.hypot(c.x0 - c.arc.ox, c.y0 - c.arc.oy), r1 = Math.hypot(c.x1 - c.arc.ox, c.y1 - c.arc.oy);
    if (Math.abs(r0 - r1) > 0.25 || r0 < WAY_LIMITS.radius[0] || r0 > WAY_LIMITS.radius[1]) return undefined;
  }
  const g = geomOf(c);
  if (!(g.len >= 1 / 64) || g.len > WAY_LIMITS.len || (c.arc && Math.abs(g.da) > Math.PI / 2 + 0.01)) return undefined;
  const lv = readLevels(text, Math.max(1, Math.ceil(g.len - 1e-9)));
  return lv ? wayTrack(layer, c, lv, [(ends % 3) as WayJoint, Math.floor(ends / 3) as WayJoint]) : undefined;
}

/**
 * The states of the switches a save keeps (`world/state.json → switches`), read without trusting them (rule 7): vertex → the index of the
 * branch it is set to, only where it is not the first; at most `TRACK_LIMITS.switches`.
 */
export function readSwitches(raw: unknown): Map<string, number> {
  const out = new Map<string, number>();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [key, state] of Object.entries(raw as Record<string, unknown>)) {
    if (out.size >= TRACK_LIMITS.switches) break;
    if (readVertex(key) && isInt(state) && state >= 1 && state <= 3) out.set(key, state);
  }
  return out;
}

// --- The index: the pieces loaded, and a step along them ---------------------------------------------------------------------------

/** The far end of a piece from one of its vertices: the way the track runs there, away from the vertex (a unit). */
function leadOf(p: TrackPiece, vertex: string): readonly [number, number] {
  const far = p.from === vertex ? pointAt(p, p.len) : pointAt(p, 0);
  return p.from === vertex ? [far.tx, far.ty] : [-far.tx, -far.ty];
}

/**
 * The pieces of track of the places loaded, joined at their vertices (the header). Made again when the places change: a function of its
 * pieces alone.
 */
export class TrackIndex {
  readonly pieces = new Map<string, TrackPiece>();
  /** Every vertex: the pieces on its side 0 and on its side 1, the straight first then the arcs, each in the order of the ids. */
  private vertices = new Map<string, [TrackPiece[], TrackPiece[]]>();

  constructor(tracks: Iterable<PlaceTrack | undefined>) {
    for (const t of tracks) for (const p of t?.pieces ?? []) if (!this.pieces.has(p.id)) this.pieces.set(p.id, p);
    for (const p of this.pieces.values()) {
      this.sides(p.from)[p.fromSide].push(p);
      this.sides(p.to)[p.toSide].push(p);
    }
    const order = (a: TrackPiece, b: TrackPiece) => Number(!!a.arc) - Number(!!b.arc) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    for (const v of this.vertices.values()) (v[0].sort(order), v[1].sort(order));
  }

  private sides(vertex: string): [TrackPiece[], TrackPiece[]] {
    let v = this.vertices.get(vertex);
    if (!v) this.vertices.set(vertex, (v = [[], []]));
    return v;
  }

  get size(): number {
    return this.pieces.size;
  }

  /** The switch at a vertex: undefined where neither of its sides has more than one piece. */
  switchAt(vertex: string): TrackSwitch | undefined {
    const v = this.vertices.get(vertex), at = readVertex(vertex);
    if (!v || !at) return undefined;
    const side = v[1].length > 1 ? 1 : v[0].length > 1 ? 0 : undefined;
    return side === undefined ? undefined : { key: vertex, x: at.x, y: at.y, axis: at.axis, layer: at.layer, side, branches: v[side] };
  }

  /** Every switch of the tracks loaded. */
  switches(): TrackSwitch[] {
    const out: TrackSwitch[] = [];
    for (const key of this.vertices.keys()) {
      const sw = this.switchAt(key);
      if (sw) out.push(sw);
    }
    return out;
  }

  /** The way a branch of a switch leads, from the switch on: where the track runs at its far end (a unit). */
  lead(sw: TrackSwitch, branch: number): readonly [number, number] {
    const p = sw.branches[Math.min(sw.branches.length - 1, Math.max(0, branch | 0))];
    return leadOf(p, sw.key);
  }

  /**
   * Where a point of the world is on the track: the piece nearest it within `reach` tiles, on `layer` if said; with a `heading`, a piece
   * that runs its way is taken before one that crosses it (at the crossing of two tracks, on the first tiles after a switch), and the bow
   * points the way of the piece nearer the heading. Undefined where no track is near.
   */
  locate(x: number, y: number, o: { heading?: number; layer?: NetLevel; reach?: number } = {}): (RailAt & { d: number }) | undefined {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return undefined;
    const reach = o.reach ?? TRACK_REACH;
    const hx = o.heading !== undefined && Number.isFinite(o.heading) ? Math.sin(o.heading) : undefined, hy = hx !== undefined ? Math.cos(o.heading!) : 0;
    let best: (RailAt & { d: number }) | undefined, score = Infinity;
    for (const p of this.pieces.values()) {
      if (o.layer && p.layer !== o.layer) continue;
      const r = p.arc ? p.arc.r : 0;
      if (x < Math.min(p.x0, p.x1) - reach - r || x > Math.max(p.x0, p.x1) + reach + r || y < Math.min(p.y0, p.y1) - reach - r || y > Math.max(p.y0, p.y1) + reach + r) continue;
      const at = project(p, x, y);
      if (at.d > reach) continue;
      const t = pointAt(p, at.s);
      const along = hx === undefined ? 1 : t.tx * hx + t.ty * hy;
      // A piece askew of the heading costs as much as one farther by half the sine of the angle: the other track of a crossing is as good as
      // one half a tile away, and of two branches that leave a switch together (a hair apart on their first tiles) the one that runs the way
      // the bow points is the vehicle's own.
      const cost = at.d + (hx === undefined ? 0 : Math.abs(t.tx * hy - t.ty * hx) * 0.5);
      if (cost < score) (score = cost), (best = { piece: p.id, s: at.s, fwd: along >= 0, d: at.d });
    }
    return best;
  }

  /** Where a place on the track is in the world: its point, the heading of a bow there, the level of the track. */
  pose(at: RailAt): { x: number; y: number; heading: number; level: number } | undefined {
    const p = this.pieces.get(at.piece);
    if (!p) return undefined;
    const t = pointAt(p, at.s);
    const sense = at.fwd ? 1 : -1;
    return { x: t.x, y: t.y, heading: headingOf(t.tx * sense, t.ty * sense), level: t.level };
  }

  /**
   * A step along the track: `ds` tiles the way the bow points (negative: astern), through the vertices it meets. At a vertex with more
   * than one piece ahead (a switch met from its other side) `pick` says which (an index among its branches); with one, that one; with
   * none the track ends there, and the step with it (`end`). `passed`: the switches it went through from their other side. A `pick` under
   * zero holds the step at the switch (`held`): who follows something else along the track waits there for it to choose.
   */
  move(at: RailAt, ds: number, pick: (sw: TrackSwitch) => number): { at: RailAt; end: boolean; passed: string[]; held?: true } {
    const start = this.pieces.get(at.piece);
    const passed: string[] = [];
    if (!start || !Number.isFinite(ds)) return { at, end: false, passed };
    let p: TrackPiece = start;
    let s = Math.min(p.len, Math.max(0, at.s)), fwd = at.fwd;
    // The way it goes along the piece: the bow's when it goes ahead, the other when astern.
    let rest = Math.abs(ds);
    let sense = (fwd ? 1 : -1) * (ds >= 0 ? 1 : -1);
    for (let hop = 0; hop <= TRACK_LIMITS.hops; hop++) {
      const room = sense > 0 ? p.len - s : s;
      if (rest <= room) return { at: { piece: p.id, s: s + sense * rest, fwd }, end: false, passed };
      rest -= room;
      s = sense > 0 ? p.len : 0;
      const vertex: string = sense > 0 ? p.to : p.from, side: 0 | 1 = sense > 0 ? p.toSide : p.fromSide;
      const ahead: TrackPiece[] = this.vertices.get(vertex)?.[side === 0 ? 1 : 0] ?? [];
      if (!ahead.length) return { at: { piece: p.id, s, fwd }, end: true, passed };
      let next: TrackPiece = ahead[0];
      if (ahead.length > 1) {
        const sw = this.switchAt(vertex)!;
        const k = pick(sw);
        if (k < 0) return { at: { piece: p.id, s, fwd }, end: false, passed, held: true };
        next = ahead[Number.isInteger(k) && k < ahead.length ? k : 0];
        passed.push(vertex);
      }
      // Into the next piece from the end of it that is this vertex; the bow keeps the way it went.
      const into = next.from === vertex ? 1 : -1;
      if (into !== sense) fwd = !fwd;
      sense = into;
      p = next;
      s = into > 0 ? 0 : p.len;
    }
    return { at: { piece: p.id, s, fwd }, end: false, passed };
  }

  /**
   * The branch of a switch a piece lies beyond, within a few pieces of it (the branch itself, or what it leads on to): -1 where none of
   * its branches leads there so near. What a mirror takes a switch by: the branch the server's vehicle is already on.
   */
  branchTo(sw: TrackSwitch, piece: string, hops = 3): number {
    for (let k = 0; k < sw.branches.length; k++) {
      let front: Array<{ p: TrackPiece; from: string }> = [{ p: sw.branches[k], from: sw.key }];
      for (let hop = 0; hop <= hops && front.length; hop++) {
        if (front.some((f) => f.p.id === piece)) return k;
        const next: typeof front = [];
        for (const f of front) {
          const vertex = f.p.from === f.from ? f.p.to : f.p.from, side = f.p.from === f.from ? f.p.toSide : f.p.fromSide;
          for (const n of this.vertices.get(vertex)?.[side === 0 ? 1 : 0] ?? []) next.push({ p: n, from: vertex });
        }
        front = next.slice(0, 16);
      }
    }
    return -1;
  }

  /**
   * The ways the track leads within `reach` tiles of a place on it, going `ahead` (the way the bow points) or astern, by every branch of
   * the switches it meets: the way it runs where each look ends (units). What a helmsman's course is matched with when it lies across the
   * track where the vehicle stands (a curve begins a few tiles on).
   */
  leads(at: RailAt, ahead: boolean, reach: number): Array<readonly [number, number]> {
    const out: Array<readonly [number, number]> = [];
    const start = this.pieces.get(at.piece);
    if (!start) return out;
    const walk = (p: TrackPiece, s: number, sense: number, rest: number, depth: number): void => {
      for (let hop = 0; hop <= TRACK_LIMITS.hops; hop++) {
        const room = sense > 0 ? p.len - s : s;
        if (rest <= room || out.length >= 8) {
          const t = pointAt(p, s + sense * Math.min(rest, room));
          return void out.push([t.tx * sense, t.ty * sense]);
        }
        rest -= room;
        const vertex = sense > 0 ? p.to : p.from, side = sense > 0 ? p.toSide : p.fromSide;
        const next = this.vertices.get(vertex)?.[side === 0 ? 1 : 0] ?? [];
        if (!next.length) {
          const t = pointAt(p, sense > 0 ? p.len : 0);
          return void out.push([t.tx * sense, t.ty * sense]);
        }
        if (next.length > 1 && depth < 2) {
          for (const n of next) walk(n, n.from === vertex ? 0 : n.len, n.from === vertex ? 1 : -1, rest, depth + 1);
          return;
        }
        p = next[0];
        sense = p.from === vertex ? 1 : -1;
        s = sense > 0 ? 0 : p.len;
      }
    };
    walk(start, Math.min(start.len, Math.max(0, at.s)), (at.fwd ? 1 : -1) * (ahead ? 1 : -1), Math.max(0, reach), 0);
    return out;
  }

  /**
   * Where a car that trails another is (T738, ADR-0411): `trail` tiles astern of `lead` along the track (ahead of it where negative), its bow
   * the way `lead`'s points. At a switch met on the way, the branch the car is on already (`mine`, the piece it was on: a train keeps to the
   * way it went, whatever the switches were turned to since); where it is on none of them, it is the first of the train to get there, and
   * `choose` says which. `end`: the track ends before.
   */
  tail(lead: RailAt, trail: number, mine: string | undefined, choose: (sw: TrackSwitch) => number): { at: RailAt; end: boolean } {
    const got = this.move(lead, -trail, (sw) => {
      const k = mine === undefined ? -1 : this.branchTo(sw, mine);
      return k >= 0 ? k : choose(sw);
    });
    return { at: got.at, end: got.end };
  }

  /**
   * How far one place on the track is from another along it (T738), within `reach` tiles, by whatever branch: `d`, tiles ahead of the bow of
   * `a` (negative: astern), `same`, whether a bow at `b` points the way `a`'s does. Undefined where the track does not join them so near.
   */
  between(a: RailAt, b: RailAt, reach: number): { d: number; same: boolean } | undefined {
    const start = this.pieces.get(a.piece), goal = this.pieces.get(b.piece);
    if (!start || !goal || !Number.isFinite(reach)) return undefined;
    let best: { d: number; same: boolean } | undefined;
    const take = (d: number, same: boolean) => {
      if (Math.abs(d) <= reach && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, same };
    };
    if (a.piece === b.piece) take((b.s - a.s) * (a.fwd ? 1 : -1), a.fwd === b.fwd);
    for (const way of [1, -1] as const) {
      const sense: 1 | -1 = (a.fwd ? 1 : -1) * way > 0 ? 1 : -1;
      let front: Array<{ p: TrackPiece; sense: 1 | -1; gone: number }> = [{ p: start, sense, gone: sense > 0 ? start.len - a.s : a.s }];
      for (let hop = 0; hop < TRACK_LIMITS.hops && front.length; hop++) {
        const next: typeof front = [];
        for (const f of front) {
          if (f.gone > reach) continue;
          const vertex = f.sense > 0 ? f.p.to : f.p.from, side = f.sense > 0 ? f.p.toSide : f.p.fromSide;
          for (const n of this.vertices.get(vertex)?.[side === 0 ? 1 : 0] ?? []) {
            const into: 1 | -1 = n.from === vertex ? 1 : -1;
            // The bow that went ahead into the piece goes on ahead: `b`'s looks the same way where it runs with it (astern, the other).
            if (n.id === b.piece) take(way * (f.gone + (into > 0 ? b.s : n.len - b.s)), (into > 0) === (way > 0 ? b.fwd : !b.fwd));
            next.push({ p: n, sense: into, gone: f.gone + n.len });
          }
        }
        front = next.slice(0, 32);
      }
    }
    return best;
  }

  /**
   * The way along the track through some points of it (T738), one after the other, as a line goes from stop to stop: from the first piece whole
   * to the last, by the pieces that join them (a few vertices between two points). Undefined where a point is not on the track (`heading`: the
   * way it is passed) or two are not joined.
   */
  through(points: ReadonlyArray<{ x: number; y: number; heading: number }>, layer: NetLevel = 'ground'): TrackPath | undefined {
    const steps: Array<{ p: TrackPiece; fwd: boolean }> = [];
    for (const q of points) {
      const at = this.locate(q.x, q.y, { heading: q.heading, layer, reach: 0.5 });
      const p = at && this.pieces.get(at.piece);
      if (!at || !p) return undefined;
      const last = steps[steps.length - 1];
      if (!last) {
        steps.push({ p, fwd: at.fwd });
        continue;
      }
      if (last.p.id === p.id) continue;
      // The pieces between the two, the shortest way first.
      let front: Array<Array<{ p: TrackPiece; fwd: boolean }>> = [[last]];
      let found: Array<{ p: TrackPiece; fwd: boolean }> | undefined;
      for (let hop = 0; hop < 8 && front.length && !found; hop++) {
        const next: typeof front = [];
        for (const way of front) {
          const f = way[way.length - 1];
          const vertex = f.fwd ? f.p.to : f.p.from, side = f.fwd ? f.p.toSide : f.p.fromSide;
          for (const n of this.vertices.get(vertex)?.[side === 0 ? 1 : 0] ?? []) {
            const on = [...way, { p: n, fwd: n.from === vertex }];
            if (n.id === p.id) found ??= on;
            next.push(on);
          }
        }
        front = next.slice(0, 64);
      }
      if (!found) return undefined;
      steps.push(...found.slice(1));
    }
    return steps.length ? new TrackPath(steps) : undefined;
  }
}

/**
 * A way along the track (T738): the pieces a line runs on, one after the other, each the way it is run. A place on it is one number, the
 * tiles from its beginning: what a run at its hours is put by (`trains.ts`), whatever the switches on it are turned to.
 */
export class TrackPath {
  readonly len: number;
  readonly steps: ReadonlyArray<{ p: TrackPiece; fwd: boolean; at: number }>;
  private ids: ReadonlySet<string>;

  constructor(steps: ReadonlyArray<{ p: TrackPiece; fwd: boolean }>) {
    let at = 0;
    this.steps = steps.map((s) => {
      const out = { ...s, at };
      at += s.p.len;
      return out;
    });
    this.len = at;
    this.ids = new Set(steps.map((s) => s.p.id));
  }

  /** Whether a piece is of the way: the branch of a switch the line takes. */
  has(piece: string): boolean {
    return this.ids.has(piece);
  }

  /** The step of the way `s` tiles from its beginning, and how far along its piece that is. */
  private step(s: number): { p: TrackPiece; fwd: boolean; on: number } {
    const u = Math.min(this.len, Math.max(0, Number.isFinite(s) ? s : 0));
    let lo = 0, hi = this.steps.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.steps[mid].at <= u) lo = mid;
      else hi = mid - 1;
    }
    const e = this.steps[lo], on = Math.min(e.p.len, u - e.at);
    return { p: e.p, fwd: e.fwd, on: e.fwd ? on : e.p.len - on };
  }

  /** The place on the track `s` tiles from the beginning, a bow there pointing the way the line runs. */
  at(s: number): RailAt {
    const e = this.step(s);
    return { piece: e.p.id, s: e.on, fwd: e.fwd };
  }

  /** Where that is in the world: its point, the heading of a bow that looks the way the line runs, the level of the track. */
  pose(s: number): { x: number; y: number; heading: number; level: number } {
    const e = this.step(s);
    const t = pointAt(e.p, e.on), sense = e.fwd ? 1 : -1;
    return { x: t.x, y: t.y, heading: headingOf(t.tx * sense, t.ty * sense), level: t.level };
  }

  /** How far from the beginning the point of the way nearest a point of the world is, where it runs that way (`heading`); undefined where it is not on it. */
  near(x: number, y: number, heading: number): number | undefined {
    let best: number | undefined, far = 0.5;
    for (const e of this.steps) {
      const got = project(e.p, x, y);
      if (got.d >= far) continue;
      const t = pointAt(e.p, got.s), sense = e.fwd ? 1 : -1;
      if ((t.tx * Math.sin(heading) + t.ty * Math.cos(heading)) * sense < 0.5) continue;
      (far = got.d), (best = e.at + (e.fwd ? got.s : e.p.len - got.s));
    }
    return best;
  }

  /** The text of the way: two ways of the same pieces are the same line. */
  get sig(): string {
    return this.steps.map((s) => (s.fwd ? '' : '-') + s.p.id).join(' ');
  }
}

/** The tracks of a square of places asked of a graph (for who measures and proves them): an index of every piece of theirs. */
export function tracksOf(nets: NetsView, places: Iterable<readonly [number, number]>): TrackIndex {
  const all: Array<PlaceTrack | undefined> = [];
  for (const [x, y] of places) all.push(placeTrack(nets, x, y));
  return new TrackIndex(all);
}

// --- The switches by hand, and what a vehicle on rails keeps clear of ---------------------------------------------------------------

/** The action of a tile's menu that turns the switch nearest it (`Kernel.throwSwitchAt`): the kernel's own, as the climb and the door. */
export const SWITCH_ACTION = '_switch';
/** How far from the tile of a menu its switch may be (tiles): the tile beside its point, and the next. */
export const SWITCH_REACH = 1.6;
/** How far from a switch who turns it by hand may stand (tiles): beside its track. */
export const SWITCH_HAND = 3.5;
/** How near a switch a vehicle on rails keeps it from turning (tiles from its middle): it stands on it. */
export const SWITCH_BUSY = 3;
/** By how much (a cosine) a branch must lead the way of a helmsman's course more than the others to be the one meant. */
export const SWITCH_COURSE = 0.2;
/** How far off its height (tiles) a thing is on another floor than a vehicle on a deck or in a bore: it is not in its way. */
export const RAIL_APART = 1;
/** How far beside the track of the server's vehicle (tiles) a mirror's may be and still be on it: beyond, it is on the other branch of a switch. */
export const RAIL_BESIDE = 0.2;
