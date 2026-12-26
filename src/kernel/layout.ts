// From draft to playable chunk:
//   1. the procedural draft is continuous across chunks (world coordinates);
//   2. deterministic gates on every edge are made walkable (both sides agree: same edge, same hash);
//   3. the chosen layout program (MarkovJunior rules, written by the Cartographer) transforms the
//      interior; the 1-tile border ring is frozen, so chunks always join seamlessly;
//   4. connectivity is guaranteed: every gate, door and sizeable walkable area is joined to the rest
//      by carving the cheapest path (vegetation before rock, never through lots); a plan with the mark of T438
//      (`swim`, ADR-0224) is joined on foot or swimming: the water one swims is a way and is never carved;
//   5. lots (indoor floor enclosed by walls) are recognised for roofs and interiors.
// The void (T445, ADR-0233) is the absence of a floor: never carved, never a gate (a gate on it stays void), never written nor taken away
// by a program; a place whose gates are all on the void is joined from its land nearest the middle.
// A place of a block (T370, ADR-0206) has cells reserved for the lot of more places: the program does not write them, no path goes
// through them, they are never reachable; its gates are the kernel's (those inside the block moved into the ring).
// The seats of the nets of the world (T730, ADR-0396) are written before the program runs: their tiles are the kernel's (the program
// does not write them, no lot takes them, the wide streets leave them), they are walked as any ground, and the gate of a side that
// carries a seat is on it (`LayoutOptions.seat`).

import { hash32 } from './rng';
import { resolveStamps, run, type MjNode } from './mj';
import { defaultCodes, stampGround, type StampDef } from './stamps';
import { STRUCTURE_VPT } from '../mj/classes';
import { crossingOf, isVoid } from './nature';
import { STEP } from './network';
import { streetOf, widenStreets } from './streets';
import type { TerrainDef } from './types';

