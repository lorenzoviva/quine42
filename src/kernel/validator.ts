// The validator: everything generated (by the Council or by the kernel) passes through here before it
// touches the universe. Invalid content is discarded and regenerated. The player is never
// validated against: the player is allowed to break the game.

import { NAMES_FILE, namesFileErrors } from './names';
import { spotNamesErrors } from './netspots';
import { PLACE_KEY, ROLE_INTERIORS_FILE, roleInteriorsFileErrors } from './roleinteriors';
import { earthNameIssues, WORLD_LEXICON_FILE, worldLexiconFileErrors, type EarthCheckContext, type EarthNameIssue } from './worldlexicon';

/** Why the uniqueness of a structure, the place it was dressed first, or its measured floor is written badly (T663, T719). */
const dressErrors = (e: { unique?: unknown; dressed?: unknown; was?: unknown; floor?: unknown }): string[] => [
  ...(e.unique !== undefined && typeof e.unique !== 'boolean' ? ['unique: true o false'] : []),
  ...(e.dressed !== undefined && (typeof e.dressed !== 'string' || !PLACE_KEY.test(e.dressed)) ? ['dressed: la chiave di un luogo, «cx,cy»'] : []),
  ...(e.was !== undefined && (typeof e.was !== 'string' || !e.was.trim() || e.was.length > 200) ? ['was: il concetto di prima, un testo'] : []),
  ...(e.floor !== undefined && !readFloor(e.floor) ? ['floor: { floor, side } numeri finiti non negativi'] : []),
];
import type { Sandbox } from './sandbox';
import type { Effect, FileMap, ItemDef, EnvironmentDef, Manifest, ModuleKind, GameSetup, TerrainDef } from './types';
import { DEATH_LEVELS, DEFAULT_GAME_SETUP, isMultiplayer } from './gameSetup';
import { instanceSeed } from './rng';
import { SOLO, validWandererId } from './wanderers';
import { ITEM_CATEGORIES } from './types';
import type { ChunkPlan, Where } from './agents/cartography';
import { lex, TOKEN_RE, tokenize } from './runes';
import { compile, writtenCodes, MjError, type MjNode } from './mj';
import { layout } from './layout';
import { LARGE_LOT, MEDIUM_LOT, narrowLot, stampsErrors, type StampDef } from './stamps';
import { analyse, habitableErrors } from '../mj/check';
import { houseCellar } from './cellar';
import { habitableFloor, readFloor, walkIn, type HabitableFloor } from './forms';
export { repairCoefficients, repairActor } from './coefficients';
export { repairMinimums } from './universe';
import { boxOf, classOf, CLASSES, HABITABLE, sizeOf, SIZE_TIERS } from '../mj/classes';
import { Mj3Error } from '../mj/engine';
import type { Semantics } from '../mj/random';
import { compileMjx, MJX_FILE_RE, mjxIncludes, patternText, underOf, type MjxFiles, type MjxModel } from '../mj/model';
import type { Node3, NodeCeilings } from '../mj/engine';
import { parseXml, type XmlElement } from '../mj/xml';
import { isNoteLine, symbolName, symbolTokens } from '../mj/symbols';
import { wornErrors } from '../mj/worn';
import { FORM_LIMITS, MAX_FORM_TIME, MAX_FORM_XML, runMjx } from '../mj/run';
import { MODEL_STEPS, StallWatch, unfinished } from '../mj/stall';
import { analyzeSound } from '../mj/soundanalysis';
import { isPosture } from '../mj/posture';
import { reservedName } from './paths';
import { readsAim } from './aim';
import { asksTimers, TIMER_EVENT } from './timers';
import { LIBRARY_PREFIX, libraryCalls, libraryErrors, libraryReaches, stripLuaText, usesErrors, type KnownLibrary } from './libraries';
import { BUNDLE_RE, LUA_TABLES, eventErrors, luaApi } from './contract';
import { CAMPAIGN_FILE, readCampaign } from './campaign';
import { internalCardsIn, internalEffect, internalFields, internalManifest, internalManifest0_5, internalName, italianName, SOLO_BEFORE_0_4 } from './internalNames';
import { strataErrors, strataPalette, strataProgramErrors } from './strata';
import { MAX_PLANETS, terrainPhysicsErrors } from './nature';
import { grainErrors } from './grain';
import { coverErrors } from './cover';
import { insetErrors } from './inset';
import { brickSetErrors, underSetErrors } from './bricks';
import { complexErrors } from './complex';
import { planErrors } from './complexplan';
import { NET_PREFIX, netErrors } from './worldnet';
import { netPremisesFieldErrors } from './netgenesis';
import { precinctErrors } from './precinct';
import { delvePremisesErrors, precinctPremisesErrors } from './groundasks';
import { delveModuleErrors } from './delve';
import { biomeErrors, distributionsErrors, readRole, ROLES, voiceErrors } from './distributions';
import { SETTINGS_FIELDS } from './settingsdata';
import { PROPS_FILE, worldPropsFileErrors } from './worldprops';
import { ORNAMENTS_FILE, worldOrnamentsFileErrors } from './ornaments';
import { CURRENCY_MODULE, currencyErrors } from './currency';
import { settingErrors, SETTINGS_MODULE } from './themes';
import { societyErrors } from './societydata';
import { panelErrors, panelsOf, usesOnUi } from './modulepanel';
import { cutErrors } from './cut';
import { alignErrors } from './align';
import { driftErrors, windborneErrors } from './windborne';
import { streetErrors } from './streets';
import { gridErrors, readGrid } from './district';
import { vehicleSpecErrors, type VehicleMedium } from './vehicle';
import { ladderErrors } from './climb';
import { PLACE_RIDES, vehicleClaimErrors } from './vehicleclaim';
import { worldPartErrors } from './worldparts';
import { useError, type UseWorld } from './itemuse';
import { CLIMB } from './network';
import { CARRY_LIFT, leaveWords } from './carrier';

const KINDS: ModuleKind[] = ['system', 'entity', 'item', 'player', 'generator', 'data', 'library'];
const LAYERS = ['ground', 'floor', 'wall', 'door', 'liquid', 'vegetation', 'rock'];
const ID_RE = /^[a-z][a-z0-9-]*(\.[a-z0-9-]+)+$/;
/**
 * The game of universe.json (ADR-0053), whatever it says: an unknown mode is single, the death a level
 * from 0 to 4 (the words of the plan, «molto» / «poco punitiva», or a level name, become one), the rest
 * booleans; what is missing is the game of today.
 */
export function repairGameSetup(raw: unknown): GameSetup {
  // The fields of the contract 0.3 (`modalita`, `morte`) read internal (T308a).
  const r = internalFields('game', (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>);
  const flag = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : v === 'sì' || v === 'si' || v === 'true' ? true : v === 'no' || v === 'false' ? false : d);
  let morte = DEFAULT_GAME_SETUP.death;
  if (typeof r.death === 'number' && Number.isFinite(r.death)) morte = Math.max(0, Math.min(DEATH_LEVELS.length - 1, Math.round(r.death)));
  else if (typeof r.death === 'string') {
    const t = r.death.trim().toLowerCase();
    const named = DEATH_LEVELS.findIndex((l) => l.nome === t);
    if (named >= 0) morte = named;
    else if (/^\d$/.test(t)) morte = Math.min(DEATH_LEVELS.length - 1, Number(t));
    else if (/\bmolto\b/.test(t)) morte = 4;
    else if (/\bpoco\b/.test(t)) morte = 1;
  }
  const modalita = isMultiplayer(r.mode) ? 'multiplayer' : 'single';
  // The master of before the contract 0.4 who played alone (`io`) is `me`.
  const master = r.master === SOLO_BEFORE_0_4 ? SOLO : r.master;
  return {
    mode: modalita,
    death: morte,
    pvp: flag(r.pvp, DEFAULT_GAME_SETUP.pvp),
    freeActionsBetweenPlayers: flag(r.freeActionsBetweenPlayers, DEFAULT_GAME_SETUP.freeActionsBetweenPlayers),
    // Alone, the one who plays is the master of everything; in a multiplayer game, who created it (T37).
    ...(modalita === 'multiplayer' ? { master: validWandererId(master) ? master : SOLO } : {}),
    // Who is charged (T372, ADR-0188): only the master's word is written; anything else, and a game alone, is the shared expenses of today.
    ...(modalita === 'multiplayer' && r.expenses === 'master' ? { expenses: 'master' as const } : {}),
  };
}

/** Ids of the models of the library (`models/<id>.xml`). */
export const MODEL_RE = /^[a-z0-9][a-z0-9-]{0,40}$/i;

/**
 * A model of the library must compile, finish and build something that stands: what the front-end can
 * mend it mends (ADR-0036), the rest goes back with the line of the error.
 */
/**
 * `opts.base` (T417): the voxels of its cellar under the ground, as its entry says (`cellarVoxels`): the box without a `size` of its own goes that
 * much deeper, the soil is that high, and what rests on it stands, as the world runs it.
 */
export function modelErrors(
  path: string,
  xml: string,
  time = 8_000,
  box?: [number, number, number],
  files?: MjxFiles,
  opts: { groundJoins?: boolean; base?: number; semantics?: Semantics; habitable?: number; onFloor?: (m: HabitableFloor) => void } = {},
): string[] {
  // The Musician's program was measured a moment ago: a piece costs up to two seconds on the page, and the answer would be the same.
  if (xml === lastCleanSound) return [];
  if (xml.length > MAX_FORM_XML) return [`${path}: programma troppo lungo (max ${MAX_FORM_XML} caratteri)`];
  time = Math.min(time, MAX_FORM_TIME);
  try {
    // Without a cellar said by whoever asks, the program's own `under` (T494, ADR-0246), as the world will run it.
    const base = typeof opts.base === 'number' ? (opts.base > 0 ? opts.base : 0) : underOf(xml);
    const own = /<(?!!)[a-z]+\b[^>]*\ssize="/i.test(xml);
    const [X, Y, Z] = box ?? boxOf(classOf('object')!);
    const size: [number, number, number] | undefined = own ? undefined : [X, Y, Z + base];
    const self = /^models\/([^/]+)\.xml$/.exec(path)?.[1];
    // `semantics`: the contract's unless asked (the bench of the migration 0.10 → 0.11 asks the flow of before, T533).
    const m = compileMjx(xml, { ...(size ? { size } : {}), ...(base || underOf(xml) ? { base } : {}), ...(files && Object.keys(files).length ? { files, ...(self ? { self } : {}) } : {}), ...(opts.semantics ? { semantics: opts.semantics } : {}) });
    const nodes = worldNodeErrors(m, xml, files ?? {});
    if (nodes.length) return nodes.map((e) => `${path}: ${e}`);
    if (m.sound) {
      const errors = soundErrors(path, m, time);
      if (!errors.length) lastCleanSound = xml;
      return errors;
    }
    // Watched (T534): a run that does not finish says why, the node that takes its steps and what it does with the grid.
    const watch = new StallWatch(m.program.program, { maxSteps: MODEL_STEPS, deadline: time });
    // The first seed of the game, mixed as the world runs it (T570, ADR-0286).
    const r = runMjx(m, instanceSeed(1), { deadline: time, limits: FORM_LIMITS, ceilings: WORLD_NODE_LIMITS, watch });
    if (!r.finished) {
      const slow = watch.kind() === 'grows' || watch.kind() === undefined ? '; un programma lento scritto a mano può avere `tempo` in models/index.json' : '';
      return [`${path}: ${unfinished(`il programma non finisce in ${Math.round(time / 1000)} secondi`, r, watch, m, 'ogni crescita deve avere steps')}${slow}`];
    }
    // What is worn (T290, ADR-0180): every section tried on the kernel's two bodies, as the world will try it on any.
    const worn = wornErrors(xml, { background: symbolName(m.background), palette: m.program.palette });
    const groundBase = base < r.grid.Z ? base : 0;
    // A structure that grows by rules is a whole of parts on the ground (T370): what rests on the bottom is one body.
    const baseErrors = [...analyse(r, m.program.palette, { grounded: true, groundJoins: !!opts.groundJoins, base: groundBase }).errors, ...worn];
    if (baseErrors.length) return baseErrors.map((e) => `${path}: ${e}`);
    // Every new structure one enters passes `HABITABLE` on seed 1, whatever way it arrives (T719, TM3).
    if (opts.habitable && opts.habitable > 0) {
      // The house as the world makes it, with the way down to its cellar (T820).
      const house = groundBase ? (houseCellar(r.grid, m.program.palette, opts.habitable, groundBase, m.actions, 1)?.grid ?? r.grid) : r.grid;
      const floor = habitableFloor(walkIn(house, m.program.palette, opts.habitable, groundBase, m.actions, 1), opts.habitable, groundBase);
      const floorErrs = habitableErrors(floor, opts.habitable);
      if (floorErrs.length) return floorErrs.map((e) => `${path}: ${e}`);
      opts.onFloor?.(floor);
    }
    return [];
  } catch (e) {
    return [`${path}: ${e instanceof Mj3Error ? e.message : (e as Error).message}`];
  }
}

