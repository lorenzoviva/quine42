// The ways of the field (T744, C22 of the chain of docs/design/catena-delle-scale.md §§ 6.3, 6.5; docs/design/reti-su-piu-blocchi.md §§ 5.1,
// 5.3, 6.1; the author's decision `D/fuori-griglia` of 15/12: A; ADR-0413): out of town a high road or a railway leaves the borders of the
// places and runs **on the field**, tile by tile where the ground lets it, on straights of eight directions joined by wide arcs. In town,
// and around the node of every ward, it stays on the borders (`worldnet.ts`): a way of the field starts at a corner of four places, along
// the border it leaves, and ends at another, along the border it joins.
//
// - A **way** is a line of the world: straights and arcs of a circle (`WAY_RADIUS` tiles: never an elbow), each tangent to the next. It
//   is looked for on a lattice of cells (`traceWay`: the cheapest by length, by what the ground climbs beyond the slope of the net, by the
//   water it bridges), through what is open to it and nothing else.
// - It is cut where it crosses the sides of the places (`cutWay`): a **piece** (`WayPiece`) lies in one place, or along the border of
//   two. A piece is a function of its geometry alone: whoever derives it has the same, so two places that share one agree on it.
// - A place **carves** the pieces near it into its tiles (`wayRaster`): every tile whose middle lies within half the section of the line
//   is of the way, its strip by its distance from the line, its level the profile's where the line passes nearest. The rule is of the
//   world, not of the place: the tiles of two places meet on their side because both read the same line.
//
// Pure: geometry in tiles of the world, in a fixed point of `WAY_Q` a tile (what a plan signs and the wire carries reads back the same
// number). Nothing here knows a net: who traces the ways of the kinds of a world, with their profile and their works, is `worldnet.ts`.

import type { Strip } from './worldnet';

/** The fixed point of the geometry of a way: so many parts a tile. */
export const WAY_Q = 256;
/** The radius of the wide arcs of a way, in tiles: twice the least a rail turns on (`NET_LIMITS.rail`); and of its tight ones, where the land leaves no room for more: that least. */
export const WAY_RADIUS = 12;
export const WAY_TIGHT = 6;
/** Tiles a side of the cell a way is looked for on, where a place is a whole number of them (a sixth of a place of 18). */
export const WAY_CELL = 3;
/** The ceilings of the ways (rule 7): pieces a place carves, tiles a piece is long, the radius an arc may have, cells a search opens. */
export const WAY_LIMITS = { pieces: 48, len: 40, radius: [4, 64] as const, opened: 60_000 } as const;

/** What a tile is to a way that looks for its line: land, water (a bridge), shut (what it may not cross). */
export const WAY_LAND = 0, WAY_WATER = 1, WAY_SHUT = 2;

/** The eight ways a way runs: east, south-east, south, … (y grows southward), as steps of the lattice. */
const DIRS: ReadonlyArray<readonly [number, number]> = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const R2 = Math.SQRT1_2;
/** The way a heading points, a unit. */
const unit = (h: number): readonly [number, number] => {
  const [x, y] = DIRS[((h % 8) + 8) % 8];
  return x && y ? [x * R2, y * R2] : [x, y];
};

const q = (v: number): number => Math.round(v * WAY_Q) / WAY_Q;

/** A straight or an arc of a way, in tiles of the world. */
export interface WayCurve {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** An arc: its centre, and the way it turns (1: from east toward south, the angle from the centre grows; -1 the other way). */
  arc?: { ox: number; oy: number; turn: 1 | -1 };
}

/** What a curve is as a line: how long, and for an arc its radius, the angle of its first point from the centre and how far it turns. */
export interface CurveGeom {
  len: number;
  r: number;
  a0: number;
  da: number;
}

/** The geometry of a curve from its points alone: the same for whoever reads the same numbers. */
export function geomOf(c: WayCurve): CurveGeom {
  if (!c.arc) return { len: Math.hypot(c.x1 - c.x0, c.y1 - c.y0), r: 0, a0: 0, da: 0 };
  const { ox, oy, turn } = c.arc;
  const r = (Math.hypot(c.x0 - ox, c.y0 - oy) + Math.hypot(c.x1 - ox, c.y1 - oy)) / 2;
  const a0 = Math.atan2(c.y0 - oy, c.x0 - ox);
  let da = Math.atan2(c.y1 - oy, c.x1 - ox) - a0;
  if (turn > 0) while (da <= 0) da += 2 * Math.PI;
  else while (da >= 0) da -= 2 * Math.PI;
  return { len: r * Math.abs(da), r, a0, da };
}

