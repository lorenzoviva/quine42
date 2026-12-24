// T803: what every individual of a copy has on their body once met (the kernel spawns them, `ensureIdentity` dresses them), beside what the outfit chose.
// Run from the root of a tree of the code (this one, or one taken with `git archive` before T791): the copy is only read.
//   npx vite-node lab/banco/verifica-t803/addosso.ts -- <universe folder> <out.json>
import fs from 'node:fs';
import path from 'node:path';
import { MockAiModels } from '../../../src/kernel/ai/mock';
import { bundledFiles } from '../../../src/kernel/bundle';
import { Kernel } from '../../../src/kernel/kernel';
import { readPeople } from '../../../src/kernel/npc/model';
import { memoryStore } from '../../../src/kernel/repo';
import type { FileMap } from '../../../src/kernel/types';
import { prepareUniverse } from '../../../src/kernel/universes';
import { wornItems } from '../../../src/kernel/wearing';

const [dir, out] = process.argv.slice(2).filter((a) => a !== '--');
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
// Before T791 the kernel had no `chooseOutfit` of its own: there only what they have on is read.
const rows: unknown[] = [];
let lost = 0;
for (const p of readPeople(k.files).people) {
  const m = k.modules.get(p.kind);
  if (!m || p.species === 'animal') continue;
  const at = k.wandererCarpet();
  const id = k.spawnModuleEntity(m, at.x + 1, at.y, undefined, p.origin);
  await k.ensureIdentity(id);
  const inv = k.ecs.get(id, 'inventory');
  const on = wornItems(inv, (item: string) => k.wornZone(item));
  const chosen = (k.npc.chooseOutfit?.bind(k.npc) ?? (() => ({})))((p.wears ?? []).map((n) => k.content.byName(n)?.id).filter((x): x is string => !!x), p.job, p.name);
  const missing = Object.entries(chosen).filter(([z, item]) => (on as Record<string, string>)[z] !== item);
  if (missing.length) lost++;
  rows.push({ name: p.name, job: p.job, kind: p.kind, on, missing: Object.fromEntries(missing), slots: inv.slots.length, full: inv.slots.every(Boolean) });
  k.ecs.destroy(id);
}
fs.writeFileSync(out, JSON.stringify(rows, null, 1) + '\n');
console.log(`${path.basename(dir)}: ${rows.length} people, ${lost} without a garment chosen for them`);
for (const r of rows as Array<{ name: string; kind: string; missing: object; slots: number; full: boolean }>) if (Object.keys(r.missing).length) console.log(' ', r.name, r.kind, JSON.stringify(r.missing), `${r.slots} slots, full ${r.full}`);
process.exit(0);
