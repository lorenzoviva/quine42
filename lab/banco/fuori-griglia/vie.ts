// T744 (ADR-0413): the ways of the field of a universe on the disk, around its start: what the proof in the browser goes to look at.
//   npx vite-node lab/banco/fuori-griglia/vie.ts -- universes/<nome> [--contrade 1] [--corse] [--foto <file.png>]
// The universe is read and not written. Printed for every span off the grid of the wards within `--contrade` of the first: its net, its two
// nodes, the corners of the borders it leaves and joins, how long its way is, the pieces of it (straights askew, arcs) and a point of the
// way every dozen tiles (where to stand to see it). `--foto`: a map of the places around the start, the seats by their strips.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../../src/kernel/bundle';
import { prepareUniverse } from '../../../src/kernel/universes';
import { Kernel } from '../../../src/kernel/kernel';
import { memoryStore } from '../../../src/kernel/repo';
import { MockAiModels } from '../../../src/kernel/ai/mock';
import { curvePoint, geomOf, type WayPiece } from '../../../src/kernel/fieldway';
import { placeSeat } from '../../../src/kernel/netseat';
import { STRIPS, TILE_LAND, WORKS, type WorldNets } from '../../../src/kernel/worldnet';
import { lineWay, stretchKey, stretchOf } from '../../../src/kernel/trains';
import { png } from '../../scripts/png';

const args = process.argv.filter((a) => a !== '--').slice(2);
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const dir = path.resolve(args[0] ?? '');
const W = Number(opt('--contrade') ?? 1);

const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
const raw: Record<string, string> = {};
for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) raw[p] = await fs.readFile(path.join(dir, p), 'utf8');
const k = await Kernel.boot({ files: prepareUniverse(raw, bundledFiles).files, store: memoryStore(), ai: new MockAiModels() });
const nets = (k as unknown as { worldNets(): WorldNets | undefined }).worldNets();
if (!nets) throw new Error('il mondo non ha reti');
const S = nets.S;
const spans = nets.spansIn(-W - 1, -W - 1, W, W);
console.log(`# ${path.basename(dir)}: ${spans.filter((s) => s.made).length} tratte fatte su ${spans.length}, ${spans.filter((s) => s.made && s.field).length} fuori griglia; ${JSON.stringify(nets.ways)}`);
for (const s of spans) {
  if (!s.made) {
    console.log(`${s.id}: non c'è (${s.why})`);
    continue;
  }
  if (!s.field) {
    console.log(`${s.id}: sui confini ${s.corners!.map((c) => c.join(',')).join(' ')}`);
    continue;
  }
  const pieces = new Map<string, WayPiece>();
  for (const [x, y] of s.field.places) for (const p of nets.waysNear(x, y)) if (p.net === s.net && p.span === `${s.i},${s.j},${s.d}`) pieces.set(p.id, p);
  const list = [...pieces.values()].sort((a, b) => a.at - b.at);
  const points: string[] = [];
  for (const p of list) {
    const g = geomOf(p);
    for (let at = Math.ceil(p.at / 12) * 12; at < p.at + g.len; at += 12) {
      const q = curvePoint(p, g, at - p.at);
      points.push(`${Math.round(q.x)},${Math.round(q.y)}`);
    }
  }
  const works: Record<string, number> = {};
  for (const p of list) for (const w of p.works) works[WORKS[w]] = (works[WORKS[w]] ?? 0) + 1;
  console.log(`${s.id}: da ${s.from} a ${s.to}; confini ${s.corners!.slice(0, s.field.gap + 1).map((c) => c.join(',')).join(' ')} | via ${Math.round(s.field.len)} caselle, ${list.filter((p) => p.arc).length} pezzi d'arco, ${list.filter((p) => !p.arc && Math.abs(p.x1 - p.x0) > 1 && Math.abs(p.y1 - p.y0) > 1).length} di sbieco | ${s.corners!.slice(s.field.gap + 1).map((c) => c.join(',')).join(' ')}; opere ${JSON.stringify(works)}; punti ${points.join(' ')}`);
}

