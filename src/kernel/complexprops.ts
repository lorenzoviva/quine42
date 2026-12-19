// The props of a complex from their tags (T595, M5 of docs/design/strutture-modulari.md § 11; the author's 29/11: «sostituire quei bruttissimi
// alberi e cespugli con il corrispettivo già disegnato e approvato dall'artista … per tutti i props, e se manca crearlo»). Every brick of a
// structural set says the props it carries, by kind and by letters (`BrickSpec.props`, T591): what the kernel finds in its voxels. Here a prop
// of a bay of one bay (a yard, a garden, a street, a terrace) is replaced by the model of the library the universe has for its kind
// (`prop-<setting>-<kind>`: the Sculptor's request, worn from the library by `model.reuse` or sculpted if none fits, ModelDirector), and a
// brick-prop repeated everywhere takes a variant by place (the author's «transenna» of neapolis, the poles of the laundry with their striped
// line: on a terrace the laundry hung out or a wash-house under its canopy; in a yard the well or the fountain).
//
// The set's voxels of a prop are never drawn (T645, ADR-0327, the author's 1/12): the wave puts a prop where the building wants it, and
// that is only a place; it takes a model by place and by the building's height (on a tall one's roof the antenna) or nothing.
//
// A model is fitted in its bay as the set's prop stood, never in the band of the sides the faces are read on (so a passage stays as wide as
// the wave knew it), scaled down to the room it has; the bay as dressed passes the brick's proof again (`walkBrick`: from a passage to every
// other) with faces that keep the brick's (a passage as wide or wider), or another variant is drawn. Then the complex's proof walks it all.
// Pure: a function of (set, wave, pieces, seed): the same voxels on every machine.

import { hash32 } from './rng';
import { BAY, BODY_H, BRICK_VPT, STOREY, bottomFace, BrickVoxels, faceText, propBox, sideFace, transform, type Brick, type BrickProp, type BrickSet, type BrickSpec, type Face, type Fabric, type Pattern } from './bricks';
import { walkBrick } from './brickproof';
import type { FurniturePiece } from './furnish';
import type { PropRecord } from './brickfabric';

/** The class of the library each prop kind is replaced from (what the Sculptor's request says); a kind not here stays the set's (a skylight is the roof's). */
export const PROP_CLASS: Readonly<Partial<Record<BrickProp, string>>> = {
  tree: 'tree',
  bush: 'bush',
  flowers: 'bush',
  planter: 'furniture',
  laundry: 'furniture',
  barrier: 'furniture',
  washhouse: 'building',
  well: 'building',
  fountain: 'building',
  bench: 'furniture',
  lamp: 'monument',
  cart: 'furniture',
  tank: 'furniture',
  pergola: 'furniture',
  antenna: 'object',
  'solar-panel': 'furniture',
};

/** What a prop kind is called (in the language of the seed's worlds) and what it looks like (for the Sculptor). */
export const PROP_WORDS: Readonly<Record<BrickProp, { name: string; look: string }>> = {
  tree: { name: 'albero dei cortili', look: 'a tree of the courtyards and the gardens of the quarters, its trunk and its crown' },
  bush: { name: 'cespuglio dei giardini', look: 'a low bush of the gardens of the quarters' },
  flowers: { name: 'aiuola fiorita', look: 'a small bed of flowers in a garden' },
  laundry: { name: 'filo dei panni stesi', look: 'a line strung between two poles with clothes and sheets hung out to dry' },
  barrier: { name: 'transenna', look: 'a low barrier of a street or a yard' },
  lamp: { name: 'lampione', look: 'a street lamp on its post' },
  bench: { name: 'panchina', look: 'a bench of a street or of a garden' },
  well: { name: 'pozzo', look: 'a well with its curb and the frame of its pulley' },
  fountain: { name: 'fontanella', look: 'a small fountain of a garden or of a square' },
  cart: { name: 'carretto', look: 'a hand cart left in a lane' },
  antenna: { name: 'antenna sul tetto', look: 'a tall antenna mast on a flat roof, with its cross-bars and its stays (on a tower, a great one)' },
  tank: { name: 'cisterna sul tetto', look: 'a water tank on a flat roof' },
  skylight: { name: 'lucernario', look: 'a skylight of a flat roof' },
  'solar-panel': { name: 'pannelli sul tetto', look: 'panels on a frame on a flat roof' },
  planter: { name: 'vasi di piante', look: 'pots and planters with plants on a terrace' },
  pergola: { name: 'pergola', look: 'a pergola of wooden posts with a climbing plant' },
  washhouse: { name: 'lavatoio con la tettoia', look: 'a stone wash-house basin under a small roof on posts, where the clothes are washed' },
};

