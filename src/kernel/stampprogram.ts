// The shapes a program draws (T780, ADR-0446). A stamp written as a grid of letters (stamps.ts) has its box: it stands whole where the box fits, and
// not at all beside a river or a street. A shape with a `program` follows the land of its place: a MarkovJunior program of `world.stamps` writes a
// letter a role on the sheet of the place, the environment says with its `codes` which terrain each role is. The dungeon and the lair of the seed
// are two (before, two procedures of the kernel: `dungeonPattern`, `lairPattern`, kept for the places drawn with them).
//
// The kernel prepares the sheet (sheet.ts), a cell a tile: what is not the stamp's is `H` (the border, what is held there, a building and the
// tile around it, the void, the land past a cliff or past a river), a water it may cover is `L`, its land the empty cell, the first of the
// program's values. The program leaves the letters of the roles (`STAMP_PROGRAM_LETTERS`), or marks of its own: a cell left as it was found, or
// with a mark, stays the ground it was; what it writes on an `H` is not taken.
//
// Then the kernel proves the drawing (rule 10): it has a way in from its land, and all one walks in it is reached from there. If not, the next
// seed; after `SHEET_LIMITS.tries` of them, no drawing. Pure: a drawing is of the land, of the program and of the seed, never of the clock.

import type { Node3 } from '../mj/engine';
import { compileMjx } from '../mj/model';
import { STEP } from './network';
import { hash32, type Rng } from './rng';
import { ENDLESS, letterAt, newSheet, put, runSheet, SHEET_LIMITS, sheetProgramErrors } from './sheet';
import type { StampCodes, StampCut } from './stamps';

type StampRole = keyof StampCodes;

/** The letters the kernel prepares on the sheet of a stamp: a tile that is not its own, a water it may cover. */
export const STAMP_SHEET = 'HL';

/** The letter of each role in a program: those of the grids (`STAMP_LETTERS`), but the water, `L`: the values of a program are letters. */
export const STAMP_PROGRAM_LETTERS: Readonly<Record<StampRole, string>> = { wall: 'W', floor: 'F', door: 'D', water: 'L', bridge: 'B', ground: 'G', road: 'R', rock: 'K', fence: 'X', pier: 'P', reef: 'E' };
const ROLE_OF: Readonly<Record<string, StampRole>> = Object.fromEntries(Object.entries(STAMP_PROGRAM_LETTERS).map(([role, l]) => [l, role as StampRole]));

/** The roles one walks. */
const WALKED: ReadonlySet<StampRole> = new Set<StampRole>(['ground', 'road', 'bridge', 'door', 'pier', 'floor']);
/** The roles a drawing builds or digs: its box is theirs (the rock around them is what it is dug in). */
const BUILT: ReadonlySet<StampRole> = new Set<StampRole>(['wall', 'floor', 'door', 'fence']);

/** How far apart, in levels, the highest and the lowest tile of the land of a drawing may be in a world with cliffs (`onTerrace` allows a stamp of 12 tiles or more the same). */
const LAND_SPAN = 8;

/** The ceilings of a shape with a program (rule 2): its lines, the characters of one (the text whole within `SHEET_LIMITS.program`), the steps of a run (those of the seed take 20 to 85: what a place may wait for one is this). */
export const STAMP_PROGRAM_LIMITS = { lines: 120, line: 400, steps: 500, kept: 256 } as const;
/** What a program is made of: rules and their order, ways and automata, all on the tiles of the sheet. Nothing that reads files, infers, scales the grid or makes waves. */
const NODES: ReadonlySet<Node3['type']> = new Set<Node3['type']>(['one', 'all', 'prl', 'sequence', 'markov', 'path', 'conv']);

/** What a shape with a program says (`StampDef`). */
export interface StampProgram {
  program: readonly string[];
  dug?: true;
  least?: readonly [number, number];
}

/** A tile on the land of a stamp: not its own, its land, a water it may cover. */
const HELD = 0, LAND = 1, WET = 2;

/**
 * The land of a place a stamp may draw on, a digit a tile (`HELD`, `LAND`, `WET`): the largest piece in one, inside the border, of the tiles
 * nothing holds (`fixed`, what other stamps took, the piers), of a code of `on` where it is said, neither a building of the program nor beside
 * one, never the void; in a world with cliffs on one terrace: within a step of the tiles beside it, `LAND_SPAN` from the lowest to the highest.
 */
