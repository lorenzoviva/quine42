// The nets under the ground on a place (T735, C13 of the chain of docs/design/catena-delle-scale.md § 8.2; docs/design/reti-su-piu-blocchi.md
// §§ 3.2, 5.5, 7.4, 7.5; ADR-0404): the sewers and the underground railway out of the complexes, along the borders, under the seats.
//
// - A **bore** is a tile of a gallery: the covered dig of the works (`seatworks.ts`) one or two floors under the ground. A place has two
//   layers of them: the **upper** one (the sewers right under the street, the stairs, the links, the spurs) and the **lower** one (the
//   tunnels and the platforms of an underground railway). The ground over a bore is intact and walked as ever; a body in a bore walks it
//   as it walks a tunnel (`workFloor`), and two bores side by side within a step are one room, further apart a wall.
// - The bores of a place are read from the mark of its plan (`PlaceSeat.layers.under | deep`): every tile of a net under the ground whose
//   work is a gallery (`workGallery`: deep enough for a body, as its graph says) and whose strip is walked. They go on beyond the border
//   as the seats do: the same text signs the two halves.
// - A **station** is the seat of a line beside the node of a ward, where its section has platforms. Its **mouth** is a stair from the
//   ground down to a platform: two tiles of it open to the sky (the **pits**, the ground itself laid lower), the rest bores under the
//   sidewalk; where a sewer runs over the line, a **link** joins it to the stair at its level: the stair is its service stair too.
// - A **manhole** is a spot of the ground over a gallery (`spot: 'manhole'`): its cover in the street, its rungs down to the gallery. It
//   is climbed as the manhole of a complex is (`ManholeLine`, climb.ts).
// - The **spur** («l'allaccio») joins the seam of the sewer of a complex to the gallery under the street beside its lot: the tiles
//   between them, at the level of the seam's floor. It is laid when the form of the complex is ready, and is the only thing here that is
//   not read from the plan alone.
//
// Pure: no kernel, no three.js. What goes to the thin clients (`underView`, `readUnder`) is read without trusting it (rule 7).

import { CLIMB, STEP } from './network';
import { hash32, hashStr } from './rng';
import { BORE_CLEAR, NO_WORK, UNDER_KINDS, type UnderAt, type UnderKind } from './seatworks';
import { NO_SEAT, type PlaceSeat, type SeatGround, type SeatLayer } from './netseat';
import { PLATFORM_RISE, STRIPS, STRIP_TRAITS, sideBorder, workDeck, workGallery, type BorderSeat, type NetSide, type NetsView, type SpotRule, type StripKind } from './worldnet';

export { PLATFORM_RISE };

export { UNDER_KINDS, type UnderAt, type UnderKind };

/** Levels of earth over the vault of a bore, at least: with the vault, what a bore keeps under the ground (`BURIED_COVER`). */
export const UNDER_COVER = BORE_CLEAR + 1;
/** The salts of the draws under the ground. */
export const UNDER_SALTS = { manhole: 7351, mouth: 7352 } as const;
/** Every how many tiles a rule of manholes that says none puts one along its gallery. */
export const MANHOLE_EVERY = 9;
/** The most steps a mouth has (tiles of stair), and how many rows beyond the platform's its stair may come down on. */
export const MOUTH_STEPS = 12;
export const MOUTH_ROWS = 3;
/** How far from the seam of a complex its spur looks for the gallery under the street, in tiles. */
export const SPUR_REACH = 4;

/** The nets under the ground on a place: per tile, row by row. */
export interface PlaceUnder {
  size: number;
  /** The floor of the upper bore of a tile and of the lower one, in levels (`NO_WORK`: none). */
  upper: Int16Array;
  lower: Int16Array;
  /** What each is: its index in `UNDER_KINDS` plus one (0 none). */
  upperKind: Uint8Array;
  lowerKind: Uint8Array;
  /** The pits of the mouths: the tiles of the ground a stair comes out on, open to the sky; tile → the level the ground lies at there. */
  pits: Record<string, number>;
  /** The tiles before the mouths and on them: nothing stands there (the spots, the things of a plan). */
  mouths: number[];
  /** The manholes: the tiles whose upper bore has rungs up to a cover in the ground over it. */
  manholes: number[];
  /** How many tiles have a bore. */
  bores: number;
  /**
   * The layers of a delve under the place (T736, delve.ts): the steps of its mouth, then a floor each, deeper than the nets; each tile its
   * floor (`NO_WORK`: none) and what it is. Absent where no delve is under it.
   */
  more?: Array<{ level: Int16Array; kind: Uint8Array }>;
  /** The shafts of a delve (T736): the tile of a foot and its floor, the floor its rungs go up to, the tile one steps off on at the top. */
  climbs?: Array<{ tile: number; foot: number; top: number; out: number }>;
}

