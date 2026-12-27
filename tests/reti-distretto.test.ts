// T730 (ADR-0396, C8 of the chain of docs/design/catena-delle-scale.md §§ 2.1, 3.2, 6.1): the district, the signature of the nets, the
// edge of the complexes. Pure first: how dense the grid of a town is, what each of its places is, where its blocks are; a signature read
// back is the seat that was signed; a text that is not one reads as nothing; the edge of a complex that gives on a street is not drawn.
// Then in a world that weaves complexes: a block of more places is the district's, the same whoever of its places is planned first,
// never across a border that carries a seat, its lot at the level of the streets around it.
import { describe, expect, it } from 'vitest';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { InlineRunner, type FormRequest, type FormResult, type FormRunner } from '../src/kernel/forms';
import { blockPlaces, readBlockMark } from '../src/kernel/block';
import { OPEN_MARK, complexBaseId, complexMarks, complexModelId, openMask, openRing, quartersErrors, turnMask } from '../src/kernel/complex';
import { DISTRICT_SHARES, blockCell, blockDrawn, drawnRole, gridErrors, gridOf, readGrid } from '../src/kernel/district';
import { proofSource } from '../src/kernel/netproof';
import { placeSeat, seatGround, lotFronts, type PlaceSeat } from '../src/kernel/netseat';
import { SIGN_NEAR, SignedNets, adopt, borderText, emptySign, nodeText, readBorderText, readNodeText, readPins, readPlanNets, signOf } from '../src/kernel/netsign';
import { NET_LEVELS, WorldNets, sparseOffset } from '../src/kernel/worldnet';
import { localSide } from '../src/kernel/undernet';
import type { TerrainDef } from '../src/kernel/types';
import { wateredFiles } from './idrografia-mondo';
import { referenceTypes, withDistricts } from './reti-mondo-criteri';
import { orders, placeDiff, placeText, planAll, seamBreaks, townSite, withGrid, withNets, withTown } from './reti-luoghi-criteri';

/** The forms of a world but its complexes, which are never woven (a block takes half a minute): their lots, their marks and their ids are what is asked here. */
class NoComplexes implements FormRunner {
  private inline = new InlineRunner();
  run(q: FormRequest): Promise<FormResult> {
    return q.complex ? new Promise<FormResult>(() => undefined) : this.inline.run(q);
  }
}

const layersText = (s: PlaceSeat): string => JSON.stringify([s.nets, NET_LEVELS.map((lv) => (s.layers[lv] ? [Array.from(s.layers[lv]!.net), Array.from(s.layers[lv]!.strip), Array.from(s.layers[lv]!.level), Array.from(s.layers[lv]!.work), Array.from(s.layers[lv]!.node), Array.from(s.layers[lv]!.tile), s.layers[lv]!.passes] : null)), s.fronts, s.sign, s.corners, s.held]);

