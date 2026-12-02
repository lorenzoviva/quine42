// The furniture of a complex whose grid has its 255 letters taken (T654): the block of neapolis's centre wove 256 letters, and every piece was
// left out before the guard (`alphabet.length + new > 255`, even with no new colour): no furniture in any building. Past the 255 letters a
// piece's colour is the nearest of the grid's own (`nearestLetter`), on a building with no actions on its letters; the furnishing yields
// after every walk (`furnishWithRulesSteps`), each a turn of the world's process. Offline, on the seed's lot of neapolis.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { buildComplex, complexModelId, complexModules, type ComplexInfo } from '../src/kernel/complex';
import { furnishComplex, furnishComplexSteps } from '../src/kernel/complexinterior';
import { Forms, InlineRunner } from '../src/kernel/forms';
import { nearestLetter } from '../src/kernel/furnish';
import type { PaletteEntry } from '../src/mj/engine';
import type { VoxelGrid } from '../src/mj/mesh';

const LOT = complexModelId('neapolis', 'lot');

/** The lot of the seed woven at a seed, with the interior the kernel gives it (the seed's rules by function, T646). */
function lot(seed: number) {
  const forms = new Forms(new InlineRunner());
  forms.load(bundledFiles);
  const q = forms.request(LOT, seed)!;
  const mod = complexModules(q.complex!.files).find((m) => m.dir === q.complex!.dir)!;
  const r = buildComplex(mod, q.complex!.files, q.complex!.massing, q.seed);
  return { q, built: { grid: r.grid as VoxelGrid, palette: r.palette }, info: r.info as ComplexInfo };
}

/** The same grid with letters nobody uses added until it holds 256 (the air and 255), as the block of neapolis wove them. */
function full(built: { grid: VoxelGrid; palette: Record<string, PaletteEntry> }) {
  const alphabet = [...built.grid.alphabet];
  const palette = { ...built.palette };
  for (let n = 0x2600; alphabet.length < 256; n++) {
    const sym = String.fromCharCode(n);
    if (alphabet.includes(sym) || sym in palette) continue;
    alphabet.push(sym);
    palette[sym] = { color: '#ff00ff' };
  }
  return { grid: { ...built.grid, alphabet }, palette };
}

describe('i mobili di un complesso con le 255 lettere prese (T654)', () => {
  it('posa gli stessi mobili negli stessi posti, coi colori più vicini della griglia', () => {
    const { q, built, info } = lot(1);
    const before = furnishComplex(q.interior!, built, q.vpt, info);
    expect(before?.pieces).toBeGreaterThan(0);
    const packed = full(built);
    expect(packed.grid.alphabet.length).toBe(256);
    const after = furnishComplex(q.interior!, packed, q.vpt, info);
    // Before T654 nothing: every piece was left out for its letters.
    expect(after?.pieces).toBe(before!.pieces);
    expect([...after!.voxels].sort((a, b) => a - b)).toEqual([...before!.voxels].sort((a, b) => a - b));
    expect(after!.items!.map((it) => it.id)).toEqual(before!.items!.map((it) => it.id));
    // No letter past the grid's, and every voxel of the furniture a plain colour the grid had.
    expect(after!.grid.alphabet.length).toBe(256);
    for (const at of after!.voxels) {
      const e = after!.palette[after!.grid.alphabet[after!.grid.cells[at]]];
      expect(e?.color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(e?.hidden).toBeFalsy();
    }
    // The magenta of the letters added is far from every piece: the nearest colour is one the lot already had.
    const added = new Set(packed.grid.alphabet.slice(built.grid.alphabet.length));
    expect([...after!.voxels].some((at) => added.has(after!.grid.alphabet[after!.grid.cells[at]]))).toBe(false);
  }, 300_000);

  it('l’arredo di ogni edificio si fa a passi, un cammino della guardia per passo, e dà lo stesso di una volta sola', () => {
    const { q, built, info } = lot(1);
    const once = furnishComplex(q.interior!, built, q.vpt, info)!;
    const steps = furnishComplexSteps(q.interior!, built, q.vpt, info);
    let yields = 0;
    let r = steps.next();
    while (!r.done) {
      yields++;
      r = steps.next(0);
    }
    // Before T654 two yields a building furnished (its crop's plan, its furniture): now also one a walk of the guard, at least one a piece kept,
    // and one a walk of the kernel at the end.
    expect(yields).toBeGreaterThanOrEqual(once.pieces + 3);
    expect([...r.value!.voxels]).toEqual([...once.voxels]);
  }, 300_000);
});

describe('il colore più vicino', () => {
  const palette: Record<string, PaletteEntry> = {
    a: { color: '#808080' },
    b: { color: '#ff0000', glow: true },
    c: { color: '#fe0000', hidden: true },
    d: { color: '#fd0000', alpha: 0.5 },
    e: { color: '#900000' },
  };
  const alphabet = ['.', 'a', 'b', 'c', 'd', 'e'];
  it('mai l’aria, una lettera nascosta, il vetro; una luce solo per una luce', () => {
    expect(nearestLetter({ color: '#ff0000' }, alphabet, palette)).toBe(5);
    expect(nearestLetter({ color: '#ff0000', glow: true }, alphabet, palette)).toBe(2);
    expect(nearestLetter({ color: '#7f7f7f' }, alphabet, palette)).toBe(1);
    expect(nearestLetter({ color: '#ffffff' }, ['.', 'c', 'd'], palette)).toBeUndefined();
  });
});
