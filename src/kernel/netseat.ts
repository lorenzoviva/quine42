// The seat of the nets on the tiles of a place (T729, C7 of the chain of docs/design/catena-delle-scale.md §§ 6.1, 6.5;
// docs/design/reti-su-piu-blocchi.md § 5.4; ADR-0390): what the graph of the borders (`worldnet.ts`) and the courses of the field are on
// one place. A place asks for its four sides and its four corners and receives, whatever the net runs on (its **support**):
//
// - its **fronts**: where a seat meets each of its sides, the same for the two places of a side (a seat on the border lies along the whole
//   side, half of it in each place; a course of the field crosses it where its front says: the water fronts of the hydrography, `hydro.ts`);
// - its **tiles**: for every level of the nets (over the ground, on it, under it) which net holds each tile, which strip of its section,
//   at what level, with what work. The strips along its sides, the squares of the nodes at its corners, the arcs of the curves that cut
//   one of them, the courses of the field inside it.
//
// Pure: a place draws its own tiles alone, and what makes two places agree is in what they both read (the border, the node, the front).
// Nothing here writes a place: who lays the seat before the program of the environment runs comes next (C8).

import { placeStrands, placeWater, type HydroSheet } from './hydro';
import { STEP } from './network';
import { hash32 } from './rng';
import { BANK_SPOTS, PLATFORM_RISE, BASIN_HALF, BASIN_WATER, QUAY_RISE, NET_LEVELS, NET_LIMITS, STRIPS, STRIP_TRAITS, WORKS, sideBorder, workApart, workBore, workDeck, workLaid, type BankSpotPlace, type Strip, type Border, type BorderCrossing, type BorderSeat, type NetCurve, type NetLevel, type NetNode, type NetSide, type NetsView, type NodeArm, type StripKind } from './worldnet';
import { BORE_CLEAR, DECK_THICK, NO_WORK, PILLAR_EVERY, emptyWorks, type PlaceWorks } from './seatworks';
import { borderText, nodeText } from './netsign';
import { crossingOf, isVoid } from './nature';
import { wayRaster } from './fieldway';
import type { TerrainDef } from './types';

/** The level of a tile no net holds. */
export const NO_SEAT = -32768;

/** What `SeatLayer.node` says of a tile of a way of the field (T744): neither along a border, nor of a node, nor of the arc of one. */
export const WAY_NODE = 3;

/** Where a seat meets a side of a place: the same for the two places of the side (as a water front of the hydrography, for any net). */
export interface NetFront {
  net: string;
  /** The net that shares the seat. */
  also?: string;
  side: NetSide;
  /** Its first tile along the side (from the side's first) and how many tiles: a seat on the border takes the whole side. */
  at: number;
  width: number;
  /** The level of the seat as it meets the side (of a seat along the border: at the side's first tile). */
  level: number;
  /** Whether it lies along the side (a seat on the border: `depth` tiles of it in the place) or crosses it (a course of the field). */
  along: boolean;
  depth?: number;
}

/** A course of the field inside a place: the points of its way in tiles of the place (the first and the last may lie beyond a side), its level and its width at each. */
export interface FieldStrand {
  net: string;
  strip: StripKind;
  /** The terrain its strip writes (a code of the universe's palette; T742, the sand of a precinct's track): absent, the kernel's own for the strip. */
  tile?: string;
  points: Array<{ x: number; y: number; level: number; width: number }>;
}

/** What a net of the field is on a place: its fronts on the sides, its strands inside. The fronts decide the border, the strands fill the inside. */
export interface FieldPart {
  fronts: NetFront[];
  strands: FieldStrand[];
}

/** The tiles of a place on one level of the nets. */
export interface SeatLayer {
  /** Which net holds each tile: its index in `PlaceSeat.nets` plus one; 0 none. */
  net: Uint8Array;
  /** Which strip (its index in `STRIPS` plus one). */
  strip: Uint8Array;
  /** The level of the seat (`NO_SEAT` where none), and what it asks of the ground (an index of `WORKS`). */
  level: Int16Array;
  work: Uint8Array;
  /** 1 on the square of a node, 2 on the arc of a curve and on the corner it cuts, 3 (`WAY_NODE`) on a way of the field. */
  node: Uint8Array;
  /** The terrain the strip of the tile writes (the code point of a code of the universe's palette; 0: the kernel's own for the strip). */
  tile: Uint32Array;
  /**
   * Where a second seat passes a tile another holds, over it or under it (a tunnel under a street, a viaduct over a road): the tile is of
   * the seat that lies on the ground, and the other is here.
   */
  passes: SeatPass[];
  /**
   * 1 where a pillar of a deck stands (T734): on the outer row of a seat on a viaduct, every `PILLAR_EVERY` tiles of the world along its
   * border (the same for the two places of the border), never on the water.
   */
  pillar: Uint8Array;
}

/** A seat that passes over or under a tile another seat holds. */
export interface SeatPass {
  /** The tile (row × size + column). */
  i: number;
  net: string;
  strip: StripKind;
  level: number;
  work: number;
}

/** The seat of the nets on a place. */
export interface PlaceSeat {
  cx: number;
  cy: number;
  size: number;
  nets: string[];
  /** The levels that hold something. */
  layers: Partial<Record<NetLevel, SeatLayer>>;
  fronts: NetFront[];
  /** The nodes at its corners: north-west, north-east, south-west, south-east. */
  nodes: [NetNode | undefined, NetNode | undefined, NetNode | undefined, NetNode | undefined];
  /** What its four sides carry, each as a text that is the same for the two places of the side (west, east, north, south): what a plan signs (`borderText`, netsign.ts). */
  sign: [string, string, string, string];
  /** The nodes at its four corners as texts, each the same for the four places of the corner (`nodeText`): what a plan signs with its sides. */
  corners: [string, string, string, string];
  /** The tiles held on the ground. */
  held: number;
}

/** What a seat that reaches a node offers a tile of its square. */
interface Offer {
  net: string;
  strip: StripKind;
  tile?: string;
  level: number;
  work: number;
}

/** A tile across a section: its strip and the terrain the strip writes. */
interface Cell {
  strip: StripKind;
  tile?: string;
}

/** The tiles across a section, from the first lot to the other. */
function cellsAcross(section: BorderSeat['section']): Cell[] {
  const out: Cell[] = [];
  for (const x of section) for (let k = 0; k < x.width; k++) out.push({ strip: x.strip, ...(x.tile !== undefined ? { tile: x.tile } : {}) });
  return out;
}

const emptyLayer = (S: number): SeatLayer => ({ net: new Uint8Array(S * S), strip: new Uint8Array(S * S), level: new Int16Array(S * S).fill(NO_SEAT), work: new Uint8Array(S * S), node: new Uint8Array(S * S), tile: new Uint32Array(S * S), passes: [], pillar: new Uint8Array(S * S) });

/** What a border carries, as a text: the same for the two places it parts (`borderText`: its seats, each whole). */
export function borderSign(nets: NetsView, b: Border): string {
  return borderText(nets.seatsOn(b));
}

