// T736 (ADR-0406, C14 of the chain of docs/design/catena-delle-scale.md § 8.2; docs/design/reti-su-piu-blocchi.md § 7.5): the delves, the
// mines and the dungeons as an underground by blocks with no complex over it, on several floors joined by stairs and shafts, entered by a
// mouth. Their halls are kinds of unit of the universe, their floors laid by the programs of the library with the kernel's guarantees:
//   - the seed's voices hold (the validator), a voice written badly is sent back with its reasons;
//   - the composition, pure: every floor laid by its program on many seeds, its halls within their bays, its stairs a step at a time, the
//     floors eight levels apart; without programs the kernel's rule (criterion 10); a new entry of the library changes nothing composed
//     (criterion 11);
//   - in an aurora a dungeon of two blocks and three floors walked from its mouth to the bottom, every hall of every floor reached (rule 10),
//     by the kernel's own body; two orders of loading, the same floors; on the wire what a thin client reads is what the server has;
//   - in an orichalcum (the steampunk) a mine on more levels, its shafts climbed with their rungs; the things of its halls on their floors,
//     the vein dug by its Lua.
import { beforeAll, describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { Validator } from '../src/kernel/validator';
import { LEVEL } from '../src/kernel/relief';
import { STEP } from '../src/kernel/network';
import { NO_WORK } from '../src/kernel/seatworks';
import { boresAt, readUnder, underView } from '../src/kernel/netunder';
import { DELVE_DEPTH, DELVE_RISE, DELVES_FILE, composeDelve, delveErrors, readDelves, readDelvesBound, readPlanDelve, type DelveBound, type DelveSite, type DelveVoice } from '../src/kernel/delve';
import { walkWay } from './reti-sottosuolo-criteri';
import type { FileMap } from '../src/kernel/types';

const S = 18;

/** The seed as a universe of a setting: what the Genesis writes (`setting`, `complexes`), no model asked. */
function worldOf(setting: string, more: FileMap = {}): FileMap {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  return { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, setting, complexes: true, ai: { ...cfg.ai, maxModels: 0 } }, null, 2) + '\n', ...more };
}

const boot = (files: FileMap) => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
const chunkOf = (k: Kernel, cx: number, cy: number) => k.chunks.get(`${cx},${cy}`) as Chunk | undefined;

/** A world of a setting with its delve bound and all its places planned (in an order: the places of the delve after `first`). */
async function delveWorld(setting: string, order: 'first' | 'reverse' = 'first'): Promise<{ k: Kernel; b: DelveBound }> {
  const k = await boot(worldOf(setting));
  await k.planAhead(1, 0);
  const b = k.delvesBound()[0];
  const places: Array<[number, number]> = [];
  for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) places.push([b.x + i, b.y + j]);
  for (const [cx, cy] of order === 'first' ? places : [...places].reverse()) await k.planAhead(cx, cy);
  k.carpet()!.active = false;
  return { k, b };
}

/** The floors a body stands on at a tile of the world: the bores of every layer under it, its pit; on the tile before a mouth, its ground. */
function floorsAt(k: Kernel, x: number, y: number): number[] {
  const ch = chunkOf(k, Math.floor(x / S), Math.floor(y / S));
  const u = ch?.under;
  if (!ch || !u) return [];
  const i = (y - ch.cy * S) * S + (x - ch.cx * S);
  const out = boresAt(u, i).map((b) => b.level);
  if (u.pits[i] !== undefined) out.push(u.pits[i]);
  // The ground of the tiles kept by a mouth (the tile before it): the floors far under it do not touch it.
  else if (u.mouths.includes(i)) out.push(Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL));
  return out;
}

type At = [number, number, number];
const keyOf = (p: readonly number[]) => p.join(',');

/** Every tile and floor a body reaches from a start, tile by tile within a step, with the way back to the start. */
function reachFrom(k: Kernel, from: At): Map<string, At | null> {
  const prev = new Map<string, At | null>([[keyOf(from), null]]);
  const queue: At[] = [from];
  for (let q = 0; q < queue.length && q < 40000; q++) {
    const at = queue[q];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
      for (const f of floorsAt(k, at[0] + dx, at[1] + dy)) {
        const next: At = [at[0] + dx, at[1] + dy, f];
        if (Math.abs(f - at[2]) > STEP || prev.has(keyOf(next))) continue;
        prev.set(keyOf(next), at);
        queue.push(next);
      }
  }
  return prev;
}
function wayTo(prev: Map<string, At | null>, goal: At): At[] {
  const path: At[] = [];
  for (let p: At | null = goal; p; p = prev.get(keyOf(p)) ?? null) path.push(p);
  return path.reverse();
}

