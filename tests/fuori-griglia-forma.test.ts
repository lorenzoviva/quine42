// T744 (ADR-0413): the ways of the field as data. The kind of net that leaves the borders out of town (its shape, what the Council says of
// it, its proof on the ground); the line of a way (`fieldway.ts`: looked for on a field, cut on the sides of the places, carved into
// their tiles); what a plan signs of it and what a place composed beside one already written takes (`netsign.ts`); its track
// (`track.ts`).
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { WAY_CELL, WAY_LAND, WAY_LIMITS, WAY_RADIUS, WAY_REACH, WAY_SHUT, WAY_TIGHT, WAY_WATER, curvePoint, curveProject, curveReach, cutWay, geomOf, joinCurves, shutWideWater, traceWay, wayId, wayRaster, type WayCurve, type WayField, type WayPiece } from '../src/kernel/fieldway';
import { assembleNet, netPremisesOf, seedAnswer } from '../src/kernel/netgenesis';
import { proveNet, netMeasureText } from '../src/kernel/netproof';
import { WAY_NODE, placeSeat } from '../src/kernel/netseat';
import { SignedNets, adoptWays, emptySign, readPlanNets, readWayText, signOf, wayText } from '../src/kernel/netsign';
import { TrackIndex, pointAt, wayTrack } from '../src/kernel/track';
import { lineService, mayServe } from '../src/kernel/trains';
import { NET_LIMITS, SECTIONS, WorldNets, netErrors, onBorders, readNet, type NetSpec } from '../src/kernel/worldnet';
import { OFF_GRID, fieldCriteria, offGridTypes, piecesOf } from './fuori-griglia-criteri';
import { proofSource } from '../src/kernel/netproof';
import { withDistricts } from './reti-mondo-criteri';

const RAIL = OFF_GRID[0].net, ROAD = OFF_GRID[1].net;
const S = 18;

/** A flat field of land, `w` × `h` tiles from (`x0`, `y0`). */
function flat(x0: number, y0: number, w: number, h: number): WayField {
  return { x0, y0, w, h, level: new Int16Array(w * h).fill(4), kind: new Uint8Array(w * h), cost: new Uint8Array(w * h) };
}

/** A piece of a way on a curve, a level and no work a tile. */
function piece(c: WayCurve, at = 0, over: Partial<WayPiece> = {}): WayPiece {
  const len = geomOf(c).len, n = Math.max(1, Math.ceil(len - 1e-9));
  return { ...c, id: wayId(c), net: 'net.road', line: 'net.road:0:0', span: '0,0,0', section: SECTIONS.highroad, half: 3, at, len, levels: new Array(n).fill(4), works: new Array(n).fill(0), ends: [0, 0], ...over };
}

