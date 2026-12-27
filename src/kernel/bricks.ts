// The structural set of the modular structures (T591, ADR-0295; docs/design/strutture-modulari.md § 4, § 11 M1, § 14): the bricks (`Brick`,
// «tasselli») a complex is woven of, as a module of the universe. A set says only the structure — rooms, corridors, doors, stairs, the stair
// core, porticoes, yards, gardens, terraces — and one set serves a whole setting: the look of a building is its typology's (M3) and the
// passes over the mass (the facades and the roofs, M2).
//
// The format (the author's D9, rule 5): a module of kind `data` whose manifest has `bricks` (`BrickSetSpec`): the letters of the structure
// (with the part of a building's palette that repaints each), and every brick with its size in bays, its weight, the letters of the massing it
// may stand on (`roles`), the seams a body walks through, the bays where nobody stands (`void`), what it is (`tags`) and the props it carries
// (`props`, by their letters); its look is a MarkovJunior program in the module's folder (`program`, rule 11). The module is self-contained:
// copied into another universe it brings its set whole. The faces are never declared: the kernel runs every program and reads them from the
// voxels (T543's tables), builds the patterns of the solver (the eight symmetries, as MarkovJunior's tile model) and checks the set; the walk
// of the kernel proves it (brickproof.ts). What the wave places, room by room, is read by brickfabric.ts.

import type { FileMap } from './types';
import { compileMjx } from '../mj/model';
import { runMjx } from '../mj/run';
import { DX, DY, DZ } from '../mj/wfc';

/** Voxels of a bay's side (2 tiles at 16 a tile) and of a storey (T522, T543). */
export const BAY = 32;
export const STOREY = 32;
export const BRICK_VPT = 16;
/** A door's width and a body's height in voxels at 16 a tile, and the step of a face (`stepOf(16)`, T543). */
export const DOOR_W = 11;
export const BODY_H = 26;
export const FACE_STEP = 3;

/** The families of bricks: what the solver, the graph and the masks tell apart. */
export const BRICK_FAMILIES = ['street', 'yard', 'portico', 'room', 'corridor', 'stair', 'core', 'turret', 'roof', 'bridge', 'xstair', 'air'] as const;
export type BrickFamily = (typeof BRICK_FAMILIES)[number];

/**
 * What a brick is (the author's 29/11, point 1): read by the kernel and written in the record of a complex, so the Scenografo and who comes
 * after know what stands where.
 */
export const BRICK_TAGS = [
  'room', 'entrance', 'door', 'corridor', 'stair', 'stairwell', 'turret', 'outdoor-stair', 'fire-escape', 'mezzanine', 'terrace', 'roof',
  'yard', 'garden', 'fence', 'street', 'lane', 'portico', 'bridge', 'air',
] as const;
/**
 * What a brick of the underground is (T611, U1 of docs/design/sottosuolo-a-blocchi.md): the earth, the cellars, the sewers and their manholes,
 * the metro's tunnels, its station and its platforms; the cells of a dungeon (T837). Only a set of the underground (`layer: "under"`) says them, beside the surface's tags
 * its bricks share (a cellar is a `room`, its stair a `stair`).
 */
export const UNDER_TAGS = ['earth', 'cellar', 'crypt', 'sewer', 'manhole', 'tunnel', 'station', 'platform', 'cell'] as const;
/** What stands only under a building whose typology asks it (T837, `TypologySpec.cellar`): no other cellar has cells. */
export const ASKED_TAGS: readonly string[] = ['cell'];
export type BrickTag = (typeof BRICK_TAGS)[number] | (typeof UNDER_TAGS)[number];

/**
 * The props a brick may carry (T591). A kind only says that there is a place for a thing there, and the letters of the set that stand in it: what
 * stands is drawn from the list of the universe (T834, worldprops.ts), whatever the kind; the skylight alone is of its roof.
 */
export const BRICK_PROPS = [
  'tree', 'bush', 'flowers', 'laundry', 'barrier', 'lamp', 'bench', 'well', 'fountain', 'cart', 'antenna', 'tank', 'skylight', 'solar-panel',
  'planter', 'pergola', 'washhouse',
] as const;
export type BrickProp = (typeof BRICK_PROPS)[number];

/** The parts of a building's palette a structural letter may take (M3's typology repaints them); a letter without one keeps its colour. */
export const PALETTE_PARTS = ['wall', 'core', 'slab', 'trim', 'terrace', 'frame', 'tread', 'pillar'] as const;
export type PalettePart = (typeof PALETTE_PARTS)[number];

/** The letters of a massing a brick may stand on (T543, T568): what the massing (M2, M4) writes in every bay. */
export const MASSING_ROLES: Readonly<Record<string, string>> = {
  A: 'air', S: 'street', Y: 'yard or lane', G: 'garden', P: 'portico', H: 'room of the ground storey', B: 'room above it', R: 'terrace',
  F: 'slab under a pitched roof', q: 'stair core, ground (landing)', Q: 'stair core, ground (flights)', k: 'stair core, storey (landing)',
  K: 'stair core, storey (flights)', T: 'turret (landing)', V: 'turret (well)', j: 'top of the core (landing)', J: 'top of the core (well)',
  N: 'bridge', x: 'foot of an outdoor stair', u: 'head of an outdoor stair', z: 'over the foot of an outdoor stair', Z: 'over its head',
  // The walls and the towers (T837): a stair that winds in one bay, its lookout on top, a gate through a building.
  i: 'winding stair, ground', I: 'winding stair, storey', W: 'top of a winding stair (its platform)', p: 'gate (a covered passage through a building)',
  o: 'over the passage of a gate (its arches)',
};

/**
 * The letters only the massings of the walls and the towers have (T837): their bricks enter the wave of no other, and no task of the Council is told them
 * (the great works are the author's; an Architect who writes a quarter of houses reads the letters it always read).
 */
export const WALL_LETTERS: ReadonlySet<string> = new Set([...'iIWpo']);

/**
 * The letters of the massing of the underground (T611, U1; the study's § 3): the layers of bays under a complex, one letter a bay, so two
 * spaces under the ground never overlap. Some letters are the surface's with another sense: the layer of the set says which table holds.
 */
export const UNDER_ROLES: Readonly<Record<string, string>> = {
  E: 'earth', C: 'cellar', q: 'foot of a cellar stair (landing)', Q: 'foot of a cellar stair (flights)', W: 'sewer', M: 'manhole',
  s: 'foot of a service stair of the sewers (landing)', Z: 'foot of a service stair (flights)', G: 'tunnel of the metro', I: 'track of a station',
  P: 'platform', p: 'foot of a metro stair (landing)', X: 'foot of a metro stair (flights)', k: 'metro stair under its mouth (landing)',
  K: 'metro stair under its mouth (flights)',
};

