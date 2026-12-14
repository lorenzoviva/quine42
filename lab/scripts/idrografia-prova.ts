// T698: the prototype of the hydrography of docs/design/idrografia.md (§ 4), on a sheet of places around the start of a seed's world, with
// its maps and its checks; offline, without calls, writing nothing in the universes:
//
//   npx vite-node lab/scripts/idrografia-prova.ts -- [--mondo collinare|vero|arcipelago] [--seme 1337] [--lato 48] [--visto universes/<nome>…]
//                                                     [--zoom cx,cy] [--foto <cartella>] [--json f]
//
// The seed's kernel with that seed and nature (`seedWorld`, no Genesis) is sampled on a sheet of `lato × lato` places at three cells a place
// (`sampleSheet`: the land's level, the sea, the rain of the climate), and `lab/idrografia/bacini.ts` makes of it the basins and the courses.
// What is checked: where every river ends; the levels never rise downstream; the lakes lie in their hollows; the falls (beyond a step, beyond
// the jump); how the water stands against the relief of the tiles (above the ground nowhere but in a lake; where the banks stand over a step,
// the earth the valley needs); the places a river crosses or parts. With --visto, the seen land of a universe of that seed and nature (its
// plans in maps/) laid over it: the new water that would fall on seen places, and the same sheet routed around the seen land (`blocked`),
// with the old rivers that leave it going on as springs.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { STEP, JUMP, PARAMS, courses, route, widthOf, type Basins, type Courses, type Params, type SheetInput } from '../idrografia/bacini';
import { originOf, sampleSheet, seedWorld, seenPlaces } from '../idrografia/mondo';
import { png } from './png';

const args = process.argv.filter((a) => a !== '--').slice(2);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const many = (name: string) => args.flatMap((a, i) => (args[i - 1] === name ? [a] : []));
const kind = opt('--mondo') ?? 'collinare';
const seed = Number(opt('--seme') ?? 1337);
const side = Number(opt('--lato') ?? 48);
const foto = opt('--foto');
const json = opt('--json');
const zoomAt = (opt('--zoom') ?? '').split(',').map(Number);
const seenDirs = many('--visto');
const say = (s: string) => console.log(s);
const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(1)} %` : '—');
if (foto) mkdirSync(foto, { recursive: true });

const CELL = 6;
const S = 18;
const PER = S / CELL;

/** The parameters for a kind of world: the islands are small, their streams start from a smaller catchment. */
const params: Params = kind === 'arcipelago' ? { ...PARAMS, riverQ: 4, lakeCells: 2, deltaQ: 120, maxWidth: 3 } : PARAMS;

const t0 = performance.now();
const k = await seedWorld(kind, seed);
const n = side * PER;
const half = Math.floor(side / 2);
const x0 = -half * S, y0 = -half * S;
const sm = sampleSheet(k, kind, n, CELL, x0, y0);
say(`# ${kind}, seme ${seed}: un foglio di ${side} × ${side} luoghi (${n} × ${n} celle di ${CELL} caselle), mare al livello ${sm.seaLevel}; campioni in ${(sm.ms / 1000).toFixed(1)} s (${(sm.ms / (side * side)).toFixed(2)} ms a luogo)`);
const input: SheetInput = { ...sm, borderOutlet: true, seed };
let t = performance.now();
const b = route(input, params);
const routeMs = performance.now() - t;
t = performance.now();
const cs = courses(input, b, params);
const courseMs = performance.now() - t;
say(`  bacini in ${routeMs.toFixed(0)} ms, corsi in ${courseMs.toFixed(0)} ms (in tutto ${((performance.now() - t0) / 1000).toFixed(0)} s col kernel)`);

const report: Record<string, unknown> = { kind, seed, side, cell: CELL, params, ms: { samples: sm.ms, route: routeMs, courses: courseMs } };

// ------------------------------------------------------------------------------------------------ what the sheet has

