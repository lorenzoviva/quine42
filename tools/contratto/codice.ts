// What the code of the kernel really does, read from its sources (T771, ADR-0417): the other side of every rule of tests/contratto.test.ts.
// The registry of the Contract (src/kernel/contract.ts) and the census say what should be; this says what is: the hooks the kernel calls,
// the tasks it asks the Council, the writes it says are of a task, the commits of the Council, the tags the parser reads, what a module of
// the seed calls. Read from the syntax tree, never run: a name in a comment is not a name the code uses.

import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

export const ROOT = path.resolve(__dirname, '..', '..');
export const read = (rel: string): string => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');

export function walk(rel: string, keep: (name: string) => boolean): string[] {
  const out: string[] = [];
  const dir = path.join(ROOT, rel);
  if (!fs.existsSync(dir)) return out;
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = `${rel}/${d.name}`;
    if (d.isDirectory()) out.push(...walk(p, keep));
    else if (keep(d.name)) out.push(p);
  }
  return out.sort();
}

/** The sources of the kernel, parsed once: every `.ts` under src/kernel/. */
export interface Sources {
  files: Map<string, ts.SourceFile>;
  /** The constants at the top of a file, by name: the file they are in and what they are. */
  consts: Map<string, Array<{ file: string; init: ts.Expression }>>;
  /** Every call, by the name of what is called. */
  calls: Map<string, Array<{ file: string; node: ts.CallExpression }>>;
}

let parsed: Sources | undefined;

