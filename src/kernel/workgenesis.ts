// The great work of a land written by the Council (T846, ADR-0462): how the Architect's answer becomes a quarter with a role of the world's module of
// complexes (T837, ADR-0452), and what it is proved against before it comes in. The kernel read, proved and laid such a quarter, but no task wrote
// one: `massing.write` writes the mass of a quarter of houses (one typology a building drew, the premises of the houses, no wall that encloses),
// `typology.forms` the look of one building one lives in, `typology.plan` its inside, `region.quarter` only weighs what there is.
//
// A great work is one thing: its plan, how high each part of it stands, what every building of it looks like and what is inside belong together, so
// they are one answer. The Architect draws the **plan** (a MarkovJunior program on the ground, in letters of its own) and says what stands on each
// letter (`columns`); the kernel does what is the same for every work (rule 5): the layer of the buildings, the columns raised, the typologies with
// their ids, the kinds of unit and the programs of the storeys from the rooms it names, the premises from what it measures.
//
// The proof (`proveWorkSteps`, rule 2), in steps so that a world that plays goes on between two seeds: the shape of the module with it; on a hundred
// seeds the plan walked from the gate to every room of every storey and along every way on a wall (rule 10, `checkPlan`), the bays the wave could never
// close (`bayErrors`), a court where one says one enters from it, every building there; on a few seeds the wave and the kernel's walk on the voxels.
//
// Pure: the answer, the module and its files in; a quarter with its files, or the reasons in the words the Council reads, out.

import type { RoomUse } from './brickfabric';
import { MASSING_ROLES, type BrickSetSpec } from './bricks';
import { buildComplexSteps, complexErrors, COMPLEX_LIMITS, FIRST_BUILDING_SYMBOL, GROUND_BAYS, PALETTE_KEYS, PLINTHS, PREMISE_KEYS, RELIEF_MOST, ROOF_SHAPES, runMassing, WINDOW_KINDS, type ComplexGround, type ComplexModule, type MassingPremises, type MassingSpec, type QuarterSpec, type TypologyPalette, type TypologySpec, type WorkPremise } from './complex';
import { checkPlan, mendWays, outerGround, planErrors, planLibrary, planOf, PLAN_LEVELS, type PlanLevel, type StoreyPlanSpec, type TypologyPlan, type UnitTypeSpec } from './complexplan';
import type { Role } from './distributions';
import { bayErrors, measureMassing, smallText, stairFeetOf, type MassingMeasure } from './massing';
import type { Steps } from './steps';

/** The bounds of a great work: its buildings (each a typology of the module), its kinds of room, the rooms of a storey, the layers by its ground (a block of five is the world's largest form). */
export const WORK_LIMITS = { buildings: 6, rooms: 8, storeyRooms: 4, columns: 24, layers: { lot: 9, block: 5 }, key: 12, id: 16 } as const;
/** The seeds a work's plan is walked on, and those its wave is woven at (a block takes seconds each). */
export const WORK_SEEDS = 100;
export const WORK_WEAVE_SEEDS: Readonly<Record<ComplexGround, readonly number[]>> = { lot: [1, 2, 3], block: [1, 2] };
/** The fewest plans a hundred seeds give (a drawing whole, turned eight ways, gives eight), and the most storeys the kernel's rule may lay in its place. */
export const WORK_PROOF = { shapes: 8, rule: 0.1, failures: 3, density: 0.15 } as const;

/** What a room of a great work may be for: the functions its storeys have, and `home`, where somebody lives with a family (a dwelling of the module). */
export const WORK_ROOMS = ['worship', 'great-hall', 'dining-hall', 'kitchen', 'dormitory', 'armoury', 'living', 'storeroom', 'home'] as const;
export type WorkRoom = (typeof WORK_ROOMS)[number];
/** What the land round a work is, inside its lot. */
export const WORK_OUTSIDE = { garden: 'G', yard: 'Y', street: 'S' } as const;

/** The letters the kernel writes on the ground before the program (`preparedGround`), and those of the massing a plan may write as they are: open ground, an outdoor stair. */
const PREPARED = new Set([...'ASUO']);
const AS_IT_IS = new Set([...'SYGxu']);

/** The columns that stand, bottom first: rooms, a portico under rooms, the core (its landing, its flights), a tower, the gate. */
const COLUMNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/^HB*[RF]$/, 'rooms: H, then B a storey, then R (a terrace, a way on top) or F (under a pitched roof)'],
  [/^PB*[RF]$/, 'a portico: P, then B a storey, then R or F'],
  [/^qk*(?:T|jF)$/, 'the landing of a stair: q, then k a storey, then T (onto a terrace) or jF (under the roof)'],
  [/^Qk*K*(?:V|JF)$/, 'the flights beside it: Q, then K a storey, then V or JF'],
  [/^iI*W$/, 'a tower with its winding stair: i, then I a storey, then W (its lookout)'],
  [/^poB*[RF]$/, 'the gate, a passage through a building: p, o, then R or F'],
];
const FREE_COLUMN = /^[GYSP]$/;

/** A great work as the Council answers it (`workSchema`): flat fields, the kernel assembles the quarter. */
export interface WorkAnswer {
  key?: unknown;
  concept?: unknown;
  program?: unknown;
  columns?: unknown;
  outside?: unknown;
  buildings?: unknown;
  rooms?: unknown;
  bare?: unknown;
  most?: unknown;
}

/** What the kernel knows of the work it asked for. */
export interface WorkWish {
  premise: WorkPremise;
  ground: ComplexGround;
}

/** A great work as the module keeps it: what goes into its manifest, and its programs by their path in the module. */
export interface WrittenWork {
  quarter: QuarterSpec;
  massing: MassingSpec;
  typologies: TypologySpec[];
  units: UnitTypeSpec[];
  plans: StoreyPlanSpec[];
  /** The programs, by their path in the module: the massing's, and those of the plans the module has not. */
  files: Record<string, string>;
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const line = (v: unknown, most: number): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, most).trim() : '');
const simple = (v: unknown, most: number): string => (typeof v === 'string' ? v.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, most).replace(/-+$/g, '') : '');
const listOf = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const whole = (v: unknown, lo: number, hi: number, otherwise: number): number => {
  const n = Math.round(Number(v));
  return v !== undefined && v !== null && Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : otherwise;
};
const pick = <T extends string>(v: unknown, list: readonly T[], otherwise: T): T => ((list as readonly unknown[]).includes(v) ? (v as T) : otherwise);

