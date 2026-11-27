// The performance of the aligned engine (T532, A1-7 of T500's chain, docs/design/markov-allineamento.md § 7.4 and § 8): every program
// run as the game makes its forms (`runForm`: the box, the cellar, the files it reads, its time, the form limits), once with our semantics
// and once with the switch of the original's on (`compileMjx(…, { semantics: 'mj' })`, ADR-0263), seed by seed, interleaved so that a busy
// machine weighs on both alike. For each run: the time, the steps, whether it ends and how (the root found nothing, the time, the steps),
// and the memory the run leaves (the heap and the array buffers over what was there before it, after a collection: with `--expose-gc`).
// The programs are today's, not migrated (A1-8): a program that under the original's semantics never ends because of what it means (a
// `sequence` inside a `map` that repeats, a rule that changes nothing in a `prl`…) is told apart from one that is only slow.
//
//   node --expose-gc node_modules/vite-node/dist/cli.mjs lab/scripts/prestazioni-mj.ts -- [--seme] [--universi <cartella>] [--mxgmn] [--sito]
//        [--semi 1,2] [--solo id,id] [--tempo ms] [--solo-mj] [--md f] [--json f]
//
// Without a source, the seed's. `--universi` reads the models/ of each universe in the folder (only the programs that are not the seed's);
// `--mxgmn` the 36 3D models of the original's repository from their own text (`original`, T531) at the box and steps of models.xml;
// `--sito` the two programs of the site's futuristic skin on a `Stepper` (the lights of the lettering and the maze, ADR-0164), ticks per
// millisecond. `--tempo` gives every run that deadline instead of the game's (to see how long what does not end in time takes).
// Offline: no models, no browser; reads the universes given, writes only the files said.

import fs from 'node:fs';
import path from 'node:path';
import { Forms, InlineRunner, FormCache, MODEL_TIME, type ModelInfo, type FormRequest } from '../../src/kernel/forms';
import { createHash } from 'node:crypto';
import { Mj3Error, Stepper, describe, run, type Grid3, type Node3, type Program3, type RunResult, type RunWatch } from '../../src/mj/engine';
import { compileMjx, mjxIncludes } from '../../src/mj/model';
import { FORM_RUN_LIMITS, MAX_FORM_TIME, MJX_LIMITS } from '../../src/mj/run';
import type { Semantics } from '../../src/mj/random';
import { REPO_3D } from '../banco/conformita/casi';
import { OFFICIAL_FILES } from '../mjx/official/index';
import { PROGRAM as LIGHTS_PROGRAM } from '../../site/skins/futuristica/lights-mj';
import { MAZE_PROGRAM } from '../../site/skins/futuristica/program';
import { STATES, letteringSurface, restingStates, stripeSurface, type Surface } from '../../site/skins/futuristica/surface';

const args = process.argv.slice(2).filter((a) => a !== '--');
const flag = (k: string) => args.includes(`--${k}`);
const opt = (k: string) => (args.includes(`--${k}`) ? args[args.indexOf(`--${k}`) + 1] : undefined);
const many = (k: string) => args.flatMap((a, i) => (a === `--${k}` ? [args[i + 1]] : []));
const SEEDS = (opt('semi') ?? '1,2').split(',').map(Number);
const ONLY = opt('solo')?.split(',');
const DEADLINE = opt('tempo') ? Number(opt('tempo')) : undefined;
const ROOT = path.resolve(__dirname, '../..');
const gc = (globalThis as { gc?: () => void }).gc;

// ---------------------------------------------------------------- one run

export interface Run {
  ms: number;
  steps: number;
  /** The grid it made. */
  box: string;
  /** The grid's fingerprint (sha1 of its size, alphabet and cells): two engines that should make the same run, compared. */
  hash: string;
  /** The leaf node that took most steps, and its share of them: who repeats in a run that does not end. */
  busiest?: { node: string; share: number };
  /**
   * Times the grid's log went past its length in a step of a rule node (not a `map`, a `wfc` or `pieces`, which make the grid anew): there
   * the lists of the nodes are found again by a scan, the one place a run under the original's semantics leaves it (ADR-0268, point 7).
   */
  overflows: number;
  /** `fine`: the root found nothing; `tempo`: the deadline; `passi`: the step budget; `errore`: the engine said no. */
  end: 'fine' | 'tempo' | 'passi' | 'errore';
  /** MB the run leaves on the heap and in array buffers over what was there before (the grid, the census, the lists, the masks). */
  heap: number;
  buffers: number;
  error?: string;
}