/** Where a prop stands, from the tags of its brick. */
export type PropPlace = 'roof' | 'yard' | 'garden' | 'street' | 'lane';

export function propPlace(b: Pick<BrickSpec, 'tags'>): PropPlace | undefined {
  const t = b.tags as readonly string[];
  if (t.includes('roof') || t.includes('terrace')) return 'roof';
  if (t.includes('garden')) return 'garden';
  if (t.includes('yard')) return 'yard';
  if (t.includes('lane')) return 'lane';
  if (t.includes('street')) return 'street';
  return undefined;
}

/**
 * What may stand in the place of a set's prop (T595, T645): a kind of the library, or nothing (`none`: the place stays a tagged place, its
 * voxels never drawn).
 */
export type PropChoice = BrickProp | 'none';

/** A variant of a prop's place: what may stand there, its weight in the draw, and whether only on a tall building (`PROP_TALL`). */
export interface PropVariant {
  kind: PropChoice;
  weight: number;
  tall?: true;
}

/** The storeys from which a building is tall (T645): its roof may take the great antenna; a landmark (the tower) is tall at any height. */
export const PROP_TALL = 6;

/** A kind of the library with no table: its own model three times in four, nothing once. */
const own = (kind: BrickProp): PropVariant[] => [{ kind, weight: 3 }, { kind: 'none', weight: 1 }];

/**
 * The variants of a prop by place (the author's 29/11 and 1/12, T645): what may stand where the set put a kind, nothing among them. The
 * author's «transenna» of neapolis (the poles of the laundry, red and white) on a roof: the laundry hung out, a wash-house under its canopy, on
 * a tall building a great antenna, or nothing; in a yard the laundry or the wash-house. A kind not here takes its own model or nothing.
 */
export const PROP_VARIANTS: Readonly<Partial<Record<BrickProp, Partial<Record<PropPlace, readonly PropVariant[]>>>>> = {
  laundry: {
    roof: [{ kind: 'laundry', weight: 3 }, { kind: 'washhouse', weight: 2 }, { kind: 'antenna', weight: 3, tall: true }, { kind: 'none', weight: 2 }],
    yard: [{ kind: 'laundry', weight: 3 }, { kind: 'washhouse', weight: 1 }, { kind: 'none', weight: 1 }],
  },
  barrier: {
    roof: [{ kind: 'laundry', weight: 3 }, { kind: 'washhouse', weight: 2 }, { kind: 'antenna', weight: 3, tall: true }, { kind: 'none', weight: 2 }],
    yard: [{ kind: 'laundry', weight: 2 }, { kind: 'barrier', weight: 2 }, { kind: 'none', weight: 1 }],
    street: [{ kind: 'barrier', weight: 2 }, { kind: 'bench', weight: 2 }, { kind: 'none', weight: 1 }],
    lane: [{ kind: 'barrier', weight: 2 }, { kind: 'bench', weight: 2 }, { kind: 'none', weight: 1 }],
  },
  antenna: { roof: [{ kind: 'antenna', weight: 3 }, { kind: 'none', weight: 1 }] },
  tank: { roof: [{ kind: 'tank', weight: 3 }, { kind: 'washhouse', weight: 1 }, { kind: 'antenna', weight: 2, tall: true }, { kind: 'none', weight: 1 }] },
  well: { yard: [{ kind: 'well', weight: 2 }, { kind: 'fountain', weight: 2 }, { kind: 'none', weight: 1 }], garden: [{ kind: 'well', weight: 2 }, { kind: 'fountain', weight: 2 }, { kind: 'none', weight: 1 }], lane: [{ kind: 'well', weight: 2 }, { kind: 'cart', weight: 2 }, { kind: 'none', weight: 1 }] },
  bench: { street: [{ kind: 'bench', weight: 3 }, { kind: 'planter', weight: 1 }, { kind: 'none', weight: 1 }], garden: [{ kind: 'bench', weight: 3 }, { kind: 'flowers', weight: 1 }, { kind: 'none', weight: 1 }] },
  bush: { garden: [{ kind: 'bush', weight: 3 }, { kind: 'flowers', weight: 2 }, { kind: 'none', weight: 1 }] },
  tree: { yard: own('tree'), garden: own('tree') },
};

