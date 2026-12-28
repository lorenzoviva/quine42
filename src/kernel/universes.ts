// Two repositories (ADR-0021):
// 1. the KERNEL repository — this project; its `universe/` folder is the seed every universe starts
//    from. It never changes while playing.
// 2. the UNIVERSE repository — a real git repository on disk (`universes/<name>/`, served by
//    server/universeStore.ts): modules, rules, people, models, maps. It grows session after session.
// Here: the browser client of the universe repository, and the merge of kernel updates into it.

import type { FileMap } from './types';
import { allowedPath } from './paths';
import type { Author } from './repo';
import { hashStr, hex } from './rng';
import { runsOnThisKernel } from './version';
import { lackingExamples } from './seedthings';
import { migrateUniverse, MIGRATIONS } from './migrations';
import { internalPath } from './internalNames';
import { SEED_SETTING, seedAged, settingsOf, themeOfText } from './themes';
import { wholeOf } from './settingsdata';
import { ASKED_TAGS, BRICK_LIMITS } from './bricks';
import { COMPLEX_LIMITS, complexModuleOf } from './complex';
import { NET_PREMISES_PATH, newServices } from './netgenesis';
import type { ChunkRecord, ChunkStore } from './chunks';
import type { BringAnswer, BringRef, KinView } from './bring';

export interface PastCommit {
  id: string;
  author: string;
  time: number;
  message: string;
}

export interface UniverseSnapshot {
  exists: boolean;
  head?: string;
  log?: PastCommit[];
  files?: FileMap;
}

/** Where commits go: the universe repository on disk. Tests and static hosting have none. */
export interface UniverseBackend {
  readonly name: string;
  listMaps?(): Promise<Array<{ file: string; name: string; layout: string; placed?: number }>>;
  commit(changes: Record<string, string | null>, message: string, author: Author): Promise<string | null>;
  checkout(id: string): Promise<FileMap | null>;
  reset(): Promise<void>;
  /** A branch (T42b: the master's), whole: the main line as it is now with these files changed; none deletes it. */
  branch?(name: string, files: Record<string, string | null>, message: string, author: Author): Promise<string | null>;
  /** What a branch changes against the main line it was last written on, or null if there is none. */
  readBranch?(name: string): Promise<Record<string, string | null> | null>;
  /** A branch published: merged into the main line (whose files already are the branch's), then gone. */
  merge?(name: string, message: string): Promise<void>;
  /** A copy of this universe with another master (T42d), under a new name; returns the clone's head. */
  clone?(nome: string, master: string, titolari: 'restano' | 'master'): Promise<string | null>;
  /** What the master may bring before the start (T295, ADR-0170): the kin universes and their cards, the handmade cards, whether the choice is open. */
  kin?(): Promise<KinView>;
  /** The cards chosen, brought: the store reads them from the disk, checks and commits them; the answer has the files it wrote. */
  bring?(cards: BringRef[]): Promise<BringAnswer>;
}

/** Hash of every seed file a universe was made from (or last updated from): `seed.json`. Of a file it rewrote, the seed's it had rewritten (T772). */
export const SEED_FILE = 'seed.json';
const h = (s: string) => hex(hashStr(s));

export function seedHashes(seed: FileMap): Record<string, string> {
  return Object.fromEntries(Object.entries(seed).map(([p, c]) => [p, h(c)]));
}

/**
 * The kernel improves its seed (a new system, a fixed module); universes made from an older seed get
 * the improvement only where they never changed that file themselves — a three-way merge where the
 * universe always wins. New seed files arrive; files the universe deleted or rewrote stay as they are.
 * The models in universe.json always follow the kernel (they are infrastructure, not content).
 * A universe out of the range of the kernels it runs on (T302, ADR-0152) takes nothing: the seed is of another contract.
 * The environments a universe has keep their programs (T407, ADR-0211): its places were laid out with them and its plans keep their edits per
 * tile; it takes only the seed's new environments, as from a manifest it rewrote (`keepEnvironments`).
 * A universe of another age (T433, `seedAged`) takes no environment from the seed (T674, ADR-0355): its Genesis chose its own (and the seed's
 * of no age only when it wrote too few, `TIMELESS_LAYOUTS`), and no load brings back what it left out, neither Valmora's castles nor the
 * woods and the deserts of no age. Nor does one of the seed's own age whose Genesis left none of the seed's (T743).
 * The one thing deleted that comes back (T831): a thing of the example world the base modules count on (`lackingExamples`).
 */
