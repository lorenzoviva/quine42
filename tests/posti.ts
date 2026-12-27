// The furniture, the vehicles and the people of the three worlds of T743, as they were sculpted before the postures (T832, ADR-0450), beside the seed's: the seats
// have to be found on them as they are. `modelOf` runs one; `withSeats` puts them in a universe, each worn by a module of its own; `bodyOf` poses a figure voxel by voxel
// as the renderer does. Used by `pose.test.ts`, `posti.test.ts`, `sedersi*.test.ts` and the suite of the vulnerabilities.

import { readdirSync, readFileSync } from 'node:fs';
import { bundledFiles } from '../src/kernel/bundle';
import { cellarVoxels, entryBox, vptOf, waterlineOf } from '../src/kernel/forms';
import { SEED_FURNISHING, seatUses } from '../src/kernel/furniture';
import { instanceSeed } from '../src/kernel/rng';
import { bodySeatOf, seatsOf, type BodySeat, type ModelSeat, type SeatAsk } from '../src/kernel/seats';
import type { FileMap } from '../src/kernel/types';
import { classOf } from '../src/mj/classes';
import type { PaletteEntry, Vec3 } from '../src/mj/engine';
import { colorTable, type VoxelGrid } from '../src/mj/mesh';
import { compileMjx } from '../src/mj/model';
import { posed, statureOf, type Posture, type Rest } from '../src/mj/posture';
import { rig, type Limb } from '../src/mj/rig';
import { runMjx } from '../src/mj/run';

const DIR = 'tests/fixtures/posti';
interface Entry {
  class: string;
  name: string;
  size?: string;
  vpt?: number;
}
const OURS = JSON.parse(readFileSync(`${DIR}/indice.json`, 'utf8')) as Record<string, Entry>;
const SEED = JSON.parse(bundledFiles['models/index.json']) as Record<string, Entry>;
const FILES: Record<string, string> = Object.fromEntries([
  ...Object.entries(bundledFiles).filter(([p]) => p.startsWith('models/') && p.endsWith('.xml')).map(([p, t]) => [p.slice('models/'.length), t]),
  ...readdirSync(DIR).filter((f) => f.endsWith('.xml')).map((f) => [f, readFileSync(`${DIR}/${f}`, 'utf8')]),
]);

/** The things of the three worlds, by the name a test calls them. */
export const T743 = Object.keys(OURS).filter((id) => id.startsWith('obj-'));

export interface Made {
  id: string;
  name: string;
  class: string;
  grid: VoxelGrid;
  palette: Record<string, PaletteEntry>;
  vpt: number;
  base: number;
}

/** A model run once, as the game runs its first seed: of the seed, of the three worlds, or a program of the test. */
export function modelOf(id: string, xml = FILES[`${id}.xml`], entry: Entry = OURS[id] ?? SEED[id] ?? { class: 'furniture', name: id }, seed = 1): Made {
  const own = /\ssize="/.test(/<[a-z]+\b[^>]*>/i.exec(xml.replace(/<!--[\s\S]*?-->/g, ''))?.[0] ?? '');
  const box = entryBox(classOf(entry.class)!, entry as never);
  const c = compileMjx(xml, { ...(own ? {} : { size: [box[0], box[1], box[2] + cellarVoxels(entry as never, xml)] }), files: FILES, self: id } as never);
  return { id, name: entry.name, class: entry.class, grid: runMjx(c, instanceSeed(seed)).grid, palette: c.program.palette, vpt: vptOf(entry as never), base: waterlineOf(xml) };
}

/** What the kernel would ask of the thing a model is: what its kinds say, whether it is a vehicle. */
export const askOf = (m: Made): SeatAsk => {
  const uses = seatUses({ id: m.id, name: m.name }, SEED_FURNISHING.kinds);
  return { ...(uses ? { uses } : {}), ...(['vessel', 'railcar'].includes(m.class) || /vespa|utilitaria|carrozza/.test(m.id) ? { vehicle: true } : {}) };
};
export const seatsOn = (m: Made, ask = askOf(m)): ModelSeat[] => seatsOf(m.grid, m.palette, m.vpt, m.base, ask);
export const bodySeatsOn = (m: Made, ask = askOf(m)): BodySeat[] => seatsOn(m, ask).map((s) => bodySeatOf(s, m.grid, m.vpt));

/** The module of a thing of the three worlds in a universe of the tests. */
export const moduleOf = (id: string): string => `prova.${id.replace(/^obj-/, '')}`;
const MEDIUM: Record<string, string> = { 'obj-vespa-125-sul-cavalletto': 'land', 'obj-utilitaria-parcheggiata': 'land', 'obj-carrozza-di-citta-con-le': 'land', 'obj-barca-a-remi': 'water', 'obj-carrozza-del-regionale-p': 'rail', 'obj-carrozza-verde-del-treno': 'rail' };

