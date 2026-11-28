// The aligned models (T549, C5 of docs/design/terreno-ricco.md § 3.3, ADR-0278): a terrain laid in lines (rails, a fence, a railing, a hedge,
// a pipe) is drawn as arms toward its neighbours of the same code, each a program of the class `arm` turned there, the stand-in arms until it
// is ready; read without trusting, repaired by the name in memory for the universes of before, never read by the kernel (a fence stays a
// wall). The Genesis says it, the ModelDirector asks the Landscaper for the arm, whose checks want it to join the next tile's.

import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { alignByName, alignErrors, alignKind, armYaw, isLine, lineArms, lineShape, readAlign, SIDES, withAlignByName } from '../src/kernel/align';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { bundledFiles } from '../src/kernel/bundle';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { HOLE_CELLS, InlineRunner, runForm, type FormRequest, type FormResult, type FormRunner } from '../src/kernel/forms';
import { Validator } from '../src/kernel/validator';
import { toPalette } from '../src/kernel/agents/genesis';
import { ARM_CHECK, checkProgram } from '../src/kernel/agents/sculptor';
import { classOf } from '../src/mj/classes';
import { formMeshes } from '../src/render/formmeshes';
import { buildChunk, chunkInput, chunkSig, chunkView } from '../src/render/terrain';
import { answerChunk, CHUNK_MARGIN, chunkArrays, inputSource, WALL_H, type ChunkArrays, type ChunkInput } from '../src/render/terrainmesh';
import type { FileMap, TerrainDef } from '../src/kernel/types';

const TERRAINS = 'modules/world.terrain/manifest.json';
const ARMS = ['arm-rails', 'arm-fence', 'arm-railing', 'arm-hedge', 'arm-pipe'];

// ---------------------------------------------------------------------------------------------------------- a place drawn from a copy

/** The colours of a test palette, lit as plain numbers. */
const RGB: Record<string, number[]> = { '': [0.5, 0.5, 0.5], '#735638': [0.4, 0.3, 0.2], '#6b4a2e': [0.4, 0.3, 0.2], '#a7adb3': [0.7, 0.7, 0.7], '#5b4330': [0.35, 0.25, 0.2], '#55aa44': [0.3, 0.6, 0.25], '#7a5a34': [0.45, 0.35, 0.2], '#8a8a8a': [0.54, 0.54, 0.54], '#d8a040': [0.8, 0.6, 0.25], '#9c958c': [0.6, 0.58, 0.55] };

/** A test place: its rows, what each code is (layer, colour, inset, line), whose models are ready with how many seeds. */
function place(rows: string[], palette: ChunkInput['palette'], seeds: Array<[string, number]> = []): ChunkArrays {
  const S = rows.length, M = CHUNK_MARGIN, w = S + 2 * M;
  const codes = new Array<string>(w * w).fill('');
  rows.forEach((row, r) => [...row].forEach((ch, c) => (codes[(r + M) * w + c + M] = ch)));
  const input: ChunkInput = { S, cx: 0, cy: 0, tiles: rows.join(''), cells: HOLE_CELLS, palette, rgb: RGB, x0: -M, z0: -M, w, codes, ground: new Float64Array(w * w), holes: [], ready: seeds.map(([c]) => c), ...(seeds.length ? { tileSeeds: seeds } : {}) };
  return chunkArrays(inputSource(structuredClone(input)));
}

const G: ChunkInput['palette'][number] = ['g', 'ground', '#55aa44'];
const FENCE: ChunkInput['palette'][number] = ['c', 'wall', '#7a5a34', undefined, undefined, undefined, 'fence'];
const WALL: ChunkInput['palette'][number] = ['h', 'wall', '#8a8a8a'];
const DOOR: ChunkInput['palette'][number] = ['d', 'door', '#d8a040'];
const RAILS: ChunkInput['palette'][number] = ['x', 'ground', '#9c958c', undefined, undefined, 0.06, 'rails'];

/** The highest point of a mesh's arrays. */
const top = (a?: { position: Float32Array }) => (a ? Math.max(...Array.from(a.position).filter((_, i) => i % 3 === 1)) : -Infinity);

