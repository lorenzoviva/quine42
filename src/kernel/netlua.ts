// The low primitives of the nets for Lua (T732, C10 of docs/design/catena-delle-scale.md § 6.3, level 3; T679 § 9.3; ADR-0398): what a
// module that decides in Lua while the world runs may read and ask of the nets, behind `Host` as every new name (rule 1). Reads are copies,
// of the loaded places only (never where a place not loaded lies: it would make the world depend on what is loaded), within ceilings
// (rule 7: bounded searches, bounded lists); what is asked is checked by the kernel (rule 2) and counted (rule 8e: an ask is a content of
// the hour; a ride a body at a time).
//
// Pure: the tiles of a seat (`seatTiles`), the nearest tile of a net (`nearestOn`), the way along it (`routeOn`, every step within the
// step: rule 10), the points a ride is given (`readPoints`), why an ask does not come in (`askErrors`). The kernel gives the accessors.

import { LUA_LIMITS } from './contract';
import { STEP } from './network';
import { NET_LEVELS, NET_LIMITS, STRIPS, STRIP_TRAITS, WORKS, type GroundWork, type NetLevel, type NetType, type StripKind } from './worldnet';
import type { PlaceSeat } from './netseat';

/**
 * The ceilings of the primitives (rule 7): how far `net_near` and `net_spots` look (tiles), how many tiles `net_route` visits and how long a
 * way it gives, how far apart the two nodes of an ask are (places), how many asks a world keeps, how many points a ride follows, how fast a
 * body is carried along a net (tiles a second, default `speed`, at most `maxSpeed`), how many rounds a closed ride may run (`maxLaps`), how
 * far aside from the way a lane may lie (`maxLane`, tiles), how far from the way a rider may be before the ride lets them go (tiles), how
 * many bodies ride at once, how many asks a module makes in an hour of the world; how far from a way off the ground its first point may be
 * (T740: the lift of its mouth, the kerb of the widest section).
 */
export const NET_LUA = { near: 24, visits: 8192, route: 512, spots: 24, reach: 16, asks: 64, points: 512, speed: 6, maxSpeed: 12, maxLaps: 12, maxLane: 3, off: 1.5, riders: 32, hourly: 4, lift: NET_LIMITS.half } as const;

/** The ceilings of what goes along the roads by itself (T839), as the Contract says them. */
export const ROADS = LUA_LIMITS.roads;

/** A tile of a net as Lua reads it (`world.net_at`). */
export interface NetTile {
  net: string;
  strip: StripKind;
  /** Its level (a quarter of a tile each), absolute: the profile of its seat. */
  level: number;
  work: GroundWork;
  /** 1 on the square of a node, 2 on the arc of a curve. */
  node: number;
  layer: NetLevel;
  /** Whether a body walks its strip. */
  walk: boolean;
}

/** The tiles of the nets a place holds at a tile (row × size + column): on every level, the seat that lies there and those that pass. */
export function seatTiles(seat: PlaceSeat, i: number): NetTile[] {
  const out: NetTile[] = [];
  if (!Number.isInteger(i) || i < 0 || i >= seat.size * seat.size) return out;
  for (const layer of NET_LEVELS) {
    const l = seat.layers[layer];
    if (!l) continue;
    const n = l.net[i];
    if (n) {
      const strip = STRIPS[l.strip[i] - 1];
      out.push({ net: seat.nets[n - 1], strip, level: l.level[i], work: WORKS[l.work[i]] ?? 'level', node: l.node[i], layer, walk: STRIP_TRAITS[strip].walk });
    }
    for (const p of l.passes) if (p.i === i) out.push({ net: p.net, strip: p.strip, level: p.level, work: WORKS[p.work] ?? 'level', node: 0, layer, walk: STRIP_TRAITS[p.strip].walk });
  }
  return out;
}

/** What a way along a net reads of a tile: its level where the net lies there on the ground and a body walks it; undefined elsewhere. */
export type WayAt = (x: number, y: number) => number | undefined;