/** The layers a structural set is for: over the ground (the complexes; absent says it) or under it (T611). */
export const BRICK_LAYERS = ['surface', 'under'] as const;
export type BrickLayer = (typeof BRICK_LAYERS)[number];

/** The layer of a set, the letters of its massing, the tags it may say, the folder of its programs in the module. */
export const layerOf = (spec: { layer?: unknown }): BrickLayer => (spec.layer === 'under' ? 'under' : 'surface');
export const rolesOfLayer = (layer: BrickLayer): Readonly<Record<string, string>> => (layer === 'under' ? UNDER_ROLES : MASSING_ROLES);
export const tagsOfLayer = (layer: BrickLayer): readonly string[] => (layer === 'under' ? [...BRICK_TAGS, ...UNDER_TAGS] : BRICK_TAGS);
export const programDirOf = (layer: BrickLayer): string => (layer === 'under' ? 'under' : 'bricks');

/** The bounds of a set (rule 7: what the Council will write is bounded). */
export const BRICK_LIMITS = { bricks: 96, letters: 48, side: 3, props: 4, tags: 6, program: 200_000, name: 40 } as const;

export interface BrickLetter {
  /** In the world's language. */
  name: string;
  /** Hex, the colour outside any building. */
  color: string;
  /** The part of a building's palette that repaints it. */
  own?: PalettePart;
}

/** A brick as the module says it. */
export interface BrickSpec {
  name: string;
  family: BrickFamily;
  /** Bays along x, y, and storeys. */
  size: [number, number, number];
  weight: number;
  /** A room, a corridor, a stair, a core: its open sides are inside (they meet a street or a roof only through a door). */
  indoor: boolean;
  /** Its top needs a ceiling (a room); otherwise it is open (a roof, the sky). */
  covered: boolean;
  /** A slab that may stand over an open top (a bridge spans a street). */
  spans?: boolean;
  /** The top or the bottom of its bays is the shaft of a stair core, which only another segment of the core meets. */
  shaft?: { top?: boolean; bottom?: boolean };
  /** The massing's letters each bay may stand on ("x,y,z" of the brick as written, or "*" for all). */
  roles: Record<string, string>;
  /** The inner seams a body walks through (pairs of its bays): the graph of rule 10. */
  walk?: Array<[string, string]>;
  /** Its bays where nobody stands: the well of a stair, of a turret, the air over a mezzanine's room. */
  void?: string[];
  tags: BrickTag[];
  /** The props it carries: the kernel finds them in the voxels by their letters. */
  props?: Array<{ kind: BrickProp; letters: string }>;
  /** What it is, in the world's language. */
  note?: string;
  /** Its MarkovJunior program, a path in the module's folder (`bricks/<name>.xml`). */
  program: string;
  /**
   * A variant of another brick of the set (T595, M5: the set that grows with the world): the same bay with another look (a yard with a
   * pergola, a terrace with a water tower), its faces the brick's own. The wave never sees it: a bay woven with the brick wears it only in a
   * complex of a quarter that says it (`QuarterSpec.variants`, its share), drawn after the wave (`wearVariants`), so the structure of a
   * complex never changes when the set grows, nor does a complex of another quarter.
   */
  variantOf?: string;
}

/** The families whose bricks may have variants (T595): the open bays of one bay, where the look of a quarter is. */
export const VARIANT_FAMILIES: readonly BrickFamily[] = ['street', 'yard', 'roof'];

export interface BrickSetSpec {
  /** The setting (or the planet, M7) the set is for. */
  setting: string;
  /**
   * The layer (T611): `under` for the set of the underground (the manifest's `under`, beside `bricks`), whose bricks stand on the letters of
   * `UNDER_ROLES`, may say the tags of `UNDER_TAGS` and have their programs in `under/<name>.xml`; absent, the surface.
   */
  layer?: BrickLayer;
  /**
   * The height of a storey of the complexes woven of it, in voxels at 16 a tile (T592, D3 A to T568: per universe, the same for all its
   * buildings): the bricks are written at 32 and the kernel stretches a complex's voxels to it (`stretchStoreys`). 32 if it says none.
   */
  storey?: number;
  letters: Record<string, BrickLetter>;
  bricks: BrickSpec[];
}

const NAME_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;
const CELL_RE = /^\d,\d,\d$/;
const PROGRAM_RE: Record<BrickLayer, RegExp> = { surface: /^bricks\/[a-z0-9][a-z0-9-]{0,39}\.xml$/, under: /^under\/[a-z0-9][a-z0-9-]{0,39}\.xml$/ };
const HEX = /^[0-9a-f]{6}$/i;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const has = <T extends string>(list: readonly T[], v: unknown): v is T => typeof v === 'string' && (list as readonly string[]).includes(v);

/**
 * What is wrong with the shape of a manifest's `bricks` or `under` (rule 2: what the Council writes goes through the validator). `want` is the
 * layer the field holds: the set of the underground says `layer: "under"`, the surface's says none (or `surface`); without, either.
 */
