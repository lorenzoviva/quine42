// The body a module of the world has (T807, ADR-0434): the one place that says what of its manifest stops who walks. What the manifest says of
// itself (`physics.solid`, the Physicist's word) holds for a thing; who moves by themselves stops nobody whatever it says: a solid body stops
// its own steps first (`Kernel.free` around it is false in every direction), and one that stands still shuts a doorway or the only way through a
// place (rule 10). Read, never written back: a universe already born keeps its files as they are. Pure.

import { classOf, sizeOf, sizeRank } from '../mj/classes';
import { BODY_R } from './forms';
import type { Manifest } from './types';

type Bodied = Pick<Manifest, 'kind' | 'persona' | 'components' | 'vehicle' | 'physics' | 'appearance'>;

/**
 * Whether what a manifest makes walks by itself: a person or an animal (a `persona`), or a thing `sys.wander` walks (`wander`: an automaton, a
 * toy). Not a vehicle: the kernel moves it, its own hull out of the way, and its body is the deck one stands on.
 */
export const walksByItself = (man: Bodied): boolean => man.persona !== undefined || (!!man.components?.wander && man.vehicle === undefined);

/**
 * Whether a manifest says solid what it makes. For the tile a plan draws for it, and nothing else (`Kernel.placementsOf`): somebody said solid was
 * drawn as an obstacle, and drawn otherwise the things after them would change tile in the places a universe has already seen.
 */
export const saidSolid = (man: Bodied): boolean => man.kind !== 'item' && !!man.physics?.solid && !man.physics.pushable;

/** Whether what a manifest makes stops who walks: said solid, and not somebody who walks. */
export const stopsWalkers = (man: Bodied): boolean => saidSolid(man) && !walksByItself(man);

/**
 * The half-side of a body (tiles): what the manifest says (`physics.radius`), but of who walks by themselves, up to the size of a person, at most the
 * wanderer's (`BODY_R`): the doors and the rooms of the world are made for that body and checked with it (rule 10), and with the third of a tile the
 * Physicist gives them the people went into none of the smaller houses. A horse, a bear, a giant (Large and up) are as wide as they are said.
 */
export function bodyRadius(man: Bodied): number {
  const said = man.physics?.radius ?? 0.35;
  if (!walksByItself(man)) return said;
  const size = sizeOf(man.appearance?.size)?.id ?? classOf(man.appearance?.class)?.taglia ?? 'medium';
  return sizeRank(size) > sizeRank('medium') ? said : Math.min(said, BODY_R);
}
