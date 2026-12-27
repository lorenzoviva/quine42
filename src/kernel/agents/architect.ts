// The Architect writes the massing of its universe (T594, M4 of docs/design/strutture-modulari.md § 11; ADR-0301; D2 A to T568: the Council
// writes the massings, the kernel keeps the set, the masks, the stitching and the two passes). The Architect is the Sculptor's trade of the
// structures (ADR-0239): here it writes no model, but the program of the distribution of the mass of the quarters (the author's D9: a part
// of the module, as the set): what every bay of the lot of a place is, the layer of the buildings with a class a building, and the weights
// of the typologies the kernel draws by (`withChoice`). It says what its massing promises (the premises), and the kernel measures it on the
// seeds of proof against those and the author's for the universe (`proveMassing`): what does not hold goes back once with the reason.

import type { Schema } from '../ai/models';
import { MASSING_ROLES, WALL_LETTERS } from '../bricks';
import { COMPLEX_LIMITS, GROUND_BAYS, PREMISE_KEYS, PREMISE_RANGE, premisesErrors, type ComplexModule, type MassingPremises, type MassingSpec } from '../complex';
import { BUILDING_CLASSES, MASSING_WEAVE_SEEDS, measureText, premisesFor, premisesText, proveMassing, withChoice, type MassingMeasure } from '../massing';
import type { Council } from './council';

export const MASSING_TASK = 'genesis.massing';
/** Its guide, a section of the Sculptor's (ADR-0239): the universe's, else the kernel's below. */
export const MASSING_GUIDE_PATH = 'prompts/agents/sculptor/massing.md';

/** The ground the Architect writes for now (D4 A: the tower on the lot of a place; a block's proof would weave 480 × 480 voxels). */
const GROUND = 'lot' as const;

/** What the Architect may say of its premises, flat (a schema the models keep): each the bound of a premise of `MassingPremises`. */
const PREMISE_FIELDS: Record<string, [(typeof PREMISE_KEYS)[number], 'min' | 'max']> = {
  storeysMin: ['storeys', 'min'],
  storeysMax: ['storeys', 'max'],
  footprintMin: ['footprint', 'min'],
  footprintMax: ['footprint', 'max'],
  buildingsMin: ['buildings', 'min'],
  buildingsMax: ['buildings', 'max'],
  touchingMin: ['touching', 'min'],
  touchingMax: ['touching', 'max'],
  greenMin: ['green', 'min'],
  greenMax: ['green', 'max'],
};

export function massingSchema(typologies: readonly string[]): Schema {
  return {
    type: 'OBJECT',
    properties: {
      name: { type: 'STRING', description: 'a simple name: lowercase letters, digits and dashes, at most 40' },
      concept: { type: 'STRING', description: `what the people of the world call such a quarter, in the language of the world, at most ${COMPLEX_LIMITS.concept} characters` },
      layers: { type: 'INTEGER', description: `layers of bays over the ground storey included (the storeys and the roofs), 2 to ${COMPLEX_LIMITS.layers}; the grid has one more on top, the layer of the buildings` },
      program: { type: 'STRING', description: 'the MarkovJunior XML program of the massing, root <sequence values="ASUO…" symmetry="(xy)">' },
      weights: {
        type: 'ARRAY',
        description: 'how often each typology is drawn for a building, 0-1; a typology left out is never drawn',
        items: { type: 'OBJECT', properties: { typology: { type: 'STRING', enum: [...typologies] }, weight: { type: 'NUMBER' } }, required: ['typology', 'weight'] },
      },
      premises: {
        type: 'OBJECT',
        description: 'what your massing promises, measured by the kernel on six seeds: storeys and footprint (bays) of every building, buildings of every seed, touching (the share of the buildings beside another) and green (the share of the free ground that is garden) on average',
        properties: Object.fromEntries(Object.keys(PREMISE_FIELDS).map((k) => [k, { type: PREMISE_RANGE[PREMISE_FIELDS[k][0]].whole ? 'INTEGER' : 'NUMBER' }])),
      },
    },
    required: ['name', 'concept', 'layers', 'program', 'weights'],
  };
}

/** The premises an answer declares, from its flat fields; undefined fields say nothing. */
export function declaredPremises(raw: unknown): MassingPremises {
  const out: MassingPremises = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [field, [k, side]] of Object.entries(PREMISE_FIELDS)) {
    const v = (raw as Record<string, unknown>)[field];
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    out[k] = { ...out[k], [side]: v };
  }
  return out;
}

/** A massing as the module keeps it, with its program (the choice in it). */
export interface WrittenMassing {
  spec: MassingSpec;
  xml: string;
  measures: MassingMeasure[];
  calls: number;
}