export interface Lot {
  /** Cell indices (row * size + col) of indoor floor. */
  floor: number[];
  walls: number[];
  doors: number[];
  /** Bounding box in chunk cells, inclusive. */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface LayoutResult {
  grid: string[];
  lots: Lot[];
  gates: number[];
  /** Cells reachable from the gates: where entities may be placed (walked: with `swim` the water that joins them is not among them). */
  reachable: Set<number>;
  /** Cells of piers and drawbridges (T505, ADR-0064, ADR-0230): no solid obstacle or building lot may sit on them, so a pier's head stays reachable on foot. */
  piers: Set<number>;
  carved: number;
  /** The cells the wide streets changed (T548): the road widened, the sidewalk at its sides; not ways the network must join (`networkOf`). */
  widened?: ReadonlySet<number>;
  /**
   * The fords and the footbridges the kernel laid after the layout (T703, ADR-0379, `placeCrossings`): ways the network joins, nothing is
   * put on them; in `piers` too. None where the plan lacks the mark of the hydrography.
   */
  crossings?: readonly number[];
  /**
   * Footbridges laid in front of doors in an already-seen place (T810, `doorFootbridges`): in `piers` and joined by the network, kept separate
   * from `crossings` so `placementsOf` does not shift unrelated outdoor things in places already seen.
   */
  doorBridges?: readonly number[];
  /** The halls the stamps dug in the rock (T780, `StampDef.dug`), what one walks of them inside: where a plan's things go when it says inside; no lot is there. Absent, none. */
  halls?: ReadonlySet<number>;
  steps: number;
  /** The tile the connectivity starts from (T474): the first gate the lot of a block does not cover, or the land nearest the middle. */
  start: number;
  /** What the layout joined to `start` (T474): the other gates (not on the void), the doors, the apron; the network of the steps joins them too. */
  mustReach: number[];
  /** With `stages` (the phases of the model of places, T26): the grid with its gates, and after the program. */
  stages?: { gated: string[]; programmed: string[] };
}

export interface LayoutOptions {
  cx: number;
  cy: number;
  seed: number;
  program?: MjNode;
  /** Code used for carved paths and gates. */
  pathCode: string;
  /** Keep the intermediate grids (`LayoutResult.stages`). */
  stages?: boolean;
  /** Cells under the lot of a block (T370): frozen for the program, never walked nor carved, never reachable. */
  reserved?: ReadonlySet<number>;
  /** The four gates ([west, east, north, south]) when they are not `gates`' (a place of a block, `blockGates`). */
  gates?: number[];
  /** Cells that must be walked and reached from the gates (the edge of the lot of a block, T370): path where they block, frozen for the program. */
  apron?: ReadonlySet<number>;
  /**
   * The tiles of the hydrography (T702, ADR-0376: its rivers, its lakes, the beds of its dry rivers): frozen for the program, as the border
   * is; an environment neither builds on a river nor turns it into a meadow. Only for the plans with the mark (`ChunkPlan.hydro`).
   */
  water?: ReadonlySet<number>;
  /**
   * The voxels a tile of the structures the stamps cut their buildings for (T407, `StampCut`): STRUCTURE_VPT if not said, TILE for the
   * plans of before (`ChunkPlan.vpt` absent), whose places keep the stamps they were drawn with.
   */
  vpt?: number;
  /**
   * The water one swims is a way (T438, ADR-0224): it joins what it touches and is never carved, a gate on it stays water. Only for the
   * plans with the mark (`ChunkPlan.swim`): a plan of before keeps the paths it dug on the water.
   */
  swim?: boolean;
  /**
   * The buildings from the metre (T718, ADR-0377): the stamps draw the huts and the stable of a pen 4 × 4, the Medium structure's least lot
   * (`StampCut.metric`). Only for the plans with the mark (`ChunkPlan.metric`) and the environments written from now (`validateEnvironment`).
   */
  metric?: boolean;
  /**
   * The dungeon and the lair are drawn by their programs of `world.stamps` (T780, ADR-0446, `StampCut.programs`), which follow the land of the
   * place. Only for the plans with the mark (`ChunkPlan.stampPrograms`) and the environments written from now: a plan of before keeps the
   * drawing of the kernel's procedures it was laid out with.
   */
  stampPrograms?: boolean;
  /**
   * Base relief levels of the place (T475, ADR-0256, only in true-relief worlds): stamps and building rules sit on flat terraces and never
   * straddle a cliff. Absent in hills worlds, where no two neighbours differ by more than a step.
   */
  levels?: ArrayLike<number>;
  /**
   * The wide streets (T548, ADR-0271): only for the plans with the mark (`ChunkPlan.streets`), what the environment says of them
   * (`EnvironmentDef.street`, read without trusting; `{}` the defaults). Where the path code is a road by its name, the roads are widened over
   * the base ground with the sidewalk at their sides once the place is joined (`widenStreets`): only codes of the ground one walks change.
   */
  street?: { street?: unknown };
  /**
   * The seat of the nets of the world on the place (T730, ADR-0396, `seatGround`): the codes the kernel writes before the program runs,
   * the tiles it holds (frozen for the program and for the wide streets, as the border is), those of them no path is carved through. Only
   * for the plans with the mark (`ChunkPlan.nets`). `paved`, the code the rest of the place takes where it is a square (its ground one
   * walks and what grows on it, never its water).
   */
  seat?: { codes: ReadonlyMap<number, string>; held: ReadonlySet<number>; closed: ReadonlySet<number>; paved?: string };
  /**
   * The tiles over the galleries of the nets under the ground and at the mouths of their stairs (T735, ADR-0404, `underKept`): frozen for
   * the program as the border is, so no building stands over a gallery nor on a mouth. Only for the plans whose mark digs them.
   */
  kept?: ReadonlySet<number>;
  /** The universe's stamp definitions (`world.stamps`, T779): used for metric places and custom shapes. */
  stamps?: Readonly<Record<string, StampDef>>;
}

const DIRS: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Gate positions along each edge, identical for the two chunks sharing it. */
export function gates(cx: number, cy: number, size: number, seed: number): number[] {
  const along = (a: number, b: number, c: number) => 2 + (hash32(seed, a, b, c) % (size - 4));
  const out: number[] = [];
  // Vertical edges are identified by the x of their right chunk, horizontal ones by the y of the lower chunk.
  const west = along(cx, cy, 1);
  const east = along(cx + 1, cy, 1);
  const north = along(cx, cy, 2);
  const south = along(cx, cy + 1, 2);
  out.push(west * size + 0, east * size + (size - 1), 0 * size + north, (size - 1) * size + south);
  return out;
}

function solidCost(t: TerrainDef | undefined): number {
  if (!t) return 50;
  if (!t.solid) return 1;
  switch (t.layer) {
    case 'vegetation':
      return 4;
    case 'liquid':
      return 7;
    case 'rock':
      return 9;
    case 'wall':
      return 80;
    default:
      return 8;
  }
}

/** Whether a body goes over a terrain: on foot, and swimming where the layout counts it (T438). */
const goesOver = (t: TerrainDef | undefined, swim: boolean): boolean => t?.solid === false || (swim && crossingOf(t) === 'swim');

/** Indices of walkable cells connected to `from` (4-neighbourhood); `blocked` cells are never walked (the lot of a block); with `swim` through the water one swims. */
function flood(grid: string[], size: number, palette: Record<string, TerrainDef>, from: number[], blocked?: ReadonlySet<number>, swim = false): Set<number> {
  const seen = new Set<number>();
  const queue = from.filter((i) => goesOver(palette[grid[Math.floor(i / size)][i % size]], swim) && !blocked?.has(i));
  for (const q of queue) seen.add(q);
  while (queue.length) {
    const cur = queue.pop()!;
    const x = cur % size;
    const y = Math.floor(cur / size);
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      const n = ny * size + nx;
      if (seen.has(n) || !goesOver(palette[grid[ny][nx]], swim) || blocked?.has(n)) continue;
      seen.add(n);
      queue.push(n);
    }
  }
  return seen;
}