/**
 * The variants a prop of `kind` takes at `place` (T645): the table's, those for a tall building only where `tall`; a kind of the library not
 * in the table its own model or nothing; a kind with no class (the skylight, the roof's) none: it stays the set's.
 */
export function propVariants(kind: BrickProp, place: PropPlace | undefined, tall = false): PropVariant[] {
  if (PROP_CLASS[kind] === undefined) return [];
  const list = (place && PROP_VARIANTS[kind]?.[place]) || own(kind);
  return list.filter((v) => (v.kind === 'none' || PROP_CLASS[v.kind] !== undefined) && (!v.tall || tall)).map((v) => ({ ...v }));
}

/** The kinds of the library that may stand in the place of a prop of `kind` at `place`, on any building (what the Sculptor is asked for). */
export function variantsOf(kind: BrickProp, place: PropPlace | undefined): BrickProp[] {
  return propVariants(kind, place, true).flatMap((v) => (v.kind === 'none' ? [] : [v.kind]));
}

/** Whether a prop kind is drawn only as a model of the library or nothing (T645): every kind with a class; the skylight stays the set's. */
export const propShown = (kind: BrickProp): boolean => PROP_CLASS[kind] !== undefined;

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

/** The model of the library a universe's complexes of a setting wear for a prop kind (T595): the Sculptor's request, by this id. */
export const propModelId = (setting: string, kind: BrickProp): string => `prop-${setting}-${kind}`;

/**
 * The kinds whose place takes a model of the library of their class when the universe has none of its own (T645, the author's 1/12: «alberi
 * e cespugli a voxel diventano il modello della libreria della loro classe o niente»), by class.
 */
export const PROP_STAND_IN: Readonly<Partial<Record<BrickProp, string>>> = { tree: 'tree', bush: 'bush' };

/** The Artist's vote from which a model is approved (the Sculptor's `model.judge`: 7 of 10). */
const APPROVED = 7;

/**
 * The model of the library a prop of `kind` wears where `prop-<setting>-<kind>` is not (T645): of its class (`PROP_STAND_IN`), the one the
 * Artist voted highest among the approved, else the seed's model of the class (its id the class's); never a model of the studio, of a terrain,
 * of another prop or of a complex. Undefined for the other kinds, or where the library has none.
 */
export function propStandIn(kind: BrickProp, library: Readonly<Record<string, { class?: string; score?: number } | undefined>>, has: (id: string) => boolean): string | undefined {
  const cls = PROP_STAND_IN[kind];
  if (!cls) return undefined;
  const ids = Object.keys(library).filter((id) => library[id]?.class === cls && !/^(corona|terreno|prop|complex)-/.test(id) && has(id));
  const voted = ids.filter((id) => (library[id]?.score ?? 0) >= APPROVED).sort((a, b) => (library[b]?.score ?? 0) - (library[a]?.score ?? 0) || (a < b ? -1 : a > b ? 1 : 0));
  return voted[0] ?? (ids.includes(cls) ? cls : undefined);
}

/** Whether a brick's props may be replaced: one bay, outdoors, a place a prop stands on. */
export const replaceable = (b: Pick<BrickSpec, 'size' | 'props' | 'tags'>): boolean => b.size.every((s) => s === 1) && !!b.props?.length && propPlace(b) !== undefined;

/** The prop kinds a set's bricks may wear from the library, their variants included (what the universe asks the Sculptor for). */
export function wantedProps(bricks: ReadonlyArray<Pick<BrickSpec, 'size' | 'props' | 'tags'>>): BrickProp[] {
  const out = new Set<BrickProp>();
  for (const b of bricks) if (replaceable(b)) for (const p of b.props ?? []) for (const k of variantsOf(p.kind, propPlace(b))) out.add(k);
  return [...out].sort();
}

/** A piece of the library for a prop kind: its voxels at the set's density (`furniturePiece` at 16 voxels a tile) and the model it is. */
export type PropPiece = FurniturePiece & { model: string };

/** The band of a bay's sides its faces are read on (`sideFace`: two layers and the first inside): a model of the library never enters it. */
export const PROP_BAND = 3;
/** The most colours a piece brings into a complex (its palette is the complex's, at most 255). */
export const PROP_COLOURS = 16;

/** A prop dressed with a model: where its voxels go in the bay as written (t = 0), with the index of their colour in `colours`. */
interface PropFit {
  /** The bay as written with the set's prop away and the model in (the piece's voxels as the prop's first letter): what the proof walked. */
  cells: Uint8Array;
  /** The model's voxels: 0 none, else 1 + the index of its colour. */
  paint: Uint8Array;
  colours: string[];
  box: [number, number, number, number, number, number];
}