const MB = 1e6;

const failed = (e: unknown, ms = 0): Run => {
  if (!(e instanceof Mj3Error)) throw e;
  return { ms, steps: 0, box: '', hash: '', end: 'errore', heap: 0, buffers: 0, overflows: 0, error: e.message.slice(0, 120) };
};

/**
 * Runs a compiled program as `runForm` does, timed, with the memory it leaves; a watch counts the steps of each leaf node (it asks nothing
 * of the run: a watched run is the same run, ADR-0118).
 */
function timed(go: (watch: RunWatch) => RunResult, deadline: number, maxSteps: number): Run {
  const steps = new Map<Node3, number>();
  let overflows = 0;
  const watch: RunWatch = {
    start() {},
    step: (s) => {
      steps.set(s.node, (steps.get(s.node) ?? 0) + 1);
      if (s.grid.epoch !== s.epoch && s.node.type !== 'map' && s.node.type !== 'wfc' && s.node.type !== 'pieces') overflows++;
    },
  };
  gc?.();
  const m0 = process.memoryUsage();
  const t0 = performance.now();
  try {
    const r = go(watch);
    const ms = performance.now() - t0;
    const m1 = process.memoryUsage();
    const end = r.finished ? 'fine' : r.steps >= maxSteps ? 'passi' : 'tempo';
    const g = r.grid;
    const hash = createHash('sha1').update(`${g.X}x${g.Y}x${g.Z}|${g.alphabet.join('')}|`).update(g.cells).digest('hex').slice(0, 16);
    const [node, n] = [...steps].reduce((a, b) => (b[1] > a[1] ? b : a), [undefined as Node3 | undefined, 0] as [Node3 | undefined, number]);
    const total = [...steps.values()].reduce((a, b) => a + b, 0);
    void deadline;
    return {
      ms,
      steps: r.steps,
      box: `${g.X}×${g.Y}×${g.Z}`,
      hash,
      end,
      heap: (m1.heapUsed - m0.heapUsed) / MB,
      buffers: (m1.arrayBuffers - m0.arrayBuffers) / MB,
      overflows,
      ...(node && total ? { busiest: { node: `${node.type} ${describe(node) ?? ''}`.trim().slice(0, 90), share: n / total } } : {}),
    };
  } catch (e) {
    return failed(e, performance.now() - t0);
  }
}

// ---------------------------------------------------------------- the programs

export interface Program {
  where: string;
  id: string;
  /** The box, as the game makes it. */
  box: string;
  cells: number;
  /** Runs it with one semantics and one seed. */
  run(semantics: Semantics, seed: number): Run;
}

const FORM_STEPS = 5_000_000;

/** A program of a models/ folder as the game asks for it (`Forms.request`): its box, its base, the files it reads, its time. */
function formProgram(where: string, id: string, forms: Forms): Program | undefined {
  const q0 = forms.request(id, 1);
  if (!q0) return undefined;
  const size = q0.size;
  const box = size ? `${size[0]}×${size[1]}×${size[2]}` : '(programma)';
  return {
    where,
    id,
    box,
    cells: size ? size[0] * size[1] * size[2] : 0,
    run(semantics, seed) {
      const q = forms.request(id, seed) as FormRequest;
      const deadline = DEADLINE ?? Math.min(q.tempo ?? MODEL_TIME, MAX_FORM_TIME);
      let m: ReturnType<typeof compileMjx>;
      try {
        m = compileMjx(q.xml, { ...(q.size ? { size: q.size } : {}), ...(typeof q.base === 'number' ? { base: q.base } : {}), ...(q.files ? { files: q.files, ...(q.model ? { self: q.model } : {}) } : {}), semantics });
      } catch (e) {
        return failed(e);
      }
      return timed((watch) => run(m.program as Program3, seed, FORM_STEPS, FORM_RUN_LIMITS, { deadline, watch }), deadline, FORM_STEPS);
    },
  };
}