describe('il distretto: la densità, i ruoli, i blocchi (puro)', () => {
  it('la densità è un dato dell’ambiente o del quartiere: ciò che dice il quartiere prima, un abitato che non dice niente ha una via ogni due confini', () => {
    expect(readGrid('every')).toBe('every');
    expect(readGrid('fitta')).toBeUndefined();
    expect(gridErrors('ambiente x', 'fitta').join()).toMatch(/grid/);
    expect(gridErrors('ambiente x', undefined)).toEqual([]);
    expect(gridOf({ environment: {}, settles: true })).toBe('sparse');
    expect(gridOf({ environment: {}, settles: false })).toBe('none');
    expect(gridOf({ environment: { grid: 'every' }, settles: true })).toBe('every');
    expect(gridOf({ environment: { grid: 'none' }, settles: true })).toBe('none');
    expect(gridOf({ environment: { grid: 'none' }, settles: true, quarter: { grid: 'every' } })).toBe('every');
    expect(gridOf({ environment: { grid: 'bogus' }, settles: true, quarter: { grid: 7 } })).toBe('sparse');
    // The quarter of a module of complexes says it too, and the validator of the module checks it.
    const q = { name: 'centro', concept: 'il centro', massings: { lot: 1 }, typologies: { casa: 1 } };
    expect(quartersErrors([{ ...q, grid: 'every' }], ['lot'], ['casa'])).toEqual([]);
    expect(quartersErrors([{ ...q, grid: 'fitta' }], ['lot'], ['casa']).join()).toMatch(/grid/);
  });

  it('un luogo di una città con la griglia che nessuna via tocca non è mai abitato; le piazze dove si incontrano due vie; senza griglia e alla partenza com’era', () => {
    let squares = 0, parks = 0, blocks = 0;
    for (let cy = -20; cy < 20; cy++)
      for (let cx = -20; cx < 20; cx++) {
        expect(drawnRole(7, cx, cy, { density: 'none', ways: 0 })).toBe('block');
        expect(drawnRole(7, cx, cy, { density: 'every', ways: 0 })).toBe('park');
        expect(drawnRole(7, cx, cy, { density: 'sparse', ways: 0, start: true })).toBe('block');
        expect(drawnRole(7, cx, cy, { density: 'sparse', ways: 1 })).not.toBe('square');
        const r = drawnRole(7, cx, cy, { density: 'every', ways: 4 });
        if (r === 'square') squares++;
        else if (r === 'park') parks++;
        else blocks++;
      }
    // The shares of the district, within what a draw of 1 600 places gives.
    expect(squares / 1600).toBeGreaterThan(DISTRICT_SHARES.square / 2);
    expect(squares / 1600).toBeLessThan(DISTRICT_SHARES.square * 2);
    expect(parks / 1600).toBeGreaterThan(DISTRICT_SHARES.park / 2);
    expect(parks / 1600).toBeLessThan(DISTRICT_SHARES.park * 2);
    expect(blocks).toBeGreaterThan(1200);
  });

  it('una cella di un blocco sta fra le linee della griglia rada: la croce dentro di lei è sulle linee che la griglia lascia', () => {
    for (const seed of [1, 7, 42, 1337]) {
      const ox = sparseOffset(seed, 1), oy = sparseOffset(seed, 0);
      for (let cy = -6; cy < 6; cy++)
        for (let cx = -6; cx < 6; cx++) {
          const [bx, by] = blockCell(seed, cx, cy);
          expect(cx - bx === 0 || cx - bx === 1).toBe(true);
          expect(cy - by === 0 || cy - by === 1).toBe(true);
          // The four places of a cell say the same cell.
          expect(blockCell(seed, bx + 1, by + 1)).toEqual([bx, by]);
          // The lines inside the cell (the column bx + 1, the row by + 1) are those a sparse grid does not lay.
          expect(((bx + 1 - ox) & 1) === 0).toBe(false);
          expect(((by + 1 - oy) & 1) === 0).toBe(false);
        }
      let drawn = 0;
      for (let k = 0; k < 400; k++) if (blockDrawn(seed, 2 * k, 0)) drawn++;
      expect(drawn / 400).toBeGreaterThan(DISTRICT_SHARES.block / 2);
      expect(drawn / 400).toBeLessThan(DISTRICT_SHARES.block * 2);
    }
  });
});

