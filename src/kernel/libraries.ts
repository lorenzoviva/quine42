// The libraries (T789, ADR-0457; docs/architettura/contratto.md#le-librerie): modules of kind `library`, named `lib.<name>`, whose Lua returns
// functions other modules call. The sandbox runs them where no table of the API is (`library_env`, prelude.lua): nothing leads from one to the
// Host, nor from one to another. A module says which it uses (`uses`) and finds each as `lib.<name>`, read only and a copy of its own.
// Here is what the validator, the Forge and the kernel share about them; the pure functions every module has (`lib.clamp`…) are rows of the
// Contract.

import { LUA_LIMITS, LUA_PRIMITIVES, LUA_TABLES } from './contract';
import type { LibrarySource } from './sandbox';
import type { LibraryExport, Manifest } from './types';

export const LIBRARY_PREFIX = 'lib.';
/** The id of a library: a name one writes after a dot in Lua. */
const LIBRARY_RE = /^lib\.[a-z][a-z0-9]{0,23}$/;
const FUNCTION_RE = /^[a-z][a-z0-9_]{0,31}$/;

/** The functions the prelude gives every module in `lib`: no library takes one of their names. */
export const PURE_FUNCTIONS: ReadonlySet<string> = new Set(LUA_PRIMITIVES.filter((p) => p.name.startsWith(LIBRARY_PREFIX)).map((p) => p.name.slice(LIBRARY_PREFIX.length)));

export const isLibraryId = (id: unknown): id is string => typeof id === 'string' && LIBRARY_RE.test(id) && !PURE_FUNCTIONS.has(id.slice(LIBRARY_PREFIX.length));

/** Lua without its comments and what is between quotes: what is left is code. */
export const stripLuaText = (logic: string): string => logic.replace(/--\[\[[\s\S]*?\]\]|--[^\n]*/g, '').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');

/** Whether the code calls something of its own `lib`: then nothing it names there is a library. */
const ownLib = (code: string): boolean => /\blocal\s+(?:function\s+)?lib\b/.test(code);

/** The libraries a code calls (`lib.text.words(s)` → `lib.text`), whether the world has them or not: the kernel writes them in `uses`. */
export function librariesIn(logic: string): string[] {
  const code = stripLuaText(logic);
  if (ownLib(code)) return [];
  const out = new Set<string>();
  for (const m of code.matchAll(/(?<![\w.:])lib\s*\.\s*([A-Za-z_]\w*)/g)) if (!PURE_FUNCTIONS.has(m[1])) out.add(LIBRARY_PREFIX + m[1]);
  return [...out];
}

/** The functions of a library a code calls (`lib.text.words(s)` → `words`). */
export function libraryCalls(logic: string, id: string): string[] {
  const code = stripLuaText(logic);
  if (ownLib(code)) return [];
  const re = new RegExp(`(?<![\\w.:])lib\\s*\\.\\s*${id.slice(LIBRARY_PREFIX.length)}\\s*\\.\\s*([A-Za-z_]\\w*)`, 'g');
  return [...new Set([...code.matchAll(re)].map((m) => m[1]))];
}

/** What the kernel knows of a library of the universe, or of the bundle being checked. */
export interface KnownLibrary extends LibrarySource {
  /** The functions its manifest says. */
  exports: readonly string[];
  /** The bundle it came in: only the modules of the same use it. */
  bundle?: string;
}

export function knownLibrary(m: Manifest, src: string, path: string): KnownLibrary {
  return { id: m.id, src, path, exports: (m.exports ?? []).map((e) => e.name), ...(m.bundle ? { bundle: m.bundle } : {}) };
}

