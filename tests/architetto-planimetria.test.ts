// C6 of the chain of the scales (T728, docs/design/catena-delle-scale.md §§ 4.8, 8.2; ADR-0395): the Architect writes the plan of a
// typology (src/kernel/agents/plans.ts), the attic in the massings of the seed (`setBackAttics`, `premises.attic`) and the walkable balconies
// (src/kernel/balconies.ts). What the task asks:
//
//   - a typology written by the local models, and by the paid trial (its answer kept in tests/fixtures/), holds `provePlan`;
//   - an attic and a balcony walked by the proof of the complex (the kernel's body from outside, on the final voxels);
//   - the attic never changes how many storeys a building has (the shares of the storeys, T689, stay as they were drawn).
// Offline.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { ATTIC, atticFor, buildComplex, complexModules, moduleFiles, premisesErrors, runMassing, STOREY_LETTERS, type ComplexModule } from '../src/kernel/complex';
import { BALCONY, balconyClear, balconyPlaces, balconyStorey } from '../src/kernel/balconies';
import { BAY, BRICK_VPT } from '../src/kernel/bricks';
import { planErrors, type StoreyPlanSpec, type UnitTypeSpec } from '../src/kernel/complexplan';
import { complexPlan, provePlan } from '../src/kernel/planproof';
import { walkIn } from '../src/kernel/forms';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { Council } from '../src/kernel/agents/council';
import { NEW_STOREY, NEW_UNIT, PLAN_TASK, planSchema, readPlan, samplePlan, withFallbacks, writePlan } from '../src/kernel/agents/plans';
import { writeTypology } from '../src/kernel/agents/quarters';
import { Validator } from '../src/kernel/validator';

const modules = complexModules(bundledFiles);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;
const filesOf = (m: ComplexModule) => moduleFiles(bundledFiles, m.dir);
const council = (ai = new MockAiModels()) => new Council(ai, () => ({ files: bundledFiles, palette: {}, catalog: [] }));
/** A typology of the module as a new one would come from the region: another id, no plan of its own. */
const fresh = (m: ComplexModule, id: string) => {
  const { plan: _plan, ...t } = m.typologies.find((x) => x.id === id)!;
  return { ...t, id: `${id}-nuova`, name: `${t.name} nuova` };
};