export function upgradeFromSeed(files: FileMap, seed: FileMap): { files: FileMap; changes: Record<string, string | null>; updated: string[] } {
  if (!runsOnThisKernel(files['universe.json'])) return { files, changes: {}, updated: [] };
  let base: Record<string, string> = {};
  try {
    base = JSON.parse(files[SEED_FILE] ?? '{}');
  } catch {
    base = {};
  }
  const out: FileMap = { ...files };
  const changes: Record<string, string | null> = {};
  const updated: string[] = [];
  for (const [p, content] of Object.entries(seed)) {
    const mine = files[p];
    const was = base[p];
    if (mine === undefined) {
      // Never had it (a new kernel module), or deleted it on purpose (it was in the old seed).
      if (was !== undefined) continue;
      out[p] = changes[p] = content;
      updated.push(p);
    } else if (was !== undefined && h(mine) === was && mine !== content) {
      const next = keepEnvironments(mine, content);
      if (next === mine) continue;
      out[p] = changes[p] = next;
      updated.push(p);
    }
  }
  // Manifests the universe rewrote still receive what the kernel added to them: new terrains, new
  // environments, new runes and incantations — never replacing what the universe has; of the environments, in a world of another age,
  // none (T674: its Genesis chose them).
  // The seed's theme as the universe was made from it is the seed's age too (a universe of before T310, whose theme was Italian).
  const theme = out['prompts/theme.md'];
  const aged = seedAged(theme) || (theme !== undefined && base['prompts/theme.md'] === h(theme));
  for (const [p, content] of Object.entries(seed)) {
    const mine = out[p];
    if (!mine || mine === content || !p.endsWith('manifest.json')) continue;
    const merged = mergeKeyed(mine, content, aged);
    if (merged && merged !== mine) {
      out[p] = changes[p] = merged;
      if (!updated.includes(p)) updated.push(p);
    }
  }
  // The things of the example world its Genesis took away and its base modules count on (T831, ADR-0448): they come back, unless the world
  // has its own in their place.
  for (const [p, content] of Object.entries(lackingExamples(out, seed))) {
    out[p] = changes[p] = content;
    if (!updated.includes(p)) updated.push(p);
  }
  // The lines under the ground of a world born before they had trains (T851, ADR-0464): the service its premises bring.
  for (const [p, content] of Object.entries(newServices(out, files[NET_PREMISES_PATH], out[NET_PREMISES_PATH], settingOf(out)))) {
    out[p] = changes[p] = content;
    updated.push(p);
  }
  // The library's index the Sculptor rewrote still receives the kernel's new models (the corona's buildings), and the entry of a program
  // just taken from the seed follows the seed's (T430: the generic thing's density came with its new program).
  const index = 'models/index.json';
  if (out[index] && seed[index] && out[index] !== seed[index]) {
    const taken = updated.map((p) => /^models\/([^/]+)\.xml$/.exec(p)?.[1]).filter((id): id is string => !!id);
    const merged = mergeEntries(out[index], seed[index], taken);
    if (merged && merged !== out[index]) {
      out[index] = changes[index] = merged;
      if (!updated.includes(index)) updated.push(index);
    }
  }
  const cfg = upgradeModels(out['universe.json'], seed['universe.json']);
  if (cfg && cfg !== out['universe.json']) {
    out['universe.json'] = changes['universe.json'] = cfg;
    if (!updated.includes('universe.json')) updated.push('universe.json');
  }
  // Of a file the universe rewrote the hash stays the one of the seed it was rewritten from (T772, ADR-0423): so what the seed changed since
  // is known at every load (`seedDrift`), not only at the one that brought it. Nothing else reads the difference: the file is not that one either.
  const prints = seedHashes(seed);
  for (const [p, content] of Object.entries(seed)) {
    const mine = files[p];
    const was = base[p];
    if (mine !== undefined && was !== undefined && h(mine) !== was && out[p] !== content) prints[p] = was;
  }
  const hashes = JSON.stringify(prints, null, 1) + '\n';
  if (out[SEED_FILE] !== hashes) out[SEED_FILE] = changes[SEED_FILE] = hashes;
  return { files: out, changes, updated };
}

/**
 * A universe as it is loaded (T307a, ADR-0155): ported to this kernel's contract (migrations.ts), then given the seed's new files
 * (`upgradeFromSeed`), in this order, so that a universe of an older contract takes in the same load the seed of the new one.
 * `changes` are what differs from the files given (a file gone is null): what the caller commits.
 */
export function prepareUniverse(files: FileMap, seed: FileMap): { files: FileMap; changes: Record<string, string | null>; updated: string[]; applied: string[] } {
  const ported = migrateUniverse(files);
  const up = upgradeFromSeed(ported.files, seed);
  const changes: Record<string, string | null> = {};
  for (const p of new Set([...Object.keys(files), ...Object.keys(up.files)])) if (files[p] !== up.files[p]) changes[p] = up.files[p] ?? null;
  return { files: up.files, changes, updated: up.updated, applied: ported.applied };
}

/** The setting of a universe, as its kernel reads it (`Kernel.netsSetting`): the one it says, else its module of complexes'. */
function settingOf(files: FileMap): string | undefined {
  try {
    const { setting, theme } = JSON.parse(files['universe.json'] ?? '{}') as { setting?: unknown; theme?: unknown };
    return typeof setting === 'string' ? setting : complexModuleOf(files, themeOfText(files[typeof theme === 'string' ? theme : 'prompts/theme.md'] ?? '')?.id)?.setting;
  } catch {
    return undefined;
  }
}

const KEYED = ['tiles', 'layouts', 'runes', 'spells', 'stamps', 'themes', 'rides', 'props', 'ornaments', 'furniture', 'rooms'] as const;
const KEPT_PLACE_MAPS = ['layouts', 'stamps'] as const;

/**
 * The seed's manifest as a universe takes it (T407, ADR-0211; T779 for `stamps`): an environment or a stamp shape it already has stays
 * as it is (its places were laid out with it, their plans keep their edits per tile), only the new entries arrive from the seed.
 * What is not JSON, or has neither environments nor stamps, is the seed's.
 */
export function keepEnvironments(mine: string, seed: string): string {
  try {
    const m = JSON.parse(mine);
    const s = JSON.parse(seed);
    let kept = false;
    for (const field of KEPT_PLACE_MAPS) {
      const own = m?.[field], next = s?.[field];
      if (!own || typeof own !== 'object' || Array.isArray(own) || !next || typeof next !== 'object' || Array.isArray(next)) continue;
      for (const [id, v] of Object.entries(own)) {
        if (!(id in next) || JSON.stringify(next[id]) === JSON.stringify(v)) continue;
        next[id] = v;
        kept = true;
      }
    }
    if (!kept) return seed;
    const out = JSON.stringify(s, null, 2) + '\n';
    return out === mine ? mine : out;
  } catch {
    return seed;
  }
}

/**
 * The seed's top-level entries the universe lacks, added; the universe's own never replaced, but for the programs it just took from the seed
 * (`taken`, T430): their entry says what the seed's says (density, tint), and keeps the fields only the universe's has. With `only` (T772) no
 * other entry is looked at.
 */
export function mergeEntries(mine: string, seed: string, taken: readonly string[] = [], only?: readonly string[]): string | undefined {
  const isEntry = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
  try {
    const m = JSON.parse(mine);
    const s = JSON.parse(seed);
    if (!isEntry(m) || !isEntry(s)) return undefined;
    let changed = false;
    for (const [id, entry] of Object.entries(s)) {
      if (only && !only.includes(id)) continue;
      if (!(id in m)) {
        m[id] = entry;
        changed = true;
      } else if (taken.includes(id) && isEntry(m[id]) && isEntry(entry)) {
        const next = { ...m[id], ...entry };
        if (JSON.stringify(next) === JSON.stringify(m[id])) continue;
        m[id] = next;
        changed = true;
      }
    }
    if (!changed) return mine;
    return JSON.stringify(m, null, 1) + '\n';
  } catch {
    return undefined;
  }
}

