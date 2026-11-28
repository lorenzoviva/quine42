// The programs of the contract 0.10 in 0.11 (T533, A1-8, ADR-0278; docs/design/markov-allineamento.md § 6.2): from 0.11 every program
// runs under MarkovJunior's semantics (the switch of T526 on), and a program of before is rewritten so that it keeps, where it can, what
// it meant under ours. Nothing here gives the grid of before: the random numbers are the original's, and so is the order of the matches.
// What is kept is the sense, piece by piece, each rewrite exact under ours (the program rewritten runs under ours as before, voxel for voxel):
//
// - `d="2"` (ours skipped such a node or rule, the original runs it): the node or the rule goes.
// - A `sequence` inside a sequence, a map, a wfc, pieces or a clip (ours ran its children once, in order; the original repeats it until a
//   whole pass finds nothing): its children take its place, with its `symmetry` where they have none of their own.
// - The nodes after a `map` or a `wfc` in the same sequence (ours ran them on the new grid; in the original the run ends with the map's
//   nodes): they go inside it, at the end, with the symmetry they had.
// - A rule that writes what is already there (ours matched only where a rule changes something; the original where its input matches, so
//   an `all` or a `prl` that can write a cell as it is never finishes): a rule that never changes anything goes (and the node left
//   without rules); one whose writing cells may already hold what it writes takes, in the input, only what it changes: `k*` → `kk` becomes
//   `k[…]` with every value of the grid but `k`; with more such cells the rule is split, one rule per cell.
// - `p` on the rules of a `one` (ours weighed the choice by it, the original does not read it): weights that differ become copies of the
//   rules (a rule of weight 3 written three times: the original's uniform choice weighs the same), as small integers within a few per cent;
//   equal weights go. The author asked for the rare rules in nodes apart (T500, answer 4): copies keep them rare and interleaved, as they
//   were, and the original reads them as they are (ADR-0278).
// - `p` at 0 or below on a `prl` (ours read it as 1, the original never applies): it goes.
// - A `convolution` without `steps` (ours stopped at 200) or over 30 (ours stopped at 30): the steps it made.
// - A `path` without `steps` in a sequence (ours succeeded only when it drew something; the original's path succeeds whenever there is a
//   way, and a sequence would ask it forever): `steps="1"`, one path.
//
// What is not rewritten is said (`left`): a `markov` with a branch inside (the loops: the author's fort, the seed's circuit; by hand), a
// map or a wfc inside a markov, a path without steps inside a markov, a rule whose values cannot be told. Pure and idempotent: a program
// of 0.11 comes back as it is; what does not read as XML comes back as it is.

import { symbolTokens } from './symbols';

export type PortKind =
  | 'd2'
  | 'sequence'
  | 'moved'
  | 'no-op'
  | 'narrowed'
  | 'split'
  | 'weights'
  | 'p-dropped'
  | 'p-zero'
  | 'convolution'
  | 'path'
  | 'cycle'
  | 'map-in-markov'
  | 'path-in-markov'
  | 'loose'
  | 'unread';

export interface PortNote {
  kind: PortKind;
  /** The line of the element in the program as it was given (1 the first). */
  line: number;
  /** In words, for the master and the report. */
  what: string;
}

export interface Ported {
  xml: string;
  /** What was rewritten. */
  done: PortNote[];
  /** What was left as it was, and why: a cycle to rewrite by hand, a rule whose values cannot be told. */
  left: PortNote[];
}

/** The files a program reads (`models/<name>.xml` of what it imports), when the caller has them. */
export type PortFiles = Readonly<Record<string, string>>;

// --- the text, element by element, with where everything is --------------------------------------------------------------------------

interface Attr {
  name: string;
  value: string;
  /** Where the attribute starts (its name) and ends (after the closing quote). */
  start: number;
  end: number;
}

interface El {
  name: string;
  attrs: Attr[];
  start: number;
  /** After the `>` of the opening tag. */
  openEnd: number;
  /** The `<` of the closing tag (`openEnd` for an element that closes itself). */
  closeStart: number;
  end: number;
  self: boolean;
  children: El[];
  parent: El | null;
  line: number;
}