export function stampLand(cells: readonly string[], w: number, h: number, fixed: ReadonlySet<number> | undefined, on: string | undefined, cut: StampCut | undefined): Uint8Array {
  const free = new Uint8Array(w * h);
  const near = [1, -1, w, -w];
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, c = cells[i];
      if (fixed?.has(i) || cut?.claimed?.has(i) || cut?.piers?.has(i) || (on && !on.includes(c)) || cut?.ground?.none?.includes(c)) continue;
      if (cut?.built && (cut.built.includes(c) || near.some((d) => cut.built!.includes(cells[i + d])))) continue;
      free[i] = cut?.ground?.swum.includes(c) ? WET : LAND;
    }
  const levels = cut?.levels;
  /** The largest piece of what is free (its land counted, never its water) within `[lo, lo + LAND_SPAN]`; the first found among equals. */
  const largest = (from: Uint8Array, lo?: number): { cells: number[]; land: number } => {
    let best: { cells: number[]; land: number } = { cells: [], land: 0 };
    const ok = (i: number) => from[i] !== HELD && (lo === undefined || (levels![i] >= lo && levels![i] <= lo + LAND_SPAN));
    const seen = new Uint8Array(w * h);
    for (let s = 0; s < w * h; s++) {
      if (seen[s] || !ok(s)) continue;
      const piece = [s];
      seen[s] = 1;
      let land = 0;
      for (let k = 0; k < piece.length; k++) {
        const i = piece[k];
        if (from[i] === LAND) land++;
        for (const d of near) {
          const n = i + d;
          if (seen[n] || !ok(n) || (levels && Math.abs(levels[n] - levels[i]) > STEP)) continue;
          seen[n] = 1;
          piece.push(n);
        }
      }
      if (land > best.land) best = { cells: piece, land };
    }
    return best;
  };
  const only = (piece: readonly number[]): Uint8Array => {
    const out = new Uint8Array(w * h);
    for (const i of piece) out[i] = free[i];
    return out;
  };
  if (!levels) return only(largest(free).cells);
  let lowest = Infinity, highest = -Infinity;
  for (let i = 0; i < w * h; i++) if (free[i]) (lowest = Math.min(lowest, levels[i]), highest = Math.max(highest, levels[i]));
  let best: { cells: number[]; land: number } = { cells: [], land: 0 };
  for (let lo = lowest; lo <= highest; lo++) {
    const piece = largest(free, lo);
    if (piece.land > best.land) best = piece;
    if (lo + LAND_SPAN >= highest) break;
  }
  // Two tiles of a terrace beside each other and more than a step apart (joined the long way round): both stay the cliff they are.
  const terrace = only(best.cells);
  const cliff = best.cells.filter((i) => near.some((d) => terrace[i + d] && Math.abs(levels[i + d] - levels[i]) > STEP));
  for (const i of cliff) terrace[i] = HELD;
  return cliff.length ? only(largest(terrace).cells) : terrace;
}

/** What a program drew on the land of a place. */
export interface StampDrawing {
  /** The role of each tile it draws, by its index in the place. */
  roles: ReadonlyMap<number, StampRole>;
  /** The tiles one walks of it. */
  walked: readonly number[];
  /** Those of them inside it: neither a door nor beside the land it left. */
  halls: readonly number[];
  /** The tiles of its land its ways in open onto. */
  fronts: readonly number[];
  /** The box, in tiles, of what it builds and digs. */
  box: readonly [number, number];
}

