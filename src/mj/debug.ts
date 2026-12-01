// The debugger of a MarkovJunior program (T520, ADR-0308): the run the editor makes, a step at a time, as a debugger walks code. The run
// is the engine's own (`RunCursor`, the run of `run` cut in pieces), watched: same random numbers, same grid. What the debugger knows is
// plain data (`DebugState`), for the editor and for whoever reads it after (the assistant of T521):
//   - every node of the program in the order of the XML (`#n`, as the trace counts them), with the line it is written on (the compiler's
//     `sources`) and what it has done so far: steps, cells, rules applied, «letter → letter», where; the steps of a node with `steps`
//     against its limit; a markov or a sequence with the steps made inside it and how many times the run came in;
//   - the last step: which node made it, the nodes above it (the chain from the root), the cells it changed;
//   - on request, where the rules of a rule node match on the grid of now, and what it would replace if it went now (`one` 1 of 26,
//     `prl p=0.5` 13 of 26, `all` at most 26 of 26).
// A step of the debugger is a node that acts: under the original's semantics a turn may pass without one (a branch that ends gives the turn
// back), and such turns are walked through. The step number is the run's (the frames of the generation count the same).

import { countMatches, RunCursor, type Grid3, type GridLimits, type Node3, type NodeStep, type Vec3 } from './engine';
import { compileMjx, sourceLine, type MjxFiles, type MjxModel, type NodeSource } from './model';
import { MJX_LIMITS } from './run';
import { showSymbols, symbolName } from './symbols';
import { nodeName, type Box } from './trace';

/** What a node of the program has done so far, and where it is written. */
export interface DebugNode {
  /** Position in the program, in the order of the XML, from 1. */
  id: number;
  parent?: number;
  depth: number;
  type: Node3['type'];
  /** One line for it, as the trace writes it. */
  name: string;
  /** The line lit in the program (an imported node: the line of its `<import>`), and the last line of its element there. */
  line: number;
  end: number;
  /** An imported node: its file and its line there. */
  file?: string;
  fileLine?: number;
  /** The line of each of its rules (in the program itself). */
  rules?: number[];
  /** Its `steps`, if it says one. */
  limit?: number;
  /** Inside `<pieces>`: run a piece at a time, not seen one by one (the pieces node says what they did). */
  inPieces?: boolean;
  /** A leaf: the steps it made; a markov or a sequence: the steps made inside it. */
  runs: number;
  /** Cells changed, counted once per step. */
  cells: number;
  /** The step of its first and of its last action; 0 before the first. */
  first: number;
  last: number;
  /** Applications per rule so far. */
  fired?: number[];
  /** «from→to» in the letters of the program → cells. */
  changes: Record<string, number>;
  box?: Box;
  /** Its steps since it last started again, at its last action: what `steps` counts. */
  count?: number;
  /** Times a stretch of its steps began: a step of it after one of another node (a container: after one outside it). */
  entries: number;
  /** What it found out on its own (a search's trajectory). */
  note?: string;
}

/** The last step: who made it and what it changed. */
export interface DebugStep {
  step: number;
  node: number;
  cells: number;
  box?: Box;
  changes: Record<string, number>;
  /** The rules of the node applied in this step (their index). */
  rules: number[];
}

/** Why the debugger stopped. */
export type DebugStop = 'start' | 'step' | 'node' | 'steps' | 'breakpoint' | 'end' | 'budget' | 'pause';

export interface DebugState {
  seed: number;
  /** The grid now (a map changes it). */
  size: Vec3;
  /** The run's steps so far (the frames' count). */
  step: number;
  /** Actions of nodes so far. */
  actions: number;
  /** The run is over: nothing more will act. */
  over: boolean;
  /** Over and ended by itself (not out of steps). */
  finished: boolean;
  why: DebugStop;
  /** The node of the last step, and the chain from the root down to it. */
  current?: number;
  chain: number[];
  last?: DebugStep;
  nodes: DebugNode[];
  /** The breakpoints the last goal had (lines). */
  breakpoints: number[];
  /** The semantics of the run: what a match is depends on it. */
  semantics: 'ours' | 'mj';
}

