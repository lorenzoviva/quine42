// The Architect writes the underground of its universe (T614, U4 of docs/design/sottosuolo-a-blocchi.md § 7; ADR-0317; D5 A to T598: as the
// massing above, M4/ADR-0301): at the Genesis, for the massing it has just written on the lot of a place, the program of its underground
// (`massings[].under`, MarkovJunior on the grid the kernel prepares under a complex, src/kernel/complexunder.ts), within the author's
// premises for the universe's undergrounds (`underPremises` of the module: the networks it may dig, the share of the cores with a cellar).
// The kernel proves it (`proveUnder`: the complex woven whole on the seeds of proof, the mouths, the world's cellar rule and the walk into
// every bay under the ground, the premises): what does not hold goes back once with the reason. The seed's programs are written by hand
// (tools/bricks/undermassing.ts); this is the universe's.

import type { Schema } from '../ai/models';
import { UNDER_ROLES } from '../bricks';
import type { ComplexModule, MassingSpec, UnderPremises } from '../complex';
import { UNDER_INPUT, UNDER_LIMITS } from '../complexunder';
import { UNDER_PROOF_SEEDS, proveUnder, underMeasureText, underPremisesOf, underPremisesText, type UnderMeasure } from '../massing';
import type { Council } from './council';

export const UNDER_TASK = 'genesis.under';
/** Its guide, a section of the Sculptor's (ADR-0239): the universe's, else the kernel's below. */
export const UNDER_GUIDE_PATH = 'prompts/agents/sculptor/under.md';

export const underSchema: Schema = {
  type: 'OBJECT',
  properties: {
    program: { type: 'STRING', description: 'the MarkovJunior XML program of the underground, root <sequence values="Ew…" symmetry="(xy)">' },
    note: { type: 'STRING', description: 'what lies under the quarter, in a line, in the language of the world' },
  },
  required: ['program'],
};

/** The program of the underground of a massing, as the module keeps it. */
export interface WrittenUnder {
  /** Its path in the module (`massings/<name>.xml`), the massing's `under`. */
  path: string;
  xml: string;
  measures: UnderMeasure[];
  calls: number;
}

/** The path of the program of the underground of a massing written at the Genesis: its own, never the massing's (a simple name of 40 at most). */
export const underPathOf = (massing: string): string => `massings/under-${massing.slice(0, 33)}.xml`;

/** The colours of the buildings, the cellars grown under each (the seed's letters: one cellar letter a colour). */
const COLOURS = UNDER_INPUT.colours;
const CELLARS = 'ADHJOR';

/**
 * The program the local models write and the example of a universe whose module has none of its own (T614): on the lot of a place, the
 * networks its premises allow — the service stair of the sewer on the lane beside a seam and the sewer grown from it, its manholes; the
 * cellars under every core that goes down, grown under their building — as the seed's programs do (they under three cores in four).
 */
export function sampleUnder(p: UnderPremises): string {
  const sewer = p.nets.includes('sewer'), cellar = p.nets.includes('cellar');
  const out = [`<sequence values="Ew${COLOURS}LlTtYyBNFWsZMQqC${CELLARS}" symmetry="(xy)">`];
  out.push('  <union symbol="@" values="TtLl"/>');
  if (sewer)
    out.push(
      '  <!-- the mouth first: the service stair of the sewer on the lane beside a seam, its landing\'s door on it -->',
      '  <one in="*ll wEE" out="*** WsZ" steps="1"/>',
      '  <!-- the sewer from the seam of its stair; what no stair reaches stays earth -->',
      '  <all in="Ww" out="WW"/>',
      '  <!-- the manholes on the straight run, three bays apart at least -->',
      '  <one in="**@** WWWWW" out="***** **M**" steps="2"/>',
    );
  out.push('  <prl in="w" out="E"/>');
  if (cellar) {
    out.push('  <!-- the cellars: the foot of the stair under a core that goes down (its flights F, its landing N), its door on the building (B) -->', '  <prl>');
    for (let i = 0; i < COLOURS.length; i++) out.push(`    <rule in="FNB ${COLOURS[i].repeat(3)}" out="*** Qq${CELLARS[i]}"/>`);
    out.push('  </prl>', '  <!-- grown under the same building only (its colour), two bays at most from the door -->', '  <prl steps="2">');
    for (let i = 0; i < COLOURS.length; i++) out.push(`    <rule in="${CELLARS[i]}${COLOURS[i]}" out="${CELLARS[i]}${CELLARS[i]}" p="0.5"/>`);
    out.push('  </prl>', '  <prl>');
    for (const c of CELLARS) out.push(`    <rule in="${c}" out="C"/>`);
    out.push('  </prl>');
  }
  out.push('  <!-- the colours of the buildings back to the earth -->', '  <prl>');
  for (const c of COLOURS) out.push(`    <rule in="${c}" out="E"/>`);
  out.push('  </prl>', '</sequence>');
  return out.join('\n');
}

