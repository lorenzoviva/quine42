// The cut of the layout (T550, C6 of docs/design/terreno-ricco.md § 3.2 B, ADR-0284): a terrain that digs one or two levels where the layout
// of a new place writes it (a ditch, the trench of a railway, a sunken lane). What a terrain says, read without trusting; the cut on the
// levels of a place, within the step by construction (`cutLevels`: what a body walked between stays within a step); the network that reads
// it and moves its earth with the ramps'; only on the plans with the mark; the water that fills a ditch going under its surface; the same
// ground on a thin client. No call to the models.

import { describe, expect, it } from 'vitest';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { CUT_LIMITS, cutErrors, cutOf, readCut } from '../src/kernel/cut';
import { insetOf } from '../src/kernel/inset';
import { addMoved, cutLevels, placeNetwork, readMoved, STEP, type CutGround, type PlaceGround } from '../src/kernel/network';
import { toPalette } from '../src/kernel/agents/genesis';
import { Validator } from '../src/kernel/validator';
import { LEVEL } from '../src/kernel/relief';
import { fakeLink, type ChunkView } from '../src/session/protocol';
import { SessionServer } from '../src/session/server';
import { SessionClient } from '../src/session/client';
import { ThinClient } from '../src/session/thin';
import { developAll } from './espressivita/banco';

const ground = (extra: object = {}) => ({ name: 'fosso', layer: 'ground', solid: false, color: '#5a4a32', ...extra });

describe('lo scavo del layout: il campo (T550)', () => {
  it('si legge senza fidarsi: livelli interi, uno o due, mai oltre il gradino', () => {
    expect(readCut(1)).toBe(1);
    expect(readCut(2)).toBe(2);
    expect(readCut(1.4)).toBe(1);
    expect(readCut(7)).toBe(CUT_LIMITS[1]);
    for (const none of [0, 0.3, -2, undefined, null, 'fondo', NaN, Infinity, {}, []]) expect(readCut(none), String(none)).toBeUndefined();
    expect(CUT_LIMITS[1]).toBeLessThanOrEqual(STEP);
  });

  it('scava solo il suolo che si cammina, mai il suolo di base', () => {
    expect(cutOf(ground({ cut: 2 }), 'f')).toBe(2);
    expect(cutOf(ground({ cut: 2 }), 'g')).toBe(0);
    expect(cutOf({ name: 'muro', layer: 'wall', solid: true, cut: 2 }, 'h')).toBe(0);
    expect(cutOf({ name: 'pavimento', layer: 'floor', solid: false, cut: 2 }, 'l')).toBe(0);
    expect(cutOf({ name: 'acqua', layer: 'liquid', solid: true, cut: 2 }, 'w')).toBe(0);
    expect(cutOf({ name: 'fosso', solid: false, cut: 1 }, 'x')).toBe(1);
    expect(cutOf(ground(), 'f')).toBe(0);
    expect(cutOf(undefined)).toBe(0);
  });

  it('il validatore vuole 0, 1 o 2 livelli interi sul suolo che si cammina, mai sul suolo di base', () => {
    expect(cutErrors('f', ground())).toEqual([]);
    expect(cutErrors('f', ground({ cut: 1 }))).toEqual([]);
    expect(cutErrors('f', ground({ cut: 0 }))).toEqual([]);
    expect(cutErrors('g', ground({ cut: 0 }))).toEqual([]);
    for (const bad of [3, -1, 1.5, 'fondo']) expect(cutErrors('f', ground({ cut: bad })), String(bad)).toHaveLength(1);
    expect(cutErrors('g', ground({ cut: 1 }))).toHaveLength(1);
    expect(cutErrors('h', { name: 'muro', layer: 'wall', solid: true, cut: 1 })).toHaveLength(1);
    const manifest = (cut: unknown) =>
      JSON.stringify({ id: 'world.prova', name: 'prova', kind: 'generator', tiles: { f: { name: 'fosso', color: '#5a4a32', solid: false, layer: 'ground', cross: 'walk', cut } } });
    const v = new Validator({ check: () => undefined } as never);
    expect(v.parseManifest('modules/world.prova/manifest.json', manifest(2)).errors).toEqual([]);
    expect(v.parseManifest('modules/world.prova/manifest.json', manifest(4)).errors.join(' ')).toMatch(/cut/);
  });

  it('la Genesi passa lo scavo che il Cartografo dice solo al suolo che si cammina, mai al suolo di base né al sentiero', () => {
    const raw = (code: string, name: string, layer: string, cut?: unknown) => ({ code, name, description: '', color: '#5a4a32', layer, solid: layer !== 'ground', speed: 1, cut }) as never;
    const p = toPalette([raw('g', 'prato', 'ground', 2), raw('p', 'sentiero', 'ground', 1), raw('x', 'fosso', 'ground', 2), raw('a', 'trincea', 'ground', 9), raw('h', 'muro', 'wall', 1), raw('m', 'campo', 'ground', 'giù'), raw('s', 'sabbia', 'ground', 1)]);
    expect(p.x!.cut).toBe(2);
    expect(p.s!.cut).toBe(1);
    expect(p.a!.cut).toBe(CUT_LIMITS[1]);
    expect(p.g!.cut).toBeUndefined();
    expect(p.p!.cut).toBeUndefined();
    expect(p.h!.cut).toBeUndefined();
    expect(p.m!.cut).toBeUndefined();
  });

  it('un terreno che si scava non prende il rientro del suo nome: la sua profondità è lo scavo; ciò che dice vince', () => {
    expect(insetOf(ground(), 'f')).toBeLessThan(0);
    expect(insetOf(ground({ cut: 1 }), 'f')).toBe(0);
    expect(insetOf(ground({ cut: 1, inset: -0.05 }), 'f')).toBe(-0.05);
    expect(insetOf({ name: 'strada incassata', layer: 'ground', solid: false, cut: 2 }, 'e')).toBe(0);
  });
});

