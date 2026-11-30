// Why the wave of a complex does not close before its first observation (T618, D3 A of T596). «Le condizioni iniziali sono contraddittorie»
// says nothing the Architect can mend: the bans of the masks (`cellMasks`) contradict each other somewhere, and the solver only knows that a
// cell emptied. The kernel looks for the bays of the massing that contradict it as the paid trial found the turret by exclusion, taking away
// the bans of one bay at a time; but a massing of the Council is often symmetric, its fault repeated in every building, so no bay alone
// mends the whole. So the search is local: around the cell that emptied first, the smallest box of bays whose bans already contradict each
// other (the bays outside free, which only widens the wave), then the bans of its bays taken away one at a time, the farther first, kept
// away where the box still contradicts (the deletion filter): what is left is a set of bays that contradict each other, none of them
// needless. Of the nearest it says where they are, their letters, the brick of the set that comes nearest to standing there with the sides it
// does not meet (its face and what the neighbour may show it, the rest of the box as it is) and the letters the set would put there; all
// within a ceiling of tries and of time. The reason goes back to the Architect with the seed (`buildComplex` with `explain`,
// `proveMassing`). The same set, masks and massing say the same, whatever the clock, unless the ceiling of time cuts the search.

import { rolesOf, type BrickSet, type Face, type Pattern } from './bricks';
import type { Masks, MassingView } from './brickfabric';
import { DX, DY, DZ, WfcSolver } from '../mj/wfc';

/** The ceilings of the search: the boxes' half side, the bays tried, the milliseconds, the bays looked at and said. */
export const WAVE_WHY = { radius: 3, tries: 400, ms: 2_500, looked: 4, said: 2 } as const;

/** A side of a bay its brick does not meet: the neighbour, its letter, the brick's face there and the faces the neighbour may show it. */
export interface WaveSide {
  d: number;
  at: [number, number, number];
  letter: string;
  mine: string;
  theirs: string[];
}

/** A bay of the contradiction, the rest of the box as it is. */
export interface WaveConflict {
  bay: [number, number, number];
  letter: string;
  /** The brick of its mask nearest to standing there (the fewest sides it does not meet), and those sides; none if `cascade`. */
  brick?: { name: string; sides: WaveSide[] };
  /** A brick of its mask meets every neighbour: the contradiction comes through it from farther away. */
  cascade: boolean;
  /** The letters of the bricks the set would put there, the rest of the box as it is. */
  fits: string[];
  /** Its own letter fits, not with what the massing asks of the bay there (a party wall, a door, a fence, the edge of the grid). */
  asked: boolean;
  /** What the massing asks there that the bricks of its letter that would fit do not have: the sides toward another building, the edge. */
  because?: { party: Array<[number, number, number]>; edge: boolean };
}

export interface WaveWhy {
  /** The cell that emptied first, and its letter. */
  first?: { bay: [number, number, number]; letter: string };
  /** The bays that contradict each other, the nearest to the first emptied first. */
  bays: Array<{ bay: [number, number, number]; letter: string }>;
  /** What the nearest of them contradict (at most `WAVE_WHY.said`, those with a brick that says it first). */
  conflicts: WaveConflict[];
  /** Bays tried; whether the search ended within its ceilings. */
  tries: number;
  complete: boolean;
}

/** The face of the neighbour in direction d that meets the bay's face d. */
const OPPOSITE_FACE = [2, 3, 0, 1, 5, 4];

/** A face of the set as the Architect reads it. */
export function faceWords(f: Face): string {
  const at = (h: number) => (h > 0 ? ` a quota ${h}` : '');
  switch (f.k) {
    case 'A':
      return 'aria';
    case 'W':
      return 'muro';
    case 'R':
      return 'parapetto';
    case 'P':
      return `${f.io === 'i' ? 'passaggio interno' : 'passaggio aperto'}${at(f.h)}`;
    case 'D':
      return `porta${at(f.h)}`;
    case 'L':
      return 'il seguito del tassello';
    case 'needs':
      return 'un soffitto da coprire';
    case 'open':
      return 'aperto in cima';
    case 'F':
      return 'solaio';
    case 'O':
      return 'nessun pavimento';
  }
}

const distinct = (words: Iterable<string>, n = 4): string[] => {
  const out = [...new Set(words)].sort();
  return out.length > n ? [...out.slice(0, n), '…'] : out;
};