/** Where a rule node matches now and what it would do if it went now. */
export interface DebugMatches {
  node: number;
  /** The step the grid is at. */
  step: number;
  /** Per rule: where its input fits; where it would change something. */
  fits: number[];
  changes: number[];
  /** What the node chooses from (the original's semantics: `fits`; ours: `changes`). */
  matches: number;
  perRule: number[];
  /** Replacements expected if it went now: `one` 1, `prl` the sum of the chances, `all` at most every match. */
  expected: number;
  /** `all`: the matches that overlap are skipped, so `expected` is a ceiling. */
  ceiling: boolean;
  /** It has made the steps it may until it starts again: it would not act. */
  spent: boolean;
}

/** Where the debugger goes: a number of actions, until another node acts, until a breakpoint (lines of the program). */
export type DebugGoal = { kind: 'step'; n: number } | { kind: 'node' } | { kind: 'break'; lines: readonly number[] };

export interface DebuggerOptions {
  size?: Vec3;
  files?: MjxFiles;
  /** The run's step budget, the editor's if not said. */
  maxSteps?: number;
  limits?: GridLimits;
}

/** The editor's budget (`runMjx`). */
export const DEBUG_STEPS = 5_000_000;

const widen = (b: Box | undefined, x: number, y: number, z: number): Box => {
  if (!b) return { x0: x, x1: x, y0: y, y1: y, z0: z, z1: z };
  if (x < b.x0) b.x0 = x;
  if (x > b.x1) b.x1 = x;
  if (y < b.y0) b.y0 = y;
  if (y > b.y1) b.y1 = y;
  if (z < b.z0) b.z0 = z;
  if (z > b.z1) b.z1 = z;
  return b;
};
const join = (a: Box | undefined, b: Box | undefined): Box | undefined =>
  a && b ? { x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1), z0: Math.min(a.z0, b.z0), z1: Math.max(a.z1, b.z1) } : (a ?? b) && { ...(a ?? b)! };

const isRuleNode = (n: Node3): n is Extract<Node3, { type: 'one' | 'all' | 'prl' }> => n.type === 'one' || n.type === 'all' || n.type === 'prl';

/** A letter as the program writes it: the empty cell is the first of its `values` (the engine holds it as «.»). */
const letterOf = (ch: string, background: string) => (ch === '.' ? symbolName(background) : symbolName(ch));

/**
 * One line for a node, in the letters of the program: a rule node with its first rule (the top layer first, as written), the others as
 * the trace names them.
 */
function debugName(node: Node3, background: string): string {
  if (!isRuleNode(node)) return nodeName(node);
  const written = (s: string) => [...showSymbols(s.split(' ').reverse().join(' '))].map((c) => (c === '.' ? symbolName(background) : c)).join('');
  const short = (s: string) => (s.length > 40 ? `${s.slice(0, 39)}…` : s);
  const r = node.rules[0];
  return `${node.type} ${short(written(r.in))} → ${short(written(r.out))}${node.rules.length > 1 ? ` (+${node.rules.length - 1})` : ''}${node.steps !== undefined && Number.isFinite(node.steps) ? ` steps=${node.steps}` : ''}`;
}

/** A breakpoint resolved: a node (a container: when the run comes into it), or a rule of a rule node (when it is applied). */
interface Target {
  id: number;
  rule?: number;
}

/**
 * A program's run, a step at a time. Build it from the text of the editor (`fromXml`) or from a model compiled with its sources; then
 * `advance` towards a goal, `state` for what it knows, `matches` for a rule node on the grid of now.
 */
export class MjDebugger {
  readonly model: MjxModel;
  readonly seed: number;
  private readonly cursor: RunCursor;
  private readonly list: DebugNode[] = [];
  private readonly byNode = new Map<Node3, DebugNode>();
  private readonly nodeOf = new Map<number, Node3>();
  private readonly chains = new Map<number, number[]>();
  private shadow = new Uint8Array(0);
  private shadowX = 0;
  private shadowY = 0;
  private actions = 0;
  private current?: number;
  private chain: number[] = [];
  private last?: DebugStep;
  private why: DebugStop = 'start';
  /** The goal under way and what is left of it. */
  private goal?: { goal: DebugGoal; left: number; from?: number; targets: Target[]; hit: boolean };
  private breakpoints: number[] = [];
  private matchCache = new Map<number, DebugMatches>();
  private matchStep = -1;

