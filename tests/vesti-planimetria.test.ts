// The set dresses the plan (T724, C2 of the chain of docs/design/catena-delle-scale.md § 8.2; ADR-0391): what the kernel composes of a
// set to dress a plan (planfabric.ts: the rooms by their walls, the stair cores with the doors the plan says), the complexes of the three
// settings woven on their plans (no corridor cell, every home entered by one door and with its kitchen, its bathroom and its bedroom, the
// body in every bay of every storey, the voxels the plan's), what is left to the wave of before (a set that cannot dress a plan), the
// plans that reach the clients and the universes made before them, and the safe return (safereturn.ts, the study's § 7.4). Offline.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { BAY, BRICK_VPT, STOREY, brickSet, patternsOf, setOfPatterns, type Brick, type Face } from '../src/kernel/bricks';
import { walkBrick } from '../src/kernel/brickproof';
import { ROOM_USES } from '../src/kernel/brickfabric';
import { COMPLEX_VERSION, buildComplex, complexModules, complexSet, moduleFiles, type ComplexModule, type ComplexResult } from '../src/kernel/complex';
import { CORE_DOORS, coreVariant, faceIs, planKit, roomPattern } from '../src/kernel/planfabric';
import { BODY_R, PERSON_R, walkIn } from '../src/kernel/forms';
import { Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { SAFE_RETURN, nearestFree, safeReturn, type SafeWorld } from '../src/kernel/safereturn';
import { seedHashes, upgradeFromSeed } from '../src/kernel/universes';
import { SOLO } from '../src/kernel/wandererIds';
import { playerFiles } from '../src/session/files';
import type { FileMap } from '../src/kernel/types';

const modules = complexModules(bundledFiles);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;
const filesOf = (m: ComplexModule) => moduleFiles(bundledFiles, m.dir);
const SETTINGS = ['neapolis', 'aurora', 'steampunk'] as const;
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
const passage = (f: Face): f is Extract<Face, { k: 'P' | 'D' }> => f.k === 'P' || f.k === 'D';

describe('ciò che il set dà per vestire una planimetria (planKit)', () => {
  it('nei tre set del seme: il pavimento, il muro cieco e il muro con la porta di una stanza, i nuclei delle scale', () => {
    for (const setting of SETTINGS) {
      const set = complexSet(mod(setting), filesOf(mod(setting)));
      const kit = planKit(set)!;
      expect(kit, setting).toBeDefined();
      // Found by their faces, never by their names: the room with four open sides, with one wall, with one door.
      expect([kit.floor.name, kit.depth, kit.cols], setting).toEqual(['sala', 2, [8, 23]]);
      // aurora has the stair of a tower too (T837): it winds in one bay.
      expect(kit.cores.map((c) => `${c.letter}:${c.brick.name}`).sort(), setting).toEqual([...(setting === 'aurora' ? ['I:chiocciola-piano', 'i:chiocciola-terra'] : []), 'j:nucleo-cima', 'k:nucleo-piano', 'q:nucleo-terra']);
      expect(kit.cores.find((c) => c.letter === 'k')!.down, setting).toBe(true);
      // What the wave still decides: no room, no corridor, no stair inside, no core of its own.
      const kept = kit.kept.map((k) => set.patterns[k]);
      expect(kept.some((p) => ['room', 'corridor', 'stair', 'core'].includes(p.brick.family)), setting).toBe(false);
      expect(new Set(kept.map((p) => p.brick.family)), setting).toEqual(new Set(['street', 'yard', 'portico', 'turret', 'roof', 'bridge', 'xstair', 'air']));
      // Read once a set.
      expect(planKit(set)).toBe(kit);
    }
  });

  it('un set senza la stanza con una porta sola non veste una planimetria', () => {
    const set = complexSet(mod('aurora'), filesOf(mod('aurora')));
    expect(planKit(brickSet(set.spec, set.bricks.filter((b) => b.name !== 'porta')))).toBeUndefined();
    expect(planKit(brickSet(set.spec, set.bricks.filter((b) => b.name !== 'stanza')))).toBeUndefined();
    expect(planKit(brickSet(set.spec, set.bricks.filter((b) => b.family !== 'room' || b.size.some((n) => n > 1))))).toBeUndefined();
  });
});

describe('le stanze a pareti composte dal kernel', () => {
  it('ogni vano coi suoi quattro lati: aperto, muro, porta in mezzo o a un capo; le facce lette dai voxel sono quelle chieste', () => {
    const kit = planKit(complexSet(mod('neapolis'), filesOf(mod('neapolis'))))!;
    const letters = ['P', 'W', 'D', 'l', 'h'];
    let n = 0;
    for (const a of letters)
      for (const b of letters)
        for (const c of letters)
          for (const d of letters) {
            const key = a + b + c + d;
            const p = roomPattern(kit, key);
            n++;
            for (let side = 0; side < 4; side++) {
              const f = p.faces[side];
              expect(faceIs(f, key[side]), `${key} lato ${side}: ${JSON.stringify(f)}`).toBe(true);
              // A door is as wide as the set's own, a person of the world goes through it (T710); at an end, against the wall of the next side.
              if (f.k === 'D') expect([f.u1 - f.u0 + 1, key[side] === 'l' ? f.u0 : key[side] === 'h' ? f.u1 : f.u0], key).toEqual([14, key[side] === 'l' ? 2 : key[side] === 'h' ? 29 : 9]);
            }
            expect([p.faces[4].k, p.faces[5].k, p.brick.family, p.brick.roles['*']], key).toEqual(['needs', 'F', 'room', 'HB']);
          }
    expect(n).toBe(625);
    // Composed once a set: the same pattern for the same sides; the room of four open sides is the set's floor.
    expect(roomPattern(kit, 'WDlP')).toBe(roomPattern(kit, 'WDlP'));
    expect(Buffer.from(roomPattern(kit, 'PPPP').voxels.cells).equals(Buffer.from(kit.floor.voxels.cells))).toBe(true);
  });
});

describe('la tromba delle scale con le porte che la planimetria dice', () => {
  /** A set of the variants of the cores of a setting, to walk each on its own. */
  const variantsOf = (setting: string) => {
    const set = complexSet(mod(setting), filesOf(mod(setting)));
    const kit = planKit(set)!;
    const bricks: Brick[] = kit.cores.flatMap((core) => CORE_DOORS.map((doors) => coreVariant(kit, core, doors)));
    return { kit, bricks, set: setOfPatterns(set.spec, bricks, patternsOf(set.spec, bricks), new Map(), [], [], false) };
  };

  it('la porta davanti murata, la porta su un fianco del pianerottolo: le facce, e il cammino del kernel da ogni porta', { timeout: 300_000 }, () => {
    for (const setting of SETTINGS) {
      const { kit, bricks, set } = variantsOf(setting);
      expect(bricks.length, setting).toBe(setting === 'aurora' ? 40 : 24);
      for (const core of kit.cores)
        for (const doors of CORE_DOORS) {
          // The stair that winds in one bay (T837): its landing in the front half, its flights behind it in the same bay, a wall at its back.
          const winds = 'iI'.includes(core.letter);
          const brick = bricks.find((b) => b.name === (doors === 'DWW' ? core.brick.name : `${core.brick.name}~${doors}`))!;
          const landing = set.byBrick.get(brick.name)!.find((p) => p.t === 0 && p.orig === '0,0,0')!;
          const flights = set.byBrick.get(brick.name)!.find((p) => p.t === 0 && p.orig === '0,1,0');
          const at = `${setting} ${brick.name}`;
          // As written: the front on -y, the flanks on -x and +x; a door on a flank at the low end of its side, where the landing lies.
          expect(faceIs(landing.faces[3], doors[0]), `${at} davanti`).toBe(true);
          expect(faceIs(landing.faces[2], doors[1] === 'D' ? 'l' : 'W'), `${at} fianco -x`).toBe(true);
          expect(faceIs(landing.faces[0], doors[2] === 'D' ? 'l' : 'W'), `${at} fianco +x`).toBe(true);
          expect(landing.faces[1].k, at).toBe(winds ? 'W' : 'L');
          for (const f of landing.faces.slice(0, 4)) if (f.k === 'D') expect(f.u1 - f.u0 + 1, at).toBe(14);
          // The flights keep their walls: nobody enters a stair from its flights.
          expect(flights === undefined, at).toBe(winds);
          if (flights) expect(flights.faces.slice(0, 4).filter(passage), at).toEqual([]);
          // The kernel's walk, at the storeys of the bricks and of the universe: from every door to every other and up the flights.
          for (const storey of new Set([STOREY, mod(setting).storey])) expect(walkBrick(set, brick, storey), `${at} a ${storey}`).toEqual([]);
        }
    }
  });

  it('una persona del mondo attraversa il pianerottolo da un fianco all’altro e dalla porta davanti a un fianco', () => {
    for (const setting of SETTINGS) {
      const { bricks, set } = variantsOf(setting);
      for (const name of ['nucleo-terra~DDD', 'nucleo-piano~DDD', 'nucleo-terra~WDD']) {
        const b = bricks.find((x) => x.name === name)!.voxels;
        // The core between two floors at the landing's level, a bay of street before it: the only way from a side to the other is through it.
        const X = 3 * BAY, Y = BAY + b.Y, Z = STOREY;
        const cells = new Uint8Array(X * Y * Z);
        const put = (x: number, y: number, z: number, c: number) => (cells[x + y * X + z * X * Y] = c);
        for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) if (y < 2 * BAY && (x < BAY || x >= 2 * BAY || y < BAY)) (put(x, y, 0, 1), put(x, y, 1, 1));
        // A wall between the street before the core and the two floors beside it, so the body does not walk round the core.
        for (let z = 2; z < Z; z++) for (let y = BAY - 2; y < BAY; y++) for (let x = 0; x < X; x++) if (x < BAY || x >= 2 * BAY) put(x, y, z, 1);
        for (let z = 0; z < Z; z++) for (let y = 0; y < b.Y; y++) for (let x = 0; x < BAY; x++) if (b.get(x, y, z)) put(BAY + x, BAY + y, z, b.get(x, y, z) + 1);
        const alphabet = ['.', 'r', ...set.alphabet.slice(1)];
        const palette = Object.fromEntries(alphabet.slice(1).map((a) => [a, { name: a, color: '#888888' }]));
        const walked = walkIn({ X, Y, Z, cells, alphabet }, palette, BRICK_VPT, 0, [], 1, { jumps: false, closed: true, radius: PERSON_R, from: [[16, BAY + 9, 2]] });
        const at = (x0: number, x1: number, y0: number, y1: number) => walked.celle.some((c) => c.x >= x0 && c.x < x1 && c.y >= y0 && c.y < y1);
        // From the floor on -x through the landing to the floor on +x, the whole body past each wall.
        expect(at(BAY + 8, 2 * BAY - 8, BAY + 2, BAY + 16), `${setting} ${name}: sul pianerottolo`).toBe(true);
        expect(at(2 * BAY + 7, X, BAY, 2 * BAY), `${setting} ${name}: oltre l'altro fianco`).toBe(true);
        // And out of the door before the landing, where it has one.
        expect(at(BAY, 2 * BAY, 0, BAY - 8), `${setting} ${name}: davanti`).toBe(name.endsWith('~DDD'));
      }
    }
  });
});

