// T698, the prototype of docs/design/idrografia.md § 4: the hydrography of a sheet, from the relief to the springs, the rivers, the lakes and
// the mouths. Lab only: no file of the game imports it. Pure and deterministic: what it is given (the elevation, the sea, the rain of every cell
// of the sheet, the seen land and the old rivers that leave it) and the seed decide everything, never the order in which things are asked.
//
// Two scales, as the chain of the scales wants (docs/design/catena-delle-scale.md § 2.4: prepare, run, read, check, deliver):
// - the **basins** (`route`), on the sheet's cells (a third of a place): a priority flood from the sea (Barnes 2014) gives every cell the
//   cell its water goes to and the level it lies at (never lower downstream: a hollow fills to its rim, and that is a lake); the rain of the
//   climate, less what a dry land takes back, adds up downstream into the discharge; where it reaches a stream's, a river runs, from its
//   spring to the sea, to a lake, or to where a desert drinks it;
// - the **courses** (`courses`), on the tiles: each river's line through its cells, smoothed and meandering, as wide as its discharge, its
//   water at the level of its cell (a step where the level drops: a rapid within a step, a fall beyond it); the lakes on the tiles of their
//   hollow under their level; the deltas where a large river meets the sea on a flat coast.

/** Levels a body walks between two tiles (`STEP` of network.ts) and the earth's jump (`JUMP`): a fall beyond it is not swum up. */
export const STEP = 2;
export const JUMP = 4;

export interface SheetInput {
  /** Cells a side of the sheet, and tiles a side of a cell. */
  n: number;
  cell: number;
  /** The first tile of the sheet (its corner), in tiles of the world. */
  x0: number;
  y0: number;
  /** The land's level in every cell (the lowest of its samples), in levels. */
  elev: Float32Array;
  /** 1 where the cell is the open sea: the water's way out. */
  sea: Uint8Array;
  /** How wet the climate of the cell is, 0..1 (the generator's humidity). */
  rain: Float32Array;
  /** Cells no new water runs on (the seen land, § 5 of the study): neither crossed nor flowed into. */
  blocked?: Uint8Array;
  /** Water that comes in at a cell (an old river that leaves the seen land), in cells of full rain. */
  springs?: ReadonlyArray<{ cell: number; q: number }>;
  seaLevel: number;
  /** Whether the water may leave by the sheet's edge (the next sheet takes it); else the edge is a divide. */
  borderOutlet: boolean;
  seed: number;
}

export interface Params {
  /** The discharge from which water is a stream, in cells of full rain (a cell is `cell`² tiles). */
  riverQ: number;
  /** A hollow is a lake from this many levels deep and this many cells. */
  lakeDepth: number;
  lakeCells: number;
  /**
   * The deepest a lake lies, in levels over its lowest cell: a hollow deeper than that (a plain shut by massifs) is a lake only that deep, and
   * its river cuts the rim down to it (a gorge), as a river older than the mountains does.
   */
  lakeMax: number;
  /** What a cell of dry land takes back from what crosses it, as a share of a cell of full rain, times its dryness (1 − rain). */
  evaporation: number;
  /** A river splits into a delta at the sea from this discharge, where its last cells are within `deltaRise` levels of the sea. */
  deltaQ: number;
  deltaRise: number;
  /** The widest river, in tiles; a stream is one tile. */
  maxWidth: number;
  /** How far a course wanders from its cells' line, at most, in tiles. */
  meander: number;
  /**
   * A small relief of the seed added to the cells' for the flood alone (levels): on a flat the water finds a way that winds as a plain's does,
   * not the straight line of the flood's order. The water may then lie up to that much over the ground: its bed is cut by as much.
   */
  jitter: number;
}

/** The parameters of the prototype for a temperate continent; a world of the dry lands has less rain and more evaporation (§ 4.6). */
export const PARAMS: Params = { riverQ: 24, lakeDepth: 2, lakeCells: 3, lakeMax: 8, evaporation: 0.35, deltaQ: 220, deltaRise: 2, maxWidth: 7, meander: 2, jitter: 1.5 };

export type RiverEnd = 'mare' | 'lago' | 'affluente' | 'bordo' | 'secca' | 'chiuso';

export interface Lake {
  id: number;
  cells: number[];
  /** Its water's level (the rim's lowest, where it spills; lower for a lake that does not spill). */
  level: number;
  depth: number;
  /** The cell it spills from (its water goes on), or -1 for a lake that keeps its water (the dry lands take more than comes in). */
  outlet: number;
  terminal: boolean;
}

