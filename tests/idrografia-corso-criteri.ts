// T702 (ADR-0372): the criteria of the course of the waters on the tiles, checked from outside the code that draws it (`course.ts`). A
// sheet's places are drawn one by one, each alone (as the kernel draws them, in whatever order), and laid side by side on one grid of tiles:
//   - no stub, no rise: from every tile of water a way goes down, by tiles of water side by side at levels that never rise, to where
//     the water arrives (the sea, the side of the sheet, a lake that does not spill, where a river dries);
//   - the fronts: the tiles of a river on the border of a place are those of its fronts, and across a side the water lies at one level;
//   - a lake's water has only tiles of its own cells beside it.
import { DRY, LAKE, LAND, NO_LEVEL, isWater, placeCourse, type PlaceCourse } from '../src/kernel/course';
import { SHEET_PLACES, frameOf, placeWater, type HydroSamples, type HydroSheet } from '../src/kernel/hydro';

/** The tiles of a whole sheet, its places drawn one by one in the order given. */
export interface SheetTiles {
  /** Tiles a side. */
  W: number;
  kind: Uint8Array;
  level: Int16Array;
  gorge: Uint8Array;
  depth: Uint8Array;
  shore: Int16Array;
  /** The courses of its places, by `lx + ly * SHEET_PLACES`. */
  courses: Array<PlaceCourse | undefined>;
}

/** The gates of a place as the layout draws them, from the edge alone (as `gatesOf` of the criteria of the sheet). */
export function gatesOf(cx: number, cy: number, S: number): number[] {
  const along = (a: number, b: number, c: number) => 2 + ((Math.abs(a * 73856093) ^ Math.abs(b * 19349663) ^ (c * 83492791)) % (S - 4));
  return [along(cx, cy, 1) * S, along(cx + 1, cy, 1) * S + S - 1, along(cx, cy, 2), (S - 1) * S + along(cx, cy + 1, 2)];
}

/**
 * Every place of a sheet drawn alone and laid on one grid. `ground(x, y)`, the land of a tile of the band; `order`, the places in the
 * order they are drawn (all of them, row by row, if not said); `gated`, whether the fronts keep off the gates.
 */
