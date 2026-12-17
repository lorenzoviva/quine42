// T729 (ADR-0390): what the tests of the nets of the world share, and the maps of the laboratory with them (lab/scripts/reti-grafo.ts): the
// kinds of net of reference (no universe has its own yet: who writes them comes with the Genesis of the nets), a district to stand in for the
// layer that will say which wards are towns, and the criteria of the study (docs/design/reti-su-piu-blocchi.md § 10.1, point 2) checked from
// outside the code that makes the seats: a world composed in more orders is the same world, every tile of a seat goes on beyond its border,
// a body walks every span from node to node.
import { hash32 } from '../src/kernel/rng';
import { WARD_SPACING, wardOf } from '../src/kernel/distributions';
import type { Kernel } from '../src/kernel/kernel';
import { STEP } from '../src/kernel/network';
import { placeSeat, type PlaceSeat } from '../src/kernel/netseat';
import { NET_LEVELS, NET_LIMITS, STRIPS, STRIP_TRAITS, TILE_LAND, WORKS, WorldNets, readNet, type NetDensity, type NetSource, type NetSpan, type NetSpec, type NetType } from '../src/kernel/worldnet';

/** A ring road round an inhabited quarter: every free border between an inhabited place and one that is not, on dry land or on a bridge. */
export const RING_PROGRAM = '<sequence values="ALHWbwsxonNtR">\n  <all in="HbL" out="HRL"/>\n  <all in="HwL" out="HRL"/>\n</sequence>';
/** A tree of conduits from the nodes of the wards and from where a net before it passes: twelve borders, never a ring. */
export const TREE_PROGRAM = '<sequence values="ALHWbwsxonNtRc">\n  <all in="N" out="c"/>\n  <all in="t" out="c"/>\n  <one in="cbn" out="cRc" steps="12"/>\n</sequence>';

/** The kinds of reference: a railway on lines, a highroad between the wards (which shares the railway's borders), the streets of a town, its sewers, a ring road and a tree of tubes from programs. */
export const REFERENCE: ReadonlyArray<{ id: string; name: string; net: NetSpec; xml?: string }> = [
  { id: 'net.rail', name: 'la ferrovia', net: { rank: 1, route: 'line', section: 'railway', station: 'station', slope: 0.125, radius: 6, every: 2, works: { bridge: 36, viaduct: 54, tunnel: 108 } } },
  { id: 'net.road', name: 'la strada maestra', net: { rank: 2, route: 'wards', section: 'highroad', slope: 0.5, works: { bridge: 18, viaduct: 18, tunnel: 36 }, shared: { 'net.rail': 'tramway' } } },
  { id: 'net.street', name: 'la via', net: { rank: 3, route: 'grid', section: 'street', slope: 0.5, works: { bridge: 8 } } },
  { id: 'net.ring', name: 'la circonvallazione', net: { rank: 4, route: { program: 'routes/ring.xml' }, section: 'lane', slope: 0.5 }, xml: RING_PROGRAM },
  { id: 'net.sewer', name: 'le fogne', net: { rank: 5, level: 'under', route: 'grid', section: 'tube', slope: 0.25 } },
  { id: 'net.tubes', name: 'i tubi', net: { rank: 6, level: 'above', route: { program: 'routes/tree.xml' }, section: 'tube', slope: 0.5 }, xml: TREE_PROGRAM },
];

/** The kinds of reference as the kernel reads them (`only`: those ids). */
export function referenceTypes(only?: readonly string[]): NetType[] {
  return REFERENCE.filter((r) => !only || only.includes(r.id)).map((r) => {
    const t = readNet(r.id, r.name, r.net, r.xml);
    if (!t) throw new Error(`il tipo di riferimento ${r.id} non si legge`);
    return t;
  });
}

/**
 * A district to stand in for the layer that will say it (C8): one ward in four of the seed is a town with a street on every border, one
 * in eight on one border in two; a place of water is of none. On the source it is given, the same in whatever order it is asked.
 */
export function withDistricts(source: NetSource, seed: number): NetSource {
  const S = source.place;
  return {
    ...source,
    district: (cx, cy): NetDensity | undefined => {
      const w = wardOf(seed, cx, cy);
      const h = hash32(seed, w.i, w.j, 7297) % 8;
      return h > 2 || source.kind(cx * S + (S >> 1), cy * S + (S >> 1)) !== TILE_LAND ? undefined : h < 2 ? 'every' : 'sparse';
    },
  };
}