/** What a solid tile a shape with a program drew costs more to a path (T780): more than the longest way round it, through a wood. */
const DRAWN_COST = 200;

/** Cheapest path (Dijkstra) from `start` to any cell of `targets`, through solid cells if needed; through those of `drawn` (T780) only where there is no other way. */
function carvePath(cells: string[][], size: number, palette: Record<string, TerrainDef>, start: number, targets: Set<number>, frozen: Set<number>, swim = false, drawn?: ReadonlySet<number>): number[] | null {
  const dist = new Map<number, number>([[start, 0]]);
  const prev = new Map<number, number>();
  const open: Array<[number, number]> = [[0, start]];
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
    const [d, cur] = open.splice(bi, 1)[0];
    if (d > (dist.get(cur) ?? Infinity)) continue;
    if (targets.has(cur) && cur !== start) {
      const path: number[] = [];
      for (let c: number | undefined = cur; c !== undefined; c = prev.get(c)) path.push(c);
      return path.reverse();
    }
    const x = cur % size;
    const y = Math.floor(cur / size);
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      const n = ny * size + nx;
      if (frozen.has(n) && !targets.has(n)) continue;
      const t = palette[cells[ny][nx]];
      // Nothing is carved through the void (T445): no way goes over it.
      if (isVoid(t)) continue;
      const nd = d + (swim && crossingOf(t) === 'swim' ? 1 : solidCost(t) + (t?.solid && drawn?.has(n) ? DRAWN_COST : 0));
      if (nd < (dist.get(n) ?? Infinity)) {
        dist.set(n, nd);
        prev.set(n, cur);
        open.push([nd, n]);
      }
    }
  }
  return null;
}

/** Whether what is left inside the box of a lot, its walls apart, is not floor for a fifth and more (T743): halls and corridors dug in the rock, no building. */
export function dugOut(l: Pick<Lot, 'floor' | 'x0' | 'y0' | 'x1' | 'y1'>): boolean {
  return l.floor.length < 0.8 * Math.max(0, l.x1 - l.x0 - 1) * Math.max(0, l.y1 - l.y0 - 1);
}

export function findLots(grid: string[], size: number, palette: Record<string, TerrainDef>, exclude?: ReadonlySet<number>): Lot[] {
  const seen = new Set<number>();
  const out: Lot[] = [];
  for (let i = 0; i < size * size; i++) {
    const t = palette[grid[Math.floor(i / size)][i % size]];
    if (seen.has(i) || exclude?.has(i) || !t?.indoor) continue;
    const floor: number[] = [];
    const walls = new Set<number>();
    const doors = new Set<number>();
    const queue = [i];
    seen.add(i);
    let x0 = size, y0 = size, x1 = -1, y1 = -1;
    while (queue.length) {
      const cur = queue.pop()!;
      floor.push(cur);
      const x = cur % size;
      const y = Math.floor(cur / size);
      for (const [dx, dy] of [...DIRS, [1, 1], [-1, -1], [1, -1], [-1, 1]] as Array<[number, number]>) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
        const n = ny * size + nx;
        const nt = palette[grid[ny][nx]];
        if (nt?.indoor && !exclude?.has(n)) {
          if (!seen.has(n) && Math.abs(dx) + Math.abs(dy) === 1) {
            seen.add(n);
            queue.push(n);
          }
        } else if (nt?.layer === 'wall') walls.add(n);
        else if (nt?.layer === 'door') doors.add(n);
      }
    }
    for (const c of [...floor, ...walls, ...doors]) {
      const x = c % size;
      const y = Math.floor(c / size);
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
    out.push({ floor, walls: [...walls], doors: [...doors], x0, y0, x1, y1 });
  }
  return out;
}