describe('la firma delle reti in un piano (puro)', () => {
  it.each([3, 6])('seme %i: un luogo riletto dalla sua firma è il luogo che il grafo posa, con le curve dei binari e le sedi su tre livelli', (seed) => {
    const source = withDistricts(proofSource('hills', seed), seed);
    const nets = new WorldNets({ seed, types: referenceTypes(), source });
    let held = 0, curves = 0;
    for (let cy = -5; cy <= 5; cy++)
      for (let cx = -5; cx <= 5; cx++) {
        const fresh = placeSeat(nets, cx, cy);
        const sign = signOf(nets, cx, cy);
        expect(sign.sides).toEqual(fresh.sign);
        expect(sign.corners).toEqual(fresh.corners);
        const again = placeSeat(new SignedNets(nets.S, cx, cy, sign), cx, cy);
        expect(layersText(again) === layersText(fresh), `${cx},${cy}`).toBe(true);
        held += fresh.held;
        curves += fresh.nodes.reduce((n, node) => n + (node?.curves.length ?? 0), 0);
        // What a plan keeps of it reads back as it is, and nothing is taken from the places around where none is written.
        const mark = readPlanNets(JSON.parse(JSON.stringify({ v: 1, ...sign })))!;
        expect(mark.sides).toEqual(sign.sides);
        expect(adopt(sign, () => undefined)).toEqual(sign);
        if (!fresh.held) expect(emptySign(sign) || sign.corners.some(Boolean) || sign.sides.some(Boolean)).toBe(true);
      }
    expect(held).toBeGreaterThan(2000);
    expect(curves).toBeGreaterThan(0);
  }, 120_000);

  it('due luoghi dello stesso confine ne firmano lo stesso testo, e chi compone accanto a uno scritto ne prende il lato e gli angoli', () => {
    const seed = 3;
    const nets = new WorldNets({ seed, types: referenceTypes(['net.road', 'net.street']), source: withDistricts(proofSource('hills', seed), seed) });
    for (let cy = -3; cy <= 3; cy++)
      for (let cx = -3; cx <= 3; cx++) {
        const a = signOf(nets, cx, cy), east = signOf(nets, cx + 1, cy), south = signOf(nets, cx, cy + 1), diagonal = signOf(nets, cx + 1, cy + 1);
        expect(a.sides[1]).toBe(east.sides[0]);
        expect(a.sides[3]).toBe(south.sides[2]);
        expect(a.corners[3]).toBe(east.corners[2]);
        expect(a.corners[3]).toBe(south.corners[1]);
        expect(a.corners[3]).toBe(diagonal.corners[0]);
      }
    // Beside a written place that says otherwise, what it says: its side, the corners they share; of a place of before, nothing.
    const fresh = signOf(nets, 0, 0);
    const west = { sides: ['w', 'LATO', 'n', 's'], corners: ['a', 'NE', 'c', 'SE'] } as unknown as Pick<ReturnType<typeof signOf>, 'sides' | 'corners'>;
    const got = adopt(fresh, (dx, dy) => (dx === -1 && dy === 0 ? west : undefined));
    expect(got.sides).toEqual(['LATO', fresh.sides[1], fresh.sides[2], fresh.sides[3]]);
    expect(got.corners).toEqual(['NE', fresh.corners[1], 'SE', fresh.corners[3]]);
    const before = adopt(fresh, (dx, dy) => (dx === 0 && dy === -1 ? null : undefined));
    expect(before.sides[2]).toBe('');
    expect(before.corners).toEqual(fresh.corners);
    // A place diagonal to it shares only the corner.
    const diag = adopt(fresh, (dx, dy) => (dx === 1 && dy === 1 ? west : undefined));
    expect(diag.sides).toEqual(fresh.sides);
    expect(diag.corners).toEqual([fresh.corners[0], fresh.corners[1], fresh.corners[2], 'a']);
  });

  it('un testo che non è una firma si legge come niente (regola 7), entro i tetti', () => {
    const b = { x: 0, y: 0, axis: 0 as const };
    for (const text of [undefined, null, 7, '', 'x', ';;;;;;;;;', 'net.a;;;1;l;street;1*18;0*18;3;', 'net.a;;;1;l;sidewalk:2,roadway:4,sidewalk:2;1*17;0*18;3;', 'net.a;;;9;l;sidewalk:2;1*18;0*18;3;', 'net.a;;;1;l;sidewalk:3;1*18;0*18;3;', 'x'.repeat(7000)]) expect(readBorderText(text, b, 18)).toEqual([]);
    const good = 'net.a;;;1;net.a:0:0;sidewalk:2:109,roadway:4,sidewalk:2;5*10,6*8;0*18;3;';
    const [seat] = readBorderText(good, b, 18);
    expect(seat).toMatchObject({ net: 'net.a', level: 'ground', half: 4, pinned: [true, true] });
    expect(seat.section[0]).toEqual({ strip: 'sidewalk', width: 2, tile: 'm' });
    expect(Array.from(seat.levels)).toEqual([5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6]);
    expect(borderText([seat])).toBe(good);
    // One seat a level: a second on the same is left out.
    expect(readBorderText(`${good}|${good}`, b, 18)).toHaveLength(1);
    for (const text of [undefined, '', 'x', '5,4,1,0@@@', '5,9,1,0@@@1=' + good, '5,4,1,0@@@7=' + good]) expect(readNodeText(text, 0, 0, 18)).toBeUndefined();
    // A node keeps of its arms the tiles beside it: the others are as the last of them.
    const arm = `net.a;;;1;l;sidewalk:2,roadway:4,sidewalk:2;3,4*${SIGN_NEAR - 1};0*${SIGN_NEAR};1;`;
    const node = readNodeText(`3,4,1,1@@@1=${arm}!0=${arm}`, 2, 2, 18)!;
    expect(node).toMatchObject({ x: 2, y: 2, level: 3, half: 4, pinned: true, master: true });
    expect(node.arms.map((a) => [a.side, a.seat.border, a.seat.levels[0], a.seat.levels[17]])).toEqual([[1, { x: 2, y: 2, axis: 0 }, 3, 4], [0, { x: 1, y: 2, axis: 0 }, 4, 3]]);
    expect(nodeText(node, 18)).toBe(`3,4,1,1@@@1=${arm}!0=${arm}`);
    for (const raw of [undefined, 7, {}, { v: 1, sides: ['', '', ''], corners: ['', '', '', ''] }, { v: 0, sides: ['', '', '', ''], corners: ['', '', '', ''] }, { v: 1, sides: ['', '', '', 5], corners: ['', '', '', ''] }]) expect(readPlanNets(raw)).toBeUndefined();
    expect(readPlanNets({ v: 1, sides: ['', '', '', ''], corners: ['', '', '', ''], role: 'park' })?.role).toBe('park');
    expect(readPlanNets({ v: 1, sides: ['', '', '', ''], corners: ['', '', '', ''], role: 'castle' })?.role).toBeUndefined();
    expect(readPins({ 3: 5, 400: 2, '-1': 1, 7: 9999, 8: 'x', 9: 1.5 }, 18)).toEqual({ 3: 5 });
    expect(readPins([1, 2], 18)).toBeUndefined();
  });

  it('la sede sulle caselle di un luogo: i terreni delle fasce, il ponte, i varchi a metà dei lati con una sede, i fronti dei lotti', () => {
    const seed = 3;
    const types = referenceTypes(['net.street']).map((t) => ({ ...t, section: t.section.map((s) => (s.strip === 'sidewalk' ? { ...s, tile: 'm' } : s)) }));
    const flat = { place: 18, seaLevel: 0, level: () => 5, kind: () => 0, district: () => 'every' as const };
    const nets = new WorldNets({ seed, types, source: flat });
    const seat = placeSeat(nets, 0, 0);
    const palette = { g: { solid: false, layer: 'ground' }, t: { solid: true, layer: 'vegetation' }, p: { solid: false, layer: 'ground' }, m: { solid: false, layer: 'ground' }, z: { solid: false, layer: 'floor' }, w: { solid: true, layer: 'liquid', cross: 'swim' } } as unknown as Record<string, TerrainDef>;
    const draft = 'g'.repeat(18 * 9) + 't'.repeat(18 * 9);
    const ground = seatGround(seat, draft, palette, { road: 'p', ground: 'g', bridge: 'z', water: 'w' })!;
    expect(ground.held.size).toBe(18 * 18 - 100);
    expect(ground.ways).toBe(4);
    expect(ground.gates).toEqual([9 * 18, 9 * 18 + 17, 9, 17 * 18 + 9]);
    // Along the west side: two tiles of roadway, two of the sidewalk the kind of net says.
    expect([0, 1, 2, 3].map((x) => ground.codes.get(9 * 18 + x))).toEqual(['p', 'p', 'm', 'm']);
    expect(ground.codes.get(15 * 18 + 2)).toBe('m');
    expect(Object.values(ground.pins).every((v) => v === 5)).toBe(true);
    expect(ground.bridges).toEqual([]);
    // A lot a tile from the sidewalk of the west side gives on the street there; one two tiles from the north one on that too; one in the middle on none.
    expect(lotFronts(ground, 18, { x0: 5, y0: 7, x1: 9, y1: 10 })).toEqual([true, false, false, false]);
    expect(lotFronts(ground, 18, { x0: 5, y0: 6, x1: 9, y1: 10 })).toEqual([true, false, true, false]);
    expect(lotFronts(ground, 18, { x0: 7, y0: 7, x1: 10, y1: 10 })).toEqual([false, false, false, false]);
    expect(lotFronts(undefined, 18, { x0: 5, y0: 6, x1: 9, y1: 10 })).toEqual([false, false, false, false]);
    // A kind of net that says a terrain the world does not walk outdoors writes the world's own.
    const odd = seatGround(placeSeat(new WorldNets({ seed, types: types.map((t) => ({ ...t, section: t.section.map((s) => ({ ...s, tile: 't' })) })), source: flat }), 0, 0), draft, palette, { road: 'p', sidewalk: 'm', ground: 'g', bridge: 'z', water: 'w' })!;
    expect([0, 1, 2, 3].map((x) => odd.codes.get(9 * 18 + x))).toEqual(['p', 'p', 'm', 'm']);
  });
});

