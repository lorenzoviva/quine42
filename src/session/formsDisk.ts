// The forms on disk (ADR-0108 for the tests; T658, ADR-0340 for the worlds): one file per result, named by the SHA-256 of its key, in a folder
// named by the version of the engine. The tests keep theirs under node_modules/.cache (tests/setup/forms-disk.ts); the process of forms of a
// world writes its universe's beside the universes (`.forms/<universe>/<engine>/`), which the world only reads: a form it asked for comes
// through this folder, and a world that opens again finds the forms it made before (a block of a complex is a minute of work).
//
// Several writers at once (the tests' workers): each file is written aside and renamed, so a reader sees all of it or nothing. A folder can be
// deleted at any time: what is not there is only made again. Node only: nothing of the browser imports it.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { FormBacking, FormResult, MadeGround } from '../kernel/forms';
import { readDoorLeaves } from '../kernel/doors';

/** At most this many bytes of forms per universe on disk (T658): the least used go first. A centre of complexes takes some hundreds of MB. */
export const FORMS_ON_DISK = 1024 * 1024 * 1024;
/** The side of a grid no program of the game reaches (`FORM_RUN_LIMITS` keeps far below): a file that says more is not read. */
const MAX_SIDE = 4096;

/** The arrays of a ground (T658), in the order they follow the cells. */
const GROUND_PARTS = ['foot', 'floor', 'block', 'hole', 'start', 'z', 'base', 'levelBlock'] as const;
type GroundPart = (typeof GROUND_PARTS)[number];

function groundArrays(g: MadeGround): Record<GroundPart, ArrayBufferView | undefined> {
  return { foot: g.foot, floor: g.floor, block: g.block, hole: g.hole, start: g.levels.start, z: g.levels.z, base: g.levels.base, levelBlock: g.levels.block };
}

/** A length, the result without its cells as JSON, the cells, then the arrays of its ground if it has one (a complex made by a world's process of forms). */
export function encodeForm(r: FormResult): Buffer {
  const { X, Y, Z, alphabet } = r.grid;
  const parts = r.ground ? groundArrays(r.ground) : undefined;
  const ground = r.ground && parts ? { vpt: r.ground.vpt, base: r.ground.base, sizes: Object.fromEntries(GROUND_PARTS.map((p) => [p, parts[p]?.byteLength ?? -1])) } : undefined;
  const head = Buffer.from(JSON.stringify({ X, Y, Z, alphabet, palette: r.palette, actions: r.actions, animations: r.animations, ...(r.furniture ? { furniture: r.furniture } : {}), ...(r.complex ? { complex: r.complex } : {}), ...(r.underpass ? { underpass: r.underpass } : {}), ...(r.doors ? { doors: r.doors } : {}), ...(ground ? { ground } : {}) }));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(head.length);
  const tail = parts ? GROUND_PARTS.flatMap((p) => (parts[p] ? [Buffer.from(parts[p]!.buffer, parts[p]!.byteOffset, parts[p]!.byteLength)] : [])) : [];
  return Buffer.concat([size, head, r.grid.cells, ...tail]);
}

