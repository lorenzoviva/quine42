// The real doors (T726, C4 of the chain of docs/design/catena-delle-scale.md § 5.3; ADR-0393; the author's D3 A of T696): the state of the
// doors of a complex on its instance (shut the homes and the rooms, open by day the portoni and the shops, a door of the hour turned only for
// its half of the day), the leaves out of the complex's grid in both their states, the collision of the two states and the ways that see
// every door open, nobody shut in, the furniture off what a leaf sweeps, E in front of a door, the porter at dusk, the save, the people who
// open and shut the doors on their way (a complex and a house the Sculptor made). Offline.

import { afterEach, describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { complexModelId } from '../src/kernel/complex';
import { Forms, groundOfForm, InlineRunner, runForm, walkIn, type FormResult } from '../src/kernel/forms';
import {
  doorGround,
  doorKey,
  doorOpen,
  doorPeriod,
  doorRuleOpen,
  freshFlips,
  goesThrough,
  isDayPeriod,
  isModelDoorKey,
  leafCells,
  leafColumns,
  leafRect,
  leafSweep,
  MODEL_DOOR,
  modelDoorBoxes,
  readDoorLeaves,
  readFlips,
  withDoor,
  type DoorLeaf,
  type LeafBox,
} from '../src/kernel/doors';
import { decodeForm, encodeForm } from '../src/session/formsDisk';
import { Kernel } from '../src/kernel/kernel';
import { MemoryChunks } from '../src/kernel/chunks';
import { memoryStore } from '../src/kernel/repo';
import { BODY_R } from '../src/kernel/forms';
import type { FileMap } from '../src/kernel/types';
import { asVillage, boot, bootComposing, DT, steady } from './world';

const forms = new Forms(new InlineRunner());
forms.load(bundledFiles);

describe('la regola e lo stato sull’istanza', () => {
  const home = { key: '1,2,0,1', type: 'front' as const };
  const portone = { key: '3,0,0,3', type: 'main' as const };
  it('chiuse le porte di casa e fra le stanze, aperti di giorno i portoni e le botteghe, chiusi di notte', () => {
    for (const day of [true, false]) {
      expect(doorRuleOpen('front', day)).toBe(false);
      expect(doorRuleOpen('inner', day)).toBe(false);
      expect(doorRuleOpen('terrace', day)).toBe(false);
      expect(doorRuleOpen('garage', day)).toBe(false);
      expect(doorRuleOpen('main', day)).toBe(day);
      expect(doorRuleOpen('shop', day)).toBe(day);
    }
    // The half of the day as `Kernel.daylight` has it: the world is born in the morning; under a still light always the day.
    expect(isDayPeriod(doorPeriod(0, 600))).toBe(true);
    expect(isDayPeriod(doorPeriod(200, 600))).toBe(true);
    expect(isDayPeriod(doorPeriod(400, 600))).toBe(false);
    expect(isDayPeriod(doorPeriod(600, 600))).toBe(true);
    expect(doorPeriod(400, 600, true)).toBe(0);
    expect(doorPeriod(NaN, 600)).toBe(0);
  });

  it('chi gira una porta la gira; una porta dell’ora solo per la sua metà del giorno', () => {
    const day = doorPeriod(0, 600), night = doorPeriod(400, 600);
    expect(doorOpen(home, undefined, day)).toBe(false);
    let flips = withDoor(undefined, home, true, day);
    expect(flips).toEqual([home.key]);
    expect(doorOpen(home, new Set(flips), night)).toBe(true);
    expect(withDoor(flips, home, false, day)).toBeUndefined();
    // A portone shut by day stays shut that day; at night the rule shuts it, the next day it is open again.
    flips = withDoor(undefined, portone, false, day);
    expect(flips).toEqual([`${portone.key}@${day}`]);
    expect(doorOpen(portone, new Set(flips), day)).toBe(false);
    expect(doorOpen(portone, new Set(flips), night)).toBe(false);
    expect(doorOpen(portone, new Set(flips), day + 2)).toBe(true);
    // A stamp of another half goes when a door is turned or the half is fresh.
    expect(withDoor(flips, home, true, night)).toEqual([home.key]);
    expect(freshFlips(flips, night)).toBeUndefined();
    expect(freshFlips(flips, day)).toEqual(flips);
  });

  it('dal salvataggio e dal filo solo chiavi che si leggono, ordinate, senza doppioni, entro il tetto', () => {
    expect(readFlips(['2,0,0,1', '1,0,0,3@4', '2,0,0,1', 'x', 7, '../a', '1,0,0,4', '1,0,0,1@-2', '1'.repeat(40)])).toEqual(['1,0,0,3@4', '2,0,0,1']);
    expect(readFlips('1,0,0,1')).toBeUndefined();
    expect(readFlips([])).toBeUndefined();
    expect(readFlips(Array.from({ length: 2000 }, (_v, i) => `${i},0,0,0`))!.length).toBe(512);
    expect(doorKey([4, 5, 1], 2)).toBe('4,5,1,2');
  });

  it('chi passa per una porta: vicino al muro, la meta oltre, la via che attraversa il vano', () => {
    const f = { x: 10, y: 10, ux: 1, uy: 0, nx: 0, ny: 1, half: 0.44, thick: 0.06, floor: 0 };
    expect(goesThrough(f, 10, 9, 10, 11, 1.2)).toBe(true);
    expect(goesThrough(f, 10.2, 11, 10.1, 9.4, 1.2)).toBe(true);
    // The goal on the same side, too far, beside the opening: no.
    expect(goesThrough(f, 10, 9, 10.5, 9.5, 1.2)).toBe(false);
    expect(goesThrough(f, 10, 8.5, 10, 11, 1.2)).toBe(false);
    expect(goesThrough(f, 11.5, 9.5, 11.5, 10.5, 1.2)).toBe(false);
    expect(goesThrough(f, 10, 9, NaN, 11, 1.2)).toBe(false);
  });
});

/** The form of a complex as the world makes it, by setting and massing (its pool of openings; `bare`: without its interior). */
const formOf = (setting: string, massing: string, seed = 1, bare = true): FormResult => {
  const q = forms.request(complexModelId(setting, massing), seed, undefined, { bare })!;
  const { model: _m, finished: _f, ...r } = runForm(q);
  return r;
};

/** The voxels of a leaf's box in a grid of its sides, each with its code. */
const voxelsOf = (box: LeafBox, X: number, Y: number): Array<[number, number]> => {
  const c = leafCells(box);
  const out: Array<[number, number]> = [];
  for (let z = 0; z < box.Z; z++)
    for (let y = 0; y < box.Y; y++)
      for (let x = 0; x < box.X; x++) {
        const v = c[x + y * box.X + z * box.X * box.Y];
        if (v) out.push([box.x + x + (box.y + y) * X + (box.z + z) * X * Y, v]);
      }
  return out;
};

describe('le ante fuori dalla griglia del complesso', () => {
  const r = formOf('neapolis', 'lot');
  const doors = r.doors!;
  const g = r.grid;

  it('la forma porta ogni anta nei due stati; la griglia non ne ha più nessuna', () => {
    const plan = r.complex!.plan!;
    expect(doors.length).toBe(r.complex!.openings!.placed);
    expect(doors.length).toBeGreaterThan(10);
    const keys = new Set(plan.doors.filter((d) => d.opening?.model).map((d) => doorKey(d.at, d.d)));
    expect(new Set(doors.map((d) => d.key))).toEqual(keys);
    for (const d of doors) {
      const shut = voxelsOf(d.shut, g.X, g.Y);
      expect(shut.length, d.key).toBeGreaterThan(50);
      // Shut it stands in its opening, open in the air of a room: the grid has nothing where either stands (the leaf left it).
      expect(shut.every(([i]) => g.cells[i] === 0), d.key).toBe(true);
      if (d.open) expect(voxelsOf(d.open, g.X, g.Y).every(([i]) => g.cells[i] === 0), d.key).toBe(true);
      else expect(d.how).toBe('roll');
      // On the floor of its storey: the voxel under its foot is solid.
      const [i] = shut[0];
      const x = i % g.X, y = Math.floor(i / g.X) % g.Y;
      expect(g.cells[x + y * g.X + (d.floor - 1) * g.X * g.Y], d.key).not.toBe(0);
      expect(d.shut.z).toBe(d.floor);
      // Its colours are the complex's.
      for (const [, code] of shut) expect(r.palette[g.alphabet[code]], d.key).toBeDefined();
    }
  });

  it('su disco e dal processo delle forme tornano come sono; ciò che non si legge non si legge', () => {
    const back = decodeForm(encodeForm(r))!;
    expect(back.doors).toEqual(doors);
    expect(readDoorLeaves(doors, g.X, g.Y, g.Z)).toEqual(doors);
    // A box out of the grid, a type not of the tags, a text that is not base64: left out.
    const bad = [{ ...doors[0], shut: { ...doors[0].shut, x: g.X } }, { ...doors[0], type: 'window' }, { ...doors[0], shut: { ...doors[0].shut, cells: '<script>' } }, { ...doors[0], key: '1,1,1,1@3' }];
    expect(readDoorLeaves(bad, g.X, g.Y, g.Z)).toBeUndefined();
    expect(readDoorLeaves('x', g.X, g.Y, g.Z)).toBeUndefined();
  });

  it('chiusa ferma il corpo sul pavimento del suo piano, aperta lascia il vano: il suolo delle due porte', () => {
    const ground = groundOfForm(g, r.palette, 16, r.complex!.under?.base ?? 0);
    const base = r.complex!.under?.base ?? 0;
    const shut = doorGround(ground, doors, () => false, g.X, 16, base);
    const open = doorGround(ground, doors, () => true, g.X, 16, base);
    const blocked = (gr: typeof ground, c: number, floor: number) => {
      let best = gr.levels.start[c];
      for (let l = best; l < gr.levels.start[c + 1]; l++) if (Math.abs(gr.levels.z[l] - floor) < Math.abs(gr.levels.z[best] - floor)) best = l;
      return !!gr.levels.block[best];
    };
    for (const d of doors) {
      const inOpening = [...leafColumns(d.shut, g.X)];
      // Without the leaf the opening is walked; shut, no column of it; open, the opening again (but where the open leaf stands).
      const openCols = new Set(d.open ? leafColumns(d.open, g.X) : []);
      expect(inOpening.some((c) => !blocked(ground, c, d.floor)), d.key).toBe(true);
      expect(inOpening.every((c) => blocked(shut, c, d.floor)), d.key).toBe(true);
      expect(inOpening.filter((c) => !openCols.has(c)).some((c) => !blocked(open, c, d.floor)), d.key).toBe(true);
      for (const c of openCols) expect(blocked(open, c, d.floor), d.key).toBe(true);
    }
    // The form's arrays are never written.
    expect(ground.levels.block).not.toBe(shut.levels.block);
    expect(groundOfForm(g, r.palette, 16, base).levels.block).toEqual(ground.levels.block);
  });
});

/** Every place a body stands in a grid, walked from outside (`walkIn`, on foot): its voxels, as a set. */
const walked = (g: FormResult['grid'], palette: FormResult['palette'], base: number): Set<number> => new Set(walkIn(g, palette, 16, base, [], 1, { jumps: false }).celle.map((c) => c.x + c.y * g.X + c.z * g.X * g.Y));

describe('nessuno resta chiuso dentro', () => {
  it('a porte chiuse, aprendo le porte che si raggiungono da dove si è, si arriva dovunque si arrivava a porte aperte', () => {
    const r = formOf('aurora', 'lot');
    const doors = r.doors!;
    const g = r.grid, base = r.complex!.under?.base ?? 0;
    const draw = (open: (k: number) => boolean) => {
      const cells = new Uint8Array(g.cells);
      doors.forEach((d, k) => {
        const box = open(k) ? d.open : d.shut;
        if (box) for (const [i, c] of voxelsOf(box, g.X, g.Y)) cells[i] = c;
      });
      return { ...g, cells };
    };
    const all = walked(draw(() => true), r.palette, base);
    // From outside with every door shut, then each door whose sweep a body stands beside on its storey opened, until nothing changes.
    const opened = new Set<number>();
    let reach = walked(draw(() => false), r.palette, base);
    for (let round = 0; round < 12; round++) {
      const before = opened.size;
      doors.forEach((d, k) => {
        if (opened.has(k)) return;
        const sw = leafSweep(d);
        for (const i of reach) {
          const x = i % g.X, y = Math.floor(i / g.X) % g.Y, z = Math.floor(i / (g.X * g.Y));
          if (Math.abs(z - d.floor) <= 3 && x >= sw.x0 - 12 && x <= sw.x1 + 12 && y >= sw.y0 - 12 && y <= sw.y1 + 12) {
            opened.add(k);
            break;
          }
        }
      });
      if (opened.size === before) break;
      reach = walked(draw((k) => opened.has(k)), r.palette, base);
    }
    expect(opened.size).toBe(doors.length);
    expect(reach.size).toBe(all.size);
  }, 300_000);
});

describe('l’arredo lascia libero ciò che un’anta spazza', () => {
  it('nessun mobile sta dove un’anta va da chiusa ad aperta (l’arco), sul suo piano', () => {
    const r = formOf('neapolis', 'lot', 1, false);
    expect(r.furniture?.length).toBeGreaterThan(5);
    const storey = r.complex!.storey;
    for (const d of r.doors!) {
      const sw = leafSweep(d);
      for (const p of r.furniture!) {
        const [x0, y0, z0, x1, y1] = p.box;
        const sameStorey = Math.abs(z0 - d.floor) < storey / 2;
        const over = x0 <= sw.x1 && x1 >= sw.x0 && y0 <= sw.y1 && y1 >= sw.y0;
        expect(sameStorey && over, `${p.id} su ${d.key}`).toBe(false);
      }
    }
  }, 240_000);
});

// ------------------------------------------------------------------------------------------------ in the world

const withComplexes = (game?: Record<string, unknown>): FileMap => {
  const cfg = JSON.parse(bundledFiles['universe.json']);
  return { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, complexes: true, ai: { ...cfg.ai, maxModels: 0 }, ...(game ? { game } : {}) }, null, 2) + '\n' };
};

