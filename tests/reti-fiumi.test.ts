// T707 (ADR-0397), I7 of the chain of docs/design/idrografia.md § 8.2 (§ 6.1, § 6.3): the rivers and the nets.
//   - a kind of net of the field along the rivers (`route: 'bank'`, the riverside walk and the towpath), read without trusting it;
//   - its tiles on a place (`bankPart`): beside the water of a river, the fronts decide the border (the same from the two places of a side);
//   - the spots of the bank (`bankSpots`): the mill where the river falls or runs fast, the jetty where it is wide, the washhouse on still
//     water in a settlement;
//   - a canal takes the surface of the water it meets (its intake), level, where every other net crosses the water on a bridge;
//   - in a new universe: the same world in three orders with the riverside walk, the canal and the streets; the walk goes on beyond the
//     borders, its spots are by the water, a street crosses a river on a bridge and a body walks it, a canal starts from a river at its
//     surface; what is written wins (a universe opened again without its kinds of net lays the same walk).
import { describe, expect, it } from 'vitest';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { LEVEL } from '../src/kernel/relief';
import { defaultCodes } from '../src/kernel/stamps';
import { bankAcross, bankPart, bankSpots, riverRuns, JETTY_WIDTH, type BankPart } from '../src/kernel/netseat';
import { bankText, readBankText, readPlanNets } from '../src/kernel/netsign';
import { hasWork } from '../src/kernel/seatworks';
import { STRIPS, TILE_LAND, TILE_WATER, WORKS, WorldNets, netErrors, readNet, type Border, type NetSource } from '../src/kernel/worldnet';
import { referenceTypes } from './reti-mondo-criteri';
import { wateredFiles } from './idrografia-mondo';
import { netsOf, orders, placeDiff, placeText, planAll, signedSeat, townSite, unwalkedSpans, withGrid, withNets, withTown } from './reti-luoghi-criteri';

const S = 18;
/** A kind of net along the rivers as a module would write it, with what a test changes of it. */
const bank = (over: Record<string, unknown> = {}): Record<string, unknown> => ({ support: 'field', route: 'bank', rank: 0, section: [{ strip: 'path', width: 4 }], slope: 0.5, ...over });
const CANAL = { rank: 5, route: 'wards', section: 'canal', slope: 0, works: { earth: 4, bridge: 18 } };
const SPOTS = [{ spot: 'mill', name: 'river.mill' }, { spot: 'wash', name: 'river.wash' }, { spot: 'jetty', name: 'river.jetty' }];

/** A mask of a place's tiles from a test of their column and row. */
const mask = (f: (c: number, r: number) => boolean): Uint8Array => {
  const m = new Uint8Array(S * S);
  for (let r = 0; r < S; r++) for (let c = 0; c < S; c++) if (f(c, r)) m[r * S + c] = 1;
  return m;
};
const part = (river: Uint8Array, sides: [boolean, boolean, boolean, boolean] = [true, true, true, true]): BankPart =>
  bankPart({ net: 'net.lungofiume', S, river, wet: river, open: () => true, across: bankAcross(readNet('net.lungofiume', 'x', bank())!.section), sides });

