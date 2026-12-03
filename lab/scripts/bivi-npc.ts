// T245h: what the forks of the people cost (`npc.decide`), measured with real calls on a copy of a universe on the disk. The universe is read into
// memory (its tracked files, the migrations and the seed as the browser takes them, its plans read and never written); the knobs are all at 0
// but `lives`, the models are the game's own AnthropicAiModels through the server's own AnthropicGate in this process: the direct route to
// Anthropic (ADR-0291), with the author's key (ANTHROPIC_API_KEY, read only from the .env files, never printed nor written). Some individuals
// of its people meet a fork (the grain is missing, the way is shut) and whoever plays them chooses: the Narrator, or with `--attore` the Actor
// from the sheet (written first, `npc.sheet`, paid as in the game). Every call with its tokens and the dollars of its usage; it stops past a cap.
//
//   npx vite-node lab/scripts/bivi-npc.ts -- <universes/nome> [--persone 6] [--attore] [--env <file>] [--tetto 0.3] [--scrivi <md>]
//   npx vite-node lab/scripts/bivi-npc.ts -- <universes/nome> --offline      # the local models: nothing spent, the plumbing checked

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { AnthropicGate, anthropicSettings } from '../../server/anthropicProxy';
import { AnthropicAiModels } from '../../src/kernel/ai/anthropic';
import { MockAiModels } from '../../src/kernel/ai/mock';
import type { AiModels, TextCall } from '../../src/kernel/ai/models';
import { usd } from '../../src/kernel/ai/prices';
import type { CallRecord } from '../../src/kernel/ai/usage';
import { bundledFiles } from '../../src/kernel/bundle';
import type { ChunkRecord, ChunkStore } from '../../src/kernel/chunks';
import { COEFFICIENT_KEYS } from '../../src/kernel/coefficients';
import { Kernel } from '../../src/kernel/kernel';
import { readPeople, traitWords, type ForkOption } from '../../src/kernel/npc/model';
import { memoryStore } from '../../src/kernel/repo';
import { readConfig } from '../../src/kernel/universe';
import { prepareUniverse } from '../../src/kernel/universes';
import { envFiles, envValues } from '../../tools/abbonamenti/api';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (n: string) => argv.includes(`--${n}`);
const opt = (n: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);
const dir = path.resolve(argv.find((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--')) ?? 'universes/valmora');
const offline = flag('offline');
const actor = flag('attore');
const cap = Number(opt('tetto') ?? 0.3);

function readEnv(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of envFiles(opt('env'))) {
    try {
      for (const [k, v] of Object.entries(envValues(fs.readFileSync(f, 'utf8'), ['ANTHROPIC_API_KEY', 'ANTHROPIC_WORKSPACE_ID']))) out[k] ??= v;
    } catch {
      /* missing file */
    }
  }
  return out;
}

/** The forks the bench asks, in turn: what is missing or shut, and the options the kernel would leave. */
const FORKS: Array<{ reason: string; options: ForkOption[] }> = [
  { reason: 'missing:item.grano', options: ['buy', 'ask_neighbour', 'ask_wanderer', 'wait', 'give_up'] },
  { reason: 'blocked', options: ['wait', 'go_home', 'continue'] },
  { reason: 'missing:item.ciocco', options: ['ask_neighbour', 'wait', 'pray', 'give_up'] },
];

async function main(): Promise<void> {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const files: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = fs.readFileSync(path.join(dir, p), 'utf8');
  const up = prepareUniverse(files, bundledFiles).files;
  const cfg = JSON.parse(up['universe.json']);
  const knobs = Object.fromEntries(COEFFICIENT_KEYS.map((k) => [k, k === 'lives' ? 1 : 0]));
  up['universe.json'] = JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: knobs, coefficienti: undefined, actor: { ...(cfg.ai?.actor ?? {}), on: actor } } }, null, 2);
  const config = readConfig(up).config;
  const store: ChunkStore = {
    async load(key) {
      const t = await fs.promises.readFile(path.join(dir, 'maps', `${key.replace(/[:,]/g, '_')}.json`), 'utf8').catch(() => undefined);
      return t ? (JSON.parse(t) as ChunkRecord) : undefined;
    },
    async save() {},
    async clear() {},
  };

  const records: CallRecord[] = [];
  const sizes: Array<{ task: string; system: number; prompt: number }> = [];
  let gate: AnthropicGate | undefined;
  let models: AiModels;
  if (offline) models = new MockAiModels();
  else {
    const env = readEnv();
    if (!env.ANTHROPIC_API_KEY) {
      console.error(`nessuna ANTHROPIC_API_KEY in ${envFiles(opt('env')).join(', ')} (aggiungila al .env, o passa --env; --offline per provare senza)`);
      process.exit(1);
    }
    gate = new AnthropicGate({ ...anthropicSettings(env), dailyCap: cap + 0.7 });
    models = new AnthropicAiModels({ endpoint: 'anthropic:', fetchImpl: gate.direct(), textModel: config.ai.textModel, limits: { text: 40 } });
  }
  const inner = models.text.bind(models);
  models.text = (call: TextCall) => {
    sizes.push({ task: call.task, system: call.system?.length ?? 0, prompt: call.prompt.length });
    return inner(call);
  };

  const k = await Kernel.boot({ files: up, store: memoryStore(), ai: models, chunks: store });
  if (models instanceof AnthropicAiModels) {
    const log = models.onCall;
    models.onCall = (r) => {
      records.push(r);
      log?.(r);
    };
  }
  const sealed = (k.council as unknown as { readOnly?: () => string | undefined }).readOnly?.();
  if (sealed) throw new Error(`l'universo si legge soltanto: ${sealed}`);

  const lines: string[] = [];
  const say = (s: string) => {
    console.log(s);
    lines.push(s);
  };
  const spent = () => gate?.spentToday() ?? 0;
  const by = k.interpreter();
  const model = offline ? 'locali' : (models as AnthropicAiModels).modelOf({ model: by.model ?? config.ai.textModel });
  say(`# I bivi degli individui: la misura (T245h)\n`);
  say(`Data: ${new Date().toISOString().slice(0, 10)} · universo \`${path.basename(dir)}\` (una copia in memoria) · ${offline ? '**offline** (i modelli locali: niente speso)' : `via diretta ad Anthropic, \`${model}\``} · sceglie ${by.agent === 'actor' ? "l'Attore, dalla scheda" : 'il Narratore'} · tetto ${usd(cap)}\n`);

  const people = readPeople(k.files).people.filter((p) => p.species !== 'animal' && k.npc.speciesOf(p.kind) !== 'animal' && p.persona).slice(0, Number(opt('persone') ?? 6));
  say('| Individuo | Carattere | Bivio | Scelta | Battuta | Token (ingresso / dalla cache / risposta) | Costo |');
  say('|---|---|---|---|---|---|---|');
  for (const [i, p] of people.entries()) {
    if (spent() > cap) break;
    const f = FORKS[i % FORKS.length];
    const before = records.length;
    const r = await k.npc.decideFork(p.name, f.reason, f.options).catch((e: Error) => e);
    const mine = records.slice(before);
    const out = r instanceof Error ? `errore: ${r.message.slice(0, 80)}` : r ? `${r.choice} (${r.by})` : '—';
    const line = r instanceof Error || !r ? '' : (r.say ?? '');
    say(`| ${p.name} (${p.job}) | ${traitWords(p.traits) || 'dal seme'} | ${f.reason} | ${out} | ${line.replace(/\|/g, '/')} | ${mine.map((x) => `${x.task === 'npc.sheet' ? 'scheda ' : ''}${x.prompt} / ${x.cached} / ${x.output}`).join(', ') || '—'} | ${usd(mine.reduce((s, x) => s + (x.usd ?? 0), 0))} |`);
  }

  say(`\n## Per compito\n`);
  say('| Compito | Chiamate | Ingresso medio (token) | Dalla cache | Risposta media | Sistema / richiesta (caratteri) | Costo medio |');
  say('|---|---|---|---|---|---|---|');
  for (const task of ['npc.decide', 'npc.sheet']) {
    const rs = records.filter((r) => r.task === task);
    const ss = sizes.filter((s) => s.task === task);
    if (!ss.length) continue;
    const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);
    say(`| \`${task}\` | ${ss.length} | ${avg(rs.map((r) => r.prompt))} | ${avg(rs.map((r) => r.cached))} | ${avg(rs.map((r) => r.output + r.thoughts))} | ${avg(ss.map((s) => s.system))} / ${avg(ss.map((s) => s.prompt))} | ${usd(rs.length ? rs.reduce((s, r) => s + (r.usd ?? 0), 0) / rs.length : 0)} |`);
  }
  say(`\nIn tutto: ${records.length} chiamate pagate, ${usd(records.reduce((s, r) => s + (r.usd ?? 0), 0))}${gate ? `; il varco ha contato ${usd(spent())}` : ''}.`);
  const out = opt('scrivi') ?? `lab/banco/bivi/misura${actor ? '-attore' : ''}${offline ? '-offline' : ''}.md`;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, lines.join('\n') + '\n');
  console.log(`\nrapporto in ${out}`);
  process.exit(0);
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