/** The letters the bricks of a set stand on: a plan never raises what its set cannot weave. */
export const lettersOf = (spec: Pick<BrickSetSpec, 'bricks'>): Set<string> => new Set(spec.bricks.flatMap((b) => [...Object.values(b.roles ?? {}).join('')]).filter((c) => c in MASSING_ROLES));

/** Whether a module can weave a great work at all: the winding stair, the gate, the programs its rooms are laid with. */
export function weavesWorks(mod: Pick<ComplexModule, 'spec' | 'units' | 'dir'>, files: Readonly<Record<string, string>>): boolean {
  const have = lettersOf(mod.spec);
  return [...'iIWpo'].every((c) => have.has(c)) && !!mod.units?.length && [WHOLE_FILE, ROOMS_FILE, WALL_FILE, ROOM_FILE].every((p) => files[mod.dir + p] !== undefined);
}

/** The programs of the seed's plans a work lays its rooms with (tools/bricks/plans.ts): a storey whole, one of rooms in order, the rooms inside a wall; a unit of one room. */
const WHOLE_FILE = 'plans/piano-intero.xml', ROOMS_FILE = 'plans/piano-stanze.xml', WALL_FILE = 'plans/piano-mura.xml', ROOM_FILE = 'plans/locale.xml';
const ROOMS_LETTERS = [...'abcx'], WALL_ROOM_LETTERS = [...'agmx'];
/** Which room of a list the letters of a program of rooms are of, by how many rooms it has: of two, the third to start is again the first. */
const ROOM_AT: Readonly<Record<number, readonly number[]>> = { 1: [0, 0, 0, 0], 2: [0, 1, 0, 1], 3: [0, 1, 2, 2], 4: [0, 1, 2, 3] };

/** A column of the plan as the answer says it: a letter, what stands on it, whose building it is (its place in the list), if any. */
interface Column {
  letter: string;
  up: string;
  building?: number;
}

/** The end of every work (what is the same for all): what each letter of the plan wears in the layer of the buildings, then its columns raised, then the open ground. */
function raised(columns: readonly Column[], layers: number, outside: string): string {
  const col = (cells: readonly string[]) => [...cells].reverse().join(' ');
  const air = (n: number) => Array<string>(n).fill('A');
  const symbol = (k: number) => `#${FIRST_BUILDING_SYMBOL + 4 * k}`;
  const built = columns.filter((c) => c.building !== undefined);
  const rise = columns.filter((c) => c.up.length > 1);
  const open = columns.filter((c) => c.up.length === 1);
  return `<!-- the layer of the buildings: what every column wears (the kernel's from here on, T846) -->
  <prl>
    ${built.map((c) => `<rule in="${col([c.letter, ...air(layers)])}" out="${col([c.letter, ...air(layers - 1), symbol(c.building!)])}"/>`).join('\n    ')}
  </prl>
  <!-- the columns up -->
  <prl>
    ${rise.map((c) => `<rule in="${col([c.letter, ...air(c.up.length - 1)])}" out="${col([...c.up])}"/>`).join('\n    ')}
    <rule in="A x" out="z x"/>
    <rule in="A u" out="Z u"/>
  </prl>
  <!-- the open ground -->
  ${open.map((c) => `<prl in="${c.letter}" out="${c.up}"/>`).join('\n  ')}
  <prl in="U" out="${outside}"/>
  <prl in="O" out="${outside}"/>`;
}

