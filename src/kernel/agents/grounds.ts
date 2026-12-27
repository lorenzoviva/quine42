// The Cartographer writes the large grounds of its world (T795, ADR-0454): a precinct (`genesis.precincts`, `library.precinct`) or a delve
// (`genesis.delves`, `library.delve`), one at a time, where a land or a promise of the world asks for one by its name or the world has none of
// its own yet (`groundAsks`, groundasks.ts), always of a kind its setting bears (the author's premises). The kernel assembles the module (rule 5),
// reads its names (the fourth wall, rule 0) and proves it (`judgePrecinct`, `judgeDelve`, rule 2); what does not hold goes back once with the
// reasons. Where no answer holds, the seed's voice the kind is like comes in its place, if it stands in this world: a land that says a
// racecourse has one, plainer. The local models answer that voice.

import type { Schema } from '../ai/models';
import { INTERIOR_ROLES } from '../roleinteriors';
import { DELVE_KINDS, DELVE_LIMITS, DELVE_MOUTHS, DELVE_SPOT_AT } from '../delve';
import { delveAnswer, delveVoiceOf, judgeDelve, assembleDelve, withoutProgram, type DelveGrounds, type WrittenDelve } from '../delvegenesis';
import type { DelveVoice } from '../delve';
import type { GroundAsk, GroundKind } from '../groundasks';
import { PRECINCT_LIMITS, PRECINCT_PARTS, type PrecinctSpec, type PrecinctVoice } from '../precinct';
import { assemblePrecinct, judgePrecinct, precinctAnswer, voiceOf, PRECINCT_LOT, type PrecinctGround } from '../precinctgenesis';
import { SHEET_LIMITS } from '../sheet';
import { STRIPS } from '../worldnet';
import type { Council } from './council';

export const PRECINCTS_GENESIS_TASK = 'genesis.precincts';
export const LIBRARY_PRECINCT_TASK = 'library.precinct';
export const DELVES_GENESIS_TASK = 'genesis.delves';
export const LIBRARY_DELVE_TASK = 'library.delve';
export type PrecinctTask = typeof PRECINCTS_GENESIS_TASK | typeof LIBRARY_PRECINCT_TASK;
export type DelveTask = typeof DELVES_GENESIS_TASK | typeof LIBRARY_DELVE_TASK;

/** How many grounds of a family the Genesis writes at most: what is left the library asks for, with the world on. */
export const GENESIS_GROUNDS = 2;

const STR = (description: string): Schema => ({ type: 'STRING', description });
const INT = (description: string): Schema => ({ type: 'INTEGER', description });

export const precinctSchema: Schema = {
  type: 'OBJECT',
  properties: {
    precinct: {
      type: 'OBJECT',
      properties: {
        key: STR('a short English key, lower case (racecourse, fairground)'),
        name: STR('its name in the language of the world with its article, as its people call it («l’ippodromo»)'),
        place: STR('the name of its land on the map, in the language of the world'),
        concept: STR(`what it is, in a line of the world, at most ${PRECINCT_LIMITS.concept} characters`),
        names: { type: 'ARRAY', items: { type: 'STRING' }, description: `one to ${PRECINCT_LIMITS.names} words of the language of the world a land called after it has in its name` },
        width: INT(`places west to east, 1-${PRECINCT_LIMITS.side}`),
        height: INT(`places north to south, 1-${PRECINCT_LIMITS.side}`),
        program: STR('the MarkovJunior XML program on its sheet, root <sequence values="APBCEX…" symmetry="()">'),
        places: {
          type: 'ARRAY',
          description: 'what a place left with each letter of the program is',
          items: {
            type: 'OBJECT',
            properties: {
              letter: STR('one letter, none of P B C E X'),
              part: { type: 'STRING', enum: [...PRECINCT_PARTS] },
              massing: STR('only for a complex: the massing it is woven from, of those listed'),
              model: STR('only for a lot: a model of the library, of those listed, where one is what stands there'),
              role: { type: 'STRING', enum: [...INTERIOR_ROLES], description: 'only for a lot: what its building is for' },
              concept: STR('only for a lot: what the world calls the building on it, a common name'),
              tile: STR('only for a yard or a lot: the code of the terrain its ground is paved with, of those listed'),
              rides: INT(`only for a yard: how many vehicles are parked on it, 0-${PRECINCT_LIMITS.rides}`),
            },
            required: ['letter', 'part'],
          },
        },
        seat: {
          type: 'OBJECT',
          description: 'the way inside it (a track, a ring, an avenue), where it has one',
          properties: {
            letters: STR('the letters of the places AND of the borders it runs through, together'),
            section: { type: 'ARRAY', description: 'its strips from one side to the other, the same read from either side; an even width in all', items: { type: 'OBJECT', properties: { strip: { type: 'STRING', enum: [...STRIPS] }, width: INT('tiles'), tile: STR('the code of its terrain, where not the strip’s own') }, required: ['strip', 'width'] } },
            radius: INT('the radius of its curves in tiles, 0-9 (9 the widest)'),
          },
          required: ['letters', 'section'],
        },
        ring: { type: 'BOOLEAN', description: 'whether its way is one closed ring' },
        environments: { type: 'ARRAY', items: { type: 'STRING' }, description: 'the environments of the world its land may be of, by id, the best first' },
      },
      required: ['key', 'name', 'place', 'concept', 'names', 'width', 'height', 'program', 'places'],
    },
  },
  required: ['precinct'],
};

