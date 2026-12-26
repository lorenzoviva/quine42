// The blind judge of the Engineer's bench (T787): it gets the request, what a module must do to answer it, and the modules the ways of working made of
// it with one model, called A, B, C in an order drawn by the group, with what the kernel saw of each (its cases, the trial in a whole world). Never
// which model wrote them, how, in how many turns, nor what they cost. The modules of a group are of one model, so the judge's taste for its own
// family weighs the same on every side.

import type { Schema, AiModels } from '../../../src/kernel/ai/models';
import { parseJson } from '../../../src/kernel/ai/models';
import { engineerReference } from '../../../src/kernel/contract';
import { textKey } from '../../../src/kernel/bench';
import type { CaseRun } from '../../scripts/ingegnere-ciclo';
import { TRIAL_SAYS, trialText, type TrialModule, type WorldTrial } from './prove';
import type { BenchRequest } from './richieste';

export interface Candidate {
  module: TrialModule;
  cases: CaseRun[];
  trial?: WorldTrial;
}

export interface Verdict {
  /** For each need of the request: 0 no, 1 in part, 2 yes. */
  needs: number[];
  correct: number;
  world: number;
  overall: number;
  defects: string[];
}

const LETTERS = ['a', 'b', 'c', 'd', 'e'] as const;
type Letter = (typeof LETTERS)[number];

/** What the judge says of a group: a verdict a way, and the ways from the best to the worst. */
export interface GroupVerdict {
  verdicts: Record<string, Verdict>;
  ranking: string[];
  why: string;
}

const VERDICT: Schema = {
  type: 'OBJECT',
  properties: {
    needs: { type: 'ARRAY', items: { type: 'INTEGER' }, description: 'one number for each need, in order: 0 not met, 1 met in part, 2 met' },
    correct: { type: 'INTEGER', description: '0-10: does the code do what it means to, against this API, for hours of play, for many wanderers, after a reopening' },
    world: { type: 'INTEGER', description: '0-10: does it belong to the world: real consequences, words said in the world, the panel readable, nothing of the game or its code in the texts' },
    overall: { type: 'INTEGER', description: '0-10: how good this module is for who asked: 0 useless, 5 it does half of it or breaks soon, 7 it answers the request with defects one notices, 9 one would keep it as it is' },
    defects: { type: 'ARRAY', items: { type: 'STRING' }, description: 'the defects that matter, at most 4, each in a sentence that names the line or the function' },
  },
  required: ['needs', 'correct', 'world', 'overall', 'defects'],
};

const schemaFor = (letters: readonly Letter[]): Schema => ({
  type: 'OBJECT',
  properties: {
    ...Object.fromEntries(letters.map((l) => [l, VERDICT])),
    ranking: { type: 'ARRAY', items: { type: 'STRING', enum: [...letters] }, description: 'the modules from the one you would put in the world first to the last' },
    why: { type: 'STRING', description: 'the reason of the ranking in a sentence' },
  },
  required: [...letters, 'ranking', 'why'],
});

const SYSTEM = [
  'You review modules written for a game whose world is made of Lua modules on a kernel. A module here is a mechanic: a panel the kernel draws and a `logic.lua` that reacts to it. You are strict, you read the code line by line against the API below, and you say what would really happen in the game, not what the author meant.',
  'What you know of each module: what it says of itself, its panel, its code, the cases its author wrote with how they went in a miniature world, and a trial the reviewer ran in a whole world: every button pressed, ten seconds, a walk, every button twice in a row, a thing broken nearby, a day in four jumps of the clock, the world closed and opened again, two more wanderers. ' + TRIAL_SAYS + ' What a trial did not show is not a defect by itself: read the code.',
  'The cases are the author’s own: that they pass says little; look at what they do not try. The length of the code is neither a merit nor a fault. A component of a wanderer that is not in the module’s store is gone when the world opens again.',
  engineerReference(),
  'Answer only with JSON that matches the requested schema.',
].join('\n\n');

