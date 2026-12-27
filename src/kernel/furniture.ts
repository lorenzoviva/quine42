// The furniture of the rooms by their function (T711, ADR-0389): what a kitchen, a living room, a bedroom… need, as words of the pieces' ids
// and names (the seed's English and the Italian of today's universes), and which of them a library lacks. After T682 (ADR-0362) every room of a
// complex is furnished by its function, but only with what the library has: neapolis had no table and no chair, so its kitchens had a stove
// and a cupboard and its living rooms a bench of the street. Nothing added furniture to a library after its Genesis (`--rigenera modelli`
// sculpts again only the kinds there are, `--porta` comes before the Genesis). Here, pure: the kinds a world asks for (`FURNITURE_KINDS`, the
// most needed first), those a world wants (`wantedFurniture`: the rooms of a home everywhere, those of shops and taverns in a world of
// complexes), those its library lacks (`furnitureLacking`), and the ones a room of a function must have when the library has them
// (`essentials`). The director of the library asks the Forge and the Sculptor for those it lacks (`furniture`, library.ts); the kernel's rules
// by function and the completion of the Scenografo's (complexinterior.ts) put them in the rooms as soon as they are there.
//
// The kinds and what each function of a room takes are data of the seed's base module `world.settings` (T778, ADR-0443): `Manifest.furniture`
// and `Manifest.rooms`, with lists of words (wordlists.ts), never expressions. A universe has its own copy of them (`settingsdata.ts`,
// `furnishingOf`: the director and the rooms read the same, on the server and on every client); without it, or with one that does not hold, the
// seed's.

import seedManifest from '../../universe/modules/world.settings/manifest.json';
import type { RoomUse } from './brickfabric';
import type { ZoneKind } from './complexplan';
import type { SeatUse } from './seats';
import { namesOne, tokensOf, type WordsByLanguage } from './wordlists';

/** A kind of furniture as the module says it (`Manifest.furniture`, by its key: stable, the deficit of the library says it, `furniture:<key>`). */
export interface FurnitureSpec {
  /** The words of a piece's id or name that are this kind (lower case, with their accents), as the kernel's rules by function read them. */
  words: WordsByLanguage;
  /** The functions of a room it is for. */
  uses?: RoomUse[];
  /**
   * The functions whose rooms must have one when the library has it (T711): the Scenografo's rule of that function gets it from the kernel.
   * The table and the chairs, which no library had when the Scenografo chose (a bedroom it furnished with a cupboard alone stays so); and the
   * kinds of the functions the plan gives since T727, which no Scenografo named before (the bath, the booth, the vending machine, the sofa).
   */
  essential?: RoomUse[];
  /**
   * What the Forge is asked, in the language of the world as the Genesis's cast (the Italian of today's universes): its first word the noun
   * its name begins with, so even the local models name it as what it is; the Narrator makes it of the world's age and materials. Without
   * it a kind is only recognised (the till, the barrels), never asked for.
   */
  request?: string;
  /** Whether a world without complexes wants it too (the rooms of a home). */
  home?: boolean;
  /**
   * Whether it is wanted only where the world uses a function it is for (T727, C5: «a function used without furniture»): the bathroom, the
   * living room, the fitting rooms and the vending machines of the kinds of unit of a world of complexes (`usedFunctions`).
   */
  used?: boolean;
  /** One of it in a room, however large the room is (T837): the altar of a chapel. Absent, as many as the count of the room draws. */
  once?: boolean;
  /**
   * What a body does on it (T832, ADR-0451), what it is for first: one sits on a chair, lies on a bed and sits on its edge, sits on a sofa and lies on it if
   * it is long enough. A kind that does not say it is neither, and the kernel looks for no place on it; where on the thing, its model says (`area="seat"`…) or
   * its shape does (seats.ts).
   */
  seat?: SeatUse[];
}

/** What a function of a room (`use`) or a zone of any room (`zone`) takes (`Manifest.rooms`): one of each thing first, then the second of each. */
export interface RoomSpec {
  use?: RoomUse;
  zone?: ZoneKind;
  /** The things it takes, in order: a kind of `furniture` by its key, or words of its own; a kind said twice is drawn twice as often (T837). */
  things: Array<string | WordsByLanguage>;
  /** How many pieces a room takes. */
  count: number;
}

/** A kind of furniture a room of a function needs. */
export interface FurnitureKind extends Readonly<FurnitureSpec> {
  key: string;
  uses: RoomUse[];
  essential: RoomUse[];
}

/** What a room of a function takes, its things as the words that name them. */
export interface RoomThings {
  use?: RoomUse;
  zone?: ZoneKind;
  things: readonly WordsByLanguage[];
  count: number;
}

/** The furniture of a world: its kinds, the most needed first, and what every function of a room takes. */
export interface Furnishing {
  kinds: readonly FurnitureKind[];
  rooms: readonly RoomThings[];
}

