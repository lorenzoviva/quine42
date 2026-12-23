// The climb (T477, ADR-0252: the row 4 of T459, R3, `docs/design/terreno-3d.md` § 3.5; D67 C1). A movement of the kernel as the jump is
// (ADR-0080): from a tile to one beside it across a cliff (more than a step, `STEP`, and at most three tiles, `CLIMB`), within the reach
// of the means the wanderer has, the largest of the `climb` of what they wear or hold (`bonus.climb`: a rope, a climbing pick) and of their
// states (`climb` of a state, which an effect gives for some seconds: «Altro…: mi arrampico»). The body goes to the foot of the face,
// up it (or down it) in a time that grows with the rise, and onto the top; meanwhile it does nothing else and the energy goes (the fatigue
// of the swim, ADR-0225); a blow or the energy at zero and it falls back to the foot. The people do not climb (ADR-0250: they go on the
// network). Pure: the kernel calls these with what it reads of the wanderer and the ground, and carries the body along the line they draw.

import { CLIMB, STEP } from './network';

/** The levels a means may give, at most: three tiles (`CLIMB`); a level is a quarter of a tile. */
export const CLIMB_LIMITS = [0, CLIMB] as const;

/** Seconds a level of the face takes, going up and coming down, under the earth's gravity: twelve levels up are about five seconds. */
export const CLIMB_UP_PACE = 0.42;
export const CLIMB_DOWN_PACE = 0.25;
/** Seconds to step to the foot of the face and from its top onto the ground beyond. */
export const CLIMB_STEP_OFF = 0.3;
/** The energy a level of the face costs, up and down (of 100): twelve levels up are twelve, a long swim's worth. */
export const CLIMB_UP_ENERGY = 1;
export const CLIMB_DOWN_ENERGY = 0.4;
/** Below this energy nobody starts a climb (`tired`). */
export const CLIMB_MIN_ENERGY = 1;
/** More than this share of what one carries without slowing down, and nobody climbs (`load`): the hands are needed. */
export const CLIMB_LOAD = 1;
/** How far from the face the body stands at its foot and on its top (tiles, beyond its own half-size). */
export const FACE_GAP = 0.02;
export const TOP_IN = 0.2;
/** The id of the climb in the menu of a tile (`t:_climb`), as `PUT_DOWN` is of putting down. */
export const CLIMB_ACTION = '_climb';

/** Why a climb is not made: no means within the rise, beyond any climb, busy (in the air, at a helm, on a deck), too loaded, too tired, no room. */
export type ClimbRefusal = 'means' | 'high' | 'busy' | 'load' | 'tired' | 'room';

/** What the world says of a climb: the menu's words, the refusals, the fall. */
export const CLIMB_WORDS = {
  up: 'Arrampicati',
  down: 'Calati giù',
  refusal: {
    means: 'Ti serve una corda o una piccozza per una parete così.',
    high: 'Troppo alto per arrampicarsi: servono dei gradini, una scala o un ponte.',
    busy: 'Non ora.',
    load: 'Hai le mani impegnate: posa qualcosa prima di arrampicarti.',
    tired: 'Sei troppo stanco per arrampicarti.',
    room: 'Lassù non c’è posto per te.',
  } satisfies Record<ClimbRefusal, string>,
  fell: 'Perdi la presa e scivoli giù.',
} as const;

/** A point of the carpet. */
export interface Point {
  x: number;
  y: number;
}

/** A climb under way, on the wanderer (the component `climb`): the foot, the face and the top in carpet space, the feet's heights, its clock. */
export interface ClimbComp {
  from: Point;
  /** At the face, on its low side: where the body goes up or down. */
  face: Point;
  to: Point;
  /** The feet at `from` and at `to` (tiles). */
  h0: number;
  h1: number;
  /** The levels of the face, up (> 0) or down (< 0). */
  rise: number;
  t: number;
  /** Seconds to the face, on it, and from it. */
  approach: number;
  climb: number;
  leave: number;
  /** The energy a second on the face costs. */
  cost: number;
  /** The health last seen: less is a blow, and the body falls. */
  health?: number;
}

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** A means's climb read without trusting it: whole levels within `CLIMB_LIMITS` (anything else, 0). */
export function climbLevels(v: unknown): number {
  return finite(v) && v > 0 ? Math.min(CLIMB_LIMITS[1], Math.floor(v)) : 0;
}

/**
 * How high a body climbs (levels): the largest `climb` of the bonuses of what it wears or holds and of its states (a state that has run
 * out is not passed), within `CLIMB`; 0 without a means.
 */
