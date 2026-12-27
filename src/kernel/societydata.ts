// The tables of the people of the world (T790, ADR-0425; docs/design/confine-kernel-universo.md § 6.4): words by language, life constants,
// house phases and roles, fork defaults and leanings, routines for individuals without a job program. The data live in the universe's
// `world.society` module (`Manifest.society`); the kernel holds only the schema, the validator (`societyErrors`, K2), the bundled seed
// fallback (`SEED_SOCIETY`), and plain-word matching helpers (never regexes in data).

import seedManifest from '../../universe/modules/world.society/manifest.json';
import { DEFAULT_LANGUAGE, isWorldLanguage, type WorldLanguage } from './language';
import type { ModuleEntry } from './types';

// --- Structural enums (shared with npc/; declared here so societydata.ts is a leaf without cycles) ---

const DAY_PHASES = ['morning', 'day', 'evening', 'night'] as const;
type PhaseId = (typeof DAY_PHASES)[number];
const WHERES = ['home', 'work', 'square', 'about'] as const;
type WhereId = (typeof WHERES)[number];
const ACTIVITIES = ['sleep', 'hoe', 'work', 'cook', 'eat', 'pray', 'trade', 'patrol', 'chat', 'read', 'fish', 'chop_wood', 'graze', 'stroll'] as const;
type ActivityId = (typeof ACTIVITIES)[number];
const TRAITS = ['courage', 'openness', 'greed', 'loyalty', 'faith', 'temper', 'curiosity', 'distrust'] as const;
type TraitId = (typeof TRAITS)[number];
const LIFE_KINDS = ['betrothal', 'wedding', 'birth', 'move', 'trade', 'death', 'bond'] as const;
type LifeKindId = (typeof LIFE_KINDS)[number];
const FORK_WHEN = ['missing', 'blocked', 'full'] as const;
type ForkWhenId = (typeof FORK_WHEN)[number];
const FORK_OPTIONS = ['continue', 'wait', 'go_home', 'give_up', 'ask_neighbour', 'ask_wanderer', 'buy', 'pray'] as const;
type ForkOptionId = (typeof FORK_OPTIONS)[number];
const ONLY_MISSING: ReadonlySet<string> = new Set(['buy', 'ask_neighbour']);

/** Structural graph of the 22 relation kinds: language-independent (who can be what to whom, and its reciprocal). */
export type RelationBetween = 'same' | 'people' | 'all' | 'owner' | 'pet';

export interface RelationGraphEntry {
  readonly id: string;
  readonly back: readonly string[];
  readonly between: RelationBetween;
  readonly loose?: true;
}

export const RELATION_GRAPH: readonly RelationGraphEntry[] = [
  { id: 'parent', back: ['child'], between: 'same' },
  { id: 'child', back: ['parent'], between: 'same' },
  { id: 'sibling', back: ['sibling'], between: 'same' },
  { id: 'spouse', back: ['spouse'], between: 'people' },
  { id: 'betrothed', back: ['betrothed'], between: 'people' },
  { id: 'grandparent', back: ['grandchild_or_nephew'], between: 'people' },
  { id: 'uncle_or_aunt', back: ['grandchild_or_nephew'], between: 'people' },
  { id: 'grandchild_or_nephew', back: ['grandparent', 'uncle_or_aunt'], between: 'people' },
  { id: 'cousin', back: ['cousin'], between: 'people' },
  { id: 'sibling_in_law', back: ['sibling_in_law'], between: 'people' },
  { id: 'parent_in_law', back: ['child_in_law'], between: 'people' },
  { id: 'child_in_law', back: ['parent_in_law'], between: 'people' },
  { id: 'mentor', back: ['apprentice'], between: 'people' },
  { id: 'apprentice', back: ['mentor'], between: 'people' },
  { id: 'owner', back: ['pet', 'servant'], between: 'owner' },
  { id: 'servant', back: ['owner'], between: 'people' },
  { id: 'pet', back: ['owner'], between: 'pet' },
  { id: 'friend', back: ['friend'], between: 'all', loose: true },
  { id: 'rival', back: ['rival'], between: 'all', loose: true },
  { id: 'neighbor', back: ['neighbor'], between: 'all', loose: true },
  { id: 'colleague', back: ['colleague'], between: 'people', loose: true },
  { id: 'acquaintance', back: ['acquaintance'], between: 'all', loose: true },
];

export const RELATION_GRAPH_IDS: readonly string[] = RELATION_GRAPH.map((r) => r.id);

// --- Schema types (`Manifest.society`) ---------------------------------------------------------------

export interface GenderedText {
  m: string;
  f: string;
}

export interface RelationWordEntry {
  m: string;
  f: string;
  n?: string;
  words: string[];
}

export interface ActivityRuleSpec {
  activity: ActivityId;
  stems: string[];
}

export interface SocietyRoutineEntry {
  when: PhaseId;
  does: string;
  fallback?: string;
  where: WhereId;
  activity?: ActivityId;
}

export interface SocietyLifeSpec {
  days: {
    betrothed: number;
    married: number;
    birthGap: number;
    colleagues: number;
    bondGap: number;
  };
  maxChildren: number;
  chance: Record<LifeKindId, number>;
  order: LifeKindId[];
  weights: Record<LifeKindId, number>;
  rivalThreshold: number;
  reflect: {
    lines: number;
    days: number;
    traitStep: number;
    storyMax: number;
    chronicleAfter: number;
  };
}

export interface SocietyVenturePhaseSpec {
  name: string;
  materials: Record<string, number>;
  work: number;
  stage: number;
}

export interface SocietyVentureRoleSpec {
  role: string;
  job: string;
  count: number;
}

