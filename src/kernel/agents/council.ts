// The Council: the agents that generate the universe. Each agent is a role prompt stored in the
// universe (prompts/agents/<id>.md, so it is rewritable and lives in the corona) plus the slice of
// shared world knowledge it needs. They see each other's work and the Arbiter sends it back when
// narrative, graphics, engine and physics disagree.

import { parseJson, TruncatedAnswer, type AiModels, type Schema, type TextCall, type Thinking } from '../ai/models';
import { answeredBy } from '../ai/usage';
import { MockAiModels } from '../ai/mock';
import { keepsNothing, ruleDecisions, settleDecisions, type DecisionCall, type DecisionModels, type Decisions } from '../ai/decisions';
import { decisionKnob, freeTextDecision, maxOutputTokensFor } from '../coefficients';
import { COMUNE } from '../cards';
import { COUNCIL_PRINCIPLES, FOURTH_WALL_QUESTIONS, FOURTH_WALL_REASONS, FOURTH_WALL_RULE, GUARD_HAZARDS, GUARD_QUESTIONS, guardNote, guardRoute, guardRule, lexiconWords, metaBreak, quoteWanderer, type FourthWallBreak, type GuardDoor, type GuardHazard, type GuardRoute } from '../fourthwall';
import { glanceFault, mendGlance } from '../glance';
import type { FileMap, MagicRune, Spell, TerrainDef } from '../types';
import type { WorldGraph } from '../graph';
import { engineerReference } from '../contract';
import { gameSetupSummary } from '../gameSetup';
import { repairGameSetup } from '../validator';
import { internalAnswer, internalFields, italianName } from '../internalNames';
import { languageBlock, languageOf } from '../language';
import { CAMPAIGN_FILE, campaignPrompt, readCampaign, type CampaignRead } from '../campaign';
import { strataSummary } from '../strata';
import { declaredOf, namesField, namingNote, namingTask, toldNames, undeclaredNames, undeclaredReason, withKnown, type NamingFrame, type NamingSpec } from '../promises';
import { alikeNames } from '../names';
import { DEFAULT_NATURE, isVoid, repairNature, sameNature, STILL_DAY, terrainPhysics, type WorldNature } from '../nature';
import { HYDRO_TEMPERATE, repairHydroPremises, sameHydro } from '../hydro';
import { planetCalled } from '../planets';
import { currencyOf, currencySummary } from '../currency';
import { earthNameIssues, earthNamesDecision, formatWorldLexicon, readWorldLexicon, worldOrigin, worldProperNames, type EarthNameIssue, type WorldWord } from '../worldlexicon';

export type AgentId = 'narrator' | 'cartographer' | 'artist' | 'sculptor' | 'physicist' | 'engineer' | 'arbiter' | 'liaison' | 'actor' | 'musician' | 'scenographer';

/**
 * The agents whose system instructions go in an explicit cache of Gemini (T351, ADR-0186, D45.7): the Actor, on 3.8 Flash, which
 * showed no implicit cache (T325: 15 calls, none served); its focus goes in the prompt. The others stay on the implicit cache.
 */
export const CACHED_AGENTS: ReadonlySet<AgentId> = new Set<AgentId>(['actor']);

/**
 * What the kernel says after the role of an agent, at every call (T771, ADR-0417): for the Engineer the reference of the API, made from the
 * registry of the Contract (`engineerReference`, contract.ts). The same text at every call, so it is part of the stable prefix the cache serves.
 */
export const ROLE_TAILS: Readonly<Partial<Record<AgentId, string>>> = { engineer: engineerReference() };

export const AGENTS: Record<AgentId, { name: string; color: string; sigil: string }> = {
  narrator: { name: 'Narratore', color: '#ffcf5c', sigil: '✒' },
  cartographer: { name: 'Cartografo', color: '#7dd87d', sigil: '⌖' },
  artist: { name: 'Artista', color: '#ff8ad8', sigil: '✎' },
  sculptor: { name: 'Scultore', color: '#ffa65c', sigil: '◈' },
  physicist: { name: 'Fisico', color: '#6fc3ff', sigil: '⚖' },
  engineer: { name: 'Ingegnere', color: '#b9a6ff', sigil: '⚙' },
  arbiter: { name: 'Arbitro', color: '#ff6b6b', sigil: '⚑' },
  liaison: { name: 'Referente', color: '#f2f2f2', sigil: '✉' },
  /** Plays the people with the Narrator's sheets, when the master turns it on (T157, ADR-0116). */
  actor: { name: 'Attore', color: '#5ce0c8', sigil: '◐' },
  /** Writes the sound programs of what the world asks for (T225): in the Artist's house. */
  musician: { name: 'Musicista', color: '#8fb8ff', sigil: '♪' },
  /** Furnishes the Sculptor's buildings with the library's furniture (T410, ADR-0214): in the Artist's house. */
  scenographer: { name: 'Scenografo', color: '#d9a066', sigil: '⌂' },
};

export type FeedKind = 'propone' | 'obietta' | 'approva' | 'corregge' | 'scolpisce' | 'scarta' | 'info' | 'errore';

/** Who wrote what the local models answered (T410, T818): the author the entries of the library keep. */
export const LOCAL_AUTHOR = 'offline';

export interface CallOptions {
  data?: unknown;
  images?: string[];
  temperature?: number;
  /** A model other than the text model (the Sculptor's per class, the Artist's). */
  model?: string;
  thinking?: Thinking;
  /**
   * What the task is about, as nodes of the graph of the world (ids, or names of people, places,
   * things): the agent gets their neighbourhood instead of the whole bible and catalog (T13).
   */
  focus?: string[];
  /** Who pays (T36); default the Council's `payer` for the task. */
  chi?: string;
  /** The Sculptor's specialty the call is for (T468, ADR-0239): it goes with the call into the usage log. */
  specialty?: string;
  /** Hears what the call cost (T777: `EngineerRequest`). */
  onRecord?: TextCall['onRecord'];
  /** Hears who wrote the answer (T818): the model that answered, by whatever route, or `offline` for the local models. Unsaid where the route does not say. */
  onAnswered?: (by: string) => void;
  /**
   * Only the head of the world, as a task with a focus has it (T786): no whole bible and no catalogue, for a short task that needs the
   * tone and the language and not the list of everything.
   */
  brief?: boolean;
  /**
   * The prompt carries free text a wanderer may have written and did not send to the Council themselves (T786, ADR-0426: what a module
   * asks). The call is made only on models that keep nothing of it (`AiModels.keepsNothing`): else it is not made (`KeptRoute`).
   */
  freeText?: boolean;
  /**
   * Fewer tokens of answer than the ceiling of the task (T788: a turn of a request in turns, whose money sizes the answer). An answer cut
   * at a ceiling of its own is not asked again, as one cut at the task's is: it would be cut again and paid again; nor is it a shortfall.
   */
  maxOutputTokens?: number;
}

