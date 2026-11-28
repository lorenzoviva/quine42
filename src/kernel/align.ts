// The aligned models of a terrain (T549, C5 of docs/design/terreno-ricco.md § 3.3, ADR-0278): rails, a fence, a railing, a hedge, a pipe
// laid tile by tile follow their neighbours of the same code instead of a turn at random. A terrain that says `align: 'line'` is drawn on
// every tile as **arms**: one from the middle of the tile to the edge toward every neighbour of the same code (a straight run two opposite
// arms, a curve two at a right angle, a junction three, a crossing four, an end the arm toward its one neighbour and its opposite, a tile
// alone two opposite along the axis its hash says). The terrain's `model` is the arm (a program of the class `arm`, the Landscaper's): the
// renderer turns it, the kernel never reads it. Only how it looks: a fence stays a wall (solid, `free` false), rails stay ground one walks.
//
// `TerrainDef.align` says it, read without trusting (`readAlign`); `align: 'none'` says no. A terrain of a universe of before that says
// nothing takes the line its name says (`alignByName`: rails, a fence, a railing, a hedge, a pipe) with the seed's arm of that kind, in
// memory and never written (`withAlignByName`, as the cover by the name, ADR-0275). Pure and lean: the worker of the ground imports it.

/** What a terrain says of its alignment: drawn as a line of arms, or not (the turn at random of before, and no repair by the name). */
export type Align = 'line' | 'none';

export const ALIGN_VALUES: readonly Align[] = ['line', 'none'];

/** Where a line is drawn: the ground one walks (rails), a wall (a fence, a railing, a pipe), the vegetation (a hedge). */
export const ALIGN_LAYERS: readonly string[] = ['ground', 'wall', 'vegetation'];

/** The codes never drawn as a line: the base ground (the level of the world) and the path the layout carves. */
const NEVER = new Set(['g', 'p']);

/** The kinds of line: what the arms of a stand-in look like until the model is ready, and the seed's program of each. */
export type LineKind = 'rails' | 'fence' | 'railing' | 'hedge' | 'pipe' | 'bar';

/** The prefix of the seed's programs of arms. */
export const ARM_PREFIX = 'arm-';

/**
 * The kinds of line a terrain's name says (it and en, accents off), the layers each is drawn on, and the seed's arm of each. The railing
 * before the fence («cancellata» is of iron); the rails only on the ground one walks.
 */
const KINDS: ReadonlyArray<{ kind: Exclude<LineKind, 'bar'>; words: RegExp; layers: readonly string[]; model: string }> = [
  { kind: 'rails', words: /\bbinar[io]|ferrovi|\brotai[ae]|tranviar|railway|railroad|\brails?\b|tramway|tram ?lines?/, layers: ['ground'], model: 'arm-rails' },
  { kind: 'railing', words: /cancellat|ringhier|inferriat|\bgrat[ae]\b|railings?|iron fence|wire fence|\bgrilles?\b/, layers: ['wall', 'ground'], model: 'arm-railing' },
  { kind: 'fence', words: /staccionat|steccat|\brecint|recinzion|\bfences?\b|\bpaling/, layers: ['wall', 'ground'], model: 'arm-fence' },
  { kind: 'hedge', words: /\bsiep[ei]\b|\bhedges?\b|hedgerow/, layers: ['vegetation', 'wall'], model: 'arm-hedge' },
  { kind: 'pipe', words: /\btub[oi]\b|tubatur|tubazion|condott[ae]|conduttur|oleodott|gasdott|\bpipes?\b|pipeline|conduits?/, layers: ['wall', 'ground'], model: 'arm-pipe' },
];

/** What a name says that is not a line whatever else it says: a wall of stone or brick around a pen, a palisade of logs, a tall gate. */
const NOT_A_LINE = /\bmur[oai]\b|muraglia|\bpietr|mattoni|cemento|\bpalizzat|\bwalls?\b|\bstone|\bbricks?\b|concrete|palisade/;

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** An alignment as it is said, without trusting: `line` or `none`; undefined where it is neither. */
export function readAlign(raw: unknown): Align | undefined {
  return raw === 'line' || raw === 'none' ? raw : undefined;
}

/** What a terrain says to its alignment: its name, its id, where it is drawn, its model, what it says. */
export interface AlignTerrain {
  name?: unknown;
  id?: unknown;
  layer?: unknown;
  solid?: unknown;
  align?: unknown;
  model?: unknown;
}

/** Where a terrain is drawn, as the mesh reads it: its layer, or ground where it is walked and rock where it is not. */
const layerOf = (t: AlignTerrain): string => (typeof t.layer === 'string' ? t.layer : t.solid ? 'rock' : 'ground');

/** What is wrong with an alignment a manifest says (the validator): nothing if it is `line` or `none`, a line only where one is drawn. */
export function alignErrors(code: string, t: AlignTerrain): string[] {
  if (t.align === undefined) return [];
  if (readAlign(t.align) === undefined) return [`tile "${code}": align è "line" o "none"`];
  if (t.align === 'line' && (NEVER.has(code) || !ALIGN_LAYERS.includes(layerOf(t)))) return [`tile "${code}": align "line" solo su ${ALIGN_LAYERS.join(', ')} (mai su g né su p)`];
  return [];
}

