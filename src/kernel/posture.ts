// The bodies that do not just stand (T832, ADR-0450): the component `posture`, written only by the kernel on somebody, says how they are (seated,
// astride, at the controls, lying) and how high over the floor of their feet what they rest on is. Where they are is said by what carries them:
// a place of a thing is held as whatever is carried holds to who carries it (`carrier`, ADR-0298), marked `seat`, so that who sits does not
// walk, goes where the carriage goes, gets up from the menu, and is seen the same by the server and by every client. On the ground there is the
// posture alone, and it ends when they walk.
//
// Pure functions here: the component read without trusting it (it comes on the wire), the places of a thing where they are in the world
// (`WorldSeat`), who is in the way of whom, where one gets up, which way there is room to lie. The places of a model are read by seats.ts; the
// figure is posed by the skeleton (src/mj/posture.ts); the kernel decides (`Kernel.takePlace`, `Kernel.standUp`).

import { isPosture } from '../mj/posture';
import type { BodySeat, SeatPosture } from './seats';

/** The measures (tiles). */
export const POSTURE_LIMITS = {
  /** How far a place may be from who takes it. */
  reach: 2.2,
  /** How high a place may be over the floor one gets on it from (the upper bed of two), and how low under it (a thwart from a pier). */
  up: 1.6,
  down: 0.9,
  /** How far apart two bodies on their places are, at the least, in plan; bodies one over the other are not in the way of each other. */
  apart: 0.32,
  over: 0.3,
  /** How far before them the knees of who sits are. */
  knees: 0.25,
  /** How high over the feet a line between two places of a room goes: over the backs of the chairs, not over a wall. */
  sight: 1.1,
  /** A floor this near another is the same storey. */
  storey: 0.6,
  /** The ceilings of the component. */
  high: 4,
  long: 4,
} as const;

/** How a body is, when it does not just stand (the component `posture`). */
export interface PostureComp {
  kind: SeatPosture;
  /** How high over the floor of its feet (`pos.z`) what it rests on is (tiles): the seat of a chair, a mattress; 0 on the ground. */
  up: number;
  /** How long the bed it lies on is; without, as long as it needs. */
  long?: number;
  /** On the ground, where it faces (a heading of the world; lying, where its feet point); on a place, what carries it says it. */
  yaw?: number;
}

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const turn = (a: number) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

/** The component read without trusting it (rule 7, a client's from the wire): a posture of the list, numbers within the ceilings; undefined for who stands. */
export function sanePosture(raw: unknown): PostureComp | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  if (!isPosture(r.kind) || r.kind === 'stand') return undefined;
  return {
    kind: r.kind,
    up: finite(r.up) ? Math.min(POSTURE_LIMITS.high, Math.max(-1, r.up)) : 0,
    ...(finite(r.long) && r.long > 0 ? { long: Math.min(POSTURE_LIMITS.long, r.long) } : {}),
    ...(finite(r.yaw) ? { yaw: turn(r.yaw) } : {}),
  };
}

/** A place of a thing where it is in the world now. */
export interface WorldSeat {
  /** Which of the places of the thing it is, from 1. */
  n: number;
  posture: SeatPosture;
  /** Where the body rests (carpet space), how high (tiles), where one faces there (a heading of the world; lying, where the feet point). */
  x: number;
  y: number;
  z: number;
  yaw: number;
  long?: number;
  /** The same in the frame of the thing. */
  seat: BodySeat;
  /** Who is there, or in the way of it. */
  taken?: number;
}

/** What a body takes up on its place: its middle, its height, and which way it goes from there. */
export interface Room {
  posture: SeatPosture;
  x: number;
  y: number;
  z: number;
  yaw: number;
  long?: number;
}

/** The points of a body on its place: from the head to the feet of who lies, from the seat to the knees of who sits. */
function points(r: Room): Array<[number, number]> {
  const [a, b] = r.posture === 'lie' ? [-(r.long ?? 1.4) / 2 + 0.15, (r.long ?? 1.4) / 2 - 0.15] : [0, POSTURE_LIMITS.knees];
  const n = Math.max(1, Math.ceil((b - a) / 0.2)), dx = Math.sin(r.yaw), dy = Math.cos(r.yaw);
  return Array.from({ length: n + 1 }, (_, i) => [r.x + dx * (a + ((b - a) * i) / n), r.y + dy * (a + ((b - a) * i) / n)]);
}

