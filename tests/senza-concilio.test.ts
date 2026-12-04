// What goes out without the Council (T665, ADR-0349; docs/design/mondo-dalla-libreria.md § 10 and § 2.2, the L6 of its chain): one predicate in
// the kernel (`councilAbsent`, `Council.absent`), whatever the cause; the menu without «Altro…», free crafting and new combinations; «Esamina»
// and «Leggi» from what is written, the text written online kept; no answer of the local models in a world that plays, not even for the share a
// knob rations (`CouncilAbsent`); the status line of the HUD. The rules learned and the recipes stay.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { CouncilAbsent } from '../src/kernel/agents/council';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks } from '../src/kernel/chunks';
import { COEFFICIENT_INFO, WANDERER_TASKS } from '../src/kernel/coefficients';
import { Kernel, LOOKS_FILE } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import type { FileMap } from '../src/kernel/types';

const TITLE = 'Il Mondo di Prova';

const withConfig = (files: FileMap, patch: Record<string, unknown>): FileMap => ({ ...files, 'universe.json': JSON.stringify({ ...JSON.parse(files['universe.json']), ...patch }, null, 2) + '\n' });
/** A world of the Council: its bible is not the local models'. */
const abroad = (files: FileMap): FileMap => ({ ...files, 'world/bible.json': JSON.stringify({ ...JSON.parse(files['world/bible.json']), title: TITLE }, null, 2) + '\n' });
/** The knobs of the lobby, the rest as the seed says. */
const knobs = (files: FileMap, coefficients: Record<string, number>): FileMap => withConfig(files, { ai: { ...JSON.parse(files['universe.json']).ai, coefficients } });

/**
 * A kernel over the files. `online`: the models say they are of that world (the Council of a world of the Council); otherwise the local
 * models of Valmora (offline). Every call is counted: the world's models and the local ones apart.
 */
async function boot(files: FileMap, online = false, answers: Record<string, unknown> = {}) {
  const ai = new MockAiModels();
  if (online) ai.world = TITLE;
  const calls: string[] = [];
  const text = ai.text.bind(ai);
  ai.text = (call: TextCall) => (calls.push(call.task ?? ''), call.task && answers[call.task] ? Promise.resolve(JSON.stringify(answers[call.task])) : text(call));
  const k = await Kernel.boot({ files, store: memoryStore(), ai, chunks: new MemoryChunks() });
  const local: string[] = [];
  const lt = k.council.localAiModels.text.bind(k.council.localAiModels);
  k.council.localAiModels.text = (call: TextCall) => (local.push(call.task ?? ''), lt(call));
  calls.length = 0;
  const shown: string[] = [];
  k.bus.on('ui:dialog', (e: { text: string }) => shown.push(e.text));
  return { k, calls, local, shown };
}

/** A thing of the module beside the wanderer. */
function beside(k: Kernel, module: string): number {
  const pc = k.wandererCarpet();
  return k.spawnModuleEntity(k.modules.get(module)!, pc.x + 1, pc.y, undefined, `prova-${module}`);
}

const ids = (opts: Array<{ id: string }>) => opts.map((o) => o.id);

describe('il predicato solo (T665)', () => {
  it('offline in un mondo del Concilio manca per ogni richiesta del viandante; online no; nel mondo del seme i modelli locali sono il suo Concilio', async () => {
    const off = await boot(abroad(bundledFiles));
    expect(off.k.absentTasks()).toEqual([...WANDERER_TASKS]);
    expect(off.k.councilLine()).toMatch(/^senza il Concilio/);
    const on = await boot(abroad(bundledFiles), true);
    expect(on.k.absentTasks()).toEqual([]);
    expect(on.k.councilLine()).toBeUndefined();
    const seed = await boot(bundledFiles);
    expect(seed.k.absentTasks()).toEqual([]);
  });

  it('una manopola a zero toglie solo i suoi compiti, e la riga dell’HUD dice quali', async () => {
    const { k } = await boot(knobs(abroad(bundledFiles), { actions: 0 }), true);
    expect(k.absentTasks()).toEqual(['action.judge', 'craft.free', 'craft.judge']);
    expect(k.councilLine()).toContain('niente «Altro…»');
    expect(k.councilLine()).not.toContain('si legge');
  });

  it('chi paga senza crediti è senza il Concilio, e un universo che si legge soltanto', async () => {
    const { k } = await boot(abroad(bundledFiles), true);
    k.council.hasCredits = () => false;
    expect(k.councilAbsent('text.examine')).toBe(true);
    k.council.hasCredits = undefined;
    k.council.readOnly = () => 'di un altro kernel';
    expect(k.councilAbsent('action.judge')).toBe(true);
  });

  it('uno specchio sa ciò che il suo server gli dice, solo dei compiti del viandante', async () => {
    const { k } = await boot(abroad(bundledFiles));
    (k as unknown as { mirror: boolean }).mirror = true;
    expect(k.absentTasks()).toEqual([]);
    k.setAbsentTasks(['action.judge', 'chunk.plan']);
    expect(k.absentTasks()).toEqual(['action.judge']);
    k.setAbsentTasks([]);
    expect(k.councilAbsent('action.judge')).toBe(false);
  });
});

