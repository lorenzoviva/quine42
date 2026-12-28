// The stations of the lines (T739, C17 of the chain of docs/design/catena-delle-scale.md §§ 6.5, 8.2; docs/design/reti-su-piu-blocchi.md § 7.5;
// ADR-0412): where a line of rails on the ground passes the node of a ward its seat is a station's (`BorderSeat.station`): a platform on each
// side of the track, a level over the rails (`PLATFORM_RISE`: the floor of a car). What makes a stop of it is here:
//
// - **what is a station in words** (`railStop`): a structure or a thing of the library that says it is a station, a stop, the shed of a tram.
//   Such a structure stands on the lot of a station and nowhere else, such a thing on a platform and nowhere else: never again a station in a
//   world without rails, nor a tram shelter on a street no tram runs on;
// - **which place has the building** (`stopSides`, `stationRivals`): one of the places around the node that a platform runs along, drawn by
//   the seed; the others have their platform alone;
// - **its lot** (`stationLot`): behind the platform, a tile from it, its front toward the rails;
// - **what stands on a platform** (`stationSpots`): the shelter, the board of the runs, the sign of the line, a lamp, always on the row away
//   from the rails: the one beside them is of who waits and gets on (rule 10);
// - **what the board says** (`boardText`): when the next run of each way stands at the stop, from the timetable (`trains.ts`), without a call.
//
// Pure: a function of the texts a place signed (netsign.ts) and of the seed, so a station is where it was seen, whoever asks first.

import { hash32 } from './rng';
import type { SeatSpot } from './netspots';
import { FRONT_REACH, type SeatGround } from './netseat';
import { centredTrack } from './track';
import type { RunMark, Timetable } from './trains';
import { STRIPS, STRIP_TRAITS, type BorderSeat, type NetSide, type NetsView, type SpotRule, type StripKind } from './worldnet';

/** The id a place's mark has where the kernel laid a station on it (`PlanPrecinct.id`): a precinct of one place, of no voice. */
export const STATION_ID = 'station';
/** The model of the seed the building of a stop wears where the library has no station of its own. */
export const STATION_MODEL = 'impianto-stazione';
/** The module of the seed that stands on a spot of the board where the library has nothing made for it (T831: `madeFor` draws the world's own first). */
export const BOARD_MODULE = 'object.timetable';

/** The names of the spots of a platform (`SpotRule.name`). */
export const SHELTER_SPOT = 'station.shelter';
export const BOARD_SPOT = 'station.board';
/** The board of the runs on a platform under the ground (T851): lower than who reads it, since who stands there sees nothing over the head (`CUT_ABOVE`). */
export const UNDER_BOARD_SPOT = 'metro.board';
/** The tiles of the platform a shelter takes along it. */
export const SHELTER_TILES = 3;

/** The salt of the draw of the place that has the building of a stop. */
export const STATION_SALT = 7321;

// --- What is a station, in words -----------------------------------------------------------------------------------------------------------

