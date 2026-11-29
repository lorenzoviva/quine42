// The coherence of a complex's facades in numbers (T593, M3; docs/design/strutture-modulari.md § 14.4, ADR-0299): what the eye reads as
// «one building», ported from the fifth trial (lab/strutture-modulari/coerenti/coerenza.ts, T568) so that the kernel can hold a typology to
// it (`proveTypology` in complex.ts). Measured on the voxels of a complex before the stretch to the universe's storeys (bays of 32 × 32 × 32).
//
// On every side of a bay of a building that gives onto the open (a street, a yard, the air over a lower neighbour; never a party wall), the
// visible surface (the first solid voxel from outside, nine voxels deep at most) of every storey, the slab's two rows aside. The openings on
// it: the windows (patches of glass, four-connected, six voxels at least) and the doors (patches with nothing behind them, from the floor,
// eighteen voxels high and eight to twenty-four wide). Then:
//
// - `aligned`: of the windows with a storey over or under them on that side, the share with an opening over and under it that overlaps it by
//   half its width: the windows one over the other;
// - `rhythm`: of the rows of a facade (a building, a side, a storey, three bays or more), the share whose bays all repeat one layout (the
//   centres of their openings within two voxels);
// - `filled`: of the sides on the open, the share with an opening;
// - `shapes`: the kinds of window of a building (width × height, by two voxels), on average;
// - `colours`: the colours of a building's facades that make 15 % of them or more, glass aside and a colour's shades one colour, on average.
//
// Two choices of the measure (`CoherenceOptions`, T593): the storeys it starts from (a ground of shops or of pilotis is not a row of windows),
// and the bays of a stair core, whose windows are its own by design (the stairwell) and count for neither the rhythm nor the shapes.

import type { Grid3, PaletteEntry } from '../mj/engine';
import { BAY, STOREY } from './bricks';

const C = BAY, H = STOREY;
const GLASS = /vetr|glass|finestr|window|oblò|lucernar/i;
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

/** A building as the measure reads it: its columns of bays, `top` the layer of its roof (the storeys under it). */
export interface MeasuredBuilding {
  columns: ReadonlyArray<{ x: number; y: number; top: number }>;
}

export interface Coherence {
  buildings: number;
  windows: number;
  doors: number;
  /** Null where no window has a storey over or under it on its side (houses of one storey). */
  aligned: number | null;
  /** Null where no facade has a row of three bays. */
  rhythm: number | null;
  rows: number;
  filled: number;
  shapes: number;
  colours: number;
}

interface Opening {
  b: number;
  d: number;
  line: number;
  along: number;
  z: number;
  door: boolean;
  u0: number;
  u1: number;
  h0: number;
  h1: number;
}

