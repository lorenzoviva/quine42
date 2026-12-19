// The paid trial of C6 (T728, docs/design/catena-delle-scale.md § 8.2; the cap the task's: 1 $ on the direct route to Anthropic): the
// Architect (Opus 5.5) writes the plan of a typology a region asks for (`typology.plan`, src/kernel/agents/plans.ts) in each of the three
// settings of the seed, on the seed's module of complexes. The forms and the palette of the typology come from the local models (free: those
// of the typology of the module most like it), so only the plan is paid; `writeTypology` runs as the game runs it, the plan proved by
// `provePlan` on the sheets of the module's massings, and what does not hold goes back once. Every call with its tokens and its dollars.
//
//   npx vite-node lab/scripts/catena-architetto-prova.ts -- --offline          # local models only: the plumbing, nothing spent
//   npx vite-node lab/scripts/catena-architetto-prova.ts -- [--tetto 1] [--solo neapolis,aurora]
//
// → lab/catena/architetto/{risposte/, misure.json}. The key is read from the .env (this worktree's or the main checkout's), only for the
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
import { writeTypology, type TypologyWish } from '../../src/kernel/agents/quarters';
import { PLAN_GUIDE_PATH, PLAN_TASK } from '../../src/kernel/agents/plans';
import { complexModules, moduleFiles } from '../../src/kernel/complex';
import { complexPlan } from '../../src/kernel/planproof';

const argv = process.argv.slice(2);
const flag = (n: string) => argv.includes(`--${n}`);
const opt = (n: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);
const offline = flag('offline');
const cap = Number(opt('tetto') ?? 1);
const only = opt('solo')?.split(',');
const OUT = path.resolve(opt('out') ?? `lab/catena/architetto${offline ? '/offline' : ''}`);
const ARCHITECT = 'claude-opus-5-5';
/** A whole answer of Opus held back before every call: the cap is never passed by the call that crosses it. */
const RESERVE = 0.2;

/** What a region of each setting asks for: a kind of building whose inside the module has not. */
const WISHES: Record<string, Omit<TypologyWish, 'weight'>> = {
  neapolis: { name: 'palazzo con gli studi medici', use: 'dwelling', massing: 'lot', look: 'un palazzo d’intonaco chiaro: a terra l’androne e i bassi, al primo piano gli studi dei medici con la sala d’attesa e l’ambulatorio, sopra le case' },
  aurora: { name: 'casa del tessitore', use: 'dwelling', massing: 'lot', look: 'una casa a graticcio dove a terra c’è il telaio del tessitore e la stanza dei filati, sopra le camere della famiglia' },
  steampunk: { name: 'casa dell’orologiaio', use: 'dwelling', massing: 'lot', look: 'una casa stretta di mattoni col laboratorio dell’orologiaio a terra, il banco e la stanza degli ingranaggi, sopra la casa' },
};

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
  thoughts: number;
  usd: number;
  ms: number;
  failed?: string;
}
const calls: Logged[] = [];
const spent = () => calls.reduce((s, c) => s + c.usd, 0);
let settingNow = '';

/** The trial's models: the Architect's plan to Opus, everything else to the local models. */
class TrialModels implements AiModels {
  readonly name: string;
  readonly modelsRoute = 'anthropic' as const;
  textModel = ARCHITECT;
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
    if (!this.paid || call.task !== PLAN_TASK) return this.local.text(call);
    if (spent() + RESERVE > cap) throw new Error(`tetto della prova: spesi ${spent().toFixed(4)} $ di ${cap} $`);
    const before = this.records.length;
    const t0 = Date.now();
    try {
      const answer = await this.paid.text({ ...call, model: ARCHITECT, thinking: call.thinking ?? 'low' });
      const dir = path.join(OUT, 'risposte');
      fs.mkdirSync(dir, { recursive: true });
      const n = fs.readdirSync(dir).length + 1;
      fs.writeFileSync(path.join(dir, `${String(n).padStart(3, '0')}-${settingNow}-${call.task}.json`), JSON.stringify({ task: call.task, model: ARCHITECT, prompt: call.prompt, answer }, null, 1) + '\n');
      return answer;
    } finally {
      for (const r of this.records.slice(before)) {
        calls.push({ setting: settingNow, task: r.task, model: r.model, prompt: r.prompt, cached: r.cached, output: r.output, thoughts: r.thoughts, usd: r.usd ?? callCost(r) ?? 0, ms: Date.now() - t0, ...(r.failed ? { failed: r.failed } : {}) });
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
  const gate = new AnthropicGate({ ...anthropicSettings(env), dailyCap: cap + 0.5 });
  return new AnthropicAiModels({ endpoint: 'anthropic:', fetchImpl: gate.direct(), textModel: ARCHITECT, limits: { text: 1000 } });
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const paid = paidModels();
  const models = new TrialModels(paid);
  if (paid) (paid as unknown as { onCall?: (r: CallRecord) => void }).onCall = (r) => models.record(r);
  const council = new Council(models, () => ({ files: bundledFiles, palette: {}, catalog: [] }));
  const results: unknown[] = [];
  for (const mod of complexModules(bundledFiles)) {
    if (only && !only.includes(mod.setting)) continue;
    settingNow = mod.setting;
    const wish = WISHES[mod.setting];
    if (!wish) continue;
    console.log(`${mod.setting}: «${wish.name}»`);
    const files = moduleFiles(bundledFiles, mod.dir);
    const t0 = Date.now();
    const t = await writeTypology(council, { mod, files, wish: { ...wish, weight: 1 }, style: '', planGuide: bundledFiles[PLAN_GUIDE_PATH] });
    if (!t) {
      console.log('  la tipologia non regge');
      results.push({ setting: mod.setting, wish, typology: null });
      continue;
    }
    // The typology in its module with what it brought, its complexes planned on the module's lots at a few seeds: rule 10 on the plan.
    const grown = { ...mod, typologies: [...mod.typologies, t.typology], units: [...(mod.units ?? []), ...t.units], plans: [...(mod.plans ?? []), ...t.plans] };
    const grownFiles = { ...files, ...Object.fromEntries(Object.entries(t.files).map(([p, x]) => [mod.dir + p, x])) };
    const lot = grown.massings.find((m) => m.ground === 'lot' && !m.body)!;
    const checks = [1, 2, 3].map((seed) => {
      const p = complexPlan(grown, grownFiles, lot.name, seed);
      return { seed, units: p.plan.units.length, typed: p.plan.units.filter((u) => t.units.some((x) => x.id === u.type)).length, check: p.check };
    });
    console.log(`  piano ${JSON.stringify(t.typology.plan)}; unità nuove ${t.units.map((u) => `${u.id} (${u.unit}: ${u.name})`).join(', ') || 'nessuna'}; piani nuovi ${t.plans.map((p) => p.name).join(', ') || 'nessuno'} (${Date.now() - t0} ms)`);
    results.push({ setting: mod.setting, wish, typology: t.typology, units: t.units, plans: t.plans, files: t.files, calls: t.calls, checks });
  }
  const out = { offline, cap, spent: Number(spent().toFixed(4)), calls, results };
  fs.writeFileSync(path.join(OUT, 'misure.json'), JSON.stringify(out, null, 1) + '\n');
  console.log(`speso ${spent().toFixed(4)} $ in ${calls.length} chiamate pagate`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