/** The piece's colours (hex, without `#`), by code. */
function pieceColours(p: FurniturePiece): Map<number, string> {
  const out = new Map<number, string>();
  for (let c = 1; c < p.alphabet.length; c++) {
    const col = p.palette[p.alphabet[c]]?.color;
    if (col && !p.palette[p.alphabet[c]]?.hidden) out.set(c, col.replace('#', '').slice(0, 6).toLowerCase());
  }
  return out;
}

/** Whether a face as dressed keeps the brick's: the same kind, and a passage at the same height as wide or wider (its neighbours still meet it). */
export function faceKeeps(was: Face, now: Face): boolean {
  if (was.k !== now.k) return false;
  if (was.k === 'P' && now.k === 'P') return was.h === now.h && was.io === now.io && now.u0 <= was.u0 && now.u1 >= was.u1;
  if (was.k === 'D' && now.k === 'D') return was.h === now.h && now.u0 <= was.u0 && now.u1 >= was.u1;
  return faceText(was) === faceText(now);
}

const fits = new Map<string, PropFit | null>();
const FITS_KEPT = 512;

/** A print of a piece's voxels and colours (what a fit is a fit of). */
function pieceHash(p: FurniturePiece): number {
  let h = hash32(p.X, p.Y, p.Z);
  for (let i = 0; i < p.cells.length; i += 7) h = hash32(h, p.cells[i], i);
  for (const c of pieceColours(p).values()) h = hash32(h, parseInt(c, 16) | 0);
  return h;
}

/**
 * The apron before the middle of an open side of a bay (voxels): where a body comes in from a neighbour's door, which the faces of this bay do
 * not see (the set's own props keep off it: «niente davanti al mezzo di un lato», D8 of T568). A model of the library never stands there.
 */
export const PROP_APRON = { depth: 8, half: 7 } as const;

/**
 * Where in a bay (t = 0) what a model holds at a man's height may stand (1) or not (0), 32 × 32: out of the band of the sides (`PROP_BAND`)
 * and of the apron of every side that is a passage (`PROP_APRON`). Above a man's height (a crown, a canopy) only the band counts.
 */
export function propFloor(faces: readonly Face[]): Uint8Array {
  const lo = PROP_BAND, hi = BAY - 1 - PROP_BAND;
  const free = new Uint8Array(BAY * BAY);
  for (let y = lo; y <= hi; y++) for (let x = lo; x <= hi; x++) free[x + y * BAY] = 1;
  faces.forEach((f, d) => {
    if (f.k !== 'P' && f.k !== 'D') return;
    const mid = (f.u0 + f.u1) / 2;
    const u0 = Math.max(f.u0, Math.floor(mid - PROP_APRON.half)), u1 = Math.min(f.u1, Math.ceil(mid + PROP_APRON.half - 1));
    for (let v = 0; v < PROP_APRON.depth; v++)
      for (let u = u0; u <= u1; u++) {
        const [x, y] = d === 0 ? [BAY - 1 - v, u] : d === 2 ? [v, u] : d === 1 ? [u, BAY - 1 - v] : [u, v];
        free[x + y * BAY] = 0;
      }
  });
  return free;
}

/** A piece resampled at a scale: its voxels by colour index, the columns it holds at a man's height, its footprint. */
interface Scaled {
  W: number;
  D: number;
  H: number;
  at: (x: number, y: number, z: number) => number | undefined;
  low: Array<[number, number]>;
  box: [number, number, number, number];
  lowCentre: [number, number];
}

function scaled(piece: FurniturePiece, s: number, index: ReadonlyMap<number, number>, lowH: number): Scaled | undefined {
  const W = Math.max(1, Math.floor(piece.X * s)), D = Math.max(1, Math.floor(piece.Y * s)), H = Math.max(1, Math.floor(piece.Z * s));
  const at = (x: number, y: number, z: number) => index.get(piece.cells[Math.min(piece.X - 1, Math.floor(x / s)) + Math.min(piece.Y - 1, Math.floor(y / s)) * piece.X + Math.min(piece.Z - 1, Math.floor(z / s)) * piece.X * piece.Y]);
  const lowSet = new Set<number>();
  let x0 = W, y0 = D, x1 = -1, y1 = -1;
  for (let z = 0; z < H; z++)
    for (let y = 0; y < D; y++)
      for (let x = 0; x < W; x++) {
        if (at(x, y, z) === undefined) continue;
        if (z < lowH) lowSet.add(x + y * W);
        (x0 = Math.min(x0, x)), (y0 = Math.min(y0, y)), (x1 = Math.max(x1, x)), (y1 = Math.max(y1, y));
      }
  if (x1 < 0) return undefined;
  const low = [...lowSet].map((i): [number, number] => [i % W, Math.floor(i / W)]);
  const lowCentre: [number, number] = low.length ? [low.reduce((n, c) => n + c[0], 0) / low.length, low.reduce((n, c) => n + c[1], 0) / low.length] : [(x0 + x1) / 2, (y0 + y1) / 2];
  return { W, D, H, at, low, box: [x0, y0, x1, y1], lowCentre };
}

