// What goes by land is a vehicle (T833, ADR-0453): its kinds and the words that say them, the generics of the seed (as `tools/generici/mezzi.ts` writes them, each what the kernel asks of its
// kind), what the Sculptor is told and refused, how it rolls and who drives it through a town, where it parks. Pure: the world is in `mezzi-di-terra-mondo.test.ts`.

import { describe, expect, it } from 'vitest';
import { landcraftFiles, landcraftPrograms } from '../tools/generici/mezzi';
import { bundledFiles } from '../src/kernel/bundle';
import type { TextCall } from '../src/kernel/ai/models';
import { MockAiModels } from '../src/kernel/ai/mock';
import { Council } from '../src/kernel/agents/council';
import { assembleManifest, FORGE_CLASSES, type Concept, type PhysicsSpec } from '../src/kernel/agents/forge';
import { checkProgram, describe as requestOf, EXAMPLE_CHARS, examplesFor, sculpt, sculptorSection } from '../src/kernel/agents/sculptor';
import { Input } from '../src/kernel/input';
import { LANDCRAFT_GENERICS, LANDCRAFT_LEAST, landcraftErrors, landKindIn, measureLandcraft, SEED_LANDCRAFT, standInsOf } from '../src/kernel/landcraft';
import { GENERIC } from '../src/kernel/modeldirector';
import { landcraftIn, landcraftSaidErrors } from '../src/kernel/settingsdata';
import { instanceSeed } from '../src/kernel/rng';
import type { Manifest } from '../src/kernel/types';
import { helmCourse, newVehicle, turnBetween, vehicleSpecErrors, vehicleSpecOf, type VehicleState } from '../src/kernel/vehicle';
import { CORNER, PASSAGE, repairVehicleClaims, spotTiles, vehicleClaimErrors, vehicleFor, vehicleSpot, type SpotGround } from '../src/kernel/vehicleclaim';
import { drive, landStep, newDriver, WHEELS, wheelsOf } from '../src/kernel/wheels';
import { analyse } from '../src/mj/check';
import { boxOf, LAND_KINDS, LANDCRAFT, landcraftOf, landKindOfBox, TILE, type LandKind } from '../src/mj/classes';
import { compileMjx } from '../src/mj/model';
import { runMjx } from '../src/mj/run';
import { fitsAmong, goRound, hullOf, rolls, town } from './strade';

const library = JSON.parse(bundledFiles['models/index.json']!) as Record<string, { class: string; seeds?: number; author?: string }>;
const modelOf = (kind: LandKind) => SEED_LANDCRAFT[kind]!.model!;
const xmlOf = (kind: LandKind) => bundledFiles[`models/${modelOf(kind)}.xml`]!;

/** What the kernel measures of a program in the box of a kind, and why it is not one. */
function read(xml: string, kind: LandKind, seed = 1) {
  const box = boxOf(landcraftOf(kind)), m = compileMjx(xml, { size: box });
  const r = runMjx(m, instanceSeed(seed), { deadline: 20_000 });
  const measure = measureLandcraft(r.grid, m.program.palette, TILE, kind);
  return { measure, errors: landcraftErrors(measure, TILE, kind, box), whole: analyse(r, m.program.palette, { grounded: true }) };
}
/** A program of plain blocks in the box of a kind: from a voxel to another, a letter; P the paint, D, S, A, H the letters of the places. */
const blocks = (kind: LandKind, list: ReadonlyArray<readonly [string, number, number, number, number, number, number]>): string => {
  const areas: Record<string, string> = { D: 'driver', S: 'saddle', A: 'seat', H: 'helm' };
  const letters = [...new Set(list.map(([c]) => c))];
  return `<sequence values="B${letters.join('')}" size="${boxOf(landcraftOf(kind)).join(' ')}">${letters.map((c) => `<color symbol="${c}" value="8a5a2b"${areas[c] ? ` area="${areas[c]}"` : ''}/>`).join('')}${list
    .map(([c, x0, y0, z0, x1, y1, z1]) => `<box at="${(x0 + x1) / 2} ${(y0 + y1) / 2} ${z0}" size="${x1 - x0 + 1} ${y1 - y0 + 1} ${z1 - z0 + 1}" color="${c}"/>`)
    .join('')}</sequence>`;
};

