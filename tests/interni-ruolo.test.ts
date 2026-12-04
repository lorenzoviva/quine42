// The roles of the structures and the interiors by role (T663, ADR-0347; docs/design/mondo-dalla-libreria.md § 6 and § 5 point 5, the L5 of
// its chain): a structure of the library says its role, whether it is unique, and its concept is a common noun; the Scenografo writes at the
// Genesis an interior for every role the world uses (`world/interiors.json`); the order of an interior is the type's own, its role's, the
// kernel's for a complex, none; the choice is fixed on the type's entry at its first dressing; a structure with a role enters the composer's
// draw only whole; a unique structure is dressed in one place only. Offline, on the seed's world.

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks } from '../src/kernel/chunks';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { readStructure } from '../src/kernel/agents/cartography';
import { Validator } from '../src/kernel/validator';
import {
  DEFAULT_INTERIOR_ROLES,
  interiorSource,
  mayDress,
  readRoleInteriors,
  ROLE_INTERIORS_FILE,
  ROLE_INTERIORS_MAX,
  roleInteriorsFileErrors,
  rolesToFurnish,
  wholeStructure,
  writeRoleInteriors,
} from '../src/kernel/roleinteriors';
import type { InteriorRule } from '../src/kernel/furnish';
import type { FileMap } from '../src/kernel/types';

const withConfig = (files: FileMap, patch: Record<string, unknown>): FileMap => ({ ...files, 'universe.json': JSON.stringify({ ...JSON.parse(files['universe.json']), ...patch }, null, 2) + '\n' });
/** The seed's world with the knob of the new places at zero: the kernel composes every place (T660). */
const seedNoPlaces = (): FileMap => withConfig(bundledFiles, { ai: { ...JSON.parse(bundledFiles['universe.json']).ai, coefficients: { chunks: 0 } } });

/** The seed's index with a change on some of its structures. */
function withIndex(files: FileMap, change: (id: string, info: Record<string, unknown>) => void): FileMap {
  const index = JSON.parse(files['models/index.json']) as Record<string, Record<string, unknown>>;
  for (const [id, info] of Object.entries(index)) change(id, info);
  return { ...files, 'models/index.json': JSON.stringify(index, null, 1) + '\n' };
}

const CRAFT: InteriorRule[] = [
  { storey: 0, room: 'hall', furniture: ['banco', 'barile'], count: 3 },
  { room: 'cellar', furniture: ['barile'], count: 2 },
];
const withRoles = (files: FileMap, roles: Record<string, InteriorRule[]>): FileMap => ({
  ...files,
  [ROLE_INTERIORS_FILE]: writeRoleInteriors(new Map(Object.entries(roles).map(([r, rules]) => [r as 'craft', { rules, author: 'prova' }]))),
});

/** The places of a square around the start, the nearest first. */
function around(r: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let cy = -r; cy <= r; cy++) for (let cx = -r; cx <= r; cx++) out.push([cx, cy]);
  return out.sort((a, b) => Math.max(Math.abs(a[0]), Math.abs(a[1])) - Math.max(Math.abs(b[0]), Math.abs(b[1])) || a[1] - b[1] || a[0] - b[0]);
}

async function boot(files: FileMap, chunks = new MemoryChunks()) {
  const ai = new MockAiModels();
  const calls: string[] = [];
  const text = ai.text.bind(ai);
  ai.text = (call: TextCall) => (calls.push(call.task ?? ''), text(call));
  const k = await Kernel.boot({ files, store: memoryStore(), ai, chunks });
  calls.length = 0;
  return { k, calls, chunks };
}

const entryOf = (k: Kernel, id: string) => (JSON.parse(k.files['models/index.json']) as Record<string, Record<string, unknown>>)[id];

