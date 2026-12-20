// T707 (ADR-0397): prepares a universe for the proof of the rivers and the nets in the browser, at no cost. A hills world of the seed
// born with its hydrography (as tests/reti-fiumi.test.ts makes it), a town of villages on its best grass, and four kinds of net written
// by hand (no universe has its own until the Genesis of the nets): the highroad, the streets of the town, the towpath along every river
// with the spots of the bank, and a canal. Written as a universe on the disk (a git repository of its own), and the places worth a look
// told: where the towpath runs, where a way crosses a river on a bridge, where a canal starts from a river, where the spots stand.
//
//   npx vite-node lab/banco/reti-fiumi/prepara.ts -- universes/<nome> [--seme 1337] [--raggio 4]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Kernel, type Chunk } from '../../../src/kernel/kernel';
import { memoryStore } from '../../../src/kernel/repo';
import { MemoryChunks } from '../../../src/kernel/chunks';
import { MockAiModels } from '../../../src/kernel/ai/mock';
import { STRIPS, WORKS } from '../../../src/kernel/worldnet';
import { wateredFiles } from '../../../tests/idrografia-mondo';
import { planAll, signedSeat, townSite, withGrid, withNets, withTown } from '../../../tests/reti-luoghi-criteri';

const args = process.argv.slice(2).filter((a) => a !== '--');
const dir = args[0];
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
if (!dir) {
  console.error('uso: npx vite-node lab/banco/reti-fiumi/prepara.ts -- universes/<nome> [--seme 1337] [--raggio 4]');
  process.exit(1);
}
if (existsSync(path.join(dir, 'universe.json'))) {
  console.error(`${dir} ha già un universo: scegli un'altra cartella`);
  process.exit(1);
}
const seed = Number(opt('--seme') ?? 1337), R = Number(opt('--raggio') ?? 4);
const boot = (files: Record<string, string>) => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
const mod = (id: string, name: string, description: string, net: object): Record<string, string> => ({ [`modules/${id}/manifest.json`]: JSON.stringify({ id, name, kind: 'data', version: '0.1.0', description, net }, null, 2) + '\n' });

const base = wateredFiles('hills', seed);
const town = townSite(await boot(base));
const files: Record<string, string> = {
  ...withGrid(withTown(withNets(base, ['net.road', 'net.street']), town, 2), 'village', 'every'),
  ...mod('net.alzaia', "l'alzaia", 'Il sentiero lungo le due rive di ogni fiume, coi suoi mulini, lavatoi e pontili.', {
    support: 'field', route: 'bank', along: 'all', rank: 0, section: [{ strip: 'path', width: 4 }], slope: 0.5,
    spots: [{ spot: 'mill', name: 'river.mill' }, { spot: 'wash', name: 'river.wash' }, { spot: 'jetty', name: 'river.jetty' }],
  }),
  ...mod('net.canale', 'il canale', "Il canale che prende l'acqua da un fiume, in piano al suo pelo, fra due banchine.", { rank: 1, route: 'wards', section: 'canal', slope: 0, works: { earth: 4, bridge: 18 } }),
};
const cfg = JSON.parse(files['universe.json']);
cfg.name = path.basename(path.resolve(dir));
files['universe.json'] = JSON.stringify(cfg, null, 2) + '\n';

// The places worth a look, as the kernel lays them (the deferred generation's way).
const k = await boot(files);
const places: Array<[number, number]> = [];
for (let y = town[1] - R; y <= town[1] + R; y++) for (let x = town[0] - R; x <= town[0] + R; x++) places.push([x, y]);
await planAll(k, places);
const S = k.config.chunkSize;
console.log(`città attorno a ${town.join(',')}; luoghi ${places.length}`);
for (const [cx, cy] of places) {
  const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
  const seat = ch.seat;
  if (!seat) continue;
  const bank = [...seat.held].filter((i) => seat.pins[i] === undefined).length;
  let river = 0;
  for (const i of seat.bridges) {
    const h = k.hydroInfoAt(cx * S + (i % S), cy * S + Math.floor(i / S));
    if (h && h.kind !== 'dry') river++;
  }
  const g = signedSeat(k, cx, cy);
  let intake = 0;
  for (let i = 0; g?.layers.ground && i < S * S; i++) {
    const L = g.layers.ground;
    if (L.net[i] && g.nets[L.net[i] - 1] === 'net.canale' && STRIPS[L.strip[i] - 1] === 'channel' && WORKS[L.work[i]] === 'level' && k.palette[ch.draft[i]]?.layer === 'liquid') intake++;
  }
  const spots = (seat.spots ?? []).map((s) => `${s.spot}@${s.i % S},${Math.floor(s.i / S)}`).join(' ');
  if (bank || river || intake || spots) console.log(`${cx},${cy}: alzaia ${bank}, ponti sul fiume ${river}, presa del canale ${intake}${spots ? `, posti ${spots}` : ''}`);
}

for (const [p, text] of Object.entries(files)) {
  mkdirSync(path.dirname(path.join(dir, p)), { recursive: true });
  writeFileSync(path.join(dir, p), text);
}
const git = (...a: string[]) => execFileSync('git', ['-C', dir, '-c', 'user.name=prova', '-c', 'user.email=prova@localhost', ...a], { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
git('init', '-q');
git('add', '-A');
git('commit', '-q', '-m', 'prova T707: le colline con i fiumi, la maestra, le vie, l’alzaia e il canale');
console.log(`universo ${cfg.name} scritto in ${dir}`);
