// The world of neapolis died twice, killed by its watcher (T650): a block of the centre, woven and furnished in one go, held the world's process
// 40 s (the watcher kills at 45), and whoever came in again stood where the last save, two minutes before, had them. A complex's form is now
// in steps, one turn of the event loop each (`buildComplexSteps`, `furnishComplexSteps`, `TurnRunner`), and the world tells the server where its
// wanderers stand at every beat, so that the world started again gives them back (`wandererPlaces`, `keepPlaces`). Offline.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { buildComplex, buildComplexSteps, complexModules, moduleFiles, type ComplexModule } from '../src/kernel/complex';
import { readMassing } from '../src/kernel/agents/architect';
import { drain, type Steps } from '../src/kernel/steps';
import { FormCache, InlineRunner, runForm, runFormSteps, type FormRequest, type FormResult } from '../src/kernel/forms';
import { STRUCTURE_VPT } from '../src/mj/classes';
import { TurnRunner } from '../src/session/host';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { MAX_PLACES, readPlaces } from '../src/kernel/wandererIds';

const modules = complexModules(bundledFiles);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;

/**
 * The workshops of orichalcum of complessi-semi.test.ts, as the wave alone weaves them (`plan: false`: on its plan, since T724, the complex
 * weaves at the second seed): the seed 2 weaves only at the sixth seed (5002), a complex of many seeds.
 */
const WORKSHOPS = `<sequence values="ASUOGYHBFqQkKjJbcwWeE" symmetry="(xy)"><one steps="4"><rule in="[USO][USO][USO][USO]/[USO]UU[USO]/[USO]UU[USO]/[USO]UU[USO]/[USO][USO][USO][USO]" out="****/*cc*/*ec*/*Ec*/****"/><rule in="[USO][USO][USO][USO]/[USO]UU[USO]/[USO]UU[USO]/[USO]UU[USO]/[USO][USO][USO][USO]" out="****/*bb*/*bb*/*wW*/****"/><rule in="[USO][USO][USO][USO]/[USO]UU[USO]/[USO]UU[USO]/[USO][USO][USO][USO]" out="****/*bb*/*wW*/****"/></one><prl><rule in="A A A A b" out="b A A A b"/><rule in="A A A A w" out="b A A A w"/><rule in="A A A A W" out="b A A A W"/><rule in="A A A A c" out="c A A A c"/><rule in="A A A A e" out="c A A A e"/><rule in="A A A A E" out="c A A A E"/></prl><prl><rule in="A A b" out="F B H"/><rule in="A A w" out="F j q"/><rule in="A A W" out="F J Q"/><rule in="A A A c" out="F B B H"/><rule in="A A A e" out="F j k q"/><rule in="A A A E" out="F J K Q"/></prl><prl in="U" out="G" p="0.35" steps="1"/><prl in="U" out="Y"/><prl in="O" out="S"/></sequence>`;

function workshops() {
  const m = mod('steampunk');
  const r = readMassing({ name: 'officine', concept: 'botteghe sparse tra cortili e orti', layers: 4, program: WORKSHOPS, weights: m.typologies.map((t) => ({ typology: t.id, weight: 0.5 })) }, m, new Set(m.massings.map((x) => x.name)));
  if ('error' in r) throw new Error(r.error);
  return { mod: { ...m, massings: [...m.massings, r.spec] }, files: { ...moduleFiles(bundledFiles, m.dir), [m.dir + r.spec.program]: r.xml } };
}

/** Runs the steps, saying at every yield that the world stood still `waited` ms; how many yields. */
function walk<T>(steps: Steps<T>, waited: number): { value: T; yields: number } {
  let yields = 0;
  for (let r = steps.next(); ; r = steps.next(waited)) {
    if (r.done) return { value: r.value, yields };
    yields++;
  }
}

describe('il complesso a passi (T650)', () => {
  it('una resa prima di ogni seme e di ogni vestizione; lo stesso complesso di prima, e il tempo in cui il mondo ha girato non è suo', () => {
    const { mod: m, files } = workshops();
    const once = buildComplex(m, files, 'officine', 2, { bare: true, plan: false });
    expect(once.info.seed).toBe(5002);
    // Every turn given to the world says a minute went by: the complex's 30 s would be over at the second seed if it were counted.
    const { value, yields } = walk(buildComplexSteps(m, files, 'officine', 2, { bare: true, plan: false }), 60_000);
    expect(yields).toBeGreaterThanOrEqual(6);
    expect(value.info.seed).toBe(5002);
    expect(value.info.late).toBeUndefined();
    expect(Buffer.from(value.grid.cells).equals(Buffer.from(once.grid.cells))).toBe(true);
    expect(drain(buildComplexSteps(m, files, 'officine', 2, { bare: true, plan: false })).info.seed).toBe(5002);
  }, 120_000);

  it('la forma di un complesso arredato si fa a passi e dà la stessa griglia di runForm; ogni altra forma in un passo solo', () => {
    const m = mod('aurora');
    const q: FormRequest = { xml: '', seed: 1, vpt: STRUCTURE_VPT, model: 'complex-aurora-lot', complex: { dir: m.dir, massing: 'lot', files: moduleFiles(bundledFiles, m.dir) } };
    const { value, yields } = walk(runFormSteps(q), 0);
    expect(yields).toBeGreaterThanOrEqual(2);
    expect(Buffer.from(value.grid.cells).equals(Buffer.from(runForm(q).grid.cells))).toBe(true);
    const box: FormRequest = { xml: '<sequence values="BA" size="2 2 2"><box at="0 0 0" size="1 1 1" color="A"/></sequence>', seed: 1, vpt: 2 };
    expect(walk(runFormSteps(box), 0).yields).toBe(0);
  }, 120_000);
});

