// The line of sight (T783, ADR-0433): `world.los` and `world.cast`. First the pure line (src/kernel/sight.ts) on worlds drawn by hand, tile by tile
// and voxel by voxel, then the kernel's on a real world: a wall with a window, a door that opens, a thing that does not hide itself, the storeys,
// what a tag meets. What it refuses to do is in `sicurezza/mira.test.ts` (V-075).

import { beforeAll, describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { LUA_LIMITS } from '../src/kernel/contract';
import type { FormComp } from '../src/kernel/forms';
import type { Kernel } from '../src/kernel/kernel';
import { flatRelief } from '../src/kernel/relief';
import { SIGHT_HEIGHT, sightLine, TILE_TALL, type SightForm, type SightTile, type SightWorld } from '../src/kernel/sight';
import { bootWith } from './eventi';
import { DT, develop } from './world';

// ------------------------------------------------------------------------------------------------------------------------------- the pure line

/** A world of rows of characters: `.` the ground, `#` a wall, a digit so many quarters of a tile of rise, a space no place. */
function drawn(rows: string[], more: Record<string, Partial<SightTile>> = {}, forms: SightForm[] = []): SightWorld {
  return {
    tile: (c, r) => {
      const ch = rows[r]?.[c];
      if (ch === undefined || ch === ' ') return undefined;
      const ground = /\d/.test(ch) ? Number(ch) * 0.25 : 0;
      return { ground, ...(ch === '#' ? { top: ground + TILE_TALL } : {}), ...more[ch] };
    },
    forms: () => forms,
  };
}
const see = (w: SightWorld, x0: number, y0: number, x1: number, y1: number, z0 = 0, z1 = 0, through?: Set<number>) => sightLine(w, { x: x0, y: y0, z: z0 + SIGHT_HEIGHT }, { x: x1, y: y1, z: z1 + SIGHT_HEIGHT }, through);
const eye = (w: SightWorld, x: number, y: number) => (w.tile(Math.floor(x), Math.floor(y))?.ground ?? 0);
const seen = (w: SightWorld, x0: number, y0: number, x1: number, y1: number) => see(w, x0, y0, x1, y1, eye(w, x0, y0), eye(w, x1, y1)).hit === undefined;

/** A form of one storey at 16 voxels a tile, `X` by `Y` columns, each with the runs of solid `at` gives it. */
function form(o: { id?: number; x: number; y: number; yaw?: number; X: number; Y: number; base?: number; stand?: number }, at: (x: number, y: number) => Array<[from: number, to: number]>, hole?: (x: number, y: number) => boolean): SightForm {
  const start = [0], z: number[] = [], base: number[] = [], dug: number[] = [];
  for (let i = 0; i < o.X * o.Y; i++) {
    const x = i % o.X, y = Math.floor(i / o.X);
    const runs = at(x, y);
    if (!runs.length || runs[0][0] > 0) z.push(0), base.push(0);
    for (const [from, to] of runs) z.push(to), base.push(from);
    start.push(z.length);
    dug.push(hole?.(x, y) ? 1 : 0);
  }
  return { id: o.id ?? 7, x: o.x, y: o.y, yaw: o.yaw ?? 0, stand: o.stand ?? 0, vpt: 16, base: o.base ?? 0, X: o.X, Y: o.Y, levels: { start, z, base }, ...(hole ? { hole: dug } : {}) };
}

describe('the line on the tiles', () => {
  it('stops just before a wall, says the ground, and goes to its end where nothing is', () => {
    const w = drawn(['........', '....#...', '........']);
    const hit = see(w, 0.5, 1.5, 7.5, 1.5);
    expect(hit.hit).toBe('ground');
    const x = 0.5 + 7 * hit.at;
    expect(x).toBeGreaterThan(3.9);
    expect(x).toBeLessThan(4);
    expect(see(w, 0.5, 0.5, 7.5, 0.5)).toMatchObject({ at: 1, tiles: 8 });
    expect(see(w, 0.5, 0.5, 7.5, 0.5).hit).toBeUndefined();
    // Aslant, past the corner of the wall and into it.
    expect(seen(w, 3.2, 1.5, 4.5, 2.5)).toBe(true);
    expect(seen(w, 0.5, 0.5, 6.5, 2.5)).toBe(false);
  });

  it('sees the same from its two ends, also across the corners: one wall beside is grazed, two leave no way', () => {
    const grazed = drawn(['..', '#.']), shut = drawn(['.#', '#.']);
    for (const [a, b] of [[0.5, 1.5], [1.5, 0.5]] as const) {
      expect(seen(grazed, a, a, b, b), 'grazed').toBe(true);
      expect(seen(shut, a, a, b, b), 'shut').toBe(false);
    }
    // Everywhere in a drawn world, whatever the two points.
    const rows = ['..#....1', '.#..2...', '...##..3', '1..#....', '....#.#.', '.2......'];
    const w = drawn(rows);
    let lines = 0, open = 0;
    for (let i = 0; i < 48; i++)
      for (let j = i + 1; j < 48; j++) {
        const [x0, y0, x1, y1] = [(i % 8) + 0.5, Math.floor(i / 8) + 0.5, (j % 8) + 0.5, Math.floor(j / 8) + 0.5];
        if (rows[Math.floor(y0)][Math.floor(x0)] === '#' || rows[Math.floor(y1)][Math.floor(x1)] === '#') continue;
        lines++;
        const there = seen(w, x0, y0, x1, y1);
        open += there ? 1 : 0;
        expect(seen(w, x1, y1, x0, y0), `${x0},${y0} → ${x1},${y1}`).toBe(there);
      }
    expect(lines).toBeGreaterThan(500);
    expect(open).toBeGreaterThan(lines / 5);
    expect(open).toBeLessThan((lines * 4) / 5);
  });

  it('goes along a slope, and a crest hides what is behind it; over a wall from high enough', () => {
    expect(seen(drawn(['0123456']), 0.5, 0.5, 6.5, 0.5), 'an even slope').toBe(true);
    expect(seen(drawn(['0044400']), 0.5, 0.5, 6.5, 0.5), 'a crest a tile high').toBe(false);
    expect(seen(drawn(['0022200']), 0.5, 0.5, 6.5, 0.5), 'half a tile hides nobody').toBe(true);
    // Down from the crest one sees what is far, not what stands under the cliff; from its edge, that too.
    expect(seen(drawn(['4440000']), 0.5, 0.5, 6.5, 0.5)).toBe(true);
    expect(seen(drawn(['4440000']), 0.5, 0.5, 3.5, 0.5)).toBe(false);
    expect(seen(drawn(['4440000']), 2.5, 0.5, 3.5, 0.5)).toBe(true);
    expect(see(drawn(['..#..']), 0.5, 0.5, 4.5, 0.5, TILE_TALL, TILE_TALL).hit).toBeUndefined();
    expect(see(drawn(['..#..']), 0.5, 0.5, 4.5, 0.5, 1, 1).hit).toBe('ground');
  });

  it('stops where the places end', () => {
    const hit = see(drawn(['.... ...']), 0.5, 0.5, 7.5, 0.5);
    expect(hit.hit).toBe('edge');
    expect(0.5 + 7 * hit.at).toBeGreaterThan(3.9);
  });

  it('a deck stops who looks up through it and nobody on it or under it; a pillar does', () => {
    const w = drawn(['..DDD..', '..DPD..'], { D: { deck: [1.75, 2] }, P: { deck: [1.75, 2], pillar: true } });
    expect(see(w, 0.5, 0.5, 6.5, 0.5).hit, 'under').toBeUndefined();
    expect(see(w, 2.5, 0.5, 4.5, 0.5, 2, 2).hit, 'on it').toBeUndefined();
    expect(see(w, 0.5, 0.5, 4.5, 0.5, 0, 2).hit, 'up through it').toBe('ground');
    expect(see(w, 0.5, 1.5, 6.5, 1.5).hit, 'the pillar').toBe('ground');
    // Over the pillar, on the deck, the pillar does not count.
    expect(see(w, 2.5, 1.5, 4.5, 1.5, 2, 2).hit).toBeUndefined();
  });

  it('under the ground it goes along a bore and not through the earth', () => {
    const w = drawn(['BBBBB', '..BB.'], { B: { ground: 3, bores: [[0, 1.25]] }, '.': { ground: 3 } });
    expect(see(w, 0.5, 0.5, 4.5, 0.5).hit).toBeUndefined();
    expect(see(w, 2.5, 1.5, 4.5, 1.5).hit).toBe('ground');
    expect(see(w, 0.5, 0.5, 4.5, 0.5, 0, 3).hit, 'up through the vault').toBe('ground');
  });
});

describe('the line in the voxels', () => {
  const flat = ['.......', '.......', '.......', '.......', '.......'];
  // A wall 2 voxels thick across the middle of a grid 48 × 48 (3 × 3 tiles), 32 high, with a window at the height of the eyes in its middle column of tiles.
  const wall = (x: number, y: number): Array<[number, number]> => (x < 23 || x > 24 ? [] : y >= 16 && y < 32 ? [[0, 6], [16, 32]] : [[0, 32]]);

  it('through the window and not through the wall; over what is low, not under what hangs to the ground', () => {
    const w = drawn(flat, {}, [form({ x: 3.5, y: 2.5, X: 48, Y: 48 }, wall)]);
    expect(see(w, 0.5, 2.5, 6.5, 2.5).hit, 'the window').toBeUndefined();
    const hit = see(w, 0.5, 1.5, 6.5, 1.5);
    expect(hit).toMatchObject({ hit: 'thing', id: 7 });
    // It stops in the open, a voxel from the wall.
    expect(0.5 + 6 * hit.at).toBeGreaterThan(3.3);
    expect(0.5 + 6 * hit.at).toBeLessThan(3.5 - 1 / 16 + 1e-9);
    const low = (h: number) => see(drawn(flat, {}, [form({ x: 3.5, y: 2.5, X: 16, Y: 16 }, () => [[0, h]])]), 0.5, 2.5, 6.5, 2.5).hit;
    expect(low(9), 'a bench').toBeUndefined();
    expect(low(10), 'as high as the eyes').toBe('thing');
    expect(low(0)).toBeUndefined();
  });

  it('turned as the form is turned, to the voxel', () => {
    // The same wall a quarter turned: it now lies along the line, and stands across the other one.
    const w = drawn(flat, {}, [form({ x: 3.5, y: 2.5, yaw: Math.PI / 2, X: 48, Y: 48 }, wall)]);
    expect(see(w, 0.5, 1.5, 6.5, 1.5).hit).toBeUndefined();
    expect(see(w, 2.6, 0.2, 2.6, 4.8).hit).toBe('thing');
    expect(see(w, 3.5, 0.2, 3.5, 4.8).hit, 'the window').toBeUndefined();
    // A post one voxel wide is met by every line through it, wherever it comes from.
    const post = drawn(flat, {}, [form({ x: 3.5, y: 2.5, X: 17, Y: 17 }, (x, y) => (x === 8 && y === 8 ? [[0, 32]] : []))]);
    for (let a = 0; a < 64; a++) {
      const t = (a / 64) * 2 * Math.PI, c = Math.cos(t) * 2, s = Math.sin(t) * 2;
      expect(see(post, 3.5 + c, 2.5 + s, 3.5 - c, 2.5 - s).hit, `from ${a}`).toBe('thing');
    }
  });

  it('who stands at an end does not hide itself; the nearest of two stops it; from inside it goes nowhere', () => {
    const [a, b] = [form({ id: 1, x: 2.5, y: 2.5, X: 16, Y: 16 }, () => [[0, 32]]), form({ id: 2, x: 5.5, y: 2.5, X: 16, Y: 16 }, () => [[0, 32]])];
    const w = drawn(flat, {}, [b, a]);
    expect(see(w, 0.5, 2.5, 6.9, 2.5)).toMatchObject({ hit: 'thing', id: 1 });
    expect(see(w, 0.5, 2.5, 6.9, 2.5, 0, 0, new Set([1]))).toMatchObject({ hit: 'thing', id: 2 });
    expect(see(w, 2.5, 2.5, 5.5, 2.5, 0, 0, new Set([1, 2])).hit).toBeUndefined();
    expect(see(w, 2.5, 2.5, 4, 2.5)).toMatchObject({ at: 0, id: 1 });
  });

  it('in a cellar the voxels say what stops it, and the earth around it', () => {
    // Three tiles dug a tile and a half down (24 voxels under the ground), a partition across the middle with a doorway in its northern half.
    const cellar = form({ x: 3.5, y: 2.5, X: 48, Y: 48, base: 24, stand: 2 }, (x, y) => [[0, 2], ...(x === 24 && y >= 24 ? ([[2, 22]] as Array<[number, number]>) : []), [22, 24]], () => true);
    const w = drawn(flat.map((r) => r.replace(/\./g, '8')), {}, [cellar]);
    const down = 2 - 22 / 16;
    expect(see(w, 2.5, 1.5, 4.5, 1.5, down, down).hit, 'the doorway').toBeUndefined();
    expect(see(w, 2.5, 3.5, 4.5, 3.5, down, down).hit, 'the partition').toBe('thing');
    expect(see(w, 2.5, 1.5, 6.5, 1.5, down, down).hit, 'the earth').toBe('ground');
    expect(see(w, 2.5, 1.5, 4.5, 1.5, down, 2).hit, 'up through the floor').toBe('thing');
  });
});

// --------------------------------------------------------------------------------------------------------------------------- the kernel's

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color = 'S') =>
  `  <box at="${(x0 + x1) / 2} ${(y0 + y1) / 2} ${z0}" size="${x1 - x0 + 1} ${y1 - y0 + 1} ${z1 - z0 + 1}" color="${color}"/>`;
