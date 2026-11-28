// Why a program does not finish, under MarkovJunior's semantics (T534, A1-9; docs/design/markov-allineamento.md § 6.4, § 8).
//
// From the contract 0.11 every program runs as the original does (ADR-0278), and there not finishing is easy: a branch inside another runs
// again as long as, from its beginning, a whole pass finds something to do; a rule that writes what is already there matches at every turn
// (a `prl` looks at the whole grid every time, an `all` finds again the cells it wrote); a `path` succeeds whenever there is a way, even when
// it draws nothing. The validator and the Sculptor's checks run every program on the bench with its time counted: what they lacked was the
// reason. Two ways to give it, both pure:
//
// - `loopHints`: what the text of a compiled program says, before it runs (a rule that changes nothing or may write what is there in a
//   `prl` or an `all` without `steps`, a `path` without `steps` that nothing stops, a branch inside another that does not begin with a mark
//   only a coin gives back).
// - `StallWatch`: a run, seen from outside (it asks nothing of the run, so a watched run is the same run, ADR-0118). It counts the steps of
//   every leaf node in the second half of the run, and from there keeps a copy of the grid and a hash of it: at the end it knows whether the
//   grid still changed, stood still or came back as it was, and who took the steps. `stallReason` says it in words, with what to do.

import { AIR, type Grid3, type Node3, type NodeStep, type Rule3, type RunResult, type RunWatch } from './engine';
import { showSymbols } from './symbols';

/** What a hint is about: a rule, a `path`, a branch inside another. */
export type LoopKind = 'rule' | 'path' | 'branch';

export interface LoopHint {
  kind: LoopKind;
  node: Node3;
  /** In words, in Italian as the validator's reasons. */
  text: string;
}

type Branch = Extract<Node3, { type: 'sequence' | 'markov' }>;
type RuleNode = Extract<Node3, { type: 'one' | 'all' | 'prl' }>;

const isBranch = (n: Node3): n is Branch => n.type === 'sequence' || n.type === 'markov';
const isRuleNode = (n: Node3): n is RuleNode => n.type === 'one' || n.type === 'all' || n.type === 'prl';
const childrenOf = (n: Node3): Node3[] => (isBranch(n) || n.type === 'pieces' ? n.children : []);
/** A node that infers matches wherever its input fits and ranks them (infer.ts): its own way of ending, not read here. */
/** Whether a node says how many steps it takes (the compiler writes Infinity for none). */
const limited = (steps: number | null | undefined) => typeof steps === 'number' && steps > 0 && Number.isFinite(steps);
const infers = (n: RuleNode) => !!n.search || !!n.fields?.length || !!n.observe?.length;

// ---------------------------------------------------------------- the rules

const cellsOf = (row: string) => row.match(/\[[^\]]*\]|./g) ?? [];
const layersOf = (src: string) => src.trim().split(/\s+/).map((layer) => layer.split('/').map(cellsOf));

/** What a rule does where it matches: always changes something; may write what is there (`k*` → `kk`); never changes anything. */
export type RuleEffect = 'changes' | 'may-keep' | 'no-op';

/**
 * What a rule does where it matches, read from its text: a cell whose input is one symbol and whose output is another always changes; a
 * cell whose input may be what it writes (`*`, a union, `[..]` with it) may stay as it is; an output `*` or the same symbol keeps it.
 * `unions` are the program's. A rule that does not read as a pattern counts as one that changes.
 */
export function ruleEffect(rule: Rule3, unions: Readonly<Record<string, string>> = {}): RuleEffect {
  if (typeof rule?.in !== 'string' || typeof rule?.out !== 'string') return 'changes';
  const li = layersOf(rule.in).flat(2);
  const lo = layersOf(rule.out).flat(2);
  if (li.length !== lo.length) return 'changes';
  const expand = (cell: string): Set<string> => new Set([...(cell.startsWith('[') ? cell.slice(1, -1) : cell)].flatMap((ch) => [...(unions[ch] ?? ch)]));
  let may = false;
  for (let k = 0; k < li.length; k++) {
    const o = lo[k];
    if (o === '*') continue;
    const i = li[k];
    if (i === '*') {
      may = true;
      continue;
    }
    const set = expand(i);
    if (!set.has(o)) return 'changes';
    if (set.size > 1) may = true;
  }
  return may ? 'may-keep' : 'no-op';
}

