// T854 (ADR-0465): a module asks to be called back later, `world.after(seconds, name, data)`. The event `timer` once, to it alone, when those seconds of the
// world have passed; it lasts when the world closes and opens, when the module is loaded again; it goes with the module, alone or with its bundle;
// a thing that is not there any more is no fault. For the Council's code the kernel writes the event in the manifest; and a module that is there already
// may be asked again of the Engineer (`--rigenera codice`). What bounds it is in tests/sicurezza/richiami.test.ts.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { internalConcept, lostHooks, rewrittenManifest, type Concept } from '../src/kernel/agents/forge';
import { codeSteps, codeTargets, repairActionIds } from '../src/kernel/coderound';
import { Kernel } from '../src/kernel/kernel';
import { MemoryChunks, type ChunkStore } from '../src/kernel/chunks';
import { beforeTag } from '../src/kernel/regenerate';
import { memoryStore } from '../src/kernel/repo';
import { SHORTFALLS_FILE } from '../src/kernel/shortfalls';
import { asksTimers, eventsOf, Timers } from '../src/kernel/timers';
import type { FileMap, Manifest } from '../src/kernel/types';
import { parseArgs } from '../tools/generazione/genera';
import { manyPlayers } from './eventi';
import { ask, CALLER, DT, faultsOf, filesOf, heard, LAMP, LAMP_FILES, mine, pass } from './richiami';

const boot = (files: FileMap = filesOf(), ai: MockAiModels = new MockAiModels(), chunks: ChunkStore = new MemoryChunks()) => Kernel.boot({ files, store: memoryStore(), ai, chunks });
/** The same universe opened again, as its last save left it. */
const reopened = (k: Kernel, more: FileMap = {}, chunks?: ChunkStore) => (expect(k.saveState()).toBe(true), boot({ ...(k.repo.working as FileMap), ...more }, undefined, chunks));
/** The place of the wanderer with its things, so that something may be put down there. */
async function planned(k: Kernel): Promise<void> {
  for (let i = 0; i < 400 && k.chunks.get('0,0')?.stage !== 'planned'; i++) {
    k.tick(DT);
    await new Promise((r) => setTimeout(r, 10));
  }
  expect(k.chunks.get('0,0')?.stage).toBe('planned');
}
/** A lamp put down to stay, near the wanderer. */
function lamp(k: Kernel): number {
  const place = (k as unknown as { placeThing(m: string, x: number, y: number): { id?: number; why?: string } }).placeThing.bind(k);
  const p = k.carpet()!;
  for (let r = 1; r < 7; r++)
    for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, r]]) {
      const x = p.ox + dx, y = p.oy + dy;
      if (Math.floor(x / 18) !== 0 || Math.floor(y / 18) !== 0) continue;
      (k as unknown as { luaModule?: string }).luaModule = CALLER;
      const made = place(LAMP, x, y);
      (k as unknown as { luaModule?: string }).luaModule = undefined;
      if (made.id !== undefined) return made.id;
    }
  throw new Error('nessun posto per la lampada');
}
const lit = (k: Kernel, id: number): boolean => k.ecs.get(id, 'light').lit;

