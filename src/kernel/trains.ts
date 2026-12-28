// The train and the service of a line (T738, C16 of the chain of docs/design/catena-delle-scale.md §§ 6.5, 8.2;
// docs/design/reti-su-piu-blocchi.md § 8; ADR-0411): what runs on the tracks of the nets (track.ts) in more than one car, and at its hours.
//
// - A **train**: cars one behind the other along the track, each at its distance from the one it follows (`Carrier.trail`, the tail of
//   ADR-0298's «carried by»: not a point of a stiff frame, a distance along the rails). In a curve every car is on the arc where its middle
//   is: the train bends, none leaves the track nor parts from the others. Who drives the first drives them all (`Kernel.driveRail`).
// - A **run** of a line: a kind of net on the ground, or in the galleries under it (T851, ADR-0464), says a **service** (`net.service`: which vehicle, how many cars, one every how long, how
//   long it stops). A line is served by **stretches** of spans, each with a train of its own that goes from its first stop to its last and
//   back: two stretches never share a tile of track, but where two lines cross, so on a single track no two trains ever meet. Where a run is is
//   a function of the hour of the world and of the way of its stretch (`runAt`): nobody simulates a train nobody sees, and whoever
//   comes where one is due finds it where it is at that hour. It stops at every node of a ward (its stations), its doors open while it stands,
//   and leaves again at its time.
// - A run of a line is nobody's to drive, nor to hold, nor to break: it is ridden. A train that stands, or one's own, is driven.
//
// Pure: the limits, the timetable, where a run is at an hour, the stretch of a line and its way along the track. Who puts the cars in the world,
// moves them and takes them away is the kernel (`Kernel.runsTick`).

import { hash32 } from './rng';
import { WARD_SPACING } from './distributions';
import { centredTrack, tracksOf, type TrackPath } from './track';
import { NET_LIMITS, borderCorners, hasRails, inGallery, onBorders, type Border, type Corner, type NetLevel, type NetType, type NetsView } from './worldnet';

// --- The limits ------------------------------------------------------------------------------------------------------------------------

/** The gap between two cars of a train (tiles): so that on the tightest curve (radius six) their inner corners do not touch. */
export const COUPLING = 0.5;
/** How far beyond its place a car may stand to be coupled (tiles along the track): it is drawn there. */
export const COUPLE_REACH = 1.5;

/** The kernel's limits of a service: the cars of a run, the spans of a stretch, the seconds a train stands at a stop at least, how near two stops may be (tiles). */
export const SERVICE_LIMITS = { cars: [1, NET_LIMITS.cars], spans: 6, stand: 5, leg: 24 } as const;
/** The least length of a car of a line, in tiles (T770): what a line that says none draws from the library, and what its library lacks. The cart of a mine is under it. */
export const LINE_CAR = 2;
/** What a service that does not say them has: the cars of a run, the seconds it stands at a stop. */
export const SERVICE_DEFAULTS = { cars: 3, stop: 12 } as const;
/** The cars of the runs in the world at once: beyond, one more does not come in. */
export const MAX_RUN_CARS = 48;
/** Seconds after it stops before its doors open, and before it leaves when they shut. */
export const DOORS_OPEN = 0.5;
export const DOORS_SHUT = 1.5;
/** The hashes of the service: where the stretches of a line begin, the hour its runs leave, which vehicle a line that says none has. */
export const SERVICE_SALTS = { stretch: 7301, hour: 7302, vehicle: 7303 } as const;

/** How fast a run held up on its way gathers pace again (its clock, per second), and how much faster than its timetable one that is late goes. */
export const RUN_PICKUP = 0.7;
export const RUN_HASTE = 1.2;
/** The slowest a run goes toward what it sees on its track (a share of its timetable): it draws near and stands before it, never stops dead. */
export const RUN_CREEP = 0.15;
/** How long a run waits before what stands on its track (seconds): then it goes back the way it came, and serves the stops it can reach. */
export const RUN_PATIENCE = 20;

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

// --- The service of a kind of net ------------------------------------------------------------------------------------------------------

