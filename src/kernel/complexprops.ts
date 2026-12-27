// The outdoor things of a complex (T595, M5 of docs/design/strutture-modulari.md § 11; the author's 29/11, 1/12 and 26/12). Every brick of a
// structural set says the props it carries, by kind and by letters (`BrickSpec.props`, T591): the kernel finds them in its voxels and never draws
// them (T645, ADR-0327). A prop of a bay of one bay (a yard, a garden, a street, a terrace) only says that there is a **place** there; what stands in
// it is drawn from the list of the universe (worldprops.ts, T834, ADR-0450) among the things of that place whose model the library has, by weight
// from the seed and the bay, or nothing.
//
// A thing has the measure its universe gives it, the same everywhere: it is never made smaller to fit. One of a tile and a half at most stands in
// its bay; a longer one (a bench for three, a pergola) in two bays in a row, across the side they share, where the bay beside is as open as its
// own; one that fits nowhere leaves the place to another of the list. It is turned so that its back is to a wall, off the band of the sides and
// off what a neighbour's door opens on, it stands on the floor, only in air, and it leaves the ways that went through its bay, as wide as a door of
// the complexes (`PROP_WAY`), going round it where the bays beside are open too. Then the kernel's walk of the complex's proof goes everywhere.
//
// Every thing says its voxels (`DressedProp.cells`), so that it is a thing of the world and not only a shape: a name under the cursor, a menu, a
// light at night (forms.ts, `FormResult.furniture`). Pure: a function of (set, wave, things, seed): the same voxels on every machine.

import { hash32 } from './rng';
import { BAY, BODY_H, STOREY, propBox, type BrickProp, type BrickSet, type BrickSpec, type Face, type Fabric, type Pattern } from './bricks';
import type { FurniturePiece } from './furnish';
import type { PropRecord } from './brickfabric';
import type { PropPlace } from './worldprops';

export type { PropPlace };

/** The kinds of a set that are of its building and no place of a thing: they stay as the set draws them (a skylight is its roof's). */
const OF_THE_SET: ReadonlySet<BrickProp> = new Set(['skylight']);

/** Whether a prop of a set is only a place of a thing (T645): its voxels are never drawn. */
export const propShown = (kind: BrickProp): boolean => !OF_THE_SET.has(kind);

/** Where a thing stands, from the tags of the brick. */
export function propPlace(b: Pick<BrickSpec, 'tags'>): PropPlace | undefined {
  const t = b.tags as readonly string[];
  if (t.includes('roof') || t.includes('terrace')) return 'roof';
  if (t.includes('garden')) return 'garden';
  if (t.includes('yard')) return 'yard';
  if (t.includes('lane')) return 'lane';
  if (t.includes('street')) return 'street';
  return undefined;
}

/** The storeys from which a building is tall (T645): its roof may take what the list says only for one; a landmark (the tower) is tall at any height. */
export const PROP_TALL = 6;

/** How often a place has nothing: a yard is not a shop window. */
export const PROP_NOTHING = 0.15;
/** After how many of the same in a complex a thing is drawn half as often. */
const PROP_AGAIN = 4;

/** One of `options` by weight, from a number (the seed's hash): the same on every machine. */
export function pickWeighted<T extends { weight: number }>(options: readonly T[], h: number): T | undefined {
  const total = options.reduce((n, o) => n + Math.max(0, o.weight), 0);
  if (!(total > 0)) return undefined;
  let r = ((h >>> 0) / 2 ** 32) * total;
  for (const o of options) {
    r -= Math.max(0, o.weight);
    if (r < 0) return o;
  }
  return options[options.length - 1];
}

/** The classes whose place takes the library's model of the class while the thing has none of its own (T645, the author's 1/12: «alberi e cespugli a voxel»). */
export const PROP_STAND_IN: ReadonlySet<string> = new Set(['tree', 'bush']);

/** The Artist's vote from which a model is approved (the Sculptor's `model.judge`: 7 of 10). */
const APPROVED = 7;

/**
 * The model of the library a tree or a bush of the list wears while its own is not there (T645): of its class, the one the Artist voted
 * highest among the approved, else the seed's model of the class (its id the class's); never a model of the studio, of a terrain, of another
 * thing of the complexes. Undefined for the other classes, or where the library has none.
 */
export function propStandIn(cls: string, library: Readonly<Record<string, { class?: string; score?: number } | undefined>>, has: (id: string) => boolean): string | undefined {
  if (!PROP_STAND_IN.has(cls)) return undefined;
  const ids = Object.keys(library).filter((id) => library[id]?.class === cls && !/^(corona|terreno|prop|complex)-/.test(id) && has(id));
  const voted = ids.filter((id) => (library[id]?.score ?? 0) >= APPROVED).sort((a, b) => (library[b]?.score ?? 0) - (library[a]?.score ?? 0) || (a < b ? -1 : a > b ? 1 : 0));
  return voted[0] ?? (ids.includes(cls) ? cls : undefined);
}

