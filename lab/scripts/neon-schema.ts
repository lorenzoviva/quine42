// T577: Gemini 4 Neon through the API key with the game's schemas. The Sculptor writes text (its programs), so the bench of
// `scultore-gemini.ts` says nothing of the JSON: here four tasks of the Council that answer with a schema (`action.judge`, `craft.free`,
// `council.session`, `rune.invent`), through the kernel's own functions and the kernel's GeminiAiModels straight to Google, every call moved to
// Neon at the game's thinking (`low`). Each answer is kept as it came, with whether it parsed and had every required field, its seconds and
// its dollars at the bench's list of Neon (`listedNeon`, `NEON_LIST`). It stops past a cap (`--tetto`, 0.30 $ by default).
// The key is read from <root>/.env and sent only to Google; it is never printed nor written.
//
//   npx vite-node lab/scripts/neon-schema.ts -- [--root ../../..] [--ripeti 2] [--tetto 0.3] [--out lab/banco/taglie/modelli/neon-api/schema]

import fs from 'node:fs';
import path from 'node:path';
import { Kernel } from '../../src/kernel/kernel';
import { bundledFiles } from '../../src/kernel/bundle';
import { memoryStore } from '../../src/kernel/repo';
import type { AiModels, TextCall } from '../../src/kernel/ai/models';
import { callCost, UsageLog, usd, type CallRecord } from '../../src/kernel/ai/usage';
import { councilSession, inventRune, judgeAction, judgeCraft } from '../../src/kernel/agents/effects';
import { direct, readKey } from './gemini';
import { listedNeon } from './agy-cli';

const args = process.argv.slice(2).filter((a) => a !== '--');
const opt = (k: string) => (args.includes(`--${k}`) ? args[args.indexOf(`--${k}`) + 1] : undefined);
const MODEL = opt('modello') ?? 'gemini-4-neon';
const RIPETI = Number(opt('ripeti') ?? 2);
const TETTO = Number(opt('tetto') ?? 0.3);
const OUT = path.resolve(opt('out') ?? 'lab/banco/taglie/modelli/neon-api/schema');
const root = path.resolve(opt('root') ?? (fs.existsSync('.env') ? '.' : '../../..'));

interface Answer {
  task: string;
  giro: number;
  seconds: number;
  usd: number;
  prompt: number;
  cached: number;
  output: number;
  thoughts: number;
  /** Whether the text was JSON and had every field the schema requires. */
  json: boolean;
  required: string[];
  missing: string[];
  text: string;
  error?: string;
}

const usageLog = new UsageLog();
const answers: Answer[] = [];
let last: CallRecord | undefined;
const g = direct(MODEL, readKey(root), usageLog, { thinking: 'low', timeout: 600_000, max: 40 });
g.onCall = (r) => {
  last = listedNeon(r);
  usageLog.record(last);
};

/** Every call to Neon, kept with its answer; past the cap it throws. */
const forced: AiModels = {
  name: g.name,
  get usage() { return g.usage; },
  limits: g.limits,
  textModel: MODEL,
  async text(call: TextCall) {
    const spent = usageLog.total().usd;
    if (spent > TETTO) throw new Error(`tetto: ${usd(spent)} oltre ${usd(TETTO)}`);
    const required = (call.schema as { required?: string[] } | undefined)?.required ?? [];
    const t0 = Date.now();
    last = undefined;
    const base = { task: call.task, giro: giro, required };
    try {
      const text = await g.text({ ...call, model: MODEL, thinking: 'low' });
      let parsed: Record<string, unknown> | undefined;
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = undefined;
      }
      const missing = parsed ? required.filter((k) => parsed![k] === undefined) : required;
      answers.push({ ...base, seconds: Math.round((Date.now() - t0) / 1000), ...tokens(), json: !!parsed && !missing.length, missing, text });
      return text;
    } catch (e) {
      answers.push({ ...base, seconds: Math.round((Date.now() - t0) / 1000), ...tokens(), json: false, missing: required, text: '', error: (e as Error).message });
      throw e;
    }
  },
};
const tokens = () => ({ usd: last ? (callCost(last) ?? 0) : 0, prompt: last?.prompt ?? 0, cached: last?.cached ?? 0, output: last?.output ?? 0, thoughts: last?.thoughts ?? 0 });

let giro = 0;
const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: forced });
k.council.thinking = () => 'low';
const runes = [
  { token: 'ignis', name: 'Kenaz', glyph: 'ᚲ', element: 'fire', description: 'la fiaccola: brucia, scalda' },
  { token: 'aqua', name: 'Laguz', glyph: 'ᛚ', element: 'water', description: "l'acqua: scorre, spegne" },
];
const tasks: Array<[string, () => Promise<unknown>]> = [
  ['action.judge', () => judgeAction(k.council, {
    text: 'scuoto il melo per far cadere le mele', target: { name: 'melo', description: 'un melo carico di frutti maturi', tags: ['albero'], container: false, kind: 'entity' },
    carrying: ['bastone', 'pane'], holding: 'bastone', tile: 'erba', terrains: ['erba', 'terra', 'acqua'], summonable: ['mela', 'corvo'], loot: ['frutteto'], place: 'il frutteto della valle',
  })],
  ['craft.free', () => judgeCraft(k.council, 'una fionda', ['ramo biforcuto', 'striscia di cuoio', 'coltello'], ['fionda', 'arco', 'bastone'])],
  ['council.session', () => councilSession(k.council, 'Il viandante ha parlato con tre contadini, ha raccolto mele e cercato a lungo un modo di attraversare il fiume; MANCA: una barca.')],
  ['rune.invent', () => inventRune(k.council, runes, 'una sessione del Concilio ha chiesto una runa del vento')],
];
fs.mkdirSync(OUT, { recursive: true });
for (let i = 1; i <= RIPETI; i++) {
  giro = i;
  for (const [name, run] of tasks) {
    try {
      await run();
      const a = answers.at(-1)!;
      console.log(`giro ${i} ${name}: ${a.json ? 'JSON con ogni campo' : `NO (mancano ${a.missing.join(', ')})`} · ${a.seconds} s · ${usd(a.usd)} · cache ${a.cached}/${a.prompt}`);
    } catch (e) {
      console.log(`giro ${i} ${name}: errore ${(e as Error).message.slice(0, 200)}`);
    }
  }
}
const tot = usageLog.total();
const ok = answers.filter((a) => a.json).length;
console.log(`\n${ok} su ${answers.length} risposte JSON con ogni campo richiesto · ${usd(tot.usd)} · input ${tot.prompt} (in cache ${tot.cached}) · uscita ${tot.output} · ragionamento ${tot.thoughts}`);
fs.writeFileSync(path.join(OUT, 'risposte.json'), JSON.stringify({ model: MODEL, thinking: 'low', usd: Number(tot.usd.toFixed(4)), answers }, null, 1));
process.exit(0);
