// One scale for everything the lab sculpts, so that assets never look out of proportion: a tile of the
// game is TILE voxels a side, and every class of asset has a fixed box (in tiles) that all its members
// share — every tree the same maximum height and width, every person the same box.
//
// TILE comes from the resolution study on people (lab/scripts/resolution.ts): below ~24 voxels of height
// a face does not read; a person of ~28-30 voxels is 1.5 tiles tall at 20 voxels a tile. In the game
// (40 px a tile) that is 2 px per voxel.

import type { Vec3 } from './engine';

export const TILE = 20;

export interface AssetClass {
  id: string;
  name: string;
  /** Box in tiles: width (x), depth (y), height (z). */
  tiles: [number, number, number];
  /** The model must reach at least this share of the box height (all members look the same size). */
  minHeight?: number;
  /** The size a member of the class has if nobody says (ADR-0092): the class's box is the box of this size. */
  taglia: SizeTier;
  /** Animation the kernel makes from the model. */
  animation?: 'walk' | 'wind';
  hint: string;
}

export const CLASSES: AssetClass[] = [
  { id: 'pebble', taglia: 'tiny', name: 'sasso', tiles: [0.5, 0.5, 0.4], hint: 'a thing that fits in a hand or little more' },
  // The cover of a terrain (T545, ADR-0269): a tuft, a few stones, a low shrub, scattered by thousands; the box of the pebble, bent by the wind.
  { id: 'cover', taglia: 'tiny', name: 'copertura del terreno', tiles: [0.5, 0.5, 0.4], animation: 'wind', hint: 'a tuft, small stones, a low shrub, wheat: scattered by thousands over a terrain, few voxels' },
  // The arm of a line (T549, ADR-0280): half of a piece of rails, of a fence, of a hedge, of a pipe, from the middle of a tile (y = 0) to its
  // edge (the front, large y); the kernel turns one toward every neighbour of the same terrain, so they join in runs, curves and junctions.
  { id: 'arm', taglia: 'small', name: 'braccio di una linea', tiles: [1, 0.5, 1], hint: 'half a piece of a line laid tile by tile (rails, a fence, a hedge, a pipe), from the middle of a tile to its edge' },
  { id: 'rock', taglia: 'small', name: 'roccia o masso', tiles: [1, 1, 0.8], minHeight: 0.5, hint: 'takes one tile; wider than tall' },
  { id: 'bush', taglia: 'small', name: 'cespuglio o pianta bassa', tiles: [1, 1, 0.8], minHeight: 0.5, animation: 'wind', hint: 'takes one tile' },
  { id: 'tree', taglia: 'large', name: 'albero', tiles: [2, 2, 3], minHeight: 0.8, animation: 'wind', hint: 'the trunk takes the central tile, the crown juts over the neighbouring ones' },
  { id: 'object', taglia: 'tiny', name: 'oggetto piccolo', tiles: [0.6, 0.6, 0.6], hint: 'jar, bucket, lantern, sack' },
  { id: 'furniture', taglia: 'medium', name: 'mobile o contenitore', tiles: [1, 1, 1], hint: 'chest, barrel, bed, counter: one tile' },
  { id: 'person', taglia: 'medium', name: 'persona', tiles: [1, 0.75, 1.5], minHeight: 0.8, animation: 'walk', hint: 'standing, facing front; big head (chibi style)' },
  { id: 'animal', taglia: 'small', name: 'animale piccolo', tiles: [0.75, 1, 0.75], minHeight: 0.6, animation: 'walk', hint: 'cat, dog, fox, hen; the snout toward the front' },
  { id: 'beast', taglia: 'large', name: 'animale grande o mostro', tiles: [1.25, 2, 1.5], minHeight: 0.6, animation: 'walk', hint: 'wolf, horse, bear, troll' },
  { id: 'monument', taglia: 'medium', name: 'colonna, statua, portale', tiles: [1, 1, 3], minHeight: 0.6, hint: 'one tile at the base, tall' },
  // What nobody enters (T718, ADR-0377): the built landscape one walks round, never the house of a lot (that is a Medium structure).
  { id: 'building', taglia: 'medium', name: 'edificio piccolo', tiles: [2.5, 2.5, 2.5], minHeight: 0.6, hint: 'well, fountain, kiosk, oven: nobody enters it' },
  { id: 'structure', taglia: 'large', name: 'struttura grande', tiles: [5, 5, 4], minHeight: 0.5, hint: 'house with a courtyard, mill, tower, temple: a single model over several tiles, that one enters' },
  // The leaf of a door of the complexes (T725, ADR-0392): shut, filling its box across (x the opening's width, y its thickness, z its height);
  // the kernel brings it to every opening and turns it open. L the leaf (the building's colour), G glass, F its frame, K brass, R iron.
  { id: 'opening', taglia: 'medium', name: 'anta di una porta', tiles: [1, 0.2, 2], minHeight: 0.9, hint: 'a shut leaf filling its box' },
  { id: 'vessel', taglia: 'large', name: 'nave o barca', tiles: [2.5, 6, 4], minHeight: 0.3, hint: 'boat, ship, raft: the bow toward the front (large y), a hull under its waterline and a deck one walks on (see «Vessels»)' },
  // What carries people on rails (T770, ADR-0420): long enough for more than one, never past what its track leaves it (`RAILCAR_ROOM`). Its box is the
  // whole car, the bow toward the front; at Medium the cart of a mine.
  { id: 'railcar', taglia: 'large', name: 'carrozza su rotaia', tiles: [1.5, 3.5, 2], minHeight: 0.2, hint: 'what runs on rails: the bow toward the front (large y), a floor at the height of the platforms, a gate on each long side (see «Railcars»)' },
  // What goes by land (T833, ADR-0453): its box is its kind's (`LANDCRAFT`), never the class's scaled; this is the cart's, for who says no kind.
  { id: 'landcraft', taglia: 'large', name: 'mezzo di terra', tiles: [2, 4.5, 2], minHeight: 0.5, hint: 'what goes by land, in the box of its kind (a bicycle, a motorbike, a handcart, a cart, a carriage, a car, a van, a bus): the bow toward the front (large y), a place for who drives it (see «Land vehicles»)' },
];