/** Whether a brick is one open bay (a yard, a garden, a street, a terrace), with or without a place in it: where a long thing may go on. */
const openBay = (b: Pick<BrickSpec, 'size' | 'tags'>): boolean => b.size.every((s) => s === 1) && propPlace(b) !== undefined;

/** Whether a brick's props are places of things: one bay, outdoors, a place something stands on. */
export const replaceable = (b: Pick<BrickSpec, 'size' | 'props' | 'tags'>): boolean => openBay(b) && !!b.props?.length;

/** The places the bricks of a set have for the things of the universe: what its list is asked for. */
export function placesOf(bricks: ReadonlyArray<Pick<BrickSpec, 'size' | 'props' | 'tags'>>): PropPlace[] {
  const out = new Set<PropPlace>();
  for (const b of bricks) if (replaceable(b) && b.props!.some((p) => propShown(p.kind))) out.add(propPlace(b)!);
  return [...out].sort();
}

/** A model of the library at the measure its thing has: its voxels at the set's density (`furniturePiece` at 16 voxels a tile) and the model it is. */
export type PropPiece = FurniturePiece & { model: string };

/** A thing of the list as a complex draws it: its key, where it stands, how often, its model. */
export interface PropVoice {
  key: string;
  places: readonly PropPlace[];
  weight: number;
  tall?: boolean;
  /** It stands with its back to a wall (what is no tree, no post, nothing one walks round). */
  back?: boolean;
  piece: PropPiece;
}

/** The band of a bay's sides its faces are read on (`sideFace`: two layers and the first inside): a thing never enters it, but where two bays of its own meet. */
export const PROP_BAND = 3;
/** The most colours a thing brings into a complex; a model of more brings those it shows most, the others the nearest of them. */
export const PROP_COLOURS = 16;
/** The most letters the things of a complex take of its 255 (the facades, the roofs and the furniture want theirs): past them a colour is the nearest of theirs. */
export const PROP_LETTERS = 64;

/**
 * The apron before a door (voxels): where a body comes in from a neighbour's door, or by a passage as narrow as one (`PROP_NARROW`), and before
 * the middle of a side past the complex's grid, of which nothing is known (the set's own props keep off it: «niente davanti al mezzo di un
 * lato», D8 of T568). Nothing stands there. Between two open bays there is none (T834): one goes round.
 */
export const PROP_APRON = { depth: 8, half: 7 } as const;
/** The run of a passage under which it is a door. */
export const PROP_NARROW = 20;

/**
 * The way a thing leaves (T697, V1 of docs/design/reti-su-piu-blocchi.md; T834), in voxels: as wide as a door of the complexes (T710), which a
 * person of the world (0,70 tiles) goes through, or the way there was where that was narrower. In `aurora` every cart stood in the middle of its
 * lane and left 0,56-0,63 tiles a side: a body of 0,44 passed by a hair, a person not at all. It was a tile while a thing was made smaller to leave
 * it; now that it keeps its measure, a tile would leave a lane of two with nothing in it.
 */
export const PROP_WAY = 14;
/**
 * The narrowest way the kernel's walk takes a person of the world (0,70 tiles) and the wanderer (0,44) through, in voxels: where only that went, it
 * still goes; and the places for the middle of a person's body the proof of a complex wants in a bay (`openOut`: a square as wide as it).
 */
const PERSON_WAY = 13, BODY_WAY = 9, PERSON_PATCH = 12 * 12;

/** What a kerb is (voxels): what stands in a way is higher than it over the bottom of the storey. */
const KERB = 5;
/** What stands at a man's height over a floor (voxels): the body (`BODY_H`) and a step. */
const MAN_HEIGHT = BODY_H + 2;

/** A passage of a bay as its ways read it: its side and its run along that side. */
export interface WayMouth {
  d: number;
  u0: number;
  u1: number;
}

export const wayMouths = (faces: readonly Face[]): WayMouth[] => faces.flatMap((f, d) => (f.k === 'P' || f.k === 'D' ? [{ d, u0: f.u0, u1: f.u1 }] : []));

// ---------------------------------------------------------------- where a thing stands: a bay, or two in a row

/** A bay (or two in a row) of a woven complex as a thing finds it: where it is in the grid (voxels), its passages, its walls. */
interface Site {
  x0: number;
  y0: number;
  W: number;
  D: number;
  /** The storey, and its bottom in the grid. */
  storey: number;
  z: number;
  /** Its doors to what is round it, before which nothing stands (`PROP_APRON`); along its sides, in its own frame. */
  aprons: WayMouth[];
  /** Its sides closed all along (a wall of a building, a parapet): +x, +y, -x, -y. */
  closed: [boolean, boolean, boolean, boolean];
}

