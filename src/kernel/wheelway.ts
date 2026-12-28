// The way of what rolls by itself (T839, ADR-0461): the course a vehicle of the land follows along a way of the nets (`world.net_drive`), as whoever drives it would. A line of the roads and how
// far to its right one keeps come in; the course goes out, pose by pose, once: on curves no tighter than its wheels take, round what stands in its lane, back the other way where there is
// room to come about. Following it costs a tick next to nothing; only what moves is looked for as one goes (wheelrides.ts).
//
// The axle of the vehicle runs on the line and its bow points along it, as `landStep` has it (wheels.ts): its bow swings out of a curve and its tail cuts it. Pure functions: whether a hull
// stands at a pose is asked of the kernel (`Clear`). A course may take some milliseconds: it is a plan made a little at a time (`Plan`), a slice a tick.

import { turnBetween, VEHICLE_LIMITS, type VehiclePose, type VehicleSpec } from './vehicle';
import { WHEELS } from './wheels';

/** What goes along a way: how long and how wide its hull is, how far behind its middle the axle that follows is, the radius of its tightest curve (tiles). */
export interface Roller {
  length: number;
  width: number;
  axle: number;
  tight: number;
}

/** Whether a hull stands at a pose, a hair larger all round (`grow`, tiles). */
export type Clear = (x: number, y: number, heading: number, grow: number) => boolean;

/** What a tile is to wheels: open, shut (a wall, a water, no ground at all), or with something standing in a part of it. */
export type TileOpen = 'open' | 'shut' | 'part';

/** Something made a little at a time: whoever makes it may stop where it yields, and go on at the next tick. */
export type Plan<T> = Generator<undefined, T, void>;

/** A plan made all at once. */
export function made<T>(plan: Plan<T>): T {
  for (;;) {
    const step = plan.next();
    if (step.done) return step.value;
  }
}

/**
 * Whether a hull stands at a pose, asked many times around one place (`Clear`): each tile is asked of the world once, and of those with something in them an eighth of a tile at a time. `rim`: the
 * points of the hull that meet something first (`hullRim`); then what is under it, that they went by. After `most` poses it says no: whoever looks for a way has looked enough.
 */
export function clearing(rim: Float64Array, tile: (col: number, row: number) => TileOpen, solid: (x: number, y: number) => boolean, most: number = COURSE.poses): Clear {
  const tiles = new Map<number, 0 | 1 | Int8Array>(), larger = new Map<number, Float64Array>(), N = 8;
  let left = most, lastKey = NaN, last: 0 | 1 | Int8Array = 0;
  const read = (col: number, row: number): 0 | 1 | Int8Array => {
    const key = col * 4194304 + row;
    if (key === lastKey) return last;
    let t = tiles.get(key);
    if (t === undefined) {
      const is = tile(col, row);
      tiles.set(key, (t = is === 'open' ? 1 : is === 'shut' ? 0 : new Int8Array(N * N)));
    }
    (lastKey = key), (last = t);
    return t;
  };
  /** Whether an eighth of a tile with something in it is taken, looked at once. */
  const held = (t: Int8Array, col: number, row: number, k: number): boolean => (t[k] || (t[k] = solid(col + ((k % N) + 0.5) / N, row + (Math.floor(k / N) + 0.5) / N) ? -1 : 1)) < 0;
  const at = (x: number, y: number): boolean => {
    const col = Math.floor(x), row = Math.floor(y), t = read(col, row);
    return typeof t === 'number' ? t === 1 : !held(t, col, row, Math.floor((x - col) * N) + Math.floor((y - row) * N) * N);
  };
  // Its box, and points of it that miss no tile under it: a lamp the rim went by on both sides of would be under it.
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < rim.length; i += 2) (x0 = Math.min(x0, rim[i])), (x1 = Math.max(x1, rim[i])), (y0 = Math.min(y0, rim[i + 1])), (y1 = Math.max(y1, rim[i + 1]));
  const [nx, ny] = [x1 - x0, y1 - y0].map((v) => Math.max(1, Math.ceil(v / 0.6))), inner = new Float64Array(2 * nx * ny);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) (inner[2 * (i * ny + j)] = x0 + ((i + 0.5) * (x1 - x0)) / nx), (inner[2 * (i * ny + j) + 1] = y0 + ((j + 0.5) * (y1 - y0)) / ny);
  return (x, y, heading, grow) => {
    if (left-- <= 0) return false;
    let pts = larger.get(grow);
    if (!pts) larger.set(grow, (pts = Float64Array.from(rim, (v) => v + Math.sign(v) * grow)));
    const c = Math.cos(heading), s = Math.sin(heading);
    for (let i = 0; i < pts.length; i += 2) if (!at(x + pts[i] * c + pts[i + 1] * s, y - pts[i] * s + pts[i + 1] * c)) return false;
    let was = NaN;
    for (let i = 0; i < inner.length; i += 2) {
      const col = Math.floor(x + inner[i] * c + inner[i + 1] * s), row = Math.floor(y - inner[i] * s + inner[i + 1] * c), key = col * 4194304 + row;
      if (key === was) continue;
      was = key;
      const t = read(col, row);
      if (t === 1) continue;
      if (t === 0) return false;
      for (let k = 0; k < N * N; k++) {
        if (t[k] > 0) continue;
        const dx = col + ((k % N) + 0.5) / N - x, dy = row + (Math.floor(k / N) + 0.5) / N - y, lx = dx * c - dy * s, ly = dx * s + dy * c;
        if (lx > x0 && lx < x1 && ly > y0 && ly < y1 && held(t, col, row, k)) return false;
      }
    }
    return true;
  };
}

