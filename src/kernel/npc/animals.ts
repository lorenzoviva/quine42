// The kind of an animal (T830): the module an animal of the world wears is one of its species. The Narrator writes a family with the kinds of inhabitant
// the world has, and where the only animal is a dog a cat came out as one: it wagged its tail and kept watch at the bar. Here a text says which animal one
// is (the words of `world.society`), a manifest which animals it is for, and the kind an individual should have: one of the world of that species, else
// one of the seed's stock (`STOCK_ANIMAL`): that of its sort (a mule among the beasts of burden), or the plain animal. Pure: no state, no call.

import { SEED_SOCIETY, type SocietyData } from '../societydata';
import type { Manifest } from '../types';
import type { Individual } from './society';

/**
 * The tag of the animals of the seed any world has in store: worn only by who is of no species of the world's, never offered to who writes the people nor
 * to who fills the places. Their other tags may say the species they are for, by id (`horse`, `mule`).
 */
export const STOCK_ANIMAL = 'stock-animal';

export const isStockAnimal = (m: Pick<Manifest, 'tags'>): boolean => !!m.tags?.includes(STOCK_ANIMAL);

/** The first animal a text names: its species and the word it says it with. */
export function animalIn(text: string | undefined, society: SocietyData = SEED_SOCIETY): { id: string; word: string } | undefined {
  for (const word of (text ?? '').toLowerCase().split(/[^\p{L}]+/u)) {
    const id = society.animalByWord.get(word);
    if (id) return { id, word };
  }
  return undefined;
}

type Said = Pick<Individual, 'name' | 'job' | 'persona' | 'look'>;

/** Which animal an individual is, as their words say it: their sheet («Sei Carota, un gatto rosso»), their look, their trade last. Their own name says nothing («Volpe»). */
export function animalOf(p: Said, society: SocietyData = SEED_SOCIETY): { id: string; word: string } | undefined {
  const unnamed = (p.persona ?? '').split(p.name).join(' ');
  return animalIn(unnamed, society) ?? animalIn(p.look, society) ?? animalIn(p.job, society);
}

/** A kind of animal of the world: its module, whether it is of the stock, the species it is for (none: any, or it does not say). */
export interface AnimalKind {
  id: string;
  stock: boolean;
  animals: readonly string[];
}

export function animalKind(m: Pick<Manifest, 'id' | 'name' | 'tags' | 'description' | 'appearance'>, society: SocietyData = SEED_SOCIETY): AnimalKind {
  if (isStockAnimal(m)) {
    const known = new Set(society.animalByWord.values());
    return { id: m.id, stock: true, animals: (m.tags ?? []).filter((t) => known.has(t)) };
  }
  const is = animalIn(m.name, society) ?? animalIn((m.tags ?? []).join(' '), society) ?? animalIn(m.description, society) ?? animalIn(m.appearance?.look, society);
  return { id: m.id, stock: false, animals: is ? [is.id] : [] };
}

/** The kind an animal should have, where it is not the one it has; undefined when it is right, when nobody can tell, or when the world has none better. */
export function animalKindFor(p: Said & Pick<Individual, 'kind'>, kinds: readonly AnimalKind[], society: SocietyData = SEED_SOCIETY): string | undefined {
  const now = kinds.find((k) => k.id === p.kind);
  const is = now && animalOf(p, society);
  if (!now || !is || (!now.stock && (!now.animals.length || now.animals.includes(is.id)))) return undefined;
  const best = kinds.find((k) => !k.stock && k.animals.includes(is.id)) ?? kinds.find((k) => k.stock && k.animals.includes(is.id)) ?? kinds.find((k) => k.stock && !k.animals.length);
  return best && best.id !== p.kind ? best.id : undefined;
}

/**
 * An animal put right: the kind of its species (`animalKindFor`), and its trade, where it names another animal, the word of its own (a cat among dogs had
 * been given theirs). The same individual when there is nothing to put right.
 */
export function fitAnimal<T extends Individual>(p: T, kinds: readonly AnimalKind[], society: SocietyData = SEED_SOCIETY): T {
  const kind = animalKindFor(p, kinds, society);
  if (!kind) return p;
  const is = animalOf(p, society)!, trade = animalIn(p.job, society);
  return { ...p, kind, ...(trade && trade.id !== is.id ? { job: is.word } : {}) };
}