describe('i generi dei mezzi di terra e le loro parole', () => {
  it('il nome di un mezzo dice il suo genere, nella lingua del suo mondo: quelli dei tre mondi di T743, qualcuno in inglese', () => {
    const said: Array<[string, LandKind]> = [
      ['Utilitaria parcheggiata lungo il marciapiede', 'car'], ['Bicicletta da città sul cavalletto', 'bicycle'], ['Vespa 125 sul cavalletto', 'motorbike'], ['Moto da strada sul cavalletto', 'motorbike'], ['Motorino a bordo strada', 'motorbike'],
      ["Carrozza di città con le lanterne d'ottone", 'carriage'], ['Carretto delle caldarroste', 'handcart'], ['Velocipede di ferro a ruota alta', 'bicycle'], ['Carro del fieno', 'cart'], ['Carretto a mano', 'handcart'],
      ['Vecchio autobus di linea', 'bus'], ['Furgone del latte', 'van'], ['Hay cart', 'cart'], ['Milk van', 'van'], ['Old bicycle', 'bicycle'],
    ];
    for (const [name, kind] of said) expect(landKindIn(name), name).toBe(kind);
    for (const name of ['Fontana', 'Cartello', 'Automa di ferro', '', undefined, 7]) expect(landKindIn(name), String(name)).toBeUndefined();
    // A kind nobody says is an open cart: it carries anything, in any age.
    expect(vehicleFor('land', {}, 'Trabiccolo').kind).toBe('cart');
  });

  it('sono dati del seme, e un universo dice i suoi: un genere solo, gli altri restano quelli del seme; ciò che non regge è detto', () => {
    expect(Object.keys(SEED_LANDCRAFT).sort()).toEqual([...LAND_KINDS].sort());
    const path = 'modules/world.settings/manifest.json', m = JSON.parse(bundledFiles[path]!);
    const own = { ...bundledFiles, [path]: JSON.stringify({ ...m, landcraft: { car: { words: { it: { words: ['trottolino'] } }, model: 'landcraft-van' } } }) };
    const said = landcraftIn(own);
    expect(landKindIn('Trottolino rosso', said)).toBe('car');
    expect(landKindIn('Bicicletta', said)).toBe('bicycle');
    expect(standInsOf('car', said)).toEqual(['landcraft-van', 'landcraft-car', 'landcraft']);
    expect(landcraftSaidErrors({ aeroplano: {}, car: { model: '../x' }, bus: { words: 'bus' } })).toHaveLength(3);
    // One that does not hold is not read: the seed's.
    expect(landcraftIn({ ...bundledFiles, [path]: JSON.stringify({ ...m, landcraft: { aeroplano: {} } }) })).toBe(SEED_LANDCRAFT);
  });

  it('il manifest dice il genere, che solo su terra ha senso; la Fucina lo scrive, con la classe e senza taglia', () => {
    expect(vehicleSpecOf({ medium: 'land', kind: 'car' })?.kind).toBe('car');
    expect(vehicleSpecOf({ medium: 'land', kind: 'aeroplano' })).not.toHaveProperty('kind');
    expect(vehicleSpecErrors({ medium: 'land', kind: 'aeroplano' })).toHaveLength(1);
    expect(vehicleSpecErrors({ medium: 'water', kind: 'car' })).toHaveLength(1);
    expect(FORGE_CLASSES).not.toContain('landcraft');
    const concept = (o: Partial<Concept>): Concept => ({ name: 'Furgone del latte', type: 'object', description: 'd', lore: 'l', look: 'a milk van', size: 'large', class: 'furniture', context: { terrains: ['g'], places: '', rarity: 0.1 }, interaction: 'none', controls: [], tags: [], vehicle: 'land', ...o });
    const physics = { solid: true, pushable: false, mass: 1, friction: 1, radius: 0.4, speed: 0, weight: 1, stackable: false, max_stack: 1, equippable: false } as PhysicsSpec;
    const made = (o: Partial<Concept>) => assembleManifest('obj.prova', concept(o), physics, { logic: 'local M = {}\nreturn M\n' }, ['g'], 'agente');
    expect(made({}).vehicle).toMatchObject({ medium: 'land', kind: 'van' });
    expect(made({ vehicle_kind: 'bus' }).vehicle).toMatchObject({ kind: 'bus' });
    expect(made({}).appearance).toMatchObject({ class: 'landcraft' });
    expect(made({}).appearance).not.toHaveProperty('size');
    expect(made({}).appearance).not.toHaveProperty('taglia');
    // What does not say it goes back to who wrote it.
    const m = made({});
    expect(vehicleClaimErrors(m)).toEqual([]);
    expect(vehicleClaimErrors({ ...m, vehicle: { medium: 'land' } } as Manifest)[0]).toContain('vehicle.kind');
    expect(vehicleClaimErrors({ ...m, appearance: { ...m.appearance!, class: 'furniture' } } as Manifest)[0]).toContain('"landcraft"');
  });

  it('i mezzi di un mondo già nato prendono la classe e il genere una volta sola, senza la taglia del mobile che erano', () => {
    const cart = { id: 'obj.carro', name: 'Carro del fieno', kind: 'entity', origin: 'genesi', appearance: { model: 'obj-carro', class: 'vessel', taglia: 'large', look: 'x' }, vehicle: { medium: 'land', speed: 2, accel: 1, turn: 0.5 } };
    const files = { ...bundledFiles, 'modules/obj.carro/manifest.json': JSON.stringify(cart) };
    const { changes, repaired, reclassed } = repairVehicleClaims(files);
    expect([repaired, reclassed]).toEqual([[], ['obj.carro']]);
    const m = JSON.parse(changes['modules/obj.carro/manifest.json']);
    expect(m.appearance).toEqual({ model: 'obj-carro', class: 'landcraft', look: 'x' });
    expect(m.vehicle).toEqual({ medium: 'land', speed: 2, accel: 1, turn: 0.5, kind: 'cart' });
    expect(repairVehicleClaims({ ...files, ...changes }).changes).toEqual({});
  });
});