/**
 * A manifest with the entries (`KEYED`, the plans of its storeys) the other has and it lacks, never replacing one it has. An environment of the seed
 * that says its settings (T780) never comes into a world of the seed's age that is of none of them.
 */
export function mergeKeyed(mine: string, seed: string, aged = true): string | undefined {
  const elsewhere = (def: unknown): boolean => {
    const said = settingsOf(def as { setting?: unknown } | undefined);
    return said.length > 0 && !said.includes(SEED_SETTING ?? '');
  };
  try {
    const m = JSON.parse(mine);
    const s = JSON.parse(seed);
    let changed = false;
    // A list the universe has whole (T823, `Manifest.whole`) is all it has: an entry of the seed's it lacks is one its world does not have.
    const whole: ReadonlySet<string> = wholeOf(m);
    for (const k of KEYED) {
      if (whole.has(k)) continue;
      if (!s[k] || typeof s[k] !== 'object') continue;
      m[k] ??= {};
      // A Genesis chose its environments whatever its age (T743): where it left none of the seed's, no load brings them back. In a medieval world, the
      // seed's own age, the first load after the Genesis put Valmora's castles, its lair and its desert on all the land outside the regions.
      const chosen = k === 'layouts' && Object.keys(m[k]).length > 0 && !Object.keys(m[k]).some((id) => id in s[k]);
      for (const [id, v] of Object.entries(s[k])) {
        if (id in m[k] || (k === 'layouts' && (!aged || chosen || elsewhere(v)))) continue;
        m[k][id] = v;
        changed = true;
      }
    }
    if (mergePlans(m, s)) changed = true;
    return changed ? JSON.stringify(m, null, 2) + '\n' : mine;
  } catch {
    return undefined;
  }
}

/**
 * The plans of the storeys of a module of complexes the universe rewrote (T724, ADR-0386: a massing of its Architect, a quarter of its
 * Cartographer are in its manifest): the seed's kinds of unit (`units`, by id) and programs of the storeys (`plans`, by name) it lacks,
 * and for every typology it has of the seed's ids that says no programs of its storeys (`plan`) the seed's. Never replacing what it has: a
 * kind of unit, a program, a typology's choice of its own stay. Their files (`plans/`) come as every new file of the seed. A program of the
 * seed it has by name, with the seed's file, takes the letters the seed's entry has and its own lacks (the program of a ground storey learnt
 * the homes on the street: its file is the seed's new one, and a bay left with a letter the entry does not say would send the storey to
 * the kernel's rule); never a letter it says. Whether it changed.
 */
function mergePlans(m: Record<string, unknown>, s: Record<string, unknown>): boolean {
  const isList = (v: unknown): v is Array<Record<string, unknown>> => Array.isArray(v) && v.every((e) => !!e && typeof e === 'object' && !Array.isArray(e));
  if (!m.bricks || !s.bricks || !isList(m.typologies) || !isList(s.typologies) || !isList(s.units)) return false;
  let changed = false;
  for (const [field, key] of [['units', 'id'], ['plans', 'name']] as const) {
    const from = s[field];
    if (!isList(from)) continue;
    if (m[field] !== undefined && !isList(m[field])) continue;
    const own = (m[field] ?? []) as Array<Record<string, unknown>>;
    const have = new Set(own.map((e) => e[key]));
    const more = from.filter((e) => !have.has(e[key]));
    if (!more.length) continue;
    m[field] = [...own, ...more];
    changed = true;
  }
  const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
  if (isList(m.plans) && isList(s.plans)) {
    const seeds = new Map(s.plans.map((p) => [p.name, p]));
    for (const p of m.plans) {
      const q = seeds.get(p.name);
      if (!q || q.program !== p.program || !isRecord(p.letters) || !isRecord(q.letters)) continue;
      for (const [letter, kind] of Object.entries(q.letters)) {
        if (letter in p.letters) continue;
        p.letters[letter] = kind;
        changed = true;
      }
    }
  }
  const said = new Map(s.typologies.filter((t) => t.plan !== undefined).map((t) => [t.id, t.plan]));
  for (const t of m.typologies) {
    if (t.plan !== undefined || !said.has(t.id)) continue;
    t.plan = said.get(t.id);
    changed = true;
  }
  // The massings of the precincts (T742, ADR-0402) and of the great works (T837): a massing of the seed the universe lacks that no ordinary draw
  // takes (its weight 0: a precinct names it, or the quarter of a great work; `massingFor` never draws it for a place of houses), with the typologies
  // of the seed that dress it alone (`typology`, `typologies`, or `massings` naming only such massings): so a universe of before weaves the shopping
  // centre of its region, the castle of its realm, and no place it composes draws otherwise. Never replacing what it has; a massing of weight above
  // 0 never comes this way (the universe's draws stay its own). Never past the bounds of a module: one that would not hold is left out.
  if (isList(m.massings) && isList(s.massings)) {
    const names = new Set(m.massings.map((x) => x.name));
    const more = s.massings.filter((x) => !names.has(x.name) && x.weight === 0);
    if (more.length) {
      const ids = new Set(m.typologies.map((t) => t.id));
      const fresh = new Set(more.map((x) => x.name));
      const named = (x: Record<string, unknown>): string[] => [x.typology, ...(Array.isArray(x.typologies) ? x.typologies : [])].filter((t): t is string => typeof t === 'string');
      const own = new Set(more.flatMap(named));
      const dresses = (t: Record<string, unknown>) => own.has(t.id as string) || (Array.isArray(t.massings) && t.massings.length > 0 && t.massings.every((n) => fresh.has(n as string)));
      const typologies = s.typologies.filter((t) => !ids.has(t.id) && dresses(t));
      // A massing whose typology the universe has not and the seed brings not stays out: it would weave nothing it names.
      const held = more.filter((x) => named(x).every((id) => ids.has(id) || typologies.some((t) => t.id === id)));
      if (held.length && m.massings.length + held.length <= COMPLEX_LIMITS.massings && m.typologies.length + typologies.length <= COMPLEX_LIMITS.typologies) {
        m.massings = [...m.massings, ...held];
        m.typologies = [...m.typologies, ...typologies];
        changed = true;
      }
    }
  }
  if (mergeWorks(m, s)) changed = true;
  return changed;
}

