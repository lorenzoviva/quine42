// T729 (ADR-0390): the graph of the nets of the world (src/kernel/worldnet.ts) on the reliefs the game has, offline, without calls, writing
// nothing in any universe:
//   npx vite-node lab/scripts/reti-grafo.ts -- colline|far-west|universes/<nome> [--semi 8] [--contrade 2] [--tipi net.rail,net.road]
//                                               [--idro] [--foto <cartella>] [--json <file>] [--pixel 3]
// A world of each seed (`colline`: the seed's rolling hills; `far-west`: the frontier on the true relief; a universe on disk: its own, the
// seeds after the first from its seed on), read through `Kernel.netSource` as the nets read it; the kinds of net of reference
// (tests/reti-mondo-criteri.ts: a railway on lines, a highroad between the wards, the streets and the sewers of the towns, a ring road and a
// tree of tubes from programs; one ward in three of the seed stands in for a town); the spans of the wards within `--contrade` of the first,
// the seat of every place they cross. Printed for each kind: the spans made and refused and why, the tiles by what the profile asks of the
// ground, the curves, the lines that end; then the criteria (the same world in three orders, every tile of a seat that goes on beyond its
// border, a body from node to node) and the cost (the places read, the time cold and with the ground already read). `--idro`: a world born
// with its hydrography (the bridges on its rivers). `--foto`: a map of each seed (the relief in greens, the water in blue, the borders of
// the places, the seats by their strips, the works by their colour, the nodes of the wards in white, the spans refused in red).
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { WARD_SPACING } from '../../src/kernel/distributions';
import { NET_WHY, STRIPS, TILE_LAND, WORKS, WorldNets, type NetSource, type NetSpan, type NetWhy } from '../../src/kernel/worldnet';
import { seatsIn } from '../../src/kernel/netproof';
import type { PlaceSeat } from '../../src/kernel/netseat';
import type { FileMap } from '../../src/kernel/types';
import { SEEDS, worldFiles } from '../../tests/idrografia-criteri';
import { wateredFiles } from '../../tests/idrografia-mondo';
import { edgeBreaks, referenceTypes, seatText, seatsOf, threeOrders, unjoined, withDistricts } from '../../tests/reti-mondo-criteri';
import { png } from './png';

const args = process.argv.filter((a) => a !== '--').slice(2);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const what = args[0] ?? 'colline';
const seeds = Number(opt('--semi') ?? 1);
const W = Number(opt('--contrade') ?? 2);
const photos = opt('--foto');
const P = Number(opt('--pixel') ?? 3);
const hydro = args.includes('--idro');
const types = referenceTypes(opt('--tipi')?.split(','));
const label = what.startsWith('universes/') ? path.basename(what) : what;

const report: Record<string, unknown> = {};
const total: Record<string, { spans: number; made: number; why: Record<string, number>; tiles: number; works: Record<string, number>; curves: number; ends: number; borders: number }> = {};
for (let n = 0; n < seeds; n++) await trial(n);
if (seeds > 1) {
  console.log(`\n# ${label}, ${seeds} semi insieme`);
  for (const [net, o] of Object.entries(total)) console.log(line(net, o));
}
const out = opt('--json');
if (out) await fs.writeFile(out, JSON.stringify(report, null, 1));
process.exit(0);

async function boot(n: number): Promise<{ k: Kernel; seed: number }> {
  if (what === 'colline' || what === 'far-west') {
    const seed = SEEDS[n % SEEDS.length] + Math.floor(n / SEEDS.length) * 7919;
    const nature = what === 'colline' ? 'hills' : 'true';
    const theme = what === 'far-west' ? 'western' : undefined;
    const files = hydro ? wateredFiles(nature, seed, theme) : worldFiles(nature, seed, theme);
    return { k: await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() }), seed };
  }
  const dir = path.resolve(what);
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const raw: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) raw[p] = await fs.readFile(path.join(dir, p), 'utf8');
  const up = prepareUniverse(raw, bundledFiles);
  const cfg = JSON.parse(up.files['universe.json']!) as { seed: number };
  const files: FileMap = n ? { ...up.files, 'universe.json': JSON.stringify({ ...cfg, seed: cfg.seed + n * 7919 }) } : up.files;
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
  return { k, seed: k.config.seed };
}

