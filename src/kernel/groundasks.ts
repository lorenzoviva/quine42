// What a world asks for of its large grounds (T795, ADR-0454): the precincts (precinct.ts: a shopping centre, a racecourse) and the delves
// (delve.ts: the crypts, a mine). The kernel laid them and the validator proved them, but a world being born had only the seed's of its
// setting: no task of the Council wrote one. Here is what says which one a world lacks, and never a word of a domain in the kernel:
//
//   - the **author's premises** for a setting (`precinctPremises`, `delvePremises` of the seed's modules `world.precincts`, `world.delves`, as
//     `netPremises` of `world.nets`): the kinds of ground its worlds bear, each with the words a region or a promise says it with, what it is
//     for whoever writes it, the seed's voice it is like (the example, and what stands where the Council's answer does not hold) and, of a
//     precinct, what runs on its ring; and how many of its own a world has. A setting without premises asks for none;
//   - what **asks** for one (`groundAsks`): a land of the atlas or a promise whose name says a kind no voice of the world's setting says (a
//     region called after a racecourse promises a racecourse), then the grounds of its own the world has not yet.
//
// Pure: files and names in, what is lacking out. Who asks the Council is `agents/grounds.ts`; who writes and lays them is the kernel.

import type { PrecinctService } from './precinct';
import { PRECINCT_LIMITS, regionSays } from './precinct';

/** The two families: the field of the premises, the seed's module that has them, the family of the modules a world's own are kept in. */
export const GROUND_FAMILIES = {
  precincts: { field: 'precinctPremises', module: 'world.precincts', prefix: 'precinct.' },
  delves: { field: 'delvePremises', module: 'world.delves', prefix: 'delve.' },
} as const;
export type GroundFamily = keyof typeof GROUND_FAMILIES;

/** The bounds of the premises (rule 7): settings, kinds of a setting, words of a kind, grounds of its own a world has, characters. */
export const GROUND_LIMITS = { settings: 16, kinds: 12, names: 8, own: 3, name: 40, about: 500 } as const;

/** The target of the ground of its own a world has not yet, that no land asks for by its name. */
export const OWN_TARGET = 'own';

/** A kind of ground the worlds of a setting bear. */
export interface GroundKind {
  key: string;
  /** The words a region of the atlas or a promise says it with, in the language of the worlds. */
  names: string[];
  /** What it is, for whoever writes it. */
  about: string;
  /** The voice of the seed it is like, of any setting: the example in the request, and what stands where two answers do not hold. */
  like?: string;
  /** Of a precinct with a ring: what runs on it (a module, or the name of a spot), kept in the voice (`service`) for the seed's module that runs it. */
  service?: PrecinctService;
}

/** The author's premises for a setting: how many grounds of its own a world has, and the kinds it bears. */
export interface GroundPremises {
  own: number;
  kinds: readonly GroundKind[];
}

const NO_PREMISES: GroundPremises = { own: 0, kinds: [] };
const KEY_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;
const MODULE_RE = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const whole = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
const text = (v: unknown, most: number): v is string => typeof v === 'string' && !!v.trim() && v.length <= most;

/** What is wrong with what runs on a ring, as a premise says it. */
function serviceErrors(v: unknown, at: string): string[] {
  if (v === undefined) return [];
  if (!isObj(v) || typeof v.module !== 'string' || !MODULE_RE.test(v.module)) return [`${at}: service.module, il modulo o il posto di ciò che corre`];
  const out: string[] = [];
  if (!whole(v.count, 1, PRECINCT_LIMITS.count)) out.push(`${at}: service.count, da 1 a ${PRECINCT_LIMITS.count}`);
  if (typeof v.speed !== 'number' || !Number.isFinite(v.speed) || v.speed <= 0 || v.speed > PRECINCT_LIMITS.speed) out.push(`${at}: service.speed, caselle al secondo fino a ${PRECINCT_LIMITS.speed}`);
  if (v.laps !== undefined && !whole(v.laps, 1, 9)) out.push(`${at}: service.laps, da 1 a 9`);
  return out;
}

/** Why the premises of one setting are written badly. */
function settingErrors(raw: unknown, at: string, family: GroundFamily): string[] {
  if (!isObj(raw)) return [`${at}: un oggetto { own, kinds }`];
  const out: string[] = [];
  if (!whole(raw.own, 0, GROUND_LIMITS.own)) out.push(`${at}.own: quanti suoi ne ha un mondo, da 0 a ${GROUND_LIMITS.own}`);
  if (!Array.isArray(raw.kinds) || raw.kinds.length > GROUND_LIMITS.kinds) return [...out, `${at}.kinds: una lista di al più ${GROUND_LIMITS.kinds} generi`];
  const keys = new Set<string>();
  raw.kinds.forEach((k, i) => {
    const w = `${at}.kinds[${i}]`;
    if (!isObj(k) || typeof k.key !== 'string' || !KEY_RE.test(k.key) || k.key === OWN_TARGET) return void out.push(`${w}: key, un nome semplice`);
    if (keys.has(k.key)) out.push(`${w}: ${k.key} due volte`);
    keys.add(k.key);
    if (!Array.isArray(k.names) || !k.names.length || k.names.length > GROUND_LIMITS.names || !k.names.every((n) => text(n, GROUND_LIMITS.name))) out.push(`${w}: names, da 1 a ${GROUND_LIMITS.names} parole con cui una regione lo dice`);
    if (!text(k.about, GROUND_LIMITS.about)) out.push(`${w}: about, che cos'è, al più ${GROUND_LIMITS.about} caratteri`);
    if (k.like !== undefined && (typeof k.like !== 'string' || !KEY_RE.test(k.like))) out.push(`${w}: like, l'id di una voce del seme`);
    if (family === 'delves' && k.service !== undefined) out.push(`${w}: service vale per un impianto`);
    else out.push(...serviceErrors(k.service, w));
  });
  return out;
}

