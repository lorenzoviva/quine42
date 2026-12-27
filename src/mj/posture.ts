// How a figure is when it does not just stand (T832, ADR-0451): the closed list of the postures and how the skeleton (rig.ts) makes each of
// them. Until then a figure walked, did the gesture of its work or lay like a plank tipped over: who asked to sit in a carriage stood on its
// roof, who drove stood through it. Every number comes from the voxels, as the grip of a thing does (hold.ts), so a figure sculpted tomorrow sits
// by the same rules:
//
// - what the postures need of a figure (`statureOf`): where its legs join the body (the hip), how thick they are, how tall it is, how far behind
//   its middle its back is. Legs that are declared, or guessed (the lowest quarter), fold at the hip; a robe that hides them does not fold: the
//   body sinks to where the hip would be, and the robe hangs before the seat;
// - the posture (`posed`): how high the figure is drawn over what it rests on, how each limb turns about its joint, and, lying, where its feet are
//   from the middle of the place. Seated the legs go forward and the thighs lie on the seat; astride they hang at the sides; at the controls the
//   hands go to them; lying one is on one's back, and in a bed shorter than the body the legs are under the blanket (and into the bed);
// - an animal crouches: its legs fold under it and its belly is on the ground, whether it sits or lies.
//
// What a figure wears is on the same limbs round the same joints (dressed.ts) and what it holds hangs from its arm (held.ts): both go with them.
// Frames are three.js's, in tiles, as in hold.ts: the origin at the centre of the figure's floor, y up, the figure looks toward +z.

import type { PaletteEntry, Part, Vec3 } from './engine';
import { colorTable, type VoxelGrid } from './mesh';
import { rig } from './rig';

/** The postures, a closed list: standing (and walking), seated, astride, at the controls of something, lying. */
export const POSTURES = ['stand', 'sit', 'straddle', 'drive', 'lie'] as const;
export type Posture = (typeof POSTURES)[number];
export const isPosture = (v: unknown): v is Posture => typeof v === 'string' && (POSTURES as readonly string[]).includes(v);

/** What the postures need of a figure, in tiles of its own frame. */
export interface Stature {
  /** The top of its head. */
  height: number;
  /** Where it folds: the joints of its legs, or for a robe where they would be. */
  hip: number;
  /** From the joint of a leg to the back of it: what a leg folded forward rests on. */
  under: number;
  /** Whether its legs fold at the hip; a robe that hides them does not, nor a figure without legs. */
  folds: boolean;
  /** How many legs it stands on: three and more, it is on all fours. */
  legs: number;
  /** The middle of its body, fore and aft: which of its legs are the fore ones. */
  middle: number;
  /** How far behind the line it stands on its back is: what lies on a bed. */
  back: number;
}

/** Without legs, or with legs shorter than this share of the height (the feet under a robe), a figure does not fold: it sinks. */
const SHORT_LEGS = 0.2;
/** Where the hip of a robe is, as a share of the height: as high as the legs `rig` guesses. */
const ROBE_HIP = 0.27;

/** The stature of the body most figures have (a person of 30 voxels at 20 a tile): for who has no model yet. */
export const PLAIN_STATURE: Stature = { height: 1.5, hip: 0.4, under: 0.1, folds: true, legs: 2, middle: 0, back: 0.25 };

/** What the postures need of a figure, read from its grid; undefined where it shows nothing. */
export function statureOf(g: VoxelGrid, palette: Record<string, PaletteEntry>, vpt: number): Stature | undefined {
  const s = 1 / vpt, XY = g.X * g.Y;
  const colors = colorTable(g.alphabet, palette);
  const limbs = rig({ ...g, log: [], epoch: 0 }, palette).limbs;
  const tail = new Set(limbs.filter((l) => l.part === 'tail').flatMap((l) => l.cells));
  let top = 0, first = g.Y, sum = 0, n = 0;
  for (let i = 0; i < g.cells.length; i++) {
    if (!colors[g.cells[i]] || tail.has(i)) continue;
    const y = Math.floor(i / g.X) % g.Y;
    top = Math.max(top, Math.floor(i / XY) + 1);
    first = Math.min(first, y);
    sum += y;
    n++;
  }
  if (!n) return undefined;
  const legs = limbs.filter((l) => l.part === 'leg');
  const joint = legs.length ? Math.max(...legs.map((l) => l.joint[2] + 0.5)) : 0;
  const fours = legs.length >= 3;
  const folds = legs.length > 0 && (fours || joint >= SHORT_LEGS * top);
  // The back of a leg: the farthest behind its joint it goes.
  let under = 0;
  if (folds) for (const l of legs) for (const c of l.cells) under = Math.max(under, l.joint[1] + 0.5 - (Math.floor(c / g.X) % g.Y));
  return {
    height: top * s,
    hip: (folds ? joint : ROBE_HIP * top) * s,
    under: under * s,
    folds,
    legs: legs.length,
    middle: (sum / n + 0.5 - g.Y / 2) * s,
    back: Math.max(0, g.Y / 2 - first) * s,
  };
}

