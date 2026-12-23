// T744 (ADR-0413): the ways of the field on the true relief of the frontier (the Far West: terraces, cliffs, massifs), eight seeds (the
// criteria: tests/fuori-griglia-mondo.ts). The frontier refuses spans the hills build, and asks of the others what the hills never do: a
// way more than four levels off the ground, on a viaduct or in a tunnel.
import { expect } from 'vitest';
import { reliefSuite } from './fuori-griglia-mondo';

reliefSuite('Far West', 'true', 'western', (t) => {
  expect(t.off).toBeGreaterThan(30);
  expect(t.arcs).toBeGreaterThan(20);
  expect(t.askew).toBeGreaterThan(8);
  expect(t.tiles).toBeGreaterThan(3000);
  expect(t.refused).toBeGreaterThan(t.made);
  expect((t.works.viaduct ?? 0) + (t.works.tunnel ?? 0)).toBeGreaterThan(0);
});
