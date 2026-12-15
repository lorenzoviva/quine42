// T701 (ADR-0370): the hydrographic sheet, pure (src/kernel/hydro.ts, hydrosample.ts), on worlds made up for the purpose: the premises and
// their ceilings, the frame of a sheet, the flood (rivers to the sea, lakes in the hollows within their depth and their width, the gorge of a
// rim cut), the dry lands (a river that dries and its bed, a salt lake as large as what comes in keeps it), the seen land as a wall, what
// comes in from a sheet already written, the fronts of a place, the sheet read without trusting it, the samples without trusting Lua.
import { describe, expect, it } from 'vitest';
import {
  HYDRO_DRY,
  HYDRO_ISLANDS,
  HYDRO_LIMITS,
  HYDRO_TEMPERATE,
  HYDRO_VERSION,
  SHEET_PLACES,
  cellFor,
  encodeSheet,
  fallsOf,
  frontAt,
  hydroPremisesOf,
  inflowsFrom,
  linked,
  parseSheet,
  placeWater,
  repairHydroPremises,
  riverWidth,
  routeSheet,
  sheetErrors,
  sheetFrame,
  sheetOfPlace,
  sheetPath,
  startCells,
  type HydroPremises,
  type HydroSheet,
} from '../src/kernel/hydro';
import { SheetSampling, parseClimateRow, parseReliefRow, sampleSheet, sheetFrom, type HydroSource } from '../src/kernel/hydrosample';
import { councilMayWrite, allowedPath } from '../src/kernel/paths';
import { themeHydro, WORLD_THEMES } from '../src/kernel/themes';
import { counted, frameAt, lost, madeUp, onStart, rises, unequalFronts } from './idrografia-criteri';

const P: HydroPremises = { ...HYDRO_TEMPERATE, plainLakes: 0 };
/**
 * A land that goes down to a sea in the south (a level every four cells, twenty levels over the sea at its shore), with a valley along the
 * meridian: the cells of the world, from its origin.
 */
const valley = (gx: number, gy: number) => (gy >= 40 ? { elev: 2, sea: true } : { elev: 22 + Math.floor((40 - gy) / 4) + Math.floor(Math.abs(gx) / 6), sea: false });
/** The same with a round dent around the cell (0, -20): `deep` levels under the land at its middle, up to the land at `wide` cells from it. */
const hollow = (deep: number, wide: number) => (gx: number, gy: number) => {
  const v = valley(gx, gy);
  const d = Math.hypot(gx, gy + 20);
  return d <= wide ? { ...v, elev: v.elev - Math.ceil(deep * (1 - d / (wide + 1))) } : v;
};
/** A flat land with a wide bowl around the same cell: eight levels deep at its middle, a level every four cells. */
const bowl = (gx: number, gy: number) => {
  const d = Math.hypot(gx, gy + 20);
  return gy >= 40 ? { elev: 2, sea: true } : { elev: 30 - (d <= 30 ? Math.ceil(8 * (1 - d / 31)) : 0), sea: false };
};
/** Where the water of a river ends, down the rivers it joins. */
const finalEnd = (sheet: HydroSheet, rv: HydroSheet['rivers'][number]): string => {
  for (let guard = 0; rv.end === 'river' && guard < 4096; guard++) rv = sheet.rivers.find((r) => r.cells.includes(rv.to))!;
  return rv.end;
};
const sheetOf = (at: Parameters<typeof madeUp>[2], premises = P, more: Partial<Parameters<typeof routeSheet>[0]> = {}) => {
  const samples = madeUp(frameAt(0, 0, premises), 2, at);
  return { samples, sheet: routeSheet({ samples, seed: 11, premises, ...more }) };
};
const sound = (sheet: HydroSheet, samples: Parameters<typeof lost>[1], open?: boolean[]) => {
  expect(sheetErrors(sheet)).toEqual([]);
  expect(rises(sheet)).toEqual([]);
  expect(lost(sheet, samples, open)).toEqual([]);
  expect(unequalFronts(sheet).unequal).toEqual([]);
};