/** What an answer is, or why the kernel cannot read it. */
export function readMassing(raw: unknown, mod: ComplexModule, taken: ReadonlySet<string>): { spec: MassingSpec; xml: string } | { error: string } {
  if (!raw || typeof raw !== 'object') return { error: 'la risposta non è un oggetto' };
  const a = raw as Record<string, unknown>;
  let name = typeof a.name === 'string' ? a.name.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 36) : '';
  if (!name) return { error: 'name, un nome semplice' };
  for (let n = 2; taken.has(name); n++) name = `${name.replace(/-\d+$/, '')}-${n}`;
  const concept = typeof a.concept === 'string' ? a.concept.trim().slice(0, COMPLEX_LIMITS.concept) : '';
  if (!concept) return { error: 'concept, ciò che il mondo chiama un quartiere così' };
  if (typeof a.program !== 'string' || !a.program.trim()) return { error: 'program, il programma della massa' };
  const weights: Record<string, number> = {};
  if (Array.isArray(a.weights)) for (const w of a.weights) if (w && typeof w === 'object' && typeof (w as { typology?: unknown }).typology === 'string') weights[(w as { typology: string }).typology] = Number((w as { weight?: unknown }).weight);
  const declared = declaredPremises(a.premises);
  const bad = premisesErrors(declared);
  if (bad.length) return { error: bad.slice(0, 3).join('; ') };
  let xml: string;
  try {
    xml = withChoice(a.program.trim(), mod.typologies, weights);
  } catch (e) {
    return { error: (e as Error).message };
  }
  // The shares of the storeys stay the module's (T689), and so do the attics (T728): what the author changes there holds for this massing too.
  const { storeyShares: _shares, attic: _attic, ...premises } = premisesFor(mod, { premises: declared });
  const spec: MassingSpec = { name, concept, ground: GROUND, program: `massings/${name}.xml`, layers: typeof a.layers === 'number' ? Math.round(a.layers) : NaN, weight: 1, ...(Object.keys(premises).length ? { premises } : {}) };
  return { spec, xml };
}

/** The kernel's guide when the universe has none (a universe of before T594). */
const GUIDE = `## The massing
You write the program of the distribution of the mass of a quarter: on the grid of bays of the lot of a place, what every bay is. The
kernel weaves the structural set of the universe on it (rooms, doors, stairs, gardens), gives every building its typology (the look) and
dresses the facades and the roofs; you decide only the mass: where the buildings stand, how many storeys, where their stairs go up, what
the free ground is. A seed must give another quarter of the same kind. The stairs open only where the bricks have their doors: the
landing of the core away from its flights, onto a room of its building; every room has a way in and a ceiling.`;

/** The letters a massing leaves, as the Architect reads them. */
const rolesText = () => Object.entries(MASSING_ROLES).filter(([ch]) => !WALL_LETTERS.has(ch)).map(([ch, r]) => `- \`${ch}\` ${r}`).join('\n');

/**
 * The program the local models write and the example of a universe whose module has none of its own: houses of two storeys apart in their
 * gardens, each in a corner of the lot (two or three on every seed: the lot of a place is a small quarter, T615).
 */
export function sampleMassing(): string {
  // A house in a corner: the ring on two sides, its border on the other two free (the street, a free bay: never another house).
  const corner = (inner: string[]) => {
    const h = inner.length, w = inner[0].length;
    const rows: string[] = [], out: string[] = [];
    for (let y = 0; y < h + 2; y++) {
      let r = '', o = '';
      for (let x = 0; x < w + 2; x++) {
        const inside = x > 0 && y > 0 && x <= w && y <= h;
        r += x === 0 || y === 0 ? 'O' : inside ? 'U' : '[USO]';
        o += inside ? inner[y - 1][x - 1] : '*';
      }
      rows.push(r), out.push(o);
    }
    return `<rule in="${rows.join('/')}" out="${out.join('/')}"/>`;
  };
  return `<sequence values="ASUOGHBFqQjJbwW" symmetry="(xy)">
  <!-- the houses, apart, in the corners of the lot: their border is the ring, the street or a free bay, never another house; the one with
       the stair core first (its cellar, T689: in a universe that lowers some houses to one storey, a core stays on most seeds) -->
  <one steps="1">
    ${corner(['bb', 'wb', 'Wb'])}
  </one>
  <one steps="2">
    ${corner(['bb', 'wb', 'Wb'])}
    ${corner(['bb', 'bb', 'bb'])}
    ${corner(['bb', 'bb'])}
  </one>
  <!-- the layer of the buildings (z = 4, the top): every house its class, b -->
  <prl>
    <rule in="A A A A b" out="b A A A b"/>
    <rule in="A A A A w" out="b A A A w"/>
    <rule in="A A A A W" out="b A A A W"/>
  </prl>
  <!-- up: two storeys, the stair core to the top under the roof, the slab of the pitched roof -->
  <prl>
    <rule in="A A b" out="F B H"/>
    <rule in="A A w" out="F j q"/>
    <rule in="A A W" out="F J Q"/>
  </prl>
  <prl in="U" out="G"/>
  <prl in="O" out="S"/>
</sequence>`;
}

