// In and out of a small house (T807, ADR-0434). The way of the people goes from the middle of a tile to the middle of the next (`route.ts`), and a house of
// a lot is a few tiles wide: a chest, a bed, a wall leave no tile whose middle is free, and the way ended outside, against the wall. Here the floor of a
// house and the ground around it are walked on a quarter of a tile, once for a while, from the edge of the house's box inwards: every point a body
// reaches knows the next one toward the open. So who is inside comes out, and who goes in takes the same points the other way. The complexes keep to
// the tiles (their rooms are bays, wider than one). Pure but for the test of a point, which comes from whoever calls.

/** A house the way goes into (the kernel says which): who it is and in what form, its middle and half the side of its box (tiles). */
export interface HouseBox {
  key: string;
  x: number;
  y: number;
  half: number;
}

export interface Point {
  x: number;
  y: number;
  /** The floor one stands on there, where it is known (in a doorway the nearest floor to nobody's feet may be the lintel's). */
  z?: number;
}

/** Points to a tile, how far around the box the ground is walked (tiles), and the widest box walked so. */
const GRID = 4;
const AROUND = 0.75;
export const HOUSE_HALF = 4;
/** Vertical separation (tiles) below which two visits to the same 2D cell belong to the same storey (T821: slightly over STEP = 0.5). */
const SAME_FLOOR = 0.6;
/** Maximum distinct storeys tracked per 2D cell (cellar + ground + upper floors). */
const MAX_STOREYS = 4;

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** Whether a body stands at a point, its feet at `z` (the ground there if not said), and the floor there for feet at `z`. */
export interface Footing {
  free(x: number, y: number, z: number | undefined): boolean;
  floor(x: number, y: number, z: number | undefined): number;
}

interface FloorNode {
  cell: number;
  parent: number;
  z: number;
}

export class HouseWays {
  private readonly x0: number;
  private readonly y0: number;
  private readonly n: number;
  private readonly foot: Footing;
  /** Storey-aware BFS nodes (T821): a staircase up to an upper floor no longer overwrites the ground-floor passage underneath. */
  private readonly nodes: FloorNode[] = [];
  /** Indices into `nodes` for each 2D cell (usually 0 or 1; 2+ only where upper floors/cellars overlap). */
  private readonly buckets: Array<number[] | undefined>;

  constructor(
    readonly box: HouseBox,
    foot: Footing,
  ) {
    this.foot = foot;
    // On the lines of the tiles, whatever the middle of the house: the doors stand on them, or a quarter off.
    this.x0 = Math.floor((box.x - box.half - AROUND) * GRID) / GRID;
    this.y0 = Math.floor((box.y - box.half - AROUND) * GRID) / GRID;
    const n = (this.n = Math.ceil((2 * (box.half + AROUND)) * GRID) + 2);
    this.buckets = new Array(n * n);
    const add = (cell: number, parent: number, z: number): number => {
      const id = this.nodes.length;
      this.nodes.push({ cell, parent, z });
      const b = this.buckets[cell];
      if (b) b.push(id);
      else this.buckets[cell] = [id];
      return id;
    };
    const hasNear = (cell: number, z: number): boolean => {
      const b = this.buckets[cell];
      return !!b && b.some((id) => Math.abs(this.nodes[id].z - z) < SAME_FLOOR);
    };
    for (let i = 0; i < n * n; i++) {
      const c = i % n, r = Math.floor(i / n);
      if (c && r && c < n - 1 && r < n - 1) continue;
      const p = this.xy(i);
      if (!foot.free(p.x, p.y, undefined)) continue;
      const z = foot.floor(p.x, p.y, undefined);
      add(i, this.nodes.length, z);
    }
    for (let k = 0; k < this.nodes.length; k++) {
      const { cell: i, z } = this.nodes[k];
      const c = i % n, r = Math.floor(i / n);
      for (const [dc, dr] of SIDES) {
        const nc = c + dc, nr = r + dr;
        if (nc < 0 || nc >= n || nr < 0 || nr >= n) continue;
        const j = nc + nr * n;
        const b = this.buckets[j];
        if (b && (b.length >= MAX_STOREYS || hasNear(j, z))) continue;
        const p = this.xy(j);
        if (!foot.free(p.x, p.y, z)) continue;
        const nz = foot.floor(p.x, p.y, z);
        if (hasNear(j, nz)) continue;
        add(j, k, nz);
      }
    }
  }

  private xy(cell: number): { x: number; y: number } {
    return { x: this.x0 + (cell % this.n) / GRID, y: this.y0 + Math.floor(cell / this.n) / GRID };
  }

  private atNode(id: number): Point {
    const node = this.nodes[id];
    const p = this.xy(node.cell);
    return { x: p.x, y: p.y, z: node.z };
  }

  /** Whether a point is in the box of the house: inside it, or between its walls and the edge of its box. */
  holds(x: number, y: number): boolean {
    return Math.abs(x - this.box.x) <= this.box.half && Math.abs(y - this.box.y) <= this.box.half;
  }

  /**
   * The way from a point out to the open, a quarter of a tile at a time, the last point on the edge; undefined where none goes out (a closed house, a
   * point no body reaches). `clear`: whether a body walks straight between two points. `targetZ`: preferred storey height when known.
   */
  out(x: number, y: number, clear: (a: Point, b: Point) => boolean, targetZ?: number): Point[] | undefined {
    const c = Math.round((x - this.x0) * GRID), r = Math.round((y - this.y0) * GRID);
    const wantZ = targetZ ?? this.foot.floor(x, y, undefined);
    // The nearest of the points around on the same storey that a body gets to from there.
    const around: Array<{ id: number; d: number; dz: number; same: number }> = [];
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        const nc = c + dc, nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= this.n || nr >= this.n) continue;
        const b = this.buckets[nc + nr * this.n];
        if (!b) continue;
        for (const id of b) {
          const p = this.atNode(id);
          const dz = Math.abs((p.z ?? 0) - wantZ);
          if (dz >= SAME_FLOOR) continue;
          around.push({ id, d: Math.hypot(p.x - x, p.y - y), dz, same: 0 });
        }
      }
    around.sort((a, b) => a.same - b.same || (a.same ? a.dz - b.dz : a.d - b.d) || a.d - b.d);
    const start = around.find(({ id }) => clear({ x, y, z: this.nodes[id].z }, this.atNode(id)))?.id;
    if (start === undefined) return undefined;
    const chain = [this.atNode(start)];
    for (let id = start; this.nodes[id].parent !== id; id = this.nodes[id].parent) chain.push(this.atNode(this.nodes[id].parent));
    return chain;
  }
}
