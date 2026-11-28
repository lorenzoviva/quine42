// T587: the files of spend that hold a ceiling survive a crash. A power cut left the queue's ledger all zero bytes, and the queue would have
// counted the month again from zero: now a file that does not read is taken from its spare (`.bak`, the last good one), and when neither
// reads the queue stops with the reason and the gates count the day at their ceiling. Offline: no model, no CLI is called.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { enqueue, look } from '../../server/subscriptionQueue';
import { GeminiGate } from '../../server/geminiProxy';
import { OpenRouterGate } from '../../server/openrouterProxy';
import { TypeSafeGate } from '../../server/typesafeProxy';
import { DAMAGED_SUFFIX, readSpendFile, restoreDaily, spareOf, writeSpendFile } from '../../server/spendFile';
import { API_LEDGER, capReached, ledgerOf, markLedger, readLedger, recordCall, spentIn, writeLedger, type ApiLedger } from '../../tools/abbonamenti/api';
import { pathToFileURL } from 'node:url';
import { serve, serveOne } from '../../tools/abbonamenti/servi';

/** The pipeline's generator, a module in JavaScript (as tests/pipeline-generatore.test.ts loads it). */
type Fn = (...a: any[]) => any; // eslint-disable-line @typescript-eslint/no-explicit-any
const { apiLine, apiSpend, generatorConf, generatorDecision, readApiLedger } = (await import(pathToFileURL(path.resolve('tools/pipeline/generatore.mjs')).href)) as Record<string, Fn>;

const NOW = new Date(2026, 10, 28, 21);
const MONTH = '2026-11';
const NULLS = Buffer.alloc(4096, 0);
const TRUNCATED = '{"mesi":{"2026-11":{"speso":48.17,"spesoCli":47.9,"chiam';