/** A world with a complex of aurora on the lot of a place far from the start, its form ready and its solids made. */
async function complexWorld(game?: Record<string, unknown>) {
  Kernel.COMPLEX_CHANCE = 1;
  Kernel.COMPLEX_BLOCKS = 0;
  const at = { x: 20, y: 24 };
  const key = `${at.x},${at.y}`;
  const k = await bootComposing({ files: withComplexes(game), store: memoryStore(), chunks: new MemoryChunks() }, [key], asVillage);
  expect(await k.planAhead(at.x, at.y)).toBe('nuovo');
  const sid = k.ecs.query('structure', 'form').find((id) => k.ecs.get(id, 'chunk').key === key)!;
  const fc = k.ecs.get(sid, 'form');
  const f = await k.forms.settled(fc.model, fc.seed, fc.tint, 600_000);
  expect(f?.status).toBe('ready');
  expect(f!.result!.doors!.length).toBeGreaterThan(2);
  for (let i = 0; i < 3; i++) k.tick(DT);
  return { k, sid, key, leaves: f!.result!.doors! };
}

/** The doors of a structure where they stand now (the kernel's own view of them). */
const spotsOf = (k: Kernel, sid: number) => {
  const kk = k as unknown as { solidOwners: Map<number, unknown>; doorSpotsOf(s: unknown): Array<{ key: string; open: boolean; x: number; y: number; nx: number; ny: number; floor: number }> };
  return kk.doorSpotsOf(kk.solidOwners.get(sid));
};

