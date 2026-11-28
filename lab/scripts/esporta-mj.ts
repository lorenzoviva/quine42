// The export to MarkovJunior of mxgmn (T538, A1-13 of T500, ADR-0282; docs/design/markov-allineamento.md § 3.8, src/mj/export.ts).
//   npx vite-node lab/scripts/esporta-mj.ts -- <program.xml> [--size X,Y,Z] [--out lab/out/esporta/<name>]
//       a program of ours as a folder the original runs: models.xml, models/<name>.xml, resources/samples/*.png, and the grid it starts
//       from (start.txt for lab/banco/markov/originale/Program.cs, start.vox); the files of models/ beside the program are what it reads
//   npx vite-node lab/scripts/esporta-mj.ts -- --seme [--semi 1,2] [--solo id,…] [--celle 400000] [--md f] [--json f]
//       every program of the seed exported (at the box the game gives it at seed 1), then the export in the reference
//       (lab/banco/conformita/riferimento.ts) against our engine, voxel by voxel, seed by seed: what exports, what not and why
// No calls to models; writes only the folder said, or the reports said.

import fs from 'node:fs';
import path from 'node:path';
import { CASES, REPO_3D } from '../banco/conformita/casi';
import { inEngine, inReference, roundTrip, sameUpToNames } from '../banco/conformita/esporta';
import { OFFICIAL_FILES } from '../mjx/official/index';
import { FormCache, Forms, InlineRunner, type ModelInfo } from '../../src/kernel/forms';
import { exportModel, isRefusal, startText, startVox, type MjExport } from '../../src/mj/export';
import { Mj3Error, type Vec3 } from '../../src/mj/engine';
import { compileMjx, type MjxModel } from '../../src/mj/model';

const args = process.argv.slice(2).filter((a) => a !== '--');
const opt = (k: string) => (args.includes(`--${k}`) ? args[args.indexOf(`--${k}`) + 1] : undefined);
const flag = (k: string) => args.includes(`--${k}`);
const SEEDS = (opt('semi') ?? '1,2').split(',').map(Number);
const ONLY = opt('solo')?.split(',');
const CELLS = Number(opt('celle') ?? 400_000);
const STEPS = 200_000;

/** Our engine's grid in the export's characters, and the reference's on the exported program. */
function compare(m: MjxModel, e: MjExport, seed: number) {
  const ours = inEngine(m, e, seed, STEPS);
  const reference = inReference(e, seed, STEPS);
  let differ = 0;
  for (let i = 0; i < ours.letters.length; i++) if (ours.letters[i] !== reference.letters[i]) differ++;
  return { same: ours.letters === reference.letters, ours, reference, differ };
}

function seedFiles(): Record<string, string> {
  const files: Record<string, string> = {};
  for (const f of fs.readdirSync('universe/models')) if (/\.(xml|txt|json)$/.test(f)) files[`models/${f}`] = fs.readFileSync(`universe/models/${f}`, 'utf8');
  return files;
}

interface Row {
  id: string;
  size?: Vec3;
  refused?: string[];
  error?: string;
  inexact?: string[];
  dropped?: string[];
  seeds?: Array<{ seed: number; same: boolean; differ: number; ours: string; reference: string }>;
  skipped?: string;
}

function seedReport(): Row[] {
  const files = seedFiles();
  const forms = new Forms(new InlineRunner(new FormCache()));
  forms.load(files);
  const index = JSON.parse(files['models/index.json']) as Record<string, ModelInfo>;
  const rows: Row[] = [];
  for (const id of Object.keys(index)) {
    if (ONLY && !ONLY.includes(id)) continue;
    const xml = files[`models/${id}.xml`];
    if (!xml || /^\s*<tileset\b/.test(xml.replace(/<!--[\s\S]*?-->/g, ''))) continue;
    const sound = /<sound\b/.test(xml);
    const q = sound ? undefined : forms.request(id, 1);
    if (!sound && !q) continue;
    const row: Row = { id };
    try {
      const m = compileMjx(q?.xml ?? xml, { ...(q?.size ? { size: q.size } : {}), ...(typeof q?.base === 'number' ? { base: q.base } : {}), ...(q?.files ? { files: q.files, ...(q.model ? { self: q.model } : {}) } : {}), semantics: 'mj' });
      const e = exportModel(m, { name: id, source: xml });
      row.size = m.program.size;
      if (isRefusal(e)) row.refused = e.refused;
      else {
        row.inexact = e.inexact;
        row.dropped = e.dropped;
        const cells = e.size[0] * e.size[1] * e.size[2];
        if (cells > CELLS) row.skipped = `${cells} celle`;
        else
          row.seeds = SEEDS.map((seed) => {
            const c = compare(m, e, seed);
            return { seed, same: c.same, differ: c.differ, ours: `${c.ours.steps}${c.ours.finished ? '' : '…'}`, reference: `${c.reference.steps}${c.reference.finished ? '' : '…'}` };
          });
      }
    } catch (err) {
      row.error = err instanceof Error ? err.message.slice(0, 160) : String(err);
    }
    rows.push(row);
    process.stderr.write(`${id}: ${row.refused ? 'no' : row.error ? 'errore' : row.skipped ? 'saltato' : row.seeds!.every((s) => s.same) ? 'uguale' : 'DIVERSO'}\n`);
  }
  return rows;
}

