// Where one sits and lies on a thing (T832, ADR-0451): read of the furniture and of the vehicles there are, sculpted before anybody sat, of the seed and of the three worlds of
// T743; said by the letters of a model; none on what is no seat. In voxels of each model, as `lab/banco/pose/foto.ts` shows them.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { pieceGrid, type PlacedPiece } from '../src/kernel/fitted';
import { Forms, InlineRunner } from '../src/kernel/forms';
import { pieceOf, pieceThere, turned } from '../src/kernel/furnish';
import { SEED_FURNISHING, seatUses } from '../src/kernel/furniture';
import { clash, waysUp, type Room } from '../src/kernel/posture';
import { marksSeats, saysSeats, SEAT_AREAS, SEAT_LIMITS, seatsOf, topOf, type ModelSeat } from '../src/kernel/seats';
import { askOf, bodySeatsOn, modelOf, seatsOn, T743 } from './posti';

const DEG = 180 / Math.PI;
/** A seat in a few words: its posture, its point, its height, where it faces. */
const words = (s: ModelSeat) => `${s.posture} ${s.x.toFixed(1)},${s.y.toFixed(1)},${s.z} ${Math.round(s.yaw * DEG)}`;

describe('i posti ricavati dalla forma (T832)', () => {
  it('sedie, panche, divani e letti dei tre mondi: uno per corpo, sul piano del sedile, la schiena allo schienale', () => {
    const found = Object.fromEntries(T743.map((id) => [id, seatsOn(modelOf(id)).map(words)]));
    expect(found).toMatchObject({
      'obj-sedia-da-cucina-di-formi': ['sit 10.5,10.4,10 0'],
      'obj-sedia-impagliata-di-fagg': ['sit 10.5,9.4,10 0'],
      'obj-sedia-impagliata-di-cast': ['sit 7.5,8.4,7 0'],
      // Between its arms there is not room to lie.
      'obj-panchina-dei-giardini-co': ['sit 10.0,10.4,8 0'],
      'obj-panca-da-focolare-di-cas': ['sit 10.5,12.4,7 0', 'lie 10.5,10.5,7 -90'],
      'obj-divano-a-tre-posti-di-ve': ['sit 10.5,13.4,7 0', 'lie 10.5,11.5,7 -90'],
      'obj-divano-di-castagno-con-c': ['sit 10.5,11.4,8 0', 'lie 10.5,10.5,8 -90'],
      'obj-divanetto-di-noce-imbott': ['sit 10.5,11.4,7 0'],
      // Two mattresses, the lower with a hand of air under the upper: a body each; and no seat, for the side of the upper one is too high.
      'obj-letto-a-castello-dei-fra': ['lie 10.5,11.0,7 90', 'lie 10.5,10.5,15 90'],
      // Nobody sits on a table: its kind says so.
      'obj-tavolo-da-pranzo-di-form': [],
    });
  });

  it('le panche dei mezzi sul loro pianale, rivolte verso il corridoio; alla guida mai sul tetto', () => {
    const coach = modelOf('obj-carrozza-verde-del-treno'), seats = seatsOn(coach);
    expect(seats.filter((s) => s.posture === 'sit').map(words)).toEqual(['sit 5.5,15.0,8 90', 'sit 24.5,15.0,8 -90', 'sit 5.5,55.0,8 90', 'sit 24.5,55.0,8 -90']);
    // Its roof is far over its benches.
    expect(topOf(coach.grid, coach.palette, coach.vpt, coach.base)!.z).toBeGreaterThan(20);
    const regional = bodySeatsOn(modelOf('obj-carrozza-del-regionale-p')).filter((s) => s.posture === 'sit');
    expect(regional).toHaveLength(8);
    expect(seatsOn(modelOf('obj-barca-a-remi')).filter((s) => s.posture === 'sit' && s.open).length).toBeGreaterThanOrEqual(2);
    // Who drives what nobody stands on: astride of the scooter, on the box of the carriage, in the car with the shoulders at its roof.
    const last = (id: string) => seatsOn(modelOf(id)).at(-1)!;
    expect(words(last('obj-vespa-125-sul-cavalletto'))).toBe('straddle 10.0,10.0,14 0');
    expect(words(last('obj-carrozza-di-citta-con-le'))).toBe('drive 20.5,29.4,22 0');
    const car = modelOf('obj-utilitaria-parcheggiata'), wheel = last('obj-utilitaria-parcheggiata');
    expect(wheel).toMatchObject({ posture: 'drive', z: 6 });
    expect(wheel.z).toBeLessThan(topOf(car.grid, car.palette, car.vpt, car.base)!.z - 8);
  });

  it('i mobili del seme: ci si sdraia nel letto e ci si siede sulla sua sponda; il trono e la panchina dell’autore; una cassa, una credenza, un banco no', () => {
    expect(seatsOn(modelOf('letto')).map(words)).toEqual(['lie 10.5,10.0,8 0', 'sit 10.5,10.0,8 90']);
    // Its head is where the pillow is.
    expect(bodySeatsOn(modelOf('letto'))[0]).toMatchObject({ posture: 'lie', yaw: 0, long: 0.9 });
    expect(seatsOn(modelOf('corona-panchina')).map((s) => s.posture)).toEqual(['sit', 'sit', 'lie']);
    // A throne: its back and its free front say it without its kind (T837), which says the same: one does not lie on it.
    const throne = modelOf('fantasy-trono-di-pietra');
    expect(askOf(throne).uses).toEqual(['sit']);
    expect(seatsOn(throne).map((s) => s.posture)).toEqual(['sit']);
    expect(seatsOn(throne, {}).map((s) => s.posture)).toEqual(['sit']);
    // What no kind names wants a real back: not the step of a fountain, with the pump behind.
    expect(askOf(modelOf('obj-fontanella-a-pompa-di-gh')).uses).toBeUndefined();
    expect(seatsOn(modelOf('obj-fontanella-a-pompa-di-gh'))).toEqual([]);
    for (const id of ['credenza', 'banco', 'barile', 'cartello', 'falo', 'fantasy-libreria-alchemica', 'fantasy-altare-runico', 'cellar-shelf', 'sarcofago', 'torcia', 'monument', 'object']) expect(seatsOn(modelOf(id)), id).toEqual([]);
  });

  it('un letto è un letto in ogni sua forma, anche corto; una poltrona no, e su una panca corta non ci si sdraia', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const bed = modelOf('letto', undefined, undefined, seed), [at, ...others] = bodySeatsOn(bed).filter((s) => s.posture === 'lie');
      expect(at, `seed ${seed}`).toMatchObject({ posture: 'lie', yaw: 0, up: 0.4 });
      expect(at.long!).toBeGreaterThanOrEqual(SEAT_LIMITS.cot);
      expect(others).toEqual([]);
    }
    // The same shape where one only sits: longer than it is wide, or nothing.
    const short = modelOf('letto', undefined, undefined, 2);
    expect(seatsOn(short, { uses: ['sit', 'lie'] }).map((s) => s.posture)).toEqual(['sit']);
    // The side of a bed is a seat; the side of the upper one of a bunk is not.
    expect(seatsOn(short, { uses: ['lie', 'sit'] }).map((s) => s.posture)).toEqual(['lie', 'sit']);
  });

  it('che cosa si fa su un mobile lo dicono i suoi generi, nei dati: una sedia, un letto, un tavolo; di ciò che nessun genere nomina, niente', () => {
    const uses = (name: string) => seatUses({ id: 'x', name }, SEED_FURNISHING.kinds);
    expect(uses('Sedia impagliata')).toEqual(['sit']);
    expect(uses('Letto a baldacchino')).toEqual(['lie', 'sit']);
    expect(uses('Panca del forno')).toEqual(expect.arrayContaining(['sit', 'lie']));
    expect(uses('Garden bench')).toEqual(['sit', 'lie']);
    expect(uses('Tavolo rotondo')).toEqual([]);
    expect(uses('Statua del guardiano')).toBeUndefined();
    // A kind that says neither is asked nothing.
    const chair = modelOf('obj-sedia-da-cucina-di-formi');
    expect(seatsOn(chair, { uses: [] })).toEqual([]);
  });

  it('ogni posto ha aria sopra e un pavimento davanti, e non ce n’è più di quanti ne dica il tetto', () => {
    for (const id of T743) {
      const m = modelOf(id), all = seatsOn(m);
      expect(all.length, id).toBeLessThanOrEqual(SEAT_LIMITS.most);
      for (const s of all) {
        expect([s.x, s.y, s.z, s.yaw].every(Number.isFinite), id).toBe(true);
        expect(s.x >= 0 && s.y >= 0 && s.x <= m.grid.X && s.y <= m.grid.Y && s.z <= m.grid.Z, `${id}: ${words(s)}`).toBe(true);
      }
    }
  });
});