/**
 * What a track leaves to a car, in tiles (T770, ADR-0420): `radius` the tightest curve of the nets (`NET_LIMITS.rail`), `half` from the middle of the
 * track to where a platform begins (`STRIPS`: a track of 2). The corners of a car on that curve are `hypot(radius + width / 2, length / 2)` from its
 * centre: the box of the class `railcar` at Large is the longest at its width that stays within `radius + half` (`railcarFits`). `low`: how tall one may be
 * under the ground (T851, ADR-0464): the vault of a gallery over its rails (`BORE_CLEAR` levels), the floor of another gallery a level over it.
 */
export const RAILCAR_ROOM = { radius: 6, half: 1, low: 1.25 } as const;

/** Whether a car of this width and length (tiles) stays within its track on the tightest curve, clear of the platforms on a straight (T770). */
export const railcarFits = (width: number, length: number): boolean =>
  width > 0 && length > 0 && width / 2 < RAILCAR_ROOM.half && Math.hypot(RAILCAR_ROOM.radius + width / 2, length / 2) <= RAILCAR_ROOM.radius + RAILCAR_ROOM.half;

/** Whether a class is the railcars' (T770): what runs on rails, checked as a car people ride (`src/kernel/railcar.ts`). */
export const isRailcar = (c: Pick<AssetClass, 'id'> | undefined): boolean => c?.id === 'railcar';

/**
 * The boxes of the vessels in tiles (T440, `docs/design/acqua-spazio.md` § 1.6), size by size: long boxes, not the squares of D&D (a ship
 * is long and narrow): Medium the dinghy, Large the sailing boat, Huge the brig, Gargantuan the galleon. At `VESSEL_VPT` at every size,
 * as the structures (the galleon 96 × 256 × 144 voxels, inside `STRUCTURE_SIDE`). Measured on the bench with the wanderer beside
 * (`lab/scripts/banco-navi.ts`, `lab/banco/navi/`).
 */
export const VESSEL_TILES: Readonly<Record<SizeTier, [number, number, number]>> = {
  tiny: [0.5, 1.25, 0.5],
  small: [0.75, 1.75, 0.75],
  medium: [1, 2.5, 1],
  large: [2.5, 6, 4],
  huge: [4, 10, 6],
  gargantuan: [6, 16, 9],
};

/** Whether a class is the vessels' (T440): its box is `VESSEL_TILES` at `VESSEL_VPT`, its program has a waterline and the areas of a ship. */
export const isVessel = (c: Pick<AssetClass, 'id'> | undefined): boolean => c?.id === 'vessel';

/**
 * How who drives a land vehicle is on it (T833): `astride` of its saddle, the hands on its bar; `inside`, on a seat with the head under the roof (or the
 * sky); on the `bench` before its load, or its cabin; `afoot`, behind it with the hands on its handles.
 */
export type LandRide = 'astride' | 'inside' | 'bench' | 'afoot';

/**
 * The kinds of what goes by land (T833, ADR-0453) and the box of each, in tiles: across, along its bow, high. From the metre (a tile is about one, a person
 * 1.5 tall), not from the sizes of D&D: until then a car was a piece of furniture of one or two tiles, smaller than who drove it. A closed list, for a kind is a
 * measure and a way of sitting; which words of a world are which kind is its own to say (`world.settings → landcraft`).
 */