export function layout(draft: string[], palette: Record<string, TerrainDef>, opts: LayoutOptions): LayoutResult {
  const size = draft.length;
  const cells = draft.map((r) => [...r]);
  const border = new Set<number>();
  for (let i = 0; i < size; i++) for (const c of [i, (size - 1) * size + i, i * size, i * size + size - 1]) border.add(c);
  const gateTiles = opts.gates?.length === 4 ? opts.gates : gates(opts.cx, opts.cy, size, opts.seed);
  const reserved = opts.reserved ?? new Set<number>();
  const swim = opts.swim === true;
  // The seats of the nets (T730): written first, never under the lot of a block nor on the void.
  const seat = opts.seat;
  if (seat) {
    for (const [i, code] of seat.codes) if (i >= 0 && i < size * size && !reserved.has(i) && palette[code] && !isVoid(palette[cells[Math.floor(i / size)][i % size]])) cells[Math.floor(i / size)][i % size] = code;
    // A square (T730): what is not a seat is paved, but its water and what no body crosses by its nature (a rock stays a rock).
    if (seat.paved && palette[seat.paved])
      for (let i = 0; i < size * size; i++) {
        const t = palette[cells[Math.floor(i / size)][i % size]];
        if (seat.held.has(i) || reserved.has(i) || border.has(i) || !t || isVoid(t) || t.layer === 'liquid' || t.layer === 'rock' || t.layer === 'wall') continue;
        cells[Math.floor(i / size)][i % size] = seat.paved;
      }
  }
  const held = seat?.held ?? new Set<number>();
  const walkable = (i: number) => palette[cells[Math.floor(i / size)][i % size]]?.solid === false && !reserved.has(i);
  // A gate on the water one swims stays water (T438): the place beyond is reached swimming.
  const swum = (i: number) => swim && crossingOf(palette[cells[Math.floor(i / size)][i % size]]) === 'swim';
  // A gate on the void is no gate (T445): the land does not go on there.
  const voided = (i: number) => isVoid(palette[draft[Math.floor(i / size)][i % size]]);
  for (const g of gateTiles) if (!walkable(g) && !reserved.has(g) && !swum(g) && !voided(g)) cells[Math.floor(g / size)][g % size] = opts.pathCode;
  // The edge of a lot is walked, but where the hydrography has its water (T702): a river is never paved, the edge goes round by the water.
  const apron = [...(opts.apron ?? [])].filter((i) => i >= 0 && i < size * size && !reserved.has(i) && !(opts.water?.has(i) && swum(i)));
  for (const a of apron) if (!walkable(a)) cells[Math.floor(a / size)][a % size] = opts.pathCode;
  const gated = opts.stages ? cells.map((r) => r.join('')) : undefined;

  // The layout program shapes the interior; the border ring stays exactly as the draft.
  const codes = defaultCodes(palette, opts.pathCode);
  const piers = new Set<number>();
  // What the shapes with a program say of what they drew (T780): its tiles, their ways in, what they dug, the halls of it.
  const drawn = new Set<number>(), fronts = new Set<number>(), dug = new Set<number>(), halls = new Set<number>();
  let steps = 0;
  if (opts.program) {
    // The stamps keep off each other and off the buildings the rules drew (T407): one lot, one structure.
    const built = Object.entries(palette).filter(([, t]) => t.layer === 'wall' || t.layer === 'door' || t.indoor).map(([c]) => c).join('');
    const cut = { vpt: opts.vpt ?? STRUCTURE_VPT, built, claimed: new Set<number>(), piers, ground: stampGround(palette), ...(opts.levels ? { levels: opts.levels } : {}), ...(opts.metric ? { metric: true } : {}), ...(opts.stamps ? { stamps: opts.stamps } : {}), ...(opts.stampPrograms ? { programs: true } : {}), drawn, fronts, dug, halls };
    const grid = { w: size, h: size, cells: cells.flat(), fixed: reserved.size || apron.length || opts.water?.size || held.size || opts.kept?.size ? new Set([...border, ...reserved, ...apron, ...(opts.water ?? []), ...held, ...(opts.kept ?? [])]) : border, cut };
    steps = run(resolveStamps(opts.program, codes), grid, hash32(opts.seed, opts.cx, opts.cy, 77));
    for (let i = 0; i < size * size; i++) cells[Math.floor(i / size)][i % size] = palette[grid.cells[i]] ? grid.cells[i] : draft[Math.floor(i / size)][i % size];
    // The void is the kernel's (T445): a program neither builds on it nor opens it in the land.
    for (let i = 0; i < size * size; i++) if (voided(i) !== isVoid(palette[cells[Math.floor(i / size)][i % size]])) cells[Math.floor(i / size)][i % size] = draft[Math.floor(i / size)][i % size];
  }

  // Connectivity: everything that matters must be reachable from the first gate.
  let carved = 0;
  const rows = () => cells.map((r) => r.join(''));
  const stages = gated && { gated, programmed: rows() };
  const doorTiles: number[] = [];
  for (let i = 0; i < size * size; i++) if (palette[cells[Math.floor(i / size)][i % size]]?.layer === 'door' && !reserved.has(i)) doorTiles.push(i);
  // From the first gate the lot of a block does not cover (T404: in a block of 3 × 3 an edge may lie under it whole); the first gate elsewhere.
  // A gate on the void is none (T445); a place whose gates are all on it starts from its land nearest the middle.
  const live = gateTiles.filter((g) => !voided(g));
  const first = live.length ? Math.max(0, live.findIndex((g) => !reserved.has(g))) : -1;
  const start = first >= 0 ? live[first] : landNearMiddle(cells, size, palette, reserved);
  // The land before a dungeon's door (T780) is joined first: from there the way goes round the rock, never through it.
  const mustReach = [...live.filter((_, i) => i !== first), ...fronts, ...doorTiles, ...apron].filter((i) => !reserved.has(i) && !voided(i));
  let reach = flood(rows(), size, palette, [start], reserved, swim);
  const frozen = new Set([...border].filter((b) => !gateTiles.includes(b)));
  for (const r of reserved) frozen.add(r);
  // A seat is walked as any ground, but where nobody walks it (the water of a canal): no path is carved through that.
  for (const c of seat?.closed ?? []) frozen.add(c);
  // On the border a seat is a way through, as a gate is: the place beyond has the other half of it.
  for (const h of held) if (!seat!.closed.has(h)) frozen.delete(h);
  const join = (from: number) => {
    const path = carvePath(cells, size, palette, from, reach, frozen, swim, drawn);
    if (!path) return;
    for (const c of path) {
      const x = c % size;
      const y = Math.floor(c / size);
      const t = palette[cells[y][x]];
      if (t?.solid && t.layer !== 'wall' && !(swim && crossingOf(t) === 'swim')) {
        cells[y][x] = opts.pathCode;
        carved++;
      }
    }
    reach = flood(rows(), size, palette, [start], reserved, swim);
  };
  for (const target of mustReach) if (!reach.has(target)) join(target);
  // Sizeable walkable pockets are joined too; tiny ones are left as scenery.
  const visited = new Set(reach);
  for (let i = 0; i < size * size; i++) {
    if (visited.has(i) || !walkable(i)) continue;
    const pocket = flood(rows(), size, palette, [i], reserved, swim);
    for (const p of pocket) visited.add(p);
    // Sizeable by what is walked in it (T438): a tile of shore by a pond is not a pocket of five.
    const walked = swim ? [...pocket].filter(walkable).length : pocket.size;
    if (walked >= 4 && !pocket.has(start)) join(i);
  }

  // The wide streets (T548): what is walked stays walked, so the reach is the same.
  const street = opts.street ? streetOf(palette, opts.pathCode, codes.ground, opts.street) : undefined;
  const widened = street ? widenStreets(cells, size, street, gateTiles, held.size ? new Set([...reserved, ...held]) : reserved, opts.levels) : undefined;

  const grid = rows();
  const pierCodes = new Set([codes.pier, codes.bridge].filter((c) => c && c !== opts.pathCode));
  if (pierCodes.size) {
    for (let i = 0; i < size * size; i++) {
      if (pierCodes.has(grid[Math.floor(i / size)][i % size])) piers.add(i);
    }
  }
  // Where entities may be placed is what is walked (T438): nothing is set on the water, even where it joins the place.
  const reachable = swim ? new Set([...reach].filter((i) => palette[grid[Math.floor(i / size)][i % size]]?.solid === false)) : reach;
  const inside = [...halls].filter((i) => reachable.has(i));
  return { grid, lots: findLots(grid, size, palette, dug.size ? new Set([...piers, ...dug]) : piers), gates: gateTiles, reachable, piers, carved, ...(widened?.size ? { widened } : {}), ...(inside.length ? { halls: new Set(inside) } : {}), steps, start, mustReach, ...(stages ? { stages } : {}) };
}

