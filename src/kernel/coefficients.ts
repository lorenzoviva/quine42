// The coefficients of generation (T45b, ADR-0085): how often every agent asks the model, from 0 (never) to 1 (as
// the game always did). Where a call has a rhythm the coefficient stretches it (sessions every N places, dialogues
// between people, the Sculptor's revisions, plots, models); where it has none it thins what causes it (fewer people
// per place, rarer item packs and new kinds, fewer new entities per place); what the wanderer asks for themselves
// is rationed like the rest (T247, ADR-0133): the share of those requests the models answer, the others go to the local
// models, as when the credits run out. Only the Genesis has no knob: it happens once, before the lobby. «Low Detail» is the game played to save.

import { cacheable, costOf, EXPLICIT_CACHE, priceOf } from './ai/prices';
import { DEFAULT_MAX_OUTPUT_TOKENS } from './ai/models';
import { JEV_MODEL } from './ai/decisions';
import { ENGINEER_CEILING, ENGINEER_TASKS, engineerModel, engineerTurns, repairEngineerTier, type EngineerTier } from './agents/engineer';
import { repairSculptorTier, sculptorsOn, type AiRoute, type SculptorAiModels, type SculptorTier } from './agents/sculptor';
import type { AiConfig } from './types';
import type { BudgetKey } from './universe';
import { internalCoefficients, internalFields, internalSculptors } from './internalNames';
import { NEW_STRUCTURES_PER_HOUR } from './reuse';
import { contentsCeiling, NEW_CONTENTS_PER_HOUR, SESSION_EVERY, SESSION_FIRST } from './library';
import { inLanes } from './paths';
import { PROPS_FILE } from './worldprops';
import { ORNAMENTS_FILE } from './ornaments';
import { CURRENCY_FILE } from './currency';
import { SETTINGS_FILE } from './themes';

export const COEFFICIENT_KEYS = ['sessions', 'dialogues', 'plots', 'reviews', 'models', 'people', 'inhabitants', 'packs', 'entities', 'pieces', 'chunks', 'words', 'looks', 'actions', 'magic', 'death', 'repairs', 'studio', 'lives', 'interiors', 'scripts'] as const;
export type CoefficientKey = (typeof COEFFICIENT_KEYS)[number];
export type Coefficients = Record<CoefficientKey, number>;

export const FULL_DETAIL: Coefficients = { sessions: 1, dialogues: 1, plots: 1, reviews: 1, models: 1, people: 1, inhabitants: 1, packs: 1, entities: 1, pieces: 1, chunks: 1, words: 1, looks: 1, actions: 1, magic: 1, death: 1, repairs: 1, studio: 1, lives: 1, interiors: 1, scripts: 1 };

/** «Low Detail»: about a fifth of the calls the world makes by itself, and the cheap model for every figure; what the wanderer asks stays answered. */
export const LOW_DETAIL: { coefficients: Coefficients; sculptors: Partial<SculptorAiModels> } = {
  coefficients: { sessions: 0.25, dialogues: 0.2, plots: 0.34, reviews: 0.25, models: 0.34, people: 0.5, inhabitants: 0.25, packs: 0.25, entities: 0.34, pieces: 0.34, chunks: 1, words: 1, looks: 1, actions: 1, magic: 1, death: 1, repairs: 1, studio: 1, lives: 0.2, interiors: 0.34, scripts: 0 },
  sculptors: { figure: 'gemini-3.1-flash-lite', structure: 'gemini-3.1-flash-lite', important: 'gemini-3.8-flash', artist: 'gemini-3.1-flash-lite', musician: 'gemini-3.1-flash-lite' },
};

/**
 * The Actor (T157, ADR-0116): an option of the master. Off (the default) the Narrator plays every individual as it always did
 * and no call is added; on, the Narrator writes a sheet once per individual (`npc.sheet`) and the Actor plays them
 * (`npc.reply`, `npc.dialogue`) with its own model.
 */
export interface ActorConfig {
  on: boolean;
  /** The Actor's model; `ACTOR_MODEL` when it says nothing. */
  model: string;
}

/**
 * The Actor's default model: the lines of the people are what the player reads most, its prompt is short (a sheet, the
 * memories, the neighbourhood of the graph: no bible, no catalog), so a model a step above Flash-Lite costs little in
 * absolute terms (about a cent for every ten lines); whoever turns the option on asks for better acting, not for less.
 */
export const ACTOR_MODEL = 'gemini-3.8-flash';