const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
const passes = (f: Face | undefined): f is Extract<Face, { k: 'P' | 'D' }> => f?.k === 'P' || f?.k === 'D';

/** The site of the bay (x, y, z) of a fabric, or of it and the one beside it at `along` (0 +x, 1 +y). */
function siteOf(f: Fabric, x: number, y: number, z: number, along?: 0 | 1): Site {
  const bays: Array<[number, number]> = along === undefined ? [[x, y]] : [[x, y], [x + DX[along], y + DY[along]]];
  const at = (bx: number, by: number): Pattern | undefined => (bx < 0 || by < 0 || bx >= f.X || by >= f.Y ? undefined : f.set.patterns[f.at[bx + by * f.X + z * f.X * f.Y]]);
  const aprons: WayMouth[] = [];
  const closed: Site['closed'] = [true, true, true, true];
  bays.forEach(([bx, by], n) => {
    const p = at(bx, by)!;
    for (let d = 0; d < 4; d++) {
      // Where its two bays meet is no side of the site.
      if (along !== undefined && d === (n === 0 ? along : along + 2)) continue;
      const face = p.faces[d];
      const beside = at(bx + DX[d], by + DY[d]);
      // Past the grid is the ground of the place, open; beside a bay, a passage only where its own side is one too.
      const met = beside?.faces[(d + 2) % 4];
      if (!passes(face) || (beside !== undefined && !passes(met))) continue;
      closed[d] = false;
      // A door beside is as wide as it is; an open side as wide as the two are.
      let u0 = Math.max(face.u0, passes(met) ? met.u0 : 0), u1 = Math.min(face.u1, passes(met) ? met.u1 : BAY - 1);
      if (u1 < u0) [u0, u1] = [face.u0, face.u1];
      const o = along !== undefined && d % 2 !== along ? n * BAY : 0;
      if (beside === undefined || face.k === 'D' || met?.k === 'D' || u1 - u0 + 1 < PROP_NARROW) aprons.push({ d, u0: u0 + o, u1: u1 + o });
    }
  });
  return { x0: x * BAY, y0: y * BAY, W: along === 0 ? 2 * BAY : BAY, D: along === 1 ? 2 * BAY : BAY, storey: z, z: z * STOREY, aprons, closed };
}

/** The columns of a storey of the complex where a body stands: a floor, and air over the kerb up to a man's height. Kept as the things are put. */
class Standing {
  private readonly storeys = new Map<number, Uint8Array>();
  constructor(private readonly g: PropsGrid) {}

  of(storey: number): Uint8Array {
    let out = this.storeys.get(storey);
    if (out) return out;
    const { X, Y, cells } = this.g;
    const n = X * Y, z = storey * STOREY;
    out = new Uint8Array(cells.subarray(z * n, (z + 1) * n));
    for (let i = 0; i < n; i++) out[i] = out[i] ? 1 : 0;
    for (let k = z + KERB; k < z + Math.min(STOREY, MAN_HEIGHT); k++) for (let i = 0; i < n; i++) if (cells[i + k * n]) out[i] = 0;
    this.storeys.set(storey, out);
    return out;
  }
}

/** Where the ways round a site are looked for, in voxels: whole bays, the site's and those round it, so that what stands in the middle of a yard is gone round. */
interface Window {
  x: number;
  y: number;
  W: number;
  D: number;
}

/** The parts a square body of side `w` moves in over a window, a number each (0 where it does not stand), by its corner. */
function partsOf(stand: Uint8Array, GX: number, v: Window, w: number, thing?: ReadonlySet<number>): { NX: number; NY: number; part: Int32Array } {
  const { W, D } = v;
  const NX = Math.max(0, W - w + 1), NY = Math.max(0, D - w + 1);
  // The sums of the columns where nobody stands, so a body's square is read at once.
  const S = new Int32Array((W + 1) * (D + 1));
  for (let y = 0; y < D; y++)
    for (let x = 0; x < W; x++) {
      const g = v.x + x + (v.y + y) * GX;
      S[x + 1 + (y + 1) * (W + 1)] = (stand[g] && !thing?.has(g) ? 0 : 1) + S[x + (y + 1) * (W + 1)] + S[x + 1 + y * (W + 1)] - S[x + y * (W + 1)];
    }
  const free = (x: number, y: number) => S[x + w + (y + w) * (W + 1)] - S[x + (y + w) * (W + 1)] - S[x + w + y * (W + 1)] + S[x + y * (W + 1)] === 0;
  const part = new Int32Array(NX * NY);
  const queue: number[] = [];
  let n = 0;
  for (let s = 0; s < NX * NY; s++) {
    if (part[s] || !free(s % NX, Math.floor(s / NX))) continue;
    part[s] = ++n;
    queue.length = 0;
    queue.push(s);
    for (let h = 0; h < queue.length; h++) {
      const i = queue[h], x = i % NX, y = Math.floor(i / NX);
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d], ny = y + DY[d], j = nx + ny * NX;
        if (nx < 0 || ny < 0 || nx >= NX || ny >= NY || part[j] || !free(nx, ny)) continue;
        part[j] = n;
        queue.push(j);
      }
    }
  }
  return { NX, NY, part };
}

