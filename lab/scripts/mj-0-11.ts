// The programs of a folder written for the contract 0.11 (T533, ADR-0278): what each meant under our semantics, for the original's, with
// the same function as the migration 0.10 → 0.11 (`portProgram`, src/mj/port.ts), so that what it writes is what a universe of before
// becomes. The seed's programs (universe/models/) and the programs of the strata of the seed's environments were ported with it; the
// author's programs of the laboratory (lab/mjx/models/handmade/) are his, and are ported only when he asks it.
//
//   npx vite-node lab/scripts/mj-0-11.ts -- <cartella o file…>            # dice cosa cambierebbe, programma per programma
//   npx vite-node lab/scripts/mj-0-11.ts -- --scrivi <cartella o file…>   # e lo scrive
//   npx vite-node lab/scripts/mj-0-11.ts -- --strati universe/modules/world.layouts/manifest.json [--scrivi]  # i programmi degli strati
//
// A folder is walked whole: a program is ported with the programs beside it (what it imports). A universe inside (a folder with its
// universe.json: lab/banco/universi-cloud/) is its contract's, the migration ports it when it is loaded; the programs of MarkovJunior of
// mxgmn and those of the differences (lab/mjx/official/, lab/banco/conformita/, lab/banco/markov/) are the original's already, and the
// author's (lab/mjx/models/handmade/) his: none of them is touched (`--anche` <cartella> to take one in all the same). What the port
// leaves (a loop of a `markov` with a branch inside) is said, never rewritten: that is by hand (docs/design/markov-allineamento.md § 6.3).

import fs from 'node:fs';
import path from 'node:path';
import { portProgram } from '../../src/mj/port';

const args = process.argv.slice(2).filter((a) => a !== '--');
const write = args.includes('--scrivi');
const strata = args.includes('--strati');
const also = args.flatMap((a, i) => (args[i - 1] === '--anche' ? [path.resolve(a)] : []));
const targets = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--anche').map((a) => path.resolve(a));
const KEPT = ['lab/mjx/official', 'lab/banco/conformita', 'lab/banco/markov', 'lab/mjx/models/handmade'].map((p) => path.resolve(p));
/** The folders under a folder with programs in them: not a universe, not one kept as it is. */
function* folders(dir: string): Generator<string> {
  if (fs.existsSync(path.join(dir, 'universe.json')) || (KEPT.includes(dir) && !also.includes(dir))) return;
  yield dir;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) if (e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules') yield* folders(path.join(dir, e.name));
}
if (!targets.length) {
  console.error('dimmi le cartelle o i file da portare al contratto 0.11 (lab/scripts/mj-0-11.ts -- [--scrivi] <cartella…>)');
  process.exit(1);
}

// The seed's models, for what a program imports and its folder does not hold (the parts of the seed).
const SEED: Record<string, string> = {};
for (const f of fs.readdirSync(path.resolve(__dirname, '../../universe/models'))) if (f.endsWith('.xml')) SEED[`models/${f}`] = fs.readFileSync(path.resolve(__dirname, '../../universe/models', f), 'utf8');

let changed = 0;
let seen = 0;
const notes: string[] = [];
for (const target of targets) {
  if (strata) {
    const text = fs.readFileSync(target, 'utf8');
    const manifest = JSON.parse(text) as { layouts?: Record<string, { strata?: unknown }> };
    let any = false;
    for (const [id, def] of Object.entries(manifest.layouts ?? {})) {
      if (typeof def?.strata !== 'string') continue;
      seen++;
      const r = portProgram(def.strata);
      for (const n of r.left) notes.push(`${path.basename(target)} → ${id}: riga ${n.line}, ${n.what}`);
      if (r.xml === def.strata) continue;
      changed++;
      any = true;
      def.strata = r.xml;
      console.log(`${id}: ${r.done.map((n) => n.kind).join(', ')}`);
    }
    if (any && write) fs.writeFileSync(target, JSON.stringify(manifest, null, /^[[{]\r?\n( +)/.exec(text)?.[1].length ?? 2) + (text.endsWith('\n') ? '\n' : ''));
    continue;
  }
  for (const dir of fs.statSync(target).isDirectory() ? folders(target) : [path.dirname(target)]) {
  const files: Record<string, string> = {};
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.xml')) files[`models/${f.slice(0, -4)}.xml`] = fs.readFileSync(path.join(dir, f), 'utf8');
  const list = fs.statSync(target).isDirectory() ? Object.keys(files) : [`models/${path.basename(target, '.xml')}.xml`];
  for (const p of list) {
    // A tileset is no program.
    if (/^<tileset\b/.test(files[p].replace(/<!--[\s\S]*?-->/g, '').trimStart())) continue;
    seen++;
    const file = path.join(dir, p.slice(7));
    const r = portProgram(files[p], { ...SEED, ...files });
    for (const n of r.left) notes.push(`${path.relative(process.cwd(), file)}: riga ${n.line}, ${n.what}`);
    if (r.xml === files[p]) continue;
    changed++;
    console.log(`${path.relative(process.cwd(), file)}: ${[...new Set(r.done.map((n) => n.kind))].join(', ')}`);
    if (write) fs.writeFileSync(file, r.xml);
  }
  }
}
console.log(`${changed} programmi su ${seen} ${write ? 'scritti' : 'da scrivere (con --scrivi)'}`);
if (notes.length) console.log(`\nDa riscrivere a mano:\n${notes.map((n) => `- ${n}`).join('\n')}`);