export type Point = readonly [number, number];

/** A course: where its middle is and where its bow points at every step of its axle, how fast it goes there at the most, where it goes astern. */
export interface Course {
  /** x, y and heading, one after the other, a step every `COURSE.step` tiles. */
  at: Float64Array;
  /** The most it goes at each step (tiles a second), for its curves and for those after it. */
  most: Float64Array;
  /** 1 where it goes astern. */
  back: Uint8Array;
  /** How long it is, in tiles of its axle's way. */
  len: number;
}

/**
 * The numbers of a course: how finely it is made (`step`) and its line looked at (`look`, tiles), how far aside of its lane it goes round something (`aside`) and how much for each tile on, rather gently (`slant`; `gentle`, where it makes way for another), what a
 * place over the sidewalk costs it (`kerb`, against a tile aside of its lane) and one in the way of who comes toward it (`other`), how much wider than its hull it looks for room (`room`; `hair`, what the eighths of a tile may hide), the shortest stretch of a line that is one (`near`), how round it takes a
 * corner, one try after another (`wide`, against its tightest curve: a wider one swings its bow out less, and begins sooner), how many times its way aside is smoothed
 * (`hand`), how much nearer it looks where that is not close enough to it (`eyes`), how much of the hold of its wheels it takes in a curve (`ease`), how it brakes for one (`brake`, tiles a second squared); how many poses are tried for one (`poses`) and how many
 * between two rests (`slice`); how far back from the end of its way a vehicle comes about, how finely that is looked for (`about`, `every`), and the turns of its bow each part of a turn in
 * three takes (`thirds`, radians).
 */
export const COURSE = {
  step: 0.25,
  look: [0.4, 0.21, 1.2],
  aside: 2.8,
  slant: [0.2, 0.42],
  gentle: 0.1,
  kerb: 0.5,
  other: 4,
  room: [0.12, 0.25],
  hair: 0.06,
  near: 0.4,
  wide: [1.35, 2.2, 3.4, 1],
  hand: 14,
  eyes: 0.45,
  ease: 0.55,
  brake: 3,
  poses: 20_000,
  slice: 48,
  about: 64,
  every: 4,
  thirds: [[1.05, 1.05], [0.8, 1.3], [1.3, 0.8], [1.3, 1.05]],
} as const;

const TAU = 2 * Math.PI;
const mod = (a: number): number => ((a % TAU) + TAU) % TAU;

// --- The line ------------------------------------------------------------------------------------------------------------------------

/** How far apart the places of a line are looked at, for what turns so tight: it goes aside no faster than it steers. */
const lookOf = (r: Pick<Roller, 'tight'>): number => Math.max(COURSE.look[0], Math.min(COURSE.look[2], COURSE.look[1] * r.tight));

/** The points of a line without those it does not need: one on top of another, one on the straight between its neighbours. Its two ends stay. */
export function plainLine(line: readonly Point[]): Point[] {
  const out: Point[] = [], n = line.length;
  for (let i = 0; i < n; i++) {
    const p = line[i], near = out.length ? Math.hypot(p[0] - out[out.length - 1][0], p[1] - out[out.length - 1][1]) : Infinity;
    // A bend drawn point by point is cut anywhere: a stretch shorter than a step of it is no corner.
    if (near < (i < n - 1 ? COURSE.near : 1e-3)) continue;
    if (near < COURSE.near && out.length > 1) out.pop();
    const a = out[out.length - 1];
    const b = out[out.length - 2];
    if (a && b) {
      const ux = a[0] - b[0], uy = a[1] - b[1], vx = p[0] - a[0], vy = p[1] - a[1];
      if (Math.abs(ux * vy - uy * vx) < 1e-6 * Math.hypot(ux, uy) * Math.hypot(vx, vy) + 1e-9 && ux * vx + uy * vy > 0) out.pop();
    }
    out.push(p);
  }
  return out;
}

/** A line kept so far to its right (negative: to its left): each of its stretches beside itself, joined where they meet. */
export function besideLine(line: readonly Point[], lane: number): Point[] {
  const p = plainLine(line), n = p.length;
  if (n < 2 || !lane) return p.map(([x, y]) => [x, y]);
  const side = (i: number): Point => {
    const dx = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1], l = Math.hypot(dx, dy);
    return [-dy / l, dx / l];
  };
  return p.map(([x, y], i) => {
    const a = side(Math.max(0, i - 1)), b = side(Math.min(n - 2, i)), k = lane / Math.max(0.2, 1 + a[0] * b[0] + a[1] * b[1]);
    return [x + (a[0] + b[0]) * k, y + (a[1] + b[1]) * k] as Point;
  });
}

/** A place on a line made round: its point, the heading there, how it turns (radians a tile, positive as the heading grows). */
interface Spot {
  x: number;
  y: number;
  h: number;
  k: number;
}

/** The heading from one point to another, as a bow points (0 toward large y). */
const toward = (a: Point, b: Point): number => Math.atan2(b[0] - a[0], b[1] - a[1]);

/**
 * A line with its corners made round, a spot every `ds` tiles: each on an arc as wide as the stretches beside it leave it (`wide`, at the most), never tighter than `tight`. Undefined where one
 * of its corners has no room for that.
 */