describe('le premesse dell’idrografia e i loro tetti', () => {
  it('ogni premessa sta nel suo tetto, ciò che non è un numero è quello di base', () => {
    const wild = repairHydroPremises({ cell: 99, rain: -3, evaporation: 'tanta', stream: 0, lakeDepth: 100, lakeMax: 1, lakeArea: 1e9, plainLakes: NaN, maxWidth: 40, jitter: 5, dryBeds: 'sì', frozen: true });
    for (const [k, [lo, hi]] of Object.entries(HYDRO_LIMITS)) {
      const v = (wild as unknown as Record<string, number>)[k];
      expect(v).toBeGreaterThanOrEqual(lo);
      expect(v).toBeLessThanOrEqual(hi);
    }
    expect(wild).toMatchObject({ cell: 9, rain: 0.1, evaporation: 0.35, stream: 2, lakeDepth: 8, lakeMax: 8, lakeArea: 4096, plainLakes: 3, maxWidth: 9, jitter: 0.98, dryBeds: false, frozen: true });
    // A lake as deep as asked is never over the deepest a lake lies.
    expect(repairHydroPremises({ lakeDepth: 6, lakeMax: 3 })).toMatchObject({ lakeDepth: 6, lakeMax: 6 });
    expect(repairHydroPremises(null)).toEqual(HYDRO_TEMPERATE);
    expect(repairHydroPremises([1, 2])).toEqual(HYDRO_TEMPERATE);
  });

  it('per ambientazione: le colline, la frontiera, le isole, i pianeti dai loro climi', () => {
    expect(hydroPremisesOf(undefined)).toEqual(HYDRO_TEMPERATE);
    expect(hydroPremisesOf({ geography: 'continent' })).toEqual(HYDRO_TEMPERATE);
    // The true relief has its lakes in its hollows.
    expect(hydroPremisesOf({ geography: 'continent', relief: 'true' }).plainLakes).toBe(0);
    // The frontier: what its theme says, over its nature.
    const western = WORLD_THEMES.find((t) => t.id === 'western')!;
    expect(themeHydro(western.text)).toEqual(HYDRO_DRY);
    expect(themeHydro('a theme of my own')).toBeUndefined();
    expect(hydroPremisesOf(western.nature as never, themeHydro(western.text))).toMatchObject({ ...HYDRO_DRY, plainLakes: 0, cell: 6 });
    // The islands: a finer cell, smaller basins.
    expect(hydroPremisesOf({ geography: 'archipelago', relief: 'true' })).toMatchObject({ ...HYDRO_ISLANDS, plainLakes: 0 });
    // A planet of the desert without the jungle is a dry land; one of ice has its rivers frozen.
    expect(hydroPremisesOf({ geography: 'continent', relief: 'true', climates: ['temperate', 'desert'] })).toMatchObject(HYDRO_DRY);
    expect(hydroPremisesOf({ geography: 'continent', relief: 'true', climates: ['frozen'] })).toMatchObject({ frozen: true, evaporation: 0.2 });
    expect(hydroPremisesOf({ geography: 'continent', climates: ['temperate', 'desert', 'jungle'] })).toEqual(HYDRO_TEMPERATE);
    // What a universe wrote wins, within the ceilings.
    expect(hydroPremisesOf({ geography: 'continent' }, undefined, { stream: 1000, plainLakes: 0 })).toMatchObject({ stream: 200, plainLakes: 0, rain: 1 });
  });

  it('la larghezza cresce col logaritmo della portata, da una casella alla più larga', () => {
    expect(riverWidth(0, P)).toBe(1);
    expect(riverWidth(P.stream, P)).toBe(1);
    let before = 1;
    for (let q = P.stream; q < 1e6; q *= 1.5) {
      const w = riverWidth(q, P);
      expect(w).toBeGreaterThanOrEqual(before);
      before = w;
    }
    expect(before).toBe(P.maxWidth);
    expect(riverWidth(NaN, P)).toBe(1);
  });
});

describe('il foglio e la sua cornice', () => {
  it('48 × 48 luoghi, il primo centrato sull’origine; la cella divide il luogo', () => {
    const f = sheetFrame(0, 0, 0, 18, 6);
    expect(f).toMatchObject({ per: 3, n: 144, px0: -24, py0: -24, x0: -432, y0: -432 });
    expect(sheetFrame(0, 1, -1, 18, 3)).toMatchObject({ per: 6, n: 288, px0: 24, py0: -72 });
    expect(cellFor(18, 6)).toBe(6);
    expect(cellFor(18, 4)).toBe(3);
    expect(cellFor(18, 5)).toBe(6);
    expect(cellFor(16, 6)).toBe(8);
    expect(sheetOfPlace(0, 0)).toEqual([0, 0]);
    expect(sheetOfPlace(-24, 23)).toEqual([0, 0]);
    expect(sheetOfPlace(24, -25)).toEqual([1, -1]);
    for (let cx = -100; cx <= 100; cx += 7) {
      const [i] = sheetOfPlace(cx, 0);
      const fr = sheetFrame(0, i, 0, 18, 6);
      expect(cx).toBeGreaterThanOrEqual(fr.px0);
      expect(cx).toBeLessThan(fr.px0 + SHEET_PLACES);
    }
  });

  it('il foglio sta sotto world/hydro/, un percorso che un universo ammette', () => {
    expect(sheetPath(0, 0, 0)).toBe('world/hydro/0_0_0.json');
    for (const p of [sheetPath(0, 0, 0), sheetPath(2, -3, 14)]) (expect(allowedPath(p)).toBe(true), expect(councilMayWrite(p)).toBe(true));
  });

  it('la partenza della fascia è di quattro celle attorno all’origine (nove nelle isole), solo nel primo foglio', () => {
    const f = sheetFrame(0, 0, 0, 18, 6);
    expect(startCells(f).map((c) => [(c % f.n) - 72, Math.floor(c / f.n) - 72])).toEqual([[-1, -1], [0, -1], [-1, 0], [0, 0]]);
    expect(startCells(sheetFrame(0, 0, 0, 18, 3)).length).toBe(9);
    expect(startCells(sheetFrame(0, 1, 0, 18, 6))).toEqual([]);
  });

  it('due celle si legano di lato sempre, d’angolo mai attraverso l’angolo di quattro luoghi', () => {
    expect(linked(3, 1, 1, 2, 2)).toBe(true);
    expect(linked(3, 2, 1, 3, 1)).toBe(true);
    expect(linked(3, 2, 1, 3, 2)).toBe(true);
    expect(linked(3, 2, 2, 3, 3)).toBe(false);
    expect(linked(3, 3, 2, 2, 3)).toBe(false);
    expect(linked(3, 1, 1, 1, 1)).toBe(false);
    expect(linked(3, 1, 1, 3, 1)).toBe(false);
  });
});

