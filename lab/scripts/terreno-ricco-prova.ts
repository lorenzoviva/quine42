// The paid trial of the rich ground (T553, C9 of docs/design/terreno-ricco.md): the Genesis of a new world and the repair of the terrains of a
// universe of before (`--rigenera terreno`, ADR-0296) with the real Cartographer and Landscaper on Gemini, the key from the main checkout's .env
// (never printed), every call in a usage log of its own with a ceiling in dollars over all the runs (the usage log is read again before every step).
// The universes are those of `universes/` of this checkout: copies, never the author's.
//
//   npx vite-node lab/scripts/terreno-ricco-prova.ts -- genesi <nome> [--tema western] [--luoghi 9] [--tetto-usd 1.5]
//       the Genesis (Narrator, Artist, Cartographer, Physicist…) and the places around the centre, then the repair of its terrains: the covers
//       and the arms the Genesis asked for, sculpted by the Landscaper (no other model: the trees, the people, the structures stay generic)
//   npx vite-node lab/scripts/terreno-ricco-prova.ts -- ripara <nome> [--modelli 8] [--tetto-usd 1.5]
//       the repair of the terrains of a universe that is there
//   --offline: the same with the local models, to try a run before it spends
//   npx vite-node lab/scripts/terreno-ricco-prova.ts -- conto
//       what the usage log says, by universe, model and task
//
// The usage log: lab/out/terreno-ricco/registro.json (one UsageLog per universe) and lab/out/terreno-ricco/<nome>.log (what each run said).

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { generateUniverse, regenerateUniverse } from '../../tools/generazione/genera';
import { GeminiAiModels } from '../../src/kernel/ai/gemini';
import type { AiModels, Limits, TextCall } from '../../src/kernel/ai/models';
import type { CallRecord } from '../../src/kernel/ai/usage';
import { UsageLog } from '../../src/kernel/ai/usage';
import { WORLD_THEMES } from '../../src/kernel/themes';
import { readKey } from './gemini';
import { MockAiModels } from '../../src/kernel/ai/mock';

const OUT = path.resolve('lab/out/terreno-ricco');
const USAGE_LOG = path.join(OUT, 'registro.json');
const DEFAULT_CAP = 1.5;

const args = process.argv.slice(2).filter((a) => a !== '--');
const [cmd, name] = args;
const opt = (k: string, d?: string) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : d;
};

/** The main checkout, where the .env is (a worktree has none). */
function mainCheckout(): string {
  const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim();
  return path.dirname(common);
}

/** The usage logs of every universe of the trial, kept on disk. */
function readUsageLogs(): Record<string, UsageLog> {
  const out: Record<string, UsageLog> = {};
  try {
    const raw = JSON.parse(fs.readFileSync(USAGE_LOG, 'utf8')) as Record<string, string>;
    for (const [u, json] of Object.entries(raw)) (out[u] = new UsageLog()).load(json);
  } catch {
    /* none yet */
  }
  return out;
}
const writeUsageLogs = (l: Record<string, UsageLog>) => fs.writeFileSync(USAGE_LOG, JSON.stringify(Object.fromEntries(Object.entries(l).map(([u, x]) => [u, x.toJson()])), null, 1) + '\n');
const totalUsd = (l: Record<string, UsageLog>) => Object.values(l).reduce((s, x) => s + x.total().usd, 0);

/** Gemini straight to Google, every call written to this universe's usage log before the kernel's own listener hears it. */
class TrialModels implements AiModels {
  readonly name = 'gemini';
  private inner: AiModels;
  private listener?: (r: CallRecord) => void;
  constructor(key: string | undefined, record: (r: CallRecord) => void) {
    this.inner = key === undefined ? new MockAiModels() : new GeminiAiModels({
      endpoint: 'https://generativelanguage.googleapis.com/v1beta',
      textModel: 'gemini-3.1-flash-lite',
      limits: { text: 600 },
      thinking: 'low',
      timeout: 240_000,
      fetchImpl: (url, init) => fetch(url, { ...init, headers: { ...(init?.headers as Record<string, string>), 'x-goog-api-key': key } }),
    });
    this.inner.onCall = (r) => {
      record(r);
      this.listener?.(r);
    };
  }
  get usage() {
    return this.inner.usage;
  }
  get limits(): Limits {
    return this.inner.limits;
  }
  set limits(l: Limits) {
    this.inner.limits = l;
  }
  get onCall() {
    return this.listener;
  }
  set onCall(f: ((r: CallRecord) => void) | undefined) {
    this.listener = f;
  }
  text(call: TextCall): Promise<string> {
    return this.inner.text(call);
  }
}