/** Why the premises of a family (`precinctPremises`, `delvePremises`: setting → premises) are written badly (the validator's, rule 2). */
export function groundPremisesErrors(raw: unknown, family: GroundFamily): string[] {
  const field = GROUND_FAMILIES[family].field;
  if (!isObj(raw) || !Object.keys(raw).length || Object.keys(raw).length > GROUND_LIMITS.settings) return [`${field}: un oggetto ambientazione → premesse, al più ${GROUND_LIMITS.settings}`];
  return Object.entries(raw).flatMap(([k, v]) => (KEY_RE.test(k) ? settingErrors(v, `${field}.${k}`, family) : [`${field}.${k}: il nome di un'ambientazione`]));
}
export function precinctPremisesErrors(raw: unknown): string[] {
  return groundPremisesErrors(raw, 'precincts');
}
export function delvePremisesErrors(raw: unknown): string[] {
  return groundPremisesErrors(raw, 'delves');
}

/** The premises of a family for a setting, read without trusting the files; a setting that says none bears none. */
export function groundPremisesOf(files: Readonly<Record<string, string>>, family: GroundFamily, setting: string | undefined): GroundPremises {
  const { field, module } = GROUND_FAMILIES[family];
  const t = files[`modules/${module}/manifest.json`];
  if (!setting || !t) return NO_PREMISES;
  try {
    const raw = (JSON.parse(t) as Record<string, unknown>)[field];
    const mine = isObj(raw) && Object.hasOwn(raw, setting) ? raw[setting] : undefined;
    return mine !== undefined && !settingErrors(mine, setting, family).length ? (mine as unknown as GroundPremises) : NO_PREMISES;
  } catch {
    return NO_PREMISES;
  }
}

/** Who says a kind by its name: a region of the atlas, or a promise; where it is, and how large a land it has. */
export interface GroundSayer {
  name: string;
  at: [number, number];
  /** The places a side of its land: a region's, `2 × radius + 1`. */
  side: number;
  region?: string;
  promise?: string;
}

/** A ground a world lacks. */
export interface GroundAsk {
  /** The key of its kind, or `own`: one more of the world's own, of whatever kind of its setting. */
  target: string;
  kind?: GroundKind;
  by?: GroundSayer;
  /** The words of the kind its asker's name holds: the voice must say them, or it would not stand there. */
  words?: string[];
}

/** The kind a name says, the first in the order of the premises. */
export const kindSaid = (p: GroundPremises, name: string): GroundKind | undefined => p.kinds.find((k) => regionSays({ name }, k));

/**
 * What a world lacks of a family, in the order it is asked (the header): of every asker, the kind its name says, where no voice of the world
 * says that name already (a kind once: a world has one racecourse, not one a region); then its own, up to `own`, counting those just asked.
 * `voices` are those of the world's setting, `mine` how many of them are its own. Nothing asks for itself twice: a voice written answers it.
 */
export function groundAsks(p: GroundPremises, askers: readonly GroundSayer[], voices: ReadonlyArray<{ names?: string[] }>, mine: number): GroundAsk[] {
  const out: GroundAsk[] = [];
  for (const by of askers) {
    const kind = kindSaid(p, by.name);
    if (!kind || out.some((a) => a.target === kind.key) || voices.some((v) => regionSays(by, v))) continue;
    out.push({ target: kind.key, kind, by, words: kind.names.filter((n) => regionSays(by, { names: [n] })) });
  }
  if (mine + out.length < p.own) out.push({ target: OWN_TARGET });
  return out;
}

/** The kinds a world may still have of its own: those no voice of its setting says by any of their words. */
export const freeKinds = (p: GroundPremises, voices: ReadonlyArray<{ names?: string[] }>): GroundKind[] => p.kinds.filter((k) => !voices.some((v) => k.names.some((n) => regionSays({ name: n }, v))));

/** A simple name from a key the Council gave (English, lower case), never one taken; undefined where none is left. */
export function groundId(raw: unknown, taken: ReadonlySet<string>): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const base = raw.normalize('NFD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 34).replace(/-+$/g, '');
  if (!base) return undefined;
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  return id;
}

/** The words a voice is said with: those its asker needs, then those the answer gives; each once, within the bounds of a voice. */
export function wordsFor(needed: readonly string[], given: unknown, most: number, long: number): string[] {
  const out: string[] = [];
  for (const w of [...needed, ...(Array.isArray(given) ? given : [])]) {
    const t = typeof w === 'string' ? w.trim().toLowerCase().slice(0, long).trim() : '';
    if (t && !out.includes(t) && out.length < most) out.push(t);
  }
  return out;
}
