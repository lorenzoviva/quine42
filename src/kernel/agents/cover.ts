// The cover of a terrain with the world on (T545, ADR-0269, D1 of T509): a request (the Referente's: «more grass on the meadow», «small
// stones on the sand») becomes the whole cover of one terrain, chosen by the Cartographer among the programs of the class `cover` the
// library has, or a new one (T546, C2 of docs/design/terreno-ricco.md, ADR-0275): its name and its look, which the Landscaper sculpts when
// the `ModelDirector` reaches it; until then it is not drawn. The kernel reads it within its limits (`Kernel.setCover`, `COVER_LIMITS`) and
// commits it; what it refuses comes back here once, with the reason.

import type { Schema } from '../ai/models';
import type { Council } from './council';
import type { TerrainDef } from '../types';
import { COVER_LIMITS, COVER_TEXT, coverModelId, coverOf, coversGround, readCover } from '../cover';
import { cleanText } from '../cleantext';
import { PARTICLE_KINDS, readWindborne, WINDBORNE_LIMITS, type Windborne } from '../windborne';

export const COVER_TASK = 'terrain.cover';

const COVER_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    code: { type: 'STRING', description: 'the code of the terrain whose cover changes (one of the list)' },
    cover: {
      type: 'ARRAY',
      description: `its whole cover after the change, the kinds it keeps too: at most ${COVER_LIMITS.kinds}, each a program of the list and how many stand on a tile on average, ${COVER_LIMITS.density.join('-')}; an empty list takes it all away`,
      items: {
        type: 'OBJECT',
        properties: {
          model: { type: 'STRING', description: 'a program of the list; empty for a new cover' },
          density: { type: 'NUMBER' },
          name: { type: 'STRING', description: `only for a new cover: its name in the language of the world, at most ${COVER_TEXT.name} characters` },
          look: { type: 'STRING', description: `only for a new cover: what one small piece of it looks like (the blades, the stones, their colours), at most ${COVER_TEXT.look} characters` },
        },
        required: ['density'],
      },
    },
    note: { type: 'STRING', description: 'in one sentence, in the language of the world, what one sees there now' },
    refusal: { type: 'STRING', description: 'only if no terrain of the list fits the request, or it is not a cover: why not' },
  },
  required: ['code', 'cover'],
};

export interface CoverAnswer {
  code: string;
  cover: unknown;
  note?: string;
  refusal?: string;
}

/**
 * The Cartographer gives a terrain the cover the request asks: among the ground one walks (`coversGround`) and the programs of the class
 * `cover` of the library (`library`: id and name). `sentBack` is what the kernel refused of its first answer.
 */
export async function askCover(c: Council, request: string, palette: Record<string, TerrainDef>, library: ReadonlyArray<{ id: string; name: string }>, opts: { chi?: string; sentBack?: string } = {}): Promise<CoverAnswer> {
  const terrains = Object.entries(palette).filter(([code, t]) => code !== '?' && coversGround(t));
  const shown = (code: string, t: TerrainDef) => {
    const cover = coverOf(t);
    return `${code} ${t.name}${t.description ? ` (${t.description})` : ''}: ${cover?.length ? cover.map((k) => `${k.model} ${k.density}${k.name ? ` («${k.name}», still to sculpt)` : ''}`).join(', ') : 'nothing grows on it'}`;
  };
  const r = await c.ask<{ code?: unknown; cover?: unknown; note?: unknown; refusal?: unknown }>(
    'cartographer',
    COVER_TASK,
    [
      `The world is already alive. A member of the Council asks to change what grows or lies on a terrain (its cover: tufts, small stones, shrubs, wheat, scattered over its tiles; only how it looks, never something one takes): «${request}».`,
      `The terrains one walks on, with their cover now (program and how many a tile):\n${terrains.map(([code, t]) => shown(code, t)).join('\n')}`,
      `The covers the world has (program: name):\n${library.map((m) => `${m.id}: ${m.name}`).join('\n')}`,
      `Answer the terrain's code and its whole cover after the change: at most ${COVER_LIMITS.kinds} kinds, each ${COVER_LIMITS.density.join('-')} a tile (1 a living meadow, 2 a thick one, 4 a dense undergrowth). Never on a road, a path, a floor, the water or a wall. Use the programs of this list where one fits; a cover the list does not have is a new one: no model, its name and what one small piece of it looks like (low, a few voxels: a tuft, a few stones, a low shrub), and the Landscaper sculpts it. A thing to take (a key, a stone that hides something) is not yours: say so in "refusal".`,
      opts.sentBack ? `The kernel refused your answer: ${opts.sentBack}. Answer again within the rules, or give a refusal with the reason.` : '',
    ]
      .filter(Boolean)
      .join('\n\n'),
    COVER_SCHEMA,
    { data: { request, terrains: terrains.map(([code, t]) => ({ code, name: t.name, cover: coverOf(t) ?? [] })), library, ...(opts.sentBack ? { sentBack: opts.sentBack } : {}) }, temperature: 0.3, chi: opts.chi },
  );
  const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 400) : undefined);
  return { code: typeof r.code === 'string' ? r.code.trim() : '', cover: r.cover, note: text(r.note), refusal: text(r.refusal) };
}

