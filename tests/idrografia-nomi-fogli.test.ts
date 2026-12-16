// T747 (ADR-0373, ADR-0376): every hydrographic sheet names its waters, not only the first. A sheet made as the world runs (in the pauses,
// ahead of a wanderer, or at once under his feet) takes the names of its rivers and lakes from the reserve as the first does, the same
// with the same seed; a river that comes in from the sheet beside keeps the name it had there; the sheets made while the reserve was empty
// are named once it grows again.
import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { ATLAS_FILE, readAtlas, watersAt, waterSummary, type AtlasWater } from '../src/kernel/atlas';
import { exitsOf, parseSheet, SHEET_PLACES, sheetPath, type HydroSheet } from '../src/kernel/hydro';
import { NAMES_FILE, readNames, writeNames, type NameEntry } from '../src/kernel/names';
import { wateredFiles, wateredWorld } from './idrografia-mondo';

const S = 18;
const SEED = 1337;
type Inner = { hydroReady(cx: number, cy: number, now: boolean): boolean; hydro: { busy: boolean; make(band: number, i: number, j: number): HydroSheet | undefined } };
const inner = (k: Kernel) => k as unknown as Inner;

/** A reserve of rivers and lakes enough for a few sheets (names unlike each other: the reserve keeps one of two alike). */
const RIVERS = 'Arvenna Bormida Calestro Dulvago Esinora Fiumarra Gravellona Isarco Lentaggio Merdaro Nerbina Orsolano Pescarola Quarnero Rivabella Sambuceto Talvera Ufentina Varaita Zancone Albegna Brenzone Cosnago Dragonara Ermetta Fosciandora Gessaro Limentra Malvezzo Nievole Ostriga Perticara Rubiola Senagra Tidone Usellina Vesubbia Zerbetta Acquanera Bisenzio'.split(' ');
const LAKES = 'Specchio Calamita Fondolargo Pietralba Vallonara Torbiera Ghiacciolo Saliceta Morsano Brunella Chiarore Lucignolo Ombroso Quietanza Remolino Sassonero Tremolio Uliveto Verdacqua Zolfara Aironeto Bassura Cerreto Dorsale'.split(' ');
const RESERVE: NameEntry[] = [...RIVERS.map((name) => ({ name, kind: 'river' as const })), ...LAKES.map((name) => ({ name: `Lago ${name}`, kind: 'lake' as const }))];

function withReserve(entries: readonly NameEntry[] = RESERVE): Record<string, string> {
  return { ...wateredFiles('hills', SEED), [NAMES_FILE]: writeNames(entries) };
}

const watersOf = (k: Kernel, i: number, j: number): AtlasWater[] => (readAtlas(k.files).waters ?? []).filter((w) => w.sheet.startsWith(`0_${i}_${j}:`));

/** The second sheet, east of the first, made as the world runs: asked for past the side and sampled in the pauses. */
async function secondSheet(k: Kernel): Promise<HydroSheet> {
  await k.planAhead(0, 0);
  const beyond = SHEET_PLACES / 2;
  expect(inner(k).hydroReady(beyond, 0, false)).toBe(false);
  for (let t = 0; t < 1500 && inner(k).hydro.busy; t++) k.tick(1 / 60);
  expect(inner(k).hydro.busy).toBe(false);
  return parseSheet(k.files[sheetPath(0, 1, 0)], { band: 0, i: 1, j: 0, place: S, seed: SEED })!;
}