/** The codes a cell of an input stands for: a symbol, a union, `[..]`; `*` is any (undefined). */
const codesOf = (cell: string, unions: Readonly<Record<string, string>>): Set<string> | undefined =>
  cell === '*' ? undefined : new Set([...(cell.startsWith('[') ? cell.slice(1, -1) : cell)].flatMap((ch) => [...(unions[ch] ?? ch)]));

/** The cells of a rule that always change: what their input stands for (never what they write), and what they write. */
function turns(rule: Rule3, unions: Readonly<Record<string, string>>): Array<{ from: Set<string>; to: string }> {
  const out: Array<{ from: Set<string>; to: string }> = [];
  if (typeof rule?.in !== 'string' || typeof rule?.out !== 'string') return out;
  const li = layersOf(rule.in).flat(2);
  const lo = layersOf(rule.out).flat(2);
  if (li.length !== lo.length) return out;
  for (let k = 0; k < li.length; k++) {
    const from = codesOf(li[k], unions);
    if (from && lo[k] !== '*' && !from.has(lo[k])) out.push({ from, to: lo[k] });
  }
  return out;
}

/** The symbols a rule consumes: those its input stands for, at a cell its output always turns into another. */
const consumed = (rule: Rule3, unions: Readonly<Record<string, string>>): Set<string> => new Set(turns(rule, unions).flatMap((t) => [...t.from]));


/** What a hint or a reason reads of a program: its nodes, its unions, its semantics, and the name of its empty cell (`MjxModel.background`). */
export interface Program {
  program: Node3;
  unions?: Record<string, string>;
  semantics?: 'ours' | 'mj';
  background?: string;
}

/** The empty cell's name while a hint or a reason is written (the engine writes it as the air, `.`). */
let shown: string | undefined;
const show = (s: string) => showSymbols(shown ? s.split(AIR).join(shown) : s);
const ruleText = (r: Rule3 | undefined) => (r ? `"${show(r.in)}" → "${show(r.out)}"` : '');

/** A node in a few words, for a reason: `prl "R" → "R"`, `path da "D" a "W" su "B"`, `sequence che comincia con …`. */
export function nodeWords(n: Node3): string {
  if (isRuleNode(n)) return `<${n.type}> ${ruleText(n.rules[0])}${n.rules.length > 1 ? ` (e altre ${n.rules.length - 1} regole)` : ''}`;
  if (n.type === 'path') return `<path> da "${show(n.from)}" a "${show(n.to)}" su "${show(n.on)}"`;
  if (n.type === 'conv') return `<convolution> ${ruleText(n.rules[0] as Rule3 | undefined)}`;
  if (isBranch(n)) {
    const first = firstLeaf(n);
    return `<${n.type}>${first ? ` che comincia con ${nodeWords(first)}` : ''}`;
  }
  return `<${n.type === 'shape' ? n.shape : n.type}>`;
}

/** Where a node is: `dentro <markov>`, `dentro <map>` for the nodes of a map. */
const inside = (p: Node3 | null | undefined) => (!p ? '' : ` dentro <${isBranch(p) && p.grid ? 'map' : isBranch(p) && p.gated ? 'wfc' : p.type}>`);

const firstLeaf = (n: Node3): Node3 | undefined => (isBranch(n) ? (n.children[0] ? firstLeaf(n.children[0]) : undefined) : n);

// ---------------------------------------------------------------- the tree

