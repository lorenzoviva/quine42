// The complexes of the modular structures in the game (T592, M2 of docs/design/strutture-modulari.md § 11; ADR-0297): the massings and
// the typologies beside the structural set in its module, a complex woven on the lot of one place and on the lot of a block of 2 × 2
// places (the massing, the masks, the wave, the stitching, the voxels in every building's palette, the facades and the roofs, the proof of
// the seed with the kernel's walk), the height of the storeys of a universe (D3 A), the tower on the lot of one place (D4 A), the terraces
// only where a stair leads (D7 A), the form of the game and its key, the world that places complexes, the thin clients, and the functions
// of the rooms that reach the Scenografo and the furnishing. Offline: no model is called.

import { afterEach, describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { BAY, STOREY, goes, stretchedHeight, stretchVoxels } from '../src/kernel/bricks';
import { UNDER_BASE } from '../src/kernel/complexunder';
import { ROOM_USES, builtRole } from '../src/kernel/brickfabric';
import { buildComplex, complexBox, complexErrors, complexModelId, complexModules, complexSeed, complexStorey, massingFor, moduleFiles, roomUseAt, settles, type ComplexModule, type ComplexResult } from '../src/kernel/complex';
import { complexShapeFor, readBlockMark } from '../src/kernel/block';
import { Forms, InlineRunner, formKey } from '../src/kernel/forms';
import { furnishComplex } from '../src/kernel/complexinterior';
import { interiorRooms } from '../src/kernel/furnish';
import { interiorPlan } from '../src/kernel/interior';
import { describeBuilding, interiorSchema, roomUsesOf } from '../src/kernel/agents/scenographer';
import { Validator } from '../src/kernel/validator';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { asVillage, bootComposing } from './world';
import { playerFiles } from '../src/session/files';
import { DX, DY } from '../src/mj/wfc';
import type { FileMap } from '../src/kernel/types';

const files = bundledFiles;
const modules = complexModules(files);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;
const built = new Map<string, ComplexResult>();
/** A complex of the seed, built once for the whole file. */
const complex = (setting: string, massing: string, seed = 1, storey?: number): ComplexResult => {
  const key = `${setting}|${massing}|${seed}|${storey ?? ''}`;
  let r = built.get(key);
  if (!r) {
    const m = storey ? { ...mod(setting), storey } : mod(setting);
    built.set(key, (r = buildComplex(m, moduleFiles(files, m.dir), massing, seed)));
  }
  return r;
};

describe('il formato: le masse e le tipologie accanto al set, nel modulo (D9)', () => {
  it('ogni set del seme ha le sue masse, le sue tipologie e l’altezza dei suoi piani; il validatore le controlla', () => {
    expect(modules.map((m) => m.setting)).toEqual(['aurora', 'neapolis', 'steampunk']);
    expect(mod('neapolis').massings.map((m) => `${m.name}:${m.ground}:${m.layers}`)).toEqual(['lot:lot:5', 'villa:lot:4', 'tower:lot:11', 'block:block:5', 'station:lot:5', 'galleria:block:3']);
    expect(mod('aurora').massings.map((m) => `${m.name}:${m.ground}`)).toEqual(['lot:lot', 'block:block', 'station:lot', 'castle-block:block', 'castle-lot:lot']);
    expect(modules.map((m) => m.typologies.length)).toEqual([12, 13, 6]);
    expect(modules.map((m) => m.storey)).toEqual([32, 32, 34]);
    for (const m of modules) for (const t of m.typologies) expect(['dwelling', 'shop', 'tavern', 'saloon', 'bar', 'restaurant', 'inn']).toContain(t.use);
    const v = new Validator({ check: () => undefined } as never);
    for (const m of modules) expect(v.parseManifest(`${m.dir}manifest.json`, files[`${m.dir}manifest.json`]).errors).toEqual([]);
    const man = JSON.parse(files[`${mod('aurora').dir}manifest.json`]);
    expect(complexErrors({ ...man, typologies: undefined })).toContain('massings e typologies vanno insieme: la massa sceglie fra le tipologie');
    expect(complexErrors({ ...man, bricks: { ...man.bricks, storey: 20 } }).join()).toMatch(/bricks.storey/);
    expect(complexErrors({ ...man, massings: [{ ...man.massings[0], ground: 'quartiere' }] }).join()).toMatch(/ground/);
    expect(complexErrors({ ...man, typologies: [{ ...man.typologies[0], window: 'rosone' }] }).join()).toMatch(/window/);
    expect(complexErrors({ massings: man.massings, typologies: man.typologies }).join()).toMatch(/accanto a bricks/);
  });

  it('un complesso sta sul lotto di un luogo (un blocco di 1 × 1) o su quello di un blocco di 2 × 2', () => {
    expect(complexShapeFor(14, 'lot', 18)).toEqual({ side: 1, lot: 14 });
    expect(complexShapeFor(30, 'block', 18)).toEqual({ side: 2, lot: 30 });
    expect(complexShapeFor(30, 'block', 16)).toBeUndefined();
    expect(readBlockMark({ x: 3, y: 4, side: 1, lot: 14 })).toEqual({ x: 3, y: 4, side: 1, lot: 14 });
    expect(complexBox(mod('neapolis'), mod('neapolis').massings[2])).toEqual([224, 224, 352]);
    // At 48 voxels a storey a block of five layers would be 55 million cells: its storeys stay at 34 (`FORM_LIMITS`).
    expect(complexStorey({ storey: 48 }, { ground: 'block', layers: 5 })).toBe(34);
    expect(complexStorey({ storey: 48 }, { ground: 'lot', layers: 5 })).toBe(48);
  });
});

/**
 * Whether a passage joins two bays of two buildings (the party wall forbids it): two rooms of two buildings side by side with a way through
 * the walls between them, four voxels of air across both walls from the floor up to a body's head, along four voxels at least (T616: the
 * houses of a row touch, their party walls whole; before, two rooms side by side were taken for a passage, T615's doubt).
 */
function crossings(r: ComplexResult): string[] {
  const g = r.grid, S = r.info.storey, base = r.info.under?.base ?? 0;
  const air = (x: number, y: number, z: number) => x < 0 || y < 0 || z < 0 || x >= g.X || y >= g.Y || z >= g.Z || g.cells[x + y * g.X + z * g.X * g.Y] === 0;
  const through = (at: [number, number, number], d: number) => {
    const z0 = base + at[2] * S + 3;
    let run = 0;
    for (let t = 0; t < BAY; t++) {
      let open = true;
      for (let k = -2; k < 2 && open; k++) {
        const [x, y] = d % 2 === 0 ? [(at[0] + (d === 0 ? 1 : 0)) * BAY + k, at[1] * BAY + t] : [at[0] * BAY + t, (at[1] + (d === 1 ? 1 : 0)) * BAY + k];
        for (let z = z0; z < z0 + 20 && open; z++) if (!air(x, y, z)) open = false;
      }
      run = open ? run + 1 : 0;
      if (run >= 4) return true;
    }
    return false;
  };
  return r.info.record.bays.flatMap((b) => {
    if (b.building === undefined) return [];
    const out: string[] = [];
    for (let d = 0; d < 4; d++) {
      const o = r.info.record.bays.find((q) => q.at[0] === b.at[0] + DX[d] && q.at[1] === b.at[1] + DY[d] && q.at[2] === b.at[2]);
      if (o?.building !== undefined && o.building !== b.building && b.room !== undefined && o.room !== undefined && r.info.record.rooms[b.room].building !== r.info.record.rooms[o.room].building && through(b.at, d)) out.push(`${b.at} ${o.at}`);
    }
    return out;
  });
}

describe('il complesso sul lotto di un luogo', () => {
  it('ogni ambientazione: gli edifici con la loro tipologia, le stanze con la funzione, il seme collaudato col cammino del kernel', () => {
    for (const setting of ['aurora', 'neapolis', 'steampunk']) {
      const r = complex(setting, 'lot');
      const m = mod(setting);
      // Every setting has its underground (T612, T614): at this seed something is dug, and the grid goes down by its two layers.
      // The steampunk's lot has six layers (T616: the room of the domes and of the iron stacks over four storeys).
      expect([r.grid.X, r.grid.Y, r.grid.Z], setting).toEqual([224, 224, m.massings.find((x) => x.name === 'lot')!.layers * m.storey + UNDER_BASE]);
      expect(r.info.under?.base, setting).toBe(UNDER_BASE);
      expect(r.info.buildings.length, setting).toBeGreaterThan(0);
      for (const b of r.info.buildings) expect(m.typologies.map((t) => t.id)).toContain(b.typology);
      expect(r.info.record.rooms.length, setting).toBeGreaterThan(0);
      for (const room of r.info.record.rooms) if (room.use) expect(ROOM_USES).toContain(room.use);
      // D8 A: what the graph of the faces reaches the walk reaches, and every room of a ground storey is reached.
      expect(r.info.proof.onlyGraph, setting).toEqual([]);
      expect(r.info.proof.groundOut, setting).toEqual([]);
      expect(r.info.proof.both, setting).toBeGreaterThan(5);
      expect(r.info.problems, setting).toBeUndefined();
      expect(Object.keys(r.palette).length).toBeLessThanOrEqual(255);
      expect(crossings(r), setting).toEqual([]);
    }
    // Aurora: every roof pitched or hipped (no terrace by chance, D7 A).
    expect(complex('aurora', 'lot').roofKinds.every((k) => k !== 'terrace')).toBe(true);
  }, 60_000);

  it('è lo stesso a ogni corsa dello stesso seme, un altro a un altro seme', () => {
    const a = complex('aurora', 'lot', 1);
    const again = buildComplex(mod('aurora'), moduleFiles(files, mod('aurora').dir), 'lot', 1);
    // As buffers (T614: the grid with its underground is 14 million cells, a deep comparison takes most of a minute under load).
    const same = (x: Uint8Array, y: Uint8Array) => Buffer.from(x.buffer, x.byteOffset, x.byteLength).equals(Buffer.from(y.buffer, y.byteOffset, y.byteLength));
    expect(same(again.grid.cells, a.grid.cells)).toBe(true);
    const b = complex('aurora', 'lot', 2);
    expect(same(b.grid.cells, a.grid.cells)).toBe(false);
  }, 120_000);

  it('la torre di neapolis sta sul lotto di un luogo (D4 A): dieci piani su pilotis, la tromba delle scale fino al terrazzo', () => {
    const r = complex('neapolis', 'tower');
    expect([r.grid.X, r.grid.Y, r.grid.Z]).toEqual([224, 224, 352 + (r.info.under ? UNDER_BASE : 0)]);
    expect(r.info.buildings.map((b) => b.typology)).toEqual(['torre']);
    expect(r.info.buildings[0].storeys).toBeGreaterThanOrEqual(9);
    expect(r.roofKinds).toEqual(['terrace']);
    expect(r.roofs.plans.every((p) => p.kind !== 'terrace' || p.reached)).toBe(true);
    expect(r.info.record.bays.some((b) => b.tags.includes('stairwell') && b.at[2] >= 9)).toBe(true);
    expect(r.info.proof.onlyGraph).toEqual([]);
  }, 60_000);
});

describe('il complesso sul lotto di un blocco di 2 × 2 luoghi', () => {
  it('il quartiere di neapolis: le botteghe, i muri di confine, le terrazze solo dove arriva una scala (D7 A), il seme collaudato', () => {
    const r = complex('neapolis', 'block');
    // Its underground (T612): two layers under the 160 voxels of the complex, the sewers and the metro.
    expect([r.grid.X, r.grid.Y, r.grid.Z]).toEqual([480, 480, 160 + UNDER_BASE]);
    expect(r.info.under?.nets.sewer || r.info.under?.nets.metro).toBe(true);
    expect(r.info.proof.under?.missing).toEqual([]);
    expect(r.info.buildings.length).toBeGreaterThanOrEqual(5);
    expect(new Set(r.info.buildings.map((b) => b.typology)).size).toBeGreaterThan(1);
    expect(r.info.record.rooms.some((x) => x.use === 'shop' || x.use === 'dining-hall')).toBe(true);
    expect(crossings(r)).toEqual([]);
    // A terrace stays only where a stair leads; the roofs nobody reaches are roofed.
    expect(r.roofs.plans.length).toBeGreaterThan(0);
    for (const p of r.roofs.plans) expect(p.kind === 'terrace').toBe(p.reached);
    expect(r.info.proof.onlyGraph).toEqual([]);
    expect(r.info.proof.groundOut).toEqual([]);
    expect(r.ms.total).toBeLessThan(30_000);
  }, 90_000);
});

describe("l'altezza dei piani dell'universo (D3 A)", () => {
  it('stira i voxel dei tasselli: un gradino di uno o due voxel resta un gradino fino a 48', () => {
    const g = { X: 1, Y: 3, Z: 64, cells: new Uint8Array(3 * 64) };
    // Three columns of heights 30, 31 and 33: the top of a stair, the slab of the storey above.
    [30, 31, 33].forEach((h, y) => {
      for (let z = 0; z < h; z++) g.cells[y + z * 3] = 1;
    });
    for (const storey of [34, 40, 48]) {
      const s = stretchVoxels(g, storey);
      expect(s.Z).toBe(2 * storey);
      const tops = [0, 1, 2].map((y) => {
        let z = 0;
        while (z < s.Z && s.cells[y + z * 3]) z++;
        return z;
      });
      expect(tops).toEqual([30, 31, 33].map((h) => stretchedHeight(h, storey)));
      expect(tops[1] - tops[0]).toBeLessThanOrEqual(3);
      expect(tops[2] - tops[1]).toBeLessThanOrEqual(3);
    }
    expect(stretchVoxels(g, STOREY)).toBe(g);
  });

  it('lo steampunk ha i piani di 34 voxel, e un borgo di aurora a 40 regge il collaudo', () => {
    const s = complex('steampunk', 'lot');
    expect(s.info.storey).toBe(34);
    // Six layers (T616) and, with its underground (T614), its sewer under the lane, two layers more.
    expect(s.grid.Z).toBe(6 * 34 + UNDER_BASE);
    const a = complex('aurora', 'lot', 1, 40);
    expect(a.info.storey).toBe(40);
    // Its cellars and crypts where the seed digs them (T614): at 40 voxels a storey this seed digs none.
    expect(a.grid.Z).toBe(200 + (a.info.under ? UNDER_BASE : 0));
    expect(a.info.proof.onlyGraph).toEqual([]);
    expect(a.info.proof.groundOut).toEqual([]);
  }, 60_000);
});

describe('una forma del gioco', () => {
  it('le forme conoscono i complessi del modulo: la voce, la richiesta, la chiave, la forma pronta con ciò che dice', async () => {
    const forms = new Forms(new InlineRunner());
    forms.load(files);
    const id = complexModelId('aurora', 'lot');
    expect(forms.info(id)).toMatchObject({ class: 'structure', size: 'huge', vpt: 16, author: 'kernel', name: mod('aurora').massings[0].concept });
    expect(forms.info(complexModelId('aurora', 'block'))?.size).toBe('gargantuan');
    expect(forms.info(complexModelId('aurora', 'tower'))).toBeUndefined();
    expect(forms.entryTiles(id)).toEqual([14, 14, 10]);
    expect(forms.compiled(id)).toBeUndefined();
    const q = forms.request(id, 3)!;
    expect(q.complex).toMatchObject({ dir: 'modules/bricks.aurora/', massing: 'lot' });
    expect(q.xml).toBe(files['modules/bricks.aurora/massings/houses-lot.xml']);
    expect(formKey(q)).not.toBe(formKey(forms.request(id, 4)!));
    // Furnished by the kernel's rules (T646): its key holds the interior; the bare one is the complex's alone.
    expect(q.interior).toBeDefined();
    // The voices of the openings of its setting (T725) are in its key too, a short print each.
    const bareQ = forms.request(id, 3, undefined, { bare: true })!;
    expect(bareQ.complex!.openings?.length).toBe(6);
    expect(formKey(bareQ).length).toBeLessThan(q.xml.length + 400 + 100 * bareQ.complex!.openings!.length);
    // Another program of the set is another key.
    const changed: FileMap = { ...files, 'modules/bricks.aurora/bricks/porta.xml': files['modules/bricks.aurora/bricks/porta.xml'].replace('name="porta"', 'name="porta" ') };
    const other = new Forms(new InlineRunner());
    other.load(changed);
    expect(formKey(other.request(id, 3)!)).not.toBe(formKey(q));
    const f = await forms.settled(id, 1);
    expect(f?.status).toBe('ready');
    expect(f?.result?.complex?.setting).toBe('aurora');
    expect(f?.result?.complex?.proof.onlyGraph).toEqual([]);
    expect([f!.result!.grid.X, f!.result!.grid.Y]).toEqual([224, 224]);
  }, 60_000);
});

/** A Cartographer that plans a village at the places listed. */
const withComplexes = (on: boolean): FileMap => {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  return { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, ...(on ? { complexes: true } : {}), ai: { ...cfg.ai, maxModels: 0 } }, null, 2) + '\n' };
};