export interface River {
  /** Its cells, from the spring (or where it leaves a lake) to its last cell (the one before the sea, the lake, the river it joins). */
  cells: number[];
  end: RiverEnd;
  /** The cell it ends into (the sea, the lake's, the river's), or -1. */
  into: number;
}

export interface Basins {
  n: number;
  filled: Float32Array;
  /** The water's level on every cell (levels): the flood's, a lake's, never higher than any cell upstream (the rim of a deep lake cut). */
  water: Float32Array;
  /** Cells of a river where the water lies under the flood's level: the rim of a lake cut down (a gorge), in levels. */
  gorge: number;
  receiver: Int32Array;
  q: Float32Array;
  lakeOf: Int32Array;
  lakes: Lake[];
  rivers: River[];
  /** Small hollows that hold no lake: the river crosses them by cutting their rim (`breach`, levels of earth). */
  pits: number;
  breach: number;
  /** Cells whose water has no way out but a hollow of their own (enclosed by the seen land or by the edge). */
  closedCells: number;
  falls: Array<{ from: number; to: number; drop: number }>;
  deltas: number[];
  /** The cells whose water leaves by the sheet's edge. */
  outByEdge: number;
}

/** A binary heap of cells by level, ties by the order they came in (the flats drain in the order the flood reached them). */
class Heap {
  private k: number[] = [];
  private s: number[] = [];
  private c: number[] = [];
  get size(): number {
    return this.c.length;
  }
  private less(i: number, j: number): boolean {
    return this.k[i] < this.k[j] || (this.k[i] === this.k[j] && this.s[i] < this.s[j]);
  }
  private swap(i: number, j: number): void {
    [this.k[i], this.k[j]] = [this.k[j], this.k[i]];
    [this.s[i], this.s[j]] = [this.s[j], this.s[i]];
    [this.c[i], this.c[j]] = [this.c[j], this.c[i]];
  }
  push(key: number, seq: number, cell: number): void {
    this.k.push(key);
    this.s.push(seq);
    this.c.push(cell);
    for (let i = this.c.length - 1; i > 0; ) {
      const p = (i - 1) >> 1;
      if (!this.less(i, p)) break;
      this.swap(i, p);
      i = p;
    }
  }
  pop(): number {
    const top = this.c[0];
    const last = this.c.length - 1;
    this.swap(0, last);
    this.k.pop();
    this.s.pop();
    this.c.pop();
    for (let i = 0; ; ) {
      const l = 2 * i + 1, r = l + 1;
      let m = i;
      if (l < this.c.length && this.less(l, m)) m = l;
      if (r < this.c.length && this.less(r, m)) m = r;
      if (m === i) break;
      this.swap(i, m);
      i = m;
    }
    return top;
  }
}

const near4 = (n: number, c: number): number[] => {
  const x = c % n, y = (c - x) / n;
  const out: number[] = [];
  if (x > 0) out.push(c - 1);
  if (x < n - 1) out.push(c + 1);
  if (y > 0) out.push(c - n);
  if (y < n - 1) out.push(c + n);
  return out;
};

/** The eight neighbours: the water of a cell may go to a corner too (the courses are drawn smooth over the cells, never along their sides). */
const near8 = (n: number, c: number): number[] => {
  const x = c % n, y = (c - x) / n;
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < n && ny < n) out.push(ny * n + nx);
    }
  return out;
};