describe('la rete lungo i fiumi: un tipo del campo letto senza fidarsi', () => {
  it('route bank solo per una rete del campo, along solo per lei, i posti della riva solo e soli suoi, mai acqua né binari', () => {
    expect(netErrors(bank())).toEqual([]);
    expect(netErrors(bank({ along: 'all', spots: SPOTS }))).toEqual([]);
    const t = readNet('net.lungofiume', 'il lungofiume', bank())!;
    expect(t).toMatchObject({ support: 'field', route: 'bank', along: 'settled' });
    expect(readNet('net.alzaia', "l'alzaia", bank({ along: 'all' }))!.along).toBe('all');
    // A border net never runs along the rivers; a net of the field runs along them, or between the wards off the grid (T744: `wards`,
    // `line`), never on the grid of a district nor on a program.
    expect(netErrors({ ...bank(), support: 'border' }).join()).toContain('net.route');
    expect(netErrors(bank({ route: 'grid' })).join()).toContain('net.route');
    expect(netErrors(bank({ route: 'wards' }))).toEqual([]);
    expect(netErrors(bank({ route: { program: 'routes/x.xml' } })).join()).toContain('programma');
    expect(netErrors({ rank: 2, route: 'wards', section: 'highroad', slope: 0.5, along: 'all' }).join()).toContain('net.along');
    expect(netErrors(bank({ along: 'sempre' })).join()).toContain('net.along');
    // The spots of the bank are its own, and only its own.
    expect(netErrors({ rank: 2, route: 'wards', section: 'highroad', slope: 0.5, spots: [{ spot: 'mill', name: 'road.mill' }] }).join()).toContain('posti della riva');
    expect(netErrors(bank({ spots: [{ spot: 'kerb', name: 'road.hydrant' }] })).join()).toContain('posti della riva');
    expect(netErrors(bank({ section: 'canal' })).join()).toContain('niente acqua');
    expect(netErrors(bank({ level: 'under' })).join()).toContain('sta a terra');
    // A net of water is level, whatever slope it says.
    expect(readNet('net.canale', 'il canale', { ...CANAL, slope: 0.5 })!.slope).toBe(0);
    expect(readNet('net.via', 'la via', { rank: 3, route: 'grid', section: 'street', slope: 0.5 })!.slope).toBe(0.5);
  });

  it('la firma di una rete lungo i fiumi: andata e ritorno, e ciò che non regge si legge come niente', () => {
    const sign = { net: 'net.lungofiume', section: [{ strip: 'path' as const, width: 4 }], sides: [true, false, true, false] as [boolean, boolean, boolean, boolean], spots: SPOTS };
    expect(readBankText(bankText(sign))).toEqual(sign);
    expect(readPlanNets({ v: 1, sides: ['', '', '', ''], corners: ['', '', '', ''], banks: [bankText(sign), 'rotto', 42] })?.banks).toEqual([bankText(sign)]);
    expect(readPlanNets({ v: 1, sides: ['', '', '', ''], corners: ['', '', '', ''] })?.banks).toBeUndefined();
    for (const bad of ['', 'net.x;path:4;0', 'fiume;path:4;0;', 'net.x;acqua:4;0;', 'net.x;path:4;16;', 'net.x;path:3;0;']) expect(readBankText(bad), bad).toBeUndefined();
  });
});

