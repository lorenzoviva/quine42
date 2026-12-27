// The words that recognise a thing of a world by its name (T778, ADR-0443), as data: whole words and stems, by language, in place of the
// regular expressions the kernel had. A file the Council may write (`modules/`) never holds an expression the kernel would run on every name:
// here a name is cut into its words once, and each is compared with plain ones (equality, `startsWith`), within ceilings on how many they are
// and how long. A phrase («cabina di prova») is more than one word in a row: only its last may be a stem.

import { isWorldLanguage, LINK_WORDS, WORLD_LANGUAGES, type WorldLanguage } from './language';

/** The words of a language: `words` as they are, `stems` as the beginning of a word; both may be phrases. */
export interface WordList {
  words?: string[];
  stems?: string[];
}

/** The words that name one thing, by language. Every language is read, whatever the world's: the ids of the seed are English. */
export type WordsByLanguage = Partial<Record<WorldLanguage, WordList>>;

/** The ceilings of a list: how many entries a language, how long one, how many words a phrase, how short a stem may be (one letter would name everything). */
export const WORD_LIMITS = { entries: 48, length: 40, phrase: 4, stem: 3 } as const;

const TOKEN = /[\p{L}\p{M}\p{N}_]+/gu;
/** An entry of a list: lower-case letters and digits, one space between the words of a phrase. Nothing an expression is made of. */
const ENTRY = /^[\p{Ll}\p{Lo}\p{N}]+(?: [\p{Ll}\p{Lo}\p{N}]+)*$/u;

/** The words of a text, as they are written: letters, digits and underscores in a row. */
export const tokensOf = (text: string): readonly string[] => text.match(TOKEN) ?? [];

interface Compiled {
  words: ReadonlySet<string>;
  stems: readonly string[];
  phrases: ReadonlyArray<{ tokens: readonly string[]; stem: boolean }>;
}

const compiled = new WeakMap<WordsByLanguage, Compiled>();

function compile(by: WordsByLanguage): Compiled {
  const known = compiled.get(by);
  if (known) return known;
  const words = new Set<string>();
  const stems: string[] = [];
  const phrases: Array<{ tokens: readonly string[]; stem: boolean }> = [];
  for (const list of Object.values(by)) {
    for (const w of list?.words ?? []) if (w.includes(' ')) phrases.push({ tokens: w.split(' '), stem: false }); else words.add(w);
    for (const w of list?.stems ?? []) if (w.includes(' ')) phrases.push({ tokens: w.split(' '), stem: true }); else stems.push(w);
  }
  const out: Compiled = { words, stems, phrases };
  compiled.set(by, out);
  return out;
}

/** Whether the words of a text (`tokensOf`, lower case) say one of these. */
export function namesOne(tokens: readonly string[], by: WordsByLanguage): boolean {
  const c = compile(by);
  return tokens.some(
    (t, i) =>
      c.words.has(t) ||
      c.stems.some((s) => t.startsWith(s)) ||
      c.phrases.some((p) => {
        const last = p.tokens.length - 1;
        return p.tokens.every((w, k) => (k === last && p.stem ? tokens[i + k]?.startsWith(w) : tokens[i + k] === w));
      }),
  );
}

/** Why these are no words by language (rule 2), at most a few reasons; `plain`: the name is read without its accents, so the words have none. */
export function wordsErrors(raw: unknown, at: string, plain = false): string[] {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return [`${at}: parole per lingua, { "it": { "words": […], "stems": […] } }`];
  const langs = Object.entries(raw);
  if (!langs.length) return [`${at}: nessuna lingua`];
  const errs: string[] = [];
  for (const [lang, list] of langs.slice(0, 8)) {
    if (!isWorldLanguage(lang)) {
      errs.push(`${at}: lingua sconosciuta «${lang.slice(0, 12)}» (${Object.keys(WORLD_LANGUAGES).join(', ')})`);
      continue;
    }
    if (!list || typeof list !== 'object' || Array.isArray(list)) {
      errs.push(`${at}.${lang}: { "words": […], "stems": […] }`);
      continue;
    }
    const { words, stems } = list as { words?: unknown; stems?: unknown };
    if (words === undefined && stems === undefined) errs.push(`${at}.${lang}: servono "words" (parole intere) o "stems" (radici)`);
    for (const [field, said] of [['words', words], ['stems', stems]] as const) {
      if (said === undefined) continue;
      if (!Array.isArray(said) || !said.length || said.length > WORD_LIMITS.entries) {
        errs.push(`${at}.${lang}.${field}: da 1 a ${WORD_LIMITS.entries} parole`);
        continue;
      }
      const bad = said.find(
        (w) => typeof w !== 'string' || w.length > WORD_LIMITS.length || !ENTRY.test(w) || w.split(' ').length > WORD_LIMITS.phrase || (field === 'stems' && w.length < WORD_LIMITS.stem) || (plain && w !== unaccented(w)),
      );
      if (bad !== undefined)
        errs.push(`${at}.${lang}.${field}: «${String(bad).slice(0, 24)}» non è una parola piana, mai un'espressione (minuscole e cifre${plain ? ' senza accenti' : ''}, al più ${WORD_LIMITS.length} caratteri e ${WORD_LIMITS.phrase} parole, una radice di almeno ${WORD_LIMITS.stem})`);
    }
  }
  return errs;
}

/** A text in lower case and without its accents. */
export const unaccented = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/**
 * The first words of a name, without accents, before what it belongs to («Motorino rosso del fornaio» → «motorino rosso»): up to the first sign
 * or the first word that links it to something else (`LINK_WORDS`), as long as something stands before and after it.
 */
export function headOfName(name: string): string {
  const said = (unaccented(name).split(/[,;:(–—-]/)[0] ?? '').split(/\s+/);
  const at = said.findIndex((w, i) => i > 0 && i < said.length - 1 && LINK_WORDS.has(w));
  return (at < 0 ? said : said.slice(0, at)).join(' ');
}