/** A square place of `S` tiles: its levels, what digs, what is water (swum), what is solid, what is a lot. */
function square(S: number, level: (c: number, r: number) => number, opts: { dig?: (c: number, r: number) => number; water?: (c: number, r: number) => boolean; solid?: (c: number, r: number) => boolean; lot?: (c: number, r: number) => boolean } = {}): CutGround & PlaceGround {
  const at = (i: number) => [i % S, Math.floor(i / S)] as const;
  const water = (i: number) => opts.water?.(...at(i)) ?? false;
  const solid = (i: number) => opts.solid?.(...at(i)) ?? false;
  return {
    size: S,
    levels: Array.from({ length: S * S }, (_, i) => level(...at(i))),
    cut: (i) => opts.dig?.(...at(i)) ?? 0,
    open: (i) => !solid(i),
    walked: (i) => !solid(i) && !water(i),
    swum: (i) => water(i),
    fixed: (i) => {
      const [c, r] = at(i);
      return c === 0 || r === 0 || c === S - 1 || r === S - 1 || water(i) || (opts.lot?.(c, r) ?? false);
    },
  };
}

/** The pairs of open tiles beside each other, not both swum, more than a step apart. */
function overStep(g: CutGround, levels: ArrayLike<number>): string[] {
  const S = g.size, out: string[] = [];
  for (let i = 0; i < S * S; i++)
    for (const n of [i % S < S - 1 ? i + 1 : -1, i + S < S * S ? i + S : -1]) {
      if (n < 0 || !g.open(i) || !g.open(n) || (g.swum(i) && g.swum(n))) continue;
      if (Math.abs(levels[i] - levels[n]) > STEP) out.push(`${i}-${n}`);
    }
  return out;
}