describe('nessuna risposta dei modelli locali in un mondo che gioca (T665)', () => {
  it('offline in un mondo del Concilio nessuna chiamata parte, per nessun compito che scrive', async () => {
    const { k, calls, local } = await boot(abroad(bundledFiles));
    for (const task of [...WANDERER_TASKS, 'spell.name', 'player.death', 'content.items', 'forge.concept', 'council.session']) {
      await expect(k.council.write('narrator', task, 'prova')).rejects.toBeInstanceOf(CouncilAbsent);
    }
    expect(calls).toEqual([]);
    expect(local).toEqual([]);
    expect(k.feed().some((e) => /il Concilio non c'è per questo mondo/.test(e.text))).toBe(true);
  });

  it('la parte che una manopola razionata non lascia passare non va ai modelli locali: nessuno risponde', async () => {
    const { k, calls, local } = await boot(knobs(abroad(bundledFiles), { looks: 0.5 }), true);
    const outcome: string[] = [];
    for (let i = 0; i < 4; i++) outcome.push(await k.council.write('narrator', 'text.examine', 'prova').then(() => 'chiamata', (e) => (e instanceof CouncilAbsent ? 'nessuno' : 'errore')));
    expect(outcome).toEqual(['nessuno', 'chiamata', 'nessuno', 'chiamata']);
    expect(calls).toEqual(['text.examine', 'text.examine']);
    expect(local).toEqual([]);
  });

  it('nel mondo del seme i modelli locali rispondono come sempre', async () => {
    const { k, calls } = await boot(knobs(bundledFiles, { looks: 0 }));
    await expect(k.council.write('narrator', 'text.examine', 'prova')).resolves.toBeDefined();
    expect(calls).toEqual([]);
  });

  it('nessuna stringa di Valmora: esaminare, leggere, parlare, morire, pronunciare rune, offline in un mondo del Concilio', async () => {
    const { k, calls, local, shown } = await boot(abroad(bundledFiles));
    const sign = beside(k, 'object.sign');
    await k.perform(sign, 'esamina');
    await k.perform(sign, 'leggi');
    const npc = beside(k, 'npc.villager');
    await k.perform(npc, 'esamina');
    await k.talk(npc, 'Che notizie porti?');
    k.die('fame');
    await k.continueAfterDeath();
    expect(calls).toEqual([]);
    expect(local).toEqual([]);
    const said = [...shown, ...k.feed().map((e) => e.text)].join('\n');
    expect(said).not.toMatch(/Valmora/);
    expect(shown.join('\n')).not.toMatch(/Concilio|modell/i);
  });
});

describe('il menu nelle due condizioni (T665)', () => {
  it('di una cosa, di un individuo e di una casella: «Altro…» solo col Concilio, «Esamina» sempre', async () => {
    for (const online of [true, false]) {
      const { k } = await boot(abroad(bundledFiles), online);
      const sign = beside(k, 'object.sign');
      const npc = beside(k, 'npc.villager');
      for (const id of [sign, npc]) {
        const opts = ids(k.actionsFor(id));
        expect(opts, `${online} ${id}`).toContain('esamina');
        expect(opts.includes('altro'), `${online} ${id}`).toBe(online);
      }
      expect(ids(k.actionsFor(sign))).toContain('leggi');
      expect(ids(k.actionsFor(npc))).toContain('parla');
      const pc = k.wandererCarpet();
      for (let i = 0; i < 5; i++) k.tick(0.05);
      expect(k.tileAt(Math.floor(pc.x), Math.floor(pc.y)), 'la casella del viandante').toBeDefined();
      const tile = k.tileMenu(Math.floor(pc.x), Math.floor(pc.y));
      expect(ids(tile.options).includes('t:altro'), `casella ${online}`).toBe(online);
    }
  });

  it('senza il Concilio «Altro…» chiesto lo stesso (un menu di prima) non giudica niente e non impara niente', async () => {
    const { k, calls, local, shown } = await boot(abroad(bundledFiles));
    const crate = beside(k, 'object.crate');
    const rules = k.rules().length;
    expect(await k.freeAction(crate, 'lo prendo a calci')).toBe('Non succede niente.');
    expect(shown.at(-1)).toBe('Non succede niente.');
    expect(k.rules()).toHaveLength(rules);
    expect([...calls, ...local]).toEqual([]);
    // The free crafting the same, and a new combination.
    expect((await k.freeCraft('una zattera')).ok).toBe(false);
    expect([...calls, ...local]).toEqual([]);
  });
});

describe('«Esamina» e «Leggi» da ciò che è scritto (T665)', () => {
  it('senza il Concilio: la descrizione e la storia della cosa; online il testo scritto resta, e offline si legge quello', async () => {
    const files = abroad(bundledFiles);
    const off = await boot(files);
    const sign = beside(off.k, 'object.sign');
    const manifest = off.k.modules.get('object.sign')!.manifest;
    await off.k.perform(sign, 'esamina');
    expect(off.shown.at(-1)).toBe(`${manifest.description} ${manifest.lore}`);
    await off.k.perform(sign, 'leggi');
    expect(off.shown.at(-1)).toBe(manifest.lore);
    expect([...off.calls, ...off.local]).toEqual([]);

    // Online the Narrator writes it once: kept in the universe, never asked again.
    const on = await boot(files, true, { 'text.examine': { text: 'Il legno è segnato da mille coltelli.' }, 'text.read': { text: 'A nord: il mulino. A sud: il guado.' } });
    const s2 = beside(on.k, 'object.sign');
    await on.k.perform(s2, 'esamina');
    await on.k.perform(s2, 'esamina');
    await on.k.perform(s2, 'leggi');
    await on.k.perform(s2, 'leggi');
    expect(on.calls).toEqual(['text.examine', 'text.read']);
    expect(on.shown).toEqual(['Il legno è segnato da mille coltelli.', 'Il legno è segnato da mille coltelli.', 'A nord: il mulino. A sud: il guado.', 'A nord: il mulino. A sud: il guado.']);
    const kept = JSON.parse(on.k.files[LOOKS_FILE]).looks as Record<string, string>;
    expect(Object.values(kept)).toEqual(['Il legno è segnato da mille coltelli.', 'A nord: il mulino. A sud: il guado.']);
    expect(on.k.repo.log()[0]?.message).toMatch(/^sguardo: /);

    // The same universe played offline afterwards: what was written online is read, without a call.
    const later = await boot({ ...files, [LOOKS_FILE]: on.k.files[LOOKS_FILE] });
    const s3 = beside(later.k, 'object.sign');
    await later.k.perform(s3, 'esamina');
    await later.k.perform(s3, 'leggi');
    expect(later.shown).toEqual(['Il legno è segnato da mille coltelli.', 'A nord: il mulino. A sud: il guado.']);
    expect([...later.calls, ...later.local]).toEqual([]);
  });

  it('il file degli sguardi si legge senza fidarsi', async () => {
    const files = { ...abroad(bundledFiles), [LOOKS_FILE]: JSON.stringify({ looks: { 'examine|object.sign|': 42, 'read|object.sign|Cartello': '  Scritto.  ', x: null } }) };
    const { k, shown } = await boot(files);
    const sign = beside(k, 'object.sign');
    await k.perform(sign, 'leggi');
    expect(shown.at(-1)).toBe('Scritto.');
    await k.perform(sign, 'esamina');
    expect(shown.at(-1)).toContain(k.modules.get('object.sign')!.manifest.description!);
    const broken = await boot({ ...abroad(bundledFiles), [LOOKS_FILE]: '{ non è json' });
    await broken.k.perform(beside(broken.k, 'object.sign'), 'leggi');
    expect(broken.shown.at(-1)).toBe(broken.k.modules.get('object.sign')!.manifest.lore);
  });
});

describe('le regole imparate e le ricette valgono (T665)', () => {
  it('un’azione imparata online resta nel menu e si fa offline, senza chiamate', async () => {
    const files = abroad(bundledFiles);
    const on = await boot(files, true, { 'action.judge': { possible: true, story: 'Il coperchio si solleva.', effects: [{ type: 'message', text: 'Dentro odora di mele.' }, { type: 'needs', energy: -1 }], repeatable: true, label: 'Annusa dentro' } });
    const crate = beside(on.k, 'object.crate');
    await on.k.freeAction(crate, 'annuso dentro la cassa');
    const learned = on.k.actionsFor(crate).find((o) => o.label === 'Annusa dentro');
    expect(learned).toBeDefined();
    const off = await boot(on.k.files);
    const c2 = beside(off.k, 'object.crate');
    const menu = off.k.actionsFor(c2);
    expect(ids(menu)).not.toContain('altro');
    const again = menu.find((o) => o.label === 'Annusa dentro')!;
    expect(again).toBeDefined();
    await off.k.perform(c2, again.id);
    expect(off.shown.join(' ')).toContain('Dentro odora di mele.');
    expect([...off.calls, ...off.local]).toEqual([]);
  });

  it('una combinazione giudicata diventa una ricetta: offline si rifà, una nuova non si propone, un rifiuto resta', async () => {
    const files = abroad(bundledFiles);
    const on = await boot(files, true, { 'craft.judge': { possible: true, result: 'Ciotola di zuppa', reason: 'Il formaggio si scioglie nel pane bagnato.' } });
    on.k.give('item.pane', 2);
    on.k.give('item.formaggio', 2);
    const slot = (k: Kernel, item: string) => k.inventory().slots.findIndex((s) => s?.item === item);
    expect(on.k.canCombine(slot(on.k, 'item.pane'), slot(on.k, 'item.formaggio'))).toBe(true);
    expect(await on.k.combine(slot(on.k, 'item.pane'), slot(on.k, 'item.formaggio'))).toContain('Ciotola di zuppa');
    expect(on.calls).toEqual(['craft.judge']);
    const recipe = on.k.content.recipes.find((r) => r.inputs.length === 2 && r.inputs.some((i) => i.item === 'item.pane') && r.inputs.some((i) => i.item === 'item.formaggio'));
    expect(recipe?.output.item).toBe('item.zuppa');
    // Again online: the recipe, no call.
    expect(await on.k.combine(slot(on.k, 'item.formaggio'), slot(on.k, 'item.pane'))).toContain('Ciotola di zuppa');
    expect(on.calls).toEqual(['craft.judge']);

    const off = await boot(on.k.files);
    off.k.give('item.pane', 1);
    off.k.give('item.formaggio', 1);
    off.k.give('item.mela-rossa', 1);
    expect(off.k.canCombine(slot(off.k, 'item.pane'), slot(off.k, 'item.formaggio'))).toBe(true);
    expect(off.k.canCombine(slot(off.k, 'item.pane'), slot(off.k, 'item.mela-rossa'))).toBe(false);
    expect(await off.k.combine(slot(off.k, 'item.formaggio'), slot(off.k, 'item.pane'))).toContain('Ciotola di zuppa');
    expect(off.k.inventory().slots.some((s) => s?.item === 'item.zuppa')).toBe(true);
    // And the crafting tab has it, as every recipe of the things one carries.
    expect(off.k.content.recipes.some((r) => r.id === recipe!.id)).toBe(true);
    expect([...off.calls, ...off.local]).toEqual([]);

    // A refusal judged online stays a rule: offline it is said again, and the pair is offered.
    const no = await boot(files, true, { 'craft.judge': { possible: false, reason: 'Le mele non legano col formaggio.' } });
    no.k.give('item.mela-rossa', 1);
    no.k.give('item.formaggio', 1);
    expect(await no.k.combine(slot(no.k, 'item.mela-rossa'), slot(no.k, 'item.formaggio'))).toBe('Le mele non legano col formaggio.');
    const off2 = await boot(no.k.files);
    off2.k.give('item.mela-rossa', 1);
    off2.k.give('item.formaggio', 1);
    expect(off2.k.canCombine(slot(off2.k, 'item.formaggio'), slot(off2.k, 'item.mela-rossa'))).toBe(true);
    expect(await off2.k.combine(slot(off2.k, 'item.formaggio'), slot(off2.k, 'item.mela-rossa'))).toBe('Le mele non legano col formaggio.');
    expect([...off2.calls, ...off2.local]).toEqual([]);
  });

  it('le ricette scritte si fabbricano offline', async () => {
    const { k, calls, local } = await boot(abroad(bundledFiles));
    k.give('item.erbe', 3);
    expect(k.craft('ricetta.unguento')).toBe(true);
    expect(k.inventory().slots.some((s) => s?.item === 'item.unguento')).toBe(true);
    expect([...calls, ...local]).toEqual([]);
  });
});

describe('la lobby con le parole nuove (T665)', () => {
  it('a zero dice che cosa resta, senza i modelli locali', () => {
    expect(COEFFICIENT_INFO.actions.minimo).toMatch(/niente «Altro…»/);
    expect(COEFFICIENT_INFO.looks.minimo).toMatch(/già scritto/);
    expect(COEFFICIENT_INFO.studio.minimo).toBe('nello studio non risponde nessuno');
    for (const k of ['words', 'looks', 'actions', 'magic', 'studio', 'dialogues'] as const) expect(COEFFICIENT_INFO[k].minimo, k).not.toMatch(/modelli locali|generic/);
  });
});