/**
 * A person walks to `goal` as the people walk (sys.wander: straight at their goal, a step a tick where the world lets them, no step aside),
 * the world ticking; true if they get there within `seconds`.
 */
function walkTo(k: Kernel, id: number, goal: { x: number; y: number }, seconds: number, each?: () => void): boolean {
  k.ecs.set(id, 'goal', { ...goal });
  for (let t = 0; t < seconds * 60; t++) {
    const p = k.ecs.get(id, 'pos');
    const dx = goal.x - p.x, dy = goal.y - p.y, d = Math.hypot(dx, dy);
    if (d < 0.05) return true;
    const v = Math.min(d, 1.5 * DT);
    if (k.free(p.x + (dx / d) * v, p.y, 0.35, p.z)) p.x += (dx / d) * v;
    if (k.free(p.x, p.y + (dy / d) * v, 0.35, p.z)) p.y += (dy / d) * v;
    p.z = k.floorAt(p.x, p.y, p.z);
    k.tick(DT);
    each?.();
  }
  const p = k.ecs.get(id, 'pos');
  return Math.hypot(goal.x - p.x, goal.y - p.y) < 0.05;
}

/** A person (a mind, a body, no system of Lua walking them) at a point, on the storey of `floor`. */
const person = (k: Kernel, at: { x: number; y: number }, floor: number) => k.ecs.spawn({ pos: { x: at.x, y: at.y, z: k.floorAt(at.x, at.y, floor) }, body: { r: 0.35, solid: false }, mind: { mode: 'wander' } });