/**
 * Where a scaled piece goes in a bay (its offset), or undefined: its whole footprint inside the band of the sides, what it holds at a man's
 * height on the free floor (`propFloor`), the nearest to where the set's prop stood.
 */
function placeOf(p: Scaled, floor: Uint8Array, centre: [number, number], keeps?: (ox: number, oy: number) => boolean): [number, number] | undefined {
  const lo = PROP_BAND, hi = BAY - 1 - PROP_BAND;
  const all: Array<{ at: [number, number]; dist: number }> = [];
  for (let oy = lo - p.box[1]; oy + p.box[3] <= hi; oy++)
    for (let ox = lo - p.box[0]; ox + p.box[2] <= hi; ox++) {
      if (!p.low.every(([x, y]) => floor[x + ox + (y + oy) * BAY])) continue;
      all.push({ at: [ox, oy], dist: (ox + p.lowCentre[0] - centre[0]) ** 2 + (oy + p.lowCentre[1] - centre[1]) ** 2 });
    }
  // The nearest first; in a bay of passage the nearest that leaves the way (`keeps`): against a side, never in the middle.
  all.sort((a, b) => a.dist - b.dist || a.at[1] - b.at[1] || a.at[0] - b.at[0]);
  return all.find((c) => !keeps || keeps(c.at[0], c.at[1]))?.at;
}

/**
 * The way a model leaves in a bay of passage (T697, V1 of docs/design/reti-su-piu-blocchi.md): one tile (`BRICK_VPT`), or the way the bay
 * had without it where that was narrower. In `aurora` every cart stood in the middle of its lane and left 0,56-0,63 tiles a side: a body of
 * 0,44 passed by a hair, a person of the world (0,70) not at all.
 */
export const PROP_WAY = BRICK_VPT;

/** The places a bay is a way through (a street, a lane): there a model leaves `PROP_WAY` between its passages. */
export const PASSAGE_PLACES: ReadonlySet<PropPlace> = new Set(['street', 'lane']);

/** What a kerb is (voxels): the obstacles of a way stand higher than it over the prop's floor. */
const KERB = 3;

/** A passage of a bay as the way reads it (t = 0): its side and its run along that side. */
export interface WayMouth {
  d: number;
  u0: number;
  u1: number;
}

export const wayMouths = (faces: readonly Face[]): WayMouth[] => faces.flatMap((f, d) => (f.k === 'P' || f.k === 'D' ? [{ d, u0: f.u0, u1: f.u1 }] : []));

/**
 * Whether a square body of side `w` voxels goes in a bay (32 × 32 columns, `blocked` 1 where something stands at a man's height) from the
 * passage `a` to the passage `b`: at a passage the body stands against its side, within its run.
 */
export function wayGoes(blocked: Uint8Array, a: WayMouth, b: WayMouth, w: number): boolean {
  const N = BAY - w + 1;
  if (N <= 0) return false;
  // The sums of the blocked columns, so a body's square is read at once.
  const S = new Int32Array((BAY + 1) * (BAY + 1));
  for (let y = 0; y < BAY; y++) for (let x = 0; x < BAY; x++) S[x + 1 + (y + 1) * (BAY + 1)] = blocked[x + y * BAY] + S[x + (y + 1) * (BAY + 1)] + S[x + 1 + y * (BAY + 1)] - S[x + y * (BAY + 1)];
  const free = (x: number, y: number) => S[x + w + (y + w) * (BAY + 1)] - S[x + (y + w) * (BAY + 1)] - S[x + w + y * (BAY + 1)] + S[x + y * (BAY + 1)] === 0;
  const at = (m: WayMouth, x: number, y: number) => {
    const [side, u] = m.d === 0 ? [x === N - 1, y] : m.d === 2 ? [x === 0, y] : m.d === 1 ? [y === N - 1, x] : [y === 0, x];
    return side && u >= m.u0 && u + w - 1 <= m.u1;
  };
  const seen = new Uint8Array(N * N);
  const queue: number[] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (at(a, x, y) && free(x, y)) (seen[x + y * N] = 1), queue.push(x + y * N);
  for (let h = 0; h < queue.length; h++) {
    const i = queue[h], x = i % N, y = Math.floor(i / N);
    if (at(b, x, y)) return true;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
      if (nx < 0 || ny < 0 || nx >= N || ny >= N || seen[nx + ny * N] || !free(nx, ny)) continue;
      seen[nx + ny * N] = 1;
      queue.push(nx + ny * N);
    }
  }
  return false;
}

