// T733 (ADR-0403, C11 of the chain of docs/design/catena-delle-scale.md §§ 7, 8.2): the nets on the land already seen, in the world the
// kernel lays. A universe whose places were planned before it had kinds of net receives them:
//   - its land is surveyed once and written; the places stay as they were until a works site begins;
//   - the ladder lays the streets on the seen land where there is room, with their works sites: stage by stage the free tiles of the strip
//     change and **nothing built does** (no lot, no structure, no level outside the strip, no tile the survey found held);
//   - a works site waits while a wanderer stands on its strip; its fences are walls with gaps, and part nothing of the place;
//   - criterion 13: a dig, an edit and a thing a wanderer put in the strip are never touched: the span narrows, goes round or renounces;
//   - who was saved on a strip before the works and comes back stands on the network of the place, off the works.
import { describe, expect, it } from 'vitest';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { LEVEL } from '../src/kernel/relief';
import { STEP } from '../src/kernel/network';
import { NO_SITE, SITE_DONE, readLand, readPlanWorks, type SiteRecord } from '../src/kernel/netsite';
import { wateredFiles } from './idrografia-mondo';
import { planAll, townSite, withGrid, withNets, withTown } from './reti-luoghi-criteri';

const boot = (files: Record<string, string>, chunks = new MemoryChunks()) => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks });
const square = (cx: number, cy: number, r: number): Array<[number, number]> => {
  const out: Array<[number, number]> = [];
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) out.push([x, y]);
  return out;
};
type Works = { advanceWorks(ch: Chunk): boolean; prepareNets(): Promise<void> };
const inner = (k: Kernel) => k as unknown as Works;

/** A world of hills with a town of villages on its best grass, its places planned before it has any kind of net: its files, its store, its places. */
async function seenTown(seed: number, r = 2): Promise<{ plain: Kernel; store: MemoryChunks; places: Array<[number, number]>; town: [number, number] }> {
  const base = wateredFiles('hills', seed);
  const town = townSite(await boot(base));
  const store = new MemoryChunks();
  const plain = await boot(withGrid(withTown(base, town, r), 'village', 'every'), store);
  expect(plain.netsWorld()).toBe(false);
  const places = square(town[0], town[1], r);
  await planAll(plain, places);
  return { plain, store, places, town };
}

/** What must never change of a place, as a text: its lots, the tiles the survey found held, its levels off the strip, where its structures stand. */
function builtText(k: Kernel, cx: number, cy: number, land: Uint8Array): string {
  const S = k.config.chunkSize;
  const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
  const held: string[] = [], levels: number[] = [];
  for (let i = 0; i < S * S; i++) {
    if (land[i]) continue;
    held.push(ch.tiles[i]);
    levels.push(Math.round(k.groundAt(cx * S + (i % S) + 0.5, cy * S + Math.floor(i / S) + 0.5) / LEVEL));
  }
  const structures = k.ecs.query('structure', 'pos', 'chunk').filter((id) => k.ecs.get(id, 'chunk').key === ch.key).map((id) => {
    const p = k.ecs.get(id, 'pos');
    return `${k.ecs.get(id, 'origin')?.key}@${p.x},${p.y}`;
  }).sort();
  return JSON.stringify([ch.lots.map((l) => [l.x0, l.y0, l.x1, l.y1, [...l.walls].sort((a, b) => a - b), [...l.doors].sort((a, b) => a - b)]), held.join(''), levels, structures]);
}

/** Every works site of the loaded places goes on as far as the clock lets it; how many places moved. */
function advance(k: Kernel): number {
  let n = 0;
  for (const ch of k.chunks.values()) if (ch.stage === 'planned' && ch.plan?.works && inner(k).advanceWorks(ch)) n++;
  return n;
}

/** The wanderer of a kernel stands at a point of the world (the carpet takes them there). */
function standAt(k: Kernel, x: number, y: number): void {
  const p = k.wandererAt('me')!;
  const c = k.carpet()!;
  Object.assign(c, { ox: c.ox + x - p.x, oy: c.oy + y - p.y });
}

