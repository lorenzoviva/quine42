// T668 (ADR-0352; docs/design/mondo-dalla-libreria.md § 13, the L9 of its chain): one way only, online too. Every new place is composed by
// the kernel from the library, with the Council and without, in Valmora too: the same place with the same library is the same plan online and
// offline; no call a place; neither the reach, nor a quota of a minute, nor the master's pace keeps a place a draft; a place composed is no
// card and the cards of the places the Cartographer planned before stay; the things new to the places, and the quarter of a region, are asked
// by the enrichment. The local models answer: no network.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { bundledFiles } from '../src/kernel/bundle';
import { allCards, CARDS_FILE, COMUNE } from '../src/kernel/cards';
import { MemoryChunks, type ChunkRecord } from '../src/kernel/chunks';
import { CENSUS, COEFFICIENT_INFO, hourlyEstimate, RATIONED_KEYS, rationedKnob } from '../src/kernel/coefficients';
import { composePlace, EXTRA_RIDE, ridesWanted, type ComposeInput } from '../src/kernel/compose';
import { PLACE_RIDES } from '../src/kernel/vehicleclaim';
import { Kernel } from '../src/kernel/kernel';
import { LIBRARY_GENRES, LIBRARY_TASKS, libraryDeficits, orderDeficits, THINGS_FLOOR, type LibraryState } from '../src/kernel/library';
import { drawName, fitRegion } from '../src/kernel/names';
import { memoryStore } from '../src/kernel/repo';
import { readConfig } from '../src/kernel/universe';
import { prepareUniverse } from '../src/kernel/universes';
import type { FileMap } from '../src/kernel/types';
import type { ChunkPlan } from '../src/kernel/agents/cartography';
import { leggiUniverso } from '../lab/banco/universi-cloud/strumenti/carica';
import { develop } from './world';

/** The store of the plans, keeping what is written to it. */
class Kept extends MemoryChunks {
  plans = new Map<string, ChunkPlan>();
  async save(key: string, record: ChunkRecord): Promise<void> {
    this.plans.set(key, JSON.parse(JSON.stringify(record.plan)));
    return super.save(key, record);
  }
}

/** The local models, counting every call. `online`: they stand for the Council of the world (no world of their own, not `offline`). */
class Counted extends MockAiModels {
  calls: string[] = [];
  constructor(online = false) {
    super();
    if (online) {
      this.world = undefined;
      (this as { name: string }).name = 'prova';
    }
  }
  async text(call: TextCall): Promise<string> {
    this.calls.push(call.task ?? '');
    return super.text(call);
  }
}

