// The Architect writes the great work of a land (T846, ADR-0462; workgenesis.ts): a sanctuary, a harbour, the stronghold of another age, whole, where
// a land of the world is led by a role the author's premises say its setting bears (`workPremises`) and the set of its complexes has no quarter of it.
// `genesis.works` at the Genesis, `library.work` with the world on: one answer, the plan with its columns, what every building looks like, what is
// inside. The kernel assembles the quarter (rule 5), reads its names (the fourth wall, rule 0) and proves it (`proveWorkSteps`, rule 2); what does not
// hold goes back once with the reasons. Twice wrong, there is none: the land stays as it is composed without, and the shortfall is said.

import type { Schema } from '../ai/models';
import { MASSING_ROLES } from '../bricks';
import { PALETTE_KEYS, PLINTHS, RELIEF_MOST, ROOF_SHAPES, WINDOW_KINDS, COMPLEX_LIMITS, type ComplexGround, type ComplexModule, type MassingPremises, type WorkPremise } from '../complex';
import { PLAN_LEVELS } from '../complexplan';
import { measureText } from '../massing';
import type { Steps } from '../steps';
import { assembleWork, freeLetters, hasCells, lettersOf, proveWorkSteps, sampleWork, workBays, WORK_LIMITS, WORK_OUTSIDE, WORK_PROOF, WORK_ROOMS, WORK_SEEDS, type WorkAnswer, type WrittenWork } from '../workgenesis';
import type { Council } from './council';

export const WORKS_GENESIS_TASK = 'genesis.works';
export const LIBRARY_WORK_TASK = 'library.work';
export type WorkTask = typeof WORKS_GENESIS_TASK | typeof LIBRARY_WORK_TASK;
/** Its guide, a section of the Sculptor's (ADR-0239): the universe's, else the few lines below. */
export const WORK_GUIDE_PATH = 'prompts/agents/sculptor/work.md';
/** How many great works a Genesis writes at most: what is left the library asks for, with the world on. */
export const GENESIS_WORKS = 2;

const STR = (description: string): Schema => ({ type: 'STRING', description });
const INT = (description: string): Schema => ({ type: 'INTEGER', description });
const BOOL = (description: string): Schema => ({ type: 'BOOLEAN', description });
const PALETTE_NOTE: Record<(typeof PALETTE_KEYS)[number], string> = {
  wall: 'the walls', wall2: 'the plinth, the steps, the pillars', trim: 'cornices, sills, the caps of the parapets', frame: 'the window frames', shutter: 'the shutters', roof: 'the roof', roof2: 'the roof in shade',
  terrace: 'the terraces, the way on a wall', core: 'the walls of the stair', slab: 'the floors', accent: 'beams, iron, brass', sign: 'what little is painted',
};