describe('i generici dei mezzi di terra', () => {
  it('uno per genere, scritti dal loro generatore, nella libreria del seme; fra ciò che lo Scultore non rifà', () => {
    const programs = landcraftPrograms();
    expect(Object.keys(programs).sort()).toEqual([...LANDCRAFT_GENERICS].sort());
    for (const [path, text] of Object.entries(landcraftFiles(library))) if (path !== 'models/index.json') expect(bundledFiles[path], `${path}: npx vite-node tools/generici/costruisci.ts`).toBe(text);
    for (const kind of LAND_KINDS) {
      expect(library[modelOf(kind)], kind).toMatchObject({ class: 'landcraft', author: expect.stringContaining('mano') });
      expect(GENERIC.has(modelOf(kind)), kind).toBe(true);
      // Each teaches the Sculptor its kind (`examplesFor`).
      expect(xmlOf(kind).length, kind).toBeLessThanOrEqual(EXAMPLE_CHARS);
      expect(xmlOf(kind)).toContain(`size="${boxOf(landcraftOf(kind)).join(' ')}"`);
    }
  });

  it.each(LAND_KINDS.map((k) => [k]))('%s: a ogni seme va verso y grande, riempie la sua scatola, chi guida ci sta e ha i comandi davanti', (kind) => {
    const { ride, tiles } = LANDCRAFT[kind];
    for (let seed = 1; seed <= (library[modelOf(kind)].seeds ?? 1); seed++) {
      const { measure: m, errors, whole } = read(xmlOf(kind), kind, seed);
      expect(errors, `seme ${seed}`).toEqual([]);
      // Of one piece: the horse in its shafts, the pedals on their cranks, the wheel on its column.
      expect(whole.errors, `seme ${seed}`).toEqual([]);
      expect(whole.parts, `seme ${seed}`).toBe(1);
      expect(m.length).toBeGreaterThan(m.width);
      if (ride === 'afoot') {
        // Who pushes it stands behind, its grips at small y.
        expect(m.helm!.y).toBeLessThan((tiles[1] * TILE) / 4);
        continue;
      }
      expect(m.driver!.posture).toBe(ride === 'astride' ? 'straddle' : 'drive');
      expect(m.helm!.y).toBeGreaterThan(m.driver!.y);
      if (ride === 'inside') {
        // Under the roof, which is over the head of who sits there: until T833 the driver stuck out of it.
        expect(m.head).toBeGreaterThanOrEqual(LANDCRAFT_LEAST.head * TILE);
        expect(m.driver!.z + m.head!).toBeLessThan(tiles[2] * TILE);
      }
      if (kind === 'car') expect(m.seats).toBeGreaterThanOrEqual(3);
      if (kind === 'bus') expect(m.seats).toBeGreaterThanOrEqual(6);
    }
  }, 120_000);
});

