// What moves and lies on the ground: people, animals, things, items to pick up, the wanderer, and the
// runes carved in the ground. Each entity has a view (an Object3D) kept in step with the ECS. Until a
// entity's model is ready (src/render/models.ts) its view is a stand-in by kind: a figure with legs and
// arms that swing, a block, a floating gem.

import * as THREE from 'three';
import type { Id } from '../kernel/ecs';
import type { Kernel } from '../kernel/kernel';
import { runeGlyph, type RuneComp } from '../kernel/runes';
import { hash32, hashStr } from '../kernel/rng';
import { Builder, WATER_Y } from './terrain';
import { SWIM_SINK } from '../kernel/swim';
import { insetOf } from '../kernel/inset';
import { casts, clipped, MAT, rgbOf, solid } from './materials';
import { geoOf, geometry, isSharedGeometry, modelMaterials, modelObject, showFrame, type ModelGeo } from './models';
import { leavesMesh } from './leaves';
import { isComplexModel } from '../kernel/complex';
import { drawnActions, type Form, type FormComp } from '../kernel/forms';
import { overheadTurn, type Hand } from '../mj/hold';
import { heldBy, heldSeedOf, hold, type Holding } from './held';
import { dressedFor, wornBy } from './dressed';
import { drawPosture, drawStanding, statureFor, type Posable } from './posed';
import { isStar, starPulse } from './star';
import { Sea, seaLift, waterTopOf } from './sea';
import { HAND, liftOf, SteadyLights, type Lamp } from './steadylights';
import type { RippleSources } from './ripplefield';
import { onDeck, toWorld } from '../kernel/vehicle';
import { sunkShare, WRECK_LIST, type WreckComp } from '../kernel/wreck';
import { ladderScale } from '../kernel/climb';

export interface Limb {
  pivot: THREE.Object3D;
  part: 'leg' | 'arm' | 'head' | 'tail';
  phase: number;
  /** An arm's hand (T288): where it holds what the figure wields, in the frame of the pivot. */
  hand?: Hand;
}

export interface EntityView {
  root: THREE.Group;
  body: THREE.Object3D;
  limbs: Limb[];
  /** Frames of its animation (fire, smoke), shown in turn. */
  frames: THREE.Mesh[];
  kind: 'figure' | 'item' | 'thing';
  /** A stand-in owns its geometry; a model shares it with the other instances. */
  owned: boolean;
  /** Cut above the head (the wanderer is inside). */
  cut?: boolean;
  /** Under the vault of a gallery whoever looks stands over (T851): not drawn. */
  unseen?: boolean;
  /** Under the height of a cut, drawn whole (T851). */
  whole?: boolean;
  /** Where it was last frame (carpet space), to know where it goes and how fast. */
  last: { x: number; y: number };
  yaw: number;
  phase: number;
  /** What the view was built from: rebuilt when it changes. */
  sig: string;
  /** What it holds in hand (T288). */
  holding?: Holding;
  /** The star of what has no model of its own (T430): the height of its middle, around which it stretches. */
  star?: { middle: number };
  /** The vehicle's deck it stood on last frame, and where on it (T442): what counts for its legs is the walking on it. */
  deck?: { id: Id; lx: number; ly: number };
  /** A thing the wind carries (T551): how its body has rolled, the height of its middle, how its own body stood, the way rolled (for the hop). */
  rolling?: { q: THREE.Quaternion; middle: number; base: THREE.Vector3; way: number };
  /** The posture it is in or goes to, and how it was drawn last (T832, posed.ts). */
  posing?: Posable['posing'];
  drawn?: Posable['drawn'];
  /** The leaves of a complex's doors as they stand (T726): one mesh on its body, made again when a door turns. */
  leaves?: { sig: string; mesh?: THREE.Mesh };
}

/** Bodies go up and down the steps of the relief (and of a house) in a moment, not at once; far jumps are at once. */
export function climb(o: THREE.Object3D, y: number, dt: number): number {
  const was = o.userData.climbed as number | undefined;
  const now = was === undefined || Math.abs(y - was) > 2 ? y : was + (y - was) * Math.min(1, dt * 14);
  o.userData.climbed = now;
  return now;
}

/**
 * How high a vehicle is drawn (T839, ADR-0461): its ground and its track go up and down a level at a time, all of it at once; on screen it gets there gently, with no kink where it begins nor
 * where it ends (`y`, its height now, `v`, how fast it changes), whoever is on it with it (`dy`, how far it is from where the kernel has it). A leap of more than `RISE.leap` tiles is no slope.
 */
export interface Rise {
  y: number;
  v: number;
  dy: number;
}
export const RISE = { time: 0.3, leap: 1.5 } as const;

export function rise(r: Rise | undefined, y: number, dt: number): Rise {
  if (!r || !(Math.abs(y - r.y) <= RISE.leap)) return { y, v: 0, dy: 0 };
  const w = 2 / RISE.time, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), off = r.y - y, step = (r.v + w * off) * dt;
  r.v = (r.v - w * step) * e;
  r.dy = (off + step) * e;
  r.y = y + r.dy;
  return r;
}

const box = (w: number, h: number, d: number, color: number[], y0 = 0): THREE.BufferGeometry => {
  const b = new Builder();
  b.box(-w / 2, y0, -d / 2, w / 2, y0 + h, d / 2, color);
  return b.geometry();
};