describe('l’attico (D7 B): l’ultimo piano arretrato dalla strada col terrazzo della casa', () => {
  it('è una premessa delle masse, una quota da 0 a 1: del modulo, o della massa; una massa a sé solo la sua, la stazione nessuna', () => {
    expect(premisesErrors({ attic: 0.3 })).toEqual([]);
    expect(premisesErrors({ attic: 2 })[0]).toContain('attic');
    expect(premisesErrors({ attico: 0.3 })[0]).toContain('attic');
    const n = mod('neapolis');
    expect(n.premises?.attic).toBe(0.35);
    expect(mod('aurora').premises?.attic).toBeUndefined();
    expect(atticFor(n, n.massings.find((m) => m.name === 'lot')!)).toBe(0.35);
    expect(atticFor(n, n.massings.find((m) => m.name === 'tower')!)).toBeUndefined();
    expect(atticFor(n, { body: 'station' })).toBeUndefined();
    expect(atticFor(n, { premises: { attic: 0.9 } })).toBe(0.9);
  });

  it('nelle masse del seme: gli attici arretrano l’ultimo piano, il terrazzo ha la sua porta di casa, la planimetria regge e nessun edificio cambia i suoi piani', () => {
    let attics = 0, owned = 0;
    for (const setting of ['neapolis', 'steampunk']) {
      const m = mod(setting);
      const bare: ComplexModule = { ...m, premises: { ...m.premises, attic: undefined } };
      const files = filesOf(m);
      for (const spec of m.massings.filter((x) => !x.body && !x.landmark))
        for (let seed = 1; seed <= 12; seed++) {
          const xml = files[m.dir + spec.program];
          const a = runMassing(m, spec, xml, seed), b = runMassing(bare, spec, xml, seed);
          expect(b.attics).toBe(0);
          attics += a.attics;
          // The same buildings with the same storeys: the attic is carved out of the top storey, never a storey less.
          expect(a.buildings.map((x) => [x.typology.id, x.storeys])).toEqual(b.buildings.map((x) => [x.typology.id, x.storeys]));
          if (!a.attics) continue;
          const p = complexPlan(m, files, spec.name, seed);
          expect(p.check, `${setting} ${spec.name} ${seed}`).toMatchObject({ unreached: 0, twoDoors: 0, noDoor: 0, short: 0 });
          // Every terrace below the top of its building is the home's beside it, with its door.
          for (const t of p.plan.terraces) {
            const b2 = p.buildings[t.building];
            if (t.layer >= b2.storeys) continue;
            if (typeof t.owner === 'number') owned++;
          }
        }
    }
    expect(attics).toBeGreaterThan(20);
    expect(owned).toBeGreaterThanOrEqual(attics * 0.8);
  }, 240_000);

  it('rispetta le quote dei piani (T689): in aurora con l’attico a ogni edificio i piani di ogni edificio restano quelli tirati dalle quote', () => {
    const a = mod('aurora');
    const forced: ComplexModule = { ...a, premises: { ...a.premises, attic: 1 } };
    const files = filesOf(a);
    let attics = 0;
    for (const spec of a.massings.filter((x) => !x.body))
      for (let seed = 1; seed <= 8; seed++) {
        const xml = files[a.dir + spec.program];
        const r = runMassing(forced, spec, xml, seed), plain = runMassing(a, spec, xml, seed);
        attics += r.attics;
        const tallest = (x: typeof r) => x.buildings.map((b) => Math.max(...b.columns.map((c) => { let n = 0; while (n < x.massing.Z && STOREY_LETTERS.has(x.massing.letter(c.x, c.y, n))) n++; return n; })));
        expect(tallest(r)).toEqual(tallest(plain));
      }
    expect(attics).toBeGreaterThan(0);
  }, 240_000);

  it('un attico tessuto: il corpo del kernel, da fuori, arriva sul terrazzo dalla casa dell’ultimo piano', () => {
    const m = mod('neapolis');
    const files = filesOf(m);
    let walked = 0;
    for (let seed = 1; seed <= 40 && walked < 2; seed++) {
      const spec = m.massings.find((x) => x.name === 'lot')!;
      if (!runMassing(m, spec, files[m.dir + spec.program], seed).attics) continue;
      const r = buildComplex(m, { ...files }, 'lot', seed, { retries: 0, under: false });
      if (r.info.seed !== seed) continue;
      const plan = r.info.plan!;
      const own = plan.terraces.filter((t) => typeof t.owner === 'number' && t.layer < r.info.buildings[t.building].storeys);
      if (!own.length) continue;
      expect(r.info.proof.onlyGraph).toEqual([]);
      expect(r.info.proof.storeysOut).toEqual([]);
      const walk = walkIn(r.grid, r.palette, BRICK_VPT, 0, [], 1, { jumps: false });
      for (const t of own) {
        const doors = plan.doors.filter((d) => d.type === 'terrace' && t.bays.some(([x, y, z]) => z === d.at[2] && Math.abs(x - d.at[0]) + Math.abs(y - d.at[1]) === 1));
        expect(doors.length, `seme ${seed}`).toBeGreaterThan(0);
        const on = t.bays.some(([x, y, z]) => walk.celle.some((c) => Math.floor(c.x / BAY) === x && Math.floor(c.y / BAY) === y && Math.abs(c.z - z * r.info.storey) <= 4));
        expect(on, `seme ${seed}, il terrazzo ${JSON.stringify(t.bays)}`).toBe(true);
      }
      walked++;
    }
    expect(walked).toBeGreaterThan(0);
  }, 240_000);
});