/** Whether a seat is of water (a canal, T741): a strip of its section is water. */
const waterSeat = (seat: Pick<BorderSeat, 'section'>): boolean => seat.section.some((s) => STRIP_TRAITS[s.strip].water);

/**
 * Levels a strip of a seat stands over the seat's level: the quays of a canal over its water (T741), the platforms beside the rails of a line on
 * the ground over them (T739: the floor of a car; under the ground `netunder.ts` raises its own), within a step; nothing else.
 */
const riseOf = (seat: Pick<BorderSeat, 'section' | 'level'>, strip: StripKind, flat: boolean): number =>
  !STRIP_TRAITS[strip].walk ? 0 : waterSeat(seat) ? QUAY_RISE : !flat && strip === 'platform' && seat.level === 'ground' && seat.section.some((s) => STRIP_TRAITS[s.strip].rail) ? PLATFORM_RISE : 0;

/** The strips across a section with its rails taken away: each tile of rail becomes what lies beside the rails (the roadway of a street with the tram). */
function withoutRails(across: readonly Cell[]): Cell[] {
  return across.map((cell, k) => {
    if (!STRIP_TRAITS[cell.strip].rail) return cell;
    for (let d = 1; d < across.length; d++) for (const o of [k - d, k + d]) if (o >= 0 && o < across.length && !STRIP_TRAITS[across[o].strip].rail) return across[o];
    return { strip: 'verge' as const };
  });
}

/**
 * The seat of the nets on a place (the header). `fields`, what the nets of the field are on it (the waters of the hydrography,
 * `waterPart`): laid first, so a seat of the borders that crosses one lies over it (its bridge).
 */
