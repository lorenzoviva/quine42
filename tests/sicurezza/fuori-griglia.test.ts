// V-063 (T744, ADR-0413): the ways of the field. What is new on the wire is the pieces of track of a way (`ChunkView.track`: straights of
// any heading and arcs, their points in a fixed point), read by a client as a stranger's (rule 7: bounded, within reach of the place, a
// straight no longer than a piece is, an arc of a radius a way may have and no more than a quarter of a circle); what is new on the disk is
// the pieces a plan signs (`nets.fields`), read the same way by the kernel that lays the place again. No message of a client is new, and
// Lua has no new name: a way is traced by the kernel from the map of the world alone, and nothing a wanderer says moves it.

import { describe, expect, it } from 'vitest';
import { WAY_LIMITS, wayId } from '../../src/kernel/fieldway';
import { placeSeat } from '../../src/kernel/netseat';
import { SIGN_LIMITS, SignedNets, adoptWays, readPlanNets, readWayText } from '../../src/kernel/netsign';
import { TRACK_LIMITS, TrackIndex, placeTrack, readTrack } from '../../src/kernel/track';
import { LUA_API } from '../../src/kernel/validator';
import { assembleNet } from '../../src/kernel/netgenesis';
import { netErrors } from '../../src/kernel/worldnet';

const S = 18;
const Q = 256;
/** A piece of a way as the wire says it: a straight between two points of a place, in the fixed point. */
const wire = (x0: number, y0: number, x1: number, y1: number, levels = '4', ends = 0, arc: number[] = []): unknown[] => ['w', 1, x0 * Q, y0 * Q, x1 * Q, y1 * Q, levels, ends, ...arc];
/** A piece of a way as a plan signs it. */
const signed = (geom: string, levels = '4*9', works = '0*9'): string => `net.road;net.road:0:0;0,0,0;verge:1,roadway:4,verge:1;${geom};0;00;${levels};${works}`;
const NO = { v: 3, sides: ['', '', '', ''] as [string, string, string, string], corners: ['', '', '', ''] as [string, string, string, string] };

