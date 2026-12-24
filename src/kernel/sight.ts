// The line of sight (T783, ADR-0433): what stops a straight line between two points of the world, at the height of the eyes. `world.los` and
// `world.cast` ask it once where a module asked `world.free` tile by tile, seventeen times dearer (docs/design/confine-kernel-universo.md § 5.11).
//
// The line goes tile by tile (the terrain, the decks and the bores of the nets) and then voxel by voxel through the forms it met: over a low
// wall, through a window, under a bridge, through a door that is open. Both ends stand on their ground, so on a slope it goes along the slope and a
// crest hides what is behind it.
//
// Pure: the world is given (`SightWorld`), the kernel makes it.

/** How high over the feet the line goes, in tiles: the head (`CAMERA_AIM`), under the top of what stops a body (0.7). */
export const SIGHT_HEIGHT = 0.6;
/** How high what grows or stands on a solid tile is taken to be (a wood, a rock, a wall), in tiles: from higher up one sees over it. */
export const TILE_TALL = 2;
/** How far from an obstacle the line stops, in tiles: the point given is always one in the open. */
const SHORT = 0.02;
/** Two sides of a tile met this close together (of the length of the line) are its corner. */
const CORNER = 1e-9;
/** The samples of a line within a voxel, at least two: none thinner than a voxel is stepped over. */
const PER_VOXEL = 2;
/** The samples a tile is looked at under the ground with, where a form has dug it. */
const PER_TILE = 16;

/** What a tile is to a line: heights in tiles, of the world. */
export interface SightTile {
  ground: number;
  /** The top of what stands on it and stops the line (a solid terrain, a thing without a form), when there is any; `id`, the thing. */
  top?: number;
  id?: number;
  /** The slab of a deck over it: its underside and its walkway; `pillar`, the tile under it is a pillar's. */
  deck?: readonly [number, number];
  pillar?: boolean;
  /** The bores under it: the floor and the vault of each. */
  bores?: ReadonlyArray<readonly [number, number]>;
}

/** A form as a line meets it: what `Form` and its ground say (forms.ts), with where it stands. */
export interface SightForm {
  id: number;
  x: number;
  y: number;
  yaw: number;
  /** The height of the world its ground is at. */
  stand: number;
  /** Voxels a tile, voxels under the ground, columns east and south. */
  vpt: number;
  base: number;
  X: number;
  Y: number;
  /** The runs of solid of every column: from `base` up to under `z` (voxels). */
  levels: { start: ArrayLike<number>; z: ArrayLike<number>; base: ArrayLike<number> };
  /** The columns dug under the ground. */
  hole?: ArrayLike<number>;
}

export interface SightWorld {
  /** Undefined where no place is loaded. */
  tile(col: number, row: number): SightTile | undefined;
  /** The forms whose footprint may reach a tile; the same object for the same form at every tile. */
  forms(col: number, row: number): readonly SightForm[];
}

export interface SightEnd {
  x: number;
  y: number;
  /** The height of the line there: the feet and `SIGHT_HEIGHT`. */
  z: number;
}

export interface Seen {
  /** Where the line stops, from 0 (its start) to 1 (its end, reached). */
  at: number;
  hit?: 'ground' | 'thing' | 'edge';
  id?: number;
  /** The tiles it crossed: what it cost. */
  tiles: number;
}

/**
 * How far a line goes from `a` to `b`: to its end, or to just before the first thing that stops it. The things in `through` do not (one of
 * them stands at an end: it does not hide itself).
 */
