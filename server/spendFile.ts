// A file of spend that holds a ceiling (T587): the ledger of the queue paid with the API (`tools/abbonamenti/api.ts`) and the daily spend
// of the gates (Gemini, TypeSafe, OpenRouter). Written whole and atomically (`writeAtomic`: fsync of the temporary file, rename, fsync of
// the folder where the system lets), with the last good text kept beside it (`.bak`) before it is replaced; read telling «there is none»
// from «it does not read» (a power cut on 28/11/2026 left the queue's ledger all zero bytes): a file that does not read is tried from its
// spare, and when neither reads the caller is told so, never handed an empty ledger that would count the spend again from zero.

import fs from 'node:fs';
import path from 'node:path';
import { writeAtomic } from './lockedFile';

/** The spare of the last good text, beside the file. */
export const SPARE_SUFFIX = '.bak';
/** Where a file that did not read goes, when a good one replaces it: kept for whoever looks into what happened. */
export const DAMAGED_SUFFIX = '.rovinato';

export const spareOf = (file: string) => `${file}${SPARE_SUFFIX}`;

/** What reading a spend file gives: nothing there, a value (from the file or from its spare), or a file that does not read. */
export type SpendRead<T> =
  | { state: 'none' }
  | { state: 'ok'; value: T; from: 'file' | 'spare' }
  | { state: 'unreadable'; reason: string; mtimeMs?: number };

type Attempt<T> = { kind: 'missing' } | { kind: 'ok'; value: T; text: string } | { kind: 'bad'; reason: string; mtimeMs?: number };

const codeOf = (e: unknown) => (e as NodeJS.ErrnoException)?.code;

function attempt<T>(file: string, parse: (data: unknown) => T | undefined): Attempt<T> {
  let text: string;
  let mtimeMs: number | undefined;
  try {
    text = fs.readFileSync(file, 'utf8');
    mtimeMs = fs.statSync(file).mtimeMs;
  } catch (e) {
    if (codeOf(e) === 'ENOENT') return { kind: 'missing' };
    return { kind: 'bad', reason: `non si apre (${codeOf(e) ?? 'errore'})` };
  }
  if (!text.trim() || text.includes('\0')) return { kind: 'bad', reason: text.length ? 'è fatto di byte vuoti' : 'è vuoto', mtimeMs };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { kind: 'bad', reason: 'non è un JSON intero', mtimeMs };
  }
  const value = parse(data);
  return value === undefined ? { kind: 'bad', reason: 'non ha la forma di un registro', mtimeMs } : { kind: 'ok', value, text };
}

/**
 * The value of a spend file. `parse` takes the JSON and gives the value, or undefined when it has not the file's shape. The file missing
 * and its spare there, the spare is taken (a hand that deleted the file did not mean to give the spend back).
 */
export function readSpendFile<T>(file: string, parse: (data: unknown) => T | undefined): SpendRead<T> {
  const main = attempt(file, parse);
  if (main.kind === 'ok') return { state: 'ok', value: main.value, from: 'file' };
  const spare = attempt(spareOf(file), parse);
  if (spare.kind === 'ok') return { state: 'ok', value: spare.value, from: 'spare' };
  if (main.kind === 'missing' && spare.kind === 'missing') return { state: 'none' };
  const name = path.basename(file);
  const said = main.kind === 'bad' ? `${name} ${main.reason}` : `${name} non c’è`;
  const spareSaid = spare.kind === 'bad' ? `la riserva ${SPARE_SUFFIX} ${spare.reason}` : `la riserva ${SPARE_SUFFIX} non c’è`;
  return { state: 'unreadable', reason: `${said} e ${spareSaid}`, ...(main.kind === 'bad' && main.mtimeMs !== undefined ? { mtimeMs: main.mtimeMs } : {}) };
}

/**
 * Writes the spend file whole: the text that is there, if it reads, becomes the spare first; a text that does not read is moved aside
 * (`.rovinato`), never into the spare. `parse` is the same as the reader's.
 */
export function writeSpendFile<T>(file: string, text: string, parse: (data: unknown) => T | undefined): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const now = attempt(file, parse);
  if (now.kind === 'ok') writeAtomic(spareOf(file), now.text);
  else if (now.kind === 'bad') {
    try {
      fs.copyFileSync(file, `${file}${DAMAGED_SUFFIX}`);
    } catch {
      /* what cannot be kept is lost with the file it was */
    }
  }
  writeAtomic(file, text);
}

/** The shape of a gate's daily spend: the day and the dollars, under the names the file has (`giorno`/`spesi` for Gemini's). */
export function dailySpend(dayKey: string, spentKey: string): (data: unknown) => { day: string; spent: number } | undefined {
  return (data) => {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return undefined;
    const d = data as Record<string, unknown>;
    const day = d[dayKey];
    const spent = d[spentKey];
    return typeof day === 'string' && typeof spent === 'number' && Number.isFinite(spent) && spent >= 0 ? { day, spent } : undefined;
  };
}

/**
 * What a gate counts as spent today from its file (T587): what the file (or its spare) says for today; nothing for a file of another
 * day or none; and for a file that does not read and was last written today (or whose day is not known) the whole ceiling, said on the
 * console: the gate refuses until the day turns, rather than spend the day's money twice.
 */
export function restoreDaily(file: string, keys: { day: string; spent: string }, today: string, cap: number, what: string): number {
  const r = readSpendFile(file, dailySpend(keys.day, keys.spent));
  if (r.state === 'ok') return r.value.day === today && r.value.spent > 0 ? r.value.spent : 0;
  if (r.state === 'none') return 0;
  if (r.mtimeMs !== undefined && new Date(r.mtimeMs).toISOString().slice(0, 10) !== today) return 0;
  console.warn(`spesa di ${what} illeggibile (${r.reason}): la conto al tetto del giorno (${cap} $) finché il giorno non cambia`);
  return cap;
}
