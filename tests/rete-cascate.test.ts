// T703 (ADR-0378): the rule 10 with the rivers, on places made on purpose. The network of a place whose plan has the mark of the
// hydrography joins two swum tiles only within the jump: a fall is not swum up, and what only a fall joins to the network lies behind it
// (kept, never ramped, never stranded); within the jump the water goes both ways (the rapids). The fords where a way meets a brook, the
// footbridges where a water divides a place people live in, never on the border, never at a fall.
import { describe, expect, it } from 'vitest';
import { fallStops, JUMP, placeNetwork, STEP, type PlaceGround } from '../src/kernel/network';
import { crossingCodes, FORD_APART, FORD_DEPTH, fordTerrain, footbridgeTerrain, isCrossingTerrain, placeCrossings, type CrossingGround } from '../src/kernel/crossings';
import { crossingOf, terrainPhysics, terrainPhysicsErrors } from '../src/kernel/nature';
import { DEEP_WATER, riverDepth } from '../src/kernel/course';

const S = 12;

/** A place from rows of codes: `.` land, `p` a way, `~` water, `#` rock; and the level of each tile. */
function place(rows: string[], level: (c: number, r: number) => number) {
  const codes = rows.join('');
  const levels = Array.from({ length: S * S }, (_, i) => level(i % S, Math.floor(i / S)));
  return { codes, levels };
}

function ground(p: { codes: string; levels: number[] }): PlaceGround {
  return {
    size: S,
    levels: p.levels,
    walked: (i) => p.codes[i] === '.' || p.codes[i] === 'p',
    swum: (i) => p.codes[i] === '~',
    fixed: (i) => {
      const c = i % S, r = Math.floor(i / S);
      return c === 0 || r === 0 || c === S - 1 || r === S - 1 || p.codes[i] === '~';
    },
  };
}

/**
 * A river down the middle column from north to south; the land of the north half at `high`, of the south half at `low`, a cliff between
 * them on the land too (the fall's): the gate of the start on the west of the south half, a gate on the east of the north half.
 */
function fallPlace(high: number, low: number) {
  const rows = Array.from({ length: S }, () => '.....~......');
  return place(rows, (_c, r) => (r < 6 ? high : low));
}
const at = (c: number, r: number) => r * S + c;

describe('la rete coi fiumi (T703)', () => {
  it('una cascata oltre il salto non unisce: ciò che sta dietro è un’enclave tenuta, mai una rampa, mai isolata', () => {
    const p = fallPlace(20, 8);
    const start = at(0, 9), gate = at(11, 2);
    // Before the hydrography the water joins at any level: the north half is reached swimming up the fall.
    const before = placeNetwork(ground(p), start, [gate], { roughness: 'flat', climb: true });
    expect(before.reach[gate]).toBe(1);
    expect(before.stranded).toEqual([]);
    // With it the fall parts them: the north half lies behind the fall, kept whatever the roughness (flat keeps none), never ramped.
    const now = placeNetwork(ground(p), start, [gate], { roughness: 'flat', climb: true, falls: true });
    expect(now.reach[gate]).toBe(0);
    expect(now.stranded).toEqual([]);
    expect(now.ramps).toEqual([]);
    expect(Object.keys(now.moved)).toEqual([]);
    const behind = now.enclaves.find((e) => e.cells.includes(gate))!;
    expect(behind.fall).toBe(true);
    expect(behind.kept).toBe(true);
    expect(now.apart[gate]).toBe(1);
    // The water above the fall lies behind it too; the water below is the network's.
    expect(now.reach[at(5, 4)]).toBe(0);
    expect(now.reach[at(5, 7)]).toBe(1);
  });

  it('entro il salto l’acqua va nei due sensi (le rapide), e un dirupo senza cascata ha la sua rampa come prima', () => {
    const rapids = fallPlace(8 + JUMP, 8);
    const net = placeNetwork(ground(rapids), at(0, 9), [at(11, 2)], { roughness: 'flat', climb: true, falls: true });
    expect(net.reach[at(11, 2)]).toBe(1);
    expect(net.enclaves.filter((e) => e.fall)).toEqual([]);
    // No river: the north half on a cliff, a gate there: the ramp of before, falls or not.
    const dry = place(Array.from({ length: S }, () => '............'), (_c, r) => (r < 6 ? 14 : 8));
    const a = placeNetwork(ground(dry), at(0, 9), [at(11, 2)], { roughness: 'flat', climb: true });
    const b = placeNetwork(ground(dry), at(0, 9), [at(11, 2)], { roughness: 'flat', climb: true, falls: true });
    expect(b.reach[at(11, 2)]).toBe(1);
    expect(b.ramps).toEqual(a.ramps);
    expect(b.moved).toEqual(a.moved);
  });

  it('chi nuota non risale una cascata oltre il salto, e la scende solo nell’acqua profonda', () => {
    expect(fallStops(8, 8 + JUMP + 1, true)).toBe(true);
    expect(fallStops(8, 8 + JUMP, false)).toBe(false);
    expect(fallStops(20, 8, false)).toBe(true);
    expect(fallStops(20, 8, true)).toBe(false);
    expect(fallStops(8 + JUMP, 8, false)).toBe(false);
    // Deep water: the bed of a river four tiles wide; a brook is shallow.
    expect(DEEP_WATER).toBe(riverDepth(4));
    expect(riverDepth(2)).toBeLessThan(DEEP_WATER);
    expect(FORD_DEPTH).toBe(riverDepth(2));
  });
});