/** How many places a body whose middle is in a bay has there in a part (`partsOf`), by bay of the window and part. */
function countIn(v: Window, w: number, p: ReturnType<typeof partsOf>): Map<number, number> {
  const across = v.W / BAY;
  const out = new Map<number, number>();
  for (let y = 0; y < p.NY; y++)
    for (let x = 0; x < p.NX; x++) {
      const n = p.part[x + y * p.NX];
      if (!n) continue;
      const k = n * 64 + Math.floor((x + (w >> 1)) / BAY) + Math.floor((y + (w >> 1)) / BAY) * across;
      out.set(k, (out.get(k) ?? 0) + 1);
    }
  return out;
}

/**
 * The ways round a site before a thing stands in it, and whether they are all still there with one (its columns at a man's height). For a body as wide
 * as a door, as a person, as the wanderer: ground one went all over stays one, but for corners no larger than the body. And every bay a person
 * stood in has still, in that same ground, a patch as large as its body: what the complex's proof asks of every open bay (`openOut`, ADR-0363).
 */
class Ways {
  private readonly v: Window;
  private readonly had: Array<{ w: number; before: ReturnType<typeof partsOf>; stood: Array<{ part: number; bay: number }> }>;
  constructor(s: Site, private readonly stand: Uint8Array, private readonly GX: number, GY: number) {
    const x = Math.max(0, s.x0 - BAY), y = Math.max(0, s.y0 - BAY);
    this.v = { x, y, W: Math.min(GX, s.x0 + s.W + BAY) - x, D: Math.min(GY, s.y0 + s.D + BAY) - y };
    const told = new Set<number>();
    this.had = [PROP_WAY, PERSON_WAY, BODY_WAY].map((w) => {
      const before = partsOf(stand, GX, this.v, w);
      const stood: Array<{ part: number; bay: number }> = [];
      // By the width of a door where the bay had it (the passes lay a sill or a pipe on a wall afterwards), else by a person's.
      if (w !== BODY_WAY)
        for (const [k, n] of countIn(this.v, w, before)) if (n >= PERSON_PATCH && !told.has(k % 64)) (told.add(k % 64), stood.push({ part: Math.floor(k / 64), bay: k % 64 }));
      return { w, before, stood };
    });
  }

  hold(thing: ReadonlySet<number>): boolean {
    return this.had.every(({ w, before, stood }) => {
      const now = partsOf(this.stand, this.GX, this.v, w, thing);
      // What every part of before is now: the largest, and no other of a size.
      const sizes = new Map<number, Map<number, number>>();
      for (let i = 0; i < now.part.length; i++) {
        if (!now.part[i]) continue;
        const of = sizes.get(before.part[i]) ?? sizes.set(before.part[i], new Map()).get(before.part[i])!;
        of.set(now.part[i], (of.get(now.part[i]) ?? 0) + 1);
      }
      const main = new Map<number, number>();
      for (const [part, of] of sizes) {
        const list = [...of].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
        if (list.length > 1 && list[1][1] >= w * w) return false;
        main.set(part, list[0][0]);
      }
      if (!stood.length) return true;
      const count = countIn(this.v, w, now);
      return stood.every(({ part, bay }) => (count.get((main.get(part) ?? 0) * 64 + bay) ?? 0) >= PERSON_PATCH);
    });
  }
}

// ---------------------------------------------------------------- a thing's model, as a complex reads it

/** A colour of a thing as the complex shows it: its light and its glass with it. */
export interface PropLook {
  color: string;
  glow?: true;
  alpha?: number;
}

/** What a complex reads of a piece, once: its colours (the `PROP_COLOURS` it shows most, the others the nearest of them) and its voxels at every turn. */
interface ReadPiece {
  looks: PropLook[];
  /**
   * By quarters: its footprint, its voxels as (x, y, z, 1 + its colour), its columns as [x, y, lowest, highest]; whether turned half round it stands on
   * the same columns (`even`).
   */
  turns: Array<{ W: number; D: number; voxels: Int16Array; columns: Array<[number, number, number, number]>; even: boolean }>;
}

const reads = new WeakMap<Uint8Array, ReadPiece | null>();

const channels = (c: string): [number, number, number] => [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) || 0) as [number, number, number];
const apart = (a: string, b: string): number => {
  const [r, g, u] = channels(a), [s, h, v] = channels(b);
  return 3 * (r - s) ** 2 + 4 * (g - h) ** 2 + 2 * (u - v) ** 2;
};
const sameKind = (a: PropLook, b: PropLook) => !!a.glow === !!b.glow && (a.alpha ?? 1) < 1 === (b.alpha ?? 1) < 1;