describe('V-063 · le vie del campo: il filo, il segno del piano', () => {
  it('V-063 i pezzi di binario di una via sul filo si leggono senza fidarsi: entro il luogo, entro i tetti, mai più di un quarto di cerchio', () => {
    const good = readTrack({ p: [wire(0, 0, 9, 9, '4*13'), wire(12, 0, 20.484375, 3.515625, '4*10', 0, [12 * Q, 12 * Q, 1])] }, S, 0, 0).track!;
    expect(good.pieces.map((p) => [p.free, !!p.arc, Math.round(p.len)])).toEqual([[true, false, 13], [true, true, 9]]);
    // A step along them: a line, wherever it was read.
    const index = new TrackIndex([good]);
    expect(index.locate(4, 4)).toMatchObject({ piece: good.pieces[0].id });
    const hostile: unknown[][] = [
      ['w'],
      ['w', 1],
      ['w', 9, 0, 0, 9 * Q, 9 * Q, '4*13', 0],
      ['w', 1.5, 0, 0, 9 * Q, 9 * Q, '4*13', 0],
      ['w', 1, 0.5, 0, 9 * Q, 9 * Q, '4*13', 0],
      ['w', 1, 0, 0, Infinity, 9 * Q, '4*13', 0],
      ['w', 1, 0, 0, Number.NaN, 9 * Q, '4*13', 0],
      ['w', 1, 0, 0, '2304', 9 * Q, '4*13', 0],
      // Beyond the reach of the place, and a piece longer than a piece is.
      wire(0, 0, 400, 0, '4'),
      wire(-18, -18, 36, 36, '4'),
      wire(0, 0, 0, 0),
      // Levels that are not levels, or not as many as its tiles.
      wire(0, 0, 9, 9, '4*12'),
      wire(0, 0, 9, 9, '99999*13'),
      wire(0, 0, 9, 9, 'x'),
      wire(0, 0, 9, 9, '4'.repeat(5000)),
      // What its ends are: a number of nine.
      wire(0, 0, 9, 9, '4*13', 9),
      wire(0, 0, 9, 9, '4*13', -1),
      wire(0, 0, 9, 9, '4*13', 1.5),
      // An end that says it joins a track along a border, off the corners of the lattice of the tiles.
      wire(0.5, 0, 9, 0, '4*9', 1),
      // An arc of no radius a way has, with its two ends at two radii, of more than a quarter of a circle, with a turn that is not one.
      wire(12, 0, 14, 2, '4*3', 0, [12 * Q, 2 * Q, 1]),
      wire(12, 0, 20, 9, '4*13', 0, [12 * Q, 12 * Q, 1]),
      wire(12, 0, 12, 24, '4*38', 0, [12 * Q, 12 * Q, 1]),
      wire(12, 0, 20.484375, 3.515625, '4*10', 0, [12 * Q, 12 * Q, 7]),
      wire(12, 0, 20.484375, 3.515625, '4*10', 0, [1e9, 12 * Q, 1]),
      wire(12, 0, 20.484375, 3.515625, '4*10', 0, [12 * Q, 12 * Q]),
    ];
    for (const raw of hostile) {
      expect(() => readTrack({ p: [raw] }, S, 0, 0), JSON.stringify(raw)).not.toThrow();
      expect(readTrack({ p: [raw] }, S, 0, 0).track, JSON.stringify(raw)).toBeUndefined();
    }
    // A flood of pieces is cut at the ceiling of a place, whatever they are.
    const flood = { p: Array.from({ length: 100_000 }, (_, k) => wire(0, k % 18, 9, (k % 18) + 9, '4*13')) };
    expect(readTrack(flood, S, 0, 0).track!.pieces.length).toBeLessThanOrEqual(TRACK_LIMITS.pieces);
    // The states of the switches are of the vertices of the lattice alone: a vertex of a way has none.
    expect(readTrack({ p: [wire(0, 0, 9, 9, '4*13')], s: [[0, 0, 0, 1, 1], [9, 9, 0, 1, 1]] }, S, 0, 0).states).toEqual([]);
  });

  it('V-063 i pezzi che un piano firma si leggono senza fidarsi: un segno storto, o gonfio, non rompe il luogo né gli dà più dei suoi tetti', () => {
    const line = signed(`0,${9 * Q},${9 * Q},${9 * Q}`);
    expect(readWayText(line, S, 0, 0)).toBeDefined();
    const hostile: unknown[] = [null, 7, {}, [], '', 'x', ';'.repeat(8), line.replace('net.road', '../../etc'), line.replace('0,0,0', '0,0,9'), signed(`0,0,${9 * Q}`), signed(`0,0,1e9,0`), signed(`0,0,${9000 * Q},0`), signed(`0,${9 * Q},${9 * Q},${9 * Q}`, '4*8'), signed(`0,${9 * Q},${9 * Q},${9 * Q}`, '4*9', '99*9'), signed(`0,${9 * Q},${9 * Q},${9 * Q}`, '70000*9'), 'x'.repeat(SIGN_LIMITS.text + 1)];
    for (const raw of hostile) {
      expect(() => readWayText(raw, S, 0, 0)).not.toThrow();
      expect(readWayText(raw, S, 0, 0), JSON.stringify(raw)?.slice(0, 80)).toBeUndefined();
    }
    // The mark of a plan keeps texts within its ceilings; the place reads each as a stranger's, once.
    const mark = readPlanNets({ ...NO, fields: [...hostile, ...new Array(5000).fill(line)] })!;
    expect(mark.fields!.length).toBeLessThanOrEqual(WAY_LIMITS.pieces);
    const nets = new SignedNets(S, 0, 0, mark);
    expect(nets.waysNear(0, 0).map((w) => w.id)).toEqual([wayId({ x0: 0, y0: 9, x1: 9, y1: 9 })]);
    expect(() => placeSeat(nets, 0, 0)).not.toThrow();
    const ground = placeSeat(nets, 0, 0).layers.ground!;
    expect(ground.net.filter(Boolean).length).toBeGreaterThan(20);
    expect(ground.net.length).toBe(S * S);
    expect(() => placeTrack(nets, 0, 0)).not.toThrow();
    // A piece signed for another place of the world is nothing here: no tile, no reading of what is far.
    expect(readWayText(signed(`${900 * Q},${9 * Q},${909 * Q},${9 * Q}`), S, 0, 0)).toBeUndefined();
    expect(placeSeat(new SignedNets(S, 0, 0, { ...NO, fields: [signed(`${900 * Q},${9 * Q},${909 * Q},${9 * Q}`)] }), 0, 0).layers.ground).toBeUndefined();
    // What a place takes from those written around it is read the same way, and bounded.
    const taken = adoptWays([line], () => ({ fields: [...(hostile.filter((h) => typeof h === 'string') as string[]), ...new Array(5000).fill(line)] }), S, 0, 0);
    expect(taken.length).toBeLessThanOrEqual(WAY_LIMITS.pieces);
    expect(taken.every((t) => readWayText(t, S, 0, 0))).toBe(true);
  });

  it('V-063 nessun nome nuovo per Lua, nessun messaggio nuovo; il Concilio dice solo `offGrid`, e il validatore il resto', () => {
    const names = [...Object.keys(LUA_API), ...Object.values(LUA_API).flatMap((v) => (Array.isArray(v) ? v : []))];
    for (const name of names) expect(String(name)).not.toMatch(/^way|off_?grid|field_way/i);
    // What the Council says of a kind off the grid is one flag, written only where it may be; a kind written by hand that says more is refused.
    expect(assembleNet({ key: 'canal', name: 'il canale', rank: 1, route: 'wards', section: 'canal', slope: 0, offGrid: true })!.net.support).toBe('field');
    expect(netErrors(assembleNet({ key: 'canal', name: 'il canale', rank: 1, route: 'wards', section: 'canal', slope: 0, offGrid: true })!.net).join()).toMatch(/niente acqua/);
    expect(netErrors({ support: 'field', route: 'wards', rank: 2, section: 'highroad', slope: 0.5, radius: 99 }).join()).toMatch(/net\.radius/);
    expect(netErrors({ support: 'field', route: 'wards', rank: 2, section: 'highroad', slope: 9 }).join()).toMatch(/net\.slope/);
  });
});
