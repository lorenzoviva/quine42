// What leaves the server of a universe, and to whom: pure functions on its files, light on purpose (the store on the dev
// server imports them, without the kernel). `playerFiles` is what a player's client draws and walks with (T41); `publicFiles`
// is what anyone who is not the master may read over HTTP (T120, ADR-0102). Both are lists of what goes, not of what stays (T130, ADR-0109).

import { ATLAS_FILE } from '../kernel/atlas';
import { CARDS_FILE } from '../kernel/cards';
import { RELIEF_PATH } from '../kernel/relief';
import type { FileMap } from '../kernel/types';
import { PER_WANDERER } from '../kernel/wanderers';
import { glanceOf } from '../kernel/glance';
import { internalEffect, internalFields } from '../kernel/internalNames';
import { languageOf, type WorldLanguage } from '../kernel/language';
import { PROPS_FILE } from '../kernel/worldprops';
import type { FileChanges } from './protocol';

/** What a client reads of `universe.json`. Not `ai` (budgets, models, providers), not the theme's path, not the heritage. */
// `nature` (T437, ADR-0224) and `hydro` (T706, ADR-0373): the client walks, swims, reads its waters and draws the sky with them.
const UNIVERSE_FIELDS = ['name', 'kernel', 'kernels', 'seed', 'circleRadius', 'chunkSize', 'relief', 'nature', 'hydro'];
// `expenses` (T372, ADR-0188): whoever enters reads who pays for the match before entering.
const GAME_FIELDS = ['mode', 'death', 'pvp', 'freeActionsBetweenPlayers', 'master', 'expenses'];
/** What the lobby and the site's pages show of `ai`, and what the hourly estimate reads (`publicFiles` only). Not `provider`, `agents`, `thinking`, `timeout`. */
const LOBBY_AI_FIELDS = ['textModel', 'sculptors', 'sculptorTier', 'engineerTier', 'coefficients', 'minimums', 'maxText', 'maxForges', 'maxPacks', 'maxCast', 'maxModels', 'maxPieces', 'placesPerMinute', 'newStructuresPerHour', 'newContentsPerHour', 'thinking', 'actor'];

/**
 * What a client reads of a manifest. An entity in the world reaches it from the server (form, body, menu: `ENTITY_PARTS`), so
 * what spawns it is not here: `spawn`, `interaction`, `container`, `inventory`, `loot`, `layouts`, `fragments`, `drops`; nor what only the
 * Council reads: `persona`, `lore`, `context`, `prompts`, `origin`; nor `cases`. A field added to `Manifest` stays home until it is
 * named here. `description` is of what is no thing of the world (a system, the terrain): of a thing, of somebody goes what one sees (`seen`, T838).
 * `card` is on the list because anyone may read it (`publicFiles`, ADR-0102). `ui` is whole: it is the panel drawn.
 * `takeable` (T292): the client's menu offers «Prendi», and makes the item of a thing carried, with its name and look.
 * `aim` (T783): the client says where its wanderer points only while a module that reads it is in their hands, before them or at their helm.
 * `coverByName` (T600): the master's switch of the cover by the name (ADR-0275), on the terrains' manifest; the client scatters the cover itself.
 */
const MANIFEST_FIELDS = ['id', 'name', 'kind', 'version', 'description', 'order', 'physics', 'tags', 'item', 'roof', 'ui', 'card', 'takeable', 'coverByName', 'aim'];
/**
 * What a client reads of a module of complexes (T592, ADR-0297): the structural set, its massings and its typologies, with their programs
 * (`bricks/`, `massings/`), as the models of `models/`: a client weaves the complexes it draws and walks, as it runs every model.
 */
// The set of the underground too (T612, ADR-0314: `under`, its programs in `under/`; the massings' programs of the underground are in
// `massings/`): the client weaves the underground of the complexes it draws, and walks into it.
// The kinds of unit and the programs of the storeys too (T724, ADR-0386: `units`, `plans`, their programs in `plans/`): the inside of every
// building is its plan's, so a client that weaves a complex lays its plan out as the server does.
const COMPLEX_FIELDS = ['bricks', 'massings', 'typologies', 'quarters', 'under', 'units', 'plans'];
/**
 * What a client reads of the universe's premises of a module of complexes (T754): the shares of the storeys (`storeyShares`, ADR-0365), which
 * the weaving reads (`storeySharesFor`): without them a client's complexes would not be the server's. The other premises are the bounds the
 * Council's proofs measure, and `underPremises` is read only by the proofs too: they stay home.
 */