export const delveSchema: Schema = {
  type: 'OBJECT',
  properties: {
    delve: {
      type: 'OBJECT',
      properties: {
        key: STR('a short English key, lower case (catacombs, salt-mine)'),
        name: STR('its name in the language of the world with its article («le catacombe»)'),
        place: STR('the name of the land over it on the map, in the language of the world'),
        concept: STR(`what it is, in a line of the world, at most ${DELVE_LIMITS.concept} characters`),
        names: { type: 'ARRAY', items: { type: 'STRING' }, description: `one to ${DELVE_LIMITS.names} words of the language of the world a land called after it has in its name` },
        kind: { type: 'STRING', enum: [...DELVE_KINDS], description: 'mine: galleries in the bare rock; dungeon: halls lined with stone' },
        width: INT(`places west to east, 1-${DELVE_LIMITS.side}`),
        height: INT(`places north to south, 1-${DELVE_LIMITS.side}`),
        floors: INT(`floors under the ground, 2-${DELVE_LIMITS.floors}`),
        mouth: { type: 'STRING', enum: [...DELVE_MOUTHS], description: 'lot: a stair down from the ground; hill: a portal in the flank of a hill' },
        shafts: { type: 'BOOLEAN', description: 'a shaft with its rungs beside every stair (a mine)' },
        way: STR('what its people call one of its corridors («una galleria»)'),
        halls: {
          type: 'ARRAY',
          description: `its kinds of hall, 1-${DELVE_LIMITS.halls}`,
          items: {
            type: 'OBJECT',
            properties: {
              key: STR('a short English key'),
              name: STR('what its people call one («una cripta»)'),
              letter: STR('the letter the program writes it with, none of U e T S O X; two kinds may share one, the kernel draws between them'),
              weight: { type: 'NUMBER', description: 'how often it is drawn where halls share a letter, 0-100' },
              min: INT('bays it takes at least, 1-6 (a bay is 2 × 2 tiles)'),
              max: INT('bays it takes at most'),
              spots: {
                type: 'ARRAY',
                description: `what stands in it, at most ${DELVE_LIMITS.spots}`,
                items: { type: 'OBJECT', properties: { at: { type: 'STRING', enum: [...DELVE_SPOT_AT], description: 'against its rock, or in its middle' }, name: STR('a spot of those listed'), most: INT(`how many at most, 1-${DELVE_LIMITS.most}`) }, required: ['at', 'name'] },
              },
            },
            required: ['key', 'name', 'letter', 'min', 'max'],
          },
        },
        floor: STR('what its people call one of its floors («un piano di cripte»)'),
        program: STR('the MarkovJunior XML program of a floor, root <sequence values="ZUeTSOX…" symmetry="(xy)">'),
      },
      required: ['key', 'name', 'place', 'concept', 'names', 'kind', 'width', 'height', 'floors', 'mouth', 'way', 'halls', 'floor', 'program'],
    },
  },
  required: ['delve'],
};

