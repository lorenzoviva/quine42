// The bench of the open-weight models (T369, README.md here). Every call goes the way of the game: OpenRouterAiModels → OpenRouterGate.direct() →
// CompatibleEndpoint, the compatible endpoint of who hosts, here pointed at OpenRouter with the id of an open model (OpenRouter speaks OpenAI's
// format as vLLM and Ollama do). What the bench adds, only in its own fetch: the routing of OpenRouter that a self-hosted vLLM gives by itself
// (`require_parameters`: the JSON Schema held by the decoding), the cost OpenRouter said, the time, the ceiling in dollars.
//
// Two kinds of case. The calls of the Council with a schema (captured offline, cattura.ts) are asked again and the answer judged as the game
// reads it: it parses (`parseJson`), keeps the schema (types, required, enums), passes the fourth wall (`metaBreak`), is in the language of the
// world. The Sculptor is not replayed: each concept goes through the game's own `sculpt` (and `sculptAction`), with its corrections and its checks,
// every program call to the open model; a concept is held when `sculpt` gives back a program.

import fs from 'node:fs';
import path from 'node:path';
import { Kernel } from '../../../src/kernel/kernel';
import { bundledFiles } from '../../../src/kernel/bundle';
import { memoryStore } from '../../../src/kernel/repo';
import { MockAiModels } from '../../../src/kernel/ai/mock';
import { parseJson, type AiModels, type Schema, type TextCall } from '../../../src/kernel/ai/models';
import { OpenRouterAiModels } from '../../../src/kernel/ai/openrouter';
import { metaBreak } from '../../../src/kernel/fourthwall';
import { apiErrors } from '../../../src/kernel/validator';
import { DEFAULT_SCULPTORS, sculpt, sculptAction, type SculptRequest, type SculptorAiModels } from '../../../src/kernel/agents/sculptor';
import { CompatibleEndpoint } from '../../../server/compatibleModels';
import { OpenRouterGate } from '../../../server/openrouterProxy';
import type { Case } from './cattura';

export const OPENROUTER_V1 = 'https://openrouter.ai/api/v1';
export const LEDGER = 'lab/banco/aperti/consumi.jsonl';

/** One line of the ledger: a request that reached OpenRouter, with what it cost. */
export interface LedgerLine {
  run: string;
  model: string;
  route: string;
  /** The case: `json` (a replayed call) or `scultore` (a concept through `sculpt`). */
  kind: 'json' | 'scultore';
  key: string;
  status: number;
  usd: number;
  prompt: number;
  output: number;
  ms: number;
}

/** What the bench says of one case on one model. */
export interface Verdict {
  run: string;
  model: string;
  route: string;
  kind: 'json' | 'scultore';
  key: string;
  /** Held: what the game would take. */
  ok: boolean;
  /** Why not, in short; or what it took (the calls of a sculpting). */
  why?: string;
  json?: boolean;
  schema?: string[];
  fourthWall?: string;
  english?: boolean;
  calls?: number;
  ms: number;
}

/** The dollars the whole ledger has spent: the ceiling is on every run together, as the bench of Jev's. */
export function spent(file = LEDGER): number {
  if (!fs.existsSync(file)) return 0;
  return fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .filter(Boolean)
    .reduce((s, l) => s + (Number(JSON.parse(l).usd) || 0), 0);
}

