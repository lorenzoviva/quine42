// A ceiling on repetition in the composer (T676d, ADR-0387; the author's B): each use of a structure of the library in the places within
// `REPEAT_RADIUS` halves its weight, never forbids it; where no role the map names has a voice for a lot, the common house stands in for them
// (the voices of no role are rare, never on every small lot: sidera's printing houses); a thing wider than a tile goes inside only a structure
// with rooms (the press of sidera, in another house or on the street). Pure, on many seeds, and the uses the kernel counts from the plans
// written around a place.

import { describe, expect, it } from 'vitest';
import { composePlace, REPEAT_DECAY, REPEAT_RADIUS, repeatDamp, type ComposeInput, type ComposeStructure } from '../src/kernel/compose';
import { drawVoice, type Role } from '../src/kernel/distributions';
import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks } from '../src/kernel/chunks';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import type { ChunkPlan } from '../src/kernel/agents/cartography';

const structure = (concept: string, role?: Role, size: ComposeStructure['size'] = 'large'): ComposeStructure => ({ concept, size, ...(role ? { role } : {}) });

const input = (over: Partial<ComposeInput> = {}): ComposeInput => ({
  seed: 7,
  cx: 3,
  cy: 4,
  environments: [{ id: 'town', name: 'Paese', description: 'Case e botteghe.' }],
  things: [],
  indoor: new Set(['f']),
  fragments: [],
  laid: () => ({ codes: new Set(['g', 'p', 'f']), structures: [structure('casa di ringhiera', 'dwelling'), structure('bottega del fabbro', 'shop'), structure('mercato coperto', 'shop')] }),
  weights: { structures: new Map([['dwelling', 60], ['shop', 20], ['none', 5]]) },
  ...over,
});

/** The structure of the largest lot of a composed place, or `-` for none. */
const chosen = (plan: ChunkPlan | undefined) => plan?.structures?.[0]?.concept ?? '-';

/** The places of a square around the start, the nearest first, as a wanderer walks out of it. */
function spiral(r: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let cy = -r; cy <= r; cy++) for (let cx = -r; cx <= r; cx++) out.push([cx, cy]);
  return out.sort((a, b) => Math.max(Math.abs(a[0]), Math.abs(a[1])) - Math.max(Math.abs(b[0]), Math.abs(b[1])) || a[1] - b[1] || a[0] - b[0]);
}

/** A world composed place by place, each counting the structures of those composed before within the radius (what the kernel does). */
function world(seed: number, r: number, damped: boolean, over: Partial<ComposeInput> = {}): Map<string, string> {
  const out = new Map<string, string>();
  for (const [cx, cy] of spiral(r)) {
    const uses = new Map<string, number>();
    for (let dy = -REPEAT_RADIUS; dy <= REPEAT_RADIUS; dy++)
      for (let dx = -REPEAT_RADIUS; dx <= REPEAT_RADIUS; dx++) {
        const c = (dx || dy) && out.get(`${cx + dx},${cy + dy}`);
        if (c && c !== '-') uses.set(c, (uses.get(c) ?? 0) + 1);
      }
    out.set(`${cx},${cy}`, chosen(composePlace(input({ seed, cx, cy, ...(damped ? { uses } : {}), ...over }))));
  }
  return out;
}

/** The most uses of one structure around any place of a world (within the radius, the place itself included). */
function crowd(w: Map<string, string>): { most: number; concept: string } {
  let best = { most: 0, concept: '-' };
  for (const key of w.keys()) {
    const [cx, cy] = key.split(',').map(Number);
    const n = new Map<string, number>();
    for (let dy = -REPEAT_RADIUS; dy <= REPEAT_RADIUS; dy++)
      for (let dx = -REPEAT_RADIUS; dx <= REPEAT_RADIUS; dx++) {
        const c = w.get(`${cx + dx},${cy + dy}`);
        if (c && c !== '-') n.set(c, (n.get(c) ?? 0) + 1);
      }
    for (const [concept, m] of n) if (m > best.most) best = { most: m, concept };
  }
  return best;
}

/** The longest run of places with the same structure along a row or a column of a world. */
function run(w: Map<string, string>): number {
  let best = 0;
  for (const [key, c] of w) {
    if (c === '-') continue;
    const [cx, cy] = key.split(',').map(Number);
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      let n = 1;
      while (w.get(`${cx + dx * n},${cy + dy * n}`) === c) n++;
      best = Math.max(best, n);
    }
  }
  return best;
}