const MJ = `MarkovJunior XML with mxgmn's semantics: \`<one>\`, \`<all>\`, \`<prl>\`, \`<markov>\`, \`<sequence>\`, rules \`in\` → \`out\` with \`/\` between rows (north to
south), \`*\` anything (in \`out\`: left as it is), \`<union symbol="~" values="AB"/>\` a letter that stands for several. Every rule must end: a node
that could run forever has \`steps\`. At most ${SHEET_LIMITS.program} characters.`;

/** What the Council is told of a precinct, the same for the two tasks (a stable part of the system). */
const PRECINCT_GUIDE = `## A precinct
A precinct is one of the great grounds of a world, larger than any building: a shopping centre with its parking, a racecourse with its grandstand and its
stables, a fairground, a sports ground. It takes a rectangle of whole places of the map (a place is 18 × 18 tiles, a tile about a metre) and stands
once in the world. You say what each of its places is; the kernel lays it flat, builds what stands on it, joins it to the roads and keeps every place
of it within reach on foot.
- A place is one of four parts. \`lot\`: a building of the world stands there (its \`role\`, a common name of it, or a \`model\` of those listed), the rest of
  the place paved with its \`tile\`. \`yard\`: open ground paved whole (a square, a parking, an infield). \`complex\`: a block of buildings the kernel
  weaves from a \`massing\` of the world, on a square of places as large as its ground. \`open\`: the land as it is.
- Its **sheet** is the double mesh of its places: a precinct of w × h places is \`2w + 1\` by \`2h + 1\` cells. \`P\` a place, \`B\` a border between two of its
  places, \`C\` a corner where four of them meet, \`E\` its outer edge, \`X\` outside. For 2 × 2 places: \`EEEEE/EPBPE/EBCBE/EPBPE/EEEEE\`.
  Your program turns every \`P\` into one of your letters; borders and corners you may leave. Its \`values\` begin with a letter for the empty cell
  (\`A\`), then \`PBCEX\`, then your letters. Keep \`symmetry="()"\` where north and south differ, and give \`symmetry="(xy)"\` to the rules that may turn.
- Its **seat** is a way through the middle of its places: a race track, a ring road, an avenue. It runs through the places and across the borders whose
  letters are in \`seat.letters\`: write a letter of your own on each border it crosses. Its \`section\` is strips from one side to the other, the same read
  either way, an even width in all (6 at most where buildings stand beside it). With \`ring\` it is one closed loop: every place of it touches exactly
  two others across a border of the seat. A \`lot\` beside a straight has a long
  front; where the seat turns there is room for a small building only, outside the curve (a lot is at least ${PRECINCT_LOT} tiles a side).
- Buildings are few and plain to recognise: two to four lots, each what the ground needs. The program may draw their places by chance, so that the same
  precinct is not the same in every world.
${MJ}
- Everything belongs to the age of the world and to its people; names in their language, never one that tells of the game.`;

/** What the Council is told of a delve. */
const DELVE_GUIDE = `## A delve
A delve is an underground one goes down into: the crypts under an old church, catacombs, a mine. It lies under a rectangle of whole places of the map (18 × 18
tiles each), on several floors joined by stairs, with one mouth on the ground, and stands once in the world. The kernel digs what everybody walks: the
mouth, the stairs, the corridors from each landing to the next, the galleries under the borders, and gives every hall one door; you say what the
halls are, what stands in them and how they lie on a floor.
- A floor is a grid of **bays** (a bay is 2 × 2 tiles, five a side of a place): \`T\` its landings, \`S\` its galleries between two places, \`O\` its corridors,
  \`e\` a free bay beside them, where the door of a hall may be, \`U\` the other free bays, \`X\` the rock around. Your program writes the letters of your halls on
  \`e\` and \`U\`: start each hall on an \`e\`, then grow it into the \`U\` beside it, within the bays its kind takes. What it leaves free is rock. It may
  write more corridor with \`O\`. Bays of one letter side by side are one hall.
- Its \`values\` begin with a letter for the empty cell (\`Z\`), then \`UeTSOX\`, then the letters of your halls.
- Bound every growth with \`steps\`, so that each floor has a few halls and rock between them: at least two halls a floor.
- Things stand on **spots**, by the names listed: a hall says which, against its rock (\`wall\`) or in its \`middle\`, and how many at most. Leave some halls bare.
${MJ}
- Everything belongs to the age of the world and to its people; names in their language, never one that tells of the game.`;