export function kernelSources(): Sources {
  if (parsed) return parsed;
  const files = new Map<string, ts.SourceFile>();
  const consts: Sources['consts'] = new Map();
  const calls: Sources['calls'] = new Map();
  for (const f of walk('src/kernel', (n) => n.endsWith('.ts'))) {
    const sf = ts.createSourceFile(f, read(f), ts.ScriptTarget.Latest, true);
    files.set(f, sf);
    for (const st of sf.statements) {
      if (!ts.isVariableStatement(st)) continue;
      for (const d of st.declarationList.declarations) if (ts.isIdentifier(d.name) && d.initializer) consts.set(d.name.text, [...(consts.get(d.name.text) ?? []), { file: f, init: d.initializer }]);
    }
    const visit = (n: ts.Node): void => {
      if (ts.isCallExpression(n)) {
        const name = calleeName(n);
        if (name) calls.set(name, [...(calls.get(name) ?? []), { file: f, node: n }]);
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  parsed = { files, consts, calls };
  return parsed;
}

/** The name of what a call calls: `f(…)` and `a.b.f(…)` are both `f`. */
export function calleeName(n: ts.CallExpression): string | undefined {
  const e = n.expression;
  if (ts.isIdentifier(e)) return e.text;
  if (ts.isPropertyAccessExpression(e)) return e.name.text;
  return undefined;
}

const lineOf = (file: string, n: ts.Node): string => {
  const sf = n.getSourceFile();
  return `${file.replace('src/kernel/', '')}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1}`;
};

const bare = (e: ts.Expression): ts.Expression => {
  let x = e;
  while (ts.isParenthesizedExpression(x) || ts.isAsExpression(x) || ts.isNonNullExpression(x) || ts.isSatisfiesExpression(x)) x = x.expression;
  return x;
};

/** The function a node is written in, with its name: a method, a function, or an arrow given to a property or to a constant. */
function enclosing(n: ts.Node): { name: string; params: ts.NodeArray<ts.ParameterDeclaration> } | undefined {
  for (let p: ts.Node | undefined = n.parent; p; p = p.parent) {
    if ((ts.isMethodDeclaration(p) || ts.isFunctionDeclaration(p)) && p.name && ts.isIdentifier(p.name)) return { name: p.name.text, params: p.parameters };
    if (ts.isArrowFunction(p) || ts.isFunctionExpression(p)) {
      const up = p.parent;
      if (ts.isPropertyAssignment(up) && ts.isIdentifier(up.name)) return { name: up.name.text, params: p.parameters };
      if (ts.isVariableDeclaration(up) && ts.isIdentifier(up.name)) return { name: up.name.text, params: p.parameters };
    }
  }
  return undefined;
}

const functionName = (p: ts.Node): string | undefined => {
  if ((ts.isMethodDeclaration(p) || ts.isFunctionDeclaration(p)) && p.name && ts.isIdentifier(p.name)) return p.name.text;
  if (ts.isArrowFunction(p) || ts.isFunctionExpression(p)) {
    const up = p.parent;
    if ((ts.isPropertyAssignment(up) || ts.isVariableDeclaration(up)) && ts.isIdentifier(up.name)) return up.name.text;
  }
  return undefined;
};

/** Where a name is declared, the nearest first: a variable of a block, a parameter of a function, the variable of a loop. */
function declared(x: ts.Identifier): { kind: 'local'; init: ts.Expression } | { kind: 'param'; fn?: string; index: number; dflt?: ts.Expression } | { kind: 'loop' } | undefined {
  for (let p: ts.Node | undefined = x.parent; p; p = p.parent) {
    if (ts.isBlock(p) || ts.isCaseClause(p) || ts.isDefaultClause(p)) {
      for (const st of p.statements) {
        if (!ts.isVariableStatement(st)) continue;
        for (const d of st.declarationList.declarations) if (ts.isIdentifier(d.name) && d.name.text === x.text && d.initializer) return { kind: 'local', init: d.initializer };
      }
    }
    if (ts.isMethodDeclaration(p) || ts.isFunctionDeclaration(p) || ts.isArrowFunction(p) || ts.isFunctionExpression(p)) {
      const index = p.parameters.findIndex((q) => ts.isIdentifier(q.name) && q.name.text === x.text);
      if (index >= 0) return { kind: 'param', fn: functionName(p), index, ...(p.parameters[index].initializer ? { dflt: p.parameters[index].initializer } : {}) };
    }
    if ((ts.isForOfStatement(p) || ts.isForInStatement(p) || ts.isForStatement(p)) && p.initializer && new RegExp(`\\b${x.text}\\b`).test(p.initializer.getText())) return { kind: 'loop' };
  }
  return undefined;
}

/** The name of the function a node is written in, for a list that must not move with the lines. */
export const enclosingName = (n: ts.Node): string => enclosing(n)?.name ?? '(file)';

interface Found {
  /** The texts an expression can be. */
  values: Set<string>;
  /** Whether a part of it could not be read: then `values` is not all of it. */
  open: boolean;
}

/**
 * The texts an expression can be, as far as the sources say: a literal, a constant, a list, either side of a choice, a field of a constant
 * object, and a parameter through whoever calls the function (a few levels: the kernel passes a task along, it does not compute one).
 */
export function textsOf(e: ts.Expression | undefined, file: string, src: Sources = kernelSources(), field?: string, depth = 0, seen = new Set<ts.Node>()): Found {
  const out: Found = { values: new Set(), open: false };
  const add = (f: Found) => {
    for (const v of f.values) out.values.add(v);
    if (f.open) out.open = true;
  };
  if (!e) return out;
  const x = bare(e);
  if (seen.has(x) || depth > 5) return { values: new Set(), open: depth > 5 };
  seen.add(x);
  if (ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x)) {
    if (!field) out.values.add(x.text);
  } else if (ts.isArrayLiteralExpression(x)) {
    for (const el of x.elements) add(textsOf(ts.isSpreadElement(el) ? el.expression : el, file, src, field, depth, seen));
  } else if (ts.isConditionalExpression(x)) {
    add(textsOf(x.whenTrue, file, src, field, depth, seen));
    add(textsOf(x.whenFalse, file, src, field, depth, seen));
  } else if (ts.isBinaryExpression(x) && (x.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken || x.operatorToken.kind === ts.SyntaxKind.BarBarToken)) {
    add(textsOf(x.left, file, src, field, depth, seen));
    add(textsOf(x.right, file, src, field, depth, seen));
  } else if (ts.isObjectLiteralExpression(x)) {
    // A field of an object written here (`{ task: 'model.sculpt', author: … }`), or every value of a table (`TABLE[key]`).
    if (field === undefined) out.open = true;
    for (const p of x.properties) {
      if (ts.isShorthandPropertyAssignment(p)) {
        if (field === '*' || p.name.text === field) add(textsOf(p.name, file, src, undefined, depth, seen));
        continue;
      }
      if (ts.isSpreadAssignment(p)) {
        // What is spread into the object may bring the field too (`{ ...(chi ? { chi } : {}), task }`).
        if (field !== undefined) add({ values: textsOf(p.expression, file, src, field, depth, seen).values, open: false });
        continue;
      }
      if (!ts.isPropertyAssignment(p)) continue;
      const name = ts.isIdentifier(p.name) || ts.isStringLiteral(p.name) ? p.name.text : undefined;
      if (field === '*' || (field !== undefined && name === field)) add(textsOf(p.initializer, file, src, undefined, depth, seen));
    }
  } else if (ts.isPropertyAccessExpression(x) && !field) {
    add(textsOf(x.expression, file, src, x.name.text, depth, seen));
  } else if (ts.isElementAccessExpression(x) && !field) {
    add(textsOf(x.expression, file, src, '*', depth, seen));
  } else if (ts.isIdentifier(x)) {
    if (x.text === 'undefined') return out;
    const said = declared(x);
    if (said?.kind === 'local') add(textsOf(said.init, file, src, field, depth + 1, seen));
    else if (said?.kind === 'param') {
      // A parameter: what every caller of the function passes there (and the default it has, if any).
      if (said.dflt) add(textsOf(said.dflt, file, src, field, depth + 1, seen));
      if (!said.fn) out.open = true;
      for (const c of said.fn ? (src.calls.get(said.fn) ?? []) : []) add(textsOf(c.node.arguments[said.index], c.file, src, field, depth + 1, seen));
    } else if (said?.kind === 'loop') out.open = true;
    else {
      const known = src.consts.get(x.text);
      const here = known?.find((k) => k.file === file) ?? known?.[0];
      if (here) add(textsOf(here.init, here.file, src, field, depth + 1, seen));
      else out.open = true;
    }
  } else out.open = true;
  return out;
}

// ---------------------------------------------------------------------------------------------------------------- the hooks

export interface HookCall {
  hook: string;
  at: string;
  /** The arguments the kernel passes after the name of the hook, or undefined where the call only asks whether the module has it. */
  args?: number;
}

/**
 * Every hook the kernel calls or asks for: `runModule(id, 'x', …)`, `hasHook(id, 'x')`, `sandbox.run(id, 'x', …)`, `sandbox.has(id, 'x')`;
 * and `sandbox.hear(id, name, data, seed)` (T773), which is the call of `on_event(name, data)`: the id before and the seed after are the kernel's.
 */
export function hooksCalled(src: Sources = kernelSources()): HookCall[] {
  const out: HookCall[] = [];
  for (const name of ['runModule', 'hasHook', 'run', 'has']) {
    for (const { file, node } of src.calls.get(name) ?? []) {
      if (name === 'run' || name === 'has') {
        const on = node.expression;
        if (!ts.isPropertyAccessExpression(on) || !/sandbox$/.test(on.expression.getText())) continue;
      }
      const second = node.arguments[1];
      if (!second) continue;
      const hooks = textsOf(second, file, src);
      const asks = name === 'hasHook' || name === 'has';
      const spread = node.arguments.some((a) => ts.isSpreadElement(a));
      for (const hook of hooks.values) if (/^[a-z_]+$/.test(hook)) out.push({ hook, at: lineOf(file, node), ...(asks || spread ? {} : { args: node.arguments.length - 2 }) });
    }
  }
  for (const { file, node } of src.calls.get('hear') ?? []) {
    const on = node.expression;
    if (ts.isPropertyAccessExpression(on) && /sandbox$/.test(on.expression.getText())) out.push({ hook: 'on_event', at: lineOf(file, node), args: node.arguments.length - 2 });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------- the Council

const PLUMBING: ReadonlySet<string> = new Set(['ask', 'askNamed', 'askPlain', 'write']);

export interface TaskCall {
  task: string;
  agent?: string;
  by: 'ask' | 'askPlain' | 'write' | 'decide';
  at: string;
}

/**
 * Every task the code asks the Council: `ask`, `askPlain`, `write` and `decide` with the agent first and the task second. The agent is said
 * only where the code writes it as a text (elsewhere it is whoever plays the part: the Actor for the Narrator, the agent one talks to).
 */
export function tasksAsked(agents: readonly string[], src: Sources = kernelSources()): TaskCall[] {
  const out: TaskCall[] = [];
  for (const by of ['ask', 'askPlain', 'write', 'decide'] as const) {
    for (const { file, node } of src.calls.get(by) ?? []) {
      if (file.endsWith('coefficients.ts') || file.includes('/ai/')) continue;
      if (node.arguments.length < 3) continue;
      // The Council's own way from `ask` to `askPlain` to `write` passes the task along: it is not a call of its own.
      if (file.endsWith('agents/council.ts') && PLUMBING.has(enclosingName(node))) continue;
      const first = bare(node.arguments[0]);
      const agent = ts.isStringLiteral(first) ? first.text : undefined;
      // A repository's `write(path, text, by)` is not the Council's: the Council's first argument is an agent, or not a text at all.
      if (agent !== undefined && !agents.includes(agent)) continue;
      if (by === 'write' && agent === undefined) continue;
      const tasks = textsOf(node.arguments[1], file, src);
      for (const task of tasks.values) if (/^[a-z]+\.[a-zA-Z.]+$/.test(task)) out.push({ task, ...(agent ? { agent } : {}), by, at: lineOf(file, node) });
    }
  }
  return out;
}

export interface WriteSite {
  at: string;
  /** The tasks the write is said to be of. */
  tasks: string[];
  /** Whether a part of who writes could not be read from the sources. */
  open: boolean;
  /** The path, where the code writes it as a text or a constant; undefined where it is made as the world goes. */
  path?: string;
}

/** Every write the kernel says is of tasks of the Council: `write(path, content, by)` on the repository or through the people's host. */
export function attributedWrites(src: Sources = kernelSources()): WriteSite[] {
  const out: WriteSite[] = [];
  for (const { file, node } of src.calls.get('write') ?? []) {
    if (node.arguments.length !== 3) continue;
    const on = ts.isPropertyAccessExpression(node.expression) ? node.expression.expression.getText() : '';
    if (!/(?:repo|host)$/.test(on) || enclosingName(node) === 'write') continue;
    const who = textsOf(node.arguments[2], file, src);
    const where = textsOf(node.arguments[0], file, src);
    out.push({ at: lineOf(file, node), tasks: [...who.values].sort(), open: who.open, ...(!where.open && where.values.size === 1 ? { path: [...where.values][0] } : {}) });
  }
  return out;
}

export interface CommitSite {
  at: string;
  /** The function the commit is written in: what a list of exceptions names, so that it does not move with the lines. */
  within: string;
  tasks: string[];
}

/** Every commit of generated content (`commitContent(message, task, …)`), with the tasks it can be stamped with. */
export function contentCommits(src: Sources = kernelSources()): CommitSite[] {
  const out: CommitSite[] = [];
  for (const { file, node } of src.calls.get('commitContent') ?? []) {
    if (node.arguments.length < 3) continue;
    out.push({ at: lineOf(file, node), within: enclosingName(node), tasks: [...textsOf(node.arguments[1], file, src).values].sort() });
  }
  return out;
}

/** Every commit the code makes as the Council without a task: `commit(message, 'agent')`, outside `commitContent` itself. */
export function agentCommits(src: Sources = kernelSources()): CommitSite[] {
  const out: CommitSite[] = [];
  for (const { file, node } of src.calls.get('commit') ?? []) {
    const second = node.arguments[1] && bare(node.arguments[1]);
    if (!second || !ts.isStringLiteral(second) || second.text !== 'agent') continue;
    const within = enclosingName(node);
    if (within === 'commitContent') continue;
    out.push({ at: lineOf(file, node), within, tasks: [] });
  }
  return out;
}

/** Every event of a module the kernel listens to (`bus.on('lua:<name>', …)`). */
export function luaEventsHeard(src: Sources = kernelSources()): string[] {
  const out = new Set<string>();
  for (const { node } of src.calls.get('on') ?? []) {
    const first = node.arguments[0] && bare(node.arguments[0]);
    if (first && ts.isStringLiteral(first) && first.text.startsWith('lua:')) out.add(first.text.slice(4));
  }
  return [...out].sort();
}

/**
 * Every event the kernel says to the modules that listen (T773): the names `happened(name, …)` and `did(name, …)` are called with,
 * whichever a call may give (`arrived ? 'net:arrived' : 'net:left'`). `open`: a call whose name the sources do not say.
 */
export function kernelSays(src: Sources = kernelSources()): { names: string[]; open: string[] } {
  const names = new Set<string>();
  const open: string[] = [];
  for (const fn of ['happened', 'did']) {
    for (const { file, node } of src.calls.get(fn) ?? []) {
      const on = node.expression;
      if (!ts.isPropertyAccessExpression(on) || on.expression.kind !== ts.SyntaxKind.ThisKeyword) continue;
      const first = node.arguments[0];
      // The one that passes its own parameter along (`did` to `happened`) says nothing by itself.
      if (first && ts.isIdentifier(bare(first)) && enclosingName(node) === 'did') continue;
      const said = textsOf(first, file, src);
      for (const v of said.values) names.add(v);
      if (said.open || !said.values.size) open.push(lineOf(file, node));
    }
  }
  return { names: [...names].sort(), open };
}

// ---------------------------------------------------------------------------------------------------------------- the effects

/** The types of effect a function of the kernel names in a `case` or in a comparison: who validates, who applies. */
export function effectTypesIn(file: string, fn: string, src: Sources = kernelSources()): Set<string> {
  const out = new Set<string>();
  const sf = src.files.get(file);
  if (!sf) return out;
  const visit = (n: ts.Node, inside: boolean): void => {
    const here = inside || ((ts.isMethodDeclaration(n) || ts.isFunctionDeclaration(n)) && !!n.name && n.name.getText() === fn);
    if (here) {
      if (ts.isCaseClause(n) && ts.isStringLiteral(n.expression)) out.add(n.expression.text);
      if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken && ts.isStringLiteral(n.right) && /\btype$/.test(n.left.getText())) out.add(n.right.text);
    }
    ts.forEachChild(n, (c) => visit(c, here));
  };
  visit(sf, false);
  return out;
}

// ---------------------------------------------------------------------------------------------------------------- MarkovJunior

/**
 * The tags the parser of the game reads (src/mj/model.ts): the names it compares an element's with, those of its sets of nodes, and the
 * shapes of the engine. The Italian names of before the internal language (ADR-0153) are read and never taught: they are not counted.
 */
export function parserTags(): Set<string> {
  const text = read('src/mj/model.ts');
  const sf = ts.createSourceFile('model.ts', text, ts.ScriptTarget.Latest, true);
  const out = new Set<string>();
  const visit = (n: ts.Node): void => {
    if (ts.isBinaryExpression(n) && (n.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken || n.operatorToken.kind === ts.SyntaxKind.ExclamationEqualsEqualsToken) && ts.isStringLiteral(n.right) && /(?:^|\.)name$/.test(n.left.getText())) out.add(n.right.text);
    if (ts.isNewExpression(n) && n.expression.getText() === 'Set' && n.arguments?.[0] && ts.isArrayLiteralExpression(n.arguments[0])) for (const e of n.arguments[0].elements) if (ts.isStringLiteral(e) && /^[a-z]+$/.test(e.text)) out.add(e.text);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  const shapes = /export const SHAPES[^=]*=\s*\[([^\]]*)\]/.exec(read('src/mj/engine.ts'));
  for (const m of shapes?.[1].matchAll(/'([a-z]+)'/g) ?? []) out.add(m[1]);
  for (const old of ['animazione', 'azione']) out.delete(old);
  return out;
}

// ---------------------------------------------------------------------------------------------------------------- Lua

/** A Lua source without its comments and its texts: a name said in a comment is not a call. */
export const luaCode = (src: string): string => src.replace(/--\[\[[\s\S]*?\]\]|--[^\n]*/g, '').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');

/** How many times a Lua source calls a function of the API (`world.free`). */
export function luaUses(code: string, name: string): number {
  const [table, fn] = name.split('.');
  return (code.match(new RegExp(`(?<![\\w.])${table}\\s*[.:]\\s*${fn}\\b`, 'g')) ?? []).length;
}

/** The functions a Lua module defines on the table it returns (`function M.on_act(`). */
export const luaHooks = (src: string): string[] => [...src.matchAll(/^function M\.([a-zA-Z_]+)\(/gm)].map((m) => m[1]);

/** The Lua of the seed: module → its code without comments. */
export function seedLua(): Map<string, string> {
  return new Map(walk('universe/modules', (n) => n === 'logic.lua').map((f) => [f.split('/')[2], luaCode(read(f))]));
}

/** The keys the prelude gives to every module beside what its metatable binds: the table `base` of `K.reset`, and the bindings. */
export function preludeEnvironment(): { base: string[]; bindings: string[] } {
  const text = read('src/kernel/prelude.lua');
  const block = (open: string): string => {
    const from = text.indexOf(open);
    if (from < 0) return '';
    let depth = 0;
    for (let i = text.indexOf('{', from); i < text.length; i++) {
      if (text[i] === '{') depth++;
      else if (text[i] === '}' && --depth === 0) return text.slice(text.indexOf('{', from) + 1, i);
    }
    return '';
  };
  // Keys at the first level only: `x = …,` at the start of an entry, never inside a nested table.
  const keys = (body: string): string[] => {
    const out: string[] = [];
    let depth = 0, entry = '';
    const flush = () => {
      const m = /^\s*([A-Za-z_]\w*)\s*=/.exec(entry.replace(/--[^\n]*/g, ''));
      if (m) out.push(m[1]);
      entry = '';
    };
    for (const c of body) {
      if (c === '{' || c === '(') depth++;
      else if (c === '}' || c === ')') depth--;
      if (c === ',' && depth === 0) flush();
      else entry += c;
    }
    flush();
    return out;
  };
  return { base: keys(block('local base = {')), bindings: keys(block('bindings = {')) };
}
