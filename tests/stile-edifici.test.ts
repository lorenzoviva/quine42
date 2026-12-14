// T688: the style guide of the world holds on every building. The request of a building says the guide's materials, the windows of the
// age and land, and whether it may wear one of the rare accents (one concept in four); the Artist judges the style too, and a model out of
// style never passes the vote that asks for a revision; the Genesis writes the rare accents and the buildings as lines of their own.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { MockAiModels } from '../src/kernel/ai/mock';
import { emptyUsage, type AiModels, type TextCall } from '../src/kernel/ai/models';
import { Council } from '../src/kernel/agents/council';
import { accentAllowed, ACCENT_SHARE, critiqueOf, describe as describeRequest, OFF_STYLE_PROBLEM, OFF_STYLE_SCORE, sculpt } from '../src/kernel/agents/sculptor';
import { styleMarkdown } from '../src/kernel/agents/genesis';
import { classOf } from '../src/mj/classes';

/** The local models for the Sculptor, and an Artist that answers as the test says. */
class Judged implements AiModels {
  readonly name = 'judged';
  readonly usage = emptyUsage();
  limits = { text: 100 };
  calls: TextCall[] = [];
  private mock = new MockAiModels();
  constructor(private judge: (n: number) => object) {}
  async text(c: TextCall): Promise<string> {
    this.calls.push(c);
    if (c.task === 'model.judge') return JSON.stringify(this.judge(this.calls.filter((x) => x.task === 'model.judge').length));
    return this.mock.text(c);
  }
}