describe('nel mondo', () => {
  const chance = Kernel.COMPLEX_CHANCE, blocks = Kernel.COMPLEX_BLOCKS;
  afterEach(() => {
    Kernel.COMPLEX_CHANCE = chance;
    Kernel.COMPLEX_BLOCKS = blocks;
  });

  it('un abitato lontano dalla partenza, in un mondo che costruisce complessi, è un complesso sul lotto del luogo', async () => {
    Kernel.COMPLEX_CHANCE = 1;
    Kernel.COMPLEX_BLOCKS = 0;
    const at = { x: 20, y: 24 };
    const key = `${at.x},${at.y}`;
    const k = await bootComposing({ files: withComplexes(true), store: memoryStore(), chunks: new MemoryChunks() }, [key, '1,0'], asVillage);
    expect(k.config.complexes).toBe(true);
    expect(k.complexModule()?.id).toBe('bricks.aurora');
    expect(await k.planAhead(at.x, at.y)).toBe('nuovo');
    const ch = k.chunks.get(key)!;
    expect(ch.plan!.block).toEqual({ x: at.x, y: at.y, side: 1, lot: 14 });
    expect(ch.plan!.structures![0]).toEqual({ concept: mod('aurora').massings[0].concept, complex: 'lot', seed: complexSeed(k.config.seed, at.x, at.y) });
    const sid = k.ecs.query('structure', 'form').find((id) => k.ecs.get(id, 'chunk').key === key)!;
    // With the piece of the world's networks (T613), within those aurora's set digs (T614: none, its cellars only).
    expect(k.ecs.get(sid, 'form')).toMatchObject({ model: complexModelId('aurora', 'lot', undefined, { sewer: [] }), seed: ch.plan!.structures![0].seed });
    expect(k.ecs.get(sid, 'form').model).toBe('complex-aurora-lot~us0m-');
    expect(k.ecs.get(sid, 'form').wanted).toBeUndefined();
    expect(k.ecs.get(sid, 'pos')).toEqual({ x: at.x * 18 + 9, y: at.y * 18 + 9 });
    // The lot is reserved, its ring walked: the gates of the place reach every tile beside the lot (rule 10).
    expect(ch.blockLot).toMatchObject({ x0: 2, y0: 2, x1: 15, y1: 15 });
    // Near the start never: a village at 1,0 stays a village.
    await k.planAhead(1, 0);
    expect(k.chunks.get('1,0')!.plan!.structures?.some((s) => s.complex)).toBeFalsy();
  }, 60_000);

  it('a volte un quartiere sul lotto di un blocco di 2 × 2 luoghi: gli altri tre col piano del kernel; senza la scelta del mondo, niente', async () => {
    Kernel.COMPLEX_CHANCE = 1;
    Kernel.COMPLEX_BLOCKS = 1;
    const at = { x: -30, y: 12 };
    const key = `${at.x},${at.y}`;
    const k = await bootComposing({ files: withComplexes(true), store: memoryStore(), chunks: new MemoryChunks() }, [key], asVillage);
    expect(await k.planAhead(at.x, at.y)).toBe('nuovo');
    const plan = k.chunks.get(key)!.plan!;
    expect(plan.block).toMatchObject({ lot: 30 });
    expect(plan.structures![0]).toMatchObject({ complex: 'block' });
    const b = k.blockOfPlace(at.x, at.y)!;
    expect(b.anchor).toBe(key);
    const calls = k.ai.usage.text;
    for (const [cx, cy] of [[b.x, b.y], [b.x + 1, b.y], [b.x, b.y + 1], [b.x + 1, b.y + 1]]) if (`${cx},${cy}` !== key) expect(await k.planAhead(cx, cy)).toBe('noto');
    expect(k.ai.usage.text).toBe(calls);
    // The seed's universe does not say it: the same village is a village.
    const plain = await bootComposing({ files: withComplexes(false), store: memoryStore(), chunks: new MemoryChunks() }, [key], asVillage);
    await plain.planAhead(at.x, at.y);
    expect(plain.chunks.get(key)!.plan!.structures?.some((s) => s.complex)).toBeFalsy();
    expect(plain.chunks.get(key)!.plan!.block).toBeUndefined();
  }, 60_000);

  it('lo Scenografo arreda un complesso: l’interno resta sulla sua voce della libreria e il complesso lo porta (T596)', async () => {
    const k = await Kernel.boot({ files: withComplexes(true), store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    const mod = k.complexModule()!;
    const id = complexModelId(mod.setting, mod.massings[0].name);
    const piece = k.forms.furniture()[0];
    expect(k.furnishing.wants(id)).toBe(true);
    expect(k.setInterior(id, { rules: [{ furniture: [piece], count: 2 }], author: 'prova' }, 'scenografo: prova')).toBe(true);
    // Still the kernel's complex, never a program of models/ to sculpt; its entry the interior only.
    expect(k.forms.complexOf(id)?.massing.name).toBe(mod.massings[0].name);
    expect(k.repo.working[`models/${id}.xml`]).toBeUndefined();
    expect(k.forms.interiorSpec(id)?.rules[0].furniture).toEqual([piece]);
    expect(k.forms.request(id, 1)?.interior).toBeDefined();
    expect(k.forms.request(id, 1, undefined, { bare: true })?.interior).toBeUndefined();
    expect(k.furnishing.wants(id)).toBe(false);
    // A model the library does not have, nor the module, still has no interior.
    expect(k.setInterior('complex-nessuno-niente', { rules: [{ furniture: [piece], count: 1 }], author: 'prova' }, 'x')).toBe(false);
  });

  it('sceglie le masse per peso e solo negli abitati', () => {
    const n = mod('neapolis');
    const picks = new Set(Array.from({ length: 40 }, (_v, i) => massingFor(n, 'lot', i * 25_013)?.name));
    expect([...picks].sort()).toEqual(['lot', 'tower', 'villa']);
    expect(massingFor(n, 'block', 7)?.name).toBe('block');
    expect(settles({ name: 'Borgo', description: 'case di pietra con porte sulla strada', environment: 'mixed' })).toBe(true);
    expect(settles({ name: 'Quartiere', description: 'palazzi e vicoli', environment: 'outdoor' })).toBe(true);
    expect(settles({ name: 'Castello', description: 'un castello di pietra con le case dei servi', environment: 'mixed' })).toBe(false);
    expect(settles({ name: 'Locanda', description: 'case', environment: 'indoor' })).toBe(false);
    expect(settles({ name: 'Bosco', description: 'alberi', environment: 'outdoor' })).toBe(false);
  });
});

describe('ai client sottili', () => {
  it('arrivano il set, le masse, le tipologie e i loro programmi, come i modelli', () => {
    const shown = playerFiles(files);
    expect(shown['modules/bricks.neapolis/bricks/porta.xml']).toBe(files['modules/bricks.neapolis/bricks/porta.xml']);
    expect(shown['modules/bricks.neapolis/massings/insulae.xml']).toBe(files['modules/bricks.neapolis/massings/insulae.xml']);
    const man = JSON.parse(shown['modules/bricks.neapolis/manifest.json']);
    expect(Object.keys(man)).toEqual(expect.arrayContaining(['bricks', 'massings', 'typologies']));
    expect(complexModules(shown).map((m) => m.setting)).toEqual(['aurora', 'neapolis', 'steampunk']);
    // Nothing else of a module's folder: the code of the others stays home.
    expect(Object.keys(shown).filter((p) => /^modules\/[^/]+\/[^/]+\/.*\.xml$/.test(p) && !/^modules\/bricks\./.test(p))).toEqual([]);
  });
});

describe('le funzioni delle stanze allo Scenografo e all’arredo', () => {
  it('lo Scenografo le legge nella richiesta e nello schema; l’arredo posa una regola solo nelle stanze della sua funzione', async () => {
    const r = complex('neapolis', 'block');
    const useAt = roomUseAt(r.info);
    const room = r.info.record.rooms.find((x) => x.use)!;
    const [bx, by, bz] = room.bays[0];
    // The grid starts under the ground by its underground (T612): the storeys are counted from the ground, nothing under it has a function.
    const base = r.info.under?.base ?? 0;
    expect(useAt(bx * BAY + 16, by * BAY + 16, base + bz * STOREY + 3)).toBe(room.use);
    expect(useAt(bx * BAY + 16, by * BAY + 16, base - 20)).toBeUndefined();
    const plan = interiorPlan({ grid: { X: r.grid.X, Y: r.grid.Y, Z: r.grid.Z, cells: r.grid.cells, alphabet: r.grid.alphabet }, palette: r.palette, vpt: 16, base, actions: [], seed: 1 });
    const of = { useOf: useAt };
    const rooms = interiorRooms(plan, undefined, undefined, of);
    expect(rooms.filter((x) => x.use).length).toBeGreaterThan(3);
    const uses = roomUsesOf([{ seed: 1, plan, of }]);
    expect(uses.length).toBeGreaterThan(2);
    expect(uses.every((u) => (ROOM_USES as readonly string[]).includes(u))).toBe(true);
    const schema = interiorSchema(['letto'], [], uses);
    expect((schema.properties!.rules as { items: { properties: Record<string, { enum?: string[] }> } }).items.properties.use.enum).toEqual(uses);
    expect(describeBuilding({ name: 'quartiere', box: [r.grid.X, r.grid.Y, r.grid.Z], vpt: 16, seeds: [{ seed: 1, plan, of }] })).toMatch(new RegExp(`\\((${uses.join('|')})\\)`));
    // The furnishing: a rule for a function only places its pieces in the rooms the record says are of that function.
    const forms = new Forms(new InlineRunner());
    forms.load(files);
    const q = forms.request('credenza', 1, undefined, { bare: true })!;
    await forms.settled('credenza', 1);
    // A bedroom: on its plan (T724) the kitchen of a small home is the room of its door, a bay with a door on every side, where nothing
    // of a tile stands; a bedroom is entered by one door.
    const target = uses.includes('bedroom') ? 'bedroom' : uses[0];
    const f = furnishComplex({ rules: [{ use: target as never, furniture: ['credenza'], count: 2 }], furniture: { credenza: { xml: q.xml, seed: q.seed, vpt: q.vpt, model: 'credenza', ...(q.size ? { size: q.size } : {}) } }, seed: 7, base: 0 }, { grid: { X: r.grid.X, Y: r.grid.Y, Z: r.grid.Z, cells: r.grid.cells, alphabet: r.grid.alphabet }, palette: r.palette }, 16, r.info);
    expect(f?.pieces ?? 0).toBeGreaterThan(0);
    for (const it of f!.items ?? []) {
      const cx = (it.box[0] + it.box[3]) / 2, cy = (it.box[1] + it.box[4]) / 2;
      expect(useAt(cx, cy, it.box[2] + 1)).toBe(target);
    }
    // The building's voxels stay: only air became furniture.
    let changed = 0;
    for (const at of f!.voxels) {
      expect(r.grid.cells[at]).toBe(0);
      changed++;
    }
    expect(changed).toBeGreaterThan(0);
    expect(builtRole('H')).toBe(true);
    expect(goes).toBeTypeOf('function');
    // Since T724 the bedrooms of every storey of the block are furnished (the buildings over a cellar keep it on their crop, and the walk
    // climbs their stairs): a minute and a half alone, more beside other tests.
  }, 300_000);
});
