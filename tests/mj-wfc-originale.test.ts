// The wfc and the inference of MarkovJunior of mxgmn in our engine (T530, A1-5, ADR-0276; docs/design/markov-allineamento.md § 3.4, § 3.6,
// § 8).
//
// With the switch of the semantics on (`semantics: 'mj'`, T526, ADR-0263): the wfc takes the original's steps (WFCNode.Go: the good seed and
// the new grid, empty; one observation a step; the step that writes the patterns; then its nodes), what an observation writes of the present
// and the states of a search's trajectory are out of the list of changes (`state[i] = obs.from`, `Array.Copy`: no `ip.changes`), and on a
// flat grid the search is the original's Search.Run (the frontier .NET's PriorityQueue, the forward estimate that never takes a potential of
// 1000, `limit="0"`, the tries of a prl, the exception of an `all` with a `*` in an output). The oracle is the reference
// (lab/banco/conformita/riferimento.ts, the original line by line, its Search since T530): the same grid voxel by voxel, the same steps, the
// same end. The models of the repository against what the C# printed are in tests/mj-conformita.test.ts. Ours on purpose (ADR-0263): a
// contradiction is any cell left without patterns, the windows of a sample are counted on the sample.

import { describe, expect, it } from 'vitest';
import { runReference } from '../lab/banco/conformita/riferimento';
import { OFFICIAL_FILES } from '../lab/mjx/official/index';
import { run, Stepper, type Grid3, type Program3 } from '../src/mj/engine';
import { compileMjx, mjxIncludes } from '../src/mj/model';
import { MJX_LIMITS } from '../src/mj/run';

type Vec3 = [number, number, number];
const SEEDS = [1, 2, 3, 4];

/** The grid as the reference writes it: a line per row, the layers from the bottom with a blank line between them. */
function text(g: Grid3, empty: string): string {
  const layers: string[] = [];
  for (let z = 0; z < g.Z; z++) {
    const rows: string[] = [];
    for (let y = 0; y < g.Y; y++) {
      let row = '';
      for (let x = 0; x < g.X; x++) {
        const c = g.cells[x + y * g.X + z * g.X * g.Y];
        row += c === 0 ? empty : g.alphabet[c];
      }
      rows.push(row);
    }
    layers.push(rows.join('\n'));
  }
  return layers.join('\n\n');
}

const compiled = (xml: string, size: Vec3, semantics: 'mj' | 'ours') => {
  const files = mjxIncludes(xml, (f) => OFFICIAL_FILES[f], { original: true });
  return compileMjx(xml, { size, files, original: true, strict: true, ...(semantics === 'mj' ? { semantics } : {}) });
};

/** Our engine from an empty box, the switch on unless told `ours`: its grid, steps and end. */
function ours(xml: string, size: Vec3, seed: number, steps: number, semantics: 'mj' | 'ours' = 'mj') {
  const m = compiled(xml, size, semantics);
  const r = run(m.program as Program3, seed, steps, MJX_LIMITS);
  return { text: text(r.grid, m.background), steps: r.steps, finished: r.finished };
}

/** The reference, the original line by line. */
function original(xml: string, size: Vec3, seed: number, steps: number) {
  const r = runReference(xml, size, seed, steps, OFFICIAL_FILES);
  return { text: r.text, steps: r.steps, finished: r.finished };
}

function asTheOriginal(xml: string, size: Vec3, steps = 50000, seeds = SEEDS): void {
  for (const seed of seeds) expect(ours(xml, size, seed, steps), `seme ${seed}`).toEqual(original(xml, size, seed, steps));
}

// Surface of the repository (lab/banco/conformita/mxgmn/): a lone wfc of 48 tiles on 10×10×10, 506 observations with seed 1.
const SURFACE = '<sequence values="B">\n  <wfc values="BW" tileset="Surface"/>\n</sequence>';

describe('la wfc dell’originale', () => {
  it('i passi: il seme buono, un’osservazione per passo, il passo che scrive i motivi, la fine (509 col seme 1)', () => {
    asTheOriginal(SURFACE, [10, 10, 10]);
    expect(ours(SURFACE, [10, 10, 10], 1, 50000).steps).toBe(509);
  });

  it('fermata a metà dell’onda la griglia è quella nuova, vuota, come nell’originale; fermata dopo, i motivi', () => {
    for (const steps of [1, 2, 300, 507, 508]) {
      const o = ours(SURFACE, [10, 10, 10], 1, steps);
      expect(o, `${steps} passi`).toEqual(original(SURFACE, [10, 10, 10], 1, steps));
      expect(o.finished).toBe(false);
      if (steps < 508) expect(new Set(o.text.replace(/\s/g, '')), `${steps} passi: vuota`).toEqual(new Set(['B']));
    }
    // At step 508 the patterns are written; the 509th is the branch that finds nothing and ends the run.
    expect(ours(SURFACE, [10, 10, 10], 1, 508).text).toBe(original(SURFACE, [10, 10, 10], 1, 50000).text);
  });

  it('i nodi della wfc girano dopo il passo che scrive i motivi, sulla griglia nuova (un’onda con le sue regole)', () => {
    const xml = '<sequence values="BW">\n  <all in="B" out="W"/>\n  <wfc values="BWU" tileset="Surface">\n    <rule in="W" out="Empty"/>\n    <one in="B" out="U" steps="3"/>\n  </wfc>\n</sequence>';
    asTheOriginal(xml, [6, 6, 6]);
  });

  it('il passo persistente fa i passi della wfc uno alla volta, come la corsa di run', () => {
    const m = compiled(SURFACE, [10, 10, 10], 'mj');
    const whole = run(m.program as Program3, 2, 50000, MJX_LIMITS);
    const g: Grid3 = { X: 10, Y: 10, Z: 10, cells: new Uint8Array(1000), alphabet: whole.grid.alphabet.slice(), log: [], epoch: 0 };
    const s = new Stepper(g, m.program, 2, MJX_LIMITS);
    let made = 0;
    for (let k = 0; k < 100; k++) made += s.advance(37);
    // The Stepper counts every turn but the last one, in which the run ends (ADR-0273).
    expect(made).toBe(whole.steps - 1);
    expect(text(g, m.background)).toBe(text(whole.grid, m.background));
  });
});