describe('gli interni per ruolo, puri (T663)', () => {
  it('il file si legge senza fidarsi: solo i ruoli di un edificio, senza aree né strati; si riscrive uguale', () => {
    const text = JSON.stringify({ roles: { craft: { rules: [{ area: 'forge', room: 'hall', furniture: ['banco', 'ignoto'], count: 2 }, { room: 'cellar', stratum: 'clay', furniture: ['barile'], count: 9 }], author: 'x' }, tool: { rules: [{ furniture: ['banco'], count: 1 }] }, inn: 'no' } });
    const read = readRoleInteriors({ [ROLE_INTERIORS_FILE]: text }, (id) => id !== 'ignoto');
    expect([...read.keys()]).toEqual(['craft']);
    expect(read.get('craft')).toEqual({ rules: [{ room: 'hall', furniture: ['banco'], count: 2 }, { room: 'cellar', furniture: ['barile'], count: 6 }], author: 'x' });
    expect(readRoleInteriors({ [ROLE_INTERIORS_FILE]: writeRoleInteriors(read) })).toEqual(read);
    expect(readRoleInteriors({ [ROLE_INTERIORS_FILE]: '{' }).size).toBe(0);
    expect(roleInteriorsFileErrors(text).join('\n')).toMatch(/«tool» non è un ruolo di un edificio/);
    expect(roleInteriorsFileErrors(text).join('\n')).toMatch(/inn: \{ "rules"/);
    expect(roleInteriorsFileErrors(writeRoleInteriors(read))).toEqual([]);
    expect(new Validator(undefined as never).validateFile(ROLE_INTERIORS_FILE, '{"roles":{"ruin":{"rules":[]}}}').join()).toMatch(/non è un ruolo/);
  });

  it('i ruoli da arredare: quelli che il mondo usa, al più otto; senza, i più comuni di un abitato', () => {
    expect(rolesToFurnish(['shop', 'nature', 'dwelling', 'monument'])).toEqual(['dwelling', 'shop']);
    expect(rolesToFurnish([])).toEqual([...DEFAULT_INTERIOR_ROLES]);
    expect(rolesToFurnish(['dwelling', 'shop', 'craft', 'inn', 'worship', 'civic', 'defense', 'farm', 'harbour', 'storage'])).toHaveLength(ROLE_INTERIORS_MAX);
  });

  it('l’ordine: del tipo, del ruolo, del kernel per i complessi, vuoto; intera solo con l’interno; unica in un luogo solo', () => {
    expect(interiorSource({ own: true, role: true, complex: true })).toBe('own');
    expect(interiorSource({ own: false, role: true, complex: true })).toBe('role');
    expect(interiorSource({ own: false, role: false, complex: true })).toBe('kernel');
    expect(interiorSource({ own: false, role: false, complex: false })).toBe('none');
    expect(wholeStructure({ furnishable: true, own: false, roleInterior: false })).toBe(true);
    expect(wholeStructure({ role: 'craft', furnishable: true, own: false, roleInterior: false })).toBe(false);
    expect(wholeStructure({ role: 'craft', furnishable: true, own: false, roleInterior: true })).toBe(true);
    expect(wholeStructure({ role: 'craft', furnishable: false, own: false, roleInterior: false })).toBe(true);
    expect(mayDress({}, '1,1')).toBe(true);
    expect(mayDress({ unique: true }, '1,1')).toBe(true);
    expect(mayDress({ unique: true, dressed: '1,1' }, '1,1')).toBe(true);
    expect(mayDress({ unique: true, dressed: '2,1' }, '1,1')).toBe(false);
  });

  it('il Cartografo dice il ruolo e l’unicità di un concetto nuovo; il validatore li vuole giusti sulla voce', () => {
    expect(readStructure({ concept: 'un forno di quartiere', role: 'shop', unique: true })).toEqual({ concept: 'un forno di quartiere', role: 'shop', unique: true });
    expect(readStructure({ concept: 'un forno', role: 'mulino', unique: 'sì' })).toEqual({ concept: 'un forno' });
    const v = new Validator(undefined as never);
    expect(v.validateFile('models/index.json', JSON.stringify({ a: { class: 'structure', unique: 'sì', dressed: 'qui' } })).join('\n')).toMatch(/unique: true o false[\s\S]*dressed: la chiave di un luogo/);
    expect(v.validateFile('models/index.json', JSON.stringify({ a: { class: 'structure', role: 'craft', unique: true, dressed: '-3,12' } }))).toEqual([]);
  });
});

describe('gli interni per ruolo nel mondo (T663)', () => {
  it('un tipo senza ruolo resta com’è oggi: nessun interno, gli stessi piani composti', async () => {
    const plain = await boot(seedNoPlaces());
    const withFile = await boot(withRoles(seedNoPlaces(), { craft: CRAFT, dwelling: CRAFT }));
    expect(withFile.k.forms.interiorSpec('struttura-fucina')).toEqual(plain.k.forms.interiorSpec('struttura-fucina'));
    expect(withFile.k.forms.interiorSpec('struttura-fucina')).toBeUndefined();
    for (const [cx, cy] of around(2)) expect(await withFile.k.composeAt(cx, cy)).toEqual(await plain.k.composeAt(cx, cy));
    // Dressed, a type without a role is not touched: its entry stays as it was.
    const before = withFile.k.files['models/index.json'];
    expect(withFile.k.dressStructure('struttura-fucina', '4,2')).toBe(false);
    expect(withFile.k.files['models/index.json']).toBe(before);
  }, 120_000);

  it('l’interno del ruolo: la stessa forma a ogni seme e su ogni macchina, fissato alla prima vestizione e poi mai cambiato', async () => {
    const files = withRoles(withIndex(seedNoPlaces(), (id, info) => id === 'struttura-fucina' && (info.role = 'craft')), { craft: CRAFT });
    const a = await boot(files);
    const b = await boot(files);
    const spec = a.k.forms.interiorSpec('struttura-fucina');
    expect(spec).toEqual({ rules: CRAFT, author: 'role:craft' });
    // The same request (the program, the interior, the furniture's programs, the seed) on two machines and twice on one.
    for (const seed of [1, 2, 3]) {
      const one = a.k.forms.request('struttura-fucina', seed);
      expect(one?.interior?.rules).toEqual(CRAFT);
      expect(b.k.forms.request('struttura-fucina', seed)).toEqual(one);
      expect(a.k.forms.request('struttura-fucina', seed)).toEqual(one);
    }
    // And the same furnished building, voxel by voxel.
    const fa = await a.k.forms.settled('struttura-fucina', 1);
    const fb = await b.k.forms.settled('struttura-fucina', 1);
    expect(fa?.furnished).toBe(true);
    expect(fa?.result?.grid.cells).toEqual(fb?.result?.grid.cells);
    // The first dressing writes the role's rules on the entry: the choice is the type's now.
    expect(a.k.dressStructure('struttura-fucina', '1,-2')).toBe(true);
    expect(entryOf(a.k, 'struttura-fucina')).toMatchObject({ role: 'craft', dressed: '1,-2', interior: { rules: CRAFT, author: 'role:craft' } });
    expect(a.k.dressStructure('struttura-fucina', '5,5')).toBe(false);
    // The role's interior written anew (the enrichment of another day) does not change a type already dressed; a type not dressed yet takes it.
    const other: InteriorRule[] = [{ furniture: ['letto'], count: 1 }];
    const tempio = 'struttura-tempio-della-luna';
    const next = withRoles(withIndex({ ...a.k.repo.working }, (id, info) => id === tempio && (info.role = 'craft')), { craft: other });
    a.k.applyFiles(next);
    expect(a.k.forms.interiorSpec('struttura-fucina')?.rules).toEqual(CRAFT);
    expect(a.k.forms.interiorSpec(tempio)?.rules).toEqual(other);
    // The Scenografo no longer furnishes a type its role furnishes.
    expect(a.k.furnishing.wants('struttura-fucina')).toBe(false);
    expect(a.k.furnishing.wants(tempio)).toBe(false);
  }, 300_000);

  it('una struttura col ruolo entra nel sorteggio solo intera; i luoghi la vestono e la fissano, e lo Scenografo non è chiamato senza il Concilio', async () => {
    // Every structure of the seed with a role: without the file none is whole, and the composer draws none of them.
    const roled = withIndex(seedNoPlaces(), (id, info) => {
      if (id.startsWith('struttura-')) info.role = 'craft';
    });
    const bare = await boot(roled);
    for (const [cx, cy] of around(3)) for (const s of (await bare.k.composeAt(cx, cy))?.structures ?? []) expect(s.complex, `${cx},${cy}: ${s.concept}`).toBeDefined();
    // With the role's interior they are whole: the places wear them, and each type worn is fixed on its entry.
    const { k, calls } = await boot(withRoles(roled, { craft: CRAFT }));
    const worn = new Set<string>();
    for (const [cx, cy] of around(4)) {
      await k.planAhead(cx, cy);
      for (const id of k.ecs.query('structure')) {
        const s = k.ecs.get(id, 'structure') as { model?: string };
        const f = k.ecs.get(id, 'form') as { model: string };
        if (s.model?.startsWith('struttura-') && f.model === s.model) worn.add(s.model);
      }
    }
    expect(worn.size).toBeGreaterThan(0);
    for (const id of worn) expect(entryOf(k, id), id).toMatchObject({ dressed: expect.stringMatching(/^-?\d+,-?\d+$/), interior: { author: 'role:craft' } });
    k.furnishing.pump();
    expect(calls.filter((t) => t === 'interior.design' || t === 'genesis.interiors' || t === 'chunk.plan')).toEqual([]);
    expect(k.furnishing.blocked()).toMatch(/locali/);
  }, 300_000);

  it('una struttura unica non è mai vestita due volte', async () => {
    const count = async (files: FileMap) => {
      const { k } = await boot(files);
      const by = new Map<string, string[]>();
      for (const [cx, cy] of around(5)) {
        await k.planAhead(cx, cy);
        const plan = k.chunks.get(`${cx},${cy}`)?.plan;
        if (!plan || plan.block) continue;
        for (const s of plan.structures ?? []) if (s.complex === undefined) by.set(s.concept, [...(by.get(s.concept) ?? []), `${cx},${cy}`]);
      }
      return { k, by };
    };
    const plain = await count(seedNoPlaces());
    // Without uniqueness some structure stands in more places: the test would prove nothing otherwise.
    expect([...plain.by.values()].some((p) => p.length > 1)).toBe(true);
    const unique = await count(withIndex(seedNoPlaces(), (id, info) => id.startsWith('struttura-') && (info.unique = true)));
    expect(unique.by.size).toBeGreaterThan(0);
    for (const [concept, places] of unique.by) expect(places, concept).toHaveLength(1);
    // And each says on its entry the place that has it.
    for (const [concept, [place]] of unique.by) {
      const ids = Object.entries(JSON.parse(unique.k.files['models/index.json']) as Record<string, { name?: string; dressed?: string }>).filter(([, e]) => e.name === concept);
      expect(ids.some(([, e]) => e.dressed === place), concept).toBe(true);
    }
  }, 300_000);

  it('la Genesi scrive gli interni dei ruoli che il mondo usa; i modelli locali rispondono; ciò che c’è resta', async () => {
    const { k, calls } = await boot(withIndex(bundledFiles, (id, info) => id === 'struttura-fucina' && (info.role = 'craft')));
    expect(k.usedRoles()).toEqual(['craft']);
    const written = await k.designRoleInteriors(undefined);
    expect(written).toEqual(['craft']);
    expect(calls.filter((t) => t === 'genesis.interiors')).toHaveLength(1);
    const read = readRoleInteriors(k.files);
    expect(read.get('craft')?.rules.length).toBeGreaterThan(0);
    expect(read.get('craft')?.author).toBeUndefined();
    for (const r of read.get('craft')!.rules) expect(r.area).toBeUndefined();
    expect(k.forms.interiorSpec('struttura-fucina')?.author).toBe('role:craft');
    // A role that has one keeps it; the others the world asks are written.
    calls.length = 0;
    expect(await k.designRoleInteriors(['craft', 'inn'])).toEqual(['inn']);
    expect(calls.filter((t) => t === 'genesis.interiors')).toHaveLength(1);
    expect(readRoleInteriors(k.files).get('craft')).toEqual(read.get('craft'));
  }, 300_000);
});