/**
 * The system of a call and where its stable parts end (T468, ADR-0239): the common part (role, principles, «Lingua», the agent's context),
 * then each part of the task's own instructions (the Sculptor's section, the examples), then what changes at every call (a focus). The same
 * text as ever, the parts joined by a blank line, the empty ones left out; `breaks` are the ends of the stable parts, in characters, where a
 * model that caches only what is marked puts its marks.
 */
export function systemOf(common: ReadonlyArray<string | undefined>, parts: ReadonlyArray<string | undefined>, tail?: string): { system: string; breaks: number[] } {
  let system = common.filter(Boolean).join('\n\n');
  const breaks = system ? [system.length] : [];
  for (const p of parts) {
    if (!p) continue;
    system = system ? `${system}\n\n${p}` : p;
    breaks.push(system.length);
  }
  if (tail) system = system ? `${system}\n\n${tail}` : tail;
  return { system, breaks };
}

export interface FeedEntry {
  time: number;
  from: AgentId | 'kernel';
  to?: AgentId;
  kind: FeedKind;
  text: string;
  task?: string;
}

export interface CatalogEntry {
  id: string;
  name: string;
  kind: string;
  tiles: string[];
  context: string;
}

/** What the agents can know about the universe right now. */
export interface WorldView {
  files: FileMap;
  palette: Record<string, TerrainDef>;
  /** The strata under the ground of this world (T479, ADR-0253), when known. */
  strata?: Record<string, TerrainDef>;
  catalog: CatalogEntry[];
  /** The graph of the world (ADR-0045), for the tasks with a focus. */
  graph?: () => WorldGraph;
}

export interface Bible {
  title: string;
  tone: string;
  summary: string;
  history?: string;
  places: string[];
  characters: string[];
  facts: string[];
  /** Legends and mysteries of the world, told from inside it. */
  mysteries?: string[];
  /** Customs and sayings of this universe that enrich the lexicon (world/lexicon.md) without contradicting it (T65). */
  customs?: string[];
  /** Old bibles: hints that the world was a simulation. No longer used (no meta-game, ADR-0025). */
  cracks?: string[];
}

export function readBible(files: FileMap): Bible | null {
  try {
    // A bible of the contract 0.3 (`titolo`, `luoghi`) reads internal (T308a), as one the Narrator writes with its schema's fields.
    return internalFields('bible', JSON.parse(files['world/bible.json'] ?? 'null'));
  } catch {
    return null;
  }
}

