// The Artist writes the ornaments of the houses of its universe (T836, ADR-0459): the few large signs by which one tells of which world a house is
// (`src/kernel/ornaments.ts`), in the same answers as its outdoor things (agents/props.ts): with the style guide at the Genesis (`genesis.style`:
// whoever says how the houses look says what they wear), with the list of a world born before (`library.props`). Here: what is asked, and why an
// answer does not hold.

import type { Grid3, PaletteEntry } from '../../mj/engine';
import { symbolName } from '../../mj/symbols';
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
    `For each say in "look" its shape, its material, its colours and how large it is against the door or a person; in "places" where it stands (${ORNAMENT_PLACES.map((p) => `${p}: ${PLACE_WORDS[p]}`).join('; ')}); in "on" which buildings would have it: at least ${L.eachBearer} for "dwelling" and ${L.eachBearer} for "public", not "large", on different places. Nothing one walks on, no people, no animals, no writing, no smoke nor steam (a house is solid); not what every house of any world has (doors, windows, walls).`,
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
 * How large a sign is at least, for who looks at a street from above: tiles across and tall, or a share of the side of its house where that is more (on a
 * house twice as wide the same stack is a stick), up to a side of `side` voxels; one that is slender (a mast, a pipe), how thick.
 */
export const SIGN_LEAST = { across: 0.6, tall: 1, slender: 0.2, share: { across: 1 / 7, tall: 1 / 5 }, side: 125 } as const;

/** That measure in voxels, for a house whose box is `side` voxels wide, at `vpt` a tile. */
export function signMeasure(vpt: number, side: number): { across: number; tall: number; slender: number } {
  const L = SIGN_LEAST, s = Math.min(side, L.side);
  return { across: Math.round(Math.max(L.across * vpt, L.share.across * s)), tall: Math.round(Math.max(L.tall * vpt, L.share.tall * s)), slender: Math.round(L.slender * vpt) };
}

/**
 * What the request of a building says of the ornaments it wears (T836): each with its place, its look and the part that makes it, few and large, and how
 * its seeds wear them, so that a street of one program is not made of copies. The measures are in voxels of its box (`vpt` a tile, `side` its width): asked in words alone,
 * the first trial made a chimney two voxels wide. The Sculptor decides what its concept does not bear.
 */
export function ornamentsLine(list: readonly WorldOrnament[], vpt: number, side: number): string | undefined {
  if (!list.length) return undefined;
  const least = signMeasure(vpt, side);
  return [
    'The signs of this world it wears, by which one tells from afar of which world it is:',
    ...list.map((o) => `- ${o.key}, ${ornamentPlaces(o)}: ${o.look}${o.part ? ` (made by <import file="${o.part}"/>: include it at the full scale, after the last map, instead of writing it)` : ''}`),
    `The game looks at it from the front and from above: each sign stands where that view sees it (over the ridge, on the front slope of the roof, on the front wall or at a front corner), never hidden on a side or at the back. It is one large plain shape: on the finished box at least ${least.across} voxels across and ${least.tall} tall, a slender one (a mast, a pipe) at least ${least.slender} thick and as long as the wall is high. What stands over the roof needs room in the box: a lower ridge. Its own colours, within the guide and well apart from the wall or the roof behind it; clear of the door, of the windows and of the floors one walks on. The name of its colours begins with its word here (<color … name="${list[0].key} …"/>): the game looks for each, and says which is not there.`,
    `Leave out one that this very building would not have, and put no small details of the theme in its place. The houses of one street are the seeds of this program: every seed wears them all, or all but one, and the seed chooses which is missing and where the others stand (a mark drawn by <one>, a <prl> with p), so that no two are copies.`,
  ].join('\n');
}

/** A finished model as the check of its signs reads it: its grid, its colours, and the nodes that never did anything. */
export interface SignRun {
  grid: Pick<Grid3, 'X' | 'Y' | 'Z' | 'cells' | 'alphabet'>;
  palette: Readonly<Record<string, PaletteEntry>>;
  unused?: readonly string[];
}

/** The share of what is asked (`SIGN_LEAST`, across times tall) under which a sign is too small: a slender one makes up in length what it has not in width. */
export const SIGN_SHARE = 0.4;

/**
 * What a house that passes its checks still lacks of the signs it was asked (T836): one its program has and no seed shows (its rule finds no place: nothing
 * said it, and the Artist saw a bare house), none at all, one too small to be seen. A sign is found by the name of its colours, which begins with its key,
 * or by the letters of the part that makes it (`parts`: part → its program). One the program does not name was left out, as the Sculptor may. Reasons
 * that go back to the Sculptor while there are tries, never a refusal: a house without signs is a house.
 */
export function signsLacking(list: readonly WorldOrnament[], runs: readonly SignRun[], vpt: number, xml: string, parts: Readonly<Record<string, string | undefined>> = {}): string[] {
  if (!list.length || !runs.length) return [];
  const out: string[] = [];
  let first = 0, named = 0;
  for (const o of list) {
    const part = o.part !== undefined && xml.includes(`file="${o.part}"`) ? (parts[o.part] ?? '') : '';
    const letters = new Set([...part.matchAll(/<color symbol="([^"]+)"([^>]*)>/g)].filter((m) => m[1] !== 'S' && !/hidden=/.test(m[2])).map((m) => m[1]));
    const its = (ch: string, e: PaletteEntry | undefined) => !!e?.color && !e.hidden && ((e.name ?? '').toLowerCase().startsWith(o.key) || letters.has(symbolName(ch)));
    if (!part && !Object.entries(runs[0].palette).some(([ch, e]) => its(ch, e))) continue;
    named++;
    let best = 0, size = '';
    runs.forEach(({ grid: g, palette }, n) => {
      const mine = g.alphabet.map((ch) => its(ch, palette[ch]));
      let x0 = g.X, x1 = -1, y0 = g.Y, y1 = -1, z0 = g.Z, z1 = -1;
      for (let i = 0; i < g.cells.length; i++) {
        if (!mine[g.cells[i]]) continue;
        const x = i % g.X, y = Math.floor(i / g.X) % g.Y, z = Math.floor(i / (g.X * g.Y));
        (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y)), (z0 = Math.min(z0, z)), (z1 = Math.max(z1, z));
      }
      if (x1 < 0) return;
      if (!n) first++;
      const across = Math.max(x1 - x0, y1 - y0) + 1, tall = z1 - z0 + 1;
      if (across * tall > best) (best = across * tall), (size = `${across} × ${tall}`);
    });
    const { across, tall } = signMeasure(vpt, runs[0].grid.X);
    if (!best) out.push(`segni: «${o.key}» è nel programma e non compare a nessun seme provato (la sua regola non trova posto${o.part && part ? ', o la parte non trova il suo segno' : ''})`);
    else if (best < SIGN_SHARE * across * tall) out.push(`segni: «${o.key}» è di ${size} voxel (almeno ${across} di larghezza e ${tall} di altezza)`);
  }
  if (!named) out.push(`segni: nessuno di quelli chiesti (${list.map((o) => o.key).join(', ')}): il nome dei colori di ognuno comincia con la sua parola`);
  else if (!first && !out.length) out.push('segni: al seme 1 non ce n’è nessuno');
  // The nodes that never matched say where to look.
  const unused = out.length ? (runs[0].unused ?? []).slice(0, 4).map((u) => u.slice(0, 160)) : [];
  if (unused.length) out.push(`nodi che non hanno mai trovato niente: ${unused.join(' | ')}`);
  return out;
}