/** The module's example for the Architect: a massing of a lot under the contract's semantics, else the sample; the kernel's choice stripped. */
function exampleOf(mod: ComplexModule, files: Readonly<Record<string, string>>): string {
  const m = mod.massings.find((x) => x.ground === GROUND && x.flow === undefined && (files[mod.dir + x.program]?.length ?? Infinity) < 6000);
  const xml = (m && files[mod.dir + m.program]) || sampleMassing();
  return xml.replace(/<!--[\s\S]*?-->\s*/g, '').replace(/\s*<markov>\s*<color symbol="#1[\s\S]*<\/markov>/, '').replace(/#1\d\d/g, '');
}

export interface MassingRequest {
  mod: ComplexModule;
  /** The task it is asked as: the Genesis's (`genesis.massing`), or with the world on for a region (`massing.write`, T595). */
  task?: string;
  /** What a region asks for (T595): the quarter it wants, in its words; absent, a new kind for the world. */
  wish?: { region: string; concept: string; look: string };
  /** The module's files (`moduleFiles`). */
  files: Readonly<Record<string, string>>;
  /** What the world is, in a few lines (the bible's head, the theme). */
  world: string;
  guide?: string;
  model?: string;
  chi?: string;
}

/**
 * Asks the Architect for a massing of the universe (`genesis.massing`): the grid, the letters, the premises, the typologies and an example in
 * the prompt; the answer read (`readMassing`), the choice added, proved (`proveMassing`, with the wave of the set); what does not hold goes
 * back once with the reason. Undefined if the second answer does not hold either.
 */
export async function writeMassing(c: Council, req: MassingRequest): Promise<WrittenMassing | undefined> {
  const { mod, files } = req;
  const taken = new Set(mod.massings.map((m) => m.name));
  const premises = premisesFor(mod, {});
  const n = GROUND_BAYS[GROUND];
  const lines = [
    `The world: ${req.world.slice(0, 1200)}`,
    `## The grid
The lot of a place: ${n} × ${n} bays (a bay is 2 × 2 tiles, ${mod.storey} voxels a storey), x and y on the ground, z up; z = 0 is the ground storey. The kernel prepares it: \`O\` on the ring of bays around the lot (it must end as street, \`S\`), \`U\` inside, where you work; every layer above is \`A\` (the air). The grid has \`layers\` layers of bays (z = 0 to layers − 1) and one more on top, z = layers: the layer of the buildings.`,
    `## The letters a bay may end as (below the layer of the buildings, nothing else)\n${rolesText()}`,
    `## How a building stands
- Its columns: a room on the ground (\`H\`, or \`P\` a portico or pilotis), rooms above (\`B\`), then its top: \`F\` the slab under a pitched roof, or \`R\` a terrace, only where a stair leads (the turret \`T\` \`V\` of its core).
- The turret opens only from its landing: its door is on the side of \`T\` away from \`V\`, so in the core's line, beyond \`T\`, on the same layer, there must be a terrace \`R\` (a turret with terraces only beside it opens on nothing, and the massing does not come in). A building with a turret is at least three bays long in the core's direction: \`R T V\` on top, rooms under that \`R\`.
- Every building of two storeys or more has its stair core: two bays side by side, the landing and the flights (\`q\` \`Q\` on the ground, \`k\` \`K\` a storey, \`j\` \`J\` the top under the roof with \`F\` over them, or \`T\` \`V\` the turret onto the terrace), or rooms with the stair inside (two storeys at most).
- The core's landing opens only away from its flights, as the turret: the door of \`q\` \`k\` \`j\` is on the side away from \`Q\` \`K\` \`J\`, so in the core's line, beyond the landing, on the same layer, there must be a room of the same building (\`H\` \`B\`; on the ground also the street, a yard, a garden): never the air, a flight, another building. A core at the end of a building has its flights toward the end and its landing toward the rooms, on every storey.
- The core goes up segment over segment, in the same two columns: over \`q\` and \`k\` a \`k\`, a \`j\` or a \`T\`; over \`Q\` and \`K\` a \`K\`, a \`J\` or a \`V\`.
- Every room has a way in: beside every \`H\` and \`B\`, on the same layer, a room of its own building, the landing whose door faces it, a terrace, or (on the ground) the street, a yard, a garden. A room whose other sides are only the air, the flights of the core and another building (a corner between the core and the neighbour) has none.
- A ceiling over every room, portico and top of the core (\`H\` \`B\` \`P\` \`j\` \`J\`): a room above, \`F\` or \`R\`, never the air nor a segment of the core; a ground room with nothing above it gets its \`F\` or its \`R\`.
- The kernel checks these on your letters before it weaves, seed by seed, and tells you the bay that breaks them.
- An outdoor stair only where you put it: its foot \`x\` and its head \`u\` on the ground, in a row toward the house (the head against a room of the first storey), \`z\` over the foot and \`Z\` over the head; few, the houses are entered from the street and climbed inside.
- The free ground: \`G\` garden, \`Y\` yard, \`S\` street or lane.`,
    `## The layer of the buildings
On the top layer, over every column of a building, one letter among ${BUILDING_CLASSES.map((x) => `\`${x}\``).join(' ')}: the same letter for the whole building, two buildings side by side two letters (else they are one). Put those letters in \`values\`; the kernel adds the choice of every building's typology by your weights (do not write it).`,
    `## The program
MarkovJunior XML with mxgmn's semantics (\`one\`, \`all\`, \`prl\`, \`markov\`, \`sequence\`; 3D rules with \`/\` between rows and a space between layers, the bottom layer last). The root is \`<sequence values="ASUO…" symmetry="(xy)">\`: the values begin with \`A S U O\`, as the kernel prepares them, then every letter you use (the classes too). Every rule must end: a node that could run forever has \`steps\`. At most ${COMPLEX_LIMITS.program} characters.`,
    `## The premises of this universe (the kernel measures them on six seeds; a massing that breaks one does not come in)\n${premisesText(premises)}`,
    `## The weave\nThe kernel weaves the module's set on your massing at ${MASSING_WEAVE_SEEDS.length} seeds, each on its own: a massing whose wave does not close at one of them is fragile and does not come in.`,
    `## The typologies of its buildings\n${mod.typologies.map((t) => `- \`${t.id}\` (${t.use}): ${t.name}`).join('\n')}`,
    `## A massing of this universe (an example, its choice taken away)\n${exampleOf(mod, files)}`,
    req.wish
      ? `Write a NEW massing on the lot of a place for the region «${req.wish.region}», which asks for «${req.wish.concept}»: ${req.wish.look}. Another kind than the example, within the premises. Say what it promises.`
      : `Write a NEW massing for the quarters of this world on the lot of a place: another kind than the example (how the buildings stand, how tall, how close, what the free ground is), as this world would build them, within the premises. Say what it promises.`,
  ];
  const prompt = lines.join('\n\n');
  const system = [req.guide ?? GUIDE];
  const schema = massingSchema(mod.typologies.map((t) => t.id));
  let ask = prompt;
  const task = req.task ?? MASSING_TASK;
  for (let calls = 1; calls <= 2; calls++) {
    const answer = await c.ask<unknown>('sculptor', task, ask, schema, { system, specialty: 'architect', temperature: 0.4, ...(req.model ? { model: req.model } : {}), ...(req.chi ? { chi: req.chi } : {}), data: { setting: mod.setting, ground: GROUND, typologies: mod.typologies.map((t) => t.id), sample: sampleMassing() } });
    const read = readMassing(answer, mod, taken);
    let why: string;
    if ('error' in read) why = read.error;
    else {
      const broken = await c.fourthWall(read.spec.concept);
      const proof = broken ? { errors: [`il nome rompe la quarta parete: ${broken}`], measures: [] } : proveMassing(mod, files, read.spec, read.xml, { weave: true });
      if (!proof.errors.length) {
        c.say('sculptor', 'propone', `massa «${read.spec.concept}» (${read.spec.name}): ${measureText(proof.measures)}`, undefined, task);
        return { spec: read.spec, xml: read.xml, measures: proof.measures, calls };
      }
      why = `${proof.errors.slice(0, 4).join('; ')}${proof.measures.length ? ` (misure: ${measureText(proof.measures)})` : ''}`;
    }
    c.say('kernel', 'scarta', `massa: ${why.slice(0, 300)}`, 'sculptor', task);
    ask = `${prompt}\n\nYour answer before does not hold: ${why}. Answer again, the whole massing.`;
  }
  return undefined;
}