/** A kind of cover as an answer says it, before the kernel reads it (T546): a program of the library, or a new one with its name and look. */
export interface SaidKind {
  model?: unknown;
  density?: unknown;
  name?: unknown;
  look?: unknown;
}

/**
 * The kinds of an answer with their programs (T546): a program of the library as it is (without a name or a look: the library says them);
 * a new one named by the kernel from its name (`coverModelId`: the library's cover of that id if it has one, else an id no other model has),
 * with its name and look cleaned; a new one without a name, or whose texts `breaks` refuses (the fourth wall), dropped. What is not a list,
 * nothing. The densities as they are: the kernel reads them (`readCover`).
 */
export function namedKinds(raw: unknown, isCover: (id: string) => boolean, taken: (id: string) => boolean, breaks: (text: string) => boolean = () => false): Array<{ model: string; density: unknown; name?: string; look?: string }> {
  if (!Array.isArray(raw)) return [];
  const out: Array<{ model: string; density: unknown; name?: string; look?: string }> = [];
  for (const k of raw as SaidKind[]) {
    if (!k || typeof k !== 'object') continue;
    const model = typeof k.model === 'string' ? k.model.trim() : '';
    if (model && isCover(model)) {
      out.push({ model, density: k.density });
      continue;
    }
    const name = cleanText(k.name, COVER_TEXT.name, 'name');
    if (!('text' in name)) {
      // Neither the library's nor a new one: what it said goes to the kernel, which says why not.
      if (model) out.push({ model, density: k.density });
      continue;
    }
    const look = cleanText(k.look, COVER_TEXT.look, 'look');
    const seen = 'text' in look ? look.text : name.text;
    if (breaks(`${name.text} ${seen}`)) continue;
    const id = coverModelId(name.text, taken);
    if (!id) continue;
    out.push(isCover(id) ? { model: id, density: k.density } : { model: id, density: k.density, name: name.text, look: seen });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------- at the Genesis (T546, C2)

export const GENESIS_COVER_TASK = 'genesis.cover';

/** The new covers a Genesis asks the Landscaper for at most (T546): the world's whole undergrowth, shared among its terrains. */
export const MAX_NEW_COVERS = 6;

/** The particles the Cartographer may say the wind lifts from the ground (T553): all but the spray, the sea's at the shore. */
const BLOWN: string[] = PARTICLE_KINDS.filter((k) => k !== 'spray');

const GENESIS_COVER_SCHEMA: Schema = {
  type: 'OBJECT',
  properties: {
    terrains: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          code: { type: 'STRING' },
          cover: (COVER_SCHEMA.properties as Record<string, Schema>).cover!,
          windborne: {
            type: 'ARRAY',
            description: 'what the wind lifts from it: particles of a kind, or a thing of the list the wind rolls; rate how much at a full wind, 0-1; an empty list where the wind takes nothing',
            items: {
              type: 'OBJECT',
              properties: {
                kind: { type: 'STRING', enum: BLOWN },
                module: { type: 'STRING', description: 'only a thing of the list the wind rolls, instead of a kind' },
                rate: { type: 'NUMBER' },
                color: { type: 'STRING', description: 'optional, the colour of the particles, #rrggbb' },
              },
              required: ['rate'],
            },
          },
        },
        required: ['code', 'cover'],
      },
    },
  },
  required: ['terrains'],
};

/**
 * What the Cartographer said the wind lifts from a terrain (T553, ADR-0295), read without trusting (`readWindborne`): particles of the ground
 * (never the spray, the sea's), at most one thing and only among `rolling`; an empty list where it said none. Undefined where it said nothing
 * it may say (not a list, or only what is dropped): the field stays unsaid, and the terrain's name says it (`windborneByName`).
 */
export function windOf(raw: unknown, rolling: readonly string[] = []): Windborne[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  if (!raw.length) return [];
  const kept = (readWindborne(raw, true) ?? []).filter((w) => (w.module ? rolling.includes(w.module) : w.kind !== 'spray'));
  const out = [...kept.filter((w) => !w.module), ...kept.filter((w) => w.module).slice(0, 1)];
  return out.length ? out : undefined;
}

