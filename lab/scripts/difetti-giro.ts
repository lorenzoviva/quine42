// T674: the defects left by the round of the library (T669), measured on universes on the disk, without writing anything in them:
//   npx vite-node lab/scripts/difetti-giro.ts -- <cartella degli universi> [nome …] [--json f]
// For each universe, opened as the browser opens it (`prepareUniverse` with this kernel's seed, a kernel on the local models): the promises
// and where they are bound (the share of the place one walks: rule 10), the regions of the atlas and how much of them one walks (their centre,
// all their places, the places all sea or void), the environments that say no biome and the biome their program makes (`madeBiome`), the
// seed's environments of no age it has, and the places of its station or island near the start with what their plans hold.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { readConfig } from '../../src/kernel/universe';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { readAtlas } from '../../src/kernel/atlas';
import { readPromises } from '../../src/kernel/promises';
import { readBiomes } from '../../src/kernel/distributions';
import { TIMELESS_LAYOUTS } from '../../src/kernel/themes';
import type { ChunkRecord, ChunkStore } from '../../src/kernel/chunks';

const args = process.argv.slice(2).filter((a) => a !== '--');
const jsonAt = args.indexOf('--json');
const jsonOut = jsonAt >= 0 ? args.splice(jsonAt, 2)[1] : undefined;
const root = path.resolve(args[0]);
const names = args.length > 1 ? args.slice(1) : ['neapolis', 'orichalcum', 'sidera', 'aurora', 'astra', 'thalassa'];
const out: Record<string, unknown> = {};

for (const name of names) {
  const dir = path.join(root, name);
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const files: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = await fs.readFile(path.join(dir, p), 'utf8');
  const up = prepareUniverse(files, bundledFiles);
  const cfg = readConfig(up.files).config;
  const store: ChunkStore = {
    async load(key) {
      const t = await fs.readFile(path.join(dir, 'maps', `${key.replace(/[:,]/g, '_')}.json`), 'utf8').catch(() => undefined);
      return t ? (JSON.parse(t) as ChunkRecord) : undefined;
    },
    async save() {},
    async clear() {},
  };
  const k = await Kernel.boot({ files: up.files, store: memoryStore(), ai: new MockAiModels(), chunks: store });
  const kk = k as any;
  const land = (cx: number, cy: number): number => kk.landShare(kk.genDraft(cx, cy));
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const promises = readPromises(up.files).filter((p) => p.at).map((p) => ({ id: p.id, name: p.name, kind: p.kind, state: p.state, at: p.at, land: r2(land(p.at![0], p.at![1])) }));
  const atlas = readAtlas(up.files);
  const regions = atlas.regions
    .filter((r) => !r.master)
    .map((r) => {
      const shares: number[] = [];
      for (let y = r.center[1] - r.radius; y <= r.center[1] + r.radius; y++) for (let x = r.center[0] - r.radius; x <= r.center[0] + r.radius; x++) shares.push(land(x, y));
      return {
        id: r.id,
        name: r.name,
        environment: r.environment,
        center: r.center,
        radius: r.radius,
        ...(r.island !== undefined ? { island: r.island } : {}),
        ...(r.promise ? { promise: r.promise } : {}),
        ...((r as any).distribution ? { distribution: (r as any).distribution } : {}),
        centre: r2(shares[Math.floor(shares.length / 2)]),
        mean: r2(shares.reduce((a, b) => a + b, 0) / shares.length),
        drowned: shares.filter((s) => s === 0).length,
        places: shares.length,
      };
    });
  const made = Object.entries(k.content.layouts)
    .filter(([, l]) => !readBiomes((l as any).biome))
    .map(([id]) => ({ id, made: kk.madeBiomes(id)?.[0] ?? '—' }));
  const timeless = Object.keys(k.content.layouts).filter((id) => TIMELESS_LAYOUTS.has(id));
  const around: Array<{ at: string; land: number }> = [];
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) around.push({ at: `${x},${y}`, land: r2(land(x, y)) });
  out[name] = { kernel: cfg.name, promises, regions, made, timeless, around, changesAtLoad: Object.keys(up.changes) };
  console.log(`\n== ${name} (seme ${cfg.seed}; cambiati al caricamento: ${Object.keys(up.changes).join(', ') || 'nessuno'})`);
  for (const p of promises) console.log(`  promessa ${p.id} «${p.name}» ${p.kind} ${p.state} a ${p.at} — terra ${p.land}`);
  const wet = regions.filter((r) => r.centre < 0.5 || r.drowned);
  console.log(`  regioni ${regions.length}, col centro in acqua o nel vuoto o con luoghi sommersi: ${wet.length}`);
  for (const r of wet) console.log(`    ${r.id} «${r.name}» ${r.environment} c=${r.center} r=${r.radius}${'island' in r ? ` isola ${r.island}` : ''}${r.distribution ? ' (con distribuzione)' : ''}: centro ${r.centre}, media ${r.mean}, sommersi ${r.drowned}/${r.places}`);
  console.log(`  ambienti senza bioma: ${made.map((m) => `${m.id}→${m.made}`).join(', ')}`);
  console.log(`  ambienti senza epoca del seme: ${timeless.join(', ') || 'nessuno'}`);
  console.log(`  terra attorno all'inizio (−4..4):`);
  for (let y = -4; y <= 4; y++) console.log('    ' + around.filter((a) => a.at.endsWith(`,${y}`)).map((a) => (a.land >= 0.5 ? '#' : a.land > 0 ? '+' : '.')).join(''));
}
if (jsonOut) await fs.writeFile(jsonOut, JSON.stringify(out, null, 1) + '\n');
process.exit(0);