const cloud = (name: string): FileMap => prepareUniverse(leggiUniverso(`lab/banco/universi-cloud/${name}`).files, bundledFiles).files;
const withAi = (files: FileMap, ai: Record<string, unknown>): FileMap => {
  const cfg = JSON.parse(files['universe.json']);
  return { ...files, 'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, ...ai } }, null, 2) + '\n' };
};
/** Nothing the world does by itself but its places: the knobs at 0, so what a test counts is the places'. */
const QUIET = { chunks: 1, models: 0, sessions: 0, plots: 0, dialogues: 0, people: 0, packs: 0, entities: 0, inhabitants: 0, pieces: 0, reviews: 0, interiors: 0, lives: 0 };

async function boot(files: FileMap, online: boolean) {
  const ai = new Counted(online);
  const chunks = new Kept();
  const k = await Kernel.boot({ files, store: memoryStore(), ai, chunks });
  ai.calls.length = 0;
  return { k, ai, chunks };
}

/** The places of a ring far from the start, where no test world has a plan. */
const FAR: Array<[number, number]> = [[7, 7], [8, 7], [7, 8], [-9, 6], [-9, 7], [12, -11], [13, -11], [0, 15]];

/** A plan without what the kernel writes as the place is lived (when it was last seen). */
const bare = (p: ChunkPlan | undefined) => {
  if (!p) return p;
  const { seen: _seen, ...rest } = p as ChunkPlan & { seen?: number };
  return rest;
};

describe('una via sola: online e offline lo stesso luogo (T668)', () => {
  it('con la stessa libreria lo stesso luogo è lo stesso piano, col Concilio e coi modelli locali fuori dal loro mondo; nessuna chiamata per luogo', async () => {
    const files = withAi(cloud('neapolis'), { coefficients: QUIET });
    const online = await boot(files, true);
    const offline = await boot(files, false);
    expect(online.k.localModelsAbroad()).toBe(false);
    expect(offline.k.localModelsAbroad()).toBe(true);
    for (const [cx, cy] of FAR) {
      expect(await online.k.planAhead(cx, cy)).toBe('nuovo');
      expect(await offline.k.planAhead(cx, cy)).toBe('nuovo');
    }
    for (const [cx, cy] of FAR) {
      const keyOf = (k: Kernel) => (k as unknown as { recordKey(c: { cx: number; cy: number; key: string }): string }).recordKey({ cx, cy, key: `${cx},${cy}` });
      const key = keyOf(online.k);
      const a = bare(online.chunks.plans.get(key));
      expect(a, `${cx},${cy}`).toBeDefined();
      expect(bare(offline.chunks.plans.get(keyOf(offline.k))), `${cx},${cy}`).toEqual(a);
      // No card: nobody wrote it (the author's answer 4 A).
      expect(a!.card).toBeUndefined();
      expect(a!.fresh).toEqual([]);
      expect(a!.ground).toEqual([]);
    }
    expect(online.ai.calls).toEqual([]);
    expect(offline.ai.calls).toEqual([]);
  }, 120_000);

  it('a Valmora coi suoi modelli lo stesso: i luoghi li compone il kernel, il Cartografo finto non è chiamato', async () => {
    const { k, ai, chunks } = await boot(withAi(bundledFiles, { coefficients: QUIET }), false);
    await develop(k);
    const loaded = [...k.chunks.values()];
    expect(loaded.length).toBeGreaterThan(8);
    expect(loaded.every((c) => c.stage === 'planned')).toBe(true);
    expect(ai.calls.filter((t) => t === 'chunk.plan')).toEqual([]);
    expect(chunks.plans.size).toBeGreaterThan(8);
    for (const p of chunks.plans.values()) expect(p.card).toBeUndefined();
    // The same world again: the same plans.
    const again = await boot(withAi(bundledFiles, { coefficients: QUIET }), false);
    await develop(again.k);
    for (const [key, p] of chunks.plans) if (again.chunks.plans.has(key)) expect(bare(again.chunks.plans.get(key)), key).toEqual(bare(p));
  }, 120_000);

  it('né il raggio, né la quota al minuto, né la pausa del master tengono un luogo in bozza: ogni luogo caricato si compone', async () => {
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, game: { ...cfg.game, mode: 'multiplayer' }, ai: { ...cfg.ai, coefficients: QUIET, placesPerMinute: 1 } }, null, 2) + '\n' };
    const { k, ai } = await boot(files, true);
    k.applyPace({ mode: 'hold' }, true);
    expect(k.paceHeld()).toBe(true);
    await develop(k);
    const loaded = [...k.chunks.values()];
    expect(loaded.length).toBeGreaterThan(8);
    expect(loaded.filter((c) => c.stage === 'draft').map((c) => c.key)).toEqual([]);
    expect(ai.calls.filter((t) => t === 'chunk.plan')).toEqual([]);
  }, 120_000);

  it('le carte dei luoghi già fatti restano; un luogo composto non ne aggiunge', async () => {
    // A universe the Cartographer planned before: the card of a place in `world/cards.json`, as it was written then.
    const old = { author: 'cartographer', payer: 'ada', holder: 'ada', usd: 0.004, name: 'Colle dei Gelsi' };
    const files = { ...withAi(bundledFiles, { coefficients: QUIET }), [CARDS_FILE]: JSON.stringify({ uses: {}, chunks: { '3_3': old } }, null, 1) + '\n' };
    const { k, chunks } = await boot(files, false);
    const before = allCards(k.files).filter((c) => c.tipo === 'chunk').map((c) => c.id);
    expect(before).toContain('chunk:3_3');
    expect(await k.planAhead(9, 9)).toBe('nuovo');
    const plan = [...chunks.plans.values()].at(-1)!;
    expect(plan.card).toBeUndefined();
    k.repo.commit('prova', 'kernel');
    const after = JSON.parse((k as unknown as { cards: { toJson(): string } }).cards.toJson());
    expect(Object.keys(after.chunks)).toEqual(['3_3']);
    expect(after.chunks['3_3']).toMatchObject({ payer: 'ada', holder: 'ada', usd: 0.004 });
  }, 60_000);
});