export interface SocietyVenturesSpec {
  yearDays: number;
  harvest: {
    day: number;
    days: number;
    minCells: number;
    workPerCell: number;
    maxWork: number;
    roles: SocietyVentureRoleSpec[];
  };
  commonHouse: {
    excessFamilies: number;
    side: number;
  };
  house: {
    smallScale: number;
    phases: SocietyVenturePhaseSpec[];
    roles: SocietyVentureRoleSpec[];
  };
  away: {
    dayShare: number;
    depositCap: number;
  };
}

export interface SocietyForkDefaultSpec {
  when: ForkWhenId;
  options: ForkOptionId[];
}

export interface SocietyForksSpec {
  defaults: SocietyForkDefaultSpec[];
  leaning: Record<ForkOptionId, Partial<Record<TraitId, number>>>;
  minWeight: number;
}

/** Where somebody on their way is going, for the words of `SocietyDoing.ways`. */
export const WAYS = ['home', 'work', 'square', 'bed', 'about'] as const;
export type WayId = (typeof WAYS)[number];

/** What one is seen doing now (T830), in the third person: a gesture they are at, the way they are on, who follows, waits, rides. */
export interface SocietyDoing {
  activities: Record<ActivityId, string>;
  ways: Record<WayId, string>;
  /** The gesture of who talks (`chat`) with nobody beside. */
  alone: string;
  follow: string;
  stay: string;
  aboard: string;
}

export interface SocietyWords {
  activities: ActivityRuleSpec[];
  /** Since 0.2.0 of the module (T830): without them, the seed's of the language. */
  doing?: SocietyDoing;
  /** The words of each kind of animal, by its id (`cat`, `dog`…). */
  animals?: Record<string, string[]>;
  /** How the first word of an action of a thing begins when to do it one sits, or lies (T832); since 0.3.0 of the module, without them the seed's of the language. */
  postures?: Record<'sit' | 'lie', string[]>;
  relations: Record<string, RelationWordEntry>;
  traits: {
    axes: Record<TraitId, [string, string]>;
    very: string;
    about: string;
    strong: string;
    weak: string;
  };
  names: {
    filler: string[];
    titleParticles: string[];
    tradeArticles: string[];
    pool: {
      person: { female: string[]; male: string[] };
      animal: { female: string[]; male: string[] };
    };
    gender: {
      maleExceptions: string[];
      femaleNameEnds: string[];
      maleNameEnds: string[];
      femaleJobEnds: string[];
      maleJobEnds: string[];
      femaleTradeEnd: string;
      tradeStemVowels: string[];
    };
  };
  life: {
    stages: {
      child: string[];
      old: string[];
      oldWords: string[];
      jobless: string[];
      young: string[];
      workChild: string[];
    };
    newborn: {
      job: GenderedText;
      age: GenderedText;
      look: string;
      persona: GenderedText;
      wandererJob: string;
      wandererAge: string;
      wandererPersona: GenderedText;
      wandererMemory: GenderedText;
      wandererMessage: GenderedText;
    };
    events: {
      betrothal: string;
      wedding: string;
      birth: GenderedText;
      move: GenderedText;
      movePlace: string;
      tradeFound: string;
      tradeChanged: string;
      death: GenderedText;
      bondFriend: string;
      bondRival: string;
    };
    chronicle: {
      betrothal: GenderedText;
      wedding: string;
      birthSelf: GenderedText;
      birthPlace: string;
      birthParent: GenderedText;
      moveSelf: GenderedText;
      moveHost: string;
      tradeFound: string;
      tradeChanged: string;
      deathSelf: GenderedText;
      deathOther: string;
      bondFriend: GenderedText;
      bondRival: GenderedText;
    };
  };
  places: {
    beds: string[];
    fields: string[];
    indoorJobs: string[];
  };
  plots: {
    humanVerbs: {
      stems: string[];
      endings: string[];
      words?: string[];
    };
    claims: {
      mine: string[];
      his: string[];
      copula: string[];
      articles: string[];
      of: string[];
    };
  };
  ventures: {
    fallbackTitle: string;
    workerRole: string;
    fallbackPlace: string;
    fallbackConcept: string;
    fallbackHouse: string;
    rebuildTitle: string;
    commonHouseTitle: string;
    harvestTitle: string;
    harvestPhase: string;
    missingDone: string;
    missingNone: string;
    missingHours: string;
    panelDone: string;
    panelPhase: string;
    panelWaiting: string;
    panelHalted: string;
    panelStopped: string;
    panelNobody: string;
    memoryJoin: string;
    memoryDone: string;
    chronicleDone: string;
    memoryBring: string;
  };
  forks: {
    whatFallback: string;
    meanings: Record<ForkOptionId, string>;
    askWandererItem: string;
    askWandererHelp: string;
    askNeighbourItem: string;
    askNeighbourHelp: string;
    situationItem: string;
    situationOther: string;
    chronicleItem: string;
    chronicleOther: string;
  };
  routines: {
    default: SocietyRoutineEntry[];
    child: SocietyRoutineEntry[];
    wandererChild: SocietyRoutineEntry[];
  };
}

export interface SocietySpec {
  life: SocietyLifeSpec;
  ventures: SocietyVenturesSpec;
  forks: SocietyForksSpec;
  words: Partial<Record<WorldLanguage, SocietyWords>>;
}