describe('world.after', () => {
  it('richiama una volta, all’ora detta, col nome e i dati, e solo chi l’ha chiesto', async () => {
    const k = await boot(filesOf({ 'prova.altro': { events: ['timer'], singleton: { altro: { n: 0 } }, logic: 'local M = {}\nfunction M.on_event() local a = ecs.get(ecs.first("altro"), "altro") a.n = a.n + 1 end\nreturn M' } }));
    pass(k, 1);
    const t0 = k.time;
    expect(ask(k, 5, 'bell', { v: 'uno' })).toMatch(/^t/);
    expect(ask(k, 2, 'soon', { v: 2 })).toMatch(/^t/);
    pass(k, 1.9);
    expect(heard(k).log).toBe('');
    pass(k, 0.3);
    expect(heard(k).log).toBe('soon=2;');
    pass(k, 4);
    expect(heard(k).log).toBe('soon=2;bell=uno;');
    expect(heard(k).at - t0).toBeGreaterThanOrEqual(5);
    expect(heard(k).at - t0).toBeLessThan(5.2);
    pass(k, 10);
    expect(heard(k).n).toBe(2);
    expect(mine(k)).toBe(0);
    expect(k.ecs.get(k.ecs.query('altro')[0], 'altro').n).toBe(0);
    expect(faultsOf(k)).toEqual([]);
  });

  it('annullato non si sente, nemmeno se era già suonato e non ancora sentito; di due alla stessa ora prima chi è stato chiesto prima', async () => {
    const k = await boot();
    const a = ask(k, 3, 'a'), b = ask(k, 3, 'b', { v: 1 }), c = ask(k, 3, 'c', { v: 2 });
    expect(k.runModule(CALLER, 'cancel', a).value).toBe(true);
    expect(k.runModule(CALLER, 'cancel', a).value).toBe(false);
    pass(k, 5);
    expect(heard(k).log).toBe('b=1;c=2;');
    expect([b, c].map((t) => k.runModule(CALLER, 'cancel', t).value)).toEqual([false, false]);
    // On the queue of the events, and taken back before its module hears it.
    const d = ask(k, 1, 'd');
    const end = k.time + 1;
    while (k.time + DT < end) k.tick(DT);
    k.tick(DT);
    expect(k.timers.due(k.time, 9)).toEqual([]);
    expect(k.timers.get(d)).toBeDefined();
    expect(k.runModule(CALLER, 'cancel', d).value).toBe(true);
    pass(k, 1);
    expect(heard(k).n).toBe(2);
  });

  it('il tempo è quello del mondo: fermo quando il mondo è fermo; un giorno che passa in una volta lo fa suonare', async () => {
    const k = await boot();
    ask(k, 30, 'slow');
    const t = k.time;
    await new Promise((r) => setTimeout(r, 120));
    expect(k.time).toBe(t);
    pass(k, 10);
    expect(heard(k).n).toBe(0);
    (k as unknown as { time: number }).time += k.daySeconds();
    pass(k, 0.2);
    expect(heard(k).n).toBe(1);
  });

  it('troppo vicino vale un secondo; ciò che non è una richiesta ha il suo perché, e il guasto del modulo', async () => {
    const k = await boot();
    const raw = (what: string) => String(k.runModule(CALLER, 'raw', what).value);
    const t = k.timers.get(raw('past'))!;
    expect(t.at - k.time).toBeCloseTo(1, 5);
    for (const [what, why] of Object.entries({ nan: 'seconds', inf: 'seconds', text: 'seconds', far: 'seconds', name: 'name', noname: 'name' })) expect(raw(what), what).toBe(`nil:${why}`);
    k.tick(DT);
    for (const [what, why] of Object.entries({ long: 'name', number: 'data', 'nan in': 'data', deep: 'data', big: 'data' })) expect(raw(what), what).toBe(`nil:${why}`);
    expect(faultsOf(k)).toEqual([`module:${CALLER}:after`]);
    expect(mine(k)).toBe(1);
    // Sixty quiet ticks, and the fault passes.
    pass(k, 4);
    expect(faultsOf(k)).toEqual([]);
  });

  it('chi non ascolta "timer" non ha un biglietto: nessuno lo sentirebbe', async () => {
    const k = await boot(filesOf({ 'prova.sorda': { logic: 'local M = {}\nfunction M.ask() local t, why = world.after(3, "a") return tostring(t) .. ":" .. tostring(why) end\nreturn M' } }));
    expect(k.runModule('prova.sorda', 'ask').value).toBe('nil:listen');
    expect(k.faults.list().filter((f) => f.key.startsWith('module:prova.sorda'))).toEqual([]);
  });
});