/** The walked cell nearest the middle of a place (T445: where a place of the void with no gate is joined from); 0 if none. */
function landNearMiddle(cells: string[][], size: number, palette: Record<string, TerrainDef>, reserved: ReadonlySet<number>): number {
  let best = 0, far = Infinity;
  const m = (size - 1) / 2;
  for (let i = 0; i < size * size; i++) {
    if (reserved.has(i) || palette[cells[Math.floor(i / size)][i % size]]?.solid !== false) continue;
    const d = Math.hypot((i % size) - m, Math.floor(i / size) - m);
    if (d < far) [best, far] = [i, d];
  }
  return best;
}

/**
 * Articulation points (cut vertices) of an undirected 4-connected grid graph of free cells.
 * Removing an articulation point increases the number of connected components of the free cells
 * (rule 10: solid obstacles must not be placed on them, otherwise the place is separated).
 */
export function articulationPoints(freeTiles: Set<number>, size: number): Set<number> {
  const result = new Set<number>();
  if (freeTiles.size <= 2) return result;

  const visited = new Set<number>();
  const tin = new Map<number, number>();
  const low = new Map<number, number>();
  let timer = 0;

  const neighborsOf = (u: number): number[] => {
    const x = u % size;
    const y = Math.floor(u / size);
    const nbrs: number[] = [];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && nx < size && ny >= 0 && ny < size) {
        const v = ny * size + nx;
        if (freeTiles.has(v)) nbrs.push(v);
      }
    }
    return nbrs;
  };

  const dfs = (u: number, p?: number) => {
    visited.add(u);
    tin.set(u, timer);
    low.set(u, timer);
    timer++;
    let children = 0;

    for (const to of neighborsOf(u)) {
      if (to === p) continue;
      if (visited.has(to)) {
        low.set(u, Math.min(low.get(u)!, tin.get(to)!));
      } else {
        dfs(to, u);
        low.set(u, Math.min(low.get(u)!, low.get(to)!));
        if (low.get(to)! >= tin.get(u)! && p !== undefined) {
          result.add(u);
        }
        children++;
      }
    }
    if (p === undefined && children > 1) {
      result.add(u);
    }
  };

  for (const u of freeTiles) {
    if (!visited.has(u)) {
      dfs(u);
    }
  }

  return result;
}

