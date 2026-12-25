// The fords and the footbridges of a place (T703, ADR-0379; docs/design/idrografia.md § 5, D4 A of T698): where the people cross the
// waters of the hydrography on foot, since they do not swim.
// - A **ford** where a way of the place meets a brook (a river, a branch of a delta, at most `FORD_WIDTH` tiles wide): the tiles of the
//   brook it crosses become water one walks slowly (`fordTerrain`: shallow water on a bed of pebbles, at the water's level), for everyone.
// - A **footbridge** (`footbridgeTerrain`: planks on poles, from one bank to the other) where a place people live in is divided by a water:
//   the place's own test (`placeCrossings`) finds every part of its land with something the world gives as reachable (a gate, a door, the
//   edge of a lot, a way) that only swimming joins to the rest, and joins it by the shortest straight crossing whose ends a body walks
//   onto; where that water is a brook the crossing is a ford.
// Never on the border of the place (the next place meets it as it is), never over a fall nor beside one (a crossing is walked: its tiles
// and its ends lie within a step of each other), and nothing else beside a fall: no path, no ladder (D3 A of the author, without the path:
// what lies beyond a fall is reached climbing, ADR-0252, or with the means the Council gives).
//
// Pure and deterministic: the ground of the place decides it all. The kernel lays them in the layout of every plan with the mark of the
// hydrography (`ChunkPlan.hydro`), the same every time the place is laid; their terrains are the kernel's, in the palette of every world
// whose nature says the hydrography (`crossingCodes`), as the void is in a world of the void.

import { JUMP, STEP } from './network';
import { riverDepth } from './course';
import type { Lot } from './layout';
import type { TerrainDef } from './types';

/** A brook, what a ford crosses: a river at most this wide (tiles). */
export const FORD_WIDTH = 2;
/** How deep the bed of a brook lies at most (levels): the bed of a river `FORD_WIDTH` tiles wide. */
export const FORD_DEPTH = riverDepth(FORD_WIDTH);
/** The tiles of water a ford crosses, at most (a brook crossed straight; a little more where it bends). */
export const FORD_SPAN = 3;
/** Two fords of the same way along a brook lie at least this far apart (tiles, any direction). */
export const FORD_APART = 6;
/** The tiles of water a footbridge spans, at most: wider than the widest river (`HYDRO_LIMITS.maxWidth`), as a river bends. */
export const FOOTBRIDGE_SPAN = 12;
/** The pace on a ford: water to the knees (a multiplier of the body's, within the walk's range). */
export const FORD_PACE = 0.5;

/** Codes the kernel's terrains of the crossings take, the first two of them a palette leaves free (never a letter nor a digit: the Council's). */
export const CROSSING_CODES = '=:;%&+^|$';

const FORD_WORDS: Readonly<Record<string, { name: string; description: string }>> = {
  it: { name: 'guado', description: 'acqua bassa su un letto di ciottoli: si passa a piedi, piano' },
  en: { name: 'ford', description: 'shallow water over a bed of pebbles: one wades across, slowly' },
  fr: { name: 'gué', description: 'eau basse sur un lit de galets : on la traverse à pied, lentement' },
  es: { name: 'vado', description: 'agua baja sobre un lecho de guijarros: se cruza a pie, despacio' },
};

const FOOTBRIDGE_WORDS: Readonly<Record<string, { name: string; description: string }>> = {
  it: { name: 'passerella', description: 'assi di legno su pali, da una riva all’altra' },
  en: { name: 'footbridge', description: 'wooden planks on poles, from one bank to the other' },
  fr: { name: 'passerelle', description: 'des planches sur des pieux, d’une rive à l’autre' },
  es: { name: 'pasarela', description: 'tablas de madera sobre postes, de una orilla a la otra' },
};

/** The ford as a terrain (T703): water one walks (`cross: walk`), slowly, at the level of the water it crosses; drawn as water. */
export function fordTerrain(language = 'it'): TerrainDef {
  const w = FORD_WORDS[language] ?? FORD_WORDS.it;
  return { id: 'ford', name: w.name, description: w.description, color: '#6fa3c4', solid: false, cross: 'walk', layer: 'liquid', speed: FORD_PACE };
}