// A wall of a structure (5 × 5 × 4 tiles at 20 voxels a tile) across its middle, three tiles high, a window in its northern part, a door that opens in its middle.
const WALL = `<sequence values="BSD" name="Muro">
  <color symbol="S" value="8a8070" name="pietra"/>
  <color symbol="D" value="6a4a2a" name="porta"/>
${[box(48, 51, 0, 9, 0, 59), box(48, 51, 10, 29, 0, 5), box(48, 51, 10, 29, 24, 59), box(48, 51, 30, 39, 0, 59), box(48, 51, 60, 99, 0, 59), box(48, 51, 40, 59, 36, 59), box(48, 51, 40, 59, 0, 35, 'D')].join('\n')}
  <action name="open" label="Apri">
    <all in="D" out="B"/>
  </action>
</sequence>`;

// A floor two tiles up, on a wall across the middle: under it one meets the wall, over it nothing.
const TERRACE = `<sequence values="BS" name="Terrazza">
  <color symbol="S" value="8a8070" name="pietra"/>
${[box(48, 51, 10, 89, 0, 39), box(10, 89, 10, 89, 40, 43)].join('\n')}
</sequence>`;

const files = () => {
  const index = JSON.parse(bundledFiles['models/index.json']!);
  index['muro-prova'] = { classe: 'structure', vpt: 20, nome: 'muro di prova' };
  index['terrazza-prova'] = { classe: 'structure', vpt: 20, nome: 'terrazza di prova' };
  const out: Record<string, string> = { ...bundledFiles, 'models/muro-prova.xml': WALL, 'models/terrazza-prova.xml': TERRACE, 'models/index.json': JSON.stringify(index) };
  out['modules/prova.uomo/manifest.json'] = JSON.stringify({ id: 'prova.uomo', name: 'Uomo', kind: 'entity', appearance: { glyph: 'u', color: '#ffffff' }, physics: { solid: false, radius: 0.3 }, tags: ['bersaglio'] });
  out['modules/prova.cippo/manifest.json'] = JSON.stringify({ id: 'prova.cippo', name: 'Cippo', kind: 'entity', appearance: { glyph: 'c', color: '#ffffff' }, physics: { solid: true, radius: 0.4 }, tags: ['cippo'] });
  return out;
};