const rgb = (hex: string | undefined): [number, number, number] => {
  const n = parseInt((hex ?? '808080').replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export interface CoherenceOptions {
  /** The lowest storey measured (default 0). */
  from?: number;
  /** Whether the bay at (x, y, z) is of a stair core. */
  core?: (x: number, y: number, z: number) => boolean;
}

/** The coherence of the facades of `buildings` on a grid of `X × Y` bays (voxels at 32 a bay and a storey). */
export function facadeCoherence(g: Grid3, palette: Record<string, PaletteEntry>, X: number, Y: number, buildings: readonly MeasuredBuilding[], o: CoherenceOptions = {}): Coherence {
  const from = o.from ?? 0;
  const core = o.core ?? (() => false);
  const bmap = new Int32Array(X * Y).fill(-1);
  const tops = new Int32Array(X * Y);
  buildings.forEach((b, i) => b.columns.forEach((c) => ((bmap[c.x + c.y * X] = i), (tops[c.x + c.y * X] = c.top))));
  const glass = new Uint8Array(g.alphabet.length);
  g.alphabet.forEach((ch, i) => (glass[i] = GLASS.test(palette[ch]?.name ?? '') ? 1 : 0));
  const at = (x: number, y: number, z: number) => (x < 0 || y < 0 || z < 0 || x >= g.X || y >= g.Y || z >= g.Z ? 0 : g.cells[x + y * g.X + z * g.X * g.Y]);
  const openings: Opening[] = [];
  const exposed = new Set<string>();
  let sides = 0, withOpening = 0;
  const colourCount = buildings.map(() => new Map<number, number>());
  for (let bi = 0; bi < buildings.length; bi++)
    for (const c of buildings[bi].columns)
      for (let d = 0; d < 4; d++) {
        const nx = c.x + DX[d], ny = c.y + DY[d];
        const inside = nx >= 0 && ny >= 0 && nx < X && ny < Y;
        const nb = inside ? bmap[nx + ny * X] : -1;
        if (nb === bi) continue;
        for (let z = from; z < c.top; z++) {
          if (nb >= 0 && tops[nx + ny * X] > z) continue;
          exposed.add(`${bi}|${d}|${c.x}|${c.y}|${z}`);
          sides++;
          // The visible surface of this side at this storey (-1 nothing within reach: an opening): u along the side, h up the storey.
          const surf = new Int32Array(C * H).fill(-1);
          for (let h = 2; h < H; h++)
            for (let u = 0; u < C; u++) {
              for (let v = 0; v < 9; v++) {
                const [x, y] = d === 3 ? [c.x * C + u, c.y * C + v] : d === 1 ? [c.x * C + u, c.y * C + C - 1 - v] : d === 2 ? [c.x * C + v, c.y * C + u] : [c.x * C + C - 1 - v, c.y * C + u];
                const code = at(x, y, z * H + h);
                if (code) {
                  surf[u + h * C] = code;
                  break;
                }
              }
              const code = surf[u + h * C];
              if (code > 0 && !glass[code]) colourCount[bi].set(code, (colourCount[bi].get(code) ?? 0) + 1);
            }
          // Patches of glass (windows) and of nothing from the floor up (doors).
          const seen = new Uint8Array(C * H);
          let any = false;
          const isGlass = (k: number) => surf[k] > 0 && glass[surf[k]] === 1;
          const isHole = (k: number) => surf[k] < 0;
          for (let i = 2 * C; i < C * H; i++) {
            const kind = isGlass(i) ? 'glass' : isHole(i) ? 'hole' : undefined;
            if (seen[i] || !kind) continue;
            const same = kind === 'glass' ? isGlass : isHole;
            const stack = [i];
            seen[i] = 1;
            let n = 0, u0 = C, u1 = -1, h0 = H, h1 = -1;
            while (stack.length) {
              const j = stack.pop()!;
              n++;
              const u = j % C, h = Math.floor(j / C);
              u0 = Math.min(u0, u), u1 = Math.max(u1, u), h0 = Math.min(h0, h), h1 = Math.max(h1, h);
              for (const [du, dh] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const uu = u + du, hh = h + dh;
                if (uu < 0 || hh < 2 || uu >= C || hh >= H) continue;
                const k = uu + hh * C;
                if (!seen[k] && same(k)) (seen[k] = 1), stack.push(k);
              }
            }
            const door = kind === 'hole';
            if (door ? !(h0 <= 3 && h1 - h0 + 1 >= 18 && u1 - u0 + 1 >= 8 && u1 - u0 + 1 <= 24) : n < 6) continue;
            any = true;
            openings.push({ b: bi, d, line: d % 2 === 0 ? c.x : c.y, along: d % 2 === 0 ? c.y : c.x, z, door, u0, u1, h0, h1 });
          }
          if (any) withOpening++;
        }
      }
  const key = (o: { b: number; d: number; line: number; along: number }, z: number) => `${o.b}|${o.d}|${o.line}|${o.along}|${z}`;
  const byPlace = new Map<string, Opening[]>();
  for (const o of openings) byPlace.set(key(o, o.z), [...(byPlace.get(key(o, o.z)) ?? []), o]);
  const colOf = (o: Opening) => (o.d % 2 === 0 ? [o.line, o.along] : [o.along, o.line]);
  const overlaps = (a: Opening, b: Opening) => Math.min(a.u1, b.u1) - Math.max(a.u0, b.u0) + 1 >= 0.5 * Math.min(a.u1 - a.u0 + 1, b.u1 - b.u0 + 1);
  // Aligned: every window against the storeys over and under it on its side.
  let withNeighbour = 0, aligned = 0;
  const windows = openings.filter((o) => !o.door);
  for (const w of windows) {
    const [x, y] = colOf(w);
    const others = [w.z - 1, w.z + 1].filter((z) => z >= from && exposed.has(`${w.b}|${w.d}|${x}|${y}|${z}`));
    if (!others.length) continue;
    withNeighbour++;
    if (others.every((z) => (byPlace.get(key(w, z)) ?? []).some((o) => overlaps(w, o)))) aligned++;
  }
  // Rhythm: the bays of a row of a facade repeat one layout.
  const rowBays = new Map<string, Map<number, number[]>>();
  for (const k of exposed) {
    const [b, d, x, y, z] = k.split('|').map(Number);
    if (core(x, y, z)) continue;
    const line = d % 2 === 0 ? x : y, along = d % 2 === 0 ? y : x;
    const rk = `${b}|${d}|${line}|${z}`;
    if (!rowBays.has(rk)) rowBays.set(rk, new Map());
    const centres = (byPlace.get(`${b}|${d}|${line}|${along}|${z}`) ?? []).map((o) => (o.u0 + o.u1) / 2).sort((p, q) => p - q);
    rowBays.get(rk)!.set(along, centres);
  }
  let rows = 0, regular = 0;
  for (const bays of rowBays.values()) {
    if (bays.size < 3) continue;
    rows++;
    const layouts = [...bays.values()];
    const ref = layouts[0];
    if (ref.length > 0 && layouts.every((l) => l.length === ref.length && l.every((cx, i) => Math.abs(cx - ref[i]) <= 2))) regular++;
  }
  // Shapes and colours per building.
  const shapes = buildings.map((_b, i) => new Set(windows.filter((w) => w.b === i && !core(...(colOf(w) as [number, number]), w.z)).map((w) => `${(w.u1 - w.u0 + 1) >> 1}x${(w.h1 - w.h0 + 1) >> 1}`)).size);
  const withWindows = shapes.filter((n) => n > 0);
  const colours = colourCount.map((m) => {
    const total = [...m.values()].reduce((a, b) => a + b, 0);
    if (!total) return 0;
    // A colour and its shades (within 64 on the three channels together) are one family: the grain of a wall is not another colour.
    const fams: Array<{ rgb: [number, number, number]; n: number }> = [];
    for (const [code, n] of [...m].sort((a, b) => b[1] - a[1])) {
      const c = rgb(palette[g.alphabet[code]]?.color);
      const f = fams.find((q) => Math.abs(q.rgb[0] - c[0]) + Math.abs(q.rgb[1] - c[1]) + Math.abs(q.rgb[2] - c[2]) < 64);
      if (f) f.n += n;
      else fams.push({ rgb: c, n });
    }
    return fams.filter((f) => f.n / total >= 0.15).length;
  });
  const withSurface = colours.filter((n) => n > 0);
  const r = (v: number) => Math.round(1000 * v) / 1000;
  const mean = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
  return {
    buildings: buildings.length,
    windows: windows.length,
    doors: openings.length - windows.length,
    aligned: withNeighbour ? r(aligned / withNeighbour) : null,
    rhythm: rows ? r(regular / rows) : null,
    rows,
    filled: r(sides ? withOpening / sides : 0),
    shapes: r(mean(withWindows)),
    colours: r(mean(withSurface)),
  };
}
