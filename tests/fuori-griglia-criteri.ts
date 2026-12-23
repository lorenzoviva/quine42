// T744 (ADR-0413): what the tests of the ways of the field share, and the measures of the laboratory with them: the kinds of reference
// that leave the borders out of town (a railway on lines, a high road between the wards, and the streets of a town on its grid), a land
// with the sea on one side, and the criteria of the task checked from outside the code that traces the ways: a world composed in more
// orders is the same world, every place carves the same line (tile by tile, whatever it has loaded around), a body walks every span from
// node to node, no rail turns at an elbow, the track is one line from a town to the next.
import { WARD_SPACING } from '../src/kernel/distributions';
import type { Kernel } from '../src/kernel/kernel';
import { STEP } from '../src/kernel/network';
import { curvePoint, geomOf, wayRaster, type WayPiece } from '../src/kernel/fieldway';
import { WAY_NODE, type PlaceSeat } from '../src/kernel/netseat';
import { proofSource } from '../src/kernel/netproof';
import { signOf } from '../src/kernel/netsign';
import { centredTrack, pointAt, tracksOf, type RailAt, type TrackIndex } from '../src/kernel/track';
import { NET_LIMITS, STRIPS, STRIP_TRAITS, TILE_LAND, TILE_WATER, WORKS, WorldNets, readNet, type Corner, type NetSource, type NetSpan, type NetSpec, type NetType } from '../src/kernel/worldnet';
import { seatText, seatsOf, threeOrders, withDistricts } from './reti-mondo-criteri';

/** The kinds of reference off the grid: the railway and the high road leave the borders out of town; the streets are of the grid of a town. */
export const OFF_GRID: ReadonlyArray<{ id: string; name: string; net: NetSpec }> = [
  { id: 'net.rail', name: 'la ferrovia', net: { support: 'field', rank: 1, route: 'line', section: 'railway', station: 'station', slope: 0.125, radius: 6, every: 2, works: { bridge: 36, viaduct: 54, tunnel: 108 } } },
  { id: 'net.road', name: 'la strada maestra', net: { support: 'field', rank: 2, route: 'wards', section: 'highroad', slope: 0.5, works: { bridge: 18, viaduct: 18, tunnel: 36 } } },
  { id: 'net.street', name: 'la via', net: { rank: 3, route: 'grid', section: 'street', slope: 0.5, works: { bridge: 8 } } },
];

/** The kinds of reference off the grid as the kernel reads them (`only`: those ids). */
export function offGridTypes(only?: readonly string[]): NetType[] {
  return OFF_GRID.filter((r) => !only || only.includes(r.id)).map((r) => {
    const t = readNet(r.id, r.name, r.net);
    if (!t) throw new Error(`il tipo di riferimento ${r.id} non si legge`);
    return t;
  });
}

/**
 * A coast of the proof: the rolling hills of `proofSource`, sinking toward the south-east into a sea that takes half of the land around
 * the origin. What a way follows there is a shore.
 */
export function coastSource(seed: number, place = 18): NetSource {
  const hills = proofSource('hills', seed, place);
  const sink = (x: number, y: number) => Math.max(0, (x + 0.6 * y - 30) / 12);
  const land = (x: number, y: number) => hills.level(x, y) + (hills.kind(x, y) === TILE_WATER ? -1 : 0) - sink(x, y);
  return {
    place,
    seaLevel: 0,
    level: (x, y) => Math.max(0, Math.round(land(x, y))),
    kind: (x, y) => (land(x, y) < 0 ? TILE_WATER : TILE_LAND),
  };
}

/** Every piece of the ways of a square of places (`r` each way), by its name: what the whole world carves. */
export function piecesOf(nets: WorldNets, r: number): Map<string, WayPiece> {
  const out = new Map<string, WayPiece>();
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) for (const p of nets.waysNear(x, y)) out.set(p.id, p);
  return out;
}

/**
 * Where a place does not carve the line the world has (the first criterion of the task: tile by tile, whatever is loaded): the tiles of a
 * place its own pieces give to a way, against those every piece of the square gives it; and on its sides, two tiles of a way that face
 * each other more than a step apart. None, where every place has the pieces it needs.
 */