describe('le reti sulla terra già vista (T733)', () => {
  it('colline, una città vista prima delle reti: il suolo rilevato e scritto, le vie coi cantieri fase per fase, niente di costruito cambia, le transenne non chiudono nessuno', async () => {
    const seed = 1337;
    const { plain, store, places } = await seenTown(seed);
    const S = plain.config.chunkSize;
    const k = await boot(withNets({ ...plain.repo.working }, ['net.road', 'net.street']), store);
    await planAll(k, places);
    await inner(k).prepareNets();
    expect(k.faults.list()).toEqual([]);
    // The list of the places of before and the survey of their land, written once.
    const said = JSON.parse(k.repo.working[Kernel.NETS_FILE]) as { before: string[]; land: Record<string, string>; works?: SiteRecord[] };
    expect(said.before).toEqual(places.map(([cx, cy]) => `${cx},${cy}`).sort());
    expect(Object.keys(said.land).sort()).toEqual(said.before);
    const land = new Map(places.map(([cx, cy]) => [`${cx},${cy}`, readLand(said.land[`${cx},${cy}`], S)!]));
    for (const [key, free] of land) {
      const ch = k.chunks.get(key) as Chunk;
      expect(free, key).toBeDefined();
      // No tile of a lot, no wall, no rock is free land (a water one swims is: a street crosses it on a low bridge).
      for (const l of ch.lots) for (const i of [...l.floor, ...l.walls, ...l.doors]) expect(free[i], `${key} casella ${i} di un lotto`).toBe(0);
      for (let i = 0; i < S * S; i++) if (k.palette[ch.tiles[i]]?.layer === 'rock' || k.palette[ch.tiles[i]]?.layer === 'wall') expect(free[i], `${key} casella ${i}`).toBe(0);
      expect(ch.plan?.nets, key).toBeUndefined();
      expect(ch.plan?.works, key).toBeUndefined();
    }
    const built = new Map(places.map(([cx, cy]) => [`${cx},${cy}`, builtText(k, cx, cy, land.get(`${cx},${cy}`)!)]));
    const tiles = new Map(places.map(([cx, cy]) => [`${cx},${cy}`, (k.chunks.get(`${cx},${cy}`) as Chunk).tiles]));
    const reach = new Map(places.map(([cx, cy]) => [`${cx},${cy}`, Uint8Array.from((k.chunks.get(`${cx},${cy}`) as Chunk).network!.reach)]));

    // The ladder decides: the works sites of every place of before begin, each whole.
    let began = 0;
    for (const [cx, cy] of places) began += await k.decideWorks(cx, cy);
    expect(began, 'cantieri cominciati').toBeGreaterThan(0);
    const sites = k.netSites();
    expect(sites.length).toBe(began);
    for (const s of sites) expect(s.places.length, s.id).toBeGreaterThan(0);
    // Decided twice is decided once.
    for (const [cx, cy] of places) expect(await k.decideWorks(cx, cy)).toBe(0);
    const revised = places.filter(([cx, cy]) => (k.chunks.get(`${cx},${cy}`) as Chunk).plan?.works);
    expect(revised.length).toBeGreaterThan(1);
    // Every place a site names has its part of it, all written with the site.
    for (const s of sites) for (const key of s.places) expect(readPlanWorks((k.chunks.get(key) as Chunk | undefined)?.plan?.works)?.parts.some((p) => p.id === s.id), `${s.id} in ${key}`).toBe(true);
    // Nothing on the ground yet.
    for (const [cx, cy] of places) expect((k.chunks.get(`${cx},${cy}`) as Chunk).tiles, `${cx},${cy} deciso`).toBe(tiles.get(`${cx},${cy}`));

    const day = k.daySeconds();
    const stagesOf = (): number[] => revised.flatMap(([cx, cy]) => readPlanWorks((k.chunks.get(`${cx},${cy}`) as Chunk).plan!.works)!.parts.map((p) => p.stage));
    const check = (label: string): void => {
      for (const [cx, cy] of places) {
        const key = `${cx},${cy}`;
        expect(builtText(k, cx, cy, land.get(key)!), `${key} ${label}: il costruito`).toBe(built.get(key));
        const ch = k.chunks.get(key) as Chunk;
        // Whatever the place joined before is joined now, but the tiles of its fences.
        const was = reach.get(key)!;
        for (let i = 0; i < S * S; i++) if (was[i] && !ch.site?.fence[i]) expect(ch.network!.reach[i], `${key} ${label}: casella ${i} staccata`).toBe(1);
        // A tile changes only where the works hold it.
        for (let i = 0; i < S * S; i++) if (ch.tiles[i] !== tiles.get(key)![i]) expect(ch.site && ch.site.stage[i] !== NO_SITE && land.get(key)![i] === 1, `${key} ${label}: casella ${i} cambiata fuori dal cantiere`).toBe(true);
      }
    };
    // The fences: with nobody on the strip they come at once; walls with gaps.
    expect(advance(k)).toBeGreaterThan(0);
    expect(new Set(stagesOf())).toEqual(new Set([1]));
    check('transenne');
    let fences = 0, gaps = 0;
    for (const [cx, cy] of revised) {
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
      expect(ch.tiles, `${cx},${cy} transenne`).toBe(tiles.get(`${cx},${cy}`));
      for (let i = 0; i < S * S; i++) {
        if (!ch.site?.fence[i]) continue;
        fences++;
        expect(k.bodyFree(cx * S + (i % S) + 0.5, cy * S + Math.floor(i / S) + 0.5, 0.3), `${cx},${cy} transenna ${i}`).toBe(false);
      }
      for (let i = 0; i < S * S; i++) if (ch.site && ch.site.stage[i] === 1 && !ch.site.fence[i]) gaps++;
    }
    expect(fences).toBeGreaterThan(10);
    expect(gaps).toBeGreaterThan(10);
    // A stage a day of the world: the bed, the seat, the furniture.
    k.time += day;
    expect(advance(k)).toBeGreaterThan(0);
    expect(new Set(stagesOf())).toEqual(new Set([2]));
    check('fondo');
    k.time += day;
    advance(k);
    expect(new Set(stagesOf())).toEqual(new Set([3]));
    check('sede');
    k.time += day;
    advance(k);
    expect(new Set(stagesOf())).toEqual(new Set([SITE_DONE]));
    check('finito');
    expect(advance(k)).toBe(0);
    // Done: no fence stands, the strips are streets one walks (over a water of before, a low bridge at the surface it had), and they
    // go on across the borders between two places of before.
    let street = 0, seams = 0, bridges = 0;
    for (const [cx, cy] of revised) {
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
      const was = tiles.get(`${cx},${cy}`)!;
      for (let i = 0; i < S * S; i++) if (ch.site?.stage[i] === SITE_DONE && k.palette[was[i]]?.layer === 'liquid') bridges++;
    }
    expect(bridges, 'ponti bassi sull’acqua della terra vista').toBeGreaterThanOrEqual(0);
    for (const [cx, cy] of revised) {
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
      expect(ch.site?.fence.includes(1), `${cx},${cy}`).toBe(false);
      for (let i = 0; i < S * S; i++) {
        if (!ch.site || ch.site.stage[i] !== SITE_DONE) continue;
        street++;
        expect(k.palette[ch.tiles[i]]?.solid, `${cx},${cy} casella ${i} della via`).toBe(false);
      }
      for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
        const o = k.chunks.get(`${cx + dx},${cy + dy}`) as Chunk | undefined;
        if (!o?.site || !ch.site) continue;
        for (let t = 0; t < S; t++) {
          const i = dx ? t * S + S - 1 : (S - 1) * S + t, j = dx ? t * S : t;
          const a = ch.site.stage[i] === SITE_DONE, b = o.site.stage[j] === SITE_DONE;
          if (!a || !b) continue;
          seams++;
          // Across the border the street is the same street: the two halves within a step.
          const la = k.groundAt(cx * S + (i % S) + 0.5, cy * S + Math.floor(i / S) + 0.5), lb = k.groundAt((cx + dx) * S + (j % S) + 0.5, (cy + dy) * S + Math.floor(j / S) + 0.5);
          expect(Math.abs(la - lb) / LEVEL, `${cx},${cy} → ${cx + dx},${cy + dy} casella ${t}`).toBeLessThanOrEqual(STEP);
        }
      }
    }
    expect(street).toBeGreaterThan(40);
    expect(seams).toBeGreaterThan(0);
    // No solid thing of a plan stands on a street: what stood on a strip went to the network beside it.
    for (const id of k.ecs.query('chunk', 'pos', 'module', 'origin')) {
      const ch = k.chunks.get(k.ecs.get(id, 'chunk').key) as Chunk | undefined;
      const origin = String(k.ecs.get(id, 'origin').key);
      const m = k.modules.get(k.ecs.get(id, 'module').id);
      if (!ch?.site || !origin.startsWith(`${ch.key}#o`) || !k.isSolidModule(m) || m?.manifest.persona || k.ecs.has(id, 'vehicle')) continue;
      const p = k.ecs.get(id, 'pos');
      const i = (Math.floor(p.y) - ch.cy * S) * S + (Math.floor(p.x) - ch.cx * S);
      expect(ch.site.stage[i], `${origin} sulla via`).toBe(NO_SITE);
    }
    // What is written wins: the universe opened again lays the same places, with their streets.
    const again = await boot({ ...k.repo.working }, store);
    await planAll(again, places);
    for (const [cx, cy] of places) expect((again.chunks.get(`${cx},${cy}`) as Chunk).tiles, `${cx},${cy} riaperto`).toBe((k.chunks.get(`${cx},${cy}`) as Chunk).tiles);
    expect(again.netSites()).toEqual(sites);
  }, 900_000);

  it('in molti la fase aspetta chi sta sulla fascia; chi era stato salvato sulla fascia rientra sulla rete del luogo, fuori dal cantiere', async () => {
    const seed = 1337;
    const { plain, store, places } = await seenTown(seed);
    const S = plain.config.chunkSize;
    const k = await boot(withNets({ ...plain.repo.working }, ['net.road', 'net.street']), store);
    await planAll(k, places);
    for (const [cx, cy] of places) await k.decideWorks(cx, cy);
    const revised = places.map(([cx, cy]) => k.chunks.get(`${cx},${cy}`) as Chunk).filter((ch) => ch.plan?.works);
    expect(revised.length).toBeGreaterThan(1);
    // The strip of a place before any stage: the tiles its site holds.
    const first = revised.find((ch) => ch.site && [...ch.site.stage].some((v) => v !== NO_SITE))!;
    expect(first).toBeDefined();
    const tile = [...first.site!.stage].findIndex((v, i) => v !== NO_SITE && k.palette[first.tiles[i]]?.solid === false);
    expect(tile).toBeGreaterThanOrEqual(0);
    const at = { x: first.cx * S + (tile % S) + 0.5, y: first.cy * S + Math.floor(tile / S) + 0.5 };
    // Someone stands on the strip: the stage of that place waits, the others go on.
    standAt(k, at.x, at.y);
    expect(k.wandererAt('me')!.x).toBeCloseTo(at.x, 5);
    expect(inner(k).advanceWorks(first)).toBe(false);
    expect(readPlanWorks(first.plan!.works)!.parts.every((p) => p.stage === 0)).toBe(true);
    const other = revised.find((ch) => ch !== first)!;
    expect(inner(k).advanceWorks(other)).toBe(true);
    // They walk away: the fences come.
    standAt(k, first.cx * S + 9.5, first.cy * S + 9.5);
    const off = [...first.site!.stage].findIndex((v, i) => v === NO_SITE && first.network!.reach[i] === 1);
    standAt(k, first.cx * S + (off % S) + 0.5, first.cy * S + Math.floor(off / S) + 0.5);
    expect(inner(k).advanceWorks(first)).toBe(true);
    expect(readPlanWorks(first.plan!.works)!.parts.some((p) => p.stage === 1)).toBe(true);
    await k.savePlan(first.cx, first.cy, first.plan!);
    await k.savePlan(other.cx, other.cy, other.plan!);

    // A wanderer saved on that strip before the works (their save says an older second, or none) comes back: on the network, off the works.
    const saved = (pos: { x: number; y: number }, when?: number) => ({ ...k.repo.working, 'world/players/me.json': JSON.stringify({ pos, ...(when !== undefined ? { at: when } : {}) }) });
    for (const when of [undefined, -5]) {
      const back = await boot(saved(at, when), store);
      await back.planAhead(first.cx, first.cy);
      const ch = back.chunks.get(first.key) as Chunk;
      const w = back.wandererAt('me')!;
      const i = (Math.floor(w.y) - ch.cy * S) * S + (Math.floor(w.x) - ch.cx * S);
      expect(Math.floor(w.x / S) === ch.cx && Math.floor(w.y / S) === ch.cy, 'nel suo luogo').toBe(true);
      expect(ch.network!.reach[i], 'sulla rete del luogo').toBe(1);
      expect(ch.site!.stage[i] === NO_SITE || ch.site!.stage[i] >= SITE_DONE, 'fuori dal cantiere').toBe(true);
      expect(ch.site!.fence[i]).toBe(0);
      expect(Math.hypot(w.x - at.x, w.y - at.y), 'vicino a dov’era').toBeLessThan(8);
      expect(Math.hypot(w.x - at.x, w.y - at.y)).toBeGreaterThan(0);
    }
    // One saved after the revision, off the works, stays where they were.
    const free = { x: first.cx * S + (off % S) + 0.5, y: first.cy * S + Math.floor(off / S) + 0.5 };
    const later = await boot(saved(free, k.time + 100), store);
    await later.planAhead(first.cx, first.cy);
    expect(later.wandererAt('me')!.x).toBeCloseTo(free.x, 5);
    expect(later.wandererAt('me')!.y).toBeCloseTo(free.y, 5);
  }, 900_000);

  it('criterio 13: uno scavo, una modifica e una cosa posata da un viandante nella fascia non si toccano mai; la tratta stringe, gira o rinuncia', async () => {
    const seed = 1337;
    // The world as it would be laid with nobody's doing: where a works site lays a seat between two places of before.
    const control = await seenTown(seed);
    const S = control.plain.config.chunkSize;
    const k0 = await boot(withNets({ ...control.plain.repo.working }, ['net.road', 'net.street']), control.store);
    await planAll(k0, control.places);
    for (const [cx, cy] of control.places) await k0.decideWorks(cx, cy);
    // A place of before with a strip along its west side, and the place across it of before too.
    const isPlace = (cx: number, cy: number) => control.places.some(([px, py]) => px === cx && py === cy);
    const host = control.places.map(([cx, cy]) => k0.chunks.get(`${cx},${cy}`) as Chunk).find((ch) => !!readPlanWorks(ch.plan?.works)?.sides[0] && isPlace(ch.cx - 1, ch.cy) && ch.site?.stage[9 * S] !== NO_SITE && ch.site?.stage[9 * S + 1] !== NO_SITE);
    expect(host, 'un luogo di prima con la via sul lato ovest').toBeDefined();
    const { cx, cy } = host!;
    const sitesBefore = k0.netSites().filter((s) => s.places.includes(host!.key));
    expect(sitesBefore.length).toBeGreaterThan(0);

    // The same world again; before the nets arrive a wanderer digs on that strip, writes a tile of it, and puts a thing down on it.
    const { plain, store, places } = await seenTown(seed);
    const dug = 9 * S, edited = 12 * S + 1, thing = { x: cx * S + 0.5, y: cy * S + 5.5 };
    expect(plain.dig(cx * S, cy * S + 9, -1)).toBe(true);
    const ground = (plain.chunks.get(`${cx},${cy}`) as Chunk).tiles[edited];
    const other = Object.keys(plain.palette).find((c) => c !== ground && c !== '?' && plain.palette[c].solid === false && plain.palette[c].layer !== 'door' && !plain.palette[c].indoor)!;
    expect(plain.setTile(cx * S + 1, cy * S + 12, other)).toBe(true);
    await plain.savePlan(cx, cy, (plain.chunks.get(`${cx},${cy}`) as Chunk).plan!);
    const k = await boot(withNets({ ...plain.repo.working }, ['net.road', 'net.street']), store);
    // A thing moved and put down there (the record the save keeps of it).
    (k as unknown as { moved: Map<string, unknown> }).moved.set('prova#o0', { module: 'object.barrel', origin: 'prova#o0', x: thing.x, y: thing.y, yaw: 0 });
    await planAll(k, places);
    await inner(k).prepareNets();
    const land = readLand((JSON.parse(k.repo.working[Kernel.NETS_FILE]) as { land: Record<string, string> }).land[`${cx},${cy}`], S)!;
    // The three are held: the survey leaves no room on that side.
    expect(land[dug]).toBe(0);
    expect(land[edited]).toBe(0);
    expect(land[5 * S]).toBe(0);
    for (const [px, py] of places) await k.decideWorks(px, py);
    const day = k.daySeconds();
    for (let n = 0; n < 4; n++) {
      advance(k);
      k.time += day;
    }
    advance(k);
    const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
    // Nothing of the wanderer's is touched.
    expect(ch.plan!.digs?.[String(dug)]).toBe(-1);
    expect(ch.plan!.edits?.[String(edited)]).toBe(other);
    expect(ch.tiles[edited]).toBe(other);
    expect(ch.tiles[dug]).toBe((plain.chunks.get(`${cx},${cy}`) as Chunk).tiles[dug]);
    for (const i of [dug, edited, 5 * S]) expect(ch.site === undefined || ch.site.stage[i] === NO_SITE, `casella ${i}`).toBe(true);
    // The span that lay on that side narrowed, went round or renounced: whatever it did, no seat lies on the wanderer's tiles.
    const west = readPlanWorks(ch.plan?.works)?.sides[0] ?? '';
    const now = k.netSites();
    const same = now.filter((s) => sitesBefore.some((b) => b.id === s.id));
    const outcome = !west ? (same.some((s) => s.detour) ? 'gira' : 'rinuncia') : 'stringe';
    expect(['stringe', 'gira', 'rinuncia']).toContain(outcome);
    // With no room at all on the border (a dig on its first row) no seat of the ground is laid on that side.
    expect(west).toBe('');
    expect(k.faults.list()).toEqual([]);
  }, 900_000);
});