function describe(label: string, inp: SheetInput, bs: Basins, cc: Courses): Record<string, unknown> {
  const N = inp.n * inp.n;
  const land = [...inp.sea].filter((s, c) => !s && !inp.blocked?.[c]).length;
  const ends: Record<string, number> = {};
  for (const rv of bs.rivers) ends[rv.end] = (ends[rv.end] ?? 0) + 1;
  const lengths = bs.rivers.map((rv) => rv.cells.length * CELL);
  // Every river from its spring to the sea, tributaries included: the trunk it ends in.
  const reach = (rv: (typeof bs.rivers)[number]): string => {
    let cur = rv;
    for (let guard = 0; guard < 1000 && cur.end === 'affluente'; guard++) {
      const next = bs.rivers.find((r) => r.cells.includes(cur.into));
      if (!next) break;
      cur = next;
    }
    return cur.end;
  };
  const finals: Record<string, number> = {};
  for (const rv of bs.rivers) finals[reach(rv)] = (finals[reach(rv)] ?? 0) + 1;
  // The levels never rise downstream (the flood's own guarantee, checked on every river's cells).
  let rises = 0;
  for (const rv of bs.rivers)
    for (let i = 0; i + 1 < rv.cells.length; i++) if (bs.water[rv.cells[i + 1]] > bs.water[rv.cells[i]] + 1e-6) rises++;
  const falls = bs.falls.map((f) => f.drop);
  const lakeCells = bs.lakes.reduce((s, l) => s + l.cells.length, 0);
  const terminal = bs.lakes.filter((l) => l.terminal).length;
  // Tiles of water and the places.
  const W = cc.W;
  let riverTiles = 0, lakeTiles = 0, springs = 0, deltaTiles = 0;
  for (let i = 0; i < W * W; i++) {
    if (cc.kind[i] === 1) riverTiles++;
    else if (cc.kind[i] === 2) lakeTiles++;
    else if (cc.kind[i] === 3) deltaTiles++;
    else if (cc.kind[i] === 4) (springs++, riverTiles++);
  }
  let withWater = 0, crossed = 0, lakesIn = 0, wide = 0;
  const places = (W / S) ** 2;
  for (let py = 0; py < W / S; py++)
    for (let px = 0; px < W / S; px++) {
      let any = false, lake = false, maxW = 0;
      const sides = new Set<number>();
      for (let r = 0; r < S; r++)
        for (let c = 0; c < S; c++) {
          const i = (py * S + r) * W + px * S + c;
          if (!cc.kind[i]) continue;
          any = true;
          if (cc.kind[i] === 2) lake = true;
          maxW = Math.max(maxW, cc.width[i]);
          if (cc.kind[i] === 1 || cc.kind[i] === 4) {
            if (c === 0) sides.add(0);
            if (c === S - 1) sides.add(1);
            if (r === 0) sides.add(2);
            if (r === S - 1) sides.add(3);
          }
        }
      if (any) withWater++;
      if (sides.size >= 2) crossed++;
      if (lake) lakesIn++;
      if (maxW >= 4) wide++;
    }
  const widths: Record<number, number> = {};
  for (const rv of bs.rivers) {
    const w = widthOf(bs.q[rv.cells[rv.cells.length - 1]], params);
    widths[w] = (widths[w] ?? 0) + 1;
  }
  const out = {
    land, rivers: bs.rivers.length, ends, finals, lengths: stat(lengths), widthAtEnd: widths, rises,
    springs, deltas: bs.deltas.length, lakes: bs.lakes.length, lakeCells, terminal, pits: bs.pits, breach: Math.round(bs.breach), closedCells: bs.closedCells,
    falls: { n: falls.length, overJump: falls.filter((d) => d > JUMP).length, max: falls.length ? Math.max(...falls) : 0 }, gorgeCells: bs.gorge,
    tiles: { river: riverTiles, lake: lakeTiles, delta: deltaTiles, share: pct(riverTiles + lakeTiles + deltaTiles, land * CELL * CELL) },
    places: { all: places, withWater, crossed, lakesIn, wide },
  };
  void N;
  say(`\n## ${label}`);
  say(`  ${out.rivers} fiumi (sorgenti ${springs}, delta ${out.deltas}); dove finiscono: ${JSON.stringify(ends)}; dove arrivano, affluenti compresi: ${JSON.stringify(finals)}`);
  say(`  lunghezze in caselle ${JSON.stringify(out.lengths)}; larghezza alla fine ${JSON.stringify(widths)}; livelli che salgono a valle: ${rises}`);
  say(`  laghi ${out.lakes} (${lakeCells} celle, che non versano ${terminal}); conche piccole attraversate tagliando l'orlo ${out.pits} (${out.breach} livelli·cella); celle senza via d'uscita ${out.closedCells}`);
  say(`  salti oltre il gradino ${out.falls.n} (oltre il salto ${out.falls.overJump}, al più ${Math.round(out.falls.max)} livelli); celle di fiume in una gola (l'orlo di un lago tagliato) ${bs.gorge}`);
  say(`  caselle d'acqua: fiumi ${riverTiles}, laghi ${lakeTiles}, delta ${deltaTiles} (${out.tiles.share} della terra)`);
  say(`  luoghi ${places}: con acqua ${withWater} (${pct(withWater, places)}), attraversati da un fiume ${crossed} (${pct(crossed, places)}), con un lago ${lakesIn}, con un fiume di 4 caselle o più ${wide}`);
  return out;
}

