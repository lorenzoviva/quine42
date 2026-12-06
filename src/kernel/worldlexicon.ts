// The world's own lexicon for non-Earth worlds (ADR-0360): in worlds that are not Earth (the void, other planets, invented settings),
// food, plants, animals and biological materials carry names of the world rather than plain terrestrial ones («cesta di bacche lunn»,
// «sworkak (pesce di Brina)» instead of «cesta di limoni», «pesce»); on Earth-like worlds (neapolis, medieval, western, pirates…)
// common names stay as they are.
//
// `world/lexicon.md` stays the seed's shared lexicon (ADR-0075, never rewritten by the Council so seed updates still arrive); the words
// this universe coins live in `world/lexicon.json`, each with its kind and a one-line note of what it is — never repeated as a glossary
// inside the world (glossaryBreak checks them too). Pure: no kernel, no I/O.

import { cleanText } from './cleantext';
import { metaBreak } from './fourthwall';
import { internalFields } from './internalNames';
import { DEFAULT_LANGUAGE, type WorldLanguage } from './language';
import { DEFAULT_NATURE, repairNature, type WorldNature } from './nature';
import { themeOfText } from './themes';
import { callCost } from './coefficients';
import type { DecisionQuestion } from './ai/decisions';
import type { FileMap, ItemDef } from './types';

/** The universe's own lexicon of world things (food, plants, animals, biological materials). */
export const WORLD_LEXICON_FILE = 'world/lexicon.json';

/** What a word of the world's lexicon names (a closed axis, in English: ADR-0153). */
export const WORLD_WORD_KINDS = ['food', 'plant', 'animal', 'material'] as const;
export type WorldWordKind = (typeof WORLD_WORD_KINDS)[number];

/** Limits of `world/lexicon.json`. */
export const WORLD_LEXICON_LIMITS = { word: 40, note: 160, entries: 120 } as const;

/** How many items a batch of `library.renameItems` renames at a time, and how many a closed decision checks at once. */
export const RENAME_BATCH = 12;
export const EARTH_DECISION_MAX = 24;

