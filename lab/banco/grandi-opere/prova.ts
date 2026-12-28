// The trial of a great work with a real model (T846, ADR-0462): what a land of a world of T743 is asked for, with the game's own task (`library.work`). The
// worlds are read and never written (`mondi-t743/universes`). On the queue of the subscription, never on the APIs.
//
//   npm run abbonamento -- --coda lab/out/coda-opere                       # who serves the queue, in another shell
//   npx vite-node lab/banco/grandi-opere/prova.ts -- aurora worship        # one work, two calls at most → <world>-<role>.json (the answer that holds)
//   npx vite-node lab/banco/grandi-opere/prova.ts -- aurora worship --solo-richiesta   # what is asked, without asking

import fs from 'node:fs';
import path from 'node:path';
import { QueueAiModels } from '../../../src/kernel/ai/subscription';
import { MockAiModels } from '../../../src/kernel/ai/mock';
import type { AiModels, TextCall } from '../../../src/kernel/ai/models';
import type { CallRecord } from '../../../src/kernel/ai/usage';
import { bundledFiles } from '../../../src/kernel/bundle';
import { MemoryChunks } from '../../../src/kernel/chunks';
import { Kernel } from '../../../src/kernel/kernel';
import { REGEN_EFFORT, REGEN_MODEL } from '../../../src/kernel/regenerate';
import { memoryStore } from '../../../src/kernel/repo';
import type { FileMap } from '../../../src/kernel/types';
import { prepareUniverse } from '../../../src/kernel/universes';
import { diskQueueFetch } from '../../../server/subscriptionQueue';

const WORLDS = 'H:/projects/rune/.claude/worktrees/mondi-t743/universes';
const argv = process.argv.slice(2).filter((a) => a !== '--');
const [name = 'aurora', role = 'worship'] = argv.filter((a) => !a.startsWith('--'));
const dry = argv.includes('--solo-richiesta');

function filesOf(world: string): FileMap {
  const out: FileMap = {};
  const root = path.join(WORLDS, world);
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

fs.mkdirSync('lab/out/opere', { recursive: true });
let n = 0;
const kept = (call: TextCall, answer: string) => {
  n++;
  fs.writeFileSync(`lab/out/opere/${name}-${role}-${n}.txt`, `${call.system ?? ''}\n\n===== RICHIESTA\n\n${call.prompt}\n\n===== RISPOSTA\n\n${answer}`);
  return answer;
};
let ai: AiModels;
if (dry) {
  const mock = new MockAiModels();
  mock.corruptRate = 0;
  // They are the Council of whatever world this is.
  Object.defineProperty(mock, 'world', { value: undefined });
  ai = mock;
} else ai = new QueueAiModels({ provider: 'claude', fetchImpl: diskQueueFetch(path.resolve('lab/out/coda-opere')), poll: 1000, timeout: 60 * 60_000, parallel: 1, model: REGEN_MODEL, effort: REGEN_EFFORT }) as unknown as AiModels;
Object.defineProperty(ai, 'name', { value: 'differita' });
const text = ai.text.bind(ai);
let last = '';
ai.text = async (call: TextCall) => (last = kept(call, await text(call)));
const k = await Kernel.boot({ files: filesOf(name), store: memoryStore(), ai, chunks: new MemoryChunks() });
const records: CallRecord[] = [];
const listen = k.ai.onCall;
k.ai.onCall = (r: CallRecord) => (records.push(r), listen?.(r));
console.log('chiede:', k.greatAsked().map((a) => `${a.premise.role} per «${a.region.name}» su ${a.ground}`).join('; ') || 'niente');
const t0 = Date.now();
const done = await k.enrich({ key: `works:${role}`, genre: 'works', target: role, distance: Infinity, want: 1, lack: 1 });
console.log(name, role, done ? 'scritta' : 'non scritta', `${Math.round((Date.now() - t0) / 1000)} s`, JSON.stringify(records.map((r) => ({ input: r.prompt, cached: r.cached, output: r.output }))));
console.log(k.shortfalls.list().filter((s) => s.task === 'library.work').map((s) => s.reason).join(' | '));
console.log(k.council.feed.filter((l) => l.task === 'library.work').map((l) => `${l.kind}: ${l.text}`).join('\n'));
if (done && !dry) fs.writeFileSync(path.resolve('lab/banco/grandi-opere', `${name}-${role}.json`), JSON.stringify(JSON.parse(last.replace(/^```(?:json)?\s*|\s*```$/g, '')), null, 1) + '\n');
process.exit(0);