export function carveBreaks(nets: WorldNets, seats: ReadonlyMap<string, PlaceSeat>, r: number): { tiles: number; edges: number; breaks: string[] } {
  const S = nets.S;
  const all = [...piecesOf(nets, r).values()];
  const breaks: string[] = [];
  let tiles = 0, edges = 0;
  const note = (t: string) => void (breaks.length < 8 ? breaks.push(t) : breaks.length === 8 && breaks.push('…'));
  for (const seat of seats.values()) {
    const own = nets.waysNear(seat.cx, seat.cy);
    const mine = wayRaster(own, seat.cx * S, seat.cy * S, S), whole = wayRaster(all, seat.cx * S, seat.cy * S, S);
    for (let i = 0; i < S * S; i++) {
      const a = mine[i], b = whole[i];
      if (!a && !b) continue;
      tiles++;
      if (!a || !b || own[a.piece].id !== all[b.piece].id || Math.abs(a.d - b.d) > 1e-9) note(`${seat.cx},${seat.cy} casella ${i}: ${a ? own[a.piece].id : 'niente'} contro ${b ? all[b.piece].id : 'niente'}`);
    }
    // Its sides: where a way crosses one, the two tiles that face each other are of the same way, within a step (a way that only runs
    // beside a side holds tiles of one place alone: the tiles of every place are checked against the whole line above).
    const g = seat.layers.ground;
    if (!g) continue;
    for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
      const there = seats.get(`${seat.cx + dx},${seat.cy + dy}`);
      const other = there?.layers.ground;
      if (!there || !other) continue;
      for (let t = 0; t < S; t++) {
        const i = dx ? t * S + S - 1 : (S - 1) * S + t, j = dx ? t * S : t;
        if (g.node[i] !== WAY_NODE || other.node[j] !== WAY_NODE) continue;
        edges++;
        if (seat.nets[g.net[i] - 1] !== there.nets[other.net[j] - 1]) note(`${seat.cx},${seat.cy} → ${there.cx},${there.cy} casella ${t}: due vie diverse si toccano`);
        else if (Math.abs(g.level[i] - other.level[j]) > STEP) note(`${seat.cx},${seat.cy} → ${there.cx},${there.cy} casella ${t}: un gradino di ${Math.abs(g.level[i] - other.level[j])} livelli sul bordo`);
      }
    }
  }
  return { tiles, edges, breaks };
}

/** How near the corner of a node a body starts and arrives: within its square, or on the arc that turns there. */
const NODE_NEAR = 8;

/**
 * A body on the seats of the ground of a square of places (rule 10), from node to node: from a tile a body walks beside the first node of
 * a span, tile by tile on what a body walks, two tiles side by side within a step, to a tile beside its last node. As `unjoined` of the
 * nets on the borders, but a node where two lines turn into each other on their arc has no tile at its very corner: a body is there when
 * it stands on the seat within `NODE_NEAR` tiles of it. The spans whose route lies in the square that a body does not walk, and how far it got.
 */
export function unwalkedWays(nets: WorldNets, seats: ReadonlyMap<string, PlaceSeat>, spans: readonly NetSpan[]): string[] {
  const S = nets.S;
  // The floors of a tile: the seat that holds it, and one that passes over it or under it there.
  const at = (x: number, y: number): number[] => {
    const cx = Math.floor(x / S), cy = Math.floor(y / S);
    const g = seats.get(`${cx},${cy}`)?.layers.ground;
    const i = (y - cy * S) * S + (x - cx * S);
    if (!g || !g.net[i]) return [];
    const out = STRIP_TRAITS[STRIPS[g.strip[i] - 1]].walk ? [g.level[i]] : [];
    for (const p of g.passes) if (p.i === i && STRIP_TRAITS[p.strip].walk) out.push(p.level);
    return out;
  };
  const out: string[] = [];
  for (const span of spans) {
    if (!span.made || !span.corners) continue;
    const places: Corner[] = [...(span.field?.places ?? [])];
    for (const [x, y] of span.corners) places.push([x, y], [x - 1, y - 1], [x - 1, y], [x, y - 1]);
    if (!places.every(([x, y]) => seats.has(`${x},${y}`))) continue;
    const [ax, ay] = span.corners[0], [bx, by] = span.corners[span.corners.length - 1];
    const near = (x: number, y: number, nx: number, ny: number) => Math.max(Math.abs(x + 0.5 - nx * S), Math.abs(y + 0.5 - ny * S)) <= NODE_NEAR;
    const seen = new Set<string>();
    const queue: Array<[number, number, number]> = [];
    for (let y = ay * S - 2; y < ay * S + 2; y++)
      for (let x = ax * S - 2; x < ax * S + 2; x++)
        for (const lv of at(x, y)) {
          seen.add(`${x},${y},${lv}`);
          queue.push([x, y, lv]);
        }
    if (!queue.length) {
      // The first node is an arc of two lines: from any tile of the seat near it.
      for (let y = ay * S - NODE_NEAR; y < ay * S + NODE_NEAR; y++)
        for (let x = ax * S - NODE_NEAR; x < ax * S + NODE_NEAR; x++)
          for (const lv of at(x, y)) {
            seen.add(`${x},${y},${lv}`);
            queue.push([x, y, lv]);
          }
    }
    if (!queue.length) {
      out.push(`${span.id}: il nodo di partenza non si cammina`);
      continue;
    }
    let arrived = false, best = Infinity, where = '';
    for (let q = 0; q < queue.length && !arrived; q++) {
      const [x, y, lv] = queue[q];
      const far = Math.hypot(x - bx * S, y - by * S);
      if (far < best) (best = far), (where = `${x},${y} a ${lv}`);
      if (near(x, y, bx, by)) arrived = true;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
        for (const there of at(x + dx, y + dy)) {
          const key = `${x + dx},${y + dy},${there}`;
          if (seen.has(key) || Math.abs(there - lv) > STEP) continue;
          seen.add(key);
          queue.push([x + dx, y + dy, there]);
        }
    }
    if (!arrived) out.push(`${span.id}: da ${ax},${ay} un corpo non arriva a ${bx},${by}: si ferma a ${where}, a ${best.toFixed(1)} caselle (${seen.size} camminate)`);
  }
  return out;
}

