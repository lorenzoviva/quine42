// The paid trial of the direct route to Anthropic (T585, ADR-0291): a few calls through the game's own AnthropicAiModels and the server's own
// AnthropicGate, in this process, with the author's key (ANTHROPIC_API_KEY, read here only from the .env files, never printed nor written).
// Schemas on Haiku 5.5, Sonnet 5.5 and Opus 5.5, a call for a model of Google's answered by the Claude of its rank, a schema that goes in the
// prompt, a photograph to Sonnet (the Artist's), and two calls of Opus with the same long system in parts, the second read from the cache. Every
// call in the kernel's usage log with the dollars from its usage at Anthropic's list. It stops past a cap (`--tetto`, 0.50 $ by default);
// the gate holds a call's whole answer of its cap (Opus: 32 000 tokens, 0,64 $), so its own cap is a little above, and the trial's is the
// spending. The report in lab/banco/anthropic/prova.md (no key, no header).
//
//   npx vite-node lab/scripts/anthropic-prova.ts -- --offline            # a fake Anthropic: nothing spent, the plumbing checked
//   npx vite-node lab/scripts/anthropic-prova.ts -- [--env <file>] [--tetto 0.5] [--scrivi lab/banco/anthropic/prova.md]

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { AnthropicAiModels } from '../../src/kernel/ai/anthropic';
import { AnthropicGate, anthropicSettings } from '../../server/anthropicProxy';
import { parseJson, type Schema, type TextCall } from '../../src/kernel/ai/models';
import { UsageLog, tallyLine, type CallRecord } from '../../src/kernel/ai/usage';
import { usd } from '../../src/kernel/ai/prices';
import { envFiles, envValues } from '../../tools/abbonamenti/api';

const argv = process.argv.slice(2);
const flag = (n: string) => argv.includes(`--${n}`);
const opt = (n: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);
const OUT = 'lab/banco/anthropic';

/** The values of the .env files (the first that says each): the key never leaves this function's caller. */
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

/** A PNG of `size` pixels, white with a red square in the middle (as openrouter-prova.ts). */
function squarePng(size = 48): string {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (b: Buffer) => {
    let c = 0xffffffff;
    for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const rows: Buffer[] = [];
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 3);
    for (let x = 0; x < size; x++) {
      const inside = x >= size / 4 && x < (size * 3) / 4 && y >= size / 4 && y < (size * 3) / 4;
      row.set(inside ? [220, 30, 30] : [255, 255, 255], 1 + x * 3);
    }
    rows.push(row);
  }
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);
  return `data:image/png;base64,${png.toString('base64')}`;
}

const PLACE: Schema = {
  type: 'OBJECT',
  properties: {
    name: { type: 'STRING', description: 'nome del luogo, in italiano' },
    kind: { type: 'STRING', enum: ['bosco', 'villaggio', 'palude'] },
    things: { type: 'ARRAY', items: { type: 'OBJECT', properties: { id: { type: 'STRING' }, count: { type: 'INTEGER' } }, required: ['id', 'count'] } },
    note: { type: 'STRING', nullable: true },
  },
  required: ['name', 'kind', 'things'],
};
/** A schema with a free object: structured output would hold it to `{}`, so it goes in the prompt. */
const FREE: Schema = { type: 'OBJECT', properties: { name: { type: 'STRING' }, extra: { type: 'OBJECT' } }, required: ['name'] };
const PHOTO: Schema = { type: 'OBJECT', properties: { color: { type: 'STRING', enum: ['rosso', 'verde', 'blu', 'giallo'] }, shape: { type: 'STRING', description: 'la forma, in una parola' } }, required: ['color', 'shape'] };
const SYSTEM = 'Sei il Cartografo di un mondo di pastori. Rispondi solo con il JSON chiesto, in italiano.';
/** A long stable system, in two parts with their marks (the Sculptor's core and section): over the least the cache takes on Opus. */
const CORE = `You are the Sculptor of a world of shepherds. ${'Every model is a MarkovJunior program: a grid of voxels rewritten by rules, the palette of the style guide, the seed that changes the shape. '.repeat(120)}`;
const SECTION = `\n\n## Furniture\n${'A piece of furniture stands on its feet, with its back to the wall, at the size of its class. '.repeat(60)}`;