/** The kind of line a terrain's name (or its id) says (T549), if any: only on its layers, never of the base ground nor of the path. */
export function alignKind(t: AlignTerrain | undefined, code?: string): Exclude<LineKind, 'bar'> | undefined {
  if (!t || (code !== undefined && NEVER.has(code))) return undefined;
  const words = fold([t.name, t.id].filter((s): s is string => typeof s === 'string').join(' '));
  if (!words || NOT_A_LINE.test(words)) return undefined;
  const layer = layerOf(t);
  return KINDS.find((k) => k.layers.includes(layer) && k.words.test(words))?.kind;
}

/** The seed's arm of a kind of line. */
export const armOfKind = (kind: LineKind | undefined): string | undefined => KINDS.find((k) => k.kind === kind)?.model;

/** The seed's programs of arms the repair by the name may give. */
export const ARM_BY_NAME_MODELS: readonly string[] = KINDS.map((k) => k.model);

/** Whether a terrain is drawn as a line of arms: it says `align: 'line'` on a layer a line is drawn on (the repair already made). */
export function isLine(t: AlignTerrain | undefined, code?: string): boolean {
  if (!t || t.align !== 'line' || (code !== undefined && NEVER.has(code))) return false;
  return ALIGN_LAYERS.includes(layerOf(t));
}

/**
 * What the arms of a stand-in look like (until the model is ready, or where there is none): what the name says, else by where it is drawn
 * (a wall a fence, the vegetation a hedge, the ground a bar).
 */
export function lineLook(t: AlignTerrain, code?: string): LineKind {
  const kind = alignKind(t, code);
  if (kind) return kind;
  const layer = layerOf(t);
  return layer === 'wall' ? 'fence' : layer === 'vegetation' ? 'hedge' : 'bar';
}

/**
 * The repair by the name of a terrain (the universes of before, T549), if any: a terrain that says no alignment and whose name says a line
 * takes `align: 'line'`, and the seed's arm of its kind unless its own model is already an arm (`isArm`). Only where the library has the
 * seed's arm. A terrain that says `align: 'line'` and has no model takes the seed's arm its name says, the same way.
 */
export function alignByName(t: AlignTerrain | undefined, code: string | undefined, isArm: (model: string) => boolean): { align: 'line'; model: string } | undefined {
  if (!t) return undefined;
  const said = readAlign(t.align);
  if (said === 'none' || (said === 'line' && typeof t.model === 'string' && t.model)) return undefined;
  const own = typeof t.model === 'string' && t.model && isArm(t.model) ? t.model : undefined;
  if (said === undefined && own && alignKind(t, code)) return { align: 'line', model: own };
  const seed = armOfKind(alignKind(t, code));
  if (!seed || !isArm(seed)) return undefined;
  if (said === 'line' && !ALIGN_LAYERS.includes(layerOf(t))) return undefined;
  return { align: 'line', model: own ?? seed };
}

/**
 * A palette with the repair by the name (T549): every terrain that says no alignment and whose name says a line takes it with the seed's arm,
 * as a copy of the terrain; the others as they are. In memory only, never written: every reader sees the same.
 */
export function withAlignByName<T extends AlignTerrain>(palette: Record<string, T>, isArm: (model: string) => boolean): Record<string, T> {
  let out: Record<string, T> | undefined;
  for (const [code, t] of Object.entries(palette)) {
    const fix = alignByName(t, code, isArm);
    if (!fix) continue;
    if (t.align === fix.align && t.model === fix.model) continue;
    (out ??= { ...palette })[code] = { ...t, ...fix };
  }
  return out ?? palette;
}

// ---------------------------------------------------------------------------------------------------------------------------- the arms

/** The four sides of a tile (carpet x along the columns, y along the rows), in the order the arms are drawn: east, west, south, north. */
export const SIDES: ReadonlyArray<readonly [dx: number, dy: number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/** The side opposite a side (`SIDES` index). */
export const oppositeSide = (i: number): number => i ^ 1;

/**
 * The arms of a tile of a line (`SIDES` indices, in their order): toward every side whose neighbour is of the same line; an end its one
 * arm and its opposite (it reaches the gate, the wall, the edge it ends at); a tile alone two opposite arms, along x where the hash is
 * even, along y where it is odd. `same[i]`: whether the neighbour at `SIDES[i]` is of the same line.
 */
export function lineArms(same: readonly boolean[], h: number): number[] {
  const arms = [0, 1, 2, 3].filter((i) => same[i]);
  if (arms.length === 1) return [...arms, oppositeSide(arms[0]!)].sort((a, b) => a - b);
  if (!arms.length) return (h & 1) === 0 ? [0, 1] : [2, 3];
  return arms;
}

/** What the arms of a tile make: a straight run, a curve, a junction, a crossing, an end, a tile alone. */
export function lineShape(same: readonly boolean[]): 'alone' | 'end' | 'straight' | 'curve' | 'junction' | 'crossing' {
  const n = same.filter(Boolean).length;
  if (n === 0) return 'alone';
  if (n === 1) return 'end';
  if (n === 3) return 'junction';
  if (n === 4) return 'crossing';
  return (same[0] && same[1]) || (same[2] && same[3]) ? 'straight' : 'curve';
}

/**
 * The turn of an arm toward a side (radians about the vertical, as three.js turns): the arm's model points along its depth (its +y, the
 * front), which the mesh draws along three's +z; turned by θ it points to (sin θ, cos θ) of (x, z).
 */
export const armYaw = (side: number): number => {
  const [dx, dy] = SIDES[side]!;
  return Math.atan2(dx, dy);
};

/** How long an arm is (tiles): from the middle of a tile to its edge. Its box is a tile wide and this deep. */
export const ARM_LENGTH = 0.5;