/** The service of a line as the kernel reads it (`net.service`): the modules of its cars, how many, one every so many seconds, how long it stands. */
export interface LineService {
  net: string;
  /** The module of the first car; none said: a vehicle on rails of the library. */
  vehicle?: string;
  /** The module of the others; none said: the first's. */
  coach?: string;
  /** What runs on it, in the words of the world (T770): what the Forge is asked where no car is said. */
  ride?: string;
  cars: number;
  every: number;
  stop: number;
}

/** Whether a kind of net may have a service: rails on the ground or in a gallery (T851), astride their border, between the nodes of the wards. */
export const mayServe = (t: Pick<NetType, 'support' | 'offGrid' | 'level' | 'offset' | 'route' | 'section'>): boolean =>
  onBorders(t) && (t.level === 'ground' || inGallery(t)) && (t.route === 'line' || t.route === 'wards') && hasRails(t) && centredTrack(t.section);

/** The service of a kind of net, every field said and within the limits; undefined where it has none, or runs on no rails between the wards. */
export function lineService(t: NetType): LineService | undefined {
  const s = t.service;
  if (!s || !mayServe(t) || !finite(s.every)) return undefined;
  const [lo, hi] = SERVICE_LIMITS.cars;
  return {
    net: t.id,
    ...(s.vehicle ? { vehicle: s.vehicle } : {}),
    ...(s.coach ? { coach: s.coach } : {}),
    ...(s.ride ? { ride: s.ride } : {}),
    cars: Math.min(hi, Math.max(lo, Math.round(s.cars ?? SERVICE_DEFAULTS.cars))),
    every: Math.max(30, s.every),
    stop: Math.max(SERVICE_LIMITS.stand, s.stop ?? SERVICE_DEFAULTS.stop),
  };
}

// --- A leg: from standing to standing ----------------------------------------------------------------------------------------------------

/** How long a leg of `len` tiles takes from standing to standing, at most `v` tiles a second, gathering and losing way at `a`. */
export function legTime(len: number, v: number, a: number): number {
  if (!(len > 0)) return 0;
  return len >= (v * v) / a ? len / v + v / a : 2 * Math.sqrt(len / a);
}

/** Where on a leg one is `t` seconds after leaving (tiles), and how fast it goes there. */
export function legAt(len: number, v: number, a: number, t: number): { s: number; speed: number } {
  const total = legTime(len, v, a);
  if (!(t > 0) || !(len > 0)) return { s: 0, speed: 0 };
  if (t >= total) return { s: len, speed: 0 };
  const top = len >= (v * v) / a ? v : Math.sqrt(len * a);
  const gain = top / a;
  if (t < gain) return { s: 0.5 * a * t * t, speed: a * t };
  if (t > total - gain) return { s: len - 0.5 * a * (total - t) * (total - t), speed: a * (total - t) };
  return { s: 0.5 * top * gain + top * (t - gain), speed: top };
}

// --- The timetable of a stretch ------------------------------------------------------------------------------------------------------------

/** One part of the round of a run: it stands at a stop, or goes from one to the next. Seconds from the beginning of the round. */
export interface RunMark {
  t0: number;
  t1: number;
  /** The stop it stands at, or the one it goes to. */
  stop: number;
  /** On its way: from where to where along the way of the stretch (tiles). */
  leg?: readonly [number, number];
}

/** The timetable of a stretch: where its stops are along its way, how fast its train goes, its round from the first stop to the last and back. */
export interface Timetable {
  stops: readonly number[];
  speed: number;
  accel: number;
  cycle: number;
  /** Seconds the round is ahead of the hour of the world. */
  phase: number;
  marks: readonly RunMark[];
}

/**
 * The timetable of a stretch (the header): the train stands `stop` seconds at every stop, goes to the next as its vehicle does, and turns
 * back at the two ends; where a round is shorter than `every` the rest is spent at the two ends, half at each: in each direction one passes
 * every `every` seconds (or a round, where that is longer). Undefined with fewer than two stops, or stops that do not go on.
 */
