// Le due copie della prova nel browser di T856 (ADR-0467), in molti: `t856-lanterna` (orichalcum) e `t856-armadietto` (neapolis), dalle copie col codice
// riscritto dall'Ingegnere. Mai i mondi di T743: si copiano.
//
//   node lab/banco/cose-con-dati/prepara.mjs [<cartella delle copie>]      (lab/out/mondi)  → universes/t856-*
//
// `me` (il master) ha due lanterne, una nuova e una con poco olio; nell'altra ha l'armadietto in spalla e un cacciavite. `bea` nasce accanto.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const from = path.resolve(process.argv[2] ?? 'lab/out/mondi');
const LANTERN = 'item.lanterna-da-minatore-d-o', LOCKER = 'obj.armadietto-da-spogliatoi';
const bag = (things) => ({ slots: Array.from({ length: 24 }, (_, i) => things[i] ?? null), equipped: null });
const needs = { hunger: 100, thirst: 100, energy: 100, health: 100 };

const PROVE = {
  't856-lanterna': { of: 'orichalcum', me: bag([{ item: LANTERN, count: 1 }, { item: LANTERN, count: 1, data: { fuel: 90, lit: false, since: 0 }, show: { bar: 0.21, word: 'spenta' } }]) },
  't856-armadietto': { of: 'neapolis', me: bag([{ item: `thing:${LOCKER}`, count: 1, thing: { origin: 'prova#armadietto' } }, { item: 'item.cacciavite', count: 1 }, { item: 'item.pane-casereccio', count: 1 }]) },
};
for (const [name, p] of Object.entries(PROVE)) {
  const dir = path.resolve('universes', name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.cpSync(path.join(from, p.of), dir, { recursive: true });
  const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'universe.json'), 'utf8'));
  Object.assign(cfg, { name, game: { ...cfg.game, mode: 'multiplayer', master: 'me' } });
  fs.writeFileSync(path.join(dir, 'universe.json'), JSON.stringify(cfg, null, 2) + '\n');
  fs.mkdirSync(path.join(dir, 'world/players'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'world/players/me.json'), JSON.stringify({ inventory: p.me, needs }, null, 1) + '\n');
  fs.writeFileSync(path.join(dir, 'world/players/bea.json'), JSON.stringify({ name: 'Bea', inventory: bag([]), needs }, null, 1) + '\n');
  const git = (...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=prova', '-c', 'user.email=prova@localhost', ...a], { stdio: 'pipe' });
  git('add', '-A');
  git('commit', '-qm', 'prova di T856');
  console.log('pronto', path.relative(process.cwd(), dir));
}
