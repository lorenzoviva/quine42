// The migration 0.10 → 0.11 measured (T533, A1-8, ADR-0278; docs/design/markov-allineamento.md § 6, lab/banco/conformita/migrazione.md):
// every program of the seed, or of the universes on the disk, before and after `portProgram` (src/mj/port.ts), as the game makes its forms
// (`Forms.request`: the box, the cellar, the files it reads, its time):
// - the program of before under the flow of before (`semantics: 'ours'`) and the one ported, under the same flow: the rewrites are exact
//   under ours where they say so (the sequences opened, the rules that never changed anything gone, the inputs narrowed to what changes,
//   `d`, the convolution's steps), and only the weights as copies, the paths with one step and the rules split draw otherwise;
// - the ported program under the original's semantics (the contract 0.11): whether it ends in its time, its steps, which node repeats;
// - a program that draws nothing at random (the same grid on every seed, before and after) gives after the grid of before, voxel for voxel;
// - the validator of the models (`modelErrors`, as the Sculptor's programs pass it) on the ported program, under the contract 0.11;
// - what the port left (the loops of a `markov` with a branch inside, to rewrite by hand) and what does not hold: the programs to sculpt
//   again, with the command that queues them for the Sculptor (`npm run genera -- <universo> --rigenera modelli --tipi …`).
//
//   npx vite-node lab/scripts/migrazione-0-11.ts -- [--seme] [--universi <cartella>…] [--semi 1,2] [--solo id,…] [--tempo ms] [--md f] [--json f]
//
// Without a source, the seed's (universe/models/, which this task ported: compared there with its text at the tag or commit `--prima`, the
// seed of 0.10, `git show <ref>:universe/models/…`). `--universi` reads the models/ of each universe in the folder (all its programs: the
// seed's copies too, as the migration ports them). Offline: no models, no browser; nothing written but the files said.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { FormCache, Forms, InlineRunner, MODEL_TIME, type FormRequest, type ModelInfo } from '../../src/kernel/forms';
import { modelErrors } from '../../src/kernel/validator';
import { Mj3Error, describe, run, type Node3, type Program3, type RunWatch } from '../../src/mj/engine';
import { compileMjx } from '../../src/mj/model';
import { portProgram, type PortNote } from '../../src/mj/port';
import type { Semantics } from '../../src/mj/random';
import { FORM_RUN_LIMITS, MAX_FORM_TIME } from '../../src/mj/run';

const args = process.argv.slice(2).filter((a) => a !== '--');
const flag = (k: string) => args.includes(`--${k}`);
const opt = (k: string) => (args.includes(`--${k}`) ? args[args.indexOf(`--${k}`) + 1] : undefined);
const many = (k: string) => args.flatMap((a, i) => (a === `--${k}` ? [args[i + 1]] : []));
const SEEDS = (opt('semi') ?? '1,2').split(',').map(Number);
const ONLY = opt('solo')?.split(',');
const DEADLINE = opt('tempo') ? Number(opt('tempo')) : undefined;
const BEFORE = opt('prima') ?? 'HEAD';
const ROOT = path.resolve(__dirname, '../..');
const FORM_STEPS = 5_000_000;

interface Outcome {
  hash: string;
  finished: boolean;
  steps: number;
  ms: number;
  busiest?: string;
  error?: string;
}

function outcome(xml: string, q: FormRequest, semantics: Semantics, seed: number): Outcome {
  const deadline = DEADLINE ?? Math.min(q.tempo ?? MODEL_TIME, MAX_FORM_TIME);
  const t0 = performance.now();
  const steps = new Map<Node3, number>();
  const watch: RunWatch = { start() {}, step: (s) => void steps.set(s.node, (steps.get(s.node) ?? 0) + 1) };
  try {
    const m = compileMjx(xml, { ...(q.size ? { size: q.size } : {}), ...(typeof q.base === 'number' ? { base: q.base } : {}), ...(q.files ? { files: q.files, ...(q.model ? { self: q.model } : {}) } : {}), semantics });
    const r = run(m.program as Program3, seed, FORM_STEPS, FORM_RUN_LIMITS, { deadline, watch });
    const g = r.grid;
    const hash = createHash('sha1').update(`${g.X}x${g.Y}x${g.Z}|${g.alphabet.join('')}|`).update(g.cells).digest('hex').slice(0, 16);
    const [node] = [...steps].reduce((a, b) => (b[1] > a[1] ? b : a), [undefined as Node3 | undefined, 0] as [Node3 | undefined, number]);
    return { hash, finished: r.finished, steps: r.steps, ms: performance.now() - t0, ...(node && !r.finished ? { busiest: `${node.type} ${describe(node) ?? ''}`.trim().slice(0, 80) } : {}) };
  } catch (e) {
    if (!(e instanceof Mj3Error)) throw e;
    return { hash: '', finished: false, steps: 0, ms: performance.now() - t0, error: e.message.slice(0, 140) };
  }
}

