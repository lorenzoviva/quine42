// T711: the furniture a library lacks after its Genesis. After T682 (ADR-0362) every room of a complex is furnished by its function, but only
// with what the library has: neapolis had no table and no chair. Now the kinds a room of a function needs (`FURNITURE_KINDS`) are measured
// against the library (`furnitureLacking`), the director of the library asks the Forge and the Sculptor for those it lacks (the genre
// `furniture`, `npm run genera -- <u> --rigenera libreria --generi furniture --giro mobili`), and the kernel's rules by function, and the
// completion of the Scenografo's (`completeUseRules`), put them in the rooms as soon as they are there. Offline, the local models only.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { completeUseRules, complexSeedInterior } from '../src/kernel/complexinterior';
import { LIBRARY_STEP } from '../src/kernel/deferred';
import { FormCache, Forms, InlineRunner } from '../src/kernel/forms';
import { essentials, FURNITURE_KINDS, furnitureKind, furnitureLacking, isKind, wantedFurniture } from '../src/kernel/furniture';
import { Kernel } from '../src/kernel/kernel';
import { libraryDeficits, orderDeficits, type LibraryState } from '../src/kernel/library';
import { libraryRoundSteps } from '../src/kernel/libraryround';
import { memoryStore } from '../src/kernel/repo';
import { complexModelId, roomUseAt, type ComplexInfo } from '../src/kernel/complex';
import { parseArgs } from '../tools/generazione/genera';

/** The library of neapolis after the fourth run of the beta, its furniture as the rules read it: a stove, a cupboard, a bed, no table, no chair. */
const NEAPOLIS = [
  { id: 'banco', name: 'Banco da lavoro' },
  { id: 'barile', name: 'Barile' },
  { id: 'credenza', name: 'Credenza' },
  { id: 'furniture', name: 'Cassa' },
  { id: 'letto', name: 'Letto' },
  { id: 'obj-armadio-di-noce-a-foglie', name: 'Armadio di noce a foglie di platano' },
  { id: 'obj-forno-a-legna-della-bott', name: 'Forno a legna della bottega' },
  { id: 'obj-juke-box-del-bar', name: 'Juke-box del bar' },
  { id: 'part-giunti-di-calce-db6c2758', name: 'Parte: giunti di calce' },
  { id: 'prop-neapolis-bench', name: 'panchina' },
  { id: 'prop-neapolis-planter', name: 'vasi di piante' },
];