describe('lo Scultore dei mezzi di terra', () => {
  const car = (list: Parameters<typeof blocks>[1]) => read(blocks('car', list), 'car').errors;
  /** The body of a car of blocks: floor, seat, wheel, a roof on four posts. */
  const body: Array<readonly [string, number, number, number, number, number, number]> = [
    ['P', 2, 1, 0, 37, 78, 7], ['D', 22, 36, 8, 31, 46, 8], ['H', 22, 52, 12, 30, 53, 18], ['P', 4, 16, 34, 35, 58, 35], ['P', 4, 16, 8, 5, 17, 33], ['P', 34, 16, 8, 35, 17, 33], ['P', 4, 57, 8, 5, 58, 33], ['P', 34, 57, 8, 35, 58, 33],
  ];

  it('un mezzo di traverso, corto, senza posto, all’indietro o dove si batte la testa torna indietro col motivo', () => {
    expect(car(body)).toEqual([]);
    expect(car([['P', 1, 30, 0, 38, 48, 20]])[0]).toMatch(/di traverso.*y grande/);
    const short = car(body.map(([c, x0, y0, z0, x1, y1, z1]) => [c, x0, Math.max(y0, 14), z0, x1, Math.min(y1, 60), z1] as const));
    expect(short[0]).toMatch(/è corto.*misura vera/);
    expect(car(body.filter(([c]) => c !== 'D'))[0]).toMatch(/senza posto di guida.*area="driver"/);
    expect(car(body.filter(([c]) => c !== 'H'))[0]).toMatch(/senza comandi.*volante/);
    expect(car(body.map((b) => (b[0] === 'H' ? (['H', 22, 26, 12, 30, 27, 18] as const) : b))).join()).toMatch(/all'indietro/);
    expect(car([...body, ['P', 20, 30, 22, 33, 50, 23]])[0]).toMatch(/batte la testa/);
    expect(read(blocks('bicycle', [['P', 6, 1, 0, 13, 38, 14]]), 'bicycle').errors[0]).toMatch(/area="saddle"/);
    // A handcart whose handles are before it: who pushes walks behind.
    expect(read(blocks('handcart', [['P', 2, 1, 0, 17, 48, 14], ['H', 3, 46, 16, 4, 48, 17], ['H', 15, 46, 16, 16, 48, 17]]), 'handcart').errors.join()).toMatch(/stanghe.*davanti/);
    // The letter of the driver's seat on the top of its back too, as a Sculptor writes it: one drives from one seat, the one before the wheel.
    const bench = read(blocks('car', [...body, ['P', 22, 32, 8, 31, 34, 25], ['D', 22, 32, 26, 31, 34, 26]]), 'car');
    expect(bench.errors).toEqual([]);
    expect(bench.measure.driver).toMatchObject({ z: 9 });
    // As the Sculptor's own check says it, of a program in its box.
    expect(checkProgram(blocks('car', [['P', 1, 30, 0, 38, 48, 20]]), landcraftOf('car'), undefined).error).toMatch(/di traverso/);
    expect(checkProgram(xmlOf('car'), landcraftOf('car'), undefined).error).toBeUndefined();
  });

  it('la richiesta dice la scatola del genere e i numeri che il kernel controlla; il primo esempio è il generico del suo genere', () => {
    for (const kind of LAND_KINDS) {
      const req = { id: `obj-${kind}`, nome: 'Prova', aspetto: 'x', classe: 'landcraft', land: { kind, like: modelOf(kind) } };
      const text = requestOf(req, landcraftOf(kind)), box = boxOf(landcraftOf(kind));
      expect(text).toContain(`box ${box.join(' × ')} voxels`);
      expect(text).toContain(`size="${box.join(' ')}"`);
      expect(text).toContain(LANDCRAFT[kind].ride === 'astride' ? 'area="saddle"' : LANDCRAFT[kind].ride === 'afoot' ? 'pushes' : 'area="driver"');
      expect(examplesFor(bundledFiles, req)[0], kind).toBe(xmlOf(kind).trim());
      expect(LANDCRAFT[landKindOfBox(box)!].tiles).toEqual(LANDCRAFT[kind].tiles);
    }
    expect(sculptorSection(bundledFiles, 'coachbuilder')).toContain('## Land vehicles');
  });

  it('un programma di traverso torna allo Scultore col motivo, e il secondo entra', async () => {
    const prompts: string[] = [];
    class First extends MockAiModels {
      async text(call: TextCall): Promise<string> {
        if (call.task !== 'model.sculpt') return super.text(call);
        prompts.push(call.prompt);
        return prompts.length === 1 ? blocks('car', [['P', 1, 30, 0, 38, 48, 20]]) : super.text(call);
      }
    }
    const council = new Council(new First(), () => ({ files: bundledFiles, palette: {}, catalog: [] }));
    const r = await sculpt(council, { id: 'obj-utilitaria', nome: 'Utilitaria', aspetto: 'una piccola auto', classe: 'landcraft', land: { kind: 'car', like: 'landcraft-car' } }, undefined, { semplici: 1, revisione: false, giudizio: false });
    expect(prompts).toHaveLength(2);
    expect(prompts[1]).toMatch(/It does not pass: mezzo di terra: sta di traverso/);
    expect(r?.xml).toContain('size="40 80 40"');
  }, 60_000);
});

describe('su ruote, non su acqua', () => {
  const open = () => true;

  it('gira attorno all’asse dietro, non più stretto delle sue ruote; frena e si ferma, mai alla deriva', () => {
    const { spec, length } = hullOf('car'), { axle, tight, round } = wheelsOf(spec, length);
    expect(axle).toBeCloseTo(WHEELS.axle * length);
    // Round a full circle with the helm over: its axle draws one of its tightest radius, in a street of eight tiles.
    const v: VehicleState = { ...newVehicle(0), anchored: false, thrust: 1, steer: 1, speed: round }, at = { x: 0, y: 0 };
    let x0 = 0, x1 = 0;
    for (let i = 0; i < 600; i++) {
      rolls(v, spec, length, at, 1 / 60, open);
      const ax = at.x - Math.sin(v.heading) * axle;
      (x0 = Math.min(x0, ax)), (x1 = Math.max(x1, ax));
    }
    expect((x1 - x0) / 2).toBeCloseTo(tight, 0);
    expect(x1 - x0).toBeLessThan(8);
    expect(v.speed).toBeLessThanOrEqual(round + 1e-9);
    // From its full speed it stops within its own length, with the key let go.
    const w: VehicleState = { ...newVehicle(0), anchored: false, speed: spec.speed }, stop = { x: 0, y: 0 };
    for (let i = 0; i < 120; i++) rolls(w, spec, length, stop, 1 / 60, open);
    expect(w.speed).toBe(0);
    expect(stop.y).toBeLessThan(length);
    // What is pushed by hand turns about its middle, where one stands behind it.
    expect(wheelsOf(hullOf('handcart').spec, 2.4).axle).toBe(0);
    expect(landStep({ ...newVehicle(0), speed: 1 }, spec, length, 1 / 60).turn).toBe(0);
  });

  it('avanti è dove punta il tasto: quattro tasti, quattro giri di camera, da ogni verso; la via alle spalle si prende in retromarcia o voltandosi', () => {
    for (const kind of ['car', 'bicycle', 'carriage', 'handcart'] as const) {
      const { spec, length } = hullOf(kind);
      for (let turns = 0; turns < 4; turns++)
        for (const key of ['up', 'right', 'down', 'left'] as const)
          for (const bow of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
            const input = new Input();
            input.rotate(turns);
            input.setHeld(key, true);
            const held = (a: string) => input.isHeld(a), course = helmCourse(held)!;
            const v: VehicleState = { ...newVehicle(bow), anchored: false, helm: 'me' }, at = { x: 0, y: 0 }, who = newDriver();
            const behind = Math.abs(turnBetween(bow, course)) > 3;
            let astern = false, first = 0;
            const s = kind === 'carriage' ? 14 : 9;
            for (let i = 0; i < s * 60; i++) {
              Object.assign(v, drive(who, held, v, spec, length, at, i / 60, open));
              rolls(v, spec, length, at, 1 / 60, open);
              if (v.speed < -0.01) astern = true;
              if (i === 60) first = at.x * Math.sin(course) + at.y * Math.cos(course);
            }
            const said = `${kind} ${key}, camera ${turns}, prua ${bow.toFixed(1)}`;
            // It ends going there, its bow there: never across, never backwards.
            expect(Math.abs(turnBetween(v.heading, course)), said).toBeLessThan(0.05);
            expect(v.speed, said).toBeGreaterThan(1);
            expect(at.x * Math.sin(course) + at.y * Math.cos(course), said).toBeGreaterThan(3);
            // A car asked for the way at its back backs, at once; who rides astride or pushes turns round.
            expect(astern, said).toBe(behind && (kind === 'car' || kind === 'carriage'));
            if (behind && kind === 'car') expect(first, said).toBeGreaterThan(0.1);
          }
    }
  }, 60_000);

  it('la scritta della camera: lo stesso tasto, un quarto di giro, un’altra via del mondo', () => {
    const ways = [0, 1, 2, 3].map((turns) => {
      const input = new Input();
      input.rotate(turns);
      input.setHeld('up', true);
      return Math.round((helmCourse((a) => input.isHeld(a))! * 180) / Math.PI);
    });
    expect(new Set(ways.map((w) => ((w % 360) + 360) % 360)).size).toBe(4);
  });

  it('una mano che guida per un isolato: in strada e in vicolo, fra i lampioni e le auto in sosta, a destra e a sinistra', () => {
    const street = town(2, 4), parked = town(2, 4, true), lane = town(1, 2);
    for (const right of [true, false]) {
      for (const kind of ['bicycle', 'motorbike', 'handcart', 'car', 'carriage'] as const) {
        for (const [t, name] of [[street, 'strada'], [parked, 'con le auto in sosta']] as const) {
          const r = goRound(t, kind, right), said = `${kind} in ${name} ${right ? 'a destra' : 'a sinistra'}: ${JSON.stringify({ ...r, track: r.track.length })}`;
          expect(r.done, said).toBe(true);
          expect(r.still, said).toBeLessThan(2);
        }
      }
      for (const kind of ['bicycle', 'handcart'] as const) expect(goRound(lane, kind, right).done, `${kind} in un vicolo`).toBe(true);
    }
    // As it went before T833, a boat on the land, a car as large as it is never came round the second corner.
    expect(goRound(street, 'car', true, 'before').done).toBe(false);
  }, 120_000);

  it('urta con l’impronta vera: un muro lo ferma col muso, un lampione che tocca di striscio lo scosta e lo lascia passare', () => {
    const { spec, points, rim, length } = hullOf('car');
    const go = (hit: (x: number, y: number) => boolean, s: number) => {
      const v: VehicleState = { ...newVehicle(0), anchored: false, helm: 'me' }, at = { x: 0, y: 0 }, who = newDriver();
      let bumps = 0;
      for (let i = 0; i < s * 60; i++) {
        Object.assign(v, drive(who, (a) => a === 'down', v, spec, length, at, i / 60, fitsAmong(rim, hit)));
        if (rolls(v, spec, length, at, 1 / 60, fitsAmong(points, hit)).bumped) bumps++;
      }
      return { ...at, bumps, heading: v.heading };
    };
    const wall = go((_x, y) => y > 10, 6);
    expect(wall.y).toBeGreaterThan(10 - length / 2 - 0.3);
    expect(wall.y).toBeLessThanOrEqual(10 - length / 2 + 0.05);
    expect(Math.abs(wall.x)).toBeLessThan(0.3);
    expect(wall.bumps).toBeGreaterThan(0);
    // A post a tile off its middle, before its wing.
    const post = go((x, y) => Math.abs(x - 0.8) < 0.25 && Math.abs(y - 8) < 0.25, 6);
    expect(post.y).toBeGreaterThan(14);
  });
});

describe('dove si parcheggia', () => {
  const S = 18;
  /** A place with a street along y in its middle, `walk` · `road` · `walk` tiles, houses on both sides; `lamps`: on the kerb of the right sidewalk, every eight. */
  const streetOf = (walk: number, road: number, lamps = false): SpotGround & { free(x: number, y: number): boolean } => {
    const x0 = Math.floor((S - 2 * walk - road) / 2), x1 = x0 + 2 * walk + road;
    const inside = (c: number) => c >= x0 && c < x1, lamp = (c: number, r: number) => lamps && c === x0 + walk + road && r % 8 === 4;
    const border = (_c: number, r: number) => r === 0 || r === S - 1;
    const free = (c: number, r: number) => inside(c) && !lamp(c, r);
    return { side: S, carries: (c) => inside(c), walks: (c) => inside(c), taken: (c, r) => lamp(c, r) || border(c, r), border, street: (c) => (c >= x0 + walk && c < x1 - walk ? 2 : inside(c) ? 1 : 0), way: (c) => inside(c), free };
  };
  /** How wide the way beside a parked box is, on its freer side, for its whole length. */
  const passage = (g: { free(x: number, y: number): boolean }, spot: { x: number; y: number }, across: number, along: number): number =>
    Math.max(
      ...[1, -1].map((side) => {
        let least = Infinity;
        for (let y = spot.y - along / 2; y < spot.y + along / 2; y += 0.25) {
          let wide = 0;
          while (wide < 9 && g.free(Math.floor(spot.x + side * (across / 2 + wide + 0.125)), Math.floor(y))) wide += 0.25;
          least = Math.min(least, wide);
        }
        return least;
      }),
    );

  it('in una strada di città ogni mezzo sta lungo la strada, accosto al marciapiede, e lascia passare un altro', () => {
    for (const lamps of [false, true])
      for (const kind of ['bicycle', 'motorbike', 'handcart', 'cart', 'carriage', 'car'] as const) {
        const g = streetOf(2, 4, lamps), [across, along] = LANDCRAFT[kind].tiles;
        const spot = vehicleSpot(g, [across, along]);
        expect(spot, kind).toBeDefined();
        expect(spot!.heading, kind).toBe(0);
        expect(passage(g, spot!, across, along), `${kind} ${JSON.stringify(spot)}`).toBeGreaterThanOrEqual(PASSAGE);
        // By a kerb: at most half a tile over it, never in the middle of the road.
        const x0 = (S - 8) / 2 + 2, off = Math.min(Math.abs(spot!.x - across / 2 - x0), Math.abs(spot!.x + across / 2 - (x0 + 4)));
        expect(off, kind).toBeLessThanOrEqual(0.5);
        for (const i of spotTiles(spot!, [across, along], S)) expect(g.free(i % S, Math.floor(i / S)), kind).toBe(true);
      }
    // A bus has room on an avenue, and leaves the others theirs.
    const avenue = streetOf(3, 8), [w, l] = LANDCRAFT.bus.tiles, bus = vehicleSpot(avenue, [w, l])!;
    expect(passage(avenue, bus, w, l)).toBeGreaterThanOrEqual(PASSAGE);
  });

  it('alla bocca di un incrocio non si lascia niente, se più in là c’è posto lungo la strada (T839)', () => {
    const g = streetOf(2, 4), from = (y: number): SpotGround => ({ ...g, crossing: (_c, r) => Math.max(0, y - r - 1, r - y) });
    for (const kind of ['bicycle', 'car', 'cart'] as const) {
      const [across, along] = LANDCRAFT[kind].tiles, spot = vehicleSpot(from(-4), [across, along], [9, 2])!;
      expect(Math.min(...spotTiles(spot, [across, along], S).map((i) => Math.floor(i / S))) + 4, kind).toBeGreaterThanOrEqual(CORNER);
      expect(passage(g, spot, across, along), kind).toBeGreaterThanOrEqual(PASSAGE);
      // Where the whole street is by its crossings, as far from both as there is room.
      const short: SpotGround = { ...g, crossing: (_c, r) => Math.max(0, Math.min(r, S - 1 - r)) }, mid = vehicleSpot(short, [across, along], [9, 2])!;
      expect(Math.abs(mid.y - S / 2), kind).toBeLessThanOrEqual(1);
    }
  });

  it('in un vicolo un’auto non nasce, una bicicletta sì; né un’auto in un giardino dove non sarebbe potuta entrare', () => {
    const lane = streetOf(1, 2);
    for (const kind of ['car', 'cart', 'carriage', 'van', 'bus'] as const) expect(vehicleSpot(lane, [LANDCRAFT[kind].tiles[0], LANDCRAFT[kind].tiles[1]]), kind).toBeUndefined();
    for (const kind of ['bicycle', 'motorbike', 'handcart'] as const) {
      const [across, along] = LANDCRAFT[kind].tiles, spot = vehicleSpot(lane, [across, along]);
      expect(spot, kind).toBeDefined();
      expect(passage(lane, spot!, across, along), kind).toBeGreaterThanOrEqual(PASSAGE);
    }
    // A garden of eight by eight, its only way out a path of one tile.
    const garden = (c: number, r: number) => (c >= 5 && c < 13 && r >= 5 && r < 13) || (c === 8 && r < 5);
    const g: SpotGround = { side: S, carries: garden, walks: garden, border: (c, r) => r === 0 && c === 8, taken: (_c, r) => r === 0, street: () => 0, way: garden };
    expect(vehicleSpot(g, [2, 4])).toBeUndefined();
    expect(vehicleSpot(g, [1, 2])).toBeDefined();
    // The same garden open on a road is a yard one leaves a cart in.
    const yard = (c: number, r: number) => garden(c, r) || (c >= 7 && c < 10 && r < 5);
    expect(vehicleSpot({ ...g, carries: yard, walks: yard, way: yard, border: (c, r) => r === 0 && c >= 7 && c < 10 }, [2, 4])).toBeDefined();
  });
});