/** A figure: legs and arms on pivots at the hips and shoulders, a body, a head. Front is +z. */
export function figureStandIn(color: string, scale = 1, skin = '#e8b88a', material: THREE.Material = MAT.world): { root: THREE.Group; body: THREE.Object3D; limbs: Limb[] } {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const c = rgbOf(color);
  const dark = c.map((v) => v * 0.6);
  const s = scale;
  const mesh = (g: THREE.BufferGeometry) => {
    return casts(new THREE.Mesh(g, material));
  };
  body.add(mesh(box(0.42 * s, 0.5 * s, 0.26 * s, c, 0.48 * s)));
  const head = new THREE.Group();
  head.position.set(0, 0.98 * s, 0);
  head.add(mesh(box(0.34 * s, 0.32 * s, 0.32 * s, rgbOf(skin))));
  head.add(mesh(box(0.36 * s, 0.1 * s, 0.34 * s, dark, 0.28 * s)));
  body.add(head);
  const limbs: Limb[] = [{ pivot: head, part: 'head', phase: 1 }];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.11 * s, 0.48 * s, 0);
    leg.add(mesh(box(0.14 * s, 0.48 * s, 0.16 * s, dark, -0.48 * s)));
    root.add(leg);
    limbs.push({ pivot: leg, part: 'leg', phase: side });
    const arm = new THREE.Group();
    arm.position.set(side * 0.28 * s, 0.94 * s, 0);
    arm.add(mesh(box(0.12 * s, 0.42 * s, 0.12 * s, c.map((v) => v * 0.85), -0.42 * s)));
    root.add(arm);
    // Its hand at the bottom of the arm (T288): it looks toward +z, so its right is -x.
    const hand: Hand = { joint: [side * 0.28 * s, 0.94 * s, 0], at: [0, -0.36 * s, 0], side: side < 0 ? 'right' : 'left', raised: false, girth: 0.06 * s, height: 1.3 * s };
    limbs.push({ pivot: arm, part: 'arm', phase: -side, hand });
  }
  return { root, body, limbs };
}

function entityStandIn(color: string, r: number): THREE.Mesh {
  return casts(new THREE.Mesh(box(r * 1.8, Math.max(0.3, r * 2), r * 1.8, rgbOf(color)), MAT.world), true);
}

function itemStandIn(color: string): THREE.Mesh {
  return casts(new THREE.Mesh(new THREE.OctahedronGeometry(0.16), solid(color, { emissive: 0.35 })));
}

/** Legs swing while it walks, arms against them, the head nods a little; the arms stay up while they carry something over the head (T292). */
export function animateLimbs(v: { limbs: Limb[]; body: THREE.Object3D; phase: number; holding?: Holding }, moving: boolean, dt: number, t: number): void {
  const k = moving ? 1 : 0;
  const up = !!(v.holding?.overhead && v.holding.holder);
  for (const l of v.limbs) {
    const swing = Math.sin(v.phase) * l.phase;
    if (l.part === 'leg') l.pivot.rotation.x = THREE.MathUtils.lerp(l.pivot.rotation.x, swing * 0.6 * k, Math.min(1, dt * 12));
    else if (l.part === 'arm') l.pivot.rotation.x = THREE.MathUtils.lerp(l.pivot.rotation.x, up ? overheadTurn(l.hand) : swing * 0.45 * k, Math.min(1, dt * 12));
    else if (l.part === 'tail') l.pivot.rotation.y = Math.sin(t * 5 + v.phase) * 0.35;
    else if (l.part === 'head') l.pivot.rotation.x = Math.sin(t * 1.3 + l.pivot.id) * 0.05;
  }
  v.body.position.y = moving ? Math.abs(Math.sin(v.phase)) * 0.03 : 0;
}

/**
 * A figure in the water (T438): the arms take turns over the head and back, the legs kick a little, the body bobs; still, it keeps afloat
 * with slow strokes. What it holds stays in hand (a thing over the head never comes in: the shore stops who carries one).
 */
export function swimLimbs(v: { limbs: Limb[]; body: THREE.Object3D; phase: number }, moving: boolean, dt: number, t: number): void {
  const pace = moving ? 1 : 0.35;
  const ease = Math.min(1, dt * 12);
  for (const l of v.limbs) {
    const stroke = Math.sin(v.phase + (l.phase < 0 ? Math.PI : 0));
    if (l.part === 'arm') l.pivot.rotation.x = THREE.MathUtils.lerp(l.pivot.rotation.x, -1.6 + stroke * 1.2 * pace, ease);
    else if (l.part === 'leg') l.pivot.rotation.x = THREE.MathUtils.lerp(l.pivot.rotation.x, Math.sin(v.phase * 2 + l.phase) * 0.35 * pace, ease);
    else if (l.part === 'tail') l.pivot.rotation.y = Math.sin(t * 5 + v.phase) * 0.35;
    else if (l.part === 'head') l.pivot.rotation.x = -0.15;
  }
  v.body.position.y = Math.sin(t * 2.2) * 0.03;
}

/** Where the feet of a swimmer are (T438): under the water drawn on the tile, so the body is in it to the chest. */
export const swimFloor = (k: Kernel, x: number, y: number): number => k.groundAt(x, y) + WATER_Y - SWIM_SINK;

/** The insets of a palette's terrains (T548), once a code: the palette object is the key, a new one (the Physicist's) asks again. */
const insets = new WeakMap<object, Map<string, number>>();

/** How much lower or higher the top of the tile under (x, y) is drawn (T548, ADR-0271): its terrain's inset, 0 off the loaded places. */
export function insetUnder(k: Kernel, x: number, y: number): number {
  const code = k.tileAt(Math.floor(x), Math.floor(y));
  if (code === undefined) return 0;
  let m = insets.get(k.palette);
  if (!m) insets.set(k.palette, (m = new Map()));
  let v = m.get(code);
  if (v === undefined) m.set(code, (v = insetOf(k.palette[code], code)));
  return v;
}

/**
 * Where what stands at height `h` is drawn (T548): on the top of the tile as the mesh draws it where it stands on the ground itself (a road
 * lower than its sidewalk), as high as the kernel says on anything else (a floor, a deck, a cellar). Only how it looks.
 */
export const onTop = (k: Kernel, x: number, y: number, h: number): number => (Math.abs(h - k.groundAt(x, y)) < 1e-6 ? h + insetUnder(k, x, y) : h);

/** Turns a view towards its heading, smoothly. */
export function turnTowards(v: { yaw: number; root: THREE.Object3D }, goal: number, dt: number): void {
  let d = goal - v.yaw;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  v.yaw += d * Math.min(1, dt * 10);
  v.root.rotation.y = v.yaw;
}

