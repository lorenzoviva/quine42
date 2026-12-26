// T245g: what the Narrator's trades and ventures cost, measured with real calls on a copy of a universe on the disk. The universe is read into
// memory (its tracked files, the migrations and the seed as the browser takes them, its plans read and never written); the knobs are all at 0 but
// `lives` (what is not the Narrator's goes to the local models), the models are the game's own AnthropicAiModels through the server's own
// AnthropicGate in this process: the direct route to Anthropic (ADR-0291), with the author's key (ANTHROPIC_API_KEY, read only from the .env
// files, never printed nor written). The Narrator writes the programs of some trades of its people that have none (`job.program`) and plans two
// ventures (`venture.plan`); every call with its tokens and the dollars of its usage. It stops past a cap (`--tetto`, 0.50 $ by default).
//
//   npx vite-node lab/scripts/mestieri-narratore.ts -- <universes/nome> [--mestieri 4] [--env <file>] [--tetto 0.5] [--modello <id>] [--scrivi <md>]
//   … --via coda      # the same models on the subscription's queue (T743), no key
//   npx vite-node lab/scripts/mestieri-narratore.ts -- <universes/nome> --offline      # the local models: nothing spent, the plumbing checked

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
import { COMUNE } from '../../src/kernel/cards';
import type { ChunkRecord, ChunkStore } from '../../src/kernel/chunks';
import { COEFFICIENT_KEYS } from '../../src/kernel/coefficients';
import { DeferredModels, deferredTable } from '../../src/kernel/deferred';
import { QueueAiModels } from '../../src/kernel/ai/subscription';
import { diskQueueFetch } from '../../server/subscriptionQueue';
import { serverPath } from '../../server/folders';
import { Kernel } from '../../src/kernel/kernel';
import { matchJob, normalTrade, readPeople } from '../../src/kernel/npc/model';
import { memoryStore } from '../../src/kernel/repo';
import { readConfig } from '../../src/kernel/universe';
import { prepareUniverse } from '../../src/kernel/universes';
import { envFiles, envValues } from '../../tools/abbonamenti/api';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (n: string) => argv.includes(`--${n}`);
const opt = (n: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);
const dir = path.resolve(argv.find((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--')) ?? 'universes/valmora');
const offline = flag('offline');
const cap = Number(opt('tetto') ?? 0.5);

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

async function main(): Promise<void> {
  // The copy: the tracked files in memory, the plans read from maps/ and never written.
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const files: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = fs.readFileSync(path.join(dir, p), 'utf8');
  const up = prepareUniverse(files, bundledFiles).files;
  const cfg = JSON.parse(up['universe.json']);
  const knobs = Object.fromEntries(COEFFICIENT_KEYS.map((k) => [k, k === 'lives' ? 1 : 0]));
  up['universe.json'] = JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: knobs, coefficienti: undefined } }, null, 2);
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
  // The subscription's queue (T743), served by `npm run abbonamento`: nothing on a key.
  else if (opt('via') === 'coda') models = new DeferredModels(deferredTable(undefined, 'claude'), { claude: new QueueAiModels({ provider: 'claude', fetchImpl: diskQueueFetch(serverPath(path.resolve('universes'), 'queue')), poll: 1000, timeout: 60 * 60_000, parallel: 2 }) });
  else {
    const env = readEnv();
    if (!env.ANTHROPIC_API_KEY) {
      console.error(`nessuna ANTHROPIC_API_KEY in ${envFiles(opt('env')).join(', ')} (aggiungila al .env, o passa --env; --offline per provare senza)`);
      process.exit(1);
    }
    gate = new AnthropicGate({ ...anthropicSettings(env), dailyCap: cap + 0.7 });
    const claude = new AnthropicAiModels({ endpoint: 'anthropic:', fetchImpl: gate.direct(), textModel: opt('modello') ?? config.ai.textModel, limits: { text: 40 } });
    models = claude;
  }
  // What each call weighs in characters: the stable part (the system) and the rest.
  const inner = models.text.bind(models);
  models.text = (call: TextCall) => {
    sizes.push({ task: call.task, system: call.system?.length ?? 0, prompt: call.prompt.length });
    return inner(call);
  };

  const k = await Kernel.boot({ files: up, store: memoryStore(), ai: models, chunks: store });
  // The kernel keeps its usage log on the models' `onCall`: the measure listens beside it.
  if (models instanceof AnthropicAiModels || models instanceof DeferredModels) {
    const log = models.onCall;
    models.onCall = (r) => {
      records.push(r);
      log?.(r);
    };
  }
  const sealed = (k.council as unknown as { readOnly?: () => string | undefined }).readOnly?.();
  if (sealed) throw new Error(`l'universo si legge soltanto: ${sealed}`);
  // The places around the wanderer, laid from their plans (what is not planned yet is planned by the local models: the knobs are at 0).
  for (let i = 0; i < 400 && ![...k.chunks.values()].some((c) => c.stage === 'planned'); i++) {
    k.tick(1 / 20);
    if (i % 20 === 0) await new Promise((r) => setTimeout(r, 20));
  }

  const lines: string[] = [];
  const say = (s: string) => {
    console.log(s);
    lines.push(s);
  };
  const spent = () => gate?.spentToday() ?? 0;
  say(`# Il Narratore scrive mestieri e imprese: la misura (T245g)\n`);
  say(`Data: ${new Date().toISOString().slice(0, 10)} · universo \`${path.basename(dir)}\` (una copia in memoria) · ${offline ? '**offline** (i modelli locali: niente speso)' : opt('via') === 'coda' ? '**dalla coda dell’abbonamento** (il modello della CLI)' : `via diretta ad Anthropic, \`${(models as AnthropicAiModels).modelOf({ model: config.ai.textModel })}\` per \`${config.ai.textModel}\``} · tetto ${usd(cap)}\n`);

  const programs = k.npc.jobPrograms();
  const trades = [...new Set(readPeople(k.files).people.map((p) => normalTrade(p.job ?? '')).filter((t) => t && !matchJob(t, programs)))].slice(0, Number(opt('mestieri') ?? 4));
  say(`## I mestieri (\`job.program\`)\n\nDei mestieri delle persone senza programma, i primi ${trades.length}.\n`);
  say('| Mestiere | Esito | Chiamate | Token (ingresso / dalla cache / risposta) | Costo |');
  say('|---|---|---|---|---|');
  for (const t of trades) {
    if (spent() > cap) break;
    const before = records.length;
    const calls = sizes.length;
    const got = await k.npc.writeJob(t).catch((e: Error) => e);
    const mine = records.slice(before);
    const outcome = got instanceof Error ? `errore: ${got.message.slice(0, 80)}` : got ? (got.names.includes(t) && !got.id.startsWith(t.split(' ')[0]) && programs.some((p) => p.id === got.id) ? `un altro nome di «${got.id}»` : `programma «${got.id}»`) : 'non entra';
    say(`| ${t} | ${outcome} | ${sizes.length - calls} | ${mine.map((r) => `${r.prompt} / ${r.cached} / ${r.output}`).join(', ') || '—'} | ${usd(mine.reduce((s, r) => s + (r.usd ?? 0), 0))} |`);
  }

  say(`\n## Le imprese (\`venture.plan\`)\n`);
  say('| Richiesta | Esito | Chiamate | Token (ingresso / dalla cache / risposta) | Costo |');
  say('|---|---|---|---|---|');
  const at = k.wandererAt(k.wanderer().id) ?? k.wandererCarpet();
  for (const ask of ['Il vecchio ponte sul torrente è crollato: la gente del posto ne costruisce uno nuovo.', 'Si prepara la festa del raccolto, in piazza, con tutto il paese.']) {
    if (spent() > cap) break;
    const before = records.length;
    const calls = sizes.length;
    const r = await k.npc.askVenture(ask, COMUNE, 'referente', { at });
    const mine = records.slice(before);
    say(`| ${ask} | ${r.ok ? `«${r.venture.title}» (${r.venture.type}, ${r.venture.phases.map((f) => f.name).join(' → ')}; squadra di ${r.venture.team.length})` : `no: ${r.reason.slice(0, 120)}`} | ${sizes.length - calls} | ${mine.map((x) => `${x.prompt} / ${x.cached} / ${x.output}`).join(', ') || '—'} | ${usd(mine.reduce((s, x) => s + (x.usd ?? 0), 0))} |`);
  }

  say(`\n## Per compito\n`);
  say('| Compito | Chiamate | Ingresso medio (token) | Dalla cache | Risposta media | Sistema / richiesta (caratteri) | Costo medio |');
  say('|---|---|---|---|---|---|---|');
  for (const task of ['job.program', 'venture.plan']) {
    const rs = records.filter((r) => r.task === task);
    const ss = sizes.filter((s) => s.task === task);
    const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);
    say(`| \`${task}\` | ${ss.length} | ${avg(rs.map((r) => r.prompt))} | ${avg(rs.map((r) => r.cached))} | ${avg(rs.map((r) => r.output + r.thoughts))} | ${avg(ss.map((s) => s.system))} / ${avg(ss.map((s) => s.prompt))} | ${usd(rs.length ? rs.reduce((s, r) => s + (r.usd ?? 0), 0) / rs.length : 0)} |`);
  }
  say(`\nIn tutto: ${records.length} chiamate pagate, ${usd(records.reduce((s, r) => s + (r.usd ?? 0), 0))}${gate ? `; il varco ha contato ${usd(spent())}` : ''}.`);
  const feed = k.feed().filter((e) => e.task === 'job.program' || e.task === 'venture.plan').map((e) => `- ${e.from}: ${e.text.replace(/\n/g, ' ').slice(0, 220)}`);
  say(`\n## Il registro\n\n${feed.join('\n') || '(niente)'}`);
  const out = opt('scrivi') ?? `lab/banco/mestieri-narratore/misura${offline ? '-offline' : ''}.md`;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, lines.join('\n') + '\n');
  console.log(`\nrapporto in ${out}`);
  process.exit(0);
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