export function timetable(stops: readonly number[], o: { speed: number; accel: number; stop: number; every: number; phase?: number }): Timetable | undefined {
  const { speed: v, accel: a } = o;
  if (stops.length < 2 || !(v > 0) || !(a > 0) || !(o.stop >= 0) || stops.some((s, k) => !finite(s) || (k > 0 && s <= stops[k - 1]))) return undefined;
  const last = stops.length - 1;
  let round = 0;
  for (let k = 0; k < last; k++) round += 2 * legTime(stops[k + 1] - stops[k], v, a);
  round += 2 * last * o.stop;
  const rest = Math.max(0, (finite(o.every) ? o.every : 0) - round) / 2;
  const marks: RunMark[] = [];
  let t = 0;
  const stand = (k: number, secs: number) => (marks.push({ t0: t, t1: t + secs, stop: k }), (t += secs));
  const go = (from: number, to: number) => {
    const secs = legTime(Math.abs(stops[to] - stops[from]), v, a);
    marks.push({ t0: t, t1: t + secs, stop: to, leg: [stops[from], stops[to]] });
    t += secs;
  };
  stand(0, o.stop + rest);
  for (let k = 0; k < last; k++) {
    go(k, k + 1);
    stand(k + 1, o.stop + (k + 1 === last ? rest : 0));
  }
  for (let k = last; k > 0; k--) {
    go(k, k - 1);
    if (k > 1) stand(k - 1, o.stop);
  }
  const phase = finite(o.phase) ? o.phase : 0;
  return { stops: [...stops], speed: v, accel: a, cycle: t, phase, marks };
}

const mod = (v: number, n: number): number => ((v % n) + n) % n;

/** Where a run is at an hour: along the way of its stretch, how fast (toward its end positive), the stop it stands at or goes to. */
export interface RunNow {
  s: number;
  speed: number;
  /** The stop it stands at (`standing`) or goes to. */
  stop: number;
  standing: boolean;
  /** Whether its doors are open: while it stands, but its first and its last moment. */
  open: boolean;
  /** Which way it goes, or goes when it leaves: 1 toward the last stop, -1 back. */
  way: 1 | -1;
  /** Seconds before it leaves, where it stands; before it arrives, where it goes. */
  left: number;
}

/** Where the run of a timetable is at an hour of the world (seconds): the same whoever asks, whenever they ask it. */
export function runAt(tt: Timetable, hour: number): RunNow {
  const t = mod((finite(hour) ? hour : 0) + tt.phase, tt.cycle);
  let lo = 0, hi = tt.marks.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (tt.marks[mid].t0 <= t) lo = mid;
    else hi = mid - 1;
  }
  const m = tt.marks[lo];
  const left = Math.max(0, m.t1 - t);
  if (m.leg) {
    const [from, to] = m.leg;
    const way = to > from ? 1 : -1;
    const at = legAt(Math.abs(to - from), tt.speed, tt.accel, t - m.t0);
    return { s: from + way * at.s, speed: way * at.speed, stop: m.stop, standing: false, open: false, way, left };
  }
  const next = tt.marks[(lo + 1) % tt.marks.length];
  return { s: tt.stops[m.stop], speed: 0, stop: m.stop, standing: true, open: t - m.t0 >= DOORS_OPEN && left > DOORS_SHUT, way: next.leg && next.leg[1] < next.leg[0] ? -1 : 1, left };
}

/** When the run of a timetable next stands at one of its stops after an hour (seconds from then; 0: it stands there now), and which way it leaves. */
export function nextAt(tt: Timetable, stop: number, hour: number): { wait: number; way: 1 | -1 } | undefined {
  const t = mod((finite(hour) ? hour : 0) + tt.phase, tt.cycle);
  let best: { wait: number; way: 1 | -1 } | undefined;
  tt.marks.forEach((m, k) => {
    if (m.leg || m.stop !== stop) return;
    const wait = t >= m.t0 && t < m.t1 ? 0 : mod(m.t0 - t, tt.cycle);
    const next = tt.marks[(k + 1) % tt.marks.length];
    if (!best || wait < best.wait) best = { wait, way: next.leg && next.leg[1] < next.leg[0] ? -1 : 1 };
  });
  return best;
}