describe('il censimento, la manopola e la stima dopo la via sola (T668)', () => {
  it('`chunk.plan` non è più un compito; la manopola dei luoghi è il ritmo dell’arricchimento e non si raziona', () => {
    expect(CENSUS.find((c) => c.compito === 'chunk.plan')).toBeUndefined();
    const knobbed = CENSUS.filter((c) => c.coefficiente === 'chunks').map((c) => c.compito).sort();
    expect(knobbed).toEqual(['library.delve', 'library.interiors', 'library.names', 'library.net', 'library.people', 'library.precinct', 'library.props', 'library.region', 'library.repertoire', 'library.review', 'library.structure', 'library.work', 'region.quarter']);
    for (const c of CENSUS.filter((x) => x.coefficiente === 'chunks')) {
      expect(c.tetto, c.compito).toBe('newContentsPerHour');
      expect(rationedKnob(c.compito), c.compito).toBeUndefined();
    }
    expect(RATIONED_KEYS).not.toContain('chunks');
    expect(COEFFICIENT_INFO.chunks.testo).toMatch(/ritmo dell’arricchimento/);
    expect(COEFFICIENT_INFO.chunks.minimo).toMatch(/nascono lo stesso/);
  });

  it('la stima oraria non ha più la riga dei piani: a manopola zero i luoghi non costano e la libreria non riceve niente', () => {
    const ai = readConfig(bundledFiles).config.ai;
    const full = hourlyEstimate(ai);
    expect(full.righe.find((r) => r.voce === COEFFICIENT_INFO.chunks.nome)).toBeUndefined();
    const zero = hourlyEstimate({ ...ai, coefficients: { ...(ai.coefficients as object), chunks: 0 } as never });
    const sum = (e: typeof full, voce: RegExp) => e.righe.filter((r) => voce.test(r.voce)).reduce((n, r) => n + r.chiamate, 0);
    expect(sum(full, /Arricchimento/)).toBeGreaterThan(0);
    expect(sum(zero, /Arricchimento/)).toBe(0);
    // What shares the ceiling (a kind, a thing, the packs, the sessions) stops with it.
    expect(sum(zero, /Cose nuove|Tipi di abitanti|Pacchetti|Sessioni/)).toBe(0);
    expect(zero.dollari).toBeLessThan(full.dollari);
  });
});

