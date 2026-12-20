// T742: loads a universe of the disk as the browser takes it (its tracked files, `prepareUniverse`, its maps in a memory store) and shows where its
// precincts are bound and how their places are laid. Never writes the universe: `npx vite-node lab/banco/impianti/copia.ts -- <dir> [--diag=x,y,w,h]`.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../../src/kernel/bundle';
import { prepareUniverse } from '../../../src/kernel/universes';
import { Kernel, type Chunk } from '../../../src/kernel/kernel';
import { memoryStore } from '../../../src/kernel/repo';
import { MemoryChunks } from '../../../src/kernel/chunks';
import { MockAiModels } from '../../../src/kernel/ai/mock';
import { readBound, readPlanPrecinct } from '../../../src/kernel/precinct';
import { readAtlas } from '../../../src/kernel/atlas';

const dir = process.argv.filter((a) => !a.startsWith('--')).slice(2)[0];
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
const raw: Record<string, string> = {};
for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) raw[p] = readFileSync(path.join(dir, p), 'utf8');
const prepared = prepareUniverse(raw, bundledFiles);
console.log('migrations', prepared.applied.join(', ') || '-', 'updated from the seed', prepared.updated.filter((p) => /precinct|galleria|impianto|cavallo|bricks/.test(p)).join(', '));
const files = prepared.files;
const chunks = new MemoryChunks();
for (const f of readdirSync(path.join(dir, 'maps'))) {
  const m = /^(.+)_(-?\d+)_(-?\d+)\.json$/.exec(f);
  if (!m) continue;
  const head = m[1].split('_');
  const key = `${head.slice(0, -2).join('_')}:${head[head.length - 2]}:${head[head.length - 1]}:${m[2]},${m[3]}`;
  const rec = JSON.parse(readFileSync(path.join(dir, 'maps', f), 'utf8'));
  await chunks.save(key, rec.plan ? rec : { plan: rec });
}
const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks });
console.log('setting', k.netsSetting(), 'voices', k.precinctVoices().map((v) => v.id), 'massing galleria', !!k.complexModule()?.massings.find((m) => m.name === 'galleria'));
await k.planAhead(0, 0);
const bound = readBound(k.files);
console.log('bound', JSON.stringify(bound));
const S = 18;
for (const b of bound) {
  const region = readAtlas(k.files).regions.find((r) => r.id === b.region);
  console.log(b.id, 'region', region?.name, region?.center, region?.radius);
  for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) console.log(' plan', b.x + i, b.y + j, await k.planAhead(b.x + i, b.y + j));
  const rows: string[] = [];
  for (let y = b.y * S; y < (b.y + b.h) * S; y++) {
    let r = '';
    for (let x = b.x * S; x < (b.x + b.w) * S; x++) {
      const cx = Math.floor(x / S), cy = Math.floor(y / S);
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk | undefined;
      if (!ch?.tiles) {
        r += '?';
        continue;
      }
      const i = (y - cy * S) * S + (x - cx * S);
      const lot = ch.blockLot && x - cx * S >= ch.blockLot.x0 && x - cx * S <= ch.blockLot.x1 && y - cy * S >= ch.blockLot.y0 && y - cy * S <= ch.blockLot.y1;
      r += lot ? 'L' : ch.tiles[i];
    }
    rows.push(r);
  }
  console.log(rows.join('\n'));
  for (let j = 0; j < b.h; j++)
    for (let i = 0; i < b.w; i++) {
      const ch = k.chunks.get(`${b.x + i},${b.y + j}`) as Chunk;
      const m = readPlanPrecinct(ch?.plan?.precinct, S);
      console.log(' ', b.x + i, b.y + j, m?.part, 'layout', ch?.plan?.layout, 'structures', JSON.stringify(ch?.plan?.structures), 'block', JSON.stringify(ch?.plan?.block));
    }
}
console.log('readOnly', k.readOnly(), 'foreign', (k as any).foreignUniverse(), 'stored', (await (k as any).storedPlaces())?.size);
const feed = (k as any).feed?.() ?? [];
console.log('feed', JSON.stringify(feed).match(/impianti[^"]*/g));
const diag = (x0: number, y0: number, w: number, h: number) => {
  const kk = k as any;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const d = kk.genDraft(x0 + i, y0 + j) as string;
    let wet = 0, rock = 0;
    for (const c of d) { const t = k.palette[c]; if (t?.layer === 'liquid') wet++; if (t?.layer === 'rock') rock++; }
    console.log('  place', x0 + i, y0 + j, 'wet', (wet / d.length).toFixed(2), 'rock', (rock / d.length).toFixed(2));
  }
  let lo = Infinity, hi = -Infinity;
  for (let r = y0 * 18; r < (y0 + h) * 18; r += 3) for (let c = x0 * 18; c < (x0 + w) * 18; c += 3) { const lv = Math.max(kk.seaLevel, kk.relief.level(c, r)); lo = Math.min(lo, lv); hi = Math.max(hi, lv); }
  console.log('  relief', lo, hi, 'land', kk.precinctLand(x0, y0, w, h));
};
const arg = process.argv.find((a) => a.startsWith('--diag='));
if (arg) { const [x, y, w, h] = arg.slice(7).split(',').map(Number); diag(x, y, w, h); }