function stat(xs: number[]) {
  if (!xs.length) return { n: 0 };
  const s = [...xs].sort((p, q) => p - q);
  return { n: s.length, min: s[0], p50: s[s.length >> 1], p90: s[Math.floor(s.length * 0.9)], max: s[s.length - 1], sum: s.reduce((p, q) => p + q, 0) };
}

report.sheet = describe(`il foglio di ${kind}, seme ${seed}`, input, b, cs);

// ------------------------------------------------------------------------------------------------ the water against the relief of the tiles

/**
 * The water against the relief of the tiles as the world has it today (the hills of the kernel, or the generator's true relief): the land
 * beside a river is its bank. Lower than the water, the river would spill: the bank is raised to it (the kernel's levels already do so
 * with the hills: the land is never under the water beside it), or the water lowered. Higher than a step over it, one does not climb out:
 * the valley is cut (the earth to move), and beyond four steps it is a gorge. Where the river's own tile stands over its water, its bed is cut.
 */
function againstRelief(cc: Courses): Record<string, unknown> {
  const W = cc.W;
  let riverTiles = 0, bedCut = 0, bedMax = 0, banks = 0, low = 0, lowMax = 0, raise = 0, steep = 0, cut = 0, cutMax = 0, gorge = 0;
  const level = (i: number) => k.relief.level(x0 + (i % W), y0 + Math.floor(i / W));
  for (let i = 0; i < W * W; i++) {
    if (cc.kind[i] !== 1 && cc.kind[i] !== 4) continue;
    riverTiles++;
    const g = level(i);
    if (g > cc.level[i]) (bedCut++, (bedMax = Math.max(bedMax, g - cc.level[i])));
    const x = i % W, y = Math.floor(i / W);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= W) continue;
      const j = ny * W + nx;
      if (cc.kind[j]) continue;
      if (input.sea[Math.floor(ny / CELL) * n + Math.floor(nx / CELL)]) continue;
      banks++;
      const over = level(j) - cc.level[i];
      if (over < 0) {
        low++;
        raise -= over;
        lowMax = Math.max(lowMax, -over);
      } else if (over > STEP) {
        steep++;
        cut += over - STEP;
        cutMax = Math.max(cutMax, over - STEP);
        if (over > 4 * STEP) gorge++;
      }
    }
  }
  const out = { riverTiles, bedCut, bedMax, banks, banksUnder: low, raise, raiseMax: lowMax, banksOverStep: steep, earth: cut, earthMax: cutMax, gorge };
  say(`
## il corso contro il rilievo delle caselle (${kind === 'collinare' ? 'le colline del kernel' : 'il rilievo vero del generatore'})`);
  say(`  caselle di fiume ${riverTiles}: col suolo sopra il pelo ${bedCut} (${pct(bedCut, riverTiles)}, al più ${bedMax} livelli: il letto si scava)`);
  say(`  lati di riva ${banks}: sotto il pelo ${low} (${pct(low, banks)}, al più ${lowMax} livelli: l'argine si alza di ${raise} livelli in tutto); oltre il gradino sopra il pelo ${steep} (${pct(steep, banks)}), oltre quattro gradini ${gorge}; la terra da togliere per la valle ${cut} livelli (al più ${cutMax} su una casella)`);
  return out;
}
const t1 = performance.now();
report.relief = againstRelief(cs);
say(`  (il rilievo delle caselle in ${((performance.now() - t1) / 1000).toFixed(0)} s)`);