// ---------------------------------------------------------------- the complexes on their plans

type Plan = NonNullable<ComplexResult['info']['plan']>;
const bayKey = (b: readonly number[]) => `${b[0]},${b[1]},${b[2]}`;

/** What stands between a bay and its neighbour on a side, read on the final voxels at a body's height: open, a wall, a door and where. */
function between(r: ComplexResult, bay: readonly number[], d: number): { kind: 'open' | 'wall' | 'door' | 'other'; from: number; run: number } {
  const g = r.grid, S = r.info.storey, base = r.info.under?.base ?? 0;
  const [bx, by, bz] = bay;
  const z0 = base + bz * S + 4, z1 = base + bz * S + 22;
  const clear: boolean[] = [];
  for (let u = 0; u < BAY; u++) {
    let free = true;
    // The two layers of the wall of this bay and the two of its neighbour's.
    for (let v = -2; v < 2 && free; v++) {
      const x = d === 0 ? (bx + 1) * BAY + v : d === 2 ? bx * BAY - 1 - v : bx * BAY + u;
      const y = d === 1 ? (by + 1) * BAY + v : d === 3 ? by * BAY - 1 - v : by * BAY + u;
      if (x < 0 || y < 0 || x >= g.X || y >= g.Y) continue;
      for (let z = z0; z <= z1 && free; z++) if (g.cells[x + y * g.X + z * g.X * g.Y]) free = false;
    }
    clear.push(free);
  }
  let from = 0, run = 0;
  for (let u = 0; u < BAY; ) {
    if (!clear[u]) {
      u++;
      continue;
    }
    let e = u;
    while (e < BAY && clear[e]) e++;
    if (e - u > run) (from = u), (run = e - u);
    u = e;
  }
  return { kind: run >= 26 ? 'open' : run >= 12 && run <= 16 ? 'door' : run <= 4 ? 'wall' : 'other', from, run };
}

