// The Cartographer writes the kinds of net of its world (T732, C10 of docs/design/catena-delle-scale.md §§ 6.3-6.4; ADR-0398): at the
// Genesis the first of them (`genesis.nets`), with the world on one a land asks for and the world lacks (`library.net`, the director of the
// library) or one the master asks for through the Referente (`net.design`). Always within the author's premises for the setting
// (`netPremises`, netgenesis.ts): the kernel assembles each module (rule 5), checks it (`netErrors` with the world's palette and nets, the
// premises, a name of the world) and proves it on the ground (`proveNet`: eight seeds and two reliefs, every span walked, rule 2 and rule 10);
// what does not hold goes back once with the reasons and the measures. The local models answer the seed's kinds of the setting.

import type { Schema } from '../ai/models';
import { metaBreak } from '../fourthwall';
import { BANK_SPOTS, NET_LEVELS, NET_LIMITS, SECTIONS, type NetContext } from '../worldnet';
import { proveNet, netMeasureText } from '../netproof';
import { assembleNet, netPremisesErrors, seedAnswer, type NetAnswer, type NetPremises, type SeedNet } from '../netgenesis';
import type { Council } from './council';

export const NETS_GENESIS_TASK = 'genesis.nets';
export const LIBRARY_NET_TASK = 'library.net';
export const NET_DESIGN_TASK = 'net.design';
export type NetsTask = typeof NETS_GENESIS_TASK | typeof LIBRARY_NET_TASK | typeof NET_DESIGN_TASK;

/** How many kinds the Genesis asks for at most (the premises may say fewer): with the sewers and the railway under the ground of a town (T735). */
export const GENESIS_NETS = 6;

const NET_ITEM: Schema = {
  type: 'OBJECT',
  properties: {
    key: { type: 'STRING', description: 'a short English key for the module, lower case (rail, road, street, towpath)' },
    name: { type: 'STRING', description: 'its name in the language of the world, as its people call it' },
    rank: { type: 'INTEGER', description: '0-9: who takes a border first (the railway before the high road before the street)' },
    level: { type: 'STRING', enum: [...NET_LEVELS] },
    route: { type: 'STRING', enum: ['wards', 'grid', 'line', 'bank'] },
    offGrid: { type: 'BOOLEAN', description: 'only for wards and line on the ground: out of town it leaves the borders of the places and follows the land on wide curves (a high road, a railway between the towns); in town it stays on the grid' },
    along: { type: 'STRING', enum: ['settled', 'all'], description: 'only for bank: in the towns, or along every river' },
    section: { type: 'STRING', enum: Object.keys(SECTIONS) },
    station: { type: 'STRING', enum: Object.keys(SECTIONS), description: 'only for a line: the section beside a node of a ward (the platforms)' },
    slope: { type: 'NUMBER', description: 'the steepest it goes, levels a tile: a road 0.5, a railway 0.125' },
    radius: { type: 'INTEGER', description: 'the radius of its curves in tiles: rails and lines at least 6' },
    every: { type: 'INTEGER', description: 'only for a line: a line every so many rows of wards (1-8)' },
    offset: { type: 'INTEGER', description: 'only off the ground: levels from the ground (a level a quarter of a tile): above 4-24 (a line on its pylons 16, a tube 12), under -8 to -2 (-7 a sewer one walks under the street), deep -24 to -8 (-14 a railway under it)' },
    density: { type: 'STRING', enum: ['every', 'sparse'], description: 'only for grid: the densest it lays' },
    bridge: { type: 'INTEGER', description: 'the longest bridge it builds, in tiles (0 never)' },
    spots: { type: 'ARRAY', description: 'only for bank: the spots its things stand on (mill where the river falls, wash on slow water, jetty where it is wide)', items: { type: 'STRING', enum: [...BANK_SPOTS] } },
    supports: { type: 'INTEGER', description: 'only above: a mast every so many tiles (2-18)' },
    runs: { type: 'INTEGER', description: 'only for rails with route line or wards, on the ground or deep under it with its stations: a train passes every so many seconds of the world (120-900), stopping at every node of a ward; none said, no trains' },
    cars: { type: 'INTEGER', description: 'with runs: how many cars its train has (1 a tram, 3-5 a train, at most 8)' },
    ride: { type: 'STRING', description: `with runs: what runs on it, in the language of the world: first its name as its people call it, then how it looks in a few words (at most ${NET_LIMITS.ride} characters)` },
    note: { type: 'STRING', description: 'what it is in the world, in a line, in its language' },
  },
  required: ['key', 'name', 'rank', 'route', 'section', 'slope'],
};