/** What a request of either family says of its world and of who asks. */
export interface GroundRequest {
  /** What the world is, in a few lines. */
  world: string;
  setting: string;
  ask: GroundAsk;
  /** The kinds a ground of the world's own may be of (`own`), those it has not yet. */
  free: readonly GroundKind[];
  /** The ids no voice may take, and the names of the grounds the world has. */
  taken: ReadonlySet<string>;
  have: readonly string[];
  /** The side of a place. */
  S: number;
  chi?: string;
}

/** What is asked for, in words: the kind its asker's name says, or one of the world's own among those its setting bears. */
function wishLines(req: GroundRequest, sizes: ReadonlyArray<readonly [number, number]> | undefined, what: 'precinct' | 'delve'): string {
  const { ask } = req;
  const fits = sizes ? ` Its land holds ${sizes.map(([w, h]) => `${w} × ${h}`).join(', ')} places (width × height): write it for one of them, the largest it needs.` : '';
  if (ask.kind) return `Write the ${what} the world asks for${ask.by ? `: a land of it is called «${ask.by.name}», and has none yet` : ''}. What it is: ${ask.kind.about}${ask.words?.length ? ` Among its \`names\`: ${ask.words.map((w) => `«${w}»`).join(', ')}.` : ''}${fits}`;
  return `Write one ${what} of this world's own, the one its people would know best. Choose among these kinds, those its age bears and it has not yet, and make it of this world:\n${req.free.map((k) => `- \`${k.key}\` (${k.names.join(', ')}): ${k.about}`).join('\n')}${fits}`;
}

/** The kind an answer is of, where the request leaves it free: the one whose words its names or its key say. */
const kindOf = (req: GroundRequest, answer: unknown): GroundKind | undefined => {
  if (req.ask.kind) return req.ask.kind;
  const a = (answer ?? {}) as { key?: unknown; names?: unknown };
  const said = Array.isArray(a.names) ? a.names.filter((n): n is string => typeof n === 'string').map((n) => n.toLowerCase().trim()) : [];
  return req.free.find((k) => k.key === a.key || k.names.some((n) => said.includes(n.toLowerCase())));
};

export interface PrecinctRequest extends GroundRequest {
  task: PrecinctTask;
  ground: PrecinctGround;
  /** The seed's voices by id: the example, and what stands where no answer holds. */
  seeds: ReadonlyMap<string, PrecinctVoice>;
  /** Why a voice that holds does not stand on the land that asks for it (the kernel's: the world's relief and waters), or nothing. */
  stands?: (v: PrecinctVoice) => string | undefined;
}
export interface PrecinctWritten {
  spec: PrecinctSpec;
  xml: string;
  calls: number;
  /** Whether it is the seed's, in the place of the answers that did not hold; why they did not. */
  fallback?: true;
  why?: string;
}

/** The names of a precinct the world reads, for the fourth wall. */
const precinctWords = (s: PrecinctSpec): string => [s.name, s.place, s.concept, ...(s.names ?? []), ...Object.values(s.places).map((p) => p.concept ?? '')].filter(Boolean).join('. ');

/**
 * Asks the Cartographer for a precinct (the header). Undefined where neither the answers nor the seed's voice hold, with the last reason in `why`.
 */
