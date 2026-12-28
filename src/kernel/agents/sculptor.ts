// The Sculptor writes the programs of the models (ADR-0042); the Artist looks at them and judges.
//
// Per class, as the costs report of step 8.2B proposed: simple things (vegetation, rocks, objects,
// furniture) by the cheap model, two independent programs and the Artist keeps the better one (with that
// model, rounds of improvement make things worse); figures and structures by the better model, with one
// round of revision guided by the Artist; the structures that matter by the best model, while its price
// lasts. Every program goes through the kernel's checks (it compiles, finishes, stands, is whole, is high
// enough, does not fill its box) and goes back with the reason while it does not pass.

import type { Schema } from '../ai/models';
import { MOCK_STRUCTURE_PROGRAM } from '../ai/mockStructure';
import { analyse, closedRoomErrors, compositionOf, dwellingErrors, habitableErrors, partErrors, varietyError, type Composition } from '../../mj/check';
import { boxOf, classOf, CLASSES, densityFor, DWELLING, fromMetre, groundJoined, growsByRules, HABITABLE, isDwelling, isFortified, isLandcraft, isRailcar, isVessel, LANDCRAFT, landcraftOf, landKindOfBox, partVoxels, PARTS, PLAIN_LAND, RAILCAR_ROOM, RARE_SIZES, sizeOf, sizeRank, SIZE_TIERS, TILE, tilesOf, type AssetClass, type LandKind, type SizeTier } from '../../mj/classes';
import { Mj3Error, type PaletteEntry, type RunResult, type Vec3 } from '../../mj/engine';
import { compileMjx, hasMapIn, mapsBackToBox, mjxIncludes, type MjxFiles, type MjxModel } from '../../mj/model';
import { MJ_PALETTE } from '../../mj/palette';
import { cartoonRender, halved, render, sheet, type RenderOptions } from '../../mj/photo';
import { pngDataUrl } from '../../mj/png';
import { act, ACT_MS, ACT_STEPS, runMjx } from '../../mj/run';
import { MODEL_STEPS, StallWatch, unfinished } from '../../mj/stall';
import { isNoteLine, symbolName } from '../../mj/symbols';
import { traceText } from '../../mj/trace';
import { fillDistance, planDistance, planView, sectionHeights, shapeDistance, sideBySide, viewsText } from '../../mj/views';
import { meshVoxels } from '../../mj/mesh';
import { cellarSeat, houseCellar } from '../cellar';
import { cellarVoxels, classSeeds, enteredFloor, groundOfForm, habitableFloor, habitablePartsOf, holesOf, isSettingGeneric, vptOf, walkIn, waterlineOf, type ModelInfo } from '../forms';
import { measureVessel, vesselErrors, VESSEL_LEAST } from '../../mj/vessel';
import { roomsReached, SMALL_STOREY, storeyFloors } from '../interior';
import type { FileMap } from '../types';
import { internalFields } from '../internalNames';
import { isTileset, WORLD_NODE_LIMITS, worldNodeErrors } from '../validator';
import { wornErrors, wornSections, type WornZone } from '../../mj/worn';
import { isWorldPart, partContract, WORLD_PARTS, worldPartsIn } from '../worldparts';
import type { LotStratum } from '../strata';
import { OPENING_FILL, type OpeningTags } from '../openings';
import { LANDCRAFT_LEAST, landcraftErrors, measureLandcraft } from '../landcraft';
import { carriesLine, measureRailcar, RAILCAR_LEAST, railcarErrors, SILL } from '../railcar';
import { hash32, hashStr, instanceSeed } from '../rng';
import { KERB_DEPTH } from '../streetthings';
import { HELM_REACH } from '../vehicle';
import { ornamentsFor, ornamentsOf, type WorldOrnament } from '../ornaments';
import type { Council } from './council';
import { ornamentsLine, signsLacking } from './ornaments';

export type ModelCategory = 'simple' | 'figure' | 'structure';

export const categoryOf = (cls: AssetClass): ModelCategory =>
  ['person', 'animal', 'beast'].includes(cls.id) ? 'figure' : ['building', 'monument', 'structure', 'vessel', 'railcar', 'landcraft'].includes(cls.id) ? 'structure' : 'simple';

export interface SculptorAiModels {
  simple: string;
  figure: string;
  structure: string;
  /** For the structures of the rare sizes (ADR-0092: Huge, Gargantuan), until `importanteFino` (ISO date: then its price doubles). */
  important: string;
  importanteFino?: string;
  artist: string;
  /** Not a sculptor, as the Artist is not: the Musician's model (T225). */
  musician: string;
  /**
   * The structures and the important ones when the world goes through OpenRouter, from `openRouterFrom` (ISO date; T397, D57): Opus 5.5,
   * which passed 11 times out of 12 where Argon passed 6 out of 8, at Argon's cost per success once Argon's price doubles. On Google's route
   * the structures stay `structure` and `important`. Only where the master left those as they are (`sculptorsOn`).
   */
  openRouterStructure?: string;
  openRouterFrom?: string;
  /**
   * The structures and the important ones on Google's route from `googleFrom` (ISO date; T590, ADR-0293): Gemini 4 Neon, which passed 11 times
   * out of 12 at 0.63 $ a success (T577) where Argon from 1/12 costs 0.74 $ (its price doubles). Only where the master left those as they are,
   * as `openRouterStructure`; OpenRouter and the direct route to Anthropic stay as they are (Neon is not on OpenRouter).
   */
  googleStructure?: string;
  googleFrom?: string;
}

/**
 * The route the world's models go along (T397): Google's key, or OpenRouter (`OpenRouterAiModels`, ADR-0193), or Claude also on the direct route to
 * Anthropic (T585, ADR-0291: `ClaudeRoutedAiModels`, `AnthropicAiModels`), where Claude's models are reached as on OpenRouter.
 */
export type AiRoute = 'google' | 'openrouter' | 'anthropic';

/** Whether a route reaches Claude's models (OpenRouter, or the direct route). */
export const reachesClaude = (route: AiRoute): boolean => route === 'openrouter' || route === 'anthropic';

export const DEFAULT_SCULPTORS: SculptorAiModels = {
  simple: 'gemini-3.1-flash-lite',
  figure: 'gemini-3.8-flash',
  // The structures of every size on the model of the important ones (T395, D58): at Large 3.8 Flash passed 0 times out of 6 (T355),
  // Argon 6 out of 8 (T391). After the round on Claude (T392, D57) Argon stays on Google's route; on OpenRouter see `openRouterStructure`.
  structure: 'gemini-4-argon',
  important: 'gemini-4-argon',
  importanteFino: '2026-12-01',
  artist: 'gemini-3.5-flash',
  musician: 'gemini-3.8-flash',
  // From the day Argon's price doubles (T397, D57, T392's round): on OpenRouter the structures go to Opus 5.5; on Google's route to
  // Gemini 4 Neon (T590, D/T577: T577's paid round).
  openRouterStructure: 'claude-opus-5-5',
  openRouterFrom: '2026-12-01',
  googleStructure: 'gemini-4-neon',
  googleFrom: '2026-12-01',
};

/**
 * How far the master goes for the structures' Sculptor (T398, D57), chosen at the Genesis and in the lobby, fixed while a match is under way
 * (`ai.sculptorTier`, absent `standard`): `standard` is T397's (Argon, Opus 5.5 on OpenRouter from `openRouterFrom`); `strong` Opus 5.5 on
 * OpenRouter from today; `max` Fable 5.1 on OpenRouter. On Google's route only Gemini: every tier is Argon there, Neon from `googleFrom` (T590).
 * Whoever pays the match pays it.
 */
export type SculptorTier = 'standard' | 'strong' | 'max';
export const SCULPTOR_TIERS: readonly SculptorTier[] = ['standard', 'strong', 'max'];
/** The structures' Sculptor of a tier above `standard` on OpenRouter: ids of the adapter's list (`OPENROUTER_MODELS`), never another. */
export const TIER_MODELS: Readonly<Record<Exclude<SculptorTier, 'standard'>, string>> = { strong: 'claude-opus-5-5', max: 'claude-fable-5-1' };
/** A tier as it came (universe.json, the wire): one of the three, else `standard`. */
export const repairSculptorTier = (v: unknown): SculptorTier => (typeof v === 'string' && (SCULPTOR_TIERS as readonly string[]).includes(v) ? (v as SculptorTier) : 'standard');

/** Whether a model is called through Google's key: the others only through OpenRouter. */
const onGoogle = (model: string): boolean => /^(models\/)?gemini-/.test(model);

/**
 * The Sculptor's models of a world (T397): the defaults under what the universe says (`ai.sculptors`), then, on OpenRouter from
 * `openRouterFrom`, `openRouterStructure` for the structures and the important ones the master left as the defaults (Low Detail, a model
 * chosen in the lobby stay); on Google's route a model Google does not have goes back to the default (a universe.json written by hand), and
 * from `googleFrom` the defaults are `googleStructure` (T590).
 * A tier above `standard` (T398) puts its model on the structures and the important ones on OpenRouter, whatever the classes say: it is the
 * master's latest word on them; on Google's route it changes nothing.
 */
export function sculptorsOn(configured: Partial<SculptorAiModels>, route: AiRoute, today = new Date().toISOString().slice(0, 10), tier: SculptorTier = 'standard'): SculptorAiModels {
  const m: SculptorAiModels = { ...DEFAULT_SCULPTORS, ...configured };
  const chosen = tier === 'standard' ? undefined : TIER_MODELS[tier];
  for (const k of ['structure', 'important'] as const) {
    if (route === 'google') {
      if (!onGoogle(m[k])) m[k] = DEFAULT_SCULPTORS[k];
      if (m.googleStructure && m.googleFrom && today >= m.googleFrom && m[k] === DEFAULT_SCULPTORS[k]) m[k] = m.googleStructure;
    } else if (reachesClaude(route) && chosen) m[k] = chosen;
    else if (reachesClaude(route) && m.openRouterStructure && m.openRouterFrom && today >= m.openRouterFrom && m[k] === DEFAULT_SCULPTORS[k]) m[k] = m.openRouterStructure;
  }
  return m;
}

export interface SculptRequest {
  /** Id in the library (`models/<id>.xml`). */
  id: string;
  nome: string;
  aspetto: string;
  classe: string;
  contesto?: string;
  /** One program for many entities: the letter C takes each entity's colour. */
  tinta?: boolean;
  /** Its size (ADR-0092), if not the class's own: the box scales with it; the rare structures get the best model. */
  taglia?: SizeTier;
  /** The program it had (a request to sculpt it again) and what is wished. */
  previous?: string;
  desiderio?: string;
  /** A structure's entries of the same concept at the other sizes (ADR-0160): a program that scales is shared, not sculpted again. */
  shareWith?: string[];
  /**
   * A prop of the complexes (T595, ADR-0302): from the library it may wear only what the Artist approved (`EXAMPLE_SCORE` and up) or what was
   * written by hand (a generic of the seed); if none fits, the Sculptor writes it.
   */
  approved?: boolean;
  /** It is worn there (T290, ADR-0180): the program has its `<worn>` section for that zone of the body. */
  worn?: WornZone;
  /** A dwelling (T413, ADR-0213), if who asks knows it (a world's common houses); else the words of its concept say it (`dwellingOf`). */
  dwelling?: boolean;
  /**
   * Tiles of cellar under it (T417, ADR-0091 point 4): a structure that grows by rules, its box that many tiles of 20 voxels deeper under the
   * soil (`cellarVoxels`), where `part-cellar` digs it. The checks want it to hold and to be reached from the door; one that does not comes in
   * without (`SculptResult.cellar` absent).
   */
  cellar?: number;
  /** A military fortification (T434), if who asks knows it; else the words of its concept say it (`fortifiedOf`). */
  fortified?: boolean;
  /** The strata under the structure's lot, from row 0 (0–1 tiles below the soil) down (T479, ADR-0253). */
  strata?: LotStratum[];
  /**
   * The storeys of a structure in a universe that says them (T689, ADR-0365; `structureStoreys`, massing.ts): the ones it is asked for,
   * drawn from the universe's shares, and the most the universe builds; the checks want no more than `max` reached on foot.
   */
  storeys?: { want?: number; max: number };
  /**
   * The measure of its box in tiles (T834: an outdoor thing of the universe, `WorldProp.tiles`), in place of its class's: the program is written in
   * that box, along x its long side, and has to fill it. Never of a structure.
   */
  tiles?: [number, number, number];
  /** It gives light at night (T834): its program has a letter that glows, or it does not come in. */
  light?: boolean;
  /** It may stand on the kerb of a street (T835): what of it stops a body is no deeper than leaves the way behind it. */
  kerb?: boolean;
  /**
   * What the kernel shows it doing (T835, `SPOT_ACTS`): the names of the actions its program must have and what each does: a signal that says go, a
   * signpost with a board toward a way. As it is made, none is done; without one of them it does not come in.
   */
  acts?: Readonly<Record<string, string>>;
  /** An opening of the complexes (T725, ADR-0392): its tags, the kernel's (the type, the light, how it opens, the setting), written in its entry. */
  opening?: OpeningTags;
  /**
   * What goes by land (T833, ADR-0453): its kind, whose box it is sculpted in and whose way of sitting the checks want; and the model that stands for it
   * meanwhile (`like`), written by hand in that box, which is its first example.
   */
  land?: { kind: LandKind; like?: string };
  /**
   * How tall it may be at most, in tiles, where its line runs under the ground (T851, `RAILCAR_ROOM.low`): a car on rails is written in a box as tall.
   */
  low?: number;
  /**
   * The signs of its world a building one enters wears (T836, ADR-0459), two or three: absent, `sculpt` draws them from the universe's list by who the
   * building is (`ornamentsFor`); an empty list, none.
   */
  ornaments?: readonly WorldOrnament[];
}

/** The class of a request, in the box the request says where it says one (`tiles`, T834; its kind's, of what goes by land, T833; the height its gallery leaves a car, T851): everything reads the box from the class. */
export const classFor = (req: Pick<SculptRequest, 'classe' | 'tiles' | 'land' | 'low'>): AssetClass => {
  const cls = classOf(req.classe) ?? classOf('object')!;
  if (isRailcar(cls) && req.low) return { ...cls, tiles: [cls.tiles[0], cls.tiles[1], Math.min(cls.tiles[2], req.low)] };
  if (isLandcraft(cls)) return landcraftOf(req.land?.kind);
  return req.tiles && cls.id !== 'structure' ? { ...cls, tiles: [...req.tiles] } : cls;
};

/** Whether a structure asked for is a dwelling (T413, ADR-0213): the request says it, or its concept (`isDwelling`). */
export const dwellingOf = (req: Pick<SculptRequest, 'nome' | 'dwelling'>): boolean => req.dwelling ?? isDwelling(req.nome);

/**
 * Whether a structure asked for is a military fortification (T434): the request says it, or its concept (`isFortified`). Only a fortification
 * is offered the parts of a fort (`FORT_PARTS`) and may wear merlons and arrow slits; any other is told it does not.
 */
export const fortifiedOf = (req: Pick<SculptRequest, 'nome' | 'fortified'>): boolean => req.fortified ?? isFortified(req.nome);

/** The parts of the seed that only a fortification includes (T434): the merlons and the arrow slits under them. */
export const FORT_PARTS = ['part-battlements', 'part-slits'] as const;

/** Where a thing is worn, as the request says it. */
const WORN_ON: Record<WornZone, string> = { head: 'on the head', torso: 'on the torso', back: 'on the back' };

/** The Artist's critique of a model (English fields since T310b, the same as `models/index.json` keeps: `score`, `problems`, `advice`). */
export interface Critique {
  score: number;
  recognizable: boolean;
  problems: string[];
  advice: string[];
  /**
   * Whether it belongs to the world's style guide (T688): its materials, its colours (a rare accent only where the request allows one), its
   * doors, windows and roofs as the world's age and land build them. Absent in an answer of before: it counts as in style.
   */
  inStyle?: boolean;
}

export interface SculptResult {
  xml: string;
  /** The model it was asked of (the plan's). */
  model: string;
  /** The model that wrote it (T818): the CLI's, the route's; else the one asked. What its entry says as `author`. */
  by: string;
  score?: number;
  calls: number;
  /** The cellar it has (T417): the request's, if the program holds it; absent if none was asked or it came in without. */
  cellar?: number;
  /** The seeds a small house holds in the world (T836), where they are more than one: its entry says them. */
  seeds?: number;
}

const CRITIQUE_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    score: { type: 'INTEGER', description: '0-10' },
    recognizable: { type: 'BOOLEAN' },
    problems: { type: 'ARRAY', items: { type: 'STRING' } },
    advice: { type: 'ARRAY', items: { type: 'STRING' } },
    inStyle: { type: 'BOOLEAN', description: 'whether it belongs to the style guide of this world: false if it looks grafted from another age or place, whatever its quality' },
  },
  required: ['score', 'recognizable', 'problems', 'advice', 'inStyle'],
};

/** The most a model out of the world's style gets (T688): under the vote that asks for a revision, so it is sculpted again with the reasons. */
export const OFF_STYLE_SCORE = 5;

/** What the kernel puts first among the problems of a model out of style (T688), in the Sculptor's language: the Artist's words say why. */
export const OFF_STYLE_PROBLEM = 'out of the style of this world (the style guide): it looks grafted from another age or place';

/**
 * The Artist's answer as the kernel keeps it (T688): the vote within 0-10, and a model out of the world's style never above `OFF_STYLE_SCORE`,
 * with the reason first among its problems, whatever its quality: the revision and the choice among the candidates go by the vote.
 */
