// The Artist writes the ornaments of the houses of its universe (T836, ADR-0459): the few large signs by which one tells of which world a house is
// (`src/kernel/ornaments.ts`), in the same answers as its outdoor things (agents/props.ts): with the style guide at the Genesis (`genesis.style`:
// whoever says how the houses look says what they wear), with the list of a world born before (`library.props`). Here: what is asked, and why an
// answer does not hold.

import type { Schema } from '../ai/models';
import { metaBreak } from '../fourthwall';
import { DEFAULT_LANGUAGE, type WorldLanguage } from '../language';
import { ORNAMENT_BEARERS, ORNAMENT_LIMITS, ORNAMENT_PLACES, worldOrnamentsErrors, type OrnamentPlace, type WorldOrnament } from '../ornaments';

const L = ORNAMENT_LIMITS;

/** The list in an answer: in the style guide's (`genesis.style`) and in `library.props`. */
export const ORNAMENTS_FIELD_SCHEMA: Schema = {
  type: 'ARRAY',
  description: `the signs the houses of this world wear, ${L.least} to ${L.most}`,
  items: {
    type: 'OBJECT',
    properties: {
      key: { type: 'STRING', description: 'its short name in English: lowercase letters and dashes (stack, roof-tank)' },
      name: { type: 'STRING', description: 'what the people of this world call it, in the language of the world' },
      look: { type: 'STRING', description: 'in English, for the Sculptor: its shape, its material and colours, how large it is against the door or a person' },
      places: { type: 'ARRAY', items: { type: 'STRING', enum: [...ORNAMENT_PLACES] } },
      on: { type: 'ARRAY', items: { type: 'STRING', enum: [...ORNAMENT_BEARERS] }, description: 'dwelling: the houses people live in; public: every other building one enters' },
      weight: { type: 'INTEGER', description: `how common it is, 1 to ${L.weight}` },
      large: { type: 'BOOLEAN', description: 'true only for what a house of one room could not carry' },
      part: { type: 'STRING', description: 'the program of the library that makes it, one of those the request names; omit for everything else' },
    },
    required: ['key', 'name', 'look', 'places', 'on', 'weight'],
  },
};

const PLACE_WORDS: Readonly<Record<OrnamentPlace, string>> = {
  roof: 'over the roof',
  front: 'on the front, over or beside the door',
  wall: 'on a side wall',
  corner: 'up a corner',
  foot: 'outside, against the foot of a wall',
};

/** Where an ornament stands, in words, for the Sculptor. */
export const ornamentPlaces = (o: Pick<WorldOrnament, 'places'>): string => o.places.map((p) => PLACE_WORDS[p]).join(' or ');

const brief = (o: WorldOrnament) => `${o.key} (${o.places.join(', ')}; ${o.on.join(', ')}${o.large ? '; large' : ''})`;

/** What the Artist is asked of the list: whose it is, what a sign is, how many and for which buildings, the parts the library has, the list its age starts from. */
export function ornamentsAsk(start: readonly WorldOrnament[], parts: readonly string[] = []): string {
  return [
    `Write in "ornaments" the signs the houses of this world wear, ${L.least} to ${L.most}: the few large things on a roof, a front, a wall by which whoever looks from afar tells that a house is of this world and of no other, as this age and this land have them and as this bible tells them. They follow the style guide: each house wears two or three, never more, so every one is one plain large shape, never small details nor a pattern all over; its colours are the guide's.`,
    `For each say in "look" its shape, its material, its colours and how large it is against the door or a person; in "places" where it stands (${ORNAMENT_PLACES.map((p) => `${p}: ${PLACE_WORDS[p]}`).join('; ')}); in "on" which buildings would have it: at least ${L.eachBearer} for "dwelling" and ${L.eachBearer} for "public", not "large", on different places. Nothing one walks on, no people, no animals, no writing; not what every house of any world has (doors, windows, walls).`,
    ...(parts.length ? [`The library has programs that make some: say in "part" the one that makes it (${parts.join(', ')}), only where it is that very thing.`] : []),
    `The signs an age like this starts from, as an example of the form: ${start.map(brief).join(', ')}. Keep those this world would have, with its own name and look, drop the others, add its own.`,
  ].join('\n');
}

type Raw = Record<string, unknown>;
const isRaw = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);

/** The list of an answer as the library writes an ornament, before anyone says whether it holds; a part the library does not have is no part (`parts`). */
export function ornamentsOfAnswer(raw: unknown, parts: readonly string[] = []): unknown {
  const list = isRaw(raw) ? raw.ornaments : raw;
  if (!Array.isArray(list)) return list;
  return list.map((o) => {
    if (!isRaw(o)) return o;
    const { weight, large, part, ...rest } = o;
    return {
      ...rest,
      ...(typeof o.key === 'string' ? { key: o.key.trim().toLowerCase().replace(/[\s_]+/g, '-') } : {}),
      ...(Array.isArray(o.places) ? { places: [...new Set(o.places)] } : {}),
      ...(Array.isArray(o.on) ? { on: [...new Set(o.on)] } : {}),
      ...(typeof weight === 'number' && Number.isFinite(weight) ? { weight: Math.max(1, Math.min(L.weight, Math.round(weight))) } : {}),
      ...(large === true ? { large: true } : {}),
      ...(typeof part === 'string' && parts.includes(part.trim()) ? { part: part.trim() } : {}),
    };
  });
}

/** Why a list of an answer does not hold (`worldOrnamentsErrors`), or what of a name breaks the fourth wall. */
export function ornamentsProblems(list: unknown, words: readonly string[], lang: WorldLanguage = DEFAULT_LANGUAGE): string[] {
  const errs = worldOrnamentsErrors(list);
  if (errs.length) return errs;
  return (list as WorldOrnament[]).flatMap((o) => {
    const m = metaBreak(o.name, [...words], lang);
    return m ? [`ornaments.${o.key}: «${m}» rompe la quarta parete`] : [];
  });
}

/**
 * What the request of a building says of the ornaments it wears (T836): each with its place, its look and the part that makes it, few and large, and how
 * its seeds wear them, so that a street of one program is not made of copies. The Sculptor decides what its concept does not bear.
 */
export function ornamentsLine(list: readonly WorldOrnament[]): string | undefined {
  if (!list.length) return undefined;
  return [
    'The signs of this world it wears, by which one tells from afar of which world it is:',
    ...list.map((o) => `- ${o.key}, ${ornamentPlaces(o)}: ${o.look}${o.part ? ` (<import file="${o.part}"/> makes it)` : ''}`),
    `Each is one large plain shape, standing clear of the wall or the roof, in its own colours within the guide, away from the door, the windows and the floors one walks on. Leave out one that this very building would not have, and add no small details of the theme in its place. The houses of one street are the seeds of this program: every seed wears at least one of them, and let the seed choose which${list.length > 2 ? ' two' : ''} and where (a mark drawn by <one>, a <prl> with p), so that no two are copies.`,
  ].join('\n');
}