/** A point of a curve `s` tiles from its first, and the way the curve runs there (a unit). */
export function curvePoint(c: WayCurve, g: CurveGeom, s: number): { x: number; y: number; tx: number; ty: number } {
  const u = Math.min(g.len, Math.max(0, Number.isFinite(s) ? s : 0));
  if (!c.arc) {
    const tx = g.len ? (c.x1 - c.x0) / g.len : 1, ty = g.len ? (c.y1 - c.y0) / g.len : 0;
    return { x: c.x0 + tx * u, y: c.y0 + ty * u, tx, ty };
  }
  const a = g.a0 + (g.len ? (g.da * u) / g.len : 0), turn = Math.sign(g.da);
  return { x: c.arc.ox + g.r * Math.cos(a), y: c.arc.oy + g.r * Math.sin(a), tx: -turn * Math.sin(a), ty: turn * Math.cos(a) };
}

/** The point of a curve nearest a point of the world: how far along the curve, how far from it. */
export function curveProject(c: WayCurve, g: CurveGeom, x: number, y: number): { s: number; d: number } {
  if (!c.arc) {
    const s = g.len ? Math.min(g.len, Math.max(0, ((x - c.x0) * (c.x1 - c.x0) + (y - c.y0) * (c.y1 - c.y0)) / g.len)) : 0;
    const tx = g.len ? (c.x1 - c.x0) / g.len : 0, ty = g.len ? (c.y1 - c.y0) / g.len : 0;
    return { s, d: Math.hypot(x - c.x0 - tx * s, y - c.y0 - ty * s) };
  }
  let rel = Math.atan2(y - c.arc.oy, x - c.arc.ox) - g.a0;
  while (rel > Math.PI) rel -= 2 * Math.PI;
  while (rel <= -Math.PI) rel += 2 * Math.PI;
  const along = rel * Math.sign(g.da), sweep = Math.abs(g.da);
  if (along >= 0 && along <= sweep) return { s: (along / sweep) * g.len, d: Math.abs(Math.hypot(x - c.arc.ox, y - c.arc.oy) - g.r) };
  const d0 = Math.hypot(x - c.x0, y - c.y0), d1 = Math.hypot(x - c.x1, y - c.y1);
  return d0 <= d1 ? { s: 0, d: d0 } : { s: g.len, d: d1 };
}

// --- The search of a way -----------------------------------------------------------------------------------------------------------

/**
 * What a way is looked for on: a rectangle of tiles of the world (`x0`, `y0`, `w` × `h`), and of each its level, what it is (`WAY_LAND`,
 * `WAY_WATER`, `WAY_SHUT`), and what crossing it costs more than its length (a tile near a town, near the edge of what is open).
 */
export interface WayField {
  x0: number;
  y0: number;
  w: number;
  h: number;
  level: Int16Array;
  kind: Uint8Array;
  cost: Uint8Array;
}

/** An end of a way: a point of the lattice (tiles of the world) and the heading there (0 east, 2 south, 4 west, 6 north). */
export interface WayEnd {
  x: number;
  y: number;
  h: number;
}

/** What the search of a way is asked. */
export interface WayAsk {
  from: WayEnd;
  to: WayEnd;
  /** Tiles a side of the cell of the lattice: both ends are points of it. */
  cell: number;
  /** The cells the way goes straight for from its first end and into its last (one at least): the seats it leaves and joins lie along a border. */
  lead: number;
  /** The headings the way may take (a mask, bit `h`): a way that goes east never turns back west. */
  headings: number;
  /** The steepest the net goes, in levels a tile: what the ground climbs beyond it is paid for. */
  slope: number;
  /** The least radius the net turns on, in tiles: a tight arc is taken only where it is as wide. */
  radius: number;
}

