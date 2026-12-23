// The photos of the stations' models of the seed (T739): the building of a stop, the shelter and the board of a platform, run as the world
// runs them, in the cartoon of the game, with a person beside for the scale (as lab/banco/stazioni/foto.ts).
//
//   npx vite-node lab/banco/stazioni/foto.ts
//
// Writes stazione.png and banchina.png beside itself.

import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../../src/kernel/bundle';
import { FormCache, Forms, InlineRunner, runForm, vptOf } from '../../../src/kernel/forms';
import type { Grid3, PaletteEntry } from '../../../src/mj/engine';
import { cartoonRender, render, sheet, type Picture } from '../../../src/mj/photo';
import { png } from '../../scripts/png';

const DIR = path.resolve('lab/banco/stazioni');
const GRASS: [number, number, number] = [112, 150, 84];

interface Model {
  grid: Grid3;
  palette: Record<string, PaletteEntry>;
  vpt: number;
}

const forms = new Forms(new InlineRunner(new FormCache()));
forms.load(bundledFiles);

/** A model of the seed as the world runs it, at a seed, with a tint (the horse's cloth). */
function made(id: string, seed = 1, tint?: string): Model {
  const q = forms.request(id, seed, tint, { bare: true });
  if (!q) throw new Error(`${id}: non è nella libreria del seme`);
  const r = runForm(q);
  if (!r.finished) throw new Error(`${id}: il programma non finisce`);
  return { grid: { ...r.grid, log: [], epoch: 0 }, palette: r.palette, vpt: q.vpt ?? vptOf(forms.info(id)) };
}

const withCells = (m: Model, X: number, Y: number, Z: number, cells: Uint8Array, vpt = m.vpt): Model => ({ grid: { ...m.grid, X, Y, Z, cells, log: [], epoch: 0 }, palette: m.palette, vpt });

/** The model at another density, voxel by nearest voxel. */
function atDensity(m: Model, vpt: number): Model {
  const k = vpt / m.vpt, g = m.grid;
  if (k === 1) return m;
  const [X, Y, Z] = [g.X, g.Y, g.Z].map((v) => Math.max(1, Math.round(v * k)));
  const cells = new Uint8Array(X * Y * Z);
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const sx = Math.min(g.X - 1, Math.floor(x / k)), sy = Math.min(g.Y - 1, Math.floor(y / k)), sz = Math.min(g.Z - 1, Math.floor(z / k));
        cells[x + y * X + z * X * Y] = g.cells[sx + sy * g.X + sz * g.X * g.Y];
      }
  return withCells(m, X, Y, Z, cells, vpt);
}

/** The model with everything from a height up taken away, as the renderer cuts a building one is inside. */
function cut(m: Model, z: number): Model {
  const g = m.grid, cells = new Uint8Array(g.cells);
  cells.fill(0, Math.min(cells.length, z * g.X * g.Y));
  return withCells(m, g.X, g.Y, g.Z, cells);
}

/** Models stamped into one grid at their corners: every visible letter its own code (the letters of two models never mix). */
function scene(X: number, Y: number, Z: number, vpt: number, parts: Array<[Model, number, number, number]>): Model {
  const alphabet = [''];
  const palette: Record<string, PaletteEntry> = {};
  const byEntry = new Map<string, number>();
  const cells = new Uint8Array(X * Y * Z);
  for (const [m, ox, oy, oz] of parts) {
    const g = m.grid;
    const codes = g.alphabet.map((ch, i) => {
      const e = m.palette[ch];
      if (i === 0 || !e?.color || e.hidden) return 0;
      const key = JSON.stringify(e);
      let c = byEntry.get(key);
      if (c === undefined) {
        c = alphabet.length;
        const sym = String.fromCharCode(0xe000 + c);
        alphabet.push(sym);
        palette[sym] = e;
        byEntry.set(key, c);
      }
      return c;
    });
    for (let z = 0; z < g.Z; z++)
      for (let y = 0; y < g.Y; y++)
        for (let x = 0; x < g.X; x++) {
          const c = codes[g.cells[x + y * g.X + z * g.X * g.Y]];
          const tx = x + ox, ty = y + oy, tz = z + oz;
          if (c && tx >= 0 && ty >= 0 && tz >= 0 && tx < X && ty < Y && tz < Z) cells[tx + ty * X + tz * X * Y] = c;
        }
  }
  if (alphabet.length > 256) throw new Error('troppi colori per una scena');
  return { grid: { X, Y, Z, cells, alphabet, log: [], epoch: 0 }, palette, vpt };
}

/** A box of one colour, for the ground of a scene. */
function slab(X: number, Y: number, Z: number, color: string, vpt: number): Model {
  return { grid: { X, Y, Z, cells: new Uint8Array(X * Y * Z).fill(1), alphabet: ['', 'g'], log: [], epoch: 0 }, palette: { g: { color } }, vpt };
}

const photo = (m: Model, view: number, px: number): Picture => render(m.grid, m.palette, view, cartoonRender(px));

/** Sheets one under the other on the grass. */
function column(pics: Picture[], gap = 8): Picture {
  const w = Math.max(...pics.map((p) => p.w)) + 2 * gap;
  const h = pics.reduce((s, p) => s + p.h, 0) + gap * (pics.length + 1);
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set([...GRASS, 255], i * 4);
  let oy = gap;
  for (const p of pics) {
    for (let y = 0; y < p.h; y++) data.set(p.data.subarray(y * p.w * 4, (y + 1) * p.w * 4), ((oy + y) * w + gap) * 4);
    oy += p.h + gap;
  }
  return { w, h, data };
}

const save = (name: string, p: Picture) => {
  fs.writeFileSync(path.join(DIR, name), png(p));
  console.log(`lab/banco/stazioni/${name}: ${p.w} × ${p.h}`);
};

fs.mkdirSync(DIR, { recursive: true });
const person = made('contadina', 1);

// The station: its four sides; then cut under the ceiling from the front, a person in the hall, one in the office, one on the platform.
{
  const house = made('impianto-stazione', 1);
  const sides = sheet([0, 1, 2, 3].map((v) => photo(house, v, 3)), 2, 8, GRASS);
  const p = atDensity(person, house.vpt);
  const g = house.grid;
  const inside = scene(g.X, g.Y + 14, g.Z, house.vpt, [
    [cut(house, 30), 0, 0, 0],
    [p, 34, 22, 1],
    [p, 88, 36, 1],
    [p, 60, 60, 0],
  ]);
  save('stazione.png', column([sides, sheet([photo(inside, 0, 5), photo(inside, 2, 5)], 1, 8, GRASS)]));
}

// A platform: the shelter with who waits, the board beside it, on two tiles of paving with a yellow line; from the rails and from behind.
{
  const shelter = made('stazione-pensilina', 1), board = made('stazione-tabellone', 1);
  const all = scene(110, 42, 52, 20, [
    [slab(110, 42, 5, '#b7b0a2', 20), 0, 0, 0],
    [shelter, 6, 1, 5],
    [board, 74, 6, 5],
    [person, 20, 6, 5],
    [person, 86, 18, 5],
  ]);
  save('banchina.png', sheet([0, 2].map((v) => photo(all, v, 6)), 1, 8, GRASS));
}
