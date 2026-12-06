// World lexicon for non-Earth worlds (T686, ADR-0360):
// in worlds that are not Earth (void, planets, invented settings), food, plants, animals and organic materials take names
// from the world's lexicon (`world/lexicon.json`), never explained like a glossary; terrestrial names are flagged by the
// validator and the closed decision `items.earthNames`; on Earth-like worlds (neapolis, medieval…) lemons stay lemons;
// `--rigenera oggetti` (`itemRenameSteps`, `library.renameItems`) renames terrestrial library items of existing universes.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { JEV_MODEL, JevDecisionModels } from '../src/kernel/ai/decisions';
import { Council, lexiconSummary, wordsOf } from '../src/kernel/agents/council';
import { drawNames } from '../src/kernel/agents/cartography';
import { glossaryBreak, metaBreak } from '../src/kernel/fourthwall';
import { worldNames } from '../src/kernel/promises';
import { WORLD_THEMES } from '../src/kernel/themes';
import { DEFAULT_NATURE } from '../src/kernel/nature';
import {
  earthNameIssues,
  estimateRenameCost,
  mergeWorldLexicon,
  readWorldLexicon,
  WORLD_LEXICON_FILE,
  worldLexiconErrors,
  worldLexiconFileErrors,
  worldOrigin,
  writeWorldLexicon,
  type WorldWord,
} from '../src/kernel/worldlexicon';
import { itemRenameSteps } from '../src/kernel/itemrename';
import { beforeTag } from '../src/kernel/regenerate';
import { parseArgs } from '../tools/generazione/genera';
import type { FileMap, ItemDef } from '../src/kernel/types';

const spaceTheme = WORLD_THEMES.find((t) => t.id === 'space')!;
const modernTheme = WORLD_THEMES.find((t) => t.id === 'moderno')!;
const futuristicTheme = WORLD_THEMES.find((t) => t.id === 'futuristico')!;

function spaceFiles(extra: FileMap = {}): FileMap {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const nature = {
    ...DEFAULT_NATURE,
    ...spaceTheme.nature,
    planets: [
      { geography: 'continent', relief: 'true', sky: 'earth', day: 600, gravity: 0.7, climates: ['temperate', 'desert'], name: 'Aldora' },
      { geography: 'continent', relief: 'true', sky: 'earth', day: 900, gravity: 1.2, climates: ['frozen'], name: 'Brina' },
    ],
  };
  return {
    ...bundledFiles,
    'universe.json': JSON.stringify({ ...cfg, nature }, null, 2) + '\n',
    'prompts/theme.md': spaceTheme.text + '\n',
    'world/bible.json': JSON.stringify({ title: 'Astra', tone: 'concreto', summary: 'Stazioni nel vuoto tra le stelle e colonie su Brina e Aldora.', places: ['Stazione Nodo', 'Brina'], characters: [], facts: [], mysteries: [] }, null, 2) + '\n',
    ...extra,
  };
}

function neapolisFiles(extra: FileMap = {}): FileMap {
  return {
    ...bundledFiles,
    'prompts/theme.md': modernTheme.text + '\n',
    'world/bible.json': JSON.stringify({ title: 'Neapolis', tone: 'vivace', summary: 'Una grande città di mare negli anni Novanta.', places: ['Piazza del Mercato'], characters: [], facts: [], mysteries: [] }, null, 2) + '\n',
    ...extra,
  };
}

class RecordingModels extends MockAiModels {
  readonly name = 'differita' as 'offline';
  calls: TextCall[] = [];
  overrides = new Map<string, (call: TextCall, count: number) => unknown>();
  private counts = new Map<string, number>();

  constructor() {
    super();
    this.world = undefined;
    this.latency = 0;
  }

  async text(call: TextCall): Promise<string> {
    this.calls.push(call);
    const n = (this.counts.get(call.task) ?? 0) + 1;
    this.counts.set(call.task, n);
    const fn = this.overrides.get(call.task);
    if (fn) {
      const res = fn(call, n);
      if (res !== undefined) return typeof res === 'string' ? res : JSON.stringify(res);
    }
    return super.text(call);
  }
}

