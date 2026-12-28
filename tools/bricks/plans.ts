// The plans of the seed's complexes (T723, C1 of the chain of docs/design/catena-delle-scale.md § 4; ADR-0386): the kinds of unit and the
// programs of the storeys of the three settings, written here once and by `seme.ts` into the modules of the structural sets, beside the
// massings and the typologies (`units`, `plans`, the `plan` of every typology; their programs in plans/<name>.xml). The kernel never imports
// this file: it reads the module (src/kernel/complexplan.ts).
//
// Two layers, two sheets the kernel prepares (a cell a bay; `A` the empty cell):
//
// - the **sheet of a storey** of a building: `U` a free room bay, `e` a bay where the door of a unit may stand from the stair (before the
//   front of a landing, on its flanks) or from the head of an outdoor stair, `T` a landing of the stair core; around them `S` the street (or
//   the lane around the lot), `O` the open ground where a door may stand (a yard, a garden, a portico) and above the ground the open air,
//   `X` a blind wall (another building, the flights of the stair). A program leaves on every free bay a letter of its entry: the bays of
//   one letter side by side are a unit of the kind the entry says for that letter;
// - the **sheet of a unit**: `U` its bays, `E` the bay behind its door, around them `O` the open (where a window may be), `S` the street,
//   `X` a blind wall, `N` the stair or the common part beside; a layer a storey of a whole house. A program leaves on every bay a letter of
//   its kind: the bays of one letter side by side on a storey are a room of that function.
//
// What must hold whatever the program is the kernel guarantees (one door a unit, the minimums of its kind, nobody enters through a
// bathroom); a program that does not hold at a few seeds leaves its place to the next of the pool, then to the kernel's rule.

import type { StoreyPlanSpec, TypologyPlan, UnitTypeSpec } from '../../src/kernel/complexplan';
import type { Setting } from './builders';

const UNIT = 'AUEOSXN';
const STOREY = 'AUeTSOX';

/** What is not of the unit (`~`), the same but the stair and the common part (`!`), and what is of the unit whatever it has become (`?`). */
const unions = (mine: string) => `<union symbol="~" values="AOSXN"/><union symbol="!" values="AOSX"/><union symbol="?" values="${mine}"/>`;

/** The word that a bathroom is there runs through the unit, by side: so the next try is made only where the one before found no place. */
const WORD = `<all><rule in="WU" out="WV"/><rule in="WE" out="We"/><rule in="VU" out="VV"/><rule in="VE" out="Ve"/><rule in="eU" out="eV"/></all>`;
/** The same word through a house: by side, and from a storey to the one above and under it (the layers of a rule are written from the top). */
const WORD_UP = `<all>
    <rule in="WU" out="WV"/><rule in="WE" out="We"/><rule in="VU" out="VV"/><rule in="VE" out="Ve"/><rule in="eU" out="eV"/>
    <rule in="W U" out="W V"/><rule in="U W" out="V W"/><rule in="V U" out="V V"/><rule in="U V" out="V V"/>
    <rule in="W E" out="W e"/><rule in="E W" out="e W"/><rule in="V E" out="V e"/><rule in="E V" out="e V"/><rule in="e U" out="e V"/><rule in="U e" out="V e"/>
  </all>`;

/**
 * A flat (T696's, as it was measured): one bathroom on a dead end of the unit, never at its door; one bedroom, with a wall onto the open if
 * it can; the kitchen beside the door and the door's bay the living room, or the door's bay the kitchen where no bay is left beside it; a
 * closet on a blind dead end; the rest bedrooms. Since T724 (the plan is woven, and a room of one bay is two tiles by two with its walls:
 * no bed stands in it, and little beside its doors) a flat with a bay to spare gives it to its bedroom first, then as a house does: the
 * living room a bay larger where it can, the other bedrooms of two bays (three letters, so two side by side are often two rooms), a bay
 * left alone a small one.
 */
const FLAT = `<sequence values="${UNIT}WVeKLDdbC" symmetry="(xy)">
  ${unions('UEVeWKLDdbC')}
  <one steps="1" in="*~*/~U?/*~*" out="***/*W*/***"/>
  ${WORD}
  <one steps="1" in="UU/U?" out="W*/**"/>
  ${WORD}
  <all in="U" out="V"/>
  <all in="E" out="e"/>
  <one steps="1"><rule in="VO" out="D*"/><rule in="V" out="D"/></one>
  <one steps="1" in="DV" out="DD"/>
  <one steps="1" in="eV" out="LK"/>
  <all in="e" out="K"/>
  <one steps="1" in="LV" out="LL"/>
  <one steps="1" in="*X*/XV?/*X*" out="***/*C*/***"/>
  <all><rule in="VV" out="dd"/><rule in="VV" out="bb"/></all>
  <all in="V" out="D"/>
</sequence>`;

/**
 * A whole house, a layer a storey: the flat's, with the word that runs from a storey to the other (one bathroom a house is enough) and the
 * bathroom never where the stair arrives (`!`: a dead end with no stair beside it); the kitchen and the living room at the street door,
 * the living room a bay larger where it can; the bedrooms wherever bays are left, mostly above, of two bays (the first of them too, since
 * T724: no bed stands in a bay alone; two letters more, so two side by side are often two rooms), a bay left alone a small one.
 */
