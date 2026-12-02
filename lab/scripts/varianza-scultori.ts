// T571 (A1-14 of docs/design/markov-allineamento.md § 8, D/T539 question 1, answer A): the paid trial of the Sculptors before and after T535-T536.
// The bench of T473 (`scultore-specialita.ts`, the same path: `one`, `Traccia`, `measure`) with two other arms that differ only in the
// Sculptor's prompt:
//   - `prima`: the seed's prompt with T535 taken out (`lab/banco/varianza-scultori/prima/`: `sculptor.md`, `sculptor/architect.md`,
//     `sculptor/landscaper.md` as today with the diff of e6da702e reversed, so the arms of T549 stay) and without the examples of mxgmn of
//     T536 (`prompts/agents/sculptor/mxgmn/` removed: `originalExamples` gives nothing);
//   - `dopo`: the seed of today (kernel 0.12: the seeds of the instances mixed, T570).
// Everything else is the same: the kernel of today with its checks (the warning of the variance of T537 too), the seed's world, the plan of
// the game; the Sculptor and the Artist on Opus 5.5 through the queue of the subscriptions paid with Anthropic's API credits (ADR-0262), as
// the regeneration of the models runs them (ADR-0216): each call one request in the bench's queue (`<out>/coda/<braccio>/`), served at
// once by `serveOne` with the key of the `.env` of the main checkout only in the child of the CLI, never printed; the queue's usage log beside
// it (`spesa-api-claude.json`). The queue of the generator is not touched: its usage log is only read, with --coda-gioco.
//
// The concepts are of the classes that must vary (ADR-0282): a chestnut, a blackberry bush, a boulder (the landscaper), the shepherd's hut
// (the mason), the border keep at Large with a cellar (the architect). Each program of the Sculptor that passes is measured: how much its
// seeds differ (the median of `fillDistance` over the pairs, the «forma» of T537 and T539) at six seeds of the game (`instanceSeed(1…6)`,
// what the game runs instances with since 0.12) and at six far seeds (T539's `--sparsi`), whether the kernel warned (T537), the constructs
// that draw at random; the program kept also as T473 measured it, its photos at the game's seeds 1 and 2.
//
//   npx vite-node lab/scripts/scultore-gemini.ts -- --specialita --a1-14 [--giro giro1] [--solo castagno,…] [--tetto 5] [--margine 0.35] [--offline] [--out lab/banco/varianza-scultori]
//   npx vite-node lab/scripts/scultore-gemini.ts -- --specialita --a1-14 --cli-cmd "node <abs>/lab/scripts/claude-finta.mjs <abs>/p.xml <abs>/log.jsonl" --chiave-finta --out lab/out/a1-14
//   npx vite-node lab/scripts/scultore-gemini.ts -- --specialita --a1-14 --misura [--giro giro1]   # no call: the measures and the photos again
//   npx vite-node lab/scripts/scultore-gemini.ts -- --specialita --a1-14 --tabella [--coda-gioco <universes/.queue>]  # no call: <out>/tabella.md
//
// --tetto is in dollars on the whole register of <out> (every esito.json in it, at Anthropic's list as the queue's usage log prices each run):
// a concept does not start if what the same concept cost before (or a guess) does not fit, a call does not start past `tetto - margine`.

import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../src/kernel/bundle';
import type { FileMap } from '../../src/kernel/types';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { usd } from '../../src/kernel/ai/usage';
import { DEFAULT_SCULPTORS, extractXml, hasCore, originalExamples, SPECIALTY_NAMES, type SculptorAiModels } from '../../src/kernel/agents/sculptor';
import { structureModel } from '../../src/kernel/modeldirector';
import { instanceSeed } from '../../src/kernel/rng';
import { classOf, type AssetClass } from '../../src/mj/classes';
import { runMjx } from '../../src/mj/run';
import { fillDistance } from '../../src/mj/views';
import { sheet, type Picture } from '../../src/mj/photo';
import { apiSettings, dollars, readLedger, spentIn, type ApiSettings } from '../../tools/abbonamenti/api';
import { ClaudeQueueAiModels } from './claude-cli';
import { png } from './png';
import {
  BRACCI,
  compiled,
  esitiIn,
  measure,
  one,
  register,
  type Braccio,
  type Chiamata,
  type Concetto,
  type EsitoS7,
  type Options,
  type Prova,
} from './scultore-specialita';

