// T573: the «gozzo» of the third run, that the author drove as a palace. The Cartographer made it before T487 as a thing of the class
// `structure`; the Sculptor (and the regeneration of a1) sculpted it as a house one enters, furnished; the repair of T487 gave it `vehicle`
// and kept the house, because its model existed. A vehicle wears only a model of its class: on the water a vessel, whose hull the Sculptor of
// ships checks; the repair gives the class, the kernel does not let it wear the house (the generic vessel meanwhile), the director and the
// regeneration ask the Sculptor for a vessel under the same id, the validator refuses a forged vehicle of another class, the reuse never
// offers a model of another class.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { repairVehicleClaims, vehicleClaimErrors, vehicleClassFor, vehicleFor, vehicleWears } from '../src/kernel/vehicleclaim';
import { regeneratedEntry, requestOf } from '../src/kernel/regenerate';
import type { FileMap, Manifest } from '../src/kernel/types';
import type { FormComp, ModelInfo } from '../src/kernel/forms';

const GOZZO = 'obj.gozzo-tirato-a-secco';
const MODEL = 'obj-gozzo-tirato-a-secco';

/** The gozzo of `neapolis` as the repair of T487 left it (`476d533` in the copy of the run): a vehicle on the water, of the class structure. */
const gozzo = (extra: Record<string, unknown> = {}) => ({
  id: GOZZO,
  name: 'Gozzo tirato a secco',
  kind: 'entity',
  version: '0.1.0',
  description: 'Una barca da pesca di legno, tirata su dai ciottoli scuri della darsena e puntellata con due ceppi.',
  context: 'Spiaggetta di ciottoli della Darsena dei Granili',
  tags: ['barca', 'pesca', 'darsena', 'legno', 'mare', 'pescatori'],
  origin: 'cartografo',
  appearance: { glyph: 'G', color: 'hsl(137 65% 68%)', look: 'Gozzo di legno lungo circa sei metri, scafo panciuto e basso', model: MODEL, class: 'structure', taglia: 'large' },
  physics: { solid: true, radius: 0.5, pushable: false, mass: 100, friction: 1, speed: 0 },
  spawn: { tiles: ['s'], chance: 0.2, max: 1 },
  vehicle: { medium: 'water', speed: 2.5, accel: 0.8, turn: 0.6, draught: 'shallow' },
  ...extra,
});

/** The library of the copy: the gozzo's model is a house, class structure, furnished. */
const houseEntry: ModelInfo = { class: 'structure', name: 'Gozzo tirato a secco', author: 'claude-opus-5-5', seeds: 4, score: 2, interior: { rules: [{ storey: 0, room: 'hall', furniture: ['barile'], count: 3 }], author: 'claude-opus-5-5' } };

const universeWith = (manifest: Record<string, unknown>): FileMap => {
  const index = JSON.parse(bundledFiles['models/index.json']);
  index[MODEL] = houseEntry;
  return { ...bundledFiles, 'models/index.json': JSON.stringify(index, null, 1), [`models/${MODEL}.xml`]: bundledFiles['models/structure.xml'], [`modules/${GOZZO}/manifest.json`]: JSON.stringify(manifest, null, 2) };
};

