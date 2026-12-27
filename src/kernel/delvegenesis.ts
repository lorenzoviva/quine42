// A delve written by the Council (T795, ADR-0454): how its answer becomes a module of the world and what it is proved against before it comes in.
// The kernel writes the manifest (rule 5): a data module `delve.<key>` with one voice, the kinds of unit of its halls and of its corridors, the
// program of its floors, beside the seed's `world.delves`, read by the same `readDelves`. What everybody's is, the kernel's: the program of a
// room of a hall (all its bays open into each other), the landings, the skeleton, a door for every hall (`composeDelve`). The Council says what
// the halls are, what stands in them (the spots the library has something made for) and how they lie on a floor.
//
// The proof (rule 2): the shape (`delveModuleErrors`, with the programs), then the delve composed whole on eight seeds, on flat ground and among
// hills: every floor by the program of the voice, but for a few the kernel's own rule may lay. Pure: files and seeds in, the reasons out.

import { DELVE_LIMITS, composeDelve, delveModuleErrors, readDelves, type DelveSite, type DelveSpec, type DelveSpotSpec, type DelveUnitSpec, type DelveVoice } from './delve';
import { GROUND_FAMILIES, groundId, wordsFor, type GroundKind } from './groundasks';
import type { StoreyPlanSpec } from './complexplan';

/** The program of a room of a hall or of a corridor (the seed's `plans/sala.xml`): one room, all its bays open into each other. */
export const HALL_PROGRAM = `<sequence values="ZUEOSXNA">
  <all in="U" out="A"/>
  <all in="E" out="A"/>
</sequence>
`;
const HALL_PATH = 'plans/sala.xml';

/** The seeds a delve is composed at in its proof, and the share of its floors its program must lay: the rest the kernel's rule may. */
export const DELVE_PROOF = { seeds: 8, share: 0.75 } as const;
/** The bays of a hall where the answer says none. */
const HALL_BAYS = { min: 1, max: 6 } as const;

/** A delve as the Council answers it (`delveSchema`): flat fields, the kernel assembles the module. */
export interface DelveAnswer {
  key?: unknown;
  name?: unknown;
  place?: unknown;
  concept?: unknown;
  names?: unknown;
  kind?: unknown;
  width?: unknown;
  height?: unknown;
  floors?: unknown;
  mouth?: unknown;
  shafts?: unknown;
  /** What its people call its corridors. */
  way?: unknown;
  halls?: unknown;
  /** What its people call a floor of it, and its program on the sheet of a floor. */
  floor?: unknown;
  program?: unknown;
}

/** What the world offers a delve: the spots its library has something made for, with what they are; the footprints its asker's land holds. */
export interface DelveGrounds {
  spots: ReadonlyMap<string, string>;
  sizes?: ReadonlyArray<readonly [number, number]>;
}

/** A module of a delve as the kernel writes it: its voice, its kinds of unit, the program of its floors. */
export interface WrittenDelve {
  spec: DelveSpec;
  units: DelveUnitSpec[];
  plans: StoreyPlanSpec[];
  /** The program of its floors; none, the kernel's rule lays them. */
  xml?: string;
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const line = (v: unknown, most: number): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, most).trim() : '');
const whole = (v: unknown, or: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : or);

/**
 * The module of an answer (rule 5): its halls are kinds of unit with the room of the kernel, its corridors one common part, its program the plan of
 * its floors with the letters of its halls. Why not, where something it cannot do without is missing.
 */