export const OUT = 'lab/banco/varianza-scultori';
/** The Sculptor's prompt files of before T535 (today's with e6da702e reversed), and where they go in the universe. */
export const PRIMA_DIR = 'lab/banco/varianza-scultori/prima';
export const PRIMA_FILES = ['sculptor.md', 'sculptor/architect.md', 'sculptor/landscaper.md'] as const;
/** The examples of mxgmn (T536): out of the arm of before. */
export const MXGMN = 'prompts/agents/sculptor/mxgmn/';
export const OPUS = 'claude-opus-5-5';

/** The files of an arm: the seed's; in `prima` the three prompts of before T535 and no example of mxgmn. */
export function armFilesA114(b: Braccio, seed: FileMap = bundledFiles, dir = PRIMA_DIR): FileMap {
  if (b === 'dopo') return seed;
  const out: FileMap = {};
  for (const [k, v] of Object.entries(seed)) if (!k.startsWith(MXGMN)) out[k] = v;
  for (const f of PRIMA_FILES) out[`prompts/agents/${f}`] = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r\n/g, '\n');
  return out;
}

/** The concepts (D/T539 question 1), of the classes that must vary, in the order of the trades; the words of T473 where it had them. */
export const CONCETTI_A114: Concetto[] = [
  { key: 'castagno', req: { id: 't571-castagno', classe: 'tree', nome: 'Castagno', aspetto: 'un albero dal tronco largo e la chioma tonda' } },
  { key: 'more', req: { id: 't571-more', classe: 'bush', nome: 'Cespuglio di more', aspetto: 'un rovo basso e folto, coi tralci spinosi e le more nere' } },
  { key: 'masso', req: { id: 't571-masso', classe: 'rock', nome: 'Masso', aspetto: 'un grosso sasso tondeggiante, coperto di muschio da un lato' } },
  { key: 'casetta', req: { id: 't571-casetta', classe: 'building', nome: 'Casetta del pastore', aspetto: 'una casetta di pietra a un piano col tetto di paglia, la porta davanti e una finestra' } },
  {
    key: 'rocca',
    req: { id: structureModel('rocca di confine', 'large'), classe: 'structure', nome: 'rocca di confine', aspetto: 'rocca di confine: a building one enters, with the door at the front, with a cellar under it', taglia: 'large', cellar: 1 },
  },
];

/** The Sculptor of every class and the Artist on Opus 5.5, as the regeneration of the models has them on the queue. */
export const SCULPTORS_A114: SculptorAiModels = { ...DEFAULT_SCULPTORS, simple: OPUS, figure: OPUS, structure: OPUS, important: OPUS, artist: OPUS };

/** What a concept is guessed to cost on Opus, for the first round (then what it cost before): T391's structures, the queue's usage log. */
const GUESS: Record<string, number> = { castagno: 0.3, more: 0.3, masso: 0.3, casetta: 0.45, rocca: 0.9 };

/** The seeds the game runs instances 1…6 with (`instanceSeed`, contract 0.12), and six far seeds (T539's `--sparsi`). */
export const SEMI_GIOCO = Array.from({ length: 6 }, (_, i) => instanceSeed(i + 1));
export const SEMI_LONTANI = Array.from({ length: 6 }, (_, i) => (Math.imul(i + 1, 2654435761) >>> 1) || 1);

