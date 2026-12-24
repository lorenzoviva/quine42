// What the kernel reads of a railcar's form and checks of it (T770, ADR-0417), as it reads a vessel's hull (`src/mj/vessel.ts`): the class
// `railcar` is what runs on the rails of the nets, one car of a train or a car alone. A run of a line stops beside a platform a quarter of a
// tile high and opens its gates (ADR-0411, ADR-0412): the car must have a floor at that height one walks onto from either side, room on it for
// more than one, no air under it (a body on the ground beside would walk in under the floor), and its whole box along the track, because the
// next car is coupled at the box's end. The box itself fits the tightest curve and the platforms (`RAILCAR_ROOM`, classes.ts). Pure functions
// on a grid: the Sculptor's checks and the tests read the same.

import type { PaletteEntry } from '../mj/engine';
import { classOf, RAILCAR_ROOM, railcarFits, sizeOf, sizeRank, type AssetClass, type SizeTier } from '../mj/classes';
import { colorTable, type VoxelGrid } from '../mj/mesh';
import type { MjxClip } from '../mj/model';
import { BODY_R, stepOf, walkIn } from './forms';

/**
 * The least of a railcar people ride (T770), from the Large up: this share of its box along the track (the next car is coupled at its end);
 * a floor of this many tiles² where the middle of a body stands (six bodies), a person's height free over it, reached on foot from either
 * side; at most this share of that floor under a roof (seen from above, who rides under one is not seen); `edge`, how much of it may miss a
 * check (a floor a voxel wider than its frame, a lamp over a corner).
 */
export const RAILCAR_LEAST = { fill: 0.9, deck: 1.2, head: 1.5, roof: 0.35, edge: 0.05 } as const;

/**
 * The gap one steps over between a platform and the floor of a car that stands beside it, in tiles from its flank (T770; `Kernel.sillOf`): a car is
 * wide enough to leave no more (`railcarErrors`).
 */
export const SILL = 0.3;

/** Whether a railcar at a size carries the people of a line (T770): from the Large (its class's own) up; a smaller one is the cart of a mine. */
export const carriesLine = (cls: Pick<AssetClass, 'taglia'>, taglia?: string): boolean => sizeRank(sizeOf(taglia)?.id ?? cls.taglia) >= sizeRank('large');

/** The size of a car a line asks for (T770): its class's own. */
export const LINE_CAR_SIZE: SizeTier = classOf('railcar')!.taglia;

/** What a railcar's form measures (T770), in voxels of its grid. */
export interface RailcarMeasure {
  /** Twice the farthest it reaches from the middle of its box, across and along the track; and twice the least of its two flanks. */
  width: number;
  length: number;
  narrow: number;
  /** How much of its box along the track it fills, 0-1. */
  fill: number;
  /** The height of its floor: the one most of the columns a body stands on have. */
  floor: number;
  /** The columns of that floor the middle of a body stands on, reached on foot from the ground beside it, its gates open. */
  deck: number;
  /** Whether one walks straight onto it from the side of small x, and from that of large x. */
  sides: [boolean, boolean];
  /** The share of that floor with air under it, down to the rails. */
  hollow: number;
  /** The share of that floor with less than a person's height free over it, and the share with something over it at any height. */
  low: number;
  roofed: number;
  /** Whether its gates open (`open`) and never shut (no `close`): the kernel shuts them before it leaves. */
  stuck: boolean;
}