// ------------------------------------------------------------------------------------------------ the seen land of a universe

for (const dir of seenDirs) {
  const name = path.basename(dir);
  const seen = await seenPlaces(dir);
  const inSheet = seen.filter(([cx, cy]) => cx >= -half && cy >= -half && cx < side - half && cy < side - half);
  const seenSet = new Set(inSheet.map(([cx, cy]) => `${cx},${cy}`));
  const blocked = new Uint8Array(n * n);
  for (let c = 0; c < n * n; c++) {
    const px = Math.floor((c % n) / PER) - half, py = Math.floor(Math.floor(c / n) / PER) - half;
    if (seenSet.has(`${px},${py}`)) blocked[c] = 1;
  }
  // The new water that would fall on the seen places, as the sheet routes it without them.
  const W = cs.W;
  let onSeen = 0;
  const seenHit = new Set<string>();
  for (let i = 0; i < W * W; i++) {
    if (!cs.kind[i]) continue;
    const px = Math.floor((i % W) / S) - half, py = Math.floor(Math.floor(i / W) / S) - half;
    if (seenSet.has(`${px},${py}`)) (onSeen++, seenHit.add(`${px},${py}`));
  }
  // The old rivers that leave the seen land: the draft's river on the border of a seen place whose neighbour across is not seen.
  const springs = new Map<number, number>();
  for (const [cx, cy] of inSheet) {
    const out4 = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => !seenSet.has(`${cx + dx},${cy + dy}`));
    if (!out4.length) continue;
    const o = originOf(k, cx, cy);
    for (const [dx, dy] of out4)
      for (let a = 0; a < S; a++) {
        const c = dx === 1 ? S - 1 : dx === -1 ? 0 : a, r = dy === 1 ? S - 1 : dy === -1 ? 0 : a;
        if (o[r * S + c] !== 'R') continue;
        const tx = cx * S + c + dx - x0, ty = cy * S + r + dy - y0;
        if (tx < 0 || ty < 0 || tx >= W || ty >= W) continue;
        const cell = Math.floor(ty / CELL) * n + Math.floor(tx / CELL);
        if (!blocked[cell] && !input.sea[cell]) springs.set(cell, params.riverQ);
      }
  }
  const around: SheetInput = { ...input, blocked, springs: [...springs].map(([cell, q]) => ({ cell, q })) };
  const ba = route(around, params);
  const ca = courses(around, ba, params);
  // Where the old rivers go on: the end of the river each spring's cell is on.
  const oldEnds: Record<string, number> = {};
  for (const cell of springs.keys()) {
    const rv = ba.rivers.find((r) => r.cells.includes(cell));
    let end = rv ? rv.end : 'non è un fiume';
    let cur = rv;
    for (let guard = 0; cur && guard < 1000 && cur.end === 'affluente'; guard++) {
      const next = ba.rivers.find((r) => r.cells.includes(cur!.into));
      if (!next) break;
      cur = next;
      end = cur.end;
    }
    oldEnds[end] = (oldEnds[end] ?? 0) + 1;
  }
  // The lakes the seen land holds back: lakes with a cell beside a seen one.
  const nb = (c: number) => [c - 1, c + 1, c - n, c + n].filter((u) => u >= 0 && u < n * n);
  const against = ba.lakes.filter((l) => l.cells.some((c) => nb(c).some((u) => blocked[u]))).length;
  say(`\n## il visto di ${name}: ${inSheet.length} luoghi nel foglio (${seen.length} in tutto)`);
  say(`  senza tenerne conto, l'acqua nuova cadrebbe su ${seenHit.size} luoghi visti (${onSeen} caselle)`);
  say(`  i fiumi vecchi che escono dal visto: ${springs.size} celle; girando attorno al visto, dove arrivano: ${JSON.stringify(oldEnds)}`);
  say(`  laghi contro il visto ${against}; celle chiuse dal visto senza via d'uscita ${ba.closedCells}`);
  report[`visto ${name}`] = { seen: seen.length, inSheet: inSheet.length, onSeen, seenHit: seenHit.size, oldExits: springs.size, oldEnds, lakesAgainst: against, around: describe(`il foglio girando attorno al visto di ${name}`, around, ba, ca) };
  if (foto) draw(around, ba, ca, path.join(foto, `prova-${kind}-${seed}-visto-${name}.png`), 1, blocked);
}