/**
 * A part of the world (T472, ADR-0243) is a model, tried as a part: its text says what a part must (`worldPartErrors`: one program, nothing
 * included nor read, its contract, none of the letters the parts of the seed keep); it compiles alone in `box`, within the world's ceilings,
 * and alone, from an empty box, it finishes. What it draws alone does not count: it works on what whoever includes it has drawn, and the
 * kernel took it only where the model rewritten with it made the same grid on every seed (`sameGridErrors`).
 */
export function worldPartModelErrors(path: string, xml: string, time = 8_000, box?: [number, number, number]): string[] {
  if (xml.length > MAX_FORM_XML) return [`${path}: programma troppo lungo (max ${MAX_FORM_XML} caratteri)`];
  const text = worldPartErrors(xml);
  if (text.length) return text.map((e) => `${path}: ${e}`);
  try {
    const m = compileMjx(xml, { size: box ?? boxOf(classOf('object')!) });
    const nodes = worldNodeErrors(m, xml);
    if (nodes.length) return nodes.map((e) => `${path}: ${e}`);
    if (m.sound) return [`${path}: una parte non è un suono`];
    const watch = new StallWatch(m.program.program, { maxSteps: MODEL_STEPS, deadline: Math.min(time, MAX_FORM_TIME) });
    const r = runMjx(m, 1, { deadline: Math.min(time, MAX_FORM_TIME), limits: FORM_LIMITS, ceilings: WORLD_NODE_LIMITS, watch });
    return r.finished ? [] : [`${path}: ${unfinished(`la parte da sola non finisce in ${Math.round(time / 1000)} secondi`, r, watch, m, 'ogni crescita deve avere steps')}`];
  } catch (e) {
    return [`${path}: ${e instanceof Mj3Error ? e.message : (e as Error).message}`];
  }
}

/** The longest rule file of models/ (T333). */
export const MAX_RULE_FILE = 100_000;

/**
 * A rule file of models/ (`<name>.txt`, T333, ADR-0171): a plain name, text of pattern cells only (symbols, letters or `#12` since T342,
 * `* / [ ]`, spaces), notes on lines starting with "#" and no number, at most one line "->". Whether its patterns fit a program is said
 * when the program that reads it compiles.
 */
export function ruleFileErrors(path: string, text: string): string[] {
  const name = /^models\/([^/]+)\.txt$/.exec(path)?.[1];
  if (!name || !MJX_FILE_RE.test(name)) return [`${path}: un file di regole è models/<nome>.txt, con lettere, cifre e "-" nel nome`];
  if (text.length > MAX_RULE_FILE) return [`${path}: troppo lungo (max ${MAX_RULE_FILE} caratteri)`];
  const errors: string[] = [];
  let arrows = 0;
  text.split(/\r?\n/).forEach((line, i) => {
    if (isNoteLine(line)) return;
    if (/^[ \t]*->[ \t]*$/.test(line)) return void arrows++;
    for (const t of symbolTokens(line)) {
      const why = t.error ?? (t.code === undefined && !/^[*/[\] \t]$/.test(t.text) ? `"${t.text}" non sta in un pattern (simboli, * / [ ] e spazi; le note dopo # senza numero)` : undefined);
      if (why) return void errors.push(`${path}: riga ${i + 1}: ${why}`);
    }
  });
  if (arrows > 1) errors.push(`${path}: al più una riga "->" (fra in e out)`);
  if (!errors.length && text.split(/^[ \t]*->[ \t]*\r?$/m).some((part) => !patternText(part))) errors.push(`${path}: un pattern vuoto`);
  return errors.slice(0, 6);
}

/**
 * The world's ceilings on the nodes of T333-T335 (T336, ADR-0176), tighter than the engine's (`INFERENCE_LIMITS`, `WFC_LIMITS`,
 * `MJX_INCLUDE_*`): a model runs at every seed in every world and on every client, the lab's experiments do not. All count units, so the
 * same program gets the same answer on every machine; time is the validator's own (`modelErrors`, 8 s or the model's `tempo`).
 * Measured on the original's models (`lab/scripts/nodi-mondo.ts`, `lab/banco/nodi/`).
 */
export const WORLD_NODE_LIMITS = {
  /** Cells of the grid a wave is observed on: a tile wfc's coarse grid, or a sample's flat grid. */
  waveCells: 32_768,
  /** Bytes of a node's waves. */
  waveBytes: 32 * 2 ** 20,
  /** Patterns of a wfc: tiles with their turns, or the windows of a sample. */
  patterns: 1024,
  /** `tries` of a wfc, written: without it the engine's 1000. */
  tries: 100,
  /** `limit` of a search, written: the states it keeps (the depth it reaches). */
  searchStates: 2_000,
  /** Bytes of the potentials and the propagation of a node that infers. */
  potentialBytes: 32 * 2 ** 20,
  /** `steps` of a convchain, written, and its `n`. */
  convchainSteps: 50,
  convchainN: 3,
  /**
   * Cells a sweep of a convchain visits, those of the layers that hold its `on` cells (T469, ADR-0240): a plan of 256 × 256, or a floor
   * of a Huge structure. A sweep costs some 225 operations a cell of the texture at `n` 3: 50 sweeps stay within a couple of seconds.
   */
  convchainCells: 65_536,
  /** Files of models/ a program reads (imports, rule files, tilesets, tiles, samples), their characters, imports one inside the other. */
  files: 64,
  fileChars: 200_000,
  importDepth: 3,
} satisfies NodeCeilings & Record<string, number>;

/**
 * The steps a wfc spends at most in the world (T534): under MarkovJunior's semantics (from the contract 0.11) one a cell of its wave it
 * observes, the step of the good seed, the one that writes the patterns and the empty one that ends its branch (Surface on 10³ cells: 506
 * observations, 509 steps). Every budget of steps the world gives a program or a clip holds three of them at the largest wave
 * (`tests/mj-stall.test.ts`): the time, not the steps, is what stops a wave.
 */
export const WFC_STEPS = WORLD_NODE_LIMITS.waveCells + 3;

/** How deep the imports of a program go (an import inside an imported file is 2); the compiler has refused cycles already. */
export function importDepth(xml: string, files: MjxFiles, seen: string[] = []): number {
  let roots: XmlElement[];
  try {
    roots = parseXml(xml);
  } catch {
    return 0;
  }
  let deepest = 0;
  const visit = (el: XmlElement) => {
    if (el.name === 'import' && el.attrs.file && !seen.includes(el.attrs.file)) {
      const text = files[`${el.attrs.file}.xml`];
      if (typeof text === 'string') deepest = Math.max(deepest, 1 + importDepth(text, files, [...seen, el.attrs.file]));
    }
    el.children.forEach(visit);
  };
  roots.forEach(visit);
  return deepest;
}

/**
 * Why a program goes beyond what the world takes of the nodes of T333-T335 (T336, ADR-0176), or nothing: a search says its `limit`, a
 * wfc its `tries` and has few patterns, a convchain its `steps`; the files it reads are few and short, the imports shallow. What a run
 * finds (the wave, the potentials) the validator's run checks with `WORLD_NODE_LIMITS` as ceilings. `files` are those it reads.
 */
export function worldNodeErrors(m: Pick<MjxModel, 'program'> & Partial<Pick<MjxModel, 'animations' | 'actions'>>, xml = '', files: MjxFiles = {}): string[] {
  const L = WORLD_NODE_LIMITS;
  const errors = new Set<string>();
  const visit = (n: Node3) => {
    // The nodes inside <pieces> (T339, ADR-0178) count as the rest: every piece runs them.
    if (n.type === 'sequence' || n.type === 'markov' || n.type === 'pieces') n.children.forEach(visit);
    else if ((n.type === 'one' || n.type === 'all' || n.type === 'prl') && n.search && !(n.limit !== undefined && n.limit <= L.searchStates))
      errors.add(`search nel mondo vuole limit da 1 a ${L.searchStates} (gli stati che la ricerca tiene)${n.limit !== undefined ? `, non ${n.limit}` : ''}`);
    else if (n.type === 'wfc') {
      if (!(n.tries !== undefined && n.tries <= L.tries)) errors.add(`wfc nel mondo vuole tries da 1 a ${L.tries}${n.tries !== undefined ? `, non ${n.tries}` : ' (scritto: senza, sono 1000)'}`);
      if (n.patterns.length > L.patterns) errors.add(`wfc: ${n.patterns.length} motivi (tessere con le loro rotazioni, o finestre del campione), nel mondo al più ${L.patterns}`);
    } else if (n.type === 'convchain') {
      if (!(n.steps !== undefined && n.steps <= L.convchainSteps)) errors.add(`convchain nel mondo vuole steps da 1 a ${L.convchainSteps}`);
      if (n.n > L.convchainN) errors.add(`convchain nel mondo vuole n fino a ${L.convchainN}, non ${n.n}`);
    }
  };
  visit(m.program.program);
  for (const clip of [...(m.animations ?? []), ...(m.actions ?? [])]) visit(clip.program.program);
  const read = Object.values(files).filter((t): t is string => typeof t === 'string');
  if (read.length > L.files) errors.add(`legge ${read.length} file di models/, nel mondo al più ${L.files}`);
  const chars = read.reduce((a, t) => a + t.length, 0);
  if (chars > L.fileChars) errors.add(`i file che legge sono lunghi ${chars} caratteri, nel mondo al più ${L.fileChars}`);
  if (/<import\b/.test(xml)) {
    const depth = importDepth(xml, files);
    if (depth > L.importDepth) errors.add(`import uno dentro l'altro fino a ${depth}, nel mondo al più ${L.importDepth}`);
  }
  return [...errors];
}

