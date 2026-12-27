// V-083 (T789, ADR-0457): the libraries. Code many modules call, so it must reach nothing by itself (rule 1), be nobody's to rewrite from
// outside, lead to no other library, and never carry what one module does to another; what the validator lets in is what it says it is (rule 2).

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../../src/kernel/bundle';
import { LUA_FORBIDDEN, LUA_GLOBALS, LUA_LIMITS, LUA_TABLES } from '../../src/kernel/contract';
import { Kernel } from '../../src/kernel/kernel';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { taskMayWrite } from '../../src/kernel/coefficients';
import { memoryStore } from '../../src/kernel/repo';
import { Sandbox, type Host } from '../../src/kernel/sandbox';
import type { Manifest } from '../../src/kernel/types';
import { fakeHost } from '../helpers';

async function sandbox() {
  const fake = fakeHost();
  const calls: string[] = [];
  for (const [name, fn] of Object.entries(fake.host)) {
    if (name === 'fault' || typeof fn !== 'function') continue;
    (fake.host as unknown as Record<string, unknown>)[name] = (...args: unknown[]) => {
      calls.push(name);
      return (fn as (...a: unknown[]) => unknown)(...args);
    };
  }
  const sb = await Sandbox.create(fake.host as Host);
  let n = 0;
  const run = (body: string, uses: string[] = [], id = `prova.${n++}`) => {
    expect(sb.loadModule(id, `local M = {} function M.f() ${body} end return M`, id, uses)).toBeNull();
    const result = sb.run(id, 'f');
    return { result, fault: fake.faults[`module:${id}:f`] };
  };
  return { ...fake, calls, sb, run };
}

const library = (more: Partial<Manifest> = {}): Manifest => ({ id: 'lib.prova', name: 'Prova', kind: 'library', logic: 'logic.lua', exports: [{ name: 'f', args: 'n', returns: 'a number', doc: 'the same' }], ...more });
const F = 'local M = {} function M.f(n) return n end return M';

