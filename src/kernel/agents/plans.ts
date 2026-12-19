// The Architect writes the plan of a typology (T728, C6 of the chain of docs/design/catena-delle-scale.md §§ 3.3, 4.4, 8.2; ADR-0386 for the
// plan in the kernel). When a region asks for a typology (`writeTypology`), the Architect says what is inside its buildings: the programs of
// its storeys by name among the module's, and, where the kind of building needs what the module has not, a kind of unit of its own (its
// program on the sheet of a unit, its rooms, its minimums) and a program of a storey that holds it (its own, or one of the module's with
// its letters given to the new kind). The kernel reads the answer (`readPlan`), proves every new entry on the real sheets of the module's
// massings (`provePlan`, rule 2) and gives back once, with the reasons and the measures, what does not hold; then the typology takes the
// plan of the typology of the module most like it, which holds already. A world without the Architect writes the sample (`samplePlan`): a
// kind of unit like the module's, with its program, and the storeys that hold it.
//
// What the Architect is taught (its guide, `prompts/agents/sculptor/plan.md`): the two sheets and the letters the kernel prepares, that the
// kernel counts the minimums and the program only disposes, and that a program cannot count: the word that runs through the unit (the rules
// with `V` of the seed's flat) is how a program does a thing once.

import type { Schema } from '../ai/models';
import type { ComplexModule, TypologySpec } from '../complex';
import { PLAN_LEVELS, PLAN_LIMITS, PLAN_USES, STOREY_SHEET, UNIT_KINDS, UNIT_SHEET, planErrors, type PlanLevel, type PlanUse, type StoreyPlanSpec, type TypologyPlan, type UnitKind, type UnitTypeSpec } from '../complexplan';
import { planMeasureText, provePlan } from '../planproof';
import { SHEET_LIMITS } from '../sheet';
import type { Council } from './council';
import { simpleName } from './quarters';

export const PLAN_TASK = 'typology.plan';
/** Its guide, a section of the Sculptor's (ADR-0239): the universe's, else the kernel's below. */
export const PLAN_GUIDE_PATH = 'prompts/agents/sculptor/plan.md';
/** What a level of the typology says to take the program of a storey the Architect writes in the same answer. */
export const NEW_STOREY = 'new';
/** What a letter of a storey says to hold the kind of unit the Architect writes in the same answer. */
export const NEW_UNIT = 'new';

/** The kinds of unit the Architect may write: every one but the common parts (the hall, the gallery are the kernel's and the module's). */
const WRITABLE_KINDS = UNIT_KINDS.filter((k) => k !== 'common');

export function planSchema(mod: Pick<ComplexModule, 'units' | 'plans'>): Schema {
  const plans = (mod.plans ?? []).map((p) => p.name);
  const units = (mod.units ?? []).map((u) => u.id);
  const level = (what: string) => ({ type: 'STRING' as const, enum: [...plans, NEW_STOREY], description: `the program of its ${what}: a name of the list, or "${NEW_STOREY}" for the storey you write` });
  return {
    type: 'OBJECT',
    properties: {
      unit: {
        type: 'OBJECT',
        description: 'only if the kind of building needs a kind of unit the module has not: yours, with the program of its rooms',
        properties: {
          name: { type: 'STRING', description: 'a simple name: lowercase letters, digits and dashes' },
          concept: { type: 'STRING', description: 'what the people of the world call such a unit, in the language of the world' },
          kind: { type: 'STRING', enum: [...WRITABLE_KINDS], description: 'what it is' },
          program: { type: 'STRING', description: `the MarkovJunior XML program of its rooms on the sheet of a unit, root <sequence values="${UNIT_SHEET}…" symmetry="(xy)">` },
          rooms: { type: 'ARRAY', description: 'the function of the rooms of every letter it leaves', items: { type: 'OBJECT', properties: { letter: { type: 'STRING' }, use: { type: 'STRING', enum: [...PLAN_USES] } }, required: ['letter', 'use'] } },
          needs: { type: 'ARRAY', description: 'its minimums: the fewest rooms of a function', items: { type: 'OBJECT', properties: { use: { type: 'STRING', enum: [...PLAN_USES] }, rooms: { type: 'INTEGER' } }, required: ['use', 'rooms'] } },
          baysMin: { type: 'INTEGER', description: 'the fewest bays it takes' },
          baysMax: { type: 'INTEGER', description: 'the most bays it takes (optional)' },
          whole: { type: 'BOOLEAN', description: 'a dwelling that is a whole house: one unit on all the storeys of its building, the stair its own (optional)' },
        },
        required: ['name', 'concept', 'kind', 'program', 'rooms'],
      },
      storey: {
        type: 'OBJECT',
        description: 'only if no program of the list holds what its storeys need: yours; with "like" it takes the program of that storey of the list and you only say the units of its letters',
        properties: {
          name: { type: 'STRING', description: 'a simple name' },
          concept: { type: 'STRING', description: 'what the people of the world call such a storey' },
          like: { type: 'STRING', enum: plans, description: 'a storey of the list whose program it takes (then write no program)' },
          program: { type: 'STRING', description: `the MarkovJunior XML program of the storey on the sheet of a storey, root <sequence values="${STOREY_SHEET}…" symmetry="(xy)">` },
          units: { type: 'ARRAY', description: `the kind of unit of every letter it leaves: an id of the list, or "${NEW_UNIT}" for yours`, items: { type: 'OBJECT', properties: { letter: { type: 'STRING' }, unit: { type: 'STRING', enum: [...units, NEW_UNIT] } }, required: ['letter', 'unit'] } },
        },
        required: ['name', 'concept', 'units'],
      },
      ground: level('ground storey'),
      upper: level('storeys above'),
      top: level('top storey (optional: else as above)'),
    },
    required: ['ground', 'upper'],
  };
}

