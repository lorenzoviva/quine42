// The bench of A1-14 (T571, `lab/scripts/varianza-scultori.ts`): the two arms differ only in the Sculptor's prompt (before T535, without the
// examples of mxgmn of T536, and today's), the programs are measured at the game's seeds and at far ones, and every call of the Sculptor and
// of the Artist is a request of the bench's own queue paid with the API (ADR-0262): the key only to the child of the CLI, the run priced in
// the queue's ledger. Offline: the fake CLI (`lab/scripts/claude-finta.mjs`) and a fake key, no model is called.

import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { hasCore, originalExamples, sculptorRole, sculptorSection } from '../src/kernel/agents/sculptor';
import { classOf } from '../src/mj/classes';
import { instanceSeed } from '../src/kernel/rng';
import { readLedger } from '../tools/abbonamenti/api';
import { ClaudeQueueAiModels } from '../lab/scripts/claude-cli';
import { armFilesA114, CONCETTI_A114, constructsOf, drawsAtRandom, measureProgram, MXGMN, PRIMA_FILES, SCULPTORS_A114, SEMI_GIOCO, SEMI_LONTANI } from '../lab/scripts/varianza-scultori';
import { bundledFiles } from '../src/kernel/bundle';

const KEY = 'sk-ant-api03-FINTA-0123456789abcdefghijklmnopqrstuvwxyz';
const finta = path.resolve('lab/scripts/claude-finta.mjs');
const temps: string[] = [];
const temp = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'a1-14-'));
  temps.push(d);
  return d;
};
afterEach(() => {
  for (const d of temps.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

describe('T571 — i due bracci di A1-14', () => {
  const prima = armFilesA114('prima');
  const dopo = armFilesA114('dopo');

  it('prima: il nucleo di T468, i tre prompt di prima di T535, nessun esempio di mxgmn; dopo: il seme di oggi', () => {
    expect(dopo).toBe(bundledFiles);
    expect(hasCore(prima)).toBe(true);
    expect(Object.keys(prima).filter((k) => k.startsWith(MXGMN))).toEqual([]);
    expect(Object.keys(dopo).filter((k) => k.startsWith(MXGMN)).length).toBeGreaterThan(0);
    for (const s of ['landscaper', 'mason', 'architect'] as const) {
      expect(originalExamples(prima, s)).toBe('');
      expect(originalExamples(dopo, s)).not.toBe('');
    }
    for (const f of PRIMA_FILES) expect(prima[`prompts/agents/${f}`]).not.toBe(dopo[`prompts/agents/${f}`]);
    // Every other file is the seed's: the other trades read the same section in the two arms.
    const others = Object.keys(dopo).filter((k) => !k.startsWith(MXGMN) && !PRIMA_FILES.some((f) => k === `prompts/agents/${f}`));
    for (const k of others) expect(prima[k], k).toBe(dopo[k]);
    expect(sculptorSection(prima, 'mason')).toBe(sculptorSection(dopo, 'mason'));
    // What T535 taught is only in today's (the coin of the prl alone, «answer 4» of T500), the arms of T549 in both.
    expect(sculptorRole(dopo, 'landscaper')).not.toBe(sculptorRole(prima, 'landscaper'));
    expect(prima['prompts/agents/sculptor/landscaper.md']).toContain('## Arms');
  });

  it('i concetti sono delle classi che devono cambiare a ogni seme, e lo Scultore e l’Artista sono Opus 5.5', () => {
    expect(CONCETTI_A114.map((c) => c.req!.classe)).toEqual(['tree', 'bush', 'rock', 'building', 'structure']);
    expect(CONCETTI_A114[4]!.req).toMatchObject({ taglia: 'large', cellar: 1 });
    for (const k of ['simple', 'figure', 'structure', 'important', 'artist'] as const) expect(SCULPTORS_A114[k]).toBe('claude-opus-5-5');
  });
});

describe('T571 — la varianza ai semi del gioco e a semi lontani', () => {
  it('i semi del gioco sono quelli che il gioco dà alle istanze 1…6 (contratto 0.12), i lontani quelli di T539', () => {
    expect(SEMI_GIOCO).toEqual([1, 2, 3, 4, 5, 6].map(instanceSeed));
    expect(SEMI_LONTANI[0]).toBe((2654435761 >>> 1) || 1);
    expect(new Set([...SEMI_GIOCO, ...SEMI_LONTANI]).size).toBe(12);
  });

  it('un programma che tira a caso varia, uno senza caso no', () => {
    const tree = classOf('tree')!;
    const quercia = bundledFiles['models/quercia.xml']!;
    const m = measureProgram(quercia, tree, CONCETTI_A114[0]!.req, bundledFiles);
    expect(m.finiti).toBe(12);
    expect(m.gioco).toBeGreaterThan(0.05);
    expect(m.lontani).toBeGreaterThan(0.05);
    const fermo = '<sequence values="BW" size="10,10,10"><prl in="B" out="W"/></sequence>';
    const f = measureProgram(fermo, tree, CONCETTI_A114[0]!.req, bundledFiles);
    expect(f.gioco).toBe(0);
    expect(drawsAtRandom(f.costrutti)).toBe(false);
    expect(constructsOf('<sequence><one in="B" out="W"/><prl in="W" out="B" p="0.3"/><path from="B" to="W" on="." color="R"/></sequence>')).toEqual(['one', 'prl a moneta', 'path']);
  });
});

describe('T571 — lo Scultore e l’Artista sulla coda pagata coi crediti API', () => {
  it('ogni chiamata è una richiesta della coda del banco: la chiave solo al figlio, il costo dal registro della coda, la chiave in nessun file', async () => {
    const d = temp();
    const xml = path.join(d, 'p.xml');
    const log = path.join(d, 'log.jsonl');
    fs.writeFileSync(xml, '<sequence values="BA"><one in="B" out="A"/></sequence>');
    const queue = path.join(d, 'coda');
    const records: Array<{ usd?: number; task: string; specialty?: string }> = [];
    const ai = new ClaudeQueueAiModels({ dir: queue, api: { key: KEY, cap: 5, from: '(finta)' }, cmd: `node ${finta} ${xml} ${log} --model claude-opus-5-5`, effort: 'low' });
    ai.onCall = (r) => records.push(r);
    const out = await ai.text({ agent: 'sculptor', task: 'model.sculpt', system: 'Sei lo Scultore.', prompt: 'Un masso.', model: 'claude-opus-5-5', specialty: 'landscaper' });
    expect(out).toContain('<one in="B" out="A"/>');
    const vote = await ai.text({ agent: 'artist', task: 'model.judge', system: 'Sei l’Artista.', prompt: 'Giudica.', schema: { type: 'OBJECT', properties: { score: { type: 'NUMBER' } } }, images: ['data:image/png;base64,iVBORw0KGgo='], model: 'claude-opus-5-5' });
    expect(JSON.parse(vote).score).toBe(6);
    const l = readLedger(queue);
    expect(l.ultime.map((r) => r.task)).toEqual(['model.sculpt', 'model.judge']);
    expect(records.map((r) => r.task)).toEqual(['model.sculpt', 'model.judge']);
    expect(records[0]!.specialty).toBe('landscaper');
    expect(records[0]!.usd).toBeCloseTo(l.ultime[0]!.usd, 9);
    expect(records[0]!.usd).toBeGreaterThan(0);
    const seen = fs.readFileSync(log, 'utf8').trim().split('\n').map((x) => JSON.parse(x));
    expect(seen.map((s) => [s.model, s.effort, s.key, s.oauth, s.isolation, s.images])).toEqual([
      ['claude-opus-5-5', 'low', true, false, true, 0],
      ['claude-opus-5-5', 'low', true, false, true, 1],
    ]);
    for (const f of fs.readdirSync(queue)) expect(fs.readFileSync(path.join(queue, f), 'utf8')).not.toContain(KEY);
    expect(fs.readFileSync(log, 'utf8')).not.toContain(KEY);
    // A model that is not Claude's never goes to the queue.
    await expect(ai.text({ agent: 'sculptor', task: 'model.sculpt', system: 's', prompt: 'p', model: 'gemini-4-argon' })).rejects.toThrow(/sconosciuto/);
  }, 60_000);
});