/** Precomputed, language-resolved view of `SocietySpec` consumed by `src/kernel/npc/`. */
export interface SocietyData {
  readonly spec: SocietySpec;
  readonly language: WorldLanguage;
  readonly life: SocietyLifeSpec;
  readonly ventures: SocietyVenturesSpec;
  readonly forks: SocietyForksSpec;
  readonly words: SocietyWords;
  /** What one is seen doing (T830): the module's words, or the seed's of the language. */
  readonly doing: SocietyDoing;
  /** How the first word of an action begins when to do it one sits, or lies (T832). */
  readonly postures: Readonly<Record<'sit' | 'lie', readonly string[]>>;
  /** Lowercased word of an animal → its kind (`cat`, `dog`…). */
  readonly animalByWord: ReadonlyMap<string, string>;
  /** Lowercased relation word → relation kind id (`RELATION_GRAPH`). */
  readonly relationByWord: ReadonlyMap<string, string>;
  /** All lowercased words of binding relations (not loose). */
  readonly bindingWords: readonly string[];
  /** Lowercased exact human verbs (`stems × endings` + `words`), for `reviewPlot`. */
  readonly humanVerbSet: ReadonlySet<string>;
  /** Lowercased name filler tokens, for `similarNames` and `guessGender`. */
  readonly fillerSet: ReadonlySet<string>;
  /** Lowercased male names ending in a female suffix. */
  readonly maleExceptionSet: ReadonlySet<string>;
  /** Lowercased articles stripped by `normalTrade`. */
  readonly tradeArticleSet: ReadonlySet<string>;
  /** Lowercased whole words indicating old age. */
  readonly oldWordSet: ReadonlySet<string>;
  /** Lowercased female person pool names, for gender inference when only the name is on disk. */
  readonly femalePoolSet: ReadonlySet<string>;
  /** Lowercased male person pool names. */
  readonly malePoolSet: ReadonlySet<string>;
}

// --- Validator (`societyErrors`, K2) -----------------------------------------------------------------

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isNum = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const isInt = (v: unknown, min: number, max: number): v is number => isNum(v, min, max) && Number.isInteger(v);
const REGEX_META = /[\\^$*+?()[\]|{}]/;
const CTRL = /[\r\n\t<>]/;
const SIMPLE_ID = /^[a-z0-9][a-z0-9._-]{0,59}$/;

function checkPlainList(v: unknown, at: string, min: number, max: number, maxLen: number, errs: string[], allowEmpty = false): void {
  if (!Array.isArray(v)) {
    errs.push(`${at}: deve essere un elenco`);
    return;
  }
  if (v.length < min || v.length > max) errs.push(`${at}: da ${min} a ${max} voci (sono ${v.length})`);
  for (const x of v.slice(0, max)) {
    if (typeof x !== 'string' || (!allowEmpty && !x.trim()) || x.length > maxLen || REGEX_META.test(x) || CTRL.test(x)) {
      errs.push(`${at}: voce non valida («${String(x).slice(0, 30)}», mai espressioni regolari)`);
      break;
    }
  }
}

function checkText(v: unknown, at: string, min: number, max: number, errs: string[]): void {
  if (typeof v !== 'string' || v.length < min || v.length > max || CTRL.test(v)) errs.push(`${at}: testo tra ${min} e ${max} caratteri`);
}

function checkGendered(v: unknown, at: string, max: number, errs: string[]): void {
  if (!isObj(v)) {
    errs.push(`${at}: richiede m e f`);
    return;
  }
  checkText(v.m, `${at}.m`, 1, max, errs);
  checkText(v.f, `${at}.f`, 1, max, errs);
}

function checkRoles(v: unknown, at: string, errs: string[]): void {
  if (!Array.isArray(v) || v.length < 1 || v.length > 6) {
    errs.push(`${at}: da 1 a 6 ruoli`);
    return;
  }
  let total = 0;
  for (let i = 0; i < v.length; i++) {
    const r = v[i];
    if (!isObj(r)) {
      errs.push(`${at}[${i}]: oggetto richiesto`);
      continue;
    }
    checkText(r.role, `${at}[${i}].role`, 1, 30, errs);
    if (typeof r.job !== 'string' || !SIMPLE_ID.test(r.job)) errs.push(`${at}[${i}].job: id semplice richiesto`);
    if (!isInt(r.count, 1, 6)) errs.push(`${at}[${i}].count: intero 1..6`);
    else total += r.count;
  }
  if (total > 6) errs.push(`${at}: squadra oltre 6 persone (${total})`);
}

function checkRoutine(v: unknown, at: string, errs: string[]): void {
  if (!Array.isArray(v) || v.length !== 4) {
    errs.push(`${at}: richiede esattamente 4 fasi (${DAY_PHASES.join(', ')})`);
    return;
  }
  const seen = new Set<string>();
  for (let i = 0; i < v.length; i++) {
    const s = v[i];
    if (!isObj(s)) {
      errs.push(`${at}[${i}]: oggetto richiesto`);
      continue;
    }
    if (typeof s.when !== 'string' || !(DAY_PHASES as readonly string[]).includes(s.when) || seen.has(s.when)) errs.push(`${at}[${i}].when: fase non valida o duplicata`);
    else seen.add(s.when);
    checkText(s.does, `${at}[${i}].does`, 1, 80, errs);
    if (s.fallback !== undefined) checkText(s.fallback, `${at}[${i}].fallback`, 1, 80, errs);
    if (typeof s.where !== 'string' || !(WHERES as readonly string[]).includes(s.where)) errs.push(`${at}[${i}].where: posto non valido`);
    if (s.activity !== undefined && (typeof s.activity !== 'string' || !(ACTIVITIES as readonly string[]).includes(s.activity))) errs.push(`${at}[${i}].activity: attività non valida`);
  }
}

