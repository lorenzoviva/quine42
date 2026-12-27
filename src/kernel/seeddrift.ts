// What of the seed a universe does not follow any more (T772, ADR-0423). `upgradeFromSeed` is a three-way merge the universe always wins: a
// file of the seed the universe rewrote or deleted never takes the seed's corrections again, and nobody said so. Here, without a kernel: which
// files those are (`seedDrift`, from the hashes of `seed.json` alone), what the master is shown of them (`seedRows`), what taking one back from
// the seed changes (`fromSeed`), and the modules every world stands on (`baseModules`), whose lack is a fault with a name (`seed:<module>`).

import type { FileMap, Manifest } from './types';
import { MODELS_DIR, MODELS_INDEX } from './forms';
import { mergeEntries, mergeKeyed, SEED_FILE, seedHashes } from './universes';

/** `seed.json` as a universe has it: the hash of every file of the seed, as the universe last took it. Nothing if it does not read. */
export function seedPrintsOf(files: FileMap): Record<string, string> {
  try {
    const p = JSON.parse(files[SEED_FILE] ?? '{}');
    return p && typeof p === 'object' && !Array.isArray(p) ? p : {};
  } catch {
    return {};
  }
}

/** The files of the seed a universe does not have as it took them. */
export interface SeedDrift {
  /** Rewritten by the universe: they take nothing from the seed by themselves. */
  rewritten: string[];
  /** Of those, the ones the seed changed since: the universe misses what the seed corrected. */
  behind: string[];
  /** Deleted by the universe: they never come back by themselves. */
  deleted: string[];
}

/**
 * From the hashes alone, path → hash: what the universe took (`taken`, its `seed.json`), its files now, today's seed. A file rewritten into what
 * the seed says today is not behind it.
 */
export function driftOf(taken: Record<string, string>, mine: Record<string, string>, seed: Record<string, string>): SeedDrift {
  const born = Object.keys(taken);
  const rewritten = born.filter((p) => mine[p] !== undefined && mine[p] !== taken[p]);
  return {
    rewritten,
    behind: rewritten.filter((p) => seed[p] !== undefined && seed[p] !== taken[p] && seed[p] !== mine[p]),
    deleted: born.filter((p) => mine[p] === undefined),
  };
}

export function seedDrift(files: FileMap, seed: FileMap): SeedDrift {
  const taken = seedPrintsOf(files);
  const mine = seedHashes(Object.fromEntries(Object.keys(taken).filter((p) => Object.hasOwn(files, p)).map((p) => [p, files[p]])));
  return driftOf(taken, mine, seedHashes(seed));
}

const MANIFEST_RE = /^modules\/[^/]+\/manifest\.json$/;
const dirOf = (p: string): string | undefined => /^modules\/[^/]+\//.exec(p)?.[0];

function manifestAt(files: FileMap, path: string): Partial<Manifest> & Record<string, unknown> | undefined {
  try {
    const m = JSON.parse(files[path] ?? '');
    return m && typeof m === 'object' && !Array.isArray(m) ? m : undefined;
  } catch {
    return undefined;
  }
}

/** A module every world stands on: its id, its name, its folder. */
export interface BaseModule {
  id: string;
  name: string;
  dir: string;
}

/**
 * The base modules of a seed: those without an `origin`. What has one (`esempio`) is of the example world, and every Genesis takes it away: a
 * logic the kernel counts on never goes there (`tests/seme-che-non-segue.test.ts` holds it).
 */
export function baseModules(seed: FileMap): BaseModule[] {
  const out: BaseModule[] = [];
  for (const p of Object.keys(seed)) {
    if (!MANIFEST_RE.test(p)) continue;
    const m = manifestAt(seed, p);
    if (m && typeof m.id === 'string' && m.origin === undefined) out.push({ id: m.id, name: String(m.name ?? m.id), dir: dirOf(p)! });
  }
  return out;
}

/** The fields of a manifest the places of a world are derived from: what a universe has stays as it is (ADR-0211, `keepEnvironments`). */
const PLACE_FIELDS = ['tiles', 'layouts', 'stamps', 'bricks', 'precincts', 'delves', 'netPremises', 'precinctPremises', 'delvePremises'] as const;

/**
 * Why a file is not taken back from the seed, or undefined if it may be: what says which world this is (its settings, its library, its story, its
 * lands) is the universe's own, and the seed's would be another world; the example things go away at every Genesis.
 */
