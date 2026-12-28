// The Artist writes the outdoor things of its universe (T834, ADR-0450): what stands on the roofs, in the yards, in the gardens and along the
// streets of this world and of no other (worldprops.ts). At the Genesis the list comes with the style guide (`genesis.style`: whoever says how the
// houses look says what stands before them), so a birth has no call more; a world born before asks for its own once, with the deferred generation,
// and a world that plays may be given more for a place its towns have and its list does not (`library.props`). A list that does not hold goes back
// once with the reasons; the second time the world keeps what it had, the seed's to start from, and the ledger of the shortfalls says it.

import type { Schema } from '../ai/models';
import { craftBreak, metaBreak } from '../fourthwall';
import { DEFAULT_LANGUAGE, languageOf, type WorldLanguage } from '../language';
import { plainProp, PROP_CLASSES, PROP_PLACES, PROP_SPOTS, PROPS_LIMITS, SPOT_ACTS, worldPropsErrors, type PropPlace, type PropSpot, type WorldProp } from '../worldprops';
import { ORNAMENTS_FIELD_SCHEMA, ornamentsAsk, ornamentsOfAnswer, ornamentsProblems } from './ornaments';
import { plainOrnament, type WorldOrnament } from '../ornaments';
import type { OwnLists } from '../settingsdata';
import { listsAsk, listsFields, listsSaid, listsWhy, takeLists, type ListsStart } from './ownlists';
import type { Bible, Council } from './council';

/** How many answers a list has: the second with the reasons of the first. */
export const PROPS_ROUNDS = 2;

/** The task of the census that writes the list of a world already born, or adds to it. */
export const PROPS_TASK = 'library.props';

const L = PROPS_LIMITS;

/** The list in an answer: in the style guide's (`genesis.style`) and alone (`library.props`). */
export const PROPS_FIELD_SCHEMA: Schema = {
  type: 'ARRAY',
  description: `the outdoor things of this world, at most ${L.most}`,
  items: {
    type: 'OBJECT',
    properties: {
      key: { type: 'STRING', description: 'its short name in English: lowercase letters and dashes (bench, water-pump)' },
      name: { type: 'STRING', description: 'what the people of this world call it, in the language of the world' },
      description: { type: 'STRING', description: 'one sentence in the language of the world: what whoever passes by sees or knows of it, never how it is drawn' },
      look: { type: 'STRING', description: 'in English, for the Sculptor: its shape, its parts, its materials and colours' },
      class: { type: 'STRING', enum: [...PROP_CLASSES] },
      places: { type: 'ARRAY', items: { type: 'STRING', enum: [...PROP_PLACES] } },
      width: { type: 'NUMBER', description: `tiles, its long side: 0.5 to ${L.width} by halves` },
      depth: { type: 'NUMBER', description: `tiles: 0.5 to ${L.solid}; ${L.depth} only for what one walks under` },
      height: { type: 'NUMBER', description: `tiles: 0.5 to ${L.height}; at most ${L.roof} on a roof` },
      weight: { type: 'INTEGER', description: `how common it is, 1 to ${L.weight}` },
      tall: { type: 'BOOLEAN', description: 'true only for what stands on the roof of a tall building alone' },
      light: { type: 'BOOLEAN', description: 'true if it gives light at night' },
      spot: { type: 'STRING', enum: [...PROP_SPOTS], description: 'only for what does one of the works of a street: which; omit for everything else' },
    },
    required: ['key', 'name', 'description', 'look', 'class', 'places', 'width', 'depth', 'height', 'weight'],
  },
};

const PLACE_WORDS: Readonly<Record<PropPlace, string>> = { roof: 'on the flat roofs', yard: 'in the paved yards', garden: 'in the gardens', lane: 'along the lanes', street: 'along the streets' };

const SPOT_WORDS: Readonly<Record<PropSpot, string>> = {
  'road.sign': 'what carries the name of a street at its corner, of a shop, of a line (a plate on a post, a hanging board, a slab)',
  'road.signpost': 'what tells whoever comes to a crossroads where things are, with a board toward each way',
  'road.signal': 'what tells who drives at a crossing when to go, only where the age has streets that need it; its "weight" is how many of the crossings have one, 5 all of them',
  'metro.sign': `the sign over the stairs of the underground railway, seen from far off (3 to ${L.mouth} tall), only where the age has one`,
};

