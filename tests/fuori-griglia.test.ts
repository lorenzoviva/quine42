// T744 (ADR-0413): the ways of the field, pure. Out of town a railway and a high road leave the borders of the places (`worldnet.ts`,
// `fieldway.ts`): on the reliefs of the proof (rolling hills, terraces with their cliffs, a coast), eight seeds each, a world composed
// in three orders is the same world, every place carves the same line tile by tile, a body walks every span from node to node, no rail
// turns at an elbow, and the track is one line from a town to the next.
import { describe, expect, it } from 'vitest';
import { NET_PROOF_SEEDS, proofSource } from '../src/kernel/netproof';
import { NET_LIMITS, type NetSource } from '../src/kernel/worldnet';
import { withDistricts } from './reti-mondo-criteri';
import { coastSource, fieldCriteria, offGridTypes } from './fuori-griglia-criteri';

const RELIEFS: Record<string, (seed: number) => NetSource> = {
  colline: (seed) => proofSource('hills', seed),
  terrazze: (seed) => proofSource('terraces', seed),
  costa: (seed) => coastSource(seed),
};

describe('le vie del campo sui rilievi di prova, otto semi', () => {
  const totals: Record<string, { made: number; off: number; arcs: number; askew: number; run: number; works: Record<string, number> }> = {};

  for (const [name, make] of Object.entries(RELIEFS))
    it.each(NET_PROOF_SEEDS)(`${name}, seme %i: tre ordini lo stesso mondo, ogni luogo incide la stessa linea, un corpo e un binario da nodo a nodo, nessun gomito`, (seed) => {
      const got = fieldCriteria(withDistricts(make(seed), seed), seed, offGridTypes());
      expect(got.same).toBe(true);
      expect(got.carve.breaks).toEqual([]);
      expect(got.unwalked).toEqual([]);
      expect(got.unjoined).toEqual([]);
      expect(got.kinks.kinks).toEqual([]);
      expect(got.track.breaks).toEqual([]);
      expect(got.joins).toEqual([]);
      expect(got.disagree).toEqual([]);
      const t = (totals[name] ??= { made: 0, off: 0, arcs: 0, askew: 0, run: 0, works: {} });
      t.made += got.spans.filter((s) => s.made).length;
      t.off += got.off.length;
      t.arcs += got.kinks.arcs;
      t.askew += got.kinks.askew;
      t.run += got.track.run;
      for (const [w, n] of Object.entries(got.works)) t.works[w] = (t.works[w] ?? 0) + n;
    });

  it('sugli otto semi: le tratte lasciano la griglia fuori città, su rettilinei di sbieco e archi ampi', () => {
    for (const [name, t] of Object.entries(totals)) {
      console.log(`${name}: ${t.off} tratte fuori griglia su ${t.made} fatte, ${t.arcs} archi, ${t.askew} rettilinei di sbieco, ${Math.round(t.run)} caselle di binario percorse; opere ${JSON.stringify(t.works)}`);
      expect(t.off, name).toBeGreaterThan(20);
      expect(t.arcs, name).toBeGreaterThan(20);
      expect(t.askew, name).toBeGreaterThan(5);
      expect(t.run, name).toBeGreaterThan(200);
    }
    expect(NET_LIMITS.rail).toBe(6);
  });
});