export function workSchema(ground: ComplexGround): Schema {
  const storey = (what: string): Schema => ({ type: 'ARRAY', items: { type: 'STRING' }, description: `${what}: 1-${WORK_LIMITS.storeyRooms} keys of "rooms", the largest first` });
  return {
    type: 'OBJECT',
    properties: {
      work: {
        type: 'OBJECT',
        properties: {
          key: STR(`a short English key, lower case, at most ${WORK_LIMITS.id - 2} letters (sanctuary, dockyard)`),
          concept: STR(`what the people of the world call such a work, in the language of the world, at most ${COMPLEX_LIMITS.concept} characters`),
          program: STR('the MarkovJunior XML program of the plan, root <sequence values="ASUO…" symmetry="(xy)">, in letters of your own'),
          columns: {
            type: 'ARRAY',
            description: 'what stands on every letter of your own the program writes',
            items: { type: 'OBJECT', properties: { letter: STR('the letter'), up: STR(`the letters of the massing from the ground up, at most ${WORK_LIMITS.layers[ground]} ("HR", "iIW", "qkkT"); open ground "G", "Y" or "S"`), building: STR('the key of the building it is of; none for open ground') }, required: ['letter', 'up'] },
          },
          outside: { type: 'STRING', enum: Object.keys(WORK_OUTSIDE), description: 'what the land round the work is, to the edge of its lot' },
          buildings: {
            type: 'ARRAY',
            description: `its buildings, 1-${WORK_LIMITS.buildings}: every column of one looks the same; the columns of one key side by side are one building`,
            items: {
              type: 'OBJECT',
              properties: {
                key: STR(`a short English key, at most ${WORK_LIMITS.key} letters`),
                name: STR('what one sees of it, in the language of the world: its material, its windows, its roof'),
                part_of: STR('the key of the building it is a part of, with one plan and no wall between (the towers of a wall, its gate); none for a building of its own'),
                encloses: BOOL('true for a wall that closes a court: a bay deep, nobody lives in it, its terraces are one way walked from tower to tower'),
                court: BOOL('true if one enters it only from a court closed all round, through a gate'),
                merlons: BOOL('only for what defends, with court: merlons on its terraces'),
                relief: INT(`voxels its walls stand out toward the land, 0-${RELIEF_MOST} (a tower out of the line of its wall)`),
                cells: BOOL('true for cells under it, where the set has them'),
                window: { type: 'STRING', enum: [...WINDOW_KINDS], description: 'its window; slit only with court' },
                sill: INT('voxels from the floor to the sill, 3-20 (a storey is 32)'),
                height: INT('the height of the window, 4-24; sill + height at most 30'),
                width: INT('its width, 4-20 (a bay is 32)'),
                roof: { type: 'STRING', enum: [...ROOF_SHAPES], description: 'over its columns that end in F' },
                slope: { type: 'STRING', enum: ['1', '0.5'] },
                chimneys: INT('0-4'),
                cornice: { type: 'STRING', enum: ['cornice', 'plain', 'eaves', 'none'] },
                plinth: { type: 'STRING', enum: [...PLINTHS] },
                texture: { type: 'STRING', enum: ['smooth', 'stone', 'brick', 'concrete'] },
                clock: BOOL('a clock on its top storey'),
                lantern: BOOL('a lantern on its dome'),
                palette: { type: 'OBJECT', description: 'rrggbb', properties: Object.fromEntries(PALETTE_KEYS.map((k) => [k, STR(PALETTE_NOTE[k])])), required: [...PALETTE_KEYS] },
                ground: storey('its ground storey'),
                first: storey('the storey over it, where others are above'),
                upper: storey('the storeys above'),
                top: storey('the top storey'),
              },
              required: ['key', 'name', 'window', 'sill', 'height', 'width', 'texture', 'palette'],
            },
          },
          rooms: {
            type: 'ARRAY',
            description: `its kinds of room, 1-${WORK_LIMITS.rooms}`,
            items: { type: 'OBJECT', properties: { key: STR(`a short English key, at most ${WORK_LIMITS.key} letters`), name: STR('what its people call it, with its article, in the language of the world («il refettorio»)'), use: { type: 'STRING', enum: [...WORK_ROOMS], description: 'what it is for, which says its furniture; home: rooms where a family lives' } }, required: ['key', 'name', 'use'] },
          },
          bare: { type: 'NUMBER', description: 'the share of the places for things outdoors left empty, 0-1 (0.5 a tidy court)' },
          most: INT('how many of the same thing outdoors at most, 1-8'),
        },
        required: ['key', 'concept', 'program', 'columns', 'outside', 'buildings', 'rooms'],
      },
    },
    required: ['work'],
  };
}

/** The kernel's guide where the universe has none (one born before T846). */
const GUIDE = `## A great work
You write a great work whole: one plan, a few buildings that belong together, what is inside them. It stands once in its land and is seen from afar: it
has a tall part and low ones, a court, a way in. A seed must give another work of the same kind.`;

