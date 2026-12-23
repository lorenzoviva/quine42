// T744 (ADR-0413): the ways of the field (src/kernel/fieldway.ts, worldnet.ts) on the reliefs the game has, offline, without calls,
// writing nothing in any universe:
//   npx vite-node lab/scripts/reti-campo.ts -- colline|far-west|costa|prova-colline|prova-terrazze|prova-costa [--semi 8] [--raggio 6]
//                                              [--tipi net.rail,net.road] [--foto <cartella>] [--json <file>] [--pixel 3]
// A world of each seed (`colline`: the seed's rolling hills; `far-west`: the frontier on the true relief; `costa`: an archipelago; `prova-*`:
// the reliefs of the proof, made of the seed alone), read as the nets read it; the kinds of reference off the grid (tests/fuori-griglia-
// criteri.ts: a railway on lines and a high road between the wards, both off the borders out of town, and the streets of the towns; one
// ward in three stands in for a town); the places of a square of `--raggio` each way. Printed: the spans made and those that leave the
// borders, why the others did not, the pieces of their ways (arcs, straights askew), what their profile asks of the ground; the criteria
// of the task (three orders the same world, every place carves the same line, a body and a track from node to node, no elbow, a clean
// join with the borders) and the cost. `--foto`: a map of each seed (the relief, the water, the towns in a warmer ground, the seats by
// their strips, the works by their colour, the nodes of the wards in white).
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { WARD_SPACING } from '../../src/kernel/distributions';
import { proofSource } from '../../src/kernel/netproof';
import { STRIPS, TILE_LAND, WORKS, type NetSource } from '../../src/kernel/worldnet';
import { SEEDS, worldFiles } from '../../tests/idrografia-criteri';
import { withDistricts } from '../../tests/reti-mondo-criteri';
import { coastSource, fieldCriteria, offGridTypes, type FieldCriteria } from '../../tests/fuori-griglia-criteri';
import { png } from './png';

const args = process.argv.filter((a) => a !== '--').slice(2);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const what = args[0] ?? 'colline';
const seeds = Number(opt('--semi') ?? 1);
const R = Number(opt('--raggio') ?? 6);
const photos = opt('--foto');
const P = Number(opt('--pixel') ?? 3);
const types = offGridTypes(opt('--tipi')?.split(','));
const report: Record<string, unknown> = {};
const total = { made: 0, off: 0, len: 0, arcs: 0, askew: 0, works: {} as Record<string, number>, bad: 0 };

for (let n = 0; n < seeds; n++) await trial(n);
if (seeds > 1) {
  const tiles = Object.values(total.works).reduce((a, b) => a + b, 0);
  console.log(`\n# ${what}, ${seeds} semi insieme: ${total.off} tratte fuori griglia su ${total.made} fatte, ${Math.round(total.len)} caselle di via (${total.arcs} pezzi d'arco, ${total.askew} rettilinei di sbieco); opere ${WORKS.filter((w) => total.works[w]).map((w) => `${w} ${((100 * total.works[w]) / tiles).toFixed(1).replace('.', ',')} %`).join(', ')}; criteri non retti ${total.bad}`);
}
const out = opt('--json');
if (out) await fs.writeFile(out, JSON.stringify(report, null, 1));
process.exit(0);

async function source(n: number): Promise<{ raw: NetSource; seed: number }> {
  if (what.startsWith('prova-')) {
    const seed = n + 1;
    return { seed, raw: what === 'prova-costa' ? coastSource(seed) : proofSource(what === 'prova-terrazze' ? 'terraces' : 'hills', seed) };
  }
  const seed = SEEDS[n % SEEDS.length] + Math.floor(n / SEEDS.length) * 7919;
  const files = what === 'far-west' ? worldFiles('true', seed, 'western') : worldFiles(what === 'costa' ? 'archipelago' : 'hills', seed);
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
  const raw = k.netSource();
  if (!raw) throw new Error('il mondo non ha un suolo da leggere');
  return { raw, seed };
}

