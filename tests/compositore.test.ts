// The composition of a place (T660, ADR-0344; docs/design/mondo-dalla-libreria.md § 4, the L1 of its chain): where the Cartographer does not
// plan (the local models over a world that is not theirs, a universe read only, who pays without credits, the knob of the new places, the
// Cartographer that does not answer) the kernel composes the place from the library, without a call: the same plan twice and on two kernels,
// one that passes `validatePlan`, a network every gate and door of which is reached (rule 10), no text but the world's own (never Valmora's
// in another world), nobody without an individual. Offline, on the worlds of the seed: the seed itself (Valmora, the knob at zero) and the
// universes of lab/banco/universi-cloud/ as they are on disk.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { readAtlas } from '../src/kernel/atlas';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks, type ChunkRecord } from '../src/kernel/chunks';
import { composePlace, clipText, COMPOSE_LIMITS, type ComposeInput } from '../src/kernel/compose';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { prepareUniverse } from '../src/kernel/universes';
import type { FileMap } from '../src/kernel/types';
import type { ChunkPlan } from '../src/kernel/agents/cartography';
import { leggiUniverso } from '../lab/banco/universi-cloud/strumenti/carica';

/** The store of the plans, counting what is written to it. */
class Counting extends MemoryChunks {
  saved: string[] = [];
  async save(key: string, record: ChunkRecord): Promise<void> {
    this.saved.push(key);
    return super.save(key, record);
  }
}

/** A universe of the cloud as the pages load it: ported to this contract, then given the seed's new files. */
const cloud = (name: string): FileMap => prepareUniverse(leggiUniverso(`lab/banco/universi-cloud/${name}`).files, bundledFiles).files;
const withConfig = (files: FileMap, patch: Record<string, unknown>): FileMap => ({ ...files, 'universe.json': JSON.stringify({ ...JSON.parse(files['universe.json']), ...patch }, null, 2) + '\n' });
/** The seed's world with the knob of the new places at zero: the Cartographer (here the local models, in their own world) plans none. */
const seedNoPlaces = (): FileMap => withConfig(bundledFiles, { ai: { ...JSON.parse(bundledFiles['universe.json']).ai, coefficients: { chunks: 0 } } });

/** The local models, counting every call. */
function counted(): { ai: MockAiModels; calls: string[] } {
  const ai = new MockAiModels();
  const calls: string[] = [];
  const text = ai.text.bind(ai);
  ai.text = (call: TextCall) => (calls.push(call.task ?? ''), text(call));
  return { ai, calls };
}

async function boot(files: FileMap, chunks = new Counting()) {
  const { ai, calls } = counted();
  const k = await Kernel.boot({ files, store: memoryStore(), ai, chunks });
  calls.length = 0;
  return { k, calls, chunks };
}

/** The places of a square around the start, the nearest first (Chebyshev distance, then the row, then the column). */
function around(r: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let cy = -r; cy <= r; cy++) for (let cx = -r; cx <= r; cx++) out.push([cx, cy]);
  return out.sort((a, b) => Math.max(Math.abs(a[0]), Math.abs(a[1])) - Math.max(Math.abs(b[0]), Math.abs(b[1])) || a[1] - b[1] || a[0] - b[0]);
}

/** What Valmora writes (the local models' place names and lines, the fallback of before): never in another world. */
const VALMORA = /Valmora|Terra senza nome|trovato le parole|dei Sussurri|del Re Muto|delle Lanterne|Senza Ritorno|del Primo Passo|del Nastro|Regno/;

/** Every text of a composed plan is the world's own: its name and line a region's or an environment's, its runes the world's fragments. */
function foreignText(k: Kernel, plan: ChunkPlan): string | undefined {
  const regions = readAtlas(k.files).regions;
  const names = new Set([...regions.map((r) => r.name), ...Object.values(k.content.layouts).map((l) => l.name)].map((n) => clipText(n, COMPOSE_LIMITS.name)));
  const lines = new Set(['', ...regions.map((r) => r.description), ...Object.values(k.content.layouts).map((l) => l.description)].map((d) => clipText(d ?? '', COMPOSE_LIMITS.description)));
  if (!names.has(plan.place.name)) return `il nome «${plan.place.name}»`;
  if (!lines.has(plan.place.description)) return `la descrizione «${plan.place.description}»`;
  const fragments = new Set(k.fragments.map((f) => f.line.trim()));
  const rune = plan.runes.find((l) => !fragments.has(l));
  if (rune) return `la runa «${rune}»`;
  return undefined;
}