/** How the answer is read: the ground, the letters, the columns, the storeys (what the kernel does with each); the same for every work of a ground. */
function format(mod: ComplexModule, ground: ComplexGround): string {
  const n = workBays(ground), most = WORK_LIMITS.layers[ground], have = lettersOf(mod.spec);
  const letters = Object.entries(MASSING_ROLES).filter(([c]) => have.has(c) && !'AN'.includes(c)).map(([c, r]) => `\`${c}\` ${r}`).join(', ');
  return `## The plan
The ground is ${n} × ${n} bays (a bay is 2 × 2 tiles, a tile about a metre, a storey ${mod.storey} voxels)${ground === 'block' ? ', the lot of 2 × 2 places' : ', the lot of one place: a work is drawn in the 5 × 5 inside'}. The kernel prepares it: \`O\` the ring of bays on the edge, where nothing may stand; \`U\` inside, where you draw${ground === 'block' ? '; \`S\` a cross of streets through the middle, which a work one ground only gives back with a first `<prl in="S" out="U"/>`' : ''}.
Your program draws only the plan, on the ground: MarkovJunior XML with mxgmn's semantics (\`one\`, \`all\`, \`prl\`, \`markov\`, \`sequence\`, \`field\`; \`/\` between rows; \`*\` anything, in \`out\` left as it is; \`<union symbol="~" values="wt"/>\` a letter for several). Every rule must end: a node that could run forever has \`steps\`. The root is \`<sequence values="ASUO…" symmetry="(xy)">\`: \`A\` the air, then \`S U O\`, then your letters, among these: ${freeLetters().join(' ')}. A letter for each kind of column. Beside them you may write \`Y\` yard, \`G\` garden, \`S\` street, and an outdoor stair: its foot \`x\` and its head \`u\` in a row, the head against a wall that ends in \`R\` one storey up. At most ${COMPLEX_LIMITS.program / 10} characters.
What it leaves of \`U\` and \`O\` is the land outside (\`outside\`).
## The columns
On every letter of your own you say in \`columns\` what stands, from the ground up, in the letters of the massing: ${letters}. The kernel raises them. At most ${most} letters a column, the roof one of them. Only these stand:
- rooms: \`H\`, then \`B\` a storey, then \`F\` (under a pitched roof) or \`R\` (a terrace);
- the stair of a building of two storeys or more, two bays side by side: the landing \`q\`, \`k\` a storey, then \`T\` onto a terrace or \`jF\` under the roof; the flights \`Q\`, \`K\` a storey, then \`V\` or \`JF\`. Both as tall as the rooms: beside \`HBBR\` stand \`qkkT\` and \`QKKV\`, beside \`HBF\` stand \`qjF\` and \`QJF\`;
- the landing opens only on the side away from its flights: there, in their line, on every storey, a room of the same building, and beyond \`T\` a terrace \`R\` of it;
- a tower in one bay, its stair winding inside: \`i\`, \`I\` a storey, \`W\` its lookout. It opens to the three sides before its stair, so a way on a wall passes through it. A wall \`HR\` is reached by towers \`iIW\` in its line, or by an outdoor stair;
- the gate: \`poR\` (two storeys, a terrace over them), one bay in a straight stretch of the wall between two towers \`iIIW\`, which reach that terrace; before it and behind it, open ground.
## How a building stands
- Every room has a way in: another room of its building beside it, the landing that opens on it, or, on the ground, the court or the street. Every storey over the ground is reached by its own stair. The kernel walks ${WORK_SEEDS} seeds from the outside to every room and along every way on a wall, and one seed that fails sends the work back.
- A building one lives in is at least 2 × 2 bays; a wall that \`encloses\` may be one bay deep. A tower of one bay is \`part_of\` the building it stands against (the bell tower of a church, the tower of a wall): alone it is too small to be there. A corner of a wall is a bay of it, never two bays that touch only at a corner.
- Two buildings side by side have a wall between them and each its own way in. Leave open ground before the door of each.
- With \`court\`, one enters only from ground closed all round, reached through the gate: without a wall that closes the ring there is no court, and no building may say it. A work with no wall (warehouses round an open yard, a church on its square) says \`court\` nowhere and has no gate.
- The buildings cover at least ${Math.round(WORK_PROOF.density * 100)} % of the ground, every one of them is there at almost every seed, and ${WORK_SEEDS} seeds give at least ${WORK_PROOF.shapes} different plans.
## The buildings
Each looks one way: say it as its people see it, in this world's materials. What reads on a wall (\`trim\`, \`frame\`, \`roof\`) stands far from the colour of the wall (the three channels together at least 64 apart), and the wall is never the blue of glass (4f7fa8). \`merlons\` and \`slit\` are of what defends.${hasCells(mod) ? '' : ' There are no cells here: leave `cells` out.'}
## The storeys
Say for every building (not for a \`part_of\` another) the rooms of its \`ground\` and of the storeys above (${PLAN_LEVELS.map((l) => `\`${l}\``).join(', ')}; one left out is as \`upper\`), by the keys of your \`rooms\`. A storey of two or three bays holds one room, of six two or three. \`home\` wants a storey of four bays at least, whole. Every use is there because somebody of the work needs it.`;
}