const temps: string[] = [];
const temp = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'registri-spesa-'));
  temps.push(d);
  return d;
};
afterEach(() => {
  for (const d of temps.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

const spent = (usd: number): ApiLedger => ({ tetto: 100, mesi: { [MONTH]: { speso: usd, spesoCli: usd, chiamate: 10 } }, ultime: [] });
const call = (usd: number) => ({ model: 'claude-opus-5-5', input: 1, written5m: 0, written1h: 0, read: 0, output: 0, usd, esito: 'ok' });
const fakeApi = { key: 'sk-ant-api03-FINTA-0123456789abcdefghij', cap: 100, from: '.env' };

describe('T587 — il file di spesa: fsync, riserva, e «non si legge» non è «non c’è»', () => {
  it('V-050 ogni scrittura tiene il testo buono di prima nella riserva; un file rovinato va da parte, mai nella riserva', () => {
    const d = temp();
    const file = path.join(d, 'spesa.json');
    expect(readSpendFile(file, ledgerOf)).toEqual({ state: 'none' });
    writeLedger(d, spent(1));
    expect(fs.existsSync(spareOf(path.join(d, API_LEDGER)))).toBe(false);
    writeLedger(d, spent(2));
    const ledger = path.join(d, API_LEDGER);
    expect(JSON.parse(fs.readFileSync(spareOf(ledger), 'utf8')).mesi[MONTH].speso).toBe(1);
    fs.writeFileSync(ledger, NULLS);
    writeLedger(d, spent(3));
    // The spare stays the last good text (2); the zeros go aside for whoever looks.
    expect(JSON.parse(fs.readFileSync(spareOf(ledger), 'utf8')).mesi[MONTH].speso).toBe(1);
    expect(fs.readFileSync(`${ledger}${DAMAGED_SUFFIX}`)).toEqual(NULLS);
    expect(readLedger(d).mesi[MONTH].speso).toBe(3);
    expect(fs.readdirSync(d).filter((f) => f.endsWith('.tmp'))).toEqual([]);
  });

  it('V-050 il file e la riserva: soli byte nulli, JSON troncato, riserva buona, riserva rovinata', () => {
    const d = temp();
    const file = path.join(d, 'f.json');
    fs.writeFileSync(file, NULLS);
    expect(readSpendFile(file, ledgerOf)).toMatchObject({ state: 'unreadable', reason: expect.stringMatching(/byte vuoti.*riserva .bak non c’è/) });
    fs.writeFileSync(file, TRUNCATED);
    expect(readSpendFile(file, ledgerOf)).toMatchObject({ state: 'unreadable', reason: expect.stringMatching(/non è un JSON intero/) });
    fs.writeFileSync(file, '[1,2]');
    expect(readSpendFile(file, ledgerOf)).toMatchObject({ state: 'unreadable', reason: expect.stringMatching(/forma/) });
    fs.writeFileSync(spareOf(file), JSON.stringify(spent(48.17)));
    expect(readSpendFile(file, ledgerOf)).toMatchObject({ state: 'ok', from: 'spare', value: { mesi: { [MONTH]: { speso: 48.17 } } } });
    fs.writeFileSync(spareOf(file), NULLS);
    expect(readSpendFile(file, ledgerOf)).toMatchObject({ state: 'unreadable', reason: expect.stringMatching(/riserva .bak è fatto di byte vuoti/) });
    // The file deleted by hand and the spare there: the spare, never zero.
    fs.rmSync(file);
    fs.writeFileSync(spareOf(file), JSON.stringify(spent(5)));
    expect(readSpendFile(file, ledgerOf)).toMatchObject({ state: 'ok', from: 'spare' });
  });

  it('V-050 writeSpendFile scrive il file intero anche dove non c’era la cartella', () => {
    const file = path.join(temp(), 'sotto', 'g.json');
    writeSpendFile(file, '{"day":"2026-11-28","spent":1}', (j) => j);
    expect(JSON.parse(fs.readFileSync(file, 'utf8'))).toEqual({ day: '2026-11-28', spent: 1 });
  });
});

describe('T587 — il registro della coda sui crediti API', () => {
  it('V-050 soli byte nulli e nessuna riserva: il registro lo dice, il tetto vale raggiunto e niente lo sovrascrive', () => {
    const d = temp();
    const file = path.join(d, API_LEDGER);
    fs.writeFileSync(file, NULLS);
    const l = readLedger(d);
    expect(l.illeggibile).toMatch(/non si legge (.*byte vuoti.*): la spesa contata non è nota/);
    expect(l.fermo?.motivo).toBe(l.illeggibile);
    expect(capReached(l, 100, NOW)).toBe(true);
    expect(() => writeLedger(d, l)).toThrow(/non si legge/);
    expect(() => recordCall(d, call(1), NOW)).toThrow(/non si legge/);
    markLedger(d, { servitore: { pid: 1, dal: NOW.toISOString() } });
    expect(fs.readFileSync(file)).toEqual(NULLS);
  });

  it('V-050 JSON troncato con la riserva buona: la spesa è quella della riserva, e la prossima chiamata si somma a lei', () => {
    const d = temp();
    writeLedger(d, spent(48.17));
    writeLedger(d, spent(48.5));
    fs.writeFileSync(path.join(d, API_LEDGER), TRUNCATED);
    expect(spentIn(readLedger(d), NOW).speso).toBe(48.17);
    recordCall(d, call(1), NOW);
    expect(spentIn(readLedger(d), NOW)).toMatchObject({ speso: 49.17, chiamate: 11 });
    expect(fs.readFileSync(path.join(d, `${API_LEDGER}${DAMAGED_SUFFIX}`), 'utf8')).toBe(TRUNCATED);
  });

  it('V-050 la coda non prende niente da un registro illeggibile: si ferma col motivo, nessuna chiamata pagata', async () => {
    const d = temp();
    fs.writeFileSync(path.join(d, API_LEDGER), TRUNCATED);
    fs.writeFileSync(spareOf(path.join(d, API_LEDGER)), NULLS);
    const id = await enqueue(d, { provider: 'claude', agent: 'sculptor', task: 'model.sculpt', system: 'Sei lo Scultore', prompt: 'Scolpisci una sedia', model: 'claude-opus-5-5' });
    // A command that would fail the test if it ran: nothing is spawned.
    const step = await serveOne(d, 'claude', { cmd: 'node -e "process.exit(9)"', api: fakeApi, now: () => NOW });
    expect(step).toMatchObject({ served: false, status: 'cap', errore: expect.stringMatching(/registro della spesa API non si legge.*ripara a mano/) });
    expect((await look(d, id)).stato).toBe('in coda');
    // The serving process does not start, and leaves the file as it was.
    await serve({ provider: 'claude', dir: d, cmd: 'node -e "process.exit(9)"', pollMs: 10, beatMs: 1000, api: fakeApi });
    expect((await look(d, id)).stato).toBe('in coda');
    expect(fs.readFileSync(path.join(d, API_LEDGER), 'utf8')).toBe(TRUNCATED);
    expect(fs.existsSync(path.join(d, 'servitore-claude.json'))).toBe(false);
  });

  it('V-050 il generatore della pipeline: la riserva se il registro non si legge, e fermo se neanche lei', () => {
    const d = temp();
    const file = path.join(d, API_LEDGER);
    const conf = generatorConf({ generazione: [{ universo: 'u' }], generatore: { acceso: true, api: true, tettoApi: 100 } });
    expect(readApiLedger(file)).toBeUndefined();
    fs.writeFileSync(file, NULLS);
    fs.writeFileSync(spareOf(file), JSON.stringify(spent(48.17)));
    expect(apiSpend(readApiLedger(file), conf, NOW.getTime()).speso).toBe(48.17);
    fs.writeFileSync(spareOf(file), TRUNCATED);
    const api = apiSpend(readApiLedger(file), conf, NOW.getTime());
    expect(api).toMatchObject({ illeggibile: true, fermo: { motivo: expect.stringMatching(/non si legge/) } });
    expect(apiLine(api, NOW.getTime())).toMatch(/spesa non nota/);
    const decision = generatorDecision({ conf: { ...conf, acceso: true, api: true }, list: [{ universo: 'u' }], api, nowMs: NOW.getTime(), progressOf: () => undefined });
    expect(decision.azione).not.toBe('avvia');
    expect(JSON.stringify(decision)).toMatch(/non si legge/);
  });
});

describe('T587 — la spesa del giorno dei varchi (Gemini, TypeSafe, OpenRouter)', () => {
  const day = '2026-11-28';
  const today = () => day;
  const at = (file: string, when: string) => fs.utimesSync(file, new Date(`${when}T12:00:00Z`), new Date(`${when}T12:00:00Z`));
  const gates = (ledgerFile: string) => [
    new GeminiGate({ apiKey: 'k', dailyCap: 7, today, ledgerFile, fetchImpl: (async () => new Response('{}')) as unknown as typeof fetch }),
    new TypeSafeGate({ apiKey: 'k', dailyCap: 7, today, ledgerFile }),
    new OpenRouterGate({ apiKey: 'k', dailyCap: 7, today, ledgerFile }),
  ];
  const files = [
    { name: '.gemini-spend.json', keys: { day: 'giorno', spent: 'spesi' } },
    { name: '.typesafe-spend.json', keys: { day: 'day', spent: 'spent' } },
    { name: '.openrouter-spend.json', keys: { day: 'day', spent: 'spent' } },
  ];

  it('V-050 un file rovinato oggi conta il tetto del giorno, mai zero; di un altro giorno è zero; la riserva vale', () => {
    const d = temp();
    files.forEach(({ name, keys }, i) => {
      const file = path.join(d, name);
      const gate = () => gates(file)[i];
      fs.writeFileSync(file, NULLS);
      at(file, day);
      expect(gate().spentToday(), name).toBe(7);
      at(file, '2026-11-27');
      expect(gate().spentToday(), name).toBe(0);
      fs.writeFileSync(file, '{"' + keys.day);
      at(file, day);
      expect(gate().spentToday(), name).toBe(7);
      fs.writeFileSync(spareOf(file), JSON.stringify({ [keys.day]: day, [keys.spent]: 2.5 }));
      expect(gate().spentToday(), name).toBe(2.5);
      fs.writeFileSync(spareOf(file), NULLS);
      expect(restoreDaily(file, keys, day, 7, name)).toBe(7);
    });
  });

  it('V-050 la spesa salvata passa dalla riserva: dopo due salvataggi la riserva ha il primo', () => {
    const d = temp();
    const file = path.join(d, '.typesafe-spend.json');
    writeSpendFile(file, JSON.stringify({ day, spent: 1 }), (j) => j);
    writeSpendFile(file, JSON.stringify({ day, spent: 2 }), (j) => j);
    expect(JSON.parse(fs.readFileSync(spareOf(file), 'utf8'))).toEqual({ day, spent: 1 });
    expect(new TypeSafeGate({ apiKey: 'k', dailyCap: 7, today, ledgerFile: file }).spentToday()).toBe(2);
  });
});