/** What is a stop of a line by its first words: a station, a stop, a shelter, a shed. */
const STOP = /^(stazion(?:e|i|cina)|fermat[ae]|banchin[ae]|pensilin[ae]|scal[oi]|capolinea|caselli?|casello|rimess[ae]|deposit[oi]|tettoi[ae]|marciapied[ei]|tabellon[ei]|orari[oi]|station|stop|halt|platform|shelter|depot|shed|terminus|timetable)$/;
/** What stands for a station by its building (the rest of its name says of what). */
const HOUSE = /^(edificio|palazzina|fabbricato|casa|atrio|sala|building|hall|house)$/;
/** What runs on rails on the ground, and what runs under it. */
const RAIL = /\b(tram|tramvi\w*|tranvi\w*|tren[oi]|trenin[oi]|ferrovi\w*|ferrat[ae]|binari?o?|rotai[ae]|funicolar[ei]|locomotiv\w*|vagon\w*|viaggiatori|rail\w*|train\w*|streetcar\w*|tramway\w*)\b/;
const METRO = /\b(metro|metropolitan[ae]|sotterrane[ae]|underground|subway)\b/;
/** What a bare «station» is not a railway's by: the words after it, or before it. */
const OTHER = /\b(posta|servizio|radio\w*|meteo\w*|polizia|carabinieri|pompieri|vigili|pompaggio|sollevamento|ricerca|scientific\w*|spazial\w*|orbital\w*|balnear\w*|termal\w*|sciistic\w*|rifornimento|benzina|carburant\w*|sosta|ristoro|guardia|forestal\w*|elettric\w*|telegrafic\w*|diligenz\w*|corrier\w*|autobus|filobus|bus|marittim\w*|monta|navett\w*|taxi|lavoro|cottura|police|fire|power|space|weather|pumping|research|petrol|gas|filling|coach|post|way|relay|telegraph|broadcast\w*|orbiting)\b/;
const ARTICLES = new Set(['il', 'lo', 'la', 'i', 'gli', 'le', 'l', 'un', 'uno', 'una', 'the', 'a', 'an']);
/** Where the name of a thing ends and what is said of it begins. */
const LINK = /[,;:(—]| (?:di|del|dello|della|dei|degli|delle|dell|d|con|col|per|a|al|alla|ai|alle|in|nel|nella|su|sul|sulla|sotto|sopra|accanto|presso|vicino|davanti|dietro|of|by|with|near|at|for|beside|under|on|to|from) /;

const plain = (text: string): string => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/['’]/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Whether a structure or a thing is, by its name, a stop of what runs on rails (T739): `rail` a station, a stop, a shelter, a shed of a railway
 * or of a tram, `metro` the underground's; undefined for anything else: the inn by the station is an inn, a stage of the post or a police
 * station have no rails, and in a world of the void (`voids`) a station is a station of the void unless it says its trains.
 */
export function railStop(name: unknown, voids = false): 'rail' | 'metro' | undefined {
  if (typeof name !== 'string') return undefined;
  const text = plain(name.slice(0, 300));
  const cut = ` ${text} `.search(LINK);
  const head = (cut < 0 ? text : ` ${text} `.slice(0, cut)).trim().split(/[^a-z0-9]+/).filter((w) => w && !ARTICLES.has(w));
  const rest = cut < 0 ? '' : ` ${text} `.slice(cut);
  // Its noun: the first word that is a stop's (after an adjective or two), the last one of an English name («the old tram stop»).
  const noun = head.slice(0, 4).find((w) => STOP.test(w));
  const clause = `${head.join(' ')}${rest.split(/[,;:(—]/)[0]}`;
  if (!noun) return head.slice(0, 3).some((w) => HOUSE.test(w)) && /^\s*(?:del|dell|della|of)\s+(?:the\s+)?(?:stazione|station)\b/.test(rest) && !OTHER.test(clause) && !voids ? 'rail' : undefined;
  if (METRO.test(clause)) return 'metro';
  if (RAIL.test(clause)) return 'rail';
  // A bare station is a railway's; a bare stop, a bare shed may be of anything.
  return /^(stazion|station)/.test(noun) && !OTHER.test(clause) && !voids ? 'rail' : undefined;
}

/** The spot of a platform a thing of the library is made for by its name (T739): a tram shelter, the board of the trains; undefined where it is none. */
export function platformSpot(name: unknown): string | undefined {
  if (typeof name !== 'string' || railStop(name) !== 'rail') return undefined;
  const text = plain(name);
  return /\b(pensilin[ae]|tettoi[ae]|shelter)\b/.test(text) ? SHELTER_SPOT : /\b(tabellon[ei]|orari[oi]|timetable)\b/.test(text) ? BOARD_SPOT : undefined;
}

// --- The place that has the building -------------------------------------------------------------------------------------------------------

/** A side of a place a platform runs along: the side, the node of the ward the stop is at, the net and its line. */
export interface StopSide {
  side: NetSide;
  node: readonly [number, number];
  net: string;
  line: string;
  /** Tiles of the seat in the place (its rails, its platform). */
  depth: number;
}

/** Whether a seat is a station's on the ground: rails astride its border, a platform on its two sides. */
export const stationSeat = (s: BorderSeat): boolean => s.station === true && s.level === 'ground' && centredTrack(s.section) && s.section[0].strip === 'platform' && s.section[s.section.length - 1].strip === 'platform';

/** The corners at the two ends of each side of a place (west, east, north, south), as steps from its own. */
const ENDS: ReadonlyArray<readonly [readonly [number, number], readonly [number, number]]> = [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0], [1, 0]], [[0, 1], [1, 1]]];