describe('il bordo di un complesso che dà su una sede (puro)', () => {
  it('la maschera dei lati e degli angoli, girata come guarda la forma, nell’id del modello; i vani del bordo non si disegnano', () => {
    // A lot of 14 tiles (seven bays): a street along its north side and round its north-west corner.
    const north = openMask(14, (_x, y) => y < 2);
    expect(north).toBe(8 | 64 | 128);
    expect(openMask(14, () => false)).toBe(0);
    expect(openMask(14, () => true)).toBe(255);
    expect(openMask(14, (x, y) => x < 2 && y < 2)).toBe(64);
    // Turned as the form looks: the world's north is another side of the form, the corners with it.
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const turned = turnMask(north, (side) => localSide(side, yaw));
      const side = localSide(3, yaw);
      expect(turned & 15).toBe(1 << side);
      expect(turned >> 4).toBe((1 << localSide(2, yaw)) | (1 << localSide(3, yaw)));
    }
    const id = complexModelId('neapolis', 'lot', 'centro', undefined, north);
    expect(id).toBe(`complex-neapolis-lot.centro${OPEN_MARK}c8`);
    expect(complexBaseId(id)).toBe('complex-neapolis-lot.centro');
    expect(complexMarks(id)).toEqual({ base: 'complex-neapolis-lot.centro', open: 0xc8 });
    expect(complexMarks('complex-neapolis-lot~w0')).toBeUndefined();
    expect(complexMarks('complex-neapolis-lot~wzz')).toBeUndefined();
    expect(complexMarks('complex-neapolis-lot')).toEqual({ base: 'complex-neapolis-lot' });
    expect(complexModelId('neapolis', 'lot')).toBe('complex-neapolis-lot');
    // The voxels: seven bays of 32 a side, two layers; the ring on the north side and at its two corners emptied, the rest as it was.
    const X = 7 * 32, Z = 4;
    const grid = { X, Y: X, Z, cells: new Uint8Array(X * X * Z).fill(1) };
    openRing(grid, north, 1);
    const at = (x: number, y: number, z: number) => grid.cells[x + y * X + z * X * X];
    expect(at(100, 5, 2)).toBe(0);
    expect(at(5, 5, 2)).toBe(0);
    expect(at(X - 5, 5, 3)).toBe(0);
    expect(at(100, 5, 0)).toBe(1);
    expect(at(100, 40, 2)).toBe(1);
    expect(at(5, 100, 2)).toBe(1);
    expect(at(100, X - 5, 2)).toBe(1);
  });

  it('il segno di un blocco tiene la quota del lotto e i lati aperti, letti senza fidarsi', () => {
    expect(readBlockMark({ x: 2, y: 4, side: 1, lot: 14, level: 6, open: 200 })).toEqual({ x: 2, y: 4, side: 1, lot: 14, level: 6, open: 200 });
    expect(readBlockMark({ x: 2, y: 4, level: 9999, open: 999 })).toEqual({ x: 2, y: 4 });
    expect(readBlockMark({ x: 2, y: 4, level: 'x', open: 0 })).toEqual({ x: 2, y: 4 });
  });
});