/**
 * How late a run is (seconds; negative: early) whose own clock says `clock` when the world's says `hour`: the nearest way round, since a run
 * a whole round late is where it should be.
 */
export function lateness(tt: Timetable, hour: number, clock: number): number {
  const d = mod(hour - clock, tt.cycle);
  return d > tt.cycle / 2 ? d - tt.cycle : d;
}

/**
 * The hour a run held up on its way takes to go back the way it came (T738): the same place of its round on the way back. A round is the same
 * both ways, so it is there, going the other way. Standing at a stop it stays as it is.
 */
export function turnedBack(tt: Timetable, clock: number): number {
  const t = mod(clock + tt.phase, tt.cycle);
  const m = tt.marks.find((e) => t >= e.t0 && t < e.t1);
  if (!m?.leg) return clock;
  const [from, to] = m.leg;
  const back = tt.marks.find((e) => e.leg && e.leg[0] === to && e.leg[1] === from);
  return back ? clock + (back.t0 + (m.t1 - t) - t) : clock;
}

// --- The stretches of a line, and their way along the track --------------------------------------------------------------------------------

/** What of the graph of the nets a stretch is made from (`WorldNets`): its spans and its tracks. */
export interface LineNets extends NetsView {
  masterNode(i: number, j: number): Corner | undefined;
  span(net: string, i: number, j: number, d: 0 | 1): { made: boolean; corners?: Corner[]; field?: { gap: number; places: Corner[]; points: Array<{ x: number; y: number; heading: number }> } } | undefined;
}

/** A stretch of a line: its kind, the way it runs (0 east, 1 south), its row or column of wards, its first and last span. */
export interface Stretch {
  net: string;
  d: 0 | 1;
  k: number;
  from: number;
  to: number;
}

export const stretchKey = (s: Pick<Stretch, 'net' | 'd' | 'k' | 'from'>): string => `${s.net}:${s.d}:${s.k}:${s.from}`;

/** How many spans a run serves (at most `SERVICE_LIMITS.spans`): as many as it goes along and back in the seconds between two of its. */
export function spansServed(service: Pick<LineService, 'every' | 'stop'>, v: { speed: number; accel: number }, S: number): number {
  // A span of the usual length: a ward, and as much again by a third for the turns between two nodes that are not on one row.
  const leg = (WARD_SPACING * S * 4) / 3;
  return Math.min(SERVICE_LIMITS.spans, Math.max(1, Math.floor(service.every / (2 * (legTime(leg, v.speed, v.accel) + service.stop)))));
}

/** A span of a line by its place along it. */
const spanAt = (nets: LineNets, net: string, d: 0 | 1, k: number, o: number) => (d === 0 ? nets.span(net, o, k, 0) : nets.span(net, k, o, 1));

const sameCorner = (a: Corner, b: Corner): boolean => a[0] === b[0] && a[1] === b[1];

/** The borders of a route, each by its two corners (between the two corners of the gap of a span off the grid, T744, its way: no border of any other span). */
const bordersOf = (corners: readonly Corner[]): string[] => corners.slice(1).map((c, k) => [corners[k], c].map((p) => p.join(',')).sort().join(';'));

/**
 * Whether a span of a line is run (T738): it is made, and no other span of its kind that comes before it lies on a border of it: two that
 * share a stretch of a single track would send their trains one against the other. The rows before the columns, a line before the one after
 * it, a span before the next of its line (which may leave its node by the border the other came by).
 */
export function spanServed(nets: LineNets, net: string, d: 0 | 1, k: number, o: number): boolean {
  const span = spanAt(nets, net, d, k, o);
  if (!span?.made || !span.corners || span.corners.length < 2) return false;
  const mine = new Set(bordersOf(span.corners));
  const before: Array<readonly [0 | 1, number, number]> = [[d, k, o - 1], [d, k - 1, o - 1], [d, k - 1, o], [d, k - 1, o + 1]];
  // The rows whose spans may pass where a column does: of the wards around its two.
  if (d === 1) for (let j = o - 1; j <= o + 2; j++) for (let i = k - 2; i <= k + 1; i++) before.push([0, j, i]);
  return !before.some(([e, line, at]) => {
    const other = spanAt(nets, net, e, line, at);
    return !!other?.made && !!other.corners && bordersOf(other.corners).some((b) => mine.has(b));
  });
}