const PREMISE_FIELDS = ['storeyShares'];
const COMPLEX_PROGRAM = /^modules\/[^/]+\/(?:bricks|massings|under|plans)\/[a-z0-9][a-z0-9-]{0,39}\.xml$/;
/** What a client reads of a vehicle (T442): what it moves on and how fast; the client stands on its deck, carries it on and makes its menu with it. */
const VEHICLE_FIELDS = ['medium', 'kind', 'speed', 'accel', 'turn', 'draught'];
/** What a client reads of a rung ladder (T610, ADR-0305): how high it reaches; the client finds the face it leans on and makes its menu with it. */
const LADDER_FIELDS = ['reach'];
/**
 * What a client reads of the furniture of the world (T778, ADR-0443, `FURNISHING_FIELDS` of settingsdata.ts): the words that name a kind, the
 * rooms that must have it and what one does on it (T832: its menu says «Siediti»), and what every function of a room takes. The rooms of the
 * complexes it weaves are furnished by them as the server's are; what is asked of the Forge, the vehicles of the settings and the themes stay home.
 */
const FURNITURE_FIELDS = ['words', 'essential', 'used', 'once', 'seat'];
const ROOM_FIELDS = ['use', 'zone', 'things', 'count'];
const WHOLE_SHOWN = ['furniture', 'rooms'];
/**
 * What a client reads of the outdoor things of the universe (T834, `world/props.json`): it weaves the complexes they stand in, and says what each is
 * under the cursor. What the Sculptor is told of their look stays home; the lists the seed starts from the client has with its own kernel.
 */
const PROP_FIELDS = ['key', 'name', 'description', 'class', 'places', 'tiles', 'weight', 'tall', 'light', 'spot'];
/** Only for the modules that make up the client's own wanderer and carpet: the others' entities come from the server. */
const OWN_FIELDS = ['components', 'singleton', 'persist'];
const APPEARANCE_FIELDS = ['glyph', 'color', 'model', 'class', 'size'];
const ITEM_FIELDS = ['id', 'name', 'category', 'weight', 'stack', 'tags', 'glyph', 'color', 'model', 'equippable', 'effects', 'container', 'module', 'bonus', 'slot', 'card'];
// How a body crosses a tile (T437, ADR-0224): the client predicts its own wanderer's steps, and draws who swims. What the wind takes from it
// (T551, ADR-0294): the client draws the particles itself, from the wind's coarse view. How its ground looks (T600), as every client draws it
// itself: the grain (ADR-0267), the cover (ADR-0269), the inset (ADR-0271), the line (ADR-0280); and the cut (ADR-0284) only because a terrain
// that digs takes no inset by its name: the earth it moves comes from the server (`ChunkView.ramps`), the client never digs.
const TILE_FIELDS = ['name', 'color', 'solid', 'speed', 'description', 'layer', 'indoor', 'model', 'cross', 'depth', 'fatigue', 'air', 'windborne', 'grain', 'cover', 'inset', 'align', 'cut'];
/** What a client reads of the money of the world (T855, ADR-0463): what everybody there knows. */
const CURRENCY_FIELDS = ['unit', 'one', 'barter'];
const COIN_FIELDS = ['item', 'value', 'purse'];
const RECIPE_FIELDS = ['id', 'name', 'inputs', 'tools', 'output', 'card'];
const RUNE_FIELDS = ['name', 'glyph', 'color', 'element', 'description', 'card'];
const SPELL_FIELDS = ['name', 'description', 'cost', 'card'];
const LAYOUT_FIELDS = ['name', 'description', 'card'];
/** What a client reads of a region of the atlas (T375), with what one sees arriving there (`seen`): not its description (T838), not whether the master declared it nor what it does to the places inside it; the island it names (T441). */
const REGION_FIELDS = ['id', 'name', 'environment', 'center', 'radius', 'island'];
/** What a client reads of a named river or lake of the atlas (T706, ADR-0373): public geography, any other field stays home. */
const WATER_FIELDS = ['id', 'name', 'kind', 'band', 'sheet', 'center', 'places', 'spring', 'mouth', 'end', 'terminal', 'dry', 'frozen'];