function checkWords(raw: unknown, at: string, errs: string[]): void {
  if (!isObj(raw)) {
    errs.push(`${at}: oggetto richiesto`);
    return;
  }
  // activities
  if (!Array.isArray(raw.activities) || raw.activities.length < 1 || raw.activities.length > 20) errs.push(`${at}.activities: da 1 a 20 regole`);
  else {
    for (let i = 0; i < raw.activities.length; i++) {
      const a = raw.activities[i];
      if (!isObj(a)) {
        errs.push(`${at}.activities[${i}]: oggetto richiesto`);
        continue;
      }
      if (typeof a.activity !== 'string' || !(ACTIVITIES as readonly string[]).includes(a.activity)) errs.push(`${at}.activities[${i}].activity: attività non valida`);
      checkPlainList(a.stems, `${at}.activities[${i}].stems`, 1, 30, 30, errs);
    }
  }
  // relations
  if (!isObj(raw.relations)) errs.push(`${at}.relations: oggetto richiesto`);
  else {
    for (const id of RELATION_GRAPH_IDS) {
      const r = raw.relations[id];
      if (!isObj(r)) {
        errs.push(`${at}.relations.${id}: mancante`);
        continue;
      }
      checkText(r.m, `${at}.relations.${id}.m`, 1, 30, errs);
      checkText(r.f, `${at}.relations.${id}.f`, 1, 30, errs);
      if (r.n !== undefined) checkText(r.n, `${at}.relations.${id}.n`, 1, 30, errs);
      checkPlainList(r.words, `${at}.relations.${id}.words`, 1, 24, 30, errs);
    }
  }
  // traits
  if (!isObj(raw.traits) || !isObj(raw.traits.axes)) errs.push(`${at}.traits: axes richiesti`);
  else {
    for (const t of TRAITS) {
      const pair = raw.traits.axes[t];
      if (!Array.isArray(pair) || pair.length !== 2 || typeof pair[0] !== 'string' || typeof pair[1] !== 'string' || !pair[0].trim() || !pair[1].trim() || pair[0].length > 30 || pair[1].length > 30)
        errs.push(`${at}.traits.axes.${t}: coppia di parole [neg, pos] richiesta`);
    }
    checkText(raw.traits.very, `${at}.traits.very`, 0, 30, errs);
    checkText(raw.traits.about, `${at}.traits.about`, 0, 30, errs);
    checkText(raw.traits.strong, `${at}.traits.strong`, 0, 30, errs);
    checkText(raw.traits.weak, `${at}.traits.weak`, 0, 30, errs);
  }
  // names
  if (!isObj(raw.names)) errs.push(`${at}.names: oggetto richiesto`);
  else {
    checkPlainList(raw.names.filler, `${at}.names.filler`, 0, 100, 30, errs);
    checkPlainList(raw.names.titleParticles, `${at}.names.titleParticles`, 0, 40, 20, errs);
    checkPlainList(raw.names.tradeArticles, `${at}.names.tradeArticles`, 0, 40, 20, errs);
    if (!isObj(raw.names.pool) || !isObj(raw.names.pool.person) || !isObj(raw.names.pool.animal)) errs.push(`${at}.names.pool: person e animal richiesti`);
    else {
      checkPlainList(raw.names.pool.person.female, `${at}.names.pool.person.female`, 1, 120, 40, errs);
      checkPlainList(raw.names.pool.person.male, `${at}.names.pool.person.male`, 1, 120, 40, errs);
      checkPlainList(raw.names.pool.animal.female, `${at}.names.pool.animal.female`, 1, 120, 40, errs);
      checkPlainList(raw.names.pool.animal.male, `${at}.names.pool.animal.male`, 1, 120, 40, errs);
    }
    if (!isObj(raw.names.gender)) errs.push(`${at}.names.gender: oggetto richiesto`);
    else {
      checkPlainList(raw.names.gender.maleExceptions, `${at}.names.gender.maleExceptions`, 0, 100, 30, errs);
      checkPlainList(raw.names.gender.femaleNameEnds, `${at}.names.gender.femaleNameEnds`, 0, 20, 12, errs);
      checkPlainList(raw.names.gender.maleNameEnds, `${at}.names.gender.maleNameEnds`, 0, 20, 12, errs);
      checkPlainList(raw.names.gender.femaleJobEnds, `${at}.names.gender.femaleJobEnds`, 0, 30, 20, errs);
      checkPlainList(raw.names.gender.maleJobEnds, `${at}.names.gender.maleJobEnds`, 0, 30, 20, errs);
      checkText(raw.names.gender.femaleTradeEnd, `${at}.names.gender.femaleTradeEnd`, 0, 8, errs);
      checkPlainList(raw.names.gender.tradeStemVowels, `${at}.names.gender.tradeStemVowels`, 0, 12, 4, errs);
    }
  }
  // life words
  if (!isObj(raw.life)) errs.push(`${at}.life: oggetto richiesto`);
  else {
    if (!isObj(raw.life.stages)) errs.push(`${at}.life.stages: oggetto richiesto`);
    else {
      checkPlainList(raw.life.stages.child, `${at}.life.stages.child`, 1, 40, 30, errs);
      checkPlainList(raw.life.stages.old, `${at}.life.stages.old`, 1, 40, 30, errs);
      checkPlainList(raw.life.stages.oldWords, `${at}.life.stages.oldWords`, 0, 20, 30, errs);
      checkPlainList(raw.life.stages.jobless, `${at}.life.stages.jobless`, 1, 40, 40, errs);
      checkPlainList(raw.life.stages.young, `${at}.life.stages.young`, 1, 40, 30, errs);
      checkPlainList(raw.life.stages.workChild, `${at}.life.stages.workChild`, 1, 40, 30, errs);
    }
    if (!isObj(raw.life.newborn)) errs.push(`${at}.life.newborn: oggetto richiesto`);
    else {
      checkGendered(raw.life.newborn.job, `${at}.life.newborn.job`, 30, errs);
      checkGendered(raw.life.newborn.age, `${at}.life.newborn.age`, 30, errs);
      checkText(raw.life.newborn.look, `${at}.life.newborn.look`, 1, 120, errs);
      checkGendered(raw.life.newborn.persona, `${at}.life.newborn.persona`, 260, errs);
      checkText(raw.life.newborn.wandererJob, `${at}.life.newborn.wandererJob`, 1, 30, errs);
      checkText(raw.life.newborn.wandererAge, `${at}.life.newborn.wandererAge`, 1, 30, errs);
      checkGendered(raw.life.newborn.wandererPersona, `${at}.life.newborn.wandererPersona`, 260, errs);
      checkGendered(raw.life.newborn.wandererMemory, `${at}.life.newborn.wandererMemory`, 140, errs);
      checkGendered(raw.life.newborn.wandererMessage, `${at}.life.newborn.wandererMessage`, 100, errs);
    }
    if (!isObj(raw.life.events)) errs.push(`${at}.life.events: oggetto richiesto`);
    else {
      checkText(raw.life.events.betrothal, `${at}.life.events.betrothal`, 1, 160, errs);
      checkText(raw.life.events.wedding, `${at}.life.events.wedding`, 1, 160, errs);
      checkGendered(raw.life.events.birth, `${at}.life.events.birth`, 160, errs);
      checkGendered(raw.life.events.move, `${at}.life.events.move`, 160, errs);
      checkText(raw.life.events.movePlace, `${at}.life.events.movePlace`, 1, 60, errs);
      checkText(raw.life.events.tradeFound, `${at}.life.events.tradeFound`, 1, 160, errs);
      checkText(raw.life.events.tradeChanged, `${at}.life.events.tradeChanged`, 1, 160, errs);
      checkGendered(raw.life.events.death, `${at}.life.events.death`, 160, errs);
      checkText(raw.life.events.bondFriend, `${at}.life.events.bondFriend`, 1, 160, errs);
      checkText(raw.life.events.bondRival, `${at}.life.events.bondRival`, 1, 160, errs);
    }
    if (!isObj(raw.life.chronicle)) errs.push(`${at}.life.chronicle: oggetto richiesto`);
    else {
      checkGendered(raw.life.chronicle.betrothal, `${at}.life.chronicle.betrothal`, 140, errs);
      checkText(raw.life.chronicle.wedding, `${at}.life.chronicle.wedding`, 1, 140, errs);
      checkGendered(raw.life.chronicle.birthSelf, `${at}.life.chronicle.birthSelf`, 100, errs);
      checkText(raw.life.chronicle.birthPlace, `${at}.life.chronicle.birthPlace`, 1, 60, errs);
      checkGendered(raw.life.chronicle.birthParent, `${at}.life.chronicle.birthParent`, 140, errs);
      checkGendered(raw.life.chronicle.moveSelf, `${at}.life.chronicle.moveSelf`, 140, errs);
      checkText(raw.life.chronicle.moveHost, `${at}.life.chronicle.moveHost`, 1, 140, errs);
      checkText(raw.life.chronicle.tradeFound, `${at}.life.chronicle.tradeFound`, 1, 140, errs);
      checkText(raw.life.chronicle.tradeChanged, `${at}.life.chronicle.tradeChanged`, 1, 140, errs);
      checkGendered(raw.life.chronicle.deathSelf, `${at}.life.chronicle.deathSelf`, 140, errs);
      checkText(raw.life.chronicle.deathOther, `${at}.life.chronicle.deathOther`, 1, 140, errs);
      checkGendered(raw.life.chronicle.bondFriend, `${at}.life.chronicle.bondFriend`, 140, errs);
      checkGendered(raw.life.chronicle.bondRival, `${at}.life.chronicle.bondRival`, 140, errs);
    }
  }
  // postures (T832), optional
  if (raw.postures !== undefined) {
    if (!isObj(raw.postures)) errs.push(`${at}.postures: { "sit", "lie" }`);
    else for (const k of ['sit', 'lie'] as const) checkPlainList(raw.postures[k], `${at}.postures.${k}`, 1, 30, 30, errs);
  }
  // places
  if (!isObj(raw.places)) errs.push(`${at}.places: oggetto richiesto`);
  else {
    checkPlainList(raw.places.beds, `${at}.places.beds`, 1, 30, 30, errs);
    checkPlainList(raw.places.fields, `${at}.places.fields`, 1, 30, 30, errs);
    checkPlainList(raw.places.indoorJobs, `${at}.places.indoorJobs`, 1, 50, 30, errs);
  }
  // plots
  if (!isObj(raw.plots)) errs.push(`${at}.plots: oggetto richiesto`);
  else {
    if (!isObj(raw.plots.humanVerbs)) errs.push(`${at}.plots.humanVerbs: oggetto richiesto`);
    else {
      checkPlainList(raw.plots.humanVerbs.stems, `${at}.plots.humanVerbs.stems`, 0, 80, 30, errs);
      checkPlainList(raw.plots.humanVerbs.endings, `${at}.plots.humanVerbs.endings`, 0, 20, 12, errs, true);
      if (raw.plots.humanVerbs.words !== undefined) checkPlainList(raw.plots.humanVerbs.words, `${at}.plots.humanVerbs.words`, 0, 160, 30, errs);
    }
    if (!isObj(raw.plots.claims)) errs.push(`${at}.plots.claims: oggetto richiesto`);
    else {
      checkPlainList(raw.plots.claims.mine, `${at}.plots.claims.mine`, 1, 16, 20, errs);
      checkPlainList(raw.plots.claims.his, `${at}.plots.claims.his`, 1, 16, 20, errs);
      checkPlainList(raw.plots.claims.copula, `${at}.plots.claims.copula`, 1, 16, 20, errs);
      checkPlainList(raw.plots.claims.articles, `${at}.plots.claims.articles`, 1, 16, 20, errs);
      checkPlainList(raw.plots.claims.of, `${at}.plots.claims.of`, 1, 16, 20, errs);
    }
  }
  // ventures words
  if (!isObj(raw.ventures)) errs.push(`${at}.ventures: oggetto richiesto`);
  else {
    for (const k of [
      'fallbackTitle',
      'workerRole',
      'fallbackPlace',
      'fallbackConcept',
      'fallbackHouse',
      'rebuildTitle',
      'commonHouseTitle',
      'harvestTitle',
      'harvestPhase',
      'missingDone',
      'missingNone',
      'missingHours',
      'panelDone',
      'panelPhase',
      'panelWaiting',
      'panelHalted',
      'panelStopped',
      'panelNobody',
      'memoryJoin',
      'memoryDone',
      'chronicleDone',
      'memoryBring',
    ])
      checkText(raw.ventures[k], `${at}.ventures.${k}`, 1, 140, errs);
  }
  // forks words
  if (!isObj(raw.forks)) errs.push(`${at}.forks: oggetto richiesto`);
  else {
    checkText(raw.forks.whatFallback, `${at}.forks.whatFallback`, 1, 60, errs);
    if (!isObj(raw.forks.meanings)) errs.push(`${at}.forks.meanings: oggetto richiesto`);
    else for (const o of FORK_OPTIONS) checkText(raw.forks.meanings[o], `${at}.forks.meanings.${o}`, 1, 160, errs);
    for (const k of ['askWandererItem', 'askWandererHelp', 'askNeighbourItem', 'askNeighbourHelp', 'situationItem', 'situationOther', 'chronicleItem', 'chronicleOther'])
      checkText(raw.forks[k], `${at}.forks.${k}`, 1, 160, errs);
  }
  // what one is seen doing, the kinds of animal (T830)
  if (raw.doing !== undefined) {
    const d = raw.doing;
    if (!isObj(d) || !isObj(d.activities) || !isObj(d.ways)) errs.push(`${at}.doing: activities e ways richiesti`);
    else {
      for (const a of ACTIVITIES) checkText(d.activities[a], `${at}.doing.activities.${a}`, 1, 60, errs);
      for (const w of WAYS) checkText(d.ways[w], `${at}.doing.ways.${w}`, 1, 60, errs);
      for (const k of ['alone', 'follow', 'stay', 'aboard']) checkText(d[k], `${at}.doing.${k}`, 1, 60, errs);
    }
  }
  if (raw.animals !== undefined) {
    if (!isObj(raw.animals) || Object.keys(raw.animals).length > 40) errs.push(`${at}.animals: al più 40 specie`);
    else
      for (const [id, words] of Object.entries(raw.animals)) {
        if (!SIMPLE_ID.test(id)) errs.push(`${at}.animals: «${id.slice(0, 30)}» non è un id semplice`);
        else checkPlainList(words, `${at}.animals.${id}`, 1, 24, 30, errs);
      }
  }
  // routines
  if (!isObj(raw.routines)) errs.push(`${at}.routines: oggetto richiesto`);
  else {
    checkRoutine(raw.routines.default, `${at}.routines.default`, errs);
    checkRoutine(raw.routines.child, `${at}.routines.child`, errs);
    checkRoutine(raw.routines.wandererChild, `${at}.routines.wandererChild`, errs);
  }
}

