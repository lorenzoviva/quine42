// The sheet (T723, C1 of the chain of docs/design/catena-delle-scale.md §§ 2.3, 2.4, 3.2; ADR-0386): the one type the layers of the chain of
// the scales share. At every scale the kernel does the same thing: it **prepares** a grid at the scale of the layer (a cell a bay, a cell a
// place…) with the letters of what the layer above already decided and with the free cells, a **program of the library** rewrites it (the
// engine of MarkovJunior, within ceilings of steps and of cells), the kernel **reads** it (the parts of one letter side by side), counts its
// **minimums**, and where a program does not hold goes down **by steps**: the next seed, the next entry of the pool, the kernel's own rule.
//
// What is here is only that: the grid with its ring of context, the run, the reading by parts, the count of the minimums, the steps of the
// fallback, the draw with its salt, the shape of a program (rule 2). What a letter means is the layer's (complexplan.ts: the sheet of a
// storey and of a unit). Pure: a sheet is a function of what prepared it and of the seed, never of the clock nor of the order things load in.

import { compileMjx } from '../mj/model';
import { runOn, type Grid3 } from '../mj/engine';

/**
 * The ceilings of a sheet (rule 7): cells a side and in all, layers, the steps of a run, the characters of a program, the letters a program
 * may add, the seeds a program is tried at before the next entry. A run is bounded by its steps, never by the clock: the same sheet on every
 * machine (a clock is given only by who counts its own time, and then says the run was cut).
 */
export const SHEET_LIMITS = { side: 48, layers: 12, cells: 8192, steps: 8000, program: 6000, letters: 16, tries: 4 } as const;

/** A sheet: a grid of letters with a ring of one cell of context around its box, at the coordinates of who prepared it. */
export interface Sheet {
  /** The corner of the grid (the ring included) in the coordinates of the layer. */
  x0: number;
  y0: number;
  z0: number;
  X: number;
  Y: number;
  Z: number;
  cells: Uint8Array;
  /** The letters of the cells: index 0 is the empty cell (the first value of a program, whatever it calls it). */
  alphabet: string[];
}

/**
 * A sheet for the cells of a box (inclusive), with a ring of one around it on every layer, all empty; `letters` are the letters the kernel
 * prepares (their order is the order of the sheet's alphabet). Throws past the ceilings.
 */
export function newSheet(letters: string, box: { x0: number; y0: number; x1: number; y1: number; z0?: number; z1?: number }): Sheet {
  const z0 = box.z0 ?? 0, z1 = box.z1 ?? z0;
  const X = box.x1 - box.x0 + 3, Y = box.y1 - box.y0 + 3, Z = z1 - z0 + 1;
  if (!(X >= 3 && Y >= 3 && Z >= 1) || X > SHEET_LIMITS.side || Y > SHEET_LIMITS.side || Z > SHEET_LIMITS.layers || X * Y * Z > SHEET_LIMITS.cells) throw new Error(`un foglio di ${X} × ${Y} × ${Z} celle è oltre i tetti`);
  return { x0: box.x0 - 1, y0: box.y0 - 1, z0, X, Y, Z, cells: new Uint8Array(X * Y * Z), alphabet: ['.', ...letters] };
}

const cellOf = (s: Sheet, x: number, y: number, z: number): number => {
  const cx = x - s.x0, cy = y - s.y0, cz = z - s.z0;
  return cx < 0 || cy < 0 || cz < 0 || cx >= s.X || cy >= s.Y || cz >= s.Z ? -1 : cx + cy * s.X + cz * s.X * s.Y;
};

const codeOf = (s: Sheet, letter: string): number => {
  const i = s.alphabet.indexOf(letter);
  if (i < 0) throw new Error(`il foglio non ha la lettera "${letter}"`);
  return i;
};

/** Writes a letter of the sheet in a cell (the layer's coordinates); out of the grid, nothing. */
export function put(s: Sheet, x: number, y: number, z: number, letter: string): void {
  const i = cellOf(s, x, y, z);
  if (i >= 0) s.cells[i] = codeOf(s, letter);
}

/**
 * Writes a letter of context in a cell of the ring: a cell that stands beyond several cells of the box keeps the letter that comes first in
 * `rank` (what matters most to a program: a door before a window before a blind wall). A cell that is not empty and not of `rank` stays.
 */
