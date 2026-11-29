// The coherence of a district in numbers (T568, the author's point 4): what the eye reads as «one building», measured the same way on the
// voxels of T543's districts, of T559's and of this trial's, every trial with its own buildings (T543: its palazzi, columns of the same height
// side by side; T559: the buildings of its massings, apart; T568: the layer of the buildings).
//
// On every side of a bay of a building that gives onto the open (a street, a yard, the air over a lower neighbour; never a party wall), the
// visible surface (the first solid voxel from outside, eight voxels deep at most) of every storey, the slab's two rows aside. The openings
// on it: the windows (patches of glass, four-connected, six voxels at least) and the doors (patches with nothing behind them, from the floor,
// eighteen voxels high and eight wide at least). Then:
//
// - `aligned`: of the windows with a storey over or under them on that side, the share with an opening over and under it (a window, or a
//   door on the ground) that overlaps it by half its width: the windows one over the other;
// - `rhythm`: of the rows of a facade (a building, a side, a storey, three bays or more), the share whose bays all repeat one layout (the
//   centres of their openings within two voxels): the bays at one step, none skipped, none different;
// - `filled`: of the sides on the open, the share with an opening;
// - `shapes`: the kinds of window of a building (width × height, by two voxels), on average;
// - `colours`: the colours of a building's facades that make 15 % of them or more, glass aside and a colour's shades (the grain of a
//   brick, of a stone) one colour, on average: its palette;
// - `pitched`, `flat`: the shares of the buildings whose top is a roof (something solid ten voxels over the slab on most of it) or flat;
// - `between`: how far apart the buildings of a district are in colour (0 the same, 1 nothing in common), on average over pairs;
// - the premises of the mass for the setting (`premisesOf`): the storeys, the buildings that touch another, the gap to the nearest, the
//   green of the open ground, the footprint, the density.

import type { Grid3, PaletteEntry } from '../../../src/mj/engine';

export interface SceneBuilding {
  columns: Array<{ x: number; y: number; top: number }>;
}

export interface Scene {
  grid: Grid3;
  palette: Record<string, PaletteEntry>;
  /** Bays of the grid along x and y (the bay is 32 × 32 × 32 voxels). */
  X: number;
  Y: number;
  buildings: SceneBuilding[];
}

const C = 32, H = 32;
const GLASS = /vetr|glass|finestr|window|oblò|lucernar/i;
const GREEN = /prato|giardin|erba|grass|siepe/i;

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

export interface Coherence {
  buildings: number;
  windows: number;
  doors: number;
  /** Null where no window has a storey over or under it on its side (houses of one storey). */
  aligned: number | null;
  rhythm: number | null;
  rows: number;
  filled: number;
  shapes: number;
  colours: number;
  pitched: number;
  flat: number;
  between: number;
}