describe('lo scavo sui livelli di un luogo, entro il gradino (T550)', () => {
  it('sul piano un fosso scende di quanto dice, tranne sul bordo e sui lotti', () => {
    const S = 10;
    const g = square(S, () => 8, { dig: (_c, r) => (r === 4 ? 2 : 0), lot: (c, r) => c >= 6 && c <= 7 && r >= 3 && r <= 5 });
    const { levels, moved } = cutLevels(g);
    for (let c = 0; c < S; c++) {
      const want = c === 0 || c === S - 1 || c === 6 || c === 7 ? 8 : 6;
      expect(levels[4 * S + c], `col ${c}`).toBe(want);
    }
    expect(moved[String(4 * S + 3)]).toBe(-2);
    expect(moved[String(4 * S)]).toBeUndefined();
    expect(Object.values(moved).every((d) => d < 0)).toBe(true);
    // The levels given are not changed.
    expect(g.levels[4 * S + 3]).toBe(8);
  });

  it('su un pendio scende solo fin dove il gradino lo lascia: nessuna coppia nuova oltre il gradino', () => {
    const S = 10;
    // A slope of two levels a column, a ditch across it (along a row) and one along it (down a column).
    // A slope of a level a column, a ditch down it (the row 5) and one across it (the column 3).
    const g = square(S, (c) => 4 + c, { dig: (c, r) => (r === 5 || c === 3 ? 2 : 0) });
    expect(overStep(g, g.levels)).toEqual([]);
    const { levels } = cutLevels(g);
    expect(overStep(g, levels)).toEqual([]);
    const d = (c: number, r: number) => g.levels[r * S + c] - levels[r * S + c];
    // Down the slope: dug in full, but beside the border uphill (which is not dug), a level only.
    for (let c = 1; c < S - 2; c++) expect(d(c, 5), `col ${c}`).toBe(2);
    expect(d(S - 2, 5)).toBe(1);
    // Across it: the uphill side, a level higher, holds it at a level.
    for (let r = 1; r < S - 1; r++) if (r !== 5) expect(d(3, r), `row ${r}`).toBe(1);
    // On the steepest slope (a step a tile) a ditch down it is held from the top, tile by tile: not dug at all.
    const steep = square(S, (c) => 4 + 2 * c, { dig: (_c, r) => (r === 5 ? 2 : 0) });
    expect(Object.keys(cutLevels(steep).moved)).toEqual([]);
  });

  it('accanto all’acqua scende al più di un gradino sotto la sua superficie; un dirupo che non univa non lo trattiene', () => {
    const S = 8;
    const g = square(S, (c) => (c <= 2 ? 6 : c === 7 ? 20 : 7), { water: (c) => c <= 2, dig: (c, r) => (c === 3 || c === 6) && r > 0 && r < S - 1 ? 2 : 0 });
    const { levels } = cutLevels(g);
    for (let r = 1; r < S - 1; r++) {
      expect(levels[r * S + 3]).toBe(5);
      expect(levels[r * S + 3]).toBeLessThan(6);
      // Beside the cliff (20, not joined): dug as it says.
      expect(levels[r * S + 6]).toBe(5);
    }
    // The pairs over the step are those of before (the cliff), none new.
    const was = overStep(g, g.levels);
    expect(overStep(g, levels).filter((p) => !was.includes(p))).toEqual([]);
  });

  it('su campi a caso entro il gradino, con fossi a caso: ciò che era entro il gradino lo resta, niente sale, niente scende oltre lo scavo', () => {
    let s = 7;
    const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff), s / 0x7fffffff);
    for (let run = 0; run < 60; run++) {
      const S = 6 + Math.floor(rnd() * 12);
      // A field whose neighbours differ by at most a step: a random walk on the columns, then the rows.
      const lv: number[] = [];
      for (let r = 0; r < S; r++)
        for (let c = 0; c < S; c++) {
          const left = c ? lv[r * S + c - 1] : r ? lv[(r - 1) * S] : 10;
          const up = r ? lv[(r - 1) * S + c] : left;
          const lo = Math.max(left, up) - STEP, hi = Math.min(left, up) + STEP;
          lv.push(lo + Math.floor(rnd() * (hi - lo + 1)));
        }
      const dig = Array.from({ length: S * S }, () => (rnd() < 0.3 ? 1 + Math.floor(rnd() * 2) : 0));
      const solid = Array.from({ length: S * S }, () => rnd() < 0.1);
      const g = square(S, (c, r) => lv[r * S + c], { dig: (c, r) => dig[r * S + c], solid: (c, r) => solid[r * S + c] });
      expect(overStep(g, g.levels), `run ${run}`).toEqual([]);
      const { levels } = cutLevels(g);
      expect(overStep(g, levels), `run ${run}`).toEqual([]);
      for (let i = 0; i < S * S; i++) {
        expect(levels[i]).toBeLessThanOrEqual(lv[i]);
        expect(levels[i]).toBeGreaterThanOrEqual(lv[i] - dig[i]);
        if (!dig[i] || g.fixed(i) || solid[i]) expect(levels[i]).toBe(lv[i]);
      }
    }
  });

  it('la rete legge lo scavo e ne tiene la terra con quella delle rampe; la stessa raggiungibilità', () => {
    const S = 12;
    const level = (c: number, r: number) => 6 + ((c * 7 + r * 3) % 3);
    const plain = square(S, level);
    const dug = square(S, level, { dig: (c, r) => (r === 6 || c === 4 ? 2 : 0) });
    const a = placeNetwork(plain, S * 6, [S * 6 + S - 1], { roughness: 'hilly' });
    const b = placeNetwork(dug, S * 6, [S * 6 + S - 1], { roughness: 'hilly' });
    expect(Array.from(b.reach)).toEqual(Array.from(a.reach));
    expect(b.ramps).toEqual([]);
    expect(Object.keys(b.cut).length).toBeGreaterThan(0);
    // What the network moved is the cut (no ramp): the levels it gives are the levels plus the earth moved.
    expect(b.moved).toEqual(b.cut);
    const back = Int16Array.from(dug.levels as number[]);
    addMoved(back, b.moved);
    expect(Array.from(back)).toEqual(Array.from(b.levels));
    // The roughness is the place's, before the cut.
    expect(b.roughness).toBe(a.roughness);
    // The wire reads it as the ramps.
    expect(readMoved(b.moved, S)).toEqual(b.moved);
  });
});

