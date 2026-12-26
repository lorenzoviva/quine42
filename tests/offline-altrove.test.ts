// The local models over a world that is not theirs (T433): `?offline` on a universe the Council made plans no place of Valmora and makes no
// individual of its trades, and saves none in the universe's repository; the seed's world (Valmora, aurora, a Genesis offline) as before.
// Its new places the kernel composes from the library (T660, ADR-0344): no draft is left, no call, nothing of Valmora.
// And the seed's environments of an age (castle, fortress, the dragon's lair) never come back by themselves into a universe of another theme.
import { describe, expect, it } from 'vitest';
import { LOCAL_WORLD, MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks, type ChunkRecord } from '../src/kernel/chunks';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { seedHashes, SEED_FILE, upgradeFromSeed } from '../src/kernel/universes';
import { TIMELESS_LAYOUTS, WORLD_THEMES } from '../src/kernel/themes';
import type { FileMap } from '../src/kernel/types';
import { composing, develop } from './world';

const TITLE = 'Le Città del Vapore di Oricalco';

/** The bundled universe as the Council would have made it: another bible (the title is what tells a world). */
function councilFiles(): FileMap {
  const bible = JSON.parse(bundledFiles['world/bible.json']);
  return { ...bundledFiles, 'world/bible.json': JSON.stringify({ ...bible, title: TITLE }, null, 2) + '\n' };
}

/** The store of the plans, counting what is written to it. */
class Counting extends MemoryChunks {
  saved: string[] = [];
  async save(key: string, record: ChunkRecord): Promise<void> {
    this.saved.push(key);
    return super.save(key, record);
  }
}

/** The models of the world (the Council), played by the local ones that write any world. */
function councilModels(): MockAiModels {
  const m = new MockAiModels();
  m.world = undefined;
  return m;
}

/** Characters of the places loaded, by entity. */
function characters(k: Kernel): number[] {
  return k.ecs.query('module').filter((id) => !!k.modules.get(k.ecs.get(id, 'module')?.id)?.manifest.persona);
}