function markdown(rows: Row[]): string {
  const refused = rows.filter((r) => r.refused);
  const ran = rows.filter((r) => r.seeds);
  const same = ran.filter((r) => r.seeds!.every((s) => s.same));
  const reasons = new Map<string, number>();
  for (const r of refused) for (const why of r.refused!) {
    const k = why.replace(/^<(box|ellipsoid|cylinder|cone|line)>/, '<forma>').replace(/\d+ valori/, 'N valori').replace(/«[^»]*»/, '«…»');
    reasons.set(k, (reasons.get(k) ?? 0) + 1);
  }
  const out = [
    `# L'esportazione verso l'originale sul seme (T538)`,
    '',
    `Programmi: ${rows.length}; si esportano ${rows.length - refused.length - rows.filter((r) => r.error).length}, non si esportano ${refused.length}; errori ${rows.filter((r) => r.error).length}.`,
    `Fatti girare (fino a ${CELLS} celle): ${ran.length}; uguali voxel per voxel nel riferimento e nel nostro motore su ogni seme (${SEEDS.join(', ')}): ${same.length}.`,
    '',
    '## Perché non si esportano',
    '',
    '| motivo | programmi |',
    '|---|---|',
    ...[...reasons].sort((a, b) => b[1] - a[1]).map(([k, n]) => `| ${k.replace(/\|/g, '\\|')} | ${n} |`),
    '',
    '## Quelli che si esportano',
    '',
    '| programma | scatola | semi: uguale (passi nostri / del riferimento) | non esatto | tolto |',
    '|---|---|---|---|---|',
    ...rows
      .filter((r) => !r.refused && !r.error)
      .map((r) => `| ${r.id} | ${r.size?.join('×')} | ${r.skipped ?? r.seeds!.map((s) => `${s.same ? 'sì' : `no (${s.differ})`} ${s.ours}/${s.reference}`).join('; ')} | ${(r.inexact ?? []).length ? 'pieces' : ''} | ${(r.dropped ?? []).join('; ')} |`),
  ];
  const errors = rows.filter((r) => r.error);
  if (errors.length) out.push('', '## Errori', '', ...errors.map((r) => `- ${r.id}: ${r.error}`));
  return `${out.join('\n')}\n`;
}

function exportOne(file: string): void {
  const dir = path.dirname(file);
  const files: Record<string, string> = {};
  for (const f of fs.readdirSync(dir)) if (/\.(xml|txt)$/.test(f)) files[f] = fs.readFileSync(path.join(dir, f), 'utf8');
  const src = fs.readFileSync(file, 'utf8');
  const size = opt('size')?.split(',').map(Number) as Vec3 | undefined;
  const id = path.basename(file, '.xml');
  const m = compileMjx(src, { ...(size ? { size } : {}), files, self: id, semantics: 'mj' });
  const e = exportModel(m, { name: id, source: src });
  if (isRefusal(e)) {
    console.log(`non si esporta:\n${e.refused.map((r) => `- ${r}`).join('\n')}`);
    process.exitCode = 1;
    return;
  }
  const out = path.resolve(opt('out') ?? `lab/out/esporta/${e.name}`);
  fs.mkdirSync(path.join(out, 'models'), { recursive: true });
  fs.writeFileSync(path.join(out, 'models.xml'), `<models>\n${e.model.replace(/^/gm, '  ')}\n</models>\n`);
  fs.writeFileSync(path.join(out, 'models', `${e.name}.xml`), e.xml);
  if (Object.keys(e.pictures).length) fs.mkdirSync(path.join(out, 'resources', 'samples'), { recursive: true });
  for (const [k, png] of Object.entries(e.pictures)) fs.writeFileSync(path.join(out, 'resources', 'samples', `${k}.png`), png);
  for (const [k, t] of Object.entries(e.files)) fs.writeFileSync(path.join(out, k), t);
  const start = startText(e);
  if (start) fs.writeFileSync(path.join(out, 'start.txt'), start);
  const vox = startVox(e);
  if (vox) fs.writeFileSync(path.join(out, 'start.vox'), vox);
  console.log(`${out}: ${e.name}, ${e.size.join('×')}${start ? ', con la griglia di partenza' : ''}`);
  for (const d of e.dropped) console.log(`tolto: ${d}`);
  for (const d of e.inexact) console.log(`non esatto: ${d}`);
  const c = compare(m, e, 1);
  console.log(`seme 1: ${c.same ? 'la stessa griglia' : `${c.differ} celle diverse`} nel riferimento e nel nostro motore`);
}

