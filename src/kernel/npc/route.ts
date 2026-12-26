// The way between two tiles (T245b, ADR-0140; primitive N of T183): A* on the tiles of the places loaded, in eight directions without
// cutting corners, with a cap on the tiles looked at. The kernel asks it for `world.path` and keeps what it found for a while, so a
// walker asks once per way and not at every tick. Pure: the passable test comes from whoever calls, and so does the test of a step
// (T299): two free tiles are not enough when what stops a body stands between their middles (a thin wall on the edge, a rise of
// a model higher than a step), so a step is taken only where the body really passes.

export type Cell = readonly [number, number];

/** Pathfinding search counters for cost benchmarking (T821, internal — never exposed to Lua). */
export interface RouteStats {
  searches: number;
  nodes: number;
  hits: number;
  negHits: number;
  crossingTries: number;
  crossingWins: number;
}

export const emptyRouteStats = (): RouteStats => ({ searches: 0, nodes: 0, hits: 0, negHits: 0, crossingTries: 0, crossingWins: 0 });

/** The half-size of a body a way is for when who asks does not say (a person's, `BODY_R` of forms.ts: T299, T807), and how far ahead of it the next point is. */
export const ROUTE_BODY = 0.22;
export const ROUTE_AHEAD = 1.6;
/** How near a goal no way reaches one goes, at most this far from it (tiles): a bench in a wall, the middle of a workshop (T299). */
export const ROUTE_NEAR = 2.5;

/** Tiles looked at, at most, for one way: beyond, there is no way (a place is 18×18, a few of them fit). */
export const ROUTE_NODES = 4000;
/**
 * Tests of a tile or of a step all the searches of a tick may make (T658), counted as the calls of `free` they make: beyond, a search waits for the
 * next tick where it got to, and who asked stands where they are. A goal no way reaches (a spot sealed in a block that has just come) was
 * 4000 tiles and 176 000 tests, a second of the world's process in one tick. Counted, not timed: the world goes as it would on any machine. Some
 * twenty milliseconds inside a complex (T807: at every phase of the day a whole street looks for its way, and 4000 of them were fifty).
 */
export const ROUTE_PROBES = 1500;
/**
 * After how many tiles looked at a search doubts there is a way (T807), and how many tiles sealed off around its goal it finds out: the inside of
 * a house with no door that opens, a yard. Without, the people whose home is one looked at `ROUTE_NODES` tiles every time they went there.
 */
export const ROUTE_DOUBT = 128;
export const ROUTE_POCKET = 200;
/** What a search that has not finished within the tick says (`RouteCache.seek`): wait. */
export const ROUTE_WAIT = Symbol('route-wait');

const DIRS: ReadonlyArray<readonly [number, number, number]> = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
];

const key = (c: number, r: number) => `${c},${r}`;

/** A binary heap of keys by cost. */
class Heap {
  private items: Array<{ k: string; f: number }> = [];
  get size(): number {
    return this.items.length;
  }
  push(k: string, f: number): void {
    const a = this.items;
    a.push({ k, f });
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].f <= a[i].f) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop(): string {
    const a = this.items;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l].f < a[m].f) m = l;
        if (r < a.length && a[r].f < a[m].f) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top.k;
  }
}

/** Whether a body goes from the middle of one tile to the middle of the next (both passable already). */
export type StepTest = (col: number, row: number, toCol: number, toRow: number) => boolean;
/**
 * How many tiles on a body gets from the middle of a tile in one of the four directions through a doorway that is not in the middle of the tiles (T807:
 * a door on the edge between two, or in a wall as thick as one), where a step does not go; `false` for none.
 */
export type ThroughTest = (col: number, row: number, dc: number, dr: number) => number | false;
/** What going through a doorway costs more than walking as far. */
const THROUGH_COST = 0.5;

/**
 * The tiles from `from` to `to`, both included, or undefined when there is no way within `ROUTE_NODES`. A goal that is not passable
 * (water to fish in, a tree to cut) is reached at a passable tile next to it. With `step`, a move between two passable tiles is
 * taken only if it says so. With `near`, a goal no way reaches (the middle of a building, a bench in a wall) is reached as near as
 * one gets, if that is within `near` tiles of it: the way to the tile looked at nearest to it (T299).
 */
export function findRoute(from: Cell, to: Cell, passable: (col: number, row: number) => boolean, step?: StepTest, near = 0, maxNodes = ROUTE_NODES, through?: ThroughTest): Cell[] | undefined {
  const search = findRouteSteps(from, to, passable, step, near, maxNodes, through);
  for (;;) {
    const r = search.next();
    if (r.done) return r.value;
  }
}