/**
 * Validates `Manifest.society` (rule 2, K2): strict bounds on every table, constant, role, phase, fork leaning and word list; rejects
 * regular expressions in data (plain words only). Empty array when valid.
 */
export function societyErrors(raw: unknown): string[] {
  const errs: string[] = [];
  if (!isObj(raw)) return ['society: deve essere un oggetto'];
  // 1. life
  if (!isObj(raw.life)) errs.push('society.life: mancante');
  else {
    const l = raw.life;
    if (!isObj(l.days)) errs.push('society.life.days: mancante');
    else {
      for (const k of ['betrothed', 'married', 'birthGap', 'colleagues', 'bondGap']) {
        if (!isInt(l.days[k], 1, 3650)) errs.push(`society.life.days.${k}: intero 1..3650`);
      }
    }
    if (!isInt(l.maxChildren, 0, 20)) errs.push('society.life.maxChildren: intero 0..20');
    if (!isObj(l.chance)) errs.push('society.life.chance: mancante');
    else for (const k of LIFE_KINDS) if (!isNum(l.chance[k], 0, 1)) errs.push(`society.life.chance.${k}: numero 0..1`);
    if (!Array.isArray(l.order) || l.order.length !== LIFE_KINDS.length || new Set(l.order).size !== LIFE_KINDS.length || !l.order.every((k) => typeof k === 'string' && (LIFE_KINDS as readonly string[]).includes(k)))
      errs.push(`society.life.order: permutazione di ${LIFE_KINDS.join(', ')}`);
    if (!isObj(l.weights)) errs.push('society.life.weights: mancante');
    else for (const k of LIFE_KINDS) if (!isInt(l.weights[k], 1, 3)) errs.push(`society.life.weights.${k}: intero 1..3`);
    if (!isNum(l.rivalThreshold, -1, 1)) errs.push('society.life.rivalThreshold: numero -1..1');
    if (!isObj(l.reflect)) errs.push('society.life.reflect: mancante');
    else {
      if (!isInt(l.reflect.lines, 1, 24)) errs.push('society.life.reflect.lines: intero 1..24');
      if (!isInt(l.reflect.days, 1, 365)) errs.push('society.life.reflect.days: intero 1..365');
      if (!isNum(l.reflect.traitStep, 0, 1)) errs.push('society.life.reflect.traitStep: numero 0..1');
      if (!isInt(l.reflect.storyMax, 40, 1200)) errs.push('society.life.reflect.storyMax: intero 40..1200');
      if (!isInt(l.reflect.chronicleAfter, 0, 24)) errs.push('society.life.reflect.chronicleAfter: intero 0..24');
    }
  }
  // 2. ventures
  if (!isObj(raw.ventures)) errs.push('society.ventures: mancante');
  else {
    const v = raw.ventures;
    const yearDays = isInt(v.yearDays, 1, 3650) ? v.yearDays : (errs.push('society.ventures.yearDays: intero 1..3650'), 24);
    if (!isObj(v.harvest)) errs.push('society.ventures.harvest: mancante');
    else {
      if (!isInt(v.harvest.day, 0, yearDays - 1)) errs.push(`society.ventures.harvest.day: intero 0..${yearDays - 1}`);
      if (!isInt(v.harvest.days, 1, yearDays)) errs.push(`society.ventures.harvest.days: intero 1..${yearDays}`);
      if (!isInt(v.harvest.minCells, 1, 200)) errs.push('society.ventures.harvest.minCells: intero 1..200');
      if (!isNum(v.harvest.workPerCell, 1, 1000)) errs.push('society.ventures.harvest.workPerCell: numero 1..1000');
      if (!isNum(v.harvest.maxWork, 1, 100000)) errs.push('society.ventures.harvest.maxWork: numero 1..100000');
      checkRoles(v.harvest.roles, 'society.ventures.harvest.roles', errs);
    }
    if (!isObj(v.commonHouse)) errs.push('society.ventures.commonHouse: mancante');
    else {
      if (!isInt(v.commonHouse.excessFamilies, 1, 20)) errs.push('society.ventures.commonHouse.excessFamilies: intero 1..20');
      if (!isInt(v.commonHouse.side, 2, 12)) errs.push('society.ventures.commonHouse.side: intero 2..12');
    }
    if (!isObj(v.house)) errs.push('society.ventures.house: mancante');
    else {
      if (!isNum(v.house.smallScale, 0.1, 2)) errs.push('society.ventures.house.smallScale: numero 0.1..2');
      if (!Array.isArray(v.house.phases) || v.house.phases.length < 1 || v.house.phases.length > 8) errs.push('society.ventures.house.phases: da 1 a 8 fasi');
      else {
        let prevStage = 0;
        for (let i = 0; i < v.house.phases.length; i++) {
          const f = v.house.phases[i];
          if (!isObj(f)) {
            errs.push(`society.ventures.house.phases[${i}]: oggetto richiesto`);
            continue;
          }
          checkText(f.name, `society.ventures.house.phases[${i}].name`, 1, 40, errs);
          if (!isObj(f.materials)) errs.push(`society.ventures.house.phases[${i}].materials: oggetto richiesto`);
          else {
            const entries = Object.entries(f.materials);
            if (entries.length > 8) errs.push(`society.ventures.house.phases[${i}].materials: al più 8 voci`);
            for (const [it, cnt] of entries) {
              if (!SIMPLE_ID.test(it) || !isInt(cnt, 1, 1000)) errs.push(`society.ventures.house.phases[${i}].materials.${it}: id semplice e intero 1..1000`);
            }
          }
          if (!isNum(f.work, 0, 100000)) errs.push(`society.ventures.house.phases[${i}].work: numero 0..100000`);
          if (!isNum(f.stage, prevStage, 1)) errs.push(`society.ventures.house.phases[${i}].stage: numero crescente in 0..1`);
          else prevStage = f.stage;
        }
        const last = v.house.phases[v.house.phases.length - 1];
        if (isObj(last) && last.stage !== 1) errs.push('society.ventures.house.phases: l’ultima fase ha stage 1');
      }
      checkRoles(v.house.roles, 'society.ventures.house.roles', errs);
    }
    if (!isObj(v.away)) errs.push('society.ventures.away: mancante');
    else {
      if (!isNum(v.away.dayShare, 0, 1)) errs.push('society.ventures.away.dayShare: numero 0..1');
      if (!isInt(v.away.depositCap, 1, 10000)) errs.push('society.ventures.away.depositCap: intero 1..10000');
    }
  }
  // 3. forks
  if (!isObj(raw.forks)) errs.push('society.forks: mancante');
  else {
    const f = raw.forks;
    if (!Array.isArray(f.defaults) || f.defaults.length > 4) errs.push('society.forks.defaults: al più 4 bivi');
    else {
      for (let i = 0; i < f.defaults.length; i++) {
        const d = f.defaults[i];
        if (!isObj(d) || typeof d.when !== 'string' || !(FORK_WHEN as readonly string[]).includes(d.when)) {
          errs.push(`society.forks.defaults[${i}].when: uno di ${FORK_WHEN.join(', ')}`);
          continue;
        }
        const opts = Array.isArray(d.options) ? d.options : [];
        const valid = [...new Set(opts.filter((x): x is string => typeof x === 'string' && (FORK_OPTIONS as readonly string[]).includes(x)))];
        if (!valid.length || valid.length !== opts.length || valid.length > 6) errs.push(`society.forks.defaults[${i}].options: 1..6 opzioni valide distinte`);
        if (d.when !== 'missing' && valid.some((x) => ONLY_MISSING.has(x))) errs.push(`society.forks.defaults[${i}]: buy e ask_neighbour solo su missing`);
      }
    }
    if (!isObj(f.leaning)) errs.push('society.forks.leaning: mancante');
    else {
      for (const o of FORK_OPTIONS) {
        const row = f.leaning[o];
        if (!isObj(row)) {
          errs.push(`society.forks.leaning.${o}: mancante`);
          continue;
        }
        for (const [t, w] of Object.entries(row)) {
          if (!(TRAITS as readonly string[]).includes(t) || !isNum(w, -2, 2)) errs.push(`society.forks.leaning.${o}.${t}: tratto e peso -2..2`);
        }
      }
    }
    if (!isNum(f.minWeight, 0.001, 1)) errs.push('society.forks.minWeight: numero 0.001..1');
  }
  // 4. words
  if (!isObj(raw.words)) errs.push('society.words: mancante');
  else {
    const langs = Object.keys(raw.words);
    if (!langs.length) errs.push('society.words: almeno una lingua richiesta');
    for (const lang of langs) {
      if (!isWorldLanguage(lang)) errs.push(`society.words.${lang}: lingua non ammessa (it, en, fr, es)`);
      else checkWords(raw.words[lang], `society.words.${lang}`, errs);
    }
  }
  return errs;
}