describe('l’inferenza dell’originale', () => {
  it('ciò che un’osservazione riscrive del presente è fuori dalla lista dei cambi: un nodo che ha già guardato non lo vede', () => {
    const xml = [
      '<sequence values="BWRG">',
      '  <one in="BBBB" out="WBGB" steps="1" symmetry="()"/>',
      '  <markov>',
      '    <one in="R" out="W"/>',
      '    <one in="WB" out="WW">',
      '      <observe value="G" from="R" to="W"/>',
      '      <observe value="B" to="W"/>',
      '    </one>',
      '  </markov>',
      '</sequence>',
    ].join('\n');
    asTheOriginal(xml, [4, 1, 1], 1000);
  });

  it('gli stati della traiettoria di una ricerca sono fuori dalla lista dei cambi (Array.Copy)', () => {
    const xml = [
      '<sequence values="BRWGD">',
      '  <one in="BBBB" out="RBBD" steps="1" symmetry="()"/>',
      '  <markov>',
      '    <one in="G" out="W"/>',
      '    <one in="RB" out="GR" search="True">',
      '      <observe value="D" from="B" to="R"/>',
      '      <observe value="R" to="G"/>',
      '      <observe value="B" to="G"/>',
      '    </one>',
      '  </markov>',
      '</sequence>',
    ].join('\n');
    asTheOriginal(xml, [4, 1, 1], 1000);
  });

  it('limit="0": venti tentativi che non tengono uno stato, ognuno un numero della corsa', () => {
    const xml = [
      '<sequence values="BRWGD">',
      '  <one in="BBBBBBBB" out="RBBBBBBD" steps="1" symmetry="()"/>',
      '  <one in="RB" out="WR" search="True" limit="0">',
      '    <observe value="D" from="B" to="R"/>',
      '    <observe value="R" to="W"/>',
      '    <observe value="B" to="W"/>',
      '  </one>',
      '  <prl in="W" out="G" p="0.5"/>',
      '</sequence>',
    ].join('\n');
    asTheOriginal(xml, [8, 1, 1], 1000);
  });

  it('una prl con search cerca lo stesso: i suoi tentativi tirano dal generatore della corsa, e la traiettoria non si rifà', () => {
    const xml = [
      '<sequence values="BRWGD">',
      '  <one in="BBBBBBBB" out="RBBBBBBD" steps="1" symmetry="()"/>',
      '  <prl in="RB" out="WR" search="True" limit="3">',
      '    <observe value="D" from="B" to="R"/>',
      '    <observe value="R" to="W"/>',
      '    <observe value="B" to="W"/>',
      '  </prl>',
      '  <prl in="W" out="G" p="0.5"/>',
      '</sequence>',
    ].join('\n');
    asTheOriginal(xml, [8, 1, 1], 1000);
  });

  it('la stima in avanti dell’originale non prende un potenziale di 1000: la ricerca non comincia, e il nodo sceglie a caso', () => {
    const N = 1001;
    const xml = [
      '<sequence values="BRWD">',
      `  <one in="${'B'.repeat(N)}" out="R${'B'.repeat(N - 2)}D" steps="1" symmetry="()"/>`,
      '  <one in="RB" out="BR" search="True">',
      '    <observe value="D" from="B" to="R"/>',
      '    <observe value="R" to="B"/>',
      '  </one>',
      '  <prl in="B" out="W" p="0.5"/>',
      '</sequence>',
    ].join('\n');
    asTheOriginal(xml, [N, 1, 1], 5000, [1, 2]);
  });

  it('una all con search e un * nell’uscita: l’originale si ferma (Search.Apply scrive 0xff), e noi col motivo', () => {
    const xml = ['<sequence values="BRW">', '  <one in="BBB" out="RBB" steps="1" symmetry="()"/>', '  <all in="RB" out="*R" search="True">', '    <observe value="B" to="R"/>', '  </all>', '</sequence>'].join('\n');
    expect(() => original(xml, [3, 1, 1], 1, 100)).toThrow(/IndexOutOfRange/);
    expect(() => ours(xml, [3, 1, 1], 1, 100)).toThrow(/0xff/);
  });

  it('su una griglia di più strati la ricerca resta la nostra (l’originale confronta solo il primo strato): trova il futuro', () => {
    const xml = ['<sequence values="BRD">', '  <one in="B B B B" out="D B B R" steps="1" symmetry="()"/>', '  <one in="R B" out="B R" search="True">', '    <observe value="D" from="B" to="R"/>', '    <observe value="R" to="B"/>', '  </one>', '</sequence>'].join('\n');
    for (const seed of [1, 2]) {
      const o = ours(xml, [1, 1, 4], seed, 100);
      expect(o.finished).toBe(true);
      expect(o.text.replace(/\s/g, '')).toBe('BBBR');
    }
  });
});
