// The plan of a storey as a picture (T680): the complex cut a little over the floor of a storey and seen from above, a voxel a pixel, so
// the doors are the gaps of the walls and the windows their glass; the floor of every bay in the colour of what the bay is (the function
// of its room, a cell of corridor, the stair core, a terrace, the street). The storeys of a complex side by side, the ground first.

import type { Grid3, PaletteEntry } from '../../../src/mj/engine';
import { parseColor, sheet, type Picture } from '../../../src/mj/photo';
import { BAY, STOREY } from '../../../src/kernel/bricks';

type Rgb = [number, number, number];

/** The colours of the floors: by the function of a room, by what a bay is. */
export const FLOOR: Record<string, Rgb> = {
  living: [244, 214, 120],
  kitchen: [242, 164, 92],
  bathroom: [124, 208, 216],
  bedroom: [146, 178, 236],
  storeroom: [168, 168, 168],
  entrance: [160, 214, 140],
  shop: [232, 156, 196],
  tavern: [214, 142, 214],
  saloon: [214, 142, 214],
  bar: [214, 142, 214],
  'dining-hall': [214, 142, 214],
  'hotel-room': [184, 166, 234],
  garage: [120, 132, 150],
  hall: [250, 240, 200],
  room: [236, 226, 200],
  corridor: [224, 196, 150],
  core: [206, 138, 96],
  stair: [186, 150, 112],
  common: [255, 236, 170],
  terrace: [226, 226, 220],
  'terrace-own': [206, 226, 196],
};

const WALL: Rgb = [38, 34, 32];
const GLASS: Rgb = [70, 140, 220];
const LOW: Rgb = [120, 112, 104];
const PAPER: Rgb = [246, 244, 238];

/** What the bay under a voxel column is, for the colour of its floor: a key of `FLOOR`, or undefined for the open (its own colour, paler). */
export type BayKind = (bx: number, by: number, layer: number) => string | undefined;

/**
 * A storey of a complex cut at `cut` voxels over its floor (of the bricks' 32 a storey) and seen from above. `storey` the voxels a storey of
 * the grid (the universe's), `base` the voxels under the ground. A pixel a voxel, y up the picture as on a map (the north at the top).
 */
export function section(g: Grid3, palette: Record<string, PaletteEntry>, layer: number, storey: number, kind: BayKind, base = 0, cut = 14): Picture {
  const { X, Y } = g;
  const z0 = base + layer * storey;
  const at = (x: number, y: number, z: number) => (z < 0 || z >= g.Z ? 0 : g.cells[x + y * X + z * X * Y]);
  const zc = z0 + Math.round((cut * storey) / STOREY);
  const colours = g.alphabet.map((c) => parseColor(palette[c]?.color));
  const glass = g.alphabet.map((c) => palette[c]?.name === 'vetro');
  const data = new Uint8ClampedArray(X * Y * 4);
  for (let y = 0; y < Y; y++)
    for (let x = 0; x < X; x++) {
      let rgb: Rgb = PAPER;
      const c = at(x, y, zc);
      const k = kind(Math.floor(x / BAY), Math.floor(y / BAY), layer);
      if (c) rgb = glass[c] ? GLASS : WALL;
      else {
        // Something low stands there (a parapet, a railing, a piece of furniture, a flight of stairs): its own colour, darker.
        let low = 0;
        for (let z = z0 + Math.round((4 * storey) / STOREY); z < zc && !low; z++) low = at(x, y, z);
        const floor = at(x, y, z0) || at(x, y, z0 + 1);
        if (low) {
          const own = colours[low];
          rgb = own ? [Math.round(own[0] * 0.6 + LOW[0] * 0.4), Math.round(own[1] * 0.6 + LOW[1] * 0.4), Math.round(own[2] * 0.6 + LOW[2] * 0.4)] : LOW;
        } else if (k && FLOOR[k]) rgb = floor ? FLOOR[k] : PAPER;
        else if (floor) {
          const own = colours[floor] ?? [200, 200, 200];
          rgb = [Math.round(own[0] * 0.45 + 255 * 0.55), Math.round(own[1] * 0.45 + 255 * 0.55), Math.round(own[2] * 0.45 + 255 * 0.55)];
        }
      }
      const i = (x + (Y - 1 - y) * X) * 4;
      data[i] = rgb[0];
      data[i + 1] = rgb[1];
      data[i + 2] = rgb[2];
      data[i + 3] = 255;
    }
  // The grid of the bays, a faint dot every bay corner, so the eye counts them.
  for (let by = 0; by <= Y / BAY; by++)
    for (let bx = 0; bx <= X / BAY; bx++) {
      const x = Math.min(X - 1, bx * BAY), y = Math.min(Y - 1, by * BAY);
      const i = (x + (Y - 1 - y) * X) * 4;
      if (data[i] === PAPER[0] && data[i + 1] === PAPER[1]) (data[i] = 200), (data[i + 1] = 196), (data[i + 2] = 188);
    }
  return { w: X, h: Y, data };
}

/** The storeys of a complex side by side (the ground first), those where something of a building stands. */
export function sections(g: Grid3, palette: Record<string, PaletteEntry>, layers: number[], storey: number, kind: BayKind, scale = 1, base = 0): Picture {
  return sheet(layers.map((l) => section(g, palette, l, storey, kind, base)), scale, 6, PAPER);
}

/** Pictures one over the other (the first on top), left aligned, on the paper's colour: today's plan over the proposed one. */
export function stack(pics: Picture[], gap = 10): Picture {
  const w = Math.max(...pics.map((p) => p.w)), h = pics.reduce((n, p) => n + p.h, 0) + gap * (pics.length - 1);
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set([...PAPER, 255], i * 4);
  let oy = 0;
  for (const p of pics) {
    for (let y = 0; y < p.h; y++) data.set(p.data.subarray(y * p.w * 4, (y + 1) * p.w * 4), ((oy + y) * w) * 4);
    oy += p.h + gap;
  }
  return { w, h, data };
}

/** A legend: a row of swatches of `FLOOR` in the order given (the README says what each is). */
export function legend(keys: string[], size = 14): Picture {
  const w = keys.length * (size + 4) + 4, h = size + 8;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set([...PAPER, 255], i * 4);
  keys.forEach((k, n) => {
    const rgb = FLOOR[k] ?? PAPER;
    for (let y = 4; y < 4 + size; y++) for (let x = 4 + n * (size + 4); x < 4 + n * (size + 4) + size; x++) data.set([...rgb, 255], (x + y * w) * 4);
  });
  return { w, h, data };
}