/** What a complex woven on its plan must be (the criteria of C2), read on its form alone. */
function unsound(r: ComplexResult, label: string): string[] {
  const out: string[] = [];
  const plan = r.info.plan as Plan;
  if (!plan) return [`${label}: senza planimetria`];
  const p = r.info.proof;
  if (r.info.problems?.length) out.push(`${label}: problemi ${r.info.problems.join(' | ')}`);
  if (plan.problems?.length) out.push(`${label}: la planimetria ${plan.problems.join(' | ')}`);
  // The body in every bay of every storey; the graph and the walk agree.
  if (p.groundOut.length || p.storeysOut?.length || p.onlyGraph.length) out.push(`${label}: il cammino ${JSON.stringify([p.groundOut, p.storeysOut, p.onlyGraph])}`);
  // No corridor cell, no room nor stair the wave placed by itself.
  const strays = r.info.record.bays.filter((b) => b.tags.includes('corridor') || b.tags.includes('mezzanine') || (b.tags.includes('stair') && !b.tags.includes('stairwell') && !b.tags.includes('outdoor-stair')));
  if (strays.length) out.push(`${label}: ${strays.length} vani che la planimetria non posa (${strays[0].brick})`);
  const unitAt = new Map<string, number>(), roomAt = new Map<string, number>();
  plan.units.forEach((u, k) => u.bays.forEach((b) => unitAt.set(bayKey(b), k)));
  plan.rooms.forEach((room, k) => room.bays.forEach((b) => roomAt.set(bayKey(b), k)));
  // Every bay of a room of every building is of a unit and of a room.
  for (const b of r.info.record.bays) if (b.tags.includes('room') && b.building !== undefined && (!unitAt.has(bayKey(b.at)) || !roomAt.has(bayKey(b.at)))) out.push(`${label}: il vano ${b.at} non è di una stanza della planimetria`);
  // Every home its kitchen, its bathroom, its bedroom, three bays at least.
  plan.units.forEach((u, k) => {
    if (u.kind !== 'dwelling') return;
    const uses = u.rooms.map((n) => plan.rooms[n].use);
    if (!['kitchen', 'bathroom', 'bedroom'].every((x) => uses.includes(x as never)) || u.bays.length < 3) out.push(`${label}: l'abitazione ${k} (${u.bays.length} vani) ha ${uses.join(' ')}`);
  });
  // One door a unit: the doors on its edge, but those of a stair of its own and of a terrace (the head of an outdoor stair is one).
  const ways = plan.units.map(() => 0);
  const doorAt = new Map<string, Plan['doors'][number]>();
  for (const door of plan.doors) {
    const other = [door.at[0] + DX[door.d], door.at[1] + DY[door.d], door.at[2]];
    doorAt.set(`${bayKey(door.at)}|${door.d}`, door);
    doorAt.set(`${bayKey(other)}|${(door.d + 2) % 4}`, door);
    if (door.type === 'terrace' || door.type === 'stair') continue;
    const a = unitAt.get(bayKey(door.at)) ?? -1, b = unitAt.get(bayKey(other)) ?? -1;
    if (a === b) continue;
    for (const k of [a, b]) if (k >= 0 && plan.units[k].kind !== 'common') ways[k]++;
  }
  plan.units.forEach((u, k) => {
    if (u.kind !== 'common' && ways[k] !== 1) out.push(`${label}: l'unità ${k} (${u.kind}, edificio ${u.building}, piano ${u.storey}) ha ${ways[k]} ingressi`);
  });
  // The voxels are the plan's: on every side of every bay of a room a door where the plan has one (in the middle, or at its end), nothing
  // between two bays of one room, a wall toward any other bay of a building (a wall onto the open is the facades').
  const built = new Set(r.info.record.bays.filter((b) => b.building !== undefined && (b.tags.includes('room') || b.tags.includes('stairwell'))).map((b) => bayKey(b.at)));
  let doors = 0;
  for (const [key, k] of roomAt) {
    const bay = key.split(',').map(Number);
    for (let d = 0; d < 4; d++) {
      const other = [bay[0] + DX[d], bay[1] + DY[d], bay[2]];
      const door = doorAt.get(`${key}|${d}`);
      const want = door ? 'door' : roomAt.get(bayKey(other)) === k ? 'open' : built.has(bayKey(other)) ? 'wall' : undefined;
      if (!want) continue;
      const got = between(r, bay, d);
      const placed = !door || (door.off === 'lo' ? got.from <= 3 : door.off === 'hi' ? got.from + got.run >= BAY - 3 : got.from >= 7 && got.from <= 11);
      if (got.kind !== want || !placed) out.push(`${label}: fra ${key} e ${bayKey(other)} la planimetria vuole ${want}${door?.off ? ` (${door.off})` : ''}, i voxel hanno ${got.kind} da ${got.from} per ${got.run}`);
      if (door) doors++;
    }
  }
  if (!doors) out.push(`${label}: nessuna porta`);
  // The record's rooms are the plan's: each of a unit, its function one the furnishing knows or none.
  if (r.info.record.rooms.length !== plan.rooms.length) out.push(`${label}: ${r.info.record.rooms.length} stanze nel registro, ${plan.rooms.length} nella planimetria`);
  for (const room of r.info.record.rooms) if (room.unit === undefined || (room.use !== undefined && !(ROOM_USES as readonly string[]).includes(room.use))) out.push(`${label}: una stanza del registro senza unità o con la funzione ${room.use}`);
  return out.slice(0, 8);
}

