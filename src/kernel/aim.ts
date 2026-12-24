// Where a wanderer points (T783, ADR-0433): what `input.aim(id)` gives Lua. Their client says it as a vector from their body, in quarters of a
// tile, and nothing else of the cursor leaves it; the server cuts it to the reach of the Contract, and never believes it is a way that is open
// (`world.los` says). From the body and not in the world: who walks with a still hand says nothing new, and a lie moves nobody's aim but their own.
//
// Pure: no world, no page.

import { LUA_LIMITS } from './contract';

/** From the body, in tiles: east and south. */
export type Aim = readonly [number, number];

/** The grain of what is said: a quarter of a tile. */
const GRAIN = 4;
const REACH = LUA_LIMITS.input.reach.value;
const AHEAD = LUA_LIMITS.input.ahead.value;

/** An aim as it is kept, from anywhere (the page, the wire): two finite numbers, cut to the reach, in quarters of a tile; else none. */
export function readAim(raw: unknown): Aim | undefined {
  if (!Array.isArray(raw) || raw.length !== 2) return undefined;
  const [x, y] = raw as unknown[];
  if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return undefined;
  // The larger side first: a number near the end of what a number holds has no length.
  const side = Math.max(Math.abs(x), Math.abs(y));
  const sx = side > REACH ? (x / side) * REACH : x, sy = side > REACH ? (y / side) * REACH : y;
  const d = Math.hypot(sx, sy);
  const cut = d > REACH ? REACH / d : 1;
  // Toward the body, so that what is kept is never farther than the reach.
  const grain = (v: number) => (cut < 1 || side > REACH ? Math.trunc(v * cut * GRAIN) : Math.round(v * GRAIN)) / GRAIN || 0;
  return [grain(sx), grain(sy)];
}

const FACING: Readonly<Record<string, Aim>> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** What Lua reads: the point, and the way toward it one tile long. Without an aim, some tiles where the body faces; on the body itself, that way too. */
export function aimPoint(at: { x: number; y: number }, facing: string, aim?: Aim): { x: number; y: number; dx: number; dy: number } {
  const [fx, fy] = (Object.hasOwn(FACING, facing) ? FACING[facing] : undefined) ?? FACING.down;
  if (!aim) return { x: at.x + fx * AHEAD, y: at.y + fy * AHEAD, dx: fx, dy: fy };
  const d = Math.hypot(aim[0], aim[1]);
  return { x: at.x + aim[0], y: at.y + aim[1], dx: d ? aim[0] / d : fx, dy: d ? aim[1] / d : fy };
}

/** Whether a code reads where a wanderer points: its module says `aim`, so that their client tells the server (`Manifest.aim`). */
export const readsAim = (code: string): boolean => /\binput\s*\.\s*aim\b/.test(code);