export function roundLine(line: readonly Point[], tight: number, ds: number, wide: number = tight * COURSE.wide[0]): Spot[] | undefined {
  const p = plainLine(line);
  if (p.length < 2) return undefined;
  const long = p.slice(1).map((b, i) => Math.hypot(b[0] - p[i][0], b[1] - p[i][1]));
  const heads = p.slice(1).map((b, i) => toward(p[i], b));
  // What each corner takes of the stretches beside it: the tangent of its arc.
  const cut = new Array<number>(p.length).fill(0), radius = new Array<number>(p.length).fill(Infinity), turn = new Array<number>(p.length).fill(0);
  for (let i = 1; i < p.length - 1; i++) {
    turn[i] = turnBetween(heads[i - 1], heads[i]);
    const t = Math.tan(Math.abs(turn[i]) / 2);
    if (t < 1e-4) continue;
    // Half of the stretch where the next corner wants its share, all of it where the line ends there.
    const room = Math.min(long[i - 1] * (i === 1 ? 1 : 0.5), long[i] * (i === p.length - 2 ? 1 : 0.5));
    // A bend of a line drawn point by point is as wide as its points say; a corner no wider than asked.
    const r = Math.min(room / t, Math.abs(turn[i]) > 0.6 ? Math.max(wide, tight) : Infinity);
    if (r < tight - 1e-6) return undefined;
    (radius[i] = r), (cut[i] = r * t);
  }
  const out: Spot[] = [];
  let over = 0;
  const run = (len: number, spot: (s: number) => Spot) => {
    let s = over;
    for (; s < len; s += ds) out.push(spot(s));
    over = s - len;
  };
  for (let i = 0; i + 1 < p.length; i++) {
    const [ax, ay] = p[i], h = heads[i], sx = Math.sin(h), sy = Math.cos(h), from = cut[i];
    run(long[i] - from - cut[i + 1], (s) => ({ x: ax + sx * (from + s), y: ay + sy * (from + s), h, k: 0 }));
    if (!cut[i + 1]) continue;
    const r = radius[i + 1], w = Math.sign(turn[i + 1]), bx = ax + sx * (long[i] - cut[i + 1]), by = ay + sy * (long[i] - cut[i + 1]);
    // The centre of the arc is beside the bow, on the side it turns to: the heading grows toward its left (large x when it points to large y).
    const cx = bx + sy * r * w, cy = by - sx * r * w;
    run(r * Math.abs(turn[i + 1]), (s) => {
      const g = h + (w * s) / r;
      return { x: cx - Math.cos(g) * r * w, y: cy + Math.sin(g) * r * w, h: g, k: w / r };
    });
  }
  const e = p.length - 1;
  out.push({ x: p[e][0], y: p[e][1], h: heads[e - 1], k: 0 });
  return out;
}

// --- Round what stands in the lane ---------------------------------------------------------------------------------------------------

/** States still to look at, the cheapest first. */
class Open {
  private heap: Array<[number, number]> = [];

  push(cost: number, at: number): void {
    const { heap } = this;
    let i = heap.push([cost, at]) - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (heap[up][0] <= heap[i][0]) break;
      [heap[up], heap[i]] = [heap[i], heap[up]];
      i = up;
    }
  }

  pop(): [number, number] | undefined {
    const { heap } = this, top = heap[0], last = heap.pop();
    if (!top || !last || !heap.length) return top;
    heap[0] = last;
    for (let i = 0; ; ) {
      const l = 2 * i + 1, r = l + 1;
      let m = i;
      if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
      if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
      if (m === i) return top;
      [heap[m], heap[i]] = [heap[i], heap[m]];
      i = m;
    }
  }
}

/**
 * How far aside of its line a vehicle goes at each spot of it (tiles, to its right positive), so that it stands clear all along: on its line where it can, round what is there where it must, the
 * least it can; over the sidewalk only where its bow has no other way round a corner (`road`), in the way of another only where there is no other (`apart`). `slant`: how much aside it goes for each tile on, its bow turned that way. It begins where it is
 * (`from`). `smooth`, as a hand steers it; `plain`, as it was found. Undefined where no way is open.
 */