export function brickSetErrors(raw: unknown, want?: BrickLayer): string[] {
  const out: string[] = [];
  const field = want === 'under' ? 'under' : 'bricks';
  if (!isObj(raw)) return [`${field} deve essere un oggetto (setting, letters, bricks)`];
  if (raw.layer !== undefined && !has(BRICK_LAYERS, raw.layer)) out.push(`${field}.layer: uno tra ${BRICK_LAYERS.join(', ')}`);
  // The field says the layer its bricks are read in; the layer the set says must be the same.
  const layer = want ?? layerOf(raw);
  if (want && layerOf(raw) !== want) out.push(want === 'under' ? 'under è il set del sottosuolo: vuole layer "under"' : 'bricks è il set della superficie: quello del sottosuolo sta in under');
  const roles = rolesOfLayer(layer);
  const tags = tagsOfLayer(layer);
  const dir = programDirOf(layer);
  if (typeof raw.setting !== 'string' || !NAME_RE.test(raw.setting)) out.push('bricks.setting deve essere un nome semplice (es. "neapolis")');
  const letters = isObj(raw.letters) ? raw.letters : undefined;
  if (!letters) out.push('bricks.letters deve essere un oggetto: lettera → { name, color, own? }');
  else {
    const keys = Object.keys(letters);
    if (keys.length > BRICK_LIMITS.letters) out.push(`bricks.letters: al più ${BRICK_LIMITS.letters} lettere`);
    for (const k of keys) {
      const l = letters[k];
      if (!/^[A-Za-z]$/.test(k)) out.push(`bricks.letters: "${k}" non è una lettera`);
      if (!isObj(l) || typeof l.name !== 'string' || !l.name || typeof l.color !== 'string' || !HEX.test(l.color)) out.push(`bricks.letters.${k}: name e color (rrggbb)`);
      else if (l.own !== undefined && !has(PALETTE_PARTS, l.own)) out.push(`bricks.letters.${k}.own: una tra ${PALETTE_PARTS.join(', ')}`);
    }
  }
  const bricks = Array.isArray(raw.bricks) ? raw.bricks : undefined;
  if (!bricks?.length) return [...out, 'bricks.bricks deve essere una lista non vuota'];
  if (bricks.length > BRICK_LIMITS.bricks) out.push(`bricks.bricks: al più ${BRICK_LIMITS.bricks} tasselli`);
  const names = new Set<string>();
  for (const b of bricks) {
    if (!isObj(b) || typeof b.name !== 'string' || !NAME_RE.test(b.name)) {
      out.push('un tassello senza un nome semplice');
      continue;
    }
    const at = `tassello ${b.name}`;
    if (names.has(b.name)) out.push(`${at}: nome ripetuto`);
    names.add(b.name);
    if (!has(BRICK_FAMILIES, b.family)) out.push(`${at}: family una tra ${BRICK_FAMILIES.join(', ')}`);
    const size = b.size;
    if (!Array.isArray(size) || size.length !== 3 || !size.every((s) => Number.isInteger(s) && s >= 1 && s <= BRICK_LIMITS.side)) out.push(`${at}: size [x, y, piani], interi 1-${BRICK_LIMITS.side}`);
    if (typeof b.weight !== 'number' || !Number.isFinite(b.weight) || b.weight <= 0 || b.weight > 100) out.push(`${at}: weight un numero in (0, 100]`);
    if (typeof b.indoor !== 'boolean' || typeof b.covered !== 'boolean') out.push(`${at}: indoor e covered booleani`);
    if (b.spans !== undefined && typeof b.spans !== 'boolean') out.push(`${at}: spans booleano`);
    if (b.shaft !== undefined && (!isObj(b.shaft) || Object.entries(b.shaft).some(([k, v]) => !['top', 'bottom'].includes(k) || typeof v !== 'boolean'))) out.push(`${at}: shaft { top?, bottom? }`);
    if (!isObj(b.roles) || !Object.keys(b.roles).length) out.push(`${at}: roles, i ruoli della massa per vano`);
    else
      for (const [cell, ls] of Object.entries(b.roles)) {
        if (cell !== '*' && !CELL_RE.test(cell)) out.push(`${at}: roles.${cell} non è un vano ("x,y,z" o "*")`);
        if (typeof ls !== 'string' || [...ls].some((l) => !(l in roles))) out.push(`${at}: roles.${cell} vuole lettere della massa${layer === 'under' ? ' del sottosuolo' : ''} (${Object.keys(roles).join('')})`);
      }
    for (const f of ['walk'] as const)
      if (b[f] !== undefined && (!Array.isArray(b[f]) || !(b[f] as unknown[]).every((p) => Array.isArray(p) && p.length === 2 && p.every((c) => typeof c === 'string' && CELL_RE.test(c))))) out.push(`${at}: walk, coppie di vani "x,y,z"`);
    if (b.void !== undefined && (!Array.isArray(b.void) || !b.void.every((c) => typeof c === 'string' && CELL_RE.test(c)))) out.push(`${at}: void, una lista di vani "x,y,z"`);
    if (!Array.isArray(b.tags) || !b.tags.length || b.tags.length > BRICK_LIMITS.tags || !b.tags.every((t) => has(tags, t))) out.push(`${at}: tags, da 1 a ${BRICK_LIMITS.tags} tra ${tags.join(', ')}`);
    if (b.props !== undefined) {
      if (!Array.isArray(b.props) || b.props.length > BRICK_LIMITS.props) out.push(`${at}: props, al più ${BRICK_LIMITS.props}`);
      else
        for (const p of b.props)
          if (!isObj(p) || !has(BRICK_PROPS, p.kind) || typeof p.letters !== 'string' || !p.letters || (letters && [...p.letters].some((l) => !(l in letters)))) out.push(`${at}: un prop vuole kind (${BRICK_PROPS.join(', ')}) e le sue lettere`);
    }
    if (b.note !== undefined && (typeof b.note !== 'string' || b.note.length > 200)) out.push(`${at}: note, un testo breve`);
    if (typeof b.program !== 'string' || !PROGRAM_RE[layer].test(b.program)) out.push(`${at}: program, "${dir}/<nome>.xml" nella cartella del modulo`);
    if (b.variantOf !== undefined) {
      // A variant (T595): of a brick of the set that is no variant, of one bay and of an open family, the same family, roles and inside.
      const base = bricks.find((x) => isObj(x) && x.name === b.variantOf && x.variantOf === undefined) as Record<string, unknown> | undefined;
      const one = (v: unknown) => Array.isArray(v) && v.every((n) => n === 1);
      if (!base) out.push(`${at}: variantOf, il nome di un tassello del set che non è una variante`);
      else if (!one(base.size) || !one(b.size) || !has(VARIANT_FAMILIES, base.family) || b.family !== base.family || b.indoor !== base.indoor || b.covered !== base.covered || JSON.stringify(b.roles) !== JSON.stringify(base.roles))
        out.push(`${at}: una variante è di un vano solo, della famiglia, dei ruoli e del dentro del suo tassello (${VARIANT_FAMILIES.join(', ')})`);
    }
  }
  return out;
}

// ---------------------------------------------------------------- the voxels of a brick

/** A block of voxels, x fastest, then y, then z from the bottom; codes index the set's alphabet (0 the air). */
export class BrickVoxels {
  readonly cells: Uint8Array;
  constructor(readonly X: number, readonly Y: number, readonly Z: number, cells?: Uint8Array) {
    this.cells = cells ?? new Uint8Array(X * Y * Z);
  }
  get(x: number, y: number, z: number): number {
    return this.cells[x + y * this.X + z * this.X * this.Y];
  }
}

/** A brick of the set with its voxels, its program run. */
export interface Brick extends BrickSpec {
  voxels: BrickVoxels;
}