/** What a typology's plan brings with it: the entries it adds to the module and their programs. */
export interface ReadPlan {
  plan: TypologyPlan;
  units: UnitTypeSpec[];
  plans: StoreyPlanSpec[];
  /** The programs of the new entries, by their path in the module (a storey that takes a program of the module brings none). */
  files: Record<string, string>;
  /** Where the typology takes the new storey. */
  levels: PlanLevel[];
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const int = (v: unknown, lo: number, hi: number): number | undefined => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= lo && n <= hi ? n : undefined;
};

/** The Architect's answer as the kernel reads it, or why it cannot. `taken` the paths of the module's files (a new program never takes one). */
export function readPlan(raw: unknown, mod: Pick<ComplexModule, 'units' | 'plans'>, taken: ReadonlySet<string>): ReadPlan | { error: string } {
  if (!isObj(raw)) return { error: 'la risposta non è un oggetto' };
  const units = mod.units ?? [], plans = mod.plans ?? [];
  const files: Record<string, string> = {};
  const paths = new Set(taken);
  const out: ReadPlan = { plan: {}, units: [], plans: [], files, levels: [] };
  let unitId: string | undefined;
  if (isObj(raw.unit)) {
    const u = raw.unit;
    const id = simpleName(text(u.name, 40) || text(u.concept, 40), new Set(units.map((x) => x.id)), 'unita');
    const program = `plans/${simpleName(id, new Set([...paths].map((p) => p.replace(/^.*plans\/|\.xml$/g, ''))), 'unita')}.xml`;
    const xml = typeof u.program === 'string' ? u.program.trim() : '';
    if (!xml) return { error: 'unit.program, il programma delle sue stanze' };
    const kind = (WRITABLE_KINDS as readonly unknown[]).includes(u.kind) ? (u.kind as UnitKind) : undefined;
    if (!kind) return { error: `unit.kind, uno tra ${WRITABLE_KINDS.join(', ')}` };
    const letters: Record<string, PlanUse> = {};
    for (const r of Array.isArray(u.rooms) ? u.rooms : []) if (isObj(r) && typeof r.letter === 'string' && (PLAN_USES as readonly unknown[]).includes(r.use)) letters[r.letter.trim()] = r.use as PlanUse;
    const needs: Partial<Record<PlanUse, number>> = {};
    for (const n of Array.isArray(u.needs) ? u.needs : []) if (isObj(n) && (PLAN_USES as readonly unknown[]).includes(n.use) && int(n.rooms, 1, 4) !== undefined) needs[n.use as PlanUse] = int(n.rooms, 1, 4);
    const min = int(u.baysMin, 1, 64), max = int(u.baysMax, 1, 64);
    const spec: UnitTypeSpec = {
      id,
      name: text(u.concept, 200) || id,
      unit: kind,
      program,
      letters,
      ...(Object.keys(needs).length ? { needs } : {}),
      ...(min !== undefined || max !== undefined ? { bays: { ...(min !== undefined ? { min } : {}), ...(max !== undefined ? { max } : {}) } } : {}),
      ...(u.whole === true && kind === 'dwelling' ? { whole: true as const } : {}),
      tags: ['architect'],
    };
    out.units.push(spec);
    files[program] = xml;
    paths.add(program);
    unitId = id;
  }
  let storeyName: string | undefined;
  if (isObj(raw.storey)) {
    const s = raw.storey;
    const name = simpleName(text(s.name, 40) || text(s.concept, 40), new Set(plans.map((p) => p.name)), 'piano');
    const like = typeof s.like === 'string' ? plans.find((p) => p.name === s.like) : undefined;
    const xml = typeof s.program === 'string' ? s.program.trim() : '';
    const letters: Record<string, string | Record<string, number>> = like && !xml ? { ...like.letters } : {};
    for (const e of Array.isArray(s.units) ? s.units : []) {
      if (!isObj(e) || typeof e.letter !== 'string' || typeof e.unit !== 'string') continue;
      const id = e.unit === NEW_UNIT ? unitId : units.some((x) => x.id === e.unit) ? e.unit : undefined;
      if (!id) return { error: e.unit === NEW_UNIT ? `storey.units: "${NEW_UNIT}" senza un tipo di unità tuo (unit)` : `storey.units: ${e.unit} non è un tipo di unità del modulo` };
      letters[e.letter.trim()] = id;
    }
    let program: string;
    if (xml) {
      program = `plans/${simpleName(name, new Set([...paths].map((p) => p.replace(/^.*plans\/|\.xml$/g, ''))), 'piano')}.xml`;
      files[program] = xml;
      paths.add(program);
    } else if (like) program = like.program;
    else return { error: 'storey: o program, il programma del piano, o like, il piano della lista di cui prende il programma' };
    out.plans.push({ name, concept: text(s.concept, 80) || name, program, letters, ...(like?.small && !xml ? { small: { ...like.small } } : {}), ...(like?.bays && !xml ? { bays: { ...like.bays } } : {}) });
    storeyName = name;
  }
  if (unitId && !out.plans.some((p) => Object.values(p.letters).includes(unitId!))) return { error: `il tipo di unità ${unitId} non sta in nessun piano: lo dica una lettera del piano tuo (storey.units, "${NEW_UNIT}")` };
  for (const l of PLAN_LEVELS) {
    const v = raw[l];
    if (v === undefined || v === '') continue;
    if (v === NEW_STOREY) {
      if (!storeyName) return { error: `${l}: "${NEW_STOREY}" senza un piano tuo (storey)` };
      out.plan[l] = storeyName;
      out.levels.push(l);
    } else if (typeof v === 'string' && plans.some((p) => p.name === v)) out.plan[l] = v;
    else return { error: `${l}: ${String(v)} non è un programma di piano del modulo` };
  }
  if (!out.plan.ground || !out.plan.upper) return { error: 'ground e upper, i programmi dei suoi piani' };
  if (storeyName && !out.levels.length) return { error: `il piano ${storeyName} non sta in nessun livello della tipologia (ground, upper, top: "${NEW_STOREY}")` };
  return out;
}

