// What goes by land (T833, ADR-0453): a bicycle, a cart, a car. Until then the Council's were pieces of furniture, a tile or two long and with the front where a
// cupboard has its doors: who pressed the key ahead saw a bicycle go across its own wheels, a car was smaller than who drove it, and they stood through its roof.
// Vessels and railcars had a class, a box and a trade that knew their bow; the wheels did not. Here, pure:
//
// - the kinds of a world (`LANDCRAFT`, src/mj/classes.ts: the measure of each and how one is on it) by the words of its names: data of the seed's base module
//   `world.settings` (`Manifest.landcraft`), which a universe may write its own way; and the model a vehicle wears until the Sculptor gives it its own;
// - what the kernel reads of a land vehicle's form and refuses of it, as of a vessel's hull and of a railcar's floor: one sculpted across its box, one too short for
//   it, one that goes backwards, one with no place for who drives it, or where their head would go through the roof.

import seedManifest from '../../universe/modules/world.settings/manifest.json';
import type { PaletteEntry } from '../mj/engine';
import { LAND_KINDS, LANDCRAFT, type LandKind } from '../mj/classes';
import { colorTable, type VoxelGrid } from '../mj/mesh';
import { DRIVEN, seatsOf, type ModelSeat } from './seats';
import { HELM_REACH } from './vehicle';
import { headOfName, namesOne, tokensOf, type WordsByLanguage } from './wordlists';

// --- The kinds by their words ------------------------------------------------------------------------------------------------------

/** What a world says of a kind of land vehicle (`Manifest.landcraft`): the words a name of it begins with, the model that stands for it until it has its own. */
export interface LandKindSaid {
  words?: WordsByLanguage;
  model?: string;
}
export type LandcraftSaid = Readonly<Partial<Record<LandKind, LandKindSaid>>>;

/** What the bundled seed says, whatever universe is there. */
export const SEED_LANDCRAFT: LandcraftSaid = (seedManifest as unknown as { landcraft: LandcraftSaid }).landcraft;

/** The kind the name of a land vehicle says (T833: «Bicicletta da città sul cavalletto», «Vecchio carro del fieno»), by its first words; undefined where it says none. */
export function landKindIn(name: unknown, said: LandcraftSaid = SEED_LANDCRAFT): LandKind | undefined {
  if (typeof name !== 'string') return undefined;
  const head = tokensOf(headOfName(name));
  return LAND_KINDS.find((k) => ((words) => !!words && namesOne(head, words))(said[k]?.words));
}

/** The class's own generic, an open cart: what stands for a kind whose stand-in is not there. */
export const LANDCRAFT_GENERIC = 'landcraft';

/** The models that may stand for a land vehicle with none of its own (T833), the best first: the one its world says for its kind, the seed's of the kind, the cart. */
export const standInsOf = (kind: LandKind, said: LandcraftSaid = SEED_LANDCRAFT): string[] =>
  [...new Set([said[kind]?.model, SEED_LANDCRAFT[kind]?.model, LANDCRAFT_GENERIC])].filter((id): id is string => !!id);

/** The generics of the seed for the kinds (T833): shared by every vehicle without a model of its own, never sculpted again. */
export const LANDCRAFT_GENERICS: readonly string[] = [...new Set([LANDCRAFT_GENERIC, ...LAND_KINDS.flatMap((k) => SEED_LANDCRAFT[k]?.model ?? [])])];

// --- What a land vehicle's form is, and why it is not one ----------------------------------------------------------------------------

/**
 * The least of a land vehicle (T833): the share of its box it fills along its bow and across it (one rides astride of what is narrow), so that what the world
 * parks, stops and shows is as large as its kind; the height free over the seat of who drives (`head`, a person seated: tiles) and before it (`knees`); how high that
 * seat is at the most (`high`: over it is a roof); how far before it the controls are at the least (`ahead`).
 */
