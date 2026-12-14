// The round of the library over a universe of before (T669, ADR-0354; docs/design/mondo-dalla-libreria.md § 13, the L11 of its chain):
// `npm run genera -- <universo> --rigenera libreria`. A universe generated before the chain of ADR-0342 has a library the kernel cannot compose
// from well: no weights, no reserve of names nor of people, structures without a role (and with a proper name for a concept), individuals without a
// repertoire, kinds of inhabitant nobody is, the promises of its bible unbound. The round writes what lacks, on the subscriptions' queue, without
// the ceiling of the hour, with the gate, the progress and the stops of the deferred generation (ADR-0143: never with a world lit):
//
//   1. the promises of the bible (`biblePromises`, what the Genesis does since T667);
//   2. the entries of the structures without a role: role, common name, one of a kind (`reviewLibraryStructures`, the Cartographer);
//   3. the repertoire of the individuals without one (`writePeopleRepertoires`, the Narrator);
//   4. a nucleus of the reserve for every kind of inhabitant nobody is (`peopleOfKind`, the author's answer 2 A of T659);
//   5. the director of the library over the whole world (the weights of the regions and of the commons, the names, the nuclei, the interiors of the
//      roles the structures now say, the structures of the roles the weights ask, the promises bound above).
//
// The strangers (the plans and the people of another world, § 3.6) are cleaned before, on the disk, by `lab/scripts/pulisci-offline.ts --estranei`,
// after the tag of before. Here only what needs the kernel.

import type { DeferredStep } from './deferred';
import { libraryDirectorSteps } from './deferred';
import type { Kernel } from './kernel';
import type { LibraryGenre } from './library';

/** The structures a call of the review says of, and the individuals a call of the repertoire writes for. */
export const REVIEW_BATCH = 10;
export const REPERTOIRE_BATCH = 6;
/** The director's steps of a round, at most (a universe of the study asks 60-100). */
export const ROUND_LIBRARY_STEPS = 160;

export interface LibraryRoundOptions {
  /** The director's steps at most in this run (default `ROUND_LIBRARY_STEPS`). */
  max?: number;
  /**
   * Only the director's steps of these genres (T678, `--generi`: `rides`, the vehicles of the setting a library of before lacks), without the
   * four steps before it. Absent, the whole round.
   */
  genres?: readonly LibraryGenre[];
  log?: (line: string) => void;
}

/** Splits a list in pieces of `n`, in its order. */
const chunks = <T>(xs: readonly T[], n: number): T[][] => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, (i + 1) * n));

/** The steps of the round, in order, as the state of the world says them now; a step done in a run before is not yielded again. */
export async function* libraryRoundSteps(k: Kernel, o: LibraryRoundOptions, done: Set<string>): AsyncGenerator<DeferredStep> {
  const log = (l: string) => o.log?.(l);
  if (o.genres) {
    log(`giro della libreria, solo: ${o.genres.join(', ')}`);
    yield* libraryDirectorSteps(k, o.max ?? ROUND_LIBRARY_STEPS, done, new Set(o.genres));
    return;
  }
  const roleless = k.structuresWithoutRole().map((r) => r.concept);
  const mute = k.peopleWithoutRepertoire().map((p) => p.name);
  const kindless = k.kindsWithoutIndividual();
  log(`giro della libreria: ${roleless.length} strutture senza ruolo, ${mute.length} individui senza repertorio, ${kindless.length} tipi senza individuo (${kindless.map((x) => x.name).join(', ') || '-'})`);
  if (!done.has('giro:bibbia'))
    yield {
      id: 'giro:bibbia',
      run: async () => {
        const made = await k.biblePromises();
        log(`  promesse della bibbia: ${made.map((p) => `«${p.name}»`).join(', ') || 'nessuna'}`);
        return true;
      },
    };
  for (const [i, batch] of chunks(roleless, REVIEW_BATCH).entries()) {
    const id = `giro:voci:${i}`;
    if (done.has(id)) continue;
    yield { id, run: async () => (log(`  voci scritte: ${await k.reviewLibraryStructures(batch)} di ${batch.length}`), true) };
  }
  for (const [i, batch] of chunks(mute, REPERTOIRE_BATCH).entries()) {
    const id = `giro:repertorio:${i}`;
    if (done.has(id)) continue;
    yield { id, run: async () => (log(`  repertori scritti: ${await k.writePeopleRepertoires(batch)} di ${batch.length}`), true) };
  }
  for (const kind of kindless) {
    const id = `giro:tipo:${kind.id}`;
    if (done.has(id)) continue;
    yield { id, run: async () => (log(`  ${(await k.peopleOfKind(kind)) ? 'un nucleo' : 'nessun nucleo'} con chi è «${kind.name}»`), true) };
  }
  yield* libraryDirectorSteps(k, o.max ?? ROUND_LIBRARY_STEPS, done);
}