/** A box of bays of the grid and a wave on it: the masks' bans of the bays said, the others free. */
class Box {
  readonly X: number;
  readonly Y: number;
  readonly Z: number;
  readonly cells: number;
  readonly solver: WfcSolver;
  constructor(
    readonly set: BrickSet,
    readonly masks: Masks,
    readonly grid: { X: number; Y: number },
    readonly o: [number, number, number],
    size: [number, number, number],
  ) {
    [this.X, this.Y, this.Z] = size;
    this.cells = this.X * this.Y * this.Z;
    this.solver = new WfcSolver({ MX: this.X, MY: this.Y, MZ: this.Z, weights: set.weights, propagator: set.propagator, periodic: false, shannon: false });
    this.solver.mark();
  }
  /** Every cell of the box. */
  all(): Set<number> {
    return new Set(Array.from({ length: this.cells }, (_, i) => i));
  }
  /** The bay of the grid of a cell of the box. */
  bay(i: number): [number, number, number] {
    return [this.o[0] + (i % this.X), this.o[1] + (Math.floor(i / this.X) % this.Y), this.o[2] + Math.floor(i / (this.X * this.Y))];
  }
  /** The mask of a cell of the box. */
  mask(i: number): Uint8Array {
    const [x, y, z] = this.bay(i);
    return this.masks.at[x + y * this.grid.X + z * this.grid.X * this.grid.Y];
  }
  /** The masks' bans of `on`, propagated: whether the wave lives (`whole` propagates to the end, else it stops at the first cell emptied). */
  lives(on: ReadonlySet<number>, until: number, now: () => number, whole = false): boolean | 'late' {
    const { solver } = this;
    const P = this.set.patterns.length;
    solver.rewind();
    for (const i of on) {
      const mask = this.mask(i);
      for (let t = 0; t < P; t++) if (!mask[t] && solver.allows(i, t)) solver.ban(i, t);
    }
    return solver.propagate(until, now, !whole);
  }
}

/**
 * The bays that contradict the wave of `set` on the massing `m` with its masks, or undefined if the bans do not contradict each other
 * (the wave fails later, if at all). `tries` and `ms` bound the search (`WAVE_WHY`).
 */
export function waveWhy(set: BrickSet, masks: Masks, m: Pick<MassingView, 'X' | 'Y' | 'Z' | 'letter' | 'building'>, o: { tries?: number; ms?: number; now?: () => number } = {}): WaveWhy | undefined {
  const { X, Y, Z } = m;
  const now = o.now ?? (() => performance.now());
  const until = now() + (o.ms ?? WAVE_WHY.ms);
  const ceiling = o.tries ?? WAVE_WHY.tries;
  const whole = new Box(set, masks, m, [0, 0, 0], [X, Y, Z]);
  const base = whole.lives(whole.all(), until, now);
  if (base === true) return undefined;
  const out: WaveWhy = { bays: [], conflicts: [], tries: 0, complete: false };
  if (base === 'late') return out;
  const f = whole.solver.firstDead;
  if (f < 0) return out;
  const [fx, fy, fz] = whole.bay(f);
  out.first = { bay: [fx, fy, fz], letter: m.letter(fx, fy, fz) };
  // The smallest box around it whose bans contradict each other.
  let box: Box | undefined;
  for (let r = 1; r <= WAVE_WHY.radius && !box; r++) {
    const lo: [number, number, number] = [Math.max(0, fx - r), Math.max(0, fy - r), Math.max(0, fz - r)];
    const hi = [Math.min(X - 1, fx + r), Math.min(Y - 1, fy + r), Math.min(Z - 1, fz + r)];
    const b = new Box(set, masks, m, lo, [hi[0] - lo[0] + 1, hi[1] - lo[1] + 1, hi[2] - lo[2] + 1]);
    out.tries++;
    const r1 = b.lives(b.all(), until, now);
    if (r1 === 'late') return out;
    if (!r1) box = b;
  }
  if (!box) return out;
  // The deletion filter: the bans of the bays away, the farther first, a block at a time and the block halved where the box would live
  // without it, down to one bay; what is kept is needed (fewer bans only widen the wave, so a bay needed once stays needed).
  const b = box;
  const dist = (i: number) => {
    const [x, y, z] = b.bay(i);
    return Math.abs(x - fx) + Math.abs(y - fy) + Math.abs(z - fz);
  };
  const order = [...b.all()].sort((p, q) => dist(q) - dist(p) || p - q);
  const on = new Set(order);
  let cut = false;
  const drop = (block: readonly number[]): void => {
    if (cut || !block.length) return;
    if (out.tries >= ceiling || now() > until) {
      cut = true;
      return;
    }
    for (const i of block) on.delete(i);
    out.tries++;
    const r = b.lives(on, until, now);
    if (r === false) return;
    for (const i of block) on.add(i);
    if (r === 'late') {
      cut = true;
      return;
    }
    if (block.length === 1) return;
    const h = Math.ceil(block.length / 2);
    drop(block.slice(0, h));
    drop(block.slice(h));
  };
  drop(order);
  out.complete = !cut;
  const left = [...on].sort((p, q) => dist(p) - dist(q) || p - q);
  out.bays = left.map((i) => {
    const bay = b.bay(i);
    return { bay, letter: m.letter(...bay) };
  });
  const looked = left.slice(0, WAVE_WHY.looked).map((c) => conflictAt(b, on, c, m, until, now));
  out.conflicts = [...looked.filter((c) => c.brick), ...looked.filter((c) => !c.brick)].slice(0, WAVE_WHY.said);
  return out;
}