describe('il peso che cala con gli usi (T676d)', () => {
  it('ogni uso attorno dimezza il peso, senza divieto', () => {
    expect(repeatDamp(undefined)).toBe(1);
    expect(repeatDamp(0)).toBe(1);
    expect(repeatDamp(1)).toBe(REPEAT_DECAY);
    expect(repeatDamp(3)).toBe(REPEAT_DECAY ** 3);
    expect(repeatDamp(NaN)).toBe(1);
    expect(REPEAT_RADIUS).toBe(3);
    // Used ten times around, still drawn now and then.
    let seen = 0;
    for (let cx = 0; cx < 4000; cx++) if (chosen(composePlace(input({ cx, uses: new Map([['casa di ringhiera', 10]]) }))) === 'casa di ringhiera') seen++;
    expect(seen).toBeGreaterThan(0);
  });

  it('un ruolo con una voce sola: il suo peso si dimezza nel sorteggio intero, e cede a none e agli altri ruoli', () => {
    const share = (uses?: Map<string, number>) => {
      let n = 0;
      for (let cx = 0; cx < 6000; cx++) if (chosen(composePlace(input({ cx, ...(uses ? { uses } : {}) }))) === 'casa di ringhiera') n++;
      return n / 6000;
    };
    // 60 against 25: about 0.71; used once, 30 against 25 (0.55); twice, 15 against 25 (0.375).
    expect(Math.abs(share() - 60 / 85)).toBeLessThan(0.03);
    expect(Math.abs(share(new Map([['casa di ringhiera', 1]])) - 30 / 55)).toBeLessThan(0.03);
    expect(Math.abs(share(new Map([['casa di ringhiera', 2]])) - 15 / 40)).toBeLessThan(0.03);
  });

  it('fra le voci di un ruolo la ripetuta perde la sua parte, e il ruolo solo quella', () => {
    const voices = [
      { item: 'a', role: 'shop' as Role, weight: 1, keys: ['a'], damp: 0.5 },
      { item: 'b', role: 'shop' as Role, weight: 1, keys: ['b'] },
    ];
    const seen = new Map<string, number>();
    for (let h = 0; h < 6000; h++) {
      const v = drawVoice(voices, new Map([['shop', 3], ['none', 1]]), undefined, Math.imul(h + 1, 2654435761), 1) ?? '-';
      seen.set(v, (seen.get(v) ?? 0) + 1);
    }
    // The shops weigh 3 × (0.5 + 1) / 2 = 2.25 against `none` at 1: a 0.75 / 3.25, b 1.5 / 3.25, none 1 / 3.25.
    expect(Math.abs((seen.get('a') ?? 0) / 6000 - 0.75 / 3.25)).toBeLessThan(0.03);
    expect(Math.abs((seen.get('b') ?? 0) / 6000 - 1.5 / 3.25)).toBeLessThan(0.03);
    expect(Math.abs((seen.get('-') ?? 0) / 6000 - 1 / 3.25)).toBeLessThan(0.03);
  });

  it('senza usi attorno il sorteggio è quello di prima', () => {
    for (let cx = 0; cx < 300; cx++) expect(composePlace(input({ cx, uses: new Map() }))).toEqual(composePlace(input({ cx })));
    // The fallback weights (no distribution): the same where nothing is used around.
    for (let cx = 0; cx < 300; cx++) expect(composePlace(input({ cx, weights: undefined, uses: new Map([['altro', 2]]) }))).toEqual(composePlace(input({ cx, weights: undefined })));
  });

  it('su molti semi nessuna voce si affolla attorno a un luogo: una città non ha dieci case uguali di fila', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const free = crowd(world(seed, 6, false));
      const damped = crowd(world(seed, 6, true));
      // Without the ceiling the lone dwelling fills about three quarters of the 49 places around (35-41 on these seeds).
      expect(free.most).toBeGreaterThanOrEqual(32);
      // With it, at most about two in five, and half of what it was.
      expect(damped.most).toBeLessThanOrEqual(20);
      expect(damped.most * 1.8).toBeLessThanOrEqual(free.most);
      // And no row or column with the same house six times in a row (7-13 without the ceiling, 3-5 with it).
      expect(run(world(seed, 6, true))).toBeLessThanOrEqual(5);
    }
  });

  it('il peso cala anche senza distribuzioni (i pesi alla pari)', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const over = { weights: undefined, laid: () => ({ codes: new Set(['g']), structures: [structure('casa di ringhiera', 'dwelling')] }) };
      expect(crowd(world(seed, 6, true, over)).most).toBeLessThan(crowd(world(seed, 6, false, over)).most);
    }
  });
});

