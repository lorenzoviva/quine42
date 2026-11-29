// The debugger of the MJ editor (T520, ADR-0308): the trace node by node, with the line each node is written on, the steps one at a time,
// a node at a time and to a breakpoint, the counts of what each node did, and how many times a rule node matches now with what it would
// replace (`one` 1 of 26, `prl p=0.5` 13 of 26, `all` at most 26 of 26). The run is the editor's: stepped to the end, the grid of runMjx.

import { describe, expect, it } from 'vitest';
import { estimateText, MjDebugger, nodeTip, stateLine, type DebugGoal } from '../src/mj/debug';
import { compileMjx } from '../src/mj/model';
import { runMjx } from '../src/mj/run';

/** Line numbers of a text: the line where `mark` first appears. */
const lineOf = (xml: string, mark: string) => xml.split('\n').findIndex((l) => l.includes(mark)) + 1;

const ROW = (body: string, root = 'sequence', size = '26 1 1', values = 'BWR') => `<${root} values="${values}" size="${size}">\n${body}\n</${root}>`;

/** Goes to the end, a step at a time. */
function toEnd(d: MjDebugger): number {
  let n = 0;
  while (!d.over && n < 100_000) {
    d.advance({ kind: 'step', n: 1 });
    n++;
  }
  return n;
}

describe('il debugger: le righe dei nodi (T520)', () => {
  const XML = `<sequence values="BWRG" size="8 8 1">
  <!-- un commento -->
  <one in="B" out="W" steps="2"/>
  <markov>
    <all in="WB" out="WW" steps="1"/>
    <one>
      <rule in="W" out="R"/>
      <rule in="R" out="G"/>
    </one>
  </markov>
  <map scale="2 2 1" values="BWRG">
    <rule in="G" out="R"/>
    <prl in="R" out="G" p="0.5"/>
  </map>
</sequence>`;

  it('ogni nodo ha la riga in cui è scritto, la fine del suo elemento e le righe delle regole', () => {
    const d = MjDebugger.fromXml(XML, 1);
    const s = d.state();
    const byType = (t: string) => s.nodes.filter((n) => n.type === t);
    expect(s.nodes[0]).toMatchObject({ id: 1, type: 'sequence', line: 1, end: lineOf(XML, '</sequence>'), depth: 0 });
    const [first, inner] = byType('one');
    expect(first).toMatchObject({ line: lineOf(XML, 'steps="2"'), end: lineOf(XML, 'steps="2"'), limit: 2, parent: 1 });
    expect(byType('markov')[0]).toMatchObject({ line: lineOf(XML, '<markov>'), end: lineOf(XML, '</markov>') });
    expect(byType('all')[0].line).toBe(lineOf(XML, 'in="WB"'));
    expect(inner).toMatchObject({ line: lineOf(XML, '<one>'), end: lineOf(XML, '</one>'), rules: [lineOf(XML, 'in="W" out="R"'), lineOf(XML, 'in="R" out="G"')] });
    // The map and the sequence the compiler makes of it with its nodes are written on the map's line.
    const map = byType('map')[0];
    expect(map.line).toBe(lineOf(XML, '<map'));
    expect(s.nodes[map.parent! - 1]).toMatchObject({ type: 'sequence', line: lineOf(XML, '<map'), end: lineOf(XML, '</map>') });
    expect(byType('prl')[0].line).toBe(lineOf(XML, '<prl'));
    // The ids are the order of the XML, as the trace counts them.
    expect(s.nodes.map((n) => n.id)).toEqual(s.nodes.map((_, i) => i + 1));
  });

  it('sotto una riga, il nodo più interno; su una riga di regola, quella regola', () => {
    const d = MjDebugger.fromXml(XML, 1);
    expect(d.nodesAt(lineOf(XML, 'in="R" out="G"'))[0].type).toBe('one');
    expect(d.nodesAt(lineOf(XML, '<markov>'))[0].type).toBe('markov');
    expect(d.nodesAt(lineOf(XML, '<prl'))[0].type).toBe('prl');
    expect(d.nodesAt(lineOf(XML, 'un commento'))[0].type).toBe('sequence');
    const breakable = d.breakable();
    expect(breakable.has(lineOf(XML, 'in="R" out="G"'))).toBe(true);
    expect(breakable.has(lineOf(XML, 'un commento'))).toBe(false);
  });

  it('un nodo importato si accende sulla riga del suo <import>', () => {
    const files = { 'parte.xml': '<sequence values="BW">\n  <one in="B" out="W" steps="3"/>\n</sequence>' };
    const xml = '<sequence values="BW" size="6 6 1">\n  <one in="B" out="W" steps="1"/>\n  <import file="parte"/>\n</sequence>';
    const s = MjDebugger.fromXml(xml, 2, { files }).state();
    const imported = s.nodes.filter((n) => n.file === 'parte');
    expect(imported.length).toBeGreaterThan(0);
    for (const n of imported) expect(n.line).toBe(3);
    expect(imported.find((n) => n.type === 'one')).toMatchObject({ fileLine: 2 });
  });

  it('il compilatore senza sources dà lo stesso programma, e senza le fonti', () => {
    const plain = compileMjx(XML);
    const traced = compileMjx(XML, { sources: true });
    expect(plain.sources).toBeUndefined();
    expect(JSON.stringify(traced.program)).toBe(JSON.stringify(plain.program));
    expect(traced.sources?.size).toBeGreaterThan(5);
  });
});