/** The basins of a sheet: where the water of every cell goes, the levels, the discharge, the lakes, the rivers, the falls, the deltas. */
export function route(inp: SheetInput, p: Params = PARAMS): Basins {
  const { n } = inp;
  const N = n * n;
  // The relief the flood reads: the cells' own, and the seed's small one over it (a value noise of four cells).
  const elev = new Float32Array(N);
  for (let c = 0; c < N; c++) elev[c] = inp.elev[c] + (p.jitter ? p.jitter * (valueNoise(inp.seed, (inp.x0 / inp.cell + (c % n)) / 4, (inp.y0 / inp.cell + Math.floor(c / n)) / 4) - 0.5) : 0);
  const filled = new Float32Array(N).fill(NaN);
  const receiver = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  const order: number[] = [];
  const heap = new Heap();
  let seq = 0;
  const blocked = (c: number) => !!inp.blocked?.[c];
  for (let c = 0; c < N; c++) {
    if (blocked(c)) closed[c] = 1;
    else if (inp.sea[c]) {
      closed[c] = 1;
      filled[c] = inp.seaLevel;
      heap.push(inp.seaLevel, seq++, c);
    }
  }
  let outByEdge = 0;
  if (inp.borderOutlet)
    for (let c = 0; c < N; c++) {
      const x = c % n, y = (c - x) / n;
      if (closed[c] || (x > 0 && y > 0 && x < n - 1 && y < n - 1)) continue;
      closed[c] = 1;
      filled[c] = Math.max(elev[c], inp.seaLevel);
      receiver[c] = -2;
      outByEdge++;
      heap.push(filled[c], seq++, c);
    }
  // The flood: from the ways out, the lowest first; a cell takes the level of the one it was reached from if it lies lower (a hollow).
  let closedCells = 0;
  for (;;) {
    while (heap.size) {
      const c = heap.pop();
      order.push(c);
      for (const u of near8(n, c)) {
        if (closed[u]) continue;
        closed[u] = 1;
        filled[u] = Math.max(elev[u], filled[c]);
        receiver[u] = c;
        heap.push(filled[u], seq++, u);
      }
    }
    // What the flood never reached has no way out (enclosed by the seen land, or by a divide): its lowest cell keeps its water.
    let low = -1;
    for (let c = 0; c < N; c++) if (!closed[c] && (low < 0 || elev[c] < elev[low])) low = c;
    if (low < 0) break;
    closed[low] = 1;
    filled[low] = elev[low];
    receiver[low] = -3;
    closedCells++;
    heap.push(filled[low], seq++, low);
  }
  // The hollows: cells lying under the level the flood gives them.
  const lakeOf = new Int32Array(N).fill(-1);
  const lakes: Lake[] = [];
  let pits = 0, breach = 0;
  const seen = new Uint8Array(N);
  for (let s = 0; s < N; s++) {
    if (seen[s] || blocked(s) || inp.sea[s] || !(filled[s] - elev[s] >= 0.5)) continue;
    const cells = [s];
    seen[s] = 1;
    let depth = 0;
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      depth = Math.max(depth, filled[c] - elev[c]);
      for (const u of near4(n, c)) {
        if (seen[u] || blocked(u) || inp.sea[u] || !(filled[u] - elev[u] >= 0.5)) continue;
        seen[u] = 1;
        cells.push(u);
      }
    }
    if (depth >= p.lakeDepth && cells.length >= p.lakeCells) {
      const id = lakes.length;
      let level = -Infinity;
      for (const c of cells) {
        lakeOf[c] = id;
        level = Math.max(level, filled[c]);
      }
      lakes.push({ id, cells, level, depth, outlet: -1, terminal: false });
    } else {
      pits++;
      // Crossing a small hollow, the river cuts its rim down to the hollow's floor: the earth of the cells that stand over it on the way out.
      for (const c of cells) breach += filled[c] - elev[c];
    }
  }
  // A lake no deeper than `lakeMax` over its lowest cell: the rest of its hollow is dry land, its rim cut down where its river leaves.
  for (const l of lakes) {
    let bottom = Infinity;
    for (const c of l.cells) bottom = Math.min(bottom, elev[c]);
    if (l.level - bottom > p.lakeMax) {
      l.level = bottom + p.lakeMax;
      l.depth = p.lakeMax;
      const kept = l.cells.filter((c) => elev[c] < l.level);
      for (const c of l.cells) if (!kept.includes(c)) lakeOf[c] = -1;
      l.cells = kept;
    }
  }
  // Every lake spills from its cell whose water leaves it.
  for (const l of lakes) for (const c of l.cells) if (receiver[c] >= 0 && lakeOf[receiver[c]] !== l.id) l.outlet = c;
  // The discharge: the rain, less what dry land takes back, down the flood's tree (the highest first).
  const q = new Float32Array(N);
  for (const s of inp.springs ?? []) q[s.cell] += s.q;
  for (let i = order.length - 1; i >= 0; i--) {
    const c = order[i];
    if (inp.sea[c]) continue;
    const dry = 1 - inp.rain[c];
    q[c] = Math.max(0, q[c] + inp.rain[c] - p.evaporation * dry * dry);
    const r = receiver[c];
    if (r >= 0 && !inp.sea[r]) q[r] += q[c];
  }
  // A lake whose water the dry land drinks before it spills keeps it: no river leaves it.
  for (const l of lakes) {
    if (l.outlet < 0) continue;
    if (q[l.outlet] < 1) {
      l.terminal = true;
      l.level -= 1;
    }
  }
  // The water's level: the flood's, a lake's own, and never higher than upstream (the cells from upstream to downstream: the flood's order
  // backwards, since a cell is reached only after the one its water goes to).
  const water = new Float32Array(N);
  for (let c = 0; c < N; c++) water[c] = inp.sea[c] ? inp.seaLevel : lakeOf[c] >= 0 ? lakes[lakeOf[c]].level : filled[c];
  for (let i = order.length - 1; i >= 0; i--) {
    const c = order[i], r = receiver[c];
    if (r >= 0 && !inp.sea[r] && lakeOf[r] < 0) water[r] = Math.min(water[r], water[c]);
  }
  let gorge = 0;
  // The rivers: from each cell where a stream starts, down to the sea, a lake, a river it joins, the edge, or where it dries.
  const isRiver = (c: number) => c >= 0 && !inp.sea[c] && !blocked(c) && q[c] >= p.riverQ && !(lakeOf[c] >= 0 && c !== lakes[lakeOf[c]].outlet);
  const upstream = new Uint8Array(N);
  for (let c = 0; c < N; c++) if (isRiver(c) && receiver[c] >= 0 && isRiver(receiver[c])) upstream[receiver[c]] = 1;
  const onRiver = new Int32Array(N).fill(-1);
  const rivers: River[] = [];
  // Springs first by their discharge (the largest rivers are traced first, so a tributary is the one that joins).
  const heads: number[] = [];
  for (let c = 0; c < N; c++) if (isRiver(c) && !upstream[c]) heads.push(c);
  const byQ = (a: number, b: number) => {
    // The longest way down first: the cell whose flood order is the latest is the farthest from the sea.
    return q[b] - q[a] || a - b;
  };
  heads.sort(byQ);
  for (const h of heads) {
    const cells: number[] = [];
    let c = h, end: RiverEnd = 'secca', into = -1;
    for (;;) {
      if (onRiver[c] >= 0) {
        end = 'affluente';
        into = c;
        break;
      }
      cells.push(c);
      onRiver[c] = rivers.length;
      const r = receiver[c];
      if (r === -2) {
        end = 'bordo';
        break;
      }
      if (r === -3 || r === -1) {
        end = 'chiuso';
        break;
      }
      if (inp.sea[r]) {
        end = 'mare';
        into = r;
        break;
      }
      if (lakeOf[r] >= 0 && lakeOf[c] !== lakeOf[r]) {
        end = 'lago';
        into = r;
        break;
      }
      if (!isRiver(r)) {
        end = 'secca';
        break;
      }
      c = r;
    }
    rivers.push({ cells, end, into });
  }
  // The rivers that leave a lake start at its outlet: already heads (nothing upstream is a river cell inside the lake).
  const falls: Basins['falls'] = [];
  for (const rv of rivers)
    for (let i = 0; i < rv.cells.length; i++) {
      const c = rv.cells[i];
      const r = i + 1 < rv.cells.length ? rv.cells[i + 1] : rv.into;
      if (r < 0) continue;
      const drop = water[c] - water[r];
      if (drop > STEP) falls.push({ from: c, to: r, drop });
      if (water[c] < filled[c] - 0.5) gorge++;
    }
  const deltas = rivers.filter((rv) => rv.end === 'mare' && q[rv.cells[rv.cells.length - 1]] >= p.deltaQ && rv.cells.slice(-3).every((c) => water[c] - inp.seaLevel <= p.deltaRise)).map((rv) => rv.cells[rv.cells.length - 1]);
  return { n, filled, water, gorge, receiver, q, lakeOf, lakes, rivers, pits, breach, closedCells, falls, deltas, outByEdge };
}