/** The place in `list` of the look nearest to one, of the same kind (what gives light, what lets it through, what does neither); -1 where none is. */
function nearestLook(list: readonly PropLook[], look: PropLook): number {
  let best = -1, dist = Infinity;
  list.forEach((l, i) => {
    const d = sameKind(l, look) ? apart(l.color, look.color) : Infinity;
    if (d < dist) (best = i), (dist = d);
  });
  return best;
}

function readPiece(p: FurniturePiece): ReadPiece | undefined {
  const hit = reads.get(p.cells);
  if (hit !== undefined) return hit ?? undefined;
  const count = new Map<number, number>();
  for (const c of p.cells) if (c) count.set(c, (count.get(c) ?? 0) + 1);
  const said: Array<{ code: number; n: number; look: PropLook }> = [];
  for (const [code, n] of count) {
    const e = p.palette[p.alphabet[code]];
    if (!e?.color || e.hidden) continue;
    said.push({ code, n, look: { color: e.color.replace('#', '').slice(0, 6).toLowerCase(), ...(e.glow ? { glow: true as const } : {}), ...(typeof e.alpha === 'number' && e.alpha < 1 ? { alpha: e.alpha } : {}) } });
  }
  said.sort((a, b) => b.n - a.n || a.code - b.code);
  const looks: PropLook[] = [];
  const colour = new Map<number, number>();
  // What gives light, then what lets it through, is never lost among the colours: they come first.
  const rank = (l: PropLook) => (l.glow ? 0 : l.alpha !== undefined ? 1 : 2);
  for (const s of [0, 1, 2].flatMap((r) => said.filter((x) => rank(x.look) === r))) {
    const same = looks.findIndex((l) => l.color === s.look.color && l.alpha === s.look.alpha && l.glow === s.look.glow);
    const near = same >= 0 ? same : looks.length < PROP_COLOURS ? looks.push(s.look) - 1 : nearestLook(looks, s.look);
    colour.set(s.code, Math.max(0, near));
  }
  const list: number[] = [];
  for (let i = 0; i < p.cells.length; i++) {
    const c = p.cells[i] ? colour.get(p.cells[i]) : undefined;
    if (c === undefined) continue;
    list.push(i % p.X, Math.floor(i / p.X) % p.Y, Math.floor(i / (p.X * p.Y)), c + 1);
  }
  const turns = [0, 1, 2, 3].map((q) => {
    const W = q % 2 ? p.Y : p.X, D = q % 2 ? p.X : p.Y;
    const voxels = Int16Array.from(list);
    const cols = new Map<number, [number, number, number, number]>();
    for (let i = 0; i < voxels.length; i += 4) {
      const x = list[i], y = list[i + 1], z = list[i + 2];
      // As `turned` of furnish.ts: a quarter takes (x, y) to (Y - 1 - y, x).
      const [tx, ty] = q === 0 ? [x, y] : q === 1 ? [p.Y - 1 - y, x] : q === 2 ? [p.X - 1 - x, p.Y - 1 - y] : [y, p.X - 1 - x];
      voxels[i] = tx;
      voxels[i + 1] = ty;
      const c = cols.get(tx + ty * W);
      if (!c) cols.set(tx + ty * W, [tx, ty, z, z]);
      else (c[2] = Math.min(c[2], z)), (c[3] = Math.max(c[3], z));
    }
    const even = [...cols.values()].every(([x, y, lo, hi]) => cols.get(W - 1 - x + (D - 1 - y) * W)?.[2] === lo && cols.get(W - 1 - x + (D - 1 - y) * W)?.[3] === hi);
    return { W, D, voxels, columns: [...cols.values()], even };
  });
  const out = looks.length && list.length ? { looks, turns } : null;
  reads.set(p.cells, out);
  return out ?? undefined;
}

// ---------------------------------------------------------------- the fit

/** A thing in a site: how many quarters it is turned, where its box begins (voxels of the grid, its floor). */
interface PropFit {
  turn: number;
  at: [number, number, number];
}

/** The side a thing's back is to when it is turned `q` quarters (its front is its large y, as every model's): 0 +x, 1 +y, 2 -x, 3 -y. */
const BACK = [3, 0, 1, 2] as const;

/** How far apart the positions a thing is tried at are (voxels); against either side of its site always. */
const FIT_STEP = 4;
/** From `lo` to `hi` by steps, both ends with them. */
const steps = (lo: number, hi: number): number[] => (hi < lo ? [] : [...Array.from({ length: Math.ceil((hi - lo) / FIT_STEP) }, (_, i) => lo + i * FIT_STEP), hi]);