describe('i modelli locali sopra un mondo del Concilio (T433)', () => {
  it('offline: i luoghi nuovi li compone il kernel (T660), gli individui nuovi restano archetipi; niente di Valmora arriva al repository', async () => {
    // The universe as the Council left it: its places around the start planned, by the models of the world.
    const chunks = new Counting();
    const made = await Kernel.boot({ files: councilFiles(), store: memoryStore(), ai: councilModels(), chunks });
    // As the Cartographer planned them before T668: a character of the world's kinds in every place (a composed one has only the reserve's).
    composing(made, undefined, (plan) => ({ ...plan, objects: [...plan.objects.slice(0, 7), { module: 'npc.villager', where: 'outside' }] }));
    await develop(made);
    const planned = [...made.chunks.values()].filter((c) => c.stage === 'planned').map((c) => [c.cx, c.cy] as const);
    expect(planned.length).toBeGreaterThan(0);
    made.repo.commit('il mondo del Concilio', 'kernel');
    const files = { ...made.repo.working };
    const people = files['world/people.json'];

    // Then a session `?offline` on it.
    chunks.saved = [];
    const ai = new MockAiModels();
    const asked: string[] = [];
    const text = ai.text.bind(ai);
    ai.text = (call) => (asked.push(call.task ?? ''), text(call));
    const k = await Kernel.boot({ files, store: memoryStore(), ai, chunks });
    expect(k.localModelsAbroad()).toBe(true);
    // What the Council planned is read as always.
    for (const [cx, cy] of planned) expect(await k.planAhead(cx, cy)).toBe('noto');
    // A place far away, never planned: composed by the kernel from the library (T660), not a place of Valmora, and saved as every plan.
    expect(await k.planAhead(9, 9)).toBe('nuovo');
    expect(await k.planAhead(-7, 4)).toBe('nuovo');
    for (let i = 0; i < 300 && [...k.chunks.values()].some((c) => c.stage === 'draft'); i++) {
      k.tick(1 / 60);
      await new Promise((r) => setTimeout(r, 5));
    }
    expect(k.chunks.get('9,9')?.stage).toBe('planned');
    for (const key of ['9,9', '-7,4']) expect(JSON.stringify(k.chunks.get(key)?.place)).not.toMatch(/Valmora|Terra senza nome|Sussurri|Re Muto/);
    expect(asked.filter((t) => t === 'chunk.plan')).toEqual([]);
    expect(chunks.saved.filter((key) => key.endsWith(':9,9'))).toHaveLength(1);
    const composed = chunks.saved.length;
    // The characters of the planned places: their archetype, no individual of Valmora's trades.
    let n = 0;
    for (const [cx, cy] of planned) n += await k.peopleOf(cx, cy);
    for (const id of characters(k)) {
      const who = k.ecs.get(id, 'identity');
      if (who) expect(who.name).toBe(k.modules.get(k.ecs.get(id, 'module').id)!.manifest.name);
    }
    expect(asked.filter((t) => t === 'npc.individuate')).toEqual([]);
    expect(n).toBeGreaterThan(0);
    // And the player's save takes none of it: people as the Council left them, no plan but the composed ones.
    expect(k.saveState()).toBe(true);
    expect(k.repo.head().files['world/people.json']).toBe(people);
    expect(chunks.saved).toHaveLength(composed);
    // No place loaded stays a draft (T660): before, held for ever.
    expect([...k.chunks.values()].filter((c) => c.stage === 'draft').map((c) => c.key)).toEqual([]);
  });

  it('offline: un luogo del Concilio che entra nel raggio non chiede niente ai modelli locali (T501)', async () => {
    // `mesa` offline (T501): a place planned by the Council with a new thing still to forge (`fresh`) came in reach, and the local
    // models forged «Erba» with the description of a signpost, saved in the universe with the plan rewritten.
    const chunks = new Counting();
    const made = await Kernel.boot({ files: councilFiles(), store: memoryStore(), ai: councilModels(), chunks });
    await develop(made);
    const here = made.chunks.get('0,0')!;
    expect(here.stage).toBe('planned');
    const key = chunks.saved.find((s) => /[^\d-]0,0$/.test(s))!;
    const record = (await chunks.load(key))!;
    await chunks.save(key, { plan: { ...record.plan, fresh: [{ concept: 'Cartello della gilda dei carrettieri, un palo con due frecce', where: 'outside' }] } });
    made.repo.commit('il mondo del Concilio', 'kernel');
    const files = { ...made.repo.working };
    // The plans as the Council left them: what is saved again may only add what the wanderer saw (T667).
    const before = new Map<string, unknown>();
    for (const key of new Set(chunks.saved)) before.set(key, JSON.parse(JSON.stringify((await chunks.load(key))!.plan)));

    chunks.saved = [];
    const ai = new MockAiModels();
    const asked: string[] = [];
    const text = ai.text.bind(ai);
    ai.text = (call) => (asked.push(call.task ?? ''), text(call));
    const k = await Kernel.boot({ files, store: memoryStore(), ai, chunks });
    expect(k.localModelsAbroad()).toBe(true);
    for (let i = 0; i < 120; i++) {
      k.tick(1 / 30);
      await new Promise((r) => setTimeout(r, 5));
    }
    expect(k.chunks.get('0,0')?.stage).toBe('planned');
    // Nothing asked of them: no new thing forged, no thing found on the ground defined, no pack, inhabitant or session.
    expect(asked.filter((t) => /^(forge|content|council)\./.test(t))).toEqual([]);
    expect(Object.keys(k.repo.working).filter((p) => p.startsWith('modules/') && !(p in files))).toEqual([]);
    // No plan rewritten: a place saved again has only the marks of what the wanderer saw (T667, ADR-0351: `seenParts`; T819, ADR-0441: `awaits` at 0,
    // nobody else comes to live in a place they have before their eyes), its plan as it was.
    for (const key of new Set(chunks.saved)) {
      const { seenParts, awaits, ...plan } = (await chunks.load(key))!.plan;
      const { awaits: waited, ...was } = before.get(key) as { awaits?: number };
      expect(seenParts !== undefined || (awaits === 0 && waited !== 0), key).toBe(true);
      expect(plan, key).toEqual(was);
    }
  });

  it('il mondo dei modelli locali (Valmora, aurora, la Genesi offline) pianifica e salva come prima', async () => {
    const chunks = new Counting();
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels(), chunks });
    expect(JSON.parse(bundledFiles['world/bible.json']).title).toBe(LOCAL_WORLD);
    expect(k.localModelsAbroad()).toBe(false);
    await develop(k);
    expect(await k.planAhead(9, 9)).toBe('nuovo');
    expect(chunks.saved.length).toBeGreaterThan(1);
  });

  it('i modelli del mondo (Gemini, OpenRouter, la coda) pianificano ogni mondo', async () => {
    const chunks = new Counting();
    const k = await Kernel.boot({ files: councilFiles(), store: memoryStore(), ai: councilModels(), chunks });
    expect(k.localModelsAbroad()).toBe(false);
    expect(await k.planAhead(9, 9)).toBe('nuovo');
    expect(chunks.saved).toContain(chunks.saved.find((s) => s.endsWith('9,9')));
  });
});

