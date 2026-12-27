// The postures without a browser (T832, ADR-0451): a figure on a seat of a thing, voxel by voxel as the renderer poses it (`posed`, src/mj/posture.ts), photographed from
// its front and its right. One row for every triple `figure:thing[:posture]`; `-` for the thing is the bare floor, `thing@2` its second instance.
//
//   npx vite-node lab/banco/pose/foto.ts -- <root of a universe> <out.png> contadina:letto:lie contadina:corona-panchina gatto:-:lie …

import fs from 'node:fs';
import path from 'node:path';
import { classOf } from '../../../src/mj/classes';
import { colorTable, type VoxelGrid } from '../../../src/mj/mesh';
import { compileMjx } from '../../../src/mj/model';
import { DEFAULT_RENDER, render, sheet, type Picture } from '../../../src/mj/photo';
import { posed, statureOf, type Posture } from '../../../src/mj/posture';
import { rig } from '../../../src/mj/rig';
import { runMjx } from '../../../src/mj/run';
import type { PaletteEntry } from '../../../src/mj/engine';
import { cellarVoxels, entryBox, vptOf, waterlineOf } from '../../../src/kernel/forms';
import { SEED_FURNISHING, seatUses } from '../../../src/kernel/furniture';
import { instanceSeed } from '../../../src/kernel/rng';
import { bodySeatOf, seatsOf, type BodySeat } from '../../../src/kernel/seats';
import { png } from '../../scripts/png';

const [root, out, ...asks] = process.argv.slice(2).filter((a) => a !== '--');
const index = JSON.parse(fs.readFileSync(path.join(root, 'models/index.json'), 'utf8'));
const list = index.models ?? index;
const files: Record<string, string> = {};
for (const f of fs.readdirSync(path.join(root, 'models'))) files[f] = fs.readFileSync(path.join(root, 'models', f), 'utf8');

interface Made { grid: VoxelGrid; palette: Record<string, PaletteEntry>; vpt: number; base: number; entry: { class: string; name?: string } }
function make(id: string, seed = 1): Made {
  const m = list[id], xml = files[`${id}.xml`];
  if (!m || !xml) throw new Error(`no model ${id}`);
  const own = /\ssize="/.test(/<[a-z]+\b[^>]*>/i.exec(xml.replace(/<!--[\s\S]*?-->/g, ''))?.[0] ?? '');
  const box = entryBox(classOf(m.class)!, m);
  const c = compileMjx(xml, { ...(own ? {} : { size: [box[0], box[1], box[2] + cellarVoxels(m, xml)] }), files, self: id } as never);
  return { grid: runMjx(c, instanceSeed(seed)).grid, palette: c.program.palette, vpt: vptOf(m), base: waterlineOf(xml), entry: m };
}

/** Voxels a tile of the scene, and its sides (tiles). */
const V = 40;

/** The scene: voxels of any colour, a letter for each. */
class Scene {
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

const hex = (c: string | undefined) => (c && /^#/.test(c) ? c : '#888888');

/** A posed figure into the scene, as `drawPosture` puts it. */
function figure(s: Scene, m: Made, posture: Posture, seat: BodySeat | undefined, animal: boolean): void {
  const g = m.grid, colors = colorTable(g.alphabet, m.palette);
  const st = statureOf(g, m.palette, m.vpt)!;
  const p = posed(posture, st, { ...(seat?.long ? { long: seat.long } : {}), seated: !!seat, crouch: animal });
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

const pics: Picture[] = [];
for (const ask of asks) {
  const [who, what, how] = ask.split(':');
  try {
    const [thing, nth] = (what ?? '').split('@');
    const f = make(who), t = thing && thing !== '-' ? make(thing, Number(nth) || 1) : undefined;
    const side = t ? Math.max(2.6, t.grid.X / t.vpt + 0.8, t.grid.Y / t.vpt + 0.8) : 2.6;
    const s = new Scene(side, side, 2.6);
    let seat: BodySeat | undefined;
    if (t) {
      const uses = seatUses({ id: thing, name: t.entry.name ?? thing }, SEED_FURNISHING.kinds);
      const vehicle = ['railcar', 'vessel'].includes(t.entry.class) || /moto|vespa|bicicl|velocip|utilitaria|carrozza|carr/.test(thing);
      const seats = seatsOf(t.grid, t.palette, t.vpt, t.base, { ...(uses ? { uses } : {}), vehicle }).map((x) => bodySeatOf(x, t.grid, t.vpt));
      seat = seats.find((x) => !how || x.posture === how) ?? seats[0];
      const XY = t.grid.X * t.grid.Y, colors = colorTable(t.grid.alphabet, t.palette);
      for (let i = 0; i < t.grid.cells.length; i++)
        if (colors[t.grid.cells[i]])
          s.put(((i % t.grid.X) + 0.5 - t.grid.X / 2) / t.vpt, ((Math.floor(i / t.grid.X) % t.grid.Y) + 0.5 - t.grid.Y / 2) / t.vpt, (Math.floor(i / XY) + 0.5 - t.base) / t.vpt, 1.1 / t.vpt, hex(t.palette[t.grid.alphabet[t.grid.cells[i]]]?.color));
      console.log(ask, seats.length, 'seats:', seat && JSON.stringify(seat));
    }
    figure(s, f, (how as Posture) || seat?.posture || 'sit', seat, f.entry.class === 'animal' || f.entry.class === 'beast');
    for (const view of [0, 1]) pics.push(render({ ...s, log: [], epoch: 0 } as never, s.palette, view, { ...DEFAULT_RENDER, px: 3, top: 3, front: 3 }));
  } catch (e) {
    console.log(ask, 'ERR', (e as Error).message);
  }
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, png(sheet(pics, 1, 6, [120, 150, 90])));
console.log(out, pics.length);