export function critiqueOf(raw: Partial<Critique>): Critique {
  const problems = Array.isArray(raw.problems) ? raw.problems.map(String) : [];
  const advice = Array.isArray(raw.advice) ? raw.advice.map(String) : [];
  const score = Math.max(0, Math.min(10, Math.round(Number(raw.score) || 0)));
  const recognizable = raw.recognizable === true;
  if (raw.inStyle !== false) return { score, recognizable, problems, advice, ...(raw.inStyle === true ? { inStyle: true } : {}) };
  return { score: Math.min(score, OFF_STYLE_SCORE), recognizable, problems: [OFF_STYLE_PROBLEM, ...problems], advice, inStyle: false };
}

const classLine = (c: AssetClass) => {
  const b = boxOf(c);
  // The structure's Medium (T718, ADR-0377): the one-room house from the metre, its own box and density, not the scale of D&D.
  const medium = c.id === 'structure' ? ` (medium: ${boxOf(c, 'medium').join('×')} = ${tilesOf(c, 'medium').join('×')} tiles at ${densityFor(c, 'medium')}, one room)` : '';
  return `  - ${c.id}: ${b.join('×')} voxels = ${tilesOf(c).join('×')} tiles, size ${c.taglia}${medium}${c.minHeight ? `, at least ${Math.round(c.minHeight * b[2])} tall` : ''}; ${c.hint}`;
};

/** The sizes of D&D (ADR-0092): how a class's box scales when an entity is of another size than its class's. */
const sizesLine = () => `  Sizes (D&D): ${SIZE_TIERS.map((t) => `${t.id} ×${t.scala}`).join(' · ')} — the side against medium; a thing of another size has the box of its class scaled (the request says it), a medium structure the box of its line`;

/**
 * The structures that grow by rules (T156, ADR-0160): the class `structure` from Large up, a box of 100 voxels a side or more.
 * Their prompt is the procedural one (the skeleton of the bench, T182), the program has no box of its own (`size`), so one
 * program serves every size (`shareableProgram`), and it is tried at more seeds and at the next size.
 */
export const procedural = (cls: AssetClass, taglia?: string): boolean => growsByRules(cls, taglia);

/** The sizes a procedural program is tried at: its own and the next (the last one, Gargantuan, with the one before). */
export function triedSizes(cls: AssetClass, taglia?: string): SizeTier[] {
  const own = sizeOf(taglia)?.id ?? cls.taglia;
  const r = sizeRank(own);
  return [own, (SIZE_TIERS[r + 1] ?? SIZE_TIERS[r - 1]).id];
}

/** Seeds a procedural structure has in the world (`ModelInfo.seeds`): each is another building of the same kind. */
export const STRUCTURE_SEEDS = 4;

/**
 * The Sculptor's specialties (T468, ADR-0239, S2 of T458): one agent (`sculptor`, `model.sculpt`, the knob `models`) with eight roles, which
 * the kernel decides from the class, the size and the request (`specialtyOf`). Each reads the core of the prompt and its own section; the
 * architect (the structures that grow by rules) its whole prompt; `actions` writes the `<action>`s of «Altro…», for a model of any trade.
 */
export type SculptorSpecialty = 'landscaper' | 'joiner' | 'tailor' | 'figurist' | 'mason' | 'architect' | 'coachbuilder' | 'actions';
export const SPECIALTIES: readonly SculptorSpecialty[] = ['landscaper', 'joiner', 'tailor', 'figurist', 'mason', 'architect', 'coachbuilder', 'actions'];

/** The names of the specialties, as the studio and the Council's feed say them (the author's words of 21/11). */
export const SPECIALTY_NAMES: Readonly<Record<SculptorSpecialty, string>> = {
  landscaper: 'Paesaggista',
  joiner: 'Mobiliere',
  tailor: 'Sarto',
  figurist: 'Figurinista',
  mason: 'Capomastro',
  architect: 'Architetto',
  coachbuilder: 'Carrozziere',
  actions: 'le azioni',
};

/** The classes each trade sculpts, whose lines its section shows (`@@CLASSES@@`): what is worn is an object; actions show none of their own. */
export const SPECIALTY_CLASSES: Readonly<Record<SculptorSpecialty, readonly string[]>> = {
  landscaper: ['tree', 'bush', 'rock', 'pebble', 'cover', 'arm'],
  joiner: ['furniture', 'object'],
  tailor: ['object'],
  figurist: ['person', 'animal', 'beast'],
  mason: ['building', 'monument', 'structure', 'opening'],
  architect: ['structure'],
  coachbuilder: ['vessel', 'railcar', 'landcraft'],
  actions: [],
};

/** The trade of each class, for what is sculpted in one box (the worn things and the structures that grow by rules are decided apart). */
const CLASS_SPECIALTY: Readonly<Record<string, SculptorSpecialty>> = {
  tree: 'landscaper',
  bush: 'landscaper',
  rock: 'landscaper',
  pebble: 'landscaper',
  cover: 'landscaper',
  arm: 'landscaper',
  furniture: 'joiner',
  object: 'joiner',
  person: 'figurist',
  animal: 'figurist',
  beast: 'figurist',
  building: 'mason',
  monument: 'mason',
  structure: 'mason',
  opening: 'mason',
  vessel: 'coachbuilder',
  railcar: 'coachbuilder',
  landcraft: 'coachbuilder',
};

/**
 * The specialty that sculpts a request (T468): the architect for a structure that grows by rules (from Large up, `procedural`), the tailor for
 * a thing that is worn, else the trade of its class (a class the kernel does not know is an object's, as `sculpt` takes it).
 */
export function specialtyOf(cls: AssetClass, req: Partial<Pick<SculptRequest, 'taglia' | 'worn'>> = {}): SculptorSpecialty {
  if (procedural(cls, req.taglia)) return 'architect';
  if (req.worn) return 'tailor';
  return CLASS_SPECIALTY[cls.id] ?? 'joiner';
}

/** The specialty of a request as `sculpt` reads it: its class, or the object's if the kernel does not know it. */
export const requestSpecialty = (req: Pick<SculptRequest, 'classe'> & Partial<Pick<SculptRequest, 'taglia' | 'worn'>>): SculptorSpecialty => specialtyOf(classOf(req.classe) ?? classOf('object')!, req);

/**
 * Where the structures' prompt begins in a `prompts/agents/sculptor.md` of before T468: what comes before is for every other class. Since
 * T468 the structures' prompt is the architect's section (`prompts/agents/sculptor/architect.md`), the same text; a universe whose prompt is
 * the one of before (without `CORE_MARK`) keeps it, the whole of it. The part after it has no skeleton (T354, ADR-0183: a program in the
 * prompt is copied, and every concept came out the same building, T337): the method of the composition on a coarse plan, the parts of the
 * seed, the blocks. Offline the Sculptor answers with `MOCK_STRUCTURE_PROGRAM`.
 */
export const STRUCTURES_MARK = '<!-- strutture -->';

/** The file of the Sculptor's prompt: since T468 its core, what every specialty reads. */
export const SCULPTOR_PROMPT = 'prompts/agents/sculptor.md';
/** The section of a specialty, beside the core (T468): `prompts/agents/sculptor/<specialty>.md`. */
export const sectionPath = (s: SculptorSpecialty): string => `prompts/agents/sculptor/${s}.md`;

/**
 * The mark of the core (T468), a note at the top of `SCULPTOR_PROMPT`: a prompt with it is the core of the specialties, each with its section;
 * a prompt without it is the one of before (a universe that rewrote it, or one the seed has not reached), and goes whole, as before.
 */
export const CORE_MARK = '<!-- core';
/** A note under a title of the core (T468): that section is for sculpting, not sent with an action (the palette, `field`, how to sculpt well). */
export const SCULPTING_MARK = '<!-- sculpting';
/** A note under a title of the core (T468): that section is sent only where models/ has files to read (`libraryResources`: tilesets, samples, rules). */
export const FILES_MARK = '<!-- files';

/** A line that is only an HTML comment: a note for whoever edits a prompt, outside a code fence. */
const isNote = (line: string): boolean => /^\s*<!--.*-->\s*$/.test(line);
const isFence = (line: string): boolean => /^\s*```/.test(line);

/**
 * A prompt cut at its titles of the second level (`## `), outside the code fences: the first piece is what comes before the first title. Each
 * piece with its notes, the lines that are only an HTML comment outside a fence (the marks among them).
 */
export function promptSections(text: string): Array<{ text: string; notes: string[] }> {
  const out: Array<{ lines: string[]; notes: string[] }> = [{ lines: [], notes: [] }];
  let fenced = false;
  for (const line of text.split('\n')) {
    if (!fenced && line.startsWith('## ')) out.push({ lines: [], notes: [] });
    const here = out[out.length - 1];
    if (isFence(line)) fenced = !fenced;
    else if (!fenced && isNote(line)) here.notes.push(line.trim());
    here.lines.push(line);
  }
  return out.filter((s, i) => i > 0 || s.lines.some((l) => l.trim())).map((s) => ({ text: s.lines.join('\n'), notes: s.notes }));
}

/**
 * What of a prompt reaches the model (T468): without the notes for whoever edits it, a line that is only an HTML comment outside a code fence
 * (the marks are notes too). A comment inside a fence is part of a piece of program, and stays.
 */
export function withoutNotes(text: string): string {
  let fenced = false;
  const out: string[] = [];
  for (const line of text.split('\n')) {
    if (isFence(line)) fenced = !fenced;
    else if (!fenced && isNote(line)) continue;
    out.push(line);
  }
  return out.join('\n');
}

/** The palette of MarkovJunior, as the prompt lists it (`@@PALETTE@@`). */
const paletteLine = () => Object.entries(MJ_PALETTE).map(([k, v]) => `${k} ${v.color.slice(1)}`).join(' · ');

/** The placeholders of the core and of a section (T468): the tile, the palette, a section's classes (`@@CLASSES@@`), the sizes of D&D (`@@SIZES@@`). */
const filled = (text: string, classes: readonly string[] = []) =>
  text
    .replaceAll('@@TILE@@', String(TILE))
    .replace('@@CLASSES@@', CLASSES.filter((c) => classes.includes(c.id)).map(classLine).join('\n'))
    .replace('@@SIZES@@', sizesLine())
    .replace('@@PALETTE@@', paletteLine());

/** Whether a universe's prompt is the core of the specialties (T468), or the one of before: its notes say so (`CORE_MARK`). */
export const hasCore = (files: FileMap): boolean => promptSections(files[SCULPTOR_PROMPT] ?? '').some((s) => s.notes.some((n) => n.startsWith(CORE_MARK)));

/**
 * What a specialty reads first in its system (T468, ADR-0239), the stable part that the cache serves: the core (`prompts/agents/sculptor.md`,
 * the same for every trade, so that the calls of one model share its prefix); for `actions` the core without its sections for sculpting; for the
 * architect its whole prompt, the structures' of before (`prompts/agents/sculptor/architect.md`; without that file, the core). A section of the
 * core marked for the files goes only where the universe has files of models/ to read. A universe whose prompt is the one of before (no
 * `CORE_MARK`) gets it as before, the same text: the part after `STRUCTURES_MARK` for the architect, the rest, whole, with every class, for
 * every other. `true` is the architect, as the callers of before said it; without a specialty, the core (or the whole prompt of before).
 */
export function sculptorRole(files: FileMap, specialty?: SculptorSpecialty | boolean): string {
  const spec = specialty === true ? 'architect' : specialty === false ? undefined : specialty;
  const text = files[SCULPTOR_PROMPT] ?? 'You are the Sculptor: you write MarkovJunior programs in XML.';
  if (!hasCore(files)) {
    const at = text.indexOf(STRUCTURES_MARK);
    if (spec === 'architect' && at >= 0) return text.slice(at + STRUCTURES_MARK.length).trim();
    return (at >= 0 ? text.slice(0, at).trimEnd() : text)
      .replaceAll('@@TILE@@', String(TILE))
      .replace('@@CLASSES@@', [...CLASSES.map(classLine), sizesLine()].join('\n'))
      .replace('@@PALETTE@@', paletteLine());
  }
  const own = files[sectionPath('architect')];
  if (spec === 'architect' && own?.trim()) return withoutNotes(own).trim();
  const withFiles = libraryResources(files).length > 0;
  const kept = promptSections(text).filter((s) => {
    if (spec === 'actions' && s.notes.some((n) => n.startsWith(SCULPTING_MARK))) return false;
    return withFiles || !s.notes.some((n) => n.startsWith(FILES_MARK));
  });
  return filled(withoutNotes(kept.map((s) => s.text).join('\n'))).trim();
}

/**
 * The section of a specialty (T468, ADR-0239): what is its own (its classes and their boxes, the sizes for the mason, the worn things, the
 * vessels…), after the core, the principles, the «Lingua» and the style guide, before the examples. For an action, `of` is the specialty of
 * the model the action is for: its section, the mason's for a structure that grows by rules (the architect's is the method of a whole
 * composition). Empty for the architect (its prompt is its role), for a section the universe does not have, and where the prompt is the one of
 * before (it already says everything).
 */
export function sculptorSection(files: FileMap, specialty: SculptorSpecialty, of?: SculptorSpecialty): string {
  const spec = specialty === 'actions' ? (of === 'architect' ? 'mason' : of) : specialty;
  if (!spec || spec === 'architect' || spec === 'actions' || !hasCore(files)) return '';
  const text = files[sectionPath(spec)];
  return text ? filled(withoutNotes(text), SPECIALTY_CLASSES[spec]).trim() : '';
}

/**
 * The Artist's vote from which a model of the universe is an example for the Sculptor (T467, S1 of T458 § 3.2): 6, the author's word of
 * 21/11. The Artist is severe and today's generative models limit the quality, so low votes are normal now: of the 211 models with a vote
 * in the real universes of that day the mean was 5.1, and only 12 had 7 or more.
 */
export const EXAMPLE_SCORE = 6;

/**
 * The longest program that is an example, in characters (T467): an example goes into every request of its class until a better one comes,
 * and past this it would cost more than it teaches (some 5 000 tokens). The longest of the seed that teaches is 6 778, the best of the real
 * universes stay under 10 000.
 */
export const EXAMPLE_CHARS = 12_000;

/**
 * What is never an example (T467, as `reuseOptions` of the `ModelDirector`): the studio's models (of the corona, not of the world, at 8 voxels
 * a tile), the showcase of the editor (`schermo-`, `circuito-`) and the parts of the seed, which a structure includes and are no thing.
 */
const NOT_EXAMPLES = /^(corona-|schermo-|circuito-|part-)/;

/**
 * The classes a class learns from when none of its own models written by hand teaches: a medium structure, whose class grows by rules from
 * Large up, from the buildings.
 */
const EXAMPLE_FAMILY: Readonly<Record<string, readonly string[]>> = { person: ['person', 'animal'], animal: ['animal', 'person'], beast: ['beast', 'animal'], tree: ['tree', 'bush'], bush: ['bush', 'tree'], rock: ['rock', 'pebble'], pebble: ['pebble', 'rock'], object: ['object', 'furniture'], furniture: ['furniture', 'object'], building: ['building', 'structure'], structure: ['structure', 'building'], monument: ['monument', 'building'], vessel: ['vessel'], railcar: ['railcar'], landcraft: ['landcraft'] };

/** What of a request chooses its examples (T467): its id (it is never its own example), its class, its size, whether it is worn, which land vehicle it is (T833). */
export type ExampleRequest = Pick<SculptRequest, 'classe'> & Partial<Pick<SculptRequest, 'id' | 'taglia' | 'worn' | 'land'>>;

/** The box a program's root says, as it writes it (`size="40 80 40"`), or nothing. */
const rootBox = (xml: string): string | undefined => /\ssize="([^"]*)"/.exec(/<(?!!)[a-z]+\b[^>]*>/i.exec(xml.replace(/<!--[\s\S]*?-->/g, ''))?.[0] ?? '')?.[1]?.trim().replace(/\s+/g, ' ');

/** Ids in a fixed order, the same on every machine (not the locale's). */
const byId = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * The library's programs the Sculptor learns from, in its system (T467, S1 of T458 § 3.2): at most two, chosen without calls and always the
 * same for the same library, so that the cache keeps them until a better model comes.
 * 1. A model written by hand (its author says so, and it was not brought: the seed's, or one written by hand for the universe) of the
 *    request's class, or of the class beside it if none of its own teaches (`EXAMPLE_FAMILY`): worn first if the request is worn, then one
 *    in the request's box (its size and density: the star of the objects, at 32 voxels a tile, is not; of what goes by land its kind's, T833), then
 *    the generic of the class (of a land vehicle the one that stands for it), then by id.
 * 2. If there is one, the best of the universe of the request's class, size and density, worn if and only if the request is, with a vote of
 *    the Artist of at least `EXAMPLE_SCORE`: the higher vote, then by id; never the same program as the first. A model brought with the
 *    cards (ADR-0170) is one of these by the vote it brought from where it was born, no longer second by being brought.
 * A program teaches if it is of the world (`NOT_EXAMPLES`), not a setting's generic house (T712: another age's), of an asset class (not a sound), not the request itself, does not grow by rules
 * (a box alone would learn the opposite, T156), floats if it is a vessel (the Sculptor's vessels are on water, the request asks for the
 * waterline: the capsule of the void is not theirs), is worn only if the request is (a thing of its own would learn a `<worn>` section) and
 * is not longer than `EXAMPLE_CHARS`. The structures that grow by rules get none (`write`): their prompt composes from the concept.
 */