describe('i mobili che la libreria non ha (T711)', () => {
  it('le cose di ogni funzione, la casa in ogni mondo, botteghe e osterie dove ci sono i complessi; ciò che manca nell’ordine', () => {
    expect(FURNITURE_KINDS.slice(0, 2).map((k) => k.key)).toEqual(['table', 'chair']);
    expect(wantedFurniture(false).map((k) => k.key)).toEqual(['table', 'chair', 'bed', 'wardrobe', 'stove', 'cupboard']);
    expect(wantedFurniture(true).map((k) => k.key)).toEqual(['table', 'chair', 'bed', 'wardrobe', 'stove', 'cupboard', 'counter', 'shelf']);
    // Neapolis: no table and no chair (the bench of the street is no chair), and no shelf for its shops; its «banco» is a counter.
    expect(furnitureLacking(wantedFurniture(true), NEAPOLIS)).toEqual(['table', 'chair', 'shelf']);
    // Every request begins with a word of its kind: even the local models name the piece as what it is.
    for (const k of FURNITURE_KINDS) expect(isKind(k, { id: 'obj-x', name: k.request.split(' ')[0] }), k.key).toBe(true);
    // A part of a model is never a piece.
    expect(isKind(furnitureKind('table')!, { id: 'part-tavolo', name: 'Parte: il piano del tavolo' })).toBe(false);
  });

  it('il direttore della libreria li chiede finché ne mancano, prima del catalogo delle cose', () => {
    const state: LibraryState = {
      wanderers: [[0, 0]], lands: [], regions: 0, rolesUsed: [], roleInteriors: [], furniture: true, structures: {}, kinds: 9, kindsWanted: 8, items: 200, itemsWanted: 120, session: false, promises: [],
      things: 3, thingsWanted: 12, furnitureKinds: 5, furnitureKindsWanted: 8, furnitureLacking: ['table', 'chair', 'shelf'],
    };
    const asked = orderDeficits(libraryDeficits(state)).map((d) => d.key);
    expect(asked.filter((k) => k.startsWith('furniture:'))).toEqual(['furniture:table', 'furniture:chair', 'furniture:shelf']);
    // Among what has no place, what lacks most first: the things of a catalogue of 3 of 12 before the furniture of 5 of 8.
    expect(asked.indexOf('things:world')).toBeLessThan(asked.indexOf('furniture:table'));
    expect(libraryDeficits({ ...state, furnitureKinds: 8 }).some((d) => d.genre === 'furniture')).toBe(false);
    expect(libraryDeficits({ ...state, furnitureKindsWanted: 0 }).some((d) => d.genre === 'furniture')).toBe(false);
  });

  it('le regole del kernel per funzione: la cucina col tavolo e la sedia, una di ogni cosa prima', () => {
    const lib = [...NEAPOLIS, { id: 'obj-tavolo', name: 'Tavolo di castagno' }, { id: 'obj-sedia', name: 'Sedia impagliata' }];
    const of = (use: string) => complexSeedInterior(lib)!.rules.find((r) => r.use === use);
    expect(of('kitchen')).toMatchObject({ furniture: ['obj-forno-a-legna-della-bott', 'credenza', 'obj-tavolo', 'obj-sedia'], count: 4 });
    expect(of('living')?.furniture).toEqual(['credenza', 'obj-tavolo', 'obj-sedia', 'obj-armadio-di-noce-a-foglie']);
    // Without them, as before (T682).
    expect(complexSeedInterior(NEAPOLIS)!.rules.find((r) => r.use === 'kitchen')).toMatchObject({ furniture: ['obj-forno-a-legna-della-bott', 'credenza'], count: 3 });
  });

  it('le regole dello Scenografo di una funzione prendono dalla libreria ciò che le manca, e restano le stesse senza', () => {
    // The Scenografo's rules of neapolis's block, chosen before the library had a table.
    const rules = [
      { room: 'cellar' as const, furniture: ['barile'], count: 2 },
      { use: 'kitchen' as const, furniture: ['credenza', 'obj-forno-a-legna-della-bott', 'banco'], count: 2 },
      { use: 'living' as const, furniture: ['credenza', 'prop-neapolis-bench'], count: 3 },
      { use: 'bedroom' as const, furniture: ['letto'], count: 2 },
      { use: 'shop' as const, furniture: ['banco'], count: 2 },
      { room: 'small' as const, furniture: ['furniture'], count: 1 },
    ];
    expect(completeUseRules(rules, NEAPOLIS)).toEqual(rules);
    const lib = [...NEAPOLIS, { id: 'obj-tavolo', name: 'Tavolo di castagno' }, { id: 'obj-sedia', name: 'Sedia impagliata' }];
    const done = completeUseRules(rules, lib);
    expect(done[1]).toEqual({ use: 'kitchen', furniture: ['credenza', 'obj-forno-a-legna-della-bott', 'banco', 'obj-tavolo', 'obj-sedia'], count: 4 });
    expect(done[2]).toEqual({ use: 'living', furniture: ['credenza', 'prop-neapolis-bench', 'obj-tavolo', 'obj-sedia'], count: 5 });
    // What has its own, or no function, stays as it was.
    for (const i of [0, 3, 4, 5]) expect(done[i]).toBe(rules[i]);
    expect(essentials('kitchen').map((k) => k.key)).toEqual(['table', 'chair']);
  });

  it('una funzione senza regola sua, che una regola generica prenderebbe prima, ha prima quella del kernel se ha il tavolo o la sedia', () => {
    // The lot of neapolis's centre: no rule of the kitchen, and «every room» with the cupboard, the bed and the wardrobe before the kernel's.
    const rules = [
      { room: 'cellar' as const, furniture: ['barile'], count: 2 },
      { use: 'living' as const, furniture: ['credenza'], count: 3 },
      { room: 'room' as const, furniture: ['credenza', 'letto', 'obj-armadio-di-noce-a-foglie'], count: 2 },
    ];
    const before = complexSeedInterior(NEAPOLIS)!.rules;
    expect(completeUseRules(rules, NEAPOLIS, before)).toEqual(rules);
    const lib = [...NEAPOLIS, { id: 'obj-tavolo', name: 'Tavolo di castagno' }, { id: 'obj-sedia', name: 'Sedia impagliata' }];
    const seed = complexSeedInterior(lib)!.rules;
    const done = completeUseRules(rules, lib, seed);
    expect(done.map((r) => r.use ?? r.room)).toEqual(['cellar', 'living', 'kitchen', 'dining-hall', 'room']);
    expect(done[2].furniture).toEqual(['obj-forno-a-legna-della-bott', 'credenza', 'obj-tavolo', 'obj-sedia']);
    // A bedroom keeps the Scenografo's «every room»: the kernel puts ahead only the functions of the table and the chairs.
    expect(done.some((r) => r.use === 'bedroom')).toBe(false);
  });
});

