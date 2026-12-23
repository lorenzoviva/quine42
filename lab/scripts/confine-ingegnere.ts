// T768 (docs/design/confine-kernel-universo.md § 7.3): what a request to the Engineer costs today and what it would cost as a loop of turns,
// from the prices of the project (`src/kernel/ai/prices.ts`), model by model. Read only: no call is made.
//
// Today (measured, where universes are given): the tokens of every call of the Forge in their `world/usage.json`. The loop (estimated): a
// stable head (the role, the principles, the Contract, the world's context) the cache serves from the second turn on, a conversation that
// grows at every turn (a file read, the reasons of the validator, the outcome of the bench), an answer a turn.
//
//   npx vite-node lab/scripts/confine-ingegnere.ts -- [<cartella di universi>] [--turni 8] [--testa 19000] [--cresce 3000] [--uscita 1500]

import fs from 'node:fs';
import path from 'node:path';
import { ANTHROPIC_PRICES, priceOf, usd } from '../../src/kernel/ai/prices';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const num = (n: string, d: number) => (argv.includes(`--${n}`) ? Number(argv[argv.indexOf(`--${n}`) + 1]) : d);
const dir = argv.find((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--'));

const TASKS = ['forge.concept', 'forge.physics', 'forge.code', 'forge.review', 'forge.fix', 'mechanic.design'];
let head = num('testa', 19_000);

if (dir) {
  type Row = { calls: number; prompt: number; cached: number; output: number; thoughts: number; usd: number };
  const sum = new Map<string, Row>();
  let universes = 0;
  for (const u of fs.readdirSync(path.resolve(dir), { withFileTypes: true })) {
    const f = path.join(path.resolve(dir), u.name, 'world', 'usage.json');
    if (!u.isDirectory() || !fs.existsSync(f)) continue;
    universes++;
    const days = (JSON.parse(fs.readFileSync(f, 'utf8')).days ?? {}) as Record<string, Record<string, Record<string, Row>>>;
    for (const day of Object.values(days))
      for (const [model, byTask] of Object.entries(day))
        for (const [task, r] of Object.entries(byTask)) {
          if (!TASKS.includes(task)) continue;
          const k = `${task}|${model}`;
          const t = sum.get(k) ?? { calls: 0, prompt: 0, cached: 0, output: 0, thoughts: 0, usd: 0 };
          for (const key of Object.keys(t) as Array<keyof Row>) t[key] += Number(r[key]) || 0;
          sum.set(k, t);
        }
  }
  console.log(`### Oggi: le chiamate della Fucina in ${universes} universi (\`world/usage.json\`)\n`);
  console.log('| Compito | Modello | Chiamate | Prompt | di cui dalla cache | Risposta | $ a chiamata |');
  console.log('|---|---|---:|---:|---:|---:|---:|');
  for (const [k, t] of [...sum].sort()) {
    const [task, model] = k.split('|');
    console.log(`| \`${task}\` | ${model} | ${t.calls} | ${Math.round((t.prompt + t.cached) / t.calls)} | ${Math.round(t.cached / t.calls)} | ${Math.round((t.output + t.thoughts) / t.calls)} | ${t.usd ? usd(t.usd / t.calls) : '—'} |`);
  }
  const code = [...sum].filter(([k]) => k.startsWith('forge.code|'));
  const calls = code.reduce((n, [, t]) => n + t.calls, 0);
  if (calls && !argv.includes('--testa')) head = Math.round(code.reduce((n, [, t]) => n + t.prompt + t.cached, 0) / calls / 1000) * 1000;
  console.log(`\nIl prompt di \`forge.code\`, in media ${head} token: la testa del ciclo qui sotto.\n`);
}

const turns = num('turni', 8), grows = num('cresce', 3000), out = num('uscita', 1500);
/** The models an Engineer's knob would offer: the cheap ones of today, the middle ones, the strong ones. */
const MODELS = ['gemini-3.1-flash-lite', 'claude-haiku-5-5', 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-4-hydrogen', 'claude-sonnet-5-5', 'gemini-4-neon', 'gemini-4-argon', 'claude-opus-5-6', 'claude-fable-5-2'];

console.log(`### Il ciclo a turni: ${turns} turni al più, una testa di ${head} token, ${grows} token in più a turno, ${out} di risposta a turno\n`);
console.log('| Modello | $ per milione: prompt / risposta / cache | Un turno solo (oggi) | Il ciclo intero | Il ciclo senza cache | Il ciclo che chiude al terzo turno |');
console.log('|---|---|---:|---:|---:|---:|');
for (const model of MODELS) {
  const p = priceOf(model);
  if (!p) continue;
  // A prompt written to the cache costs more on Anthropic's models (`ANTHROPIC_PRICES.write`); on Google's the implicit cache writes for nothing.
  const write = ANTHROPIC_PRICES[model]?.write ?? p.input;
  const loop = (n: number, cache: boolean): number => {
    let cost = 0;
    for (let t = 0; t < n; t++) {
      const before = t === 0 ? 0 : head + grows * (t - 1);
      const fresh = t === 0 ? head : grows;
      cost += cache ? (before * p.cached + fresh * write) / 1e6 : ((before + fresh) * p.input) / 1e6;
      cost += (out * p.output) / 1e6;
    }
    return cost;
  };
  console.log(`| ${model} | ${p.input} / ${p.output} / ${p.cached} | ${usd(loop(1, false))} | ${usd(loop(turns, true))} | ${usd(loop(turns, false))} | ${usd(loop(3, true))} |`);
}
console.log(`\nUn turno solo è la chiamata di oggi (\`forge.code\`: un prompt, una risposta). Il ciclo intero è il caso peggiore: ${turns} turni, tutti spesi.`);
