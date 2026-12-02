// The bench of the open-weight models (T369, lab/banco/aperti/README.md, docs/design/modelli-aperti.md): which tasks of the Council an open model
// holds, through the compatible endpoint of the game pointed at OpenRouter. The key of OpenRouter is read here only, from the .env files, never
// printed nor written; the ceiling is in dollars on the whole ledger (lab/banco/aperti/consumi.jsonl), as OpenRouter said each request cost.
//
//   npx vite-node lab/scripts/aperti-banco.ts -- --cattura                       # offline: the Council's calls → lab/out/aperti/casi.json
//   npx vite-node lab/scripts/aperti-banco.ts -- --esegui --modelli qwen/qwen3.8-27b,google/gemma-4-31b-it [--run r1] [--tetto 2.5]
//        [--per-compito 2] [--solo json|scultore] [--concetti castagno,baule] [--env <file>]
//   npx vite-node lab/scripts/aperti-banco.ts -- --rigiudica                     # no call: the saved answers judged again
//   npx vite-node lab/scripts/aperti-banco.ts -- --rapporto [--run giro1]        # the tables from esiti.jsonl and consumi.jsonl → riepilogo.md

import fs from 'node:fs';
import path from 'node:path';
import { capture, type Case } from '../banco/aperti/cattura';
import { judgeJson, LEDGER, runJson, runSculptor, spent, type Concept, type LedgerLine, type Verdict } from '../banco/aperti/banco';
import { CONCETTI } from './scultore-specialita';

const argv = process.argv.slice(2);
const flag = (n: string) => argv.includes(`--${n}`);
const opt = (n: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);
const list = (n: string) => (opt(n) ?? '').split(',').map((s) => s.trim()).filter(Boolean);
const log = (s: string) => console.log(s);

const DIR = 'lab/banco/aperti';
const CASES = 'lab/out/aperti/casi.json';
const VERDICTS = `${DIR}/esiti.jsonl`;
const THEME = 'un regno di pastori sulle colline';

/** The key of OpenRouter from the .env files (the given, else this checkout's and the main checkout's): never printed. */
function openRouterKey(): string | undefined {
  const files = opt('env') ? [opt('env')!] : [path.resolve('.env'), path.resolve('../../../.env')];
  for (const f of files) {
    if (!fs.existsSync(f)) continue;
    const m = /^OPENROUTER_API_KEY=(.+)$/m.exec(fs.readFileSync(f, 'utf8'));
    if (m) return m[1].trim().replace(/^["']|["']$/g, '');
  }
  return undefined;
}

/** The concepts of the Sculptor: the ones of the bench of the specialties (T473), one for every trade and an action. */
const concepts = (): Concept[] =>
  CONCETTI.map((c) => ({
    key: c.key,
    ...(c.req ? { req: c.req } : {}),
    ...(c.azione ? { action: { model: c.azione.modello, name: c.azione.nome, cls: c.azione.classe, action: c.azione.azione, label: c.azione.etichetta, text: c.azione.testo, change: c.azione.cambia } } : {}),
  }));

const readJsonl = <T>(file: string): T[] => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as T) : []);