export const LANDCRAFT = {
  bicycle: { tiles: [1, 2, 1.5], ride: 'astride', hint: 'a bicycle, a velocipede, a tricycle' },
  motorbike: { tiles: [1, 2, 1.5], ride: 'astride', hint: 'a motorbike, a scooter, a moped' },
  handcart: { tiles: [1, 2.5, 1.25], ride: 'afoot', hint: 'a handcart, a barrow, a stall on two wheels: somebody walks behind it and pushes' },
  cart: { tiles: [2, 4.5, 2], ride: 'bench', hint: 'a cart, a wagon, a sledge: an open bed, the driver on a bench before it' },
  carriage: { tiles: [2, 5, 2.5], ride: 'bench', hint: 'a carriage, a stagecoach, a cab, a gig: the driver on the box, the cabin behind' },
  car: { tiles: [2, 4, 2], ride: 'inside', hint: 'a car, a taxi, a jeep, a rover, a tractor: the driver inside' },
  van: { tiles: [2.5, 6, 2.75], ride: 'inside', hint: 'a van, a lorry, an ambulance: the driver inside, the load behind' },
  bus: { tiles: [3, 8, 3], ride: 'inside', hint: 'a bus of a town or of the country: the driver inside, the seats behind' },
} as const satisfies Record<string, { tiles: readonly [number, number, number]; ride: LandRide; hint: string }>;
export type LandKind = keyof typeof LANDCRAFT;
export const LAND_KINDS = Object.keys(LANDCRAFT) as readonly LandKind[];
export const isLandKind = (v: unknown): v is LandKind => typeof v === 'string' && Object.hasOwn(LANDCRAFT, v);
/** The kind of a land vehicle nobody says one of: an open cart carries anything, in a world of any age. */
export const PLAIN_LAND: LandKind = 'cart';

/** Whether a class is the land vehicles' (T833): sculpted by the coachbuilder, checked as what one drives (`src/kernel/landcraft.ts`). */
export const isLandcraft = (c: Pick<AssetClass, 'id'> | undefined): boolean => c?.id === 'landcraft';

/** The class of the land vehicles in the box of a kind (T833): everything reads the box from the class. */
export const landcraftOf = (kind: LandKind = PLAIN_LAND): AssetClass => ({ ...CLASSES.find((c) => c.id === 'landcraft')!, tiles: [...LANDCRAFT[kind].tiles] });

/** The kind whose box a grid is (T833), for who has a program and not its kind (a card written by hand): undefined for a box of no kind. */
export const landKindOfBox = (box: readonly number[]): LandKind | undefined => LAND_KINDS.find((k) => LANDCRAFT[k].tiles.every((t, i) => Math.round(t * TILE) === box[i]));

// The sizes of D&D (ADR-0092), one scale for creatures and structures: the class gives the shape and the box
// of its usual size, the size scales it. A Medium creature takes one tile, a Large one 2 × 2, a Huge one 3 × 3, a
// Gargantuan one 4 × 4: the box of a class grows by the ratio of those spaces (a Medium structure is a house, larger
// than a Medium person, because its class is). Gargantuan is the largest; the two largest are rare in the world.

export type SizeTier = 'tiny' | 'small' | 'medium' | 'large' | 'huge' | 'gargantuan';

export interface SizeDef {
  id: SizeTier;
  name: string;
  /** Linear scale against Medium: the side of the space a creature of this size takes in D&D, in tiles. */
  scala: number;
}

export const SIZE_TIERS: SizeDef[] = [
  { id: 'tiny', name: 'Minuscola', scala: 0.5 },
  { id: 'small', name: 'Piccola', scala: 0.75 },
  { id: 'medium', name: 'Media', scala: 1 },
  { id: 'large', name: 'Grande', scala: 2 },
  { id: 'huge', name: 'Enorme', scala: 3 },
  { id: 'gargantuan', name: 'Gargantuesca', scala: 4 },
];

export const sizeOf = (id: string | undefined): SizeDef | undefined => SIZE_TIERS.find((t) => t.id === id);

/** The rare sizes (ADR-0092): one Huge thing per zone of the world, one Gargantuan per realm (4 × 4 zones). */
export const RARE_SIZES: SizeTier[] = ['huge', 'gargantuan'];

/** A size's place in the scale (0 Tiny … 5 Gargantuan). */
export const sizeRank = (t: SizeTier) => SIZE_TIERS.findIndex((x) => x.id === t);