/** The nearest tile within `r` of (x, y) where `at` answers (Chebyshev rings, the first in reading order on a ring); undefined where none. */
export function nearestOn(x: number, y: number, r: number, at: WayAt): { x: number; y: number; level: number } | undefined {
  const cx = Math.floor(x), cy = Math.floor(y), R = Math.max(0, Math.min(NET_LUA.near, Math.floor(r)));
  // Ring by ring, the nearest by the straight distance; a ring farther than the best found cannot hold a nearer one.
  let best: { x: number; y: number; level: number } | undefined, bestD = Infinity;
  for (let d = 0; d <= R && d <= bestD; d++)
    for (let ty = cy - d; ty <= cy + d; ty++)
      for (let tx = cx - d; tx <= cx + d; tx++) {
        if (Math.max(Math.abs(tx - cx), Math.abs(ty - cy)) !== d) continue;
        const e = Math.hypot(tx - cx, ty - cy);
        if (e >= bestD) continue;
        const level = at(tx, ty);
        if (level !== undefined) (best = { x: tx, y: ty, level }), (bestD = e);
      }
  return best;
}

/**
 * The way along a net from one of its tiles to another (`world.net_route`): the shortest by the four sides, on the tiles `at` answers, every
 * step within `STEP` (rule 10: a way a body walks). At most `NET_LUA.visits` tiles visited and `NET_LUA.route` long; undefined where there is none.
 */
export function routeOn(x0: number, y0: number, x1: number, y1: number, at: WayAt): Array<{ x: number; y: number }> | undefined {
  const sx = Math.floor(x0), sy = Math.floor(y0), gx = Math.floor(x1), gy = Math.floor(y1);
  if (at(sx, sy) === undefined || at(gx, gy) === undefined) return undefined;
  if (Math.abs(gx - sx) + Math.abs(gy - sy) > NET_LUA.route) return undefined;
  const key = (x: number, y: number) => `${x},${y}`;
  const from = new Map<string, string | null>([[key(sx, sy), null]]);
  const queue: Array<[number, number, number]> = [[sx, sy, at(sx, sy)!]];
  let found = sx === gx && sy === gy;
  for (let q = 0; q < queue.length && !found && from.size < NET_LUA.visits; q++) {
    const [x, y, l] = queue[q];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (from.has(k)) continue;
      const nl = at(nx, ny);
      if (nl === undefined || Math.abs(nl - l) > STEP) continue;
      from.set(k, key(x, y));
      if (nx === gx && ny === gy) {
        found = true;
        break;
      }
      queue.push([nx, ny, nl]);
    }
  }
  if (!found) return undefined;
  const out: Array<{ x: number; y: number }> = [];
  for (let k: string | null | undefined = key(gx, gy); k; k = from.get(k)) {
    const [x, y] = k.split(',').map(Number);
    out.push({ x, y });
    if (out.length > NET_LUA.route) return undefined;
  }
  out.reverse();
  centerRoute(out, at);
  return out;
}

/**
 * Slides right-angle corners of a shortest 4-connected way toward tiles with more margin inside the net (T781): keeps the exact length,
 * endpoints, 4-connectivity and step rule, while keeping a route along a wide seat (street, avenue, track) near its middle instead of hugging
 * one edge. Only called once a route has been found, never on a failed search.
 */
function centerRoute(out: Array<{ x: number; y: number }>, at: WayAt): void {
  if (out.length < 3) return;
  const key = (x: number, y: number) => `${x},${y}`;
  const levels = new Map<string, number | undefined>();
  const levelOf = (x: number, y: number): number | undefined => {
    const k = key(x, y);
    if (levels.has(k)) return levels.get(k);
    const v = at(x, y);
    levels.set(k, v);
    return v;
  };
  const scores = new Map<string, number>();
  const scoreOf = (x: number, y: number): number => {
    const k = key(x, y);
    const hit = scores.get(k);
    if (hit !== undefined) return hit;
    const lv = levelOf(x, y);
    if (lv === undefined) {
      scores.set(k, -1);
      return -1;
    }
    let s = 0;
    let ring1 = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nl = levelOf(x + dx, y + dy);
      if (nl !== undefined && Math.abs(nl - lv) <= STEP) (s += 2), ring1++;
    }
    for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      const nl = levelOf(x + dx, y + dy);
      if (nl !== undefined && Math.abs(nl - lv) <= STEP) (s += 1), ring1++;
    }
    if (ring1 === 8) {
      for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]] as const) {
        const nl = levelOf(x + dx, y + dy);
        if (nl !== undefined && Math.abs(nl - lv) <= STEP) s += 0.25;
      }
    }
    scores.set(k, s);
    return s;
  };
  const onPath = new Set(out.map((p) => key(p.x, p.y)));
  for (let pass = 0; pass < 12; pass++) {
    let changed = false;
    for (let i = 1; i < out.length - 1; i++) {
      const a = out[i - 1], b = out[i], c = out[i + 1];
      if (a.x === c.x || a.y === c.y) continue;
      const ax = a.x + c.x - b.x, ay = a.y + c.y - b.y;
      const ak = key(ax, ay);
      if (onPath.has(ak)) continue;
      const la = levelOf(a.x, a.y), lc = levelOf(c.x, c.y), lAlt = levelOf(ax, ay);
      if (la === undefined || lc === undefined || lAlt === undefined) continue;
      if (Math.abs(lAlt - la) > STEP || Math.abs(lAlt - lc) > STEP) continue;
      if (scoreOf(ax, ay) > scoreOf(b.x, b.y)) {
        onPath.delete(key(b.x, b.y));
        out[i] = { x: ax, y: ay };
        onPath.add(ak);
        changed = true;
      }
    }
    if (!changed) break;
  }
}