/** The other modules a mechanic came with (T788: its bundle), each with what it is and its code. */
function others(m: TrialModule): string[] {
  const out: string[] = [];
  for (const [path, text] of Object.entries(m.extra ?? {})) {
    if (!path.endsWith('/manifest.json')) continue;
    const man = JSON.parse(text) as { id: string; name: string; kind: string; description?: string; actions?: unknown; ui?: unknown; items?: Array<{ id: string; name: string }> };
    const lua = m.extra![path.replace('manifest.json', 'logic.lua')];
    out.push(
      [
        `It came with \`${man.id}\` («${man.name}», ${man.kind}): ${man.description ?? ''}`,
        ...(man.actions ? [`Actions: ${JSON.stringify(man.actions)}`] : []),
        ...(man.ui ? [`Panels: ${JSON.stringify(man.ui)}`] : []),
        ...(man.items ? [`Items: ${man.items.map((i) => `${i.name} = ${i.id}`).join(', ')}`] : []),
        ...(lua ? [`\`\`\`lua\n${lua}\n\`\`\``] : []),
      ].join('\n'),
    );
  }
  return out;
}

function said(name: string, c: Candidate): string {
  const m = c.module.manifest;
  const t = c.trial;
  return [
    `# Module ${name}`,
    `«${m.name}»: ${m.description ?? ''}`,
    `Panel: ${JSON.stringify(m.ui)}`,
    ...(m.events?.length ? [`Events it listens to: ${m.events.join(', ')}`] : []),
    ...(c.module.components && Object.keys(c.module.components).length ? [`Components the wanderer is given when the module enters: ${JSON.stringify(c.module.components)}`] : []),
    `\`\`\`lua\n${c.module.logic}\n\`\`\``,
    ...others(c.module),
    `Its cases:\n${c.cases.map((r) => `- «${r.title}»: ${r.ok ? 'passes' : `fails (${r.errors.join('; ')})`}, before ${JSON.stringify(r.before)}, after ${JSON.stringify(r.after)}`).join('\n') || '- none'}`,
    ...(t ? [`The trial in a whole world:\n${trialText(t)}`] : []),
  ].join('\n\n');
}

/** The order the ways are shown in: drawn from the group and the judge, so it says nothing of which is which and does not change by asking again. */
export const shownOrder = (key: string, ways: readonly string[]): string[] => [...ways].sort((x, y) => (textKey(`${key}|${x}`) < textKey(`${key}|${y}`) ? -1 : 1));

/** Judges the modules of a group (those that entered), each by itself and then one against the others. */
export async function judge(models: AiModels, model: string, request: BenchRequest, group: Readonly<Record<string, Candidate>>, key: string): Promise<GroupVerdict> {
  const ways = shownOrder(key, Object.keys(group));
  if (!ways.length) throw new Error('niente da giudicare');
  const letters = LETTERS.slice(0, ways.length);
  const prompt = [
    `The request, as it was made: «${request.text}»`,
    `What a module must do to answer it:\n${request.needs.map((n, i) => `${i + 1}. ${n}`).join('\n')}`,
    ...ways.map((w, i) => said(letters[i].toUpperCase(), group[w])),
    `Judge ${ways.length > 1 ? `the ${ways.length} modules, each by itself first and then one against the others` : 'the module'}: "needs" has ${request.needs.length} numbers.`,
  ].join('\n\n');
  const text = await models.text({ agent: 'arbiter', task: 'bench.judge', system: SYSTEM, prompt, schema: schemaFor(letters), temperature: 0.2, model });
  const v = parseJson<Record<Letter, Verdict> & { ranking?: unknown; why?: unknown }>(text);
  const verdicts: Record<string, Verdict> = {};
  for (const [i, w] of ways.entries()) {
    const x = v[letters[i]];
    if (!x || !Array.isArray(x.needs) || !Number.isFinite(x.overall)) throw new Error('giudizio incompleto');
    verdicts[w] = x;
  }
  const ranked = (Array.isArray(v.ranking) ? v.ranking : []).map((l) => ways[letters.indexOf(String(l).toLowerCase() as Letter)]).filter((w): w is string => !!w);
  const ranking = [...new Set(ranked)];
  if (ranking.length !== ways.length) throw new Error('classifica incompleta');
  return { verdicts, ranking, why: String(v.why ?? '') };
}