export function examplesFor(files: FileMap, request: ExampleRequest | string): string[] {
  const req: ExampleRequest = typeof request === 'string' ? { classe: request } : request;
  // The fields of 0.3 (`classe`, `autore`, `voto`) read internal (T308a).
  const index = libraryIndex(files);
  const worn = !!req.worn;
  const own = classOf(req.classe);
  const size = (t: unknown) => (own ? (sizeOf(typeof t === 'string' ? t : undefined)?.id ?? own.taglia) : undefined);
  // What goes by land (T833) has the box of its kind, which its program says: a bus teaches nothing of a bicycle.
  const landBox = own && isLandcraft(own) ? boxOf(landcraftOf(req.land?.kind)).join(' ') : undefined;
  const generic = (landBox && req.land?.like) || undefined;
  interface Example {
    id: string;
    info: Partial<ModelInfo>;
    xml: string;
    worn: boolean;
    /** In the request's box: its class, its size, its density. */
    boxed: boolean;
  }
  const all: Example[] = [];
  for (const [id, info] of Object.entries(index)) {
    const xml = files[`models/${id}.xml`]?.trim();
    const cls = info && typeof info === 'object' ? classOf(info.class) : undefined;
    if (!cls || !xml || id === req.id || NOT_EXAMPLES.test(id) || isSettingGeneric(id) || growsByRules(cls, info!.size) || xml.length > EXAMPLE_CHARS) continue;
    if (isVessel(cls) && !waterlineOf(xml)) continue;
    const isWorn = wornSections(xml).length > 0;
    if (isWorn && !worn) continue;
    const boxed = !!own && cls.id === own.id && landBox !== undefined ? rootBox(xml) === landBox : !!own && cls.id === own.id && size(info!.size) === size(req.taglia) && vptOf({ class: cls.id, size: info!.size, vpt: info!.vpt }) === densityFor(own, req.taglia);
    all.push({ id, info: info!, xml, worn: isWorn, boxed });
  }
  // 1. Written by hand: of the request's class, or of the first class of its family that has one.
  const byHand = (e: Example) => /mano/.test(typeof e.info.author === 'string' ? e.info.author : '') && typeof e.info.brought !== 'string';
  let first: Example | undefined;
  for (const cls of EXAMPLE_FAMILY[req.classe] ?? [req.classe]) {
    const rank = (e: Example) => [Number(e.worn === worn), Number(e.boxed), Number(e.id === (generic ?? cls))];
    const of = all.filter((e) => e.info.class === cls && byHand(e)).sort((a, b) => {
      const [x, y] = [rank(a), rank(b)];
      return y[0] - x[0] || y[1] - x[1] || y[2] - x[2] || byId(a.id, b.id);
    });
    if ((first = of[0])) break;
  }
  // 2. The best of the universe by the Artist's vote, of the same class, box and kind.
  const vote = (e: Example) => (typeof e.info.score === 'number' && Number.isFinite(e.info.score) ? e.info.score : -1);
  const best = all.filter((e) => e.boxed && e.worn === worn && vote(e) >= EXAMPLE_SCORE && e.xml !== first?.xml).sort((a, b) => vote(b) - vote(a) || byId(a.id, b.id))[0];
  return [first, best].filter((e): e is Example => !!e).map((e) => e.xml);
}

/**
 * The examples from MarkovJunior of mxgmn (T536, A1-11 of T500, ADR-0281): the third source of the Sculptor's examples, by trade, a file of
 * the seed beside the sections (`prompts/agents/sculptor/mxgmn/`, MIT licence, its LICENSE beside them). To the landscaper three terrains
 * of the original's repository whole (Hills, River, OpenCave3D); to the mason and the architect an excerpt of SeaVilla and ModernHouse,
 * the parts that grow by rules, commented (the author's answer 7: never the whole model, 20 000 and 30 000 characters); to the trades the
 * original has no model of (furniture, figures, clothes, vehicles) and to the actions none. Their programs run on our engine voxel by voxel
 * as the original's C# ran them (`tests/sculptor-mxgmn.test.ts`).
 */
export const ORIGINAL_EXAMPLES: Readonly<Partial<Record<SculptorSpecialty, string>>> = {
  landscaper: 'prompts/agents/sculptor/mxgmn/landscaper.md',
  mason: 'prompts/agents/sculptor/mxgmn/buildings.md',
  architect: 'prompts/agents/sculptor/mxgmn/buildings.md',
};

/**
 * What a trade reads of MarkovJunior of mxgmn (T536, ADR-0281), a stable part of its system after its section and before the library's
 * examples (it never changes, they do when a better model comes): its file without the notes for whoever edits it. Empty for a trade
 * without one, for a universe whose prompt is the one of before (no core: it gets the prompt as before) and for a file longer than
 * `EXAMPLE_CHARS` (a universe that rewrote it: it would go into every request of the trade).
 */
export function originalExamples(files: FileMap, specialty: SculptorSpecialty): string {
  const path = ORIGINAL_EXAMPLES[specialty];
  const text = path ? files[path] : undefined;
  if (!text || !hasCore(files) || text.length > EXAMPLE_CHARS) return '';
  return withoutNotes(text).trim();
}

/** The XML in an answer: inside a code fence if there is one, from the first "<" to the last ">". */
export function extractXml(raw: string): string {
  const fence = /```(?:xml)?\s*([\s\S]*?)```/.exec(raw);
  const s = fence ? fence[1] : raw;
  const a = s.indexOf('<'), b = s.lastIndexOf('>');
  return a >= 0 && b > a ? s.slice(a, b + 1).trim() : s.trim();
}

/**
 * Programs that `map` to another scale and stay there (the box is the root's own); one whose maps come back to the box (a plan at
 * 1/10, then ×10: T346, ADR-0182) takes the box it is given, like a program without `map`.
 */
const scales = (xml: string) => hasMapIn(xml) && !mapsBackToBox(xml);

/** Writes the class's box into the program's root, so that the library runs it as it was judged. */
export function withSize(xml: string, box: Vec3): string {
  if (scales(xml)) return xml;
  const m = /<(?!!)([a-z]+)\b([^>]*)>/i.exec(xml);
  if (!m) return xml;
  const attrs = /\ssize="[^"]*"/.test(m[2]) ? m[2].replace(/\ssize="[^"]*"/, ` size="${box.join(' ')}"`) : `${m[2]} size="${box.join(' ')}"`;
  return xml.slice(0, m.index) + `<${m[1]}${attrs}>` + xml.slice(m.index + m[0].length);
}

/** A program without a box of its own, and without a `map` that leaves the box's scale: the library runs it in the box of each entry's size (ADR-0160, ADR-0182). */
export const shareableProgram = (xml: string): boolean => !scales(xml) && !/\ssize="/.test(/<(?!!)[a-z]+\b[^>]*>/i.exec(xml.replace(/<!--[\s\S]*?-->/g, ''))?.[0] ?? '');

/**
 * The root without `vpt` and `under` (T494, ADR-0246): the defaults of a hand drawn program, never the Sculptor's. Its density is
 * `densityFor` or its entry's, its cellar the one the request asks (the entry's `cellar`): written there, they would change the box, the
 * lot and the soil the kernel gives it.
 */
export function withoutRootDensity(xml: string): string {
  const m = /<(?!!)([a-z]+)\b([^>]*)>/i.exec(xml);
  return m && /\s(?:vpt|under)="/.test(m[2]) ? xml.slice(0, m.index) + `<${m[1]}${m[2].replace(/\s(?:vpt|under)="[^"]*"/g, '')}>` + xml.slice(m.index + m[0].length) : xml;
}

/** The root without its `size`: a procedural program takes the box it is given. */
export function withoutSize(xml: string): string {
  const m = /<(?!!)([a-z]+)\b([^>]*)>/i.exec(xml);
  return m && /\ssize="/.test(m[2]) ? xml.slice(0, m.index) + `<${m[1]}${m[2].replace(/\ssize="[^"]*"/, '')}>` + xml.slice(m.index + m[0].length) : xml;
}

export interface Checked {
  xml: string;
  /** Where a procedural program fell (the size and the seed): the trace looks there. */
  failedAt?: { taglia: SizeTier; seed: number };
  model?: MjxModel;
  result?: RunResult;
  /** Other seeds of a procedural structure at its own size (T354): the views show their plans beside the one shown. */
  others?: Array<{ seed: number; result: RunResult; /** Of a thing in one box (T836): why that seed would not pass; it comes in with its first alone. */ error?: string }>;
  /** What a procedural structure contains at this size (T338): a larger size must contain more. */
  composition?: Composition;
  error?: string;
  /** The voxels of its cellar under the ground it was checked with (T417): 0 or absent, none. */
  base?: number;
  /** The only reason it does not pass is its cellar (T417): without the cellar it may still come in. */
  cellarOnly?: boolean;
  /** It came in without the cellar the request asked for (T417, ADR-0091 point 3). */
  cellarless?: boolean;
  /** What does not stop it but is said (T537): its seeds make the same shape, in a class that must vary (`VARIANCE_CHECK`). */
  warning?: string;
}

/** The files of models/ a program reads (T333-T335), from the universe's: tilesets, tiles, samples, rule files, programs it imports. */
export const filesOf = (xml: string, files: FileMap): MjxFiles => mjxIncludes(xml, (f) => files[`models/${f}`]);

/**
 * What of models/ a program may read besides the programs of the library (T336): the tilesets with their tiles, the samples and the rule
 * files, one line each, for the request. Empty if the universe has none.
 */
export function libraryResources(files: FileMap): string[] {
  const out: string[] = [];
  for (const [path, text] of Object.entries(files)) {
    const name = /^models\/([^/]+)\.(xml|txt)$/.exec(path);
    if (!name || typeof text !== 'string') continue;
    if (name[2] === 'xml' && isTileset(text)) {
      const tiles = [...text.matchAll(/<tile\b[^>]*\sname="([^"]+)"/g)].map((m) => m[1]);
      const values = /<tileset\b[^>]*\svalues="([^"]*)"/.exec(text)?.[1];
      out.push(`- tileset="${name[1]}"${values ? ` (its values "${values}")` : ''}: tiles ${tiles.join(', ')}`);
    } else if (name[2] === 'txt') {
      const rows = text.split(/\r?\n/).filter((l) => l.trim() && !isNoteLine(l));
      out.push(`- ${name[1]}.txt: ${/^[ \t]*->[ \t]*$/m.test(text) ? 'a rule (file="…")' : `a pattern or a sample, ${rows.length} line${rows.length === 1 ? '' : 's'}`}`);
    }
  }
  return out.sort().slice(0, 40);
}

/** The most parts one request lists (T471, S5 of T458 § 4.2): each is a line of its contract, 100-400 tokens. */
export const MAX_PARTS = 8;

/**
 * The specialties a part serves (T471, ADR-0241), from its entry in `models/index.json`: `specialty`, one specialty or a list of them, never
 * `actions` (an action rewrites a model that is made); what is not one is dropped. Without any, the architect's: every part of the seed was
 * the structures' before T471, and a universe keeps the entries its index has (only the seed's new ones arrive, `mergeEntries`).
 */
export function partSpecialties(info: Partial<ModelInfo> | undefined): SculptorSpecialty[] {
  const raw = info && typeof info === 'object' ? info.specialty : undefined;
  const said = (Array.isArray(raw) ? raw : [raw]).filter((s): s is SculptorSpecialty => typeof s === 'string' && s !== 'actions' && (SPECIALTIES as readonly string[]).includes(s));
  return said.length ? [...new Set(said)] : ['architect'];
}

/** The library's index as the Sculptor reads it: the fields of 0.3 internal (T308a); what does not read is an empty library. */
function libraryIndex(files: FileMap): Record<string, Partial<ModelInfo> | undefined> {
  let index: Record<string, Partial<ModelInfo> | undefined> = {};
  try {
    index = internalFields('modelIndex', JSON.parse(files['models/index.json'] ?? '{}'));
  } catch {
    index = {};
  }
  return index && typeof index === 'object' && !Array.isArray(index) ? index : {};
}

/**
 * The parts of the seed a request may include (T354, ADR-0183; by specialty since T471, ADR-0241): the programs `models/part-*.xml` of the
 * universe that are not parts of the world (those are `worldPartResources`'s) whose entry serves the request's specialty (`partSpecialties`),
 * each with its contract for the program that includes it, the first paragraph of the comment at its top. One line per part, in the order
 * of their names, at most `MAX_PARTS`; empty if the universe has none for that trade. Without `fortified` (T434), not the parts of a fort
 * (`FORT_PARTS`). The architect gets the parts one lives in and the windows; the mason the windows and the leaves; the joiner the leaves and
 * the wheel; the coachbuilder the wheel. The parts of the ornaments (`ornament` in their entry, T836) come only where the request names one (`asked`).
 */
export function partResources(files: FileMap, specialty: SculptorSpecialty = 'architect', fortified = true, asked: readonly string[] = []): string[] {
  const index = libraryIndex(files);
  const out: string[] = [], signs: string[] = [];
  for (const [path, text] of Object.entries(files)) {
    const name = /^models\/(part-[a-z0-9-]+)\.xml$/.exec(path);
    if (!name || typeof text !== 'string') continue;
    const entry = Object.prototype.hasOwnProperty.call(index, name[1]) ? index[name[1]] : undefined;
    if (isWorldPart(name[1], entry) || !partSpecialties(entry).includes(specialty)) continue;
    // The parts of a fort only to a fortification (T434): offered to a cathedral or a station, the Sculptor crowned them with merlons (T153).
    if (!fortified && (FORT_PARTS as readonly string[]).includes(name[1])) continue;
    // The part of an ornament (T836) only where the request names it: every other request would carry it for nothing.
    if (entry?.ornament && !asked.includes(name[1])) continue;
    (entry?.ornament ? signs : out).push(`- <import file="${name[1]}"/>: ${partContract(text) || 'a part of the seed (no contract written at its top)'}`);
  }
  // The parts one lives in first: the ceiling never takes a stair for a chimney.
  return [...out.sort(), ...signs.sort()].slice(0, MAX_PARTS);
}

/** The parts of the library that make an ornament (T836): what the Artist may name in the list of a universe (`WorldOrnament.part`). */
export function ornamentPartsOf(files: FileMap): string[] {
  return Object.entries(libraryIndex(files))
    .filter(([id, e]) => /^part-[a-z0-9-]+$/.test(id) && e?.ornament === true && files[`models/${id}.xml`] !== undefined)
    .map(([id]) => id)
    .sort();
}

/**
 * The parts of the world of a trade (T472, ADR-0243): those the Sculptor took from the good models of this universe, or that came with the
 * cards that include them, whose entry serves the specialty; the best voted first, at most `WORLD_PARTS` and `room` (what `MAX_PARTS` leaves
 * to them after the parts of the seed). One line each, with the model it was taken from and its contract.
 */
export function worldPartResources(files: FileMap, specialty: SculptorSpecialty, room = WORLD_PARTS): string[] {
  const index = libraryIndex(files);
  return worldPartsIn(files, index as Record<string, unknown>)
    .filter((p) => partSpecialties(p.entry as Partial<ModelInfo>).includes(specialty))
    .slice(0, Math.max(0, Math.min(WORLD_PARTS, room)))
    .map((p) => {
      const from = typeof p.entry.from === 'string' ? index[p.entry.from]?.name : undefined;
      return `- <import file="${p.id}"/>${from ? ` (from «${from}»)` : ''}: ${partContract(p.xml) || 'a part of this world'}`;
    });
}

/** The parts of the world of a trade with their programs, the best first (T472): what the director counts and the request of a new one lists. */
export function worldPartsOf(files: FileMap, specialty: SculptorSpecialty): Array<{ id: string; xml: string }> {
  return worldPartsIn(files, libraryIndex(files) as Record<string, unknown>)
    .filter((p) => partSpecialties(p.entry as Partial<ModelInfo>).includes(specialty))
    .map(({ id, xml }) => ({ id, xml }));
}

/** What the request says before the parts of the world (T472): they are included as the parts of the seed are. */
export const WORLD_PARTS_LINE = 'Parts of this world, taken from its own good models, that the program may include in the same way where the thing has one (each says what it reads and writes; never use S nor #90-#97):';

/**
 * What the request of a thing in one box says before its parts (T471): the architect's prompt teaches the parts one lives in, the sections of
 * the other trades do not, so the request says how a part is used. The architect's request keeps its line of before.
 */
export const TRADE_PARTS = 'Parts of the seed the program may include with <import file="…"/> where the thing has one, instead of writing it: build what the part reads, mark what it asks, include it, give its letters your colours and use them for nothing else (each says what it reads and writes; never use S nor #90-#97):';

/** The voxels of cellar a request asks for (T417): only a structure that grows by rules has one, `cellar` tiles of 20 voxels (`cellarVoxels`). */
export const cellarOfRequest = (cls: AssetClass, taglia: string | undefined, cellar: number | undefined): number =>
  cellar && procedural(cls, taglia) ? cellarVoxels({ class: cls.id, ...(taglia ? { size: taglia } : {}), cellar }) : 0;

/**
 * The kernel's checks on a program: what makes it unusable goes back to the Sculptor with the reason. `files` are the universe's (`filesOf`).
 * `opts.cellar` (T417): the tiles of cellar the request asks for; the box is that much deeper and the cellar must hold and be reached from the door.
 */