  constructor(model: MjxModel, seed: number, opts: DebuggerOptions = {}) {
    if (!model.sources) throw new Error('il debugger vuole il modello compilato con le sue fonti (compileMjx(…, { sources: true }))');
    this.model = model;
    this.seed = seed;
    this.listNodes(model.program.program, model.sources);
    this.cursor = new RunCursor(model.program, seed, opts.maxSteps ?? DEBUG_STEPS, opts.limits ?? MJX_LIMITS, {
      watch: { start: (g) => this.started(g), step: (s) => this.stepped(s) },
    });
  }

  /** The debugger of the editor's text: compiled with its sources (throws Mj3Error with the line, as the compiler does). */
  static fromXml(xml: string, seed: number, opts: DebuggerOptions = {}): MjDebugger {
    return new MjDebugger(compileMjx(xml, { ...(opts.size ? { size: opts.size } : {}), ...(opts.files ? { files: opts.files } : {}), sources: true }), seed, opts);
  }

  /** The grid of now (the run's own: read it, do not write it). */
  get grid(): Grid3 {
    return this.cursor.grid;
  }

  get over(): boolean {
    return this.cursor.over;
  }

  private listNodes(root: Node3, sources: Map<Node3, NodeSource>): void {
    const visit = (node: Node3, depth: number, parent: DebugNode | undefined, inPieces: boolean) => {
      const src = sources.get(node);
      const id = this.list.length + 1;
      const own = src && src.file === undefined;
      const d: DebugNode = {
        id,
        ...(parent ? { parent: parent.id } : {}),
        depth,
        type: node.type,
        name: debugName(node, this.model.background),
        line: src ? sourceLine(src) : (parent?.line ?? 1),
        end: src ? (own ? src.end : sourceLine(src)) : (parent?.end ?? 1),
        ...(src?.file !== undefined ? { file: src.file, fileLine: src.line } : {}),
        ...(own && src.rules ? { rules: src.rules } : {}),
        ...('steps' in node && typeof node.steps === 'number' && Number.isFinite(node.steps) ? { limit: node.steps } : {}),
        ...(inPieces ? { inPieces: true } : {}),
        runs: 0,
        cells: 0,
        first: 0,
        last: 0,
        ...(isRuleNode(node) || node.type === 'conv' ? { fired: node.rules.map(() => 0) } : {}),
        changes: {},
        entries: 0,
      };
      this.list.push(d);
      this.byNode.set(node, d);
      this.nodeOf.set(id, node);
      this.chains.set(id, [...(parent ? this.chains.get(parent.id)! : []), id]);
      if (node.type === 'sequence' || node.type === 'markov' || node.type === 'pieces') for (const c of node.children) visit(c, depth + 1, d, inPieces || node.type === 'pieces');
    };
    visit(root, 0, undefined, false);
  }

  private started(g: Grid3): void {
    this.shadow = new Uint8Array(g.cells);
    this.shadowX = g.X;
    this.shadowY = g.Y;
  }

  private stepped(s: NodeStep): void {
    const n = this.byNode.get(s.node);
    if (!n) return;
    const g = s.grid;
    const step = this.cursor.turns + 1;
    let cells = 0;
    let box: Box | undefined;
    const changes: Record<string, number> = {};
    const shadow = this.shadow;
    const bg = this.model.background;
    const see = (idx: number) => {
      const was = shadow[idx], now = g.cells[idx];
      if (was === now) return;
      shadow[idx] = now;
      cells++;
      const key = `${letterOf(g.alphabet[was], bg)}→${letterOf(g.alphabet[now], bg)}`;
      changes[key] = (changes[key] ?? 0) + 1;
      box = widen(box, idx % g.X, Math.floor(idx / g.X) % g.Y, Math.floor(idx / (g.X * g.Y)));
    };
    if (g.X !== this.shadowX || g.Y !== this.shadowY || g.cells.length !== shadow.length) {
      // A map: another grid. What changed is the whole of it.
      this.started(g);
      for (const c of g.cells) if (c) cells++;
      box = { x0: 0, x1: g.X - 1, y0: 0, y1: g.Y - 1, z0: 0, z1: g.Z - 1 };
    } else if (g.epoch !== s.epoch) for (let i = 0; i < g.cells.length; i++) see(i);
    else for (let l = s.from; l < g.log.length; l++) see(g.log[l]);

    const before = n.fired ? [...n.fired] : [];
    const rules: number[] = [];
    if (n.fired) {
      s.fired.forEach((f, i) => {
        if (f > (before[i] ?? 0)) rules.push(i);
      });
      n.fired = [...s.fired];
    }
    if (s.count !== undefined) n.count = s.count;
    if (s.note) n.note = s.note;
    const chain = this.chains.get(n.id)!;
    const prev = new Set(this.chain);
    for (const id of chain) {
      const d = this.list[id - 1];
      if (!d.runs) d.first = step;
      d.runs++;
      d.last = step;
      d.cells += cells;
      d.box = join(d.box, box);
      if (id === n.id ? this.current !== n.id : !prev.has(id)) d.entries++;
      for (const [k, v] of Object.entries(changes)) d.changes[k] = (d.changes[k] ?? 0) + v;
    }
    this.actions++;
    const enteredFrom = this.chain;
    this.current = n.id;
    this.chain = chain;
    this.last = { step, node: n.id, cells, ...(box ? { box: { ...box } } : {}), changes, rules };
    const goal = this.goal;
    if (!goal || goal.hit) return;
    if (goal.goal.kind === 'step') goal.hit = --goal.left <= 0;
    else if (goal.goal.kind === 'node') goal.hit = goal.from === undefined || goal.from !== n.id;
    else {
      const entered = new Set(enteredFrom);
      goal.hit = goal.targets.some((t) => {
        if (t.rule !== undefined) return t.id === n.id && rules.includes(t.rule);
        if (t.id === n.id) return true;
        return chain.includes(t.id) && !entered.has(t.id);
      });
    }
  }