function modelsOf(where: string, dir: string, skip: (id: string, xml: string) => boolean = () => false): Program[] {
  const files: Record<string, string> = {};
  for (const f of fs.readdirSync(dir)) if (/\.(xml|txt|json)$/.test(f)) files[`models/${f}`] = fs.readFileSync(path.join(dir, f), 'utf8');
  const index = JSON.parse(files['models/index.json'] ?? '{}') as Record<string, ModelInfo>;
  const forms = new Forms(new InlineRunner(new FormCache()));
  forms.load(files);
  const out: Program[] = [];
  for (const [id, info] of Object.entries(index)) {
    const xml = files[`models/${id}.xml`];
    if (!xml || info.class === 'sound' || info.class === 'suono' || /<sound\b/.test(xml) || /^\s*<tileset\b/.test(xml.replace(/<!--[\s\S]*?-->/g, ''))) continue;
    if (ONLY && !ONLY.includes(id)) continue;
    if (skip(id, xml)) continue;
    const p = formProgram(where, id, forms);
    if (p) out.push(p);
  }
  return out;
}

const SEED_DIR = path.join(ROOT, 'universe/models');
const seedTexts = new Map(fs.readdirSync(SEED_DIR).filter((f) => f.endsWith('.xml')).map((f) => [f.slice(0, -4), fs.readFileSync(path.join(SEED_DIR, f), 'utf8')]));

function universeDirs(): Array<{ name: string; dir: string }> {
  return many('universi').flatMap((u) => {
    const root = path.resolve(u);
    if (fs.existsSync(path.join(root, 'models'))) return [{ name: path.basename(root), dir: path.join(root, 'models') }];
    return fs.existsSync(root) ? fs.readdirSync(root).filter((n) => !n.startsWith('.') && fs.existsSync(path.join(root, n, 'models'))).sort().map((n) => ({ name: n, dir: path.join(root, n, 'models') })) : [];
  });
}

/** The 3D models of the original's repository, from their own text, at the box and steps of models.xml (both semantics read the same text). */
function mxgmnPrograms(): Program[] {
  return REPO_3D.filter((m) => !ONLY || ONLY.includes(m.name)).map((m) => {
    const xml = fs.readFileSync(path.join(ROOT, 'lab/banco/conformita/mxgmn', `${m.name}.xml`), 'utf8');
    const files = mjxIncludes(xml, (f) => OFFICIAL_FILES[f], { original: true });
    const steps = m.steps > 0 ? m.steps : FORM_STEPS;
    return {
      where: 'mxgmn',
      id: m.name,
      box: m.size.join('×'),
      cells: m.size[0] * m.size[1] * m.size[2],
      run(semantics, seed) {
        const c = compileMjx(xml, { size: m.size, files, original: true, semantics });
        const deadline = DEADLINE ?? 60_000;
        return timed((watch) => run(c.program as Program3, seed, steps, MJX_LIMITS, { deadline, watch }), deadline, steps);
      },
    };
  });
}

// ---------------------------------------------------------------- the site's lights (a Stepper per page)

interface SiteRow {
  what: string;
  box: string;
  ticks: number;
  /** Milliseconds a tick, with each semantics. */
  ours: number;
  mj: number;
  /** Steps of the maze over the ticks. */
  steps: { ours: number; mj: number };
}

function lightsGrid(s: Surface): Grid3 {
  const X = s.X + 2;
  const Y = s.Y + 2;
  const cells = new Uint8Array(X * Y);
  const rest = restingStates(s);
  for (let y = 0; y < s.Y; y++) cells.set(rest.subarray(y * s.X, (y + 1) * s.X), (y + 1) * X + 1);
  return { X, Y, Z: 1, cells, alphabet: [...STATES], log: [], epoch: 0 };
}