export async function writePrecinct(c: Council, req: PrecinctRequest): Promise<PrecinctWritten | { why: string }> {
  const { ground } = req;
  const kinds = req.ask.kind ? [req.ask.kind] : req.free;
  const likes = kinds.flatMap((k) => { const v = k.like ? req.seeds.get(k.like) : undefined; const a = v && precinctAnswer(v, ground); return a ? [{ kind: k, answer: a }] : []; });
  const example = likes[0]?.answer ?? [...req.seeds.values()].map((v) => precinctAnswer(v, ground)).find(Boolean);
  const list = (title: string, rows: string[]) => (rows.length ? `## ${title}\n${rows.join('\n')}` : '');
  const prompt = [
    `The world: ${req.world.slice(0, 1200)}`,
    list('The terrains one walks on outdoors (`tile`)', [[...ground.tiles].map(([k, n]) => `\`${k}\` ${n}`).join(', ')]),
    list('The massings a complex is woven from', [...ground.massings].map(([k, m]) => `- \`${k}\` (${m.side} × ${m.side} places): ${m.concept}`)) || '## No complex here: this world weaves none',
    list('Models of the library made for a precinct (`model`)', [...ground.models].map(([k, n]) => `- \`${k}\`: ${n}`)),
    list('The buildings the library has (say one by its exact name as the `concept` of a lot where it is what stands there; else a new common name, and it is built)', (ground.structures ?? []).map((c) => `- ${c}`)),
    list('The environments of the world', [[...ground.environments].join(', ')]),
    list('The great grounds the world has (never again)', req.have.map((n) => `- ${n}`)),
    example ? `## A precinct of another world (an example of the form; yours is of this world)\n${JSON.stringify(example)}` : '',
    wishLines(req, ground.sizes, 'precinct'),
  ].filter(Boolean).join('\n\n');
  let ask = prompt, why = '';
  const read = (answer: unknown): { spec: PrecinctSpec; xml: string; errors: string[] } | { error: string } => {
    const kind = kindOf(req, answer);
    const got = assemblePrecinct(answer, { setting: req.setting, ...(kind ? { kind } : {}), words: req.ask.words ?? [], taken: req.taken }, ground);
    if ('error' in got) return got;
    const errors = judgePrecinct(got.spec, got.xml, ground, { ...(kind ? { kind } : {}), S: req.S });
    const there = errors.length ? undefined : req.stands?.(voiceOf(got.spec, got.xml));
    return { ...got, errors: there ? [there] : errors };
  };
  for (let calls = 1; calls <= 2; calls++) {
    const answer = await c.ask<{ precinct?: unknown }>('cartographer', req.task, ask, precinctSchema, { system: [PRECINCT_GUIDE], temperature: 0.5, ...(req.chi ? { chi: req.chi } : {}), data: { sample: likes[0]?.answer, kind: req.ask.kind ?? req.free[0], sizes: ground.sizes, tiles: [...ground.tiles.keys()], structures: ground.structures } });
    const got = read(answer?.precinct);
    if ('error' in got) why = got.error;
    else {
      const broken = got.errors.length ? undefined : await c.fourthWall(precinctWords(got.spec), req.chi);
      why = broken ? `un nome rompe la quarta parete: ${broken}` : got.errors.slice(0, 4).join('; ');
      if (!why) {
        c.say('cartographer', 'propone', `impianto «${got.spec.name}»: ${got.spec.footprint.join(' × ')} luoghi, ${got.spec.concept}`, undefined, req.task);
        return { spec: got.spec, xml: got.xml, calls };
      }
    }
    c.say('kernel', 'scarta', `impianto: ${why.slice(0, 400)}`, 'cartographer', req.task);
    ask = `${prompt}\n\nYour answer before does not hold: ${why}. Answer again, the whole precinct.`;
  }
  for (const { answer } of likes) {
    const got = read(answer);
    if (!('error' in got) && !got.errors.length) return { spec: got.spec, xml: got.xml, calls: 2, fallback: true, why };
  }
  return { why };
}

export interface DelveRequest extends GroundRequest {
  task: DelveTask;
  ground: DelveGrounds;
  seeds: ReadonlyMap<string, DelveVoice>;
  stands?: (v: DelveVoice) => string | undefined;
}
export interface DelveWritten {
  delve: WrittenDelve;
  calls: number;
  fallback?: true;
  why?: string;
}

