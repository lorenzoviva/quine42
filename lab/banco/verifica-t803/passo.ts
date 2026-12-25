// T803: whether the individuals of a copy can take a step from where they stand, on open ground: the kernel's `free` around each of them (what `sys.wander`
// asks), and how far they get in 20 seconds of the world towards a goal 4 tiles away. The copy is only read.
//   npx vite-node lab/banco/verifica-t803/passo.ts -- <universe folder>
import fs from 'node:fs';
import path from 'node:path';
import { MockAiModels } from '../../../src/kernel/ai/mock';
import { bundledFiles } from '../../../src/kernel/bundle';
import { Kernel } from '../../../src/kernel/kernel';
import { memoryStore } from '../../../src/kernel/repo';
import type { FileMap } from '../../../src/kernel/types';
import { prepareUniverse } from '../../../src/kernel/universes';

const [dir] = process.argv.slice(2).filter((a) => a !== '--');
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
const k = await Kernel.boot({ files: prepareUniverse(raw, bundledFiles).files, store: memoryStore(), ai: new MockAiModels() });
for (const [x, y] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) await k.planAhead(x, y);
for (let i = 0; i < 20; i++) k.tick(1 / 20);
const near = k.wandererCarpet();
const FAR = [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]];
for (const solid of [true, false]) for (const m of [...k.modules.values()].filter((x) => x.manifest.persona)) {
  // An open spot: free for a person two tiles ahead, and beside (T807: without it the spot of neapolis was along a rise, two ways out of four for anybody).
  let spot: { x: number; y: number } | undefined;
  for (let r = 1; r < 26 && !spot; r++) for (let a = 0; a < 40 && !spot; a++) {
    const x = Math.floor(near.x + Math.cos(a) * r) + 0.5, y = Math.floor(near.y + Math.sin(a) * r) + 0.5;
    if (k.chunkAt(x, y) && [-0.6, 0, 0.6, 1.2, 1.8, 2.4].every((i) => k.free(x + i, y, 0.42)) && [-0.6, 0.6].every((i) => k.free(x, y + i, 0.42))) spot = { x, y };
  }
  if (!spot) { console.log(m.manifest.id, 'no open spot'); continue; }
  const id = k.spawnModuleEntity(m, spot.x, spot.y, undefined, `prova#${m.manifest.id}`);
  // The second turn: the same individuals, whose body does not stop anybody (`body.solid` false).
  if (!solid) k.ecs.get(id, 'body').solid = false;
  k.tick(1 / 20);
  const fc = k.ecs.get(id, 'form');
  if (fc) await k.forms.wait(fc.model, fc.seed, fc.tint, fc.stratum);
  const ways = FAR.filter(([dx, dy]) => k.free(spot!.x + dx, spot!.y + dy, k.ecs.get(id, 'body')?.r ?? 0.4)).length;
  k.ecs.set(id, 'activity', { kind: 'stroll', still: false });
  k.ecs.set(id, 'goal', { x: spot.x + 2, y: spot.y });
  for (let i = 0; i < 100; i++) k.tick(1 / 20);
  const p = k.ecs.get(id, 'pos');
  console.log(m.manifest.id, `solid ${k.ecs.get(id, 'body')?.solid}`, `radius ${m.manifest.physics?.radius}`, `free ways ${ways}/4`, `moved ${p ? Math.hypot(p.x - spot.x, p.y - spot.y).toFixed(2) : 'gone'}`);
  k.ecs.destroy(id);
}
process.exit(0);