/** Why a direct A* search stopped (T821): lets callers try crossing waypoints on node exhaustion and cache unreachable regions. */
export interface RouteOutcome {
  status: 'reached' | 'near' | 'sealed' | 'disconnected' | 'exhausted';
  nearWay?: Cell[];
  explored?: {
    g: Map<string, number>;
    wayTo: (col: number, row: number) => Cell[] | undefined;
  };
  closed?: Set<string>;
}

/**
 * `findRoute` a tile at a time (T658): it yields after every tile looked at, so that a search may go on at the next tick where it got to. A long one
 * looks from the goal too (T807, `ROUTE_DOUBT`): where the goal is sealed off it ends at the nearest tile to it that is not, which is where
 * looking at every tile would have ended. With `through`, two tiles of a way may be two apart, a door between them.
 */
export function* findRouteSteps(from: Cell, to: Cell, passable: (col: number, row: number) => boolean, step?: StepTest, near = 0, maxNodes = ROUTE_NODES, through?: ThroughTest, stats?: RouteStats, outcome?: RouteOutcome): Generator<void, Cell[] | undefined, void> {
  if (stats) stats.searches++;
  const [gc, gr] = to;
  const goalOk = passable(gc, gr);
  const isGoal = (c: number, r: number) => (goalOk ? c === gc && r === gr : Math.max(Math.abs(c - gc), Math.abs(r - gr)) === 1);
  const h = (c: number, r: number) => {
    const dx = Math.abs(c - gc);
    const dy = Math.abs(r - gr);
    return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
  };
  const start = key(from[0], from[1]);
  if (isGoal(from[0], from[1])) {
    if (outcome) outcome.status = 'reached';
    return [from];
  }
  const g = new Map<string, number>([[start, 0]]);
  const came = new Map<string, string>();
  const cells = new Map<string, Cell>([[start, from]]);
  const open = new Heap();
  open.push(start, h(from[0], from[1]));
  const wayTo = (k: string): Cell[] => {
    const path: Cell[] = [];
    for (let at: string | undefined = k; at; at = came.get(at)) path.unshift(cells.get(at)!);
    return path;
  };
  let seen = 0;
  let best = start;
  let bestH = h(from[0], from[1]);
  // The tiles no way comes to, once looked for; and how near the goal is as near as one gets.
  const closed = new Set<string>();
  let enough = -1;
  /** Whether a tile is sealed off from the search: the tiles that lead to it, walked backwards, run out before meeting it. */
  const sealed = function* (tile: Cell): Generator<void, boolean, void> {
    if (g.has(key(tile[0], tile[1]))) return false;
    const back = new Set([key(tile[0], tile[1])]);
    const list: Cell[] = [tile];
    for (let n = 0; n < list.length; n++) {
      if (list.length > ROUTE_POCKET) return false;
      const [c, r] = list[n];
      for (const [dc, dr] of DIRS) {
        let pc = c + dc, pr = r + dr;
        if (!passable(pc, pr) || (dc && dr && (!passable(pc, r) || !passable(c, pr))) || (step && !step(pc, pr, c, r))) {
          // A doorway goes both ways.
          const far = dc && dr ? false : through?.(c, r, dc, dr);
          if (!far) continue;
          (pc = c + dc * far), (pr = r + dr * far);
        }
        const k = key(pc, pr);
        if (g.has(k)) return false;
        if (back.has(k)) continue;
        back.add(k);
        list.push([pc, pr]);
      }
      yield;
    }
    for (const k of back) closed.add(k);
    return true;
  };
  while (open.size && seen < maxNodes) {
    if (seen === ROUTE_DOUBT) {
      const goals: Cell[] = goalOk ? [to] : DIRS.map(([dc, dr]): Cell => [gc + dc, gr + dr]).filter(([c, r]) => passable(c, r));
      let way = false;
      for (const t of goals) if (!way && !closed.has(key(t[0], t[1]))) way = !(yield* sealed(t));
      if (!way) {
        // The tiles near enough to the goal to stop at, the nearest first: the first that is not sealed off too is as near as one gets.
        const around: Array<[Cell, number]> = [];
        const reach = Math.floor(near);
        for (let r = gr - reach; r <= gr + reach; r++) for (let c = gc - reach; c <= gc + reach; c++) if (h(c, r) <= near && h(c, r) < bestH) around.push([[c, r], h(c, r)]);
        around.sort((a, b) => a[1] - b[1]);
        enough = bestH;
        for (const [t, d] of around) {
          if (!passable(t[0], t[1]) || closed.has(key(t[0], t[1])) || (yield* sealed(t))) continue;
          enough = d;
          break;
        }
        if (enough > near) {
          if (outcome) (outcome.status = 'sealed'), (outcome.closed = closed);
          return undefined;
        }
        if (bestH <= enough) {
          if (outcome) outcome.status = 'near';
          return wayTo(best);
        }
      }
    }
    const k = open.pop();
    const [c, r] = cells.get(k)!;
    seen++;
    if (stats) stats.nodes++;
    if (isGoal(c, r)) {
      if (outcome) outcome.status = 'reached';
      return wayTo(k);
    }
    const hk = h(c, r);
    if (hk < bestH) (best = k), (bestH = hk);
    if (bestH <= enough) {
      if (outcome) outcome.status = 'near';
      return wayTo(best);
    }
    const base = g.get(k)!;
    for (const [dc, dr, w] of DIRS) {
      let nc = c + dc;
      let nr = r + dr;
      let cost = base + w;
      // No corner cut: both sides of a diagonal step are free.
      if (!passable(nc, nr) || (dc && dr && (!passable(c + dc, r) || !passable(c, r + dr))) || (step && !step(c, r, nc, nr))) {
        const far = dc && dr ? false : through?.(c, r, dc, dr);
        if (!far) continue;
        (nc = c + dc * far), (nr = r + dr * far), (cost = base + far + THROUGH_COST);
      }
      const nk = key(nc, nr);
      if (cost >= (g.get(nk) ?? Infinity)) continue;
      g.set(nk, cost);
      came.set(nk, k);
      cells.set(nk, [nc, nr]);
      open.push(nk, cost + h(nc, nr));
    }
    yield;
  }
  const wayToCell = (col: number, row: number): Cell[] | undefined => {
    const tk = key(col, row);
    return g.has(tk) ? wayTo(tk) : undefined;
  };
  if (open.size > 0 && seen >= maxNodes) {
    if (outcome) {
      outcome.status = 'exhausted';
      outcome.nearWay = bestH <= near ? wayTo(best) : undefined;
      outcome.explored = { g, wayTo: wayToCell };
      return undefined;
    }
    return bestH <= near ? wayTo(best) : undefined;
  }
  if (bestH <= near) {
    if (outcome) outcome.status = 'near';
    return wayTo(best);
  }
  if (outcome) {
    outcome.status = 'disconnected';
    outcome.explored = { g, wayTo: wayToCell };
  }
  return undefined;
}

