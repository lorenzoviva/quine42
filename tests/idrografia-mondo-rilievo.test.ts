// T702 (ADR-0372): the hydrography in the worlds of the true relief, as the kernel lays it: a Far West (the frontier's premises) and an
// archipelago (the islands'). The rivers go from their springs to the sea through many places, the same tiles and the same levels in
// three orders of loading; the level of their water is the sheet's, tile by tile (a river goes down: it is no body of still water), with
// its bed under it; the land beside it is never lower; in the islands the mouth crosses the beach.
import { describe, expect, it } from 'vitest';
import type { Kernel } from '../src/kernel/kernel';
import { frameOf, sheetErrors, type HydroSheet } from '../src/kernel/hydro';
import { LEVEL, SEA_DRAFT } from '../src/kernel/relief';
import { STEP } from '../src/kernel/network';
import { firstSheet, flowsTo, laid, longRivers, placesOf, waterAt, wateredWorld } from './idrografia-mondo';

const S = 18;
const liquid = (k: Kernel, code: string) => k.palette[code]?.layer === 'liquid';
const isSea = (k: Kernel) => (x: number, y: number) => {
  const ch = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`);
  return !!ch && ch.draft[(y - ch.cy * S) * S + (x - ch.cx * S)] === SEA_DRAFT;
};
const springOf = (sheet: HydroSheet, rv: HydroSheet['rivers'][number]): [number, number] => {
  const f = frameOf(sheet);
  const c = rv.cells[0];
  return [f.x0 + (c % f.n) * f.cell + Math.floor(f.cell / 2), f.y0 + Math.floor(c / f.n) * f.cell + Math.floor(f.cell / 2)];
};

/** The places of the longest rivers of a world, planned in three orders by three kernels: the same in all three. */
async function threeOrders(nature: 'true' | 'archipelago', theme: 'western' | 'pirates', seed: number, howMany: number) {
  const first = await wateredWorld(nature, seed, theme);
  await first.planAhead(0, 0);
  const sheet = firstSheet(first);
  expect(sheetErrors(sheet)).toEqual([]);
  const rivers = longRivers(sheet).slice(0, howMany);
  const places = [...new Map(rivers.flatMap((rv) => placesOf(sheet, rv)).map((p) => [p.join(), p])).values()];
  const orders = [places, [...places].reverse(), [...places].sort((a, b) => ((a[0] * 5 + a[1] * 11) % 7) - ((b[0] * 5 + b[1] * 11) % 7) || a[0] - b[0] || a[1] - b[1])];
  const worlds: Kernel[] = [];
  for (const order of orders) {
    const k = await wateredWorld(nature, seed, theme);
    for (const [cx, cy] of order) expect(['nuovo', 'noto']).toContain(await k.planAhead(cx, cy));
    worlds.push(k);
  }
  for (const [cx, cy] of places) {
    const a = laid(worlds[0], cx, cy);
    for (const k of worlds.slice(1)) {
      const b = laid(k, cx, cy);
      expect(b.draft, `la bozza di ${cx},${cy}`).toBe(a.draft);
      expect(b.tiles, `le caselle di ${cx},${cy}`).toBe(a.tiles);
      expect(b.levels, `i livelli di ${cx},${cy}`).toEqual(a.levels);
    }
  }
  return { k: worlds[0], sheet, rivers, places };
}

/** On the places given: the water of the hydrography at its level with its bed under it, and the land beside it never lower. */
function banks(k: Kernel, places: ReadonlyArray<readonly [number, number]>) {
  let water = 0, land = 0, low = 0, shelf = 0, levels = new Set<number>();
  for (const [cx, cy] of places) {
    const ch = k.chunks.get(`${cx},${cy}`)!;
    for (let i = 0; i < S * S; i++) {
      const c = i % S, r = (i - c) / S;
      const x = cx * S + c, y = cy * S + r;
      if (!k.relief.course(x, y)) continue;
      water++;
      const lv = k.relief.still(x, y)!;
      levels.add(lv);
      expect(liquid(k, ch.tiles[i]), `${cx},${cy} casella ${i}: «${ch.tiles[i]}» sull'acqua del foglio`).toBe(true);
      expect(k.relief.level(x, y)).toBe(lv);
      expect(k.relief.bed(x, y)).toBeLessThan(lv);
      expect(Math.round(k.groundAt(x, y) / LEVEL)).toBe(lv);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nc = c + dx, nr = r + dy;
        if (nc < 0 || nr < 0 || nc >= S || nr >= S || k.relief.course(x + dx, y + dy) || liquid(k, ch.draft[nr * S + nc])) continue;
        land++;
        const bank = k.relief.level(x + dx, y + dy);
        if (bank < lv) low++;
        if (bank <= lv + STEP) shelf++;
      }
    }
  }
  return { water, land, low, shelf, levels: levels.size };
}

