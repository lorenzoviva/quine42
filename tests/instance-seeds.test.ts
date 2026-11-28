// The seeds of the instances mixed (T570, contract 0.12, ADR-0286): the game still gives a model's instances the seeds 1…N
// (`Forms.seedFor`), but every program runs with that seed mixed by a hash (`instanceSeed`), because consecutive seeds of SystemRandom draw
// correlated numbers (T539: the runic altar was the block with the book at every seed 1-6). The engine, at a seed given, is the same.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Forms, InlineRunner, runForm } from '../src/kernel/forms';
import { instanceSeed } from '../src/kernel/rng';
import { checkProgram } from '../src/kernel/agents/sculptor';
import { classOf } from '../src/mj/classes';
import { fillDistance } from '../src/mj/views';
import type { Grid3 } from '../src/mj/engine';

const ALTAR = 'fantasy-altare-runico';
const SIX = [1, 2, 3, 4, 5, 6];
/** Six seeds far apart, as `conformita-mj.ts --varianza --sparsi` draws them (T539). */
const FAR = SIX.map((i) => Math.imul(i, 2654435761) >>> 1 || 1);

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

const forms = () => {
  const f = new Forms(new InlineRunner());
  f.load(bundledFiles);
  return f;
};

/** The median of the fill distance over the pairs of the runs of a model at engine seeds (the variance of T537). */
function variance(f: Forms, model: string, engineSeeds: readonly number[]): number {
  const q = f.request(model, 1, undefined, { bare: true })!;
  const runs = engineSeeds.map((seed) => runForm({ ...q, seed }));
  const d: number[] = [];
  runs.forEach((a, i) => runs.slice(i + 1).forEach((b) => d.push(fillDistance(a.grid as Grid3, b.grid as Grid3, a.palette))));
  return median(d);
}

describe('instanceSeed', () => {
  it('is pure, a positive int32, another number for every seed of the game', () => {
    const seeds = Array.from({ length: 256 }, (_, i) => instanceSeed(i + 1));
    expect(seeds.every((s) => Number.isInteger(s) && s >= 1 && s <= 0x7fffffff)).toBe(true);
    expect(new Set(seeds).size).toBe(seeds.length);
    expect(seeds.map((_, i) => instanceSeed(i + 1))).toEqual(seeds);
    expect(seeds.some((s, i) => s === i + 1)).toBe(false);
    // What is not a number is a seed too (rule 7): never NaN.
    expect(Number.isInteger(instanceSeed(NaN))).toBe(true);
  });
});

describe('the forms of the game run the seed of the instance mixed', () => {
  it('a request carries the mixed seed; the seed of an instance stays one of the few of its kind', () => {
    const f = forms();
    expect(f.request(ALTAR, 3)!.seed).toBe(instanceSeed(3));
    const own = f.seedFor(ALTAR, 'altare:0,0#1');
    expect(own).toBeGreaterThanOrEqual(1);
    expect(own).toBeLessThanOrEqual(f.seedsOf(ALTAR));
  });

  it('the runic altar varies at the seeds of the game as it does at seeds far apart (T539: 0.034 against 0.386 at the seeds 1-6)', () => {
    const f = forms();
    const game = variance(f, ALTAR, SIX.map((s) => f.request(ALTAR, s)!.seed));
    const far = variance(f, ALTAR, FAR);
    const consecutive = variance(f, ALTAR, SIX);
    // What the contract 0.11 did: the seeds 1-6 as they are, nearly the same block at each.
    expect(consecutive).toBeLessThan(0.1);
    expect(far).toBeGreaterThan(0.25);
    expect(Math.abs(game - far)).toBeLessThan(0.15);
  });

  it('the Sculptor checks the grid the world makes at the same seed', () => {
    const f = forms();
    const xml = bundledFiles[`models/${ALTAR}.xml`];
    const checked = checkProgram(xml, classOf('furniture')!);
    expect(checked.error).toBeUndefined();
    const world = runForm(f.request(ALTAR, 1, undefined, { bare: true })!);
    expect(Buffer.from(checked.result!.grid.cells).equals(Buffer.from(world.grid.cells))).toBe(true);
  });
});