/** A doorway a body goes through off the middle of the tiles (T807): so far aside of it (tiles), `far` tiles on. */
export interface Doorway {
  aside: number;
  far: number;
}

/**
 * The ways found, for a while: by start and goal tile, forgotten after `ttl` ticks or when the tiles change (`clear`). A walker already
 * on a way it was given to the same goal goes on with the rest of it, with no search (T299: a search for each tile walked costs); the
 * steps tried are kept as long, since the next search near there tries them again.
 */
/** Negative cache radius (steps on the same bank from an exhausted search start, T821). */
const FAIL_AREA_RADIUS = 8;

export class RouteCache {
  private ways = new Map<string, { cells: Cell[] | undefined; at: number }>();
  /** The ways found to each goal (and body), the newest last: where a walker may already be. */
  private toGoal = new Map<string, Array<{ cells: Cell[]; at: number }>>();
  /** Goals proven sealed inside a closed pocket (T821): unreachable from any tile outside `closed`. */
  private sealedGoals = new Map<string, { closed: Set<string>; at: number }>();
  /** Start regions proven unable to reach a goal (T821): whole disconnected component, or near-start core on an exhausted bank. */
  private failedAreas = new Map<string, Array<{ tiles: Set<string>; at: number }>>();
  private steps = new Map<string, boolean>();
  /** The doorways off the middle of the tiles (T807), by tile and direction: how far aside, how many tiles on; or none. */
  private doorways = new Map<string, Doorway | false>();
  /** The tile a way to a point ends on (T807), by the point. */
  private ends = new Map<string, Cell>();
  /** Whether a body stands on a tile (T658), kept as the steps are: a search asked it up to sixteen times. */
  private tiles = new Map<string, boolean>();
  private stepsAt = 0;
  /** The searches under way (T658), by start and goal: each goes on where it got to at the next tick that has tests left. */
  private pending = new Map<string, { search: Generator<void, Cell[] | undefined, void>; at: number; fail?: { outcome?: RouteOutcome } }>();
  /** Searches, nodes visited, cache hits and crossing fallbacks since boot (T821). */
  readonly stats: RouteStats = emptyRouteStats();
  private readonly failTtl: number;
  constructor(
    private ttl = 600,
    private max = 512,
  ) {
    this.failTtl = Math.max(ttl * 2, 1200);
  }