describe('worldOrigin: Earth vs non-Earth worlds (T686)', () => {
  it('keeps Earth presets as Earth and detects void, planets, off-Earth bibles and invented worlds', () => {
    expect(worldOrigin(bundledFiles).nonEarth).toBe(false);
    expect(worldOrigin(neapolisFiles()).nonEarth).toBe(false);
    for (const id of ['medievale', 'steampunk', 'moderno', 'western', 'pirates', 'futuristico'] as const) {
      const t = WORLD_THEMES.find((x) => x.id === id)!;
      const cfg = JSON.parse(bundledFiles['universe.json']);
      const files: FileMap = {
        ...bundledFiles,
        'universe.json': JSON.stringify({ ...cfg, ...(t.nature ? { nature: { ...DEFAULT_NATURE, ...t.nature } } : {}) }),
        'prompts/theme.md': t.text,
      };
      expect(worldOrigin(files).nonEarth, id).toBe(false);
    }
    // Space (astra): non-Earth by nature.
    expect(worldOrigin(spaceFiles())).toMatchObject({ nonEarth: true });
    // Futuristic (sidera): non-Earth only if its bible places it off Earth.
    const sideraOffEarth: FileMap = {
      ...bundledFiles,
      'prompts/theme.md': futuristicTheme.text,
      'world/bible.json': JSON.stringify({ title: 'Sidera', tone: 'cupo', summary: 'Una colonia orbitale su un esopianeta piovoso.', places: [], characters: [], facts: [], mysteries: [] }),
    };
    expect(worldOrigin(sideraOffEarth).nonEarth).toBe(true);
    // Custom invented world (floating islands / crystal world).
    const customInvented: FileMap = {
      ...bundledFiles,
      'prompts/theme.md': 'Un arcipelago di isole fluttuanti con flora aliena e cristalli vivi.',
      'world/bible.json': JSON.stringify({ title: 'Aeris', tone: 'meraviglia', summary: 'Isole fluttuanti sopra un mare di nubi con flora aliena.', places: [], characters: [], facts: [], mysteries: [] }),
    };
    expect(worldOrigin(customInvented).nonEarth).toBe(true);
  });
});