export function sightLine(w: SightWorld, a: SightEnd, b: SightEnd, through?: ReadonlySet<number>): Seen {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const length = Math.hypot(dx, dy);
  const back = length > 0 ? SHORT / length : 0;
  const z = (t: number) => a.z + dz * t;
  let col = Math.floor(a.x), row = Math.floor(a.y);
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
  // The next side of a tile the line meets, east or west and north or south, and how far apart they are (Amanatides and Woo).
  const everyX = dx ? Math.abs(1 / dx) : Infinity, everyY = dy ? Math.abs(1 / dy) : Infinity;
  let nextX = dx ? (dx > 0 ? col + 1 - a.x : a.x - col) * everyX : Infinity;
  let nextY = dy ? (dy > 0 ? row + 1 - a.y : a.y - row) * everyY : Infinity;
  const met = new Set<SightForm>();
  let stop: Seen = { at: 1, tiles: 0 };
  let tiles = 0;
  for (let t0 = 0; ; ) {
    tiles++;
    const t1 = Math.min(1, nextX, nextY);
    const forms = w.forms(col, row);
    for (const f of forms) if (!through?.has(f.id)) met.add(f);
    const hit = inTile(w.tile(col, row), forms, t0, t1);
    if (hit) {
      stop = { ...hit, at: Math.max(0, hit.at - back), tiles };
      break;
    }
    if (t1 >= 1) break;
    if (Math.abs(nextX - nextY) < CORNER) {
      // Across a corner: one wall beside it is grazed, two leave no way between them (a line sees the same from its two ends).
      const beside = inTile(w.tile(col + sx, row), w.forms(col + sx, row), t1, t1);
      if (beside && inTile(w.tile(col, row + sy), w.forms(col, row + sy), t1, t1)) {
        stop = { ...beside, at: Math.max(0, beside.at - back), tiles };
        break;
      }
      (col += sx), (nextX += everyX), (row += sy), (nextY += everyY);
    } else if (nextX < nextY) (col += sx), (nextX += everyX);
    else (row += sy), (nextY += everyY);
    t0 = t1;
  }
  for (const f of met) {
    const hit = inForm(f, stop.at);
    if (hit !== undefined && hit < stop.at) stop = { at: hit, hit: 'thing', id: f.id, tiles };
  }
  stop.tiles = tiles;
  return stop;

  /** Where the terrain of a tile stops the line between two of its points; `at` is where it meets it. */
  function inTile(tile: SightTile | undefined, forms: readonly SightForm[], t0: number, t1: number): Omit<Seen, 'tiles'> | undefined {
    if (!tile) return { at: t0, hit: 'edge' };
    const z0 = z(t0), z1 = z(t1), low = Math.min(z0, z1), high = Math.max(z0, z1);
    /** Where the line comes to a height it is not at yet. */
    const comesTo = (h: number) => (z0 === z1 ? t0 : Math.min(t1, Math.max(t0, t0 + ((h - z0) / (z1 - z0)) * (t1 - t0))));
    if (low < tile.ground - 1e-9) {
      const under = z0 < tile.ground ? t0 : comesTo(tile.ground);
      // Under the ground: along a bore, or where a form has dug and its voxels say what stops it.
      if (tile.bores?.some(([floor, vault]) => low >= floor - 1e-9 && high <= vault)) return undefined;
      const n = Math.max(1, Math.ceil((t1 - under) * length * PER_TILE));
      for (let k = 0; k <= n; k++) {
        const t = under + ((t1 - under) * k) / n;
        if (z(t) < tile.ground - 1e-9 && !dug(forms, a.x + dx * t, a.y + dy * t)) return { at: t, hit: 'ground' };
      }
      return undefined;
    }
    if (tile.deck) {
      const [under, walk] = tile.deck;
      // On the deck, over it: what is on the ground under it does not count.
      if (low >= walk) return undefined;
      if (high > under) return { at: z0 >= walk ? comesTo(walk) : z0 > under ? t0 : comesTo(under), hit: 'ground' };
      if (tile.pillar) return { at: t0, hit: 'ground' };
    }
    if (tile.top !== undefined && low < tile.top && !(tile.id !== undefined && through?.has(tile.id))) return { at: z0 < tile.top ? t0 : comesTo(tile.top), ...(tile.id !== undefined ? { hit: 'thing', id: tile.id } : { hit: 'ground' }) };
    return undefined;
  }

  /** Where the voxels of a form stop the line before `end`: the last sample in the open before the solid. */
  function inForm(f: SightForm, end: number): number | undefined {
    const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
    // The line in the grid of the form: `toLocal` (forms.ts), in voxels from its corner.
    const px = ((a.x - f.x) * c - (a.y - f.y) * s) * f.vpt + f.X / 2, py = ((a.x - f.x) * s + (a.y - f.y) * c) * f.vpt + f.Y / 2;
    const vx = (dx * c - dy * s) * f.vpt, vy = (dx * s + dy * c) * f.vpt;
    // The part of it over the grid.
    let from = 0, to = end;
    for (const [p, v, size] of [[px, vx, f.X], [py, vy, f.Y]] as const) {
      if (!v) {
        if (p < 0 || p >= size) return undefined;
        continue;
      }
      const u = -p / v, o = (size - p) / v;
      from = Math.max(from, Math.min(u, o));
      to = Math.min(to, Math.max(u, o));
    }
    if (from > to) return undefined;
    const { start, z: tops, base } = f.levels;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(vx), Math.abs(vy)) * (to - from) * PER_VOXEL));
    let open = from;
    for (let k = 0; k <= n; k++) {
      const t = from + ((to - from) * k) / n;
      const x = Math.floor(px + vx * t), y = Math.floor(py + vy * t);
      if (x >= 0 && y >= 0 && x < f.X && y < f.Y) {
        const i = x + y * f.X, h = (z(t) - f.stand) * f.vpt + f.base;
        for (let l = start[i]; l < start[i + 1]; l++) if (base[l] <= h && h < tops[l]) return k ? open : Math.max(0, from - back);
      }
      open = t;
    }
    return undefined;
  }

  /** Whether a form has dug the column at a point. */
  function dug(forms: readonly SightForm[], x: number, y: number): boolean {
    for (const f of forms) {
      if (!f.hole) continue;
      const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
      const vx = Math.floor(((x - f.x) * c - (y - f.y) * s) * f.vpt + f.X / 2), vy = Math.floor(((x - f.x) * s + (y - f.y) * c) * f.vpt + f.Y / 2);
      if (vx >= 0 && vy >= 0 && vx < f.X && vy < f.Y && f.hole[vx + vy * f.X]) return true;
    }
    return false;
  }
}