/** No net under a place of `S` tiles a side. */
export function emptyUnder(S: number): PlaceUnder {
  return { size: S, upper: new Int16Array(S * S).fill(NO_WORK), lower: new Int16Array(S * S).fill(NO_WORK), upperKind: new Uint8Array(S * S), lowerKind: new Uint8Array(S * S), pits: {}, mouths: [], manholes: [], bores: 0 };
}

/** Whether a tile has a bore (of the nets, or of a delve's floors). */
export const hasBore = (u: PlaceUnder | undefined, i: number): boolean => !!u && (u.upper[i] !== NO_WORK || u.lower[i] !== NO_WORK || !!u.more?.some((l) => l.level[i] !== NO_WORK));

/** The floors of the bores of a tile, of every layer: the nets' and a delve's. */
export function boresAt(u: PlaceUnder | undefined, i: number): Array<{ level: number; kind: UnderKind }> {
  const out: Array<{ level: number; kind: UnderKind }> = [];
  if (!u) return out;
  if (u.upper[i] !== NO_WORK) out.push({ level: u.upper[i], kind: UNDER_KINDS[u.upperKind[i] - 1] ?? 'gallery' });
  if (u.lower[i] !== NO_WORK) out.push({ level: u.lower[i], kind: UNDER_KINDS[u.lowerKind[i] - 1] ?? 'gallery' });
  for (const l of u.more ?? []) if (l.level[i] !== NO_WORK) out.push({ level: l.level[i], kind: UNDER_KINDS[l.kind[i] - 1] ?? 'way' });
  return out;
}

/** The highest bore of a tile whose floor lies under a height (levels), with what it is: the one who stands at that height sees open. */
export function boreUnder(u: PlaceUnder | undefined, i: number, top: number): { level: number; kind: UnderKind } | undefined {
  if (!u) return undefined;
  let best: { level: number; kind: UnderKind } | undefined;
  for (const b of boresAt(u, i)) if (b.level < top && (!best || b.level > best.level)) best = b;
  return best;
}

/** How many tiles of a place have a bore. */
function countBores(u: PlaceUnder): number {
  let n = 0;
  for (let i = 0; i < u.upper.length; i++) if (hasBore(u, i)) n++;
  return n;
}

/** The tile of a place at `t` along a side (west and east from north to south, north and south from west to east) and `k` rows in from it. */
export const tileOn = (S: number, side: NetSide, t: number, k: number): number => (side === 0 ? t * S + k : side === 1 ? t * S + S - 1 - k : side === 2 ? k * S + t : (S - 1 - k) * S + t);

/** The corners at the first and at the last tile of each side (north-west 0, north-east 1, south-west 2, south-east 3), as `placeSeat` has them. */
const ENDS: ReadonlyArray<readonly [number, number]> = [[0, 2], [1, 3], [0, 1], [2, 3]];
/** The two sides of a place that meet at each of its corners. */
const SIDES_AT: ReadonlyArray<readonly [NetSide, NetSide]> = [[2, 0], [2, 1], [3, 0], [3, 1]];

/** The strips of the ground a stair may come out on: where one walks and no wheel goes. */
const OPEN_STRIPS: ReadonlySet<StripKind> = new Set(['sidewalk', 'verge', 'platform', 'path']);

