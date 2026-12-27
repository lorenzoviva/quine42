// The outdoor things of a universe (T834, ADR-0450; the author's 26/12: «ogni universo deve avere i propri»): what stands on the flat roofs, in
// the yards, in the gardens, along the lanes and the streets of its towns. Until here one list in the kernel served every world (a well, a
// wash-house, a cart, the laundry), so a city of the nineties had the wells of a village. Now the list is the universe's: the Council writes it at
// the Genesis from the bible and the style guide of that world (`genesis.style`) and keeps it in `world/props.json`; a world born before asks for
// its own once, with the deferred generation (`library.props`), and while one plays the library may add to it.
//
// The seed keeps a list to start from for every theme (`Manifest.props` of `world.settings`): the example in the request, and what a universe
// without a list of its own has (the local models, an answer wrong twice). Nothing goes from one universe to another.
//
// A thing of the list says what it is called, what one reads of it, how the Sculptor makes it, where it stands, how many tiles it measures, how
// often it is drawn. The kinds of a structural set (`BRICK_PROPS`, bricks.ts) only say that there is a place there: what stands in it is this list's
// (complexprops.ts), and so is what the streets of the nets may have. Pure: the values, the reasons why a list does not hold, the reading.

import seedManifest from '../../universe/modules/world.settings/manifest.json';
import { reservedName } from './paths';
import { THEME_SETTINGS, themeOfText, WORLD_THEMES } from './themes';
import type { FileMap } from './types';

/** Where a thing stands, as the tags of a brick say it (`propPlace`): a flat roof, a yard, a garden, a lane, a street. */
export const PROP_PLACES = ['roof', 'yard', 'garden', 'lane', 'street'] as const;
export type PropPlace = (typeof PROP_PLACES)[number];

/** The classes of the library a thing may be sculpted in (what the Sculptor's request says): nobody walks in one, nobody rides one. */
export const PROP_CLASSES = ['furniture', 'monument', 'object', 'tree', 'bush', 'building'] as const;
export type PropClass = (typeof PROP_CLASSES)[number];

/**
 * The spots of a street a thing of the list may be made for (T835, ADR-0456; the spots of the nets, netspots.ts): what stands there does something the
 * kernel makes work, whatever it looks like. The rest of what the list puts along the streets is furniture (`road.furniture`), a lamp what gives light.
 *
 * - `road.sign`: it carries the names of the streets at their corners, of a line, of a shop (without one, the seed's sign);
 * - `road.signpost`: it says what is where, and its boards point there (`signposts.ts`; without one, the seed's);
 * - `road.signal`: it says who goes at a crossing and who waits, and changes by itself: only in a world whose list has one;
 * - `metro.sign`: the tall sign over the mouth of an underground railway (without one, the seed's).
 */
export const PROP_SPOTS = ['road.sign', 'road.signpost', 'road.signal', 'metro.sign'] as const;
export type PropSpot = (typeof PROP_SPOTS)[number];

/** How large what a street reads of such a thing is, for the Sculptor (T835): it is read from the carriageway. */
export const SPOT_READ: Readonly<Partial<Record<PropSpot, string>>> = {
  'road.signpost': 'It is read from across the street: each board at least 9 voxels long toward its way, 6 tall and 2 thick, over 30 voxels of height, in a colour well apart from the post.',
  'road.signal': 'It is read from across the street: its head at least 10 voxels wide on every side, each lamp at least 4 × 4 voxels of its face, the three of a face well apart.',
};

/** What the program of a thing made for one of those spots does by itself: the actions the kernel shows it with (`FormComp.show`), and what each is. */
export const SPOT_ACTS: Readonly<Partial<Record<PropSpot, Readonly<Record<string, string>>>>> = {
  'road.signpost': {
    north: 'a board pointing toward y=0 appears',
    east: 'a board pointing toward large x appears',
    south: 'a board pointing toward large y appears',
    west: 'a board pointing toward x=0 appears',
  },
  'road.signal': {
    'go-x': 'the lamps on the two faces x=0 and large x say go, those on the faces y=0 and large y say stop',
    'wait-x': 'the lamps on the faces x=0 and large x say that it is about to change, the others say stop',
    'go-y': 'the lamps on the faces y=0 and large y say go, those on the faces x=0 and large x say stop',
    'wait-y': 'the lamps on the faces y=0 and large y say that it is about to change, the others say stop',
  },
};