/** Shuts the water a way would not bridge: a tile of water farther than `reach` tiles (a king's move) from every tile that is not. */
export function shutWideWater(f: WayField, reach: number): void {
  const { w, h } = f;
  const far = Math.max(1, Math.floor(reach));
  const d = new Uint16Array(w * h);
  // The distance of every tile of water from the nearest tile that is not (two sweeps, a king's move a step); the rim of the field counts as land.
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (f.kind[i] !== WAY_WATER) continue;
      let best = 0xffff;
      if (x === 0 || y === 0) best = 1;
      else best = Math.min(d[i - 1], d[i - w], d[i - w - 1], x + 1 < w ? d[i - w + 1] : 0) + 1;
      d[i] = Math.min(best, 0xffff);
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (f.kind[i] !== WAY_WATER) continue;
      const best = x === w - 1 || y === h - 1 ? 1 : Math.min(d[i + 1], d[i + w], d[i + w + 1], x > 0 ? d[i + w - 1] : 0) + 1;
      if (best < d[i]) d[i] = best;
    }
  for (let i = 0; i < w * h; i++) if (f.kind[i] === WAY_WATER && d[i] > far) f.kind[i] = WAY_SHUT;
}

/** The straight before the arc of a turn and the one after it, for a cell and a radius: the turn of an eighth lands two cells on and one aside. */
function turnLegs(cell: number, r: number): { a: number; b: number } {
  return { a: cell - (Math.SQRT2 - 1) * r, b: (cell - (1 - R2) * r) / R2 };
}

/** The widest radius a turn of an eighth has on a lattice of cells: its two straights are not behind its arc. */
export const turnRoom = (cell: number): number => Math.floor(cell / (Math.SQRT2 - 1));

/**
 * The curves of a move of the lattice from a point: a step straight on (`cell` tiles), or a turn of an eighth (`t` 1 toward the south of
 * east, -1 the other way) of radius `r` that lands two cells on and one aside.
 */
function moveCurves(x: number, y: number, h: number, t: -1 | 0 | 1, cell: number, r = 0): { curves: WayCurve[]; ex: number; ey: number } {
  const [dx, dy] = DIRS[h];
  if (t === 0) return { curves: [{ x0: x, y0: y, x1: x + dx * cell, y1: y + dy * cell }], ex: x + dx * cell, ey: y + dy * cell };
  const { a, b } = turnLegs(cell, r);
  const nh = (h + t + 8) % 8;
  // An axis heading goes its first straight, turns, and goes the diagonal one; a diagonal heading the other way round.
  const first = h % 2 === 0 ? a : b, last = h % 2 === 0 ? b : a;
  const [ux, uy] = unit(h), [vx, vy] = unit(nh), [nx, ny] = unit(h + 2 * t);
  const p1x = x + ux * first, p1y = y + uy * first;
  const ox = p1x + nx * r, oy = p1y + ny * r;
  // The arc ends where the radius from the centre is square to the new heading, on the side it came from.
  const [mx, my] = unit(nh + 2 * t);
  const p2x = ox - mx * r, p2y = oy - my * r;
  const ex = p2x + vx * last, ey = p2y + vy * last;
  const curves: WayCurve[] = [];
  if (first > 1e-6) curves.push({ x0: x, y0: y, x1: p1x, y1: p1y });
  curves.push({ x0: p1x, y0: p1y, x1: p2x, y1: p2y, arc: { ox, oy, turn: t } });
  if (last > 1e-6) curves.push({ x0: p2x, y0: p2y, x1: ex, y1: ey });
  return { curves, ex: Math.round(ex), ey: Math.round(ey) };
}

/** A small heap of the open states of a search: the least first, the first pushed among equals. */
class Heap {
  private keys: number[] = [];
  private vals: number[] = [];
  get size(): number {
    return this.keys.length;
  }
  push(key: number, val: number): void {
    const k = this.keys, v = this.vals;
    let i = k.length;
    k.push(key);
    v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p];
      v[i] = v[p];
      i = p;
    }
    k[i] = key;
    v[i] = val;
  }
  pop(): number {
    const k = this.keys, v = this.vals;
    const top = v[0];
    const key = k.pop()!, val = v.pop()!;
    const n = k.length;
    if (n) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && k[c + 1] < k[c]) c++;
        if (k[c] >= key) break;
        k[i] = k[c];
        v[i] = v[c];
        i = c;
      }
      k[i] = key;
      v[i] = val;
    }
    return top;
  }
}

