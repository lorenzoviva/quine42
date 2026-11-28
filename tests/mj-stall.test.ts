// Why a program does not finish, under MarkovJunior's semantics (T534, A1-9; docs/design/markov-allineamento.md § 6.4, § 8): the cases of
// T498 and of the bench of conformity that do not finish in the original (d8, the storeys of the author's fort, c4) give the right reason,
// in the validator and in the Sculptor's checks; the hints of the text say what may not finish; a watched run is the same run; and a wfc,
// one observation a step, fits in every budget of steps the world gives.

import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { OFFICIAL_FILES } from '../lab/mjx/official/index';
import { run, runOn, type Grid3 } from '../src/mj/engine';
import { compileMjx, mjxIncludes } from '../src/mj/model';
import { ACT_STEPS, MJX_LIMITS } from '../src/mj/run';
import { loopHints, MODEL_STEPS, programOf, ruleEffect, StallWatch, stallReason } from '../src/mj/stall';
import { classOf } from '../src/mj/classes';
import { checkProgram } from '../src/kernel/agents/sculptor';
import { HANDMADE_LIMITS, handmadeProgramErrors } from '../src/kernel/handmade';
import { modelErrors, WFC_STEPS, WORLD_NODE_LIMITS } from '../src/kernel/validator';

const bench = (dir: string, name: string) => ({ xml: fs.readFileSync(`${dir}/${name}.xml`, 'utf8'), start: fs.readFileSync(`${dir}/${name}.txt`, 'utf8').trim() });
const MARKOV = 'lab/banco/markov/programmi';
const CONFORMITY = 'lab/banco/conformita/programmi';

/** A row of cells as the bench writes it, the first value the empty cell. */
function rowOf(start: string, empty: string): Grid3 {
  const alphabet = ['.'];
  const cells = Uint8Array.from([...start].map((ch) => {
    if (ch === empty) return 0;
    let i = alphabet.indexOf(ch);
    if (i < 0) i = alphabet.push(ch) - 1;
    return i;
  }));
  return { X: start.length, Y: 1, Z: 1, cells, alphabet, log: [], epoch: 0 };
}

/** A case of a bench on its row under the contract's semantics, watched: the run and its reason. */
function watched(xml: string, start: string, maxSteps = 400) {
  const m = compileMjx(xml, { size: [start.length, 1, 1] });
  const watch = new StallWatch(m.program.program, { maxSteps });
  const r = runOn(rowOf(start, m.background), m.program, 1, maxSteps, undefined, { watch });
  return { r, watch, reason: stallReason(r, watch, programOf(m)) };
}

// The storeys of the author's fort as T498 reduced them (lab/banco/markov/programmi/l4-piani.xml), on its tower: in the original the
// sequence, asked again, finds the top to build on, and there the mark goes from N to M and back for ever.
const TOWER = bench(MARKOV, 'l4-piani').xml.replace('<sequence values="BtwFMN" symmetry="()">', '<sequence values="BtwFMN" symmetry="()" ground="t">');

