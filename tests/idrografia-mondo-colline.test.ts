// T702 (ADR-0376): the hydrography in a world of the hills, as the kernel lays it. A universe born with it (`nature.hydro`, the mark the
// Genesis writes) writes its first sheet when its first place is asked; its rivers go from their springs to the sea through many places,
// the same tiles and the same levels in three orders of loading, never a stub; no program of an environment writes on them; the level of
// their water is the sheet's, and the land beside it is never lower; a plan of before stays on the draft it was planned on, and a universe
// born before has no sheet and the draft of before (criterion 16).
import { describe, expect, it } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { HYDRO_DIR, frameOf, parseSheet, sheetErrors, sheetPath } from '../src/kernel/hydro';
import { LEVEL, SEA_DRAFT } from '../src/kernel/relief';
import { WORLD_THEMES } from '../src/kernel/themes';
import { apiErrors } from '../src/kernel/validator';
import { worldFiles } from './idrografia-criteri';
import { firstSheet, flowsTo, laid, longRivers, placesOf, waterAt, wateredFiles, wateredWorld } from './idrografia-mondo';

const SEED = 1337;
const S = 18;
const liquid = (k: Kernel, code: string) => k.palette[code]?.layer === 'liquid';
const isSea = (k: Kernel) => (x: number, y: number) => {
  const ch = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`);
  return !!ch && ch.draft[(y - ch.cy * S) * S + (x - ch.cx * S)] === SEA_DRAFT;
};

describe('un universo nato con l’idrografia', () => {
  it('la Genesi la scrive nella natura, per ogni ambientazione; un universo di prima non la dice', async () => {
    const k = await wateredWorld('hills', SEED, undefined, memoryStore(), worldFiles('hills', SEED));
    expect(k.config.nature.hydro).toBeUndefined();
    expect(k.hasHydro(0)).toBe(false);
    for (const theme of WORLD_THEMES) {
      (k as unknown as { chooseNature(t: string): void }).chooseNature(theme.text);
      expect(k.config.nature.hydro).toBe(true);
      expect(JSON.parse(k.repo.working['universe.json']).nature.hydro).toBe(true);
    }
    // A theme written by hand too.
    (k as unknown as { chooseNature(t: string): void }).chooseNature('# A theme of my own');
    expect(k.config.nature.hydro).toBe(true);
  });

  it('il primo foglio si scrive nell’universo quando il primo luogo lo chiede, e un altro kernel lo rilegge senza rifarlo', async () => {
    const store = memoryStore();
    const k = await wateredWorld('hills', SEED, undefined, store);
    expect(k.hasHydro(0)).toBe(true);
    expect(k.files[sheetPath(0, 0, 0)]).toBeUndefined();
    expect(await k.planAhead(0, 0)).toBe('nuovo');
    const text = k.files[sheetPath(0, 0, 0)]!;
    const sheet = parseSheet(text, { band: 0, i: 0, j: 0, place: S, seed: SEED })!;
    expect(sheetErrors(sheet)).toEqual([]);
    expect(sheet.rivers.length).toBeGreaterThan(20);
    expect(k.repo.working[sheetPath(0, 0, 0)]).toBe(text);
    // Nothing else of the universe is under world/hydro/.
    expect(Object.keys(k.files).filter((p) => p.startsWith(HYDRO_DIR))).toEqual([sheetPath(0, 0, 0)]);
    // The world's pause commits it, as the game is saved.
    k.tick(1 / 60);
    expect(k.repo.head().files[sheetPath(0, 0, 0)]).toBe(text);
    expect(k.repo.head().message).toMatch(/idrografia: il foglio 0_0_0/);
    // Another kernel on the same universe reads the sheet it finds: the same rivers, none made again.
    const again = await Kernel.boot({ files: { ...k.repo.head().files }, store: memoryStore(), ai: new MockAiModels() });
    expect(await again.planAhead(0, 0)).toBe('nuovo');
    expect(again.files[sheetPath(0, 0, 0)]).toBe(text);
    expect((again as unknown as { hydro: { made: number } }).hydro.made).toBe(0);
    // A sheet that is not one is not trusted: made again, the same.
    const broken = await Kernel.boot({ files: { ...k.repo.head().files, [sheetPath(0, 0, 0)]: text.replace('"rivers"', '"fiumi"') }, store: memoryStore(), ai: new MockAiModels() });
    await broken.planAhead(0, 0);
    expect((broken as unknown as { hydro: { made: number } }).hydro.made).toBe(1);
    expect(broken.files[sheetPath(0, 0, 0)]).toBe(text);
  });

  it('i fiumi vanno dalle sorgenti al mare attraverso molti luoghi, in tre ordini di caricamento: le stesse caselle, gli stessi livelli, nessuno spezzone', async () => {
    const first = await wateredWorld('hills', SEED);
    await first.planAhead(0, 0);
    const sheet = firstSheet(first);
    const f = frameOf(sheet);
    const rivers = longRivers(sheet).slice(0, 2);
    const places = [...new Map(rivers.flatMap((rv) => placesOf(sheet, rv)).map((p) => [p.join(), p])).values()];
    expect(places.length).toBeGreaterThan(12);
    const orders = [places, [...places].reverse(), [...places].sort((a, b) => ((a[0] * 7 + a[1] * 13) % 11) - ((b[0] * 7 + b[1] * 13) % 11) || a[0] - b[0] || a[1] - b[1])];
    const worlds: Kernel[] = [];
    for (const order of orders) {
      const k = await wateredWorld('hills', SEED);
      for (const [cx, cy] of order) expect(await k.planAhead(cx, cy)).toBe('nuovo');
      worlds.push(k);
    }
    for (const [cx, cy] of places) {
      const a = laid(worlds[0], cx, cy);
      for (const k of worlds.slice(1)) {
        const b = laid(k, cx, cy);
        expect(b.draft, `la bozza di ${cx},${cy}`).toBe(a.draft);
        expect(b.tiles, `le caselle di ${cx},${cy}`).toBe(a.tiles);
        expect(b.levels, `i livelli di ${cx},${cy}`).toEqual(a.levels);
      }
      expect(worlds[0].chunks.get(`${cx},${cy}`)!.plan!.hydro).toBe(true);
    }
    // From every spring the water goes down to the sea by tiles of water side by side, never rising.
    const k = worlds[0];
    for (const rv of rivers) {
      const c = rv.cells[0];
      const x = f.x0 + (c % f.n) * f.cell + Math.floor(f.cell / 2), y = f.y0 + Math.floor(c / f.n) * f.cell + Math.floor(f.cell / 2);
      expect(waterAt(k, x, y), `la sorgente a ${x},${y}`).toBe(rv.level[0]);
      const way = flowsTo(k, x, y, isSea(k));
      expect(way.arrived, `dal fiume a ${x},${y}: ${way.seen} caselle fino al livello ${way.lowest}`).toBe(true);
      expect(way.seen).toBeGreaterThan(rv.cells.length * 3);
    }
  });

  it('nessun programma di un ambiente scrive sull’acqua del foglio; il suo pelo è nei livelli e la terra accanto non gli sta sotto', async () => {
    const k = await wateredWorld('hills', SEED);
    await k.planAhead(0, 0);
    const sheet = firstSheet(k);
    const places = longRivers(sheet).slice(0, 3).flatMap((rv) => placesOf(sheet, rv));
    for (const [cx, cy] of places) await k.planAhead(cx, cy);
    const layouts = new Set<string>();
    let water = 0, banks = 0;
    for (const [cx, cy] of places) {
      const ch = k.chunks.get(`${cx},${cy}`)!;
      layouts.add(ch.plan!.layout);
      for (let i = 0; i < S * S; i++) {
        const x = cx * S + (i % S), y = cy * S + Math.floor(i / S);
        if (!k.relief.course(x, y)) continue;
        water++;
        // What the draft laid as water of the hydrography is still water once the place is planned.
        expect(liquid(k, ch.draft[i])).toBe(true);
        expect(liquid(k, ch.tiles[i]), `${cx},${cy} casella ${i}: ${ch.plan!.layout} ha scritto «${ch.tiles[i]}» sull'acqua`).toBe(true);
        // Its level is the sheet's, whatever is loaded around.
        const lv = Math.round(k.groundAt(x, y) / LEVEL);
        expect(lv).toBe(k.relief.still(x, y));
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const there = k.chunks.get(`${Math.floor((x + dx) / S)},${Math.floor((y + dy) / S)}`);
          if (!there || liquid(k, there.tiles[(y + dy - there.cy * S) * S + (x + dx - there.cx * S)])) continue;
          banks++;
          // The bank: never under the water beside it (but a lot, which lies flat where it is).
          const bank = Math.round(k.groundAt(x + dx, y + dy) / LEVEL);
          const onLot = there.lots.some((b) => x + dx - there.cx * S >= b.x0 - 1 && x + dx - there.cx * S <= b.x1 + 1 && y + dy - there.cy * S >= b.y0 - 1 && y + dy - there.cy * S <= b.y1 + 1);
          if (!onLot) expect(bank, `la riva ${x + dx},${y + dy} dell'acqua a ${lv}`).toBeGreaterThanOrEqual(lv);
        }
      }
    }
    expect(water).toBeGreaterThan(300);
    expect(banks).toBeGreaterThan(300);
    expect(layouts.size).toBeGreaterThan(1);
  });
});

