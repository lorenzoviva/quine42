// T701 (ADR-0370): the hydrographic sheet on an archipelago (the islands of the kernel over the true relief of the generator), eight seeds:
// the criteria 14, 15 and 17 of docs/design/idrografia.md § 8.1; the finer cell of the islands; the streams that fall into the sea; the
// start island kept dry at its start.
import { describe, expect, it } from 'vitest';
import { encodeSheet, fallsOf, parseSheet, sheetErrors, sheetFrame, startCells } from '../src/kernel/hydro';
import { SheetSampling, sheetFrom } from '../src/kernel/hydrosample';
import { SEEDS, counted, lost, onStart, rises, unequalFronts, world } from './idrografia-criteri';

describe('il foglio idrografico in un arcipelago, otto semi', () => {
  it.each(SEEDS)('seme %i: nessun livello sale a valle, ogni fiume arriva, i fronti sono uguali dai due lati', async (seed) => {
    const k = await world('archipelago', seed);
    const premises = k.hydroPremises();
    // The islands are small for a cell of six tiles: theirs is of three, and their streams start from a smaller basin.
    expect(premises).toMatchObject({ cell: 3, stream: 4, maxWidth: 3, plainLakes: 0 });
    const frame = sheetFrame(0, 0, 0, k.config.chunkSize, premises.cell);
    expect(frame.n).toBe(288);
    const source = k.hydroSource()!;
    // The land is the kernel's islands: the sea is theirs, and the relief is read under them tile by tile (no row of the generator).
    expect(source.seaAt).toBeDefined();
    expect(source.reliefRow).toBeUndefined();
    const job = new SheetSampling(source, frame);
    job.step();
    expect(job.refused).toBe(0);
    expect(k.faults.list().filter((f) => f.key.includes('sample_'))).toEqual([]);
    const samples = job.samples;
    const seaShare = samples.sea.reduce((s, v) => s + v, 0) / samples.sea.length;
    expect(seaShare).toBeGreaterThan(0.8);
    expect(seaShare).toBeLessThan(0.97);
    const sheet = sheetFrom(samples, seed, premises);
    expect(sheetErrors(sheet)).toEqual([]);
    expect(rises(sheet)).toEqual([]);
    expect(lost(sheet, samples)).toEqual([]);
    for (const gated of [false, true]) expect(unequalFronts(sheet, {}, gated).unequal).toEqual([]);
    // Every island is a basin: its streams go down its dome to the sea, most of them straight into it.
    const c = counted(sheet);
    expect(c.rivers).toBeGreaterThan(10);
    expect(c.ends.sea ?? 0).toBeGreaterThan(c.rivers * 0.6);
    expect(c.ends.dry ?? 0).toBe(0);
    for (const rv of sheet.rivers) expect(Math.max(...rv.q)).toBeGreaterThanOrEqual(rv.from === 'spring' ? premises.stream : 0);
    // The domes fall onto the beaches: falls, some beyond the jump.
    expect(fallsOf(sheet).length).toBeGreaterThan(3);
    // The start island has its start dry: the cells around the origin (three a side, of three tiles), no lake beside them.
    expect(startCells(frame).length).toBe(9);
    expect(onStart(sheet)).toEqual([]);
    const text = encodeSheet(sheet);
    expect(text.length).toBeLessThan(64 * 1024);
    expect(encodeSheet(parseSheet(text, { band: 0, i: 0, j: 0, seed })!)).toBe(text);
  });
});