/** Whether two bodies on their places would be in each other: the knees of two facing benches, who lies along the bench one would sit on. */
export function clash(a: Room, b: Room): boolean {
  if (Math.abs(a.z - b.z) >= POSTURE_LIMITS.over) return false;
  const q = points(b);
  return points(a).some(([x, y]) => q.some(([u, v]) => Math.hypot(x - u, y - v) < POSTURE_LIMITS.apart));
}

/** The turns one looks for room at, from where one faces: getting up from a seat, before it first, then beside it, then behind; out of a bed by its sides. */
const UP_FROM_SEAT = [[0, 0.6, -0.6], [1.2, -1.2, Math.PI / 2, -Math.PI / 2], [2.2, -2.2, Math.PI]] as const;
const UP_FROM_BED = [[Math.PI / 2, -Math.PI / 2, 1.2, -1.2, 1.9, -1.9], [0, 0.6, -0.6], [Math.PI, 2.5, -2.5]] as const;

/** Where one tries to stand getting up, as offsets from the place (tiles, the world's axes), the best first: `room` is how far the body reaches before the first. */
export function waysUp(r: Pick<Room, 'posture' | 'yaw' | 'long'>): Array<[number, number]> {
  const lying = r.posture === 'lie';
  const out: Array<[number, number]> = [];
  for (const turns of lying ? UP_FROM_BED : UP_FROM_SEAT)
    for (let d = 0.3; d <= 1.7 + 1e-9; d += 0.1) for (const a of turns) out.push([Math.sin(r.yaw + a) * d, Math.cos(r.yaw + a) * d]);
  return out;
}

/** How far from the middle of who lies on the ground the points are that must be free (tiles), both ways. */
const LIES = [0.35, 0.7] as const;

/**
 * Which way one turns to lie on the ground (T807, T832): the first of the eight turns, from their own, with nothing under all of the body, whose middle is
 * where they stood; with none, the one with the most room. Who slept at home by a wall had their head out in the street. Every client sees them the
 * same way, for the kernel says it.
 */
export function roomToLie(free: (x: number, y: number) => boolean, x: number, y: number, yaw: number): number {
  let best = yaw, most = -1;
  for (let i = 0; i < 8 && most < LIES.length * 2; i++) {
    const a = yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 4), dx = Math.sin(a), dy = Math.cos(a);
    let room = 0;
    for (const way of [1, -1]) for (const d of LIES) if (free(x + dx * d * way, y + dy * d * way)) room++;
      else break;
    if (room > most) (best = a), (most = room);
  }
  return best;
}

/** What the menu and the world say of the postures. */
export const POSTURE_WORDS = {
  sit: 'Siediti',
  lie: 'Sdraiati',
  stand: 'Alzati',
} as const;

/** Why a body does not take a posture: a word for Lua (`POSTURE_REASONS` of the Contract says what each means), a sentence for the wanderer. */
export const POSTURE_SAYS = {
  gone: 'Non c’è più.',
  none: 'Lì non ci si può mettere così.',
  taken: 'Non c’è un posto libero.',
  far: 'È troppo lontano: avvicinati.',
  blocked: 'Non c’è spazio per arrivarci.',
  moving: 'È in corsa: da qui non ci si arriva.',
  busy: 'Non adesso.',
} as const;
export type PostureRefusal = keyof typeof POSTURE_SAYS;

/**
 * Whether the words of an action of the world are the ones of the menu («Siediti sulla panca», «Sdraiati a riposare»): it is that posture too, and the
 * menu does not say it twice. A module written before the postures had its own.
 */
export function postureInLabel(label: unknown): 'sit' | 'lie' | undefined {
  const t = typeof label === 'string' ? label.trim().toLowerCase() : '';
  for (const k of ['sit', 'lie'] as const) {
    const w = POSTURE_WORDS[k].toLowerCase();
    if (t === w || t.startsWith(`${w} `)) return k;
  }
  return undefined;
}