/** What a street of the world works with (T835): one thing for each, made as this world makes it; the kernel writes on them and moves them. */
const SPOTS_ASK = `Over those, the things that do a work in the streets, at most one for each "spot", each on one tile (${PROP_SPOTS.map((s) => `"${s}": ${SPOT_WORDS[s]}`).join('; ')}). They stand in "street" only; the world writes and changes what they say, so their look names no word.`;

const brief = (p: WorldProp) => `${p.key} (${p.tiles.join('×')}; ${p.places.join(', ')})`;

/**
 * What the Artist is asked of the list: whose it is, what a thing says, the measures the kernel holds it to, the places the world has, the list
 * its age starts from as an example.
 */
export function propsAsk(places: readonly PropPlace[], start: readonly WorldProp[]): string {
  return [
    `Write in "props" the outdoor things of the towns of this world: what stands ${places.map((p) => PLACE_WORDS[p]).join(', ')}, as the people of this age and this land have them and as this bible tells them. It is this world's own list, never a general one: name what belongs to this place and to no other, and leave out whatever its age does not have.`,
    `${L.least} to ${L.most} things, every one a model to sculpt, so only what one recognises at a glance; at least ${L.eachPlace} for each of: ${places.join(', ')} (one thing may stand in more places). No people, no animals, nothing one rides or drives, nothing one enters, no writing on it.`,
    ...(places.includes('street') ? [SPOTS_ASK] : []),
    `Measures in tiles (a tile is about a metre, a person 1.5 tall): each thing as large as it is in the world, for the kernel never makes it smaller to fit: a bench for three people is 3 wide. At most ${L.width} wide (the long side), ${L.solid} deep (${L.depth} only for what one walks under: a crown, a pergola, at least ${L.over} tall) and ${L.height} tall, at most ${L.roof} tall if it stands on a roof.`,
    `The common things of an age like this, as an example of the form: ${start.map(brief).join(', ')}. Keep those this world would have, with its own name and look, drop the others, add its own.`,
  ].join('\n');
}

type Raw = Record<string, unknown>;
const isRaw = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);
const halves = (v: unknown): unknown => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0.5, Math.round(v * 2) / 2) : v);

/**
 * The list of an answer as the library writes a thing, before anyone says whether it holds: the measures by halves with the long side first, a
 * weight within its bounds, a switch that is off left out. What it does not have stays missing, for the reasons to say it.
 */
export function propsOfAnswer(raw: unknown): unknown {
  const list = isRaw(raw) ? raw.props : raw;
  if (!Array.isArray(list)) return list;
  return list.map((p) => {
    if (!isRaw(p)) return p;
    const { width, depth, height, weight, tall, light, spot, ...rest } = p;
    const [w, d] = [halves(width), halves(depth)];
    const turned = typeof w === 'number' && typeof d === 'number' && d > w;
    // What speaks to every street takes its whole tile.
    const square = typeof spot === 'string' && Object.hasOwn(SPOT_ACTS, spot.trim()) ? 1 : undefined;
    return {
      ...rest,
      ...(typeof p.key === 'string' ? { key: p.key.trim().toLowerCase().replace(/[\s_]+/g, '-') } : {}),
      ...(Array.isArray(p.places) ? { places: [...new Set(p.places)] } : {}),
      tiles: Array.isArray(p.tiles) ? p.tiles : square !== undefined ? [square, square, halves(height)] : turned ? [d, w, halves(height)] : [w, d, halves(height)],
      ...(typeof weight === 'number' && Number.isFinite(weight) ? { weight: Math.max(1, Math.min(L.weight, Math.round(weight))) } : {}),
      ...(tall === true ? { tall: true } : {}),
      ...(light === true ? { light: true } : {}),
      // «none» and an empty text are how a model says it has none.
      ...(typeof spot === 'string' && spot.trim() && spot !== 'none' ? { spot: spot.trim() } : {}),
    };
  });
}