export function hint(s: Sheet, x: number, y: number, z: number, letter: string, rank: string): void {
  const i = cellOf(s, x, y, z);
  if (i < 0) return;
  const now = s.cells[i] ? s.alphabet[s.cells[i]] : '';
  if (now && !rank.includes(now)) return;
  if (!now || rank.indexOf(letter) < rank.indexOf(now)) s.cells[i] = codeOf(s, letter);
}

/** The letter of a cell (the layer's coordinates): `.` the empty cell and what is out of the grid. */
export function letterAt(s: Sheet, x: number, y: number, z: number): string {
  const i = cellOf(s, x, y, z);
  return i < 0 ? '.' : (s.alphabet[s.cells[i]] ?? '.');
}

const programs = new Map<string, ReturnType<typeof compileMjx>>();

/** Why a run did not hold when the program did not end within its steps: no other seed is worth its cost. */
export const ENDLESS = 'il programma non finisce';

/**
 * Runs a program of the library on a sheet at a seed, in place: the engine of the game under the contract's semantics, within the ceilings
 * (`SHEET_LIMITS`). Says why it did not hold (the program does not compile, does not end within its steps), or nothing. `deadline` only for
 * who counts its own time (a form): a run the clock cut is not the program's fault, and who gave the clock must say so. `steps`, a ceiling lower
 * than the sheet's.
 */
export function runSheet(s: Sheet, xml: string, seed: number, o: { deadline?: number; steps?: number } = {}): string | undefined {
  if (xml.length > SHEET_LIMITS.program) return `il programma è lungo ${xml.length} caratteri, al più ${SHEET_LIMITS.program}`;
  const key = `${s.X},${s.Y},${s.Z}|${xml}`;
  let p = programs.get(key);
  try {
    if (!p) {
      p = compileMjx(xml, { size: [s.X, s.Y, s.Z], semantics: 'mj' });
      if (programs.size > 512) programs.delete(programs.keys().next().value!);
      programs.set(key, p);
    }
    const grid: Grid3 = { X: s.X, Y: s.Y, Z: s.Z, cells: s.cells, alphabet: s.alphabet, log: [], epoch: 0 };
    const r = runOn(grid, p.program, seed >>> 0, Math.min(SHEET_LIMITS.steps, o.steps ?? Infinity), { side: SHEET_LIMITS.side, cells: SHEET_LIMITS.cells }, { semantics: 'mj', ...(o.deadline !== undefined ? { deadline: o.deadline } : {}) });
    s.alphabet = grid.alphabet;
    if (grid.X !== s.X || grid.Y !== s.Y || grid.Z !== s.Z) return 'il programma cambia la griglia';
    if (!r.finished) return ENDLESS;
  } catch (e) {
    return `il programma non gira: ${(e as Error).message.slice(0, 160)}`;
  }
  return undefined;
}

/** A cell of a layer as its sheet reads it: where it is, and the index its layer knows it by. */
export interface SheetCell {
  i: number;
  x: number;
  y: number;
  z: number;
}

/**
 * The reading by parts of a letter: among `cells` (the cells the layer asked the program to decide), those of one letter side by side on a
 * layer are one part, in the order of the cells given. What the parts are is the layer's: the units of a storey, the rooms of a unit.
 */
export function sheetParts<C extends SheetCell>(s: Sheet, cells: readonly C[]): Array<{ letter: string; cells: C[] }> {
  const byPlace = new Map<string, C>();
  for (const c of cells) byPlace.set(`${c.x},${c.y},${c.z}`, c);
  const seen = new Set<C>();
  const out: Array<{ letter: string; cells: C[] }> = [];
  for (const c of cells) {
    if (seen.has(c)) continue;
    const letter = letterAt(s, c.x, c.y, c.z);
    const part = [c];
    seen.add(c);
    for (let k = 0; k < part.length; k++)
      for (const [dx, dy] of SIDES) {
        const n = byPlace.get(`${part[k].x + dx},${part[k].y + dy},${part[k].z}`);
        if (n && !seen.has(n) && letterAt(s, n.x, n.y, n.z) === letter) (seen.add(n), part.push(n));
      }
    out.push({ letter, cells: part });
  }
  return out;
}