function line(net: string, o: (typeof total)[string]): string {
  const pc = (v: number) => (o.tiles ? `${((100 * v) / o.tiles).toFixed(1).replace('.', ',')} %` : '—');
  const type = types.find((t) => t.id === net)!;
  const spans = o.spans ? `tratte ${o.made} su ${o.spans}; ` : '';
  const works = WORKS.filter((w) => o.works[w]).map((w) => `${w} ${pc(o.works[w])}`).join(', ');
  const whys = Object.entries(o.why).sort((a, b) => b[1] - a[1]).map(([w, c]) => `${NET_WHY[w as NetWhy]} ${c}`).join('; ');
  return `${net} (${type.name}; ${type.route}${type.route === 'line' ? ` ogni ${type.every}` : ''}, ${type.level}): ${spans}confini con la sede ${o.borders}, caselle ${o.tiles}: ${works || '—'}${o.curves ? `; curve ${o.curves} (raggio ${type.radius})` : ''}${o.ends ? `; capolinea ${o.ends}` : ''}${whys ? `\n    rifiuti: ${whys}` : ''}`;
}

async function trial(n: number): Promise<void> {
  const { k, seed } = await boot(n);
  const raw = k.netSource();
  if (!raw) {
    console.log(`\n# ${label}, seme ${seed}: il mondo non ha un suolo da leggere`);
    return;
  }
  const S = raw.place;
  const read = new Set<string>();
  const counting: NetSource = { ...raw, kind: (x, y) => (read.add(`${Math.floor(x / S)},${Math.floor(y / S)}`), raw.kind(x, y)) };
  const source = withDistricts(counting, seed);
  // The places of the wards asked, and a place more around them.
  const x0 = -W * WARD_SPACING - 1, x1 = (W + 1) * WARD_SPACING;
  const r = Math.max(-x0, x1);
  const orders = threeOrders(r, seed);
  let t = performance.now();
  const nets = new WorldNets({ seed, types, source });
  const seats = seatsOf(nets, orders[0]);
  const spans = nets.spansIn(-W, -W, W, W);
  const cold = performance.now() - t;
  const places = read.size;
  // The same world in two other orders, the ground already read: what the graph alone costs, and whether the order counts.
  t = performance.now();
  let same = true;
  for (const order of orders.slice(1)) {
    const again = seatsOf(new WorldNets({ seed, types, source }), order);
    for (const [key, s] of seats) if (seatText(again.get(key)!) !== seatText(s)) same = false;
  }
  const warm = (performance.now() - t) / 2;
  const edges = edgeBreaks(seats);
  const apart = unjoined(nets, seats, spans);
  const walked = spans.filter((s) => s.made).map((s) => nets.walk(s)).filter(Boolean);

  const masters: Array<[number, number]> = [];
  let drowned = 0;
  for (let j = -W - 1; j <= W + 1; j++)
    for (let i = -W - 1; i <= W + 1; i++) {
      const m = nets.masterNode(i, j);
      if (m) masters.push([m[0], m[1]]);
      else if (Math.abs(i) <= W && Math.abs(j) <= W) drowned++;
    }
  console.log(`\n# ${label}${hydro ? ' con l’idrografia' : ''}, seme ${seed}: rilievo ${k.nature().relief ?? 'collinare'}, mare ${raw.seaLevel}; ${(2 * W + 1) ** 2} contrade (${drowned} senza un nodo all'asciutto), ${(2 * r + 1) ** 2} luoghi`);
  const mine: typeof total = {};
  const of = (store: typeof total, net: string) => (store[net] ??= { spans: 0, made: 0, why: {}, tiles: 0, works: {}, curves: 0, ends: 0, borders: 0 });
  for (const s of spans)
    for (const store of [mine, total]) {
      const o = of(store, s.net);
      o.spans++;
      if (s.made) o.made++;
      else o.why[s.why ?? 'slope'] = (o.why[s.why ?? 'slope'] ?? 0) + 1;
    }
  for (const refused of nets.refusedIn(-r, -r, r, r)) for (const store of [mine, total]) of(store, refused.net).why[refused.why] = (of(store, refused.net).why[refused.why] ?? 0) + 1;
  for (const type of types) {
    for (const seat of seatsIn(nets, type.id, -r, -r, r, r))
      for (const store of [mine, total]) {
        const o = of(store, type.id);
        o.borders++;
        for (const w of seat.works) (o.tiles++, (o.works[WORKS[w]] = (o.works[WORKS[w]] ?? 0) + 1));
      }
  }
  const curved = new Set<string>(), ended = new Set<string>();
  for (let y = -r; y <= r + 1; y++)
    for (let x = -r; x <= r + 1; x++) {
      const node = nets.node(x, y);
      for (const c of node?.curves ?? []) curved.add(`${c.net}|${x},${y}|${c.arms.join('')}`);
      for (const e of node?.ends ?? []) ended.add(`${e}|${x},${y}`);
    }
  for (const c of curved) for (const store of [mine, total]) of(store, c.split('|')[0]).curves++;
  for (const e of ended) for (const store of [mine, total]) of(store, e.split(':')[0]).ends++;
  for (const type of types) if (mine[type.id]) console.log(line(type.id, mine[type.id]));
  console.log(`criteri: tre ordini ${same ? 'lo stesso mondo' : 'MONDI DIVERSI'}; caselle di bordo con una sede ${edges.held}, che non continuano ${edges.breaks.length}; tratte non camminate ${walked.length}, non unite da un corpo ${apart.length}`);
  for (const b of [...edges.breaks.slice(0, 3), ...apart.slice(0, 3), ...(walked.slice(0, 3) as string[])]) console.log(`    ${b}`);
  console.log(`costo: ${places} luoghi letti; a freddo ${(cold / 1000).toFixed(1).replace('.', ',')} s (${(cold / Math.max(1, spans.length)).toFixed(0)} ms a tratta), col suolo già letto ${warm.toFixed(0)} ms (${(warm / seats.size).toFixed(2).replace('.', ',')} ms a luogo); candidati ${nets.counted.candidates}, tronchi ${nets.counted.stretches}, fogli ${nets.counted.sheets}`);
  report[`${label} ${seed}`] = { seed, wards: (2 * W + 1) ** 2, drowned, kinds: mine, same, edges: { held: edges.held, broken: edges.breaks.length }, unjoined: apart.length, unwalked: walked.length, places, cold, warm };
  if (photos) await picture(path.join(photos, `${label}${hydro ? '-idro' : ''}-${seed}.png`), source, seats, spans, masters, r);
}