/** The tile before the mouth of a delve: the one of its kept tiles with no bore and no pit, beside a pit. */
function mouthOf(k: Kernel, b: DelveBound): At {
  for (const [key, mark] of Object.entries(b.marks)) {
    if (!mark.o) continue;
    const [cx, cy] = key.split(',').map(Number);
    const u = chunkOf(k, cx, cy)!.under!;
    for (const i of mark.o) {
      if (u.pits[i] !== undefined) continue;
      const x = cx * S + (i % S), y = cy * S + Math.floor(i / S);
      const ground = Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL);
      // The tile before the mouth: of the ground, a step at most over a pit beside it.
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
        const j = (y + dy - cy * S) * S + (x + dx - cx * S);
        return x + dx >= cx * S && x + dx < cx * S + S && y + dy >= cy * S && y + dy < cy * S + S && u.pits[j] !== undefined && ground - u.pits[j] <= STEP && ground >= u.pits[j];
      }))
        return [x, y, ground];
    }
  }
  throw new Error('nessuna bocca');
}

/** Every tile of every layer of a delve on its places: its world coordinates, its layer, its floor. */
function delveTiles(k: Kernel, b: DelveBound): Array<{ x: number; y: number; layer: number; level: number }> {
  const out: Array<{ x: number; y: number; layer: number; level: number }> = [];
  for (const key of Object.keys(b.marks)) {
    const [cx, cy] = key.split(',').map(Number);
    const u = chunkOf(k, cx, cy)?.under;
    u?.more?.forEach((l, layer) => {
      for (let i = 0; i < S * S; i++) if (l.level[i] !== NO_WORK) out.push({ x: cx * S + (i % S), y: cy * S + Math.floor(i / S), layer, level: l.level[i] });
    });
  }
  return out;
}

describe('la voce degli ipogei (T736)', () => {
  it('le due voci del seme reggono al validatore, coi tipi di unità delle sale, i programmi dei piani e le cose dei posti', () => {
    const v = new Validator({ check: () => undefined } as never);
    for (const id of ['world.delves', 'object.sarcophagus', 'object.wall-torch', 'object.ore-vein', 'object.mine-cart']) expect(v.parseManifest(`modules/${id}/manifest.json`, bundledFiles[`modules/${id}/manifest.json`]).errors, id).toEqual([]);
    const voices = readDelves(bundledFiles);
    expect(voices.map((x) => x.id).sort()).toEqual(['cripte', 'miniera']);
    const cripte = voices.find((x) => x.id === 'cripte')!;
    expect(cripte.setting).toBe('aurora');
    expect(cripte.plans).toEqual(['piano-cripte']);
    expect([...cripte.units.keys()]).toEqual(expect.arrayContaining(['cripta', 'cella', 'ossario', 'corridoio', 'sala-delle-vene', 'deposito', 'galleria']));
    expect(cripte.units.get('cripta')!.spots?.map((s) => s.name)).toEqual(['delve.tomb', 'delve.torch']);
    expect(voices.find((x) => x.id === 'miniera')!.shafts).toBe(true);
  });

  it('una voce scritta male torna coi suoi motivi', () => {
    expect(delveErrors([])).not.toEqual([]);
    const bad = delveErrors([{ id: 'x', name: '', place: 'X', concept: 'c', kind: 'grotta', blocks: [4, 1], floors: 9, halls: { boh: 1 }, way: 'cripta', mouth: 'torre', plans: ['nessuno'] }], { units: [{ id: 'cripta', unit: 'hall', spots: [{ at: 'soffitto', name: 'x' }] }], plans: [] }).join(' ');
    for (const word of ['name', 'kind', 'blocks', 'floors', 'halls', 'way', 'mouth', 'plans', 'spots']) expect(bad, word).toMatch(word);
  });
});

/** A ground of hills and its kinds, for the composition alone. */
const hills = (seed: number): Pick<DelveSite, 'level' | 'kind'> => ({ level: (x, y) => 30 + Math.round(6 * Math.sin((x + seed) / 7) + 4 * Math.cos(y / 5)), kind: () => 'land' });

