// What each attachment of the editor's assistant would cost (T521, docs/design/assistente-editor.md): for a few models of the seed, the
// attachments the author listed (the 3/4 photo, the four sides, the code whole and a part, the trace, the debugger's state, the voxels as
// text, a screenshot of the lab on a desk and on a phone), counted by the providers themselves: Gemini's countTokens and Anthropic's
// count_tokens, both free (no generation). The keys from the .env of --root; never printed. With --offline only the bytes and the estimate
// of the trace (`estimateTokens`), no network.
// npx vite-node lab/scripts/assistente-token.ts -- [--root H:/projects/rune] [--json lab/out/assistente-token.json] [--offline]

import fs from 'node:fs';
import path from 'node:path';
import { compileMjx, mjxIncludes, type MjxFiles } from '../../src/mj/model';
import { cartoonRender, render, sheet, type Picture } from '../../src/mj/photo';
import { pngDataUrl } from '../../src/mj/png';
import { runMjx } from '../../src/mj/run';
import { boxOf, classOf } from '../../src/mj/classes';
import { MjDebugger, type DebugState } from '../../src/mj/debug';
import { estimateTokens, traceText } from '../../src/mj/trace';
import { sectionHeights, viewsText } from '../../src/mj/views';
import { halved, VIEW_BYTES } from '../../src/kernel/agents/sculptor';
import { ANTHROPIC_API, ANTHROPIC_VERSION } from '../../src/kernel/ai/anthropic';

const argv = process.argv.slice(2);
const opt = (n: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);
const offline = argv.includes('--offline');
const root = path.resolve(opt('root') ?? '../../..');
const env = offline ? '' : fs.readFileSync(path.join(root, '.env'), 'utf8');
const keyOf = (name: string) => new RegExp(`^${name}\\s*=\\s*"?([^"\\r\\n]+)"?`, 'm').exec(env)?.[1]?.trim();
const geminiKey = keyOf('GEMINI_API_KEY');
const anthropicKey = keyOf('ANTHROPIC_API_KEY');
const workspace = keyOf('ANTHROPIC_WORKSPACE_ID');

const DIR = 'universe/models';
const seedFiles = (xml: string): MjxFiles => mjxIncludes(xml, (f) => (fs.existsSync(`${DIR}/${f}`) ? fs.readFileSync(`${DIR}/${f}`, 'utf8') : undefined));
const SAMPLES = ['barile', 'person', 'quercia', 'struttura-fucina'];
const GEMINI = ['gemini-3.8-flash', 'gemini-3.1-flash-lite'];
const CLAUDE = ['claude-sonnet-5-5', 'claude-haiku-5-5'];

/** An attachment: text, or an image as a data URL. */
type Attachment = { kind: string; text: string } | { kind: string; image: string; w: number; h: number };

/** The photo as the Artist gets it: drawn at the size it is looked at, halved until it is under the gate's share. */
const fit = (pic: Picture): { url: string; pic: Picture } => {
  for (let url = pngDataUrl(pic); ; url = pngDataUrl(pic)) {
    if (url.length <= VIEW_BYTES || pic.w < 64 || pic.h < 64) return { url, pic };
    pic = halved(pic);
  }
};
const photo = (pics: (px: number) => Picture[], most = 1024): { url: string; pic: Picture } => {
  const w = pics(1).reduce((s, v) => s + v.w + 4, 4);
  const px = Math.max(2, Math.min(6, Math.floor(most / w)));
  return fit(sheet(pics(px), 1, 4 * px, [112, 150, 84]));
};

/** A screenshot of the lab of the given size: the tokens of an image depend on its size alone; its bytes are not those of a real one. */
const screen = (w: number, h: number): string => {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const x = i % w, y = (i / w) | 0;
    // Lines of «code» on the left, a field on the right: something that compresses as a page does, more or less.
    const code = x < w * 0.45 && y % 18 < 12 && (x * 7 + y * 3) % 11 < 6;
    const c = code ? 40 : x < w * 0.45 ? 250 : 120 + ((x ^ y) & 31);
    data.set([c, c, code ? 60 : c, 255], i * 4);
  }
  return pngDataUrl({ w, h, data });
};

/** The debugger's state with what a model needs: the nodes that ran, without the empty fields. */
const compact = (s: DebugState) => ({
  step: s.step,
  over: s.over,
  current: s.current,
  chain: s.chain,
  last: s.last,
  nodes: s.nodes.map((n) => ({ id: n.id, line: n.line, name: n.name, ...(n.runs ? { runs: n.runs, cells: n.cells, first: n.first, last: n.last, changes: n.changes, ...(n.fired ? { fired: n.fired } : {}), ...(n.limit ? { limit: n.limit, count: n.count } : {}) } : {}) })),
});

