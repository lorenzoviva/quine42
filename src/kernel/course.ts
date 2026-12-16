// The course of the waters in a place (T702, ADR-0376; docs/design/idrografia.md § 4.3, docs/architettura/idrografia.md): what the
// hydrography of a sheet (`hydro.ts`) is on the tiles of one place. The rivers run between the place's **fronts** (where they cross its
// sides, the same for the two places of a side) through the middles of their cells, smooth, with their meanders, as wide as their
// discharge; the level of their water is their cells', and where it drops between two cells the drop lies on the tiles where the land
// drops (the fall on the tiles of the cliff, not halfway between two cells); the lakes take the tiles of their cells that lie under their
// level (a lake of the plain, whose hollow the relief does not have, all of them but a shore that wanders); a spring is a pool of a tile;
// a delta its branches; a river that dried leaves its bed.
//
// Pure and deterministic: the sheet, the place, its gates and the level of its land decide everything. Nothing here reads a neighbour: a
// place draws its own tiles alone, and what makes two places agree is in the sheet (the fronts) and in three rules of the border:
// - the water of a river lies on a tile of the place's border only in a front, as wide as the front, at the level of the cell upstream
//   (the place downstream keeps that level from the side in, and drops where its own land drops): across a side the water never changes
//   level;
// - the water of a lake lies on a tile beside another cell only if that cell is the lake's too: the land beside the water of a lake is
//   always in the lake's own cells, so in the same place;
// - so the land beside any water is the place's own, and its banks (`courseRelief`, `leveeOf`) are laid without reading across a side.
//
// What it guarantees, and the tests keep: the water of a strand is one body joined by its sides from front to front (never a tile that
// touches the next by a corner only: for the feet a bridge, for the water a stub); its level never rises downstream; a front has the tiles
// `placeWater` says, and no other tile of the border is a river's.

import { hash32 } from './rng';
import { CURRENT } from './currents';
import { STEP } from './network';
import { crossingCentre, frameOf, frontAt, gateAlong, lakesAround, placeStrands, sideOfCell, valueNoise, type HydroSheet, type Side, type StrandNode, type WaterStrand } from './hydro';

/** What a tile of a place is to the hydrography. */
export const LAND = 0, RIVER = 1, LAKE = 2, DELTA = 3, SPRING = 4, DRY = 5;
/** The level of a tile with no water of the hydrography. */
export const NO_LEVEL = -32768;
/** How far a meander fades to nothing before a front, an end, a confluence, a fall (tiles): there the course is where the sheet says. */
export const MEANDER_FADE = 3;
/** The length of a meander's wave, in cells of the sheet. */
export const MEANDER_CELLS = 4;
/** The step along a course at which its tiles are read (tiles): fine enough that two readings are never two tiles apart. */
const COURSE_STEP = 0.2;
/** How far the shore of a lake of the plain wanders in from the edge of its cells, at most, beyond the first tile (tiles), and how long its waves are. */
export const SHORE_WANDER = 2.5;
export const SHORE_WAVE = 5;
/**
 * The bed of a river under its water (levels): three under a stream, a level more a tile of width, at most `RIVER_DEEP`; and of a lake:
 * its hollow's own depth, never less than `LAKE_SHORE` at its shore and a level more a tile from it, at most `LAKE_DEEP`. Where the bed
 * shows through the water (the true relief) a water a level deep is no water to the eye: a wet stone.
 */
export const RIVER_DEEP = 8;
export const LAKE_SHORE = 3;
export const LAKE_DEEP = 24;

/** The course of the waters on the tiles of a place. */
export interface PlaceCourse {
  size: number;
  /** What each tile is: `LAND`, `RIVER`, `LAKE`, `DELTA`, `SPRING` (water, all four), `DRY` (the bed of a river that dried: land). */
  kind: Uint8Array;
  /** The level of the water of each tile of water, and of a dry bed the level its river dried at; `NO_LEVEL` on the land. */
  level: Int16Array;
  /** How many levels the bed lies under the water (at least 1 on a tile of water). */
  depth: Uint8Array;
  /** 1 where the water runs in a gorge (its bed carved more than a step under the lowest land of its cell): its banks stay walls. */
  gorge: Uint8Array;
  /**
   * On every tile of a cell of a lake, the level of the lake (`NO_LEVEL` elsewhere): the land left in a lake's cells (its shore, the row
   * beside the cells around) never lies under it, so the water of a lake has no land lower than it beside it, on either side of a border.
   */
  shore: Int16Array;
  /**
   * The current of each tile of a river or a delta (T705, ADR-0383; docs/design/idrografia.md § 6.2): where its water goes, x and y of the
   * place, tiles a second (`riverCurrent`), two numbers a tile; nothing on a lake, a spring, a dry bed, the land.
   */
  current: Float32Array;
  /** How many tiles of water. */
  wet: number;
}