/** A crossing ground from rows: `.` land, `p` a way, `~` a brook, `=` a wide river, `#` rock. */
function crossingGround(rows: string[], level: (c: number, r: number) => number = () => 4): CrossingGround & { codes: string } {
  const codes = rows.join('');
  const levels = Array.from({ length: S * S }, (_, i) => level(i % S, Math.floor(i / S)));
  return {
    codes,
    size: S,
    levels,
    walked: (i) => codes[i] === '.' || codes[i] === 'p',
    water: (i) => codes[i] === '~' || codes[i] === '=',
    brook: (i) => codes[i] === '~',
    way: (i) => codes[i] === 'p',
  };
}

describe('i guadi e le passerelle (T703)', () => {
  it('un guado dove un sentiero incontra un ruscello, da una riva all’altra; uno solo lungo lo stesso ruscello', () => {
    const g = crossingGround([
      '.....p......',
      '.....p......',
      '.....p......',
      '.....p......',
      '.....p......',
      '~~~~~~~~~~~~',
      '~~~~~~~~~~~~',
      '.....p......',
      '.....p......',
      '.....p......',
      '.....p......',
      '.....p......',
    ]);
    const got = placeCrossings(g, { start: at(5, 0), targets: [at(5, 11)], inhabited: false });
    expect(got.fords).toEqual([at(5, 5), at(5, 6)]);
    expect(got.footbridges).toEqual([]);
    // A way that runs along the brook on both banks: a ford where it comes at it, not one every tile.
    const along = crossingGround([
      '............',
      '............',
      '............',
      '............',
      'pppppppppppp',
      '~~~~~~~~~~~~',
      '~~~~~~~~~~~~',
      'pppppppppppp',
      '............',
      '............',
      '............',
      '............',
    ]);
    const fords = placeCrossings(along, { start: at(0, 0), targets: [], inhabited: false }).fords;
    // The two banks are parts of their own (the brook goes from side to side): at least one ford, and never two within FORD_APART.
    expect(fords.length).toBeGreaterThan(0);
    const cols = [...new Set(fords.map((i) => i % S))];
    for (const a of cols) for (const b of cols) if (a !== b) expect(Math.abs(a - b)).toBeGreaterThanOrEqual(FORD_APART);
    // Never on the border.
    for (const i of fords) expect([0, S - 1]).not.toContain(i % S);
  });

  it('una passerella dove un fiume largo divide un luogo abitato; nessuna dove non ci vive nessuno', () => {
    const rows = [
      '............',
      '............',
      '............',
      '............',
      '============',
      '============',
      '============',
      '============',
      '............',
      '............',
      '............',
      '............',
    ];
    const g = crossingGround(rows);
    const lived = placeCrossings(g, { start: at(0, 1), targets: [at(11, 10)], inhabited: true });
    expect(lived.fords).toEqual([]);
    // One straight crossing of four tiles, inside the place.
    expect(lived.footbridges).toHaveLength(4);
    const col = lived.footbridges[0] % S;
    expect(lived.footbridges).toEqual([at(col, 4), at(col, 5), at(col, 6), at(col, 7)]);
    expect(col).toBeGreaterThan(0);
    expect(col).toBeLessThan(S - 1);
    expect(placeCrossings(g, { start: at(0, 1), targets: [at(11, 10)], inhabited: false })).toEqual({ fords: [], footbridges: [] });
    // Where the water that divides it is a brook, a ford.
    const brook = crossingGround(rows.map((r, i) => (i === 4 || i === 5 ? '~~~~~~~~~~~~' : i === 6 || i === 7 ? '............' : r)));
    const forded = placeCrossings(brook, { start: at(0, 1), targets: [at(11, 10)], inhabited: true });
    expect(forded.fords).toHaveLength(2);
    expect(forded.footbridges).toEqual([]);
  });

  it('mai su una cascata né accanto: una traversata si cammina, coi suoi capi entro un gradino', () => {
    // The river falls between its rows 5 and 6 (a level 12 drop): the land above at 16, below at 4.
    const rows = [
      '.....p......',
      '.....p......',
      '.....p......',
      '.....p......',
      '~~~~~~~~~~~~',
      '~~~~~~~~~~~~',
      '~~~~~~~~~~~~',
      '~~~~~~~~~~~~',
      '.....p......',
      '.....p......',
      '.....p......',
      '.....p......',
    ];
    const falling = crossingGround(rows, (_c, r) => (r < 6 ? 16 : 4));
    expect(placeCrossings(falling, { start: at(5, 0), targets: [at(5, 11)], inhabited: true })).toEqual({ fords: [], footbridges: [] });
    // The same water at one level, the north bank more than a step over it: no crossing either; within a step, the ford.
    const steep = crossingGround(rows, (_c, r) => (r < 4 ? 4 + STEP + 1 : 4));
    expect(placeCrossings(steep, { start: at(5, 0), targets: [at(5, 11)], inhabited: true })).toEqual({ fords: [], footbridges: [] });
    const shelf = crossingGround(rows, (_c, r) => (r < 4 ? 4 + STEP : 4));
    expect(placeCrossings(shelf, { start: at(5, 0), targets: [at(5, 11)], inhabited: true }).footbridges).toEqual([at(5, 4), at(5, 5), at(5, 6), at(5, 7)]);
  });

  it('il guado e la passerella sono del kernel: si camminano, il guado piano, e prendono i primi codici liberi', () => {
    const ford = fordTerrain('it'), bridge = footbridgeTerrain('en');
    expect(crossingOf(ford)).toBe('walk');
    expect(crossingOf(bridge)).toBe('walk');
    expect(terrainPhysics(ford).pace).toBe(0.5);
    expect(ford.layer).toBe('liquid');
    expect(bridge.name).toBe('footbridge');
    expect(terrainPhysicsErrors('=', ford as unknown as Record<string, unknown>)).toEqual([]);
    expect(isCrossingTerrain(ford) && isCrossingTerrain(bridge)).toBe(true);
    expect(isCrossingTerrain({ id: 'ford', layer: 'ground', solid: false })).toBe(false);
    expect(crossingCodes({ g: 1, w: 1 })).toEqual({ ford: '=', footbridge: ':' });
    expect(crossingCodes({ '=': 1, ';': 1 })).toEqual({ ford: ':', footbridge: '%' });
  });
});