export function placeSeat(nets: NetsView, cx: number, cy: number, fields: readonly FieldPart[] = [], banks: readonly BankPart[] = []): PlaceSeat {
  const S = nets.S;
  const rise = (seat: Pick<BorderSeat, 'section' | 'level'>, strip: StripKind) => riseOf(seat, strip, nets.flat === true);
  const names: string[] = [];
  const indexOf = (net: string): number => {
    let i = names.indexOf(net);
    if (i < 0) i = names.push(net) - 1;
    return i + 1;
  };
  const layers: Partial<Record<NetLevel, SeatLayer>> = {};
  const layerOf = (level: NetLevel): SeatLayer => (layers[level] ??= emptyLayer(S));
  const fronts: NetFront[] = [];
  const corners: Array<[number, number]> = [[cx, cy], [cx + 1, cy], [cx, cy + 1], [cx + 1, cy + 1]];
  const nodes = corners.map(([x, y]) => nets.node(x, y)) as PlaceSeat['nodes'];
  const sides = ([0, 1, 2, 3] as const).map((side) => nets.seatsOn(sideBorder(cx, cy, side)));
  /** The corners at the first and at the last tile of each side: west and east run north to south, north and south west to east. */
  const ends: ReadonlyArray<readonly [number, number]> = [[0, 2], [1, 3], [0, 1], [2, 3]];

  // The nets along the rivers (T707): their tiles beside the water, at no level of their own (they lie on the ground as it is).
  for (const bank of banks) {
    const ground = layerOf('ground'), n = indexOf(bank.net);
    for (const [i, cell] of bank.tiles) {
      if (!Number.isInteger(i) || i < 0 || i >= S * S) continue;
      ground.net[i] = n;
      ground.strip[i] = STRIPS.indexOf(cell.strip) + 1;
      ground.tile[i] = cell.tile?.codePointAt(0) ?? 0;
    }
  }

  // The courses of the field: the strands inside, the fronts on the border.
  for (const part of fields) {
    const ground = layerOf('ground');
    const onSide = (side: NetSide, k: number, net: string) => part.fronts.some((f) => f.net === net && f.side === side && k >= f.at && k < f.at + f.width);
    for (const strand of part.strands) {
      const n = indexOf(strand.net), strip = STRIPS.indexOf(strand.strip) + 1;
      for (let ly = 0; ly < S; ly++)
        for (let lx = 0; lx < S; lx++) {
          // On the border a course lies only in its fronts.
          const edge: Array<[NetSide, number]> = [];
          if (lx === 0) edge.push([0, ly]);
          if (lx === S - 1) edge.push([1, ly]);
          if (ly === 0) edge.push([2, lx]);
          if (ly === S - 1) edge.push([3, lx]);
          if (edge.length && !edge.some(([side, k]) => onSide(side, k, strand.net))) continue;
          let best = Infinity, level = 0;
          const px = lx + 0.5, py = ly + 0.5;
          for (let k = 0; k + 1 < strand.points.length; k++) {
            const a = strand.points[k], b = strand.points[k + 1];
            const dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy;
            const u = len ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / len)) : 0;
            const d = Math.hypot(px - a.x - u * dx, py - a.y - u * dy) - (a.width + u * (b.width - a.width)) / 2;
            if (d < best) (best = d), (level = Math.round(a.level + u * (b.level - a.level)));
          }
          if (best > 0) continue;
          const i = ly * S + lx;
          ground.net[i] = n;
          ground.strip[i] = strip;
          ground.level[i] = level;
          if (strand.tile) ground.tile[i] = strand.tile.codePointAt(0) ?? 0;
        }
    }
    for (const f of part.fronts) {
      fronts.push(f);
      const strand = part.strands.find((s) => s.net === f.net);
      for (let k = Math.max(0, f.at); k < Math.min(S, f.at + f.width); k++) {
        const i = f.side === 0 ? k * S : f.side === 1 ? k * S + S - 1 : f.side === 2 ? k : (S - 1) * S + k;
        ground.net[i] = indexOf(f.net);
        ground.strip[i] = STRIPS.indexOf(strand?.strip ?? 'channel') + 1;
        ground.level[i] = f.level;
        if (strand?.tile) ground.tile[i] = strand.tile.codePointAt(0) ?? 0;
      }
    }
  }

  // The ways of the field (T744, `fieldway.ts`): every tile whose middle lies within half the section of a line is of its way, its strip
  // by its distance from the line, its level and its work the profile's where the line passes nearest. Laid before the seats of the
  // borders: at the corner a way leaves them by, the square of the node is the node's.
  // (In the order of their names: what the place answers is the same from the graph and from the mark of its plan.)
  const ways = [...(nets.waysNear?.(cx, cy) ?? [])].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  if (ways.length) {
    const ground = layerOf('ground');
    const raster = wayRaster(ways, cx * S, cy * S, S);
    const cells = new Map<string, Cell[]>();
    for (let i = 0; i < S * S; i++) {
      const t = raster[i];
      if (!t) continue;
      const w = ways[t.piece];
      let across = cells.get(w.id);
      if (!across) cells.set(w.id, (across = cellsAcross(w.section)));
      const out = Math.min(Math.max(0, Math.ceil(w.half) - 1), Math.floor(t.d));
      const cell = across[Math.min(across.length - 1, Math.floor(w.half) + out)];
      const o = Math.min(w.levels.length - 1, Math.max(0, Math.floor(t.s)));
      ground.net[i] = indexOf(w.net);
      ground.strip[i] = STRIPS.indexOf(cell.strip) + 1;
      ground.level[i] = w.levels[o];
      ground.work[i] = w.works[o];
      ground.node[i] = WAY_NODE;
      ground.tile[i] = cell.tile?.codePointAt(0) ?? 0;
      // The pillars of a viaduct: on its outer tiles, every `PILLAR_EVERY` tiles along its way.
      if (WORKS[w.works[o]] === 'viaduct' && out === Math.ceil(w.half) - 1 && Math.floor(w.at + t.s) % PILLAR_EVERY === 0) ground.pillar[i] = 1;
    }
    // Its fronts: where a way crosses a side of the place (a cut of its line: the same point for the two places of the side).
    // (Two pieces meet at a cut, the one that ends there and the one that begins: the level of the front is the lower of theirs, whichever
    // of the two the place has first.)
    const seen = new Map<string, NetFront>();
    for (const w of ways)
      for (const [x, y, level] of [[w.x0, w.y0, w.levels[0]], [w.x1, w.y1, w.levels[w.levels.length - 1]]] as const) {
        const lx = x - cx * S, ly = y - cy * S;
        const on: Array<[NetSide, number]> = [];
        if (ly > 0 && ly < S && (lx === 0 || lx === S)) on.push([lx === 0 ? 0 : 1, ly]);
        if (lx > 0 && lx < S && (ly === 0 || ly === S)) on.push([ly === 0 ? 2 : 3, lx]);
        for (const [side, at] of on) {
          const first = Math.max(0, Math.min(S - 1, Math.round(at - w.half)));
          const key = `${w.net}|${side}|${first}`;
          const had = seen.get(key);
          if (had) {
            had.level = Math.min(had.level, level);
            continue;
          }
          const front: NetFront = { net: w.net, side, at: first, width: Math.min(S - first, 2 * w.half), level, along: false };
          seen.set(key, front);
          fronts.push(front);
        }
      }
  }

  for (const level of NET_LEVELS) {
    const seats = sides.map((list) => list.find((s) => s.level === level));
    const armsOf = (q: number): NodeArm[] => (nodes[q]?.arms ?? []).filter((a) => a.seat.level === level);
    // A place holds its quarter of the square of a node even where none of its own sides carries a seat (a road that ends at its corner).
    if (!seats.some(Boolean) && ![0, 1, 2, 3].some((q) => armsOf(q).length)) continue;
    const layer = layerOf(level);
    /**
     * Two seats on one tile more than a step apart are on two floors (a tunnel under a street, a viaduct over a road): the tile is of the
     * one that lies on the ground (not on a viaduct nor in a tunnel; of two alike, the higher), and the other passes (`SeatPass`).
     */
    const off = workApart;
    const twoFloors = (a: { level: number }, b: { level: number }) => Math.abs(a.level - b.level) > STEP;
    const holds = (a: { level: number; work: number }, b: { level: number; work: number }) => (off(a.work) !== off(b.work) ? !off(a.work) : a.level >= b.level);
    const set = (lx: number, ly: number, net: string, cell: Cell, lv: number, work: number, node = 0) => {
      const i = ly * S + lx;
      layer.net[i] = indexOf(net);
      layer.strip[i] = STRIPS.indexOf(cell.strip) + 1;
      layer.level[i] = lv;
      layer.work[i] = work;
      layer.node[i] = node;
      layer.tile[i] = cell.tile?.codePointAt(0) ?? 0;
    };
    /**
     * Where a net of a seat only turns at a node (a curve of its, and of its own nothing but the two borders the curve joins): its curve,
     * and whether the whole seat turns with it (`whole`: no other net on the seat, or one that has the same two borders). Then the seat
     * leaves its border where the arc does. Where the seat is shared with a net that goes on (a street the tram turns off), the seat goes
     * on to the node without its rails, and the rails alone take the arc.
     */
    const turnOf = (q: number, seat: BorderSeat): { curve: NetCurve; whole: boolean } | undefined => {
      const node = nodes[q];
      if (!node) return undefined;
      const on = [seat.net, ...(seat.also ? [seat.also] : [])];
      const of = (net: string) => armsOf(q).filter((a) => a.seat.net === net || a.seat.also === net);
      for (const net of on) {
        const curves = node.curves.filter((c) => c.net === net);
        if (curves.length !== 1 || of(net).length !== 2) continue;
        const whole = on.every((o) => o === net || (of(o).length === 2 && of(o).every((a) => curves[0].arms.includes(a.side))));
        return { curve: curves[0], whole };
      }
      return undefined;
    };
    /**
     * The basin of a node (T741): the canal that ends there, one border of it reaching the node and no curve of it. Its square is the basin's,
     * `BASIN_HALF` tiles each way: its water `BASIN_WATER` each way around the corner, its quays around the water.
     */
    const basinOf = (q: number): NodeArm | undefined => {
      if (level !== 'ground' || !nodes[q]) return undefined;
      const water = armsOf(q).filter((a) => waterSeat(a.seat));
      return water.find((a) => water.filter((b) => b.seat.net === a.seat.net).length === 1 && !nodes[q]!.curves.some((c) => c.net === a.seat.net));
    };
    /** The seats that reach the square of a node: all but those that turn whole on their arc. Its half is the widest of them, or the basin's. */
    const inSquare = (q: number): NodeArm[] => armsOf(q).filter((a) => !turnOf(q, a.seat)?.whole);
    const squareHalf = (q: number): number => inSquare(q).reduce((n, a) => Math.max(n, a.seat.half), basinOf(q) ? BASIN_HALF : 0);
    /** The strips across a seat beside a node: without its rails where they turn off on their arc and the seat goes on. */
    const acrossAt = (q: number, seat: BorderSeat): Cell[] => {
      const turn = turnOf(q, seat);
      return turn && !turn.whole ? withoutRails(cellsAcross(seat.section)) : cellsAcross(seat.section);
    };

    // The strips along the sides, between the squares of the nodes at their two ends.
    seats.forEach((seat, s) => {
      if (!seat) return;
      const side = s as NetSide;
      const across = cellsAcross(seat.section);
      // The place lies beyond the border (south, east of it) where the border is its north or its west side.
      const beyond = side === 0 || side === 2;
      const [q0, q1] = ends[side];
      const t0 = turnOf(q0, seat), t1 = turnOf(q1, seat);
      const lo = t0?.whole ? Math.max(t0.curve.radius, seat.half) : squareHalf(q0), hi = S - (t1?.whole ? Math.max(t1.curve.radius, seat.half) : squareHalf(q1));
      const bare0 = t0 && !t0.whole ? acrossAt(q0, seat) : undefined, bare1 = t1 && !t1.whole ? acrossAt(q1, seat) : undefined;
      fronts.push({ net: seat.net, ...(seat.also ? { also: seat.also } : {}), side, at: 0, width: S, level: seat.levels[0], along: true, depth: seat.half });
      // The pillars of a viaduct (T734): on its outer row, every `PILLAR_EVERY` tiles of the world along the border.
      const along0 = side < 2 ? cy * S : cx * S;
      for (let t = lo; t < hi; t++) {
        // Within the radius of a node where its rails turn off, the seat is drawn without them.
        const strips = bare0 && t < t0!.curve.radius ? bare0 : bare1 && t >= S - t1!.curve.radius ? bare1 : across;
        const pillar = WORKS[seat.works[t]] === 'viaduct' && (((along0 + t) % PILLAR_EVERY) + PILLAR_EVERY) % PILLAR_EVERY === 0;
        for (let k = 0; k < seat.half; k++) {
          const lx = side === 0 ? k : side === 1 ? S - 1 - k : t, ly = side === 2 ? k : side === 3 ? S - 1 - k : t;
          const cell = strips[beyond ? seat.half + k : seat.half - 1 - k];
          set(lx, ly, seat.net, cell, seat.levels[t] + rise(seat, cell.strip), seat.works[t]);
          if (pillar && k === seat.half - 1) layer.pillar[ly * S + lx] = 1;
        }
      }
    });

    // The squares of the nodes: each tile the strip of the seat that passes there that is more of a way through.
    for (let q = 0; q < 4; q++) {
      const node = nodes[q];
      if (!node) continue;
      const basin = basinOf(q);
      const arms = inSquare(q).filter((a) => a !== basin);
      const h = squareHalf(q);
      if (!h) continue;
      // The basin's water and its quays: the canal's own strips.
      const basinCells = basin ? cellsAcross(basin.seat.section) : [];
      const basinWater = basinCells.find((c) => STRIP_TRAITS[c.strip].water), basinQuay = basinCells.find((c) => STRIP_TRAITS[c.strip].walk) ?? { strip: 'platform' as const };
      const basinAt = basin ? (basin.side === 1 || basin.side === 3 ? 0 : S - 1) : 0;
      const arm = (side: NetSide) => arms.find((a) => a.side === side);
      for (let v = 0; v < h; v++)
        for (let u = 0; u < h; u++) {
          // The tile in the place, and where it lies from the corner (east and south of it are positive).
          const east = q === 0 || q === 2, south = q === 0 || q === 1;
          const ox = east ? u : -1 - u, oy = south ? v : -1 - v;
          const lx = east ? u : S - 1 - u, ly = south ? v : S - 1 - v;
          const offer = (a: NodeArm | undefined, own: boolean, lateral: number, along: number): Offer | undefined => {
            if (!a) return undefined;
            const strips = acrossAt(q, a.seat);
            const k = a.seat.half + lateral;
            if (k < 0 || k >= strips.length) return undefined;
            // Of its own border the tile at that distance from the corner; of the border beyond the corner, the tile beside it.
            const first = a.side === 1 || a.side === 3;
            const t = own ? (first ? along : S + along) : first ? 0 : S - 1;
            return { net: a.seat.net, strip: strips[k].strip, ...(strips[k].tile !== undefined ? { tile: strips[k].tile } : {}), level: a.seat.levels[t] + rise(a.seat, strips[k].strip), work: a.seat.works[t] };
          };
          const hOwn = arm(ox < 0 ? 0 : 1), vOwn = arm(oy < 0 ? 2 : 3);
          const byRow = offer(hOwn ?? arm(ox < 0 ? 1 : 0), !!hOwn, oy, ox), byColumn = offer(vOwn ?? arm(oy < 0 ? 3 : 2), !!vOwn, ox, oy);
          // Of two on one floor, the one that is more of a way through; of two on two floors, the one on the ground, and the other passes.
          const apart = !!byRow && !!byColumn && twoFloors(byRow, byColumn);
          let best = byRow && byColumn ? (apart ? (holds(byRow, byColumn) ? byRow : byColumn) : STRIP_TRAITS[byColumn.strip].through > STRIP_TRAITS[byRow.strip].through ? byColumn : byRow) : (byRow ?? byColumn);
          const other = best === byRow ? byColumn : byRow;
          if (best && other && apart) layer.passes.push({ i: ly * S + lx, net: other.net, strip: other.strip, level: other.level, work: other.work });
          // The basin (T741): its water or its quay; a seat on another floor passes (the high bridge over it), on its floor the strip more of a way.
          if (basin) {
            const wet = Math.max(Math.abs(ox + 0.5), Math.abs(oy + 0.5)) < BASIN_WATER && basinWater;
            const cell: Cell = wet ? basinWater : basinQuay;
            const d: Offer = { net: basin.seat.net, strip: cell.strip, ...(cell.tile !== undefined ? { tile: cell.tile } : {}), level: basin.seat.levels[basinAt] + rise(basin.seat, cell.strip), work: basin.seat.works[basinAt] };
            if (!best) best = d;
            else if (twoFloors(best, d)) {
              const keep = holds(best, d) ? best : d;
              const pass = keep === d ? best : d;
              layer.passes.push({ i: ly * S + lx, net: pass.net, strip: pass.strip, level: pass.level, work: pass.work });
              best = keep;
            } else if (STRIP_TRAITS[d.strip].through >= STRIP_TRAITS[best.strip].through) best = d;
          }
          if (best) set(lx, ly, best.net, best, best.level, best.work, 1);
          else if (node.level !== undefined && level === 'ground') set(lx, ly, arms[0].seat.net, { strip: 'verge' }, node.level, 0, 1);
        }
    }

    // The arcs of the curves: the strips of the section between two circles around the centre, and the corner they cut. The whole seat
    // where it turns whole; the section of the net that turns alone where the seat it shares goes on.
    for (let q = 0; q < 4; q++) {
      const node = nodes[q];
      if (!node) continue;
      for (const c of node.curves) {
        const arm = armsOf(q).find((a) => a.seat.net === c.net || a.seat.also === c.net);
        if (!arm) continue;
        const seat = arm.seat;
        const own = !!seat.also && !turnOf(q, seat)?.whole;
        const section = own ? (c.section ?? seat.section) : seat.section;
        const across = cellsAcross(section);
        const R = c.radius, half = across.length / 2;
        const [nx, ny] = corners[q];
        const beside = arm.side === 1 || arm.side === 3 ? 0 : S - 1;
        const lv = seat.levels[beside], work = seat.works[beside];
        const net = own ? c.net : seat.net;
        const sx = c.arms[0] === 0 ? -1 : 1, sy = c.arms[1] === 2 ? -1 : 1;
        for (let ly = 0; ly < S; ly++)
          for (let lx = 0; lx < S; lx++) {
            // The tile from the corner, turned so that the place the curve cuts lies in the positive quarter.
            const U = sx * (cx * S + lx + 0.5 - nx * S), V = sy * (cy * S + ly + 0.5 - ny * S);
            if (U <= -half || V <= -half || U >= R || V >= R) continue;
            const d = Math.hypot(U - R, V - R);
            const i = ly * S + lx;
            const held = layer.net[i] ? { net: names[layer.net[i] - 1], strip: STRIPS[layer.strip[i] - 1], level: layer.level[i], work: layer.work[i] } : undefined;
            if (d >= R - half && d < R + half) {
              const cell = across[Math.min(across.length - 1, Math.floor(d - (R - half)))];
              const arc = { level: lv + rise(seat, cell.strip), work };
              // On another floor than what holds the tile, one of the two passes; on its floor the strip that is more of a way through takes it.
              if (held && twoFloors(held, arc)) {
                if (holds(held, arc)) layer.passes.push({ i, net, strip: cell.strip, level: arc.level, work });
                else (layer.passes.push({ i, ...held }), set(lx, ly, net, cell, arc.level, work, 2));
              } else if (!held || STRIP_TRAITS[cell.strip].through > STRIP_TRAITS[held.strip].through) set(lx, ly, net, cell, arc.level, work, 2);
            } else if (d >= R + half && U > 0 && V > 0 && !held) set(lx, ly, net, { strip: 'verge' }, lv, work, 2);
          }
      }
    }
  }

  const sign = sides.map((list) => borderText(list)) as PlaceSeat['sign'];
  const cornerTexts = nodes.map((n) => nodeText(n, S)) as PlaceSeat['corners'];
  let held = 0;
  const ground = layers.ground;
  if (ground) for (let i = 0; i < S * S; i++) if (ground.net[i]) held++;
  return { cx, cy, size: S, nets: names, layers, fronts, nodes, sign, corners: cornerTexts, held };
}