const TEXTS: Array<{ label: string; call: TextCall; check: (v: any) => boolean }> = [
  { label: 'Haiku 5.5, schema', call: { agent: 'cartographer', task: 'chunk.plan', model: 'claude-haiku-5-5', system: SYSTEM, prompt: 'Un luogo sulle colline con pecore e un pozzo: nome, tipo e da 2 a 4 cose con quante sono.', schema: PLACE, thinking: 'low' }, check: (v) => typeof v.name === 'string' && Array.isArray(v.things) },
  { label: 'Flash-Lite → Haiku 5.5, testo', call: { agent: 'narrator', task: 'npc.reply', model: 'gemini-3.1-flash-lite', system: 'Sei una pastora delle colline. Rispondi in una frase.', prompt: 'Il viandante chiede: «Dove posso trovare acqua?»', thinking: 'off' }, check: (v) => typeof v === 'string' && v.length > 3 },
  { label: 'Sonnet 5.5, schema nel prompt', call: { agent: 'narrator', task: 'prova.libero', model: 'claude-sonnet-5-5', system: SYSTEM, prompt: 'Un villaggio con un mulino: il nome e, in extra, due fatti a piacere.', schema: FREE, thinking: 'low' }, check: (v) => typeof v.name === 'string' },
  { label: 'Sonnet 5.5 (l’Artista), foto', call: { agent: 'artist', task: 'model.judge', model: 'claude-sonnet-5-5', system: 'Sei l’Artista: guardi una foto e dici cosa vedi.', prompt: 'Di che colore è la figura al centro, e che forma ha?', schema: PHOTO, images: [squarePng()], thinking: 'low' }, check: (v) => v.color === 'rosso' },
  { label: 'Opus 5.5, schema, sistema in parti (scrive la cache)', call: { agent: 'sculptor', task: 'chunk.plan', model: 'claude-opus-5-5', system: CORE + SECTION + '\n\nFocus: a well.', cacheBreaks: [CORE.length, CORE.length + SECTION.length], prompt: 'Un bosco di querce: nome, tipo e due cose.', schema: PLACE, thinking: 'low' }, check: (v) => typeof v.name === 'string' },
  { label: 'Opus 5.5, lo stesso sistema (legge la cache)', call: { agent: 'sculptor', task: 'chunk.plan', model: 'claude-opus-5-5', system: CORE + SECTION + '\n\nFocus: a fence.', cacheBreaks: [CORE.length, CORE.length + SECTION.length], prompt: 'Una palude con canne: nome, tipo e due cose.', schema: PLACE, thinking: 'low' }, check: (v) => v.kind === 'palude' },
];

/** Anthropic as the tests know it: a streamed message for every call, nothing spent. */
function offlineFetch(): typeof fetch {
  return (async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    const ev = (type: string, data: Record<string, unknown>) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
    const text = body.output_config?.format ? JSON.stringify(body.messages[0].content.some((p: any) => p.type === 'image') ? { color: 'rosso', shape: 'quadrato' } : { name: 'Prato', kind: 'palude', things: [{ id: 'pozzo', count: 1 }] }) : /JSON Schema/.test(JSON.stringify(body.messages)) ? '{"name":"Mulino","extra":{}}' : 'Al pozzo, oltre il prato.';
    const sse = ev('message_start', { message: { id: 'msg_offline', type: 'message', role: 'assistant', model: body.model, content: [], usage: { input_tokens: 300, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, output_tokens: 1 } } }) + ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }) + ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text } }) + ev('message_delta', { delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 60 } }) + ev('message_stop', {});
    return new Response(sse, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
  }) as unknown as typeof fetch;
}

async function main() {
  const offline = flag('offline');
  const env = offline ? { ANTHROPIC_API_KEY: 'sk-ant-finta' } : readEnv();
  if (!env.ANTHROPIC_API_KEY) {
    console.error(`nessuna ANTHROPIC_API_KEY in ${envFiles(opt('env')).join(', ')} (aggiungila al .env, o passa --env; --offline per provare senza)`);
    process.exit(1);
  }
  const cap = Number(opt('tetto') ?? 0.5);
  // The gate of the server, in this process: the key only there. Its cap holds a whole answer of Opus beside what was spent.
  const gate = new AnthropicGate({ ...anthropicSettings(env), dailyCap: cap + 0.7, ...(offline ? { fetchImpl: offlineFetch() } : {}) });
  const usageLog = new UsageLog();
  const records: CallRecord[] = [];
  const models = new AnthropicAiModels({ endpoint: 'anthropic:', fetchImpl: gate.direct(), textModel: 'claude-haiku-5-5', limits: { text: 20 } });
  models.onCall = (r) => {
    usageLog.record(r);
    records.push(r);
  };
  const lines: string[] = [];
  const say = (s: string) => {
    console.log(s);
    lines.push(s);
  };
  say(`# La prova della via diretta ad Anthropic (T585)\n\nData: ${new Date().toISOString().slice(0, 10)} · ${offline ? '**offline** (un Anthropic finto: niente speso)' : 'con la chiave dell’autore'} · tetto ${usd(cap)}\n`);
  say('| Chiamata | Modello | Esito | ms | Token (ingresso / dalla cache / risposta) | Costo dall’usage |');
  say('|---|---|---|---|---|---|');
  for (const t of TEXTS) {
    if (gate.spentToday() > cap) break;
    const before = records.length;
    const t0 = Date.now();
    let ok: string;
    try {
      const text = await models.text(t.call);
      const v = t.call.schema ? parseJson<any>(text) : text;
      ok = t.check(v) ? `sì: ${JSON.stringify(v).slice(0, 80).replace(/\|/g, '/')}` : `forma inattesa: ${JSON.stringify(v).slice(0, 80).replace(/\|/g, '/')}`;
    } catch (e) {
      ok = `errore: ${(e as Error).message.slice(0, 140).replace(/\|/g, '/')}`;
    }
    const ms = Date.now() - t0;
    for (const r of records.slice(before)) say(`| ${t.label} | \`${r.model}\` | ${ok} | ${ms} | ${r.prompt} / ${r.cached} / ${r.output} | ${r.usd === undefined ? 'non detto' : usd(r.usd)} |`);
    if (records.length === before) say(`| ${t.label} | — | ${ok} | ${ms} | — | — |`);
  }
  say(`\nIn tutto: ${tallyLine(usageLog.session)}; il varco ha contato ${usd(gate.spentToday())}.`);
  if (gate.spentToday() > cap) say(`\nFermata al tetto di ${usd(cap)}.`);
  const out = opt('scrivi') ?? `${OUT}/prova${offline ? '-offline' : ''}.md`;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, lines.join('\n') + '\n');
  console.log(`\nrapporto in ${out}`);
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
