// The works sites of the nets on the land already seen (T733, C11 of the chain of docs/design/catena-delle-scale.md §§ 7, 8.2; the author's
// D1 A to T696: the ladder with the works sites, never a demolition; ADR-0403). A universe that receives its kinds of net after its places
// were seen does not write them over: where a seat finds its room on the seen land it is laid there by a **works site**, an enterprise of
// the world in phases, and the plan of every place it touches takes a **revision** (`ChunkPlan.works`). The place is not composed again:
// the program of its environment does not run, its lots, its structures, its things and what a wanderer changed stay; only the free tiles
// of the strip change.
//
// - **The land** (`landOf`, `landText`): what a seen place leaves free, tile by tile, surveyed once when the universe receives its nets and
//   written (`world/nets.json → land`): open ground one walks and what grows on it, never a wall, a lot, the box of a structure, a water,
//   nor a tile a wanderer changed (`touchedTiles`: a dig, an edit, a water that flowed, a thing put down). The graph of the nets reads from
//   it the room of every border (`borderRoom`) and of every corner (`cornerRooms`), and its ladder decides (`worldnet.ts`): the whole
//   section, the narrow one, a way round, the terminus.
// - **The revision** (`PlanWorks`): the texts of the seats of the sides and of the nodes of the corners the works lay on the place (as the
//   mark of the nets has them, `netsign.ts`), and of each works site that touches it (`SitePart`) which sides and corners are its, when it
//   began and the stage it reached there. Written once, read without trusting; what is written wins over what is computed.
// - **The site** (`sitePlace`): what the works are on the tiles of the place at their stage. The **fences** (1): the strip is enclosed, with
//   gaps where the ways of the place cross it and every few tiles, so nobody is closed in; the **bed** (2): the strip cleared to bare
//   ground; the **seat** (3): the terrains of its strips; the **furniture** (4): the fences go, the spots are furnished. A stage lasts a day
//   of the world (`stageAt`).
//
// Pure: the kernel says what the tiles of the place are, this says what the works make of them.

import { isVoid, crossingOf } from './nature';
import { NET_LIMITS, borderPlaces, type Border, type NetSide } from './worldnet';
import { SIGN_LIMITS } from './netsign';
import type { SeatGround } from './netseat';
import { NO_WORK, emptyWorks, type PlaceWorks } from './seatworks';
import type { TerrainDef } from './types';

/** How deep from a side a survey measures the room of a seat (the widest half a section has), and how wide the square of a corner (the largest radius). */
export const ROOM_DEPTH = NET_LIMITS.half;
export const CORNER_DEPTH = NET_LIMITS.radius;

// --- The land: what a seen place leaves free -----------------------------------------------------------------------------------------

/**
 * Whether a terrain is land a seat may be laid on (the first way of the ladder: «solo caselle libere: prato, sterrato, alberi»): ground a
 * body walks outdoors, or what grows on it and a path is cut through; never the void, a water, a rock, a wall, a door, a floor.
 */
export function openLand(t: TerrainDef | undefined): boolean {
  if (!t || isVoid(t) || t.indoor || t.layer === 'liquid' || t.layer === 'wall' || t.layer === 'door' || t.layer === 'rock') return false;
  return t.solid ? t.layer === 'vegetation' : crossingOf(t) === 'walk';
}

/**
 * The land of a seen place (the header): 1 on every tile a seat may be laid on, 0 where the place holds it. `tiles` its codes as it is laid
 * (row by row); `held`, what the kernel knows beyond the terrain: its lots, the boxes of its structures, its fords and piers, what a
 * wanderer changed or put down; `bridged`, a water a seat crosses on a low bridge (one a body swims, whose surface is the level its tile
 * keeps once something is built over it: so the bridge moves no level of the place).
 */
export function landOf(tiles: string, S: number, palette: Readonly<Record<string, TerrainDef>>, held: (i: number) => boolean, bridged?: (i: number) => boolean): Uint8Array {
  const out = new Uint8Array(S * S);
  for (let i = 0; i < S * S; i++) if (!held(i) && (openLand(palette[tiles[i]]) || (palette[tiles[i]]?.layer === 'liquid' && !!bridged?.(i)))) out[i] = 1;
  return out;
}

