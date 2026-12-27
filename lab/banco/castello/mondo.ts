// The castles of a universe of the disk (T837), as the browser would take it (its tracked files brought to the seed of now, `prepareUniverse`, its places
// in memory): what its castle land is, where the great work stands, how the places round it are laid. Never writes the universe.
//
//   npx vite-node lab/banco/castello/mondo.ts -- universes/aurora [-6,-6] [--giro 2]

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../../src/kernel/bundle';
import { complexModules } from '../../../src/kernel/complex';
import { complexErrors } from '../../../src/kernel/complex';
import { prepareUniverse } from '../../../src/kernel/universes';
import { Kernel, type Chunk } from '../../../src/kernel/kernel';
import { memoryStore } from '../../../src/kernel/repo';
import { MemoryChunks } from '../../../src/kernel/chunks';
import { MockAiModels } from '../../../src/kernel/ai/mock';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const dir = args[0] ?? 'universes/aurora';
const [cx, cy] = (args[1] ?? '-6,-6').split(',').map(Number);
const around = Number(process.argv.includes('--giro') ? process.argv[process.argv.indexOf('--giro') + 1] : 1);

export async function open(dir: string): Promise<Kernel> {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const raw: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.') && existsSync(path.join(dir, p))) raw[p] = readFileSync(path.join(dir, p), 'utf8');
  const prepared = prepareUniverse(raw, bundledFiles);
  console.log('migrazioni', prepared.applied.join(', ') || '-', '· dal seme', prepared.updated.length, 'file:', prepared.updated.filter((p) => /bricks.aurora|settings|layouts/.test(p)).length, 'del castello');
  const chunks = new MemoryChunks();
  for (const f of existsSync(path.join(dir, 'maps')) ? readdirSync(path.join(dir, 'maps')) : []) {
    const m = /^(.+)_(-?\d+)_(-?\d+)\.json$/.exec(f);
    if (!m) continue;
    const head = m[1].split('_');
    const rec = JSON.parse(readFileSync(path.join(dir, 'maps', f), 'utf8'));
    await chunks.save(`${head.slice(0, -2).join('_')}:${head[head.length - 2]}:${head[head.length - 1]}:${m[2]},${m[3]}`, rec.plan ? rec : { plan: rec });
  }
  return Kernel.boot({ files: prepared.files, store: memoryStore(), ai: new MockAiModels(), chunks });
}

const k = await open(dir);
const man = JSON.parse(k.files['modules/bricks.aurora/manifest.json']);
console.log('modulo', complexErrors(man), complexModules(k.files).map((m) => `${m.setting}: masse ${m.massings.map((x) => x.name).join(' ')}; quartieri ${m.quarters.map((q) => q.name + (q.role ? `(${q.role})` : '')).join(' ')}; tipologie ${m.typologies.length}; tasselli ${m.spec.bricks.length}`).filter((t) => t.startsWith('aurora')));
await k.planAhead(0, 0);
const S = 18;
for (let y = cy - around; y <= cy + around; y++) for (let x = cx - around; x <= cx + around; x++) await k.planAhead(x, y);
const rows: string[] = [];
for (let y = (cy - around) * S; y < (cy + around + 1) * S; y++) {
  let r = '';
  for (let x = (cx - around) * S; x < (cx + around + 1) * S; x++) {
    const ch = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`) as Chunk | undefined;
    if (!ch?.tiles) {
      r += '?';
      continue;
    }
    const lx = x - ch.cx * S, ly = y - ch.cy * S;
    const b = ch.blockLot;
    r += b && lx >= b.x0 && lx <= b.x1 && ly >= b.y0 && ly <= b.y1 ? '#' : ch.lots.some((l) => lx >= l.x0 && lx <= l.x1 && ly >= l.y0 && ly <= l.y1) ? 'L' : ch.tiles[ly * S + lx];
  }
  rows.push(r);
}
console.log(rows.join('\n'));
for (let y = cy - around; y <= cy + around; y++)
  for (let x = cx - around; x <= cx + around; x++) {
    const p = k.chunks.get(`${x},${y}`)?.plan;
    console.log(`${x},${y} «${p?.place.name}» ${p?.layout}${p?.land ? ' terra' : ''} ${JSON.stringify(p?.structures ?? [])} ${p?.block ? JSON.stringify(p.block) : ''} persone ${p?.objects.filter((o) => o.individual).map((o) => o.individual).join(', ')} attese ${p?.awaits ?? 0}`);
  }
process.exit(0);