/** What in a program draws random numbers (as `constructsOf` of conformita-mj.ts, T539, which runs on import). */
export function constructsOf(xml: string): string[] {
  const out: string[] = [];
  const t = xml.replace(/<!--[\s\S]*?-->/g, '');
  const has = (re: RegExp) => re.test(t);
  if (has(/<one\b/)) out.push('one');
  if (/<prl\b[^>]*\sp="0?\.\d+"|<rule\b[^>]*\sp="0?\.\d+"/.test(t)) out.push('prl a moneta');
  if (has(/<markov\b/)) out.push('markov');
  if (has(/<path\b/)) out.push('path');
  if (has(/<wfc\b/)) out.push('wfc');
  if (has(/<convchain\b/)) out.push('convchain');
  if (has(/<field\b/)) out.push('field');
  if (has(/temperature="/)) out.push('temperature');
  if (has(/<(box|ellipsoid|cylinder|cone|line)\b/)) out.push('forme');
  if (has(/<all\b/)) out.push('all');
  if (has(/<map\b/)) out.push('map');
  if (has(/<import\b/)) out.push('import');
  return out;
}
/** The constructs that make a program vary between seeds. */
export const RANDOM = ['one', 'prl a moneta', 'path', 'wfc', 'convchain', 'field'] as const;
export const drawsAtRandom = (cs: readonly string[]) => cs.some((c) => (RANDOM as readonly string[]).includes(c));

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2) : NaN;
};
const r3 = (x: number) => (Number.isFinite(x) ? Math.round(x * 1000) / 1000 : undefined);

/** How much a program's runs at some seeds differ: the median of `fillDistance` over the pairs of the runs that finished. */
export function seedSpread(xml: string, cls: AssetClass, req: Concetto['req'], files: FileMap, seeds: readonly number[], cellar?: number): { forma?: number; finite: number } {
  const { model } = compiled(xml, cls, req, files, cellar);
  const grids = seeds.map((s) => runMjx(model, s, { deadline: 30_000 })).filter((r) => r.finished).map((r) => r.grid);
  const d: number[] = [];
  grids.forEach((a, i) => grids.slice(i + 1).forEach((b) => d.push(fillDistance(a, b, model.program.palette))));
  return { ...(d.length ? { forma: r3(median(d)) } : {}), finite: grids.length };
}

/** One program of the Sculptor that passed, measured. */
export interface Programma {
  n: number;
  tipo: string;
  avviso: boolean;
  /** It came in without the cellar the request asked for (the kernel threw it away for the cellar, then let it in without, T417). */
  senzaCantina?: boolean;
  /** The median of the pairs at the game's six seeds and at six far ones; undefined if fewer than two runs finished. */
  gioco?: number;
  lontani?: number;
  finiti: number;
  costrutti: string[];
  errore?: string;
}

export function measureProgram(xml: string, cls: AssetClass, req: Concetto['req'], files: FileMap, cellar?: number): Omit<Programma, 'n' | 'tipo' | 'avviso'> {
  const costrutti = constructsOf(xml);
  try {
    const g = seedSpread(xml, cls, req, files, SEMI_GIOCO, cellar);
    const l = seedSpread(xml, cls, req, files, SEMI_LONTANI, cellar);
    return { ...(g.forma !== undefined ? { gioco: g.forma } : {}), ...(l.forma !== undefined ? { lontani: l.forma } : {}), finiti: g.finite + l.finite, costrutti };
  } catch (e) {
    return { finiti: 0, costrutti, errore: (e as Error).message.slice(0, 200) };
  }
}

/** The answer of a call of the Sculptor, from the file the bench wrote of it. */
function answerOf(dir: string, c: Chiamata): string | undefined {
  const f = path.join(dir, 'chiamate', `${String(c.n).padStart(2, '0')}-${c.compito}.md`);
  if (!fs.existsSync(f)) return undefined;
  const a = fs.readFileSync(f, 'utf8').split('\n## Risposta\n')[1];
  return a?.trim() ? extractXml(a) : undefined;
}

// --- The run -----------------------------------------------------------------------------------------------------------------------

interface A114 extends Options {
  cmd?: string;
  api?: ApiSettings;
  codaGioco?: string;
}