/** The footbridge as a terrain (T703): planks one walks, at the level of the water under it; never a lot, never indoor. */
export function footbridgeTerrain(language = 'it'): TerrainDef {
  const w = FOOTBRIDGE_WORDS[language] ?? FOOTBRIDGE_WORDS.it;
  return { id: 'footbridge', name: w.name, description: w.description, color: '#a27d4f', solid: false, cross: 'walk', layer: 'floor' };
}

/** Whether a terrain is the kernel's ford or footbridge (T703): its physics are the kernel's, as the void's. */
export const isCrossingTerrain = (t: Pick<TerrainDef, 'id' | 'layer' | 'solid'> | undefined): boolean =>
  !!t && t.solid === false && ((t.id === 'ford' && t.layer === 'liquid') || (t.id === 'footbridge' && t.layer === 'floor'));

/** The codes of the ford and of the footbridge in a palette (T703): the first two of `CROSSING_CODES` its own terrains leave free. */
export function crossingCodes(own: Readonly<Record<string, unknown>>): { ford: string; footbridge: string } | undefined {
  const free = [...CROSSING_CODES].filter((c) => !(c in own));
  return free.length >= 2 ? { ford: free[0], footbridge: free[1] } : undefined;
}

/** The ground of a place as its crossings read it: its levels, and what each tile is to a body and to the hydrography. */
export interface CrossingGround {
  size: number;
  /** The level of each tile, as the place's network reads it (the water at its level). */
  levels: ArrayLike<number>;
  /** Land a body walks on (not water). */
  walked(i: number): boolean;
  /** Water of the hydrography one swims (a river, a lake, a branch of a delta, a spring): what a crossing may lie on. */
  water(i: number): boolean;
  /** Of that water, a brook (`FORD_WIDTH`): what a ford crosses. */
  brook(i: number): boolean;
  /** A tile of a way of the place (its paths, its piers). */
  way(i: number): boolean;
}

/** What the people of a place need to reach on foot. */
export interface CrossingNeeds {
  /** Where the place's network starts (its first gate). */
  start: number;
  /** What the world gives as reachable: the other gates, the doors, the edge of a lot, the ways. */
  targets: readonly number[];
  /** Whether people live in the place (a house, a person of its plan): only then are its parts joined (the footbridges). */
  inhabited: boolean;
}

/** The crossings of a place: the tiles of its fords and of its footbridges. */
export interface Crossings {
  fords: number[];
  footbridges: number[];
}

