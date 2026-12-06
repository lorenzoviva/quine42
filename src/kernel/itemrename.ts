// Renaming terrestrial library items of a non-Earth universe into its lexicon (ADR-0360):
// `npm run genera -- <universo> --rigenera oggetti`. Checks `worldOrigin`: on Earth-like worlds (neapolis, medieval, western, pirates,
// or a futuristic city on Earth) does nothing and spends zero. On non-Earth worlds (astra, or sidera if its bible/nature asks for it),
// scans `modules/items.*/manifest.json` (leaving out `items.citati`, whose names were already spoken in play), batches terrestrial items
// in groups of `RENAME_BATCH`, and asks the Narrator (`library.renameItems`) to rename them into the world's lexicon while keeping every
// item's id and mechanics intact.

import type { DeferredStep } from './deferred';
import type { Kernel } from './kernel';
import { RENAME_BATCH, worldOrigin } from './worldlexicon';

export interface ItemRenameOptions {
  log?: (line: string) => void;
}

const chunks = <T>(xs: readonly T[], n: number): T[][] => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, (i + 1) * n));

/** Steps of `--rigenera oggetti`: no-op on Earth worlds, batched renames on non-Earth worlds; completed steps are skipped on resume. */
export async function* itemRenameSteps(k: Kernel, o: ItemRenameOptions, done: Set<string>): AsyncGenerator<DeferredStep> {
  const log = (l: string) => o.log?.(l);
  const origin = worldOrigin(k.files);
  if (!origin.nonEarth) {
    log('rinomina oggetti: questo mondo è terrestre, i nomi degli oggetti restano come sono');
    return;
  }
  const targets = k.earthNamedLibraryItems();
  log(`rinomina oggetti (${origin.reason}): ${targets.length} oggetti con nome terrestre da portare nel lessico del mondo`);
  for (const [i, batch] of chunks(targets, RENAME_BATCH).entries()) {
    const id = `oggetti:rinomina:${i}`;
    if (done.has(id)) continue;
    const ids = batch.map((e) => e.item.id);
    yield {
      id,
      run: async () => {
        const changed = await k.renameLibraryItems(ids);
        log(`  rinominati ${changed.length} di ${batch.length}: ${changed.map((c) => `${c.before} → ${c.after}`).join(', ') || 'nessuno'}`);
        return true;
      },
    };
  }
}