describe('l’inondazione dal mare', () => {
  it('una valle che scende al mare: i fiumi dalle sorgenti alla foce, più larghi a valle', () => {
    const { sheet, samples } = sheetOf(valley);
    sound(sheet, samples);
    const c = counted(sheet);
    expect(c.rivers).toBeGreaterThan(3);
    expect(c.lakes).toBe(0);
    expect(c.ends.sea).toBeGreaterThan(0);
    // The largest river: born at a spring, it grows down to the sea.
    const main = sheet.rivers.filter((r) => r.end === 'sea').sort((a, b) => b.q[b.q.length - 1] - a.q[a.q.length - 1])[0];
    expect(main.from).toBe('spring');
    expect(main.q[main.q.length - 1]).toBeGreaterThan(main.q[0] * 4);
    expect(riverWidth(main.q[main.q.length - 1], P)).toBeGreaterThan(riverWidth(main.q[0], P));
    // Nothing is cut where the land goes down by itself.
    expect(Math.max(...sheet.rivers.flatMap((r) => r.cut))).toBe(0);
    // The same samples, the same sheet; another seed, another way over the flats.
    expect(encodeSheet(routeSheet({ samples, seed: 11, premises: P }))).toBe(encodeSheet(sheet));
    expect(encodeSheet(routeSheet({ samples, seed: 12, premises: P }))).not.toBe(encodeSheet(sheet));
  });

  it('una conca è un lago al livello del suo orlo, e il suo fiume ne esce', () => {
    const { sheet, samples } = sheetOf(hollow(6, 6));
    sound(sheet, samples);
    expect(sheet.lakes.length).toBe(1);
    const lake = sheet.lakes[0];
    expect(lake).toMatchObject({ terminal: false, dug: false });
    expect(lake.depth).toBeGreaterThanOrEqual(3);
    expect(lake.depth).toBeLessThanOrEqual(P.lakeMax);
    expect(lake.cells.length).toBeGreaterThan(40);
    // Its level is its rim's: the lowest land around it, never under any of its cells.
    for (const c of lake.cells) expect(samples.elev[c]).toBeLessThan(lake.level);
    // Its water leaves by one cell, as a river that starts there; a river comes into it.
    const out = sheet.rivers.filter((r) => r.from === 'lake' && r.source === lake.outlet);
    expect(out.length).toBe(1);
    expect(out[0].cells[0]).toBe(lake.spill);
    expect(out[0].level[0]).toBeLessThanOrEqual(lake.level);
    expect(sheet.rivers.some((r) => r.end === 'lake' && lake.cells.includes(r.to))).toBe(true);
    expect(lake.q).toBeGreaterThanOrEqual(P.stream);
  });

  it('una conca più profonda di quanto un lago è profondo: il lago resta di quella profondità e l’orlo si incide in una gola', () => {
    const { sheet, samples } = sheetOf(hollow(26, 8));
    sound(sheet, samples);
    expect(sheet.lakes.length).toBe(1);
    expect(sheet.lakes[0].depth).toBe(P.lakeMax);
    // The river that leaves it lies under the ground of the rim: a bed cut by many levels, its water never rising on the way out.
    const out = sheet.rivers.find((r) => r.from === 'lake')!;
    expect(Math.max(...out.cut)).toBeGreaterThan(8);
    expect(out.level[0]).toBeLessThanOrEqual(sheet.lakes[0].level);
    // A lake may lie deeper where the premises let it.
    const deeper = routeSheet({ samples, seed: 11, premises: { ...P, lakeMax: 20 } });
    expect(deeper.lakes[0].depth).toBeGreaterThan(P.lakeMax);
    expect(Math.max(...deeper.rivers.flatMap((r) => r.cut))).toBeLessThan(Math.max(...out.cut));
  });

  it('una piana chiusa più larga di quanto un lago è largo non diventa un mare interno', () => {
    const { sheet, samples } = sheetOf(bowl);
    sound(sheet, samples);
    expect(sheet.lakes.length).toBe(1);
    expect(sheet.lakes[0].cells.length).toBeLessThanOrEqual(P.lakeArea);
    expect(sheet.lakes[0].cells.length).toBeGreaterThan(P.lakeArea / 4);
    // With a wider ceiling the same bowl keeps a wider lake.
    const wide = routeSheet({ samples, seed: 11, premises: { ...P, lakeArea: 4000 } });
    expect(sheetErrors(wide)).toEqual([]);
    expect(wide.lakes[0].cells.length).toBeGreaterThan(1000);
  });

  it('una conca bassa o stretta non è un lago: il fiume la attraversa', () => {
    // A level deep.
    const low = sheetOf(hollow(1, 2));
    sound(low.sheet, low.samples);
    expect(low.sheet.lakes.length).toBe(0);
    // A cell wide, however deep.
    const narrow = sheetOf(hollow(5, 0));
    sound(narrow.sheet, narrow.samples);
    expect(narrow.sheet.lakes.length).toBe(0);
    // Where the premises ask less of a lake, the first is one.
    expect(routeSheet({ samples: low.samples, seed: 11, premises: { ...P, lakeDepth: 1 } }).lakes.length).toBe(1);
  });

  it('i laghi di pianura: dove un fiume attraversa una piana il seme scava ogni tanto una conca', () => {
    const flat = (gx: number, gy: number) => ({ elev: 3 + Math.floor(Math.abs(gx) / 24), sea: gy >= 60 });
    const samples = madeUp(frameAt(0, 0, P), 2, flat);
    const none = routeSheet({ samples, seed: 5, premises: P });
    expect(none.lakes.length).toBe(0);
    const some = routeSheet({ samples, seed: 5, premises: { ...P, plainLakes: 20 } });
    sound(some, samples);
    expect(some.lakes.length).toBeGreaterThan(0);
    for (const lake of some.lakes) {
      expect(lake).toMatchObject({ dug: true, terminal: false });
      expect(lake.depth).toBeGreaterThanOrEqual(P.lakeDepth);
      expect(some.rivers.some((r) => r.end === 'lake' && lake.cells.includes(r.to))).toBe(true);
    }
    // More of them where the premises ask for more, never two close together.
    expect(some.lakes.length).toBeGreaterThanOrEqual(routeSheet({ samples, seed: 5, premises: { ...P, plainLakes: 2 } }).lakes.length);
  });
});

