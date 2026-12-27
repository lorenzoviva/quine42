// What stands along the streets of a universe (T835, ADR-0456): the things its own list puts in the street (`world/props.json`, worldprops.ts) on the spots
// of the nets (netspots.ts), each as long as it is: a hydrant on its tile of the kerb, a bench over two, a billboard over three where the kerb goes on for
// three. Until here a street read from the list only its lamp. What the kernel makes work stands there too: the post of a crossroads (signposts.ts),
// the signal that says who goes, the sign over the mouth of an underground railway.
//
// The guarantees of the spots do not change: a thing is on the kerb tile of a sidewalk of two, its back to the carriageway, and what of it stops a body
// is no deeper than `KERB_DEPTH`, so a body and a half pass behind it (`SPOT_FREE`); every tile it takes is one of the kerb, none before a door.
//
// Nothing of it is written in the plan of a place: it is drawn from the seat, the seed and the list every time the place is laid, so a world already born has
// its streets furnished when its list comes, and the same in every order. What is taken or broken stays so by its origin (`streetOrigin`).
//
// Pure: what stands for a thing without a model of its own, the draw, where it stands on its kerb, where a post stands in a place without a crossing.

import { hash32 } from './rng';
import { SPOT_FREE, type SpotTile } from './netspots';
import type { NodeArm } from './worldnet';
import type { CrossingArms } from './netspots';
import type { PropSpot, WorldProp } from './worldprops';

/** The programs of the seed that stand for a street thing whose own model is not in the library yet (tools/generici/strada.ts), written by hand. */
export const STREET_STAND_INS = ['street-post', 'street-bench', 'street-rail', 'street-board', 'street-lamp', 'street-signpost', 'street-signal', 'street-mouth'] as const;

const FOR_SPOT: Readonly<Record<PropSpot, string>> = { 'road.sign': 'cartello', 'road.signpost': 'street-signpost', 'road.signal': 'street-signal', 'metro.sign': 'street-mouth' };

/** What stands for a thing meanwhile: by its spot, its class and its measure, never by its name. */
export function streetStandIn(t: Pick<WorldProp, 'class' | 'tiles' | 'light' | 'spot'>): string {
  if (t.spot) return FOR_SPOT[t.spot];
  if (t.class === 'tree' || t.class === 'bush') return t.class;
  const [w, d, h] = t.tiles;
  if (t.light && h >= 1.5) return 'street-lamp';
  if (w >= 2 && h >= 2) return 'street-board';
  if (w >= 1.5 && d <= 0.5) return 'street-rail';
  if (w >= 2 && h <= 1) return 'street-bench';
  return h >= 1.5 || w <= 0.5 ? 'street-post' : 'furniture';
}

/** How deep what stops a body of a thing on a kerb may be, in tiles, a hair off its edge: what leaves `SPOT_FREE` on a sidewalk of two. */
export const KERB_EDGE = 0.02;
export const KERB_DEPTH = 2 - KERB_EDGE - SPOT_FREE;

