// The low primitives of the nets for Lua (T732, C10 of docs/design/catena-delle-scale.md § 6.3, level 3; T679 § 9.3; ADR-0398): what a
// module that decides in Lua while the world runs may read and ask of the nets, behind `Host` as every new name (rule 1). Reads are copies,
// of the loaded places only (never where a place not loaded lies: it would make the world depend on what is loaded), within ceilings
// (rule 7: bounded searches, bounded lists); what is asked is checked by the kernel (rule 2) and counted (rule 8e: an ask is a content of
// the hour; a ride a body at a time).
//
// Pure: the tiles of a seat (`seatTiles`), the nearest tile of a net (`nearestOn`), the way along it (`routeOn`, every step within the
// step: rule 10), the points a ride is given (`readPoints`), why an ask does not come in (`askErrors`). The kernel gives the accessors.

import { STEP } from './network';
import { NET_LEVELS, NET_LIMITS, STRIPS, STRIP_TRAITS, WORKS, type GroundWork, type NetLevel, type NetType, type StripKind } from './worldnet';
import type { PlaceSeat } from './netseat';

/**
 * The ceilings of the primitives (rule 7): how far `net_near` and `net_spots` look (tiles), how many tiles `net_route` visits and how long a
 * way it gives, how far apart the two nodes of an ask are (places), how many asks a world keeps, how many points a ride follows, how fast a
 * body is carried along a net (tiles a second), how far from the way a rider may be before the ride lets them go (tiles), how many bodies
 * ride at once, how many asks a module makes in an hour of the world; how far from a way off the ground its first point may be (T740: the
 * lift of its mouth, the kerb of the widest section).
 */
export const NET_LUA = { near: 24, visits: 8192, route: 512, spots: 24, reach: 16, asks: 64, points: 512, speed: 6, off: 1.5, riders: 32, hourly: 4, lift: NET_LIMITS.half } as const;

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
  return out.reverse();
}

/** A number of a point read from Lua: a finite number, else undefined. */
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

/**
 * The points of a way a ride is given (`world.net_ride`): a list of `{x, y}` (or `{x, y}` as `[x, y]`), as `net_route` gives it or as a Lua
 * table spells it (a list, or a table with the keys 1, 2, …); the tiles they name, each beside the one before (the eight around). At most
 * `NET_LUA.points`; undefined where one of them is not a point, two are apart, or there are fewer than two.
 */
export function readPoints(raw: unknown): Array<[number, number]> | undefined {
  let list: unknown[];
  if (Array.isArray(raw)) list = raw;
  else if (raw && typeof raw === 'object') {
    list = [];
    for (let k = 1; k <= NET_LUA.points + 1; k++) {
      const v = (raw as Record<string, unknown>)[String(k)];
      if (v === undefined) break;
      list.push(v);
    }
  } else return undefined;
  if (list.length < 2 || list.length > NET_LUA.points) return undefined;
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