describe('i posti che un modello dice (T832)', () => {
  /** A model of boxes: `at`, the middle of each across and its lowest layer, `size`, its letter; the letters with their colour and their area. */
  const program = (letters: Record<string, [color: string, area?: string]>, boxes: Array<[at: string, size: string, letter: string]>) =>
    [
      `<sequence values="Z${Object.keys(letters).join('')}" size="20 20 20" name="Prova">`,
      ...Object.entries(letters).map(([ch, [value, area]]) => `  <color symbol="${ch}" value="${value}"${area ? ` area="${area}"` : ''}/>`),
      ...boxes.map(([at, size, color]) => `  <box at="${at}" size="${size}" color="${color}"/>`),
      '</sequence>',
    ].join('\n');

  it('con le lettere della tavolozza: dove ci si siede, dove ci si sdraia, dove si cavalca, dove si guida; e non cerca altro', () => {
    expect(SEAT_AREAS).toEqual({ seat: 'sit', bed: 'lie', saddle: 'straddle', driver: 'drive' });
    // A heap of sacks: nobody's kind; the letter of its top says it is a seat, facing its free front, a sack behind.
    const heap = program({ A: ['8a5a3a'], Q: ['b07a4a', 'seat'] }, [['10 10 0', '14 14 6', 'A'], ['10 4 6', '14 3 7', 'A'], ['10 11 6', '12 10 1', 'Q']]);
    const m = modelOf('sacchi', heap, { class: 'furniture', name: 'Mucchio di sacchi' });
    expect(saysSeats(m.palette)).toBe(true);
    expect(marksSeats(heap)).toBe(true);
    const seats = seatsOn(m);
    expect(seats).toHaveLength(1);
    expect(seats[0]).toMatchObject({ posture: 'sit', z: 7 });
    expect(Math.cos(seats[0].yaw)).toBeCloseTo(1, 6);
    // On a vehicle the same: a saddle, a driver's seat, looking at the bow, wherever they are.
    for (const [area, posture] of [['saddle', 'straddle'], ['driver', 'drive']] as const) {
      const ride = modelOf('mezzo', program({ A: ['8a5a3a'], Q: ['222222', area] }, [['10 10 0', '8 18 7', 'A'], ['10 7 7', '4 5 1', 'Q']]), { class: 'furniture', name: 'Mezzo' });
      const s = seatsOf(ride.grid, ride.palette, ride.vpt, 0, { vehicle: true });
      expect(s.map((x) => x.posture)).toEqual([posture]);
      expect(s[0]).toMatchObject({ z: 8, yaw: 0 });
      expect(Math.abs(s[0].x - 10)).toBeLessThanOrEqual(0.5);
      expect(s[0].y).toBeGreaterThan(4);
      expect(s[0].y).toBeLessThan(10);
    }
    // The mattress of a couple: two, side by side, the heads together where it is lighter.
    const bed = modelOf('letto-grande', program({ A: ['8a5a3a'], B: ['7a2020', 'bed'], P: ['f4f0e4', 'bed'] }, [['10 10 0', '20 20 6', 'A'], ['10 10 6', '20 20 2', 'B'], ['10 2 6', '18 4 2', 'P']]), { class: 'furniture', name: 'Giaciglio' });
    const two = seatsOn(bed);
    expect(two.map((s) => s.posture)).toEqual(['lie', 'lie']);
    expect(Math.cos(two[0].yaw)).toBeCloseTo(1, 6);
    expect(Math.abs(two[0].x - two[1].x)).toBeGreaterThan(8);
  });

  it('il testo di un programma lo dice prima che la forma ci sia: solo quelle aree', () => {
    expect(marksSeats('<color symbol="Q" area="bed"/>')).toBe(true);
    for (const no of ['<color symbol="Q" area="helm"/>', '<color symbol="Q" name="seat"/>', '<color symbol="Q" area="seats"/>', undefined, '']) expect(marksSeats(no), String(no)).toBe(false);
  });
});