/** An outdoor thing of a universe. */
export interface WorldProp {
  /** Its own name, in English: its model says it (`propModelId`). */
  key: string;
  /** What it is called, in the language of the world. */
  name: string;
  /** What one reads of it under the cursor, in the language of the world: one sentence, as who lives there would say it. */
  description: string;
  /** What it looks like, for the Sculptor (English); never shown. */
  look: string;
  class: PropClass;
  places: PropPlace[];
  /** How many tiles it measures: its width (the long side), its depth, its height. Never made smaller than that. */
  tiles: [number, number, number];
  /** How often it is drawn among those of its place, 1 to 5 (1 where it says none). */
  weight?: number;
  /** Only on the roof of a tall building. */
  tall?: true;
  /** It gives light at night: its model has letters that glow. */
  light?: true;
  /** The spot of a street it is made for (`PROP_SPOTS`): it stands there and nowhere else, one of its kind in a world. */
  spot?: PropSpot;
}

/** The list of a universe, in its library. */
export const PROPS_FILE = 'world/props.json';

/**
 * The ceilings of a list: each thing is a model to sculpt, so at most twenty, those of the streets among them. The measures are what a bay of a
 * complex and two in a row hold (complexprops.ts), a way beside them: three tiles long, one deep, three high, by halves; one and a half deep only what
 * one goes under (a crown, a pergola), from two tiles up; on a roof no higher than one and a half (nothing of the grid may stand over the last terrace).
 * What is made for a spot of a street (`spot`) is over the twenty, one for each at most, and stands on one tile; the sign of a mouth is seen from afar (`mouth`).
 */
export const PROPS_LIMITS = { most: 20, least: 8, eachPlace: 2, name: 40, description: 200, look: 300, width: 3, depth: 1.5, solid: 1, over: 2, height: 3, roof: 1.5, weight: 5, mouth: 5 } as const;

/** The key of the list of a theme written by hand (as `OWN_RIDES`). */
export const OWN_PROPS = 'own';

const KEY = /^[a-z][a-z0-9-]{1,23}$/;
const CONTROL = /[\u0000-\u001f\u007f<>]/;
const MAX_REASONS = 12;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const goodText = (v: unknown, max: number): v is string => typeof v === 'string' && !!v.trim() && v.length <= max && !CONTROL.test(v);
const half = (v: unknown, max: number): v is number => typeof v === 'number' && Number.isInteger(v * 2) && v >= 0.5 && v <= max;

/** Why a thing of a list does not hold (`at`, how the reason names it). */
function propErrors(p: unknown, at: string): string[] {
  if (!isObj(p)) return [`${at}: { "key", "name", "description", "look", "class", "places", "tiles" }`];
  const L = PROPS_LIMITS;
  const out: string[] = [];
  if (typeof p.key !== 'string' || !KEY.test(p.key) || reservedName(p.key)) out.push(`${at}.key: un nome semplice in inglese (minuscole, cifre e trattini, 2-24)`);
  if (!goodText(p.name, L.name)) out.push(`${at}.name: da 1 a ${L.name} caratteri`);
  if (!goodText(p.description, L.description)) out.push(`${at}.description: da 1 a ${L.description} caratteri`);
  if (!goodText(p.look, L.look)) out.push(`${at}.look: da 1 a ${L.look} caratteri`);
  if (!(PROP_CLASSES as readonly unknown[]).includes(p.class)) out.push(`${at}.class: una tra ${PROP_CLASSES.join(', ')}`);
  const places = Array.isArray(p.places) ? p.places : [];
  if (!places.length || new Set(places).size !== places.length || !places.every((x) => (PROP_PLACES as readonly unknown[]).includes(x))) out.push(`${at}.places: uno o più tra ${PROP_PLACES.join(', ')}, uno per volta`);
  const spot = (PROP_SPOTS as readonly unknown[]).includes(p.spot) ? (p.spot as PropSpot) : undefined;
  if (p.spot !== undefined && !spot) out.push(`${at}.spot: uno tra ${PROP_SPOTS.join(', ')}, o niente`);
  if (spot && (places.length !== 1 || places[0] !== 'street')) out.push(`${at}.places: ciò che è fatto per un posto della strada («${spot}») sta solo in "street"`);
  const t = p.tiles;
  const tall = spot === 'metro.sign' ? L.mouth : L.height;
  if (spot && SPOT_ACTS[spot] && Array.isArray(t) && (t[0] !== 1 || t[1] !== 1)) out.push(`${at}.tiles: ciò che parla a ogni strada prende la sua casella intera (1 × 1)`);
  if (spot && Array.isArray(t) && (t[0] > 1 || t[1] > 1)) out.push(`${at}.tiles: ciò che è fatto per un posto della strada sta in una casella`);
  if (!Array.isArray(t) || t.length !== 3 || !half(t[0], L.width) || !half(t[1], L.depth) || !half(t[2], tall) || t[1] > t[0]) out.push(`${at}.tiles: [larghezza, profondità, altezza] in caselle, a mezzi: al più ${L.width} × ${L.depth} × ${tall}, la larghezza è il lato lungo`);
  else if (t[1] > L.solid && t[2] < L.over) out.push(`${at}.tiles: più profondo di ${L.solid} casella solo ciò sotto cui si passa (una chioma, un pergolato), alto almeno ${L.over}`);
  else if (places.includes('roof') && t[2] > L.roof) out.push(`${at}.tiles: su un tetto al più ${L.roof} caselle di altezza (o togli "roof" dai suoi posti)`);
  if (p.weight !== undefined && (!Number.isInteger(p.weight) || (p.weight as number) < 1 || (p.weight as number) > L.weight)) out.push(`${at}.weight: intero da 1 a ${L.weight}`);
  for (const f of ['tall', 'light'] as const) if (p[f] !== undefined && p[f] !== true) out.push(`${at}.${f}: true, o niente`);
  return out;
}