describe('un tipo di rete fuori griglia, come dato (T744)', () => {
  it('`support: field` con `wards` o `line`: a terra, sezione uguale dai due lati, niente acqua né condotte; la griglia e i programmi restano dei confini', () => {
    expect(netErrors(RAIL)).toEqual([]);
    expect(netErrors(ROAD)).toEqual([]);
    const rail = readNet('net.rail', 'la ferrovia', RAIL)!, road = readNet('net.road', 'la strada', ROAD)!;
    expect(rail).toMatchObject({ support: 'field', route: 'line', offGrid: true, radius: NET_LIMITS.rail });
    expect(road).toMatchObject({ support: 'field', route: 'wards', offGrid: true, radius: 0 });
    expect(onBorders(rail) && onBorders(road)).toBe(true);
    // A kind of the borders is not off the grid; a kind of the field that says no route is only read, as before.
    expect(readNet('net.road', 'x', { ...ROAD, support: 'border' })!.offGrid).toBeUndefined();
    const bare = readNet('net.fiume', 'il fiume', { support: 'field', rank: 0, section: 'canal', slope: 0 })!;
    expect(bare.offGrid).toBeUndefined();
    expect(onBorders(bare)).toBe(false);
    expect(onBorders(readNet('net.riva', 'la riva', { support: 'field', route: 'bank', rank: 4, section: 'footpath', slope: 0.5 })!)).toBe(false);
    const bad = (over: Partial<NetSpec> & Record<string, unknown>) => netErrors({ ...ROAD, ...over }).join(' | ');
    expect(bad({ route: 'grid' })).toMatch(/net\.route/);
    expect(bad({ route: { program: 'routes/x.xml' } })).toMatch(/programma/);
    expect(bad({ level: 'under', offset: -7 })).toMatch(/fuori griglia sta a terra/);
    expect(bad({ level: 'above', offset: 12 })).toMatch(/fuori griglia sta a terra/);
    expect(bad({ section: 'canal' })).toMatch(/niente acqua né condotte/);
    expect(bad({ section: 'tube' })).toMatch(/niente acqua né condotte/);
    expect(bad({ section: [{ strip: 'verge', width: 1 }, { strip: 'roadway', width: 3 }] })).toMatch(/uguale dai due lati/);
    // A railway off the grid never turns tighter than a rail does, and may have its trains.
    expect(netErrors({ ...RAIL, radius: 3 }).join()).toMatch(/non girano a gomito/);
    expect(netErrors({ ...RAIL, service: { every: 240, cars: 3 } })).toEqual([]);
    expect(mayServe(rail)).toBe(true);
    expect(lineService(readNet('net.rail', 'la ferrovia', { ...RAIL, service: { every: 240 } })!)).toMatchObject({ net: 'net.rail', every: 240 });
  });

  it('i tipi del seme: la ferrovia e la strada maestra lasciano la griglia fuori città; il Concilio lo dice con `offGrid`', () => {
    for (const [setting, ids] of [['neapolis', ['net.rail', 'net.road']], ['steampunk', ['net.rail', 'net.road']], ['aurora', ['net.road']]] as const) {
      const seed = netPremisesOf(bundledFiles, setting).seed;
      for (const id of ids) {
        const s = seed.find((x) => x.id === id)!;
        expect(s.net.support, `${setting} ${id}`).toBe('field');
        expect(readNet(s.id, s.name, s.net)?.offGrid, `${setting} ${id}`).toBe(true);
        expect(seedAnswer(s).offGrid).toBe(true);
        expect(assembleNet(seedAnswer(s))).toEqual({ id: s.id, name: s.name, net: s.net });
      }
      // The streets of a town, its sewers, what runs over the ground: of the borders, as ever.
      for (const s of seed.filter((x) => !(ids as readonly string[]).includes(x.id) && x.net.route !== 'bank')) expect(s.net.support, `${setting} ${s.id}`).toBeUndefined();
    }
    // Only what runs between the wards on the ground: said of anything else, it is not written.
    expect(assembleNet({ key: 'road', name: 'la strada', rank: 2, route: 'wards', section: 'highroad', slope: 0.5, offGrid: true })!.net.support).toBe('field');
    expect(assembleNet({ key: 'street', name: 'la via', rank: 3, route: 'grid', section: 'street', slope: 0.5, offGrid: true })!.net.support).toBeUndefined();
    expect(assembleNet({ key: 'metro', name: 'la metro', rank: 6, level: 'deep', route: 'line', section: 'subway', slope: 0.125, offGrid: true })!.net.support).toBeUndefined();
    expect(assembleNet({ key: 'road', name: 'la strada', rank: 2, route: 'wards', section: 'highroad', slope: 0.5, offGrid: 'sì' })!.net.support).toBeUndefined();
  });

  it('la prova di un tipo fuori griglia è sul suolo: le sue tratte camminate, le vie contate con le loro opere', () => {
    const road = proveNet('net.road', 'la strada maestra', ROAD, { seeds: [1, 2] });
    expect(road.errors).toEqual([]);
    expect(road.measure.worlds).toBe(4);
    expect(road.measure.made).toBeGreaterThan(20);
    expect(road.measure.ways).toBeGreaterThan(5);
    expect(road.measure.wayTiles).toBeGreaterThan(200);
    expect(netMeasureText(road.measure)).toMatch(/fuori griglia, \d+ caselle di via/);
    const rail = proveNet('net.rail', 'la ferrovia', RAIL, { seeds: [1, 2] });
    expect(rail.errors).toEqual([]);
    expect(rail.measure.ways).toBeGreaterThan(0);
    // Written badly, it does not reach the ground.
    expect(proveNet('net.road', 'x', { ...ROAD, section: 'canal' }).errors.join()).toMatch(/niente acqua/);
  }, 120_000);
});