/** What a run left, read and proved (rule 10), or why it does not hold. */
function readDrawing(at: (i: number) => string, before: (i: number) => string, land: Uint8Array, w: number, h: number): StampDrawing | string {
  const roles = new Map<number, StampRole>();
  for (let i = 0; i < w * h; i++) {
    if (land[i] === HELD) continue;
    const letter = at(i);
    if (letter === before(i)) continue;
    const role = Object.hasOwn(ROLE_OF, letter) ? ROLE_OF[letter] : undefined;
    if (role) roles.set(i, role);
  }
  if (!roles.size) return 'non disegna niente';
  const walks = (i: number) => {
    const role = roles.get(i);
    return role !== undefined && WALKED.has(role);
  };
  // The land it left: what is its own, dry, and it did not draw on. A held tile is never a way in: what is beyond is not the stamp's to say.
  const open = (i: number) => land[i] === LAND && !roles.has(i);
  const near = [1, -1, w, -w];
  const walked = [...roles.keys()].filter(walks);
  const fronts = new Set<number>();
  const ways = walked.filter((i) => {
    const out = near.map((d) => i + d).filter(open);
    for (const n of out) fronts.add(n);
    return out.length > 0;
  });
  if (!ways.length) return walked.length ? 'nessun ingresso dalla terra del luogo' : 'niente di ciò che disegna si cammina';
  const reached = new Set(ways);
  const queue = [...ways];
  for (let k = 0; k < queue.length; k++)
    for (const d of near) {
      const n = queue[k] + d;
      if (!reached.has(n) && walks(n)) (reached.add(n), queue.push(n));
    }
  if (reached.size < walked.length) return `${walked.length - reached.size} caselle che si camminano non si raggiungono dall'ingresso`;
  const way = new Set(ways);
  const halls = walked.filter((i) => !way.has(i) && roles.get(i) !== 'door');
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (const i of [...[...roles.keys()].filter((c) => BUILT.has(roles.get(c)!)), ...halls]) {
    const x = i % w, y = (i - x) / w;
    x0 = Math.min(x0, x), y0 = Math.min(y0, y), x1 = Math.max(x1, x), y1 = Math.max(y1, y);
  }
  return { roles, walked, halls, fronts: [...fronts], box: [Math.max(0, x1 - x0 + 1), Math.max(0, y1 - y0 + 1)] };
}

/** The last drawings made (`STAMP_PROGRAM_LIMITS.kept`): a place is laid out several times while it is composed, always on the same land with the same seed. */
const kept = new Map<string, StampDrawing | string>();
/** The programs met, by their text: a short name for the keys of `kept`. */
const names = new Map<string, number>();
function nameOf(xml: string): number {
  let n = names.get(xml);
  if (n === undefined) {
    if (names.size >= STAMP_PROGRAM_LIMITS.kept) (names.clear(), kept.clear());
    names.set(xml, (n = names.size));
  }
  return n;
}

/**
 * What a program draws on a land at a seed: of its tries (`SHEET_LIMITS.tries` seeds) the first that holds and whose box has at least `least`,
 * else, of those that hold, the one of the largest box (a narrow land gives a smaller dungeon, never none for that). Why none holds, otherwise.
 */
export function drawProgram(def: StampProgram, land: Uint8Array, w: number, h: number, seed: number): StampDrawing | string {
  const xml = def.program.join('\n');
  const key = `${nameOf(xml)}|${w},${h}|${seed}|${def.least ?? ''}|${land.join('')}`;
  const known = kept.get(key);
  if (known !== undefined) return known;
  let best: StampDrawing | undefined;
  let why = '';
  for (let k = 0; k < SHEET_LIMITS.tries; k++) {
    const sheet = newSheet(STAMP_SHEET, { x0: 1, y0: 1, x1: w - 2, y1: h - 2 });
    const before = (i: number): string => (land[i] === LAND ? '.' : land[i] === WET ? 'L' : 'H');
    for (let i = 0; i < w * h; i++) if (land[i] !== LAND) put(sheet, i % w, Math.floor(i / w), 0, before(i));
    const failed = runSheet(sheet, xml, hash32(seed, k, 7801), { steps: STAMP_PROGRAM_LIMITS.steps });
    // The first value of a program is the empty cell, whatever it calls it: `letterAt` says it `.`.
    const got = failed ?? readDrawing((i) => letterAt(sheet, i % w, Math.floor(i / w), 0), before, land, w, h);
    if (typeof got === 'string') {
      why ||= got;
      if (failed === ENDLESS) break;
      continue;
    }
    if (!best || got.box[0] * got.box[1] > best.box[0] * best.box[1]) best = got;
    if (!def.least || (got.box[0] >= def.least[0] && got.box[1] >= def.least[1])) {
      best = got;
      break;
    }
  }
  const out = best ?? why;
  if (kept.size >= STAMP_PROGRAM_LIMITS.kept) kept.delete(kept.keys().next().value!);
  kept.set(key, out);
  return out;
}

