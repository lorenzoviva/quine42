// A world made ready for the tests of the kernel (kernel*.test.ts): the bundled universe, its places planned.

import { Kernel } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { FileMap } from '../src/kernel/types';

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
  return { ...files, 'world/atlas.json': JSON.stringify(atlas, null, 2) + '
' };
}

export async function boot(models = new MockAiModels()) {
  const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: models });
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
