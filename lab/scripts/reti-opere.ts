// T734 (ADR-0400): the numbers of the study's § 6.3 (docs/design/reti-su-piu-blocchi.md) on the graph of the nets as the game has it now
// that the works are of the world: the true relief of the Far West (or the hills), the railway and the highroad of reference, the wards
// whose node lies within eight places of the start. Spans made, wards joined, and what the seats ask of the ground, tile by tile.
//
//   npx vite-node lab/scripts/reti-opere.ts -- [far-west|colline] [--semi 1337,2024,7]
import { Kernel } from '../../src/kernel/kernel';
import { bundledFiles } from '../../src/kernel/bundle';
import { memoryStore } from '../../src/kernel/repo';
import { MemoryChunks } from '../../src/kernel/chunks';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { WORLD_THEMES } from '../../src/kernel/themes';
import { WARD_SPACING } from '../../src/kernel/distributions';
import { WORKS, type Border, type WorldNets } from '../../src/kernel/worldnet';

const args = process.argv.slice(2).filter((a) => a !== '--');
const relief = args.find((a) => a === 'far-west' || a === 'colline') ?? 'far-west';
const seeds = (args.includes('--semi') ? args[args.indexOf('--semi') + 1] : '1337,2024,7').split(',').map(Number);
const between = (a: readonly number[], b: readonly number[]): Border => (a[1] === b[1] ? { x: Math.min(a[0], b[0]), y: a[1], axis: 0 } : { x: a[0], y: Math.min(a[1], b[1]), axis: 1 });

for (const seed of seeds) {
  const cfg = JSON.parse(bundledFiles['universe.json']!);
  const files: Record<string, string> = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, seed, nature: { ...cfg.nature, geography: 'continent', ...(relief === 'far-west' ? { relief: 'true' } : {}), hydro: true } }, null, 2) + '\n' };
  if (relief === 'far-west') files['prompts/theme.md'] = WORLD_THEMES.find((t) => t.id === 'western')!.text;
  const net = (id: string, name: string, spec: object) => (files[`modules/${id}/manifest.json`] = JSON.stringify({ id, name, kind: 'data', version: '0.1.0', description: name, net: spec }, null, 2) + '\n');
  net('net.rail', 'la ferrovia', { rank: 1, route: 'line', section: 'railway', station: 'station', slope: 0.125, radius: 6, every: 2, works: { bridge: 36, viaduct: 54, tunnel: 108 } });
  net('net.road', 'la strada maestra', { rank: 2, route: 'wards', section: 'highroad', slope: 0.5, works: { bridge: 18, viaduct: 18, tunnel: 36 }, shared: { 'net.rail': 'tramway' } });
  const t0 = performance.now();
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
  const nets = (k as unknown as { worldNets(): WorldNets | undefined }).worldNets()!;
  // The wards whose node lies within eight places of the start.
  const wards: Array<[number, number]> = [];
  const R = 8;
  for (let j = -3; j <= 2; j++)
    for (let i = -3; i <= 2; i++) {
      const n = nets.masterNode(i, j);
      if (n && Math.max(Math.abs(n[0]), Math.abs(n[1])) <= R) wards.push([i, j]);
    }
  const inside = new Set(wards.map(([i, j]) => `${i},${j}`));
  for (const kind of ['net.road', 'net.rail']) {
    let wanted = 0, made = 0;
    const joined = new Set<string>();
    const works: Record<string, number> = {};
    const why: Record<string, number> = {};
    for (const [i, j] of wards)
      for (const d of [0, 1] as const) {
        const s = nets.span(kind, i, j, d);
        if (!s || !inside.has(`${i + (d === 0 ? 1 : 0)},${j + (d === 1 ? 1 : 0)}`)) continue;
        wanted++;
        if (!s.made || !s.corners) {
          why[s.why ?? '?'] = (why[s.why ?? '?'] ?? 0) + 1;
          continue;
        }
        made++;
        joined.add(`${i},${j}`).add(`${i + (d === 0 ? 1 : 0)},${j + (d === 1 ? 1 : 0)}`);
        for (let c = 0; c + 1 < s.corners.length; c++) {
          const seat = nets.seatsOn(between(s.corners[c], s.corners[c + 1])).find((x) => x.net === kind || x.also === kind);
          if (seat) for (const w of seat.works) works[WORKS[w]] = (works[WORKS[w]] ?? 0) + 1;
        }
      }
    const all = Object.values(works).reduce((a, b) => a + b, 0) || 1;
    const pct = (ws: string[]) => ((100 * ws.reduce((n, w) => n + (works[w] ?? 0), 0)) / all).toFixed(1);
    console.log(`${relief} seme ${seed} ${kind}: tratte ${made} su ${wanted}, contrade unite ${joined.size} su ${wards.length}; al suolo ${pct(['level'])} %, terra mossa ${pct(['embankment', 'cutting'])} %, ponte basso ${pct(['bridge'])} %, ponte alto ${pct(['high'])} %, viadotto ${pct(['viaduct'])} %, galleria ${pct(['tunnel'])} %; rifiutate ${JSON.stringify(why)}`);
  }
  console.log(`  (${((performance.now() - t0) / 1000).toFixed(1)} s, ${WARD_SPACING} luoghi a contrada)`);
}