function prova(o: A114): Prova {
  return {
    armFiles: (b) => armFilesA114(b),
    sculptors: SCULPTORS_A114,
    models: (opts, b) => {
      if (opts.offline) return new MockAiModels();
      if (!o.api) throw new Error('nessuna chiave per la coda');
      return new ClaudeQueueAiModels({ dir: path.join(opts.base, 'coda', b), api: o.api, ...(o.cmd ? { cmd: o.cmd } : {}), effort: 'low', timeoutMs: opts.timeout * 1000 });
    },
  };
}

/** What a concept costs, from the register (the mean of the same concept before), or the guess. */
function estimate(base: string, key: string): number {
  const xs = esitiIn(base)
    .map((f) => JSON.parse(fs.readFileSync(f, 'utf8')) as EsitoS7)
    .filter((e) => e.concetto === key && e.usd > 0)
    .map((e) => e.usd);
  return xs.length ? Math.max(...xs) : (GUESS[key] ?? 0.5);
}

async function run(o: A114): Promise<void> {
  const todo = CONCETTI_A114.filter((c) => !o.solo || o.solo.includes(c.key));
  const held = { usd: 0 };
  await Promise.all(o.bracci.map(async (b) => {
    for (const c of todo) {
      const est = o.offline ? 0 : estimate(o.base, c.key);
      if (!o.offline && register.spent() + held.usd + est > o.tetto) {
        console.log(`${o.giro} ${b} ${c.key}: non comincia, ${usd(register.spent())} spesi e ${usd(held.usd)} tenuti per gli altri, ne servono ${usd(est)} sotto il tetto di ${usd(o.tetto)}`);
        continue;
      }
      held.usd += est;
      try {
        await one(o, b, c, prova(o));
      } catch (e) {
        console.log(`${o.giro} ${b} ${c.key}: interrotto (${(e as Error).message})`);
      } finally {
        held.usd -= est;
      }
    }
  }));
}