/** A word coined for a non-Earth world, kept in `world/lexicon.json`. */
export interface WorldWord {
  /** The word or short expression in the language of the world (e.g. «bacche lunn», «sworkak»). */
  word: string;
  /** The domain it belongs to. */
  kind: WorldWordKind;
  /** Once, briefly, what it is (for the Council's lexicon, never repeated as a glossary inside the world). */
  note: string;
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isKind = (v: unknown): v is WorldWordKind => typeof v === 'string' && (WORLD_WORD_KINDS as readonly string[]).includes(v);

/** Lowercase, without accents or punctuation, spaces collapsed. */
export function normLex(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hasPhrase = (haystackNorm: string, needleNorm: string): boolean =>
  !!needleNorm && new RegExp(`(?:^| )${escapeRe(needleNorm)}(?:$| )`).test(haystackNorm);

// --- Reading, writing and validating `world/lexicon.json` ---------------------------------------------------------------------------

function readWord(raw: unknown): WorldWord | undefined {
  if (!isObj(raw) || !isKind(raw.kind)) return undefined;
  const word = cleanText(raw.word, WORLD_LEXICON_LIMITS.word, 'la parola');
  const note = cleanText(raw.note, WORLD_LEXICON_LIMITS.note, 'la nota');
  if (!('text' in word) || !('text' in note) || !/\p{L}/u.test(word.text)) return undefined;
  return { word: word.text, kind: raw.kind, note: note.text };
}

/** Reads `world/lexicon.json` without trusting it: malformed or duplicate entries are skipped. */
export function readWorldLexicon(files: FileMap): WorldWord[] {
  const src = files[WORLD_LEXICON_FILE];
  if (!src) return [];
  let raw: unknown;
  try {
    raw = JSON.parse(src);
  } catch {
    return [];
  }
  const list = isObj(raw) && Array.isArray(raw.words) ? raw.words : [];
  const out: WorldWord[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    if (out.length >= WORLD_LEXICON_LIMITS.entries) break;
    const w = readWord(item);
    if (!w) continue;
    const key = normLex(w.word);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(w);
  }
  return out;
}

/** Serializes `world/lexicon.json`. */
export function writeWorldLexicon(words: readonly WorldWord[]): string {
  return (
    JSON.stringify(
      { words: words.slice(0, WORLD_LEXICON_LIMITS.entries).map((w) => ({ word: w.word, kind: w.kind, note: w.note })) },
      null,
      2,
    ) + '\n'
  );
}

/** Merges new validated words into the existing lexicon without duplicating normalized words. */
export function mergeWorldLexicon(existing: readonly WorldWord[], added: readonly WorldWord[]): WorldWord[] {
  const out = [...existing];
  const seen = new Set(existing.map((w) => normLex(w.word)));
  for (const w of added) {
    if (out.length >= WORLD_LEXICON_LIMITS.entries) break;
    const key = normLex(w.word);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(w);
  }
  return out;
}

/** Formats the world's own words as a subsection of `lexiconSummary` (for the Narrator, Actor and Arbiter). */
export function formatWorldLexicon(words: readonly WorldWord[]): string {
  if (!words.length) return '';
  return `### Words of this world (food, plants, animals, materials)\n${words.map((w) => `- **${w.word}** (${w.kind}): ${w.note}`).join('\n')}`;
}

/** Validates a draft of new world words proposed by the Narrator (rule 2): clean text, valid kind, inside fourth wall, not redefining the seed lexicon, not a bare Earth word. */
export function worldLexiconErrors(
  draft: readonly unknown[],
  existing: readonly WorldWord[],
  seedWords: readonly string[],
  lang: WorldLanguage = DEFAULT_LANGUAGE,
): { kept: WorldWord[]; errors: string[] } {
  const kept: WorldWord[] = [];
  const errors: string[] = [];
  const taken = new Set(existing.map((w) => normLex(w.word)));
  const seed = new Set(seedWords.map(normLex).filter(Boolean));
  const allForbidden = [...seedWords, ...existing.map((w) => w.word)];
  for (const raw of draft) {
    const o = isObj(raw) ? raw : {};
    const label = typeof o.word === 'string' && o.word.trim() ? `«${o.word.trim().slice(0, WORLD_LEXICON_LIMITS.word)}»` : 'una parola';
    const word = cleanText(o.word, WORLD_LEXICON_LIMITS.word, 'la parola');
    if ('error' in word) {
      errors.push(`${label}: ${word.error}`);
      continue;
    }
    if (!/\p{L}/u.test(word.text) || word.text.length < 2) {
      errors.push(`${label}: troppo corta o senza lettere`);
      continue;
    }
    if (!isKind(o.kind)) {
      errors.push(`${label}: kind «${String(o.kind)}» non è fra ${WORLD_WORD_KINDS.join(', ')}`);
      continue;
    }
    const note = cleanText(o.note, WORLD_LEXICON_LIMITS.note, 'la nota');
    if ('error' in note) {
      errors.push(`${label}: ${note.error}`);
      continue;
    }
    const key = normLex(word.text);
    if (!key) continue;
    if (seed.has(key)) {
      errors.push(`${label}: è già nel lessico comune, non si ridefinisce`);
      continue;
    }
    if (taken.has(key)) continue;
    const broken = metaBreak(word.text, allForbidden, lang) ?? metaBreak(note.text, allForbidden, lang);
    if (broken) {
      errors.push(`${label}: rompe la quarta parete o spiega il lessico («${broken}»)`);
      continue;
    }
    if (isBareEarthWord(word.text)) {
      errors.push(`${label}: è una parola terrestre comune, non del lessico del mondo`);
      continue;
    }
    taken.add(key);
    kept.push({ word: word.text, kind: o.kind, note: note.text });
  }
  return { kept, errors };
}

/** Validates the full text of `world/lexicon.json` for `Validator.validateFile`. */
export function worldLexiconFileErrors(content: string): string[] {
  let raw: unknown;
  try {
    raw = JSON.parse(content);
  } catch (e) {
    return [`${WORLD_LEXICON_FILE}: JSON non valido (${(e as Error).message})`];
  }
  if (!isObj(raw) || !Array.isArray(raw.words)) return [`${WORLD_LEXICON_FILE}: serve { "words": [...] }`];
  if (raw.words.length > WORLD_LEXICON_LIMITS.entries) return [`${WORLD_LEXICON_FILE}: al più ${WORLD_LEXICON_LIMITS.entries} parole`];
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const item of raw.words) {
    const o = isObj(item) ? item : {};
    const label = typeof o.word === 'string' && o.word.trim() ? `«${o.word.trim().slice(0, WORLD_LEXICON_LIMITS.word)}»` : 'una parola';
    const word = cleanText(o.word, WORLD_LEXICON_LIMITS.word, 'la parola');
    if ('error' in word) errors.push(`${WORLD_LEXICON_FILE}: ${label}: ${word.error}`);
    else {
      const k = normLex(word.text);
      if (!k || !/\p{L}/u.test(word.text)) errors.push(`${WORLD_LEXICON_FILE}: ${label}: senza lettere`);
      else if (seen.has(k)) errors.push(`${WORLD_LEXICON_FILE}: ${label}: duplicata`);
      else seen.add(k);
    }
    if (!isKind(o.kind)) errors.push(`${WORLD_LEXICON_FILE}: ${label}: kind non valido`);
    const note = cleanText(o.note, WORLD_LEXICON_LIMITS.note, 'la nota');
    if ('error' in note) errors.push(`${WORLD_LEXICON_FILE}: ${label}: ${note.error}`);
    if (errors.length >= 8) break;
  }
  return errors;
}

// --- Detecting non-Earth worlds (nature, bible, theme) ------------------------------------------------------------------------------

/** Explicit off-Earth / space / alien / invented-world markers in a bible or theme (IT and EN). */
const NON_EARTH_TEXT_RE = new RegExp(
  [
    String.raw`\b(?:esopianet\w*|exoplanet\w*|asteroid[ei]|asteroids?)\b`,
    String.raw`\b(?:stazion[ei] (?:spazial\w*|orbital\w*)|space stations?|orbital stations?)\b`,
    String.raw`\b(?:coloni[ae] (?:spazial\w*|orbital\w*|planetari\w*|stellar\w*)|space colon(?:y|ies)|off-?world)\b`,
    String.raw`\b(?:nel vuoto tra le stelle|tra le stelle|nello spazio profondo|among the stars|deep space)\b`,
    String.raw`\b(?:mond[oi]|fauna|flora|speci[ei]|ecosistem\w*|creatur\w*|pianet\w*) alien\w*\b`,
    String.raw`\balien (?:world|planet|flora|fauna|species|ecosystem|biosphere)\b`,
    String.raw`\b(?:extraterrestr\w*|altri mondi|un altro mondo|mondi lontani|otherworld\w*)\b`,
    String.raw`\b(?:lun[ae] (?:ghiacciat\w*|abitat\w*|minerari\w*|orbital\w*)|frozen moons?|ice moons?)\b`,
    String.raw`\b(?:sistema stellare|galassi\w*|nebulos\w*|star system|galax(?:y|ies))\b`,
    String.raw`\b(?:pianet[ai] (?:lontan\w*|ghiacciat\w*|aridi?|oceanic\w*|sconosciut\w*|estern\w*|di frontiera|di [A-Z])|frontier worlds?)\b`,
    String.raw`\b(?:isole fluttuanti|continenti? fluttuant\w*|mondo di cristallo|mondo di silicio|floating islands?)\b`,
    String.raw`\b(?:oltre la terra|lontano dalla terra|fuori dalla terra|far from earth|beyond earth)\b`,
  ].join('|'),
  'iu',
);

/** Whether a world's nature itself says it is not Earth (void, starry sky, oxygen/airless, planets, non-Earth gravity). */
export function nonEarthNature(n: Partial<WorldNature> | undefined): string | undefined {
  if (!n) return undefined;
  const reasons: string[] = [];
  if (n.geography === 'void') reasons.push('vuoto');
  if (n.sky === 'stars') reasons.push('stelle');
  if (n.oxygen) reasons.push('ossigeno');
  if (Array.isArray(n.planets) && n.planets.length > 0) reasons.push(`${n.planets.length} pianeti`);
  if (typeof n.gravity === 'number' && Number.isFinite(n.gravity) && n.gravity !== DEFAULT_NATURE.gravity) reasons.push(`gravità ${n.gravity}×`);
  return reasons.length ? `natura (${reasons.join(', ')})` : undefined;
}

/** Whether a bible or theme text describes a non-Earth / off-world / alien setting. */
export function nonEarthText(text: string | undefined): string | undefined {
  if (!text) return undefined;
  const m = NON_EARTH_TEXT_RE.exec(text);
  return m ? m[0] : undefined;
}

export interface WorldOrigin {
  nonEarth: boolean;
  reason?: string;
}

/**
 * Whether this universe is not Earth (ADR-0360): checked from `universe.json → nature`, `world/bible.json`, `prompts/theme.md`,
 * and any existing `world/lexicon.json`. Earth presets (`neapolis`, medieval, steampunk, western, pirates) stay Earth unless
 * their nature or bible explicitly places them off Earth; `futuristico` (`sidera`) follows its bible; `space` (`astra`) is always non-Earth.
 */
export function worldOrigin(files: FileMap): WorldOrigin {
  try {
    const raw = internalFields('config', JSON.parse(files['universe.json'] ?? '{}'));
    const nature = repairNature(raw.nature);
    const byNature = nonEarthNature(nature);
    if (byNature) return { nonEarth: true, reason: byNature };
  } catch {
    /* invalid universe.json falls through to bible/theme */
  }
  if (readWorldLexicon(files).length > 0) return { nonEarth: true, reason: 'lessico del mondo' };
  const theme = files['prompts/theme.md'];
  const preset = theme ? themeOfText(theme) : undefined;
  if (preset?.id === 'space') return { nonEarth: true, reason: 'tema spazio' };
  let bibleText = '';
  try {
    const b = internalFields('bible', JSON.parse(files['world/bible.json'] ?? 'null'));
    if (b && typeof b === 'object') {
      const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
      bibleText = [b.title, b.tone, b.summary, b.history, ...strs(b.places), ...strs(b.facts)].filter((x): x is string => typeof x === 'string').join('\n');
    }
  } catch {
    /* no valid bible yet */
  }
  const byBible = nonEarthText(bibleText);
  if (byBible) return { nonEarth: true, reason: `bibbia («${byBible}»)` };
  // Before Genesis writes a bible (or for a custom theme), inspect the theme itself if it is not one of the Earth presets.
  if (!preset && theme) {
    const byTheme = nonEarthText(theme);
    if (byTheme) return { nonEarth: true, reason: `tema («${byTheme}»)` };
  }
  return { nonEarth: false };
}

/** Proper names of places/planets/regions in the world that may qualify generic biological names (e.g. «pesce di Brina»). */
export function worldProperNames(files: FileMap): string[] {
  const out: string[] = [];
  const push = (v: unknown) => {
    if (typeof v === 'string' && v.trim().length >= 3) out.push(v.trim());
  };
  try {
    const cfg = internalFields('config', JSON.parse(files['universe.json'] ?? '{}'));
    const nature = repairNature(cfg.nature);
    for (const p of nature.planets ?? []) push(p.name);
  } catch {
    /* ignore */
  }
  try {
    const atlas = internalFields('atlas', JSON.parse(files['world/atlas.json'] ?? '{}'));
    for (const r of Array.isArray(atlas?.regions) ? atlas.regions : []) push(r?.name);
  } catch {
    /* ignore */
  }
  try {
    const b = internalFields('bible', JSON.parse(files['world/bible.json'] ?? 'null'));
    if (b && typeof b === 'object') {
      for (const line of Array.isArray(b.places) ? b.places : []) {
        if (typeof line === 'string') push(line.split(/\s*[—–:-]\s*/)[0]);
      }
    }
  } catch {
    /* ignore */
  }
  return [...new Set(out)];
}

// --- Checking common Earth names in non-Earth worlds (validator floor + closed decision) --------------------------------------------

/**
 * Unmistakable terrestrial species, cultivars, regional drinks/cheeses/meats and biological fibers (IT & EN).
 * Always flagged outside parentheses in a non-Earth world unless part of an exact world lexicon entry.
 */
const EARTH_SPECIES_WORDS: readonly string[] = [
  // Italian fruits, nuts, vegetables, crops, spices
  'limone', 'limoni', 'arancia', 'arance', 'mela', 'mele', 'pera', 'pere', 'banana', 'banane',
  'uva', 'fragola', 'fragole', 'ciliegia', 'ciliegie', 'prugna', 'prugne', 'albicocca', 'albicocche',
  'fico', 'fichi', 'castagna', 'castagne', 'noce', 'noci', 'nocciola', 'nocciole', 'mandorla', 'mandorle',
  'oliva', 'olive', 'melograno', 'melone', 'anguria', 'ananas', 'mango', 'mandarino', 'mandarini', 'pompelmo',
  'pomodoro', 'pomodori', 'patata', 'patate', 'carota', 'carote', 'cipolla', 'cipolle', 'aglio',
  'cavolo', 'cavoli', 'lattuga', 'spinaci', 'zucca', 'zucche', 'zucchina', 'zucchine', 'melanzana', 'melanzane',
  'peperone', 'peperoni', 'fagiolo', 'fagioli', 'pisello', 'piselli', 'ceci', 'lenticchie',
  'grano', 'frumento', 'farro', 'orzo', 'mais', 'riso', 'avena', 'segale',
  'caffe', 'cacao', 'cioccolato', 'vaniglia', 'cannella', 'zafferano',
  // Italian Earth drinks, dairy, cured meats
  'vino', 'sidro', 'rum', 'whisky', 'grappa', 'ricotta', 'parmigiano', 'mozzarella', 'pecorino',
  'prosciutto', 'salame', 'salsiccia', 'pancetta', 'bistecca', 'focaccia', 'pizza',
  // Italian Earth livestock, poultry, wildlife, fish species
  'pollo', 'polli', 'gallina', 'galline', 'tacchino', 'anatra', 'anatre', 'oca', 'oche',
  'mucca', 'mucche', 'vacca', 'vacche', 'vitello', 'maiale', 'maiali', 'porco', 'cinghiale', 'manzo',
  'pecora', 'pecore', 'agnello', 'capra', 'capre', 'cavallo', 'cavalli', 'mulo', 'asino',
  'coniglio', 'lepre', 'cervo', 'lupo', 'orso', 'volpe',
  'trota', 'trote', 'salmone', 'tonno', 'merluzzo', 'aringa', 'aringhe', 'sardina', 'sardine',
  'acciuga', 'acciughe', 'sgombro', 'gambero', 'gamberi', 'granchio', 'granchi', 'calamaro', 'polpo', 'ostrica', 'ostriche', 'cozza', 'cozze',
  // Italian Earth trees, herbs, natural fibers
  'quercia', 'pino', 'abete', 'betulla', 'castagno', 'faggio', 'olmo', 'salice', 'cipresso', 'ulivo', 'palma', 'bambu',
  'rovo', 'rovi', 'camomilla', 'menta', 'basilico', 'rosmarino', 'salvia', 'timo', 'origano', 'prezzemolo', 'calendula', 'lavanda', 'ortica',
  'lino', 'canapa', 'iuta', 'cotone', 'lana', 'seta', 'sughero', 'paglia',
  // English equivalents
  'lemon', 'lemons', 'orange', 'oranges', 'apple', 'apples', 'pear', 'pears', 'banana', 'bananas',
  'grape', 'grapes', 'strawberry', 'strawberries', 'cherry', 'cherries', 'plum', 'plums', 'fig', 'figs',
  'chestnut', 'chestnuts', 'walnut', 'walnuts', 'almond', 'almonds', 'olive', 'olives',
  'tomato', 'tomatoes', 'potato', 'potatoes', 'carrot', 'carrots', 'onion', 'onions', 'garlic',
  'cabbage', 'lettuce', 'pumpkin', 'wheat', 'barley', 'corn', 'rice', 'oats', 'rye',
  'coffee', 'cocoa', 'chocolate', 'vanilla', 'cinnamon', 'saffron',
  'wine', 'cider', 'whiskey', 'ham', 'sausage', 'bacon', 'steak',
  'chicken', 'turkey', 'duck', 'goose', 'cow', 'beef', 'pork', 'mutton', 'lamb', 'goat', 'sheep', 'horse', 'rabbit', 'deer',
  'trout', 'salmon', 'tuna', 'cod', 'herring', 'sardine', 'shrimp', 'crab', 'squid', 'octopus', 'oyster',
  'oak', 'pine', 'birch', 'beech', 'willow', 'palm', 'bamboo', 'chamomile', 'mint', 'basil', 'rosemary', 'thyme', 'lavender',
  'linen', 'hemp', 'jute', 'cotton', 'wool', 'silk', 'straw',
];

/**
 * Generic biological / food terms (IT & EN): flagged ONLY when they stand without any world lexicon word or world proper name
 * (e.g. «Pesce», «Carne secca», «Erba medica», «Pagnotta» are flagged; «Sworkak (pesce di Brina)», «Cesta di bacche lunn», «Erbe di Aldora» pass).
 */
const GENERIC_BIO_WORDS: readonly string[] = [
  'pesce', 'pesci', 'carne', 'frutta', 'frutto', 'frutti', 'verdura', 'verdure', 'ortaggio', 'ortaggi',
  'bacca', 'bacche', 'erba', 'erbe', 'fungo', 'funghi', 'pane', 'pagnotta', 'formaggio', 'formaggi',
  'zuppa', 'tisana', 'infuso', 'miele', 'latte', 'burro', 'birra', 'cuoio', 'pelle',
  'fish', 'meat', 'fruit', 'fruits', 'vegetable', 'vegetables', 'berry', 'berries', 'herb', 'herbs',
  'mushroom', 'mushrooms', 'bread', 'loaf', 'cheese', 'soup', 'honey', 'milk', 'butter', 'beer', 'leather',
];

const EARTH_SPECIES_SET = new Set(EARTH_SPECIES_WORDS);
const GENERIC_BIO_SET = new Set(GENERIC_BIO_WORDS);

const LEX_STOP = new Set([
  'il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'uno', 'una', 'di', 'del', 'dello', 'della', 'dei', 'degli', 'delle',
  'da', 'dal', 'dalla', 'in', 'con', 'su', 'per', 'al', 'alla', 'ai', 'alle', 'secco', 'secca', 'secchi', 'secche',
  'fresco', 'fresca', 'freschi', 'fresche', 'rosso', 'rossa', 'verde', 'bianco', 'nero', 'selvatico', 'selvatica',
  'selvatici', 'selvatiche', 'medica', 'medico', 'comune', 'cesta', 'cassetta', 'sacco', 'sacchetto', 'fiasco',
  'bottiglia', 'ciotola', 'vasetto', 'forma', 'pezza', 'fune', 'corda', 'benda', 'mazzetto', 'the', 'of', 'dry', 'fresh', 'wild',
]);

/** Whether a candidate lexicon word is just a plain Earth word with no coined term (rejected by `worldLexiconErrors`). */
function isBareEarthWord(word: string): boolean {
  const tokens = normLex(word).split(' ').filter(Boolean);
  if (!tokens.length) return true;
  const content = tokens.filter((t) => !LEX_STOP.has(t));
  if (!content.length) return true;
  return content.every((t) => EARTH_SPECIES_SET.has(t) || GENERIC_BIO_SET.has(t));
}

/** Distinctive tokens of a world lexicon (the full normalized phrase plus any coined token ≥ 3 chars). */
function lexiconMatchers(words: readonly WorldWord[]): { phrases: string[]; tokens: Set<string> } {
  const phrases: string[] = [];
  const tokens = new Set<string>();
  for (const w of words) {
    const p = normLex(w.word);
    if (!p) continue;
    phrases.push(p);
    for (const t of p.split(' ')) {
      if (t.length >= 3 && !LEX_STOP.has(t) && !EARTH_SPECIES_SET.has(t) && !GENERIC_BIO_SET.has(t)) tokens.add(t);
    }
  }
  phrases.sort((a, b) => b.length - a.length);
  return { phrases, tokens };
}

export interface EarthCheckContext {
  /** Words already in `world/lexicon.json` plus any valid words newly proposed in the same answer. */
  lexicon: readonly WorldWord[];
  /** Proper names of the world (planets, atlas regions, bible places) that may qualify generic biological names. */
  properNames?: readonly string[];
}

export interface EarthNameIssue {
  id?: string;
  name: string;
  term: string;
  reason: string;
}

/**
 * Checks a single item name against the terrestrial-name rule for a non-Earth world:
 * - Specific Earth species (`EARTH_SPECIES_WORDS`) outside parentheses are flagged unless covered by an exact world lexicon phrase.
 * - Generic biological words (`GENERIC_BIO_WORDS`) are flagged when unqualified by any world lexicon word or world proper name.
 * Returns undefined when the name fits a non-Earth world (universal tools, oxygen gear, world-lexicon names, «Sworkak (pesce di Brina)»).
 */
export function earthNameIssue(item: Pick<ItemDef, 'name'> & { id?: string }, ctx: EarthCheckContext): EarthNameIssue | undefined {
  const name = String(item.name ?? '').trim();
  if (!name) return undefined;
  const fullNorm = normLex(name);
  const outsideRaw = name.replace(/\([^)]*\)/g, ' ');
  let outsideNorm = normLex(outsideRaw);
  const { phrases, tokens: lexTokens } = lexiconMatchers(ctx.lexicon);
  let hasWorldWord = false;
  for (const p of phrases) {
    if (hasPhrase(fullNorm, p)) {
      hasWorldWord = true;
      outsideNorm = normLex(outsideNorm.replace(new RegExp(`(?:^| )${escapeRe(p)}(?=$| )`, 'g'), ' '));
    }
  }
  const fullTokens = fullNorm.split(' ').filter(Boolean);
  if (!hasWorldWord && fullTokens.some((t) => lexTokens.has(t))) hasWorldWord = true;