/** The complexes of a setting as the world weaves them: a quarter of its region by the seed, as `lab/scripts/catena-vesti.ts`. */
function woven(setting: string, massing: string, seed: number, o: { under?: boolean } = {}): ComplexResult {
  const m = mod(setting);
  const quarters = m.quarters.filter((q) => q.band === undefined && (q.massings[massing] ?? 0) > 0).map((q) => q.name);
  return buildComplex(m, filesOf(m), massing, seed, { ...(quarters.length ? { quarter: quarters[seed % quarters.length] } : {}), ...(o.under ? {} : { under: false }) });
}

describe('i complessi tessuti sulla planimetria', () => {
  it('la versione dei complessi è salita: le forme tenute di prima si rifanno', () => {
    expect(COMPLEX_VERSION).toBeGreaterThanOrEqual(13);
  });

  const CASES: Record<string, Array<[string, number]>> = {
    neapolis: [['lot', 1], ['lot', 2], ['lot', 3], ['lot', 4], ['villa', 1], ['villa', 2], ['tower', 1]],
    aurora: [['lot', 1], ['lot', 2], ['lot', 3], ['lot', 4], ['lot', 5], ['lot', 6]],
    steampunk: [['lot', 1], ['lot', 2], ['lot', 3], ['lot', 4], ['lot', 5], ['lot', 6]],
  };
  for (const setting of SETTINGS)
    it(`${setting}: nessuna cella di corridoio, ogni abitazione una porta sola e le sue tre stanze, il corpo in ogni vano di ogni piano, i voxel quelli della planimetria`, { timeout: 600_000 }, () => {
      let dwellings = 0, units = 0, upper = 0;
      for (const [massing, seed] of CASES[setting]) {
        const r = woven(setting, massing, seed);
        expect(r.info.seed, `${setting}/${massing} ${seed}: il seme chiesto regge`).toBe(seed);
        expect(unsound(r, `${setting}/${massing} ${seed}`)).toEqual([]);
        units += r.info.plan!.units.length;
        dwellings += r.info.plan!.units.filter((u) => u.kind === 'dwelling').length;
        upper += r.info.plan!.rooms.filter((room) => room.storey > 0).length;
      }
      expect(dwellings).toBeGreaterThan(5);
      expect(units).toBeGreaterThan(dwellings);
      // Rooms above the ground too: the proof walks them all.
      expect(upper).toBeGreaterThan(5);
    });

  it('i blocchi di 2 × 2 luoghi dei tre set', { timeout: 900_000 }, () => {
    for (const setting of SETTINGS) expect(unsound(woven(setting, 'block', 1), `${setting}/block 1`)).toEqual([]);
  });

  it('col sottosuolo: il nucleo che scende tiene le porte del pian terreno, la cantina si raggiunge', { timeout: 600_000 }, () => {
    let cellars = 0;
    for (const [setting, massing, seed] of [['neapolis', 'lot', 1], ['neapolis', 'villa', 2], ['aurora', 'lot', 3], ['steampunk', 'lot', 2]] as const) {
      const r = woven(setting, massing, seed, { under: true });
      const label = `${setting}/${massing} ${seed} col sottosuolo`;
      expect(unsound(r, label)).toEqual([]);
      if (!r.info.under) continue;
      expect(r.info.proof.under, label).toMatchObject({ cellar: true, missing: [] });
      cellars += r.info.under.stairs.filter((s) => s.kind === 'cellar').length;
    }
    // A core of the ground that goes on down: its landing keeps the doors its plan gave it (the voxels above said so).
    expect(cellars).toBeGreaterThan(0);
  });

  it('lo stesso complesso a ogni prova, qualunque cosa sia stata tessuta prima; e la planimetria nella forma', { timeout: 300_000 }, () => {
    const a = woven('neapolis', 'lot', 2);
    woven('aurora', 'lot', 1);
    woven('neapolis', 'lot', 5);
    const b = woven('neapolis', 'lot', 2);
    expect(Buffer.from(b.grid.cells).equals(Buffer.from(a.grid.cells))).toBe(true);
    expect(b.info.plan).toEqual(a.info.plan);
    expect(b.info.record).toEqual(a.info.record);
    // Plain data, as the form carries it to a worker and to the cache.
    expect(JSON.parse(JSON.stringify(a.info.plan))).toEqual(a.info.plan);
    const plan = a.info.plan!;
    expect(plan.made.storeys.program).toBeGreaterThan(0);
    for (const u of plan.units) {
      expect(u.bays.length).toBeGreaterThan(0);
      if (u.kind !== 'common') expect(u.entrance, `${u.kind}: il vano dietro la sua porta`).toBeDefined();
      for (const n of u.rooms) expect(plan.rooms[n].unit).toBe(plan.units.indexOf(u));
    }
    // A door between two bays of rooms stands at the low end of its side; a door onto the open ground in the middle of its side, unless it
    // is the door of a landing (on a flank, where the landing is).
    const roomBays = new Set(plan.rooms.flatMap((room) => room.bays.map(bayKey)));
    const between2 = plan.doors.filter((d) => roomBays.has(bayKey(d.at)) && roomBays.has(bayKey([d.at[0] + DX[d.d], d.at[1] + DY[d.d], d.at[2]])));
    expect(between2.length).toBeGreaterThan(3);
    expect(between2.every((d) => d.off === 'lo')).toBe(true);
    expect(plan.doors.filter((d) => roomBays.has(bayKey(d.at)) && !roomBays.has(bayKey([d.at[0] + DX[d.d], d.at[1] + DY[d.d], d.at[2]])) && d.type !== 'stair' && d.type !== 'front' && d.type !== 'inner').every((d) => d.off === undefined)).toBe(true);
  });
});