export function climbOf(bonuses: ReadonlyArray<Record<string, unknown> | undefined>, states: ReadonlyArray<Record<string, unknown> | undefined | null | false> = []): number {
  let best = 0;
  for (const b of bonuses) best = Math.max(best, climbLevels(b?.climb));
  for (const s of states) if (s && typeof s === 'object') best = Math.max(best, climbLevels(s.climb));
  return best;
}

/** Whether a rise between two tiles beside each other is one a body climbs (more than a step, at most `CLIMB`). */
export const climbable = (rise: number): boolean => finite(rise) && Math.abs(rise) > STEP && Math.abs(rise) <= CLIMB;

/** The seconds on the face of a rise (levels) under a gravity: slower where the body is heavier, never below half or above twice the earth's. */
export function faceSeconds(rise: number, gravity = 1): number {
  const g = finite(gravity) && gravity > 0 ? Math.max(0.5, Math.min(2, gravity)) : 1;
  return Math.abs(rise) * (rise > 0 ? CLIMB_UP_PACE : CLIMB_DOWN_PACE) * g;
}

/** The energy a whole face costs (levels, gravity), as the seconds do. */
export function faceEnergy(rise: number, gravity = 1): number {
  const g = finite(gravity) && gravity > 0 ? Math.max(0.5, Math.min(2, gravity)) : 1;
  return Math.abs(rise) * (rise > 0 ? CLIMB_UP_ENERGY : CLIMB_DOWN_ENERGY) * g;
}

/**
 * The line of a climb from the tile (col, row) the body stands on to the tile beside it (toCol, toRow), the body at `at` with half-size
 * `r`: the face is the edge between the two, `face` the point at its foot on the low side, `to` a point of the far tile `TOP_IN` beyond
 * the body's half-size from the edge, the other coordinate kept within the tile. Undefined if the two tiles are not beside each other.
 */
export function climbLine(at: Point, r: number, col: number, row: number, toCol: number, toRow: number, up: boolean): { face: Point; to: Point } | undefined {
  const ex = toCol - col, ey = toRow - row;
  if (Math.abs(ex) + Math.abs(ey) !== 1 || ![at.x, at.y, r].every(finite)) return undefined;
  const half = Math.max(0.05, Math.min(0.45, r));
  const inTile = (v: number, lo: number) => Math.max(lo + half + FACE_GAP, Math.min(lo + 1 - half - FACE_GAP, v));
  // The edge between the two tiles, on the axis of the climb.
  const edge = ex > 0 ? toCol : ex < 0 ? col : ey > 0 ? toRow : row;
  const dir = ex || ey;
  // The low side is the near tile going up, the far one coming down; the top of the climb is always on the far tile.
  const low = up ? -dir : dir;
  const faceAt = edge + low * (half + FACE_GAP);
  const topAt = edge + dir * (half + TOP_IN);
  if (ex) {
    const y = inTile(at.y, toRow);
    return { face: { x: faceAt, y }, to: { x: topAt, y } };
  }
  const x = inTile(at.x, toCol);
  return { face: { x, y: faceAt }, to: { x, y: topAt } };
}

/** A climb as the kernel starts it: the line, the heights, the seconds of each part and the energy a second on the face (`fatigue` of it: a ladder's less, T610). */
export function startClimb(from: Point, line: { face: Point; to: Point }, h0: number, h1: number, rise: number, gravity = 1, health?: number, fatigue = 1): ClimbComp {
  const climb = Math.max(0.2, faceSeconds(rise, gravity));
  return {
    from: { ...from },
    face: { ...line.face },
    to: { ...line.to },
    h0,
    h1,
    rise,
    t: 0,
    approach: CLIMB_STEP_OFF,
    climb,
    leave: CLIMB_STEP_OFF,
    cost: (faceEnergy(rise, gravity) * (finite(fatigue) ? Math.max(0, Math.min(1, fatigue)) : 1)) / climb,
    ...(finite(health) ? { health } : {}),
  };
}

/** A climb read without trusting it (a component Lua or the wire may have broken): every number finite, every time positive. */
export function saneClimb(v: unknown): ClimbComp | undefined {
  const c = v as ClimbComp | undefined;
  if (!c || typeof c !== 'object') return undefined;
  const pts = [c.from, c.face, c.to];
  if (!pts.every((p) => p && finite(p.x) && finite(p.y))) return undefined;
  if (![c.h0, c.h1, c.rise, c.t, c.approach, c.climb, c.leave, c.cost].every(finite)) return undefined;
  if (c.approach < 0 || c.climb <= 0 || c.leave < 0 || c.t < 0 || c.cost < 0) return undefined;
  return c;
}

