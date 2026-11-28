// A program of ours as a program of MarkovJunior of mxgmn (T538, A1-13 of T500, ADR-0282; docs/design/markov-allineamento.md § 3.8): the
// XML the original reads, the line of its models.xml, the files of resources/ and, where the original has no way to say it, the grid it
// starts from. The export reads the compiled program (`compileMjx`, under the original's semantics): what our dialect adds and the
// compiler already brings down to nodes is gone by then (the `#N` symbols, the sets `[AB]`, `<in>`/`<out>` children, the rule files,
// `<import>` written in its place, the unions of a node), and what is left is written in the original's words, node by node:
//   - every symbol a character of its own (a letter stays itself, `#0`-`#9` their digit, the others a free sign), at most 31 a grid;
//   - every union on the root and on every map (the original reads the unions of a grid on it), every map with all the values;
//   - every node with its symmetry, in the names of its grid (the square on a flat grid, the cube on the others);
//   - `<pieces>` as a sequence of its nodes (ADR-0178: with the right margin the same grid, but each piece has its own generator: the
//     export says it is not exact);
//   - `ground`, `soil`, `origin="bottom"` and the shapes the root sequence starts with as the grid the run starts from (`start`: the
//     letters of the cells, as lab/banco/markov/originale/Program.cs reads them; and a .vox, `startVox`): the original's XML alone has
//     no such grid, a Program.cs like the bench's does (the author's answer 8 to T500);
//   - the colours in models.xml; `part`, `hidden`, `glow`, `alpha`, `area`, animations, actions, sounds, `<worn>`, `vpt`, `under` taken
//     off (the game's, not the grid's).
// What does not export says why (`refused`): a shape after the first rule, `clear="False"`, a convchain on more layers, search in 3D,
// `optional`, `path steps`, a symmetry or a neighbourhood the grid of the original has not, more than 31 values, the wfc (its tileset
// and sample are gone from the compiled program). Pure; nothing of the game reads it.

import { MJ_PALETTE } from './palette';
import { compileMjx, type MjxFiles, type MjxModel } from './model';
import { AIR, run, type ConvRule, type Node3, type Program3, type Rule3, type Sym, type Vec3 } from './engine';
import { symbolName } from './symbols';
import { UNION_SIGNS } from './source';
import { encodePng } from './png';

/** The values a grid of the original can hold: its waves are an int, `1 << C` with C ≤ 31. */
export const ORIGINAL_MAX_VALUES = 31;
/** The side a .vox holds (MagicaVoxel writes a byte a coordinate). */
export const VOX_SIDE = 256;

export interface MjExport {
  /** The model's name in models.xml and its file, `models/<name>.xml`. */
  name: string;
  /** The program in the original's text. */
  xml: string;
  /** Its line in models.xml, with the colours. */
  model: string;
  size: Vec3;
  /** The letters of the cells the run starts from (x fastest, then y, then z upwards), if the program starts from more than nothing. */
  start?: string;
  /** The text files the reference reads (lab/banco/conformita/riferimento.ts): `<name>.txt`, the samples. */
  files: Record<string, string>;
  /** The same samples as the original reads them, `resources/samples/<name>.png`: white is white, the rest black. */
  pictures: Record<string, Uint8Array>;
  /** Our symbol (as we write it) → the original's character. */
  symbols: Record<string, string>;
  /** What was taken off and changes nothing of the grid. */
  dropped: string[];
  /** What was written another way and may change the grid (`<pieces>`): with none of it, the export is the same run, voxel by voxel. */
  inexact: string[];
}

export interface MjRefusal {
  refused: string[];
}

export type MjExportResult = MjExport | MjRefusal;
export const isRefusal = (r: MjExportResult): r is MjRefusal => 'refused' in r;

const isLetter = (ch: string): boolean => /^[A-Za-z]$/.test(ch);
const isDigit = (ch: string): boolean => /^[0-9]$/.test(ch);
/** Signs the original reads as values in every place we write them, and XML holds without escapes: never `*`, `/`, a space, `<>&"'`. */
const FREE_SIGNS = ['!', '$', '%', '+', '-', '.', ':', ';', '=', '?', '@', '^', '_', '~', ','];
/** A set of symbols in a pattern, `[AB]`, as the engine reads it. */
const SET_RE = /\[([^[\]]+)\]/g;
const ALL_LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'];

