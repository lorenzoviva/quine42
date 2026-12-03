// T245i: what the long lives of the people cost (`npc.life`, `npc.reflect`), measured with real calls on a copy of a universe on the disk, and
// what its people live in 90 days of the world. The universe is read into memory (its tracked files, the migrations and the seed as the browser
// takes them, its plans read and never written); the knobs are all at 0 but `lives` (1), the models are the game's own AnthropicAiModels
// through the server's own AnthropicGate in this process: the direct route to Anthropic (ADR-0291), with the author's key (ANTHROPIC_API_KEY,
// read only from the .env files, never printed nor written). The world is made older day by day (`Kernel.ageWorld`): the calendar decides the
// events with no call, the Narrator tells them; then some individuals with new lines of chronicle reflect. Every call with its tokens and the
// dollars of its usage; it stops past a cap.
//
//   npx vite-node lab/scripts/vite-npc.ts -- <universes/nome> [--giorni 90] [--riflessioni 4] [--env <file>] [--tetto 0.3] [--scrivi <md>]
//   npx vite-node lab/scripts/vite-npc.ts -- <universes/nome> --offline      # the local models: nothing spent, the plumbing checked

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
import { LIFE_FILE, readLife } from '../../src/kernel/npc/model';
import { Kernel } from '../../src/kernel/kernel';
import { readPeople } from '../../src/kernel/npc/model';
import { memoryStore, Repo } from '../../src/kernel/repo';
import { readConfig } from '../../src/kernel/universe';
import { prepareUniverse } from '../../src/kernel/universes';
import { envFiles, envValues } from '../../tools/abbonamenti/api';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (n: string) => argv.includes(`--${n}`);
const opt = (n: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);
const dir = path.resolve(argv.find((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--')) ?? 'universes/valmora');
const offline = flag('offline');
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

async function main(): Promise<void> {
  // The repository in memory keeps every commit whole and writes its history at each one: for a universe this size, months of births and
  // reflections overflow a string. Nothing of the bench is kept: the history is not written.
  (Repo.prototype as unknown as { persist: () => void }).persist = () => undefined;
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const files: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = fs.readFileSync(path.join(dir, p), 'utf8');
  const up = prepareUniverse(files, bundledFiles).files;
  const cfg = JSON.parse(up['universe.json']);
  const knobs = Object.fromEntries(COEFFICIENT_KEYS.map((k) => [k, k === 'lives' ? 1 : 0]));
  up['universe.json'] = JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: knobs, coefficienti: undefined, actor: { ...(cfg.ai?.actor ?? {}), on: false } } }, null, 2);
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
  const model = offline ? 'locali' : (models as AnthropicAiModels).modelOf({ model: config.ai.textModel });
  const days = Number(opt('giorni') ?? 90);
  say(`# Le vite lunghe: la misura (T245i)\n`);
  say(`Data: ${new Date().toISOString().slice(0, 10)} · universo \`${path.basename(dir)}\` (una copia in memoria) · ${offline ? '**offline** (i modelli locali: niente speso)' : `via diretta ad Anthropic, \`${model}\``} · \`lives\` 1 · ${days} giorni del mondo · tetto ${usd(cap)}\n`);
  const before = readPeople(k.files).people;
  say(`Individui nel registro: ${before.length} (${before.filter((p) => p.died === undefined).length} vivi).\n`);

  // The world made older: a day at a time, the tales of the Narrator awaited before the next (one at a time, as in the game).
  const waitTold = async (n: number) => {
    for (let i = 0; i < 600 && k.npc.lifeCounts().told + refusedTales() < n; i++) await new Promise((r) => setTimeout(r, 50));
  };
  const refusedTales = () => records.filter((r) => r.task === 'npc.life').length - k.npc.lifeCounts().told;
  let asked = 0;
  for (let d = 0; d < days; d++) {
    if (spent() > cap) break;
    const before = records.filter((r) => r.task === 'npc.life').length;
    k.ageWorld(1);
    asked = sizes.filter((s) => s.task === 'npc.life').length;
    if (asked > before) await waitTold(asked);
  }
  await new Promise((r) => setTimeout(r, 500));
  const life = readLife(k.files[LIFE_FILE]);
  const events = life?.events ?? [];
  const kinds = new Map<string, number>();
  for (const e of events) kinds.set(e.kind, (kinds.get(e.kind) ?? 0) + 1);
  say(`## Gli eventi (${events.length} in ${days} giorni)\n`);
  say([...kinds].map(([kind, n]) => `${kind} ${n}`).join(' · ') + '\n');
  say('| Giorno | Evento | Racconto del Narratore |');
  say('|---|---|---|');
  for (const e of events) say(`| ${e.day + 1} | ${e.text} | ${(e.tale ?? '—').replace(/\|/g, '/')} |`);

  // Reflections: who has three new lines, now, whatever the rhythm and the body (the bench asks them by name).
  say(`\n## Le riflessioni\n`);
  say('| Individuo | Righe nuove | Cosa è cambiato | Token (ingresso / dalla cache / risposta) | Costo |');
  say('|---|---|---|---|---|');
  const ready = readPeople(k.files).people.filter((p) => p.died === undefined && (p.chronicle?.length ?? 0) >= 3).slice(0, Number(opt('riflessioni') ?? 4));
  for (const p of ready) {
    if (spent() > cap) break;
    const n0 = records.length;
    const r = await k.npc.reflectNow(p.name).catch((e: Error) => e);
    const mine = records.slice(n0);
    say(`| ${p.name} (${p.job}) | ${p.chronicle?.length ?? 0} | ${r instanceof Error ? `errore: ${r.message.slice(0, 80)}` : r ? r.changes.join('; ').replace(/\|/g, '/') || 'niente' : 'rimandata'} | ${mine.map((x) => `${x.prompt} / ${x.cached} / ${x.output}`).join(', ') || '—'} | ${usd(mine.reduce((s, x) => s + (x.usd ?? 0), 0))} |`);
  }

  say(`\n## Per compito\n`);
  say('| Compito | Chiamate | Ingresso medio (token) | Dalla cache | Risposta media | Sistema / richiesta (caratteri) | Costo medio |');
  say('|---|---|---|---|---|---|---|');
  for (const task of ['npc.life', 'npc.reflect']) {
    const rs = records.filter((r) => r.task === task);
    const ss = sizes.filter((s) => s.task === task);
    if (!ss.length) continue;
    const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);
    say(`| \`${task}\` | ${ss.length} | ${avg(rs.map((r) => r.prompt))} | ${avg(rs.map((r) => r.cached))} | ${avg(rs.map((r) => r.output + r.thoughts))} | ${avg(ss.map((s) => s.system))} / ${avg(ss.map((s) => s.prompt))} | ${usd(rs.length ? rs.reduce((s, r) => s + (r.usd ?? 0), 0) / rs.length : 0)} |`);
  }
  const other = records.filter((r) => r.task !== 'npc.life' && r.task !== 'npc.reflect');
  say(`\nIn tutto: ${records.length} chiamate pagate${other.length ? ` (${other.length} d'altro: ${[...new Set(other.map((r) => r.task))].join(', ')})` : ''}, ${usd(records.reduce((s, r) => s + (r.usd ?? 0), 0))}${gate ? `; il varco ha contato ${usd(spent())}` : ''}.`);
  const out = opt('scrivi') ?? `lab/banco/vite/misura${offline ? '-offline' : ''}.md`;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, lines.join('\n') + '\n');
  console.log(`\nrapporto in ${out}`);
  process.exit(0);
}

main().catch((e) => {
  console.error((e as Error).stack ?? (e as Error).message);
  process.exit(1);
});