/** What the nets under a place are read from. */
export interface UnderInput {
  /** The nets of the place as its plan signs them, and its seat (`placeSeat` of the same nets). */
  nets: NetsView;
  seat: PlaceSeat;
  /** Its seat on the ground as its grid has it (`seatGround`): the tiles a street holds, their strips, their levels, its bridges. */
  ground?: Pick<SeatGround, 'held' | 'closed' | 'strips' | 'pins' | 'bridges'>;
  seed: number;
  /** The level of the ground of a tile before any seat (the relief's; the surface of a water). */
  relief: (i: number) => number;
  /** What a tile is: land one digs under and comes out on, a water one digs under, or where nothing is dug (the void, the lot of a block). */
  kind: (i: number) => 'land' | 'water' | 'none';
  /** The rules of the spots of a net: its manholes (`spot: 'manhole'`). */
  rules: (net: string) => readonly SpotRule[];
}

/** The strip of every tile across a section, from the first lot to the other. */
function across(seat: Pick<BorderSeat, 'section'>): StripKind[] {
  const out: StripKind[] = [];
  for (const x of seat.section) for (let k = 0; k < x.width; k++) out.push(x.strip);
  return out;
}

/**
 * The nets under the ground on a place (the header): its bores, the mouths of its stations, its manholes. Undefined where nothing of a
 * net is dug under it. A function of the mark of its plan, of its ground and of the seed: the spurs of its complexes come after
 * (`withSpurs`).
 */