/**
 * Where a thing stands in a site (T834), or undefined where it does not: on the floor `z0` (over the bottom of the storey) the set's prop stood on,
 * turned with its back to a closed side where the site has one (`back`) or as `h` says, against that side, or else as near as the floor lets it
 * to where the set's prop stood (`near`, in the site); its whole footprint out of the band of the sides (`PROP_BAND`), what it holds at a man's
 * height off the aprons of its doors (`PROP_APRON`), on a floor, all of it in air, higher than its storey too. It holds if it leaves the ways round
 * the site as they were (`Ways`). Never made smaller.
 */
function propFit(grid: PropsGrid, standing: Standing, s: Site, read: ReadPiece, z0: number, near: readonly [number, number], back: boolean, h: number, kept?: ReadonlySet<number>): PropFit | undefined {
  const { W, D } = s;
  const GX = grid.X, GXY = grid.X * grid.Y;
  const bottom = s.z + z0;
  const tallest = Math.max(...read.turns[0].columns.map((c) => c[3])) + 1;
  if (bottom + tallest > grid.Z) return undefined;
  // How high the air goes over the floor, column by column, and where what is at a man's height may stand.
  const air = new Int16Array(W * D), low = new Uint8Array(W * D);
  for (let y = PROP_BAND; y < D - PROP_BAND; y++)
    for (let x = PROP_BAND; x < W - PROP_BAND; x++) {
      const g = s.x0 + x + (s.y0 + y) * GX;
      let k = 0;
      while (k < tallest && !grid.cells[g + (bottom + k) * GXY] && !kept?.has(g + (bottom + k) * GXY)) k++;
      air[x + y * W] = k;
      low[x + y * W] = bottom > 0 && grid.cells[g + (bottom - 1) * GXY] ? 1 : 0;
    }
  for (const m of s.aprons) {
    const mid = (m.u0 + m.u1) / 2;
    const u0 = Math.max(m.u0, Math.floor(mid - PROP_APRON.half)), u1 = Math.min(m.u1, Math.ceil(mid + PROP_APRON.half - 1));
    for (let v = 0; v < PROP_APRON.depth; v++)
      for (let u = u0; u <= u1; u++) {
        const [x, y] = m.d === 0 ? [W - 1 - v, u] : m.d === 2 ? [v, u] : m.d === 1 ? [u, D - 1 - v] : [u, v];
        low[x + y * W] = 0;
      }
  }
  let ways: Ways | undefined;
  const turns = [0, 1, 2, 3].map((q) => (q + h) % 4).sort((a, b) => (back ? Number(s.closed[BACK[b]]) - Number(s.closed[BACK[a]]) : 0));
  const shut = new Set<number>();
  for (const q of turns) {
    const t = read.turns[q];
    // What shut every way turned half round shuts them all again.
    if (t.even && shut.has((q + 2) % 4)) continue;
    shut.add(q);
    const wall = back && s.closed[BACK[q]] ? BACK[q] : undefined;
    const spots: Array<{ x: number; y: number; cost: number }> = [];
    for (const y of steps(PROP_BAND, D - PROP_BAND - t.D))
      for (const x of steps(PROP_BAND, W - PROP_BAND - t.W)) {
        const cx = x + (t.W - 1) / 2 - near[0], cy = y + (t.D - 1) / 2 - near[1];
        // Against its wall first, then along it as near as it can to the place; without one, as near as it can to the place.
        const cost = wall === undefined ? cx * cx + cy * cy : 1000 * (wall === 0 ? W - PROP_BAND - x - t.W : wall === 1 ? D - PROP_BAND - y - t.D : wall === 2 ? x - PROP_BAND : y - PROP_BAND) + Math.abs(wall % 2 ? cx : cy);
        spots.push({ x, y, cost });
      }
    spots.sort((a, b) => a.cost - b.cost || a.y - b.y || a.x - b.x);
    for (const { x, y } of spots) {
      if (!t.columns.every(([cx, cy, lo, hi]) => (lo >= MAN_HEIGHT || low[cx + x + (cy + y) * W] === 1) && hi < air[cx + x + (cy + y) * W])) continue;
      const thing = new Set<number>();
      for (const [cx, cy, lo] of t.columns) if (lo < MAN_HEIGHT) thing.add(s.x0 + x + cx + (s.y0 + y + cy) * GX);
      ways ??= new Ways(s, standing.of(s.storey), GX, grid.Y);
      if (ways.hold(thing)) return { turn: q, at: [s.x0 + x, s.y0 + y, bottom] };
    }
  }
  return undefined;
}

// ---------------------------------------------------------------- the things of a complex

/** A thing of a complex (T595, T834): the bay whose place it took, the prop of its brick, its key, its model, its box and its voxels in the complex's grid. */
export interface DressedProp {
  bay: number;
  prop: number;
  /** The bay beside it goes on into, for one of two bays. */
  beside?: number;
  kind: string;
  model: string;
  box: PropRecord['box'];
  /** Its voxels in the grid (32 voxels a storey, before the stretch), and the code each had: what of it is still there at the end is the thing's. */
  cells: number[];
  codes: number[];
}