describe('le terre secche', () => {
  const dry: HydroPremises = { ...P, ...HYDRO_DRY };
  /** A wet head of the valley in the north (some 130 cells), the desert below. */
  const rainOf = (gx: number, gy: number) => (gy < -62 && Math.abs(gx) < 7 ? 1 : 0.1);

  it('un fiume che il deserto beve si secca, e oltre resta il suo letto', () => {
    const { sheet, samples } = sheetOf((gx, gy) => ({ ...valley(gx, gy), rain: rainOf(gx, gy) }), dry);
    sound(sheet, samples);
    const dried = sheet.rivers.filter((r) => r.end === 'dry');
    expect(dried.length).toBeGreaterThan(0);
    for (const rv of dried) {
      expect(rv.to).toBe(-1);
      // It thins as it goes: at its end it carries less than at its most.
      expect(rv.q[rv.q.length - 1]).toBeLessThan(Math.max(...rv.q));
      expect(rv.dry!.length).toBeGreaterThan(0);
    }
    // No river is born in the desert, none reaches the sea across it.
    for (const rv of sheet.rivers.filter((r) => r.from === 'spring')) expect(Math.floor(rv.cells[0] / 144) - 72).toBeLessThan(-55);
    expect(sheet.rivers.some((r) => r.end === 'sea')).toBe(false);
    // Where the premises keep no bed, the river just ends.
    const bare = routeSheet({ samples, seed: 11, premises: { ...dry, dryBeds: false } });
    expect(bare.rivers.some((r) => r.end === 'dry')).toBe(true);
    expect(bare.rivers.every((r) => r.dry === undefined)).toBe(true);
  });

  it('un lago che la terra secca beve non versa: è largo quanto ciò che arriva lo tiene', () => {
    const land = hollow(6, 9);
    // With the tuned frontier evaporation (1.3, T706) the wet head needs enough basin to reach the hollow before drying up.
    const lakeRain = (gx: number, gy: number) => (gy < -52 && Math.abs(gx) < 10 ? 1 : 0.1);
    const { sheet, samples } = sheetOf((gx, gy) => ({ ...land(gx, gy), rain: lakeRain(gx, gy) }), dry);
    sound(sheet, samples);
    expect(sheet.lakes.length).toBe(1);
    const salt = sheet.lakes[0];
    expect(salt).toMatchObject({ terminal: true, outlet: -1, spill: -1, q: 0, dug: false });
    // No river leaves it; the river of the valley ends in it.
    expect(sheet.rivers.some((r) => r.from === 'lake')).toBe(false);
    expect(sheet.rivers.some((r) => r.end === 'lake' && salt.cells.includes(r.to))).toBe(true);
    // The same hollow in a wet land is a lake that spills, and a larger one: the salt lake lies only as high as what comes in keeps it.
    const wet = sheetOf(land).sheet;
    expect(wet.lakes.length).toBe(1);
    expect(wet.lakes[0].terminal).toBe(false);
    expect(wet.lakes[0].cells.length).toBeGreaterThan(salt.cells.length);
    expect(wet.lakes[0].level).toBeGreaterThan(salt.level);
    // With more rain on the head of the valley the salt lake is no smaller.
    const more = sheetOf((gx, gy) => ({ ...land(gx, gy), rain: gy < -52 && Math.abs(gx) < 14 ? 1 : 0.1 }), dry).sheet;
    expect(more.lakes[0].cells.length).toBeGreaterThanOrEqual(salt.cells.length);
  });

  it('una conca dove non arriva niente resta asciutta', () => {
    const land = hollow(6, 9);
    const { sheet, samples } = sheetOf((gx, gy) => ({ ...land(gx, gy), rain: 0.05 }), dry);
    sound(sheet, samples);
    expect(sheet.lakes.length).toBe(0);
    expect(sheet.rivers.length).toBe(0);
  });
});