/** The errors of a value against the Council's schema (Gemini's style): types, required properties, enums, nullable. */
export function schemaErrors(s: Schema | undefined, v: unknown, at = '$'): string[] {
  if (!s) return [];
  if (v === null || v === undefined) return s.nullable ? [] : [`${at}: manca`];
  const out: string[] = [];
  switch (s.type) {
    case 'OBJECT': {
      if (typeof v !== 'object' || Array.isArray(v)) return [`${at}: non è un oggetto`];
      const o = v as Record<string, unknown>;
      for (const k of s.required ?? []) if (o[k] === undefined || o[k] === null) out.push(`${at}.${k}: manca`);
      for (const [k, sub] of Object.entries(s.properties ?? {})) if (o[k] !== undefined && o[k] !== null) out.push(...schemaErrors(sub, o[k], `${at}.${k}`));
      break;
    }
    case 'ARRAY':
      if (!Array.isArray(v)) return [`${at}: non è un elenco`];
      v.forEach((x, i) => out.push(...schemaErrors(s.items, x, `${at}[${i}]`)));
      break;
    case 'STRING':
      if (typeof v !== 'string') return [`${at}: non è un testo`];
      if (s.enum && !s.enum.includes(v)) out.push(`${at}: «${v.slice(0, 30)}» fuori dall’elenco`);
      break;
    case 'INTEGER':
      if (typeof v !== 'number' || !Number.isInteger(v)) return [`${at}: non è un intero`];
      break;
    case 'NUMBER':
      if (typeof v !== 'number' || !Number.isFinite(v)) return [`${at}: non è un numero`];
      break;
    case 'BOOLEAN':
      if (typeof v !== 'boolean') return [`${at}: non è un sì o no`];
      break;
  }
  return out;
}

/** The texts of an answer longer than a few words: what the world reads. */
function texts(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') {
    if (v.trim().split(/\s+/).length >= 6) out.push(v);
  } else if (Array.isArray(v)) v.forEach((x) => texts(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => texts(x, out));
  return out;
}

const IT = /\b(il|lo|la|gli|le|di|che|non|una|per|con|del|della|sono|nel|alla)\b/gi;
const EN = /\b(the|and|of|to|is|with|that|are|for|this|you|your|from)\b/gi;

/** Whether the texts of the world are written in English rather than in the world's Italian. */
export function inEnglish(all: string[]): boolean {
  const s = all.join(' ');
  const it = s.match(IT)?.length ?? 0;
  const en = s.match(EN)?.length ?? 0;
  return en > 8 && en > it;
}

/**
 * The tasks of the corona, where the Council speaks openly of programs and of the studio (rule 8: the transcended are part of it), and the code:
 * no fourth wall, no language of the world.
 */
export const OUT_OF_WORLD = new Set(['agent.chat', 'referente.coordinate', 'forge.code']);

/** The judgement of a replayed answer, as the game reads it. */
export function judgeJson(c: Pick<Case, 'schema' | 'task'>, answer: string): Omit<Verdict, 'run' | 'model' | 'route' | 'kind' | 'key' | 'ms'> {
  let v: unknown;
  try {
    v = parseJson(answer);
  } catch {
    return { ok: false, json: false, why: 'non è JSON' };
  }
  const schema = schemaErrors(c.schema, v).slice(0, 6);
  // The Engineer's Lua: only the API the validator knows (`apiErrors`, as the Forge checks it before loading it).
  if (c.task === 'forge.code' && v && typeof v === 'object' && typeof (v as { logic?: unknown }).logic === 'string') schema.push(...apiErrors((v as { logic: string }).logic).slice(0, 3));
  const world = !OUT_OF_WORLD.has(c.task);
  const all = texts(v);
  const fourthWall = world ? all.map((t) => metaBreak(t)).find(Boolean) : undefined;
  // The prompts of the Council are English, the world Italian: what the world reads must be Italian. The program parts are no text of the world.
  const english = world && inEnglish(all.filter((t) => !/[<>{}=]/.test(t)));
  const ok = !schema.length && !fourthWall && !english;
  return { ok, json: true, ...(schema.length ? { schema } : {}), ...(fourthWall ? { fourthWall } : {}), ...(english ? { english } : {}), ...(ok ? {} : { why: schema[0] ?? (fourthWall ? `quarta parete: ${fourthWall}` : 'in inglese') }) };
}