/** The fields of an object that are named here. */
function only(o: unknown, keys: string[]): Record<string, unknown> {
  const from = o && typeof o === 'object' ? (o as Record<string, unknown>) : {};
  return Object.fromEntries(keys.filter((k) => from[k] !== undefined).map((k) => [k, from[k]]));
}

/** A JSON object, or undefined if the text is not one. */
function parsed(text: string | undefined): Record<string, unknown> | undefined {
  if (text === undefined) return undefined;
  try {
    const v = JSON.parse(text);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : undefined;
  } catch {
    return undefined;
  }
}

type Fields = Record<string, unknown>;
/**
 * What one sees of a person, a thing or a region (T838, ADR-0458): the only text of them a client gets. Their description is the Council's and stays
 * home, and with nothing written what goes is what the local rule takes from it.
 */
const seen = (o: Fields, lang: WorldLanguage): Fields => {
  const glance = glanceOf(o, lang);
  return glance ? { glance } : {};
};
const eachOf = (list: unknown, fn: (e: Fields) => unknown) => (Array.isArray(list) ? list.map((e) => fn(e ?? {})) : undefined);
const eachValue = (o: unknown, fn: (e: Fields) => unknown) => (o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fn((v ?? {}) as Fields)])) : undefined);

/** An action of a menu: its label, and which effects it has (the inventory shows its button then), never what they say; of a posture (T832) which one, so that the menu does not say it twice. */
function actionShown(a: Fields): Fields {
  return { ...only(a, ['id', 'label', 'requires']), ...(Array.isArray(a.effects) ? { effects: a.effects.map((e) => only(internalEffect(e) as Fields, ['type', 'posture'])) } : {}) };
}

function withActions(o: Fields, fields: string[]): Fields {
  const actions = eachOf(o.actions, actionShown);
  return { ...only(o, fields), ...(actions ? { actions } : {}) };
}

function manifestShown(m: Fields, logic: boolean, lang: WorldLanguage): Fields {
  // A thing or somebody of the world: what one sees of it. Of a system, of the terrain, of the data the description says what the module is.
  const { description, ...shown } = only(m, MANIFEST_FIELDS);
  const thing = m.kind === 'entity' || m.kind === 'item';
  const own = m.kind === 'player' || PER_WANDERER.has(String(m.id));
  const parts: Array<[string, unknown]> = [
    ['logic', logic ? m.logic : undefined],
    ['appearance', m.appearance === undefined ? undefined : only(m.appearance, APPEARANCE_FIELDS)],
    ['actions', eachOf(m.actions, actionShown)],
    ['items', eachOf(m.items, (it) => ({ ...withActions(it, ITEM_FIELDS), ...seen(it, lang) }))],
    // What one pays with (T855): the bag says what a coin is worth.
    ['currency', m.currency === undefined ? undefined : { ...only(m.currency, CURRENCY_FIELDS), ...((m.currency as Fields)?.coins !== undefined ? { coins: eachOf((m.currency as Fields).coins, (c) => only(c, COIN_FIELDS)) } : {}) }],
    ['tiles', eachValue(m.tiles, (t) => withActions(t, TILE_FIELDS))],
    ['recipes', eachOf(m.recipes, (r) => only(r, RECIPE_FIELDS))],
    ['runes', eachValue(m.runes, (r) => only(r, RUNE_FIELDS))],
    ['spells', eachValue(m.spells, (s) => only(s, SPELL_FIELDS))],
    ['furniture', eachValue(m.furniture, (k) => only(k, FURNITURE_FIELDS))],
    ['rooms', eachValue(m.rooms, (r) => only(r, ROOM_FIELDS))],
    // Which of the two are the universe's own, whole (T823): without it a client would add the seed's to them, and furnish other rooms.
    ['whole', Array.isArray(m.whole) ? WHOLE_SHOWN.filter((f) => (m.whole as unknown[]).includes(f)) : undefined],
    ['vehicle', m.vehicle === undefined ? undefined : only(m.vehicle, VEHICLE_FIELDS)],
    ['ladder', m.ladder === true ? true : m.ladder === undefined ? undefined : only(m.ladder, LADDER_FIELDS)],
  ];
  return { ...shown, ...(thing ? seen(m, lang) : description !== undefined ? { description } : {}), ...(own ? only(m, OWN_FIELDS) : {}), ...(m.kind === 'data' && m.bricks !== undefined ? complexShown(m) : {}), ...Object.fromEntries(parts.filter(([, v]) => v !== undefined)) };
}