describe('ciò che è già scritto e ciò che è già visto', () => {
  it('il visto è un muro: l’acqua nuova gli gira attorno, nessun lago gli si ferma contro', () => {
    const frame = frameAt(0, 0, P);
    const samples = madeUp(frame, 2, hollow(5, 6));
    // Without the seen land the hollow is a lake.
    expect(routeSheet({ samples, seed: 11, premises: P }).lakes.length).toBe(1);
    const blocked = new Uint8Array(frame.n * frame.n);
    // The seen land: a strip of places across the valley, over the northern half of the hollow.
    for (let y = 40; y < 52; y++) for (let x = 60; x < 84; x++) blocked[y * frame.n + x] = 1;
    const sheet = routeSheet({ samples, seed: 11, premises: P, blocked });
    sound(sheet, samples);
    const wet = new Set<number>([...sheet.rivers.flatMap((r) => [...r.cells, ...(r.dry ?? [])]), ...sheet.lakes.flatMap((l) => l.cells)]);
    for (const c of wet) expect(blocked[c]).toBe(0);
    // No lake on a cell beside the seen land: the half of the hollow left is drained by its river, its bed cut through the rim.
    for (const lake of sheet.lakes)
      for (const c of lake.cells) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) expect(blocked[c + dy * frame.n + dx]).toBe(0);
    expect(sheet.lakes.length).toBe(0);
    expect(Math.max(...sheet.rivers.flatMap((r) => r.cut))).toBeGreaterThan(0);
    // The rivers still reach the sea, around the seen land.
    expect(counted(sheet).ends.sea).toBeGreaterThan(0);
    // An old river that leaves the seen land goes on as a river of the sheet, never higher than it left, down to the sea.
    const cell = 52 * frame.n + 72;
    expect(blocked[cell]).toBe(0);
    expect(blocked[cell - frame.n]).toBe(1);
    const withOld = routeSheet({ samples, seed: 11, premises: P, blocked, inflows: [{ cell, q: 30, level: 33 }] });
    sound(withOld, samples);
    const old = withOld.rivers.find((r) => r.from === 'inflow')!;
    expect(old.cells[0]).toBe(cell);
    expect(old.level[0]).toBeLessThanOrEqual(33);
    expect(old.q[0]).toBeGreaterThanOrEqual(30);
    expect(finalEnd(withOld, old)).toBe('sea');
  });

  it('un foglio accanto a uno già scritto: ciò che ne esce entra dov’è uscito, al suo livello, e niente di nuovo vi entra', () => {
    // A land that goes down eastward across two sheets to a sea far in the east.
    const east = (gx: number, gy: number) => ({ elev: 2 + Math.max(0, Math.floor((180 - gx) / 5)) + Math.floor(Math.abs(gy % 24) / 6), sea: gx >= 180 });
    const a = routeSheet({ samples: madeUp(frameAt(0, 0, P), 2, east), seed: 3, premises: P });
    const bSamples = madeUp(frameAt(1, 0, P), 2, east);
    const taken = inflowsFrom(bSamples.frame, { 0: a });
    expect(taken.open).toEqual([false, true, true, true]);
    expect(taken.inflows.length).toBeGreaterThan(0);
    const b = sheetFrom(bSamples, 3, P, { around: { 0: a } });
    sound(a, madeUp(frameAt(0, 0, P), 2, east));
    sound(b, bSamples, [false, true, true, true]);
    expect(b.inflows).toEqual(taken.inflows);
    // Every river that came in goes on to the sea of the second sheet.
    for (let k = 0; k < b.inflows.length; k++) {
      const rv = b.rivers.find((r) => r.from === 'inflow' && r.source === k)!;
      expect(rv.level[0]).toBeLessThanOrEqual(b.inflows[k].level);
      expect(rv.q[0]).toBeGreaterThanOrEqual(b.inflows[k].q);
    }
    expect(unequalFronts(a, { 1: b }).unequal).toEqual([]);
    expect(unequalFronts(b, { 0: a }).unequal).toEqual([]);
    // The other order: the east one first, and the west one finds its east side shut. Its water goes another way, and no lake stands there.
    const b2 = routeSheet({ samples: bSamples, seed: 3, premises: P });
    const aSamples = madeUp(frameAt(0, 0, P), 2, east);
    const a2 = sheetFrom(aSamples, 3, P, { around: { 1: b2 } });
    sound(a2, aSamples, [true, false, true, true]);
    expect(a2.rivers.some((r) => r.end === 'edge' && r.side === 1)).toBe(false);
    for (const lake of a2.lakes) expect(lake.cells.some((c) => c % 144 === 143)).toBe(false);
    expect(unequalFronts(a2, { 1: b2 }).unequal).toEqual([]);
    expect(onStart(a2)).toEqual([]);
    // A neighbour of other measures is a wall that gives nothing.
    expect(inflowsFrom(bSamples.frame, { 0: { ...a, cell: 3 } })).toEqual({ inflows: [], open: [false, true, true, true] });
  });

  it('un fiume che entra più in basso della terra che trova si scava il letto: il suo livello non sale mai', () => {
    // The second sheet stands ten levels over what comes in.
    const high = (gx: number) => ({ elev: 12 + Math.max(0, Math.floor((200 - gx) / 6)), sea: gx >= 200 });
    const samples = madeUp(frameAt(1, 0, P), 2, high);
    const cell = 70 * 144;
    const sheet = routeSheet({ samples, seed: 3, premises: P, inflows: [{ cell, q: 60, level: 5, side: 0, river: 7 }] });
    sound(sheet, samples, [false, true, true, true]);
    const rv = sheet.rivers.find((r) => r.from === 'inflow')!;
    expect(rv.level[0]).toBe(5);
    expect(rv.cut[0]).toBeGreaterThan(10);
    expect(finalEnd(sheet, rv)).toBe('sea');
    expect(sheet.inflows[0]).toEqual({ cell, q: 60, level: 5, side: 0, river: 7 });
    // What comes in on the sea is the sea's: no river of the sheet, and its front still there.
    const sunk = routeSheet({ samples: madeUp(frameAt(1, 0, P), 2, () => ({ elev: 2, sea: true })), seed: 3, premises: P, inflows: [{ cell, q: 60, level: 5, side: 0 }] });
    expect(sunk.rivers.length).toBe(0);
    expect(sheetErrors(sunk)).toEqual([]);
    expect(placeWater(sunk, 24, -24 + Math.floor(70 / 3))!.fronts).toEqual([{ side: 0, at: frontAt(9, riverWidth(60, P), 18), width: riverWidth(60, P), level: 5, out: false, kind: 'river', river: -1 }]);
  });
});