/**
 * The tiles of a place a wanderer changed, as its plan has them (criterion 13: nothing of a wanderer is touched): what was written after the
 * layout (`edits`), dug or raised (`digs`), the water that flowed (`water`), the cover that became a thing (`uncovered`). The plan does not
 * say who wrote an edit: every change after the layout counts, the world's own too. What stands on the place (a thing moved and put down, a
 * house of a venture, a vehicle left) is the kernel's to add: it is in the state of the world, not in the plan.
 */
export function touchedTiles(plan: { edits?: unknown; digs?: unknown; water?: unknown; uncovered?: unknown }, S: number): Set<number> {
  const out = new Set<number>();
  const add = (k: unknown): void => {
    const i = typeof k === 'number' ? k : typeof k === 'string' && /^\d{1,6}$/.test(k) ? Number(k) : NaN;
    if (Number.isInteger(i) && i >= 0 && i < S * S) out.add(i);
  };
  for (const part of [plan.edits, plan.digs, plan.water]) if (part && typeof part === 'object' && !Array.isArray(part)) for (const k of Object.keys(part as object)) add(k);
  if (Array.isArray(plan.uncovered)) for (const u of plan.uncovered) if (u && typeof u === 'object') add((u as { tile?: unknown }).tile);
  return out;
}

/** A survey as a text: a hex digit every four tiles, row by row (the first tile the high bit). */
export function landText(free: ArrayLike<number>): string {
  let out = '';
  for (let i = 0; i < free.length; i += 4) out += ((free[i] ? 8 : 0) | (free[i + 1] ? 4 : 0) | (free[i + 2] ? 2 : 0) | (free[i + 3] ? 1 : 0)).toString(16);
  return out;
}

/** A survey read from its text without trusting it (rule 7): the tiles of a place of side `S`, or undefined where the text is not one. */
export function readLand(text: unknown, S: number): Uint8Array | undefined {
  const n = S * S;
  if (typeof text !== 'string' || text.length !== Math.ceil(n / 4) || !/^[0-9a-f]*$/.test(text)) return undefined;
  const out = new Uint8Array(n);
  for (let k = 0; k < text.length; k++) {
    const d = parseInt(text[k], 16);
    for (let b = 0; b < 4 && k * 4 + b < n; b++) if (d & (8 >> b)) out[k * 4 + b] = 1;
  }
  return out;
}

/** The free tiles across a side of a place (west, east, north, south), the fewest over the tiles of the side: how deep a seat may lie from it, up to `cap`. */
export function sideRoom(free: ArrayLike<number>, S: number, side: NetSide, cap = ROOM_DEPTH): number {
  let room = Math.min(cap, S);
  for (let t = 0; t < S && room > 0; t++) {
    let d = 0;
    for (; d < room; d++) {
      const c = side === 0 ? d : side === 1 ? S - 1 - d : t, r = side === 2 ? d : side === 3 ? S - 1 - d : t;
      if (!free[r * S + c]) break;
    }
    room = d;
  }
  return room;
}

/** The free square at a corner of a place (0 its north-west, 1 its north-east, 2 its south-west, 3 its south-east), in tiles a side, up to `cap`. */
export function cornerRoom(free: ArrayLike<number>, S: number, q: number, cap = CORNER_DEPTH): number {
  const at = (u: number, v: number) => free[(q & 2 ? S - 1 - v : v) * S + (q & 1 ? S - 1 - u : u)];
  for (let k = 1; k <= Math.min(cap, S); k++) for (let u = 0; u < k; u++) if (!at(u, k - 1) || !at(k - 1, u)) return k - 1;
  return Math.min(cap, S);
}

/**
 * The room a border leaves a seat (`NetSource.room`): the tighter of its two sides, each from the survey of its place (`land`: undefined
 * where the place was not seen, and leaves all the room). Undefined where neither place was seen.
 */
export function borderRoom(b: Border, S: number, land: (cx: number, cy: number) => ArrayLike<number> | undefined): number | undefined {
  const [p, q] = borderPlaces(b);
  const before = land(p[0], p[1]), named = land(q[0], q[1]);
  if (!before && !named) return undefined;
  // The place before the border (north of it, west of it) meets it with its south or its east side; the place that names it with its north or its west.
  return Math.min(before ? sideRoom(before, S, b.axis === 0 ? 3 : 1) : ROOM_DEPTH, named ? sideRoom(named, S, b.axis === 0 ? 2 : 0) : ROOM_DEPTH);
}