describe('nel mondo: un complesso con le sue porte', () => {
  const chance = Kernel.COMPLEX_CHANCE, blocks = Kernel.COMPLEX_BLOCKS;
  afterEach(() => {
    Kernel.COMPLEX_CHANCE = chance;
    Kernel.COMPLEX_BLOCKS = blocks;
  });

  it('una persona entra ed esce da casa sua a porte chiuse: apre, passa, richiude dietro di sé; la via le vede aperte', async () => {
    const { k, sid, leaves } = await complexWorld();
    const kk = k as unknown as { freeAsWay(x: number, y: number, r: number, z?: number): boolean };
    const spots = spotsOf(k, sid);
    // A door of a home, shut by the rule.
    const index = leaves.findIndex((l, i) => l.type === 'front' && !spots[i].open);
    expect(index).toBeGreaterThanOrEqual(0);
    const sp = spots[index];
    const out = { x: sp.x - sp.nx, y: sp.y - sp.ny }, home = { x: sp.x + sp.nx, y: sp.y + sp.ny };
    // Shut, nobody passes; the way of the people sees it open.
    const across = (free: (x: number, y: number) => boolean) => Array.from({ length: 21 }, (_v, t) => free(out.x + ((home.x - out.x) * t) / 20, out.y + ((home.y - out.y) * t) / 20)).every(Boolean);
    expect(across((x, y) => k.free(x, y, 0.35, k.floorAt(x, y, sp.floor)))).toBe(false);
    expect(across((x, y) => kk.freeAsWay(x, y, 0.35, k.floorAt(x, y, sp.floor)))).toBe(true);
    const id = person(k, out, sp.floor);
    const seen: boolean[] = [];
    // A save while they hold it open keeps it shut, as it will be once they are past.
    let saved: unknown = 'niente';
    const save = () => {
      if (saved !== 'niente' || !spotsOf(k, sid)[index].open) return;
      expect(k.saveState()).toBe(true);
      saved = JSON.parse(k.repo.working['world/state.json']!).doors;
    };
    // Home: the door opens as they reach it, they pass, it is shut behind them.
    expect(walkTo(k, id, home, 6, () => (seen.push(spotsOf(k, sid)[index].open), save()))).toBe(true);
    expect(saved).toBeUndefined();
    for (let t = 0; t < 30; t++) k.tick(DT);
    expect(seen.some(Boolean)).toBe(true);
    expect(spotsOf(k, sid)[index].open).toBe(false);
    // And out again.
    seen.length = 0;
    expect(walkTo(k, id, out, 6, () => seen.push(spotsOf(k, sid)[index].open))).toBe(true);
    for (let t = 0; t < 30; t++) k.tick(DT);
    expect(seen.some(Boolean)).toBe(true);
    expect(spotsOf(k, sid)[index].open).toBe(false);
    // The instance remembers nothing of them: the door is as the rule says.
    expect(k.ecs.get(sid, 'form').doors).toBeUndefined();
  }, 600_000);

  it('E davanti a una porta la apre e la chiude; non si chiude su chi sta sulla soglia; il menu la nomina', async () => {
    const { k, sid, leaves } = await complexWorld();
    const kk = k as unknown as { solidOwners: Map<number, unknown> };
    const spots = spotsOf(k, sid);
    // The shop of the ground storey, open by day.
    const index = leaves.findIndex((l) => l.type === 'shop');
    expect(index).toBeGreaterThanOrEqual(0);
    const sp = spots[index];
    expect(sp.open).toBe(true);
    // The wanderer in front of it, facing it.
    const side = [1, -1].find((s) => k.free(sp.x + sp.nx * s * 0.9, sp.y + sp.ny * s * 0.9, BODY_R, k.floorAt(sp.x + sp.nx * s * 0.9, sp.y + sp.ny * s * 0.9, sp.floor)))!;
    const at = { x: sp.x + sp.nx * side * 0.9, y: sp.y + sp.ny * side * 0.9 };
    const p = k.wandererPos();
    delete p.z;
    Object.assign(k.carpet()!, { ox: at.x - p.x, oy: at.y - p.y, active: false });
    const [fx, fy] = [-sp.nx * side, -sp.ny * side];
    k.wandererComp().facing = Math.abs(fx) > Math.abs(fy) ? (fx > 0 ? 'right' : 'left') : fy > 0 ? 'down' : 'up';
    k.tick(DT);
    expect(k.doorInFront()?.key).toBe(sp.key);
    // The menu of the tile names it first.
    const menu = k.tileMenu(Math.floor(sp.x), Math.floor(sp.y));
    expect(menu.options[0]).toMatchObject({ id: 't:_door', label: 'Chiudi la porta della bottega' });
    await k.interact();
    expect(spotsOf(k, sid)[index].open).toBe(false);
    expect(k.ecs.get(sid, 'form').doors).toEqual([`${sp.key}@0`]);
    await k.interact();
    expect(spotsOf(k, sid)[index].open).toBe(true);
    expect(k.ecs.get(sid, 'form').doors).toBeUndefined();
    // Somebody beside the wanderer (seen in the browser: another wanderer side by side) leaves E to the door; somebody between them and the
    // door takes it (their menu, which names the door too).
    const lateral = { x: -sp.ny, y: sp.nx };
    const beside = person(k, { x: at.x + lateral.x * 0.65, y: at.y + lateral.y * 0.6501 }, sp.floor);
    k.tick(DT);
    expect(k.doorBefore(beside)?.key).toBe(sp.key);
    k.ecs.destroy(beside);
    const between = person(k, { x: at.x - sp.nx * side * 0.45, y: at.y - sp.ny * side * 0.45 }, sp.floor);
    k.tick(DT);
    expect(k.doorBefore(between)).toBeUndefined();
    k.ecs.destroy(between);
    k.tick(DT);
    // Somebody in the doorway: it does not shut on them, and the world says why.
    const said: string[] = [];
    k.bus.on('ui:message', (m: { text: string }) => said.push(m.text));
    const id = person(k, { x: sp.x, y: sp.y }, sp.floor);
    k.tick(DT);
    await k.interact();
    expect(spotsOf(k, sid)[index].open).toBe(true);
    expect(said.some((t) => /soglia/.test(t))).toBe(true);
    k.ecs.destroy(id);
    expect(kk.solidOwners.has(sid)).toBe(true);
  }, 600_000);

  it('il portinaio: al tramonto si chiudono portoni e botteghe, all’alba si aprono; chi sta sulla soglia la tiene aperta finché c’è', async () => {
    const { k, sid, leaves } = await complexWorld();
    const index = leaves.findIndex((l) => l.type === 'shop');
    const sp = spotsOf(k, sid)[index];
    expect(sp.open).toBe(true);
    const day = k.daySeconds();
    // Somebody in the doorway at dusk.
    const id = person(k, { x: sp.x, y: sp.y }, sp.floor);
    k.time = day * 0.38 - DT / 2;
    for (let t = 0; t < 3; t++) k.tick(DT);
    expect(k.daylight()).toBeLessThan(0.5);
    expect(spotsOf(k, sid)[index].open).toBe(true);
    // Gone, the porter shuts it within a second.
    k.ecs.destroy(id);
    for (let t = 0; t < 70; t++) k.tick(DT);
    expect(spotsOf(k, sid)[index].open).toBe(false);
    expect(k.ecs.get(sid, 'form').doors).toBeUndefined();
    // At dawn it opens.
    k.time = day * 0.88;
    for (let t = 0; t < 3; t++) k.tick(DT);
    expect(spotsOf(k, sid)[index].open).toBe(true);
  }, 600_000);

  it('chi sta fermo dove va l’anta non chiude la porta agli altri: si apre, e lui si ritrova accanto; un viandante la tiene (T807)', async () => {
    const { k, sid, leaves } = await complexWorld();
    const kk = k as unknown as {
      solidOwners: Map<number, unknown>;
      doorFrameOf(s: unknown, box: { x0: number; y0: number; x1: number; y1: number }, floor: number): { x: number; y: number };
      setComplexDoor(sid: number, key: string, open: boolean, by?: number): boolean;
      structureBlocks(sid: number, x: number, y: number, r: number, z?: number): boolean;
      bodyOver(s: unknown, body: { x: number; y: number; z: number; r: number }, box: unknown, floor: number): boolean;
    };
    const spots = spotsOf(k, sid);
    const s = () => kk.solidOwners.get(sid);
    /** A point where one stands with the leaf open over them (it leans on a wall: beside its middle). */
    const place = (i: number): { x: number; y: number } | undefined => {
      const mid = kk.doorFrameOf(s(), leafRect(leaves[i].open!), leaves[i].floor);
      for (let d = 0; d <= 0.5; d += 0.05)
        for (let a = 0; a < 16; a++) {
          const q = { x: mid.x + Math.cos((a * Math.PI) / 8) * d, y: mid.y + Math.sin((a * Math.PI) / 8) * d };
          const z = k.floorAt(q.x, q.y, spots[i].floor);
          if (k.free(q.x, q.y, BODY_R, z) && kk.bodyOver(s(), { ...q, z, r: BODY_R }, leafRect(leaves[i].open!), spots[i].floor)) return q;
        }
      return undefined;
    };
    const index = leaves.findIndex((l, i) => !!l.open && !spots[i].open && !!place(i));
    expect(index).toBeGreaterThanOrEqual(0);
    const at = place(index)!, key = leaves[index].key, floor = spots[index].floor;
    // The wanderer stands there: the door stays as it is, whoever asks.
    const p = k.wandererPos();
    const was = { ...k.carpet()! };
    Object.assign(k.carpet()!, { ox: at.x - p.x, oy: at.y - p.y, active: false });
    p.z = k.floorAt(at.x, at.y, floor);
    k.tick(DT);
    expect(kk.setComplexDoor(sid, key, true)).toBe(false);
    Object.assign(k.carpet()!, was, { active: false });
    delete p.z;
    // Somebody of the world, asleep: it opens, and they are beside the leaf.
    const id = person(k, at, floor);
    k.ecs.get(id, 'body').r = BODY_R;
    k.ecs.set(id, 'activity', { kind: 'sleep', still: true });
    k.tick(DT);
    expect(kk.setComplexDoor(sid, key, true, k.ecs.query('player')[0])).toBe(true);
    expect(spotsOf(k, sid)[index].open).toBe(true);
    const q = k.ecs.get(id, 'pos');
    expect(kk.structureBlocks(sid, q.x, q.y, k.ecs.get(id, 'body').r, q.z)).toBe(false);
    expect(Math.hypot(q.x - at.x, q.y - at.y)).toBeLessThan(1.6);
    // On the threshold nobody is shut in: it does not close on them.
    Object.assign(q, { x: spots[index].x, y: spots[index].y });
    k.tick(DT);
    expect(kk.setComplexDoor(sid, key, false)).toBe(false);
  }, 600_000);

  it('le porte girate si salvano col gioco e tornano coi luoghi; le altre seguono la regola', async () => {
    const { k, sid, key, leaves } = await complexWorld();
    const kk = k as unknown as { setComplexDoor(sid: number, key: string, open: boolean): boolean };
    const index = leaves.findIndex((l) => l.type === 'front');
    expect(kk.setComplexDoor(sid, leaves[index].key, true)).toBe(true);
    const origin = k.ecs.get(sid, 'origin').key;
    k.saveState();
    const state = JSON.parse(k.repo.working['world/state.json']!);
    expect(state.doors).toEqual({ [origin]: [leaves[index].key] });
    // Another kernel on the same universe: the place laid again, its door as it was left.
    const files = { ...k.repo.working };
    Kernel.COMPLEX_CHANCE = 1;
    Kernel.COMPLEX_BLOCKS = 0;
    const again = await bootComposing({ files, store: memoryStore(), chunks: new MemoryChunks() }, [key], asVillage);
    await again.planAhead(20, 24);
    const sid2 = again.ecs.query('structure', 'form').find((id) => again.ecs.get(id, 'chunk').key === key)!;
    expect(again.ecs.get(sid2, 'form').doors).toEqual([leaves[index].key]);
  }, 600_000);
});

