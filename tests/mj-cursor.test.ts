// The engine's RunCursor (T520, ADR-0308): the run of `run`, a few turns at a time, for the editor's debugger. However the turns are cut,
// the same program, seed and budget make the same steps and the same grid, voxel for voxel, under both semantics; a run in between, of
// another program, stays its own.

import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RunCursor, run } from '../src/mj/engine';
import { compileMjx } from '../src/mj/model';
import { FORM_LIMITS } from '../src/mj/run';

const MAZE = `<sequence values="BWAR" origin="True" size="21 21 1">
  <one in="WBB" out="WAW"/>
  <one in="W" out="R" steps="1"/>
  <all in="RA" out="RR"/>
</sequence>`;

const MARKOV = `<markov values="BRGY" origin="True" size="16 16 6">
  <one in="RB" out="RG" steps="5"/>
  <all in="G" out="R"/>
  <prl in="R B" out="R Y" p="0.3"/>
</markov>`;

const MAPPED = `<sequence values="BW" size="6 6 2">
  <one in="B" out="W" steps="4"/>
  <map scale="2 2 1" values="BWG">
    <rule in="W" out="G"/>
    <all in="GB" out="GG" steps="2"/>
  </map>
</sequence>`;

/** Turns cut in uneven pieces: 1, 2, 3, … */
function stepped(model: ReturnType<typeof compileMjx>, seed: number, maxSteps: number) {
  const c = new RunCursor(model.program, seed, maxSteps, FORM_LIMITS);
  let piece = 1;
  while (!c.over) c.advance(piece++ % 7 || 1);
  return { cursor: c, result: c.result() };
}

describe('il cursore della corsa (T520)', () => {
  const programs: Array<[string, string]> = [['il labirinto', MAZE], ['un markov in 3D', MARKOV], ['una map', MAPPED]];
  it.each(programs)('a pezzi è la corsa di run, voxel per voxel: %s', (_name, xml) => {
    for (const semantics of ['ours', 'mj'] as const)
      for (const seed of [1, 7, 4242]) {
        const m = compileMjx(xml, { semantics });
        const whole = run(m.program, seed, 100_000, FORM_LIMITS);
        const { result } = stepped(m, seed, 100_000);
        expect(result.steps).toBe(whole.steps);
        expect(result.finished).toBe(whole.finished);
        expect([result.grid.X, result.grid.Y, result.grid.Z]).toEqual([whole.grid.X, whole.grid.Y, whole.grid.Z]);
        expect(Buffer.from(result.grid.cells).equals(Buffer.from(whole.grid.cells))).toBe(true);
      }
  });

  it('con un tetto di passi si ferma dove si ferma run', () => {
    const m = compileMjx(MAZE);
    const cap = Math.floor(run(m.program, 3, 100_000, FORM_LIMITS).steps / 2);
    expect(cap).toBeGreaterThan(10);
    const whole = run(m.program, 3, cap, FORM_LIMITS);
    const { result } = stepped(m, 3, cap);
    expect(result.steps).toBe(cap);
    expect(whole.steps).toBe(cap);
    expect(result.finished).toBe(false);
    expect(Buffer.from(result.grid.cells).equals(Buffer.from(whole.grid.cells))).toBe(true);
  });

  it('una corsa in mezzo, di un altro programma, resta la sua', () => {
    const a = compileMjx(MARKOV);
    const b = compileMjx(MAZE);
    const alone = run(a.program, 5, 100_000, FORM_LIMITS);
    const c = new RunCursor(a.program, 5, 100_000, FORM_LIMITS);
    const between = run(b.program, 9, 100_000, FORM_LIMITS);
    while (!c.over) {
      c.advance(3);
      // Another run between two pieces of the cursor's.
      expect(Buffer.from(run(b.program, 9, 100_000, FORM_LIMITS).grid.cells).equals(Buffer.from(between.grid.cells))).toBe(true);
    }
    expect(Buffer.from(c.result().grid.cells).equals(Buffer.from(alone.grid.cells))).toBe(true);
  });

  it('i modelli del seme, a pezzi, sono quelli di run', () => {
    const dir = 'universe/models';
    const names = readdirSync(dir).filter((f) => f.endsWith('.xml')).sort().slice(0, 40);
    let checked = 0;
    for (const name of names) {
      let m;
      try {
        m = compileMjx(readFileSync(`${dir}/${name}`, 'utf8'));
      } catch {
        continue;
      }
      if (m.sound) continue;
      const whole = run(m.program, 11, 200_000, FORM_LIMITS);
      const { result } = stepped(m, 11, 200_000);
      expect(result.steps, name).toBe(whole.steps);
      expect(Buffer.from(result.grid.cells).equals(Buffer.from(whole.grid.cells)), name).toBe(true);
      checked++;
    }
    expect(checked).toBeGreaterThan(20);
  });
});