/** The sides of a place a platform of a stop runs along (T739): its seat a station's, one of its two ends the node of a ward. */
export function stopSides(nets: NetsView, cx: number, cy: number): StopSide[] {
  const out: StopSide[] = [];
  for (const side of [0, 1, 2, 3] as const) {
    const b = side === 0 ? { x: cx, y: cy, axis: 1 as const } : side === 1 ? { x: cx + 1, y: cy, axis: 1 as const } : side === 2 ? { x: cx, y: cy, axis: 0 as const } : { x: cx, y: cy + 1, axis: 0 as const };
    const seat = nets.seatsOn(b).find(stationSeat);
    if (!seat) continue;
    for (const [dx, dy] of ENDS[side]) if (nets.node(cx + dx, cy + dy)?.master) out.push({ side, node: [cx + dx, cy + dy], net: seat.net, line: seat.line, depth: seat.half });
  }
  return out;
}

/** A place that may have the building of a stop: the place, the side of it the platform runs along, the tiles of the seat in it. */
export interface StationRival {
  x: number;
  y: number;
  side: NetSide;
  depth: number;
}

/**
 * The places that may have the building of a stop, in the order the seed gives them (T739): those around the node a platform of its runs
 * along, read from what reaches the node (`NetNode.arms`): the same list for each of them. The first that can hold it does.
 */
export function stationRivals(nets: NetsView, node: readonly [number, number], seed: number): StationRival[] {
  const [x, y] = node;
  const out: StationRival[] = [];
  for (const arm of nets.node(x, y)?.arms ?? []) {
    if (!stationSeat(arm.seat)) continue;
    // The two places the border of the arm parts, and the side of each it is: above and under one along x, west and east of one along y.
    const two: Array<[number, number, NetSide]> = arm.side < 2 ? [[arm.side ? x : x - 1, y - 1, 3], [arm.side ? x : x - 1, y, 2]] : [[x - 1, arm.side === 3 ? y : y - 1, 1], [x, arm.side === 3 ? y : y - 1, 0]];
    for (const [px, py, side] of two) out.push({ x: px, y: py, side, depth: arm.seat.half });
  }
  return out.sort((a, b) => hash32(seed, a.x, a.y, STATION_SALT) - hash32(seed, b.x, b.y, STATION_SALT) || a.y - b.y || a.x - b.x || a.side - b.side);
}

/** The lot of a station in its place, in its tiles (inclusive), and the side its front looks toward (as `PrecinctLot`: 0 east, 1 south, 2 west, 3 north). */
export interface StationLot {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  facing: 0 | 1 | 2 | 3;
}

/**
 * The lot of a station (T739): `along` tiles beside the platform by `deep` away from it, a tile behind it (who comes out of the door is a
 * step from the platform), a tile from every other seat and from the border (one walks round it: the way from the street to the platform), as
 * near the middle of the side as it can stand (the gate of the platform is there), on dry ground (`wet`: a tile no building stands on). Its front
 * toward the rails. Undefined where it does not fit.
 */
export function stationLot(S: number, ground: Pick<SeatGround, 'held'>, stop: Pick<StopSide, 'side' | 'depth'>, along: number, deep: number, wet?: (i: number) => boolean): StationLot | undefined {
  const { side, depth } = stop;
  const free = (c: number, r: number): boolean => {
    if (c < 1 || r < 1 || c > S - 2 || r > S - 2 || wet?.(r * S + c)) return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (ground.held.has((r + dy) * S + c + dx)) return false;
    return true;
  };
  const near = depth + 1, far = depth + deep;
  let best: { a: number; d: number } | undefined;
  for (let a = 1; a + along <= S - 1; a++) {
    let ok = true;
    for (let t = a; t < a + along && ok; t++) for (let k = near; k <= far && ok; k++) ok = side === 0 ? free(k, t) : side === 1 ? free(S - 1 - k, t) : side === 2 ? free(t, k) : free(t, S - 1 - k);
    const d = Math.abs(a + along / 2 - S / 2);
    if (ok && (!best || d < best.d - 1e-9)) best = { a, d };
  }
  if (!best) return undefined;
  const lo = best.a, hi = best.a + along - 1;
  if (side === 0) return { x0: near, x1: far, y0: lo, y1: hi, facing: 2 };
  if (side === 1) return { x0: S - 1 - far, x1: S - 1 - near, y0: lo, y1: hi, facing: 0 };
  if (side === 2) return { x0: lo, x1: hi, y0: near, y1: far, facing: 3 };
  return { x0: lo, x1: hi, y0: S - 1 - far, y1: S - 1 - near, facing: 1 };
}