describe('i fronti di un luogo', () => {
  it('un fronte sta dove il legame passa il lato, dentro il lato, fuori dal varco', () => {
    // The middle cell of a side of 18 tiles: centred on its tile 9.
    expect(frontAt(9, 1, 18)).toBe(9);
    expect(frontAt(9, 2, 18)).toBe(8);
    expect(frontAt(9, 3, 18)).toBe(8);
    // Between two cells (a link corner to corner): on the tiles on either side of their line.
    expect(frontAt(12, 2, 18)).toBe(11);
    // A wide river beside a corner stays inside the side, a tile from the corner.
    expect(frontAt(15, 7, 18)).toBe(10);
    expect(frontAt(3, 7, 18)).toBe(1);
    expect(frontAt(3, 18, 18)).toBe(0);
    // Off the gate of the side, by the shorter way.
    expect(frontAt(9, 1, 18, 9)).toBe(10);
    expect(frontAt(9, 3, 18, 8)).toBe(9);
    expect(frontAt(9, 3, 18, 10)).toBe(7);
    expect(frontAt(9, 3, 18, 4)).toBe(8);
    for (let centre = 0; centre <= 18; centre += 1.5)
      for (let w = 1; w <= 9; w++)
        for (let gate = 2; gate <= 15; gate++) {
          const at = frontAt(centre, w, 18, gate);
          expect(at).toBeGreaterThanOrEqual(1);
          expect(at + w).toBeLessThanOrEqual(17);
          if (w <= 6) expect(gate < at || gate >= at + w).toBe(true);
        }
  });

  it('ogni luogo ha i suoi fronti, i tratti fra loro, i suoi laghi, le sue sorgenti', () => {
    const { sheet } = sheetOf(hollow(6, 6));
    const f = sheetFrame(0, 0, 0, 18, 6);
    expect(placeWater(sheet, 24, 0)).toBeUndefined();
    expect(placeWater(sheet, 0.5, 0)).toBeUndefined();
    let reaches = 0, lakeCells = 0, springs = 0, cells = 0;
    for (let cy = f.py0; cy < f.py0 + SHEET_PLACES; cy++)
      for (let cx = f.px0; cx < f.px0 + SHEET_PLACES; cx++) {
        const w = placeWater(sheet, cx, cy)!;
        reaches += w.reaches.length;
        springs += w.springs.length;
        for (const r of w.reaches) {
          if (r.kind === 'river') cells += r.cells.length;
          for (const c of r.cells) (expect(c.x).toBeLessThan(3), expect(c.y).toBeLessThan(3), expect(c.width).toBeGreaterThanOrEqual(1));
          // A reach that starts or ends on a side has a front on it (or it starts at a spring, or ends in the place).
          expect(w.fronts.length + w.springs.length + w.lakes.length).toBeGreaterThan(0);
        }
        for (const l of w.lakes) lakeCells += l.cells.length;
        for (const front of w.fronts) (expect(front.at).toBeGreaterThanOrEqual(0), expect(front.at + front.width).toBeLessThanOrEqual(18));
      }
    expect(cells).toBe(sheet.rivers.reduce((s, r) => s + r.cells.length, 0));
    expect(lakeCells).toBe(sheet.lakes[0].cells.length);
    expect(springs).toBe(sheet.rivers.filter((r) => r.from === 'spring').length);
    expect(reaches).toBeGreaterThanOrEqual(sheet.rivers.length);
  });

  it('una cascata è dove il pelo cade più di un gradino; oltre il salto non si risale', () => {
    // A land in terraces of six levels, three over the sea at its shore.
    const { sheet, samples } = sheetOf((gx, gy) => ({ elev: gy >= 40 ? 2 : 5 + 6 * Math.floor((40 - gy) / 16) + Math.floor(Math.abs(gx) / 8), sea: gy >= 40 }));
    sound(sheet, samples);
    const falls = fallsOf(sheet);
    expect(falls.length).toBeGreaterThan(0);
    for (const fall of falls) (expect(fall.drop).toBeGreaterThan(2), expect(fall.high).toBe(fall.drop > 4));
    expect(falls.some((f) => f.high)).toBe(true);
  });
});