const UP = new THREE.Vector3(0, 1, 0);
const AXIS = new THREE.Vector3();
const TURN = new THREE.Quaternion();
const MIDDLE = new THREE.Vector3();

/**
 * A thing the wind carries rolls (T551, ADR-0294): its body turns about the level axis across the way it went this frame, by the way over its
 * radius, about its own middle (so it rolls, not swings from its foot), and hops a little as it goes, more the faster. Only drawing.
 */
export function rollOn(v: EntityView, dx: number, dy: number, r: number, yaw: number, dt: number): void {
  if (!v.rolling) {
    let lo = Infinity, hi = -Infinity;
    v.body.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      lo = Math.min(lo, o.geometry.boundingBox!.min.y);
      hi = Math.max(hi, o.geometry.boundingBox!.max.y);
    });
    v.rolling = { q: v.body.quaternion.clone(), middle: Number.isFinite(lo) && Number.isFinite(hi) ? (lo + hi) / 2 : r, base: v.body.position.clone(), way: 0 };
  }
  const ro = v.rolling;
  const d = Math.hypot(dx, dy);
  if (d > 1e-5 && d < 2) {
    // The axis across the way, in the frame of the root (turned by the thing's yaw).
    AXIS.set(dy / d, 0, -dx / d).applyAxisAngle(UP, -yaw);
    ro.q.premultiply(TURN.setFromAxisAngle(AXIS, d / Math.max(0.1, r)));
    ro.way += d;
  }
  v.body.quaternion.copy(ro.q);
  // About its middle: the body moved by what the turn moves the middle.
  MIDDLE.set(0, ro.middle, 0).applyQuaternion(ro.q);
  v.body.position.set(ro.base.x - MIDDLE.x, ro.base.y + ro.middle - MIDDLE.y, ro.base.z - MIDDLE.z);
  const speed = dt > 0 ? d / dt : 0;
  v.root.position.y += Math.abs(Math.sin((ro.way * Math.PI) / (2.4 * Math.max(0.1, r)))) * 0.14 * Math.min(1, speed / 1.5);
}

export class Entities {
  readonly views = new Map<Id, EntityView>();
  /** The wakes and the roll of what floats (T451). */
  readonly sea: Sea;
  /** What flies on a voyage (T449): the vehicle and what is aboard it, in a group lifted over the ground. */
  private up = new THREE.Group();
  /**
   * A voyage under way (T449): the vehicle and what is aboard (`ids`) `dy` tiles over where the kernel has them, the rest hidden when
   * `alone` (the vehicle alone among the stars, over the levels of a planet). Undefined: everything where it is.
   */
  aloft?: { ids: ReadonlySet<Id>; dy: number; alone: boolean };
  /** How high the vehicles are drawn (T839, `rise`). */
  private rises = new Map<Id, Rise>();
  constructor(
    private k: Kernel,
    private world: THREE.Group,
  ) {
    this.sea = new Sea(world);
    world.add(this.up);
  }

  /** Every view in the world's group or in the lifted one, shown or hidden, as `aloft` says. */
  private fly(): void {
    const a = this.aloft;
    this.up.position.y = a?.dy ?? 0;
    for (const [id, v] of this.views) {
      const lifted = !!a && a.ids.has(id);
      const parent = lifted ? this.up : this.world;
      if (v.root.parent !== parent) parent.add(v.root);
      v.root.visible = !v.unseen && (!a?.alone || lifted);
    }
  }

  /** Individuals differ a little: size, and (while they have no model) the colour of what they wear. */
  private variant(id: Id): { scale: number; color?: string } {
    const k = this.k;
    if (!k.ecs.has(id, 'mind') && !k.ecs.has(id, 'identity')) return { scale: 1 };
    const who: string = k.ecs.get(id, 'identity')?.name ?? k.ecs.get(id, 'origin')?.key ?? String(id);
    const h = hashStr(who);
    return { scale: 0.94 + (h % 11) / 100, color: `hsl(${h % 360}, 45%, 52%)` };
  }

  /** The figure in what it wears (T290), once its body is made: until then the view stays as it is. */
  private dressedOf(id: Id, f: Form | undefined, fc: FormComp | undefined): { key: string; geo: ModelGeo } | undefined {
    if (!f || !geoOf(f)) return undefined;
    return dressedFor(this.k, f, fc, wornBy(this.k, id));
  }

  /** What a view is made of now: rebuilt when it changes (its model got ready, an action changed it, what it wears changed). */
  private sigOf(id: Id): string {
    const k = this.k;
    const fc: FormComp | undefined = k.ecs.get(id, 'form');
    const f = fc && k.forms.ready(fc.model, fc.seed, fc.tint, fc.stratum);
    const dressed = this.dressedOf(id, f, fc);
    const running = k.ecs.get(id, 'activity')?.kind === 'run' ? 'run' : '';
    return `${k.ecs.get(id, 'glyph')?.color}|${f && geoOf(f) ? f.key : 'stand-in'}|${drawnActions(fc).join(',')}|${k.ecs.get(id, 'structure')?.stage ?? ''}|${dressed?.key ?? ''}|${fc?.out?.join(',') ?? ''}|${running}`;
  }