/**
 * The free square each of the four places around a corner leaves at it (`NetSource.corner`: north-west, north-east, south-west,
 * south-east of the corner). Undefined where none of them was seen.
 */
export function cornerRooms(x: number, y: number, S: number, land: (cx: number, cy: number) => ArrayLike<number> | undefined): [number, number, number, number] | undefined {
  // The place north-west of the corner meets it with its own south-east corner, and so on.
  const around: Array<[number, number, number]> = [[x - 1, y - 1, 3], [x, y - 1, 2], [x - 1, y, 1], [x, y, 0]];
  const lands = around.map(([cx, cy]) => land(cx, cy));
  if (!lands.some(Boolean)) return undefined;
  return around.map(([, , q], k) => (lands[k] ? cornerRoom(lands[k]!, S, q) : CORNER_DEPTH)) as [number, number, number, number];
}

// --- The revision of a plan -----------------------------------------------------------------------------------------------------------

/** The version of the revision a plan carries (`PlanWorks.v`). */
export const WORKS_MARK = 1;

/** The stages of a works site, in their order: what a place of it shows from each on. Stage 0: decided, nothing on the ground yet. */
export const SITE_STAGES = ['fence', 'bed', 'seat', 'furnish'] as const;
export type SiteStage = (typeof SITE_STAGES)[number];
/** The stage at which a works site is done: its seat laid, its fences gone, its spots furnished. */
export const SITE_DONE = SITE_STAGES.length;
/** Days of the world a stage lasts. */
export const SITE_STAGE_DAYS = 1;
/** Tiles between two gaps of a fence, along the world: wherever one stands by a works site, a way across it is at most three tiles away. */
export const SITE_GAP = 6;
/** The ceilings of a revision (rule 7): the works sites a place is part of, the characters of an id. */
export const SITE_LIMITS = { parts: 16, id: 96 } as const;

/** A works site on a place: which, the sides (a mask: west 1, east 2, north 4, south 8) and the corners (north-west 1, north-east 2, south-west 4, south-east 8) of the place that are its, when it began (seconds of the world), the stage it reached here. */
export interface SitePart {
  id: string;
  start: number;
  stage: number;
  sides: number;
  corners: number;
}

/**
 * The revision of a plan (`ChunkPlan.works`): the seats the works sites lay on its sides and the nodes at its corners, as texts
 * (`borderText`, `nodeText` of netsign.ts: what the mark of the nets has for a place born with them), and its works sites. `at`, the second
 * of the world its tiles last changed: who was saved standing there before goes back safely. Written only by the kernel.
 */
export interface PlanWorks {
  v: number;
  sides: [string, string, string, string];
  corners: [string, string, string, string];
  parts: SitePart[];
  at: number;
}

const ID_RE = /^[a-z0-9.:,;_-]{1,96}$/;

/** A revision read without trusting it (rule 7): texts within the ceilings of a signature, parts with whole masks and stages; else none. */
export function readPlanWorks(raw: unknown): PlanWorks | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as { v?: unknown; sides?: unknown; corners?: unknown; parts?: unknown; at?: unknown };
  const four = (v: unknown): v is [string, string, string, string] => Array.isArray(v) && v.length === 4 && v.every((t) => typeof t === 'string' && t.length <= SIGN_LIMITS.text);
  if (!Number.isInteger(r.v) || (r.v as number) < 1 || !four(r.sides) || !four(r.corners) || !Array.isArray(r.parts)) return undefined;
  const parts: SitePart[] = [];
  for (const p of r.parts.slice(0, SITE_LIMITS.parts)) {
    if (!p || typeof p !== 'object') continue;
    const { id, start, stage, sides, corners } = p as Record<string, unknown>;
    const mask = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 15;
    if (typeof id !== 'string' || !ID_RE.test(id) || typeof start !== 'number' || !Number.isFinite(start) || !Number.isInteger(stage) || (stage as number) < 0 || (stage as number) > SITE_DONE || !mask(sides) || !mask(corners)) continue;
    if (!parts.some((o) => o.id === id)) parts.push({ id, start, stage: stage as number, sides, corners });
  }
  if (!parts.length) return undefined;
  return { v: r.v as number, sides: [...r.sides], corners: [...r.corners], parts, at: typeof r.at === 'number' && Number.isFinite(r.at) ? r.at : 0 };
}