/**
 * What a bay of the contradiction contradicts: the wave of the box with the bans of every other bay (of the contradiction alone, if the box
 * holds another), not its own; then, of the bricks its mask allows, the one nearest to standing there and the sides it does not meet.
 */
function conflictAt(b: Box, on: ReadonlySet<number>, c: number, m: Pick<MassingView, 'X' | 'Y' | 'Z' | 'letter' | 'building'>, until: number, now: () => number): WaveConflict {
  const { set, solver } = b;
  const P = set.patterns;
  const bay = b.bay(c);
  const letter = m.letter(...bay);
  const mask = b.mask(c);
  // The analysis has a second of its own past the search's ceiling (the box is small; rule 7, never without an end).
  const late = Math.max(until, now()) + 1000;
  const around = b.all();
  around.delete(c);
  let r = b.lives(around, late, now, true);
  if (r === false) {
    const others = new Set(on);
    others.delete(c);
    r = b.lives(others, late, now, true);
  }
  if (r !== true) return { bay, letter, cascade: true, fits: [], asked: false };
  const cx = c % b.X, cy = Math.floor(c / b.X) % b.Y, cz = Math.floor(c / (b.X * b.Y));
  const near: Array<{ d: number; j: number }> = [];
  for (let d = 0; d < 6; d++) {
    const nx = cx + DX[d], ny = cy + DY[d], nz = cz + DZ[d];
    if (nx >= 0 && ny >= 0 && nz >= 0 && nx < b.X && ny < b.Y && nz < b.Z) near.push({ d, j: nx + ny * b.X + nz * b.X * b.Y });
  }
  // Of every pattern its mask allows, the sides whose neighbour, as the box leaves it, it does not meet.
  let best: { p: Pattern; failing: typeof near } | undefined;
  let cascade = false;
  for (const p of P) {
    if (!mask[p.index]) continue;
    const failing = near.filter(({ d, j }) => !set.propagator[d][p.index].some((t2) => solver.allows(j, t2)));
    if (!failing.length) cascade = true;
    else if (!best || failing.length < best.failing.length || (failing.length === best.failing.length && p.weight > best.p.weight)) best = { p, failing };
  }
  // What the neighbour may show: the seams of its bricks of more bays meet only their own, never this bay's brick, so they are not said.
  const theirs = (j: number, d: number) => {
    const faces = P.filter((q) => solver.allows(j, q.index)).map((q) => q.faces[OPPOSITE_FACE[d]]);
    const open = faces.filter((f) => f.k !== 'L');
    return open.length ? distinct(open.map(faceWords)) : faces.length ? ['il seguito di un altro tassello'] : [];
  };
  const fits = new Set<string>();
  let kept = false;
  for (const p of P) {
    if (!solver.allows(c, p.index)) continue;
    for (const ch of rolesOf(p)) fits.add(ch);
    if (mask[p.index]) kept = true;
  }
  const found = !cascade ? best : undefined;
  const brick = found
    ? {
        name: found.p.brick.name,
        sides: found.failing.map(({ d, j }): WaveSide => {
          const at = b.bay(j);
          return { d, at, letter: m.letter(...at), mine: faceWords(found.p.faces[d]), theirs: theirs(j, d) };
        }),
      }
    : undefined;
  const asked = !kept && fits.has(letter);
  return { bay, letter, ...(brick ? { brick } : {}), cascade: cascade || kept, fits: [...fits].sort(), asked, ...(asked ? { because: askedOf(P.filter((p) => solver.allows(c, p.index) && rolesOf(p).includes(letter)), bay, m) } : {}) };
}