describe('i balconi praticabili (D7 C): un solaio di una casella fuori dal muro, la ringhiera, la portafinestra', () => {
  it('stanno sui piani che la tipologia dice, mai a terra', () => {
    expect(balconyStorey('first', 1, 4)).toBe(true);
    expect(balconyStorey('first', 2, 4)).toBe(false);
    expect(balconyStorey('all', 3, 4)).toBe(true);
    expect(balconyStorey('top', 3, 4)).toBe(true);
    expect(balconyStorey('top', 2, 4)).toBe(false);
    expect(balconyStorey('all', 0, 4)).toBe(false);
    expect(balconyStorey('none', 1, 4)).toBe(false);
  });

  it('la planimetria li dà a una casa per piano al più, da una stanza da cui si esce, su un muro che dà sull’aria sopra la terra libera', () => {
    const m = mod('neapolis');
    const files = filesOf(m);
    let n = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const p = complexPlan(m, files, 'lot', seed);
      const places = balconyPlaces(p.massing, p.buildings, p.plan, seed);
      n += places.length;
      const seen = new Set<string>();
      for (const b of places) {
        const key = `${b.unit}|${b.at[2]}`;
        expect(seen.has(key)).toBe(false);
        seen.add(key);
        const u = p.plan.units[b.unit];
        expect(['dwelling', 'lodging']).toContain(u.kind);
        expect(p.buildings[b.building].typology.balconies).not.toBe('none');
        expect(['living', 'bedroom', 'hotel-room', 'kitchen']).toContain(p.plan.rooms[b.room].use);
        const i = b.at[0] + b.at[1] * p.plan.X + b.at[2] * p.plan.X * p.plan.Y;
        expect(p.plan.sides(i)?.[b.d].kind).toBe('wall');
        const nx = b.at[0] + [1, 0, -1, 0][b.d], ny = b.at[1] + [0, 1, 0, -1][b.d];
        expect(p.massing.building(nx, ny)).toBe(-1);
        expect(p.massing.letter(nx, ny, b.at[2])).toBe('A');
        expect('SYG').toContain(p.massing.letter(nx, ny, 0));
      }
    }
    expect(n).toBeGreaterThan(0);
  }, 120_000);

  it('la guardia: niente di una sede che sale al solaio (un lampione, un albero) lascia la finestra', () => {
    const X = 3 * BAY, Y = 3 * BAY, Z = 3 * 32;
    const g = { X, Y, Z, cells: new Uint8Array(X * Y * Z) };
    const p = { at: [1, 1, 1] as [number, number, number], d: 0 };
    expect(balconyClear(g, p)).toBe(true);
    // A lamp's head just under the slab, in the bay beside the room (+x).
    const x = 2 * BAY + 4, y = BAY + 16, z = 32 - 2;
    g.cells[x + y * X + z * X * Y] = 5;
    expect(balconyClear(g, p)).toBe(false);
    g.cells[x + y * X + z * X * Y] = 0;
    // Something under the slab but lower than the guard's clearance is no matter.
    g.cells[x + y * X + (32 - BALCONY.clear - 2) * X * Y] = 5;
    expect(balconyClear(g, p)).toBe(true);
  });

  it('tessuti: ogni balcone ha la sua portafinestra nella planimetria (terrace), il solaio e la ringhiera nei voxel, e il corpo del kernel ci cammina sopra', () => {
    const m = mod('neapolis');
    const files = filesOf(m);
    let laid = 0;
    for (const seed of [1, 2, 4]) {
      const r = buildComplex(m, { ...files }, 'lot', seed, { retries: 0 });
      const plan = r.info.plan!;
      const balconies = plan.balconies ?? [];
      laid += balconies.length;
      if (!balconies.length) continue;
      expect(r.info.proof.balconiesOut, `seme ${seed}`).toEqual([]);
      for (const b of balconies) expect(plan.doors.some((d) => d.type === 'terrace' && d.d === b.d && d.at.join() === b.at.join())).toBe(true);
    }
    expect(laid).toBeGreaterThan(2);
  }, 240_000);
});

