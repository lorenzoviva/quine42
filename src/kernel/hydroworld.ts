// The sheets of the hydrography of a world as it runs (T702, ADR-0376; docs/architettura/idrografia.md): which sheets are ready, which
// are being made, where they are read from and written. A sheet is decided once and written in the universe (`world/hydro/`): read back
// without trusting it (`parseSheet`), made when a place first asks for one that is not there. The first sheet of a band is made at once
// (nothing of the world is laid before it); the sheets after it are sampled a row at a time in the pauses of a world that runs, ahead of
// the wanderers, and take as fixed the fronts of the sheets already written beside them (`sheetFrom`).
//
// The kernel gives what a band is read through (`HydroSource`), its premises and its seed, and the files; nothing here knows a place.

import { encodeSheet, parseSheet, sheetFrame, sheetPath, SIDES, type HydroPremises, type HydroSheet, type Side } from './hydro';
import { SheetSampling, sheetFrom, type HydroSource, type SheetAround } from './hydrosample';

/** What the sheets of a world ask of it. */
export interface HydroHost {
  /** Tiles a side of a place. */
  place: number;
  /** What a band is read through; undefined where it has no water to route (the void, a mirror, a world without a generator). */
  source(band: number): HydroSource | undefined;
  premises(band: number): HydroPremises;
  seed(band: number): number;
  /** A file of the universe, or undefined. */
  read(path: string): string | undefined;
  /** Writes a file of the universe (the kernel's own: a sheet made now). */
  write(path: string, text: string): void;
  /** A sheet this kernel has just made and written (T747): the kernel names its rivers and lakes, whichever way it was made. */
  made?(sheet: HydroSheet): void;
  /**
   * The land seen on a sheet when it is made (T704, D1 B of T698): in a universe born before the hydrography, its cells (walls no new water
   * runs on), the old rivers that leave it and the places it is. Nothing in a world born with the hydrography.
   */
  seen?(band: number, i: number, j: number): Pick<SheetAround, 'blocked' | 'old' | 'seen'> | undefined;
}

const SIDE_STEP: ReadonlyArray<readonly [number, number]> = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export class HydroSheets {
  /** By `band_i_j`: a sheet ready with the text of its file, or null where none can be made (no source). */
  private sheets = new Map<string, { text: string | undefined; sheet: HydroSheet | null }>();
  private jobs = new Map<string, { band: number; i: number; j: number; sampling: SheetSampling }>();
  /** How many sheets this kernel made (not read): what a test, or a report, asks. */
  made = 0;

  constructor(private host: HydroHost) {}

  private key(band: number, i: number, j: number): string {
    return `${band}_${i}_${j}`;
  }

  /** A sheet already known or written in the universe; never made here. One whose file changed (a rollback) is read again. */
  private known(band: number, i: number, j: number): HydroSheet | undefined {
    const key = this.key(band, i, j);
    const hit = this.sheets.get(key);
    if (hit?.sheet === null) return undefined;
    const text = this.host.read(sheetPath(band, i, j));
    if (hit && hit.text === text) return hit.sheet ?? undefined;
    if (text === undefined) {
      this.sheets.delete(key);
      return undefined;
    }
    const sheet = parseSheet(text, { band, i, j, place: this.host.place, seed: this.host.seed(band) });
    if (sheet) this.sheets.set(key, { text, sheet });
    else this.sheets.delete(key);
    return sheet;
  }

  /** Whether nothing is left to wait for of a sheet: it is ready, or it cannot be made at all. */
  settled(band: number, i: number, j: number): boolean {
    return this.sheets.get(this.key(band, i, j))?.sheet === null || !!this.known(band, i, j);
  }

  /** The sheet (i, j) of a band if it is ready: made by this kernel, or read from the universe. */
  ready(band: number, i: number, j: number): HydroSheet | undefined {
    return this.known(band, i, j);
  }

  /** Whether the sheet is being sampled. */
  pending(band: number, i: number, j: number): boolean {
    return this.jobs.has(this.key(band, i, j));
  }

  /** Whether any sheet is being sampled. */
  get busy(): boolean {
    return this.jobs.size > 0;
  }

  private job(band: number, i: number, j: number): { band: number; i: number; j: number; sampling: SheetSampling } | undefined {
    const key = this.key(band, i, j);
    let job = this.jobs.get(key);
    if (job) return job;
    const source = this.host.source(band);
    if (!source) {
      this.sheets.set(key, { text: undefined, sheet: null });
      return undefined;
    }
    job = { band, i, j, sampling: new SheetSampling(source, sheetFrame(band, i, j, this.host.place, this.host.premises(band).cell)) };
    this.jobs.set(key, job);
    return job;
  }

  private finish(job: { band: number; i: number; j: number; sampling: SheetSampling }): HydroSheet {
    const { band, i, j } = job;
    const around: Partial<Record<Side, HydroSheet | undefined>> = {};
    for (const side of SIDES) around[side] = this.known(band, i + SIDE_STEP[side][0], j + SIDE_STEP[side][1]);
    const sheet = sheetFrom(job.sampling.samples, this.host.seed(band), this.host.premises(band), { around, ...this.host.seen?.(band, i, j) });
    const key = this.key(band, i, j);
    const text = encodeSheet(sheet);
    this.jobs.delete(key);
    this.sheets.set(key, { text, sheet });
    this.made++;
    this.host.write(sheetPath(band, i, j), text);
    this.host.made?.(sheet);
    return sheet;
  }

  /** The sheet, made at once if it is not there (who has no frame to keep: the first sheet of a band, a generation, a test). */
  make(band: number, i: number, j: number): HydroSheet | undefined {
    const had = this.known(band, i, j);
    if (had) return had;
    if (this.sheets.get(this.key(band, i, j))?.sheet === null) return undefined;
    const job = this.job(band, i, j);
    if (!job) return undefined;
    job.sampling.step();
    return this.finish(job);
  }

  /** Asks for a sheet to be made in the pauses (`step`): nothing if it is ready, being made, or cannot be. */
  want(band: number, i: number, j: number): void {
    if (this.settled(band, i, j)) return;
    this.job(band, i, j);
  }

  /** Goes on with the sheet being sampled, rows of cells while `more()` says so (one at least); the sheet when one is done. */
  step(more: () => boolean = () => false): HydroSheet | undefined {
    const job = this.jobs.values().next().value;
    if (!job) return undefined;
    return job.sampling.step(more) ? this.finish(job) : undefined;
  }

  /** Forgets everything (another universe's files, a rollback): the sheets are read again from what is written. */
  forget(): void {
    this.sheets.clear();
    this.jobs.clear();
  }
}