describe('le caselle della riva su un luogo, i posti della riva', () => {
  it('lungo un fiume dritto: le due rive alla distanza della fascia, sul bordo solo accanto ai fronti e solo sui lati che il vicino divide', () => {
    const river = mask((c) => c >= 7 && c < 10);
    expect(riverRuns(S, river, 2)).toEqual([[7, 10]]);
    expect(riverRuns(S, river, 0)).toEqual([]);
    const p = part(river);
    for (let r = 0; r < S; r++)
      for (let c = 0; c < S; c++) {
        const i = r * S + c;
        const want = (c === 5 || c === 6 || c === 10 || c === 11);
        expect(p.tiles.has(i), `${c},${r}`).toBe(want);
        if (want) expect(p.tiles.get(i)!.strip).toBe('path');
      }
    // The north side not shared: nothing of the bank on its row; the rest as before.
    const q = part(river, [true, true, false, true]);
    for (let c = 0; c < S; c++) expect(q.tiles.has(c)).toBe(false);
    expect(q.tiles.has(S + 5)).toBe(true);
    expect(q.tiles.has((S - 1) * S + 5)).toBe(true);
  });

  it('i fronti decidono il bordo: due luoghi di un lato posano la riva sulle stesse caselle, comunque giri il fiume dentro', () => {
    // A river across the east side of one place, straight; and across the west side of the next, turning south at once.
    const a = part(mask((_c, r) => r >= 8 && r < 11));
    const b = part(mask((c, r) => (r >= 8 && r < 11 && c < 6) || (c >= 3 && c < 6 && r >= 8)));
    let faced = 0;
    for (let r = 0; r < S; r++) {
      const ea = a.tiles.has(r * S + S - 1), wb = b.tiles.has(r * S);
      expect(ea, `riga ${r}`).toBe(wb);
      if (ea) faced++;
    }
    expect(faced).toBe(4);
    // The corner tiles are never of the bank; a staircase river has a bank that goes on (a king's move): every tile of it at distance one
    // has another of the bank beside it.
    const stair = part(mask((c, r) => c === r || c === r + 1));
    for (const i of [0, S - 1, (S - 1) * S, S * S - 1]) expect(stair.tiles.has(i)).toBe(false);
    for (const i of stair.tiles.keys()) {
      const c = i % S, r = (i - c) / S;
      expect([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => stair.tiles.has((r + dy) * S + c + dx)), `${c},${r}`).toBe(true);
    }
  });

  it('il mulino dove il fiume cade o corre, il pontile dove è largo, il lavatoio sull’acqua ferma di un abitato: uno per luogo, sulla riva', () => {
    // A river five tiles wide that falls a level at row 9; a brook three wide, still.
    const wide = mask((c) => c >= 6 && c < 11), level = new Int16Array(S * S).map((_, i) => (Math.floor(i / S) < 9 ? 5 : 4));
    const spots = bankSpots({ seed: 7, cx: 2, cy: 3, S, bank: part(wide), river: wide, level, rules: SPOTS, settled: true });
    const mill = spots.find((s) => s.spot === 'mill')!, jetty = spots.find((s) => s.spot === 'jetty')!, wash = spots.find((s) => s.spot === 'wash')!;
    expect(mill.name).toBe('river.mill');
    // The mill by the fall, the jetty facing the wide water; the washhouse on still water, never at the fall.
    expect(Math.abs(Math.floor(mill.water / S) - 8.5)).toBeLessThanOrEqual(1);
    expect(Math.abs(Math.floor(wash.water / S) - 8.5)).toBeGreaterThan(1);
    for (const s of spots) {
      expect(part(wide).tiles.has(s.i)).toBe(true);
      expect(wide[s.water]).toBe(1);
      const [dx, dy] = [[-1, 0], [1, 0], [0, -1], [0, 1]][s.facing];
      expect(s.water).toBe(s.i + dy * S + dx);
    }
    expect(new Set(spots.map((s) => s.i)).size).toBe(spots.length);
    expect(jetty).toBeDefined();
    // The same draw for whoever asks; none of the washhouse out of a settlement, none of the jetty on a brook narrower than a boat needs.
    expect(bankSpots({ seed: 7, cx: 2, cy: 3, S, bank: part(wide), river: wide, level, rules: SPOTS, settled: true })).toEqual(spots);
    expect(bankSpots({ seed: 7, cx: 2, cy: 3, S, bank: part(wide), river: wide, level, rules: SPOTS, settled: false }).map((s) => s.spot)).not.toContain('wash');
    const brook = mask((c) => c >= 7 && c < 7 + JETTY_WIDTH - 1), flat = new Int16Array(S * S).fill(5);
    const small = bankSpots({ seed: 7, cx: 2, cy: 3, S, bank: part(brook), river: brook, level: flat, rules: SPOTS, settled: true });
    expect(small.map((s) => s.spot)).toEqual(['wash']);
    // A fast brook turns a mill (the current of the course, tiles a second).
    const fast = new Float32Array(2 * S * S).fill(0.6);
    expect(bankSpots({ seed: 7, cx: 2, cy: 3, S, bank: part(brook), river: brook, level: flat, current: fast, rules: SPOTS, settled: true }).map((s) => s.spot)).toEqual(['mill']);
    // Only what the net names.
    expect(bankSpots({ seed: 7, cx: 2, cy: 3, S, bank: part(wide), river: wide, level, rules: [SPOTS[2]], settled: true }).map((s) => s.spot)).toEqual(['jetty']);
  });
});

