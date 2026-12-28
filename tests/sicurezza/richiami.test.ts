// V-087 (T854, ADR-0465): the timers of the modules (`world.after`). A module, ours or of the Council, asks the kernel to run it again later, and what it
// asks is kept with the game: none may fill the memory or the save, take the tick for itself by calling itself back, reach what another module
// asked, or go on spending of a wanderer who did something once (rules 7, 8e, 8i); a state written by hand is read without trusting it, and nothing of it
// reaches a client (rule 8f).

import { describe, expect, it } from 'vitest';
import { LUA_LIMITS, OWN_EVENTS } from '../../src/kernel/contract';
import { Kernel } from '../../src/kernel/kernel';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { memoryStore } from '../../src/kernel/repo';
import { playerFiles, publicFiles } from '../../src/session/files';
import type { FileMap } from '../../src/kernel/types';
import { manyPlayers } from '../eventi';
import { ask, CALLER, CALLING, DT, faultsOf, filesOf, heard, mine, pass } from '../richiami';

const L = LUA_LIMITS.timers;
const boot = (files: FileMap = filesOf()) => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
const burst = (k: Kernel, n: number, seconds: number, by = CALLER): string[] => String(k.runModule(by, 'burst', n, seconds).value).split(';');
const taken = (r: string[]) => r.filter((t) => t.startsWith('t')).length;
/** A minute of the world between two bursts, without the ticks between: nothing that is due may have rung meanwhile. */
const minute = (k: Kernel) => void ((k as unknown as { time: number }).time += 61);