/** The four sides of a cell, in the order of the wave (`DX`, `DY`): +x, +y, -x, -y. */
export const SIDES: ReadonlyArray<readonly [number, number]> = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/** The minimums a count does not meet: what is needed and is short, in the order of the needs (empty: all met). */
export function shortOf(have: Readonly<Record<string, number>>, needs: Readonly<Record<string, number | undefined>>): string[] {
  return Object.keys(needs)
    .sort()
    .filter((k) => (have[k] ?? 0) < (needs[k] ?? 0));
}

/** What the steps of a fallback did: what held (the entry and the try it held at), or why nothing did (the first reason of each entry). */
export interface Stepped<E, T> {
  got?: T;
  entry?: E;
  /** The try that held (0 the first seed of the entry). */
  at?: number;
  /** Runs made in all. */
  runs: number;
  why: string[];
}

/**
 * The fallback by steps (the study's § 2.3, point 10): every entry of a pool in its order, each at `tries` seeds; the first that holds is
 * the answer. `run` answers what it made, or why not (a string). Who calls goes on from there to its own rule, and then to nothing: a
 * program that does not hold never takes the layer away.
 */
export function stepDown<E, T>(entries: readonly E[], tries: number, run: (entry: E, k: number) => T | string): Stepped<E, T> {
  const why: string[] = [];
  let runs = 0;
  for (const entry of entries) {
    let first = '';
    for (let k = 0; k < tries; k++) {
      runs++;
      const got = run(entry, k);
      if (typeof got !== 'string') return { got, entry, at: k, runs, why };
      first ||= got;
    }
    why.push(first);
  }
  return { runs, why };
}

/**
 * The draw with its salt (the study's § 2.3, point 7): one of the entries by weight at a point `h` (a hash of the seed, of the place and of
 * a salt), the entries in the order of their ids, so the order they were written or loaded in never counts. The order they are tried in
 * after it: the one drawn, then the others by weight, then by id. Entries without a weight above 0 are never drawn.
 */
export function drawOrder<E extends { id: string; weight: number }>(entries: readonly E[], h: number): E[] {
  const pool = entries.filter((e) => Number.isFinite(e.weight) && e.weight > 0).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  if (pool.length < 2) return pool;
  const total = pool.reduce((n, e) => n + e.weight, 0);
  let at = ((h >>> 0) / 2 ** 32) * total;
  let first = pool[pool.length - 1];
  for (const e of pool) {
    at -= e.weight;
    if (at < 0) {
      first = e;
      break;
    }
  }
  return [first, ...pool.filter((e) => e !== first).sort((a, b) => b.weight - a.weight || (a.id < b.id ? -1 : 1))];
}

/**
 * What is wrong with a program of a sheet as text (rule 2), before any run: its length, that it compiles, that its values begin with a letter
 * for the empty cell, hold the letters it must leave (`own`: what its entry says it decides) and none of them is one the kernel prepares
 * (`prepared`). What it does on real sheets is the proof of its layer (`provePlan`).
 */
export function sheetProgramErrors(xml: unknown, own: readonly string[], prepared: string, at = 'il programma'): string[] {
  if (typeof xml !== 'string' || !xml.trim()) return [`${at}: manca`];
  if (xml.length > SHEET_LIMITS.program) return [`${at}: lungo ${xml.length} caratteri, al più ${SHEET_LIMITS.program}`];
  const out: string[] = [];
  const m = /^(?:\s*<!--[\s\S]*?-->)*\s*<(\w+)\b[^>]*?\bvalues=(?:"([^"]*)"|'([^']*)')/.exec(xml);
  if (!m) return [`${at}: comincia con un nodo radice con values="…" (la prima lettera è la cella vuota)`];
  const values = m[2] ?? m[3];
  for (const l of own) if (!values.includes(l)) out.push(`${at}: i valori non hanno la lettera "${l}" che la voce dice`);
  for (const l of own) if (prepared.includes(l) || l === values[0]) out.push(`${at}: "${l}" è una lettera che prepara il kernel, non una che il programma decide`);
  const extra = [...new Set(values.slice(1))].filter((l) => !prepared.includes(l)).length;
  if (extra > SHEET_LIMITS.letters) out.push(`${at}: ${extra} lettere sue, al più ${SHEET_LIMITS.letters}`);
  if (out.length) return out;
  try {
    compileMjx(xml, { size: [5, 5, 1], semantics: 'mj' });
  } catch (e) {
    out.push(`${at}: non si compila: ${(e as Error).message.slice(0, 200)}`);
  }
  return out;
}