describe('i bracci di una linea (T549)', () => {
  it('un braccio verso ogni vicino dello stesso codice: dritto, curva, incrocio a T, croce; la fine il suo e l’opposto; da sola due opposti', () => {
    // SIDES: east, west, south, north.
    expect(lineArms([true, true, false, false], 0)).toEqual([0, 1]);
    expect(lineShape([true, true, false, false])).toBe('straight');
    expect(lineArms([true, false, true, false], 0)).toEqual([0, 2]);
    expect(lineShape([true, false, true, false])).toBe('curve');
    expect(lineArms([true, true, false, true], 0)).toEqual([0, 1, 3]);
    expect(lineShape([true, true, false, true])).toBe('junction');
    expect(lineArms([true, true, true, true], 0)).toEqual([0, 1, 2, 3]);
    expect(lineArms([false, false, true, false], 0)).toEqual([2, 3]);
    expect(lineShape([false, false, true, false])).toBe('end');
    expect(lineArms([false, false, false, false], 0)).toEqual([0, 1]);
    expect(lineArms([false, false, false, false], 1)).toEqual([2, 3]);
    // The turn points the model's front (three's +z) to the side: (sin θ, cos θ) is (dx, dz).
    for (let s = 0; s < 4; s++) {
      const v = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), armYaw(s));
      expect(v.x).toBeCloseTo(SIDES[s]![0], 9);
      expect(v.z).toBeCloseTo(SIDES[s]![1], 9);
    }
  });

  it('la staccionata coi bracci pronti: istanze girate verso i vicini, nel mezzo del braccio, a scala 1; niente muro alto; sta sul prato', () => {
    const rows = ['ggggg', 'gcccg', 'gcggg', 'ggggg', 'ggggg'];
    const out = place(rows, [G, FENCE], [['c', 3]]);
    // (1,1) a curve east and south, (2,1) straight, (3,1) an end (west and its opposite), (1,2) an end (north and its opposite).
    expect(out.instances).toHaveLength(8);
    expect(out.instances.every((i) => i.code === 'c' && i.scale === 1 && i.seed >= 0 && i.seed < 3)).toBe(true);
    const at = (x: number, z: number) => out.instances.filter((i) => i.x === x && Math.abs(i.z - z) < 1e-9);
    // The east arm of (2,1), the west arm of (3,1) toward it, and the arm of that end past it, to its edge.
    expect(at(2.75, 1.5).map((i) => i.yaw)).toEqual([Math.PI / 2]);
    expect(at(3.25, 1.5)[0]!.yaw).toBeCloseTo(-Math.PI / 2, 9);
    expect(at(3.75, 1.5)[0]!.yaw).toBeCloseTo(Math.PI / 2, 9);
    expect(out.instances.find((i) => i.x === 1.5 && i.z === 1.75)!.yaw).toBeCloseTo(0, 9);
    expect(out.instances.find((i) => i.x === 1.5 && i.z === 2.25)!.yaw).toBeCloseTo(Math.PI, 9);
    // The wall's box is gone: nothing solid but the arms, which are instances.
    expect(out.solid).toBeUndefined();
    // The top of a fence tile is the meadow's: its part (the ink) and its colour.
    const pos = out.ground.position, part = out.ground.part, nor = out.ground.normal;
    const parts = new Set<number>();
    for (let v = 0; v < pos.length / 3; v++) if (nor[v * 3 + 1] === 1 && pos[v * 3]! >= 1 && pos[v * 3]! <= 2 && pos[v * 3 + 2]! >= 1 && pos[v * 3 + 2]! <= 2) parts.add(part[v]!);
    expect([...parts]).toEqual([1]);
  });

  it('senza modello pronto i bracci sostitutivi, bassi come una staccionata; senza la linea il muro alto di prima', () => {
    const rows = ['ggggg', 'gcccg', 'ggggg', 'ggggg', 'ggggg'];
    const stand = place(rows, [G, FENCE]);
    expect(stand.instances).toHaveLength(0);
    expect(top(stand.solid)).toBeGreaterThan(0.6);
    expect(top(stand.solid)).toBeLessThan(0.75);
    const wall = place(rows, [G, ['c', 'wall', '#7a5a34']]);
    expect(top(wall.solid)).toBeCloseTo(WALL_H, 6);
  });

  it('un cancello nella staccionata non ha architrave; fra due muri sì', () => {
    const gate = place(['ggggg', 'gcdcg', 'ggggg', 'ggggg', 'ggggg'], [G, FENCE, DOOR], [['c', 3]]);
    expect(gate.solid).toBeUndefined();
    const door = place(['ggggg', 'ghdhg', 'ggggg', 'ggggg', 'ggggg'], [G, WALL, DOOR]);
    expect(top(door.solid)).toBeCloseTo(WALL_H, 6);
  });

  it('i binari stanno sulla massicciata, col suo rientro; i sostitutivi sono traversine e rotaie', () => {
    const rows = ['ggggg', 'xxxxx', 'ggggg', 'ggggg', 'ggggg'];
    const ready = place(rows, [G, RAILS], [['x', 3]]);
    expect(ready.instances).toHaveLength(10);
    expect(ready.instances.every((i) => i.y === 0.06)).toBe(true);
    const stand = place(rows, [G, RAILS]);
    expect(top(stand.solid)).toBeCloseTo(0.16, 6);
  });
});

