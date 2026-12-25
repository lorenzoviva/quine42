// The long tick of neapolis and orichalcum (T658): one `world.path` of sys.work toward a spot sealed inside a block that had just come looked at
// its 4000 tiles and made 176 000 tests of `free` in one tick, 1.2 s of the world's process, and again when the ways were forgotten. A search
// from Lua now has the tests of its tick (`ROUTE_PROBES`) and goes on at the next ones where it got to (`RouteCache.seek`), the same way at the end;
// whoever asked stands meanwhile. The tiles tested are kept as the steps are. Offline, on a grid of tiles.

import { describe, expect, it } from 'vitest';
import { findRoute, findRouteSteps, RouteCache, ROUTE_NEAR, ROUTE_WAIT, type Cell } from '../src/kernel/npc/route';

/**
 * A field of 80×80 with a walled square in the middle: its inside no way reaches. Wide (T807: of a small one, up to `ROUTE_POCKET` tiles, a search finds
 * out from the goal, and it is not long: tests/gente-cammina.test.ts).
 */
const walled = (c: number, r: number) => {
  if (c < -40 || r < -40 || c > 40 || r > 40) return false;
  const ring = Math.max(Math.abs(c), Math.abs(r));
  return ring !== 12;
};

describe('le vie a passi (T658)', () => {
  it('una ricerca lunga si spezza fra i tick entro le sue prove, e dà la stessa via di una ricerca intera', () => {
    const from: Cell = [-30, 0];
    const to: Cell = [0, 0];
    let tests = 0;
    const passable = (c: number, r: number) => (tests++, walled(c, r));
    const whole = findRoute(from, to, passable, undefined, ROUTE_NEAR);
    const all = tests;
    expect(all).toBeGreaterThan(4000);
    const cache = new RouteCache();
    const budget = 1000;
    let left = 0;
    const counted = (c: number, r: number) => (left--, walled(c, r));
    const per: number[] = [];
    let got: Cell[] | undefined | typeof ROUTE_WAIT = ROUTE_WAIT;
    for (let tick = 1; tick < 200 && got === ROUTE_WAIT; tick++) {
      left = budget;
      got = cache.seek(from, to, tick, () => findRouteSteps(from, to, counted, undefined, ROUTE_NEAR), () => left > 0);
      per.push(budget - left);
    }
    expect(per.length).toBeGreaterThan(3);
    // A tick goes over its tests by one tile at most (its eight neighbours and the corners of the diagonals).
    expect(Math.max(...per)).toBeLessThanOrEqual(budget + 24);
    expect(got).toEqual(whole);
    // Kept: asked again, no test.
    left = 0;
    expect(cache.seek(from, to, 300, () => findRouteSteps(from, to, counted, undefined, ROUTE_NEAR), () => left > 0)).toEqual(whole);
  });

  it('una via breve si trova nel suo tick; senza prove non si comincia, e il mondo cambiato (clear) la ricomincia', () => {
    const cache = new RouteCache();
    const from: Cell = [-30, 20];
    const to: Cell = [-26, 20];
    const go = () => true;
    expect(cache.seek(from, to, 1, () => findRouteSteps(from, to, walled), go)).toEqual(findRoute(from, to, walled));
    const other: Cell = [30, 30];
    expect(cache.seek(from, other, 1, () => findRouteSteps(from, other, walled), () => false)).toBe(ROUTE_WAIT);
    let n = 0;
    const tick = () => n++ < 50;
    expect(cache.seek(from, other, 2, () => findRouteSteps(from, other, walled), tick)).toBe(ROUTE_WAIT);
    cache.clear();
    expect(cache.seek(from, other, 3, () => findRouteSteps(from, other, walled), go)).toEqual(findRoute(from, other, walled));
  });

  it('le caselle provate restano come i passi: una seconda ricerca vicina non le prova di nuovo', () => {
    const cache = new RouteCache();
    let tests = 0;
    const tile = (c: number, r: number) => cache.tile(c, r, '0.35', 1, () => (tests++, walled(c, r)));
    // Toward the sealed square: the search looks at thousands of tiles; from the tile beside, it finds them all tested.
    findRoute([-30, 0], [0, 0], tile);
    const first = tests;
    expect(first).toBeGreaterThan(1000);
    findRoute([-29, 0], [0, 0], tile);
    expect(tests - first).toBeLessThan(first / 20);
    // After their time they are tried again.
    cache.tile(0, 0, '0.35', 10_000, () => true);
    tests = 0;
    findRoute([-30, 0], [0, 0], (c, r) => cache.tile(c, r, '0.35', 10_000, () => (tests++, walled(c, r))));
    expect(tests).toBeGreaterThan(first / 2);
  });
});
