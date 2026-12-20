// The paid trial of C10 (T732, docs/design/catena-delle-scale.md § 8.2; the cap the task's: 1 $ on the direct route to Anthropic): the
// Cartographer (Sonnet 5.5) writes the kinds of net of a world being born (`genesis.nets`, src/kernel/agents/nets.ts) in each of the three
// settings of the seed, within their premises (`world.nets`), from the theme of the setting; then one kind a land asks for (`library.net`,
// the streets) on a world that has only the high road. Every answer judged and proved as the game does it (`judgeNet`, `proveNet`); what
// does not hold goes back once. Every call with its tokens and its dollars.
//
//   npx vite-node lab/scripts/reti-genesi-prova.ts -- --offline          # local models only: the plumbing, nothing spent
//   npx vite-node lab/scripts/reti-genesi-prova.ts -- [--tetto 1] [--solo neapolis,aurora]
//
// → lab/catena/reti-genesi/{risposte/, misure.json}. The key is read from the .env (this worktree's or the main checkout's), only for the
// gate; never printed nor written.

import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { AnthropicAiModels } from '../../src/kernel/ai/anthropic';
import { AnthropicGate, anthropicSettings } from '../../server/anthropicProxy';
import { emptyUsage, type AiModels, type Limits, type TextCall } from '../../src/kernel/ai/models';
import { callCost, type CallRecord } from '../../src/kernel/ai/usage';
import { envFiles, envValues } from '../../tools/abbonamenti/api';
import { Council } from '../../src/kernel/agents/council';
import { LIBRARY_NET_TASK, NETS_GENESIS_TASK, writeNets } from '../../src/kernel/agents/nets';
import { netPremisesOf } from '../../src/kernel/netgenesis';
import { WORLD_THEMES } from '../../src/kernel/themes';
import { THEME_SETTINGS } from '../../src/kernel/complex';

const argv = process.argv.slice(2);
const flag = (n: string) => argv.includes(`--${n}`);
const opt = (n: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);
const offline = flag('offline');
const cap = Number(opt('tetto') ?? 1);
const only = opt('solo')?.split(',');
const OUT = path.resolve(opt('out') ?? `lab/catena/reti-genesi${offline ? '/offline' : ''}`);
const CARTOGRAPHER = 'claude-sonnet-5-5';
/** A whole answer held back before every call: the cap is never passed by the call that crosses it. */
const RESERVE = 0.1;
const TASKS = new Set([NETS_GENESIS_TASK, LIBRARY_NET_TASK]);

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

interface Logged {
  setting: string;
  task: string;
  model: string;
  prompt: number;
  cached: number;
  output: number;
  usd: number;
  ms: number;
  failed?: string;
}
const calls: Logged[] = [];
const spent = () => calls.reduce((s, c) => s + c.usd, 0);
let settingNow = '';

/** The trial's models: the Cartographer's kinds of net to Sonnet, everything else (the fourth wall's guard) to the local models. */
class TrialModels implements AiModels {
  readonly name: string;
  readonly modelsRoute = 'anthropic' as const;
  textModel = CARTOGRAPHER;
  limits: Limits = { text: 1000 } as Limits;
  onCall?: (r: CallRecord) => void;
  private local = new MockAiModels();
  private records: CallRecord[] = [];
  constructor(private paid: AiModels | undefined) {
    this.name = paid ? 'anthropic' : 'offline';
  }
  get usage() {
    return this.paid?.usage ?? emptyUsage();
  }
  async text(call: TextCall): Promise<string> {
    if (!this.paid || !TASKS.has(call.task)) return this.local.text(call);
    if (spent() + RESERVE > cap) throw new Error(`tetto della prova: spesi ${spent().toFixed(4)} $ di ${cap} $`);
    const before = this.records.length;
    const t0 = Date.now();
    try {
      const answer = await this.paid.text({ ...call, model: CARTOGRAPHER });
      const dir = path.join(OUT, 'risposte');
      fs.mkdirSync(dir, { recursive: true });
      const n = fs.readdirSync(dir).length + 1;
      fs.writeFileSync(path.join(dir, `${String(n).padStart(3, '0')}-${settingNow}-${call.task}.json`), JSON.stringify({ task: call.task, model: CARTOGRAPHER, prompt: call.prompt, answer }, null, 1) + '\n');
      return answer;
    } finally {
      for (const r of this.records.slice(before)) {
        calls.push({ setting: settingNow, task: r.task, model: r.model, prompt: r.prompt, cached: r.cached, output: r.output, usd: r.usd ?? callCost(r) ?? 0, ms: Date.now() - t0, ...(r.failed ? { failed: r.failed } : {}) });
        this.onCall?.(r);
      }
      const l = calls[calls.length - 1];
      if (l && this.records.length > before) console.log(`    · ${l.task} ${l.model}: ${l.prompt} → ${l.output} token, ${l.usd.toFixed(4)} $ (in tutto ${spent().toFixed(4)} $)`);
    }
  }
  record(r: CallRecord): void {
    this.records.push(r);
  }
}