/**
 * How fast a river runs (T705, ADR-0383; docs/design/idrografia.md § 6.2), tiles a second: from its discharge (its width is the logarithm
 * of it, `riverWidth`) and from its slope (the levels its water drops along a link of two cells, a fall counted as the fastest rapids, a
 * `STEP`), at most `CURRENT.hull`. A brook of the plain 0.31, a river four tiles wide 0.49, a great river down its rapids 1.4; who swims
 * the kernel holds under `CURRENT.swimmer`, so one always swims out of it (rule 10).
 */
export const RIVER_CURRENT = { base: 0.25, width: 0.06, drop: 0.3 } as const;
export function riverCurrent(width: number, drop: number): number {
  const w = Number.isFinite(width) ? Math.max(1, width) : 1;
  const d = Number.isFinite(drop) ? Math.max(0, Math.min(STEP, drop)) : 0;
  return Math.min(CURRENT.hull, RIVER_CURRENT.base + RIVER_CURRENT.width * w + RIVER_CURRENT.drop * d);
}

/** Whether a kind of tile is water. */
export const isWater = (kind: number): boolean => kind === RIVER || kind === LAKE || kind === DELTA || kind === SPRING;

export interface CourseInput {
  sheet: HydroSheet;
  /** The place, in its band's own coordinates. */
  cx: number;
  cy: number;
  /** The gates of the place as the layout has them ([west, east, north, south], tiles of the place): a front keeps off the gate of its side. */
  gates?: readonly number[];
  /** The level of the land on a tile of the place, before any water is laid: where its cliffs are (the falls), and its hollows (the lakes). */
  ground(c: number, r: number): number;
  /**
   * The tiles the kernel keeps clear (the start of the band, a planet's pad): no river widens onto them. The line of a river never
   * crosses them (the sheet keeps their cells), so only the tiles around it are held back.
   */
  clear?(c: number, r: number): boolean;
}

/** The course of a place with no water, one for every size of place: nobody writes on a course. */
const NO_COURSE = new Map<number, PlaceCourse>();
const noCourse = (S: number): PlaceCourse => {
  let c = NO_COURSE.get(S);
  if (!c) NO_COURSE.set(S, (c = emptyCourse(S)));
  return c;
};

const emptyCourse = (S: number): PlaceCourse => ({ size: S, kind: new Uint8Array(S * S), level: new Int16Array(S * S).fill(NO_LEVEL), depth: new Uint8Array(S * S), gorge: new Uint8Array(S * S), shore: new Int16Array(S * S).fill(NO_LEVEL), current: new Float32Array(2 * S * S), wet: 0 });

/** How deep the bed of a river as wide as `width` tiles lies under its water (levels). */
export const riverDepth = (width: number): number => Math.max(3, Math.min(RIVER_DEEP, 2 + Math.round(Number.isFinite(width) ? width : 1)));

/** A river this wide or wider is deep water (T703, ADR-0379; docs/design/idrografia.md § 5): a brook is shallow. */
export const DEEP_WIDTH = 4;
/**
 * How deep a water is deep (levels, T703): the bed of a river `DEEP_WIDTH` tiles wide. Who carries too much does not go in (`SWIM_LOAD`),
 * and one goes down a fall into it, never into a shallower one (the rule 10 with the rivers).
 */
export const DEEP_WATER = riverDepth(DEEP_WIDTH);

interface Sample {
  x: number;
  y: number;
  /** The link of the run it is on (from its node `link` to the next), and the level of the water there. */
  link: number;
  level: number;
  width: number;
  gorge: boolean;
  /** The current there (T705): the way of the line downstream, at the speed of its link. */
  vx: number;
  vy: number;
}

/**
 * The course of a place of a sheet: `undefined` if the place is not on the sheet. A place with no water has an empty one.
 */
