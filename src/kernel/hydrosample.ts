// The samples of a sheet of the hydrography (T701, ADR-0370; docs/design/idrografia.md § 4.2, docs/architettura/idrografia.md): what the
// kernel reads of the world on the cells of a sheet, without making a place. For every cell the level of its land (the lowest of its tiles,
// never under the sea), whether it is the open sea (the water's way out), how wet its climate is (the rain).
//
// The world is read through a `HydroSource` (the kernel's: `Kernel.hydroSource`): its relief tile by tile, its lattice of islands, the
// draft of its places, and the **two functions of the generator**, `sample_relief` and `sample_climate`, each a row of cells in one call. A
// generator that has them is read through them; one that has not (a universe rewrote it), or that answers what is not a row, is read
// the slow way: the relief tile by tile from the kernel's own (`generate_relief`, or the hills), the sea and the climate from the draft of
// each place. What Lua answers is never trusted: a row is whole, of whole numbers within their range, or it is no row (rule 7).
//
// Pure functions of the world: neither what is loaded nor the order of the questions enters a sample.

import { inflowsFrom, routeSheet, startCells, type HydroPremises, type HydroSamples, type HydroSheet, type Inflow, type SheetFrame, type Side } from './hydro';

/** The lowest and the highest level a generator's row may say (`RELIEF_DEPTH` and `RELIEF_PEAK` of relief.ts: the true relief's range). */
export const SAMPLE_LEVELS: readonly [number, number] = [-32, 64];
/** The cells a call of `sample_relief` reads at most (every tile of each, at worst: within the instructions of a call), and of `sample_climate`. */
export const RELIEF_ROW = 36;
export const CLIMATE_ROW = 144;
/** How a row's size reaches Lua in one number (the sandbox passes four arguments): `step * ROW_PACK + count`. */
export const ROW_PACK = 1000;

/** What the hydrography reads a band of the world through. Tiles and places are the band's own (a planet's around its centre). */
export interface HydroSource {
  seaLevel: number;
  /** The level of the ground on a tile, as the world's relief has it (under the sea, whatever: the sheet keeps the land over it). */
  level(x: number, y: number): number;
  /** Where the kernel's lattice decides the land (an archipelago): whether the tile is its sea. Absent, the generator's draft decides. */
  seaAt?(x: number, y: number): boolean;
  /** `sample_relief` of the generator for `count` cells of `step` tiles from the tile (x0, y0), eastward: undefined if it has none or fails. */
  reliefRow?(x0: number, y0: number, step: number, count: number): Int16Array | undefined;
  /** `sample_climate` of the generator, as `reliefRow`. */
  climateRow?(x0: number, y0: number, step: number, count: number): ClimateRow | undefined;
  /** The draft of a place, its codes row by row: what a generator without `sample_climate` is read from. */
  draft?(cx: number, cy: number): string | undefined;
}

export interface ClimateRow {
  /** 1 where the cell is the open sea. */
  sea: Uint8Array;
  /** How wet the climate of the cell is, 0..1. */
  rain: Float32Array;
}

/** One line of `count` whole numbers within a range, as a generator answers it; anything else is no row. */
function numbersOf(line: string, count: number, lo: number, hi: number): number[] | undefined {
  const parts = line.trim().split(/[\s,]+/);
  if (parts.length !== count) return undefined;
  const out: number[] = [];
  for (const raw of parts) {
    const v = raw ? Number(raw) : NaN;
    if (!Number.isFinite(v) || v < lo - 0.5 || v > hi + 0.5) return undefined;
    out.push(Math.round(v));
  }
  return out;
}

const linesOf = (raw: unknown): string[] | undefined =>
  typeof raw !== 'string' || raw.length > 65536
    ? undefined
    : raw
        .trim()
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