/**
 * What the great works of the seed's complexes need in a module the universe rewrote (T837): the bricks of the set it lacks that stand only on letters
 * no brick of its own stands on, so nothing it already weaves could have taken them; the bricks of its underground only who asks for has
 * (`ASKED_TAGS`), with the letters they are written in; and the quarters of a role it has none of, whose massings it has. Last in their lists,
 * within the bounds of a module, never replacing what it has. Whether it changed.
 */
function mergeWorks(m: Record<string, unknown>, s: Record<string, unknown>): boolean {
  const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
  const listOf = (v: unknown): Array<Record<string, unknown>> => (Array.isArray(v) ? v.filter(isObj) : []);
  const rolesOf = (b: Record<string, unknown>): string[] => (isObj(b.roles) ? [...new Set(Object.values(b.roles).filter((r): r is string => typeof r === 'string').join(''))] : []);
  let changed = false;
  // The author's premises for the great works the Council writes (T846), where the module has none.
  if (m.workPremises === undefined && s.workPremises !== undefined && Array.isArray(m.massings)) {
    m.workPremises = s.workPremises;
    changed = true;
  }
  for (const field of ['bricks', 'under'] as const) {
    const mine = m[field], theirs = s[field];
    if (!isObj(mine) || !isObj(theirs) || mine.setting !== theirs.setting || !isObj(mine.letters) || !isObj(theirs.letters)) continue;
    const own = listOf(mine.bricks);
    const names = new Set(own.map((b) => b.name)), stood = new Set(own.flatMap(rolesOf));
    const asked = (b: Record<string, unknown>) => Array.isArray(b.tags) && b.tags.some((t) => ASKED_TAGS.includes(String(t)));
    const more = listOf(theirs.bricks).filter((b) => !names.has(b.name) && (field === 'under' ? asked(b) : rolesOf(b).length > 0 && rolesOf(b).every((r) => !stood.has(r))));
    if (!more.length || own.length + more.length > BRICK_LIMITS.bricks) continue;
    mine.bricks = [...own, ...more];
    for (const [l, def] of Object.entries(theirs.letters)) if (!(l in mine.letters) && Object.keys(mine.letters).length < BRICK_LIMITS.letters) mine.letters[l] = def;
    changed = true;
  }
  const quarters = listOf(m.quarters);
  const taken = new Set(quarters.map((q) => q.name)), have = new Set(quarters.map((q) => q.role).filter(Boolean));
  const massings = new Set(listOf(m.massings).map((x) => x.name)), typologies = new Set(listOf(m.typologies).map((t) => t.id));
  for (const q of listOf(s.quarters)) {
    if (!q.role || have.has(q.role) || quarters.length >= COMPLEX_LIMITS.quarters || !isObj(q.massings) || !isObj(q.typologies)) continue;
    if (!Object.keys(q.massings).every((n) => massings.has(n)) || !Object.keys(q.typologies).every((n) => typologies.has(n))) continue;
    // A quarter of its own has the name: the seed's takes another.
    quarters.push(taken.has(q.name) ? { ...q, name: `${String(q.name)}-${String(q.role)}`.slice(0, 40) } : q);
    m.quarters = quarters;
    changed = true;
  }
  return changed;
}

function upgradeModels(mine: string | undefined, seed: string | undefined): string | undefined {
  if (!mine || !seed) return mine;
  try {
    const m = JSON.parse(mine);
    const s = JSON.parse(seed);
    if (!s.ai || !m.ai || (m.ai.textModel === s.ai.textModel && m.ai.imageModel === s.ai.imageModel)) return mine;
    m.ai.textModel = s.ai.textModel;
    m.ai.imageModel = s.ai.imageModel;
    return JSON.stringify(m, null, 2) + '\n';
  } catch {
    return mine;
  }
}

/** How the world of this server's own process proves itself to the store (T120, ADR-0102); the secret never leaves the process. */
export const INTERNAL_HEADER = 'x-quine-interno';
/** On a server without accounts, the wanderer a page on this machine says it is. */
export const WANDERER_HEADER = 'x-quine-viandante';

/** The waits between the tries of a write that failed (ms), one after the other: a socket that dropped comes back at once, a lock in a moment. */
const COMMIT_TRIES_MS = [200, 1000, 4000];
/** How often a write in waiting tries again by itself, when no new write comes to carry it (ms). */
const COMMIT_WAITING_MS = 30_000;
/**
 * The ceiling of the line (T265): past either, a new commit folds into the last commit in line, a place's plan replaces the one with
 * its key, a branch the last of its name (when no merge of it comes after). History loses detail; the disk does not lose a file.
 */
export const OWED_MAX = 256;
/** Characters of the saved line: localStorage holds about 5 million per site, shared with the rest of the game. */
export const OWED_MAX_BYTES = 2 * 1024 * 1024;

/**
 * A write the store has not taken yet: commits, places' plans, branches and merges, in one line (T265). Saved as it is, never a token.
 * `base` is the head of the universe the write was made on (T421): the store takes it only into the repository that has that commit, so a
 * line left for a universe that was replaced under the same name (gone to the bin, installed again) never lands in the new one.
 */
export type OwedWrite = (
  | { kind: 'commit'; changes: Record<string, string | null>; message: string; author: Author; folded?: number }
  | { kind: 'map'; key: string; data: unknown }
  | { kind: 'branch'; branch: string; files: Record<string, string | null>; message: string; author: Author }
  | { kind: 'merge'; branch: string; message: string }
) & { base?: string };

/** A commit of the universe as the store names it (`head`, short or whole): what a write's `base` may be. */
export const COMMIT_ID_RE = /^[0-9a-f]{4,40}$/;

/** One in line: what to write, what the store answered, its size when saved. */
interface Owed {
  write: OwedWrite;
  head?: string | null;
  bytes: number;
}

/** Where the line lives across a reload (T265): the browser's storage, or nothing (a world's process, tests that do not ask). */
export interface OwedStorage {
  /** What the last page left in line, oldest first. */
  load(): OwedWrite[];
  /** The line as it is now (empty: nothing left); false if it could not be kept. */
  save(line: OwedWrite[]): boolean;
}

const AUTHORS = new Set(['player', 'agent', 'kernel']);
const isChanges = (v: unknown): v is Record<string, string | null> =>
  !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every((x) => x === null || typeof x === 'string');