/** The things of a list, whatever wraps it: the file's object, the answer's array. */
const listOf = (raw: unknown): unknown => (isObj(raw) ? raw.props : raw);

/**
 * Why a list does not hold (rule 2): every thing well said, each once, within the ceilings, and enough of them where the world's places are
 * (`needs`: every place of its complexes and its streets has `eachPlace` things at least; none said, any list of things that hold).
 */
export function worldPropsErrors(raw: unknown, needs: readonly PropPlace[] = []): string[] {
  const L = PROPS_LIMITS;
  const list = listOf(raw);
  if (!Array.isArray(list)) return ['props: una lista di cose'];
  const out: string[] = [];
  // What is made for a spot of the streets is counted apart: one of each, whatever else the world has.
  const plain = list.filter((p) => !isObj(p) || p.spot === undefined).length;
  if (plain > L.most) out.push(`props: al più ${L.most} cose (sono ${plain}): ognuna è un modello da scolpire`);
  if (needs.length && plain < L.least) out.push(`props: almeno ${L.least} cose (sono ${plain})`);
  const seen = new Set<string>(), spots = new Set<unknown>();
  list.slice(0, L.most * 2).forEach((p, i) => {
    if (isObj(p) && p.spot !== undefined) {
      if (spots.has(p.spot)) out.push(`props: per il posto «${String(p.spot).slice(0, 40)}» una cosa sola`);
      spots.add(p.spot);
    }
    const key = isObj(p) && typeof p.key === 'string' ? p.key : '';
    out.push(...propErrors(p, key ? `props.${key.slice(0, 40)}` : `props[${i}]`));
    if (key && seen.has(key)) out.push(`props.${key.slice(0, 40)}: due volte`);
    seen.add(key);
  });
  // Said only of a list whose things hold: the places of a thing that does not are nothing yet.
  if (!out.length)
    for (const place of needs) {
      const n = (list as WorldProp[]).filter((p) => !p.spot && p.places.includes(place)).length;
      if (n < L.eachPlace) out.push(`props: per il posto "${place}" almeno ${L.eachPlace} cose (sono ${n})`);
    }
  return out.slice(0, MAX_REASONS);
}

/** Why these are no lists by theme (`Manifest.props` of `world.settings`): the id of a theme, or `own`, → its things. */
export function propsByThemeErrors(raw: unknown): string[] {
  if (!isObj(raw)) return ['props: deve essere un oggetto (tema → lista)'];
  const out: string[] = [];
  const themes = Object.keys(raw);
  if (!themes.length || themes.length > 32) out.push(`props: da 1 a 32 temi (sono ${themes.length})`);
  for (const id of themes.slice(0, 32)) {
    if (!/^[a-z][a-z0-9-]{1,31}$/.test(id) || reservedName(id)) out.push(`props: id non valido «${id.slice(0, 40)}»`);
    else out.push(...worldPropsErrors(raw[id]).map((e) => e.replace(/^props/, `props.${id}`)));
    if (out.length >= MAX_REASONS) break;
  }
  return out.slice(0, MAX_REASONS);
}

/** A thing as the library keeps it: its fields and nothing else, in one order. */
export function plainProp(p: WorldProp): WorldProp {
  return {
    key: p.key,
    name: p.name.trim(),
    description: p.description.trim(),
    look: p.look.trim(),
    class: p.class,
    places: PROP_PLACES.filter((x) => p.places.includes(x)),
    tiles: [p.tiles[0], p.tiles[1], p.tiles[2]],
    ...(p.weight !== undefined && p.weight !== 1 ? { weight: p.weight } : {}),
    ...(p.tall ? { tall: true as const } : {}),
    ...(p.light ? { light: true as const } : {}),
    ...(p.spot ? { spot: p.spot } : {}),
  };
}