/** What a railcar's grid is (T770): the floor walked from the ground beside it (`walkIn`, the gates opened by its action `open`). */
export function measureRailcar(grid: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number, actions: readonly MjxClip[], seed: number): RailcarMeasure {
  const { X, Y, Z } = grid, XY = X * Y;
  const own = colorTable(grid.alphabet, palette);
  let left = 0, right = 0, hy = 0, y0 = Y, y1 = -1;
  for (let i = 0; i < grid.cells.length; i++) {
    if (!own[grid.cells[i]]) continue;
    const x = i % X, y = Math.floor(i / X) % Y;
    left = Math.max(left, X / 2 - x);
    right = Math.max(right, x + 1 - X / 2);
    hy = Math.max(hy, y + 1 - Y / 2, Y / 2 - y);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  const walk = walkIn(grid, palette, vpt, 0, actions, seed, { jumps: false });
  // Opened by the action: what stands in the way then.
  const colors = colorTable(walk.g.alphabet, palette);
  const solid = (i: number, z: number) => !!colors[walk.g.cells[i + z * XY]];
  const deck = new Map<number, number>();
  const heights = new Map<number, number>();
  for (const c of walk.celle) {
    if (c.z < 1 || deck.has(c.x + c.y * X)) continue;
    deck.set(c.x + c.y * X, c.z);
    heights.set(c.z, (heights.get(c.z) ?? 0) + 1);
  }
  const head = Math.ceil(RAILCAR_LEAST.head * vpt);
  let hollow = 0, low = 0, roofed = 0;
  for (const [i, z] of deck) {
    if (!solid(i, 0)) hollow++;
    let over = 0;
    for (let k = z; k < Z; k++)
      if (solid(i, k)) {
        over = k - z < head ? 1 : 2;
        break;
      }
    if (over === 1) low++;
    if (over) roofed++;
  }
  // Straight in from the ground on a side: the middle of a body goes from outside to where the whole of it is over the floor.
  const step = stepOf(vpt), inside = Math.ceil((BODY_R + 0.15) * vpt), out = Math.ceil(BODY_R * vpt);
  const lane = (y: number, side: 0 | 1): boolean => {
    let at = 0;
    for (let d = -out; d <= inside; d++) {
      const x = side ? X - 1 - d : d;
      let z = -1;
      for (let k = 0; k <= step && z < 0; k++) z = walk.reached(x, y, at + k) ? at + k : at - k >= 0 && walk.reached(x, y, at - k) ? at - k : -1;
      if (z < 0) return false;
      at = z;
    }
    return at > 0;
  };
  const any = (side: 0 | 1) => Array.from({ length: Y }, (_, y) => y).some((y) => lane(y, side));
  const floor = [...heights].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 0;
  const n = deck.size;
  return { width: 2 * Math.max(left, right), length: 2 * hy, narrow: 2 * Math.min(left, right), fill: y1 < 0 ? 0 : (y1 - y0 + 1) / Y, floor, deck: n, sides: [any(0), any(1)], hollow: n ? hollow / n : 0, low: n ? low / n : 0, roofed: n ? roofed / n : 0, stuck: actions.some((a) => a.name === 'open') && !actions.some((a) => a.name === 'close') };
}

/**
 * Why a railcar's form is not one (T770), in the words the Sculptor reads; empty if it is. `people`: whether it carries those of a line
 * (`carriesLine`); the cart of a mine only stays within its track.
 */
export function railcarErrors(m: RailcarMeasure, vpt: number, people = true): string[] {
  const out: string[] = [];
  if (!railcarFits(m.width / vpt, m.length / vpt)) out.push(`carrozza: è larga ${m.width} e lunga ${m.length} voxel attorno al mezzo della scatola: sulla curva più stretta gli spigoli escono dal binario (resta nella scatola)`);
  if (m.stuck) out.push("carrozza: i cancelletti si aprono (open) ma non si chiudono: serve anche l'azione close, che rimette la loro lettera");
  if (!people) return out;
  const step = stepOf(vpt), least = Math.ceil(RAILCAR_LEAST.deck * vpt * vpt);
  const wide = Math.ceil(2 * (RAILCAR_ROOM.half - SILL) * vpt - 1e-6);
  if (m.narrow < wide) out.push(`carrozza: è larga ${m.narrow} voxel attorno al mezzo della scatola, contati dal fianco più vicino (servono ≥ ${wide}): fra il pianale e la banchina resterebbe un vuoto che non si scavalca`);
  if (m.fill < RAILCAR_LEAST.fill) out.push(`carrozza: riempie il ${Math.round(m.fill * 100)}% della scatola lungo y (serve ≥ ${Math.round(RAILCAR_LEAST.fill * 100)}%): la carrozza dopo si aggancia dove la scatola finisce`);
  if (!m.deck) return [...out, `carrozza: da terra non si sale sul pianale: la sua cima al più a z=${step}, e a metà di ogni fianco un varco largo ${Math.ceil(2 * BODY_R * vpt) + 2} voxel o più (chiuso da un cancelletto che l'azione open toglie), senza niente più alto di ${step} voxel in mezzo`];
  for (const [k, side] of (['x piccolo', 'x grande'] as const).entries()) if (!m.sides[k]) out.push(`carrozza: dal fianco di ${side} non si sale: serve un varco largo ${Math.ceil(2 * BODY_R * vpt) + 2} voxel o più anche lì (le banchine stanno da tutte e due le parti)`);
  if (m.hollow > RAILCAR_LEAST.edge) out.push(`carrozza: c'è aria sotto il ${Math.round(m.hollow * 100)}% del pianale: il telaio e le ruote riempiono ogni strato da z=0 al pianale, o chi sta a terra vi cammina sotto`);
  if (m.deck < least) out.push(`carrozza: il mezzo di un corpo sta su ${m.deck} colonne di pianale (servono ≥ ${least}): meno panche e ringhiere, o più basse di un gradino (${step} voxel)`);
  if (m.low > RAILCAR_LEAST.edge) out.push(`carrozza: su ${Math.round(m.low * 100)}% del pianale una persona batte la testa (servono ${Math.ceil(RAILCAR_LEAST.head * vpt)} voxel liberi sopra)`);
  if (m.roofed > RAILCAR_LEAST.roof) out.push(`carrozza: il ${Math.round(m.roofed * 100)}% del pianale sta sotto un tetto (al più ${Math.round(RAILCAR_LEAST.roof * 100)}%): il mondo si guarda dall'alto, e chi viaggia sotto un tetto non si vede`);
  return out;
}