describe('dove la planimetria non si veste', () => {
  it('un set senza la stanza con una porta sola: il complesso si tesse come prima, l’onda decide il dentro', { timeout: 300_000 }, () => {
    const m = mod('aurora');
    const manifest = JSON.parse(bundledFiles[`${m.dir}manifest.json`]);
    manifest.bricks.bricks = manifest.bricks.bricks.filter((b: { name: string }) => b.name !== 'porta');
    const files: FileMap = { ...bundledFiles, [`${m.dir}manifest.json`]: JSON.stringify(manifest, null, 2) + '\n' };
    const old = complexModules(files).find((x) => x.setting === 'aurora')!;
    expect(old).toBeDefined();
    const r = buildComplex(old, moduleFiles(files, old.dir), 'lot', 2, { under: false });
    expect(r.info.plan).toBeUndefined();
    expect(r.info.proof.storeysOut).toBeUndefined();
    expect(r.info.record.rooms.every((x) => x.unit === undefined)).toBe(true);
    expect(r.info.buildings.length).toBeGreaterThan(0);
  });

  it('`plan: false` (il laboratorio): lo stesso modulo come prima della planimetria, con le sue celle di corridoio', { timeout: 300_000 }, () => {
    const m = mod('neapolis');
    const before = buildComplex(m, filesOf(m), 'lot', 1, { under: false, plan: false });
    expect(before.info.plan).toBeUndefined();
    expect(before.info.record.bays.some((b) => b.tags.includes('corridor'))).toBe(true);
    const now = buildComplex(m, filesOf(m), 'lot', 1, { under: false });
    expect(now.info.record.bays.some((b) => b.tags.includes('corridor'))).toBe(false);
    // The same massing outside: the same buildings, the same storeys (the plan mends only what had no way in).
    if (!now.info.plan!.mended) expect(now.info.buildings).toEqual(before.info.buildings);
  });
});

