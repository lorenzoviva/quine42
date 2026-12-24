// T768 (docs/design/confine-kernel-universo.md § 3): how the seed evolves in the universes already born. Read only, on copies of universes.
//
// `upgradeFromSeed` (src/kernel/universes.ts) is a three-way merge the universe always wins: a file of the seed follows the kernel only
// while the universe never changed it. Here, for every universe given: how many files of the seed it was born from it still has as they
// were, how many it rewrote or deleted (by kind), and what today's seed would bring it: the new files, the files that follow, and the
// files that **no longer follow** (the seed changed them, the universe changed them too). What a logic moved from the kernel into a module
// of the seed would meet.
//
//   npx vite-node lab/scripts/confine-seme.ts -- <cartella di universi o un universo> [...] [--fissa <file.json>]
//
// It counts by itself, and says whether `seedDrift` (src/kernel/seeddrift.ts, T772) finds the same files, before a load and after it (exit 1 if
// not); of each file that no longer follows, whether the master may take it back from the seed, or why not. `--fissa` writes the hashes of the
// files that differ and the lists found here (tests/fixtures/seme-che-non-segue.json).
//
// A universe is read from its files on the disk (never from git, never written); `maps/` is left out (the plans are not of the seed).

import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { hashStr, hex } from '../../src/kernel/rng';
import type { FileMap } from '../../src/kernel/types';
import { heldFromSeed, seedDrift } from '../../src/kernel/seeddrift';
import { prepareUniverse, SEED_FILE } from '../../src/kernel/universes';
import { KERNEL_VERSION, runsOnThisKernel } from '../../src/kernel/version';

const h = (s: string) => hex(hashStr(s));