describe('la linea di una via del campo (fieldway.ts)', () => {
  it('su un campo piano va dritta; fra due righe sfalsate fa una curva a S di archi ampi, tangenti; mai fuori dal campo né su ciò che è chiuso', () => {
    const ask = { cell: WAY_CELL, lead: 2, headings: 0b11000111, slope: 0.125, radius: 6 };
    const f = flat(0, -36, 108, 72);
    const straight = traceWay({ ...ask, from: { x: 0, y: 0, h: 0 }, to: { x: 108, y: 0, h: 0 } }, f)!;
    expect(straight).toEqual([{ x0: 0, y0: 0, x1: 108, y1: 0 }]);
    const bent = traceWay({ ...ask, from: { x: 0, y: 0, h: 0 }, to: { x: 108, y: 18, h: 0 } }, f)!;
    expect(bent[0]).toMatchObject({ x0: 0, y0: 0 });
    expect(bent[bent.length - 1]).toMatchObject({ x1: 108, y1: 18 });
    const arcs = bent.filter((c) => c.arc);
    expect(arcs).toHaveLength(2);
    for (const c of arcs) {
      const g = geomOf(c);
      // Where there is room the arcs are the wide ones; an eighth of a circle each.
      expect(g.r).toBeCloseTo(WAY_RADIUS, 1);
      expect(Math.abs(g.da)).toBeCloseTo(Math.PI / 4, 2);
    }
    // Tangent from end to end: where a curve ends the next begins, the same way.
    for (let k = 0; k + 1 < bent.length; k++) {
      const a = bent[k], b = bent[k + 1];
      expect([b.x0, b.y0]).toEqual([a.x1, a.y1]);
      const end = curvePoint(a, geomOf(a), geomOf(a).len), start = curvePoint(b, geomOf(b), 0);
      expect(Math.abs(end.tx * start.ty - end.ty * start.tx)).toBeLessThan(0.01);
    }
    // It leaves and arrives straight along its border for its lead, at least.
    expect(bent[0].arc).toBeUndefined();
    expect(bent[0].x1 - bent[0].x0).toBeGreaterThanOrEqual(2 * WAY_CELL);
    expect(bent[bent.length - 1].arc).toBeUndefined();
    // Where the room is short the arcs are the tight ones a rail still turns on, never tighter.
    const near = traceWay({ ...ask, lead: 1, from: { x: 0, y: 0, h: 0 }, to: { x: 30, y: 18, h: 0 } }, flat(0, -36, 36, 72))!;
    expect(near.filter((c) => c.arc).map((c) => Math.round(geomOf(c).r))).toEqual([WAY_TIGHT, WAY_TIGHT]);
    expect(traceWay({ ...ask, radius: 8, lead: 1, from: { x: 0, y: 0, h: 0 }, to: { x: 30, y: 18, h: 0 } }, flat(0, -36, 36, 72))).toBeUndefined();
    // A wall across the field with one gap: the way goes through the gap; with none, there is no way.
    const walled = flat(0, -36, 108, 72);
    for (let y = 0; y < 72; y++) if (y < 51 || y > 56) for (let x = 50; x < 56; x++) walled.kind[y * 108 + x] = WAY_SHUT;
    const through = traceWay({ ...ask, from: { x: 0, y: 0, h: 0 }, to: { x: 108, y: 0, h: 0 } }, walled)!;
    for (const c of through) {
      const g = geomOf(c);
      for (let s = 0; s <= g.len; s += 0.5) {
        const p = curvePoint(c, g, s);
        if (p.x >= 50 && p.x < 56) expect(p.y + 36).toBeGreaterThanOrEqual(51);
      }
    }
    for (let y = 51; y <= 56; y++) for (let x = 50; x < 56; x++) walled.kind[y * 108 + x] = WAY_SHUT;
    expect(traceWay({ ...ask, from: { x: 0, y: 0, h: 0 }, to: { x: 108, y: 0, h: 0 } }, walled)).toBeUndefined();
    // What is not asked well is no way: an end off the lattice, a heading it may not take, a cell too small.
    expect(traceWay({ ...ask, from: { x: 1, y: 0, h: 0 }, to: { x: 108, y: 0, h: 0 } }, f)).toBeUndefined();
    expect(traceWay({ ...ask, from: { x: 0, y: 0, h: 4 }, to: { x: 108, y: 0, h: 0 } }, f)).toBeUndefined();
    expect(traceWay({ ...ask, cell: 2, from: { x: 0, y: 0, h: 0 }, to: { x: 108, y: 0, h: 0 } }, f)).toBeUndefined();
    expect(traceWay({ ...ask, from: { x: 0, y: 0, h: 0 }, to: { x: 1080, y: 0, h: 0 } }, f)).toBeUndefined();
  });

  it('paga ciò che il suolo sale oltre la pendenza e l’acqua che attraversa: gira attorno a un colle, a un lago largo; un’acqua stretta la passa', () => {
    const ask = { cell: WAY_CELL, lead: 1, headings: 0b11000111, slope: 0.125, radius: 6, from: { x: 0, y: 0, h: 0 }, to: { x: 144, y: 0, h: 0 } };
    const hill = flat(0, -54, 144, 108);
    for (let y = 0; y < 108; y++) for (let x = 0; x < 144; x++) hill.level[y * 144 + x] = 4 + Math.max(0, 12 - Math.hypot(x - 72, y - 54));
    const round = traceWay(ask, hill)!;
    let top = 0;
    for (const c of round) for (let s = 0, g = geomOf(c); s <= g.len; s += 1) top = Math.max(top, hill.level[(Math.floor(curvePoint(c, g, s).y) + 54) * 144 + Math.floor(curvePoint(c, g, Math.min(s, g.len - 0.01)).x)]);
    expect(top).toBeLessThan(10);
    expect(round.some((c) => c.arc)).toBe(true);
    // A lake too wide to bridge is shut to the way; a stream is crossed.
    const lake = flat(0, -54, 144, 108);
    for (let y = 0; y < 108; y++) for (let x = 0; x < 144; x++) if (Math.hypot(x - 72, y - 54) < 22) lake.kind[y * 144 + x] = WAY_WATER;
    for (let y = 0; y < 108; y++) for (let x = 20; x < 23; x++) lake.kind[y * 144 + x] = WAY_WATER;
    shutWideWater(lake, 9);
    expect(lake.kind[54 * 144 + 72]).toBe(WAY_SHUT);
    expect(lake.kind[54 * 144 + 21]).toBe(WAY_WATER);
    const dry = traceWay(ask, lake)!;
    let wet = 0;
    for (const c of dry) for (let s = 0.5, g = geomOf(c); s < g.len; s += 1) if (lake.kind[(Math.floor(curvePoint(c, g, s).y) + 54) * 144 + Math.floor(curvePoint(c, g, s).x)] !== WAY_LAND) wet++;
    expect(wet).toBeGreaterThan(0);
    expect(wet).toBeLessThan(8);
  });

  it('tagliata sui lati dei luoghi: ogni pezzo sta in un luogo, o lungo il bordo di due; il taglio è lo stesso per chiunque lo faccia', () => {
    const bent = traceWay({ cell: WAY_CELL, lead: 2, headings: 0b11000111, slope: 0.5, radius: 0, from: { x: 0, y: 0, h: 0 }, to: { x: 108, y: 36, h: 0 } }, flat(0, -36, 108, 108))!;
    const pieces = cutWay(bent, S);
    expect(pieces.length).toBeGreaterThan(bent.length);
    const whole = (cs: readonly WayCurve[]) => cs.reduce((n, c) => n + geomOf(c).len, 0);
    expect(whole(pieces)).toBeCloseTo(whole(bent), 1);
    for (let k = 0; k < pieces.length; k++) {
      const p = pieces[k], g = geomOf(p);
      expect(g.len).toBeGreaterThan(0);
      expect(g.len).toBeLessThanOrEqual(WAY_LIMITS.len);
      if (k) expect([p.x0, p.y0]).toEqual([pieces[k - 1].x1, pieces[k - 1].y1]);
      // Its middle and every point between its ends lie in one place, or on the side of two.
      const places = new Set<string>();
      for (let s = 0.01; s < g.len; s += 0.25) {
        const at = curvePoint(p, g, s);
        if (at.x % S !== 0 && at.y % S !== 0) places.add(`${Math.floor(at.x / S)},${Math.floor(at.y / S)}`);
      }
      expect(places.size, p.x0 + ',' + p.y0).toBeLessThanOrEqual(1);
    }
    // A cut lies on a side of a place: that coordinate is whole (the other ends of the pieces are where two curves of the way meet).
    const joints = new Set(bent.map((c) => c.x1 + ',' + c.y1));
    for (const p of pieces.slice(0, -1)) if (!joints.has(p.x1 + ',' + p.y1)) expect(p.x1 % S === 0 || p.y1 % S === 0, p.x1 + ',' + p.y1).toBe(true);
    expect(cutWay(bent, S).map(wayId)).toEqual(pieces.map(wayId));
    expect(cutWay(joinCurves(pieces), S).map(wayId)).toEqual(pieces.map(wayId));
    // A point of a curve and the point of the curve nearest it.
    const arc = pieces.find((p) => p.arc)!, ga = geomOf(arc);
    const mid = curvePoint(arc, ga, ga.len / 2);
    expect(curveProject(arc, ga, mid.x - mid.ty * 2, mid.y + mid.tx * 2)).toMatchObject({ d: expect.closeTo(2, 5), s: expect.closeTo(ga.len / 2, 3) });
    // (Its ends are in the fixed point of the ways: a hair off the circle of its radius.)
    expect(curveProject(arc, ga, arc.x0, arc.y0).d).toBeCloseTo(0, 2);
  });

  it('incisa sulle caselle: entro metà sezione dalla linea, la fascia dalla distanza; due luoghi che hanno gli stessi pezzi incidono lo stesso', () => {
    const diagonal = piece({ x0: 0, y0: 0, x1: 18, y1: 18 }), next = piece({ x0: 18, y0: 18, x1: 36, y1: 36 }, Math.hypot(18, 18));
    const mine = wayRaster([diagonal, next], 0, 0, S);
    let held = 0;
    for (let i = 0; i < S * S; i++) {
      const c = i % S, r = Math.floor(i / S);
      const d = Math.abs(c - r) / Math.SQRT2;
      expect(!!mine[i], `${c},${r}`).toBe(d < 3);
      if (mine[i]) (held++, expect(mine[i]!.d).toBeCloseTo(d, 9));
    }
    expect(held).toBeGreaterThan(100);
    // Whatever the order of the pieces, and with pieces that do not reach the place.
    const far = piece({ x0: 90, y0: 90, x1: 108, y1: 90 });
    expect(wayRaster([far, next, diagonal], 0, 0, S).map((t) => t && [t.d, t.s])).toEqual(mine.map((t) => t && [t.d, t.s]));
    // The place across the corner carves the tiles of the same line the pieces give it: within the reach a place signs.
    expect(curveReach(diagonal, 18, 0, S)).toBeLessThan(WAY_REACH);
    expect(curveReach(far, 0, 0, S)).toBeGreaterThan(WAY_REACH);
    const beside = wayRaster([diagonal, next], 18, 0, S);
    expect(beside.filter(Boolean).length).toBeGreaterThan(0);
    for (let i = 0; i < S * S; i++) {
      const c = 18 + (i % S), r = Math.floor(i / S);
      expect(!!beside[i]).toBe(Math.abs(c - r) / Math.SQRT2 < 3);
    }
  });
});