describe('perché un programma non finisce (T534)', () => {
  it('d8: la prl che non cambia niente fa i passi, la griglia non cambia più, e il motivo lo dice', () => {
    const { xml, start } = bench(MARKOV, 'd8-prl-che-non-cambia');
    const { r, watch, reason } = watched(xml, start);
    expect(r.finished).toBe(false);
    expect(watch.kind()).toBe('idle');
    expect(reason).toMatch(/^<prl> "R" → "R" fa 100% dei passi e la griglia non cambia più: la regola "R" → "R" della <prl> non cambia niente/);
    expect(reason).toMatch(/toglila, o dai steps al nodo/);
  });

  it('c4: il path senza steps riesce a ogni giro anche senza disegnare, e il motivo lo dice', () => {
    const { xml, start } = bench(CONFORMITY, 'c4-path-senza-colore');
    const { r, watch, reason } = watched(xml, start);
    expect(r.finished).toBe(false);
    expect(watch.kind()).toBe('idle');
    // The empty cell by its name (B), not the engine's air.
    expect(reason).toMatch(/^<path> da "R" a "G" su "B" fa 100% dei passi e la griglia non cambia più: .*riesce ogni volta che c'è una via, anche se non disegna niente/);
    expect(reason).toMatch(/dagli steps="1"/);
  });

  it('i piani del forte (l4): il markov dentro la sequenza si rifà, la griglia torna com’era, e il segno lo rimette un nodo che non è una moneta', () => {
    const m = compileMjx(TOWER, { size: [2, 2, 64] });
    const watch = new StallWatch(m.program.program, { maxSteps: 20_000 });
    const r = run(m.program, 1, 20_000, MJX_LIMITS, { watch });
    expect(r.finished).toBe(false);
    expect(watch.kind()).toBe('loop');
    const reason = stallReason(r, watch, programOf(m))!;
    expect(reason).toMatch(/^<markov> che comincia con <all> "M" → "N" dentro <sequence> si rifà senza fine e la griglia torna com’era/);
    expect(reason).toMatch(/un ramo dentro un altro si rifà finché, dal suo inizio, un giro intero non trova niente; qui il suo segno "M" lo rimette <all> "N" → "M", non una moneta/);
    expect(reason).toMatch(/<prl in="N" out="M" p="0.5"\/>/);
  });

  it('ciò che finisce non ha motivo; un programma che cresce senza fine dice il nodo che cresce', () => {
    const done = watched('<sequence values="BRG" symmetry="()"><one in="RB" out="RR"/></sequence>', 'RBBB');
    expect(done.r.finished).toBe(true);
    expect(done.reason).toBeUndefined();
    // A growth stopped by its budget: the grid still changes, and the node that grows is said.
    const grows = watched('<sequence values="BRG" symmetry="()"><one in="RB" out="RR"/></sequence>', `R${'B'.repeat(300)}`, 100);
    expect(grows.r.finished).toBe(false);
    expect(grows.watch.kind()).toBe('grows');
    expect(grows.reason).toMatch(/^cresce ancora: il nodo che fa i passi è <one> "RB" → "RR" .*ogni crescita deve avere steps/);
  });

  it('una corsa guardata è la stessa corsa: la griglia, i passi, la fine', () => {
    const xml = fs.readFileSync('universe/models/tree.xml', 'utf8');
    const files = mjxIncludes(xml, (f) => { try { return fs.readFileSync(`universe/models/${f}`, 'utf8'); } catch { return undefined; } });
    const m = compileMjx(xml, { size: [20, 20, 30], files });
    for (const seed of [1, 2]) {
      const bare = run(m.program, seed, 2000, MJX_LIMITS);
      const seen = run(m.program, seed, 2000, MJX_LIMITS, { watch: new StallWatch(m.program.program, { maxSteps: 2000 }) });
      expect({ steps: seen.steps, finished: seen.finished, cells: Array.from(seen.grid.cells) }).toEqual({ steps: bare.steps, finished: bare.finished, cells: Array.from(bare.grid.cells) });
    }
    const tower = compileMjx(TOWER, { size: [2, 2, 64] });
    const bare = run(tower.program, 3, 5000, MJX_LIMITS);
    const seen = run(tower.program, 3, 5000, MJX_LIMITS, { watch: new StallWatch(tower.program.program, { maxSteps: 5000 }) });
    expect(Array.from(seen.grid.cells)).toEqual(Array.from(bare.grid.cells));
    expect(seen.steps).toBe(bare.steps);
  });
});

describe('il motivo nel validatore, nei controlli dello Scultore e nelle carte fatte a mano (T534)', () => {
  // d8 in a box: a prl that changes nothing never ends; what grows first is a real model.
  const STALL = '<sequence values="BRG" origin="True"><one in="RB" out="RR" steps="20"/><prl in="R" out="R"/></sequence>';

  it('il validatore dice il nodo e il perché', () => {
    const errors = modelErrors('models/fermo.xml', STALL, 1_000);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/^models\/fermo\.xml: il programma non finisce in 1 secondi: <prl> "R" → "R" fa \d+% dei passi e la griglia non cambia più: la regola "R" → "R" della <prl> non cambia niente/);
    // Not a slow program: the advice of `tempo` is not given.
    expect(errors[0]).not.toMatch(/tempo/);
  });

  it('i controlli dello Scultore lo dicono, e lo Scultore lo legge nel suo errore', () => {
    const c = checkProgram(STALL, classOf('object')!);
    expect(c.error).toMatch(/il programma non finisce in 8 secondi: <prl> "R" → "R" fa \d+% dei passi e la griglia non cambia più/);
  }, 20_000);

  it('una carta fatta a mano che non finisce dice perché', () => {
    const errors = handmadeProgramErrors({ kind: 'model', xml: STALL, class: 'object' }, { ...HANDMADE_LIMITS, steps: 2_000 });
    expect(errors.join()).toMatch(/il seme 1 non finisce entro 2000 passi e 4 s: <prl> "R" → "R" fa \d+% dei passi/);
  });

  it('un programma lento cresce ancora: il nodo che cresce, e il consiglio di tempo', () => {
    const e = modelErrors('models/lento.xml', '<sequence values="BRG" size="200 200 40" origin="True"><one in="RB" out="RR"/></sequence>', 300)[0];
    expect(e).toMatch(/^models\/lento\.xml: il programma non finisce in 0 secondi: cresce ancora: il nodo che fa i passi è <one> "RB" → "RR"/);
    expect(e).toMatch(/può avere `tempo` in models\/index\.json$/);
  });
});

