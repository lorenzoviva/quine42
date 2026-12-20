// The photos of the hippodrome's models of the seed (T742): the horse, the grandstand and the stables run as the world runs them (their
// box and density, the seed mixed, `Forms.request` with no interior), in the cartoon of the game, with a person beside for the scale.
// Models at another density are brought to the scene's by the nearest voxel (the horse and the person at 20 a tile, the buildings at 16).
//
//   npx vite-node lab/banco/impianti/foto.ts
//
// Writes cavallo.png, tribuna.png, scuderia.png and insieme.png beside itself (the README says what each shows).

import fs from 'node:fs';
import path from 'node:path';
import { bundledFiles } from '../../../src/kernel/bundle';
import { FormCache, Forms, InlineRunner, runForm, vptOf } from '../../../src/kernel/forms';
import type { Grid3, PaletteEntry } from '../../../src/mj/engine';
import { cartoonRender, render, sheet, type Picture } from '../../../src/mj/photo';
import { png } from '../../scripts/png';

const DIR = path.resolve('lab/banco/impianti');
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

/** The model turned a quarter round, its front (large y) toward large x: a horse running to the right of the photo. */
function turned(m: Model): Model {
  const g = m.grid, X = g.Y, Y = g.X, Z = g.Z;
  const cells = new Uint8Array(X * Y * Z);
  for (let z = 0; z < Z; z++)
    for (let ny = 0; ny < Y; ny++)
      for (let nx = 0; nx < X; nx++) cells[nx + ny * X + z * X * Y] = g.cells[g.X - 1 - ny + nx * g.X + z * g.X * g.Y];
  return withCells(m, X, Y, Z, cells);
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
  console.log(`lab/banco/impianti/${name}: ${p.w} × ${p.h}`);
};

fs.mkdirSync(DIR, { recursive: true });
const person = made('contadina', 1);

// The horse: its four sides at the first seed; then the four seeds in profile, each cloth in another colour (the tint the service may
// give), and a person beside them.
{
  const horse = made('cavallo', 1);
  const sides = sheet([0, 1, 2, 3].map((v) => photo(horse, v, 6)), 1, 8, GRASS);
  const tints = [undefined, '#2f5f9f', '#3f7f3a', '#d8a030'];
  const herd = tints.map((t, i) => turned(made('cavallo', i + 1, t)));
  const X = herd.reduce((s, h) => s + h.grid.X + 4, 0) + person.grid.X + 4;
  const row = scene(X, herd[0].grid.Y, herd[0].grid.Z, 20, [
    ...herd.map((h, i): [Model, number, number, number] => [h, i * (h.grid.X + 4), 0, 0]),
    [person, X - person.grid.X - 2, Math.floor((herd[0].grid.Y - person.grid.Y) / 2), 0],
  ]);
  save('cavallo.png', column([sides, sheet([photo(row, 0, 4)], 1, 8, GRASS)]));
}

// The grandstand: its four sides; then cut under the valance from the front, a person on the deck, one on each tier, one on a stair.
{
  const stand = made('impianto-tribuna', 1);
  const sides = sheet([0, 1, 2, 3].map((v) => photo(stand, v, 2)), 1, 8, GRASS);
  const p = atDensity(person, stand.vpt);
  const g = stand.grid;
  const inside = scene(g.X, g.Y, g.Z, stand.vpt, [
    [cut(stand, 44), 0, 0, 0],
    [p, 60, 50, 2],
    [p, 140, 36, 8],
    [p, 80, 22, 14],
    [p, 120, 6, 20],
    [p, 4, 40, 5],
  ]);
  save('tribuna.png', column([sides, sheet([photo(inside, 0, 3)], 1, 8, GRASS)]));
}

// The stables: its four sides; then cut under the loft from the front, a person in the doorway, a horse in the aisle.
{
  const barn = made('impianto-scuderia', 1);
  const sides = sheet([0, 1, 2, 3].map((v) => photo(barn, v, 2)), 1, 8, GRASS);
  const p = atDensity(person, barn.vpt);
  const horse = turned(atDensity(made('cavallo', 2), barn.vpt));
  const g = barn.grid;
  const inside = scene(g.X, g.Y, g.Z, barn.vpt, [
    [cut(barn, 30), 0, 0, 0],
    [p, 106, 52, 1],
    [horse, 30, -3, 1],
  ]);
  save('scuderia.png', column([sides, sheet([photo(inside, 0, 3)], 1, 8, GRASS)]));
}

// Together at the scale of the buildings: the grandstand, the sand of the track in front of it with the four horses running, two people.
{
  const stand = made('impianto-tribuna', 1);
  const p = atDensity(person, stand.vpt);
  const herd = ['#b0302a', '#2f5f9f', '#3f7f3a', '#d8a030'].map((t, i) => turned(atDensity(made('cavallo', i + 1, t), stand.vpt)));
  const g = stand.grid, Y = g.Y + 44;
  const all = scene(g.X, Y, g.Z, stand.vpt, [
    [slab(g.X, Y - g.Y, 1, '#cdb88a', stand.vpt), 0, g.Y, 0],
    [stand, 0, 0, 0],
    ...herd.map((h, i): [Model, number, number, number] => [h, 12 + 50 * i + (i % 2) * 10, g.Y + 2 + (i % 2) * 8, 1]),
    [p, 170, 50, 2],
    [p, 100, 52, 2],
  ]);
  save('insieme.png', sheet([photo(all, 0, 3)], 1, 8, GRASS));
}