/** Whether a file of models/ is a tileset (T335): its root is `<tileset>`, not a program. */
export function isTileset(xml: string): boolean {
  // Skipped by hand, not by one expression: a lazy comment inside a repeated group backtracks exponentially on a file of many comments.
  let s = xml.replace(/^﻿/, '').trimStart();
  if (s.startsWith('<?xml')) s = s.slice(s.indexOf('>') + 1).trimStart();
  while (s.startsWith('<!--')) {
    const end = s.indexOf('-->');
    if (end < 0) return false;
    s = s.slice(end + 3).trimStart();
  }
  return /^<tileset\b/.test(s);
}

/**
 * A tileset of models/ (T335, ADR-0174; the validator reads it since T336): a plain name, `<tileset>` with its tiles and neighbours, as a
 * wfc of a program would read it: a wfc of one try on its own letters compiles, so the tiles are square and of one size, their symbols in
 * the tileset's `values`, the neighbours known tiles, the tiles with their turns within the world's patterns. `read` gives the tiles' files.
 */
export function tilesetErrors(path: string, xml: string, read: (file: string) => string | undefined = () => undefined): string[] {
  const name = /^models\/([^/]+)\.xml$/.exec(path)?.[1];
  if (!name || !MJX_FILE_RE.test(name)) return [`${path}: un tileset è models/<nome>.xml, con lettere, cifre e "-" nel nome`];
  if (xml.length > MAX_RULE_FILE) return [`${path}: troppo lungo (max ${MAX_RULE_FILE} caratteri)`];
  try {
    const root = parseXml(xml).find((r) => r.name === 'tileset');
    if (!root) return [`${path}: la radice di un tileset è <tileset>`];
    // Its letters: its own `values`, or those its tiles are written in (then the node's first, the empty one, is one more before them).
    let values = root.attrs.values?.replace(/\s+/g, '');
    if (!values) {
      const texts = root.children
        .filter((c) => c.name === 'tiles')
        .flatMap((c) => c.children)
        .map((t) => (t.text?.trim() ? t.text : (read(`${t.attrs.file ?? `${name}-${t.attrs.name}`}.txt`) ?? '')));
      const used = [...new Set(texts.flatMap((t) => symbolTokens(t).filter((k) => k.code !== undefined).map((k) => k.text)))];
      values = [['B', 'E', 'Z', 'Q'].find((c) => !used.includes(c)) ?? '#2000', ...used].join('');
    }
    const probe = `<sequence values="${values}" size="1 1 1"><wfc values="${values}" tileset="${name}" tries="1"/></sequence>`;
    const files = mjxIncludes(probe, (f) => (f === `${name}.xml` ? xml : read(f)));
    const m = compileMjx(probe, { files });
    return worldNodeErrors(m, probe, files).map((e) => `${path}: ${e}`);
  } catch (e) {
    return [`${path}: ${e instanceof Mj3Error ? e.message : (e as Error).message}`];
  }
}

/** The last sound program that passed: the measures are a pure function of the text. */
let lastCleanSound: string | undefined;

/** Three seeds: a program whose seeds do not differ goes back too. */
const SOUND_CHECK_SEEDS = [1, 2, 3];

/**
 * A sound program stands in no world: it must finish and pass the thresholds of the analysis (ADR-0123, ADR-0125). The Musician's and a
 * handmade card's alike (ADR-0161): `time` is for the three seeds together.
 */
export function soundErrors(path: string, m: Pick<MjxModel, 'program' | 'sound'>, time: number): string[] {
  const { issues } = analyzeSound(m, { seeds: SOUND_CHECK_SEEDS, frugal: true, deadline: time / SOUND_CHECK_SEEDS.length });
  return issues.map((i) => `${path}: suono ${italianName('solo-codice', i.defect)}: ${i.message}`);
}

const HEX_RE = /^#[0-9a-f]{6}$/i;

/**
 * The Lua API (prelude.lua): generated code may only call these. Made from the registry of the Contract (T771, ADR-0417; `LUA_PRIMITIVES`,
 * contract.ts): a function is given by writing its row there, never by adding a name here.
 */
export const LUA_API: Record<string, string[]> = luaApi();

/**
 * The buildings an environment's rules draw narrower than the Medium structure (T718, ADR-0377, `narrowLot`; before, T651, those neither a
 * small house nor one that holds a Large, `oddLot`), read from the rules themselves, whatever the drafts of trial offer them: in a rule's output
 * the box of its walls and doors, when walls and doors close it all round (one building, or rooms that touch). Its sides, as `w×h`.
 */
export function oddBuildings(program: MjNode, palette: Record<string, TerrainDef>): string[] {
  const closing = (c: string | undefined) => !!c && (palette[c]?.layer === 'wall' || palette[c]?.layer === 'door');
  const out = new Set<string>();
  const walk = (n: MjNode | undefined): void => {
    if (!n || typeof n !== 'object') return;
    if ('rules' in n && Array.isArray(n.rules))
      for (const r of n.rules) {
        if (typeof r?.out !== 'string') continue;
        const rows = r.out.split('/').map((row) => [...row]);
        let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
        rows.forEach((row, y) =>
          row.forEach((c, x) => {
            if (!closing(c)) return;
            x0 = Math.min(x0, x);
            y0 = Math.min(y0, y);
            x1 = Math.max(x1, x);
            y1 = Math.max(y1, y);
          }),
        );
        if (x1 < 0) continue;
        let closed = true;
        for (let y = y0; y <= y1 && closed; y++) for (let x = x0; x <= x1 && closed; x++) if ((x === x0 || x === x1 || y === y0 || y === y1) && !closing(rows[y]?.[x])) closed = false;
        const w = x1 - x0 + 1, h = y1 - y0 + 1;
        if (closed && Math.min(w, h) >= 3 && narrowLot(w, h)) out.add(`${w}×${h}`);
      }
    if ('children' in n && Array.isArray(n.children)) for (const c of n.children) walk(c);
  };
  walk(program);
  return [...out];
}

const API_CALL_RE = new RegExp(`\\b(${LUA_TABLES.join('|')})\\s*[.:]\\s*([A-Za-z_]\\w*)`, 'g');

/** A call of `council.ask` in a Lua source (T786), and the event its answer comes as. */
const ASKS_COUNCIL_RE = /\bcouncil\s*[.:]\s*ask\b/;
const COUNCIL_ANSWER = 'council:answer';

/** Exact names of calls to nonexistent functions on the API tables (`world.place`, `ecs.move`…; T776). `uses`: the libraries the module finds in `lib` (T789). */
export function unknownApiCalls(logic: string, uses: readonly string[] = []): string[] {
  const code = stripLuaText(logic);
  const missing = new Set<string>();
  for (const m of code.matchAll(API_CALL_RE)) {
    const name = `${m[1]}.${m[2]}`;
    if (LUA_API[m[1]].includes(m[2]) || (m[1] === 'lib' && (uses.includes(name) || /\blocal\s+lib\b/.test(code)))) continue;
    missing.add(name);
  }
  return [...missing];
}