function* aside(spots: readonly Spot[], roller: Roller, { clear, road, apart }: Pick<CourseAsk, 'clear' | 'road' | 'apart'>, grow: number, slant: number, from: number): Plan<{ smooth: Float64Array; plain: Float64Array } | undefined> {
  const look = lookOf(roller), U = slant * look, J = Math.ceil(COURSE.aside / U), W = 2 * J + 1, n = spots.length;
  const best = new Float64Array(n * W * 3).fill(Infinity), prev = new Int32Array(n * W * 3).fill(-1), price = new Float32Array(n * W * 5).fill(-1);
  const rather = [[road, COURSE.kerb], [apart, COURSE.other]] as const;
  // What a spot aside of its lane costs, for each unit: the farther apart its spots are the more of the road it is, or what is long would stay in the middle past what it went round.
  const lean = U * Math.max(0.5, look);
  let looked = 0;
  /** Whether it is so (`is`) at a spot so far aside, its bow turned so (`g`, radians). */
  const at = (is: Clear, i: number, e: number, g: number, larger: number): boolean => {
    const { x, y, h } = spots[i], u = h + g;
    return is(x - Math.cos(h) * e + Math.sin(u) * roller.axle, y + Math.sin(h) * e + Math.cos(u) * roller.axle, u, larger);
  };
  const stands = (i: number, e: number, g: number): boolean => {
    const { k } = spots[i];
    // On the inner side of a curve it is tighter than on the line.
    if (k && 1 / Math.abs(k) + e * Math.sign(k) < roller.tight * 0.97) return false;
    looked++;
    // Where it stands already it stands, however near something is.
    return at(clear, i, e, g, i < 3 ? 0 : grow) || (i < 2 && Math.abs(e - from) < 0.3);
  };
  /** What a place where it stands costs over one on the road, out of everybody's way. */
  const costs = (i: number, e: number, g: number): number => rather.reduce((s, [is, cost]) => (is && !at(is, i, e, g, 0) ? s + cost : s), 0);
  // The same of a place of it, each looked at once; infinite where it does not stand. `b`: how many units aside it goes from the spot before to the one after, by which its bow is turned there
  // (against the heading, which grows to its left): half as much where it begins to go aside or ends, or what is long, whose bow is far from its axle, would never come back beside a kerb.
  const priceOf = (i: number, j: number, b: number): number => {
    const k = (i * W + j) * 5 + b + 2, g = -Math.atan((b * slant) / 2);
    if (price[k] < 0) price[k] = stands(i, (j - J) * U, g) ? costs(i, (j - J) * U, g) : Infinity;
    return price[k];
  };
  // Best first over the spots of the line, a unit aside a spot at the most: a state is where it is aside and which way it is going.
  const open = new Open(), j0 = Math.max(0, Math.min(W - 1, Math.round(from / U) + J));
  if (priceOf(0, j0, 0) === Infinity) return undefined;
  best[j0 * 3 + 1] = 0;
  open.push(0, j0 * 3 + 1);
  let end = -1;
  for (let got = open.pop(); got; got = open.pop()) {
    const [cost, state] = got;
    if (cost > best[state] + 1e-9) continue;
    const way = (state % 3) - 1, cell = Math.floor(state / 3), i = Math.floor(cell / W), j = cell % W;
    if (i === n - 1) {
      end = state;
      break;
    }
    for (const d of [0, -1, 1]) {
      const c = j + d;
      // Never one side and then the other at once.
      if (c < 0 || c >= W || d * way < 0) continue;
      const to = ((i + 1) * W + c) * 3 + d + 1, sum = cost + 0.05 + Math.abs(c - J) * lean + Math.abs(d) * U * 1.75 + Math.abs(d - way) * 0.15 + priceOf(i, j, way + d) + (i + 1 === n - 1 ? priceOf(i + 1, c, d) : 0);
      if (sum < best[to] - 1e-9) (best[to] = sum), (prev[to] = state), open.push(sum, to);
    }
    if (looked >= COURSE.slice) (looked = 0), yield;
  }
  if (end < 0) return undefined;
  const out = new Float64Array(n);
  for (let k = end; k >= 0; k = prev[k]) out[Math.floor(Math.floor(k / 3) / W)] = ((Math.floor(k / 3) % W) - J) * U;
  out[0] = from;
  const plain = out.slice(), bow = (i: number) => -Math.atan((out[Math.min(n - 1, i + 1)] - out[i - 1]) / (2 * look));
  // Then as a hand steers it: every place between its neighbours, as long as it stands there.
  for (let k = 0; k < COURSE.hand; k++)
    for (let i = 1; i < n - 1; i++) {
      const e = (out[i - 1] + out[i + 1]) / 2, g = bow(i);
      if (Math.abs(e - out[i]) > 0.01 && stands(i, e, g) && costs(i, e, g) <= costs(i, out[i], g)) out[i] = e;
      if (looked >= COURSE.slice) (looked = 0), yield;
    }
  return { smooth: out, plain };
}

// --- The course ----------------------------------------------------------------------------------------------------------------------

/** Points of the way of an axle, their headings, and where it goes astern. */
interface Track {
  x: number[];
  y: number[];
  h: number[];
  back: number[];
}