export interface BenchOptions {
  run: string;
  /** OpenRouter's id of the open model, as the endpoint would know it. */
  model: string;
  key: string;
  /** Dollars on the whole ledger, this run included: past it every request throws. */
  cap: number;
  out: string;
  timeout?: number;
  log?: (s: string) => void;
}

/** The fetch the compatible endpoint uses in the bench: OpenRouter with the routing of a self-hosted vLLM, every request in the ledger. */
function benchFetch(o: BenchOptions, kind: 'json' | 'scultore', key: () => string, route: () => string): typeof fetch {
  return (async (url: string, init: RequestInit) => {
    if (spent() >= o.cap) throw new Error(`tetto del banco raggiunto (${o.cap} $)`);
    const body = JSON.parse(String(init.body));
    body.provider = { require_parameters: true, data_collection: 'deny' };
    const t0 = Date.now();
    const r = await fetch(url, { ...init, headers: { ...(init.headers as Record<string, string>), 'X-Title': 'QUINE42 banco T369' }, body: JSON.stringify(body) });
    const text = await r.text();
    let j: any = {};
    try {
      j = JSON.parse(text);
    } catch {
      /* the endpoint says it */
    }
    const line: LedgerLine = { run: o.run, model: o.model, route: route(), kind, key: key(), status: r.status, usd: Number(j?.usage?.cost) || 0, prompt: Number(j?.usage?.prompt_tokens) || 0, output: Number(j?.usage?.completion_tokens) || 0, ms: Date.now() - t0 };
    fs.appendFileSync(LEDGER, JSON.stringify(line) + '\n');
    return new Response(text, { status: r.status, headers: { 'Content-Type': 'application/json' } });
  }) as unknown as typeof fetch;
}

/** The models of the game, through the gate, to the compatible endpoint: OpenRouter with the open model. */
function modelsFor(o: BenchOptions, fetchImpl: typeof fetch): OpenRouterAiModels {
  const endpoint = new CompatibleEndpoint({ base: OPENROUTER_V1, model: o.model, key: o.key, tasks: 'all', price: { input: 0, output: 0 } }, fetchImpl);
  const gate = new OpenRouterGate({ compatible: endpoint, callPace: { burst: 1000, perSecond: 100 } });
  return new OpenRouterAiModels({ endpoint: 'openrouter:', textModel: 'gemini-3.1-flash-lite', limits: { text: 10_000 }, fetchImpl: gate.direct(), timeout: (o.timeout ?? 300) * 1000, thinking: 'off' });
}

const save = (o: BenchOptions, name: string, text: string) => {
  const dir = path.join(o.out, o.run, o.model.replace(/[/:]/g, '_'));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), text);
};

