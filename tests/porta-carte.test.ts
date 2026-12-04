// The best cards of a universe of before in one born again from the seed (T638, ADR-0319): `npm run genera -- <universo> --porta <vecchio>`.
// Offline: two universes of the contract 0.12 on the disk, a universe of today generated from the seed by the offline models.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import { emptyUsage, type AiModels, type TextCall } from '../src/kernel/ai/models';
import type { WeeklyUsage } from '../src/kernel/deferred';
import { bundledFiles } from '../src/kernel/bundle';
import { prepareUniverse } from '../src/kernel/universes';
import { KERNEL_VERSION } from '../src/kernel/version';
import { generateUniverse, parseArgs } from '../tools/generazione/genera';
import { oldUniverse, portCards, portSummary } from '../tools/generazione/porta';
// @ts-expect-error generatore.mjs is untyped plain JS
import { withPort } from '../tools/pipeline/generatore.mjs';

class FakeQueue implements AiModels {
  readonly name = 'abbonamento-claude';
  readonly usage = emptyUsage();
  limits = { text: Infinity };
  onCall?: AiModels['onCall'];
  private mock = new MockAiModels();
  async text(call: TextCall): Promise<string> {
    this.usage.text++;
    return this.mock.text(call);
  }
}
const still = async (): Promise<WeeklyUsage> => ({ usato: 30, reset: '2026-11-12T08:00:00.000Z' });

const SEED_INDEX = JSON.parse(readFileSync('universe/models/index.json', 'utf8'));
const seedXml = (id: string) => readFileSync(`universe/models/${id}.xml`, 'utf8');
const stamp = { author: 'sculptor', payer: 'comune', holder: 'me' };

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'quine-porta-'));
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
});

/** A universe of before on the disk: its universe.json of the kernel `kernel` and a library of these entries, each with a seed's program. */
function oldOne(name: string, entries: Record<string, { from: string; entry: Record<string, unknown> }>, kernel = '0.12.13') {
  const root = path.join(dir, name);
  mkdirSync(path.join(root, 'models'), { recursive: true });
  const v = kernel.split('.');
  writeFileSync(path.join(root, 'universe.json'), JSON.stringify({ name, kernel, kernels: { from: `${v[0]}.${v[1]}` } }, null, 2) + '\n');
  writeFileSync(path.join(root, 'models', 'index.json'), JSON.stringify(Object.fromEntries(Object.entries(entries).map(([id, e]) => [id, e.entry])), null, 1) + '\n');
  for (const [id, e] of Object.entries(entries)) writeFileSync(path.join(root, 'models', `${id}.xml`), seedXml(e.from));
}

/** Two universes of the contract 0.12: the good cards, the poor ones, the structures and the buildings, a model without a card, a part alone. */
function twoOld() {
  oldOne('vecchio-012', {
    'botte-intagliata': { from: 'barile', entry: { class: 'furniture', name: 'Botte intagliata', score: 8, card: stamp } },
    'botte-storta': { from: 'barile', entry: { class: 'furniture', name: 'Botte storta', score: 4, card: stamp } },
    'betulla-d-argento': { from: 'betulla', entry: { class: 'tree', name: 'Betulla d’argento', score: 6, card: stamp } },
    'torre-del-porto': { from: 'fattoria', entry: { class: 'structure', size: 'large', name: 'Torre del porto', score: 9, card: stamp } },
    'pozzo-di-pietra': { from: 'pozzo', entry: { class: 'building', name: 'Pozzo di pietra', score: 9, card: stamp } },
    'botte-senza-carta': { from: 'barile', entry: { class: 'furniture', name: 'Botte del seme', score: 9 } },
    'part-doga-0a1b2c3d': { from: 'barile', entry: { class: 'furniture', name: 'Doga', score: 9, part: true, specialty: 'furniture', card: stamp } },
    'canto-del-molo': { from: 'sound-melodic-path', entry: { ...SEED_INDEX['sound-melodic-path'], name: 'Canto del molo', score: 7, card: stamp } },
  });
  oldOne('altro-012', {
    'botte-intagliata': { from: 'barile', entry: { class: 'furniture', name: 'Un’altra botte', score: 6, card: stamp } },
    'quercia-antica': { from: 'quercia', entry: { class: 'tree', name: 'Quercia antica', score: 7, card: stamp } },
  });
}

const seedFiles = () => prepareUniverse({ ...bundledFiles }, bundledFiles).files;
const indexOf = (name: string) => JSON.parse(readFileSync(path.join(dir, name, 'models', 'index.json'), 'utf8'));
const git = (name: string, ...args: string[]) => execFileSync('git', args, { cwd: path.join(dir, name), encoding: 'utf8' });