/** The stage a works site has reached by the clock of the world: the fences as it begins, then a stage every `SITE_STAGE_DAYS` days (`day`: its seconds). */
export function stageAt(start: number, now: number, day: number): number {
  if (!Number.isFinite(start) || !Number.isFinite(now) || !(day > 0)) return 1;
  return Math.max(1, Math.min(SITE_DONE, 1 + Math.floor((now - start) / (SITE_STAGE_DAYS * day))));
}

/** Whether every works site of a revision is done. */
export const worksDone = (w: Pick<PlanWorks, 'parts'>): boolean => w.parts.every((p) => p.stage >= SITE_DONE);

/**
 * A works site added to the revision of a place: its texts on the sides and at the corners that are its (a side already written stays as
 * written: what is written wins; a corner takes the node as it is now, with the new arm), its part at stage 0. The same site twice is once.
 */
export function addPart(old: PlanWorks | undefined, site: { id: string; start: number; sides: ReadonlyArray<readonly [NetSide, string]>; corners: ReadonlyArray<readonly [number, string]> }, now: number): PlanWorks {
  const out: PlanWorks = old ? { v: old.v, sides: [...old.sides], corners: [...old.corners], parts: old.parts.map((p) => ({ ...p })), at: old.at } : { v: WORKS_MARK, sides: ['', '', '', ''], corners: ['', '', '', ''], parts: [], at: now };
  if (out.parts.some((p) => p.id === site.id) || out.parts.length >= SITE_LIMITS.parts) return out;
  let sides = 0, corners = 0;
  for (const [side, text] of site.sides) {
    if (!text) continue;
    if (!out.sides[side]) out.sides[side] = text;
    sides |= 1 << side;
  }
  for (const [q, text] of site.corners) {
    if (!text) continue;
    out.corners[q] = text;
    corners |= 1 << q;
  }
  if (!sides && !corners) return out;
  out.parts.push({ id: site.id, start: site.start, stage: 0, sides, corners });
  out.at = now;
  return out;
}

// --- The site on the tiles of a place ---------------------------------------------------------------------------------------------------

/** No stage: a tile no works site holds. */
export const NO_SITE = 255;

/** What the works sites of a place are on its tiles, at the stage each has reached. */
export interface PlaceSite {
  size: number;
  /** The stage of the works on each tile they hold (0 to `SITE_DONE`), `NO_SITE` elsewhere. */
  stage: Uint8Array;
  /** 1 where a fence stands: a wall on the ground while the works last. */
  fence: Uint8Array;
  /** The tiles still in the works (begun and not done): what a wanderer must not stand on for a stage to go on. */
  open: number;
  /** The code each tile of the works shows at its stage, where it is not the place's own. */
  codes: Map<number, string>;
  /** The spans and the masts of the nets over the ground at their stage (T740, `siteAerial`): undefined where none stands yet. */
  works?: PlaceWorks;
}

/**
 * The stage of the works on each tile their seat holds (`PlaceSite.stage`): a tile of the square of a node, or of a curve, has the stage of
 * the works sites of its corner (the furthest on: the node is paved with the first that reaches it); a tile of a strip that of the works
 * site of its side.
 */