export function checkProgram(xml: string, cls: AssetClass, taglia?: string, files: MjxFiles = {}, opts: CheckOptions = {}): Checked {
  // The density and the cellar are the entry's (T494, ADR-0246): a Sculptor's root never says them.
  xml = withoutRootDensity(xml);
  const base = cellarOfRequest(cls, taglia, opts.cellar);
  // A cover (T546): every seed the world scatters, light and grounded, and the seeds other shapes.
  if (cls.id === 'cover') return checkCover(xml, cls, files);
  // An arm of a line (T549): every seed the world turns, from the middle to the edge, the edge the same at every seed and both ways.
  if (cls.id === 'arm') return checkArm(xml, cls, files);
  // An opening of the complexes (T725): its leaf shut fills its face at every seed the complexes bring.
  if (cls.id === 'opening') return checkOpening(xml, cls, files);
  if (!procedural(cls, taglia)) {
    const c = checkOnce(xml, cls, taglia, 1, files, opts);
    if (c.error || !mustVary(cls)) return c;
    // One run more (T537): the second seed, only to see whether it is another thing.
    const { result: second, error } = checkOnce(xml, cls, taglia, 2, files, opts);
    return second ? { ...withVariance(c, [[1, c.result!], [2, second]], cls, taglia), others: [{ seed: 2, result: second, ...(error ? { error } : {}) }] } : c;
  }
  // A procedural structure (ADR-0160): every seed the world shows at its size, and the first at the next size, which shares it.
  xml = withoutSize(xml);
  const [own, next] = triedSizes(cls, taglia);
  const tries: Array<[SizeTier, number]> = [...Array.from({ length: STRUCTURE_SEEDS }, (_, i): [SizeTier, number] => [own, i + 1]), [next, 1]];
  let first: Checked | undefined;
  let other: Checked | undefined;
  // The seeds that ran at the own size (T354): two others go back beside the one shown, so that the Sculptor sees whether the seeds vary;
  // after a fall the seeds up to 3 still run for the views (not checked).
  const ran = new Map<number, RunResult>();
  const besides = (shown: number): Checked['others'] => {
    for (let seed = 1; seed <= 3 && ran.size < 3; seed++) {
      if (ran.has(seed)) continue;
      const r = checkOnce(xml, cls, own, seed, files, opts, base).result;
      if (r) ran.set(seed, r);
    }
    return [...ran.entries()].filter(([seed]) => seed !== shown).slice(0, 2).map(([seed, result]) => ({ seed, result }));
  };
  for (const [t, seed] of tries) {
    const c = checkOnce(xml, cls, t, seed, files, opts, base);
    first ??= c;
    if (t === next) other = c;
    else if (c.result) ran.set(seed, c.result);
    if (c.error) return { ...c, xml, failedAt: { taglia: t, seed }, error: `taglia ${sizeOf(t)!.name}, seme ${seed}: ${c.error}`, others: t === own ? besides(seed) : besides(0) };
  }
  // A larger size contains more, not the same drawn bigger (T338, ADR-0179): the first seed at the two sizes.
  const [small, large] = sizeRank(own) < sizeRank(next) ? [first!, other!] : [other!, first!];
  const [smallT, largeT] = sizeRank(own) < sizeRank(next) ? [own, next] : [next, own];
  const v = small.composition && large.composition && varietyError(small.composition, large.composition, sizeOf(smallT)!.name, sizeOf(largeT)!.name);
  if (v) return { ...first!, xml, failedAt: { taglia: largeT, seed: 1 }, error: v, others: besides(1) };
  // The seeds at its own size, which all passed (T537): another building of the same kind at each, or said.
  const seeds = [...ran.entries()];
  return { ...(mustVary(cls) ? withVariance(first!, seeds, cls, own) : first!), others: besides(1) };
}

/**
 * The check of the variance between seeds (T537, A1-12 of docs/design/markov-allineamento.md, answer 6 of T500): a model of the classes that
 * must be another thing at each seed (trees, bushes, rocks, houses, structures) whose seeds fill the same voxels, the median of the pairs
 * (`fillDistance`) under `shape` (the threshold of `lab/banco/varianza.ts`, T180), is said: a warning (`Checked.warning`) that does not stop
 * it, an error that goes back to the Sculptor if `error` (the author's switch). A thing in one box runs one seed more, the second; a
 * structure that grows by rules compares the seeds it is already checked at. Without any chance in it (forms, `all`, `prl` without a
 * coin) a program makes the same thing at every seed: half of the seed's and of the Council's programs (§ 5).
 */
export const VARIANCE_CHECK: { classes: readonly string[]; shape: number; error: boolean } = {
  classes: ['tree', 'bush', 'rock', 'building', 'structure'],
  shape: 0.01,
  error: false,
};

/** Whether a model of a class must vary between its seeds (`VARIANCE_CHECK`). */
export const mustVary = (cls: AssetClass): boolean => VARIANCE_CHECK.classes.includes(cls.id);

const median = (v: number[]): number => {
  const s = [...v].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2;
};

/**
 * How much the seeds of a run fill different voxels (T537): the median of `fillDistance` over the pairs, 0 the same shape at every seed;
 * undefined with fewer than two seeds.
 */
export function seedVariance(runs: ReadonlyArray<readonly [number, RunResult]>, palette: Record<string, PaletteEntry>): number | undefined {
  const d: number[] = [];
  runs.forEach(([, a], i) => runs.slice(i + 1).forEach(([, b]) => d.push(fillDistance(a.grid, b.grid, palette))));
  return d.length ? median(d) : undefined;
}

/** A checked program with what the variance between its seeds says (`VARIANCE_CHECK`): the same, a warning, or an error. */
function withVariance(c: Checked, runs: ReadonlyArray<readonly [number, RunResult]>, cls: AssetClass, taglia: string | undefined): Checked {
  if (!c.model) return c;
  const v = seedVariance(runs, c.model.program.palette);
  if (v === undefined || v >= VARIANCE_CHECK.shape) return c;
  const comma = (x: number) => String(x).replace('.', ',');
  const said = `varianza: i semi ${runs.map(([s]) => s).join(', ')} riempiono quasi gli stessi voxel (forma ${comma(Math.round(v * 1000) / 1000)}, almeno ${comma(VARIANCE_CHECK.shape)}): un modello della classe «${cls.name}» cambia forma a ogni seme; lascia che il seme scelga (la crescita con one, le prl con p, path, wfc), con le forme come ancore`;
  return VARIANCE_CHECK.error ? { ...c, failedAt: { taglia: sizeOf(taglia)?.id ?? cls.taglia, seed: runs[1]?.[0] ?? 2 }, error: said } : { ...c, warning: said };
}

/**
 * What a cover may cost and how much its seeds must differ (T546, C2 of docs/design/terreno-ricco.md, ADR-0275): at most 600 triangles at
 * each seed the world scatters (`classSeeds`: thousands of instances share them; the seed's hand-written covers make 106-584), the seeds on
 * average at least 0.25 apart as shapes (`shapeDistance`: the seed's make 0.74-0.95; one shape repeated is 0).
 */
export const COVER_CHECK = { triangles: 600, variance: 0.25, seeds: classSeeds('cover') } as const;

/** The triangles the world draws of a grid (`formMeshes`: no faces under the floor). */
export const trianglesOf = (c: Pick<Checked, 'model' | 'result'>, vpt: number): number =>
  c.result && c.model ? meshVoxels(c.result.grid, c.model.program.palette, { vpt, underside: false }).indices.length / 3 : 0;

/**
 * The checks of a cover (T546, ADR-0275): `checkOnce` at every seed of `COVER_CHECK.seeds`, and at each nothing that floats (every voxel
 * rests on the ground or on what rests on it: a blade in the air is seen in the air thousands of times) and at most `COVER_CHECK.triangles`;
 * then the seeds must differ as shapes. The first seed's result, or the first error with the seed it fell at.
 */
function checkCover(xml: string, cls: AssetClass, files: MjxFiles): Checked {
  const vpt = densityFor(cls);
  const ran: Checked[] = [];
  for (let seed = 1; seed <= COVER_CHECK.seeds; seed++) {
    const c = checkOnce(xml, cls, undefined, seed, files);
    const at = (error: string): Checked => ({ ...c, failedAt: { taglia: cls.taglia, seed }, error: seed > 1 ? `seme ${seed}: ${error}` : error });
    if (c.error) return at(c.error);
    const a = analyse(c.result!, c.model!.program.palette, { grounded: true, groundJoins: true });
    if (a.mainPart < 1) return at(`copertura: galleggia (voxel staccati da terra e da ciò che vi poggia: ${Math.round((1 - a.mainPart) * a.voxels)}): ogni filo, sasso o foglia tocca z=0 o qualcosa che lo tocca`);
    const tris = trianglesOf(c, vpt);
    if (tris > COVER_CHECK.triangles) return at(`copertura: ${tris} triangoli, al più ${COVER_CHECK.triangles} a seme (migliaia di istanze li ripetono): meno voxel, a gruppi e non sparsi uno per uno (${a.voxels} voxel ora)`);
    ran.push(c);
  }
  const d: number[] = [];
  ran.forEach((a, i) => ran.slice(i + 1).forEach((b) => d.push(shapeDistance(a.result!.grid, b.result!.grid, a.model!.program.palette))));
  const mean = d.length ? d.reduce((s, x) => s + x, 0) / d.length : 1;
  if (mean < COVER_CHECK.variance)
    return { ...ran[0]!, failedAt: { taglia: cls.taglia, seed: 2 }, error: `copertura: i semi danno quasi la stessa forma (${ran.length} semi, distanza media ${mean.toFixed(2).replace('.', ',')}, almeno ${String(COVER_CHECK.variance).replace('.', ',')}): lascia che il seme scelga dove nasce, quanti e quanto alti` };
  return ran[0]!;
}

/**
 * What an arm may cost and how it joins its neighbours (T549, ADR-0280): at most 1600 triangles at each seed the world turns, a bush of the
 * seed (1500; a tree 6800-8500), for a line repeats it twice a tile (the seed's hand-written arms make 288-1284), from the middle of the tile
 * (y = 0) to its edge (y = Y − 1).
 */
export const ARM_CHECK = { triangles: 1600, seeds: classSeeds('arm') } as const;

/** The cells an arm draws on one face across its depth (`y`), as x + z·X: the hidden letters and the empty cell are not drawn. */
function armFace(g: RunResult['grid'], palette: Record<string, PaletteEntry>, y: number): Set<number> {
  const drawn = g.alphabet.map((c, i) => i > 0 && !!palette[c]?.color && !palette[c]?.hidden);
  const out = new Set<number>();
  for (let z = 0; z < g.Z; z++) for (let x = 0; x < g.X; x++) if (drawn[g.cells[x + y * g.X + z * g.X * g.Y]!]) out.add(x + z * g.X);
  return out;
}

/** The seeds an opening is checked at (T725): those the complexes bring (`OPENING_SEEDS`). */
export const OPENING_CHECK = { seeds: 2 } as const;

/**
 * The checks of an opening (T725, ADR-0392): `checkOnce` at every seed of `OPENING_CHECK.seeds`, and at each the leaf shut seen from its front
 * (x and z, through its thickness) fills `OPENING_FILL` of the face its voxels span: the kernel brings it to every opening, and a leaf with
 * holes would let a body through. The first seed's result, or the first error with the seed it fell at.
 */
function checkOpening(xml: string, cls: AssetClass, files: MjxFiles): Checked {
  let first: Checked | undefined;
  for (let seed = 1; seed <= OPENING_CHECK.seeds; seed++) {
    const c = checkOnce(xml, cls, undefined, seed, files);
    const at = (error: string): Checked => ({ ...c, failedAt: { taglia: cls.taglia, seed }, error: seed > 1 ? `seme ${seed}: ${error}` : error });
    if (c.error) return at(c.error);
    const g = c.result!.grid, pal = c.model!.program.palette;
    const face = new Set<number>();
    for (let y = 0; y < g.Y; y++) for (const i of armFace(g, pal, y)) face.add(i);
    let x0 = g.X, x1 = -1, z0 = g.Z, z1 = -1;
    for (const i of face) (x0 = Math.min(x0, i % g.X)), (x1 = Math.max(x1, i % g.X)), (z0 = Math.min(z0, Math.floor(i / g.X))), (z1 = Math.max(z1, Math.floor(i / g.X)));
    const span = (x1 - x0 + 1) * (z1 - z0 + 1);
    if (x1 < 0 || face.size < OPENING_FILL * span) return at(`apertura: l'anta chiusa copre ${Math.round((100 * face.size) / Math.max(1, span))} % della sua faccia vista davanti (almeno ${Math.round(100 * OPENING_FILL)} %): il kernel la porta in ogni vano, e un corpo passerebbe dai buchi`);
    if (x1 - x0 + 1 < g.X * 0.8) return at(`apertura: l'anta è larga ${x1 - x0 + 1} voxel su ${g.X}: deve riempire la scatola da un lato all'altro (x è la larghezza del vano)`);
    first ??= c;
  }
  return first!;
}

/**
 * The checks of an arm (T549, ADR-0280): `checkOnce` at every seed of `ARM_CHECK.seeds`, and at each: something at the middle of the tile
 * (y = 0, where the other arms of the tile meet it) and at its edge (y = Y − 1, where the next tile's arm meets it), the edge the same both
 * ways across (x and X − 1 − x: the next tile's arm is this one turned round) and the same at every seed (each arm of a line has a seed of
 * its own), at most `ARM_CHECK.triangles`. The first seed's result, or the first error with the seed it fell at.
 */
function checkArm(xml: string, cls: AssetClass, files: MjxFiles): Checked {
  const vpt = densityFor(cls);
  let first: Checked | undefined;
  let edge: Set<number> | undefined;
  for (let seed = 1; seed <= ARM_CHECK.seeds; seed++) {
    const c = checkOnce(xml, cls, undefined, seed, files);
    const at = (error: string): Checked => ({ ...c, failedAt: { taglia: cls.taglia, seed }, error: seed > 1 ? `seme ${seed}: ${error}` : error });
    if (c.error) return at(c.error);
    const g = c.result!.grid, pal = c.model!.program.palette;
    if (!armFace(g, pal, 0).size) return at('braccio: non parte dal mezzo della casella (niente a y=0, dove lo toccano gli altri bracci della casella)');
    const front = armFace(g, pal, g.Y - 1);
    if (!front.size) return at(`braccio: non arriva al bordo della casella (niente a y=${g.Y - 1}, dove lo tocca il braccio della casella accanto)`);
    const twin = (i: number) => g.X - 1 - (i % g.X) + Math.floor(i / g.X) * g.X;
    const alone = [...front].filter((i) => !front.has(twin(i))).length;
    if (alone) return at(`braccio: il bordo a y=${g.Y - 1} non è uguale da x e da X−1−x (${alone} celle senza la loro gemella): il braccio della casella accanto è questo girato, e i due bordi devono combaciare`);
    if (edge && (edge.size !== front.size || [...front].some((i) => !edge!.has(i)))) return at(`braccio: il bordo a y=${g.Y - 1} cambia col seme: ogni braccio ha il suo seme, e i bordi di due semi devono combaciare (il seme sceglie solo dentro)`);
    edge ??= front;
    const tris = trianglesOf(c, vpt);
    if (tris > ARM_CHECK.triangles) return at(`braccio: ${tris} triangoli, al più ${ARM_CHECK.triangles} a seme (una linea ne ripete centinaia): meno dettagli, pezzi più lunghi`);
    first ??= c;
  }
  return first!;
}

/**
 * The Sculptor's checks of a program at one seed of its size (T495): what `checkProgram` does at each of its seeds, for a seed the world gives
 * a structure it wears again (`lab/scripts/semi-strutture.ts` measures how the seeds past `STRUCTURE_SEEDS` hold). The error, or undefined.
 */
export function checkSeed(xml: string, cls: AssetClass, taglia: string | undefined, seed: number, files: MjxFiles = {}, opts: CheckOptions = {}): string | undefined {
  xml = withoutRootDensity(xml);
  const base = cellarOfRequest(cls, taglia, opts.cellar);
  return checkOnce(procedural(cls, taglia) ? withoutSize(xml) : xml, cls, taglia, seed, files, opts, base).error;
}

/**
 * How tall a model of a class must be at a size: a share of its box; a structure that grows by rules a share of its class's own box,
 * at every size (T338): a larger area adds what fits, and need not be taller.
 */
export const leastHeight = (cls: AssetClass, taglia?: string): number => Math.round((cls.minHeight ?? 0) * boxOf(cls, procedural(cls, taglia) ? undefined : taglia)[2]);

/** What the checks of a structure know of what was asked: a dwelling has the floor of a house to give (T413), a cellar its tiles (T417). */
export interface CheckOptions {
  dwelling?: boolean;
  cellar?: number;
  /** The most storeys the universe builds (T689): more reached on foot do not come in. */
  storeys?: number;
  /** The request says its measure, which it has to fill (T834), or that it gives light. */
  measured?: boolean;
  light?: boolean;
  /** It may stand on a kerb (T835): under a body's height no deeper than `KERB_VOXELS`. */
  kerb?: boolean;
  /** The actions its program must have (T835), each changing it, no two the same. */
  acts?: readonly string[];
}

/** The box a program is checked in: its class's at its size, `base` voxels deeper for a cellar (T417), as the library runs it (`sizeFor`). */
const checkBox = (cls: AssetClass, taglia: string | undefined, base = 0): Vec3 => {
  const [X, Y, Z] = boxOf(cls, taglia);
  return [X, Y, Z + base];
};