/** An axle steered along points (a tile or less apart), from where it is and as its bow points: toward the point a little ahead (`eyes` of what its length says: nearer, it keeps closer to them), no tighter than it may. */
function steered(points: readonly Point[], from: VehiclePose, roller: Roller, eyes: number): Track {
  const ds = COURSE.step, ahead = Math.max(0.75, Math.min(2.2, Math.max(1, roller.length * 0.3)) * eyes), most = 1 / roller.tight;
  const n = points.length, long: number[] = [0];
  for (let i = 1; i < n; i++) long.push(long[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const total = long[n - 1], last = Math.max(1, n - 1);
  const end = toward(points[last - 1] ?? points[0], points[last] ?? points[0]);
  /** A place of the line so far along it; past its end, straight on. */
  let hint = 0;
  const place = (s: number): Point => {
    if (s >= total) return [points[n - 1][0] + Math.sin(end) * (s - total), points[n - 1][1] + Math.cos(end) * (s - total)];
    while (hint > 0 && long[hint] > s) hint--;
    while (hint + 1 < n - 1 && long[hint + 1] <= s) hint++;
    const t = (s - long[hint]) / Math.max(1e-9, long[hint + 1] - long[hint]);
    return [points[hint][0] + (points[hint + 1][0] - points[hint][0]) * t, points[hint][1] + (points[hint + 1][1] - points[hint][1]) * t];
  };
  const out: Track = { x: [from.x], y: [from.y], h: [from.heading], back: [0] };
  let { x, y, heading: h } = from, s = 0;
  for (let i = 0; i < 8000; i++) {
    // How far along the line it is: where the line is nearest, from where it was on.
    let near = Infinity;
    for (let u = s; u <= s + 3 * ds; u += ds / 2) {
      const [px, py] = place(u), d = Math.hypot(px - x, py - y);
      if (d < near - 1e-9) (near = d), (s = u);
    }
    if (s >= total - ds / 2) break;
    const [tx, ty] = place(s + ahead), d = Math.max(0.5, Math.hypot(tx - x, ty - y));
    const k = Math.max(-most, Math.min(most, (2 * Math.sin(turnBetween(h, Math.atan2(tx - x, ty - y)))) / d));
    (x += Math.sin(h + (k * ds) / 2) * ds), (y += Math.cos(h + (k * ds) / 2) * ds), (h += k * ds);
    out.x.push(x), out.y.push(y), out.h.push(h), out.back.push(0);
  }
  return out;
}

/** The course of a track: its middle at every step, how fast each is taken. */
function courseOf(t: Track, roller: Roller, spec: Pick<VehicleSpec, 'turn'>): Course {
  const n = t.x.length, at = new Float64Array(n * 3), most = new Float64Array(n), back = Uint8Array.from(t.back);
  for (let i = 0; i < n; i++) {
    const h = t.h[i];
    (at[3 * i] = t.x[i] + Math.sin(h) * roller.axle), (at[3 * i + 1] = t.y[i] + Math.cos(h) * roller.axle), (at[3 * i + 2] = h);
    // The curve over a tile about it: what its wheels hold, and how fast a bow turns.
    const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2);
    const k = b > a ? Math.abs(turnBetween(t.h[a], t.h[b])) / ((b - a) * COURSE.step) : 0;
    most[i] = k > 1e-3 ? Math.min(Math.sqrt((COURSE.ease ** 2 * WHEELS.grip * spec.turn) / k), (COURSE.ease * VEHICLE_LIMITS.turn[1]) / k) : Infinity;
  }
  // It stands where it changes way.
  for (let i = 0; i + 1 < n; i++) if (back[i] !== back[i + 1]) most[i] = Math.min(most[i], 0.4);
  return { at, most: braked(most), back, len: (n - 1) * COURSE.step };
}

/** How fast each step is taken when one slows in time for those after it. */
function braked(most: Float64Array): Float64Array {
  for (let i = most.length - 2; i >= 0; i--) most[i] = Math.min(most[i], Math.sqrt(most[i + 1] ** 2 + 2 * COURSE.brake * COURSE.step));
  return most;
}

/** Whether a track stands clear all along: every other step of it, the last with them. */
function* standsAlong(t: Track, roller: Roller, clear: Clear, from = 0): Plan<boolean> {
  const ok = (i: number) => clear(t.x[i] + Math.sin(t.h[i]) * roller.axle, t.y[i] + Math.cos(t.h[i]) * roller.axle, t.h[i], i < 6 ? 0 : COURSE.hair);
  for (let i = from, k = 1; i < t.x.length; i += 2, k++) {
    if (!ok(i)) return false;
    if (k % COURSE.slice === 0) yield;
  }
  return ok(t.x.length - 1);
}

/** Where the axle of a vehicle is, whose middle is at a pose. */
export const axleAt = (p: VehiclePose, roller: Pick<Roller, 'axle'>): VehiclePose => ({ x: p.x - Math.sin(p.heading) * roller.axle, y: p.y - Math.cos(p.heading) * roller.axle, heading: p.heading });

/** How far to the right of a line at a spot of it a point is. */
const rightOf = (s: Spot, x: number, y: number): number => -(x - s.x) * Math.cos(s.h) + (y - s.y) * Math.sin(s.h);

/** What is asked of a course: where the vehicle is now, the middle of its road, how far to its right it keeps. */
export interface CourseAsk {
  from: VehiclePose;
  line: readonly Point[];
  lane: number;
  roller: Roller;
  spec: Pick<VehicleSpec, 'turn'>;
  clear: Clear;
  /** Whether it stands all on the road: elsewhere it goes only where it must; where it is not said, everywhere it stands. */
  road?: Clear;
  /** Whether it is out of the way of who comes toward it: elsewhere too it goes only where it must. */
  apart?: Clear;
  /** Whether a course found is one it takes: else the next is looked for. */
  takes?: (c: Course) => boolean;
  /** Whether it stands where it comes about, which takes the whole road and some time (never across the rails of a line); where it is not said, wherever it stands. */
  about?: Clear;
}

/**
 * The course along a way (the header), from where a vehicle is to where its middle is at the end of it: in its lane, its corners round, round what stands there. Undefined where it does not
 * pass. A way that begins beside it or behind it is one it comes about for, where there is room (`comesAbout`).
 */
export function* courseAlong(o: CourseAsk): Plan<Course | undefined> {
  const { roller } = o, me = axleAt(o.from, roller);
  // The axle ends behind the middle, and begins behind where the way does.
  const whole = besideLine(plainLine(o.line), o.lane), lane = whole.length < 2 ? whole : behind(whole, roller.axle);
  if (lane.length < 2) return undefined;
  const h0 = toward(lane[0], lane[1]);
  lane[0] = [lane[0][0] - Math.sin(h0) * (roller.axle + 1), lane[0][1] - Math.cos(h0) * (roller.axle + 1)];
  const look = lookOf(roller), had = new Set<number>();
  for (const wide of COURSE.wide) {
    const spots = roundLine(lane, roller.tight, look, roller.tight * wide);
    // As round as the one before: there is no more room at its corners.
    const sum = spots?.reduce((s, p) => s + p.x * 31 + p.y, 0) ?? NaN;
    if (!spots || spots.length < 2 || had.has(sum)) continue;
    had.add(sum);
    // Where along the line it is: the nearest spot of its first tiles.
    let i0 = 0, near = Infinity;
    for (let i = 0; i < spots.length && i * look <= 24; i++) {
      const d = Math.hypot(spots[i].x - me.x, spots[i].y - me.y);
      if (d < near) (near = d), (i0 = i);
    }
    const s0 = spots[i0], off = rightOf(s0, me.x, me.y), askew = Math.abs(turnBetween(me.heading, s0.h));
    if (askew > 1 || Math.abs(off) > COURSE.aside || near > Math.abs(off) + 2 * look) return yield* comesAbout(o, me, spots);
    const got = yield* onward(o, me, spots.slice(i0), off);
    if (got) return got;
  }
  return undefined;
}

/** The course on along the spots of a lane from beside its first. */
function* onward(o: CourseAsk, me: VehiclePose, spots: readonly Spot[], off: number): Plan<Course | undefined> {
  const { roller, clear } = o;
  if (spots.length < 2) return courseOf({ x: [me.x], y: [me.y], h: [me.heading], back: [0] }, roller, o.spec);
  // Out of the way of another there is little room: more gently first, its bow turned less.
  for (const slant of o.apart ? [COURSE.gentle, ...COURSE.slant] : COURSE.slant)
    for (const grow of COURSE.room) {
      const ways = yield* aside(spots, roller, o, grow, slant, off);
      if (!ways) break;
      for (const [e, eyes] of [[ways.smooth, 1], [ways.plain, 1], [ways.smooth, COURSE.eyes], [ways.plain, COURSE.eyes]] as const) {
        const t = steered(spots.map((s, i): Point => [s.x - Math.cos(s.h) * e[i], s.y + Math.sin(s.h) * e[i]]), me, roller, eyes);
        if (!(yield* standsAlong(t, roller, clear, 2))) continue;
        const c = courseOf(t, roller, o.spec);
        if (!o.takes || o.takes(c)) return c;
        yield;
      }
    }
  return undefined;
}

// --- Coming about --------------------------------------------------------------------------------------------------------------------

/** A part of a turn: which way it steers (1: the heading grows, −1, 0 straight), how far (tiles), whether astern. */
type Leg = readonly [steer: number, tiles: number, back?: 1];

/** The track of an axle that goes some legs from where it is, a step at a time. */
function runLegs(from: VehiclePose, legs: readonly Leg[], tight: number): Track {
  const out: Track = { x: [from.x], y: [from.y], h: [from.heading], back: [legs[0]?.[2] ? 1 : 0] };
  let { x, y, heading: h } = from;
  for (const [steer, tiles, back] of legs) {
    if (tiles < 1e-6) continue;
    const n = Math.max(1, Math.ceil(tiles / COURSE.step - 1e-6)), ds = tiles / n, sense = back ? -1 : 1;
    for (let i = 0; i < n; i++) {
      const dh = (steer * ds) / tight;
      (x += Math.sin(h + dh / 2) * ds * sense), (y += Math.cos(h + dh / 2) * ds * sense), (h += dh);
      out.x.push(x), out.y.push(y), out.h.push(h), out.back.push(back ? 1 : 0);
    }
  }
  return out;
}

/**
 * The shortest ways from one pose of an axle to another with curves of one radius (Dubins 1957): an arc, a straight or an arc the other way, an arc; the shortest first.
 */
export function curvesTo(a: VehiclePose, b: VehiclePose, r: number): Leg[][] {
  // In the plane where a direction is (cos, sin) and the heading grows the other way round.
  const t0 = Math.PI / 2 - a.heading, t1 = Math.PI / 2 - b.heading, dx = (b.x - a.x) / r, dy = (b.y - a.y) / r;
  const d = Math.hypot(dx, dy), th = Math.atan2(dy, dx), p0 = mod(t0 - th), p1 = mod(t1 - th);
  const sa = Math.sin(p0), sb = Math.sin(p1), ca = Math.cos(p0), cb = Math.cos(p1), cab = Math.cos(p0 - p1);
  const out: Array<{ legs: Leg[]; len: number }> = [];
  const add = (w: readonly [number, number, number], t: number, p: number, q: number) => {
    if (![t, p, q].every(Number.isFinite)) return;
    const len = (t + p + q) * r, legs: Leg[] = [[-w[0], t * r], [-w[1], p * r], [-w[2], q * r]];
    if (len < 1e4) out.push({ legs, len });
  };
  const root = (v: number) => (v >= 0 ? Math.sqrt(v) : NaN);
  let u = Math.atan2(cb - ca, d + sa - sb);
  add([1, 0, 1], mod(-p0 + u), root(2 + d * d - 2 * cab + 2 * d * (sa - sb)), mod(p1 - u));
  u = Math.atan2(ca - cb, d - sa + sb);
  add([-1, 0, -1], mod(p0 - u), root(2 + d * d - 2 * cab + 2 * d * (sb - sa)), mod(-p1 + u));
  let p = root(-2 + d * d + 2 * cab + 2 * d * (sa + sb));
  u = Math.atan2(-ca - cb, d + sa + sb) - Math.atan2(-2, p);
  add([1, 0, -1], mod(-p0 + u), p, mod(-p1 + u));
  p = root(-2 + d * d + 2 * cab - 2 * d * (sa + sb));
  u = Math.atan2(ca + cb, d - sa - sb) - Math.atan2(2, p);
  add([-1, 0, 1], mod(p0 - u), p, mod(p1 - u));
  let c = (6 - d * d + 2 * cab + 2 * d * (sa - sb)) / 8;
  if (Math.abs(c) <= 1) {
    const m = mod(TAU - Math.acos(c)), t = mod(p0 - Math.atan2(ca - cb, d - sa + sb) + m / 2);
    add([-1, 1, -1], t, m, mod(p0 - p1 - t + m));
  }
  c = (6 - d * d + 2 * cab + 2 * d * (sb - sa)) / 8;
  if (Math.abs(c) <= 1) {
    const m = mod(TAU - Math.acos(c)), t = mod(-p0 - Math.atan2(ca - cb, d + sa - sb) + m / 2);
    add([1, -1, 1], t, m, mod(p1 - p0 - t + m));
  }
  // Those that get there (a word may have no such way: its numbers then say another).
  return out
    .filter(({ legs }) => {
      const e = runLegs(a, legs, r), n = e.x.length - 1;
      return Math.hypot(e.x[n] - b.x, e.y[n] - b.y) < 0.05 && Math.abs(turnBetween(e.h[n], b.heading)) < 0.02;
    })
    .sort((m, n) => m.len - n.len)
    .map(({ legs }) => legs);
}

const joined = (a: Track, b: Track): Track => ({ x: [...a.x, ...b.x.slice(1)], y: [...a.y, ...b.y.slice(1)], h: [...a.h, ...b.h.slice(1)], back: [...a.back, ...b.back.slice(1)] });
const endOf = (t: Track): VehiclePose => ({ x: t.x[t.x.length - 1], y: t.y[t.y.length - 1], heading: t.h[t.h.length - 1] });

/**
 * The course onto a lane that runs another way than the bow points: round on one curve where there is room for it, else in three, ahead and astern and ahead. Undefined where there is none. It comes
 * onto the lane as near as it can.
 */
function* comesAbout(o: CourseAsk, me: VehiclePose, spots: readonly Spot[]): Plan<Course | undefined> {
  const { roller } = o, about = o.about ?? o.clear, r = roller.tight * 1.02;
  function* tried(t: Track, i: number): Plan<Course | undefined> {
    if (!(yield* standsAlong(t, roller, about, 2))) return undefined;
    const at = endOf(t), rest = spots.slice(i);
    const then = yield* onward(o, at, rest, rightOf(rest[0], at.x, at.y));
    if (!then) return undefined;
    // The two as one: from the middle back to the axle.
    const n = then.most.length, on: Track = { x: [], y: [], h: [], back: Array.from(then.back) };
    for (let k = 0; k < n; k++) {
      const h = then.at[3 * k + 2];
      on.x.push(then.at[3 * k] - Math.sin(h) * roller.axle), on.y.push(then.at[3 * k + 1] - Math.cos(h) * roller.axle), on.h.push(h);
    }
    return courseOf(joined(t, on), roller, o.spec);
  }
  const goals: number[] = [], look = lookOf(roller);
  for (let i = 0; i < spots.length && i * look <= 24; i += Math.max(1, Math.round(2 / look))) goals.push(i);
  // In one: the shortest of the ways to each of the first places of the lane.
  const ones = goals.flatMap((i) => curvesTo(me, { x: spots[i].x, y: spots[i].y, heading: spots[i].h }, r).slice(0, 2).map((legs) => ({ i, legs, len: legs.reduce((s, l) => s + l[1], 0) })));
  yield;
  for (const { i, legs } of ones.filter((w) => w.len < 60).sort((a, b) => a.len - b.len).slice(0, 8)) {
    const got = yield* tried(runLegs(me, legs, r), i);
    if (got) return got;
  }
  for (const side of [1, -1])
    for (const [a, b] of COURSE.thirds) {
      const third = runLegs(me, [[side, a * r], [side, b * r, 1]], r);
      if (!(yield* standsAlong(third, roller, about, 2))) continue;
      const at = endOf(third);
      for (const i of goals) {
        const legs = curvesTo(at, { x: spots[i].x, y: spots[i].y, heading: spots[i].h }, r)[0];
        if (!legs || legs.reduce((s, l) => s + l[1], 0) > 24) continue;
        const got = yield* tried(joined(third, runLegs(at, legs, r)), i);
        if (got) return got;
      }
      yield;
    }
  return undefined;
}

/** A line so far along it from its beginning (`tiles`), and the rest of it. */
export function cutLine(line: readonly Point[], tiles: number): [Point[], Point[]] {
  const p = plainLine(line);
  let left = tiles;
  for (let i = 0; i + 1 < p.length; i++) {
    const d = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
    if (left <= d) {
      const at: Point = [p[i][0] + ((p[i + 1][0] - p[i][0]) * left) / d, p[i][1] + ((p[i + 1][1] - p[i][1]) * left) / d];
      return [[...p.slice(0, i + 1), at], [at, ...p.slice(i + 1)]];
    }
    left -= d;
  }
  return [p, []];
}

/** A line without its last so many tiles: of one shorter than that, its beginning gone back along its first stretch. */
function behind(line: readonly Point[], tiles: number): Point[] {
  const left = lineLength(line) - tiles;
  if (left > 0.5) return cutLine(line, left)[0];
  const h = toward(line[0], line[1]);
  return [[line[0][0] - Math.sin(h) * (1 + tiles), line[0][1] - Math.cos(h) * (1 + tiles)], [line[0][0] + Math.sin(h) * left, line[0][1] + Math.cos(h) * left]];
}

/** How long a line is. */
export const lineLength = (line: readonly Point[]): number => line.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0);