describe('ciò che i luoghi chiedevano lo chiede l’arricchimento (T668)', () => {
  const state = (o: Partial<LibraryState> = {}): LibraryState => ({
    wanderers: [[0, 0]],
    lands: [{ region: 'r', center: [0, 0], radius: 1, settles: true, weighed: true, names: 8, namesWanted: 8, nuclei: 2, nucleiWanted: 2, roles: [] }, { settles: true, weighed: true, names: 10, namesWanted: 10, nuclei: 2, nucleiWanted: 2, roles: [] }],
    regions: 1,
    rolesUsed: [],
    roleInteriors: [],
    furniture: true,
    structures: {},
    kinds: 8,
    kindsWanted: 8,
    items: 200,
    itemsWanted: 120,
    session: false,
    promises: [],
    ...o,
  });
  const keys = (s: LibraryState) => orderDeficits(libraryDeficits(s)).map((d) => d.key);

  it('una cosa nuova per i luoghi finché il catalogo ne ha poche, alla sua manopola; mai a zero', () => {
    expect(keys(state())).toEqual([]);
    expect(keys(state({ things: 7, thingsWanted: THINGS_FLOOR }))).toEqual(['things:world']);
    expect(keys(state({ things: THINGS_FLOOR, thingsWanted: THINGS_FLOOR }))).toEqual([]);
    expect(keys(state({ things: 0, thingsWanted: 0 }))).toEqual([]);
    expect(LIBRARY_TASKS.things).toBe('forge.concept');
  });

  it('il quartiere di una regione abitata che non l’ha, dopo i suoi pesi; quello di un pianeta dove sta un viandante', () => {
    const s = state();
    const lands = [{ ...s.lands[0], quarterless: true, weighed: false }, s.lands[1]];
    expect(keys(state({ lands }))).toEqual(['distribution:r', 'quarter:r']);
    expect(keys(state({ bands: [2] }))).toEqual(['quarter:band:2']);
    expect(LIBRARY_GENRES.indexOf('quarter')).toBeGreaterThan(LIBRARY_GENRES.indexOf('distribution'));
    expect(LIBRARY_TASKS.quarter).toBe('region.quarter');
  });

  it('il direttore chiede alla Fucina una cosa per i luoghi, pagata dal mondo, entro le Fucine della sessione', async () => {
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, coefficients: { ...QUIET, entities: 1 }, maxForges: 1 } }, null, 2) + '\n' };
    const { k, ai } = await boot(files, true);
    const before = k.catalog().length;
    const s = k.libraryState();
    expect(s.thingsWanted).toBe(THINGS_FLOOR);
    // The seed's catalogue is rich: the deficit is forced, the writer is the one of the game.
    expect(k.enriching.askable({ genre: 'things', target: 'world', key: 'things:world', distance: Infinity, want: 1, lack: 1 })).toBe(true);
    expect(await k.enrich({ genre: 'things', target: 'world', key: 'things:world', distance: Infinity, want: 1, lack: 1 })).toBe(true);
    expect(ai.calls).toContain('forge.concept');
    expect(k.catalog().length).toBe(before + 1);
    const made = k.catalog().find((e) => !bundledFiles[`modules/${e.id}/manifest.json`])!;
    expect(k.modules.get(made.id)!.manifest.spawn).toBeDefined();
    expect(k.modules.get(made.id)!.manifest.persona).toBeUndefined();
    // The cap of the session: one Forge, no more.
    expect(k.rhythmLeft('things')).toBe(false);
    expect(await k.growThings()).toBe(false);
    expect(COMUNE).toBe('comune');
  }, 60_000);
});

describe('i nomi di una regione vanno ai suoi luoghi (T668)', () => {
  it('un nome di una regione che dice un altro ambiente vale per ogni luogo della regione; un ruolo, il suo ambiente e le terre comuni restano', () => {
    const environments = new Set(['collina', 'piazza', 'parco']);
    const of = (id: string) => (id === 'colle' ? 'collina' : undefined);
    // Every place of a region has the region's environment: «fits: piazza» would never be given there.
    expect(fitRegion({ name: 'Belvedere dei Platani', kind: 'place', region: 'colle', fits: 'piazza' }, of, environments)).toEqual({ name: 'Belvedere dei Platani', kind: 'place', region: 'colle' });
    expect(fitRegion({ name: 'Salita dei Gelsi', kind: 'place', region: 'colle', fits: 'collina' }, of, environments).fits).toBe('collina');
    expect(fitRegion({ name: 'Osteria del Pino', kind: 'shop', region: 'colle', fits: 'inn' }, of, environments).fits).toBe('inn');
    expect(fitRegion({ name: 'Piazza del Pesce', kind: 'place', fits: 'piazza' }, of, environments).fits).toBe('piazza');
    expect(fitRegion({ name: 'Largo Ignoto', kind: 'place', region: 'altrove', fits: 'piazza' }, of, environments).fits).toBe('piazza');
    // Given: a place of the region composed after takes it.
    const entries = [fitRegion({ name: 'Belvedere dei Platani', kind: 'place' as const, region: 'colle', fits: 'piazza' }, of, environments)];
    expect(drawName(entries, { kind: 'place', region: 'colle', fits: ['collina'] }, 7)?.name).toBe('Belvedere dei Platani');
    expect(drawName([{ name: 'Belvedere dei Platani', kind: 'place', region: 'colle', fits: 'piazza' }], { kind: 'place', region: 'colle', fits: ['collina'] }, 7)).toBeUndefined();
  });
});