describe('le carte di prima nella rigenerazione dal seme (T638)', () => {
  it('un universo di prima: della stessa era e di un contratto non dopo, portato al contratto di oggi; un’altra era o un contratto dopo no', async () => {
    twoOld();
    const old = await oldUniverse(dir, 'vecchio-012');
    expect('files' in old && JSON.parse(old.files['universe.json']).kernel).toBe(KERNEL_VERSION);
    oldOne('futuro', {}, '0.99.0');
    expect(await oldUniverse(dir, 'futuro')).toEqual({ reason: expect.stringMatching(/dopo questo/) });
    oldOne('altra-era', {}, '1.0.0');
    expect(await oldUniverse(dir, 'altra-era')).toEqual({ reason: expect.stringMatching(/un'altra era/) });
    expect(await oldUniverse(dir, 'non-c-e')).toEqual({ reason: expect.stringMatching(/non c'è/) });
  });

  it('le carte buone delle classi piccole, le migliori prima e un id una volta; niente strutture, edifici, modelli senza carta, parti da sole né voti bassi', async () => {
    twoOld();
    const r = await portCards(dir, seedFiles(), false, { from: ['vecchio-012', 'altro-012'] });
    expect(r.refused).toEqual([]);
    expect(r.cards.map((c) => `${c.from}/${c.id}`)).toEqual(['vecchio-012/botte-intagliata', 'vecchio-012/canto-del-molo', 'altro-012/quercia-antica', 'vecchio-012/betulla-d-argento']);
    const index = JSON.parse(r.changes['models/index.json']);
    // As a brought card (ADR-0170): where it came from, its holder the master (the wanderer alone before anyone), one more link in its chain.
    expect(index['botte-intagliata']).toMatchObject({ class: 'furniture', name: 'Botte intagliata', score: 8, brought: 'vecchio-012', card: { author: 'sculptor', payer: 'comune', holder: 'me', origins: [{ holder: 'me', universe: 'vecchio-012' }] } });
    expect(index['canto-del-molo']).toMatchObject({ class: 'suono', name: 'Canto del molo', brought: 'vecchio-012' });
    expect(r.changes['models/botte-intagliata.xml']).toBe(seedXml('barile'));
    // What the seed has stays as it was.
    expect(index.barile).toEqual(SEED_INDEX.barile);
    for (const no of ['botte-storta', 'torre-del-porto', 'pozzo-di-pietra', 'botte-senza-carta', 'part-doga-0a1b2c3d']) expect(index[no]).toBeUndefined();
    expect(Object.keys(r.changes).filter((p) => !p.startsWith('models/'))).toEqual([]);
    expect(portSummary(r)).toEqual(['carte di prima: 4, voto medio 7.0', '  tree: 2, voto medio 6.5', '  furniture: 1, voto medio 8.0', '  suono: 1, voto medio 7.0']);
  });

  it('il voto e il massimo: --voto alza la soglia, --porta-max e la metà di ai.maxModels tengono le migliori', async () => {
    twoOld();
    const strict = await portCards(dir, seedFiles(), false, { from: ['vecchio-012', 'altro-012'], voto: 7.5 });
    expect(strict.cards.map((c) => c.id)).toEqual(['botte-intagliata']);
    const loose = await portCards(dir, seedFiles(), false, { from: ['vecchio-012'], voto: 0 });
    expect(loose.cards.map((c) => c.id)).toContain('botte-storta');
    expect(loose.cards.map((c) => c.id)).not.toContain('torre-del-porto');
    expect((await portCards(dir, seedFiles(), false, { from: ['vecchio-012', 'altro-012'], max: 2 })).cards.map((c) => c.id)).toEqual(['botte-intagliata', 'canto-del-molo']);
    const few = seedFiles();
    few['universe.json'] = JSON.stringify({ ...JSON.parse(few['universe.json']), ai: { ...JSON.parse(few['universe.json']).ai, maxModels: 3 } });
    expect((await portCards(dir, few, false, { from: ['vecchio-012', 'altro-012'] })).cards).toHaveLength(1);
    // A universe with its Genesis behind it takes nothing; an old universe that does not read stops the choice before anything.
    expect(await portCards(dir, seedFiles(), true, { from: ['vecchio-012'] })).toMatchObject({ cards: [], changes: {}, skipped: expect.stringMatching(/Genesi/) });
    expect(await portCards(dir, seedFiles(), false, { from: ['nessuno'] })).toMatchObject({ cards: [], changes: {}, skipped: expect.stringMatching(/non c'è/) });
  });

  it('npm run genera -- --porta: le carte in un commit del kernel prima della Genesi; di nuovo, a Genesi fatta, nulla', async () => {
    twoOld();
    const lines: string[] = [];
    const out = await generateUniverse({ name: 'nuovo', dir, queue: new FakeQueue(), weekly: still, luoghi: 0, modelli: 0, brani: 0, libreria: 0, partita: 'multiplayer', porta: ['vecchio-012', 'altro-012'], log: (l) => lines.push(l) });
    expect(out).toEqual({ esito: 'finito', fatti: ['genesi'] });
    expect(lines, lines.join(' | ')).toContain('carte di prima: 4, voto medio 7.0');
    const index = indexOf('nuovo');
    for (const id of ['botte-intagliata', 'quercia-antica', 'canto-del-molo', 'betulla-d-argento']) expect(index[id]?.brought).toMatch(/-012$/);
    expect(index['torre-del-porto']).toBeUndefined();
    const log = git('nuovo', 'log', '--format=%an|%s').trim().split('\n').reverse();
    const brought = log.findIndex((l) => /^Kernel\|carte portate prima della Genesi/.test(l));
    expect(brought).toBeGreaterThan(-1);
    expect(log.findIndex((l) => /\|genesi: /.test(l))).toBeGreaterThan(brought);
    // The commit of the cards touches models/ only.
    const hash = git('nuovo', 'log', '--format=%H', '--grep=^carte portate prima della Genesi').trim();
    expect(git('nuovo', 'show', '--name-only', '--format=', hash).trim().split('\n').every((p) => p.startsWith('models/'))).toBe(true);

    // Again, as the generator does at every run: the Genesis is behind, nothing is brought and the generation goes on.
    lines.length = 0;
    const before = indexOf('nuovo');
    const again = await generateUniverse({ name: 'nuovo', dir, queue: new FakeQueue(), weekly: still, luoghi: 0, modelli: 0, brani: 0, libreria: 0, partita: 'multiplayer', porta: ['vecchio-012', 'altro-012', 'nessuno'], log: (l) => lines.push(l) });
    expect(again.esito).toBe('finito');
    expect(lines.join('\n')).toMatch(/carte di prima: nessuna \(la Genesi è già fatta/);
    expect(git('nuovo', 'log', '--format=%H', '--grep=^carte portate').trim().split(/\r?\n/)).toHaveLength(1);
    expect(indexOf('nuovo')).toEqual(before);
  }, 180_000);

  it('un universo di prima che non si legge, prima della Genesi, ferma il comando: niente Genesi senza le sue carte', async () => {
    const q = new FakeQueue();
    const out = await generateUniverse({ name: 'senza', dir, queue: q, weekly: still, luoghi: 0, modelli: 0, brani: 0, libreria: 0, porta: ['neapolis-012'] });
    expect(out).toMatchObject({ esito: 'errore', motivo: expect.stringMatching(/--porta: «neapolis-012» non c'è/) });
    expect(q.usage.text).toBe(0);
  });

  it('--prova elenca senza scrivere nulla, nemmeno l’universo', async () => {
    twoOld();
    const lines: string[] = [];
    const out = await generateUniverse({ name: 'nuovo', dir, porta: ['vecchio-012'], prova: true, log: (l) => lines.push(l) });
    expect(out).toEqual({ esito: 'finito', motivo: 'prova: nulla è scritto', fatti: [] });
    expect(lines).toContain('  + vecchio-012/botte-intagliata «Botte intagliata» (furniture, voto 8)');
    expect(existsSync(path.join(dir, 'nuovo'))).toBe(false);
    expect(existsSync(path.join(dir, '.generation'))).toBe(false);
  });

  it('le parole del comando, e il generatore della pipeline che le passa', () => {
    const o = parseArgs(['neapolis', '--tema', 'moderno', '--partita', 'multigiocatore', '--porta', 'neapolis-012,altro', '--voto', '7', '--porta-max', '12', '--prova']);
    expect(o).toMatchObject({ name: 'neapolis', porta: ['neapolis-012', 'altro'], voto: 7, portaMax: 12, prova: true });
    expect(parseArgs(['neapolis', '--porta', 'neapolis'])).toMatch(/porta:/);
    expect(parseArgs(['neapolis', '--porta', 'Non Valido'])).toMatch(/porta:/);
    expect(parseArgs(['neapolis', '--voto', '7'])).toMatch(/valgono con --porta/);
    expect(parseArgs(['neapolis', '--porta', 'a', '--voto', '11'])).toMatch(/voto/);
    expect(parseArgs(['neapolis', '--rigenera', 'modelli', '--prova'])).toMatch(/--prova/);

    const cmd = ['npm', 'run', 'genera', '--', '{universo}', '--tema', '{ambientazione}'];
    expect(withPort(cmd, { universo: 'neapolis' })).toEqual(cmd);
    expect(withPort(cmd, { universo: 'neapolis', porta: 'neapolis-012' })).toEqual([...cmd, '--porta', 'neapolis-012']);
    expect(withPort(cmd, { universo: 'neapolis', porta: 'a-012,b-012', portaVoto: 7 })).toEqual([...cmd, '--porta', 'a-012,b-012', '--voto', '7']);
    expect(withPort([...cmd, '--porta', '{porta}'], { universo: 'neapolis' })).toEqual(cmd);
    expect(withPort([...cmd, '--porta', '{porta}'], { universo: 'neapolis', porta: 'x' })).toEqual([...cmd, '--porta', 'x']);
    expect(withPort(cmd, { universo: 'neapolis', porta: 'a; rm -rf' })).toBeUndefined();
  });
});