export interface WorkRequest {
  task: WorkTask;
  mod: ComplexModule;
  /** The module's files (`moduleFiles`), its manifest as it is read. */
  files: Readonly<Record<string, string>>;
  man: Record<string, unknown>;
  premise: WorkPremise;
  ground: ComplexGround;
  /** The land that asks for it. */
  land: { name: string; description?: string; environment?: string };
  /** What the world is, in a few lines; the Artist's style guide. */
  world: string;
  style: string;
  /** A work of another role or of another age, as an answer (`workAnswerOf`: the castle). */
  example?: WorkAnswer;
  /** The names of the great works the world has. */
  have: readonly string[];
  guide?: string;
  model?: string;
  chi?: string;
  /** Runs the proof: in the world a turn between its steps. */
  run: <T>(steps: Steps<T>) => Promise<T>;
}

export interface WorkWritten {
  work: WrittenWork;
  premises: MassingPremises;
  calls: number;
}

/** Every text of a work somebody of the world reads. */
const wordsOf = (w: WrittenWork): string => [w.quarter.concept, ...w.typologies.map((t) => t.name), ...w.units.map((u) => u.name)].join('. ');

/** Asks the Architect for a great work (the header): the work with the premises it keeps, or why neither answer holds. */
export async function writeWork(c: Council, req: WorkRequest): Promise<WorkWritten | { why: string }> {
  const { mod, ground, premise } = req;
  const wish = { premise, ground };
  const example = req.example ?? sampleWork(wish);
  const prompt = [
    `The world: ${req.world.slice(0, 1200)}`,
    req.style.trim() ? `The style of its buildings: ${req.style.slice(0, 1200)}` : '',
    req.have.length ? `The great works it has: ${req.have.map((n) => `«${n}»`).join(', ')}.` : '',
    `## A great work of another land (an example of the form; yours is another thing)\n${JSON.stringify({ work: example })}`,
    `Write the great work of the land «${req.land.name}»${req.land.environment ? ` (${req.land.environment})` : ''}${req.land.description ? `: ${req.land.description.slice(0, 500)}` : ''}\nWhat it is: ${premise.about}. Of this world and of this land: not the example with other names. It is ${premise.beside ? 'beside what that land already has on its ground' : 'the one thing that land is known for'}.`,
  ].filter(Boolean).join('\n\n');
  const system = [`${req.guide ?? GUIDE}\n\n${format(mod, ground)}`];
  let ask = prompt, why = '';
  for (let calls = 1; calls <= 2; calls++) {
    const answer = await c.ask<{ work?: unknown }>('sculptor', req.task, ask, workSchema(ground), { system, specialty: 'architect', temperature: 0.4, ...(req.model ? { model: req.model } : {}), ...(req.chi ? { chi: req.chi } : {}), data: { sample: sampleWork(wish), role: premise.role, ground } });
    const work = assembleWork(answer?.work, wish, mod);
    if ('error' in work) why = work.error;
    else {
      const broken = await c.fourthWall(wordsOf(work), req.chi);
      const proof = broken ? undefined : await req.run(proveWorkSteps(mod, req.files, req.man, work));
      if (proof && !proof.errors.length && proof.premises) {
        c.say('sculptor', 'propone', `grande opera «${work.quarter.concept}» (${work.quarter.name}): ${measureText(proof.measures)}, ${proof.shapes} piante in ${proof.measures.length} semi`, undefined, req.task);
        return { work, premises: proof.premises, calls };
      }
      why = broken ? `un nome rompe la quarta parete: ${broken}` : proof!.errors.slice(0, 5).join('; ');
    }
    c.say('kernel', 'scarta', `grande opera: ${why.slice(0, 400)}`, 'sculptor', req.task);
    ask = `${prompt}\n\nYour answer before does not hold: ${why}. Answer again, the whole work.`;
  }
  return { why };
}
