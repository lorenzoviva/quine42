// What one sees of a person, a thing, a region or a place in passing (T838, ADR-0458): the text the game shows, and nothing else of what the world
// says of it. Four texts, each with its reader: the look (`look`: the Sculptor and the Artist, never on screen), the story (`story`, `lore`: whoever
// speaks, and «Esamina», which finds it out), the description (`description`: the Council), and this one, `glance`. Whoever writes the others writes
// it in the same answer; the kernel holds it to its size, to the fourth wall and away from the words of the sculptor's bench. What was written
// before it has no glance: a local rule takes it from the description, the first sentence without those words, and `npm run genera --rigenera testi`
// asks for the missing ones once. Pure, and light: the server reads it for what goes to a client.

import type { Schema } from './ai/models';
import { craftBreak, metaBreak } from './fourthwall';
import { DEFAULT_LANGUAGE, type WorldLanguage } from './language';

/** How long a glance is: what its writer is asked (`ask`), what the kernel takes (`chars`, `sentences`). */
export const GLANCE = { ask: 180, chars: 240, sentences: 2 } as const;

/** What the writer of a glance is told, wherever its answer has one: said once, the same for all. */
export const GLANCE_ASK = `what a passer-by reads on it: 1-2 short sentences (at most ${GLANCE.ask} characters) in the language of the world, only what the eye catches and holds at any hour, whatever happens there (no gesture, no crowd, no weather); not its past, its name nor what one cannot know by looking, no instructions, and never a word of how it is drawn (style, figure, model, voxel)`;

/** The field of an answer. */
export const GLANCE_FIELD: Schema = { type: 'STRING', description: GLANCE_ASK };

