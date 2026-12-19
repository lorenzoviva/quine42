// The district (T730, C8 of the chain of docs/design/catena-delle-scale.md §§ 2.1, 3.2, 6.1, 6.3; ADR-0396): the layer 4 of the chain of
// the scales, between the nets of the world (`worldnet.ts`) and its places. It says three things, each a function of what lies above it
// (the map of the world, its nets) and of the seed, never of what is loaded:
//
// - how **dense the grid** of the streets of a town is: a datum of the environment its places are of, or of the quarter of their region
//   (`grid`: a street on `every` border, on one line of the lattice in two, `sparse`, or `none`: the borgo of a medieval world, which only
//   the highroad touches). The decision of the author (D2 A of T696): a street on every border where the environment is written for the
//   block the streets leave (ten tiles by ten), one in two for the other towns, none where it says so;
// - what each **place of a town** is (its role): a block of houses, a square, a park (a complex is a block of houses the kernel weaves:
//   `Kernel.askComplex` says it). A place of a town with a grid that no way touches is never inhabited: it stays open land, so that every
//   inhabited place of a town touches a street by construction;
// - where the **blocks** of more places are: a cell of two by two places between the lines of a sparse grid, drawn by the seed, never
//   across a border that carries a seat (a street, a rail, what runs under them). Who plans first no longer decides it.
//
// Pure. The kernel gives the environment of every place and the seats of its sides (`Kernel.districtAt`, `Kernel.placeRole`).

import { hash32 } from './rng';
import { NET_DENSITIES, sparseOffset, type NetDensity } from './worldnet';

/** What a place of a town is. `complex` is a block of houses the kernel weaves whole (its plan says it with its structure). */
export const PLACE_ROLES = ['block', 'square', 'park'] as const;
export type PlaceRole = (typeof PLACE_ROLES)[number];

/** The salts of the draws of the district. */
export const DISTRICT_SALTS = { role: 7301, block: 7302, massing: 7303 } as const;

/**
 * The shares of the places of a town with a grid that are a square and a park (the rest are blocks of houses), and of the cells of a
 * sparse grid that are a block of more places where the world weaves complexes (a cell in three is drawn: about half of them have a
 * line of the world across them, and are no block). Proposals, to be measured in the game.
 */
export const DISTRICT_SHARES = { square: 1 / 16, park: 1 / 12, block: 1 / 3 } as const;

/** The ways a square needs on its sides: a square at the end of one street is a yard. */
export const SQUARE_WAYS = 2;

/** The density an environment, or a quarter, says of its grid: one of the three, else it says none. */
export const readGrid = (raw: unknown): NetDensity | undefined => (typeof raw === 'string' && (NET_DENSITIES as readonly string[]).includes(raw) ? (raw as NetDensity) : undefined);

/** Why the `grid` of an environment or of a quarter is written badly (the validator's). */
export function gridErrors(at: string, raw: unknown): string[] {
  return raw === undefined || readGrid(raw) ? [] : [`${at}: grid, quanto è fitta la griglia delle vie: uno tra ${NET_DENSITIES.join(', ')}`];
}

/**
 * How dense the grid is where an environment stands: what the quarter of its region says, else what the environment says; one that says
 * nothing has a street on one line in two where it is a settlement (`settles`), none elsewhere.
 */
export function gridOf(o: { environment?: { grid?: unknown }; settles: boolean; quarter?: { grid?: unknown } }): NetDensity {
  return readGrid(o.quarter?.grid) ?? readGrid(o.environment?.grid) ?? (o.settles ? 'sparse' : 'none');
}

/**
 * What a place of a town is (the header): `ways`, how many of its four sides carry a way a body walks. Without a grid every place is
 * what its environment makes of it, as before the nets; so is the start of the world. With one, a place no way touches is open land (a
 * park), and of the others the seed draws the squares (where two ways at least meet) and the parks.
 */
export function drawnRole(seed: number, cx: number, cy: number, o: { density: NetDensity; ways: number; start?: boolean }): PlaceRole {
  if (o.density === 'none' || o.start) return 'block';
  if (o.ways <= 0) return 'park';
  const h = hash32(seed, cx, cy, DISTRICT_SALTS.role) / 4294967296;
  if (h < DISTRICT_SHARES.square) return o.ways >= SQUARE_WAYS ? 'square' : 'block';
  return h < DISTRICT_SHARES.square + DISTRICT_SHARES.park ? 'park' : 'block';
}

/**
 * The cell of two by two places a place is in, between the lines of the sparse grid of its world: its top-left place. The lines of the
 * lattice a sparse grid lays its streets on are one in two from the seed (`sparseOffset`), the same for the whole world: the cross inside
 * such a cell lies on the lines it leaves free.
 */
export function blockCell(seed: number, cx: number, cy: number): [number, number] {
  const ox = sparseOffset(seed, 1), oy = sparseOffset(seed, 0);
  return [cx - ((((cx - ox) % 2) + 2) % 2), cy - ((((cy - oy) % 2) + 2) % 2)];
}

/** Whether the seed draws a block of more places on a cell (by its top-left place): one in `1 / share`. */
export function blockDrawn(seed: number, bx: number, by: number, share: number = DISTRICT_SHARES.block): boolean {
  return hash32(seed, bx, by, DISTRICT_SALTS.block) / 4294967296 < share;
}