/** The letters of a set as the engine of the complex numbers them: '.' first. */
export const alphabetOf = (spec: BrickSetSpec): string[] => ['.', ...Object.keys(spec.letters)];

/**
 * Runs the program of every brick of a module (in `files`, under `dir`, the module's folder): its voxels in the set's alphabet, the box its
 * size says. What does not compile, does not finish or writes a letter the set does not have is an error, with the brick's name.
 */
export function loadBricks(spec: BrickSetSpec, files: FileMap, dir: string): { bricks: Brick[]; errors: string[] } {
  const alphabet = alphabetOf(spec);
  const code = new Map(alphabet.map((ch, i) => [ch, i]));
  const bricks: Brick[] = [];
  const errors: string[] = [];
  for (const b of spec.bricks) {
    const src = files[dir + b.program];
    if (src === undefined) {
      errors.push(`tassello ${b.name}: manca ${dir}${b.program}`);
      continue;
    }
    if (src.length > BRICK_LIMITS.program) {
      errors.push(`tassello ${b.name}: il programma supera ${BRICK_LIMITS.program} caratteri`);
      continue;
    }
    const [sx, sy, sz] = b.size;
    try {
      const m = compileMjx(src, { size: [sx * BAY, sy * BAY, sz * STOREY] });
      const r = runMjx(m, 1, { deadline: 5_000 });
      if (!r.finished) throw new Error('il programma non finisce');
      const g = r.grid;
      if (g.X !== sx * BAY || g.Y !== sy * BAY || g.Z !== sz * STOREY) throw new Error(`la griglia è ${g.X}×${g.Y}×${g.Z}, non ${sx}×${sy}×${sz} vani`);
      const table = g.alphabet.map((ch, i) => (i === 0 ? 0 : (code.get(ch) ?? -1)));
      const cells = new Uint8Array(g.cells.length);
      const used = new Set<number>();
      for (let i = 0; i < cells.length; i++) used.add(g.cells[i]);
      const unknown = [...used].filter((c) => table[c] < 0).map((c) => g.alphabet[c]);
      if (unknown.length) throw new Error(`lettere che il set non ha: ${unknown.join(' ')}`);
      for (let i = 0; i < cells.length; i++) cells[i] = table[g.cells[i]];
      bricks.push({ ...b, voxels: new BrickVoxels(g.X, g.Y, g.Z, cells) });
    } catch (e) {
      errors.push(`tassello ${b.name}: ${(e as Error).message}`);
    }
  }
  return { bricks, errors };
}

// ---------------------------------------------------------------- the faces, read from the voxels (T543's tables)

export type Face =
  | { k: 'A' }
  | { k: 'W' }
  | { k: 'R' }
  | { k: 'P'; h: number; io: 'i' | 'o'; u0: number; u1: number }
  | { k: 'D'; h: number; u0: number; u1: number }
  | { k: 'L'; label: string }
  | { k: 'needs' }
  | { k: 'open' }
  | { k: 'F' }
  | { k: 'O' };

export const faceText = (f: Face): string =>
  f.k === 'P' ? `P${f.h}${f.io}${f.u0 > 0 || f.u1 < BAY - 1 ? `[${f.u0}-${f.u1}]` : ''}` : f.k === 'D' ? `D${f.h}[${f.u0}-${f.u1}]` : f.k === 'L' ? 'L' : f.k;

const passage = (f: Face): f is Extract<Face, { k: 'P' | 'D' }> => f.k === 'P' || f.k === 'D';

/**
 * The class of the side face `side` (0 +x, 1 +y, 2 -x, 3 -y) of a bay, read on the band of its two outer layers and the first inside: air,
 * a wall, a parapet, or a passage (open, or a door when a wall stands around it) with the height of its floor and where it lies along the
 * side. `below` says whether the voxel under a column is solid, where the bay below is of the same brick.
 */
export function sideFace(b: BrickVoxels, side: number, indoor: boolean, below: (x: number, y: number) => boolean = () => false): Face {
  const C = BAY, H = STOREY;
  const at = (u: number, v: number): [number, number] => (side === 0 ? [C - 1 - v, u] : side === 2 ? [v, u] : side === 1 ? [u, C - 1 - v] : [u, v]);
  const solid = (x: number, y: number, z: number) => b.get(x, y, z) !== 0;
  let any = 0, high = 0;
  const floors: number[] = [];
  const clears: number[] = [];
  for (let u = 0; u < C; u++) {
    let lo = Infinity, hi = 0, clear = Infinity;
    for (let v = 0; v < 3; v++) {
      const [x, y] = at(u, v);
      let f = 0;
      while (f < H && solid(x, y, f)) f++;
      let c = 0;
      while (f + c < H && !solid(x, y, f + c)) c++;
      lo = Math.min(lo, f);
      hi = Math.max(hi, f);
      clear = Math.min(clear, c + (f + c >= H ? 64 : 0));
      if (v < 2)
        for (let z = 0; z < H; z++)
          if (solid(x, y, z)) {
            any++;
            if (z >= 10) high++;
          }
    }
    let grounded = true;
    for (let v = 0; v < 3 && grounded; v++) {
      const [x, y] = at(u, v);
      if (!solid(x, y, 0) && !below(x, y)) grounded = false;
    }
    floors.push(hi - lo <= FACE_STEP && grounded ? hi : H);
    clears.push(clear);
  }
  if (!any) return { k: 'A' };
  let best = 0, bestH = 0, bestU = 0;
  for (let u0 = 0; u0 < C; u0++) {
    if (floors[u0] >= H || clears[u0] < BODY_H) continue;
    let lo = floors[u0], hi = floors[u0], u = u0;
    while (u < C && floors[u] < H && clears[u] >= BODY_H && Math.max(hi, floors[u]) - Math.min(lo, floors[u]) <= FACE_STEP) {
      lo = Math.min(lo, floors[u]);
      hi = Math.max(hi, floors[u]);
      u++;
    }
    if (u - u0 > best) {
      best = u - u0;
      bestH = hi;
      bestU = u0;
    }
  }
  if (best >= DOOR_W) {
    const above = 2 * C * (H - bestH);
    let wall = 0;
    for (let u = 0; u < C; u++)
      for (let v = 0; v < 2; v++) {
        const [x, y] = at(u, v);
        for (let z = bestH + 2; z < H; z++) if (solid(x, y, z)) wall++;
      }
    const run = { u0: bestU, u1: bestU + best - 1 };
    return wall > 0.3 * above ? { k: 'D', h: bestH, ...run } : { k: 'P', h: bestH, io: indoor ? 'i' : 'o', ...run };
  }
  return high <= 0.05 * 2 * C * (H - 10) ? { k: 'R' } : { k: 'W' };
}

