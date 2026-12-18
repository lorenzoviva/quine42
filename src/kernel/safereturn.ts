// The safe return (T724, C2 of the chain of docs/design/catena-delle-scale.md § 7.4; the author's D6 A to T680 and D1 A to T696): a body
// that comes back to a place that changed while it was away stands on a free floor near where it was, never in a wall. A complex woven again
// on its plan has its walls elsewhere; a network's works will move a fence onto a tile (C11); a thing put down in a room may now lie under
// a partition. One small primitive, pure: the world says where a body is free and where the floor is, the primitive finds the place.
//
//   - where the body stands it stays, if it is free there;
//   - else the nearest place where it is free **on its storey** (the floor within a step of its feet), ring by ring, first within the
//     regions given in order (a thing: its bay, then its unit; a wanderer: around where they were);
//   - else the first of the fallbacks that is free: for a wanderer the tiles of the network of their place nearest first (what rule 10
//     gives for reached), then of the places around, the origin last. Never farther than their place, if it has a network.
//
// Never the clock, never the order things load in: the rings are searched in one order, the same on every machine.

/** Where a body stands: a point of the world and the height of its feet (none: the ground storey). */
export interface Standing {
  x: number;
  y: number;
  z?: number;
}

/** What the primitive asks of the world, for one body. */
export interface SafeWorld {
  /** Whether the body stands free at a point with its feet at `z`. */
  free(x: number, y: number, z: number | undefined): boolean;
  /** The height of the floor at a point nearest to `z` (the ground storey without). */
  floorAt(x: number, y: number, z: number | undefined): number;
}

/** The measures of the search (tiles): the step of its rings, how far it looks around, how far a floor may be from the feet to be their storey. */
export const SAFE_RETURN = { step: 0.125, near: 4, storey: 0.6 } as const;

/** A region of the search: where the place must lie (none: anywhere), and how far from the body. */
export interface SafeRegion {
  within?: (x: number, y: number) => boolean;
  reach: number;
}

export type SafeHow = 'stays' | 'near' | 'fallback' | 'nowhere';

const rings = new Map<string, Array<[number, number]>>();
/** The offsets of a search of a reach, nearest first (then by angle from +x, so two at one distance always come in one order). */
function offsets(reach: number, step: number): Array<[number, number]> {
  const key = `${reach}|${step}`;
  let list = rings.get(key);
  if (list) return list;
  const n = Math.floor(reach / step);
  list = [];
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if ((i || j) && Math.hypot(i, j) * step <= reach + 1e-9) list.push([i * step, j * step]);
  list.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]) || Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
  if (rings.size > 8) rings.delete(rings.keys().next().value!);
  rings.set(key, list);
  return list;
}

/**
 * The nearest place around `at` where the body is free on its storey: a floor within `SAFE_RETURN.storey` of its feet (any floor, for a
 * body with no height), inside the region. Undefined where there is none within the region's reach.
 */
export function nearestFree(w: SafeWorld, at: Standing, region: SafeRegion = { reach: SAFE_RETURN.near }): Standing | undefined {
  if (![at.x, at.y].every(Number.isFinite) || !(region.reach > 0)) return undefined;
  const z = at.z !== undefined && Number.isFinite(at.z) ? at.z : undefined;
  for (const [dx, dy] of offsets(Math.min(region.reach, 16), SAFE_RETURN.step)) {
    const x = at.x + dx, y = at.y + dy;
    if (region.within && !region.within(x, y)) continue;
    const floor = w.floorAt(x, y, z);
    if (!Number.isFinite(floor) || (z !== undefined && Math.abs(floor - z) > SAFE_RETURN.storey)) continue;
    if (w.free(x, y, floor)) return { x, y, z: floor };
  }
  return undefined;
}

/**
 * Where a body goes back to (the header): where it stands if it is free there (`stays`); else the nearest free place of its storey in the
 * regions given, in their order (`near`); else the first of the fallbacks where it is free (`fallback`); else where it was (`nowhere`:
 * whoever the world grew around may always walk out, as before). A body with no finite place stays.
 */
export function safeReturn(w: SafeWorld, at: Standing, o: { regions?: readonly SafeRegion[]; fallbacks?: Iterable<Standing> } = {}): { at: Standing; how: SafeHow } {
  if (![at.x, at.y].every(Number.isFinite)) return { at, how: 'stays' };
  const z = at.z !== undefined && Number.isFinite(at.z) ? at.z : undefined;
  if (w.free(at.x, at.y, z)) return { at, how: 'stays' };
  for (const region of o.regions ?? [{ reach: SAFE_RETURN.near }]) {
    const near = nearestFree(w, at, region);
    if (near) return { at: near, how: 'near' };
  }
  for (const f of o.fallbacks ?? []) {
    if (![f.x, f.y].every(Number.isFinite)) continue;
    const floor = w.floorAt(f.x, f.y, f.z);
    if (Number.isFinite(floor) && w.free(f.x, f.y, floor)) return { at: { x: f.x, y: f.y, z: floor }, how: 'fallback' };
  }
  return { at, how: 'nowhere' };
}
