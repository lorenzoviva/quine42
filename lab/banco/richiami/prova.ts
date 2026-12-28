// The trial of `world.after` with a real model (T854, ADR-0465): the code of modules of the worlds of T743, which are read and never written
// (`mondi-t743/universes`), asked again of the Engineer as `--rigenera codice` does (`codeTargets`, `Kernel.rewriteLogic`). On the queue of the
// subscription, never on the APIs.
//
//   npm run abbonamento -- --coda lab/out/coda-richiami                      # who serves the queue, in another shell
//   npx vite-node lab/banco/richiami/prova.ts -- <world> [--mancanze timer] [--moduli id,…] [--modello <id>] [--sforzo low] [--elenco]
//
// `--elenco`: only which modules, no call. → lab/out/richiami/<world>/<module>.<model>.lua, and the code of before beside it

import fs from 'node:fs';
import path from 'node:path';
import { QueueAiModels } from '../../../src/kernel/ai/subscription';
import type { CallRecord } from '../../../src/kernel/ai/usage';
import { MemoryChunks } from '../../../src/kernel/chunks';
import { codeTargets } from '../../../src/kernel/coderound';
import { Kernel } from '../../../src/kernel/kernel';
import { memoryStore } from '../../../src/kernel/repo';
import { diskQueueFetch } from '../../../server/subscriptionQueue';
import { filesOf } from './mondi';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const said = (flag: string) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : undefined);
const list = (flag: string) => said(flag)?.split(',').map((s) => s.trim());

const name = argv[0] ?? 'aurora';
const files = filesOf(name);
const moduli = list('--moduli'), mancanze = list('--mancanze') ?? (moduli ? undefined : ['timer']);
const { targets, lost } = codeTargets(files, { ...(moduli ? { modules: moduli } : {}), ...(mancanze ? { missing: mancanze } : {}) });
console.log(name, JSON.stringify(targets, null, 1), lost.length ? `senza modulo: ${lost.join(' | ')}` : '');
if (!argv.includes('--elenco')) {
  const model = said('--modello') ?? 'claude-opus-5-5';
  const ai = new QueueAiModels({ provider: 'claude', fetchImpl: diskQueueFetch(path.resolve('lab/out/coda-richiami')), poll: 1000, timeout: 60 * 60_000, parallel: 1, model, effort: said('--sforzo') ?? 'low' });
  Object.defineProperty(ai, 'name', { value: 'differita' });
  const k = await Kernel.boot({ files, store: memoryStore(), ai, chunks: new MemoryChunks() });
  const records: CallRecord[] = [];
  const listen = k.ai.onCall;
  k.ai.onCall = (r: CallRecord) => (records.push(r), listen?.(r));
  const dir = `lab/out/richiami/${name}`;
  fs.mkdirSync(dir, { recursive: true });
  for (const t of targets) {
    const file = `modules/${t.id}/logic.lua`, t0 = Date.now();
    fs.writeFileSync(`${dir}/${t.id}.prima.lua`, k.files[file]);
    const r = await k.rewriteLogic(t.id, t.gaps);
    fs.writeFileSync(`${dir}/${t.id}.${model}.lua`, k.files[file]);
    fs.writeFileSync(`${dir}/${t.id}.${model}.json`, k.files[`modules/${t.id}/manifest.json`]);
    console.log(t.id, JSON.stringify(r), `${Math.round((Date.now() - t0) / 1000)} s`, JSON.stringify(records.splice(0).map((x) => ({ input: x.prompt, cached: x.cached, output: x.output }))), 'ascolta', k.modules.get(t.id)!.manifest.events?.join(', '));
    console.log(k.council.feed.filter((l) => l.kind === 'scarta').map((l) => `  scarta: ${l.text}`).join('\n'));
    console.log(k.shortfalls.list().filter((s) => s.module === t.id && s.request.startsWith('riscrivere')).map((s) => `  manca ancora: ${s.needs?.name} — ${s.reason}`).join('\n'));
  }
}
process.exit(0);