// --- The seat on the grid of a place (T730, C8) --------------------------------------------------------------------------------------

/** The codes of the world the strips of a seat write where their kind of net says none of its own (`Kernel.seatCodes`). */
export interface SeatCodes {
  /** The roadway, the parking, a path, the rails: the code the layout digs its paths with. */
  road: string;
  /** The sidewalk and the platform: the world's sidewalk where it has one, else the road's. */
  sidewalk?: string;
  /** The verge where the draft is not ground one walks: the base ground. */
  ground: string;
  /** The deck of a bridge. */
  bridge: string;
  /** The water of a canal. */
  water: string;
  /**
   * Every how many tiles of the world a net over the ground stands a mast (T740, its kind's `supports.every`): undefined for a kind not known
   * any more, which keeps `PILLAR_EVERY`.
   */
  supports?: (net: string) => number | undefined;
}

/**
 * What the seat of a place is on its grid, before the program of its environment runs (the study's § 5.4 of T679: the tiles of a seat
 * are the kernel's): the codes it writes, the tiles it holds, the level of each, the gates of the sides that carry a seat.
 */
export interface SeatGround {
  /** The code the kernel writes on a tile a seat holds, where it is not the draft's own. */
  codes: Map<number, string>;
  /** Every tile a seat of the ground holds: the program does not write them, no lot takes them, nothing is put on them, no ramp moves them. */
  held: Set<number>;
  /** Those of them nobody walks (the water of a canal, a conduit): no path is carved through them. */
  closed: Set<number>;
  /** The level each of them lies at, tile → level: the profile of its seat (`Chunk.pins`). */
  pins: Record<string, number>;
  /** The gate of each side (west, east, north, south) that carries a seat: the tile at its middle; undefined where the side carries none. */
  gates: [number | undefined, number | undefined, number | undefined, number | undefined];
  /** The sides that carry a way a body walks, and how many they are. */
  fronts: [boolean, boolean, boolean, boolean];
  ways: number;
  /** The tiles of its bridges. */
  bridges: number[];
  /** The spots of the bank on it (T707, `bankSpots`): where a mill, a washhouse, a jetty stand by a river. */
  spots?: BankSpot[];
  /**
   * Of every tile a seat holds: its strip (its index in `STRIPS` plus one; 0 none), 1 on the square of a node and 2 on a curve, its net (its
   * index in `nets` plus one): what the spots of the furniture are read from (T731, netspots.ts).
   */
  strips: Uint8Array;
  nodes: Uint8Array;
  net: Uint8Array;
  nets: readonly string[];
  /**
   * The works of its seats that do not lie on the ground (T734, `seatworks.ts`): the decks of the viaducts and of the high bridges, the
   * bores of the tunnels, the pillars; the spans of the nets over the ground and their masts (T740). Their tiles are held, but the ground under
   * a deck, over a bore, under a span is the place's own: no pin, no code of a strip, no spot. Undefined where it has none.
   */
  works?: PlaceWorks;
  /**
   * The nets over the ground on it (T740): of every tile of a span or of a mast, its net (its index in `nets` plus one), and every how many
   * tiles of the world each of them stands its masts. What the spots of the masts (`pole`) are read from.
   */
  aerial?: { net: Uint8Array; every: Readonly<Record<string, number>> };
}

