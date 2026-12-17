// T729 (ADR-0387): the nets of the world on the true relief of the frontier (the Far West: terraces, cliffs, massifs), eight seeds: the same
// criterion as on the hills (reti-mondo-colline.test.ts; docs/design/reti-su-piu-blocchi.md § 10.1, point 2). Here a span is refused more
// often (the nodes of two wards on terraces too far apart for the slope of a railway), and what is refused is absent whole: never a seat
// that ends against a cliff, never a step a body does not walk.
import { describe, expect, it } from 'vitest';
import { STEP } from '../src/kernel/network';
import { seatsIn } from '../src/kernel/netproof';
import { NET_WHY, WORKS, netTypes } from '../src/kernel/worldnet';
import { SEEDS, world } from './idrografia-criteri';
import { worldCriteria } from './reti-mondo-criteri';

const KINDS = ['net.rail', 'net.road', 'net.street'];

describe('le reti del mondo sul rilievo vero del Far West, otto semi', () => {
  const works: Record<string, number> = {};
  let made = 0, refused = 0;

  it.each(SEEDS)('seme %i: tre ordini lo stesso mondo, le sedi continuano oltre i bordi, un corpo percorre ogni tratta, nessun gomito', async (seed) => {
    const k = await world('true', seed, 'western');
    expect(k.relief.hasCliffs(0)).toBe(true);
    const before = JSON.stringify(k.repo.working);
    const got = worldCriteria(k, seed, KINDS);
    expect(got.same).toBe(true);
    expect(got.edges.breaks).toEqual([]);
    expect(got.unwalked).toEqual([]);
    expect(got.unjoined).toEqual([]);
    expect(got.elbows).toEqual([]);
    expect(got.disagree).toEqual([]);
    // A span is whole or absent, and what is absent says why.
    for (const s of got.spans) {
      if (s.made) made++;
      else (refused++, expect(Object.keys(NET_WHY)).toContain(s.why));
    }
    // Every seat of the ground within a step tile by tile, whatever the cliffs under it; its works counted for the test after.
    for (const kind of KINDS)
      for (const seat of seatsIn(got.nets, kind, -4, -4, 4, 4)) {
        for (let t = 1; t < got.nets.S; t++) expect(Math.abs(seat.levels[t] - seat.levels[t - 1])).toBeLessThanOrEqual(STEP);
        for (const w of seat.works) works[WORKS[w]] = (works[WORKS[w]] ?? 0) + 1;
      }
    expect(JSON.stringify(k.repo.working)).toBe(before);
    expect(k.faults.list()).toEqual([]);
    expect(netTypes(k.files)).toEqual([]);
  }, 240_000);

  it('sugli otto semi: tratte fatte e tratte rifiutate, e le opere che il rilievo vero chiede', () => {
    // The frontier refuses spans the hills build (a railway does not climb a massif), and builds some of the others with what the hills
    // never ask: a seat more than four levels off the ground, on a viaduct or in a tunnel.
    expect(made).toBeGreaterThan(20);
    expect(refused).toBeGreaterThan(10);
    expect((works.embankment ?? 0) + (works.cutting ?? 0)).toBeGreaterThan(100);
    expect((works.viaduct ?? 0) + (works.tunnel ?? 0)).toBeGreaterThan(0);
  });
});