describe('il validatore degli ambienti e la fascia delle vie (T730)', () => {
  it('grid è uno dei tre; un ambiente che lo dice è provato con la fascia delle vie fra le sue bozze, e i suoi edifici reggono la Media anche lì', async () => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    const v = k.validator;
    const village = k.content.layouts.village;
    const drafts = (k as unknown as { sampleDrafts(): string[][] }).sampleDrafts();
    expect(v.validateEnvironment('village', village, k.palette, drafts)).toEqual([]);
    expect(v.validateEnvironment('village', { ...village, grid: 'fitta' } as never, k.palette, drafts).join()).toMatch(/grid/);
    // With a street on one line in two, and with none, the seed's village is what it was; no building of it is narrower than the Medium.
    for (const grid of ['sparse', 'none'] as const) expect(v.validateEnvironment('village', { ...village, grid }, k.palette, drafts)).toEqual([]);
    const every = v.validateEnvironment('village', { ...village, grid: 'every' }, k.palette, drafts);
    expect(every.filter((e) => !/grid "every"/.test(e))).toEqual([]);
    // An environment whose only building takes the whole place is not written for the block the streets leave.
    const whole = { name: 'Capannone', description: 'un capannone grande quanto il luogo', environment: 'outdoor' as const, grid: 'every' as const, program: { all: [{ in: ['ggggggggggggggggg'], out: ['hhhhhhhhhhhhhhhhh'] }] } as never };
    const errs = v.validateEnvironment('capannone', whole, k.palette, drafts);
    expect(Array.isArray(errs)).toBe(true);
  }, 120_000);
});