/** The names of the ways inside a precinct (`PRECINCT_NET` of precinct.ts, which reads this file). */
const PRECINCT_PREFIX = 'precinct.';

/** Whether a terrain is ground a body walks outdoors: what a strip one walks may be written with (never a floor a lot would be made of). */
const openGround = (t: TerrainDef | undefined): boolean => !!t && t.solid === false && !t.indoor && t.layer !== 'door' && t.layer !== 'wall' && crossingOf(t) === 'walk';

/**
 * The seat of a place on its grid (`SeatGround`): `draft` the codes of the place row by row (its waters laid). A strip one walks is
 * written with the terrain its kind of net says (a code of the palette that is ground one walks outdoors), else with the world's own for
 * the strip; on a bridge with the deck of the world's bridges, whatever the strip, and so over the water of the draft (a river along the
 * border, inside the strip: a deck over it, never asphalt); a verge keeps the ground it finds where one walks it.
 * The water of a canal is written where the draft has none. Never on the void. Undefined where no seat of the ground holds a tile.
 * `relief`, the level of the ground of a tile before any seat (T734): where the land does not cover the vault of a bore, or reaches the slab of
 * a deck, the seat lies on it as on the ground (a cutting open to the sky on the flank of a hill, an embankment where the slope meets the deck),
 * at the same level; without it the works are as the profile says.
 */