const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
const rgb = (hex: string | undefined): [number, number, number] => {
  const n = parseInt(hex ?? '808080', 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export function coherenceOf(s: Scene): Coherence {
  const { grid: g, X, Y } = s;
  const bmap = new Int32Array(X * Y).fill(-1);
  const tops = new Int32Array(X * Y);
  s.buildings.forEach((b, i) => b.columns.forEach((c) => ((bmap[c.x + c.y * X] = i), (tops[c.x + c.y * X] = c.top))));
  const glass = new Uint8Array(g.alphabet.length);
  g.alphabet.forEach((ch, i) => (glass[i] = GLASS.test(s.palette[ch]?.name ?? '') ? 1 : 0));
  const at = (x: number, y: number, z: number) => (x < 0 || y < 0 || z < 0 || x >= g.X || y >= g.Y || z >= g.Z ? 0 : g.cells[x + y * g.X + z * g.X * g.Y]);
  const openings: Opening[] = [];
  const exposed = new Set<string>();
  let sides = 0, withOpening = 0;
  const colourCount = s.buildings.map(() => new Map<number, number>());
  for (let bi = 0; bi < s.buildings.length; bi++)
    for (const c of s.buildings[bi].columns)
      for (let d = 0; d < 4; d++) {
        const nx = c.x + DX[d], ny = c.y + DY[d];
        const inside = nx >= 0 && ny >= 0 && nx < X && ny < Y;
        const nb = inside ? bmap[nx + ny * X] : -1;
        if (nb === bi) continue;
        for (let z = 0; z < c.top; z++) {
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
          for (let i = 2 * C; i < C * H; i++) {
            const isGlass = (k: number) => surf[k] > 0 && glass[surf[k]] === 1;
            const isHole = (k: number) => surf[k] < 0;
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
                if (!seen[k] && same(k)) seen[k] = 1, stack.push(k);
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
    const others = [w.z - 1, w.z + 1].filter((z) => z >= 0 && exposed.has(`${w.b}|${w.d}|${x}|${y}|${z}`));
    if (!others.length) continue;
    withNeighbour++;
    if (others.every((z) => (byPlace.get(key(w, z)) ?? []).some((o) => overlaps(w, o)))) aligned++;
  }
  // Rhythm: the bays of a row of a facade repeat one layout.
  const rowBays = new Map<string, Map<number, number[]>>();
  for (const k of exposed) {
    const [b, d, x, y, z] = k.split('|').map(Number);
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
    if (layouts.every((l) => l.length === ref.length && l.every((cx, i) => Math.abs(cx - ref[i]) <= 2)) && ref.length > 0) regular++;
  }
  // Shapes and colours per building.
  const shapes = s.buildings.map((_b, i) => new Set(windows.filter((w) => w.b === i).map((w) => `${(w.u1 - w.u0 + 1) >> 1}x${(w.h1 - w.h0 + 1) >> 1}`)).size);
  const withWindows = shapes.filter((n) => n > 0);
  const families = colourCount.map((m) => {
    const total = [...m.values()].reduce((a, b) => a + b, 0);
    if (!total) return [] as Array<{ rgb: [number, number, number]; n: number }>;
    // A colour and its shades (within 64 on the three channels together) are one family: the grain of a wall is not another colour.
    const fams: Array<{ rgb: [number, number, number]; n: number }> = [];
    for (const [code, n] of [...m].sort((a, b) => b[1] - a[1])) {
      const c = rgb(s.palette[g.alphabet[code]]?.color);
      const f = fams.find((q) => Math.abs(q.rgb[0] - c[0]) + Math.abs(q.rgb[1] - c[1]) + Math.abs(q.rgb[2] - c[2]) < 64);
      if (f) f.n += n;
      else fams.push({ rgb: c, n });
    }
    return fams.map((f) => ({ ...f, n: f.n / total }));
  });
  const colours = families.map((fs) => fs.filter((f) => f.n >= 0.15).length);
  const withSurface = colours.filter((n) => n > 0);
  // Roofs: something solid ten voxels over the slab at the column's top, on most of the building's top.
  let pitched = 0, flat = 0;
  for (const b of s.buildings) {
    let covered = 0;
    for (const c of b.columns) {
      let n = 0;
      for (let y = 0; y < C; y += 2)
        for (let x = 0; x < C; x += 2)
          for (let z = c.top * H + 10; z < Math.min(g.Z, c.top * H + 2 * H); z++)
            if (at(c.x * C + x, c.y * C + y, z)) {
              n++;
              break;
            }
      if (n >= 0.6 * (C / 2) * (C / 2)) covered++;
    }
    if (covered >= b.columns.length / 2) pitched++;
    else flat++;
  }
  // Between buildings: the colours of their facades.
  let pairs = 0, dist = 0;
  const spreads = colourCount.map((m) => {
    const total = [...m.values()].reduce((a, b) => a + b, 0) || 1;
    return new Map([...m].map(([k, v]) => [k, v / total]));
  });
  for (let i = 0; i < spreads.length; i++)
    for (let j = i + 1; j < spreads.length; j++) {
      if (!colours[i] || !colours[j]) continue;
      let d = 0;
      for (const k of new Set([...spreads[i].keys(), ...spreads[j].keys()])) d += Math.abs((spreads[i].get(k) ?? 0) - (spreads[j].get(k) ?? 0));
      dist += d / 2;
      pairs++;
    }
  const r = (v: number) => Math.round(1000 * v) / 1000;
  return {
    buildings: s.buildings.length,
    windows: windows.length,
    doors: openings.length - windows.length,
    aligned: withNeighbour ? r(aligned / withNeighbour) : null,
    rhythm: rows ? r(regular / rows) : null,
    rows,
    filled: r(sides ? withOpening / sides : 0),
    shapes: r(withWindows.length ? withWindows.reduce((a, b) => a + b, 0) / withWindows.length : 0),
    colours: r(withSurface.length ? withSurface.reduce((a, b) => a + b, 0) / withSurface.length : 0),
    pitched: r(s.buildings.length ? pitched / s.buildings.length : 0),
    flat: r(s.buildings.length ? flat / s.buildings.length : 0),
    between: r(pairs ? dist / pairs : 0),
  };
}

export interface Premises {
  buildings: number;
  /** Storeys of rooms: the most, and on average. */
  maxStoreys: number;
  meanStoreys: number;
  /** The share of buildings with a column beside a column of another building. */
  touching: number;
  /** The gap from a building to the nearest other one (bays of open ground between them; 0 touching), on average. */
  gap: number;
  /** The green of the ground (grass, gardens) on the open ground, and the open ground on the whole. */
  green: number;
  footprint: number;
  density: number;
}

/** The premises of a mass (the author: how many buildings, how tall, how close, how much room around them). */
export function premisesOf(s: Scene): Premises {
  const { X, Y, grid: g } = s;
  const bmap = new Int32Array(X * Y).fill(-1);
  s.buildings.forEach((b, i) => b.columns.forEach((c) => (bmap[c.x + c.y * X] = i)));
  const storeys = s.buildings.map((b) => Math.max(...b.columns.map((c) => c.top)));
  let touching = 0, gapSum = 0, gapN = 0;
  s.buildings.forEach((b, i) => {
    let touch = false, nearest = Infinity;
    for (const c of b.columns)
      for (let j = 0; j < s.buildings.length; j++) {
        if (j === i) continue;
        for (const o of s.buildings[j].columns) {
          if (Math.abs(o.x - c.x) + Math.abs(o.y - c.y) === 1) touch = true;
          nearest = Math.min(nearest, Math.max(Math.abs(o.x - c.x), Math.abs(o.y - c.y)) - 1);
        }
      }
    if (touch) touching++;
    if (nearest < Infinity) (gapSum += Math.max(0, nearest)), gapN++;
  });
  const green = new Uint8Array(g.alphabet.length);
  g.alphabet.forEach((ch, i) => (green[i] = GREEN.test(s.palette[ch]?.name ?? '') ? 1 : 0));
  let open = 0, grass = 0, built = 0, all = 0;
  for (let by = 1; by < Y - 1; by++)
    for (let bx = 1; bx < X - 1; bx++) {
      all++;
      if (bmap[bx + by * X] >= 0) {
        built++;
        continue;
      }
      for (let y = 0; y < C; y += 4)
        for (let x = 0; x < C; x += 4) {
          open++;
          if (green[g.cells[bx * C + x + (by * C + y) * g.X]]) grass++;
        }
    }
  const r = (v: number) => Math.round(1000 * v) / 1000;
  return {
    buildings: s.buildings.length,
    maxStoreys: storeys.length ? Math.max(...storeys) : 0,
    meanStoreys: r(storeys.length ? storeys.reduce((a, b) => a + b, 0) / storeys.length : 0),
    touching: r(s.buildings.length ? touching / s.buildings.length : 0),
    gap: r(gapN ? gapSum / gapN : 0),
    green: r(open ? grass / open : 0),
    footprint: r(s.buildings.length ? s.buildings.reduce((a, b) => a + b.columns.length, 0) / s.buildings.length : 0),
    density: r(all ? built / all : 0),
  };
}

/**
 * T543's palazzi from its massing: the columns of rooms (or of a core) of the same height, side by side (the palazzo as T543's massing makes
 * it); the column's top the layers of rooms. T559's buildings: the columns of rooms side by side (its massings keep them apart).
 */
export function buildingsByHeight(X: number, Y: number, top: (x: number, y: number) => number, sameHeight: boolean): SceneBuilding[] {
  const seen = new Uint8Array(X * Y);
  const out: SceneBuilding[] = [];
  for (let y = 0; y < Y; y++)
    for (let x = 0; x < X; x++) {
      const t = top(x, y);
      if (seen[x + y * X] || t <= 0) continue;
      const cols: SceneBuilding['columns'] = [];
      const stack = [[x, y]];
      seen[x + y * X] = 1;
      while (stack.length) {
        const [cx, cy] = stack.pop()!;
        const ct = top(cx, cy);
        cols.push({ x: cx, y: cy, top: ct });
        for (let d = 0; d < 4; d++) {
          const nx = cx + DX[d], ny = cy + DY[d];
          if (nx < 0 || ny < 0 || nx >= X || ny >= Y || seen[nx + ny * X]) continue;
          const nt = top(nx, ny);
          if (nt <= 0 || (sameHeight && nt !== ct)) continue;
          seen[nx + ny * X] = 1;
          stack.push([nx, ny]);
        }
      }
      out.push({ columns: cols });
    }
  return out;
}