export function placeCourse(input: CourseInput): PlaceCourse | undefined {
  const { sheet, cx, cy } = input;
  const strands = placeStrands(sheet, cx, cy);
  if (!strands) return undefined;
  const f = frameOf(sheet);
  const S = f.place, cell = f.cell, per = f.per;
  const grid = lakesAround(sheet, cx, cy);
  if (!strands.length && !grid) return noCourse(S);
  const out = emptyCourse(S);
  const { kind, level, depth, gorge, shore, current } = out;
  const seed = sheet.seed;
  const ground = (c: number, r: number): number => {
    const g = input.ground(c, r);
    return Number.isFinite(g) ? g : sheet.sea;
  };
  const ring = (c: number, r: number): boolean => c === 0 || r === 0 || c === S - 1 || r === S - 1;

  // --- The lakes: the tiles of their cells under their level, joined through the middles of their cells.
  const side = per + 2;
  const lakeAt = (gx: number, gy: number): number => (grid ? grid[(gy + 1) * side + gx + 1] : -1);
  if (grid) {
    // The middle of a cell: the tile its sample reads, where the line of a river that ends in it arrives.
    const mid = Math.floor(cell / 2);
    // The tiles a lake may take, and those it always has (its spine); it keeps the first that are joined to the second by their sides.
    const may = new Uint8Array(S * S);
    const spine: number[] = [];
    for (let gy = 0; gy < per; gy++)
      for (let gx = 0; gx < per; gx++) {
        const id = lakeAt(gx, gy);
        if (id < 0) continue;
        const lake = sheet.lakes[id];
        const same = (dx: number, dy: number): boolean => lakeAt(gx + dx, gy + dy) === id;
        const west = same(-1, 0), east = same(1, 0), north = same(0, -1), south = same(0, 1);
        const nw = same(-1, -1), ne = same(1, -1), sw = same(-1, 1), se = same(1, 1);
        for (let ly = 0; ly < cell; ly++)
          for (let lx = 0; lx < cell; lx++) {
            const c = gx * cell + lx, r = gy * cell + ly;
            const rx = cell - 1 - lx, ry = cell - 1 - ly;
            shore[r * S + c] = lake.level;
            // How many tiles lie between this one and the nearest cell around that is not the lake's: none in the row beside it.
            let d = Infinity;
            if (!west) d = Math.min(d, lx);
            if (!east) d = Math.min(d, rx);
            if (!north) d = Math.min(d, ly);
            if (!south) d = Math.min(d, ry);
            if (!nw) d = Math.min(d, Math.hypot(lx, ly));
            if (!ne) d = Math.min(d, Math.hypot(rx, ly));
            if (!sw) d = Math.min(d, Math.hypot(lx, ry));
            if (!se) d = Math.min(d, Math.hypot(rx, ry));
            // The middle of the cell and its arms toward the lake's cells beside it are always water: the lake is one body.
            const core = (lx === mid && ly === mid) || (ly === mid && ((west && lx < mid) || (east && lx > mid))) || (lx === mid && ((north && ly < mid) || (south && ly > mid)));
            const land = ground(c, r);
            const low = lake.dug ? d >= 1 + SHORE_WANDER * valueNoise(seed, (cx * S + c) / SHORE_WAVE, (cy * S + r) / SHORE_WAVE, 7101) : land < lake.level;
            if (!core && !(d >= 1 && low)) continue;
            const i = r * S + c;
            may[i] = 1;
            if (core) spine.push(i);
            level[i] = lake.level;
            // Its bed: the hollow's own where it is deep, and never a film of water: deeper a tile from the shore, the same from both
            // sides of a border (the distance is the cells', not the place's).
            const bowl = LAKE_SHORE + Math.floor(Math.min(d, cell));
            depth[i] = Math.min(LAKE_DEEP, lake.dug ? Math.max(1, Math.min(lake.depth + 1, bowl)) : Math.max(lake.level - land, bowl));
          }
      }
    // From the spine out, by the sides, through the tiles of the same lake: a low tile the spine does not reach is no pool of its own.
    for (const i of spine) kind[i] = LAKE;
    for (let q = 0; q < spine.length; q++) {
      const i = spine[q], c = i % S, r = (i - c) / S;
      for (const n of [c > 0 ? i - 1 : -1, c < S - 1 ? i + 1 : -1, r > 0 ? i - S : -1, r < S - 1 ? i + S : -1]) {
        if (n < 0 || !may[n] || kind[n] === LAKE || shore[n] !== shore[i] || lakeAt(Math.floor((n % S) / cell), Math.floor(Math.floor(n / S) / cell)) !== lakeAt(Math.floor(c / cell), Math.floor(r / cell))) continue;
        kind[n] = LAKE;
        spine.push(n);
      }
    }
    for (let i = 0; i < S * S; i++)
      if (may[i] && kind[i] !== LAKE) {
        level[i] = NO_LEVEL;
        depth[i] = 0;
      }
  }

  // --- The strands: where each crosses the sides (its fronts), its line through the middles of its cells, its tiles.
  /** The front of the link between a node of the place and one beyond a side: the side, its first tile along it, its width, its level. */
  const frontOf = (inside: StrandNode, beyond: StrandNode, upstream: StrandNode): { side: Side; at: number; width: number; level: number } | undefined => {
    const s = sideOfCell(beyond.x, beyond.y, per);
    if (s === undefined) return undefined;
    const width = Math.max(1, Math.min(Math.round(upstream.width), S));
    // An old river of the seen land (T704) crosses where its water left the seen place, on the gate too: the seen side is water there.
    const old = beyond.at ?? inside.at;
    const centre = old !== undefined ? old + 0.5 : crossingCentre(s < 2, inside.x, inside.y, beyond.x, beyond.y, cell);
    return { side: s, at: frontAt(centre, width, S, old !== undefined ? undefined : gateAlong(input.gates, s, S), old !== undefined), width, level: upstream.level };
  };
  /** The middle of a front on the border, and the middle of the tiles just inside it. */
  const frontPoints = (fr: { side: Side; at: number; width: number }): [[number, number], [number, number]] => {
    const mid = fr.at + fr.width / 2;
    return fr.side === 0 ? [[0.5, mid], [1.5, mid]] : fr.side === 1 ? [[S - 0.5, mid], [S - 1.5, mid]] : fr.side === 2 ? [[mid, 0.5], [mid, 1.5]] : [[mid, S - 0.5], [mid, S - 1.5]];
  };
  /** The tiles of a front on the border and the tiles just inside them: water (or a dry bed), each row at its level. */
  const layFront = (fr: { side: Side; at: number; width: number }, what: number, onBorder: number, inside: number, deep: number, walls: boolean, speed: number, inward: boolean): void => {
    // Across the side the water goes in, or out: straight, as the line enters and leaves a front.
    const k0 = inward ? speed : -speed;
    const vx = fr.side === 0 ? k0 : fr.side === 1 ? -k0 : 0, vy = fr.side === 2 ? k0 : fr.side === 3 ? -k0 : 0;
    for (let k = 0; k < fr.width; k++) {
      const a = fr.at + k;
      if (a < 0 || a >= S) continue;
      const tiles: Array<[number, number]> = fr.side === 0 ? [[0, a], [1, a]] : fr.side === 1 ? [[S - 1, a], [S - 2, a]] : fr.side === 2 ? [[a, 0], [a, 1]] : [[a, S - 1], [a, S - 2]];
      put(tiles[0][0], tiles[0][1], what, onBorder, deep, walls, vx, vy);
      put(tiles[1][0], tiles[1][1], what, inside, deep, walls, vx, vy);
    }
  };
  /** A tile takes a water: a lake keeps its own; of two rivers the lower keeps it; a dry bed lies only on the land. */
  const put = (c: number, r: number, what: number, lv: number, deep: number, walls: boolean, vx = 0, vy = 0): void => {
    const i = r * S + c;
    if (kind[i] === LAKE) return;
    if (what === DRY) {
      if (kind[i] === LAND) {
        kind[i] = DRY;
        level[i] = lv;
      }
      return;
    }
    if (isWater(kind[i]) && level[i] <= lv) return;
    kind[i] = kind[i] === SPRING ? SPRING : what;
    level[i] = lv;
    depth[i] = Math.max(1, deep);
    gorge[i] = walls ? 1 : 0;
    current[2 * i] = what === DRY ? 0 : vx;
    current[2 * i + 1] = what === DRY ? 0 : vy;
  };

  // The cells of the place where a water joins another or leaves it (a confluence, the fork of a delta, the start of a dry bed): the
  // meander of whatever runs there fades to nothing, so that the two meet where the sheet says.
  const pinned = new Set<number>();
  for (const st of strands) for (const v of st.nodes) if (v.own && (v.role === 'river' || v.role === 'source')) pinned.add(v.x + v.y * per);
  // And beside a lake: a river that runs along one keeps to the middles of its own cells.
  const byLake = (v: StrandNode): boolean => {
    if (!grid) return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (v.x + dx >= -1 && v.y + dy >= -1 && v.x + dx <= per && v.y + dy <= per && lakeAt(v.x + dx, v.y + dy) >= 0) return true;
    return false;
  };

  const run = (st: WaterStrand, nodes: readonly StrandNode[], spring: boolean): void => {
    const what = st.kind === 'dry' ? DRY : st.kind === 'delta' ? DELTA : RIVER;
    const m = nodes.length - 1;
    const centre = (v: StrandNode): [number, number] => [(v.x + 0.5) * cell, (v.y + 0.5) * cell];
    const deepOf = (v: StrandNode): number => riverDepth(v.width);
    // The speed of the water along a link (T705): its width and the levels it drops to the next cell.
    const speedOf = (li: number): number => (what === DRY ? 0 : riverCurrent(nodes[li].width, nodes[li].level - nodes[Math.min(m, li + 1)].level));
    if (m === 0) {
      // A water of one cell: a pool at its middle.
      if (!nodes[0].own) return;
      const [x, y] = centre(nodes[0]);
      const c = Math.min(S - 2, Math.max(1, Math.floor(x))), r = Math.min(S - 2, Math.max(1, Math.floor(y)));
      put(c, r, spring && what === RIVER ? SPRING : what, nodes[0].level, deepOf(nodes[0]), nodes[0].cut > STEP);
      if (spring && what === RIVER && isWater(kind[r * S + c])) kind[r * S + c] = SPRING;
      return;
    }
    const first = nodes[0].own ? undefined : frontOf(nodes[1], nodes[0], nodes[0]);
    const last = nodes[m].own ? undefined : frontOf(nodes[m - 1], nodes[m], nodes[m - 1]);
    // A strand that only touches the place from beyond a side it does not cross has nothing to draw here.
    if ((!nodes[0].own && !first) || (!nodes[m].own && !last)) return;
    // Where it leaves, the water keeps the level of its last cell to the side (every tile of that cell lies no lower than its water).
    if (last) layFront(last, what, nodes[m - 1].level, nodes[m - 1].level, deepOf(nodes[m - 1]), nodes[m - 1].cut > STEP, speedOf(m - 1), false);

    // The knots of the line: the middle of the tiles inside a front, the middles of the cells; and the link each stretch between two is of.
    const knots: Array<{ x: number; y: number; node: number }> = [];
    if (first) {
      const [, inner] = frontPoints(first);
      knots.push({ x: inner[0], y: inner[1], node: 0 });
    }
    for (let k = 0; k <= m; k++) if (nodes[k].own) knots.push({ x: centre(nodes[k])[0], y: centre(nodes[k])[1], node: k });
    if (last) {
      const [, inner] = frontPoints(last);
      knots.push({ x: inner[0], y: inner[1], node: m });
    }
    // Before the first knot and after the last, what the line comes from and goes on to: the front on the border, or nothing (it ends there).
    const before = first ? frontPoints(first)[0] : [knots[0].x, knots[0].y];
    const after = last ? frontPoints(last)[0] : [knots[knots.length - 1].x, knots[knots.length - 1].y];
    // The link a stretch between two knots is of: from the node of its first knot, but for the stretch that leaves by a front.
    const linkOf = (k: number): number => Math.min(m - 1, knots[k].node === m ? m - 1 : knots[k].node);

    // Where along the line the meander is nothing: its ends, the knots where another water joins or leaves, the knots of a link that falls.
    const arc: number[] = [0];
    for (let k = 1; k < knots.length; k++) arc.push(arc[k - 1] + Math.hypot(knots[k].x - knots[k - 1].x, knots[k].y - knots[k - 1].y));
    const total = arc[arc.length - 1];
    const still: number[] = [0, total];
    knots.forEach((kn, k) => {
      const v = nodes[kn.node];
      const falls = (a: number): boolean => a >= 0 && a < m && nodes[a].level - nodes[a + 1].level > STEP;
      if ((v.own && pinned.has(v.x + v.y * per)) || byLake(v) || falls(kn.node) || falls(kn.node - 1)) still.push(arc[k]);
    });
    const wide = sheet.premises.meander;
    const phase = (hash32(seed, st.river, cx, cy, 7103) / 4294967296) * Math.PI * 2;
    const wave = MEANDER_CELLS * cell;

    // The readings along the line: Catmull-Rom through the knots, bent by the meander, kept on the tiles inside the border.
    const samples: Sample[] = [];
    const at = (k: number): [number, number] => (k < 0 ? (before as [number, number]) : k >= knots.length ? (after as [number, number]) : [knots[k].x, knots[k].y]);
    for (let k = 0; k + 1 < knots.length; k++) {
      const p0 = at(k - 1), p1 = at(k), p2 = at(k + 1), p3 = at(k + 2);
      const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      const steps = Math.max(1, Math.ceil(len / COURSE_STEP));
      const li = linkOf(k);
      const a = nodes[li];
      const amp = what === DRY ? 0 : Math.min(wide, 0.4 + 0.3 * a.width);
      for (let s = k === 0 ? 0 : 1; s <= steps; s++) {
        const t = s / steps, t2 = t * t, t3 = t2 * t;
        const x = 0.5 * (2 * p1[0] + (p2[0] - p0[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (3 * p1[0] - p0[0] - 3 * p2[0] + p3[0]) * t3);
        const y = 0.5 * (2 * p1[1] + (p2[1] - p0[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * t3);
        const along = arc[k] + len * t;
        let fade = 1;
        for (const z of still) fade = Math.min(fade, Math.abs(along - z) / MEANDER_FADE);
        const off = amp > 0 && len > 0 ? amp * fade * Math.sin((along / wave) * Math.PI * 2 + phase) : 0;
        // Across the line: the turn of its tangent, which goes on unbroken from a stretch to the next.
        const tx = 0.5 * (p2[0] - p0[0] + 2 * (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t + 3 * (3 * p1[0] - p0[0] - 3 * p2[0] + p3[0]) * t2);
        const ty = 0.5 * (p2[1] - p0[1] + 2 * (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t + 3 * (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * t2);
        const tl = Math.hypot(tx, ty);
        const nx = tl > 1e-6 ? -ty / tl : 0, ny = tl > 1e-6 ? tx / tl : 0;
        const v = tl > 1e-6 ? speedOf(li) / tl : 0;
        samples.push({ x: Math.min(S - 1.001, Math.max(1, x + nx * off)), y: Math.min(S - 1.001, Math.max(1, y + ny * off)), link: li, level: a.level, width: a.width, gorge: a.cut > STEP, vx: tx * v, vy: ty * v });
      }
    }

    // The level of the water along each link: its first cell's, then its second's from where the land drops (the two levels that fit
    // the land under the line best). A link that leaves by a front keeps its first cell's to the side (the land of that cell lies no
    // lower); one that comes in has the front's level until the land of this place drops, from the tile of the border itself: where the
    // cliff is the side, the fall is on the side.
    let onBorder = first ? nodes[0].level : 0;
    for (let li = 0; li < m; li++) {
      const a = nodes[li], b = nodes[li + 1];
      const lo = Math.min(a.level, b.level);
      const mine = samples.filter((sp) => sp.link === li);
      if (!mine.length) continue;
      if (!b.own && sideOfCell(b.x, b.y, per) !== undefined) continue;
      if (a.level <= lo) continue;
      // The reading on the border, before the first of a link that comes in.
      const edge: Sample[] = [];
      if (li === 0 && first) {
        const [on] = frontPoints(first);
        edge.push({ x: on[0], y: on[1], link: 0, level: a.level, width: a.width, gorge: a.cut > STEP, vx: 0, vy: 0 });
        mine.unshift(edge[0]);
      }
      const g = mine.map((sp) => ground(Math.floor(sp.x), Math.floor(sp.y)));
      // cost(s): the readings before s at the level of a, from s on at the level of b.
      let after2 = 0;
      for (const v of g) after2 += Math.abs(v - lo);
      let best = 0, bestCost = after2, cost = after2;
      for (let s = 1; s <= mine.length; s++) {
        cost += Math.abs(g[s - 1] - a.level) - Math.abs(g[s - 1] - lo);
        if (cost < bestCost) [best, bestCost] = [s, cost];
      }
      for (let s = best; s < mine.length; s++) {
        mine[s].level = lo;
        mine[s].gorge = b.cut > STEP;
      }
      if (edge.length) onBorder = edge[0].level;
    }
    if (first) layFront(first, what, onBorder, samples[0].level, deepOf(nodes[0]), samples[0].gorge, speedOf(0), true);

    // The tiles: under every reading its own, joined to the one before by a side, and around it the tiles within half the width.
    let pc = -1, pr = -1;
    const lay = (c: number, r: number, sp: Sample): void => put(c, r, what, sp.level, riverDepth(sp.width), sp.gorge, sp.vx, sp.vy);
    for (const sp of samples) {
      const c = Math.floor(sp.x), r = Math.floor(sp.y);
      // From the tile of the reading before to this one by their sides: corner to corner the water goes round by the lower of the two
      // tiles between (never one of the border).
      for (let guard = 0; pc >= 0 && (pc !== c || pr !== r) && guard < 4 * S; guard++) {
        const sx = Math.sign(c - pc), sy = Math.sign(r - pr);
        if (sx && sy) {
          const byX = !ring(pc + sx, pr), byY = !ring(pc, pr + sy);
          if (byX && (!byY || ground(pc + sx, pr) <= ground(pc, pr + sy))) pc += sx;
          else pr += sy;
        } else if (sx) pc += sx;
        else pr += sy;
        if (pc !== c || pr !== r) lay(pc, pr, sp);
      }
      lay(c, r, sp);
      [pc, pr] = [c, r];
      const R = sp.width / 2;
      if (R > 0.5)
        for (let ty = Math.floor(sp.y - R); ty <= Math.floor(sp.y + R); ty++)
          for (let tx = Math.floor(sp.x - R); tx <= Math.floor(sp.x + R); tx++) {
            if (tx < 1 || ty < 1 || tx > S - 2 || ty > S - 2 || input.clear?.(tx, ty)) continue;
            const dx = tx + 0.5 - sp.x, dy = ty + 0.5 - sp.y;
            if (dx * dx + dy * dy <= R * R) lay(tx, ty, sp);
          }
    }
    if (spring && what === RIVER && nodes[0].own) {
      const [x, y] = centre(nodes[0]);
      const i = Math.min(S - 2, Math.max(1, Math.floor(y))) * S + Math.min(S - 2, Math.max(1, Math.floor(x)));
      if (isWater(kind[i]) && kind[i] !== LAKE) kind[i] = SPRING;
    }
  };

  // The waters first, the dry beds after (a bed lies only where no water does); each strand split where it leaves the place and comes back.
  for (const pass of [false, true])
    for (const st of strands) {
      if ((st.kind === 'dry') !== pass) continue;
      let from = 0;
      for (let k = 1; k < st.nodes.length - 1; k++)
        if (!st.nodes[k].own) {
          run(st, st.nodes.slice(from, k + 1), st.spring && from === 0);
          from = k;
        }
      run(st, st.nodes.slice(from), st.spring && from === 0);
    }
  let wet = 0;
  for (let i = 0; i < S * S; i++) {
    if (isWater(kind[i])) wet++;
    // A lake and a spring are still (T705): only what runs has a current.
    if (kind[i] !== RIVER && kind[i] !== DELTA) current[2 * i] = current[2 * i + 1] = 0;
  }
  out.wet = wet;
  return out;
}

// --- The banks -------------------------------------------------------------------------------------------------------------------------

/** How far from the water the land of the hills is raised to it, two levels lower a tile (tiles): the levee. */
export const LEVEE_REACH = 4;

/**
 * The levee of a place of the hills (T702): for every tile of its land, the level it is raised to so that no water of the hydrography
 * lies over the land beside it and the land still climbs two levels a tile at most (`NO_LEVEL` where it is not raised): beside a water
 * its level, a tile farther two levels less, as far as `LEVEE_REACH`. `water(c, r)`, the level of the water of a tile of the place or of
 * those around it (in tiles of the place: negative, or beyond its side, for the places around), `NO_LEVEL` where there is none.
 */
export function leveeOf(S: number, water: (c: number, r: number) => number): Int16Array | undefined {
  const R = LEVEE_REACH, W = S + 2 * R;
  const a = new Int16Array(W * W).fill(NO_LEVEL);
  let any = false;
  for (let r = 0; r < W; r++)
    for (let c = 0; c < W; c++) {
      const lv = water(c - R, r - R);
      if (lv === NO_LEVEL) continue;
      // The water itself stands two levels over what it asks of the tile beside it, so that the tile beside it is asked its level.
      a[r * W + c] = lv + 2;
      any = true;
    }
  if (!any) return undefined;
  for (let pass = 0; pass < R; pass++) {
    const b = Int16Array.from(a);
    for (let r = 0; r < W; r++)
      for (let c = 0; c < W; c++) {
        let best: number = a[r * W + c];
        if (c > 0 && a[r * W + c - 1] - 2 > best) best = a[r * W + c - 1] - 2;
        if (c < W - 1 && a[r * W + c + 1] - 2 > best) best = a[r * W + c + 1] - 2;
        if (r > 0 && a[(r - 1) * W + c] - 2 > best) best = a[(r - 1) * W + c] - 2;
        if (r < W - 1 && a[(r + 1) * W + c] - 2 > best) best = a[(r + 1) * W + c] - 2;
        b[r * W + c] = best;
      }
    a.set(b);
  }
  const out = new Int16Array(S * S).fill(NO_LEVEL);
  for (let r = 0; r < S; r++) for (let c = 0; c < S; c++) out[r * S + c] = a[(r + R) * W + c + R];
  return out;
}

/** A place's relief with its course laid: the levels, the bed under the water, and where the water is the hydrography's. */
export interface CourseRelief {
  levels: Int16Array;
  bed: Int16Array;
  /** 1 where the water of the tile is the hydrography's: it lies at its level, whatever lies around it. */
  flow: Uint8Array;
}

/**
 * The course of a place laid on its true relief (T702): the tiles of its water at their level with their bed under it (but where the land
 * is already the sea's, which keeps its tile), and its banks, laid on the place's own tiles alone: the land beside a water is never lower
 * than it (the levee), and where it stood more than a step over it, it comes down to a step over it (the valley: a shelf to climb out
 * onto), but along a gorge, whose walls stay. A frozen river is ice at its level: land, no water. `levels` and `bed` as the generator
 * gives them (the kernel's islands laid); `sea` the level of the sea in them.
 */
export function courseRelief(levels: Int16Array, bed: Int16Array, course: PlaceCourse, sea: number, frozen = false): CourseRelief {
  const S = course.size, A = S * S;
  const flow = new Uint8Array(A);
  if (!course.wet && !course.shore.some((v) => v !== NO_LEVEL)) return { levels, bed, flow };
  const outL = Int16Array.from(levels), outB = Int16Array.from(bed);
  /** The level of the hydrography's water (or ice) on a tile; `NO_LEVEL` on the land and where the sea keeps the tile. */
  const laid = new Int16Array(A).fill(NO_LEVEL);
  for (let i = 0; i < A; i++) {
    if (!isWater(course.kind[i])) continue;
    // The open sea and the shallows at its level keep their tiles: a river that reaches them has arrived.
    if (levels[i] < sea || (levels[i] <= sea && bed[i] < levels[i])) continue;
    laid[i] = course.level[i];
    outL[i] = course.level[i];
    outB[i] = frozen ? course.level[i] : Math.max(-32, course.level[i] - Math.max(1, course.depth[i]));
    if (!frozen) flow[i] = 1;
  }
  for (let i = 0; i < A; i++) {
    if (laid[i] !== NO_LEVEL) continue;
    const c = i % S, r = (i - c) / S;
    let hi = NO_LEVEL as number, shelf = Infinity;
    for (const n of [c > 0 ? i - 1 : -1, c < S - 1 ? i + 1 : -1, r > 0 ? i - S : -1, r < S - 1 ? i + S : -1]) {
      if (n < 0 || laid[n] === NO_LEVEL) continue;
      if (laid[n] > hi) hi = laid[n];
      if (!course.gorge[n] && laid[n] + STEP < shelf) shelf = laid[n] + STEP;
    }
    // The land left in the cells of a lake never lies under it.
    if (course.shore[i] > hi) hi = course.shore[i];
    if (hi === NO_LEVEL) continue;
    // The sea's own tiles stay the sea's.
    if (levels[i] < sea || (levels[i] <= sea && bed[i] < levels[i])) continue;
    const v = Math.max(hi, Math.min(outL[i], shelf));
    if (v !== outL[i]) {
      outL[i] = v;
      outB[i] = v;
    }
  }
  return { levels: outL, bed: outB, flow };
}