  private build(id: Id, sig: string): EntityView {
    const k = this.k;
    const gl = k.ecs.get(id, 'glyph') ?? { color: '#aaa' };
    const p = k.ecs.get(id, 'pos');
    // Anything moving with `activity: run` (T781) is drawn as a figure too, so its legs move without a domain component.
    const resident = k.ecs.has(id, 'mind') || k.ecs.has(id, 'wander') || k.ecs.has(id, 'identity');
    const figure = resident || k.ecs.get(id, 'activity')?.kind === 'run';
    const item = k.ecs.has(id, 'pickup');
    const fc: FormComp | undefined = k.ecs.get(id, 'form');
    const f = fc && k.forms.ready(fc.model, fc.seed, fc.tint, fc.stratum);
    const v = this.variant(id);
    // A building under way shows its stage (T245e); a figure what it wears (T290).
    const model = f && modelObject(k, f, fc, undefined, k.ecs.get(id, 'structure')?.stage, this.dressedOf(id, f, fc)?.geo);
    let root: THREE.Group, body: THREE.Object3D, limbs: Limb[] = [], frames: THREE.Mesh[] = [];
    if (model) {
      ({ root, body, limbs, frames } = model);
      if (figure) root.scale.setScalar(v.scale);
    } else if (figure) {
      const individual = k.ecs.has(id, 'mind') || k.ecs.has(id, 'identity');
      ({ root, body, limbs } = figureStandIn(v.color ?? gl.color, (individual ? 1.1 : 0.55) * v.scale));
    } else {
      root = new THREE.Group();
      body = item ? itemStandIn(gl.color) : entityStandIn(gl.color, k.ecs.get(id, 'body')?.r ?? 0.35);
      root.add(body);
    }
    root.traverse((o) => (o.userData.entity = id));
    this.world.add(root);
    const yaw = resident ? hash32(id) % 6 : (fc?.yaw ?? 0);
    root.rotation.y = yaw;
    // A rung ladder (T610): as high as the face it leans on, the model of three tiles drawn shorter.
    const ladder = !figure && !item ? k.ladderFace(id) : undefined;
    if (ladder) root.scale.y = ladderScale(ladder.rise);
    // An item without a model of its own is the star (T430): it stretches around its middle.
    let star: EntityView['star'];
    if (model && item && isStar(fc?.model)) {
      let lo = Infinity, hi = -Infinity;
      body.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        lo = Math.min(lo, o.geometry.boundingBox!.min.y);
        hi = Math.max(hi, o.geometry.boundingBox!.max.y);
      });
      star = { middle: Number.isFinite(lo) && Number.isFinite(hi) ? (lo + hi) / 2 : 0 };
    }
    return { root, body, limbs, frames, kind: figure ? 'figure' : item ? 'item' : 'thing', last: { x: p.x, y: p.y }, yaw, phase: 0, sig, owned: !model, ...(star ? { star } : {}) };
  }

  /** `inside`: the structure the wanderer is in (cut above the head); `feet`: how high whoever looks stands, for what is under a vault, `cut` the height over which the disc of a cut shows nothing (T851). */
  update(dt: number, t: number, inside?: Id, feet?: number, cut?: number): void {
    this.riseVehicles(dt);
    this.updateViews(dt, t, inside, feet, cut);
    this.fly();
  }

  private riseVehicles(dt: number): void {
    const k = this.k, ids = new Set(k.ecs.query('vehicle', 'pos'));
    for (const id of this.rises.keys()) if (!ids.has(id)) this.rises.delete(id);
    for (const id of ids) {
      const p = k.ecs.get(id, 'pos');
      this.rises.set(id, rise(this.rises.get(id), onTop(k, p.x, p.y, k.restsAt(id)), dt));
    }
  }

  /** The vehicle that carries an entity, or whose deck it is on, where that is not drawn at its height just now (T839): how far it is from it; undefined for who is on none. */
  riseUnder(id: Id, at?: { x: number; y: number; z?: number }): number | undefined {
    const k = this.k, p = at ?? k.ecs.get(id, 'pos');
    if (!this.rises.size || !p) return undefined;
    const by = k.carrierOf(id)?.by ?? k.deckAt(p.x, p.y, p.z);
    return by === undefined ? undefined : this.rises.get(by)?.dy;
  }

  private updateViews(dt: number, t: number, inside?: Id, feet?: number, cutAt?: number): void {
    const k = this.k;
    const seen = new Set<Id>();
    const hulls = new Set<Id>();
    const waterTop = waterTopOf(k, WATER_Y);
    for (const id of k.ecs.query('glyph', 'pos')) {
      if (id === k.wandererEntity) continue;
      seen.add(id);
      let v = this.views.get(id);
      const sig = this.sigOf(id);
      if (v && v.sig !== sig) {
        this.remove(id);
        v = undefined;
      }
      if (!v) this.views.set(id, (v = this.build(id, sig)));
      const p = k.ecs.get(id, 'pos');
      const dx = p.x - v.last.x, dy = p.y - v.last.y;
      const moved = Math.hypot(dx, dy);
      v.last = { x: p.x, y: p.y };
      showFrame(v.frames, t, id * 0.37);
      if (v.kind === 'item' && k.ecs.has(id, 'placed')) {
        // Put down on furniture (T291): still on its shelf, as high as the kernel rests it, turned as it was laid.
        v.root.position.set(p.x, onTop(k, p.x, p.y, Number.isFinite(p.z) ? p.z : k.groundAt(p.x, p.y)) + (v.owned ? 0.16 : 0), p.y);
        v.root.rotation.y = k.ecs.get(id, 'form')?.yaw ?? 0;
        continue;
      }
      if (v.kind === 'item' && v.star) {
        // The star (T430): it hovers higher, turns and stretches in height and width around its middle.
        const s = starPulse(t, id * 0.61);
        v.root.position.set(p.x, onTop(k, p.x, p.y, k.restsAt(id)) + 0.12 + Math.sin(t * 1.8 + id) * 0.04, p.y);
        v.root.rotation.y = s.spin;
        v.body.scale.set(s.width, s.height, s.width);
        v.body.position.y = v.star.middle * (1 - s.height);
        continue;
      }
      if (v.kind === 'item') {
        // Things to pick up hover a little and turn, so they are seen among the grass.
        v.root.position.set(p.x, onTop(k, p.x, p.y, k.restsAt(id)) + (this.riseUnder(id) ?? 0) + (v.owned ? 0.25 + Math.sin(t * 2.5 + id) * 0.05 : 0.04 + Math.abs(Math.sin(t * 2 + id)) * 0.04), p.y);
        v.root.rotation.y = t * 0.8 + id;
        continue;
      }
      if (v.kind !== 'figure') {
        // An entity (a structure too) stands on the ground under its middle; its cellar under it (T52b); a thing in a cellar on its floor (T417).
        v.root.position.set(p.x, onTop(k, p.x, p.y, k.restsAt(id)) + (this.rises.get(id)?.dy ?? this.riseUnder(id) ?? 0), p.y);
        // Where it faces, at every frame (T439): a vehicle turns, and what lies on its deck with it.
        const yaw = k.ecs.get(id, 'form')?.yaw;
        if (Number.isFinite(yaw)) v.root.rotation.y = yaw;
        // A wreck (T444) leans on its side as it goes down, and lies so: only drawing.
        const wreck: WreckComp | undefined = k.ecs.get(id, 'wreck');
        if (wreck) v.root.rotation.z = WRECK_LIST * sunkShare(wreck);
        // What the wind carries rolls on the way it goes (T551): only drawing, from where the kernel (or the server) moved it.
        const drift = Number(k.ecs.get(id, 'body')?.drift);
        if (drift > 0) rollOn(v, dx, dy, Number(k.ecs.get(id, 'body')?.r) || 0.35, Number.isFinite(yaw) ? yaw : 0, dt);
        // A vehicle on the water rolls with the swell and leaves its wake (T451): rendering only.
        if (k.ecs.has(id, 'vehicle')) {
          // A train in its gallery (T851) is not seen from over its vault: from the street, nor from the sewer under it.
          v.unseen = feet !== undefined && k.outOfSight(id, feet);
          hulls.add(id);
          this.sea.hull(id, p.x, p.y, Number.isFinite(yaw) ? yaw : 0, v.root, v.body, dt, t, waterTop);
        }
        const cut = id === inside;
        // The leaves of a complex's doors (T726), before the cut: a new mesh takes the material of its body.
        this.leavesOf(id, v, cut);
        if (v.cut !== cut) {
          v.cut = cut;
          v.root.traverse((o) => {
            if (!(o instanceof THREE.Mesh)) return;
            o.userData.mat ??= o.material;
            o.material = cut ? MAT.cut : o.userData.mat;
          });
        }
        continue;
      }
      // In a cut (T851) who stands under its height is whole, as the wanderer is: it takes what is over the head, not the heads of who is there.
      const whole = cutAt !== undefined && (Number.isFinite(p.z) ? p.z : k.groundAt(p.x, p.y)) < cutAt - 0.5;
      if (!!v.whole !== whole) {
        v.whole = whole;
        v.root.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          const own = Array.isArray(o.material) ? o.material[0] : o.material;
          if (own === (whole ? MAT.world : MAT.corona)) o.material = modelMaterials(o.geometry, whole ? MAT.corona : MAT.world);
        });
      }
      // People stand on what is under them: the ground, a house's floor, a step, the floor above (T53b); another wanderer in the water swims (T438);
      // who is carried (T511) is where what carries them holds them, on a saddle, in the air, and does not walk.
      const held = Number.isFinite(p.z) && k.ecs.has(id, 'carrier');
      const swims = !held && k.swimsAt(p.x, p.y, p.z);
      // Seated, lying, at the controls (T832): the skeleton says how, over the floor of their feet.
      const how = k.postureOf(id), ridden = this.riseUnder(id);
      if (how.kind !== 'stand') {
        const floor = onTop(k, p.x, p.y, held ? p.z : k.floorAt(p.x, p.y, p.z)) + (ridden ?? 0);
        v.root.userData.climbed = floor;
        v.deck = undefined;
        const fc: FormComp | undefined = k.ecs.get(id, 'form');
        const f = v.owned || !fc ? undefined : k.forms.ready(fc.model, fc.seed, fc.tint, fc.stratum);
        drawPosture(v, how, p.x, floor, p.y, statureFor(f, v.limbs), k.npc.speciesOf(k.ecs.get(id, 'module')?.id ?? '') === 'animal', dt);
        // Hands on the controls, or under a blanket, hold nothing.
        hold(k, v, how.kind === 'lie' || how.kind === 'drive' ? undefined : heldBy(k, id), v.whole ? MAT.corona : MAT.world, t, (o) => (o.userData.entity = id), heldSeedOf(k, id));
        continue;
      }
      v.root.rotation.set(0, v.yaw, 0);
      // Under the water (T481) another wanderer is as deep as the server says, under the swell.
      const under = swims ? k.diveDepthOf(id) : 0;
      const stands = held ? onTop(k, p.x, p.y, p.z) : swims ? swimFloor(k, p.x, p.y) - under + (under > 0 ? 0 : seaLift(waterTop, p.x, p.y, t)) : onTop(k, p.x, p.y, k.floorAt(p.x, p.y, p.z));
      v.root.position.set(p.x, ridden === undefined ? climb(v.root, stands, dt) : (v.root.userData.climbed = stands + ridden), p.y);
      // Another wanderer on a vehicle's deck (T442): the legs walk with what they walk on it, not with where the deck takes them.
      const deck = k.deckAt(p.x, p.y, p.z);
      const pose = deck !== undefined ? k.vehiclePose(deck) : undefined;
      let wx = dx, wy = dy, step = moved;
      if (pose) {
        const [lx, ly] = onDeck(pose, p.x, p.y);
        const was = v.deck?.id === deck ? v.deck : undefined;
        [wx, wy] = was ? toWorld(lx - was.lx, ly - was.ly, pose.heading) : [0, 0];
        step = Math.hypot(wx, wy);
        v.deck = { id: deck!, lx, ly };
      } else v.deck = undefined;
      if (step > 0.0005 && step < 2) {
        turnTowards(v, Math.atan2(wx, wy), dt);
        if (!held) v.phase += step * 7;
      }
      if (swims) swimLimbs(v, step > 0.0005 && step < 2, dt, t);
      else animateLimbs(v, !held && step > 0.0005 && step < 2, dt, t);
      drawStanding(v, dt);
      // Who swims at the surface stirs the ripples (T485); under it, not.
      if (swims && !(under > 0)) this.sea.ripples?.swimmer(id, p.x, p.y, t, dt);
      // What they hold, in hand (T288): another wanderer's as the server says, an individual's if it has one.
      hold(k, v, heldBy(k, id), v.whole ? MAT.corona : MAT.world, t, (o) => (o.userData.entity = id), heldSeedOf(k, id));
    }
    for (const id of [...this.views.keys()]) if (!seen.has(id)) this.remove(id);
    this.sea.update(t, hulls, waterTop);
  }

  /**
   * The leaves of a complex's doors on its body (T726, leaves.ts): made again only when a door turns (`Kernel.doorsNow`), the old mesh let
   * go; cut as the body is.
   */
  private leavesOf(id: Id, v: EntityView, cut: boolean): void {
    const k = this.k;
    // Only a complex has doors of its own (its form's model says so): nothing asked of the others at every frame.
    const doors = v.owned || (!v.leaves && !isComplexModel(k.ecs.get(id, 'form')?.model)) ? undefined : k.doorsNow(id);
    if (v.leaves?.sig === doors?.sig) return;
    if (v.leaves?.mesh) {
      v.leaves.mesh.removeFromParent();
      v.leaves.mesh.geometry.dispose();
    }
    v.leaves = undefined;
    const fc: FormComp | undefined = k.ecs.get(id, 'form');
    const f = doors && fc ? k.forms.ready(fc.model, fc.seed, fc.tint, fc.stratum) : undefined;
    if (!doors || !f) return;
    const m = leavesMesh(f, (n) => doors.open[n]);
    let mesh: THREE.Mesh | undefined;
    if (m) {
      const geo = geometry(m);
      const mat = modelMaterials(geo, MAT.world);
      mesh = casts(new THREE.Mesh(geo, cut ? MAT.cut : mat), true);
      mesh.userData.mat = mat;
      mesh.userData.entity = id;
      v.body.add(mesh);
    }
    v.leaves = { sig: doors.sig, ...(mesh ? { mesh } : {}) };
  }

  private remove(id: Id): void {
    const v = this.views.get(id);
    if (!v) return;
    if (v.leaves?.mesh) v.leaves.mesh.geometry.dispose();
    v.root.removeFromParent();
    // Models share their geometry among instances (models.ts keeps it); stand-ins own theirs, but not what they hold (T288).
    if (v.owned)
      v.root.traverse((o) => {
        if (o instanceof THREE.Mesh && !isSharedGeometry(o.geometry)) o.geometry.dispose();
      });
    this.views.delete(id);
  }

  clear(): void {
    for (const id of [...this.views.keys()]) this.remove(id);
  }
}

