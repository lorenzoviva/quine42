// A scene of voxels of any colour, and a figure put in it as the renderer poses it (`posed`, src/mj/posture.ts): what the photographs without a browser of
// lab/banco/pose/foto.ts (T832) and lab/banco/mezzi/foto.ts (T833) are made of.

import type { PaletteEntry } from '../../../src/mj/engine';
import { colorTable, type VoxelGrid } from '../../../src/mj/mesh';
import { posed, statureOf, type Posture } from '../../../src/mj/posture';
import { rig } from '../../../src/mj/rig';
import type { BodySeat } from '../../../src/kernel/seats';

/** A model run: its voxels, their colours, its density, its voxels under the ground. */
export interface Made { grid: VoxelGrid; palette: Record<string, PaletteEntry>; vpt: number; base: number; entry: { class: string; name?: string } }

/** Voxels a tile of the scene, and its sides (tiles). */
export const V = 40;

/** The scene: voxels of any colour, a letter for each. */
export class Scene {
  readonly X: number;
  readonly Y: number;
  readonly Z: number;
  readonly cells: Uint8Array;
  readonly alphabet = ['.'];
  readonly palette: Record<string, PaletteEntry> = {};
  private readonly codes = new Map<string, number>();
  constructor(w: number, d: number, h: number) {
    (this.X = Math.ceil(w * V)), (this.Y = Math.ceil(d * V)), (this.Z = Math.ceil(h * V));
    this.cells = new Uint8Array(this.X * this.Y * this.Z);
  }
  private code(color: string): number {
    let c = this.codes.get(color);
    if (c === undefined) {
      const ch = String.fromCharCode(0xe000 + this.alphabet.length);
      c = this.alphabet.length;
      this.alphabet.push(ch);
      this.palette[ch] = { color } as PaletteEntry;
      this.codes.set(color, c);
    }
    return c;
  }
  /** A cube of side `s` with its middle at (x, y, z), tiles from the middle of the floor, z up. */
  put(x: number, y: number, z: number, s: number, color: string): void {
    const c = this.code(color), h = s / 2;
    const at = (v: number, o: number) => Math.round((v + o) * V);
    for (let k = at(z - h, 0); k < Math.max(at(z - h, 0) + 1, at(z + h, 0)); k++)
      for (let j = at(y - h, this.Y / V / 2); j < Math.max(at(y - h, this.Y / V / 2) + 1, at(y + h, this.Y / V / 2)); j++)
        for (let i = at(x - h, this.X / V / 2); i < Math.max(at(x - h, this.X / V / 2) + 1, at(x + h, this.X / V / 2)); i++)
          if (i >= 0 && j >= 0 && k >= 0 && i < this.X && j < this.Y && k < this.Z) this.cells[i + j * this.X + k * this.X * this.Y] = c;
  }
}

export const hex = (c: string | undefined) => (c && /^#/.test(c) ? c : '#888888');

/** A posed figure into the scene, as `drawPosture` puts it. */
export function figure(s: Scene, m: Made, posture: Posture, seat: BodySeat | undefined, animal: boolean, seated = !!seat): void {
  const g = m.grid, colors = colorTable(g.alphabet, m.palette);
  const st = statureOf(g, m.palette, m.vpt)!;
  const p = posed(posture, st, { ...(seat?.long ? { long: seat.long } : {}), seated, crouch: animal });
  const yaw = seat?.yaw ?? 0, up = seat?.up ?? 0, along = p?.flat?.along ?? 0, k = p?.flat?.scale ?? 1;
  const limbOf = new Map<number, ReturnType<typeof rig>['limbs'][number]>();
  for (const l of rig({ ...g, log: [], epoch: 0 }, m.palette).limbs) for (const c of l.cells) limbOf.set(c, l);
  const XY = g.X * g.Y;
  for (let i = 0; i < g.cells.length; i++) {
    if (!colors[g.cells[i]]) continue;
    // three's frame: x, y up, z to the front.
    let x = ((i % g.X) + 0.5 - g.X / 2) / m.vpt, y = (Math.floor(i / XY) + 0.5) / m.vpt, z = ((Math.floor(i / g.X) % g.Y) + 0.5 - g.Y / 2) / m.vpt;
    const l = limbOf.get(i);
    if (l && p) {
      const j = [(l.joint[0] + 0.5 - g.X / 2) / m.vpt, (l.joint[2] + 0.5) / m.vpt, (l.joint[1] + 0.5 - g.Y / 2) / m.vpt] as [number, number, number];
      const [rx, rz] = p.turn(l.part, j);
      let [a, b, c] = [x - j[0], y - j[1], z - j[2]];
      [a, b] = [a * Math.cos(rz) - b * Math.sin(rz), a * Math.sin(rz) + b * Math.cos(rz)];
      [b, c] = [b * Math.cos(rx) - c * Math.sin(rx), b * Math.sin(rx) + c * Math.cos(rx)];
      [x, y, z] = [a + j[0], b + j[1], c + j[2]];
    }
    (x *= k), (y *= k), (z *= k * (p?.flat?.depth ?? 1));
    // On its back: up goes behind, the front goes up; a little less than level in a bed.
    if (p?.flat) {
      const a = p.flat.tilt - Math.PI / 2;
      [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
    }
    const wx = x * Math.cos(yaw) + z * Math.sin(yaw), wz = -x * Math.sin(yaw) + z * Math.cos(yaw);
    s.put(wx + (seat?.lx ?? 0) + Math.sin(yaw) * along, wz + (seat?.ly ?? 0) + Math.cos(yaw) * along, y + up + (p?.lift ?? 0), (1.15 * k) / m.vpt, hex(m.palette[g.alphabet[g.cells[i]]]?.color));
  }
}

/** A model into the scene, where it stands: every voxel but those of the letters `without` says (a roof, the panes) and those one sees through. */
export function thing(s: Scene, t: Made, without: (letter: string, entry: PaletteEntry | undefined) => boolean = () => false): void {
  const XY = t.grid.X * t.grid.Y, colors = colorTable(t.grid.alphabet, t.palette);
  for (let i = 0; i < t.grid.cells.length; i++) {
    const ch = t.grid.alphabet[t.grid.cells[i]];
    if (!colors[t.grid.cells[i]] || without(ch, t.palette[ch])) continue;
    s.put(((i % t.grid.X) + 0.5 - t.grid.X / 2) / t.vpt, ((Math.floor(i / t.grid.X) % t.grid.Y) + 0.5 - t.grid.Y / 2) / t.vpt, (Math.floor(i / XY) + 0.5 - t.base) / t.vpt, 1.1 / t.vpt, hex(t.palette[ch]?.color));
  }
}