export function siteStages(works: PlanWorks, seat: Pick<SeatGround, 'held' | 'nodes'>, S: number): Uint8Array {
  const out = new Uint8Array(S * S).fill(NO_SITE);
  const furthest = (pick: (p: SitePart) => boolean): number | undefined => {
    let best: number | undefined;
    for (const p of works.parts) if (pick(p) && (best === undefined || p.stage > best)) best = p.stage;
    return best;
  };
  const any = furthest(() => true) ?? 0;
  for (const i of seat.held) {
    const c = i % S, r = Math.floor(i / S);
    const q = (c >= S / 2 ? 1 : 0) + (r >= S / 2 ? 2 : 0);
    // The side whose strip the tile is of: the nearest of those the revision wrote.
    const depths: Array<[number, number]> = [[0, c], [1, S - 1 - c], [2, r], [3, S - 1 - r]];
    const side = depths.filter(([s]) => works.sides[s]).sort((a, b) => a[1] - b[1] || a[0] - b[0])[0]?.[0];
    const node = seat.nodes[i] ? furthest((p) => (p.corners & (1 << q)) !== 0) : undefined;
    out[i] = node ?? (side !== undefined ? furthest((p) => (p.sides & (1 << side)) !== 0) : undefined) ?? furthest((p) => (p.corners & (1 << q)) !== 0) ?? any;
  }
  return out;
}

/**
 * The works sites on the tiles of a place (`PlaceSite`). `seat`, the seat the revision lays (from its texts, on the tiles of the place as
 * they were laid); `open(i)`, whether the works may write the tile (land as the survey found it: never a wall, a lot, a water, a tile a
 * wanderer changed since); `way(i)`, a way of the place before the works (a path, a street of its own): the fence leaves a gap there;
 * `door(i)`, a door. `bed`, the code of the bare ground of the bed, laid where something grows (`grown(i)`: a tree, a bush; a ground one
 * walks already, a path of the place, stays as it is until its strip is laid). Where the place is `(cx, cy)`: the gaps are counted along the world.
 */
export function sitePlace(o: { size: number; cx: number; cy: number; works: PlanWorks; seat: Pick<SeatGround, 'held' | 'nodes' | 'codes' | 'closed'>; open: (i: number) => boolean; way: (i: number) => boolean; door: (i: number) => boolean; grown: (i: number) => boolean; bed: string; tiles: string }): PlaceSite {
  const S = o.size;
  const stage = siteStages(o.works, o.seat, S);
  const fence = new Uint8Array(S * S), codes = new Map<number, string>();
  let open = 0;
  const working = (i: number) => stage[i] !== NO_SITE && stage[i] >= 1 && stage[i] < SITE_DONE;
  for (const i of o.seat.held) {
    if (!o.open(i)) {
      stage[i] = NO_SITE;
      continue;
    }
    const st = stage[i];
    // The bed (2): the bare ground; the seat (3) and after: the terrain of its strip.
    const code = st >= 3 ? o.seat.codes.get(i) : st === 2 && !o.seat.closed.has(i) && o.grown(i) ? o.bed : undefined;
    if (code !== undefined && code !== o.tiles[i]) codes.set(i, code);
    if (working(i)) open++;
  }
  // The fences: the tiles of the works that give on the rest of the place, but where a way crossed the strip, by a door, and every few
  // tiles of the world along it.
  for (const i of o.seat.held) {
    if (!working(i)) continue;
    const c = i % S, r = Math.floor(i / S);
    let edge = false, byDoor = false;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nc = c + dx, nr = r + dy;
        if ((!dx && !dy) || nc < 0 || nr < 0 || nc >= S || nr >= S) continue;
        const n = nr * S + nc;
        if (o.door(n)) byDoor = true;
        if (!dx !== !dy && stage[n] === NO_SITE) edge = true;
      }
    if (!edge || byDoor || o.way(i)) continue;
    // Along the side its strip runs by: the world's tiles, so the gaps of two places meet.
    const along = Math.min(c, S - 1 - c) <= Math.min(r, S - 1 - r) ? o.cy * S + r : o.cx * S + c;
    if ((((along % SITE_GAP) + SITE_GAP) % SITE_GAP) === SITE_GAP >> 1) continue;
    fence[i] = 1;
  }
  return { size: S, stage, fence, open, codes };
}

/** The fences of a place as the wire says them (`ChunkView.site`): the tiles where one stands; undefined where there is none. */
export function siteView(site: Pick<PlaceSite, 'fence'> | undefined): number[] | undefined {
  if (!site) return undefined;
  const out: number[] = [];
  for (let i = 0; i < site.fence.length; i++) if (site.fence[i]) out.push(i);
  return out.length ? out : undefined;
}

