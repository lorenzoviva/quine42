// T704 (ADR-0381): the hydrography of a universe born before it (D1 B of T698: the seen land as a wall). Opened by this kernel, a universe
// whose Genesis came before the hydrography and that has places with a plan gets the hydrography beyond what it had seen, never written in
// its nature: the first sheet is made with the seen places as walls (written with it, `HydroSheet.seen`), the old water that leaves them
// comes into the sheet where it left (`Inflow.from`, `at`) and goes on as a river; every seen place is laid again with the same draft, the
// same tiles and the same levels (criterion 16), with the places of now beside it too; the new places have the mark, and a thin client is told
// which places have it.
import { describe, expect, it } from 'vitest';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { memoryStore, type KeyValueStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { MemoryChunks, type ChunkStore } from '../src/kernel/chunks';
import { frameOf, parseSheet, RIVER_ENDS, sheetErrors, sheetPath, SHEET_PLACES, type HydroSheet } from '../src/kernel/hydro';
import { LEVEL } from '../src/kernel/relief';
import { crossingCodes } from '../src/kernel/crossings';
import { SessionServer } from '../src/session/server';
import { SessionClient } from '../src/session/client';
import { ThinClient } from '../src/session/thin';
import { fakeLink, type ChunkView } from '../src/session/protocol';
import { standAt } from './cala';
import { worldFiles, type Nature } from './idrografia-criteri';
import { laid } from './idrografia-mondo';

const SEED = 1337;
const S = 18;

const models = () => {
  const ai = new MockAiModels();
  ai.latency = 0;
  return ai;
};

interface Before {
  store: KeyValueStore;
  chunks: ChunkStore;
  files: Record<string, string>;
  seen: Array<[number, number]>;
  was: Map<string, ReturnType<typeof laid>>;
}

/**
 * A universe born before the hydrography: the example world of a nature, a Genesis (a commit of its own, as every Genesis leaves), the
 * places of a square around the origin planned by a kernel that has no hydrography (as every kernel before this one), and what they were.
 */
async function bornBefore(nature: Nature, theme: 'western' | undefined, r: number, multi = false): Promise<Before> {
  const store = memoryStore();
  const chunks = new MemoryChunks();
  let files = worldFiles(nature, SEED, theme);
  if (multi) {
    const cfg = JSON.parse(files['universe.json']);
    files = { ...files, 'universe.json': `${JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3 } }, null, 2)}\n` };
  }
  const k = await Kernel.boot({ files, store, ai: models(), chunks });
  // The example world has no hydrography, and does not get it: it waits for its Genesis.
  expect(k.lateHydro()).toBe(false);
  k.repo.write('world/prova.md', 'la Genesi\n');
  k.repo.commit('genesi: un mondo di prima', 'agent');
  const seen: Array<[number, number]> = [];
  for (let cy = -r; cy <= r; cy++) for (let cx = -r; cx <= r; cx++) seen.push([cx, cy]);
  for (const [cx, cy] of seen) expect(await k.planAhead(cx, cy)).toBe('nuovo');
  for (const [cx, cy] of seen) expect(k.chunks.get(`${cx},${cy}`)!.plan!.hydro).toBeUndefined();
  return { store, chunks, files: { ...k.repo.head().files }, seen, was: new Map(seen.map(([cx, cy]) => [`${cx},${cy}`, laid(k, cx, cy)])) };
}

/** The universe opened by this kernel, on the same repository and the same plans. */
const reopen = (b: Before, files = b.files): Promise<Kernel> => Kernel.boot({ files, store: b.store, ai: models(), chunks: b.chunks });

/** Whether every seen place is laid as it was: its draft, its tiles, the level of every tile. */
function unchanged(k: Kernel, b: Before): string[] {
  const out: string[] = [];
  for (const [cx, cy] of b.seen) {
    const now = laid(k, cx, cy), was = b.was.get(`${cx},${cy}`)!;
    if (now.draft !== was.draft) out.push(`${cx},${cy}: la bozza`);
    if (now.tiles !== was.tiles) out.push(`${cx},${cy}: le caselle`);
    const moved = now.levels.filter((v, i) => v !== was.levels[i]).length;
    if (moved) out.push(`${cx},${cy}: ${moved} livelli`);
  }
  return out;
}

/** The old waters of a sheet, each with where it crosses the border: the new place, the line of its tiles on the border and the seen line across. */
function oldWaters(sheet: HydroSheet) {
  const f = frameOf(sheet);
  const tileOf = (c: number) => [f.x0 + (c % f.n) * f.cell, f.y0 + Math.floor(c / f.n) * f.cell];
  return sheet.inflows.flatMap((w, k) => {
    if (w.from === undefined) return [];
    const [fx, fy] = tileOf(w.from), [tx, ty] = tileOf(w.cell);
    const cx = Math.floor(tx / S), cy = Math.floor(ty / S);
    const vertical = Math.floor(fx / S) !== cx;
    const line = (seen: boolean) =>
      Array.from({ length: S }, (_, a): [number, number] =>
        vertical ? [fx < tx ? (seen ? cx * S - 1 : cx * S) : seen ? cx * S + S : cx * S + S - 1, cy * S + a] : [cx * S + a, fy < ty ? (seen ? cy * S - 1 : cy * S) : seen ? cy * S + S : cy * S + S - 1],
      );
    return [{ w, k, cx, cy, seen: line(true), now: line(false) }];
  });
}

const liquidAt = (k: Kernel, x: number, y: number): boolean => {
  const ch = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`);
  return !!ch && k.palette[ch.tiles[(y - ch.cy * S) * S + (x - ch.cx * S)]]?.layer === 'liquid';
};

/** Where a river of a sheet goes in the end: through the rivers it joins, to the sea, a lake, the edge, where it dries. */
function endOf(sheet: HydroSheet, river: number): string {
  let rv = sheet.rivers[river];
  for (let guard = 0; guard < 4096 && rv.end === 'river'; guard++) {
    const next = sheet.rivers.findIndex((o) => o !== rv && o.cells.includes(rv.to));
    if (next < 0) return 'river';
    rv = sheet.rivers[next];
  }
  return rv.end;
}

const riverOf = (sheet: HydroSheet, inflow: number): number => sheet.rivers.findIndex((rv) => rv.from === 'inflow' && rv.source === inflow);

async function checkWorld(nature: Nature, theme: 'western' | undefined, r: number): Promise<{ k: Kernel; sheet: HydroSheet; b: Before }> {
  const b = await bornBefore(nature, theme, r);
  const k = await reopen(b);
  // The hydrography beyond what was seen, never in its nature nor in its premises: universe.json is the one it had.
  expect(k.lateHydro()).toBe(true);
  expect(k.hydroWorld()).toBe(true);
  expect(k.config.nature.hydro).toBeUndefined();
  expect(k.config.hydro).toBeUndefined();
  expect(k.files['universe.json']).toBe(b.files['universe.json']);
  for (const [cx, cy] of b.seen) await k.planAhead(cx, cy);
  const sheet = parseSheet(k.files[sheetPath(0, 0, 0)])!;
  expect(sheet).toBeDefined();
  expect(sheetErrors(sheet)).toEqual([]);
  // The seen places are written with the sheet.
  const f = frameOf(sheet);
  expect(sheet.seen).toEqual(b.seen.map(([cx, cy]) => cx - f.px0 + (cy - f.py0) * SHEET_PLACES).sort((a, z) => a - z));
  // Criterion 16: every seen place as it was, of before, with no water of the sheet.
  expect(unchanged(k, b)).toEqual([]);
  for (const [cx, cy] of b.seen) {
    expect(k.ofBefore(cx, cy)).toBe(true);
    expect(k.chunks.get(`${cx},${cy}`)!.plan!.hydro).toBeUndefined();
    for (let i = 0; i < S * S; i += 7) expect(k.hydroInfoAt(cx * S + (i % S), cy * S + Math.floor(i / S))).toBeUndefined();
  }
  // The old waters that leave it come into the sheet and go on as rivers, to an end (criterion 15).
  const olds = oldWaters(sheet);
  expect(olds.length).toBeGreaterThan(3);
  for (const o of olds) {
    const river = riverOf(sheet, o.k);
    expect(river, `l'acqua vecchia ${o.k}`).toBeGreaterThanOrEqual(0);
    expect(RIVER_ENDS).toContain(endOf(sheet, river));
  }
  // The places beside the seen land have the mark and the waters of the sheet: each old water meets its river on the border, at most a
  // level from it, and the seen land does not change for them.
  for (const o of olds) {
    await k.planAhead(o.cx, o.cy);
    expect(k.chunks.get(`${o.cx},${o.cy}`)!.plan!.hydro).toBe(true);
    expect(k.ofBefore(o.cx, o.cy)).toBe(false);
  }
  for (const o of olds) {
    const met = o.now.findIndex(([x, y], a) => liquidAt(k, x, y) && liquidAt(k, o.seen[a][0], o.seen[a][1]));
    expect(met, `l'acqua vecchia ${o.k} sul bordo di ${o.cx},${o.cy}`).toBeGreaterThanOrEqual(0);
    const [nx, ny] = o.now[met], [sx, sy] = o.seen[met];
    const step = Math.round(k.groundAt(nx + 0.5, ny + 0.5) / LEVEL) - Math.round(k.groundAt(sx + 0.5, sy + 0.5) / LEVEL);
    expect(Math.abs(step)).toBeLessThanOrEqual(1);
  }
  expect(unchanged(k, b)).toEqual([]);
  return { k, sheet, b };
}

