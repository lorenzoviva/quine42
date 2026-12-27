// One request of `genesis.layouts` to the real model (T795, for T780: the prompt of the Cartographer changed and nobody had tried it), from the queue
// of the subscription and never from the APIs: a modern world being born with the answers of a Genesis already made (the bible, the style, the
// terrains of the neapolis of T743, read and never written), whose environments alone are asked again. What the kernel says of them is the
// Genesis's own judgement (`planGenesis`: repaired, run on real drafts); after them the Genesis stops, and nothing is written.
//
//   npm run abbonamento -- --coda lab/out/coda-ambienti            # who serves the queue, in another shell
//   npx vite-node lab/scripts/ambienti-prova.ts -- [--risposte <dir of *.richiesta.json/*.risposta.json>] [--modello <id>] [--rigioca <answer.json>]
//
// → lab/out/ambienti-prova.json: the answer, the reasons, the environments that hold.

import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { MockAiModels } from '../../src/kernel/ai/mock';
import type { TextCall } from '../../src/kernel/ai/models';
import { QueueAiModels } from '../../src/kernel/ai/subscription';
import type { CallRecord } from '../../src/kernel/ai/usage';
import { Kernel } from '../../src/kernel/kernel';
import { MemoryChunks } from '../../src/kernel/chunks';
import { memoryStore } from '../../src/kernel/repo';
import { WORLD_THEMES } from '../../src/kernel/themes';
import { diskQueueFetch } from '../../server/subscriptionQueue';

const argv = process.argv.slice(2);
const opt = (n: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);
const ANSWERS = opt('risposte') ?? 'H:/projects/rune/.claude/worktrees/mondi-t743/coda-neapolis';
const QUEUE = path.resolve('lab/out/coda-ambienti');
const OUT = path.resolve('lab/out/ambienti-prova.json');
const STOP = 'la prova finisce qui';

/** The answers of the Genesis already made, by task, in their order. */
const saved = new Map<string, string[]>();
for (const f of fs.readdirSync(ANSWERS).filter((x) => x.endsWith('.richiesta.json')).sort()) {
  const q = JSON.parse(fs.readFileSync(path.join(ANSWERS, f), 'utf8')) as { task: string };
  if (!q.task.startsWith('genesis.') || q.task === 'genesis.layouts') continue;
  try {
    const r = JSON.parse(fs.readFileSync(path.join(ANSWERS, f.replace('richiesta', 'risposta')), 'utf8')) as { text?: string };
    if (r.text) saved.set(q.task, [...(saved.get(q.task) ?? []), r.text]);
  } catch {
    /* no answer kept */
  }
}

const records: CallRecord[] = [];
/** One real call, for the environments; the rest from the Genesis already made, else the local models; nothing after the environments. */
class Trial extends MockAiModels {
  readonly name = 'prova' as 'offline';
  readonly world = undefined as unknown as string;
  asked = 0;
  size?: { system: number; prompt: number };
  given?: string;
  constructor(private readonly queue: QueueAiModels) {
    super();
    this.corruptRate = 0;
  }
  async text(call: TextCall): Promise<string> {
    if (call.task === 'genesis.layouts') {
      if (++this.asked > 1) throw new Error(STOP);
      this.size = { system: call.system.length, prompt: call.prompt.length };
      const again = opt('rigioca');
      this.given = again ? fs.readFileSync(again, 'utf8') : await this.queue.text({ ...call, onRecord: (r) => void records.push(r) });
      return this.given;
    }
    if (call.task === 'genesis.strata' || call.task === 'genesis.cast') throw new Error(STOP);
    return saved.get(call.task ?? '')?.shift() ?? super.text(call);
  }
}

async function main() {
  const model = opt('modello');
  const queue = new QueueAiModels({ provider: 'claude', fetchImpl: diskQueueFetch(QUEUE), poll: 1000, timeout: 60 * 60_000, parallel: 1, ...(model ? { model } : {}) });
  const ai = new Trial(queue);
  const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai, chunks: new MemoryChunks() });
  const said: string[] = [];
  const say = k.council.say.bind(k.council);
  k.council.say = ((...a: Parameters<typeof say>) => {
    if (a[0] === 'kernel' || a[0] === 'cartographer') said.push(`${a[0]} ${a[1]}: ${a[2]}`);
    return say(...a);
  }) as typeof k.council.say;
  const t0 = Date.now();
  await k.runGenesis(WORLD_THEMES.find((t) => t.id === 'moderno')!.text);
  const raw = ai.given ? (JSON.parse(ai.given.slice(ai.given.indexOf('{'))) as { environments?: Array<Record<string, unknown>>; new_stamps?: unknown }) : undefined;
  const out = { asked: ai.asked, prompt: ai.size, seconds: Math.round((Date.now() - t0) / 1000), records, said: said.filter((l) => /ambienti|scarta|corregge|errore/.test(l)), environments: raw?.environments?.map(({ program_json, ...e }) => ({ ...e, program: String(program_json).length })), new_stamps: raw?.new_stamps };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
  if (ai.given && !opt('rigioca')) fs.writeFileSync(OUT.replace('.json', '-risposta.json'), ai.given);
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
}

void main();