/** What the proof of a plan measured, entry by entry, in a line. */
export interface PlanWritten extends ReadPlan {
  measures: string[];
  calls: number;
}

/**
 * Whether what a plan brings may come into the module (rule 2): the new kind of unit proved in the pools of its kind and on the kernel's own
 * shapes, the new storey with it on the levels the typology takes it, and the typology's plan among the module's entries. The reasons and
 * the measures, none if it holds.
 */
export function provePlanned(mod: ComplexModule, files: Readonly<Record<string, string>>, typology: TypologySpec, read: ReadPlan): { errors: string[]; measures: string[] } {
  const measures: string[] = [];
  let m: ComplexModule = mod;
  let f: Record<string, string> = { ...files };
  for (const u of read.units) {
    const proof = provePlan(m, f, { unit: u }, read.files[u.program]);
    measures.push(`${u.id}: ${planMeasureText(proof.measure)}`);
    if (proof.errors.length) return { errors: proof.errors.map((e) => `tipo di unità ${u.id}: ${e}`), measures };
    m = { ...m, units: [...(m.units ?? []), u] };
    f = { ...f, [mod.dir + u.program]: read.files[u.program] };
  }
  for (const p of read.plans) {
    const xml = read.files[p.program] ?? f[mod.dir + p.program] ?? '';
    const proof = provePlan(m, f, { plan: p }, xml, { levels: read.levels.length ? read.levels : undefined });
    measures.push(`${p.name}: ${planMeasureText(proof.measure)}`);
    if (proof.errors.length) return { errors: proof.errors.map((e) => `programma di piano ${p.name}: ${e}`), measures };
    m = { ...m, plans: [...(m.plans ?? []), p] };
    if (read.files[p.program]) f = { ...f, [mod.dir + p.program]: read.files[p.program] };
  }
  const whole = planErrors({ massings: m.massings, typologies: [...m.typologies, { ...typology, plan: read.plan }], units: m.units, plans: m.plans }, f, mod.dir);
  return { errors: whole.slice(0, 6), measures };
}

