// T779 (ADR-0415, studio § 6.2): registra e confronta le caselle di ogni luogo con un timbro nelle sei copie della run 4
// (`astra`, `aurora`, `neapolis`, `orichalcum`, `sidera`, `thalassa`), prima e dopo aver portato le dieci forme nei dati di `world.stamps`.
//
// Le copie si leggono in sola lettura (mai modificate); le mappe si leggono da `maps/` senza scriverle.
//
//   npx vite-node lab/scripts/timbri-registra.ts -- --universi ../beta-run-4/universes --salva lab/out/timbri/prima.json
//   npx vite-node lab/scripts/timbri-registra.ts -- --universi ../beta-run-4/universes --confronta lab/out/timbri/prima.json
//
// T780 (il sotterraneo e la tana come programmi): `--ogni` prende ogni luogo salvato, non solo quelli con un timbro; `--nomi a,b,c` altri universi che
// non le sei copie (i tre mondi di T743: `--universi ../mondi-t743/universes --nomi aurora,neapolis,orichalcum`).

import fs from 'node:fs';
import path from 'node:path';
import { engineVersion } from '../../server/formsEngine';
import { MockAiModels } from '../../src/kernel/ai/mock';
import type { ChunkPlan } from '../../src/kernel/agents/cartography';
import { bundledFiles } from '../../src/kernel/bundle';
import type { ChunkRecord, ChunkStore } from '../../src/kernel/chunks';
import { COEFFICIENT_KEYS } from '../../src/kernel/coefficients';
import { sharedForms } from '../../src/kernel/forms';
import { Kernel } from '../../src/kernel/kernel';
import type { LayoutResult } from '../../src/kernel/layout';
import { stampShapes } from '../../src/kernel/mj';
import { memoryStore, Repo } from '../../src/kernel/repo';
import type { FileMap } from '../../src/kernel/types';
import { prepareUniverse } from '../../src/kernel/universes';
import { STRUCTURE_VPT } from '../../src/mj/classes';
import { diskForms } from '../../src/session/formsDisk';

const UNIVERSES = ['astra', 'aurora', 'neapolis', 'orichalcum', 'sidera', 'thalassa'] as const;

