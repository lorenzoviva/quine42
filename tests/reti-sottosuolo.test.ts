// The networks under the ground of the world (T613, U3 of docs/design/sottosuolo-a-blocchi.md § 7; the author's D2 A to T598; ADR-0316): the
// lines of the metro and the backbones of the sewers drawn by the kernel on the scale of the world (`undernet.ts`), the piece every complex
// receives turned as its form looks, the seams where its piece says, the rule by network (a seam the next block feeds is reached as the street
// is: the program grows the network from it, the proof and the world's cellar rule start from it), the piece in the model's id, the shortfalls
// where a network renounces. Offline: no model is called.

import { afterEach, describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { buildComplex, complexBaseId, complexModelId, complexModules, moduleFiles, runMassing, complexSet, stitch, fabricSources, wantedBay, weave, type ComplexModule, type ComplexMassing } from '../src/kernel/complex';
import { UNDER_BASE, UNDER_INPUT, preparedUnder, programLetters, readUnder } from '../src/kernel/complexunder';
import { cellMasks } from '../src/kernel/brickfabric';
import { Forms, InlineRunner, formKey, groundOfForm } from '../src/kernel/forms';
import { PIECE_MARK, UNDER_NET, UNDER_NET_TASK, lineAt, localSide, pieceCode, readPieceCode, underPiece, type UnderPiece } from '../src/kernel/undernet';
import { underLotXml, underBlockXml } from '../tools/bricks/undermassing';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import type { PlanContext } from '../src/kernel/agents/cartography';
import type { Fabric } from '../src/kernel/bricks';
import type { FileMap } from '../src/kernel/types';

const files = bundledFiles;
const mod: ComplexModule = complexModules(files).find((m) => m.setting === 'neapolis')!;
const mf = moduleFiles(files, mod.dir);

/** The surface of a seed as `buildComplex` weaves it before its underground. */
function surface(massing: string, seed: number): { m: ComplexMassing; f: Fabric } {
  const spec = mod.massings.find((x) => x.name === massing)!;
  const { massing: m, buildings } = runMassing(mod, spec, mf[mod.dir + spec.program], seed);
  const set = complexSet(mod, mf);
  const masks = cellMasks(set, { X: m.X, Y: m.Y, Z: m.Z, letter: m.letter, building: m.building, shops: (b) => buildings[b]?.typology.ground === 'shops' });
  const w = weave(set, masks, m.X, m.Y, m.Z, seed);
  const f: Fabric = { set, X: m.X, Y: m.Y, Z: m.Z, at: w.at! };
  stitch(f, masks, fabricSources(f, m), (p, i) => wantedBay(m)(p, i, m.X, m.Y));
  return { m, f };
}

describe('le linee del mondo e il pezzo di ogni blocco (T613)', () => {
  it('una linea ogni tanti luoghi, la prima dal seme: le dorsali ogni due, la metropolitana ogni quattro', () => {
    for (const net of ['sewer', 'metro'] as const)
      for (const axis of [0, 1] as const) {
        const on = Array.from({ length: 40 }, (_, k) => lineAt(7, net, axis, k - 20));
        expect(on.filter(Boolean)).toHaveLength(40 / UNDER_NET[net]);
        // Periodic: one every UNDER_NET[net], and the same for every kernel.
        const first = on.indexOf(true);
        for (let k = 0; k < 40; k++) expect(on[k]).toBe((k - first) % UNDER_NET[net] === 0);
        expect(Array.from({ length: 40 }, (_, k) => lineAt(7, net, axis, k - 20))).toEqual(on);
      }
    // Other seeds, other first lines; nothing out of a whole number.
    const firsts = new Set(Array.from({ length: 12 }, (_, s) => Array.from({ length: 4 }, (_, k) => lineAt(s, 'metro', 0, k)).indexOf(true)));
    expect(firsts.size).toBeGreaterThan(1);
    expect(lineAt(1, 'sewer', 0, NaN)).toBe(false);
    expect(lineAt(1, 'sewer', 0, 1.5)).toBe(false);
  });

  it('il pezzo: un blocco di 2 × 2 ha sempre le quattro cuciture delle fogne; un lotto quelle delle dorsali che lo attraversano; la metropolitana solo sotto un blocco', () => {
    let lots = 0, lotsNone = 0, blocksMetro = 0, crossing = 0;
    for (let x = -8; x < 8; x++)
      for (let y = -8; y < 8; y++) {
        const block = underPiece(3, { x, y }, 'block', 0);
        expect(block.sewer).toEqual([0, 1, 2, 3]);
        if (block.metro !== undefined) blocksMetro++;
        if (block.renounced?.includes('metro-crossing')) crossing++;
        const lot = underPiece(3, { x, y, side: 1 }, 'lot', 0);
        expect(lot.metro).toBeUndefined();
        // A backbone through its row leaves it east and west, through its column north and south.
        expect(lot.sewer).toEqual([...(lineAt(3, 'sewer', 1, x) ? [1, 3] : []), ...(lineAt(3, 'sewer', 0, y) ? [0, 2] : [])].sort());
        lots++;
        if (!lot.sewer.length) lotsNone++;
      }
    // A quarter of the lots no backbone reaches; half of the blocks have the metro along a row, half along a column, a quarter both.
    expect(lotsNone / lots).toBeCloseTo(0.25, 1);
    expect(blocksMetro / lots).toBeCloseTo(0.75, 1);
    expect(crossing / lots).toBeCloseTo(0.25, 1);
    // Two blocks side by side on the same rows have the same line along them: the world's, not the block's.
    for (let x = -4; x < 4; x++) expect(underPiece(9, { x, y: 2 }, 'block', 0).metro === 0 || underPiece(9, { x, y: 2 }, 'block', 0).renounced !== undefined).toBe(lineAt(9, 'metro', 0, 2) || lineAt(9, 'metro', 0, 3));
  });

  it('girato come la forma: il lato del mondo nel verso del complesso, la linea lungo l’altro asse dopo un quarto di giro', () => {
    for (const yaw of [0, Math.PI / 2, -Math.PI / 2, Math.PI, -Math.PI]) {
      const sides = [0, 1, 2, 3].map((d) => localSide(d, yaw));
      expect([...sides].sort()).toEqual([0, 1, 2, 3]);
      // Opposite sides stay opposite.
      for (let d = 0; d < 4; d++) expect(localSide((d + 2) % 4, yaw)).toBe((sides[d] + 2) % 4);
    }
    expect([0, 1, 2, 3].map((d) => localSide(d, 0))).toEqual([0, 1, 2, 3]);
    const at = { x: 0, y: 0 };
    let seed = 0;
    while (underPiece(seed, at, 'block', 0).metro === undefined || underPiece(seed, at, 'block', 0).renounced) seed++;
    const straight = underPiece(seed, at, 'block', 0), turned = underPiece(seed, at, 'block', Math.PI / 2), back = underPiece(seed, at, 'block', Math.PI);
    expect(turned.metro).toBe(1 - straight.metro!);
    expect(back.metro).toBe(straight.metro);
    expect(localSide(0, NaN)).toBe(0);
  });

  it('il codice del pezzo nell’id del modello: si legge com’era scritto, e ciò che non è un codice non è un pezzo', () => {
    const pieces: UnderPiece[] = [
      { sewer: [] },
      { sewer: [0, 2] },
      { sewer: [0, 1, 2, 3], metro: 1 },
      { sewer: [0, 1, 2, 3], metro: 0, renounced: ['metro-crossing'] },
      { sewer: [1, 3], metro: 1, fed: { sewer: [3], metro: [{ side: 1, at: 7 }, { side: 3 }] } },
    ];
    for (const p of pieces) expect(readPieceCode(pieceCode(p))).toEqual(p);
    for (const bad of ['', 'x', 's1', 's1m2', 'sgm0', 's1m0f1.9', `s1m0${'.1'.repeat(9)}`, 's1m0r r']) expect(readPieceCode(bad)).toBeUndefined();
    const id = complexModelId('neapolis', 'block', undefined, pieces[2]);
    expect(id).toBe(`complex-neapolis-block${PIECE_MARK}${pieceCode(pieces[2])}`);
    expect(complexBaseId(id)).toBe('complex-neapolis-block');
    expect(complexBaseId(complexModelId('neapolis', 'block', 'centro', pieces[1]))).toBe('complex-neapolis-block.centro');
    expect(complexBaseId('torre')).toBe('torre');
  });
});

describe('la griglia del sottosuolo dal pezzo (T613)', () => {
  const lot = surface('lot', 5);
  const letters = programLetters(underLotXml());

  it('il programma dice le lettere del mondo; uno di prima no, e la sua griglia resta quella di prima', () => {
    for (const ch of [UNDER_INPUT.metroAlong, UNDER_INPUT.metroAcross, UNDER_INPUT.sewerFed, UNDER_INPUT.metroFed]) {
      expect(letters.has(ch)).toBe(true);
      expect(programLetters(underBlockXml()).has(ch)).toBe(true);
    }
    const old = new Set('EwabcdefLlTtYyBNFWsZIPpXkKGMQqCADHJOR');
    const before = preparedUnder(lot.m, lot.f, { sewer: [0, 2], fed: { sewer: [0] } }, old);
    expect(before.grid.alphabet).not.toContain(UNDER_INPUT.sewerFed);
    expect(before.seams.every((s) => !s.fed)).toBe(true);
  });

  it('un lotto: la fogna sotto il vicolo da cucitura a cucitura, nessuna dove nessuna dorsale arriva', () => {
    const { m, f } = lot;
    const at = (g: ReturnType<typeof preparedUnder>['grid'], x: number, y: number, z: number) => g.alphabet[g.cells[x + y * g.X + z * g.X * g.Y]];
    const we = preparedUnder(m, f, { sewer: [0, 2] }, letters);
    expect(we.seams.map((s) => [s.side, ...s.at])).toEqual([[0, 6, 3, 1], [2, 0, 3, 1]]);
    // The lane from the west seam up to the first side, along it, down to the east seam.
    for (const [x, y] of [[0, 3], [0, 0], [3, 0], [6, 0], [6, 3]]) expect(at(we.grid, x, y, 1)).toBe(UNDER_INPUT.sewer);
    expect(at(we.grid, 0, 5, 1)).not.toBe(UNDER_INPUT.sewer);
    const ns = preparedUnder(m, f, { sewer: [1, 3] }, letters);
    expect(ns.seams.map((s) => [s.side, ...s.at])).toEqual([[1, 3, 6, 1], [3, 3, 0, 1]]);
    for (const [x, y] of [[3, 0], [0, 0], [0, 6], [3, 6]]) expect(at(ns.grid, x, y, 1)).toBe(UNDER_INPUT.sewer);
    const none = preparedUnder(m, f, { sewer: [] }, letters);
    expect(none.sewers).toBe(false);
    expect(none.seams).toEqual([]);
    // As before the world's networks: the lane of the first side.
    const before = preparedUnder(m, f, undefined, letters);
    for (let x = 0; x < 7; x++) expect(at(before.grid, x, 0, 1)).toBe(UNDER_INPUT.sewer);
    expect(before.seams).toEqual([]);
    // The seams the world said are the network's only ones: never a corner of the lane where it touches the edge.
    const um = readUnder(underLotXml(), we, m, 5);
    if (um.nets.sewer) expect(um.exits.filter((e) => e.net === 'sewer').map((e) => e.side).sort()).toEqual([0, 2]);
  });

  it('un blocco: le cuciture solo sui lati delle dorsali, la linea della metropolitana lungo il suo asse', () => {
    const { m, f } = surface('block', 1);
    const bl = programLetters(underBlockXml());
    const at = (g: ReturnType<typeof preparedUnder>['grid'], x: number, y: number, z: number) => g.alphabet[g.cells[x + y * g.X + z * g.X * g.Y]];
    const east = preparedUnder(m, f, { sewer: [0] }, bl);
    expect(east.seams.map((s) => [s.side, ...s.at])).toEqual([[0, 14, 7, 1]]);
    expect(at(east.grid, 0, 7, 1)).not.toBe(UNDER_INPUT.sewer);
    expect(east.metro).toBeUndefined();
    const along = preparedUnder(m, f, { sewer: [0, 1, 2, 3], metro: 1 }, bl);
    expect(along.metro).toBe(true);
    expect(at(along.grid, 4, 4, 0)).toBe(UNDER_INPUT.metroAcross);
    // The program lays the station along the axis the world said, the line to both ends of the block.
    const um = readUnder(underBlockXml(), along, m, 1);
    expect(um.nets.metro).toBe(true);
    expect(um.exits.filter((e) => e.net === 'metro').map((e) => e.side).sort()).toEqual([1, 3]);
    const fed = preparedUnder(m, f, { sewer: [0, 1, 2, 3], metro: 1, fed: { metro: [{ side: 1, at: 3 }] } }, bl);
    expect(at(fed.grid, 3, 14, 0)).toBe(UNDER_INPUT.metroFed);
    expect(fed.seams.find((s) => s.net === 'metro')).toMatchObject({ side: 1, at: [3, 14, 0], fed: true });
  }, 60_000);
});

describe('la regola per rete: una cucitura che il blocco accanto raggiunge (T613)', () => {
  it('la fogna di un lotto senza scala sua si scava dalla cucitura, il cammino e la regola delle cantine partono da lì; senza, non c’è', () => {
    // Seed 1 of the lot finds no service stair of its own (T635: fed or not, the same stairs): with the seam east fed, the sewer is the next block's.
    const fed = buildComplex(mod, mf, 'lot', 1, { net: { sewer: [0, 2], fed: { sewer: [0] } } });
    const u = fed.info.under!;
    expect(u).toBeDefined();
    expect(u.nets.sewer).toBe(true);
    expect(u.stairs.filter((st) => st.kind === 'service')).toEqual([]);
    expect(u.edges?.find((e) => e.side === 0)).toMatchObject({ net: 'sewer', fed: true });
    expect(u.fed!.length).toBeGreaterThan(0);
    expect(fed.info.proof.under).toMatchObject({ cellar: true, missing: [] });
    // The world's cellar rule as the forms apply it: with the seam's floors it holds, without them nobody would come down.
    expect(groundOfForm(fed.grid, fed.palette, 16, UNDER_BASE, u.fed).hole).toBeDefined();
    expect(groundOfForm(fed.grid, fed.palette, 16, UNDER_BASE).hole).toBeUndefined();
    // Without the seam fed, the same lot digs nothing of the sewer and says the network renounced.
    const alone = buildComplex(mod, mf, 'lot', 1, { net: { sewer: [0, 2] } });
    expect(alone.info.under?.nets.sewer ?? false).toBe(alone.info.under?.stairs.some((s) => s.kind === 'service') ?? false);
    const none = buildComplex(mod, mf, 'lot', 2, { net: { sewer: [0, 2] } });
    expect(none.info.renounced).toEqual(['sewer']);
    // What no backbone reaches is not offered, so it is not a shortfall.
    expect(buildComplex(mod, mf, 'lot', 2, { net: { sewer: [] } }).info.renounced).toBeUndefined();
    // Two lines crossing a block: the piece took one, the other is said.
    expect(buildComplex(mod, mf, 'lot', 2, { net: { sewer: [], renounced: ['metro-crossing'] } }).info.renounced).toEqual(['metro-crossing']);
  }, 120_000);
});

describe('nelle forme e nel mondo (T613)', () => {
  it('l’id col pezzo è un complesso: la sua massa, il pezzo nella richiesta e nella chiave, l’interno del complesso senza pezzo', () => {
    const forms = new Forms(new InlineRunner());
    forms.load(files);
    const piece: UnderPiece = { sewer: [0, 2] };
    const id = complexModelId('neapolis', 'lot', undefined, piece);
    expect(forms.complexOf(id)?.massing.name).toBe('lot');
    expect(forms.info(id)).toEqual(forms.info('complex-neapolis-lot'));
    const q = forms.request(id, 1, undefined, { bare: true })!;
    expect(q.complex?.net).toEqual(piece);
    const plain = forms.request('complex-neapolis-lot', 1, undefined, { bare: true })!;
    expect(plain.complex?.net).toBeUndefined();
    expect(formKey(q)).not.toBe(formKey(plain));
    expect(forms.hashOf(id)).not.toBe(forms.hashOf('complex-neapolis-lot'));
    // A code that is not one is no model.
    expect(forms.info(`complex-neapolis-lot${PIECE_MARK}zz`)).toBeUndefined();
    expect(forms.info(`torre${PIECE_MARK}s5m-`)).toBeUndefined();
  });

  const chance = Kernel.COMPLEX_CHANCE, blocks = Kernel.COMPLEX_BLOCKS;
  afterEach(() => {
    Kernel.COMPLEX_CHANCE = chance;
    Kernel.COMPLEX_BLOCKS = blocks;
  });

  it('un complesso di neapolis indossa il modello col pezzo del suo blocco; dove la rete rinuncia, una mancanza', async () => {
    Kernel.COMPLEX_CHANCE = 1;
    Kernel.COMPLEX_BLOCKS = 0;
    const at = { x: 20, y: 24 };
    const key = `${at.x},${at.y}`;
    const k = await Kernel.boot({ files: neapolis(), store: memoryStore(), ai: new Villages(new Set([key])), chunks: new MemoryChunks() });
    expect(k.complexModule()?.setting).toBe('neapolis');
    expect(await k.planAhead(at.x, at.y)).toBe('nuovo');
    const ch = k.chunks.get(key)!;
    const s = ch.plan!.structures![0];
    const sid = k.ecs.query('structure', 'form').find((id) => k.ecs.get(id, 'chunk').key === key)!;
    const fc = k.ecs.get(sid, 'form');
    const massing = mod.massings.find((m) => m.name === s.complex)!;
    const piece = underPiece(k.config.seed, { x: at.x, y: at.y, side: 1, lot: 14 }, massing.ground, fc.yaw ?? 0);
    expect(fc.model).toBe(complexModelId('neapolis', massing.name, s.quarter, piece));
    expect(complexBaseId(fc.model)).toBe(complexModelId('neapolis', massing.name, s.quarter));
    // The form woven with that piece: the seams of the sewers only where the piece says.
    const f = await k.forms.settled(fc.model, fc.seed);
    const info = f?.result?.complex;
    expect(info).toBeDefined();
    for (const e of info!.under?.edges ?? []) if (e.net === 'sewer') expect(piece.sewer).toContain(e.side);
    // What the piece offered and the complex did not dig is the world's shortfall of the networks.
    const noted = k.shortfalls.list().filter((x) => x.task === UNDER_NET_TASK);
    expect(noted.length).toBe((info!.renounced?.length ?? 0) + (info!.underProblem ? 1 : 0));
  }, 120_000);
});

class Villages extends MockAiModels {
  constructor(private at: Set<string>) {
    super();
    this.corruptRate = 0;
  }
  async text(call: TextCall): Promise<string> {
    const out = await super.text(call);
    const d = call.data as PlanContext | undefined;
    if (call.task !== 'chunk.plan' || !d || !this.at.has(`${d.cx},${d.cy}`)) return out;
    return JSON.stringify({ ...JSON.parse(out), environment: 'village' });
  }
}

/** The seed's files as a world of neapolis that builds complexes. */
function neapolis(): FileMap {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  return { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, complexes: true, setting: 'neapolis', ai: { ...cfg.ai, maxModels: 0 } }, null, 2) + '\n' };
}