describe('the class a vehicle wears (T573)', () => {
  it('on the water only a vessel; on land and in the void never a building one enters', () => {
    expect(vehicleWears('water', 'vessel')).toBe(true);
    for (const cls of ['structure', 'building', 'object', 'furniture', undefined]) expect(vehicleWears('water', cls)).toBe(false);
    // By land only what is sculpted as what goes by land (T833): a car drawn as a cupboard was driven sideways.
    expect(vehicleWears('land', 'landcraft')).toBe(true);
    for (const cls of ['furniture', 'object', 'structure', 'vessel', 'railcar']) expect(vehicleWears('land', cls), cls).toBe(false);
    expect(vehicleWears('void', 'vessel')).toBe(true);
    expect(vehicleWears('void', 'building')).toBe(false);
    expect(vehicleClassFor('water', 'structure')).toBe('vessel');
    for (const cls of ['structure', 'furniture', 'beast', undefined]) expect(vehicleClassFor('land', cls)).toBe('landcraft');
    expect(vehicleClassFor('void', 'structure')).toBe('vessel');
  });

  it('the validator refuses a forged vehicle drawn as a house, with the class to give it', () => {
    const errors = vehicleClaimErrors(gozzo() as unknown as Manifest);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/classe structure.*"vessel"/);
    expect(vehicleClaimErrors(gozzo({ appearance: { ...gozzo().appearance, class: 'vessel' } }) as unknown as Manifest)).toEqual([]);
  });

  it('the repair gives the gozzo the vessels’ class, once; a barge without vehicle takes it too, even with its model sculpted', () => {
    const files = universeWith(gozzo());
    const { changes, repaired, reclassed } = repairVehicleClaims(files);
    expect(repaired).toEqual([]);
    expect(reclassed).toEqual([GOZZO]);
    const m = JSON.parse(changes[`modules/${GOZZO}/manifest.json`]);
    expect(m.appearance).toMatchObject({ class: 'vessel', model: MODEL });
    expect(m.vehicle).toEqual(gozzo().vehicle);
    expect(repairVehicleClaims({ ...files, ...changes })).toMatchObject({ repaired: [], reclassed: [] });
    // Written by hand: left as it is.
    expect(repairVehicleClaims(universeWith(gozzo({ origin: undefined }))).reclassed).toEqual([]);
    // Before T487, without vehicle, with its house sculpted: the vehicle and the vessels' class together.
    const before = repairVehicleClaims(universeWith(gozzo({ vehicle: undefined })));
    expect(before.repaired).toEqual([GOZZO]);
    expect(JSON.parse(before.changes[`modules/${GOZZO}/manifest.json`]).appearance.class).toBe('vessel');
    expect(JSON.parse(before.changes[`modules/${GOZZO}/manifest.json`]).vehicle).toEqual(vehicleFor('water'));
  });

  it('a kernel that opens the copy repairs it, wears the generic vessel, not the house, and asks the Sculptor for a vessel under the same id', async () => {
    const k = await Kernel.boot({ files: universeWith(gozzo()), store: memoryStore(), ai: new MockAiModels() });
    expect(k.repo.log().some((c) => c.message.startsWith('riparazione:') && c.message.includes(`si disegnano come mezzi ${GOZZO}`))).toBe(true);
    const man = k.modules.get(GOZZO)!.manifest;
    expect(man.appearance?.class).toBe('vessel');
    // The house is still in the library, usable; the gozzo does not wear it.
    expect(k.forms.info(MODEL)?.class).toBe('structure');
    expect(k.wears(man, MODEL)).toBe(false);
    // A vehicle written by hand wears what its author gave it, as the repair leaves it.
    expect(k.wears({ ...man, origin: undefined }, MODEL)).toBe(true);
    const inner = k as unknown as { formFor(m: Manifest, who: string): FormComp };
    const fc = inner.formFor(man, 'darsena#o0');
    expect(fc.model).toBe('vessel');
    expect(k.forms.info(fc.model)?.class).toBe('vessel');
    expect(fc.wanted).toBe(MODEL);
    // A thing that is not a vehicle wears what its manifest names, whatever its class.
    expect(inner.formFor({ ...man, vehicle: undefined }, 'x').model).toBe(MODEL);
    // The director asks for it anew, as a vessel.
    const req = k.sculpting.missing(true).find((r) => r.id === MODEL);
    expect(req).toMatchObject({ classe: 'vessel', nome: 'Gozzo tirato a secco' });
    // Never the reuse of another class: a vessel is not among the classes the library lends.
    expect(k.sculpting.reuseOptions(req!)).toEqual([]);
    // An entity waiting for its model does not take the house when the library reloads; it takes the vessel when the Sculptor writes it.
    const id = k.ecs.spawn({ pos: { x: 0, y: 0 }, module: { id: GOZZO }, form: { ...fc } });
    k.applyFiles({ ...k.repo.working });
    expect(k.ecs.get(id, 'form').model).toBe('vessel');
    expect(k.addModel(MODEL, bundledFiles['models/vessel.xml'], { class: 'vessel', name: 'Gozzo tirato a secco' }, 'scultore: Gozzo tirato a secco')).toBe(true);
    expect(k.forms.info(MODEL)?.class).toBe('vessel');
    expect(k.ecs.get(id, 'form').model).toBe(MODEL);
    expect(k.sculpting.missing(true).some((r) => r.id === MODEL)).toBe(false);
  }, 90_000);

  it('the regeneration sculpts a vehicle’s house again as a vessel, and does not furnish it', () => {
    const wearers = [{ kind: 'module' as const, name: 'Gozzo tirato a secco', look: 'Gozzo di legno', vehicle: 'water' as const }];
    const r = requestOf(MODEL, houseEntry, wearers);
    expect(r.classe).toBe('vessel');
    expect(r.dwelling).toBeUndefined();
    expect(r.aspetto).not.toMatch(/building one enters/);
    const entry = regeneratedEntry({ id: MODEL, info: houseEntry, request: r, wearers: 1 }, { xml: '', model: 'claude-opus-5-5', score: 7 } as never);
    expect(entry.class).toBe('vessel');
    expect(entry).not.toHaveProperty('interior');
    // A house worn by a house stays a house.
    expect(requestOf(MODEL, houseEntry, [{ kind: 'module', name: 'Casa' }]).classe).toBe('structure');
  });
});
