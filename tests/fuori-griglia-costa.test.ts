// T744 (ADR-0413): the ways of the field on the islands of an archipelago, eight seeds: a coast on every side (the criteria:
// tests/fuori-griglia-mondo.ts; the coast of the proof, with its ways along the shore, is in tests/fuori-griglia.test.ts). The islands
// leave little room between two nodes, and most of their wards have none on dry land: what is built holds the same.
import { expect } from 'vitest';
import { reliefSuite } from './fuori-griglia-mondo';

reliefSuite('costa', 'archipelago', undefined, (t) => {
  expect(t.refused).toBeGreaterThan(t.made);
  expect(t.made).toBeGreaterThan(0);
});
