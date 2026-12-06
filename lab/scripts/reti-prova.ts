// T679: the central idea of docs/design/reti-su-piu-blocchi.md tried on the reliefs the game has, offline, without calls, writing nothing:
//   npx vite-node lab/scripts/reti-prova.ts -- universes/<nome>|western|pirates|… [--raggio 8] [--semi 4] [--json f] [--foto <cartella>]
// A world's network decided before its places: a node a ward of the seed (`wardOf`, one every `WARD_SPACING` places), on the corner of four
// places nearest the ward's centre that stands dry; an edge joins two wards side by side on the lattice, and its route runs along the borders
// between places (first along a row of borders, then along a column, or the other way round: the cheaper of the two that can be built, a hash
// of the edge on a tie): a function of the seed, the relief and the drafts alone, whatever is loaded. For each kind of network
// (a path, a road, a railway, a canal: its greatest slope in levels a tile) the route's ground is read from the relief (and the water from the
// drafts), its profile is the smoothest that keeps the slope and meets the two nodes at their level, and every tile of it is told by what the
// profile asks of the ground: nothing, an embankment, a cutting, a bridge over water, a viaduct, a tunnel. An edge is refused where the two
// nodes are too far apart in height for the slope or a work is longer than the kind allows. Printed: how much of each kind is each work, how
// many edges are refused and why, how many wards the network still joins, and the time an edge takes.
// With a universe on disk its seed and its relief; with a theme a Genesis on the local models, `--semi` seeds from the seed's on. `--foto`:
// a map of the first seed for the road and for the railway (3 pixels a tile: the relief in greens, the water in blue, the borders of the
// places, the nodes in white, every span built by its works, the spans refused in red).
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { hash32 } from '../../src/kernel/rng';
import { WARD_SPACING, wardOf, type Ward } from '../../src/kernel/distributions';
import { WORLD_THEMES } from '../../src/kernel/themes';
import type { FileMap } from '../../src/kernel/types';
import { png } from './png';

const args = process.argv.filter((a) => a !== '--').slice(2);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const R = Number(opt('--raggio') ?? 8);
const photos = opt('--foto');
const seeds = Number(opt('--semi') ?? 1);
const theme = WORLD_THEMES.find((t) => t.id === args[0]);

/** A kind of network as the trial reads it: its greatest slope (levels a tile), the longest works it builds (tiles), what it never builds. */
interface Kind {
  name: string;
  slope: number;
  bridge: number;
  viaduct: number;
  tunnel: number;
}
const KINDS: Kind[] = [
  { name: 'sentiero (1 livello a casella)', slope: 1, bridge: 6, viaduct: 0, tunnel: 0 },
  { name: 'strada (1 livello ogni 2 caselle)', slope: 0.5, bridge: 18, viaduct: 18, tunnel: 36 },
  { name: 'ferrovia (1 livello ogni 8 caselle)', slope: 0.125, bridge: 36, viaduct: 54, tunnel: 108 },
  { name: 'canale (in piano)', slope: 0, bridge: 0, viaduct: 0, tunnel: 0 },
];
/** Levels of earth a course moves before it is a work of its own: over them a viaduct, under them a tunnel. */
const EARTH = 4;

const report: Record<string, unknown> = {};
for (let n = 0; n < seeds; n++) await trial(n);
const out = opt('--json');
if (out) await fs.writeFile(out, JSON.stringify(report, null, 1));
process.exit(0);

async function boot(n: number): Promise<{ k: Kernel; label: string }> {
  if (theme) {
    const cfg = JSON.parse(bundledFiles['universe.json']!) as { seed: number };
    const files: FileMap = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, seed: cfg.seed + n * 7919 }) };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    await k.runGenesis(theme.text);
    return { k, label: `${theme.id} offline, seme ${k.config.seed}` };
  }
  const dir = path.resolve(args[0]!);
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const raw: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) raw[p] = await fs.readFile(path.join(dir, p), 'utf8');
  const up = prepareUniverse(raw, bundledFiles);
  const cfg = JSON.parse(up.files['universe.json']!) as { seed: number };
  const files: FileMap = n ? { ...up.files, 'universe.json': JSON.stringify({ ...cfg, seed: cfg.seed + n * 7919 }) } : up.files;
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
  return { k, label: `${path.basename(dir)}, seme ${k.config.seed}` };
}