describe('ciò che dura', () => {
  it('alla riapertura: lo stesso biglietto, l’ora che mancava, i dati; e la cosa di cui parla ha l’id di adesso', async () => {
    const chunks = new MemoryChunks();
    const k = await boot(undefined, undefined, chunks);
    await planned(k);
    const id = lamp(k);
    const user = k.wandererEntity;
    expect(k.runModule(LAMP, 'on_act', id, user, 'light').value).toBe('Si accende.');
    expect(lit(k, id)).toBe(true);
    const ticket = ask(k, 100, 'later', { v: 'resta', list: [1, 2] });
    pass(k, 20);
    await new Promise((r) => setTimeout(r, 50));
    const again = await reopened(k, {}, chunks);
    expect(mine(again)).toBe(1);
    expect(again.timers.get(ticket)).toMatchObject({ by: CALLER, name: 'later', data: { v: 'resta', list: [1, 2] } });
    expect(again.timers.get(ticket)!.at - again.time).toBeGreaterThan(79);
    expect(again.timers.get(ticket)!.at - again.time).toBeLessThan(81);
    await planned(again);
    const origin = k.ecs.get(id, 'origin').key;
    const now = again.ecs.query('origin').find((e) => again.ecs.get(e, 'origin').key === origin)!;
    again.ecs.get(now, 'light').lit = true;
    pass(again, 45);
    expect(lit(again, now)).toBe(false);
    pass(again, 45);
    expect(heard(again).log).toBe('later=resta;');
    expect(faultsOf(again)).toEqual([]);
  }, 120_000);

  it('uno che suonava alla chiusura si sente alla riapertura, e uno solo', async () => {
    const k = await boot();
    ask(k, 1, 'edge', { v: 7 });
    while (k.timers.due(k.time + DT, 1).length === 0) k.tick(DT);
    k.tick(DT);
    expect(heard(k).n).toBe(0);
    const again = await reopened(k);
    pass(again, 2);
    expect(heard(again).log).toBe('edge=7;');
  });

  it('un modulo ricaricato lo sente col codice nuovo; uno che alla riapertura è rotto lo trova quando è riparato; uno che non ascolta più lo perde', async () => {
    const files = filesOf();
    let k = await boot(files);
    const logic = files[`modules/${CALLER}/logic.lua`];
    ask(k, 2, 'one', { v: 1 });
    k.applyFiles({ ...k.files, [`modules/${CALLER}/logic.lua`]: logic.replace('"=" ..', '"~" ..') });
    pass(k, 3);
    expect(heard(k).log).toBe('one~1;');
    ask(k, 2, 'two', { v: 2 });
    k = await reopened(k, { [`modules/${CALLER}/logic.lua`]: 'local M = {' });
    pass(k, 5);
    expect(mine(k)).toBe(1);
    k.applyFiles({ ...k.files, [`modules/${CALLER}/logic.lua`]: logic });
    pass(k, 0.2);
    expect(heard(k).log).toBe('two=2;');
    ask(k, 2, 'three');
    const path = `modules/${CALLER}/manifest.json`;
    k.applyFiles({ ...k.files, [path]: JSON.stringify({ ...JSON.parse(files[path]), events: ['day:phase'] }) });
    pass(k, 3);
    expect(mine(k)).toBe(0);
    expect(heard(k).log).toBe('two=2;');
  });

  it('un modulo tolto si porta via i suoi; e un ritorno a un commit di prima li ritrova come erano', async () => {
    const k = await boot();
    ask(k, 50, 'kept', { v: 1 });
    expect(k.saveState()).toBe(true);
    const commit = k.repo.head().id;
    ask(k, 60, 'after the save');
    k.rollback(commit);
    expect(mine(k)).toBe(1);
    const without = { ...k.files };
    for (const p of Object.keys(without)) if (p.startsWith(`modules/${CALLER}/`)) delete without[p];
    k.applyFiles(without);
    expect(mine(k)).toBe(0);
  });

  it('la cosa che non c’è più: si sente lo stesso, senza, e non è un guasto', async () => {
    const k = await boot();
    await planned(k);
    const id = lamp(k), gone = lamp(k);
    k.runModule(LAMP, 'on_act', gone, k.wandererEntity, 'light');
    ask(k, 60, 'bare', { v: 3, thing: gone });
    ask(k, 60, 'body', { v: 4, thing: id });
    ask(k, 1, 'never', { v: 5, thing: 987_654 });
    pass(k, 2);
    expect(heard(k)).toMatchObject({ log: 'never=5;', thing: 'nil' });
    (k as unknown as { breakEntity(id: number): void }).breakEntity(gone);
    pass(k, 58.2);
    expect(heard(k).log).toBe('never=5;bare=3;body=4;');
    expect(heard(k).thing).toBe(String(id));
    expect(faultsOf(k)).toEqual([]);
  }, 60_000);
});

describe('in molti', () => {
  it('si sente come chi l’ha chiesto, se c’è ancora: le parole sono sue, e il suo corpo è quello di adesso', async () => {
    const k = await boot(filesOf({}, manyPlayers()));
    k.addWanderer('anna');
    k.addWanderer('bruno');
    k.tick(DT);
    const anna = k.wandererAt('anna')!.entity;
    k.as('anna', () => k.runModule(CALLER, 'on_use', anna, 'item.x'));
    pass(k, 2.5);
    expect(heard(k)).toMatchObject({ as: anna, thing: String(anna), who: String(anna) });
    // She leaves before it rings: it is heard, as nobody's.
    k.as('anna', () => k.runModule(CALLER, 'on_use', anna, 'item.x'));
    k.removeWanderer('anna');
    pass(k, 2.5);
    expect(heard(k)).toMatchObject({ n: 2, thing: 'nil', who: 'nil' });
    expect(faultsOf(k)).toEqual([]);
  });
});