/** What the ground costs a way beyond its length: a level climbed beyond the slope, a tile of water bridged; and a tight turn, where a wide one would do. */
const CLIMB_COST = 3, WATER_COST = 4, TIGHT_COST = 3;

/** The moves of a search from a state: straight on, a wide turn either way, a tight one either way. */
const MOVES: ReadonlyArray<{ t: -1 | 0 | 1; wide: boolean }> = [{ t: 0, wide: false }, { t: -1, wide: true }, { t: 1, wide: true }, { t: -1, wide: false }, { t: 1, wide: false }];

/**
 * The way from an end to another on a field (the header): the cheapest line of straights along the eight headings and of arcs of an eighth
 * of a circle between them, on the lattice of cells; it leaves its first end and reaches its last straight for a cell (the seat it joins
 * there lies along a border), and never passes a tile that is shut nor leaves the field. Its curves one after the other, each tangent to
 * the next; undefined where there is none. A function of what it is asked and of the field alone.
 */
export function traceWay(ask: WayAsk, f: WayField): WayCurve[] | undefined {
  const g = ask.cell;
  if (!Number.isInteger(g) || g < 3 || [ask.from.x, ask.from.y, ask.to.x, ask.to.y].some((v) => !Number.isInteger(v) || ((v % g) + g) % g !== 0)) return undefined;
  const lx0 = Math.ceil(f.x0 / g), ly0 = Math.ceil(f.y0 / g), lx1 = Math.floor((f.x0 + f.w) / g), ly1 = Math.floor((f.y0 + f.h) / g);
  const W = lx1 - lx0 + 1, H = ly1 - ly0 + 1;
  if (W < 1 || H < 1 || W * H * 8 > 4_000_000) return undefined;
  const allowed = (h: number) => ((ask.headings >> h) & 1) === 1;
  const inside = (lx: number, ly: number) => lx >= lx0 && ly >= ly0 && lx <= lx1 && ly <= ly1;
  const key = (lx: number, ly: number, h: number) => ((ly - ly0) * W + (lx - lx0)) * 8 + h;
  /** What going along some curves costs, tile by tile; Infinity where a tile is shut or off the field. */
  const costOf = (curves: readonly WayCurve[]): number => {
    let cost = 0, last: number | undefined;
    for (const c of curves) {
      const geom = geomOf(c);
      const n = Math.max(1, Math.ceil(geom.len));
      const ds = geom.len / n;
      for (let k = 0; k < n; k++) {
        const p = curvePoint(c, geom, (k + 0.5) * ds);
        const tx = Math.floor(p.x) - f.x0, ty = Math.floor(p.y) - f.y0;
        if (tx < 0 || ty < 0 || tx >= f.w || ty >= f.h) return Infinity;
        const i = ty * f.w + tx;
        if (f.kind[i] === WAY_SHUT) return Infinity;
        const lv = f.level[i];
        cost += ds * (1 + (f.kind[i] === WAY_WATER ? WATER_COST : 0) + f.cost[i] / 16);
        if (last !== undefined) cost += CLIMB_COST * Math.max(0, Math.abs(lv - last) - ask.slope * ds);
        last = lv;
      }
    }
    return cost;
  };
  // The leads: a cell straight on from the first end, a cell straight into the last.
  const [fx, fy] = DIRS[ask.from.h], [tx, ty] = DIRS[ask.to.h];
  if (!allowed(ask.from.h) || !allowed(ask.to.h) || ask.from.h % 2 || ask.to.h % 2) return undefined;
  const n = Number.isInteger(ask.lead) && ask.lead >= 1 ? Math.min(ask.lead, 6) : 1;
  const lead = moveCurves(ask.from.x, ask.from.y, ask.from.h, 0, g * n), tail = moveCurves(ask.to.x - tx * g * n, ask.to.y - ty * g * n, ask.to.h, 0, g * n);
  const leadCost = costOf(lead.curves), tailCost = costOf(tail.curves);
  if (!Number.isFinite(leadCost) || !Number.isFinite(tailCost)) return undefined;
  const sx = ask.from.x / g + fx * n, sy = ask.from.y / g + fy * n, ex = ask.to.x / g - tx * n, ey = ask.to.y / g - ty * n;
  if (!inside(sx, sy) || !inside(ex, ey)) return undefined;
  const start = key(sx, sy, ask.from.h), goal = key(ex, ey, ask.to.h);
  // The turns of the lattice: wide (two cells its unit), and tight where the net turns on so little and a cell leaves it the room.
  const wideR = Math.min(WAY_RADIUS, turnRoom(2 * g)), tightR = Math.max(WAY_TIGHT, Math.ceil(ask.radius));
  const tight = tightR <= turnRoom(g) && tightR < wideR;
  const moveOf = (x: number, y: number, h: number, m: number) => {
    const mv = MOVES[m];
    return mv.t === 0 ? moveCurves(x, y, h, 0, g) : mv.wide ? moveCurves(x, y, h, mv.t, 2 * g, wideR) : moveCurves(x, y, h, mv.t, g, tightR);
  };
  if (wideR < ask.radius) return undefined;
  const best = new Map<number, number>([[start, 0]]);
  const came = new Map<number, { from: number; m: number }>();
  const done = new Set<number>();
  const heap = new Heap();
  // The states of a heap are numbered as they are pushed: a tie is the first pushed.
  const states: number[] = [];
  const push = (state: number, cost: number, lx: number, ly: number) => {
    const hx = (ex - lx) * g, hy = (ey - ly) * g;
    states.push(state);
    // The least whole first, in parts of a tile; of two as much, the first pushed.
    heap.push(Math.round((cost + Math.hypot(hx, hy)) * 1024) * 2_097_152 + (states.length - 1), states.length - 1);
  };
  push(start, 0, sx, sy);
  let opened = 0;
  let found = false;
  while (heap.size) {
    const state = states[heap.pop()];
    if (done.has(state)) continue;
    done.add(state);
    if (state === goal) {
      found = true;
      break;
    }
    if (++opened > WAY_LIMITS.opened) return undefined;
    const h = state % 8, cellIndex = (state - h) / 8;
    const lx = (cellIndex % W) + lx0, ly = Math.floor(cellIndex / W) + ly0;
    const cost = best.get(state)!;
    for (let m = 0; m < MOVES.length; m++) {
      const mv = MOVES[m];
      if (mv.t !== 0 && !mv.wide && !tight) continue;
      const nh = (h + mv.t + 8) % 8;
      if (!allowed(nh)) continue;
      const move = moveOf(lx * g, ly * g, h, m);
      const nx = move.ex / g, ny = move.ey / g;
      if (!Number.isInteger(nx) || !Number.isInteger(ny) || !inside(nx, ny)) continue;
      const next = key(nx, ny, nh);
      if (done.has(next)) continue;
      const c = costOf(move.curves);
      if (!Number.isFinite(c)) continue;
      const total = cost + c + (mv.t !== 0 && !mv.wide ? TIGHT_COST : 0);
      if (total < (best.get(next) ?? Infinity) - 1e-9) {
        best.set(next, total);
        came.set(next, { from: state, m });
        push(next, total, nx, ny);
      }
    }
  }
  if (!found) return undefined;
  const moves: Array<{ state: number; m: number }> = [];
  for (let s = goal; s !== start; ) {
    const step = came.get(s)!;
    moves.push({ state: step.from, m: step.m });
    s = step.from;
  }
  moves.reverse();
  const out: WayCurve[] = [...lead.curves];
  for (const m of moves) {
    const h = m.state % 8, cellIndex = (m.state - h) / 8;
    out.push(...moveOf(((cellIndex % W) + lx0) * g, (Math.floor(cellIndex / W) + ly0) * g, h, m.m).curves);
  }
  out.push(...tail.curves);
  return joinCurves(out);
}

