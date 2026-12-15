// T717 (TM1 of T700, ADR-0374): the least habitable floor in the kernel (`HABITABLE`, `habitableFloor`, `habitableErrors`).
// A building one enters has at least 9 tiles² of walkable covered floor on the ground storey reached on foot from the door, at least 3 tiles
// wide inside the walls (a 3 × 3 room, ~9 m²: a tile is about a metre and a person 1.5 tiles tall). Applied at once in the Sculptor's checks
// of the Large structures, dwelling or not (chapels, sheds, towers, storehouses).

import { describe, expect, it } from 'vitest';
import { checkProgram, checkSeed, describe as describeRequest, filesOf, withMeaning } from '../src/kernel/agents/sculptor';
import { bundledFiles } from '../src/kernel/bundle';
import { habitableFloor, walkIn } from '../src/kernel/forms';
import { habitableErrors } from '../src/mj/check';
import { classOf, HABITABLE } from '../src/mj/classes';
import type { Grid3, PaletteEntry } from '../src/mj/engine';

const structure = classOf('structure')!;

/**
 * A calibration box of known inner size (as `lab/scripts/taglia-minima.ts --taratura`, T700 § 1): walls `wall` voxels thick, a flat roof at
 * `height`, and an open doorway 12 × 30 voxels centred in the front wall (+y) — or closed when `door` is false.
 */
function roomBox(vpt: number, inX: number, inY: number, opts: { height?: number; wall?: number; door?: boolean; pillar?: boolean } = {}) {
  const height = opts.height ?? 36;
  const wall = opts.wall ?? 2;
  const door = opts.door !== false;
  const X = inX + 2 * wall;
  const Y = inY + 2 * wall;
  const Z = height + 1;
  const cells = new Uint8Array(X * Y * Z);
  const cx = Math.floor(X / 2), cy = Math.floor(Y / 2);
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++) {
        const i = x + y * X + z * X * Y;
        if (z === height) cells[i] = 2;
        else if (x < wall || x >= X - wall || y < wall || y >= Y - wall) cells[i] = door && Math.abs(x + 0.5 - X / 2) <= 6 && y >= Y - wall && z < 30 ? 0 : 1;
        else if (opts.pillar && Math.abs(x - cx) <= 2 && Math.abs(y - cy) <= 2) cells[i] = 1;
      }
  const grid = { X, Y, Z, cells, alphabet: ['.', 'W', 'R'], log: [], epoch: 0 } as unknown as Grid3;
  const palette: Record<string, PaletteEntry> = { W: { color: '#c8b89a' } as PaletteEntry, R: { color: '#8a3b2a' } as PaletteEntry };
  const walk = walkIn(grid, palette, vpt, 0, [], 1);
  return habitableFloor(walk, vpt, 0);
}

/**
 * A two-storey non-dwelling structure (a small chapel or watchtower) of odd inner footprint `inX` × `inY` voxels inside a 100 × 100 × 80 box
 * (Large at 16 voxels a tile): 2-voxel walls, floor at z=0, slab at z=33, flat roof at z=65, an 11 × 30 door via `part-door` opened by
 * `open`, and a stair via `part-stair` reaching the upper storey — so it passes every check before T717 (`analyse`, `piani`, `partErrors`,
 * `closedRoomErrors`) and differs only in its ground-storey habitable floor. `<box at="cx cy bz" size="w d h"/>` is centred on (cx, cy).
 */
function chapelProgram(inX: number, inY: number): string {
  const wall = 2;
  const cx = 50, cy = 50;
  const W = inX + 2 * wall, D = inY + 2 * wall;
  const halfX = (inX - 1) / 2, halfY = (inY - 1) / 2;
  const doorY0 = cy + halfY + 1;
  const doorY1 = cy + halfY + wall;
  // Stair along the north inner wall (11 deep, 17 long; part-stair takes the first 16 from small x) with >= 10 voxels clear before its foot.
  const stairX = cx - halfX + 12 + 8;
  const stairY = cy - halfY + 5;
  return `<sequence values="BWFRTkOoNh#90#91#92" symmetry="()">
  <union symbol="+" values="W"/>
  <union symbol="=" values="F"/>
  <color symbol="W" value="c8b89a" name="muro"/>
  <color symbol="F" value="8e6a44" name="pavimento"/>
  <color symbol="R" value="8a3b2a" name="tetto"/>
  <color symbol="k" value="9a7048" name="scala"/>
  <color symbol="O" value="7a4a26" name="porta"/>
  <color symbol="o" value="5e3a1e" name="asse"/>
  <color symbol="N" value="6b4a2e" name="telaio"/>
  <color symbol="T" hidden="True"/>
  <color symbol="h" hidden="True"/>
  <box at="${cx} ${cy} 0" size="${W} ${D} 66" color="W"/>
  <box at="${cx} ${cy} 1" size="${inX} ${inY} 32" color="B"/>
  <box at="${cx} ${cy} 34" size="${inX} ${inY} 31" color="B"/>
  <box at="${cx} ${cy} 0" size="${inX} ${inY} 1" color="F"/>
  <box at="${cx} ${cy} 33" size="${inX} ${inY} 1" color="F"/>
  <box at="${cx} ${cy} 65" size="${W} ${D} 1" color="R"/>
  <box at="${cx} ${doorY0} 1" size="11 1 1" color="O"/>
  <box at="${cx} ${doorY1} 1" size="11 1 1" color="O"/>
  <import file="part-door"/>
  <box at="${stairX} ${stairY} 1" size="17 11 1" color="T"/>
  <import file="part-stair"/>
</sequence>
<action name="open" label="Apri la porta"><all in="O" out="h"/><all in="o" out="h"/></action>`;
}