/** The bottom face: a slab where half the bottom two layers are solid. */
export function bottomFace(b: BrickVoxels): Face {
  let n = 0;
  for (let z = 0; z < 2; z++) for (let y = 0; y < BAY; y++) for (let x = 0; x < BAY; x++) if (b.get(x, y, z)) n++;
  return n >= BAY * BAY ? { k: 'F' } : { k: 'O' };
}

/** Whether two passages overlap by a door's width (the coordinate along a side is the same on both). */
export const overlap = (a: { u0: number; u1: number }, b: { u0: number; u1: number }) => Math.min(a.u1, b.u1) - Math.max(a.u0, b.u0) + 1 >= DOOR_W;

/** Whether two side faces may touch (symmetric): rule 10 in small, and a room that keeps its facade (T543). */
export function sidesMeet(a: Face, b: Face): boolean {
  if (a.k === 'L' || b.k === 'L') return a.k === 'L' && b.k === 'L' && a.label === b.label;
  if (passage(a) && passage(b)) {
    if (Math.abs(a.h - b.h) > FACE_STEP || !overlap(a, b)) return false;
    if (a.k === 'P' && b.k === 'P') return a.io === b.io;
    const open = a.k === 'P' ? a : b.k === 'P' ? b : undefined;
    return !open || open.io === 'o';
  }
  if (a.k === 'D' || b.k === 'D') return false;
  if (a.k === 'P' || b.k === 'P') {
    const [p, q] = a.k === 'P' ? [a, b] : [b, a];
    return p.k === 'P' && p.io === 'o' && q.k === 'W';
  }
  return true;
}

/** Whether `above` may stand on `below`: a room wants a slab above it; over an open top only what has no floor, or what spans. */
export function stacks(belowTop: Face, aboveBottom: Face, aboveSpans: boolean): boolean {
  if (belowTop.k === 'L' || aboveBottom.k === 'L') return belowTop.k === 'L' && aboveBottom.k === 'L' && belowTop.label === aboveBottom.label;
  if (belowTop.k === 'needs') return aboveBottom.k === 'F';
  return aboveBottom.k === 'O' || (aboveBottom.k === 'F' && aboveSpans);
}

// ---------------------------------------------------------------- the patterns and the set

/** A bay of a brick in one of its symmetries: what the solver places. */
export interface Pattern {
  index: number;
  brick: Brick;
  /** The symmetry (0-7: the mirror on x if ≥ 4, then `t % 4` quarters counter-clockwise). */
  t: number;
  /** The bay in the turned brick, and where it was in the brick as written. */
  cell: [number, number, number];
  orig: string;
  /** +x, +y, -x, -y, top, bottom. */
  faces: Face[];
  weight: number;
  voxels: BrickVoxels;
}

/** The eight symmetries of a block around z: mirror on x first (t ≥ 4), then quarter turns counter-clockwise (x → y). */
export function transform(b: BrickVoxels, t: number): BrickVoxels {
  let out = b;
  if (t >= 4) {
    const m = new BrickVoxels(out.X, out.Y, out.Z);
    for (let z = 0; z < out.Z; z++) for (let y = 0; y < out.Y; y++) for (let x = 0; x < out.X; x++) m.cells[out.X - 1 - x + y * out.X + z * out.X * out.Y] = out.cells[x + y * out.X + z * out.X * out.Y];
    out = m;
  }
  for (let r = 0; r < t % 4; r++) {
    const n = new BrickVoxels(out.Y, out.X, out.Z);
    for (let z = 0; z < out.Z; z++) for (let y = 0; y < out.Y; y++) for (let x = 0; x < out.X; x++) n.cells[out.Y - 1 - y + x * n.X + z * n.X * n.Y] = out.cells[x + y * out.X + z * out.X * out.Y];
    out = n;
  }
  return out;
}

/** Where the bay (x, y) of a brick of sx × sy bays goes under the symmetry t (as `transform` moves voxels). */
export function moveCell(x: number, y: number, sx: number, sy: number, t: number): [number, number] {
  let X = sx, Y = sy;
  if (t >= 4) x = sx - 1 - x;
  for (let r = 0; r < t % 4; r++) {
    [x, y] = [Y - 1 - y, x];
    [X, Y] = [Y, X];
  }
  return [x, y];
}

function cutCell(b: BrickVoxels, cx: number, cy: number, cz: number): BrickVoxels {
  const out = new BrickVoxels(BAY, BAY, STOREY);
  for (let z = 0; z < STOREY; z++)
    for (let y = 0; y < BAY; y++) {
      const from = cx * BAY + (cy * BAY + y) * b.X + (cz * STOREY + z) * b.X * b.Y;
      out.cells.set(b.cells.subarray(from, from + BAY), y * BAY + z * BAY * BAY);
    }
  return out;
}

const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((v, i) => v === b[i]);
/** A face as a key: two faces with the same key meet the same faces. */
export const faceKey = (f: Face): string => keyOf(f);
const keyOf = (f: Face) => (f.k === 'P' ? `P${f.h}${f.io}${f.u0}-${f.u1}` : f.k === 'D' ? `D${f.h}${f.u0}-${f.u1}` : f.k === 'L' ? `L${f.label}` : f.k);

/** The set as the solver reads it: patterns, weights, the propagator; and what the checks found. */
export interface BrickSet {
  spec: BrickSetSpec;
  alphabet: string[];
  bricks: Brick[];
  patterns: Pattern[];
  weights: number[];
  propagator: number[][][];
  /** The faces of every bay of every brick as written (symmetry 0). */
  faces: Array<{ brick: string; cell: string; faces: string[] }>;
  problems: string[];
  byBrick: Map<string, Pattern[]>;
  /** The variants of its bricks (T595), by the brick's name: what a bay woven with it may wear, after the wave. */
  variants: Map<string, Brick[]>;
}

/**
 * The patterns of bricks (T724: what `brickSet` makes of every brick, and what dresses a plan makes of the bricks it composes): every bay of
 * every brick in each of its symmetries that differs, with its faces read from the voxels; `faces` takes those of the bricks as written.
 * Their `index` counts from `from`.
 */
