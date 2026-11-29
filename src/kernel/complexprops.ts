// The props of a complex from their tags (T595, M5 of docs/design/strutture-modulari.md § 11; the author's 29/11: «sostituire quei bruttissimi
// alberi e cespugli con il corrispettivo già disegnato e approvato dall'artista … per tutti i props, e se manca crearlo»). Every brick of a
// structural set says the props it carries, by kind and by letters (`BrickSpec.props`, T591): what the kernel finds in its voxels. Here a prop
// of a bay of one bay (a yard, a garden, a street, a terrace) is replaced by the model of the library the universe has for its kind
// (`prop-<setting>-<kind>`: the Sculptor's request, worn from the library by `model.reuse` or sculpted if none fits, ModelDirector), and a
// brick-prop repeated everywhere takes a variant by place (the author's «transenna» of neapolis, the poles of the laundry with their striped
// line: on a terrace the laundry hung out or a wash-house under its canopy; in a yard the well or the fountain).
//
// A model is fitted in its bay as the set's prop stood, never in the band of the sides the faces are read on (so a passage stays as wide as
// the wave knew it), scaled down to the room it has; the bay as dressed passes the brick's proof again (`walkBrick`: from a passage to every
// other) with faces that keep the brick's (a passage as wide or wider), or the set's prop stays. Then the complex's proof walks it all.
// Pure: a function of (set, wave, pieces, seed): the same voxels on every machine.