const DIRS: ReadonlyArray<readonly [number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * The fords and footbridges of a place (T703): the fords where its ways meet a brook head on (or reach land the feet do not reach
 * otherwise), one every `FORD_APART` tiles at most along a way; then, where people live, its test: every part of its land with
 * something to reach that only swimming joins to the part of its start is joined by the shortest straight crossings (Prim over the
 * parts: an islet may be a stepping stone), a ford where the crossing is all brook and short, else a footbridge. None where the levels
 * do not let a body walk across (a fall, a gorge, a bank more than a step over the water), none on the border.
 */
export function placeCrossings(g: CrossingGround, needs: CrossingNeeds): Crossings {
  const S = g.size, N = S * S;
  const lv = new Int16Array(N);
  for (let i = 0; i < N; i++) lv[i] = Math.round(Number(g.levels[i]) || 0);
  const inner = (c: number, r: number): boolean => c > 0 && r > 0 && c < S - 1 && r < S - 1;
  /** 1 a ford, 2 a footbridge. */
  const laid = new Uint8Array(N);
  const foot = (i: number): boolean => laid[i] > 0 || g.walked(i);
  // The water at a fall (a water beside it more than the jump away): no crossing lies on it.
  const atFall = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (!g.water(i)) continue;
    const c = i % S, r = (i - c) / S;
    for (const [dc, dr] of DIRS) {
      const nc = c + dc, nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= S || nr >= S) continue;
      const n = nr * S + nc;
      if (g.water(n) && Math.abs(lv[i] - lv[n]) > JUMP) (atFall[i] = 1), (atFall[n] = 1);
    }
  }

  /** The parts of the land on foot (walked tiles and crossings joined within a step): an id for each tile, -1 off them. */
  const partsOf = (): Int32Array => {
    const part = new Int32Array(N).fill(-1);
    let id = 0;
    const q: number[] = [];
    for (let s = 0; s < N; s++) {
      if (part[s] >= 0 || !foot(s)) continue;
      part[s] = id;
      q.length = 0;
      q.push(s);
      for (let h = 0; h < q.length; h++) {
        const i = q[h], c = i % S, r = (i - c) / S;
        for (const [dc, dr] of DIRS) {
          const nc = c + dc, nr = r + dr;
          if (nc < 0 || nr < 0 || nc >= S || nr >= S) continue;
          const n = nr * S + nc;
          if (part[n] >= 0 || !foot(n) || Math.abs(lv[i] - lv[n]) > STEP) continue;
          part[n] = id;
          q.push(n);
        }
      }
      id++;
    }
    return part;
  };

  /**
   * A straight crossing from a tile of land `a` in a direction: the tiles of water it lies on (inside the place, none at a fall, each
   * within a step of the one before, as many as `max` and all `ok`), and the tile of land at its other end, within a step of the last.
   */
  const straight = (a: number, dc: number, dr: number, max: number, ok: (i: number) => boolean): { run: number[]; to: number } | undefined => {
    const run: number[] = [];
    let c = (a % S) + dc, r = Math.floor(a / S) + dr, prev = lv[a];
    while (c >= 0 && r >= 0 && c < S && r < S) {
      const i = r * S + c;
      if (foot(i)) return run.length && Math.abs(lv[i] - prev) <= STEP ? { run, to: i } : undefined;
      if (run.length >= max || !g.water(i) || !ok(i) || atFall[i] || !inner(c, r) || Math.abs(lv[i] - prev) > STEP) return undefined;
      run.push(i);
      prev = lv[i];
      c += dc;
      r += dr;
    }
    return undefined;
  };

  // --- The fords of the ways.
  const isWay = (c: number, r: number): boolean => c >= 0 && r >= 0 && c < S && r < S && g.way(r * S + c) && g.walked(r * S + c);
  /** Whether the way comes at the water head on at `a` from the side opposite to (dc, dr): a tile of it behind, or behind on a slant. */
  const headOn = (a: number, dc: number, dr: number): boolean => {
    const c = a % S, r = Math.floor(a / S);
    return isWay(c - dc, r - dr) || isWay(c - dc - dr, r - dr - dc) || isWay(c - dc + dr, r - dr + dc);
  };
  let parts = partsOf();
  const root = new Map<number, number>();
  const find = (p: number): number => {
    let x = p;
    while (root.has(x) && root.get(x) !== x) x = root.get(x)!;
    return x;
  };
  const union = (a: number, b: number): void => {
    const x = find(a), y = find(b);
    if (x !== y) root.set(Math.max(x, y), Math.min(x, y));
  };
  interface Candidate {
    from: number;
    to: number;
    run: number[];
    rank: number;
  }
  const fordCands: Candidate[] = [];
  for (let i = 0; i < N; i++) {
    if (!g.way(i) || !g.walked(i)) continue;
    for (const [dc, dr] of DIRS) {
      const s = straight(i, dc, dr, FORD_SPAN, g.brook);
      if (!s) continue;
      const head = headOn(i, dc, dr), far = g.way(s.to) && headOn(s.to, -dc, -dr);
      // A way that crosses (head on from both banks) first, then one that comes head on, then one along the brook.
      fordCands.push({ from: i, to: s.to, run: s.run, rank: (head && far ? 0 : head ? 1 : 2) * 64 + s.run.length });
    }
  }
  fordCands.sort((a, b) => a.rank - b.rank || a.from - b.from || a.to - b.to);
  const fords: number[] = [];
  const nearFord = (run: readonly number[]): boolean =>
    run.some((t) => fords.some((f) => Math.max(Math.abs((t % S) - (f % S)), Math.abs(Math.floor(t / S) - Math.floor(f / S))) < FORD_APART));
  for (const cand of fordCands) {
    if (cand.run.some((t) => laid[t]) || nearFord(cand.run)) continue;
    const a = find(parts[cand.from]), b = find(parts[cand.to]);
    // Along the brook, a ford only where it reaches land the feet do not reach otherwise.
    if (cand.rank >= 2 * 64 && a === b) continue;
    for (const t of cand.run) (laid[t] = 1), fords.push(t);
    union(a, b);
  }

  // --- The test of a place people live in: every part with something to reach joined to the part of its start.
  if (needs.inhabited) {
    parts = partsOf();
    const wanted = new Set<number>();
    for (const t of [needs.start, ...needs.targets]) if (t >= 0 && t < N && parts[t] >= 0) wanted.add(parts[t]);
    const home = needs.start >= 0 && needs.start < N && parts[needs.start] >= 0 ? parts[needs.start] : [...needs.targets].map((t) => (t >= 0 && t < N ? parts[t] : -1)).find((p) => p >= 0);
    if (home !== undefined && wanted.size > 1) {
      // The crossings between two parts: straight runs of water from a tile of one to a tile of another.
      const edges: Array<Candidate & { a: number; b: number; ford: boolean }> = [];
      for (let i = 0; i < N; i++) {
        if (parts[i] < 0) continue;
        for (const [dc, dr] of DIRS) {
          const s = straight(i, dc, dr, FOOTBRIDGE_SPAN, () => true);
          if (!s || parts[s.to] === parts[i] || s.to < i) continue;
          const ford = s.run.length <= FORD_SPAN && s.run.every((t) => g.brook(t));
          const ends = (g.way(i) ? 0 : 1) + (g.way(s.to) ? 0 : 1);
          edges.push({ from: i, to: s.to, run: s.run, a: parts[i], b: parts[s.to], ford, rank: s.run.length * 8 + (ford ? 0 : 4) + ends });
        }
      }
      edges.sort((x, y) => x.rank - y.rank || x.from - y.from || x.to - y.to);
      // Prim from the part of the start, until every part with something to reach is joined (or nothing more joins).
      const joined = new Set<number>([home]);
      const tree: typeof edges = [];
      const left = () => [...wanted].some((p) => !joined.has(p));
      while (left()) {
        const e = edges.find((x) => joined.has(x.a) !== joined.has(x.b) && !x.run.some((t) => laid[t]));
        if (!e) break;
        joined.add(e.a).add(e.b);
        tree.push(e);
      }
      // What leads to no part with something to reach goes (an islet the tree went to for nothing).
      for (let pruned = true; pruned; ) {
        pruned = false;
        for (let k = tree.length - 1; k >= 0; k--) {
          const e = tree[k];
          for (const p of [e.a, e.b]) {
            if (p === home || wanted.has(p)) continue;
            if (tree.filter((x) => x.a === p || x.b === p).length === 1) {
              tree.splice(k, 1);
              pruned = true;
              break;
            }
          }
        }
      }
      // Two crossings may meet in a lake: where one of them is a footbridge, the tile is.
      for (const e of tree) for (const t of e.run) laid[t] = e.ford && laid[t] !== 2 ? 1 : 2;
    }
  }
  const fordTiles: number[] = [];
  const footbridges: number[] = [];
  for (let i = 0; i < N; i++) if (laid[i] === 2) footbridges.push(i);
  else if (laid[i] === 1) fordTiles.push(i);
  return { fords: fordTiles, footbridges };
}