describe('la composizione di un ipogeo (T736, puro)', () => {
  const voices = readDelves(bundledFiles);

  it('su 24 semi ogni piano lo stende il suo programma; le sale entro i loro vani, i piani a otto livelli, le scale di gradino in gradino, il pozzo della miniera', () => {
    for (const v of voices) {
      let floors = 0, programs = 0;
      for (let seed = 1; seed <= 24; seed++) {
        const r = composeDelve(v, { seed, S, at: [seed, 3], ...hills(seed), made: (n) => [{ id: n, weight: 1 }] });
        if ('why' in r) throw new Error(`${v.id} ${seed}: ${r.why}`);
        floors += r.plans.length;
        programs += r.plans.filter((p) => p !== 'rule').length;
        expect(r.floors.length).toBe(v.floors);
        for (let f = 1; f < r.floors.length; f++) expect(r.floors[f - 1] - r.floors[f]).toBe(DELVE_RISE);
        expect(r.stairs).toBe(v.floors - 1);
        if (v.shafts) expect(r.shafts).toBe(v.floors - 1);
        for (const unit of r.units) {
          if (unit.common || !unit.cells.length) continue;
          const t = v.units.get(unit.type)!;
          expect(unit.cells.length, `${v.id} ${seed} ${unit.type}`).toBeLessThanOrEqual(t.bays?.max ?? Infinity);
          expect(unit.cells.length).toBeGreaterThanOrEqual(t.bays?.min ?? 1);
        }
        // Every floor its halls; the mouth's stair a step at a time, two pits at least where it opens.
        for (let f = 0; f < v.floors; f++) expect(r.units.filter((u) => u.floor === f && !u.common && u.cells.length).length).toBeGreaterThanOrEqual(v.least ?? 1);
        expect(r.mouth.pits).toBeGreaterThanOrEqual(1);
        // The steps of every layer: never more than a step from a neighbour of the same stair.
        for (const mark of Object.values(r.marks)) {
          expect(readPlanDelve(JSON.parse(JSON.stringify(mark)), S)).toEqual(mark);
          expect(mark.f[0]).toBeLessThanOrEqual(30 + 10 - DELVE_DEPTH);
        }
      }
      // The program of the seed holds on every floor of every seed.
      expect(programs, v.id).toBe(floors);
    }
  });

  it('senza programmi la regola del kernel stende ogni piano (criterio 10)', () => {
    for (const v of voices) {
      const bare: DelveVoice = { ...v, plans: [] };
      const r = composeDelve(bare, { seed: 7, S, at: [2, 2], ...hills(7) });
      if ('why' in r) throw new Error(r.why);
      expect(r.plans.every((p) => p === 'rule')).toBe(true);
      expect(r.units.filter((u) => !u.common && u.cells.length).length).toBeGreaterThanOrEqual(v.floors);
    }
  });

  it('una voce nuova della libreria non cambia ciò che è composto (criterio 11)', () => {
    const v = voices.find((x) => x.id === 'cripte')!;
    const before = composeDelve(v, { seed: 11, S, at: [4, -3], ...hills(11), made: (n) => [{ id: n, weight: 1 }] });
    // The module grows: a kind of unit, a program of a floor nobody names, a thing for another spot.
    const mod = JSON.parse(bundledFiles['modules/world.delves/manifest.json']);
    mod.units.push({ id: 'sacrestia', name: 'una sacrestia', unit: 'hall', program: 'plans/sala.xml', letters: { A: 'hall' }, bays: { min: 1, max: 2 } });
    mod.plans.push({ name: 'piano-nuovo', concept: 'un piano nuovo', program: 'plans/piano-cripte.xml', letters: { K: 'sacrestia', L: 'cella' } });
    const grown = readDelves({ ...bundledFiles, 'modules/world.delves/manifest.json': JSON.stringify(mod) }).find((x) => x.id === 'cripte')!;
    const after = composeDelve(grown, { seed: 11, S, at: [4, -3], ...hills(11), made: (n) => [...(n === 'delve.altro' ? [] : [{ id: n, weight: 1 }])] });
    expect(JSON.stringify(after)).toBe(JSON.stringify(before));
  });
});

