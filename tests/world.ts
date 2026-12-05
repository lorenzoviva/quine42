// A world made ready for the tests of the kernel (kernel*.test.ts): the bundled universe, its places planned.

import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { FileMap } from '../src/kernel/types';
import type { ChunkPlan } from '../src/kernel/agents/cartography';

export const DT = 1 / 60;

/**
 * A world whose places listed (`cx,cy`) are of an environment (T668, ADR-0352: the kernel composes every place, so a test no longer makes a
 * fake Cartographer answer it): a region of the atlas one place wide at each, of that environment, so the place composed there is one.
 */
export function withPlaces(files: FileMap, places: Iterable<string>, environment = 'village'): FileMap {
  const atlas = JSON.parse(files['world/atlas.json']);
  let n = 0;
  for (const key of places) {
    const [cx, cy] = key.split(',').map(Number);
    n++;
    atlas.regions.push({ id: `prova-${n}`, name: `Borgo di prova ${n}`, description: 'case attorno a una piazza', environment, center: [cx, cy], radius: 0 });
  }
  return { ...files, 'world/atlas.json': JSON.stringify(atlas, null, 2) + '\n' };
}

/**
 * The plan the kernel composes for the places listed (`cx,cy`; none: every place), changed as a test wants it before the kernel finishes, saves
 * and lays it (T668, ADR-0352): the seam the answer of a fake Cartographer was. `change` gets the composed plan and may return another.
 */
export function composing(k: Kernel, at: Iterable<string> | undefined, change: (plan: ChunkPlan, cx: number, cy: number) => ChunkPlan | void): void {
  const places = at ? new Set(at) : undefined;
  const self = k as unknown as { composedRaw(ch: { cx: number; cy: number }): ChunkPlan | undefined };
  const raw = self.composedRaw.bind(k);
  self.composedRaw = (ch) => {
    const plan = raw(ch);
    if (!plan || (places && !places.has(`${ch.cx},${ch.cy}`))) return plan;
    return change(plan, ch.cx, ch.cy) ?? plan;
  };
}

/** The local models that never corrupt an answer (a careless Cartographer no longer plans: the corruption left is the other agents'). */
export function steady(): MockAiModels {
  const ai = new MockAiModels();
  ai.corruptRate = 0;
  return ai;
}

/** A kernel booted with `composing` on from its first place: `ai` the steady local models unless said. */
export async function bootComposing(
  opts: Omit<Parameters<typeof Kernel.boot>[0], 'ai'> & { ai?: Parameters<typeof Kernel.boot>[0]['ai'] },
  at: Iterable<string> | undefined,
  change: (plan: ChunkPlan, cx: number, cy: number) => ChunkPlan | void,
): Promise<Kernel> {
  const k = await Kernel.boot({ ...opts, ai: opts.ai ?? steady() });
  composing(k, at, change);
  return k;
}

/** A composed plan as a village (the seed's environment): what a fake Cartographer answered `environment: 'village'` for. */
export const asVillage = (plan: ChunkPlan): ChunkPlan => ({ ...plan, layout: 'village' });

/**
 * The structure the start of Valmora had while the local Cartographer planned it (until T668): its bakery, a concept the library has no model
 * of, so its lot waits for the Sculptor. The tests of the lots, of the Sculptor and of the Scenografo stand on it.
 */
export const BAKERY = 'il forno del borgo';
export const withBakery = (k: Kernel): void => composing(k, ['0,0'], (plan) => ({ ...plan, structures: [{ concept: BAKERY }] }));

/** The house with a cellar and the chest down there, as a plan of before T668 asks them (T417): at the start, for the tests of the cellars. */
export const CELLAR_HOUSE = 'la casa con la cantina';
export const CELLAR_THING = 'obj.chest';
export const withCellarHouse = (k: Kernel): void =>
  composing(k, ['0,0'], (plan) => ({ ...plan, structures: [{ concept: CELLAR_HOUSE, cellar: true }], objects: [...plan.objects.slice(0, 7), { module: CELLAR_THING, where: 'under' }] }));

/** The seed's world, its places composed, its start with the bakery of the tests (`withBakery`). */
export async function boot(models = new MockAiModels()) {
  const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: models });
  withBakery(k);
  await develop(k);
  return k;
}

/**
 * Ticks until every loaded chunk has been planned by the Cartographer. On what it waits for, not on a number of rounds (T400): the local
 * models answer after a timer, so the rounds a plan takes depend on the machine, and a draft left behind made a test fail only in the
 * whole suite. A world that never plans fails at the test's timeout.
 */
export async function develop(k: Kernel) {
  do {
    k.tick(DT);
    await settle(25);
  } while ([...k.chunks.values()].some((c) => c.stage === 'draft'));
  k.tick(DT);
}

export function run(k: Kernel, seconds: number) {
  for (let t = 0; t < seconds; t += DT) k.tick(DT);
}

export const settle = (ms = 250) => new Promise((r) => setTimeout(r, ms));

/** Moves the player next to a run of free cells and faces right, so inscriptions always fit. */
export function clearArea(k: Kernel, width = 24) {
  const { ox, oy } = k.offset();
  const free = (c: number, r: number) => (k as any).freeTile(c, r) && !k.runeTiles.has(`${c},${r}`) && k.tileAt(c, r) !== undefined && !k.lotAt(c + 0.5, r + 0.5);
  for (let d = 0; d < 30; d++)
    for (const row of [d, -d]) {
      for (let col = -30; col < 0; col++) {
        let ok = true;
        for (let i = 0; i <= width && ok; i++) ok = free(col + i, row);
        if (!ok) continue;
        const p = k.wandererPos();
        p.x = col + 0.5 - ox;
        p.y = row + 0.5 - oy;
        k.wandererComp().facing = 'right';
        k.carpet()!.active = false;
        k.tick(DT);
        k.carpet()!.active = true;
        return { col, row };
      }
    }
  throw new Error('nessuno spazio libero trovato');
}

/** Runes are things the player carries: tests put them in the pouch first. */
export const giveRunes = (k: Kernel, tokens: string[]) => tokens.forEach((t) => k.give(`rune:${t}`, 1));

/** Stacks carried, in the slots and inside bags (bags themselves not counted). */
export const carried = (k: Kernel) =>
  k.inventory().slots.reduce((n, s) => n + (!s ? 0 : k.content.get(s.item)?.container ? (s.inv?.slots.filter(Boolean).length ?? 0) : 1), 0);

export const spawnInFront = (k: Kernel, id: string, dist = 0.9) => {
  const pc = k.wandererCarpet();
  k.wandererComp().facing = 'right';
  return k.spawnModuleEntity(k.modules.get(id)!, pc.x + dist, pc.y);
};