  const propers = (ctx.properNames ?? []).map(normLex).filter((p) => p.length >= 3);
  const hasProper = propers.some((p) => hasPhrase(fullNorm, p));

  const outsideTokens = outsideNorm.split(' ').filter(Boolean);
  for (const t of outsideTokens) {
    if (EARTH_SPECIES_SET.has(t)) {
      return {
        ...(item.id ? { id: item.id } : {}),
        name,
        term: t,
        reason: `«${name}» usa il nome terrestre «${t}»: usa una parola del lessico del mondo o coniane una nuova in "lexicon"`,
      };
    }
  }
  if (!hasWorldWord && !hasProper) {
    for (const t of outsideTokens) {
      if (GENERIC_BIO_SET.has(t)) {
        return {
          ...(item.id ? { id: item.id } : {}),
          name,
          term: t,
          reason: `«${name}» usa il nome generico terrestre «${t}» senza parole del lessico del mondo`,
        };
      }
    }
  }
  return undefined;
}

/** Deterministic validator check over a list of items in a non-Earth world. */
export function earthNameIssues(items: ReadonlyArray<Pick<ItemDef, 'name'> & { id?: string }>, ctx: EarthCheckContext): EarthNameIssue[] {
  const out: EarthNameIssue[] = [];
  for (const it of items) {
    const hit = earthNameIssue(it, ctx);
    if (hit) out.push(hit);
  }
  return out;
}