describe('the style of the buildings (T688)', () => {
  it('keeps a model out of style under the vote of a revision, with the reason first', () => {
    const off = critiqueOf({ score: 9, recognizable: true, problems: ['tetto di coppi rossi'], advice: ['tetto di foglie di palma'], inStyle: false });
    expect(off.score).toBe(OFF_STYLE_SCORE);
    expect(off.score).toBeLessThan(7);
    expect(off.problems).toEqual([OFF_STYLE_PROBLEM, 'tetto di coppi rossi']);
    expect(off.inStyle).toBe(false);
    // A low vote stays as it is; an answer in style, or of before (without the field), keeps its vote.
    expect(critiqueOf({ score: 3, recognizable: true, problems: [], advice: [], inStyle: false }).score).toBe(3);
    expect(critiqueOf({ score: 8, recognizable: true, problems: [], advice: [], inStyle: true })).toEqual({ score: 8, recognizable: true, problems: [], advice: [], inStyle: true });
    expect(critiqueOf({ score: 8, recognizable: true, problems: [], advice: [] })).toEqual({ score: 8, recognizable: true, problems: [], advice: [] });
    expect(critiqueOf({ score: 42 as number }).score).toBe(10);
  });

  it('lets one concept in four wear a rare accent, the same at every size and in any case', () => {
    const names = Array.from({ length: 400 }, (_, i) => `una casa di calcinaio numero ${i}`);
    const allowed = names.filter(accentAllowed).length;
    expect(allowed / names.length).toBeGreaterThan(1 / ACCENT_SHARE - 0.07);
    expect(allowed / names.length).toBeLessThan(1 / ACCENT_SHARE + 0.07);
    for (const n of names.slice(0, 20)) expect(accentAllowed(`  ${n.toUpperCase()} `)).toBe(accentAllowed(n));
  });

  it('says the style in the request of a building, never in that of a thing', () => {
    const building = describeRequest({ id: 'casa', nome: 'una casa di calcinaio', aspetto: 'una casa', classe: 'structure', taglia: 'large' }, classOf('structure')!);
    expect(building).toMatch(/Style: the style guide holds for this building/);
    expect(building).toMatch(/glass only where the age has it/);
    expect(building).toMatch(accentAllowed('una casa di calcinaio') ? /may wear one of the guide's rare accents/ : /wears none of the guide's rare accents/);
    const small = describeRequest({ id: 'casetta', nome: 'una casetta di fattore', aspetto: 'una casetta', classe: 'building' }, classOf('building')!);
    expect(small).toMatch(/Style: /);
    const both = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((x) => describeRequest({ id: x, nome: `la bottega ${x}`, aspetto: x, classe: 'building' }, classOf('building')!));
    expect(both.some((t) => /wears none/.test(t))).toBe(true);
    const thing = describeRequest({ id: 'botte', nome: 'una botte', aspetto: 'una botte', classe: 'object' }, classOf('object')!);
    expect(thing).not.toMatch(/Style: /);
  });

  it('sculpts again a building the Artist finds out of style, and asks the Artist for the style', async () => {
    const m = new Judged((n) => (n === 1 ? { score: 9, recognizable: true, problems: ['finestre da città moderna'], advice: ['scuri di legno'], inStyle: false } : { score: 8, recognizable: true, problems: [], advice: [], inStyle: true }));
    const c = new Council(m, () => ({ files: bundledFiles, palette: {}, catalog: [] }));
    const r = await sculpt(c, { id: 'casetta-del-fattore', nome: 'una casetta di fattore', aspetto: 'una casetta di pietra di corallo', classe: 'building' });
    expect(r).toBeDefined();
    const judges = m.calls.filter((x) => x.task === 'model.judge');
    expect(judges).toHaveLength(2);
    expect(judges[0].prompt).toMatch(/by the style guide: .*inStyle false if it looks grafted/);
    // The revision carries the reason the kernel puts first and the Artist's words.
    const revision = m.calls.filter((x) => x.task === 'model.sculpt').at(-1)!;
    expect(revision.prompt).toContain(`The Artist gave it ${OFF_STYLE_SCORE}/10`);
    expect(revision.prompt).toContain(OFF_STYLE_PROBLEM);
    expect(revision.prompt).toContain('finestre da città moderna');
    expect(r!.score).toBe(8);
  });

  it('keeps the off-style model below an in-style one of lower quality', async () => {
    const m = new Judged((n) => (n === 1 ? { score: 10, recognizable: true, problems: [], advice: [], inStyle: false } : { score: 6, recognizable: true, problems: [], advice: [], inStyle: true }));
    const c = new Council(m, () => ({ files: bundledFiles, palette: {}, catalog: [] }));
    const r = await sculpt(c, { id: 'bottega', nome: 'una bottega del molo', aspetto: 'una bottega', classe: 'building' });
    expect(r!.score).toBe(6);
  });

  it('writes the rare accents and the buildings in the guide, and a guide of before as it was', () => {
    const base = { style: 'cartone', shapes: 'tozze', light: 'sole', palette: ['sabbia', 'verde'], rules: ['niente testo'], protagonist: 'un viandante' };
    const md = styleMarkdown({ ...base, accents: ['rosso dei coppi', ' '], buildings: 'case basse di corallo imbiancato, tetti di foglie di palma, scuri di legno' });
    expect(md).toContain('Palette: sabbia, verde\nAccenti rari (su poche cose, mai su ogni tetto o muro): rosso dei coppi\nEdifici: case basse di corallo imbiancato');
    expect(styleMarkdown(base)).toBe(['# Guida di stile', 'Stile: cartone', 'Forme: tozze', 'Luce: sole', 'Palette: sabbia, verde', 'Regole:\n- niente testo', 'Protagonista: un viandante'].join('\n'));
  });

  it('says in the prompts of the Artist and of the builders the style before the quality and the windows of the age', () => {
    expect(bundledFiles['prompts/agents/artist.md']).toMatch(/style of the world before the quality/);
    expect(bundledFiles['prompts/agents/sculptor/architect.md']).toMatch(/G glass only if the\s+age has it/);
    expect(bundledFiles['prompts/agents/sculptor/mason.md']).toMatch(/glass only where the age has\s+it/);
  });
});
