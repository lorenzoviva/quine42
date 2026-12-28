// The roads of a place as wheels find them (T839, ADR-0461): the stretches of carriageway the nets lay in it, each between two of its ends, with the line of its middle and how much of it there
// is on either side. What whoever makes something roll reads before it says where (`world.net_roads`): the way itself is asked of `world.net_drive`.
//
// A stretch lies along a border from a corner of the lattice to the next, or is a piece of a way of the field (fieldway.ts), which ends where it is cut or at the corner it leaves a border by; where a
// net with a radius turns at a corner and nothing else meets there (a street with its tram), the arc is a stretch of its own. Ends with the same key are one: where three stretches or more meet is a
// crossing. Where the platforms of a station lie across a corner no wheel passes: each road that comes there ends before them, by itself. As its seat, a place's roads are read from the texts its plan signed: two places that share one say the same.
//
// Pure: the nets of a place in, the stretches out.

import { sideBorder, stripsAcross, workApart, type NetNode, type NetSide, type NetsView, type Strip } from './worldnet';
import { curvePoint, geomOf, WAY_Q } from './fieldway';
import { cutLine, lineLength } from './wheelway';

/** One end of a stretch of road: the same key where two of them meet. */
export interface RoadEnd {
  key: string;
  x: number;
  y: number;
}

/** A stretch of road between two of its ends. */
export interface RoadPiece {
  id: string;
  net: string;
  /** The net whose rails lie along it, where some do. */
  rails?: string;
  a: RoadEnd;
  b: RoadEnd;
  /** The line of its middle, from `a` to `b`, in tiles of the world: a bend is drawn point by point. */
  line: Array<[number, number]>;
  /** How many tiles of carriageway there are on either side of its middle, and with the verge beside it. */
  half: number;
  verge: number;
  /** Half of all of it, its sidewalks with it: how far from the corner a crossing of it reaches. */
  wide: number;
}

/** A corner of the lattice where roads end or meet: how many of them wheels go on (not one that leaves it over a viaduct or through a tunnel), whether it is the node of a ward, where the main roads and the lines meet. */
export interface RoadNode {
  key: string;
  main: boolean;
  ways: number;
  /** Of each of them, its net and which way it leaves: a side of the corner. */
  arms: Array<{ net: string; side: NetSide }>;
}

/** Points of a bend are this far apart (tiles). */
const BEND = 1.5;

/** The carriageway of a section, on either side of its middle: the tiles wheels go on, those with the verge; undefined where nothing rolls along it (a railway, a path, a canal). */
export function carriageway(section: readonly Strip[]): { half: number; verge: number; rails: boolean } | undefined {
  const across = stripsAcross(section), n = across.length;
  if (n < 2 || n % 2) return undefined;
  const side = (step: 1 | -1): { half: number; verge: number; road: boolean; rails: boolean } => {
    let i = step > 0 ? n / 2 : n / 2 - 1, half = 0, verge = 0, road = false, rails = false;
    for (; across[i] === 'roadway' || across[i] === 'track'; i += step) half++, across[i] === 'track' ? (rails = true) : (road = true);
    for (; across[i] === 'verge'; i += step) verge++;
    return { half, verge: half + verge, road, rails };
  };
  const l = side(-1), r = side(1);
  return l.road && r.road ? { half: Math.min(l.half, r.half), verge: Math.min(l.verge, r.verge), rails: l.rails || r.rails } : undefined;
}

/** The corners of a place, and of each of its sides (west, east, north, south) the two it joins and the side of each it lies on. */
const CORNERS: ReadonlyArray<readonly [number, number]> = [[0, 0], [1, 0], [0, 1], [1, 1]];
const ENDS: ReadonlyArray<readonly [number, number, NetSide, NetSide]> = [[0, 2, 3, 2], [1, 3, 3, 2], [0, 1, 1, 0], [2, 3, 1, 0]];
const DIR: ReadonlyArray<readonly [number, number]> = [[-1, 0], [1, 0], [0, -1], [0, 1]];

/** How far from a corner the platforms of a station reach that lie across who comes there by one of its sides (tiles): there its road ends; 0 where none do. */
function platformsAt(node: NetNode | undefined, side: NetSide): number {
  const across = (node?.arms ?? []).filter((a) => a.side < 2 !== side < 2 && a.seat.level === 'ground' && !a.seat.works.some((w) => workApart(w)) && stripsAcross(a.seat.section).includes('platform'));
  return Math.max(0, ...across.map((a) => a.seat.half));
}