/** Calls to functions that do not exist, or to what the sandbox forbids: caught before anything runs. */
export function apiErrors(logic: string, uses: readonly string[] = []): string[] {
  const code = stripLuaText(logic);
  const errors = new Set<string>();
  for (const name of unknownApiCalls(logic, uses)) {
    const table = name.split('.')[0];
    if (table === 'lib') {
      errors.add(`${name} non è una funzione di lib (${LUA_API.lib.join(', ')}) né una libreria che il modulo usa («uses»${uses.length ? `: ${uses.join(', ')}` : ''})`);
      continue;
    }
    errors.add(`${name} non esiste nell'API (disponibili: ${LUA_API[table].join(', ')})`);
  }
  for (const m of code.matchAll(/\b(os|io|debug|package)\s*\.|\b(require|load|loadstring|dofile|setfenv|getmetatable)\s*\(/g)) errors.add(`${m[1] ?? m[2]} non è disponibile nella sandbox`);
  return [...errors];
}

/** Context passed to `Validator.onApiGap` when validating generated Lua (T776). */
export interface ApiGapContext {
  module?: string;
  request?: string;
  task?: string;
  who?: string;
  seen?: Set<string>;
}

/** Symbols a generated identity statement (`a = a`) may touch: writing them back changes nothing. */
export const IDENTITY_SAFE = new Set(['x', 'y', 'speed', 'carpet . strength', 'carpet . rate', 'carpet . active']);

export interface PlanVerdict {
  /** Fatal problems: the plan is discarded and requested again. */
  errors: string[];
  /** The plan with invalid parts removed (when there are no fatal errors). */
  plan: ChunkPlan;
  /** What was filtered out, for the log. */
  dropped: string[];
}

/** How deep the strip of a street is in the drafts of trial of an environment (T730): half a street of the nets, `SECTIONS.street`. */
export const TRIAL_STRIP = 4;

export class Validator {
  /** The time a model of the library may run (its `tempo` in the index), set by the kernel. */
  modelTime: (id: string) => number | undefined = () => undefined;
  /** The box a model without a `size` of its own runs in (its class at its size, ADR-0160), set by the kernel; else an object's. */
  modelBox: (id: string) => [number, number, number] | undefined = () => undefined;
  /** Whether a model of the library is a structure that grows by rules (T370): its pieces on the ground are one body. Set by the kernel. */
  modelGrows: (id: string) => boolean = () => false;
  /** The voxels of a model's cellar under the ground (T417, `cellarVoxels` of its entry), set by the kernel: it is tried as the world runs it. */
  modelBase: (id: string) => number = () => 0;
  /** A file of models/ by its name there (`torre.xml`, `porta.txt`), for the programs that read others (T333), set by the kernel. */
  modelFile: (name: string) => string | undefined = () => undefined;
  /** Whether a model of the library is a part of the world (T472, its entry says `part: true`): it is tried as a part. Set by the kernel. */
  modelPart: (id: string) => boolean = () => false;
  /** The density at which a structure one enters is checked against `HABITABLE` (T719, TM3), or undefined for every other class and part. Set by the kernel. */
  modelHabitable: (id: string, xml: string) => number | undefined = () => undefined;
  /** Called by the validator for every nonexistent API function found in generated Lua (T776, ADR-0419). Set by the kernel. */
  onApiGap?: (name: string, ctx?: ApiGapContext) => void;

  /** A library of the universe by its id (T789), or undefined. Set by the kernel. */
  libraryOf: (id: string) => KnownLibrary | undefined = () => undefined;

  constructor(private sandbox: Sandbox) {}

  parseManifest(path: string, src: string): { manifest?: Manifest; errors: string[] } {
    let m: any;
    try {
      // The values of the contract 0.2 the Council still writes in Italian (T307a), then the fields of 0.3 (`aspetto`, `casi`, T308a):
      // internal before anything reads them, and the components and panel fields of 0.4 (`luce`, `cantiere.titolo`, T308b). The values
      // first: their repair reads the fields of before.
      m = internalManifest0_5(internalCardsIn(internalFields('manifest', internalManifest(JSON.parse(src)))));
    } catch (e) {
      return { errors: [`${path}: JSON non valido (${(e as Error).message})`] };
    }
    const errors: string[] = [];
    const err = (s: string) => errors.push(`${path}: ${s}`);
    if (typeof m !== 'object' || m === null) return { errors: [`${path}: deve essere un oggetto`] };
    if (typeof m.id !== 'string' || !ID_RE.test(m.id) || reservedName(m.id)) err(`id non valido "${m.id}" (es. "npc.villager")`);
    if (typeof m.name !== 'string' || !m.name) err('name mancante');
    // What one sees of it (T838): how long and in what words is whoever writes it's (`glanceFault`); here only that it is a text, so that a hand-written one opens.
    if (m.glance !== undefined && typeof m.glance !== 'string') err('glance deve essere un testo');
    if (!KINDS.includes(m.kind)) err(`kind deve essere uno tra ${KINDS.join(', ')}`);
    if (m.logic !== undefined && typeof m.logic !== 'string') err('logic deve essere un percorso relativo');
    // The events its `on_event` listens to (T773, ADR-0421): of the kernel's closed list, or `lua:<name>` for what a module says.
    if (m.events !== undefined) for (const e of eventErrors(m.events)) err(e);
    // The libraries its code calls, and those that are one (T789, ADR-0457): functions with no world of their own.
    if (m.uses !== undefined) for (const e of usesErrors(m.uses)) err(e);
    if (m.kind === 'library') for (const e of libraryErrors(m)) err(e);
    else if (m.exports !== undefined || (typeof m.id === 'string' && m.id.startsWith(LIBRARY_PREFIX))) err(`exports e un id ${LIBRARY_PREFIX}<nome> sono di una libreria (kind library)`);
    // Whether its code reads where a wanderer points (T783, ADR-0433).
    if (m.aim !== undefined && typeof m.aim !== 'boolean') err('aim deve essere true o false');
    // The bundle it was written in (T788, ADR-0447): a plain name, the one the kernel gave.
    if (m.bundle !== undefined && (typeof m.bundle !== 'string' || !BUNDLE_RE.test(m.bundle))) err('bundle deve essere il nome di un pacchetto (lettere minuscole, cifre e -)');
    if (m.appearance) {
      if (typeof m.appearance.glyph !== 'string' || [...m.appearance.glyph].length !== 1) err('appearance.glyph deve essere un singolo carattere');
      if (typeof m.appearance.color !== 'string') err('appearance.color mancante');
      if (m.appearance.model !== undefined && (typeof m.appearance.model !== 'string' || !MODEL_RE.test(m.appearance.model))) err(`appearance.model deve essere l'id di un modello di models/ (es. "pino"): "${m.appearance.model}"`);
      if (m.appearance.class !== undefined && !classOf(m.appearance.class)) err(`appearance.class sconosciuta "${m.appearance.class}" (note: ${CLASSES.map((c) => c.id).join(', ')})`);
      if (m.appearance.size !== undefined && !sizeOf(m.appearance.size)) err(`appearance.size sconosciuta "${m.appearance.size}" (taglie: ${SIZE_TIERS.map((t) => t.id).join(', ')})`);
    }
    if (['entity', 'item', 'player'].includes(m.kind) && !m.appearance) err(`un modulo ${m.kind} richiede appearance`);
    if (m.physics) {
      for (const k of ['radius', 'mass', 'friction', 'speed'])
        if (m.physics[k] !== undefined && (typeof m.physics[k] !== 'number' || !Number.isFinite(m.physics[k]))) err(`physics.${k} deve essere un numero`);
      if (m.physics.radius !== undefined && (m.physics.radius < 0.1 || m.physics.radius > 0.6)) err('physics.radius deve stare tra 0.1 e 0.6');
      // How much the world's wind carries it (T551): 0-1, only for something light.
      for (const e of driftErrors(m.physics)) err(e);
    }
    if (m.spawn) {
      const s = m.spawn;
      if (!Array.isArray(s.tiles) || !s.tiles.every((t: unknown) => typeof t === 'string')) err('spawn.tiles deve essere una lista di codici tile');
      if (typeof s.chance !== 'number' || s.chance < 0 || s.chance > 1) err('spawn.chance deve essere in [0,1]');
      if (!Number.isInteger(s.max) || s.max < 0 || s.max > 16) err('spawn.max deve essere un intero 0..16');
    }
    if (m.takeable !== undefined && typeof m.takeable !== 'boolean') err('takeable deve essere true o false');
    // Its role on the closed axis and its weight among the things of that role (T661, ADR-0345): only a thing of the world, not someone.
    if (m.role !== undefined || m.weight !== undefined) {
      for (const e of voiceErrors(m)) err(e);
      if (m.kind !== 'entity' && m.kind !== 'item') err('role e weight valgono solo per le cose del mondo (kind entity o item)');
    }
    // The spots of the nets it is made for (T731, ADR-0399): only a thing that stands, a list of names of spots.
    if (m.spot !== undefined) for (const e of spotNamesErrors(m.spot, m.kind)) err(e);
    // The distributions of the weights and the commons (T661): only in a data module; what the world names in them the kernel checks where it knows it.
    if (m.distributions !== undefined || m.commons !== undefined) {
      if (m.kind !== 'data') err('distributions e commons valgono solo in un modulo data');
      for (const e of distributionsErrors(m)) err(e);
    }
    // A structural set (T591, ADR-0295): only in a data module, its shape bounded; its programs run where the set is read (`structuralSet`).
    if (m.bricks !== undefined) {
      if (m.kind !== 'data') err('bricks vale solo in un modulo data');
      for (const e of brickSetErrors(m.bricks, 'surface')) err(e);
    }
    // The set of its underground (T611, U1): beside the surface's, in the same data module, its programs in under/.
    if (m.under !== undefined) {
      if (m.kind !== 'data') err('under vale solo in un modulo data');
      for (const e of underSetErrors(m as unknown as Record<string, unknown>)) err(e);
    }
    // Its complexes (T592, ADR-0297): the massings and the typologies beside the set, the height of its storeys; the programs run where a complex is made.
    if (m.bricks !== undefined || m.massings !== undefined || m.typologies !== undefined || m.premises !== undefined || m.underPremises !== undefined || m.workPremises !== undefined) for (const e of complexErrors(m)) err(e);
    // The plans of its complexes (T723, ADR-0386): the kinds of unit and the programs of the storeys beside the massings; the programs run where a plan is proved (`provePlan`).
    // Only where the manifest says them: what a client reads of a module has its typologies with their `plan` and neither `units` nor `plans`
    // (they stay on the server, rule 8f), and there the names resolve to nothing: the kernel's rule.
    if ((m.units !== undefined || m.plans !== undefined) && m.delves === undefined) {
      if (m.kind !== 'data') err('units e plans valgono solo in un modulo data');
      for (const e of planErrors(m)) err(e);
    }
    // The delves of the library (T736, ADR-0406): only in a data module, beside the kinds of unit of their halls and the programs of their
    // floors; what a program does on its sheet is the composition's (`composeDelve`: the next seed, the next program, the kernel's rule).
    if (m.delves !== undefined) {
      if (m.kind !== 'data') err('delves vale solo in un modulo data');
      if (m.massings !== undefined) err('delves sta in un modulo suo, non accanto alle masse dei complessi');
      for (const e of delveModuleErrors(m)) err(e);
    }
    // A kind of net of the world (T729, ADR-0390): only in a data module named `net.<name>`, its shape within the kernel's ceilings; what
    // its route does on the ground is the proof's (`proveNet`). The terrains its strips write are the palette's, where a strip says one.
    if (m.net !== undefined) {
      if (m.kind !== 'data') err('net vale solo in un modulo data');
      if (typeof m.id !== 'string' || !m.id.startsWith(NET_PREFIX)) err(`il modulo di una rete si chiama ${NET_PREFIX}<nome>`);
      for (const e of netErrors(m.net)) err(e);
    }
    // The author's premises for the nets of every setting (T732, ADR-0398): only in a data module, the seed's kinds within their own premises.
    if (m.netPremises !== undefined) {
      if (m.kind !== 'data') err('netPremises vale solo in un modulo data');
      for (const e of netPremisesFieldErrors(m.netPremises)) err(e);
    }
    // The precincts of the library (T742, ADR-0402): only in a data module, the shape of every voice; what its program does on its sheet is the proof's (`provePrecinct`).
    if (m.precincts !== undefined) {
      if (m.kind !== 'data') err('precincts vale solo in un modulo data');
      for (const e of precinctErrors(m.precincts)) err(e);
    }
    // The author's premises for the precincts and the delves of every setting (T795, ADR-0454): only in a data module.
    for (const [field, errorsOf] of [['precinctPremises', precinctPremisesErrors], ['delvePremises', delvePremisesErrors]] as const) {
      if (m[field] === undefined) continue;
      if (m.kind !== 'data') err(`${field} vale solo in un modulo data`);
      for (const e of errorsOf(m[field])) err(e);
    }
    // The tables of the people of the world (T790, ADR-0425): only in a data module, plain words and bounded numbers (never regexes).
    if (m.society !== undefined) {
      if (m.kind !== 'data') err('society vale solo in un modulo data');
      for (const e of societyErrors(m.society)) err(e);
    }
    // The catalogues of the settings (T778, ADR-0443): only in their module, closed values and plain words within their ceilings (never regexes).
    for (const [field, errorsOf] of Object.entries(SETTINGS_FIELDS)) {
      const said = (m as Record<string, unknown>)[field];
      if (said === undefined) continue;
      if (m.kind !== 'data' || m.id !== SETTINGS_MODULE) err(`${field} vale solo nel modulo data ${SETTINGS_MODULE}`);
      for (const e of errorsOf(said, m.furniture)) err(e);
    }
    // The money of the universe (T855, ADR-0463): in its own module or beside the items of a pack; whether its coins are things of the world is asked where one writes it (`currencyHeld`).
    if (m.currency !== undefined) {
      if (m.kind !== 'data' || (m.id !== CURRENCY_MODULE && !String(m.id).startsWith('items.'))) err(`currency vale solo nel modulo data ${CURRENCY_MODULE}, o in un pacchetto di oggetti`);
      for (const e of currencyErrors(m.currency)) err(e);
    }
    // The stamp shapes of the environments (T779): only in a data module, validated grids or houses obeying rule 10 and metre lots.
    if (m.stamps !== undefined) {
      if (m.kind !== 'data') err('stamps vale solo in un modulo data');
      for (const e of stampsErrors(m.stamps)) err(e);
    }
    // Only a thing of the world is taken (T292): not someone, not an item (it is one already), not what the world is made of.
    if (m.takeable === true && (m.kind !== 'entity' || m.persona !== undefined)) err('takeable vale solo per le cose del mondo (kind entity, senza persona)');
    // A vehicle (T439, ADR-0227): a thing of the world that carries, within the kernel's limits; not someone, not a thing one takes.
    if (m.vehicle !== undefined) {
      for (const e of vehicleSpecErrors(m.vehicle)) err(e);
      if (m.kind !== 'entity' || m.persona !== undefined || m.takeable === true) err('vehicle vale solo per le cose del mondo che non si prendono (kind entity, senza persona né takeable)');
    }
    // A rung ladder (T610, ADR-0305): a thing of the world that stays where the kernel leans it, within the climb (rule 10: what looks like a ladder is climbed).
    if (m.ladder !== undefined) {
      for (const e of ladderErrors(m.ladder)) err(e);
      if (m.kind !== 'entity' || m.persona !== undefined || m.takeable === true || m.vehicle !== undefined || m.physics?.solid === true || (typeof m.physics?.drift === 'number' && m.physics.drift > 0)) err('ladder vale solo per le cose del mondo che stanno dove il kernel le appoggia (kind entity, senza persona, takeable, vehicle, drift, né solid)');
    }
    if (m.interaction && !['talk', 'read', 'lua'].includes(m.interaction.type)) err('interaction.type deve essere talk, read o lua');
    if (m.interaction?.type === 'talk' && typeof m.persona !== 'string') err('un personaggio (talk) richiede "persona"');
    if (m.kind === 'item') {
      const it = m.item;
      if (!it || typeof it !== 'object') err('un modulo item richiede "item"');
      else {
        if (typeof it.stackable !== 'boolean' || typeof it.equippable !== 'boolean') err('item.stackable e item.equippable devono essere booleani');
        if (!Number.isInteger(it.maxStack) || it.maxStack < 1 || it.maxStack > 99) err('item.maxStack deve essere 1..99');
        if (typeof it.weight !== 'number' || it.weight < 0 || it.weight > 50) err('item.weight deve essere 0..50');
      }
    }
    if (m.tiles) {
      for (const [code, t] of Object.entries<any>(m.tiles)) {
        if (code.length !== 1 || code === '?' || code === '*' || code === '/' || code === '[' || code === ']') err(`codice tile "${code}" non valido`);
        if (typeof t.name !== 'string' || typeof t.solid !== 'boolean' || typeof t.color !== 'string' || !HEX_RE.test(t.color)) err(`tile "${code}" incompleta (name, color #rrggbb, solid)`);
        if (t.speed !== undefined && (typeof t.speed !== 'number' || t.speed < 0.2 || t.speed > 2)) err(`tile "${code}": speed fuori intervallo`);
        if (t.layer !== undefined && !LAYERS.includes(t.layer)) err(`tile "${code}": layer deve essere uno tra ${LAYERS.join(', ')}`);
        // How a body crosses it (T437, ADR-0224): a crossing of the three, as `solid` says, swum only where it is a liquid, within the limits.
        if (t && typeof t === 'object') for (const e of terrainPhysicsErrors(code, t)) errors.push(`${path}: ${e}`);
        // The grain of its ground (T547, ADR-0267): only how it looks, but a colour and a density within the range.
        if (t && typeof t === 'object') for (const e of grainErrors(code, t.grain)) errors.push(`${path}: ${e}`);
        // Its cover (T545, ADR-0269): only how it looks, but at most three kinds, each a program's id and a density within the range.
        if (t && typeof t === 'object') for (const e of coverErrors(code, t.cover)) errors.push(`${path}: ${e}`);
        // The inset of its top (T548, ADR-0271): only how it looks, but under a level of the relief.
        if (t && typeof t === 'object') for (const e of insetErrors(code, t.inset)) errors.push(`${path}: ${e}`);
        // Its cut (T550, ADR-0284): whole levels within the step, only on the ground one walks and never on the base ground.
        if (t && typeof t === 'object') for (const e of cutErrors(code, t)) errors.push(`${path}: ${e}`);
        // Its alignment (T549, ADR-0280): only how it looks, `line` or `none`, a line only on the ground, a wall or the vegetation.
        if (t && typeof t === 'object') for (const e of alignErrors(code, t)) errors.push(`${path}: ${e}`);
        // What the wind takes from it (T551, ADR-0294): particles of a kind the kernel knows (the spray only of a liquid) or a thing of the world.
        if (t && typeof t === 'object') for (const e of windborneErrors(code, t.windborne, 'tile', t.layer === 'liquid')) errors.push(`${path}: ${e}`);
      }
    }
    if (m.strata !== undefined) for (const e of strataErrors(m.strata)) err(e);
    // The master's switch of the repair of the cover by the name (T546, ADR-0275).
    if (m.coverByName !== undefined && typeof m.coverByName !== 'boolean') err('coverByName deve essere true o false');
    if (m.container && (!Number.isInteger(m.container.size) || m.container.size < 1 || m.container.size > 24 || typeof m.container.loot !== 'string')) err('container: size 1..24 e loot');
    if (m.actions && (!Array.isArray(m.actions) || m.actions.some((a: any) => typeof a?.id !== 'string' || typeof a?.label !== 'string'))) err('actions: lista di {id, label}');
    if (m.items) errors.push(...this.validateItems(m.items).map((e) => `${path}: ${e}`));
    if (m.fragments && !Array.isArray(m.fragments)) err('fragments deve essere una lista');
    if (m.cases && (!Array.isArray(m.cases) || m.cases.some((c: any) => typeof c?.title !== 'string' || !Array.isArray(c?.watch)))) err('cases: lista di {title, watch, …}');
    return errors.length ? { errors } : { manifest: m as Manifest, errors };
  }

  validateItems(items: unknown): string[] {
    if (!Array.isArray(items)) return ['items deve essere una lista'];
    const errors: string[] = [];
    const seen = new Set<string>();
    for (const it of items as ItemDef[]) {
      const w = `oggetto ${it?.id}`;
      if (typeof it?.id !== 'string' || !/^item\.[a-z0-9-]+$/.test(it.id)) errors.push(`${w}: id non valido`);
      else if (seen.has(it.id)) errors.push(`${w}: id duplicato`);
      seen.add(it?.id);
      if (typeof it?.name !== 'string' || !it.name) errors.push(`${w}: name mancante`);
      if (!(ITEM_CATEGORIES as readonly string[]).includes(it?.category)) errors.push(`${w}: categoria sconosciuta`);
      if (typeof it?.weight !== 'number' || it.weight < 0 || it.weight > 50) errors.push(`${w}: weight 0..50`);
      if (!Number.isInteger(it?.stack) || it.stack < 1 || it.stack > 99) errors.push(`${w}: stack 1..99`);
      if (!Array.isArray(it?.tags)) errors.push(`${w}: tags`);
    }
    return errors.slice(0, 6);
  }

  /**
   * The rule of the uses (T489, ADR-0251): a new thing of the Council has a use the world knows (`usesOf`: eaten, worn, lit, a bag, an
   * action with effects, a recipe, a trade, a site, a mission) or is a decoration; else the reason, by id, which goes back to the Narrator.
   * Only for what the Council writes now: the things of before are marked by the kernel (`markDecorations`), never refused on loading.
   */
  validateItemUses(items: readonly ItemDef[], world: UseWorld, declared?: ReadonlyMap<string, string>): Map<string, string> {
    const out = new Map<string, string>();
    for (const d of items) {
      const why = useError(d, world, declared?.get(d.id));
      if (why) out.set(d.id, why);
    }
    return out;
  }

  /**
   * The rule of the world's lexicon for non-Earth worlds (ADR-0360): flags items whose names use common terrestrial flora, fauna, food
   * or organic material names without adapting them to the world's lexicon. Returns a map of item id → reason for the Narrator.
   */
  validateWorldItemNames(items: readonly ItemDef[], ctx: EarthCheckContext): Map<string, EarthNameIssue> {
    const out = new Map<string, EarthNameIssue>();
    for (const issue of earthNameIssues(items, ctx)) {
      if (issue.id) out.set(issue.id, issue);
    }
    return out;
  }

  checkLua(path: string, src: string): string[] {
    const e = this.sandbox.check(src, path);
    return e ? [e] : [];
  }

  /**
   * `entry`: what the index entry of a model not in the library yet says (its own time, whether it grows by rules, T370; whether it is a part
   * of the world, T472) and the files of models/ it will read that are not written yet (a part the model includes, T472).
   */
  validateFile(
    path: string,
    content: string,
    box?: [number, number, number],
    entry?: { time?: number; grows?: boolean; base?: number; part?: boolean; files?: Record<string, string>; habitable?: number; onFloor?: (m: HabitableFloor) => void },
  ): string[] {
    if (path.endsWith('.lua')) return this.checkLua(path, content);
    if (/^models\/[^/]+\.xml$/.test(path) && isTileset(content)) return tilesetErrors(path, content, (f) => this.modelFile(f));
    if (/^models\/[^/]+\.xml$/.test(path)) {
      const id = path.slice('models/'.length, -'.xml'.length);
      if (entry?.part ?? this.modelPart(id)) return worldPartModelErrors(path, content, entry?.time ?? this.modelTime(id), box ?? this.modelBox(id));
      const extra = entry?.files ?? {};
      const read = (f: string) => (Object.prototype.hasOwnProperty.call(extra, f) ? extra[f] : this.modelFile(f));
      const habitable = entry?.habitable !== undefined ? entry.habitable : this.modelHabitable(id, content);
      return modelErrors(path, content, entry?.time ?? this.modelTime(id), box ?? this.modelBox(id), mjxIncludes(content, read), {
        groundJoins: entry?.grows ?? this.modelGrows(id),
        base: entry?.base ?? this.modelBase(id),
        ...(habitable ? { habitable } : {}),
        ...(entry?.onFloor ? { onFloor: entry.onFloor } : {}),
      });
    }
    if (/^models\/[^/]+\.txt$/.test(path)) return ruleFileErrors(path, content);
    // The master's directives (T374): sections the Council reads, within their caps; what breaks the fourth wall is left out, not an error.
    if (path === CAMPAIGN_FILE) return readCampaign(content).errors;
    if (path.endsWith('manifest.json')) return this.parseManifest(path, content).errors;
    // The reserve of the names (T662): each entry a name of a known kind.
    if (path === NAMES_FILE) return namesFileErrors(content);
    // The world's own lexicon (ADR-0360): coined words for non-Earth worlds.
    if (path === WORLD_LEXICON_FILE) return worldLexiconFileErrors(content);
    // The interiors by role (T663): each a role of a building with its rules.
    if (path === ROLE_INTERIORS_FILE) return roleInteriorsFileErrors(content);
    // The outdoor things of the universe (T834): a list that holds.
    if (path === PROPS_FILE) return worldPropsFileErrors(content);
    if (path === ORNAMENTS_FILE) return worldOrnamentsFileErrors(content);
    // The index of the models: the role and the weight of a structure (T661), whether it is unique and where it was dressed first (T663), the rest as it was.
    if (path === 'models/index.json') {
      try {
        const index = JSON.parse(content) as Record<string, unknown>;
        if (!index || typeof index !== 'object' || Array.isArray(index)) return [`${path}: un oggetto id → voce`];
        return Object.entries(index).flatMap(([id, e]) =>
          e && typeof e === 'object'
            ? [...voiceErrors(e as { role?: unknown; weight?: unknown }), ...dressErrors(e as { unique?: unknown; dressed?: unknown; was?: unknown; floor?: unknown })].map((x) => `${path}: ${id}: ${x}`)
            : [],
        );
      } catch (e) {
        return [`${path}: JSON non valido (${(e as Error).message})`];
      }
    }
    if (path.endsWith('.json')) {
      try {
        JSON.parse(content);
        return [];
      } catch (e) {
        return [`${path}: JSON non valido (${(e as Error).message})`];
      }
    }
    return [];
  }

  /** Checks generated Lua for unknown API calls and sandbox-forbidden names, reporting every nonexistent API function to `onApiGap` (T776). */
  checkApi(logic: string, ctx?: ApiGapContext, uses: readonly string[] = []): string[] {
    if (this.onApiGap) {
      for (const name of unknownApiCalls(logic, uses)) this.onApiGap(name, ctx);
    }
    return apiErrors(logic, uses);
  }

  /**
   * What is wrong with the libraries a code uses (T789): one that is not there, one that came in another bundle, a function it does not have.
   * `more`: those written with it. The libraries found go to `into`, for the dry load.
   */
  checkUses(manifest: Pick<Manifest, 'uses' | 'bundle'>, logic: string, more: readonly KnownLibrary[] = [], into: KnownLibrary[] = [], gap?: ApiGapContext): string[] {
    const errors: string[] = [];
    for (const id of manifest.uses ?? []) {
      const lib = more.find((l) => l.id === id) ?? this.libraryOf(id);
      if (!lib || (lib.bundle !== undefined && lib.bundle !== manifest.bundle)) {
        errors.push(lib ? `la libreria «${id}» è del pacchetto «${lib.bundle}»: la usano solo i suoi moduli` : `la libreria «${id}» non esiste`);
        if (!lib) this.onApiGap?.(id, gap);
        continue;
      }
      into.push(lib);
      const none = libraryCalls(logic, id).filter((f) => !lib.exports.includes(f));
      if (none.length) errors.push(`${none.map((f) => `${id}.${f}`).join(', ')} non esiste (${id} ha: ${lib.exports.join(', ')})`);
    }
    return errors;
  }

  /** A library that would enter (T789): what its code reaches for is not there, it loads without the Host, its functions are those its manifest says. */
  validateLibrary(manifest: Manifest, logic: string): string[] {
    const path = `modules/${manifest.id}/logic.lua`;
    const errors = [...this.checkLua(path, logic), ...this.checkApi(logic, { module: manifest.id }, libraryReaches(logic).filter((r) => r.startsWith(LIBRARY_PREFIX)))];
    for (const r of libraryReaches(logic)) errors.push(`${r}: una libreria non vede il mondo né un'altra libreria, riceve valori e ne restituisce`);
    if (errors.length) return errors;
    const tried = this.sandbox.probeLibrary({ id: manifest.id, src: logic, path });
    if ('error' in tried) return [tried.error];
    const said = (manifest.exports ?? []).map((e) => e.name);
    for (const f of said) if (!tried.functions.includes(f)) errors.push(`exports dice ${f} ma logic.lua non ha M.${f}`);
    for (const f of tried.functions) if (!said.includes(f)) errors.push(`logic.lua ha M.${f} ma exports non la dice: nessuno saprebbe che c'è`);
    return errors;
  }

  /**
   * A forged module: manifest shape, Lua that compiles, uses only the API and loads; and what looks like a vehicle is one (T487, ADR-0244:
   * `media` what the world's vehicles move on, the void only in a world of the void).
   */
  validateForged(manifest: Manifest, logic: string, existingIds: Set<string>, opts: { system?: boolean; bare?: boolean; library?: boolean; libraries?: readonly KnownLibrary[]; media?: readonly VehicleMedium[]; gap?: ApiGapContext } = {}): string[] {
    const path = `modules/${manifest.id}/manifest.json`;
    const errors = [...this.parseManifest(path, JSON.stringify(manifest)).errors, ...vehicleClaimErrors(manifest, opts.media).map((e) => `${path}: ${e}`)];
    if (existingIds.has(manifest.id)) errors.push(`id già esistente: ${manifest.id}`);
    // A library only from a bundle (T789): what several modules written together share.
    if (manifest.kind === 'library' && opts.library) return errors.length ? errors : this.validateLibrary(manifest, logic);
    // Systems only from the Forge of mechanics, and only with a panel (ADR-0028); or without one (`bare`, T788) where what one uses is a
    // thing or a tool of its bundle.
    if (manifest.kind !== 'entity' && manifest.kind !== 'item' && !(opts.system && manifest.kind === 'system' && (manifest.ui || opts.bare))) errors.push(`la Fucina non può creare moduli di tipo ${manifest.kind}`);
    // Its panels (T782, ADR-0430): of the kinds the kernel draws, within its ceilings. Only of what is written now: a universe that exists is read as it is.
    if (manifest.ui !== undefined) errors.push(...panelErrors(manifest.ui).map((e) => `${path}: ${e}`));
    errors.push(...this.checkLua(`modules/${manifest.id}/logic.lua`, logic));
    const gap = { module: manifest.id, ...opts.gap };
    errors.push(...this.checkApi(logic, gap, manifest.uses));
    const libraries: KnownLibrary[] = [];
    errors.push(...this.checkUses(manifest, logic, opts.libraries ?? [], libraries, gap));
    if (!errors.length) {
      // Dry load: the chunk must run and return a table, in a VM apart from the live universe.
      const err = this.sandbox.probe(logic, `modules/${manifest.id}/logic.lua`, libraries);
      if (err) errors.push(err);
      // What the manifest says it listens to and what the code hears are one thing (T773): an `on_event` nobody calls, or events nobody hears, would fail in silence.
      else {
        const hears = this.sandbox.probed('on_event');
        const listens = (manifest.events?.length ?? 0) > 0;
        if (listens && !hears) errors.push(`il manifest ascolta ${manifest.events!.join(', ')} ma logic.lua non ha M.on_event(name, data)`);
        if (hears && !listens) errors.push('logic.lua ha M.on_event ma il modulo non dice quali eventi ascolta ("events"): non sarebbe mai chiamata');
        // Who draws a button, a list one chooses in, a line, a board, hears what is done on it (T782): without `on_ui` it would do nothing, in silence.
        const pressed = panelsOf(manifest).find(usesOnUi);
        if (pressed && !this.sandbox.probed('on_ui')) errors.push(`il pannello «${pressed.title}» ha elementi che si usano ma logic.lua non ha M.on_ui(user, action, value, ctx)`);
        // Who reads where a wanderer points says so (T783, ADR-0433): the kernel writes it (`readsAim`), and without it their client would keep it to itself.
        if (!manifest.aim && readsAim(stripLuaText(logic))) errors.push('logic.lua legge dove mira il viandante (input.aim) ma il manifest non dice "aim": true: troverebbe solo la direzione in cui guarda');
        // Who asks the Council hears the answer (T786, ADR-0426): without it the question would cost and nobody would know what came back.
        if (ASKS_COUNCIL_RE.test(stripLuaText(logic)) && !manifest.events?.includes(COUNCIL_ANSWER)) errors.push(`logic.lua chiede al Concilio (council.ask) ma il modulo non ascolta "${COUNCIL_ANSWER}" ("events", e M.on_event): la risposta non arriverebbe mai`);
        // Who asks to be called back hears it (T854, ADR-0465): in generated code the kernel writes the event itself (`eventsOf`).
        if (asksTimers(logic) && !manifest.events?.includes(TIMER_EVENT)) errors.push(`logic.lua chiede di essere richiamata (world.after) ma il modulo non ascolta "${TIMER_EVENT}" ("events", e M.on_event): nessuno la sentirebbe`);
      }
    }
    return errors;
  }

  validateModuleFiles(files: FileMap, existingIds: Set<string>): string[] {
    const manifests = Object.keys(files).filter((p) => p.endsWith('/manifest.json'));
    if (manifests.length !== 1) return ['un modulo deve contenere esattamente un manifest.json'];
    const { manifest, errors } = this.parseManifest(manifests[0], files[manifests[0]]);
    if (!manifest) return errors;
    const logicPath = manifests[0].replace(/manifest\.json$/, manifest.logic ?? 'logic.lua');
    return this.validateForged(manifest, files[logicPath] ?? 'return {}', existingIds);
  }

  /** A rune line is valid generated code: it compiles, has no calls, statements only `a = a` on safe symbols. */
  runeErrors(line: string): string[] {
    const tokens = tokenize(line);
    if (!tokens.length) return ['vuota'];
    const bad = tokens.find((t) => !TOKEN_RE.test(t));
    if (bad) return [`token non valido "${bad}"`];
    if (tokens.includes('(')) return ['chiamate di funzione non ammesse'];
    const src = tokens.join(' ');
    const kind = this.sandbox.runeKind(src);
    if ('error' in kind) return [`non compila (${kind.error})`];
    if (kind.kind === 'stmt') {
      const m = /^(.+?) = (.+)$/.exec(src);
      if (!m || m[1] !== m[2] || !IDENTITY_SAFE.has(m[1])) return ['istruzione con effetti non ammessa'];
    }
    return [];
  }

  /**
   * A layout program must compile, write only known terrain, terminate, and leave a playable chunk on
   * real drafts (enough walkable ground once the kernel has carved its paths); the program of its strata, if it has one (T478), is tried on
   * the same drafts (`strataProgramErrors`), with `strata` the terrains of the strata it may write (the seed's if not said).
   */
  validateEnvironment(
    id: string,
    def: EnvironmentDef,
    palette: Record<string, TerrainDef>,
    drafts: string[][],
    strata: Record<string, TerrainDef> = strataPalette(undefined),
    stamps?: Readonly<Record<string, StampDef>>,
  ): string[] {
    const errors: string[] = [];
    if (!def || typeof def.name !== 'string' || typeof def.description !== 'string') return [`${id}: name e description obbligatori`];
    // The air of its places (T446): only false says.
    if ((def as { air?: unknown }).air !== undefined && (def as { air?: unknown }).air !== false) return [`${id}: air è false (i suoi luoghi non hanno aria) o non c'è`];
    // Its streets (T548): a width in range and a code; a sidewalk the palette does not have is read as none.
    const street = streetErrors(id, (def as { street?: unknown }).street);
    if (street.length) return street;
    // The biomes it stands on (T661): of the closed axis.
    const biome = biomeErrors((def as { biome?: unknown }).biome).map((e) => `${id}: ${e}`);
    if (biome.length) return biome;
    // What the whole place is for, where it is one great work (T837): a role of the axis.
    const role = (def as { role?: unknown }).role;
    if (role !== undefined && !readRole(role)) return [`${id}: role, ciò per cui è il luogo intero, uno tra ${ROLES.join(', ')}`];
    // The settings it is for (T780): names, an environment of the seed's.
    const setting = settingErrors((def as { setting?: unknown }).setting).map((e) => `${id}: ${e}`);
    if (setting.length) return setting;
    // The band it stands on (T713): the orbit or a planet, a whole number.
    // How dense the grid of its streets is (T730): one of the three.
    const grid = gridErrors(id, (def as { grid?: unknown }).grid);
    if (grid.length) return grid;
    const band = (def as { band?: unknown }).band;
    if (band !== undefined && !(typeof band === 'number' && Number.isInteger(band) && band >= 0 && band <= MAX_PLANETS)) return [`${id}: band, la fascia dei suoi luoghi: 0 l'orbita, da 1 a ${MAX_PLANETS} un pianeta`];
    try {
      compile(def.program, 0, stamps);
    } catch (e) {
      return [`${id}: ${(e as Error).message}`];
    }
    const unknown = [...writtenCodes(def.program)].filter((c) => !palette[c] || c === '?');
    if (unknown.length) errors.push(`${id}: scrive codici inesistenti ${unknown.join(', ')}`);
    if (errors.length) return errors;
    // The buildings its rules draw (T651, T718), and below those the drafts of trial show (a stamp's, a rule's that `oddBuildings` cannot read),
    // laid out as a new plan is (from the metre: the huts and the stable of a pen of 4 × 4).
    const odd = new Set<string>(oddBuildings(def.program, palette));
    let lots = 0, stripLots = 0;
    // The strip of the streets among its drafts of trial (T730, ADR-0396), for an environment that says how dense its grid is: laid as
    // the kernel lays the seat of a street before its program runs (four tiles deep, walked, frozen), on its four sides where it says a
    // street on every border, on two where one line in two. Its buildings hold the Medium there too.
    const density = readGrid((def as { grid?: unknown }).grid);
    const sides = density === 'every' ? [true, true, true, true] : density === 'sparse' ? [true, false, true, false] : undefined;
    const strip = (size: number): { codes: Map<number, string>; held: Set<number>; closed: Set<number> } => {
      const held = new Set<number>();
      for (let r = 0; r < size; r++)
        for (let c = 0; c < size; c++) if ((sides![0] && c < TRIAL_STRIP) || (sides![1] && c >= size - TRIAL_STRIP) || (sides![2] && r < TRIAL_STRIP) || (sides![3] && r >= size - TRIAL_STRIP)) held.add(r * size + c);
      return { codes: new Map([...held].map((i) => [i, 'p'])), held, closed: new Set() };
    };
    drafts.forEach((draft, i) => {
      try {
        const r = layout(draft, palette, { cx: 100 + i, cy: -100, seed: 1, program: def.program, pathCode: 'p', swim: true, metric: true, stampPrograms: true, ...(stamps ? { stamps } : {}) });
        const open = (rows: string[]) => rows.join('').split('').filter((c) => palette[c]?.solid === false).length;
        // Judged against what the draft offered: a forest draft is allowed to stay mostly forest.
        const cells = draft.length * draft.length;
        const needed = Math.min(cells * 0.25, open(draft) * 0.5);
        if (open(r.grid) < needed) errors.push(`${id}: lascia troppo poco spazio calpestabile`);
        if (r.steps >= 4000) errors.push(`${id}: non termina (troppi passi): usa "steps"`);
        // A building narrower than the Medium structure from the metre (T718, ADR-0377): no room of 9 tiles² fits in it, the Medium juts out of
        // it. Before (T651, ADR-0334) the buildings of 5 and 6, where a structure stayed a toy house of 2.5 tiles: they hold the Medium of 4 now.
        for (const l of r.lots) {
          const w = l.x1 - l.x0 + 1, h = l.y1 - l.y0 + 1;
          if (narrowLot(w, h)) odd.add(`${w}×${h}`);
        }
        lots += r.lots.length;
        if (sides && palette.p) {
          const laid = layout(draft, palette, { cx: 100 + i, cy: -100, seed: 1, program: def.program, pathCode: 'p', swim: true, metric: true, stampPrograms: true, seat: strip(draft.length), ...(stamps ? { stamps } : {}) });
          if (laid.steps >= 4000) errors.push(`${id}: non termina (troppi passi) con la fascia delle vie: usa "steps"`);
          for (const l of laid.lots) {
            const w = l.x1 - l.x0 + 1, h = l.y1 - l.y0 + 1;
            if (narrowLot(w, h)) odd.add(`${w}×${h}`);
          }
          stripLots += laid.lots.length;
        }
      } catch (e) {
        errors.push(`${id}: ${e instanceof MjError ? e.message : (e as Error).message}`);
      }
    });
    if (odd.size)
      errors.push(
        `${id}: edifici di ${[...odd].join(', ')} caselle: un edificio è largo almeno ${MEDIUM_LOT} × ${MEDIUM_LOT} muri compresi (con l'anello di terreno libero attorno l'input è di ${MEDIUM_LOT + 2} × ${MEDIUM_LOT + 2}): da ${MEDIUM_LOT} × ${MEDIUM_LOT} a ${LARGE_LOT - 1} × ${LARGE_LOT - 1} regge una struttura Media, il monolocale di ${MEDIUM_LOT} × ${MEDIUM_LOT} caselle, da ${LARGE_LOT} × ${LARGE_LOT} una Grande; in uno più stretto non sta una stanza di ${HABITABLE.floor} caselle² e la casa ne sporge`,
      );
    // An environment that says a street on every border is written for the block the streets leave: its buildings stand inside it.
    if (density === 'every' && lots > 0 && !stripLots) errors.push(`${id}: grid "every" ma con la via sui quattro lati non resta nessun edificio: è per gli ambienti scritti per l'isolato di ${18 - 2 * TRIAL_STRIP} × ${18 - 2 * TRIAL_STRIP} caselle che le vie lasciano (le prime ${TRIAL_STRIP} caselle da ogni lato sono della via); altrimenti "sparse" (una via ogni due confini) o "none"`);
    // The program of its strata (T478, ADR-0249), if it has one: run on the same drafts as the world runs it.
    if (def.strata !== undefined) for (const e of strataProgramErrors(def.strata, drafts, palette, strata)) errors.push(`${id}: strati: ${e}`);
    return [...new Set(errors)];
  }

  /**
   * The Cartographer's plan: place and environment are essential (fatal); objects, runes and new
   * things that break a rule are dropped one by one, so nothing invalid ever enters the world.
   */
  /** `vehicles` (T487): the modules of `placeable` that are vehicles, at most `PLACE_RIDES` of which a place has (T678; before, one). */
  validatePlan(plan: ChunkPlan, layouts: Set<string>, placeable: Set<string>, vehicles: ReadonlySet<string> = new Set()): PlanVerdict {
    const errors: string[] = [];
    const dropped: string[] = [];
    // An environment of the seed by its Italian id of the contract 0.1 (T307a): the one it became.
    const named = internalName('ambienti', plan.layout ?? '');
    if (!layouts.has(plan.layout) && layouts.has(named)) plan = { ...plan, layout: named };
    if (!plan.place?.name || plan.place.name.length > 60) errors.push('luogo.nome mancante o troppo lungo');
    if (typeof plan.place?.description !== 'string' || plan.place.description.length > 300) errors.push('luogo.descrizione non valida');
    if (!layouts.has(plan.layout)) errors.push(`ambiente sconosciuto "${plan.layout}" (scegli tra: ${[...layouts].join(', ')})`);
    if (errors.length) return { errors, plan, dropped };
    // The name of the water and the text of a sign (T662): the kernel writes them from the reserve; one line of text, or nothing.
    const line = (v: unknown) => typeof v === 'string' && v.trim().length > 0 && v.length <= 60 && !/[<>p{Cc}]/u.test(v);
    if (plan.place.water !== undefined && !line(plan.place.water)) {
      dropped.push('luogo.acqua: non è un nome');
      const { water: _, ...place } = plan.place;
      plan = { ...plan, place };
    }
    if (plan.objects.some((o) => o.sign !== undefined && !line(o.sign))) {
      dropped.push('cartello: non è un nome');
      plan = { ...plan, objects: plan.objects.map((o) => (o.sign !== undefined && !line(o.sign) ? (({ sign: _, ...rest }) => rest)(o) : o)) };
    }
    let rides = 0;
    const objects = plan.objects.filter((o) => {
      if (!placeable.has(o.module)) {
        dropped.push(`oggetto ${o.module}: modulo inesistente o non posizionabile`);
        return false;
      }
      // The vehicles of a place (T487, T678): at most `PLACE_RIDES`, where the kernel found they can move (the catalogue offers them only there).
      if (vehicles.has(o.module) && rides++ >= PLACE_RIDES) {
        dropped.push(`oggetto ${o.module}: al più ${PLACE_RIDES} veicoli per luogo`);
        return false;
      }
      return true;
    });
    const runes = plan.runes
      .map((r) => lex(r).join(' '))
      .filter((line) => {
        const e = this.runeErrors(line);
        if (e.length) dropped.push(`runa «${line}»: ${e.join(', ')}`);
        return !e.length;
      });
    const fresh = plan.fresh.filter((f) => {
      const ok = f.concept.length >= 3 && f.concept.length <= 200;
      if (!ok) dropped.push(`nuovo «${f.concept}»: non valido`);
      return ok;
    });
    const strutture = (plan.structures ?? []).filter((s) => {
      const ok = s.concept.length >= 3 && s.concept.length <= 120;
      if (!ok) dropped.push(`struttura «${s.concept}»: non valida`);
      return ok;
    }).map((s) => {
      // A cellar is said true or not at all (T417).
      const { cellar, ...plain } = s;
      s = cellar === true ? { ...plain, cellar } : plain;
      // A size that is not one of D&D's (ADR-0092) is dropped: the structure keeps its lot's.
      if (s.size === undefined || sizeOf(s.size)) return s;
      const size = sizeOf(internalName('taglie', s.size));
      if (size) return { ...s, size: size.id };
      dropped.push(`struttura «${s.concept}»: taglia «${s.size}» sconosciuta`);
      const { size: _, ...rest } = s;
      return rest;
    });
    // What goes under (T417, ADR-0091 point 4) needs a structure with a cellar: without one it goes inside.
    const below = strutture.some((s) => s.cellar);
    const down = <T extends { where: Where }>(o: T): T => (o.where === 'under' && !below ? { ...o, where: 'inside' } : o);
    return { errors, dropped, plan: { ...plan, objects: objects.map(down), runes, fresh: fresh.map(down), structures: strutture, ground: plan.ground.filter((g) => g.trim().length >= 2 && g.length <= 60) } };
  }
}

export interface EffectContext {
  palette: Record<string, TerrainDef>;
  /** Item id by (fuzzy) name. */
  item: (name: string) => string | undefined;
  /** Summonable entity module id by id or name. */
  module: (name: string) => string | undefined;
  loot: Set<string>;
}

export interface EffectVerdict {
  effects: Effect[];
  dropped: string[];
  /** Items named by crea_oggetto that do not exist yet (the Narrator can define them, then validate again). */
  unknownItems: string[];
  /** Effect types not in the closed set (T776). */
  unknownEffects: string[];
}

const num = (v: unknown, lo: number, hi: number, def: number) => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : def;
};