// The runs of its lines (where a kind says a service): of every stretch, its stops in the world and the pieces of way it runs on.
if (args.includes('--corse')) {
  const seen = new Set<string>();
  // As the kernel serves its lines (`servedLines`): how many spans a run goes, how long its train is.
  for (const line of (k as unknown as { servedLines(): ReadonlyArray<{ service: { net: string }; n: number; long: number }> }).servedLines()) {
    const type = nets.types.find((t) => t.id === line.service.net);
    if (!type) continue;
    for (const s of spans.filter((x) => x.net === type.id)) {
      const st = stretchOf(nets, type.id, s.d, s.d === 0 ? s.j : s.i, s.d === 0 ? s.i : s.j, line.n, k.config.seed);
      if (!st || seen.has(stretchKey(st))) continue;
      seen.add(stretchKey(st));
      const way = lineWay(nets, st, line.long, type.radius);
      console.log(`corsa ${stretchKey(st)} (tratte ${st.from}..${st.to}): ${way ? `${Math.round(way.path.len)} caselle, ${way.path.steps.filter((e) => e.p.free).length} pezzi di via; fermate ${way.stops.map((at) => { const q = way.path.pose(at); return `${q.x.toFixed(0)},${q.y.toFixed(0)}`; }).join(' → ')}` : 'nessuna via'}`);
    }
  }
}

const photo = opt('--foto');
if (photo) {
  const R = (W + 1) * 4, P = 3, lo = -R * S, n = (2 * R + 1) * S;
  const src = k.netSource()!;
  const data = new Uint8ClampedArray(n * P * n * P * 4);
  const put = (col: number, row: number, c: readonly [number, number, number]) => {
    const x = col - lo, y = row - lo;
    if (x < 0 || y < 0 || x >= n || y >= n) return;
    for (let dy = 0; dy < P; dy++) for (let dx = 0; dx < P; dx++) data.set([c[0], c[1], c[2], 255], ((y * P + dy) * n * P + x * P + dx) * 4);
  };
  const STRIP: Record<string, [number, number, number]> = { roadway: [72, 72, 82], sidewalk: [196, 196, 204], track: [66, 40, 28], platform: [222, 204, 152], verge: [150, 172, 118], parking: [112, 112, 126], channel: [84, 150, 220], path: [206, 178, 122], conduit: [120, 120, 120] };
  let top = src.seaLevel + 1;
  for (let row = lo; row < lo + n; row += 3) for (let col = lo; col < lo + n; col += 3) top = Math.max(top, src.level(col, row));
  for (let cy = -R; cy <= R; cy++)
    for (let cx = -R; cx <= R; cx++) {
      const g = placeSeat(nets, cx, cy).layers.ground;
      const town = (k as unknown as { districtAt(x: number, y: number): string }).districtAt(cx, cy) !== 'none';
      for (let i = 0; i < S * S; i++) {
        const col = cx * S + (i % S), row = cy * S + Math.floor(i / S);
        const edge = i % S === 0 || i < S ? 0.86 : 1;
        const kind = src.kind(col, row);
        const h = Math.min(1, Math.max(0, (src.level(col, row) - src.seaLevel) / Math.max(6, top - src.seaLevel)));
        let c: [number, number, number] = kind !== TILE_LAND ? (kind === 1 ? [58, 104, 176] : [10, 10, 16]) : [96 + 110 * h, 150 - 30 * h, 84 - 20 * h];
        if (town && kind === TILE_LAND) c = [c[0] * 0.7 + 66, c[1] * 0.7 + 57, c[2] * 0.7 + 45];
        if (g?.net[i]) {
          c = STRIP[STRIPS[g.strip[i] - 1]];
          const work = WORKS[g.work[i]];
          if (work === 'bridge' || work === 'high') c = [120, 232, 244];
          else if (work === 'viaduct') c = [224, 84, 224];
          else if (work === 'tunnel') c = (col + row) & 1 ? [16, 16, 22] : c;
        }
        put(col, row, [c[0] * edge, c[1] * edge, c[2] * edge]);
      }
    }
  for (let j = -W - 1; j <= W + 1; j++)
    for (let i = -W - 1; i <= W + 1; i++) {
      const m = nets.masterNode(i, j);
      if (m) for (let dy = -2; dy < 2; dy++) for (let dx = -2; dx < 2; dx++) put(m[0] * S + dx, m[1] * S + dy, Math.abs(dx + 0.5) > 1 || Math.abs(dy + 0.5) > 1 ? [20, 20, 20] : [255, 255, 255]);
    }
  // The start of the world: a red dot.
  for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) put(dx, dy, [230, 40, 40]);
  await fs.mkdir(path.dirname(path.resolve(photo)), { recursive: true });
  await fs.writeFile(photo, png({ w: n * P, h: n * P, data }));
  console.log(`carta: ${photo}`);
}
process.exit(0);