export function assembleDelve(a: unknown, o: { setting: string; kind?: GroundKind; words?: readonly string[]; taken: ReadonlySet<string> }): WrittenDelve | { error: string } {
  if (!isObj(a)) return { error: 'delve, un oggetto' };
  const id = groundId(a.key, o.taken);
  if (!id) return { error: 'key, un nome semplice in inglese' };
  const units: DelveUnitSpec[] = [];
  // A letter of the program is a hall, or a few that share it: the kernel draws among them by their weights.
  const letters: Record<string, Record<string, number>> = {};
  const weights: Record<string, number> = {};
  const taken = new Set<string>(['way']);
  for (const h of Array.isArray(a.halls) ? a.halls : []) {
    if (!isObj(h)) return { error: 'halls, una lista { key, name, letter, weight, min, max, spots }' };
    const key = groundId(h.key, taken);
    if (!key) return { error: 'halls: ogni sala ha una key, un nome semplice in inglese' };
    taken.add(key);
    if (typeof h.letter !== 'string' || !/^[A-Za-z]$/.test(h.letter)) return { error: `halls.${key}: letter, la lettera sola con cui il programma la scrive` };
    weights[key] = typeof h.weight === 'number' && Number.isFinite(h.weight) ? h.weight : 1;
    (letters[h.letter] ??= {})[key] = weights[key];
    const min = whole(h.min, HALL_BAYS.min), max = whole(h.max, Math.max(min, HALL_BAYS.max));
    const spots = (Array.isArray(h.spots) ? h.spots : []).filter(isObj).map((s) => ({ at: s.at, name: s.name, ...(s.most !== undefined ? { most: s.most } : {}) })) as unknown as DelveSpotSpec[];
    units.push({ id: key, name: line(h.name, DELVE_LIMITS.name), unit: 'hall', program: HALL_PATH, letters: { A: 'hall' }, bays: { min, max }, ...(spots.length ? { spots } : {}) } as DelveUnitSpec);
  }
  if (!units.length) return { error: 'halls, le sale di cui è fatto' };
  units.unshift({ id: 'way', name: line(a.way, DELVE_LIMITS.name), unit: 'common', program: HALL_PATH, letters: { A: 'hall' } } as DelveUnitSpec);
  const xml = typeof a.program === 'string' ? a.program.trim() : '';
  const plan = `floor-${id}`.slice(0, 40).replace(/-+$/, '');
  const names = wordsFor(o.words ?? [], [...(Array.isArray(a.names) ? a.names : []), ...(o.kind?.names ?? [])], DELVE_LIMITS.names, 40);
  return {
    spec: {
      id,
      name: line(a.name, DELVE_LIMITS.name),
      place: line(a.place, DELVE_LIMITS.name),
      concept: line(a.concept, DELVE_LIMITS.concept),
      kind: a.kind as DelveSpec['kind'],
      setting: o.setting,
      ...(names.length ? { names } : {}),
      blocks: [a.width as number, a.height as number],
      floors: a.floors as number,
      ...(xml ? { plans: [plan] } : {}),
      halls: weights,
      way: 'way',
      mouth: a.mouth as DelveSpec['mouth'],
      ...(a.shafts === true ? { shafts: true } : {}),
      least: 2,
      ...(o.kind ? { tags: [o.kind.key] } : {}),
    },
    units,
    plans: xml ? [{ name: plan, concept: line(a.floor, 80) || line(a.name, 80), program: `plans/${plan}.xml`, letters }] : [],
    ...(xml ? { xml } : {}),
  };
}

/** The same delve with its floors left to the kernel's rule (criterion 10 of the chain: barer, never broken): where its program held at no answer. */
export function withoutProgram(d: WrittenDelve): WrittenDelve {
  const { plans: _plans, ...spec } = d.spec;
  return { spec, units: d.units, plans: [] };
}

/** The files of the module of a delve (its manifest, its programs), as the kernel writes them. */
export function delveModuleFiles(d: WrittenDelve, origin: string): Record<string, string> {
  const id = `${GROUND_FAMILIES.delves.prefix}${d.spec.id}`;
  const dir = `modules/${id}/`;
  const man = { id, name: d.spec.name, kind: 'data', version: '0.1.0', origin, description: d.spec.concept.slice(0, 200), delves: [d.spec], units: d.units, ...(d.plans.length ? { plans: d.plans } : {}) };
  return {
    [`${dir}manifest.json`]: JSON.stringify(man, null, 2) + '\n',
    [`${dir}${HALL_PATH}`]: HALL_PROGRAM,
    ...(d.xml && d.plans[0] ? { [`${dir}${d.plans[0].program}`]: `${d.xml}\n` } : {}),
  };
}

/** The voice a module gives the kernel (what `readDelves` gives of its files). */
export const delveVoiceOf = (d: WrittenDelve): DelveVoice | undefined => readDelves(delveModuleFiles(d, 'agente'))[0];

/** The two grounds of the proof: a plain, and hills one digs into. */
const GROUNDS: ReadonlyArray<(seed: number) => Pick<DelveSite, 'level' | 'kind'>> = [
  () => ({ level: () => 30, kind: () => 'land' }),
  (seed) => ({ level: (x, y) => 30 + Math.round(6 * Math.sin((x + seed) / 7) + 4 * Math.cos(y / 5)), kind: () => 'land' }),
];