/** Every node with its parent, and the root. */
class Tree {
  parent = new Map<Node3, Node3 | null>();
  constructor(readonly root: Node3) {
    const visit = (n: Node3, p: Node3 | null) => {
      if (!n || typeof n !== 'object' || this.parent.has(n)) return;
      this.parent.set(n, p);
      for (const c of childrenOf(n)) visit(c, n);
    };
    visit(root, null);
  }
  /**
   * A branch the original runs again while a pass of it finds something: a `sequence` or a `markov` with a parent, not the sequence the
   * compiler makes of a map or a wfc and its nodes (a branch without a parent there, MapNode and WFCNode: their end is the run's).
   */
  repeats(n: Node3): n is Branch {
    return isBranch(n) && !n.grid && !n.gated && !!this.parent.get(n);
  }
  /** The branches around a node, the innermost first. */
  around(n: Node3): Node3[] {
    const out: Node3[] = [];
    for (let p = this.parent.get(n); p; p = this.parent.get(p)) out.push(p);
    return out;
  }
  leaves(n: Node3): Node3[] {
    const c = childrenOf(n);
    return c.length || isBranch(n) ? c.flatMap((x) => this.leaves(x)) : [n];
  }
}

/** A coin: a `prl` whose every rule fires by chance. */
const isCoin = (n: Node3) => n.type === 'prl' && n.rules.length > 0 && n.rules.every((r) => typeof r.p === 'number' && r.p > 0 && r.p < 1);

/**
 * Whether a branch inside another can stop: it begins with a rule node that consumes a mark (what its every rule turns into another), and
 * inside the branch nothing but a coin turns back into the mark what that first node wrote (the swing of the author's storeys, N → M after
 * M → N: the idiom is the coin's, § 6.3 of the study). A growth whose front moves on (it writes the mark ahead, from what was not yet grown)
 * stops by itself and is not said. `null` when the branch begins with no mark; `undefined` when what it holds cannot be told (a map, a
 * wfc, a convchain, pieces inside).
 */
function markOf(b: Branch, tree: Tree, unions: Readonly<Record<string, string>>): { mark: string[]; by?: Node3 } | undefined | null {
  const first = firstLeaf(b);
  if (!first || !isRuleNode(first) || !first.rules.length) return null;
  const sets = first.rules.map((r) => turns(r, unions));
  if (sets.some((s) => !s.length)) return null;
  const mark = new Set(sets.flatMap((s) => s.flatMap((t) => [...t.from])));
  /** What the first node writes in place of the mark. */
  const put = new Set(sets.flatMap((s) => s.map((t) => t.to)));
  const back = (from: Set<string> | undefined, to: string) => mark.has(to) && (!from || [...from].some((c) => put.has(c)));
  for (const leaf of tree.leaves(b)) {
    if (leaf === first) continue;
    let swings: boolean;
    if (isRuleNode(leaf)) swings = leaf.rules.some((r) => turns(r, unions).some((t) => back(t.from, t.to)));
    else if (leaf.type === 'conv') swings = leaf.rules.some((r) => back(codesOf(`[${r.in}]`, unions), r.out));
    else if (leaf.type === 'path') swings = back(codesOf(`[${leaf.on}]`, unions), leaf.color);
    else if (leaf.type === 'shape') swings = false;
    else return undefined;
    if (swings && !isCoin(leaf)) return { mark: [...mark], by: leaf };
  }
  return { mark: [...mark] };
}

/** Whether a node before a `path` in a markov takes away a start it reached (`<one in="DW" out="dW"/>` before a path from D). */
function stopsPath(path: Extract<Node3, { type: 'path' }>, before: Node3[], unions: Readonly<Record<string, string>>): boolean {
  const from = new Set([...path.from].flatMap((ch) => [...(unions[ch] ?? ch)]));
  return before.some((n) => isRuleNode(n) && n.rules.some((r) => [...consumed(r, unions)].some((s) => from.has(s))));
}

const ORIGINAL = 'nella semantica di MarkovJunior';
/** How a branch inside another stops: the idiom of the storeys (§ 6.3 of the study). */
const MARK_IDIOM = 'comincialo con un segno che solo una moneta rimette: <one in="M" out="N" steps="1"/> … <prl in="N" out="M" p="0.5"/> <all in="N" out="E"/>';
const REPEATS = `${'nella semantica di MarkovJunior'} un ramo dentro un altro si rifà finché, dal suo inizio, un giro intero non trova niente`;
/** What a branch's mark lacks, in words. */
const markWords = (m: { mark: string[]; by?: Node3 } | null) => (m === null ? 'non comincia con un segno' : `il suo segno "${m.mark.map(show).join('')}" lo rimette ${nodeWords(m.by!)}, non una moneta`);