// ---------------------------------------------------------------------------------------------------------- what a terrain says

describe('ciò che un terreno dice del suo allineamento (T549)', () => {
  it('si legge senza fidarsi; il validatore vuole line o none, una linea solo su suolo, muro o vegetazione, mai su g né su p', () => {
    expect(readAlign('line')).toBe('line');
    expect(readAlign('none')).toBe('none');
    expect(readAlign('Line')).toBeUndefined();
    expect(readAlign(1)).toBeUndefined();
    expect(alignErrors('c', { layer: 'wall', align: 'line' })).toEqual([]);
    expect(alignErrors('c', { layer: 'wall', align: 'curve' })).toHaveLength(1);
    expect(alignErrors('w', { layer: 'liquid', align: 'line' })).toHaveLength(1);
    expect(alignErrors('g', { layer: 'ground', align: 'line' })).toHaveLength(1);
    expect(alignErrors('p', { layer: 'ground', align: 'line' })).toHaveLength(1);
    expect(alignErrors('f', { layer: 'floor', align: 'none' })).toEqual([]);
    const v = new Validator({ check: () => undefined } as never);
    const man = JSON.parse(bundledFiles[TERRAINS]!);
    man.tiles.w.align = 'line';
    expect(v.parseManifest(TERRAINS, JSON.stringify(man)).errors.join(' ')).toMatch(/align "line" solo su/);
    expect(v.parseManifest(TERRAINS, bundledFiles[TERRAINS]!).errors).toEqual([]);
  });

  it('il nome dice la linea: binari, staccionata, cancellata, siepe, tubi; mai un muro, un sentiero, una palizzata', () => {
    expect(alignKind({ name: 'binari', layer: 'ground' }, 'x')).toBe('rails');
    expect(alignKind({ name: 'binari', layer: 'wall' }, 'x')).toBeUndefined();
    expect(alignKind({ name: 'staccionata del corral', layer: 'wall' }, 'c')).toBe('fence');
    expect(alignKind({ name: 'cancellata di ferro', layer: 'wall' }, 'c')).toBe('railing');
    expect(alignKind({ name: 'siepe', layer: 'vegetation' }, 'j')).toBe('hedge');
    expect(alignKind({ name: 'tubature di rame', layer: 'wall' }, 'u')).toBe('pipe');
    expect(alignKind({ name: 'railway', layer: 'ground' }, 'x')).toBe('rails');
    expect(alignKind({ name: 'recinto di pietra', layer: 'wall' }, 'c')).toBeUndefined();
    expect(alignKind({ name: 'muro di mattoni', layer: 'wall' }, 'q')).toBeUndefined();
    expect(alignKind({ name: 'palizzata', layer: 'wall' }, 'c')).toBeUndefined();
    expect(alignKind({ name: 'pista battuta', layer: 'ground' }, 'p')).toBeUndefined();
    expect(alignKind({ name: 'binari', layer: 'ground' }, 'g')).toBeUndefined();
  });

  it('la riparazione dal nome, in memoria: il braccio del seme dove la libreria lo ha, mai su ciò che dice none o ha già il suo braccio', () => {
    const arm = (m: string) => ARMS.includes(m) || m === 'terreno-binari';
    const p: Record<string, TerrainDef> = {
      g: { name: 'marciapiede', color: '#b8b0a2', solid: false, layer: 'ground' },
      a: { name: 'binari', color: '#555555', solid: false, layer: 'ground' },
      j: { name: 'siepe', color: '#2f6a2a', solid: true, layer: 'vegetation', model: 'bush' },
      c: { name: 'cancellata', color: '#333333', solid: true, layer: 'wall', align: 'none' },
      e: { name: 'binari morti', color: '#555555', solid: false, layer: 'ground', model: 'terreno-binari' },
      t: { name: 'platani', color: '#2f6a2a', solid: true, layer: 'vegetation', model: 'tree' },
    };
    const out = withAlignByName(p, arm);
    expect(out.a).toMatchObject({ align: 'line', model: 'arm-rails' });
    expect(out.j).toMatchObject({ align: 'line', model: 'arm-hedge' });
    expect(out.c).toBe(p.c);
    expect(out.e).toMatchObject({ align: 'line', model: 'terreno-binari' });
    expect(out.t).toBe(p.t);
    expect(out.g).toBe(p.g);
    // A copy: the terrain said is not touched; without the seed's arms nothing.
    expect(p.a!.align).toBeUndefined();
    expect(withAlignByName(p, () => false)).toBe(p);
    expect(alignByName({ name: 'staccionata', layer: 'wall', align: 'line' }, 'c', arm)).toEqual({ align: 'line', model: 'arm-fence' });
    expect(isLine(out.a, 'a')).toBe(true);
    expect(isLine({ ...out.a!, layer: 'floor' }, 'a')).toBe(false);
  });

  it('la Genesi lo scrive dove il Cartografo lo dice, col braccio da scolpire; mai su g', () => {
    const pal = toPalette([
      { code: 'g', name: 'prato', description: 'erba', color: '#55aa44', layer: 'ground', solid: false, speed: 1, align: 'line' },
      { code: 'c', name: 'Staccionata di betulla', description: 'pali bianchi', color: '#ddddcc', layer: 'wall', solid: true, speed: 1, align: 'line' },
      { code: 'x', name: 'binari', description: 'rotaie sulla ghiaia', color: '#666666', layer: 'ground', solid: false, speed: 1, align: 'line' },
      { code: 'w', name: 'fiume', description: 'acqua', color: '#3366cc', layer: 'liquid', solid: true, speed: 1, align: 'line' },
    ] as Parameters<typeof toPalette>[0]);
    expect(pal.g!.align).toBeUndefined();
    expect(pal.c).toMatchObject({ align: 'line', model: 'terreno-staccionata-di-betulla' });
    expect(pal.x).toMatchObject({ align: 'line', model: 'terreno-binari' });
    expect(pal.w!.align).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------------------------------------- the Landscaper's arm

describe('il braccio del Paesaggista (T549)', () => {
  it('i bracci del seme passano a ogni seme: dal mezzo al bordo, il bordo uguale da tutte e due le parti e a ogni seme, sotto i triangoli', () => {
    for (const id of ARMS) {
      const c = checkProgram(bundledFiles[`models/${id}.xml`]!, classOf('arm')!);
      expect(c.error, id).toBeUndefined();
    }
    expect(ARM_CHECK.seeds).toBe(3);
  });

  it('un braccio che non arriva al bordo, storto o che cambia il bordo col seme torna con il motivo', () => {
    const cls = classOf('arm')!;
    const short = '<sequence values="BN" size="20 10 6"><color symbol="N" value="8b6a42"/><box at="9.5 3 0" size="2 7 4" color="N"/></sequence>';
    expect(checkProgram(short, cls).error).toMatch(/non arriva al bordo/);
    const crooked = '<sequence values="BN" size="20 10 6"><color symbol="N" value="8b6a42"/><box at="6 4.5 0" size="2 10 4" color="N"/></sequence>';
    expect(checkProgram(crooked, cls).error).toMatch(/gemella/);
    const wobbly = '<sequence values="BNV" size="20 10 6"><color symbol="N" value="8b6a42"/><color symbol="V" hidden="True"/><box at="9.5 4.5 0" size="2 10 4" color="N"/><box at="9.5 9 4" size="2 1 1" color="V"/><prl in="V" out="N" p="0.5" steps="1"/><all in="V" out="B"/></sequence>';
    expect(checkProgram(wobbly, cls).error).toMatch(/cambia col seme|gemella/);
  });

  it('il seme: la staccionata è una linea col braccio della staccionata, e resta un muro che non si attraversa', async () => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(k.palette.c).toMatchObject({ align: 'line', model: 'arm-fence', solid: true, layer: 'wall' });
    expect(k.isArmModel('arm-fence')).toBe(true);
    expect(k.isArmModel('cover-tuft')).toBe(false);
    for (const id of ARMS) expect(k.forms.classOf(id).id).toBe('arm');
    // The seed's arms are there: the director asks for nothing of them.
    expect(k.sculpting.missing().some((r) => ARMS.includes(r.id))).toBe(false);
  }, 60_000);

  it('un universo di prima: binari e siepe allineati dal nome, in memoria; il braccio che manca va al Paesaggista con la classe arm', async () => {
    const man = JSON.parse(bundledFiles[TERRAINS]!);
    for (const t of Object.values<TerrainDef>(man.tiles)) delete t.align;
    delete man.tiles.c.model;
    man.tiles.j.name = 'siepe di bosso';
    man.tiles.a = { name: 'binari', color: '#5a5550', solid: false, layer: 'ground' };
    man.tiles.u = { name: 'tubatura', color: '#6f7f74', solid: true, layer: 'wall', align: 'line', model: 'terreno-tubatura' };
    const files: FileMap = { ...bundledFiles, [TERRAINS]: JSON.stringify(man, null, 2) + '\n' };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
    expect(k.palette.a).toMatchObject({ align: 'line', model: 'arm-rails' });
    expect(k.palette.j).toMatchObject({ align: 'line', model: 'arm-hedge' });
    expect(k.palette.c).toMatchObject({ align: 'line', model: 'arm-fence' });
    expect(JSON.parse(k.repo.working[TERRAINS]!).tiles.a.align).toBeUndefined();
    const req = k.sculpting.missing().find((r) => r.id === 'terreno-tubatura');
    expect(req).toMatchObject({ classe: 'arm', nome: 'tubatura' });
    expect(req!.contesto).toContain('turns one arm');
  }, 60_000);
});

// ---------------------------------------------------------------------------------------------------------- page and worker

const digest = (a: ArrayBufferView) => createHash('sha256').update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)).digest('hex');

/** What a place's group is, child by child: what it is, its attributes' bytes, its instances. */
function print(group: THREE.Group): string[] {
  return group.children.map((o) => {
    const m = o as THREE.Mesh;
    if (o instanceof THREE.InstancedMesh) return `${o.type} ${o.count} ${digest(o.instanceMatrix.array as Float32Array)}`;
    return `${o.type} ${Object.entries(m.geometry.attributes).map(([n, a]) => `${n}:${digest((a as THREE.BufferAttribute).array as ArrayBufferView)}`).join(' ')}`;
  });
}

/** The arms with their meshes, as the browser's worker makes them: in Node a form has only its grid. */
class Meshing implements FormRunner {
  private inline = new InlineRunner();
  async run(q: FormRequest): Promise<FormResult> {
    if (!q.model || !ARMS.includes(q.model)) return this.inline.run(q);
    const r = runForm(q);
    const { model: _m, finished: _f, ...result } = r;
    return { ...result, meshes: formMeshes(r, q) };
  }
}

function throughWorker(k: Kernel, ch: Chunk): THREE.Group {
  const { answer, transfer } = answerChunk(3, structuredClone(chunkInput(k, ch)));
  if (!answer.ok) throw new Error(answer.error);
  return chunkView(k, ch, structuredClone(answer, { transfer }).arrays, chunkSig(k, ch))!.group;
}

describe('le linee nel worker del terreno (T549)', () => {
  it('sono quelle della pagina byte per byte, coi bracci pronti e coi sostitutivi, anche oltre il bordo del luogo', async () => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels(), forms: new Meshing() });
    for (let i = 0; i < 200 && ![...k.chunks.values()].some((c) => c.stage === 'planned'); i++) {
      k.tick(1 / 60);
      await new Promise((r) => setTimeout(r, 5));
    }
    const S = k.config.chunkSize;
    const ch = [...k.chunks.values()].find((c) => k.chunks.has(`${c.cx + 1},${c.cy}`))!;
    const east = k.chunks.get(`${ch.cx + 1},${ch.cy}`)!;
    // A fence along a row across the edge into the place east, a branch down it, a gate in it.
    const row = 4;
    const t = [...ch.tiles];
    for (let c = 6; c < S; c++) t[row * S + c] = 'c';
    for (let r = row; r < row + 4; r++) t[r * S + 9] = 'c';
    t[row * S + 12] = 'd';
    ch.tiles = t.join('');
    ch.version++;
    const e = [...east.tiles];
    for (let c = 0; c < 3; c++) e[row * S + c] = 'c';
    east.tiles = e.join('');
    east.version++;
    expect(print(throughWorker(k, ch))).toEqual(print(buildChunk(k, ch).group));
    for (let s = 1; s <= k.forms.seedsOf('arm-fence'); s++) await k.forms.wait('arm-fence', s);
    k.tick(1 / 60);
    const page = buildChunk(k, ch).group;
    expect(print(throughWorker(k, ch))).toEqual(print(page));
    expect(page.children.some((o) => o instanceof THREE.InstancedMesh)).toBe(true);
    expect(print(throughWorker(k, east))).toEqual(print(buildChunk(k, east).group));
  }, 120_000);
});
