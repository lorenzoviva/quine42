// The postures without a browser (T832, ADR-0451): a figure on a seat of a thing, voxel by voxel as the renderer poses it (`posed`, src/mj/posture.ts), photographed from
// its front and its right. One row for every triple `figure:thing[:posture]`; `-` for the thing is the bare floor, `thing@2` its second instance.
//
//   npx vite-node lab/banco/pose/foto.ts -- <root of a universe> <out.png> contadina:letto:lie contadina:corona-panchina gatto:-:lie …

import fs from 'node:fs';
import path from 'node:path';
import { classOf } from '../../../src/mj/classes';
import { compileMjx } from '../../../src/mj/model';
import { DEFAULT_RENDER, render, sheet, type Picture } from '../../../src/mj/photo';
import type { Posture } from '../../../src/mj/posture';
import { runMjx } from '../../../src/mj/run';
import { cellarVoxels, entryBox, vptOf, waterlineOf } from '../../../src/kernel/forms';
import { SEED_FURNISHING, seatUses } from '../../../src/kernel/furniture';
import { instanceSeed } from '../../../src/kernel/rng';
import { bodySeatOf, seatsOf, type BodySeat } from '../../../src/kernel/seats';
import { png } from '../../scripts/png';
import { figure, Scene, thing as put, type Made } from './scena';

const [root, out, ...asks] = process.argv.slice(2).filter((a) => a !== '--');
const index = JSON.parse(fs.readFileSync(path.join(root, 'models/index.json'), 'utf8'));
const list = index.models ?? index;
const files: Record<string, string> = {};
for (const f of fs.readdirSync(path.join(root, 'models'))) files[f] = fs.readFileSync(path.join(root, 'models', f), 'utf8');

function make(id: string, seed = 1): Made {
  const m = list[id], xml = files[`${id}.xml`];
  if (!m || !xml) throw new Error(`no model ${id}`);
  const own = /\ssize="/.test(/<[a-z]+\b[^>]*>/i.exec(xml.replace(/<!--[\s\S]*?-->/g, ''))?.[0] ?? '');
  const box = entryBox(classOf(m.class)!, m);
  const c = compileMjx(xml, { ...(own ? {} : { size: [box[0], box[1], box[2] + cellarVoxels(m, xml)] }), files, self: id } as never);
  return { grid: runMjx(c, instanceSeed(seed)).grid, palette: c.program.palette, vpt: vptOf(m), base: waterlineOf(xml), entry: m };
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
      put(s, t);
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