export const LANDCRAFT_LEAST = { long: 0.85, wide: { astride: 0.35, inside: 0.75, bench: 0.75, afoot: 0.6 }, head: 1.15, knees: 0.4, high: 1.5, ahead: 0.1 } as const;

/** What a land vehicle's form measures (T833), in voxels of its grid. */
export interface LandcraftMeasure {
  /** How far it goes across its box (x) and along it (y), and the shares of the box that is. */
  width: number;
  length: number;
  across: number;
  along: number;
  /** The place of who drives it, as the kernel reads it: what its letters say, never what its shape would. */
  driver?: ModelSeat;
  /** How many places it has for who goes with them. */
  seats: number;
  /** How much is free over the driver's seat, up to what is over their head; undefined under the sky. */
  head?: number;
  /** The share of the room for the knees of who drives that something is in. */
  knees: number;
  /** The middle of its controls (the letters `area="helm"`): where along the bow and how far from the driver. */
  helm?: { x: number; y: number; from: number };
}

/** The columns around a point of the grid, within some voxels of it across and between two distances along the bow. */
function* around(g: VoxelGrid, x: number, y: number, side: number, from: number, to: number): Generator<number> {
  for (let vy = Math.max(0, Math.floor(y + from)); vy <= Math.min(g.Y - 1, Math.ceil(y + to) - 1); vy++)
    for (let vx = Math.max(0, Math.floor(x - side)); vx <= Math.min(g.X - 1, Math.ceil(x + side) - 1); vx++) yield vx + vy * g.X;
}