export function bibleSummary(b: Bible | null, full = false): string {
  if (!b) return '(no bible of the world)';
  const list = (xs: string[] | undefined, n: number) => (xs ?? []).slice(-n).map((x) => `- ${x}`).join('\n');
  return [
    `Title: ${b.title}`,
    `Tone: ${b.tone}`,
    `Summary: ${b.summary}`,
    full && b.history ? `History: ${b.history}` : '',
    `Known places:\n${list(b.places, full ? 30 : 12)}`,
    `Known characters:\n${list(b.characters, full ? 20 : 8)}`,
    `Established facts:\n${list(b.facts, full ? 30 : 12)}`,
    b.mysteries?.length ? `Mysteries and legends of the world:\n${list(b.mysteries, 8)}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

/** The head of the bible, for the tasks that bring their own context from the graph. */
export function bibleHead(b: Bible | null): string {
  if (!b) return '(no bible of the world)';
  return [`Title: ${b.title}`, `Tone: ${b.tone}`, `Summary: ${b.summary}`].join('\n');
}

/** Characters of graph context a focused task gets (about 700 tokens), and how many recent rules. */
export const FOCUS_BUDGET = 2800;
const FOCUSED_RULES = 12;

export function paletteSummary(palette: Record<string, TerrainDef>): string {
  return Object.entries(palette)
    .filter(([code]) => code !== '?')
    .map(([code, t]) => {
      const p = terrainPhysics(t);
      const attrs: string[] = [t.color];
      if (isVoid(t)) attrs.push('void', 'no floor', 'no air');
      else if (p.cross === 'swim') {
        attrs.push(`swim${p.depth ? ` (${p.depth})` : ''}`);
        attrs.push(`speed ×${p.pace}`);
        if (p.fatigue !== 3) attrs.push(`fatigue ×${p.fatigue}`);
      } else if (p.cross === 'none') attrs.push('solid');
      else if (t.speed && t.speed !== 1) attrs.push(`speed ×${t.speed}`);
      if (!isVoid(t) && !p.air) attrs.push('no air');
      return `- ${code} = ${t.name} (${attrs.join(', ')})${t.description ? `: ${t.description}` : ''}`;
    })
    .join('\n');
}

/** Rules established while the world was played (world/rules.json): later judgements must respect them. */
export function rulesSummary(files: FileMap, n = 30): string {
  let list: Array<{ text: string; possible: boolean; story: string; effects?: string[] }> = [];
  try {
    list = internalFields('rules', JSON.parse(files['world/rules.json'] ?? '{}')).rules ?? [];
  } catch {
    return '';
  }
  if (!list.length) return '';
  const lines = list.slice(-n).map((r) => `- ${r.text}: ${r.possible ? `possible${r.effects?.length ? ` (${r.effects.join(', ')})` : ''}` : 'not possible'} — ${r.story}`);
  return `## Rules the Council has already established (respect them, be consistent)\n${lines.join('\n')}`;
}

/**
 * The rune canon (world/canon.md): what the people of the world know about runes, plus the magic runes
 * and incantations the universe actually has. Every narrative task gets it, so no story invents new rune
 * behaviours.
 */
export function canonSummary(files: FileMap): string {
  const canon = (files['world/canon.md'] ?? '').replace(/^# .*\n+/, '').trim();
  if (!canon) return '';
  const runes: string[] = [];
  const spells: string[] = [];
  for (const [path, text] of Object.entries(files)) {
    if (!path.endsWith('manifest.json') || !text.includes('"runes"')) continue;
    let m: { runes?: Record<string, MagicRune>; spells?: Record<string, Spell> };
    try {
      m = JSON.parse(text);
    } catch {
      continue;
    }
    for (const [token, r] of Object.entries(m.runes ?? {})) runes.push(`- ${r.glyph} ${r.name} («${token}», ${italianName('elementi', r.element)}): ${r.description}`);
    for (const [seq, sp] of Object.entries(m.spells ?? {})) spells.push(`- ${seq.split(' ').join(' + ')} → ${sp.name}: ${sp.description}`);
  }
  return [
    '## Canon of the runes (always holds: no plot, fact, mystery or dialogue gives the runes behaviours that are not here)',
    canon,
    runes.length ? `### The magic runes of this world\n${runes.join('\n')}` : '',
    spells.length ? `### The known incantations\n${spells.join('\n')}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** The words of the lexicon (world/lexicon.md + world/lexicon.json) no text of the world explains (T65, ADR-0360). */
export function wordsOf(files: FileMap): string[] {
  const seed = lexiconWords(files['world/lexicon.md'] ?? '');
  const own = readWorldLexicon(files).map((w) => w.word);
  return own.length ? [...new Set([...seed, ...own])] : seed;
}

/**
 * The lexicon (world/lexicon.md): how people speak and behave in every universe, whatever the setting, plus
 * the few customs this universe added (bible → usanze) and the words this world coined (world/lexicon.json, ADR-0360).
 * Every narrative task gets it, like the rune canon.
 */
export function lexiconSummary(files: FileMap): string {
  const lexicon = (files['world/lexicon.md'] ?? '').replace(/^# .*\n+/, '').trim();
  const worldWords = formatWorldLexicon(readWorldLexicon(files));
  // What people pay with (T855): who sells says a price in it.
  const money = currencySummary(currencyOf(files));
  if (!lexicon && !worldWords && !money) return '';
  const own = readBible(files)?.customs ?? [];
  return [
    "## Lexicon of the world (always holds: people speak and behave like this, in every age; use it in dialogue, in things and in the bible, never explaining it)",
    lexicon,
    own.length ? `### Customs of this world\n${own.map((l) => `- ${l}`).join('\n')}` : '',
    worldWords,
    money,
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** The game chosen before the Genesis (universe.json → game), as a principle of the Council (ADR-0053). */
export function gameSummary(files: FileMap): string {
  let raw: unknown;
  try {
    raw = internalFields('config', JSON.parse(files['universe.json'] ?? '{}')).game;
  } catch {
    raw = undefined;
  }
  return gameSetupSummary(repairGameSetup(raw));
}

/**
 * The nature of the world (universe.json → nature, T437/T450) as the Council sees it: empty for the default earth-like nature so plain
 * worlds pay zero tokens; otherwise only the non-default laws (geography, sky, day, gravity, breath, relief, climates, planets).
 */
export function natureSummary(files: FileMap): string {
  let raw: Record<string, unknown> = {};
  try {
    raw = internalFields('config', JSON.parse(files['universe.json'] ?? '{}'));
  } catch {
    return '';
  }
  const n: WorldNature = repairNature(raw.nature);
  const h = raw.hydro !== undefined ? repairHydroPremises(raw.hydro) : undefined;
  if (sameNature(n, DEFAULT_NATURE) && (!h || sameHydro(h, HYDRO_TEMPERATE))) return '';
  const lines: string[] = [];
  if (n.geography === 'archipelago') lines.push('- Geography: archipelago of islands in the open sea (bodies swim between shores; hulls sail the sea).');
  else if (n.geography === 'void') lines.push('- Geography: void among the stars — stations (deck plating) and airless asteroids float in the void (~), with capsules docked at every landing.');
  if (n.sky === 'stars') lines.push('- Sky: starry void.');
  if (n.day === STILL_DAY) lines.push('- Light: still artificial light (no sunset; routines follow the station clock).');
  else if (n.day !== DEFAULT_NATURE.day) lines.push(`- Day: ${n.day} seconds.`);
  if (n.gravity !== DEFAULT_NATURE.gravity) lines.push(`- Gravity: ${n.gravity}× earth (jumps scale with 1/g).`);
  if (n.oxygen) lines.push('- Breath: bodies count their oxygen; outside breathable air it runs out (suits with bonus.breath slow it, air tanks with effects.oxygen refill it).');
  if (n.relief === 'true') lines.push('- Relief: true relief with cliffs, terraces and seabeds.');
  if (n.climates?.length) lines.push(`- Climates: ${n.climates.join(', ')}.`);
  if (h?.dryBeds) lines.push('- Waters: arid basins — few rivers, dry arroyo beds where streams vanish, salt lakes in closed hollows.');
  else if (h?.frozen) lines.push('- Waters: frozen rivers and lakes (ice one walks across).');
  else if (h && h.rain < 0.7) lines.push('- Waters: scarce rain and thin streams.');
  if (n.planets?.length) {
    const list = n.planets.map((p, i) => {
      const name = planetCalled(p, i + 1, 'en');
      const traits = [`gravity ${p.gravity}×`, p.day === STILL_DAY ? 'still light' : `day ${p.day}s`, ...(p.climates?.length ? [p.climates.join('/')] : [])];
      return `${name} (${traits.join(', ')})`;
    });
    lines.push(`- Planets reached by capsule from orbit: ${list.join('; ')}.`);
  }
  return lines.length ? `## Nature of the world\n${lines.join('\n')}` : '';
}

export function catalogSummary(catalog: CatalogEntry[]): string {
  return catalog.map((m) => `- ${m.id} «${m.name}» [${m.kind}] terrains ${m.tiles.join('') || '-'}: ${m.context}`).join('\n');
}

/**
 * Models that write another world (T433, T665, ADR-0349): the local ones say the one world they write (`AiModels.world`, Valmora); over a
 * universe whose bible has another title they are strangers, and nothing they would write may enter it. A universe without a bible yet (the
 * Genesis) is anybody's.
 */
export function strangerModels(models: Pick<AiModels, 'world'>, files: FileMap): boolean {
  if (models.world === undefined) return false;
  const title = bibleTitle(files);
  return title !== '' && title !== models.world;
}

/** The last bible read for its title (a server asks it for every client at every update): by its text, parsed once. */
let titled: { text: string | undefined; title: string } = { text: undefined, title: '' };

/** The title of the world's bible, trimmed, or '' (T665). */
export function bibleTitle(files: FileMap): string {
  const text = files['world/bible.json'];
  if (text !== titled.text) {
    const t = readBible(files)?.title;
    titled = { text, title: typeof t === 'string' ? t.trim() : '' };
  }
  return titled.title;
}

/** A call the Council does not make because it is not there for its task (T665, ADR-0349): who asked does without, from what is written. */
export class CouncilAbsent extends Error {
  constructor(readonly task: string) {
    super(`il Concilio non c'è per «${task}»`);
    this.name = 'CouncilAbsent';
  }
}

/**
 * A call the Council does not make because its free text would leave along a route that keeps what it reads (T786, rule 9): who asked
 * does without.
 */
export class KeptRoute extends Error {
  constructor(readonly task: string) {
    super(`«${task}»: il testo libero parte solo su una via che non conserva niente`);
    this.name = 'KeptRoute';
  }
}

export class Council {
  readonly feed: FeedEntry[] = [];
  onFeed?: (e: FeedEntry) => void;
  /** Who pays for a task asked now (T36): the kernel's policy (cards.ts); without one, the world. */
  payer?: (task: string) => string;
  /** Whether a wanderer has credits for online calls (T45a); when false, local models are used. */
  hasCredits?: (chi: string) => boolean;
  /**
   * Whether a knob of the master keeps this call from the models (T247, ADR-0133): it goes to the local ones, as without credits. `draw` false
   * (a menu, the predicate `absent`): only a knob at 0 counts, the share of a knob above it is not drawn (T665).
   */
  rationed?: (task: string, draw?: boolean) => boolean;
  /**
   * Why the universe is read-only now (T312, ADR-0156), or undefined: nothing the Council makes would be saved, so no call reaches the models,
   * every one goes to the local ones and the world stays playable.
   */
  readOnly?: () => string | undefined;
  /** The reasoning of every call that does not say its own (`ai.thinking`): the lobby sets it (T247). */
  thinking?: () => CallOptions['thinking'];
  /**
   * The names of the world for a text that affirms facts (T667, ADR-0351): the kernel's frame (what the world knows, the notable places, the
   * hour of the new promises, where the declarations go), or undefined (a mirror). The texts of `NAMING_TASKS` declare what they name.
   */
  naming?: (task: string, chi: string, data: unknown) => NamingFrame | undefined;
  localAiModels: AiModels & DecisionModels = new MockAiModels();
  /** Who takes the closed decisions (ADR-0157): Jev through its gate, or (without a key) the local models, which answer with the rule. */
  decisions: DecisionModels = this.localAiModels;
  /** The nodes of the graph a prompt carried as its focus (the kernel counts the cards' uses, T36). */
  onFocus?: (ids: string[]) => void;
  /** Called when an answer is still truncated at its output token ceiling after the single retry (ADR-0130 shortfalls). */
  onTruncated?: (info: { agent: AgentId; task: string; chi: string; error: TruncatedAnswer }) => void;

  constructor(
    public ai: AiModels,
    private view: () => WorldView,
  ) {}

  /**
   * What the Council sees of the world being born (T674, ADR-0355): during a Genesis the files are still the seed's (its bible is Valmora's,
   * its terrains the seed's), and the world being written is the Genesis's own until its end. A file here stands for the world's (undefined:
   * the world has none yet), the palette for its terrains; `planGenesis` sets it and takes it away.
   */
  during?: { files: Record<string, string | undefined>; palette?: Record<string, TerrainDef> };

  /** The world as the Council sees it: the kernel's, with what the Genesis has written so far in its place (`during`). */
  private seen(): WorldView {
    const v = this.view();
    const o = this.during;
    if (!o) return v;
    const files: FileMap = { ...v.files };
    for (const [p, t] of Object.entries(o.files)) {
      if (t === undefined) delete files[p];
      else files[p] = t;
    }
    return { ...v, files, ...(o.palette ? { palette: o.palette } : {}) };
  }

  get files(): FileMap {
    return this.seen().files;
  }

  world(): WorldView {
    return this.seen();
  }

  say(from: AgentId | 'kernel', kind: FeedKind, text: string, to?: AgentId, task?: string): void {
    const e: FeedEntry = { time: Date.now(), from, to, kind, text, task };
    this.feed.push(e);
    if (this.feed.length > 400) this.feed.shift();
    this.onFeed?.(e);
  }

  /**
   * The slice of shared knowledge each agent works with. `focused`: the task brings its own context
   * from the graph, so the Narrator gets only the head of the bible (no list of everything, no catalog).
   */
  context(agent: AgentId, focused = false): string {
    const v = this.seen();
    const bible = readBible(v.files);
    const style = v.files['world/style.md'] ?? '';
    const parts: string[] = [];
    const rules = rulesSummary(v.files);
    // The rune canon goes with every narrative task (the Narrator's, the Actor's and the Arbiter's).
    const narrative = agent === 'narrator' || agent === 'actor' || agent === 'arbiter';
    const canon = narrative ? canonSummary(v.files) : '';
    // So does the lexicon: how people speak and behave, the same in every universe (T65).
    const lexicon = narrative ? lexiconSummary(v.files) : '';
    // The game chosen at the Genesis goes to whoever builds on it: stories, coherence, mechanics, requests.
    if (narrative || agent === 'engineer' || agent === 'liaison') parts.push(gameSummary(v.files));
    // The nature of the world (T450): only when it differs from earth's default, so plain worlds pay zero tokens.
    if (agent === 'narrator' || agent === 'cartographer' || agent === 'physicist' || agent === 'engineer' || agent === 'arbiter' || agent === 'liaison') {
      const nature = natureSummary(v.files);
      if (nature) parts.push(nature);
    }
    // The master's directives (T374, ADR-0191): the section of everyone and the agent's own, after the game, before what the agent knows.
    const campaign = campaignPrompt(this.campaign(), agent);
    if (campaign) parts.push(campaign);
    switch (agent) {
      // The Actor plays the people (T157): it reads what the Narrator reads for those tasks, never more.
      case 'actor':
      case 'narrator':
        if (focused) parts.push(`## The world\n${bibleHead(bible)}`);
        else {
          parts.push(`## Bible of the world\n${bibleSummary(bible, true)}`, `## Existing modules\n${catalogSummary(v.catalog)}`);
          const strataText = v.strata ? strataSummary(v.strata) : '';
          if (strataText) parts.push(`## Strata under the ground\n${strataText}`);
        }
        if (canon) parts.push(canon);
        if (lexicon) parts.push(lexicon);
        if (rules) parts.push(focused ? rulesSummary(v.files, FOCUSED_RULES) : rules);
        break;
      case 'cartographer': {
        parts.push(`## Bible of the world\n${bibleSummary(bible)}`, `## Terrains\n${paletteSummary(v.palette)}`, `## Placeable modules\n${catalogSummary(v.catalog)}`);
        let regions: Array<{ name: string; environment: string; center: [number, number]; radius: number }> = [];
        try {
          regions = internalFields('atlas', JSON.parse(v.files['world/atlas.json'] ?? '{}')).regions ?? [];
        } catch {
          regions = [];
        }
        if (regions.length) parts.push(`## Atlas (centre in places; north = negative y)\n${regions.map((r) => `- ${r.name} [${r.environment}] centre ${r.center.join(',')} radius ${r.radius}`).join('\n')}`);
        break;
      }
      case 'sculptor':
        parts.push(`## Style guide\n${style}`);
        break;
      case 'artist':
        parts.push(`## Style guide\n${style}`, `## Tone\n${bible?.tone ?? ''}`);
        break;
      case 'musician':
        parts.push(`## The world\n${bibleHead(bible)}`);
        break;
      // The Scenografo chooses what the people of the world use (T410): the head of the bible and the style, never the catalogue of modules.
      case 'scenographer':
        parts.push(`## The world\n${bibleHead(bible)}`, `## Style guide\n${style}`);
        break;
      case 'physicist':
        parts.push(`## Terrains\n${paletteSummary(v.palette)}`, `## Tone\n${bible?.tone ?? ''}`);
        if (rules) parts.push(rules);
        break;
      case 'engineer': {
        parts.push(`## Bible (summary)\n${bible?.summary ?? ''}`, `## Terrains\n${paletteSummary(v.palette)}`);
        const strataText = v.strata ? strataSummary(v.strata) : '';
        if (strataText) parts.push(`## Strata under the ground\n${strataText}`);
        break;
      }
      case 'arbiter':
        parts.push(`## Bible of the world\n${bibleSummary(bible)}`, `## Style guide\n${style}`, `## Terrains\n${paletteSummary(v.palette)}`);
        if (canon) parts.push(canon);
        if (lexicon) parts.push(lexicon);
        if (rules) parts.push(rules);
        break;
      case 'liaison':
        parts.push(`## Bible of the world\n${bibleSummary(bible)}`, `## Existing modules\n${catalogSummary(v.catalog)}`);
        if (rules) parts.push(rules);
        break;
    }
    return parts.join('\n\n');
  }

  private campaignRead?: { key: string; read: CampaignRead };
  private campaignToldLeft = new Set<string>();

  /**
   * The master's directives as the requests carry them (`world/campaign.md`, T374): read again only when the file, the lexicon or the
   * language change. A line the fourth wall keeps out (`metaBreak`, local: never Jev, D54.5) is said once in the feed, which only the master
   * hears in a multiplayer game.
   */
  campaign(): CampaignRead {
    const files = this.files;
    const text = files[CAMPAIGN_FILE] ?? '';
    const lang = languageOf(files);
    const words = wordsOf(files);
    const key = JSON.stringify([lang, words, text]);
    if (this.campaignRead?.key === key) return this.campaignRead.read;
    const read = readCampaign(text, { words, lang });
    this.campaignRead = { key, read };
    for (const l of read.left) {
      if (this.campaignToldLeft.has(l.line)) continue;
      this.campaignToldLeft.add(l.line);
      this.say('kernel', 'info', `direttive: «${l.line.replace(/^[-*]\s+/, '').slice(0, 80)}» resta fuori dalle richieste (nel mondo non si dice «${l.reason}»)`, undefined, 'campaign');
    }
    return read;
  }

  /**
   * The neighbourhood in the graph of what a task is about (people with their bonds, the place, the
   * plots, the facts that name them), or '' when the graph knows none of it.
   */
  focusContext(focus: string[] | undefined): string {
    if (!focus?.length) return '';
    let graph: WorldGraph | undefined;
    try {
      graph = this.view().graph?.();
    } catch {
      return '';
    }
    const ids = graph?.resolve(focus) ?? [];
    if (!graph || !ids.length) return '';
    this.onFocus?.(ids);
    return `## What the world knows about this task (use these names and these bonds, do not invent others)\n${graph.context(ids, FOCUS_BUDGET)}`;
  }

  /**
   * A closed decision (ADR-0157): the state and the questions to the layer of decisions, today's rule as the floor. Only a task the census
   * names as a decision (`via: 'decide'`) is asked; the knob at 0, a read-only universe and a payer without credits get the rule from the
   * local models, as a call that writes gets them; a failure or an answer outside the options gets the rule, question by question. Never
   * throws: whoever asks always has an answer it can use.
   */
  async decide(agent: AgentId, task: string, call: Pick<DecisionCall, 'state' | 'questions' | 'rule'> & { chi?: string; told?: (by: 'layer' | 'rule', failed?: string) => void }): Promise<Decisions> {
    const chi = call.chi ?? this.payer?.(task) ?? COMUNE;
    const full: DecisionCall = { agent, task, state: call.state, questions: call.questions, rule: call.rule, chi };
    try {
      if (decisionKnob(task) === undefined) {
        this.say('kernel', 'info', `«${task}» non è una decisione del censimento: vale la regola`, undefined, task);
        call.told?.('rule');
        return ruleDecisions(full);
      }
      const local = this.decidesLocally(task, chi, true);
      const answers = await (local ? this.localAiModels : this.decisions).decide(full);
      // Who answered (T786): the layer, or the rule (the local models answer with it).
      call.told?.(local || this.decisions === this.localAiModels ? 'rule' : 'layer');
      return settleDecisions(full, answers);
    } catch (e) {
      this.say('kernel', 'info', `«${task}»: ${(e as Error).message}; vale la regola`, undefined, task);
      call.told?.('rule', (e as Error)?.message || 'nessuna risposta');
      return ruleDecisions(full);
    }
  }

  /**
   * Whether a decision of a task is answered by the rule without the layer: its free text has no route that keeps nothing (D55.2,
   * ADR-0204), the universe is read only, who pays has no credits, the master's knob keeps it (`draw`: its share is drawn, as a call).
   */
  private decidesLocally(task: string, chi: string, draw: boolean): boolean {
    const sealed = this.readOnly?.() !== undefined;
    // The free text of a wanderer leaves only along a route that keeps nothing; along any other the local models answer.
    return (freeTextDecision(task) && !keepsNothing(this.decisions)) || sealed || (!!this.hasCredits && !this.hasCredits(chi)) || !!this.rationed?.(task, draw);
  }

  /**
   * Whether a decision of a task would be asked of the layer now (T786), and not answered by the rule: a task the census names as a
   * decision, a layer that is not the local models, and none of what keeps a call from it. A knob above 0 counts as open: nothing is drawn.
   */
  decides(task: string, chi?: string): boolean {
    return decisionKnob(task) !== undefined && this.decisions !== this.localAiModels && !this.decidesLocally(task, chi ?? this.payer?.(task) ?? COMUNE, false);
  }

  /**
   * Whether a call of `task` that carries free text nobody sent themselves (`CallOptions.freeText`, T786) would leave along a route that
   * keeps nothing of it (rule 9): the models the call would reach say so (`AiModels.keepsNothing`). Where they do not, the call is not made.
   */
  freeTextGoes(agent: AgentId, task: string, chi?: string, model?: string): boolean {
    return this.route(task, chi ?? this.payer?.(task) ?? COMUNE, false).models.keepsNothing?.({ agent, task, model }) === true;
  }

  /**
   * The guard on what a wanderer writes, before the Council reads it (T350, D45.5, a closed decision `text.guard`): the five hazards, the
   * local patterns as the rule (`guardRule`), and the rule alone unless the decisions go along a route that keeps nothing (OpenRouter with `provider.zdr`; never TypeSafe directly, D45.3, D55.2). Nothing is stopped (rule 3):
   * the call goes with the wanderer's words quoted so that they cannot close the quote, and with a note when the route is not `pass`.
   */
  async guard(door: GuardDoor, text: string, chi?: string): Promise<{ route: GuardRoute; hazards: GuardHazard[]; quoted: string; note: string }> {
    const d = await this.decide('arbiter', 'text.guard', { state: { door, text }, questions: GUARD_QUESTIONS, rule: guardRule(text), ...(chi ? { chi } : {}) });
    const seen = Object.fromEntries(GUARD_HAZARDS.map((h) => [h, d[h] === true])) as Record<GuardHazard, boolean>;
    const hazards = GUARD_HAZARDS.filter((h) => seen[h]);
    const route = guardRoute(door, seen);
    // The route and the hazards, never the words (they are already in the feed of whoever asked).
    if (route !== 'pass') this.say('kernel', 'info', `guardia (${hazards.join(', ')}): ${route === 'isolate' ? 'le parole del viandante vanno tra virgolette, nessun ordine' : 'il Concilio risponde dal mondo'}`, undefined, 'text.guard');
    return { route, hazards, quoted: quoteWanderer(text), note: guardNote(door, seen) };
  }

  /**
   * Whether a text the Council wrote for the world breaks the fourth wall (T350, ADR-0157 §4.4, a closed decision `text.fourthwall`): the
   * words `metaBreak` knows first, without a call; then four atomic questions, the world in a line beside the text. What it says, for the
   * feedback to whoever wrote it, or undefined. Only texts of the Council come here, never a wanderer's (D45.3).
   */
  async fourthWall(text: string, chi?: string): Promise<string | undefined> {
    const files = this.files;
    const hit = metaBreak(text, wordsOf(files), languageOf(files));
    if (hit) return hit;
    if (!text.trim()) return undefined;
    const world = bibleHead(readBible(files)).slice(0, 600);
    const d = await this.decide('arbiter', 'text.fourthwall', { state: { world, text: text.slice(0, 4000) }, questions: FOURTH_WALL_QUESTIONS, rule: FOURTH_WALL_RULE, ...(chi ? { chi } : {}) });
    const broken = (Object.keys(FOURTH_WALL_QUESTIONS) as FourthWallBreak[]).filter((k) => d[k] === true);
    return broken.length ? broken.map((k) => FOURTH_WALL_REASONS[k]).join(', ') : undefined;
  }

  /** Why what one sees of something goes back to who wrote it (T838, `glanceFault`), in the lexicon and the language of this world; undefined where it holds. */
  glanceFault(text: unknown): string | undefined {
    const files = this.files;
    return glanceFault(text, wordsOf(files), languageOf(files));
  }

  /** The glance an answer gives, to write in the world (T838): as it is, else what the local rule keeps of it; no field when nothing is left. */
  glance(text: unknown): { glance?: string } {
    const files = this.files;
    const kept = mendGlance(text, wordsOf(files), languageOf(files));
    return kept ? { glance: kept } : {};
  }

  /**
   * Checks item names in a non-Earth world (ADR-0360): the deterministic local rule first (`earthNameIssues`), then the closed decision
   * `items.earthNames` on remaining biological/food/material items (today's rule is the floor; local models add nothing).
   */
  async earthItemNames(
    items: ReadonlyArray<{ id?: string; name: string; category?: string; description?: string }>,
    extraLexicon: readonly WorldWord[] = [],
    chi?: string,
  ): Promise<EarthNameIssue[]> {
    const files = this.files;
    if (!worldOrigin(files).nonEarth || !items.length) return [];
    const lexicon = [...readWorldLexicon(files), ...extraLexicon];
    const properNames = worldProperNames(files);
    const issues = earthNameIssues(items, { lexicon, properNames });
    const caught = new Set(issues.map((i) => i.name));
    const rest = items.filter((it) => !caught.has(it.name));
    if (!rest.length) return issues;
    const plan = earthNamesDecision(rest, bibleHead(readBible(files)), lexicon);
    if (!plan.candidates.length) return issues;
    const d = await this.decide('arbiter', 'items.earthNames', { state: plan.state, questions: plan.questions, rule: plan.rule, ...(chi ? { chi } : {}) });
    for (const c of plan.candidates) {
      if (d[c.key] === true) {
        const it = rest.find((r) => r.name === c.name);
        issues.push({
          ...(it?.id ? { id: it.id } : {}),
          name: c.name,
          term: c.name,
          reason: `«${c.name}» suona come un nome comune terrestre fuori posto in questo mondo: usa una parola del lessico del mondo o coniane una nuova in "lexicon"`,
        });
      }
    }
    return issues;
  }

  /**
   * The models a call of `task` paid by `chi` reaches (T665): the world's, or the local ones where the universe is read only, who pays has no
   * credits or a knob keeps it (`draw`: the share of a knob above 0 is drawn, as a call; else only a knob at 0 counts).
   */
  private route(task: string, chi: string, draw: boolean): { models: AiModels; sealed: boolean; noCredits: boolean; local: boolean } {
    const sealed = this.readOnly?.() !== undefined;
    const noCredits = !sealed && !!this.hasCredits && !this.hasCredits(chi);
    const local = sealed || noCredits || !!this.rationed?.(task, draw);
    return { models: local ? this.localAiModels : this.ai, sealed, noCredits, local };
  }

  /**
   * Whether the Council is not there for a task (T664, T665, ADR-0349): the one predicate of the kernel. Whatever the cause (no key or
   * `?offline`, a universe read only, who pays without credits, a knob at 0, and with `draw` the share a knob above 0 does not let through),
   * the call would reach only models that write another world (`strangerModels`): then nobody is called, and the kernel does without, from
   * what the library has. In their own world (the seed's) the local models are its Council. A menu asks it without `draw`; a call draws.
   */
  absent(task: string, chi?: string, draw = false): boolean {
    return strangerModels(this.route(task, chi ?? this.payer?.(task) ?? COMUNE, draw).models, this.files);
  }

  async ask<T>(agent: AgentId, task: string, prompt: string, schema: Schema, opts: CallOptions & { system?: string | ReadonlyArray<string | undefined>; role?: string } = {}): Promise<T> {
    const spec = namingTask(task);
    if (spec && this.naming) {
      const chi = opts.chi ?? this.payer?.(task) ?? COMUNE;
      // The local models write stock texts and cannot follow a reason: their world's names are theirs (T667).
      const frame = this.route(task, chi, false).local || this.ai.name === 'offline' ? undefined : this.naming(task, chi, opts.data);
      if (frame) return this.askNamed<T>(agent, task, prompt, schema, opts, spec, frame, chi);
    }
    return this.askPlain<T>(agent, task, prompt, schema, opts);
  }

  /**
   * A text that affirms facts of the world (T667, ADR-0351; docs/design/mondo-dalla-libreria.md § 7.2): its schema gets the field of what it
   * names (`names`), its prompt the notable places and the rule. A proper name the world does not know and the text did not declare goes back
   * once to whoever wrote it, with the reason (rule 2); what still says it the second time is left out of the text (the detail the coherence
   * does not hold is not said). Past the hour of the new promises only the names listed are declared. What is declared goes to the kernel.
   */
  private async askNamed<T>(agent: AgentId, task: string, prompt: string, schema: Schema, opts: CallOptions & { system?: string | ReadonlyArray<string | undefined>; role?: string }, spec: NamingSpec, frame: NamingFrame, chi: string): Promise<T> {
    const full: Schema = { ...schema, properties: { ...(schema.properties ?? {}), names: namesField(frame.over ? frame.listed : undefined) } };
    const note = namingNote(frame.notable, frame.over);
    const known = withKnown(frame.known, toldNames(prompt, spec.heard?.(opts.data) ?? [], frame.known));
    const allowed = (name: string) => !frame.over || frame.listed.some((l) => alikeNames(l, name));
    let answer: any;
    let missing: string[] = [];
    let feedback = '';
    for (let attempt = 0; attempt < 2; attempt++) {
      answer = await this.askPlain<any>(agent, task, [prompt, note, feedback].filter(Boolean).join('\n\n'), full, opts);
      const declared = declaredOf(answer, frame.environments).filter((d) => allowed(d.name));
      missing = undeclaredNames(spec.texts(answer), known, declared.map((d) => d.name));
      if (!missing.length) break;
      this.say('kernel', 'scarta', `«${task}»: ${undeclaredReason(missing)}`, agent, task);
      feedback = `YOUR TEXT WAS SENT BACK, write it again: ${undeclaredReason(missing)}.`;
    }
    if (missing.length) {
      answer = spec.strip(answer, missing);
      this.say('kernel', 'info', `«${task}»: tolte le frasi con ${missing.map((n) => `«${n}»`).join(', ')}`, agent, task);
    }
    const declared = declaredOf(answer, frame.environments).filter((d) => allowed(d.name) && !missing.some((m) => alikeNames(m, d.name)));
    if (declared.length) frame.declare(declared, { task, chi, by: spec.by?.(opts.data), data: opts.data });
    return answer as T;
  }

  private async askPlain<T>(agent: AgentId, task: string, prompt: string, schema: Schema, opts: CallOptions & { system?: string | ReadonlyArray<string | undefined>; role?: string } = {}): Promise<T> {
    try {
      // The fields of the schemas are English (T310b): an answer with the Italian ones of before (a local model, a recorded answer) reads the same.
      return internalAnswer(parseJson<T>(await this.write(agent, task, prompt, { ...opts, schema })));
    } catch (e) {
      if (e instanceof Error) (e as Error & { agent?: AgentId }).agent ??= agent;
      throw e;
    }
  }

  /**
   * A call whose answer is not JSON (the Sculptor's programs). The stable part first — role, principles,
   * the agent's context, then `system` (instructions that change rarely; in parts, each a stable part of its own, T468) — so the cache
   * serves it, and the call says where each stable part ends (`cacheBreaks`).
   */
  async write(agent: AgentId, task: string, prompt: string, opts: CallOptions & { schema?: Schema; system?: string | ReadonlyArray<string | undefined>; role?: string } = {}): Promise<string> {
    const said = opts.role ?? this.files[`prompts/agents/${agent}.md`] ?? `You are the ${agent} of the Council.`;
    // What the kernel itself says after the role of an agent (T771, ADR-0417): the reference of the API for the Engineer, made from the
    // registry of the Contract. It is not in the file of the prompt, which is the universe's and may be rewritten or a year old.
    const role = ROLE_TAILS[agent] ? `${said.trimEnd()}\n\n${ROLE_TAILS[agent]}` : said;
    // The focus goes last: what comes before it is the same for every focused task of the agent (the cache).
    const focus = this.focusContext(opts.focus);
    const chi = opts.chi ?? this.payer?.(task) ?? COMUNE;
    const { models, sealed, noCredits, local: useLocal } = this.route(task, chi, true);
    // No answer of the local models in a world that is not theirs (T665, ADR-0349), not even for the share a knob rations: nobody is called.
    if (strangerModels(models, this.files)) {
      this.say('kernel', 'info', `«${task}»: il Concilio non c'è per questo mondo, nessuna chiamata`, undefined, task);
      throw new CouncilAbsent(task);
    }
    // Free text nobody sent to the Council themselves (T786, rule 9): only where nothing of it is kept, whatever the caller checked before.
    if (opts.freeText && models.keepsNothing?.({ agent, task, model: opts.model }) !== true) {
      this.say('kernel', 'info', `«${task}»: il testo libero parte solo su una via che non conserva niente, nessuna chiamata`, undefined, task);
      throw new KeptRoute(task);
    }
    if (sealed) this.say('kernel', 'info', `«${task}»: questo universo si legge soltanto, i modelli locali`, undefined, task);
    else if (useLocal && !noCredits) this.say('kernel', 'info', `«${task}»: i modelli locali, come ha regolato il master`, undefined, task);
    if (noCredits) {
      this.say('kernel', 'info', chi === COMUNE ? `Nessuno dei collegati ha crediti: la richiesta «${task}» viene gestita con i modelli locali.` : `I crediti di ${chi} sono esauriti: la richiesta «${task}» viene gestita con i modelli locali.`, undefined, task);
    }
    // An agent with an explicit cache (T351, ADR-0186): its system instructions are the stable prefix the cache keeps, the focus
    // changes at every call and opens the prompt instead.
    const cache = CACHED_AGENTS.has(agent);
    const parts = typeof opts.system === 'string' || opts.system === undefined ? [opts.system] : opts.system;
    const { system, breaks } = systemOf([role, COUNCIL_PRINCIPLES, languageBlock(languageOf(this.files)), this.context(agent, !!focus || !!opts.brief)], parts, cache ? '' : focus);
    // The ceiling of the answer: the task's, or a lower one of the call's own (a whole number of tokens, at least one).
    const most = maxOutputTokensFor(task);
    const own = typeof opts.maxOutputTokens === 'number' && opts.maxOutputTokens >= 1 && opts.maxOutputTokens < most;
    let by: string | undefined;
    const call: TextCall = {
      agent,
      task,
      system,
      ...(breaks.length ? { cacheBreaks: breaks } : {}),
      ...(opts.specialty ? { specialty: opts.specialty } : {}),
      // Heard only for who asks: what the call cost, or who answered it.
      ...(opts.onRecord || opts.onAnswered
        ? {
            onRecord: (r) => {
              by = answeredBy(r);
              opts.onRecord?.(r);
            },
          }
        : {}),
      ...(opts.freeText ? { freeText: true } : {}),
      prompt: cache && focus ? `${focus}\n\n${prompt}` : prompt,
      ...(cache ? { cache } : {}),
      schema: opts.schema,
      images: opts.images,
      temperature: opts.temperature,
      data: opts.data,
      model: opts.model,
      thinking: opts.thinking ?? this.thinking?.(),
      chi,
      maxOutputTokens: own ? Math.floor(opts.maxOutputTokens!) : most,
    };
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const text = await models.text(call);
        const who = models === this.localAiModels || models.name === LOCAL_AUTHOR ? LOCAL_AUTHOR : by;
        if (who) opts.onAnswered?.(who);
        return text;
      } catch (e) {
        // Cut at the call's own ceiling: whoever set it hears it, and decides.
        if (!(e instanceof TruncatedAnswer) || own) throw e;
        if (attempt === 0) {
          this.say('kernel', 'info', `«${task}»: risposta tagliata al tetto di ${e.limit} token, ritento una volta`, agent, task);
          continue;
        }
        this.say('kernel', 'errore', `«${task}»: ${e.message}`, agent, task);
        this.onTruncated?.({ agent, task, chi, error: e });
        throw e;
      }
    }
    throw new Error(`«${task}»: nessuna risposta`);
  }
}
