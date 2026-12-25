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

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** Whether a body stands at a point, its feet at `z` (the ground there if not said), and the floor there for feet at `z`. */
export interface Footing {
  free(x: number, y: number, z: number | undefined): boolean;
  floor(x: number, y: number, z: number | undefined): number;
}

export class HouseWays {
  private readonly x0: number;
  private readonly y0: number;
  private readonly n: number;
  /** Of every point the next one toward the open: itself where it is already (the edge), -1 where no way out goes. */
  private readonly next: Int32Array;
  /** The floor at every point. */
  private readonly z: Float32Array;

  constructor(
    readonly box: HouseBox,
    foot: Footing,
  ) {
    // On the lines of the tiles, whatever the middle of the house: the doors stand on them, or a quarter off.
    this.x0 = Math.floor((box.x - box.half - AROUND) * GRID) / GRID;
    this.y0 = Math.floor((box.y - box.half - AROUND) * GRID) / GRID;
    const n = (this.n = Math.ceil((2 * (box.half + AROUND)) * GRID) + 2);
    this.next = new Int32Array(n * n).fill(-1);
    const z = (this.z = new Float32Array(n * n));
    const list: number[] = [];
    for (let i = 0; i < n * n; i++) {
      const c = i % n, r = Math.floor(i / n);
      if (c && r && c < n - 1 && r < n - 1) continue;
      const p = this.at(i);
      if (!foot.free(p.x, p.y, undefined)) continue;
      this.next[i] = i;
      z[i] = foot.floor(p.x, p.y, undefined);
      list.push(i);
    }
    for (let k = 0; k < list.length; k++) {
      const i = list[k], c = i % n, r = Math.floor(i / n);
      for (const [dc, dr] of SIDES) {
        const j = i + dc + dr * n;
        if (c + dc < 0 || c + dc >= n || r + dr < 0 || r + dr >= n || this.next[j] >= 0) continue;
        const p = this.at(j);
        if (!foot.free(p.x, p.y, z[i])) continue;
        this.next[j] = i;
        z[j] = foot.floor(p.x, p.y, z[i]);
        list.push(j);
      }
    }
  }

  private at(i: number): Point {
    return { x: this.x0 + (i % this.n) / GRID, y: this.y0 + Math.floor(i / this.n) / GRID, z: this.z[i] };
  }

  /** Whether a point is in the box of the house: inside it, or between its walls and the edge of its box. */
  holds(x: number, y: number): boolean {
    return Math.abs(x - this.box.x) <= this.box.half && Math.abs(y - this.box.y) <= this.box.half;
  }

  /**
   * The way from a point out to the open, a quarter of a tile at a time, the last point on the edge; undefined where none goes out (a closed house, a
   * point no body reaches). `clear`: whether a body walks straight between two points.
   */
  out(x: number, y: number, clear: (a: Point, b: Point) => boolean): Point[] | undefined {
    const c = Math.round((x - this.x0) * GRID), r = Math.round((y - this.y0) * GRID);
    // The nearest of the points around that a body gets to from there.
    const around: Array<[number, number]> = [];
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        const i = c + dc + (r + dr) * this.n;
        if (c + dc < 0 || r + dr < 0 || c + dc >= this.n || r + dr >= this.n || this.next[i] < 0) continue;
        const p = this.at(i);
        around.push([i, Math.hypot(p.x - x, p.y - y)]);
      }
    around.sort((a, b) => a[1] - b[1]);
    const start = around.find(([i]) => clear({ x, y, z: this.z[i] }, this.at(i)))?.[0];
    if (start === undefined) return undefined;
    const chain = [this.at(start)];
    for (let i = start; this.next[i] !== i; i = this.next[i]) chain.push(this.at(this.next[i]));
    return chain;
  }
}