/**
 * The side, in tiles, of the lot of a Gargantuan structure of before (T370, ADR-0206), and the least lot of a block: it stands on a lot of
 * 2 × 2 places (`src/kernel/block.ts`), 36 × 36 tiles, in the middle, with a ring of five or six tiles for the paths between the gates.
 * 25 tiles at 20 voxels a tile are the 500 voxels of the author's fort (`lab/mjx/models/handmade/forte-handmade.xml`), the reference of
 * the size (D53). Since T405 a new Gargantuan structure is the same 500 voxels at `STRUCTURE_VPT`, 31.25 tiles, on a lot of 32.
 */
export const GARGANTUAN_LOT = 25;

/**
 * The voxels per tile a structure that grows by rules is shown at (T405, D61 B2, ADR-0209): its box in voxels is the one it had at TILE
 * (100 at Large, 150 at Huge, 500 at Gargantuan: what the programs are written for, multiples of the plans at 1/5 and 1/10), its tiles are
 * that box at this density (6.25, 9.375, 31.25). At 20 the parts one lives in were at their least, a door as tall as a wanderer: at 16 the
 * same 30 voxels are 1.25 wanderers, a storey of 32 floor to floor 1.33, the step of the body (`stepOf`) 3 voxels, which the stairs of the seed take.
 * An entry that says its density (`vpt`) keeps it (the universes of before, ported to 20 by the migration 0.8 → 0.9).
 */
export const STRUCTURE_VPT = 16;

/** The voxels per tile of a vessel (T440): the structures' at every size, so a deck, a rail and a helm are the same voxels on a dinghy and on a galleon. */
export const VESSEL_VPT = STRUCTURE_VPT;

/**
 * The box in tiles of a class at a size by the scale of D&D alone (its own if none): the class's box scaled by the ratio of the spaces.
 * What was sculpted before the lot of more places (T370) was sculpted in it: an entry that says its density (`entryBox`), a handmade card.
 */
export function scaledTiles(c: AssetClass, taglia?: string): [number, number, number] {
  // A vessel's boxes are a table of their own (T440): long, not squares.
  if (isVessel(c)) return [...VESSEL_TILES[sizeOf(taglia)?.id ?? c.taglia]];
  // Nor does a land vehicle's scale (T833): its kind says how large it is.
  if (isLandcraft(c)) return [...c.tiles];
  const to = sizeOf(taglia), from = sizeOf(c.taglia)!;
  if (!to || to.id === from.id) return c.tiles;
  const k = to.scala / from.scala;
  return c.tiles.map((t) => Math.round(t * k * 4) / 4) as [number, number, number];
}

/**
 * The Medium structure from the metre (T700, T718, ADR-0377): the one-room house, 4 × 4 × 4 tiles at `STRUCTURE_VPT` (64 voxels a side), one
 * storey and its roof. The scale of D&D halves the Large for a Medium, 2.5 tiles at 20, where 9 tiles² of floor (`HABITABLE`) do not fit by
 * geometry: for the buildings under the Large the metre decides (a tile is about a metre, a person 1.5 tiles), so a Medium is a hut, a
 * cottage, a shop, the common house of a small lot, at the grain of the Large (the same door and storey in voxels). Inside walls of two voxels
 * it has 3.75 tiles a side, 14 tiles² of floor; it stands on the lots from 3 × 3 to 6 × 6 (`MEDIUM_OVERHANG` on the narrow ones).
 */
export const MEDIUM_TILES: Readonly<[number, number, number]> = [4, 4, 4];

/**
 * Whether a class at a size is the Medium structure from the metre (T718, ADR-0377): the class `structure` at Medium. Its box is
 * `MEDIUM_TILES` at `STRUCTURE_VPT`, not the scale of D&D; an entry that says its density (`vpt` 20, the migration 0.13 → 0.14) was sculpted
 * before and keeps the box of D&D (`entryBox`, `scaledTiles`). Sculpted in one box by the mason (it does not grow by rules).
 */
export const fromMetre = (c: Pick<AssetClass, 'id'>, taglia?: string): boolean => c.id === 'structure' && sizeOf(taglia)?.id === 'medium';

/**
 * How far a Medium structure may jut out of its lot on each side (T718): half a tile, into the ring of free ground every building of an
 * environment has around it, so the 4 tiles of a Medium stand on the lots of 3 (the huts of before, the houses of 3 × 4 of thalassa and aurora).
 */
export const MEDIUM_OVERHANG = 0.5;

/**
 * The box in tiles of a class at a size (its own if none): the scale of D&D (`scaledTiles`). A structure that grows by rules is the
 * exception (T405): its box in voxels at TILE (`structureVoxels`) at `STRUCTURE_VPT`, so it is larger than the scale's by TILE/16; and the
 * Medium structure (T718), the one-room house from the metre (`MEDIUM_TILES`).
 */