async function trial(n: number): Promise<void> {
  const { k, label } = await boot(n);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const kk = k as any;
  const S = k.config.chunkSize, seed = k.config.seed;
  const sea = k.seaLevel;
  const drafts = new Map<string, string>();
  const liquid = (col: number, row: number): boolean => {
    const cx = Math.floor(col / S), cy = Math.floor(row / S);
    let d = drafts.get(`${cx},${cy}`);
    if (d === undefined) drafts.set(`${cx},${cy}`, (d = String(kk.genDraft(cx, cy))));
    const code = d[(row - cy * S) * S + (col - cx * S)];
    return !!code && k.palette[code]?.layer === 'liquid';
  };
  const ground = (col: number, row: number) => Math.max(sea, k.relief.level(col, row));

  // The nodes: one a ward whose cell is within the radius, on the corner of four places nearest its centre that stands dry (the four tiles
  // around it): a node is never in the water, and a ward all of water has none. A corner of the ward's own cell of the lattice: a function of
  // the seed and the drafts alone.
  const dryCorner = (x: number, y: number) => ![[-1, -1], [0, -1], [-1, 0], [0, 0]].some(([dx, dy]) => liquid(x * S + dx!, y * S + dy!));
  const wards = new Map<string, Ward>();
  let drowned = 0;
  for (let cy = -R; cy <= R; cy++)
    for (let cx = -R; cx <= R; cx++) {
      const w = wardOf(seed, cx, cy);
      if (wards.has(`${w.i},${w.j}`)) continue;
      const corners: Array<[number, number]> = [];
      for (let y = w.j * WARD_SPACING; y < (w.j + 1) * WARD_SPACING; y++) for (let x = w.i * WARD_SPACING; x < (w.i + 1) * WARD_SPACING; x++) corners.push([x, y]);
      corners.sort((p, q) => (p[0] - w.cx) ** 2 + (p[1] - w.cy) ** 2 - ((q[0] - w.cx) ** 2 + (q[1] - w.cy) ** 2) || p[1] - q[1] || p[0] - q[0]);
      const at = corners.find(([x, y]) => dryCorner(x, y));
      if (at) wards.set(`${w.i},${w.j}`, { ...w, cx: at[0], cy: at[1] });
      else (wards.set(`${w.i},${w.j}`, { ...w, cx: NaN, cy: NaN }), drowned++);
    }
  for (const [key, w] of [...wards]) if (!Number.isFinite(w.cx)) wards.delete(key);
  /** The tiles of a route along the borders, from the corner of a place to the corner of another: the pair of tiles on the two sides of the line. */
  const route = (a: Ward, b: Ward, first: boolean): Array<[number, number, number, number]> => {
    const tiles: Array<[number, number, number, number]> = [];
    const along = (x0: number, x1: number, y: number) => {
      const step = x1 >= x0 ? 1 : -1;
      for (let x = x0 * S; step > 0 ? x < x1 * S : x > x1 * S; x += step) tiles.push([step > 0 ? x : x - 1, y * S - 1, step > 0 ? x : x - 1, y * S]);
    };
    const down = (y0: number, y1: number, x: number) => {
      const step = y1 >= y0 ? 1 : -1;
      for (let y = y0 * S; step > 0 ? y < y1 * S : y > y1 * S; y += step) tiles.push([x * S - 1, step > 0 ? y : y - 1, x * S, step > 0 ? y : y - 1]);
    };
    if (first) (along(a.cx, b.cx, a.cy), down(a.cy, b.cy, b.cx));
    else (down(a.cy, b.cy, a.cx), along(a.cx, b.cx, b.cy));
    return tiles;
  };
  const edges: Array<{ a: Ward; b: Ward }> = [];
  for (const w of wards.values()) for (const [di, dj] of [[1, 0], [0, 1]] as const) {
    const o = wards.get(`${w.i + di},${w.j + dj}`);
    if (o) edges.push({ a: w, b: o });
  }
  console.log(`\n# ${label}: rilievo ${k.nature().relief ?? 'collinare'}, ${k.nature().geography ?? 'continente'}, mare ${sea}; ${wards.size} contrade con un nodo all'asciutto (una ogni ${WARD_SPACING} luoghi; ${drowned} tutte d'acqua), ${edges.length} archi fra contrade vicine`);

  /** The map of a kind: the relief and the water of the region, the borders of the places, the nodes, the spans by their works. */
  const picture = async (file: string, spans: Array<{ tiles: Array<[number, number, number, number]>; what?: string[] }>): Promise<void> => {
    const P = 3, lo = -(R + 4) * S, n2 = (2 * (R + 4) + 1) * S;
    const data = new Uint8ClampedArray(n2 * P * n2 * P * 4);
    const put = (col: number, row: number, r: number, g: number, b: number) => {
      const x = col - lo, y = row - lo;
      if (x < 0 || y < 0 || x >= n2 || y >= n2) return;
      for (let dy = 0; dy < P; dy++) for (let dx = 0; dx < P; dx++) data.set([r, g, b, 255], ((y * P + dy) * n2 * P + x * P + dx) * 4);
    };
    for (let row = lo; row < lo + n2; row++)
      for (let col = lo; col < lo + n2; col++) {
        const edge = ((col % S) + S) % S === 0 || ((row % S) + S) % S === 0 ? 0.82 : 1;
        if (liquid(col, row)) put(col, row, 58 * edge, 104 * edge, 176 * edge);
        else {
          const h = Math.min(1, Math.max(0, (ground(col, row) - sea) / 40));
          put(col, row, (96 + 110 * h) * edge, (150 - 30 * h) * edge, (84 - 20 * h) * edge);
        }
      }
    const COLOUR: Record<string, [number, number, number]> = { flat: [250, 244, 214], bank: [240, 160, 60], cut: [150, 92, 40], bridge: [120, 230, 240], viaduct: [220, 90, 220], tunnel: [20, 20, 24] };
    for (const sp of spans) sp.tiles.forEach(([c0, r0, c1, r1], i) => {
      const [r, g, b] = sp.what ? COLOUR[sp.what[i]!]! : [200, 30, 30];
      // A span refused is a thin red line on one side of its border only.
      put(c0, r0, r, g, b);
      if (sp.what) put(c1, r1, r, g, b);
    });
    for (const w of wards.values()) for (let dy = -2; dy < 2; dy++) for (let dx = -2; dx < 2; dx++) put(w.cx * S + dx, w.cy * S + dy, 255, 255, 255);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, png({ w: n2 * P, h: n2 * P, data }));
    console.log(`    carta: ${file}`);
  };

  const rows: unknown[] = [];
  for (const kind of KINDS) {
    const t0 = performance.now();
    const tally = { tiles: 0, flat: 0, bank: 0, cut: 0, bridge: 0, viaduct: 0, tunnel: 0, moved: 0, worst: 0 };
    const refused: Record<string, number> = {};
    const parent = new Map<string, string>();
    const find = (x: string): string => {
      let r = x;
      while (parent.get(r) !== undefined && parent.get(r) !== r) r = parent.get(r)!;
      return r;
    };
    const dry = new Set<string>();
    const drawn: Array<{ tiles: Array<[number, number, number, number]>; what?: string[] }> = [];
    let accepted = 0, length = 0;
    /** A route as the kind would build it: each tile's work, the earth it moves, or why it is refused. */
    const build = (tiles: Array<[number, number, number, number]>): { why: string } | { what: string[]; e: number[]; cost: number } => {
      const g = tiles.map(([c0, r0, c1, r1]) => Math.round((ground(c0, r0) + ground(c1, r1)) / 2));
      const wet = tiles.map(([c0, r0, c1, r1]) => liquid(c0, r0) || liquid(c1, r1));
      const L = g.length;
      const s = kind.slope;
      if (Math.abs(g[0]! - g[L - 1]!) > s * (L - 1) + 1e-9) return { why: 'i due nodi troppo distanti in quota per la pendenza' };
      // Over the water a course lies a level over it; the smoothest profile within the slope (the middle of the two envelopes), then met to the nodes.
      const h = g.map((v, i) => (wet[i] ? v + 1 : v));
      const up = [...h], lo = [...h];
      for (let i = 1; i < L; i++) (up[i] = Math.min(up[i]!, up[i - 1]! + s), (lo[i] = Math.max(lo[i]!, lo[i - 1]! - s)));
      for (let i = L - 2; i >= 0; i--) (up[i] = Math.min(up[i]!, up[i + 1]! + s), (lo[i] = Math.max(lo[i]!, lo[i + 1]! - s)));
      const z = h.map((_, i) => {
        const mid = (up[i]! + lo[i]!) / 2;
        const top = Math.min(g[0]! + s * i, g[L - 1]! + s * (L - 1 - i)), bottom = Math.max(g[0]! - s * i, g[L - 1]! - s * (L - 1 - i));
        return Math.min(top, Math.max(bottom, mid));
      });
      // Each tile by what the profile asks of its ground; the runs of each work against what the kind builds.
      const e = z.map((v, i) => v - g[i]!);
      const what = e.map((d, i) => (wet[i] ? 'bridge' : Math.abs(d) < 1 ? 'flat' : d > EARTH ? 'viaduct' : d < -EARTH ? 'tunnel' : d > 0 ? 'bank' : 'cut'));
      let cost = L;
      for (let i = 0; i < L; ) {
        let j = i;
        while (j < L && what[j] === what[i]) j++;
        const run = j - i, w = what[i]!;
        if (w === 'bridge' && run > kind.bridge) return { why: kind.bridge ? `un ponte più lungo di ${kind.bridge} caselle` : "l'acqua sulla via" };
        if (w === 'viaduct' && run > kind.viaduct) return { why: kind.viaduct ? `un viadotto più lungo di ${kind.viaduct}` : 'un viadotto' };
        if (w === 'tunnel' && run > kind.tunnel) return { why: kind.tunnel ? `una galleria più lunga di ${kind.tunnel}` : 'una galleria' };
        cost += run * (w === 'flat' ? 0 : w === 'bank' || w === 'cut' ? 1 : 4);
        i = j;
      }
      return { what, e, cost };
    };
    for (const { a, b } of edges) {
      // The two routes of an edge (the row first, the column first): the cheaper that can be built, the hash's on a tie.
      const pick = hash32(seed, a.i, a.j, b.i * 31 + b.j, 6790) % 2 === 0;
      const routes = [pick, !pick].map((first) => route(a, b, first));
      const tries = routes.map((tiles) => build(tiles));
      const built = tries.filter((t): t is { what: string[]; e: number[]; cost: number } => 'what' in t).sort((x, y) => x.cost - y.cost)[0];
      const no = (why: string) => void (refused[why] = (refused[why] ?? 0) + 1);
      dry.add(`${a.i},${a.j}`).add(`${b.i},${b.j}`);
      if (!built) {
        no((tries[0] as { why: string }).why);
        drawn.push({ tiles: routes[0]! });
        continue;
      }
      const { what, e } = built;
      drawn.push({ tiles: routes[tries.indexOf(built)]!, what });
      const L = what.length;
      accepted++;
      length += L;
      for (let i = 0; i < L; i++) {
        tally.tiles++;
        tally[what[i] as 'flat']++;
        if (what[i] === 'bank' || what[i] === 'cut') (tally.moved += Math.abs(e[i]!), (tally.worst = Math.max(tally.worst, Math.abs(e[i]!))));
      }
      const ra = find(`${a.i},${a.j}`), rb = find(`${b.i},${b.j}`);
      if (!parent.has(ra)) parent.set(ra, ra);
      if (!parent.has(rb)) parent.set(rb, rb);
      if (ra !== rb) parent.set(ra, rb);
    }
    // The wards the network joins: the largest group of them, over those that stand on land.
    const groups = new Map<string, number>();
    for (const w of dry) groups.set(find(w), (groups.get(find(w)) ?? 0) + 1);
    const largest = Math.max(0, ...groups.values());
    const ms = (performance.now() - t0) / Math.max(1, edges.length);
    const pc = (v: number) => (tally.tiles ? `${((100 * v) / tally.tiles).toFixed(1)} %` : '—');
    console.log(`${kind.name}: archi fatti ${accepted} su ${edges.length} (${length} caselle); in piano ${pc(tally.flat)}, terrapieno ${pc(tally.bank)}, trincea ${pc(tally.cut)}, ponte ${pc(tally.bridge)}, viadotto ${pc(tally.viaduct)}, galleria ${pc(tally.tunnel)}; terra mossa in media ${(tally.moved / Math.max(1, tally.bank + tally.cut)).toFixed(1)} livelli dove si muove, al più ${tally.worst.toFixed(1)}; contrade unite ${largest} su ${wards.size}; ${ms.toFixed(1)} ms ad arco`);
    const whys = Object.entries(refused).sort((x, y) => y[1] - x[1]).map(([w, c]) => `${w} ${c}`).join('; ');
    if (whys) console.log(`    rifiutati: ${whys}`);
    rows.push({ kind: kind.name, edges: edges.length, accepted, length, tally, refused, joined: largest, wards: wards.size, ms });
    if (photos && n === 0 && (kind.slope === 0.5 || kind.slope === 0.125)) await picture(`${photos}/${(theme?.id ?? path.basename(args[0]!)).replace(/[^a-z0-9-]/gi, '')}-${kind.slope === 0.5 ? 'strada' : 'ferrovia'}.png`, drawn);
  }
  report[label] = rows;
}