/** A seat of a place as a text: everything a place would write of it. Two that are the same are the same place. */
export function seatText(s: PlaceSeat): string {
  return JSON.stringify([s.nets, NET_LEVELS.map((lv) => (s.layers[lv] ? [Array.from(s.layers[lv]!.net), Array.from(s.layers[lv]!.strip), Array.from(s.layers[lv]!.level), Array.from(s.layers[lv]!.work), Array.from(s.layers[lv]!.node), s.layers[lv]!.passes] : null)), s.fronts, s.sign, s.nodes.map((n) => (n ? [n.x, n.y, n.level, n.half, n.pinned, n.master ?? false, n.curves, n.ends, n.arms.map((a) => [a.side, a.seat.net, a.seat.also ?? ''])] : null))]);
}

/** The places of a square around the origin (`r` each way), in three orders: row by row, the other way round, shuffled by a hash. */
export function threeOrders(r: number, seed: number): Array<Array<[number, number]>> {
  const places: Array<[number, number]> = [];
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) places.push([x, y]);
  const spiral = [...places].sort((a, b) => Math.max(Math.abs(a[0]), Math.abs(a[1])) - Math.max(Math.abs(b[0]), Math.abs(b[1])) || a[1] - b[1] || a[0] - b[0]);
  const shuffled = [...places].sort((a, b) => hash32(seed, a[0], a[1], 77) - hash32(seed, b[0], b[1], 77));
  return [spiral, [...spiral].reverse(), shuffled];
}

/** The seats of the places of a square, each asked of a graph in the order given. */
export function seatsOf(nets: WorldNets, order: ReadonlyArray<readonly [number, number]>): Map<string, PlaceSeat> {
  const out = new Map<string, PlaceSeat>();
  for (const [x, y] of order) out.set(`${x},${y}`, placeSeat(nets, x, y));
  return out;
}

/**
 * The tiles of a seat on the border of a place that do not go on beyond it (criterion 2): on every level, a tile held on the last row or
 * column of a place faces a tile held of the place beside it; outside the nodes by the same net at the same level, in the square of a
 * node within a step, unless they are of two nets one of which passes over the node or under it (a viaduct, a tunnel: the two do not
 * meet there, and what parts them is a wall). The rim of a curve is a circle and crosses the borders: there a tile may face none. How
 * many tiles of border are held, and the first that break.
 */
export function edgeBreaks(seats: ReadonlyMap<string, PlaceSeat>): { held: number; breaks: string[] } {
  const breaks: string[] = [];
  let held = 0;
  for (const a of seats.values()) {
    const S = a.size;
    for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
      const b = seats.get(`${a.cx + dx},${a.cy + dy}`);
      if (!b) continue;
      for (const lv of NET_LEVELS) {
        const la = a.layers[lv], lb = b.layers[lv];
        if (!la && !lb) continue;
        for (let t = 0; t < S; t++) {
          const i = dx ? t * S + S - 1 : (S - 1) * S + t, j = dx ? t * S : t;
          const na = la?.net[i] ? a.nets[la.net[i] - 1] : '', nb = lb?.net[j] ? b.nets[lb.net[j] - 1] : '';
          if (!na && !nb) continue;
          held++;
          const node = !!(la?.node[i] || lb?.node[j]);
          const curve = la?.node[i] === 2 || lb?.node[j] === 2;
          // The node the tile is beside: the corner of the place at that end of its side, and whether a net passes it over or under.
          const corner = a.nodes[dx ? (t < S / 2 ? 1 : 3) : t < S / 2 ? 2 : 3];
          const passes = (net: string) => !!corner?.arms.some((arm) => (arm.seat.net === net || arm.seat.also === net) && ['viaduct', 'tunnel'].includes(WORKS[arm.seat.works[arm.side === 1 || arm.side === 3 ? 0 : S - 1]]));
          const bad = !na || !nb ? !curve : node ? Math.abs(la!.level[i] - lb!.level[j]) > STEP && !(na !== nb && (passes(na) || passes(nb))) : na !== nb || la!.level[i] !== lb!.level[j] || la!.strip[i] !== lb!.strip[j];
          if (bad && breaks.length < 8) breaks.push(`${a.cx},${a.cy} → ${b.cx},${b.cy} ${lv} casella ${t}: ${na || 'niente'} a ${la?.level[i]} contro ${nb || 'niente'} a ${lb?.level[j]}`);
          else if (bad) breaks.push('…');
        }
      }
    }
  }
  return { held, breaks };
}

/**
 * A body on the seats of the ground of a square of places (criterion 2, rule 10): from the tile beside a node, tile by tile on what a
 * body walks (`STRIP_TRAITS`), two tiles side by side within a step. The spans whose route lies in the square and whose two nodes it
 * does not join: none, where the seats are what they must be.
 */