describe('le cripte di aurora nel mondo (T736)', () => {
  let k: Kernel, b: DelveBound;
  beforeAll(async () => {
    ({ k, b } = await delveWorld('aurora'));
  }, 120_000);

  it('si legano sotto una regione che le dice, due blocchi e tre piani, ogni luogo con la sua firma e senza complesso sopra', () => {
    expect(k.faults.list()).toEqual([]);
    expect(b.id).toBe('cripte');
    expect([b.w, b.h]).toEqual([2, 1]);
    expect(readDelvesBound(k.files, S).map((x) => x.id)).toEqual(['cripte']);
    expect(k.files[DELVES_FILE]).toBeDefined();
    for (const key of Object.keys(b.marks)) {
      const ch = chunkOf(k, ...(key.split(',').map(Number) as [number, number]))!;
      expect(ch.plan?.delve, key).toBeDefined();
      expect(ch.under?.more?.length).toBe(4);
      expect(ch.plan?.structures?.some((s) => s.complex !== undefined) ?? false).toBe(false);
    }
  });

  it('dalla bocca si scende fino al terzo piano, e ogni sala di ogni piano si raggiunge a piedi (regola 10)', () => {
    const start = mouthOf(k, b);
    const reached = reachFrom(k, start);
    const tiles = delveTiles(k, b);
    const missing = tiles.filter((t) => !reached.has(keyOf([t.x, t.y, t.level])));
    expect(missing.slice(0, 5), `${missing.length} caselle dell'ipogeo che dalla bocca non si raggiungono`).toEqual([]);
    const floors = b.marks[Object.keys(b.marks)[0]].f;
    // The bottom: a tile of the third floor, in each of the two blocks; the galleries under the border between them are walked.
    for (const key of Object.keys(b.marks)) {
      const [cx, cy] = key.split(',').map(Number);
      expect(tiles.some((t) => t.level === floors[2] && Math.floor(t.x / S) === cx && Math.floor(t.y / S) === cy && reached.has(keyOf([t.x, t.y, t.level]))), key).toBe(true);
    }
    // The halls: every one of every floor has a tile reached.
    const halls = tiles.filter((t) => t.layer >= 1);
    expect(halls.length).toBeGreaterThan(200);
  });

  it("il corpo del kernel scende dalla bocca fino in fondo, di gradino in gradino, senza cadere e senza fermarsi", () => {
    const start = mouthOf(k, b);
    const reached = reachFrom(k, start);
    const floors = b.marks[Object.keys(b.marks)[0]].f;
    // The farthest tile of the bottom floor from the mouth, in the other block if it may.
    const bottom = [...reached.keys()].map((s) => s.split(',').map(Number) as At).filter((p) => p[2] === floors[2]);
    let goal = bottom[0];
    let longest = 0;
    for (const p of bottom) {
      const n = wayTo(reached, p).length;
      if (n > longest) (longest = n), (goal = p);
    }
    const way = wayTo(reached, goal);
    expect(way.length).toBeGreaterThan(30);
    const walked = walkWay(k, way);
    expect(walked.stopped).toBeUndefined();
    expect(walked.off).toBeLessThan(0.6);
    expect((k.wandererPos().z ?? 0) / LEVEL).toBeCloseTo(floors[2], 0);
    expect(k.underground()?.depth).toBeGreaterThan(4);
  }, 120_000);

  it('due ordini di caricamento, gli stessi piani; sul filo ciò che legge un client sottile è ciò che ha il server', async () => {
    const { k: other, b: ob } = await delveWorld('aurora', 'reverse');
    expect(ob.x).toBe(b.x);
    for (const key of Object.keys(b.marks)) {
      const [cx, cy] = key.split(',').map(Number);
      const mine = chunkOf(k, cx, cy)!.under!, theirs = chunkOf(other, cx, cy)!.under!;
      expect(JSON.stringify(underView(theirs))).toBe(JSON.stringify(underView(mine)));
      expect(readUnder(JSON.parse(JSON.stringify(underView(mine))), S)).toEqual(mine);
    }
  }, 120_000);

  it('le cose delle sale stanno sul pavimento della loro sala, ognuna con la sua origine; ciò che stava alla bocca è il modello della voce', () => {
    const things = k.ecs.query('origin', 'pos').filter((id) => /#d\d+$/.test(String(k.ecs.get(id, 'origin').key)));
    expect(things.length).toBeGreaterThan(5);
    const floors = new Set(b.marks[Object.keys(b.marks)[0]].f.map((f) => f * LEVEL));
    for (const id of things) {
      const p = k.ecs.get(id, 'pos');
      expect([...floors].some((f) => Math.abs(f - p.z) < 1e-6), `${k.ecs.get(id, 'module')?.id} a ${p.z}`).toBe(true);
      expect(k.ecs.get(id, 'below')?.z).toBe(p.z);
      expect(k.restsAt(id)).toBeCloseTo(p.z, 6);
    }
    expect(new Set(things.map((id) => k.ecs.get(id, 'module')?.id))).toContain('object.sarcophagus');
    const head = k.ecs.query('origin', 'form').find((id) => /#dh$/.test(String(k.ecs.get(id, 'origin').key)));
    expect(head === undefined ? undefined : k.ecs.get(head, 'form').model).toBe('monument');
  });

  it('nella bocca non cresce niente: i suoi pozzi e la casella prima sono nudi (la prova nel browser)', () => {
    const key = Object.keys(b.marks).find((x) => b.marks[x].o)!;
    const ch = chunkOf(k, ...(key.split(',').map(Number) as [number, number]))!;
    const bare = k.coverMask(ch);
    const kept = [...Object.keys(ch.under!.pits).map(Number), ...ch.under!.mouths];
    expect(kept.length).toBeGreaterThan(2);
    for (const i of kept) expect(bare[i], `casella ${i}`).toBe(1);
  });
});

describe('la miniera di orichalcum nel mondo (T736)', () => {
  let k: Kernel, b: DelveBound;
  beforeAll(async () => {
    ({ k, b } = await delveWorld('steampunk'));
  }, 120_000);

  it('una miniera su tre livelli: dalla bocca ogni sala di ogni livello si raggiunge a piedi, per le scale', () => {
    expect(k.faults.list()).toEqual([]);
    expect(b.id).toBe('miniera');
    const reached = reachFrom(k, mouthOf(k, b));
    const tiles = delveTiles(k, b);
    const missing = tiles.filter((t) => !reached.has(keyOf([t.x, t.y, t.level])));
    expect(missing.slice(0, 5), `${missing.length} caselle non raggiunte`).toEqual([]);
    const floors = b.marks[Object.keys(b.marks)[0]].f;
    expect(floors.length).toBe(3);
    expect(tiles.some((t) => t.level === floors[2])).toBe(true);
  });

  it('i pozzi: dal livello di sopra si scende con la scala a pioli, e dal fondo si risale', () => {
    const key = Object.keys(b.marks).find((x) => chunkOf(k, ...(x.split(',').map(Number) as [number, number]))?.under?.climbs?.length)!;
    const [cx, cy] = key.split(',').map(Number);
    const c = chunkOf(k, cx, cy)!.under!.climbs![0];
    const fx = cx * S + (c.tile % S), fy = cy * S + Math.floor(c.tile / S);
    const ox = cx * S + (c.out % S), oy = cy * S + Math.floor(c.out / S);
    expect(c.top - c.foot).toBe(DELVE_RISE);
    // From the floor over it, beside the hole: the menu offers the shaft, the climb goes down its rungs.
    walkWay(k, [[ox, oy, c.top]]);
    const offer = k.climbOffer(fx, fy);
    expect(offer?.manhole).toBe(Kernel.SHAFT);
    expect(offer?.climb, offer?.refusal).toBeDefined();
    expect(k.tileMenu(fx, fy).options.some((o) => /Scendi nel pozzo/.test(o.label))).toBe(true);
    expect(k.climbTo(fx, fy)).toBe(true);
    for (let n = 0; n < 600 && k.ecs.has(k.wandererEntity, 'climb'); n++) (k as unknown as { climbTick(dt: number): void }).climbTick(1 / 30);
    expect((k.wandererPos().z ?? 0) / LEVEL).toBeCloseTo(c.foot, 3);
    // And up again from its foot.
    expect(k.tileMenu(fx, fy).options.some((o) => /Risali dal pozzo/.test(o.label))).toBe(true);
    expect(k.climbTo(fx, fy)).toBe(true);
    for (let n = 0; n < 600 && k.ecs.has(k.wandererEntity, 'climb'); n++) (k as unknown as { climbTick(dt: number): void }).climbTick(1 / 30);
    expect((k.wandererPos().z ?? 0) / LEVEL).toBeCloseTo(c.top, 3);
  });

  it('la vena si scava col suo Lua: tre pezzi di minerale, poi è esausta', async () => {
    const vein = k.ecs.query('module', 'pos').find((id) => k.ecs.get(id, 'module')?.id === 'object.ore-vein');
    expect(vein, 'nessuna vena nelle sale delle vene').toBeDefined();
    const p = k.ecs.get(vein!, 'pos');
    const vx = Math.floor(p.x), vy = Math.floor(p.y), vf = Math.round(p.z / LEVEL);
    // Beside it, on the floor of its hall.
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [vx + dx, vy + dy] as const).find(([x, y]) => floorsAt(k, x, y).includes(vf));
    expect(near).toBeDefined();
    walkWay(k, [[near![0], near![1], vf]]);
    let last = '';
    k.bus.on('ui:dialog', ({ text }: { text: string }) => (last = text));
    const said: string[] = [];
    for (let n = 0; n < 4; n++) {
      await k.perform(vein!, 'act:dig');
      said.push(last);
    }
    expect(said[0]).toMatch(/minerale/);
    expect(said[3]).toMatch(/esausta/);
    expect(k.ecs.get(vein!, 'vein')?.left).toBe(0);
    expect(k.inventory()?.slots?.some((s) => s?.item === 'item.minerale-grezzo')).toBe(true);
  });
});