/** Programs of the original read by our compiler and exported: in the reference the grid their own text gives, up to the names of the values. */
function originals(): string {
  const out = ['# I programmi dell’originale, letti dal nostro compilatore ed esportati (T538)', '', '| programma | scatola | esito, seme per seme (passi dell’originale / dell’esportato) |', '|---|---|---|'];
  const list: Array<{ name: string; xml: string; size: Vec3; steps: number; start?: string }> = [];
  if (flag('programmi')) {
    for (const c of CASES) {
      const dir = 'lab/banco/conformita/programmi';
      list.push({ name: c.name, xml: fs.readFileSync(`${dir}/${c.name}.xml`, 'utf8').trim(), size: c.size, steps: c.steps, start: fs.readFileSync(`${dir}/${c.name}.txt`, 'utf8').replace(/\s+/g, '') });
    }
    const dir = 'lab/banco/markov/programmi';
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.xml'))) {
      const name = f.slice(0, -4);
      const layers = fs.readFileSync(`${dir}/${name}.txt`, 'utf8').trim().split(/\n\s*\n/).map((l) => l.trim().split('\n').map((r) => r.trim()));
      const size: Vec3 = [layers[0][0].length, layers[0].length, layers.length];
      list.push({ name, xml: fs.readFileSync(`${dir}/${f}`, 'utf8').trim(), size, steps: name.startsWith('l4') ? 20_000 : name.startsWith('l') ? 100_000 : 2000, start: layers.flat().join('') });
    }
  }
  if (flag('mxgmn')) for (const m of REPO_3D) if (!ONLY || ONLY.includes(m.name)) list.push({ name: m.name, xml: fs.readFileSync(`lab/banco/conformita/mxgmn/${m.name}.xml`, 'utf8'), size: m.size, steps: m.steps > 0 ? m.steps : 5_000_000 });
  for (const p of list) {
    let cell: string;
    try {
      const seeds = SEEDS.map((seed) => roundTrip(p.xml, p.size, seed, p.steps, OFFICIAL_FILES, p.start));
      const first = seeds[0].exported;
      if (isRefusal(first)) cell = `non si esporta: ${first.refused.join('; ')}`;
      else {
        const same = (r: (typeof seeds)[number]) => sameUpToNames(r.original!.letters, r.back!.letters) && r.original!.finished === r.back!.finished;
        cell = seeds[0].refusedByOriginal ? `l’originale rifiuta il suo testo (${seeds[0].refusedByOriginal}); l’esportato gira, ${seeds.map((r) => r.back!.steps).join(', ')} passi` : seeds.map((r) => `${same(r) ? 'uguale' : 'DIVERSO'} ${r.original!.steps}/${r.back!.steps}`).join('; ') + (first.inexact.length ? ' (non esatto)' : '');
      }
    } catch (e) {
      cell = `errore: ${e instanceof Error ? e.message.slice(0, 120) : String(e)}`;
    }
    process.stderr.write(`${p.name}: ${cell}\n`);
    out.push(`| ${p.name} | ${p.size.join('×')} | ${cell.replace(/\|/g, '\|')} |`);
  }
  return `${out.join('\n')}\n`;
}

if (flag('mxgmn') || flag('programmi')) {
  const md = originals();
  if (opt('md')) fs.writeFileSync(opt('md')!, md);
  else console.log(md);
} else if (flag('seme')) {
  const rows = seedReport();
  const md = markdown(rows);
  if (opt('md')) fs.writeFileSync(opt('md')!, md);
  else console.log(md);
  if (opt('json')) fs.writeFileSync(opt('json')!, JSON.stringify(rows, null, 1));
} else if (args[0] && !args[0].startsWith('--')) {
  try {
    exportOne(args[0]);
  } catch (e) {
    if (!(e instanceof Mj3Error)) throw e;
    console.log(`non si compila: ${e.message}`);
    process.exitCode = 1;
  }
} else console.log('uso: esporta-mj.ts <programma.xml> [--size X,Y,Z] [--out cartella] | --seme [--semi 1,2] [--solo id,…] [--md f] [--json f]');