/**
 * What the props of a complex did (T595, T645): the places with a thing of the universe; the places left empty (nothing was drawn, or nothing of
 * the list with a model fits); the props kept as the set had them (the skylight; a brick of more bays).
 */
export interface PropsRun {
  dressed: DressedProp[];
  none: Array<{ bay: number; prop: number }>;
  kept: number;
}

/** What the complex's grid gives the things: its cells (32 voxels a storey, before the stretch), the code of a colour. */
export interface PropsGrid {
  X: number;
  Y: number;
  Z: number;
  cells: Uint8Array;
  /** The code of a colour in the complex's palette (`Colours.look`), or undefined when no letter is left. */
  code: (look: PropLook) => number | undefined;
}

/** What a complex says of its bays to the things that stand in them. */
export interface PropsAt {
  /** The bays that may have a thing (in the others the place stays empty: the complex's proof found a way one closes, complex.ts). */
  only?: (bay: number) => boolean;
  /** Whether the building under a bay is tall (`PROP_TALL`, a landmark). */
  tall?: (bay: number) => boolean;
  /** The bays nothing stands in: under a pitched roof, on the mouth of a stair of the underground. */
  shut?: (bay: number) => boolean;
  /** The voxels of the grid no thing takes: the room of the balconies. */
  kept?: ReadonlySet<number>;
  /** The share of the places with nothing (T837, `MassingSpec.props`), in place of `PROP_NOTHING`; and the most of the same thing. */
  bare?: number;
  most?: number;
}

/** The longest side of a piece that stands in one bay, off the bands of its sides; and in two in a row. */
const ONE_BAY = BAY - 2 * PROP_BAND, TWO_BAYS = 2 * BAY - 2 * PROP_BAND;

/**
 * The things of a woven complex (T595, T645, T834): the set's voxels of a prop are never drawn, they only say a place. In every bay of a brick
 * with one (`replaceable`) the seed and the bay draw nothing (`PROP_NOTHING`) or one thing of the universe among those of that place, by weight;
 * one that does not stand there (`propFit`) leaves its turn to the next drawn. A bay has one thing, whatever places its brick says. Where no
 * model is (offline, a library without them) the place stays empty. Before the two passes, as the set's prop stood.
 */