function readUniverse(dir: string): FileMap {
  const out: FileMap = {};
  const walk = (d: string, base: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('.')) continue;
      const rel = base ? `${base}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (rel !== 'maps') walk(path.join(d, e.name), rel);
      } else out[rel] = fs.readFileSync(path.join(d, e.name), 'utf8').replace(/\r\n/g, '\n');
    }
  };
  walk(dir, '');
  return out;
}

const kindOf = (p: string): string =>
  p.endsWith('logic.lua') ? 'logic.lua' : p.endsWith('manifest.json') ? 'manifest.json' : p.startsWith('models/') ? 'models/' : p.startsWith('prompts/') ? 'prompts/' : p.startsWith('world/') ? 'world/' : p.startsWith('modules/') ? 'modules/ (altro)' : p;

const tally = (paths: string[]): string => {
  const m = new Map<string, number>();
  for (const p of paths) m.set(kindOf(p), (m.get(kindOf(p)) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ') || '—';
};

const argv = process.argv.slice(2).filter((x) => x !== '--');
const fixAt = argv.indexOf('--fissa');
const fixTo = fixAt >= 0 ? argv.splice(fixAt, 2)[1] : undefined;
const dirs: string[] = [];
for (const a of argv) {
  const p = path.resolve(a);
  if (fs.existsSync(path.join(p, 'universe.json'))) dirs.push(p);
  else for (const d of fs.readdirSync(p, { withFileTypes: true })) if (d.isDirectory() && fs.existsSync(path.join(p, d.name, 'universe.json'))) dirs.push(path.join(p, d.name));
}
if (!dirs.length) {
  console.error('uso: npx vite-node lab/scripts/confine-seme.ts -- <cartella di universi o un universo> [...]');
  process.exit(1);
}

const seed = bundledFiles;
const seedPaths = Object.keys(seed);
console.log(`Il seme di oggi (kernel ${KERNEL_VERSION}): ${seedPaths.length} file, di cui ${seedPaths.filter((p) => p.endsWith('logic.lua')).length} logic.lua e ${seedPaths.filter((p) => p.endsWith('manifest.json')).length} manifest.\n`);
console.log('| Universo | Kernel | File del seme alla nascita | Ancora uguali | Riscritti | Cancellati | Il seme di oggi porta: nuovi | seguono | **non seguono più** |');
console.log('|---|---|---:|---:|---:|---:|---:|---:|---:|');

const details: string[] = [];
const fixed: Record<string, unknown> = {};
const sameList = (a: string[], b: string[]) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
for (const dir of dirs) {
  const name = path.basename(dir);
  const files = readUniverse(dir);
  let base: Record<string, string> = {};
  try {
    base = JSON.parse(files[SEED_FILE] ?? '{}');
  } catch {
    base = {};
  }
  const born = Object.keys(base);
  const same = born.filter((p) => files[p] !== undefined && h(files[p]) === base[p]);
  const rewritten = born.filter((p) => files[p] !== undefined && h(files[p]) !== base[p]);
  const deleted = born.filter((p) => files[p] === undefined);
  // Against today's seed, as `upgradeFromSeed` reads it.
  const fresh = seedPaths.filter((p) => base[p] === undefined && files[p] === undefined);
  const follows = seedPaths.filter((p) => base[p] !== undefined && files[p] !== undefined && h(files[p]) === base[p] && files[p] !== seed[p]);
  const stuck = seedPaths.filter((p) => base[p] !== undefined && files[p] !== undefined && h(files[p]) !== base[p] && files[p] !== seed[p] && h(seed[p]) !== base[p]);
  const own = seedPaths.filter((p) => base[p] === undefined && files[p] !== undefined && files[p] !== seed[p]);
  let kernel = '?';
  try {
    kernel = String(JSON.parse(files['universe.json']).kernel ?? '?');
  } catch {
    kernel = '?';
  }
  const direct = runsOnThisKernel(files['universe.json']);
  const prepared = prepareUniverse(files, seed);
  console.log(`| ${name} | ${kernel}${direct ? '' : ' (migra)'} | ${born.length} | ${same.length} | ${rewritten.length} | ${deleted.length} | ${fresh.length} | ${follows.length} | **${stuck.length}** |`);
  const drift = seedDrift(files, seed);
  const loaded = seedDrift(prepared.files, seed);
  const agrees = sameList(drift.rewritten, rewritten) && sameList(drift.deleted, deleted) && sameList(drift.behind, stuck);
  // A load ports the universe and gives it the seed's new entries: what was behind stays known as such.
  const keeps = !direct || sameList(loaded.behind, stuck);
  if (!agrees || !keeps) process.exitCode = 1;
  if (fixTo) fixed[name] = { files: Object.fromEntries([...rewritten, ...deleted].map((p) => [p, [base[p], files[p] === undefined ? null : h(files[p]), seed[p] === undefined ? null : h(seed[p])]])), same: same.length, rewritten, deleted, behind: stuck };
  details.push(
    [
      `### ${name}`,
      `- riscritti dall'universo (${rewritten.length}): ${tally(rewritten)}`,
      `  - logic.lua riscritti: ${rewritten.filter((p) => p.endsWith('logic.lua')).join(', ') || '—'}`,
      `- cancellati (${deleted.length}): ${tally(deleted)}`,
      `- non seguono più il seme (${stuck.length}): ${tally(stuck)}`,
      ...(stuck.length ? stuck.slice(0, 40).map((p) => `  - ${p}: ${heldFromSeed(files, seed, p) ?? 'si riprende dal seme'}`) : ['  - —']),
      `- seedDrift: ${agrees ? 'le stesse liste' : '**liste diverse**'}; dopo un caricamento non seguono più ${loaded.behind.length}: ${loaded.behind.join(', ') || '—'}`,
      `- file che il seme ha oggi e l'universo aveva già di suo, diversi (${own.length}): ${tally(own)}`,
      `- un caricamento oggi (\`prepareUniverse\`): migrazioni ${prepared.applied.join(', ') || 'nessuna'}; dal seme ${prepared.updated.length} file (${tally(prepared.updated)}); ${Object.keys(prepared.changes).length} file cambiati in tutto`,
      `- moduli dell'universo: ${Object.keys(files).filter((p) => /^modules\/[^/]+\/manifest\.json$/.test(p)).length}, di cui del seme alla nascita ${born.filter((p) => /^modules\/[^/]+\/manifest\.json$/.test(p)).length}; logic.lua ${Object.keys(files).filter((p) => p.endsWith('logic.lua')).length}, di cui del seme alla nascita ${born.filter((p) => p.endsWith('logic.lua')).length}`,
    ].join('\n'),
  );
}
console.log(`\n${details.join('\n\n')}`);
if (fixTo) fs.writeFileSync(fixTo, JSON.stringify(fixed, null, 1) + '\n');
