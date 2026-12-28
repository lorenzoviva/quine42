// T807: a copy of a universe opened offline for the benches of this folder, only read (its places from `maps/`, never written), the wanderer in the middle of
// a place with the carpet stopped, the places around it laid, its forms made (kept on disk with those of the tests).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { engineVersion } from '../../../server/formsEngine';
import { EMPTY_TREE } from '../../../server/git';
import { MockAiModels } from '../../../src/kernel/ai/mock';
import { bundledFiles } from '../../../src/kernel/bundle';
import type { ChunkRecord, ChunkStore } from '../../../src/kernel/chunks';
import { sharedForms } from '../../../src/kernel/forms';
import { Kernel } from '../../../src/kernel/kernel';
import { memoryStore } from '../../../src/kernel/repo';
import type { FileMap } from '../../../src/kernel/types';
import { prepareUniverse, type PastCommit, type UniverseBackend } from '../../../src/kernel/universes';
import { diskForms } from '../../../src/session/formsDisk';

/** Git history of a universe folder on disk, as `server/universeStore.ts` reads it (so `needsGenesis()` matches the server). */
function gitLog(root: string): PastCommit[] {
  const run = (args: string[]): string => {
    try {
      return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
      return '';
    }
  };
  const form = '--format=%h%x09%an%x09%at%x09%T%x09%s';
  let raw = run(['log', '-n', '300', form]);
  if (raw && !raw.includes('\tgenesi:')) raw = `${raw.trimEnd()}\n${run(['log', '-1', '--grep=^genesi:', form])}`;
  return raw
    .split('\n')
    .filter(Boolean)
    .map((l) => l.split('\t'))
    .filter(([, , , tree]) => tree !== EMPTY_TREE)
    .map(([id, author, time, , ...msg]) => ({ id, author, time: Number(time) * 1000, message: msg.join('\t') }));
}

export interface World {
  k: Kernel;
  /** The wanderer never starves. */
  keep: () => void;
  /** A turn of the machine: what waits goes on. */
  turn: () => Promise<void>;
}

/** `many`: a game of many, whose master is `me` (the client that joins it), instead of the game alone of the copy. */
/** The kernel of a universe on the disk, read and never written: its files as the page opens them, its places as they were composed. `edit`: what is changed of its files before. */
export async function boot(dir: string, o: { many?: boolean; edit?: (files: FileMap) => void } = {}): Promise<{ k: Kernel; updated: string[] }> {
  const { many } = o;
  sharedForms.backing = diskForms(path.join(process.cwd(), 'node_modules/.cache/quine-forms', engineVersion()));
  const raw: FileMap = {};
  const walk = (d: string, base: string): void => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('.') || (!base && e.name === 'maps')) continue;
      const rel = base ? `${base}/${e.name}` : e.name;
      if (e.isDirectory()) walk(path.join(d, e.name), rel);
      else raw[rel] = fs.readFileSync(path.join(d, e.name), 'utf8').replace(/\r\n/g, '\n');
    }
  };
  walk(dir, '');
  if (many) {
    const cfg = JSON.parse(raw['universe.json']);
    raw['universe.json'] = JSON.stringify({ ...cfg, game: { ...cfg.game, mode: 'multiplayer', master: 'me' } });
  }
  const mapsDir = path.join(dir, 'maps');
  const mapFiles = () => fs.promises.readdir(mapsDir).then((list) => list.filter((f) => f.endsWith('.json')), () => [] as string[]);
  const chunks: ChunkStore = {
    async load(key) {
      const t = await fs.promises.readFile(path.join(mapsDir, `${key.replace(/[:,]/g, '_')}.json`), 'utf8').catch(() => undefined);
      return t ? (JSON.parse(t) as ChunkRecord) : undefined;
    },
    async save() {},
    async clear() {},
    async keys() {
      return (await mapFiles()).map((f) => f.slice(0, -5));
    },
  };
  const past = gitLog(dir);
  const backend: UniverseBackend = {
    name: path.basename(dir),
    async listMaps() {
      const out: Array<{ file: string; name: string; layout: string; placed?: number }> = [];
      for (const f of await mapFiles()) {
        try {
          const rec = JSON.parse(await fs.promises.readFile(path.join(mapsDir, f), 'utf8'));
          out.push({ file: f.slice(0, -5), name: String(rec?.plan?.place?.name ?? ''), layout: String(rec?.plan?.layout ?? ''), ...(Array.isArray(rec?.plan?.placed) ? { placed: rec.plan.placed.length } : {}) });
        } catch {
          /* a broken map is skipped */
        }
      }
      return out;
    },
    async commit() {
      return null;
    },
    async checkout() {
      return null;
    },
    async reset() {},
  };
  o.edit?.(raw);
  const up = prepareUniverse(raw, bundledFiles);
  return { k: await Kernel.boot({ files: up.files, store: memoryStore(), ai: new MockAiModels(), chunks, backend, past }), updated: up.updated };
}

export async function open(dir: string, cx: number, cy: number, hz = 60, many = false): Promise<World> {
  const { k } = await boot(dir, { many });
  const S = k.config.chunkSize;
  const turn = () => new Promise<void>((r) => setImmediate(r));
  const keep = (): void => {
    for (const id of k.ecs.query('needs')) for (const f of ['hunger', 'thirst', 'energy', 'health', 'oxygen']) if (typeof k.ecs.get(id, 'needs')[f] === 'number') k.ecs.get(id, 'needs')[f] = 100;
  };
  const c = k.carpet()!;
  c.active = false;
  Object.assign(k.wandererPos(), { x: 0, y: 0 });
  Object.assign(c, { ox: (cx + 0.5) * S, oy: (cy + 0.5) * S });
  for (let r = 0; r <= 1; r++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (Math.max(Math.abs(x), Math.abs(y)) === r) await k.planAhead(cx + x, cy + y);
  // The people out of the way for a moment: in a tree of before T807 they are solid, and the place chosen would be another.
  const minds = k.ecs.query('mind', 'body').map((id) => [k.ecs.get(id, 'body'), k.ecs.get(id, 'body').solid] as const);
  for (const [b] of minds) b.solid = false;
  k.tick(1 / hz);
  // On dry land: the nearest place a body stands (who is left in the sea drowns, and the world stops).
  search: for (let d = 0; d < 20; d++)
    for (let y = -d; y <= d; y++)
      for (let x = -d; x <= d; x++)
        if (Math.max(Math.abs(x), Math.abs(y)) === d && k.free(c.ox + x, c.oy + y, 0.4)) {
          Object.assign(c, { ox: c.ox + x, oy: c.oy + y });
          break search;
        }
  for (const [b, solid] of minds) b.solid = solid;
  keep();
  // The forms, and what goes indoors when they are ready.
  const t0 = Date.now();
  for (let i = 0; Date.now() - t0 < 600_000; i++) {
    k.tick(1 / hz);
    keep();
    await turn();
    const waiting = k.ecs.query('structure', 'form').filter((id) => !k.forms.ready(k.ecs.get(id, 'form').model, k.ecs.get(id, 'form').seed, k.ecs.get(id, 'form').tint, k.ecs.get(id, 'form').stratum));
    if (!waiting.length && i > 900) break;
  }
  if (k.dead) console.log('the wanderer died: the world stands still');
  console.log(`${path.basename(dir)} at ${cx},${cy} (${c.ox},${c.oy}): ${k.chunks.size} places, ${k.ecs.query('structure').length} structures, forms in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${k.ecs.query('mind').length} with a mind`);
  return { k, keep, turn };
}
