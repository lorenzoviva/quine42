// The assistant's edits in the editor (T630, A5 of T521): the replacements on the text the question left with and on the text of now, the
// `find` absent or ambiguous, the whole program only when it went whole and small, the diff in pieces accepted one by one, the pieces carried
// over a text the player changed, the compile before accepting, and the question of «Correggi».

import { describe, expect, it } from 'vitest';
import {
  applyEdits,
  applyHunks,
  changedSpan,
  editWhy,
  fixQuestion,
  hunkEdits,
  hunkWhere,
  lineDiff,
  occurrences,
  propose,
  proposalWords,
  rebase,
  verdictWords,
  wholeAllowed,
} from '../lab/editor/assistantdiff';
import { validateMjx } from '../lab/editor/syntax';
import { WHOLE_PROGRAM_TOKENS } from '../src/mj/assistant';
import { estimateTokens } from '../src/mj/trace';

const PROGRAM = ['<sequence values="BW" size="4 4 2">', '  <one in="B" out="W"/>', '  <all in="WB" out="WW"/>', '</sequence>', ''].join('\n');

describe('the replacements', () => {
  it('apply in order, each `find` once in the text as the ones before left it', () => {
    const r = applyEdits(PROGRAM, [
      { find: '<one in="B" out="W"/>', replace: '<one in="B" out="R"/>' },
      { find: 'out="R"', replace: 'out="W" steps="3"' },
    ]);
    expect(r.results).toEqual(['applied', 'applied']);
    expect(r.text).toContain('<one in="B" out="W" steps="3"/>');
  });

  it('a `find` absent or more than once is not applied, and the text stays for it', () => {
    const r = applyEdits(PROGRAM, [
      { find: '<markov>', replace: 'x' },
      { find: 'in=', replace: 'IN=' },
      { find: 'values="BW"', replace: 'values="BWR"' },
    ]);
    expect(r.results).toEqual(['missing', 'ambiguous', 'applied']);
    expect(r.text).toBe(PROGRAM.replace('values="BW"', 'values="BWR"'));
    // Overlapping ones count: «aa» is twice in «aaa».
    expect(occurrences('aaa', 'aa')).toBe(2);
    expect(applyEdits('aaa', [{ find: 'aa', replace: 'b' }]).results).toEqual(['ambiguous']);
  });
});

describe('the diff in pieces', () => {
  const after = PROGRAM.replace('  <one in="B" out="W"/>', '  <one in="B" out="R"/>\n  <one in="R" out="W"/>').replace('</sequence>', '  <all in="W" out="B" steps="1"/>\n</sequence>');

  it('splits a change into the runs of lines that changed, and gives back the text whole', () => {
    const hunks = lineDiff(PROGRAM, after);
    expect(hunks).toHaveLength(2);
    expect(hunks[0]).toEqual({ from: 1, to: 2, removed: ['  <one in="B" out="W"/>'], added: ['  <one in="B" out="R"/>', '  <one in="R" out="W"/>'] });
    expect(hunks[1]).toEqual({ from: 3, to: 3, removed: [], added: ['  <all in="W" out="B" steps="1"/>'] });
    expect(hunkWhere(hunks[0])).toBe('riga 2');
    expect(hunkWhere(hunks[1])).toBe('dopo la riga 3');
    expect(applyHunks(PROGRAM, hunks)).toBe(after);
    expect(applyHunks(PROGRAM, hunks, () => false)).toBe(PROGRAM);
    expect(lineDiff(PROGRAM, PROGRAM)).toEqual([]);
  });

  it('a piece accepted alone, then the rest: the same text at the end', () => {
    const hunks = lineDiff(PROGRAM, after);
    const one = applyHunks(PROGRAM, hunks, (i) => i === 1);
    expect(one).toContain('steps="1"');
    expect(one).toContain('<one in="B" out="W"/>');
    // What remains is the other piece only.
    const rest = lineDiff(one, after);
    expect(rest).toHaveLength(1);
    expect(applyHunks(one, rest)).toBe(after);
    // A piece discarded: the target without it.
    const discarded = applyHunks(PROGRAM, hunks, (i) => i !== 0);
    expect(discarded).toBe(one);
  });

  it('the ends of the text: a last line without «\\n», lines removed at the end, the text emptied', () => {
    for (const [a, b] of [
      ['a\nb', 'a\nb\nc'],
      ['a\nb\nc', 'a'],
      ['a\nb', ''],
      ['', 'x\ny'],
      ['x\n', 'y\n'],
      ['a\nb\nc\nd', 'd\nc\nb\na'],
    ]) {
      expect(applyHunks(a, lineDiff(a, b))).toBe(b);
      expect(rebase(a, b, a).target).toBe(b);
    }
  });

  it('a program changed whole past the table is one piece', () => {
    const a = Array.from({ length: 2500 }, (_, i) => `a${i}`).join('\n');
    const b = Array.from({ length: 2500 }, (_, i) => `b${i}`).join('\n');
    const h = lineDiff(a, b);
    expect(h).toHaveLength(1);
    expect(applyHunks(a, h)).toBe(b);
  });

  it('the span of an accept and of its undo is only what differs', () => {
    const s = changedSpan('abcXYZdef', 'abc12def');
    expect(s).toEqual({ start: 3, end: 6, text: '12' });
    expect('abcXYZdef'.slice(0, s.start) + s.text + 'abcXYZdef'.slice(s.end)).toBe('abc12def');
  });
});

