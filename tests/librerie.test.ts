// The libraries (T789, ADR-0457): the pure functions every module finds in `lib`, the modules of kind `library` and who uses them, from the
// sandbox to a bundle of the Council. What a library must never do is in tests/sicurezza/librerie.test.ts.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { mechanicDraft, type MechanicAnswer } from '../src/kernel/agents/mechanics';
import { MockAiModels } from '../src/kernel/ai/mock';
import { normName } from '../src/kernel/content';
import { Kernel } from '../src/kernel/kernel';
import { librariesIn, libraryCalls } from '../src/kernel/libraries';
import { memoryStore } from '../src/kernel/repo';
import { Sandbox, type Host } from '../src/kernel/sandbox';
import { PER_WANDERER } from '../src/kernel/wanderers';
import { playerFiles } from '../src/session/files';
import type { FileMap, Manifest } from '../src/kernel/types';
import { fakeHost } from './helpers';

const manifestIn = (files: FileMap, id: string): Manifest => JSON.parse(files[`modules/${id}/manifest.json`]);

async function sandbox() {
  const fake = fakeHost();
  const sb = await Sandbox.create(fake.host as Host);
  let n = 0;
  /** What `body` returns, in a module of its own that uses these libraries. */
  const run = (body: string, uses: string[] = [], ...args: unknown[]) => {
    const id = `prova.${n++}`;
    expect(sb.loadModule(id, `local M = {} function M.f(a, b) ${body} end return M`, id, uses)).toBeNull();
    const result = sb.run(id, 'f', ...args);
    expect(fake.faults[`module:${id}:f`], body).toBeUndefined();
    return result;
  };
  return { ...fake, sb, run };
}

describe('le funzioni pure di lib', () => {
  it('clamp, lerp, dist, dir8 e pick, anche su ciò che non è un numero', async () => {
    const { run, sb } = await sandbox();
    expect(run('return { lib.clamp(-3, 0, 10), lib.clamp(4, 0, 10), lib.clamp(99, 0, 10), lib.clamp(0/0, 0, 100) }')).toEqual([0, 4, 10, 100]);
    expect(run('return { lib.lerp(2, 6, 0), lib.lerp(2, 6, 0.5), lib.lerp(2, 6, 1), lib.dist(0, 0, 3, 4) }')).toEqual([2, 4, 6, 5]);
    // `y` grows to the south, as everywhere in the world.
    expect(run('return { lib.dir8(0, -1), lib.dir8(1, -1), lib.dir8(5, 0), lib.dir8(1, 1), lib.dir8(0, 1), lib.dir8(-1, 1), lib.dir8(-1, 0), lib.dir8(-1, -1) }')).toEqual(['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']);
    expect(run('return lib.dir8(0, 0) == nil and lib.dir8(0/0, 1) == nil')).toBe(true);
    expect(run('local l = { "a", "b", "c" } return { lib.pick(l, 0), lib.pick(l, 0.5), lib.pick(l, 0.999), lib.pick(l, 1), lib.pick(l, -4), lib.pick(l, 0/0) }')).toEqual(['a', 'b', 'c', 'c', 'a', 'a']);
    expect(run('return lib.pick({}, 0.3) == nil and lib.pick({}) == nil')).toBe(true);
    // Without a number, by chance: the generator the kernel seeds.
    const draw = () => {
      sb.seed(7);
      return run('local l, out = { 1, 2, 3, 4, 5, 6, 7, 8, 9 }, {} for i = 1, 6 do out[i] = lib.pick(l) end return out');
    };
    expect(draw()).toEqual(draw());
  });

  it('contents: ciò che c’è in una borsa coi posti vuoti, con ciò che è nelle borse dentro, e in un contenitore', async () => {
    const { run } = await sandbox();
    const bag = { slots: [null, { item: 'item.pane', count: 2 }, null, { item: 'item.sacca', count: 1, inv: { slots: [{ item: 'item.pane', count: 1 }, null], equipped: null } }, null], equipped: null };
    const all = [{ item: 'item.pane', count: 3 }, { item: 'item.sacca', count: 1 }];
    expect(run('return lib.contents(a)', [], bag)).toEqual(all);
    expect(run('return lib.contents(a)', [], { inv: bag, loot: 'cassa', filled: true })).toEqual(all);
    expect(run('return #lib.contents(nil) + #lib.contents(3) + #lib.contents({})')).toBe(0);
  });

  it('su un mondo vero dice ciò che il viandante porta', async () => {
    const k = await Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai: new MockAiModels() });
    const item = [...k.content.items.keys()][0];
    k.give(item, 3);
    expect(k.sandbox.loadModule('prova.borsa', 'local M = {} function M.f(u) return lib.contents(ecs.get(u, "inventory")) end return M')).toBeNull();
    const had = k.sandbox.run('prova.borsa', 'f', k.wandererEntity) as Array<{ item: string; count: number }>;
    expect(had.find((e) => e.item === item)?.count).toBeGreaterThanOrEqual(3);
  });
});