/** The measures of a round: every program that passed (the variance at the two kinds of seeds), the program kept as T473 measures it. */
function misura(o: A114): void {
  const rows: Picture[] = [];
  for (const c of CONCETTI_A114.filter((x) => !o.solo || o.solo.includes(x.key))) {
    const fronts: Picture[][] = [];
    for (const b of o.bracci) {
      const dir = path.join(o.base, o.giro, b, c.key);
      const file = path.join(dir, 'esito.json');
      if (!fs.existsSync(file)) continue;
      const esito = JSON.parse(fs.readFileSync(file, 'utf8')) as EsitoS7;
      const cls = classOf(esito.classe)!;
      const files = armFilesA114(b);
      const cellar = c.req?.cellar;
      // What passed, and what came in without the cellar (T417): the last program of a write the kernel threw away for its cellar, which
      // then passed without it (one note «entra senza» for each such write; the last ones, as `write` gives up on the cellar at its end).
      const sculptCalls = esito.chiamate.filter((x) => x.compito === 'model.sculpt' && (x.esito === 'passa' || x.esito === 'scartato'));
      const writes: Chiamata[][] = [];
      // A write begins with a first program, the whole program after a plan (the plan itself is not checked) or a revision.
      for (const x of sculptCalls) {
        if (['primo', 'intero', 'revisione'].includes(x.tipo) || !writes.length) writes.push([]);
        writes[writes.length - 1]!.push(x);
      }
      const withoutCellar = esito.note.filter((n) => /entra senza$/.test(n)).length;
      const failedForCellar = writes.filter((w) => !w.some((x) => x.esito === 'passa') && /cantina/.test(w[w.length - 1]!.motivo ?? ''));
      const withoutCellarCalls = (withoutCellar ? failedForCellar.slice(-withoutCellar) : []).map((w) => w[w.length - 1]!);
      const candidates = [...esito.chiamate.filter((x) => x.esito === 'passa' && x.compito === 'model.sculpt'), ...withoutCellarCalls].sort((a, b) => a.n - b.n);
      esito.programmi = candidates.map((x) => {
        const senza = withoutCellarCalls.includes(x);
        const xml = answerOf(dir, x);
        const m = xml ? measureProgram(xml, cls, c.req, files, senza ? undefined : cellar) : { finiti: 0, costrutti: [], errore: 'risposta non trovata' };
        return { n: x.n, tipo: x.tipo, avviso: !!x.avviso, ...(senza ? { senzaCantina: true } : {}), ...m } satisfies Programma;
      });
      const prog = path.join(dir, 'programma.xml');
      if (fs.existsSync(prog)) {
        const xml = fs.readFileSync(prog, 'utf8');
        try {
          const m = measure(xml, cls, c.req, files, c.req?.cellar && esito.cantina ? c.req.cellar : undefined, undefined, [SEMI_GIOCO[0]!, SEMI_GIOCO[1]!]);
          const v = measureProgram(xml, cls, c.req, files, c.req?.cellar && esito.cantina ? c.req.cellar : undefined);
          esito.indicatori = { ...m.indicatori, gioco: v.gioco, lontani: v.lontani, costrutti: v.costrutti };
          fs.writeFileSync(path.join(dir, 'foto.png'), png(m.foto));
          fronts.push(m.fronte);
        } catch (e) {
          esito.indicatori = { errore: (e as Error).message };
          fronts.push([]);
        }
      } else fronts.push([]);
      fs.writeFileSync(file, JSON.stringify(esito, null, 1));
      console.log(`  ${o.giro} ${b} ${c.key}: ${JSON.stringify(esito.programmi)}`);
    }
    const gap = { w: 24, h: 1, data: new Uint8ClampedArray(24 * 4) };
    const pics = fronts.flatMap((f, i) => [...f, ...(i < fronts.length - 1 ? [gap] : [])]);
    if (pics.some((p) => p.w > 24)) rows.push(sheet(pics, 1, 6, [112, 150, 84]));
  }
  if (rows.length) {
    const w = Math.max(...rows.map((p) => p.w));
    const h = rows.reduce((s, p) => s + p.h, 0);
    const data = new Uint8ClampedArray(w * h * 4);
    let y0 = 0;
    for (const p of rows) {
      for (let y = 0; y < p.h; y++) data.set(p.data.subarray(y * p.w * 4, (y + 1) * p.w * 4), (y0 + y) * w * 4);
      y0 += p.h;
    }
    fs.writeFileSync(path.join(o.base, o.giro, 'confronto.png'), png({ w, h, data }));
  }
}

// --- The table ---------------------------------------------------------------------------------------------------------------------

const c2 = (x: number | undefined) => (x === undefined || !Number.isFinite(x) ? '—' : x.toFixed(3).replace('.', ','));
const n1 = (x: number) => (Number.isFinite(x) ? x.toFixed(1).replace('.', ',') : '—');
const n0 = (x: number) => Math.round(x).toLocaleString('it').replace(/\./g, ' ');
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const mean = (xs: number[]) => (xs.length ? sum(xs) / xs.length : NaN);
const pc = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : '—');