// --- Resolution, caching and plain-word helpers ------------------------------------------------------

/** The seed's `world.society` spec, read once from the bundled manifest (single source of truth). */
export const SEED_SOCIETY_SPEC: SocietySpec = (seedManifest as unknown as { society: SocietySpec }).society;

const compiledCache = new WeakMap<SocietySpec, Map<WorldLanguage, SocietyData>>();

/** Compiles a validated `SocietySpec` for one language into a fast lookup view. */
export function societyForLang(spec: SocietySpec, lang: WorldLanguage = DEFAULT_LANGUAGE): SocietyData {
  let byLang = compiledCache.get(spec);
  if (!byLang) compiledCache.set(spec, (byLang = new Map()));
  const cached = byLang.get(lang);
  if (cached) return cached;
  const words =
    spec.words[lang] ??
    spec.words[DEFAULT_LANGUAGE] ??
    SEED_SOCIETY_SPEC.words[lang] ??
    SEED_SOCIETY_SPEC.words[DEFAULT_LANGUAGE]!;
  const relationByWord = new Map<string, string>();
  const bindingWords: string[] = [];
  for (const g of RELATION_GRAPH) {
    const entry = words.relations[g.id];
    if (!entry) continue;
    for (const w of entry.words) {
      const low = w.toLowerCase();
      if (!relationByWord.has(low)) relationByWord.set(low, g.id);
      if (!g.loose) bindingWords.push(low);
    }
  }
  const humanVerbSet = new Set<string>();
  for (const stem of words.plots.humanVerbs.stems) {
    for (const end of words.plots.humanVerbs.endings) humanVerbSet.add(`${stem}${end}`.toLowerCase());
  }
  for (const w of words.plots.humanVerbs.words ?? []) humanVerbSet.add(w.toLowerCase());
  const seed = SEED_SOCIETY_SPEC.words[lang] ?? SEED_SOCIETY_SPEC.words[DEFAULT_LANGUAGE]!;
  const animalByWord = new Map<string, string>();
  for (const [id, list] of Object.entries(words.animals ?? seed.animals ?? {})) for (const w of list) if (!animalByWord.has(w.toLowerCase())) animalByWord.set(w.toLowerCase(), id);
  const data: SocietyData = {
    spec,
    language: lang,
    life: spec.life,
    ventures: spec.ventures,
    forks: spec.forks,
    words,
    doing: words.doing ?? seed.doing!,
    postures: words.postures ?? seed.postures!,
    animalByWord,
    relationByWord,
    bindingWords: [...new Set(bindingWords)],
    humanVerbSet,
    fillerSet: new Set(words.names.filler.map((w) => w.toLowerCase())),
    maleExceptionSet: new Set(words.names.gender.maleExceptions.map((w) => w.toLowerCase())),
    tradeArticleSet: new Set(words.names.tradeArticles.map((w) => w.toLowerCase())),
    oldWordSet: new Set(words.life.stages.oldWords.map((w) => w.toLowerCase())),
    femalePoolSet: new Set(words.names.pool.person.female.map((w) => w.toLowerCase())),
    malePoolSet: new Set(words.names.pool.person.male.map((w) => w.toLowerCase())),
  };
  byLang.set(lang, data);
  return data;
}