/** What a client reads of a module of complexes: the named fields, and of the premises only those the weaving reads (none, nothing). */
function complexShown(m: Fields): Fields {
  const premises = only(m.premises, PREMISE_FIELDS);
  return { ...only(m, COMPLEX_FIELDS), ...(Object.keys(premises).length ? { premises } : {}) };
}

/** The settings a client reads, with these fields of `ai` if any. A file that cannot be read says nothing. */
function configShown(text: string | undefined, fields: string[], aiFields: string[] = []): string | undefined {
  const raw = parsed(text);
  if (!raw) return undefined;
  const ai = only(raw.ai, aiFields);
  return JSON.stringify({ ...only(raw, fields), ...(raw.game !== undefined ? { game: only(raw.game, GAME_FIELDS) } : {}), ...(Object.keys(ai).length ? { ai } : {}) }, null, 2) + '\n';
}

/** Whether a file outside the modules and the settings is one a player's client has, as it is. */
const shownWhole = (path: string) => path === RELIEF_PATH || path.startsWith('models/');

/**
 * The atlas a player's client gets (T375): every region with the fields named above, but not the regions the master holds (`kind: held`, a valley
 * they will write later: their plan, not the world's yet). Unreadable, nothing.
 */
function atlasShown(text: string | undefined, lang: WorldLanguage): string | undefined {
  const read = parsed(text);
  if (!read) return undefined;
  // An atlas of the contract 0.3 (`regioni`, `centro`) reads internal, as the kernel reads it.
  const raw = internalFields('atlas', read) as { regions?: unknown; waters?: unknown };
  const list: Fields[] = Array.isArray(raw.regions) ? raw.regions.filter((r): r is Fields => !!r && typeof r === 'object') : [];
  const regions = list.filter((r) => !(r.master && r.kind === 'held')).map((r) => ({ ...only(r, REGION_FIELDS), ...seen(r, lang) }));
  const waterList: Fields[] = Array.isArray(raw.waters) ? raw.waters.filter((w): w is Fields => !!w && typeof w === 'object') : [];
  const waters = waterList.map((w) => only(w, WATER_FIELDS));
  return JSON.stringify(waters.length ? { regions, waters } : { regions }, null, 2) + '\n';
}

/** The folders of the data modules with a structural set (T592): only their programs go to the client. */
function complexDirs(files: FileMap): Set<string> {
  const out = new Set<string>();
  for (const [path, text] of Object.entries(files)) {
    if (!/^modules\/[^/]+\/manifest\.json$/.test(path)) continue;
    const m = parsed(text);
    if (m && m.kind === 'data' && m.bricks !== undefined) out.add(path.slice(0, -'manifest.json'.length));
  }
  return out;
}

/**
 * The files a player's client gets (T41, T130): what it draws and walks with. Of `universe.json` and of the modules' manifests
 * only the fields named above; the models, the relief and the atlas; the code only of the systems the client runs itself
 * (`PER_WANDERER`). Prompts, the bible, the rules, the people and their memories, the plots, the graph, the cards, the costs and
 * the other wanderers stay on the server: they are the studio's, the master's.
 */