/**
 * Stamps a shape with a program on the land of a place (in place): one draw of the layout's generator, whatever it takes to draw. What it draws and
 * the tiles before its ways in are taken (`StampCut.claimed`); the layout joins its ways in first (`fronts`) and cuts no path through it (`drawn`);
 * of a shape dug in the rock (`dug`) what one walks is no lot of a building, and its halls are where the plan's things go inside. A door stands in
 * a wall: where what the environment calls its walls is none (a mine, whose walls are the bare rock), a door is a gap of the floor, not a lintel in
 * the air.
 */
export function drawStamp(cells: string[], w: number, h: number, fixed: ReadonlySet<number> | undefined, def: StampProgram, codes: StampCodes, rng: Rng, on?: string, cut?: StampCut): boolean {
  const seed = rng.seed();
  if (w < 3 || h < 3 || w > SHEET_LIMITS.side || h > SHEET_LIMITS.side) return false;
  const d = drawProgram(def, stampLand(cells, w, h, fixed, on, cut), w, h, seed);
  if (typeof d === 'string') return false;
  const bare = !!cut?.built && !cut.built.includes(codes.wall);
  for (const [i, role] of d.roles) {
    const code = codes[bare && role === 'door' ? 'floor' : role];
    if (code) cells[i] = code;
    cut?.claimed?.add(i);
    cut?.drawn?.add(i);
  }
  for (const i of d.fronts) {
    cut?.fronts?.add(i);
    for (const n of [i, i + 1, i - 1, i + w, i - w]) cut?.claimed?.add(n);
  }
  if (def.dug) {
    for (const i of d.walked) cut?.dug?.add(i);
    for (const i of d.halls) cut?.halls?.add(i);
  }
  return true;
}

/** The side of the places a program is tried on, and the two of them: all its land; the sea on one half. */
const TRIAL = 18;
const TRIALS: readonly Uint8Array[] = [() => LAND, (y: number) => (y < TRIAL / 2 ? WET : LAND)].map((at) => Uint8Array.from({ length: TRIAL * TRIAL }, (_, i) => {
  const x = i % TRIAL, y = (i - x) / TRIAL;
  return x === 0 || y === 0 || x === TRIAL - 1 || y === TRIAL - 1 ? HELD : at(y);
}));

/**
 * Why these are no fields of a shape with a program (rule 2): lines of a program that compiles, of the nodes and within the ceilings of a stamp, which
 * tried on a place all its own, or on a shore, draws something that holds. What it draws elsewhere the kernel proves at every place.
 */
export function stampProgramErrors(raw: Record<string, unknown>, at: string): string[] {
  const L = STAMP_PROGRAM_LIMITS;
  const p = raw.program;
  if (!Array.isArray(p) || !p.length || p.length > L.lines || !p.every((l) => typeof l === 'string' && l.length <= L.line)) return [`${at}.program: da 1 a ${L.lines} righe di un programma MarkovJunior, di al più ${L.line} caratteri`];
  const xml = p.join('\n');
  const errs = sheetProgramErrors(xml, [], STAMP_SHEET, `${at}.program`);
  if (!errs.length) {
    const foreign = new Set<string>();
    const walk = (n: Node3): void => {
      if (!NODES.has(n.type)) return void foreign.add(n.type);
      if ('children' in n) for (const c of n.children) walk(c);
      if ((n.type === 'one' || n.type === 'all' || n.type === 'prl') && (n.fields?.length || n.observe?.length || n.search)) foreign.add('field, observe, search');
    };
    walk(compileMjx(xml, { size: [5, 5, 1], semantics: 'mj' }).program.program);
    if (foreign.size) errs.push(`${at}.program: non serve ${[...foreign].join(', ')}: solo regole (one, all, prl), il loro ordine (sequence, markov), path e convolution`);
  }
  if (!errs.length) {
    const why = TRIALS.map((land) => drawProgram({ program: p as string[] }, land, TRIAL, TRIAL, 1)).map((d) => (typeof d === 'string' ? d : ''));
    if (why.every(Boolean)) errs.push(`${at}.program: su un luogo tutto libero ${why[0]}`);
  }
  if (raw.dug !== undefined && raw.dug !== true) errs.push(`${at}.dug: true, o niente`);
  if (raw.least !== undefined && !(Array.isArray(raw.least) && raw.least.length === 2 && raw.least.every((n) => Number.isInteger(n) && n >= 1 && n <= 16))) errs.push(`${at}.least: [larghezza, altezza] in caselle, da 1 a 16`);
  return errs;
}
