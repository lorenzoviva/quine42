// T738 (ADR-0411): prepares the universe of the proof of the trains in the browser. From the seed (`universe/`) it makes a new universe,
// without a call to a model: the hills of the seed 42 born with their hydrography (the world of `tests/corsa.test.ts`), the railway of
// reference as its only kind of net with a **service** (`net.service`: a motor car and two carriages, a run every 160 seconds, twelve at a
// stop), and the two vehicles of the tests (`tests/fixtures/motrice-prova.xml`, `tests/fixtures/carrozza-prova.xml`, two modules whose
// `vehicle` says `rail`). The kernel puts the runs on the line by itself, at the hour of the world.
//
//   node lab/banco/treno/prepara.mjs <cartella dell'universo da creare> [--partita single|multiplayer] [--seme 42]
//
// The folder is made new (it must not exist): a git repository of its own, with its first commit.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const args = process.argv.slice(2);
const dir = args[0];
if (!dir || existsSync(dir)) {
  console.error("uso: node lab/banco/treno/prepara.mjs <cartella dell'universo da creare, che non c'è> [--partita single|multiplayer] [--seme 42]");
  process.exit(1);
}
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const mode = opt('--partita') ?? 'single';
const seed = Number(opt('--seme') ?? 42);

cpSync(path.join(root, 'universe'), dir, { recursive: true });
const read = (p) => JSON.parse(readFileSync(path.join(dir, p), 'utf8'));
const write = (p, v) => {
  mkdirSync(path.dirname(path.join(dir, p)), { recursive: true });
  writeFileSync(path.join(dir, p), typeof v === 'string' ? v : JSON.stringify(v, null, 2) + '\n');
};

// The universe: its name the folder's, its seed, a continent of hills with its hydrography, the game asked.
const cfg = read('universe.json');
cfg.name = path.basename(path.resolve(dir));
cfg.seed = seed;
cfg.nature = { ...cfg.nature, geography: 'continent', hydro: true };
cfg.game = { ...cfg.game, mode, death: 3 };
write('universe.json', cfg);

// The railway of reference (tests/reti-mondo-criteri.ts) with its service: a kind of net of the universe, a data module.
write('modules/net.rail/manifest.json', {
  id: 'net.rail',
  name: 'la ferrovia',
  kind: 'data',
  version: '0.1.0',
  description: 'La ferrovia: un binario fra due cigli, le banchine accanto ai nodi delle contrade, curve di raggio sei.',
  net: { rank: 1, route: 'line', section: 'railway', station: 'station', slope: 0.125, radius: 6, every: 2, works: { bridge: 36, viaduct: 54, tunnel: 108 }, service: { vehicle: 'veicolo.motrice', coach: 'veicolo.carrozza', cars: 3, every: 160, stop: 12 } },
});

// The two cars of the train of the tests: their programs, their entries in the index of the models, their modules.
const index = read('models/index.json');
for (const [id, model, name, color] of [
  ['veicolo.motrice', 'motrice-prova', 'Motrice', '#b3262a'],
  ['veicolo.carrozza', 'carrozza-prova', 'Carrozza', '#2f6b4a'],
]) {
  index[model] = { class: 'object', name: `${name} di prova` };
  write(`models/${model}.xml`, readFileSync(path.join(root, `tests/fixtures/${model}.xml`), 'utf8').replace(/\r\n/g, '\n'));
  write(`modules/${id}/manifest.json`, {
    id,
    name,
    kind: 'entity',
    version: '0.1.0',
    description: `${name} aperta: il pianale, le sponde basse, un cancelletto per fianco.`,
    appearance: { glyph: 'T', color, model, class: 'object' },
    physics: { solid: true, radius: 0.6 },
    vehicle: { medium: 'rail', speed: 4, accel: 2 },
  });
}
write('models/index.json', JSON.stringify(index, null, 1));

// A git repository of its own, with its first commit.
const git = (...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=prova', '-c', 'user.email=prova@localhost', ...a], { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
git('init', '-q');
git('add', '-A');
git('commit', '-q', '-m', 'genesi: la prova dei treni (T738), la ferrovia di riferimento col suo servizio');
console.log(`universo ${cfg.name}: seme ${seed}, partita ${mode}, idrografia sì; la ferrovia col suo servizio (net.rail), la motrice e la carrozza (veicolo.motrice, veicolo.carrozza)`);