describe('ciò che era prima resta com’era (criterio 16)', () => {
  it('un universo nato prima non ha fogli e la sua bozza è quella di prima, coi fiumi del suo generatore', async () => {
    const before = await wateredWorld('hills', SEED, undefined, memoryStore(), worldFiles('hills', SEED));
    await before.planAhead(0, 0);
    expect(Object.keys(before.files).some((p) => p.startsWith(HYDRO_DIR))).toBe(false);
    const after = await wateredWorld('hills', SEED);
    await after.planAhead(0, 0);
    const sheet = firstSheet(after);
    const [cx, cy] = placesOf(sheet, longRivers(sheet)[0])[2];
    await before.planAhead(cx, cy);
    await after.planAhead(cx, cy);
    expect(before.chunks.get(`${cx},${cy}`)!.plan!.hydro).toBeUndefined();
    expect(before.chunks.get(`${cx},${cy}`)!.draft).not.toBe(after.chunks.get(`${cx},${cy}`)!.draft);
    expect(before.relief.still(cx * S + 5, cy * S + 5)).toBeUndefined();
  });

  it('un piano senza il segno resta sulla bozza su cui è nato, anche in un mondo che ha l’idrografia', async () => {
    // A place planned by a universe of before, then opened by one that has its hydrography (what the seen land of an old universe will be).
    const store = memoryStore();
    const before = await wateredWorld('hills', SEED, undefined, store, worldFiles('hills', SEED));
    const probe = await wateredWorld('hills', SEED);
    await probe.planAhead(0, 0);
    const sheet = firstSheet(probe);
    const [cx, cy] = placesOf(sheet, longRivers(sheet)[0])[3];
    expect(await before.planAhead(cx, cy)).toBe('nuovo');
    const was = laid(before, cx, cy);
    const plan = before.chunks.get(`${cx},${cy}`)!.plan!;
    expect(plan.hydro).toBeUndefined();
    const after = await wateredWorld('hills', SEED);
    await after.savePlan(cx, cy, plan);
    expect(await after.planAhead(cx, cy)).toBe('noto');
    const now = laid(after, cx, cy);
    expect(now.draft).toBe(was.draft);
    expect(now.tiles).toBe(was.tiles);
    expect(now.levels).toEqual(was.levels);
    // The new place beside it has the waters of the sheet.
    await probe.planAhead(cx, cy);
    expect(laid(probe, cx, cy).draft).not.toBe(was.draft);
    expect(probe.chunks.get(`${cx},${cy}`)!.plan!.hydro).toBe(true);
  });
});