/**
 * Footbridges laid in front of doors in an already-seen place (T810): when a lot's primary door faces swimmable water that separates it
 * from the place's outdoor foot network, lays the shortest straight footbridge from the door out across the water (strictly interior, not
 * over a fall, every step within `STEP`, at most `FOOTBRIDGE_SPAN` tiles) to land on the foot network. Where no such crossing suffices
 * (a sheer bank, open sea to the border, a walled-in yard), lays nothing — the house stays untouched. Pure and deterministic.
 */
export function doorFootbridges(g: {
  size: number;
  levels: ArrayLike<number>;
  lots: readonly Lot[];
  gates: readonly number[];
  walked(i: number): boolean;
  water(i: number): boolean;
  reserved?: ReadonlySet<number>;
}): number[] {
  const S = g.size, N = S * S;
  if (!g.lots.length) return [];
  const lv = new Int16Array(N);
  for (let i = 0; i < N; i++) lv[i] = Math.round(Number(g.levels[i]) || 0);
  const lotSet = new Set<number>();
  for (const b of g.lots) for (const i of [...b.floor, ...b.walls, ...b.doors]) lotSet.add(i);
  const atFall = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (!g.water(i)) continue;
    const c = i % S, r = (i - c) / S;
    for (const [dc, dr] of DIRS) {
      const nc = c + dc, nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= S || nr >= S) continue;
      const n = nr * S + nc;
      if (g.water(n) && Math.abs(lv[i] - lv[n]) > JUMP) (atFall[i] = 1), (atFall[n] = 1);
    }
  }
  const outdoor = (i: number) => !lotSet.has(i) && !g.reserved?.has(i) && g.walked(i);
  // Outdoor walkable components (within STEP): the place's foot network is the union of components containing a walkable gate
  // (or, on an island whose gates are all water, the largest outdoor walkable component).
  const comp = new Int32Array(N).fill(-1);
  const sizes: number[] = [];
  const q: number[] = [];
  for (let s = 0; s < N; s++) {
    if (comp[s] >= 0 || !outdoor(s)) continue;
    const id = sizes.length;
    comp[s] = id;
    q.length = 0;
    q.push(s);
    for (let h = 0; h < q.length; h++) {
      const i = q[h], c = i % S, r = (i - c) / S;
      for (const [dc, dr] of DIRS) {
        const nc = c + dc, nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= S || nr >= S) continue;
        const n = nr * S + nc;
        if (comp[n] >= 0 || !outdoor(n) || Math.abs(lv[i] - lv[n]) > STEP) continue;
        comp[n] = id;
        q.push(n);
      }
    }
    sizes.push(q.length);
  }
  const mainComps = new Set<number>();
  for (const gate of g.gates) if (gate >= 0 && gate < N && comp[gate] >= 0) mainComps.add(comp[gate]);
  if (!mainComps.size && sizes.length) {
    let best = 0;
    for (let id = 1; id < sizes.length; id++) if (sizes[id] > sizes[best]) best = id;
    if (sizes[best] >= 4) mainComps.add(best);
  }
  if (!mainComps.size) return [];
  const footReach = (i: number) => comp[i] >= 0 && mainComps.has(comp[i]);
  const inner = (c: number, r: number) => c > 0 && r > 0 && c < S - 1 && r < S - 1;
  const laid = new Set<number>();
  for (const b of g.lots) {
    const d = b.doors[0];
    if (d === undefined) continue;
    const c0 = d % S, r0 = Math.floor(d / S);
    const [dc, dr] = r0 === b.y1 ? [0, 1] : r0 === b.y0 ? [0, -1] : c0 === b.x0 ? [-1, 0] : [1, 0];
    const fc = c0 + dc, fr = r0 + dr;
    if (fc < 0 || fr < 0 || fc >= S || fr >= S) continue;
    const front = fr * S + fc;
    if (footReach(front) || !g.water(front)) continue;
    const tryBridge = (startTile: number): number[] | undefined => {
      const sc = startTile % S, sr = Math.floor(startTile / S);
      const run: number[] = [];
      let c = sc + dc, r = sr + dr, prev = lv[startTile];
      while (c >= 0 && r >= 0 && c < S && r < S) {
        const i = r * S + c;
        if (footReach(i) || laid.has(i)) return run.length > 0 && Math.abs(lv[i] - prev) <= STEP ? run : undefined;
        if (run.length >= FOOTBRIDGE_SPAN || !g.water(i) || atFall[i] || !inner(c, r) || Math.abs(lv[i] - prev) > STEP) return undefined;
        run.push(i);
        prev = lv[i];
        c += dc;
        r += dr;
      }
      return undefined;
    };
    const mainRun = tryBridge(d);
    if (mainRun) {
      for (const i of mainRun) laid.add(i);
      // On small lots (<= 5 tiles wide) a sculpted house's door may be offset anywhere along the front face (even near the corner):
      // bridge adjacent tiles on that same face when they cross the same water cleanly.
      const spanSide = dc === 0 ? b.x1 - b.x0 + 1 : b.y1 - b.y0 + 1;
      if (spanSide <= 5) {
        const along = dc === 0 ? Array.from({ length: b.x1 - b.x0 + 1 }, (_, k) => r0 * S + b.x0 + k) : Array.from({ length: b.y1 - b.y0 + 1 }, (_, k) => (b.y0 + k) * S + c0);
        for (const t of along) {
          if (t === d) continue;
          const tf = (Math.floor(t / S) + dr) * S + (t % S) + dc;
          if (footReach(tf) || !g.water(tf)) continue;
          const extra = tryBridge(t);
          if (extra && extra.length <= mainRun.length) for (const i of extra) laid.add(i);
        }
      }
    }
  }
  return [...laid].sort((a, b) => a - b);
}