function site(): SiteRow[] {
  const rows: SiteRow[] = [];
  const palette = (codes: string) => Object.fromEntries([...codes.slice(1)].map((c) => [c, {}]));
  // The lights: a tick is the program again from its first node (`tick`), as the page does at every frame.
  for (const [what, s] of [['le luci della scritta', letteringSurface()], ['le luci di una striscia', stripeSurface(240, 2)], ['le luci di una striscia larga', stripeSurface(480, 6)]] as const) {
    const ticks = 2000;
    const ms: Record<Semantics, number> = { ours: 0, mj: 0 };
    for (const sem of ['ours', 'mj'] as const) {
      const st = new Stepper(lightsGrid(s), { palette: palette(STATES), program: LIGHTS_PROGRAM, ...(sem === 'mj' ? { semantics: 'mj' as const } : {}) }, 7);
      for (let t = 0; t < 50; t++) st.tick(16);
      const t0 = performance.now();
      for (let t = 0; t < ticks; t++) st.tick(16);
      ms[sem] = (performance.now() - t0) / ticks;
    }
    rows.push({ what, box: `${s.X + 2}×${s.Y + 2}`, ticks, ours: ms.ours, mj: ms.mj, steps: { ours: 0, mj: 0 } });
  }
  // The maze: `advance` by the page's rooms a tick until it is done (a desktop's maze and a large one).
  for (const [X, Y] of [[151, 33], [301, 67]] as const) {
    const CODES = '.BWASP';
    const ms: Record<Semantics, number> = { ours: 0, mj: 0 };
    const steps: Record<Semantics, number> = { ours: 0, mj: 0 };
    let ticks = 0;
    for (const sem of ['ours', 'mj'] as const) {
      const cells = new Uint8Array(X * Y).fill(CODES.indexOf('B'));
      cells[(X >> 1) - ((X >> 1) % 2) + ((Y >> 1) - ((Y >> 1) % 2)) * X] = CODES.indexOf('W');
      const st = new Stepper({ X, Y, Z: 1, cells, alphabet: [...CODES], log: [], epoch: 0 }, { palette: palette(CODES), program: MAZE_PROGRAM, ...(sem === 'mj' ? { semantics: 'mj' as const } : {}) }, 3);
      const perTick = Math.max(6, Math.round((Math.ceil(X / 2) * Math.ceil(Y / 2)) / 40));
      let n = 0;
      const t0 = performance.now();
      while (st.advance(perTick) === perTick && n < 100_000) n++;
      ms[sem] = (performance.now() - t0) / (n + 1);
      steps[sem] = st.steps;
      ticks = Math.max(ticks, n + 1);
    }
    rows.push({ what: 'il labirinto', box: `${X}×${Y}`, ticks, ours: ms.ours, mj: ms.mj, steps });
  }
  return rows;
}

// ---------------------------------------------------------------- the report

export interface Row {
  where: string;
  id: string;
  box: string;
  cells: number;
  seed: number;
  ours?: Run;
  mj: Run;
}

const fmt = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${ms.toFixed(ms < 10 ? 1 : 0)} ms`);
const endText = (r: Run) => (r.end === 'fine' ? 'finisce' : r.end === 'tempo' ? 'il tempo' : r.end === 'passi' ? 'i passi' : `errore: ${r.error}`);

function main(): void {
  // From measures already taken (`--leggi a.json,b.json`): only the report, and the comparison.
  const read = opt('leggi');
  if (read) {
    const files = read.split(',').map((p) => JSON.parse(fs.readFileSync(p, 'utf8')) as { rows: Row[]; site?: SiteRow[] });
    const rows = files.flatMap((x) => x.rows);
    const siteRows = files.flatMap((x) => x.site ?? []);
    const before = opt('confronta')?.split(',').flatMap((p) => (JSON.parse(fs.readFileSync(p, 'utf8')) as { rows: Row[] }).rows);
    const md = report(rows, siteRows, before);
    if (opt('md')) fs.writeFileSync(opt('md')!, md);
    else console.log(md);
    return;
  }
  const programs: Program[] = [];
  const sources = ['seme', 'universi', 'mxgmn', 'sito'].filter(flag);
  if (flag('seme') || (!sources.length && !many('universi').length)) programs.push(...modelsOf('seme', SEED_DIR));
  for (const u of universeDirs()) programs.push(...modelsOf(u.name, u.dir, (id, xml) => seedTexts.get(id) === xml));
  if (flag('mxgmn')) programs.push(...mxgmnPrograms());
  if (!gc) console.log('(senza --expose-gc: la memoria è quella che la corsa lascia, senza una raccolta prima)');
  const rows: Row[] = [];
  const t0 = Date.now();
  for (const p of programs) {
    for (const seed of SEEDS) {
      const ours = flag('solo-mj') ? undefined : p.run('ours', seed);
      const mj = p.run('mj', seed);
      const box = mj.box || ours?.box || p.box;
      rows.push({ where: p.where, id: p.id, box, cells: p.cells, seed, ...(ours ? { ours } : {}), mj });
      console.log(
        `${p.where.padEnd(10)} ${`${p.id}#${seed}`.padEnd(40)} ${box.padEnd(13)}` +
          (ours ? ` noi ${fmt(ours.ms).padStart(9)} ${String(ours.steps).padStart(8)} passi ${endText(ours).padEnd(9)} ${ours.buffers.toFixed(0).padStart(5)} MB ·` : '') +
          ` mj ${fmt(mj.ms).padStart(9)} ${String(mj.steps).padStart(8)} passi ${endText(mj).padEnd(9)} ${mj.buffers.toFixed(0).padStart(5)} MB` +
          (ours && ours.ms > 1 ? ` · ×${(mj.ms / ours.ms).toFixed(2)}` : '') +
          (mj.end !== 'fine' && mj.busiest ? ` · ${mj.busiest.node} ${Math.round(100 * mj.busiest.share)}%` : '') +
          (mj.overflows ? ` · registro pieno ${mj.overflows}` : ''),
      );
    }
  }
  const siteRows = flag('sito') ? site() : [];
  for (const s of siteRows) console.log(`sito ${s.what} ${s.box}: noi ${s.ours.toFixed(3)} ms a tick, mj ${s.mj.toFixed(3)} ms a tick${s.steps.ours ? ` (passi ${s.steps.ours} e ${s.steps.mj})` : ''}`);
  console.log(`${rows.length} corse in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  const before = opt('confronta') ? (JSON.parse(fs.readFileSync(opt('confronta')!, 'utf8')) as { rows: Row[] }).rows : undefined;
  if (opt('md')) fs.writeFileSync(opt('md')!, report(rows, siteRows, before));
  if (opt('json')) fs.writeFileSync(opt('json')!, JSON.stringify({ seeds: SEEDS, deadline: DEADLINE ?? null, rows, site: siteRows }, null, 1));
  if (before) console.log('\n' + comparison(before, rows).join('\n'));
}