/** What of a model stops a body, in tiles from the middle of its box, its front toward large y. */
export interface FootBox {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** The box of the voxels that stop a body in a form's foot (`Form.foot`: X × Y, one a voxel); undefined where none does. */
export function footBox(foot: ArrayLike<number>, X: number, Y: number, vpt: number): FootBox | undefined {
  let x0 = X, x1 = -1, y0 = Y, y1 = -1;
  for (let y = 0; y < Y; y++)
    for (let x = 0; x < X; x++)
      if (foot[y * X + x]) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  return x1 < 0 ? undefined : { x0: x0 / vpt - X / vpt / 2, x1: (x1 + 1) / vpt - X / vpt / 2, y0: y0 / vpt - Y / vpt / 2, y1: (y1 + 1) / vpt - Y / vpt / 2 };
}

/** The foot of a thing whose form is not ready: its measure in the list, never deeper than a kerb takes. */
export const guessedFoot = (tiles: readonly [number, number, number]): FootBox => {
  const d = Math.min(tiles[1], KERB_DEPTH);
  return { x0: -tiles[0] / 2, x1: tiles[0] / 2, y0: -d / 2, y1: d / 2 };
};

/** How many tiles of a kerb a thing that wide takes: a hair over a tile is a tile. */
export const tilesTaken = (width: number): number => Math.max(1, Math.ceil(width - 0.05));

/**
 * The tiles of a kerb a thing takes with its spot among them: as many as it is long, in a row, all of the same kerb (`on`), none `taken`; centred on the
 * spot where they can be. Undefined where the kerb does not go on for that long: another thing is drawn.
 */
export function kerbRow(size: number, at: ReadonlyMap<number, SpotTile>, tile: number, n: number, taken: ReadonlySet<number>): number[] | undefined {
  const on = at.get(tile);
  if (!on || taken.has(tile)) return undefined;
  const step = on.dx !== 0 ? size : 1;
  const row = (i: number) => (step === 1 ? Math.floor(i / size) : i % size);
  const good = (i: number): boolean => {
    const t = i >= 0 && i < size * size && row(i) === row(tile) ? at.get(i) : undefined;
    return !!t && t.place === on.place && t.dx === on.dx && t.dy === on.dy && !taken.has(i);
  };
  for (const back of [n >> 1, (n - 1) >> 1, 0, n - 1]) {
    const first = tile - back * step;
    const list = Array.from({ length: n }, (_, k) => first + k * step);
    if (list.every(good)) return list;
  }
  return undefined;
}

/**
 * Where a thing stands on the tiles it takes: its middle along them, what of it stops a body leaning on the edge of the carriageway as far as the kerb
 * lets it; its front away from the carriageway, toward who walks (`toRoad`: toward it, what is read from there).
 */
export function kerbPoint(size: number, tiles: readonly number[], on: Pick<SpotTile, 'dx' | 'dy'>, foot: FootBox, toRoad = false): { x: number; y: number; yaw: number } {
  const mid = tiles.reduce((s, i) => [s[0] + (i % size) + 0.5, s[1] + Math.floor(i / size) + 0.5], [0, 0]).map((v) => v / tiles.length);
  // The edge of the foot toward the carriageway, from the middle of the box: behind it (its y0), or before it when it looks at the road.
  const edge = toRoad ? foot.y1 : -foot.y0;
  // A trunk under a crown leans no further than a quarter of a tile.
  const lean = Math.max(-0.25, Math.min(0.25, 0.5 - KERB_EDGE - edge));
  const front = toRoad ? [on.dx, on.dy] : [-on.dx, -on.dy];
  const yaw = front[1] > 0 ? 0 : front[1] < 0 ? Math.PI : front[0] > 0 ? Math.PI / 2 : -Math.PI / 2;
  const r = (v: number) => Math.round(v * 1000) / 1000;
  return { x: r(mid[0] + on.dx * lean), y: r(mid[1] + on.dy * lean), yaw };
}

/** Whether what stops a body of a thing leaves the way behind it (the second guarantee). */
export const kerbHolds = (foot: FootBox): boolean => foot.y1 - foot.y0 <= KERB_DEPTH + 1e-6;

/** The salts of the draws of the street things. */
export const STREET_SALTS = { draw: 8351, seed: 8352, post: 8353, end: 8354 } as const;

/**
 * The thing of a list a spot has, drawn by its point of the world among those that fit there (`fits`), by weight; each time a place has one already its
 * weight is halved, so a street is not a row of the same bin. Undefined where none fits.
 */
export function drawThing(list: readonly WorldProp[], seed: number, x: number, y: number, used: ReadonlyMap<string, number>, fits: (t: WorldProp) => boolean): WorldProp | undefined {
  const pool = list.filter(fits).map((t) => ({ t, w: (t.weight ?? 1) / 2 ** (used.get(t.key) ?? 0) }));
  const sum = pool.reduce((s, p) => s + p.w, 0);
  let at = (hash32(seed | 0, x, y, STREET_SALTS.draw) / 4294967296) * sum;
  for (const p of pool) if ((at -= p.w) < 0) return p.t;
  return pool.at(-1)?.t;
}

/** The arms of a node as who walks and who drives finds them (T835): what lies on the ground; rails alone, a canal, are no way. */
export function crossingArms(arms: readonly NodeArm[] | undefined): CrossingArms {
  const walk = [false, false, false, false], drive = [false, false, false, false];
  for (const a of arms ?? []) {
    if (a.seat.level !== 'ground') continue;
    if (a.seat.section.some((s) => s.strip === 'roadway' || s.strip === 'sidewalk' || s.strip === 'path')) walk[a.side] = true;
    if (a.seat.section.some((s) => s.strip === 'roadway')) drive[a.side] = true;
  }
  return { walk, drive };
}

/** Whether a road ends at a node: one way reaches it and no other. */
export const roadEnds = (arms: CrossingArms): boolean => arms.walk.filter(Boolean).length === 1;

/** The quadrant (as in `cornerWork`) of the place that keeps the post of a road that ends at a node: one of the two its last stretch runs between. */
export function endQuadrant(seed: number, x: number, y: number, arms: CrossingArms): number {
  const side = arms.walk.indexOf(true), pick = hash32(seed | 0, x, y, STREET_SALTS.end) & 1;
  return side < 2 ? side + 2 * pick : (side === 3 ? 2 : 0) + pick;
}

/**
 * Where a post stands in a place without a crossing of the nets (T835): on open ground beside its ways, the tile nearest to a point (`near`, tiles of the
 * place) whose eight around are walked too, so nothing is closed off; beside a fork of its ways where it has one, else beside a way, else anywhere open.
 * `open`: ground one walks where nothing stands; `way`: a way of the place, which the post leaves clear; `beside`: nowhere but beside a way.
 */
export function waysideTile(size: number, open: (i: number) => boolean, way: (i: number) => boolean, near: readonly [number, number], beside = false): number | undefined {
  const S = size;
  const at = (c: number, r: number) => (c >= 0 && r >= 0 && c < S && r < S ? r * S + c : -1);
  let best: number | undefined, cost = Infinity;
  for (let r = 1; r < S - 1; r++)
    for (let c = 1; c < S - 1; c++) {
      const i = r * S + c;
      if (way(i) || !open(i)) continue;
      let clear = true, ways = 0, fork = 0;
      for (let dy = -1; dy <= 1 && clear; dy++) for (let dx = -1; dx <= 1 && clear; dx++) if ((dx || dy) && !open(at(c + dx, r + dy)) && !way(at(c + dx, r + dy))) clear = false;
      if (!clear) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const j = at(c + dx, r + dy);
        if (!way(j)) continue;
        ways++;
        fork = Math.max(fork, [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([ex, ey]) => way(at(c + dx + ex, r + dy + ey))).length);
      }
      if (beside && !ways) continue;
      const k = Math.hypot(c + 0.5 - near[0], r + 0.5 - near[1]) + (ways ? 0 : 6) + (fork >= 3 ? 0 : 3);
      if (k < cost - 1e-9) (cost = k), (best = i);
    }
  return best;
}

/** Who a street thing is: its place and its tile, the same at every opening and in every order. */
export const streetOrigin = (place: string, tile: number): string => `${place}#t${tile}`;
