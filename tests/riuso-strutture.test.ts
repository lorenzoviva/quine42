// T495 (ADR-0247): the structures a universe has are worn again with a seed of their own, and the new programs of the structures have a
// ceiling per hour. Since T668 (ADR-0352) no Cartographer plans a place: the kernel composes it and wears the structures of the library; what
// stays of T495 is here: the structures of the world, the seed of one worn again from its place (never from a clock), the hour of the new
// programs, the `ModelDirector` that begins no more of them than the ceiling, the knob of the lobby, fixed on entering.
import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { MemoryChunks } from '../src/kernel/chunks';
import type { TextCall } from '../src/kernel/ai/models';
import { readStructure } from '../src/kernel/agents/cartography';
import { ModelDirector } from '../src/kernel/modeldirector';
import { NEW_STRUCTURES_PER_HOUR, nearestSize, reusableOf, newSeedFor, REUSE_SEED_FROM, REUSE_SEED_SPAN, reusableStructures, reuseSeed, STRUCTURE_HOUR, StructureHour } from '../src/kernel/reuse';
import { BUDGET_SCALE, repairAiSettings } from '../src/kernel/universe';
import { WORLD_THEMES } from '../src/kernel/themes';
import { CENSUS } from '../src/kernel/coefficients';
import { SEED_FILE, seedHashes } from '../src/kernel/universes';

const SEED_STRUCTURES = Object.entries(JSON.parse(bundledFiles['models/index.json']) as Record<string, { class?: string; name?: string }>)
  .filter(([id, i]) => id.startsWith('struttura-') && (i.class === 'structure' || i.class === 'building') && bundledFiles[`models/${id}.xml`] !== undefined)
  .map(([id]) => id);

/** The local models, writing down every call. */
class Recording extends MockAiModels {
  calls: string[] = [];
  async text(call: TextCall): Promise<string> {
    this.calls.push(call.task ?? '?');
    return super.text(call);
  }
}

async function boot(ai: Record<string, unknown> = {}, extra: Record<string, string> = {}) {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  const files = { ...bundledFiles, ...extra, 'universe.json': JSON.stringify({ ...cfg, ai: { ...cfg.ai, ...ai } }, null, 2) };
  const models = new Recording();
  const chunks = new MemoryChunks();
  const k = await Kernel.boot({ files, store: memoryStore(), ai: models, chunks });
  return { k, models, chunks };
}