describe('un universo nato prima dell’idrografia, riaperto (I4, criterio 16)', () => {
  it('colline: l’idrografia oltre il visto, il visto com’era anche coi luoghi nuovi accanto, e il foglio si salva', async () => {
    const { k, sheet, b } = await checkWorld('hills', undefined, 3);
    // Some old water reaches the sea, as the new rivers do.
    expect(oldWaters(sheet).some((o) => endOf(sheet, riverOf(sheet, o.k)) === 'sea')).toBe(true);
    // The pause of the world commits the sheet, and nothing else of the universe changed.
    k.tick(1 / 60);
    expect(k.repo.head().message).toMatch(/idrografia: il foglio 0_0_0/);
    expect(k.repo.head().files['universe.json']).toBe(b.files['universe.json']);
    // Opened again, the universe reads the sheet it wrote and lays the seen land the same.
    const again = await reopen(b, { ...k.repo.head().files });
    expect(again.lateHydro()).toBe(true);
    for (const [cx, cy] of b.seen) await again.planAhead(cx, cy);
    expect(again.files[sheetPath(0, 0, 0)]).toBe(k.files[sheetPath(0, 0, 0)]);
    expect((again as unknown as { hydro: { made: number } }).hydro.made).toBe(0);
    expect(unchanged(again, b)).toEqual([]);
  }, 240_000);

  it('rilievo vero (Far West): il visto com’era, coi varchi e l’acqua ferma di prima anche accanto ai luoghi nuovi', async () => {
    await checkWorld('true', 'western', 2);
  }, 240_000);

  it('senza sapere che cosa si è visto, niente: un magazzino dei piani che non sa elencarli, o un universo che non ha visto niente', async () => {
    const b = await bornBefore('hills', undefined, 1);
    const silent: ChunkStore = { load: (key) => b.chunks.load(key), save: (key, rec) => b.chunks.save(key, rec), clear: () => b.chunks.clear() };
    const k = await Kernel.boot({ files: b.files, store: b.store, ai: models(), chunks: silent });
    expect(k.lateHydro()).toBe(false);
    expect(k.hasHydro(0)).toBe(false);
    for (const [cx, cy] of b.seen) await k.planAhead(cx, cy);
    expect(Object.keys(k.files).some((p) => p.startsWith('world/hydro/'))).toBe(false);
    expect(unchanged(k, b)).toEqual([]);
    const empty = await Kernel.boot({ files: b.files, store: b.store, ai: models(), chunks: new MemoryChunks() });
    expect(empty.lateHydro()).toBe(false);
  }, 240_000);
});