export function tabellaA114(base: string, codaGioco?: string): string {
  const all = esitiIn(base)
    .map((f) => JSON.parse(fs.readFileSync(f, 'utf8')) as EsitoS7)
    .filter((e) => e.braccio)
    .sort((a, b) => a.giro.localeCompare(b.giro) || CONCETTI_A114.findIndex((c) => c.key === a.concetto) - CONCETTI_A114.findIndex((c) => c.key === b.concetto) || b.braccio.localeCompare(a.braccio));
  const giri = [...new Set(all.map((e) => e.giro))];
  const progs = (es: EsitoS7[]) => es.flatMap((e) => (e.programmi ?? []) as Programma[]);
  const sc = (e: EsitoS7) => e.chiamate.filter((c) => c.compito !== 'model.judge');
  const L: string[] = [];
  L.push(`Giri: ${giri.join(', ')} · ${all.length} modelli chiesti · Scultore e Artista ${OPUS} sulla coda pagata coi crediti API. Semi del gioco: \`instanceSeed(1…6)\`; lontani: \`i × 2654435761 >>> 1\`, i = 1…6. «Forma»: la mediana di \`fillDistance\` sulle coppie (0 la stessa forma a ogni seme); statico sotto 0,01 (la soglia di T537).`, '');
  L.push('### Concetto per concetto', '');
  L.push('| giro | concetto | braccio | fatto | voto | voti | primo colpo | programmi passati (con l’avviso) | forma del tenuto: gioco / lontani | forma dei passati: gioco (mediana) | costrutti del tenuto | ingresso (in cache) | uscita | $ | s |');
  L.push('|---|---|---|---|---:|---|---|---|---|---|---|---:|---:|---:|---:|');
  for (const e of all) {
    const p = progs([e]);
    const i = (e.indicatori ?? {}) as { gioco?: number; lontani?: number; costrutti?: string[] };
    const w = e.scritture;
    L.push(`| ${e.giro} | ${e.concetto} | ${e.braccio} | ${e.fatto ? 'sì' : 'no'}${e.cantina === false && e.fatto ? ' (senza cantina)' : ''} | ${e.voto ?? '—'} | ${e.voti.join(', ') || '—'} | ${w.filter((x) => x.primoColpo).length} su ${w.length} | ${p.length} (${p.filter((x) => x.avviso).length}) | ${c2(i.gioco)} / ${c2(i.lontani)} | ${c2(median(p.map((x) => x.gioco).filter((x): x is number => x !== undefined)))} | ${(i.costrutti ?? []).join(', ') || '—'} | ${n0(sum(sc(e).map((c) => c.prompt)))} (${n0(sum(sc(e).map((c) => c.cached)))}) | ${n0(sum(sc(e).map((c) => c.output + c.thoughts)))} | ${e.usd.toFixed(3).replace('.', ',')} | ${e.secondi} |`);
  }
  const summary = (es: EsitoS7[]) => {
    const p = progs(es);
    const kept = es.filter((e) => e.fatto && e.indicatori && typeof (e.indicatori as { gioco?: unknown }).gioco === 'number').map((e) => e.indicatori as { gioco: number; lontani?: number; costrutti?: string[] });
    const w = es.flatMap((e) => e.scritture);
    const votes = es.filter((e) => e.voto !== undefined).map((e) => e.voto!);
    const g = p.map((x) => x.gioco).filter((x): x is number => x !== undefined);
    const l = p.map((x) => x.lontani).filter((x): x is number => x !== undefined);
    const cost = sum(es.map((e) => e.usd));
    const fatti = es.filter((e) => e.fatto).length;
    return [
      `${fatti} su ${es.length}`,
      `${w.filter((x) => x.primoColpo).length} su ${w.length} (${pc(w.filter((x) => x.primoColpo).length, w.length)})`,
      votes.length ? `${n1(mean(votes))} (${votes.join(', ')})` : '—',
      `${p.length}`,
      `${c2(median(g))} / ${c2(median(l))}`,
      `${c2(median(kept.map((k) => k.gioco)))} / ${c2(median(kept.map((k) => k.lontani).filter((x): x is number => x !== undefined)))}`,
      `${g.filter((x) => x < 0.01).length} su ${g.length}`,
      `${p.filter((x) => x.avviso).length} su ${p.length}`,
      `${p.filter((x) => drawsAtRandom(x.costrutti)).length} su ${p.length}`,
      `${n0(sum(es.flatMap((e) => sc(e).map((c) => c.prompt))))} (${pc(sum(es.flatMap((e) => sc(e).map((c) => c.cached))), sum(es.flatMap((e) => sc(e).map((c) => c.prompt))))} in cache)`,
      n0(sum(es.flatMap((e) => sc(e).map((c) => c.output + c.thoughts)))),
      `${cost.toFixed(3).replace('.', ',')} $ (${fatti ? (cost / fatti).toFixed(3).replace('.', ',') : '—'} a modello fatto)`,
    ];
  };
  const head = '| | modelli fatti | al primo colpo | voto finale medio (voti) | programmi passati | forma dei passati: gioco / lontani | forma dei tenuti: gioco / lontani | statici ai semi del gioco | con l’avviso di T537 | che tirano a caso | ingresso dello Scultore | uscita | costo |';
  const sep = '|---|---|---|---|---:|---|---|---|---|---|---|---:|---|';
  L.push('', '### I due bracci', '', head, sep);
  for (const b of BRACCI) {
    const es = all.filter((e) => e.braccio === b);
    if (es.length) L.push(`| **${b}** | ${summary(es).join(' | ')} |`);
  }
  for (const g of giri.length > 1 ? giri : []) for (const b of BRACCI) {
    const es = all.filter((e) => e.braccio === b && e.giro === g);
    if (es.length) L.push(`| ${g}, ${b} | ${summary(es).join(' | ')} |`);
  }
  L.push('', '### Concetto per concetto, i giri insieme', '', head.replace('| |', '| concetto, braccio |'), sep);
  for (const c of CONCETTI_A114) for (const b of BRACCI) {
    const es = all.filter((e) => e.braccio === b && e.concetto === c.key);
    if (es.length) L.push(`| ${c.key} (${SPECIALTY_NAMES[es[0]!.specialita]}), ${b} | ${summary(es).join(' | ')} |`);
  }
  // The constructs, arm by arm, on every program that passed.
  L.push('', '### I costrutti dei programmi passati', '');
  const names = ['one', 'prl a moneta', 'markov', 'path', 'wfc', 'convchain', 'field', 'forme', 'all', 'map', 'import'];
  L.push(`| braccio | programmi | ${names.join(' | ')} |`, `|---|---:|${names.map(() => '---:').join('|')}|`);
  for (const b of BRACCI) {
    const p = progs(all.filter((e) => e.braccio === b));
    if (p.length) L.push(`| ${b} | ${p.length} | ${names.map((n) => p.filter((x) => x.costrutti.includes(n)).length).join(' | ')} |`);
  }
  L.push('', '### La varianza coi costrutti e senza (i due bracci insieme)', '', '| costrutto | programmi con | forma ai semi del gioco: mediana con | senza |', '|---|---:|---|---|');
  const every = progs(all).filter((x) => x.gioco !== undefined);
  for (const n of names) {
    const w = every.filter((x) => x.costrutti.includes(n));
    const wo = every.filter((x) => !x.costrutti.includes(n));
    if (w.length) L.push(`| ${n} | ${w.length} | ${c2(median(w.map((x) => x.gioco!)))} | ${c2(median(wo.map((x) => x.gioco!)))} |`);
  }
  // The register, the queues' usage logs beside it.
  const cost = sum(all.map((e) => e.usd));
  L.push('', `Registro di ${path.relative(process.cwd(), base) || '.'}: ${usd(cost)} in tutto.`);
  for (const b of BRACCI) {
    const d = path.join(base, 'coda', b);
    if (!fs.existsSync(d)) continue;
    const l = readLedger(d);
    const tot = sum(Object.values(l.mesi).map((m) => m.speso));
    const cli = sum(Object.values(l.mesi).map((m) => m.spesoCli));
    L.push(`Registro della coda del braccio «${b}» (\`coda/${b}/spesa-api-claude.json\`): ${dollars(tot)} in ${sum(Object.values(l.mesi).map((m) => m.chiamate))} corse (la CLI dice ${dollars(cli)}).`);
  }
  if (codaGioco) {
    const l = readLedger(codaGioco);
    const m = spentIn(l);
    L.push(`Accanto, la coda del generatore (\`${codaGioco}\`, letta e non scritta): ${dollars(m.speso)} questo mese in ${m.chiamate} corse, tetto ${l.tetto !== undefined ? dollars(l.tetto) : '—'}${l.fermo ? `, ferma: ${l.fermo.motivo}` : ''}.`);
  }
  const text = L.join('\n') + '\n';
  fs.writeFileSync(path.join(base, 'tabella.md'), text);
  return text;
}