/** What `sample_relief` answers, read without trusting it: one line of `count` whole levels within `SAMPLE_LEVELS`. */
export function parseReliefRow(raw: unknown, count: number): Int16Array | undefined {
  const lines = linesOf(raw);
  if (!lines || lines.length !== 1 || !Number.isInteger(count) || count <= 0) return undefined;
  const levels = numbersOf(lines[0], count, SAMPLE_LEVELS[0], SAMPLE_LEVELS[1]);
  return levels ? Int16Array.from(levels) : undefined;
}

/** What `sample_climate` answers, read without trusting it: a line of `count` humidities (whole percentages) and one of 0 and 1 (the open sea). */
export function parseClimateRow(raw: unknown, count: number): ClimateRow | undefined {
  const lines = linesOf(raw);
  if (!lines || lines.length !== 2 || !Number.isInteger(count) || count <= 0) return undefined;
  const wet = numbersOf(lines[0], count, 0, 100), sea = numbersOf(lines[1], count, 0, 1);
  if (!wet || !sea) return undefined;
  return { sea: Uint8Array.from(sea), rain: Float32Array.from(wet, (v) => v / 100) };
}

/** The draft's code of the open sea (`SEA_DRAFT`, relief.ts) and the humidity a code of a climate stands for, where only the draft tells. */
const DRAFT_SEA = 'o';
const DRAFT_RAIN: Readonly<Record<string, number>> = { s: 0.25, j: 0.8 };
const DRAFT_RAIN_ELSE = 0.5;

/**
 * A sheet being sampled, a row of cells at a time (`step`): the sample of a sheet of the true relief takes seconds of Lua, and whoever
 * makes it in a world that runs does it in its pauses, as the relief of a landing (`Relief.warm`).
 */
export class SheetSampling {
  readonly samples: HydroSamples;
  private row = 0;
  /** The drafts of the places of the row of places being read, by column. */
  private drafts = new Map<number, string | undefined>();
  private draftRow = NaN;
  /** How many rows of the generator's functions were no rows (read the slow way): what a test, or a report, asks. */
  refused = 0;

  constructor(
    private source: HydroSource,
    readonly frame: SheetFrame,
  ) {
    const N = frame.n * frame.n;
    this.samples = { frame, seaLevel: source.seaLevel, elev: new Int16Array(N).fill(source.seaLevel), sea: new Uint8Array(N), rain: new Float32Array(N).fill(DRAFT_RAIN_ELSE) };
  }

  get done(): boolean {
    return this.row >= this.frame.n;
  }

  /** Samples rows of cells while `more()` says so (one at least): true when the sheet is whole. */
  step(more: () => boolean = () => true): boolean {
    do {
      if (this.done) return true;
      this.sampleRow(this.row++);
    } while (more());
    return this.done;
  }

  private draftOf(cx: number, cy: number): string | undefined {
    if (cy !== this.draftRow) {
      this.drafts.clear();
      this.draftRow = cy;
    }
    if (!this.drafts.has(cx)) {
      const S = this.frame.place;
      const d = this.source.draft?.(cx, cy);
      this.drafts.set(cx, typeof d === 'string' && d.length === S * S ? d : undefined);
    }
    return this.drafts.get(cx);
  }

