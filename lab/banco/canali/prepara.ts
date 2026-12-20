// T741 (ADR-0401): prepares a universe for the proof of the canals in the browser, and says where its canal and its bridges are. The seed's
// universe on the hills, another seed, born with its hydrography (as tests/idrografia-mondo.ts makes it, no call), with two kinds of net
// written as its modules (no universe has its own until the Genesis of the nets writes them): the canal first, then the highroad of the
// tests, which builds viaducts and so crosses the canal on its high bridges; and a boat (the test boat, `tests/fixtures/barca-prova.xml`),
// the seed having none on the water. The universe is a git repository of its own (what the server of the game reads).
//
//   npx vite-node lab/banco/canali/prepara.ts -- <cartella dell'universo> [--seme 1337]
//
// Then it lays nothing: it asks the graph of the nets where the canal of the ward (0, -3) runs, and the corners where the highroad passes over
// it on a high bridge.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Kernel } from '../../../src/kernel/kernel';
import { bundledFiles } from '../../../src/kernel/bundle';
import { memoryStore } from '../../../src/kernel/repo';
import { MemoryChunks } from '../../../src/kernel/chunks';
import { MockAiModels } from '../../../src/kernel/ai/mock';
import { WORKS, type WorldNets } from '../../../src/kernel/worldnet';

const args = process.argv.slice(2).filter((a) => a !== '--');
const dir = args[0];
if (!dir) {
  console.error("uso: npx vite-node lab/banco/canali/prepara.ts -- <cartella dell'universo> [--seme N]");
  process.exit(1);
}
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const seed = Number(opt('--seme') ?? 1337);

// The files: the seed's on the hills with the hydrography, the two kinds of net, the boat.
const cfg = JSON.parse(bundledFiles['universe.json']!);
const files: Record<string, string> = {
  ...bundledFiles,
  'universe.json': JSON.stringify({ ...cfg, name: path.basename(path.resolve(dir)), seed, nature: { ...cfg.nature, geography: 'continent', hydro: true } }, null, 2) + '\n',
};
const mod = (id: string, manifest: object) => (files[`modules/${id}/manifest.json`] = JSON.stringify({ id, version: '0.1.0', ...manifest }, null, 2) + '\n');
mod('net.canale', { name: 'il canale', kind: 'data', description: 'il canale', net: { rank: 1, route: 'wards', section: 'canal', slope: 0, works: { earth: 4, bridge: 18 } } });
mod('net.road', { name: 'la strada maestra', kind: 'data', description: 'la strada maestra', net: { rank: 2, route: 'wards', section: 'highroad', slope: 0.5, works: { bridge: 18, viaduct: 18, tunnel: 36 } } });
const index = JSON.parse(files['models/index.json']!);
index['barca-prova'] = { class: 'object', name: 'Barca di prova' };
files['models/index.json'] = JSON.stringify(index, null, 1) + '\n';
files['models/barca-prova.xml'] = readFileSync(new URL('../../../tests/fixtures/barca-prova.xml', import.meta.url), 'utf8').split('\r').join('');
mod('vehicle.barca', { name: 'Barca', kind: 'entity', description: 'una barca a remi', appearance: { glyph: 'B', color: '#8a5a2b', model: 'barca-prova', class: 'object' }, physics: { solid: true, radius: 0.5 }, vehicle: { medium: 'water', speed: 1.5, accel: 4, turn: 1, draught: 'shallow' } });

if (existsSync(path.join(dir, '.git'))) {
  console.error(`${dir} esiste già: lo script non tocca un universo che c'è`);
  process.exit(1);
}
for (const [p, text] of Object.entries(files)) {
  mkdirSync(path.dirname(path.join(dir, p)), { recursive: true });
  writeFileSync(path.join(dir, p), text);
}
writeFileSync(path.join(dir, '.gitattributes'), '* text=auto eol=lf\n');
const git = (...a: string[]) => execFileSync('git', ['-C', dir, '-c', 'user.name=quine42', '-c', 'user.email=kernel@quine42.invalid', ...a], { stdio: 'pipe' });
git('init', '-q');
git('add', '-A');
git('commit', '-q', '-m', 'T741: le colline del canale (prova nel browser)');
console.log(`scritto ${dir}: ${Object.keys(files).length} file, seme ${seed}`);

// Where the canal is, and its high bridges.
const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
const nets = (k as unknown as { worldNets(): WorldNets | undefined }).worldNets()!;
const S = nets.S;
const span = nets.span('net.canale', 0, -3, 0);
console.log(`il canale ${span?.id}: ${span?.made ? JSON.stringify(span.corners) : `non c'è (${span?.why})`}`);
for (const [x, y] of span?.corners ?? []) {
  const node = nets.node(x, y);
  const high = node?.arms.filter((a) => a.seat.net === 'net.road' && WORKS[a.seat.works[a.side === 1 || a.side === 3 ? 0 : S - 1]] === 'high');
  const water = node?.arms.filter((a) => a.seat.net === 'net.canale').length;
  console.log(`angolo ${x},${y} (caselle ${x * S},${y * S}): ${water === 1 ? 'darsena' : 'canale'}${high?.length ? `, ponte alto della maestra (livello ${high[0].seat.levels[high[0].side === 1 || high[0].side === 3 ? 0 : S - 1]})` : ''}`);
}