export function patternsOf(spec: BrickSetSpec, bricks: readonly Brick[], from = 0, faces?: BrickSet['faces']): Pattern[] {
  const patterns: Pattern[] = [];
  for (const m of bricks) {
    const whole = m.voxels;
    const [sx, sy, sz] = m.size;
    const seen: Uint8Array[] = [];
    for (let t = 0; t < 8; t++) {
      const tb = transform(whole, t);
      if (seen.some((s) => same(s, tb.cells))) continue;
      seen.push(tb.cells);
      const TX = tb.X / BAY, TY = tb.Y / BAY;
      const origOf = new Map<string, string>();
      for (let cz = 0; cz < sz; cz++) for (let cy = 0; cy < sy; cy++) for (let cx = 0; cx < sx; cx++) origOf.set(`${moveCell(cx, cy, sx, sy, t).join(',')},${cz}`, `${cx},${cy},${cz}`);
      for (let cz = 0; cz < sz; cz++)
        for (let cy = 0; cy < TY; cy++)
          for (let cx = 0; cx < TX; cx++) {
            const block = cutCell(tb, cx, cy, cz);
            const inside = (x: number, y: number, z: number) => x >= 0 && y >= 0 && z >= 0 && x < TX && y < TY && z < sz;
            const label = (x2: number, y2: number, z2: number) => {
              const a = `${cx},${cy},${cz}`, b = `${x2},${y2},${z2}`;
              return `${m.name}#${t}|${a < b ? `${a}|${b}` : `${b}|${a}`}`;
            };
            const orig = origOf.get(`${cx},${cy},${cz}`)!;
            const half = orig.split(',')[1];
            const under = (x: number, y: number) => cz > 0 && tb.get(cx * BAY + x, cy * BAY + y, cz * STOREY - 1) !== 0;
            const f: Face[] = [0, 1, 2, 3].map((d) => (inside(cx + DX[d], cy + DY[d], cz) ? { k: 'L', label: label(cx + DX[d], cy + DY[d], cz) } : sideFace(block, d, m.indoor, under)));
            // A stair that winds in one bay (T837) stacks on its own kind only, never on the landing of a core of two.
            const wind = sx === 1 && sy === 1 ? 'w' : '';
            const shaft = (top: boolean): Face | undefined => ((top ? m.shaft?.top : m.shaft?.bottom) ? { k: 'L', label: `shaft:${spec.setting}:${wind}${half}#${t}` } : undefined);
            f.push(inside(cx, cy, cz + 1) ? { k: 'L', label: label(cx, cy, cz + 1) } : (shaft(true) ?? (m.covered ? { k: 'needs' } : { k: 'open' })));
            f.push(inside(cx, cy, cz - 1) ? { k: 'L', label: label(cx, cy, cz - 1) } : (shaft(false) ?? bottomFace(block)));
            if (t === 0) faces?.push({ brick: m.name, cell: orig, faces: f.map(faceText) });
            patterns.push({ index: from + patterns.length, brick: m, t, cell: [cx, cy, cz], orig, faces: f, weight: m.weight, voxels: block });
          }
    }
  }
  return patterns;
}

/** The patterns of a set, its propagator (`src/mj/wfc.ts`'s), and the checks of the faces (study § 4.3, points 1-3). */
export function brickSet(spec: BrickSetSpec, all: readonly Brick[]): BrickSet {
  const faces: BrickSet['faces'] = [];
  const problems: string[] = [];
  // The variants (T595) are no patterns of the wave: a bay woven with their brick wears them after it.
  const bricks = all.filter((b) => b.variantOf === undefined);
  const variants = new Map<string, Brick[]>();
  for (const v of all) {
    if (v.variantOf === undefined) continue;
    const base = bricks.find((b) => b.name === v.variantOf);
    if (!base) continue;
    const bad = variantProblems(base, v);
    if (bad.length) problems.push(...bad);
    else variants.set(base.name, [...(variants.get(base.name) ?? []), v]);
  }
  return setOfPatterns(spec, bricks, patternsOf(spec, bricks, 0, faces), variants, faces, problems);
}

/**
 * A set from its patterns (T724): the propagator of the wave among them (which faces meet, what stacks on what) and the checks of the faces.
 * `brickSet` makes it of the patterns of all its bricks; what dresses a plan (planfabric.ts) of the set's own patterns it keeps and of those
 * it composes, each `index` its place in the list, without the checks (`check` false: they are of a set as its module writes it).
 */