const HOUSE = `<sequence values="${UNIT}WVeKLDdbC" symmetry="(xy)">
  ${unions('UEVeWKLDdbC')}
  <one steps="1" in="*!*/!U?/*!*" out="***/*W*/***"/>
  ${WORD_UP}
  <one steps="1" in="UU/U?" out="W*/**"/>
  ${WORD_UP}
  <one steps="1" in="*~*/~U?/*~*" out="***/*W*/***"/>
  ${WORD_UP}
  <all in="U" out="V"/>
  <all in="E" out="e"/>
  <one steps="1"><rule in="VO" out="D*"/><rule in="V" out="D"/></one>
  <one steps="1" in="DV" out="DD"/>
  <one steps="1" in="eV" out="LK"/>
  <all in="e" out="K"/>
  <one steps="1" in="LV" out="LL"/>
  <one steps="1" in="*X*/XV?/*X*" out="***/*C*/***"/>
  <all><rule in="VV" out="dd"/><rule in="VV" out="bb"/></all>
  <all in="V" out="D"/>
</sequence>`;

/** A room to let (the tavern of aurora, the hostel of neapolis, a hotel): the room, and a bathroom where the unit has a dead end to spare. */
const GUESTROOM = `<sequence values="${UNIT}WR" symmetry="(xy)">
  ${unions('UEWR')}
  <one steps="1" in="*~*/~U?/*~*" out="***/*W*/***"/>
  <all in="E" out="R"/>
  <all in="U" out="R"/>
</sequence>`;

/** A shop: the floor on the street, a back room on a blind dead end. */
const SHOP = `<sequence values="${UNIT}PM" symmetry="(xy)">
  ${unions('UEPM')}
  <one steps="1" in="*X*/XU?/*X*" out="***/*M*/***"/>
  <all in="E" out="P"/>
  <all in="U" out="P"/>
</sequence>`;

/** A clothes shop: the fitting rooms on a dead end (any bay but the door's where it has none), a storeroom on a blind one, the rest the floor with the tills. */
const CLOTHES = `<sequence values="${UNIT}PFMVe" symmetry="(xy)">
  ${unions('UEVePFM')}
  <one steps="1" in="*~*/~U?/*~*" out="***/*F*/***"/>
  <all><rule in="FU" out="FV"/><rule in="FE" out="Fe"/><rule in="VU" out="VV"/><rule in="VE" out="Ve"/><rule in="eU" out="eV"/></all>
  <one steps="1" in="U" out="F"/>
  <all in="U" out="V"/>
  <all in="E" out="e"/>
  <one steps="1" in="*X*/XV?/*X*" out="***/*M*/***"/>
  <all in="e" out="P"/>
  <all in="V" out="P"/>
</sequence>`;

/**
 * The public hall of a tavern, of a restaurant, of a hotel: the kitchen on a dead end away from the door and from the stair, a storeroom on
 * a blind one, the rest the hall where one sits (the stair, where the building has one, opens in it).
 */
const PUBLIC_HALL = `<sequence values="${UNIT}PKM" symmetry="(xy)">
  ${unions('UEPKM')}
  <one steps="1" in="*!*/!U?/*!*" out="***/*K*/***"/>
  <one steps="1" in="*X*/XU?/*X*" out="***/*M*/***"/>
  <all in="E" out="P"/>
  <all in="U" out="P"/>
</sequence>`;

/**
 * The marker that a kitchen is there runs through the unit, by side (the food court's, as `WORD` does for a bathroom): the next try is made
 * only where the one before found no place.
 */
const KITCHEN_WORD = `<all><rule in="KU" out="KV"/><rule in="KE" out="Ke"/><rule in="VU" out="VV"/><rule in="VE" out="Ve"/><rule in="eU" out="eV"/></all>`;

/**
 * The food court of a shopping centre (T742): the kitchen always, on a dead end that no common part touches if the unit has one, else on a
 * bay that no common part touches, else on any bay but the door's; a storeroom on a blind dead end; the rest the hall of the tables (the
 * door's bay one of them).
 */
const FOOD_COURT = `<sequence values="${UNIT}PKMVe" symmetry="(xy)">
  <union symbol="!" values="AOSX"/><union symbol="?" values="UEPKMVe"/><union symbol="$" values="AOSXUEPKMVe"/>
  <one steps="1" in="*!*/!U?/*!*" out="***/*K*/***"/>
  ${KITCHEN_WORD}
  <one steps="1" in="*$*/$U$/*$*" out="***/*K*/***"/>
  ${KITCHEN_WORD}
  <one steps="1" in="U" out="K"/>
  <all in="V" out="U"/>
  <all in="e" out="E"/>
  <one steps="1" in="*X*/XU?/*X*" out="***/*M*/***"/>
  <all in="E" out="P"/>
  <all in="U" out="P"/>
</sequence>`;

/**
 * The toilets of a shopping centre (T742): the door's bay the entrance, two bathrooms beside it (one where the unit has room for one only),
 * then the entrance and the bathrooms grow over what is left: every bathroom opens on the entrance, nobody enters through one.
 */