/** What a storage gave back, only if it is a write of the line: anything else is dropped. */
export function owedWrite(v: unknown): OwedWrite | undefined {
  const w = v as Partial<Record<string, unknown>> | undefined;
  if (!w || typeof w !== 'object') return undefined;
  const text = (k: string) => typeof w[k] === 'string';
  const write = owedKind(w, text);
  // A line saved before T421 has no base: it goes as it always went.
  return write && typeof w.base === 'string' && COMMIT_ID_RE.test(w.base) ? { ...write, base: w.base } : write;
}

function owedKind(w: Partial<Record<string, unknown>>, text: (k: string) => boolean): OwedWrite | undefined {
  if (w.kind === 'commit' && isChanges(w.changes) && text('message') && AUTHORS.has(String(w.author)))
    return { kind: 'commit', changes: w.changes, message: w.message as string, author: w.author as Author };
  if (w.kind === 'map' && text('key') && w.data !== undefined) return { kind: 'map', key: w.key as string, data: w.data };
  if (w.kind === 'branch' && text('branch') && isChanges(w.files) && text('message') && AUTHORS.has(String(w.author)))
    return { kind: 'branch', branch: w.branch as string, files: w.files, message: w.message as string, author: w.author as Author };
  if (w.kind === 'merge' && text('branch') && text('message')) return { kind: 'merge', branch: w.branch as string, message: w.message as string };
  return undefined;
}

/** A line left by a tab that closed is taken by the next page after this long without news of it (ms). */
export const ORPHAN_LINE_MS = 2 * 60_000;

/** The keys of the browser's line: `quine:owed:` since the contract 0.4 (T308a), `quine:fila:` before. */
export const OWED_PREFIX = 'quine:owed:';
export const OWED_PREFIX_BEFORE_0_4 = 'quine:fila:';

const PORT_0_4 = MIGRATIONS.find((m) => m.from === '0.3' && m.to === '0.4');

/** The files of a write left in line by a page of the contract 0.3: with the paths and the fields of 0.4 (a file gone keeps going). */
function changesTo0_4(changes: Record<string, string | null>): Record<string, string | null> {
  const texts: FileMap = Object.fromEntries(Object.entries(changes).filter((e): e is [string, string] => e[1] !== null));
  const out: Record<string, string | null> = PORT_0_4 ? { ...PORT_0_4.migrate(texts) } : { ...texts };
  for (const [p, v] of Object.entries(changes)) if (v === null) out[internalPath(p)] = null;
  return out;
}

/** A write a page of before the contract 0.4 left in line, as this kernel writes it; a place's plan is ported when it is read. */
export function owedTo0_4(w: OwedWrite): OwedWrite {
  if (w.kind === 'commit') return { ...w, changes: changesTo0_4(w.changes) };
  if (w.kind === 'branch') return { ...w, files: changesTo0_4(w.files) };
  return w;
}

/**
 * The browser's line (T265): one key per tab and universe in localStorage, `quine:owed:<universo>:<scheda>`, the tab's id in its
 * sessionStorage, so a reload finds its own line and two tabs never write each other's. A line whose tab gave no news for
 * `ORPHAN_LINE_MS` (closed, crashed) is taken by the next page of that universe. A line under the key of before the contract 0.4
 * (`quine:fila:`, T308a) is taken whatever its age, ported to 0.4, and its key goes. Undefined without storage.
 */
export function browserOwedStorage(name: string, now: () => number = () => Date.now()): OwedStorage | undefined {
  const g = globalThis as { localStorage?: Storage; sessionStorage?: Storage; document?: unknown };
  let local: Storage;
  let tab: string;
  try {
    // A page only: a Node with web storage (a world's process) keeps its line in memory, as before.
    if (!g.document || !g.localStorage || !g.sessionStorage) return undefined;
    local = g.localStorage;
    tab = g.sessionStorage.getItem('quine:scheda') ?? '';
    if (!/^[a-z0-9]{6,20}$/.test(tab)) {
      tab = Math.random().toString(36).slice(2, 12).padEnd(6, '0');
      g.sessionStorage.setItem('quine:scheda', tab);
    }
  } catch {
    return undefined;
  }
  const prefix = `${OWED_PREFIX}${name}:`;
  const before = `${OWED_PREFIX_BEFORE_0_4}${name}:`;
  const own = prefix + tab;
  const read = (key: string): { at: number; line: OwedWrite[] } | undefined => {
    try {
      const j = JSON.parse(local.getItem(key) ?? 'null');
      if (!j || !Array.isArray(j.line)) return undefined;
      return { at: Number(j.at) || 0, line: j.line.map(owedWrite).filter((w: OwedWrite | undefined): w is OwedWrite => !!w) };
    } catch {
      return undefined;
    }
  };
  return {
    load() {
      const lines: Array<{ at: number; line: OwedWrite[] }> = [];
      try {
        for (let i = 0; i < local.length; i++) {
          const key = local.key(i);
          if (key?.startsWith(before)) {
            const l = read(key);
            if (l) lines.push({ at: l.at, line: l.line.map(owedTo0_4) });
            local.removeItem(key);
            i--;
            continue;
          }
          if (!key?.startsWith(prefix)) continue;
          const l = read(key);
          if (key === own) {
            if (l) lines.push(l);
          } else if (!l || now() - l.at > ORPHAN_LINE_MS) {
            if (l) lines.push(l);
            local.removeItem(key);
            i--;
          }
        }
      } catch {
        /* a storage that does not answer: nothing to take */
      }
      return lines.sort((a, b) => a.at - b.at).flatMap((l) => l.line);
    },
    save(line) {
      try {
        if (line.length) local.setItem(own, JSON.stringify({ at: now(), line }));
        else local.removeItem(own);
        return true;
      } catch {
        return false;
      }
    },
  };
}

/** The store answered, and not with what was asked. */
class StoreAnswer extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/**
 * What a failure means for a write. `waits`: nobody took it and it stays in line (no answer at all, a gateway with no store behind it, a "later").
 * `tries`: the store failed on it, maybe not by its fault: a few tries, then it gives way, since a write that always fails must not stop those after it.
 * `refused`: the store said no (a path, a permission) and would say no again. A 401 the client could renew is not here (`written`).
 */