describe('la firma di una via in un piano, e ciò che si prende dai luoghi scritti accanto', () => {
  const arc: WayCurve = { x0: 12, y0: 0, x1: 20.484375, y1: 3.515625, arc: { ox: 12, oy: 12, turn: 1 } };

  it('un pezzo si scrive e si rilegge uguale; un testo che non regge si legge come niente', () => {
    const p = piece(arc, 7.5, { ends: [1, 0], works: new Array(Math.ceil(geomOf(arc).len)).fill(1) });
    const text = wayText(p);
    const read = readWayText(text, S, 0, 0)!;
    expect(read).toEqual(p);
    expect(wayText(read)).toBe(text);
    const fields = text.split(';');
    const bad = (k: number, v: string) => readWayText(fields.map((f, i) => (i === k ? v : f)).join(';'), S, 0, 0);
    expect(bad(0, 'road')).toBeUndefined();
    expect(bad(2, '0,0')).toBeUndefined();
    expect(bad(2, '0,0,2')).toBeUndefined();
    expect(bad(3, 'roadway:3')).toBeUndefined();
    expect(bad(4, '0,0,0')).toBeUndefined();
    expect(bad(4, '0,0,0,0')).toBeUndefined();
    expect(bad(4, '0,0,99999999999,0')).toBeUndefined();
    expect(bad(4, `0,0,${256 * 400},0`)).toBeUndefined();
    expect(bad(4, `0,0,${256 * 50},0`)).toBeUndefined();
    // An arc of no radius a way has, of more than a quarter of a circle, with its two ends at two radii.
    expect(bad(4, '3072,0,3584,512,3072,512,1')).toBeUndefined();
    expect(bad(4, '3072,0,3072,6144,3072,3072,1')).toBeUndefined();
    expect(bad(4, '3072,0,5244,900,3072,4000,1')).toBeUndefined();
    expect(bad(4, '3072,0,5244,900,3072,3072,7')).toBeUndefined();
    expect(bad(5, '-1')).toBeUndefined();
    expect(bad(6, '13')).toBeUndefined();
    expect(bad(7, '4')).toBeUndefined();
    expect(bad(7, fields[7] + ',4')).toBeUndefined();
    expect(bad(7, fields[7].replace(/^4/, '9999'))).toBeUndefined();
    expect(bad(8, fields[8].replace(/^1/, '99'))).toBeUndefined();
    for (const raw of [undefined, null, 7, {}, [], '', ';;;;;;;;', 'x'.repeat(10_000), text + ';x']) expect(readWayText(raw, S, 0, 0)).toBeUndefined();
    // Read by a place it is nowhere near: nothing.
    expect(readWayText(text, S, 9, 9)).toBeUndefined();
    // The mark of a plan keeps its ways, within the ceilings; an empty signature holds none.
    const mark = readPlanNets({ v: 3, sides: ['', '', '', ''], corners: ['', '', '', ''], fields: [text, 7, 'x'.repeat(10_000), ...new Array(200).fill(text)] })!;
    expect(mark.fields!.length).toBeLessThanOrEqual(WAY_LIMITS.pieces);
    expect(mark.fields!.every((t) => typeof t === 'string')).toBe(true);
    expect(emptySign({ sides: ['', '', '', ''], corners: ['', '', '', ''] })).toBe(true);
    expect(emptySign({ sides: ['', '', '', ''], corners: ['', '', '', ''], fields: [text] })).toBe(false);
    expect(new SignedNets(S, 0, 0, mark).waysNear(0, 0).map((w) => w.id)).toEqual([p.id]);
    expect(new SignedNets(S, 0, 0, mark).waysNear(1, 0)).toEqual([]);
  });

  it('ciò che è scritto vince: un pezzo che un luogo scritto ha firmato si prende, uno che non ha firmato e gli passa accanto si lascia', () => {
    // A way along the row of a place, into the place east of it, and one that stays in the place.
    const a = piece({ x0: 0, y0: 9, x1: 18, y1: 9 }), b = piece({ x0: 18, y0: 9, x1: 36, y1: 9 }, 18), inner = piece({ x0: 4, y0: 14, x1: 10, y1: 14 }, 0, { span: '0,0,1' });
    const fresh = [a, b, inner].map(wayText).sort();
    // Nothing written around: what the graph gives, in the order of the names.
    const none = adoptWays(fresh, () => undefined, S, 0, 0);
    expect(none.map((t) => readWayText(t, S, 0, 0)!.id)).toEqual([a.id, b.id, inner.id].sort());
    expect(adoptWays([...fresh].reverse(), () => undefined, S, 0, 0)).toEqual(none);
    // The place east was written without this way (before it, or with another map): the way stops short of it.
    const without = adoptWays(fresh, (dx, dy) => (dx === 1 && dy === 0 ? { fields: [] } : undefined), S, 0, 0);
    expect(without.map((t) => readWayText(t, S, 0, 0)!.id)).toEqual([inner.id]);
    // A place planned before the nets signed nothing: the same.
    expect(adoptWays(fresh, (dx, dy) => (dx === 1 && dy === 0 ? null : undefined), S, 0, 0)).toEqual(without);
    // The place east signed a way the graph does not give any more: the place takes what of it comes near, so the two carve the same.
    const old = piece({ x0: 18, y0: 3, x1: 36, y1: 3 }, 18, { span: '5,5,0' }), oldHere = piece({ x0: 0, y0: 3, x1: 18, y1: 3 }, 0, { span: '5,5,0' });
    const taken = adoptWays([wayText(inner)], (dx, dy) => (dx === 1 && dy === 0 ? { fields: [wayText(old), wayText(oldHere), 'storto'] } : undefined), S, 0, 0);
    expect(taken.map((t) => readWayText(t, S, 0, 0)!.id).sort()).toEqual([inner.id, old.id, oldHere.id].sort());
    // What both signed is there once.
    const both = adoptWays(fresh, (dx, dy) => (dx === 1 && dy === 0 ? { fields: [wayText(a), wayText(b)] } : undefined), S, 0, 0);
    expect(both).toEqual(none);
  });

  it('un luogo riletto dalla sua firma incide le stesse caselle e ha gli stessi binari del grafo', () => {
    const seed = 3;
    const got = fieldCriteria(withDistricts(proofSource('hills', seed), seed), seed, offGridTypes(), 4);
    let places = 0, carved = 0;
    for (const [key, seat] of got.seats) {
      if (!got.nets.waysNear(seat.cx, seat.cy).length) continue;
      places++;
      const sign = signOf(got.nets, seat.cx, seat.cy);
      const again = placeSeat(new SignedNets(S, seat.cx, seat.cy, JSON.parse(JSON.stringify(sign))), seat.cx, seat.cy);
      const a = seat.layers.ground!, b = again.layers.ground!;
      for (const part of ['net', 'strip', 'level', 'work', 'node', 'pillar'] as const) expect(Array.from(b[part]), `${key} ${part}`).toEqual(Array.from(a[part]));
      expect(again.fronts).toEqual(seat.fronts);
      if (Array.from(a.node).includes(WAY_NODE)) carved++;
    }
    expect(places).toBeGreaterThan(10);
    expect(carved).toBeGreaterThan(8);
    // The fronts of a way on the side of two places are the same from either.
    let fronts = 0;
    for (const seat of got.seats.values())
      for (const f of seat.fronts.filter((x) => !x.along && x.net.startsWith('net.'))) {
        const [dx, dy] = [[-1, 0], [1, 0], [0, -1], [0, 1]][f.side];
        const there = got.seats.get(`${seat.cx + dx},${seat.cy + dy}`);
        if (!there) continue;
        fronts++;
        expect(there.fronts.some((o) => !o.along && o.net === f.net && o.side === (f.side ^ 1) && o.at === f.at && o.width === f.width && o.level === f.level), `${seat.cx},${seat.cy} lato ${f.side}`).toBe(true);
      }
    expect(fronts).toBeGreaterThan(10);
  });

  it('il binario di una via: rettilinei di sbieco e archi come pezzi, uniti ai loro vertici; dove lascia un confine prosegue il binario di quel confine', () => {
    const lead = piece({ x0: 18, y0: 0, x1: 30, y1: 0 }, 0, { ends: [1, 0], section: SECTIONS.railway, half: 2 });
    const turn = piece(arcFrom(30, 0), 12, { section: SECTIONS.railway, half: 2 });
    const pieces = [wayTrack('ground', lead, lead.levels, lead.ends)!, wayTrack('ground', turn, turn.levels, turn.ends)!];
    expect(pieces.every((p) => p.free)).toBe(true);
    // It leaves the corner (18, 0) eastward: the vertex of the track along the border that ends there, on its east side.
    expect(pieces[0]).toMatchObject({ from: '1:18,0:0', fromSide: 1 });
    expect(pieces[0].to).toBe(pieces[1].from);
    expect(pieces[0].toSide).not.toBe(pieces[1].fromSide);
    const index = new TrackIndex([{ size: S, pieces }]);
    const at = index.locate(19, 0, { heading: Math.PI / 2 })!;
    const end = index.move(at, 16, () => 0);
    expect(end.end).toBe(false);
    expect(end.at.piece).toBe(pieces[1].id);
    const pose = index.pose(end.at)!;
    expect(pointAt(pieces[1], end.at.s).x).toBeCloseTo(pose.x, 9);
    // Beyond its last piece the track ends.
    expect(index.move(at, 60, () => 0).end).toBe(true);
    // What is no line is no piece.
    expect(wayTrack('ground', { x0: 0, y0: 0, x1: 0, y1: 0 }, [4], [0, 0])).toBeUndefined();
    expect(wayTrack('ground', { x0: 0.5, y0: 0, x1: 9, y1: 0 }, [4], [1, 0])).toBeUndefined();
    expect(wayTrack('ground', lead, [], [1, 0])).toBeUndefined();
    expect(piecesOf(new WorldNets({ seed: 1, types: [], source: proofSource('hills', 1) }), 1).size).toBe(0);
  });
});

/** The wide arc of a turn of an eighth from a point, heading east toward the south. */
function arcFrom(x: number, y: number): WayCurve {
  const r = WAY_RADIUS;
  const q = (v: number) => Math.round(v * 256) / 256;
  return { x0: x, y0: y, x1: q(x + r * Math.SQRT1_2), y1: q(y + r * (1 - Math.SQRT1_2)), arc: { ox: x, oy: y + r, turn: 1 } };
}