describe('nel mondo: una casa dello Scultore', () => {
  it('una persona entra ed esce a porta chiusa: la apre con l’azione della casa e la richiude dietro di sé', async () => {
    const k = await boot();
    const kk = k as unknown as { solidOwners: Map<number, unknown>; doorSpotsOf(s: unknown): Array<{ key: string; open: boolean; x: number; y: number; nx: number; ny: number; floor: number }> };
    let sids: number[] = [];
    for (let i = 0; i < 400 && !sids.length; i++) {
      k.tick(DT);
      await new Promise((r) => setTimeout(r, 15));
      sids = k.ecs.query('structure', 'form').filter((id) => {
        const s = kk.solidOwners.get(id);
        return !!s && typeof s === 'object' && kk.doorSpotsOf(s).length > 0;
      });
    }
    expect(sids.length).toBeGreaterThan(0);
    let crossed = 0;
    for (const sid of sids) {
      const sp = kk.doorSpotsOf(kk.solidOwners.get(sid))[0];
      expect(sp.key).toBe('model');
      expect(sp.open).toBe(false);
      // Outside a tile from the door, inside as far as the house lets one stand.
      const at = (s: number, d: number) => ({ x: sp.x + sp.nx * s * d, y: sp.y + sp.ny * s * d });
      // What the seed puts in it falls elsewhere with every system more (the ids count): a cupboard beside the door is out of the way here.
      const inside = at(-1, 1);
      for (const e of k.ecs.query('module', 'pos')) if (((p) => Math.hypot(p.x - inside.x, p.y - inside.y) < 1.5)(k.ecs.get(e, 'pos')) && !k.ecs.has(e, 'mind') && e !== k.wandererEntity) k.ecs.destroy(e);
      k.tick(DT);
      const free = (q: { x: number; y: number }) => (k as unknown as { freeAsWay(x: number, y: number, r: number, z?: number): boolean }).freeAsWay(q.x, q.y, 0.35, k.floorAt(q.x, q.y, sp.floor));
      const ends = [1, -1].map((s) => [1.0, 0.95, 0.9].map((d) => at(s, d)).find(free));
      if (!ends[0] || !ends[1]) continue;
      const [a, b] = ends as Array<{ x: number; y: number }>;
      const id = person(k, a, sp.floor);
      const opened: boolean[] = [];
      const open = () => kk.doorSpotsOf(kk.solidOwners.get(sid))[0].open;
      expect(walkTo(k, id, b, 6, () => opened.push(open()))).toBe(true);
      for (let t = 0; t < 30; t++) k.tick(DT);
      expect(opened.some(Boolean)).toBe(true);
      expect(open()).toBe(false);
      opened.length = 0;
      expect(walkTo(k, id, a, 6, () => opened.push(open()))).toBe(true);
      for (let t = 0; t < 30; t++) k.tick(DT);
      expect(opened.some(Boolean)).toBe(true);
      expect(open()).toBe(false);
      expect(k.ecs.get(sid, 'form').done ?? []).toEqual([]);
      k.ecs.destroy(id);
      crossed++;
      break;
    }
    expect(crossed).toBe(1);
  }, 600_000);
});