/** Undefined for whatever is not a whole result: then the program simply runs again. */
export function decodeForm(b: Buffer): FormResult | undefined {
  if (b.length < 4) return undefined;
  const end = 4 + b.readUInt32LE(0);
  if (end > b.length) return undefined;
  try {
    const { X, Y, Z, alphabet, palette, actions, animations, furniture, complex, underpass, doors, ground } = JSON.parse(b.toString('utf8', 4, end));
    const side = (n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= MAX_SIDE;
    if (!side(X) || !side(Y) || !side(Z)) return undefined;
    if (!Array.isArray(alphabet) || !alphabet.every((s) => typeof s === 'string') || !palette || typeof palette !== 'object' || !Array.isArray(actions) || !Array.isArray(animations)) return undefined;
    const cellsEnd = end + X * Y * Z;
    const made = ground ? readGround(b, cellsEnd, ground, X * Y) : undefined;
    if (ground && !made) return undefined;
    if ((made?.end ?? cellsEnd) !== b.length) return undefined;
    // The real doors of a complex (T726): what reads, within the grid; a form that says doors that do not read is not read.
    const leaves = doors === undefined ? undefined : readDoorLeaves(doors, X, Y, Z);
    if (doors !== undefined && !leaves) return undefined;
    // A copy: the buffer of a small file may be shared with others in node's pool.
    return { grid: { X, Y, Z, alphabet, cells: new Uint8Array(b.subarray(end, cellsEnd)) }, palette, actions, animations, ...(furniture ? { furniture } : {}), ...(complex ? { complex } : {}), ...(underpass ? { underpass } : {}), ...(leaves ? { doors: leaves } : {}), ...(made ? { ground: made.ground } : {}) };
  } catch {
    return undefined;
  }
}

/** The arrays of a ground after the cells, each copied into a buffer of its own (aligned for its type); undefined if they do not add up. */
function readGround(b: Buffer, at: number, head: { vpt?: unknown; base?: unknown; sizes?: Record<string, unknown> }, columns: number): { ground: MadeGround; end: number } | undefined {
  if (!Number.isInteger(head.vpt) || !Number.isInteger(head.base) || !head.sizes || typeof head.sizes !== 'object') return undefined;
  const got: Partial<Record<GroundPart, ArrayBuffer>> = {};
  let off = at;
  for (const p of GROUND_PARTS) {
    const n = head.sizes[p];
    if (n === -1 && p === 'hole') continue;
    if (!Number.isInteger(n) || (n as number) < 0 || off + (n as number) > b.length) return undefined;
    got[p] = b.buffer.slice(b.byteOffset + off, b.byteOffset + off + (n as number)) as ArrayBuffer;
    off += n as number;
  }
  const u8 = (p: GroundPart) => new Uint8Array(got[p]!);
  if ([u8('foot'), u8('floor'), u8('block')].some((a) => a.length !== columns)) return undefined;
  if (got.start!.byteLength % 4 || got.z!.byteLength % 2 || got.base!.byteLength % 2) return undefined;
  const start = new Uint32Array(got.start!);
  const levels = { start, z: new Uint16Array(got.z!), base: new Uint16Array(got.base!), block: u8('levelBlock') };
  // Every column's floors inside the arrays: a file that says otherwise is not read.
  if (start.length !== columns + 1 || start[columns] !== levels.z.length || levels.base.length !== levels.z.length || levels.block.length !== levels.z.length) return undefined;
  for (let i = 0; i < columns; i++) if (start[i]! > start[i + 1]!) return undefined;
  const hole = got.hole ? u8('hole') : undefined;
  if (hole && hole.length !== columns) return undefined;
  return { ground: { vpt: head.vpt as number, base: head.base as number, foot: u8('foot'), floor: u8('floor'), block: u8('block'), levels, ...(hole ? { hole } : {}) }, end: off };
}

/** The name of a result's file: the SHA-256 of its key. */
export const formName = (key: string): string => crypto.createHash('sha256').update(key).digest('hex');
const NAME = /^[0-9a-f]{64}$/;

/** The forms of a folder, as a cache's backing; and by name, for who only hears the name of a result (a world from its process of forms). */
export interface DiskForms extends FormBacking {
  /** Whether a result is there, without reading it (and touched, if this reader may write). */
  has(key: string): boolean;
  /** Written: whether it is there now. */
  write(key: string, result: FormResult): boolean;
  /** A result by the name of its file; undefined for a name that is not one, or a file that is not a whole result. */
  readName(name: string): FormResult | undefined;
}

/** The results in a folder, by the SHA-256 of their keys. A file read is touched, so that `pruneForms` takes the least used first. */
export function diskForms(dir: string): DiskForms {
  const fileOf = (name: string) => path.join(dir, `${name}.form`);
  const readName = (name: string): FormResult | undefined => {
    if (!NAME.test(name)) return undefined;
    const file = fileOf(name);
    let r: FormResult | undefined;
    try {
      r = decodeForm(fs.readFileSync(file));
    } catch {
      return undefined;
    }
    // Touched where this reader may write (the process of forms, the tests); a world only reads.
    if (r)
      try {
        const now = new Date();
        fs.utimesSync(file, now, now);
      } catch {
        /* only the order in which they go */
      }
    return r;
  };
  return {
    read: (key) => readName(formName(key)),
    readName,
    has(key) {
      const file = fileOf(formName(key));
      try {
        // Touched: asked again, it is of the forms in use.
        const now = new Date();
        fs.utimesSync(file, now, now);
        return true;
      } catch {
        return fs.existsSync(file);
      }
    },
    write(key, result) {
      const file = fileOf(formName(key));
      const aside = `${file}.${process.pid}.${crypto.randomBytes(4).toString('hex')}`;
      try {
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(aside, encodeForm(result));
        fs.renameSync(aside, file);
        return true;
      } catch {
        // Another writer holds the file (Windows) or the disk is full: only a miss the next time.
        fs.rmSync(aside, { force: true });
        return false;
      }
    },
  };
}

/**
 * The forms of a universe kept within bounds, once when its process of forms starts (T658): the folders of other engines go (their forms are
 * of another program), the files half written by a writer that died go, and of the rest the least recently used go until `max` bytes are
 * left. Never throws: a folder that cannot be read or emptied is left as it is.
 */
export function pruneForms(base: string, engine: string, max = FORMS_ON_DISK): void {
  try {
    for (const e of fs.readdirSync(base, { withFileTypes: true })) if (e.name !== engine) fs.rmSync(path.join(base, e.name), { recursive: true, force: true });
    const dir = path.join(base, engine);
    if (!fs.existsSync(dir)) return;
    const files: Array<{ file: string; size: number; used: number }> = [];
    let total = 0;
    for (const name of fs.readdirSync(dir)) {
      const file = path.join(dir, name);
      if (!name.endsWith('.form')) {
        fs.rmSync(file, { force: true, recursive: true });
        continue;
      }
      const st = fs.statSync(file);
      files.push({ file, size: st.size, used: st.mtimeMs });
      total += st.size;
    }
    if (total <= max) return;
    files.sort((a, b) => a.used - b.used);
    for (const f of files) {
      if (total <= max * 0.8) break;
      fs.rmSync(f.file, { force: true });
      total -= f.size;
    }
  } catch {
    /* the forms stay as they are: at worst a world makes some again */
  }
}