describe('il foglio letto senza fidarsi', () => {
  const { sheet } = sheetOf(hollow(6, 6));
  const text = encodeSheet(sheet);
  const tampered = (change: (s: HydroSheet) => void): string => {
    const copy = JSON.parse(text) as HydroSheet;
    change(copy);
    return JSON.stringify(copy);
  };

  it('scritto e riletto è lo stesso foglio, una riga per lago e per fiume', () => {
    const back = parseSheet(text, { band: 0, i: 0, j: 0, place: 18, seed: 11 })!;
    expect(encodeSheet(back)).toBe(text);
    expect(text.split('\n').length).toBeGreaterThanOrEqual(sheet.rivers.length + sheet.lakes.length);
    expect(back.version).toBe(HYDRO_VERSION);
    // Its premises come back within the ceilings whatever the file says.
    expect(parseSheet(tampered((s) => ((s.premises as unknown as Record<string, unknown>).stream = 1e9)))!.premises.stream).toBe(HYDRO_LIMITS.stream[1]);
  });

  it('ciò che non è un foglio intero di questa versione e di questo posto non è un foglio', () => {
    for (const bad of [undefined, 7, '', 'non json', '[]', 'null', '{}', '{"version":1}', 'x'.repeat(9_000_000)]) expect(parseSheet(bad)).toBeUndefined();
    expect(parseSheet(tampered((s) => (s.version = 2)))).toBeUndefined();
    expect(parseSheet(text, { i: 1 })).toBeUndefined();
    expect(parseSheet(text, { band: 1 })).toBeUndefined();
    expect(parseSheet(text, { seed: 12 })).toBeUndefined();
    expect(parseSheet(text, { place: 16 })).toBeUndefined();
    expect(parseSheet(tampered((s) => (s.cell = 5)))).toBeUndefined();
    expect(parseSheet(tampered((s) => (s.cell = 1)))).toBeUndefined();
    expect(parseSheet(tampered((s) => ((s as unknown as Record<string, unknown>).rivers = 'tanti')))).toBeUndefined();
    expect(parseSheet(tampered((s) => ((s.rivers as unknown[])[0] = null)))).toBeUndefined();
    expect(parseSheet(tampered((s) => ((s.lakes as unknown[])[0] = 3)))).toBeUndefined();
  });

  it('un livello che sale a valle, un fiume che non arriva, uno spezzone, un anello: nessuno si legge', () => {
    const long = sheet.rivers.findIndex((r) => r.cells.length > 3);
    // Criterion 14.
    expect(parseSheet(tampered((s) => (s.rivers[long].level[2] = s.rivers[long].level[1] + 1)))).toBeUndefined();
    expect(parseSheet(tampered((s) => (s.rivers[long].level = s.rivers[long].level.map(() => -9))))).toBeUndefined();
    expect(parseSheet(tampered((s) => (s.lakes[0].level += 40)))).toBeUndefined();
    // Criterion 15: where it ends.
    expect(parseSheet(tampered((s) => ((s.rivers[long] as unknown as Record<string, unknown>).end = 'nowhere')))).toBeUndefined();
    const toRiver = sheet.rivers.findIndex((r) => r.end === 'river');
    expect(parseSheet(tampered((s) => (s.rivers[toRiver].to = 0)))).toBeUndefined();
    expect(parseSheet(tampered((s) => (s.rivers[toRiver].to = s.rivers[toRiver].cells[0])))).toBeUndefined();
    const toSea = sheet.rivers.findIndex((r) => r.end === 'sea');
    expect(parseSheet(tampered((s) => ((s.rivers[toSea].end = 'edge'), (s.rivers[toSea].to = -1), (s.rivers[toSea].side = 0))))).toBeUndefined();
    // A chain of cells that jumps, or goes through the corner of four places.
    expect(parseSheet(tampered((s) => (s.rivers[long].cells[1] = s.rivers[long].cells[0] + 5)))).toBeUndefined();
    expect(parseSheet(tampered((s) => ((s.rivers[long].cells = [2 + 2 * 144, 3 + 3 * 144]), (s.rivers[long].level = [9, 9]), (s.rivers[long].q = [30, 30]), (s.rivers[long].cut = [0, 0]))))).toBeUndefined();
    // A cell of two waters.
    expect(parseSheet(tampered((s) => (s.rivers[long].cells[1] = s.lakes[0].cells[0])))).toBeUndefined();
    // A stub: a river that says it leaves a lake that does not spill there, or comes in where nothing does.
    const fromLake = sheet.rivers.findIndex((r) => r.from === 'lake');
    expect(parseSheet(tampered((s) => (s.rivers[fromLake].source = s.lakes[0].cells[0] === s.lakes[0].outlet ? s.lakes[0].cells[1] : s.lakes[0].cells[0])))).toBeUndefined();
    expect(parseSheet(tampered((s) => ((s.rivers[long].from = 'inflow'), (s.rivers[long].source = 0))))).toBeUndefined();
    expect(parseSheet(tampered((s) => (s.lakes[0].spill = s.lakes[0].cells[0])))).toBeUndefined();
    expect(parseSheet(tampered((s) => (s.lakes[0].cells = [...s.lakes[0].cells, 3])))).toBeUndefined();
    // A ring: two rivers on a flat, each ending in the other.
    const ring: HydroSheet = {
      ...sheet,
      inflows: [],
      lakes: [],
      rivers: [
        { from: 'spring', source: -1, cells: [0, 1], level: [5, 5], q: [30, 30], cut: [0, 0], end: 'river', to: 2 },
        { from: 'spring', source: -1, cells: [2, 146, 145], level: [5, 5, 5], q: [30, 30, 30], cut: [0, 0, 0], end: 'river', to: 1 },
      ],
    };
    expect(sheetErrors(ring).join(' ')).toContain('anello');
    expect(parseSheet(encodeSheet(ring))).toBeUndefined();
    // Without the ring the same two rivers are a sheet.
    ring.rivers[1].end = 'dry';
    ring.rivers[1].to = -1;
    expect(sheetErrors(ring)).toEqual([]);
  });
});