// ------------------------------------------------------------------------------------------------ the maps

function draw(inp: SheetInput, bs: Basins, cc: Courses, file: string, scale: number, seen?: Uint8Array, window?: [number, number, number]): void {
  const [wx0, wy0, wn] = window ?? [0, 0, cc.W];
  const w = wn * scale;
  const data = new Uint8ClampedArray(w * w * 4);
  let lo = Infinity, hi = -Infinity;
  for (let c = 0; c < inp.n * inp.n; c++) if (!inp.sea[c]) (lo = Math.min(lo, inp.elev[c])), (hi = Math.max(hi, inp.elev[c]));
  const n1 = inp.n;
  const elevAt = (x: number, y: number) => {
    const fx = Math.max(0, Math.min(n1 - 1.001, x / CELL - 0.5)), fy = Math.max(0, Math.min(n1 - 1.001, y / CELL - 0.5));
    const ix = Math.floor(fx), iy = Math.floor(fy), ax = fx - ix, ay = fy - iy;
    const e = (i: number, j: number) => inp.elev[Math.min(n1 - 1, j) * n1 + Math.min(n1 - 1, i)];
    return (e(ix, iy) * (1 - ax) + e(ix + 1, iy) * ax) * (1 - ay) + (e(ix, iy + 1) * (1 - ax) + e(ix + 1, iy + 1) * ax) * ay;
  };
  for (let y = 0; y < wn; y++)
    for (let x = 0; x < wn; x++) {
      const tx = wx0 + x, ty = wy0 + y;
      const i = ty * cc.W + tx;
      const cell = Math.floor(ty / CELL) * n1 + Math.floor(tx / CELL);
      let rgb: [number, number, number];
      const kd = cc.kind[i];
      if (inp.sea[cell] && !kd) rgb = [29, 63, 115];
      else if (kd === 2) rgb = bs.lakes[-2 - cc.of[i]]?.terminal ? [222, 226, 214] : [62, 175, 214];
      else if (kd === 3) rgb = [120, 190, 255];
      else if (kd === 4) rgb = [40, 220, 90];
      else if (kd === 1) {
        const lv = cc.level[i];
        // On a zoom the water is shaded by its level, so the steps show.
        const v = window ? Math.max(0, Math.min(1, (lv - lo) / Math.max(1, hi - lo))) : 0.4;
        rgb = [Math.round(30 + 60 * v), Math.round(90 + 90 * v), 255];
      } else {
        const v = hi > lo ? (elevAt(tx + 0.5, ty + 0.5) - lo) / (hi - lo) : 0.5;
        const g = Math.round(110 + 130 * v);
        rgb = [Math.round(g * 0.93), g, Math.round(g * 0.82)];
      }
      if (seen?.[cell]) rgb = [Math.round(rgb[0] * 0.45), Math.round(rgb[1] * 0.45), Math.round(rgb[2] * 0.45 + 20)];
      // The borders of the places.
      if (((tx % S) === 0 || (ty % S) === 0) && scale > 1) rgb = [Math.round(rgb[0] * 0.8), Math.round(rgb[1] * 0.8), Math.round(rgb[2] * 0.8)];
      for (let a = 0; a < scale; a++)
        for (let c = 0; c < scale; c++) {
          const p = ((y * scale + a) * w + x * scale + c) * 4;
          data[p] = rgb[0];
          data[p + 1] = rgb[1];
          data[p + 2] = rgb[2];
          data[p + 3] = 255;
        }
    }
  // The falls: a red mark at the step between their two cells; the rivers that leave the sheet or dry: a yellow mark at their last cell.
  const mark = (tx: number, ty: number, rgb: [number, number, number], r: number) => {
    for (let a = -r; a <= r; a++)
      for (let c = -r; c <= r; c++) {
        const x = (tx - wx0) * scale + c, y = (ty - wy0) * scale + a;
        if (x < 0 || y < 0 || x >= w || y >= w) continue;
        const p = (y * w + x) * 4;
        data[p] = rgb[0];
        data[p + 1] = rgb[1];
        data[p + 2] = rgb[2];
      }
  };
  const centre = (c: number): [number, number] => [(c % n1) * CELL + CELL / 2, Math.floor(c / n1) * CELL + CELL / 2];
  for (const f of bs.falls) {
    const [ax, ay] = centre(f.from), [bx, by] = centre(f.to);
    mark(Math.round((ax + bx) / 2), Math.round((ay + by) / 2), f.drop > JUMP ? [255, 30, 30] : [255, 150, 60], Math.max(1, scale));
  }
  for (const rv of bs.rivers)
    if (rv.end === 'secca' || rv.end === 'bordo' || rv.end === 'chiuso') {
      const [ex, ey] = centre(rv.cells[rv.cells.length - 1]);
      mark(Math.round(ex), Math.round(ey), rv.end === 'secca' ? [240, 210, 40] : [230, 60, 230], Math.max(1, scale));
    }
  writeFileSync(file, png({ w, h: w, data }));
}