/** The angle between two ways of the world, in radians. */
const angle = (ax: number, ay: number, bx: number, by: number): number => Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by));

/**
 * What of the ways of a net is an elbow, or a break (the second criterion): a piece that is neither a straight nor an arc of a radius of
 * `least` tiles at least and of an eighth of a circle at most; two pieces one after the other that do not meet, or that meet at an angle.
 * How many arcs there are, and how many of the straights run askew of the lattice.
 */
export function wayKinks(pieces: Iterable<WayPiece>, least: number): { arcs: number; askew: number; kinks: string[] } {
  const kinks: string[] = [];
  let arcs = 0, askew = 0;
  const bySpan = new Map<string, WayPiece[]>();
  for (const p of pieces) (bySpan.get(`${p.net}|${p.span}`) ?? bySpan.set(`${p.net}|${p.span}`, []).get(`${p.net}|${p.span}`)!).push(p);
  for (const [span, list] of bySpan) {
    list.sort((a, b) => a.at - b.at);
    list.forEach((p, k) => {
      const g = geomOf(p);
      if (p.arc) {
        arcs++;
        if (g.r < least - 0.05) kinks.push(`${span}: un arco di raggio ${g.r.toFixed(2)}`);
        if (Math.abs(g.da) > Math.PI / 4 + 0.01) kinks.push(`${span}: un arco di ${((Math.abs(g.da) * 180) / Math.PI).toFixed(1)} gradi`);
      } else if (Math.abs(p.x1 - p.x0) > 1e-6 && Math.abs(p.y1 - p.y0) > 1e-6) askew++;
      const next = list[k + 1];
      if (!next) return;
      if (Math.abs(next.at - (p.at + p.len)) > 0.02) return void kinks.push(`${span}: dopo ${p.id} manca un pezzo`);
      if (Math.hypot(next.x0 - p.x1, next.y0 - p.y1) > 1e-9) kinks.push(`${span}: ${p.id} e ${next.id} non si toccano`);
      const end = curvePoint(p, g, g.len), start = curvePoint(next, geomOf(next), 0);
      if (angle(end.tx, end.ty, start.tx, start.ty) > 0.02) kinks.push(`${span}: un gomito di ${angle(end.tx, end.ty, start.tx, start.ty).toFixed(3)} rad fra ${p.id} e ${next.id}`);
    });
  }
  return { arcs, askew, kinks };
}

/**
 * The tracks of the spans off the grid of a kind of rails (the third criterion): for each, whether the track is one line from its first
 * node to its last (a step at a time, the bow turning little by little, never the end of the rails before the node), and how long. The
 * spans that break, and the tiles of track run.
 */
