// What a module asks the Council (T786, ADR-0426; primitive R of T183): `council.ask(kind, data)` gives a ticket at once and the answer
// comes later, as the event `council:answer`, to the module that asked. Three kinds: a choice among options (Jev, with the module's rule as
// the floor), a line somebody says, a short text. What bounds it (who pays, the ceilings, the route of its free text) is held by the suite
// of the vulnerabilities (`sicurezza/domande-lua.test.ts`, V-068); here, that it works.

import { describe, expect, it } from 'vitest';
import { ASK_FORMS, ASK_KINDS, ASK_MOODS, ASK_REASONS, engineerReference, LUA_ASKS, LUA_LIMITS } from '../src/kernel/contract';
import { askKey, Asks, readAsk, savedAsks } from '../src/kernel/asks';
import { CENSUS, COEFFICIENT_INFO, hourlyEstimate, repairCoefficients } from '../src/kernel/coefficients';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { ask, ASKER, asking, bootAsking, BYSTANDER, Deciding, DT, heard, lastAnswer, passHour, Told, until } from './domande-lua';
import { singleton } from './eventi';

const L = LUA_LIMITS.council;

describe('chiedere al Concilio da Lua', () => {
  it('una battuta: il biglietto subito, la risposta dopo come evento, al solo modulo che ha chiesto', async () => {
    const ai = new Told();
    const k = await bootAsking({ ai, modules: { 'prova.astante': BYSTANDER } });
    const me = k.wandererAt('me')!.entity;
    const ticket = ask(k, 'say', me, undefined, undefined, 'glad');
    expect(ticket).toMatch(/^q[a-z0-9]+$/);
    // Lua never waits: nothing was heard inside the call, and the ticket is open.
    expect(heard(k).heard).toBe(0);
    expect(k.asks.count(ASKER)).toBe(1);
    await until(k, 1);
    const a = lastAnswer(k)!;
    expect(a).toMatchObject({ ticket, kind: 'say', ok: true, by: 'council' });
    expect(typeof a.answer).toBe('string');
    expect(a.answer.length).toBeGreaterThan(0);
    expect(a.answer.length).toBeLessThanOrEqual(L.line.value);
    expect(typeof a.time).toBe('number');
    expect(k.asks.count()).toBe(0);
    // One call, of its task, to who plays the people; the other module that listens to the answers heard nothing.
    expect(ai.of('lua.say')).toHaveLength(1);
    expect(ai.of('lua.say')[0].agent).toBe('narrator');
    expect(singleton(k, 'astante').heard).toBe(0);
    expect(k.faults.list().filter((f) => f.key.startsWith('module:prova.'))).toEqual([]);
  });

  it('un testo: un titolo e un testo, entro i loro caratteri', async () => {
    const ai = new Told();
    ai.answers['lua.write'] = { title: `  Avviso\n${'t'.repeat(200)}`, text: `Si fa sapere.\n\n\n\nA tutti. ${'x'.repeat(900)}` };
    const k = await bootAsking({ ai });
    const ticket = ask(k, 'write', 'notice');
    await until(k, 1);
    const a = lastAnswer(k)!;
    expect(a).toMatchObject({ ticket, kind: 'write', ok: true, by: 'council' });
    expect(a.answer.title.length).toBeLessThanOrEqual(L.title.value);
    expect(a.answer.title).not.toContain('\n');
    expect([...a.answer.text].length).toBeLessThanOrEqual(L.text.value);
    // The breaks of a text are kept, at most one empty line.
    expect(a.answer.text.startsWith('Si fa sapere.\n\nA tutti.')).toBe(true);
  });

  it('una scelta: senza chi decide risponde la regola del modulo, al tick dopo', async () => {
    const ai = new Told();
    const k = await bootAsking({ ai });
    const ticket = ask(k, 'choose', 'Che fa il fornaio col pane di ieri?', 'keep');
    expect(heard(k).heard).toBe(0);
    k.tick(DT);
    k.tick(DT);
    expect(lastAnswer(k)).toMatchObject({ ticket, kind: 'choose', ok: true, answer: 'keep', by: 'rule', why: 'absent' });
    expect(ai.calls).toEqual([]);
  });

  it('una scelta: dove le decisioni vanno su una via che non conserva niente sceglie il Concilio, fra le opzioni del modulo', async () => {
    const decisions = new Deciding(true);
    decisions.answers = { choice: 'sell' };
    const k = await bootAsking({ decisions });
    const ticket = ask(k, 'choose', 'Che fa il fornaio col pane di ieri?', 'keep', 'è sera e il forno è pieno');
    await until(k, 1);
    expect(lastAnswer(k)).toMatchObject({ ticket, ok: true, answer: 'sell', by: 'council' });
    const call = decisions.of('lua.choose')[0];
    expect(call.questions.choice).toMatchObject({ type: 'choice', criteria: { keep: 'lo tiene per i maiali', sell: 'vende il pane di ieri a metà prezzo' } });
    expect(call.rule.choice).toBe('keep');
    expect(call.state).toMatchObject({ door: 'module', question: 'Che fa il fornaio col pane di ieri?', about: 'è sera e il forno è pieno' });
    // An answer outside the options is the rule's: the module always gets one of its keys.
    decisions.answers = { choice: 'burn' };
    ask(k, 'choose', 'E domani?', 'keep');
    await until(k, 2);
    expect(lastAnswer(k)).toMatchObject({ ok: true, answer: 'keep' });
  });

  it('la manopola: se l’universo non la dice vale 0, e allora una scelta ha la regola e battute e testi tornano senza risposta', async () => {
    expect(repairCoefficients({}).scripts).toBe(0);
    expect(repairCoefficients(undefined).scripts).toBe(0);
    expect(repairCoefficients('low detail').scripts).toBe(0);
    const ai = new Told();
    const decisions = new Deciding(true);
    const k = await bootAsking({ files: asking(null), ai, decisions });
    expect(k.coefficients().scripts).toBe(0);
    expect(k.runModule(ASKER, 'raw', 'plain').value).toMatch(/^q/);
    ask(k, 'write', 'news');
    ask(k, 'choose', 'Che fare?', 'sell');
    await until(k, 3, 20);
    expect(heard(k).log.split(';').filter(Boolean).map((l) => l.replace(/^q\w+=/, ''))).toEqual(['false:nil:nil:off', 'false:nil:nil:off', 'true:sell:rule:off']);
    expect(ai.calls).toEqual([]);
    expect(decisions.calls).toEqual([]);
    // Lua reads the knob as any other.
    const probe = await bootAsking({ files: asking(0.5), modules: { 'prova.manopola': { logic: 'local M = {}\nfunction M.read() return world.knob("scripts") end\nreturn M' } } });
    expect(probe.runModule('prova.manopola', 'read').value).toBe(0.5);
  });

  it('la manopola a metà: una domanda su due va al modello, le altre fanno senza', async () => {
    const ai = new Told();
    const k = await bootAsking({ files: asking(0.5), ai });
    const me = k.wandererAt('me')!.entity;
    for (const mood of ['glad', 'sad', 'angry', 'afraid']) {
      ask(k, 'say', me, undefined, undefined, mood);
      await until(k, heard(k).heard + 1);
    }
    expect(ai.of('lua.say')).toHaveLength(2);
    expect(heard(k).log.match(/:off;/g)).toHaveLength(2);
  });

  it('la stessa domanda entro dieci minuti del mondo prende la risposta di prima, senza chiamata', async () => {
    const ai = new Told();
    const k = await bootAsking({ ai });
    const me = k.wandererAt('me')!.entity;
    ask(k, 'say', me, undefined, undefined, 'glad');
    await until(k, 1);
    const first = lastAnswer(k)!.answer;
    const again = ask(k, 'say', me, undefined, undefined, 'glad');
    await until(k, 2);
    expect(lastAnswer(k)).toMatchObject({ ticket: again, ok: true, answer: first });
    expect(ai.of('lua.say')).toHaveLength(1);
    // Another question is another call; and after ten minutes the same one is asked again.
    ask(k, 'say', me, undefined, undefined, 'sad');
    await until(k, 3);
    expect(ai.of('lua.say')).toHaveLength(2);
    passHour(k, L.same.value + 1);
    ask(k, 'say', me, undefined, undefined, 'glad');
    await until(k, 4);
    expect(ai.of('lua.say')).toHaveLength(3);
  });

  it('ciò che una domanda nomina lo dice il kernel dal mondo: mai il modulo, e di un viandante mai il nome', async () => {
    const ai = new Told();
    const k = await bootAsking({ ai });
    k.setProfile('me', { name: 'Lucia Mondella', introduction: 'vengo da via Roma 12' });
    const me = k.wandererAt('me')!.entity;
    const item = [...k.content.items.keys()][0];
    const def = k.content.get(item)!;
    ask(k, 'say', item, undefined, me, 'mocking', item);
    await until(k, 1, 30);
    // An item is no speaker one would deny: it has a name in the world, and the kernel says it.
    const prompt = ai.of('lua.say')[0].prompt;
    expect(prompt).toContain(`WHO SPEAKS: ${def.name}`);
    expect(prompt).toContain('SPEAKING TO: the wanderer');
    expect(prompt).toContain(`ABOUT: ${def.name}`);
    expect(prompt).toContain('MOOD: mocking');
    expect(prompt).toMatch(/WHERE AND WHEN: .*(morning|day|evening|night)/);
    expect(prompt).not.toContain('Lucia');
    expect(prompt).not.toContain('via Roma');
    // No free text, so the call does not say it carries any.
    expect(ai.of('lua.say')[0].freeText).toBeUndefined();
    // What the world does not have is no question: no ticket, and no fault of the module (a thing may be gone since it knew it).
    expect(ask(k, 'raw', 'gone')).toBe('nil:ref');
    expect(ask(k, 'raw', 'unknown')).toBe('nil:ref');
    expect(k.faults.has(`module:${ASKER}:ask`)).toBe(false);
  });

  it('una domanda che non è una domanda non ha biglietto, e il modulo ha il suo guasto col motivo', async () => {
    // (Its function is not called `ask`: the fault of a function a test runs by hand has the key of the fault of the questions.)
    const k = await bootAsking({ modules: { 'prova.sordo': { order: 62, logic: 'local M = {}\nfunction M.question() local t, why = council.ask("say", { who = world.player() })\n return t or ("nil:" .. tostring(why)) end\nreturn M' } } });
    for (const [what, why, reason] of [
      ['kind', 'kind', 'i generi di domanda sono'],
      ['nowho', 'data', 'manca who'],
      ['field', 'data', 'non è un campo'],
      ['chi', 'data', 'non è un campo'],
      ['big', 'data', 'caratteri di dati'],
      ['long', 'data', 'al più'],
      ['mood', 'data', 'mood è uno fra'],
      ['options', 'data', 'da 2 a'],
      ['rule', 'data', 'rule è una delle chiavi'],
      ['key', 'data', 'non è una chiave'],
      ['markup', 'data', 'niente «<»'],
    ] as const) {
      k.faults.clear(`module:${ASKER}:ask`);
      expect(ask(k, 'raw', what), what).toBe(`nil:${why}`);
      expect(k.faults.get(`module:${ASKER}:ask`)?.message, what).toContain(reason);
    }
    // What is not even a kind or a table is stopped before the kernel.
    expect(ask(k, 'raw', 'number')).toBe('nil:kind');
    expect(ask(k, 'raw', 'nodata')).toBe('nil:data');
    // Who asks listens: an answer nobody hears is money for nothing. No ticket; and in generated code the validator says it before the module is born.
    expect(k.runModule('prova.sordo', 'question').value).toBe('nil:listen');
    const manifest = (events?: string[]) => ({ id: 'obj.banditore', name: 'Banditore', kind: 'entity' as const, logic: 'logic.lua', appearance: { glyph: 'B', color: '#ffffff' }, ...(events ? { events } : {}) });
    const asks = 'local M = {}\nfunction M.on_interact(id, user) council.ask("say", { who = id, to = user })\n return nil end\nfunction M.on_event(name, data) end\nreturn M';
    const ids = new Set(k.modules.keys());
    expect(k.validator.validateForged(manifest(['item:taken']), asks, ids).join(' ')).toContain('non ascolta "council:answer"');
    expect(k.validator.validateForged(manifest(['council:answer']), asks, ids)).toEqual([]);
    // A name in a comment or in a text is no call.
    expect(k.validator.validateForged(manifest(['item:taken']), 'local M = {}\n-- council.ask("say", {})\nfunction M.on_event(name, data) local s = "council.ask" end\nreturn M', ids)).toEqual([]);
    expect(k.asks.count()).toBe(0);
    expect(heard(k).heard).toBe(0);
    // The fault passes after a quiet second, as those of the events.
    for (let i = 0; i < 70; i++) k.tick(DT);
    expect(k.faults.list().filter((f) => f.key.endsWith(':ask'))).toEqual([]);
  });

  it('il modello che non risponde: `failed`, una voce fra le mancanze, e niente si richiede da sé', async () => {
    const ai = new Told();
    ai.failing.add('lua.say');
    const k = await bootAsking({ ai });
    const me = k.wandererAt('me')!.entity;
    ask(k, 'say', me, undefined, undefined, 'urgent');
    await until(k, 1);
    expect(lastAnswer(k)).toMatchObject({ ok: false, why: 'failed' });
    expect(lastAnswer(k)!.answer).toBeUndefined();
    for (let i = 0; i < 120; i++) k.tick(DT);
    expect(ai.of('lua.say')).toHaveLength(1);
    const lacking = k.shortfalls.list().filter((s) => s.task === 'lua.say');
    expect(lacking).toHaveLength(1);
    expect(lacking[0]).toMatchObject({ outcome: 'error', agent: 'narrator' });
    expect(lacking[0].request).toContain(ASKER);
  });

  it('un biglietto aperto quando il mondo si chiude torna `lost` alla riapertura, e non si richiede da sé', async () => {
    const store = memoryStore();
    const slow = new Told();
    slow.latency = 60_000;
    const k = await bootAsking({ ai: slow, store });
    const me = k.wandererAt('me')!.entity;
    const ticket = ask(k, 'say', me, undefined, undefined, 'solemn');
    for (let i = 0; i < 5; i++) k.tick(DT);
    expect(k.asks.count(ASKER)).toBe(1);
    expect(k.saveState()).toBe(true);
    expect(JSON.parse(k.files['world/state.json']).asks).toEqual([{ id: ticket, by: ASKER, kind: 'say' }]);
    // The world opens again from what was saved: the module hears that its ticket was lost; no model is asked.
    const ai = new Told();
    const again = await bootAsking({ files: { ...k.repo.working }, ai, store });
    for (let i = 0; i < 5; i++) again.tick(DT);
    expect(lastAnswer(again)).toMatchObject({ ticket, kind: 'say', ok: false, why: 'lost' });
    expect(heard(again).heard).toBe(1);
    expect(ai.calls).toEqual([]);
    // Told once: the next save has no ticket left.
    again.saveState();
    expect(JSON.parse(again.files['world/state.json']).asks).toBeUndefined();
  });

  it('i biglietti salvati si leggono senza fidarsi del file', () => {
    expect(savedAsks(undefined)).toEqual([]);
    expect(savedAsks({ id: 'q1' })).toEqual([]);
    expect(savedAsks([{ id: 'q1a', by: 'mech.x', kind: 'say' }, { id: 'q1a', by: 'mech.y', kind: 'say' }, { id: 'drop table', by: 'mech.x', kind: 'say' }, { id: 'q2', by: '', kind: 'say' }, { id: 'q3', by: 'mech.x', kind: 'module' }, null, 7])).toEqual([{ id: 'q1a', by: 'mech.x', kind: 'say' }]);
    expect(savedAsks(Array.from({ length: 5000 }, (_, i) => ({ id: `q${i}`, by: 'mech.x', kind: 'write' }))).length).toBeLessThanOrEqual(256);
  });

  it('la domanda letta: campi in ordine qualunque, la stessa chiave; e il libro dei biglietti tiene i suoi tetti', () => {
    const a = readAsk('choose', { rule: 'b', options: { b: 'quello', a: 'questo' }, question: ' Che   fare? ' });
    const b = readAsk('choose', { question: 'Che fare?', options: { a: 'questo', b: 'quello' }, rule: 'b' });
    expect('question' in a && 'question' in b && askKey(a.question) === askKey(b.question)).toBe(true);
    // A table of a hundred thousand fields, or of as many options, is refused by its count: nothing of it is measured, sorted or read.
    const huge = Object.fromEntries(Array.from({ length: 100_000 }, (_, i) => [`k${i}`, 'x']));
    const t0 = performance.now();
    expect(readAsk('say', huge)).toMatchObject({ why: 'data' });
    expect(readAsk('choose', { question: 'Che fare?', options: huge, rule: 'k1' })).toMatchObject({ why: 'data' });
    expect(performance.now() - t0).toBeLessThan(500);
    // What Lua cannot name: a payer, a model, a task, a prompt.
    for (const field of ['chi', 'payer', 'model', 'task', 'prompt', 'system', 'agent', '__proto__', 'constructor'])
      expect(readAsk('say', JSON.parse(`{"who": 1, "${field}": "x"}`)), field).toMatchObject({ why: 'data' });
    const book = new Asks();
    expect(book.refusal('m', 0, 0)).toBeUndefined();
    const t1 = book.issue('m', 'say', 'comune', 0, 0, 1);
    const t2 = book.issue('m', 'say', 'comune', 0, 1, 1);
    expect(t1.id).not.toBe(t2.id);
    expect(book.refusal('m', 0, 2)).toBe('open');
    expect(book.refusal('altro', 0, 2)).toBeUndefined();
    expect(book.refusal('altro', L.hops.value + 1, 2)).toBe('hop');
    expect(book.close(t1.id)).toBe(t1);
    expect(book.close(t1.id)).toBeUndefined();
    book.close(t2.id);
    for (let i = 2; i < L.hourly.value; i++) book.close(book.issue('m', 'say', 'comune', 0, 10 + i, i).id);
    expect(book.refusal('m', 0, 100)).toBe('hour');
    expect(book.refusal('m', 0, 3700)).toBeUndefined();
  });

  it('il Contratto: tre generi e nessun altro, ognuno un compito del censimento con la manopola `scripts`, e l’Ingegnere li impara', () => {
    expect(ASK_KINDS).toEqual(['choose', 'say', 'write']);
    for (const kind of ASK_KINDS) {
      const row = CENSUS.find((c) => c.compito === LUA_ASKS[kind].task)!;
      expect(row, kind).toMatchObject({ coefficiente: 'scripts', freeText: true, writes: [] });
      expect(row.shape, kind).toBe(kind === 'choose' ? 'choice' : 'json');
    }
    expect(CENSUS.filter((c) => c.compito.startsWith('lua.')).map((c) => c.compito).sort()).toEqual(['lua.choose', 'lua.say', 'lua.write']);
    expect(CENSUS.filter((c) => c.coefficiente === 'scripts')).toHaveLength(3);
    // No kind asks for a module, for code or for anything that is written in the universe.
    expect(Object.keys(LUA_ASKS).some((k) => /module|code|forge|program/.test(k))).toBe(false);
    const reference = engineerReference();
    for (const kind of ASK_KINDS) {
      expect(reference, kind).toContain(`council.ask("${kind}", {${Object.keys(LUA_ASKS[kind].fields).map((f) => `${f}=`).join(', ')}})`);
      for (const [name, f] of Object.entries(LUA_ASKS[kind].fields)) expect(reference, `${kind}.${name}`).toContain(f.doc);
    }
    for (const m of ASK_MOODS) expect(reference).toContain(`"${m}"`);
    for (const f of ASK_FORMS) expect(reference).toContain(`"${f}"`);
    for (const why of ASK_REASONS) expect(reference, why).toContain(`"${why}"`);
    // The ceilings the row of the function says in words are those of the table.
    const row = reference.split('\n').find((l) => l.startsWith('- `council.ask(kind, data)`'))!;
    expect(row).toContain(`${L.open.value} tickets open`);
    expect(row).toContain(`${L.hourly.value} questions an hour`);
    expect(row).toContain(`${L.dataSize.value / 1024} KB`);
    expect(COEFFICIENT_INFO.scripts.testo).toContain(`${L.hourly.value} l’ora per modulo`);
    expect(COEFFICIENT_INFO.scripts.testo).toContain(`${L.payerHourly.value} l’ora per chi paga`);
  });

  it('la stima della lobby: niente a 0, una riga a 1; le scelte solo dove Jev decide su una via che non conserva niente', () => {
    const ai = JSON.parse(asking(1)['universe.json']).ai;
    const row = (e: ReturnType<typeof hourlyEstimate>) => e.righe.find((r) => r.voce === COEFFICIENT_INFO.scripts.nome)!;
    const off = row(hourlyEstimate({ ...ai, coefficients: { ...ai.coefficients, scripts: 0 } }));
    expect(off).toMatchObject({ chiamate: 0, dollari: 0 });
    const on = row(hourlyEstimate(ai));
    expect(on.chiamate).toBeGreaterThan(0);
    expect(on.dollari).toBeGreaterThan(0);
    expect(on.dollari).toBeLessThan(0.05);
    const withJev = row(hourlyEstimate(ai, undefined, { decisions: true, guards: true }));
    expect(withJev.chiamate).toBeGreaterThan(on.chiamate);
    expect(row(hourlyEstimate(ai, undefined, { decisions: true, guards: false })).chiamate).toBe(on.chiamate);
  });

  it('i modelli locali nel loro mondo rispondono con parole loro; in un mondo non loro non c’è Concilio', async () => {
    // The seed's own world: the local models are its Council, and say stock words.
    const k = await bootAsking({ ai: new MockAiModels() });
    const me = k.wandererAt('me')!.entity;
    ask(k, 'say', me);
    await until(k, 1);
    expect(lastAnswer(k)).toMatchObject({ ok: true, by: 'council' });
    // Another world under the local models: nobody is called, the module does without.
    const files = asking(1);
    const bible = JSON.parse(files['world/bible.json']);
    const abroad = await bootAsking({ files: { ...files, 'world/bible.json': JSON.stringify({ ...bible, title: 'Le Isole di Sale' }) }, ai: new MockAiModels() });
    ask(abroad, 'say', abroad.wandererAt('me')!.entity);
    ask(abroad, 'choose', 'Che fare?', 'keep');
    await until(abroad, 2, 20);
    expect(heard(abroad).log.split(';').filter(Boolean).map((l) => l.replace(/^q\w+=/, ''))).toEqual(['false:nil:nil:absent', 'true:keep:rule:absent']);
  });
});