/** The level a platform lies at at the middle of its side (its gate), from the levels a seat pins; undefined where it does not lie on the ground there. */
export function platformLevel(S: number, ground: Pick<SeatGround, 'pins' | 'strips'>, stop: Pick<StopSide, 'side' | 'depth'>): number | undefined {
  const t = S >> 1, k = stop.depth - 1;
  const i = stop.side === 0 ? t * S + k : stop.side === 1 ? t * S + S - 1 - k : stop.side === 2 ? k * S + t : (S - 1 - k) * S + t;
  return STRIPS[ground.strips[i] - 1] === 'platform' ? ground.pins[i] : undefined;
}

// --- What stands on a platform ---------------------------------------------------------------------------------------------------------------

/** Where each thing of a platform would stand along it, in tiles from the node of its ward: the shelter where the middle of a train stands. */
const PLACES: Readonly<Record<string, number>> = { [SHELTER_SPOT]: 12, [BOARD_SPOT]: 14, 'line.sign': 7, 'road.lamp': 5 };

/**
 * The spots of the platforms of a place (T739): of every rule of its net for the `platform`, one on every platform (`every` does not count: a
 * platform is one place), on the row **away from the rails**, leaning on its outer edge: the row beside the rails is never furnished. The
 * nearest to where it would stand (`PLACES`), never two on a tile, never across from a door, a gate, the mouth of a lane,
 * on a bridge, in a node. A shelter takes `SHELTER_TILES` tiles, its spot the middle one.
 */
export function stationSpots(input: { size: number; cx: number; cy: number; nets: NetsView; ground: Pick<SeatGround, 'held' | 'closed' | 'strips' | 'nodes' | 'net' | 'nets' | 'bridges'>; rules: (net: string) => readonly SpotRule[]; doors: Iterable<number> }): SeatSpot[] {
  const { size: S, cx, cy, ground } = input;
  const strip = (i: number): StripKind | undefined => (ground.held.has(i) && ground.strips[i] ? STRIPS[ground.strips[i] - 1] : undefined);
  const doors = [...input.doors].filter((d) => Number.isInteger(d) && d >= 0 && d < S * S);
  const bridges = new Set(ground.bridges);
  const out: SeatSpot[] = [];
  const done = new Set<number>();
  for (const stop of stopSides(input.nets, cx, cy)) {
    // A platform between the nodes of two wards is one, of the first of them.
    if (done.has(stop.side)) continue;
    done.add(stop.side);
    const at = (t: number, k: number) => (stop.side === 0 ? t * S + k : stop.side === 1 ? t * S + S - 1 - k : stop.side === 2 ? k * S + t : (S - 1 - k) * S + t);
    // Along the side from the node: its first corner, or its last.
    const [ex, ey] = ENDS[stop.side][0];
    const first = stop.node[0] === cx + ex && stop.node[1] === cy + ey;
    const tile = (u: number, k = stop.depth - 1) => at(first ? u : S - 1 - u, k);
    const free = (u: number): boolean => {
      if (u < 0 || u >= S) return false;
      const i = tile(u), before = tile(u, stop.depth - 2);
      return strip(i) === 'platform' && strip(before) === 'platform' && !ground.nodes[i] && !ground.closed.has(i) && !clear.has(u) && !bridges.has(i);
    };
    // Before a door, a gate, the mouth of a lane: straight across the platform from it, and a tile on either side.
    const clear = new Set<number>();
    for (const d of doors) {
      const c = d % S, r = Math.floor(d / S);
      const k = stop.side === 0 ? c : stop.side === 1 ? S - 1 - c : stop.side === 2 ? r : S - 1 - r, t = stop.side < 2 ? r : c;
      if (k < stop.depth + FRONT_REACH) for (const e of [-1, 0, 1]) clear.add(first ? t + e : S - 1 - t + e);
    }
    const taken = new Set<number>();
    const net = stop.net;
    if (!ground.nets.includes(net)) continue;
    const [dx, dy] = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const)[stop.side];
    // The widest first: a shelter finds its tiles before what stands on one.
    const rules = input.rules(net).filter((r) => r.spot === 'platform');
    for (const rule of [...rules].sort((a, b) => Number(b.name === SHELTER_SPOT) - Number(a.name === SHELTER_SPOT))) {
      const wide = rule.name === SHELTER_SPOT ? SHELTER_TILES >> 1 : 0;
      const want = PLACES[rule.name] ?? S >> 1;
      let best: number | undefined;
      for (let u = wide; u < S - wide; u++) {
        let ok = true;
        for (let w = -wide; w <= wide && ok; w++) ok = free(u + w);
        for (let w = -wide; w <= wide && ok; w++) ok = !taken.has(u + w);
        if (ok && (best === undefined || Math.abs(u - want) < Math.abs(best - want))) best = u;
      }
      if (best === undefined) continue;
      for (let w = -wide; w <= wide; w++) taken.add(best + w);
      out.push({ tile: tile(best), net, name: rule.name, place: 'platform', dx, dy, sides: [stop.side] });
    }
  }
  return out;
}