describe('V-087 · i richiami dei moduli', () => {
  it('V-087 i tetti sono del kernel, in una tabella sola', () => {
    expect(L.asks.value).toBeLessThanOrEqual(8);
    expect(L.minute.value).toBeLessThanOrEqual(120);
    expect(L.open.value).toBeLessThanOrEqual(64);
    expect(L.universe.value).toBeLessThanOrEqual(512);
    expect(L.near.value).toBeGreaterThanOrEqual(1);
    expect(L.days.value).toBeLessThanOrEqual(7);
    expect(L.dataSize.value).toBeLessThanOrEqual(512);
    expect(OWN_EVENTS.has('timer')).toBe(true);
  });

  it('V-087 chi ne apre troppi: otto in un tick, centoventi in un minuto, sessantaquattro in attesa; il resto è un no', async () => {
    const k = await boot();
    k.tick(DT);
    expect(taken(burst(k, 30, 4000))).toBe(L.asks.value);
    expect(faultsOf(k)).toEqual([`module:${CALLER}:after`]);
    for (let i = 0; i < 7; i++) k.tick(DT), burst(k, 8, 4000);
    expect(mine(k)).toBe(L.open.value);
    k.tick(DT);
    expect(burst(k, 2, 4000)).toEqual(['nil:open', 'nil:open']);
    // Refused or not, they count: past the minute's share it is not even looked at.
    for (let i = 0; i < 20; i++) k.tick(DT), burst(k, 8, 4000);
    k.tick(DT);
    expect(burst(k, 1, 4000)).toEqual(['nil:often']);
    // The ceiling the module met is said where the gaps are.
    expect(k.shortfalls.list().some((s) => s.needs?.name === 'world.after')).toBe(true);
  });

  it('V-087 l’universo intero ne tiene cinquecentododici, e un modulo che ascolta i suoi non resta senza per colpa di un altro finché c’è posto', async () => {
    const many = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`prova.molti-${i}`, { ...CALLING, singleton: undefined }]));
    const k = await boot(filesOf(many));
    const n0 = k.timers.size;
    for (let i = 0; i < 8; i++) {
      k.tick(DT);
      for (const id of Object.keys(many)) burst(k, 8, 4000, id);
    }
    expect(k.timers.size).toBe(L.universe.value);
    expect(n0).toBeLessThan(8);
    expect(mine(k, 'prova.molti-0')).toBe(L.open.value);
    k.tick(DT);
    expect(ask(k, 5, 'late')).toBe('nil:full');
    // What it weighs in the save has a bound: 512 of them, and each with its data.
    expect(JSON.stringify(k.timers.toSave()).length).toBeLessThan(L.universe.value * (L.dataSize.value + 700));
  }, 60_000);

  it('V-087 chi si richiama a raffica non ha un update: due volte al secondo al più, comunque lo chieda', async () => {
    const k = await boot();
    k.tick(DT);
    // Eight chains at once, each asking for the next as near as there may be.
    burst(k, 8, 0);
    heard(k).chain = 0.0001;
    pass(k, 180);
    const n = heard(k).n;
    expect(n).toBeLessThanOrEqual(3 * L.minute.value + 8);
    expect(n).toBeGreaterThan(10);
    expect(mine(k)).toBeLessThanOrEqual(8);
  }, 60_000);

  it('V-087 tutti alla stessa ora: pochi a tick e in ordine, e ciò che succede nel mondo si sente lo stesso', async () => {
    const k = await boot();
    for (let i = 0; i < 8; i++) k.tick(DT), burst(k, 8, 600);
    expect(mine(k)).toBe(64);
    minute(k);
    (k as unknown as { time: number }).time += 700;
    k.tick(DT);
    expect(mine(k)).toBe(64);
    k.tick(DT);
    // Those of the tick before are heard, none twice.
    expect(mine(k)).toBeGreaterThanOrEqual(64 - 2 * L.rings.value);
    for (let i = 0; i < 12; i++) k.tick(DT);
    expect(heard(k).n).toBe(64);
    expect(mine(k)).toBe(0);
    expect(k.faults.list().filter((f) => f.key === 'events:flood')).toEqual([]);
  });

  it('V-087 nessuno tocca quelli di un altro: né li annulla, né li sente, né ne finge uno', async () => {
    const k = await boot(filesOf({ 'prova.ladra': { ...CALLING, singleton: undefined, logic: `${CALLING.logic.replace(/\nreturn M$/, '')}\nfunction M.fake() return bus.emit("timer", { ticket = "t1", name = "finto", data = { v = "ladra" } }) end\nreturn M` } }));
    k.tick(DT);
    const hers = ask(k, 3, 'mine', { v: 'mio' });
    expect(k.runModule('prova.ladra', 'cancel', hers).value).toBe(false);
    for (const junk of [undefined, 7, '', 'q1', {}, 'x'.repeat(5000)]) expect(k.runModule(CALLER, 'cancel', junk).value).toBe(false);
    k.runModule('prova.ladra', 'fake');
    pass(k, 4);
    expect(heard(k).log).toBe('mine=mio;');
  });

  it('V-087 una riga del tappeto e uno specchio non ne chiedono; una libreria non vede il mondo', async () => {
    const k = await boot();
    const n = k.timers.size;
    const host = (k as unknown as { sandbox: { host: { after(s: unknown, n: unknown, d: unknown): unknown; after_cancel(t: unknown): unknown } } }).sandbox.host;
    // No module is running.
    expect(host.after(5, 'a', {})).toEqual({ why: 'module' });
    expect(host.after_cancel(ask(k, 5, 'a'))).toBe(false);
    (k as unknown as { mirror: boolean }).mirror = true;
    expect(ask(k, 5, 'a')).toBe('nil:module');
    (k as unknown as { mirror: boolean }).mirror = false;
    expect(k.timers.size).toBe(n + 1);
  });

  it('V-087 chi paga: il primo richiamo è di chi ha agito, da lì in poi è del mondo; e aspettare non è una via attorno al salto solo', async () => {
    const files = filesOf({}, manyPlayers());
    const path = `modules/${CALLER}/manifest.json`;
    files[path] = JSON.stringify({ ...JSON.parse(files[path]), events: ['timer', 'council:answer'] });
    const k = await boot(files);
    k.addWanderer('anna');
    k.tick(DT);
    const anna = k.wandererAt('anna')!.entity;
    const asked: Array<{ chi: string; gen: number }> = [];
    const issue = k.asks.issue.bind(k.asks);
    k.asks.issue = (by, kind, chi, gen, now, salt) => (by === CALLER && asked.push({ chi, gen }), issue(by, kind, chi, gen, now, salt));
    heard(k).extra = 'ask';
    heard(k).chain = 700;
    k.as('anna', () => k.runModule(CALLER, 'on_use', anna, 'item.x'));
    pass(k, 3);
    expect(asked).toEqual([{ chi: 'anna', gen: 0 }]);
    await new Promise((r) => setTimeout(r, 30));
    // The module goes on by itself: heard as her still, and hers no more to pay.
    (k as unknown as { time: number }).time += 700;
    pass(k, 0.3);
    expect(heard(k).as).toBe(anna);
    expect(asked.slice(1)).toEqual([{ chi: 'comune', gen: 0 }]);
    // What was asked while an answer of the Council was heard is one answer further, however long it waits, and also after an opening.
    const t = k.timers.add({ by: CALLER, at: k.time, name: 'x', data: {}, hop: 2 }, 1);
    expect(k.timers.toSave().find((x) => x.id === t.id)!.hop).toBe(2);
    heard(k).chain = 0;
    heard(k).asked = '';
    pass(k, 0.3);
    expect(heard(k).asked).toBe('nil');
    expect(asked).toHaveLength(2);
  }, 60_000);

  it('V-087 uno stato scritto a mano: entro i tetti, senza l’id di una cosa, mai un errore; e a un client non arriva', async () => {
    const forged = Array.from({ length: 5000 }, (_, i) => ({ id: `t${i.toString(36)}`, by: CALLER, at: 1e15, name: 'x', data: { v: i }, thing: { id: 1 }, hop: 'tanti', chi: 7 }));
    const files = { ...filesOf(), 'world/state.json': JSON.stringify({ time: 100, timers: forged }) };
    const k = await boot(files);
    expect(mine(k)).toBe(L.open.value);
    const t = k.timers.toSave().find((x) => x.by === CALLER)!;
    expect(t.at).toBe(100 + L.days.value * k.daySeconds());
    expect(t).not.toHaveProperty('thing');
    expect(t).not.toHaveProperty('chi');
    expect(t.hop).toBeGreaterThan(LUA_LIMITS.council.hops.value);
    for (const timers of ['x', 7, null, {}, [[[]]], [{ id: '__proto__' }]]) expect((await boot({ ...filesOf(), 'world/state.json': JSON.stringify({ time: 1, timers }) })).timers.count(CALLER)).toBe(0);
    k.saveState();
    expect(k.repo.working['world/state.json']).toContain('"timers"');
    for (const out of [playerFiles(k.files), publicFiles(k.files)]) expect(JSON.stringify(out)).not.toContain('"timers"');
  }, 120_000);
});