export function unjoined(nets: WorldNets, seats: ReadonlyMap<string, PlaceSeat>, spans: readonly NetSpan[]): string[] {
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
    if (!span.made || !span.corners || !span.corners.every(([x, y]) => seats.has(`${x},${y}`) && seats.has(`${x - 1},${y - 1}`))) continue;
    const [ax, ay] = span.corners[0], [bx, by] = span.corners[span.corners.length - 1];
    const start = at(ax * S, ay * S);
    if (!start.length) {
      out.push(`${span.id}: il nodo di partenza non si cammina`);
      continue;
    }
    const seen = new Set<string>([`${ax * S},${ay * S},${start[0]}`]);
    const queue: Array<[number, number, number]> = [[ax * S, ay * S, start[0]]];
    let arrived = false;
    for (let q = 0; q < queue.length && !arrived; q++) {
      const [x, y, lv] = queue[q];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
        for (const there of at(x + dx, y + dy)) {
          const key = `${x + dx},${y + dy},${there}`;
          if (seen.has(key) || Math.abs(there - lv) > STEP) continue;
          seen.add(key);
          if (x + dx === bx * S && y + dy === by * S) arrived = true;
          queue.push([x + dx, y + dy, there]);
        }
    }
    if (!arrived) out.push(`${span.id}: da ${ax},${ay} un corpo non arriva a ${bx},${by} (${seen.size} caselle camminate)`);
  }
  return out;
}

/**
 * The criteria on a world of the game (T729): its ground read through `Kernel.netSource`, the kinds of reference given, the places of a
 * square of `r` each way composed in three orders. What the tests of the two reliefs expect of every seed, and what they count.
 */
export function worldCriteria(k: Kernel, seed: number, kinds: readonly string[], r = 4): { same: boolean; edges: ReturnType<typeof edgeBreaks>; spans: NetSpan[]; unwalked: string[]; unjoined: string[]; elbows: string[]; disagree: string[]; curves: number; nets: WorldNets; seats: Map<string, PlaceSeat>; source: NetSource } {
  const raw = k.netSource();
  if (!raw) throw new Error('il mondo non ha un suolo da leggere');
  const source = withDistricts(raw, seed);
  const types = referenceTypes(kinds);
  const worlds = threeOrders(r, seed).map((order) => {
    const nets = new WorldNets({ seed, types, source });
    return { nets, seats: seatsOf(nets, order) };
  });
  let same = true;
  for (const [key, s] of worlds[0].seats) {
    const text = seatText(s);
    if (seatText(worlds[1].seats.get(key)!) !== text || seatText(worlds[2].seats.get(key)!) !== text) same = false;
  }
  const { nets, seats } = worlds[0];
  const w = Math.ceil(r / WARD_SPACING);
  const spans = nets.spansIn(-w - 1, -w - 1, w, w);
  // The nodes of the nets with a radius: never two borders at a right angle without their arc, never an arc tighter than the least a rail turns on.
  const elbows: string[] = [];
  let curves = 0;
  for (let y = -r; y <= r + 1; y++)
    for (let x = -r; x <= r + 1; x++) {
      const node = nets.node(x, y);
      if (!node) continue;
      for (const type of types.filter((t) => t.radius > 0)) {
        const arms = node.arms.filter((a) => a.seat.net === type.id || a.seat.also === type.id);
        const mine = node.curves.filter((c) => c.net === type.id);
        curves += mine.length;
        if (arms.length === 2 && arms[0].side < 2 !== arms[1].side < 2 && !mine.length) elbows.push(`${type.id}: un gomito in ${x},${y}`);
        for (const c of mine) if (c.radius < NET_LIMITS.rail) elbows.push(`${type.id}: una curva di raggio ${c.radius} in ${x},${y}`);
      }
    }
  for (const s of spans) for (const t of s.made ? (s.turns ?? []) : []) {
    const type = types.find((x) => x.id === s.net)!;
    const [x, y] = s.corners![t];
    if (type.radius > 0 && !nets.node(x, y)?.curves.some((c) => c.net === s.net)) elbows.push(`${s.id}: gira in ${x},${y} senza una curva`);
  }
  return { same, edges: edgeBreaks(seats), spans, unwalked: spans.filter((s) => s.made).map((s) => nets.walk(s)).filter((v): v is string => !!v), unjoined: unjoined(nets, seats, spans), elbows, disagree: nets.disagreements(-w - 1, -w - 1, w, w), curves, nets, seats, source };
}