export function trackBreaks(nets: WorldNets, spans: readonly NetSpan[], type: NetType): { run: number; breaks: string[] } {
  const S = nets.S;
  const breaks: string[] = [];
  let run = 0;
  if (!centredTrack(type.section)) return { run, breaks };
  for (const span of spans) {
    if (!span.made || !span.field || !span.corners || span.net !== type.id) continue;
    const places = new Map<string, readonly [number, number]>();
    for (const [x, y] of span.corners) for (const p of [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]] as const) places.set(p.join(','), p);
    for (const p of span.field.places) places.set(p.join(','), p);
    const index: TrackIndex = tracksOf(nets, places.values());
    const [ax, ay] = span.corners[0], [bx, by] = span.corners[span.corners.length - 1];
    const d = span.d;
    // From the middle of its first border to that of its last, by its track alone.
    const first = span.corners[1], last = span.corners[span.corners.length - 2];
    let at: RailAt | undefined = index.locate(((ax + first[0]) / 2) * S, ((ay + first[1]) / 2) * S, { layer: 'ground', reach: 0.5, heading: Math.atan2(first[0] - ax, first[1] - ay) });
    if (!at) {
      breaks.push(`${span.id}: nessun binario sul primo confine`);
      continue;
    }
    const goal = { x: ((bx + last[0]) / 2) * S, y: ((by + last[1]) / 2) * S };
    let heading = index.pose(at)!.heading, arrived = false, gone = 0;
    let pose = index.pose(at)!;
    for (let step = 0; step < 4000 && !arrived; step++) {
      const here: RailAt = at;
      const next = index.move(here, 0.5, (sw) => {
        // At a switch, the branch that leads the way the span goes (its way, then its last borders).
        let best = 0, far = -Infinity;
        sw.branches.forEach((_, k) => {
          const [lx, ly] = index.lead(sw, k);
          const along = d === 0 ? lx : ly;
          if (along > far) (far = along), (best = k);
        });
        return best;
      });
      if (next.end) break;
      at = next.at;
      gone += 0.5;
      pose = index.pose(next.at)!;
      let turn = pose.heading - heading;
      while (turn > Math.PI) turn -= 2 * Math.PI;
      while (turn < -Math.PI) turn += 2 * Math.PI;
      if (Math.abs(turn) > 0.12) {
        breaks.push(`${span.id}: la prua gira di ${turn.toFixed(3)} rad in mezza casella a ${pose.x.toFixed(1)},${pose.y.toFixed(1)}`);
        break;
      }
      heading = pose.heading;
      if (Math.hypot(pose.x - goal.x, pose.y - goal.y) < 0.6) arrived = true;
    }
    if (!arrived && !breaks.some((b) => b.startsWith(span.id))) breaks.push(`${span.id}: il binario finisce dopo ${gone} caselle, prima del nodo`);
    run += gone;
  }
  return { run, breaks };
}

/**
 * Where a way does not leave the borders cleanly (the fourth criterion: the join of the field and the grid): at the corner it leaves them by,
 * and at the one it joins them at, its line begins on the corner and along the border, its level is the border's there within a level, and
 * the border carries the seat of its net.
 */
export function joinBreaks(nets: WorldNets, spans: readonly NetSpan[], pieces: ReadonlyMap<string, WayPiece>): string[] {
  const S = nets.S;
  const out: string[] = [];
  for (const span of spans) {
    if (!span.made || !span.field || !span.corners) continue;
    const mine = [...pieces.values()].filter((p) => p.net === span.net && p.span === `${span.i},${span.j},${span.d}`).sort((a, b) => a.at - b.at);
    if (!mine.length) continue;
    const gap = span.field.gap;
    const ends: Array<[Corner, Corner, WayPiece, boolean]> = [[span.corners[gap - 1], span.corners[gap], mine[0], true], [span.corners[gap + 2], span.corners[gap + 1], mine[mine.length - 1], false]];
    for (const [beyond, corner, piece, first] of ends) {
      // Only where the square holds that end of the way: its first piece, its last.
      if (!piece.ends[first ? 0 : 1]) continue;
      const g = geomOf(piece);
      const at = curvePoint(piece, g, first ? 0 : g.len);
      if (at.x !== corner[0] * S || at.y !== corner[1] * S) out.push(`${span.id}: la via non ${first ? 'parte da' : 'arriva a'} ${corner.join(',')} (${at.x},${at.y})`);
      const along = span.d === 0 ? Math.abs(at.tx) : Math.abs(at.ty);
      if (along < 1 - 1e-9) out.push(`${span.id}: la via ${first ? 'lascia' : 'raggiunge'} ${corner.join(',')} di traverso`);
      // A way that begins at the node of a ward itself (a road, where the land is open) has no border to join there.
      if (!beyond) continue;
      const b = beyond[1] === corner[1] ? { x: Math.min(beyond[0], corner[0]), y: corner[1], axis: 0 as const } : { x: corner[0], y: Math.min(beyond[1], corner[1]), axis: 1 as const };
      const seat = nets.seatsOn(b).find((s) => s.net === span.net || s.also === span.net);
      if (!seat) {
        out.push(`${span.id}: nessuna sede sul confine accanto a ${corner.join(',')}`);
        continue;
      }
      const beside = seat.levels[(b.axis === 0 ? b.x : b.y) === (b.axis === 0 ? corner[0] : corner[1]) ? 0 : S - 1];
      const way = piece.levels[first ? 0 : piece.levels.length - 1];
      if (Math.abs(beside - way) > 1) out.push(`${span.id}: un gradino di ${Math.abs(beside - way)} livelli fra il confine e la via a ${corner.join(',')}`);
    }
  }
  return out;
}