describe('world/lexicon.json validation, glossary rule and validator (T686)', () => {
  const sampleWords: WorldWord[] = [
    { word: 'bacche lunn', kind: 'plant', note: 'piccole bacche azzurrine delle serre idroponiche' },
    { word: 'sworkak', kind: 'animal', note: 'pesce pallido dei mari gelidi di Brina' },
    { word: 'fibra krel', kind: 'material', note: 'filamento tenace di serra per cime e fasce' },
  ];

  it('validates new lexicon entries and rejects fourth-wall breaks, seed redefinitions and bare Earth words', () => {
    const seedWords = wordsOf(bundledFiles);
    const { kept, errors } = worldLexiconErrors(
      [
        { word: 'bacche lunn', kind: 'plant', note: 'piccole bacche azzurrine delle serre' },
        { word: 'sworkak', kind: 'animal', note: 'pesce pallido dei mari di Brina' },
        { word: 'bonombo', kind: 'food', note: 'un saluto diventato pane' },
        { word: 'limone', kind: 'plant', note: 'agrume giallo' },
        { word: 'pesce', kind: 'animal', note: 'animale d’acqua' },
        { word: 'frutto glitch', kind: 'food', note: 'un frutto della simulazione' },
        { word: 'radice vesh', kind: 'invalid_kind', note: 'radice amara' },
      ],
      [],
      seedWords,
    );
    expect(kept.map((w) => w.word)).toEqual(['bacche lunn', 'sworkak']);
    expect(errors.length).toBe(5);
    expect(errors.join(' ')).toMatch(/lessico comune/);
    expect(errors.join(' ')).toMatch(/parola terrestre/);
    expect(errors.join(' ')).toMatch(/quarta parete/);

    const json = writeWorldLexicon(kept);
    expect(worldLexiconFileErrors(json)).toEqual([]);
    expect(readWorldLexicon({ [WORLD_LEXICON_FILE]: json })).toEqual(kept);
    expect(worldLexiconFileErrors('{"words":[{"word":"x","kind":"bad","note":""}]}').length).toBeGreaterThan(0);
    expect(mergeWorldLexicon(kept, [kept[0]!, sampleWords[2]!]).map((w) => w.word)).toEqual(['bacche lunn', 'sworkak', 'fibra krel']);
  });

  it('integrates world/lexicon.json into lexiconSummary, wordsOf, glossaryBreak and worldNames', () => {
    const files = spaceFiles({ [WORLD_LEXICON_FILE]: writeWorldLexicon(sampleWords) });
    const summary = lexiconSummary(files);
    expect(summary).toContain('### Words of this world');
    expect(summary).toContain('**bacche lunn** (plant)');
    expect(summary).toContain('**sworkak** (animal)');
    const allWords = wordsOf(files);
    expect(allWords).toContain('sworkak');
    expect(allWords).toContain('bacche lunn');
    // Glossary explanation of a world word is forbidden; natural naming with parenthetical context is allowed.
    expect(glossaryBreak('«Sworkak» significa pesce.', allWords)).toBeTruthy();
    expect(metaBreak('bacche lunn vuol dire limoni', allWords)).toBeTruthy();
    expect(glossaryBreak('Sworkak (pesce di Brina)', allWords)).toBeUndefined();
    expect(metaBreak('Una cesta leggera colma di bacche lunn.', allWords)).toBeUndefined();
    // Promises know the world's lexicon words.
    expect(worldNames(files).names).toContain('sworkak');
  });

  it('flags terrestrial item names while admitting world-lexicon names, parenthetical glosses and universal tools', () => {
    const ctx = { lexicon: sampleWords, properNames: ['Brina', 'Aldora'] };
    const flagged = earthNameIssues(
      [
        { id: 'item.limoni', name: 'Cesta di limoni' },
        { id: 'item.pesce', name: 'Pesce' },
        { id: 'item.pesce-secco', name: 'Pesce essiccato' },
        { id: 'item.castagne', name: 'Castagne secche' },
        { id: 'item.vino', name: 'Fiasco di vino' },
        { id: 'item.canapa', name: 'Fune di canapa' },
        { id: 'item.lino', name: 'Benda di lino' },
        { id: 'item.bacche-lunn', name: 'Cesta di bacche lunn' },
        { id: 'item.sworkak', name: 'Sworkak (pesce di Brina)' },
        { id: 'item.krel', name: 'Cima di fibra krel' },
        { id: 'item.erbe-aldora', name: 'Erbe di Aldora' },
        { id: 'item.ossigeno', name: "Bombola d'ossigeno" },
        { id: 'item.tuta', name: 'Tuta pressurizzata' },
        { id: 'item.torcia', name: 'Torcia a diodi' },
      ],
      ctx,
    );
    expect(flagged.map((f) => f.id)).toEqual([
      'item.limoni',
      'item.pesce',
      'item.pesce-secco',
      'item.castagne',
      'item.vino',
      'item.canapa',
      'item.lino',
    ]);
  });

  it('asks the closed decision items.earthNames on Jev for subtler names, with local rule as floor', async () => {
    const files = spaceFiles({ [WORLD_LEXICON_FILE]: writeWorldLexicon(sampleWords) });
    const asked: unknown[] = [];
    const fetchImpl = (async (_url: string, init: RequestInit) => {
      asked.push(JSON.parse(String(init.body)));
      return new Response(JSON.stringify({ model: JEV_MODEL, answers: { i0: { noul: 0.91 }, i1: { noul: 0.08 } }, usage: { input_tokens: 400, output: 20 } }), { status: 200 });
    }) as unknown as typeof fetch;
    const c = new Council(new MockAiModels(), () => ({ files, palette: {}, catalog: [] }));
    c.decisions = new JevDecisionModels({ fetchImpl });
    const issues = await c.earthItemNames([
      { id: 'item.tarassaco', name: 'Crema di tarassaco', category: 'medicine', description: 'estratto di tarassaco' },
      { id: 'item.lunn', name: 'Cesta di bacche lunn', category: 'food', description: 'bacche azzurrine' },
    ]);
    expect(asked).toHaveLength(1);
    expect(issues.map((i) => i.id)).toEqual(['item.tarassaco']);
    // Offline (local decisions): returns local rule only.
    c.decisions = c.localAiModels;
    expect(await c.earthItemNames([{ id: 'item.tarassaco', name: 'Crema di tarassaco', category: 'medicine' }])).toEqual([]);
  });
});

