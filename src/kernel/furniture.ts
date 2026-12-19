// The furniture of the rooms by their function (T711, ADR-0389): what a kitchen, a living room, a bedroom… need, as words of the pieces' ids
// and names (the seed's English and the Italian of today's universes), and which of them a library lacks. After T682 (ADR-0362) every room of a
// complex is furnished by its function, but only with what the library has: neapolis had no table and no chair, so its kitchens had a stove
// and a cupboard and its living rooms a bench of the street. Nothing added furniture to a library after its Genesis (`--rigenera modelli`
// sculpts again only the kinds there are, `--porta` comes before the Genesis). Here, pure: the kinds (`FURNITURE_KINDS`, the most needed
// first), those a world wants (`wantedFurniture`: the rooms of a home everywhere, those of shops and taverns in a world of complexes), those its
// library lacks (`furnitureLacking`), and the ones a room of a function must have when the library has them (`ESSENTIAL_FURNITURE`). The
// director of the library asks the Forge and the Sculptor for those it lacks (`furniture`, library.ts); the kernel's rules by function and
// the completion of the Scenografo's (complexinterior.ts) put them in the rooms as soon as they are there.

import type { RoomUse } from './brickfabric';

/** A kind of furniture a room of a function needs. */
export interface FurnitureKind {
  /** Its own key, stable: the deficit of the library says it (`furniture:<key>`). */
  key: string;
  /** The words of a piece's id or name that are this kind (lower case), as the kernel's rules by function read them. */
  words: RegExp;
  /** The functions of a room it is for. */
  uses: readonly RoomUse[];
  /**
   * What the Forge is asked, in the language of the world as the Genesis's cast (the Italian of today's universes): its first word the noun
   * its name begins with, so even the local models name it as what it is; the Narrator makes it of the world's age and materials.
   */
  request: string;
  /** Whether a world without complexes wants it too (the rooms of a home). */
  home: boolean;
  /**
   * Whether it is wanted only where the world uses a function it is for (T727, C5: «a function used without furniture»): the bathroom, the
   * living room, the fitting rooms and the vending machines of the kinds of unit of a world of complexes (`usedFunctions`).
   */
  used?: true;
}

/** The words of each kind (T646, T682; T711 split the table from the chair and gave the chair its own). */
export const BED_WORDS = /\b(lett[oi]|bed|branda|giaciglio|culla|cuccett)/;
export const WARDROBE_WORDS = /\b(armad|wardrobe|cassettone|comò|cassapanca|baule|chest)/;
export const STOVE_WORDS = /\b(forn[oi]|stove|oven|fornell|focolare|camino|stufa)/;
export const CUPBOARD_WORDS = /\b(credenz|madia|cupboard|dresser|dispensa)/;
export const TABLE_WORDS = /\b(tavol|table|desco)/;
export const CHAIR_WORDS = /\b(sedi[ae]|chairs?|sgabell|stools?|seggiol)/;
export const SOFA_WORDS = /\b(divan|sofa|poltron|armchair)/;
export const COUNTER_WORDS = /\b(bancone|banco|counter)\b/;
export const SHELF_WORDS = /\b(scaffal|shelf|rastrellier|rack)/;
/** The bathroom's (T727): the tub, the basin, the washstand, the privy, as an age has them. */
export const BATH_WORDS = /\b(vasc[ah]|tinozz|lavab|catin|bidet|gabinett|latrin|toilet|bathtub|tub\b|washstand|basin|doccia|shower|bagnarol)/;
/** The fitting rooms' (T727): the booth with its curtain, the screen. */
export const FITTING_WORDS = /\b(camerin|paravent|spogliatoi|fitting|changing|cabin[ae] (di )?prova)/;
/** The vending machines' (T727). */
export const VENDING_WORDS = /\b(distributor[ei]|vending|macchinett)/;
/** The till's (T727): the register on its counter. */
export const TILL_WORDS = /\b(registrator|cassa registratrice|register|till|cash)/;

const kind = (key: string, words: RegExp, uses: readonly RoomUse[], home: boolean, request: string, used?: true): FurnitureKind => ({ key, words, uses, home, request, ...(used ? { used } : {}) });

/**
 * The kinds the director of the library asks for, the most needed first: the table and the chairs (a kitchen and a living room without them
 * were the author's complaint), the bed and the wardrobe, the stove and the cupboard, then the counter and the shelves of shops and taverns.
 * Never a sofa: an old age has none, and a name of its own would never say it.
 */