/** What a land vehicle's grid is (T833): how it lies in its box, the place of who drives it, the room there, where its controls are. */
export function measureLandcraft(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, kind: LandKind): LandcraftMeasure {
  const { X, Y, Z } = g, XY = X * Y;
  const colors = colorTable(g.alphabet, palette);
  const wheel = g.alphabet.map((ch) => palette[ch]?.area === 'helm');
  let x0 = X, x1 = -1, y0 = Y, y1 = -1, hx = 0, hy = 0, n = 0;
  for (let i = 0; i < g.cells.length; i++) {
    if (!colors[g.cells[i]]) continue;
    const x = i % X, y = Math.floor(i / X) % Y;
    (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
    if (wheel[g.cells[i]]) (hx += x + 0.5), (hy += y + 0.5), n++;
  }
  const width = Math.max(0, x1 - x0 + 1), length = Math.max(0, y1 - y0 + 1);
  const afoot = LANDCRAFT[kind].ride === 'afoot';
  const places = seatsOf(g, palette, vpt, 0, { vehicle: true, declared: true, ...(afoot ? { afoot: true } : {}) });
  const driver = places.find((s) => DRIVEN.has(s.posture));
  const solid = (i: number, z: number) => z >= 0 && z < Z && !!colors[g.cells[i + z * XY]];
  let head: number | undefined, knees = 0;
  if (driver) {
    const { x, y, z } = driver, side = 0.25 * vpt;
    // The body over the seat, from the chest up: what is lower is the seat's own back and the wheel before it.
    for (const i of around(g, x, y, side, -0.1 * vpt, 0.25 * vpt))
      for (let k = Math.floor(z + 0.45 * vpt); k < Z; k++)
        if (solid(i, k)) {
          head = Math.min(head ?? Infinity, k - z);
          break;
        }
    // The knees of who sits, on the seat's own height: astride they are at its sides, afoot under one.
    if (driver.posture === 'drive' && !afoot) {
      let all = 0, full = 0;
      for (const i of around(g, x, y, 0.2 * vpt, 0.2 * vpt, LANDCRAFT_LEAST.knees * vpt)) for (let k = Math.round(z); k < z + 0.2 * vpt; k++) all++, (full += solid(i, k) ? 1 : 0);
      knees = all ? full / all : 0;
    }
  }
  const helm = n ? { x: hx / n, y: hy / n, from: driver ? Math.hypot(hx / n - driver.x, hy / n - driver.y) : Infinity } : undefined;
  return { width, length, across: width / X, along: length / Y, ...(driver ? { driver } : {}), seats: places.filter((s) => s.posture === 'sit').length, ...(head !== undefined ? { head } : {}), knees, ...(helm ? { helm } : {}) };
}

/** Why a land vehicle's form is not one (T833), in the words the Sculptor reads; empty if it is. */
export function landcraftErrors(m: LandcraftMeasure, vpt: number, kind: LandKind, box: readonly number[]): string[] {
  const { ride } = LANDCRAFT[kind], L = LANDCRAFT_LEAST;
  const [X, Y] = box;
  if (m.width > m.length) return [`mezzo di terra: sta di traverso, lungo ${m.width} voxel da un lato all'altro (x) e ${m.length} dalla poppa alla prua (y): girato di un quarto, il muso va verso y grande e le ruote girano lungo y`];
  const out: string[] = [];
  if (m.along < L.long) out.push(`mezzo di terra: è corto, lungo ${m.length} voxel sui ${Y} della scatola (servono ≥ ${Math.ceil(L.long * Y)}): la scatola è la misura vera di ciò che è, riempila da y=0 a y=${Y - 1}`);
  if (m.across < L.wide[ride]) out.push(`mezzo di terra: è stretto, largo ${m.width} voxel sui ${X} della scatola (servono ≥ ${Math.ceil(L.wide[ride] * X)})`);
  if (ride === 'afoot') {
    if (!m.helm) return [...out, `mezzo di terra: senza stanghe da impugnare: dai area="helm" alla lettera delle loro punte, a y piccolo, dove le stringe chi lo spinge`];
    if (m.helm.y > Y / 2) out.push(`mezzo di terra: le stanghe (area="helm") stanno davanti: chi lo spinge cammina dietro, a y piccolo, e guarda verso y grande`);
    return out;
  }
  const letter = ride === 'astride' ? 'saddle' : 'driver', seat = ride === 'astride' ? 'la sella' : ride === 'bench' ? 'la panca di chi guida' : 'il sedile di chi guida';
  if (!m.driver) return [...out, `mezzo di terra: senza posto di guida: ${seat} è una faccia piana libera sopra, con una lettera sua e area="${letter}"`];
  const { z, y } = m.driver;
  if (z > L.high * vpt) out.push(`mezzo di terra: il posto di guida è alto ${z} voxel, in cima al mezzo (al più ${Math.floor(L.high * vpt)}): ci si sta ${ride === 'inside' ? 'dentro, sotto il tetto' : 'seduti, non sul tetto'}`);
  if (m.head !== undefined && m.head < L.head * vpt) out.push(`mezzo di terra: chi guida batte la testa: ${m.head} voxel liberi sopra il sedile (servono ≥ ${Math.ceil(L.head * vpt)}, o il cielo): il sedile più basso o il tetto più alto`);
  if (m.knees > 0.3) out.push(`mezzo di terra: davanti al sedile di chi guida non stanno le gambe: lascia vuoti ${Math.ceil(L.knees * vpt)} voxel verso y grande, all'altezza del sedile`);
  if (!m.helm) out.push(`mezzo di terra: senza comandi: dai area="helm" alla lettera del ${ride === 'astride' ? 'manubrio' : ride === 'bench' ? 'appoggio delle redini (o delle leve)' : 'volante'}, davanti a chi guida`);
  else if (m.helm.y - y < L.ahead * vpt) out.push(`mezzo di terra: va all'indietro: i comandi (area="helm") stanno dietro a chi guida: il muso, i comandi e lo sguardo di chi guida verso y grande`);
  else if (m.helm.from > HELM_REACH * vpt) out.push(`mezzo di terra: i comandi (area="helm") sono a ${Math.round(m.helm.from)} voxel da chi guida: a portata di mano (al più ${Math.floor(HELM_REACH * vpt)})`);
  return out;
}