  /** The lines a breakpoint may stand on: those a node or a rule is written on. */
  breakable(): Set<number> {
    const out = new Set<number>();
    for (const n of this.list) {
      if (n.inPieces) continue;
      out.add(n.line);
      for (const r of n.rules ?? []) out.add(r);
    }
    return out;
  }

  /** What a breakpoint on a line stops at: the deepest node written there (a rule line, that rule). */
  private targetsOf(lines: readonly number[]): Target[] {
    const out: Target[] = [];
    for (const line of lines) {
      const at = this.nodesAt(line)[0];
      if (!at || at.inPieces) continue;
      const rule = at.line !== line ? (at.rules ?? []).indexOf(line) : -1;
      if (at.line !== line && rule < 0) continue;
      out.push(rule >= 0 ? { id: at.id, rule } : { id: at.id });
    }
    return out;
  }

  /** The nodes whose element holds the line, the deepest first (an imported node only on the line of its `<import>`). */
  nodesAt(line: number): DebugNode[] {
    return this.list.filter((n) => n.line <= line && line <= n.end).sort((a, b) => b.depth - a.depth || b.id - a.id);
  }

  /**
   * Goes towards `goal` for at most `turns` turns of the run: true when the goal is reached or the run is over (`state().why` says
   * which), false if there is more to go (the same goal again goes on from there). A goal is a new one when it is another object.
   */
  advance(goal: DebugGoal, turns = Infinity): boolean {
    if (!this.goal || this.goal.goal !== goal) {
      this.goal = {
        goal,
        left: goal.kind === 'step' ? Math.max(1, Math.floor(goal.n)) : 0,
        ...(this.current !== undefined ? { from: this.current } : {}),
        targets: goal.kind === 'break' ? this.targetsOf(goal.lines) : [],
        hit: false,
      };
      this.breakpoints = goal.kind === 'break' ? [...goal.lines] : this.breakpoints;
    }
    const g = this.goal;
    if (this.cursor.over) {
      this.why = 'end';
      this.goal = undefined;
      return true;
    }
    this.cursor.advance(turns, () => g.hit);
    if (g.hit) {
      this.why = goal.kind === 'break' ? 'breakpoint' : goal.kind === 'node' ? 'node' : goal.n === 1 ? 'step' : 'steps';
      this.goal = undefined;
      return true;
    }
    if (this.cursor.over) {
      this.why = this.cursor.result().finished ? 'end' : 'budget';
      this.goal = undefined;
      return true;
    }
    return false;
  }

  /** Stopped from outside (the editor's «Pausa») between two pieces of a goal. */
  pause(): void {
    this.goal = undefined;
    this.why = 'pause';
  }