export function heldFromSeed(files: FileMap, seed: FileMap, path: string): string | undefined {
  if (!Object.hasOwn(seed, path)) return 'il seme di questo kernel non ha questo file';
  if (path === 'universe.json') return 'dice quale mondo è questo (nome, seme, partita, spese): il kernel ne aggiorna da sé i modelli';
  if (path === MODELS_INDEX) return 'è l’indice della libreria del mondo: le voci nuove del seme arrivano da sé';
  if (path === 'prompts/theme.md') return 'è il tema di questo mondo';
  if (path.startsWith('world/')) return 'è la storia di questo mondo';
  const dir = dirOf(path);
  if (dir) {
    const manifest = `${dir}manifest.json`;
    const theirs = manifestAt(seed, manifest);
    if (files[manifest] === undefined) {
      if (theirs?.origin !== undefined) return 'è un esempio del seme: la Genesi lo toglie';
    } else if (path === manifest && PLACE_FIELDS.some((f) => theirs?.[f] !== undefined)) return 'disegna i luoghi di questo mondo: le voci nuove del seme arrivano da sé, le sue restano';
  }
  if (files[path] === seed[path]) return 'è già come nel seme';
  return undefined;
}

/**
 * A manifest of the seed as a universe takes it back: the seed's, with what is only of this world, its look (the wanderer's, a terrain has none)
 * and the entries the seed does not have (its runes, its spells). Not readable: the seed's.
 */
function manifestFromSeed(mine: string | undefined, seed: string): string {
  if (mine === undefined) return seed;
  try {
    const own = JSON.parse(mine);
    if (!own || typeof own !== 'object' || Array.isArray(own)) return seed;
    const next = mergeKeyed(seed, mine) ?? seed;
    const m = JSON.parse(next);
    if (own.appearance === undefined || JSON.stringify(own.appearance) === JSON.stringify(m.appearance)) return next;
    return JSON.stringify({ ...m, appearance: own.appearance }, null, 2) + '\n';
  } catch {
    return seed;
  }
}

/**
 * What taking a file back from the seed changes: the file as the seed has it, its hash in `seed.json` (from here it follows the seed again), and
 * what it cannot go without, the other files of a module that is not there any more, the entry of a program in the library's index. Or why not.
 */
export function fromSeed(files: FileMap, seed: FileMap, path: string): { ok: true; changes: FileMap; paths: string[] } | { ok: false; reason: string } {
  const reason = heldFromSeed(files, seed, path);
  if (reason !== undefined) return { ok: false, reason };
  const dir = dirOf(path);
  const whole = dir !== undefined && files[`${dir}manifest.json`] === undefined;
  const paths = whole ? Object.keys(seed).filter((p) => p.startsWith(dir) && (p === path || files[p] === undefined)) : [path];
  const changes: FileMap = {};
  for (const p of paths) changes[p] = MANIFEST_RE.test(p) ? manifestFromSeed(files[p], seed[p]) : seed[p];
  const model = path.startsWith(MODELS_DIR) && path.endsWith('.xml') ? path.slice(MODELS_DIR.length, -'.xml'.length) : undefined;
  if (model && files[MODELS_INDEX] !== undefined && seed[MODELS_INDEX] !== undefined) {
    const index = mergeEntries(files[MODELS_INDEX], seed[MODELS_INDEX], [model], [model]);
    if (index !== undefined && index !== files[MODELS_INDEX]) changes[MODELS_INDEX] = index;
  }
  const taken = seedHashes(Object.fromEntries(paths.map((p) => [p, seed[p]])));
  changes[SEED_FILE] = JSON.stringify({ ...seedPrintsOf(files), ...taken }, null, 1) + '\n';
  return { ok: true, changes, paths };
}

/** A file of the seed the universe does not follow, as the master is shown it. */
export interface SeedRow {
  path: string;
  /** `behind`: rewritten, and the seed changed it since; `rewritten`: the seed did not; `deleted`: gone (of a module gone whole, its manifest alone). */
  state: 'behind' | 'rewritten' | 'deleted';
  /** Why it is not taken back from the seed; without, it may be. */
  held?: string;
}

/** What the master is shown: the rows, those that miss something first, and how many modules of the example world the Genesis took away. */
export interface SeedView {
  rows: SeedRow[];
  examples: number;
}

export function seedRows(files: FileMap, seed: FileMap): SeedView {
  const d = seedDrift(files, seed);
  const behind = new Set(d.behind);
  const row = (path: string, state: SeedRow['state']): SeedRow => {
    const held = heldFromSeed(files, seed, path);
    return { path, state, ...(held !== undefined ? { held } : {}) };
  };
  let examples = 0;
  const gone: SeedRow[] = [];
  for (const p of d.deleted) {
    // What today's seed has not either is nobody's to take back.
    if (!Object.hasOwn(seed, p)) continue;
    const dir = dirOf(p);
    const manifest = dir ? `${dir}manifest.json` : undefined;
    if (manifest && files[manifest] === undefined) {
      if (p !== manifest) continue;
      if (manifestAt(seed, manifest)?.origin !== undefined) {
        examples++;
        continue;
      }
    }
    gone.push(row(p, 'deleted'));
  }
  const rewritten = d.rewritten.filter((p) => !behind.has(p) && Object.hasOwn(seed, p) && files[p] !== seed[p]);
  return { rows: [...d.behind.map((p) => row(p, 'behind')), ...gone, ...rewritten.map((p) => row(p, 'rewritten'))], examples };
}
