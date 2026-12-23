// T744 (ADR-0413): the ways of the field on a relief of the game, eight seeds (what the three tests of the reliefs share: the rolling
// hills, the true relief of the frontier, the islands of an archipelago). The ground is read through `Kernel.netSource`, as the game reads
// it; nothing of the universe changes. On every seed a world composed in three orders is the same world, every place carves the same line
// tile by tile, a body walks every span from the node of a ward to the next and the track is one line between them, no way turns at an
// elbow, and a way leaves the borders cleanly where the land opens.
import { describe, expect, it } from 'vitest';
import { NET_WHY, netTypes } from '../src/kernel/worldnet';
import { SEEDS, world, type Nature } from './idrografia-criteri';
import { worldFieldCriteria } from './fuori-griglia-criteri';

/** What the eight seeds of a relief count together. */
export interface ReliefTotals {
  made: number;
  off: number;
  refused: number;
  arcs: number;
  askew: number;
  tiles: number;
  works: Record<string, number>;
}

/** The tests of a relief: the criteria on each of the eight seeds, then `last` on what they count together. */
export function reliefSuite(name: string, nature: Nature, theme: 'western' | undefined, last: (t: ReliefTotals) => void): void {
  describe(`le vie del campo sul rilievo del gioco: ${name}, otto semi`, () => {
    const t: ReliefTotals = { made: 0, off: 0, refused: 0, arcs: 0, askew: 0, tiles: 0, works: {} };

    it.each(SEEDS)('seme %i: tre ordini lo stesso mondo, ogni luogo incide la stessa linea, un corpo e un binario da nodo a nodo, nessun gomito', async (seed) => {
      const k = await world(nature, seed, theme);
      const before = JSON.stringify(k.repo.working);
      const places = k.chunks.size;
      const got = worldFieldCriteria(k, seed, undefined, 4);
      expect(got.same).toBe(true);
      expect(got.carve.breaks).toEqual([]);
      expect(got.unwalked).toEqual([]);
      expect(got.unjoined).toEqual([]);
      expect(got.kinks.kinks).toEqual([]);
      expect(got.track.breaks).toEqual([]);
      expect(got.joins).toEqual([]);
      expect(got.disagree).toEqual([]);
      // A span is whole or absent, and what is absent says why.
      for (const s of got.spans) {
        if (s.made) t.made++;
        else (t.refused++, expect(Object.keys(NET_WHY)).toContain(s.why));
      }
      t.off += got.off.length;
      t.arcs += got.kinks.arcs;
      t.askew += got.kinks.askew;
      t.tiles += got.carve.tiles;
      for (const [w, n] of Object.entries(got.works)) t.works[w] = (t.works[w] ?? 0) + n;
      // Pure: the universe is as it was, no place was made, no fault raised.
      expect(JSON.stringify(k.repo.working)).toBe(before);
      expect(k.chunks.size).toBe(places);
      expect(k.faults.list()).toEqual([]);
      expect(netTypes(k.files)).toEqual([]);
    }, 240_000);

    it('sugli otto semi: quante tratte lasciano la griglia, e con quali opere', () => {
      console.log(`${name}: ${t.off} tratte fuori griglia su ${t.made} fatte (${t.refused} rifiutate), ${t.tiles} caselle di via, ${t.arcs} pezzi d'arco, ${t.askew} rettilinei di sbieco; opere ${JSON.stringify(t.works)}`);
      last(t);
    });
  });
}
