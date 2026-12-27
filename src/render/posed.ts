// A figure in its posture on screen (T832, ADR-0450): seated on a chair, astride of a bicycle, at the wheel, lying in a bed; an animal curled up. The kernel says how a
// body is and how high what it rests on is (`Kernel.postureOf`); the skeleton says how each limb turns and how high the figure is over it (`posed`, src/mj/posture.ts),
// from the voxels of its model; here that is given to the figure's objects, the same for the people, the animals, the other wanderers and this one. What it wears is on its
// limbs and what it holds on its arm: both go with them. Going down and getting up take a moment (`EASE`): the body goes from where it was drawn to where it is.
//
// Only drawing: where a body is, and that a seat is of one, is the kernel's.

import * as THREE from 'three';
import type { Form } from '../kernel/forms';
import type { BodyPosture } from '../kernel/posture';
import { PLAIN_STATURE, posed, statureOf, type Stature } from '../mj/posture';
import type { Part, Vec3 } from '../mj/engine';

/** How long going down and getting up take (seconds), and how far a body may have been drawn from where it is to go there and not leap (tiles). */
const EASE = 0.35;
const FAR = 3.5;

/** What a view needs to be posed: its objects, and what it was drawn as. */
export interface Posable {
  root: THREE.Group;
  body: THREE.Object3D;
  limbs: Array<{ pivot: THREE.Object3D; part: Part }>;
  yaw: number;
  /** The posture it is going to or is in, how long since, and what was left between how it was drawn and it then. */
  posing?: { key: string; t: number; size: number; off?: { p: THREE.Vector3; q: THREE.Quaternion } };
  /** How it was drawn last. */
  drawn?: { p: THREE.Vector3; q: THREE.Quaternion };
}

const UP = new THREE.Vector3(0, 1, 0);
const ACROSS = new THREE.Vector3(1, 0, 0);
const BACK = new THREE.Quaternion();
const NONE = new THREE.Quaternion();
const TURN = new THREE.Quaternion();
const LEFT = new THREE.Quaternion();

const statures = new WeakMap<object, Stature>();

/** The stature of a figure: read once of its form; of a stand-in, from its own legs. */
export function statureFor(f: Form | undefined, limbs: Posable['limbs']): Stature {
  const r = f?.result;
  if (r) {
    let s = statures.get(r);
    if (!s) statures.set(r, (s = statureOf(r.grid, r.palette, f.vpt) ?? PLAIN_STATURE));
    return s;
  }
  // The stand-in (`figureStandIn`): its legs reach the ground from their joints, nearly half as high as it is.
  const hip = limbs.find((l) => l.part === 'leg')?.pivot.position.y;
  return hip && hip > 0 ? { height: hip * 2.7, hip, under: hip * 0.17, folds: true, legs: 2, middle: 0, back: hip * 0.33 } : PLAIN_STATURE;
}

/** A stature drawn larger or smaller. */
const sized = (s: Stature, k: number): Stature => (k === 1 ? s : { ...s, height: s.height * k, hip: s.hip * k, under: s.under * k, middle: s.middle * k, back: s.back * k });

/**
 * A figure in its posture, over the floor of its feet drawn at (`x`, `y`, `z`): where it is, how it is turned, its limbs. `crouch`, an animal's. How high over that floor its
 * own ground is now (the camera does not follow it).
 */
export function drawPosture(v: Posable, how: BodyPosture, x: number, y: number, z: number, stature: Stature, crouch: boolean, dt: number): number {
  const key = `${how.kind}|${how.seated ? 1 : 0}|${how.up.toFixed(2)}`;
  // Its own size, which a short bed changes only while it lies in it.
  const size = v.posing?.size ?? v.root.scale.x;
  const s = sized(stature, size);
  const p = posed(how.kind, s, { ...(how.long ? { long: how.long } : {}), seated: how.seated, crouch });
  const yaw = how.yaw ?? v.yaw;
  v.yaw = yaw;
  const h = y + how.up + (p?.lift ?? 0);
  const along = p?.flat ? p.flat.along + (how.slide ?? 0) : 0;
  v.root.position.set(x + Math.sin(yaw) * along, h, z + Math.cos(yaw) * along);
  v.root.quaternion.setFromAxisAngle(UP, yaw);
  if (p?.flat) v.root.quaternion.multiply(BACK.setFromAxisAngle(ACROSS, p.flat.tilt - Math.PI / 2));
  const drawn = size * (p?.flat?.scale ?? 1);
  v.root.scale.set(drawn, drawn, drawn * (p?.flat?.depth ?? 1));
  const ease = Math.min(1, dt * 10);
  for (const l of v.limbs) {
    const j = l.pivot.position;
    const [rx, rz] = p?.turn(l.part, [j.x, j.y, j.z] as Vec3) ?? [0, 0];
    l.pivot.rotation.x = THREE.MathUtils.lerp(l.pivot.rotation.x, rx, ease);
    l.pivot.rotation.z = THREE.MathUtils.lerp(l.pivot.rotation.z, rz, ease);
  }
  v.body.position.y = 0;
  settle(v, key, size, dt);
  return h - y;
}

/** A figure that stands, once it was put where it stands (its root, turned by \`yaw\` alone): what is left of a posture goes in a moment. */
export function drawStanding(v: Posable, dt: number): void {
  if (v.posing) {
    v.root.scale.setScalar(v.posing.size);
    for (const l of v.limbs) l.pivot.rotation.z = THREE.MathUtils.lerp(l.pivot.rotation.z, 0, Math.min(1, dt * 12));
  }
  settle(v, 'stand', v.posing?.size ?? v.root.scale.x, dt);
}

/** From how it was drawn to how it is: what is between them when the posture changes goes little by little, along with whatever carries it. */
function settle(v: Posable, key: string, size: number, dt: number): void {
  const r = v.root;
  if (v.posing ? v.posing.key !== key : key !== 'stand') {
    const was = v.drawn;
    const off = was && was.p.distanceTo(r.position) < FAR ? { p: was.p.clone().sub(r.position), q: LEFT.copy(r.quaternion).invert().multiply(was.q).clone() } : undefined;
    v.posing = { key, t: 0, size, ...(off ? { off } : {}) };
  }
  const g = v.posing;
  if (g) {
    g.t += dt;
    const k = Math.min(1, g.t / EASE), left = 1 - k * k * (3 - 2 * k);
    if (g.off && left > 0) {
      r.position.addScaledVector(g.off.p, left);
      r.quaternion.multiply(TURN.copy(NONE).slerp(g.off.q, left));
    } else if (key === 'stand' && v.limbs.every((l) => Math.abs(l.pivot.rotation.z) < 0.01)) {
      for (const l of v.limbs) l.pivot.rotation.z = 0;
      v.posing = undefined;
    }
  }
  if (v.drawn) (v.drawn.p.copy(r.position), v.drawn.q.copy(r.quaternion));
  else v.drawn = { p: r.position.clone(), q: r.quaternion.clone() };
}
