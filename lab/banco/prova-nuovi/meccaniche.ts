// T743: the real Engineer on the schema of the cases of T804 (`terrain`, `entities`), in a world just born: some of the requests of the bench of T787
// asked of `Kernel.forgeMechanic` over a copy (only read: what is forged stays in memory and in the report), on the subscription's queue; then every
// module that enters, and every system with a panel the world already has of its own, goes through the trial of T787 (every button, a day, the world closed
// and opened again, two wanderers): which lose their own data.
//   npx vite-node lab/banco/prova-nuovi/meccaniche.ts -- <universe folder> --richieste mercato,pesca --uscita <file.json> [--senza-prove]
import fs from 'node:fs';
import path from 'node:path';
import { diskQueueFetch } from '../../../server/subscriptionQueue';
import { serverPath } from '../../../server/folders';
import { bundledFiles } from '../../../src/kernel/bundle';
import { MemoryChunks } from '../../../src/kernel/chunks';
import { DeferredModels, deferredTable } from '../../../src/kernel/deferred';
import { QueueAiModels } from '../../../src/kernel/ai/subscription';
import { Kernel } from '../../../src/kernel/kernel';
import { memoryStore } from '../../../src/kernel/repo';
import type { FileMap, Manifest } from '../../../src/kernel/types';
import { prepareUniverse } from '../../../src/kernel/universes';
import { HELD_OUT, REQUESTS } from '../ingegnere/richieste';
import { trialText, tryInWorld, type WorldTrial } from '../ingegnere/prove';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(name);
  return i < 0 ? undefined : argv.splice(i, 2)[1];
};
const asked = (flag('--richieste') ?? '').split(',').filter(Boolean);
const out = flag('--uscita') ?? 'lab/out/t743/meccaniche.json';
const bare = argv.includes('--senza-prove');
const dir = argv[0];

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
const files = prepareUniverse(raw, bundledFiles).files;
const queue = new QueueAiModels({ provider: 'claude', fetchImpl: diskQueueFetch(serverPath(path.resolve('universes'), 'queue')), poll: 1000, timeout: 60 * 60_000, parallel: 2 });
const k = await Kernel.boot({ files, store: memoryStore(), ai: new DeferredModels(deferredTable(undefined, 'claude'), { claude: queue }), chunks: new MemoryChunks() });
k.council.hasCredits = undefined;

interface Row { request: string; id?: string; ok: boolean; summary: string; said: string[]; manifest?: Manifest; logic?: string; trial?: WorldTrial }
// Without `--richieste`, the rows of a run before: only their trial.
const rows: Row[] = !asked.length && fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : [];
const said: string[] = [];
const say = k.council.say.bind(k.council);
k.council.say = ((...a: Parameters<typeof say>) => {
  if (a[1] === 'scarta') said.push(`${a[0]}: ${a[2]}`);
  return say(...a);
}) as typeof say;
const save = () => fs.writeFileSync(out, JSON.stringify(rows, null, 1));
for (const id of asked) {
  const r = [...REQUESTS, ...HELD_OUT].find((x) => x.id === id);
  if (!r) throw new Error(`no request «${id}»`);
  said.length = 0;
  const got = await k.forgeMechanic(r.text);
  const row: Row = { request: id, id: got.id, ok: got.ok, summary: got.summary, said: [...said] };
  if (got.id) {
    row.manifest = JSON.parse(k.repo.working[`modules/${got.id}/manifest.json`]);
    row.logic = k.repo.working[`modules/${got.id}/logic.lua`];
  }
  rows.push(row);
  save();
  console.log(`${id}: ${got.ok ? got.id : 'non entra'}; tornata: ${said.join(' | ') || 'no'}; casi ${row.manifest?.cases?.length ?? 0}, con terreno ${row.manifest?.cases?.filter((c) => c.terrain).length ?? 0}, con cose ${row.manifest?.cases?.filter((c) => c.entities?.length).length ?? 0}`);
}
// The systems with a panel the world has of its own, not the seed's.
for (const [p, text] of Object.entries(files)) {
  if (!/^modules\/[^/]+\/manifest\.json$/.test(p) || bundledFiles[p] !== undefined) continue;
  const m = JSON.parse(text) as Manifest;
  const logic = files[p.replace('manifest.json', 'logic.lua')];
  if (m.kind === 'system' && m.ui && logic) rows.push({ request: '(del mondo)', id: m.id, ok: true, summary: m.description ?? '', said: [], manifest: m, logic });
}
if (!bare)
  for (const row of rows) {
    if (!row.manifest || !row.logic) continue;
    row.trial = await tryInWorld({ manifest: row.manifest, logic: row.logic });
    const f = row.trial.faults;
    console.log(`\n== ${row.id} (${row.request}): cambiati ${row.trial.changed.join(', ') || '—'}; dimenticati alla riapertura ${row.trial.forgotten.join(', ') || 'nessuno'}; vuoti per il secondo viandante ${row.trial.blank.join(', ') || 'nessuno'}; guasti ${[...f.alone, ...f.reopened, ...f.many].length}; tick ${row.trial.tickMs.with} ms (senza ${row.trial.tickMs.without})`);
    console.log(trialText(row.trial));
    save();
  }
save();
process.exit(0);