/** The widest square body (up to `PROP_WAY`) that goes from passage `a` to `b` (0 none). */
function wayWidth(blocked: Uint8Array, a: WayMouth, b: WayMouth): number {
  for (let w = PROP_WAY; w > 0; w--) if (wayGoes(blocked, a, b, w)) return w;
  return 0;
}

/**
 * The ways of a bay of passage before a model stands in it (T697): every pair of its passages one of which is as wide as `PROP_WAY` (a street's
 * or a lane's run, not only a door), with the body that went from one to the other then; what a model must leave.
 */
interface Way {
  a: WayMouth;
  b: WayMouth;
  w: number;
}

function waysOf(blocked: Uint8Array, faces: readonly Face[]): Way[] {
  const mouths = wayMouths(faces);
  const out: Way[] = [];
  for (let i = 0; i < mouths.length; i++)
    for (let j = i + 1; j < mouths.length; j++) {
      const a = mouths[i], b = mouths[j];
      if (a.u1 - a.u0 + 1 < PROP_WAY && b.u1 - b.u0 + 1 < PROP_WAY) continue;
      const w = wayWidth(blocked, a, b);
      if (w > 0) out.push({ a, b, w });
    }
  return out;
}

/** The columns of a bay (t = 0) where something stands at a man's height over the floor `z0`, higher than a kerb. */
function blockedColumns(cells: Uint8Array, z0: number): Uint8Array {
  const out = new Uint8Array(BAY * BAY);
  for (let z = z0 + KERB; z < Math.min(STOREY, z0 + MAN_HEIGHT); z++)
    for (let i = 0; i < BAY * BAY; i++) if (cells[i + z * BAY * BAY]) out[i] = 1;
  return out;
}

/** What stands at a man's height over a floor (voxels): the body (`BODY_H`) and a step. */
const MAN_HEIGHT = BODY_H + 2;

/** The scales a piece is tried at, the largest that holds first. */
const PROP_SCALES = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4];

/**
 * The fit of a piece in the place of a prop of a brick (t = 0), or undefined where none holds: the set's prop away, the piece set where it
 * stood, as near as the floor lets it (`placeOf`: within the band of the sides, and what it holds at a man's height off the aprons of the
 * open ones), its bottom on the prop's floor, the largest of `PROP_SCALES` that holds; only into air. It holds if the bay keeps its faces
 * (`faceKeeps`, the floor too) and the kernel's walk crosses it as before (`walkBrick`, at the universe's storey).
 */
export function propFit(set: BrickSet, b: Brick, prop: number, piece: PropPiece, storey = STOREY): PropFit | undefined {
  const spec = b.props?.[prop];
  if (!spec || !replaceable(b)) return undefined;
  const key = `${set.spec.setting}|${set.patterns.length}|${b.name}|${hash32(...b.voxels.cells.subarray(0, 2048))}|${prop}|${piece.model}|${piece.X},${piece.Y},${piece.Z}|${pieceHash(piece)}|${storey}`;
  const hit = fits.get(key);
  if (hit !== undefined) return hit ?? undefined;
  const made = fitNow(set, b, spec.letters, piece, storey);
  if (fits.size >= FITS_KEPT) fits.delete(fits.keys().next().value!);
  fits.set(key, made ?? null);
  return made;
}