export function playerFiles(files: FileMap, lang: WorldLanguage = languageOf(files)): FileMap {
  const out: FileMap = {};
  let complexes: Set<string> | undefined;
  for (const [path, text] of Object.entries(files)) {
    if (shownWhole(path)) out[path] = text;
    if (path === ATLAS_FILE) {
      const shown = atlasShown(text, lang);
      if (shown !== undefined) out[path] = shown;
    }
    if (path === PROPS_FILE) {
      const shown = cutDown(text, 'props', PROP_FIELDS);
      if (shown !== undefined) out[path] = shown;
    }
    if (path === 'universe.json') {
      const shown = configShown(text, UNIVERSE_FIELDS);
      if (shown !== undefined) out[path] = shown;
    }
    // The programs of a module of complexes (T592): look, as the models are.
    if (COMPLEX_PROGRAM.test(path) && (complexes ??= complexDirs(files)).has(/^modules\/[^/]+\//.exec(path)![0])) out[path] = text;
    if (!/^modules\/[^/]+\/manifest\.json$/.test(path)) continue;
    // Unreadable: it is the server's fault, and its text may be anything. The client goes without that module.
    const m = parsed(text);
    // A library (T789) is code the modules call where they run: nothing of it is a client's.
    if (!m || m.kind === 'library') continue;
    const dir = path.slice(0, -'manifest.json'.length);
    const logic = typeof m.logic === 'string' && PER_WANDERER.has(String(m.id)) && files[dir + m.logic] !== undefined;
    if (logic) out[dir + m.logic] = files[dir + m.logic];
    out[path] = JSON.stringify(manifestShown(m, logic, lang), null, 2) + '\n';
  }
  return out;
}

/**
 * What a player's client gets of the files that changed (T42b), as `playerFiles` gives them: a module goes again whole (its
 * manifest without code, its code only for `PER_WANDERER`), a file gone goes as null if it is one a client would have.
 */
export function playerChanges(files: FileMap, changed: string[]): FileChanges {
  const dirOf = (p: string) => /^modules\/[^/]+\//.exec(p)?.[0];
  const dirs = new Set<string>();
  const subset: FileMap = {};
  for (const p of changed) {
    const d = dirOf(p);
    if (d) dirs.add(d);
    else if (files[p] !== undefined) subset[p] = files[p];
  }
  for (const [p, v] of Object.entries(files)) if (dirs.has(dirOf(p) ?? '')) subset[p] = v;
  const out: FileChanges = { ...playerFiles(subset, languageOf(files)) };
  for (const p of changed) if (files[p] === undefined && (dirOf(p) || p === 'universe.json' || p === ATLAS_FILE || p === PROPS_FILE || shownWhole(p))) out[p] = null;
  return out;
}

/** A list inside a JSON file, each entry cut down to these fields; undefined if the file is not there or not readable. */
function cutDown(text: string | undefined, list: string, keys: string[]): string | undefined {
  if (text === undefined) return undefined;
  try {
    const entries = JSON.parse(text)?.[list];
    return JSON.stringify({ [list]: (Array.isArray(entries) ? entries : []).map((e) => only(e, keys)) });
  } catch {
    return undefined;
  }
}

/**
 * What anyone who is not the master may read of a universe over HTTP: what a player's client gets, and what the site's pages
 * and the lobby show of it. The cards with who holds them and what they are called, an individual's trade but not their story or
 * memories, a plot's title but not its steps, the world's one-line concept, an environment's name but not its program, of `ai`
 * what the lobby shows. No code, no prompts, no balances, no ledgers.
 */
export function publicFiles(files: FileMap): FileMap {
  const out = playerFiles(files);
  const config = configShown(files['universe.json'], [...UNIVERSE_FIELDS, 'heritage'], LOBBY_AI_FIELDS);
  if (config !== undefined) out['universe.json'] = config;
  for (const path of Object.keys(out)) {
    if (!path.endsWith('/manifest.json')) continue;
    const layouts = eachValue(parsed(files[path])?.layouts, (l) => only(l, LAYOUT_FIELDS));
    if (layouts) out[path] = JSON.stringify({ ...JSON.parse(out[path]), layouts }, null, 2) + '\n';
  }
  if (files[CARDS_FILE] !== undefined) out[CARDS_FILE] = files[CARDS_FILE];
  const cut: Array<[string, string | undefined]> = [
    ['world/people.json', cutDown(files['world/people.json'], 'people', ['name', 'kind', 'origin', 'job', 'card'])],
    ['world/plots.json', cutDown(files['world/plots.json'], 'plots', ['id', 'title', 'card'])],
    ['world/rules.json', cutDown(files['world/rules.json'], 'rules', ['key', 'text', 'card'])],
  ];
  for (const [path, text] of cut) if (text !== undefined) out[path] = text;
  if (files['world/bible.json'] !== undefined) {
    try {
      out['world/bible.json'] = JSON.stringify(only(JSON.parse(files['world/bible.json']), ['concept', 'theme']));
    } catch {
      /* unreadable: nothing to say of the world */
    }
  }
  return out;
}
