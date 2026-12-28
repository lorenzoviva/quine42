// T839, ADR-0460: what goes up or down a level on screen. The kernel has a train or a car a level higher from one tick to the next; the eye sees it get there gently, whoever is on it with it, and at the
// same pace on a slow screen and on a quick one. Only drawing: the heights of the kernel are what they were.
import { describe, expect, it } from 'vitest';
import { LEVEL } from '../src/kernel/relief';
import { RISE, rise, type Rise } from '../src/render/entities';

/** The heights drawn, a frame every `1 / fps` seconds, of what stands a level higher from the second `at` on. */
function drawn(fps: number, seconds: number, at = 0.5, up = LEVEL): Array<{ t: number; y: number; dy: number }> {
  const out: Array<{ t: number; y: number; dy: number }> = [];
  let r: Rise | undefined;
  for (let i = 0; i <= seconds * fps; i++) {
    const t = i / fps, y = t < at ? 0 : up;
    r = rise(r, y, 1 / fps);
    out.push({ t, y: r.y, dy: r.dy });
    expect(r.y).toBeCloseTo(y + r.dy, 9);
  }
  return out;
}

describe('un livello più su, a schermo (T839)', () => {
  it('ci arriva a poco a poco e senza passare oltre: né uno scatto all’inizio né uno in fondo', () => {
    for (const up of [LEVEL, -LEVEL]) {
      const all = drawn(60, 2.5, 0.5, up), y = (t: number) => Math.abs(all[Math.round(t * 60)].y);
      expect(y(0.48)).toBe(0);
      // In a frame a small part of it, and the steps of the climb grow and then shrink.
      const steps = all.slice(1).map((p, i) => Math.abs(p.y - all[i].y));
      expect(Math.max(...steps)).toBeLessThan(0.1 * LEVEL);
      expect(steps[30]).toBeLessThan(0.5 * Math.max(...steps));
      for (let i = 1; i < all.length; i++) expect(Math.abs(all[i].y)).toBeGreaterThanOrEqual(Math.abs(all[i - 1].y) - 1e-9);
      expect(Math.max(...all.map((p) => Math.abs(p.y)))).toBeLessThanOrEqual(LEVEL + 1e-3);
      expect(y(0.5 + RISE.time)).toBeGreaterThan(0.5 * LEVEL);
      expect(y(0.5 + 4 * RISE.time)).toBeCloseTo(LEVEL, 2);
    }
  });

  it('allo stesso passo a trenta e a centoquaranta fotogrammi al secondo', () => {
    const slow = drawn(30, 2), quick = drawn(150, 2);
    for (const p of slow) expect(Math.abs(p.y - quick[Math.round(p.t * 150)].y)).toBeLessThan(0.1 * LEVEL);
  });

  it('un viaggio, un rientro, il primo sguardo: subito dov’è', () => {
    expect(rise(undefined, 3, 1 / 60)).toEqual({ y: 3, v: 0, dy: 0 });
    const r = rise(undefined, 0, 1 / 60);
    expect(rise(r, RISE.leap + 0.1, 1 / 60)).toEqual({ y: RISE.leap + 0.1, v: 0, dy: 0 });
    // Never a number that is not one.
    expect(Number.isFinite(rise(rise(undefined, 0, 0), 0.4, 0).y)).toBe(true);
  });
});