export const FURNITURE_KINDS: readonly FurnitureKind[] = [
  kind('table', TABLE_WORDS, ['kitchen', 'living', 'dining-hall', 'tavern', 'bar', 'saloon'], true, 'tavolo da pranzo delle case di questo mondo, come lo fanno il suo tempo e i suoi artigiani, attorno a cui la famiglia mangia: un mobile da mettere in una stanza'),
  kind('chair', CHAIR_WORDS, ['kitchen', 'living', 'dining-hall'], true, 'sedia delle case di questo mondo, come la fanno il suo tempo e i suoi artigiani, su cui ci si siede a tavola: un mobile da mettere in una stanza'),
  kind('bed', BED_WORDS, ['bedroom', 'hotel-room'], true, 'letto delle case di questo mondo, come lo fanno il suo tempo e i suoi artigiani, in cui si dorme: un mobile da mettere in una camera'),
  kind('wardrobe', WARDROBE_WORDS, ['bedroom', 'hotel-room', 'living'], true, 'armadio delle camere di questo mondo, come lo fanno il suo tempo e i suoi artigiani, in cui si ripongono i panni: un mobile da mettere in una stanza'),
  kind('stove', STOVE_WORDS, ['kitchen'], true, 'fornello delle cucine di questo mondo, come lo ha il suo tempo, su cui si cuoce il mangiare: un mobile da mettere in una cucina'),
  kind('cupboard', CUPBOARD_WORDS, ['kitchen', 'living', 'dining-hall'], true, 'credenza delle cucine di questo mondo, come la fanno il suo tempo e i suoi artigiani, in cui si tengono i piatti e le provviste: un mobile da mettere in una stanza'),
  kind('counter', COUNTER_WORDS, ['shop', 'tavern', 'bar', 'saloon', 'dining-hall'], false, 'bancone delle botteghe e delle osterie di questo mondo, come lo ha il suo tempo, dietro cui sta chi serve: un mobile da mettere in una sala'),
  kind('shelf', SHELF_WORDS, ['shop', 'storeroom'], false, 'scaffale delle botteghe e dei magazzini di questo mondo, come lo ha il suo tempo, su cui si mette in fila la merce: un mobile da mettere contro un muro'),
  // A function used without furniture (T727, C5): asked only where the kinds of unit of the world have rooms of that function.
  kind('bath', BATH_WORDS, ['bathroom'], false, 'vasca o tinozza del bagno delle case di questo mondo, come la ha il suo tempo, in cui ci si lava: un mobile da mettere in un bagno', true),
  kind('sofa', SOFA_WORDS, ['living'], false, 'divano del salotto delle case di questo mondo, come lo fanno il suo tempo e i suoi artigiani, su cui la famiglia siede la sera: un mobile da mettere in una stanza', true),
  kind('fitting', FITTING_WORDS, ['fitting'], false, 'camerino con la tenda delle botteghe di vestiti di questo mondo, come lo ha il suo tempo, in cui si provano i panni: un mobile da mettere contro un muro', true),
  kind('vending', VENDING_WORDS, ['vending'], false, 'distributore automatico di questo mondo, come lo ha il suo tempo, da cui si prende da mangiare e da bere: un mobile da mettere contro un muro', true),
];

/**
 * The kinds a room of a function must have when the library has them (T711): the Scenografo's rule of that function gets them from the kernel.
 * Only the table and the chairs, which no library had when the Scenografo chose: a bedroom it furnished with a cupboard alone stays so.
 */
export const ESSENTIAL_FURNITURE: Readonly<Partial<Record<RoomUse, readonly string[]>>> = {
  kitchen: ['table', 'chair'],
  living: ['table', 'chair', 'sofa'],
  'dining-hall': ['table', 'chair'],
  // The functions the plan gives since T727, which no Scenografo named before: the kernel's rule for them before a rule of «every room»;
  // the sofa of a living room (T727, a kind `used`: first in the rule, a living room of one bay holds one piece).
  bathroom: ['bath'],
  fitting: ['fitting'],
  vending: ['vending'],
};

/** A kind by its key. */
export const furnitureKind = (key: string): FurnitureKind | undefined => FURNITURE_KINDS.find((k) => k.key === key);

/** A piece of the library as the rules read it: its id and its name in the world's language. */
export interface FurniturePiece {
  id: string;
  name: string;
}

/** The text of a piece the words are read in: its id with spaces, its name, in lower case; never a part of a model (`part-*`). */
export const pieceText = (p: FurniturePiece): string => `${p.id.replace(/[-_]/g, ' ')} ${p.name}`.toLowerCase();

/** Whether a piece of the library is of a kind. */
export const isKind = (k: Pick<FurnitureKind, 'words'>, p: FurniturePiece): boolean => !p.id.startsWith('part-') && k.words.test(pieceText(p));

/**
 * The kinds a world wants (T711): the rooms of a home in every world, those of shops, taverns and storerooms in a world of complexes; and
 * (T727) those of a function the world uses (`used`, `usedFunctions`): the bath where its homes have bathrooms, the fitting booth where a shop
 * has fitting rooms.
 */
export function wantedFurniture(complexes: boolean, used?: ReadonlySet<RoomUse>): FurnitureKind[] {
  return FURNITURE_KINDS.filter((k) => (complexes || k.home) && (!k.used || (!!used && k.uses.some((u) => used.has(u)))));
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
