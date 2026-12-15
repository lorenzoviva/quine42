// T701 (ADR-0370): the hydrographic sheet on the true relief of the generator (the frontier, the planets), eight seeds: the criteria 14, 15
// and 17 of docs/design/idrografia.md § 8.1; the lakes in the hollows within their premises, the falls, the gorges; the frontier's dry
// premises on the same land; the generator's rows against every tile; a second sheet; the planets of a world of the void.
import { describe, expect, it } from 'vitest';
import { HYDRO_DRY, encodeSheet, exitsOf, fallsOf, hydroPremisesOf, parseSheet, sheetErrors, sheetFrame } from '../src/kernel/hydro';
import { SheetSampling, sampleSheet, sheetFrom, type HydroSource } from '../src/kernel/hydrosample';
import { WORLD_THEMES } from '../src/kernel/themes';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { SEEDS, counted, lost, onStart, rises, unequalFronts, world, worldFiles } from './idrografia-criteri';

describe('il foglio idrografico nel rilievo vero, otto semi', () => {
  it.each(SEEDS)('seme %i: nessun livello sale a valle, ogni fiume arriva, i fronti sono uguali dai due lati', async (seed) => {
    const k = await world('true', seed);
    const premises = k.hydroPremises();
    // The true relief has its lakes in its hollows: none of the plain.
    expect(premises.plainLakes).toBe(0);
    const frame = sheetFrame(0, 0, 0, k.config.chunkSize, premises.cell);
    const job = new SheetSampling(k.hydroSource()!, frame);
    job.step();
    expect(job.refused).toBe(0);
    expect(k.faults.list().filter((f) => f.key.includes('sample_'))).toEqual([]);
    const samples = job.samples;
    const sheet = sheetFrom(samples, seed, premises);
    expect(sheetErrors(sheet)).toEqual([]);
    expect(rises(sheet)).toEqual([]);
    expect(lost(sheet, samples)).toEqual([]);
    expect(onStart(sheet)).toEqual([]);
    for (const gated of [false, true]) expect(unequalFronts(sheet, {}, gated).unequal).toEqual([]);
    const c = counted(sheet);
    expect(c.rivers).toBeGreaterThan(20);
    // Lakes in the hollows between the massifs, none dug, none deeper or wider than the premises let a lake lie.
    expect(c.lakes).toBeGreaterThan(3);
    expect(c.dug).toBe(0);
    expect(c.deepest).toBeLessThanOrEqual(premises.lakeMax);
    expect(c.widest).toBeLessThanOrEqual(premises.lakeArea);
    // The torrents come down the tiers of the massifs in falls, some beyond the jump.
    const falls = fallsOf(sheet);
    expect(falls.length).toBeGreaterThan(5);
    expect(falls.some((f) => f.high)).toBe(true);
    const text = encodeSheet(sheet);
    expect(text.length).toBeLessThan(96 * 1024);
    expect(encodeSheet(parseSheet(text, { band: 0, i: 0, j: 0, seed })!)).toBe(text);

    // The same land under the premises of the frontier (half the rain, a land that drinks more): fewer rivers, and the criteria hold.
    const dry = hydroPremisesOf(k.config.nature, HYDRO_DRY);
    const arid = sheetFrom(samples, seed, dry);
    expect(sheetErrors(arid)).toEqual([]);
    expect(rises(arid)).toEqual([]);
    expect(lost(arid, samples)).toEqual([]);
    expect(onStart(arid)).toEqual([]);
    expect(unequalFronts(arid).unequal).toEqual([]);
    expect(arid.rivers.length).toBeLessThan(sheet.rivers.length);
    expect(counted(arid).widest).toBeLessThanOrEqual(dry.lakeArea);
    // A salt lake keeps its water: nothing leaves it; a dry bed lies beyond a river that dried.
    for (const lake of arid.lakes.filter((l) => l.terminal)) (expect(lake.spill).toBe(-1), expect(lake.q).toBe(0));
    for (const rv of arid.rivers.filter((r) => r.dry)) expect(rv.end).toBe('dry');
  });

  it('le premesse della frontiera vengono dal suo tema, quelle di un tema scritto a mano dalla natura', async () => {
    const k = await world('true', 1337, 'western');
    expect(k.hydroPremises()).toMatchObject({ rain: 0.5, evaporation: 0.6, dryBeds: true, plainLakes: 0, cell: 6 });
    const files = worldFiles('true', 1337);
    files['prompts/theme.md'] = '# Theme: mine\n\nA land of my own.';
    const mine = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    expect(mine.hydroPremises()).toMatchObject({ rain: 1, evaporation: 0.35, dryBeds: false, plainLakes: 0 });
  });

  it('le righe del generatore stanno col rilievo di ogni casella: mai più in basso, quasi sempre lo stesso livello', async () => {
    const k = await world('true', 2024);
    const source = k.hydroSource()!;
    const premises = k.hydroPremises();
    const frame = { ...sheetFrame(0, 0, 0, k.config.chunkSize, premises.cell), n: 3 * 14 };
    const fast = sampleSheet(source, frame);
    const bare: HydroSource = { seaLevel: source.seaLevel, level: source.level, draft: source.draft };
    const slow = sampleSheet(bare, frame);
    let land = 0, same = 0, near = 0, seaDiffers = 0;
    for (let c = 0; c < frame.n * frame.n; c++) {
      if (fast.sea[c] !== slow.sea[c]) seaDiffers++;
      if (fast.sea[c] || slow.sea[c]) continue;
      land++;
      // Nine points of a cell never find it lower than its thirty-six tiles do.
      expect(fast.elev[c]).toBeGreaterThanOrEqual(slow.elev[c]);
      if (fast.elev[c] === slow.elev[c]) same++;
      if (fast.elev[c] - slow.elev[c] <= 1) near++;
    }
    expect(land).toBeGreaterThan(500);
    expect(same / land).toBeGreaterThan(0.95);
    expect(near / land).toBeGreaterThan(0.98);
    // The sea of the draft's middle tile against the generator's own (its shore's water too): a few cells along the coast.
    expect(seaDiffers / (frame.n * frame.n)).toBeLessThan(0.05);
  });

  it('una riga che non è una riga si legge casella per casella, e il guasto lo dice', async () => {
    const files = worldFiles('true', 1337);
    const p = 'modules/world.terrain/logic.lua';
    files[p] = files[p].replace(/\nreturn M\s*$/, '\nfunction M.sample_relief() return "non,una,riga" end\nfunction M.sample_climate() return 7 end\nreturn M\n');
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    const frame = { ...sheetFrame(0, 0, 0, k.config.chunkSize, 6), n: 3 * 4 };
    const job = new SheetSampling(k.hydroSource()!, frame);
    job.step();
    expect(job.refused).toBeGreaterThan(0);
    expect(k.faults.list().map((f) => f.key).filter((key) => key.includes('sample_')).sort()).toEqual(['module:world.terrain:sample_climate', 'module:world.terrain:sample_relief']);
    // The samples are those of the slow way: the kernel's relief, the draft's sea.
    const good = await world('true', 1337);
    const src = good.hydroSource()!;
    const slow = sampleSheet({ seaLevel: src.seaLevel, level: src.level, draft: src.draft }, frame);
    expect([...job.samples.elev]).toEqual([...slow.elev]);
    expect([...job.samples.sea]).toEqual([...slow.sea]);
  });

  it('un foglio a est del primo riceve i fiumi che ne escono, al loro livello', async () => {
    const seed = 99;
    const k = await world('true', seed);
    const source = k.hydroSource()!;
    const premises = k.hydroPremises();
    const S = k.config.chunkSize;
    const west = sheetFrom(sampleSheet(source, sheetFrame(0, 0, 0, S, premises.cell)), seed, premises);
    const eastSamples = sampleSheet(source, sheetFrame(0, 1, 0, S, premises.cell));
    const east = sheetFrom(eastSamples, seed, premises, { around: { 0: west } });
    expect(sheetErrors(east)).toEqual([]);
    expect(rises(east)).toEqual([]);
    expect(lost(east, eastSamples, [false, true, true, true])).toEqual([]);
    const out = exitsOf(west, 1);
    expect(out.length).toBeGreaterThan(0);
    expect(east.inflows.length).toBe(out.length);
    expect(exitsOf(east, 0)).toEqual([]);
    expect(unequalFronts(west, { 1: east }).unequal).toEqual([]);
    expect(unequalFronts(east, { 0: west }).unequal).toEqual([]);
    const n = sheetFrame(0, 0, 0, S, premises.cell).n;
    for (const lake of east.lakes) expect(lake.cells.some((c) => c % n === 0)).toBe(false);
  });

  it('i pianeti di un mondo del vuoto hanno il loro foglio, l’orbita no', async () => {
    const cfg = JSON.parse(bundledFiles['universe.json']!);
    const space = WORLD_THEMES.find((t) => t.id === 'space')!;
    const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, seed: 1337, nature: { ...cfg.nature, ...space.nature } }, null, 2) + '\n', 'prompts/theme.md': space.text };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    // The void has no water to route: its stations and its asteroids.
    expect(k.hydroSource(0)).toBeUndefined();
    expect(k.hydroSource(4)).toBeUndefined();
    // The ochre planet is a dry land (the desert without the jungle), the second one of ice.
    expect(k.hydroPremises(1)).toMatchObject({ rain: 0.5, dryBeds: true, frozen: false, plainLakes: 0 });
    expect(k.hydroPremises(2)).toMatchObject({ frozen: true, plainLakes: 0 });
    for (const band of [1, 3]) {
      const source = k.hydroSource(band)!;
      const frame = { ...sheetFrame(band, 0, 0, k.config.chunkSize, 6), n: 3 * 8 };
      const job = new SheetSampling(source, frame);
      job.step();
      expect(job.refused).toBe(0);
      // The rows of the generator are the planet's own relief, lifted as the world lifts it: they stand with its tiles.
      const slow = sampleSheet({ seaLevel: source.seaLevel, level: source.level, draft: source.draft }, frame);
      let land = 0, same = 0;
      for (let c = 0; c < frame.n * frame.n; c++) {
        if (job.samples.sea[c] || slow.sea[c]) continue;
        land++;
        expect(job.samples.elev[c]).toBeGreaterThanOrEqual(slow.elev[c]);
        if (job.samples.elev[c] === slow.elev[c]) same++;
      }
      expect(land).toBeGreaterThan(100);
      expect(same / land).toBeGreaterThan(0.9);
    }
    expect(k.faults.list().filter((f) => f.key.includes('sample_'))).toEqual([]);
  });
});