/** The Actor's option from what universe.json says: a boolean, a model's name (on, with that model), or an object. */
export function repairActor(raw: unknown): ActorConfig {
  if (typeof raw === 'boolean') return { on: raw, model: ACTOR_MODEL };
  if (typeof raw === 'string') {
    const m = raw.trim();
    if (!m || /^(no|off|spento|false|0)$/i.test(m)) return { on: false, model: ACTOR_MODEL };
    if (/^(s[iì]|on|acceso|true|1)$/i.test(m)) return { on: true, model: ACTOR_MODEL };
    return { on: true, model: m };
  }
  // The fields of the contract 0.3 (`acceso`, `modello`) read internal (T308a).
  const r = internalFields('actor', (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>);
  const model = typeof r.model === 'string' && r.model.trim() ? r.model.trim() : ACTOR_MODEL;
  const on = typeof r.on === 'boolean' ? r.on : typeof r.on === 'string' ? /^(s[iì]|on|acceso|true|1)$/i.test(r.on.trim()) : r.on === 1;
  return { on, model };
}

/** What every coefficient regulates, in the words of the Genesis screen and of the lobby; `minimo` is what the game does at 0. */
export const COEFFICIENT_INFO: Record<CoefficientKey, { nome: string; agente: string; modo: 'diretta' | 'indiretta'; testo: string; minimo: string }> = {
  sessions: { nome: 'Sessioni del Concilio', agente: 'arbiter', modo: 'diretta', testo: 'una al giorno del mondo, la prima dopo tre minuti; a 0,5 ogni due giorni, dentro i «Contenuti nuovi all’ora»', minimo: "il Concilio non si riunisce" },
  dialogues: { nome: 'Dialoghi tra individui', agente: 'narrator', modo: 'diretta', testo: 'al più uno ogni 40 secondi; a 0,5 ogni 80', minimo: 'gli individui non si fermano a parlare fra loro' },
  plots: { nome: 'Trame', agente: 'narrator', modo: 'diretta', testo: 'una nuova quando nessuna è aperta; a 0,5 un giorno sì e uno no', minimo: "nessuna trama nuova" },
  reviews: { nome: 'Revisioni dei modelli', agente: 'sculptor', modo: 'diretta', testo: "sotto 0,75 un programma per le cose semplici, sotto 0,5 niente revisione, sotto 0,25 niente giudizio dell'Artista", minimo: "un programma solo, senza revisione né giudizio" },
  models: { nome: 'Modelli nuovi', agente: 'sculptor', modo: 'diretta', testo: 'una pausa tra un modello e il successivo: nessuna a 1, un minuto a 0,5; dopo un modello buono, finché il suo mestiere ne ha poche, una parte del mondo', minimo: "solo i modelli generici" },
  people: { nome: 'Individui per luogo', agente: 'narrator', modo: 'indiretta', testo: 'meno individui: meno risposte e dialoghi', minimo: "nessun individuo nuovo" },
  inhabitants: { nome: 'Tipi di abitanti', agente: 'narrator', modo: 'indiretta', testo: 'un tipo nuovo finché il mondo ne ha meno di 8 e un viandante è vicino a una terra abitata; a 0,5 meno di 4, dentro i «Contenuti nuovi all’ora»', minimo: "solo i tipi di abitanti che ci sono" },
  packs: { nome: 'Pacchetti di oggetti', agente: 'narrator', modo: 'indiretta', testo: 'un pacchetto finché il mondo ha meno di 120 oggetti; a 0,5 meno di 60, dentro i «Contenuti nuovi all’ora»', minimo: "solo gli oggetti che ci sono" },
  entities: { nome: 'Cose nuove nei luoghi', agente: 'cartographer', modo: 'indiretta', testo: 'una cosa nuova per i luoghi finché il mondo ne ha meno di 12; a 0,5 meno di 6, dentro i «Contenuti nuovi all’ora»; e ciò che i luoghi scritti prima chiedono ancora alla Fucina', minimo: "nei luoghi solo ciò che esiste già" },
  pieces: { nome: 'Brani nuovi', agente: 'musician', modo: 'diretta', testo: 'un brano per ogni ambiente che non ne ha: due minuti tra uno e il successivo, quattro a 0,5, a 0 nessuno', minimo: "solo la musica che c'è" },
  chunks: { nome: 'Luoghi nuovi', agente: 'cartographer', modo: 'diretta', testo: 'il ritmo dell’arricchimento: la parte dei «Contenuti nuovi all’ora» che la libreria del mondo riceve (regioni, pesi, quartieri, nomi, famiglie, interni, strutture). I luoghi li compone sempre il kernel dalla libreria, senza chiamate', minimo: 'la libreria resta com’è: i luoghi nuovi nascono lo stesso, composti dal kernel con ciò che il mondo ha già' },
  words: { nome: 'Risposte degli individui', agente: 'narrator', modo: 'diretta', testo: 'la parte delle parole del viandante a cui risponde il modello; alle altre un individuo risponde con parole sue', minimo: 'nessuna conversazione: un individuo risponde con una frase sua, scritta con lui o già detta, e non ricorda niente di nuovo' },
  looks: { nome: '«Esamina» e «Leggi»', agente: 'narrator', modo: 'diretta', testo: 'la parte degli sguardi che riceve un testo scritto apposta, che poi resta; gli altri leggono ciò che è già scritto', minimo: 'si legge ciò che è già scritto: la descrizione, la storia della cosa e il testo scritto prima' },
  actions: { nome: '«Altro…» e fabbricazioni libere', agente: 'narrator', modo: 'diretta', testo: 'la parte delle azioni libere, delle fabbricazioni libere e delle combinazioni nuove giudicate dal Narratore; le altre non succedono', minimo: 'niente «Altro…», fabbricazioni libere né combinazioni nuove: valgono le azioni imparate, le ricette e le combinazioni già giudicate' },
  magic: { nome: 'Incantesimi e rune nuove', agente: 'narrator', modo: 'diretta', testo: 'la parte degli incantesimi nuovi che il Narratore nomina', minimo: 'una sequenza nuova si spegne senza nome; gli incantesimi noti e le rune del canone restano tutti' },
  death: { nome: 'Racconto della morte', agente: 'narrator', modo: 'diretta', testo: 'la parte delle morti che il Narratore racconta', minimo: 'vale la punizione scelta alla Genesi, alla lettera' },
  repairs: { nome: 'Riparazioni del codice', agente: 'engineer', modo: 'diretta', testo: "la parte dei moduli guasti che l'Ingegnere ripara", minimo: 'il modulo guasto resta isolato finché la partita non ricomincia' },
  studio: { nome: 'Richieste nello studio', agente: 'liaison', modo: 'diretta', testo: 'la parte delle richieste al Referente e alle squadre, nella corona, che va ai modelli', minimo: 'nello studio non risponde nessuno' },
  interiors: { nome: 'Interni degli edifici', agente: 'scenographer', modo: 'diretta', testo: "un interno per ogni tipo di edificio che ne è senza: nessuna pausa a 1, un minuto a 0,5", minimo: 'gli edifici restano vuoti, validi e percorribili' },
  lives: { nome: 'Vite degli individui', agente: 'narrator', modo: 'diretta', testo: 'Cronaca a 0, Vita a 0,5, Teatro a 1: quanto spesso gli individui scelgono, riflettono e hanno mestieri e imprese scritti apposta', minimo: 'Cronaca: gli individui vivono dei loro mestieri come li sa il mondo, nessuno cambia idea' },
  scripts: { nome: 'Richieste dei moduli', agente: 'narrator', modo: 'diretta', testo: 'la parte delle domande che il codice del mondo fa al Concilio (una scelta, una battuta, un testo) a cui risponde un modello: al più 6 l’ora per modulo e 12 l’ora per chi paga', minimo: 'nessuna domanda va a un modello; a una scelta risponde la regola del modulo, battute e testi non arrivano e il modulo fa senza' },
};

/**
 * What a knob is worth when universe.json does not say it: 1 (the game as it always was), but `lives` (T245a, ADR-0138; `vite` before T307b) is 0, Cronaca. A
 * universe of before never chose Teatro, and must not pay for it on its own. So `scripts` (T786, ADR-0426): what the modules ask the Council
 * is the one spending nobody wrote for, and a universe that does not say it spends nothing there.
 */
export const ABSENT: Partial<Record<CoefficientKey, number>> = { lives: 0, scripts: 0 };

/**
 * How the answer of a task comes (T771, ADR-0417): `json`, one call whose answer follows a schema; `text`, one call whose answer is a text of its
 * own (a MarkovJunior program); `choice`, a closed decision (`via: 'decide'`, ADR-0157); `loop` (T788, ADR-0447), a task answered in one call
 * with a schema or, where the tier and the model that answers say so (`ENGINEER_TURNS`), in turns of such calls with the tools of the kernel.
 */
export type TaskShape = 'json' | 'text' | 'choice' | 'loop';

/** A row of the census: a task of the Council. */
export interface CensusRow {
  compito: string;
  agente: string;
  modo: 'diretta' | 'indiretta' | 'non regolabile';
  coefficiente?: CoefficientKey;
  tetto?: BudgetKey;
  via?: 'decide';
  /**
   * It may carry the free text of a wanderer (rule 9): a decision goes to the layer only along a route that keeps nothing (`freeTextDecision`);
   * a task that writes says call by call whether it carries any (`CallOptions.freeText`), and such a call leaves only along such a route.
   */
  freeText?: true;
  nota?: string;
  shape: TaskShape;
  /**
   * The lanes of the task (T771, ADR-0417; rule 8f made narrower): the paths of the universe the kernel writes with its answer, `*` any run of
   * characters inside a segment and a last `**` everything below (`inLane`, paths.ts). A write the kernel says is of the task (`Repo.write`
   * with `by`) is refused outside them. Empty: its answer goes to a client, to the memory of the kernel or into what another task writes.
   */
  writes: readonly string[];
  /** Output token ceiling (thinking included) for every non-decision task: sent on all routes and enforced by every server gate. */
  maxOutputTokens?: number;
}

// The lanes more than one task writes in (T771). A lane is a family of files, never one id: what protects is the family (a trade never
// writes a system of the seed), and a file more of the same family must not be refused in a universe no test has seen.
const NOTHING: readonly string[] = [];
/** What the Forge makes: the inhabitants, the tools and the things, each a module with its manifest and its logic. */
const FORGED: readonly string[] = ['modules/npc.*/**', 'modules/item.*/**', 'modules/obj.*/**'];
/** The modules of the world itself: its terrains, its environments, its distributions. */
const WORLD_MODULES = 'modules/world.*/manifest.json';
/** The packs of items, recipes and loot. */
const PACKS = 'modules/items.*/manifest.json';
/** The modules of the complexes: the set, the massings, the typologies, the plans, each program beside the manifest. */
const COMPLEXES = 'modules/bricks.*/**';
/** The kinds of net, each a module with its route. */
const NETS = 'modules/net.*/**';
/** The precincts and the delves of the world's own, each a module with its programs (T795). */
const PRECINCTS = 'modules/precinct.*/**';
const DELVES = 'modules/delve.*/**';
/** The runes and the incantations. */
const MAGIC = 'modules/magic.*/manifest.json';
/** The programs of the models and their index. */
const MODELS_INDEX = 'models/index.json';
const MODELS: readonly string[] = ['models/*.xml', MODELS_INDEX];
// The registers of the world a task writes in with the kernel: the atlas, the people, the rules, the lexicon.
const ATLAS = 'world/atlas.json';
const PEOPLE = 'world/people.json';
const RULES = 'world/rules.json';
const LEXICON = 'world/lexicon.json';
/** Why the Genesis has no knob in the lobby: it comes before it (the question is in docs/pipeline/domande/T247.md). */
const GENESIS_ONCE = "una volta, alla Genesi: la lobby viene dopo; chi non vuole pagarla gioca l'universo di esempio";

/**
 * The census of every call (docs/conversazioni.md, T67): what regulates it. `diretta` and `indiretta` name their
 * coefficient; `non regolabile` is only the Genesis, with the reason in `nota` (a test holds this: T247). `via: 'decide'` is a closed
 * decision (ADR-0157): it goes to the layer of decisions (`ai/decisions.ts`, Jev), never to a model that writes, and only these tasks may.
 * `tetto` is a budget of the lobby that caps a share of the task besides its coefficient (T495: the new programs of the structures an hour).
 * `shape` and `writes` are the fourth face of the Contract (T771, ADR-0417; docs/architettura/contratto.md): how the answer comes, and the
 * lanes of the universe the kernel writes with it.
 */
export const CENSUS: CensusRow[] = [
  { compito: 'genesis.bible', agente: 'narrator', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: ['world/bible.json'], maxOutputTokens: 16_000 },
  { compito: 'genesis.style', agente: 'artist', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: ['world/style.md', PROPS_FILE, ORNAMENTS_FILE, WORLD_MODULES, 'modules/core.player/manifest.json'], maxOutputTokens: 16_000 },
  { compito: 'genesis.terrain', agente: 'cartographer', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: [WORLD_MODULES], maxOutputTokens: 8_192 },
  { compito: 'genesis.physics', agente: 'physicist', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: [WORLD_MODULES], maxOutputTokens: 8_192 },
  // T546: the cover of every terrain one walks on, from its name and description, once at the Genesis (ADR-0275); the new ones the Landscaper sculpts.
  { compito: 'genesis.cover', agente: 'cartographer', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: [WORLD_MODULES], maxOutputTokens: 8_192 },
  { compito: 'genesis.review', agente: 'arbiter', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: NOTHING, maxOutputTokens: 8_192 },
  // T594: the massing of the quarters of a world that builds complexes, once at the Genesis (ADR-0301): the Architect, the structures' Sculptor.
  { compito: 'genesis.massing', agente: 'sculptor', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: [COMPLEXES], maxOutputTokens: 32_000 },
  // T614: the underground of that massing, within the author's premises for the undergrounds (ADR-0317): the Architect again.
  { compito: 'genesis.under', agente: 'sculptor', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: [COMPLEXES], maxOutputTokens: 32_000 },
  // T732 (ADR-0398): the kinds of net of the world, within the author's premises for its setting; the seed's where they do not hold.
  { compito: 'genesis.nets', agente: 'cartographer', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: [NETS], maxOutputTokens: 8_192 },
  // T795 (ADR-0454): a precinct and a delve of the world, where a land or a promise asks for one by its name, or one of its own; the seed's of its kind where no answer holds.
  { compito: 'genesis.precincts', agente: 'cartographer', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: [PRECINCTS], maxOutputTokens: 16_000 },
  { compito: 'genesis.delves', agente: 'cartographer', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: [DELVES], maxOutputTokens: 16_000 },
  // T846 (ADR-0462): the great work of a land led by a role its set has none of, whole (the plan, the looks, the rooms): the Architect; no answer that holds, no work.
  { compito: 'genesis.works', agente: 'sculptor', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: [COMPLEXES], maxOutputTokens: 32_000 },
  { compito: 'genesis.layouts', agente: 'cartographer', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: [WORLD_MODULES], maxOutputTokens: 64_000 },
  // T478: the terrains of the strata and the program of the strata of each environment, once or twice at the Genesis (ADR-0249).
  { compito: 'genesis.strata', agente: 'cartographer', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: [WORLD_MODULES], maxOutputTokens: 32_000 },
  { compito: 'genesis.atlas', agente: 'cartographer', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: [ATLAS], maxOutputTokens: 8_192 },
  // T661: the distributions of the weights of the regions and the commons, once at the Genesis after the atlas (ADR-0345).
  { compito: 'genesis.distributions', agente: 'cartographer', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: [WORLD_MODULES, ATLAS], maxOutputTokens: 8_192 },
  // T662: the reserve of the names of the regions and the commons, once or twice at the Genesis after the distributions (ADR-0346).
  { compito: 'genesis.names', agente: 'cartographer', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: ['world/names.json'], maxOutputTokens: 64_000 },
  // T663: the interiors by role, one call a role of a building the world uses (at most eight), at the end of the Genesis (ADR-0347).
  { compito: 'genesis.interiors', agente: 'scenographer', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: ['world/interiors.json'], maxOutputTokens: 8_192 },
  { compito: 'genesis.cast', agente: 'narrator', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: NOTHING, maxOutputTokens: 8_192 },
  // T664: the reserve of the individuals, nuclei with their repertoire, one call a region and one for the commons, after the cast (ADR-0348).
  { compito: 'genesis.people', agente: 'narrator', modo: 'non regolabile', nota: GENESIS_ONCE, shape: 'json', writes: [PEOPLE], maxOutputTokens: 32_000 },
  // T666 (ADR-0350): the enrichment of the library, what it lacks near the wanderers, one content at a time, within «Contenuti nuovi all'ora»
  // times the knob of the new places (its rhythm, the author's answer 5 A of T659); never paused, never without the Council, paid by the world.
  { compito: 'library.region', agente: 'cartographer', modo: 'diretta', coefficiente: 'chunks', tetto: 'newContentsPerHour', nota: 'una regione nuova dove un viandante entra nelle terre comuni lontano da ogni regione, o i pesi di una regione (o delle terre comuni) che non li ha', shape: 'json', writes: [ATLAS, WORLD_MODULES], maxOutputTokens: 8_192 },
  { compito: 'library.names', agente: 'cartographer', modo: 'diretta', coefficiente: 'chunks', tetto: 'newContentsPerHour', nota: 'i nomi di una terra vicina a un viandante la cui riserva sta finendo', shape: 'json', writes: ['world/names.json'], maxOutputTokens: 16_000 },
  { compito: 'library.people', agente: 'narrator', modo: 'diretta', coefficiente: 'chunks', tetto: 'newContentsPerHour', nota: 'i nuclei di una terra abitata vicina a un viandante la cui riserva sta finendo', shape: 'json', writes: [PEOPLE], maxOutputTokens: 16_000 },
  { compito: 'library.interiors', agente: 'scenographer', modo: 'diretta', coefficiente: 'chunks', tetto: 'newContentsPerHour', nota: 'l’interno di un ruolo che il mondo usa e non ne ha', shape: 'json', writes: ['world/interiors.json'], maxOutputTokens: 8_192 },
  // T834 (ADR-0450): the outdoor things of a universe born without a list of its own, once, with the deferred generation; and more of them for a
  // place its towns have and its list does not. At the Genesis they come with the style guide.
  { compito: 'library.props', agente: 'artist', modo: 'diretta', coefficiente: 'chunks', tetto: 'newContentsPerHour', nota: 'gli arredi all’aperto di un universo che non ha ancora i suoi (una volta, con la generazione differita), o quelli di un posto dei suoi abitati che il suo elenco non ha; con l’elenco gli ornamenti delle case, i mezzi, i mobili e le stanze, se il mondo non ha i suoi', shape: 'json', writes: [PROPS_FILE, ORNAMENTS_FILE, SETTINGS_FILE], maxOutputTokens: 16_000 },
  { compito: 'library.structure', agente: 'cartographer', modo: 'diretta', coefficiente: 'chunks', tetto: 'newContentsPerHour', nota: 'una struttura di un ruolo che una distribuzione vicina pesa e la libreria non ha: il concetto, poi lo Scultore dentro «Strutture nuove all’ora»', shape: 'json', writes: [MODELS_INDEX], maxOutputTokens: 8_192 },
  // T669 (ADR-0354): only in the round of the library over a universe of before (`npm run genera --rigenera libreria`), never in a world that plays.
  { compito: 'library.net', agente: 'cartographer', modo: 'diretta', coefficiente: 'chunks', tetto: 'newContentsPerHour', nota: 'un tipo di rete che una terra abitata vicina chiede e il mondo non ha (la strada maestra, le vie), entro le premesse dell’ambientazione; vale per i luoghi nuovi, mai per quelli scritti', shape: 'json', writes: [NETS], maxOutputTokens: 8_192 },
  // T795 (ADR-0454): the same with the world on, within «Strutture nuove all'ora» too.
  { compito: 'library.precinct', agente: 'cartographer', modo: 'diretta', coefficiente: 'chunks', tetto: 'newContentsPerHour', nota: 'un impianto che una terra o una promessa chiede per nome e il mondo non ha, o uno suo, fra i generi della sua ambientazione; conta anche fra le «Strutture nuove all’ora»', shape: 'json', writes: [PRECINCTS], maxOutputTokens: 16_000 },
  { compito: 'library.delve', agente: 'cartographer', modo: 'diretta', coefficiente: 'chunks', tetto: 'newContentsPerHour', nota: 'un ipogeo che una terra o una promessa chiede per nome e il mondo non ha, o uno suo, fra i generi della sua ambientazione; conta anche fra le «Strutture nuove all’ora»', shape: 'json', writes: [DELVES], maxOutputTokens: 16_000 },
  // T846 (ADR-0462): the same with the world on, within «Strutture nuove all'ora» too.
  { compito: 'library.work', agente: 'sculptor', modo: 'diretta', coefficiente: 'chunks', tetto: 'newContentsPerHour', nota: 'la grande opera di una terra guidata da un ruolo che la sua ambientazione regge e di cui il set non ne ha una: un santuario, un porto, una fortezza; una per ruolo; conta anche fra le «Strutture nuove all’ora»', shape: 'json', writes: [COMPLEXES], maxOutputTokens: 32_000 },
  { compito: 'library.review', agente: 'cartographer', modo: 'diretta', coefficiente: 'chunks', tetto: 'newContentsPerHour', nota: 'solo nel giro della libreria: il ruolo, il nome comune e se è unica di ogni struttura di prima che non dice il suo ruolo', shape: 'json', writes: [MODELS_INDEX], maxOutputTokens: 16_000 },
  { compito: 'library.repertoire', agente: 'narrator', modo: 'diretta', coefficiente: 'chunks', tetto: 'newContentsPerHour', nota: 'solo nel giro della libreria: il repertorio degli individui nati prima che lo avessero', shape: 'json', writes: [PEOPLE], maxOutputTokens: 16_000 },
  // ADR-0360: only in `--rigenera oggetti`, renaming terrestrial items of a non-Earth universe's library into its lexicon.
  { compito: 'library.renameItems', agente: 'narrator', modo: 'diretta', coefficiente: 'packs', nota: 'solo nella rinomina degli oggetti (`--rigenera oggetti`): porta i nomi terrestri della libreria di un mondo non terrestre nel lessico del mondo', shape: 'json', writes: [PACKS, LEXICON], maxOutputTokens: 16_000 },
  // T838 (ADR-0458): only in `--rigenera testi`, what one sees of the people, the things and the places of a universe born before it was written.
  { compito: 'library.glance', agente: 'narrator', modo: 'diretta', coefficiente: 'packs', nota: 'solo nel giro dei testi (`--rigenera testi`): ciò che si vede delle persone, delle cose e dei luoghi nati prima, venti alla volta', shape: 'json', writes: [PEOPLE, ATLAS, PACKS, WORLD_MODULES, 'modules/npc.*/manifest.json', 'modules/item.*/manifest.json', 'modules/obj.*/manifest.json'], maxOutputTokens: 8_192 },
  // T855 (ADR-0463): the money of a universe that does not say it, once (`--rigenera moneta`), and of a Genesis whose answer did not hold.
  { compito: 'library.currency', agente: 'narrator', modo: 'diretta', coefficiente: 'packs', nota: 'la moneta di un mondo che non la dice, una volta: con `--rigenera moneta`, o alla Genesi quando quella scritta con gli oggetti non regge', shape: 'json', writes: [CURRENCY_FILE, PACKS], maxOutputTokens: 8_192 },
  { compito: 'cartographer.environment', agente: 'cartographer', modo: 'diretta', coefficiente: 'studio', nota: 'su richiesta nella corona', shape: 'json', writes: [WORLD_MODULES, ATLAS], maxOutputTokens: 64_000 },
  // T422: only in the regeneration of the models (`npm run genera --rigenera modelli`, ADR-0216), never in a world that plays.
  { compito: 'environment.recut', agente: 'cartographer', modo: 'diretta', coefficiente: 'models', nota: 'solo nella rigenerazione dei modelli: un ambiente di prima i cui edifici non tengono le strutture a 16 e il kernel non sa allargare', shape: 'json', writes: [WORLD_MODULES], maxOutputTokens: 64_000 },
  { compito: 'forge.concept', agente: 'narrator', modo: 'indiretta', coefficiente: 'entities', nota: 'anche abitanti e sessioni', shape: 'json', writes: [...FORGED, 'world/bible.json'], maxOutputTokens: 8_192 },
  { compito: 'forge.physics', agente: 'physicist', modo: 'indiretta', coefficiente: 'entities', shape: 'json', writes: FORGED, maxOutputTokens: 8_192 },
  { compito: 'forge.code', agente: 'engineer', modo: 'indiretta', coefficiente: 'entities', shape: 'json', writes: FORGED, maxOutputTokens: 32_000 },
  { compito: 'forge.review', agente: 'arbiter', modo: 'indiretta', coefficiente: 'entities', shape: 'json', writes: NOTHING, maxOutputTokens: 8_192 },
  { compito: 'forge.fix', agente: 'engineer', modo: 'diretta', coefficiente: 'repairs', nota: 'ripara il codice che fallisce', shape: 'json', writes: ['modules/*/*.lua', 'modules/*/manifest.json'], maxOutputTokens: 32_000 },
  { compito: 'craft.judge', agente: 'narrator', modo: 'diretta', coefficiente: 'actions', nota: 'combinazioni del viandante', shape: 'json', writes: [RULES, PACKS], maxOutputTokens: 8_192 },
  { compito: 'content.items', agente: 'narrator', modo: 'indiretta', coefficiente: 'packs', shape: 'json', writes: [PACKS, LEXICON, CURRENCY_FILE], maxOutputTokens: 32_000 },
  { compito: 'content.physics', agente: 'physicist', modo: 'indiretta', coefficiente: 'packs', shape: 'json', writes: [PACKS], maxOutputTokens: 8_192 },
  { compito: 'content.review', agente: 'arbiter', modo: 'indiretta', coefficiente: 'packs', shape: 'json', writes: NOTHING, maxOutputTokens: 8_192 },
  { compito: 'content.recipes', agente: 'narrator', modo: 'indiretta', coefficiente: 'packs', shape: 'json', writes: [PACKS], maxOutputTokens: 16_000 },
  { compito: 'content.define', agente: 'narrator', modo: 'indiretta', coefficiente: 'entities', nota: 'anche ciò che il viandante fabbrica', shape: 'json', writes: [PACKS, LEXICON], maxOutputTokens: 16_000 },
  { compito: 'npc.individuate', agente: 'narrator', modo: 'indiretta', coefficiente: 'people', shape: 'json', writes: [PEOPLE], maxOutputTokens: 16_000 },
  { compito: 'npc.sheet', agente: 'narrator', modo: 'indiretta', coefficiente: 'people', nota: "solo con l'Attore acceso: una scheda per individuo, alla sua prima battuta", shape: 'json', writes: [PEOPLE], maxOutputTokens: 8_192 },
  { compito: 'action.judge', agente: 'narrator', modo: 'diretta', coefficiente: 'actions', nota: '«Altro…» del viandante', shape: 'json', writes: [RULES, 'modules/*/manifest.json'], maxOutputTokens: 8_192 },
  { compito: 'craft.free', agente: 'narrator', modo: 'diretta', coefficiente: 'actions', nota: 'fabbricazione libera', shape: 'json', writes: [RULES, PACKS], maxOutputTokens: 8_192 },
  { compito: 'spell.name', agente: 'narrator', modo: 'diretta', coefficiente: 'magic', nota: 'un incantesimo nuovo, una volta', shape: 'json', writes: [MAGIC], maxOutputTokens: 8_192 },
  { compito: 'rune.invent', agente: 'narrator', modo: 'diretta', coefficiente: 'magic', nota: 'una runa nuova: dalle sessioni o da una formula, al più 16 rune', shape: 'json', writes: [MAGIC, 'world/canon.md'], maxOutputTokens: 8_192 },
  { compito: 'council.session', agente: 'arbiter', modo: 'diretta', coefficiente: 'sessions', shape: 'json', writes: NOTHING, maxOutputTokens: 8_192 },
  { compito: 'player.death', agente: 'narrator', modo: 'diretta', coefficiente: 'death', nota: 'a ogni morte', shape: 'json', writes: NOTHING, maxOutputTokens: 8_192 },
  { compito: 'npc.reply', agente: 'narrator', modo: 'diretta', coefficiente: 'words', nota: "quando il viandante parla; con l'Attore acceso la fa l'Attore", shape: 'json', writes: NOTHING, maxOutputTokens: 8_192 },
  { compito: 'npc.dialogue', agente: 'narrator', modo: 'diretta', coefficiente: 'dialogues', nota: "con l'Attore acceso la fa l'Attore", shape: 'json', writes: NOTHING, maxOutputTokens: 8_192 },
  { compito: 'plot.weave', agente: 'narrator', modo: 'diretta', coefficiente: 'plots', shape: 'json', writes: ['world/plots.json'], maxOutputTokens: 8_192 },
  // T245g (ADR-0339): the Narrator writes for the lives of the people, at the knob `lives` (0, Cronaca: only the seed's programs and the kernel's ventures).
  { compito: 'job.program', agente: 'narrator', modo: 'diretta', coefficiente: 'lives', nota: 'una volta per mestiere senza programma, una alla volta (il direttore dei mestieri), al più 40 nella vita di un universo; a 0 solo i programmi del seme', shape: 'json', writes: ['modules/job.*/manifest.json'], maxOutputTokens: 8_192 },
  // T245h (ADR-0341): the forks of the people near a wanderer, at the same knob; at 0 the seed chooses, weighed by the traits.
  { compito: 'npc.decide', agente: 'narrator', modo: 'diretta', coefficiente: 'lives', nota: "un bivio di un individuo a meno di 10 caselle da un viandante: una scelta fra opzioni chiuse e una battuta; con l'Attore acceso la fa l'Attore; al più uno ogni 20 s e uno per individuo ogni fase a 1, ogni giorno a 0,5", shape: 'json', writes: NOTHING, maxOutputTokens: 8_192 },
  { compito: 'npc.choose', agente: 'narrator', modo: 'diretta', coefficiente: 'lives', via: 'decide', nota: "il bivio come decisione chiusa di Jev, quando c'è e l'Attore è spento: la scelta senza battuta", shape: 'choice', writes: NOTHING },
  // T245i (ADR-0343): the long lives, at the same knob; at 0 the chronicle stays in lines and the calendar's events are said by the kernel.
  { compito: 'npc.reflect', agente: 'narrator', modo: 'diretta', coefficiente: 'lives', nota: "un individuo che un viandante incontra, con tre righe nuove di cronaca, ci pensa su: la storia le raccoglie, un'opinione o un tratto si muovono di poco; ogni tre giorni del mondo a 1, sei a 0,5, uno ogni 30 s in tutto", shape: 'json', writes: [PEOPLE], maxOutputTokens: 8_192 },
  { compito: 'npc.life', agente: 'narrator', modo: 'diretta', coefficiente: 'lives', nota: "un evento del calendario (nozze, nascite, traslochi, mestieri, morti, amicizie) raccontato in due righe e un ricordo: al più uno al giorno del mondo, raccontato una volta su `lives`", shape: 'json', writes: [PEOPLE, 'world/life.json'], maxOutputTokens: 8_192 },
  { compito: 'venture.plan', agente: 'narrator', modo: 'diretta', coefficiente: 'lives', nota: "un'impresa da una trama ogni tre giorni del mondo al più, e quelle che chiedono il master o un'azione; a 0 solo le imprese delle regole del kernel", shape: 'json', writes: NOTHING, maxOutputTokens: 8_192 },
  { compito: 'text.examine', agente: 'narrator', modo: 'diretta', coefficiente: 'looks', nota: '«Esamina»', shape: 'json', writes: ['world/looks.json'], maxOutputTokens: 8_192 },
  { compito: 'text.read', agente: 'narrator', modo: 'diretta', coefficiente: 'looks', nota: '«Leggi»', shape: 'json', writes: ['world/looks.json'], maxOutputTokens: 8_192 },
  { compito: 'referente.coordinate', agente: 'liaison', modo: 'diretta', coefficiente: 'studio', nota: 'nella corona', shape: 'json', writes: [RULES], maxOutputTokens: 8_192 },
  { compito: 'agent.chat', agente: 'liaison', modo: 'diretta', coefficiente: 'studio', nota: 'nella corona', shape: 'json', writes: NOTHING, maxOutputTokens: 8_192 },
  // T495 (ADR-0247): the new programs of the structures a plan asks for, an hour of the world, for the whole world; the reuse never counts.
  { compito: 'model.sculpt', agente: 'sculptor', modo: 'diretta', coefficiente: 'models', tetto: 'newStructuresPerHour', nota: 'e revisioni; delle strutture dei luoghi al più «Strutture nuove all’ora» programmi nuovi, il riuso con un seme nuovo non conta', shape: 'text', writes: MODELS, maxOutputTokens: 64_000 },
  { compito: 'model.judge', agente: 'artist', modo: 'diretta', coefficiente: 'reviews', shape: 'json', writes: NOTHING, maxOutputTokens: 8_192 },
  // T595 (ADR-0302): the quarter of a region, once, at its first complex; what a region asks to grow is within the new structures of the hour.
  // T668 (ADR-0352): asked by the enrichment, no longer by the first place of the region.
  { compito: 'region.quarter', agente: 'cartographer', modo: 'diretta', coefficiente: 'chunks', tetto: 'newContentsPerHour', nota: 'una volta per regione abitata di un mondo di complessi, chiesto dall’arricchimento: un quartiere del modulo o uno nuovo, coi pesi delle masse e delle tipologie', shape: 'json', writes: [COMPLEXES, ATLAS], maxOutputTokens: 8_192 },
  { compito: 'typology.forms', agente: 'sculptor', modo: 'diretta', coefficiente: 'models', tetto: 'newStructuresPerHour', nota: 'una tipologia che una regione chiede: le forme, dall’Architetto; dentro «Strutture nuove all’ora»', shape: 'json', writes: [COMPLEXES], maxOutputTokens: 32_000 },
  { compito: 'typology.palette', agente: 'artist', modo: 'diretta', coefficiente: 'models', tetto: 'newStructuresPerHour', nota: 'la tavolozza della tipologia che una regione chiede, dalla guida di stile', shape: 'json', writes: [COMPLEXES], maxOutputTokens: 32_000 },
  { compito: 'typology.plan', agente: 'sculptor', modo: 'diretta', coefficiente: 'models', tetto: 'newStructuresPerHour', nota: 'la planimetria della tipologia che una regione chiede: i programmi dei piani e, se serve, un tipo di unità nuovo, dall’Architetto', shape: 'json', writes: [COMPLEXES], maxOutputTokens: 32_000 },
  { compito: 'massing.write', agente: 'sculptor', modo: 'diretta', coefficiente: 'models', tetto: 'newStructuresPerHour', nota: 'una massa che una regione chiede, a mondo acceso; dentro «Strutture nuove all’ora»', shape: 'json', writes: [COMPLEXES], maxOutputTokens: 32_000 },
  { compito: 'set.brick', agente: 'sculptor', modo: 'diretta', coefficiente: 'models', tetto: 'newStructuresPerHour', nota: 'un vano nuovo del set, una variante con le stesse facce, che una regione chiede; dentro «Strutture nuove all’ora»', shape: 'json', writes: [COMPLEXES], maxOutputTokens: 32_000 },
  { compito: 'model.action', agente: 'sculptor', modo: 'diretta', coefficiente: 'actions', nota: '«Altro…» che cambia la forma', shape: 'text', writes: MODELS, maxOutputTokens: 16_000 },
  // T472: a part of the world from a good model of a trade that has fewer than its parts, at most twice a session per trade (ADR-0243).
  { compito: 'model.part', agente: 'sculptor', modo: 'diretta', coefficiente: 'models', nota: 'dopo un modello con voto ≥ 6: una parte che i modelli del suo mestiere includono, presa se la griglia resta la stessa', shape: 'text', writes: MODELS, maxOutputTokens: 16_000 },
  { compito: 'physics.reshape', agente: 'physicist', modo: 'diretta', coefficiente: 'studio', nota: 'su richiesta nella corona (il Referente): la fisica di un terreno o la gravità del mondo, a mondo acceso (T452)', shape: 'json', writes: [WORLD_MODULES], maxOutputTokens: 8_192 },
  { compito: 'net.design', agente: 'cartographer', modo: 'diretta', coefficiente: 'studio', nota: 'su richiesta del master nella corona (il Referente): un tipo di rete nuovo entro le premesse dell’ambientazione, per i luoghi nuovi (T732)', shape: 'json', writes: [NETS], maxOutputTokens: 8_192 },
  { compito: 'terrain.cover', agente: 'cartographer', modo: 'diretta', coefficiente: 'studio', nota: 'su richiesta nella corona (il Referente): la copertura di un terreno fra quelle della libreria, a mondo acceso (T545)', shape: 'json', writes: [WORLD_MODULES], maxOutputTokens: 8_192 },
  { compito: 'physics.automaton', agente: 'physicist', modo: 'diretta', coefficiente: 'studio', nota: 'su richiesta nella corona (il Referente): aggiunge, cambia o toglie un automa cellulare del mondo, entro il carico fisso (T482)', shape: 'json', writes: NOTHING, maxOutputTokens: 8_192 },
  // T788 (ADR-0447): a mechanic may come as a bundle, its system with the things, the tools and the pack of items it needs; at `max` on Opus and
  // at `standard` on Haiku the Engineer writes it in turns.
  { compito: 'mechanic.design', agente: 'engineer', modo: 'diretta', coefficiente: 'studio', nota: 'su richiesta (sessioni e Referente): una meccanica, da sola o in un pacchetto di al più sei moduli; a turni dove il livello e il modello lo dicono', shape: 'loop', writes: ['modules/mech.*/**', 'modules/lib.*/**', ...FORGED.filter((l) => !l.startsWith('modules/npc.')), PACKS], maxOutputTokens: 32_000 },
  { compito: 'review.fourthwall', agente: 'arbiter', modo: 'indiretta', coefficiente: 'sessions', nota: 'una volta per universo, per ciò che era nato prima del filtro: a 0 restano i ritiri che il kernel decide da sé', shape: 'json', writes: NOTHING, maxOutputTokens: 8_192 },
  { compito: 'sound.compose', agente: 'musician', modo: 'diretta', coefficiente: 'pieces', nota: 'per gli ambienti senza musica; ciò che chiede il viandante non si dirada', shape: 'json', writes: MODELS, maxOutputTokens: 16_000 },
  // T410: the Scenografo's way of data, once per type of building that grows by rules.
  { compito: 'interior.design', agente: 'scenographer', modo: 'diretta', coefficiente: 'interiors', nota: 'una volta per tipo di edificio: quali mobili della libreria in quale stanza; li posa il kernel con la sua guardia', shape: 'json', writes: [MODELS_INDEX], maxOutputTokens: 8_192 },
  // The closed decisions (ADR-0157): the knob at 0 means today's rule, without a call.
  { compito: 'model.reuse', agente: 'sculptor', modo: 'diretta', coefficiente: 'models', via: 'decide', nota: 'prima di scolpire: un modello che c’è già va bene? Una scelta, non un testo', shape: 'choice', writes: MODELS },
  // T350: the fourth wall on what the Council writes for the world, with `metaBreak` in front; the knob of the Council's sessions, as `review.fourthwall`.
  { compito: 'text.fourthwall', agente: 'arbiter', modo: 'indiretta', coefficiente: 'sessions', via: 'decide', nota: 'ciò che il Concilio scrive per il mondo rompe la quarta parete? Quattro sì o no dopo il filtro di parole', shape: 'choice', writes: NOTHING },
  // T350: the guard on what the wanderer writes (D45.5). Their free text: to Jev only through OpenRouter with zero retention, else the rule (D55.2).
  { compito: 'text.guard', agente: 'arbiter', modo: 'diretta', coefficiente: 'words', via: 'decide', freeText: true, nota: 'ciò che scrive il viandante detta ordini, è senza senso o fuori dal mondo? Mai isolato: va al Narratore, che resta nel mondo', shape: 'choice', writes: NOTHING },
  // ADR-0360: terrestrial item names in a non-Earth world, after the validator's local rule; only world data, never wanderer text.
  { compito: 'items.earthNames', agente: 'arbiter', modo: 'indiretta', coefficiente: 'packs', via: 'decide', nota: 'in un mondo che non è la Terra, il nome di un oggetto è un nome comune terrestre fuori posto? Un sì o no per oggetto, dopo la regola locale', shape: 'choice', writes: NOTHING },
  // T786 (ADR-0426): what a module asks with `council.ask`, three kinds and no other (`LUA_ASKS`, contract.ts). They write nothing in the
  // universe: the answer goes to the module as an event. Their free text is treated as a wanderer's: the choice to Jev only along a route that
  // keeps nothing (else the module's rule), the line and the text to a model only along such a route.
  { compito: 'lua.choose', agente: 'narrator', modo: 'diretta', coefficiente: 'scripts', via: 'decide', freeText: true, nota: 'una scelta fra le opzioni che un modulo dà, con la sua regola come pavimento: una decisione chiusa, con la guardia sul suo testo nella stessa chiamata', shape: 'choice', writes: NOTHING },
  { compito: 'lua.say', agente: 'narrator', modo: 'diretta', coefficiente: 'scripts', freeText: true, nota: "una battuta di al più 280 caratteri che un modulo chiede per qualcuno del mondo; con l'Attore acceso la fa l'Attore; col testo libero solo su una via che non conserva niente", shape: 'json', writes: NOTHING, maxOutputTokens: 8_192 },
  { compito: 'lua.write', agente: 'narrator', modo: 'diretta', coefficiente: 'scripts', freeText: true, nota: 'un titolo e un testo di al più 600 caratteri che un modulo chiede (un avviso, una lettera, le notizie); col testo libero solo su una via che non conserva niente', shape: 'json', writes: NOTHING, maxOutputTokens: 8_192 },
];

/**
 * The wanderer's own requests to the Council (T665, ADR-0349): conversations and direct requests, whose answer a menu or a panel offers. Without
 * the Council (`Kernel.councilAbsent`) the kernel does without them, from what is written; a server tells its client which ones are missing.
 */
export const WANDERER_TASKS = ['action.judge', 'craft.free', 'craft.judge', 'text.examine', 'text.read', 'npc.reply', 'agent.chat'] as const;

const CENSUS_BY_TASK = new Map(CENSUS.map((c) => [c.compito, c]));

/** The lanes of a task (T771, ADR-0417), or undefined for a task the census does not name: such a task writes nowhere. */
export const taskWrites = (task: string): readonly string[] | undefined => CENSUS_BY_TASK.get(task)?.writes;

/** Output token ceiling for a task (strips any `:specialty` suffix); unknown or absent tasks fall back to `DEFAULT_MAX_OUTPUT_TOKENS` (8 192). */
export function maxOutputTokensFor(task: string | undefined): number {
  if (typeof task !== 'string' || !task) return DEFAULT_MAX_OUTPUT_TOKENS;
  const base = task.split(':')[0];
  return CENSUS_BY_TASK.get(base)?.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS;
}

/** Whether what the kernel writes with the answer of a task may go to a path of the universe: inside one of its lanes, and inside what the Council may change at all. */
export const taskMayWrite = (task: string, path: string): boolean => inLanes(taskWrites(task) ?? NOTHING, path);

/** The knob of a closed decision (ADR-0157), or undefined: a task the census does not name as a decision is never asked to the layer. */
export const decisionKnob = (task: string): CoefficientKey | undefined => CENSUS.find((c) => c.compito === task && c.via === 'decide')?.coefficiente;

/**
 * Whether a decision's state carries the free text of a wanderer (D45.3, D55.2): such a call leaves the kernel only along a route that keeps
 * nothing of what it reads (`keepsNothing`, OpenRouter with `provider.zdr`, ADR-0204); along any other the local models answer with the rule.
 */
export const freeTextDecision = (task: string): boolean => !!CENSUS.find((c) => c.compito === task && c.via === 'decide')?.freeText;

/**
 * The knobs the Council applies to a call itself (T247): what they do not let through goes to the local models. Not the knob of the new places
 * (T668): no place is a call any more, and it is the rhythm of the enrichment, applied by its director to its ceiling.
 */
export const RATIONED_KEYS: readonly CoefficientKey[] = ['words', 'looks', 'actions', 'magic', 'death', 'studio'];

/**
 * The knob that rations a task, if the Council rations it. `forge.fix` is not here: a local repair would empty the module, so the kernel does not
 * ask. Nor the enrichment's tasks (T666; the quarter of a region too, T668): the knob of the new places is their rhythm already, applied by the director to its ceiling; rationed
 * again, a share of them would go to the local models, which write no library of another world.
 */
export const rationedKnob = (task: string): CoefficientKey | undefined => {
  if (task.startsWith('library.') || task === 'region.quarter') return undefined;
  const k = CENSUS.find((c) => c.compito === task)?.coefficiente;
  return k && RATIONED_KEYS.includes(k) ? k : undefined;
};

/**
 * The knob of a task whose call, at 0, goes to the local models whatever else thins it: every row of the census but the Genesis's and
 * `forge.fix` (which the kernel keeps itself). The indirect ones are thinned where they arise (ADR-0085), but what the wanderer causes
 * (a name for who they talk to, an item they mention) comes here too, and 0 means no call.
 */
export const knobOfTask = (task: string): CoefficientKey | undefined => (task === 'forge.fix' ? undefined : CENSUS.find((c) => c.compito === task)?.coefficiente);

/**
 * How many calls of a knob go through: with `c` of 0.5 one in two, always in the same order, never by a draw (ADR-0055):
 * the share accumulates and every whole one is a call.
 */
export class Rationing {
  private carried = new Map<CoefficientKey, number>();

  allows(key: CoefficientKey, c: number): boolean {
    if (c >= 1) return true;
    if (c <= 0) return false;
    const n = (this.carried.get(key) ?? 0) + c;
    const through = n >= 1 - 1e-9;
    this.carried.set(key, through ? n - 1 : n);
    return through;
  }
}

const PRESETS: Record<string, Coefficients> = { 'low detail': LOW_DETAIL.coefficients, low: LOW_DETAIL.coefficients, pieno: FULL_DETAIL, full: FULL_DETAIL };

/** A coefficient from what universe.json says: a number, «0,5», «50%»; clamped to 0-1, `absent` (1) when it says nothing. */
function one(v: unknown, absent = 1): number {
  let n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v.trim().replace(',', '.').replace(/%$/, '')) / (/%\s*$/.test(v) ? 100 : 1) : NaN;
  if (!Number.isFinite(n)) return absent;
  if (n > 1 && n <= 100 && typeof v === 'string') n /= 100;
  return Math.round(Math.max(0, Math.min(1, n)) * 100) / 100;
}

