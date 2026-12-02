// The wreck (T444, ADR-0331, `docs/design/acqua-spazio.md` § 1.4): what is left of a vehicle whose hull is gone. On the water it goes down in
// a few seconds (the vehicle's `sink`) and lies under the surface, on the seabed where the world has one (reached by diving, T481), else just
// under the surface with the tips of what stood highest out of the water; on land and in the void it stays where it fell apart. It is a thing
// of the seed's module `object.wreck` wearing the look of the vehicle it was, not solid (rule 10: it never shuts a way), a container with what
// the vehicle carried (its hold, what lay on its deck), which one rummages with E. Of no place, as the vehicles: the save keeps it
// (`world/state.json → wrecks`), its container by its origin as every container.
// Pure functions here: the record of the save, what goes to a client, the height while it goes down.

/** The seed's module of every wreck: its name, its menu (a container), its look when the vehicle's module is gone. */
export const WRECK = 'object.wreck';

/** The origin of the wreck of a vehicle (its origin `vessel`): one per vehicle, its container kept by it. */
export const wreckOrigin = (vessel: string): string => `wreck:${vessel}`;

/** The wrecks a save keeps, the most recent. */
export const MAX_WRECKS = 64;

/** The slots of a wreck's container: at least its module's, at most this (what a hold and a deck carry). */
export const MAX_WRECK_SLOTS = 32;

/** How much of a sunk wreck stands out of the water where the world has no seabed (tiles): the tip of a mast, the edge of a gunwale. */
export const WRECK_SHOWS = 0.3;

/** How far a wreck leans as it goes down (radians): only drawing. */
export const WRECK_LIST = 0.35;

/**
 * A wreck as the kernel keeps it on its entity (the component `wreck`, written only by the kernel): the vehicle's module and origin (its look),
 * whether it went down in the water, how long it takes and how much of it is left.
 */
export interface WreckComp {
  of: string;
  vessel: string;
  water: boolean;
  sink: number;
  left: number;
}

/** A wreck as the save keeps it: the vehicle's module and origin, where it lies, how it heads, whether in the water, the seabed under it. */
export interface WreckRecord {
  module: string;
  vessel: string;
  x: number;
  y: number;
  heading: number;
  water: boolean;
  /** The height of the seabed it lies on (tiles), where the world has one. */
  bed?: number;
}

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const MAX_NAME = 160;
const okName = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= MAX_NAME;

/** The wrecks of a save, read without trusting it (rule 7): at most `MAX_WRECKS`, one per vehicle, each with a module, an origin and a place. */
export function readWrecks(list: unknown): WreckRecord[] {
  if (!Array.isArray(list)) return [];
  const out: WreckRecord[] = [];
  const seen = new Set<string>();
  for (const r of list.slice(-MAX_WRECKS * 2)) {
    if (!r || typeof r !== 'object') continue;
    const { module, vessel, x, y, heading, water, bed } = r as Record<string, unknown>;
    if (!okName(module) || !okName(vessel) || seen.has(vessel)) continue;
    if (!finite(x) || !finite(y) || Math.abs(x) > 1e7 || Math.abs(y) > 1e7) continue;
    seen.add(vessel);
    out.push({ module, vessel, x, y, heading: finite(heading) ? heading % (2 * Math.PI) : 0, water: water === true, ...(finite(bed) && Math.abs(bed) < 1e4 ? { bed } : {}) });
  }
  return out.slice(-MAX_WRECKS);
}

/** What a client gets of a wreck (T444, rule 8f): whether it goes down in the water, how long it takes, how much is left; never what it was. */
export interface WreckView {
  water: boolean;
  sink: number;
  left: number;
}

/** The wreck of an entity as it goes on the wire: `left` in half seconds, so it goes out a few times while it sinks, then never again. */
export function shownWreck(w: unknown): WreckView | undefined {
  return readWreckView(w, true);
}

/** A wreck read from the wire (rule 7): numbers within the kernel's limits; anything else is no wreck. */
export function readWreckView(w: unknown, coarse = false): WreckView | undefined {
  if (!w || typeof w !== 'object' || Array.isArray(w)) return undefined;
  const { water, sink, left } = w as Record<string, unknown>;
  const s = finite(sink) ? Math.min(60, Math.max(0, sink)) : 0;
  const l = finite(left) ? Math.min(s, Math.max(0, left)) : 0;
  return { water: water === true, sink: s, left: coarse ? Math.floor(l * 2) / 2 : l };
}

/**
 * How far a wreck has gone down (0 afloat, 1 where it lies): eased, slow at first and faster as the water comes in. A wreck that is not in
 * the water, or that has done sinking, is where it lies.
 */
export function sunkShare(w: Pick<WreckComp, 'water' | 'sink' | 'left'> | undefined): number {
  if (!w || !w.water || !(w.sink > 0) || !finite(w.left) || w.left <= 0) return 1;
  const q = 1 - Math.min(1, w.left / w.sink);
  return q * q;
}

/**
 * The height a wreck is laid at (tiles) while it goes down: from where it floated (`afloat`, as the vehicle was) to where it lies (`lies`).
 */
export function wreckHeight(w: Pick<WreckComp, 'water' | 'sink' | 'left'> | undefined, afloat: number, lies: number): number {
  const q = sunkShare(w);
  return afloat + (lies - afloat) * q;
}