describe('un Far West nato con l’idrografia', () => {
  it('i fiumi scendono dalle sorgenti al mare in tre ordini di caricamento; il pelo è del foglio, casella per casella, e la riva non gli sta sotto', async () => {
    const { k, sheet, rivers, places } = await threeOrders('true', 'western', 1337, 3);
    expect(places.length).toBeGreaterThan(8);
    for (const rv of rivers) {
      const [x, y] = springOf(sheet, rv);
      expect(waterAt(k, x, y), `la sorgente a ${x},${y}`).toBe(rv.level[0]);
      const way = flowsTo(k, x, y, isSea(k));
      expect(way.arrived, `dal fiume a ${x},${y}: ${way.seen} caselle fino al livello ${way.lowest}`).toBe(true);
    }
    for (const [cx, cy] of places) expect(k.chunks.get(`${cx},${cy}`)!.plan!.hydro).toBe(true);
    const b = banks(k, places);
    expect(b.water).toBeGreaterThan(200);
    // The land beside the water of the place is never under it, and most of it is a shelf within a step over it.
    expect(b.low).toBe(0);
    expect(b.shelf / b.land).toBeGreaterThan(0.8);
  }, 240_000);

  it('un fiume che scende tiene i suoi livelli: non è una massa d’acqua ferma spianata alla foce', async () => {
    const k = await wateredWorld('true', 2024, 'western');
    await k.planAhead(0, 0);
    const sheet = firstSheet(k);
    // The river that goes down the most.
    const rv = [...sheet.rivers].filter((r) => r.end !== 'dry').sort((a, b) => b.level[0] - b.level[b.level.length - 1] - (a.level[0] - a.level[a.level.length - 1]))[0];
    expect(rv.level[0] - rv.level[rv.level.length - 1]).toBeGreaterThan(6);
    const places = placesOf(sheet, rv);
    for (const [cx, cy] of places) await k.planAhead(cx, cy);
    const b = banks(k, places);
    expect(b.levels).toBeGreaterThan(3);
    expect(b.low).toBe(0);
    const [x, y] = springOf(sheet, { ...rv, cells: [rv.cells[0]] } as HydroSheet['rivers'][number]);
    expect(waterAt(k, x, y)).toBe(rv.level[0]);
  }, 240_000);
});

describe('un arcipelago nato con l’idrografia', () => {
  it('i ruscelli scendono le isole e la foce passa la spiaggia, in tre ordini di caricamento', async () => {
    const { k, sheet, rivers, places } = await threeOrders('archipelago', 'pirates', 1337, 2);
    expect(frameOf(sheet).cell).toBe(3);
    expect(places.length).toBeGreaterThan(3);
    for (const rv of rivers) {
      const [x, y] = springOf(sheet, rv);
      expect(waterAt(k, x, y), `la sorgente a ${x},${y}`).toBe(rv.level[0]);
      // To the sea or to the shallows around the island: the beach is crossed.
      const way = flowsTo(k, x, y, (px, py) => isSea(k)(px, py) || (waterAt(k, px, py) === k.seaLevel && !k.relief.course(px, py)));
      expect(way.arrived, `dal ruscello a ${x},${y}: ${way.seen} caselle fino al livello ${way.lowest}`).toBe(true);
    }
    const b = banks(k, places);
    expect(b.water).toBeGreaterThan(60);
    expect(b.low).toBe(0);
  }, 240_000);
});
