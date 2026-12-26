// Whether a universe was lived in without a Genesis in its history (T818). `Kernel.needsGenesis` looks for the commit «genesi:»; a world of before
// it, or one played from the example («Gioca l'universo di esempio»), has none, and was asked for a Genesis over itself: `aurora-012` of the
// author, 1 291 commits, seventy people and a thousand places. What the Council wrote says it was lived in: another bible than the seed's, an
// individual, a place. Pure, on the files alone, and light: the store of the universes reads it too (`server/bring.ts`).

import type { FileMap } from './types';

/** The title of the seed's bible, the world the local models write too (T433: `MockAiModels`). */
export const SEED_WORLD = 'Il Regno di Valmora';

/** The files `livedIn` reads: a reader of the disk needs no other. */
export const LIVED_FILES = ['world/bible.json', 'world/people.json', 'world/cards.json'] as const;

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const read = (text: string | undefined): Record<string, unknown> => {
  try {
    const v: unknown = JSON.parse(text ?? '{}');
    return isRecord(v) ? v : {};
  } catch {
    return {};
  }
};

/**
 * Whether the Council wrote something of this world that the seed does not have: a bible of another title; an individual (its card says so, and
 * no declaration of the master's, who may prepare a campaign before the Genesis); a place (its card). What the kernel lays by itself (the
 * atlas, the composed places, the save) says nothing: a universe just born has it too.
 */
export function livedIn(files: FileMap): boolean {
  const title = read(files['world/bible.json']).title;
  if (typeof title === 'string' && title.trim() && title.trim() !== SEED_WORLD) return true;
  const people = read(files['world/people.json']).people;
  if (Array.isArray(people) && people.some((p) => isRecord(p) && isRecord(p.card) && p.declared === undefined)) return true;
  const places = read(files['world/cards.json']).chunks;
  return isRecord(places) && Object.keys(places).length > 0;
}