/**
 * What the text of a program says of how it may not finish, under MarkovJunior's semantics (the contract's from 0.11): nothing under ours.
 * Hints, not errors: a program with one may still finish (a growth that stops by itself, a path that a later write blocks).
 */
export function loopHints(p: Program): LoopHint[] {
  if (p.semantics === 'ours' || !p.program || typeof p.program !== 'object') return [];
  shown = p.background;
  const unions = p.unions ?? {};
  const tree = new Tree(p.program);
  const hints: LoopHint[] = [];
  for (const n of tree.parent.keys()) {
    const parent = tree.parent.get(n) ?? null;
    if (isRuleNode(n) && n.type !== 'one' && !limited(n.steps) && !infers(n)) {
      const k = n.rules.findIndex((r) => ruleEffect(r, unions) !== 'changes');
      if (k >= 0) {
        const r = n.rules[k];
        hints.push({
          kind: 'rule',
          node: n,
          text:
            ruleEffect(r, unions) === 'no-op'
              ? `la regola ${ruleText(r)} della <${n.type}> non cambia niente: ${ORIGINAL} la <${n.type}> la trova a ogni giro e non finisce (toglila, o dai steps al nodo)`
              : `la regola ${ruleText(r)} della <${n.type}> può scrivere ciò che c'è già: dove lo trova, ${ORIGINAL} la <${n.type}> la trova a ogni giro e non finisce (nell'ingresso metti solo ciò che cambia, \`[..]\` coi valori diversi da ciò che scrive)`,
        });
      }
    } else if (n.type === 'path' && !limited(n.steps) && parent) {
      const siblings = childrenOf(parent);
      const stopped = parent.type === 'markov' && stopsPath(n, siblings.slice(0, siblings.indexOf(n)), unions);
      if (!stopped)
        hints.push({
          kind: 'path',
          node: n,
          text: `${nodeWords(n)} senza steps: ${ORIGINAL} riesce ogni volta che c'è una via, anche se non disegna niente (il sentiero c'è già), e chi lo chiede lo chiede per sempre (dagli steps="1", o mettilo in un <markov> dopo un nodo che tolga la partenza collegata)`,
        });
    } else if (tree.repeats(n)) {
      const m = markOf(n, tree, unions);
      if (m === undefined) continue;
      const where = inside(parent);
      if (m === null || m.by) hints.push({ kind: 'branch', node: n, text: `${nodeWords(n)}${where}: ${markWords(m)}, e ${REPEATS} (aprilo, o ${MARK_IDIOM})` });
    }
  }
  return hints;
}

// ---------------------------------------------------------------- the run, seen from outside

/** What the second half of a run did with the grid: it still changed it, left it as it was, or brought it back to a state it had. */
export type StallKind = 'grows' | 'idle' | 'loop';

/** States of the grid remembered to tell a loop: past them the watch looks only at the changes. */
const MAX_STATES = 1 << 16;

/** A hash of a cell holding a value: two of them, so a state is 64 bits. */
const mixA = (i: number, v: number) => {
  let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(v + 1, 0xc2b2ae35);
  h ^= h >>> 15;
  return Math.imul(h, 0x27d4eb2f) ^ (h >>> 13);
};
const mixB = (i: number, v: number) => {
  let h = Math.imul(i + 0x632be5ab, 0x165667b1) ^ Math.imul(v + 7, 0x9e3779b1);
  h ^= h >>> 16;
  return Math.imul(h, 0x85ebca77) ^ (h >>> 12);
};

/**
 * A watch for the validator and the Sculptor's checks (T534): from the second half of the run (half its time, or a quarter of its steps) the steps of
 * every leaf node, whether they changed the grid, and its states. A watched run is the same run: it reads the grid and the log, nothing more.
 */