/** A universe with the things of the three worlds: their models in the library, a module that wears each. `game`, the match; `more`, fields of a module by the model it wears. */
export function withSeats(game?: Record<string, unknown>, more: Record<string, Record<string, unknown>> = {}): FileMap {
  const cfg = JSON.parse(bundledFiles['universe.json']!);
  const files: FileMap = { ...bundledFiles, ...(game ? { 'universe.json': JSON.stringify({ ...cfg, game: { ...cfg.game, ...game } }, null, 2) } : {}) };
  for (const f of readdirSync(DIR)) if (f.endsWith('.xml')) files[`models/${f}`] = readFileSync(`${DIR}/${f}`, 'utf8');
  files['models/index.json'] = JSON.stringify({ ...SEED, ...OURS }, null, 1);
  for (const [id, e] of Object.entries(OURS)) {
    const person = id.startsWith('npc-'), medium = MEDIUM[id];
    const m = {
      id: moduleOf(id), name: e.name, kind: 'entity', version: '0.1.0', description: e.name,
      appearance: { glyph: 'x', color: '#aa8866', model: id },
      physics: person ? { solid: false, radius: 0.25 } : { solid: true, radius: 0.45, pushable: false },
      ...(person ? { persona: e.name, components: { mind: { mode: 'wander', mood: 'tranquillo' }, wander: { dx: 0, dy: 0, t: 0, speed: 1.2 } }, interaction: { type: 'talk' } } : {}),
      ...(medium ? { vehicle: { medium, speed: 4, accel: 3, turn: 1.5 } } : {}),
      ...more[id],
    };
    files[`modules/${m.id}/manifest.json`] = JSON.stringify(m, null, 1);
  }
  return files;
}

/** A voxel of a posed figure: where it is (tiles from the middle of the seat's floor: x, up, to the front), and the limb it is of. */
export interface PosedVoxel {
  x: number;
  y: number;
  z: number;
  limb?: Limb;
}

/** A figure in a posture, voxel by voxel as `drawPosture` puts it (src/render/posed.ts), facing the front: `up`, the height of the seat. */
export function bodyOf(m: Pick<Made, 'grid' | 'palette' | 'vpt'>, posture: Posture, rest: Rest = {}, up = 0): PosedVoxel[] {
  const g = m.grid, colors = colorTable(g.alphabet, m.palette), XY = g.X * g.Y;
  const p = posed(posture, statureOf(g, m.palette, m.vpt)!, rest);
  const limbs = rig({ ...g, log: [], epoch: 0 }, m.palette).limbs;
  const of = new Map<number, Limb>();
  for (const l of limbs) for (const c of l.cells) of.set(c, l);
  const k = p?.flat?.scale ?? 1, out: PosedVoxel[] = [];
  const place = (vx: number, vy: number, vz: number): Vec3 => [(vx + 0.5 - g.X / 2) / m.vpt, (vz + 0.5) / m.vpt, (vy + 0.5 - g.Y / 2) / m.vpt];
  for (let i = 0; i < g.cells.length; i++) {
    if (!colors[g.cells[i]]) continue;
    let [x, y, z] = place(i % g.X, Math.floor(i / g.X) % g.Y, Math.floor(i / XY));
    const limb = of.get(i);
    if (limb && p) {
      const j = place(...limb.joint);
      const [rx, rz] = p.turn(limb.part, j);
      let [a, b, c] = [x - j[0], y - j[1], z - j[2]];
      [a, b] = [a * Math.cos(rz) - b * Math.sin(rz), a * Math.sin(rz) + b * Math.cos(rz)];
      [b, c] = [b * Math.cos(rx) - c * Math.sin(rx), b * Math.sin(rx) + c * Math.cos(rx)];
      [x, y, z] = [a + j[0], b + j[1], c + j[2]];
    }
    (x *= k), (y *= k), (z *= k * (p?.flat?.depth ?? 1));
    if (p?.flat) {
      const a = p.flat.tilt - Math.PI / 2;
      [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
    }
    out.push({ x, y: y + up + (p?.lift ?? 0), z: z + (p?.flat?.along ?? 0), ...(limb ? { limb } : {}) });
  }
  return out;
}

/** The box of some voxels. */
export function boxAround(list: readonly PosedVoxel[]): { x: [number, number]; y: [number, number]; z: [number, number] } {
  const of = (k: 'x' | 'y' | 'z'): [number, number] => [Math.min(...list.map((v) => v[k])), Math.max(...list.map((v) => v[k]))];
  return { x: of('x'), y: of('y'), z: of('z') };
}