export function tilesOf(c: AssetClass, taglia?: string): [number, number, number] {
  if (fromMetre(c, taglia)) return [...MEDIUM_TILES];
  if (!growsByRules(c, taglia)) return scaledTiles(c, taglia);
  return structureVoxels(c, taglia).map((v) => v / STRUCTURE_VPT) as [number, number, number];
}

/**
 * The box in voxels of a structure that grows by rules (T405): the scale of D&D at TILE, a Gargantuan one the lot of more places at TILE
 * (`GARGANTUAN_LOT` × 20 = 500, `STRUCTURE_SIDE`, T370), its height the scale's. The same voxels it had before T405, shown larger.
 */
export function structureVoxels(c: AssetClass, taglia?: string): Vec3 {
  const scaled = scaledTiles(c, taglia);
  const area = c.id === 'structure' && sizeOf(taglia)?.id === 'gargantuan' ? [GARGANTUAN_LOT, GARGANTUAN_LOT] : [scaled[0], scaled[1]];
  return voxelsOf([...area, scaled[2]], TILE);
}

/** The largest side, in voxels, a model is run at: past it the model is written coarser (ADR-0049). */
export const MAX_SIDE = 120;

/** Voxels per tile for a box in tiles: the usual TILE, fewer for the boxes that would pass MAX_SIDE. */
export const densityOf = (tiles: [number, number, number]) => Math.min(TILE, Math.floor(MAX_SIDE / Math.max(...tiles)));

/**
 * The largest side, in voxels, a structure that grows by rules runs at (T338, ADR-0179): up to it a tile stays the same voxels at
 * every size (TILE before T405, `STRUCTURE_VPT` since), so a larger size is a larger area at the same scale, where more fits, and not the same building drawn bigger.
 * 500 since T370 (ADR-0206): the Gargantuan structure, 25 × 25 tiles on its lot of 2 × 2 places; 200 before.
 */
export const STRUCTURE_SIDE = 500;

/** The structures that grow by rules (ADR-0160): the class `structure` from Large up. Their parts keep their size in tiles. */
export const growsByRules = (c: AssetClass, taglia?: string): boolean => c.id === 'structure' && sizeRank(sizeOf(taglia)?.id ?? c.taglia) >= sizeRank('large');

/**
 * Whether what rests on the bottom of a model's grid is one body, joined by the ground it stands on (`groundJoins` of `analyse`, ADR-0206):
 * a structure that grows by rules (its parts on the ground), and a cover (T545, ADR-0269: stones, blades, ears scattered on the ground, each
 * its own). What floats is still a piece apart.
 */
export const groundJoined = (c: AssetClass, taglia?: string): boolean => growsByRules(c, taglia) || c.id === 'cover';

/**
 * Voxels per tile a class runs at, at a size: `densityOf`, but a structure that grows by rules is at `STRUCTURE_VPT` at every size up to
 * STRUCTURE_SIDE (ADR-0179; 20 before T405), and so the Medium structure from the metre (T718: the door and the storey of the Large in voxels).
 */
export function densityFor(c: AssetClass, taglia?: string): number {
  if (isVessel(c)) return VESSEL_VPT;
  // A land vehicle at the grain of who is in it (T833), whatever its kind: a bus is 160 voxels long.
  if (isLandcraft(c)) return TILE;
  if (fromMetre(c, taglia)) return STRUCTURE_VPT;
  const tiles = tilesOf(c, taglia);
  if (growsByRules(c, taglia)) return Math.min(STRUCTURE_VPT, Math.floor(STRUCTURE_SIDE / Math.max(...tiles)));
  return taglia ? densityOf(tiles) : TILE;
}

export const classOf = (id: string | undefined) => CLASSES.find((c) => c.id === id);

/** A box in tiles at a density, in voxels. */
export const voxelsOf = (tiles: readonly number[], vpt: number): Vec3 => tiles.map((t) => Math.max(4, Math.round(t * vpt))) as Vec3;

/**
 * The box of a class at a size at the density under MAX_SIDE (`densityOf`), as every class had it before ADR-0179: the handmade cards
 * keep it, their ceilings were measured there (ADR-0161).
 */
export function boxUnderMaxSide(c: AssetClass, taglia?: string): Vec3 {
  // The scale of D&D, as before the lot of more places (T370): the ceilings of the cards were measured there.
  const tiles = scaledTiles(c, taglia);
  return voxelsOf(tiles, taglia ? densityOf(tiles) : TILE);
}