export function placeUnder(o: UnderInput): PlaceUnder | undefined {
  const { seat } = o;
  const S = seat.size;
  const layers: Array<['upper' | 'lower', SeatLayer | undefined]> = [['upper', seat.layers.under], ['lower', seat.layers.deep]];
  if (!layers.some(([, l]) => l)) return undefined;
  const out = emptyUnder(S);
  const kindCode = (k: UnderKind) => UNDER_KINDS.indexOf(k) + 1;
  const put = (slot: 'upper' | 'lower', i: number, level: number, kind: UnderKind) => {
    out[slot][i] = level;
    out[slot === 'upper' ? 'upperKind' : 'lowerKind'][i] = kindCode(kind);
  };
  const clear = (slot: 'upper' | 'lower', i: number) => {
    out[slot][i] = NO_WORK;
    out[slot === 'upper' ? 'upperKind' : 'lowerKind'][i] = 0;
  };

  // 1. The bores of the seats: every tile of a gallery whose strip is walked. The corner a curve cuts is earth (its fill is the ground's).
  for (const [slot, layer] of layers) {
    if (!layer) continue;
    for (let i = 0; i < S * S; i++) {
      if (!layer.net[i] || layer.level[i] === NO_SEAT || !workGallery(layer.work[i])) continue;
      const strip = STRIPS[layer.strip[i] - 1];
      if (!strip || !STRIP_TRAITS[strip].walk || (layer.node[i] === 2 && strip === 'verge') || o.kind(i) === 'none') continue;
      put(slot, i, layer.level[i] + (strip === 'platform' ? PLATFORM_RISE : 0), strip === 'track' ? 'track' : strip === 'platform' ? 'platform' : 'gallery');
    }
  }

  // A seat of the ground that digs across a gallery (a deep cutting, the bore of a tunnel) keeps its place: the gallery gives way there. A
  // line whose route is searched measures its depth without asking the kinds of the ground searched like it (`TypeState.alone`), so the
  // two may meet; under a street its sewer and its railway never do (they measure from the street). Over a deck the ground is the relief.
  const above = seat.layers.ground;
  if (above)
    for (let i = 0; i < S * S; i++) {
      if (!above.net[i] || above.level[i] === NO_SEAT || workDeck(above.work[i])) continue;
      for (const slot of ['upper', 'lower'] as const) if (out[slot][i] !== NO_WORK && above.level[i] - out[slot][i] < UNDER_COVER) clear(slot, i);
    }

  // Two bores of one tile are two rooms: where the upper one would stand in the vault of the lower one, the lower one alone.
  for (let i = 0; i < S * S; i++) if (out.upper[i] !== NO_WORK && out.lower[i] !== NO_WORK && out.upper[i] - out.lower[i] < UNDER_COVER) clear('upper', i);

  const bridges = new Set(o.ground?.bridges ?? []);
  const heldStrip = (i: number): StripKind | undefined => (o.ground?.held.has(i) && o.ground.strips[i] ? STRIPS[o.ground.strips[i] - 1] : undefined);
  /** The level the ground of a tile will lie at: its seat's, else the relief's, never under the cover of its bores. */
  const top = (i: number): number => {
    const pin = o.ground?.pins[i];
    if (pin !== undefined) return pin;
    const f = Math.max(out.upper[i], out.lower[i]);
    return f === NO_WORK ? o.relief(i) : Math.max(o.relief(i), f + UNDER_COVER);
  };
  /** A tile of the ground a stair may come out on: land, no bridge, and of a seat only where one walks and no wheel goes. */
  const mouthable = (i: number): boolean => {
    if (o.kind(i) !== 'land' || bridges.has(i)) return false;
    if (!o.ground?.held.has(i)) return true;
    const strip = heldStrip(i);
    return !!strip && !o.ground.closed.has(i) && OPEN_STRIPS.has(strip);
  };
  const marks = [seat.layers.ground, seat.layers.under, seat.layers.deep, seat.layers.above].filter((l): l is SeatLayer => !!l);

  // 2. The mouths of the stations: at the node of a ward, in two of the four places around it (one diagonal, from the seed).
  const mouth = (side: NetSide, q: number): boolean => {
    const station = o.nets
      .seatsOn(sideBorder(seat.cx, seat.cy, side))
      .filter((s) => (s.level === 'deep' || s.level === 'under') && s.station && s.section.some((x) => x.strip === 'platform'))
      .sort((a, b) => (a.level === b.level ? 0 : a.level === 'deep' ? -1 : 1))[0];
    if (!station) return false;
    const slot = station.level === 'under' ? 'upper' : 'lower';
    const strips = across(station);
    const half = station.half, beyond = side === 0 || side === 2;
    let kp = -1;
    for (let k = 0; k < half; k++) if (strips[beyond ? half + k : half - 1 - k] === 'platform') kp = k;
    if (kp < 0) return false;
    const first = ENDS[side][0] === q;
    const at = (u: number, k: number) => tileOn(S, side, first ? u : S - 1 - u, k);
    for (let ks = kp; ks <= Math.min(kp + MOUTH_ROWS, (S >> 1) - 1); ks++) {
      // Past the square of the node and the arcs of its curves, on every level.
      let u0 = 0;
      for (let u = 0; u < S >> 1; u++) for (let k = 0; k <= ks + 1; k++) if (marks.some((l) => l.node[at(u, k)] !== 0)) u0 = u + 1;
      const a = at(u0, ks);
      if (!mouthable(a) || out.upper[a] !== NO_WORK) continue;
      let f = top(a);
      const steps: Array<{ i: number; u: number; floor: number; pit: boolean }> = [];
      let land: { pass: number[]; level: number } | undefined;
      for (let j = 1; j <= MOUTH_STEPS && !land; j++) {
        const u = u0 + j;
        if (u >= S - 3) break;
        const i = at(u, ks);
        f -= STEP;
        const t = top(i);
        if (o.kind(i) !== 'land' || out.upper[i] !== NO_WORK || t < f) break;
        const pit = t - (f + BORE_CLEAR) < 1;
        if (pit && !mouthable(i)) break;
        steps.push({ i, u, floor: f, pit });
        // The landing: the next column, at the floor of the platform.
        const p = out[slot][at(u + 1, kp)];
        if (p === NO_WORK || f - p > STEP || f - p < 0) continue;
        const pass: number[] = [];
        let ok = true;
        for (let k = ks; k > kp && ok; k--) {
          const c = at(u + 1, k);
          if (o.kind(c) === 'none' || out[slot][c] !== NO_WORK || (slot === 'lower' && out.upper[c] !== NO_WORK && out.upper[c] - p < UNDER_COVER)) ok = false;
          pass.push(c);
        }
        if (ok) land = { pass, level: p };
      }
      if (!land || !steps.some((s) => s.pit)) continue;
      out.mouths.push(a);
      for (const s of steps) {
        if (s.pit) {
          out.pits[s.i] = s.floor;
          out.mouths.push(s.i);
        } else put('upper', s.i, s.floor, 'stair');
        // The platform under the lower steps is the stair's.
        if (out.lower[s.i] !== NO_WORK && s.floor - out.lower[s.i] < UNDER_COVER) clear('lower', s.i);
      }
      for (const c of land.pass) put(slot, c, land.level, 'link');
      // The link to the gallery over the line (a sewer): from the step of the stair nearest its level, across the rows between them.
      if (slot === 'lower') {
        let best: { s: (typeof steps)[number]; rows: number; level: number; gap: number } | undefined;
        for (const s of steps) {
          if (s.pit) continue;
          let rows = 0;
          while (rows < ks && out.upper[at(s.u, rows)] !== NO_WORK && out.upperKind[at(s.u, rows)] === kindCode('gallery')) rows++;
          if (!rows) continue;
          const level = out.upper[at(s.u, rows - 1)];
          const gap = Math.abs(s.floor - level);
          if (gap > STEP || (best && best.gap <= gap)) continue;
          let free = true;
          for (let k = rows; k < ks && free; k++) free = o.kind(at(s.u, k)) !== 'none' && out.upper[at(s.u, k)] === NO_WORK;
          if (free) best = { s, rows, level, gap };
        }
        if (best)
          for (let k = best.rows; k < ks; k++) {
            const c = at(best.s.u, k);
            put('upper', c, best.level, 'link');
            if (out.lower[c] !== NO_WORK && best.level - out.lower[c] < UNDER_COVER) clear('lower', c);
          }
      }
      return true;
    }
    return false;
  };
  for (let q = 0; q < 4; q++) {
    const node = seat.nodes[q];
    if (!node?.master) continue;
    const pick = hash32(o.seed | 0, node.x, node.y, UNDER_SALTS.mouth) & 1;
    if ((q === 0 || q === 3 ? 0 : 1) !== pick) continue;
    for (const side of SIDES_AT[q]) if (mouth(side, q)) break;
  }

  // 3. The manholes: over the galleries of the upper layer, at the step of their rule on the coordinate of the world, on the row of the
  // place that names the border (so a border has each of its manholes once).
  const under = seat.layers.under;
  if (under) {
    const taken = new Set(out.mouths);
    for (const side of [0, 2] as const) {
      const along0 = side < 2 ? seat.cy * S : seat.cx * S;
      for (let t = 0; t < S; t++) {
        const i = tileOn(S, side, t, 0);
        if (!under.net[i] || under.node[i] || out.upper[i] === NO_WORK || out.upperKind[i] !== kindCode('gallery') || taken.has(i)) continue;
        const net = seat.nets[under.net[i] - 1];
        const rule = net === undefined ? undefined : o.rules(net).find((r) => r.spot === 'manhole');
        if (!rule) continue;
        const every = rule.every ?? MANHOLE_EVERY;
        const off = hash32(o.seed | 0, hashStr(net!), hashStr(rule.name), UNDER_SALTS.manhole) % every;
        if ((((along0 + t + off) % every) + every) % every !== 0) continue;
        const rise = top(i) - out.upper[i];
        if (o.kind(i) !== 'land' || bridges.has(i) || o.ground?.closed.has(i) || rise < UNDER_COVER || rise > CLIMB) continue;
        out.manholes.push(i);
      }
    }
  }
  out.bores = countBores(out);
  return out.bores || Object.keys(out.pits).length ? out : undefined;
}