/** Where one begins a line kept so far to its right, the bow along it: the pose of whoever is put on it. */
export function lineStart(line: readonly Point[], lane: number): VehiclePose | undefined {
  const p = besideLine(line, lane);
  return p.length < 2 ? undefined : { x: p[0][0], y: p[0][1], heading: toward(p[0], p[1]) };
}

/**
 * The course along a way and back the other way from as near its end as there is room to come about (`COURSE.about` tiles of it at the most): it ends where the vehicle is in the lane of who
 * comes back. Undefined where it comes about nowhere there.
 */
export function* courseAbout(o: CourseAsk): Plan<Course | undefined> {
  const { roller } = o, whole = lineLength(plainLine(o.line));
  for (let back = 0; back <= COURSE.about && whole - back >= roller.length; back += COURSE.every) {
    const [on, rest] = cutLine(o.line, whole - back);
    const going = yield* courseAlong({ ...o, line: on });
    if (!going) continue;
    const from = courseEnd(going);
    // Back along what is left of the way ahead too: a turn takes some of it.
    const ahead = cutLine(rest, 12)[0], home = [...[...ahead].reverse(), ...[...on].reverse()];
    // As far as it takes to be in the other lane.
    const turned = yield* courseAlong({ ...o, from, line: cutLine(home, lineLength(plainLine(ahead)) + 4 + 2 * roller.tight + roller.length)[0] });
    if (turned) return joinCourses(going, turned);
  }
  return undefined;
}