/** The coefficients of `ai.coefficienti`, whatever it says: an object (unknown keys dropped), or a preset's name. */
export function repairCoefficients(raw: unknown): Coefficients {
  if (typeof raw === 'string') return { ...(PRESETS[raw.trim().toLowerCase().replace(/[-_«»"]/g, ' ').replace(/\s+/g, ' ')] ?? repairCoefficients(undefined)) };
  // The keys of the contract 0.2 (`trame`, `vite`) read internal (T307b).
  const r = internalCoefficients((raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>);
  return Object.fromEntries(COEFFICIENT_KEYS.map((k) => [k, one(r[k], ABSENT[k] ?? 1)])) as Coefficients;
}

/** Whether the coefficients are «Low Detail»'s. */
export const isLowDetail = (c: Coefficients) => COEFFICIENT_KEYS.every((k) => c[k] === LOW_DETAIL.coefficients[k]);

/** A rhythm of `base` stretched by a coefficient: every `base / c` (Infinity at 0). */
export const stretch = (base: number, c: number): number => (c <= 0 ? Infinity : Math.max(base, Math.round(base / c)));

/** Whether the `n`-th occurrence of something that happens every `base` happens with the coefficient. */
export const onBeat = (n: number, base: number, c: number): boolean => {
  const every = stretch(base, c);
  return Number.isFinite(every) && n > 0 && n % every === 0;
};

/** How the Sculptor works for a coefficient of revisions: programs for the simple things, a revision, the Artist. */
export function sculptPlan(c: number): { semplici: number; revisione: boolean; giudizio: boolean } {
  return { semplici: c >= 0.75 ? 2 : 1, revisione: c >= 0.5, giudizio: c >= 0.25 };
}

/** Seconds of pause after a piece of music, for the coefficient of pieces (Infinity at 0: the music there is). */
export const pieceGap = (c: number): number => (c <= 0 ? Infinity : Math.round(120 / c));

/** Seconds of pause after an interior, for the coefficient of interiors (T410; Infinity at 0: the buildings stay bare), as after a model. */
export const interiorGap = (c: number): number => (c <= 0 ? Infinity : Math.round(60 * (1 / c - 1)));

/** Seconds of pause after a model, for the coefficient of models (Infinity at 0: generic models only). */
export const modelGap = (c: number): number => (c <= 0 ? Infinity : Math.round(60 * (1 / c - 1)));

/**
 * The programs of the trades the Narrator writes in the first hour of a world at the knob's 1 (T245g): one every `JOB_GAP` seconds at most;
 * after it almost none (a cost once per universe, at most `MAX_WRITTEN_JOBS` in its life). The estimate counts the first hour.
 */
export const JOBS_FIRST_HOUR = 20;

/**
 * The forks of an hour (T245h): of the individuals at work in sight (about six, the people near a wanderer), the share of the phases in which a
 * task of theirs fails (what it needs is missing, the way is shut): an assumption until a run says it (the trades that take or make, the cook,
 * the smith, the merchant, meet one when the deposit is empty, the others hardly ever). A model chooses at most one every `FORK_GAP` seconds and
 * one an individual every phase at the knob's 1 (`forkEvery`), the seed the rest.
 */
export const FORKS_SEEN = { people: 6, share: 0.3 };
/**
 * The long lives of an hour (T245i): the individuals near a wanderer whose chronicle grows (a fork a day, a venture, an event), each thinking it
 * over every `stretch(3, lives)` days of the world; and the calendar's events, at most one a day, about one day in two with one (`LIFE_CHANCE`
 * draws more candidates than it lets through), told one in `lives`. Assumptions until a run says them.
 */
export const LIVES_SEEN = { reflecting: 20, eventShare: 0.5 };
/** Tokens of an `npc.choose` call: one question with its options (about 300), the state of the individual. */
const CHOOSE_WEIGHT = { prompt: 500, cached: 0, output: 0 };

// The estimate of an hour of play: what a wanderer usually does in an hour, and what a call usually weighs. They are
// assumptions, said as such on the screen; the usage log (`kernel.usage`) says what was really spent. The places, the things on their ground,
// the people and the structures (T488, ADR-0245) are what the walk of the first run of the beta asked for with the reach: its path walked
// again offline in 18 minutes, the local models answering as Gemini did in the run (`lab/scripts/sessione-cammino.ts`,
// `lab/banco/run-1/sessione-dopo.json`, `lab/banco/run-1/consumi.md`); the run itself, before the reach, asked for 870 places an hour.
export const HOUR = {
  /**
   * New places an hour of walking loads (60 in 18 minutes within the reach, T488). Since T668 (ADR-0352) the kernel composes them from the
   * library: they cost no call, and nothing below is counted by place any more.
   */
  luoghi: 200,
  /** Days of the world (10 minutes each). */
  giorni: 6,
  /**
   * Individuals made an hour (T668): a composed place has only people of the reserve, written whole by the enrichment; `npc.individuate` is left
   * to the characters of the places the Cartographer planned before, when a wanderer comes near one. An assumption: a few an hour.
   */
  individui: 6,
  /** Seconds out of the hour spent near two people who could talk. */
  vicini: 1800,
  /** Environments walked in that no program names yet. */
  ambientiSenzaBrano: 4,
  /**
   * New things for the places an hour of a young world (T668): the enrichment asks the Forge for one while the catalogue has fewer than
   * `THINGS_FLOOR`, within the ceiling and `ai.maxForges`. No place names unknown things on its ground any more.
   */
  cose: 2,
  /**
   * Structures of a concept not sculpted yet (T397): one program per concept, shared by its sizes and seeds (ADR-0160), so far fewer than the
   * structures the places show; the Sculptor of the structures writes these, the rest of the models are simple things and figures. Since the
   * reuse (T495, ADR-0247) the places wear the structures the world has with a seed of their own; since T668 a new concept comes only from the
   * enrichment (`library.structure`, its share of the contents of the hour) and from the quarters of the regions. The most an hour asks; the
   * ceiling of the lobby (`ai.newStructuresPerHour`, 2) takes the lower of the two.
   */
  strutture: 7,
  /** The models the people ask for (T496): of the individuals made, those of a figure the world has not (6 of 51 in the walk after T495). */
  modelliPersone: 0.12,
  /**
   * The contents an hour of walking asks of the library (T666, ADR-0350): the regions near the way (some 200 places, five or six regions and the
   * commons between them) each wanting its weights, its names or its people once in a while, and the structures and interiors of their roles.
   * An assumption until a run says it; the ceiling of the lobby takes the lower of the two.
   */
  libreria: 10,
  /** What the wanderer asks: words to people, «Altro…» and fabrications, «Esamina» and «Leggi». */
  parole: 20,
  azioni: 8,
  sguardi: 10,
  /**
   * What the modules of a world ask the Council in an hour at the knob's 1 (T786, ADR-0426): an assumption, no world has a module that asks
   * yet. Two modules at their ceiling of six would be twelve; the kinds as `ASK_MIX`.
   */
  domande: 12,
};

/** The kinds among the questions of the modules in the estimate (T786): an assumption, as their number is. */
export const ASK_MIX = { say: 0.5, write: 0.25, choose: 0.25 } as const;

/**
 * The tokens of a call, task by task, measured (T352, from T325): `prompt` the whole input (`countTokens` of Gemini on the requests of
 * 733 real calls rebuilt in neapolis, orichalcum, sidera and valmora), `prefix` its stable part (what the implicit cache may serve),
 * `output` the answer with the thinking where it was measured (`measured`: the walk of T325, or the usage log of the first run of the beta for
 * the tasks of the Forge, of the packs, of the sessions, the sheets and the models, T496: on Flash-Lite the thinking is most of it, two or three
 * times the old guess), else the old guess (500 for a text, 300 for a judgement). To measure them again: `npx vite-node lab/scripts/jev-casi-d-uso.ts -- --contesto --conta` (free), then `-- --rapporto`;
 * the numbers are in `lab/banco/jev/casi-d-uso/riepilogo.md`, «Compito per compito» and «Un'ora di gioco».
 */
export const TOKENS_MEASURED = '2026-11-06';
export interface CallTokens {
  prompt: number;
  prefix: number;
  output: number;
  measured?: boolean;
}
// What one sees of what a task writes (T838, ADR-0458) is counted over what was measured: some 40 tokens of answer for each person, thing or region
// (sixteen in a pack, eight in the nuclei of a land) and 120 of the schema that asks it.
export const CALL_TOKENS: Record<string, CallTokens> = {
  'council.session': { prompt: 8042, prefix: 7362, output: 1124, measured: true },
  'forge.concept': { prompt: 9474, prefix: 8152, output: 1727, measured: true },
  'forge.physics': { prompt: 2807, prefix: 2283, output: 404, measured: true },
  /**
   * The prompt of the runs of six universes (T767, `docs/design/confine-kernel-universo.md` § 7.3: 18 600-19 000 tokens of Claude, 7 500-8 400 of
   * them from the cache), four times T325's: the reference of the API grew with the primitives. The prefix is the one of which the cache served
   * that much; the output is Flash-Lite's with its thinking (Claude's answers 900-1 250). Then what the Engineer's role and reference grew since
   * those runs (15 976 characters then, 81 702 with the reference of 28/12, the traffic of T839, the money of T855, the timers of T854 and the data of a thing of T856 in it, `npm run contratto -- --riferimento`,
   * some 18 800 tokens more at 3.5 characters each, all in the stable prefix `ROLE_TAILS`), the schema of the panels (560), and the changing world
   * context in the prompt (`engineerContext`: 3 250 characters on the seed with its library, ~930 tokens, up to 1 370 at the 4 800-character ceiling, never in the
   * prefix). Reckoned, not measured again.
   */
  'forge.code': { prompt: 39150, prefix: 32150, output: 2259, measured: true },
  'forge.review': { prompt: 7877, prefix: 7359, output: 640, measured: true },
  /** Never called in those universes: the same system and world context as `forge.code`, the module to repair and its answer (T777), a guess. */
  'forge.fix': { prompt: 39350, prefix: 32150, output: 1100 },
  'content.items': { prompt: 9525, prefix: 8157, output: 4230, measured: true },
  'content.physics': { prompt: 2460, prefix: 2253, output: 1393, measured: true },
  'content.review': { prompt: 7453, prefix: 7328, output: 1086, measured: true },
  'content.recipes': { prompt: 9124, prefix: 8186, output: 3999, measured: true },
  'content.define': { prompt: 8901, prefix: 8197, output: 1419, measured: true },
  'npc.individuate': { prompt: 8649, prefix: 5762, output: 2172, measured: true },
  // The line of the weather (T813), ~15 tokens, counted over what was measured.
  'npc.dialogue': { prompt: 6694, prefix: 5762, output: 500 },
  'npc.reply': { prompt: 7373, prefix: 5762, output: 842, measured: true },
  'npc.sheet': { prompt: 7131, prefix: 5941, output: 1786, measured: true },
  'plot.weave': { prompt: 8714, prefix: 5941, output: 500 },
  /**
   * T245g, measured on a copy of valmora with real calls on the direct route to Anthropic (`lab/scripts/mestieri-narratore.ts`, Haiku 5.5 for
   * Flash-Lite, 02/12, `lab/banco/mestieri-narratore/misura.md`): 6 programs of 4 trades and 2 ventures. The role, the principles and the
   * bible are the prefix the cache served; the lists of the terrains, the items (most of it) and the programs the rest. Tokens of Claude.
   */
  'job.program': { prompt: 18500, prefix: 11800, output: 1800, measured: true },
  'venture.plan': { prompt: 13400, prefix: 11800, output: 900, measured: true },
  /**
   * T245h, measured on a copy of valmora with real calls on the direct route to Anthropic (`lab/scripts/bivi-npc.ts`, 03/12,
   * `lab/banco/bivi/misura.md` and `misura-attore.md`): 6 forks played by the Narrator (Haiku 5.5), 6 by the Actor (Sonnet 5.5) from the sheet.
   * The role, the principles and the bible are the prefix; the persona or the sheet, the character and the options the rest. Tokens of Claude.
   */
  'npc.decide': { prompt: 8500, prefix: 7000, output: 100, measured: true },
  /**
   * T245i, measured on a copy of valmora made 90 days older with real calls on the direct route to Anthropic (`lab/scripts/vite-npc.ts`, 03/12,
   * `lab/banco/vite/misura.md`): 18 events told and 4 reflections by the Narrator (Haiku 5.5). The role, the principles and the bible are the
   * prefix; the chronicle, the opinions, the bonds the rest. Tokens of Claude.
   */
  'npc.reflect': { prompt: 13550, prefix: 12480, output: 630, measured: true },
  'npc.life': { prompt: 12300, prefix: 12000, output: 215, measured: true },
  'action.judge': { prompt: 8632, prefix: 6179, output: 756, measured: true },
  'text.examine': { prompt: 7380, prefix: 6124, output: 500 },
  'model.sculpt': { prompt: 8997, prefix: 4678, output: 1900, measured: true },
  /** With the photo (about 1.100 tokens). */
  'model.judge': { prompt: 2876, prefix: 1548, output: 412, measured: true },
  'sound.compose': { prompt: 5597, prefix: 2388, output: 3000 },
  /**
   * Not in the walk (T410): the bakery of the seed's village sculpted offline, two seeds, 13 pieces of furniture, about 2.200 tokens at 4
   * characters a token (1.650 of instructions: role, principles, style, catalogue), a little more for the bible of a real world; the output
   * T303 measured on Opus (172-221 tokens of rules).
   */
  'interior.design': { prompt: 2600, prefix: 1650, output: 220 },
  /**
   * T472, offline on the seed (`lab/scripts/parti-mondo.ts --conta`, `docs/design/scultori-specializzati/misure-s6.md`): the system of the trade
   * (the core and its section, the principles, the «Lingua», the style; no examples) and the program with its lines numbered, 7 035 tokens in
   * the mean of 16 requests, 4 820 of them the system; the output not measured: a few lines (the part's lines, its letters, its contract, some
   * 200 tokens) with the thinking of a short task.
   */
  'model.part': { prompt: 7000, prefix: 4800, output: 1200 },
  /**
   * T666, measured on a copy of neapolis with real calls of Flash-Lite straight to Google (`lab/scripts/arricchimento.ts`, 04/12,
   * `lab/banco/arricchimento/misura.md`): 12 contents, 13 calls, 0,041 $. The Cartographer's role, the principles and the bible are the prefix
   * (what the implicit cache served from the second call on); the output with Flash-Lite's thinking (a role's interior thinks five times what it
   * writes). The concept of a structure was not in the run (the knob of the models at 0): the Cartographer's prefix and a short answer, a guess.
   */
  'library.region': { prompt: 6820, prefix: 3700, output: 620, measured: true },
  'library.names': { prompt: 6800, prefix: 3800, output: 1900, measured: true },
  'library.people': { prompt: 11370, prefix: 8600, output: 4620, measured: true },
  'library.interiors': { prompt: 2850, prefix: 1650, output: 1220, measured: true },
  // T834; with the signs of the houses (T836) and the vehicles, the furniture and the rooms (T823), as a world born before asks them all: 3 290 tokens of answer measured with Opus on a copy of neapolis.
  'library.props': { prompt: 6500, prefix: 1700, output: 3300 },
  'library.structure': { prompt: 6600, prefix: 3700, output: 400 },
  /** T795: the Cartographer's role, the guide of the family, the world's lists and the example (36 000 characters on the seed, 3.5 a token), the answer a program and its voice with its thinking; reckoned, no real call. */
  'library.precinct': { prompt: 10300, prefix: 8300, output: 3200 },
  'library.delve': { prompt: 9900, prefix: 8300, output: 3000 },
  'library.work': { prompt: 17900, prefix: 13500, output: 3500 },
  /** ADR-0360: batch rename of terrestrial items in a non-Earth universe (same Narrator prefix as content.define). */
  'library.renameItems': { prompt: 8800, prefix: 8100, output: 1400 },
  /** T855 (ADR-0463), measured on the three worlds of T743 (Haiku 5.5 through the queue, 28/12, `lab/banco/moneta/README.md`). Tokens of Claude. */
  'library.currency': { prompt: 17700, prefix: 16000, output: 750, measured: true },
  /** T838 (ADR-0458), measured on a copy of neapolis with the round of the texts (`--rigenera testi`, Haiku 5.5 through the queue, 27/12): twenty glances a call. Tokens of Claude. */
  'library.glance': { prompt: 18980, prefix: 17200, output: 1190, measured: true },
  /**
   * T786 (ADR-0426), measured with real calls of Flash-Lite straight to Google on the seed's world (`lab/scripts/domande-lua-prova.ts`,
   * 24/12, `lab/banco/domande-lua/prova.md`): 6 lines and 4 texts made of references. The Narrator's role, the principles, the head of the
   * bible, the canon and the lexicon are most of the prompt (the short context, `brief`); `prefix` is what the implicit cache served of it
   * (2 300 tokens from the second call on, at Flash-Lite's share). The output is mostly thinking (550-900 tokens for a line of 50): of `lua.write` 683 straight to Google
   * and 697 on OpenRouter (T827, `prova-openrouter.md`), not the 480 written at first, which left the thinking out.
   */
  'lua.say': { prompt: 4270, prefix: 2880, output: 750, measured: true },
  'lua.write': { prompt: 4250, prefix: 2880, output: 690, measured: true },
};
/**
 * The share of the stable prefix Google's implicit cache serves, model by model (T496, D68.2a), measured on the usage log of the first run of the
 * beta (`orichalcum`, 20-21/11, 586 calls of Flash-Lite, 17 of Argon, 24 of 3.5 Flash) and on T473's bench of the specialties
 * (`lab/banco/specialita/README.md`, «La cache»): the tokens served over the prefix of `CALL_TOKENS`. Flash-Lite serves most of it (63 % of the
 * whole input in the run, 0,8 of the prefix), Argon almost nothing (0 in the run, 1-5 % of the input on the bench), 3.5 Flash nothing with the
 * photo, 3.8 Flash some (0 in the run's five sculptures, 16-18 % of the input on the bench: a quarter of the prefix). A model not measured
 * takes `IMPLICIT_CACHE_SHARE` (T325's mixed sessions; so Opus and Fable on OpenRouter, whose prefix the marks of T468 keep: T473 read it from
 * the cache on calls in a row, never measured over a session); `CACHE_MEASURED` is the day of the numbers. To measure them again: the usage log of a world
 * that played (`world/usage.json`, `cached` over `prompt` task by task) and `lab/banco/run-1/consumi.md` § 7.
 */
export const CACHE_MEASURED = '2026-11-22';
export const IMPLICIT_CACHE_SHARE = 0.6;
export const IMPLICIT_CACHE: Readonly<Record<string, number>> = {
  'gemini-3.1-flash-lite': 0.8,
  'gemini-3.8-flash': 0.25,
  'gemini-3.5-flash': 0,
  'gemini-4-argon': 0.05,
  // T577's paid round (`lab/banco/taglie/modelli/neon.md` § 2): 2 calls of 43 read 8 423 tokens each from the cache, 2,2 % of the input, some
  // 5 % of the prefix; measured on 29/11.
  'gemini-4-neon': 0.05,
};
/** The share of the stable prefix the implicit cache serves on a model (`IMPLICIT_CACHE`, else the unmeasured one). */
export const implicitCacheShare = (model: string): number => IMPLICIT_CACHE[model] ?? IMPLICIT_CACHE_SHARE;
/** The calls of a Forge, of an item pack: their tokens are the mean of their tasks. */
const FORGE_TASKS = ['forge.concept', 'forge.physics', 'forge.code', 'forge.review', 'forge.fix'];
const PACK_TASKS = ['content.items', 'content.physics', 'content.review', 'content.recipes'];

/** The dollars of one call of a task (or the mean of some tasks) on a model; `cachedShare` of the prompt at the cache price instead (the Actor's explicit cache). */
export function callCost(model: string, tasks: string | string[], date?: string, cachedShare?: number): number {
  const list = typeof tasks === 'string' ? [tasks] : tasks;
  const costs = list.map((t) => {
    const w = CALL_TOKENS[t];
    const cached = cachedShare !== undefined ? Math.round(w.prompt * cachedShare) : Math.round(w.prefix * implicitCacheShare(model));
    return costOf(model, { prompt: w.prompt, cached, output: w.output }, date) ?? 0;
  });
  return costs.reduce((a, b) => a + b, 0) / costs.length;
}
/**
 * The Actor with its explicit cache (T351, ADR-0186): of a call, the share of the prompt its system instructions are (T325 measured 70 % of
 * the Actor's prompt as stable prefix), served at the cache price; the prefix the cache keeps (T325: about 5.400 tokens), written again
 * every `ttl` while the Actor plays, its storage paid for the whole `ttl`.
 */
export const ACTOR_CACHED_SHARE = 0.7;
export const ACTOR_PREFIX_TOKENS = 5400;
/**
 * A structure that grows by rules (T397, from T392's round of Opus 5.5 on 35 calls): about three calls of the Sculptor (the composition, the
 * whole program, a fix), each with the parts of the seed and the views in text (a prompt about twice a model's), of which the system
 * instructions are the stable part, and a long program back. Its own row of the estimate, on the structures' model of the route.
 */
export const STRUCTURE_SCULPT = { calls: 3, prompt: 20000, prefix: 7500, output: 6500 } as const;

/**
 * The enrichment in the estimate (T666, ADR-0350): its row's name; the share of each task among the contents an hour asks and its calls (a new
 * region is its call and its names'), an assumption until a run says it; one call in five sent back once. The packs and the kinds of before, at
 * their knob's 1, an hour of a young world (about what the old rhythms gave: a pack every ten places and the session's cap).
 */
export const ENRICHMENT_LINE = 'Arricchimento della libreria';
export const LIBRARY_MIX: Readonly<Record<string, { share: number; calls: number }>> = {
  'library.region': { share: 0.25, calls: 1.4 },
  'library.names': { share: 0.3, calls: 1 },
  'library.people': { share: 0.3, calls: 1 },
  'library.interiors': { share: 0.05, calls: 1 },
  'library.structure': { share: 0.1, calls: 1 },
};
export const LIBRARY_RESEND = 1.2;
export const PACKS_HOUR = 2;
export const KINDS_HOUR = 2;

/** The new contents an hour (T666): the lobby's `ai.newContentsPerHour` as the kernel reads it, else `NEW_CONTENTS_PER_HOUR`. */
export function newContentsCeiling(ai: Pick<AiConfig, 'newContentsPerHour'>): number {
  const n = ai.newContentsPerHour;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.round(n) : NEW_CONTENTS_PER_HOUR;
}

/** The sessions of the Council an hour at a knob (T666): the first after `SESSION_FIRST`, then one every `SESSION_EVERY` stretched by the knob. */
export function sessionsAnHour(c: number): number {
  return c > 0 ? 1 + Math.floor((3600 - SESSION_FIRST) / (SESSION_EVERY / Math.min(1, c))) : 0;
}

/** The sessions of the Council a session of play holds at most (`Kernel.holdSession`). */
export const MAX_SESSIONS = 4;

/** Calls of a Forge (concept, physics, code, review, and some repair), of an item pack. */
const FORGE_CALLS = 5;
const PACK_CALLS = 4;

/**
 * The reuse of the library before the Sculptor (T349, ADR-0157 §4.1), when Jev decides: the share of the models a world asks for that is
 * of a class that may wear one of the library and has one to wear (`REUSE_ASKED`, measured on an offline Genesis by
 * `lab/scripts/riuso-modelli.ts`), and the share of those Jev finds one that fits (`REUSE_HIT`, the middle of T325's 30-50 %: the bench's cases
 * were chosen to be mostly reusable, 81 %, so they are not the world's). Their product is the share of the sculptures saved.
 */
export const REUSE_ASKED = 0.4;
export const REUSE_HIT = 0.4;
export const REUSE_SHARE = REUSE_ASKED * REUSE_HIT;
/**
 * The parts of the world (T472, ADR-0243): the share of the models sculpted with a vote of at least 6 (`EXAMPLE_SCORE`; T473 measured a mean of
 * 6.0-6.3 with the specialties), and the most requests of a part an hour (two trades asked their two times of a session): a few in the first
 * hours of a universe, none once its trades have their `WORLD_PARTS`. Assumptions, as the hour is.
 */
export const GOOD_MODELS = 0.4;
export const PARTS_PER_HOUR = 4;
/** Tokens of a `model.reuse` question: the thing and the library of its class (about 300 on an offline Genesis; more as the library grows). */
const REUSE_WEIGHT = { prompt: 800, cached: 0, output: 0 };
/** Tokens of a `text.fourthwall` call: four questions (about 450), the world in a line and the text (T313's bench: 569 with a short text). */
const WALL_WEIGHT = { prompt: 900, cached: 0, output: 0 };
/** Tokens of a `text.guard` call: five questions (about 700), the door and a sentence of the wanderer. */
const GUARD_WEIGHT = { prompt: 900, cached: 0, output: 0 };
/**
 * Tokens of a `lua.choose` call (T786): the guard's five questions and the choice with its options, the question of the module; 1 018 and
 * 1 039 measured on Jev with three options (`lab/banco/domande-lua/prova.md`).
 */
const ASK_CHOOSE_WEIGHT = { prompt: 1050, cached: 0, output: 0 };

/** What a structure of a new concept costs on a model (T397's weights, `STRUCTURE_SCULPT`): about three calls; 0 for a model off the list. */
export function structureCost(model: string, date?: string): number {
  const call = costOf(model, { prompt: STRUCTURE_SCULPT.prompt, cached: Math.round(STRUCTURE_SCULPT.prefix * implicitCacheShare(model)), output: STRUCTURE_SCULPT.output }, date) ?? 0;
  return STRUCTURE_SCULPT.calls * call;
}

/**
 * The three tiers of the structures' Sculptor as the Genesis and the lobby show them (T398): on a route, on a day, the model a tier writes the
 * structures with and what one of them costs. On Google's route every tier is Argon, Neon from 1/12 (only Gemini there).
 */
export interface TierView {
  tier: SculptorTier;
  name: string;
  model: string;
  perStructure: number;
}
export const TIER_NAMES: Readonly<Record<SculptorTier, string>> = { standard: 'standard', strong: 'performante', max: 'massimo' };
export function sculptorTiers(ai: Pick<AiConfig, 'sculptors'>, route: AiRoute = 'google', date?: string): TierView[] {
  return (Object.keys(TIER_NAMES) as SculptorTier[]).map((tier) => {
    const model = sculptorsOn(internalSculptors(ai.sculptors ?? {}), route, date, tier).structure;
    return { tier, name: TIER_NAMES[tier], model, perStructure: structureCost(model, date) };
  });
}

/**
 * The three tiers of the Engineer as the Genesis and the lobby show them (T777): on a route, on a day, the model a tier writes the code with, what
 * a request costs (the code and a correction, as the hour counts them) and the most it spends on that model (none where it is the Council's own).
 */
export interface EngineerTierView {
  tier: EngineerTier;
  name: string;
  model: string;
  perRequest: number;
  ceiling?: number;
  /** Where a mechanic is written in turns at this tier with this model (T788): how many at most, what it usually costs and the most it spends. */
  turns?: { turns: number; ceiling: number; usual: number };
}
export function engineerTiers(ai: Pick<AiConfig, 'textModel'>, route: AiRoute = 'google', date?: string): EngineerTierView[] {
  return (Object.keys(TIER_NAMES) as EngineerTier[]).map((tier) => {
    const own = engineerModel(ai.textModel, route, tier, date);
    const model = own ?? ai.textModel;
    const perRequest = callCost(model, 'forge.code', date) + callCost(model, 'forge.fix', date);
    const turns = engineerTurns(tier, model);
    return { tier, name: TIER_NAMES[tier], model, perRequest, ...(tier === 'standard' || !own ? {} : { ceiling: ENGINEER_CEILING[tier] }), ...(turns ? { turns } : {}) };
  });
}

/** The new programs of the structures an hour (T495, ADR-0247): the lobby's `ai.newStructuresPerHour` as the kernel reads it, else 2. */
export function newStructuresCeiling(ai: Pick<AiConfig, 'newStructuresPerHour'>): number {
  const n = ai.newStructuresPerHour;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.round(n) : NEW_STRUCTURES_PER_HOUR;
}

export interface HourLine {
  voce: string;
  modo: 'diretta' | 'indiretta' | 'non regolabile';
  chiamate: number;
  dollari: number;
}

/**
 * What an hour of play usually costs with this configuration: the calls of every kind and their dollars, on the
 * prices of today. The budgets of `ai` (per session) cap what the world does by itself.
 */
export function hourlyEstimate(ai: AiConfig, date?: string, opts: { decisions?: boolean; guards?: boolean; route?: AiRoute } = {}): { righe: HourLine[]; chiamate: number; dollari: number } {
  const c = repairCoefficients(ai.coefficients);
  // The structures' Sculptor depends on the route (T397): Argon until 30/11, then Neon on Google's (T590), Opus 5.5 on OpenRouter.
  const sc: SculptorAiModels = sculptorsOn(internalSculptors(ai.sculptors ?? {}), opts.route ?? 'google', date, repairSculptorTier(ai.sculptorTier));
  const actor = repairActor(ai.actor);
  const text = (n: number, task: string | string[]) => n * callCost(ai.textModel, task, date);
  // The Forge's calls (T777): the Engineer's share of them on the model of its tier, the others on the Council's.
  const engineer = engineerModel(ai.textModel, opts.route ?? 'google', repairEngineerTier(ai.engineerTier), date) ?? ai.textModel;
  const forged = (n: number) => (n * FORGE_TASKS.reduce((d, t) => d + callCost(ENGINEER_TASKS.includes(t) ? engineer : ai.textModel, t, date), 0)) / FORGE_TASKS.length;
  // Who plays the people: the Actor's model when the option is on (T157), else the text model.
  // With the Actor's explicit cache (T351) the stable part of its prompt is paid at the cache price.
  const actorCache = actor.on && cacheable(actor.model, date);
  const played = (n: number, task: string) => n * callCost(actor.on ? actor.model : ai.textModel, task, date, actorCache ? ACTOR_CACHED_SHARE : undefined);
  const H = HOUR;
  const rows: HourLine[] = [];
  const add = (voce: string, modo: HourLine['modo'], chiamate: number, dollari: number) => rows.push({ voce, modo, chiamate: Math.round(chiamate * 10) / 10, dollari });

  // The places cost nothing (T668, ADR-0352): the kernel composes them. The knob of the new places is the rhythm of the enrichment, the row below.
  // The enrichment of the library (T666, ADR-0350): what an hour of walking asks of it (`H.libreria`), within «Contenuti nuovi all'ora» times the
  // knob of the new places; the rhythms of before share what is left of the ceiling, in the director's order (a kind, the items, a session).
  const ceiling = contentsCeiling(newContentsCeiling(ai), c.chunks);
  const library = Math.min(ceiling, H.libreria);
  const mix = Object.entries(LIBRARY_MIX) as Array<[string, { share: number; calls: number }]>;
  const perContent = mix.reduce((n, [, m]) => n + m.share * m.calls, 0) * LIBRARY_RESEND;
  add(ENRICHMENT_LINE, 'diretta', library * perContent, mix.reduce((d, [task, m]) => d + text(library * m.share * m.calls * LIBRARY_RESEND, task), 0));
  let left = Math.max(0, ceiling - library);
  const kinds = Math.min(c.inhabitants > 0 ? KINDS_HOUR * Math.min(1, c.inhabitants) : 0, ai.maxCast ?? 3, left);
  left -= kinds;
  add(COEFFICIENT_INFO.inhabitants.nome, 'indiretta', kinds * FORGE_CALLS, forged(kinds * FORGE_CALLS));
  // The new things of the places (T668): asked by the enrichment, within the Forge's cap of the session.
  const fresh = Math.min(c.entities > 0 ? H.cose * Math.min(1, c.entities) : 0, ai.maxForges, left);
  left -= fresh;
  const packs = Math.min(c.packs > 0 ? PACKS_HOUR * Math.min(1, c.packs) : 0, ai.maxPacks ?? 4, left);
  left -= packs;
  add(COEFFICIENT_INFO.packs.nome, 'indiretta', packs * PACK_CALLS, text(packs * PACK_CALLS, PACK_TASKS));
  // At most four sessions a session of play (`Kernel.holdSession`): the first after three minutes, then one a day of the world.
  const sessions = Math.min(sessionsAnHour(c.sessions), MAX_SESSIONS, left);
  add(COEFFICIENT_INFO.sessions.nome, 'diretta', sessions * (1 + FORGE_CALLS / 2), text(sessions, 'council.session') + forged((sessions * FORGE_CALLS) / 2));
  add(COEFFICIENT_INFO.entities.nome, 'indiretta', fresh * FORGE_CALLS, forged(fresh * FORGE_CALLS));
  const people = H.individui * c.people;
  add(COEFFICIENT_INFO.people.nome, 'indiretta', people * 1.2, text(people * 1.2, 'npc.individuate'));
  const talks = c.dialogues <= 0 ? 0 : (H.vicini / (40 / c.dialogues)) * Math.min(1, c.people * 1.5);
  add(COEFFICIENT_INFO.dialogues.nome, 'diretta', talks, played(talks, 'npc.dialogue'));
  // The Actor's sheets: one per individual heard for the first time (a conversation, a dialogue), never more than the people met.
  if (actor.on) {
    const sheets = Math.min(people, (H.parole * c.words) / 2 + talks);
    add("Schede dei personaggi (l'Attore acceso)", 'indiretta', sheets, text(sheets, 'npc.sheet'));
  }
  // The explicit cache of the Actor (T351): written once a `ttl` while it plays, paid by everybody (`comune`).
  if (actorCache && talks + H.parole * c.words > 0) {
    const ttl = EXPLICIT_CACHE.ttl;
    const writes = 3600 / ttl;
    const write = costOf(actor.model, { prompt: ACTOR_PREFIX_TOKENS, output: 0, stored: (ACTOR_PREFIX_TOKENS * ttl) / 3600 }, date) ?? 0;
    add("Cache dell'Attore (scrittura e conservazione)", 'non regolabile', writes, writes * write);
  }
  const plots = c.plots <= 0 ? 0 : H.giorni / Math.max(4, stretch(1, c.plots));
  add(COEFFICIENT_INFO.plots.nome, 'diretta', plots * 1.3, text(plots * 1.3, 'plot.weave'));
  // With Jev (T350), the fourth wall on what the Council writes for the world: a concept, an individual, a sheet, a plot; four questions each.
  if (opts.decisions && c.sessions > 0) {
    const walls = fresh + kinds + people + plots * 1.3;
    add('Quarta parete sui testi nuovi (Jev)', 'indiretta', walls, walls * (costOf(JEV_MODEL, WALL_WEIGHT, date) ?? 0));
  }
  // Models: what is missing comes from new kinds, packs and structures; the pause between two of them caps it. Of the structures only the new
  // concepts (T495): the others wear a program the world has, with no call; never more an hour than the lobby's ceiling.
  const gap = modelGap(c.models);
  const structuresWanted = Math.min(H.strutture, library * (LIBRARY_MIX['library.structure']?.share ?? 0) + 1, newStructuresCeiling(ai));
  const wanted = (kinds + fresh + packs * 2 + people * H.modelliPersone + structuresWanted) * (c.models > 0 ? 1 : 0);
  let models = Math.min(wanted, Number.isFinite(gap) ? 3600 / (40 + gap) : 0, ai.maxModels ?? 40);
  const plan = sculptPlan(c.reviews);
  // The structures of a new concept (T397, T495) come first within the models of the hour (they come in reach and the ceiling holds them); the
  // reuse of the library thins them as the rest.
  const structureShare = models > 0 ? Math.min(structuresWanted, models) / models : 0;
  // With Jev (T349) a share of them wears a model of the library: asked once each, not sculpted nor judged.
  const asked = opts.decisions ? models * REUSE_ASKED : 0;
  if (opts.decisions) {
    add('Riuso dei modelli della libreria (Jev)', 'diretta', asked, asked * (costOf(JEV_MODEL, REUSE_WEIGHT, date) ?? 0));
    models -= asked * REUSE_HIT;
  }
  // The structures on their own model (T397); the rest half simple things, half figures (a revision for half of them).
  const structures = models * structureShare;
  const others = models - structures;
  const writes = others * (0.5 * plan.semplici + 0.5 * (1 + (plan.revisione ? 0.5 : 0))) + structures * STRUCTURE_SCULPT.calls;
  const judges = plan.giudizio ? writes : 0;
  const sculptCost =
    others * (0.5 * plan.semplici * callCost(sc.simple, 'model.sculpt', date) + 0.5 * (1 + (plan.revisione ? 0.5 : 0)) * callCost(sc.figure, 'model.sculpt', date)) +
    structures * structureCost(sc.structure, date);
  add(COEFFICIENT_INFO.models.nome, 'diretta', writes, sculptCost);
  add(COEFFICIENT_INFO.reviews.nome, 'diretta', judges, judges * callCost(sc.artist, 'model.judge', date));
  // The parts of the world (T472): a request on the model of the thing for a share of the good ones, within the most an hour asks.
  const parts = plan.giudizio ? Math.min(models * GOOD_MODELS, PARTS_PER_HOUR) : 0;
  const partCost = structureShare * callCost(sc.structure, 'model.part', date) + (1 - structureShare) * (0.5 * callCost(sc.simple, 'model.part', date) + 0.5 * callCost(sc.figure, 'model.part', date));
  add('Parti del mondo', 'diretta', parts, parts * partCost);
  // The Musician: a program for each environment that has none, a third of them sent back once.
  const pause = pieceGap(c.pieces);
  const pieces = Number.isFinite(pause) ? Math.min(H.ambientiSenzaBrano, 3600 / pause, ai.maxPieces ?? 8) * 1.34 : 0;
  add(COEFFICIENT_INFO.pieces.nome, 'diretta', pieces, pieces * callCost(sc.musician, 'sound.compose', date));
  // The Scenografo (T410): an interior for every structure of a new concept the hour sculpts, one in ten sent back once, on the text model.
  const interiors = c.interiors > 0 ? Math.min(H.strutture, structures) * 1.1 : 0;
  add(COEFFICIENT_INFO.interiors.nome, 'diretta', interiors, text(interiors, 'interior.design'));
  // What the wanderer asks: the share of it the knobs let through to the models.
  add(COEFFICIENT_INFO.words.nome, 'diretta', H.parole * c.words, played(H.parole * c.words, 'npc.reply'));
  add(COEFFICIENT_INFO.actions.nome, 'diretta', H.azioni * c.actions, text(H.azioni * c.actions, 'action.judge'));
  add(COEFFICIENT_INFO.looks.nome, 'diretta', H.sguardi * c.looks, text(H.sguardi * c.looks, 'text.examine'));
  // With Jev along a route that keeps nothing (D55.2, ADR-0204): the guard on what the wanderer writes, once for every sentence and free action.
  if (opts.decisions && opts.guards) {
    const guards = H.parole * c.words + H.azioni * c.actions;
    add('Guardie sul testo del viandante (Jev, ritenzione zero)', 'diretta', guards, guards * (costOf(JEV_MODEL, GUARD_WEIGHT, date) ?? 0));
  }
  // The lives of the people (T245g): the programs of the trades the first hour (20 at the knob's 1, then almost none: a cost once per universe)
  // and a venture from a plot every three days of the world, sent back once in three.
  const jobs = c.lives > 0 ? JOBS_FIRST_HOUR * c.lives * 1.5 : 0;
  const ventures = c.lives > 0 ? (H.giorni / stretch(3, c.lives)) * 1.3 : 0;
  // The forks (T245h): the phases of an hour in which an individual in sight meets one, within the rhythm of the knob (a phase at 1, a day at
  // 0.5) and one every 20 s in all; played by the Actor when on, else the Narrator, else (with Jev) a closed decision.
  const phases = H.giorni * 4;
  const forks = c.lives > 0 ? Math.min(FORKS_SEEN.people * phases * FORKS_SEEN.share, FORKS_SEEN.people * phases * Math.min(1, c.lives * c.lives), 3600 / 20) : 0;
  const forkCost = !actor.on && opts.decisions ? forks * (costOf(JEV_MODEL, CHOOSE_WEIGHT, date) ?? 0) : played(forks, 'npc.decide');
  // The long lives (T245i): who thinks over their chronicle (one in five sent back once), the events of the calendar told.
  const reflections = c.lives > 0 ? (LIVES_SEEN.reflecting * H.giorni) / stretch(3, c.lives) * 1.2 : 0;
  const tales = c.lives > 0 ? H.giorni * LIVES_SEEN.eventShare * Math.min(1, c.lives) : 0;
  add(COEFFICIENT_INFO.lives.nome, 'diretta', jobs + ventures + forks + reflections + tales, text(jobs, 'job.program') + text(ventures, 'venture.plan') + forkCost + text(reflections, 'npc.reflect') + text(tales, 'npc.life'));
  // What the modules ask (T786, ADR-0426): the lines by who plays the people, the texts by the Narrator; the choices only where Jev decides along
  // a route that keeps nothing (elsewhere the module's rule answers, at no cost). At the knob's 0, the default, nothing.
  const asks = H.domande * c.scripts;
  const chosen = opts.decisions && opts.guards ? asks * ASK_MIX.choose : 0;
  add(COEFFICIENT_INFO.scripts.nome, 'diretta', asks * (ASK_MIX.say + ASK_MIX.write) + chosen, played(asks * ASK_MIX.say, 'lua.say') + text(asks * ASK_MIX.write, 'lua.write') + chosen * (costOf(JEV_MODEL, ASK_CHOOSE_WEIGHT, date) ?? 0));
  return { righe: rows, chiamate: Math.round(rows.reduce((s, r) => s + r.chiamate, 0)), dollari: rows.reduce((s, r) => s + r.dollari, 0) };
}

/**
 * The models the Genesis screen offers: every priced one that every route has (`tests/openrouter.test.ts`). Not Gemini 4 Neon (T590): OpenRouter
 * does not have it, and it is already the default structures' Sculptor on Google's route from 1/12 (`googleStructure`).
 */
export const pricedAiModels = (): string[] => ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.8-flash', 'gemini-4-argon', 'gemini-3.1-pro-preview'].filter((m) => priceOf(m));