function report(l: Record<string, UsageLog>): string {
  const lines: string[] = [];
  for (const [u, log] of Object.entries(l)) {
    const t = log.total();
    lines.push(`## ${u}: ${t.calls} chiamate, ${t.usd.toFixed(4)} $ (${t.prompt} token in ingresso, ${t.cached} dalla cache, ${t.output} in uscita)`);
    const byTask = new Map<string, { calls: number; usd: number }>();
    for (const day of Object.keys(JSON.parse(log.toJson()).days ?? {}))
      for (const r of log.tasks(day)) {
        const k = `${r.model} ${r.task}`;
        const was = byTask.get(k) ?? { calls: 0, usd: 0 };
        byTask.set(k, { calls: was.calls + r.tally.calls, usd: was.usd + r.tally.usd });
      }
    for (const [k, v] of [...byTask].sort((a, b) => b[1].usd - a[1].usd)) lines.push(`- ${k}: ${v.calls} × , ${v.usd.toFixed(4)} $`);
  }
  lines.push(`\nin tutto ${totalUsd(l).toFixed(4)} $`);
  return lines.join('\n');
}

async function main(): Promise<void> {
  fs.mkdirSync(OUT, { recursive: true });
  const usageLogs = readUsageLogs();
  if (cmd === 'conto') {
    console.log(report(usageLogs));
    return;
  }
  if ((cmd !== 'genesi' && cmd !== 'ripara') || !name) {
    console.error('uso: terreno-ricco-prova.ts genesi <nome> [--tema western] [--luoghi 9] | ripara <nome> [--modelli 8] | conto   [--tetto-usd 1.5]');
    process.exit(2);
  }
  const cap = Number(opt('--tetto-usd', String(DEFAULT_CAP)));
  const usageLog = (usageLogs[name] ??= new UsageLog());
  // --offline: the local models, to try the run on a copy before it spends (nothing in the usage log costs).
  const key = args.includes('--offline') ? undefined : readKey(mainCheckout());
  const models = new TrialModels(key, (r) => {
    usageLog.record(r);
    writeUsageLogs(usageLogs);
  });
  // The ceiling as the deferred generation reads it: the percentage of the dollars of the trial spent over all its runs.
  const weekly = async () => ({ usato: (100 * totalUsd(usageLogs)) / cap, reset: 'prova T553' });
  const logFile = path.join(OUT, `${name}.log`);
  const log = (l: string) => {
    console.log(l);
    fs.appendFileSync(logFile, l + '\n');
  };
  let stop = false;
  process.on('SIGINT', () => {
    if (stop) process.exit(130);
    stop = true;
  });
  const dir = path.resolve('universes');
  const common = { name, dir, queue: models, weekly, tetto: 100, interrupted: () => stop, log, modello: 'claude-opus-5-5' };
  log(`\n# ${new Date().toISOString()} ${cmd} ${name}: speso finora ${totalUsd(usageLogs).toFixed(4)} $ di ${cap} $`);
  if (cmd === 'genesi') {
    const theme = WORLD_THEMES.find((t) => t.id === opt('--tema', 'western'));
    if (!theme) throw new Error(`tema: ${WORLD_THEMES.map((t) => t.id).join(', ')}`);
    const g = await generateUniverse({ ...common, theme: theme.text, luoghi: Number(opt('--luoghi', '9')), modelli: 0, brani: 0 });
    log(`genesi: ${g.esito}${g.motivo ? `: ${g.motivo}` : ''} — ${g.fatti.length} passi`);
    if (g.esito !== 'finito') return void log(report(usageLogs));
  }
  const m = opt('--modelli');
  const r = await regenerateUniverse({ ...common, mode: 'terreno', ...(m !== undefined ? { modelli: Number(m) } : {}) });
  log(`riparazione dei terreni: ${r.esito}${r.motivo ? `: ${r.motivo}` : ''} — ${r.fatti.length} passi`);
  log(report(usageLogs));
}

void main().then(
  () => process.exit(0),
  (e) => {
    console.error((e as Error).message);
    process.exit(1);
  },
);