/**
 * What the massing asks of a bay that the bricks of its letter that would fit there do not have (`cellMasks`): a passage toward a bay of
 * another building (the party wall), a brick of more bays hanging out of the grid.
 */
function askedOf(fit: readonly Pattern[], [x, y, z]: [number, number, number], m: Pick<MassingView, 'X' | 'Y' | 'Z' | 'building'>): { party: Array<[number, number, number]>; edge: boolean } {
  const party = new Set<number>();
  let edge = false;
  const b = m.building(x, y);
  for (const p of fit) {
    for (let d = 0; d < 4; d++) {
      const nb = m.building(x + DX[d], y + DY[d]);
      if (b >= 0 && nb >= 0 && nb !== b && (p.faces[d].k === 'P' || p.faces[d].k === 'D')) party.add(d);
    }
    const [sx, sy, sz] = p.brick.size;
    if (sx * sy * sz > 1) {
      const [TX, TY] = p.t % 2 ? [sy, sx] : [sx, sy];
      const [cx, cy, cz] = p.cell;
      if (x - cx < 0 || y - cy < 0 || z - cz < 0 || x - cx + TX > m.X || y - cy + TY > m.Y || z - cz + sz > m.Z) edge = true;
    }
  }
  return { party: [...party].sort().map((d) => [x + DX[d], y + DY[d], z]), edge };
}

/** The search in a line for the Architect (what follows «le condizioni iniziali sono contraddittorie»). */
export function waveWhyText(w: WaveWhy): string {
  const bay = (b: readonly number[], L: string) => `${b.join(',')} \`${L}\``;
  if (!w.bays.length) return w.first ? `l'onda si svuota per prima nel vano ${bay(w.first.bay, w.first.letter)}` : "l'onda si svuota prima di cominciare";
  const list = w.bays.slice(0, 6).map((v) => bay(v.bay, v.letter)).join(', ') + (w.bays.length > 6 ? ', …' : '');
  const head = w.bays.length === 1 ? `il vano ${list} non sta con ciò che ha attorno` : `${w.bays.length} vani non si accordano fra loro (${list})`;
  const said = w.conflicts
    .map((c) => {
      const parts: string[] = [];
      if (c.brick) {
        const sides = c.brick.sides.slice(0, 2).map((s) => `${s.mine} verso ${bay(s.at, s.letter)}, dove il vicino ha ${s.theirs.join('/') || 'nulla'}`);
        parts.push(`in ${bay(c.bay, c.letter)} il tassello «${c.brick.name}» ha ${sides.join(' e ')}`);
      }
      if (!c.cascade) {
        const at = c.bay.join(',');
        if (c.asked) {
          const party = c.because?.party ?? [];
          const what = [
            ...(party.length ? [`un passaggio verso ${party.map((v) => v.join(',')).join(' e ')}, che è di un altro edificio (fra due edifici c'è sempre muro)`] : []),
            ...(c.because?.edge ? ['un tassello di più vani che esce dalla griglia'] : []),
          ];
          parts.push(`\`${c.letter}\` in ${at} ci starebbe solo con ${what.length ? what.join(', o ') : 'meno di ciò che la massa gli chiede lì (le porte, il recinto)'}`);
        }
        else if (!c.fits.length) parts.push(`in ${at} il set non mette nulla`);
        else if (c.fits.length <= 8) parts.push(`in ${at} il set metterebbe ${c.fits.map((ch) => `\`${ch}\``).join(' ')}`);
      }
      return parts.join(', ');
    })
    .filter(Boolean);
  return `${head}${said.length ? `: ${said.join('; ')}` : ''}${w.complete ? '' : ' (ricerca interrotta)'}`;
}