describe('le planimetrie arrivano ai client e agli universi di prima', () => {
  it('un client tesse il complesso che tesse il server: i tipi di unità, i programmi dei piani e i loro file sono fra ciò che esce', { timeout: 300_000 }, () => {
    const shown = playerFiles(bundledFiles);
    for (const setting of ['neapolis', 'aurora'] as const) {
      const server = buildComplex(mod(setting), filesOf(mod(setting)), 'lot', 3, { under: false });
      const m = complexModules(shown).find((x) => x.setting === setting)!;
      expect(m.units?.length, setting).toBe(mod(setting).units!.length);
      expect(m.plans?.length, setting).toBe(mod(setting).plans!.length);
      const client = buildComplex(m, moduleFiles(shown, m.dir), 'lot', 3, { under: false });
      expect(client.info.plan, setting).toEqual(server.info.plan);
      expect(Buffer.from(client.grid.cells).equals(Buffer.from(server.grid.cells)), setting).toBe(true);
    }
  });

  it('un universo che ha riscritto il manifest del suo set prende dal seme i tipi di unità, i programmi e i loro file, una volta', () => {
    const m = mod('neapolis');
    const path = `${m.dir}manifest.json`;
    const seedManifest = JSON.parse(bundledFiles[path]);
    // The seed the universe was made from: before the plans (no `units`, no `plans`, no `plan` in its typologies, no file of them).
    const before = JSON.parse(bundledFiles[path]);
    delete before.units;
    delete before.plans;
    for (const t of before.typologies) delete t.plan;
    const oldSeed: FileMap = Object.fromEntries(Object.entries({ ...bundledFiles, [path]: JSON.stringify(before, null, 2) + '\n' }).filter(([p]) => !p.includes('/plans/')));
    // The universe: that seed, and in its manifest a massing of its Architect and a typology of its own choice of storeys.
    const mine = JSON.parse(oldSeed[path]);
    mine.massings.push({ ...mine.massings[0], name: 'palazzi-del-porto', concept: 'palazzi stretti sul porto' });
    mine.typologies[1].plan = { ground: 'terra-palazzo' };
    const universe: FileMap = { ...oldSeed, [path]: JSON.stringify(mine, null, 2) + '\n', 'seed.json': JSON.stringify(seedHashes(oldSeed)) };
    expect(complexModules(universe).find((x) => x.setting === 'neapolis')!.units).toBeUndefined();
    const up = upgradeFromSeed(universe, bundledFiles);
    const got = JSON.parse(up.files[path]);
    expect(got.units).toEqual(seedManifest.units);
    expect(got.plans).toEqual(seedManifest.plans);
    // Its own stay: its massing, its typology's choice; the others take the seed's.
    expect(got.massings.map((x: { name: string }) => x.name)).toContain('palazzi-del-porto');
    expect(got.typologies[1].plan).toEqual({ ground: 'terra-palazzo' });
    expect(got.typologies[0].plan).toEqual(seedManifest.typologies[0].plan);
    for (const p of Object.keys(bundledFiles).filter((x) => x.startsWith(`${m.dir}plans/`))) expect(up.files[p], p).toBe(bundledFiles[p]);
    const read = complexModules(up.files).find((x) => x.setting === 'neapolis')!;
    expect(read.units?.length).toBe(seedManifest.units.length);
    expect(read.plans?.length).toBe(seedManifest.plans.length);
    // Once: nothing more at the next load.
    const again = upgradeFromSeed(up.files, bundledFiles);
    expect(again.changes[path]).toBeUndefined();
    expect(Object.keys(again.changes).filter((p) => p.includes('/plans/'))).toEqual([]);
  });

  it('un programma del seme che l’universo ha per nome prende le lettere che ha imparato, mai una che l’universo dice', () => {
    const m = mod('neapolis');
    const path = `${m.dir}manifest.json`;
    const seedManifest = JSON.parse(bundledFiles[path]);
    const ground = seedManifest.plans.find((p: { name: string }) => p.name === 'terra-palazzo');
    // The homes on the street of a ground storey (T724): two letters more than the stair's homes.
    expect(Object.keys(ground.letters)).toEqual(expect.arrayContaining(['a', 'b', 'c', 'd', 'f', 'x']));
    // The universe: its manifest rewritten (a massing of its own), its entry of the ground storey as the seed had it before, one letter its own.
    const mine = JSON.parse(bundledFiles[path]);
    mine.massings.push({ ...mine.massings[0], name: 'palazzi-del-porto', concept: 'palazzi stretti sul porto' });
    const own = mine.plans.find((p: { name: string }) => p.name === 'terra-palazzo');
    const universeOf = (): FileMap => ({ ...bundledFiles, [path]: `${JSON.stringify(mine, null, 2)}\n`, 'seed.json': JSON.stringify(seedHashes(bundledFiles)) });
    const groundOf = (files: FileMap) => JSON.parse(files[path]).plans.find((p: { name: string }) => p.name === 'terra-palazzo');
    own.letters = { h: 'androne', a: 'appartamento', b: 'appartamento', c: 'ripostiglio', x: 'appartamento' };
    expect(groundOf(upgradeFromSeed(universeOf(), bundledFiles).files).letters).toEqual({ h: 'androne', a: 'appartamento', b: 'appartamento', c: 'ripostiglio', x: 'appartamento', d: ground.letters.d, f: ground.letters.f });
    // A program of its own under the same name (another file) keeps its letters.
    own.program = 'plans/mio.xml';
    own.letters = { h: 'androne', a: 'appartamento' };
    expect(groundOf(upgradeFromSeed(universeOf(), bundledFiles).files).letters).toEqual({ h: 'androne', a: 'appartamento' });
    // A lot whose ground storey has homes on the street (seed 5): with the entry of before its storey is left to the kernel's rule (a bay
    // stays with a letter the entry does not say), with the letters the upgrade brings the program lays it out.
    own.program = ground.program;
    own.letters = { h: 'androne', a: 'appartamento', b: 'appartamento', c: 'appartamento', x: 'appartamento' };
    const storeysByRule = (files: FileMap) => {
      const read = complexModules(files).find((x) => x.setting === 'neapolis')!;
      return buildComplex(read, moduleFiles(files, read.dir), 'lot', 5, { under: false }).info.plan?.made.storeys.rule;
    };
    const old = universeOf();
    expect(storeysByRule(old)).toBeGreaterThan(0);
    expect(storeysByRule(upgradeFromSeed(old, bundledFiles).files)).toBe(0);
  }, 120_000);
});