/**
 * The stretch of a line a span is of (the header): the spans of a line are taken `n` at a time from a place the seed draws; of those, the
 * ones run one after the other around this one. Undefined where the span is not run.
 */
export function stretchOf(nets: LineNets, net: string, d: 0 | 1, k: number, at: number, n: number, seed: number): Stretch | undefined {
  if (!spanServed(nets, net, d, k, at)) return undefined;
  const off = hash32(seed, d, k, SERVICE_SALTS.stretch) % n;
  const first = Math.floor((at - off) / n) * n + off;
  let from = at, to = at;
  while (from > first && spanServed(nets, net, d, k, from - 1)) from--;
  while (to < first + n - 1 && spanServed(nets, net, d, k, to + 1)) to++;
  return { net, d, k, from, to };
}

/**
 * The stretches of the lines of a kind that run on a border (T738): of the spans of the wards around it whose nodes hold it between them (the
 * others are not even traced), the ones run that lay it.
 */
export function stretchesOn(nets: LineNets, net: string, b: Border, n: number, seed: number): Stretch[] {
  const [p, q] = borderCorners(b);
  const ci = Math.floor(b.x / WARD_SPACING), cj = Math.floor(b.y / WARD_SPACING);
  const out = new Map<string, Stretch>();
  for (const d of [0, 1] as const)
    for (let j = cj - 1; j <= cj; j++)
      for (let i = ci - 1; i <= ci; i++) {
        const a = nets.masterNode(i, j), z = nets.masterNode(i + (d === 0 ? 1 : 0), j + (d === 1 ? 1 : 0));
        if (!a || !z) continue;
        const holds = ([x, y]: Corner) => x >= Math.min(a[0], z[0]) && x <= Math.max(a[0], z[0]) && y >= Math.min(a[1], z[1]) && y <= Math.max(a[1], z[1]);
        if (!holds(p) || !holds(q)) continue;
        const corners = nets.span(net, i, j, d)?.corners ?? [];
        if (!corners.some((c, k) => k + 1 < corners.length && ((sameCorner(c, p) && sameCorner(corners[k + 1], q)) || (sameCorner(c, q) && sameCorner(corners[k + 1], p))))) continue;
        const s = stretchOf(nets, net, d, d === 0 ? j : i, d === 0 ? i : j, n, seed);
        if (s) out.set(stretchKey(s), s);
      }
  return [...out.values()];
}

/** The way of a stretch along the track, its stops on it (tiles from its beginning) and the nodes of the wards they are at. */
export interface LineWay {
  path: TrackPath;
  stops: number[];
  nodes: Corner[];
}

/**
 * The way of a stretch (the header): the track along its spans from its first node to its last, by the arcs of its turns, and where the middle
 * of a train `long` tiles long stands at every stop: beside the node, on the platforms, off the crossing and off its arcs (after the
 * node the way the line runs; at the last one, before it). Two stretches one after the other stop on the two sides of the node they share: their
 * trains never stand on the same tile. A stop too near the one before is passed. `layer`: the level its net lies at (T851: under the ground too).
 * Undefined where the track is not whole, or too short for two stops.
 */