/** What is wrong with the `uses` of a manifest: a list of ids of libraries, each once, within the ceiling. Whether each is there is asked where the world is known. */
export function usesErrors(uses: unknown): string[] {
  if (!Array.isArray(uses)) return ['uses deve essere una lista di librerie (es. ["lib.text"])'];
  const most = LUA_LIMITS.libraries.uses.value;
  const errors: string[] = [];
  if (uses.length > most) errors.push(`uses: al più ${most} librerie per modulo (sono ${uses.length})`);
  for (const u of uses.slice(0, most)) if (!isLibraryId(u)) errors.push(`uses: «${String(u).slice(0, 40)}» non è l'id di una libreria (${LIBRARY_PREFIX}<nome>, lettere minuscole e cifre)`);
  if (new Set(uses).size !== uses.length) errors.push('uses: una libreria è scritta due volte');
  return errors;
}

/** The fields the manifest of a library has: it is code others call, never a thing, nor what hears or shows. */
const LIBRARY_FIELDS: ReadonlySet<string> = new Set(['id', 'name', 'kind', 'version', 'description', 'logic', 'exports', 'origin', 'bundle', 'card']);

const words = (v: unknown, most: number, empty = false): boolean => typeof v === 'string' && v.length <= most && (empty || v.trim().length > 0);

/** What is wrong with the manifest of a library: its id, its fields, the functions it says (`exports`). */
export function libraryErrors(m: Record<string, unknown>): string[] {
  const errors: string[] = [];
  if (!isLibraryId(m.id)) errors.push(`una libreria si chiama ${LIBRARY_PREFIX}<nome>, lettere minuscole e cifre, e non come una funzione che lib ha già (${[...PURE_FUNCTIONS].join(', ')})`);
  if (typeof m.logic !== 'string') errors.push('una libreria ha il suo codice (logic)');
  const more = Object.keys(m).filter((k) => !LIBRARY_FIELDS.has(k) && m[k] !== undefined);
  if (more.length) errors.push(`una libreria è solo funzioni: non ha ${more.join(', ')}`);
  const L = LUA_LIMITS.libraries;
  if (!Array.isArray(m.exports) || !m.exports.length) return [...errors, 'una libreria dice le sue funzioni in exports: [{name, args, returns, doc}]'];
  if (m.exports.length > L.exports.value) errors.push(`exports: al più ${L.exports.value} funzioni (sono ${m.exports.length})`);
  const seen = new Set<string>();
  for (const e of m.exports.slice(0, L.exports.value) as Array<Partial<LibraryExport> | null>) {
    if (!e || typeof e !== 'object' || typeof e.name !== 'string' || !FUNCTION_RE.test(e.name)) errors.push('exports: ogni funzione ha un nome (lettere minuscole, cifre e _)');
    else if (seen.has(e.name)) errors.push(`exports: ${e.name} è scritta due volte`);
    else {
      seen.add(e.name);
      if (!words(e.args, L.doc.value, true) || !words(e.returns, L.doc.value) || !words(e.doc, L.doc.value)) errors.push(`exports: ${e.name} dice args, returns e doc, al più ${L.doc.value} caratteri ciascuno`);
    }
  }
  return errors;
}

/** What the code of a library reaches for and does not have there: a function of the API, another library. */
export function libraryReaches(logic: string): string[] {
  const code = stripLuaText(logic);
  const out = new Set<string>();
  for (const m of code.matchAll(new RegExp(`(?<![\\w.:])(${LUA_TABLES.filter((t) => t !== 'lib').join('|')})\\s*[.:]\\s*[A-Za-z_]\\w*`, 'g'))) if (!new RegExp(`\\blocal\\s+${m[1]}\\b`).test(code)) out.add(m[0].replace(/\s+/g, ''));
  for (const id of librariesIn(logic)) out.add(id);
  return [...out];
}

/** A library for who writes code: its functions as one calls them, a line each. */
export const libraryLines = (m: Pick<Manifest, 'id' | 'exports'>): string[] => (m.exports ?? []).map((e) => `${m.id}.${e.name}(${e.args}) → ${e.returns}: ${e.doc}`);