describe('il codice del Concilio', () => {
  it('chi chiama world.after ascolta "timer": lo scrive il kernel, e senza on_event torna col motivo', async () => {
    expect(asksTimers('local t = world.after(3, "a")')).toBe(true);
    expect(asksTimers('-- world.after(3)\nlocal s = "world.after(3)"')).toBe(false);
    expect(eventsOf(['day:phase'], 'world.after(3, "a")')).toEqual(['day:phase', 'timer']);
    expect(eventsOf(['timer'], 'world.after(3, "a")')).toEqual(['timer']);
    expect(eventsOf([], 'return {}')).toEqual([]);
    const k = await boot();
    const m = { ...JSON.parse(LAMP_FILES[`modules/${LAMP}/manifest.json`]), id: 'obj.altra' } as Manifest;
    const logic = LAMP_FILES[`modules/${LAMP}/logic.lua`];
    expect(k.validator.validateForged(m, logic, new Set())).toEqual([]);
    expect(k.validator.validateForged({ ...m, events: ['day:phase'] }, logic, new Set()).join()).toMatch(/world\.after.*"timer"/);
    expect(k.validator.validateForged(m, logic.replace('M.on_event', 'M.other'), new Set()).join()).toMatch(/non ha M\.on_event/);
  });

  it('una cosa forgiata con world.after nasce che lo ascolta; una riparazione che lo aggiunge pure', async () => {
    const lampLogic = LAMP_FILES[`modules/${LAMP}/logic.lua`];
    class Engineer extends MockAiModels {
      override async text(call: TextCall): Promise<string> {
        if (call.task === 'forge.code' || call.task === 'forge.fix') return JSON.stringify({ logic: `${lampLogic.replace('return M\n', '')}function M.on_interact(id, user) return M.on_act(id, user, "light") end\nreturn M\n`, missing: [{ kind: 'primitive', name: 'light.fade', reason: 'spegnersi piano' }] });
        return super.text(call);
      }
    }
    const ai = new Engineer();
    ai.latency = 0;
    const k = await boot(bundledFiles, ai);
    const r = await k.forgeModule('una lanterna da tavolo che si spegne da sola', 'agente', 'object', true);
    expect(r.ok, r.summary).toBe(true);
    expect(k.modules.get(r.id!)!.manifest.events).toContain('timer');
    // What it said it lacked is kept with the module it lacked it to.
    expect(k.shortfalls.list().find((s) => s.needs?.name === 'light.fade')).toMatchObject({ module: r.id });
    // As it was before the timer, and mended with one.
    const { events: _events, ...plain } = k.modules.get(r.id!)!.manifest;
    k.repo.write(`modules/${r.id}/manifest.json`, JSON.stringify(plain, null, 2) + '\n');
    k.repo.write(`modules/${r.id}/logic.lua`, 'local M = {}\nfunction M.on_interact(id) error("rotta") end\nreturn M\n');
    k.applyFiles({ ...k.repo.working });
    k.repo.commit('come prima', 'agent');
    expect(await k.repairGenerated(`module:${r.id}:on_interact`, 'rotta')).toBe(true);
    expect(k.modules.get(r.id!)!.manifest.events).toEqual(['timer']);
    expect(k.events.listens(r.id!, 'timer')).toBe(true);
  }, 60_000);
});