export function tilesOf(sheet: HydroSheet, ground: (x: number, y: number) => number, order?: ReadonlyArray<readonly [number, number]>, gated = true): SheetTiles {
  const f = frameOf(sheet);
  const S = f.place, W = SHEET_PLACES * S;
  const out: SheetTiles = { W, kind: new Uint8Array(W * W), level: new Int16Array(W * W).fill(NO_LEVEL), gorge: new Uint8Array(W * W), depth: new Uint8Array(W * W), shore: new Int16Array(W * W).fill(NO_LEVEL), courses: new Array(SHEET_PLACES * SHEET_PLACES).fill(undefined) };
  const all: Array<readonly [number, number]> = [];
  if (!order) for (let ly = 0; ly < SHEET_PLACES; ly++) for (let lx = 0; lx < SHEET_PLACES; lx++) all.push([f.px0 + lx, f.py0 + ly]);
  for (const [cx, cy] of order ?? all) {
    const course = placeCourse({ sheet, cx, cy, ...(gated ? { gates: gatesOf(cx, cy, S) } : {}), ground: (c, r) => ground(cx * S + c, cy * S + r) });
    if (!course) continue;
    const lx = cx - f.px0, ly = cy - f.py0;
    out.courses[lx + ly * SHEET_PLACES] = course;
    for (let r = 0; r < S; r++)
      for (let c = 0; c < S; c++) {
        const i = r * S + c, g = (ly * S + r) * W + lx * S + c;
        out.kind[g] = course.kind[i];
        out.level[g] = course.level[i];
        out.gorge[g] = course.gorge[i];
        out.depth[g] = course.depth[i];
        out.shore[g] = course.shore[i];
      }
  }
  return out;
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/**
 * No stub, no rise: the tiles of water from which no way goes down to where the water arrives. From the tiles where it arrives (a tile
 * of water in a cell of the sea, on the side of the sheet, in a lake that does not spill, in the last cell of a river that dries) up
 * through the tiles of water side by side that lie no lower: what is not reached is water that goes nowhere. `samples` as the sheet was made with.
 */
export function stranded(sheet: HydroSheet, tiles: SheetTiles, samples: HydroSamples): string[] {
  const f = frameOf(sheet);
  const { W, kind, level } = tiles;
  const cell = f.cell, n = f.n;
  const cellOf = (t: number): number => Math.floor((t % W) / cell) + Math.floor(Math.floor(t / W) / cell) * n;
  const salt = new Set<number>();
  for (const lake of sheet.lakes) if (lake.terminal) for (const c of lake.cells) salt.add(c);
  const dries = new Set<number>();
  for (const rv of sheet.rivers) if (rv.end === 'dry') dries.add(rv.cells[rv.cells.length - 1]);
  const seen = new Uint8Array(W * W);
  const queue: number[] = [];
  for (let t = 0; t < W * W; t++) {
    if (!isWater(kind[t])) continue;
    const x = t % W, y = (t - x) / W;
    const c = cellOf(t);
    if (samples.sea[c] || salt.has(c) || dries.has(c) || x === 0 || y === 0 || x === W - 1 || y === W - 1) {
      seen[t] = 1;
      queue.push(t);
    }
  }
  for (let q = 0; q < queue.length; q++) {
    const t = queue[q], x = t % W, y = (t - x) / W;
    for (const [dx, dy] of DIRS) {
      const ux = x + dx, uy = y + dy;
      if (ux < 0 || uy < 0 || ux >= W || uy >= W) continue;
      const u = uy * W + ux;
      if (seen[u] || !isWater(kind[u]) || level[u] < level[t]) continue;
      seen[u] = 1;
      queue.push(u);
    }
  }
  const out: string[] = [];
  for (let t = 0; t < W * W && out.length < 12; t++)
    if (isWater(kind[t]) && !seen[t]) out.push(`la casella ${(t % W) + f.x0},${Math.floor(t / W) + f.y0} (livello ${level[t]}) non scende da nessuna parte`);
  return out;
}

/**
 * The fronts on the tiles: every tile of a river (or of a dry bed) on the border of a place lies in one of the place's fronts, every tile
 * of a front is water (or bed) at the front's level, and the tile across the side is the same water at the same level.
 */
export function frontTiles(sheet: HydroSheet, tiles: SheetTiles, gated = true): { fronts: number; wrong: string[] } {
  const f = frameOf(sheet);
  const S = f.place, { W, kind, level } = tiles;
  const wrong: string[] = [];
  let fronts = 0;
  const say = (s: string) => {
    if (wrong.length < 12) wrong.push(s);
  };
  for (let ly = 0; ly < SHEET_PLACES; ly++)
    for (let lx = 0; lx < SHEET_PLACES; lx++) {
      const cx = f.px0 + lx, cy = f.py0 + ly;
      const water = placeWater(sheet, cx, cy, gated ? gatesOf(cx, cy, S) : undefined)!;
      if (!tiles.courses[lx + ly * SHEET_PLACES]) continue;
      // What the fronts ask of each tile of the border: the lowest level of the fronts of water over it, or a dry bed's.
      const asked = new Map<number, { level: number; wet: boolean }>();
      for (const fr of water.fronts) {
        fronts++;
        for (let k = 0; k < fr.width; k++) {
          const a = fr.at + k;
          const [c, r] = fr.side === 0 ? [0, a] : fr.side === 1 ? [S - 1, a] : fr.side === 2 ? [a, 0] : [a, S - 1];
          const key = r * S + c;
          const was = asked.get(key);
          const wet = fr.kind !== 'dry';
          if (!was || (wet && (!was.wet || fr.level < was.level))) asked.set(key, { level: fr.level, wet });
        }
      }
      for (let r = 0; r < S; r++)
        for (let c = 0; c < S; c++) {
          if (c !== 0 && r !== 0 && c !== S - 1 && r !== S - 1) continue;
          const g = (ly * S + r) * W + lx * S + c;
          const want = asked.get(r * S + c);
          const k = kind[g];
          if (k === LAKE) continue;
          if (!want) {
            if (k !== LAND) say(`${cx},${cy}: la casella ${c},${r} dell'orlo è d'acqua fuori da un fronte`);
            continue;
          }
          if (want.wet ? !isWater(k) : k !== DRY && !isWater(k)) say(`${cx},${cy}: la casella ${c},${r} di un fronte non è d'acqua`);
          // Never over the level of its front (the cell upstream's): at it where the water leaves, at it or lower where it comes in.
          else if (want.wet && level[g] > want.level) say(`${cx},${cy}: la casella ${c},${r} del fronte è a ${level[g]}, sopra ${want.level}`);
          // Across the side: water too.
          const ax = lx * S + c + (c === 0 ? -1 : c === S - 1 ? 1 : 0), ay = ly * S + r + (c === 0 || c === S - 1 ? 0 : r === 0 ? -1 : 1);
          if (ax < 0 || ay < 0 || ax >= W || ay >= W) continue;
          const o = ay * W + ax;
          if (want.wet && !isWater(kind[o])) say(`${cx},${cy}: oltre il lato della casella ${c},${r} non c'è acqua`);
        }
    }
  return { fronts, wrong };
}

/** The water of a lake beside a tile that is not of the lake's own cells, and the tiles of a lake that are not at its level. */
export function lakeShores(sheet: HydroSheet, tiles: SheetTiles): string[] {
  const f = frameOf(sheet);
  const { W, kind, level } = tiles;
  const lakeOf = new Int32Array(f.n * f.n).fill(-1);
  sheet.lakes.forEach((lake, id) => lake.cells.forEach((c) => (lakeOf[c] = id)));
  const cellOf = (x: number, y: number): number => Math.floor(x / f.cell) + Math.floor(y / f.cell) * f.n;
  const out: string[] = [];
  for (let t = 0; t < W * W && out.length < 12; t++) {
    if (kind[t] !== LAKE) continue;
    const x = t % W, y = (t - x) / W;
    const id = lakeOf[cellOf(x, y)];
    if (id < 0) {
      out.push(`la casella ${x},${y} è di lago fuori dalle celle di un lago`);
      continue;
    }
    if (level[t] !== sheet.lakes[id].level) out.push(`la casella ${x},${y} del lago ${id} è a ${level[t]}, non a ${sheet.lakes[id].level}`);
    for (const [dx, dy] of DIRS) {
      const ux = x + dx, uy = y + dy;
      if (ux < 0 || uy < 0 || ux >= W || uy >= W) continue;
      if (lakeOf[cellOf(ux, uy)] !== id) out.push(`la casella ${x},${y} del lago ${id} tocca una cella che non è sua`);
    }
  }
  return out;
}

/**
 * How the water of the rivers lies on the land it was drawn on: how many tiles, how many stand over the land under them, and by how much
 * at most. `sea(x, y)`, the tiles the sea keeps (a river that reaches them has arrived: the kernel lays no water of its own there).
 */
export function overLand(tiles: SheetTiles, x0: number, y0: number, ground: (x: number, y: number) => number, sea?: (x: number, y: number) => boolean): { tiles: number; over: number; most: number; under: number; deepest: number; far: number } {
  const { W, kind, level } = tiles;
  let n = 0, over = 0, most = 0, under = 0, deepest = 0, far = 0;
  for (let t = 0; t < W * W; t++) {
    if (!isWater(kind[t]) || kind[t] === LAKE) continue;
    if (sea?.(x0 + (t % W), y0 + Math.floor(t / W))) continue;
    n++;
    const d = level[t] - ground(x0 + (t % W), y0 + Math.floor(t / W));
    if (d > 0) (over++, (most = Math.max(most, d)));
    if (d < 0) (under++, (deepest = Math.max(deepest, -d)));
    // More than a step over the land under it.
    if (d > 2) far++;
  }
  return { tiles: n, over, most, under, deepest, far };
}