/**
 * The ways of the field wheels go on that end at a corner, as a place beside it has them: where the main roads meet away from every town the corner has no node of its own, and three of them or
 * more are those of the node of a ward (a way goes from ward to ward, and meets others nowhere else).
 */
export function fieldArms(nets: NetsView, cx: number, cy: number, x: number, y: number): RoadNode['arms'] {
  const S = nets.S, ends = (nets.waysNear?.(cx, cy) ?? []).filter((w) => carriageway(w.section) && ![...w.works].some((k) => workApart(k)) && endsAt(w, x * S, y * S));
  return ends.map((w) => ({ net: w.net, side: sideOf(w, x * S, y * S) }));
}

/** The roads of a place (the header): along its four sides, at the bends of its four corners, and the pieces of the ways of the field near it. */
export function placeRoads(nets: NetsView, cx: number, cy: number): { pieces: RoadPiece[]; nodes: RoadNode[] } {
  const S = nets.S, pieces: RoadPiece[] = [], nodes: RoadNode[] = [], onGround = (works: Iterable<number>) => ![...works].some((w) => workApart(w));
  const seats = ([0, 1, 2, 3] as const).map((side) => {
    for (const s of nets.seatsOn(sideBorder(cx, cy, side))) {
      const way = s.level === 'ground' ? carriageway(s.section) : undefined;
      // Off the ground of the place (a viaduct, a tunnel) nothing of the land goes by itself.
      if (way && onGround(s.works)) return { seat: s, way };
    }
    return undefined;
  });
  /** The bends of its corners: a net with a radius that turns where no other road meets it. Of a corner, the side of each arm and the radius. */
  const bends = CORNERS.map(([dx, dy]) => {
    const node = nets.node(cx + dx, cy + dy);
    const arms = (node?.arms ?? []).filter((a) => a.seat.level === 'ground' && carriageway(a.seat.section) && onGround(a.seat.works));
    const met = fieldArms(nets, cx, cy, cx + dx, cy + dy), key = `${cx + dx},${cy + dy}`;
    if (!node && met.length > 2) nodes.push({ key, main: true, ways: met.length, arms: met });
    if (node) {
      const all = [...arms.map((a) => ({ net: a.seat.net, side: a.side })), ...met];
      const ends = all.filter((a) => platformsAt(node, a.side)), on = all.filter((a) => !ends.includes(a));
      nodes.push({ key, main: !!node.master, ways: on.length, arms: on }, ...ends.map((a) => ({ key: `${key}:${a.side}`, main: !!node.master, ways: 1, arms: [a] })));
    }
    if (!node || arms.length !== 2 || (nets.waysNear?.(cx, cy) ?? []).some((w) => endsAt(w, node.x * S, node.y * S))) return undefined;
    const c = node.curves.find((q) => q.radius > 0 && arms.some((a) => a.side === q.arms[0] && (a.seat.net === q.net || a.seat.also === q.net)) && arms.some((a) => a.side === q.arms[1] && (a.seat.net === q.net || a.seat.also === q.net)));
    return c && { x: node.x * S, y: node.y * S, r: c.radius, h: c.arms[0], v: c.arms[1], seat: arms[0].seat };
  });
  const corner = (q: number): [number, number] => [(cx + CORNERS[q][0]) * S, (cy + CORNERS[q][1]) * S];
  const end = (q: number, side: NetSide): RoadEnd => {
    const [x, y] = corner(q), b = bends[q], key = `${x / S},${y / S}`, h = platformsAt(nets.node(x / S, y / S), side);
    if (h) return { key: `${key}:${side}`, x: x + DIR[side][0] * h, y: y + DIR[side][1] * h };
    return b && (b.h === side || b.v === side) ? { key: `${key}:${side}`, x: x + DIR[side][0] * b.r, y: y + DIR[side][1] * b.r } : { key, x, y };
  };
  seats.forEach((got, side) => {
    if (!got) return;
    const { seat, way } = got, [q0, q1, s0, s1] = ENDS[side], b = seat.border;
    const from = end(q0, s0), to = end(q1, s1);
    pieces.push({ id: `b${b.axis}:${b.x},${b.y}`, net: seat.net, ...(way.rails ? { rails: seat.net } : {}), a: from, b: to, line: [[from.x, from.y], [to.x, to.y]], half: way.half, verge: way.verge, wide: seat.half });
  });
  for (const [q, b] of bends.entries()) {
    if (!b) continue;
    const [x, y] = corner(q), way = carriageway(b.seat.section)!, from = end(q, b.h), to = end(q, b.v);
    // Around the centre beside both arms, from the one along x to the one along y.
    const ox = x + DIR[b.h][0] * b.r, oy = y + DIR[b.v][1] * b.r, a0 = Math.atan2(from.y - oy, from.x - ox);
    let da = Math.atan2(to.y - oy, to.x - ox) - a0;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    const n = Math.max(2, Math.ceil((b.r * Math.abs(da)) / BEND));
    const line = Array.from({ length: n + 1 }, (_, k): [number, number] => (k === 0 ? [from.x, from.y] : k === n ? [to.x, to.y] : [ox + b.r * Math.cos(a0 + (da * k) / n), oy + b.r * Math.sin(a0 + (da * k) / n)]));
    pieces.push({ id: `c${x / S},${y / S}`, net: b.seat.net, ...(way.rails ? { rails: b.seat.net } : {}), a: from, b: to, line, half: way.half, verge: way.verge, wide: b.seat.half });
  }
  for (const w of nets.waysNear?.(cx, cy) ?? []) {
    const way = carriageway(w.section);
    if (!way || !onGround(w.works)) continue;
    const g = geomOf(w), n = w.arc ? Math.max(1, Math.ceil(g.len / BEND)) : 1;
    const line = Array.from({ length: n + 1 }, (_, k): [number, number] => ((p) => [p.x, p.y])(curvePoint(w, g, (g.len * k) / n)) as [number, number]);
    const [a, b] = [wayEnd(w.x0, w.y0, S), wayEnd(w.x1, w.y1, S)].map((e, last): RoadEnd => {
      const side = sideOf(w, e.x, e.y), h = e.key.startsWith('w') ? 0 : platformsAt(nets.node(Math.round(e.x / S), Math.round(e.y / S)), side);
      if (!h || h >= lineLength(line) - 1) return e;
      const kept = last ? cutLine(line, lineLength(line) - h)[0] : cutLine(line, h)[1], [x, y] = kept[last ? kept.length - 1 : 0];
      line.splice(0, line.length, ...kept.map(([px, py]): [number, number] => [px, py]));
      return { key: `${e.key}:${side}`, x, y };
    });
    pieces.push({ id: w.id, net: w.net, ...(way.rails ? { rails: w.net } : {}), a, b, line, half: way.half, verge: way.verge, wide: w.half });
  }
  return { pieces, nodes };
}