/**
 * Effects chosen by the Council, from the closed set: unknown types are dropped, numbers clamped,
 * names resolved to ids (items, modules, terrains). What remains is safe to apply. The Italian of the contract 0.1, which the
 * Council still writes until its prompts change (T310), is made internal first (`{tipo: 'luce'}` → `{type: 'light'}`, T307a).
 */
export function validateEffects(raw: unknown, ctx: EffectContext): EffectVerdict {
  const out: EffectVerdict = { effects: [], dropped: [], unknownItems: [], unknownEffects: [] };
  const list = Array.isArray(raw) ? raw.slice(0, 8) : [];
  // A terrain by its code, its id or its name (in the language of the world), then by a name that holds the word.
  const tileCode = (v: unknown): string | undefined => {
    const s = String(v ?? '').trim();
    if (!s) return undefined;
    if (ctx.palette[s] && s !== '?') return s;
    const n = s.toLowerCase();
    const codes = Object.keys(ctx.palette).filter((c) => c !== '?');
    const id = internalName('terreni', n);
    return (
      codes.find((c) => ctx.palette[c].id === n || ctx.palette[c].id === id) ??
      codes.find((c) => ctx.palette[c].name.toLowerCase() === n) ??
      codes.find((c) => ctx.palette[c].name.toLowerCase().includes(n) || n.includes(ctx.palette[c].name.toLowerCase()))
    );
  };
  for (const r of list) {
    if (!r || typeof r !== 'object') continue;
    const e = internalEffect(r) as Record<string, unknown>;
    const type = String(e.type ?? '');
    switch (type) {
      case 'message':
        if (typeof e.text === 'string' && e.text.trim()) out.effects.push({ type, text: e.text.trim().slice(0, 300) });
        break;
      case 'needs': {
        const b: Effect & { type: 'needs' } = { type };
        // The breath (T446) as the others: core.effects changes it only where the world counts it.
        for (const k of ['hunger', 'thirst', 'energy', 'health', 'oxygen'] as const) if (e[k] !== undefined && e[k] !== null) b[k] = Math.round(num(e[k], -40, 40, 0));
        if (Object.keys(b).length > 1) out.effects.push(b);
        else out.dropped.push('bisogni senza variazioni');
        break;
      }
      case 'create_item':
      case 'consume': {
        const name = String(e.item ?? '').trim();
        const id = name ? ctx.item(name) : undefined;
        const quantity = Math.round(num(e.quantity, 1, type === 'create_item' ? 5 : 10, 1));
        if (id) out.effects.push({ type, item: id, quantity });
        else if (type === 'create_item' && name.length >= 2) out.unknownItems.push(name);
        else out.dropped.push(`${type}: «${name}» non esiste`);
        break;
      }
      case 'destroy':
      case 'open':
        out.effects.push({ type });
        break;
      case 'container': {
        const loot = typeof e.loot === 'string' && ctx.loot.has(e.loot) ? e.loot : ctx.loot.has('cassa') ? 'cassa' : [...ctx.loot][0];
        if (loot) out.effects.push({ type, capacity: Math.round(num(e.capacity, 2, 12, 6)), loot });
        else out.dropped.push('contenitore: nessuna tabella di bottino');
        break;
      }
      case 'terrain': {
        const to = tileCode(e.to);
        if (!to) {
          out.dropped.push(`terreno: «${String(e.to ?? '')}» non è un terreno`);
          break;
        }
        const from = e.from !== undefined && e.from !== null && e.from !== '' ? tileCode(e.from) : undefined;
        out.effects.push({ type, to, ...(from ? { from } : {}), radius: Math.round(num(e.radius, 0, 3, 1)) });
        break;
      }
      case 'relief': {
        const delta = Math.round(num(e.delta, -8, 8, 1));
        if (!delta) {
          out.dropped.push('rilievo senza variazione');
          break;
        }
        out.effects.push({ type, delta, radius: Math.round(num(e.radius, 0, 3, 1)) });
        break;
      }
      case 'fire':
      case 'light':
        out.effects.push({ type, radius: num(e.radius, 0.5, type === 'fire' ? 3 : 8, type === 'fire' ? 1 : 4), duration: num(e.duration, 2, type === 'fire' ? 30 : 300, type === 'fire' ? 10 : 60) });
        break;
      case 'shield':
        out.effects.push({ type, duration: num(e.duration, 2, 120, 20) });
        break;
      case 'push':
        out.effects.push({ type, force: num(e.force, 0.5, 10, 3) });
        break;
      case 'summon': {
        const id = ctx.module(String(e.module ?? ''));
        if (id) out.effects.push({ type, module: id });
        else out.dropped.push(`evoca: «${String(e.module ?? '')}» non esiste`);
        break;
      }
      case 'bond':
        if (typeof e.bond === 'string' && e.bond.trim()) out.effects.push({ type, bond: e.bond.trim().toLowerCase().slice(0, 30) });
        else out.dropped.push('legame senza legame');
        break;
      case 'memory':
        if (typeof e.text === 'string' && e.text.trim()) out.effects.push({ type, text: e.text.trim().slice(0, 200), weight: Math.round(num(e.weight, 1, 3, 2)) });
        break;
      case 'state': {
        const name = typeof e.name === 'string' ? e.name.trim().toLowerCase().slice(0, 30) : '';
        if (!name) {
          out.dropped.push('stato senza nome');
          break;
        }
        const st: Effect & { type: 'state' } = { type, name, duration: Math.round(num(e.duration, 0, 3600, 0)) };
        if (e.speed !== undefined) st.speed = num(e.speed, 0.3, 3, 1);
        if (e.weight !== undefined) st.weight = num(e.weight, -20, 60, 0);
        if (e.light !== undefined) st.light = num(e.light, 0, 8, 0);
        // How high it lets one climb (T477): whole levels, within a climb of three tiles.
        if (e.climb !== undefined) st.climb = Math.round(num(e.climb, 1, CLIMB, CLIMB));
        out.effects.push(st);
        break;
      }
      case 'remove_state':
        if (typeof e.name === 'string' && e.name.trim()) out.effects.push({ type, name: e.name.trim().toLowerCase().slice(0, 30) });
        break;
      case 'birth':
        out.effects.push({ type, ...(typeof e.name === 'string' && e.name.trim() ? { name: e.name.trim().slice(0, 30) } : {}) });
        break;
      // Carried by what one acts on (T511): how high on it, within the kernel's lift, and the words to get off, a short text.
      case 'carry': {
        const leave = leaveWords(e.leave);
        out.effects.push({ type, ...(e.height !== undefined && e.height !== null ? { height: Math.round(num(e.height, 0, CARRY_LIFT, 1) * 100) / 100 } : {}), ...(leave ? { leave } : {}), ...(e.top === true ? { top: true } : {}) });
        break;
      }
      // Sitting, lying, riding, getting up (T832): a posture of the closed list.
      case 'posture':
        if (isPosture(e.posture)) out.effects.push({ type, posture: e.posture });
        else out.dropped.push(`posa: «${String(e.posture ?? '')}» non è una posa`);
        break;
      // A work of many (T245g): what it does with it, and for a new one what for (a short text of the world).
      case 'venture': {
        const action = (['start', 'stop', 'resume'] as const).find((a) => a === e.action) ?? 'start';
        const text = typeof e.text === 'string' ? e.text.trim().replace(/\s+/g, ' ').slice(0, 200) : '';
        out.effects.push({ type, action, ...(text ? { text } : {}) });
        break;
      }
      default:
        out.dropped.push(`effetto sconosciuto «${type}»`);
        if (type && !out.unknownEffects.includes(type)) out.unknownEffects.push(type);
    }
  }
  return out;
}