async function trial(n: number): Promise<void> {
  const { raw, seed } = await source(n);
  const S = raw.place;
  const read = new Set<string>();
  const src = withDistricts({ ...raw, kind: (x, y) => (read.add(`${Math.floor(x / S)},${Math.floor(y / S)}`), raw.kind(x, y)) }, seed);
  const t = performance.now();
  const got = fieldCriteria(src, seed, types, R);
  const took = performance.now() - t;
  const made = got.spans.filter((s) => s.made);
  const len = got.off.reduce((a, s) => a + s.field!.len, 0);
  console.log(`\n# ${what}, seme ${seed}: ${(2 * R + 1) ** 2} luoghi, ${read.size} letti, ${(took / 1000).toFixed(1).replace('.', ',')} s (tre ordini)`);
  for (const type of types) {
    const mine = got.spans.filter((s) => s.net === type.id);
    if (!mine.length) continue;
    const whys: Record<string, number> = {};
    for (const s of mine) if (!s.made) whys[s.why ?? 'slope'] = (whys[s.why ?? 'slope'] ?? 0) + 1;
    const off = mine.filter((s) => s.made && s.field);
    const bent = off.filter((s) => [...got.pieces.values()].some((p) => p.net === s.net && p.span === `${s.i},${s.j},${s.d}` && p.arc));
    console.log(`${type.id} (${type.name}): tratte ${mine.filter((s) => s.made).length} su ${mine.length}, fuori griglia ${off.length} (con curve ${bent.length}), lunghezza media della via ${off.length ? Math.round(off.reduce((a, s) => a + s.field!.len, 0) / off.length) : 0} caselle${Object.keys(whys).length ? `; rifiuti ${Object.entries(whys).map(([w, c]) => `${w} ${c}`).join(', ')}` : ''}`);
  }
  console.log(`vie: ${JSON.stringify(got.nets.ways)}; pezzi ${got.pieces.size} (${got.kinks.arcs} d'arco, ${got.kinks.askew} rettilinei di sbieco); opere ${JSON.stringify(got.works)}`);
  const bad = [...(got.same ? [] : ['tre ordini: MONDI DIVERSI']), ...got.carve.breaks, ...got.unwalked, ...got.unjoined, ...got.kinks.kinks, ...got.track.breaks, ...got.joins, ...got.disagree];
  console.log(`criteri: tre ordini ${got.same ? 'lo stesso mondo' : 'MONDI DIVERSI'}; caselle di via ${got.carve.tiles}, sui bordi ${got.carve.edges}; binario percorso ${Math.round(got.track.run)} caselle; non retti ${bad.length}`);
  for (const b of bad.slice(0, 6)) console.log(`    ${b}`);
  total.made += made.length;
  total.off += got.off.length;
  total.len += len;
  total.arcs += got.kinks.arcs;
  total.askew += got.kinks.askew;
  total.bad += bad.length;
  for (const [w, c] of Object.entries(got.works)) total.works[w] = (total.works[w] ?? 0) + c;
  report[`${what} ${seed}`] = { seed, places: read.size, seconds: took / 1000, made: made.length, off: got.off.length, len, ways: got.nets.ways, works: got.works, bad };
  if (photos) await picture(path.join(photos, `${what}-${seed}.png`), src, got);
}

/** The map of a world: the ground and the water, the towns, the seats of the ground by their strips and their works, the nodes of the wards. */
async function picture(file: string, src: NetSource, got: FieldCriteria): Promise<void> {
  const S = src.place, lo = -R * S, n = (2 * R + 1) * S;
  const data = new Uint8ClampedArray(n * P * n * P * 4);
  const put = (col: number, row: number, c: readonly [number, number, number]) => {
    const x = col - lo, y = row - lo;
    if (x < 0 || y < 0 || x >= n || y >= n) return;
    for (let dy = 0; dy < P; dy++) for (let dx = 0; dx < P; dx++) data.set([c[0], c[1], c[2], 255], ((y * P + dy) * n * P + x * P + dx) * 4);
  };
  let top = src.seaLevel + 1;
  for (let row = lo; row < lo + n; row += 3) for (let col = lo; col < lo + n; col += 3) top = Math.max(top, src.level(col, row));
  const mix = (a: readonly [number, number, number], b: readonly [number, number, number], f: number): [number, number, number] => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  const STRIP: Record<string, [number, number, number]> = { roadway: [72, 72, 82], sidewalk: [196, 196, 204], track: [66, 40, 28], platform: [222, 204, 152], verge: [150, 172, 118], parking: [112, 112, 126], channel: [84, 150, 220], path: [206, 178, 122], conduit: [120, 120, 120] };
  const WORK: Record<string, [number, number, number] | undefined> = { embankment: [240, 150, 50], cutting: [150, 88, 36], bridge: [120, 232, 244], high: [120, 232, 244], viaduct: [224, 84, 224], tunnel: [16, 16, 22] };
  for (let row = lo; row < lo + n; row++)
    for (let col = lo; col < lo + n; col++) {
      const cx = Math.floor(col / S), cy = Math.floor(row / S);
      const edge = col - cx * S === 0 || row - cy * S === 0 ? 0.86 : 1;
      const kind = src.kind(col, row);
      let c: [number, number, number];
      if (kind !== TILE_LAND) c = kind === 1 ? [58, 104, 176] : [10, 10, 16];
      else {
        const h = Math.min(1, Math.max(0, (src.level(col, row) - src.seaLevel) / Math.max(6, top - src.seaLevel)));
        c = [96 + 110 * h, 150 - 30 * h, 84 - 20 * h];
        if (src.district?.(cx, cy)) c = mix(c, [222, 190, 150], 0.3);
      }
      put(col, row, [c[0] * edge, c[1] * edge, c[2] * edge]);
      const g = got.seats.get(`${cx},${cy}`)?.layers.ground;
      const i = (row - cy * S) * S + (col - cx * S);
      if (!g?.net[i]) continue;
      const strip = STRIPS[g.strip[i] - 1], work = WORK[WORKS[g.work[i]]];
      if (WORKS[g.work[i]] === 'tunnel') ((col + row) & 1) === 0 && put(col, row, mix(STRIP[strip], work!, 0.7));
      else put(col, row, work ? mix(STRIP[strip], work, strip === 'roadway' || strip === 'track' ? 0.35 : 0.6) : STRIP[strip]);
    }
  const w = Math.ceil(R / WARD_SPACING) + 1;
  for (let j = -w; j <= w; j++)
    for (let i = -w; i <= w; i++) {
      const m = got.nets.masterNode(i, j);
      if (m) for (let dy = -2; dy < 2; dy++) for (let dx = -2; dx < 2; dx++) put(m[0] * S + dx, m[1] * S + dy, Math.abs(dx + 0.5) > 1 || Math.abs(dy + 0.5) > 1 ? [20, 20, 20] : [255, 255, 255]);
    }
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, png({ w: n * P, h: n * P, data }));
  console.log(`    carta: ${file.split(path.sep).join('/')}`);
}