/**
 * Ensures every lot of a new place opens onto the place's outdoor foot network (T810, rule 10):
 * - If a lot's primary door already opens onto outdoor walkable ground in `footReach` (not water, not another lot, not an unreachable
 *   enclosure, and not a fixed border cliff > `STEP`), it stays untouched.
 * - Otherwise, the lot's door is turned to a wall side whose tiles aligned with its indoor floor open onto `footReach` (preferring an
 *   existing door on that side, or the cleanest side with the most foot-reachable apron tiles).
 * - If no side of the lot opens onto `footReach`, the lot is left empty (reverted to the draft terrain and dropped from `lots`).
 * Pure and deterministic.
 */
export function ensureFootDoors(
  result: LayoutResult,
  draft: string,
  palette: Record<string, TerrainDef>,
  pathCode: string,
  reserved?: ReadonlySet<number>,
  levels?: ArrayLike<number>,
  swim = false,
): LayoutResult {
  if (!result.lots.length) return result;
  const S = result.grid.length;
  const N = S * S;
  const cells = result.grid.map((r) => [...r]);
  const lotSet = new Set<number>();
  for (const b of result.lots) for (const i of [...b.floor, ...b.walls, ...b.doors]) lotSet.add(i);

  const walkable = (i: number) => palette[cells[Math.floor(i / S)][i % S]]?.solid === false;
  const outdoor = (i: number) => !lotSet.has(i) && !reserved?.has(i) && walkable(i);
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
        if (comp[n] >= 0 || !outdoor(n)) continue;
        comp[n] = id;
        q.push(n);
      }
    }
    sizes.push(q.length);
  }
  const mainComps = new Set<number>();
  for (const g of result.gates) if (g >= 0 && g < N && comp[g] >= 0) mainComps.add(comp[g]);
  if (!mainComps.size && sizes.length) {
    let best = 0;
    for (let id = 1; id < sizes.length; id++) if (sizes[id] > sizes[best]) best = id;
    if (sizes[best] >= 4) mainComps.add(best);
  }
  const footReach = (i: number) => i >= 0 && i < N && comp[i] >= 0 && mainComps.has(comp[i]);
  const isBorder = (c: number, r: number) => c === 0 || r === 0 || c === S - 1 || r === S - 1;
  const codes = defaultCodes(palette, pathCode);
  // Pick the world's door/wall codes from existing lots first so the grid stays consistent with the environment.
  let doorCode = codes.door;
  let wallCode = codes.wall;
  for (const b of result.lots) {
    if (b.doors.length) {
      const c = cells[Math.floor(b.doors[0] / S)][b.doors[0] % S];
      if (palette[c]?.layer === 'door') doorCode = c;
    }
    if (b.walls.length) {
      const c = cells[Math.floor(b.walls[0] / S)][b.walls[0] % S];
      if (palette[c]?.layer === 'wall') wallCode = c;
    }
  }

  /** Outward direction of a perimeter tile on lot `b`, matching `Kernel.lotsOf`. */
  const outwardOf = (b: Lot, tile: number): [number, number] => {
    const c = tile % S, r = Math.floor(tile / S);
    return r === b.y1 ? [0, 1] : r === b.y0 ? [0, -1] : c === b.x0 ? [-1, 0] : [1, 0];
  };
  const stepTile = (tile: number, dx: number, dy: number): number => {
    const c = (tile % S) + dx, r = Math.floor(tile / S) + dy;
    return c >= 0 && r >= 0 && c < S && r < S ? r * S + c : -1;
  };
  const borderCliff = (front: number, lotTile: number): boolean => {
    if (!levels || front < 0) return false;
    const fc = front % S, fr = Math.floor(front / S);
    return isBorder(fc, fr) && Math.abs((levels[front] ?? 0) - (levels[lotTile] ?? 0)) > STEP;
  };
  const okFront = (front: number, lotTile: number): boolean => footReach(front) && !borderCliff(front, lotTile);

  const sides: Array<{ dx: number; dy: number; wallTiles(b: Lot): number[] }> = [
    { dx: 0, dy: 1, wallTiles: (b) => Array.from({ length: b.x1 - b.x0 + 1 }, (_, k) => b.y1 * S + b.x0 + k) },
    { dx: 0, dy: -1, wallTiles: (b) => Array.from({ length: b.x1 - b.x0 + 1 }, (_, k) => b.y0 * S + b.x0 + k) },
    { dx: -1, dy: 0, wallTiles: (b) => Array.from({ length: b.y1 - b.y0 + 1 }, (_, k) => (b.y0 + k) * S + b.x0) },
    { dx: 1, dy: 0, wallTiles: (b) => Array.from({ length: b.y1 - b.y0 + 1 }, (_, k) => (b.y0 + k) * S + b.x1) },
  ];

  let changed = false;
  const kept: Lot[] = [];
  const dropped: Lot[] = [];
  const oldDoorsToClose: Array<{ tile: number; owner: Lot }> = [];
  const primaryDoors = new Set<number>();

  for (const b of result.lots) {
    const d0 = b.doors[0];
    if (d0 === undefined) {
      kept.push(b);
      continue;
    }
    const floorSet = new Set(b.floor);
    const perimeterSet = new Set([...b.walls, ...b.doors]);
    const evalSide = (dx: number, dy: number, wallTiles: number[]) => {
      // Tiles on this side that belong to `b` and have indoor floor immediately behind them (where a real door can stand).
      const candidates = wallTiles.filter((t) => perimeterSet.has(t) && floorSet.has(stepTile(t, -dx, -dy)));
      const open = candidates.filter((t) => okFront(stepTile(t, dx, dy), t));
      const allApron = wallTiles.filter((t) => perimeterSet.has(t) && okFront(stepTile(t, dx, dy), t)).length;
      return { candidates, open, allApron, clean: candidates.length > 0 && open.length === candidates.length };
    };
    const [dx0, dy0] = outwardOf(b, d0);
    const s0 = sides.find((s) => s.dx === dx0 && s.dy === dy0)!;
    const cur = evalSide(dx0, dy0, s0.wallTiles(b));
    const d0Front = stepTile(d0, dx0, dy0);
    // Already good: primary door opens onto `footReach` and every tile opposite indoor floor on that side does too.
    if (okFront(d0Front, d0) && (cur.clean || cur.open.length >= Math.max(1, Math.ceil(cur.candidates.length / 2)))) {
      kept.push(b);
      primaryDoors.add(d0);
      continue;
    }
    // Look for a better side among the 4 sides: prefer clean sides, then existing doors on that side, then most foot-reachable apron tiles.
    let best: { tile: number; clean: boolean; existing: boolean; score: number } | undefined;
    for (const side of sides) {
      const ev = evalSide(side.dx, side.dy, side.wallTiles(b));
      if (!ev.open.length) continue;
      // Prefer an existing door of `b` on this side if it opens onto `footReach`, else the middle open tile.
      const existing = b.doors.find((d) => ev.open.includes(d));
      const tile = existing ?? ev.open[Math.floor(ev.open.length / 2)];
      const score = (ev.clean ? 1000 : 0) + (existing !== undefined ? 100 : 0) + ev.open.length * 10 + ev.allApron;
      if (!best || score > best.score) best = { tile, clean: ev.clean, existing: existing !== undefined, score };
    }
    if (best) {
      changed = true;
      const newDoor = best.tile;
      for (const old of b.doors) if (old !== newDoor) oldDoorsToClose.push({ tile: old, owner: b });
      const walls = [...new Set([...b.walls.filter((w) => w !== newDoor), ...b.doors.filter((d) => d !== newDoor)])];
      const nextLot: Lot = { ...b, walls, doors: [newDoor] };
      kept.push(nextLot);
      primaryDoors.add(newDoor);
      cells[Math.floor(newDoor / S)][newDoor % S] = doorCode;
    } else {
      changed = true;
      dropped.push(b);
    }
  }

  if (!changed) return result;

  // Turn closed old doors back into walls only when no other kept lot relies on that tile as its primary door.
  for (const { tile } of oldDoorsToClose) {
    if (!primaryDoors.has(tile)) cells[Math.floor(tile / S)][tile % S] = wallCode;
  }
  // Revert dropped lots to the draft terrain (preserving any tile shared with a kept lot).
  if (dropped.length) {
    const keptTiles = new Set<number>();
    for (const b of kept) for (const i of [...b.floor, ...b.walls, ...b.doors]) keptTiles.add(i);
    for (const b of dropped) {
      for (const i of [...b.floor, ...b.walls, ...b.doors]) {
        if (keptTiles.has(i)) continue;
        const c = i % S, r = Math.floor(i / S);
        const dCode = draft[i];
        cells[r][c] = dCode && palette[dCode] ? dCode : pathCode;
      }
    }
  }

  const grid = cells.map((r) => r.join(''));
  const droppedDoors = new Set(dropped.flatMap((b) => b.doors));
  const mustReach = [...new Set([...result.mustReach.filter((t) => !droppedDoors.has(t)), ...kept.flatMap((b) => b.doors)])];
  // Recompute reachable tiles (matching `layout`: walkable tiles reachable from `start` via `swim` when the plan swims).
  const reachAll = flood(grid, S, palette, [result.start], reserved, swim);
  const reachable = new Set([...reachAll].filter((i) => palette[grid[Math.floor(i / S)][i % S]]?.solid === false));
  return { ...result, grid, lots: kept, mustReach, reachable };
}

