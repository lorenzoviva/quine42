// The blind judge of the Engineer's bench (T787): it gets the request, what a module must do to answer it, and the modules two ways of working made of
// it, called A and B in an order drawn by the pair, with what the kernel saw of each (its cases, the trial in a whole world). Never which model wrote
// them, how, in how many turns, nor what they cost. One model for both, so the judge's taste for its own family weighs the same on both sides.

import type { Schema, AiModels } from '../../../src/kernel/ai/models';
import { parseJson } from '../../../src/kernel/ai/models';
import { engineerReference } from '../../../src/kernel/contract';
import { textKey } from '../../../src/kernel/bench';
import type { CaseRun } from '../../scripts/ingegnere-ciclo';
import type { TrialModule, WorldTrial } from './prove';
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

export interface PairVerdict {
  a?: Verdict;
  b?: Verdict;
  better: 'a' | 'b' | 'equal';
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

const schemaFor = (pair: boolean): Schema => ({
  type: 'OBJECT',
  properties: {
    a: VERDICT,
    ...(pair ? { b: VERDICT, better: { type: 'STRING', enum: ['a', 'b', 'equal'], description: 'which one you would put in the world; equal only if you truly could not say' } } : {}),
    why: { type: 'STRING', description: 'the reason in a sentence' },
  },
  required: ['a', ...(pair ? ['b', 'better'] : []), 'why'],
});

const SYSTEM = [
  'You review modules written for a game whose world is made of Lua modules on a kernel. A module here is a mechanic: a panel the kernel draws and a `logic.lua` that reacts to it. You are strict, you read the code line by line against the API below, and you say what would really happen in the game, not what the author meant.',
  'What you know of each module: what it says of itself, its panel, its code, the cases its author wrote with how they went in a miniature world, and a trial the reviewer ran in a whole world: every button pressed, ten seconds, a walk, every button twice in a row, a thing broken nearby, a day in four jumps of the clock, the world closed and opened again, two more wanderers. In that trial the wanderer had 60 copper coins (`item.moneta`), 12 planks (`item.asse`), 12 nails (`item.chiodi`), 4 of grain (`item.grano`) at the start, and stood in a village on open ground, so a module that wants water nearby may rightly refuse. What a trial did not show is not a defect by itself: read the code.',
  'The cases are the author’s own: that they pass says little; look at what they do not try. The length of the code is neither a merit nor a fault. A component of a wanderer that is not in the module’s store is gone when the world opens again.',
  engineerReference(),
  'Answer only with JSON that matches the requested schema.',
].join('\n\n');

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);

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
    `Its cases:\n${c.cases.map((r) => `- «${r.title}»: ${r.ok ? 'passes' : `fails (${r.errors.join('; ')})`}, before ${JSON.stringify(r.before)}, after ${JSON.stringify(r.after)}`).join('\n') || '- none'}`,
    ...(t
      ? [
          `The trial in a whole world:\n${t.steps.map((s) => `- ${s.did}: panel ${cut(JSON.stringify(s.panel), 260)}${s.said.length ? `; reads ${s.said.map((x) => `«${cut(x, 120)}»`).join(' ')}` : ''}`).join('\n')}`,
          `Faults of the code in the trial: ${[...t.faults.alone, ...t.faults.reopened.map((f) => `(after the reopening) ${f}`), ...t.faults.many.map((f) => `(with more wanderers) ${f}`)].join('; ') || 'none'}`,
        ]
      : []),
  ].join('\n\n');
}

/** Whether the first of a pair is shown as A: drawn from the pair and the judge, so it does not depend on who comes first in the bench. */
export const firstIsA = (key: string): boolean => parseInt(textKey(key), 36) % 2 === 0;

/** Judges a pair (or one alone, when the other never entered): `swap` shows them the other way round. */
export async function judge(models: AiModels, model: string, request: BenchRequest, first: Candidate | undefined, second: Candidate | undefined, swap: boolean): Promise<{ first?: Verdict; second?: Verdict; better?: 'first' | 'second' | 'equal'; why: string }> {
  const shown = [first, second].filter((c): c is Candidate => !!c);
  if (!shown.length) throw new Error('niente da giudicare');
  const pair = shown.length === 2;
  const [a, b] = pair && swap ? [shown[1], shown[0]] : shown;
  const prompt = [
    `The request, as it was made: «${request.text}»`,
    `What a module must do to answer it:\n${request.needs.map((n, i) => `${i + 1}. ${n}`).join('\n')}`,
    said('A', a),
    ...(b ? [said('B', b)] : []),
    `Judge ${pair ? 'the two modules, each by itself first and then one against the other' : 'the module'}: "needs" has ${request.needs.length} numbers.`,
  ].join('\n\n');
  const text = await models.text({ agent: 'arbiter', task: 'bench.judge', system: SYSTEM, prompt, schema: schemaFor(pair), temperature: 0.2, model });
  const v = parseJson<PairVerdict>(text);
  const ok = (x: Verdict | undefined): Verdict => {
    if (!x || !Array.isArray(x.needs) || !Number.isFinite(x.overall)) throw new Error('giudizio incompleto');
    return x;
  };
  if (!pair) return first ? { first: ok(v.a), why: v.why } : { second: ok(v.a), why: v.why };
  const better = v.better === 'equal' ? 'equal' : (v.better === 'a') !== swap ? 'first' : 'second';
  return swap ? { first: ok(v.b), second: ok(v.a), better, why: v.why } : { first: ok(v.a), second: ok(v.b), better, why: v.why };
}