export class StallWatch implements RunWatch {
  private t0 = 0;
  private n = 0;
  private shadow: Uint8Array | null = null;
  private ha = 0;
  private hb = 0;
  private states = new Set<string>();
  /** Steps of each leaf node in the second half, and how many of them changed the grid. */
  readonly steps = new Map<Node3, { steps: number; changed: number }>();
  /** Steps in the second half, those that changed the grid, and whether a state came back. */
  half = 0;
  changed = 0;
  looped = false;
  constructor(readonly program: Node3, private budget: { maxSteps: number; deadline?: number }) {}
  start(): void {
    this.t0 = Date.now();
  }
  private copy(g: Grid3): void {
    this.shadow = new Uint8Array(g.cells);
    let a = 0;
    let b = 0;
    const c = g.cells;
    for (let i = 0; i < c.length; i++)
      if (c[i]) {
        a = (a + mixA(i, c[i])) | 0;
        b = (b + mixB(i, c[i])) | 0;
      }
    this.ha = a;
    this.hb = b;
  }
  step(s: NodeStep): void {
    this.n++;
    const g = s.grid;
    if (!this.shadow) {
      const late = this.budget.deadline !== undefined && Date.now() - this.t0 >= this.budget.deadline / 2;
      // A quarter of the steps: the empty turns of a branch are steps of the run the watch does not see.
      if (this.n < this.budget.maxSteps / 4 && !late) return;
      // The grid after this step: what it wrote is not seen, and the step is not counted.
      this.copy(g);
      this.states.add(`${this.ha}:${this.hb}`);
      return;
    }
    let changed = 0;
    const shadow = this.shadow!;
    // A map, a wfc and pieces make the grid anew (`replaceGrid`), and a log may be emptied: both bump the epoch.
    const another = s.epoch !== g.epoch || shadow.length !== g.cells.length;
    if (another) {
      // Another grid, or a log emptied: the whole grid against the copy.
      const before = `${this.ha}:${this.hb}`;
      this.copy(g);
      changed = before === `${this.ha}:${this.hb}` ? 0 : 1;
    } else {
      const c = g.cells;
      const log = g.log;
      for (let k = s.from; k < log.length; k++) {
        const i = log[k];
        const v = c[i];
        const w = shadow[i];
        if (v === w) continue;
        if (w) {
          this.ha = (this.ha - mixA(i, w)) | 0;
          this.hb = (this.hb - mixB(i, w)) | 0;
        }
        if (v) {
          this.ha = (this.ha + mixA(i, v)) | 0;
          this.hb = (this.hb + mixB(i, v)) | 0;
        }
        shadow[i] = v;
        changed++;
      }
    }
    this.half++;
    const e = this.steps.get(s.node) ?? { steps: 0, changed: 0 };
    e.steps++;
    if (changed) {
      e.changed++;
      this.changed++;
      const key = `${this.ha}:${this.hb}`;
      if (this.states.has(key)) this.looped = true;
      else if (this.states.size < MAX_STATES) this.states.add(key);
    }
    this.steps.set(s.node, e);
  }
  /** What the second half did with the grid; undefined if it was not watched (the run ended, or stopped, before). */
  kind(): StallKind | undefined {
    if (!this.half) return undefined;
    return !this.changed ? 'idle' : this.looped ? 'loop' : 'grows';
  }
  /** The leaf nodes of the second half, the busiest first, with their share of its steps. */
  busiest(): Array<{ node: Node3; share: number; changed: number }> {
    return [...this.steps]
      .map(([node, e]) => ({ node, share: e.steps / this.half, changed: e.changed }))
      .sort((a, b) => b.share - a.share);
  }
}

const pct = (x: number) => `${Math.round(100 * x)}%`;

/**
 * Why a run that did not finish did not, in words (Italian, as the validator's reasons), from what the watch saw and what the text says:
 * the node that took the steps, what it did with the grid and what to do. Undefined if the run finished or the watch saw nothing of it.
 */