/** An end of a piece of a way of the field: a corner of the lattice it goes through, or the point it is cut at. */
function wayEnd(x: number, y: number, S: number): RoadEnd {
  const q = (v: number) => Math.round(v * WAY_Q);
  return q(x) % (S * WAY_Q) === 0 && q(y) % (S * WAY_Q) === 0 ? { key: `${Math.round(x / S)},${Math.round(y / S)}`, x, y } : { key: `w${q(x)},${q(y)}`, x, y };
}

/** The side of a corner a piece of a way of the field that ends there comes to it by. */
function sideOf(w: { x0: number; y0: number; x1: number; y1: number }, x: number, y: number): NetSide {
  const first = Math.abs(w.x0 - x) < 1e-6 && Math.abs(w.y0 - y) < 1e-6, dx = (first ? w.x1 : w.x0) - x, dy = (first ? w.y1 : w.y0) - y;
  return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : 0) : dy > 0 ? 3 : 2;
}

const endsAt = (w: { x0: number; y0: number; x1: number; y1: number }, x: number, y: number): boolean => (Math.abs(w.x0 - x) < 1e-6 && Math.abs(w.y0 - y) < 1e-6) || (Math.abs(w.x1 - x) < 1e-6 && Math.abs(w.y1 - y) < 1e-6);

/**
 * Where what stands at the corner of a crossing goes, off the verge of a road that has one (T839): what is wide goes along it, and a post at the first tile past the carriageway would have a bus
 * swing into the other lane at every crossing. `spot`: its tile in a place of `S` a side, which way the carriageways are from it; there as before where the tile behind the verge is not `free`.
 */
