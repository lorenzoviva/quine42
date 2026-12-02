// Who a wanderer is, as an id (T34, ADR-0054; T327): `me` when playing alone, the account's id later, «Viandante» for whoever is not
// known, and the wanderer a relation or a memory is about. Pure and with no other import of the kernel than the reserved names, so
// that the people of the world (`npc/`) and the wanderers (`wanderers.ts`) both read it and neither imports the other.

import { reservedName } from './paths';

/** The wanderer of a game alone (and of every universe before T34). */
export const SOLO = 'me';
/** The name people use for a wanderer they know nothing more of. */
export const WANDERER_NAME = 'Viandante';

/** An id is a short slug (it names a file). */
export function validWandererId(id: unknown): id is string {
  return typeof id === 'string' && /^[a-z0-9][a-z0-9_-]{0,39}$/.test(id) && !reservedName(id);
}

/** The wanderer a relation or a memory is about: its id, or `me` for the old ones that name «Viandante». */
export function wandererOf(x: { name?: string; with?: string; wanderer?: string }): string | undefined {
  if (validWandererId(x.wanderer)) return x.wanderer;
  const name = (x.name ?? x.with ?? '').trim().toLowerCase();
  return name === 'viandante' ? SOLO : undefined;
}

/** Where a wanderer stands in the world, as the state of play saves it (`WandererState.pos`). */
export interface WandererPlace {
  x: number;
  y: number;
}

/** The most wanderers whose places a world tells the server at every beat (T650): far more than a world holds. */
export const MAX_PLACES = 256;

/**
 * The places of the wanderers a world tells at every beat (T650), as whoever keeps them reads them: only valid ids and finite numbers, at
 * most `MAX_PLACES`; anything else is left out. The world that starts again after a death gives them back to who comes in (`keepPlaces`).
 */
export function readPlaces(raw: unknown): Record<string, WandererPlace> {
  const out: Record<string, WandererPlace> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  let n = 0;
  for (const [id, p] of Object.entries(raw as Record<string, unknown>)) {
    if (n >= MAX_PLACES) break;
    const x = (p as { x?: unknown } | null)?.x, y = (p as { y?: unknown } | null)?.y;
    if (!validWandererId(id) || typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) continue;
    out[id] = { x, y };
    n++;
  }
  return out;
}