describe('i veicoli del Concilio nei luoghi composti (T668)', () => {
  const input = (over: Partial<ComposeInput> = {}): ComposeInput => ({
    seed: 7,
    cx: 0,
    cy: 0,
    environments: [{ id: 'porto', name: 'Porto', description: 'Moli e reti.', settles: true }],
    things: [],
    indoor: new Set(),
    fragments: [],
    laid: () => ({ codes: new Set(['g', 'w']), structures: [] }),
    ...over,
  });

  it('un luogo abitato dove un veicolo può muoversi ne ha sempre almeno uno (T678), uno in più ogni tanto, sempre gli stessi per lo stesso luogo; altrove mai', () => {
    let extra = 0;
    const N = 400;
    for (let i = 0; i < N; i++) {
      const p = composePlace(input({ cx: i, cy: -i, rides: [{ id: 'veh.barca' }, { id: 'veh.chiatta', weight: 0 }] }))!;
      const rides = p.objects.filter((o) => o.module.startsWith('veh.'));
      // One, now and then two (a settlement that is not a centre and has no wide streets): never a vehicle of weight 0.
      expect(rides.length).toBeGreaterThanOrEqual(1);
      expect(rides.length).toBeLessThanOrEqual(2);
      for (const r of rides) expect(r).toEqual({ module: 'veh.barca', where: 'outside' });
      if (rides.length === 2) extra++;
      expect(composePlace(input({ cx: i, cy: -i, rides: [{ id: 'veh.chiatta', weight: 0 }, { id: 'veh.barca' }] }))).toEqual(p);
    }
    expect(extra / N).toBeGreaterThan(EXTRA_RIDE - 0.1);
    expect(extra / N).toBeLessThan(EXTRA_RIDE + 0.1);
    // Not a settlement: none. No ride offered: none.
    for (let i = 0; i < 50; i++) {
      expect(composePlace(input({ cx: i, environments: [{ id: 'bosco', name: 'Bosco', description: 'Alberi.' }], rides: [{ id: 'veh.barca' }] }))!.objects).toEqual([]);
      expect(composePlace(input({ cx: i }))!.objects).toEqual([]);
    }
  });

  it('due o tre veicoli sulle strade larghe e nel centro, diversi finché ce ne sono, al più PLACE_RIDES; un porto prima una barca (T678)', () => {
    expect(ridesWanted({ settles: true }, false, 0.9)).toBe(1);
    expect(ridesWanted({ settles: true }, false, 0)).toBe(2);
    expect(ridesWanted({ settles: true, street: true }, false, 0.9)).toBe(2);
    expect(ridesWanted({ settles: true, street: true }, true, 0.9)).toBe(3);
    expect(ridesWanted({ settles: true, street: true }, true, 0)).toBe(PLACE_RIDES);
    expect(ridesWanted({ street: true }, false, 0)).toBe(2);
    expect(ridesWanted({ shore: true }, false, 0)).toBe(1);
    expect(ridesWanted({}, true, 0)).toBe(0);
    const city = [{ id: 'viale', name: 'Viale', description: 'Case e negozi.', settles: true, street: true }];
    const rides = [{ id: 'veh.bici', medium: 'land' as const }, { id: 'veh.moto', medium: 'land' as const }, { id: 'veh.motorino', medium: 'land' as const }];
    for (let i = 0; i < 60; i++) {
      const p = composePlace(input({ cx: 0, cy: 0, start: false, centre: true, environments: city, rides, seed: i }))!;
      const got = p.objects.filter((o) => o.module.startsWith('veh.')).map((o) => o.module);
      expect(got.length).toBe(3);
      expect(new Set(got).size).toBe(3);
    }
    // A harbour: a boat first, where one floats there.
    const harbour = [{ id: 'molo', name: 'Molo', description: 'Barche.', shore: true }];
    for (let i = 0; i < 60; i++) {
      const p = composePlace(input({ cx: i, environments: harbour, rides: [{ id: 'veh.barca', medium: 'water' }, { id: 'veh.carro', medium: 'land', weight: 10 }] }))!;
      expect(p.objects.filter((o) => o.module.startsWith('veh.'))[0]).toEqual({ module: 'veh.barca', where: 'outside' });
    }
  });
});