describe('itemPack, growContent and Cartographer names in void vs Earth worlds (T686)', () => {
  it('in a void world, offline growContent uses the world lexicon, writes world/lexicon.json and keeps world/lexicon.md intact', async () => {
    const models = new RecordingModels();
    const k = await Kernel.boot({ files: spaceFiles(), store: memoryStore(), ai: models });
    expect(await k.growContent('prova spazio', 8, true)).toBe(true);
    const call = models.calls.find((c) => c.task === 'content.items')!;
    expect(call.prompt).toContain('NON-EARTH WORLD');
    expect(JSON.stringify(call.schema)).toContain('"lexicon"');

    const worldLex = readWorldLexicon(k.repo.working);
    expect(worldLex.length).toBeGreaterThanOrEqual(4);
    expect(worldLex.map((w) => w.word)).toEqual(expect.arrayContaining(['bacche lunn', 'sworkak', 'fibra krel']));
    expect(k.repo.working['world/lexicon.md']).toBe(bundledFiles['world/lexicon.md']);
    expect(k.validator.validateFile(WORLD_LEXICON_FILE, k.repo.working[WORLD_LEXICON_FILE]!)).toEqual([]);

    const packPath = Object.keys(k.repo.working).find((p) => p.startsWith('modules/items.pacco-'))!;
    const pack = JSON.parse(k.repo.working[packPath]);
    const names: string[] = pack.items.map((it: ItemDef) => it.name);
    expect(names).toEqual(expect.arrayContaining(['Cesta di bacche lunn', 'Sworkak (pesce di Brina)']));
    expect(earthNameIssues(pack.items, { lexicon: worldLex, properNames: ['Brina', 'Aldora'] })).toEqual([]);

    // The Cartographer's name reserve also sees the world lexicon note in a non-Earth world.
    await drawNames(k.council, { regions: [{ name: 'Stazione Nodo', description: 'stazione', environment: 'stazione', radius: 2 }], environments: [{ id: 'stazione', name: 'Stazione', description: 'lamiera' }], taken: [] });
    const namesCall = models.calls.find((c) => c.task === 'genesis.names')!;
    expect(namesCall.prompt).toContain('bacche lunn');
  });

  it('sends back terrestrial items to the Narrator once, and drops stubborn ones with a shortfall', async () => {
    const models = new RecordingModels();
    models.overrides.set('content.items', (_call, n) =>
      n === 1
        ? {
            items: [
              { name: 'Cesta di limoni', category: 'food', description: 'limoni gialli', weight: 0.4, stack: 5, tags: ['cucina'], effects: { hunger: 12 }, look: 'limoni', shape: 'fruit', use: 'consume' },
              { name: 'Pesce', category: 'food', description: 'un pesce fresco', weight: 0.5, stack: 5, tags: ['cucina'], effects: { hunger: 20 }, look: 'un pesce', shape: 'bread', use: 'consume' },
            ],
          }
        : {
            items: [
              { name: 'Cesta di limoni', category: 'food', description: 'ancora limoni', weight: 0.4, stack: 5, tags: ['cucina'], effects: { hunger: 12 }, look: 'limoni', shape: 'fruit', use: 'consume' },
              { name: 'Sworkak (pesce di Brina)', category: 'food', description: 'trancio di sworkak pescato sotto il ghiaccio di Brina', weight: 0.5, stack: 5, tags: ['cucina'], effects: { hunger: 24 }, look: 'pesce pallido', shape: 'bread', use: 'consume' },
            ],
            lexicon: [{ word: 'sworkak', kind: 'animal', note: 'pesce pallido dei mari freddi di Brina' }],
          },
    );
    const k = await Kernel.boot({ files: spaceFiles(), store: memoryStore(), ai: models });
    expect(await k.growContent('prova rifiuto', 2, true)).toBe(true);
    const itemCalls = models.calls.filter((c) => c.task === 'content.items');
    expect(itemCalls).toHaveLength(2);
    expect(itemCalls[1]!.prompt).toMatch(/Cesta di limoni/);
    expect(itemCalls[1]!.prompt).toMatch(/Pesce/);
    const packPath = Object.keys(k.repo.working).find((p) => p.startsWith('modules/items.pacco-'))!;
    const pack = JSON.parse(k.repo.working[packPath]);
    expect(pack.items.map((it: ItemDef) => it.name)).toEqual(['Sworkak (pesce di Brina)']);
    expect(k.shortfalls.list().some((s) => s.task === 'content.items' && /limoni/i.test(s.reason))).toBe(true);
  });

  it('in an Earth world (neapolis), lemons stay lemons and no world/lexicon.json is added', async () => {
    const models = new RecordingModels();
    models.overrides.set('content.items', () => ({
      items: [
        { name: 'Cesta di limoni', category: 'food', description: 'limoni profumati di mercato', weight: 0.4, stack: 5, tags: ['cucina'], effects: { hunger: 12, thirst: 8 }, look: 'cesta di limoni', shape: 'fruit', use: 'consume' },
        { name: 'Pesce', category: 'food', description: 'pesce azzurro del porto', weight: 0.5, stack: 5, tags: ['cucina'], effects: { hunger: 22 }, look: 'pesce fresco', shape: 'bread', use: 'consume' },
      ],
    }));
    const k = await Kernel.boot({ files: neapolisFiles(), store: memoryStore(), ai: models });
    expect(await k.growContent('mercato', 2, true)).toBe(true);
    const call = models.calls.find((c) => c.task === 'content.items')!;
    expect(call.prompt).not.toContain('NON-EARTH WORLD');
    const packPath = Object.keys(k.repo.working).find((p) => p.startsWith('modules/items.pacco-'))!;
    const pack = JSON.parse(k.repo.working[packPath]);
    expect(pack.items.map((it: ItemDef) => it.name)).toEqual(['Cesta di limoni', 'Pesce']);
    expect(k.repo.working[WORLD_LEXICON_FILE]).toBeUndefined();
  });
});

