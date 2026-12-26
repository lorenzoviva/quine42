// The bundle (T788, ADR-0447): a mechanic that comes with what it needs, its things, its tools, its pack of items. Up to six modules written,
// checked and accepted together, in one commit or not at all; every manifest says its bundle, and the master withdraws them together. With the
// local models (no call): what is proved is what the kernel does with an answer, whoever wrote it.

import { describe, expect, it } from 'vitest';
import { BUNDLE_LIMITS, bundleOf, checkBundle, unknownIds, type BundleWorld } from '../src/kernel/agents/bundles';
import { mechanicDraft, type MechanicAnswer } from '../src/kernel/agents/mechanics';
import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import type { Manifest } from '../src/kernel/types';

async function world(answer?: (request: string, n: number, mock: MechanicAnswer) => MechanicAnswer | undefined): Promise<{ k: Kernel; asked: string[] }> {
  const models = new MockAiModels();
  models.corruptRate = 0;
  const asked: string[] = [];
  const real = models.text.bind(models);
  models.text = async (call) => {
    const text = await real(call);
    if (call.task !== 'mechanic.design') return text;
    asked.push(call.prompt);
    const mine = answer?.(String((call.data as { request?: string })?.request ?? ''), asked.length, JSON.parse(text));
    return mine ? JSON.stringify(mine) : text;
  };
  const k = await Kernel.boot({ files: { ...bundledFiles }, store: memoryStore(), ai: models });
  return { k, asked };
}

const manifestOf = (k: Kernel, id: string): Manifest => JSON.parse(k.files[`modules/${id}/manifest.json`]);
const LOTTERY = ['mech.lotteria', 'obj.banco-della-lotteria', 'items.lotteria'];

describe('un pacchetto entra tutto insieme', () => {
  it('il sistema, la sua cosa e il suo pacchetto di oggetti in un commit solo, ognuno col nome del pacchetto', async () => {
    const { k, asked } = await world();
    const before = k.repo.log().length;
    const r = await k.forgeMechanic('la lotteria del borgo');
    expect(r.ok, r.summary).toBe(true);
    expect(asked.length).toBe(1);
    expect(r.bundle).toBe('lotteria');
    for (const id of LOTTERY) {
      expect(k.modules.has(id), id).toBe(true);
      expect(manifestOf(k, id).bundle, id).toBe('lotteria');
      expect(manifestOf(k, id).origin, id).toBe('agente');
    }
    // One commit, of the Council, with the three modules and nothing else of the universe.
    expect(k.repo.log().length).toBe(before + 1);
    const [head, parent] = k.repo.log();
    const changed = Object.keys(head.files).filter((p) => head.files[p] !== parent.files[p] && !p.startsWith('world/'));
    expect(changed.sort()).toEqual(['modules/items.lotteria/manifest.json', 'modules/mech.lotteria/logic.lua', 'modules/mech.lotteria/manifest.json', 'modules/obj.banco-della-lotteria/logic.lua', 'modules/obj.banco-della-lotteria/manifest.json']);
    expect(head.author).toBe('agent');
    // The kernel made the manifests: a thing with its actions and its panel, never a rule of appearance; a pack of plain items.
    const stall = manifestOf(k, 'obj.banco-della-lotteria');
    expect(stall.kind).toBe('entity');
    expect(stall.spawn).toBeUndefined();
    expect(stall.actions?.map((a) => a.id)).toEqual(['buy', 'board']);
    expect([stall.ui].flat()[0]).toMatchObject({ id: 'tabellone', title: 'Tabellone' });
    expect(manifestOf(k, 'items.lotteria').items?.map((i) => i.id)).toEqual(['item.biglietto-della-lotteria']);
    expect(k.content.get('item.biglietto-della-lotteria')?.name).toBe('Biglietto della lotteria');
    // Its cases ran with all its modules in the miniature: the one that uses its thing, the one that plays its item.
    expect(manifestOf(k, 'mech.lotteria').cases?.map((c) => c.title)).toEqual(['Si compra un biglietto', 'Si gioca un biglietto']);
    expect(k.bundles()).toEqual([{ id: 'lotteria', name: 'Lotteria', modules: expect.arrayContaining(LOTTERY) }]);
  });

  it('una meccanica da sola è un pacchetto di un modulo, come sempre col suo pannello', async () => {
    const { k } = await world();
    const r = await k.forgeMechanic('equipaggiamento');
    expect(r.ok, r.summary).toBe(true);
    expect(manifestOf(k, r.id!).bundle).toBe('equipaggiamento');
    expect(k.bundles().map((b) => b.modules)).toEqual([[r.id]]);
    // One of before the bundles is the bundle of its name alone.
    expect(bundleOf({ id: 'mech.faretra', kind: 'system', origin: 'agente' })).toBe('faretra');
    expect(bundleOf({ id: 'sys.needs', kind: 'system' })).toBeUndefined();
  });

  it('o niente: una cosa che non passa il validatore tiene fuori anche il sistema, e il motivo torna all’Ingegnere', async () => {
    const { k, asked } = await world((_request, _n, mock) => ({ ...mock, things: [{ ...(mock.things as Record<string, unknown>[])[0], logic: 'local M = {}\nfunction M.on_act(id, user, action)\n  world.sell_ticket(user)\nend\nreturn M' }] }));
    const before = k.repo.log().length;
    const r = await k.forgeMechanic('la lotteria del borgo');
    expect(r.ok).toBe(false);
    expect(asked.length).toBe(2);
    expect(asked[1]).toMatch(/THE PREVIOUS ATTEMPT DID NOT WORK: .*world\.sell_ticket non esiste/);
    for (const id of LOTTERY) expect(k.modules.has(id), id).toBe(false);
    expect(Object.keys(k.files).some((p) => p.includes('lotteria'))).toBe(false);
    expect(k.repo.log().length).toBe(before);
  });

  it('un modulo del pacchetto che non si carica nel mondo lo ritira intero', async () => {
    const { k } = await world();
    // What the validator let through fails to load in the universe: the bundle goes back whole.
    const load = k.sandbox.loadModule.bind(k.sandbox);
    k.sandbox.loadModule = (id, src, path) => (id === 'obj.banco-della-lotteria' ? 'guasto di prova' : load(id, src, path));
    const before = k.repo.log().length;
    const r = await k.forgeMechanic('la lotteria del borgo');
    expect(r.ok).toBe(false);
    expect(r.summary).toMatch(/non si carica/);
    for (const id of LOTTERY) expect(k.modules.has(id), id).toBe(false);
    expect(Object.keys(k.repo.working).some((p) => p.includes('lotteria'))).toBe(false);
    expect(k.repo.log().length).toBe(before);
  });
});