/** The local models as the generator's queue: not offline (the director asks only with models). */
class Queue extends MockAiModels {
  readonly name = 'differita' as 'offline';
}

/** A seed with the library of neapolis: no table, no chair (the seed's own furniture has neither). */
function withoutTables(): Record<string, string> {
  const files = { ...bundledFiles };
  const index = JSON.parse(files['models/index.json']) as Record<string, { class?: string; name?: string }>;
  for (const [id, e] of Object.entries(index)) if (e.class === 'furniture' && FURNITURE_KINDS.slice(0, 2).some((k) => isKind(k, { id, name: e.name ?? id }))) delete index[id];
  files['models/index.json'] = JSON.stringify(index, null, 2) + '\n';
  return files;
}

describe('il generatore chiede solo i mobili (T711, --rigenera libreria --generi furniture)', () => {
  it('una libreria senza tavoli né sedie li riceve dal genere nuovo, e una cucina dei complessi li ha', async () => {
    expect(parseArgs(['neapolis', '--rigenera', 'libreria', '--generi', 'furniture', '--giro', 'mobili'], 'H:/x')).toMatchObject({ mode: 'libreria', generi: ['furniture'], giro: 'mobili' });
    const k = await Kernel.boot({ files: withoutTables(), store: memoryStore(), ai: new Queue() });
    const before = k.libraryState();
    expect(before.furnitureLacking?.slice(0, 2)).toEqual(['table', 'chair']);
    const ids: string[] = [];
    for await (const s of libraryRoundSteps(k, { genres: ['furniture'] }, new Set())) {
      ids.push(s.id);
      expect(await s.run()).toBe(true);
    }
    // Every kind the seed lacks in one run (T818): the cap of the Forge (`ai.maxForges`, 3 in the seed) is a session's of play.
    expect(ids).toEqual([`${LIBRARY_STEP}furniture:table`, `${LIBRARY_STEP}furniture:chair`, `${LIBRARY_STEP}furniture:wardrobe`, `${LIBRARY_STEP}furniture:stove`]);
    expect(k.libraryState().furnitureLacking).toEqual([]);
    // Pieces of furniture of the Council, of the role of the furniture, with their models in the library; none of them stands in the places.
    const made = [...k.modules.values()].map((m) => m.manifest).filter((m) => m.role === 'furniture');
    expect(made.map((m) => m.name)).toEqual(expect.arrayContaining(['Tavolo', 'Sedia']));
    for (const m of made) {
      expect(m.appearance?.class).toBe('furniture');
      expect(m.spawn).toBeUndefined();
      expect(m.vehicle).toBeUndefined();
      expect(k.forms.furniture()).toContain(m.appearance!.model);
    }
    // A kitchen of the seed's lot, as the world furnishes it now: a table and a chair (T834: whatever stands in its yards).
    const table = made.find((m) => m.name === 'Tavolo')!.appearance!.model!;
    const chair = made.find((m) => m.name === 'Sedia')!.appearance!.model!;
    const forms = new Forms(new InlineRunner(new FormCache()));
    forms.load(k.repo.working);
    const block = complexModelId('neapolis', 'lot');
    expect(forms.interiorSpec(block)!.rules.find((r) => r.use === 'kitchen')?.furniture).toEqual(expect.arrayContaining([table, chair]));
    const f = await forms.settled(block, 2);
    const r = f!.result!;
    const info = r.complex as ComplexInfo;
    const useAt = roomUseAt(info);
    const inKitchen = (r.furniture ?? []).filter((it) => useAt((it.box[0] + it.box[3]) / 2, (it.box[1] + it.box[4]) / 2, it.box[2] + 1) === 'kitchen').map((it) => it.id);
    expect(inKitchen).toContain(table);
    expect(inKitchen).toContain(chair);
  }, 300_000);
});