describe('un mobile di un interno, girato come sta (T832)', () => {
  it('i suoi posti si leggono dai suoi voxel nell’edificio, in ogni verso; le lettere del suo modello, che l’edificio non tiene, dal modello girato', () => {
    const m = modelOf('obj-sedia-da-cucina-di-formi');
    const piece = pieceOf('sedia', { grid: m.grid as never, palette: m.palette }, m.vpt, 16)!;
    for (let q = 0; q < 4; q++) {
      const p = turned(piece, q);
      // A building of 40 × 40 with the chair in it, and its walls around.
      const X = 40, Y = 40, Z = 30, cells = new Uint8Array(X * Y * Z), of: number[] = [];
      const wall = p.alphabet.length;
      for (let z = 0; z < Z; z++) for (let i = 0; i < X; i++) cells[i + z * X * Y] = wall;
      for (let z = 0; z < p.Z; z++) for (let y = 0; y < p.Y; y++) for (let x = 0; x < p.X; x++) {
        const c = p.cells[x + y * p.X + z * p.X * p.Y];
        if (!c) continue;
        const i = 12 + x + (9 + y) * X + (3 + z) * X * Y;
        cells[i] = c;
        of.push(i);
      }
      const placed: PlacedPiece = { id: 'sedia', box: [12, 9, 3, 11 + p.X, 8 + p.Y, 2 + p.Z], cells: of };
      const there = pieceGrid({ X, Y, Z, cells, alphabet: [...p.alphabet, 'W'] }, placed)!;
      expect([there.X, there.Y, there.Z]).toEqual([p.X, p.Y, p.Z]);
      const seats = seatsOf(there, { ...p.palette, W: { color: '#777777' } as never }, 16, 0, { uses: ['sit'] });
      expect(seats, `verso ${q}`).toHaveLength(1);
      // The front of the chair, large y in its model, goes round with it: a quarter toward -x.
      const [fx, fy] = [Math.sin(seats[0].yaw), Math.cos(seats[0].yaw)].map(Math.round);
      expect([fx, fy], `verso ${q}`).toEqual([[0, 1], [-1, 0], [0, -1], [1, 0]][q].map((v) => v + 0));
      expect(pieceThere(piece, there)?.cells, `verso ${q}`).toEqual(p.cells);
    }
    expect(pieceThere(piece, { X: 3, Y: 3, Z: 3, cells: new Uint8Array(27).fill(1) })).toBeUndefined();
  });

  it('i posti di una forma pronta si leggono in pochi millisecondi', async () => {
    const forms = new Forms(new InlineRunner());
    forms.load(bundledFiles);
    const f = (await forms.wait('letto', 1))!;
    const t0 = performance.now();
    for (let i = 0; i < 10; i++) seatsOf(f.result!.grid, f.result!.palette, f.vpt, f.base, { uses: ['lie', 'sit'] });
    expect((performance.now() - t0) / 10).toBeLessThan(60);
  });
});