export function stallReason(r: Pick<RunResult, 'finished' | 'steps'>, watch: StallWatch, p: Program): string | undefined {
  if (r.finished) return undefined;
  shown = p.background;
  const kind = watch.kind();
  if (!kind) return undefined;
  const unions = p.unions ?? {};
  const tree = new Tree(p.program);
  const busy = watch.busiest();
  const top = busy[0];
  const hints = loopHints(p);
  const grid = kind === 'idle' ? 'la griglia non cambia più' : kind === 'loop' ? 'la griglia torna com’era' : 'la griglia cambia ancora';
  const share = (n: Node3) => tree.leaves(n).reduce((a, l) => a + (watch.steps.get(l)?.steps ?? 0), 0) / watch.half;
  const said = (n: Node3) => hints.find((h) => h.node === n);
  let reason: string;
  let about: Node3 | undefined;
  if (top && kind !== 'grows' && isRuleNode(top.node) && top.node.rules.some((x) => ruleEffect(x, unions) !== 'changes')) {
    // A rule node that matches without changing anything, turn after turn.
    about = top.node;
    reason = `${nodeWords(top.node)} fa ${pct(top.share)} dei passi e ${grid}: ${said(top.node)?.text ?? `una sua regola non cambia niente dove combacia, e ${ORIGINAL} la si trova a ogni giro`}`;
  } else if (top && kind !== 'grows' && top.node.type === 'path') {
    about = top.node;
    reason = `${nodeWords(top.node)} fa ${pct(top.share)} dei passi e ${grid}: ${ORIGINAL} un path riesce ogni volta che c'è una via, anche se non disegna niente (il sentiero c'è già), e chi lo chiede lo chiede per sempre (dagli steps="1", o mettilo in un <markov> dopo un nodo che tolga la partenza collegata)`;
  } else {
    // The innermost branch inside another that holds nearly all the steps: it runs again and again.
    const branch = top ? [top.node, ...tree.around(top.node)].find((n): n is Branch => tree.repeats(n) && share(n) >= 0.9) : undefined;
    if (branch) {
      about = branch;
      const who = busy.filter((b) => tree.around(b.node).includes(branch)).slice(0, 3).map((b) => `${nodeWords(b.node)} ${pct(b.share)}`);
      const parent = tree.parent.get(branch);
      const m = markOf(branch, tree, unions);
      reason = `${nodeWords(branch)}${inside(parent)} si rifà senza fine e ${grid} (i passi: ${who.join(', ')}): ${REPEATS}${m === null || m?.by ? `; qui ${markWords(m)}` : ''} (aprilo, o ${MARK_IDIOM})`;
    } else if (top) {
      about = top.node;
      reason = `${kind === 'grows' ? 'cresce ancora' : grid}: il nodo che fa i passi è ${nodeWords(top.node)} (${pct(top.share)} della seconda metà della corsa)${kind === 'grows' ? '; ogni crescita deve avere steps' : ''}`;
    } else return undefined;
  }
  // What else the text says, of other nodes: at most two more.
  const others = hints.filter((h) => h.node !== about).slice(0, 2).map((h) => h.text);
  return others.length ? `${reason}. Anche: ${others.join('; ')}` : reason;
}

/** The default budget of a model's run (`runMjx`): what a watch of the validator measures its halves against. */
export const MODEL_STEPS = 5_000_000;

/** A compiled model as the hints and the reasons read it: its program with the name of its empty cell. */
export const programOf = (m: { program: { program: Node3; unions?: Record<string, string>; semantics?: 'ours' | 'mj' }; background?: string }): Program => ({
  program: m.program.program,
  ...(m.program.unions ? { unions: m.program.unions } : {}),
  ...(m.program.semantics ? { semantics: m.program.semantics } : {}),
  ...(m.background !== undefined ? { background: m.background } : {}),
});

/** The hints of a compiled model, in words: what the lab's editor shows beside the compiler's warnings. */
export const loopWarnings = (m: Parameters<typeof programOf>[0]): string[] => loopHints(programOf(m)).map((h) => h.text);

/**
 * What the validator and the checks say of a run that did not finish: `head` (where and in how long), then the reason the watch found, or
 * `otherwise` (what they always said) if it found none.
 */
export function unfinished(head: string, r: Pick<RunResult, 'finished' | 'steps'>, watch: StallWatch, m: Parameters<typeof programOf>[0], otherwise: string): string {
  const why = stallReason(r, watch, programOf(m));
  return why ? `${head}: ${why}` : `${head} (${otherwise})`;
}