// --- Entry ---------------------------------------------------------------------------------------------------------------------------

export async function varianzaScultori(argv: string[]): Promise<void> {
  const args = argv.filter((a) => a !== '--');
  const opt = (k: string) => (args.includes(`--${k}`) ? args[args.indexOf(`--${k}`) + 1] : undefined);
  const o: A114 = {
    base: path.resolve(opt('out') ?? OUT),
    giro: opt('giro') ?? 'giro1',
    bracci: (opt('bracci')?.split(',').filter((b): b is Braccio => (BRACCI as readonly string[]).includes(b)) ?? [...BRACCI]) as Braccio[],
    ...(opt('solo') ? { solo: opt('solo')!.split(',') } : {}),
    tetto: Number(opt('tetto') ?? 5),
    margine: Number(opt('margine') ?? 0.35),
    offline: args.includes('--offline'),
    thinking: 'low',
    root: path.resolve(opt('root') ?? '.'),
    timeout: Number(opt('timeout') ?? 900),
    ...(opt('cli-cmd') ? { cmd: opt('cli-cmd') } : {}),
    ...(opt('coda-gioco') ? { codaGioco: path.resolve(opt('coda-gioco')!) } : {}),
  };
  if (args.includes('--tabella')) {
    console.log(tabellaA114(o.base, o.codaGioco));
    return;
  }
  // The register before this run: every esito of BASE but the ones it rewrites.
  const rewritten = new Set(o.bracci.flatMap((b) => CONCETTI_A114.filter((c) => !o.solo || o.solo.includes(c.key)).map((c) => path.join(o.base, o.giro, b, c.key, 'esito.json'))));
  register.before = esitiIn(o.base)
    .filter((f) => !rewritten.has(f))
    .reduce((s, f) => s + ((JSON.parse(fs.readFileSync(f, 'utf8')) as EsitoS7).usd || 0), 0);
  console.log(`Registro di ${o.base}: ${usd(register.before)} prima di questo giro, tetto ${usd(o.tetto)}${o.offline ? ' (offline: nessuna chiamata pagata)' : ''}`);
  if (!args.includes('--misura')) {
    // The two arms are what they say: the same core, prima without the examples of mxgmn and with the prompts of before T535.
    const prima = armFilesA114('prima');
    const dopo = armFilesA114('dopo');
    if (!hasCore(prima) || originalExamples(prima, 'landscaper') || !originalExamples(dopo, 'landscaper') || PRIMA_FILES.every((f) => prima[`prompts/agents/${f}`] === dopo[`prompts/agents/${f}`]))
      throw new Error('i due bracci non sono quelli della prova: prima col nucleo, senza gli esempi di mxgmn e coi prompt di prima di T535');
    if (!o.offline) {
      if (args.includes('--chiave-finta')) {
        if (!o.cmd) throw new Error('--chiave-finta solo con la CLI finta (--cli-cmd)');
        o.api = { key: 'sk-ant-finta-0000000000000000', cap: o.tetto, from: '(finta)' };
      } else {
        // The key of the `.env` (this checkout's, then the main one's): never printed, only to the child of the CLI.
        const a = apiSettings({ api: true, cap: o.tetto, ...(opt('env') ? { envFile: opt('env') } : {}) });
        if (!a || typeof a === 'string') throw new Error(String(a));
        o.api = a;
        console.log(`Coda pagata coi crediti API (ANTHROPIC_API_KEY da ${a.from}${a.workspace ? `, workspace ${a.workspace}` : ''}), le corse in ${path.join(o.base, 'coda')}`);
      }
    }
    await run(o);
  }
  misura(o);
  console.log(tabellaA114(o.base, o.codaGioco));
}