export function dressProps(set: BrickSet, w: Fabric, grid: PropsGrid, voices: readonly PropVoice[], seed: number, o: PropsAt = {}): PropsRun {
  const out: PropsRun = { dressed: [], none: [], kept: 0 };
  const { X, Y } = w;
  const GX = grid.X, GXY = grid.X * grid.Y;
  const places: Array<{ bay: number; prop: number }> = [];
  // First every prop of the set away, whatever stands in its place: a thing of two bays goes where the next one had its own.
  for (let i = 0; i < w.at.length; i++) {
    const p: Pattern = set.patterns[w.at[i]];
    const b = p.brick;
    if (!b.props?.length) continue;
    if (!replaceable(b)) {
      out.kept += b.props.length;
      continue;
    }
    const shown = b.props.flatMap((s, k) => (propShown(s.kind) ? [k] : []));
    out.kept += b.props.length - shown.length;
    if (!shown.length) continue;
    const away = new Set(shown.flatMap((k) => [...b.props![k].letters].map((l) => set.alphabet.indexOf(l))).filter((c) => c > 0));
    const ox = (i % X) * BAY, oy = (Math.floor(i / X) % Y) * BAY, oz = Math.floor(i / (X * Y)) * STOREY;
    for (let n = 0; n < p.voxels.cells.length; n++) if (away.has(p.voxels.cells[n])) grid.cells[ox + (n % BAY) + (oy + (Math.floor(n / BAY) % BAY)) * GX + (oz + Math.floor(n / (BAY * BAY))) * GXY] = 0;
    places.push({ bay: i, prop: shown[0] });
    for (const k of shown.slice(1)) out.none.push({ bay: i, prop: k });
  }
  const letters = new Map<string, number>();
  const looks: PropLook[] = [], codes: number[] = [];
  /** The letter of a colour of a thing: one a look for the whole complex, past `PROP_LETTERS` the nearest of those. */
  const letterOf = (l: PropLook): number | undefined => {
    const k = `${l.color}|${l.glow ? 1 : 0}|${l.alpha ?? 1}`;
    let c = letters.get(k);
    if (c !== undefined) return c;
    c = looks.length < PROP_LETTERS ? grid.code(l) : undefined;
    if (c !== undefined) looks.push(l), codes.push(c);
    else {
      const n = nearestLook(looks, l);
      if (n < 0) return undefined;
      c = codes[n];
    }
    letters.set(k, c);
    return c;
  };
  const standing = new Standing(grid);
  const taken = new Set<number>();
  const used = new Map<string, number>();
  const free = (i: number) => !taken.has(i) && !o.shut?.(i) && (!o.only || o.only(i));
  const nothing = o.bare ?? PROP_NOTHING, most = o.most ?? Infinity;
  for (const { bay: i, prop: k } of places) {
    const p = set.patterns[w.at[i]];
    const place = propPlace(p.brick)!;
    const box = free(i) && hash32(seed, 5960, i, k) / 2 ** 32 >= nothing ? propBox(set.spec, p.voxels, p.brick.props![k].letters) : undefined;
    const high = !!o.tall?.(i);
    const left = box ? voices.filter((v) => v.places.includes(place) && (!v.tall || high) && (used.get(v.key) ?? 0) < most && Math.max(v.piece.X, v.piece.Y) <= TWO_BAYS && Math.min(v.piece.X, v.piece.Y) <= ONE_BAY) : [];
    const x = i % X, y = Math.floor(i / X) % Y, z = Math.floor(i / (X * Y));
    const h = hash32(seed, 5963, i, k) % 4;
    let stands: DressedProp | undefined;
    for (let n = 0; box && left.length && !stands; n++) {
      // What the complex has already is drawn less and less, so that a street is not all carts.
      const v = pickWeighted(left.map((x) => ({ x, weight: x.weight / (1 + (used.get(x.key) ?? 0) / PROP_AGAIN) })), hash32(seed, 5961, i, k, n))!.x;
      left.splice(left.indexOf(v), 1);
      const read = readPiece(v.piece);
      if (!read) continue;
      const near: [number, number] = [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2];
      const put = (s: Site, at: readonly [number, number], beside?: number) => {
        const fit = propFit(grid, standing, s, read, box[2], at, !!v.back, h, o.kept);
        const thing = fit && write(grid, standing.of(z), fit, read, letterOf);
        if (thing) stands = { bay: i, prop: k, ...(beside !== undefined ? { beside } : {}), kind: v.key, model: v.piece.model, ...thing };
      };
      if (Math.max(v.piece.X, v.piece.Y) <= ONE_BAY) {
        put(siteOf(w, x, y, z), near);
        continue;
      }
      for (let e = 0; e < 4 && !stands; e++) {
        const d = (e + h) % 4, bx = x + DX[d], by = y + DY[d];
        if (bx < 0 || by < 0 || bx >= X || by >= Y) continue;
        const j = bx + by * X + z * X * Y;
        const q = set.patterns[w.at[j]];
        // As open as its own: another open bay, the two sides one floor.
        const a = p.faces[d], c = q.faces[(d + 2) % 4];
        if (!openBay(q.brick) || !free(j) || a.k !== 'P' || c.k !== 'P' || a.h !== c.h) continue;
        const ox = Math.min(x, bx), oy = Math.min(y, by);
        put(siteOf(w, ox, oy, z, (d % 2) as 0 | 1), [near[0] + (x - ox) * BAY, near[1] + (y - oy) * BAY], j);
      }
    }
    if (!stands) {
      out.none.push({ bay: i, prop: k });
      continue;
    }
    out.dressed.push(stands);
    used.set(stands.kind, (used.get(stands.kind) ?? 0) + 1);
    taken.add(i);
    if (stands.beside !== undefined) taken.add(stands.beside);
  }
  return out;
}

/** Writes a thing in the complex's grid, and where nobody stands any more: its box, its voxels, their codes; nothing where its colours have no letter. */
function write(grid: PropsGrid, stand: Uint8Array, fit: PropFit, read: ReadPiece, letterOf: (l: PropLook) => number | undefined): Pick<DressedProp, 'box' | 'cells' | 'codes'> | undefined {
  const letters = read.looks.map(letterOf);
  if (letters.some((c) => c === undefined)) return undefined;
  const t = read.turns[fit.turn], v = t.voxels, [ax, ay, az] = fit.at;
  const cells: number[] = [], codes: number[] = [];
  const box: DressedProp['box'] = [Infinity, Infinity, Infinity, -1, -1, -1];
  for (let i = 0; i < v.length; i += 4) {
    const at = [ax + v[i], ay + v[i + 1], az + v[i + 2]];
    const g = at[0] + at[1] * grid.X + at[2] * grid.X * grid.Y, c = letters[v[i + 3] - 1]!;
    grid.cells[g] = c;
    cells.push(g);
    codes.push(c);
    for (let a = 0; a < 3; a++) (box[a] = Math.min(box[a], at[a])), (box[a + 3] = Math.max(box[a + 3], at[a]));
  }
  for (const [cx, cy, lo] of t.columns) if (lo < MAN_HEIGHT) stand[ax + cx + (ay + cy) * grid.X] = 0;
  return { box, cells, codes };
}