/** The place a body rests on, as far as its posture minds. */
export interface Rest {
  /** How long the bed one lies on is (tiles); unsaid, the ground: as long as one needs. */
  long?: number;
  /** Whether one is on something (a seat, a saddle, a bed) or on the bare floor: who is at the controls with no seat stands at them. */
  seated?: boolean;
  /** It crouches: an animal, whatever legs it has. */
  crouch?: boolean;
}

/** A figure in a posture. */
export interface Posed {
  /** How high over what it rests on the ground of its model is drawn (tiles; under it when the legs fold). */
  lift: number;
  /**
   * Lying on its back: how far from the middle of the place its feet are, toward where it faces (its head is the other way); how large it is drawn (a bed is
   * made for the bodies of its world, and one much shorter than who lies in it takes them a little smaller); and, in a bed, how far from level it lies, the feet
   * lower, and how thin: the mattress gives, and the legs are under the blanket.
   */
  flat?: { along: number; scale: number; tilt: number; depth: number };
  /** How a limb turns about its joint: about the level axis across the body (negative, forward) and about the one along it. */
  turn(part: Part, joint: Vec3): [number, number];
}

/** The turns of the limbs (radians): forward is negative; `out`, away from the middle of the body. */
export const TURNS = {
  /** A leg forward on a seat, its knee a little lower than the hip. */
  seated: 1.48,
  /** The legs apart, seated and astride. */
  apart: 0.07,
  astride: { fore: 0.55, out: 0.48 },
  /** The arms: on the thighs, on a handlebar or the reins, on the controls (the hands toward each other), along who lies. */
  rest: 0.5,
  reins: 0.9,
  controls: 1.2,
  inward: 0.16,
  along: 0.09,
  /** The legs in a bed shorter than the body: folded under it, into the mattress. */
  tucked: 2.5,
} as const;

/** How deep in a bed one lies, how far from level, how thin: the blanket is over them, up to the chest. */
export const BED_SINK = 0.16;
const BED_TILT = 0.2;
const BED_DEPTH = 0.75;
/** Where the shoulders are, as a share of the height: there one touches the mattress. */
const SHOULDERS = 0.75;
/** The least one is drawn in a bed too short, as a share; and how far from the head of the bed one's head is (tiles). */
const BED_SCALE = 0.75;
const BED_HEAD = 0.05;
/** A bed at least this share of the height is long enough to stretch the legs. */
const BED_LONG = 0.95;

/** A figure in a posture, on a place. Standing (and walking) is nothing at all: whoever draws moves the limbs as they walk. */
export function posed(posture: Posture, s: Stature, rest: Rest = {}): Posed | undefined {
  const out = (joint: Vec3, a: number) => (joint[0] < 0 ? -a : a);
  if (posture === 'stand') return undefined;
  // At the controls with nothing to sit on (the helm of a ship): on one's feet, the hands on them.
  if (posture === 'drive' && !rest.seated) return { lift: 0, turn: (part, joint) => (part === 'arm' ? [-TURNS.controls, -out(joint, TURNS.inward)] : [0, 0]) };
  if (rest.crouch || s.legs >= 3) {
    // Asleep the fore legs too are under the body; awake they are before it.
    const fore = posture === 'lie' ? TURNS.seated : -TURNS.seated;
    return { lift: s.folds ? s.under - s.hip : 0, turn: (part, joint) => (part === 'leg' && s.folds ? [s.legs >= 3 && joint[2] > s.middle ? fore : -TURNS.seated, 0] : part === 'head' && posture === 'lie' ? [0.3, 0] : [0, 0]) };
  }
  if (posture === 'lie') {
    const bed = rest.long !== undefined && rest.long > 0 ? rest.long : undefined;
    const tucked = bed !== undefined && s.folds && bed < BED_LONG * s.height;
    const shown = tucked ? s.height - s.hip : s.height;
    const scale = bed !== undefined && shown > bed ? Math.max(BED_SCALE, bed / shown) : 1;
    const h = s.height * scale, tilt = bed !== undefined ? BED_TILT : 0, depth = bed !== undefined ? BED_DEPTH : 1;
    return {
      lift: s.back * scale * depth * Math.cos(tilt) - SHOULDERS * h * Math.sin(tilt) - (bed !== undefined ? BED_SINK : 0),
      flat: { along: bed !== undefined ? BED_HEAD - bed / 2 + h * Math.cos(tilt) : s.height / 2, scale, tilt, depth },
      turn: (part, joint) => (part === 'leg' && tucked ? [TURNS.tucked, 0] : part === 'arm' ? [0, out(joint, TURNS.along)] : [0, 0]),
    };
  }
  if (posture === 'straddle') {
    // The saddle is under the fork of the legs; a robe hangs over it.
    return {
      lift: -s.hip,
      turn: (part, joint) => (part === 'leg' && s.folds ? [-TURNS.astride.fore, out(joint, TURNS.astride.out)] : part === 'arm' ? [-TURNS.reins, -out(joint, TURNS.inward)] : [0, 0]),
    };
  }
  const arm = posture === 'drive' ? TURNS.controls : TURNS.rest;
  return {
    lift: (s.folds ? s.under : 0) - s.hip,
    turn: (part, joint) => (part === 'leg' && s.folds ? [-TURNS.seated, out(joint, TURNS.apart)] : part === 'arm' ? [-arm, posture === 'drive' ? -out(joint, TURNS.inward) : 0] : [0, 0]),
  };
}