export function lineWay(nets: LineNets, s: Stretch, long: number, radius: number, layer: NetLevel = 'ground'): LineWay | undefined {
  const S = nets.S;
  const corners: Corner[] = [];
  const heads: number[] = [];
  // The points of the way one after the other, each on the track with the heading of who runs it: the middle of every border of the route
  // (always on its straight: an arc takes at most eight of its eighteen tiles from either end), and along a way of the field (T744) the
  // middle of each of its pieces. `firsts`: for each span, the point on its first border, beside its node.
  const mids: Array<{ x: number; y: number; heading: number }> = [];
  const firsts: number[] = [];
  const places = new Map<string, readonly [number, number]>();
  for (let o = s.from; o <= s.to; o++) {
    const span = spanAt(nets, s.net, s.d, s.k, o);
    if (!span?.made || !span.corners || span.corners.length < 2) return undefined;
    heads.push(corners.length ? corners.length - 1 : 0);
    firsts.push(mids.length);
    span.corners.forEach(([x1, y1], k) => {
      if (!k) return;
      const [x0, y0] = span.corners![k - 1];
      if (span.field && k - 1 === span.field.gap) {
        mids.push(...span.field.points);
        for (const [px, py] of span.field.places) places.set(`${px},${py}`, [px, py]);
      } else mids.push({ x: ((x0 + x1) / 2) * S, y: ((y0 + y1) / 2) * S, heading: Math.atan2(x1 - x0, y1 - y0) });
    });
    if (corners.length) corners.pop();
    corners.push(...span.corners);
    // A span whose first border, or whose last, is its way (a way that starts at its node) has no straight to stop on.
    if (span.field && (span.field.gap === 0 || span.field.gap === span.corners.length - 2)) return undefined;
  }
  for (const [x, y] of corners) for (const [px, py] of [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]] as const) places.set(`${px},${py}`, [px, py]);
  const index = tracksOf(nets, places.values());
  const path = index.through(mids, layer);
  if (!path) return undefined;
  const at = (k: number): number | undefined => path.near(mids[k].x, mids[k].y, mids[k].heading);
  const half = long / 2, clear = Math.max(10, radius + 0.5 + half);
  const nodes: Array<{ s: number; node: Corner }> = [];
  for (let h = 0; h < heads.length; h++) {
    const m = at(firsts[h]);
    if (m === undefined) return undefined;
    nodes.push({ s: m - S / 2 + clear, node: corners[heads[h]] });
  }
  const end = at(mids.length - 1);
  if (end === undefined) return undefined;
  const last = end + S / 2 - clear;
  const first = nodes[0];
  if (first.s - half < -1e-6 || last + half > path.len + 1e-6 || last - first.s < SERVICE_LIMITS.leg) return undefined;
  const kept = [first];
  for (const n of nodes.slice(1)) if (n.s - kept[kept.length - 1].s >= SERVICE_LIMITS.leg && last - n.s >= SERVICE_LIMITS.leg) kept.push(n);
  kept.push({ s: last, node: corners[corners.length - 1] });
  return { path, stops: kept.map((n) => n.s), nodes: kept.map((n) => n.node) };
}

/** The seconds the round of a stretch is ahead of the hour of the world: a hash of the line and the stretch, so the trains of a world do not all leave at once. */
export const phaseOf = (seed: number, s: Stretch): number => hash32(seed, s.d * 65536 + (s.k & 0xffff), s.from, SERVICE_SALTS.hour) % 86_400;

// --- Words of the world ------------------------------------------------------------------------------------------------------------------

/** What the world says of a run of a line and of the cars of a train. */
export const TRAIN_WORDS = {
  /** To who rides one: it stands at a stop, at an end of its line, it leaves. */
  stop: 'La corsa è ferma: si sale e si scende.',
  end: 'Capolinea: da qui la corsa torna indietro.',
  leaves: 'La corsa riparte.',
  held: 'La corsa è ferma: qualcosa ingombra il binario.',
  back: 'Il binario non si libera: la corsa torna indietro.',
  /** Why not: a run is not driven nor held nor broken; one gets on and off where it stands. */
  helm: 'È una corsa di linea: segue il suo orario, non si guida.',
  board: 'La corsa è in marcia: si sale quando è ferma.',
  off: 'La corsa è in marcia: si scende quando è ferma.',
  spared: 'È una corsa di linea: non si tocca.',
  /** The cars of a train. */
  couple: 'Aggancia la carrozza',
  uncouple: 'Sgancia la carrozza',
  coupled: 'Agganci la carrozza: seguirà le altre.',
  uncoupled: 'Sganci la carrozza: resta qui.',
  moving: 'Prima il treno si deve fermare.',
  none: 'Nessuna carrozza qui accanto sul binario.',
} as const;
