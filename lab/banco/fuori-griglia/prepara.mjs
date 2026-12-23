// T744 (ADR-0413): prepares the universe of the proof of the ways of the field in the browser. From the seed (`universe/`) it makes a new
// universe, without a call to a model: the hills of the seed 42 born with their hydrography, a town around the start (a region of its
// atlas: the streets of its grid, the station at the node beside it), and three kinds of net as its modules: a **railway** and a **high
// road** that leave the borders out of town (`support: field`), the streets of the town on its grid. The railway says a service (a motor
// car and two carriages every 160 seconds), and the tram of the tests is there to be driven.
//
//   node lab/banco/fuori-griglia/prepara.mjs <cartella dell'universo da creare> [--partita single|multiplayer] [--seme 42] [--senza-citta] [--posto x,y]
//
// `--posto`: where the two wanderers of the proof (`me`, `ospite`) come in the first time, the second 4.4 tiles south of the first (the two
// platforms of a stop on a line along x): in a game of many nobody but the server says where one stands. The folder is made new (it must not exist): a git repository of its own, with its first commit.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const args = process.argv.slice(2);
const dir = args[0];
if (!dir || existsSync(dir)) {
  console.error("uso: node lab/banco/fuori-griglia/prepara.mjs <cartella dell'universo da creare, che non c'è> [--partita single|multiplayer] [--seme 42] [--senza-citta]");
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

// A town around the start: a region of the atlas, its environment a village (its district lays the streets of its grid).
if (!args.includes('--senza-citta')) {
  const atlas = read('world/atlas.json');
  atlas.regions.push({ id: 'citta-di-prova', name: 'Borgo della Stazione', description: 'case attorno a una piazza, botteghe sulla via, la stazione al margine', environment: 'village', center: [0, 0], radius: 1 });
  write('world/atlas.json', atlas);
}

// The kinds of net: the railway and the high road leave the borders out of town; the streets are of the grid of the town.
const net = (id, name, description, spec) => write(`modules/${id}/manifest.json`, { id, name, kind: 'data', version: '0.1.0', description, net: spec });
net('net.rail', 'la ferrovia', 'La ferrovia: in città lungo le vie, fuori città per le valli, su rettilinei e curve ampie.', {
  support: 'field',
  rank: 1,
  route: 'line',
  section: 'railway',
  station: 'station',
  slope: 0.125,
  radius: 6,
  every: 2,
  works: { bridge: 36, viaduct: 54, tunnel: 108 },
  service: { vehicle: 'veicolo.motrice', coach: 'veicolo.carrozza', cars: 3, every: 160, stop: 12 },
});
net('net.road', 'la strada maestra', 'La strada maestra: da una contrada all’altra, fuori città dove la terra la lascia passare.', { support: 'field', rank: 2, route: 'wards', section: 'highroad', slope: 0.5, works: { bridge: 18, viaduct: 18, tunnel: 36 } });
net('net.street', 'la via', 'La via di città: marciapiede, carreggiata, marciapiede.', { rank: 3, route: 'grid', section: 'street', slope: 0.5, works: { bridge: 8 } });

// The vehicles of the tests: the motor car and the carriage of the trains, the tram one drives.
const index = read('models/index.json');
for (const [id, model, name, color] of [
  ['veicolo.motrice', 'motrice-prova', 'Motrice', '#b3262a'],
  ['veicolo.carrozza', 'carrozza-prova', 'Carrozza', '#2f6b4a'],
  ['veicolo.tram', 'tram-prova', 'Tram', '#c9a227'],
]) {
  index[model] = { class: 'object', name: `${name} di prova` };
  write(`models/${model}.xml`, readFileSync(path.join(root, `tests/fixtures/${model}.xml`), 'utf8').replace(/\r\n/g, '\n'));
  write(`modules/${id}/manifest.json`, {
    id,
    name,
    kind: 'entity',
    version: '0.1.0',
    description: `${name} aperto: il pianale, le sponde basse.`,
    appearance: { glyph: 'T', color, model, class: 'object' },
    physics: { solid: true, radius: 0.6 },
    vehicle: { medium: 'rail', speed: 4, accel: 2 },
  });
}
write('models/index.json', JSON.stringify(index, null, 1));

// The names of the lines and of the roads, so the boards of the platforms have one.
const names = existsSync(path.join(dir, 'world/names.json')) ? read('world/names.json') : { names: [] };
names.names = [...(names.names ?? []), ...['Linea dei Mirti', 'Linea del Guado', 'Linea delle Cave'].map((name) => ({ name, kind: 'line' })), ...['Via Maestra', 'Via del Borgo', 'Strada dei Colli'].map((name) => ({ name, kind: 'road' }))];
write('world/names.json', names);

// Where the two wanderers come in (T767).
const at = (opt('--posto') ?? '').split(',').map(Number);
if (at.length === 2 && at.every(Number.isFinite))
  for (const [id, y] of [['me', at[1]], ['ospite', at[1] + 4.4]])
    write(`world/players/${id}.json`, { at: 0, pos: { x: at[0], y }, needs: { hunger: 100, thirst: 100, energy: 100, health: 100, mana: 100 }, hand: { tokens: [], sel: 0 }, states: {}, slots: {} });

// A git repository of its own, with its first commit.
const git = (...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=prova', '-c', 'user.email=prova@localhost', ...a], { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
git('init', '-q');
git('add', '-A');
git('commit', '-q', '-m', 'genesi: la prova delle vie del campo (T744), la ferrovia e la strada maestra fuori griglia');
console.log(`universo ${cfg.name}: seme ${seed}, partita ${mode}, idrografia sì; la ferrovia e la strada maestra fuori griglia (net.rail, net.road), le vie (net.street), la motrice, la carrozza e il tram`);