export function offVerge(S: number, node: NetNode | undefined, spot: { tile: number; dx: number; dy: number }, free: (tile: number) => boolean): number {
  const verge = (along: (side: NetSide) => boolean): number =>
    Math.max(0, ...(node?.arms ?? []).filter((a) => a.seat.level === 'ground' && along(a.side)).map((a) => ((w) => (w ? w.verge - w.half : 0))(carriageway(a.seat.section))));
  const c = (spot.tile % S) - Math.sign(spot.dx) * verge((side) => side > 1), r = Math.floor(spot.tile / S) - Math.sign(spot.dy) * verge((side) => side < 2), to = r * S + c;
  return to !== spot.tile && c >= 0 && r >= 0 && c < S && r < S && free(to) ? to : spot.tile;
}

/** Whether a stretch is laid all along: every place it goes over is there (`there`, of a tile of the world), on both sides of its middle. */
export function roadLaid(p: RoadPiece, there: (x: number, y: number) => boolean): boolean {
  for (let i = 0; i + 1 < p.line.length; i++) {
    const [ax, ay] = p.line[i], [bx, by] = p.line[i + 1], l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l, ny = (bx - ax) / l;
    for (const t of [0.02, 0.5, 0.98]) for (const side of [-1, 1]) if (!there(Math.floor(ax + (bx - ax) * t + nx * side * 0.75), Math.floor(ay + (by - ay) * t + ny * side * 0.75))) return false;
  }
  return true;
}

/** How far a point is from a stretch of a line. */
export function nearSegment(x: number, y: number, a: readonly [number, number], b: readonly [number, number]): number {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0;
  return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y);
}

// --- Where what carries people along the main roads stops ------------------------------------------------------------------------------

/** The spot of the post of a stop (`Manifest.spot`), and how far from the node of its ward one is looked for along the road (tiles): past the crossing with all of what stops there. */
export const STOP_SPOT = 'road.stop';
export const STOP_ALONG = [10.5, 11.5, 9.5, 12.5, 13.5, 14.5] as const;

/** A stop on a road that leaves a node: the tiles its post may stand on, the best first; which side the carriageway is of it. */
export interface RoadStop {
  net: string;
  at: Array<[number, number]>;
  dx: number;
  dy: number;
}

/** Whether what comes to a corner by another main road goes on along this one: straight on from it, or it is the only other. */
export function lineComes(node: RoadNode, side: NetSide, main: (net: string) => boolean): boolean {
  const others = node.arms.filter((a) => a.side !== side && main(a.net));
  return others.length === 1 || others.some((a) => a.side === (side ^ 1));
}

/**
 * The stops of the main roads at a node (T839): on the right of who goes away from it, the first tile past the verge (the kerb of a sidewalk, where there is one); where the line ends (`lineComes`),
 * of who arrives. `main`: whether a net is a road from ward to ward.
 */
export function stopsOf(node: RoadNode, pieces: readonly RoadPiece[], main: (net: string) => boolean): RoadStop[] {
  const out: RoadStop[] = [];
  for (const p of pieces) {
    if ((p.a.key !== node.key && p.b.key !== node.key) || !main(p.net)) continue;
    const line = p.a.key === node.key ? p.line : [...p.line].reverse(), tiles: Array<[number, number]> = [];
    let dx = 0, dy = 0;
    for (const d of STOP_ALONG) {
      let left = d;
      for (let i = 0; i + 1 < line.length; i++) {
        const [ax, ay] = line[i], ux = line[i + 1][0] - ax, uy = line[i + 1][1] - ay, l = Math.hypot(ux, uy);
        if (left > l) {
          left -= l;
          continue;
        }
        // Its right hand, as every lane's (`besideLine`); of who arrives, the other.
        const hand = lineComes(node, sideOf({ x0: line[0][0], y0: line[0][1], x1: line[1][0], y1: line[1][1] }, line[0][0], line[0][1]), main) ? 1 : -1, rx = (-uy / l) * hand, ry = (ux / l) * hand, off = p.verge + 0.5;
        tiles.push([Math.floor(ax + (ux * left) / l + rx * off), Math.floor(ay + (uy * left) / l + ry * off)]);
        if (tiles.length === 1) (dx = Math.abs(rx) > Math.abs(ry) ? -Math.sign(rx) : 0), (dy = dx ? 0 : -Math.sign(ry));
        break;
      }
    }
    if (tiles.length) out.push({ net: p.net, at: tiles, dx, dy });
  }
  return out;
}