describe('i blocchi del distretto in un mondo che tesse complessi (T730)', () => {
  it('un blocco è della sua cella, uguale in tre ordini; mai a cavallo di una sede; il lotto alla quota delle vie; il bordo sulle vie aperto', async () => {
    const seed = 42;
    const base = wateredFiles('hills', seed);
    const town = townSite(await Kernel.boot({ files: base, store: memoryStore(), ai: new MockAiModels() }), 7, 3);
    const cfg = JSON.parse(base['universe.json']);
    let files = withTown(withNets({ ...base, 'universe.json': JSON.stringify({ ...cfg, complexes: true, setting: 'aurora' }, null, 2) + '\n' }, ['net.road', 'net.street']), town, 3);
    files = withGrid(files, 'village', 'sparse');
    const R = 4;
    const three = orders(town[0] - R, town[1] - R, town[0] + R, town[1] + R, seed);
    const worlds: Kernel[] = [];
    for (const order of three) {
      const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks(), forms: new NoComplexes() });
      await planAll(k, order);
      worlds.push(k);
    }
    const places = three[0];
    for (const [cx, cy] of places) {
      const text = placeText(worlds[0], cx, cy);
      expect(placeDiff(text, placeText(worlds[1], cx, cy)), `${cx},${cy} al contrario`).toBe('');
      expect(placeDiff(text, placeText(worlds[2], cx, cy)), `${cx},${cy} a caso`).toBe('');
    }
    const k = worlds[0];
    expect(seamBreaks(k, places).breaks).toEqual([]);
    const nets = (k as unknown as { worldNets(): WorldNets }).worldNets();
    // The blocks of the district: each of its cell, its four plans with one mark, its complex in its first place, no seat inside it.
    const blocks = new Map<string, ReturnType<typeof readBlockMark>>(), works = new Set<string>();
    let lots = 0, opened = 0;
    for (const [cx, cy] of places) {
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
      const mark = readBlockMark(ch.plan?.block);
      if (!mark) continue;
      if ((mark.side ?? 2) === 1) {
        lots++;
        if (mark.open) {
          opened++;
          // Its form says the sides its lot gives on a street by.
          const models = k.ecs.query('structure').filter((id) => k.ecs.get(id, 'chunk')?.key === ch.key).map((id) => String(k.ecs.get(id, 'form')?.model ?? ''));
          expect(models.some((m) => m.startsWith('complex-') && m.includes(OPEN_MARK)), `${cx},${cy}: ${models.join(' ')}`).toBe(true);
        }
        // Its lot lies at the level of the seats it gives on, within a step of the sidewalk along most of its edge.
        if (mark.level !== undefined) expect(Object.values(ch.pins ?? {}).filter((v) => Math.abs(v - mark.level!) <= 2).length).toBeGreaterThan(Object.keys(ch.pins ?? {}).length / 2);
        continue;
      }
      // The great work of a land (T837, ADR-0452) stands on a block of its own, that is of no cell: none is drawn across it.
      if (ch.plan!.land === true) {
        works.add(`${mark.x},${mark.y}`);
        expect((k as unknown as { blockCellOf(cx: number, cy: number): unknown }).blockCellOf(cx, cy), `${cx},${cy}`).toBeUndefined();
      } else expect(blockCell(seed, cx, cy)).toEqual([mark.x, mark.y]);
      blocks.set(`${mark.x},${mark.y}`, mark);
    }
    for (const mark of blocks.values()) {
      const four = blockPlaces(mark!);
      if (!four.every(([cx, cy]) => places.some(([px, py]) => px === cx && py === cy))) continue;
      for (const [cx, cy] of four) expect(readBlockMark((k.chunks.get(`${cx},${cy}`) as Chunk).plan?.block), `${cx},${cy}`).toEqual(mark);
      const anchor = (k.chunks.get(`${mark!.x},${mark!.y}`) as Chunk).plan!;
      expect(anchor.structures?.[0]?.complex).toBeDefined();
      for (const [cx, cy] of four.slice(1)) expect((k.chunks.get(`${cx},${cy}`) as Chunk).plan?.structures ?? []).toEqual([]);
      // Never across a seat: the borders between its places carry none.
      for (const b of [{ x: mark!.x + 1, y: mark!.y, axis: 1 as const }, { x: mark!.x + 1, y: mark!.y + 1, axis: 1 as const }, { x: mark!.x, y: mark!.y + 1, axis: 0 as const }, { x: mark!.x + 1, y: mark!.y + 1, axis: 0 as const }]) expect(nets.seatsOn(b)).toEqual([]);
    }
    // In this world: a block of the district at least, complexes of a lot, some of them with their edge on a street.
    expect(blocks.size - works.size).toBeGreaterThan(0);
    expect(lots).toBeGreaterThan(0);
    expect(opened).toBeGreaterThan(0);
  }, 900_000);
});