/** The box of a class in voxels (at a size, if given: at the density that size runs at, `densityFor`). */
export function boxOf(c: AssetClass, taglia?: string): Vec3 {
  return voxelsOf(tilesOf(c, taglia), densityFor(c, taglia));
}

/**
 * The parts one lives in (T338, ADR-0179), their least measures in tiles: the same at every size. A small structure does not get
 * a smaller door, a lower storey or a narrower room: what does not fit is left out (a small fort is a tower, a small farm a house
 * with a lean-to). A person is 1 × 0.75 × 1.5 tiles and passes where the body (0.44 tiles) does; a room is the side of the largest
 * square of covered floor where one stands. Since T405 (ADR-0209) they are the voxels they were at 20 (a door 11 × 30, a storey 30, a
 * room 28, a lean-to 30 × 20) read at `STRUCTURE_VPT`: a door and a storey 1.875 tiles, 1.25 wanderers, where at 20 they were one.
 */
export const PARTS = {
  /** A door: as wide as a body passes, a quarter taller than a person (11 × 30 voxels at 16). */
  door: { width: 11 / 16, height: 30 / 16 },
  /** A storey: the clear height where one stands, floor to ceiling, a quarter more than a person. */
  storey: { clear: 30 / 16 },
  /** A room: the side of the largest square of covered floor where one stands. */
  room: { side: 28 / 16 },
  /** A lean-to (a roof on posts, open on the sides): one stands under it, and it is deep enough to keep something dry. */
  shelter: { clear: 30 / 16, depth: 20 / 16 },
} as const;

/**
 * The floor of a dwelling (T413, ADR-0213): a house, a farm, an inn that grows by rules gives the house the area of its size, not a hut in
 * a garden (T406: a body of 35-45 voxels in a lot of 100, one room a storey). In tiles², measured where the centre of a body stands on
 * covered floor and cut into rooms at the passages narrower than 0.4 tiles (`storeyFloors`, the bench's `stanzeDi`): at least `floor` on
 * the ground storey and on another storey, the ground storey in at least `groundRooms` rooms of `room` or more (the hall and a room; a room
 * of the Sculptor's least side, 28 voxels, has 1.56 tiles² of centres). Only the dwellings: a fort, a tower, a temple have other parts.
 */
export const DWELLING = { floor: 10, storeys: 2, groundRooms: 2, room: 1.5 } as const;

/**
 * The least habitable floor of a building one enters (T700, T717, ADR-0374): on the ground storey, reached on foot from the door, at least
 * `floor` tiles² of covered floor where a body walks (its centres widened by half a body), at least `side` tiles wide inside the walls (the
 * shorter side of that floor's box, on the rows and columns wider than a doorway): a 3 × 3 room (~9 m², since a tile is about a metre and a
 * person 1.5 tiles tall). Applies to every building one enters, dwelling or not (chapels, sheds, towers, storehouses); smaller than this is
 * built landscape (`building`, `monument`) that nobody enters.
 */
export const HABITABLE = { floor: 9, side: 3 } as const;

/**
 * The footprint of a dwelling of the class `building` (T572): a house of a lot under 5 tiles (the common house of the small lots, a cottage
 * the Cartographer asks), whose box is its lot's house. Its visible voxels at the ground take at least `long` of the box's side on their longer
 * side and `short` on the shorter (40 × 30 voxels of the 50 × 50 at 20 a tile, 2 × 1.5 tiles): under them it is drawn as a toy house in the
 * middle of its lot (neapolis's common house sculpted again by the regeneration `a1`, 28 × 22 voxels, 1.4 × 1.1 tiles on a lot of 4 × 4). The
 * dwellings of the structures have their floor instead (`DWELLING`); what is not a dwelling (a well, a fountain, a kiosk) is not measured.
 */
export const SMALL_DWELLING = { long: 0.8, short: 0.6 } as const;

/**
 * The words of a concept that say a dwelling (T413), Italian and English like `CLASS_WORDS` (the other languages are T239's), and those
 * that say it is something else even with a dwelling's word in it (a tower house, a fort with its lodgings): those win.
 */
const DWELLING_WORDS = {
  yes: [
    /\b(casa|case|casetta|casette|casupola|casale|casali|casolare|casolari|cascina|cascine|villa|ville|villetta|villette|villino|fattoria|fattorie|masseria|masserie|podere|poderi|baita|baite|chalet|capanna|capanne|dimora|dimore|abitazione|abitazioni|palazzina|palazzine|locanda|locande|osteria|osterie|taverna|taverne|ostello|rifugio|maniero|magione|residenza|saloon|ranch)\b/,
    /\b(house|houses|home|homes|cottage|cottages|villa|villas|farm|farms|farmhouse|farmstead|homestead|cabin|cabins|hut|huts|lodge|lodges|chalet|manor|mansion|dwelling|dwellings|residence|inn|inns|tavern|taverns|hostel|saloon|saloons|ranch|ranches)\b/,
  ],
  no: [
    /\b(fort[ei]|fortezza|fortino|castell[oi]|rocca|torre|torri|torrione|tempio|templi|santuario|chiesa|cappella|monastero|abbazia|convento|mulino|faro|caserma|bastione|mura|cittadella)\b/,
    /\b(forts?|fortress|castles?|keep|towers?|temples?|shrines?|church|chapel|monastery|abbey|convent|mill|lighthouse|barracks|bastion|citadel|walls)\b/,
  ],
};