describe('--rigenera oggetti: renaming library items of existing universes (T686)', () => {
  const trialPack = {
    id: 'items.pacco-1',
    name: 'Pacchetto 1',
    kind: 'data',
    version: '0.1.0',
    items: [
      { id: 'item.cesta-di-limoni', name: 'Cesta di limoni', description: 'Limoni gialli.', category: 'food', weight: 0.4, stack: 5, tags: ['cucina'], glyph: 'ò', color: '#e8d040', effects: { hunger: 12, thirst: 6 } },
      { id: 'item.pesce', name: 'Pesce', description: 'Pesce fresco.', category: 'food', weight: 0.5, stack: 5, tags: ['cucina'], glyph: 'ò', color: '#70a8c8', effects: { hunger: 22 } },
      { id: 'item.fiasco-di-vino', name: 'Fiasco di vino', description: 'Vino rosso in fiasco.', category: 'drink', weight: 1.0, stack: 4, tags: ['cucina'], glyph: 'Ů', color: '#9a3040', effects: { thirst: 20 } },
      { id: 'item.castagne-secche', name: 'Castagne secche', description: 'Un sacchetto di castagne.', category: 'food', weight: 0.3, stack: 10, tags: ['cucina'], glyph: 'ò', color: '#8a5a3a', effects: { hunger: 15 } },
      { id: 'item.ricotta', name: 'Ricotta', description: 'Ricotta fresca.', category: 'food', weight: 0.5, stack: 3, tags: ['cucina'], glyph: 'ò', color: '#f0f0e8', effects: { hunger: 20 } },
      { id: 'item.fune-di-canapa', name: 'Fune di canapa', description: 'Corda di canapa.', category: 'material', weight: 0.8, stack: 5, tags: ['bottega'], glyph: '▪', color: '#c0a070', equippable: true, bonus: { climb: 12 } },
      { id: 'item.bombola-ossigeno', name: "Bombola d'ossigeno", description: 'Aria compressa.', category: 'tool', weight: 2.5, stack: 3, tags: ['aria'], glyph: '⚒', color: '#88b0d0', effects: { oxygen: 80 } },
      { id: 'item.tuta', name: 'Tuta pressurizzata', description: 'Tuta stagna.', category: 'clothing', weight: 4.0, stack: 1, tags: ['aria'], glyph: 'Ʌ', color: '#d0d8e0', slot: 'torso', bonus: { breath: 10 } },
    ],
    recipes: [{ id: 'ricetta.pesce-secco', name: 'Pesce', inputs: [{ item: 'item.pesce', count: 1 }], tools: [], output: { item: 'item.pesce', count: 1 } }],
    loot: { cucina: { rolls: [1, 2], entries: [{ item: 'item.cesta-di-limoni', weight: 2 }] } },
  };
  const spokenPack = {
    id: 'items.citati',
    name: 'Oggetti di cui si è parlato',
    kind: 'data',
    version: '0.1.0',
    items: [{ id: 'item.mela-detta', name: 'Mela rossa del ponte', description: 'Nominata in gioco.', category: 'food', weight: 0.2, stack: 5, tags: ['cucina'], glyph: 'ò', color: '#e04040', effects: { hunger: 10 } }],
    recipes: [],
    loot: {},
  };

  it('renames terrestrial library items in a non-Earth universe while preserving ids, universal gear and items.citati', async () => {
    const models = new RecordingModels();
    const files = spaceFiles({
      'modules/items.pacco-1/manifest.json': JSON.stringify(trialPack, null, 2) + '\n',
      'modules/items.citati/manifest.json': JSON.stringify(spokenPack, null, 2) + '\n',
    });
    // Remove seed items.base to test strictly against trialPack + spokenPack.
    delete files['modules/items.base/manifest.json'];
    const k = await Kernel.boot({ files, store: memoryStore(), ai: models });

    const targets = k.earthNamedLibraryItems();
    expect(targets.map((t) => t.item.id)).toEqual([
      'item.cesta-di-limoni',
      'item.pesce',
      'item.fiasco-di-vino',
      'item.castagne-secche',
      'item.ricotta',
      'item.fune-di-canapa',
    ]);

    const logs: string[] = [];
    const steps: string[] = [];
    for await (const step of itemRenameSteps(k, { log: (l) => logs.push(l) }, new Set())) {
      steps.push(step.id);
      expect(await step.run()).toBe(true);
    }
    expect(steps).toEqual(['oggetti:rinomina:0']);
    expect(k.earthNamedLibraryItems()).toEqual([]);

    const after = JSON.parse(k.repo.working['modules/items.pacco-1/manifest.json']);
    const byId = new Map<string, ItemDef>(after.items.map((it: ItemDef) => [it.id, it]));
    // Exact IDs preserved, terrestrial names replaced by world lexicon names.
    expect(byId.get('item.cesta-di-limoni')?.name).toBe('Cesta di bacche lunn');
    expect(byId.get('item.pesce')?.name).toBe('Sworkak (pesce di Brina)');
    expect(byId.get('item.fiasco-di-vino')?.name).toBe('Fiasca di infuso vesh');
    expect(byId.get('item.fune-di-canapa')?.name).toBe('Cima di fibra krel');
    // Universal space gear untouched.
    expect(byId.get('item.bombola-ossigeno')?.name).toBe("Bombola d'ossigeno");
    expect(byId.get('item.tuta')?.name).toBe('Tuta pressurizzata');
    // Recipes and loot still point to the exact item IDs.
    expect(after.recipes[0].inputs[0].item).toBe('item.pesce');
    expect(after.loot.cucina.entries[0].item).toBe('item.cesta-di-limoni');
    // Spoken items in items.citati stay untouched until a data migration.
    const citati = JSON.parse(k.repo.working['modules/items.citati/manifest.json']);
    expect(citati.items[0].name).toBe('Mela rossa del ponte');
    // World lexicon persisted.
    expect(readWorldLexicon(k.repo.working).length).toBeGreaterThanOrEqual(4);
  });

  it('does zero calls on an Earth world (neapolis), parses CLI args and estimates cost', async () => {
    const models = new RecordingModels();
    const k = await Kernel.boot({ files: neapolisFiles(), store: memoryStore(), ai: models });
    expect(k.earthNamedLibraryItems()).toEqual([]);
    const steps: string[] = [];
    for await (const step of itemRenameSteps(k, {}, new Set())) steps.push(step.id);
    expect(steps).toEqual([]);
    expect(models.calls).toEqual([]);

    const parsed = parseArgs(['astra', '--rigenera', 'oggetti', '--tetto', '5']);
    expect(typeof parsed).toBe('object');
    expect(parsed).toMatchObject({ rigenera: 'oggetti', mode: 'oggetti', name: 'astra', tetto: 5 });
    expect(beforeTag('oggetti')).toBe('prima-della-rigenerazione-oggetti');

    const estHaiku = estimateRenameCost(48, 'claude-haiku-5-5', '2026-12-06');
    const estOpus = estimateRenameCost(48, 'claude-opus-5-5', '2026-12-06');
    expect(estHaiku.batches).toBe(4);
    expect(estHaiku.usd).toBeGreaterThan(0);
    expect(estOpus.usd).toBeGreaterThan(estHaiku.usd);
  });
});