/**
 * The cover of every terrain one walks on (T546, ADR-0275), chosen at the Genesis by the Cartographer from the terrain's name and
 * description: a cover of the library (`library`: the seed's and the cards'), or a new one with its name and look, which the
 * `ModelDirector` puts in the Landscaper's queue; at most `MAX_NEW_COVERS` new ones in all, the first said. Every terrain of the ground gets
 * its field, an empty list where nothing grows (so that the repair by the name never adds to what the Genesis chose); the palette given
 * is not changed, a new one comes back. Read without trusting (`namedKinds`, `readCover`). With it, what the wind lifts from each (T553,
 * `windOf`): particles, or on arid ground one of the things of `rolling` (the seed's tumbleweed).
 */
export async function chooseCover(
  c: Council,
  palette: Record<string, TerrainDef>,
  library: ReadonlyArray<{ id: string; name: string }>,
  opts: { theme: string; taken?: (id: string) => boolean; breaks?: (text: string) => boolean; rolling?: readonly string[] },
): Promise<{ palette: Record<string, TerrainDef>; fresh: string[] }> {
  const rolling = opts.rolling ?? [];
  const ground = Object.entries(palette).filter(([code, t]) => code !== '?' && coversGround(t));
  if (!ground.length) return { palette, fresh: [] };
  const r = await c.ask<{ terrains?: Array<{ code?: unknown; cover?: unknown }> }>(
    'cartographer',
    GENESIS_COVER_TASK,
    [
      `Choose the cover of every terrain one walks on in this new world: what grows or lies on its tiles, scattered by thousands (tufts of grass, small stones, a low shrub, ears of wheat, dry leaves, flowers, moss…), only how it looks, from the terrain's name and description, in the age of the theme.\nTheme: ${opts.theme.trim().slice(0, 600)}`,
      `The terrains one walks on:\n${ground.map(([code, t]) => `${code} ${t.name}${t.description ? `: ${t.description}` : ''}`).join('\n')}`,
      library.length ? `The covers the library has (program: name):\n${library.map((m) => `${m.id}: ${m.name}`).join('\n')}` : 'The library has no covers yet.',
      `For each terrain at most ${COVER_LIMITS.kinds} kinds, each ${COVER_LIMITS.density.join('-')} a tile on average (0.2 here and there, 1 a living meadow, 2 a thick one, 4 a dense undergrowth); an empty list where the ground is trodden or bare: paths, roads, squares, pavements, floors, bare rock, snow, ice, mud. Use a cover of the list where one fits (its program as model); otherwise a new one, without a model: its name in the language of the world and what one small piece of it looks like (low, a few voxels, its tips lighter than its foot), which the Landscaper sculpts. At most ${MAX_NEW_COVERS} new covers in the whole world: share them among the terrains.`,
      `For each terrain also what the wind lifts from it, only how it looks: ${BLOWN.join(', ')} (the leaves of a wood, the petals of a flowering field, the pollen and the fluff of a meadow, the chaff of ripe wheat, the dust of a beaten track, the sand of a dune, the snow of a frosted height), at most ${WINDBORNE_LIMITS.terrain} kinds, each 0-1 at a full wind (0.2 a little, 0.5 much); an empty list where the wind takes nothing (a paved road, a floor, wet mud).${rolling.length ? ` On arid ground the wind may roll a thing of the world instead (module, at most one a terrain): ${rolling.join(', ')}.` : ''}`,
    ].join('\n\n'),
    GENESIS_COVER_SCHEMA,
    { data: { terrains: ground.map(([code, t]) => ({ code, name: t.name, description: t.description ?? '' })), library }, temperature: 0.4 },
  );
  const known = new Set(library.map((m) => m.id));
  // The new ones in the order said, with their name and look: a new one named twice is the same program on every terrain that has it.
  const fresh = new Map<string, { name: string; look: string }>();
  const out: Record<string, TerrainDef> = { ...palette };
  const said = new Map<string, unknown>();
  const blown = new Map<string, unknown>();
  for (const t of Array.isArray(r.terrains) ? r.terrains : [])
    if (t && typeof t.code === 'string' && !said.has(t.code)) {
      said.set(t.code, t.cover);
      blown.set(t.code, (t as { windborne?: unknown }).windborne);
    }
  for (const [code, t] of ground) {
    const kinds = namedKinds(said.get(code), (id) => known.has(id) || fresh.has(id), opts.taken ?? (() => false), opts.breaks).flatMap((k) => {
      if (known.has(k.model)) return [k];
      const was = fresh.get(k.model);
      if (was) return [{ ...k, ...was }];
      if (!k.name || !k.look || fresh.size >= MAX_NEW_COVERS) return [];
      fresh.set(k.model, { name: k.name, look: k.look });
      return [k];
    });
    const wind = windOf(blown.get(code), rolling);
    out[code] = { ...t, cover: readCover(kinds) ?? [], ...(wind ? { windborne: wind } : {}) };
  }
  return { palette: out, fresh: [...fresh.keys()] };
}
