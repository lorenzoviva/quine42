// T744 (ADR-0413): the ways of the field on the rolling hills of the game, eight seeds (the criteria: tests/fuori-griglia-mondo.ts). In
// the hills the ways are many, with their arcs and their straights askew of the lattice; they ask for earth moved and for bridges on
// their waters.
import { expect } from 'vitest';
import { reliefSuite } from './fuori-griglia-mondo';

reliefSuite('colline', 'hills', undefined, (t) => {
  expect(t.off).toBeGreaterThan(30);
  expect(t.arcs).toBeGreaterThan(20);
  expect(t.askew).toBeGreaterThan(8);
  expect(t.tiles).toBeGreaterThan(3000);
  expect((t.works.embankment ?? 0) + (t.works.cutting ?? 0)).toBeGreaterThan(100);
  expect((t.works.bridge ?? 0) + (t.works.high ?? 0)).toBeGreaterThan(20);
});