/** Categories whose names are candidates for the Jev closed decision `items.earthNames` after the local rule passes. */
const BIO_CATEGORIES: ReadonlySet<string> = new Set(['food', 'drink', 'medicine', 'material', 'container', 'clothing']);

/**
 * Builds the state, atomic Noul questions and local-rule floor for the closed decision `items.earthNames` (ADR-0157, ADR-0360):
 * only items not already caught by the local rule, capped at `EARTH_DECISION_MAX` so the body stays small.
 */
export function earthNamesDecision(
  items: ReadonlyArray<{ name: string; category?: string; description?: string }>,
  worldHead: string,
  lexicon: readonly WorldWord[],
): { candidates: Array<{ key: string; name: string }>; state: Record<string, unknown>; questions: Record<string, DecisionQuestion>; rule: Record<string, boolean> } {
  const picked = items.filter((it) => !it.category || BIO_CATEGORIES.has(it.category)).slice(0, EARTH_DECISION_MAX);
  const candidates = picked.map((it, i) => ({ key: `i${i}`, name: it.name }));
  const questions: Record<string, DecisionQuestion> = {};
  const rule: Record<string, boolean> = {};
  for (let i = 0; i < picked.length; i++) {
    const it = picked[i]!;
    const key = `i${i}`;
    questions[key] = {
      type: 'noul',
      instructions: `In this non-Earth world, does the item "${it.name}" (${it.category ?? 'misc'}: ${String(it.description ?? '').slice(0, 100)}) use an ordinary terrestrial food, plant, animal or organic material name instead of a name belonging to this world?`,
      criteria: {
        true: 'Ordinary Earth species or plain terrestrial food/plant/animal/organic material out of place off Earth (e.g. lemons, apples, trout, hemp, wine, plain fish).',
        false: 'Uses a coined word of the world lexicon, a planet or region name, or is a universal tool, suit, oxygen tank, lamp, container or mineral/metal/synthetic item.',
      },
    };
    rule[key] = false;
  }
  const state = {
    world: worldHead.slice(0, 500),
    lexicon: lexicon.slice(0, 40).map((w) => `${w.word} (${w.kind}): ${w.note}`),
    items: picked.map((it, i) => ({ key: `i${i}`, name: it.name, category: it.category ?? 'misc', description: String(it.description ?? '').slice(0, 120) })),
  };
  return { candidates, state, questions, rule };
}