const persons = (k: Kernel, plan: ChunkPlan) => plan.objects.filter((o) => k.modules.get(o.module)?.manifest.persona);

describe('il compositore puro (T660)', () => {
  const input = (over: Partial<ComposeInput> = {}): ComposeInput => ({
    seed: 42,
    cx: 3,
    cy: -2,
    environments: [
      { id: 'woods', name: 'Bosco', description: 'Alberi fitti.' },
      { id: 'fields', name: 'Campi', description: 'Campi arati.' },
      { id: 'town', name: 'Paese', description: 'Case basse.', settles: true },
    ],
    things: [
      { id: 'obj.sasso', tiles: ['g'], chance: 0.6, max: 3 },
      { id: 'obj.scaffale', tiles: ['f'], chance: 1, max: 1 },
      { id: 'obj.pesce', tiles: ['w'], chance: 1, max: 4 },
    ],
    indoor: new Set(['f']),
    fragments: [{ line: 'x = 1', weight: 1 }, { line: 'y = 2', weight: 1 }, { line: 'z = 3', weight: 1 }],
    laid: () => ({ codes: new Set(['g', 'f', 'p']), structures: [{ concept: 'un mulino', size: 'large' }, { concept: 'una torre', size: 'large', cellar: true }] }),
    ...over,
  });

  it('dà lo stesso piano dagli stessi dati, in qualunque ordine arrivino', () => {
    const a = composePlace(input())!;
    const b = composePlace(input({ environments: [...input().environments].reverse(), things: [...input().things].reverse(), fragments: [{ line: 'z = 3', weight: 1 }, { line: 'x = 1' }, { line: 'y = 2', weight: 1 }] }))!;
    expect(a).toEqual(b);
    expect(a.ground).toEqual([]);
    expect(a.fresh).toEqual([]);
    expect(a.runes.length).toBeLessThanOrEqual(COMPOSE_LIMITS.runes);
    expect(new Set(a.runes).size).toBe(a.runes.length);
  });

  it('le rune dai frammenti del mondo coi loro pesi: un peso nullo mai', () => {
    const seen = new Map<string, number>();
    for (let cx = 0; cx < 300; cx++)
      for (const l of composePlace(input({ cx, fragments: [{ line: 'lux', weight: 6 }, { line: 'x', weight: 1 }, { line: 'speed', weight: 0 }] }))!.runes) seen.set(l, (seen.get(l) ?? 0) + 1);
    expect(seen.get('speed')).toBeUndefined();
    expect(seen.get('lux')!).toBeGreaterThan(seen.get('x')!);
  });

  it('il nome è della regione, o dell’ambiente; mai uno inventato', () => {
    const free = composePlace(input())!;
    expect(['Bosco', 'Campi', 'Paese']).toContain(free.place.name);
    expect(free.place.description).toBe(input().environments.find((e) => e.name === free.place.name)!.description);
    const inRegion = composePlace(input({ region: { name: 'La Valle Quieta', description: '' }, environments: [{ id: 'woods', name: 'Bosco', description: 'Alberi fitti.' }] }))!;
    expect(inRegion.place).toEqual({ name: 'La Valle Quieta', description: 'Alberi fitti.' });
    expect(inRegion.layout).toBe('woods');
    // Nothing to compose it with: no plan.
    expect(composePlace(input({ environments: [] }))).toBeUndefined();
  });

  it('le cose dal loro spawn, sulle caselle del luogo, dentro dove stanno dentro; mai più del tetto', () => {
    const many = new Map<string, number>();
    for (let cx = 0; cx < 40; cx++) {
      const p = composePlace(input({ cx }))!;
      expect(p.objects.length).toBeLessThanOrEqual(COMPOSE_LIMITS.things);
      // The fish stands on the water, which the place has not.
      expect(p.objects.some((o) => o.module === 'obj.pesce')).toBe(false);
      for (const o of p.objects) {
        expect(o.where).toBe(o.module === 'obj.scaffale' ? 'inside' : 'outside');
        many.set(o.module, (many.get(o.module) ?? 0) + 1);
      }
    }
    expect(many.get('obj.sasso')).toBeGreaterThan(20);
    expect(many.get('obj.scaffale')).toBe(40);
    // Too many by their rule: a draw of the seed keeps the cap.
    const crowd = composePlace(input({ things: [{ id: 'obj.sasso', tiles: ['g'], chance: 1, max: 99 }, { id: 'obj.sedia', tiles: ['g'], chance: 1, max: 99 }] }))!;
    expect(crowd.objects).toHaveLength(COMPOSE_LIMITS.things);
  });

  it('la struttura del lotto più grande fra quelle della libreria, o nessuna; all’inizio un abitato', () => {
    const seen = new Set<string>();
    for (let cx = 0; cx < 60; cx++) {
      const p = composePlace(input({ cx }))!;
      expect(p.structures!.length).toBeLessThanOrEqual(1);
      seen.add(p.structures![0]?.concept ?? 'niente');
      if (p.structures![0]?.concept === 'una torre') expect(p.structures![0]).toEqual({ concept: 'una torre', size: 'large', cellar: true });
    }
    expect([...seen].sort()).toEqual(['niente', 'un mulino', 'una torre']);
    expect(composePlace(input({ laid: () => ({ codes: new Set(['g']), structures: [] }) }))!.structures).toEqual([]);
    for (let seed = 0; seed < 10; seed++) expect(composePlace(input({ seed, cx: 0, cy: 0, start: true }))!.layout).toBe('town');
  });
});