function paidModels(): AiModels | undefined {
  if (offline) return undefined;
  const env = readEnv();
  if (!env.ANTHROPIC_API_KEY) {
    console.error(`nessuna ANTHROPIC_API_KEY in ${envFiles(opt('env')).join(', ')}`);
    process.exit(1);
  }
  const gate = new AnthropicGate({ ...anthropicSettings(env), dailyCap: cap + 0.3 });
  return new AnthropicAiModels({ endpoint: 'anthropic:', fetchImpl: gate.direct(), textModel: CARTOGRAPHER, limits: { text: 1000 } });
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const paid = paidModels();
  const models = new TrialModels(paid);
  if (paid) (paid as unknown as { onCall?: (r: CallRecord) => void }).onCall = (r) => models.record(r);
  const council = new Council(models, () => ({ files: bundledFiles, palette: {}, catalog: [] }));
  const results: unknown[] = [];
  for (const [themeId, setting] of Object.entries(THEME_SETTINGS)) {
    if (only && !only.includes(setting)) continue;
    settingNow = setting;
    const theme = WORLD_THEMES.find((t) => t.id === themeId)!;
    const premises = netPremisesOf(bundledFiles, setting);
    console.log(`${setting} (${themeId})`);
    const t0 = Date.now();
    const born = await writeNets(council, { task: NETS_GENESIS_TASK, premises, have: [], world: theme.text });
    console.log(`  Genesi: ${born.nets.map((n) => `${n.id} «${n.name}» (${String(n.net.route)}, ${JSON.stringify(n.net.section)})`).join('; ') || 'nessuna'}${born.refused.length ? `; scartati: ${born.refused.join(' | ')}` : ''} (${born.calls} chiamate, ${Date.now() - t0} ms)`);
    // A world with the high road only: the director asks for the streets of its towns.
    const road = born.nets.find((n) => n.net.route === 'wards') ?? premises.seed.find((n) => n.net.route === 'wards');
    let streets: Awaited<ReturnType<typeof writeNets>> | undefined;
    if (premises.routes.includes('grid') && road) {
      streets = await writeNets(council, { task: LIBRARY_NET_TASK, premises, have: [{ id: road.id, name: road.name }], world: theme.text, wish: 'the streets of the towns, on the borders of their districts', route: 'grid' });
      console.log(`  le vie: ${streets.nets.map((n) => `${n.id} «${n.name}» (${JSON.stringify(n.net.section)})`).join('; ') || 'nessuna'}${streets.refused.length ? `; scartati: ${streets.refused.join(' | ')}` : ''}`);
    }
    results.push({ setting, theme: themeId, genesis: born, streets });
  }
  const out = { offline, cap, spent: Number(spent().toFixed(4)), calls, results };
  fs.writeFileSync(path.join(OUT, 'misure.json'), JSON.stringify(out, null, 1) + '\n');
  console.log(`speso ${spent().toFixed(4)} $ in ${calls.length} chiamate pagate`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