const TOILETS = `<sequence values="${UNIT}IWV" symmetry="(xy)">
  <all in="E" out="I"/>
  <one steps="1" in="IU" out="IW"/>
  <one steps="1" in="IU" out="IV"/>
  <all><rule in="IU" out="II"/><rule in="WU" out="WW"/><rule in="VU" out="VV"/></all>
</sequence>`;

/** One room, whatever the unit is: a garage, a storeroom, the common hall, the gallery, the place of the vending machines. */
const ONE_ROOM = `<sequence values="${UNIT}R" symmetry="(xy)">
  <all in="U" out="R"/>
  <all in="E" out="R"/>
</sequence>`;

/** The letters of the units a storey may be cut in, and the rules by which each grows a ring of bays a turn, all together (`rings`: that many turns and no more). */
const grow = (letters: string, from = 'U', rings?: number) => `<all${rings ? ` steps="${rings}"` : ''}>${[...letters].map((u) => `<rule in="${u}${from}" out="${u}${u}"/>`).join('')}</all>`;
const start = (letters: string) => [...letters].map((u) => `<one steps="1" in="e" out="${u}"/>`).join('\n  ');

/**
 * A storey of flats: a unit starts on every bay where its door may stand (the kernel marks as many as the part of the storey may hold units)
 * and they grow a ring of bays a turn, all together, until the part is taken; a part no door of the stair reaches is a unit of its own.
 */
const FLATS = `<sequence values="${STOREY}abcdfx" symmetry="(xy)">
  ${start('abcdf')}
  <all in="e" out="U"/>
  ${grow('abcdf')}
  <all in="U" out="x"/>
</sequence>`;

/**
 * A large storey with its gallery: a common corridor a bay wide from the stair to the far end of the storey (one path: a path is drawn
 * again as long as it finds a way), and along it the doors of the units; each takes its door and two bays more before the next one starts,
 * then they all grow a ring of bays a turn.
 */
const GALLERY = `<sequence values="${STOREY}gabcdfx" symmetry="(xy)">
  <union symbol="u" values="Ue"/>
  <all in="e" out="U"/>
  <path from="U" to="T" on="U" color="g" longest="True" inertia="True" steps="1"/>
  <all in="gU" out="ge"/>
  ${[...'abcdf'].map((l) => `<one steps="1" in="e" out="${l}"/><one steps="2" in="${l}u" out="${l}${l}"/>`).join('\n  ')}
  <all in="e" out="U"/>
  ${grow('abcdf')}
  <all in="U" out="x"/>
</sequence>`;

/**
 * The common hall of a ground storey: from every stair that has no street door of its own (`T` beside the street or the open ground is
 * served, `t`) the shortest way of bays to the street or to the hall of another stair, or to a yard where no street is; the stair it
 * reaches is served. A path is drawn again as long as it finds a way, so each stands in a loop with the rule that marks its stair served:
 * one hall a stair, or one for two where they meet.
 */
const HALL = `<all><rule in="TS" out="tS"/><rule in="TO" out="tO"/></all>
  <markov>
    <all in="Th" out="th"/>
    <path from="T" to="Sh" on="Ue" color="h" inertia="True"/>
  </markov>
  <markov>
    <all in="Th" out="th"/>
    <path from="T" to="Oh" on="Ue" color="h" inertia="True"/>
  </markov>`;

/** The rings of bays a home of a ground storey grows before another one starts on what is left (`GROUND`). */
const GROUND_RINGS = 3;

/** A home that opens on the street or on the yard: started on a bay still free beside one, grown its rings alone. */
const streetHome = (letter: string) => `<one steps="1"><rule in="US" out="${letter}S"/><rule in="UO" out="${letter}O"/></one>
  ${grow(letter, 'U', GROUND_RINGS)}`;

/**
 * The ground storey of a building of flats: the common hall, then the homes that open on the stair and on the hall (every bay beside the
 * hall may hold a door), grown a ring of bays a turn; what no such door reaches opens on the street or on the yard, a unit a part.
 * Since T724 (the plan is woven, and a ground storey with one way in from its stair was one home however large: 25 bays, a bedroom of 14)
 * the homes of the stair grow three rings and no more, then two homes more start on what is left, each on a bay beside the street or the
 * yard (the «bassi» of neapolis: their door is on the street) and grows its three rings; what is still free is taken by them all.
 */
const GROUND = `<sequence values="${STOREY}thabcdfx" symmetry="(xy)">
  ${HALL}
  <all in="hU" out="he"/>
  ${start('abc')}
  <all in="e" out="U"/>
  ${grow('abc', 'U', GROUND_RINGS)}
  ${streetHome('d')}
  ${streetHome('f')}
  ${grow('abcdf')}
  <all in="U" out="x"/>
</sequence>`;

/**
 * A ground storey of shops: the common hall, then the shops along the street, two bays of front each (three letters drawn, so two shops
 * side by side are often two), a bay of front left alone a shop of its own or the one beside it; they grow into the back a ring of bays a
 * turn; what has no street is a unit a part.
 */
const GROUND_SHOPS = `<sequence values="${STOREY}thsrpx" symmetry="(xy)">
  <union symbol="u" values="Ue"/>
  ${HALL}
  <all><rule in="SS/uu" out="**/ss"/><rule in="SS/uu" out="**/rr"/><rule in="SS/uu" out="**/pp"/></all>
  <all><rule in="S/u" out="*/s"/><rule in="S/u" out="*/r"/><rule in="S/u" out="*/p"/></all>
  ${grow('srp', 'u')}
  <all in="u" out="x"/>
</sequence>`;