/** The original's names of a symmetry on a flat grid (SymmetryHelper.squareSubgroups), by the engine's table of the square. */
const SQUARE: Record<Sym, string> = { none: '()', x: '(x)', y: '(y)', mirrors: '(x)(y)', turns: '(xy+)', xy: '(xy)', z: '()', rot: '(xy)', all: '(xy)' };
/** On a grid of more layers (SymmetryHelper.cubeSubgroups): `y`, `(x)(y)` and `(xy+)` the cube has not. */
const CUBE: Partial<Record<Sym, string>> = { none: '()', x: '(x)', z: '(z)', xy: '(xy)', rot: '(xyz+)', all: '(xyz)' };
const NEIGHBOURHOODS: Record<string, string> = { moore: 'Moore', vonneumann: 'VonNeumann', nocorners: 'NoCorners' };
/** The neighbourhoods of the original's convolution (ConvolutionNode.kernels2d, kernels3d). */
const FLAT_KERNELS = new Set(['Moore', 'VonNeumann']);
const CUBE_KERNELS = new Set(['VonNeumann', 'NoCorners']);

const attr = (v: string): string => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const num = (v: number): string => (Number.isInteger(v) ? String(v) : String(+v.toFixed(12)));
const given = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** A set of sums as the original writes them: `1..5,7`. */
function sumText(sums: number[]): string {
  const s = [...new Set(sums)].filter((n) => Number.isInteger(n)).sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < s.length; ) {
    let j = i;
    while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
    parts.push(j > i ? `${s[i]}..${s[j]}` : String(s[i]));
    i = j + 1;
  }
  return parts.join(',');
}

/** The source and how it compiles: the size, the base, the files, as `compileMjx` takes them. */
export interface ExportOptions {
  size?: Vec3;
  base?: number;
  files?: MjxFiles;
  self?: string;
  colors?: Readonly<Record<string, string>>;
  /** The model's name in models.xml (letters, digits, `-`, `_`); else the program's `name`, else `Export`. */
  name?: string;
}

/** A program of ours, its text, as a program of the original; or why it does not export. Throws Mj3Error if it does not compile. */
export function exportMjx(src: string, opts: ExportOptions = {}): MjExportResult {
  const model = compileMjx(src, { ...(opts.size ? { size: opts.size } : {}), ...(given(opts.base) ? { base: opts.base } : {}), ...(opts.files ? { files: opts.files } : {}), ...(opts.self ? { self: opts.self } : {}), ...(opts.colors ? { colors: opts.colors } : {}), semantics: 'mj' });
  return exportModel(model, { ...opts, source: src });
}