describe('le voci senza ruolo e la casa comune (T676d)', () => {
  // Sidera's small lots: the named roles all Large or more, which a lot of 5 does not hold; only the two Medium printing houses of no role fit.
  const small = (over: Partial<ComposeInput> = {}) =>
    input({
      laid: () => ({ codes: new Set(['g', 'p']), structures: [structure('la stamperia dei fogli del rione', undefined, 'medium'), structure('la stamperia del cortile', undefined, 'medium')] }),
      weights: { structures: new Map([['shop', 45], ['inn', 20], ['craft', 10], ['storage', 10], ['dwelling', 8], ['civic', 7]]) },
      ...over,
    });

  it('una voce senza ruolo non va su ogni lotto piccolo: la casa comune sta per i ruoli che non hanno voci', () => {
    let printing = 0;
    for (let cx = 0; cx < 4000; cx++) if (chosen(composePlace(small({ cx }))) !== '-') printing++;
    // Before: the map has no `none`, the tag `other` at 1 was the only choice, a printing house on every small lot. Now 1 against 100.
    expect(printing / 4000).toBeLessThan(0.03);
    expect(printing).toBeGreaterThan(0);
  });

  it('dove la mappa pesa «other» il suo peso vale, contro i ruoli assenti', () => {
    let printing = 0;
    const weights = { structures: new Map([['dwelling', 50], ['other', 50]]) };
    for (let cx = 0; cx < 4000; cx++) if (chosen(composePlace(small({ cx, weights }))) !== '-') printing++;
    expect(Math.abs(printing / 4000 - 0.5)).toBeLessThan(0.03);
  });

  it('dove un ruolo pesato ha una voce, i ruoli assenti non vanno alla casa comune (come prima)', () => {
    const laid = () => ({ codes: new Set(['g']), structures: [structure('casa di ringhiera', 'dwelling')] });
    const weights = { structures: new Map([['dwelling', 10], ['shop', 90]]) };
    for (let cx = 0; cx < 200; cx++) expect(chosen(composePlace(input({ cx, laid, weights })))).toBe('casa di ringhiera');
  });
});

describe('le cose larghe dentro (T676d)', () => {
  const press = { id: 'obj.torchio', tiles: ['f'], chance: 1, max: 1, wide: true };
  const chest = { id: 'obj.cassa', tiles: ['f'], chance: 1, max: 1 };
  const one = (s: ComposeStructure | undefined) => () => ({ codes: new Set(['g', 'f']), structures: s ? [s] : [] });

  it('il torchio solo in una struttura che lo regge: mai senza struttura né in una Media', () => {
    for (let cx = 0; cx < 200; cx++) {
      for (const s of [undefined, structure('la stamperia del cortile', 'craft', 'medium')]) {
        const plan = composePlace(input({ cx, things: [press, chest], laid: one(s), weights: undefined }));
        expect(plan?.objects.some((o) => o.module === 'obj.torchio')).toBe(false);
        expect(plan?.objects.some((o) => o.module === 'obj.cassa')).toBe(true);
      }
    }
  });

  it('in una Grande sì, quando il lotto la veste', () => {
    let kept = 0, drawn = 0;
    for (let cx = 0; cx < 400; cx++) {
      const plan = composePlace(input({ cx, things: [press], laid: one(structure('una stamperia di cortile', 'craft', 'large')), weights: undefined }));
      if (chosen(plan) === '-') continue;
      drawn++;
      if (plan?.objects.some((o) => o.module === 'obj.torchio' && o.where === 'inside')) kept++;
    }
    expect(drawn).toBeGreaterThan(0);
    expect(kept).toBe(drawn);
  });

  it('fuori (sulla strada) una cosa larga resta dove la sua regola la vuole', () => {
    const cart = { id: 'obj.carro', tiles: ['g'], chance: 1, max: 1, wide: true };
    const plan = composePlace(input({ things: [cart], laid: one(undefined), weights: undefined }));
    expect(plan?.objects).toEqual([{ module: 'obj.carro', where: 'outside' }]);
  });
});

describe('gli usi che il kernel conta (T676d)', () => {
  it('le strutture dei piani scritti entro 3 luoghi, una per uso, mai quelle dei complessi né oltre il raggio', async () => {
    const chunks = new MemoryChunks();
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels(), chunks });
    const kk = k as unknown as {
      recordKey(ch: { cx: number; cy: number; key: string }): string;
      chunkKey(cx: number, cy: number): string;
      plansAround(ch: { cx: number; cy: number }): Promise<Map<string, ChunkPlan>>;
      structureUses(ch: { cx: number; cy: number }, around: Map<string, ChunkPlan>): Map<string, number>;
    };
    const plan = (concepts: Array<{ concept: string; complex?: string }>): ChunkPlan => ({ place: { name: 'Luogo', description: '' }, layout: 'x', objects: [], ground: [], fresh: [], runes: [], structures: concepts.map((c) => ({ size: 'large', ...c })) });
    const put = (cx: number, cy: number, p: ChunkPlan) => chunks.save(kk.recordKey({ cx, cy, key: kk.chunkKey(cx, cy) }), { plan: p });
    await put(41, 40, plan([{ concept: 'casa' }]));
    await put(43, 43, plan([{ concept: 'casa' }, { concept: 'forno' }]));
    await put(37, 40, plan([{ concept: 'casa' }]));
    await put(36, 40, plan([{ concept: 'casa' }]));
    await put(40, 41, plan([{ concept: 'quartiere', complex: 'blocco' }]));
    await put(40, 40, plan([{ concept: 'casa' }]));
    const at = { cx: 40, cy: 40 };
    const uses = kk.structureUses(at, await kk.plansAround(at));
    expect(Object.fromEntries(uses)).toEqual({ casa: 3, forno: 1 });
  });
});
