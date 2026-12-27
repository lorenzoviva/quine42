// How far one walks in the world, for the tests of the signs of the crossroads (T835) and their bench: the shortest way of a body over the places loaded, half a tile a step,
// eight ways, by the kernel's own word on where a body stands (`free`) and on what it steps up (`STEP`). Water is swum, as rule 10 has it, at twice the length.
import type { Kernel } from '../src/kernel/kernel';
import { crossingOf } from '../src/kernel/nature';

const GRAIN = 0.5, BODY = 0.3, RISE = 0.5;

export interface Walked {
  /** The tiles walked to a point, or undefined where one does not get there within the places loaded. */
  to(x: number, y: number, near?: number): number | undefined;
  /** The points of the way there, from the start. */
  way(x: number, y: number, near?: number): Array<{ x: number; y: number }> | undefined;
}

/** The ways from a point of the world over a square of `reach` tiles around it. */
export function walkedFrom(k: Kernel, x0: number, y0: number, reach: number): Walked {
  const n = Math.ceil((2 * reach) / GRAIN) + 1;
  const ox = x0 - reach, oy = y0 - reach;
  const dist = new Float64Array(n * n).fill(Infinity), back = new Int32Array(n * n).fill(-1);
  const state = new Int8Array(n * n), high = new Float64Array(n * n);
  const wet = (x: number, y: number) => {
    const t = (k as unknown as { tileAt(c: number, r: number): string | undefined }).tileAt(Math.floor(x), Math.floor(y));
    return t !== undefined && crossingOf(k.palette[t]) === 'swim';
  };
  const S = k.config.chunkSize;
  const open = (i: number): boolean => {
    if (!state[i]) {
      const x = ox + (i % n) * GRAIN, y = oy + Math.floor(i / n) * GRAIN;
      const loaded = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`)?.stage === 'planned';
      high[i] = loaded ? k.groundAt(x, y) : 0;
      state[i] = loaded && (wet(x, y) || k.free(x, y, BODY)) ? (wet(x, y) ? 2 : 1) : -1;
    }
    return state[i] > 0;
  };
  const heap: Array<[number, number]> = [];
  const push = (d: number, i: number) => {
    heap.push([d, i]);
    for (let c = heap.length - 1; c; ) {
      const p = (c - 1) >> 1;
      if (heap[p][0] <= heap[c][0]) break;
      [heap[p], heap[c]] = [heap[c], heap[p]];
      c = p;
    }
  };
  const pop = (): [number, number] => {
    const top = heap[0], last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let p = 0; ; ) {
        const l = 2 * p + 1, r = l + 1;
        const c = r < heap.length && heap[r][0] < heap[l][0] ? r : l;
        if (c >= heap.length || heap[p][0] <= heap[c][0]) break;
        [heap[p], heap[c]] = [heap[c], heap[p]];
        p = c;
      }
    }
    return top;
  };
  const at = (x: number, y: number) => Math.round((y - oy) / GRAIN) * n + Math.round((x - ox) / GRAIN);
  // Where one stands to read: the nearest free point to the one said.
  let from = -1;
  for (let d = 0; d < 8 && from < 0; d++) for (let r = -d; r <= d && from < 0; r++) for (let c = -d; c <= d; c++) if (Math.max(Math.abs(r), Math.abs(c)) === d && open(at(x0, y0) + r * n + c)) (from = at(x0, y0) + r * n + c), (c = d + 1);
  if (from >= 0) {
    dist[from] = 0;
    push(0, from);
  }
  while (heap.length) {
    const [d, i] = pop();
    if (d > dist[i]) continue;
    const c = i % n, r = Math.floor(i / n);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || c + dx < 0 || r + dy < 0 || c + dx >= n || r + dy >= n) continue;
        const j = (r + dy) * n + c + dx;
        if (!open(j) || (dx && dy && (!open(r * n + c + dx) || !open((r + dy) * n + c)))) continue;
        if (state[i] === 1 && state[j] === 1 && Math.abs(high[i] - high[j]) > RISE + 1e-6) continue;
        const nd = d + Math.hypot(dx, dy) * GRAIN * (state[j] === 2 ? 2 : 1);
        if (nd < dist[j] - 1e-9) (dist[j] = nd), (back[j] = i), push(nd, j);
      }
  }
  const goal = (x: number, y: number, near: number): number => {
    let best = -1;
    const m = Math.ceil(near / GRAIN), g = at(x, y), gc = g % n, gr = Math.floor(g / n);
    for (let r = Math.max(0, gr - m); r <= Math.min(n - 1, gr + m); r++) for (let c = Math.max(0, gc - m); c <= Math.min(n - 1, gc + m); c++) if (dist[r * n + c] < (best < 0 ? Infinity : dist[best])) best = r * n + c;
    return best;
  };
  return {
    to: (x, y, near = 1.5) => {
      const g = goal(x, y, near);
      return g < 0 ? undefined : dist[g];
    },
    way: (x, y, near = 1.5) => {
      let g = goal(x, y, near);
      if (g < 0) return undefined;
      const out: Array<{ x: number; y: number }> = [];
      for (; g >= 0; g = back[g]) out.unshift({ x: ox + (g % n) * GRAIN, y: oy + Math.floor(g / n) * GRAIN });
      return out;
    },
  };
}