/**
 * The covered gallery of a shopping centre (T742, the precincts of docs/design/catena-delle-scale.md § 4.7): the bay before the door of the
 * landing (the one in line with the landing and its flights, `e/T/X`), then the bays beside it across the line of the core, then straight on
 * to the facades on both sides; the other bays before the landing are free again. A common part from end to end of the storey.
 */
const GALLERY_LINE = `<one steps="1" in="e/T/X" out="g/T/X"/>
  <all in="Ug/*T" out="gg/**"/>
  <all in="ggU" out="ggg"/>
  <all in="e" out="U"/>`;

/** The shops along a gallery (T742): two bays of front on it each (three letters drawn), a bay left alone a shop of its own, grown into the back; what no shop reaches `x`. */
const GALLERY_SHOPS = `<all><rule in="gg/UU" out="**/ss"/><rule in="gg/UU" out="**/rr"/><rule in="gg/UU" out="**/pp"/></all>
  <all><rule in="g/U" out="*/s"/><rule in="g/U" out="*/r"/><rule in="g/U" out="*/p"/></all>
  ${grow('srp')}
  <all in="U" out="x"/>`;

/**
 * The ground storey of a shopping centre (T742): the gallery across it from end to end (its street door at an end, the stair's on it), then
 * on it the food court, two bays of front and three deep (as far as the storey goes), the toilets, two by two bays, and the shops along the
 * rest of it.
 */
const GALLERY_GROUND = `<sequence values="${STOREY}gfwsrpx" symmetry="(xy)">
  ${GALLERY_LINE}
  <one steps="1" in="gg/UU" out="**/ff"/>
  <all in="g/f/U" out="*/*/f"/>
  <all in="g/f/f/U" out="*/*/*/f"/>
  <one steps="1" in="gg/UU" out="**/ww"/>
  <all in="g/w/U" out="*/*/w"/>
  ${GALLERY_SHOPS}
</sequence>`;

/** A storey of a shopping centre above the ground (T742): the gallery from the landing across it from end to end, the shops along it. */
const GALLERY_UPPER = `<sequence values="${STOREY}gsrpx" symmetry="(xy)">
  ${GALLERY_LINE}
  ${GALLERY_SHOPS}
</sequence>`;

/**
 * The rooms inside a wall that encloses (T837), a bay deep between a tower and the next: first the one arms are kept in and the guards', then every two
 * bays that look on the court a room, a bay left alone its own or its neighbour's, what looks on none (behind a house of the court) one room to the
 * tower beside.
 */
const WALL_ROOMS = `<sequence values="${STOREY}agmx" symmetry="(xy)">
  <union symbol="u" values="Ue"/>
  <one steps="1" in="OO/uu" out="**/aa"/>
  <one steps="1" in="OO/uu" out="**/gg"/>
  <one steps="1" in="O/u" out="*/g"/>
  <all><rule in="OO/uu" out="**/aa"/><rule in="OO/uu" out="**/gg"/><rule in="OO/uu" out="**/mm"/><rule in="OO/uu" out="**/mm"/></all>
  ${grow('agm', 'u', 1)}
  <all><rule in="O/u" out="*/m"/></all>
  ${grow('agm', 'u', 1)}
  <all in="u" out="x"/>
</sequence>`;

/**
 * A storey of up to four rooms in order (T846, the great works the Council writes): the first starts where a door may stand (before the stair, on the
 * ground also beside the street or the court), then the second, so that a storey of four bays has both; the first takes the bays round it, the third
 * starts on what is left, and they grow together; what no door reaches is of the last.
 */
const ROOMS_IN_ORDER = `<sequence values="${STOREY}abcx" symmetry="(xy)">
  <union symbol="u" values="Ue"/>
  ${[...'ab'].map((l) => `<one steps="1"><rule in="e" out="${l}"/><rule in="S/u" out="*/${l}"/><rule in="O/u" out="*/${l}"/></one>`).join('\n  ')}
  ${grow('a', 'u', 1)}
  <one steps="1"><rule in="e" out="c"/><rule in="S/u" out="*/c"/><rule in="O/u" out="*/c"/></one>
  ${grow('abc', 'u')}
  <all in="u" out="x"/>
</sequence>`;

/** A storey that is one unit: a whole house, the public hall of a tavern. */
const WHOLE = `<sequence values="${STOREY}c" symmetry="(xy)">
  <all in="U" out="c"/>
  <all in="e" out="c"/>
</sequence>`;

/** The programs of the seed, by the name of their file in a module's `plans/`. */
export const PLAN_PROGRAMS: Readonly<Record<string, string>> = {
  appartamento: FLAT,
  casa: HOUSE,
  camera: GUESTROOM,
  bottega: SHOP,
  'negozio-vestiti': CLOTHES,
  sala: PUBLIC_HALL,
  locale: ONE_ROOM,
  'piano-appartamenti': FLATS,
  'piano-ballatoio': GALLERY,
  'piano-terra': GROUND,
  'piano-botteghe': GROUND_SHOPS,
  'piano-intero': WHOLE,
  'sala-ristoro': FOOD_COURT,
  bagni: TOILETS,
  'terra-galleria': GALLERY_GROUND,
  'piano-galleria': GALLERY_UPPER,
  'piano-mura': WALL_ROOMS,
  'piano-stanze': ROOMS_IN_ORDER,
};

