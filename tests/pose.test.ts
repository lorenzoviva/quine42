// The postures of a figure (T832, ADR-0450): the closed list, and what the skeleton makes of each on every body there is. A person whose legs are declared, one whose legs
// are guessed, one a robe hides, an animal; dressed, and with something in hand. Measured on their voxels as the renderer puts them (`bodyOf`, tests/posti.ts), then on the
// renderer's own objects.

import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { PaletteEntry } from '../src/mj/engine';
import { compileMjx } from '../src/mj/model';
import { isPosture, PLAIN_STATURE, posed, POSTURES, statureOf, type Posture } from '../src/mj/posture';
import { runMjx } from '../src/mj/run';
import { backgroundOf, mainColors, wornProgram } from '../src/mj/worn';
import { sanePosture } from '../src/kernel/posture';
import { figureStandIn } from '../src/render/entities';
import { dressMeshes } from '../src/render/formmeshes';
import { geometry } from '../src/render/models';
import { drawPosture, drawStanding, statureFor, type Posable } from '../src/render/posed';
import { bodyOf, boxAround, modelOf, type Made, type PosedVoxel } from './posti';

/** A block with a head, no part of it declared: what an old card is, or a figure of somebody who did not know. */
function plain(): Made {
  const X = 12, Y = 8, Z = 26, cells = new Uint8Array(X * Y * Z);
  for (let z = 0; z < Z; z++) for (let y = 1; y < 7; y++) for (let x = 1; x < 11; x++) if (z > 8 || (x !== 5 && x !== 6)) cells[x + y * X + z * X * Y] = z > 19 ? 2 : 1;
  const palette: Record<string, PaletteEntry> = { A: { color: '#884422' }, H: { color: '#eebb99' } } as never;
  return { id: 'blocco', name: 'Blocco', class: 'person', grid: { X, Y, Z, cells, alphabet: ['.', 'A', 'H'] }, palette, vpt: 20, base: 0 };
}

const people = { 'con le parti dichiarate': () => modelOf('person'), 'senza parti': plain, 'dei tre mondi': () => modelOf('npc-gino-bertolazzi-pensiona') };
const robes = { contadina: () => modelOf('contadina'), berta: () => modelOf('npc-berta-lievito') };
const beasts = { gatto: () => modelOf('animal'), cavallo: () => modelOf('cavallo') };
const legs = (b: PosedVoxel[]) => b.filter((v) => v.limb?.part === 'leg');
const rest = (b: PosedVoxel[]) => b.filter((v) => v.limb?.part !== 'leg');

