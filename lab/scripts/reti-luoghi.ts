// T730 (ADR-0392): the seats of the nets in the places of a universe on the disk, without opening it in a browser and without writing
// anything in it. Its tracked files as the browser takes them (`prepareUniverse`: the migrations, then the seed), a kernel on the local
// models with its plans kept in memory, and a square of places around a point planned as the deferred generation plans them
// (`planAhead`): the map of what each place is (a block of houses, a complex, a block of the district, a square, a park, land) with the
// ways on its sides, the tiles the seats hold, their bridges, the spans a body walks; and, asked, the tiles of one place.
//   npx vite-node lab/scripts/reti-luoghi.ts -- universes/<nome> [--centro cx,cy] [--raggio 4] [--luogo cx,cy] [--forme]
// `--forme`: the complexes are woven too (minutes); without it only their lots, their marks and their ids.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { readConfig } from '../../src/kernel/universe';
import { Kernel, type Chunk } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MemoryChunks } from '../../src/kernel/chunks';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { InlineRunner, type FormRequest, type FormResult, type FormRunner } from '../../src/kernel/forms';
import { readBlockMark } from '../../src/kernel/block';
import { readPlanNets } from '../../src/kernel/netsign';
import { netsOf, seamBreaks, unwalkedSpans } from '../../tests/reti-luoghi-criteri';

const args = process.argv.slice(2).filter((a) => a !== '--');
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const dir = path.resolve(args.find((a, k) => !a.startsWith('--') && !args[k - 1]?.startsWith('--')) ?? 'universe');
const [mx, my] = (opt('--centro') ?? '0,0').split(',').map(Number);
const R = Number(opt('--raggio') ?? 4);
const one = opt('--luogo')?.split(',').map(Number);

/** The forms of the world but its complexes, unless they are asked for: a block takes half a minute to weave. */
class NoComplexes implements FormRunner {
  private inline = new InlineRunner();
  run(q: FormRequest): Promise<FormResult> {
    return q.complex ? new Promise<FormResult>(() => undefined) : this.inline.run(q);
  }
}

const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
const files: Record<string, string> = {};
for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = await fs.readFile(path.join(dir, p), 'utf8');
const up = prepareUniverse(files, bundledFiles);
const cfg = readConfig(up.files).config;
const k = await Kernel.boot({ files: up.files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks(), ...(args.includes('--forme') ? {} : { forms: new NoComplexes() }) });
console.log(`${cfg.name}, seme ${cfg.seed}: tipi di rete ${k.netKinds().map((t) => `${t.id} (${t.route})`).join(', ') || 'nessuno'}; migrazioni ${up.applied.map((a) => a.split(':')[0]).join(', ') || 'nessuna'}`);
const places: Array<[number, number]> = [];
for (let y = my - R; y <= my + R; y++) for (let x = mx - R; x <= mx + R; x++) places.push([x, y]);
places.sort((a, b) => Math.max(Math.abs(a[0] - mx), Math.abs(a[1] - my)) - Math.max(Math.abs(b[0] - mx), Math.abs(b[1] - my)) || a[1] - b[1] || a[0] - b[0]);
const t0 = performance.now();
let slowest = 0;
for (const [cx, cy] of places) {
  const t = performance.now();
  await k.planAhead(cx, cy);
  slowest = Math.max(slowest, performance.now() - t);
}
const ms = performance.now() - t0;
const S = k.config.chunkSize;
const count = { held: 0, bridges: 0, lots: 0, complexes: 0, blocks: new Set<string>(), squares: 0, parks: 0, inhabited: 0, streetless: 0 };
const rows: string[] = [];
for (let y = my - R; y <= my + R; y++) {
  let row = `${String(y).padStart(4)}  `;
  for (let x = mx - R; x <= mx + R; x++) {
    const ch = k.chunks.get(`${x},${y}`) as Chunk | undefined;
    if (!ch?.plan) {
      row += '?? ';
      continue;
    }
    const mark = readBlockMark(ch.plan.block);
    const role = readPlanNets(ch.plan.nets)?.role;
    const town = k.districtAt(x, y) !== 'none';
    count.held += ch.seat?.held.size ?? 0;
    count.bridges += ch.seat?.bridges.length ?? 0;
    count.lots += ch.lots.length;
    if (mark && (mark.side ?? 2) === 1) count.complexes++;
    else if (mark) count.blocks.add(`${mark.x},${mark.y}`);
    if (role === 'square') count.squares++;
    if (role === 'park') count.parks++;
    if (town && (ch.lots.length || mark)) {
      count.inhabited++;
      if (!ch.seat?.ways) count.streetless++;
    }
    // B a place of a block of the district, C a complex of a lot, q a square, p a park, H houses in a town, h houses elsewhere, _ a place of a town with no building, . the rest.
    row += (mark ? ((mark.side ?? 2) === 1 ? 'C' : 'B') : role === 'square' ? 'q' : role === 'park' ? 'p' : ch.lots.length ? (town ? 'H' : 'h') : town ? '_' : '.') + String(ch.seat?.ways ?? 0) + ' ';
  }
  rows.push(row);
}
console.log(`${places.length} luoghi attorno a ${mx},${my} in ${Math.round(ms)} ms (il più lento ${Math.round(slowest)} ms); guasti ${k.faults.list().length}`);
console.log(`      ${Array.from({ length: 2 * R + 1 }, (_, i) => String(mx - R + i).padStart(2)).join(' ')}`);
console.log(rows.join('\n'));
console.log('B blocco del distretto · C complesso di un lotto · q piazza · p parco · H case in città · h case fuori · _ luogo di città senza edifici · . il resto; la cifra: i lati con una via');
const nets = netsOf(k);
const w = Math.ceil(R / 4) + 1;
const spans = nets.spansIn(Math.floor(mx / 4) - w, Math.floor(my / 4) - w, Math.floor(mx / 4) + w, Math.floor(my / 4) + w);
const walk = unwalkedSpans(k, nets, spans, places);
const seams = seamBreaks(k, places);
console.log(`caselle di sede ${count.held}, di ponte ${count.bridges}; bordi tenuti ${seams.held}, che non continuano ${seams.breaks.length}; tratte ${spans.filter((s) => s.made).length} su ${spans.length}, percorse intere ${walk.walked}, ferme ${walk.stopped.length}`);
console.log(`lotti ${count.lots}, complessi di un lotto ${count.complexes}, blocchi del distretto ${count.blocks.size}, piazze ${count.squares}, parchi ${count.parks}; luoghi abitati in città ${count.inhabited}, senza una via ${count.streetless}`);
if (seams.breaks.length) console.log(seams.breaks.join('\n'));
if (walk.stopped.length) console.log(walk.stopped.join('\n'));
if (one) {
  const ch = k.chunks.get(`${one[0]},${one[1]}`) as Chunk | undefined;
  if (ch) {
    console.log(`\n${one.join(',')} «${ch.place?.name}» (${ch.plan?.layout}), blocco ${JSON.stringify(ch.plan?.block ?? null)}:`);
    // Its tiles as laid, and beside them its draft (the ground before its environment, its waters laid).
    for (let r = 0; r < S; r++) console.log(ch.tiles.slice(r * S, (r + 1) * S) + '   ' + ch.draft.slice(r * S, (r + 1) * S));
  }
}
process.exit(0);