/** The wanderer, in real space, facing where it walks: its model, or a stand-in until the model is ready. */
export class Wanderer {
  view: { root: THREE.Group; body: THREE.Object3D; limbs: Limb[]; yaw: number; phase: number; holding?: Holding; posing?: Posable['posing']; drawn?: Posable['drawn'] };
  private last = { x: 0, y: 0 };
  private sig = '';
  /** How high above its floor a jump carries it (T56b): the camera does not follow it up. */
  lift = 0;
  /** How far under its floor the body has sunk swimming (T438): the camera does not follow it down either. */
  sunk = 0;
  /** How high over the ground a voyage carries it (T449): the camera follows it up. */
  aloft = 0;
  /** What stirs the ripples' field this frame (T485): the wanderer swimming at the surface. */
  ripples?: RippleSources;
  /** The shadow on the floor under a jump. */
  private shadow: THREE.Mesh;
  constructor(private scene: THREE.Object3D) {
    this.view = this.make();
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.visible = false;
    this.shadow.userData.player = true;
    scene.add(this.shadow);
  }

  private make(k?: Kernel, dressed?: ModelGeo): Wanderer['view'] {
    const fc: FormComp | undefined = k?.ecs.get(k.wandererEntity, 'form');
    const f = k && fc && k.forms.ready(fc.model, fc.seed, fc.tint);
    // The wanderer is never clipped: beyond the circle is where it goes when it leaves the simulation. What it wears is on it (T290).
    const m = (f && modelObject(k, f, fc, MAT.corona, undefined, dressed)) ?? figureStandIn('#4a6680', 1.15, '#e8c39a', MAT.corona);
    m.root.traverse((o) => (o.userData.player = true));
    this.scene.add(m.root);
    return { root: m.root, body: m.body, limbs: m.limbs, yaw: this.view?.yaw ?? 0, phase: 0 };
  }