describe('the line of the kernel', () => {
  let k: Kernel;
  /** The middle of a clear patch of flat ground, 13 × 5 tiles. */
  let cx: number, cy: number;
  const ids: number[] = [];
  const put = (module: string, x: number, y: number) => {
    const id = k.spawnModuleEntity(k.modules.get(module)!, x, y);
    ids.push(id);
    // Without a form it is all of its tile, as tall as a body.
    k.ecs.remove(id, 'form');
    k.tick(DT);
    return id;
  };
  const clear = () => {
    for (const id of ids.splice(0)) k.ecs.destroy(id);
    k.tick(DT);
  };

  beforeAll(async () => {
    k = await bootWith({}, files());
    // A flat land: the rises are drawn by hand above.
    const flatland = flatRelief();
    Object.defineProperty(k, 'relief', { get: () => flatland });
    await develop(k);
    k.carpet()!.active = false;
    // Nothing on the ground: only what a test puts there.
    for (const id of k.ecs.query('body')) if (id !== k.wandererEntity) k.ecs.destroy(id);
    k.tick(DT);
    const flat = (x: number, y: number) => {
      const g = k.groundAt(x + 0.5, y + 0.5);
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -6; dx <= 6; dx++) if (!k.chunkAt(x + dx, y + dy)?.plan || !k.free(x + dx + 0.5, y + dy + 0.5, 0.45) || !!k.lotAt(x + dx + 0.5, y + dy + 0.5) || k.groundAt(x + dx + 0.5, y + dy + 0.5) !== g) return false;
      return true;
    };
    for (let d = 0; d < 40 && cx === undefined; d++) for (let y = -d; y <= d && cx === undefined; y++) for (let x = -d; x <= d; x++) if (flat(x, y)) { cx = x + 0.5; cy = y + 0.5; break; }
    expect(cx).toBeDefined();
  }, 120_000);

  it('through the window of a wall, through its door once it is open, never through it', async () => {
    const id = k.spawnModuleEntity(k.modules.get('object.well')!, cx, cy, undefined, 'test#muro');
    ids.push(id);
    Object.assign(k.ecs.get(id, 'form') as FormComp, { model: 'muro-prova', seed: 1, yaw: 0 });
    expect((await k.forms.wait('muro-prova', 1))?.status).toBe('ready');
    k.tick(DT);
    // Rows of the wall: the window (voxels 10-29), the stone (30-39), the door (40-59).
    const row = (vy: number) => cy + (vy + 0.5 - 50) / 20;
    expect(k.sees(cx - 3, row(20), cx + 3, row(20)), 'the window').toBe(true);
    expect(k.sees(cx - 3, row(34), cx + 3, row(34)), 'the stone').toBe(false);
    expect(k.sees(cx - 3, row(50), cx + 3, row(50)), 'the door shut').toBe(false);
    const hit = k.castLine(cx - 3, row(50), 2, 0, 6)!;
    expect(hit).toMatchObject({ hit: 'thing', id });
    expect(hit.x).toBeGreaterThan(cx - 0.2);
    expect(hit.x).toBeLessThan(cx - 0.1 + 1e-9);
    expect(hit.d).toBeCloseTo(hit.x - (cx - 3), 9);
    // A body passes neither, whatever one sees (rule 10).
    expect(k.free(cx, row(20), 0.2)).toBe(false);
    (k as unknown as { doModelAction(id: number, a: string): boolean }).doModelAction(id, 'open');
    k.tick(DT);
    expect(k.sees(cx - 3, row(50), cx + 3, row(50)), 'the door open').toBe(true);
    // Over the wall from its height and more; at its height, and at the height of the feet under it, no.
    const g = k.groundAt(cx, cy);
    expect(k.sees(cx - 3, row(34), cx + 3, row(34), g + 3, g + 3)).toBe(false);
    clear();
  });

  it('a thing without a form is a tile of it, and does not hide itself', () => {
    const id = put('prova.cippo', cx + 2, cy);
    expect(k.sees(cx, cy, cx + 4, cy)).toBe(false);
    expect(k.castLine(cx, cy, 1, 0, 4)).toMatchObject({ hit: 'thing', id });
    expect(k.sees(cx, cy, cx + 2, cy), 'to it').toBe(true);
    expect(k.sees(cx + 2, cy, cx + 4, cy), 'from it').toBe(true);
    // Not from a point beside its own.
    expect(k.sees(cx + 2.2, cy, cx + 4, cy)).toBe(false);
    clear();
  });

  it('with a tag it stops at the first who has it, solid or not, past the others; never at who it starts from', () => {
    const near = put('prova.uomo', cx + 2, cy + 0.1), far = put('prova.uomo', cx + 4, cy), stone = put('prova.cippo', cx + 5, cy);
    const hit = k.castLine(cx, cy, 5, 0, 8, 'bersaglio')!;
    expect(hit).toMatchObject({ hit: 'thing', id: near });
    // Where the line comes to its body, a disc of its radius.
    expect(hit.d).toBeCloseTo(2 - Math.sqrt(0.09 - 0.01), 6);
    expect(k.castLine(cx, cy, 1, 0, 8)).toMatchObject({ id: stone });
    expect(k.castLine(cx + 2, cy + 0.1, 1, 0, 8, 'bersaglio')).toMatchObject({ id: far });
    expect(k.castLine(cx, cy + 1, 1, 0, 6, 'bersaglio')).toMatchObject({ d: 6 });
    expect(k.castLine(cx, cy, 1, 0, 8, 'cippo')).toMatchObject({ id: stone });
    // One on the storey above is not met, nor hides anything.
    k.ecs.get(near, 'pos').z = k.groundAt(cx + 2, cy) + 3;
    expect(k.castLine(cx, cy, 1, 0, 3, 'bersaglio')!.hit).toBeUndefined();
    clear();
  });

  it('the ground stops it, and `d`, the point and the heights are of one line', () => {
    const { x, y } = { x: cx - 4, y: cy };
    const code = Object.entries(k.palette).find(([, t]) => t.solid && t.layer === 'wall')![0];
    const water = Object.entries(k.palette).find(([, t]) => t.solid && t.layer === 'liquid')![0];
    const col = Math.floor(cx + 1), row = Math.floor(cy);
    const was = k.tileAt(col, row)!;
    expect(k.setTile(col, row, code)).toBe(true);
    const hit = k.castLine(x, y, 3, 0, 9)!;
    expect(hit.hit).toBe('ground');
    expect(hit.id).toBeUndefined();
    expect(hit.x).toBeCloseTo(col - 0.02, 6);
    expect(hit.z).toBeCloseTo(k.groundAt(hit.x, hit.y), 6);
    expect(k.sees(x, y, hit.x, hit.y)).toBe(true);
    // Over the water one sees.
    k.setTile(col, row, water);
    expect(k.sees(x, y, cx + 4, y)).toBe(true);
    k.setTile(col, row, was);
  });

  it('on the storey over it the wall is not there: said, or of the wanderer who stands at the start', async () => {
    const id = k.spawnModuleEntity(k.modules.get('object.well')!, cx, cy, undefined, 'test#terrazza');
    ids.push(id);
    Object.assign(k.ecs.get(id, 'form') as FormComp, { model: 'terrazza-prova', seed: 1, yaw: 0 });
    expect((await k.forms.wait('terrazza-prova', 1))?.status).toBe('ready');
    k.tick(DT);
    const up = k.groundAt(cx, cy) + 2.2, line = [cx - 1.5, cy + 0.5, cx + 1.5, cy + 0.5] as const;
    expect(k.sees(...line), 'under it, the wall').toBe(false);
    expect(k.sees(...line, up, up), 'over it').toBe(true);
    expect(k.sees(...line, up), 'the end on the same floor').toBe(true);
    expect(k.sees(...line, up, k.groundAt(cx, cy)), 'down through the floor').toBe(false);
    const p = k.wandererPos(), at = k.wandererCarpet(), was = { ...p };
    Object.assign(p, { x: p.x + line[0] - at.x, y: p.y + line[1] - at.y, z: up });
    expect(k.sees(...line), 'the wanderer up there').toBe(true);
    // What flies keeps the storey it is given back.
    const shot = k.castLine(line[0], line[1], 1, 0, 1)!;
    expect(shot.z).toBeCloseTo(up, 6);
    expect(k.castLine(shot.x, shot.y, 1, 0, 2, undefined, shot.z)).toMatchObject({ d: 2 });
    expect(k.castLine(shot.x, shot.y, 1, 0, 2)).toMatchObject({ hit: 'thing', id });
    Object.assign(p, was);
    clear();
  });

  it('longer than its reach one sees nothing', () => {
    const reach = LUA_LIMITS.sight.reach.value;
    expect(k.sees(cx, cy, cx + reach + 1, cy)).toBe(false);
    expect(k.castLine(cx, cy, 1, 0, 1e9)!.d).toBeLessThanOrEqual(reach);
    for (const bad of [NaN, Infinity, '1', undefined, null]) {
      expect(k.sees(bad, cy, cx, cy)).toBe(false);
      expect(k.castLine(cx, cy, bad, 0, 4)).toBeUndefined();
      expect(k.castLine(cx, cy, 1, 0, bad)).toBeUndefined();
    }
    expect(k.castLine(cx, cy, 0, 0, 4)).toBeUndefined();
  });
});