/** A number of a point read from Lua: a finite number, else undefined. */
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

/** A list as Lua gives it (a table counted from 1), at most `most` long: undefined when it is none, or longer. */
function listIn(raw: unknown, most: number): unknown[] | undefined {
  let list: unknown[] = [];
  if (Array.isArray(raw)) list = raw;
  else if (raw && typeof raw === 'object') {
    for (let k = 1; k <= most + 1; k++) {
      const v = (raw as Record<string, unknown>)[String(k)];
      if (v === undefined) break;
      list.push(v);
    }
  } else return undefined;
  return list.length <= most ? list : undefined;
}

/**
 * The points of a way a ride is given (`world.net_ride`): a list of `{x, y}` (or `{x, y}` as `[x, y]`), as `net_route` gives it or as a Lua
 * table spells it (a list, or a table with the keys 1, 2, …); the tiles they name, each beside the one before (the eight around). At most
 * `NET_LUA.points`; undefined where one of them is not a point, two are apart, or there are fewer than two.
 */
export function readPoints(raw: unknown): Array<[number, number]> | undefined {
  const list = listIn(raw, NET_LUA.points);
  if (!list || list.length < 2) return undefined;
  const out: Array<[number, number]> = [];
  for (const p of list) {
    if (!p || typeof p !== 'object') return undefined;
    const o = p as Record<string, unknown>;
    const x = num(Array.isArray(p) ? p[0] : (o.x ?? o['1'])), y = num(Array.isArray(p) ? p[1] : (o.y ?? o['2']));
    if (x === undefined || y === undefined) return undefined;
    const t: [number, number] = [Math.floor(x), Math.floor(y)];
    const last = out[out.length - 1];
    if (last && (Math.max(Math.abs(last[0] - t[0]), Math.abs(last[1] - t[1])) > 1 || (last[0] === t[0] && last[1] === t[1]))) return undefined;
    out.push(t);
  }
  return out;
}

/** Options for `world.net_ride(who, via, opts)` (T781): pace in tiles a second, whole rounds on a closed way, lateral offset in tiles. */
export interface RideOptions {
  speed: number;
  laps: number;
  lane: number;
}

/**
 * Reads the optional third argument of `world.net_ride(who, via, { speed, laps, lane })` without trusting Lua (rule 7): unknown keys,
 * non-finite values, speeds outside (0, `NET_LUA.maxSpeed`], non-integer or out-of-range laps outside [1, `NET_LUA.maxLaps`], or lanes
 * wider than `NET_LUA.maxLane` are refused (`undefined`). Absent or `nil` uses the defaults (`speed = NET_LUA.speed`, `laps = 1`, `lane = 0`).
 */
export function readRideOptions(raw: unknown): RideOptions | undefined {
  if (raw === undefined || raw === null) return { speed: NET_LUA.speed, laps: 1, lane: 0 };
  if (typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const o = raw as Record<string, unknown>;
  for (const k of Object.keys(o)) if (k !== 'speed' && k !== 'laps' && k !== 'lane') return undefined;
  let speed: number = NET_LUA.speed;
  let laps = 1;
  let lane = 0;
  if (o.speed !== undefined) {
    if (typeof o.speed !== 'number' || !Number.isFinite(o.speed) || o.speed <= 0 || o.speed > NET_LUA.maxSpeed) return undefined;
    speed = o.speed;
  }
  if (o.laps !== undefined) {
    if (typeof o.laps !== 'number' || !Number.isInteger(o.laps) || o.laps < 1 || o.laps > NET_LUA.maxLaps) return undefined;
    laps = o.laps;
  }
  if (o.lane !== undefined) {
    if (typeof o.lane !== 'number' || !Number.isFinite(o.lane) || Math.abs(o.lane) > NET_LUA.maxLane) return undefined;
    lane = o.lane;
  }
  return { speed, laps, lane };
}

/** Whether a way's last tile meets or touches its first (so `laps > 1` continues without jumping). */
export function isClosedWay(path: readonly [number, number][]): boolean {
  if (path.length < 2) return false;
  const a = path[0], b = path[path.length - 1];
  return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) <= 1;
}