  /** On a vehicle, how far that is drawn from where the kernel has it (T839, `Entities.riseUnder`): who is on it, and the camera, go up and down with it. */
  rise?: number;

  /** The height of what is under the feet, as it is reached: with the vehicle one is on, else a step at a time (`climb`). */
  private rising(y: number, dt: number): number {
    return this.rise === undefined ? climb(this.view.root, y, dt) : (this.view.root.userData.climbed = y + this.rise);
  }

  hideShadow(): void {
    this.shadow.visible = false;
  }

  update(k: Kernel, dt: number, t: number): void {
    const fc: FormComp | undefined = k.ecs.get(k.wandererEntity, 'form');
    const f = fc && k.forms.ready(fc.model, fc.seed, fc.tint);
    const dressed = f && geoOf(f) ? dressedFor(k, f, fc, wornBy(k, k.wandererEntity)) : undefined;
    const sig = f && geoOf(f) ? `${f.key}|${dressed?.key ?? ''}` : 'stand-in';
    if (sig !== this.sig) {
      this.sig = sig;
      this.scene.remove(this.view.root);
      this.view = this.make(k, dressed?.geo);
    }
    const p = k.wandererPos();
    const dx = p.x - this.last.x, dy = p.y - this.last.y;
    const moved = Math.hypot(dx, dy);
    this.last = { x: p.x, y: p.y };
    const pcf = k.wandererCarpet();
    // In the water (T438) the body sinks to the chest; the camera does not follow it down (`lift`). Carried (T511): where what carries them
    // holds them, on a saddle or in the air; they do not walk.
    const held = k.zone === 'sim' && Number.isFinite(p.z) && k.ecs.has(k.wandererEntity, 'carrier');
    // Seated, lying, at the controls (T832): the camera stays on the floor of their feet, whatever the body rests on.
    const how = k.zone === 'sim' ? k.postureOf(k.wandererEntity) : undefined;
    if (how && how.kind !== 'stand') {
      const floor = this.rising(onTop(k, pcf.x, pcf.y, held ? p.z! : k.floorAt(pcf.x, pcf.y, p.z)), dt);
      this.lift = drawPosture(this.view, how, p.x, floor + this.aloft, p.y, statureFor(f && geoOf(f) ? f : undefined, this.view.limbs), false, dt);
      this.sunk += -this.sunk * Math.min(1, dt * 14);
      this.shadow.visible = false;
      this.view.root.userData.deck = undefined;
      hold(k, this.view, how.kind === 'lie' || how.kind === 'drive' ? undefined : heldBy(k, k.wandererEntity), MAT.corona, t, (o) => (o.userData.player = true), heldSeedOf(k, k.wandererEntity));
      return;
    }
    this.view.root.rotation.set(0, this.view.yaw, 0);
    const swims = !held && k.zone === 'sim' && k.swimming();
    // Under the water (T481) the body goes down to the bed, under the swell; the camera follows it down (`sunk` is only the chest's).
    const under = swims ? (k.diving()?.depth ?? 0) : 0;
    // A swimmer rides the swell (T451); the camera does not (`sunk` takes it back).
    const ride = swims && !(under > 0) ? seaLift(waterTopOf(k, WATER_Y), pcf.x, pcf.y, t) : 0;
    const floor = this.rising(k.zone === 'sim' ? (held ? onTop(k, pcf.x, pcf.y, p.z!) : swims ? swimFloor(k, pcf.x, pcf.y) - under + ride : onTop(k, pcf.x, pcf.y, k.floorAt(pcf.x, pcf.y, p.z))) : 0, dt);
    // A jump (T56b): an arc over what it clears, and its shadow on what is under it, smaller the higher it goes.
    const jump = k.zone === 'sim' ? k.jumping() : undefined;
    // A climb (T477): the feet go up or down the face, whatever the ground under them; the camera does not follow them (`lift`).
    const scaling = k.zone === 'sim' ? k.climbing() : undefined;
    const y = scaling ? scaling.y : jump ? Math.max(floor, jump.y) : floor;
    this.lift = y - floor;
    const sink = swims ? Math.max(0, k.floorAt(pcf.x, pcf.y, p.z) - swimFloor(k, pcf.x, pcf.y) - ride) : 0;
    this.sunk += (sink - this.sunk) * Math.min(1, dt * 14);
    this.view.root.position.set(p.x, y + this.aloft, p.y);
    this.shadow.visible = !!jump;
    if (jump) {
      this.shadow.position.set(p.x, floor + 0.03, p.y);
      this.shadow.scale.setScalar(1 / (1 + this.lift * 0.6));
    }
    const facing = k.wandererComp()?.facing;
    const goal = facing === 'left' ? -Math.PI / 2 : facing === 'right' ? Math.PI / 2 : facing === 'up' ? Math.PI : 0;
    // The carpet pulls the wanderer back: what counts for the legs is the walking, not the real motion.
    const pc = k.wandererCarpet();
    // On a vehicle's deck (T439) what counts is the walking on it, not the deck's motion; at the helm one does not walk.
    const deck = k.zone === 'sim' ? k.aboard() : undefined;
    const dp = deck !== undefined ? k.ecs.get(deck, 'pos') : undefined;
    const yaw = deck !== undefined ? Number(k.ecs.get(deck, 'form')?.yaw) || 0 : 0;
    const on = dp ? { x: (pc.x - dp.x) * Math.cos(yaw) - (pc.y - dp.y) * Math.sin(yaw), y: (pc.x - dp.x) * Math.sin(yaw) + (pc.y - dp.y) * Math.cos(yaw) } : pc;
    const ud = this.view.root.userData;
    const was = ud.deck === deck ? { x: ud.cx ?? on.x, y: ud.cy ?? on.y } : on;
    const walking = !held && (deck !== undefined ? k.atHelm() === undefined && Math.hypot(on.x - was.x, on.y - was.y) > 0.0005 : moved > 0.0005 || Math.hypot(on.x - was.x, on.y - was.y) > 0.0005);
    ud.deck = deck;
    ud.cx = on.x;
    ud.cy = on.y;
    turnTowards(this.view, goal, dt);
    // On the face of a climb the limbs reach and pull, slower than a walk.
    if (scaling?.face) this.view.phase += dt * 5;
    else if (walking && !jump) this.view.phase += Math.max(moved, 0.05) * (swims ? 4 : 7);
    else if (swims) this.view.phase += dt * 1.5;
    if (swims) swimLimbs(this.view, walking, dt, t);
    else animateLimbs(this.view, !!scaling?.face || (walking && !jump), dt, t);
    drawStanding(this.view, dt);
    if (swims && !(under > 0)) this.ripples?.swimmer(k.wandererEntity, pcf.x, pcf.y, t, dt);
    // What it wields, in hand (T288), with the wanderer's material: never cut, as its body.
    hold(k, this.view, heldBy(k, k.wandererEntity), MAT.corona, t, (o) => (o.userData.player = true), heldSeedOf(k, k.wandererEntity));
  }
}

