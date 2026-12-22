// T730 (ADR-0396, C8 of the chain of docs/design/catena-delle-scale.md § 8.2): the seats of the nets of the world in its places. A
// universe born with kinds of net of its own (those of reference of T729, as its modules), its places planned by the kernel:
//   - planned in three orders it is the same world: the same tiles, the same levels, the same marks (criterion 2 of T679 § 10.1);
//   - every tile of a seat goes on beyond the border of its place, at the same level; a body walks every span from node to node;
//   - in a town every inhabited place touches a way; a place of a town no way touches is open land;
//   - a seat crosses the rivers of the hydrography on low bridges; a place laid again from its plan is the place that was laid;
//   - a universe without kinds of net is as it was, and a place planned before the nets keeps its borders.
import { describe, expect, it } from 'vitest';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { LEVEL } from '../src/kernel/relief';
import { defaultCodes } from '../src/kernel/stamps';
import { readPlanNets } from '../src/kernel/netsign';
import { WORKS } from '../src/kernel/worldnet';
import { NO_WORK } from '../src/kernel/seatworks';
import { wateredFiles } from './idrografia-mondo';
import { netsOf, orders, placeDiff, placeText, planAll, seamBreaks, signedSeat, townSite, unwalkedSpans, withGrid, withNets, withTown } from './reti-luoghi-criteri';

/** A kernel on the files of a universe; `chunks`, where its plans are kept (two kernels on the same one are two sessions of one universe). */
const boot = (files: Record<string, string>, chunks = new MemoryChunks()) => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks });
const square = (cx: number, cy: number, r: number): Array<[number, number]> => {
  const out: Array<[number, number]> = [];
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) out.push([x, y]);
  return out;
};

/** The files of a hills world born with its hydrography, the highroad and the streets of reference, and a town of villages on its best grass. */
async function townWorld(seed: number, grid?: 'every' | 'sparse' | 'none'): Promise<{ files: Record<string, string>; town: [number, number] }> {
  const base = wateredFiles('hills', seed);
  const town = townSite(await boot(base));
  let files = withTown(withNets(base, ['net.road', 'net.street']), town, 2);
  if (grid) files = withGrid(files, 'village', grid);
  return { files, town };
}