/** The yaw that turns the front of a thing of a platform (large y) toward the rails: against the way it leans. */
export const towardRails = (s: Pick<SeatSpot, 'dx' | 'dy'>): number => (s.dy < 0 ? 0 : s.dy > 0 ? Math.PI : s.dx < 0 ? Math.PI / 2 : -Math.PI / 2);

/** Whether a strip is a platform's by the rails: what a section with rails and platforms lays (never the quay of a canal). */
export const railPlatform = (section: BorderSeat['section'], strip: StripKind): boolean => strip === 'platform' && section.some((s) => STRIP_TRAITS[s.strip].rail);

// --- What the board says ---------------------------------------------------------------------------------------------------------------------

/** A run due at a stop: how long until it stands there (seconds; 0 now), and which way it leaves. */
export interface Departure {
  wait: number;
  way: 1 | -1;
}

/** The next run of each way that stands at a stop of a timetable after an hour (T739): one a way, the soonest first. A terminus has one way only. */
export function departures(tt: Timetable, stop: number, hour: number): Departure[] {
  const mod = (v: number, n: number): number => ((v % n) + n) % n;
  const t = mod((Number.isFinite(hour) ? hour : 0) + tt.phase, tt.cycle);
  const best = new Map<1 | -1, Departure>();
  tt.marks.forEach((m: RunMark, k) => {
    if (m.leg || m.stop !== stop) return;
    const next = tt.marks[(k + 1) % tt.marks.length];
    const way = next.leg && next.leg[1] < next.leg[0] ? -1 : 1;
    const wait = t >= m.t0 && t < m.t1 ? 0 : mod(m.t0 - t, tt.cycle);
    if (wait < (best.get(way)?.wait ?? Infinity)) best.set(way, { wait, way });
  });
  return [...best.values()].sort((a, b) => a.wait - b.wait);
}

/** The words of the board of a stop. */
export const BOARD_WORDS = {
  none: 'Nessuna corsa segnata.',
  later: 'Le corse di oggi non sono ancora segnate.',
  now: 'è ferma ora',
  soon: 'in arrivo',
  minute: 'fra un minuto',
  minutes: (n: number) => `fra ${n} minuti`,
  toward: ['verso est', 'verso ovest', 'verso sud', 'verso nord'] as const,
  beyond: 'a un’altra banchina',
} as const;

/** How long until a run comes, as a board says it. */
export const waitWords = (seconds: number): string => (seconds <= 0 ? BOARD_WORDS.now : seconds < 30 ? BOARD_WORDS.soon : seconds < 90 ? BOARD_WORDS.minute : BOARD_WORDS.minutes(Math.round(seconds / 60)));

/** What a run on the board is: where it goes (an index of `BOARD_WORDS.toward`), how long until it stands there, whether it stops at another platform of the stop. */
export interface BoardRow {
  toward: number;
  wait: number;
  beyond?: boolean;
}

/** The text of the board of a stop (T739): the name of the line, where the world has one, and its next runs, the soonest first. */
export function boardText(rows: readonly BoardRow[], line?: string): string {
  const said = [...rows].sort((a, b) => a.wait - b.wait || a.toward - b.toward).slice(0, 4).map((r) => `${BOARD_WORDS.toward[r.toward] ?? ''}: ${waitWords(r.wait)}${r.beyond ? `, ${BOARD_WORDS.beyond}` : ''}`);
  const body = said.length ? `${said.join('; ')}.` : BOARD_WORDS.none;
  return line ? `${line}. ${body[0].toUpperCase()}${body.slice(1)}` : `${body[0].toUpperCase()}${body.slice(1)}`;
}