/** The furniture of a world from what its module says; a thing of a room no kind has is left out. */
export function furnishing(furniture: Readonly<Record<string, FurnitureSpec>>, rooms: Readonly<Record<string, RoomSpec>>): Furnishing {
  return {
    kinds: Object.entries(furniture).map(([key, k]) => ({ ...k, key, uses: k.uses ?? [], essential: k.essential ?? [] })),
    rooms: Object.values(rooms).map((r) => ({
      ...(r.use ? { use: r.use } : {}),
      ...(r.zone ? { zone: r.zone } : {}),
      count: r.count,
      things: r.things.flatMap((t) => (typeof t !== 'string' ? [t] : Object.hasOwn(furniture, t) ? [furniture[t].words] : [])),
    })),
  };
}

/** What the bundled seed says, whatever universe is there. */
export const SEED_FURNITURE = seedManifest as unknown as { furniture: Readonly<Record<string, FurnitureSpec>>; rooms: Readonly<Record<string, RoomSpec>> };
export const SEED_FURNISHING: Furnishing = furnishing(SEED_FURNITURE.furniture, SEED_FURNITURE.rooms);

/** A kind the director of the library may ask the Forge for: one with a request. */
export type AskedKind = FurnitureKind & { request: string };
const asked = (kinds: readonly FurnitureKind[]): AskedKind[] => kinds.filter((k): k is AskedKind => k.request !== undefined);

/**
 * The kinds of the seed the director of the library asks for, the most needed first: the table and the chairs (a kitchen and a living room
 * without them were the author's complaint), the bed and the wardrobe, the stove and the cupboard, then the counter and the shelves of shops and
 * taverns, then those of a function the world uses (`used`).
 */
export const FURNITURE_KINDS: readonly AskedKind[] = asked(SEED_FURNISHING.kinds);

/** The kinds a room of a function must have when the library has them (`FurnitureSpec.essential`). */
export const essentials = (use: RoomUse | undefined, kinds: readonly FurnitureKind[] = SEED_FURNISHING.kinds): FurnitureKind[] => (use ? kinds.filter((k) => k.essential.includes(use)) : []);

/** A kind one asks for, by its key. */
export const furnitureKind = (key: string, kinds: readonly FurnitureKind[] = SEED_FURNISHING.kinds): AskedKind | undefined => asked(kinds).find((k) => k.key === key);

/** A piece of the library as the rules read it: its id and its name in the world's language. */
export interface FurniturePiece {
  id: string;
  name: string;
}

/** The text of a piece the words are read in: its id with spaces, its name, in lower case; never a part of a model (`part-*`). */
export const pieceText = (p: FurniturePiece): string => `${p.id.replace(/[-_]/g, ' ')} ${p.name}`.toLowerCase();

/** Whether a piece of the library is of a kind. */
export const isKind = (k: Pick<FurnitureSpec, 'words'>, p: FurniturePiece): boolean => !p.id.startsWith('part-') && namesOne(tokensOf(pieceText(p)), k.words);

/** What a body does on a piece, by the kinds that name it (T832); undefined where none does: its shape alone says it then. */
export function seatUses(p: FurniturePiece, kinds: readonly FurnitureKind[] = SEED_FURNISHING.kinds): SeatUse[] | undefined {
  const named = kinds.filter((k) => isKind(k, p));
  return named.length ? [...new Set(named.flatMap((k) => k.seat ?? []))] : undefined;
}

/**
 * The kinds a world wants (T711): the rooms of a home in every world, those of shops, taverns and storerooms in a world of complexes; and
 * (T727) those of a function the world uses (`used`, `usedFunctions`): the bath where its homes have bathrooms, the fitting booth where a shop
 * has fitting rooms. A kind without a request is never asked for.
 */
export function wantedFurniture(complexes: boolean, used?: ReadonlySet<RoomUse>, kinds: readonly FurnitureKind[] = SEED_FURNISHING.kinds): AskedKind[] {
  return asked(kinds).filter((k) => (complexes || k.home) && (!k.used || (!!used && k.uses.some((u) => used.has(u)))));
}

/**
 * The functions of a room the kinds of unit of a world's complexes use (T727): their letters' and their zones' that are functions too (the
 * fitting rooms, the vending machines).
 */
export function usedFunctions(units: ReadonlyArray<{ letters: Readonly<Record<string, string>>; zones?: ReadonlyArray<{ zone: string }> }>, uses: readonly string[]): Set<RoomUse> {
  const out = new Set<RoomUse>();
  const known = new Set(uses);
  for (const u of units) {
    for (const use of Object.values(u.letters)) if (known.has(use)) out.add(use as RoomUse);
    for (const z of u.zones ?? []) if (known.has(z.zone)) out.add(z.zone as RoomUse);
  }
  return out;
}

/** The keys of the wanted kinds the library lacks (T711), in the order they are asked: no piece of the library is named so. */
export function furnitureLacking(wanted: readonly FurnitureKind[], catalogue: readonly FurniturePiece[]): string[] {
  return wanted.filter((k) => !catalogue.some((p) => isKind(k, p))).map((k) => k.key);
}

/** What the kernel decides of a piece it asks the Forge for (T711, `ForgePiece`): a piece of furniture, of the role of the furniture, weight 1. */
export const FURNITURE_PIECE = { class: 'furniture', role: 'furniture', weight: 1 } as const;