/**
 * World coordinates of step `k` along `path`, offset laterally by `lane` tiles along the smooth normal of the way (T781). Using a symmetric
 * window along the tiles prevents 90° lane jumps at grid corners on curved seats. With `lane === 0`, returns the tile centre directly.
 */
export function rideTarget(path: readonly [number, number][], k: number, lane: number, closed: boolean): { x: number; y: number } {
  const [tx, ty] = path[k];
  if (!lane) return { x: tx + 0.5, y: ty + 0.5 };
  const sameEnd = closed && path.length > 2 && path[0][0] === path[path.length - 1][0] && path[0][1] === path[path.length - 1][1];
  const n = sameEnd ? path.length - 1 : path.length;
  const w = Math.max(1, Math.min(3, Math.floor(n / 4)));
  const i = closed ? ((k % n) + n) % n : Math.max(0, Math.min(path.length - 1, k));
  const prev = closed ? path[(i - w + n) % n] : path[Math.max(0, i - w)];
  const next = closed ? path[(i + w) % n] : path[Math.min(path.length - 1, i + w)];
  let dx = next[0] - prev[0], dy = next[1] - prev[1];
  let len = Math.hypot(dx, dy);
  if (len < 1e-6) {
    const a = closed ? path[(i - 1 + n) % n] : path[Math.max(0, i - 1)];
    const b = closed ? path[(i + 1) % n] : path[Math.min(path.length - 1, i + 1)];
    dx = b[0] - a[0];
    dy = b[1] - a[1];
    len = Math.hypot(dx, dy);
  }
  if (len < 1e-6) return { x: tx + 0.5, y: ty + 0.5 };
  return { x: tx + 0.5 + (-dy / len) * lane, y: ty + 0.5 + (dx / len) * lane };
}

/** An ask of a span (`world.net_ask`), as the world keeps it: who asked, of which kind, between which two nodes, when. */
export interface NetAsk {
  id: string;
  net: string;
  from: [number, number];
  to: [number, number];
  by: string;
  at: number;
}

/** A corner (a node: the north-west corner of the place it names) read from Lua: `{x, y}` in places, integers. */
export function readCorner(raw: unknown): [number, number] | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const o = raw as Record<string, unknown>;
  const x = num(o.x ?? o['1']), y = num(o.y ?? o['2']);
  return x !== undefined && y !== undefined && Number.isInteger(x) && Number.isInteger(y) && Math.abs(x) < 1e6 && Math.abs(y) < 1e6 ? [x, y] : undefined;
}

/**
 * Why an ask of a span does not come in (the kernel's check, rule 2), or undefined: a kind of the world that runs on the borders, two nodes
 * apart and within `NET_LUA.reach` places of each other, the same ask not kept already, room among the asks of the world.
 */
export function askErrors(kind: Pick<NetType, 'support' | 'offGrid'> | undefined, from: [number, number] | undefined, to: [number, number] | undefined, asks: readonly NetAsk[], net: string): string | undefined {
  if (!kind) return 'nessun tipo di rete del mondo con questo nome';
  if (kind.support !== 'border' && !kind.offGrid) return 'una rete del campo non corre sui confini';
  if (!from || !to) return 'due nodi {x, y}, interi, in luoghi';
  if (from[0] === to[0] && from[1] === to[1]) return 'i due nodi sono lo stesso';
  if (Math.max(Math.abs(from[0] - to[0]), Math.abs(from[1] - to[1])) > NET_LUA.reach) return `i due nodi distano più di ${NET_LUA.reach} luoghi`;
  if (asks.some((a) => a.net === net && ((a.from[0] === from[0] && a.from[1] === from[1] && a.to[0] === to[0] && a.to[1] === to[1]) || (a.from[0] === to[0] && a.from[1] === to[1] && a.to[0] === from[0] && a.to[1] === from[1])))) return 'la stessa tratta è già chiesta';
  if (asks.length >= NET_LUA.asks) return `il mondo tiene già ${NET_LUA.asks} tratte chieste`;
  return undefined;
}