export function seatGround(seat: PlaceSeat, draft: string, palette: Readonly<Record<string, TerrainDef>>, own: SeatCodes, relief?: (i: number) => number, gates?: readonly number[]): SeatGround | undefined {
  const ground0 = seat.layers.ground, above = seat.layers.above;
  const layer = ground0 && seat.held ? ground0 : undefined;
  if (!layer && !above?.net.some(Boolean)) return undefined;
  const S = seat.size;
  const out: SeatGround = { codes: new Map(), held: new Set(), closed: new Set(), pins: {}, gates: [undefined, undefined, undefined, undefined], fronts: [false, false, false, false], ways: 0, bridges: [], strips: new Uint8Array(S * S), nodes: new Uint8Array(S * S), net: new Uint8Array(S * S), nets: seat.nets };
  // The works (T734): a deck or a bore where the seat that holds the tile is one, or where one passes over or under the seat on the ground.
  let works = undefined as PlaceWorks | undefined;
  const earth = (n: number): boolean => !!seat.nets[n - 1]?.startsWith(PRECINCT_PREFIX);
  /** The terrain a strip paves with: the one its kind of net says (ground one walks outdoors), else the world's own for the strip. */
  const paved = (strip: StripKind, said: string | undefined): string => (said && openGround(palette[said]) ? said : strip === 'sidewalk' || strip === 'platform' ? (own.sidewalk ?? own.road) : own.road);
  const work = (i: number, w: number, level: number, strip: StripKind, said: string | undefined, pillar: boolean) => {
    works ??= emptyWorks(S);
    if (workDeck(w)) {
      if (works.deck[i] === NO_WORK) works.decks++;
      works.deck[i] = level;
      // A pillar stands on the land, never in the water a boat sails.
      if (pillar && WORKS[w] === 'viaduct' && palette[draft[i]]?.layer !== 'liquid') works.pillar[i] = 1;
    } else {
      if (works.bore[i] === NO_WORK) works.bores++;
      works.bore[i] = level;
    }
    works.top[i] = paved(strip, said).codePointAt(0) ?? 0;
  };
  if (layer) for (const p of layer.passes) if (workDeck(p.work) || workBore(p.work)) if (layer.net[p.i] && !isVoid(palette[draft[p.i]])) work(p.i, p.work, p.level, p.strip, undefined, false);
  for (let i = 0; i < S * S && layer; i++) {
    if (!layer.net[i]) continue;
    const here = palette[draft[i]];
    if (isVoid(here)) continue;
    const strip = STRIPS[layer.strip[i] - 1];
    const traits = STRIP_TRAITS[strip];
    const said = layer.tile[i] ? String.fromCodePoint(layer.tile[i]) : undefined;
    out.held.add(i);
    // A deck or a bore holds the tile (T734): the ground under it, or over it, stays the place's own; where the land does not cover the vault, or
    // reaches the slab, the seat lies on it (below, as a tile of the ground).
    if (workApart(layer.work[i]) && layer.level[i] !== NO_SEAT) {
      const g = relief?.(i), lv = layer.level[i];
      const open = g !== undefined && Number.isFinite(g) && here?.layer !== 'liquid' && (workBore(layer.work[i]) ? g < lv + BORE_CLEAR + 1 : g >= lv - DECK_THICK);
      if (!open) {
        work(i, layer.work[i], lv, strip, said, !!layer.pillar[i]);
        continue;
      }
    }
    // A net along the rivers has no level of its own: its tiles lie on the ground as it is (T707). Nor has a seat laid on the land already
    // seen (T733, `laid`): no earth is moved there, so nothing built beside it moves; but over a water, where it is its low bridge.
    if (layer.level[i] !== NO_SEAT && !(workLaid(layer.work[i]) && here?.layer !== 'liquid')) out.pins[i] = layer.level[i];
    out.strips[i] = layer.strip[i];
    out.nodes[i] = layer.node[i];
    out.net[i] = layer.net[i];
    let code: string | undefined;
    if (traits.water) {
      out.closed.add(i);
      if (here?.layer !== 'liquid') code = said && palette[said]?.layer === 'liquid' ? said : own.water;
    } else if (!traits.walk) out.closed.add(i);
    // A low bridge where the profile crosses a water, and wherever a strip one walks lies over the water of the draft (a river that runs
    // along the border, inside the strip): the street passes over it on a deck, never paving it over.
    // The seat of a precinct (T795) is earth moved, as its lots are: a pond under it is filled, never crossed on a deck (no river is ever under it, `precinctDry`).
    else if (!earth(layer.net[i]) && (WORKS[layer.work[i]] === 'bridge' || here?.layer === 'liquid')) {
      out.bridges.push(i);
      code = own.bridge;
    } else if (said && openGround(palette[said])) code = said;
    else if (strip === 'sidewalk' || strip === 'platform') code = own.sidewalk ?? own.road;
    else if (strip === 'verge') code = openGround(here) ? undefined : own.ground;
    else code = own.road;
    if (code !== undefined && code !== draft[i] && palette[code]) out.codes.set(i, code);
  }
  // The gate of a side that carries a seat: its middle tile, the same for the two places of the side. Not on a deck nor over a bore (T734):
  // the place meets its neighbour on the ground, where the seat lies on it.
  if (above) works = aerialWorks(out, above, seat, draft, palette, own, works, new Set(gates ?? []));
  const mid = S >> 1;
  const onGround = (i: number) => !!layer && out.held.has(i) && !layer.node[i] && layer.level[i] !== NO_SEAT && !workApart(layer.work[i]) && !out.closed.has(i);
  ([mid * S, mid * S + S - 1, mid, (S - 1) * S + mid] as const).forEach((g, side) => {
    if (!onGround(g)) return;
    out.gates[side] = g;
    const step = side === 0 ? 1 : side === 1 ? -1 : side === 2 ? S : -S;
    for (let k = 0, i = g; k < NET_LIMITS.half && onGround(i); k++, i += step) if (!out.closed.has(i)) out.fronts[side] = true;
  });
  out.ways = out.fronts.filter(Boolean).length;
  if (works) out.works = works;
  return out.held.size ? out : undefined;
}

/**
 * The spans and the masts of the nets over the ground on a place (T740, the level `above` of docs/design/catena-delle-scale.md § 6.3): every
 * tile of such a seat is a span at the level of its profile (the graph keeps it `AERIAL_CLEAR` over the ground: a body walks under it); its
 * masts stand along the border it runs on, every `supports.every` tiles of the world (the same for the two places of the border: a mast on
 * each side, a gantry), each on the **kerb**: the first tile from the border that the seat on the ground leaves (nothing, or a strip one
 * furnishes: never a roadway, a rail, a node), never on the void nor in the water, never at a gate of the place (`gates`: the way in stays
 * open). A mast is a wall: held and closed (no lot, no path, no
 * spot on it); a span is held and closed too (no lot under it, the program does not write it), but nothing stops who passes under it.
 */