/** The kernel's guide when the universe has none (a universe of before T728). */
const GUIDE = `## The plan of a typology
You say what is inside the buildings of a typology: the programs of its storeys, and where its kind of building needs it a kind of unit of
your own with the program of its rooms. The kernel prepares a sheet for every storey and for every unit (a cell a bay, 2 × 2 tiles), runs
your programs on it with a seed, reads what they leave and checks it: every unit one door, nobody through another's home, the minimums
of every kind (a dwelling a kitchen, a bathroom and a bedroom). The kernel counts; your program only disposes. A program cannot count:
to do a thing once, mark it and let a word run through the unit (the rules with V), so the next try is made only where the first found
no place.`;

/** A program of a unit as the guide and the examples show it: the module's flat with its comments, else the first dwelling's. */
function exampleUnit(mod: ComplexModule, files: Readonly<Record<string, string>>): string {
  const u = (mod.units ?? []).find((x) => x.unit === 'dwelling' && !x.whole) ?? (mod.units ?? []).find((x) => x.unit === 'dwelling');
  return (u && files[mod.dir + u.program]) || '';
}

export interface PlanRequest {
  mod: ComplexModule;
  files: Readonly<Record<string, string>>;
  /** The typology as the Architect and the Artist wrote it (its forms, its palette), without its plan. */
  typology: TypologySpec;
  /** What the region asked for, in its words. */
  look: string;
  guide?: string;
  model?: string;
  chi?: string;
}

/** The names of a level of a typology's plan, in order. */
const namesOf = (v: string | string[] | undefined): string[] => (Array.isArray(v) ? [...v] : v ? [v] : []);

/**
 * A plan with the programs of the typology most like it after the new storey on every level that takes it (T728): the typology's own
 * first, then those that hold already, for the storeys its own is not written for (a gallery on a small storey).
 */
export function withFallbacks(plan: TypologyPlan, levels: readonly PlanLevel[], like: Pick<TypologySpec, 'plan'> | undefined): TypologyPlan {
  const out: TypologyPlan = { ...plan };
  for (const l of levels) {
    const own = namesOf(plan[l]);
    const more = namesOf(like?.plan?.[l] ?? (l === 'top' ? like?.plan?.upper : undefined)).filter((n) => !own.includes(n));
    const all = [...own, ...more].slice(0, PLAN_LIMITS.pool);
    out[l] = all.length === 1 ? all[0] : all;
  }
  return out;
}

/** The typology of the module most like a new one, whose plan a typology takes where its own does not hold: the same use, else the first with a plan. */
export function likeTypology(mod: Pick<ComplexModule, 'typologies'>, t: Pick<TypologySpec, 'use' | 'ground'>): TypologySpec | undefined {
  const planned = mod.typologies.filter((x) => x.plan);
  return planned.find((x) => x.use === t.use && x.ground === t.ground) ?? planned.find((x) => x.use === t.use) ?? planned[0];
}

/**
 * The sample the local models write (and the shape of an answer the guide shows): a kind of unit like the module's that the typology most
 * like this one holds on its storeys above (its program the module's, its name of its own), and a storey that takes the program of that
 * storey with its letters given to the new kind; the ground as that typology's. Undefined where the module has no such entries.
 */