describe('il debugger: i conti (T520)', () => {
  it('one: corrisponde 26 volte e ne sostituirebbe 1', () => {
    const xml = ROW('  <one in="B" out="W"/>');
    const d = MjDebugger.fromXml(xml, 1);
    const m = d.matches(2)!;
    expect(m).toMatchObject({ matches: 26, expected: 1, ceiling: false });
    expect(estimateText(m)).toBe('1 su 26');
    d.advance({ kind: 'step', n: 1 });
    const s = d.state();
    expect(s.current).toBe(2);
    expect(s.chain).toEqual([1, 2]);
    expect(s.last).toMatchObject({ node: 2, cells: 1, changes: { 'B→W': 1 }, rules: [0] });
    expect(s.nodes[1]).toMatchObject({ runs: 1, cells: 1, first: s.step, last: s.step, fired: [1], entries: 1 });
    expect(d.matches(2)!.matches).toBe(25);
  });

  it('prl p=0.5: 13 su 26', () => {
    const d = MjDebugger.fromXml(ROW('  <prl in="B" out="W" p="0.5"/>'), 1);
    const m = d.matches(2)!;
    expect(m).toMatchObject({ matches: 26, expected: 13 });
    expect(estimateText(m)).toBe('13 su 26');
  });

  it('all: al più 26 su 26, e una regola di due celle non si conta in verticale su una riga', () => {
    const d = MjDebugger.fromXml(ROW('  <all in="B" out="W"/>'), 1);
    expect(estimateText(d.matches(2)!)).toBe('al più 26 su 26');
    const two = MjDebugger.fromXml(ROW('  <one in="BB" out="WW"/>'), 1);
    expect(two.matches(2)!.matches).toBe(25);
  });

  it('due regole: i conti per regola, e il passo dice quale si è applicata', () => {
    const xml = ROW('  <one>\n    <rule in="B" out="W"/>\n    <rule in="BW" out="RR"/>\n  </one>', 'sequence', '6 1 1');
    const d = MjDebugger.fromXml(xml, 3);
    const m = d.matches(2)!;
    expect(m.perRule).toEqual([6, 0]);
    d.advance({ kind: 'step', n: 1 });
    // A W now: the second rule finds a BW (its mirror too: the symmetry of the plane).
    expect(d.matches(2)!.perRule[1]).toBeGreaterThan(0);
    expect(nodeTip(d.state(), 2, d.matches(2), 1).join('\n')).toMatch(/▸r2/);
  });

  it('nella semantica nostra conta dove cambierebbe qualcosa, in quella di MarkovJunior dove l’ingresso sta', () => {
    const xml = ROW('  <one in="B" out="W" steps="3"/>\n  <one in="*" out="W"/>');
    const mj = new MjDebugger(compileMjx(xml, { sources: true }), 1);
    const ours = new MjDebugger(compileMjx(xml, { sources: true, semantics: 'ours' }), 1);
    for (const d of [mj, ours]) d.advance({ kind: 'node' });
    for (const d of [mj, ours]) while (d.state().current !== 3 && !d.over) d.advance({ kind: 'step', n: 1 });
    expect(mj.matches(3)!.matches).toBe(26);
    expect(ours.matches(3)!.changes.reduce((a, b) => a + b)).toBeLessThan(26);
    expect(ours.matches(3)!.matches).toBe(ours.matches(3)!.changes[0]);
  });

  it('steps: i passi del nodo contro il suo tetto, e da esaurito non agirebbe', () => {
    const d = MjDebugger.fromXml(ROW('  <one in="B" out="W" steps="3"/>\n  <one in="W" out="R"/>'), 1);
    d.advance({ kind: 'step', n: 3 });
    const s = d.state();
    expect(s.why).toBe('steps');
    expect(s.nodes[1]).toMatchObject({ runs: 3, count: 3, limit: 3 });
    expect(d.matches(2)!.spent).toBe(true);
    expect(nodeTip(s, 2).join('\n')).toMatch(/steps=3: 3 su 3/);
  });

  it('markov: i giri, le entrate e i passi dei figli', () => {
    const xml = ROW('  <one in="W" out="R"/>\n  <one in="B" out="W"/>', 'markov', '6 1 1');
    const d = MjDebugger.fromXml(xml, 1);
    toEnd(d);
    const s = d.state();
    expect(s.over && s.finished).toBe(true);
    expect(s.why).toBe('end');
    expect(s.nodes[0]).toMatchObject({ type: 'markov', runs: 12, entries: 1, cells: 12 });
    expect(s.nodes[1]).toMatchObject({ runs: 6, entries: 6 });
    expect(s.nodes[2]).toMatchObject({ runs: 6, entries: 6 });
    expect(nodeTip(s, 1).join('\n')).toMatch(/giri del markov: 12 · #2 ×6 · #3 ×6/);
  });
});

describe('il debugger: come si cammina (T520)', () => {
  const XML = ROW('  <one in="B" out="W" steps="5"/>\n  <sequence>\n    <one in="W" out="R" steps="2"/>\n    <one>\n      <rule in="R" out="B"/>\n      <rule in="WB" out="GG"/>\n    </one>\n  </sequence>', 'sequence', '12 1 1', 'BWRG');

  it('avanti di un nodo: fino al primo passo di un altro nodo', () => {
    const d = MjDebugger.fromXml(XML, 1);
    d.advance({ kind: 'step', n: 1 });
    expect(d.state().current).toBe(2);
    d.advance({ kind: 'node' });
    const s = d.state();
    expect(s).toMatchObject({ current: 4, actions: 6, why: 'node', chain: [1, 3, 4] });
    expect(stateLine(s)).toMatch(/#4 one \(riga 4\)/);
  });

  it('fino a un punto d’interruzione: su un nodo, su un contenitore quando ci si entra, su una regola quando si applica', () => {
    const toLine = (lines: number[]) => {
      const d = MjDebugger.fromXml(XML, 1);
      const goal: DebugGoal = { kind: 'break', lines };
      d.advance(goal);
      return d.state();
    };
    expect(toLine([4])).toMatchObject({ current: 4, why: 'breakpoint', actions: 6 });
    // The sequence: when the run comes into it, its first step (#4).
    expect(toLine([3])).toMatchObject({ current: 4, actions: 6 });
    // The second rule of #5, the first time it is applied.
    const s = toLine([lineOf(XML, 'in="WB"')]);
    expect(s.current).toBe(5);
    expect(s.last?.rules).toEqual([1]);
    expect(s.breakpoints).toEqual([lineOf(XML, 'in="WB"')]);
  });

  it('senza punti d’interruzione si va alla fine, e una riga senza nodo non ferma', () => {
    const d = MjDebugger.fromXml(XML, 1);
    expect(d.advance({ kind: 'break', lines: [999] })).toBe(true);
    expect(d.state()).toMatchObject({ over: true, why: 'end' });
    // Once over, nothing moves.
    const at = d.state().step;
    expect(d.advance({ kind: 'step', n: 1 })).toBe(true);
    expect(d.state().step).toBe(at);
  });

  it('a pezzi di pochi giri: lo stesso traguardo riprende da dove era', () => {
    const d = MjDebugger.fromXml(XML, 1);
    const goal: DebugGoal = { kind: 'step', n: 8 };
    let calls = 0;
    while (!d.advance(goal, 1)) calls++;
    expect(calls).toBeGreaterThan(3);
    expect(d.state().actions).toBe(8);
  });

  it('i dati sono serializzabili', () => {
    const d = MjDebugger.fromXml(XML, 1);
    d.advance({ kind: 'step', n: 7 });
    const s = d.state();
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
    expect(structuredClone(d.matches(5))).toEqual(d.matches(5));
  });

  it('a passi fino alla fine è la corsa dell’editor, voxel per voxel', () => {
    const xml = `<sequence values="BRGY" origin="True" size="14 14 5">
  <one in="RB" out="RG" steps="40"/>
  <markov>
    <all in="GB" out="GY" steps="2"/>
    <prl in="Y B" out="Y G" p="0.2"/>
  </markov>
</sequence>`;
    for (const seed of [1, 9]) {
      const d = MjDebugger.fromXml(xml, seed);
      toEnd(d);
      const r = runMjx(compileMjx(xml), seed);
      expect(d.state().step).toBe(r.steps);
      expect(Buffer.from(d.grid.cells).equals(Buffer.from(r.grid.cells))).toBe(true);
      // Every action of a leaf is counted once: the leaves' runs add up to the actions.
      const s = d.state();
      const leaves = s.nodes.filter((n) => n.type !== 'sequence' && n.type !== 'markov');
      expect(leaves.reduce((a, n) => a + n.runs, 0)).toBe(s.actions);
    }
  });
});
