// T666 (ADR-0349): what the enrichment of the library costs, measured with real calls on a copy of a universe on the disk. The universe is read
// into memory (its tracked files, the migrations and the seed as the browser takes them, its plans read and never written); every knob is at 0 but
// the new places (`chunks`, the enrichment's rhythm), so the world asks nothing else by itself; the text model is Gemini's Flash-Lite, sent
// straight to Google with the author's key (GEMINI_API_KEY from the .env of the main checkout, never printed nor written). The director of the
// library asks, one content at a time and in its order, what the library lacks near the start; every call with its tokens and its dollars; it
// stops past a cap. Nothing reaches the universe on the disk.
//
//   npx vite-node lab/scripts/arricchimento.ts -- <universes/nome> [--root <checkout col .env>] [--contenuti 12] [--tetto 1] [--scrivi <md>]
//   npx vite-node lab/scripts/arricchimento.ts -- <universes/nome> --offline      # the local models: nothing spent, the plumbing checked

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { MockAiModels } from '../../src/kernel/ai/mock';
import type { AiModels, TextCall } from '../../src/kernel/ai/models';
import { usd } from '../../src/kernel/ai/prices';
import { callCost, UsageLog, type CallRecord } from '../../src/kernel/ai/usage';
import { bundledFiles } from '../../src/kernel/bundle';
import type { ChunkRecord, ChunkStore } from '../../src/kernel/chunks';
import { CALL_TOKENS, COEFFICIENT_KEYS } from '../../src/kernel/coefficients';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore, Repo } from '../../src/kernel/repo';
import { prepareUniverse } from '../../src/kernel/universes';
import { direct, readKey } from './gemini';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (n: string) => argv.includes(`--${n}`);
const opt = (n: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);
const dir = path.resolve(argv.find((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--')) ?? 'universes/neapolis');
const offline = flag('offline');
const cap = Number(opt('tetto') ?? 1);
const contents = Number(opt('contenuti') ?? 12);
const MODEL = 'gemini-3.1-flash-lite';

async function main(): Promise<void> {
  (Repo.prototype as unknown as { persist: () => void }).persist = () => undefined;
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const files: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) files[p] = fs.readFileSync(path.join(dir, p), 'utf8');
  const up = prepareUniverse(files, bundledFiles).files;
  const cfg = JSON.parse(up['universe.json']);
  const knobs = Object.fromEntries(COEFFICIENT_KEYS.map((k) => [k, k === 'chunks' ? 1 : 0]));
  up['universe.json'] = JSON.stringify({ ...cfg, ai: { ...cfg.ai, textModel: MODEL, coefficients: knobs, coefficienti: undefined, newContentsPerHour: 120, actor: { ...(cfg.ai?.actor ?? {}), on: false } } }, null, 2);
  const store: ChunkStore = {
    async load(key) {
      const t = await fs.promises.readFile(path.join(dir, 'maps', `${key.replace(/[:,]/g, '_')}.json`), 'utf8').catch(() => undefined);
      return t ? (JSON.parse(t) as ChunkRecord) : undefined;
    },
    async save() {},
    async clear() {},
  };
  const records: CallRecord[] = [];
  const sizes = new Map<string, { system: number; prompt: number; n: number }>();
  let models: AiModels;
  if (offline) {
    // The local models, said to be online (the director asks only with models): nothing spent.
    const local = new MockAiModels();
    Object.defineProperty(local, 'name', { value: 'prova' });
    // As if they were this world's own: over another world the kernel asks them nothing (ADR-0222).
    try {
      local.world = String(JSON.parse(up['world/bible.json'] ?? '{}').title ?? '') || undefined;
    } catch {
      local.world = undefined;
    }
    models = local;
  } else {
    const root = path.resolve(opt('root') ?? path.join(__dirname, '../../../../..'));
    models = direct(MODEL, readKey(root), new UsageLog(), { thinking: 'low', max: 200 });
  }
  // The size of every request, by task (characters), to read against the tokens of `CALL_TOKENS`.
  const text = models.text.bind(models);
  models.text = async (call: TextCall) => {
    const s = sizes.get(call.task) ?? { system: 0, prompt: 0, n: 0 };
    sizes.set(call.task, { system: s.system + (call.system?.length ?? 0), prompt: s.prompt + call.prompt.length, n: s.n + 1 });
    return text(call);
  };
  const k = await Kernel.boot({ files: up, store: memoryStore(), ai: models, chunks: store });
  const log = models.onCall;
  models.onCall = (r) => {
    records.push(r);
    log?.(r);
  };
  const spent = () => records.reduce((s, r) => s + (callCost(r) ?? 0), 0);
  const lines: string[] = [];
  const say = (l: string) => {
    lines.push(l);
    console.log(l);
  };
  say(`# L'arricchimento della libreria: una prova ${offline ? 'offline' : 'pagata'}\n`);
  say(`Data: ${new Date().toISOString().slice(0, 10)} · universo \`${path.basename(dir)}\` (una copia in memoria, niente scritto sul disco) · ${offline ? '**offline** (i modelli locali: niente speso)' : `Gemini diretto, \`${MODEL}\``} · manopola dei luoghi 1, le altre a 0 · al più ${contents} contenuti · tetto ${usd(cap)}\n`);
  say(`Le mancanze all'inizio, vicino al centro: ${k.enriching.deficits().map((d) => d.key).join(', ') || 'nessuna'}.\n`);
  say('| # | Mancanza | Scritto | Chiamate (compito: prompt / cache / risposta) | Dollari |');
  say('|---|---|---|---|---|');
  for (let i = 1; i <= contents; i++) {
    if (spent() > cap) break;
    const d = k.enriching.next();
    if (!d) break;
    const n0 = records.length;
    const ok = await k.enriching.make(d);
    const mine = records.slice(n0);
    say(`| ${i} | \`${d.key}\` | ${ok ? 'sì' : 'no'} | ${mine.map((r) => `${r.task}: ${r.prompt} / ${r.cached} / ${r.output + r.thoughts}`).join('; ') || '—'} | ${usd(mine.reduce((s, r) => s + (callCost(r) ?? 0), 0))} |`);
  }
  say('\n| Compito | Chiamate | Prompt medio | Cache media | Risposta media | Stima del censimento (prompt / risposta) | Dollari a chiamata |');
  say('|---|---|---|---|---|---|---|');
  const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);
  for (const task of [...new Set(records.map((r) => r.task))].sort()) {
    const rs = records.filter((r) => r.task === task);
    const est = CALL_TOKENS[task];
    say(`| \`${task}\` | ${rs.length} | ${avg(rs.map((r) => r.prompt))} | ${avg(rs.map((r) => r.cached))} | ${avg(rs.map((r) => r.output + r.thoughts))} | ${est ? `${est.prompt} / ${est.output}` : '—'} | ${usd(rs.reduce((s, r) => s + (callCost(r) ?? 0), 0) / rs.length)} |`);
  }
  say(`\nIn tutto: ${k.enriching.asked} contenuti chiesti, ${k.enriching.written} scritti, ${records.length} chiamate, ${usd(spent())}.`);
  const short = k.shortfalls.list().filter((s) => s.task.startsWith('library.'));
  if (short.length) say(`Mancanze nel registro: ${short.map((s) => `${s.task} (${s.outcome}: ${s.reason.slice(0, 120)})`).join('; ')}.`);
  for (const [task, s] of [...sizes].sort()) say(`- \`${task}\`: in media ${Math.round(s.system / s.n)} caratteri di sistema e ${Math.round(s.prompt / s.n)} di richiesta.`);
  const out = opt('scrivi');
  if (out) {
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    fs.writeFileSync(path.resolve(out), lines.join('\n') + '\n');
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