/** A compiled program (under the original's semantics) as a program of the original. `source`, its text, says what the game's sections were. */
export function exportModel(model: MjxModel, opts: { name?: string; source?: string } = {}): MjExportResult {
  const p = model.program;
  const refused: string[] = [];
  const dropped: string[] = [];
  const inexact: string[] = [];
  if (p.semantics === 'ours') refused.push('il programma è compilato con la nostra semantica: si esporta quella dell’originale');

  // The alphabet as the engine has it: the empty cell, then the palette (what `alphabetOf` does), the unions apart.
  const unions: Record<string, string> = { ...(p.unions ?? {}) };
  // A set `[AB]` the engine reads in a pattern as it is: in the original a union of its own on the grid (§ 3.8).
  const sets = new Map<string, string>();
  const texts: string[] = [];
  const gather = (v: unknown): void => {
    if (typeof v === 'string') texts.push(v);
    else if (v && typeof v === 'object') for (const w of Object.values(v)) gather(w);
  };
  gather(p.program);
  for (const m of texts.flatMap((t) => [...t.matchAll(SET_RE)])) {
    if (sets.has(m[1])) continue;
    const key = String.fromCodePoint(0xf0000 + sets.size);
    sets.set(m[1], key);
    unions[key] = m[1];
  }
  const alphabet = [AIR, ...Object.keys(p.palette).filter((k) => k.length === 1 && k !== AIR && !(k in unions))];
  if (alphabet.length > ORIGINAL_MAX_VALUES) refused.push(`${alphabet.length} valori (l’esportazione li dà tutti a ogni griglia): l’originale ne tiene al più ${ORIGINAL_MAX_VALUES}`);

  // Every engine character a character of the original.
  const chars = new Map<string, string>();
  const taken = new Set<string>();
  const want = (engine: string, shown: string) => {
    if (!chars.has(engine) && shown.length === 1 && !taken.has(shown)) {
      chars.set(engine, shown);
      taken.add(shown);
    }
  };
  const bg = model.background;
  const everyone = [...alphabet, ...Object.keys(unions)];
  for (const ch of everyone) {
    const own = ch === AIR ? bg : ch;
    if (isLetter(own) || isDigit(own) || UNION_SIGNS.includes(own)) want(ch, own);
  }
  const pool = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', ...FREE_SIGNS, ...ALL_LETTERS];
  for (const ch of everyone) if (!chars.has(ch)) want(ch, pool.find((c) => !taken.has(c)) ?? '');
  const char = (ch: string): string => (ch === '*' ? '*' : chars.get(ch) ?? ch);
  const text = (s: string): string => [...s.replace(SET_RE, (all, set: string) => sets.get(set) ?? all)].map((ch) => (ch === ' ' || ch === '/' ? ch : char(ch))).join('');
  /** A pattern of the engine (layers from the bottom) in the original's (the top layer first). */
  const pattern = (s: string): string => text(s.split(' ').reverse().join(' '));
  const values = alphabet.map(char).join('');
  const unionLines = (pad: string): string[] => Object.entries(unions).map(([k, v]) => `${pad}<union symbol="${attr(char(k))}" values="${attr(text(v))}"/>`);

  // The grid the run starts from: ground, soil, an origin at the bottom, and the shapes the root sequence starts with.
  let program: Node3 = p.program;
  const prefix: Node3[] = [];
  if (program.type === 'sequence' && !program.grid && !program.gated) {
    let k = 0;
    while (k < program.children.length && program.children[k].type === 'shape') prefix.push(program.children[k++]);
    if (prefix.length) program = { ...program, children: program.children.slice(k) };
  }
  const [X, Y, Z] = p.size;
  let originAttr = false;
  let start: string | undefined;
  let startCells: Uint8Array | undefined;
  const needsStart = prefix.length > 0 || typeof p.ground === 'string' || typeof p.soil === 'string' || (typeof p.origin === 'string' && (p.originAt !== 'centre' || p.origin !== alphabet[1]));
  if (needsStart) {
    const first: Program3 = { ...p, program: prefix.length ? { type: 'sequence', children: prefix } : { type: 'all', rules: [{ in: '*', out: '*' }], steps: 1 } };
    const g = run(first, 0, prefix.length + 1, { side: 4096, cells: 64_000_000 }).grid;
    const index = new Map(alphabet.map((c, i) => [c, i]));
    startCells = Uint8Array.from(g.cells, (c) => index.get(g.alphabet[c]) ?? 0);
    start = Array.from(startCells, (c) => char(alphabet[c])).join('');
  } else if (typeof p.origin === 'string') originAttr = true;

  // The nodes, on grids of these sizes.
  const lines: string[] = [];
  const write = (node: Node3, size: Vec3, pad: string, root: boolean) => {
    const flat = size[2] === 1;
    const symmetry = (s: Sym | undefined, where: string): string => {
      const name = (flat ? SQUARE : CUBE)[s ?? 'xy'];
      if (name === undefined) {
        refused.push(`${where}: la simmetria «${s}» non c’è nell’originale su una griglia di più strati`);
        return '(xy)';
      }
      return name;
    };
    const head = root ? ` values="${attr(values)}"${originAttr ? ' origin="True"' : ''}` : '';
    const inner = root ? unionLines(`${pad}  `) : [];
    switch (node.type) {
      case 'one':
      case 'all':
      case 'prl': {
        if (node.optional) refused.push(`<${node.type}>: optional è nostro`);
        if (node.search && !flat) refused.push(`<${node.type}>: search in 3D è nostra (l’originale la fa solo su una griglia piana)`);
        const steps = node.steps ?? (node.type === 'prl' ? 1 : undefined);
        const a = [
          head,
          ` symmetry="${symmetry(node.symmetry, `<${node.type}>`)}"`,
          given(steps) ? ` steps="${steps}"` : '',
          given(node.temperature) ? ` temperature="${num(node.temperature)}"` : '',
          node.search ? ' search="True"' : '',
          given(node.limit) ? ` limit="${node.limit}"` : '',
          given(node.depthCoefficient) ? ` depthCoefficient="${num(node.depthCoefficient)}"` : '',
        ].join('');
        lines.push(`${pad}<${node.type}${a}>`, ...inner);
        for (const r of node.rules) lines.push(`${pad}  ${ruleLine(r, node.type === 'prl', (s) => symmetry(s, '<rule>'))}`);
        for (const f of node.fields ?? []) lines.push(`${pad}  <field for="${attr(char(f.for))}"${f.from !== undefined ? ` from="${attr(text(f.from))}"` : ''}${f.to !== undefined ? ` to="${attr(text(f.to))}"` : ''} on="${attr(text(f.on))}"${f.recompute ? ' recompute="True"' : ''}${f.essential ? ' essential="True"' : ''}/>`);
        for (const o of node.observe ?? []) lines.push(`${pad}  <observe value="${attr(char(o.value))}"${o.from !== undefined ? ` from="${attr(char(o.from))}"` : ''} to="${attr(text(o.to))}"/>`);
        lines.push(`${pad}</${node.type}>`);
        return;
      }
      case 'sequence':
      case 'markov': {
        if (node.gated) {
          refused.push('<wfc>: non si esporta ancora (il tileset e il campione non sono più nel programma compilato)');
          return;
        }
        if (node.grid) {
          const [map, ...rest] = node.children;
          if (map?.type !== 'map') {
            refused.push('una map senza la sua map');
            return;
          }
          writeMap(map, rest, size, pad, head, inner);
          return;
        }
        lines.push(`${pad}<${node.type}${head}>`, ...inner);
        for (const c of node.children) write(c, size, `${pad}  `, false);
        lines.push(`${pad}</${node.type}>`);
        return;
      }
      case 'map':
        writeMap(node, [], size, pad, head, inner);
        return;
      case 'pieces':
        inexact.push('<pieces>: i suoi nodi su tutta la griglia; col margine giusto la stessa forma, ma ogni pezzo aveva il suo generatore');
        lines.push(`${pad}<sequence${head}>`, ...inner);
        for (const c of node.children) write(c, size, `${pad}  `, false);
        lines.push(`${pad}</sequence>`);
        return;
      case 'conv': {
        const kernel = NEIGHBOURHOODS[node.neighborhood ?? 'moore'];
        if (!(flat ? FLAT_KERNELS : CUBE_KERNELS).has(kernel)) refused.push(`<convolution>: il vicinato ${kernel} non c’è nell’originale su una griglia ${flat ? 'piana' : 'di più strati'}`);
        const a = `${head} neighborhood="${kernel}"${given(node.steps) ? ` steps="${node.steps}"` : ''}${node.periodic ? ' periodic="True"' : ''}`;
        lines.push(`${pad}<convolution${a}>`, ...inner);
        for (const r of node.rules) lines.push(`${pad}  ${convLine(r)}`);
        lines.push(`${pad}</convolution>`);
        return;
      }
      case 'path':
        if (given(node.steps)) refused.push('<path>: steps è nostro');
        lines.push(`${pad}<path${head} from="${attr(text(node.from))}" to="${attr(text(node.to))}" on="${attr(text(node.on))}" color="${attr(char(node.color))}"${node.inertia ? ' inertia="True"' : ''}${node.longest ? ' longest="True"' : ''}${node.edges ? ' edges="True"' : ''}${node.vertices ? ' vertices="True"' : ''}/>`);
        if (inner.length) refused.push('una path come radice con le unioni');
        return;
      case 'convchain': {
        if (!flat) refused.push('<convchain>: su più strati è nostra (l’originale la fa solo su una griglia piana)');
        const name = `sample${Object.keys(samples).length + 1}`;
        samples[name] = node;
        const a = `${head} sample="${name}" n="${node.n}"${given(node.temperature) ? ` temperature="${num(node.temperature)}"` : ''} on="${attr(char(node.on))}" black="${attr(char(node.black))}" white="${attr(char(node.white))}"${given(node.steps) ? ` steps="${node.steps}"` : ''}${node.symmetry ? ` symmetry="${symmetry(node.symmetry, '<convchain>')}"` : ''}`;
        lines.push(`${pad}<convchain${a}/>`);
        return;
      }
      case 'wfc':
        refused.push('<wfc>: non si esporta ancora (il tileset e il campione non sono più nel programma compilato)');
        return;
      case 'shape':
        refused.push(`<${node.shape}>: una forma dopo la prima regola (l’originale non ha coordinate assolute; solo quelle in testa diventano la griglia di partenza)`);
        return;
    }
  };
  const writeMap = (map: Extract<Node3, { type: 'map' }>, rest: Node3[], size: Vec3, pad: string, head: string, inner: string[]) => {
    if (map.clear === false) refused.push('<map clear="False">: è nostra');
    const d = map.divide ?? [1, 1, 1];
    const scale = map.scale.map((n, i) => (d[i] === 1 ? String(n) : `${n}/${d[i]}`)).join(' ');
    const next = map.scale.map((n, i) => Math.trunc((size[i] * n) / d[i])) as Vec3;
    const sym = (size[2] === 1 ? SQUARE : CUBE)[map.symmetry ?? 'xy'];
    if (sym === undefined) refused.push(`<map>: la simmetria «${map.symmetry}» non c’è nell’originale su una griglia di più strati`);
    // The map's own grid takes every value, and its unions (the original reads them on it).
    const a = `${head ? head : ` values="${attr(values)}"`} scale="${scale}" symmetry="${sym ?? '(xy)'}"`;
    lines.push(`${pad}<map${a}>`, ...(inner.length ? inner : unionLines(`${pad}  `)));
    for (const r of map.rules ?? []) {
      if (r.symmetry) refused.push('<map>: una regola con la sua simmetria (l’originale vi legge quella della map)');
      lines.push(`${pad}  ${ruleLine(r, false, () => '')}`);
    }
    for (const c of rest) write(c, next, `${pad}  `, false);
    lines.push(`${pad}</map>`);
  };
  const ruleLine = (r: Rule3, withP: boolean, sym: (s: Sym) => string): string =>
    `<rule in="${attr(pattern(r.in))}" out="${attr(pattern(r.out))}"${withP && given(r.p) && r.p !== 1 ? ` p="${num(r.p)}"` : ''}${r.symmetry ? ` symmetry="${sym(r.symmetry)}"` : ''}/>`;
  const convLine = (r: ConvRule): string => {
    const sums = r.sums ?? (given(r.min) || given(r.max) ? Array.from({ length: (r.max ?? 26) - (r.min ?? 0) + 1 }, (_, i) => (r.min ?? 0) + i) : undefined);
    const around = r.neighbors && sums ? ` values="${attr(text(r.neighbors))}" sum="${sumText(sums)}"` : '';
    return `<rule in="${attr(char(r.in))}" out="${attr(char(r.out))}"${around}${given(r.p) && r.p !== 1 ? ` p="${num(r.p)}"` : ''}/>`;
  };
  const samples: Record<string, Extract<Node3, { type: 'convchain' }>> = {};

  if (prefix.length && program.type === 'sequence' && !program.children.length) refused.push('solo forme: il programma è la griglia di partenza, non c’è niente da far girare');
  else write(program, p.size, '', true);

  // What the game adds and the grid does not need.
  const marks = Object.values(p.palette).flatMap((e) => (['part', 'hidden', 'glow', 'alpha', 'area'] as const).filter((k) => e[k] !== undefined));
  if (marks.length) dropped.push(`<color>: ${[...new Set(marks)].join(', ')}`);
  if (model.animations.length) dropped.push(`${model.animations.length} <animation>`);
  if (model.actions.length) dropped.push(`${model.actions.length} <action>`);
  if (model.sound) dropped.push('<sound>');
  if (opts.source && /<worn\b/.test(opts.source)) dropped.push('<worn>');
  if (model.vpt !== undefined) dropped.push('vpt');
  if (model.under !== undefined) dropped.push('under');
  if (refused.length) return { refused: [...new Set(refused)] };

  const name = (opts.name ?? p.name ?? 'Export').normalize('NFD').replace(/[^A-Za-z0-9_-]+/g, '') || 'Export';
  const colours = alphabet.slice(1).flatMap((ch) => {
    const colour = p.palette[ch]?.color ?? MJ_PALETTE[ch]?.color;
    return colour ? [`  <color symbol="${attr(char(ch))}" value="${colour.replace(/^#/, '').toLowerCase()}"/>`] : [];
  });
  const sizeAttrs = Z === 1 ? `length="${X}" width="${Y}"` : `length="${X}" width="${Y}" height="${Z}" d="3"`;
  const modelLine = colours.length ? [`<model name="${name}" ${sizeAttrs}>`, ...colours, '</model>'].join('\n') : `<model name="${name}" ${sizeAttrs}/>`;
  const files: Record<string, string> = {};
  const pictures: Record<string, Uint8Array> = {};
  for (const [k, node] of Object.entries(samples)) {
    const [w, h] = node.sampleSize;
    const rows: string[] = [];
    for (let y = 0; y < h; y++) rows.push([...node.sample.slice(y * w, (y + 1) * w)].map((c) => (c === '1' ? char(node.white) : char(node.black))).join(''));
    files[`${k}.txt`] = `${rows.join('/\n')}\n`;
    pictures[k] = samplePng(node.sample, w, h);
  }
  const symbols: Record<string, string> = {};
  for (const [engine, shown] of chars) symbols[engine === AIR ? symbolName(bg) : symbolName(engine)] = shown;
  return {
    name,
    xml: `${lines.join('\n')}\n`,
    model: modelLine,
    size: [X, Y, Z],
    ...(start !== undefined ? { start } : {}),
    files,
    pictures,
    symbols,
    dropped,
    inexact: [...new Set(inexact)],
  };
}