/** Where a course ends. */
export const courseEnd = (c: Course): VehiclePose => ((n) => ({ x: c.at[3 * n], y: c.at[3 * n + 1], heading: c.at[3 * n + 2] }))(c.most.length - 1);

/** Two courses as one, the second from where the first ends. */
export function joinCourses(a: Course, b: Course): Course {
  const n = a.most.length, m = b.most.length - 1;
  const at = new Float64Array((n + m) * 3), most = new Float64Array(n + m), back = new Uint8Array(n + m);
  at.set(a.at), at.set(b.at.subarray(3), n * 3), most.set(a.most), most.set(b.most.subarray(1), n), back.set(a.back), back.set(b.back.subarray(1), n);
  if (a.back[n - 1] !== b.back[0]) most[n - 1] = Math.min(most[n - 1], 0.4);
  return { at, most: braked(most), back, len: a.len + b.len };
}

/** What is done of a course by who is so far along it: up to where it is, but for the bit of a step at its beginning; the last `tiles` of it. */
export function courseDone(c: Course, s: number, tiles = Infinity): Course {
  const n = Math.max(0, Math.floor(Math.min(s, tiles) / COURSE.step + 1e-6)), at = new Float64Array(3 * (n + 1)), most = new Float64Array(n + 1), back = new Uint8Array(n + 1);
  for (let i = 0; i <= n; i++) {
    const on = s - (n - i) * COURSE.step, p = coursePose(c, on);
    at.set([p.x, p.y, p.heading], 3 * i), (most[i] = courseMost(c, on)), (back[i] = p.back ? 1 : 0);
  }
  return { at, most, back, len: n * COURSE.step };
}