/** The seconds a climb takes in all. */
export const climbDuration = (c: ClimbComp): number => c.approach + c.climb + c.leave;

/** Whether the body is on the face now (not stepping to it nor off it): there the energy goes, there a fall begins. */
export const onFace = (c: ClimbComp): boolean => c.t >= c.approach && c.t < c.approach + c.climb;

/**
 * Where the body is at the climb's clock: to the foot of the face at the height it starts from, up or down the face, then onto the ground
 * beyond. `s` how far along (0-1), `z` the height of the feet (tiles), `x`, `y` in carpet space.
 */
export function climbPoint(c: ClimbComp): { x: number; y: number; z: number; s: number } {
  const lerp = (a: number, b: number, u: number) => a + (b - a) * Math.max(0, Math.min(1, u));
  const all = climbDuration(c);
  const s = all > 0 ? Math.max(0, Math.min(1, c.t / all)) : 1;
  if (c.t < c.approach) {
    const u = c.approach > 0 ? c.t / c.approach : 1;
    return { x: lerp(c.from.x, c.face.x, u), y: lerp(c.from.y, c.face.y, u), z: c.h0, s };
  }
  if (c.t < c.approach + c.climb) {
    const u = (c.t - c.approach) / c.climb;
    return { x: c.face.x, y: c.face.y, z: lerp(c.h0, c.h1, u), s };
  }
  const u = c.leave > 0 ? (c.t - c.approach - c.climb) / c.leave : 1;
  return { x: lerp(c.face.x, c.to.x, u), y: lerp(c.face.y, c.to.y, u), z: c.h1, s };
}

/** Where a body that falls off a climb ends: the foot of the face, on the low side (where it started going up, where it was going down). */
export const fallPoint = (c: ClimbComp): { x: number; y: number; z: number } => (c.rise > 0 ? { ...c.from, z: c.h0 } : { ...c.to, z: c.h1 });

// --- The rung ladder (T610, ADR-0305) ---------------------------------------------------------------------------------------------
// A thing of the world leaned on a face of the terrain, from the tile at its foot to the tile above: a means of the place, which gives the
// reach of the climb to whoever uses it there, up and down, without a means of their own and with less fatigue. The kernel leans it (`seat`):
// at its foot, `LADDER_GAP` from the edge, turned toward the face (a quarter turn in its form's `yaw`); where no face is near, there is none.

/** What a ladder costs of the energy a face costs with a rope: half (the rungs hold the body). */
export const LADDER_FATIGUE = 0.5;
/** How far from the edge of the face the ladder's middle stands, on the tile at its foot (tiles). */
export const LADDER_GAP = 0.1;
/** How far from the point it is put at a ladder is leaned (tiles, to the middle of the edge of a face). */
export const LADDER_SEAT = 1.6;
/** The tiles a ladder's model is high: the face it leans on, at most `CLIMB` (three tiles). */
export const LADDER_TILES = 3;

/** What the world says of a ladder: the menu's words. */
export const LADDER_WORDS = { up: 'Sali la scala', down: 'Scendi la scala' } as const;

// --- The manhole (T612, ADR-0314) --------------------------------------------------------------------------------------------------
// The rung ladder brought onto the voxels of a form: a manhole of a complex's sewer has the rungs of its brick under an iron cover in the
// street; the kernel reads its climb from the form (`ComplexInfo.under.manholes`: the face of the rungs, the walkway at its foot, the street at
// its top) and offers it as a means of the place, as a ladder, from the street over the cover and from the walkway at its foot. The climb
// opens the cover and closes it behind (the menu says so): a body goes down through it, never falls in.

/** What the world says of a manhole: the menu's words (the climb opens the cover). */
export const MANHOLE_WORDS = { up: 'Sali la scala e apri il tombino', down: 'Apri il tombino e scendi' } as const;
/** What the menu says of the shaft of a delve (T736, ADR-0406): its rungs from the floor of its foot to the floor over it. */
export const SHAFT_WORDS = { up: 'Risali dal pozzo con la scala a pioli', down: 'Scendi nel pozzo con la scala a pioli' } as const;
/** How near the face of a manhole's rungs the body's middle must be for its climb (tiles): on the cover or beside it, at its foot. */
export const MANHOLE_REACH = 1.2;
/** How near the height of a manhole's foot or top the feet must be (tiles): on the walkway, on the street. */
export const MANHOLE_LEVEL = 0.35;

