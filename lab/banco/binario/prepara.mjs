// T737 (ADR-0410): prepares the universe of the proof of the rails in the browser. From the seed (`universe/`) it makes a new universe,
// without a call to a model: the hills of the seed 42 born with their hydrography, the railway of reference as its only kind of net
// (`net.rail`: lines every two rows and columns of wards, `railway` with its stations, radius 6), the tram of the tests
// (`tests/fixtures/tram-prova.xml`, a module whose `vehicle` says `rail`), and a small system of its own (`sys.deposito`) that puts the
// tram on the track beside the start of the world once, where none is: in a multiplayer game the world runs in its own process and nothing
// can be put in it from the console of a browser. With this seed the railway runs along the north side of the place where every wanderer
// starts, and the node east of it is a junction: a switch, the straight and the wide arc to the south.
//
//   node lab/banco/binario/prepara.mjs <cartella dell'universo da creare> [--partita multiplayer|single] [--seme 42]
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
  console.error("uso: node lab/banco/binario/prepara.mjs <cartella dell'universo da creare, che non c'è> [--partita multiplayer|single] [--seme 42]");
  process.exit(1);
}
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const mode = opt('--partita') ?? 'multiplayer';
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

// The railway of reference (tests/reti-mondo-criteri.ts): a kind of net of the universe, a data module.
write('modules/net.rail/manifest.json', {
  id: 'net.rail',
  name: 'la ferrovia',
  kind: 'data',
  version: '0.1.0',
  description: 'La ferrovia: un binario fra due cigli, le banchine accanto ai nodi delle contrade, curve di raggio sei.',
  net: { rank: 1, route: 'line', section: 'railway', station: 'station', slope: 0.125, radius: 6, every: 2, works: { bridge: 36, viaduct: 54, tunnel: 108 } },
});

// The tram of the tests: its program, its entry in the index of the models, its module.
const index = read('models/index.json');
index['tram-prova'] = { class: 'object', name: 'Tram di prova' };
write('models/index.json', JSON.stringify(index, null, 1));
write('models/tram-prova.xml', readFileSync(path.join(root, 'tests/fixtures/tram-prova.xml'), 'utf8').replace(/\r\n/g, '\n'));
write('modules/veicolo.tram/manifest.json', {
  id: 'veicolo.tram',
  name: 'Tram',
  kind: 'entity',
  version: '0.1.0',
  description: 'Un tram aperto: il pianale, due sponde basse, il cruscotto e il fanale a prua.',
  appearance: { glyph: 'T', color: '#b3262a', model: 'tram-prova', class: 'object' },
  physics: { solid: true, radius: 0.6 },
  vehicle: { medium: 'rail', speed: 4, accel: 2 },
});

// The depot: once, where the world has no vehicle, the tram on the track west of the start (the kernel puts it on the rails nearest it).
write('modules/sys.deposito/manifest.json', {
  id: 'sys.deposito',
  name: 'Il deposito dei tram',
  kind: 'system',
  version: '0.1.0',
  description: 'Mette il tram della prova sul binario accanto alla partenza, una volta, se il mondo non ne ha.',
  logic: 'logic.lua',
  order: 90,
});
write(
  'modules/sys.deposito/logic.lua',
  [
    '-- The depot of the proof of the rails (T737): the tram on the track beside the start, once, where the world has no vehicle.',
    'local M = {}',
    'local waited = 0',
    '',
    'function M.update(dt)',
    '  if waited < 0 then return end',
    '  waited = waited + dt',
    '  -- A little after the world began: the places around the start are planned, their tracks known.',
    '  if waited < 3 then return end',
    '  waited = -1',
    "  if ecs.first('vehicle') then return end",
    "  world.spawn('veicolo.tram', -8, 0)",
    'end',
    '',
    'return M',
    '',
  ].join('\n'),
);

// A git repository of its own, with its first commit.
const git = (...a) => execFileSync('git', ['-C', dir, '-c', 'user.name=prova', '-c', 'user.email=prova@localhost', ...a], { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
git('init', '-q');
git('add', '-A');
git('commit', '-q', '-m', 'genesi: la prova dei binari (T737), la ferrovia di riferimento e il tram');
console.log(`universo ${cfg.name}: seme ${seed}, partita ${mode}, idrografia sì; la ferrovia (net.rail), il tram (veicolo.tram), il deposito (sys.deposito)`);
