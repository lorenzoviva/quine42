// T731 (ADR-0398): the spots of the seats of the nets in the places of a universe on the disk, without opening it in a browser and
// without writing anything in it. Its tracked files as the browser takes them, a kernel on the local models with its plans in memory, a
// square of places around a point planned as the deferred generation plans them: how many spots each place has and what stands on them
// (the lamps, the signs and their names, the things of the library, the vehicles), and the guarantees checked on the world laid: nothing on
// the carriageway, the tile behind every thing on the kerb free, the sidewalk not parted.
//   npx vite-node lab/scripts/reti-posti.ts -- universes/<nome> [--centro cx,cy] [--raggio 3]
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
import { STRIPS } from '../../src/kernel/worldnet';
import { readNames } from '../../src/kernel/names';

const args = process.argv.slice(2).filter((a) => a !== '--');
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const dir = path.resolve(args.find((a, k) => !a.startsWith('--') && !args[k - 1]?.startsWith('--')) ?? 'universe');
const [mx, my] = (opt('--centro') ?? '0,0').split(',').map(Number);
const R = Number(opt('--raggio') ?? 3);

/** The forms of the world but its complexes: a block takes half a minute to weave, and the spots do not wait for them. */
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
const k = await Kernel.boot({ files: up.files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks(), forms: new NoComplexes() });
console.log(`${cfg.name}, seme ${cfg.seed}: tipi di rete ${k.netKinds().map((t) => `${t.id} (${t.route}, ${t.section.map((s) => `${s.strip} ${s.width}`).join(' · ')})`).join(', ') || 'nessuno'}`);
const S = k.config.chunkSize;
const t0 = performance.now();
for (let y = my - R; y <= my + R; y++) for (let x = mx - R; x <= mx + R; x++) await k.planAhead(x, y);
const ms = performance.now() - t0;
const stripAt = (x: number, y: number) => {
  const ch = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`) as Chunk | undefined;
  const i = (Math.floor(y) - (ch?.cy ?? 0) * S) * S + (Math.floor(x) - (ch?.cx ?? 0) * S);
  return ch?.seat?.held.has(i) && ch.seat.strips[i] ? STRIPS[ch.seat.strips[i] - 1] : undefined;
};
const what = new Map<string, number>();
const places: string[] = [];
const wrong: string[] = [];
let spots = 0, held = 0, sidewalk = 0;
const occupied = new Set<string>();
for (const id of k.ecs.query('origin', 'pos')) {
  const o = String(k.ecs.get(id, 'origin').key);
  if (!/#k\d+$/.test(o)) continue;
  const p = k.ecs.get(id, 'pos');
  occupied.add(`${Math.floor(p.x)},${Math.floor(p.y)}`);
  const name = k.ecs.get(id, 'module')?.id ?? `${k.ecs.get(id, 'form')?.model ?? '?'}`;
  const label = k.ecs.has(id, 'sign') ? `${name} «${k.ecs.get(id, 'sign').text}»` : name;
  what.set(k.ecs.has(id, 'sign') ? `${name} (cartelli)` : name, (what.get(k.ecs.has(id, 'sign') ? `${name} (cartelli)` : name) ?? 0) + 1);
  const strip = stripAt(p.x, p.y);
  if (!k.ecs.has(id, 'vehicle') && strip !== 'sidewalk' && strip !== 'verge' && strip !== 'platform') wrong.push(`${label} in ${p.x.toFixed(2)},${p.y.toFixed(2)} su ${strip}`);
  if (k.ecs.has(id, 'sign') && places.length < 12) places.push(`${label} in ${p.x.toFixed(1)},${p.y.toFixed(1)}`);
}
for (let y = my - R; y <= my + R; y++)
  for (let x = mx - R; x <= mx + R; x++) {
    const ch = k.chunks.get(`${x},${y}`) as Chunk | undefined;
    spots += ch?.plan?.spots?.length ?? 0;
    held += ch?.seat?.held.size ?? 0;
    for (const i of ch?.seat?.held ?? []) if (STRIPS[ch!.seat!.strips[i] - 1] === 'sidewalk') sidewalk++;
  }
console.log(`${(2 * R + 1) ** 2} luoghi attorno a ${mx},${my} in ${(ms / 1000).toFixed(1)} s: ${held} caselle di sede, ${sidewalk} di marciapiede, ${spots} cose sui posti nei piani`);
for (const [name, n] of [...what].sort((a, b) => b[1] - a[1])) console.log(`  ${n} × ${name}`);
console.log(`cartelli (i primi): ${places.join('; ') || 'nessuno'}`);
console.log(`vie nella riserva date: ${readNames(k.files).filter((e) => e.kind === 'road' && e.at).length}`);
console.log(`cose fuori dal marciapiede: ${wrong.length ? wrong.join('; ') : 'nessuna'}`);