const file = (name: keyof typeof PLAN_PROGRAMS & string) => `plans/${name}.xml`;

type Words = Record<Setting, string>;

/** A kind of unit of the seed in every setting, with what each world calls it. */
const unit = (id: string, name: Words, rest: Omit<UnitTypeSpec, 'id' | 'name'>): Record<Setting, UnitTypeSpec> => ({
  neapolis: { id, name: name.neapolis, ...rest },
  aurora: { id, name: name.aurora, ...rest },
  steampunk: { id, name: name.steampunk, ...rest },
});

/** The till of a shop by its door (T727, C5: the zones of the kinds of unit). */
const TILL = { zone: 'till', use: 'shop', at: 'door' } as const;

const DWELLING_LETTERS = { W: 'bathroom', K: 'kitchen', L: 'living', D: 'bedroom', d: 'bedroom', C: 'storeroom' } as const;
const DWELLING_NEEDS = { kitchen: 1, bathroom: 1, bedroom: 1 } as const;

/** The kinds of unit every setting has: the homes, the room to let, the shop, the garage, the storeroom, the common parts. */
const SHARED = {
  appartamento: unit('appartamento', { neapolis: 'un appartamento', aurora: 'un alloggio', steampunk: 'un appartamento' }, { unit: 'dwelling', program: file('appartamento'), letters: { ...DWELLING_LETTERS, b: 'bedroom' }, needs: DWELLING_NEEDS, bays: { min: 3 }, tags: ['flats'] }),
  casa: unit('casa', { neapolis: 'una casa su più piani', aurora: 'una casa', steampunk: 'una casa stretta su più piani' }, { unit: 'dwelling', program: file('casa'), letters: { ...DWELLING_LETTERS, b: 'bedroom' }, needs: DWELLING_NEEDS, bays: { min: 3 }, whole: true, tags: ['house'] }),
  camera: unit('camera', { neapolis: 'una camera dell’ostello', aurora: 'una camera della locanda', steampunk: 'una camera dell’albergo' }, { unit: 'lodging', program: file('camera'), letters: { R: 'hotel-room', W: 'bathroom' }, needs: { 'hotel-room': 1 }, tags: ['rooms'], zones: [{ zone: 'closet', use: 'hotel-room', at: 'back' }] }),
  bottega: unit('bottega', { neapolis: 'un negozio con la vetrina', aurora: 'una bottega col banco', steampunk: 'una bottega con la vetrina' }, { unit: 'shop', program: file('bottega'), letters: { P: 'shop', M: 'storeroom' }, needs: { shop: 1 }, tags: ['shop'], zones: [TILL] }),
  rimessa: unit('rimessa', { neapolis: 'un box auto', aurora: 'la rimessa del carro', steampunk: 'la rimessa della carrozza' }, { unit: 'garage', program: file('locale'), letters: { R: 'garage' }, needs: { garage: 1 }, bays: { max: 2 }, tags: ['garage'] }),
  ripostiglio: unit('ripostiglio', { neapolis: 'un ripostiglio', aurora: 'una legnaia', steampunk: 'un deposito' }, { unit: 'storage', program: file('locale'), letters: { R: 'storeroom' }, needs: { storeroom: 1 }, tags: ['storage'] }),
  androne: unit('androne', { neapolis: 'l’androne', aurora: 'l’andito', steampunk: 'l’androne' }, { unit: 'common', program: file('locale'), letters: { R: 'hall' }, tags: ['hall'] }),
  ballatoio: unit('ballatoio', { neapolis: 'il ballatoio', aurora: 'il ballatoio', steampunk: 'il ballatoio' }, { unit: 'common', program: file('locale'), letters: { R: 'hall' }, tags: ['gallery'] }),
};

const shared = (setting: Setting): UnitTypeSpec[] => Object.values(SHARED).map((u) => u[setting]);

/** The public hall of a setting: what one sits in, its kitchen, its storeroom. */
const publicHall = (id: string, name: string, room: 'tavern' | 'dining-hall' | 'saloon' | 'bar'): UnitTypeSpec => ({ id, name, unit: 'hall', program: file('sala'), letters: { P: room, K: 'kitchen', M: 'storeroom' }, needs: { [room]: 1 }, tags: ['public'], zones: [{ zone: 'till', use: room, at: 'door' }] });

/**
 * The kinds of unit of neapolis's shopping centre (T742, the precincts): the gallery, a common part of one room; the shops of the gallery and
 * its clothes shop with the fitting rooms (the seed's programs of the shop and of the clothes shop), the food court with its kitchen, the
 * toilets; all but the gallery open on it where they touch it (`opens`), before the street.
 */