const delveWords = (d: WrittenDelve): string => [d.spec.name, d.spec.place, d.spec.concept, ...(d.spec.names ?? []), ...d.units.map((u) => u.name), ...d.plans.map((p) => p.concept)].join('. ');

/**
 * Asks the Cartographer for a delve (the header). An answer whose halls hold and whose program does not, twice, comes in with its floors laid by the
 * kernel's rule; where not even its halls hold, the seed's voice of its kind.
 */
export async function writeDelve(c: Council, req: DelveRequest): Promise<DelveWritten | { why: string }> {
  const { ground } = req;
  const kinds = req.ask.kind ? [req.ask.kind] : req.free;
  const likes = kinds.flatMap((k) => { const v = k.like ? req.seeds.get(k.like) : undefined; return v ? [{ kind: k, answer: delveAnswer(v, ground) }] : []; });
  const example = likes[0]?.answer ?? [...req.seeds.values()].map((v) => delveAnswer(v, ground))[0];
  const prompt = [
    `The world: ${req.world.slice(0, 1200)}`,
    ground.spots.size ? `## The spots something of the library stands on (\`spots[].name\`)\n${[...ground.spots].map(([k, n]) => `- \`${k}\`: ${n}`).join('\n')}` : '## The library has nothing for the halls: leave them bare, without spots',
    req.have.length ? `## The great grounds the world has (never again)\n${req.have.map((n) => `- ${n}`).join('\n')}` : '',
    example ? `## A delve of another world (an example of the form; yours is of this world)\n${JSON.stringify(example)}` : '',
    wishLines(req, ground.sizes, 'delve'),
  ].filter(Boolean).join('\n\n');
  let ask = prompt, why = '', bare: WrittenDelve | undefined;
  const judge = (d: WrittenDelve): { errors: string[]; program?: true } => {
    const proof = judgeDelve(d, ground, req.S);
    const voice = proof.errors.length || !req.stands ? undefined : delveVoiceOf(d);
    const there = voice && req.stands!(voice);
    return there ? { errors: [there] } : proof;
  };
  const read = (answer: unknown): WrittenDelve | { error: string } => {
    const kind = kindOf(req, answer);
    return assembleDelve(answer, { setting: req.setting, ...(kind ? { kind } : {}), words: req.ask.words ?? [], taken: req.taken });
  };
  for (let calls = 1; calls <= 2; calls++) {
    const answer = await c.ask<{ delve?: unknown }>('cartographer', req.task, ask, delveSchema, { system: [DELVE_GUIDE], temperature: 0.5, ...(req.chi ? { chi: req.chi } : {}), data: { sample: likes[0]?.answer ?? example, spots: [...ground.spots.keys()] } });
    const got = read(answer?.delve);
    if ('error' in got) why = got.error;
    else {
      const proof = judge(got);
      const broken = proof.errors.length && !proof.program ? undefined : await c.fourthWall(delveWords(got), req.chi);
      why = broken ? `un nome rompe la quarta parete: ${broken}` : proof.errors.slice(0, 4).join('; ');
      if (!why) {
        c.say('cartographer', 'propone', `ipogeo «${got.spec.name}»: ${got.spec.blocks.join(' × ')} luoghi, ${got.spec.floors} piani, ${got.spec.concept}`, undefined, req.task);
        return { delve: got, calls };
      }
      // Its halls hold, its program does not: kept for the kernel's rule, if the second answer is no better.
      if (!broken && proof.program) {
        const b = withoutProgram(got);
        if (!judge(b).errors.length) bare = b;
      }
    }
    c.say('kernel', 'scarta', `ipogeo: ${why.slice(0, 400)}`, 'cartographer', req.task);
    ask = `${prompt}\n\nYour answer before does not hold: ${why}. Answer again, the whole delve.`;
  }
  if (bare) return { delve: bare, calls: 2, why };
  for (const { answer } of likes) {
    const got = read(answer);
    if (!('error' in got) && !judge(got).errors.length) return { delve: got, calls: 2, fallback: true, why };
  }
  return { why };
}