describe('il canale parte dal pelo di un fiume (la presa)', () => {
  // A flat land at level 5 with a river six tiles wide at level 4 down a column of places: the canal meets it, the highroad bridges it.
  const RIVER = [6 * S + 5, 6 * S + 11];
  const source: NetSource = {
    place: S,
    seaLevel: 0,
    level: (x) => (x >= RIVER[0] && x < RIVER[1] ? 4 : 5),
    kind: (x) => (x >= RIVER[0] && x < RIVER[1] ? TILE_WATER : TILE_LAND),
  };
  const canal = readNet('net.canale', 'il canale', CANAL)!;
  // The canal alone (the highroad between the same nodes would take its borders first), and the highroad alone.
  const nets = new WorldNets({ seed: 11, types: [canal], source });
  const roads = new WorldNets({ seed: 11, types: referenceTypes(['net.road']), source });

  it('un canale che incontra il fiume sta al suo pelo per tutta la tratta e vi entra in piano; uno che non incontra acqua non c’è; la maestra passa sul ponte', () => {
    const spans = nets.spansIn(-3, -3, 4, 4);
    const canals = spans.filter((s) => s.net === 'net.canale');
    const made = canals.filter((s) => s.made), dry = canals.filter((s) => s.why === 'dry');
    expect(made.length).toBeGreaterThan(0);
    expect(dry.length).toBeGreaterThan(0);
    let joins = 0, bridges = 0;
    const borderOf = (a: readonly [number, number], b: readonly [number, number]): Border => (a[1] === b[1] ? { x: Math.min(a[0], b[0]), y: a[1], axis: 0 } : { x: a[0], y: Math.min(a[1], b[1]), axis: 1 });
    for (const s of made) {
      let wet = false;
      for (let k = 0; k + 1 < s.corners!.length; k++) {
        const b = borderOf(s.corners![k], s.corners![k + 1]);
        const seat = nets.seatsOn(b).find((x) => x.net === 'net.canale')!;
        expect(seat, `${s.id} ${JSON.stringify(b)}`).toBeDefined();
        // Level at the river's surface, all along.
        expect(new Set(seat.levels)).toEqual(new Set([4]));
        for (let t = 0; t < S; t++) {
          const x = b.axis === 0 ? b.x * S + t : b.x * S;
          if (b.axis === 0 && x >= RIVER[0] && x < RIVER[1]) (expect(WORKS[seat.works[t]]).toBe('level'), (wet = true), joins++);
          else expect(['cutting', 'level']).toContain(WORKS[seat.works[t]]);
        }
      }
      expect(wet, s.id).toBe(true);
    }
    expect(joins).toBeGreaterThan(0);
    for (const s of roads.spansIn(-3, -3, 4, 4).filter((x) => x.net === 'net.road' && x.made))
      for (let k = 0; k + 1 < s.corners!.length; k++) {
        const b = borderOf(s.corners![k], s.corners![k + 1]);
        const seat = roads.seatsOn(b).find((x) => x.net === 'net.road');
        if (!seat || b.axis !== 0) continue;
        for (let t = 0; t < S; t++) if (b.x * S + t >= RIVER[0] && b.x * S + t < RIVER[1]) (expect(WORKS[seat.works[t]]).toBe('bridge'), expect(seat.levels[t]).toBeGreaterThan(4), bridges++);
      }
    expect(bridges).toBeGreaterThan(0);
  });
});

