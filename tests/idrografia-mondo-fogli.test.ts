// T702 (ADR-0372): the sheets of the hydrography as a world runs, the thin client of a game of many, the planets. A sheet beyond the
// first is asked ahead of the wanderer and sampled in the pauses of the world, a row at a time, and takes as fixed the rivers that leave
// the sheet already written; a place waits for the sheets it is laid from. A thin client has no sheet: the server sends it the levels of
// the places the hydrography laid its waters on, in the hills too, and its ground is the server's. A planet has its own sheets, in its own
// places; a planet of hills carries them at its own sea, a planet of ice has its rivers frozen.
import { describe, expect, it } from 'vitest';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { DEFAULT_NATURE } from '../src/kernel/nature';
import { SHEET_PLACES, exitsOf, frameOf, parseSheet, sheetErrors, sheetPath } from '../src/kernel/hydro';
import { LEVEL, readRelief } from '../src/kernel/relief';
import { planetPlace } from '../src/kernel/planets';
import { SessionServer } from '../src/session/server';
import { SessionClient } from '../src/session/client';
import { ThinClient } from '../src/session/thin';
import { fakeLink, type ChunkView } from '../src/session/protocol';
import { playerFiles } from '../src/session/files';
import { standAt } from './cala';
import { firstSheet, longRivers, placesOf, waterAt, wateredFiles, wateredWorld } from './idrografia-mondo';

const S = 18;
const SEED = 1337;
type Inner = { hydroReady(cx: number, cy: number, now: boolean): boolean; hydro: { made: number; busy: boolean } };
const inner = (k: Kernel) => k as unknown as Inner;
const liquid = (k: Kernel, code: string | undefined) => k.palette[code ?? '']?.layer === 'liquid';

describe('i fogli dopo il primo, a mondo acceso', () => {
  it('un foglio oltre il lato si chiede prima che il viandante ci arrivi, si campiona nelle pause, e riceve i fiumi che escono dal primo', async () => {
    const k = await wateredWorld('hills', SEED);
    await k.planAhead(0, 0);
    const first = firstSheet(k);
    const out = exitsOf(first, 1);
    expect(out.length).toBeGreaterThan(0);
    expect(k.files[sheetPath(0, 1, 0)]).toBeUndefined();
    // A place beyond the eastern side of the first sheet is not laid while its sheet is not there: it waits, and the sheet is asked for.
    const beyond = SHEET_PLACES / 2;
    expect(inner(k).hydroReady(beyond, 0, false)).toBe(false);
    expect(inner(k).hydro.busy).toBe(true);
    expect(k.chunks.get(`${beyond},0`)).toBeUndefined();
    // The world goes on: a row of the sheet every few ticks, then the sheet, written and committed.
    let ticks = 0;
    for (; ticks < 1200 && inner(k).hydro.busy; ticks++) k.tick(1 / 60);
    expect(inner(k).hydro.busy).toBe(false);
    expect(ticks).toBeGreaterThan(frameOf(first).n);
    const text = k.files[sheetPath(0, 1, 0)]!;
    const second = parseSheet(text, { band: 0, i: 1, j: 0, place: S, seed: SEED })!;
    expect(sheetErrors(second)).toEqual([]);
    expect(inner(k).hydro.made).toBe(2);
    k.tick(1 / 60);
    expect(k.repo.head().files[sheetPath(0, 1, 0)]).toBe(text);
    // What left the first sheet comes into the second where it left, and the second lets nothing out toward the first.
    expect(second.inflows.filter((w) => w.side === 0).length).toBe(out.length);
    expect(second.rivers.some((r) => r.end === 'edge' && r.side === 0)).toBe(false);
    expect(inner(k).hydroReady(beyond, 0, false)).toBe(true);
    // A river that crosses from a sheet to the other: water on both sides of the side, never higher beyond it.
    const f = frameOf(first);
    const e = out[0];
    const cy = f.py0 + Math.floor(e.k / f.per);
    for (const cx of [beyond - 1, beyond]) expect(await k.planAhead(cx, cy)).toBe('nuovo');
    let met = 0;
    for (let r = 0; r < S; r++) {
      const here = waterAt(k, beyond * S - 1, cy * S + r), there = waterAt(k, beyond * S, cy * S + r);
      if (here === undefined || !k.relief.course(beyond * S - 1, cy * S + r)) continue;
      expect(there, `oltre il lato alla riga ${r}`).toBeDefined();
      expect(there!).toBeLessThanOrEqual(here);
      met++;
    }
    expect(met).toBeGreaterThan(0);
  }, 240_000);

  it('il viandante che cammina verso il lato fa nascere il foglio da sé; quello sotto i suoi piedi si fa subito', async () => {
    const k = await wateredWorld('hills', SEED);
    k.tick(1 / 60);
    expect(k.files[sheetPath(0, 0, 0)]).toBeDefined();
    // Eight places before the side the sheet beyond is asked for, in the pauses.
    const near = SHEET_PLACES / 2 - Kernel.HYDRO_AHEAD;
    standAt(k, near * S + 9, 9);
    for (let i = 0; i < 31; i++) k.tick(1 / 60);
    expect(inner(k).hydro.busy).toBe(true);
    for (let i = 0; i < 1200 && inner(k).hydro.busy; i++) k.tick(1 / 60);
    expect(k.files[sheetPath(0, 1, 0)]).toBeDefined();
    // Set down far beyond any sheet, the wanderer's own place never waits: its sheets are made at once.
    const far = 3 * SHEET_PLACES;
    standAt(k, far * S + 9, far * S + 9);
    k.tick(1 / 60);
    expect(k.chunks.get(`${far},${far}`)).toBeDefined();
    expect(k.files[sheetPath(0, 3, 3)]).toBeDefined();
  }, 240_000);
});