/** The replayed calls of one model, a few at a time. */
export async function runJson(o: BenchOptions, cases: Array<Case & { key: string }>): Promise<Verdict[]> {
  const out: Verdict[] = [];
  let next = 0;
  const worker = async () => {
    for (let i = next++; i < cases.length; i = next++) {
      const c = cases[i];
      const ai = modelsFor(o, benchFetch(o, 'json', () => c.key, () => c.route));
      const t0 = Date.now();
      let v: Verdict;
      try {
        const answer = await ai.text({ agent: c.agent, task: c.task, system: c.system, prompt: c.prompt, ...(c.schema ? { schema: c.schema } : {}), ...(c.temperature !== undefined ? { temperature: c.temperature } : {}), ...(c.specialty ? { specialty: c.specialty } : {}) });
        save(o, `${c.key}.txt`, answer);
        v = { run: o.run, model: o.model, route: c.route, kind: 'json', key: c.key, ...judgeJson(c, answer), ms: Date.now() - t0 };
      } catch (e) {
        v = { run: o.run, model: o.model, route: c.route, kind: 'json', key: c.key, ok: false, why: `errore: ${(e as Error).message.slice(0, 160)}`, ms: Date.now() - t0 };
      }
      o.log?.(`${o.model} ${c.key}: ${v.ok ? 'ok' : `no (${v.why})`} ${Math.round(v.ms / 1000)} s`);
      out.push(v);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return out;
}

/** A concept of the Sculptor: a thing of a trade, or an action on a thing of the seed. */
export interface Concept {
  key: string;
  req?: SculptRequest;
  action?: { model: string; name: string; cls: string; action: string; label: string; text: string; change: string };
}

/**
 * The calls of the Sculptor to the open model, every other one (the Artist's judgement with photos, if asked) to the local models: the game's
 * own `sculpt`, one program per concept (no second program, no revision, no judgement: what the open model writes, checked by the kernel).
 */
class SculptorOnly implements AiModels {
  readonly name = 'banco';
  readonly usage;
  limits = { text: 10_000 };
  route = 'model.sculpt';
  calls = 0;
  constructor(
    private open: OpenRouterAiModels,
    private local = new MockAiModels(),
  ) {
    this.usage = open.usage;
  }
  async text(call: TextCall): Promise<string> {
    if (call.task !== 'model.sculpt' && call.task !== 'model.action') return this.local.text(call);
    this.route = call.specialty ? `${call.task}:${call.specialty}` : call.task;
    this.calls++;
    return this.open.text(call);
  }
}

/** Every Sculptor's model the open one: the kernel asks by rank, the gate answers with the endpoint's. */
const ALL_OPEN: SculptorAiModels = { ...DEFAULT_SCULPTORS, simple: 'gemini-3.1-flash-lite', figure: 'gemini-3.1-flash-lite', structure: 'gemini-3.1-flash-lite', important: 'gemini-3.1-flash-lite' };

export async function runSculptor(o: BenchOptions, concepts: Concept[]): Promise<Verdict[]> {
  const out: Verdict[] = [];
  let next = 0;
  const worker = async () => {
    for (let i = next++; i < concepts.length; i = next++) {
      const c = concepts[i];
      let ai: SculptorOnly | undefined;
      const open = modelsFor(o, benchFetch(o, 'scultore', () => c.key, () => ai?.route ?? 'model.sculpt'));
      ai = new SculptorOnly(open);
      const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai });
      const feed: string[] = [];
      k.council.onFeed = (e) => feed.push(`[${e.from}] ${e.kind}: ${e.text}`);
      const t0 = Date.now();
      let xml: string | undefined;
      let why: string | undefined;
      try {
        if (c.req) xml = (await sculpt(k.council, c.req, ALL_OPEN, { semplici: 1, revisione: false, giudizio: false }))?.xml;
        else {
          const a = c.action!;
          const base = k.council.files[`models/${a.model}.xml`];
          if (!base) throw new Error(`il seme non ha models/${a.model}.xml`);
          xml = (await sculptAction(k.council, { nome: a.name, xml: base, classe: a.cls, azione: a.action, etichetta: a.label, testo: a.text, cambia: a.change }, ALL_OPEN.simple))?.xml;
        }
      } catch (e) {
        why = `errore: ${(e as Error).message.slice(0, 160)}`;
      }
      if (xml) save(o, `${c.key}.xml`, xml);
      save(o, `${c.key}.registro.txt`, feed.join('\n') + '\n');
      const refused = feed.filter((l) => /scarta|rifiut|non valid|errore/i.test(l)).pop();
      const v: Verdict = { run: o.run, model: o.model, route: ai.route, kind: 'scultore', key: c.key, ok: !!xml, calls: ai.calls, ...(xml ? {} : { why: why ?? refused?.slice(0, 200) ?? 'nessun programma' }), ms: Date.now() - t0 };
      o.log?.(`${o.model} ${c.key}: ${v.ok ? 'ok' : `no (${v.why})`} in ${v.calls} chiamate, ${Math.round(v.ms / 1000)} s`);
      out.push(v);
    }
  };
  await Promise.all([worker(), worker()]);
  return out;
}