/** What the criteria of a world say. */
export interface FieldCriteria {
  same: boolean;
  carve: ReturnType<typeof carveBreaks>;
  spans: NetSpan[];
  /** The spans that leave the borders. */
  off: NetSpan[];
  unwalked: string[];
  unjoined: string[];
  kinks: ReturnType<typeof wayKinks>;
  track: ReturnType<typeof trackBreaks>;
  joins: string[];
  disagree: string[];
  /** The tiles of the ways by what their profile asks of the ground. */
  works: Record<string, number>;
  nets: WorldNets;
  seats: Map<string, PlaceSeat>;
  pieces: Map<string, WayPiece>;
}

/**
 * The criteria on a source of ground (a relief of the proof, or the game's through `Kernel.netSource`): the kinds given, the places of a
 * square of `r` each way composed in three orders.
 */
export function fieldCriteria(source: NetSource, seed: number, types: readonly NetType[], r = 6): FieldCriteria {
  const worlds = threeOrders(r, seed).map((order) => {
    const nets = new WorldNets({ seed, types, source });
    const seats = seatsOf(nets, order);
    return { nets, seats, signs: new Map(order.map(([x, y]) => [`${x},${y}`, JSON.stringify(signOf(nets, x, y))])) };
  });
  let same = true;
  for (const [key, s] of worlds[0].seats) {
    const text = seatText(s), sign = worlds[0].signs.get(key);
    for (const w of worlds.slice(1)) if (seatText(w.seats.get(key)!) !== text || w.signs.get(key) !== sign) same = false;
  }
  const { nets, seats } = worlds[0];
  const w = Math.ceil(r / WARD_SPACING);
  const spans = nets.spansIn(-w - 1, -w - 1, w, w);
  const pieces = piecesOf(nets, r);
  const off = spans.filter((s) => s.made && s.field);
  // A body walks the spans whose whole route lies in the square: its borders and the places its way crosses.
  const inside = spans.filter((s) => !s.field || s.field.places.every(([x, y]) => seats.has(`${x},${y}`)));
  const works: Record<string, number> = {};
  for (const p of pieces.values()) for (const wk of p.works) works[WORKS[wk]] = (works[WORKS[wk]] ?? 0) + 1;
  const rails = types.filter((t) => t.offGrid && centredTrack(t.section));
  const track = { run: 0, breaks: [] as string[] };
  for (const t of rails) {
    const got = trackBreaks(nets, inside, t);
    track.run += got.run;
    track.breaks.push(...got.breaks);
  }
  return {
    same,
    carve: carveBreaks(nets, seats, r),
    spans,
    off,
    unwalked: spans.filter((s) => s.made).map((s) => nets.walk(s)).filter((v): v is string => !!v),
    unjoined: unwalkedWays(nets, seats, inside),
    kinks: wayKinks(pieces.values(), NET_LIMITS.rail),
    track,
    joins: joinBreaks(nets, spans, pieces),
    disagree: nets.disagreements(-w - 1, -w - 1, w, w),
    works,
    nets,
    seats,
    pieces,
  };
}

/** The criteria on a world of the game: its ground read through `Kernel.netSource`, a town in some of its wards (`withDistricts`). */
export function worldFieldCriteria(k: Kernel, seed: number, kinds?: readonly string[], r = 6): FieldCriteria {
  const raw = k.netSource();
  if (!raw) throw new Error('il mondo non ha un suolo da leggere');
  return fieldCriteria(withDistricts(raw, seed), seed, offGridTypes(kinds), r);
}

/** The track of a piece, sampled: for who draws it. */
export const sampled = (p: { len: number } & Parameters<typeof pointAt>[0], step = 1): Array<[number, number]> => {
  const out: Array<[number, number]> = [];
  for (let s = 0; s <= p.len + 1e-9; s += step) {
    const at = pointAt(p, Math.min(p.len, s));
    out.push([at.x, at.y]);
  }
  return out;
};