describe('una libreria', () => {
  const CARDS = 'local M = { SUITS = { "coppe", "denari" }, MAX = 10 }\nfunction M.worth(n) return lib.clamp(n, 1, M.MAX) end\nreturn M';

  it('chi la usa la trova in lib, si legge come una tabella e si dà al kernel intera', async () => {
    const { sb, run } = await sandbox();
    expect(sb.loadLibrary('lib.cards', CARDS)).toBeNull();
    const uses = ['lib.cards'];
    expect(run('return lib.cards.worth(40) + lib.clamp(5, 0, 1)', uses)).toBe(11);
    expect(run('return { #lib.cards.SUITS, table.concat(lib.cards.SUITS, "+"), (next(lib.cards.SUITS)), type(lib.cards) }', uses)).toEqual([2, 'coppe+denari', 1, 'table']);
    expect(run('local n = 0 for _, s in ipairs(lib.cards.SUITS) do n = n + #s end for k in pairs(lib.cards) do n = n + 100 end return n', uses)).toBe(311);
    // What a table nobody writes shows crosses to the kernel, alone and inside another.
    expect(run('return lib.cards.SUITS', uses)).toEqual(['coppe', 'denari']);
    expect(run('return { suits = lib.cards.SUITS, n = 1 }', uses)).toEqual({ suits: ['coppe', 'denari'], n: 1 });
    // Who does not say it uses it does not have it.
    expect(run('return lib.cards == nil')).toBe(true);
  });

  it('una che non c’è, o che non si carica, è il motivo per cui il modulo non si carica', async () => {
    const { sb } = await sandbox();
    expect(sb.loadModule('prova.a', 'return {}', 'a', ['lib.none'])).toMatch(/«lib\.none» non c'è o non si carica/);
    expect(sb.loadLibrary('lib.rotta', 'return 3')).toMatch(/deve restituire una tabella/);
    expect(sb.loadLibrary('lib.rotta', 'local M = {')).toMatch(/lib\.rotta/);
    expect(sb.loadModule('prova.a', 'return {}', 'a', ['lib.rotta'])).toMatch(/non c'è o non si carica/);
  });

  it('i nomi che un codice usa: il kernel ne ricava uses', () => {
    expect(librariesIn('local w = lib.text.words(s) -- lib.commento.f()\nlocal d = lib.dist(0, 0, 1, 1) + lib . cards.worth(2)\nlog("lib.detta.f()", self.lib.altra)')).toEqual(['lib.text', 'lib.cards']);
    expect(librariesIn('local lib = { mine = {} }\nlib.mine.f = 1')).toEqual([]);
    expect(libraryCalls('lib.text.words(a) lib.text.fold(b) lib.cards.worth(1)', 'lib.text')).toEqual(['words', 'fold']);
  });
});

describe('lib.text, la libreria del seme', () => {
  it('è di due moduli del seme, che non si riscrivono più ciò che fa', () => {
    expect(manifestIn(bundledFiles, 'lib.text')).toMatchObject({ kind: 'library' });
    expect(manifestIn(bundledFiles, 'lib.text').origin).toBeUndefined();
    for (const id of ['world.outfits', 'world.calendar']) expect(manifestIn(bundledFiles, id).uses, id).toEqual(['lib.text']);
    // Nor does any write `clamp` again.
    for (const [path, src] of Object.entries(bundledFiles)) if (path.endsWith('.lua')) expect(src, path).not.toMatch(/function\s+clamp\b/);
    // `uses` is what the code calls, in every module of the seed.
    for (const path of Object.keys(bundledFiles).filter((p) => p.endsWith('/manifest.json'))) {
      const m = JSON.parse(bundledFiles[path]) as Manifest;
      const src = bundledFiles[path.replace('manifest.json', 'logic.lua')];
      if (src !== undefined && m.kind !== 'library') expect(librariesIn(src), m.id).toEqual(m.uses ?? []);
    }
  });

  it('le parole sono quelle che il kernel trova in un nome', async () => {
    const { sb, run } = await sandbox();
    expect(sb.loadLibrary('lib.text', bundledFiles['modules/lib.text/logic.lua'])).toBeNull();
    for (const s of ['Il Fabbro di Città', 'Però, ANCHE qui: è così?', 'cappa n3ra', ''])
      expect(run('return table.concat(lib.text.words(a, { il = true, di = true }), " ")', ['lib.text'], s), s).toBe(normName(s).split(/[^a-z]+/).filter(Boolean).join(' '));
    expect(run('return lib.text.fold(a) == lib.text.fold(b)', ['lib.text'], 'BONOMBÒ', 'bonombo')).toBe(true);
    expect(run('return lib.text.clean(a, 8)', ['lib.text'], '  <b>perché\nno</b> ')).toBe('b perché');
    expect(run('return lib.text.clean(nil)', ['lib.text'])).toBe('');
  });

  it('una libreria cambiata ricarica chi la usa; tolta, chi la usa ha un guasto', async () => {
    const k = await Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai: new MockAiModels() });
    const files = {
      ...k.files,
      'modules/lib.numbers/manifest.json': JSON.stringify({ id: 'lib.numbers', name: 'Numeri', kind: 'library', logic: 'logic.lua', exports: [{ name: 'twice', args: 'n', returns: 'a number', doc: 'two of it' }] }),
      'modules/lib.numbers/logic.lua': 'local M = {} function M.twice(n) return n * 2 end return M',
      'modules/mech.conta/manifest.json': JSON.stringify({ id: 'mech.conta', name: 'Conta', kind: 'data', logic: 'logic.lua', uses: ['lib.numbers'] }),
      'modules/mech.conta/logic.lua': 'local M = {} function M.f(n) return lib.numbers.twice(n) end return M',
    };
    k.applyFiles(files);
    expect(k.sandbox.run('mech.conta', 'f', 4)).toBe(8);
    k.applyFiles({ ...files, 'modules/lib.numbers/logic.lua': 'local M = {} function M.twice(n) return n + n + 1 end return M' });
    expect(k.sandbox.run('mech.conta', 'f', 4)).toBe(9);
    const { 'modules/lib.numbers/logic.lua': _l, 'modules/lib.numbers/manifest.json': _m, ...without } = files;
    k.applyFiles(without);
    expect(k.faults.get('module:mech.conta:load')?.message).toMatch(/«lib\.numbers» non c'è/);
    k.applyFiles(files);
    expect(k.faults.has('module:mech.conta:load')).toBe(false);
    expect(k.sandbox.run('mech.conta', 'f', 4)).toBe(8);
  });

  it('a un client non arriva niente di una libreria, e nessun sistema che esegue ne usa una', () => {
    expect(Object.keys(playerFiles(bundledFiles)).filter((p) => p.includes('/lib.'))).toEqual([]);
    for (const id of PER_WANDERER) if (bundledFiles[`modules/${id}/manifest.json`]) expect(manifestIn(bundledFiles, id).uses, id).toBeUndefined();
  });

  it('l’Ingegnere la legge nella richiesta, non nel riferimento che la cache serve', async () => {
    const k = await Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai: new MockAiModels() });
    const c = k.engineerContext('una sedia');
    expect(c.libraries.map((l) => l.split('(')[0])).toEqual(['lib.line.due', 'lib.line.said', 'lib.line.toward', 'lib.text.fold', 'lib.text.words', 'lib.text.clean']);
    expect(c.text).toContain('lib.text.words(s, skip) → a list');
    expect(c.text.length).toBeLessThanOrEqual(4800);
    // To who mends a module, the libraries that module uses.
    expect(k.engineerContext('una sedia', []).libraries).toEqual([]);
  });
});

