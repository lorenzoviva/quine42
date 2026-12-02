// T656: which model draws every structure of a universe's centre, offline and without writing anything:
//   npx vite-node lab/scripts/strutture-centro.ts -- universes/<nome> [raggio]
// The universe's tracked files as the browser takes them (`prepareUniverse`), a kernel on the local models that reloads from their plans the
// places within `raggio` of the centre (`reloadPlanned`, no calls), then for every structure: its concept, the model it asks for, whether the
// library has it, and what `Forms.resolve` draws (the generic of the class when it is missing). Then what `missing(true)` would ask.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import type { ChunkRecord, ChunkStore } from '../../src/kernel/chunks';

const args = process.argv.filter((a) => a !== '--');
const dir = path.resolve(args[2]);
const R = Number(args[3] ?? 1);
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
const files: Record<string, string> = {};
for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = await fs.readFile(path.join(dir, p), 'utf8');
const up = prepareUniverse(files, bundledFiles);
const store: ChunkStore = {
  async load(key) {
    const t = await fs.readFile(path.join(dir, 'maps', `${key.replace(/[:,]/g, '_')}.json`), 'utf8').catch(() => undefined);
    return t ? (JSON.parse(t) as ChunkRecord) : undefined;
  },
  async save() {},
  async clear() {},
};
const k = await Kernel.boot({ files: up.files, store: memoryStore(), ai: new MockAiModels(), chunks: store });
for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) console.log(`luogo ${x},${y}: ${(await k.reloadPlanned(x, y)) ? k.chunkAt(x * k.config.chunkSize, y * k.config.chunkSize)?.place?.name : 'non ricaricato'}`);
const rows = new Map<string, { n: number; concept: string; has: boolean; drawn: string; class: string }>();
for (const id of k.ecs.query('structure')) {
  const s = k.ecs.get(id, 'structure') as { model?: string; concept: string; class: string };
  const key = `${s.model}`;
  const r = rows.get(key) ?? { n: 0, concept: s.concept, has: !!(s.model && k.forms.info(s.model)), drawn: k.forms.resolve(s.model, s.class), class: s.class };
  r.n++;
  rows.set(key, r);
}
for (const [model, r] of rows) console.log(`${String(r.n).padStart(3)} × ${model} (${r.class}) «${r.concept.slice(0, 70)}»: ${r.has ? 'ha il modello' : 'MANCA'}, si disegna ${r.drawn}${r.drawn === 'structure' || r.drawn === 'building' ? ` (${k.forms.info(r.drawn)?.name})` : ''}`);
// Every other entity drawn by a generic of a building's class: what it is, and the model it would want.
for (const id of k.ecs.query('form', 'pos')) {
  const f = k.ecs.get(id, 'form') as { model: string };
  if (k.ecs.has(id, 'structure') || !['structure', 'building'].includes(k.forms.resolve(f.model))) continue;
  const p = k.ecs.get(id, 'pos') as { x: number; y: number };
  const mod = k.ecs.get(id, 'module') as string | undefined;
  console.log(`  generico ${k.forms.resolve(f.model)} a ${Math.round(p.x)},${Math.round(p.y)}: modello «${f.model}», ${JSON.stringify(mod)?.slice(0, 160)}`);
}
console.log(`missing(true): ${k.sculpting.missing(true).map((r) => r.id).join(', ') || 'niente'}`);
process.exit(0);