/** What is left of a course for who is so far along it. */
export function courseRest(c: Course, s: number): Course {
  const n = Math.max(0, Math.floor((c.len - s) / COURSE.step + 1e-6)), at = new Float64Array(3 * (n + 1)), most = new Float64Array(n + 1), back = new Uint8Array(n + 1);
  for (let i = 0; i <= n; i++) ((p) => (at.set([p.x, p.y, p.heading], 3 * i), (most[i] = courseMost(c, s + i * COURSE.step)), (back[i] = p.back ? 1 : 0)))(coursePose(c, s + i * COURSE.step));
  return { at, most, back, len: n * COURSE.step };
}

/** The middle of the road along a course that kept so far to its right (tiles), a point every tile and a half. */
export function middleOf(c: Course, lane: number): Point[] {
  const n = c.most.length - 1, every = Math.round(1.5 / COURSE.step), out: Point[] = [];
  for (let i = 0; ; i = Math.min(n, i + every)) {
    const h = c.at[3 * i + 2];
    out.push([c.at[3 * i] + Math.cos(h) * lane, c.at[3 * i + 1] - Math.sin(h) * lane]);
    if (i >= n) return out;
  }
}

/** The way back along the last so many tiles of a course, for who stands at its end: astern where it was gone ahead, so fast. */
export function backAlong(c: Course, tiles: number, speed: number): Course {
  const n = Math.min(c.most.length - 1, Math.round(tiles / COURSE.step)), at = new Float64Array(3 * (n + 1)), back = new Uint8Array(n + 1);
  for (let i = 0, k = c.most.length - 1; i <= n; i++, k--) at.set(c.at.subarray(3 * k, 3 * k + 3), 3 * i), (back[i] = c.back[Math.min(c.most.length - 1, k + 1)] ? 0 : 1);
  return { at, most: new Float64Array(n + 1).fill(speed), back, len: n * COURSE.step };
}

/** Where a course is so far along it: the pose of its middle, whether it goes astern there. */
export function coursePose(c: Course, s: number): VehiclePose & { back: boolean } {
  const n = c.most.length - 1, u = Math.max(0, Math.min(n, s / COURSE.step)), i = Math.min(Math.max(0, n - 1), Math.floor(u)), t = u - i, j = Math.min(n, i + 1), { at } = c;
  return { x: at[3 * i] + (at[3 * j] - at[3 * i]) * t, y: at[3 * i + 1] + (at[3 * j + 1] - at[3 * i + 1]) * t, heading: at[3 * i + 2] + turnBetween(at[3 * i + 2], at[3 * j + 2]) * t, back: !!c.back[j] };
}

/** How fast a course is taken so far along it, at the most. */
export const courseMost = (c: Course, s: number): number => c.most[Math.max(0, Math.min(c.most.length - 1, Math.floor(s / COURSE.step)))];

/** For how many tiles on from so far along it a course goes astern; 0 where it goes ahead. */
export function asternAt(c: Course, s: number): number {
  const from = Math.floor(s / COURSE.step) + 1;
  let i = from;
  while (i < c.back.length && c.back[i]) i++;
  return (i - from) * COURSE.step;
}