  /** What the debugger knows now, as plain data. */
  state(): DebugState {
    const g = this.cursor.grid;
    const over = this.cursor.over;
    return {
      seed: this.seed,
      size: [g.X, g.Y, g.Z],
      step: this.cursor.turns,
      actions: this.actions,
      over,
      finished: over && this.cursor.result().finished,
      why: this.why,
      ...(this.current !== undefined ? { current: this.current } : {}),
      chain: [...this.chain],
      ...(this.last ? { last: { ...this.last, changes: { ...this.last.changes }, rules: [...this.last.rules] } } : {}),
      nodes: this.list.map((n) => ({ ...n, changes: { ...n.changes }, ...(n.fired ? { fired: [...n.fired] } : {}), ...(n.box ? { box: { ...n.box } } : {}) })),
      breakpoints: [...this.breakpoints],
      semantics: this.model.program.semantics === 'ours' ? 'ours' : 'mj',
    };
  }

  /** Where the rules of rule node `id` match on the grid of now; undefined for another kind of node. */
  matches(id: number): DebugMatches | undefined {
    const node = this.nodeOf.get(id);
    const d = this.list[id - 1];
    if (!node || !d || !isRuleNode(node)) return undefined;
    const step = this.cursor.turns;
    if (this.matchStep !== step || this.actions !== this.matchActions) {
      this.matchCache.clear();
      this.matchStep = step;
      this.matchActions = this.actions;
    }
    const kept = this.matchCache.get(id);
    if (kept) return kept;
    const m = countMatches(this.cursor.grid, this.model.program, node);
    const perRule = m.inputOnly ? m.fits : m.changes;
    const matches = perRule.reduce((s, v) => s + v, 0);
    const mj = this.model.program.semantics !== 'ours';
    const chance = (p: number | undefined) => (typeof p === 'number' && Number.isFinite(p) ? (mj ? Math.max(0, Math.min(1, p)) : p > 0 ? Math.min(1, p) : 1) : 1);
    const expected = node.type === 'one' ? (matches > 0 ? 1 : 0) : node.type === 'all' ? matches : node.rules.reduce((s, r, i) => s + perRule[i] * chance(r.p), 0);
    const out: DebugMatches = {
      node: id,
      step,
      fits: m.fits,
      changes: m.changes,
      matches,
      perRule,
      expected,
      ceiling: node.type === 'all',
      spent: d.limit !== undefined && (d.count ?? 0) >= d.limit,
    };
    this.matchCache.set(id, out);
    return out;
  }
  private matchActions = -1;
}

// ---------------------------------------------------------------- words

const span = (a: number, b: number) => (a === b ? `${a}` : `${a}-${b}`);
const showBox = (b: Box) => `x${span(b.x0, b.x1)} y${span(b.y0, b.y1)} z${span(b.z0, b.z1)}`;
const num = (n: number) => (Number.isInteger(n) ? n.toLocaleString('it') : n.toLocaleString('it', { maximumFractionDigits: 1 }));

function changesText(changes: Record<string, number>, most = 4): string {
  const list = Object.entries(changes).sort((a, b) => b[1] - a[1]);
  return `${list.slice(0, most).map(([k, v]) => `${k} ${num(v)}`).join(', ')}${list.length > most ? `, +${list.length - most}` : ''}`;
}

/** «1 su 26», «13 su 26», «al più 26 su 26»: what a rule node would replace if it went now. */
export function estimateText(m: DebugMatches): string {
  if (!m.matches) return 'nessuna corrispondenza: ora non agirebbe';
  const what = `${m.ceiling ? 'al più ' : ''}${num(Math.round(m.expected * 10) / 10)} su ${num(m.matches)}`;
  return `${what}${m.spent ? ' (ma ha già fatto i suoi passi: non agisce finché non riparte)' : ''}`;
}

/**
 * The lines the editor shows over a node (T520): what it is, what it has done so far, and, for a rule node with its matches counted,
 * how many times it matches now and what it would replace. `rule`, a rule's line under the mouse: that rule's numbers first.
 */