describe('il kernel compone dove il Cartografo non pianifica (T660)', () => {
  it('lo stesso luogo due volte e su due kernel dà lo stesso piano', async () => {
    const files = cloud('neapolis');
    const a = await boot(files);
    const b = await boot(files);
    for (const [cx, cy] of [[4, 1], [-6, 3], [9, -9], [0, 7], [-3, -12]]) {
      const one = await a.k.composeAt(cx, cy);
      expect(one, `${cx},${cy}`).toBeDefined();
      expect(await a.k.composeAt(cx, cy)).toEqual(one);
      expect(await b.k.composeAt(cx, cy)).toEqual(one);
    }
    expect([...a.calls, ...b.calls]).toEqual([]);
  }, 120_000);

  const WORLDS: Array<{ name: string; files: () => FileMap }> = [
    { name: 'il seme (Valmora, la manopola dei luoghi a zero)', files: seedNoPlaces },
    { name: 'neapolis', files: () => cloud('neapolis') },
    { name: 'orichalcum', files: () => cloud('orichalcum') },
    { name: 'sidera', files: () => cloud('sidera') },
  ];

  for (const w of WORLDS)
    it(`300 luoghi di ${w.name}: composti senza chiamate, validi, con la rete connessa e i testi del mondo`, async () => {
      const { k, calls, chunks } = await boot(w.files());
      const layouts = new Set(Object.keys(k.content.layouts));
      let composed = 0;
      let ms = 0;
      const environments = new Set<string>();
      let structures = 0;
      let things = 0;
      for (const [cx, cy] of around(14)) {
        if (composed >= 300) break;
        const t0 = performance.now();
        const done = await k.planAhead(cx, cy);
        const took = performance.now() - t0;
        const ch = k.chunks.get(`${cx},${cy}`)!;
        expect(done, `${w.name} ${cx},${cy}`).not.toBe('no');
        expect(ch.stage).toBe('planned');
        const plan = ch.plan!;
        // The open sea and the void (the kernel's of before), and the places of a block, are not composed.
        if (!plan.layout || plan.block) continue;
        composed++;
        ms += took;
        environments.add(plan.layout);
        structures += plan.structures?.length ?? 0;
        things += plan.objects.length;
        const catalog = k.catalogFor(ch);
        const placeable = new Set(catalog.map((c) => c.id));
        const rides = new Set(catalog.filter((c) => c.kind === 'vehicle').map((c) => c.id));
        const verdict = k.validator.validatePlan(JSON.parse(JSON.stringify(plan)), layouts, placeable, rides);
        expect(verdict.errors, `${w.name} ${cx},${cy}`).toEqual([]);
        expect(verdict.dropped, `${w.name} ${cx},${cy}`).toEqual([]);
        expect(ch.network?.stranded ?? [], `${w.name} ${cx},${cy}: la rete`).toEqual([]);
        expect(foreignText(k, plan), `${w.name} ${cx},${cy}`).toBeUndefined();
        expect(JSON.stringify(plan.place), `${w.name} ${cx},${cy}`).not.toMatch(w.name.startsWith('il seme') ? /Terra senza nome/ : VALMORA);
        expect(persons(k, plan)).toEqual([]);
        expect(plan.fresh).toEqual([]);
        expect(plan.ground).toEqual([]);
        expect(plan.card).toBeUndefined();
      }
      expect(composed).toBe(300);
      expect(calls).toEqual([]);
      // Saved once each, as every plan.
      expect(chunks.saved.length).toBeGreaterThanOrEqual(300);
      // A world composed is not one environment, and has its structures and its things.
      expect(environments.size).toBeGreaterThan(1);
      expect(structures).toBeGreaterThan(0);
      if (w.name !== 'neapolis') expect(things).toBeGreaterThan(0);
      // The time a place: the environment's program run once more than the Cartographer's plan, and no call.
      const each = ms / composed;
      console.info(`[T660] ${w.name}: ${composed} luoghi composti, ${each.toFixed(1)} ms a luogo (pianificato e posato), ${environments.size} ambienti, ${structures} strutture, ${things} cose`);
      expect(each).toBeLessThan(400);
    }, 600_000);
});