/**
 * Where the board of the runs stands on a platform under the ground (T851, ADR-0464): on the row away from the rails (the one beside them is of who waits),
 * as near `along` tiles from the node as it can, `half` tiles from the border its row; never where the stair of a mouth comes down, nor by its landing. The
 * tile and the level of the platform there; undefined where the platform leaves no room. `first`: whether the node is at the first tile of the side.
 */
export function platformBoard(u: PlaceUnder, level: 'under' | 'deep', side: NetSide, half: number, first: boolean, along = 14): { tile: number; level: number } | undefined {
  const S = u.size, [floor, kind] = level === 'under' ? [u.upper, u.upperKind] : [u.lower, u.lowerKind];
  const code = (k: UnderKind) => UNDER_KINDS.indexOf(k) + 1;
  const at = (t: number, k: number) => tileOn(S, side, first ? t : S - 1 - t, k);
  const plain = (t: number): boolean => {
    if (t < 0 || t >= S) return false;
    const i = at(t, half - 1), front = at(t, half - 2), behind = at(t, half);
    return kind[i] === code('platform') && kind[front] === code('platform') && Math.abs(floor[i] - floor[front]) <= STEP && ![u.upperKind[i], u.upperKind[front], u.upperKind[behind]].includes(code('stair')) && kind[behind] !== code('link') && u.upperKind[behind] !== code('link');
  };
  let best: number | undefined;
  for (let t = 1; t < S - 1; t++) if (plain(t) && plain(t - 1) && plain(t + 1) && (best === undefined || Math.abs(t - along) < Math.abs(best - along))) best = t;
  return best === undefined ? undefined : { tile: at(best, half - 1), level: floor[at(best, half - 1)] };
}