describe('i nomi delle acque in ogni foglio (T747)', () => {
  it('un foglio fatto a mondo acceso nomina i suoi fiumi e laghi dalla riserva, e il fiume che entra dal primo tiene il suo nome', async () => {
    const k = await wateredWorld('hills', SEED, undefined, undefined, withReserve());
    const second = await secondSheet(k);
    expect(second).toBeDefined();
    const first = watersOf(k, 0, 0);
    const named = watersOf(k, 1, 0);
    expect(first.length).toBeGreaterThan(0);
    expect(named.length).toBeGreaterThan(0);
    // Written in the universe with the sheet, and committed in the same pause.
    k.tick(1 / 60);
    expect(readAtlas(k.repo.head().files).waters?.some((w) => w.sheet.startsWith('0_1_0:'))).toBe(true);
    // The names taken are marked in the reserve where they went, and never given twice to two waters of their own.
    const reserve = readNames(k.files);
    const own = named.filter((w) => reserve.some((e) => e.at === `${w.kind}:${w.sheet}`));
    expect(own.length).toBeGreaterThan(0);
    for (const w of own) expect(reserve.find((e) => e.at === `${w.kind}:${w.sheet}`)!.name).toBe(w.name);
    const given = reserve.filter((e) => e.at).map((e) => e.name);
    expect(new Set(given).size).toBe(given.length);
    // A river that left the first sheet eastward comes into the second with the same name (and the same spring).
    const out = exitsOf(parseSheet(k.files[sheetPath(0, 0, 0)])!, 1);
    expect(out.length).toBeGreaterThan(0);
    let carried = 0;
    second.rivers.forEach((rv, idx) => {
      const w = rv.from === 'inflow' ? second.inflows[rv.source] : undefined;
      if (w?.side !== 0 || w.river === undefined) return;
      const up = first.find((x) => x.id === `river-0_0_0-${w.river}`);
      const down = named.find((x) => x.id === `river-0_1_0-${idx}`);
      if (!up) return;
      expect(down, `il fiume ${idx} del secondo foglio`).toBeDefined();
      expect(down!.name).toBe(up.name);
      expect(down!.spring).toEqual(up.spring);
      expect(reserve.some((e) => e.at === `river:0_1_0:${idx}`)).toBe(false);
      carried++;
    });
    expect(carried).toBeGreaterThan(0);
    // Who lives by it says its name.
    const [cx, cy] = named[0].places[0];
    const here = watersAt(readAtlas(k.files), cx, cy);
    expect(here.map((w) => w.name)).toContain(named[0].name);
    expect(waterSummary(named[0], cx, cy)).toContain(named[0].name);
  }, 240_000);

  it('lo stesso seme dà gli stessi nomi, e un foglio fatto subito sotto i piedi del viandante è nominato come gli altri', async () => {
    const a = await wateredWorld('hills', SEED, undefined, undefined, withReserve());
    const b = await wateredWorld('hills', SEED, undefined, undefined, withReserve());
    await secondSheet(a);
    await secondSheet(b);
    expect(watersOf(a, 1, 0).length).toBeGreaterThan(0);
    expect(watersOf(b, 1, 0)).toEqual(watersOf(a, 1, 0));
    expect(b.files[ATLAS_FILE]).toBe(a.files[ATLAS_FILE]);
    expect(b.files[NAMES_FILE]).toBe(a.files[NAMES_FILE]);
    // A sheet made at once (far beyond any other) names its waters too.
    const far = inner(a).hydro.make(0, 3, 3)!;
    expect(far.rivers.length + far.lakes.length).toBeGreaterThan(0);
    expect(watersOf(a, 3, 3).length).toBeGreaterThan(0);
  }, 240_000);

  it('i fogli fatti con la riserva vuota si nominano quando la riserva cresce, e il fiume tiene il nome di monte', async () => {
    const k = await wateredWorld('hills', SEED, undefined, undefined, withReserve([]));
    await secondSheet(k);
    expect(readAtlas(k.files).waters ?? []).toEqual([]);
    // The reserve grows (the Cartographer's enrichment writes it so): the sheets already written take their names, the first before the second.
    k.applyFiles({ ...k.repo.working, [NAMES_FILE]: writeNames(RESERVE) });
    const named = k.nameHydroSheets();
    expect(named.some((w) => w.sheet.startsWith('0_0_0:'))).toBe(true);
    expect(named.some((w) => w.sheet.startsWith('0_1_0:'))).toBe(true);
    const second = parseSheet(k.files[sheetPath(0, 1, 0)])!;
    const all = readAtlas(k.files).waters ?? [];
    let carried = 0;
    second.rivers.forEach((rv, idx) => {
      const w = rv.from === 'inflow' ? second.inflows[rv.source] : undefined;
      if (w?.side !== 0 || w.river === undefined) return;
      const up = all.find((x) => x.id === `river-0_0_0-${w.river}`);
      if (!up) return;
      expect(all.find((x) => x.id === `river-0_1_0-${idx}`)?.name).toBe(up.name);
      carried++;
    });
    expect(carried).toBeGreaterThan(0);
    // Again: nothing new, nothing twice.
    expect(k.nameHydroSheets()).toEqual([]);
  }, 240_000);
});