describe('i turni del processo del mondo (T650, ADR-0110)', () => {
  it('tra due passi di una forma girano i tick, e ogni passo sa quanto ha aspettato', async () => {
    let turns = 0;
    const timer = setInterval(() => turns++, 1);
    const seen: number[] = [];
    const waits: Array<number | undefined> = [];
    function* slow(): Steps<FormResult> {
      for (let k = 0; k < 5; k++) {
        const end = Date.now() + 15;
        while (Date.now() < end);
        seen.push(turns);
        waits.push(yield);
      }
      return { grid: { X: 1, Y: 1, Z: 1, cells: new Uint8Array(1), alphabet: ['.'] } } as unknown as FormResult;
    }
    const r = new TurnRunner({ run: async () => drain(slow()), steps: () => slow() });
    const got = await r.run({} as FormRequest);
    clearInterval(timer);
    expect(got.grid.X).toBe(1);
    // A turn of the event loop between every two steps: the timer of the ticks turned each time.
    expect(new Set(seen).size).toBe(5);
    expect(waits.every((w) => typeof w === 'number' && w >= 0)).toBe(true);
  });

  it('un passo che getta fa fallire la sua forma, non quelle dopo', async () => {
    // eslint-disable-next-line require-yield
    function* broken(): Steps<FormResult> {
      throw new Error('no');
    }
    let n = 0;
    const r = new TurnRunner({ run: async () => ({}) as FormResult, steps: () => (++n === 1 ? broken() : (function* () { yield; return {} as FormResult; })()) });
    const [a, b] = [r.run({} as FormRequest), r.run({} as FormRequest)];
    await expect(a).rejects.toThrow('no');
    await expect(b).resolves.toEqual({});
  });

  it('InlineRunner a passi tiene la sua cache come run', async () => {
    const cache = new FormCache();
    const inline = new InlineRunner(cache);
    const q: FormRequest = { xml: '<sequence values="BA" size="2 2 2"><box at="0 0 0" size="1 1 1" color="A"/></sequence>', seed: 3, vpt: 2 };
    const a = drain(inline.steps(q));
    expect(await inline.run(q)).toBe(a);
  });
});

describe('dove stanno i viandanti, a ogni battito (T650)', () => {
  async function bootMany(): Promise<Kernel> {
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const files = { ...bundledFiles, 'universe.json': JSON.stringify({ ...cfg, game: { mode: 'multiplayer', death: 3 } }, null, 2) };
    return Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
  }

  it('il mondo dice dove sta ognuno come lo salverebbe, e quello ripartito lo ridà a chi rientra, una volta', async () => {
    const k = await bootMany();
    k.addWanderer('alice');
    k.as('alice', () => {
      const c = k.carpet()!;
      const p = k.wandererPos();
      Object.assign(c, { ox: 30.25 - p.x, oy: -11.5 - p.y });
    });
    const places = k.wandererPlaces();
    expect(places.alice).toEqual({ x: 30.25, y: -11.5 });
    // The world that starts again after the death: alice's file (never saved) has no place, the beat does.
    const again = await bootMany();
    again.keepPlaces({ ...places, '../x': { x: 1, y: 2 } });
    again.addWanderer('alice');
    const at = again.wandererAt('alice')!;
    expect([at.x, at.y]).toEqual([30.25, -11.5]);
    // Once: who leaves and comes in again in the same world stands where they were saved, not where the beat of the dead world had them.
    again.as('alice', () => {
      const c = again.carpet()!;
      const p = again.wandererPos();
      Object.assign(c, { ox: 2 - p.x, oy: 3 - p.y });
    });
    again.removeWanderer('alice');
    again.addWanderer('alice');
    const back = again.wandererAt('alice')!;
    expect([back.x, back.y]).toEqual([2, 3]);
  });

  it('si leggono solo id validi e numeri finiti, al più MAX_PLACES', () => {
    expect(readPlaces({ alice: { x: 1, y: 2 }, 'Bob!': { x: 1, y: 2 }, c: { x: NaN, y: 1 }, d: { x: 1 }, e: null, f: [1, 2] })).toEqual({ alice: { x: 1, y: 2 } });
    expect(readPlaces([{ x: 1, y: 1 }])).toEqual({});
    expect(readPlaces('alice')).toEqual({});
    const many = Object.fromEntries(Array.from({ length: MAX_PLACES + 10 }, (_, i) => [`v${i}`, { x: i, y: i }]));
    expect(Object.keys(readPlaces(many))).toHaveLength(MAX_PLACES);
  });
});
