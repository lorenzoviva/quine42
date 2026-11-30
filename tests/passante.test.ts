// The underpass under the ring (T635, U3b of docs/design/sottosuolo-a-blocchi.md § 7; ADR-0319): the row of every line of the metro fixed for
// the line, the underpasses between two complexes side by side whose seams face (`underpassesBetween`), their form woven from the set of the
// underground (`buildUnderpass`), the seams the next block's own stairs reach (`edges[].own`), the seed's programs that choose the same stairs
// fed or not, and the world that knits them: the seams fed, the underpass standing, the walk from one form to the other under the ground.
// Offline: no model is called.

import { afterEach, describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { buildComplex, buildUnderpass, complexModules, moduleFiles, readUnderpassId, underpassMassing, underpassModelId, type ComplexModule } from '../src/kernel/complex';
import { UNDER_BASE, UNDER_INPUT, preparedUnder, programLetters } from '../src/kernel/complexunder';
import { Forms, InlineRunner, groundOfForm } from '../src/kernel/forms';
import { blockLot, type BlockMark } from '../src/kernel/block';
import { BAY_TILES, lineAt, lineBay, pieceCode, readPieceCode, underPiece, underpassesBetween } from '../src/kernel/undernet';
import { underBlockXml, underLotXml } from '../tools/bricks/undermassing';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import type { PlanContext } from '../src/kernel/agents/cartography';
import type { FileMap } from '../src/kernel/types';

const files = bundledFiles;
const mod: ComplexModule = complexModules(files).find((m) => m.setting === 'neapolis')!;
const mf = moduleFiles(files, mod.dir);
const S = 18;
const BLOCK: Pick<BlockMark, 'side' | 'lot'> = { side: 2, lot: 30 };
const LOT: Pick<BlockMark, 'side' | 'lot'> = { side: 1, lot: 14 };

describe('la riga di ogni linea e il passante fra due complessi (T635)', () => {
  it('la linea corre nel vano accanto al vicolo dalla parte del suo luogo: la stessa casella per i blocchi accostati lungo di lei', () => {
    // A block whose first row of places is the line's: the bay under the lane on top; whose last row is, the one under the lane at the bottom.
    expect(lineBay({ x: 0, y: 4, ...BLOCK }, 0, 4, S)).toBe(1);
    expect(lineBay({ x: 0, y: 3, ...BLOCK }, 0, 4, S)).toBe(13);
    expect(lineBay({ x: 0, y: 3, ...BLOCK }, 1, 1, S)).toBe(13);
    // Not crossed by the line, or a lot too small: none.
    expect(lineBay({ x: 0, y: 4, ...BLOCK }, 0, 7, S)).toBeUndefined();
    expect(lineBay({ x: 0, y: 4, ...BLOCK }, 0, NaN, S)).toBeUndefined();
    // Two blocks side by side along the line (the same rows of places): the same world tile.
    for (const y of [3, 4]) {
      const a = blockLot({ x: 0, y, ...BLOCK }, S), b = blockLot({ x: 2, y, ...BLOCK }, S);
      expect(a.y0 + lineBay({ x: 0, y, ...BLOCK }, 0, 4, S)! * BAY_TILES).toBe(b.y0 + lineBay({ x: 2, y, ...BLOCK }, 0, 4, S)! * BAY_TILES);
    }
  });

  it('il pezzo porta la riga nel verso della forma, e il codice la dice', () => {
    let seed = 1;
    const at = { x: 4, y: 2, ...BLOCK };
    while (underPiece(seed, at, 'block', 0, S).metro !== 0) seed++;
    const straight = underPiece(seed, at, 'block', 0, S), back = underPiece(seed, at, 'block', Math.PI, S), turned = underPiece(seed, at, 'block', Math.PI / 2, S);
    expect(straight.row).toBeDefined();
    // Turned half round, the row is counted from the other side; a quarter, along the other axis.
    expect(back.row).toBe(14 - straight.row!);
    expect(turned.metro).toBe(1);
    expect([straight.row, 14 - straight.row!]).toContain(turned.row);
    expect(readPieceCode(pieceCode(straight))).toEqual(straight);
    expect(pieceCode(straight)).toMatch(/m0@\d+/);
    // A row without the metro is no code; the piece without the world's size has none.
    expect(readPieceCode('s5m-@3')).toBeUndefined();
    expect(underPiece(seed, at, 'block', 0).row).toBeUndefined();
  });

  it('due lotti su una dorsale: il passante delle fogne al vano di mezzo, lungo l’anello; nessuno fra un lotto e un blocco, né fra due lontani', () => {
    const seed = 1337;
    const y = Array.from({ length: 4 }, (_, k) => k).find((k) => lineAt(seed, 'sewer', 0, k))!;
    const a = { mark: { x: 0, y, ...LOT }, ground: 'lot' as const }, b = { mark: { x: 1, y, ...LOT }, ground: 'lot' as const };
    const [u] = underpassesBetween(seed, a, b, S);
    expect(u).toMatchObject({ net: 'sewer', side: 0, bays: 2 });
    // The ring between the two lots (the lane of 2 tiles each side), the middle bay of the lot.
    expect(u.rect).toEqual({ x0: 16, x1: 19, y0: y * S + 2 + 6, y1: y * S + 2 + 7 });
    expect(underpassesBetween(seed, a, { mark: { x: 2, y, ...LOT }, ground: 'lot' }, S)).toEqual([]);
    expect(underpassesBetween(seed, a, { mark: { x: 1, y, ...BLOCK }, ground: 'block' }, S)).toEqual([]);
    // Without the set's sewers, nothing.
    expect(underpassesBetween(seed, a, b, S, { sewer: false, metro: true })).toEqual([]);
    // Two lots on a row no backbone crosses: across it (a column's backbone, if any), never along.
    const off = Array.from({ length: 4 }, (_, k) => k).find((k) => !lineAt(seed, 'sewer', 0, k))!;
    expect(underpassesBetween(seed, { mark: { x: 0, y: off, ...LOT }, ground: 'lot' }, { mark: { x: 1, y: off, ...LOT }, ground: 'lot' }, S)).toEqual([]);
  });

  it('due blocchi lungo una linea: il passante della metropolitana sulla riga della linea, tre vani', () => {
    const seed = 1337;
    // A row of places with a line of the metro, two blocks side by side along it, neither crossed by a line of the other axis.
    let found = false;
    for (let y = -8; y < 8 && !found; y++) {
      if (!lineAt(seed, 'metro', 0, y)) continue;
      for (let x = -8; x < 8 && !found; x += 2) {
        const a = { mark: { x, y, ...BLOCK }, ground: 'block' as const }, b = { mark: { x: x + 2, y, ...BLOCK }, ground: 'block' as const };
        const pa = underPiece(seed, a.mark, 'block', 0, S), pb = underPiece(seed, b.mark, 'block', 0, S);
        if (pa.metro !== 0 || pb.metro !== 0) continue;
        found = true;
        expect(pa.row).toBe(pb.row);
        const m = underpassesBetween(seed, a, b, S).find((u) => u.net === 'metro')!;
        expect(m).toMatchObject({ side: 0, bays: 3 });
        expect(m.rect.y0).toBe(blockLot(a.mark, S).y0 + pa.row! * BAY_TILES);
        // The sewers' too: a block of 2 × 2 has its four seams.
        expect(underpassesBetween(seed, a, b, S).some((u) => u.net === 'sewer')).toBe(true);
      }
    }
    expect(found).toBe(true);
  });
});

describe('la forma del passante e i programmi del seme (T635)', () => {
  it('il passante si tesse col set del sottosuolo: le due teste aperte e raggiunte, la regola delle cantine regge da lì', () => {
    for (const net of ['sewer', 'metro'] as const)
      for (const bays of [2, 3]) {
        const u = buildUnderpass(mod, mf, net, bays, 1);
        expect([u.grid.X, u.grid.Y, u.grid.Z]).toEqual([bays * 32, 32, UNDER_BASE + 2]);
        expect(u.info).toMatchObject({ net, length: bays });
        const xs = u.info.fed!.map(([x]) => x);
        expect(Math.min(...xs)).toBeLessThan(16);
        expect(Math.max(...xs)).toBeGreaterThan(bays * 32 - 16);
        expect(groundOfForm(u.grid, u.palette, 16, UNDER_BASE, u.info.fed).hole).toBeDefined();
      }
    const m = underpassMassing('sewer', 2);
    expect(m.letter(0, 0, 1)).toBe('W');
    expect(m.letter(0, 0, 0)).toBe('E');
    expect(m.exits.every((e) => e.fed)).toBe(true);
    // The id, read without trusting it; a module of the universe weaves it.
    expect(readUnderpassId(underpassModelId('neapolis', 'metro', 3))).toEqual({ setting: 'neapolis', net: 'metro', bays: 3 });
    expect(readUnderpassId('underpass-neapolis-gas-3')).toBeUndefined();
    expect(readUnderpassId('underpass-neapolis-sewer-99')).toBeUndefined();
    const forms = new Forms(new InlineRunner());
    forms.load(files);
    expect(forms.isUnderpass(underpassModelId('neapolis', 'sewer', 2))).toBe(true);
    expect(forms.request(underpassModelId('neapolis', 'sewer', 2), 1)?.complex?.underpass).toEqual({ net: 'sewer', bays: 2 });
    // Aurora's set digs no sewer: no underpass of it.
    expect(forms.info(underpassModelId('aurora', 'sewer', 2))).toBeUndefined();
  }, 60_000);

  it('il pavimento delle teste è quello della cucitura di un lotto: il corpo passa da una forma all’altra alla stessa altezza', () => {
    const u = buildUnderpass(mod, mf, 'sewer', 2, 1);
    const lot = buildComplex(mod, mf, 'lot', 5, { net: { sewer: [0, 2], fed: { sewer: [0] } } });
    const z = (fed: Array<[number, number, number]>) => [...new Set(fed.map((f) => f[2]))];
    expect(z(u.info.fed!)).toEqual(z(lot.info.under!.fed!));
  }, 120_000);

  it('alimentare una cucitura non cambia la scala di servizio che il lotto sceglie da solo: aggiunge, non toglie', () => {
    for (const seed of [4, 5, 6]) {
      const alone = buildComplex(mod, mf, 'lot', seed, { net: { sewer: [0, 2] } });
      const fed = buildComplex(mod, mf, 'lot', seed, { net: { sewer: [0, 2], fed: { sewer: [0] } } });
      const service = (r: typeof alone) => JSON.stringify((r.info.under?.stairs ?? []).filter((x) => x.kind === 'service'));
      expect(fed.info.seed).toBe(alone.info.seed);
      expect(service(fed)).toBe(service(alone));
      // What its own stairs reach alone they reach fed; the seam fed is said.
      const own = (r: typeof alone) => (r.info.under?.edges ?? []).filter((e) => e.own).map((e) => e.side).sort();
      expect(own(fed)).toEqual(expect.arrayContaining(own(alone)));
      expect(fed.info.under?.edges?.find((e) => e.side === 0)?.fed).toBe(true);
    }
  }, 180_000);

  it('la riga fissata dal mondo: i candidati della linea solo lì, la banchina accanto; un programma di prima ha la griglia di prima', () => {
    // Seed 1 of the block: its line on the row 13 the world fixed, from one end of the block to the other.
    const block = buildComplex(mod, mf, 'block', 1, { net: { sewer: [0, 1, 2, 3], metro: 0, row: 13 } });
    const metro = (block.info.under?.edges ?? []).filter((e) => e.net === 'metro');
    expect(metro.map((e) => e.side).sort()).toEqual([0, 2]);
    for (const e of metro) expect(e.at[1]).toBe(13);
    const letters = programLetters(underBlockXml());
    expect(letters.has(UNDER_INPUT.metroBeside)).toBe(true);
    expect(programLetters(underLotXml()).has(UNDER_INPUT.metroBeside)).toBe(true);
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

function neapolis(): FileMap {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  return { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, complexes: true, setting: 'neapolis', ai: { ...cfg.ai, maxModels: 0 } }, null, 2) + '\n' };
}

describe('nel mondo: il passante fra due lotti vicini, le cuciture alimentate, il cammino sotto terra (T635)', () => {
  const chance = Kernel.COMPLEX_CHANCE, blocks = Kernel.COMPLEX_BLOCKS;
  afterEach(() => {
    Kernel.COMPLEX_CHANCE = chance;
    Kernel.COMPLEX_BLOCKS = blocks;
  });

  it('due lotti su una dorsale: il mondo alimenta le cuciture che le scale dell’altro raggiungono, il passante sta, e il corpo passa da una forma all’altra', async () => {
    Kernel.COMPLEX_CHANCE = 1;
    Kernel.COMPLEX_BLOCKS = 0;
    // Two places of the seed's world (1337) side by side on a backbone of the sewers (the row 21), both villages: two lots of neapolis.
    const a = { x: 23, y: 21 }, b = { x: 24, y: 21 };
    const k = await Kernel.boot({ files: neapolis(), store: memoryStore(), ai: new Villages(new Set([`${a.x},${a.y}`, `${b.x},${b.y}`])), chunks: new MemoryChunks() });
    expect(lineAt(k.config.seed, 'sewer', 0, a.y)).toBe(true);
    await k.planAhead(a.x, a.y);
    await k.planAhead(b.x, b.y);
    const kk = k as unknown as { fedOf: Map<string, { sewer?: number[] }>; underpasses: Map<string, number>; rebuildSolids(): void };
    // The forms are woven, the world knits them, the fed ones are woven again: until nothing changes.
    for (let round = 0; round < 4; round++) {
      for (const id of [...k.ecs.query('form')]) {
        const fc = k.ecs.get(id, 'form');
        await k.forms.settled(fc.model, fc.seed);
      }
      await new Promise((r) => setTimeout(r, 10));
    }
    kk.rebuildSolids();
    const lots = k.ecs.query('structure', 'form').map((id) => ({ key: k.ecs.get(id, 'chunk').key, model: k.ecs.get(id, 'form').model }));
    expect(lots.map((l) => l.key).sort()).toEqual([`${a.x},${a.y}`, `${b.x},${b.y}`]);
    // Each fed on the side that faces the other (the world's sides: east for the first, west for the second), and the piece says it.
    expect(kk.fedOf.get(`${a.x},${a.y}#s0`)).toEqual({ sewer: [0] });
    expect(kk.fedOf.get(`${b.x},${b.y}#s0`)).toEqual({ sewer: [2] });
    for (const l of lots) expect(l.model).toMatch(/~us[0-9a-f]m-f[0-9a-f]$/);
    // The underpass under the ring between the two lots: one, of the sewers, its form woven.
    expect([...kk.underpasses.keys()]).toEqual(['sewer:430,386']);
    const uid = kk.underpasses.get('sewer:430,386')!;
    const uf = k.ecs.get(uid, 'form');
    expect(uf.model).toBe(underpassModelId('neapolis', 'sewer', 2));
    const form = await k.forms.settled(uf.model, uf.seed);
    expect(form?.status).toBe('ready');
    expect(form?.hole).toBeDefined();
    kk.rebuildSolids();
    // The walk under the ground: from the seam bay of the first lot, through the underpass, into the seam bay of the second, on the floor of
    // the sewer (the floors of the underpass's ends, as the lot's seams have them), never stopped, the thicket over the ring included.
    const level = k.groundAt(a.x * S + 9, a.y * S + 9);
    const floorZ = level + (form!.result!.underpass!.fed![0][2] - UNDER_BASE) / 16;
    expect(floorZ).toBeLessThan(level - 1);
    const y = 387;
    for (let x = 428.5; x <= 435.5; x += 0.25) {
      expect(Math.abs(k.floorAt(x, y, floorZ + 0.05) - floorZ), `il pavimento in ${x}`).toBeLessThan(0.3);
      expect(k.free(x, y, 0.3, floorZ), `libero in ${x}`).toBe(true);
    }
    // On the ring over it, the ground: the slab at the lots' level, never a hole one falls in.
    expect(Math.abs(k.floorAt(431.5, y) - level)).toBeLessThan(0.3);
  }, 300_000);
});

void preparedUnder;