/** The tiles of a place its nets under the ground keep from the lots: those over a bore, the pits and the tiles before them. */
export function underKept(u: PlaceUnder | undefined): Set<number> {
  const out = new Set<number>();
  if (!u) return out;
  for (let i = 0; i < u.upper.length; i++) if (u.upper[i] !== NO_WORK || u.lower[i] !== NO_WORK) out.add(i);
  for (const i of u.mouths) out.add(i);
  return out;
}

// --- The spurs of the complexes -------------------------------------------------------------------------------------------------------

/** A spur: the tiles it digs, and the level of their floor. */
export interface Spur {
  tiles: number[];
  level: number;
}

/**
 * The spur of a seam of a complex (the header): from the tiles just out of its lot at the seam (`from`: columns and rows of the place,
 * side by side along the edge of the lot) straight out (`dx`, `dy`) to the gallery under the street, at the level of the seam's floor.
 * The tiles between the lot and the gallery; none where the gallery is beside the lot already. Undefined where no gallery is met within
 * `SPUR_REACH` tiles, where its floor is more than a step off the seam's, or where something else is in the way.
 */
export function spurOf(u: PlaceUnder, from: ReadonlyArray<readonly [number, number]>, dx: number, dy: number, level: number): Spur | undefined {
  const S = u.size;
  if (!Number.isFinite(level) || Math.abs(dx) + Math.abs(dy) !== 1 || !from.length) return undefined;
  const tiles: number[] = [];
  const joins = new Set([UNDER_KINDS.indexOf('gallery') + 1, UNDER_KINDS.indexOf('link') + 1, UNDER_KINDS.indexOf('spur') + 1]);
  for (const [c0, r0] of from) {
    let met = false;
    for (let n = 0; n < SPUR_REACH && !met; n++) {
      const c = c0 + dx * n, r = r0 + dy * n;
      if (!Number.isInteger(c) || !Number.isInteger(r) || c < 0 || r < 0 || c >= S || r >= S) return undefined;
      const i = r * S + c;
      if (u.upper[i] !== NO_WORK) {
        if (!joins.has(u.upperKind[i]) || Math.abs(u.upper[i] - level) > STEP) return undefined;
        met = true;
      } else {
        // Never through the vault of what lies under it.
        if (u.lower[i] !== NO_WORK && level - u.lower[i] < UNDER_COVER) return undefined;
        tiles.push(i);
      }
    }
    if (!met) return undefined;
  }
  return { tiles, level: Math.round(level) };
}

/** A delve on a place as its mark lays it (`delveOn`, delve.ts): the layers of its floors, its pits, the tiles kept, its shafts. */
export interface UnderDelve {
  layers: Array<{ level: Int16Array; kind: Uint8Array }>;
  pits: Record<string, number>;
  mouths: number[];
  climbs: Array<{ tile: number; foot: number; top: number; out: number }>;
}

/**
 * The nets under a place with the layers of a delve (T736, ADR-0406): its floors as more layers of bores (`more`), its pits, its mouth kept
 * from the lots, its shafts. A tile of a delve within the cover of a bore of the nets, or on one of their pits, gives way: the nets keep their
 * place (a delve is bound away from them; `dropped` says how many tiles did, for who reports it). A copy: what the plan's nets gave stays.
 */
