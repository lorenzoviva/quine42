// T685: the common house of astra's small lots (the barrel «capsules» of `cabin-module`) made a house one enters, in a universe on disk.
// The Sculptor's program had its deck one voxel over the ground (no floor of the model: no camera cut, no point inside) and its hatch shut
// (the way in only through «Apri il portello»): the deck goes down to the ground, the hatch is drawn open and wider at its foot (the
// action closes it), and the entry is shown at 14 voxels a tile (3.6 tiles on the lot of 4 × 4, not 2.5) with the role of a dwelling.
//
//   npx vite-node lab/scripts/capsule-astra.ts -- <universe dir> [--commit]
//
// Idempotent: a program already mended is left as it is. With `--commit` it commits in the universe's repository (tag it before).

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const MODEL = 'casa-comune-building-30aa5bf7';
export const CAPSULE_VPT = 14;

/** The program mended: what changes, each once. */
export function mendCapsule(xml: string): string {
  let out = xml;
  // The deck from the ground: three voxels, not one over two empty ones.
  out = out.replace('<box at="24 24 2" size="49 45 1" color="D"/>', '<box at="24 24 0" size="49 45 3" color="D"/>');
  // The hatch as wide at its foot as above it: a body passes.
  out = out.replace('<box at="24 44 3" size="7 1 2" color="O" on="W"/>', '<box at="24 44 3" size="11 1 2" color="O" on="W"/>');
  // Drawn open: the leaf is the hidden letter of the open hatch, which «Chiudi il portello» paints again.
  if (!out.includes('<!-- The hatch stands open (T685)'))
    out = out.replace(
      '  <action name="open"',
      '  <!-- The hatch stands open (T685): a house one enters; «Chiudi il portello» shuts it -->\n  <all in="O" out="x"/>\n  <all in="H" out="X"/>\n\n  <action name="open"',
    );
  return out;
}

function main(): void {
  const args = process.argv.slice(2).filter((a) => a !== '--');
  const dir = args.find((a) => !a.startsWith('--'));
  if (!dir) throw new Error('uso: capsule-astra.ts <cartella dell’universo> [--commit]');
  const file = join(dir, 'models', `${MODEL}.xml`);
  const xml = readFileSync(file, 'utf8');
  const mended = mendCapsule(xml);
  const indexFile = join(dir, 'models', 'index.json');
  const index = JSON.parse(readFileSync(indexFile, 'utf8'));
  const entry = index[MODEL];
  if (!entry) throw new Error(`${MODEL} non è nell'indice`);
  const next = { ...entry, vpt: CAPSULE_VPT, role: entry.role ?? 'dwelling' };
  const changed = mended !== xml || JSON.stringify(next) !== JSON.stringify(entry);
  if (!changed) {
    console.log('già sistemata');
    return;
  }
  writeFileSync(file, mended);
  index[MODEL] = next;
  writeFileSync(indexFile, JSON.stringify(index, null, 1) + '\n');
  console.log(`${MODEL}: ponte a terra, portello aperto, vpt ${CAPSULE_VPT}, ruolo ${next.role}`);
  if (args.includes('--commit')) {
    execFileSync('git', ['-C', dir, 'add', `models/${MODEL}.xml`, 'models/index.json']);
    execFileSync('git', ['-C', dir, 'commit', '-q', '-m', 'T685: la casa comune dei lotti piccoli si entra (ponte a terra, portello aperto, 14 voxel per casella)']);
    console.log('commit fatto');
  }
}

main();
