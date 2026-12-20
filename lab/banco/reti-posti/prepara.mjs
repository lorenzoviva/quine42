// T731 (ADR-0399): prepares a universe for the proof of the spots of the nets in the browser. On a clone of `neapolis` it first makes the
// new world of T730 (lab/banco/reti-luoghi/prepara.mjs: the same library, no places, the hydrography, the highroad and the streets of the
// towns written by hand); then the highroad becomes an avenue (two parking lanes, where the vehicles of the library stand) and the reserve
// of the names receives the streets of the towns and a line, written by hand as the Cartographer writes them at a Genesis (no universe has
// them yet). Nothing is asked of a model. The folder is changed in place and committed in its own repository.
//
//   node lab/banco/reti-posti/prepara.mjs <cartella dell'universo> [--partita single|multiplayer]
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const dir = args[0];
if (!dir || !existsSync(path.join(dir, 'universe.json'))) {
  console.error("uso: node lab/banco/reti-posti/prepara.mjs <cartella dell'universo> [--partita single|multiplayer]");
  process.exit(1);
}
const mode = args.includes('--partita') ? args[args.indexOf('--partita') + 1] : 'single';
const here = path.dirname(fileURLToPath(import.meta.url));
execFileSync(process.execPath, [path.join(here, '../reti-luoghi/prepara.mjs'), dir, '--partita', mode], { stdio: 'inherit' });

const read = (p) => JSON.parse(readFileSync(path.join(dir, p), 'utf8'));
const write = (p, v) => writeFileSync(path.join(dir, p), JSON.stringify(v, null, 2) + '\n');

// The highroad between the wards an avenue: two sidewalks of two, two parking lanes, a roadway of six.
const maestra = read('modules/net.maestra/manifest.json');
maestra.description = 'Il viale che unisce le contrade: due marciapiedi, la sosta ai due lati, una carreggiata di sei caselle.';
maestra.net.section = 'avenue';
write('modules/net.maestra/manifest.json', maestra);

// The streets of the towns and a line, in the reserve.
const atlas = read('world/atlas.json');
const towns = atlas.regions.filter((r) => /quartiere|centro|cantiere|orti|mercato/.test(r.environment ?? ''));
const STREETS = [
  'Via dei Tribunali', 'Via San Biagio dei Librai', 'Via Duomo', 'Vico Lungo dei Cordai', 'Via della Neve', 'Calata del Fornaio', 'Via dei Cristallini',
  'Via Foria', 'Vico Pallonetto', 'Via del Pozzo Vecchio', 'Salita delle Monache', 'Via dei Mille Lumi', 'Vico del Pero', 'Via Tarsia',
  'Via delle Fornaci', 'Vico dei Mattonari', 'Via Porta Sale', 'Rampa del Gesù', 'Via Sedile di Porto', 'Vico Scassacocchi', 'Via Santa Chiara',
  'Via dei Pescivendoli', 'Vico Freddo', 'Via del Lavatoio', 'Corso del Girasole', 'Via Garibaldi Vecchia', 'Vico della Lanterna', 'Via dei Tintori',
];
const names = read('world/names.json');
const list = Array.isArray(names.names) ? names.names : [];
let n = 0;
for (const r of towns) for (let i = 0; i < 6 && n < STREETS.length; i++) list.push({ name: STREETS[n++], kind: 'road', region: r.id });
list.push({ name: 'Linea 9 del Tram', kind: 'line' });
write('world/names.json', { ...names, names: list });

// The seed's sign (`object.sign` and its model), where the universe was born without it: what the names of the streets are written on.
const seed = path.resolve(here, '../../../universe');
if (!existsSync(path.join(dir, 'modules/object.sign/manifest.json'))) {
  mkdirSync(path.join(dir, 'modules/object.sign'), { recursive: true });
  copyFileSync(path.join(seed, 'modules/object.sign/manifest.json'), path.join(dir, 'modules/object.sign/manifest.json'));
  copyFileSync(path.join(seed, 'models/cartello.xml'), path.join(dir, 'models/cartello.xml'));
  const index = read('models/index.json');
  index.cartello ??= JSON.parse(readFileSync(path.join(seed, 'models/index.json'), 'utf8')).cartello;
  write('models/index.json', index);
}

const git = (...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=prova', '-c', 'user.email=prova@localhost', ...a], { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
git('add', '-A');
try {
  git('commit', '-q', '-m', 'prova T731: il viale con la sosta, le vie delle città nella riserva dei nomi');
} catch (e) {
  console.error(String(e.stderr ?? e).trim());
}
console.log(`viale: ${maestra.id} (avenue); vie nella riserva: ${n} per ${towns.map((t) => t.name).join(', ')}`);