describe('gli ambienti del seme in un mondo di un altro tema (T433)', () => {
  const LAYOUTS = 'modules/world.layouts/manifest.json';
  const seedLayouts = Object.keys(JSON.parse(bundledFiles[LAYOUTS]).layouts);
  const aged = seedLayouts.filter((id) => !TIMELESS_LAYOUTS.has(id));

  /** A universe whose Genesis wrote its own environments (and kept none of the seed's), under a theme. */
  function genesisOf(theme: string): FileMap {
    const m = JSON.parse(bundledFiles[LAYOUTS]);
    const own = { piazza_pesa: m.layouts.village, fonderia: m.layouts.huts, scalo: m.layouts.fields };
    return {
      ...bundledFiles,
      [SEED_FILE]: JSON.stringify(seedHashes(bundledFiles), null, 1) + '\n',
      'prompts/theme.md': `${theme.trim()}\n`,
      [LAYOUTS]: JSON.stringify({ ...m, layouts: own }, null, 2) + '\n',
    };
  }

  it('lo steampunk (o un tema scritto a mano) non riceve dal seme nessun ambiente, nemmeno quelli senza epoca (T674)', () => {
    expect(aged).toEqual(expect.arrayContaining(['castle', 'fortress', 'dragon_lair', 'pyramid', 'barracks']));
    for (const theme of [WORLD_THEMES[1].text, WORLD_THEMES[3].text, '# Tema: La Grande Città, anni Novanta\n\nCondomini e tram.']) {
      const up = upgradeFromSeed(genesisOf(theme), bundledFiles);
      const ids = Object.keys(JSON.parse(up.files[LAYOUTS]).layouts);
      // The environments its Genesis chose, and nothing else: neither Valmora's castles nor the woods and the deserts of no age.
      expect(ids.sort()).toEqual(['fonderia', 'piazza_pesa', 'scalo']);
      for (const id of [...aged, ...TIMELESS_LAYOUTS]) expect(ids, id).not.toContain(id);
      // And again at the next load: nothing more comes.
      expect(upgradeFromSeed(up.files, bundledFiles).changes[LAYOUTS]).toBeUndefined();
    }
  });

  it('il medievale che ha ambienti del seme riceve i suoi nuovi; se la Genesi ha scelto solo i suoi, nessuno (T743)', () => {
    // A world of the seed's age with some of the seed's: a new environment of the seed comes, as every file.
    const chosen = genesisOf(WORLD_THEMES[0].text);
    const m = JSON.parse(chosen[LAYOUTS]);
    const kept = { ...chosen, [LAYOUTS]: JSON.stringify({ ...m, layouts: { ...m.layouts, village: JSON.parse(bundledFiles[LAYOUTS]).layouts.village } }, null, 2) };
    expect(Object.keys(JSON.parse(upgradeFromSeed(kept, bundledFiles).files[LAYOUTS]).layouts)).toEqual(expect.arrayContaining(seedLayouts));
    // One whose Genesis chose its own: Valmora's castles and its lair on all the land outside its regions, at the first load after.
    expect(Object.keys(JSON.parse(upgradeFromSeed(chosen, bundledFiles).files[LAYOUTS]).layouts).sort()).toEqual(['fonderia', 'piazza_pesa', 'scalo']);
  });
});