/** A manhole's climb in the space of the carpet (T612): the face of its rungs, where a body steps off on the street and on the walkway, the heights. */
export interface ManholeLine {
  face: Point;
  out: Point;
  down: Point;
  foot: number;
  top: number;
}

/**
 * Which way a body at `at` with its feet at `z` climbs a manhole, if it may (T612): up from the walkway at its foot, down from the street over
 * it, within `MANHOLE_REACH` of the face and `MANHOLE_LEVEL` of the height; undefined otherwise.
 */
export function manholeWay(m: ManholeLine, at: Point, z: number): 'up' | 'down' | undefined {
  if (![at.x, at.y, z, m.face.x, m.face.y, m.foot, m.top].every(finite)) return undefined;
  if (Math.hypot(m.face.x - at.x, m.face.y - at.y) > MANHOLE_REACH) return undefined;
  if (Math.abs(z - m.foot) <= MANHOLE_LEVEL) return 'up';
  if (Math.abs(z - m.top) <= MANHOLE_LEVEL) return 'down';
  return undefined;
}

/** A ladder as the kernel reads it from its manifest: the levels it reaches, within `CLIMB`. */
export interface LadderSpec {
  reach: number;
}

/** The ladder of a manifest (`ladder: true` or `{ reach }`), read without trusting it: undefined if it is not one. */
export function ladderOf(m: { ladder?: unknown } | undefined): LadderSpec | undefined {
  const l = m?.ladder;
  if (l === true) return { reach: CLIMB };
  if (!l || typeof l !== 'object') return undefined;
  const r = (l as { reach?: unknown }).reach;
  if (r === undefined) return { reach: CLIMB };
  const reach = climbLevels(r);
  return reach > STEP ? { reach } : undefined;
}

/** Why a manifest's ladder is refused (the validator): its shape, and a ladder higher than any climb (`CLIMB`) or that a step walks. */
export function ladderErrors(l: unknown): string[] {
  if (l === true) return [];
  if (!l || typeof l !== 'object' || Array.isArray(l)) return ['ladder deve essere true o { "reach": livelli }'];
  const r = (l as { reach?: unknown }).reach;
  const extra = Object.keys(l).filter((k) => k !== 'reach');
  const out = extra.length ? [`ladder: campi sconosciuti (${extra.join(', ')})`] : [];
  if (r !== undefined && (typeof r !== 'number' || !Number.isInteger(r) || r <= STEP || r > CLIMB)) out.push(`ladder.reach deve essere un intero fra ${STEP + 1} e ${CLIMB} livelli: una scala più alta di tre caselle non si sale, una più bassa di un gradino non serve`);
  return out;
}

/** The yaw of a ladder leaned toward the face on the side (dx, dy) of its tile: the front of its model (large y) toward the face. */
export const ladderYaw = (dx: number, dy: number): number => Math.atan2(dx, dy);

/** The side of its tile a ladder leans on, from its yaw: a quarter turn, else none (a ladder the kernel did not lean). */
export function ladderSide(yaw: unknown): { dx: number; dy: number } | undefined {
  if (!finite(yaw)) return undefined;
  const q = yaw / (Math.PI / 2);
  if (Math.abs(q - Math.round(q)) > 1e-3) return undefined;
  const dx = Math.round(Math.sin(yaw)), dy = Math.round(Math.cos(yaw));
  return Math.abs(dx) + Math.abs(dy) === 1 ? { dx, dy } : undefined;
}

/** Where a ladder leaned on the side (dx, dy) of the tile (col, row) stands: by the middle of that edge, `LADDER_GAP` inside the tile. */
export const ladderPoint = (col: number, row: number, dx: number, dy: number): Point => ({ x: col + 0.5 + dx * (0.5 - LADDER_GAP), y: row + 0.5 + dy * (0.5 - LADDER_GAP) });

/** Whether a thing stands where a ladder leaned on that side of its tile stands (within a hair): else it is not leaned on anything. */
export function ladderSeated(p: Point, side: { dx: number; dy: number }): boolean {
  if (!finite(p?.x) || !finite(p?.y)) return false;
  const at = ladderPoint(Math.floor(p.x), Math.floor(p.y), side.dx, side.dy);
  return Math.abs(at.x - p.x) < 0.02 && Math.abs(at.y - p.y) < 0.02;
}

/** How high a ladder's model is drawn on a face of `rise` levels (a share of its `LADDER_TILES`): the face and a rung over the top. */
export const ladderScale = (rise: number): number => (finite(rise) ? Math.max(0.2, Math.min(1.1, (Math.abs(rise) / 4 + 0.2) / LADDER_TILES)) : 1);