function fitNow(set: BrickSet, b: Brick, letters: string, piece: PropPiece, storey: number): PropFit | undefined {
  const box = propBox(set.spec, b.voxels, letters);
  if (!box) return undefined;
  const colours = pieceColours(piece);
  if (!colours.size || colours.size > PROP_COLOURS) return undefined;
  const codes = new Set([...letters].map((l) => set.alphabet.indexOf(l)).filter((i) => i > 0));
  const solid = set.alphabet.indexOf(letters[0]);
  const base = new Uint8Array(b.voxels.cells);
  for (let i = 0; i < base.length; i++) if (codes.has(base[i])) base[i] = 0;
  const faces0 = [0, 1, 2, 3].map((d) => sideFace(b.voxels, d, b.indoor));
  const floor0 = bottomFace(b.voxels);
  const floor = propFloor(faces0);
  const z0 = box[2];
  const width = BAY - 2 * PROP_BAND;
  const s0 = Math.min(1, width / piece.X, width / piece.Y, (STOREY - z0) / piece.Z);
  const list = [...colours.values()];
  const index = new Map([...colours.entries()].map(([c, col]) => [c, list.indexOf(col)]));
  const centre: [number, number] = [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2];
  // A bay of passage (T697): the ways it had without the prop, which the model leaves as wide (`PROP_WAY` at most).
  const before = PASSAGE_PLACES.has(propPlace(b)!) ? blockedColumns(base, z0) : undefined;
  const ways = before ? waysOf(before, faces0) : [];
  for (const k of PROP_SCALES) {
    const sp = scaled(piece, s0 * k, index, MAN_HEIGHT);
    const keeps = sp && ways.length ? (ox: number, oy: number) => {
      const blocked = new Uint8Array(before!);
      for (const [x, y] of sp.low) blocked[x + ox + (y + oy) * BAY] = 1;
      return ways.every((w) => wayGoes(blocked, w.a, w.b, w.w));
    } : undefined;
    const off = sp ? placeOf(sp, floor, centre, keeps) : undefined;
    if (!sp || !off) continue;
    const cells = new Uint8Array(base);
    const paint = new Uint8Array(base.length);
    let n = 0;
    let bx0 = BAY, by0 = BAY, bz0 = STOREY, bx1 = -1, by1 = -1, bz1 = -1;
    for (let z = 0; z < sp.H; z++)
      for (let y = 0; y < sp.D; y++)
        for (let x = 0; x < sp.W; x++) {
          const ci = sp.at(x, y, z);
          if (ci === undefined) continue;
          const X = off[0] + x, Y = off[1] + y, Zv = z0 + z;
          if (Zv >= STOREY) continue;
          const at = X + Y * BAY + Zv * BAY * BAY;
          if (cells[at] !== 0) continue;
          cells[at] = solid;
          paint[at] = ci + 1;
          n++;
          (bx0 = Math.min(bx0, X)), (by0 = Math.min(by0, Y)), (bz0 = Math.min(bz0, Zv)), (bx1 = Math.max(bx1, X)), (by1 = Math.max(by1, Y)), (bz1 = Math.max(bz1, Zv));
        }
    if (!n) continue;
    const v = new BrickVoxels(BAY, BAY, STOREY, cells);
    if (![0, 1, 2, 3].every((d) => faceKeeps(faces0[d], sideFace(v, d, b.indoor))) || faceText(bottomFace(v)) !== faceText(floor0)) continue;
    if (walkBrick(set, { ...b, voxels: v }, storey).length) continue;
    return { cells, paint, colours: list, box: [bx0, by0, bz0, bx1, by1, bz1] };
  }
  return undefined;
}

/** A prop of a bay that wears a model (T595): the bay, the prop of its brick, the kind it became, the model, its box in the complex's voxels. */
export interface DressedProp {
  bay: number;
  prop: number;
  kind: BrickProp;
  model: string;
  box: PropRecord['box'];
}

/**
 * What the props of a complex did (T595, T645): the props dressed with a model; the places left empty (`none`: the variant drawn was nothing,
 * or none of its variants has a model that fits); the props kept as the set had them (a kind the library does not replace, the skylight; a
 * brick of more bays).
 */
export interface PropsRun {
  dressed: DressedProp[];
  none: Array<{ bay: number; prop: number }>;
  kept: number;
}

/** What the complex's grid gives the props: its cells (32 voxels a storey, before the stretch), the code of a colour. */
export interface PropsGrid {
  X: number;
  Y: number;
  cells: Uint8Array;
  /** The code of a colour of a model in the complex's palette (`Colours.code`), or undefined when no code is left. */
  code: (key: string, name: string, colour: string) => number | undefined;
}

/**
 * The props of a woven complex (T595, T645): the set's voxels of a prop are never drawn, they only say a place. Every bay of a brick whose props
 * may be replaced (`replaceable`), every prop of a kind the library replaces (`propShown`): its voxels away, and in its place a variant by place
 * and by the building's height (`propVariants`, `tall`) among those with a piece and a fit (`propFit`) and nothing, drawn by weight from the seed
 * and the bay; the model's voxels turned as the bay's pattern is. Where no model is (offline, the library without it) the place stays empty.
 * Before the two passes (as the set's prop stood). `only`: the bays whose props may wear a model (in the others the place stays empty: the
 * complex's proof found a way a model closes, complex.ts). `tall`: whether the building under a bay is tall (`PROP_TALL`, a landmark).
 */