const MALL: UnitTypeSpec[] = [
  { id: 'galleria', name: 'la galleria coperta del centro commerciale', unit: 'common', program: file('locale'), letters: { R: 'hall' }, tags: ['gallery', 'mall'] },
  { id: 'negozio-galleria', name: 'un negozio della galleria', unit: 'shop', program: file('bottega'), letters: { P: 'shop', M: 'storeroom' }, needs: { shop: 1 }, tags: ['shop', 'mall'], zones: [TILL], opens: 'common' },
  { id: 'negozio-vestiti-galleria', name: 'un negozio di abbigliamento della galleria', unit: 'shop', program: file('negozio-vestiti'), letters: { P: 'shop', F: 'fitting', M: 'storeroom' }, needs: { shop: 1, fitting: 1 }, bays: { min: 2 }, tags: ['shop', 'clothes', 'mall'], zones: [TILL], opens: 'common' },
  { id: 'sala-ristoro', name: 'la sala ristoro coi tavoli e la cucina', unit: 'hall', program: file('sala-ristoro'), letters: { P: 'dining-hall', K: 'kitchen', M: 'storeroom' }, needs: { 'dining-hall': 1, kitchen: 1 }, bays: { min: 3 }, tags: ['public', 'mall'], zones: [{ zone: 'till', use: 'dining-hall', at: 'door' }], opens: 'common' },
  { id: 'bagni', name: 'i bagni del centro commerciale', unit: 'shop', program: file('bagni'), letters: { I: 'entrance', W: 'bathroom', V: 'bathroom' }, needs: { entrance: 1, bathroom: 1 }, bays: { min: 2, max: 4 }, tags: ['toilets', 'mall'], opens: 'common' },
];

/**
 * The kinds of unit of aurora's castle (T837): what stands in its walls, in its keep and round its court. The room of each is what it is for: where arms
 * are kept, where the guards sleep, where one prays; the great hall and the guards' with their kitchen.
 */
const CASTLE_UNITS: UnitTypeSpec[] = [
  { id: 'armeria', name: 'l’armeria', unit: 'hall', program: file('locale'), letters: { R: 'armoury' }, needs: { armoury: 1 }, tags: ['castle', 'arms'] },
  { id: 'camerata', name: 'il dormitorio delle guardie', unit: 'hall', program: file('locale'), letters: { R: 'dormitory' }, needs: { dormitory: 1 }, tags: ['castle', 'guards'] },
  { id: 'magazzino', name: 'un magazzino delle mura', unit: 'storage', program: file('locale'), letters: { R: 'storeroom' }, needs: { storeroom: 1 }, tags: ['castle', 'storage'] },
  { id: 'cappella', name: 'la cappella', unit: 'hall', program: file('locale'), letters: { R: 'worship' }, needs: { worship: 1 }, tags: ['castle', 'chapel'] },
  { id: 'sala-guardie', name: 'la sala delle guardie con la cucina', unit: 'hall', program: file('sala-ristoro'), letters: { P: 'dining-hall', K: 'kitchen', M: 'storeroom' }, needs: { 'dining-hall': 1, kitchen: 1 }, bays: { min: 3 }, tags: ['castle', 'guards'], zones: [] },
  { id: 'sala-grande', name: 'la sala grande', unit: 'hall', program: file('locale'), letters: { R: 'great-hall' }, needs: { 'great-hall': 1 }, tags: ['castle', 'hall'], zones: [] },
];

/**
 * The kinds of unit of every setting (the author's of 6/12: on the ground of neapolis the garages, the shops with their windows, the vending
 * machines; a clothes shop with its fitting rooms; in aurora the shop with its counter, the cart shed; in the steampunk the workshop).
 */
export const UNITS: Record<Setting, UnitTypeSpec[]> = {
  neapolis: [
    ...shared('neapolis'),
    { id: 'negozio-vestiti', name: 'un negozio di vestiti', unit: 'shop', program: file('negozio-vestiti'), letters: { P: 'shop', F: 'fitting', M: 'storeroom' }, needs: { shop: 1, fitting: 1 }, bays: { min: 2 }, tags: ['shop', 'clothes'], zones: [TILL] },
    { id: 'distributori', name: 'lo spazio dei distributori automatici', unit: 'shop', program: file('locale'), letters: { R: 'vending' }, needs: { vending: 1 }, bays: { max: 2 }, tags: ['shop', 'vending'] },
    publicHall('trattoria', 'una trattoria', 'dining-hall'),
    ...MALL,
  ],
  aurora: [...shared('aurora'), publicHall('taverna', 'la sala della taverna', 'tavern'), ...CASTLE_UNITS],
  steampunk: [
    ...shared('steampunk'),
    { id: 'officina', name: 'un’officina', unit: 'shop', program: file('bottega'), letters: { P: 'shop', M: 'storeroom' }, needs: { shop: 1 }, tags: ['shop', 'workshop'], zones: [TILL] },
    publicHall('sala', 'la sala dell’albergo', 'tavern'),
  ],
};

const flats = { a: 'appartamento', b: 'appartamento', c: 'appartamento', d: 'appartamento', f: 'appartamento', x: 'appartamento' };
const rooms = { a: 'camera', b: 'camera', c: 'camera', d: 'camera', f: 'camera', x: 'camera' };
const shops = (pool: string | Record<string, number>) => ({ s: pool, r: pool, p: pool });
/** The shops of a gallery (T742): most with the counter, some of clothes with the fitting rooms. */
const MALL_SHOPS = { 'negozio-galleria': 0.7, 'negozio-vestiti-galleria': 0.3 };