/** Whether a structure's concept says a dwelling (T413): a word of a house and none of a fort, a tower, a temple. */
export function isDwelling(concept: string): boolean {
  const t = concept.toLowerCase();
  return DWELLING_WORDS.yes.some((re) => re.test(t)) && !DWELLING_WORDS.no.some((re) => re.test(t));
}

/**
 * The words of a concept that say a military fortification (T434), Italian and English like `DWELLING_WORDS`: only these structures wear
 * merlons and arrow slits (`part-battlements`, `part-slits`). A tower alone is not one (a lighthouse, a panoramic tower, a bell tower): a
 * watchtower is. A barracks only when it says it is fortified.
 */
const FORTIFIED_WORDS = [
  /\b(forte|forti|fortezza|fortezze|fortino|fortini|fortilizio|fortificat[oaie]|fortificazion[ei]|piazzaforte|roccaforte|castell[oi]|rocca|rocche|mastio|torrione|torrioni|bastione|bastioni|cittadella|ridotta|mura|cinta muraria|torre di (guardia|vedetta|avvistamento)|torri di (guardia|vedetta|avvistamento))\b/,
  /\b(forts?|fortress(es)?|fortified|fortifications?|castles?|citadels?|strongholds?|bastions?|keep|ramparts?|redoubts?|watchtowers?|guard ?towers?|city walls)\b/,
];

/** Whether a structure's concept says a military fortification (T434): a fort, a castle, a keep, a bastion, a watchtower, walls. */
export function isFortified(concept: string): boolean {
  const t = concept.toLowerCase();
  return FORTIFIED_WORDS.some((re) => re.test(t));
}

/** The least measures of the parts in voxels at a density (rounded up: never under the measure in tiles). */
export function partVoxels(vpt: number) {
  const v = (t: number) => Math.ceil(t * vpt - 1e-9);
  return {
    door: { width: v(PARTS.door.width), height: v(PARTS.door.height) },
    storey: { clear: v(PARTS.storey.clear) },
    room: { side: v(PARTS.room.side) },
    shelter: { clear: v(PARTS.shelter.clear), depth: v(PARTS.shelter.depth) },
  };
}

/**
 * The words of a name or a description that say a class, by language (T310b): the Forge's schema says the class itself, this is the
 * fallback for what does not say it. Italian and English (the words a model may slip into); the other languages are T239's. The order
 * decides: the first class whose words are there wins.
 */
const CLASS_WORDS: Record<'it' | 'en', Array<[string, RegExp]>> = {
  it: [
    ['animal', /\b(gatto|cane|volpe|gallina|coniglio|topo|corvo|gufo|anatra|slime)\b/],
    ['beast', /\b(lupo|cavallo|orso|cervo|troll|drago|bue|mucca|cinghiale|mostro)\b/],
    ['vessel', /\b(barca|barche|barchetta|nave|navi|scialuppa|scialuppe|veliero|velieri|galeone|galeoni|brigantino|brigantini|caravella|caravelle|vascello|vascelli|zattera|zattere|canoa|canoe|battello|battelli|gondola|gondole|peschereccio|goletta|feluca|chiatta)\b/],
    ['person', /^$/],
    ['pebble', /\b(sasso|ciottolo)\b/],
    ['rock', /(roccia|masso|pietr|rocce|macigno|sperone|scoglio)/],
    ['tree', /(albero|pino|quercia|betulla|salice|palma|abete|faggio|bosco|giungla)/],
    ['bush', /(cespuglio|felce|siepe|arbusto|fungo|fiore|ceppo|canneto)/],
    ['monument', /(colonna|statua|portale|porta|obelisco|totem|menhir)/],
    ['building', /(pozzo|fontana|capanna|casetta|torre|edicola|forno)/],
    ['object', /(vaso|secchio|lanterna|sacco|brocca|candela|libro)/],
  ],
  en: [
    ['animal', /\b(cat|dog|fox|hen|chicken|rabbit|mouse|rat|crow|owl|duck|slime)\b/],
    ['beast', /\b(wolf|horse|bear|deer|stag|troll|dragon|ox|cow|boar|monster)\b/],
    ['vessel', /\b(boats?|ships?|dinghy|dinghies|rowboats?|sailboats?|galleons?|brigs?|brigantines?|caravels?|sloops?|schooners?|rafts?|canoes?|barges?|gondolas?|longships?)\b/],
    ['person', /^$/],
    ['pebble', /\b(pebble|stone)\b/],
    ['rock', /\b(rocks?|boulders?|crag|outcrop|reef)\b/],
    ['tree', /\b(trees?|pine|oak|birch|willow|palm|fir|beech|woods?|jungle)\b/],
    ['bush', /\b(bush|fern|hedge|shrub|mushroom|flower|stump|reeds)\b/],
    ['monument', /\b(column|statue|portal|gate|obelisk|totem|menhir)\b/],
    ['building', /\b(well|fountain|hut|cottage|tower|shrine|oven|kiln)\b/],
    ['object', /\b(vase|jar|bucket|lantern|sack|jug|candle|book)\b/],
  ],
};