function aerialWorks(out: SeatGround, above: SeatLayer, seat: PlaceSeat, draft: string, palette: Readonly<Record<string, TerrainDef>>, own: SeatCodes, had: PlaceWorks | undefined, gates: ReadonlySet<number>): PlaceWorks | undefined {
  const S = seat.size, ground = seat.layers.ground;
  let works = had;
  const net = new Uint8Array(S * S), every: Record<string, number> = {};
  const everyOf = (n: number): number => {
    const name = seat.nets[n - 1];
    const e = own.supports?.(name);
    return (every[name] = Number.isInteger(e) && e! >= 2 && e! <= S ? e! : PILLAR_EVERY);
  };
  const dry = (i: number) => {
    const t = palette[draft[i]];
    return !!t && !isVoid(t) && t.layer !== 'liquid';
  };
  for (let i = 0; i < S * S; i++) {
    if (!above.net[i] || above.level[i] === NO_SEAT || isVoid(palette[draft[i]])) continue;
    works ??= emptyWorks(S);
    if (works.span[i] === NO_WORK) works.spans++;
    works.span[i] = above.level[i];
    if (above.tile[i]) works.top[i] = above.tile[i];
    net[i] = above.net[i];
    everyOf(above.net[i]);
    // Nothing grows through it: the trees under a span are cleared to the base ground (a place laid anew; the land already seen keeps them).
    if (palette[draft[i]]?.layer === 'vegetation' && palette[own.ground] && !out.codes.has(i)) out.codes.set(i, own.ground);
    out.held.add(i);
    out.closed.add(i);
  }
  if (!works) return had;
  // The masts: from each tile of a span on the border, at the world's step, inwards to the kerb.
  const sides: Array<[NetSide, (t: number, k: number) => number, number]> = [
    [0, (t, k) => t * S + k, seat.cy * S],
    [1, (t, k) => t * S + S - 1 - k, seat.cy * S],
    [2, (t, k) => k * S + t, seat.cx * S],
    [3, (t, k) => (S - 1 - k) * S + t, seat.cx * S],
  ];
  for (const [, at, from] of sides)
    for (let t = 0; t < S; t++) {
      const i0 = at(t, 0);
      // Never on a gate of the place, nor behind it: the way in stays open (rule 10).
      if (!net[i0] || above.node[i0] || gates.has(i0)) continue;
      const e = every[seat.nets[net[i0] - 1]] ?? PILLAR_EVERY;
      if ((((from + t) % e) + e) % e !== 0) continue;
      for (let k = 0; k <= NET_LIMITS.half; k++) {
        const i = at(t, k);
        const g = ground?.net[i] ? STRIPS[ground.strip[i] - 1] : undefined;
        if (!dry(i) || (g && (!STRIP_TRAITS[g].furnish || ground!.node[i])) || works.mast[i] !== NO_WORK || works.deck[i] !== NO_WORK) continue;
        works.mast[i] = above.level[i0];
        works.masts++;
        net[i] = net[i0];
        if (palette[draft[i]]?.layer === 'vegetation' && palette[own.ground] && !out.codes.has(i)) out.codes.set(i, own.ground);
        out.held.add(i);
        out.closed.add(i);
        break;
      }
    }
  out.aerial = { net, every };
  return works;
}

/** How far from a side of a lot a seat may lie for the side to give on it, in tiles: a strip of garden, the edge of a block. */
export const FRONT_REACH = 3;

/**
 * The sides of a lot (west, east, north, south) that give on a seat (the study's § 7.1 of T679: the fronts): straight out of the side,
 * within `FRONT_REACH` tiles, a tile of a way a body walks. What the building of the lot receives as «the street».
 */
export function lotFronts(ground: Pick<SeatGround, 'held' | 'closed'> | undefined, S: number, lot: { x0: number; y0: number; x1: number; y1: number }): [boolean, boolean, boolean, boolean] {
  const out: [boolean, boolean, boolean, boolean] = [false, false, false, false];
  if (!ground) return out;
  const way = (c: number, r: number) => c >= 0 && r >= 0 && c < S && r < S && ground.held.has(r * S + c) && !ground.closed.has(r * S + c);
  for (let d = 1; d <= FRONT_REACH; d++) {
    for (let r = Math.max(0, lot.y0); r <= Math.min(S - 1, lot.y1); r++) {
      if (way(lot.x0 - d, r)) out[0] = true;
      if (way(lot.x1 + d, r)) out[1] = true;
    }
    for (let c = Math.max(0, lot.x0); c <= Math.min(S - 1, lot.x1); c++) {
      if (way(c, lot.y0 - d)) out[2] = true;
      if (way(c, lot.y1 + d)) out[3] = true;
    }
  }
  return out;
}

// --- The nets along the rivers (T707, docs/design/idrografia.md § 6.1) --------------------------------------------------------------

/** A tile of a seat that is not on a border: its strip, and the terrain the strip writes (a code of the palette; none: the world's own). */
export interface SeatCell {
  strip: StripKind;
  tile?: string;
}

/** A net along the rivers on a place (`route: 'bank'`): the tiles it holds beside the water, each the strip it is. */
export interface BankPart {
  net: string;
  tiles: ReadonlyMap<number, SeatCell>;
}

/**
 * The strips of a net along the rivers on a bank, from the water outward: the first half of its section (the sidewalk of a street by the
 * water, its roadway beyond; a footpath's path), as many tiles as a border seat lays in one place.
 */
export function bankAcross(section: readonly Strip[]): SeatCell[] {
  const all: SeatCell[] = [];
  for (const x of section) for (let k = 0; k < x.width; k++) all.push({ strip: x.strip, ...(x.tile !== undefined ? { tile: x.tile } : {}) });
  return all.slice(0, all.length >> 1);
}

/** The tile of a side's row at a step along it (west and east from north to south, north and south from west to east). */
const sideTile = (S: number, side: NetSide, k: number): number => (side === 0 ? k * S : side === 1 ? k * S + S - 1 : side === 2 ? k : (S - 1) * S + k);

/** The runs of a side's row that are water of a river: where the rivers cross it (the fronts of the hydrography, the same from either place). */
export function riverRuns(S: number, river: ArrayLike<number>, side: NetSide): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let k = 0; k < S; ) {
    if (!river[sideTile(S, side, k)]) {
      k++;
      continue;
    }
    let j = k;
    while (j < S && river[sideTile(S, side, j)]) j++;
    out.push([k, j]);
    k = j;
  }
  return out;
}

/**
 * A net along the rivers on a place (the header; the study's § 6.1: «the bank is a possible seat»): on the two banks of every river of
 * the place, the tiles as far from its water as the strips of a bank (`bankAcross`; the distance of a king's move, so the walk does not
 * break where the river turns), each the strip at its distance. **The fronts decide the border, the inside is filled**: on the row of a
 * side a tile is of the bank only beside a river that crosses the side (`riverRuns`: what the place across the side has as well), at its
 * distance along the side, and only on the sides the place shares the net with (`sides`: the place across it lays it too). Never on water,
 * never on what is not ground one walks (`open`), never on the four corner tiles. `river`: 1 where the course of the place is the water of a
 * river (a delta, a spring; not a lake, not the sea); `wet`: 1 on any water.
 */
export function bankPart(o: { net: string; S: number; river: ArrayLike<number>; wet: ArrayLike<number>; open: (i: number) => boolean; across: readonly SeatCell[]; sides: readonly [boolean, boolean, boolean, boolean] }): BankPart {
  const { S, river, across } = o;
  const half = across.length;
  const tiles = new Map<number, SeatCell>();
  if (!half) return { net: o.net, tiles };
  // The distance of every tile from the water of a river, a king's move a step, as far as a bank reaches.
  const dist = new Uint8Array(S * S).fill(255);
  let edge: number[] = [];
  for (let i = 0; i < S * S; i++) if (river[i]) (dist[i] = 0), edge.push(i);
  for (let d = 1; d <= half && edge.length; d++) {
    const next: number[] = [];
    for (const i of edge) {
      const c = i % S, r = (i - c) / S;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nc = c + dx, nr = r + dy;
          if (nc < 0 || nr < 0 || nc >= S || nr >= S) continue;
          const n = nr * S + nc;
          if (dist[n] !== 255) continue;
          dist[n] = d;
          next.push(n);
        }
    }
    edge = next;
  }
  const runs = ([0, 1, 2, 3] as const).map((side) => riverRuns(S, river, side));
  for (let i = 0; i < S * S; i++) {
    if (river[i] || o.wet[i] || dist[i] === 255 || dist[i] === 0 || !o.open(i)) continue;
    const c = i % S, r = (i - c) / S;
    const sides: NetSide[] = [];
    if (c === 0) sides.push(0);
    if (c === S - 1) sides.push(1);
    if (r === 0) sides.push(2);
    if (r === S - 1) sides.push(3);
    if (sides.length > 1) continue;
    let at = dist[i];
    if (sides.length === 1) {
      // On a side: beside a river that crosses it, at the distance along the side, if the place across lays the net too.
      const side = sides[0], k = side < 2 ? r : c;
      at = 0;
      if (o.sides[side])
        for (const [a, b] of runs[side]) {
          const d = k < a ? a - k : k >= b ? k - b + 1 : 0;
          if (d >= 1 && d <= half && (!at || d < at)) at = d;
        }
      if (!at) continue;
    }
    tiles.set(i, across[at - 1]);
  }
  return { net: o.net, tiles };
}

