// T734 (ADR-0400): prepares a universe for the proof of the works of the nets in the browser, and says where its works are. The seed's
// universe with the true relief of the frontier (the Far West: terraces, cliffs, massifs), born with its hydrography, as a Genesis of that
// setting leaves it (no call), with two kinds of net written as its modules (no universe has its own until the Genesis of the nets writes
// them): the railway on lines and the highroad between the wards, the kinds of reference of the tests (tests/reti-mondo-criteri.ts), which
// build viaducts and tunnels. The universe is a git repository of its own (what the server of the game reads).
//
//   npx vite-node lab/banco/opere/prepara.ts -- <cartella dell'universo> [--seme 1337]
//
// Then it lays nothing: it asks the graph of the nets, as the kernel has it, where the runs of the works of the spans near the start are
// (the tunnels, the viaducts, the high bridges), and prints a point of each to go to with `?dev&teleport=X,Y`.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Kernel } from '../../../src/kernel/kernel';
import { bundledFiles } from '../../../src/kernel/bundle';
import { memoryStore } from '../../../src/kernel/repo';
import { MemoryChunks } from '../../../src/kernel/chunks';
import { MockAiModels } from '../../../src/kernel/ai/mock';
import { WORLD_THEMES } from '../../../src/kernel/themes';
import { WORKS, type Border, type WorldNets } from '../../../src/kernel/worldnet';

const args = process.argv.slice(2).filter((a) => a !== '--');
const dir = args[0];
if (!dir) {
  console.error("uso: npx vite-node lab/banco/opere/prepara.ts -- <cartella dell'universo> [--seme N]");
  process.exit(1);
}
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const seed = Number(opt('--seme') ?? 1337);

// The files: the seed's, the true relief and the hydrography, the theme of the frontier, the two kinds of net.
const cfg = JSON.parse(bundledFiles['universe.json']!);
const files: Record<string, string> = {
  ...bundledFiles,
  'universe.json': JSON.stringify({ ...cfg, name: path.basename(path.resolve(dir)), seed, nature: { ...cfg.nature, geography: 'continent', relief: 'true', hydro: true } }, null, 2) + '\n',
  'prompts/theme.md': WORLD_THEMES.find((t) => t.id === 'western')!.text,
};
const net = (id: string, name: string, spec: object) => (files[`modules/${id}/manifest.json`] = JSON.stringify({ id, name, kind: 'data', version: '0.1.0', description: name, net: spec }, null, 2) + '\n');
net('net.rail', 'la ferrovia', { rank: 1, route: 'line', section: 'railway', station: 'station', slope: 0.125, radius: 6, every: 2, works: { bridge: 36, viaduct: 54, tunnel: 108 } });
net('net.road', 'la strada maestra', { rank: 2, route: 'wards', section: 'highroad', slope: 0.5, works: { bridge: 18, viaduct: 18, tunnel: 36 }, shared: { 'net.rail': 'tramway' } });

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
git('commit', '-q', '-m', 'T734: il Far West delle opere (prova nel browser)');
console.log(`scritto ${dir}: ${Object.keys(files).length} file, seme ${seed}`);

// Where the works are: the runs of the spans of the wards around the start.
const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
const nets = (k as unknown as { worldNets(): WorldNets | undefined }).worldNets()!;
const S = nets.S;
const between = (a: readonly number[], b: readonly number[]): Border => (a[1] === b[1] ? { x: Math.min(a[0], b[0]), y: a[1], axis: 0 } : { x: a[0], y: Math.min(a[1], b[1]), axis: 1 });
for (const s of nets.spansIn(-3, -3, 2, 2)) {
  if (!s.made || !s.corners) continue;
  const line: Array<{ x: number; y: number; work: string; level: number }> = [];
  for (let c = 0; c + 1 < s.corners.length; c++) {
    const [a, b] = [s.corners[c], s.corners[c + 1]];
    const border = between(a, b);
    const seat = nets.seatsOn(border).find((x) => x.net === s.net || x.also === s.net);
    if (!seat) continue;
    const forward = b[0] > a[0] || b[1] > a[1];
    for (let u = 0; u < S; u++) {
      const t = forward ? u : S - 1 - u;
      line.push({ x: border.axis === 0 ? border.x * S + t + 0.5 : border.x * S, y: border.axis === 0 ? border.y * S : border.y * S + t + 0.5, work: WORKS[seat.works[t]], level: seat.levels[t] });
    }
  }
  for (let i = 0; i < line.length; ) {
    const w = line[i].work;
    if (w !== 'viaduct' && w !== 'tunnel' && w !== 'high') {
      i++;
      continue;
    }
    let j = i;
    while (j < line.length && line[j].work === w) j++;
    const first = line[i], last = line[j - 1], mid = line[(i + j) >> 1];
    console.log(`${s.id} ${w} ×${j - i}: da ${first.x},${first.y} a ${last.x},${last.y}, a metà ${mid.x},${mid.y} (livello ${mid.level})${i > 0 ? `; prima ${line[i - 1].x},${line[i - 1].y} (${line[i - 1].work})` : ''}`);
    i = j;
  }
}