function failureKind(e: unknown): 'waits' | 'tries' | 'refused' {
  if (!(e instanceof StoreAnswer)) return 'waits';
  if ([408, 429, 502, 503, 504].includes(e.status)) return 'waits';
  return e.status >= 500 ? 'tries' : 'refused';
}

/** A failure in words, with what Node keeps under its bare «fetch failed». */
function failureWords(e: unknown): string {
  const cause = (e as { cause?: { code?: string; message?: string } }).cause;
  const under = cause?.code ?? cause?.message;
  return under ? `${(e as Error).message} (${under})` : (e as Error).message;
}

const WORDS: Record<OwedWrite['kind'], string> = { commit: 'commit', map: 'piano', branch: 'ramo', merge: 'pubblicazione del ramo' };

export interface UniverseClientOptions {
  /** Where the line lives across a reload; by default the browser's (`browserOwedStorage`), none in Node. */
  storage?: OwedStorage | null;
}

/** Client of the universe store (server/universeStore.ts): the browser's, or the session server's with an absolute `base` (T38). */
/** A private universe as its master reads it (ADR-0194, server/campaign.ts): the guests, the invites still good by their names; `token` only once, when an invite is made. */
export interface GuestsView {
  ok?: boolean;
  private: boolean;
  guests: Array<{ id: string; since: number; by: string; note?: string; invite?: string }>;
  invites: Array<{ id: string; made: number; expires: number; uses: number; left: number; note?: string }>;
  token?: string;
}

export class UniverseClient implements UniverseBackend {
  private queue: Promise<unknown> = Promise.resolve();
  lastError = '';
  /**
   * Every write in order, the first is the next (ADR-0122, T265): commits carry only what changed, so one skipped would never reach the disk
   * and the next must not pass it; plans, branches and merges keep their place among them.
   */
  private owed: Owed[] = [];
  private owedBytes = 0;
  /** The last head of the main line the store gave (T421): every write entered from now on is made on it, and says so. */
  private known?: string;
  /** The first in line has used its tries: until it passes, one try each time, not to make the queue wait at every write. */
  private waiting = false;
  private retry?: ReturnType<typeof setTimeout>;
  private closed = false;
  private storage?: OwedStorage;
  /** The line could not be saved: said once. */
  private unsaved = false;
  /**
   * A 401 asks for this (T265): fresh headers (an account's token renewed), or undefined if they cannot be had now. Without it a 401 is a refusal.
   * The headers never go into the saved line.
   */
  renewAuth?: () => Promise<Record<string, string> | undefined>;

  private constructor(
    readonly name: string,
    private base = '',
    private headers: Record<string, string> = {},
    opts: UniverseClientOptions = {},
  ) {
    this.storage = opts.storage === undefined ? browserOwedStorage(base ? `${base}|${name}` : name) : (opts.storage ?? undefined);
    const left = this.storage?.load() ?? [];
    for (const w of left) this.enter(w, false);
    if (left.length) {
      this.lastError = `${left.length} scritture lasciate in fila dalla pagina prima`;
      console.warn(`[universo] ${this.lastError}: si scrivono prima di leggere l'universo`);
      this.waitForStore();
    }
  }

  /** null when there is no universe store (static hosting, tests). */
  static async connect(name: string, base = '', headers: Record<string, string> = {}, opts: UniverseClientOptions = {}): Promise<UniverseClient | null> {
    try {
      const r = await fetch(`${base}/api/universe`, { headers });
      if (!r.ok) return null;
      const j = await r.json();
      return j?.available ? new UniverseClient(name, base, headers, opts) : null;
    } catch {
      return null;
    }
  }

  /** Writes not yet on disk (shown by the console), those in waiting too. */
  get pending(): number {
    return this.owed.length;
  }

  /** Who is asking from now on: an account's token, or on a server without accounts the wanderer's id. */
  identify(headers: Record<string, string>): void {
    this.headers = headers;
  }

  private url(op = ''): string {
    return `${this.base}/api/universe/${this.name}${op ? `/${op}` : ''}`;
  }