/** The bundled seed's society tables in Italian: fallback when a universe's module is absent or broken, and default for pure calls. */
export const SEED_SOCIETY: SocietyData = societyForLang(SEED_SOCIETY_SPEC, DEFAULT_LANGUAGE);

/**
 * The society data active for a universe: reads the first valid `data` module declaring `society`, falling back to the bundled seed if absent
 * or invalid (when absent or broken in a universe with a seed, `seedFaults()` flags `seed:world.society`).
 */
export function societyOf(modules: Iterable<Pick<ModuleEntry, 'manifest'>>, lang: WorldLanguage = DEFAULT_LANGUAGE): SocietyData {
  for (const m of modules) {
    if (m.manifest.kind !== 'data' || m.manifest.society === undefined) continue;
    if (societyErrors(m.manifest.society).length === 0) return societyForLang(m.manifest.society, lang);
  }
  return societyForLang(SEED_SOCIETY_SPEC, lang);
}

/** Replaces `{key}` placeholders in a template string from `world.society`. */
export function fillTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, k: string) => (Object.hasOwn(vars, k) ? String(vars[k]) : `{${k}}`));
}

/** True when `text` (lowercased) contains any plain stem from `stems`. */
export function hasStem(text: string, stems: readonly string[]): boolean {
  const low = text.toLowerCase();
  return stems.some((s) => low.includes(s));
}

/** True when any word (letter sequence) of `text` is in `set`. */
export function hasAnyWord(text: string, set: ReadonlySet<string>): boolean {
  if (!set.size) return false;
  for (const w of text.toLowerCase().split(/[^\p{L}]+/u)) if (w && set.has(w)) return true;
  return false;
}