/** The asks a file of the world keeps (`world/nets.json → asks`), read without trusting it. */
export function readAsks(raw: unknown): NetAsk[] {
  if (!Array.isArray(raw)) return [];
  const out: NetAsk[] = [];
  for (const a of raw.slice(0, NET_LUA.asks)) {
    if (!a || typeof a !== 'object') continue;
    const o = a as Record<string, unknown>;
    const from = readCorner(o.from && Array.isArray(o.from) ? { x: o.from[0], y: o.from[1] } : undefined);
    const to = readCorner(o.to && Array.isArray(o.to) ? { x: o.to[0], y: o.to[1] } : undefined);
    if (typeof o.id !== 'string' || !/^ask-\d{1,6}$/.test(o.id) || typeof o.net !== 'string' || !/^net\.[a-z0-9-]{1,40}$/.test(o.net) || !from || !to || typeof o.by !== 'string' || o.by.length > 60 || typeof o.at !== 'number' || !Number.isFinite(o.at)) continue;
    out.push({ id: o.id, net: o.net, from, to, by: o.by, at: o.at });
  }
  return out;
}

// --- What rolls along the roads by itself (T839, ADR-0461) ----------------------------------------------------------------------------

/** What a module says of a vehicle it sends along a road (`world.net_drive`), read: how fast, how far to the right of the middle, and the rest of `RideAsk` (wheelrides.ts). */
export interface WheelOptions {
  speed: number;
  lane: number;
  after: boolean;
  turn: boolean;
  start: boolean;
  near: number;
  wait: number;
  stand: number;
  gate?: { from: number; open: number; every: number };
  across?: number;
  patience?: number;
  service: boolean;
  /** The body that sits at its controls, where it begins. */
  driver?: number;
}

/** The options of who is sent along a road, without trusting them (rule 7): undefined when one is not known, or out of the ceilings. */
export function readWheelOptions(raw: unknown): WheelOptions | undefined {
  const out: WheelOptions = { speed: NET_LUA.speed, lane: 0, after: false, turn: false, start: false, near: 0, wait: 0, stand: 0, service: false };
  if (raw === undefined || raw === null) return out;
  if (typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const most: Readonly<Record<string, readonly [number, number]>> = { speed: [0.2, NET_LUA.maxSpeed], lane: [-NET_LUA.maxLane, NET_LUA.maxLane], near: [0, ROADS.near.value], across: [0, ROADS.across.value], wait: [0, ROADS.wait.value], stand: [0, ROADS.wait.value], patience: [1, ROADS.patience.value] };
  for (const [k, v] of Object.entries(raw)) {
    if (k === 'after' || k === 'turn' || k === 'start' || k === 'service') {
      if (typeof v !== 'boolean') return undefined;
      out[k] = v;
    } else if (k === 'gate') {
      // The times of a way that comes and goes: all three said, within the longest one waits.
      const { from, open, every, ...rest } = (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>;
      if (Object.keys(rest).length || ![from, open, every].every((n) => typeof n === 'number' && n >= 0 && n <= ROADS.wait.value) || !((every as number) >= 1) || !((open as number) > 0)) return undefined;
      out.gate = { from: from as number, open: open as number, every: every as number };
    } else if (k === 'driver') {
      if (typeof v !== 'number' || !Number.isInteger(v)) return undefined;
      out.driver = v;
    } else if (Object.hasOwn(most, k)) {
      if (typeof v !== 'number' || !(v >= most[k][0] && v <= most[k][1])) return undefined;
      out[k as 'speed' | 'lane' | 'near' | 'across' | 'wait' | 'stand' | 'patience'] = v;
    } else return undefined;
  }
  return out;
}

/** The middle of a road as a module gives it, point by point (`{x=, y=}`, any point of the world): undefined when it is not one, or longer than the ceilings. */
export function readRoadWay(raw: unknown): Array<[number, number]> | undefined {
  const list = listIn(raw, ROADS.points.value);
  if (!list || list.length < 2) return undefined;
  const out: Array<[number, number]> = [];
  let long = 0;
  for (const p of list) {
    const { x, y } = (p && typeof p === 'object' ? p : {}) as { x?: unknown; y?: unknown };
    if (typeof x !== 'number' || typeof y !== 'number' || !(Math.abs(x) <= 1e7) || !(Math.abs(y) <= 1e7)) return undefined;
    if (out.length) long += Math.hypot(x - out[out.length - 1][0], y - out[out.length - 1][1]);
    out.push([x, y]);
  }
  return long >= 0.5 && long <= ROADS.way.value ? out : undefined;
}