  /** `body` tells apart the ways of bodies of different sizes. */
  get(from: Cell, to: Cell, now: number, find: () => Cell[] | undefined, body = ''): Cell[] | undefined {
    const { k, goal, known, cells } = this.remembered(from, to, now, body);
    if (cells !== ROUTE_WAIT) return cells;
    return this.keep(k, goal, known, find(), now);
  }

  /**
   * As `get`, with the search in steps (T658): it goes on while `go` says there are tests left in this tick, and where it has not finished it waits
   * for the next one (`ROUTE_WAIT`), kept where it got to. Optional `fail` receives the failure proof when the search returns `undefined` (T821).
   */
  seek(from: Cell, to: Cell, now: number, search: () => Generator<void, Cell[] | undefined, void>, go: () => boolean, body = '', fail?: { outcome?: RouteOutcome }): Cell[] | undefined | typeof ROUTE_WAIT {
    const { k, goal, known, cells } = this.remembered(from, to, now, body);
    if (cells !== ROUTE_WAIT) return cells;
    let p = this.pending.get(k);
    if (!p) {
      if (!go()) return ROUTE_WAIT;
      // The oldest under way go first, beyond a few: who asked them has moved on, or will ask again.
      for (const [old, q] of this.pending) if (this.pending.size >= 64 || now - q.at > this.ttl) this.pending.delete(old);
      p = { search: search(), at: now, fail };
      this.pending.set(k, p);
    }
    p.at = now;
    while (go()) {
      const r = p.search.next();
      if (!r.done) continue;
      this.pending.delete(k);
      if (r.value === undefined && p.fail?.outcome) this.keepFailure(goal, p.fail.outcome, now);
      return this.keep(k, goal, known, r.value, now);
    }
    return ROUTE_WAIT;
  }

  /** Whether a cached positive path (or slice of one in `toGoal`) already covers `(from, to, body)` (T821). */
  hasPath(from: Cell, to: Cell, now: number, body = ''): boolean {
    const goal = `${to[0]},${to[1]}${body && `@${body}`}`;
    const hit = this.ways.get(`${key(from[0], from[1])}>${goal}`);
    if (hit && hit.cells && now - hit.at <= this.ttl) return true;
    const known = this.toGoal.get(goal);
    return !!known?.some((w) => now - w.at <= this.ttl && w.cells.some(([c, r]) => c === from[0] && r === from[1]));
  }

  /** What is kept for a start and a goal: the way, or the rest of a way already found to the goal that passes there; `ROUTE_WAIT` if nothing. */
  private remembered(from: Cell, to: Cell, now: number, body: string) {
    const goal = `${to[0]},${to[1]}${body && `@${body}`}`;
    const startKey = key(from[0], from[1]);
    const k = `${startKey}>${goal}`;
    const known = (this.toGoal.get(goal) ?? []).filter((w) => now - w.at <= this.ttl);
    const hit = this.ways.get(k);
    if (hit && now - hit.at <= (hit.cells ? this.ttl : this.failTtl)) {
      if (hit.cells) this.stats.hits++;
      else this.stats.negHits++;
      return { k, goal, known, cells: hit.cells };
    }
    const sealed = this.sealedGoals.get(goal);
    if (sealed && now - sealed.at <= this.failTtl && !sealed.closed.has(startKey)) {
      this.stats.negHits++;
      return { k, goal, known, cells: undefined };
    }
    const areas = this.failedAreas.get(goal);
    if (areas?.some((a) => now - a.at <= this.failTtl && a.tiles.has(startKey))) {
      this.stats.negHits++;
      return { k, goal, known, cells: undefined };
    }
    for (let j = known.length - 1; j >= 0; j--) {
      const i = known[j].cells.findIndex(([c, r]) => c === from[0] && r === from[1]);
      if (i >= 0) {
        const cells = known[j].cells.slice(i);
        this.remember(k, cells, now);
        this.stats.hits++;
        return { k, goal, known, cells };
      }
    }
    return { k, goal, known, cells: ROUTE_WAIT as Cell[] | undefined | typeof ROUTE_WAIT };
  }