// ------------------------------------------------------------------------------------------------ the courses, on the tiles

export interface Courses {
  /** Tiles a side (`n · cell`), from the sheet's corner. */
  W: number;
  /** 0 land; 1 a river; 2 a lake; 3 a branch of a delta; 4 a spring. */
  kind: Uint8Array;
  /** The water's level on the tile (NaN on land). */
  level: Float32Array;
  /** The width of the river on the tile (tiles), 0 elsewhere. */
  width: Uint8Array;
  /** Which river (its index) or lake (−2 − id) the tile is of, −1 none. */
  of: Int32Array;
}

/** A value noise of the seed, 0..1, smooth between the integer points (the world's coordinates of the cells). */
function valueNoise(seed: number, x: number, y: number): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  const sx = x - ix, sy = y - iy;
  const fx = sx * sx * (3 - 2 * sx), fy = sy * sy * (3 - 2 * sy);
  const a = h01(seed, ix, iy), b = h01(seed, ix + 1, iy), c = h01(seed, ix, iy + 1), d = h01(seed, ix + 1, iy + 1);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

/** A small deterministic hash to 0..1. */
function h01(seed: number, a: number, b: number): number {
  let x = (seed ^ Math.imul(a, 0x27d4eb2d) ^ Math.imul(b, 0x165667b1)) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

/** The width of a river of discharge q, in tiles: a stream is one, it grows with the log of the discharge. */
export const widthOf = (q: number, p: Params = PARAMS): number => Math.max(1, Math.min(p.maxWidth, Math.round(1 + 1.4 * Math.log2(Math.max(1, q / p.riverQ)))));

/**
 * The courses on the tiles of a sheet. The line of a river through its cells' centres, every segment bent on a half wave whose side the seed
 * draws (a meander, wider for a wider river, none where it falls), stamped as wide as its discharge; the water of a segment at its cell's level
 * up to the middle, at the next one's after (where the level drops, a rapid or a fall). The lakes: the tiles of their cells and of the cells
 * around under their level (the elevation between cells' centres read bilinear). A delta: two more branches fanning to the sea.
 */
export function courses(inp: SheetInput, b: Basins, p: Params = PARAMS): Courses {
  const { n, cell } = inp;
  const W = n * cell;
  const kind = new Uint8Array(W * W), width = new Uint8Array(W * W);
  const level = new Float32Array(W * W).fill(NaN);
  const of = new Int32Array(W * W).fill(-1);
  const centre = (c: number): [number, number] => [(c % n) * cell + cell / 2, Math.floor(c / n) * cell + cell / 2];
  const stamp = (x: number, y: number, r: number, lv: number, k: number, id: number, w: number) => {
    const R = Math.max(0.5, r);
    for (let ty = Math.floor(y - R); ty <= Math.ceil(y + R); ty++)
      for (let tx = Math.floor(x - R); tx <= Math.ceil(x + R); tx++) {
        if (tx < 0 || ty < 0 || tx >= W || ty >= W) continue;
        const dx = tx + 0.5 - x, dy = ty + 0.5 - y;
        if (dx * dx + dy * dy > R * R) continue;
        const t = ty * W + tx;
        if (kind[t] === 2) continue;
        // Where two waters meet the lower keeps the tile (the river that joins falls into the one it joins).
        if (kind[t] && level[t] <= lv) continue;
        kind[t] = k;
        level[t] = lv;
        of[t] = id;
        width[t] = w;
      }
  };
  const lv = (c: number) => (c < 0 ? NaN : b.water[c]);
  // The lakes first: they keep their tiles.
  const elevAt = (x: number, y: number) => {
    const fx = Math.max(0, Math.min(n - 1.001, x / cell - 0.5)), fy = Math.max(0, Math.min(n - 1.001, y / cell - 0.5));
    const ix = Math.floor(fx), iy = Math.floor(fy), ax = fx - ix, ay = fy - iy;
    const e = (i: number, j: number) => inp.elev[Math.min(n - 1, j) * n + Math.min(n - 1, i)];
    return (e(ix, iy) * (1 - ax) + e(ix + 1, iy) * ax) * (1 - ay) + (e(ix, iy + 1) * (1 - ax) + e(ix + 1, iy + 1) * ax) * ay;
  };
  for (const l of b.lakes) {
    const cells = new Set<number>(l.cells);
    for (const c of l.cells) for (const u of near4(n, c)) if (!inp.sea[u] && !inp.blocked?.[u]) cells.add(u);
    for (const c of cells) {
      const x0 = (c % n) * cell, y0 = Math.floor(c / n) * cell;
      for (let ty = y0; ty < y0 + cell; ty++)
        for (let tx = x0; tx < x0 + cell; tx++) {
          if (!(l.cells.includes(c) || elevAt(tx + 0.5, ty + 0.5) < l.level)) continue;
          const t = ty * W + tx;
          kind[t] = 2;
          level[t] = l.level;
          of[t] = -2 - l.id;
        }
    }
  }
  b.rivers.forEach((rv, id) => {
    const path = [...rv.cells, ...(rv.into >= 0 ? [rv.into] : [])];
    if (path.length < 2) return;
    // The line through the cells' centres, each point with its cell's level and width; cut at its corners twice (Chaikin), the ends kept:
    // a point a quarter of the way from a cell takes that cell's level, so the water never rises downstream.
    let pts = path.map((c, i) => ({ x: centre(c)[0], y: centre(c)[1], lv: lv(c), w: widthOf(b.q[path[Math.min(i, path.length - 2)]], p) }));
    for (let it = 0; it < 2; it++) {
      const next = [pts[0]];
      for (let i = 0; i + 1 < pts.length; i++) {
        const u = pts[i], v = pts[i + 1];
        next.push({ x: u.x * 0.75 + v.x * 0.25, y: u.y * 0.75 + v.y * 0.25, lv: u.lv, w: u.w });
        next.push({ x: u.x * 0.25 + v.x * 0.75, y: u.y * 0.25 + v.y * 0.75, lv: v.lv, w: v.w });
      }
      next.push(pts[pts.length - 1]);
      pts = next;
    }
    // The meander: a wave across the line, as long as four cells, as wide as the river allows; it fades at the ends (where it meets the sea,
    // a lake, another river) and where the water falls (a straight drop).
    let len = 0;
    const arc = pts.map((q, i) => (i ? (len += Math.hypot(q.x - pts[i - 1].x, q.y - pts[i - 1].y)) : 0));
    const phase = h01(inp.seed, path[0], path.length) * Math.PI * 2;
    for (let i = 0; i + 1 < pts.length; i++) {
      const u = pts[i], v = pts[i + 1];
      const seg = Math.hypot(v.x - u.x, v.y - u.y) || 1;
      const nx = -(v.y - u.y) / seg, ny = (v.x - u.x) / seg;
      const steps = Math.max(1, Math.ceil(seg * 2));
      for (let s2 = 0; s2 <= steps; s2++) {
        const t = s2 / steps;
        const at = arc[i] + seg * t;
        const fade = Math.min(1, at / (cell * 1.5), (len - at) / (cell * 1.5));
        const falls = u.lv - v.lv > STEP;
        const amp = falls ? 0 : Math.min(p.meander, 0.4 + 0.3 * u.w) * Math.max(0, fade);
        const off = amp * Math.sin((at / (cell * 4)) * Math.PI * 2 + phase);
        stamp(u.x + (v.x - u.x) * t + nx * off, u.y + (v.y - u.y) * t + ny * off, u.w / 2, t < 0.5 ? u.lv : v.lv, 1, id, u.w);
      }
    }
    // The spring: where a river starts from nothing (not from a lake), a pool of a tile.
    const head = rv.cells[0];
    if (b.lakeOf[head] < 0) {
      const [hx, hy] = centre(head);
      const t = Math.floor(hy) * W + Math.floor(hx);
      if (kind[t] === 1) kind[t] = 4;
    }
  });
  // The deltas: two branches from two cells up the river, towards the sea on either side of its mouth.
  for (const m of b.deltas) {
    const rv = b.rivers.find((r) => r.cells[r.cells.length - 1] === m);
    if (!rv) continue;
    const from = rv.cells[Math.max(0, rv.cells.length - 4)];
    const [fx, fy] = centre(from), [sx, sy] = centre(rv.into);
    const ang = Math.atan2(sy - fy, sx - fx);
    for (const turn of [-0.7, 0.7]) {
      const w = Math.max(1, widthOf(b.q[m], p) - 2);
      for (let s = 0; s <= cell * 8; s++) {
        const x = fx + Math.cos(ang + turn) * s * 0.5, y = fy + Math.sin(ang + turn) * s * 0.5;
        const c = Math.floor(y / cell) * n + Math.floor(x / cell);
        if (c < 0 || c >= n * n) break;
        if (inp.sea[c]) break;
        stamp(x, y, w / 2, inp.seaLevel, 3, b.rivers.indexOf(rv), w);
      }
    }
  }
  return { W, kind, level, width, of };
}