/** Why a structure's cellar does not hold (T417), or undefined if it does: something under the ground, every floor there reached, by the door. */
function cellarError(result: RunResult, palette: Record<string, PaletteEntry>, vpt: number, base: number, reached: number[]): string | undefined {
  if (!holesOf(result.grid, palette, base)) return 'cantina: niente sotto il suolo (D sotto il pavimento e <import file="part-cellar"/>)';
  if (!groundOfForm(result.grid, palette, vpt, base).hole) return 'cantina: un pavimento sotto il suolo non si raggiunge dal piano terra';
  // The kernel opens the way where it can (`houseCellar`, T820): what comes back has no wall to cut and no seat for a stair.
  if (!reached.length) {
    const s = cellarSeat(vpt, base);
    return `cantina: dalla porta non si scende in cantina, e il kernel non trova dove posare una scala: servono al piano terra ${s.floor} × ${s.wide} voxel liberi di pavimento che la porta raggiunge, e sotto, nella stessa fila, ${s.under} di cantina`;
  }
  return undefined;
}

function checkOnce(xml: string, cls: AssetClass, taglia: string | undefined, seed: number, files: MjxFiles = {}, opts: CheckOptions = {}, base = 0): Checked {
  const box = checkBox(cls, taglia, base);
  try {
    // A program that decides on a coarse grid and maps up keeps its own size; the others get the class's box.
    const model = compileMjx(xml, { ...(scales(xml) ? {} : { size: box }), ...(base ? { base } : {}), ...(Object.keys(files).length ? { files } : {}) });
    // The nodes of T333-T335 within the world's ceilings (T336, ADR-0176), as the validator will want them.
    const nodes = worldNodeErrors(model, xml, files);
    if (nodes.length) return { xml, model, error: nodes.join('; ') };
    // Watched (T534): what does not finish says why, under MarkovJunior's semantics where a loop is easy to write.
    const watch = new StallWatch(model.program.program, { maxSteps: MODEL_STEPS, deadline: 8_000 });
    // The game's seed mixed, as the world runs it (T570, ADR-0286).
    const written = runMjx(model, instanceSeed(seed), { deadline: 8_000, ceilings: WORLD_NODE_LIMITS, watch });
    // The house the world makes of it (T820): its cellar under all of it and the way down to it, before anyone judges it.
    const wide = written.finished && base ? houseCellar(written.grid, model.program.palette, densityFor(cls, taglia), base, model.actions, seed) : undefined;
    const result = wide ? { ...written, grid: { ...written.grid, cells: wide.grid.cells } } : written;
    if (!result.finished) return { xml, model, error: unfinished('il programma non finisce in 8 secondi', result, watch, model, 'ogni crescita deve avere steps') };
    // A structure that grows by rules is a whole of parts on the ground (T370, ADR-0206): what rests on the bottom is one body.
    const a = analyse(result, model.program.palette, { grounded: true, minHeight: leastHeight(cls, taglia), groundJoins: groundJoined(cls, taglia), base });
    const notes = [...a.errors];
    // A structure under the Large is one a body enters and lives in, at every size (T676a, T718, ADR-0377): the Medium from the metre, one
    // storey and its roof, its door and its storey at their least measures, the least habitable floor, on a floor of its own. The class
    // `building` is built landscape nobody enters (T719, TM3): no door, no interior, never checked as a dwelling.
    if (cls.id === 'structure' && !procedural(cls, taglia) && !notes.length) notes.push(...mediumErrors(result, model.program.palette, densityFor(cls, taglia), model.actions, seed));
    // What is worn (T290): its sections tried on the kernel's two bodies, as the validator and the world will.
    if (wornSections(xml).length) notes.push(...wornErrors(xml, { background: symbolName(model.background), palette: model.program.palette }));
    const cells = result.grid.X * result.grid.Y * result.grid.Z;
    if ((opts.measured || opts.light || opts.kerb) && !notes.length) notes.push(...measureErrors(result, model.program.palette, opts));
    if (opts.acts?.length && !notes.length) notes.push(...actsErrors(result, model, opts.acts, seed));
    if (a.voxels > cells * 0.85) notes.push(`riempie il ${Math.round((a.voxels / cells) * 100)}% della scatola: qualcosa cresce senza limite (manca steps?) o la prima lettera di values non è la cella vuota`);
    // A vessel (T440): the hull at its waterline, long and with the bow toward large y; from Medium up a deck reached from where one boards, the helm on it.
    if (isVessel(cls) && !notes.length) notes.push(...vesselNotes(xml, result, model.program.palette, cls, taglia));
    // What runs on rails (T770): within its track, its floor at the platforms and reached from either side, its gates open.
    if (isRailcar(cls) && !notes.length) notes.push(...railcarErrors(measureRailcar(result.grid, model.program.palette, densityFor(cls, taglia), model.actions, seed), densityFor(cls, taglia), carriesLine(cls, taglia)));
    // What goes by land (T833): along its box and as long as it, a place for who drives it with room for them, its controls before them.
    const kind = isLandcraft(cls) ? landKindOfBox(box) : undefined;
    if (kind && !notes.length) notes.push(...landcraftErrors(measureLandcraft(result.grid, model.program.palette, densityFor(cls), kind), densityFor(cls), kind, box));
    let composition: Composition | undefined;
    let cellarOnly = false;
    if (procedural(cls, taglia) && !notes.length) {
      // The storeys reached (ADR-0162) and the parts one lives in at their least measures, the same at every size (T338, ADR-0179).
      // A cellar is not a storey (T417): what is under the ground is counted apart, and it must hold and be reached from the door.
      const vpt = densityFor(cls, taglia);
      const walk = walkIn(result.grid, model.program.palette, vpt, base, model.actions, seed);
      const parts = habitablePartsOf(walk, vpt, partVoxels(vpt).storey.clear, base);
      if (parts.storeys.length < 2) notes.push(`piani: ${parts.storeys.length} (serve ≥ 2)`);
      // The universe's storeys (T689, ADR-0365): never taller than the most its buildings have.
      else if (opts.storeys !== undefined && parts.storeys.length > opts.storeys) notes.push(`piani: ${parts.storeys.length} (in questo mondo al più ${opts.storeys})`);
      notes.push(...partErrors(parts, vpt));
      // The least habitable floor (T700, T717, ADR-0374): every building one enters, dwelling or not (chapels, sheds, towers, storehouses).
      notes.push(...habitableErrors(habitableFloor(walk, vpt, base), vpt));
      // Every room of the ground storey is reached from the door (T513): a room behind a wall with no door, with the stair in it, is not.
      notes.push(...closedRoomErrors(roomsReached(walk, vpt, base).rooms));
      // A dwelling gives the house the floor of its size (T413, ADR-0213): measured as the Scenografo's bench does; a cellar is not a storey (T417).
      if (opts.dwelling && parts.storeys.length >= 2) notes.push(...dwellingErrors(storeyFloors(walk, vpt, base)));
      const down = base ? cellarError(result, model.program.palette, vpt, base, parts.cellar) : undefined;
      if (down) {
        cellarOnly = !notes.length;
        notes.push(down);
      }
      if (seed === 1) composition = compositionOf(result.grid, model.program.palette);
    }
    return { xml, model, result, ...(base ? { base } : {}), ...(composition ? { composition } : {}), ...(notes.length ? { error: notes.join('; ') } : {}), ...(cellarOnly ? { cellarOnly } : {}) };
  } catch (e) {
    return { xml, ...(base ? { base } : {}), error: e instanceof Mj3Error ? e.message : `errore: ${(e as Error).message}` };
  }
}

/** How many voxels of another letter make another house of one program (T836): a door, a window, a sign elsewhere; they fill no more than `VARIANCE_CHECK` sees. */
const OTHER_HOUSE = 60;

/**
 * The seeds a small house may have in the world (T836): a Medium structure had one, so the houses of a street were copies of each other. Those of its
 * program that pass its checks, in a row from the first, up to `STRUCTURE_SEEDS`, where one of them is another house (`OTHER_HOUSE`); undefined for one
 * alone, and for what grows by rules, whose seeds are all checked already.
 */
function seedsHeld(xml: string, cls: AssetClass, req: SculptRequest, files: FileMap, c: Checked): number | undefined {
  if (cls.id !== 'structure' || procedural(cls, req.taglia) || !c.model || !c.result) return undefined;
  let n = 1, other = false;
  while (n < STRUCTURE_SEEDS) {
    const next = checkOnce(xml, cls, req.taglia, n + 1, filesOf(xml, files), { dwelling: dwellingOf(req) });
    if (next.error || !next.result) break;
    const cells = next.result.grid.cells;
    other ||= c.result.grid.cells.reduce((n, v, i) => n + (v === cells[i] ? 0 : 1), 0) >= OTHER_HOUSE;
    n++;
  }
  return other ? n : undefined;
}

/** The four photographs the Artist looks at (front, right, back, left), as one image, as the world draws them (ADR-0093). */
export function views(c: Checked): string {
  const shoot = (o: RenderOptions) => [0, 1, 2, 3].map((v) => render(c.result!.grid, c.model!.program.palette, v, o));
  // Drawn at the size they are looked at, not enlarged after: the ink stays a thin line on every voxel.
  const w = shoot({ ...cartoonRender(1), outline: false }).reduce((s, v) => s + v.w + 4, 4);
  const px = Math.max(2, Math.min(6, Math.floor(1024 / w)));
  let pic = sheet(shoot(cartoonRender(px)), 1, 4 * px, [112, 150, 84]);
  // Under the body the gates take (rule 9, T619): a sheet that does not compress enough is halved until it does.
  for (let url = pngDataUrl(pic); ; url = pngDataUrl(pic)) {
    if (url.length <= VIEW_BYTES || pic.w < 64 || pic.h < 64) return url;
    pic = halved(pic);
  }
}

/** The bytes of the data URL of the sheet the Artist looks at: half the body a gate takes (`MAX_BODY`), the rest for the prompt. */
export const VIEW_BYTES = 1024 * 1024;

/** A picture at half its size (moved to the photographs, T628: the editor's assistant halves its photo too). */
export { halved };

export function describe(req: SculptRequest, cls: AssetClass): string {
  const box = boxOf(cls, req.taglia);
  const size = sizeOf(req.taglia);
  const tiles = tilesOf(cls, req.taglia);
  return [
    `Sculpt: ${req.nome}`,
    `What it looks like: ${req.aspetto}`,
    req.contesto && `Where it is: ${req.contesto}`,
    `Class: ${cls.id}${size && size.id !== cls.taglia ? ` · size ${size.id} (${tiles.join(' × ')} tiles, ${densityFor(cls, req.taglia)} voxels per tile)` : ''} · box ${box.join(' × ')} voxels${cls.minHeight ? ` · at least ${leastHeight(cls, req.taglia)} tall` : ''}`,
    req.tinta && 'It serves many things of this kind: the main colour is the letter C (the game recolours it for each one).',
    req.worn && `It is worn ${WORN_ON[req.worn]}: after the program write its <worn zone="${req.worn}"> section (see «Worn things»).`,
    procedural(cls, req.taglia) && bodyLine(cls, req.taglia),
    procedural(cls, req.taglia) && dwellingOf(req) && DWELLING_LINE,
    procedural(cls, req.taglia) && req.storeys && storeysLine(req.storeys),
    cls.id === 'building' && BUILDING_LINE,
    fromMetre(cls, req.taglia) && mediumLine(cls, req.taglia),
    procedural(cls, req.taglia) && (fortifiedOf(req) ? FORTIFIED_LINE : UNFORTIFIED_LINE),
    styleLine(req, cls),
    cls.id === 'structure' && req.ornaments && ornamentsLine(req.ornaments, densityFor(cls, req.taglia), box[0]),
    cellarLine(req, cls),
    strataLine(req, cls),
    isVessel(cls) && vesselLine(cls, req.taglia),
    isRailcar(cls) && railcarLine(cls, req.taglia, !!req.low),
    isLandcraft(cls) && landcraftLine(req.land?.kind ?? PLAIN_LAND),
    cls.id === 'cover' && COVER_LINE,
    cls.id === 'arm' && ARM_LINE,
    cls.id === 'opening' && OPENING_LINE,
    measureLine(req, cls),
  ]
    .filter(Boolean)
    .join('\n');
}

/** The classes of what stands as a building (T688): their request says how the style guide holds for them. */
export const STYLED_CLASSES: ReadonlySet<string> = new Set(['structure', 'building']);

/** One building in so many may wear one of the guide's rare accents (T688): the others take its common colours. */
export const ACCENT_SHARE = 4;

/**
 * Whether a building may wear one of the style guide's rare accents (T688): one concept in `ACCENT_SHARE`, from its words, so every size of
 * the same concept says the same and a library of buildings wears the accents with the parsimony the guide asks, not on every roof.
 */
export const accentAllowed = (nome: string): boolean => hash32(hashStr(nome.trim().toLowerCase())) % ACCENT_SHARE === 0;

/** What the Artist judges of the style (T688), in the request of `model.judge`. */
const JUDGE_STYLE =
  'its materials and colours are those the guide names for this world, a rare accent only where the request allows one and never by default, its doors, windows and roofs as the age and the land of this world build them; inStyle false if it looks grafted from another age or place';

/** What the Artist judges of the signs of a building that wears some (T836): one tells its world at a glance, by few large things. */
const JUDGE_SIGNS =
  '. Say too whether one tells at a glance of which world it is: at least one of the signs the request names is there, as large as it asks and seen from the front; none of them, one too small or hidden, or one lost in small details is the first of the problems, and too many are one too';

/**
 * What a building's request says of the style (T688): the guide's materials, its doors, windows and roofs of the world's age and land, and
 * whether this one may wear one of the guide's rare accents. Only in the requests of buildings: the prompts do not grow.
 */
function styleLine(req: SculptRequest, cls: AssetClass): string | undefined {
  if (!STYLED_CLASSES.has(cls.id)) return undefined;
  const accent = accentAllowed(req.nome)
    ? "This one may wear one of the guide's rare accents, on one part (a roof, a door, the shutters), never on all of it."
    : "This one wears none of the guide's rare accents (the saturated colours it calls rare, or accents): its walls, roof, doors and shutters take its common colours.";
  return `Style: the style guide holds for this building as for every other of the world, so that they look of one place: walls, roof, doors and windows of the materials it names for this age and land (shutters, a dark opening, glass only where the age has it; few and small windows where the land is hot), never those of another age or of a modern town. ${accent}`;
}

/** The share of its width and of its height a thing asked with its measure fills (T834): under it the bench for three is a stool in a long box. */
export const MEASURE_FILL = 0.75;

/** How deep a thing of a kerb may be under the height of a body, in voxels (T835): `KERB_DEPTH` of streetthings.ts, a body and a half pass behind it. */
export const KERB_VOXELS = Math.floor(KERB_DEPTH * TILE);

/** What the request of a thing with a measure of its own says (T834), and that it gives light. */
function measureLine(req: SculptRequest, cls: AssetClass): string | undefined {
  if (!req.tiles && !req.light && !req.acts) return undefined;
  const box = boxOf(cls, req.taglia);
  return [
    req.tiles && `Its box is its own, ${req.tiles.join(' × ')} tiles: ${box[0]} voxels wide along x, ${box[1]} deep along y, ${box[2]} tall. Write size="${box.join(' ')}" on the root and fill at least ${Math.round(MEASURE_FILL * 100)}% of its width and of its height: the kernel shows it as large as it is, never larger. Its front toward large y, its back toward y=0 (it stands against walls).`,
    req.light && 'It gives light at night: the letter of what shines (a flame, a bulb, a screen) has glow="True"; behind a glass, the glass has alpha="0.35".',
    req.kerb && (req.tiles?.[1] ?? 0) >= 1 && `It may stand on a kerb, its back to the carriageway, and people pass behind it: under 30 voxels of height it is at most ${KERB_VOXELS} voxels deep along y.`,
    req.acts &&
      `The kernel shows it doing these, one or more at a time, each on the finished model as it was made: beside the root, one <action name="…" label="…"> for each, with exactly these names:\n${Object.entries(req.acts).map(([name, what]) => `- "${name}": ${what}`).join('\n')}\nAn action swaps letters (<all in="…" out="…"/>), so give each part it changes a letter of its own, those not seen yet hidden="True" (an unlit lamp and its lit letter, with glow="True"; the empty shape of a board and the board). As it is made none is done: every lamp unlit, no board there. Not turned: what faces each side stays on that side at every seed.`,
  ]
    .filter(Boolean)
    .join('\n');
}