describe('the text changed since the question', () => {
  it('the pieces find their place again by the lines around them', () => {
    const after = PROGRAM.replace('<all in="WB" out="WW"/>', '<all in="WB" out="WR"/>');
    // The player added a line at the top meanwhile.
    const now = `<!-- mine -->\n${PROGRAM}`;
    const r = rebase(PROGRAM, after, now);
    expect(r.lost).toBe(0);
    expect(r.target).toBe(`<!-- mine -->\n${after}`);
    // A piece that only adds lines lands after the same line.
    const added = PROGRAM.replace('</sequence>', '  <one in="W" out="B"/>\n</sequence>');
    expect(rebase(PROGRAM, added, now).target).toBe(`<!-- mine -->\n${added}`);
    expect(hunkEdits(PROGRAM, added)[0].find).toContain('</sequence>');
  });

  it('a piece whose lines the player changed is lost, the others stay', () => {
    const PROGRAM = ['<sequence values="BW" size="4 4 2">', '  <one in="B" out="W"/>', '  <one in="W" out="B"/>', '  <all in="WB" out="WW"/>', '</sequence>', ''].join('\n');
    const after = PROGRAM.replace('<one in="B" out="W"/>', '<one in="B" out="R"/>').replace('<all in="WB" out="WW"/>', '<all in="WB" out="WR"/>');
    const now = PROGRAM.replace('<one in="B" out="W"/>', '<one in="B" out="W" steps="2"/>');
    const r = rebase(PROGRAM, after, now);
    expect(r.lost).toBe(1);
    expect(r.target).toContain('steps="2"');
    expect(r.target).toContain('out="WR"');
  });

  it('the replacements on the text of now: those whose `find` the player changed are said not applicable, with why', () => {
    const answer = {
      edits: [
        { find: '<one in="B" out="W"/>', replace: '<one in="B" out="R"/>' },
        { find: '<all in="WB" out="WW"/>', replace: '<all in="WB" out="WR"/>' },
        { find: '<prl in="B" out="W"/>', replace: '' },
      ],
      program: null,
    };
    const now = PROGRAM.replace('<one in="B" out="W"/>', '<one in="B" out="G"/>');
    const p = propose({ text: PROGRAM, whole: true }, now, answer);
    expect(p.base).toBe(now);
    expect(p.edits.map((e) => [e.status, e.changed])).toEqual([
      ['missing', true],
      ['applied', false],
      ['missing', false],
    ]);
    expect(editWhy(p.edits[0])).toMatch(/hai cambiato/);
    expect(editWhy(p.edits[2])).toMatch(/non c’è/);
    expect(p.target).toBe(now.replace('out="WW"', 'out="WR"'));
    expect(proposalWords(p)).toBe('3 sostituzioni: una si applica, 2 no.');
    // On the text unchanged, the same answer.
    const same = propose({ text: PROGRAM, whole: true }, PROGRAM, answer);
    expect(same.edits.map((e) => e.status)).toEqual(['applied', 'applied', 'missing']);
    expect(same.edits.every((e) => !e.changed)).toBe(true);
  });
});