  private sampleRow(j: number): void {
    const { n, cell, place, x0, per } = this.frame;
    const { elev, sea, rain } = this.samples;
    const y = this.frame.y0 + j * cell;
    const half = Math.floor(cell / 2);
    const at = j * n;
    // The climate and the sea: the generator's row, or the draft of each place.
    for (let i0 = 0; i0 < n; i0 += CLIMATE_ROW) {
      const count = Math.min(CLIMATE_ROW, n - i0);
      const got = this.source.climateRow?.(x0 + i0 * cell, y, cell, count);
      if (got && got.sea.length === count && got.rain.length === count) {
        for (let i = 0; i < count; i++) {
          sea[at + i0 + i] = got.sea[i] ? 1 : 0;
          rain[at + i0 + i] = Math.min(1, Math.max(0, got.rain[i]));
        }
        continue;
      }
      if (this.source.climateRow) this.refused++;
      for (let i = i0; i < i0 + count; i++) {
        const draft = this.draftOf(this.frame.px0 + Math.floor(i / per), this.frame.py0 + Math.floor(j / per));
        if (!draft) continue;
        const cx = (i % per) * cell, cy = (j % per) * cell;
        sea[at + i] = draft[(cy + half) * place + cx + half] === DRAFT_SEA ? 1 : 0;
        let wet = 0;
        for (let r = 0; r < cell; r++) for (let c = 0; c < cell; c++) wet += DRAFT_RAIN[draft[(cy + r) * place + cx + c]] ?? DRAFT_RAIN_ELSE;
        rain[at + i] = wet / (cell * cell);
      }
    }
    // Where the kernel's lattice decides the land, its sea.
    if (this.source.seaAt) for (let i = 0; i < n; i++) sea[at + i] = this.source.seaAt(x0 + i * cell + half, y + half) ? 1 : 0;
    // The land's level, for each run of cells that are not the sea: the generator's row, or every tile of the kernel's relief.
    const seaLevel = this.samples.seaLevel;
    for (let i = 0; i < n; ) {
      if (sea[at + i]) {
        elev[at + i++] = seaLevel;
        continue;
      }
      let count = 1;
      while (count < RELIEF_ROW && i + count < n && !sea[at + i + count]) count++;
      const got = this.source.reliefRow?.(x0 + i * cell, y, cell, count);
      if (got && got.length === count) for (let k = 0; k < count; k++) elev[at + i + k] = Math.max(seaLevel, got[k]);
      else {
        if (this.source.reliefRow) this.refused++;
        for (let k = 0; k < count; k++) {
          let low = Infinity;
          const cx = x0 + (i + k) * cell;
          for (let r = 0; r < cell; r++)
            for (let c = 0; c < cell; c++) {
              const lv = this.source.level(cx + c, y + r);
              if (lv < low) low = lv;
            }
          elev[at + i + k] = Math.max(seaLevel, Number.isFinite(low) ? Math.round(low) : seaLevel);
        }
      }
      i += count;
    }
  }
}

/** The samples of a sheet, all at once. */
export function sampleSheet(source: HydroSource, frame: SheetFrame): HydroSamples {
  const job = new SheetSampling(source, frame);
  job.step();
  return job.samples;
}

/** What a sheet is made from, beside the world: what is written around it and what was seen on it. */
export interface SheetAround {
  /** The sheets already written beside it, by the side they lie on: their fronts are fixed (`inflowsFrom`). */
  around?: Partial<Record<Side, HydroSheet | undefined>>;
  /** The cells of the seen land, and the old rivers that leave it (D1 B of T698). */
  blocked?: Uint8Array;
  old?: readonly Inflow[];
  /** The seen places of the sheet (T704: `HydroSheet.seen`), written with it. */
  seen?: readonly number[];
}

/**
 * A sheet of a world from its samples: the rivers that leave the sheets around come in where they left, the seen land is a wall, and so is
 * the start of the band (`startCells`: the kernel keeps it clear, no water lies there).
 */
export function sheetFrom(samples: HydroSamples, seed: number, premises: HydroPremises, more: SheetAround = {}): HydroSheet {
  const { inflows, open } = inflowsFrom(samples.frame, more.around ?? {});
  const start = startCells(samples.frame);
  let blocked = more.blocked;
  if (start.length) {
    blocked = blocked ? Uint8Array.from(blocked) : new Uint8Array(samples.frame.n * samples.frame.n);
    for (const c of start) blocked[c] = 1;
  }
  return routeSheet({ samples, seed, premises, blocked, inflows: [...inflows, ...(more.old ?? [])], open, ...(more.seen?.length ? { seen: more.seen } : {}) });
}

/** A sheet of a world, sampled and routed at once (who has no pause to keep: a generation, a test). */
export function makeSheet(source: HydroSource, frame: SheetFrame, seed: number, premises: HydroPremises, more: SheetAround = {}): HydroSheet {
  return sheetFrom(sampleSheet(source, frame), seed, premises, more);
}