describe('in molti: lo specchio sa quali luoghi hanno il segno', () => {
  it('il server dice il segno dei luoghi nuovi e non quello dei visti; lo specchio ha i guadi nella tavolozza', async () => {
    const b = await bornBefore('hills', undefined, 1, true);
    const k = await reopen(b);
    expect(k.lateHydro()).toBe(true);
    for (const [cx, cy] of b.seen) await k.planAhead(cx, cy);
    const server = new SessionServer(k);
    const { server: s, client: c } = fakeLink();
    const views: ChunkView[] = [];
    c.onMessage((m) => void views.push(...((m as { chunks?: ChunkView[] }).chunks ?? [])));
    server.connect(s);
    const session = new SessionClient(c, { id: 'anna', name: 'Anna' });
    await session.ready;
    const mirror = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
    expect(mirror.config.nature.hydro).toBeUndefined();
    // The ford and the footbridge the server may lay are in the mirror's palette, at the server's codes.
    const codes = crossingCodes(k.terrain!.manifest.tiles ?? {})!;
    expect(k.palette[codes.ford]).toBeDefined();
    expect(mirror.palette[codes.ford]).toBeDefined();
    expect(mirror.palette[codes.footbridge]).toBeDefined();
    const thin = new ThinClient(mirror, session);
    const run = (frames: number) => {
      for (let i = 0; i < frames; i++) {
        mirror.tick(1 / 60);
        thin.frame(1 / 60);
        server.tick(1 / 60);
      }
    };
    run(4);
    // Anna walks to the border of the seen land: the places beyond it are new.
    k.as('anna', () => standAt(k, 2 * S - 2, 9));
    const isNew = (v: ChunkView) => v.stage === 'planned' && !b.seen.some(([cx, cy]) => v.key === `${cx},${cy}`);
    for (let i = 0; i < 300 && !views.some(isNew); i++) {
      run(1);
      await new Promise((r) => setTimeout(r, 20));
    }
    run(8);
    const planned = views.filter((v) => v.stage === 'planned');
    const fresh = planned.filter(isNew);
    expect(fresh.length).toBeGreaterThan(0);
    for (const v of fresh) expect(v.hydro).toBe(true);
    for (const v of planned.filter((x) => !isNew(x))) expect(v.hydro).toBeUndefined();
    for (const v of fresh) expect((mirror.chunks.get(v.key) as Chunk | undefined)?.hydro).toBe(true);
  }, 240_000);
});