/**
 * Why a list of an answer does not hold (`worldPropsErrors`), or what of it breaks the fourth wall: a name and a description are read in the world,
 * so the words of the sculptor's bench stay in the `look` (T838).
 */
export function propsProblems(list: unknown, places: readonly PropPlace[], words: readonly string[], lang: WorldLanguage = DEFAULT_LANGUAGE): string[] {
  const errs = worldPropsErrors(list, places);
  if (errs.length) return errs;
  return (list as WorldProp[]).flatMap((p) => {
    const m = metaBreak(`${p.name}. ${p.description}`, [...words], lang);
    if (m) return [`props.${p.key}: «${m}» rompe la quarta parete`];
    const craft = craftBreak(p.description, lang, false);
    return craft ? [`props.${p.key}: «${craft}» è di chi lo disegna: la descrizione dice ciò che vede chi passa, il resto sta in look`] : [];
  });
}

/** What the writer of a list knows of the world. */
export interface PropsRequest {
  /** The places its towns have (of the sets of its complexes, and its streets). */
  places: readonly PropPlace[];
  /** The seed's list for its age. */
  start: readonly WorldProp[];
  bible?: Pick<Bible, 'title' | 'tone' | 'summary' | 'places'>;
  theme?: string;
  /** What the library sculpted before the world had a list: kept, under the same key, where this world would have it. */
  sculpted?: ReadonlyArray<{ key: string; name: string }>;
  /** Its own list, where it has one: only what is missing is asked. */
  had?: readonly WorldProp[];
  words: readonly string[];
  /** The ornaments of its houses too (T836), where it has none of its own: the seed's of its age, the parts of the library that make some. */
  ornaments?: { start: readonly WorldOrnament[]; parts: readonly string[] };
  /** What its people ride and its furniture too (T823), where they are not its own yet: what it has now, to start from. */
  lists?: ListsStart;
}

/** What the answers gave: each list that holds; `lacking`, why one that was asked does not. */
export interface WrittenProps {
  props?: WorldProp[];
  ornaments?: WorldOrnament[];
  lists?: OwnLists;
  lacking: { props?: string; ornaments?: string; lists?: string };
}

/**
 * The list of a world already born (`library.props`), or what is added to the one it has (`had`): the Artist's answer, checked, sent back once with
 * the reasons. With it the ornaments of its houses, where it has none (`ornaments`, T836), its vehicles and its furniture (`lists`, T823); with `alone` those and nothing else. A list that holds is kept
 * whatever the other does; one that does not hold the second time either is missing, with the reasons.
 */