describe('il campione, senza fidarsi di Lua', () => {
  it('una riga è intera e di numeri nel loro intervallo, o non è una riga', () => {
    expect([...parseReliefRow('3,4, 5', 3)!]).toEqual([3, 4, 5]);
    expect([...parseReliefRow('3.0 -2 64\n', 3)!]).toEqual([3, -2, 64]);
    for (const bad of ['3,4', '3,4,5,6', '3,x,5', '3,,5', '3,4,65', '3,4,-33', '', '3,4,5\n1,2,3', 7, null, undefined, 'NaN,1,2', 'Infinity,1,2']) expect(parseReliefRow(bad, 3)).toBeUndefined();
    expect(parseReliefRow('1,2,3', 0)).toBeUndefined();
    const got = parseClimateRow('0,50,100\n1,0,0', 3)!;
    expect([...got.sea]).toEqual([1, 0, 0]);
    expect([...got.rain].map((v) => Math.round(v * 100))).toEqual([0, 50, 100]);
    for (const bad of ['0,50,100', '0,50,100\n1,0', '0,50,101\n1,0,0', '0,50,100\n1,0,2', '0,-1,100\n1,0,0', 'a\nb', 12, {}]) expect(parseClimateRow(bad, 3)).toBeUndefined();
  });

  it('il generatore che risponde si legge a righe; quello che non risponde, o non le ha, casella per casella e dalla bozza', () => {
    const frame = { ...sheetFrame(0, 0, 0, 18, 6), n: 12 };
    const level = (x: number, y: number) => 5 + ((x + 1000) % 6) + ((y + 1000) % 6);
    // A place whose west half is the sea, drawn by its draft; the desert in its south.
    const draft = () => Array.from({ length: 18 * 18 }, (_, k) => (k % 18 < 9 ? 'o' : k >= 18 * 9 ? 's' : 'g')).join('');
    let reliefCalls = 0, climateCalls = 0;
    const rows: HydroSource = {
      seaLevel: 0,
      level,
      draft,
      reliefRow: (_x0, _y0, _step, count) => (reliefCalls++, Int16Array.from({ length: count }, () => 9)),
      climateRow: (_x0, _y0, _step, count) => (climateCalls++, { sea: Uint8Array.from({ length: count }, (_, i) => (i === 0 ? 1 : 0)), rain: Float32Array.from({ length: count }, () => 0.7) }),
    };
    const a = new SheetSampling(rows, frame);
    a.step();
    expect(a.refused).toBe(0);
    expect(climateCalls).toBe(12);
    expect(reliefCalls).toBe(12);
    expect(a.samples.sea[0]).toBe(1);
    expect(a.samples.elev[0]).toBe(0);
    expect(a.samples.elev[1]).toBe(9);
    expect(a.samples.rain[1]).toBeCloseTo(0.7);
    // No rows: the lowest tile of each cell, the sea and the climate of the draft.
    const b = sampleSheet({ seaLevel: 0, level, draft }, frame);
    expect(b.elev[2]).toBe(5);
    expect([b.sea[0], b.sea[1], b.sea[2]]).toEqual([1, 0, 0]);
    expect(b.rain[2]).toBeCloseTo(0.5);
    expect(b.rain[2 * 12 + 2]).toBeCloseTo(0.25);
    // Rows that are no rows are refused, each one, and read the slow way: the same samples.
    const c = new SheetSampling({ ...rows, reliefRow: () => Int16Array.of(1), climateRow: () => undefined }, frame);
    c.step();
    expect(c.refused).toBeGreaterThanOrEqual(24);
    expect([...c.samples.elev]).toEqual([...b.elev]);
    expect([...c.samples.sea]).toEqual([...b.sea]);
    // Where the kernel's lattice decides the land, its sea wins over the generator's; the land never lies under the sea.
    const d = sampleSheet({ ...rows, seaAt: (x) => x >= -432 + 36, reliefRow: () => undefined, level: () => -7 }, frame);
    expect([d.sea[0], d.sea[5], d.sea[6], d.sea[11]]).toEqual([0, 0, 1, 1]);
    expect(d.elev[0]).toBe(0);
    // A level that is no number is the sea's.
    expect(sampleSheet({ seaLevel: 3, level: () => NaN }, frame).elev[0]).toBe(3);
  });
});