describe('le pose dello scheletro (T832)', () => {
  it('sono un elenco chiuso; in piedi non è niente, e ciò che non è una posa non lo diventa', () => {
    expect(POSTURES).toEqual(['stand', 'sit', 'straddle', 'drive', 'lie']);
    expect(posed('stand', PLAIN_STATURE)).toBeUndefined();
    for (const no of ['kneel', '', 0, null, undefined, 'toString', ['sit']]) expect(isPosture(no), String(no)).toBe(false);
  });

  it('chi ha le gambe le piega: seduto le cosce stanno sul sedile e i piedi avanti, il busto sopra; la testa più bassa che in piedi', () => {
    for (const [who, make] of Object.entries(people)) {
      const m = make(), up = 0.45, s = statureOf(m.grid, m.palette, m.vpt)!;
      expect(s.folds, who).toBe(true);
      const b = bodyOf(m, 'sit', { seated: true }, up), l = boxAround(legs(b)), t = boxAround(rest(b).filter((v) => v.limb?.part !== 'arm'));
      // The thighs rest on the seat, not in it nor over it by more than a voxel or two.
      expect(Math.min(...legs(b).filter((v) => v.z < 0.1).map((v) => v.y)), who).toBeGreaterThan(up - 0.08);
      expect(l.y[0], who).toBeLessThan(up + 0.1);
      // Forward: a leg as long as it is, before the seat.
      expect(l.z[1], who).toBeGreaterThan(s.hip * 0.7);
      expect(t.y[0], who).toBeGreaterThan(up - 0.08);
      expect(t.y[1], who).toBeCloseTo(up + s.height - s.hip + s.under, 1);
      expect(t.y[1] - up, who).toBeLessThan(s.height);
    }
  });

  it('chi ha una veste che le nasconde affonda fino ai fianchi: il busto è alto quanto quello di chi le piega', () => {
    for (const [who, make] of Object.entries(robes)) {
      const m = make(), s = statureOf(m.grid, m.palette, m.vpt)!;
      expect(s.folds, who).toBe(false);
      expect(s.hip / s.height, who).toBeCloseTo(0.27, 2);
      const b = boxAround(bodyOf(m, 'sit', { seated: true }, 0.45));
      expect(b.y[1], who).toBeCloseTo(0.45 + s.height * 0.73, 1);
    }
  });

  it('a cavalcioni una gamba per lato, giù; alla guida le mani avanti, seduto o in piedi al timone; il corpo guarda avanti', () => {
    for (const [who, make] of Object.entries(people)) {
      const m = make();
      const astride = legs(bodyOf(m, 'straddle', { seated: true }, 0.8));
      const [left, right] = [astride.filter((v) => v.limb!.joint[0] < m.grid.X / 2 - 0.5), astride.filter((v) => v.limb!.joint[0] >= m.grid.X / 2 - 0.5)];
      expect(left.length && right.length, who).toBeTruthy();
      // The feet apart, wider than they stand, and under the saddle.
      expect(boxAround(right).x[1] - boxAround(left).x[0], who).toBeGreaterThan(boxAround(legs(bodyOf(m, 'stand'))).x[1] - boxAround(legs(bodyOf(m, 'stand'))).x[0]);
      expect(boxAround(astride).y[0], who).toBeLessThan(0.7);
      const hands = (b: PosedVoxel[]) => boxAround(b.filter((v) => v.limb?.part === 'arm')).z[1];
      if (who === 'senza parti') continue;
      const stands = bodyOf(m, 'stand'), helm = bodyOf(m, 'drive', { seated: false }), wheel = bodyOf(m, 'drive', { seated: true }, 0.4);
      expect(hands(helm), who).toBeGreaterThan(hands(stands) + 0.1);
      expect(hands(wheel), who).toBeGreaterThan(hands(stands) + 0.1);
      // On one's feet at a helm: as tall as ever, the legs still.
      for (const k of ['x', 'y', 'z'] as const) for (const i of [0, 1] as const) expect(boxAround(legs(helm))[k][i], who).toBeCloseTo(boxAround(legs(stands))[k][i], 6);
    }
  });

  it('sdraiato per terra è lungo quanto è alto, sulla schiena, i piedi dove guarda; in un letto corto ci sta, la testa al suo capo', () => {
    for (const [who, make] of Object.entries({ ...people, ...robes })) {
      const m = make(), s = statureOf(m.grid, m.palette, m.vpt)!;
      const down = bodyOf(m, 'lie'), b = boxAround(down);
      expect(Math.abs(b.z[1] - b.z[0] - s.height), who).toBeLessThan(0.08);
      expect(Math.abs(b.z[0] + b.z[1]), who).toBeLessThan(0.12);
      expect(b.y[0], who).toBeGreaterThan(-0.06);
      // The head is the other way from where the feet point.
      const head = (v: PosedVoxel[]) => boxAround(v.filter((_, i) => i >= v.length - 20)).z[0];
      expect(head(down), who).toBeLessThan(-s.height / 4);
      const long = 0.9, bed = bodyOf(m, 'lie', { long, seated: true }, 0.4), inBed = boxAround(rest(bed));
      expect(inBed.z[0], who).toBeGreaterThan(-long / 2 - 0.02);
      expect(inBed.z[1], who).toBeLessThan(long / 2 + 0.2);
      // In the mattress and out of it: the blanket is over them, the face is not.
      expect(inBed.y[0], who).toBeLessThan(0.4);
      expect(inBed.y[1], who).toBeGreaterThan(0.45);
    }
  });

  it('un animale si accuccia: le zampe sotto o davanti, la pancia per terra, la testa più in basso', () => {
    for (const [who, make] of Object.entries(beasts)) {
      const m = make(), tall = boxAround(bodyOf(m, 'stand')).y[1];
      for (const posture of ['sit', 'lie'] as const) {
        const b = boxAround(bodyOf(m, posture, { crouch: true }));
        expect(b.y[1], `${who} ${posture}`).toBeLessThan(tall - 0.05);
        expect(b.y[0], `${who} ${posture}`).toBeGreaterThan(-0.12);
      }
    }
  });
});