import { hash32 } from './rng';
import { BAY, BODY_H, STOREY, bottomFace, BrickVoxels, faceText, propBox, sideFace, transform, type Brick, type BrickProp, type BrickSet, type BrickSpec, type Face, type Fabric, type Pattern } from './bricks';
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
  antenna: { name: 'antenna sul tetto', look: 'an antenna on a flat roof' },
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
 * The variants of a prop by place (the author's 29/11): what may stand where the set put a kind, the kind itself among them. A bay draws one
 * of those whose model the library has and that fits it; a kind not here is replaced by its own model only.
 */
export const PROP_VARIANTS: Readonly<Partial<Record<BrickProp, Partial<Record<PropPlace, readonly BrickProp[]>>>>> = {
  laundry: { roof: ['laundry', 'washhouse'], yard: ['laundry', 'washhouse'] },
  barrier: { roof: ['laundry', 'washhouse'], yard: ['laundry', 'barrier'], street: ['barrier', 'bench'], lane: ['barrier', 'bench'] },
  well: { yard: ['well', 'fountain'], garden: ['well', 'fountain'], lane: ['well', 'cart'] },
  bench: { street: ['bench', 'planter'], garden: ['bench', 'flowers'] },
  bush: { garden: ['bush', 'flowers'] },
  tank: { roof: ['tank', 'washhouse'] },
};

/** The kinds that may stand in the place of a prop of `kind` at `place`, with a class of the library. */
export function variantsOf(kind: BrickProp, place: PropPlace | undefined): BrickProp[] {
  const list = (place && PROP_VARIANTS[kind]?.[place]) || [kind];
  return list.filter((k) => PROP_CLASS[k] !== undefined);
}

/** The model of the library a universe's complexes of a setting wear for a prop kind (T595): the Sculptor's request, by this id. */
export const propModelId = (setting: string, kind: BrickProp): string => `prop-${setting}-${kind}`;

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
function placeOf(p: Scaled, floor: Uint8Array, centre: [number, number]): [number, number] | undefined {
  const lo = PROP_BAND, hi = BAY - 1 - PROP_BAND;
  let best: [number, number] | undefined, bestDist = Infinity;
  for (let oy = lo - p.box[1]; oy + p.box[3] <= hi; oy++)
    for (let ox = lo - p.box[0]; ox + p.box[2] <= hi; ox++) {
      const dist = (ox + p.lowCentre[0] - centre[0]) ** 2 + (oy + p.lowCentre[1] - centre[1]) ** 2;
      if (dist >= bestDist) continue;
      if (p.low.every(([x, y]) => floor[x + ox + (y + oy) * BAY])) (best = [ox, oy]), (bestDist = dist);
    }
  return best;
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
  for (const k of PROP_SCALES) {
    const sp = scaled(piece, s0 * k, index, MAN_HEIGHT);
    const off = sp ? placeOf(sp, floor, centre) : undefined;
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

/** What the props of a complex did: the props dressed with a model, the ones kept as the set had them (no model, no fit, no colour left). */
export interface PropsRun {
  dressed: DressedProp[];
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
 * The props of a woven complex dressed with the models of the library (T595): every bay of a brick whose props may be replaced
 * (`replaceable`), every prop of it, a variant by place (`variantsOf`) among those with a piece and a fit (`propFit`), drawn from the seed and
 * the bay; the set's prop away and the model's voxels in, turned as the bay's pattern is. Before the two passes (as the set's prop stood).
 * `only`: the bays whose props may wear a model (the others keep the set's: the complex's proof found a way they close, complex.ts).
 */
export function dressProps(set: BrickSet, w: Fabric, grid: PropsGrid, pieces: Readonly<Partial<Record<BrickProp, PropPiece>>>, seed: number, storey = STOREY, only?: (bay: number) => boolean): PropsRun {
  const out: PropsRun = { dressed: [], kept: 0 };
  const { X, Y } = w;
  const GX = grid.X, GY = grid.Y;
  const turned = new Map<string, { cells: BrickVoxels; paint: BrickVoxels } | undefined>();
  for (let i = 0; i < w.at.length; i++) {
    const p: Pattern = set.patterns[w.at[i]];
    const b = p.brick;
    if (!replaceable(b)) continue;
    if (only && !only(i)) {
      out.kept += b.props?.length ?? 0;
      continue;
    }
    const place = propPlace(b);
    const bx = i % X, by = Math.floor(i / X) % Y, bz = Math.floor(i / (X * Y));
    (b.props ?? []).forEach((spec, k) => {
      const options = variantsOf(spec.kind, place).flatMap((kind) => {
        const piece = pieces[kind];
        const fit = piece ? propFit(set, b, k, piece, storey) : undefined;
        return piece && fit ? [{ kind, piece, fit }] : [];
      });
      if (!options.length) return void out.kept++;
      const pick = options[hash32(seed, 5961, i, k) % options.length];
      // The model's colours in the complex's palette: all of them, or the set's prop stays.
      const codes = pick.fit.colours.map((c) => grid.code(`prop:${pick.piece.model}:${c}`, PROP_WORDS[pick.kind].name, c));
      if (codes.some((c) => c === undefined)) return void out.kept++;
      const tk = `${b.name}|${k}|${pick.kind}|${p.t}`;
      if (!turned.has(tk)) {
        const fitV = new BrickVoxels(BAY, BAY, STOREY, pick.fit.cells), paintV = new BrickVoxels(BAY, BAY, STOREY, pick.fit.paint);
        turned.set(tk, { cells: transform(fitV, p.t), paint: transform(paintV, p.t) });
      }
      const t = turned.get(tk)!;
      const letters = new Set([...spec.letters].map((l) => set.alphabet.indexOf(l)).filter((c) => c > 0));
      let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -1, y1 = -1, z1 = -1;
      for (let z = 0; z < STOREY; z++)
        for (let y = 0; y < BAY; y++)
          for (let x = 0; x < BAY; x++) {
            const src = x + y * BAY + z * BAY * BAY;
            const at = bx * BAY + x + (by * BAY + y) * GX + (bz * STOREY + z) * GX * GY;
            if (letters.has(p.voxels.cells[src])) grid.cells[at] = 0;
            const c = t.paint.cells[src];
            if (c && grid.cells[at] === 0) {
              grid.cells[at] = codes[c - 1]!;
              const gx = bx * BAY + x, gy = by * BAY + y, gz = bz * STOREY + z;
              (x0 = Math.min(x0, gx)), (y0 = Math.min(y0, gy)), (z0 = Math.min(z0, gz)), (x1 = Math.max(x1, gx)), (y1 = Math.max(y1, gy)), (z1 = Math.max(z1, gz));
            }
          }
      if (x1 < 0) return void out.kept++;
      out.dressed.push({ bay: i, prop: k, kind: pick.kind, model: pick.piece.model, box: [x0, y0, z0, x1, y1, z1] });
    });
  }
  return out;
}