describe('le sedi delle reti nei luoghi (T730)', () => {
  it.each([1337, 42])('colline, seme %i: tre ordini lo stesso mondo, le sedi continuano oltre i bordi, un corpo percorre ogni tratta, in città ogni luogo abitato tocca una via', async (seed) => {
    const { files, town } = await townWorld(seed);
    const [tx, ty] = town;
    const R = 4;
    const three = orders(tx - R, ty - R, tx + R, ty + R, seed);
    const worlds: Kernel[] = [];
    for (const order of three) {
      const k = await boot(files);
      await planAll(k, order);
      worlds.push(k);
    }
    const places = three[0];
    // The same world, whatever the order its places were planned in.
    for (const [cx, cy] of places) {
      const text = placeText(worlds[0], cx, cy);
      expect(text, `${cx},${cy}`).not.toContain('non pianificato');
      expect(placeDiff(text, placeText(worlds[1], cx, cy)), `${cx},${cy} al contrario`).toBe('');
      expect(placeDiff(text, placeText(worlds[2], cx, cy)), `${cx},${cy} a caso`).toBe('');
    }
    const k = worlds[0];
    expect(k.faults.list()).toEqual([]);
    // Every tile of a seat goes on beyond its border.
    const seams = seamBreaks(k, places);
    expect(seams.breaks).toEqual([]);
    expect(seams.held).toBeGreaterThan(100);
    // A body walks every span whose route lies among the places laid.
    const nets = netsOf(k);
    const walk = unwalkedSpans(k, nets, nets.spansIn(Math.floor((tx - R) / 4) - 1, Math.floor((ty - R) / 4) - 1, Math.floor((tx + R) / 4), Math.floor((ty + R) / 4)), places);
    expect(walk.stopped).toEqual([]);
    // In the town: every place with houses touches a way, and the places no way touches have none.
    let inhabited = 0, streets = 0;
    for (const [cx, cy] of places) {
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
      if (k.districtAt(cx, cy) === 'none') continue;
      if (ch.seat?.ways) streets++;
      if (!ch.lots.length) continue;
      inhabited++;
      expect(ch.seat?.ways ?? 0, `${cx},${cy} abitato senza una via`).toBeGreaterThan(0);
    }
    expect(streets).toBeGreaterThan(8);
    expect(inhabited).toBeGreaterThan(0);
    // The plans say what they were laid with: a mark of the nets each, read back whole.
    for (const [cx, cy] of places) expect(readPlanNets(k.chunks.get(`${cx},${cy}`)!.plan!.nets), `${cx},${cy}`).toBeDefined();
  }, 600_000);

  it('Far West, rilievo vero: tre ordini lo stesso mondo con la ferrovia e la maestra, le sedi continuano, un corpo percorre ogni tratta; l’angolo di una curva è della sede, nessun lotto sopra una sede', async () => {
    const seed = 1337;
    const files = withNets(wateredFiles('true', seed, 'western'), ['net.rail', 'net.road']);
    const R = 4;
    const three = orders(-R, -R, R, R, seed);
    const worlds: Kernel[] = [];
    for (const order of three) {
      const k = await boot(files);
      await planAll(k, order);
      worlds.push(k);
    }
    const places = three[0];
    for (const [cx, cy] of places) {
      const text = placeText(worlds[0], cx, cy);
      expect(text, `${cx},${cy}`).not.toContain('non pianificato');
      expect(placeDiff(text, placeText(worlds[1], cx, cy)), `${cx},${cy} al contrario`).toBe('');
      expect(placeDiff(text, placeText(worlds[2], cx, cy)), `${cx},${cy} a caso`).toBe('');
    }
    const k = worlds[0];
    expect(k.faults.list()).toEqual([]);
    const seams = seamBreaks(k, places);
    expect(seams.breaks).toEqual([]);
    expect(seams.held).toBeGreaterThan(50);
    const nets = netsOf(k);
    const spans = nets.spansIn(-2, -2, 1, 1);
    const walk = unwalkedSpans(k, nets, spans, places);
    expect(walk.stopped).toEqual([]);
    expect(walk.walked).toBeGreaterThan(0);
    // The works are of the world (T734): a seat off the ground is a deck or a bore of the place, or lies on the land where the land does not
    // cover it (pinned at its level).
    const S = k.config.chunkSize;
    let curved = 0, held = 0;
    for (const [cx, cy] of places) {
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
      const g = signedSeat(k, cx, cy)?.layers.ground;
      if (!g || !ch.seat) continue;
      for (const i of ch.seat.held) {
        held++;
        const w = WORKS[g.work[i]];
        if (w === 'viaduct' || w === 'high') expect((!!ch.works && ch.works.deck[i] !== NO_WORK) || ch.pins?.[i] !== undefined, `${cx},${cy} casella ${i}`).toBe(true);
        if (w === 'tunnel') expect((!!ch.works && ch.works.bore[i] !== NO_WORK) || ch.pins?.[i] !== undefined, `${cx},${cy} casella ${i}`).toBe(true);
        if (g.node[i] === 2) curved++;
        // No lot stands on a seat: the tiles of a seat, and the corner a curve cuts, are the kernel's before the environment is laid.
        expect(ch.lots.some((l) => [...l.floor, ...l.walls, ...l.doors].includes(i)), `${cx},${cy} casella ${i}`).toBe(false);
      }
      expect(ch.seat.held.size).toBeLessThanOrEqual(S * S);
    }
    expect(held).toBeGreaterThan(200);
    // The railway turns on its arcs here too: the tiles of a curve, and of the corner it cuts, are held as the rest of the seat is.
    expect(curved).toBeGreaterThan(0);
  }, 900_000);

  it('colline, 13 × 13 luoghi con la ferrovia, la maestra e le vie: un corpo percorre ogni tratta da nodo a nodo, sui binari, sugli archi e sui ponti', async () => {
    const seed = 42;
    const { files, town } = await townWorld(seed);
    const k = await boot(withNets(files, ['net.rail', 'net.road', 'net.street']));
    const R = 6;
    const places = square(0, 0, R);
    await planAll(k, places);
    expect(k.faults.list()).toEqual([]);
    expect(seamBreaks(k, places).breaks).toEqual([]);
    const nets = netsOf(k);
    const spans = nets.spansIn(-3, -3, 2, 2);
    const walk = unwalkedSpans(k, nets, spans, places);
    expect(walk.stopped).toEqual([]);
    expect(walk.walked).toBeGreaterThan(8);
    // The arcs of the railway and the bridges of the three nets are among what was walked.
    let curved = 0, bridges = 0;
    for (const [cx, cy] of places) {
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
      const g = signedSeat(k, cx, cy)?.layers.ground;
      for (const i of ch.seat?.held ?? []) if (g?.node[i] === 2) curved++;
      bridges += ch.seat?.bridges.length ?? 0;
    }
    expect(curved).toBeGreaterThan(20);
    expect(bridges).toBeGreaterThan(10);
    void town;
  }, 900_000);

  it('una sede passa i fiumi dell’idrografia su ponti bassi, e la terra accanto alla sede piega verso di lei', async () => {
    const seed = 1337;
    const { files, town } = await townWorld(seed, 'every');
    const k = await boot(files);
    const places = square(town[0], town[1], 3);
    await planAll(k, places);
    const S = k.config.chunkSize;
    const bridge = defaultCodes(k.palette, 'p').bridge;
    let bridges = 0, overRiver = 0, steps = 0, pairs = 0;
    for (const [cx, cy] of places) {
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
      const g = signedSeat(k, cx, cy)?.layers.ground;
      for (const i of ch.seat?.bridges ?? []) {
        bridges++;
        // A bridge is its deck: walked, never water, never under the water it crosses; where the profile crosses a water, or over the water
        // of the draft (a river that runs inside the strip of a street: never paved over).
        expect(ch.tiles[i]).toBe(bridge);
        expect(k.palette[ch.tiles[i]].solid).toBe(false);
        expect(WORKS[g!.work[i]] === 'bridge' || k.palette[ch.draft[i]]?.layer === 'liquid', `${cx},${cy} casella ${i}`).toBe(true);
        const x = cx * S + (i % S), y = cy * S + Math.floor(i / S);
        const water = k.hydroInfoAt(x, y);
        if (water && water.kind !== 'dry') {
          overRiver++;
          expect(Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL)).toBeGreaterThanOrEqual(water.level);
        }
      }
      // Beside a seat the land one walks is within two levels of it, as beside a lot (the hills have no cliffs).
      for (const i of ch.seat?.held ?? []) {
        const c = i % S, r = (i - c) / S;
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nc = c + dc, nr = r + dr, n = nr * S + nc;
          if (nc < 1 || nr < 1 || nc >= S - 1 || nr >= S - 1 || ch.seat!.held.has(n) || k.palette[ch.tiles[n]]?.layer === 'liquid') continue;
          if (ch.lots.some((l) => nc >= l.x0 && nc <= l.x1 && nr >= l.y0 && nr <= l.y1)) continue;
          pairs++;
          if (Math.abs(k.groundAt(cx * S + c + 0.5, cy * S + r + 0.5) - k.groundAt(cx * S + nc + 0.5, cy * S + nr + 0.5)) / LEVEL > 2) steps++;
        }
      }
    }
    expect(bridges).toBeGreaterThan(0);
    expect(overRiver).toBeGreaterThan(0);
    expect(pairs).toBeGreaterThan(200);
    expect(steps / pairs).toBeLessThan(0.02);
    expect(seamBreaks(k, places).breaks).toEqual([]);
  }, 600_000);

  it('ciò che è scritto vince sul calcolo: un luogo riaperto è quello posato, senza leggere il grafo; e un luogo composto accanto a uno già scritto ne prende il lato', async () => {
    const seed = 42;
    const { files, town } = await townWorld(seed);
    const store = new MemoryChunks();
    const k = await boot(files, store);
    const places = square(town[0], town[1], 2);
    await planAll(k, places);
    const before = new Map(places.map(([cx, cy]) => [`${cx},${cy}`, placeText(k, cx, cy)]));
    const marked = places.filter(([cx, cy]) => (k.chunks.get(`${cx},${cy}`) as Chunk).seat?.held.size);
    expect(marked.length).toBeGreaterThan(4);
    // The universe as it is now, opened again without its kinds of net (the graph says nothing any more): the places written are laid
    // from their plans, as they were.
    const working = { ...k.repo.working };
    for (const p of Object.keys(working)) if (p.startsWith('modules/net.')) delete working[p];
    const again = await boot(working, store);
    expect(again.netsWorld()).toBe(false);
    await planAll(again, places);
    for (const [cx, cy] of places) expect(placeDiff(before.get(`${cx},${cy}`)!, placeText(again, cx, cy)), `${cx},${cy} riaperto`).toBe('');
    // In the world with its nets, a place composed beside the written ones takes from them the side and the corners they share.
    const [ex, ey] = [town[0] + 3, town[1]];
    const mark = readPlanNets((k.chunks.get(`${ex - 1},${ey}`) as Chunk).plan!.nets)!;
    const fresh = await boot(files, store);
    await fresh.planAhead(ex, ey);
    const east = readPlanNets((fresh.chunks.get(`${ex},${ey}`) as Chunk).plan?.nets)!;
    expect(east.sides[0]).toBe(mark.sides[1]);
    expect(east.corners[0]).toBe(mark.corners[1]);
    expect(east.corners[2]).toBe(mark.corners[3]);
    // And whatever they say: beside a written place that signed nothing on that side (as if the map of the world had been another when
    // it was written) the place composed now lays nothing there, though the graph would.
    const lone = await boot(files, new MemoryChunks());
    await lone.planAhead(ex - 1, ey);
    const said = (lone.chunks.get(`${ex - 1},${ey}`) as Chunk).plan!;
    const signed = readPlanNets(said.nets)!;
    said.nets = { ...signed, sides: [signed.sides[0], '', signed.sides[2], signed.sides[3]], corners: [signed.corners[0], '', signed.corners[2], ''] };
    await lone.planAhead(ex, ey);
    const beside = readPlanNets((lone.chunks.get(`${ex},${ey}`) as Chunk).plan?.nets)!;
    expect(beside.sides[0]).toBe('');
    expect(beside.corners[0]).toBe('');
    expect(beside.corners[2]).toBe('');
  }, 600_000);

  it('un universo senza tipi di rete è com’era, e un luogo pianificato prima delle reti resta com’era: sui suoi confini solo sedi posate sul suolo com’è (T733)', async () => {
    const seed = 1337;
    const store = new MemoryChunks();
    const plain = await boot(wateredFiles('hills', seed), store);
    expect(plain.netsWorld()).toBe(false);
    const places = square(3, 0, 1);
    await planAll(plain, places);
    for (const [cx, cy] of places) {
      const ch = plain.chunks.get(`${cx},${cy}`) as Chunk;
      expect(ch.plan?.nets).toBeUndefined();
      expect(ch.pins).toBeUndefined();
      expect(ch.seat).toBeUndefined();
    }
    // Without their levels: the land of a place bends to the water of the places loaded around it, and more of them are loaded after.
    const before = new Map(places.map(([cx, cy]) => [`${cx},${cy}`, placeText(plain, cx, cy, false)]));
    // The same universe receives its kinds of net: the places it had stay as they were, and no seat is laid on the borders they have.
    const k = await boot(withNets({ ...plain.repo.working }, ['net.road', 'net.street']), store);
    expect(k.netsWorld()).toBe(true);
    const around = square(3, 0, 3);
    await planAll(k, around);
    for (const [cx, cy] of places) expect(placeDiff(before.get(`${cx},${cy}`)!, placeText(k, cx, cy, false)), `${cx},${cy} di prima`).toBe('');
    expect(JSON.parse(k.repo.working[Kernel.NETS_FILE]).before).toEqual(places.map(([cx, cy]) => `${cx},${cy}`).sort());
    const S = k.config.chunkSize;
    for (const [cx, cy] of around) {
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
      if (places.some(([px, py]) => px === cx && py === cy)) continue;
      expect(ch.plan?.nets, `${cx},${cy}`).toBeDefined();
      // A side toward a place of before carries nothing, or what the ladder of the land already seen lays there (T733, ADR-0403): a
      // seat on the ground as it is (`laid`), which moves no earth; its works site will lay the other half in the place of before.
      const mark = readPlanNets(ch.plan!.nets)!;
      const signed = signedSeat(k, cx, cy);
      ([[-1, 0], [1, 0], [0, -1], [0, 1]] as const).forEach(([dx, dy], side) => {
        if (!places.some(([px, py]) => px === cx + dx && py === cy + dy) || !mark.sides[side]) return;
        const front = signed?.fronts.filter((f) => f.side === side && f.along) ?? [];
        expect(front.length, `${cx},${cy} lato ${side}`).toBeGreaterThan(0);
        const depth = Math.max(...front.map((f) => f.depth ?? 0));
        const ground = signed!.layers.ground!;
        for (let t = depth; t < S - depth; t++) {
          const i = side === 0 ? t * S : side === 1 ? t * S + S - 1 : side === 2 ? t : (S - 1) * S + t;
          if (ground.net[i]) expect(WORKS[ground.work[i]], `${cx},${cy} lato ${side} casella ${t}`).toBe('laid');
        }
      });
      for (const i of ch.seat?.held ?? []) expect(i >= 0 && i < S * S).toBe(true);
    }
    expect(seamBreaks(k, around.filter(([cx, cy]) => !places.some(([px, py]) => px === cx && py === cy))).breaks).toEqual([]);
  }, 600_000);
});