describe('gli avvisi statici (T534)', () => {
  const hints = (xml: string, size: [number, number, number] = [6, 1, 1]) => {
    const m = compileMjx(xml, { size });
    return loopHints(programOf(m)).map((h) => `${h.kind}: ${h.text}`);
  };

  it('le regole: una che non cambia niente, una che può scrivere ciò che c’è, in una prl o in una all senza steps; non in una one, né con steps', () => {
    expect(ruleEffect({ in: 'R', out: 'R' })).toBe('no-op');
    expect(ruleEffect({ in: 'R*', out: 'R*' })).toBe('no-op');
    expect(ruleEffect({ in: 'R*', out: 'RR' })).toBe('may-keep');
    expect(ruleEffect({ in: 'R[BG]', out: 'RG' })).toBe('may-keep');
    expect(ruleEffect({ in: 'R[BG]', out: 'RR' })).toBe('changes');
    expect(ruleEffect({ in: 'RB', out: 'RR' })).toBe('changes');
    expect(ruleEffect({ in: 'Rx', out: 'RB' }, { x: 'BG' })).toBe('may-keep');
    expect(hints('<sequence values="BRG"><prl in="R" out="R"/></sequence>')).toEqual([expect.stringMatching(/^rule: la regola "R" → "R" della <prl> non cambia niente/)]);
    expect(hints('<sequence values="BRG"><all in="R*" out="RR"/></sequence>')).toEqual([expect.stringMatching(/^rule: la regola "R\*" → "RR" della <all> può scrivere ciò che c'è già/)]);
    expect(hints('<sequence values="BRG"><one in="R*" out="RR"/></sequence>')).toEqual([]);
    expect(hints('<sequence values="BRG"><all in="R*" out="RR" steps="3"/></sequence>')).toEqual([]);
    expect(hints('<sequence values="BRG"><all in="RB" out="RR"/></sequence>')).toEqual([]);
  });

  it('path: senza steps in una sequenza sì; in un markov dopo un nodo che toglie la partenza no (il borgo coi sentieri)', () => {
    expect(hints(bench(CONFORMITY, 'c4-path-senza-colore').xml, [4, 1, 1])).toEqual([expect.stringMatching(/^path: <path> da "R" a "G" su "B" senza steps/)]);
    expect(hints('<sequence values="BRG"><path from="R" to="G" on="B" steps="1"/></sequence>')).toEqual([]);
    expect(hints('<sequence values="BRG"><markov><path from="R" to="G" on="B" color="G"/></markov></sequence>')).toEqual([expect.stringMatching(/^branch: <markov> che comincia con <path>/), expect.stringMatching(/^path:/)]);
    const borgo = fs.readFileSync('lab/banco/conformita/esempi/borgo-sentieri.xml', 'utf8');
    expect(loopHints(programOf(compileMjx(borgo, { size: [41, 41, 1] }))).filter((h) => h.kind === 'path')).toEqual([]);
  });

  it('i rami dentro un altro: senza segno, col segno rimesso da chi non è una moneta; col segno della moneta niente', () => {
    expect(hints(TOWER, [2, 2, 64])).toEqual([expect.stringMatching(/^branch: <markov> che comincia con <all> "M" → "N" dentro <sequence>: il suo segno "M" lo rimette <all> "N" → "M", non una moneta/)]);
    expect(hints('<sequence values="BRG"><sequence><one in="RB" out="RR"/><one in="R" out="G"/></sequence></sequence>')).toEqual([]);
    expect(hints('<sequence values="BRGW"><sequence><all in="R" out="W"/></sequence><markov><sequence><all in="B" out="R"/></sequence></markov></sequence>')).toEqual([]);
    // The idiom of the storeys (the study, § 6.3): the mark M only the coin gives back; nothing to say.
    const idiom = `<sequence values="BtwFMNE" symmetry="()" ground="t">
      <one in="t" out="M" steps="1"/>
      <markov>
        <sequence>
          <one in="M" out="N" steps="1"/>
          <all in="N B" out="N F" steps="1"/>
          <prl in="N" out="M" p="0.5"/>
          <all in="N" out="E"/>
        </sequence>
      </markov>
    </sequence>`;
    expect(hints(idiom, [2, 2, 8])).toEqual([]);
    // A branch whose first node writes nothing it reads: no mark.
    expect(hints('<sequence values="BRG"><markov><sequence><all in="R" out="G"/><all in="G" out="R"/></sequence></markov></sequence>')).toEqual([
      expect.stringMatching(/^branch: <markov> che comincia con <all> "R" → "G" dentro <sequence>: il suo segno "R" lo rimette <all> "G" → "R"/),
      expect.stringMatching(/^branch: <sequence> che comincia con <all> "R" → "G" dentro <markov>: il suo segno "R" lo rimette <all> "G" → "R"/),
    ]);
    expect(hints('<sequence values="BRG"><sequence><path from="R" to="G" on="B" steps="1"/></sequence></sequence>')).toEqual([expect.stringMatching(/^branch: <sequence> che comincia con <path> .* non comincia con un segno/)]);
  });

  it('il flusso di prima non ha avvisi: i suoi rami girano una volta', () => {
    const m = compileMjx('<sequence values="BRG"><prl in="R" out="R"/></sequence>', { size: [4, 1, 1], semantics: 'ours' });
    expect(loopHints(programOf(m))).toEqual([]);
  });
});

describe('i tetti del mondo per la wfc a passi (T534)', () => {
  it('una wfc fa un passo per osservazione: al più le celle della sua onda e tre; i passi che il mondo dà ne reggono tre di fila alla più grande', () => {
    const xml = '<sequence values="B">\n  <wfc values="BW" tileset="Surface"/>\n</sequence>';
    const files = mjxIncludes(xml, (f) => OFFICIAL_FILES[f], { original: true });
    for (const side of [6, 10]) {
      const m = compileMjx(xml, { size: [side, side, side], files, original: true, strict: true });
      const r = run(m.program, 1, MODEL_STEPS, MJX_LIMITS, { deadline: 20_000 });
      expect(r.finished).toBe(true);
      expect(r.steps).toBeGreaterThan(3);
      expect(r.steps).toBeLessThanOrEqual(side ** 3 + 3);
    }
    expect(WFC_STEPS).toBe(WORLD_NODE_LIMITS.waveCells + 3);
    // A wfc inside the nodes of another: three of them, at the world's largest wave, in the least budget of a clip.
    for (const budget of [MODEL_STEPS, ACT_STEPS, HANDMADE_LIMITS.steps, HANDMADE_LIMITS.clipSteps]) expect(budget).toBeGreaterThanOrEqual(3 * WFC_STEPS);
  }, 30_000);
});