if (foto) {
  draw(input, b, cs, path.join(foto, `prova-${kind}-${seed}.png`), 1);
  // A zoom: ten places around a point (by default the place of the sheet with the most river tiles in its square of ten).
  let zx = zoomAt[0], zy = zoomAt[1];
  if (!Number.isFinite(zx) || !Number.isFinite(zy)) {
    let best = -1;
    for (let py = 0; py + 10 <= side; py += 2)
      for (let px = 0; px + 10 <= side; px += 2) {
        let count = 0;
        for (let y = py * S; y < (py + 10) * S; y += 2) for (let x = px * S; x < (px + 10) * S; x += 2) if (cs.kind[y * cs.W + x] === 1) count++;
        if (count > best) (best = count), (zx = px - half), (zy = py - half);
      }
  }
  const wx = (zx + half) * S, wy = (zy + half) * S;
  draw(input, b, cs, path.join(foto, `prova-${kind}-${seed}-zoom.png`), 3, undefined, [wx, wy, Math.min(10 * S, cs.W - wx, cs.W - wy)]);
  say(`\n  le carte in ${foto} (lo zoom dai luoghi ${zx},${zy})`);
}

if (json) {
  mkdirSync(path.dirname(json), { recursive: true });
  writeFileSync(json, JSON.stringify(report, null, 1) + '\n');
}
process.exit(0);
