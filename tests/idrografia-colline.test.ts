// T701 (ADR-0370): the hydrographic sheet on the hills of the kernel (the settings of today but the frontier, the islands and space), eight
// seeds: the criteria 14, 15 and 17 of docs/design/idrografia.md § 8.1 on the sheet the kernel samples and routes from the seed's world;
// the lakes of the plain (D2 A of T698); two sheets side by side in both orders; a generator without the two functions of the sample.
import { describe, expect, it } from 'vitest';
import { encodeSheet, exitsOf, fallsOf, parseSheet, sheetErrors, sheetFrame, sheetPath, startCells, type HydroSheet } from '../src/kernel/hydro';
import { SheetSampling, makeSheet, sampleSheet, sheetFrom } from '../src/kernel/hydrosample';
import { allowedPath } from '../src/kernel/paths';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { SEEDS, counted, lost, onStart, rises, unequalFronts, world, worldFiles } from './idrografia-criteri';

describe('il foglio idrografico nelle colline, otto semi', () => {
  it.each(SEEDS)('seme %i: nessun livello sale a valle, ogni fiume arriva, i fronti sono uguali dai due lati', async (seed) => {
    const k = await world('hills', seed);
    const source = k.hydroSource()!;
    const premises = k.hydroPremises();
    expect(premises.cell).toBe(6);
    expect(premises.plainLakes).toBeGreaterThan(0);
    const frame = sheetFrame(0, 0, 0, k.config.chunkSize, premises.cell);
    const job = new SheetSampling(source, frame);
    job.step();
    // The generator of the seed answers its rows: none is read the slow way, and nothing is raised.
    expect(job.refused).toBe(0);
    expect(k.faults.list().filter((f) => f.key.includes('sample_'))).toEqual([]);
    const sheet = sheetFrom(job.samples, seed, premises);
    expect(sheetErrors(sheet)).toEqual([]);
    expect(rises(sheet)).toEqual([]);
    expect(lost(sheet, job.samples)).toEqual([]);
    // The start of the world stays dry: four cells around the origin, and no lake beside them.
    expect(startCells(frame).length).toBe(4);
    expect(onStart(sheet)).toEqual([]);
    for (const gated of [false, true]) {
      const { fronts, unequal } = unequalFronts(sheet, {}, gated);
      expect(unequal).toEqual([]);
      expect(fronts).toBeGreaterThan(100);
    }
    // A world of rivers: many of them, to the sea or out of the sheet (the next sheet takes them), none dried in a temperate land.
    const c = counted(sheet);
    expect(c.rivers).toBeGreaterThan(30);
    expect((c.ends.sea ?? 0) + (c.ends.edge ?? 0)).toBeGreaterThan(10);
    // The hills have no hollows: their lakes are those of the plain, a few, each with a river that comes in and its water that goes on.
    expect(c.lakes).toBeGreaterThan(0);
    expect(c.lakes).toBeLessThan(30);
    sheet.lakes.forEach((lake) => {
      expect(lake.dug).toBe(true);
      expect(lake.terminal).toBe(false);
      expect(lake.depth).toBeGreaterThanOrEqual(premises.lakeDepth);
      expect(sheet.rivers.some((rv) => rv.end === 'lake' && lake.cells.includes(rv.to))).toBe(true);
      expect(lake.q).toBeGreaterThanOrEqual(premises.stream);
    });
    // No fall beyond the jump in the hills (the relief under a river varies by a few levels).
    expect(fallsOf(sheet).filter((f) => f.high)).toEqual([]);
    // Written and read back, the same sheet; its file is a path a universe admits.
    const text = encodeSheet(sheet);
    expect(allowedPath(sheetPath(0, 0, 0))).toBe(true);
    expect(text.length).toBeLessThan(64 * 1024);
    const back = parseSheet(text, { band: 0, i: 0, j: 0, place: k.config.chunkSize, seed });
    expect(back).toBeDefined();
    expect(encodeSheet(back!)).toBe(text);
    expect(unequalFronts(back!).fronts).toBe(unequalFronts(sheet).fronts);
  });

  it('lo stesso mondo dà lo stesso foglio, a pezzi o tutto insieme', async () => {
    const k = await world('hills', 1337);
    const premises = k.hydroPremises();
    const frame = sheetFrame(0, 0, 0, k.config.chunkSize, premises.cell);
    const whole = makeSheet(k.hydroSource()!, frame, 1337, premises);
    // A row of cells at a time, as a world that runs does in its pauses.
    const job = new SheetSampling(k.hydroSource()!, frame);
    let steps = 0;
    while (!job.step(() => false)) steps++;
    expect(steps).toBe(frame.n - 1);
    expect(encodeSheet(sheetFrom(job.samples, 1337, premises))).toBe(encodeSheet(whole));
    // Another kernel of the same universe: the same text.
    const again = await world('hills', 1337);
    expect(encodeSheet(makeSheet(again.hydroSource()!, frame, 1337, again.hydroPremises()))).toBe(encodeSheet(whole));
  });

  it('due fogli accanto, in ogni ordine: i fiumi che escono da uno entrano nell’altro dove ne sono usciti', async () => {
    const k = await world('hills', 2024);
    const source = k.hydroSource()!;
    const premises = k.hydroPremises();
    const S = k.config.chunkSize;
    const west = sampleSheet(source, sheetFrame(0, 0, 0, S, premises.cell)), east = sampleSheet(source, sheetFrame(0, 1, 0, S, premises.cell));
    const check = (first: HydroSheet, second: HydroSheet, secondSamples: typeof west, shut: 0 | 1) => {
      for (const s of [first, second]) (expect(sheetErrors(s)).toEqual([]), expect(rises(s)).toEqual([]));
      const open = [true, true, true, true];
      open[shut] = false;
      expect(lost(second, secondSamples, open)).toEqual([]);
      // Nothing new enters the sheet already written; what left it comes in, as many and where.
      expect(exitsOf(second, shut)).toEqual([]);
      const out = exitsOf(first, (shut ^ 1) as 0 | 1);
      expect(second.inflows.map((w) => ({ q: w.q, level: w.level }))).toEqual(out.map((e) => ({ q: e.q, level: e.level })));
      // The fronts on the side the two sheets share are the same from both.
      const a = unequalFronts(first, { [shut ^ 1]: second }), b = unequalFronts(second, { [shut]: first });
      expect(a.unequal).toEqual([]);
      expect(b.unequal).toEqual([]);
      // No lake against the sheet already written.
      const n = sheetFrame(0, 0, 0, S, premises.cell).n;
      for (const lake of second.lakes) expect(lake.cells.some((c) => (shut === 0 ? c % n === 0 : c % n === n - 1))).toBe(false);
      return out.length;
    };
    // The first sheet first, then the one to its east.
    const a = sheetFrom(west, 2024, premises);
    const b = sheetFrom(east, 2024, premises, { around: { 0: a } });
    const crossed = check(a, b, east, 0);
    // The other order: the east one first.
    const b2 = sheetFrom(east, 2024, premises);
    const a2 = sheetFrom(west, 2024, premises, { around: { 1: b2 } });
    const back = check(b2, a2, west, 1);
    // Rivers do cross the side, one way or the other (else the test says nothing).
    expect(crossed + back).toBeGreaterThan(0);
    // A river that came in is a river of the sheet from its first cell.
    b.inflows.forEach((w, at) => expect(b.rivers.some((rv) => rv.from === 'inflow' && rv.source === at && rv.cells[0] === w.cell && rv.level[0] <= w.level)).toBe(true));
  });

  it('un generatore senza le due funzioni del campione si legge luogo per luogo, e dà un foglio che regge', async () => {
    const files = worldFiles('hills', 1337);
    const p = 'modules/world.terrain/logic.lua';
    const cut = files[p].indexOf('-- The samples of a row of cells');
    expect(cut).toBeGreaterThan(0);
    files[p] = `${files[p].slice(0, cut)}\nreturn M\n`;
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    const premises = k.hydroPremises();
    // Twelve places a side are enough (the draft of every place is made: the slow way).
    const frame = { ...sheetFrame(0, 0, 0, k.config.chunkSize, premises.cell), n: 12 * 3 };
    const job = new SheetSampling(k.hydroSource()!, frame);
    job.step();
    expect(job.refused).toBe(0);
    expect(k.faults.list().filter((f) => f.key.includes('sample_'))).toEqual([]);
    // The sea is the draft's, the land the kernel's hills.
    const full = sampleSheet((await world('hills', 1337)).hydroSource()!, frame);
    let seaDiffers = 0;
    for (let c = 0; c < frame.n * frame.n; c++) {
      if (job.samples.sea[c] !== full.sea[c]) seaDiffers++;
      else if (!full.sea[c]) expect(job.samples.elev[c]).toBe(full.elev[c]);
    }
    expect(seaDiffers).toBeLessThan(frame.n * frame.n * 0.05);
  });
});