describe('l’Architetto scrive la planimetria di una tipologia (typology.plan)', () => {
  it('lo schema: i programmi dei piani del modulo per nome o il piano suo, un tipo di unità suo coi minimi', () => {
    const s = planSchema(mod('neapolis')) as { properties: Record<string, { enum?: string[]; properties?: Record<string, unknown> }>; required: string[] };
    expect(s.properties.upper.enum).toContain('piano-appartamenti');
    expect(s.properties.upper.enum).toContain(NEW_STOREY);
    expect(Object.keys(s.properties.unit.properties!)).toEqual(expect.arrayContaining(['program', 'rooms', 'needs', 'kind']));
    expect(s.required).toEqual(['ground', 'upper']);
  });

  it('la lettura rimanda ciò che non sta in piedi: un tipo nuovo che nessun piano tiene, «new» senza il piano, un piano che il modulo non ha', () => {
    const m = mod('neapolis');
    const taken = new Set(Object.keys(filesOf(m)).map((p) => p.slice(m.dir.length)));
    const unit = { name: 'studio', concept: 'uno studio', kind: 'shop', program: '<sequence values="AUEOSXNP"><all in="U" out="P"/><all in="E" out="P"/></sequence>', rooms: [{ letter: 'P', use: 'shop' }] };
    expect(readPlan({ unit, ground: 'terra-palazzo', upper: 'piano-appartamenti' }, m, taken)).toMatchObject({ error: expect.stringContaining('non sta in nessun piano') });
    expect(readPlan({ ground: 'terra-palazzo', upper: NEW_STOREY }, m, taken)).toMatchObject({ error: expect.stringContaining('senza un piano tuo') });
    expect(readPlan({ ground: 'terra-palazzo', upper: 'piano-che-non-c-e' }, m, taken)).toMatchObject({ error: expect.stringContaining('non è un programma di piano') });
    const ok = readPlan({ unit, storey: { name: 'piano-studi', concept: 'il piano degli studi', like: 'piano-appartamenti', units: [{ letter: 'a', unit: NEW_UNIT }] }, ground: 'terra-palazzo', upper: NEW_STOREY }, m, taken);
    expect('error' in ok).toBe(false);
    if ('error' in ok) return;
    expect(ok.units[0]).toMatchObject({ id: 'studio', unit: 'shop', program: 'plans/studio.xml', letters: { P: 'shop' } });
    expect(ok.plans[0]).toMatchObject({ name: 'piano-studi', program: 'plans/piano-appartamenti.xml', letters: { a: 'studio', b: 'appartamento' } });
    expect(ok.plan).toEqual({ ground: 'terra-palazzo', upper: 'piano-studi' });
    expect(withFallbacks(ok.plan, ok.levels, m.typologies.find((t) => t.id === 'palazzina-rosa')).upper).toEqual(['piano-studi', 'piano-ballatoio', 'piano-appartamenti']);
  });

  for (const [setting, id] of [['neapolis', 'palazzina-rosa'], ['aurora', 'graticcio-bianco'], ['steampunk', 'casa-mattoni']] as const)
    it(`i modelli locali scrivono una planimetria che regge provePlan (${setting})`, async () => {
      const m = mod(setting);
      const files = filesOf(m);
      const typology = fresh(m, id);
      expect(samplePlan(m, files, typology)).toBeTruthy();
      const r = await writePlan(council(), { mod: m, files, typology, look: 'come le altre del quartiere' });
      expect(r).toBeTruthy();
      expect(r!.calls).toBe(1);
      expect(r!.units).toHaveLength(1);
      expect(r!.plans).toHaveLength(1);
      // Proved again here, entry by entry, as a module would take them: the new kind, then its storey with it.
      const unit = r!.units[0], storey = r!.plans[0];
      expect(provePlan(m, files, { unit }, r!.files[unit.program]).errors).toEqual([]);
      const grown: ComplexModule = { ...m, units: [...(m.units ?? []), unit] };
      const grownFiles = { ...files, [m.dir + unit.program]: r!.files[unit.program] };
      expect(provePlan(grown, grownFiles, { plan: storey }, grownFiles[m.dir + storey.program], { levels: r!.levels }).errors).toEqual([]);
      expect([r!.plan.upper].flat()[0]).toBe(storey.name);
      // The manifest grown with them holds the validator.
      const man = JSON.parse(bundledFiles[`${m.dir}manifest.json`]);
      const next = { ...man, typologies: [...man.typologies, { ...typology, plan: r!.plan }], units: [...man.units, unit], plans: [...man.plans, storey] };
      expect(planErrors(next, grownFiles, m.dir)).toEqual([]);
      expect(new Validator({ check: () => undefined } as never).parseManifest(`${m.dir}manifest.json`, JSON.stringify(next)).errors).toEqual([]);
    }, 240_000);

  it('una risposta che non regge torna una volta col motivo e le misure; la seconda regge', async () => {
    const m = mod('neapolis');
    const files = filesOf(m);
    const typology = fresh(m, 'palazzina-tufo');
    const prompts: string[] = [];
    class Twice extends MockAiModels {
      async text(call: TextCall): Promise<string> {
        if (call.task !== PLAN_TASK) return super.text(call);
        prompts.push(call.prompt);
        const sample = samplePlan(m, files, typology) as { unit: Record<string, unknown> };
        // The first: a flat whose program leaves no bathroom (the kernel's minimums say so on every sheet).
        if (prompts.length === 1) return JSON.stringify({ ...sample, unit: { ...sample.unit, program: '<sequence values="AUEOSXNKD" symmetry="(xy)"><one steps="1" in="E" out="K"/><all in="U" out="D"/><all in="E" out="K"/></sequence>', rooms: [{ letter: 'K', use: 'kitchen' }, { letter: 'D', use: 'bedroom' }], needs: [] } });
        return JSON.stringify(sample);
      }
    }
    const r = await writePlan(council(new Twice()), { mod: m, files, typology, look: 'di tufo' });
    expect(r?.calls).toBe(2);
    expect(prompts[1]).toContain('does not hold');
    expect(prompts[1]).toContain('bathroom');
  }, 240_000);

  it('la planimetria scritta dall’Architetto nella prova pagata (la risposta tenuta) regge provePlan', async () => {
    const answers = JSON.parse(readFileSync('tests/fixtures/architetto-planimetria.json', 'utf8')) as Array<{ setting: string; typology: string; answer: unknown }>;
    expect(answers.length).toBeGreaterThan(0);
    for (const a of answers) {
      const m = mod(a.setting);
      const files = filesOf(m);
      const typology = fresh(m, a.typology);
      class Kept extends MockAiModels {
        async text(call: TextCall): Promise<string> {
          return call.task === PLAN_TASK ? JSON.stringify(a.answer) : super.text(call);
        }
      }
      const r = await writePlan(council(new Kept()), { mod: m, files, typology, look: '' });
      expect(r, a.setting).toBeTruthy();
      expect(r!.calls).toBe(1);
    }
  }, 240_000);

  it('una tipologia che una regione chiede arriva col suo piano e con ciò che porta al modulo (modelli locali)', async () => {
    const m = mod('steampunk');
    const files = filesOf(m);
    const t = await writeTypology(council(), { mod: m, files, wish: { name: 'casa dell’orologiaio', use: 'dwelling', massing: 'lot', look: 'mattoni e ottone', weight: 1 }, style: '' });
    expect(t).toBeTruthy();
    expect(t!.typology.plan).toBeTruthy();
    expect(t!.units.length + t!.plans.length).toBeGreaterThan(0);
    const units: UnitTypeSpec[] = [...(m.units ?? []), ...t!.units], plans: StoreyPlanSpec[] = [...(m.plans ?? []), ...t!.plans];
    const allFiles = { ...files, ...Object.fromEntries(Object.entries(t!.files).map(([p, x]) => [m.dir + p, x])) };
    expect(planErrors({ massings: m.massings, typologies: [...m.typologies, t!.typology], units, plans }, allFiles, m.dir)).toEqual([]);
  }, 240_000);
});

it('ATTIC: l’attico tiene le stanze di una casa', () => {
  expect(ATTIC.rooms).toBe(3);
});