export async function writeProps(council: Council, req: PropsRequest, opts: { chi?: string; alone?: boolean } = {}): Promise<WrittenProps> {
  const room = L.most - (req.had?.filter((p) => !p.spot).length ?? 0);
  const out: WrittenProps = { lacking: {} };
  if (room < 1 && !opts.alone) return out;
  const world = req.bible ? `The world: «${req.bible.title}». Tone: ${req.bible.tone}\nSummary: ${req.bible.summary}\nPlaces: ${req.bible.places.join('; ')}` : '';
  const theme = req.theme ? `Theme: ${req.theme}` : '';
  const ask = opts.alone
    ? [world, theme]
    : req.had
    ? [
        world,
        `This world has its outdoor things already: ${req.had.map((p) => `${p.name} [${brief(p)}]`).join(', ')}. Its towns now have places with too few of them: write in "props" only the new things, 2 to ${Math.min(6, room)}, that stand ${req.places.map((p) => PLACE_WORDS[p]).join(', ')}, at least ${L.eachPlace} for each of: ${req.places.join(', ')}; as this age and this land have them, none like those it has. No people, no animals, nothing one rides, nothing one enters, no writing.`,
        `Measures in tiles (a person is 1.5 tall), as large as each is in the world: at most ${L.width} wide, ${L.solid} deep (${L.depth} only for what one walks under), ${L.height} tall, ${L.roof} on a roof.`,
      ]
    : [
        world,
        theme,
        propsAsk(req.places, req.start),
        req.sculpted?.length ? `These were sculpted already in this world: ${req.sculpted.map((p) => `${p.key} «${p.name}»`).join(', ')}. For those this world would have write the same key; leave out those it would not.` : '',
      ];
  if (req.ornaments) ask.push(ornamentsAsk(req.ornaments.start, req.ornaments.parts));
  const lang = languageOf(council.files);
  if (req.lists) ask.push(listsAsk(req.lists, lang));
  const whole = ask.filter(Boolean).join('\n');
  const schema: Schema = {
    type: 'OBJECT',
    properties: { ...(opts.alone ? {} : { props: PROPS_FIELD_SCHEMA }), ...(req.ornaments ? { ornaments: ORNAMENTS_FIELD_SCHEMA } : {}), ...(req.lists ? listsFields(req.lists.asked) : {}) },
    required: [...(opts.alone ? [] : ['props']), ...(req.ornaments ? ['ornaments'] : []), ...(req.lists?.asked.rides ? ['rides'] : []), ...(req.lists?.asked.furniture ? ['furniture'] : [])],
  };
  // What of the lists is still asked: one that holds is kept whatever the others do.
  let lists = req.lists;
  let prompt = whole;
  for (let round = 0; round < PROPS_ROUNDS; round++) {
    const answer = await council.ask<unknown>('artist', PROPS_TASK, prompt, schema, { data: { places: req.places, start: req.start, had: req.had, ...(req.ornaments ? { ornaments: req.ornaments.start } : {}), ...(req.lists ? { lists: req.lists } : {}), ...(opts.alone ? { alone: true } : {}) }, ...(opts.chi ? { chi: opts.chi } : {}) });
    let errs: string[] = [];
    if (!opts.alone && !out.props) {
      const list = propsOfAnswer(answer);
      const all = req.had && Array.isArray(list) ? [...req.had, ...list] : list;
      errs = req.had && Array.isArray(list) && list.length > room ? [`props: al più ${room} cose in più`] : propsProblems(all, req.places, req.words, lang);
      if (errs.length) {
        out.lacking.props = errs.join('; ');
        council.say('kernel', 'scarta', `arredi all’aperto: ${errs.slice(0, 6).join('; ')}`, 'artist', PROPS_TASK);
      } else {
        out.props = (list as WorldProp[]).map(plainProp);
        delete out.lacking.props;
        council.say('artist', 'propone', `gli arredi all’aperto di questo mondo: ${out.props.map((p) => p.name).join(', ')}`, undefined, PROPS_TASK);
      }
    }
    if (req.ornaments && !out.ornaments) {
      const list = ornamentsOfAnswer(answer, req.ornaments.parts);
      const why = ornamentsProblems(list, req.words, lang);
      if (why.length) {
        out.lacking.ornaments = why.join('; ');
        council.say('kernel', 'scarta', `ornamenti delle case: ${why.slice(0, 6).join('; ')}`, 'artist', PROPS_TASK);
        errs = [...errs, ...why];
      } else {
        out.ornaments = (list as WorldOrnament[]).map(plainOrnament);
        delete out.lacking.ornaments;
        council.say('artist', 'propone', `gli ornamenti delle case di questo mondo: ${out.ornaments.map((o) => o.name).join(', ')}`, undefined, PROPS_TASK);
      }
    }
    if (lists) {
      const last = round === PROPS_ROUNDS - 1;
      const { why, ...took } = takeLists(answer, lists, req.words, lang, last);
      const reasons = listsWhy(why);
      if (reasons) council.say('kernel', 'scarta', `mezzi, mobili e stanze: ${reasons.slice(0, 600)}`, 'artist', PROPS_TASK);
      if (listsSaid({ ...took, why })) council.say('artist', 'propone', `di questo mondo, ${listsSaid({ ...took, why })}`, undefined, PROPS_TASK);
      out.lists = { ...out.lists, ...took };
      if (reasons) out.lacking.lists = reasons;
      else delete out.lacking.lists;
      lists = reasons ? { ...lists, asked: { rides: !!why.rides, furniture: !!why.furniture || !!why.rooms } } : undefined;
      if (reasons) errs = [...errs, reasons];
    }
    if (!errs.length) return out;
    prompt = `${whole}\n\nYour answer before did not hold: ${errs.join('; ')}. Write the whole answer again.`;
  }
  return out;
}
