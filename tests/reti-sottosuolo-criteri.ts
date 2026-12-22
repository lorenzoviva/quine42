// T735 (ADR-0404): what the tests and the measures of the nets under the ground share (tests/reti-sottosuolo-mondo.test.ts,
// lab/scripts/reti-sottosuolo.ts): the forms of a world whose complexes wait, the floors of a tile under the ground, the way a body
// has from one to another within a step, and the walk of a wanderer along it.
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { InlineRunner, type FormRequest, type FormResult, type FormRunner } from '../src/kernel/forms';
import { SOLO } from '../src/kernel/wandererIds';
import { LEVEL } from '../src/kernel/relief';
import { STEP } from '../src/kernel/network';
import { NO_WORK } from '../src/kernel/seatworks';
import { UNDER_KINDS } from '../src/kernel/netunder';

const S = 18;

/** The forms of a world but its complexes, which are never woven. */
export class NoComplexes implements FormRunner {
  private inline = new InlineRunner();
  run(q: FormRequest): Promise<FormResult> {
    return q.complex ? new Promise<FormResult>(() => undefined) : this.inline.run(q);
  }
}

/** The forms of a world whose complexes are woven only when a test asks for them (a lot takes its time): the others wait. */
export class OnDemand implements FormRunner {
  private inline = new InlineRunner();
  private held: Array<{ q: FormRequest; go: () => void }> = [];
  run(q: FormRequest): Promise<FormResult> {
    if (!q.complex) return this.inline.run(q);
    return new Promise<FormResult>((resolve, reject) => this.held.push({ q, go: () => this.inline.run(q).then(resolve, reject) }));
  }
  /** Weaves the complexes that wait with this model and this seed of the engine: how many. */
  release(model: string, seed: number | undefined): number {
    const mine = this.held.filter((h) => h.q.model === model && (seed === undefined || h.q.seed === seed));
    this.held = this.held.filter((h) => !mine.includes(h));
    for (const h of mine) h.go();
    return mine.length;
  }
}

export const chunkOf = (k: Kernel, cx: number, cy: number) => k.chunks.get(`${cx},${cy}`) as Chunk | undefined;

/** The floors of a tile of the world a body stands on under the ground or at a mouth: its bores, its pit; with `ground`, its ground too. */
export function floorsAt(k: Kernel, x: number, y: number, ground = false): number[] {
  const ch = chunkOf(k, Math.floor(x / S), Math.floor(y / S));
  const u = ch?.under;
  const i = ch ? (y - ch.cy * S) * S + (x - ch.cx * S) : -1;
  const out: number[] = [];
  if (u && u.upper[i] !== NO_WORK) out.push(u.upper[i]);
  if (u && u.lower[i] !== NO_WORK) out.push(u.lower[i]);
  if (u && u.pits[i] !== undefined) out.push(u.pits[i]);
  else if (ground && ch) out.push(Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL));
  return out;
}

/** The way under the ground from a tile and a floor to the first tile `goal` says, tile by tile within a step: the tiles and the floors, or undefined. */
export function wayUnder(k: Kernel, from: [number, number, number], goal: (x: number, y: number, floor: number) => boolean, limit = 6000): Array<[number, number, number]> | undefined {
  const key = (p: readonly number[]) => p.join(',');
  const prev = new Map<string, [number, number, number] | null>([[key(from), null]]);
  const queue: Array<[number, number, number]> = [from];
  for (let q = 0; q < queue.length && q < limit; q++) {
    const at = queue[q];
    if (goal(...at)) {
      const path: Array<[number, number, number]> = [];
      for (let p: [number, number, number] | null = at; p; p = prev.get(key(p)) ?? null) path.push(p);
      return path.reverse();
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
      for (const f of floorsAt(k, at[0] + dx, at[1] + dy)) {
        const next: [number, number, number] = [at[0] + dx, at[1] + dy, f];
        if (Math.abs(f - at[2]) > STEP || prev.has(key(next))) continue;
        prev.set(key(next), at);
        queue.push(next);
      }
  }
  return undefined;
}

/** Puts the wanderer at a point of the carpet, its feet at a height (tiles). */
export function standAt(k: Kernel, x: number, y: number, z: number) {
  const p = k.wandererPos();
  Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
  p.z = k.floorAt(x, y, z);
}

/** Walks the wanderer along a way, tile by tile, as the server walks a client's steps: where it stops, and how far its feet were from the floors. */
export function walkWay(k: Kernel, way: ReadonlyArray<readonly [number, number, number]>): { stopped?: string; off: number } {
  const [x0, y0, f0] = way[0];
  standAt(k, x0 + 0.5, y0 + 0.5, f0 * LEVEL);
  let off = 0;
  for (const [x, y, f] of way.slice(1)) {
    for (let n = 0; n < 40; n++) {
      const c = k.wandererCarpet();
      if (Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) < 0.05) break;
      k.stepWanderer(SOLO, { x: x + 0.5, y: y + 0.5 }, 0.1);
    }
    const c = k.wandererCarpet();
    if (Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) > 0.3) return { stopped: `fermo a ${c.x.toFixed(2)},${c.y.toFixed(2)} (piedi ${((k.wandererPos().z ?? 0) / LEVEL).toFixed(1)}) prima di ${x},${y} a quota ${f}`, off };
    off = Math.max(off, Math.abs((k.wandererPos().z ?? 0) / LEVEL - f));
  }
  return { off };
}

/** The kind of the bore of a tile at a floor. */
export function kindAt(k: Kernel, x: number, y: number, floor: number): string | undefined {
  const ch = chunkOf(k, Math.floor(x / S), Math.floor(y / S));
  const u = ch?.under;
  if (!ch || !u) return undefined;
  const i = (y - ch.cy * S) * S + (x - ch.cx * S);
  if (u.upper[i] === floor) return UNDER_KINDS[u.upperKind[i] - 1];
  if (u.lower[i] === floor) return UNDER_KINDS[u.lowerKind[i] - 1];
  return u.pits[i] === floor ? 'pit' : undefined;
}
