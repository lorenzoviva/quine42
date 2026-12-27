// T833: the land vehicles without a browser: each model as the kernel measures it (`measureLandcraft`, `landcraftErrors`) and photographed from its front, its right,
// its back and its left, then with who drives it and who goes with them on their places, the panes taken away, and once more without what is over their heads.
//
//   npx vite-node lab/banco/mezzi/foto.ts -- <root of a universe> <out.png> [--chi contadina] [--semi 1,2,3] [--px 3] bicycle car=obj-utilitaria-parcheggiata …
//
// A kind alone is its stand-in in that universe; `kind=model` a model of the library as that kind.

import fs from 'node:fs';
import path from 'node:path';
import { boxOf, classOf, isLandKind, LANDCRAFT, landcraftOf, type LandKind } from '../../../src/mj/classes';
import { compileMjx } from '../../../src/mj/model';
import { DEFAULT_RENDER, render, sheet, type Picture } from '../../../src/mj/photo';
import { runMjx } from '../../../src/mj/run';
import { entryBox, vptOf } from '../../../src/kernel/forms';
import { landcraftErrors, measureLandcraft, SEED_LANDCRAFT } from '../../../src/kernel/landcraft';
import { meshVoxels } from '../../../src/mj/mesh';
import { instanceSeed } from '../../../src/kernel/rng';
import { bodySeatOf, seatsOf } from '../../../src/kernel/seats';
import { png } from '../../scripts/png';
import { figure, Scene, thing, type Made } from '../pose/scena';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (name: string, or: string): string => {
  const i = argv.indexOf(name);
  return i < 0 ? or : argv.splice(i, 2)[1];
};
const seeds = flag('--semi', '1').split(',').map(Number);
const px = Number(flag('--px', '3'));
const who = flag('--chi', '');
const seed = path.join(process.cwd(), 'universe');
const [root, out, ...asks] = argv;
const library = (dir: string) => {
  const list = JSON.parse(fs.readFileSync(path.join(dir, 'models/index.json'), 'utf8'));
  const files: Record<string, string> = {};
  for (const f of fs.readdirSync(path.join(dir, 'models'))) files[f] = fs.readFileSync(path.join(dir, 'models', f), 'utf8');
  return { list, files };
};
const own = library(root), base = library(seed);

function make(id: string, n = 1): Made {
  const from = own.list[id] && own.files[`${id}.xml`] ? own : base;
  const m = from.list[id], xml = from.files[`${id}.xml`];
  if (!m || !xml) throw new Error(`no model ${id}`);
  const sized = /\ssize="/.test(/<[a-z]+\b[^>]*>/i.exec(xml.replace(/<!--[\s\S]*?-->/g, ''))?.[0] ?? '');
  const c = compileMjx(xml, { ...(sized ? {} : { size: entryBox(classOf(m.class)!, m) }), files: from.files, self: id } as never);
  const t = performance.now(), r = runMjx(c, instanceSeed(n));
  if (!r.finished) throw new Error(`${id}: does not finish`);
  const ms = Math.round(performance.now() - t);
  console.log(`${id} seed ${n}: ${r.grid.X} × ${r.grid.Y} × ${r.grid.Z} in ${ms} ms, ${meshVoxels(r.grid, c.program.palette, { vpt: vptOf(m), underside: false, merge: true }).indices.length / 3} triangles, ${xml.length} characters`);
  return { grid: r.grid, palette: c.program.palette, vpt: vptOf(m), base: 0, entry: m };
}

const persons = who ? who.split(',').map((p) => make(p)) : [make('contadina'), make('person'), make('viandante')];
const rows: Picture[] = [];
for (const ask of asks)
  for (const n of seeds) {
    const [k, model] = ask.split('=');
    if (!isLandKind(k)) throw new Error(`no kind ${k}`);
    const kind: LandKind = k;
    try {
      const t = make(model ?? SEED_LANDCRAFT[kind]!.model!, n);
      const m = measureLandcraft(t.grid, t.palette, t.vpt, kind);
      const errors = landcraftErrors(m, t.vpt, kind, boxOf(landcraftOf(kind)));
      console.log(`  ${JSON.stringify({ ...m, across: +m.across.toFixed(2), along: +m.along.toFixed(2) })}\n  ${errors.join('\n  ') || 'ok'}`);
      const seats = seatsOf(t.grid, t.palette, t.vpt, 0, { vehicle: true, ...(LANDCRAFT[kind].ride === 'afoot' ? { afoot: true } : {}) }).map((s) => bodySeatOf(s, t.grid, t.vpt));
      const side = Math.max(t.grid.X, t.grid.Y) / t.vpt + 1.4, high = t.grid.Z / t.vpt + 1.6;
      const shot = (full: boolean, open: boolean, views: number[]): Picture[] => {
        const s = new Scene(side, side, high);
        // The roof: what is over the shoulders of who drives; the panes one sees through.
        const roof = (seats[0]?.up ?? 1) + 0.55;
        const cells = t.grid.cells.slice(), XY = t.grid.X * t.grid.Y;
        if (open) for (let i = 0; i < cells.length; i++) if (Math.floor(i / XY) / t.vpt > roof) cells[i] = 0;
        thing(s, { ...t, grid: { ...t.grid, cells } }, (_l, e) => full && (e?.alpha ?? 1) < 1);
        if (full) seats.forEach((seat, i) => figure(s, persons[i % persons.length], seat.posture, seat, false, !(seat.posture === 'drive' && seat.up < 0.12)));
        return views.map((v) => render({ ...s, log: [], epoch: 0 } as never, s.palette, v, { ...DEFAULT_RENDER, px, top: px, front: px }));
      };
      // Each voxel of the scene is half a voxel of the model.
      rows.push(sheet([...shot(false, false, [0, 1, 2]), ...shot(true, false, [0, 1]), ...(LANDCRAFT[kind].ride === 'inside' || seats.length > 2 ? shot(true, true, [0, 1]) : [])], 1, 6, [120, 150, 90]));
    } catch (e) {
      console.log(ask, 'ERR', (e as Error).stack);
    }
  }
const W = Math.max(...rows.map((r) => r.w)), H = rows.reduce((n, r) => n + r.h, 0);
const all: Picture = { w: W, h: H, data: new Uint8ClampedArray(W * H * 4) };
for (let i = 0; i < W * H; i++) all.data.set([120, 150, 90, 255], i * 4);
let y0 = 0;
for (const r of rows) {
  for (let y = 0; y < r.h; y++) all.data.set(r.data.subarray(y * r.w * 4, (y + 1) * r.w * 4), ((y0 + y) * W) * 4);
  y0 += r.h;
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, png(all));
console.log(out, `${W} × ${H}`);