const key = (r: Row) => `${r.where}/${r.id}#${r.seed}`;
const memOf = (x: Run) => x.buffers + Math.max(0, x.heap);
const groupOf = (where: string) => (where === 'seme' || where === 'mxgmn' ? where : 'universi');
const cell = (s: string) => s.replace(/\|/g, '\\|');

/**
 * Two measures of the same programs (an engine before and after a change that must not move a voxel): every run that ended in both (the
 * root found nothing, or the steps ran out: not the time, which depends on the machine) with the same grid and the same steps, per
 * semantics; and, per source, the time of the runs that end in both semantics before and after.
 */
function comparison(before: Row[], after: Row[]): string[] {
  const was = new Map(before.map((r) => [key(r), r]));
  const differ: string[] = [];
  let same = 0;
  const time = new Map<string, { ours: number; before: number; after: number; memBefore: number; memAfter: number; n: number }>();
  for (const r of after) {
    const b = was.get(key(r));
    if (!b) continue;
    for (const sem of ['ours', 'mj'] as const) {
      const x = b[sem], y = r[sem];
      if (!x || !y || x.end === 'tempo' || y.end === 'tempo' || x.end === 'errore' || y.end === 'errore') continue;
      if (x.hash === y.hash && x.steps === y.steps && x.end === y.end) same++;
      else differ.push(`${key(r)} ${sem}: ${x.hash} ${x.steps} ${x.end} → ${y.hash} ${y.steps} ${y.end}`);
    }
    if (r.ours?.end === 'fine' && r.mj.end === 'fine' && b.mj.end === 'fine') {
      const g = groupOf(r.where);
      const t = time.get(g) ?? { ours: 0, before: 0, after: 0, memBefore: 0, memAfter: 0, n: 0 };
      t.n++;
      t.ours += r.ours.ms;
      t.before += b.mj.ms;
      t.after += r.mj.ms;
      t.memBefore = Math.max(t.memBefore, memOf(b.mj));
      t.memAfter = Math.max(t.memAfter, memOf(r.mj));
      time.set(g, t);
    }
  }
  const md = [`**Prima e dopo**: ${same} corse finite nelle due misure con la stessa griglia, gli stessi passi e la stessa fine, ${differ.length} diverse.`, ''];
  for (const d of differ) md.push(`- ${d}`);
  if (differ.length) md.push('');
  md.push('| dove | corse che finiscono con le due semantiche | noi | mj prima | mj dopo | memoria più alta con mj: prima, dopo |', '|---|---|---|---|---|---|');
  for (const [g, t] of time) md.push(`| ${g} | ${t.n} | ${fmt(t.ours)} | ${fmt(t.before)} | ${fmt(t.after)} | ${t.memBefore.toFixed(0)} MB, ${t.memAfter.toFixed(0)} MB |`);
  return md;
}