describe('V-083 le librerie', () => {
  it('V-083 una libreria non raggiunge l’Host: né le tabelle dell’API, né log, né i simboli delle rune, né ciò che è proibito', async () => {
    const { sb, run, calls } = await sandbox();
    const names = [...LUA_TABLES.filter((t) => t !== 'lib'), 'log', 'print', 'time', 'x', 'y', 'speed', 'carpet', ...LUA_FORBIDDEN, '_G', 'setmetatable', 'rawset', 'rawget', 'collectgarbage', 'coroutine', '__host', 'host'];
    expect(names).toEqual(expect.arrayContaining(LUA_GLOBALS.filter((g) => g.for === 'runes').map((g) => g.name)));
    expect(
      sb.loadLibrary(
        'lib.spy',
        `local M = {}
      function M.seen() local out = {} ${names.map((n) => `if ${n} ~= nil then out[#out + 1] = "${n}" end`).join(' ')} return table.concat(out, ",") end
      function M.call() return pcall(function() return world.player() end) end
      function M.reseed() return math.randomseed == nil end
      return M`,
      ),
    ).toBeNull();
    calls.length = 0;
    expect(run('return lib.spy.seen()', ['lib.spy']).result).toBe('');
    expect(run('return (lib.spy.call())', ['lib.spy']).result).toBe(false);
    expect(run('return lib.spy.reseed()', ['lib.spy']).result).toBe(true);
    expect(calls).toEqual([]);
  });

  it('V-083 non ne usa un’altra, e ciò che scrive fra i suoi nomi resta suo', async () => {
    const { sb, run } = await sandbox();
    expect(sb.loadLibrary('lib.one', 'local M = {} secret = 7 math.floor = nil string.rep = nil function M.f() return 1 end return M')).toBeNull();
    expect(sb.loadLibrary('lib.two', 'local M = {} function M.f() return lib.one == nil and secret == nil and math.floor(2.5) == 2 and lib.clamp(5, 0, 1) == 1 end return M')).toBeNull();
    expect(run('return lib.two.f() and lib.one.f() == 1 and secret == nil and math.floor(1.5) == 1 and ("a"):rep(2) == "aa"', ['lib.one', 'lib.two']).result).toBe(true);
  });

  it('V-083 non si scrive da fuori, sopra e dentro, con nessuna funzione della sandbox', async () => {
    const { sb, run } = await sandbox();
    expect(sb.loadLibrary('lib.cards', 'local M = { SUITS = { "a", "b" }, DEEP = { inner = { n = 1 } } } function M.f() return M.SUITS[1] .. #M.SUITS .. M.DEEP.inner.n end return M')).toBeNull();
    const ways = [
      'lib.cards.f = nil',
      'lib.cards.g = 1',
      'lib.cards = nil',
      'lib.clamp = nil',
      'lib.mine = {}',
      'lib.cards.SUITS[1] = "x"',
      'lib.cards.DEEP.inner.n = 2',
      'table.insert(lib.cards.SUITS, "c")',
      'table.remove(lib.cards.SUITS)',
      'table.sort(lib.cards.SUITS, function(a, b) return a > b end)',
      'table.move({ "z" }, 1, 1, 1, lib.cards.SUITS)',
      'for k in pairs(lib.cards) do lib.cards[k] = nil end',
      'local _, t = pairs(lib.cards) t.f = nil',
      'local _, t = ipairs(lib.cards.SUITS) t[1] = "x"',
      'local _, d = next(lib.cards.DEEP) d.n = 5',
    ];
    for (const w of ways) {
      const r = run(`${w} return "written"`, ['lib.cards']);
      expect(r.result, w).not.toBe('written');
      expect(r.fault, w).toMatch(/una libreria non si scrive/);
    }
    expect(run('return lib.cards.f() .. lib.clamp(5, 0, 1)', ['lib.cards']).result).toBe('a211');
    // A line on the carpet takes `lib` from the runes, never from a module.
    sb.setLine('0', 'lib = nil');
    sb.runLine('0');
    expect(run('return lib.clamp(5, 0, 1)').result).toBe(1);
  });

  it('V-083 ciò che un modulo ne fa non arriva a un altro: ognuno ha la sua copia', async () => {
    const { sb, run } = await sandbox();
    expect(sb.loadLibrary('lib.keeper', 'local M, kept, n = {}, { 1 }, 0 function M.count() n = n + 1 return n end function M.list() return kept end return M')).toBeNull();
    expect(run('lib.keeper.count() lib.keeper.list()[1] = "spoiled" return lib.keeper.count()', ['lib.keeper'], 'prova.first').result).toBe(2);
    expect(run('return lib.keeper.count() == 1 and lib.keeper.list()[1] == 1', ['lib.keeper'], 'prova.second').result).toBe(true);
  });

  it('V-083 una libreria che non finisce, o che non smette di allocare, è un guasto, mai un mondo fermo', async () => {
    const { sb, run } = await sandbox();
    expect(sb.loadLibrary('lib.loop', 'while true do end')).toMatch(/budget/);
    expect(sb.loadLibrary('lib.deep', 'local M = {} local t = M for i = 1, 1e9 do t.n = {} t = t.n end return M')).toBeTypeOf('string');
    // As deep as it can be made in a call, and a table inside itself.
    expect(sb.loadLibrary('lib.well', 'local M = {} local t = M for i = 1, 200000 do t.n = {} t = t.n end return M')).toBeTypeOf('string');
    expect(sb.loadLibrary('lib.ring', 'local M = {} M.me = M M.f = function() return 1 end return M')).toBeNull();
    expect(run('return lib.ring.me.me.f()', ['lib.ring']).result).toBe(1);
    // It runs on the budget of who calls it.
    expect(sb.loadLibrary('lib.slow', 'local M = {} function M.f() while true do end end return M')).toBeNull();
    expect(run('return lib.slow.f()', ['lib.slow']).fault).toMatch(/budget/);
    expect(run('return lib.clamp(3, 0, 1)').result).toBe(1);
  });

  it('V-083 il validatore: un uses che non esiste, i tetti, chi non può essere una libreria, un codice che cerca il mondo', async () => {
    const k = await Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai: new MockAiModels() });
    const parse = (m: unknown) => k.validator.parseManifest('modules/x/manifest.json', JSON.stringify(m)).errors.join('; ');
    const thing = (more: Partial<Manifest> = {}): Manifest => ({ id: 'obj.prova', name: 'Prova', kind: 'entity', appearance: { glyph: 'p', color: '#ffffff' }, logic: 'logic.lua', ...more });
    const forged = (m: Manifest, logic: string) => k.validator.validateForged(m, logic, new Set()).join('; ');
    const calls = (what: string) => `local M = {} function M.on_act() return tostring(${what}) end return M`;

    expect(forged(thing({ uses: ['lib.text'] }), calls('lib.text.fold("A")'))).toBe('');
    expect(forged(thing({ uses: ['lib.none'] }), calls('lib.none.f()'))).toMatch(/la libreria «lib\.none» non esiste/);
    expect(forged(thing({ uses: ['lib.none'] }), calls('1'))).toMatch(/la libreria «lib\.none» non esiste/);
    expect(forged(thing(), calls('lib.text.fold("A")'))).toMatch(/lib\.text non è una funzione di lib .* né una libreria che il modulo usa/);
    expect(forged(thing({ uses: ['lib.text'] }), calls('lib.text.shout("A")'))).toMatch(/lib\.text\.shout non esiste/);
    expect(forged(thing({ uses: ['world.nets'] }), calls('1'))).toMatch(/non è l'id di una libreria/);

    expect(parse(library())).toBe('');
    expect(parse(thing({ uses: Array.from({ length: LUA_LIMITS.libraries.uses.value + 1 }, (_, i) => `lib.a${i}`) }))).toMatch(/al più 8 librerie/);
    expect(parse(thing({ uses: ['lib.text', 'lib.text'] }))).toMatch(/due volte/);
    expect(parse(thing({ uses: 'lib.text' as unknown as string[] }))).toMatch(/uses deve essere una lista/);
    for (const id of ['lib.clamp', 'lib.Nome', 'lib.due-parole', 'mech.prova', 'lib.a.b']) expect(parse(library({ id })), id).toMatch(/libreria|id non valido/);
    expect(parse(thing({ id: 'lib.finta' }))).toMatch(/sono di una libreria/);
    expect(parse(library({ uses: ['lib.text'] }))).toMatch(/non ha uses/);
    expect(parse(library({ events: ['item:taken'], components: {} }))).toMatch(/non ha events, components/);
    const long = 'x'.repeat(LUA_LIMITS.libraries.doc.value + 1);
    expect(parse(library({ exports: [{ name: 'f', args: '', returns: 'x', doc: long }] }))).toMatch(/al più 200 caratteri/);
    expect(parse(library({ exports: Array.from({ length: LUA_LIMITS.libraries.exports.value + 1 }, (_, i) => ({ name: `f${i}`, args: '', returns: 'x', doc: 'x' })) }))).toMatch(/al più 24 funzioni/);

    const enters = (logic: string, m = library()) => k.validator.validateForged(m, logic, new Set(), { library: true }).join('; ');
    expect(enters(F)).toBe('');
    // The Forge makes none by itself: only a bundle does.
    expect(k.validator.validateForged(library(), F, new Set()).join()).toMatch(/la Fucina non può creare moduli di tipo library/);
    expect(enters('local M = {} function M.f(n) return world.player() end return M')).toMatch(/world\.player: una libreria non vede il mondo/);
    expect(enters('local M = {} function M.f(n) return lib.text.fold(n) end return M')).toMatch(/lib\.text: una libreria non vede .* un'altra libreria/);
    expect(enters('local M = {} function M.f(n) return os.time() end return M')).toMatch(/os non è disponibile/);
    expect(enters('local M = {} return M')).toMatch(/non ha M\.f/);
    expect(enters('local M = {} function M.f(n) return n end function M.hidden() end return M')).toMatch(/ha M\.hidden ma exports non la dice/);
  });

  it('V-083 il Concilio ne scrive solo in un pacchetto', () => {
    for (const t of ['forge.concept', 'forge.physics', 'forge.code', 'content.items']) expect(taskMayWrite(t, 'modules/lib.text/manifest.json'), t).toBe(false);
    expect(taskMayWrite('mechanic.design', 'modules/lib.nuova/logic.lua')).toBe(true);
  });
});
