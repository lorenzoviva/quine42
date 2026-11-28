// The check of the variance between seeds (T537, A1-12 of docs/design/markov-allineamento.md, answer 6 of T500): a model of a class that must
// be another thing at each seed and fills the same voxels at every seed is said, a warning that does not stop it (an error with the switch).

import { afterEach, describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { emptyUsage, type AiModels, type TextCall } from '../src/kernel/ai/models';
import { Council } from '../src/kernel/agents/council';
import { checkProgram, filesOf, mustVary, sculpt, seedVariance, VARIANCE_CHECK } from '../src/kernel/agents/sculptor';
import { MOCK_STRUCTURE_PROGRAM } from '../src/kernel/ai/mockStructure';
import { classOf } from '../src/mj/classes';
import { compileMjx } from '../src/mj/model';
import { runMjx } from '../src/mj/run';
import { fillDistance } from '../src/mj/views';

/** A rock of one ellipsoid whose seed only recolours it: the same shape at every seed. */
const STILL = '<sequence values="BRD" size="20 20 16"><ellipsoid at="10 10 0" size="16 16 12" color="R"/><prl in="R" out="D" p="0.3" steps="1"/></sequence>';
/** A rock that grows from a lobe the seed picks: another shape at each seed. */
const GROWN = `<sequence values="BRV" size="20 20 16">
  <color symbol="V" hidden="True"/>
  <ellipsoid at="10 10 0" size="11 11 1" color="V"/>
  <one in="V" out="R" steps="2"/>
  <all in="V" out="B"/>
  <one steps="900" symmetry="(xyz)" in="RB" out="RR"/>
</sequence>`;

class Scripted implements AiModels {
  readonly name = 'scripted';
  readonly usage = emptyUsage();
  limits = { text: 100 };
  calls: TextCall[] = [];
  constructor(private answer: (c: TextCall, n: number) => string) {}
  async text(c: TextCall): Promise<string> {
    this.calls.push(c);
    return this.answer(c, this.calls.length);
  }
}

const switchBefore = VARIANCE_CHECK.error;
afterEach(() => {
  VARIANCE_CHECK.error = switchBefore;
});

describe('the variance between seeds in the Sculptor’s checks (T537)', () => {
  it('measures the shape, not the letters: what a seed only repaints is the same', () => {
    const m = compileMjx(STILL);
    const a = runMjx(m, 1).grid, b = runMjx(m, 2).grid;
    expect(fillDistance(a, b, m.program.palette)).toBe(0);
    expect(a.cells.some((c, i) => c !== b.cells[i])).toBe(true);
    const g = compileMjx(GROWN);
    expect(fillDistance(runMjx(g, 1).grid, runMjx(g, 2).grid, g.program.palette)).toBeGreaterThan(0.05);
    expect(seedVariance([[1, runMjx(m, 1)]], m.program.palette)).toBeUndefined();
  });

  it('warns of a rock whose seeds fill the same voxels, and lets it in; one that grows from what the seed picks passes without a word', () => {
    const still = checkProgram(STILL, classOf('rock')!);
    expect(still.error).toBeUndefined();
    expect(still.warning).toMatch(/^varianza: i semi 1, 2 riempiono quasi gli stessi voxel \(forma 0, almeno 0,01\): un modello della classe «roccia o masso»/);
    expect(still.warning).toMatch(/one, le prl con p, path, wfc/);
    const grown = checkProgram(GROWN, classOf('rock')!);
    expect(grown.error).toBeUndefined();
    expect(grown.warning).toBeUndefined();
  });

  it('only for the classes that must vary: a chest the same at every seed is not said', () => {
    expect(VARIANCE_CHECK.classes).toEqual(['tree', 'bush', 'rock', 'building', 'structure']);
    expect(mustVary(classOf('furniture')!)).toBe(false);
    expect(checkProgram(STILL.replace('size="20 20 16"', 'size="16 16 16"'), classOf('furniture')!).warning).toBeUndefined();
  });

  it('the trees, bushes and rocks of the seed vary; the hand-made buildings of the corona, all forms, are said', () => {
    for (const id of ['tree', 'quercia', 'betulla', 'bush', 'cespuglio-con-bacche', 'rock', 'masso-muschioso', 'pozzo']) {
      const xml = bundledFiles[`models/${id}.xml`]!;
      const cls = classOf(JSON.parse(bundledFiles['models/index.json']!)[id].class)!;
      const c = checkProgram(xml, cls, undefined, filesOf(xml, bundledFiles));
      expect([id, c.error, c.warning]).toEqual([id, undefined, undefined]);
    }
    const corona = bundledFiles['models/corona-nucleo.xml']!;
    expect(checkProgram(corona, classOf('building')!, undefined, filesOf(corona, bundledFiles)).warning).toMatch(/^varianza/);
  });

  it('a structure that grows by rules compares the seeds it is checked at: the offline villa varies', () => {
    const c = checkProgram(MOCK_STRUCTURE_PROGRAM, classOf('structure')!, 'large', filesOf(MOCK_STRUCTURE_PROGRAM, bundledFiles));
    expect(c.error).toBeUndefined();
    expect(c.warning).toBeUndefined();
  });

  it('with the author’s switch the warning is an error, which goes back to the Sculptor', () => {
    VARIANCE_CHECK.error = true;
    const c = checkProgram(STILL, classOf('rock')!);
    expect(c.error).toMatch(/^varianza/);
    expect(c.failedAt).toEqual({ taglia: 'small', seed: 2 });
    expect(checkProgram(GROWN, classOf('rock')!).error).toBeUndefined();
  });

  it('in the Council: said in the registry, and at the same vote of the Artist the program whose seeds vary is kept', async () => {
    let sculpts = 0;
    const m = new Scripted((c) => (c.task === 'model.sculpt' ? (++sculpts === 1 ? STILL : GROWN) : JSON.stringify({ score: 6, recognizable: true, problems: [], advice: [] })));
    const c = new Council(m, () => ({ files: bundledFiles, palette: {}, catalog: [] }));
    const r = await sculpt(c, { id: 'masso', nome: 'Masso', aspetto: 'un masso', classe: 'rock' });
    expect(r?.xml).toContain('<one steps="900"');
    expect(c.feed.some((e) => e.from === 'kernel' && e.kind === 'info' && /«Masso»: varianza/.test(e.text))).toBe(true);
  });
});