/**
 * The tables: per source, the runs that end, the time of those that end in both semantics, the slowest with the switch on, the memory; the
 * runs that change with the switch (twice the time and over 100 ms, or 50 MB more); the runs that do not end with it, by the node that
 * takes their steps (what the migration A1-8 rewrites); the site; and, with a measure of before, the comparison.
 */
export function report(rows: Row[], siteRows: SiteRow[] = [], before?: Row[]): string {
  const md: string[] = [];
  const groups = [...new Set(rows.map((r) => groupOf(r.where)))];
  md.push('| dove | corse | finiscono: noi, mj | con mj: il tempo, i passi, un errore | finite con le due: noi, mj | la più lenta con mj, finita | memoria più alta: noi, mj |', '|---|---|---|---|---|---|---|');
  for (const g of groups) {
    const rs = rows.filter((r) => groupOf(r.where) === g);
    const both = rs.filter((r) => r.ours?.end === 'fine' && r.mj.end === 'fine');
    const m = rs.map((r) => r.mj);
    const slow = both.reduce<Row | undefined>((a, b) => (!a || b.mj.ms > a.mj.ms ? b : a), undefined);
    const big = (xs: Run[]) => Math.max(0, ...xs.map(memOf));
    md.push(
      `| ${g} | ${rs.length} | ${rs.filter((r) => r.ours?.end === 'fine').length}, ${m.filter((x) => x.end === 'fine').length} | ${m.filter((x) => x.end === 'tempo').length}, ${m.filter((x) => x.end === 'passi').length}, ${m.filter((x) => x.end === 'errore').length} | ${fmt(both.reduce((a, r) => a + r.ours!.ms, 0))}, ${fmt(both.reduce((a, r) => a + r.mj.ms, 0))} | ${slow ? `${slow.where}/${slow.id}#${slow.seed} ${fmt(slow.mj.ms)}` : '—'} | ${big(rs.flatMap((r) => (r.ours ? [r.ours] : []))).toFixed(0)} MB, ${big(m).toFixed(0)} MB |`,
    );
  }
  md.push('', '**Le corse finite con le due semantiche che cambiano con l’interruttore** (il tempo più che raddoppia e supera 100 ms, o 50 MB in più):', '');
  md.push('| dove | programma | scatola | noi: tempo, passi, MB | mj: tempo, passi, MB |', '|---|---|---|---|---|');
  for (const r of rows) {
    const o = r.ours;
    if (!o || o.end !== 'fine' || r.mj.end !== 'fine') continue;
    if (!((r.mj.ms > 2 * o.ms && r.mj.ms > 100) || memOf(r.mj) > memOf(o) + 50)) continue;
    md.push(`| ${r.where} | ${r.id}#${r.seed} | ${r.box} | ${fmt(o.ms)}, ${o.steps}, ${memOf(o).toFixed(0)} | ${fmt(r.mj.ms)}, ${r.mj.steps}, ${memOf(r.mj).toFixed(0)} |`);
  }
  // The runs that do not end with the switch on, by the node that takes their steps.
  const loops = new Map<string, string[]>();
  for (const r of rows) {
    if (r.mj.end === 'fine' || r.mj.end === 'errore') continue;
    const k = r.mj.busiest?.node ?? '(nessun nodo)';
    loops.set(k, [...(loops.get(k) ?? []), `${r.where}/${r.id}#${r.seed}`]);
  }
  md.push('', '**Le corse che con l’interruttore non finiscono**, per il nodo che fa i loro passi (ciò che la migrazione riscrive):', '');
  md.push('| il nodo che si ripete | corse | quali |', '|---|---|---|');
  for (const [k, runs] of [...loops].sort((a, b) => b[1].length - a[1].length)) md.push(`| ${cell(k)} | ${runs.length} | ${runs.slice(0, 6).join(', ')}${runs.length > 6 ? ', …' : ''} |`);
  const errors = rows.filter((r) => r.mj.end === 'errore');
  if (errors.length) md.push('', `Errori con l’interruttore: ${errors.map((r) => `${r.where}/${r.id}#${r.seed} (${r.mj.error})`).join('; ')}.`);
  if (siteRows.length) {
    md.push('', '| il sito | griglia | tick | noi: ms a tick | mj: ms a tick |', '|---|---|---|---|---|');
    for (const s of siteRows) md.push(`| ${s.what} | ${s.box} | ${s.ticks} | ${s.ours.toFixed(3)} | ${s.mj.toFixed(3)} |`);
  }
  if (before) md.push('', ...comparison(before, rows));
  return md.join('\n') + '\n';
}

main();