/** The module's example: the program of the underground of one of its massings on the lot of a place, else the sample; comments stripped. */
function exampleOf(mod: ComplexModule, files: Readonly<Record<string, string>>, p: UnderPremises): string {
  const m = mod.massings.find((x) => x.ground === 'lot' && x.under && (files[mod.dir + x.under]?.length ?? Infinity) < 6000);
  const xml = (m?.under && files[mod.dir + m.under]) || sampleUnder(p);
  return xml.replace(/<!--[\s\S]*?-->\s*/g, '');
}

/** The kernel's guide when the universe has none (a universe of before T614). */
const GUIDE = `## The underground
You write the program of what lies under a quarter: on the grid the kernel prepares under the lot of a place, which bay under the ground is
earth and which is dug (a cellar, a sewer, a stair). The kernel weaves the set of the underground of the universe on it (the vaults, the
walls, the steps), joins it to the quarter above (the core that goes on down, the mouth of a stair, the cover of a manhole) and walks it:
every bay you dig must be reached on foot from the street, by a stair you put. A seed must give another underground of the same kind.`;

export interface UnderRequest {
  mod: ComplexModule;
  /** The massing the underground is for (on the lot of a place) and its program, not yet among the module's files. */
  spec: MassingSpec;
  xml: string;
  /** The module's files (`moduleFiles`). */
  files: Readonly<Record<string, string>>;
  /** What the world is, in a few lines (the bible's head, the theme). */
  world: string;
  guide?: string;
  model?: string;
  chi?: string;
}

/**
 * Asks the Architect for the underground of a massing of its universe (`genesis.under`): the grid, the letters, how a stair and a cellar
 * stand, the premises and an example in the prompt; the program proved (`proveUnder`, with the massing's program among the files); what does
 * not hold goes back once with the reason. Undefined if the second answer does not hold either.
 */
export async function writeUnder(c: Council, req: UnderRequest): Promise<WrittenUnder | undefined> {
  const { mod } = req;
  const premises = underPremisesOf(mod);
  const path = underPathOf(req.spec.name);
  const files = { ...req.files, [mod.dir + req.spec.program]: req.xml };
  const spec: MassingSpec = { ...req.spec, under: path };
  const I = UNDER_INPUT;
  const lines = [
    `The world: ${req.world.slice(0, 1200)}`,
    `## The quarter above\n«${req.spec.concept}», on the lot of a place: its massing is the program below (its buildings, their stair cores, the lane round the lot).\n${req.xml.replace(/<!--[\s\S]*?-->\s*/g, '').slice(0, 4000)}`,
    `## The grid
The kernel prepares X × Y bays (those of the quarter) and three layers: z = 2 on top, the projection of the quarter (read it, never write it); z = 1 the layer right under the street; z = 0 the layer under it (the metro's, never on the lot of a place). Every bay under the ground starts as earth, the first value: \`E\`. What the kernel writes:
- on z = 2: \`${I.lane}\` the lane round the lot, \`${I.laneMouth}\` the lane where the mouth of a stair may open; \`${I.street}\` \`${I.streetMouth}\` a street of the quarter, \`${I.yard}\` \`${I.yardMouth}\` a yard or a garden (the same, with a mouth or not); \`${I.building}\` a column of a building; \`${I.coreLanding}\` and \`${I.coreFlights}\` the landing and the flights of a stair core of the ground storey that may go on down;
- on z = 1: \`${I.sewer}\` a candidate of the sewer (under the lane, where the world's backbone crosses the lot, from seam to seam), none if no backbone does; under every building one of \`${I.colours}\`, its colour (two buildings that touch never have one).`,
    `## The letters a bay under the ground may end as (on z = 0 and z = 1, nothing else; the candidates and the colours back to \`E\`)\n${Object.entries(UNDER_ROLES).map(([ch, r]) => `- \`${ch}\` ${r}`).join('\n')}`,
    `## How it stands