function readUniverseFiles(dir: string): FileMap {
  const out: FileMap = {};
  const walk = (d: string, base: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('.')) continue;
      const rel = base ? `${base}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (rel !== 'maps') walk(path.join(d, e.name), rel);
      } else out[rel] = fs.readFileSync(path.join(d, e.name), 'utf8').replace(/\r\n/g, '\n');
    }
  };
  walk(dir, '');
  return out;
}

function readOnlyChunks(dir: string): ChunkStore {
  return {
    async load(key) {
      const t = await fs.promises.readFile(path.join(dir, 'maps', `${key.replace(/[:,]/g, '_')}.json`), 'utf8').catch(() => undefined);
      return t ? (JSON.parse(t) as ChunkRecord) : undefined;
    },
    async save() {},
    async clear() {},
  };
}

interface RecordedPlace {
  key: string;
  cx: number;
  cy: number;
  layout: string;
  shapes: string[];
  gen: 'at20' | 'at16' | 'metric';
  tiles: string;
  programmed: string[];
  grid: string[];
  gates: number[];
  piers: number[];
  carved: number;
  steps: number;
  lots: Array<{ x0: number; y0: number; x1: number; y1: number; floor: number[]; walls: number[]; doors: number[] }>;
}

interface RecordedUniverse {
  totalMaps: number;
  stampedMaps: number;
  byShape: Record<string, number>;
  byGen: Record<string, number>;
  places: RecordedPlace[];
}

async function recordUniverse(dir: string, every = false): Promise<RecordedUniverse> {
  const raw = readUniverseFiles(dir);
  const up = prepareUniverse(raw, bundledFiles).files;
  const cfg = JSON.parse(up['universe.json']);
  const knobs = Object.fromEntries(COEFFICIENT_KEYS.map((k) => [k, 0]));
  up['universe.json'] = JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: knobs, coefficienti: undefined, actor: { ...(cfg.ai?.actor ?? {}), on: false } } }, null, 2);
  const k = await Kernel.boot({ files: up, store: memoryStore(), ai: new MockAiModels(), chunks: readOnlyChunks(dir) });
  const priv = k as unknown as {
    recordKey(ch: { cx: number; cy: number; key: string }): string;
    genDraft(cx: number, cy: number, plan?: ChunkPlan): string;
    pathCode(): string;
    layoutOf(ch: { cx: number; cy: number; draft: string }, plan: ChunkPlan, pathCode: string, quiet?: boolean): { result: LayoutResult; tiles: string };
  };
  const prefix = priv.recordKey({ cx: 0, cy: 0, key: '' }).replace(/[:,]/g, '_');
  const mapsDir = path.join(dir, 'maps');
  const files = fs.existsSync(mapsDir) ? fs.readdirSync(mapsDir).filter((f) => f.endsWith('.json')).sort() : [];
  let totalMaps = 0;
  const places: RecordedPlace[] = [];
  const byShape: Record<string, number> = {};
  const byGen: Record<string, number> = {};
  const pathCode = priv.pathCode();

  for (const file of files) {
    if (!file.startsWith(prefix)) continue;
    const stem = file.slice(prefix.length, -'.json'.length);
    const parts = stem.split('_').map(Number);
    if (parts.length !== 2 || !parts.every(Number.isInteger)) continue;
    totalMaps++;
    const [cx, cy] = parts;
    const rec = JSON.parse(fs.readFileSync(path.join(mapsDir, file), 'utf8')) as ChunkRecord;
    const plan = rec?.plan;
    if (!plan?.layout) continue;
    const env = k.content.layouts[plan.layout];
    if (!env?.program && !every) continue;
    const shapes = env?.program ? [...stampShapes(env.program)].sort() : [];
    if (!shapes.length && !every) continue;
    const gen: RecordedPlace['gen'] = plan.vpt !== STRUCTURE_VPT ? 'at20' : plan.metric === true ? 'metric' : 'at16';
    for (const s of shapes) byShape[s] = (byShape[s] ?? 0) + 1;
    byGen[gen] = (byGen[gen] ?? 0) + 1;
    const draft = priv.genDraft(cx, cy, plan);
    const { result, tiles } = priv.layoutOf({ cx, cy, draft }, plan, pathCode, true);
    places.push({
      key: `${cx},${cy}`,
      cx,
      cy,
      layout: plan.layout,
      shapes,
      gen,
      tiles,
      programmed: result.stages?.programmed ?? result.grid,
      grid: result.grid,
      gates: [...result.gates],
      piers: [...result.piers].sort((a, b) => a - b),
      carved: result.carved,
      steps: result.steps,
      lots: result.lots.map((l) => ({ x0: l.x0, y0: l.y0, x1: l.x1, y1: l.y1, floor: [...l.floor], walls: [...l.walls], doors: [...l.doors] })),
    });
  }
  places.sort((a, b) => a.cy - b.cy || a.cx - b.cx);
  return { totalMaps, stampedMaps: places.filter((p) => p.shapes.length).length, byShape, byGen, places };
}

function diffValues(a: unknown, b: unknown, at: string, out: string[], limit = 80): void {
  if (out.length >= limit) return;
  if (a === b || (Number.isNaN(a) && Number.isNaN(b))) return;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') {
    out.push(`${at}: prima=${JSON.stringify(a)} dopo=${JSON.stringify(b)}`);
    return;
  }
  if (Array.isArray(a) !== Array.isArray(b)) {
    out.push(`${at}: forma diversa`);
    return;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) out.push(`${at}.length: prima=${a.length} dopo=${b.length}`);
    for (let i = 0; i < Math.min(a.length, b.length) && out.length < limit; i++) diffValues(a[i], b[i], `${at}[${i}]`, out, limit);
    return;
  }
  const oa = a as Record<string, unknown>;
  const ob = b as Record<string, unknown>;
  const keys = [...new Set([...Object.keys(oa), ...Object.keys(ob)])].sort();
  for (const key of keys) {
    if (out.length >= limit) break;
    diffValues(oa[key], ob[key], at ? `${at}.${key}` : key, out, limit);
  }
}

async function main(): Promise<void> {
  (Repo.prototype as unknown as { persist: () => void }).persist = () => undefined;
  sharedForms.backing = diskForms(path.join(process.cwd(), 'node_modules/.cache/quine-forms', engineVersion()));

  const argv = process.argv.slice(2).filter((a) => a !== '--');
  const opt = (n: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);
  const root = path.resolve(opt('universi') ?? '../beta-run-4/universes');
  const saveTo = opt('salva');
  const compareTo = opt('confronta');
  const only = opt('solo');
  const list = only ? [only] : (opt('nomi')?.split(',') ?? [...UNIVERSES]);
  const every = argv.includes('--ogni');

  const universes: Record<string, RecordedUniverse> = {};
  let totalMaps = 0;
  let totalStamped = 0;
  for (const u of list) {
    const dir = path.join(root, u);
    if (!fs.existsSync(path.join(dir, 'universe.json'))) throw new Error(`copia mancante: ${dir}`);
    const r = await recordUniverse(dir, every);
    universes[u] = r;
    totalMaps += r.totalMaps;
    totalStamped += r.stampedMaps;
    const shapes = Object.entries(r.byShape)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([s, n]) => `${s} ${n}`)
      .join(', ');
    const gens = Object.entries(r.byGen)
      .map(([g, n]) => `${g} ${n}`)
      .join(', ');
    console.log(`${u}: ${r.stampedMaps}/${r.totalMaps} luoghi con timbro (${gens || '—'}) — ${shapes || 'nessuno'}${every ? `; registrati ${r.places.length}` : ''}`);
  }
  console.log(`Totale: ${totalStamped}/${totalMaps} luoghi con timbro nelle ${list.length} copie.`);

  if (saveTo) {
    const abs = path.resolve(saveTo);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, JSON.stringify({ universes }, null, 2) + '\n');
    console.log(`registrazione salvata in ${abs}`);
  }

  if (compareTo) {
    const before = JSON.parse(fs.readFileSync(path.resolve(compareTo), 'utf8')) as { universes: Record<string, RecordedUniverse> };
    const diffs: string[] = [];
    diffValues(before.universes, universes, 'universes', diffs, 120);
    console.log(`\nConfronto con ${compareTo}: ${diffs.length} differenze`);
    for (const d of diffs) console.log(`  ! ${d}`);
    if (diffs.length) process.exit(1);
  }
  process.exit(0);
}

main().catch((e) => {
  console.error((e as Error).stack ?? (e as Error).message);
  process.exit(1);
});