export function withDelve(u: PlaceUnder | undefined, d: UnderDelve, S: number): { under: PlaceUnder; dropped: number } {
  const out: PlaceUnder = u ? { ...u, pits: { ...u.pits }, mouths: [...u.mouths] } : emptyUnder(S);
  let dropped = 0;
  const more = d.layers.map((l) => ({ level: Int16Array.from(l.level), kind: Uint8Array.from(l.kind) }));
  for (const l of more)
    for (let i = 0; i < S * S; i++) {
      if (l.level[i] === NO_WORK) continue;
      const lv = l.level[i];
      if (out.pits[i] === undefined && [out.upper[i], out.lower[i]].every((f) => f === NO_WORK || Math.abs(f - lv) >= UNDER_COVER)) continue;
      l.level[i] = NO_WORK;
      l.kind[i] = 0;
      dropped++;
    }
  out.more = more;
  for (const [k, lv] of Object.entries(d.pits)) {
    const i = Number(k);
    if (out.pits[i] === undefined && out.upper[i] === NO_WORK && out.lower[i] === NO_WORK) out.pits[i] = lv;
  }
  for (const i of d.mouths) if (!out.mouths.includes(i)) out.mouths.push(i);
  const climbs = d.climbs.filter((c) => more.some((l) => l.level[c.tile] === c.foot));
  if (climbs.length) out.climbs = climbs;
  out.bores = countBores(out);
  return { under: out, dropped };
}

/** The nets under a place with the spurs of its complexes: a copy, the plan's own left as it was read. */
export function withSpurs(u: PlaceUnder, spurs: readonly Spur[]): PlaceUnder {
  if (!spurs.some((s) => s.tiles.length)) return u;
  const out: PlaceUnder = { ...u, upper: Int16Array.from(u.upper), upperKind: Uint8Array.from(u.upperKind) };
  const code = UNDER_KINDS.indexOf('spur') + 1;
  for (const s of spurs)
    for (const i of s.tiles) {
      if (i < 0 || i >= out.upper.length || out.upper[i] !== NO_WORK) continue;
      out.upper[i] = s.level;
      out.upperKind[i] = code;
    }
  out.bores = countBores(out);
  return out;
}

// --- The wire -------------------------------------------------------------------------------------------------------------------------

/** The nets under a place as they go to a thin client (`ChunkView.under`): only the tiles that have something. */
export interface UnderView {
  /** tile → [the floor of its upper bore, what it is] (an index of `UNDER_KINDS`). */
  a?: Record<string, [number, number]>;
  /** tile → the same of its lower bore. */
  b?: Record<string, [number, number]>;
  /** tile → the level of a pit. */
  p?: Record<string, number>;
  /** The tiles of the mouths and before them, and the manholes. */
  o?: number[];
  m?: number[];
  /** The layers of a delve (T736): of each, tile → [its floor, what it is]. */
  d?: Array<Record<string, [number, number]>>;
  /** The shafts of a delve (T736): [the tile of the foot, its floor, the floor at the top, the tile one steps off on there]. */
  c?: Array<[number, number, number, number]>;
}

/** The nets under a place for the wire: undefined where it has none. */
export function underView(u: PlaceUnder | undefined): UnderView | undefined {
  if (!u || (!u.bores && !Object.keys(u.pits).length)) return undefined;
  const a: Record<string, [number, number]> = {}, b: Record<string, [number, number]> = {};
  for (let i = 0; i < u.upper.length; i++) {
    if (u.upper[i] !== NO_WORK) a[i] = [u.upper[i], Math.max(0, u.upperKind[i] - 1)];
    if (u.lower[i] !== NO_WORK) b[i] = [u.lower[i], Math.max(0, u.lowerKind[i] - 1)];
  }
  const d = u.more?.map((l) => {
    const m: Record<string, [number, number]> = {};
    for (let i = 0; i < l.level.length; i++) if (l.level[i] !== NO_WORK) m[i] = [l.level[i], Math.max(0, l.kind[i] - 1)];
    return m;
  });
  const c = u.climbs?.map((x): [number, number, number, number] => [x.tile, x.foot, x.top, x.out]);
  return {
    ...(Object.keys(a).length ? { a } : {}),
    ...(Object.keys(b).length ? { b } : {}),
    ...(Object.keys(u.pits).length ? { p: { ...u.pits } } : {}),
    ...(u.mouths.length ? { o: [...u.mouths] } : {}),
    ...(u.manholes.length ? { m: [...u.manholes] } : {}),
    ...(d?.length ? { d } : {}),
    ...(c?.length ? { c } : {}),
  };
}