// ---------------------------------------------------------------- the safe return

describe('il rientro sicuro (safereturn.ts)', () => {
  /** A world of tiles: walls where the map has `#`, a floor at 0 everywhere and one at 2 where it has `^`; a body is a point. */
  const world = (rows: string[]): SafeWorld & { asked: number } => {
    const at = (x: number, y: number) => rows[Math.floor(y)]?.[Math.floor(x)] ?? '#';
    const w = {
      asked: 0,
      free: (x: number, y: number) => (w.asked++, at(x, y) !== '#'),
      floorAt: (x: number, y: number) => (at(x, y) === '^' ? 2 : 0),
    };
    return w;
  };

  it('chi è libero dov’è resta; chi è in un muro va sul libero più vicino del suo piano; poi i ripieghi in ordine; se no resta', () => {
    const w = world(['#######', '#..#..#', '#..#..#', '#######']);
    expect(safeReturn(w, { x: 1.5, y: 1.5, z: 0 })).toEqual({ at: { x: 1.5, y: 1.5, z: 0 }, how: 'stays' });
    // In the wall between the two rooms, a little nearer the first: the nearest free floor is there.
    const got = safeReturn(w, { x: 3.2, y: 1.5, z: 0 });
    expect(got.how).toBe('near');
    expect(got.at.x).toBeGreaterThanOrEqual(2.75);
    expect(got.at.x).toBeLessThan(3);
    expect(got.at.y).toBeCloseTo(1.5, 5);
    expect(got.at.z).toBe(0);
    // Within a region: the other room only.
    const inRight = safeReturn(w, { x: 3.2, y: 1.5, z: 0 }, { regions: [{ reach: 3, within: (x) => x >= 4 }] });
    expect([inRight.how, inRight.at.x >= 4]).toEqual(['near', true]);
    // No free floor within reach: the first fallback where the body is free, in their order.
    const walled = world(['#########', '#########', '#########']);
    const open = { free: (x: number) => x > 100, floorAt: () => 0 };
    expect(safeReturn(walled, { x: 4.5, y: 1.5 }, { fallbacks: [{ x: 7, y: 1 }] }).how).toBe('nowhere');
    expect(safeReturn(open, { x: 4.5, y: 1.5 }, { fallbacks: [{ x: 50, y: 0 }, { x: 150, y: 0 }, { x: 200, y: 0 }] })).toEqual({ at: { x: 150, y: 0, z: 0 }, how: 'fallback' });
    // A body with no finite place is left as it is (rule 7).
    expect(safeReturn(w, { x: NaN, y: 0 }).how).toBe('stays');
    expect(nearestFree(w, { x: NaN, y: 0 })).toBeUndefined();
  });

  it('lo stesso piano: un pavimento a un’altra quota non è il suo; e la ricerca è la stessa a ogni prova', () => {
    // A storey above on the right (`^`, its floor at 2), the ground on the left: a body at 2 in the wall goes right, one on the ground left.
    const w = world(['#######', '#..#^^#', '#######']);
    const up = safeReturn(w, { x: 3.5, y: 1.5, z: 2 });
    expect([up.how, up.at.x >= 4, up.at.z]).toEqual(['near', true, 2]);
    const down = safeReturn(w, { x: 3.5, y: 1.5, z: 0 });
    expect([down.how, down.at.x < 3, down.at.z]).toEqual(['near', true, 0]);
    expect(SAFE_RETURN.storey).toBeLessThan(1);
    // Two places at the same distance: always the same one, whatever was searched before.
    const sym = world(['#####', '#.#.#', '#####']);
    const first = safeReturn(sym, { x: 2.5, y: 1.5, z: 0 }).at;
    safeReturn(w, { x: 3.5, y: 1.5, z: 0 });
    expect(safeReturn(sym, { x: 2.5, y: 1.5, z: 0 }).at).toEqual(first);
    expect(nearestFree(sym, { x: 2.5, y: 1.5, z: 0 }, { reach: 0.25 })).toBeUndefined();
  });

  it('nel mondo: un viandante salvato dentro un muro torna sul libero più vicino, il suo client riparte da lì; chi è libero resta', async () => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    await k.planAhead(0, 0);
    const S = k.config.chunkSize;
    const ch = k.chunkAt(0, 0)!;
    expect(ch.stage).toBe('planned');
    const pushed: string[] = [];
    k.bus.on('wanderer:pushed', (e: { id: string }) => pushed.push(e.id));
    // Free where they stand: nothing moves.
    const here = k.wandererCarpet();
    if (k.bodyFree(here.x, here.y, BODY_R, k.wandererPos().z)) expect(k.safeReturnWanderer(SOLO)).toBe('stays');
    expect(pushed).toEqual([]);
    // A solid tile of their place (a wall, a rock, a tree): the save had them there, as after a place changed under them.
    let solid: { x: number; y: number } | undefined;
    for (let t = 0; t < S * S && !solid; t++) {
      const x = ch.cx * S + (t % S) + 0.5, y = ch.cy * S + Math.floor(t / S) + 0.5;
      if (!k.bodyFree(x, y, BODY_R) && ch.network?.reach.some(Boolean)) solid = { x, y };
    }
    expect(solid, 'una casella dove il corpo non sta').toBeDefined();
    const p = k.wandererPos();
    Object.assign(k.carpet()!, { ox: solid!.x - p.x, oy: solid!.y - p.y });
    const how = k.safeReturnWanderer(SOLO);
    expect(['near', 'fallback']).toContain(how);
    const now = k.wandererCarpet();
    expect(k.bodyFree(now.x, now.y, BODY_R, k.wandererPos().z)).toBe(true);
    // Near where they were: never farther than their place.
    expect(Math.hypot(now.x - solid!.x, now.y - solid!.y)).toBeLessThan(S * Math.SQRT2);
    expect(pushed).toEqual([SOLO]);
    expect(k.safeReturnWanderer(SOLO)).toBe('stays');
    // Nobody is asked of a place not planned yet, nor of who is not in the world.
    expect(k.safeReturnWanderer('nessuno')).toBeUndefined();
  }, 120_000);

  it('nel mondo: una cosa posata su un mobile che non c’è più scende sul pavimento dov’era', async () => {
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    await k.planAhead(0, 0);
    const kk = k as unknown as { safeReturnThings(sid: number, reach: number): number; spawnItem(item: string, x: number, y: number, n: number): number };
    const item = [...(k.content as unknown as { items: Map<string, unknown> }).items.keys()][0];
    const c = k.wandererCarpet();
    // Something that stands as a structure would: here only its place counts.
    const sid = k.ecs.spawn({ pos: { x: c.x, y: c.y } });
    const id = kk.spawnItem(item, c.x + 0.5, c.y, 1);
    const floor = k.floorAt(c.x + 0.5, c.y);
    k.ecs.set(id, 'placed', { z: floor + 0.8 });
    k.ecs.get(id, 'pos').z = floor + 0.8;
    expect(kk.safeReturnThings(sid, 4)).toBe(1);
    expect(k.ecs.get(id, 'placed').z).toBeCloseTo(floor, 5);
    expect(k.ecs.get(id, 'pos').z).toBeCloseTo(floor, 5);
    // What lies on its floor stays where it is.
    expect(kk.safeReturnThings(sid, 4)).toBe(0);
  }, 120_000);
});