describe('in molti: lo specchio non ha fogli, ha i livelli del server', () => {
  it('il server manda i livelli dei luoghi con l’acqua del foglio anche nelle colline, e il suolo dello specchio è quello del server', async () => {
    const files = wateredFiles('hills', SEED);
    const cfg = JSON.parse(files['universe.json']);
    files['universe.json'] = `${JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3 } }, null, 2)}\n`;
    // Neither the generator nor the sheets go to a client.
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    await k.planAhead(0, 0);
    expect(Object.keys(playerFiles(k.files)).some((p) => p.startsWith('world/hydro/'))).toBe(false);
    const sheet = firstSheet(k);
    const rv = longRivers(sheet)[0];
    const [cx, cy] = placesOf(sheet, rv)[4];
    const server = new SessionServer(k);
    const { server: s, client: c } = fakeLink();
    const views: ChunkView[] = [];
    c.onMessage((m) => void views.push(...((m as { chunks?: ChunkView[] }).chunks ?? [])));
    server.connect(s);
    const session = new SessionClient(c, { id: 'anna', name: 'Anna' });
    await session.ready;
    const mirror = await Kernel.boot({ files: session.files, store: memoryStore(), ai: new MockAiModels(), mirror: true });
    expect(mirror.config.nature.hydro).toBe(true);
    expect(mirror.hasHydro(0)).toBe(false);
    expect(Object.keys(mirror.files).some((p) => p.startsWith('world/hydro/'))).toBe(false);
    const thin = new ThinClient(mirror, session);
    const run = (frames: number) => {
      for (let i = 0; i < frames; i++) {
        mirror.tick(1 / 60);
        thin.frame(1 / 60);
        server.tick(1 / 60);
      }
    };
    run(4);
    // Anna stands by the river.
    k.as('anna', () => standAt(k, cx * S + 9, cy * S + 9));
    const key = `${cx},${cy}`;
    for (let i = 0; i < 200 && !(k.chunks.get(key)?.stage === 'planned' && mirror.chunks.get(key)?.stage === 'planned'); i++) {
      run(1);
      await new Promise((r) => setTimeout(r, 20));
    }
    run(8);
    const ch = k.chunks.get(key) as Chunk, mch = mirror.chunks.get(key)!;
    expect(ch.stage).toBe('planned');
    expect(mch.stage).toBe('planned');
    // The place by the river came with its levels, as a place of the true relief does; they are read as those are.
    const view = views.filter((v) => v.key === key && Array.isArray(v.relief)).pop()!;
    expect(view.relief!.length).toBe(S * S);
    expect(view.bed!.length).toBe(S * S);
    expect(readRelief(view.relief, S)).toBeDefined();
    expect(mch.relief).toBeDefined();
    // A place with no water of the hydrography on it nor near it sends none.
    const dry = [...k.chunks.values()].filter((p) => !k.relief.chunkLevelsAt(p.cx, p.cy, S));
    expect(dry.length).toBeGreaterThan(0);
    for (const p of dry) expect(views.some((v) => v.key === p.key && v.relief)).toBe(false);
    // The water of the sheet lies at the same level on the two, and so does the land of the place.
    let water = 0;
    for (let i = 0; i < S * S; i++) {
      const x = cx * S + (i % S), y = cy * S + Math.floor(i / S);
      if (k.relief.course(x, y)) {
        water++;
        expect(mirror.relief.course(x, y)).toBe(true);
        expect(mirror.relief.still(x, y)).toBe(k.relief.still(x, y));
        expect(liquid(mirror, mch.tiles[i])).toBe(true);
      }
      expect(mirror.groundAt(x + 0.5, y + 0.5), `casella ${i}`).toBe(k.groundAt(x + 0.5, y + 0.5));
    }
    expect(water).toBeGreaterThan(10);
  }, 240_000);
});

