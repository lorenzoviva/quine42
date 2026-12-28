// The trial of the money of a world with a real model (T855, ADR-0463): the game's own light call (`library.currency`) for a world of T743, which is read
// and never written (`mondi-t743/universes`); then, where it is asked, a thing that sells is forged in that world, to see what the Engineer writes with the
// money in its context. On the queue of the subscription, never on the APIs.
//
//   npm run abbonamento -- --coda lab/out/coda-moneta                          # who serves the queue, in another shell
//   npx vite-node lab/banco/moneta/prova.ts -- <world> [--modello <id>] [--vende «una cosa che vende»] [--dice «chi vende che cosa»] [--di-prima]
//
// → lab/banco/moneta/<world>.json (the field and the coins added), and the code of the seller in <world>-venditore.lua

import fs from 'node:fs';
import path from 'node:path';
import { QueueAiModels } from '../../../src/kernel/ai/subscription';
import type { CallRecord } from '../../../src/kernel/ai/usage';
import { bundledFiles } from '../../../src/kernel/bundle';
import { MemoryChunks } from '../../../src/kernel/chunks';
import { npcReply } from '../../../src/kernel/agents/minds';
import { CURRENCY_FILE, MONEY_PACK } from '../../../src/kernel/currency';
import { Kernel } from '../../../src/kernel/kernel';
import { memoryStore } from '../../../src/kernel/repo';
import type { FileMap } from '../../../src/kernel/types';
import { prepareUniverse } from '../../../src/kernel/universes';
import { diskQueueFetch } from '../../../server/subscriptionQueue';

const WORLDS = 'H:/projects/rune/.claude/worktrees/mondi-t743/universes';
const argv = process.argv.slice(2).filter((a) => a !== '--');
const said = (flag: string) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : undefined);

function filesOf(name: string): FileMap {
  const out: FileMap = {};
  const root = path.join(WORLDS, name);
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name), rel = path.relative(root, p).split(path.sep).join('/');
      if (e.isDirectory()) {
        if (e.name !== '.git' && rel !== 'maps') walk(p);
      } else out[rel] = fs.readFileSync(p, 'utf8');
    }
  };
  walk(root);
  return prepareUniverse(out, bundledFiles).files;
}

const name = argv[0] ?? 'neapolis';
const here = path.resolve('lab/banco/moneta');
const ai = new QueueAiModels({ provider: 'claude', fetchImpl: diskQueueFetch(path.resolve('lab/out/coda-moneta')), poll: 1000, timeout: 60 * 60_000, parallel: 1, model: said('--modello') ?? 'claude-haiku-5-5', effort: 'low' });
Object.defineProperty(ai, 'name', { value: 'differita' });
const k = await Kernel.boot({ files: filesOf(name), store: memoryStore(), ai, chunks: new MemoryChunks() });
const records: CallRecord[] = [];
const listen = k.ai.onCall;
k.ai.onCall = (r: CallRecord) => (records.push(r), listen?.(r));
const text = ai.text.bind(ai);
let calls = 0;
ai.text = async (call) => {
  const answer = await text(call);
  fs.mkdirSync('lab/out/moneta', { recursive: true });
  fs.writeFileSync(`lab/out/moneta/${name}-${calls++}-${call.task}.txt`, `${call.system ?? ''}\n\n=====\n\n${call.prompt}\n\n=====\n\n${answer}`);
  return answer;
};
const spent = () => JSON.stringify(records.splice(0).map((r) => ({ task: r.task, input: r.prompt, cached: r.cached, output: r.output })));

const file = path.join(here, `${name}.json`);
let t0 = Date.now();
if (argv.includes('--di-prima') && fs.existsSync(file)) {
  // The money of an earlier run, so that a second trial of the seller does not ask it again.
  const { currency, items } = JSON.parse(fs.readFileSync(file, 'utf8'));
  k.repo.write(CURRENCY_FILE, JSON.stringify({ id: 'world.currency', name: 'La moneta', kind: 'data', version: '0.1.0', currency }));
  k.repo.write(`modules/${MONEY_PACK}/manifest.json`, JSON.stringify({ id: MONEY_PACK, name: 'Le monete', kind: 'data', version: '0.1.0', items }));
  k.applyFiles({ ...k.repo.working });
} else {
  const r = await k.writeCurrency();
  console.log(name, r.reason ?? '', `${Math.round((Date.now() - t0) / 1000)} s`, spent());
}
console.log(JSON.stringify(k.currency(), null, 1));
console.log(k.council.feed.filter((l) => l.kind === 'scarta').map((l) => l.text).join('\n'));
const pack = k.files[`modules/${MONEY_PACK}/manifest.json`];
if (k.files[CURRENCY_FILE]) fs.writeFileSync(file, JSON.stringify({ currency: JSON.parse(k.files[CURRENCY_FILE]).currency, items: pack ? JSON.parse(pack).items : [] }, null, 1) + '\n');

const who = said('--dice');
if (who) {
  // Two lines of somebody who sells, one that asks the price and one that has too little.
  const npc = { name: 'Rosa', persona: `Rosa, ${who}: svelta, cordiale, fa il suo prezzo.`, mood: 'serena', mode: 'wander', carrying: [], place: 'mercato', history: [], facts: {} };
  for (const line of ['Buongiorno, che cosa vende di buono? Quanto costa?', 'È caro. Ne avrei la metà, basta?']) console.log(`«${line}» → «${(await npcReply(k.council, npc, line, [])).say}»`);
  console.log(spent());
}

const sells = said('--vende');
if (sells) {
  t0 = Date.now();
  const made = await k.forgeModule(sells, 'agente', 'object');
  console.log(JSON.stringify(made).slice(0, 400), `${Math.round((Date.now() - t0) / 1000)} s`, spent());
  const m = [...k.modules.values()].at(-1)!;
  const id = made && typeof made === 'object' && 'id' in made ? String((made as { id?: unknown }).id) : m.manifest.id;
  const code = k.files[`modules/${id}/logic.lua`] ?? '';
  fs.writeFileSync(path.join(here, `${name}-venditore.lua`), code);
  console.log(id, '| items.pay:', /items\.pay/.test(code), '| items.currency:', /items\.currency/.test(code), '| cerca la moneta per nome:', /items\.find\(\s*["'][^"']*(monet|lire|sold|scellin|penny|pence)/i.test(code));
}
process.exit(0);