describe('la libreria di un pacchetto', () => {
  const LOGIC = 'local M = {}\nfunction M.price(n) return lib.clamp(n * 3, 0, 20) end\nreturn M';
  const LIBRARY = { name: 'tariff', functions: [{ name: 'price', args: 'n', returns: 'a number', doc: 'what n tickets cost' }], logic: LOGIC };

  async function world(change: (mock: MechanicAnswer) => MechanicAnswer) {
    const models = new MockAiModels();
    models.corruptRate = 0;
    const real = models.text.bind(models);
    const asked: string[] = [];
    models.text = async (call) => {
      const text = await real(call);
      if (call.task !== 'mechanic.design') return text;
      asked.push(call.prompt);
      return JSON.stringify(change(JSON.parse(text)));
    };
    return { k: await Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai: models }), models, asked };
  }
  /** The mock's lottery, whose system and stall share a library. */
  const shared = (mock: MechanicAnswer, library: unknown = LIBRARY): MechanicAnswer => {
    const call = (logic: string) => logic.replace('local M = {}', 'local M = {}\nfunction M.cost(n) return lib.tariff.price(n) end');
    return { ...mock, library, logic: call(String(mock.logic)), things: (mock.things as Array<Record<string, unknown>>).map((t) => ({ ...t, logic: call(String(t.logic)) })) };
  };

  it('entra coi suoi moduli, che dicono di usarla senza che il modello lo scriva, e se ne va con loro', async () => {
    const { k } = await world((m) => shared(m));
    const r = await k.forgeMechanic('la lotteria del borgo');
    expect(r.ok, r.summary).toBe(true);
    expect(r.summary).not.toContain('tariff');
    expect(manifestIn(k.files, 'lib.tariff')).toMatchObject({ kind: 'library', bundle: 'lotteria', origin: 'agente', exports: LIBRARY.functions });
    for (const id of ['mech.lotteria', 'obj.banco-della-lotteria']) {
      expect(manifestIn(k.files, id).uses, id).toEqual(['lib.tariff']);
      expect(k.sandbox.run(id, 'cost', 4), id).toBe(12);
    }
    expect(k.faults.list().filter((f) => f.key.includes('lotteria') || f.key.includes('tariff'))).toEqual([]);
    // It is of its bundle: who writes another module does not read of it, and cannot use it.
    expect(k.engineerContext('un banco').text).not.toContain('tariff');
    const other: Manifest = { id: 'obj.altro', name: 'Altro', kind: 'entity', appearance: { glyph: 'a', color: '#ffffff' }, logic: 'logic.lua', uses: ['lib.tariff'] };
    expect(k.validator.validateForged(other, 'local M = {} function M.on_act() return tostring(lib.tariff.price(1)) end return M', new Set()).join()).toMatch(/è del pacchetto «lotteria»/);
    const gone = k.withdrawBundle('lotteria');
    expect(gone.ok).toBe(true);
    expect(Object.keys(k.files).some((p) => p.includes('tariff'))).toBe(false);
  });

  it('torna all’Ingegnere col motivo: un nome del mondo, una che nessuno usa, una funzione che non ha', async () => {
    const taken = await world((m) => shared(m, { ...LIBRARY, name: 'text' }));
    expect((await taken.k.forgeMechanic('la lotteria del borgo')).ok).toBe(false);
    expect(taken.asked[1]).toMatch(/il mondo ha già «lib\.text»/);
    expect(taken.k.files['modules/lib.text/logic.lua']).toBe(bundledFiles['modules/lib.text/logic.lua']);
    const idle = await world((m) => ({ ...m, library: LIBRARY }));
    expect((await idle.k.forgeMechanic('la lotteria del borgo')).ok).toBe(false);
    expect(idle.asked[1]).toMatch(/nessun modulo del pacchetto usa la libreria «lib\.tariff»/);
    const none = await world((m) => shared(m, { ...LIBRARY, functions: [{ ...LIBRARY.functions[0], name: 'cost' }], logic: LOGIC.replace('M.price', 'M.cost') }));
    expect((await none.k.forgeMechanic('la lotteria del borgo')).ok).toBe(false);
    expect(none.asked[1]).toMatch(/lib\.tariff\.price non esiste \(lib\.tariff ha: cost\)/);
  });

  it('una libreria vuota di un modello che riempie ogni campo non è una libreria', () => {
    expect(mechanicDraft({ library: { name: '', functions: [], logic: '' } }, 'x').library).toBeUndefined();
    expect(mechanicDraft({}, 'x').library).toBeUndefined();
  });

  it('un errore dentro la libreria lo ripara l’Ingegnere lì, non in chi l’ha chiamata', async () => {
    const { k, models } = await world((m) => shared(m));
    expect((await k.forgeMechanic('la lotteria del borgo')).ok).toBe(true);
    const before = k.files['modules/mech.lotteria/logic.lua'];
    const real = models.text;
    let told = '';
    models.text = async (call) => {
      if (call.task !== 'forge.fix') return real(call);
      told = call.prompt;
      return JSON.stringify({ logic: 'local M = {}\nfunction M.price(n) return lib.clamp((n or 0) * 3, 0, 20) end\nreturn M' });
    };
    expect(await k.repairGenerated('module:mech.lotteria:cost', 'modules/lib.tariff/logic.lua:2: attempt to perform arithmetic on a nil value')).toBe(true);
    expect(told).toContain('The module lib.tariff');
    expect(k.files['modules/lib.tariff/logic.lua']).toContain('(n or 0)');
    expect(k.files['modules/mech.lotteria/logic.lua']).toBe(before);
    expect(k.sandbox.run('mech.lotteria', 'cost')).toBe(0);
  });
});