/**
 * The programs the great works of the Council lay their rooms with (T846), in every setting: a storey of rooms in order, the rooms inside a wall that
 * encloses. A work names their files with its own rooms (src/kernel/workgenesis.ts); as they are here, storerooms, no building of a town wears them.
 */
const WORK_PLANS: StoreyPlanSpec[] = [
  { name: 'stanze', concept: 'un piano di stanze in fila', program: file('piano-stanze'), letters: { a: 'ripostiglio', b: 'ripostiglio', c: 'ripostiglio', x: 'ripostiglio' } },
  { name: 'recinto', concept: 'le stanze dentro un muro che cinge', program: file('piano-mura'), letters: { a: 'ripostiglio', g: 'ripostiglio', m: 'ripostiglio', x: 'ripostiglio' } },
];

/**
 * The programs of the storeys of every setting: neapolis lives by storeys, its «bassi» and its shops on the ground, a gallery on its large
 * storeys; the houses of aurora and the narrow houses of the steampunk are whole, the shop under them; the inns have their hall on the
 * ground and their rooms along a gallery above.
 */
export const PLANS: Record<Setting, StoreyPlanSpec[]> = {
  neapolis: [
    { name: 'terra-palazzo', concept: 'il pian terreno di un palazzo, con l’androne e i bassi', program: file('piano-terra'), letters: { h: 'androne', ...flats }, split: [6, 9], small: { rimessa: 0.6, ripostiglio: 0.4 } },
    { name: 'terra-botteghe', concept: 'un pian terreno di negozi', program: file('piano-botteghe'), letters: { h: 'androne', ...shops({ bottega: 0.6, 'negozio-vestiti': 0.3, distributori: 0.1 }), x: 'appartamento' }, small: { rimessa: 0.4, distributori: 0.3, ripostiglio: 0.3 } },
    { name: 'terra-trattoria', concept: 'il pian terreno di una trattoria', program: file('piano-intero'), letters: { c: 'trattoria' } },
    { name: 'piano-appartamenti', concept: 'un piano di appartamenti', program: file('piano-appartamenti'), letters: flats, split: [6, 9], small: { ripostiglio: 1 } },
    { name: 'piano-ballatoio', concept: 'un piano di appartamenti lungo un ballatoio', program: file('piano-ballatoio'), letters: { g: 'ballatoio', ...flats }, bays: { min: 12 }, small: { ripostiglio: 1 } },
    { name: 'villetta', concept: 'i piani di una villetta', program: file('piano-intero'), letters: { c: 'casa' }, small: { rimessa: 0.6, ripostiglio: 0.4 } },
    ...WORK_PLANS,
    // The shopping centre (T742): only on a storey as large as its building's (the gallery from end to end wants it).
    { name: 'terra-galleria', concept: 'il pian terreno di un centro commerciale, con la galleria', program: file('terra-galleria'), letters: { g: 'galleria', f: 'sala-ristoro', w: 'bagni', ...shops(MALL_SHOPS), x: 'negozio-galleria' }, bays: { min: 60 }, small: { 'negozio-galleria': 1 } },
    { name: 'piano-galleria', concept: 'un piano di negozi lungo la galleria', program: file('piano-galleria'), letters: { g: 'galleria', ...shops(MALL_SHOPS), x: 'negozio-galleria' }, bays: { min: 60 }, small: { 'negozio-galleria': 1 } },
  ],
  aurora: [
    { name: 'casa', concept: 'i piani di una casa', program: file('piano-intero'), letters: { c: 'casa' }, small: { rimessa: 0.25, ripostiglio: 0.75 } },
    { name: 'terra-locanda', concept: 'il pian terreno di una locanda', program: file('piano-intero'), letters: { c: 'taverna' } },
    { name: 'piano-locanda', concept: 'le camere di una locanda lungo il ballatoio', program: file('piano-ballatoio'), letters: { g: 'ballatoio', ...rooms }, bays: { min: 6 } },
    { name: 'piano-camere', concept: 'le camere di una locanda', program: file('piano-appartamenti'), letters: rooms },
    // The castle (T837).
    { name: 'mura', concept: 'le stanze dentro le mura', program: file('piano-mura'), letters: { a: 'armeria', g: 'camerata', m: 'magazzino', x: 'magazzino' } },
    { name: 'piano-guardie', concept: 'un piano delle guardie', program: file('piano-intero'), letters: { c: 'camerata' } },
    { name: 'terra-armeria', concept: 'un pian terreno d’armi', program: file('piano-intero'), letters: { c: 'armeria' } },
    { name: 'terra-guardie', concept: 'il pian terreno del mastio, con la cucina', program: file('piano-intero'), letters: { c: 'sala-guardie' } },
    { name: 'piano-sala', concept: 'il piano della sala grande', program: file('piano-intero'), letters: { c: 'sala-grande' } },
    { name: 'piano-cappella', concept: 'il piano della cappella e delle guardie', program: file('piano-appartamenti'), letters: { a: 'cappella', b: 'camerata', c: 'camerata', d: 'camerata', f: 'camerata', x: 'camerata' }, split: [4] },
    { name: 'piano-signore', concept: 'le stanze del signore del castello', program: file('piano-intero'), letters: { c: 'appartamento' } },
    { name: 'terra-sala', concept: 'la sala dei banchetti con la cucina', program: file('piano-intero'), letters: { c: 'sala-guardie' } },
    { name: 'terra-cappella', concept: 'la cappella del castello', program: file('piano-intero'), letters: { c: 'cappella' } },
    ...WORK_PLANS,
  ],
  steampunk: [
    { name: 'terra-botteghe', concept: 'un pian terreno di botteghe sotto le case', program: file('piano-botteghe'), letters: { h: 'androne', ...shops({ bottega: 0.75, officina: 0.25 }), x: 'casa' }, small: { rimessa: 0.35, ripostiglio: 0.65 } },
    { name: 'terra-officina', concept: 'il pian terreno di un’officina', program: file('piano-botteghe'), letters: { h: 'androne', ...shops('officina'), x: 'casa' }, small: { rimessa: 0.35, ripostiglio: 0.65 } },
    { name: 'casa', concept: 'i piani di una casa stretta', program: file('piano-intero'), letters: { c: 'casa' }, small: { ripostiglio: 1 } },
    { name: 'terra-palazzo', concept: 'il pian terreno di un palazzo, con l’androne', program: file('piano-terra'), letters: { h: 'androne', ...flats }, split: [6, 9], small: { rimessa: 0.35, ripostiglio: 0.65 } },
    { name: 'piano-appartamenti', concept: 'un piano di appartamenti', program: file('piano-appartamenti'), letters: flats, split: [6, 9], small: { ripostiglio: 1 } },
    { name: 'terra-albergo', concept: 'il pian terreno di un albergo', program: file('piano-intero'), letters: { c: 'sala' } },
    { name: 'piano-albergo', concept: 'le camere di un albergo lungo il ballatoio', program: file('piano-ballatoio'), letters: { g: 'ballatoio', ...rooms }, bays: { min: 6 } },
    { name: 'piano-camere', concept: 'le camere di un albergo', program: file('piano-appartamenti'), letters: rooms },
    ...WORK_PLANS,
  ],
};

