// The export to the original measured (T538, A1-13, ADR-0282; src/mj/export.ts): what lab/scripts/esporta-mj.ts and tests/mj-export.test.ts
// share. A program of ours exported runs in the reference (riferimento.ts, the original line by line) and gives the grid our engine gives,
// voxel by voxel; a program of mxgmn read by our compiler and exported gives in the reference the grid its own text gives there.

import { runReference, type Files } from './riferimento';
import { exportModel, isRefusal, type MjExport, type MjExportResult } from '../../../src/mj/export';
import { run, runOn, type Grid3, type Vec3 } from '../../../src/mj/engine';
import { compileMjx, mjxIncludes, type MjxModel } from '../../../src/mj/model';
import { originalPort } from '../../../src/mj/original';
import { symbolName } from '../../../src/mj/symbols';

export interface Side {
  letters: string;
  steps: number;
  finished: boolean;
}

/** Whether two grids are the same but for the names of their values: one letter of `a` is always the same letter of `b`, and back. */
export function sameUpToNames(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const ab = new Map<string, string>();
  const ba = new Map<string, string>();
  for (let i = 0; i < a.length; i++) {
    const x = a[i], y = b[i];
    if ((ab.get(x) ?? y) !== y || (ba.get(y) ?? x) !== x) return false;
    ab.set(x, y);
    ba.set(y, x);
  }
  return true;
}

const flat = (t: string) => t.replace(/\s+/g, '');

/** The export run in the reference, from its start (or `start`, already in the export's characters). */
export function inReference(e: MjExport, seed: number, steps: number, start = e.start): Side {
  const r = runReference(e.xml, e.size, seed, steps, e.files, start);
  return { letters: flat(r.text), steps: r.steps, finished: r.finished };
}

/** Our engine on the compiled program, its grid in the export's characters; from `start` (engine characters) if given. */
export function inEngine(m: MjxModel, e: MjExport, seed: number, steps: number, start?: string[]): Side {
  const bg = /values="([^"]+)"/.exec(e.xml)![1][0];
  const show = (grid: Grid3, c: number) => (c === 0 ? bg : e.symbols[symbolName(grid.alphabet[c])] ?? '?');
  let grid: Grid3;
  let r;
  if (start) {
    const alphabet = ['.'];
    const cells = new Uint8Array(start.length);
    for (let i = 0; i < start.length; i++) {
      const ch = start[i];
      if (ch === '.') continue;
      let k = alphabet.indexOf(ch);
      if (k < 0) k = alphabet.push(ch) - 1;
      cells[i] = k;
    }
    grid = { X: e.size[0], Y: e.size[1], Z: e.size[2], cells, alphabet, log: [], epoch: 0 };
    r = runOn(grid, m.program, seed, steps);
  } else r = run(m.program, seed, steps, { side: 4096, cells: 64_000_000 });
  return { letters: Array.from(r.grid.cells, (c) => show(r.grid, c)).join(''), steps: r.steps, finished: r.finished };
}


/**
 * A program of the original (its text, its box, its steps, its start in its own characters): read by our compiler as the original's,
 * exported, and run in the reference beside its own text.
 */
export function roundTrip(xml: string, size: Vec3, seed: number, steps: number, files: Files, start?: string): { exported: MjExportResult; original?: Side; refusedByOriginal?: string; back?: Side } {
  const included = mjxIncludes(xml, (f) => files[f], { original: true });
  const m = compileMjx(xml, { size, files: included, original: true, semantics: 'mj' });
  const e = exportModel(m, { source: xml });
  if (isRefusal(e)) return { exported: e };
  const port = originalPort(xml);
  const theirs = start === undefined ? e.start : [...start].map((ch) => e.symbols[port.get(ch) ?? ch] ?? ch).join('');
  const back = inReference(e, seed, steps, theirs);
  // What the original refuses of its own text (a union inside a node, c8) the export writes where it reads it.
  try {
    const r0 = runReference(xml, size, seed, steps, files, start);
    return { exported: e, original: { letters: flat(r0.text), steps: r0.steps, finished: r0.finished }, back };
  } catch (err) {
    return { exported: e, refusedByOriginal: err instanceof Error ? err.message : String(err), back };
  }
}