/** The levels a bore may be at on the wire: what the signature of a seat reads and no more (as `readWorks`). */
const LEVEL_RANGE = 4096;

/**
 * The nets under a place as a thin client receives them, read without trusting them (rule 7): tiles within the place, whole levels within
 * range, kinds of the axis, an upper bore over the lower one of its tile by its cover at least, a manhole only over an upper bore;
 * undefined where nothing reads.
 */
export function readUnder(raw: unknown, S: number): PlaceUnder | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Number.isInteger(S) || S <= 0 || S > 256) return undefined;
  const v = raw as Record<string, unknown>;
  const u = emptyUnder(S);
  const tileOf = (k: string): number | undefined => {
    const i = Number(k);
    return Number.isInteger(i) && i >= 0 && i < S * S && String(i) === k ? i : undefined;
  };
  const whole = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && Math.abs(x) <= LEVEL_RANGE;
  const bores = (src: unknown, floors: Int16Array, kinds: Uint8Array) => {
    if (!src || typeof src !== 'object' || Array.isArray(src)) return;
    for (const [k, e] of Object.entries(src as Record<string, unknown>)) {
      const i = tileOf(k);
      if (i === undefined || !Array.isArray(e) || e.length !== 2 || !whole(e[0]) || !Number.isInteger(e[1]) || (e[1] as number) < 0 || (e[1] as number) >= UNDER_KINDS.length) continue;
      floors[i] = e[0];
      kinds[i] = (e[1] as number) + 1;
    }
  };
  bores(v.a, u.upper, u.upperKind);
  bores(v.b, u.lower, u.lowerKind);
  // Two bores of one tile are two rooms: the upper one over the vault of the lower one, else the lower one alone.
  for (let i = 0; i < S * S; i++)
    if (u.upper[i] !== NO_WORK && u.lower[i] !== NO_WORK && u.upper[i] - u.lower[i] < UNDER_COVER) {
      u.upper[i] = NO_WORK;
      u.upperKind[i] = 0;
    }
  if (v.p && typeof v.p === 'object' && !Array.isArray(v.p))
    for (const [k, lv] of Object.entries(v.p as Record<string, unknown>)) {
      const i = tileOf(k);
      if (i !== undefined && whole(lv)) u.pits[i] = lv;
    }
  const tiles = (src: unknown, keep: (i: number) => boolean): number[] => {
    const out: number[] = [];
    if (Array.isArray(src)) for (const i of src) if (Number.isInteger(i) && i >= 0 && i < S * S && keep(i) && !out.includes(i) && out.length < S * S) out.push(i);
    return out;
  };
  u.mouths = tiles(v.o, () => true);
  u.manholes = tiles(v.m, (i) => u.upper[i] !== NO_WORK);
  // The layers of a delve (T736): at most as many as its floors and its mouth, each read as a layer of bores.
  if (Array.isArray(v.d) && v.d.length <= DELVE_LAYERS_MOST) {
    u.more = v.d.map((src) => {
      const l = { level: new Int16Array(S * S).fill(NO_WORK), kind: new Uint8Array(S * S) };
      bores(src, l.level, l.kind);
      return l;
    });
    if (Array.isArray(v.c))
      u.climbs = v.c
        .filter((e): e is [number, number, number, number] => Array.isArray(e) && e.length === 4 && e.every((n) => typeof n === 'number' && Number.isInteger(n)) && tileOf(String(e[0])) !== undefined && tileOf(String(e[3])) !== undefined && whole(e[1]) && whole(e[2]) && e[2] > e[1])
        .filter((e) => u.more!.some((l) => l.level[e[0]] === e[1]))
        .slice(0, 32)
        .map(([tile, foot, top, out]) => ({ tile, foot, top, out }));
  }
  u.bores = countBores(u);
  return u.bores || Object.keys(u.pits).length ? u : undefined;
}

/** The most layers of a delve a place may have on the wire: its mouth's and five floors. */
const DELVE_LAYERS_MOST = 6;