/** Curves one after the other with their points in the fixed point, and two straights along one line made one. */
export function joinCurves(curves: readonly WayCurve[]): WayCurve[] {
  const out: WayCurve[] = [];
  for (const c of curves) {
    const n: WayCurve = { x0: q(c.x0), y0: q(c.y0), x1: q(c.x1), y1: q(c.y1), ...(c.arc ? { arc: { ox: q(c.arc.ox), oy: q(c.arc.oy), turn: c.arc.turn } } : {}) };
    const last = out[out.length - 1];
    // Each begins where the one before ends: the same number, whatever the rounding of the two.
    if (last) (n.x0 = last.x1), (n.y0 = last.y1);
    if (!n.arc && Math.hypot(n.x1 - n.x0, n.y1 - n.y0) < 1 / 32) continue;
    if (last && !last.arc && !n.arc) {
      const ax = last.x1 - last.x0, ay = last.y1 - last.y0, bx = n.x1 - n.x0, by = n.y1 - n.y0;
      if (Math.abs(ax * by - ay * bx) < 1e-6 * Math.hypot(ax, ay) * Math.hypot(bx, by) + 1e-9 && ax * bx + ay * by > 0) {
        last.x1 = n.x1;
        last.y1 = n.y1;
        continue;
      }
    }
    out.push(n);
  }
  return out;
}