export function setOfPatterns(spec: BrickSetSpec, bricks: readonly Brick[], patterns: Pattern[], variants: Map<string, Brick[]> = new Map(), faces: BrickSet['faces'] = [], problems: string[] = [], check = true): BrickSet {
  const P = patterns.length;
  const propagator: number[][][] = [0, 1, 2, 3, 4, 5].map(() => Array.from({ length: P }, () => [] as number[]));
  const groups = (key: (p: Pattern) => string) => {
    const out = new Map<string, { face: Pattern; members: number[] }>();
    for (const p of patterns) {
      const k = key(p);
      const g = out.get(k);
      if (g) g.members.push(p.index);
      else out.set(k, { face: p, members: [p.index] });
    }
    return out;
  };
  for (let d = 0; d < 4; d++) {
    const o = (d + 2) % 4;
    const mine = groups((p) => keyOf(p.faces[d]));
    const theirs = [...groups((p) => keyOf(p.faces[o])).values()];
    for (const g of mine.values()) {
      const list = theirs.filter((h) => sidesMeet(g.face.faces[d], h.face.faces[o])).flatMap((h) => h.members).sort((a, b) => a - b);
      for (const i of g.members) propagator[d][i] = list;
    }
  }
  {
    const tops = groups((p) => keyOf(p.faces[4]));
    const bottoms = groups((p) => `${keyOf(p.faces[5])}${p.brick.spans ? '+' : ''}`);
    for (const g of tops.values()) {
      const list = [...bottoms.values()].filter((h) => stacks(g.face.faces[4], h.face.faces[5], !!h.face.brick.spans)).flatMap((h) => h.members).sort((a, b) => a - b);
      for (const i of g.members) propagator[4][i] = list;
    }
    for (const g of bottoms.values()) {
      const list = [...tops.values()].filter((h) => stacks(h.face.faces[4], g.face.faces[5], !!g.face.brick.spans)).flatMap((h) => h.members).sort((a, b) => a - b);
      for (const i of g.members) propagator[5][i] = list;
    }
  }
  // Over the top layer of an underground is the surface, woven apart and joined by the kernel (T612): a stair of the underground whose shaft
  // goes on up needs no brick of its own set over it (T614: aurora's cellar stair, with no metro to pass a layer, has none).
  const under = layerOf(spec) === 'under';
  const byBrick = new Map<string, Pattern[]>();
  for (const p of patterns) byBrick.set(p.brick.name, [...(byBrick.get(p.brick.name) ?? []), p]);
  if (!check) return { spec, alphabet: alphabetOf(spec), bricks: [...bricks], patterns, weights: patterns.map((p) => p.weight), propagator, faces, problems, byBrick, variants };
  for (const p of patterns)
    for (let d = 0; d < 6; d++) if (!propagator[d][p.index].length && !(under && d === 4 && p.brick.shaft?.top)) problems.push(`${p.brick.name} ${p.orig} simmetria ${p.t}: nessun vicino in direzione ${d}`);
  const closes = (q: Pattern, d: number) => [0, 1, 2, 3].every((e) => e === d || ['A', 'W', 'R'].includes(q.faces[e].k));
  const corner = patterns.some((q) => [0, 1, 2, 3].every((e) => (q.faces[e].k === 'W') === (e === 0 || e === 3) && (e === 0 || e === 3 || (q.faces[e].k === 'P' && (q.faces[e] as { io: string }).io === 'i'))));
  // The corner closes an inner open side: a set with none (T614: the steampunk's underground, sewers and galleries, no cellar) needs no corner.
  const inner = patterns.some((q) => q.faces.some((f) => f.k === 'P' && (f as { io: string }).io === 'i'));
  if (!corner && inner) problems.push("il set non ha l'angolo di una stanza (due muri accanto, due lati aperti dentro): un lato aperto dentro non si chiude");
  for (const p of patterns)
    for (let d = 0; d < 4; d++) {
      if (!passage(p.faces[d]) || p.brick.family === 'air') continue;
      if (p.faces[d].k === 'P' && (p.faces[d] as { io: string }).io === 'i') continue;
      const opposite = (d + 2) % 4;
      if (!propagator[d][p.index].some((qi) => closes(patterns[qi], opposite) && patterns[qi].brick.size.every((s) => s === 1)))
        problems.push(`${p.brick.name} ${p.orig} simmetria ${p.t}: il passaggio in direzione ${d} non si chiude con un vano solo`);
    }
  // What the module says and the voxels do not: a seam or a void outside the brick, a prop whose letters are not there.
  for (const b of bricks) {
    const [sx, sy, sz] = b.size;
    const within = (c: string) => {
      const [x, y, z] = c.split(',').map(Number);
      return x < sx && y < sy && z < sz;
    };
    for (const c of [...(b.walk ?? []).flat(), ...(b.void ?? []), ...Object.keys(b.roles).filter((k) => k !== '*')]) if (!within(c)) problems.push(`${b.name}: il vano ${c} non è del tassello`);
    for (const p of b.props ?? []) if (!propBox(spec, b.voxels, p.letters)) problems.push(`${b.name}: il prop ${p.kind} (${p.letters}) non è nei voxel`);
  }
  return { spec, alphabet: alphabetOf(spec), bricks: [...bricks], patterns, weights: patterns.map((p) => p.weight), propagator, faces, problems, byBrick, variants };
}

/**
 * What keeps a variant from standing in its brick's place (T595): another size, or a face of its bay that is not the brick's (the four sides,
 * the floor): the wave knew the brick's faces, and its neighbours meet those.
 */
export function variantProblems(base: Pick<Brick, 'name' | 'size' | 'indoor' | 'voxels'>, v: Pick<Brick, 'name' | 'size' | 'voxels'>): string[] {
  if (![...base.size, ...v.size].every((n) => n === 1)) return [`${v.name}: una variante è di un vano solo`];
  const out: string[] = [];
  for (let d = 0; d < 4; d++) {
    const a = faceText(sideFace(base.voxels, d, base.indoor)), b = faceText(sideFace(v.voxels, d, base.indoor));
    if (a !== b) out.push(`${v.name}: il lato ${['+x', '+y', '-x', '-y'][d]} è ${b}, quello di ${base.name} ${a}`);
  }
  if (faceText(bottomFace(base.voxels)) !== faceText(bottomFace(v.voxels))) out.push(`${v.name}: il pavimento non è quello di ${base.name}`);
  return out;
}

/** The box of a prop in a block (inclusive voxel bounds), by its letters, or undefined where none of them is. */
export function propBox(spec: BrickSetSpec, b: BrickVoxels, letters: string): [number, number, number, number, number, number] | undefined {
  const alphabet = alphabetOf(spec);
  const want = new Uint8Array(alphabet.length);
  for (const l of letters) {
    const i = alphabet.indexOf(l);
    if (i > 0) want[i] = 1;
  }
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -1, y1 = -1, z1 = -1;
  for (let z = 0; z < b.Z; z++)
    for (let y = 0; y < b.Y; y++)
      for (let x = 0; x < b.X; x++)
        if (want[b.cells[x + y * b.X + z * b.X * b.Y]]) (x0 = Math.min(x0, x)), (y0 = Math.min(y0, y)), (z0 = Math.min(z0, z)), (x1 = Math.max(x1, x)), (y1 = Math.max(y1, y)), (z1 = Math.max(z1, z));
  return x1 < 0 ? undefined : [x0, y0, z0, x1, y1, z1];
}

/** The massing letters a pattern may stand on (its bay as written, or every bay). */
export const rolesOf = (p: Pattern): string => p.brick.roles[p.orig] ?? p.brick.roles['*'] ?? '';

/** Entries of the propagator: what the engine counts against `WFC_LIMITS.propagator`. */
export const propagatorEntries = (s: BrickSet) => s.propagator.reduce((n, d) => n + d.reduce((m, l) => m + l.length, 0), 0);

// ---------------------------------------------------------------- the graph of rule 10 on a woven grid of bays (T543's)

/** A woven grid: the pattern of every bay (x + y·X + z·X·Y). */
export interface Fabric {
  set: BrickSet;
  X: number;
  Y: number;
  Z: number;
  at: Int32Array;
}

/** A bay a body stands in: not the air, not a void the brick declares. */
export const walkable = (p: Pattern): boolean => p.brick.family !== 'air' && !(p.brick.void ?? []).includes(p.orig);

function seam(p: Pattern, q: Pattern, label: string): boolean {
  if (label.startsWith('shaft:')) return p.orig.split(',')[1] === '0' && q.orig.split(',')[1] === '0';
  return (p.brick.walk ?? []).some(([a, b]) => (a === p.orig && b === q.orig) || (a === q.orig && b === p.orig));
}