describe('due corpi, e alzarsi (T832)', () => {
  const at = (posture: Room['posture'], x: number, y: number, yaw = 0, z = 0.4, long?: number): Room => ({ posture, x, y, z, yaw, ...(long ? { long } : {}) });

  it('due su una panca stanno fianco a fianco, due su panche che si guardano da vicino no; chi è disteso ci sta da solo; sopra e sotto in due', () => {
    expect(clash(at('sit', 0, 0), at('sit', 0.6, 0))).toBe(false);
    expect(clash(at('sit', 0, 0), at('sit', 0.2, 0))).toBe(true);
    expect(clash(at('sit', 0, 0), at('sit', 0, 0.4, Math.PI))).toBe(true);
    expect(clash(at('sit', 0, 0), at('sit', 0, 1.1, Math.PI))).toBe(false);
    expect(clash(at('lie', 0, 0, Math.PI / 2, 0.4, 1.2), at('sit', 0.4, 0))).toBe(true);
    expect(clash(at('lie', 0, 0, 0, 0.3, 1), at('lie', 0, 0, 0, 0.9, 1))).toBe(false);
    expect(clash(at('lie', -0.27, 0, 0, 0.4, 1), at('lie', 0.27, 0, 0, 0.4, 1))).toBe(false);
  });

  it('ci si alza davanti a una sedia, poi di fianco, poi dietro; da un letto di lato', () => {
    const [x, y] = waysUp({ posture: 'sit', yaw: Math.PI / 2 })[0];
    expect(x).toBeGreaterThan(0.2);
    expect(Math.abs(y)).toBeLessThan(1e-9);
    const [bx, by] = waysUp({ posture: 'lie', yaw: 0, long: 1 })[0];
    expect(Math.abs(bx)).toBeGreaterThan(0.2);
    expect(Math.abs(by)).toBeLessThan(1e-9);
    for (const [dx, dy] of waysUp({ posture: 'sit', yaw: 0 })) expect(Math.hypot(dx, dy)).toBeLessThan(1.8);
  });
});
