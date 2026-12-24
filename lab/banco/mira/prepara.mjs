// T783 (ADR-0433): prepares the two universes of the proof of the aim in the browser, one for who plays alone and one for many: the seed with a rifle one
// wields, three targets and a wall, put by a system on the first open ground near the start (proof.range). No call to a model.
//
//   node lab/banco/mira/prepara.mjs            → universes/prova-mira (da soli) e universes/prova-mira-molti
//   node lab/banco/mira/prepara.mjs --togli    → li cancella
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
for (const [name, mode] of [['prova-mira', 'single'], ['prova-mira-molti', 'multiplayer']]) {
  const dir = path.join(root, 'universes', name);
  rmSync(dir, { recursive: true, force: true });
  if (process.argv.includes('--togli')) continue;
  cpSync(path.join(root, 'universe'), dir, { recursive: true });
  for (const id of ['proof.range', 'item.proof-rifle', 'obj.proof-target', 'obj.proof-shot', 'obj.proof-dot']) cpSync(path.join(root, 'lab/banco/mira', id), path.join(dir, 'modules', id), { recursive: true });
  const file = path.join(dir, 'universe.json');
  const cfg = JSON.parse(readFileSync(file, 'utf8'));
  writeFileSync(file, JSON.stringify({ ...cfg, name, game: { ...cfg.game, mode, ...(mode === 'multiplayer' ? { master: 'me' } : {}) } }, null, 2) + '\n');
  const git = (...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=prova', '-c', 'user.email=prova@localhost', ...a], { stdio: ['ignore', 'pipe', 'pipe'] });
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('commit', '-q', '-m', 'genesi: la prova della mira (T783)');
  console.log(`universes/${name}: ${mode}`);
}