/** Whether a body goes from bay p to its neighbour q in direction d (0-3 sides, 4 up, 5 down). */
export function goes(p: Pattern, q: Pattern, d: number): boolean {
  if (!walkable(q)) return false;
  const a = p.faces[d], b = q.faces[d < 4 ? (d + 2) % 4 : d === 4 ? 5 : 4];
  if (a.k === 'L' || b.k === 'L') return a.k === 'L' && b.k === 'L' && a.label === b.label && seam(p, q, a.label);
  if (d >= 4) return false;
  if (!passage(a) || !passage(b)) return false;
  if (Math.abs(a.h - b.h) > FACE_STEP || !overlap(a, b)) return false;
  return !(a.k === 'P' && b.k === 'P' && a.io !== b.io);
}

/** The bays a body reaches on the graph from the bays `from` (indices), through passages, doors and the bricks' own seams. */
export function reachedBays(w: Fabric, from: Iterable<number>): Uint8Array {
  const { X, Y, Z, at, set } = w;
  const seen = new Uint8Array(X * Y * Z);
  const stack: number[] = [];
  for (const i of from) if (!seen[i] && walkable(set.patterns[at[i]])) (seen[i] = 1), stack.push(i);
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % X, y = Math.floor(i / X) % Y, z = Math.floor(i / (X * Y));
    const p = set.patterns[at[i]];
    for (let d = 0; d < 6; d++) {
      const nx = x + DX[d], ny = y + DY[d], nz = z + DZ[d];
      if (nx < 0 || ny < 0 || nz < 0 || nx >= X || ny >= Y || nz >= Z) continue;
      const j = nx + ny * X + nz * X * Y;
      if (seen[j] || !goes(p, set.patterns[at[j]], d)) continue;
      seen[j] = 1;
      stack.push(j);
    }
  }
  return seen;
}

/** The voxels of a woven grid: every bay's pattern in place (codes of the set's alphabet). */
export function fabricVoxels(w: Fabric): BrickVoxels {
  const out = new BrickVoxels(w.X * BAY, w.Y * BAY, w.Z * STOREY);
  for (let z = 0; z < w.Z; z++)
    for (let y = 0; y < w.Y; y++)
      for (let x = 0; x < w.X; x++) {
        const v = w.set.patterns[w.at[x + y * w.X + z * w.X * w.Y]].voxels;
        for (let vz = 0; vz < STOREY; vz++)
          for (let vy = 0; vy < BAY; vy++) {
            const to = x * BAY + (y * BAY + vy) * out.X + (z * STOREY + vz) * out.X * out.Y;
            out.cells.set(v.cells.subarray(vy * BAY + vz * BAY * BAY, vy * BAY + vz * BAY * BAY + BAY), to);
          }
      }
  return out;
}

/**
 * Voxels stretched to the height of a universe's storeys (T592, D3 A): every layer from the bricks' `STOREY` a storey to `storey`, the
 * nearest below, so a column solid up to h is solid up to ⌈h · storey / 32⌉. A step of one or two voxels stays within a body's step up to 48
 * a storey (a step of three would not: the bricks have none where a body walks, and the proof of a set walks them stretched). The same
 * cells when `storey` is 32.
 */
export function stretchVoxels<T extends { X: number; Y: number; Z: number; cells: Uint8Array }>(g: T, storey: number): T {
  if (storey === STOREY || g.Z % STOREY) return g;
  const Z = (g.Z / STOREY) * storey;
  const layer = g.X * g.Y;
  const cells = new Uint8Array(layer * Z);
  for (let z = 0; z < Z; z++) {
    const from = Math.min(g.Z - 1, Math.floor((z * STOREY) / storey));
    cells.set(g.cells.subarray(from * layer, (from + 1) * layer), z * layer);
  }
  return { ...g, Z, cells };
}

/** A height in voxels of the bricks (32 a storey) at the height of a universe's storeys: the top of a column solid up to it. */
export const stretchedHeight = (h: number, storey: number): number => (storey === STOREY ? h : Math.ceil((h * storey) / STOREY));

/** A structural set read from a module: its spec, the bricks run, the set; the errors of the programs. */
export function structuralSet(spec: BrickSetSpec, files: FileMap, dir: string): { set?: BrickSet; errors: string[] } {
  const { bricks, errors } = loadBricks(spec, files, dir);
  if (errors.length) return { errors };
  const set = brickSet(spec, bricks);
  return { set, errors: [] };
}

/**
 * The modules of a universe that hold a structural set, by setting: path of the module's folder and the spec; the set of its underground
 * (`under`, T611) where the module has one whose shape holds.
 */
export function brickModules(files: FileMap): Array<{ id: string; dir: string; spec: BrickSetSpec; under?: BrickSetSpec }> {
  const out: Array<{ id: string; dir: string; spec: BrickSetSpec; under?: BrickSetSpec }> = [];
  for (const path of Object.keys(files).sort()) {
    const m = /^modules\/([^/]+)\/manifest\.json$/.exec(path);
    if (!m) continue;
    let raw: unknown;
    try {
      raw = JSON.parse(files[path]);
    } catch {
      continue;
    }
    if (!isObj(raw) || raw.kind !== 'data' || !isObj(raw.bricks) || brickSetErrors(raw.bricks, 'surface').length) continue;
    const under = raw.under !== undefined && !underSetErrors(raw).length ? (raw.under as unknown as BrickSetSpec) : undefined;
    out.push({ id: String(raw.id), dir: path.slice(0, -'manifest.json'.length), spec: raw.bricks as unknown as BrickSetSpec, ...(under ? { under } : {}) });
  }
  return out;
}

/**
 * What is wrong with the set of the underground of a module (T611, U1): the manifest's `under` beside its `bricks`, with the shape of a
 * set of the underground (`brickSetErrors` with `under`), of the same setting, no brick named as one of the surface (one module, two
 * folders of programs: a name says one brick).
 */
export function underSetErrors(manifest: Record<string, unknown>): string[] {
  const under = manifest.under;
  if (under === undefined) return [];
  if (!isObj(manifest.bricks)) return ['under, il set del sottosuolo, sta accanto a bricks, il set della superficie'];
  const out = brickSetErrors(under, 'under');
  if (isObj(under) && under.setting !== manifest.bricks.setting) out.push('under.setting deve essere quello di bricks');
  const surface = new Set(Array.isArray(manifest.bricks.bricks) ? manifest.bricks.bricks.map((b) => (isObj(b) ? b.name : undefined)) : []);
  if (isObj(under) && Array.isArray(under.bricks)) for (const b of under.bricks) if (isObj(b) && surface.has(b.name)) out.push(`under: il tassello ${String(b.name)} ha il nome di uno della superficie`);
  return out;
}