// ------------------------------------------------------------------------------------- runes

const RUNE_STYLE = {
  gen: { bg: 'rgba(46, 35, 6, 0.92)', edge: '#ffcf5c', fg: '#ffe7a3' },
  player: { bg: 'rgba(6, 42, 51, 0.92)', edge: '#3fd6f0', fg: '#b8f6ff' },
  broken: { bg: 'rgba(61, 7, 13, 0.92)', edge: '#ff4d5e', fg: '#ff9aa4' },
};
const FONT = '"Cascadia Mono", "JetBrains Mono", Consolas, "DejaVu Sans Mono", monospace';

/** A carved stone slab, glowing, with the rune's glyph and (for words) its token: a texture per look. */
function runeTexture(glyph: string, label: string | undefined, style: { bg: string; edge: string; fg: string }, color?: string): THREE.CanvasTexture {
  const N = 128;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = style.bg;
  ctx.beginPath();
  ctx.roundRect(6, 6, N - 12, N - 12, 22);
  ctx.fill();
  ctx.shadowColor = color ?? style.edge;
  ctx.shadowBlur = 12;
  ctx.strokeStyle = color ?? style.edge;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color ?? style.fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${glyph.length > 1 ? 52 : 70}px ${FONT}`;
  ctx.fillText(glyph, N / 2, label ? N * 0.43 : N * 0.53);
  if (label) {
    ctx.font = `${Math.max(14, Math.min(28, 200 / label.length))}px ${FONT}`;
    ctx.fillStyle = style.fg;
    ctx.fillText(label, N / 2, N * 0.8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export class Runes {
  private textures = new Map<string, THREE.Material>();
  private slabs = new Map<Id, { mesh: THREE.Mesh; key: string }>();
  private geo = new THREE.PlaneGeometry(0.86, 0.86).rotateX(-Math.PI / 2);
  constructor(
    private k: Kernel,
    private world: THREE.Group,
  ) {}

  private material(key: string, make: () => THREE.CanvasTexture): THREE.Material {
    let m = this.textures.get(key);
    if (!m) this.textures.set(key, (m = clipped(new THREE.MeshBasicMaterial({ map: make(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 'rune')));
    return m;
  }

  update(t: number): void {
    const k = this.k;
    const seen = new Set<Id>();
    const pulse = 0.78 + 0.22 * Math.sin(t * 3);
    for (const id of k.ecs.query('rune')) {
      seen.add(id);
      const r: RuneComp = k.ecs.get(id, 'rune');
      const line = k.lineOfRune(id);
      const magic = k.content.runes[r.token];
      const look = runeGlyph(r.token, magic);
      const styleKey = line?.error ? 'broken' : r.source;
      const key = `${r.token}|${styleKey}|${look.color ?? ''}`;
      let s = this.slabs.get(id);
      if (!s || s.key !== key) {
        if (s) this.world.remove(s.mesh);
        const mat = this.material(key, () => runeTexture(look.glyph, look.label, RUNE_STYLE[styleKey as 'gen'], line?.error ? undefined : look.color));
        const mesh = new THREE.Mesh(this.geo, mat);
        mesh.renderOrder = 2;
        mesh.userData.rune = id;
        this.world.add(mesh);
        this.slabs.set(id, (s = { mesh, key }));
      }
      const jitter = line?.error ? (Math.random() - 0.5) * 0.06 : 0;
      s.mesh.position.set(r.col + 0.5 + jitter, onTop(k, r.col, r.row, k.groundAt(r.col, r.row)) + 0.03, r.row + 0.5);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = pulse;
    }
    for (const [id, s] of [...this.slabs]) if (!seen.has(id)) {
      this.world.remove(s.mesh);
      this.slabs.delete(id);
    }
  }
}

/** Lamps, fires and spells light the night: the nearest few `luce` become point lights, which come up and go down little by little (T817, V-077). */
export class Lights {
  private pool: THREE.PointLight[] = [];
  readonly steady: SteadyLights;
  private readonly color = new THREE.Color();
  constructor(scene: THREE.Object3D, n = 8) {
    this.steady = new SteadyLights(n);
    for (let i = 0; i < n; i++) {
      const l = new THREE.PointLight(0xffb060, 0, 6, 1.6);
      scene.add(l);
      this.pool.push(l);
    }
  }

  /** `p`: where the camera looks (the wanderer, or the player the master follows), for the nearest lights. */
  update(k: Kernel, dt: number, night: number, offset: { ox: number; oy: number }, t: number, p = k.wandererPos()): void {
    const found: Array<{ x: number; y: number; z?: number; high?: number; r: number; color: unknown; d: number; id: number }> = [];
    for (const id of k.ecs.query('light')) {
      const l = k.ecs.get(id, 'light');
      if (!l?.lit) continue;
      const pos = id === k.wandererEntity ? k.wandererCarpet() : k.ecs.get(id, 'pos');
      if (!pos) continue;
      // How high it hangs over the floor its thing stands on (T834): a piece of a building says its floor, the rest stands on the ground.
      const high = Number(l.high);
      // What is under the ground (T851: a car in its gallery) gives light down there, never to the street over it.
      const floor = Number.isFinite(pos.z) && pos.z < k.groundAt(pos.x, pos.y) - 1 ? Number(pos.z) : undefined;
      const z = Number.isFinite(high) ? (Number(k.ecs.get(id, 'fitted')?.z ?? NaN) || (floor ?? k.groundAt(pos.x, pos.y))) + Math.max(0, Math.min(8, high)) : floor;
      found.push({ x: pos.x, y: pos.y, ...(z !== undefined ? { z, ...(Number.isFinite(high) ? { high } : {}) } : {}), r: Number(l.radius) || 4, color: l.color, d: Math.hypot(pos.x - offset.ox - p.x, pos.y - offset.oy - p.y), id });
    }
    found.sort((a, b) => a.d - b.d);
    const lamps = found.slice(0, this.pool.length).map(({ id, x, y, z, high, r, color }): Lamp => {
      this.color.set(typeof color === 'string' && color.startsWith('#') ? color : '#ffb060');
      return { id, x, y, ...(z !== undefined ? { z, high } : {}), reach: r, color: [this.color.r, this.color.g, this.color.b] };
    });
    this.steady.update(lamps, dt).forEach((s, i) => {
      const light = this.pool[i]!;
      if (!s) return void (light.intensity = 0);
      light.position.set(s.x - offset.ox, s.z ?? (k.zone === 'sim' ? k.groundAt(s.x, s.y) : 0) + HAND, s.y - offset.oy);
      light.distance = s.reach * 1.6;
      light.color.setRGB(...s.color);
      light.intensity = s.level * liftOf(s.high) * (0.6 + 3 * night) * (0.92 + 0.08 * Math.sin(t * 9 + s.id));
    });
  }
}