const ROOT = /^((?:\s*<!--[\s\S]*?-->)*\s*<sequence\b[^>]*?\bvalues=")([^"]*)(")/;

/**
 * The program of a massing from the plan the Architect drew: its letters checked (its own, or the open ground's), the end of every work added
 * (`raised`), the letters of the massing and the symbols of the buildings among its values. Or why not.
 */
export function workProgram(xml: string, columns: readonly Column[], buildings: number, outside: string): { xml: string; layers: number } | { error: string } {
  const root = ROOT.exec(xml);
  if (!root) return { error: 'program: comincia con <sequence values="ASUO…">' };
  const end = xml.lastIndexOf('</sequence>');
  if (end < 0 || xml.slice(end + '</sequence>'.length).trim()) return { error: 'program: finisce con </sequence>' };
  const values = [...root[2]];
  if (values.slice(0, 4).join('') !== 'ASUO') return { error: 'program: values comincia con ASUO, le lettere che il kernel prepara' };
  if (values.includes('#')) return { error: 'program: niente simboli #100 (li mette il kernel): solo la pianta, con le tue lettere' };
  const own = values.filter((c) => !PREPARED.has(c) && !AS_IT_IS.has(c));
  const taken = own.filter((c) => c in MASSING_ROLES || !/^[A-Za-z0-9]$/.test(c));
  if (taken.length) return { error: `program: ${[...new Set(taken)].map((c) => `"${c}"`).join(', ')} sono lettere della massa; la pianta usa lettere tue (${freeLetters().join(' ')}) e columns dice che cosa sale su ognuna` };
  const said = new Set(columns.map((c) => c.letter));
  // Only a letter it writes: one among the values and never drawn stands nowhere.
  const drawn = writtenBy(xml);
  const lost = own.filter((c) => !said.has(c) && drawn.has(c));
  if (lost.length) return { error: `columns: manca ${[...new Set(lost)].map((c) => `"${c}"`).join(', ')}, che il programma scrive (terra libera: up "G", "Y" o "S", senza building)` };
  const extra = columns.filter((c) => !values.includes(c.letter));
  if (extra.length) return { error: `columns: ${extra.map((c) => `"${c.letter}"`).join(', ')} non è fra i values del programma` };
  const layers = Math.max(2, ...columns.map((c) => c.up.length));
  const symbols = Array.from({ length: buildings }, (_v, k) => `#${FIRST_BUILDING_SYMBOL + 4 * k}`);
  const needed = [...new Set([...columns.flatMap((c) => [...c.up]), ...'xuzZ', outside])].filter((c) => !values.includes(c));
  const colours = symbols.map((s) => `<color symbol="${s}" value="808080"/>`).join('\n  ');
  const body = xml.slice(root[0].length, end);
  const open = body.indexOf('>');
  if (open < 0) return { error: 'program: la radice <sequence> non si chiude' };
  return { layers, xml: `${root[1]}${values.join('')}${needed.join('')}${symbols.join('')}${root[3]}${body.slice(0, open + 1)}\n  ${colours}${body.slice(open + 1).replace(/\s*$/, '')}\n  ${raised(columns, layers, outside)}\n</sequence>\n` };
}

/** The letters a program writes: those of its `out` and of the nodes that say a colour. */
const writtenBy = (xml: string): Set<string> => new Set([...xml.matchAll(/\b(?:out|color)="([^"]*)"/g)].flatMap((m) => [...m[1]]));

/** The letters a plan may take as its own: none of the massing's. */
export const freeLetters = (): string[] => [...'abcdefghlmnrstvwyCDELMX'].filter((c) => !(c in MASSING_ROLES) && !PREPARED.has(c));

/** The looks of a building of a great work the kernel says for all: what no such building has (a shop's sign, balconies, the ornaments of a works). */
const PLAIN = { pitch: 1, balconies: 'none', courses: false, signs: false, ground: 'dwelling', dormers: false, timber: false, mezzanine: false } as const;

/** The colours of a building: those the answer says, a colour it does not say the one of `otherwise`. */
function paletteOf(raw: unknown, otherwise: TypologyPalette): TypologyPalette {
  const a = isObj(raw) ? raw : {};
  const { glass: _glass, ...out } = { ...otherwise };
  const hex = (v: unknown) => { const t = typeof v === 'string' ? v.trim().replace(/^#/, '').toLowerCase() : ''; return /^[0-9a-f]{6}$/.test(t) ? t : undefined; };
  for (const k of PALETTE_KEYS) out[k] = hex(a[k]) ?? out[k];
  const glass = hex(a.glass);
  return { ...out, ...(glass ? { glass } : {}) };
}

/**
 * A great work of an answer (rule 5: the kernel assembles it): the plan with its columns raised, every building a typology of its own (`<work>-<key>`),
 * its rooms kinds of unit, its storeys programs of the module's files with those rooms; its quarter has the role that was asked. Why not, where
 * something it cannot do without is missing. The premises are the proof's (`proveWorkSteps`), measured.
 */
export function assembleWork(raw: unknown, wish: WorkWish, mod: ComplexModule): WrittenWork | { error: string } {
  if (!isObj(raw)) return { error: 'work, un oggetto' };
  const a = raw as WorkAnswer;
  const taken = new Set([...mod.quarters.map((q) => q.name), ...mod.massings.map((m) => m.name), ...mod.typologies.map((t) => t.id)]);
  const base = simple(a.key, WORK_LIMITS.id - 2);
  if (!base) return { error: 'key, un nome semplice in inglese' };
  let id = base;
  for (let n = 2; taken.has(id) || [...taken].some((t) => t.startsWith(`${id}-`)); n++) id = `${base}-${n}`;
  const concept = line(a.concept, COMPLEX_LIMITS.concept);
  if (!concept) return { error: 'concept, ciò che il mondo chiama quest’opera' };

  // Its rooms: kinds of unit.
  const units = new Map<string, UnitTypeSpec>();
  const homeOf = mod.units?.find((u) => u.unit === 'dwelling' && !u.whole);
  for (const r of listOf(a.rooms)) {
    if (!isObj(r)) return { error: 'rooms, una lista { key, name, use }' };
    const key = simple(r.key, WORK_LIMITS.key), name = line(r.name, 120);
    if (!key || !name) return { error: 'rooms: ogni stanza ha key (un nome semplice) e name (come la chiama il mondo)' };
    if (units.has(key)) return { error: `rooms: ${key} due volte` };
    if (!(WORK_ROOMS as readonly unknown[]).includes(r.use)) return { error: `rooms.${key}: use, una tra ${WORK_ROOMS.join(', ')}` };
    const use = r.use as WorkRoom;
    if (use === 'home') {
      if (!homeOf) return { error: `rooms.${key}: questo mondo non ha una casa da metterci (use home)` };
      units.set(key, { ...homeOf });
    } else units.set(key, { id: `${id}-${key}`, name, unit: use === 'storeroom' ? 'storage' : 'hall', program: ROOM_FILE, letters: { R: use as RoomUse }, needs: { [use]: 1 }, tags: ['work', use], opens: 'stair' });
  }
  if (!units.size || units.size > WORK_LIMITS.rooms) return { error: `rooms: da 1 a ${WORK_LIMITS.rooms} stanze` };

  // Its buildings: typologies.
  const said = listOf(a.buildings);
  if (!said.length || said.length > WORK_LIMITS.buildings) return { error: `buildings: da 1 a ${WORK_LIMITS.buildings} edifici` };
  const keys = said.map((b) => (isObj(b) ? simple(b.key, WORK_LIMITS.key) : ''));
  if (keys.some((k) => !k)) return { error: 'buildings: ogni edificio ha key, un nome semplice in inglese' };
  if (new Set(keys).size !== keys.length) return { error: 'buildings: due edifici con lo stesso key' };
  const idOf = (k: string) => `${id}-${k}`;
  const like = mod.typologies.find((t) => t.texture === 'stone') ?? mod.typologies[0];
  const typologies: TypologySpec[] = [], plans = new Map<string, StoreyPlanSpec>(), wings: Record<string, string> = {}, used = new Set<string>();
  for (const [i, v] of said.entries()) {
    const b = v as Record<string, unknown>, key = keys[i], at = `buildings.${key}`;
    const name = line(b.name, 200);
    if (!name) return { error: `${at}: name, ciò che se ne vede` };
    const body = b.part_of !== undefined && b.part_of !== '' ? simple(b.part_of, WORK_LIMITS.key) : '';
    if (body && (body === key || !keys.includes(body))) return { error: `${at}: part_of, la key di un altro edificio di cui è una parte (${keys.filter((k) => k !== key).join(', ')})` };
    if (body) wings[idOf(key)] = idOf(body);
    const court = b.court === true;
    const slit = court && b.window === 'slit';
    // The storeys: the rooms of each, in order; a storey said as another is the same program.
    const encloses = b.encloses === true;
    const plan: TypologyPlan = {};
    for (const level of PLAN_LEVELS) {
      const list = [...new Set(listOf(b[level]).map((r) => simple(r, WORK_LIMITS.key)).filter(Boolean))].slice(0, WORK_LIMITS.storeyRooms);
      if (!list.length) continue;
      const unknown = list.filter((r) => !units.has(r));
      if (unknown.length) return { error: `${at}.${level}: ${unknown.join(', ')} non è fra le rooms (${[...units.keys()].join(', ')})` };
      for (const r of list) used.add(r);
      const wall = encloses && level === 'ground';
      const letters = list.length === 1 && !wall ? { c: units.get(list[0])!.id } : Object.fromEntries((wall ? WALL_ROOM_LETTERS : ROOMS_LETTERS).map((l, n) => [l, units.get(list[ROOM_AT[list.length][n]])!.id]));
      const program = wall ? WALL_FILE : list.length === 1 ? WHOLE_FILE : ROOMS_FILE;
      const same = JSON.stringify([program, letters]);
      if (!plans.has(same)) plans.set(same, { name: `${idOf(key)}-${level}`, concept: list.map((r) => units.get(r)!.name).join(', ').slice(0, 80).trim(), program, letters });
      plan[level] = plans.get(same)!.name;
    }
    if (!body && !plan.ground) return { error: `${at}.ground: le stanze del pian terreno, fra le rooms` };
    if (!body && !plan.upper) plan.upper = plan.ground;
    typologies.push({
      ...PLAIN,
      id: idOf(key),
      name,
      use: 'dwelling',
      window: slit ? 'slit' : pick(b.window, WINDOW_KINDS.filter((w) => w !== 'slit'), 'small'),
      sill: whole(b.sill, 3, 20, 9),
      height: whole(b.height, 4, 24, 12),
      width: whole(b.width, 4, 20, slit ? 4 : 8),
      cornice: pick(b.cornice, ['cornice', 'plain', 'eaves', 'none'] as const, 'none'),
      plinth: pick(b.plinth, PLINTHS, 'none'),
      roof: pick(b.roof, ROOF_SHAPES, 'pitched'),
      slope: Number(b.slope) === 0.5 ? 0.5 : 1,
      chimneys: whole(b.chimneys, 0, 4, 0),
      texture: pick(b.texture, ['smooth', 'stone', 'brick', 'concrete'] as const, 'stone'),
      ...(b.lantern === true && b.roof === 'dome' ? { lantern: true } : {}),
      ...(b.clock === true ? { clock: true } : {}),
      ...(encloses ? { walk: true } : {}),
      ...(court ? { entry: 'court' as const } : {}),
      ...(court && b.merlons === true ? { parapet: 'merlons' as const } : {}),
      ...(b.relief !== undefined && whole(b.relief, 0, RELIEF_MOST, 0) > 0 ? { relief: whole(b.relief, 0, RELIEF_MOST, 0) } : {}),
      ...(b.cells === true && hasCells(mod) ? { cellar: 'cell' } : {}),
      palette: paletteOf(b.palette, like.palette),
      ...(Object.keys(plan).length ? { plan } : {}),
    });
  }
  for (const [part, of] of Object.entries(wings)) if (wings[of]) return { error: `buildings: ${part.slice(id.length + 1)} è parte di ${of.slice(id.length + 1)}, che è già parte di un altro` };
  // A wing is laid out with its building: it says the same.
  for (const t of typologies) if (wings[t.id]) { const p = typologies.find((x) => x.id === wings[t.id])!.plan; if (p) t.plan = { ...p }; else delete t.plan; }

  // Its columns: what stands on every letter of the plan.
  const have = lettersOf(mod.spec);
  const most = WORK_LIMITS.layers[wish.ground];
  const columns: Column[] = [];
  for (const c of listOf(a.columns)) {
    if (!isObj(c) || typeof c.letter !== 'string' || [...c.letter].length !== 1 || typeof c.up !== 'string') return { error: 'columns, una lista { letter, up, building }' };
    const up = c.up.replace(/\s+/g, ''), at = `columns "${c.letter}"`;
    // The open ground and the outdoor stair are the kernel's to raise, whatever is said of them.
    if (AS_IT_IS.has(c.letter) || PREPARED.has(c.letter)) continue;
    if (columns.some((x) => x.letter === c.letter)) return { error: `${at}: due volte` };
    const key = c.building !== undefined && c.building !== '' ? simple(c.building, WORK_LIMITS.key) : '';
    if (!key) {
      if (!FREE_COLUMN.test(up) || up === 'P') return { error: `${at}: senza building è terra libera, up "G", "Y" o "S" (non "${up}")` };
      columns.push({ letter: c.letter, up });
      continue;
    }
    const building = keys.indexOf(key);
    if (building < 0) return { error: `${at}: building ${key} non è fra i buildings (${keys.join(', ')})` };
    if (!COLUMNS.some(([re]) => re.test(up))) return { error: `${at}: "${up}" non sta in piedi. Una colonna, dal basso: ${COLUMNS.map(([, w]) => w).join('; ')}` };
    if (up.length > most) return { error: `${at}: "${up}" è di ${up.length} strati, qui al più ${most} (il tetto compreso)` };
    const lost = [...up].filter((x) => !have.has(x));
    if (lost.length) return { error: `${at}: il set di questo mondo non ha tasselli per ${[...new Set(lost)].map((x) => `"${x}"`).join(', ')}` };
    columns.push({ letter: c.letter, up, building });
  }
  if (!columns.some((c) => c.building !== undefined)) return { error: 'columns: niente vi sta in piedi, almeno una colonna di un edificio' };
  if (columns.length > WORK_LIMITS.columns) return { error: `columns: al più ${WORK_LIMITS.columns}` };
  const idle = keys.filter((_k, i) => !columns.some((c) => c.building === i));
  if (idle.length) return { error: `buildings: ${idle.join(', ')} non ha nessuna colonna` };
  if (typeof a.program !== 'string' || !a.program.trim()) return { error: 'program, la pianta come programma MarkovJunior' };
  const made = workProgram(a.program.trim(), columns, said.length, WORK_OUTSIDE[pick(a.outside, Object.keys(WORK_OUTSIDE) as Array<keyof typeof WORK_OUTSIDE>, 'garden')]);
  if ('error' in made) return made;

  const under = underOf(mod, typologies, wish.ground);
  const bare = typeof a.bare === 'number' && Number.isFinite(a.bare) ? Math.max(0, Math.min(1, a.bare)) : 0.5;
  const massing: MassingSpec = {
    name: id,
    concept,
    ground: wish.ground,
    program: `massings/${id}.xml`,
    layers: made.layers,
    weight: 0,
    landmark: true,
    ...(under ? { under } : {}),
    typologies: typologies.map((t) => t.id),
    ...(Object.keys(wings).length ? { wings } : {}),
    props: { bare, most: whole(a.most, 1, 8, 2) },
  };
  const quarter: QuarterSpec = { name: id, concept, role: wish.premise.role, ...(wish.premise.beside ? { beside: true } : {}), ...(wish.premise.land ? { land: true } : {}), massings: { [id]: 1 }, typologies: Object.fromEntries(typologies.map((t) => [t.id, 1])) };
  const own = [...units].filter(([k, u]) => used.has(k) && u.id !== homeOf?.id).map(([, u]) => u);
  return { quarter, massing, typologies, units: own, plans: [...plans.values()], files: { [massing.program]: made.xml } };
}

/** Whether the set of the underground of a module has the cells of a dungeon. */
export const hasCells = (mod: Pick<ComplexModule, 'under'>): boolean => !!mod.under?.bricks.some((b) => (b.tags as readonly string[]).includes('cell'));

/** The program of the underground a work takes: the one of the great works of its module where a building of it asks for cells, else the one its houses of that ground have; none without a stair that goes down. */
function underOf(mod: ComplexModule, typologies: readonly TypologySpec[], ground: ComplexGround): string | undefined {
  if (!mod.under) return undefined;
  const works = new Set(mod.quarters.filter((q) => q.role).flatMap((q) => Object.keys(q.massings)));
  const cells = typologies.some((t) => t.cellar) ? mod.massings.find((m) => works.has(m.name) && m.under)?.under : undefined;
  return cells ?? mod.massings.find((m) => m.ground === ground && !m.body && !works.has(m.name) && m.under)?.under;
}

/** The manifest of a module with a work in it: last in every list, nothing of what it has changed. */
export function withWork(man: Record<string, unknown>, w: WrittenWork): Record<string, unknown> {
  const units = listOf(man.units) as UnitTypeSpec[];
  return {
    ...man,
    massings: [...listOf(man.massings), w.massing],
    typologies: [...listOf(man.typologies), ...w.typologies],
    quarters: [...listOf(man.quarters), w.quarter],
    units: [...units, ...w.units.filter((u) => !units.some((x) => x.id === u.id))],
    plans: [...listOf(man.plans), ...w.plans],
  };
}

export interface WorkProof {
  errors: string[];
  measures: MassingMeasure[];
  /** What it keeps, measured on the seeds of the proof: the premises of its massing, in place of those of the houses of its module (`landmark`). */
  premises?: MassingPremises;
  /** How many plans the seeds gave, how many storeys its own programs laid and how many the kernel's rule. */
  shapes: number;
  storeys: { program: number; rule: number };
}

/** The premises of a work from what it measured: the bounds it stayed in, so that the ones of the houses of its module are not asked of it. */
function measured(ms: readonly MassingMeasure[]): MassingPremises {
  const lo = (f: (m: MassingMeasure) => number) => Math.min(...ms.map(f)), hi = (f: (m: MassingMeasure) => number) => Math.max(...ms.map(f));
  const share = (v: number) => Math.round(v * 100) / 100;
  const out: MassingPremises = {
    storeys: { max: hi((m) => m.storeys.max) },
    footprint: { max: hi((m) => m.footprint.max) },
    buildings: { min: lo((m) => m.buildings), max: hi((m) => m.buildings) },
    touching: { min: share(Math.max(0, lo((m) => m.touching) - 0.01)) },
    green: { max: share(Math.min(1, hi((m) => m.green) + 0.01)) },
  };
  return Object.fromEntries(PREMISE_KEYS.flatMap((k) => (out[k] ? [[k, out[k]]] : []))) as MassingPremises;
}

/**
 * Why a great work does not come into its module (rule 2), in the words the Council reads; without errors, it holds (the header). `files` those of the
 * module (`moduleFiles`); `weave` false leaves out the voxels (a test of the plan). In steps: a turn to the world between two seeds.
 */
export function* proveWorkSteps(mod: ComplexModule, files: Readonly<Record<string, string>>, man: Record<string, unknown>, w: WrittenWork, o: { seeds?: number; weave?: boolean; deadline?: number } = {}): Steps<WorkProof> {
  const none = { measures: [], shapes: 0, storeys: { program: 0, rule: 0 } };
  const next = withWork(man, w);
  const all = { ...files, ...Object.fromEntries(Object.entries(w.files).map(([p, xml]) => [mod.dir + p, xml])) };
  const xml = w.files[w.massing.program];
  if (xml.length > COMPLEX_LIMITS.program) return { ...none, errors: [`program: lungo ${xml.length} caratteri, al più ${COMPLEX_LIMITS.program}`] };
  const shape = [...complexErrors(next), ...planErrors(next, all, mod.dir)];
  if (shape.length) return { ...none, errors: [...new Set(shape)].slice(0, 6).map((e) => e.split(`${w.quarter.name}-`).join('')) };
  const trial: ComplexModule = { ...mod, massings: next.massings as MassingSpec[], typologies: next.typologies as TypologySpec[], quarters: next.quarters as QuarterSpec[], units: next.units as UnitTypeSpec[], plans: next.plans as StoreyPlanSpec[] };
  const lib = planLibrary(trial, all);
  const feet = stairFeetOf(mod.spec);
  const keyOf = (t: Pick<TypologySpec, 'id'>) => t.id.slice(w.quarter.name.length + 1);
  const bodies = w.typologies.filter((t) => !w.massing.wings?.[t.id]);
  const seen = new Map<string, number>(w.typologies.map((t) => [t.id, 0]));
  // The rooms it says, by the kind of unit: each is there, or whoever is told of them does not find them.
  const roomed = new Map<string, number>(w.plans.flatMap((p) => Object.values(p.letters)).flatMap((u) => (typeof u === 'string' ? [[u, 0] as const] : [])));
  const errors: string[] = [], measures: MassingMeasure[] = [], shapes = new Set<string>(), storeys = { program: 0, rule: 0 }, why: Record<string, number> = {};
  const seeds = o.seeds ?? WORK_SEEDS;
  let failures = 0, ran = 0;
  for (let seed = 1; seed <= seeds && failures < WORK_PROOF.failures; seed++) {
    if (seed > 1) yield;
    ran++;
    const wrong: string[] = [];
    try {
      const run = runMassing(trial, w.massing, xml, seed, 5_000, w.quarter);
      const m = run.massing;
      if (!run.buildings.length) throw new Error('la pianta non ha nessun edificio');
      wrong.push(...bayErrors(m, { feet }).slice(0, 2));
      if (run.small.terraces || run.small.merged) wrong.push(smallText(run.small));
      for (const b of run.buildings) {
        for (const id of new Set([b.typology.id, ...[...(b.looks?.values() ?? [])].map((t) => t.id)])) seen.set(id, (seen.get(id) ?? 0) + 1);
        const edge = b.columns.find((c) => c.x === 0 || c.y === 0 || c.x === m.X - 1 || c.y === m.Y - 1);
        if (edge) wrong.push(`${keyOf(b.typology)} sta sull’anello del lotto, in ${edge.x},${edge.y}: l’anello O resta libero`);
      }
      const outer = outerGround(m);
      const shut = Array.from({ length: m.X * m.Y }, (_v, i) => i).filter((i) => m.building(i % m.X, Math.floor(i / m.X)) < 0 && !outer.has(i));
      if (run.buildings.some((b) => b.typology.entry === 'court') && !shut.length) wrong.push('un edificio ha court (si entra dal cortile), ma nessun cortile è chiuso attorno: un muro che lo cinga per intero, e una porta "poR" per entrarvi');
      if (shut.length && !run.buildings.some((b) => b.columns.some((c) => m.letter(c.x, c.y, 0) === 'p'))) wrong.push(`il cortile in ${shut[0] % m.X},${Math.floor(shut[0] / m.X)} è chiuso da ogni lato: ci vuole una porta "poR"`);
      if (!wrong.length) {
        const mended = mendWays(m, run.buildings);
        if (mended.problems.length) wrong.push(mended.problems[0]);
        else if (mended.lowered || mended.moved) wrong.push(`${mended.lowered + mended.moved} vani di stanza non hanno da dove entrare: nessuna porta della scala ci arriva, né a terra la strada o il cortile`);
        else {
          const plan = planOf(mended.massing, mended.buildings, seed, lib);
          const check = checkPlan(plan, mended.massing);
          if (check.unreached || check.noDoor) wrong.push(`a piedi dalla porta non si arriva in ${check.unreached || check.noDoor} ${check.unreached ? 'vani' : 'stanze'}`);
          else if (plan.problems.length) wrong.push(plan.problems[0]);
          const way = plan.terraces.find((t) => t.owner === 'none' && mended.buildings[t.building]?.typology.walk);
          if (way) wrong.push(`il camminatoio in ${way.bays[0] % m.X},${Math.floor(way.bays[0] / m.X) % m.Y} non si raggiunge: una torre "iIW" nel muro, o una scala esterna x u contro di esso (sopra la porta "poR" la terrazza è due piani più su: le torri accanto alla porta sono "iIIW")`);
          for (const type of new Set(plan.units.map((u) => u.type))) if (type !== undefined && roomed.has(type)) roomed.set(type, roomed.get(type)! + 1);
          storeys.program += plan.made.storeys.program, storeys.rule += plan.made.storeys.rule;
          for (const [k, n] of Object.entries(plan.made.why)) why[k] = (why[k] ?? 0) + n;
        }
      }
      if (!wrong.length) {
        const g = measureMassing(m, run.buildings, seed, run.small);
        if (g.storeys.min < 1) wrong.push('un edificio senza un piano di stanze');
        if (g.density < WORK_PROOF.density) wrong.push(`l’opera copre ${Math.round(g.density * 100)} % del suo suolo: una grande opera ne copre almeno ${Math.round(WORK_PROOF.density * 100)} %`);
        measures.push(g);
        let plane = '';
        for (let y = 0; y < m.Y; y++) for (let x = 0; x < m.X; x++) plane += m.building(x, y) >= 0 ? String(m.building(x, y)) : m.letter(x, y, 0);
        shapes.add(plane);
      }
    } catch (e) {
      wrong.push((e as Error).message);
    }
    if (wrong.length) failures++, errors.push(...wrong.slice(0, 2).map((e) => `seme ${seed}: ${e}`));
  }
  const out = (): WorkProof => ({ errors: errors.slice(0, 6), measures, shapes: shapes.size, storeys });
  if (errors.length) return out();
  const lost = bodies.concat(w.typologies.filter((t) => w.massing.wings?.[t.id])).filter((t) => (seen.get(t.id) ?? 0) < ran / 2);
  if (lost.length) errors.push(`${lost.map((t) => `${keyOf(t)} c’è in ${Math.min(ran, seen.get(t.id) ?? 0)} semi su ${ran}`).join(', ')}: la pianta deve trovargli posto quasi sempre`);
  if (shapes.size < Math.min(WORK_PROOF.shapes, ran)) errors.push(`${ran} semi danno ${shapes.size} piante diverse, almeno ${WORK_PROOF.shapes}: symmetry "(xy)", più disegni o una crescita col caso`);
  if (storeys.rule > (storeys.rule + storeys.program) * WORK_PROOF.rule) errors.push(`${storeys.rule} piani su ${storeys.rule + storeys.program} non tengono le loro stanze (${Object.entries(why).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([k]) => k).join('; ') || 'troppo piccoli'}): meno stanze, o un piano più grande`);
  const missing = [...roomed].filter(([, n]) => n < ran / 2);
  if (!errors.length && missing.length) errors.push(`${missing.map(([u, n]) => `${u.startsWith(`${w.quarter.name}-`) ? u.slice(w.quarter.name.length + 1) : 'home'} c’è in ${n} semi su ${ran}`).join(', ')}: un piano non ha posto per tutte le sue stanze, dagliene meno o fallo più grande`);
  if (errors.length) return out();
  const premises = measured(measures);
  if (o.weave === false) return { ...out(), premises };
  // The wave and the kernel's walk on the voxels, bare: what the letters cannot say.
  const spec: MassingSpec = { ...w.massing, premises };
  const woven: ComplexModule = { ...trial, massings: trial.massings.map((m) => (m.name === spec.name ? spec : m)) };
  for (const seed of WORK_WEAVE_SEEDS[w.massing.ground]) {
    yield;
    try {
      const r = yield* buildComplexSteps(woven, all, spec.name, seed, { quarter: w.quarter.name, bare: true, retries: 0, deadline: o.deadline ?? 40_000, explain: true });
      if (r.info.problems?.length) errors.push(`seme ${seed}: sui voxel non regge: ${r.info.problems.slice(0, 2).join(' | ').slice(0, 300)}`);
    } catch (e) {
      const reason = (e as Error).message.replace(/^nessun seme regge [^:]*: /, '');
      errors.push(reason.startsWith(`seme ${seed}:`) ? reason.slice(0, 400) : `seme ${seed}: ${reason.slice(0, 400)}`);
    }
  }
  return { ...out(), ...(errors.length ? {} : { premises }) };
}

// ---------------------------------------------------------------- the examples

/** The letters of a massing of the seed's that the kernel writes at the end of a work: its last nodes, in the order of `raised`. */
const TAIL = /<!-- the layer of the buildings[\s\S]*$/;

/**
 * A great work of a module as the Council would answer it (the example of the request: the castle): its plan without the end the kernel adds, its
 * columns read from that end, its buildings from its typologies, their rooms from their plans. Undefined where it is not written so.
 */
export function workAnswerOf(mod: ComplexModule, files: Readonly<Record<string, string>>, q: QuarterSpec, ground: ComplexGround): WorkAnswer | undefined {
  const m = mod.massings.find((x) => x.ground === ground && (q.massings[x.name] ?? 0) > 0 && x.typologies?.length);
  const xml = m && files[mod.dir + m.program];
  const tail = xml && TAIL.exec(xml);
  if (!m || !xml || !tail) return undefined;
  const cut = (id: string) => simple(id.replace(/^[^-]+-/, ''), WORK_LIMITS.key);
  const worn = new Map<string, number>(), ups = new Map<string, string>();
  for (const [, a, b] of tail[0].matchAll(/<(?:rule|prl) in="([^"]+)" out="([^"]+)"\/>/g)) {
    const from = a.split(' ').reverse(), to = b.split(' ').reverse();
    const symbol = to[to.length - 1];
    if (symbol.startsWith('#')) worn.set(from[0], (Number(symbol.slice(1)) - FIRST_BUILDING_SYMBOL) / 4);
    else ups.set(from[0], to.join(''));
  }
  const open = ups.get('U') ?? 'G';
  for (const c of ['U', 'O', 'x', 'u']) ups.delete(c);
  const root = ROOT.exec(xml);
  if (!root || !ups.size) return undefined;
  const drop = new Set(Object.keys(MASSING_ROLES).filter((c) => !PREPARED.has(c) && !AS_IT_IS.has(c)));
  const body = xml.slice(root[0].length, xml.length - tail[0].length).replace(/<!--[\s\S]*?-->\s*/g, '').replace(/\s*<color symbol="#1\d\d"[^>]*\/>/g, '').trimEnd();
  const drawn = writtenBy(body);
  const kept = [...root[2].replace(/#1\d\d/g, '')].filter((c) => !drop.has(c) && (PREPARED.has(c) || drawn.has(c)));
  const rooms = new Map<string, { key: string; name: string; use: WorkRoom }>();
  const roomOf = (unit: string): string | undefined => {
    const u = mod.units?.find((x) => x.id === unit);
    if (!u) return undefined;
    const use = u.unit === 'dwelling' ? 'home' : (Object.keys(u.needs ?? {}).find((x) => (WORK_ROOMS as readonly string[]).includes(x)) as WorkRoom | undefined) ?? 'storeroom';
    const key = simple(use, WORK_LIMITS.key);
    if (!rooms.has(key)) rooms.set(key, { key, name: u.name, use });
    return key;
  };
  const listAt = (t: TypologySpec, level: PlanLevel): string[] | undefined => {
    const name = [t.plan?.[level]].flat()[0];
    const p = name !== undefined ? mod.plans?.find((x) => x.name === name) : undefined;
    return p && [...new Set(Object.values(p.letters).flatMap((v) => (typeof v === 'string' ? [v] : Object.keys(v))).flatMap((u) => roomOf(u) ?? []))];
  };
  const buildings = m.typologies!.flatMap((id) => {
    const t = mod.typologies.find((x) => x.id === id);
    if (!t) return [];
    const wing = m.wings?.[id];
    return [{
      key: cut(id),
      name: t.name,
      ...(wing ? { part_of: cut(wing) } : {}),
      ...(t.walk ? { encloses: true } : {}),
      ...(t.entry === 'court' ? { court: true } : {}),
      ...(t.parapet ? { merlons: true } : {}),
      ...(t.relief ? { relief: t.relief } : {}),
      ...(t.cellar ? { cells: true } : {}),
      window: t.window, sill: t.sill, height: t.height, width: t.width, roof: t.roof, slope: String(t.slope), chimneys: t.chimneys, cornice: t.cornice, plinth: t.plinth, texture: t.texture,
      palette: t.palette,
      ...(wing ? {} : Object.fromEntries(PLAN_LEVELS.flatMap((l) => { const list = listAt(t, l); return list?.length ? [[l, list]] : []; }))),
    }];
  });
  return {
    key: simple(q.role ?? m.name, 14),
    concept: m.concept,
    program: `${root[1].replace(/<!--[\s\S]*?-->\s*/g, '').trimStart()}${kept.join('')}${root[3]}${body}\n</sequence>`,
    columns: [...ups].filter(([letter]) => drawn.has(letter)).map(([letter, up]) => ({ letter, up, ...(worn.has(letter) ? { building: buildings[worn.get(letter)!]?.key } : {}) })).filter((c) => !AS_IT_IS.has(c.letter)),
    outside: open === 'S' ? 'street' : open === 'Y' ? 'yard' : 'garden',
    buildings,
    rooms: [...rooms.values()],
    ...(m.props?.bare !== undefined ? { bare: m.props.bare } : {}),
    ...(m.props?.most !== undefined ? { most: m.props.most } : {}),
  };
}

/** What the local models put in the main hall of a work, by what it is for; elsewhere a great hall. */
const HALL_OF: Partial<Record<Role, WorkRoom>> = { worship: 'worship', defense: 'armoury', harbour: 'storeroom' };

/**
 * The work the local models write, for any set with walls (what a world without the Council has, and what the tests lay): a wall with its way on top
 * and its towers round a court, a gate between two of them, the tall house in a corner; on a block a hall more against the wall.
 */
export function sampleWork(wish: WorkWish): WorkAnswer {
  const hall = HALL_OF[wish.premise.role] ?? 'great-hall';
  const lot = [
    ['twwee', 'wYYde', 'wYYDe', 'wvYYw', 'ygywt'],
    ['twwee', 'wYYde', 'wYYDe', 'wYYvw', 'twygy'],
    ['twwee', 'yYYde', 'gvYDe', 'yYYYw', 'twwwt'],
    ['tweee', 'wYedD', 'wYYYw', 'wvYYw', 'ygywt'],
  ];
  const block = [
    ['twwwtwwee', 'wYYYYYYde', 'wsssYYYDe', 'wsssYYYYw', 'tYYYYYYYt', 'wYYYYYYYw', 'wYYYYYYYw', 'wYYvYYYYw', 'twygywwwt'],
    ['twwwtwwee', 'wYYYYYYde', 'wYYYYYYDe', 'wssYYYYYw', 'tssYYYYYt', 'wssYYYYYw', 'wYYYYYYYw', 'wYYYYvYYw', 'twwwygywt'],
  ];
  const plans = wish.ground === 'lot' ? lot : block;
  const n = plans[0].length;
  const free = Array<string>(n).fill('U'.repeat(n)).join('/');
  const palette = { wall: '9c968a', wall2: '7e7a70', trim: 'c8c2b4', frame: '3a2a1e', shutter: '4a3424', roof: '5a4a40', roof2: '4e4038', terrace: 'aca698', core: '928c80', slab: '6a5a48', accent: '4a3424', sign: '7a2e22' };
  const stone = { palette, texture: 'stone', sill: 9, height: 12 };
  return {
    key: `great-${wish.premise.role}`.slice(0, 14),
    concept: 'una grande opera di pietra con la sua corte',
    program: `<sequence values="ASUOYwtygedDv${wish.ground === 'block' ? 's' : ''}" symmetry="(xy)">
  <prl in="S" out="U"/>
  <one steps="1">
    ${plans.map((rows) => `<rule in="${free}" out="${rows.join('/')}"/>`).join('\n    ')}
  </one>
  <all in="[UO]/g" out="v/*"/>
  <all><rule in="[UO]/v/g" out="v/*/*"/><rule in="[UO]/v/v" out="v/*/*"/></all>
</sequence>`,
    columns: [
      { letter: 'w', up: 'HR', building: 'wall' },
      { letter: 't', up: 'iIW', building: 'tower' },
      { letter: 'y', up: 'iIIW', building: 'tower' },
      { letter: 'g', up: 'poR', building: 'tower' },
      { letter: 'e', up: 'HBBR', building: 'house' },
      { letter: 'd', up: 'qkkT', building: 'house' },
      { letter: 'D', up: 'QKKV', building: 'house' },
      ...(wish.ground === 'block' ? [{ letter: 's', up: 'HF', building: 'hall' }] : []),
      { letter: 'v', up: 'Y' },
    ],
    outside: 'garden',
    buildings: [
      { key: 'wall', name: 'un muro di pietra col camminatoio', encloses: true, court: true, window: 'small', width: 6, ...stone, ground: ['store', 'beds'] },
      { key: 'tower', name: 'una torre di pietra con la scala a chiocciola', part_of: 'wall', encloses: true, court: true, window: 'small', width: 6, ...stone },
      { key: 'house', name: 'la casa alta di pietra con le finestre ad arco', court: true, window: 'arched', width: 8, ...stone, ground: ['hall'], upper: ['beds'], top: ['home'] },
      ...(wish.ground === 'block' ? [{ key: 'hall', name: 'una sala bassa di pietra col tetto a falde', court: true, window: 'arched', width: 8, ...stone, roof: 'pitched', cornice: 'eaves', ground: ['table'] }] : []),
    ],
    rooms: [
      { key: 'hall', name: 'la sala grande', use: hall },
      { key: 'beds', name: 'il dormitorio', use: 'dormitory' },
      { key: 'store', name: 'il deposito', use: 'storeroom' },
      { key: 'home', name: 'le stanze del custode', use: 'home' },
      ...(wish.ground === 'block' ? [{ key: 'table', name: 'il refettorio', use: 'dining-hall' }] : []),
    ],
    bare: 0.5,
    most: 2,
  };
}

/** Bays a side of the ground a work stands on, for the request. */
export const workBays = (g: ComplexGround): number => GROUND_BAYS[g];