describe('le scatole delle ante', () => {
  it('il rettangolo e ciò che spazza', () => {
    const leaf: Pick<DoorLeaf, 'shut' | 'open'> = { shut: { x: 10, y: 20, z: 3, X: 14, Y: 2, Z: 30, cells: '' }, open: { x: 9, y: 22, z: 3, X: 1, Y: 14, Z: 30, cells: '' } };
    expect(leafRect(leaf.shut)).toEqual({ x0: 10, y0: 20, x1: 23, y1: 21 });
    expect(leafSweep(leaf)).toEqual({ x0: 9, y0: 20, x1: 23, y1: 35 });
    expect(leafSweep({ shut: leaf.shut })).toEqual(leafRect(leaf.shut));
  });

  it('una casa dello Scultore con più porte: ogni anta connessa è una porta a sé (T808)', () => {
    const X = 64, Y = 64, Z = 40, vpt = 16;
    const shut = new Uint8Array(X * Y * Z);
    const open = new Uint8Array(X * Y * Z);
    const fill = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, val: number) => {
      for (let z = z0; z <= z1; z++)
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) shut[x + y * X + z * X * Y] = val;
    };
    // Front door leaf (15 × 5 × 30) and inner door leaf (11 × 5 × 30), separated across the room.
    fill(24, 38, 56, 60, 1, 30, 1);
    fill(26, 36, 20, 24, 1, 30, 1);
    const boxes = modelDoorBoxes({ X, Y, Z, cells: shut, alphabet: ['B', 'O'] }, { cells: open, alphabet: ['B', 'O'] }, vpt);
    expect(boxes).toEqual([
      { x0: 26, y0: 20, x1: 36, y1: 24, z0: 1 },
      { x0: 24, y0: 56, x1: 38, y1: 60, z0: 1 },
    ]);
    // A wide slab changed by `open` (not a thin door) is still ignored.
    const bigShut = new Uint8Array(X * Y * Z);
    for (let y = 10; y < 30; y++) for (let x = 10; x < 30; x++) bigShut[x + y * X + X * Y] = 1;
    expect(modelDoorBoxes({ X, Y, Z, cells: bigShut, alphabet: ['B', 'O'] }, { cells: open, alphabet: ['B', 'O'] }, vpt)).toEqual([]);
    expect(isModelDoorKey(MODEL_DOOR)).toBe(true);
    expect(isModelDoorKey(`${MODEL_DOOR}#0`)).toBe(true);
    expect(isModelDoorKey('1,2,0,1')).toBe(false);
  });
});