export function samplePlan(mod: ComplexModule, files: Readonly<Record<string, string>>, t: Pick<TypologySpec, 'id' | 'name' | 'use' | 'ground'>): Record<string, unknown> | undefined {
  const like = likeTypology(mod, t);
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  // The storey above that holds on any storey (no bound on its bays: a gallery holds only on a large one), else the first.
  const uppers = namesOf(like?.plan?.upper);
  const upperName = uppers.find((n) => !(mod.plans ?? []).find((p) => p.name === n)?.bays) ?? uppers[0] ?? first(like?.plan?.ground);
  const groundName = first(like?.plan?.ground);
  const storey = (mod.plans ?? []).find((p) => p.name === upperName);
  if (!like || !storey || !groundName) return undefined;
  const ofUnit = (id: string) => (mod.units ?? []).find((u) => u.id === id);
  const lived = Object.entries(storey.letters).filter(([, v]) => typeof v === 'string' && ['dwelling', 'lodging'].includes(ofUnit(v)?.unit ?? ''));
  const base = lived.length ? ofUnit(lived[0][1] as string) : undefined;
  const xml = base ? files[mod.dir + base.program] : undefined;
  if (!base || !xml) return undefined;
  return {
    unit: {
      name: `${base.id}-${t.id}`.slice(0, 40),
      concept: `${base.name} di ${t.name}`.slice(0, 200),
      kind: base.unit,
      program: xml,
      rooms: Object.entries(base.letters).map(([letter, use]) => ({ letter, use })),
      needs: Object.entries(base.needs ?? {}).map(([use, rooms]) => ({ use, rooms })),
      ...(base.bays?.min ? { baysMin: base.bays.min } : {}),
      ...(base.bays?.max ? { baysMax: base.bays.max } : {}),
      ...(base.whole ? { whole: true } : {}),
    },
    storey: { name: `${storey.name}-${t.id}`.slice(0, 40), concept: storey.concept, like: storey.name, units: lived.filter(([, v]) => v === base.id).map(([letter]) => ({ letter, unit: NEW_UNIT })) },
    ground: groundName,
    upper: NEW_STOREY,
    top: NEW_STOREY,
  };
}

/**
 * Asks the Architect for the plan of a typology (`typology.plan`): the module's kinds of unit and programs of the storeys, the typologies
 * like it with their plans, an example of a unit's program in the prompt; the answer read (`readPlan`), proved (`provePlanned`); what does
 * not hold goes back once with the reasons. Undefined if the second answer does not hold either.
 */