/** A guess from the name and description, for assets that do not say: the first class, in the order of the table, whose words (Italian or English) are there. */
export function guessClass(text: string, category?: string): AssetClass {
  const t = text.toLowerCase();
  const order = CLASS_WORDS.it.map(([id]) => id);
  for (const id of order) {
    if (id === 'person') {
      if (category === 'figure') return classOf('person')!;
      continue;
    }
    if ((['it', 'en'] as const).some((lang) => CLASS_WORDS[lang].find(([c]) => c === id)![1].test(t))) return classOf(id)!;
  }
  return classOf('furniture')!;
}

/**
 * The built landscape (T515): what stands where it was built in a place and nobody enters, a fountain, a well, a trough, a statue, a monument.
 * The head of its name says it (the articles and a few adjectives before it, as the Forge reads a building's name): «Fontana di Piazza della
 * Pesa» is a fountain, «la Torre della fontana» is not. Italian and English like `CLASS_WORDS` (the other languages are T239's). The small
 * ones one walks round are a `building` (its box 2.5 tiles, no storeys asked), the tall ones on one tile a `monument`.
 */
const LANDMARK_LEAD = String.raw`^(?:(?:la|il|lo|una|un|uno|le|i|gli|the|an?|old|vecchi[oa]|antic[oa]|piccol[oa]|grande|gran|nuov[oa]|small|big|great|little|new)\s+|l['’]\s*)*`;
const LANDMARK_WORDS: Array<['building' | 'monument', RegExp]> = [
  ['building', new RegExp(String.raw`${LANDMARK_LEAD}(fontana|fontane|fontanella|fontanelle|fontanile|fontanili|pozzo|pozzi|abbeveratoio|abbeveratoi|lavatoio|lavatoi|cisterna|cisterne|edicola|edicole|tabernacolo|chiosco|chioschi|gazebo|tempietto|fountains?|wells?|wellheads?|troughs?|cisterns?|wash-?houses?|kiosks?|gazebos?|bandstands?|wayside shrines?)\b`, 'i')],
  ['monument', new RegExp(String.raw`${LANDMARK_LEAD}(statua|statue|monumento|monumenti|obelisco|obelischi|colonna|colonne|stele|cippo|cippi|lapide|lapidi|meridiana|meridiane|menhir|totem|cenotafio|statues?|monuments?|obelisks?|columns?|pillars?|steles?|stelae|memorials?|cenotaphs?|sundials?|menhirs?|totems?)\b`, 'i')],
];

/** The class of the built landscape a name says (T515): `building` for a fountain or a well, `monument` for a statue; undefined for the rest. */
export function landmarkClassOf(name: string): 'building' | 'monument' | undefined {
  const t = name.trim();
  return LANDMARK_WORDS.find(([, re]) => re.test(t))?.[0];
}

/**
 * The class a thing of the world gets (T515): what its maker said, but never `structure`. A structure is a building one enters, with storeys
 * the Sculptor's checks want (`reachableStoreys`): the Cartographer's lots have them, a module of the Forge is a thing that stands on the
 * terrain («Buildings are environments»). A fountain the Narrator called a structure is the class its name says, else a small building; an
 * unknown or missing class the same, then the guess.
 */
export function thingClass(said: string | undefined, name: string, guess: () => AssetClass): AssetClass {
  const cls = classOf(said);
  if (cls && cls.id !== 'structure') return cls;
  const landmark = landmarkClassOf(name);
  if (landmark) return classOf(landmark)!;
  if (cls) return classOf('building')!;
  const guessed = guess();
  return guessed.id === 'structure' ? classOf('building')! : guessed;
}
