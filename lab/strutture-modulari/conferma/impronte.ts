// The footprints a set holds (T559, D4 of T557: «the massing does not know which footprints the set holds»): measured once a set, without
// calls, by giving the program's first wave a lot with one building of every footprint and height on it (the massing's letters written by
// hand: H on the ground, Y its edge where the massing has one, B above, R the roof, the street all around) and seeing at how many seeds the wave solves it. The kernel would keep
// the answer with the set, and the Architect's massing (or the kernel, trying the next seed) would use only what the set holds.

import type { Grid3 } from '../../../src/mj/engine';
import { fabricOf } from '../estratti/misure';
import { runComplex, type Complex } from '../estratti/programma';

export interface Footprint {
  w: number;
  d: number;
  storeys: number;
  /** Seeds the wave solves, of `of`. */
  solved: number;
  of: number;
}

export function footprintsHeld(cx: Complex, o: { sizes?: Array<[number, number]>; seeds?: number[] } = {}): Footprint[] {
  const sizes = o.sizes ?? [[2, 2], [3, 2], [3, 3], [4, 3], [4, 4], [5, 5]];
  const seeds = o.seeds ?? [1, 2, 3, 4];
  const base = runComplex(cx, 'lotto', 1, { upTo: 1 }).grid;
  const code = (ch: string) => {
    const i = base.alphabet.indexOf(ch);
    if (i < 0) throw new Error(`la massa non ha la lettera ${ch}`);
    return i;
  };
  const S = code('S'), Hc = code('H'), B = code('B'), R = code('R');
  // The edge of a footprint, if the massing writes one (T559's envelope).
  const E = cx.spec.roles?.Y ? code('Y') : Hc;
  const { X, Y, Z } = base;
  const out: Footprint[] = [];
  for (const [w, d] of sizes)
    for (let n = 1; n < Z; n++) {
      if (w > X - 2 || d > Y - 2) continue;
      const g: Grid3 = { ...base, cells: new Uint8Array(base.cells.length), alphabet: [...base.alphabet], log: [], epoch: 0 };
      for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) g.cells[x + y * X] = S;
      const x0 = Math.floor((X - w) / 2), y0 = Math.floor((Y - d) / 2);
      for (let y = y0; y < y0 + d; y++)
        for (let x = x0; x < x0 + w; x++) {
          g.cells[x + y * X] = x === x0 || y === y0 || x === x0 + w - 1 || y === y0 + d - 1 ? E : Hc;
          for (let z = 1; z < n; z++) g.cells[x + y * X + z * X * Y] = B;
          g.cells[x + y * X + n * X * Y] = R;
        }
      let solved = 0;
      for (const seed of seeds) if (fabricOf(cx, runComplex(cx, 'lotto', seed, { upTo: 2, from: g }).grid)) solved++;
      out.push({ w, d, storeys: n, solved, of: seeds.length });
    }
  return out;
}

/**
 * Two buildings of a footprint, two storeys each, side by side across a yard of one bay (on the lot of a block): a set may hold a footprint
 * alone and not beside another (the locanda's 3 × 2, T559).
 */
export function pairsHeld(cx: Complex, o: { sizes?: Array<[number, number]>; seeds?: number[] } = {}): Footprint[] {
  const sizes = o.sizes ?? [[2, 2], [3, 2], [2, 3], [3, 3], [4, 3]];
  const seeds = o.seeds ?? [1, 2, 3, 4];
  const base = runComplex(cx, 'blocco', 1, { upTo: 1 }).grid;
  const code = (ch: string) => base.alphabet.indexOf(ch);
  const S = code('S'), Hc = code('H'), B = code('B'), R = code('R');
  const E = cx.spec.roles?.Y ? code('Y') : Hc;
  const { X, Y } = base;
  const out: Footprint[] = [];
  for (const [w, d] of sizes) {
    const g: Grid3 = { ...base, cells: new Uint8Array(base.cells.length), alphabet: [...base.alphabet], log: [], epoch: 0 };
    for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) g.cells[x + y * X] = S;
    const y0 = 2;
    for (const x0 of [2, 2 + w + 1])
      for (let y = y0; y < y0 + d; y++)
        for (let x = x0; x < x0 + w; x++) {
          g.cells[x + y * X] = x === x0 || y === y0 || x === x0 + w - 1 || y === y0 + d - 1 ? E : Hc;
          g.cells[x + y * X + X * Y] = B;
          g.cells[x + y * X + 2 * X * Y] = R;
        }
    let solved = 0;
    for (const seed of seeds) if (fabricOf(cx, runComplex(cx, 'blocco', seed, { upTo: 2, from: g }).grid)) solved++;
    out.push({ w, d, storeys: 2, solved, of: seeds.length });
  }
  return out;
}