async function main(): Promise<void> {
  if (flag('cattura')) {
    const cases = await capture(THEME, 6, log);
    fs.mkdirSync(path.dirname(CASES), { recursive: true });
    fs.writeFileSync(CASES, JSON.stringify(cases));
    log(`${cases.length} chiamate in ${CASES}`);
    return;
  }
  if (flag('esegui')) {
    const key = openRouterKey();
    if (!key) throw new Error('nessuna OPENROUTER_API_KEY nei file .env');
    const models = list('modelli');
    if (!models.length) throw new Error('--modelli <id,id…>');
    const cap = Number(opt('tetto') ?? 2.5);
    const run = opt('run') ?? new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
    const per = Number(opt('per-compito') ?? 2);
    const only = opt('solo');
    log(`speso finora ${spent().toFixed(4)} $, tetto ${cap} $`);
    const all: Case[] = fs.existsSync(CASES) ? JSON.parse(fs.readFileSync(CASES, 'utf8')) : await capture(THEME, 6, log);
    const seen = new Map<string, number>();
    const cases = all.flatMap((c) => {
      const n = (seen.get(c.route) ?? 0) + 1;
      seen.set(c.route, n);
      return c.schema && !c.images && n <= per ? [{ ...c, key: `${c.route}#${n}` }] : [];
    });
    const wanted = list('concetti');
    const sculpted = concepts().filter((c) => !wanted.length || wanted.includes(c.key));
    const o = (model: string) => ({ run, model, key, cap, out: 'lab/out/aperti', log });
    const verdicts = (
      await Promise.all(
        models.map(async (m) => [...(only === 'scultore' ? [] : await runJson(o(m), cases)), ...(only === 'json' ? [] : await runSculptor(o(m), sculpted))]),
      )
    ).flat();
    fs.appendFileSync(VERDICTS, verdicts.map((v) => JSON.stringify(v)).join('\n') + '\n');
    log(`${verdicts.filter((v) => v.ok).length}/${verdicts.length} retti; speso in tutto ${spent().toFixed(4)} $`);
    return;
  }
  if (flag('rigiudica')) {
    // The saved answers judged again with today's judge (no call): the verdicts of the replayed calls rewritten, the Sculptor's kept.
    const cases: Case[] = JSON.parse(fs.readFileSync(CASES, 'utf8'));
    const byRoute = new Map<string, Case[]>();
    for (const c of cases) byRoute.set(c.route, [...(byRoute.get(c.route) ?? []), c]);
    const again = readJsonl<Verdict>(VERDICTS).map((v) => {
      if (v.kind !== 'json' || /^errore|tetto/.test(v.why ?? '')) return v;
      const file = path.join('lab/out/aperti', v.run, v.model.replace(/[/:]/g, '_'), `${v.key}.txt`);
      const c = byRoute.get(v.route)?.[Number(v.key.split('#')[1]) - 1];
      if (!c || !fs.existsSync(file)) return v;
      const { ok: _o, why: _w, json: _j, schema: _s, fourthWall: _f, english: _e, ...rest } = v;
      return { ...rest, ...judgeJson(c, fs.readFileSync(file, 'utf8')) };
    });
    fs.writeFileSync(VERDICTS, again.map((v) => JSON.stringify(v)).join('\n') + '\n');
    log(`${again.length} esiti rigiudicati`);
    return;
  }
  if (flag('rapporto')) {
    // The runs said (--run a,b), else every one but the smoke test of the plumbing (`fumo`).
    const runs = list('run');
    const keep = (r: string) => (runs.length ? runs.includes(r) : r !== 'fumo');
    // A case the ceiling stopped was not asked: it is no verdict on the model.
    const asked = (v: Verdict) => !/tetto del banco/.test(v.why ?? '');
    fs.writeFileSync(`${DIR}/riepilogo.md`, report(readJsonl<Verdict>(VERDICTS).filter((v) => keep(v.run) && asked(v)), readJsonl<LedgerLine>(LEDGER).filter((l) => keep(l.run))));
    log(`${DIR}/riepilogo.md`);
    return;
  }
  log('--cattura, --esegui o --rapporto');
}

const pct = (a: number, b: number) => (b ? `${a}/${b}` : '—');

/** The tables: per task and model, held over asked; then per model the dollars, the tokens and the time. */
export function report(verdicts: Verdict[], ledger: LedgerLine[]): string {
  const models = [...new Set(verdicts.map((v) => v.model))];
  const routes = [...new Set(verdicts.map((v) => (v.kind === 'scultore' ? `scultore: ${v.key}` : v.route)))].sort();
  const rows = routes.map((r) => {
    const cells = models.map((m) => {
      const vs = verdicts.filter((v) => v.model === m && (v.kind === 'scultore' ? `scultore: ${v.key}` : v.route) === r);
      return pct(vs.filter((v) => v.ok).length, vs.length);
    });
    return `| ${r} | ${cells.join(' | ')} |`;
  });
  const money = models.map((m) => {
    const ls = ledger.filter((l) => l.model === m);
    const usd = ls.reduce((s, l) => s + l.usd, 0);
    const vs = verdicts.filter((v) => v.model === m);
    const json = vs.filter((v) => v.kind === 'json');
    const sc = vs.filter((v) => v.kind === 'scultore');
    const ms = ls.length ? Math.round(ls.reduce((s, l) => s + l.ms, 0) / ls.length / 100) / 10 : 0;
    return `| ${m} | ${pct(json.filter((v) => v.ok).length, json.length)} | ${pct(sc.filter((v) => v.ok).length, sc.length)} | ${ls.length} | ${ls.reduce((s, l) => s + l.prompt, 0)} | ${ls.reduce((s, l) => s + l.output, 0)} | ${usd.toFixed(4)} | ${ms} |`;
  });
  const why = verdicts
    .filter((v) => !v.ok)
    .map((v) => `- ${v.model} · ${v.kind === 'scultore' ? `scultore: ${v.key}` : v.key}: ${(v.why ?? '').replace(/\|/g, '/').slice(0, 180)}`);
  return [
    '# Il banco dei modelli aperti: riepilogo',
    '',
    `Generato da \`npx vite-node lab/scripts/aperti-banco.ts -- --rapporto\` su ${verdicts.length} esiti e ${ledger.length} richieste. Lo studio: \`docs/design/modelli-aperti.md\`.`,
    '',
    '## Retti per compito (retti/chiesti)',
    '',
    `| compito | ${models.join(' | ')} |`,
    `|---|${models.map(() => '---').join('|')}|`,
    ...rows,
    '',
    '## Per modello',
    '',
    '| modello | JSON retti | Scultore retti | richieste | token in | token out | $ | s medi |',
    '|---|---|---|---|---|---|---|---|',
    ...money,
    '',
    `Speso in tutto: ${ledger.reduce((s, l) => s + l.usd, 0).toFixed(4)} $.`,
    '',
    '## Perché no',
    '',
    ...why,
    '',
  ].join('\n');
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