  /** Records a negative proof so strolling walkers near the same bank do not re-run a failed search at every step (T821). */
  private keepFailure(goal: string, outcome: RouteOutcome, now: number): void {
    if (outcome.status === 'sealed' && outcome.closed) {
      if (this.sealedGoals.size >= 128) this.sealedGoals.delete(this.sealedGoals.keys().next().value!);
      this.sealedGoals.set(goal, { closed: outcome.closed, at: now });
      return;
    }
    if ((outcome.status === 'disconnected' || outcome.status === 'exhausted') && outcome.explored) {
      const tiles = new Set<string>();
      for (const [tk, cost] of outcome.explored.g) {
        if (outcome.status === 'disconnected' || cost <= FAIL_AREA_RADIUS) tiles.add(tk);
      }
      if (!tiles.size) return;
      const list = (this.failedAreas.get(goal) ?? []).filter((a) => now - a.at <= this.failTtl);
      list.push({ tiles, at: now });
      if (list.length > 4) list.shift();
      this.failedAreas.delete(goal);
      if (this.failedAreas.size >= 128) this.failedAreas.delete(this.failedAreas.keys().next().value!);
      this.failedAreas.set(goal, list);
    }
  }

  private remember(k: string, cells: Cell[] | undefined, now: number): void {
    if (this.ways.size >= this.max) this.ways.delete(this.ways.keys().next().value!);
    this.ways.set(k, { cells, at: now });
  }

  /** A way found by a search: kept for its start, and for its goal (whoever walks it later goes on with the rest). */
  private keep(k: string, goal: string, known: Array<{ cells: Cell[]; at: number }>, cells: Cell[] | undefined, now: number): Cell[] | undefined {
    this.remember(k, cells, now);
    if (cells) {
      known.push({ cells, at: now });
      if (known.length > 8) known.shift();
      this.toGoal.delete(goal);
      if (this.toGoal.size >= this.max) this.toGoal.delete(this.toGoal.keys().next().value!);
      this.toGoal.set(goal, known);
    }
    return cells;
  }

  /** Whether a body stands on a tile, as `test` says, kept as the steps are (T658). */
  tile(c: number, r: number, body: string, now: number, test: () => boolean): boolean {
    this.fresh(now);
    const k = `${c},${r}@${body}`;
    let ok = this.tiles.get(k);
    if (ok === undefined) this.tiles.set(k, (ok = test()));
    return ok;
  }

  /** The tests kept are forgotten after `ttl`, or when there are too many. */
  private fresh(now: number): void {
    if (now - this.stepsAt > this.ttl || this.steps.size > 200_000 || this.tiles.size > 200_000) this.steps.clear(), this.tiles.clear(), this.doorways.clear(), this.ends.clear(), (this.stepsAt = now);
  }

  /** Whether a body steps from one tile to the next, as `test` says, kept as long as the ways. */
  step(c: number, r: number, nc: number, nr: number, body: string, now: number, test: () => boolean): boolean {
    this.fresh(now);
    const k = `${c},${r}>${nc},${nr}@${body}`;
    let ok = this.steps.get(k);
    if (ok === undefined) this.steps.set(k, (ok = test()));
    return ok;
  }

  /** The doorway a body goes through from a tile in a direction, as `test` says, kept as the steps are. */
  doorway(c: number, r: number, dc: number, dr: number, body: string, now: number, test: () => Doorway | false): Doorway | false {
    this.fresh(now);
    const k = `${c},${r}>${dc},${dr}@${body}`;
    let o = this.doorways.get(k);
    if (o === undefined) this.doorways.set(k, (o = test()));
    return o;
  }

  /** The tile a way to a point ends on, as `find` says, kept as the steps are. */
  end(x: number, y: number, body: string, now: number, find: () => Cell): Cell {
    this.fresh(now);
    const k = `${x},${y}@${body}`;
    let c = this.ends.get(k);
    if (!c) this.ends.set(k, (c = find()));
    return c;
  }

  clear(): void {
    this.ways.clear();
    this.toGoal.clear();
    this.sealedGoals.clear();
    this.failedAreas.clear();
    this.steps.clear();
    this.tiles.clear();
    this.doorways.clear();
    this.ends.clear();
    this.pending.clear();
  }
}
