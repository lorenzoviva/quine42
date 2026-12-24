// T782 (ADR-0430): prepares the two universes of the proof of the panels in the browser, one for who plays alone and one for many: the seed with the
// terminal and the chessboard of trial (tests/espressivita/moduli/) and a system that puts them beside the start (proof.tables). No call to a model.
//
//   node lab/banco/pannelli/prepara.mjs            → universes/prova-pannelli (da soli) e universes/prova-pannelli-molti
//   node lab/banco/pannelli/prepara.mjs --togli    → li cancella
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
for (const [name, mode] of [['prova-pannelli', 'single'], ['prova-pannelli-molti', 'multiplayer']]) {
  const dir = path.join(root, 'universes', name);
  rmSync(dir, { recursive: true, force: true });
  if (process.argv.includes('--togli')) continue;
  cpSync(path.join(root, 'universe'), dir, { recursive: true });
  for (const id of ['obj.terminal', 'obj.chessboard']) cpSync(path.join(root, 'tests/espressivita/moduli', id), path.join(dir, 'modules', id), { recursive: true });
  cpSync(path.join(root, 'lab/banco/pannelli/proof.tables'), path.join(dir, 'modules/proof.tables'), { recursive: true });
  const file = path.join(dir, 'universe.json');
  const cfg = JSON.parse(readFileSync(file, 'utf8'));
  writeFileSync(file, JSON.stringify({ ...cfg, name, game: { ...cfg.game, mode, ...(mode === 'multiplayer' ? { master: 'me' } : {}) } }, null, 2) + '\n');
  const git = (...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=prova', '-c', 'user.email=prova@localhost', ...a], { stdio: ['ignore', 'pipe', 'pipe'] });
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('commit', '-q', '-m', 'genesi: la prova dei pannelli (T782)');
  console.log(`universes/${name}: ${mode}`);
}