describe('il codice di un modulo che c’è già (`--rigenera codice`)', () => {
  const STOVE = 'obj.stufa-di-ghisa', DOG = 'npc.fumo-cane-da-carro';
  const old = `local M = {}
function M.on_act(id, user, action)
  ecs.get(id, "light").lit = true
  world.store_set("until", time + 60)
  return "La stufa si accende."
end
function M.on_event(name, data)
  if time > (world.store_get("until") or 0) then ecs.each("light", function(id, l) l.lit = false end) end
end
return M
`;
  const manifestOf = (id: string, name: string, more: Partial<Manifest> = {}): string => JSON.stringify({ ...JSON.parse(LAMP_FILES[`modules/${LAMP}/manifest.json`]), id, name, events: ['day:phase'], ...more }, null, 2) + '\n';
  const gap = (request: string, name: string, reason: string, module?: string) => ({ request, who: ['comune'], agent: 'engineer', task: 'forge.code', outcome: 'gap', reason, needs: { kind: 'primitive', name }, ...(module ? { module } : {}), times: 1, first: '2026-12-25', last: '2026-12-25' });
  const world = (): FileMap => ({
    ...bundledFiles,
    [`modules/${STOVE}/manifest.json`]: manifestOf(STOVE, 'Stufa di ghisa a carbone'),
    [`modules/${STOVE}/logic.lua`]: old,
    [`modules/${DOG}/manifest.json`]: manifestOf(DOG, 'Fumo, cane da carro'),
    [`modules/${DOG}/logic.lua`]: old,
    [SHORTFALLS_FILE]: JSON.stringify({
      entries: [
        gap('Una stufa di ghisa a carbone con il tubo che sale fino al soffitto, dove si scalda la stanza', 'timer', 'spegnere la luce quando il carbone finisce'),
        gap('Fumo, un grosso cane da carro dal pelo grigio e ruvido, che segue i carrettieri', 'item state', 'ricordare chi lo nutre'),
        gap('Un orologio da taschino', 'item timer', 'suonare'),
      ],
    }),
  });

  it('chi: per ciò che diceva di non avere, o per nome; chi non è un modulo della Fucina si dice', () => {
    const files = world();
    expect(codeTargets(files, { missing: ['timer'] })).toEqual({ targets: [{ id: STOVE, gaps: [{ name: 'timer', reason: 'spegnere la luce quando il carbone finisce' }] }], lost: ['Un orologio da taschino'] });
    expect(codeTargets(files, { modules: [DOG, 'sys.traffic', 'obj.nessuno'] })).toEqual({ targets: [{ id: DOG, gaps: [{ name: 'item state', reason: 'ricordare chi lo nutre' }] }], lost: ['sys.traffic', 'obj.nessuno'] });
    // The entry that says its module needs no words.
    const said = { ...files, [SHORTFALLS_FILE]: JSON.stringify({ entries: [gap('una cosa qualunque', 'timer', 'x', DOG)] }) };
    expect(codeTargets(said, { missing: ['Timer'] }).targets.map((t) => t.id)).toEqual([DOG]);
  });

  it('l’Ingegnere ha il codice e ciò che mancava; ciò che non regge torna col motivo; un commit a modulo, e il resto del manifest com’era', async () => {
    const calls: TextCall[] = [];
    const answers = [
      // Without the function the wanderer reaches it by; then as it should be.
      { logic: 'local M = {}\nreturn M\n' },
      { logic: LAMP_FILES[`modules/${LAMP}/logic.lua`], events: [], components_json: '{"ember":{"heat":0}}' },
    ];
    class Engineer extends MockAiModels {
      override async text(call: TextCall): Promise<string> {
        if (call.task !== 'forge.code') return super.text(call);
        calls.push(call);
        return JSON.stringify(answers.shift());
      }
    }
    const k = await boot(world(), new Engineer());
    const lines: string[] = [];
    for await (const s of codeSteps(k, { missing: ['timer'], log: (l) => lines.push(l) }, new Set())) expect((await s.run(), s.id)).toBe(`codice:${STOVE}`);
    expect(calls).toHaveLength(2);
    expect(calls[0].prompt).toContain('spegnere la luce quando il carbone finisce');
    expect(calls[0].prompt).toContain('world.store_set("until", time + 60)');
    expect(calls[1].prompt).toMatch(/TO FIX: .*manca la funzione M\.on_act/);
    expect(lines.join('\n')).toMatch(/stufa-di-ghisa: riscritto/);
    const m = k.modules.get(STOVE)!.manifest;
    expect(m).toMatchObject({ name: 'Stufa di ghisa a carbone', events: ['timer'], components: { light: { radius: 3, lit: false }, ember: { heat: 0 } } });
    expect(k.repo.head().message).toContain(STOVE);
    // Taken up again, it is not asked a second time.
    const ids: string[] = [];
    for await (const s of codeSteps(k, { missing: ['timer'] }, new Set([`codice:${STOVE}`]))) ids.push(s.id);
    expect(ids).toEqual([]);
  }, 60_000);

  it('ciò che va bene com’è resta com’è, senza un commit; del seme, o di chi gioca, mai', async () => {
    const k = await boot(world());
    const head = k.repo.head().id;
    expect(await k.rewriteLogic(STOVE)).toEqual({ ok: true, changed: false });
    expect(k.repo.head().id).toBe(head);
    expect((await k.rewriteLogic('object.well')).ok).toBe(false);
    expect((await k.rewriteLogic('obj.nessuno')).ok).toBe(false);
    k.repo.write(`modules/${STOVE}/logic.lua`, old + '-- mia\n');
    k.applyFiles({ ...k.repo.working });
    expect(await k.rewriteLogic(STOVE)).toMatchObject({ ok: false, reason: expect.stringMatching(/chi gioca/) });
  });

  it('il manifest dice ciò che il codice nuovo fa', () => {
    const m = JSON.parse(manifestOf(STOVE, 'Stufa')) as Manifest;
    expect(rewrittenManifest(m, { logic: old }).events).toEqual(['day:phase']);
    expect(rewrittenManifest(m, { logic: 'local M = {}\nfunction M.on_act() end\nreturn M' }).events).toBeUndefined();
    expect(rewrittenManifest(m, { logic: 'local M = {}\nfunction M.on_event() return lib.text.fold("a") end\nreturn M', events: ['item:taken'] })).toMatchObject({ events: ['item:taken'], uses: ['lib.text'] });
    expect(lostHooks('function M.on_act() end\nM.on_use = function() end', 'function M.on_act() end')).toEqual(['on_use']);
  });

  it('le azioni del menu hanno l’id che il codice chiede: nei moduli nuovi, e in quelli di prima all’apertura', async () => {
    expect(internalConcept({ type: 'object', name: 'Stufa', actions: [{ id: 'warm_up', label: 'Scaldati' }, { id: 'Metti il carbone', label: 'x' }, { id: '', label: 'Apri' }] } as unknown as Concept).actions!.map((a) => a.id)).toEqual(['warm_up', 'metti-il-carbone', 'apri']);
    const files = world();
    const path = `modules/${STOVE}/manifest.json`;
    files[path] = JSON.stringify({ ...JSON.parse(files[path]), actions: [{ id: 'warm-up', label: 'Scaldati' }, { id: 'light', label: 'Accendi' }, { id: 'put-out', label: 'Spegni' }] });
    files[`modules/${STOVE}/logic.lua`] = 'local M = {}\nfunction M.on_act(id, user, action)\n  if action == "warm_up" then return "Che caldo." end\n  if action == "put-out" then return "Buio." end\nend\nreturn M\n';
    expect(repairActionIds(files).repaired).toEqual([STOVE]);
    const k = await boot(files);
    expect(k.modules.get(STOVE)!.manifest.actions!.map((a) => a.id)).toEqual(['warm_up', 'light', 'put-out']);
    expect(repairActionIds(k.repo.working as FileMap).repaired).toEqual([]);
    expect(repairActionIds(bundledFiles).repaired).toEqual([]);
  });

  it('il comando', () => {
    expect(parseArgs(['aurora', '--rigenera', 'codice', '--mancanze', 'timer, currency', '--moduli', 'obj.a,npc.b', '--via', 'coda'])).toMatchObject({ rigenera: 'codice', mancanze: ['timer', 'currency'], moduli: ['obj.a', 'npc.b'], via: 'coda' });
    expect(parseArgs(['aurora', '--rigenera', 'codice'])).toMatch(/--mancanze/);
    expect(parseArgs(['aurora', '--rigenera', 'moneta', '--moduli', 'obj.a'])).toMatch(/opzione sconosciuta/);
    expect(beforeTag('codice')).toBe('prima-della-rigenerazione-codice');
  });
});

describe('il registro, da solo', () => {
  it('ciò che un salvataggio dice si legge senza crederci', () => {
    const t = new Timers();
    const good = { id: 'tabc', by: 'obj.a', at: 120, name: 'out', data: { v: 1 }, thing: { origin: '0,0#p1' } };
    t.read([good, { ...good }, { ...good, id: 'x' }, { ...good, id: 't1', at: 'domani' }, { ...good, id: 't2', by: '' }, { ...good, id: 't3', name: 'A b' }, { ...good, id: 't4', data: 'x' }, { ...good, id: 't5', at: 1e12 }, null, 7, []], 100, 600);
    expect(t.toSave().map((x) => x.id)).toEqual(['tabc', 't5']);
    expect(t.get('tabc')).toEqual(good);
    // None farther than one asked at that hour.
    expect(t.get('t5')!.at).toBe(100 + 7 * 600);
    t.read('niente', 0, 600);
    expect(t.size).toBe(0);
  });
});