- The mouths first: a stair is two bays side by side on one layer, its landing and its flights (\`s\` \`Z\` the service stair of the sewer, \`q\` \`Q\` the foot of a cellar stair). The service stair stands under the lane where a mouth may open (\`${I.laneMouth}\`), its landing's door on the sewer: \`<one in="*ll wEE" out="*** WsZ" steps="1"/>\`.
- The networks grown from their stairs: a sewer \`W\` only where a candidate is and the stair reaches (\`<all in="Ww" out="WW"/>\`), then the candidates left back to earth; a manhole \`M\` on a straight run of the sewer under the lane.
- The cellars last, under a core that goes down: the foot of the stair under its landing and flights, its door toward its building (\`in="FNB aaa" out="*** QqA"\`: a letter of your own for every colour, as in the example), then that letter grown under the same building only (\`in="Aa" out="AA"\`, a few steps), then every such letter to the cellar \`C\` and the colours back to \`E\`. Never a cellar under another building, nor one no stair reaches: the kernel walks it from the street.
- Only the networks of this universe: the others its set has no bricks for.`,
    `## The program
MarkovJunior XML with mxgmn's semantics (\`one\`, \`all\`, \`prl\`, \`sequence\`; 3D rules with \`/\` between rows and a space between layers, the upper layer first). The root is \`<sequence values="E…" symmetry="(xy)">\`: the values begin with \`E\`, then every letter the kernel writes and every letter you write. Every rule must end: a node that could run forever has \`steps\`. At most ${UNDER_LIMITS.program} characters.`,
    `## The premises of this universe (the kernel measures them on ${UNDER_PROOF_SEEDS.length} seeds; an underground that breaks one does not come in)\n${underPremisesText(premises)}`,
    `## An underground of this universe (an example)\n${exampleOf(mod, req.files, premises)}`,
    `Write the underground of «${req.spec.concept}»: as this world would dig under such a quarter, within the premises. Say in a line what lies there.`,
  ];
  const prompt = lines.join('\n\n');
  const system = [req.guide ?? GUIDE];
  let ask = prompt;
  for (let calls = 1; calls <= 2; calls++) {
    const answer = await c.ask<unknown>('sculptor', UNDER_TASK, ask, underSchema, { system, specialty: 'architect', temperature: 0.4, ...(req.model ? { model: req.model } : {}), ...(req.chi ? { chi: req.chi } : {}), data: { setting: mod.setting, sample: sampleUnder(premises) } });
    const program = answer && typeof answer === 'object' && typeof (answer as { program?: unknown }).program === 'string' ? (answer as { program: string }).program.trim() : '';
    let why: string;
    if (!program) why = 'program, il programma del sottosuolo';
    else {
      const proof = proveUnder(mod, files, spec, program);
      if (!proof.errors.length) {
        c.say('sculptor', 'propone', `sottosuolo di «${req.spec.concept}»: ${underMeasureText(proof.measures)}`, undefined, UNDER_TASK);
        return { path, xml: program, measures: proof.measures, calls };
      }
      why = `${proof.errors.slice(0, 4).join('; ')}${proof.measures.length ? ` (misure: ${underMeasureText(proof.measures)})` : ''}`;
    }
    c.say('kernel', 'scarta', `sottosuolo: ${why.slice(0, 300)}`, 'sculptor', UNDER_TASK);
    ask = `${prompt}\n\nYour answer before does not hold: ${why}. Answer again, the whole program.`;
  }
  return undefined;
}