/**
 * A way cut where it crosses the sides of the places (`S` tiles a side): each piece lies in one place, or along the border of two (a
 * straight along a side is cut only at the corners). The same pieces whoever cuts the same way; every cut on a side has that
 * coordinate whole.
 */
export function cutWay(curves: readonly WayCurve[], S: number): WayCurve[] {
  const out: WayCurve[] = [];
  const lines = (lo: number, hi: number): number[] => {
    const list: number[] = [];
    for (let k = Math.ceil(Math.min(lo, hi) / S); k * S <= Math.max(lo, hi); k++) list.push(k * S);
    return list;
  };
  for (const c of curves) {
    const g = geomOf(c);
    // Where along it the curve crosses a line of the lattice of the places: at each, the coordinate that is whole.
    const cuts: Array<{ s: number; x?: number; y?: number }> = [];
    if (!c.arc) {
      const dx = c.x1 - c.x0, dy = c.y1 - c.y0;
      if (Math.abs(dx) > 1e-9) for (const X of lines(c.x0, c.x1)) cuts.push({ s: ((X - c.x0) / dx) * g.len, x: X });
      if (Math.abs(dy) > 1e-9) for (const Y of lines(c.y0, c.y1)) cuts.push({ s: ((Y - c.y0) / dy) * g.len, y: Y });
    } else {
      const { ox, oy } = c.arc;
      const at = (a: number): number | undefined => {
        let rel = a - g.a0;
        while (rel > Math.PI) rel -= 2 * Math.PI;
        while (rel <= -Math.PI) rel += 2 * Math.PI;
        const along = rel * Math.sign(g.da);
        return along > 0 && along < Math.abs(g.da) ? (along / Math.abs(g.da)) * g.len : undefined;
      };
      for (const X of lines(ox - g.r, ox + g.r)) {
        const u = (X - ox) / g.r;
        if (Math.abs(u) > 1) continue;
        for (const a of [Math.acos(u), -Math.acos(u)]) {
          const s = at(a);
          if (s !== undefined) cuts.push({ s, x: X });
        }
      }
      for (const Y of lines(oy - g.r, oy + g.r)) {
        const u = (Y - oy) / g.r;
        if (Math.abs(u) > 1) continue;
        for (const a of [Math.asin(u), Math.PI - Math.asin(u)]) {
          const s = at(a);
          if (s !== undefined) cuts.push({ s, y: Y });
        }
      }
    }
    cuts.sort((a, b) => a.s - b.s);
    let px = c.x0, py = c.y0, ps = 0;
    const piece = (x: number, y: number) => {
      const n: WayCurve = { x0: px, y0: py, x1: x, y1: y, ...(c.arc ? { arc: { ...c.arc } } : {}) };
      if (Math.hypot(x - px, y - py) >= 1 / 32) (out.push(n), (px = x), (py = y));
    };
    for (const cut of cuts) {
      if (cut.s - ps < 1 / 32 || g.len - cut.s < 1 / 32) continue;
      const p = curvePoint(c, g, cut.s);
      piece(cut.x ?? q(p.x), cut.y ?? q(p.y));
      ps = cut.s;
    }
    piece(c.x1, c.y1);
    // Whatever was too short to be a piece of its own ends where the curve does.
    const last = out[out.length - 1];
    if (last) (last.x1 = c.x1), (last.y1 = c.y1);
  }
  return out;
}