describe('world.hydro_at', () => {
  it('Lua legge l’idrografia di una casella, una copia; niente dove non c’è acqua né in un mondo senza', async () => {
    expect(apiErrors('local h = world.hydro_at(1, 2); if h then log(h.kind) end')).toEqual([]);
    const k = await wateredWorld('hills', SEED);
    await k.planAhead(0, 0);
    const sheet = firstSheet(k);
    const f = frameOf(sheet);
    const rv = longRivers(sheet)[0];
    const [cx, cy] = placesOf(sheet, rv)[0];
    await k.planAhead(cx, cy);
    const c = rv.cells[0];
    const x = f.x0 + (c % f.n) * f.cell + 3, y = f.y0 + Math.floor(c / f.n) * f.cell + 3;
    expect(k.hydroInfoAt(x + 0.4, y + 0.6)).toEqual({ kind: 'spring', level: rv.level[0] });
    expect(k.hydroInfoAt(cx * S, cy * S + 9)?.kind ?? 'land').toMatch(/land|river/);
    expect(k.hydroInfoAt(NaN, 1)).toBeUndefined();
    expect(k.hydroInfoAt('x', 1)).toBeUndefined();
    expect(k.hydroInfoAt(1e9, 1e9)).toBeUndefined();
    // A copy: what Lua does with it changes nothing.
    const got = k.hydroInfoAt(x, y)!;
    got.level = 99;
    expect(k.hydroInfoAt(x, y)!.level).toBe(rv.level[0]);
    // A world of before says nothing.
    const before = await wateredWorld('hills', SEED, undefined, memoryStore(), worldFiles('hills', SEED));
    await before.planAhead(cx, cy);
    expect(before.hydroInfoAt(x, y)).toBeUndefined();
    expect(wateredFiles('hills', SEED)['universe.json']).toContain('"hydro": true');
  });
});