describe('i controlli di un pacchetto', () => {
  const world0: BundleWorld = { ids: new Set(['obj.pozzo']), named: new Set(['obj.pozzo', 'item.moneta']), fits: new Set(['head', 'misc']), validate: () => [], manifestErrors: () => [], wall: () => undefined };
  const thing = (name: string, logic = 'local M = {}\nreturn M') => ({ name, description: 'una cosa', look: 'una cosa di legno', logic });
  const draft = (more: Partial<MechanicAnswer>) => mechanicDraft({ name: 'Mercato', description: 'Si compra e si vende.', panel: { title: 'Mercato', elements: [{ type: 'button', id: 'compra', label: 'Compra' }] }, logic: 'local M = {}\nfunction M.on_ui() end\nreturn M', cases: [], ...more }, 'mercato');

  it('i tetti: sei moduli, tre cose, tre strumenti, seicento righe di Lua in tutto', () => {
    expect(checkBundle(draft({ things: ['a', 'b', 'c', 'd'].map((n) => thing(`Banco ${n}`)) }), world0).errors.join()).toMatch(/al più 3 cose/);
    const tool = (name: string) => ({ ...thing(name, 'local M = {}\nfunction M.on_use() end\nreturn M'), controls: [{ action: 'use', description: 'si usa' }] });
    expect(checkBundle(draft({ tools: ['a', 'b', 'c', 'd'].map((n) => tool(`Attrezzo ${n}`)) }), world0).errors.join()).toMatch(/al più 3 strumenti/);
    const seven = checkBundle(draft({ things: ['a', 'b', 'c'].map((n) => thing(`Banco ${n}`)), tools: ['a', 'b', 'c'].map((n) => tool(`Attrezzo ${n}`)), pack: [{ name: 'Gettone', description: 'un gettone', category: 'misc' }] }), world0);
    expect(seven.modules.length).toBe(8);
    expect(seven.errors.join()).toMatch(new RegExp(`al più ${BUNDLE_LIMITS.modules} moduli, questo ne ha 8`));
    const long = checkBundle(draft({ things: [thing('Banco', ['local M = {}', ...Array.from({ length: 600 }, (_, i) => `local a${i} = ${i}`), 'return M'].join('\n'))] }), world0);
    expect(long.errors.join()).toMatch(/al più 600 righe di Lua in tutto/);
    expect(checkBundle(draft({ things: [thing('Banco')] }), world0).errors).toEqual([]);
  });

  it('i rimandi: un id che il codice nomina è del mondo o del pacchetto', () => {
    expect(unknownIds('inventory.add(u, "item.gettone", 1) -- "item.commento"\nworld.place("obj.banco", 0, 0)\nlocal f = "needs.health"', new Set(['obj.banco']))).toEqual(['item.gettone']);
    const lost = checkBundle(draft({ logic: 'local M = {}\nfunction M.on_ui(user) inventory.add(user, "item.gettone", 1) end\nreturn M' }), world0);
    expect(lost.errors.join()).toMatch(/«item\.gettone» non esiste, né nel mondo né in questo pacchetto/);
    const found = checkBundle(draft({ logic: 'local M = {}\nfunction M.on_ui(user) inventory.add(user, "item.gettone", 1) inventory.add(user, "item.moneta", 1) world.place("obj.banco", 0, 0) end\nreturn M', things: [thing('Banco')], pack: [{ name: 'Gettone', description: 'un gettone', category: 'misc' }] }), world0);
    expect(found.errors).toEqual([]);
    expect(found.modules.map((m) => `${m.part} ${m.id}`)).toEqual(['system mech.mercato', 'thing obj.banco', 'pack items.mercato']);
  });

  it('un nome che il mondo ha già torna col motivo: il kernel non cambia mai l’id che il codice nomina', () => {
    expect(checkBundle(draft({ things: [thing('Pozzo')] }), world0).errors.join()).toMatch(/il mondo ha già «obj\.pozzo»/);
    expect(checkBundle(draft({ pack: [{ name: 'Moneta', description: 'una moneta', category: 'misc' }], things: [thing('Banco')] }), world0).errors.join()).toMatch(/il mondo ha già «item\.moneta»/);
  });

  it('un sistema senza scheda entra solo con una cosa o uno strumento da cui usarlo; uno slot in cui non entra niente no', () => {
    const bare = { panel: { title: 'Mercato', elements: [] } };
    expect(checkBundle(draft(bare), world0).errors).toContain('nessun pannello');
    const withThing = checkBundle(draft({ ...bare, things: [thing('Banco')] }), world0);
    expect(withThing.errors).toEqual([]);
    expect(withThing.modules[0].manifest.ui).toBeUndefined();
    const slot = checkBundle(draft({ panel: { title: 'Mercato', elements: [{ type: 'slot', id: 'posto', label: 'Posto', accepts: ['gettone'] }] } }), world0);
    expect(slot.errors.join()).toMatch(/nello slot «posto» non entra niente/);
    expect(checkBundle(draft({ panel: { title: 'Mercato', elements: [{ type: 'slot', id: 'posto', label: 'Posto', accepts: ['gettone'] }] }, pack: [{ name: 'Gettone', description: 'un gettone', category: 'misc', tags: ['gettone'] }] }), world0).errors).toEqual([]);
  });

  it('ciò che una cosa o uno strumento promettono, il loro codice lo ha; e la quarta parete tiene', () => {
    expect(checkBundle(draft({ things: [{ ...thing('Banco'), actions: [{ id: 'buy', label: 'Compra' }] }] }), world0).errors.join()).toMatch(/obj\.banco: ha "actions" ma manca la funzione M\.on_act/);
    expect(checkBundle(draft({ tools: [{ ...thing('Lenza'), controls: [{ action: 'action', description: 'si getta' }] }] }), world0).errors.join()).toMatch(/item\.lenza: manca la funzione M\.on_action/);
    const meta = checkBundle(draft({ things: [thing('Terminale della simulazione')] }), { ...world0, wall: (t) => (/simulazione/.test(t) ? 'simulazione' : undefined) });
    expect(meta.errors.join()).toMatch(/rompe la quarta parete \(«simulazione»\)/);
  });
});