/** A spot of the bank on a place (T707): where it stands (a tile of the bank by the water), the water it faces and on which side of the tile, the name its kind of net gives it. */
export interface BankSpot {
  spot: BankSpotPlace;
  name: string;
  net: string;
  /** The tile of the bank it stands on, and the tile of water it faces. */
  i: number;
  water: number;
  /** The side of its tile the water is on (west, east, north, south). */
  facing: NetSide;
}

/** How wide a river is, at least, for a jetty: a boat of a shallow draught sails it (docs/design/idrografia.md § 6.2). */
export const JETTY_WIDTH = 4;

/** How fast a river runs, at least, for a mill where it does not fall (tiles a second, `riverCurrent`: a river four tiles wide of the plain runs 0.49). */
export const MILL_CURRENT = 0.45;

/** The salt of the draw of the spots of the bank. */
export const BANK_SALT = 7311;

/**
 * The spots of the bank on a place (the header; the study's § 6.1: «the places of the bank, the mill, the washhouse, the jetty, are places
 * of the seat»): of each kind the net names (`rules`), one at most a place, on a tile of the bank right by the water of a river: the
 * **mill** where the river falls (a tile of water beside it at another level: a rapid, a fall) or runs fast (`MILL_CURRENT`), the **jetty** where it is at least
 * `JETTY_WIDTH` tiles wide straight out of the tile, the **washhouse** on still and slow water in a settlement (`settled`). Of the tiles that may
 * have one the seed draws it (`hash32` of the world's tile), never two on a tile. `level`, the level of each tile of water; `current`, its
 * current (two numbers a tile, `PlaceCourse.current`). Data: who puts
 * there what stands on them comes with the spots of the seats (C9).
 */
export function bankSpots(o: { seed: number; cx: number; cy: number; S: number; bank: BankPart; river: ArrayLike<number>; level: ArrayLike<number>; current?: ArrayLike<number>; rules: ReadonlyArray<{ spot: string; name: string }>; settled: boolean }): BankSpot[] {
  const { S, river, level } = o;
  const out: BankSpot[] = [];
  const used = new Set<number>();
  const steps: ReadonlyArray<readonly [number, number, NetSide]> = [[-1, 0, 0], [1, 0, 1], [0, -1, 2], [0, 1, 3]];
  const isRiver = (c: number, r: number) => c >= 0 && r >= 0 && c < S && r < S && !!river[r * S + c];
  for (const spot of BANK_SPOTS) {
    const rule = o.rules.find((x) => x.spot === spot);
    if (!rule || (spot === 'wash' && !o.settled)) continue;
    let best: BankSpot | undefined, bestHash = Infinity;
    for (const i of o.bank.tiles.keys()) {
      if (used.has(i)) continue;
      const c = i % S, r = (i - c) / S;
      for (const [dx, dy, facing] of steps) {
        if (!isRiver(c + dx, r + dy)) continue;
        const w = (r + dy) * S + c + dx, lw = level[w];
        let fits: boolean;
        if (spot === 'jetty') {
          let n = 0;
          while (isRiver(c + dx * (n + 1), r + dy * (n + 1))) n++;
          fits = n >= JETTY_WIDTH;
        } else {
          // Around the water it faces: another level (the river falls there) or none (still water).
          let falls = false;
          for (let ey = -1; ey <= 1; ey++) for (let ex = -1; ex <= 1; ex++) if (isRiver(c + dx + ex, r + dy + ey) && level[(r + dy + ey) * S + c + dx + ex] !== lw) falls = true;
          const fast = !!o.current && Math.hypot(o.current[2 * w] || 0, o.current[2 * w + 1] || 0) >= MILL_CURRENT;
          fits = spot === 'mill' ? falls || fast : !falls && !fast;
        }
        if (!fits) continue;
        const h = hash32(o.seed, o.cx * S + c, o.cy * S + r, BANK_SALT + BANK_SPOTS.indexOf(spot));
        if (h < bestHash) (bestHash = h), (best = { spot, name: rule.name, net: o.bank.net, i, water: w, facing });
        break;
      }
    }
    if (best) (out.push(best), used.add(best.i));
  }
  return out;
}

// --- The hydrography as a net of the field (hydro.ts) -----------------------------------------------------------------------------------

/** The name the waters of the hydrography have as a net of the field: no module, the natural network every other one receives as a constraint. */
export const WATER_NET = 'hydro';

/**
 * The waters of the hydrography on a place, read as a net of the field (the study's § 6.5; docs/design/idrografia.md § 6.1): its water
 * fronts are its fronts, its strands its strands (the middles of their cells, in tiles of the place). Undefined where the place is not on
 * the sheet. What the game draws of a river is still its course (`course.ts`, with its meanders and its lakes): this is the same water
 * through the contract every net of the field keeps, so a place, and a seat of the borders, read a river as they will read a road.
 */
export function waterPart(sheet: HydroSheet, cx: number, cy: number, gates?: readonly number[]): FieldPart | undefined {
  const water = placeWater(sheet, cx, cy, gates);
  const strands = placeStrands(sheet, cx, cy);
  if (!water || !strands) return undefined;
  const cell = sheet.cell;
  return {
    fronts: water.fronts.filter((f) => f.kind !== 'dry').map((f) => ({ net: WATER_NET, side: f.side, at: f.at, width: f.width, level: f.level, along: false })),
    strands: strands.filter((s) => s.kind !== 'dry').map((s) => ({ net: WATER_NET, strip: 'channel' as const, points: s.nodes.map((n) => ({ x: (n.x + 0.5) * cell, y: (n.y + 0.5) * cell, level: n.level, width: n.width })) })),
  };
}

/**
 * Where the waters of a sheet cross a border (`WorldNets`' `crossings`): the water fronts of the side of the place that names it. A seat
 * on that border crosses each on a bridge, a level over its water. Nothing where the place is not on the sheet.
 */
export function waterCrossings(sheet: HydroSheet, b: Border, gates?: (cx: number, cy: number) => readonly number[]): BorderCrossing[] {
  const water = placeWater(sheet, b.x, b.y, gates?.(b.x, b.y));
  const side: NetSide = b.axis === 1 ? 0 : 2;
  return (water?.fronts ?? []).filter((f) => f.side === side && f.kind !== 'dry').map((f) => ({ at: f.at, width: f.width, level: f.level, water: true }));
}