// --- Prompts and cost estimation ----------------------------------------------------------------------------------------------------

/** Prompt rule appended to Narrator item tasks in non-Earth worlds. */
export function worldLexiconRule(existing: readonly WorldWord[], properNames: readonly string[] = []): string {
  const known = existing.length ? `Words already in this world's lexicon (reuse them wherever they fit): ${existing.map((w) => `${w.word} (${w.kind}: ${w.note})`).join('; ')}.` : 'This world has no coined words for flora, fauna, food or organic materials yet: coin vivid, believable ones.';
  const places = properNames.length ? `Planets and places of this world you may reference: ${properNames.slice(0, 16).join(', ')}.` : '';
  return [
    'NON-EARTH WORLD — NAMES IN THE WORLD LEXICON: this world is NOT Earth. Never give foods, drinks, plants, herbs, animals, fish or organic materials plain terrestrial names (never "limoni", "mele", "pesce", "vino", "ricotta", "canapa", "castagne", "quercia", "camomilla", "lino").',
    'Name them with words of this world’s lexicon or coin original ones with imagination (e.g. «Cesta di bacche lunn», «Sworkak (pesce di Brina)», «Cima di fibra krel», «Fiasca di infuso vesh»).',
    'Universal tools, suits, oxygen canisters, lamps, containers and minerals/metals keep concrete functional names of this world’s age.',
    'Whenever you coin a new word for food, a plant, an animal or an organic material, add it to "lexicon" with { word, kind, note } (the word and, once, briefly what it is). Never explain a word like a glossary inside item descriptions or dialogue («X significa Y» is forbidden).',
    known,
    places,
  ]
    .filter(Boolean)
    .join('\n');
}

/** Estimated USD cost and call count of `npm run genera -- <universo> --rigenera oggetti` for `itemCount` Earth-named items. */
export function estimateRenameCost(itemCount: number, model = 'claude-opus-5-5', date?: string): { batches: number; callsMax: number; usd: number; usdMax: number } {
  const batches = Math.ceil(Math.max(0, itemCount) / RENAME_BATCH);
  if (!batches) return { batches: 0, callsMax: 0, usd: 0, usdMax: 0 };
  const perCall = callCost(model, 'library.renameItems', date);
  const callsMax = batches * 2;
  return { batches, callsMax, usd: batches * perCall, usdMax: callsMax * perCall };
}