export function nodeTip(state: DebugState, id: number, m?: DebugMatches, rule?: number): string[] {
  const n = state.nodes[id - 1];
  if (!n) return [];
  const out = [`#${n.id} ${n.name}${n.file ? ` (da ${n.file}.xml, riga ${n.fileLine})` : ''}`];
  if (n.inPieces) return [...out, 'dentro <pieces>: gira un pezzo alla volta, i suoi passi sono quelli del nodo pieces'];
  const container = n.type === 'sequence' || n.type === 'markov';
  if (state.current === n.id) out.push(`▶ ha fatto l'ultimo passo (${state.step})`);
  else if (state.chain.includes(n.id)) out.push(`▶ l'ultimo passo è dentro di lui (#${state.current})`);
  if (!n.runs) out.push(state.over ? 'non ha mai agito' : 'non ha ancora agito');
  else if (container) {
    const kids = state.nodes.filter((k) => k.parent === n.id && k.runs);
    out.push(`${num(n.runs)} passi dentro (${span(n.first, n.last)}), entrato ${num(n.entries)} ${n.entries === 1 ? 'volta' : 'volte'}, ${num(n.cells)} celle`);
    if (n.type === 'markov') out.push(`giri del markov: ${num(n.runs)}${kids.length ? ` · ${kids.map((k) => `#${k.id} ×${num(k.runs)}`).join(' · ')}` : ''}`);
    else if (kids.length) out.push(`figli: ${kids.map((k) => `#${k.id} ×${num(k.runs)}`).join(' · ')}`);
  } else {
    out.push(`ha agito ${num(n.runs)} ${n.runs === 1 ? 'volta' : 'volte'} (passi ${span(n.first, n.last)}${n.entries > 1 ? `, in ${num(n.entries)} tratti` : ''}), ${num(n.cells)} celle${n.box ? ` in ${showBox(n.box)}` : ''}`);
    if (Object.keys(n.changes).length) out.push(changesText(n.changes));
  }
  if (n.limit !== undefined) out.push(`steps=${n.limit}: ${num(n.count ?? 0)} su ${n.limit} dall'ultima ripartenza${(n.count ?? 0) >= n.limit ? ' (esauriti)' : ''}`);
  if (n.fired && n.fired.length > 1) out.push(`regole applicate: ${n.fired.map((f, i) => `${i === rule ? '▸' : ''}r${i + 1} ×${num(f)}`).join(' · ')}`);
  else if (n.fired && n.fired.length === 1 && n.type === 'conv') out.push(`regola applicata ×${num(n.fired[0])}`);
  if (n.note) out.push(n.note);
  if (m) {
    const which = m.perRule.length > 1 ? ` (${m.perRule.map((v, i) => `${i === rule ? '▸' : ''}r${i + 1} ${num(v)}`).join(' · ')})` : '';
    out.push(`ora corrisponde ${num(m.matches)} ${m.matches === 1 ? 'volta' : 'volte'}${which}`);
    const fits = m.fits.reduce((s, v) => s + v, 0);
    const changes = m.changes.reduce((s, v) => s + v, 0);
    if (fits !== changes) out.push(state.semantics === 'mj' ? `(${num(changes)} di queste cambierebbero qualcosa)` : `(l'ingresso sta in ${num(fits)} posti, ${num(changes)} cambierebbero qualcosa)`);
    out.push(`se agisse ora: ${estimateText(m)}`);
  }
  return out;
}

/** One line for the status of the debugger: the step, who made it, why it stopped. */
export function stateLine(state: DebugState): string {
  const why: Record<DebugStop, string> = {
    start: 'pronto, prima del primo passo',
    step: 'un passo',
    steps: 'passi fatti',
    node: 'al nodo seguente',
    breakpoint: "punto d'interruzione",
    end: 'la corsa è finita',
    budget: 'tetto dei passi',
    pause: 'in pausa',
  };
  const n = state.current !== undefined ? state.nodes[state.current - 1] : undefined;
  return `passo ${num(state.step)}${n ? ` · #${n.id} ${n.type} (riga ${n.line})` : ''}${state.last ? ` · ${num(state.last.cells)} celle` : ''} · ${why[state.why]}`;
}

// ---------------------------------------------------------------- the state for a reader (T628)

/** A node as a reader of the state needs it (T628): where it is written and, if it has acted, what it did; nothing empty. */
export interface CompactNode {
  id: number;
  line: number;
  name: string;
  runs?: number;
  cells?: number;
  first?: number;
  last?: number;
  changes?: Record<string, number>;
  fired?: number[];
  limit?: number;
  count?: number;
  note?: string;
}

/** The debugger's state cut for the assistant (T628, study T521 § 5): half the whole one, nothing a model reads lost. */
export interface CompactState {
  seed: number;
  size: Vec3;
  step: number;
  actions: number;
  over: boolean;
  finished: boolean;
  why: DebugStop;
  current?: number;
  chain: number[];
  last?: DebugStep;
  nodes: CompactNode[];
  breakpoints?: number[];
  semantics: 'ours' | 'mj';
  matches?: DebugMatches;
}

/** The bytes of a compact state's JSON, by default: the ceiling of the assistant's route (`ASSISTANT_LIMITS.state`). */
export const COMPACT_STATE_BYTES = 64 * 1024;

const jsonBytes = (v: unknown): number => new TextEncoder().encode(JSON.stringify(v)).length;

/** The most frequent changes of a node, at most `most` of them. */
const topChanges = (c: Record<string, number>, most: number): Record<string, number> => Object.fromEntries(Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, most));