describe('le stesse pose sugli oggetti del renderer (T832)', () => {
  const HOW = (kind: Posture, more: object = {}) => ({ kind, up: 0.45, seated: true, yaw: 0, ...more });
  const settle = (v: Posable, how: ReturnType<typeof HOW>, s = PLAIN_STATURE) => {
    for (let i = 0; i < 120; i++) drawPosture(v, how, 5, 1, 7, s, false, 1 / 60);
    v.root.updateMatrixWorld(true);
  };
  /** The box of an object in the world. */
  const around = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o);

  /** A person of the seed in a helmet, a cuirass and a cloak, as the worker dresses them, on pivots as `modelObject` makes them. */
  function dressed(): { v: Posable; m: Made } {
    const m = modelOf('person');
    const pieces = (['elmo', 'corazza', 'mantello'] as const).map((f, i) => {
      const xml = readFileSync(`tests/fixtures/worn/${f}.xml`, 'utf8'), zone = (['head', 'torso', 'back'] as const)[i], c = compileMjx(xml), r = runMjx(c, 1);
      const program = wornProgram(xml, zone, { background: backgroundOf(xml)!, palette: c.program.palette });
      return { zone, colors: mainColors(r.grid, c.program.palette), ...(program ? { program } : {}) };
    });
    const g = dressMeshes({ grid: m.grid, palette: m.palette, vpt: m.vpt, pieces, seed: 1 });
    const root = new THREE.Group(), body = new THREE.Group();
    root.add(body);
    body.add(new THREE.Mesh(geometry(g.body)));
    const limbs = g.limbs.map((l) => {
      const pivot = new THREE.Group();
      pivot.position.set(...l.joint);
      pivot.add(new THREE.Mesh(geometry(l.mesh)));
      body.add(pivot);
      return { pivot, part: l.part };
    });
    return { v: { root, body, limbs, yaw: 0 }, m };
  }

  it('vestito, ciò che ha addosso va con lui: seduto, sdraiato, a cavalcioni; e le membra sono le sue', () => {
    const { v, m } = dressed();
    const s = statureOf(m.grid, m.palette, m.vpt)!;
    expect(v.limbs.map((l) => l.part)).toEqual(expect.arrayContaining(['leg', 'arm']));
    settle(v, HOW('sit'), s);
    const sat = around(v.root);
    // The helmet over the head, the seat under them: on the chair whose floor is at 1 and whose seat at 1.45.
    expect(sat.max.y).toBeGreaterThan(1.45 + s.height - s.hip);
    expect(sat.max.y).toBeLessThan(1 + s.height + 0.45);
    for (const l of v.limbs.filter((x) => x.part === 'leg')) expect(around(l.pivot).max.z).toBeGreaterThan(7 + s.hip * 0.6);
    settle(v, HOW('lie', { up: 0, seated: false }), s);
    const down = around(v.root);
    expect(down.max.z - down.min.z).toBeGreaterThan(s.height - 0.1);
    expect(down.max.y - 1).toBeLessThan(0.9);
    settle(v, HOW('straddle'), s);
    const [a, b] = v.limbs.filter((x) => x.part === 'leg').map((l) => around(l.pivot).getCenter(new THREE.Vector3()).x);
    expect(Math.abs(a - b)).toBeGreaterThan(0.2);
  });

  it('ciò che tiene in mano è nella sua mano in ogni posa, e una figura senza modello si siede anche lei', () => {
    const f = figureStandIn('#8844cc');
    const v: Posable = { root: f.root, body: f.body, limbs: f.limbs, yaw: 0 };
    const s = statureFor(undefined, v.limbs);
    expect(s.folds).toBe(true);
    const arm = f.limbs.find((l) => l.part === 'arm')!, sword = new THREE.Object3D();
    sword.position.set(...arm.hand!.at);
    arm.pivot.add(sword);
    const hand = (how?: ReturnType<typeof HOW>) => {
      if (how) settle(v, how, s);
      v.root.updateMatrixWorld(true);
      return sword.getWorldPosition(new THREE.Vector3());
    };
    const stands = hand();
    const sits = hand(HOW('sit')), drives = hand(HOW('drive')), lies = hand(HOW('lie', { up: 0, seated: false }));
    // Before them on their knees, farther at the wheel, low along who lies.
    expect(sits.z - 7).toBeGreaterThan(0.1);
    expect(drives.z).toBeGreaterThan(sits.z);
    expect(lies.y - 1).toBeLessThan(0.5);
    expect(stands.y).toBeGreaterThan(0);
    // The hand is where the arm of the body is, whatever the posture.
    expect(sword.parent).toBe(arm.pivot);
  });

  it('si va giù e ci si rialza a poco a poco, da dove si era disegnati; in piedi non resta niente della posa', () => {
    const f = figureStandIn('#8844cc');
    const v: Posable = { root: f.root, body: f.body, limbs: f.limbs, yaw: 0 };
    const stand = () => {
      v.root.position.set(5, 1, 7.6);
      v.root.rotation.set(0, 0, 0);
      drawStanding(v, 1 / 60);
    };
    stand();
    const s = statureFor(undefined, v.limbs);
    drawPosture(v, HOW('sit'), 5, 1, 7, s, false, 1 / 60);
    // The first frame, near where they stood; a third of a second later, on the seat.
    expect(v.root.position.z).toBeGreaterThan(7.5);
    settle(v, HOW('sit'), s);
    expect(v.root.position.z).toBeCloseTo(7, 6);
    expect(v.root.position.y).toBeCloseTo(1 + 0.45 + s.under - s.hip, 6);
    // In a bed too short for them they are drawn a little smaller, and as they were when they are up.
    settle(v, HOW('lie', { long: 0.8 }), s);
    expect(v.root.scale.x).toBeLessThan(1);
    for (let i = 0; i < 120; i++) stand();
    expect(v.root.scale.toArray()).toEqual([1, 1, 1]);
    expect(v.root.rotation.x).toBeCloseTo(0, 9);
    expect(v.root.position.toArray()).toEqual([5, 1, 7.6]);
    for (const l of v.limbs) expect(l.pivot.rotation.z).toBeCloseTo(0, 9);
    expect(v.posing).toBeUndefined();
  });

  it('chi va con un treno non resta indietro mentre si siede: lo scarto è da dove lo si disegnava, non dal mondo', () => {
    const f = figureStandIn('#8844cc');
    const v: Posable = { root: f.root, body: f.body, limbs: f.limbs, yaw: 0 };
    v.root.position.set(0, 0, 0.5);
    drawStanding(v, 1 / 60);
    for (let i = 1; i <= 60; i++) {
      const x = i * 0.1;
      drawPosture(v, HOW('sit'), x, 0, 0, PLAIN_STATURE, false, 1 / 60);
      expect(Math.abs(v.root.position.x - x)).toBeLessThan(0.15);
    }
  });
});

describe('la posa letta senza fidarsi (T832)', () => {
  it('sul filo e nel componente: solo una posa dell’elenco, numeri entro i tetti, niente altro', () => {
    expect(sanePosture({ kind: 'sit', up: 0.5 })).toEqual({ kind: 'sit', up: 0.5 });
    expect(sanePosture({ kind: 'lie', up: 1e9, long: 900, yaw: -Math.PI / 2, slide: 50, who: 'io' })).toEqual({ kind: 'lie', up: 4, long: 4, yaw: (3 * Math.PI) / 2, slide: 1 });
    expect(sanePosture({ kind: 'sit', up: 'alto', long: NaN, yaw: Infinity })).toEqual({ kind: 'sit', up: 0 });
    for (const no of [undefined, null, 'sit', 7, [], {}, { kind: 'stand' }, { kind: 'vola', up: 1 }, { kind: { toString: () => 'sit' } }]) expect(sanePosture(no)).toBeUndefined();
  });
});