/** The fences of a place read from the wire without trusting it (rule 7): tiles of the place, at most all of them; undefined where none. */
export function readSite(raw: unknown, S: number): PlaceSite | undefined {
  if (!Array.isArray(raw)) return undefined;
  const fence = new Uint8Array(S * S);
  let n = 0;
  for (const i of raw.slice(0, S * S)) if (Number.isInteger(i) && i >= 0 && i < S * S && !fence[i]) (fence[i] = 1), n++;
  return n ? { size: S, stage: new Uint8Array(S * S).fill(NO_SITE), fence, open: 0, codes: new Map() } : undefined;
}

// --- The ledger of the works sites of a world ------------------------------------------------------------------------------------------

/** A works site as the world keeps it (`world/nets.json → works`): its net, when it began, its places, how the ladder laid it. */
export interface SiteRecord {
  id: string;
  net: string;
  start: number;
  places: string[];
  narrowed?: true;
  detour?: true;
}

/** The works sites of a world read without trusting the file (rule 7): at most `max`, the last ones. */
export function readSites(raw: unknown, max = 4096): SiteRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: SiteRecord[] = [];
  for (const r of raw.slice(-max)) {
    if (!r || typeof r !== 'object') continue;
    const { id, net, start, places, narrowed, detour } = r as Record<string, unknown>;
    if (typeof id !== 'string' || !ID_RE.test(id) || typeof net !== 'string' || !/^net\.[a-z0-9][a-z0-9-]{0,39}$/.test(net) || typeof start !== 'number' || !Number.isFinite(start) || !Array.isArray(places)) continue;
    const keys = places.filter((k): k is string => typeof k === 'string' && /^-?\d{1,7},-?\d{1,7}$/.test(k)).slice(0, 512);
    if (!out.some((o) => o.id === id)) out.push({ id, net, start, places: keys, ...(narrowed === true ? { narrowed: true as const } : {}), ...(detour === true ? { detour: true as const } : {}) });
  }
  return out;
}

// --- The nets over the ground on the land already seen (T740) ----------------------------------------------------------------------

/**
 * The seat a works site lays on the tiles of a seen place without its spans (T740): a net over the ground asks of the land only the tiles of
 * its masts (docs/design/catena-delle-scale.md § 6.3, point 5), so the tiles under a span are never fenced, cleared nor paved. A tile of a
 * span that a seat on the ground holds too stays the ground's.
 */
export function siteSeat<T extends Pick<SeatGround, 'held' | 'strips' | 'works'>>(seat: T): T {
  const w = seat.works;
  if (!w?.spans) return seat;
  const held = new Set<number>();
  for (const i of seat.held) if (w.span[i] === NO_WORK || seat.strips[i] || w.mast[i] !== NO_WORK) held.add(i);
  return { ...seat, held };
}

/**
 * The spans and the masts of a seen place at the stage of its works sites (T740): a mast where the survey found its tile free and nothing
 * was written on it since (the site kept it: `PlaceSite.stage`), from the bed (2): the masts rise first; a span from the seat (3) of the
 * works of its side. A mast whose tile is not free is not built (the span is longer there); nothing of a wanderer is touched (criterion 13).
 */
export function siteAerial(works: PlanWorks, seat: Pick<SeatGround, 'held' | 'nodes' | 'works'>, site: Pick<PlaceSite, 'stage'>, S: number): PlaceWorks | undefined {
  const w = seat.works;
  if (!w || (!w.spans && !w.masts)) return undefined;
  const spans = new Set<number>();
  for (let i = 0; i < S * S; i++) if (w.span[i] !== NO_WORK) spans.add(i);
  const stageOfSpan = siteStages(works, { held: spans, nodes: seat.nodes }, S);
  const out = emptyWorks(S);
  for (let i = 0; i < S * S; i++) {
    const m = site.stage[i];
    if (w.mast[i] !== NO_WORK && m !== NO_SITE && m >= 2) (out.mast[i] = w.mast[i]), out.masts++;
    if (w.span[i] !== NO_WORK && stageOfSpan[i] !== NO_SITE && stageOfSpan[i] >= 3) {
      out.span[i] = w.span[i];
      out.top[i] = w.top[i];
      out.spans++;
    }
  }
  return out.spans || out.masts ? out : undefined;
}