const OPEN = /<([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/y;
const ATTR = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

class Unread extends Error {}

/** Every top-level element of a program, with its children; throws Unread on what is not XML. */
function elementsOf(src: string): El[] {
  const roots: El[] = [];
  const stack: El[] = [];
  let i = 0;
  let line = 1;
  const to = (j: number) => {
    for (let k = i; k < j; k++) if (src.charCodeAt(k) === 10) line++;
    i = j;
  };
  while (i < src.length) {
    const lt = src.indexOf('<', i);
    if (lt < 0) break;
    to(lt);
    if (src.startsWith('<!--', i)) {
      const end = src.indexOf('-->', i + 4);
      if (end < 0) throw new Unread('commento non chiuso');
      to(end + 3);
      continue;
    }
    if (src.startsWith('<?', i) || src.startsWith('<!', i)) {
      const end = src.indexOf('>', i);
      if (end < 0) throw new Unread('dichiarazione non chiusa');
      to(end + 1);
      continue;
    }
    if (src.startsWith('</', i)) {
      const m = /^<\/\s*([\w:.-]+)\s*>/.exec(src.slice(i, i + 80));
      const open = stack.pop();
      if (!m || !open || open.name !== m[1]) throw new Unread('chiusura che non torna');
      open.closeStart = i;
      open.end = i + m[0].length;
      to(open.end);
      continue;
    }
    OPEN.lastIndex = i;
    const m = OPEN.exec(src);
    if (!m) throw new Unread('tag non valido');
    const parent = stack[stack.length - 1] ?? null;
    const el: El = { name: m[1], attrs: [], start: i, openEnd: i + m[0].length, closeStart: i + m[0].length, end: i + m[0].length, self: m[3] === '/', children: [], parent, line };
    const base = i + 1 + m[1].length;
    for (const a of m[2].matchAll(ATTR)) el.attrs.push({ name: a[1], value: a[2] ?? a[3] ?? '', start: base + a.index!, end: base + a.index! + a[0].length });
    (parent ? parent.children : roots).push(el);
    if (!el.self) stack.push(el);
    to(el.openEnd);
  }
  if (stack.length) throw new Unread(`<${stack[stack.length - 1].name}> non chiuso`);
  return roots;
}

const attrOf = (el: El, name: string): string | undefined => el.attrs.find((a) => a.name === name)?.value;

interface Edit {
  start: number;
  end: number;
  text: string;
}

/** The edits applied, the last first; two that overlap are a bug of the caller. */
function applyEdits(src: string, edits: Edit[]): string {
  const sorted = [...edits].sort((a, b) => b.start - a.start || b.end - a.end);
  let out = src;
  let limit = Infinity;
  for (const e of sorted) {
    if (e.end > limit) throw new Error('port: edits that overlap');
    out = out.slice(0, e.start) + e.text + out.slice(e.end);
    limit = e.start;
  }
  return out;
}

const lineStart = (src: string, i: number) => src.lastIndexOf('\n', i - 1) + 1;

/** The spaces before an element on its line, when only spaces are there. */
function indentOf(src: string, el: El): string | undefined {
  const before = src.slice(lineStart(src, el.start), el.start);
  return /^[ \t]*$/.test(before) ? before : undefined;
}

/** The element's text with its whole lines, when it is alone on them (comments included where they stand on the lines). */
function blockOf(src: string, el: El): { start: number; end: number } {
  const s = lineStart(src, el.start);
  const tail = /^[ \t]*(\r?\n|$)/.exec(src.slice(el.end));
  if (/^[ \t]*$/.test(src.slice(s, el.start)) && tail) return { start: s, end: el.end + tail[0].length };
  return { start: el.start, end: el.end };
}

/** An attribute set: its value replaced, or written after the last one. */
function setAttr(el: El, name: string, value: string): Edit {
  const a = el.attrs.find((x) => x.name === name);
  if (a) return { start: a.start, end: a.end, text: `${name}="${value}"` };
  const at = el.attrs.length ? el.attrs[el.attrs.length - 1].end : el.start + 1 + el.name.length;
  return { start: at, end: at, text: ` ${name}="${value}"` };
}

/** An attribute removed, with the spaces before it. */
function dropAttr(src: string, el: El, name: string): Edit | undefined {
  const a = el.attrs.find((x) => x.name === name);
  if (!a) return undefined;
  let s = a.start;
  while (s > 0 && /[ \t\r\n]/.test(src[s - 1])) s--;
  return { start: s, end: a.end, text: '' };
}

/** Lines indented from `from` to `to`: the first line's spaces and those of the last, empty, line go. */
function reindent(text: string, from: string, to: string): string {
  const lines = text.split('\n');
  if (lines.length && !lines[0].trim()) lines.shift();
  if (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  return lines.map((l) => (!l.trim() ? '' : l.startsWith(from) ? to + l.slice(from.length) : to + l.trimStart())).join('\n');
}

/** The indentation of an element's children: of the first, or its own and two spaces more. */
function childIndent(src: string, el: El): string {
  const first = el.children[0];
  const own = indentOf(src, el) ?? '';
  return (first && indentOf(src, first)) ?? own + '  ';
}

// --- the shape of a program -------------------------------------------------------------------------------------------------------

const RULE_NODES = new Set(['one', 'all', 'prl']);
const SHAPES = new Set(['box', 'ellipsoid', 'cylinder', 'cone', 'line']);
const NODES = new Set(['one', 'all', 'prl', 'sequence', 'markov', 'convolution', 'path', 'map', 'wfc', 'convchain', 'pieces', 'import', ...SHAPES]);
/** The elements whose nodes run one after the other (ours and the original alike), as the children of a sequence. */
const SEQUENCES = new Set(['sequence', 'map', 'wfc', 'pieces', 'animation', 'action', 'worn']);
const isNode = (el: El) => NODES.has(el.name);
/** A sequence of nodes: a sequence, a map's or a wfc's nodes, pieces, a clip; the root when it is a sequence. */
const runsInOrder = (el: El | null) => !!el && SEQUENCES.has(el.name);
const truthy = (v: string | undefined) => /^true$/i.test(v ?? '');
/** A node that infers (T334): ours matched where its input matches, as the original; its rules are not ours to narrow. */
const infers = (el: El) => el.children.some((c) => c.name === 'field' || c.name === 'observe') || truthy(attrOf(el, 'search'));

/** The symmetry an element's nodes run with: its own, else the nearest one above, else the root's default (the cube, `(xyz)`). */
function symmetryOf(el: El | null): string {
  for (let e = el; e; e = e.parent) {
    const s = attrOf(e, 'symmetry');
    if (s !== undefined) return s.trim();
  }
  return '(xyz)';
}

/** A rule of a node: the node's own (its `in` and `out`) or a `<rule>` child. */
interface RuleEl {
  el: El;
  own: boolean;
}

function rulesOf(node: El): RuleEl[] {
  const out: RuleEl[] = [];
  if (['in', 'out', 'fin', 'fout', 'file'].some((a) => attrOf(node, a) !== undefined) || node.children.some((c) => c.name === 'in' || c.name === 'out')) out.push({ el: node, own: true });
  for (const c of node.children) if (c.name === 'rule') out.push({ el: c, own: false });
  return out;
}

/** Whether a rule's sides are plain attributes (not files, not `<in>`/`<out>` children): the only ones rewritten. */
const plainRule = (r: RuleEl) => attrOf(r.el, 'in') !== undefined && attrOf(r.el, 'out') !== undefined && !['fin', 'fout', 'file'].some((a) => attrOf(r.el, a) !== undefined) && (r.own ? !r.el.children.some((c) => c.name === 'in' || c.name === 'out') : !r.el.children.length);

function walk(els: El[], fn: (el: El) => void): void {
  for (const el of els) {
    fn(el);
    walk(el.children, fn);
  }
}

// --- one pass, one kind of rewrite ------------------------------------------------------------------------------------------------

interface Pass {
  edits: Edit[];
  done: PortNote[];
  left: PortNote[];
}

/** `d="2"`: ours skipped the node or the rule, always. */
function passD2(src: string, roots: El[]): Pass {
  const p: Pass = { edits: [], done: [], left: [] };
  const gone = new Set<El>();
  walk(roots, (el) => {
    if (attrOf(el, 'd') !== '2' || [...gone].some((g) => g.start <= el.start && el.end <= g.end)) return;
    if (el.name === 'rule' || isNode(el)) {
      gone.add(el);
      p.edits.push({ ...blockOf(src, el), text: '' });
      p.done.push({ kind: 'd2', line: el.line, what: `<${el.name}> con d="2" tolto: il nostro motore lo saltava, l'originale lo esegue` });
    }
  });
  return p;
}

/** One structural rewrite: a nested sequence opened, or the nodes after a map or a wfc moved inside it. Undefined when none is left. */
function passStructure(src: string, roots: El[], files?: PortFiles): Pass | undefined {
  let found: Pass | undefined;
  // A node that reads the symmetry it is in: not an <import> whose program says its own on its root (the seed's parts do).
  const reads = (c: El) => {
    if (c.name !== 'import') return true;
    const text = files?.[`models/${attrOf(c, 'file')}.xml`];
    if (text === undefined) return true;
    try {
      const root = elementsOf(text).find((r) => isNode(r));
      return !root || attrOf(root, 'symmetry') === undefined;
    } catch {
      return true;
    }
  };
  walk(roots, (el) => {
    if (found) return;
    // A sequence inside a sequence of nodes: its children in its place.
    // (The only node of a clip is the clip's program, a root: the original runs it once, as ours.)
    const lone = (el.parent?.name === 'animation' || el.parent?.name === 'action' || el.parent?.name === 'worn') && el.parent.children.filter(isNode).length === 1;
    if (el.name === 'sequence' && runsInOrder(el.parent) && !lone) {
      const own = attrOf(el, 'symmetry');
      const edits: Edit[] = [];
      if (own !== undefined && own.trim() !== symmetryOf(el.parent)) for (const c of el.children) if (isNode(c) && attrOf(c, 'symmetry') === undefined && reads(c)) edits.push(setAttr(c, 'symmetry', own.trim()));
      if (edits.length) {
        found = { edits, done: [], left: [] };
        return;
      }
      const other = el.attrs.filter((a) => a.name !== 'symmetry');
      if (other.length) return;
      const block = blockOf(src, el);
      const alone = block.start !== el.start;
      const inner = el.self ? '' : src.slice(el.openEnd, el.closeStart);
      const text = alone ? (inner.trim() ? reindent(inner, childIndent(src, el), indentOf(src, el) ?? '') + '\n' : '') : inner;
      found = { edits: [{ ...block, text }], done: [{ kind: 'sequence', line: el.line, what: `la sequence dentro <${el.parent!.name}> aperta: l'originale la ripeterebbe finché trova da fare, il nostro motore la eseguiva una volta` }], left: [] };
      return;
    }
    // The nodes after a map or a wfc in the same sequence: inside it, at the end.
    if ((el.name === 'map' || el.name === 'wfc') && runsInOrder(el.parent) && el.parent!.name !== 'pieces') {
      const siblings = el.parent!.children;
      const after = siblings.slice(siblings.indexOf(el) + 1);
      const nodes = after.filter(isNode);
      if (!nodes.length) return;
      const outer = symmetryOf(el.parent);
      const inside = symmetryOf(el);
      const edits: Edit[] = [];
      if (outer !== inside) for (const n of nodes) if (attrOf(n, 'symmetry') === undefined && reads(n)) edits.push(setAttr(n, 'symmetry', outer));
      if (edits.length) {
        found = { edits, done: [], left: [] };
        return;
      }
      const last = nodes[nodes.length - 1];
      const from = blockOf(src, el).end;
      const to = blockOf(src, last).end;
      // What is not a node (unions, colours, clips) stays where it is, in the grid it belongs to.
      const kept = after.filter((s) => !isNode(s) && s.end <= last.end).map((s) => blockOf(src, s));
      let moved = '';
      let at = from;
      for (const k of kept) {
        moved += src.slice(at, k.start);
        at = k.end;
      }
      moved += src.slice(at, to);
      const keptText = kept.map((k) => src.slice(k.start, k.end)).join('');
      const own = indentOf(src, el) ?? '';
      const inner = el.self ? own + '  ' : childIndent(src, el);
      const body = reindent(moved, own, inner) + '\n';
      const edits2: Edit[] = [{ start: from, end: to, text: keptText }];
      if (el.self) {
        const open = src.slice(el.start, el.openEnd).replace(/\s*\/>$/, '>');
        edits2.push({ start: el.start, end: el.end, text: `${open}\n${body}${own}</${el.name}>` });
      } else {
        const closeLine = lineStart(src, el.closeStart);
        const at2 = /^[ \t]*$/.test(src.slice(closeLine, el.closeStart)) ? closeLine : el.closeStart;
        edits2.push({ start: at2, end: at2, text: at2 === closeLine ? body : `\n${body}${own}` });
      }
      found = { edits: edits2, done: [{ kind: 'moved', line: el.line, what: `${nodes.length} nodi dopo la <${el.name}> portati dentro di lei: nell'originale la corsa finisce coi suoi nodi, il nostro motore li eseguiva dopo, sulla griglia nuova` }], left: [] };
    }
  });
  return found;
}

/** What the program leaves to be rewritten by hand. */
function leftOf(roots: El[], files: PortFiles | undefined): PortNote[] {
  const left: PortNote[] = [];
  const importedBranch = (el: El) => {
    if (el.name !== 'import' || !files) return false;
    const text = files[`models/${attrOf(el, 'file')}.xml`];
    if (text === undefined) return false;
    try {
      const root = elementsOf(text).find((r) => isNode(r));
      return !!root && (root.name === 'sequence' || root.name === 'markov');
    } catch {
      return false;
    }
  };
  walk(roots, (el) => {
    if (el.name !== 'markov') return;
    for (const c of el.children) {
      if (c.name === 'sequence' || c.name === 'markov' || importedBranch(c))
        left.push({ kind: 'cycle', line: c.line, what: `<markov> con dentro una <${c.name}>: nell'originale il corpo si rifà finché un giro intero non trova niente, il nostro motore teneva il posto della sequenza; da riscrivere a mano, col segno che solo una moneta rimette (lo studio, § 6.3)` });
      else if (c.name === 'map' || c.name === 'wfc') left.push({ kind: 'map-in-markov', line: c.line, what: `<${c.name}> dentro un <markov>: nell'originale la corsa finisce coi suoi nodi` });
      else if (c.name === 'path' && attrOf(c, 'steps') === undefined) left.push({ kind: 'path-in-markov', line: c.line, what: '<path> senza steps dentro un <markov>: nell\'originale riesce ogni volta che c\'è una via, anche senza disegnare; un nodo prima deve togliere la partenza raggiunta' });
    }
  });
  return left;
}

// --- the cells of a rule ----------------------------------------------------------------------------------------------------------

interface Cell {
  text: string;
  start: number;
  end: number;
}

/** A pattern's cells, layer by layer and row by row, with where each is in the text; undefined for what is not a pattern. */
function cellsOf(pattern: string): Cell[][][] | undefined {
  const layers: Cell[][][] = [];
  let rows: Cell[][] = [];
  let row: Cell[] = [];
  for (let i = 0; i < pattern.length; ) {
    const ch = pattern[i];
    if (/\s/.test(ch)) {
      if (row.length || rows.length) {
        rows.push(row);
        layers.push(rows);
        rows = [];
        row = [];
      }
      while (i < pattern.length && /\s/.test(pattern[i])) i++;
      continue;
    }
    if (ch === '/') {
      rows.push(row);
      row = [];
      i++;
      continue;
    }
    let j = i + 1;
    if (ch === '[') {
      j = pattern.indexOf(']', i);
      if (j < 0) return undefined;
      j++;
    } else if (ch === '#') while (j < pattern.length && /\d/.test(pattern[j])) j++;
    row.push({ text: pattern.slice(i, j), start: i, end: j });
    i = j;
  }
  if (row.length || rows.length) {
    rows.push(row);
    layers.push(rows);
  }
  return layers;
}

const sameShape = (a: Cell[][][], b: Cell[][][]) => a.length === b.length && a.every((l, k) => l.length === b[k].length && l.every((r, j) => r.length === b[k][j].length));

/** The symbols of a text: letters and `#N`, in order, each once. */
function symbolsIn(s: string): string[] {
  const out: string[] = [];
  for (const t of symbolTokens(s)) if (t.code !== undefined && !out.includes(t.text)) out.push(t.text);
  return out;
}

/** What a grid can hold, and how to read a cell of one of its patterns. */
interface Grid {
  bg: string;
  /** Every value the grid can hold, in the order of its values; undefined when it cannot be told (a part whose file is missing). */
  values?: string[];
  unions: Map<string, string[] | null>;
}

/**
 * The grid a node's patterns read: the root's, or the nearest map's or wfc's. A clip (an animation, an action, wherever it is written)
 * runs on the finished model, in the last grid's letters: the last map or wfc of the program, or its root.
 */
function gridOf(node: El, roots: El[], files: PortFiles | undefined, unions: Map<string, string[] | null>, cache: Map<El | 'worn', Grid | undefined> = new Map()): Grid | undefined {
  let scope: El | null = node.parent;
  let clip = false;
  for (; scope; scope = scope.parent) {
    // A <worn> section runs on a copy of the body of whoever wears it (worn.ts, `wornProgram`): its grid holds the thing's empty cell, the
    // kernel's four letters of the body (`WORN_MARKS`, z o r m) and what the thing writes, the letters of its palette.
    if (scope.name === 'worn') {
      if (!cache.has('worn')) cache.set('worn', wornGrid(roots, unions));
      return cache.get('worn');
    }
    if (scope.name === 'animation' || scope.name === 'action') clip = true;
    if (scope.name === 'map' || scope.name === 'wfc' || !scope.parent) break;
  }
  if (clip) {
    const main = roots.find((r) => isNode(r));
    if (!main) return undefined;
    let last: El = main;
    walk([main], (e) => {
      if (e.name === 'map' || e.name === 'wfc') last = e;
    });
    scope = last;
  }
  if (!scope) return undefined;
  // Every node of a grid reads the same one: a big program has hundreds of them (T533, the structures of the universes).
  if (!cache.has(scope)) cache.set(scope, scopeGrid(scope, files, unions));
  return cache.get(scope);
}

/** The grid of a <worn> section (see `gridOf`). */
function wornGrid(roots: El[], unions: Map<string, string[] | null>): Grid | undefined {
  const main = roots.find((r) => isNode(r));
  const bg = main ? symbolsIn(attrOf(main, 'values') ?? '')[0] : undefined;
  if (!bg) return undefined;
  const values = [bg];
  walk(roots, (e) => {
    for (const v of symbolsIn(attrOf(e, 'values') ?? '')) if (!values.includes(v)) values.push(v);
  });
  for (const v of 'zorm') if (!values.includes(v)) values.push(v);
  return { bg, values, unions };
}

/** The grid of a scope: the root, a map or a wfc (see `gridOf`). */
function scopeGrid(scope: El, files: PortFiles | undefined, unions: Map<string, string[] | null>): Grid | undefined {
  const own = symbolsIn(attrOf(scope, 'values') ?? '');
  if (!own.length) return undefined;
  let values: string[] | undefined = [...own];
  if (scope.name === 'map' && /^false$/i.test(attrOf(scope, 'clear') ?? '')) {
    let up: El | null = scope.parent;
    while (up && up.parent && up.name !== 'map' && up.name !== 'wfc') up = up.parent;
    const before = up ? symbolsIn(attrOf(up, 'values') ?? '') : [];
    values = [...new Set([...values, ...before])];
  }
  // What the grid's own nodes write (a symbol not in values is added by the compiler) and what the programs it imports bring.
  const inScope = (e: El) => {
    for (let s: El | null = e.parent; s; s = s.parent) if (s === scope) return true;
    else if (s.name === 'map' || s.name === 'wfc') return false;
    return false;
  };
  walk(scope.children, (e) => {
    if (!values || !inScope(e)) return;
    if (e.name === 'import') {
      const text = files?.[`models/${attrOf(e, 'file')}.xml`];
      const v = text === undefined ? undefined : /<[a-z]+\b[^>]*\svalues="([^"]*)"/i.exec(text.replace(/<!--[\s\S]*?-->/g, ''))?.[1];
      if (v === undefined) values = undefined;
      else values = [...new Set([...values, ...symbolsIn(v)])];
      return;
    }
    // A wfc's rules name tiles; a map's read the grid before it (only what they write is of this grid).
    if (e.name === 'rule' && e.parent?.name === 'wfc') return;
    const names = e.name === 'rule' && e.parent?.name === 'map' ? ['out'] : ['in', 'out', 'color', 'on', 'from', 'to'];
    for (const name of names)
      if (!(e.name === 'line' && name === 'to')) for (const s of symbolsIn(attrOf(e, name) ?? '')) if (!unions.has(s) && !values.includes(s)) values.push(s);
  });
  return { bg: own[0], values, unions };
}

/** The values a cell of an input may hold: `any` for `*`, undefined when it cannot be told. */
function cellValues(text: string, grid: Grid): string[] | 'any' | undefined {
  if (text === '*') return 'any';
  if (text === '.') return [grid.bg];
  const one = (s: string): string[] | undefined => {
    if (s === '.') return [grid.bg];
    if (grid.unions.has(s)) return grid.unions.get(s) ?? undefined;
    return /^(#\d+|[A-Za-z])$/.test(s) ? [s] : undefined;
  };
  if (text.startsWith('[')) {
    const out: string[] = [];
    for (const t of symbolTokens(text.slice(1, -1))) {
      const v = one(t.text);
      if (!v) return undefined;
      for (const x of v) if (!out.includes(x)) out.push(x);
    }
    return out;
  }
  return one(text);
}

/** A cell's values written back: the symbol alone, or a set. */
const written = (values: string[]) => (values.length === 1 ? values[0] : `[${values.join('')}]`);

interface RuleVerdict {
  kind: 'changes' | 'no-op' | 'narrow' | 'split' | 'unknown';
  /** The input rewritten, one per rule (`narrow` one, `split` one per cell that may stay as it is). */
  inputs?: string[];
}

/** Whether a rule can match where it writes nothing new, and the input that keeps only what it changes. */
function judgeRule(input: string, output: string, grid: Grid): RuleVerdict {
  const a = cellsOf(input);
  const b = cellsOf(output);
  if (!a || !b || !sameShape(a, b)) return { kind: 'changes' };
  const loose: Array<{ cell: Cell; rest: string[] }> = [];
  for (let k = 0; k < a.length; k++)
    for (let j = 0; j < a[k].length; j++)
      for (let i = 0; i < a[k][j].length; i++) {
        const out = b[k][j][i].text;
        if (out === '*') continue;
        const o = out === '.' ? grid.bg : out;
        if (!/^(#\d+|[A-Za-z])$/.test(o) || grid.unions.has(o)) return { kind: 'changes' };
        const v = cellValues(a[k][j][i].text, grid);
        if (v === undefined) return { kind: 'unknown' };
        const all = v === 'any' ? grid.values : v;
        if (!all) return { kind: 'unknown' };
        if (!all.includes(o)) return { kind: 'changes' };
        const rest = all.filter((x) => x !== o);
        if (rest.length) loose.push({ cell: a[k][j][i], rest });
      }
  if (!loose.length) return { kind: 'no-op' };
  const narrowed = (c: { cell: Cell; rest: string[] }) => input.slice(0, c.cell.start) + written(c.rest) + input.slice(c.cell.end);
  return loose.length === 1 ? { kind: 'narrow', inputs: [narrowed(loose[0])] } : { kind: 'split', inputs: loose.map(narrowed) };
}

/** Every `<union>` of the program: its values, or null when the same sign means two things in two grids. */
function unionsOf(roots: El[]): Map<string, string[] | null> {
  const out = new Map<string, string[] | null>();
  walk(roots, (el) => {
    if (el.name !== 'union') return;
    const sym = attrOf(el, 'symbol');
    if (!sym) return;
    const values = symbolsIn(attrOf(el, 'values') ?? '');
    const before = out.get(sym);
    out.set(sym, before === undefined ? values : before && before.join('') === values.join('') ? before : null);
  });
  return out;
}

/** A rule element's text with some attributes changed, for a copy written in its place. */
function ruleText(src: string, r: El, set: Record<string, string | undefined>): string {
  let text = src.slice(r.start, r.end);
  const edits: Edit[] = [];
  for (const [name, value] of Object.entries(set)) {
    const a = r.attrs.find((x) => x.name === name);
    if (value === undefined) {
      if (!a) continue;
      let s = a.start;
      while (s > r.start && /[ \t]/.test(src[s - 1])) s--;
      edits.push({ start: s - r.start, end: a.end - r.start, text: '' });
    } else if (a) edits.push({ start: a.start - r.start, end: a.end - r.start, text: `${name}="${value}"` });
  }
  text = applyEdits(text, edits);
  return text;
}

/** Rules that write what is there, and the weights of a `one`: what ours read, in the original's words. */
function passRules(src: string, roots: El[], files: PortFiles | undefined): Pass {
  const p: Pass = { edits: [], done: [], left: [] };
  const unions = unionsOf(roots);
  const grids = new Map<El | 'worn', Grid | undefined>();
  walk(roots, (node) => {
    if (!RULE_NODES.has(node.name) || infers(node)) return;
    const rules = rulesOf(node);
    if (!rules.length) return;
    const grid = gridOf(node, roots, files, unions, grids);
    const verdicts = rules.map((r): RuleVerdict => (plainRule(r) ? (grid ? judgeRule(attrOf(r.el, 'in')!, attrOf(r.el, 'out')!, grid) : { kind: 'unknown' }) : { kind: 'changes' }));
    const kept = rules.filter((_, k) => verdicts[k].kind !== 'no-op');
    // A node left without rules goes (its container, if left empty, in the next pass).
    if (!kept.length) {
      p.edits.push({ ...blockOf(src, node), text: '' });
      p.done.push({ kind: 'no-op', line: node.line, what: `<${node.name}> tolto: nessuna sua regola cambia qualcosa (il nostro motore non la trovava mai, l'originale la applica e, in una all o in una prl, non finisce)` });
      return;
    }
    // The weights of a `one`, once the rules that go are gone: copies where they differ, nothing where they are the same.
    const weights = node.name === 'one' ? kept.map((r) => weightOf(attrOf(r.el, 'p'))) : [];
    const copies = node.name === 'one' && new Set(weights).size > 1 ? copiesOf(weights) : undefined;
    const firstChild = rules.find((r) => !r.own)?.el;
    const indent = (firstChild && indentOf(src, firstChild)) ?? childIndent(src, node);
    /** Whether a rule's `p` goes: every `p` of a `one` (copies or the same weight), and a `p` of a `prl` that ours read as 1. */
    const dropsP = (e: El) => attrOf(e, 'p') !== undefined && (node.name === 'one' || (node.name === 'prl' && !(Number(attrOf(e, 'p')) > 0)));
    let ownLines: string[] | undefined;
    for (let k = 0; k < rules.length; k++) {
      const r = rules[k];
      const v = verdicts[k];
      const input = attrOf(r.el, 'in');
      const output = attrOf(r.el, 'out');
      if (v.kind === 'unknown')
        p.left.push({ kind: 'loose', line: r.el.line, what: `la regola "${input}" → "${output}" di <${node.name}> forse scrive ciò che c'è già: i valori della sua griglia non si sanno dire (una parte senza il suo file, un'animazione dopo una map)` });
      if (v.kind === 'no-op') {
        p.done.push({ kind: 'no-op', line: r.el.line, what: `la regola "${input}" → "${output}" tolta: non cambia niente` });
        if (r.own) for (const n of ['in', 'out', 'p']) {
          const e = dropAttr(src, node, n);
          if (e) p.edits.push(e);
        }
        else p.edits.push({ ...blockOf(src, r.el), text: '' });
        continue;
      }
      if (v.kind === 'narrow') p.done.push({ kind: 'narrowed', line: r.el.line, what: `la regola "${input}" → "${output}" combacia solo dove cambia qualcosa: in "${v.inputs![0]}"` });
      if (v.kind === 'split') p.done.push({ kind: 'split', line: r.el.line, what: `la regola "${input}" → "${output}" divisa in ${v.inputs!.length}, una per cella che può restare com'è` });
      const inputs = v.inputs ?? [input];
      const c = copies ? copies[kept.indexOf(r)] : 1;
      if (c * inputs.length === 1) {
        if (v.kind === 'narrow') p.edits.push(setAttr(r.el, 'in', inputs[0]!));
        if (dropsP(r.el)) p.edits.push(dropAttr(src, r.el, 'p')!);
        continue;
      }
      const lines: string[] = [];
      for (let n = 0; n < c; n++)
        for (const i of inputs) lines.push(r.own ? `<rule in="${i}" out="${output}"/>` : ruleText(src, r.el, { in: i, ...(dropsP(r.el) ? { p: undefined } : {}) }));
      if (r.own) {
        ownLines = lines;
        for (const n of ['in', 'out', 'p']) {
          const e = dropAttr(src, node, n);
          if (e) p.edits.push(e);
        }
        continue;
      }
      const block = blockOf(src, r.el);
      p.edits.push({ ...block, text: block.start === r.el.start ? lines.join(' ') : lines.map((l) => `${indentOf(src, r.el) ?? indent}${l}\n`).join('') });
    }
    // The node's own rule, when it becomes several, as the first of its <rule> children (a node that closes itself opens).
    if (ownLines) {
      const own = indentOf(src, node) ?? '';
      if (node.self) {
        const close = src.lastIndexOf('/>', node.end);
        p.edits.push({ start: close, end: node.end, text: `>\n${ownLines.map((l) => `${indent}${l}`).join('\n')}\n${own}</${node.name}>` });
      } else {
        const at = firstChild ? blockOf(src, firstChild).start : lineStart(src, node.closeStart);
        p.edits.push({ start: at, end: at, text: ownLines.map((l) => `${indent}${l}\n`).join('') });
      }
    }
    if (copies) p.done.push({ kind: 'weights', line: node.line, what: `i pesi delle regole della <one> (${weights.join(', ')}) scritti come copie (${copies.join(', ')}): l'originale non legge p e sceglie uniforme fra le corrispondenze` });
    else if (node.name === 'one' && kept.some((r) => attrOf(r.el, 'p') !== undefined)) p.done.push({ kind: 'p-dropped', line: node.line, what: 'p tolto dalle regole della <one>: avevano tutte lo stesso peso' });
    if (node.name === 'prl' && kept.some((r) => dropsP(r.el))) p.done.push({ kind: 'p-zero', line: node.line, what: "p=\"0\" tolto: il nostro motore lo leggeva come 1, l'originale non applicherebbe mai la regola" });
  });
  return p;
}

/** A weight as ours read it: a positive number, else 1. */
function weightOf(p: string | undefined): number {
  const n = Number(p);
  return p !== undefined && Number.isFinite(n) && n > 0 ? n : 1;
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** Small integers in the ratios of the weights (within 5 %, at most 24 copies of a rule; the rarest at least one). */
export function copiesOf(weights: readonly number[], cap = 24): number[] {
  const min = Math.min(...weights);
  const max = Math.max(...weights);
  let best: number[] | undefined;
  let bestErr = Infinity;
  for (let m = 1; m <= 12; m++) {
    const unit = min / m;
    const c = weights.map((w) => Math.max(1, Math.round(w / unit)));
    if (Math.max(...c) > cap) break;
    const err = Math.max(...weights.map((w, i) => Math.abs(c[i] * unit - w) / w));
    if (err < bestErr - 1e-9) {
      best = c;
      bestErr = err;
    }
    if (err <= 0.05) break;
  }
  if (!best) best = weights.map((w) => Math.max(1, Math.round((w * cap) / max)));
  const g = best.reduce(gcd);
  return best.map((c) => c / g);
}

/** The steps ours made: a convolution without steps 200, one over 30 30; a path without steps in a sequence one. */
function passSteps(_src: string, roots: El[]): Pass {
  const p: Pass = { edits: [], done: [], left: [] };
  walk(roots, (el) => {
    if (el.name === 'convolution') {
      const n = Number(attrOf(el, 'steps'));
      const valid = Number.isInteger(n) && n > 0;
      if (!valid || n > 30) {
        const steps = valid ? 30 : 200;
        p.edits.push(setAttr(el, 'steps', String(steps)));
        p.done.push({ kind: 'convolution', line: el.line, what: `steps="${steps}" sulla <convolution>: ${valid ? 'il nostro motore si fermava a 30' : 'il nostro motore si fermava a 200 passi, l\'originale gira finché cambia'}` });
      }
    } else if (el.name === 'path' && attrOf(el, 'steps') === undefined && runsInOrder(el.parent)) {
      p.edits.push(setAttr(el, 'steps', '1'));
      p.done.push({ kind: 'path', line: el.line, what: 'steps="1" sul <path>: l\'originale riesce ogni volta che c\'è una via, e la sequenza lo chiederebbe per sempre' });
    }
  });
  return p;
}

/** Containers left without nodes by the passes before: they go too (never the root). */
function passEmpty(src: string, roots: El[]): Pass {
  const p: Pass = { edits: [], done: [], left: [] };
  walk(roots, (el) => {
    if ((el.name === 'sequence' || el.name === 'markov' || el.name === 'pieces') && el.parent && !el.children.some(isNode) && !p.edits.some((e) => e.start <= el.start && el.end <= e.end))
      p.edits.push({ ...blockOf(src, el), text: '' });
  });
  return p;
}

// --- the whole -----------------------------------------------------------------------------------------------------------------


/**
 * A program of the contract 0.10 written for 0.11: what it meant under our semantics, in the original's (see the head of this file).
 * `files`: the universe's models, for what it imports. Pure and idempotent.
 */
export function portProgram(xml: string, files?: PortFiles): Ported {
  const done: PortNote[] = [];
  const left: PortNote[] = [];
  let src = xml;
  // The line of what a pass found, in the program as it was given: the passes before may have moved it (an estimate past a move).
  const run = (pass: (s: string, r: El[]) => Pass | undefined): boolean => {
    const roots = elementsOf(src);
    const p = pass(src, roots);
    if (!p || !p.edits.length) {
      if (p) left.push(...p.left);
      return false;
    }
    src = applyEdits(src, p.edits);
    done.push(...p.done);
    left.push(...p.left);
    return true;
  };
  try {
    elementsOf(src);
    run(passD2);
    for (let guard = 0; guard < 400 && run((s, r) => passStructure(s, r, files)); guard++);
    run((s, r) => passRules(s, r, files));
    for (let guard = 0; guard < 20 && run(passEmpty); guard++);
    run(passSteps);
    left.push(...leftOf(elementsOf(src), files));
  } catch (e) {
    if (e instanceof Unread) return { xml, done: [], left: [{ kind: 'unread', line: 1, what: `il programma non si legge come XML: ${e.message}` }] };
    throw e;
  }
  return { xml: src, done, left };
}

/** A program of 0.10 in 0.11 (the migration's step for a program alone, `portedProgram`, and the universe's models). */
export const programFor0_11 = (xml: string, files?: PortFiles): string => portProgram(xml, files).xml;