/**
 * The state with what a model needs (T628, `compact` of the study's script): every node with its line and its name, and only for those
 * that have acted their numbers (runs, cells, first and last step, changes, rules applied, `steps` and its count); no depth, end, box,
 * entries nor empty fields; `matches`, if given, beside it. Within `maxBytes` of JSON: past it, first the nodes that never acted go
 * (those of the chain and of the breakpoints stay), then each node keeps its four most frequent changes, then the nodes acted longest
 * ago go, the chain last.
 */
export function compactState(s: DebugState, opts: { matches?: DebugMatches; maxBytes?: number } = {}): CompactState {
  const most = opts.maxBytes ?? COMPACT_STATE_BYTES;
  const node = (n: DebugNode): CompactNode => {
    if (!n.runs) return { id: n.id, line: n.line, name: n.name, ...(n.limit !== undefined ? { limit: n.limit } : {}) };
    const fired = n.fired && n.fired.some((f) => f > 0) ? { fired: [...n.fired] } : {};
    return {
      id: n.id,
      line: n.line,
      name: n.name,
      runs: n.runs,
      cells: n.cells,
      first: n.first,
      last: n.last,
      ...(Object.keys(n.changes).length ? { changes: { ...n.changes } } : {}),
      ...fired,
      ...(n.limit !== undefined ? { limit: n.limit, count: n.count ?? 0 } : {}),
      ...(n.note ? { note: n.note } : {}),
    };
  };
  const out: CompactState = {
    seed: s.seed,
    size: [...s.size] as Vec3,
    step: s.step,
    actions: s.actions,
    over: s.over,
    finished: s.finished,
    why: s.why,
    ...(s.current !== undefined ? { current: s.current } : {}),
    chain: [...s.chain],
    ...(s.last ? { last: { ...s.last, changes: { ...s.last.changes }, rules: [...s.last.rules] } } : {}),
    nodes: s.nodes.map(node),
    ...(s.breakpoints.length ? { breakpoints: [...s.breakpoints] } : {}),
    semantics: s.semantics,
    ...(opts.matches ? { matches: { ...opts.matches, fits: [...opts.matches.fits], changes: [...opts.matches.changes], perRule: [...opts.matches.perRule] } } : {}),
  };
  if (jsonBytes(out) <= most) return out;
  // The nodes the reader is shown anyway: the chain of the last step and the lines of the breakpoints.
  const kept = new Set(out.chain);
  const lines = new Set(out.breakpoints ?? []);
  out.nodes = out.nodes.filter((n) => n.runs || kept.has(n.id) || lines.has(n.line));
  if (jsonBytes(out) <= most) return out;
  for (const n of out.nodes) if (n.changes) n.changes = topChanges(n.changes, 4);
  if (out.last) out.last.changes = topChanges(out.last.changes, 4);
  if (jsonBytes(out) <= most) return out;
  // The nodes acted most lately first, the chain before all: as many as fit, in the order of the program.
  const order = [...out.nodes].sort((a, b) => Number(kept.has(b.id)) - Number(kept.has(a.id)) || (b.last ?? 0) - (a.last ?? 0));
  let low = 0, high = order.length;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    const ids = new Set(order.slice(0, mid).map((n) => n.id));
    if (jsonBytes({ ...out, nodes: out.nodes.filter((n) => ids.has(n.id)) }) <= most) low = mid;
    else high = mid - 1;
  }
  const ids = new Set(order.slice(0, low).map((n) => n.id));
  out.nodes = out.nodes.filter((n) => ids.has(n.id));
  // Names cut short, the last resort of a state whose chain alone is too long.
  if (jsonBytes(out) > most) for (const n of out.nodes) n.name = n.name.slice(0, 40);
  return out;
}