describe('the whole program', () => {
  const program = PROGRAM.replace('out="WW"', 'out="WR"');

  it('is taken only when the program went whole and small, as pieces', () => {
    const p = propose({ text: PROGRAM, whole: true }, PROGRAM, { edits: [{ find: 'x', replace: 'y' }], program });
    expect(p.program).toBe('used');
    expect(p.edits).toEqual([]);
    expect(p.target).toBe(program);
    expect(lineDiff(p.base, p.target)).toHaveLength(1);
  });

  it('is dropped when only a part went, or past the ceiling', () => {
    expect(propose({ text: PROGRAM, whole: false }, PROGRAM, { edits: [], program }).program).toBe('dropped');
    const big = `${PROGRAM}<!-- ${'parola '.repeat(WHOLE_PROGRAM_TOKENS * 2)} -->\n`;
    expect(estimateTokens(big)).toBeGreaterThan(WHOLE_PROGRAM_TOKENS);
    expect(wholeAllowed({ text: big, whole: true })).toBe(false);
    const p = propose({ text: big, whole: true }, big, { edits: [], program });
    expect(p.program).toBe('dropped');
    expect(p.target).toBe(big);
    expect(proposalWords(p)).toMatch(/non si prende/);
    expect(propose({ text: PROGRAM, whole: true }, PROGRAM, { edits: [], program: null }).program).toBe('none');
  });

  it('over a text changed meanwhile, the pieces that still find their place', () => {
    const now = `${PROGRAM}<!-- end -->\n`;
    const p = propose({ text: PROGRAM, whole: true }, now, { edits: [], program });
    expect(p.lost).toBe(0);
    expect(p.target).toBe(`${program}<!-- end -->\n`);
  });
});

describe('the compile before accepting, and «Correggi»', () => {
  it('a piece that breaks the program says so with its line', () => {
    const broken = applyEdits(PROGRAM, [{ find: '<all in="WB" out="WW"/>', replace: '<all in="WB"/>' }]).text;
    const v = validateMjx(broken);
    expect(v.ok).toBe(false);
    expect(v.ok ? 0 : v.line).toBe(3);
    expect(verdictWords(v.ok ? { ok: true } : { ok: false, line: v.line, error: v.error })).toMatch(/^✗ non compila/);
    expect(validateMjx(PROGRAM).ok).toBe(true);
    expect(verdictWords({ ok: true })).toBe('✓ compila');
    expect(verdictWords(undefined)).toBe('compilo…');
  });

  it('the question of «Correggi»: the error and the lines around it', () => {
    const text = Array.from({ length: 40 }, (_, i) => `line ${i + 1}`).join('\n');
    const q = fixQuestion(text, { line: 20, text: 'unknown symbol' });
    expect(q.prompt).toMatch(/does not compile/);
    expect(q.error).toBe('Line 20: unknown symbol');
    expect(q.part).toMatchObject({ from: 10, to: 30 });
    const near = fixQuestion(text, { line: 2, text: 'x' });
    expect(near.part?.from).toBe(1);
    const card = fixQuestion(text, { reasons: ['il modello è troppo alto', 'un frammento staccato'] });
    expect(card.error).toBe('il modello è troppo alto\nun frammento staccato');
    expect(card.part).toBeUndefined();
  });
});
