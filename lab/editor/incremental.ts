// What the editor redoes after an edit (T519): only what changed. The run is the expensive part (the author's fort, seconds); the look
// of the voxels (the palette: colour, glass, light, hidden, a name) is the mesh's, and a node written at the end of the program goes on from
// where the run ended. Pure: the worker compiles the program on screen and the new one, asks `classifyEdit`, and redoes the mesh, takes the
// run up again (`resumeRun`), or runs it all as before (`countedRun`, which counts the draws a resumed run needs).
//
// What a run reads of a compiled model is its program with the palette's letters in their order (they are the grid's codes), never their
// look (`runKey`): two models with the same key make the same grid, voxel for voxel. A node written at the end continues the run only if
// what came before is the same (same key, the same seed) and the semantics lets it: the sequences from the root down to where it is written
// go on with their next child once the one before is done, and so does the run; so not inside a `markov` (it asks its first child again),
// nor after a wave (`wfc` may leave its nodes out), nor under the original's semantics, where a branch that is done starts again with its
// children and a map's or a wave's branch ends the run (T528), unless the node goes at the end of a root without either. The run is
// taken up with the same random generator where it was: the draws it made are counted (`CountingRandom`) and made again from the seed.

import { runOn, type Grid3, type Node3, type RunResult, type Snapshot } from '../../src/mj/engine';
import type { MjxModel } from '../../src/mj/model';
import { randomFor, type RunRandom } from '../../src/mj/random';
import { runMjx, type MjxRunOptions } from '../../src/mj/run';

/** What an edit asks of the editor: nothing new, the mesh again, the run taken up from its end, or the whole run. */
export type EditKind = 'same' | 'look' | 'append' | 'full';

export interface EditClass {
  kind: EditKind;
  /** Why not a cheaper one, in words of the editor (for the status and the tests). */
  why: string;
  /** `append`: the nodes written at the end, in order, run on the grid the run ended with. */
  tail?: Node3[];
  /** `look`, `append`: the palette's look changed (the meshes of the frames kept are out of date). */
  look?: boolean;
}

/** A run as the editor holds it: the model it ran, its seed and budget, how it ended. */
export interface RunSide {
  model: MjxModel;
  seed: number;
  /** The step budget, if the run had one of its own. */
  steps?: number;
}

/** The letters of a palette in their order: what the run reads of it (the grid's codes), not their look. */
const lettersOf = (palette: Record<string, unknown> | undefined): string[] => Object.keys(palette ?? {});

/**
 * What a run reads of a compiled model: everything but the look of its palette, whose letters stay in their order. Two models with the
 * same key make the same grid, and the same frames of their animations and actions, from the same seed.
 */
export function runKey(m: MjxModel): string {
  const clip = (c: MjxModel['actions'][number]) => ({ ...c, label: undefined, program: { ...c.program, palette: lettersOf(c.program.palette) } });
  return JSON.stringify({ program: { ...m.program, palette: lettersOf(m.program.palette) }, animations: m.animations.map(clip), actions: m.actions.map(clip) });
}