/** The file of a universe's list: the same text on every machine. */
export const writeWorldProps = (list: readonly WorldProp[]): string => JSON.stringify({ props: list.map(plainProp) }, null, 1) + '\n';

/** Why the file of the list is written badly (the validator's). */
export function worldPropsFileErrors(text: string): string[] {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    return [`${PROPS_FILE}: JSON non valido (${(e as Error).message})`];
  }
  if (!isObj(raw)) return [`${PROPS_FILE}: { "props": [ … ] }`];
  return worldPropsErrors(raw).map((e) => `${PROPS_FILE}: ${e}`);
}

// ---------------------------------------------------------------- the seed's lists, and what a universe has

/** What the bundled seed starts from, by the id of the theme: whatever universe is there (a list of its own is its file's). */
export const SEED_PROPS: Readonly<Record<string, readonly WorldProp[]>> = (seedManifest as unknown as { props: Record<string, WorldProp[]> }).props;

/** The seed's list for a theme by its id; a theme it does not have (one written by hand) takes the one of no age. */
export const startingProps = (theme: string | undefined): readonly WorldProp[] => (theme !== undefined && Object.hasOwn(SEED_PROPS, theme) ? SEED_PROPS[theme] : SEED_PROPS[OWN_PROPS]);

/** The theme whose sets a setting is of (`THEME_SETTINGS`), if one is. */
const themeOfSetting = (setting: string): string | undefined => Object.entries(THEME_SETTINGS).find(([, s]) => s === setting)?.[0];

const known = new Map<string, readonly WorldProp[] | null>();

/** The list a universe has of its own (`world/props.json`), or undefined: none written, or one that does not hold. Read once for every text. */
export function ownProps(files: FileMap): readonly WorldProp[] | undefined {
  const text = files[PROPS_FILE];
  if (text === undefined) return undefined;
  let got = known.get(text);
  if (got === undefined) {
    got = null;
    try {
      const raw = JSON.parse(text) as { props?: WorldProp[] };
      // What the Sculptor was asked decides nothing here: a client's copy does not say it (files.ts), and reads the same list as the world.
      const list = Array.isArray(raw?.props) ? raw.props.map((p) => (isObj(p) && !goodText(p.look, PROPS_LIMITS.look) ? { ...(p as object), look: '-' } : p)) : undefined;
      if (list?.length && !worldPropsErrors(list).length) got = Object.freeze((list as WorldProp[]).map(plainProp));
    } catch {
      got = null;
    }
    if (known.size >= 8) known.clear();
    known.set(text, got);
  }
  return got ?? undefined;
}

/**
 * The outdoor things of a universe: its own list, else the seed's to start from for the theme its complexes are of (`setting`: what a client knows
 * too, so that it weaves the same complexes), or for its `prompts/theme.md` where no setting is said.
 */
export function propsOf(files: FileMap, setting?: string): readonly WorldProp[] {
  const own = ownProps(files);
  if (own) return own;
  if (setting !== undefined) return startingProps(themeOfSetting(setting));
  const text = files['prompts/theme.md'];
  return startingProps(text === undefined ? WORLD_THEMES[0].id : themeOfText(text)?.id);
}

/** The model of the library a thing of the list wears: the setting of the complexes and its key (the ids of before, ADR-0302: what a world sculpted stays its own). */
export const propModelId = (setting: string, key: string): string => `prop-${setting}-${key}`;

/** The least share of what the list says a model's box must have, across and up: under it the model is of another thing (a bench of one tile for one of three). */
export const PROP_LEAST = 0.6;

/**
 * Whether a model's box (tiles), brought within the measure of a thing of the list, is too small for it: the bench of one tile for three people, the round
 * fountain of a square for a drinking post. The Sculptor is asked for it anew, and it stands as it is meanwhile.
 */
export const tooSmall = (p: Pick<WorldProp, 'tiles'>, box: readonly [number, number, number] | undefined): boolean => {
  if (!box) return false;
  const long = Math.max(box[0], box[1]);
  const k = Math.min(1, p.tiles[0] / long, p.tiles[2] / box[2]);
  return long * k < PROP_LEAST * p.tiles[0] || box[2] * k < PROP_LEAST * p.tiles[2];
};

/** The things of a list that stand in some of these places (what a world asks the Sculptor for), in the list's order; never what is made for a spot of the streets. */
export const propsFor = (list: readonly WorldProp[], places: Iterable<PropPlace>): WorldProp[] => {
  const at = new Set(places);
  return list.filter((p) => !p.spot && p.places.some((x) => at.has(x)));
};

/** The thing of a list made for a spot of the streets (T835), if the world has one. */
export const propForSpot = (list: readonly WorldProp[], spot: PropSpot): WorldProp | undefined => list.find((p) => p.spot === spot);