// --- The pieces of a way on the places ---------------------------------------------------------------------------------------------

/** What an end of a piece is: a point of its way (0), or the corner of four places where the way leaves or joins a seat along x (1) or along y (2). */
export type WayJoint = 0 | 1 | 2;

/** A piece of a way of a net (the header): its line, and along it, tile by tile from its first point, the level of the seat and what it asks of the ground. */
export interface WayPiece extends WayCurve {
  id: string;
  net: string;
  /** The line of its net it is of, and the span of that line: `i,j,d`. */
  line: string;
  span: string;
  section: readonly Strip[];
  /** Tiles a side of its section. */
  half: number;
  /** How far along its way its first point is, in tiles. */
  at: number;
  len: number;
  levels: number[];
  works: number[];
  ends: readonly [WayJoint, WayJoint];
}

/** The name of a piece: its geometry in the fixed point. Two that are the same line are the same piece. */
export function wayId(c: WayCurve): string {
  const n = (v: number) => Math.round(v * WAY_Q);
  return `w${n(c.x0)},${n(c.y0)}:${n(c.x1)},${n(c.y1)}${c.arc ? `:${n(c.arc.ox)},${n(c.arc.oy)},${c.arc.turn > 0 ? 1 : 0}` : ''}`;
}

/** How near the square of a place (`S` tiles a side, its first tile at `X`, `Y`) a curve comes: the least distance of its points from the square. */
export function curveReach(c: WayCurve, X: number, Y: number, S: number): number {
  const g = geomOf(c);
  const n = Math.max(1, Math.ceil(g.len * 2));
  let best = Infinity;
  for (let k = 0; k <= n; k++) {
    const p = curvePoint(c, g, (k * g.len) / n);
    const dx = Math.max(X - p.x, 0, p.x - (X + S)), dy = Math.max(Y - p.y, 0, p.y - (Y + S));
    const d = Math.hypot(dx, dy);
    if (d < best) best = d;
  }
  return best;
}

/** How far from the square of a place a piece is still its own: the widest half a section has, and a tile. */
export const WAY_REACH = 7;

/** A tile of a place a way holds: which of the pieces, how far from its line, how far along it. */
export interface WayTile {
  piece: number;
  d: number;
  s: number;
}

/**
 * The tiles of a place (its first at `X`, `Y`, `S` a side) the pieces of the ways hold (the header): for each, the piece whose line passes
 * nearest its middle, within half its section; of two as near, the one whose name comes first. Row by row; undefined where no way holds
 * the tile. The same for whoever has the same pieces, in whatever order.
 */
export function wayRaster(pieces: readonly WayPiece[], X: number, Y: number, S: number): Array<WayTile | undefined> {
  const out: Array<WayTile | undefined> = new Array(S * S).fill(undefined);
  pieces.forEach((p, k) => {
    const g = geomOf(p);
    const pad = p.half + (p.arc ? g.r * 0.08 + 1 : 0) + 1;
    const c0 = Math.max(0, Math.floor(Math.min(p.x0, p.x1) - pad - X)), c1 = Math.min(S - 1, Math.ceil(Math.max(p.x0, p.x1) + pad - X));
    const r0 = Math.max(0, Math.floor(Math.min(p.y0, p.y1) - pad - Y)), r1 = Math.min(S - 1, Math.ceil(Math.max(p.y0, p.y1) + pad - Y));
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        const at = curveProject(p, g, X + c + 0.5, Y + r + 0.5);
        if (at.d >= p.half) continue;
        const i = r * S + c;
        const had = out[i];
        if (had && (had.d < at.d - 1e-9 || (Math.abs(had.d - at.d) <= 1e-9 && pieces[had.piece].id <= p.id))) continue;
        out[i] = { piece: k, d: at.d, s: at.s };
      }
  });
  return out;
}