/** The seed with a terrain of it that digs: `code` dug `cut` levels (the path: a sunken lane wherever the layout writes it). */
function dugSeed(code: string, cut: number): Record<string, string> {
  const files = { ...bundledFiles };
  const path = 'modules/world.terrain/manifest.json';
  const m = JSON.parse(files[path]!);
  m.tiles[code].cut = cut;
  files[path] = JSON.stringify(m);
  return files;
}

const S = 18;
async function boot(files: Record<string, string>) {
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
  await developAll(k);
  return k;
}
const planned = (k: Kernel) => new Map([...k.chunks.values()].filter((c) => c.stage === 'planned' && c.plan).map((c) => [c.key, c] as const));
const levelAt = (k: Kernel, c: number, r: number) => Math.round(k.groundAt(c + 0.5, r + 0.5) / LEVEL);

describe('lo scavo nel kernel (T550)', () => {
  it('un piano nuovo dice il segno e il suo sentiero si scava; la rete raggiunge ciò che raggiungeva, e nessuna coppia è oltre il gradino', async () => {
    const before = await boot(bundledFiles);
    const after = await boot(dugSeed('p', 2));
    expect(after.palette.p!.cut).toBe(2);
    const a = planned(before), b = planned(after);
    expect(a.size).toBeGreaterThan(0);
    expect([...b.keys()].sort()).toEqual([...a.keys()].sort());
    const liquid = (code: string | undefined) => after.palette[code ?? '']?.layer === 'liquid';
    let dug = 0, full = 0, flooded = 0;
    for (const [key, ca] of a) {
      const cb = b.get(key)!;
      expect(cb.plan!.cuts, key).toBe(true);
      // The same tiles, but where the water filled the lane dug under its surface (a canal).
      for (let i = 0; i < S * S; i++) if (cb.tiles[i] !== ca.tiles[i]) (expect(`${ca.tiles[i]}→${liquid(cb.tiles[i])}`, key).toBe('p→true'), flooded++);
      expect(Array.from(cb.network!.reach), key).toEqual(Array.from(ca.network!.reach));
      expect(cb.network!.stranded, key).toEqual([]);
      // The network's levels (the place alone, before the water flowed): only the lane, inside the border, went down, at most two levels.
      const na = ca.network!.levels, nb = cb.network!.levels;
      for (let i = 0; i < S * S; i++) {
        const c = i % S, r = (i - c) / S, d = na[i] - nb[i];
        if (ca.tiles[i] !== 'p' || c === 0 || r === 0 || c === S - 1 || r === S - 1) {
          expect(d, `${key} ${c},${r}`).toBe(0);
          continue;
        }
        expect(d).toBeGreaterThanOrEqual(0);
        expect(d).toBeLessThanOrEqual(2);
        if (d) dug++;
        if (d === 2) full++;
        expect((cb.network!.cut[String(i)] ?? 0) + d, `${key} ${c},${r}`).toBe(0);
        // No pair of open tiles beside each other more than a step apart (the relief of today has none).
        for (const n of [c + 1 < S ? i + 1 : -1, i + S < S * S ? i + S : -1])
          if (n >= 0 && before.palette[ca.tiles[n]]?.solid === false) expect(Math.abs(nb[i] - nb[n]), `${key} ${c},${r}`).toBeLessThanOrEqual(STEP);
      }
      // The earth moved is the place's ramps, as the wire says them.
      expect(cb.ramps, key).toEqual(Object.keys(cb.network!.moved).length ? cb.network!.moved : undefined);
    }
    // The feet's levels: where no water flowed nearby, the ground of before with the cut's earth.
    const fresh = (x: number, y: number) => liquid(after.tileAt(x, y)) && !liquid(before.tileAt(x, y));
    const nearFlood = (x: number, y: number) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (fresh(x + dx, y + dy)) return true;
      return false;
    };
    let feet = 0;
    for (const [key, ca] of a)
      for (let i = 0; i < S * S; i++) {
        const col = ca.cx * S + (i % S), row = ca.cy * S + Math.floor(i / S);
        if (nearFlood(col, row)) continue;
        expect(levelAt(after, col, row), `${key} ${i}`).toBe(levelAt(before, col, row) + (b.get(key)!.network!.cut[String(i)] ?? 0));
        feet++;
      }
    expect(feet).toBeGreaterThan(0);
    expect(dug).toBeGreaterThan(0);
    expect(full).toBeGreaterThan(0);
    // The seed's paths run along its lakes: somewhere the water filled the lane.
    expect(flooded).toBeGreaterThan(0);
  }, 90_000);

  it('un piano di prima, senza il segno, tiene i suoi livelli', async () => {
    const k = await boot(dugSeed('p', 2));
    const ch = [...planned(k).values()].find((c) => Object.keys(c.network?.cut ?? {}).length)!;
    expect(ch).toBeDefined();
    const kk = k as unknown as { applyPlan(ch: Chunk, plan: unknown): void };
    const was = Array.from({ length: S * S }, (_, i) => levelAt(k, ch.cx * S + (i % S), ch.cy * S + Math.floor(i / S)));
    delete ch.plan!.cuts;
    kk.applyPlan(ch, ch.plan);
    expect(Object.keys(ch.network!.cut)).toEqual([]);
    const now = Array.from({ length: S * S }, (_, i) => levelAt(k, ch.cx * S + (i % S), ch.cy * S + Math.floor(i / S)));
    let higher = 0;
    for (let i = 0; i < S * S; i++) if (now[i] !== was[i]) (expect(now[i]).toBeGreaterThan(was[i]), higher++);
    expect(higher).toBeGreaterThan(0);
  }, 60_000);

  it('l’acqua riempie un fosso che scende sotto la sua superficie, e il fosso diventa acqua', async () => {
    // The lanes of the seed beside its lakes, dug two levels: where they go under the water's surface, the water flows in.
    const k = await boot(dugSeed('p', 2));
    const liquid = (code: string | undefined) => k.palette[code ?? '']?.layer === 'liquid';
    for (let i = 0; i < 20_000 && k.water.moving; i++) k.tick(1 / 60);
    expect(k.water.moving).toBe(false);
    // The sand the cut dug, filled or not.
    const filled: Array<[number, number]> = [];
    let dry = 0;
    for (const ch of planned(k).values())
      for (const i of Object.keys(ch.network?.cut ?? {}).map(Number)) {
        const col = ch.cx * S + (i % S), row = ch.cy * S + Math.floor(i / S);
        if (!liquid(ch.tiles[i])) {
          dry++;
          continue;
        }
        filled.push([col, row]);
        // Water as any filled hollow: the plan keeps its water and what it was (the sand), and the tile is water of the plan's edits.
        const rec = ch.plan!.water?.[String(i)];
        expect(rec, `${col},${row}`).toBeDefined();
        expect(rec![2], `${col},${row}`).toBe('p');
        expect(liquid(ch.plan!.edits?.[String(i)])).toBe(true);
      }
    expect(filled.length).toBeGreaterThan(0);
    expect(dry).toBeGreaterThan(0);
    // At the surface of the water it joined, never lowered again by the earth its cut moved.
    for (const [c, r] of filled) {
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dc, dr]) => [c + dc, r + dr]).filter(([x, y]) => liquid(k.tileAt(x, y)));
      expect(near.length).toBeGreaterThan(0);
      for (const [x, y] of near) expect(Math.abs(k.groundAt(c + 0.5, r + 0.5) - k.groundAt(x + 0.5, y + 0.5)), `${c},${r}`).toBeLessThanOrEqual(STEP * LEVEL);
    }
    // Without the cut the same lane stays a lane: the water came because it was dug.
    const plain = await boot(bundledFiles);
    for (let p = 0; p < 2000 && plain.water.moving; p++) plain.tick(1 / 60);
    let same = 0;
    for (const [c, r] of filled) if (plain.chunkAt(c, r)?.stage === 'planned') (expect(plain.tileAt(c, r), `${c},${r}`).toBe('p'), same++);
    expect(same).toBeGreaterThan(0);
  }, 120_000);

  it('un client sottile riceve la terra mossa dallo scavo e ha i livelli del server', async () => {
    const files = dugSeed('p', 2);
    const cfg = JSON.parse(files['universe.json']!);
    files['universe.json'] = JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3 } }, null, 2);
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    const server = new SessionServer(k);
    const { server: s, client: c } = fakeLink();
    const views: ChunkView[] = [];
    c.onMessage((m) => void views.push(...((m as { chunks?: ChunkView[] }).chunks ?? [])));
    server.connect(s);
    const session = new SessionClient(c, { id: 'anna', name: 'Anna' });
    await session.ready;
    const mirror = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
    const thin = new ThinClient(mirror, session);
    const run = (frames: number) => {
      for (let i = 0; i < frames; i++) {
        mirror.tick(1 / 60);
        thin.frame(1 / 60);
        server.tick(1 / 60);
      }
    };
    for (let i = 0; i < 160 && !(k.chunks.get('0,0')?.stage === 'planned' && [...k.chunks.values()].every((ch) => ch.stage === 'planned')); i++) {
      run(1);
      await new Promise((r) => setTimeout(r, 25));
    }
    run(6);
    const withCut = [...planned(k).values()].filter((ch) => Object.keys(ch.network?.cut ?? {}).length);
    const dug = withCut.filter((ch) => mirror.chunks.get(ch.key)?.stage === 'planned');
    expect([withCut.length > 0, dug.length > 0]).toEqual([true, true]);
    for (const ch of dug) {
      expect(views.find((v) => v.key === ch.key && v.ramps)?.ramps, ch.key).toEqual(ch.ramps);
      expect(mirror.chunks.get(ch.key)!.ramps, ch.key).toEqual(ch.ramps);
      for (const k2 of Object.keys(ch.network!.cut)) {
        const i = Number(k2), x = ch.cx * S + (i % S) + 0.5, y = ch.cy * S + Math.floor(i / S) + 0.5;
        expect(mirror.groundAt(x, y), `${ch.key} ${i}`).toBe(k.groundAt(x, y));
      }
    }
  }, 90_000);
});