export interface Row {
  where: string;
  id: string;
  cls: string;
  done: PortNote[];
  left: PortNote[];
  /** Before, under ours; after, under ours; after, under the original's: seed by seed. */
  before: Outcome[];
  oursAfter: Outcome[];
  after: Outcome[];
  /** The validator's reasons on the ported program (the contract 0.11), empty when it holds; before, on the program of before under ours. */
  errors: string[];
  errorsBefore: string[];
  /** The seed's: written by hand beside the port (a loop rewritten, T533). */
  byHand?: boolean;
}

const EXACT = new Set(['d2', 'sequence', 'moved', 'no-op', 'convolution', 'p-zero', 'p-dropped']);

/** A models/ folder's files. */
function filesOf(dir: string): Record<string, string> {
  const files: Record<string, string> = {};
  for (const f of fs.readdirSync(dir)) if (/\.(xml|txt|json)$/.test(f)) files[`models/${f}`] = fs.readFileSync(path.join(dir, f), 'utf8');
  return files;
}

/** The files with every program ported (as the migration does), and what the port said of each. */
function ported(files: Record<string, string>): { files: Record<string, string>; notes: Map<string, { done: PortNote[]; left: PortNote[] }> } {
  const out = { ...files };
  const notes = new Map<string, { done: PortNote[]; left: PortNote[] }>();
  for (const [p, text] of Object.entries(files)) {
    if (!/^models\/[^/]+\.xml$/.test(p)) continue;
    const r = portProgram(text, files);
    out[p] = r.xml;
    notes.set(p.slice(7, -4), { done: r.done, left: r.left });
  }
  return { files: out, notes };
}

function measure(where: string, before: Record<string, string>, after?: Record<string, string>): Row[] {
  const port = after ? { files: after, notes: new Map<string, { done: PortNote[]; left: PortNote[] }>() } : ported(before);
  if (after) for (const [p, text] of Object.entries(before)) if (/^models\/[^/]+\.xml$/.test(p)) { const r = portProgram(text, before); port.notes.set(p.slice(7, -4), { done: r.done, left: r.left }); }
  const index = JSON.parse(before['models/index.json'] ?? '{}') as Record<string, ModelInfo>;
  const formsBefore = new Forms(new InlineRunner(new FormCache()));
  formsBefore.load(before);
  const formsAfter = new Forms(new InlineRunner(new FormCache()));
  formsAfter.load(port.files);
  const rows: Row[] = [];
  for (const [id, info] of Object.entries(index)) {
    const xml = before[`models/${id}.xml`];
    const xmlAfter = port.files[`models/${id}.xml`];
    if (!xml || !xmlAfter || /^\s*<tileset\b/.test(xml.replace(/<!--[\s\S]*?-->/g, ''))) continue;
    if (ONLY && !ONLY.includes(id)) continue;
    const sound = info.class === 'sound' || /<sound\b/.test(xml);
    const qb = (s: number) => (sound ? ({ xml, seed: s, vpt: 1 } as FormRequest) : formsBefore.request(id, s));
    const qa = (s: number) => (sound ? ({ xml: xmlAfter, seed: s, vpt: 1 } as FormRequest) : formsAfter.request(id, s));
    if (!qb(1) || !qa(1)) continue;
    const notes = port.notes.get(id) ?? { done: [], left: [] };
    const row: Row = { where, id, cls: info.class ?? '?', ...notes, before: [], oursAfter: [], after: [], errors: [], errorsBefore: [], ...(after && portProgram(xml, before).xml !== xmlAfter ? { byHand: true } : {}) };
    for (const s of SEEDS) {
      row.before.push(outcome(qb(s)!.xml, qb(s)!, 'ours', s));
      row.oursAfter.push(outcome(qa(s)!.xml, qa(s)!, 'ours', s));
      row.after.push(outcome(qa(s)!.xml, qa(s)!, 'mj', s));
    }
    const q = qa(1)!;
    const q0 = qb(1)!;
    const time = DEADLINE ?? Math.min(q.tempo ?? MODEL_TIME, MAX_FORM_TIME);
    const strip = (e: string) => e.replace(/^models\/[^:]+: /, '');
    row.errors = modelErrors(`models/${id}.xml`, q.xml, time, sound ? undefined : q.size, q.files, { ...(typeof q.base === 'number' ? { base: q.base } : {}) }).map(strip);
    row.errorsBefore = modelErrors(`models/${id}.xml`, q0.xml, time, sound ? undefined : q0.size, q0.files, { ...(typeof q0.base === 'number' ? { base: q0.base } : {}), semantics: 'ours' }).map(strip);
    rows.push(row);
    process.stderr.write(`${where}/${id} ${row.after.every((o) => o.finished) ? 'finisce' : 'NON finisce'}${row.errors.length ? ' · ' + row.errors[0].slice(0, 80) : ''}\n`);
  }
  return rows;
}