/** An abbreviation, after which a sentence goes on: a capital alone, a title. */
const SHORTENED = /(?:^|[\s(«"'’])(?:\p{L}|sig|dott|prof|ing|mr|mrs|dr|st)\.$/iu;

/** The sentences of a text, each with its stop. */
export function sentencesOf(text: string): string[] {
  const out: string[] = [];
  for (const piece of text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?…]["»”’)]?)\s+(?=["«“‘(]?[\p{Lu}\d])/u)) {
    const last = out.length - 1;
    if (last >= 0 && SHORTENED.test(out[last])) out[last] += ` ${piece}`;
    else if (piece) out.push(piece);
  }
  return out;
}

/**
 * Why a glance goes back to whoever wrote it, in the words of the feedback, or undefined where it holds (and where nothing is said: the local rule
 * stands in for it, no answer is asked twice for that). `words`: the world's lexicon, which no text explains.
 */
export function glanceFault(text: unknown, words: string[] = [], lang: WorldLanguage = DEFAULT_LANGUAGE): string | undefined {
  const t = typeof text === 'string' ? text.trim() : '';
  if (!t) return undefined;
  const said = `«${t.length > 60 ? `${t.slice(0, 60)}…` : t}»`;
  if (t.length > GLANCE.chars || sentencesOf(t).length > GLANCE.sentences) return `ciò che si vede è lungo (${said}): al più ${GLANCE.sentences} frasi brevi, ${GLANCE.ask} caratteri`;
  const craft = craftBreak(t, lang);
  if (craft) return `ciò che si vede parla di come è disegnato («${craft}» in ${said}): si dice ciò che coglie chi passa`;
  const meta = metaBreak(t, words, lang);
  return meta ? `ciò che si vede rompe la quarta parete («${meta}» in ${said})` : undefined;
}

/** How a language says the style of something: what goes with it goes too («una bambina magra in stile chibi» is a thin girl). */
const STYLED: Readonly<Record<WorldLanguage, RegExp>> = {
  it: /\s+(?:in|nello|di) stile(?:\s+[\p{L}-]+)?/giu,
  en: /\s+in (?:an? |the )?[\p{L}-]+ style/giu,
  fr: /\s+(?:de|en|dans le) style(?:\s+[\p{L}-]+)?/giu,
  es: /\s+(?:de|en|al) estilo(?:\s+[\p{L}-]+)?/giu,
};

/** A sentence without the clauses that speak of how it is drawn; empty when nothing else is in it. */
function uncrafted(sentence: string, lang: WorldLanguage, strict: boolean): string {
  if (!craftBreak(sentence, lang, strict)) return sentence;
  const kept = sentence
    .replace(/[.!?…]+$/, '')
    .split(/\s*[,;:]\s+/)
    .map((c) => (craftBreak(c, lang, strict) ? c.replace(STYLED[lang], '') : c).trim())
    .filter((c) => c && !craftBreak(c, lang, strict));
  return kept.join(', ');
}

/** A sentence within the size of a glance: cut where it takes a breath, else after a word. */
function within(sentence: string): string {
  if (sentence.length <= GLANCE.chars) return sentence;
  const head = sentence.slice(0, GLANCE.chars - 1);
  const breath = Math.max(head.lastIndexOf(','), head.lastIndexOf(';'), head.lastIndexOf(':'), head.lastIndexOf(' —'));
  const at = breath >= GLANCE.chars / 4 ? breath : head.lastIndexOf(' ');
  return (at > 0 ? head.slice(0, at) : head).trim();
}

const finished = (s: string): string => {
  const t = s.trim();
  if (!t) return '';
  return `${t[0].toLocaleUpperCase()}${t.slice(1)}${/[.!?…]["»”’)]?$/.test(t) ? '' : '.'}`;
};

/**
 * The local rule: of a text written for the Council, the first sentence (`most`: how many) one may read in the world, without what speaks of how the
 * thing is drawn and without what breaks the fourth wall. A word the world has too (a villa of a style) stands only where nothing else would be left.
 * Empty when nothing is.
 */
export function trimGlance(text: string, lang: WorldLanguage = DEFAULT_LANGUAGE, most = 1): string {
  const all = sentencesOf(text).filter((s) => !metaBreak(s, [], lang));
  for (const strict of [true, false]) {
    let out = '';
    for (const s of all.map((x) => finished(within(uncrafted(x, lang, strict)))).filter(Boolean).slice(0, most)) if (!out || out.length + s.length < GLANCE.chars) out += `${out ? ' ' : ''}${s}`;
    if (out) return out;
  }
  return '';
}

/** What a writer said, as it holds; else what the local rule keeps of it (two sentences, as it was asked): a text, or undefined with nothing left. */
export function mendGlance(said: unknown, words: string[] = [], lang: WorldLanguage = DEFAULT_LANGUAGE): string | undefined {
  if (typeof said !== 'string' || !said.trim()) return undefined;
  return glanceFault(said, words, lang) ? trimGlance(said, lang, GLANCE.sentences) || undefined : said.trim();
}

/** The label is read at every frame: what each text gives is kept. */
const kept = new Map<string, string>();
const KEPT = 4000;
function once(key: string, make: () => string): string {
  let v = kept.get(key);
  if (v === undefined) {
    if (kept.size >= KEPT) kept.clear();
    kept.set(key, (v = make()));
  }
  return v;
}

/** What one sees of what the world says so of: its glance, else what the local rule takes from its description; empty with neither. */
export function glanceOf(o: { glance?: unknown; description?: unknown } | undefined, lang: WorldLanguage = DEFAULT_LANGUAGE): string {
  const said = typeof o?.glance === 'string' ? o.glance : '';
  const mine = said && once(`g|${lang}|${said}`, () => mendGlance(said, [], lang) ?? '');
  if (mine) return mine;
  const text = typeof o?.description === 'string' ? o.description : '';
  return text && once(`d|${lang}|${text}`, () => trimGlance(text, lang));
}

/**
 * What one sees of an individual: their glance; before it, the detail the Narrator gave of how they look, by the local rule (their `look` is a person's
 * and not the Sculptor's text, which is their kind's); with neither, what one sees of their kind.
 */
export function glanceOfPerson(p: { glance?: unknown; look?: unknown }, kind: { glance?: unknown; description?: unknown } | undefined, lang: WorldLanguage = DEFAULT_LANGUAGE): string {
  return glanceOf({ glance: p.glance, description: p.look }, lang) || glanceOf(kind, lang);
}

/** What a client reads of somebody (rule 8f): `Kernel.personShown` makes it, `readPersonShown` reads it from the wire without trusting it. */
export interface PersonShown {
  name: string;
  job?: string;
  glance?: string;
  /** What they are doing, the sentence already made. */
  doing?: string;
}

const PERSON_TEXTS = [['name', 60], ['job', 60], ['glance', GLANCE.chars], ['doing', 120]] as const;

/** Those four texts and nothing else, each a line within its size; undefined without a name. */
export function readPersonShown(raw: unknown): PersonShown | undefined {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const [k, most] of PERSON_TEXTS) if (typeof o[k] === 'string' && o[k]) out[k] = (o[k] as string).slice(0, most);
  return out.name ? (out as unknown as PersonShown) : undefined;
}

/** A text the Narrator wrote to be read, without the sentences that speak of how a thing is drawn (`text.examine`): as it is when none is left. */
export function readable(text: string, lang: WorldLanguage = DEFAULT_LANGUAGE): string {
  if (!craftBreak(text, lang, false)) return text;
  return sentencesOf(text).filter((s) => !craftBreak(s, lang, false)).join(' ') || text;
}