describe('nel mondo: casa dello Scultore con due porte e cantina (T808)', () => {
  it('due porte aperte da open sono riconosciute, viste aperte dalla via e aperte/richiuse da chi passa; floorAsWay legge la soglia anche a porta chiusa', async () => {
    const twoDoorModel = `<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/4 1/4 1" values="BHEhwjdn">
    <rule in="E" out="E"/><rule in="H" out="H"/>
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="6"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="6"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="6"/>
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>
    <all in="[Hj]h" out="*j" symmetry="(x)"/>
    <prl in="H" out="j"/>
    <one in="hhhhh/jjjjj/hhhhh" out="*****/**n**/*****" symmetry="()" steps="1"/>
    <all in="j/h" out="*/d" symmetry="()" steps="1"/>
    <all in="d/h" out="*/d" symmetry="()"/>
    <all in="d/w" out="*/d" symmetry="()" steps="1"/>
    <prl in="d/d" out="h/*" symmetry="()"/>
    <all in="dw" out="*d" symmetry="(x)" steps="2"/>
    <all in="nj" out="*n" symmetry="(x)" steps="2"/>
    <map scale="4 4 1" values="BEhwjdnWFRO#20">
      <rule in="E" out="EEEE/EEEE/EEEE/EEEE"/>
      <rule in="h" out="hhhh/hhhh/hhhh/hhhh"/>
      <rule in="w" out="wwww/wwww/wwww/wwww"/>
      <rule in="j" out="jjjj/jjjj/jjjj/jjjj"/>
      <rule in="d" out="dddd/dddd/dddd/dddd"/>
      <rule in="n" out="nnnn/nnnn/nnnn/nnnn"/>
      <all steps="1"><rule in="B h" out="h F"/><rule in="B w" out="w W"/><rule in="B j" out="j W"/><rule in="B d" out="d O"/><rule in="B n" out="n O"/></all>
      <all steps="28"><rule in="B h" out="h B"/><rule in="B w" out="w W"/><rule in="B j" out="j W"/><rule in="B d" out="d O"/><rule in="B n" out="n O"/></all>
      <all steps="4"><rule in="B h" out="h B"/><rule in="B w" out="w W"/><rule in="B j" out="j W"/><rule in="B d" out="d W"/><rule in="B n" out="n W"/></all>
      <prl><rule in="h" out="R"/><rule in="w" out="R"/><rule in="j" out="R"/><rule in="d" out="R"/><rule in="n" out="R"/></prl>
    </map>
  </map>
  <color symbol="B" hidden="True"/><color symbol="E" hidden="True"/>
  <color symbol="H" value="#8a6a48"/><color symbol="h" value="#8a6a48"/>
  <color symbol="w" value="#b9bcbf"/><color symbol="j" value="#b9bcbf"/>
  <color symbol="d" value="#6b4a2e"/><color symbol="n" value="#6b4a2e"/>
  <color symbol="F" value="#8a6a48" area="house"/><color symbol="W" value="#b9bcbf"/>
  <color symbol="R" value="#4b4f55"/><color symbol="O" value="#6b4a2e"/>
  <color symbol="#20" hidden="True"/>
  <action name="open" label="Apri la porta"><all in="O" out="#20"/></action>
  <action name="close" label="Chiudi la porta"><all in="#20" out="O"/></action>
</sequence>`;
    const idx = JSON.parse(bundledFiles['models/index.json']);
    idx['casa-due-porte'] = { class: 'structure', size: 'medium', vpt: 16 };
    const files: FileMap = {
      ...bundledFiles,
      'models/index.json': JSON.stringify(idx, null, 2) + '\n',
      'models/casa-due-porte.xml': twoDoorModel,
    };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: steady() });
    await k.planAhead(0, 0);
    for (let i = 0; i < 4; i++) k.tick(DT);
    const at = k.wandererCarpet();
    let spot: { x: number; y: number } | undefined;
    for (let r = 3; r < 14 && !spot; r++)
      for (let a = 0; a < 24 && !spot; a++) {
        const x = Math.floor(at.x + Math.cos(a) * r) + 0.5, y = Math.floor(at.y + Math.sin(a) * r) + 0.5;
        if ([-2, -1, 0, 1, 2].every((dx) => [-2, -1, 0, 1, 2].every((dy) => k.free(x + dx, y + dy, 0.35)))) spot = { x, y };
      }
    expect(spot).toBeDefined();
    // 1) Multi-door sculpted structure: both leaves recognized, `freeAsWay` crosses them, `DoorKeeper` opens & closes.
    const sid = k.ecs.spawn({
      pos: { x: spot!.x, y: spot!.y },
      body: { r: 0.5, solid: true },
      structure: { concept: 'casa a due porte', class: 'structure', size: 'medium', model: 'casa-due-porte', stage: 1 },
      form: { model: 'casa-due-porte', seed: 1, yaw: 0 },
      origin: { key: 'test#due-porte' },
    });
    const f1 = await k.forms.settled('casa-due-porte', 1, undefined, 60_000);
    expect(f1?.status, f1?.error).toBe('ready');
    for (let i = 0; i < 4; i++) k.tick(DT);
    const spots = spotsOf(k, sid);
    expect(spots.length).toBeGreaterThanOrEqual(2);
    expect(spots.every((s) => isModelDoorKey(s.key) && !s.open)).toBe(true);
    // Walk through the front door (the outer one, farther from the house centre).
    const front = [...spots].sort((a, b) => Math.hypot(b.x - spot!.x, b.y - spot!.y) - Math.hypot(a.x - spot!.x, a.y - spot!.y))[0];
    const side = Math.sign((spot!.x - front.x) * front.nx + (spot!.y - front.y) * front.ny) || 1;
    const outPt = { x: front.x - front.nx * side * 1.1, y: front.y - front.ny * side * 1.1 };
    const inPt = { x: front.x + front.nx * side * 1.1, y: front.y + front.ny * side * 1.1 };
    expect(k.freeAsWay(front.x, front.y, BODY_R, front.floor)).toBe(true);
    expect(k.floorAsWay(front.x, front.y, front.floor)).toBeCloseTo(front.floor, 1);
    const id = person(k, outPt, front.floor);
    k.ecs.get(id, 'body').r = BODY_R;
    const opened: boolean[] = [];
    expect(walkTo(k, id, inPt, 6, () => opened.push(spotsOf(k, sid)[0].open))).toBe(true);
    expect(opened.some(Boolean)).toBe(true);
    // Walk back outside (clear of both outer and inner doorways): all leaves shut behind them.
    expect(walkTo(k, id, outPt, 6)).toBe(true);
    for (let t = 0; t < 30; t++) k.tick(DT);
    expect(spotsOf(k, sid).every((s) => !s.open)).toBe(true);
    k.ecs.destroy(id);
    k.ecs.destroy(sid);

    // 2) Cellar structure (`struttura-locanda`): on its shut doorway, `floorAsWay` returns the ground threshold (not the roof/lintel).
    const locId = k.ecs.spawn({
      pos: { x: spot!.x, y: spot!.y },
      body: { r: 0.5, solid: true },
      structure: { concept: 'locanda', class: 'structure', size: 'large', model: 'struttura-locanda', cellar: 1, stage: 1 },
      form: { model: 'struttura-locanda', seed: 1, yaw: 0 },
      origin: { key: 'test#locanda' },
    });
    const f2 = await k.forms.settled('struttura-locanda', 1, undefined, 60_000);
    expect(f2?.status, f2?.error).toBe('ready');
    for (let i = 0; i < 4; i++) k.tick(DT);
    const locDoor = spotsOf(k, locId)[0];
    expect(locDoor).toBeDefined();
    expect(locDoor.open).toBe(false);
    // Shut: `floorAt` jumps over the closed door leaf to the roof/lintel; `floorAsWay` stays on the threshold floor.
    expect(Math.abs(k.floorAsWay(locDoor.x, locDoor.y, locDoor.floor) - locDoor.floor)).toBeLessThan(0.25);
    expect(Math.abs(k.floorAsWay(locDoor.x, locDoor.y) - locDoor.floor)).toBeLessThan(0.25);
    k.ecs.destroy(locId);
  }, 120_000);
});