/** The start grid of an export as the bench's Program.cs reads it: a row per line, a blank line between layers, from the bottom. */
export function startText(e: Pick<MjExport, 'start' | 'size'>): string | undefined {
  if (e.start === undefined) return undefined;
  const [X, Y, Z] = e.size;
  const out: string[] = [];
  for (let z = 0; z < Z; z++) {
    for (let y = 0; y < Y; y++) out.push(e.start.slice(z * X * Y + y * X, z * X * Y + (y + 1) * X));
    if (z < Z - 1) out.push('');
  }
  return `${out.join('\n')}\n`;
}

/** The start grid as MagicaVoxel's .vox (SIZE, XYZI, RGBA), the empty cell left out; undefined past `VOX_SIDE` a side or without one. */
export function startVox(e: Pick<MjExport, 'start' | 'size' | 'model' | 'xml'>): Uint8Array | undefined {
  if (e.start === undefined) return undefined;
  const [X, Y, Z] = e.size;
  if (X > VOX_SIDE || Y > VOX_SIDE || Z > VOX_SIDE) return undefined;
  const colours = new Map<string, string>();
  for (const m of e.model.matchAll(/<color symbol="([^"]+)" value="([0-9a-f]{6})"/g)) colours.set(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&amp;/g, '&'), m[2]);
  // The value of every character is its index in the order the characters first appear after the empty one (the first of the grid).
  const background = backgroundOf(e);
  const order: string[] = [];
  const voxels: number[] = [];
  for (let i = 0; i < e.start.length; i++) {
    const ch = e.start[i];
    if (ch === background) continue;
    let k = order.indexOf(ch);
    if (k < 0) k = order.push(ch) - 1;
    voxels.push(i % X, Math.floor(i / X) % Y, Math.floor(i / (X * Y)), k + 1);
  }
  const chunk = (id: string, body: number[]): number[] => [...[...id].map((c) => c.charCodeAt(0)), ...int(body.length), ...int(0), ...body];
  const size = chunk('SIZE', [...int(X), ...int(Y), ...int(Z)]);
  const xyzi = chunk('XYZI', [...int(voxels.length / 4), ...voxels]);
  const rgba: number[] = [];
  for (let k = 0; k < 256; k++) {
    const hex = colours.get(order[k] ?? '') ?? '808080';
    rgba.push(parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), 255);
  }
  const palette = chunk('RGBA', rgba);
  const children = [...size, ...xyzi, ...palette];
  return Uint8Array.from([...[...'VOX '].map((c) => c.charCodeAt(0)), ...int(150), ...[...'MAIN'].map((c) => c.charCodeAt(0)), ...int(0), ...int(children.length), ...children]);
}

/** The empty cell's character of an export: the first value of its root. */
function backgroundOf(e: Pick<MjExport, 'xml'>): string {
  const v = /values="([^"]+)"/.exec(e.xml)?.[1] ?? '';
  return v.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&amp;/g, '&')[0] ?? '';
}

const int = (n: number): number[] => [n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff];

/** A convchain's sample as a PNG the original reads: white (0xffffffff) where the sample says `1`, black elsewhere. */
function samplePng(sample: string, w: number, h: number): Uint8Array {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const v = sample[i] === '1' ? 255 : 0;
    data.set([v, v, v, 255], i * 4);
  }
  return encodePng({ w, h, data });
}