function attachments(id: string): { attachments: Attachment[]; size: number[]; steps: number } {
  const xml = fs.readFileSync(`${DIR}/${id}.xml`, 'utf8');
  const cls = classOf((JSON.parse(fs.readFileSync(`${DIR}/index.json`, 'utf8')) as Record<string, { class: string }>)[id].class)!;
  const size = boxOf(cls);
  const files = seedFiles(xml);
  const model = compileMjx(xml, { size, files, sources: true });
  const res = runMjx(model, 1, { deadline: 30_000 });
  const pal = model.program.palette;
  const g = res.grid;
  const one = photo((px) => [render(g, pal, 0, cartoonRender(px))]);
  const four = photo((px) => [0, 1, 2, 3].map((v) => render(g, pal, v, cartoonRender(px))));
  const small = photo((px) => [render(g, pal, 0, cartoonRender(px))], 384);
  // The debugger a few steps in, and at the end; the part of the code: the node of the step.
  const dbg = new MjDebugger(model, 1, { size, files });
  dbg.advance({ kind: 'step', n: 20 });
  const early = dbg.state();
  const node = early.nodes.find((n) => n.id === early.current) ?? early.nodes[1];
  const lines = xml.split('\n');
  const part = lines.slice(Math.max(0, node.line - 1), node.end).join('\n');
  dbg.advance({ kind: 'step', n: Number.MAX_SAFE_INTEGER });
  const end = dbg.state();
  const matches = node ? dbg.matches(node.id) : undefined;
  const voxels = viewsText(g, pal, 'Seed 1', { width: 64, sections: sectionHeights(g) });
  const list: Attachment[] = [
    { kind: 'foto 3/4 (larga fino a 1024 px)', image: one.url, w: one.pic.w, h: one.pic.h },
    { kind: 'foto 3/4 (larga fino a 384 px)', image: small.url, w: small.pic.w, h: small.pic.h },
    { kind: 'quattro lati (come all\'Artista)', image: four.url, w: four.pic.w, h: four.pic.h },
    { kind: 'codice intero', text: xml },
    { kind: `codice: il nodo #${node.id} (righe ${node.line}-${node.end})`, text: part },
    { kind: 'traccia per nodo (testo)', text: traceText(model, 1, { forma: 'nodes' }) },
    { kind: 'traccia con le differenze (testo)', text: traceText(model, 1, { forma: 'diffs' }) },
    { kind: 'stato del debugger al passo 20 (JSON)', text: JSON.stringify(early) },
    { kind: 'stato del debugger al passo 20 (ridotto)', text: JSON.stringify(compact(early)) },
    { kind: 'stato del debugger alla fine (JSON)', text: JSON.stringify(end) },
    { kind: 'stato del debugger alla fine (ridotto)', text: JSON.stringify(compact(end)) },
    ...(matches ? [{ kind: `corrispondenze del nodo #${node.id} (JSON)`, text: JSON.stringify(matches) }] : []),
    { kind: 'voxel in testo (pianta, alzati, sezioni)', text: voxels },
  ];
  return { attachments: list, size: [g.X, g.Y, g.Z], steps: end.step };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Gemini's count; for an image, at a media resolution if asked (the default is the high one). */
async function gemini(model: string, a: Attachment, resolution?: 'MEDIA_RESOLUTION_LOW' | 'MEDIA_RESOLUTION_MEDIUM'): Promise<number | string> {
  if (!geminiKey) return 'senza chiave';
  const part = 'text' in a ? { text: a.text } : { inlineData: { mimeType: 'image/png', data: a.image.split(',')[1] } };
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:countTokens`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': geminiKey },
    body: JSON.stringify({ generateContentRequest: { model: `models/${model}`, contents: [{ role: 'user', parts: [part] }], ...(resolution ? { generationConfig: { mediaResolution: resolution } } : {}) } }),
  });
  const j = (await res.json().catch(() => ({}))) as { totalTokens?: number };
  return res.ok && typeof j.totalTokens === 'number' ? j.totalTokens : `errore ${res.status}`;
}

/** Anthropic's count of one user message: the attachment alone, less the count of an empty message (what the envelope costs). */
async function claude(model: string, a: Attachment | undefined): Promise<number | string> {
  if (!anthropicKey) return 'senza chiave';
  const content = !a ? [{ type: 'text', text: '.' }] : 'text' in a ? [{ type: 'text', text: a.text }] : [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: a.image.split(',')[1] } }];
  for (let tries = 0; tries < 4; tries++) {
    const res = await fetch(`${ANTHROPIC_API}/v1/messages/count_tokens`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': anthropicKey, 'anthropic-version': ANTHROPIC_VERSION, ...(workspace ? { 'anthropic-workspace-id': workspace } : {}) },
      body: JSON.stringify({ model, messages: [{ role: 'user', content }] }),
    });
    if (res.status === 429) {
      await sleep(2000 * (tries + 1));
      continue;
    }
    const j = (await res.json().catch(() => ({}))) as { input_tokens?: number };
    return res.ok && typeof j.input_tokens === 'number' ? j.input_tokens : `errore ${res.status}`;
  }
  return 'errore 429';
}

async function main(): Promise<void> {
  const out: Record<string, unknown> = { date: new Date().toISOString().slice(0, 10), gemini: GEMINI, claude: CLAUDE, models: {} };
  const envelope: Record<string, number | string> = {};
  if (!offline) for (const m of CLAUDE) envelope[m] = await claude(m, undefined);
  out.envelope = envelope;
  const rows: string[] = [`| modello | allegato | byte | stima | ${GEMINI.join(' | ')} | ${GEMINI[0]} media | ${GEMINI[0]} bassa | ${CLAUDE.join(' | ')} |`, `|---|---|---:|---:|${GEMINI.map(() => '---:').join('|')}|---:|---:|${CLAUDE.map(() => '---:').join('|')}|`];
  const shots: Attachment[] = [
    { kind: 'screenshot, scrivania 1280×800', image: screen(1280, 800), w: 1280, h: 800 },
    { kind: 'screenshot, scrivania 1920×1080', image: screen(1920, 1080), w: 1920, h: 1080 },
    { kind: 'screenshot, telefono 1170×2532 (390×844 a 3×)', image: screen(1170, 2532), w: 1170, h: 2532 },
    { kind: 'screenshot, telefono ridotto 585×1266', image: screen(585, 1266), w: 585, h: 1266 },
  ];
  const groups: Array<[string, Attachment[], Record<string, unknown>]> = [];
  for (const id of SAMPLES) {
    const a = attachments(id);
    groups.push([id, a.attachments, { size: a.size, steps: a.steps }]);
  }
  groups.push(['(schermo)', shots, {}]);
  // The Sculptor's prompt, as the assistant could take it: the core of the role and the sections of two trades (T468).
  const prompts: Attachment[] = ['sculptor.md', 'sculptor/joiner.md', 'sculptor/architect.md'].map((f) => ({ kind: `prompts/agents/${f}`, text: fs.readFileSync(`universe/prompts/agents/${f}`, 'utf8') }));
  groups.push(['(prompt)', prompts, {}]);
  for (const [id, list, info] of groups) {
    const measured: Array<Record<string, unknown>> = [];
    for (const a of list) {
      const bytes = 'text' in a ? Buffer.byteLength(a.text) : Math.round((a.image.length - a.image.indexOf(',') - 1) * 0.75);
      const est = 'text' in a ? estimateTokens(a.text) : undefined;
      const g: Record<string, number | string> = {};
      const c: Record<string, number | string> = {};
      if (!offline) {
        for (const m of GEMINI) g[m] = await gemini(m, a);
        if ('image' in a) {
          g.medium = await gemini(GEMINI[0], a, 'MEDIA_RESOLUTION_MEDIUM');
          g.low = await gemini(GEMINI[0], a, 'MEDIA_RESOLUTION_LOW');
        }
        for (const m of CLAUDE) {
          const n = await claude(m, a);
          c[m] = typeof n === 'number' && typeof envelope[m] === 'number' ? n - (envelope[m] as number) + 1 : n;
        }
      }
      measured.push({ kind: a.kind, bytes, ...(est !== undefined ? { estimate: est } : {}), ...('w' in a ? { w: a.w, h: a.h } : {}), gemini: g, claude: c });
      const dims = 'w' in a ? ` ${a.w}×${a.h}` : '';
      rows.push(`| ${id} | ${a.kind}${dims} | ${bytes} | ${est ?? '—'} | ${GEMINI.map((m) => g[m] ?? '—').join(' | ')} | ${g.medium ?? '—'} | ${g.low ?? '—'} | ${CLAUDE.map((m) => c[m] ?? '—').join(' | ')} |`);
    }
    (out.models as Record<string, unknown>)[id] = { ...info, attachments: measured };
  }
  console.log(rows.join('\n'));
  const file = opt('json');
  if (file) {
    fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
    fs.writeFileSync(path.resolve(file), JSON.stringify(out, null, 1));
    console.log(`scritto ${file}`);
  }
}

void main();