describe('una Genesi dopo che il mondo d’esempio è stato esplorato', () => {
  it('i luoghi pianificati prima della Genesi non sono di questo mondo: si rifanno, col corso del foglio', async () => {
    // Without a key the example world is played behind the Genesis screen, and the Genesis of the local models keeps its title: the
    // plans the example world saved (no hydrography) used to stay, and cut the rivers of the world born after.
    const store = memoryStore();
    const k = await Kernel.boot({ files: worldFiles('hills', SEED), store, ai: new MockAiModels() });
    const probe = await wateredWorld('hills', SEED);
    await probe.planAhead(0, 0);
    const sheet = firstSheet(probe);
    const places = placesOf(sheet, longRivers(sheet)[0]).slice(0, 4);
    for (const [cx, cy] of places) expect(await k.planAhead(cx, cy)).toBe('nuovo');
    for (const [cx, cy] of places) expect(k.chunks.get(`${cx},${cy}`)!.plan!.hydro).toBeUndefined();
    const title = JSON.parse(k.files['world/bible.json'] ?? '{}').title;
    expect(await k.runGenesis(WORLD_THEMES[0].text)).toBe(true);
    // The same title (the local models write the same world), and yet another world: its places are planned anew.
    expect(JSON.parse(k.files['world/bible.json'] ?? '{}').title).toBe(title);
    expect(k.config.nature.hydro).toBe(true);
    for (const [cx, cy] of places) {
      expect(await k.planAhead(cx, cy), `il luogo ${cx},${cy}`).toBe('nuovo');
      const ch = k.chunks.get(`${cx},${cy}`)!;
      expect(ch.plan!.hydro).toBe(true);
      // Every tile of the course is water, or lies under the bridge of a net of this world that crosses the river there (T744: the high road
      // of the Genesis leaves the borders out of town, and may cross it inside a place): held by its seat, walked, never under the water.
      let water = 0;
      for (let i = 0; i < S * S; i++) {
        const x = cx * S + (i % S), y = cy * S + Math.floor(i / S);
        if (!k.relief.course(x, y)) continue;
        if (liquid(k, ch.tiles[i])) {
          water++;
          continue;
        }
        expect(ch.seat?.held.has(i), `il luogo ${cx},${cy}, la casella ${i} del corso senz'acqua`).toBe(true);
        expect(k.palette[ch.tiles[i]]?.solid, `il luogo ${cx},${cy}, la casella ${i}`).toBe(false);
        expect(Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL), `il luogo ${cx},${cy}, la casella ${i}`).toBeGreaterThanOrEqual(k.relief.level(x, y));
      }
      expect(water, `l'acqua del foglio nel luogo ${cx},${cy}`).toBeGreaterThan(0);
    }
  }, 240_000);
});