export const netsSchema: Schema = {
  type: 'OBJECT',
  properties: { nets: { type: 'ARRAY', items: NET_ITEM } },
  required: ['nets'],
};

/** What the Council is told of the kinds of net, the same for the three tasks (a stable part of the system). */
const GUIDE = `## The kinds of net
A kind of net is what crosses many places of the world: a high road between the towns, the streets of a town, a railway, a riverside walk.
It lies on the borders between the places, never inside a lot: the kernel traces it, lays it, keeps it level enough to walk, builds its
bridges. You say what the world has, as its people know it, within the premises of the world; the kernel proves each one on its own grounds.
- route: \`wards\` a road from every ward to the next (the high roads), \`grid\` the streets of the towns (where the town says it has
  them), \`line\` lines along rows of wards (railways), \`bank\` along the rivers (a riverside walk, a towpath: on the ground, no water,
  no rails).
- offGrid: what runs between the wards on the ground (\`wards\`, \`line\`) may leave the borders out of town: say \`offGrid\` true and its
  way follows the land between two towns, along the valleys and the shores, on straights and wide curves, and comes back to the borders
  where a town begins (a high road in the country, a railway between two cities). In town it is always on the grid.
- section: the strips from one lot to the other, by name: ${Object.entries(SECTIONS).map(([k, v]) => `\`${k}\` (${v.map((s) => `${s.strip} ${s.width}`).join(' · ')})`).join(', ')}.
- rank: who takes a border first, 0 before 9; two kinds never the same border on the same level.
- slope: levels a tile (a level a quarter of a tile): a road 0.5, a railway 0.125. A rail turns on curves of radius 6 at least.
- trains: a line of rails, on the ground or under it, may say how often one passes (\`runs\`, seconds of the world: a tram 180, a country railway 480) and of
  how many \`cars\`, and in \`ride\` what runs there, as the people of this world and of its age call it and see it; the Forge makes it for this
  line, and the kernel runs it by the hour of the world, stop by stop.
- level: \`ground\` if you say none. Over the ground: \`above\` what runs on masts over it (a power line, the pipes of a works, a tube that
  carries people), section \`tube\`, with its \`offset\` and \`supports\`: people walk under it. Under the ground, where the premises allow it:
  \`under\` the galleries right under the streets (the sewers of a town: route \`grid\`, section \`sewer\`, offset -7, the slope of its
  streets), \`deep\` what runs under them (an underground railway: route \`line\`, section \`subway\`, station \`station\`, offset -14, with its trains). The
  kernel digs them, gives them manholes, stairs to the street at their stations, and joins to them the cellars of the great buildings beside them.
- Never what the world's age does not have; never a name that tells of the game.`;

export interface NetsRequest {
  task: NetsTask;
  premises: NetPremises;
  /** The kinds the world has already (their ids and names): never written again, and counted in the premises' `types`. */
  have: ReadonlyArray<{ id: string; name: string }>;
  /** What the world names: its palette, its nets (for `shared`). */
  ctx?: NetContext;
  /** What the world is, in a few lines. */
  world: string;
  /** What is asked: for the library the land and the route it lacks, for the Referente the master's words; none at the Genesis. */
  wish?: string;
  /** The route the library lacks (`wards`, `grid`): the answer must be one. */
  route?: string;
  /** The words the fourth wall reads (the world's lexicon). */
  words?: string[];
  model?: string;
  chi?: string;
}

export interface WrittenNets {
  nets: SeedNet[];
  calls: number;
  /** Why the kinds left out were left out, one line each. */
  refused: string[];
}

/** How many kinds a request may still write: the premises' ceiling less what the world has; one for a wish. */
export const roomFor = (req: Pick<NetsRequest, 'task' | 'premises' | 'have'>): number => Math.max(0, Math.min(req.task === NETS_GENESIS_TASK ? GENESIS_NETS : 1, req.premises.types - req.have.length, NET_LIMITS.types - req.have.length));

/**
 * Why a kind written by the Council does not come in, or empty: the shape (`netErrors` with the world's palette and nets), the premises,
 * a name that tells of the game, an id the world has, the route asked; then the proof on the ground (`proveNet`). The proof's measure with it.
 */
export function judgeNet(s: SeedNet, req: Pick<NetsRequest, 'premises' | 'have' | 'ctx' | 'route' | 'words'>, taken: ReadonlySet<string> = new Set()): { errors: string[]; measure?: string } {
  const errors: string[] = [];
  if (req.have.some((h) => h.id === s.id) || taken.has(s.id)) errors.push(`${s.id}: il mondo ha già una rete con questo nome; un'altra chiave`);
  if (req.route && s.net.route !== req.route) errors.push(`${s.id}: si chiede una rete col tracciato ${req.route}`);
  const meta = metaBreak(s.name, req.words ?? []);
  if (meta) errors.push(`${s.id}: il nome «${s.name}» non è del mondo (${meta})`);
  const ride = (s.net.service as { ride?: unknown } | undefined)?.ride;
  const strange = typeof ride === 'string' ? metaBreak(ride, req.words ?? []) : undefined;
  if (strange) errors.push(`${s.id}: ride «${ride}» non è del mondo (${strange})`);
  errors.push(...netPremisesErrors(req.premises, s.net).map((e) => `${s.id}: ${e}`));
  if (errors.length) return { errors };
  const proof = proveNet(s.id, s.name, s.net, { ...(s.xml ? { xml: s.xml } : {}), ...(req.ctx ? { ctx: req.ctx } : {}) });
  return { errors: proof.errors.map((e) => `${s.id}: ${e}`), measure: netMeasureText(proof.measure) };
}

/**
 * Asks the Cartographer for kinds of net (the header): the premises, the kinds the world has, the seed's of the setting as an example, the
 * guide; each answer assembled and judged (`judgeNet`); what does not hold goes back once with the reasons. The kinds that hold, at most
 * `roomFor`; none where the second answer brings none.
 */
export async function writeNets(c: Council, req: NetsRequest): Promise<WrittenNets> {
  const room = roomFor(req);
  const out: WrittenNets = { nets: [], calls: 0, refused: [] };
  if (room <= 0) return out;
  const p = req.premises;
  const lines = [
    `The world: ${req.world.slice(0, 1200)}`,
    `## The premises of this world (a kind outside them does not come in)\n- levels: ${p.levels.join(', ')}\n- routes: ${p.routes.filter((r) => r !== 'program').join(', ')}\n- strips: ${p.strips.join(', ')}\n- at most ${p.types} kinds in all`,
    req.have.length ? `## The kinds the world has (they stay as they are)\n${req.have.map((h) => `- ${h.id}: ${h.name}`).join('\n')}` : '## The world has no kind of net yet',
    p.seed.length ? `## Kinds of this setting (an example; yours are of this world)\n${JSON.stringify(p.seed.map(seedAnswer))}` : '',
    req.task === NETS_GENESIS_TASK
      ? `Write the kinds of net of this world, at most ${room}: its high roads, its streets, its railways if its age has them, a riverside walk where its towns live on rivers.`
      : `Write one kind of net${req.route ? ` with the route ${req.route}` : ''}: ${req.wish ?? ''}`,
  ].filter(Boolean);
  const prompt = lines.join('\n\n');
  const taken = new Set<string>();
  let ask = prompt;
  for (let calls = 1; calls <= 2 && out.nets.length < room; calls++) {
    out.calls = calls;
    const answer = await c.ask<{ nets?: unknown }>('cartographer', req.task, ask, netsSchema, { system: [GUIDE], temperature: 0.4, ...(req.model ? { model: req.model } : {}), ...(req.chi ? { chi: req.chi } : {}), data: { sample: p.seed.map(seedAnswer), route: req.route, room } });
    const list = Array.isArray(answer?.nets) ? (answer.nets as NetAnswer[]) : [];
    const why: string[] = [];
    if (!list.length) why.push('nets, la lista dei tipi di rete');
    for (const a of list) {
      if (out.nets.length >= room) break;
      const s = assembleNet(a);
      if (!s) {
        why.push('ogni tipo ha key e name');
        continue;
      }
      const j = judgeNet(s, { ...req, have: [...req.have, ...out.nets] }, taken);
      if (j.errors.length) {
        why.push(...j.errors.slice(0, 3));
        out.refused.push(j.errors[0]);
        continue;
      }
      taken.add(s.id);
      out.nets.push(s);
      c.say('cartographer', 'propone', `rete «${s.name}» (${s.id}): ${j.measure ?? ''}`, undefined, req.task);
    }
    if (!why.length || out.nets.length >= room) break;
    c.say('kernel', 'scarta', `reti: ${why.slice(0, 4).join('; ').slice(0, 400)}`, 'cartographer', req.task);
    ask = `${prompt}\n\nYour answer before does not hold: ${why.slice(0, 6).join('; ')}. Answer again${out.nets.length ? `, without ${out.nets.map((n) => n.id).join(', ')} (they are in)` : ''}.`;
  }
  return out;
}