/** A kernel on the files of a universe; `chunks`, where its plans are kept. */
const boot = (files: Record<string, string>, chunks = new MemoryChunks()) => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks });
const mod = (id: string, name: string, net: object): Record<string, string> => ({ [`modules/${id}/manifest.json`]: JSON.stringify({ id, name, kind: 'data', version: '0.1.0', description: name, net }, null, 2) + '\n' });

/** The files of a hills world born with its hydrography: the highroad, the streets of a town of villages, the towpath and the canal. */
async function riverWorld(seed: number): Promise<{ files: Record<string, string>; town: [number, number] }> {
  const base = wateredFiles('hills', seed);
  const town = townSite(await boot(base));
  const files = {
    ...withGrid(withTown(withNets(base, ['net.road', 'net.street']), town, 2), 'village', 'every'),
    ...mod('net.alzaia', "l'alzaia", bank({ along: 'all', spots: SPOTS })),
    // The canal before the highroad: after it and the streets of the town it would find hardly a border free.
    ...mod('net.canale', 'il canale', { ...CANAL, rank: 1 }),
    // A thing made for the spots of the bank (T761): it stands on them as on the spots of the sidewalks.
    'modules/object.bitta/manifest.json': JSON.stringify({ id: 'object.bitta', name: 'bitta', kind: 'entity', version: '0.1.0', description: 'bitta', appearance: { glyph: 'b', color: '#666666', look: 'una bitta di pietra' }, physics: { solid: true, radius: 0.3 }, spot: ['river.mill', 'river.wash', 'river.jetty'] }, null, 2) + '\n',
  };
  return { files, town };
}