describe('accanto al Cartografo (T660)', () => {
  const seedAi = JSON.parse(bundledFiles['universe.json']).ai;

  it('a metà manopola un luogo nuovo su due lo pianifica il Cartografo e l’altro lo compone il kernel: la razione si conta una volta', async () => {
    const { k, calls } = await boot(withConfig(bundledFiles, { ai: { ...seedAi, coefficients: { chunks: 0.5 } } }));
    let cartographer = 0;
    let composed = 0;
    for (const [cx, cy] of around(5)) {
      if ((await k.planAhead(cx, cy)) !== 'nuovo') continue;
      const plan = k.chunks.get(`${cx},${cy}`)!.plan!;
      if (!plan.layout || plan.block) continue;
      if (plan.card) cartographer++;
      else {
        composed++;
        expect(foreignText(k, plan)).toBeUndefined();
      }
    }
    expect(cartographer + composed).toBeGreaterThan(20);
    expect(Math.abs(cartographer - composed)).toBeLessThanOrEqual(1);
    // Every place the knob let through reached the models (here the local ones, in their own world), once: the Council did not ration it again.
    expect(calls.filter((t) => t === 'chunk.plan')).toHaveLength(cartographer);
  }, 120_000);

  it('il Cartografo che non risponde: il luogo lo compone il kernel, mai più «Terra senza nome»', async () => {
    // The seed's world under another bible, alone: the Council's world, whose Cartographer here answers nothing that holds.
    const bible = JSON.parse(bundledFiles['world/bible.json']);
    const files = { ...bundledFiles, 'world/bible.json': `${JSON.stringify({ ...bible, title: 'Le Città del Vapore di Oricalco' }, null, 2)}\n` };
    const ai = new MockAiModels();
    ai.world = undefined; // the models of the world, played by the local ones
    const asked: string[] = [];
    const text = ai.text.bind(ai);
    ai.text = (call: TextCall) => {
      asked.push(call.task ?? '');
      return call.task === 'chunk.plan' ? Promise.resolve('{"place":{"name":""},"layout":"nessuno","objects":[],"ground":[],"fresh":[],"runes":[]}') : text(call);
    };
    const k = await Kernel.boot({ files, store: memoryStore(), ai, chunks: new Counting() });
    expect(k.localModelsAbroad()).toBe(false);
    expect(await k.planAhead(6, -4)).toBe('nuovo');
    expect(asked.filter((t) => t === 'chunk.plan')).toHaveLength(3);
    const plan = k.chunks.get('6,-4')!.plan!;
    expect(plan.place.name).not.toBe('Terra senza nome');
    expect(foreignText(k, plan)).toBeUndefined();
    expect(persons(k, plan)).toEqual([]);
    expect(k.shortfalls.list().at(-1)).toMatchObject({ task: 'chunk.plan', outcome: 'invalid' });
  }, 120_000);
});