  private async post(op: string, body: unknown): Promise<any> {
    const r = await fetch(this.url(op), { method: 'POST', headers: { 'Content-Type': 'application/json', ...this.headers }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new StoreAnswer(j.error ?? `HTTP ${r.status}`, r.status);
    return j;
  }

  /** The universe as the disk has it: what the page before left in line is written first, if the store takes it. */
  async load(): Promise<UniverseSnapshot> {
    if (this.owed.length) await this.inLine(() => this.writeOwed());
    const r = await fetch(this.url(), { headers: this.headers });
    const snap = (await r.json()) as UniverseSnapshot;
    this.saw(snap?.head);
    return snap;
  }

  async create(files: FileMap, message: string): Promise<string | null> {
    return this.saw((await this.post('create', { files: this.admitted(files), message })).head) ?? null;
  }

  /** A head the store gave of the main line: the base of the writes from now on (T421), if it names a commit. Returns it as it came. */
  private saw<T>(head: T): T {
    if (typeof head === 'string' && COMMIT_ID_RE.test(head)) this.known = head;
    return head;
  }

  /**
   * What the store takes (ADR-0103). A path it would refuse (a player's: the rule is that they may break the game) stays in
   * the game and out of the disk, with the rest of its commit written: commits carry only what changed, so a refused one would be lost.
   */
  private admitted<T>(files: Record<string, T>): Record<string, T> {
    const refused = Object.keys(files).filter((p) => !allowedPath(p));
    if (!refused.length) return files;
    this.lastError = `percorsi non ammessi: ${refused.slice(0, 5).join(', ')}`;
    console.warn('[universo]', this.lastError);
    return Object.fromEntries(Object.entries(files).filter(([p]) => allowedPath(p)));
  }

  /**
   * Into the line, or folded into one already there when the line is at its ceiling (`OWED_MAX`, `OWED_MAX_BYTES`). Returns the entry
   * whose answer is this write's.
   */
  private enter(write: OwedWrite, save = true): Owed {
    // A write of this page is made on the universe it read; one left by the page before keeps the base it had (or none).
    if (save && write.base === undefined && this.known) write = { ...write, base: this.known };
    const bytes = JSON.stringify(write).length;
    const full = this.owed.length >= OWED_MAX || this.owedBytes + bytes > OWED_MAX_BYTES;
    const into = full ? this.foldTarget(write) : undefined;
    let entry: Owed;
    if (into) {
      const before = into.bytes;
      const w = into.write;
      if (w.kind === 'commit' && write.kind === 'commit') {
        w.changes = { ...w.changes, ...write.changes };
        w.folded = (w.folded ?? 0) + 1;
        if (!w.message.includes('(fila piena')) w.message += ' (fila piena: con i commit dopo)';
      } else into.write = write;
      into.bytes = JSON.stringify(into.write).length;
      this.owedBytes += into.bytes - before;
      entry = into;
      if (!this.unsaved) console.warn(`[universo] fila al tetto (${this.owed.length} scritture): ${WORDS[write.kind]} unito a uno in fila`);
    } else {
      entry = { write, bytes };
      this.owed.push(entry);
      this.owedBytes += bytes;
    }
    if (save) this.persist();
    return entry;
  }

  /** At the ceiling: the last commit (for a commit), the plan of the same key, the last branch of the name with no merge of it after. Never the first, which may be in flight. */
  private foldTarget(write: OwedWrite): Owed | undefined {
    for (let i = this.owed.length - 1; i >= 1; i--) {
      const w = this.owed[i].write;
      if (write.kind === 'commit' && w.kind === 'commit') return this.owed[i];
      if (write.kind === 'map' && w.kind === 'map' && w.key === write.key) return this.owed[i];
      if (write.kind === 'branch' && w.kind === 'merge' && w.branch === write.branch) return undefined;
      if (write.kind === 'branch' && w.kind === 'branch' && w.branch === write.branch) return this.owed[i];
    }
    return undefined;
  }

  /** The line into its storage, so a reload finds it. */
  private persist(): void {
    if (!this.storage) return;
    const line = this.owedBytes <= OWED_MAX_BYTES ? this.owed.map((o) => o.write) : undefined;
    const ok = line ? this.storage.save(line) : false;
    if (!ok && !this.unsaved) {
      this.unsaved = true;
      console.warn('[universo] la fila non si salva (spazio del browser): una ricarica la perderebbe');
    }
    if (ok) this.unsaved = false;
  }

  /** Writes the line in order, as far as it goes, then gives the answer of `entry` (or `fallback` while it waits). */
  private through<T>(entry: Owed, answer: (o: Owed) => T): Promise<T> {
    return this.inLine(() => this.writeOwed()).then(() => answer(entry));
  }

  /**
   * Commits are written in order, one at a time, without blocking the game. One the store did not take stays first in line (ADR-0122): tried again
   * now and then and by every write after it, never passed. Resolves with its head, or null if it was refused or has not been written yet.
   */
  commit(all: Record<string, string | null>, message: string, author: Author): Promise<string | null> {
    const entry = this.enter({ kind: 'commit', changes: this.admitted(all), message, author });
    return this.through(entry, (o) => o.head ?? null);
  }

  private inLine<T>(fn: () => Promise<T>): Promise<T> {
    const job = this.queue.then(fn);
    this.queue = job.catch(() => undefined);
    return job;
  }

  /** Only from the queue: the writes in line, as far as they go. Never throws. */
  private async writeOwed(): Promise<void> {
    while (this.owed.length) {
      const first = this.owed[0];
      if (!(await this.written(first))) {
        this.persist();
        this.waitForStore();
        return;
      }
      this.owed.shift();
      this.owedBytes -= first.bytes;
      this.persist();
    }
    if (this.waiting) console.warn('[universo] la fila delle scritture in attesa è finita');
    this.waiting = false;
  }

  /** One write, as the store wants it. */
  private async send(o: Owed): Promise<void> {
    const w = o.write;
    const base = w.base ? { base: w.base } : {};
    if (w.kind === 'commit') o.head = this.saw((await this.post('commit', { changes: w.changes, message: w.message, author: w.author, ...base })).head) ?? null;
    else if (w.kind === 'branch') o.head = (await this.post('branch', { branch: w.branch, files: w.files, message: w.message, author: w.author, ...base })).head ?? null;
    else if (w.kind === 'merge') this.saw((await this.post('merge', { branch: w.branch, message: w.message, ...base })).head);
    else {
      const r = await fetch(this.url(`map/${encodeURIComponent(w.key)}${w.base ? `?base=${w.base}` : ''}`), { method: 'PUT', headers: { 'Content-Type': 'application/json', ...this.headers }, body: JSON.stringify(w.data) });
      if (!r.ok) throw new StoreAnswer((await r.json().catch(() => ({}))).error ?? `HTTP ${r.status}`, r.status);
    }
  }

  /** False if the write stays in line; true if it is done with, on disk or given up. */
  private async written(o: Owed): Promise<boolean> {
    let renewed = false;
    for (let i = 0; ; i++) {
      try {
        await this.send(o);
        return true;
      } catch (e) {
        this.lastError = failureWords(e);
        // A token that expired (T265): renewed once per round and tried again at once; one that cannot be renewed now waits, the write with it.
        if (e instanceof StoreAnswer && e.status === 401 && this.renewAuth && !renewed) {
          renewed = true;
          const fresh = await this.renewAuth().catch(() => undefined);
          if (fresh) {
            this.headers = fresh;
            i--;
            continue;
          }
          return false;
        }
        const kind = failureKind(e);
        const spent = i >= COMMIT_TRIES_MS.length || (kind === 'waits' && this.waiting);
        if (kind === 'refused' || (kind === 'tries' && spent)) {
          console.warn(`[universo] ${WORDS[o.write.kind]} non scritto su disco:`, this.lastError);
          return true;
        }
        if (spent) return false;
        await new Promise((r) => setTimeout(r, COMMIT_TRIES_MS[i]));
      }
    }
  }

  private waitForStore(): void {
    if (!this.waiting) console.warn(`[universo] scrittura in attesa (${this.lastError}): si ritenta`);
    this.waiting = true;
    if (this.retry !== undefined || this.closed) return;
    this.retry = setTimeout(() => {
      this.retry = undefined;
      void this.inLine(() => this.writeOwed());
    }, COMMIT_WAITING_MS);
    // A world that stops does not stay up for this.
    (this.retry as { unref?: () => void }).unref?.();
  }

  /** What comes after the writes must find them on disk: it does not go on past one in waiting. */
  private async afterCommits(): Promise<void> {
    await this.inLine(() => this.writeOwed());
    if (this.owed.length) throw new Error(`${this.owed.length} scritture in attesa: ${this.lastError}`);
  }

  /** No more tries by itself: who stops has waited as long as it could. Says what stays behind (saved for the next page, in a browser). */
  close(): void {
    this.closed = true;
    if (this.retry !== undefined) clearTimeout(this.retry);
    this.retry = undefined;
    if (this.owed.length) console.warn(`[universo] ${this.owed.length} scritture non su disco alla chiusura: ${this.lastError}`);
  }

  async checkout(id: string): Promise<FileMap | null> {
    await this.afterCommits();
    const r = await this.post('checkout', { id });
    this.saw(r.head);
    return r.files ?? null;
  }

  async reset(): Promise<void> {
    await this.inLine(() => this.writeOwed());
    await this.post('reset', {});
    // The universe went to the bin: what was still owed to it has nowhere to go, and the one born after has other commits.
    this.known = undefined;
    this.owed = [];
    this.owedBytes = 0;
    this.waiting = false;
    this.persist();
  }

  /** Branches are written in the same line as the commits (T265): a merge comes after the commit that publishes it, and waits with it. */
  branch(name: string, files: Record<string, string | null>, message: string, author: Author): Promise<string | null> {
    return this.through(this.enter({ kind: 'branch', branch: name, files, message, author }), (o) => o.head ?? null);
  }

  async readBranch(name: string): Promise<Record<string, string | null> | null> {
    await this.queue;
    const r = await fetch(this.url(`branch/${encodeURIComponent(name)}`), { headers: this.headers }).catch(() => null);
    const j = r?.ok ? await r.json().catch(() => null) : null;
    return j?.exists ? j.files : null;
  }

  merge(name: string, message: string): Promise<void> {
    return this.through(this.enter({ kind: 'merge', branch: name, message }), () => undefined);
  }

  /** After the writes in flight, so the clone has them. Throws with the store's reason (a name taken, a master already). */
  async clone(nome: string, master: string, titolari: 'restano' | 'master' = 'restano'): Promise<string | null> {
    await this.afterCommits();
    return (await this.post('clone', { nome, master, titolari })).head ?? null;
  }

  /**
   * The guests and the invites of this universe (ADR-0194): only its master. `GET` reads them; `POST` makes it private or public, adds a guest,
   * makes an invite (its token in the answer, once); `DELETE` takes a guest out or revokes an invite. Throws with the store's reason.
   */
  async guests(method: 'GET' | 'POST' | 'DELETE', body?: Record<string, unknown>): Promise<GuestsView> {
    const ask = () => fetch(this.url('guests'), { method, cache: 'no-store', headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...this.headers }, ...(body ? { body: JSON.stringify(body) } : {}) });
    let r = await ask();
    // A token that expired is renewed once (T265).
    if (r.status === 401 && this.renewAuth) {
      const fresh = await this.renewAuth().catch(() => undefined);
      if (fresh) {
        this.headers = fresh;
        r = await ask();
      }
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new StoreAnswer(j.error ?? `HTTP ${r.status}`, r.status);
    return { private: !!j.private, guests: Array.isArray(j.guests) ? j.guests : [], invites: Array.isArray(j.invites) ? j.invites : [], ...(typeof j.token === 'string' ? { token: j.token } : {}) };
  }

  /** What the master may bring before the start (T295). Throws with the store's reason (not the master, no store). */
  async kin(): Promise<KinView> {
    const r = await fetch(this.url('kin'), { headers: this.headers });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new StoreAnswer(j.error ?? `HTTP ${r.status}`, r.status);
    return { open: !!j.open, ...(j.reason ? { reason: String(j.reason) } : {}), ...(j.choice ? { choice: j.choice } : {}), contract: String(j.contract ?? ''), kin: Array.isArray(j.kin) ? j.kin : [], handmade: Array.isArray(j.handmade) ? j.handmade : [] };
  }

  /** The cards chosen, after the writes in flight (the store checks against the disk): what came and the files written, or why nothing did. */
  async bring(cards: BringRef[]): Promise<BringAnswer> {
    await this.afterCommits();
    const r = await fetch(this.url('bring'), { method: 'POST', headers: { 'Content-Type': 'application/json', ...this.headers }, body: JSON.stringify({ cards }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, reason: String(j.error ?? `HTTP ${r.status}`), ...(Array.isArray(j.cards) ? { cards: j.cards } : {}) };
    return { ok: true, head: j.head ?? null, brought: Array.isArray(j.brought) ? j.brought : [], changes: j.changes && typeof j.changes === 'object' ? j.changes : {} };
  }

  // Maps: files of the universe too, outside the text snapshot.
  /** Every place ever planned in this universe (file name, place name, environment). */
  async listMaps(): Promise<Array<{ file: string; name: string; layout: string; placed?: number }>> {
    const r = await fetch(this.url('maps'), { headers: this.headers }).catch(() => null);
    return r?.ok ? r.json() : [];
  }

  /** A place's plan: the one still in line if there is one (it is newer than the disk's). */
  async getMap(key: string): Promise<unknown | undefined> {
    for (let i = this.owed.length - 1; i >= 0; i--) {
      const w = this.owed[i].write;
      if (w.kind === 'map' && w.key === key) return w.data;
    }
    const r = await fetch(this.url(`map/${encodeURIComponent(key)}`), { headers: this.headers }).catch(() => null);
    return r?.ok ? r.json() : undefined;
  }

  /** In the line with the commits (T265): tried again like them, in their order. */
  putMap(key: string, data: unknown): Promise<void> {
    return this.through(this.enter({ kind: 'map', key, data }), () => undefined);
  }
}

/** The maps (each place's plan) are files of the universe too (`maps/`). */
export class UniverseChunks implements ChunkStore {
  constructor(
    private client: UniverseClient,
    private legacy?: ChunkStore,
  ) {}
  async load(key: string): Promise<ChunkRecord | undefined> {
    const r = (await this.client.getMap(key)) as ChunkRecord | undefined;
    if (r) return r;
    const old = await this.legacy?.load(key);
    if (old) void this.client.putMap(key, old);
    return old;
  }
  async save(key: string, record: ChunkRecord): Promise<void> {
    await this.client.putMap(key, record);
  }
  async clear(): Promise<void> {
    await this.legacy?.clear();
  }
}