describe('le strutture del mondo (T495)', () => {
  it('nel mondo del seme sono le strutture del seme, mai le parti, le case comuni né gli edifici della corona; in un mondo di un’altra epoca no', async () => {
    const { k } = await boot();
    const list = reusableStructures(k.files);
    const ids = list.flatMap((s) => s.entries.map((e) => e.id));
    expect(ids.sort()).toEqual([...SEED_STRUCTURES].sort());
    expect(ids.some((id) => /^(part-|corona-|casa-comune-)/.test(id))).toBe(false);
    // One with a cellar says so; a program that grows by rules and has no box of its own serves the larger sizes too.
    const forge = list.find((s) => s.entries.some((e) => e.id === 'struttura-fucina'))!;
    expect(forge.cellar).toBe(true);
    expect(forge.sizes).toContain('large');
    // In a world of another age (its theme is not the seed's), the seed's programs as it took them (`seed.json`) are not its own.
    const steam = WORLD_THEMES.find((t) => t.id !== 'medievale')!;
    const prints = JSON.stringify(seedHashes(bundledFiles));
    expect(reusableStructures({ ...k.files, [SEED_FILE]: prints, 'prompts/theme.md': steam.text })).toEqual([]);
    // But what the Sculptor made for it is.
    const index = JSON.parse(k.files['models/index.json']);
    const own = { ...k.files, [SEED_FILE]: prints, 'prompts/theme.md': steam.text, 'models/index.json': JSON.stringify({ ...index, 'struttura-il-faro-a-gas': { class: 'structure', name: 'il faro a gas', seeds: 4 } }), 'models/struttura-il-faro-a-gas.xml': k.files['models/struttura-fortino.xml'] };
    expect(reusableStructures(own).map((s) => s.concept)).toEqual(['il faro a gas']);
  });

  it('il seme di una struttura riusata viene dal luogo: lo stesso a ogni volta, un altro altrove, oltre i semi che lo Scultore ha provato', () => {
    const a = reuseSeed(1234, 3, -2, 0);
    expect(reuseSeed(1234, 3, -2, 0)).toBe(a);
    expect(a).toBeGreaterThanOrEqual(REUSE_SEED_FROM);
    expect(a).toBeLessThan(REUSE_SEED_FROM + REUSE_SEED_SPAN);
    const many = new Set(Array.from({ length: 40 }, (_, i) => reuseSeed(1234, i, 0, 0)));
    expect(many.size).toBeGreaterThan(35);
    expect(reuseSeed(1234, 3, -2, 1)).not.toBe(a);
    expect(reuseSeed(99, 3, -2, 0)).not.toBe(a);
    // A structure with a cellar and a brought card keep the seeds the Sculptor tried (the cellar falls more often past them).
    expect(newSeedFor({ cellar: false, brought: false })).toBe(true);
    expect(newSeedFor({ cellar: true, brought: false })).toBe(false);
    expect(newSeedFor({ cellar: false, brought: true })).toBe(false);
    expect(nearestSize(['medium', 'huge'], 'large')).toBe('medium');
    // A name cut short (or made longer) in at least four words is the same structure; two words are not.
    const list = [{ concept: "il capanno di collaudo delle chiatte a vapore, su palafitte sopra l'acqua", class: 'structure' as const, entries: [], sizes: [], uses: 0, cellar: false }, { concept: 'Officina meccanica', class: 'structure' as const, entries: [], sizes: [], uses: 0, cellar: false }];
    expect(reusableOf(list, 'Il capanno di collaudo delle chiatte a vapore')).toBe(list[0]);
    expect(reusableOf(list, 'il capanno di collaudo')).toBe(list[0]);
    expect(reusableOf(list, 'il capanno di')).toBeUndefined();
    expect(reusableOf(list, 'Officina meccanica dei palombari')).toBeUndefined();
    expect(reusableOf(list, 'officina  MECCANICA')).toBe(list[1]);
    expect(nearestSize(['huge'], 'small')).toBe('huge');
  });

  it('un piano salvato tiene il seme del kernel; un luogo composto veste una struttura del mondo col seme del luogo, niente da scolpire', async () => {
    expect(readStructure({ concept: 'x', seed: 4321 })).toEqual({ concept: 'x', seed: 4321 });
    expect(readStructure({ concept: 'x', seed: -1 })).toEqual({ concept: 'x' });
    const { k, models } = await boot({ newStructuresPerHour: 0 });
    expect(k.newStructuresPerHour()).toBe(0);
    expect(k.newStructureAllowed()).toBe(false);
    // The places around the start, composed: those with a structure wear one of the world, with a seed of their own from the place.
    let worn = 0;
    for (let cy = -2; cy <= 2; cy++)
      for (let cx = -2; cx <= 2; cx++) {
        await k.planAhead(cx, cy);
        const plan = k.chunks.get(`${cx},${cy}`)?.plan;
        for (const [slot, s] of (plan?.structures ?? []).entries()) {
          if (s.complex !== undefined) continue;
          const known = reusableStructures(k.files).find((x) => x.concept === s.concept)!;
          expect(known, s.concept).toBeDefined();
          expect(known.sizes).toContain(s.size);
          if (s.seed !== undefined) {
            expect(s.seed).toBe(reuseSeed(k.config.seed, cx, cy, slot));
            expect(s.seed).toBeGreaterThanOrEqual(REUSE_SEED_FROM);
          }
          worn++;
        }
      }
    expect(worn).toBeGreaterThan(0);
    // Nothing for the Cartographer, the Sculptor nor the Artist; worn again, nothing new counted in the hour.
    expect(models.calls).not.toContain('chunk.plan');
    expect(models.calls).not.toContain('model.sculpt');
    expect(models.calls).not.toContain('model.judge');
    expect(k.structureHour.count(k.time)).toBe(0);
  }, 120_000);

  it('un concetto nuovo conta nell’ora; al tetto niente di nuovo, un’ora dopo si può di nuovo', async () => {
    const { k } = await boot({ newStructuresPerHour: 2 });
    const wear = (k as unknown as { wearAgain(ch: { cx: number; cy: number }, plan: { structures?: unknown[] }): void }).wearAgain.bind(k);
    const known = reusableStructures(k.files)[0];
    const before = k.structureHour.count(k.time);
    const plan = { structures: [{ concept: 'la torre dell’orologio' }, { concept: known.concept.toUpperCase() }] };
    wear({ cx: 7, cy: -3 }, plan);
    expect(k.structureHour.count(k.time)).toBe(before + 1);
    // The concept of the world is written as the library names it, at a size it has, with the seed of the place if it has no cellar.
    expect(plan.structures[1]).toMatchObject({ concept: known.concept, size: expect.any(String) });
    if (!known.cellar) expect(plan.structures[1]).toMatchObject({ seed: reuseSeed(k.config.seed, 7, -3, 1) });
    expect(plan.structures[0]).toEqual({ concept: 'la torre dell’orologio' });
    // One worn again is not counted.
    wear({ cx: 8, cy: -3 }, { structures: [{ concept: known.concept }] });
    expect(k.structureHour.count(k.time)).toBe(before + 1);
    while (k.structureHour.count(k.time) < 2) k.structureHour.note(k.time);
    expect(k.newStructureAllowed()).toBe(false);
    const hour = new StructureHour();
    hour.note(10);
    hour.note(20);
    expect(hour.allows(30, 2)).toBe(false);
    expect(hour.allows(10 + STRUCTURE_HOUR, 2)).toBe(true);
    expect(hour.count(20 + STRUCTURE_HOUR)).toBe(0);
  });

  it('il direttore dei modelli non comincia più programmi nuovi di strutture di quanti ne dice l’ora; le case comuni e le cose sì', async () => {
    const { k } = await boot({ newStructuresPerHour: 1 });
    const d = k.sculpting;
    const structure = { id: 'struttura-la-torre', nome: 'la torre', aspetto: 'una torre', classe: 'structure', shareWith: [] };
    const house = { id: 'casa-comune-structure-abc', nome: 'una casa', aspetto: 'una casa', classe: 'structure', shareWith: [] };
    const thing = { id: 'obj-botte', nome: 'botte', aspetto: 'una botte', classe: 'furniture' };
    expect(ModelDirector.planStructure(structure)).toBe(true);
    expect(ModelDirector.planStructure(house)).toBe(false);
    expect(ModelDirector.planStructure(thing)).toBe(false);
    expect(d.overHour(structure)).toBe(false);
    d.noteProgram(structure);
    d.noteProgram(thing);
    expect(d.programs.count(k.time)).toBe(1);
    expect(d.overHour(structure)).toBe(true);
    expect(d.overHour(house)).toBe(false);
    expect(d.overHour(thing)).toBe(false);
  });

  it('la manopola è della lobby: fra 0 e 60, 2 se non detta, ferma a partita in corso', async () => {
    expect(NEW_STRUCTURES_PER_HOUR).toBe(2);
    expect(BUDGET_SCALE.newStructuresPerHour).toEqual([0, 60]);
    expect(repairAiSettings({ newStructuresPerHour: 500 }).settings.newStructuresPerHour).toBe(60);
    expect(repairAiSettings({ newStructuresPerHour: -3 }).settings.newStructuresPerHour).toBe(0);
    const { k } = await boot();
    expect(k.newStructuresPerHour()).toBe(NEW_STRUCTURES_PER_HOUR);
    expect(k.applySettings({ newStructuresPerHour: 6 }).ok).toBe(true);
    expect(k.newStructuresPerHour()).toBe(6);
    k.lockSettings();
    expect(k.applySettings({ newStructuresPerHour: 30 })).toMatchObject({ ok: false });
    expect(k.newStructuresPerHour()).toBe(6);
    // The census says which knob holds the new programs of the structures.
    expect(CENSUS.find((c) => c.compito === 'model.sculpt')?.tetto).toBe('newStructuresPerHour');
  });
});