describe('i fiumi e le reti in un universo nuovo (T707)', () => {
  it('colline: tre ordini lo stesso mondo con l’alzaia, il canale e le vie; l’alzaia continua oltre i bordi, i suoi posti stanno sulla riva; una via passa il fiume su un ponte e un corpo la percorre; un canale parte dal pelo di un fiume', async () => {
    const seed = 1337;
    const { files, town } = await riverWorld(seed);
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
    for (const [cx, cy] of places) {
      const text = placeText(worlds[0], cx, cy);
      expect(placeDiff(text, placeText(worlds[1], cx, cy)), `${cx},${cy} al contrario`).toBe('');
      expect(placeDiff(text, placeText(worlds[2], cx, cy)), `${cx},${cy} a caso`).toBe('');
      const spots = JSON.stringify((worldsAt(worlds[0], cx, cy).seat?.spots ?? []));
      expect(JSON.stringify(worldsAt(worlds[2], cx, cy).seat?.spots ?? [])).toBe(spots);
    }
    const k = worlds[0];
    expect(k.faults.list()).toEqual([]);
    const road = k.palette.p ? 'p' : 'g';
    const bridgeCode = defaultCodes(k.palette, road).bridge;
    const river = (x: number, y: number) => {
      const h = k.hydroInfoAt(x, y);
      return !!h && (h.kind === 'river' || h.kind === 'delta' || h.kind === 'spring');
    };
    let walk = 0, faced = 0, spotCount = 0, crossed = 0, joins = 0, banked = 0;
    const kinds = new Set<string>();
    for (const [cx, cy] of places) {
      const ch = worldsAt(k, cx, cy);
      expect(readPlanNets(ch.plan?.nets)?.banks?.length, `${cx},${cy}`).toBe(1);
      const seat = ch.seat;
      // The towpath has no level of its own; a deck (the ramps of a high bridge over a canal, T741) has none either, and is no towpath.
      const unpinned = [...(seat?.held ?? [])].filter((i) => seat!.pins[i] === undefined && !hasWork(seat!.works, i));
      for (const i of unpinned) {
        walk++;
        const c = i % S, r = (i - c) / S, x = cx * S + c, y = cy * S + r;
        // The towpath: on the land beside a river, within two tiles of it (a king's move), never under a lot, written as a path.
        expect(k.palette[ch.tiles[i]]?.layer, `${cx},${cy} ${i}`).not.toBe('liquid');
        let near = false;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (river(x + dx, y + dy)) near = true;
        expect(near, `${cx},${cy} ${i}`).toBe(true);
        expect(ch.lots.some((l) => c >= l.x0 && c <= l.x1 && r >= l.y0 && r <= l.y1)).toBe(false);
        expect(ch.tiles[i]).toBe(road);
      }
      // On the east and south borders, a tile of the towpath faces one of the place across.
      for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
        const there = k.chunks.get(`${cx + dx},${cy + dy}`) as Chunk | undefined;
        if (!there?.seat && !seat) continue;
        for (let t = 1; t < S - 1; t++) {
          const i = dx ? t * S + S - 1 : (S - 1) * S + t, j = dx ? t * S : t;
          const a = !!seat?.held.has(i) && seat.pins[i] === undefined && !hasWork(seat.works, i), b = !!there?.seat?.held.has(j) && there.seat.pins[j] === undefined && !hasWork(there.seat.works, j);
          if (!a && !b) continue;
          if (!there) continue;
          faced++;
          expect(a, `${cx},${cy} → ${cx + dx},${cy + dy} casella ${t}`).toBe(b);
        }
      }
      for (const s of seat?.spots ?? []) {
        spotCount++;
        kinds.add(s.spot);
        expect(unpinned).toContain(s.i);
        expect(river(cx * S + (s.water % S), cy * S + Math.floor(s.water / S))).toBe(true);
      }
      // The things on the spots of the bank are in the plan with the others (T761), on a spot of the bank, leaning towards its water, and
      // no spot of a sidewalk on its tile or beside it.
      const planned = ch.plan?.spots ?? [];
      for (const p of planned.filter((x) => x.name.startsWith('river.'))) {
        banked++;
        const b = (seat?.spots ?? []).find((x) => x.i === p.tile);
        expect(b, `${cx},${cy} ${p.tile}`).toBeDefined();
        expect(p.name).toBe(b!.name);
        expect(p.module).toBe('object.bitta');
        const [wx, wy] = [b!.water % S, Math.floor(b!.water / S)];
        expect(Math.hypot(p.x - (wx + 0.5), p.y - (wy + 0.5))).toBeLessThan(1);
        for (const q of planned) if (q !== p) expect(Math.abs((q.tile % S) - (p.tile % S)) + Math.abs(Math.floor(q.tile / S) - Math.floor(p.tile / S))).toBeGreaterThan(1);
      }
      // A river under a way is crossed on a bridge, at or over its water.
      for (const i of seat?.bridges ?? []) {
        const x = cx * S + (i % S), y = cy * S + Math.floor(i / S);
        expect(ch.tiles[i]).toBe(bridgeCode);
        const h = k.hydroInfoAt(x, y);
        if (h && h.kind !== 'dry') (crossed++, expect(Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL)).toBeGreaterThanOrEqual(h.level));
      }
      for (let i = 0; i < S * S; i++) if (seat?.held.has(i) && seat.pins[i] !== undefined && river(cx * S + (i % S), cy * S + Math.floor(i / S)) && !seat.closed.has(i)) expect(seat.bridges, `${cx},${cy} ${i}: la via sul fiume senza ponte`).toContain(i);
      // The canal at its intake: its water on the river's, at the river's surface.
      const g = signedSeat(k, cx, cy)?.layers.ground;
      const names = signedSeat(k, cx, cy)?.nets ?? [];
      for (let i = 0; g && i < S * S; i++) {
        if (!g.net[i] || names[g.net[i] - 1] !== 'net.canale' || STRIPS[g.strip[i] - 1] !== 'channel' || WORKS[g.work[i]] !== 'level') continue;
        const h = k.hydroInfoAt(cx * S + (i % S), cy * S + Math.floor(i / S));
        if (!h || h.kind === 'dry' || k.palette[ch.draft[i]]?.layer !== 'liquid') continue;
        joins++;
        expect(g.level[i]).toBe(h.level);
      }
    }
    expect(walk).toBeGreaterThan(100);
    expect(faced).toBeGreaterThan(4);
    expect(spotCount).toBeGreaterThan(3);
    expect(kinds.size).toBeGreaterThan(1);
    expect(banked).toBeGreaterThan(0);
    expect(crossed).toBeGreaterThan(10);
    expect(joins).toBeGreaterThan(10);
    // A body walks every span of the highroad among the places laid, on its bridges.
    const nets = netsOf(k);
    const spans = nets.spansIn(Math.floor((tx - R) / 4) - 1, Math.floor((ty - R) / 4) - 1, Math.floor((tx + R) / 4), Math.floor((ty + R) / 4)).filter((s) => s.net === 'net.road');
    expect(unwalkedSpans(k, nets, spans, places).stopped).toEqual([]);
    // Every canal span built is level at the surface of the water it starts from, and meets it.
    for (const s of nets.spansIn(Math.floor((tx - R) / 4) - 1, Math.floor((ty - R) / 4) - 1, Math.floor((tx + R) / 4), Math.floor((ty + R) / 4)).filter((x) => x.net === 'net.canale' && x.made)) {
      const levels = new Set<number>();
      for (let q = 0; q + 1 < s.corners!.length; q++) {
        const [a, b] = [s.corners![q], s.corners![q + 1]];
        const border: Border = a[1] === b[1] ? { x: Math.min(a[0], b[0]), y: a[1], axis: 0 } : { x: a[0], y: Math.min(a[1], b[1]), axis: 1 };
        for (const v of nets.seatsOn(border).find((x) => x.net === 'net.canale')?.levels ?? []) levels.add(v);
      }
      expect(levels.size, s.id).toBe(1);
    }
  }, 900_000);

  it('ciò che è scritto vince: riaperto senza i suoi tipi di rete l’universo posa la stessa alzaia; un mondo senza fiumi non ne firma', async () => {
    const seed = 42;
    const { files, town } = await riverWorld(seed);
    const store = new MemoryChunks();
    const k = await boot(files, store);
    const places = orders(town[0] - 2, town[1] - 2, town[0] + 2, town[1] + 2, seed)[0];
    await planAll(k, places);
    const before = new Map(places.map(([cx, cy]) => [`${cx},${cy}`, placeText(k, cx, cy)]));
    expect(places.some(([cx, cy]) => [...(worldsAt(k, cx, cy).seat?.held ?? [])].some((i) => worldsAt(k, cx, cy).seat!.pins[i] === undefined))).toBe(true);
    const working = { ...k.repo.working };
    for (const p of Object.keys(working)) if (p.startsWith('modules/net.')) delete working[p];
    const again = await boot(working, store);
    expect(again.netsWorld()).toBe(false);
    await planAll(again, places);
    for (const [cx, cy] of places) {
      expect(placeDiff(before.get(`${cx},${cy}`)!, placeText(again, cx, cy)), `${cx},${cy} riaperto`).toBe('');
      expect(JSON.stringify(worldsAt(again, cx, cy).seat?.spots ?? [])).toBe(JSON.stringify(worldsAt(k, cx, cy).seat?.spots ?? []));
    }
    // A world born before the hydrography has no towpath: its rivers are its generator's.
    const dry = await boot({ ...withNets(wateredFiles('hills', seed, undefined, false), ['net.road']), ...mod('net.alzaia', "l'alzaia", bank({ along: 'all' })) });
    await planAll(dry, [[town[0], town[1]]]);
    expect(readPlanNets(worldsAt(dry, town[0], town[1]).plan?.nets)?.banks).toBeUndefined();
  }, 600_000);
});

function worldsAt(k: Kernel, cx: number, cy: number): Chunk {
  return k.chunks.get(`${cx},${cy}`) as Chunk;
}