/** Names for the ids an effect points at (terrains, items, modules); the id itself when unknown. */
export interface EffectNames {
  tile(code: string): string | undefined;
  item(id: string): string | undefined;
  module(id: string): string | undefined;
}

/** What a (validated) effect does, in a few words: the Tower of Magic shows it under a spell (T22). */
export function describeEffect(e: Effect, names: EffectNames): string {
  const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);
  const radius = (r?: number) => (r ? `, raggio ${r}` : '');
  const lasting = (d?: number) => (d ? ` per ${d} s` : '');
  switch (e.type) {
    case 'message':
      return `un messaggio: «${e.text}»`;
    case 'needs':
      return ([['health', 'salute'], ['energy', 'energia'], ['hunger', 'fame'], ['thirst', 'sete'], ['oxygen', 'ossigeno']] as const).filter(([k]) => e[k]).map(([k, word]) => `${word} ${signed(e[k]!)}`).join(', ');
    case 'create_item':
      return `crea ${e.quantity ?? 1} × ${names.item(e.item) ?? e.item}`;
    case 'consume':
      return `consuma ${e.quantity ?? 1} × ${names.item(e.item) ?? e.item}`;
    case 'destroy':
      return 'distrugge ciò che ha davanti';
    case 'open':
      return 'apre ciò che ha davanti';
    case 'container':
      return `ne fa un contenitore${e.capacity ? ` da ${e.capacity} posti` : ''}`;
    case 'terrain':
      return `${e.from ? (names.tile(e.from) ?? e.from) : 'il terreno'} diventa ${names.tile(e.to) ?? e.to}${radius(e.radius)}`;
    case 'relief':
      return `${e.delta > 0 ? 'alza' : 'abbassa'} il terreno di ${Math.abs(e.delta)} ${Math.abs(e.delta) === 1 ? 'livello' : 'livelli'}${radius(e.radius)}`;
    case 'fire':
      return `fuoco${lasting(e.duration)}${radius(e.radius)}`;
    case 'light':
      return `luce${lasting(e.duration)}${radius(e.radius)}`;
    case 'shield':
      return `scudo${lasting(e.duration)}`;
    case 'push':
      return `spinge via${e.force ? ` (forza ${e.force})` : ''}`;
    case 'summon':
      return `evoca ${names.module(e.module) ?? e.module}`;
    case 'bond':
      return `diventa ${e.bond} di chi la pronuncia`;
    case 'memory':
      return `lascia un ricordo: «${e.text}»`;
    case 'birth':
      return `fa nascere ${e.name ?? 'qualcuno'}`;
    case 'state': {
      const what = [e.speed !== undefined && `velocità × ${e.speed}`, e.weight && `peso ${signed(e.weight)}`, e.light && `luce ${e.light}`, e.climb && `arrampica fino a ${e.climb / 4} caselle`].filter(Boolean).join(', ');
      return `stato «${e.name}»${what ? ` (${what})` : ''}${e.duration ? lasting(e.duration) : ' finché non si toglie'}`;
    }
    case 'remove_state':
      return `toglie lo stato «${e.name}»`;
    case 'venture':
      return e.action === 'start' ? `propone un lavoro di molti${e.text ? `: «${e.text}»` : ''}` : e.action === 'stop' ? 'ferma il lavoro di molti lì vicino' : 'fa riprendere il lavoro di molti lì vicino';
    case 'carry':
      return `porta chi agisce con ciò su cui agisce${e.height !== undefined ? `, a ${e.height} caselle` : ''}${e.top ? ', sul tetto' : ''}${e.leave ? ` (per scendere: «${e.leave}»)` : ''}`;
    case 'posture':
      return { stand: 'chi agisce si alza', sit: 'chi agisce si siede', straddle: 'chi agisce ci sale a cavalcioni', drive: 'chi agisce si mette alla guida', lie: 'chi agisce si sdraia' }[e.posture];
  }
}