/** Why a run is not the thing asked with its measure (T834): it fills too little of its box, or nothing of it shines. */
function measureErrors(result: RunResult, palette: Record<string, PaletteEntry>, opts: CheckOptions): string[] {
  const g = result.grid;
  let x0 = g.X, x1 = -1, z1 = -1, y0 = g.Y, y1 = -1, glows = false;
  for (let i = 0; i < g.cells.length; i++) {
    const e = g.cells[i] ? palette[g.alphabet[g.cells[i]]] : undefined;
    if (!e?.color || e.hidden) continue;
    const x = i % g.X;
    const y = Math.floor(i / g.X) % g.Y, z = Math.floor(i / (g.X * g.Y));
    (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (z1 = Math.max(z1, z));
    if (z < 1.5 * TILE) (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
    if (e.glow) glows = true;
  }
  const out: string[] = [];
  if (opts.measured && x1 - x0 + 1 < MEASURE_FILL * g.X) out.push(`misura: largo ${Math.max(0, x1 - x0 + 1)} voxel su ${g.X} (almeno ${Math.ceil(MEASURE_FILL * g.X)}: riempie la sua scatola lungo x)`);
  if (opts.measured && z1 + 1 < MEASURE_FILL * g.Z) out.push(`misura: alto ${z1 + 1} voxel su ${g.Z} (almeno ${Math.ceil(MEASURE_FILL * g.Z)})`);
  if (opts.kerb && y1 - y0 + 1 > KERB_VOXELS) out.push(`cordolo: sotto i 30 voxel è profondo ${y1 - y0 + 1} voxel lungo y (al più ${KERB_VOXELS}: dietro passa la gente)`);
  if (opts.light && !glows) out.push('luce: fa luce di notte, e nessuna sua lettera ha glow="True"');
  return out;
}

/**
 * Why the actions a request asks for do not hold (T835): each there, ended, changing the finished model, no two leaving it the same (a signal that says go
 * to both ways says nothing), and none taking away what stood.
 */
function actsErrors(result: RunResult, model: MjxModel, names: readonly string[], seed: number): string[] {
  const out: string[] = [], seen = new Map<string, string>();
  const g = result.grid, pal = model.program.palette;
  const drawn = (cells: ArrayLike<number>, alphabet: readonly string[]) => {
    let n = 0;
    for (let i = 0; i < cells.length; i++) if (cells[i] && pal[alphabet[cells[i]]]?.color && !pal[alphabet[cells[i]]]?.hidden) n++;
    return n;
  };
  const before = drawn(g.cells, g.alphabet);
  for (const name of names) {
    const a = model.actions.find((x) => x.name === name);
    if (!a) {
      out.push(`azioni: manca <action name="${name}">`);
      continue;
    }
    const copy = { ...g, cells: new Uint8Array(g.cells), alphabet: [...g.alphabet], log: [] as number[], epoch: 0 };
    const res = act(copy, a, instanceSeed(seed), new StallWatch(a.program.program, { maxSteps: ACT_STEPS, deadline: ACT_MS }));
    if (!res.finished) out.push(`azione "${name}": non finisce`);
    else if (copy.cells.every((c, i) => c === g.cells[i])) out.push(`azione "${name}": non cambia niente nel modello finito`);
    else if (drawn(copy.cells, copy.alphabet) < before * 0.8) out.push(`azione "${name}": porta via parti del modello`);
    else {
      const print = String(hashStr(copy.cells.join(',')));
      const same = seen.get(print);
      if (same) out.push(`azioni "${same}" e "${name}": lasciano lo stesso modello`);
      seen.set(print, name);
    }
  }
  return out;
}

/** What an opening's request says (T725, ADR-0392): what the kernel does with it and checks. */
const OPENING_LINE = `An opening: the leaf of a door shut, filling its box from side to side (x the width of the opening, y its thickness, one or two voxels, z its height). The kernel brings it to every opening of its type and turns it open: L the leaf (it takes the colour of the building), G glass, F the frame and the edges, K brass, R iron. Seen from the front it covers ${Math.round(OPENING_FILL * 100)} % of its face at least, at ${OPENING_CHECK.seeds} seeds; the seed picks a detail.`;

/** What an arm's request says (T549, ADR-0280): the numbers the kernel checks; the section says how. */
const ARM_LINE = `An arm: from the middle of a tile (y=0) to its edge (y=Y-1, the front); the kernel turns one toward every neighbour of the same terrain. It runs with ${ARM_CHECK.seeds} seeds: the face at y=Y-1 the same at every seed and the same from x and from X-1-x, at most ${ARM_CHECK.triangles} triangles.`;

/** What a cover's request says (T546, ADR-0275): the numbers the kernel checks; the section says how. */
const COVER_LINE = `A cover: it runs with ${COVER_CHECK.seeds} seeds and thousands of instances share them. At every seed at most ${COVER_CHECK.triangles} triangles (a tuft is about 30-60 voxels), nothing floating, and the seeds other shapes.`;

/**
 * What the request says of a cellar (T417, ADR-0091 point 4): how deep it goes, where the soil is, the part that digs it and what is checked.
 * Only in the request that asks for one: the prompt of the structures does not grow.
 */
function cellarLine(req: SculptRequest, cls: AssetClass): string | undefined {
  const base = cellarOfRequest(cls, req.taglia, req.cellar);
  if (!base) return undefined;
  const vpt = densityFor(cls, req.taglia);
  return `It has a cellar under it: the box goes ${base} voxels (${(base / vpt).toFixed(2)} tiles) under the soil, which the kernel writes at z=${base}; z=0 to ${base - 1} are under the ground. Dig it with part-cellar: mark D under the whole floor of a room on the soil (45 × 25 voxels at least), away from the door and from the foot of the stair, then include part-cellar after the floors rise and before part-stair, and give D, V and k your colours. The cellar must hold: a body goes down to it from the door and reaches every floor there; else the building comes in without it.`;
}

/**
 * What the request says of the strata under the structure's lot (T479, ADR-0253): the layers from the soil down, with their colours and
 * notable features (aquifers, veins, roots), so the Architect matches cellar walls/floor (V, D in part-cellar) and foundations to the real
 * ground underneath. Only in requests that carry lot strata: the Architect's system prompt does not grow.
 */
function strataLine(req: SculptRequest, cls: AssetClass): string | undefined {
  if (!req.strata?.length || !['structure', 'building', 'monument'].includes(cls.id)) return undefined;
  const rows = [...req.strata].sort((a, b) => a.depth - b.depth);
  const runs: Array<{ from: number; to: number; row: LotStratum }> = [];
  const sameRow = (a: LotStratum, b: LotStratum) =>
    a.key === b.key && a.name === b.name && a.color === b.color && JSON.stringify(a.also ?? []) === JSON.stringify(b.also ?? []);
  for (const r of rows) {
    const prev = runs.at(-1);
    if (prev && prev.to === r.depth && sameRow(prev.row, r)) prev.to = r.depth + 1;
    else runs.push({ from: r.depth, to: r.depth + 1, row: r });
  }
  const fmt = (g: { from: number; to: number; row: LotStratum }) => {
    const r = g.row;
    const desc = r.description ? `, ${r.description}` : '';
    const also = r.also?.length ? ` + ${r.also.map((a) => `${a.name} (${a.color})`).join(', ')}` : '';
    return `${g.from}–${g.to} tiles ${r.name} (${r.color}${desc})${also}`;
  };
  const base = cellarOfRequest(cls, req.taglia, req.cellar);
  const guidance = base
    ? 'The cellar descends through these strata: match the colours and materials of its walls (V) and floor (D) in part-cellar to the stratum it is dug into (e.g. clay brick or packed earth in clay, hewn stone in bedrock, damp masonry near an aquifer), and rest its foundations on the bedrock layer.'
    : 'Rest the plinth and foundations naturally on this ground and its strata.';
  return `Strata under the lot (below the soil): ${runs.map(fmt).join('; ')}. ${guidance}`;
}

/** Whether a vessel at a size carries people (T440): from Medium up it has a deck reached from where one boards, and the helm on it. */
export const carriesPeople = (cls: AssetClass, taglia?: string): boolean => sizeRank(sizeOf(taglia)?.id ?? cls.taglia) >= sizeRank('medium');

/**
 * What a vessel's request says (T440): the body at its density, the waterline, what the kernel reads of the form (the areas) and what it
 * checks, with the numbers of its box. The prompt's «Vessels» says how; this says how much.
 */
function vesselLine(cls: AssetClass, taglia?: string): string {
  const vpt = densityFor(cls, taglia);
  const [, , Z] = boxOf(cls, taglia);
  const step = Math.round(0.2 * vpt);
  const head = Math.ceil(0.7 * vpt);
  const lines = [
    `A vessel: a tile is ${vpt} voxels, a person ${Math.ceil(1.5 * vpt)} tall, a step ${step}. The bow toward large y, the stern toward small y.`,
    `Write waterline="N" on the root: the N lowest layers (z=0 to N-1) are under the water, the kernel lays the hull that deep (1 to 40, less than ${Z}). The hull at z=N-1 must be closed (the sea does not get in) and at least ${VESSEL_LEAST.ratio} times as long (along y) as wide, its foremost eighth at most ${Math.round(VESSEL_LEAST.bow * 100)}% of its width (the bow narrows).`,
  ];
  if (carriesPeople(cls, taglia))
    lines.push(
      `Mark with area="boarding" the letter where one comes aboard (a gangway, a ladder, a step in the gap of the rail) and with area="helm" the helm (a wheel, a tiller), aft on the deck; area="hold" the floor of the hold, if it has one. The deck is dry (its floor at z=N or above), a step up or down at a time from the boarding (at most ${step} voxels), with ${head} voxels free over it; at least ${Math.round(VESSEL_LEAST.deckOverHull * 100)}% of it over the hull at the waterline; the helm within ${VESSEL_LEAST.helmReach} tiles of it. Sails and rigging above the head of whoever walks the deck.`,
    );
  return lines.join('\n');
}

/** Why a vessel's run is not one (T440): its waterline against the box, then the measures of `src/mj/vessel.ts`. */
function vesselNotes(xml: string, result: RunResult, palette: Record<string, PaletteEntry>, cls: AssetClass, taglia?: string): string[] {
  const waterline = waterlineOf(xml);
  if (waterline >= result.grid.Z) return [`nave: waterline="${waterline}" non lascia niente sopra l'acqua (la scatola è alta ${result.grid.Z})`];
  const vpt = densityFor(cls, taglia);
  return vesselErrors(measureVessel(result.grid, palette, vpt, waterline), vpt, carriesPeople(cls, taglia));
}

/**
 * What a railcar's request says (T770, ADR-0420): the body at its density, the height of the platforms, the gates and the numbers the kernel
 * checks (`railcarErrors`), in the box it is sculpted in. The prompt's «Railcars» says how; this says how much.
 */
function railcarLine(cls: AssetClass, taglia?: string, low = false): string {
  const vpt = densityFor(cls, taglia);
  const [X, Y, Z] = boxOf(cls, taglia);
  const step = Math.round(0.2 * vpt);
  const lines = [`A car on rails: a tile is ${vpt} voxels, a person ${Math.ceil(1.5 * vpt)} tall, a step ${step}. The bow toward large y; the box is all its track leaves it: never past ${X} × ${Y}.`];
  if (low) lines.push(`It runs in a gallery under the ground, its vault ${Z} voxels over the rails: the box is ${X} × ${Y} × ${Z}, write size="${X} ${Y} ${Z}" on the root. No roof, no post, no wire over the people: low sides, benches, rails to hold on to, all under z=${Z}; who rides it stands taller than it.`);
  if (carriesLine(cls, taglia))
    lines.push(
      `Fill at least ${Math.round(RAILCAR_LEAST.fill * 100)}% of the box along y and ${Math.ceil(2 * (RAILCAR_ROOM.half - SILL) * vpt - 1e-6)} voxels across: the next car of its train is coupled where the box ends, and the platforms begin ${Math.round((RAILCAR_ROOM.half - tilesOf(cls, taglia)[0] / 2) * vpt)} voxels past its sides. The floor people stand on covers z=0 to z=${step - 1} (its top ${step} voxels over the rails, the height of the platforms), the underframe and the wheels solid under it, no air down to z=0.`,
      `In the middle of each long side (x=0 and x=${X - 1}) a gate ${Math.ceil(0.6 * vpt)} voxels wide or more, a letter of its own from the floor up, which <action name="open"> turns into a hidden letter and <action name="close"> puts back: the kernel opens the gates at every stop. With them open, one walks in from both sides onto the floor. At least ${Math.ceil(RAILCAR_LEAST.deck * vpt * vpt)} columns of floor where the middle of a body stands (half a body, ${Math.ceil(0.22 * vpt)} voxels, off sides and benches), ${Math.ceil(RAILCAR_LEAST.head * vpt)} voxels free over it, at most ${Math.round(RAILCAR_LEAST.roof * 100)}% of it under a roof: the world is seen from above.`,
    );
  return lines.join('\n');
}

/**
 * What a land vehicle's request says (T833, ADR-0453): the body at its density, which way it goes, what fills its box, the place of who drives it and its controls, with the
 * numbers the kernel checks (`landcraftErrors`). The prompt's «Land vehicles» says how; this says how much.
 */
function landcraftLine(kind: LandKind): string {
  const { ride, tiles, hint } = LANDCRAFT[kind], L = LANDCRAFT_LEAST;
  const [X, Y, Z] = tiles.map((t) => Math.round(t * TILE));
  const v = (n: number) => Math.round(n * TILE);
  const lines = [
    `A vehicle that goes by land (${hint}): a tile is ${TILE} voxels, a person ${Math.ceil(1.5 * TILE)} tall standing, ${v(1.2)} over the seat they sit on. Its box is its true measure, ${tiles.join(' × ')} tiles: write size="${X} ${Y} ${Z}" on the root.`,
    `It goes toward large y: its front, its lights, its bar or its horse at large y, its tail at y=0, its wheels turning along y (each a disc in the plane y-z, thin along x), never across. It fills at least ${Math.round(L.long * 100)}% of the box along y and ${Math.round(L.wide[ride] * 100)}% across x, and stands on the ground (its wheels touch z=0).`,
  ];
  if (ride === 'afoot') lines.push(`Somebody walks behind it, at small y, and pushes: mark with area="helm" the letter of the two grips, at y=0 to ${v(0.3)}, ${v(0.8)} to ${v(1.05)} up, as far apart as two hands (${v(0.5)} to ${v(0.8)}), nothing between them; no seat.`);
  else if (ride === 'astride') lines.push(`One rides astride of it: mark with area="saddle" the letter of the top of the saddle, ${v(0.45)} to ${v(0.75)} up, narrow (at most ${v(0.45)} across), free over it; and with area="helm" the grips of the bar, before the saddle and within ${HELM_REACH} tiles of it, ${v(0.8)} to ${v(1.1)} up.`);
  else
    lines.push(
      `Who drives it sits ${ride === 'inside' ? 'inside, under the roof' : 'on a bench before its load or its cabin'}, looking at large y: mark with area="driver" the letter of the top of that seat, a flat patch about ${v(0.6)} × ${v(0.5)}, ${v(0.3)} to ${v(L.high)} up, with ${v(L.knees)} voxels empty before it for the legs and at least ${v(L.head)} free over it up to the roof (or the sky); with area="helm" the ${ride === 'inside' ? 'steering wheel' : 'reins or the lever'}, before the seat and within ${HELM_REACH} tiles of it.`,
      `Every other seat, a flat patch of the letter with area="seat"${ride === 'inside' ? ', with the same room over it; the roof on thin pillars, the windows of a letter with alpha="0.35": who is inside is seen from above and from the sides' : ''}.`,
    );
  return lines.join('\n');
}

/**
 * What a procedural structure's message says of the body at its size, and of the size that shares the program (as the bench says it, T154);
 * the parts that do not shrink and what a larger size must add (T338, ADR-0179).
 */
function bodyLine(cls: AssetClass, taglia?: string): string {
  const [own, next] = triedSizes(cls, taglia);
  const body = (t: SizeTier) => {
    const vpt = densityFor(cls, t);
    return `a tile is ${vpt} voxels, a step ${Math.round(0.2 * vpt)}, a person ${Math.ceil(1.5 * vpt)} tall`;
  };
  const area = (t: SizeTier) => tilesOf(cls, t).slice(0, 2).join(' × ');
  const p = partVoxels(densityFor(cls, own));
  const larger = sizeRank(next) > sizeRank(own);
  return [
    `Body: ${body(own)}; the area is ${area(own)} tiles.`,
    `Parts that never shrink, at every size: a door at least ${p.door.width} × ${p.door.height}, a room at least ${p.room.side} a side under a ceiling at least ${p.storey.clear} up, a lean-to at least ${p.shelter.clear} clear and ${p.shelter.depth} deep (${PARTS.room.side} tiles a room). Ground storey reached on foot from the door: at least ${HABITABLE.floor} tiles² of walkable floor, at least ${HABITABLE.side} tiles wide inside the walls (${HABITABLE.side * densityFor(cls, own)} voxels: ${Math.ceil((HABITABLE.side * densityFor(cls, own)) / 5)} cells of the plan), in every building one enters. Build what fits at their measure: if the whole building does not fit, build less of it, not a smaller one (a small fort is one tower with a wide base, a small farm a house with a lean-to and the hay behind).`,
    `The same program also serves the size ${next} (box ${boxOf(cls, next).join(' × ')}, ${area(next)} tiles, ${body(next)}): ${larger ? 'there it must contain more' : 'here it must contain more than there'}, another kind of part or a quarter more parts (an annex, a fence, fields, a wall, towers), not the same building bigger. It runs with ${STRUCTURE_SEEDS} seeds: each one is another building of the same kind.`,
  ].join('\n');
}

/** What a procedural program did, node by node (T179), where it fell or at its first seed: the second request carries it. `files` are those it includes. */
export function traceOf(c: Pick<Checked, 'xml' | 'failedAt' | 'base'>, cls: AssetClass, taglia?: string, files: MjxFiles = {}): string | undefined {
  try {
    return traceText(compileMjx(c.xml, { size: checkBox(cls, c.failedAt?.taglia ?? taglia, c.base), ...(c.base ? { base: c.base } : {}), ...(Object.keys(files).length ? { files } : {}) }), instanceSeed(c.failedAt?.seed ?? 1), { deadline: 8_000, tetto: 2500, forma: 'nodes' });
  } catch {
    return undefined;
  }
}

/** How wide a view in text is, in characters: at 100 voxels a character is 2 × 2 cells, at 200 it is 4 × 4. */
const VIEW_WIDTH = 50;

/**
 * What the Sculptor «sees» of a checked procedural program (T354, ADR-0183): the views of the seed shown (the one that fell, or the first)
 * with the cuts at every storey, the plans and heights of two other seeds beside it, and how much the seeds differ. Empty if nothing ran.
 */
export function textViews(c: Pick<Checked, 'model' | 'result' | 'others' | 'failedAt'>): string {
  if (!c.result || !c.model) return '';
  const pal = c.model.program.palette;
  const title = c.failedAt ? `Seed ${c.failedAt.seed} at ${c.failedAt.taglia}` : 'Seed 1';
  const parts = [viewsText(c.result.grid, pal, title, { width: VIEW_WIDTH, sections: sectionHeights(c.result.grid) })];
  for (const o of c.others ?? []) {
    const p = planView(o.result.grid, pal, { width: VIEW_WIDTH });
    parts.push(`### Seed ${o.seed}: plan and heights side by side\n\`\`\`\n${sideBySide(p.plan, p.heights)}\n\`\`\``);
  }
  const seeds = [c.result, ...(c.others ?? []).map((o) => o.result)];
  if (seeds.length > 1) {
    const d: number[] = [];
    seeds.forEach((a, i) => seeds.slice(i + 1).forEach((b) => d.push(planDistance(a.grid, b.grid, pal))));
    parts.push(`How much the plans of the seeds differ: ${(d.reduce((s, x) => s + x, 0) / d.length).toFixed(2)} (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).`);
  }
  return parts.join('\n');
}

/** What a structure's request says of its storeys in a universe that says them (T689, ADR-0365). */
const storeysLine = (s: { want?: number; max: number }): string =>
  `Storeys: ${s.want ?? 2} covered storeys reached on foot; the buildings of this world are low, never more than ${s.max} storeys (the check counts them and refuses more).`;

/**
 * Why a house of a small lot is not one a body enters (T685, ADR-0369), or nothing: less than `SMALL_STOREY` tiles² of covered floor of its own
 * (`enteredFloor`) reached on foot from the front of its box, through the door the action `open` takes away. The barrel capsules of astra had
 * the hatch shut and the deck a voxel over the ground: no camera cut, nothing inside, the bunks of their places on the street.
 */
export function enteredErrors(result: RunResult, palette: Record<string, PaletteEntry>, vpt: number, actions: MjxModel['actions'], seed: number, who = 'una casa di un lotto piccolo'): string[] {
  const area = enteredFloor(walkIn(result.grid, palette, vpt, 0, actions, seed, { jumps: false }), palette, vpt);
  if (area >= SMALL_STOREY) return [];
  return [`dentro: ${area.toFixed(1).replace('.', ',')} caselle² di pavimento coperto dove si entra, ${who} ne vuole almeno ${SMALL_STOREY}: la porta aperta (o tolta dall'azione open) con la soglia a filo del pavimento, il pavimento pieno fino al fondo della scatola, il tetto sopra`];
}

/** The storeys a structure under the Large has (T718, ADR-0377): one, and its roof; its box holds no more. */
export const MEDIUM_STOREYS = 1;

/**
 * Why a structure under the Large (the Medium from the metre, T718, ADR-0377, with the parts of T676a) is not one a body enters and lives in,
 * or nothing: the storeys reached on foot from the door (`MEDIUM_STOREYS`, its roof over it: two storeys in the box of 4 tiles are the toy
 * houses of the miniatures of T675), the door the action `open` takes away and the clear height of its storey at their least measures
 * (`partErrors`), the least habitable floor (`habitableErrors`), every room of it reached from the door, and the floor of the model itself, solid
 * from the bottom of the box (`enteredErrors`: where the world cuts the camera and puts what goes inside, never a deck over a gap).
 */
export function mediumErrors(result: RunResult, palette: Record<string, PaletteEntry>, vpt: number, actions: MjxModel['actions'], seed: number): string[] {
  const walk = walkIn(result.grid, palette, vpt, 0, actions, seed);
  const parts = habitablePartsOf(walk, vpt, partVoxels(vpt).storey.clear, 0);
  const out: string[] = [];
  if (!parts.storeys.length) out.push(`piani: nessuno raggiunto dalla porta (serve ${MEDIUM_STOREYS}, col suo tetto: la porta aperta sulla stanza, la soglia a filo del pavimento)`);
  else if (parts.storeys.length > MEDIUM_STOREYS) out.push(`piani: ${parts.storeys.length} (una struttura Media ha un piano solo e il suo tetto: la scatola di ${Math.round(result.grid.Z / vpt)} caselle non ne tiene di più, e due piani lì dentro sono una casa in miniatura)`);
  out.push(...partErrors(parts, vpt));
  out.push(...habitableErrors(habitableFloor(walk, vpt, 0), vpt));
  out.push(...closedRoomErrors(roomsReached(walk, vpt, 0).rooms));
  if (!out.length) out.push(...enteredErrors(result, palette, vpt, actions, seed, 'un edificio in cui si entra'));
  return out;
}

/**
 * What the request of a Medium structure says (T718, ADR-0377): the one-room house from the metre at its density, one storey and its roof, and
 * the measures the checks want (`mediumErrors`), in the box it is sculpted in.
 */
function mediumLine(cls: AssetClass, taglia?: string): string {
  const vpt = densityFor(cls, taglia);
  const p = partVoxels(vpt);
  const [X, Y, Z] = boxOf(cls, taglia);
  const body = Math.ceil((HABITABLE.side + 0.25) * vpt);
  return [
    `A one-room building from the metre: a tile is ${vpt} voxels (about a metre), a step ${Math.round(0.2 * vpt)}, a person ${Math.ceil(1.5 * vpt)} tall; the box is ${X} × ${Y} × ${Z} (${tilesOf(cls, taglia).join(' × ')} tiles). One storey and its roof: the box holds no more, and a second storey reached on foot (a loft, an upper floor) is refused.`,
    `The door at the front (large y) at least ${p.door.width} × ${p.door.height}, its leaf a letter the action open takes away, its threshold level with the floor; the storey at least ${p.storey.clear} clear from the floor to its ceiling. On the ground storey, reached on foot from the door and under the roof, at least ${HABITABLE.floor} tiles² of walkable floor at least ${HABITABLE.side} tiles wide inside the walls (room for the wanderer, a bed, a table and a chest): the body of the building takes the box (at least about ${body} × ${body} voxels), walls of one or two voxels, the floor solid from the bottom of the box, every room reached from the door.`,
  ].join('\n');
}

/** What a dwelling's request says of its floor (T413, ADR-0213): the same at every size, measured as the check does. */
const DWELLING_LINE = `It is a dwelling (see «What fits»): the house takes most of the area, not a cottage in a garden. At least ${DWELLING.floor} tiles² of covered floor where a body stands (its centre, half a body off every wall) on the ground storey and on another storey, the ground storey in ${DWELLING.groundRooms} rooms or more of at least ${String(DWELLING.room)} tiles² each (the hall and a room) divided by an inner wall with a door: about 75 × 65 voxels inside the outer walls at every size, two storeys.`;

/** What the request of a `building` says (T719, TM3): built landscape nobody enters, no door nor interior. */
const BUILDING_LINE = 'Built landscape nobody enters (well, fountain, kiosk, kiln, pump, wayside shrine): no door, no open action, no interior room.';

/**
 * What the request of a structure says of merlons and arrow slits (T434): a fortification may wear them (its parts are listed), any other
 * does not, and is told what crowns its flat tops instead. The fort of the prompt measures richness, never form (ADR-0210).
 */
const FORTIFIED_LINE = 'It is a fortification: merlons (part-battlements) and arrow slits (part-slits) belong to it.';
const UNFORTIFIED_LINE = 'It is not a fortification: no merlons, no arrow slits, nothing of a fort; its flat tops end in a cornice, a solid parapet, a railing, a skylight or a dome, as its world builds them.';

/** What each measure of the checks means, for who reads only the reason (T354): the key is how the reason begins. */
const MEANINGS: Array<[RegExp, string]> = [
  [/^piani:/, 'the covered storeys a body reaches on foot from the front of the box, through the door the action open takes away, climbing stairs in line'],
  [/^stanza:/, 'the largest square of covered floor where a body stands (the body counted), under a ceiling at least a storey up'],
  [/^piano:/, 'the clear height from a floor to its ceiling where a body stands'],
  [/^porta:/, 'the leaf the action open takes away: its width and its height'],
  [/^pavimento:/, 'the covered ground-storey floor a body walks on reached on foot from the front through the open door (body half-width included) and its inner width across the walls, in tiles² and tiles'],
  [/^varietà:/, 'what the larger size contains against the smaller: the kinds of parts (letters with a piece of 8 voxels or more) and the pieces'],
  [/^riempie/, 'the share of the box that is full'],
  [/^il programma non finisce/, 'the time at the largest size: every growth needs steps'],
  [/^(non tocca terra|il corpo principale galleggia|pezzi staccati)/, 'everything must rest on the bottom and be attached to the main body'],
  [/^troppo basso/, 'the height of the top against the box of the class'],
  [/^impronta:/, 'the box of the visible voxels seen from above against the box of the class: a house of a small lot is drawn at the measure of its lot'],
  [/^casa:/, 'a dwelling: the covered floor of each storey where the centre of a body stands (half a body off every wall), cut into rooms where a passage is narrower than 0.4 tiles (a door in a wall cuts), in tiles² (a tile is 16 × 16 voxels)'],
  [/^dentro:/, 'a building one enters (a house of a small lot, a Medium structure): the covered floor reached on foot from the front of the box through its door, on the floor of the model itself (solid from the bottom of the box, not a deck over a gap), in tiles²'],
  [/^cantina:/, 'the cellar under the ground: something there, every floor down there reached from the ground storey, a body going down to it on foot from the door'],
];

/** A reason of the checks with what it measures, where the measure is not plain. */
export function withMeaning(error: string): string {
  const bare = error.replace(/^taglia [^,]+, seme \d+: /, '');
  const m = MEANINGS.find(([re]) => re.test(bare));
  return m ? `${error} — ${m[1]}` : error;
}

/** The two requests of a procedural structure (T354, ADR-0183): the composition first, then the whole program. */
export const BLOCKS = {
  plan: 'Block 1 of 2: the composition. Begin with a few comment lines (the parts of this concept, their letters, where each goes relative to the others, what the seeds change, what fits at each size), then write the root, the first map and level A only: the plan on the coarse grid, no second map. Give every plan letter a <color> with a name. XML only.',
  whole: 'Block 2 of 2: the whole program. First correct the composition if the plans say so (the concept, the variety between the seeds, the box, the road to the edge, what the larger size holds). Then add the second map with a block for every plan letter, the heights (the columns, the strip of the stair, the slabs) and the full scale (the doors, the parts included, windows, roofs, cleaning, the colours, the actions). Answer with the whole program.',
};

/** A program that is only a plan (T354): a `map` to a coarser grid without the one that comes back to the box. The answer to the first block. */
export const isPlanOnly = (xml: string): boolean => hasMapIn(xml) && !mapsBackToBox(xml);

/**
 * What the game makes of a plan (the first block, T354): the plan runs with three seeds at the structure's size and with the first seed at
 * the next, and the plans come back in text (the coarse grid as it is, every letter shown). The soil of the plan is its ground: a plan on a
 * coarser grid has no voxels of the finished model to count the soil in. `error` says what did not run.
 */
export function planBlock(xml: string, cls: AssetClass, taglia?: string, files: MjxFiles = {}): { text: string; error?: string } {
  const [own, next] = triedSizes(cls, taglia);
  const src = withoutSize(xml).replace(/\ssoil="/, ' ground="');
  const parts: string[] = [];
  const errors: string[] = [];
  const grids: Array<{ grid: RunResult['grid']; pal: Record<string, PaletteEntry> }> = [];
  for (const [t, seed] of [[own, 1], [own, 2], [own, 3], [next, 1]] as Array<[SizeTier, number]>) {
    try {
      const model = compileMjx(src, { size: boxOf(cls, t), ...(Object.keys(files).length ? { files } : {}) });
      const watch = new StallWatch(model.program.program, { maxSteps: MODEL_STEPS, deadline: 8_000 });
      const r = runMjx(model, instanceSeed(seed), { deadline: 8_000, ceilings: WORLD_NODE_LIMITS, watch });
      if (!r.finished) errors.push(`${t}, seed ${seed}: ${unfinished('the plan does not finish in 8 seconds', r, watch, model, 'every growth needs steps')}`);
      const pal = model.program.palette;
      if (t === own) grids.push({ grid: r.grid, pal });
      parts.push(viewsText(r.grid, pal, `${t}, seed ${seed}`, { width: VIEW_WIDTH, hidden: true }));
    } catch (e) {
      errors.push(`${t}, seed ${seed}: ${e instanceof Mj3Error ? e.message : (e as Error).message}`);
      break;
    }
  }
  if (grids.length > 1) {
    const d: number[] = [];
    grids.forEach((a, i) => grids.slice(i + 1).forEach((b) => d.push(planDistance(a.grid, b.grid, a.pal))));
    parts.push(`How much the plans of the seeds differ: ${(d.reduce((s, x) => s + x, 0) / d.length).toFixed(2)} (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).`);
  }
  const error = errors.length ? errors.join('; ') : undefined;
  return { text: [...(error ? [`It does not run: ${error}`] : []), ...parts].join('\n'), ...(error ? { error } : {}) };
}

export function modelFor(req: SculptRequest, cls: AssetClass, m: SculptorAiModels, today = new Date().toISOString().slice(0, 10)): string {
  const cat = categoryOf(cls);
  if (cat === 'structure' && req.taglia && RARE_SIZES.includes(req.taglia) && (!m.importanteFino || today < m.importanteFino)) return m.important;
  return m[cat];
}

export async function judge(c: Council, req: SculptRequest, cls: AssetClass, checked: Checked, artist: string): Promise<Critique | undefined> {
  try {
    const raw = await c.ask<Partial<Critique>>('artist', 'model.judge', `${describe(req, cls)}\nThe image shows the model from four sides (front, right, back, left), as it looks in the world: flat bands of light and a dark outline where the part changes. Judge it, also by how its parts read as outlines, and by the style guide: ${JUDGE_STYLE}${req.ornaments?.length ? JUDGE_SIGNS : ''}.`, CRITIQUE_SCHEMA, {
      images: [views(checked)],
      model: artist,
      temperature: 0.3,
      data: { request: req },
    });
    return critiqueOf(raw);
  } catch (e) {
    c.say('artist', 'errore', `non riesce a guardare «${req.nome}»: ${(e as Error).message}`, undefined, 'model.judge');
    return undefined;
  }
}

/** What a building that passes its checks lacks of the signs it was asked (T836, `signsLacking`), at the seeds it was run with, and why its second seed does not hold; nothing of the local models, whose houses are the seed's. */
function lackingSigns(c: Council, req: SculptRequest, cls: AssetClass, k: Checked): string[] {
  if (!req.ornaments?.length || c.ai.name === 'offline' || !k.model || !k.result) return [];
  const palette = k.model.program.palette;
  const runs = [k.result, ...(k.others ?? []).map((o) => o.result)].map((r) => ({ grid: r.grid, palette, ...(r.unused ? { unused: r.unused } : {}) }));
  // The other houses of its street: a seed that does not pass keeps the program at one house everywhere (`seedsHeld`).
  const street = procedural(cls, req.taglia) ? [] : (k.others ?? []).flatMap((o) => (o.error ? [`al seme ${o.seed}, un'altra casa della stessa via: ${o.error}`] : []));
  return [...street, ...signsLacking(req.ornaments, runs, densityFor(cls, req.taglia), k.xml, Object.fromEntries(req.ornaments.flatMap((o) => (o.part ? [[o.part, c.files[`models/${o.part}.xml`]]] : []))))];
}

/**
 * One program that passes the kernel's checks, or the last error. `previous` turns the request into a
 * revision (the program, the photographs, the Artist's words).
 */
async function write(c: Council, req: SculptRequest, cls: AssetClass, model: string, previous?: { checked: Checked; critique: Critique }, retries = 2): Promise<{ checked?: Checked; calls: number; error?: string; by?: string }> {
  let by: string | undefined;
  const proc = procedural(cls, req.taglia);
  // The trade's prompt (T468, ADR-0239): the core first (the architect its own), then, after the principles, the «Lingua» and the style guide,
  // its section and the examples, each a stable part of its own that the cache serves.
  const specialty = specialtyOf(cls, req);
  const role = sculptorRole(c.files, specialty);
  const section = sculptorSection(c.files, specialty);
  // The procedural prompt composes from the concept: the library's programs of sole boxes would teach the opposite (T156).
  const examples = proc ? [] : examplesFor(c.files, { ...req, classe: cls.id });
  // What a procedural program did (the trace), and what the Sculptor «sees» of it (the views in text, T354): in every request that sends one back.
  const seen = (k: Checked) => {
    if (!proc) return '';
    const v = textViews(k);
    const t = traceOf(k, cls, req.taglia, filesOf(k.xml, c.files));
    return `${v ? `\nWhat the game made of it, in text:\n${v}` : ''}${t ? `\nHere is what the program did when the game ran it, node by node:\n${t}` : ''}`;
  };
  // Then MarkovJunior's of the trade (T536), which never changes, before the library's, which change when a better model comes.
  const system = [section, originalExamples(c.files, specialty), examples.length ? `## Examples (programs of the library)\n${examples.join('\n\n')}` : ''];
  let prompt = describe(req, cls);
  const resources = libraryResources(c.files);
  if (resources.length) prompt += `\n\nFiles of models/ the program may read (wfc tileset or sample, convchain sample, rules with file/fin/fout):\n${resources.join('\n')}`;
  // The parts of the trade (ADR-0182, ADR-0241), with their contracts: a structure includes the parts one lives in instead of writing them
  // (T354); every other trade the parts of its own, where the thing has one (T471: the windows, the leaves and lids, the wheel).
  const parts = partResources(c.files, specialty, fortifiedOf(req), req.ornaments?.flatMap((o) => o.part ?? []) ?? []);
  if (parts.length)
    prompt += proc
      ? `\n\nParts of the seed the program includes with <import file="…"/> (each says what it reads and writes; never use S nor #90-#97):\n${parts.join('\n')}`
      : `\n\n${TRADE_PARTS}\n${parts.join('\n')}`;
  // The parts of the world of the trade (T472, ADR-0243), in what MAX_PARTS leaves: a world without them asks as before.
  const own = worldPartResources(c.files, specialty, MAX_PARTS - parts.length);
  if (own.length) prompt += `\n\n${WORLD_PARTS_LINE}\n${own.join('\n')}`;
  const images: string[] = [];
  if (req.previous) prompt += `\n\nIts current program:\n${req.previous}\n${req.desiderio ? `What is wished: ${req.desiderio}\n` : ''}Redo it: answer with the whole program.`;
  if (previous) {
    prompt += `\n\nYour program:\n${previous.checked.xml}\nThe attached image shows it from four sides. The Artist gave it ${previous.critique.score}/10.\nProblems: ${previous.critique.problems.join('; ') || '—'}\nAdvice: ${previous.critique.advice.join('; ') || '—'}${previous.checked.warning ? `\nThe kernel notes: ${previous.checked.warning}` : ''}${seen(previous.checked)}\nImprove it: answer with the whole program.`;
    images.push(views(previous.checked));
  }
  const call = async (p: string) => {
    const raw = await c.write('sculptor', 'model.sculpt', p, { role, system, images, model, temperature: 0.7, specialty, onAnswered: (m) => (by = m), data: { request: req, classe: cls.id, example: proc ? MOCK_STRUCTURE_PROGRAM : examples[0], ...(req.worn ? { worn: req.worn } : {}) } });
    return extractXml(raw);
  };
  let calls = 0;
  let first: string | undefined;
  // A structure written in blocks (T354, ADR-0183): the composition on the coarse plan first, shown back as the plans of three seeds and
  // of the next size; then the whole program. An answer that already maps back to the box is the whole program: it is checked as such.
  if (proc && !previous && !req.previous) {
    calls++;
    const plan = await call(`${prompt}\n\n## ${BLOCKS.plan}`);
    if (isPlanOnly(plan)) {
      const made = planBlock(plan, cls, req.taglia, filesOf(plan, c.files));
      calls++;
      first = await call(`${prompt}\n\n## Your program so far\n${plan}\n\n## What the game made of it\n${made.text}\n\n## ${BLOCKS.whole}`);
    } else first = plan;
  }
  let last: Checked | undefined;
  // The first that passed the checks without the signs of its world (T836): it comes in if no later one is better.
  let held: Checked | undefined;
  for (let i = 0; i <= retries; i++) {
    let xml: string;
    if (i === 0 && first !== undefined) xml = first;
    else {
      calls++;
      xml = await call(i === 0 ? prompt : `${prompt}\n\nThe program you wrote:\n${last!.xml.slice(0, proc ? 24_000 : 6000)}\nIt does not pass: ${proc ? withMeaning(last!.error!) : last!.error}${seen(last!)}\nFix it and answer with the whole program.`);
    }
    last = checkProgram(xml, cls, req.taglia, filesOf(xml, c.files), { dwelling: dwellingOf(req), ...(req.cellar ? { cellar: req.cellar } : {}), ...(req.storeys ? { storeys: req.storeys.max } : {}), ...(req.tiles ? { measured: true } : {}), ...(req.light ? { light: true } : {}), ...(req.kerb ? { kerb: true } : {}), ...(req.acts ? { acts: Object.keys(req.acts) } : {}) });
    if (!last.error) {
      const signs = i < retries ? lackingSigns(c, req, cls, last) : [];
      if (signs.length) {
        held ??= last;
        last = { ...last, error: signs.join('; ') };
        c.say('kernel', 'scarta', `«${req.nome}»: ${last.error!.slice(0, 160)}`, 'sculptor', 'model.sculpt');
        continue;
      }
      // The variance between seeds (T537): said, and in the revision's request if there is one; it comes in all the same.
      if (last.warning) c.say('kernel', 'info', `«${req.nome}»: ${last.warning.slice(0, 160)}`, 'sculptor', 'model.sculpt');
      return { checked: last, calls, ...(by ? { by } : {}) };
    }
    c.say('kernel', 'scarta', `«${req.nome}»: ${last.error.slice(0, 160)}`, 'sculptor', 'model.sculpt');
  }
  if (held) return { checked: held, calls, ...(by ? { by } : {}) };
  // A structure whose cellar does not hold comes in without it (ADR-0091 point 3): the same program, nothing under the ground, if it passes so.
  if (last?.cellarOnly) {
    const without = checkProgram(last.xml, cls, req.taglia, filesOf(last.xml, c.files), { dwelling: dwellingOf(req), ...(req.storeys ? { storeys: req.storeys.max } : {}) });
    if (!without.error) {
      c.say('kernel', 'scarta', `«${req.nome}»: la cantina non regge, entra senza`, 'sculptor', 'model.sculpt');
      return { checked: { ...without, cellarless: true }, calls, ...(by ? { by } : {}) };
    }
  }
  return { calls, error: last?.error };
}

/**
 * Sculpts a model: the program (with its box written in), who wrote it, the Artist's vote. Undefined
 * if no program passed the checks (the entity keeps the generic model of its class).
 */
/**
 * `plan` (T45b, `sculptPlan` of the coefficient of revisions): how many programs for the simple things, whether a
 * figure is revised, whether the Artist judges at all (without, the first program that passes is the model).
 */
export async function sculpt(c: Council, req: SculptRequest, m: SculptorAiModels = DEFAULT_SCULPTORS, plan = { semplici: 2, revisione: true, giudizio: true }): Promise<SculptResult | undefined> {
  const cls = classFor(req);
  // The signs of its world (T836), here once for every way a building is asked: the Sculptor reads them, and the Artist who judges it.
  if (cls.id === 'structure' && !req.ornaments) req = { ...req, ornaments: ornamentsFor(ornamentsOf(c.files), { id: req.id, dwelling: dwellingOf(req), large: procedural(cls, req.taglia) }) };
  const model = modelFor(req, cls, m);
  const cat = categoryOf(cls);
  c.say('sculptor', 'propone', `«${req.nome}» (${cls.name}, ${SPECIALTY_NAMES[specialtyOf(cls, req)]}, ${model})`, undefined, 'model.sculpt');
  let calls = 0;
  const candidates: Array<{ checked: Checked; critique?: Critique; by?: string }> = [];
  // Simple things: two independent programs. Figures and structures: one, and a revision if needed.
  for (let n = 0; n < (cat === 'simple' && !req.previous ? plan.semplici : 1); n++) {
    const w = await write(c, req, cls, model);
    calls += w.calls;
    if (w.checked) candidates.push({ checked: w.checked, critique: plan.giudizio ? await judge(c, req, cls, w.checked, m.artist) : undefined, by: w.by });
  }
  if (plan.revisione && cat !== 'simple' && candidates[0]?.critique && candidates[0].critique.score < 7) {
    const w = await write(c, req, cls, model, { checked: candidates[0].checked, critique: candidates[0].critique }, 1);
    calls += w.calls;
    if (w.checked) candidates.push({ checked: w.checked, critique: await judge(c, req, cls, w.checked, m.artist), by: w.by });
  }
  if (!candidates.length) {
    c.say('sculptor', 'errore', `«${req.nome}»: nessun programma valido`, undefined, 'model.sculpt');
    return undefined;
  }
  // The Artist's vote decides; at the same vote the program whose seeds vary (T537).
  const rank = (k: (typeof candidates)[number]) => (k.critique?.score ?? -1) * 2 + (k.checked.warning ? 0 : 1);
  const best = candidates.reduce((a, b) => (rank(b) > rank(a) ? b : a));
  const score = best.critique?.score;
  const by = best.by ?? model;
  // A procedural structure keeps no box of its own: every size that shares it runs it in its own (ADR-0160).
  const place = (x: string) => (procedural(cls, req.taglia) ? withoutSize(x) : withSize(x, boxOf(cls, req.taglia)));
  if (best.critique) c.say('artist', score !== undefined && score >= 7 ? 'approva' : 'obietta', `«${req.nome}»: ${score}/10${best.critique.problems.length ? ` — ${best.critique.problems[0]}` : ''}`, 'sculptor', 'model.judge');
  const xml = `<!-- ${req.nome}: sculpted by ${by} (step 9)${score !== undefined ? `, the Artist's vote ${score}/10` : ''} -->\n${place(best.checked.xml.replace(/^\s*<!--[\s\S]*?-->\s*/, ''))}\n`;
  // Its cellar (T417): the request's, unless the program came in without it.
  const cellar = cellarOfRequest(cls, req.taglia, req.cellar) && !best.checked.cellarless ? req.cellar : undefined;
  const seeds = seedsHeld(xml, cls, req, c.files, best.checked);
  return { xml, model, by, score, calls, ...(cellar ? { cellar } : {}), ...(seeds ? { seeds } : {}) };
}

// Actions as rules (ADR-0044): what the wanderer does to an entity that changes its shape (it opens, cracks,
// lights up) becomes an `<action>` of the entity's program, written by the Sculptor and tried by the kernel
// on the finished model; the whole kind learns it.

export interface ActionRequest {
  /** The entity and its program (`models/<id>.xml`). */
  nome: string;
  xml: string;
  classe: string;
  /** Name of the action in the program, and its menu label. */
  azione: string;
  etichetta: string;
  /** What the wanderer wrote, and how the Narrator says the look changes. */
  testo: string;
  cambia: string;
  /** The size of the model, if not its class's own (its entry in the library): with the class it says whose trade the model is (T468). */
  taglia?: SizeTier;
}

export interface ActionLetter {
  lettera: string;
  nome?: string;
  colore?: string;
  /** The letter gives light (`glow`): an action that lights or puts out swaps it with another. */
  luce?: boolean;
  voxel: number;
}

/** The program's own box, or its class's (as the library runs it). */
const boxFor = (xml: string, cls: AssetClass): { size?: Vec3 } => (/<(?!!)[a-z]+\b[^>]*\ssize="/i.test(xml) ? {} : { size: boxOf(cls) });

/** What a program compiles with: its box, and the files it reads (`filesOf`: a part it includes, T472), if any. */
const compileOptions = (xml: string, cls: AssetClass, files: MjxFiles) => ({ ...boxFor(xml, cls), ...(Object.keys(files).length ? { files } : {}) });

/** The letters of the finished model, the drawn ones with how many voxels they colour: what an action rewrites. `files` are those it reads. */
export function actionLetters(xml: string, cls: AssetClass, files: MjxFiles = {}): { background: string; letters: ActionLetter[] } {
  const model = compileMjx(xml, compileOptions(xml, cls, files));
  const g = runMjx(model, instanceSeed(1), { deadline: 8_000 }).grid;
  const counts = new Map<number, number>();
  for (const c of g.cells) counts.set(c, (counts.get(c) ?? 0) + 1);
  const pal = model.program.palette;
  const letters = g.alphabet
    // As the program writes them (`#12`, T342): the Sculptor writes the action with these.
    .map((ch, code) => ({ air: ch === '.', lettera: symbolName(ch), nome: pal[ch]?.name, colore: pal[ch]?.color, hidden: pal[ch]?.hidden, ...(pal[ch]?.glow ? { luce: true } : {}), voxel: counts.get(code) ?? 0 }))
    .filter((l) => !l.air && l.colore && !l.hidden && l.voxel > 0)
    .sort((a, b) => b.voxel - a.voxel)
    .map(({ hidden: _, air: __, ...l }) => l);
  return { background: symbolName(model.background), letters };
}

/** The `<action>` in an answer, named as the kernel wants it. */
export function extractAction(raw: string, name: string, label: string): string | undefined {
  const m = /<action\b[^>]*>[\s\S]*?<\/action>/.exec(extractXml(raw));
  if (!m) return undefined;
  const attr = (v: string) => v.replace(/[<>&"]/g, '');
  return m[0].replace(/^<action\b[^>]*>/, `<action name="${attr(name)}" label="${attr(label)}">`);
}

/**
 * The kernel's checks on a new action: the program with it compiles; on the finished model the action
 * finishes, changes something, and does not empty it (at least half of what is drawn stays drawn).
 * Returns the program with the action beside the root, or the reason. `files` are those the program reads (a part it includes, T472).
 */
export function checkAction(xml: string, clip: string, name: string, cls: AssetClass, files: MjxFiles = {}): { xml?: string; error?: string } {
  if ([...xml.matchAll(/<action\s[^>]*name="([^"]*)"/g)].some((m) => m[1] === name)) return { error: `il modello ha già un'azione "${name}"` };
  const full = `${xml.trimEnd()}\n${clip.trim()}\n`;
  try {
    const model = compileMjx(full, compileOptions(full, cls, files));
    const a = model.actions.find((x) => x.name === name);
    if (!a) return { error: `manca <action name="${name}">` };
    const watch = new StallWatch(model.program.program, { maxSteps: MODEL_STEPS, deadline: 8_000 });
    const r = runMjx(model, instanceSeed(1), { deadline: 8_000, watch });
    if (!r.finished) return { error: unfinished('il modello non finisce più in 8 secondi', r, watch, model, 'ogni crescita deve avere steps') };
    const g = r.grid;
    const pal = model.program.palette;
    const drawn = (cells: Uint8Array, alphabet: string[]) => cells.reduce((n, c) => n + (alphabet[c] !== '.' && pal[alphabet[c]]?.color && !pal[alphabet[c]]?.hidden ? 1 : 0), 0);
    const before = new Uint8Array(g.cells);
    const beforeDrawn = drawn(before, g.alphabet);
    const seen = new StallWatch(a.program.program, { maxSteps: ACT_STEPS, deadline: ACT_MS });
    const res = act(g, a, 1, seen);
    if (!res.finished) return { error: unfinished("l'azione non finisce", res, seen, { program: a.program, background: model.background }, 'ogni regola che si ripete deve avere steps, o cambiare lettere che poi non trova più') };
    let changed = 0;
    for (let i = 0; i < before.length; i++) if (before[i] !== g.cells[i]) changed++;
    if (!changed) return { error: "l'azione non cambia niente: le lettere in \"in\" devono esserci nel modello finito (sono quelle dell'elenco)" };
    const afterDrawn = drawn(g.cells, g.alphabet);
    if (afterDrawn < beforeDrawn * 0.5) return { error: `l'azione svuota il modello (restano ${afterDrawn} voxel su ${beforeDrawn}): deve cambiarne una parte, non cancellarlo` };
    return { xml: full };
  } catch (e) {
    return { error: e instanceof Mj3Error ? e.message : `errore: ${(e as Error).message}` };
  }
}

/** The Sculptor writes an action for a model; undefined if none passes the kernel's checks. */
export async function sculptAction(c: Council, req: ActionRequest, model: string, retries = 2): Promise<{ xml: string; calls: number } | undefined> {
  const cls = classOf(req.classe) ?? classOf('object')!;
  // A model that includes a part reads it (T472): of the seed or of the world, from the universe's models/.
  const files = filesOf(req.xml, c.files);
  let info: ReturnType<typeof actionLetters>;
  try {
    info = actionLetters(req.xml, cls, files);
  } catch {
    return undefined;
  }
  const letters = info.letters.map((l) => `${l.lettera} (${l.nome ?? 'no name'}, #${l.colore?.replace('#', '')}, ${l.voxel} voxels${l.luce ? ', glowing' : ''})`).join(', ');
  const prompt = [
    `The wanderer, in front of «${req.nome}», does: «${req.testo}». The Council decided that its look changes like this: ${req.cambia}.`,
    `Write ONE rule <action name="${req.azione}" label="${req.etichetta}">nodes</action> for the program below: the nodes run once on the finished model and change it (like the door that opens: <action name="open" label="Apri la porta"><all><rule in="O" out="h"/></all></action>).`,
    `Use ONLY the letters of the finished model (the empty cell is ${info.background}): ${letters}. Change a part of the model, do not empty it; put steps on the rules that could repeat forever. It will hold for all the things of this kind.`,
    `The program:\n${req.xml.slice(0, 8000)}`,
    'Answer with the <action> only.',
  ].join('\n\n');
  let last: { clip?: string; error?: string } = {};
  let calls = 0;
  // The core of the actions and the section of the model's trade (T468): its letters and its conventions, not its whole craft.
  const role = sculptorRole(c.files, 'actions');
  const section = sculptorSection(c.files, 'actions', specialtyOf(cls, { ...(req.taglia ? { taglia: req.taglia } : {}) }));
  for (let i = 0; i <= retries; i++) {
    const p = i === 0 ? prompt : `${prompt}\n\nYou wrote:\n${last.clip ?? '(nothing)'}\nIt does not pass: ${last.error}\nFix it and answer with the <action> only.`;
    calls++;
    const raw = await c.write('sculptor', 'model.action', p, { role, system: [section], model, temperature: 0.4, specialty: 'actions', data: { request: req, background: info.background, letters: info.letters } });
    const clip = extractAction(raw, req.azione, req.etichetta);
    const checked = clip ? checkAction(req.xml, clip, req.azione, cls, files) : { error: 'manca <action>…</action>' };
    if (checked.xml) return { xml: checked.xml, calls };
    last = { clip: clip ?? raw.slice(0, 400), error: checked.error };
    c.say('kernel', 'scarta', `azione «${req.etichetta}» di «${req.nome}»: ${checked.error?.slice(0, 160)}`, 'sculptor', 'model.action');
  }
  return undefined;
}