/** The seed's models/ of before (the contract 0.10) from git, beside today's. */
function seedBefore(): Record<string, string> {
  const files: Record<string, string> = {};
  const list = execFileSync('git', ['ls-tree', '--name-only', BEFORE, 'universe/models/'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
  for (const p of list) if (/\.(xml|txt|json)$/.test(p)) files[`models/${path.basename(p)}`] = execFileSync('git', ['show', `${BEFORE}:${p}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });
  return files;
}

function universeDirs(): Array<{ name: string; dir: string }> {
  return many('universi').flatMap((u) => {
    const root = path.resolve(u);
    if (fs.existsSync(path.join(root, 'models'))) return [{ name: path.basename(root), dir: path.join(root, 'models') }];
    return fs.existsSync(root) ? fs.readdirSync(root).filter((n) => !n.startsWith('.') && fs.existsSync(path.join(root, n, 'models'))).sort().map((n) => ({ name: n, dir: path.join(root, n, 'models') })) : [];
  });
}

const same = (a: Outcome[]) => a.every((o) => o.hash && o.hash === a[0].hash);
const exactOnly = (r: Row) => r.done.every((n) => EXACT.has(n.kind));
const cellText = (s: string) => s.replace(/\|/g, '\\|');

export function report(rows: Row[]): string {
  const out: string[] = ['# La migrazione 0.10 → 0.11, misurata (T533)', '', `Semi ${SEEDS.join(', ')}; il tempo di ogni programma è quello del gioco${DEADLINE ? ` (qui ${DEADLINE} ms)` : ''}.`, ''];
  const groups = [...new Set(rows.map((r) => r.where))];
  out.push('| dove | programmi | riscritti | uguali col flusso di prima (riscritture esatte) | finiscono con la semantica dell’originale | non tirano a caso: la griglia di prima | lasciati a mano | non reggono (validatore), e reggevano prima |', '|---|---|---|---|---|---|---|---|');
  for (const w of groups) {
    const rs = rows.filter((r) => r.where === w);
    const rewritten = rs.filter((r) => r.done.length);
    const exact = rewritten.filter(exactOnly);
    const exactSame = exact.filter((r) => r.before.every((o, k) => o.hash === r.oursAfter[k].hash));
    const ends = rs.filter((r) => r.after.every((o) => o.finished));
    const fixed = rs.filter((r) => same(r.before) && same(r.after) && r.before.every((o) => o.finished));
    const fixedSame = fixed.filter((r) => r.before[0].hash === r.after[0].hash);
    const left = rs.filter((r) => r.left.length);
    const broken = rs.filter((r) => r.errors.length && !r.errorsBefore.length);
    out.push(`| ${w} | ${rs.length} | ${rewritten.length} | ${exactSame.length} su ${exact.length} | ${ends.length} | ${fixedSame.length} su ${fixed.length} | ${left.length} | ${broken.length} |`);
  }
  const kinds = new Map<string, number>();
  for (const r of rows) for (const n of r.done) kinds.set(n.kind, (kinds.get(n.kind) ?? 0) + 1);
  out.push('', '**Le riscritture**: ' + [...kinds].map(([k, n]) => `${k} ${n}`).join(', ') + '.', '');
  const notExact = rows.filter((r) => r.done.length && exactOnly(r) && !r.before.every((o, k) => o.hash === r.oursAfter[k].hash));
  if (notExact.length) out.push('**Riscritture esatte che col flusso di prima cambiano la griglia** (un difetto della migrazione):', '', ...notExact.map((r) => `- ${r.where}/${r.id}: ${r.done.map((n) => n.kind).join(', ')}`), '');
  const fixedDiff = rows.filter((r) => same(r.before) && same(r.after) && r.before.every((o) => o.finished) && r.before[0].hash !== r.after[0].hash);
  if (fixedDiff.length) out.push('**Programmi che non tirano a caso con un’altra griglia dopo**:', '', ...fixedDiff.map((r) => `- ${r.where}/${r.id}: ${r.done.map((n) => n.kind).join(', ') || 'nessuna riscrittura'}`), '');
  const loops = rows.filter((r) => !r.after.every((o) => o.finished));
  out.push('**Non finiscono nel loro tempo con la semantica dell’originale**:', '');
  if (!loops.length) out.push('nessuno.', '');
  else out.push('| dove | programma | prima (noi) | dopo (originale) | il nodo che si ripete |', '|---|---|---|---|---|', ...loops.map((r) => `| ${r.where} | ${r.id} | ${r.before.map((o) => (o.finished ? `${o.steps}` : o.error ? 'errore' : 'non finisce')).join(', ')} | ${r.after.map((o) => (o.finished ? `${o.steps}` : o.error ? `errore: ${cellText(o.error)}` : `${o.steps} passi, ${Math.round(o.ms)} ms`)).join(', ')} | ${cellText(r.after.find((o) => o.busiest)?.busiest ?? '')} |`), '');
  const left = rows.filter((r) => r.left.length);
  out.push('**Lasciati a mano dalla migrazione**:', '');
  out.push(...(left.length ? left.map((r) => `- ${r.where}/${r.id}${r.byHand ? ' (riscritto a mano)' : ''}: ${[...new Set(r.left.map((n) => `riga ${n.line}, ${n.what.split(':')[0]}`))].join('; ')}`) : ['nessuno.']), '');
  const broken = rows.filter((r) => r.errors.length && !r.errorsBefore.length);
  out.push('**Non reggono il validatore dopo la migrazione, e reggevano prima**:', '');
  out.push(...(broken.length ? broken.map((r) => `- ${r.where}/${r.id}: ${cellText(r.errors[0])}`) : ['nessuno.']), '');
  const old = rows.filter((r) => r.errors.length && r.errorsBefore.length);
  if (old.length) out.push('**Non reggevano già prima** (col flusso di prima):', '', ...old.map((r) => `- ${r.where}/${r.id}: ${cellText(r.errorsBefore[0])}`), '');
  const healed = rows.filter((r) => !r.errors.length && r.errorsBefore.length);
  if (healed.length) out.push('**Reggono dopo, e prima no**:', '', ...healed.map((r) => `- ${r.where}/${r.id}: prima ${cellText(r.errorsBefore[0])}`), '');
  for (const w of groups) {
    const ids = rows.filter((r) => r.where === w && ((r.errors.length && !r.errorsBefore.length) || !r.after.every((o) => o.finished)) && r.cls !== 'sound').map((r) => r.id);
    if (ids.length && w !== 'seme') out.push(`Allo Scultore, per «${w}»: \`npm run genera -- ${w} --rigenera modelli --tipi ${ids.join(',')}\``, '');
  }
  return out.join('\n');
}

function main(): void {
  const rows: Row[] = [];
  const unis = universeDirs();
  if (flag('seme') || !unis.length) {
    // The seed of before from git; today's when this task ported it (it differs), else ported here as the migration ports a universe.
    const before = seedBefore();
    const now = filesOf(path.join(ROOT, 'universe/models'));
    rows.push(...measure('seme', before, Object.keys(now).some((p) => now[p] !== before[p]) ? now : undefined));
  }
  for (const u of unis) rows.push(...measure(u.name, filesOf(u.dir)));
  const text = report(rows);
  if (opt('md')) fs.writeFileSync(opt('md')!, text + '\n');
  if (opt('json')) fs.writeFileSync(opt('json')!, JSON.stringify(rows, null, 1) + '\n');
  console.log(text);
}

if (!process.env.VITEST) main();