describe('i pianeti', () => {
  const spaceFiles = (planets: unknown[], seed = 11) => {
    const cfg = JSON.parse(bundledFiles['universe.json']);
    return { ...bundledFiles, 'universe.json': `${JSON.stringify({ ...cfg, seed, nature: { ...DEFAULT_NATURE, geography: 'void', sky: 'stars', hydro: true, planets } }, null, 2)}\n` };
  };

  it('il vuoto non ha acqua; un pianeta di colline ha i suoi fogli nei suoi luoghi, col suo mare a quello del mondo', async () => {
    const k = await Kernel.boot({ files: spaceFiles([{ name: 'Aldora', gravity: 0.8, day: 300 }]), store: memoryStore(), ai: new MockAiModels() });
    expect(k.hasHydro(0)).toBe(false);
    expect(k.hasHydro(1)).toBe(true);
    const first = planetPlace(1, S);
    expect(await k.planAhead(first + 6, 2)).toBe('nuovo');
    expect(k.files[sheetPath(0, 0, 0)]).toBeUndefined();
    const sheet = parseSheet(k.files[sheetPath(1, 0, 0)])!;
    expect(sheetErrors(sheet)).toEqual([]);
    expect(sheet.sea).toBe(k.seaLevel);
    const rv = [...sheet.rivers].sort((a, b) => b.cells.length - a.cells.length)[0];
    expect(rv.cells.length).toBeGreaterThan(8);
    const f = frameOf(sheet);
    const places = placesOf(sheet, rv).slice(0, 5);
    for (const [lcx, cy] of places) await k.planAhead(first + lcx, cy);
    // Its water at the level the sheet says, in the world's levels, whatever its own sea is lifted by.
    let water = 0;
    for (let n = 0; n < rv.cells.length; n++) {
      const c = rv.cells[n];
      const lx = f.x0 + (c % f.n) * f.cell + 3, y = f.y0 + Math.floor(c / f.n) * f.cell + 3;
      const x = first * S + lx;
      if (!k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`) || !k.relief.course(x, y)) continue;
      water++;
      expect(k.relief.still(x, y)!).toBeLessThanOrEqual(rv.level[n]);
      expect(k.relief.still(x, y)!).toBeGreaterThanOrEqual(rv.level[rv.level.length - 1]);
      expect(Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL)).toBe(k.relief.still(x, y));
      // The generator of the planet is told of its own tiles.
      expect(k.hydroInfoAt(x, y)?.level).toBe(k.relief.still(x, y));
    }
    expect(water).toBeGreaterThan(3);
  }, 240_000);

  it('un pianeta di ghiaccio ha i fiumi gelati: terra al loro pelo, mai acqua', async () => {
    const k = await Kernel.boot({ files: spaceFiles([{ name: 'Brina', relief: 'true', climates: ['frozen'], gravity: 1.2, day: 900 }]), store: memoryStore(), ai: new MockAiModels() });
    expect(k.hydroPremises(1).frozen).toBe(true);
    const first = planetPlace(1, S);
    await k.planAhead(first + 6, 2);
    const sheet = parseSheet(k.files[sheetPath(1, 0, 0)])!;
    const rv = [...sheet.rivers].sort((a, b) => b.cells.length - a.cells.length)[0];
    expect(rv).toBeDefined();
    const f = frameOf(sheet);
    const [lcx, cy] = placesOf(sheet, rv)[1] ?? placesOf(sheet, rv)[0];
    await k.planAhead(first + lcx, cy);
    const ch = k.chunks.get(`${first + lcx},${cy}`)!;
    let ice = 0;
    for (const c of rv.cells) {
      const lx = f.x0 + (c % f.n) * f.cell + 3, y = f.y0 + Math.floor(c / f.n) * f.cell + 3;
      if (Math.floor(lx / S) !== lcx || Math.floor(y / S) !== cy) continue;
      const got = k.hydroInfoAt((first + lcx) * S + (lx - lcx * S), y);
      if (!got) continue;
      ice++;
      expect(got.frozen).toBe(true);
      const i = (y - cy * S) * S + (lx - lcx * S);
      expect(liquid(k, ch.draft[i])).toBe(false);
      expect(k.relief.course((first + lcx) * S + (lx - lcx * S), y)).toBe(false);
    }
    expect(ice).toBeGreaterThan(0);
  }, 240_000);
});