/**
 * Why a delve the Council wrote does not come in (rule 2), in the words it reads; empty, it holds: the shape of its module, the footprint its
 * asker's land holds, its spots among those something is made for, then the delve composed (the header). `program`, whether what does not hold is
 * the program of its floors alone: without it the delve stands (`withoutProgram`).
 */
export function judgeDelve(d: WrittenDelve, ground: DelveGrounds, S: number): { errors: string[]; program?: true } {
  const files = delveModuleFiles(d, 'agente');
  const dir = `modules/${GROUND_FAMILIES.delves.prefix}${d.spec.id}/`;
  const errors = delveModuleErrors({ delves: [d.spec], units: d.units, ...(d.plans.length ? { plans: d.plans } : {}) });
  for (const u of d.units) for (const s of u.spots ?? []) if (typeof s.name === 'string' && !ground.spots.has(s.name)) errors.push(`halls.${u.id}: niente nella libreria sta sul posto «${s.name}» (${[...ground.spots.keys()].join(', ') || 'nessuno'})`);
  const [w, h] = d.spec.blocks;
  if (!errors.length && ground.sizes && !ground.sizes.some(([a, b]) => a === w && b === h)) errors.push(`width × height: ${w} × ${h} non sta sotto la sua terra, che tiene ${ground.sizes.map(([a, b]) => `${a} × ${b}`).join(', ')}`);
  if (errors.length) return { errors };
  if (d.plans.length) {
    const text = delveModuleErrors({ delves: [d.spec], units: d.units, plans: d.plans }, files, dir);
    if (text.length) return { errors: text, program: true };
  }
  const voice = delveVoiceOf(d);
  if (!voice) return { errors: ['il modulo dell’ipogeo non si legge'] };
  let floors = 0, laid = 0;
  const whys: string[] = [];
  for (let seed = 1; seed <= DELVE_PROOF.seeds; seed++)
    for (const g of GROUNDS) {
      const r = composeDelve(voice, { seed, S, at: [seed, 3], ...g(seed), made: (n) => (ground.spots.has(n) ? [{ id: n, weight: 1 }] : []) });
      if ('why' in r) return { errors: [`al seme ${seed}: ${r.why}`] };
      floors += r.plans.length;
      laid += r.plans.filter((p) => p !== 'rule').length;
      r.whys.forEach((why, k) => r.plans[k] === 'rule' && why[0] && !whys.includes(why[0]) && whys.push(why[0]));
    }
  if (d.plans.length && laid < DELVE_PROOF.share * floors) return { errors: [`il programma regge ${laid} piani su ${floors}: ${whys.slice(0, 3).join('; ') || 'un piano non regge'}`], program: true };
  return { errors: [] };
}

/** A voice of the seed as the Council would answer it (what the local models give, the example in the request), with the spots the world has something for. */
export function delveAnswer(v: DelveVoice, ground: DelveGrounds): DelveAnswer {
  const plan = v.plans?.length ? v.plansOf.get(v.plans[0]) : undefined;
  // The letter of each hall, from the pools of its plan; a hall no letter draws has none in the answer.
  const letters = new Map<string, string>();
  for (const [l, pool] of Object.entries(plan?.pools ?? {})) for (const e of pool) if (!letters.has(e.type.id)) letters.set(e.type.id, l);
  return {
    key: v.id,
    name: v.name,
    place: v.place,
    concept: v.concept,
    names: v.names ?? [],
    kind: v.kind,
    width: v.blocks[0],
    height: v.blocks[1],
    floors: v.floors,
    mouth: v.mouth,
    shafts: v.shafts === true,
    way: v.units.get(v.way)?.name ?? v.way,
    halls: Object.entries(v.halls).filter(([id]) => letters.has(id)).map(([id, weight]) => {
      const u = v.units.get(id)!;
      return { key: id, name: u.name, letter: letters.get(id)!, weight, min: u.bays?.min ?? HALL_BAYS.min, max: u.bays?.max ?? HALL_BAYS.max, spots: (u.spots ?? []).filter((s) => ground.spots.has(s.name)) };
    }),
    floor: plan?.concept ?? v.name,
    program: (plan?.xml ?? '').replace(/<!--[\s\S]*?-->\s*/g, '').trim(),
  };
}