/** The look of a model's palette, which only the mesh reads: colour, glass, light, hidden, name, part, area. */
export function lookKey(m: MjxModel): string {
  return JSON.stringify(m.program.palette ?? {});
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

type Sequence = Extract<Node3, { type: 'sequence' | 'markov' }>;

/** A map or a wave alone is the sequence the compiler makes of it once it has nodes (`grid`, `gated`): written inside, they follow it. */
function asBranch(n: Node3): Sequence | undefined {
  if (n.type === 'sequence' || n.type === 'markov') return n;
  if (n.type === 'map') return { type: 'sequence', children: [n], grid: true };
  if (n.type === 'wfc') return { type: 'sequence', children: [n], gated: true };
  return undefined;
}

/** A branch without its children: the rest of what it is must be the same. */
const shell = (s: Sequence) => ({ ...s, children: undefined });

/**
 * Where `after` is `before` with nodes written at the end of a branch on the right edge of the tree (the last one, the last one of that…):
 * the branches from the root down to it and the nodes written. Undefined if it is any other change, or none.
 */
export function appendedNodes(before: Node3, after: Node3): { path: Sequence[]; tail: Node3[] } | undefined {
  const path: Sequence[] = [];
  let b: Node3 = before;
  let a: Node3 = after;
  for (;;) {
    const bs = asBranch(b);
    const as = asBranch(a);
    if (!bs || !as || !same(shell(bs), shell(as))) return undefined;
    const n = bs.children.length;
    if (as.children.length < n) return undefined;
    for (let i = 0; i < n - 1; i++) if (!same(bs.children[i], as.children[i])) return undefined;
    path.push(as);
    if (same(bs.children[n - 1], as.children[n - 1])) return as.children.length > n ? { path, tail: as.children.slice(n) } : undefined;
    // The last child changed: what is written must be inside it, and nothing after it.
    if (as.children.length !== n) return undefined;
    b = bs.children[n - 1];
    a = as.children[n - 1];
  }
}

/** Whether a node or any inside it is a map or a wave: under the original's semantics a branch that, done, ends the run (T528). */
function closesRun(n: Node3): boolean {
  if (n.type === 'map' || n.type === 'wfc') return true;
  if (n.type === 'sequence' || n.type === 'markov' || n.type === 'pieces') return n.children.some(closesRun);
  return false;
}

/**
 * What an edit asks: from the run on screen (`before`, which `finished` or not) to the new model. `same`: the run and the look are the
 * same (a comment, spaces, a colour for a letter no rule writes); `look`: only the palette's look; `append`: nodes written at the end
 * that continue the run; `full` otherwise.
 */
export function classifyEdit(before: RunSide & { finished: boolean }, after: RunSide): EditClass {
  const look = lookKey(before.model) !== lookKey(after.model);
  if (before.seed !== after.seed) return { kind: 'full', why: 'il seme è cambiato' };
  if ((before.steps ?? 0) !== (after.steps ?? 0)) return { kind: 'full', why: 'il limite dei passi è cambiato' };
  if (runKey(before.model) === runKey(after.model)) return look ? { kind: 'look', why: "solo l'aspetto della palette", look } : { kind: 'same', why: 'niente che la corsa legga' };
  const full = (why: string): EditClass => ({ kind: 'full', why });
  const b = before.model;
  const a = after.model;
  // Everything of the run but its nodes and its palette: the box, the ground, the soil, the origin, the unions, the semantics. The
  // animations and the actions run on the grid the run ends with: taken up, they run again as after a whole run.
  const rest = (m: MjxModel) => ({ ...m.program, program: undefined, palette: undefined });
  if (!same(rest(b), rest(a))) return full('è cambiato altro che il programma');
  // The letters the program had keep their codes: the new ones come after them.
  const was = lettersOf(b.program.palette);
  const now = lettersOf(a.program.palette);
  if (now.length < was.length || was.some((k, i) => now[i] !== k)) return full('le lettere della palette sono cambiate');
  const added = appendedNodes(b.program.program, a.program.program);
  if (!added) return full('il programma è cambiato prima della fine');
  if (!before.finished) return full('la corsa di prima non era finita');
  const mj = a.program.semantics === 'mj';
  for (const s of added.path) {
    if (s.type === 'markov') return full('i nodi nuovi sono dentro un markov, che ricomincia dal primo figlio');
    if (s.gated) return full('i nodi nuovi seguono una wfc, che può saltarli');
    if (mj && (s !== added.path[0] || s.grid)) return full('con la semantica di MarkovJunior un ramo finito ricomincia coi figli');
  }
  if (mj && closesRun(b.program.program)) return full('con la semantica di MarkovJunior una map o una wfc chiude la corsa');
  return { kind: 'append', why: 'nodi nuovi in fondo', tail: added.tail, look };
}

/** A generator that counts its draws: a run taken up again makes as many from the seed and goes on with the same numbers. */
export class CountingRandom implements RunRandom {
  constructor(
    private inner: RunRandom,
    public draws = 0,
  ) {}
  next(): number {
    this.draws++;
    return this.inner.next();
  }
  int(n: number): number {
    this.draws++;
    return this.inner.int(n);
  }
  seed(): number {
    this.draws++;
    return this.inner.seed();
  }
  /** A generator of its own (a wave's, a path's, a piece's) draws from itself: only its seed was a draw of the run's. */
  spawn(seed: number): RunRandom {
    return this.inner.spawn(seed);
  }
}

/**
 * The run's generator after `draws` draws: each of `next`, `int` and `seed` is one draw of the same generator, in mulberry32 as in
 * System.Random (src/mj/random.ts).
 */
export function randomAfter(semantics: MjxModel['program']['semantics'], seed: number, draws: number): CountingRandom {
  const r = randomFor(semantics, seed);
  for (let i = 0; i < draws; i++) r.next();
  return new CountingRandom(r, draws);
}

export type CountedRun = RunResult & { snapshots?: Snapshot[]; draws: number };

/** The whole run, counting its draws. */
export function countedRun(m: MjxModel, seed: number, opts: MjxRunOptions = {}): CountedRun {
  const random = new CountingRandom(randomFor(m.program.semantics, seed));
  const r = runMjx(m, seed, { ...opts, random });
  return { ...r, draws: random.draws };
}

/** The grid a run ended with, and what the editor knows of the run. */
export interface HeldRun {
  grid: Pick<Grid3, 'X' | 'Y' | 'Z' | 'cells' | 'alphabet'>;
  draws: number;
  /** The steps the run reported (those of its pieces too): what the run taken up may still make is what they leave. */
  steps: number;
  /** The step of the run's last frame (the run's own steps, not its pieces'): the frames taken up go on from it. `steps` if not said. */
  frameStep?: number;
  unused: string[];
}

/** The steps a whole run may make in the editor (`runMjx`): the run taken up has what the run before left of them. */
export const RUN_STEPS = 5_000_000;

/**
 * The run of `after` taken up where the run held ended (`classifyEdit` said `append`): the nodes written at the end run on a copy of its
 * grid, with the generator where it was. The grid is the one the whole run makes, voxel for voxel; its snapshots are those of the nodes
 * written, the first (the grid held) left out, their steps after the held ones.
 */
export function resumeRun(after: MjxModel, tail: Node3[], held: HeldRun, seed: number, opts: MjxRunOptions = {}): CountedRun {
  const g: Grid3 = { X: held.grid.X, Y: held.grid.Y, Z: held.grid.Z, cells: new Uint8Array(held.grid.cells), alphabet: [...held.grid.alphabet], log: [], epoch: 0 };
  const random = randomAfter(after.program.semantics, seed, held.draws);
  const program = { palette: after.program.palette, ...(after.program.unions ? { unions: after.program.unions } : {}), program: { type: 'sequence', children: tail } as Node3, ...(after.program.semantics ? { semantics: after.program.semantics } : {}) };
  const budget = Math.max(1, (opts.maxSteps ?? RUN_STEPS) - held.steps);
  const shots = opts.snapshots ?? 0;
  const r = runOn(g, program, seed, budget, opts.limits, { deadline: opts.deadline ?? 20_000, random, ...(shots ? { snapshots: shots } : {}), ...(opts.ceilings ? { ceilings: opts.ceilings } : {}) }) as RunResult & { snapshots?: Snapshot[] };
  const steps = held.steps + r.steps;
  // Nodes that did nothing leave only the grid held: the last frame is still the final grid, at its step.
  const at = held.frameStep ?? held.steps;
  const later = r.snapshots?.slice(1).map((s) => ({ ...s, step: s.step + at }));
  const snapshots = later && (later.length ? later : [{ X: g.X, Y: g.Y, Z: g.Z, cells: g.cells, step: at }]);
  const unused = [...new Set([...held.unused, ...(r.unused ?? [])])];
  return { ...r, grid: g, steps, unused, draws: random.draws, ...(snapshots ? { snapshots } : {}) };
}