export function dressProps(set: BrickSet, w: Fabric, grid: PropsGrid, pieces: Readonly<Partial<Record<BrickProp, PropPiece>>>, seed: number, storey = STOREY, only?: (bay: number) => boolean, tall?: (bay: number) => boolean): PropsRun {
  const out: PropsRun = { dressed: [], none: [], kept: 0 };
  const { X, Y } = w;
  const GX = grid.X, GY = grid.Y;
  const turned = new Map<string, { cells: BrickVoxels; paint: BrickVoxels } | undefined>();
  for (let i = 0; i < w.at.length; i++) {
    const p: Pattern = set.patterns[w.at[i]];
    const b = p.brick;
    if (!b.props?.length) continue;
    if (!replaceable(b)) {
      out.kept += b.props.length;
      continue;
    }
    const place = propPlace(b);
    const bx = i % X, by = Math.floor(i / X) % Y, bz = Math.floor(i / (X * Y));
    const at = (x: number, y: number, z: number) => bx * BAY + x + (by * BAY + y) * GX + (bz * STOREY + z) * GX * GY;
    const high = !!tall?.(i);
    b.props.forEach((spec, k) => {
      if (!propShown(spec.kind)) return void out.kept++;
      // The set's voxels of the prop away, whatever stands in its place.
      const letters = new Set([...spec.letters].map((l) => set.alphabet.indexOf(l)).filter((c) => c > 0));
      for (let z = 0; z < STOREY; z++) for (let y = 0; y < BAY; y++) for (let x = 0; x < BAY; x++) if (letters.has(p.voxels.cells[x + y * BAY + z * BAY * BAY])) grid.cells[at(x, y, z)] = 0;
      const empty = () => void out.none.push({ bay: i, prop: k });
      if (only && !only(i)) return empty();
      const options = propVariants(spec.kind, place, high).flatMap((v): Array<{ weight: number; kind: PropChoice; piece?: PropPiece; fit?: PropFit }> => {
        if (v.kind === 'none') return [{ weight: v.weight, kind: v.kind }];
        const piece = pieces[v.kind];
        const fit = piece ? propFit(set, b, k, piece, storey) : undefined;
        return piece && fit ? [{ weight: v.weight, kind: v.kind, piece, fit }] : [];
      });
      const pick = pickWeighted(options, hash32(seed, 5961, i, k));
      if (!pick || pick.kind === 'none' || !pick.piece || !pick.fit) return empty();
      const { kind, piece, fit } = pick;
      // The model's colours in the complex's palette: all of them, or the place stays empty.
      const codes = fit.colours.map((c) => grid.code(`prop:${piece.model}:${c}`, PROP_WORDS[kind].name, c));
      if (codes.some((c) => c === undefined)) return empty();
      const tk = `${b.name}|${k}|${kind}|${p.t}`;
      if (!turned.has(tk)) {
        const fitV = new BrickVoxels(BAY, BAY, STOREY, fit.cells), paintV = new BrickVoxels(BAY, BAY, STOREY, fit.paint);
        turned.set(tk, { cells: transform(fitV, p.t), paint: transform(paintV, p.t) });
      }
      const t = turned.get(tk)!;
      let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -1, y1 = -1, z1 = -1;
      for (let z = 0; z < STOREY; z++)
        for (let y = 0; y < BAY; y++)
          for (let x = 0; x < BAY; x++) {
            const c = t.paint.cells[x + y * BAY + z * BAY * BAY];
            const g = at(x, y, z);
            if (c && grid.cells[g] === 0) {
              grid.cells[g] = codes[c - 1]!;
              const gx = bx * BAY + x, gy = by * BAY + y, gz = bz * STOREY + z;
              (x0 = Math.min(x0, gx)), (y0 = Math.min(y0, gy)), (z0 = Math.min(z0, gz)), (x1 = Math.max(x1, gx)), (y1 = Math.max(y1, gy)), (z1 = Math.max(z1, gz));
            }
          }
      if (x1 < 0) return empty();
      out.dressed.push({ bay: i, prop: k, kind, model: piece.model, box: [x0, y0, z0, x1, y1, z1] });
    });
  }
  return out;
}