describe('the least habitable floor: calibration (T717, ADR-0374)', () => {
  it('the constant names 9 tiles² of floor and 3 tiles of inner width', () => {
    expect(HABITABLE).toEqual({ floor: 9, side: 3 });
  });

  it('a 3 × 3 studio inside passes at 16 and at 20 voxels per tile, as does the 4 × 4 Medium', () => {
    const at16 = roomBox(16, 48, 48);
    expect(at16.floor).toBeCloseTo(9.09, 2);
    expect(at16.side).toBeCloseTo(3.0, 2);
    expect(habitableErrors(at16, 16)).toEqual([]);

    const at20 = roomBox(20, 60, 60, { height: 44 });
    expect(at20.floor).toBeCloseTo(9.06, 2);
    expect(at20.side).toBeCloseTo(3.0, 2);
    expect(habitableErrors(at20, 20)).toEqual([]);

    const medium4 = roomBox(16, 60, 60);
    expect(medium4.floor).toBeCloseTo(14.16, 2);
    expect(medium4.side).toBeCloseTo(3.75, 2);
    expect(habitableErrors(medium4, 16)).toEqual([]);
  });

  it("today's 2.5-tile Medium at 20 is under the threshold and fails with area and width", () => {
    const oldMedium = roomBox(20, 46, 46);
    expect(oldMedium.floor).toBeCloseTo(5.35, 2);
    expect(oldMedium.side).toBeCloseTo(2.3, 2);
    const err = habitableErrors(oldMedium, 20);
    expect(err).toHaveLength(1);
    expect(err[0]).toMatch(/^pavimento: 5,[34] caselle² dalla porta \(largo 2,3 caselle\), un edificio in cui si entra ne vuole almeno 9, larghe 3/);
  });

  it('a 2 × 6 corridor has enough area but fails because it is narrower than 3 tiles, in either orientation', () => {
    for (const [inX, inY] of [[32, 96], [96, 32]] as const) {
      const corr = roomBox(16, inX, inY);
      expect(corr.floor).toBeCloseTo(12.09, 2);
      expect(corr.side).toBeCloseTo(2.0, 2);
      const err = habitableErrors(corr, 16);
      expect(err).toHaveLength(1);
      expect(err[0]).toMatch(/^pavimento: 12,1 caselle² dalla porta ma largo solo 2,0 caselle, un edificio in cui si entra ne vuole almeno 9, larghe 3/);
    }
  });

  it('keeps one voxel of tolerance on each side, ignores a pillar in the middle, and refuses a closed box or NaN', () => {
    // 47 × 47 at 16 is one voxel under 48: passes; 46 × 46 fails.
    expect(habitableErrors(roomBox(16, 47, 47), 16)).toEqual([]);
    expect(habitableErrors(roomBox(16, 46, 46), 16)).toHaveLength(1);
    // A central hearth or pillar does not narrow the inner width of a 3.5 × 3.5 room.
    const withPillar = roomBox(16, 56, 56, { pillar: true });
    expect(withPillar.side).toBeCloseTo(3.5, 2);
    expect(habitableErrors(withPillar, 16)).toEqual([]);
    // No doorway: 0 floor reached, fails.
    const shut = roomBox(16, 56, 56, { door: false });
    expect(shut).toEqual({ floor: 0, side: 0 });
    expect(habitableErrors(shut, 16)).toHaveLength(1);
    // Rule 7: NaN does not slip past the check.
    expect(habitableErrors({ floor: Number.NaN, side: Number.NaN }, 16)).toHaveLength(1);
  });
});

describe("the Sculptor's checks on Large non-dwellings (T717, ADR-0374)", () => {
  it('refuses a Large non-dwelling under 9 tiles² with the floor reason, even when storeys, door and room pass', () => {
    // 41 × 41 inside at 16 = 2.56 × 2.56 ≈ 6.6 tiles²: passes storeys (2), door (11 × 30), ceiling (32) and room (≥ 28), fails `pavimento:`.
    const small = chapelProgram(41, 41);
    const c = checkProgram(small, structure, undefined, filesOf(small, bundledFiles));
    expect(c.error).toMatch(/^taglia Grande, seme 1: pavimento: \d,\d caselle² dalla porta \(largo 2,6 caselle\), un edificio in cui si entra ne vuole almeno 9, larghe 3/);
    // No other error: it is this threshold alone that rejects it.
    expect(c.error).not.toMatch(/piani:|porta:|stanza:|stanze:|casa:/);
    expect(withMeaning(c.error!)).toMatch(/— the covered ground-storey floor a body walks on reached on foot/);
  }, 60_000);

  it('accepts the same non-dwelling once its ground floor reaches 9 tiles² and 3 tiles of inner width', () => {
    // 51 × 51 inside at 16 = 3.19 × 3.19 ≈ 10.2 tiles²: passes every single-seed check.
    const wide = chapelProgram(51, 51);
    expect(checkSeed(wide, structure, 'large', 1, filesOf(wide, bundledFiles))).toBeUndefined();
  }, 60_000);

  it("mentions the habitable floor threshold in the Sculptor's request for every Large structure", () => {
    const req = describeRequest({ id: 'struttura-cappella', nome: 'una cappella del porto', aspetto: 'una cappella in pietra di corallo', classe: 'structure' }, structure);
    expect(req).toContain(`at least ${HABITABLE.floor} tiles² of walkable floor, at least ${HABITABLE.side} tiles wide`);
  });
});