const palazzo: TypologyPlan = { ground: 'terra-palazzo', upper: ['piano-ballatoio', 'piano-appartamenti'] };
const botteghe: TypologyPlan = { ground: 'terra-botteghe', upper: ['piano-ballatoio', 'piano-appartamenti'] };

/**
 * The programs of the storeys of every typology of the seed, by its id (the stations of the void keep the kernel's rule: their halls and
 * their modules are the station's).
 */
export const TYPOLOGY_PLANS: Record<Setting, Record<string, TypologyPlan>> = {
  neapolis: {
    'palazzina-ocra': botteghe,
    'palazzina-rosa': palazzo,
    'palazzina-gialla': { ground: 'terra-trattoria', upper: ['piano-ballatoio', 'piano-appartamenti'] },
    'palazzina-tufo': palazzo,
    'palazzina-mattoni': palazzo,
    'palazzina-travertino': botteghe,
    popolare: palazzo,
    stecca: palazzo,
    villetta: { ground: 'villetta', upper: 'villetta' },
    torre: { ground: 'terra-palazzo', upper: 'piano-appartamenti' },
    'centro-commerciale': { ground: 'terra-galleria', upper: 'piano-galleria' },
  },
  aurora: {
    'graticcio-bianco': { ground: 'casa', upper: 'casa' },
    'graticcio-ocra': { ground: 'casa', upper: 'casa' },
    pietra: { ground: 'casa', upper: 'casa' },
    'intonaco-rosa': { ground: 'terra-locanda', upper: ['piano-locanda', 'piano-camere'] },
    'castello-cortina': { ground: 'mura', upper: 'terra-armeria' },
    'castello-torre': { ground: 'mura', upper: 'terra-armeria' },
    'castello-mastio': { ground: 'terra-guardie', first: 'piano-sala', upper: 'piano-cappella', top: 'piano-signore' },
    'castello-sala': { ground: 'terra-sala', upper: 'piano-sala' },
    'castello-guardia': { ground: 'terra-armeria', upper: 'piano-guardie' },
    'castello-cappella': { ground: 'terra-cappella', upper: 'terra-cappella' },
  },
  steampunk: {
    'casa-mattoni': { ground: 'terra-botteghe', upper: 'casa' },
    'casa-intonaco': { ground: 'terra-botteghe', upper: 'casa' },
    officina: { ground: 'terra-officina', upper: 'casa' },
    'albergo-ghisa': { ground: 'terra-albergo', upper: ['piano-albergo', 'piano-camere'] },
    'torre-orologio': { ground: 'terra-palazzo', upper: 'piano-appartamenti' },
  },
};

/** The files of the programs a setting's entries use, by their path in the module. */
export function planFilesOf(setting: Setting): Record<string, string> {
  const out: Record<string, string> = {};
  for (const path of new Set([...UNITS[setting].map((u) => u.program), ...PLANS[setting].map((p) => p.program)])) {
    const name = path.slice('plans/'.length, -'.xml'.length);
    out[path] = PLAN_PROGRAMS[name];
  }
  return out;
}