describe('il master ritira un pacchetto', () => {
  it('tutti i suoi moduli in un commit del kernel, con ciò che stava nel mondo, ciò che tenevano e ciò che i viandanti ne portavano', async () => {
    const { k } = await world();
    expect((await k.forgeMechanic('la lotteria del borgo')).ok).toBe(true);
    const stall = k.spawnModuleEntity(k.modules.get('obj.banco-della-lotteria')!, 2.5, 0.5);
    k.give('item.biglietto-della-lotteria', 3);
    k.uiAction('lotteria', 'gioca');
    k.tick(1 / 60);
    k.saveState();
    expect(k.files['world/stores/mech.lotteria.json']).toMatch(/"played": 1/);
    const before = k.repo.log().length;
    const r = k.withdrawBundle('la Lotteria');
    expect(r.ok, JSON.stringify(r)).toBe(true);
    if (!r.ok) return;
    expect(r.removed.sort()).toEqual([...LOTTERY].sort());
    for (const id of LOTTERY) expect(k.modules.has(id), id).toBe(false);
    expect(Object.keys(k.files).filter((p) => p.includes('lotteria'))).toEqual([]);
    expect(k.ecs.alive.has(stall)).toBe(false);
    expect(k.inventory().slots.some((s) => s?.item === 'item.biglietto-della-lotteria')).toBe(false);
    expect(k.content.get('item.biglietto-della-lotteria')).toBeUndefined();
    expect(k.repo.log().length).toBe(before + 1);
    expect(k.repo.log()[0]).toMatchObject({ author: 'kernel', message: expect.stringMatching(/ritira la meccanica «Lotteria»/) });
    expect(k.bundles()).toEqual([]);
    // The world goes on, and the same mechanic may be asked again.
    for (let i = 0; i < 30; i++) k.tick(1 / 60);
    expect(k.faults.list().filter((f) => f.key.includes('lotteria'))).toEqual([]);
    expect((await k.forgeMechanic('la lotteria del borgo')).ok).toBe(true);
  });

  it('solo una meccanica del Concilio, per nome; mai un modulo del seme', async () => {
    const { k } = await world();
    expect(k.withdrawBundle('Bisogni')).toMatchObject({ ok: false, reason: expect.stringMatching(/nessuna meccanica del Concilio/) });
    expect(k.withdrawBundle('')).toMatchObject({ ok: false });
    expect(k.modules.has('sys.needs')).toBe(true);
  });
});