export async function writePlan(c: Council, req: PlanRequest): Promise<PlanWritten | undefined> {
  const { mod, files, typology } = req;
  const units = mod.units ?? [], plans = mod.plans ?? [];
  if (!units.length || !plans.length) return undefined;
  const taken = new Set(Object.keys(files).filter((p) => p.startsWith(mod.dir)).map((p) => p.slice(mod.dir.length)));
  const describeUnit = (u: UnitTypeSpec) => `- \`${u.id}\` (${u.unit}${u.whole ? ', a whole house' : ''}): ${u.name}; letters ${Object.entries(u.letters).map(([l, use]) => `${l} ${use}`).join(', ')}${u.needs ? `; needs ${Object.entries(u.needs).map(([use, n]) => `${n} ${use}`).join(', ')}` : ''}${u.bays ? `; bays ${u.bays.min ?? 1}-${u.bays.max ?? '…'}` : ''}`;
  const describePlan = (p: StoreyPlanSpec) => `- \`${p.name}\`: ${p.concept}; letters ${Object.entries(p.letters).map(([l, v]) => `${l} ${typeof v === 'string' ? v : Object.keys(v).join('|')}`).join(', ')}${p.bays ? `; for storeys of ${p.bays.min ?? 1}-${p.bays.max ?? '…'} room bays` : ''}`;
  const kin = mod.typologies.filter((t) => t.plan && t.use === typology.use).slice(0, 4);
  const like = likeTypology(mod, typology);
  const lines = [
    `The typology: «${typology.name}» (${typology.use}${typology.ground === 'shops' ? ', shops on the ground' : ''}): ${req.look.slice(0, 600)}`,
    `## The sheet of a storey (a cell a bay)
The kernel marks \`U\` a free room bay, \`e\` a bay where the door of a unit may stand (before or beside the landing of the stair, at the head of an outdoor stair), \`T\` a landing; around them \`S\` the street, \`O\` the open ground (or the air above it), \`X\` a blind wall. Your program leaves a letter of yours on every \`U\` and \`e\`: the bays of one letter side by side are a unit of the kind that letter says.`,
    `## The sheet of a unit
\`U\` its bays, \`E\` the bay behind its door; around them \`O\` the open (a window may be there), \`S\` the street, \`X\` a blind wall, \`N\` the stair or a common part. Your program leaves a letter of yours on every \`U\` and \`E\`: the bays of one letter side by side are a room of the function that letter says. Letters you may use: any letter but ${[...new Set([...STOREY_SHEET, ...UNIT_SHEET, 'A'])].join(' ')}; at most ${SHEET_LIMITS.letters} of your own.`,
    `## The kinds of unit of this world\n${units.map(describeUnit).join('\n')}`,
    `## The programs of the storeys of this world\n${plans.map(describePlan).join('\n')}`,
    `## Typologies like this one and their plans\n${(kin.length ? kin : like ? [like] : []).map((t) => `- \`${t.id}\` ${t.name}: ${JSON.stringify(t.plan)}`).join('\n') || '(none)'}`,
    `## The program of a unit of this world (an example: the word that a bathroom is there runs through the unit with V)\n${exampleUnit(mod, files)}`,
    `## What the kernel guarantees, whatever your program is
- every unit one door, by what it is: a home, rooms to let, a storeroom from the stair or a common part (on any storey); a shop and a public hall only from the street, a garage only from a street (so on the ground storey); nobody goes through another's home;
- the minimums: a dwelling a kitchen, a bathroom and a bedroom (three bays at least), rooms to let a room, and the needs of every kind; a unit that misses them is laid out by the next seed, then by the kernel's rule;
- nobody enters through a bathroom, a storeroom, the fitting rooms; every room one door, a tree from the unit's door.
Your program must decide every \`U\` and \`E\` (and every \`U\` and \`e\` of a storey) and end: a node that could run forever has \`steps\`. At most ${SHEET_LIMITS.program} characters.`,
    `Write the plan of this typology: the programs of its storeys by name (ground, upper, top). If this kind of building holds a kind of unit the world has not yet (another way of living, a trade, a service), write it, with the program of its rooms and its minimums, and a storey that holds it (\`like\` a storey of the list, giving your kind to the letters that were the homes, or a program of your own), and say "${NEW_STOREY}" on the levels of the typology that take your storey (a storey no level takes does not come in). Else name only the programs of the list.`,
  ];
  const prompt = lines.join('\n\n');
  const system = [req.guide ?? GUIDE];
  const schema = planSchema(mod);
  let ask = prompt;
  for (let calls = 1; calls <= 2; calls++) {
    const answer = await c.ask<unknown>('sculptor', PLAN_TASK, ask, schema, { system, specialty: 'architect', temperature: 0.4, ...(req.model ? { model: req.model } : {}), ...(req.chi ? { chi: req.chi } : {}), data: { sample: samplePlan(mod, files, typology) } });
    const read = readPlan(answer, mod, taken);
    let why: string;
    if ('error' in read) why = read.error;
    else {
      const broken = await c.fourthWall([...read.units.map((u) => u.name), ...read.plans.map((p) => p.concept)].join('. '));
      const proof = broken ? { errors: [`rompe la quarta parete: ${broken}`], measures: [] } : provePlanned(mod, files, typology, read);
      if (!proof.errors.length) {
        read.plan = withFallbacks(read.plan, read.levels, like);
        c.say('sculptor', 'propone', `la planimetria di «${typology.name}»: ${JSON.stringify(read.plan)}${read.units.length ? `, ${read.units.map((u) => `«${u.name}»`).join(', ')}` : ''} (${proof.measures.join('; ') || 'programmi del modulo'})`, undefined, PLAN_TASK);
        return { ...read, measures: proof.measures, calls };
      }
      why = `${proof.errors.slice(0, 4).join('; ')}${proof.measures.length ? ` (misure: ${proof.measures.join('; ')})` : ''}`;
    }
    c.say('kernel', 'scarta', `planimetria di «${typology.name}»: ${why.slice(0, 300)}`, 'sculptor', PLAN_TASK);
    ask = `${prompt}\n\nYour answer before does not hold: ${why}. Answer again, the whole plan.`;
  }
  return undefined;
}