/** The map of a world: the ground and the water, the borders of the places, the seats of the ground by their strips and their works, the nodes of the wards, the spans refused. */
async function picture(file: string, src: NetSource, seats: ReadonlyMap<string, PlaceSeat>, spans: readonly NetSpan[], masters: ReadonlyArray<readonly [number, number]>, r: number): Promise<void> {
  const S = src.place, lo = -r * S, n = (2 * r + 1) * S;
  const data = new Uint8ClampedArray(n * P * n * P * 4);
  const put = (col: number, row: number, c: readonly [number, number, number], px = P, dx0 = 0, dy0 = 0) => {
    const x = col - lo, y = row - lo;
    if (x < 0 || y < 0 || x >= n || y >= n) return;
    for (let dy = dy0; dy < dy0 + px && dy < P; dy++) for (let dx = dx0; dx < dx0 + px && dx < P; dx++) data.set([c[0], c[1], c[2], 255], ((y * P + dy) * n * P + x * P + dx) * 4);
  };
  let top = src.seaLevel + 1;
  for (let row = lo; row < lo + n; row += 3) for (let col = lo; col < lo + n; col += 3) top = Math.max(top, src.level(col, row));
  const mix = (a: readonly [number, number, number], b: readonly [number, number, number], f: number): [number, number, number] => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  const STRIP: Record<string, [number, number, number]> = { roadway: [72, 72, 82], sidewalk: [196, 196, 204], track: [66, 40, 28], platform: [222, 204, 152], verge: [150, 172, 118], parking: [112, 112, 126], channel: [84, 150, 220], path: [206, 178, 122], conduit: [240, 220, 90] };
  const WORK: Record<string, [number, number, number] | undefined> = { embankment: [240, 150, 50], cutting: [150, 88, 36], bridge: [120, 232, 244], viaduct: [224, 84, 224], tunnel: [16, 16, 22] };
  for (let row = lo; row < lo + n; row++)
    for (let col = lo; col < lo + n; col++) {
      const cx = Math.floor(col / S), cy = Math.floor(row / S);
      const edge = col - cx * S === 0 || row - cy * S === 0 ? 0.84 : 1;
      const kind = src.kind(col, row);
      let c: [number, number, number];
      if (kind !== TILE_LAND) c = kind === 1 ? [58, 104, 176] : [10, 10, 16];
      else {
        const h = Math.min(1, Math.max(0, (src.level(col, row) - src.seaLevel) / Math.max(6, top - src.seaLevel)));
        c = [96 + 110 * h, 150 - 30 * h, 84 - 20 * h];
        // A town of the stand-in district: a warmer ground.
        if (src.district?.(cx, cy)) c = mix(c, [222, 190, 150], 0.3);
      }
      put(col, row, [c[0] * edge, c[1] * edge, c[2] * edge]);
      const seat = seats.get(`${cx},${cy}`);
      const i = (row - cy * S) * S + (col - cx * S);
      const g = seat?.layers.ground;
      if (g?.net[i]) {
        const strip = STRIPS[g.strip[i] - 1], work = WORK[WORKS[g.work[i]]];
        const base = STRIP[strip];
        // A tunnel passes under the ground: one tile in two of it is drawn.
        if (WORKS[g.work[i]] === 'tunnel') ((col + row) & 1) === 0 && put(col, row, mix(base, work!, 0.7));
        else put(col, row, work ? mix(base, work, strip === 'roadway' || strip === 'track' ? 0.35 : 0.6) : base);
      }
      // What lies under the ground and over it: a dot of its own colour in the middle of the tile.
      const under = seat?.layers.under ?? seat?.layers.deep, above = seat?.layers.above;
      if (under?.net[i] && P >= 3) put(col, row, [190, 60, 200], 1, 1, 1);
      if (above?.net[i] && P >= 3) put(col, row, [250, 236, 60], 1, P - 1, 0);
    }
  // The spans refused: a thin red line on their borders.
  for (const s of spans) {
    if (s.made || !s.corners) continue;
    for (let q = 0; q + 1 < s.corners.length; q++) {
      const [ax, ay] = s.corners[q], [bx, by] = s.corners[q + 1];
      for (let t = 0; t < S; t++) put(ax === bx ? ax * S : Math.min(ax, bx) * S + t, ay === by ? ay * S : Math.min(ay, by) * S + t, [214, 30, 30], 1);
    }
  }
  for (const [mx, my] of masters) for (let dy = -2; dy < 2; dy++) for (let dx = -2; dx < 2; dx++) put(mx * S + dx, my * S + dy, Math.abs(dx + 0.5) > 1 || Math.abs(dy + 0.5) > 1 ? [20, 20, 20] : [255, 255, 255]);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, png({ w: n * P, h: n * P, data }));
  console.log(`    carta: ${file.split(path.sep).join('/')}`);
}
