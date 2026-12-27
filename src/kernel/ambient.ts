// The ambience the modules ask for (T774, ADR-0427; primitive `A` of T183, docs/design/confine-kernel-universo.md § 5.8): a colour over the
// light, a mist, a sky, what falls, the colour that settles on the ground, for a region of the atlas and for a while. Until now a winter was
// written tile by tile into the plans of the places, for ever (`plan.edits`); here it is what stands asked, each with its end and the module
// that asked it, and when it ends nothing is left to undo.
//
// Pure: what a module may ask (the closed lists and the ceilings are in contract.ts), what stands (`Ambience`, saved in `world/state.json →
// ambient`), what a place looks like of it (`AmbientLook`) and the view of the places around a wanderer that a client draws (`AmbientView`):
// the only thing of all this that leaves the server, never who asked nor until when (rule 8f). The kernel gives the regions, the hour and the
// modules (`Kernel.ambientAsked`, `ambientViewAt`, `ambientSeen`); the renderer draws (src/render/ambience.ts).

import { LUA_AMBIENT, LUA_LIMITS, LUA_PRECIPS, LUA_SKIES, type AmbientKey } from './contract';

const LIMITS = LUA_LIMITS.ambient;

export type AmbientSky = (typeof LUA_SKIES)[number];
export type AmbientPrecip = (typeof LUA_PRECIPS)[number];

/**
 * Where something asked holds: a region of the atlas by its id; the land between the regions, of a band of the world (0 where there are no
 * planets), where the atlas has none; neither, the whole world.
 */
export interface AmbientWhere {
  region?: string;
  land?: number;
}

/** What is asked of a key: its value, how strong, on which terrains. */
export interface AmbientValue {
  value: string | number;
  amount?: number;
  /** Only of `ground`: the codes of the terrains it settles on, in order; absent, all the land. */
  tiles?: string;
}

/** What stands asked of the ambience, as `world/state.json → ambient` keeps it: until when (seconds of the world) and by which module. */
export interface AmbientAsk extends AmbientWhere, AmbientValue {
  key: AmbientKey;
  until: number;
  by: string;
}

/** What a place looks like: what is not there is as the hour makes it. */
export interface AmbientLook {
  /** A colour (`#rrggbb`) and how strong. */
  tint?: [string, number];
  fog?: number;
  sky?: Exclude<AmbientSky, 'clear'>;
  precip?: [Exclude<AmbientPrecip, 'none'>, number];
  /** Colours, how strong, on which terrains (none: all the land): the first that has a terrain is the one it takes. */
  ground?: Array<[string, number, string?]>;
}

/** The ambience of the places around a wanderer: the looks, once each, and which one each place has (`"cx,cy"`); a place without one is not there. */
export interface AmbientView {
  looks: AmbientLook[];
  at: Record<string, number>;
}

/** How many times a second of the world the ambience is looked at: what a client hears of it at most (as the coarse wind). */
export const AMBIENT_HZ = 2;
/** The colours of the ground one place may have, at most: past them the ones before are not drawn. */
const MAX_GROUNDS = 8;
/** What a client believes of a view: so many looks and places at most. */
const MAX_LOOKS = 64;
const MAX_PLACES = 1024;

const COLOUR = /^#[0-9a-f]{6}$/i;
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
/** Two decimals are more than an eye tells, and a view that did not change says the same text. */
const round = (v: number): number => Math.round(v * 100) / 100;

export const isAmbientKey = (k: unknown): k is AmbientKey => typeof k === 'string' && Object.prototype.hasOwnProperty.call(LUA_AMBIENT, k);

/** The codes of terrains of a `ground`, once each and in order, or undefined when they are not codes. */
function codesOf(raw: unknown): string | undefined {
  if (typeof raw !== 'string' || raw.length > LIMITS.tiles.value * 4) return undefined;
  const codes = [...new Set(raw.replace(/\s/g, '').split(''))].sort();
  return codes.length && codes.length <= LIMITS.tiles.value ? codes.join('') : undefined;
}

/**
 * A value asked of a key, read without trusting it: what a module writes, what a file of the universe or the wire brings. A strength past its
 * most is its most; what is not a value of the key is refused with the reason, in the words of the fault.
 */
export function ambientValue(key: AmbientKey, value: unknown, amount?: unknown, tiles?: unknown): { ok: AmbientValue } | { why: string } {
  const strength = (LUA_AMBIENT as Record<string, { amount?: { unsaid: number; most: number } }>)[key]!.amount;
  let strong: number | undefined;
  if (strength) {
    if (amount !== undefined && amount !== null && !finite(amount)) return { why: `amount: un numero da 0 a ${strength.most}` };
    strong = round(clamp(finite(amount) ? amount : strength.unsaid, 0, strength.most));
  }
  switch (key) {
    case 'fog':
      return finite(value) ? { ok: { value: round(clamp(value, 0, 1)) } } : { why: '"fog": un numero da 0 a 1' };
    case 'sky':
      return (LUA_SKIES as readonly unknown[]).includes(value) ? { ok: { value: value as string } } : { why: `"sky": uno fra ${LUA_SKIES.join(', ')}` };
    case 'precip':
      return (LUA_PRECIPS as readonly unknown[]).includes(value) ? { ok: { value: value as string, amount: strong } } : { why: `"precip": uno fra ${LUA_PRECIPS.join(', ')}` };
    default: {
      if (typeof value !== 'string' || !COLOUR.test(value)) return { why: `"${key}": un colore "#rrggbb"` };
      const colour = value.toLowerCase();
      if (key === 'tint' || tiles === undefined || tiles === null) return { ok: { value: colour, amount: strong } };
      const codes = codesOf(tiles);
      return codes ? { ok: { value: colour, amount: strong, tiles: codes } } : { why: `tiles: i codici di al più ${LIMITS.tiles.value} terreni in un testo` };
    }
  }
}

const sameWhere = (a: AmbientWhere, b: AmbientWhere): boolean => a.region === b.region && a.land === b.land;
const ofTheWorld = (a: AmbientWhere): boolean => a.region === undefined && a.land === undefined;

/** Whether something asked holds at a place: `where` is the place's (its region, or the land between them). */
const holds = (a: AmbientWhere, where: AmbientWhere): boolean => ofTheWorld(a) || sameWhere(a, where);

/** What stands asked of the ambience of a world. */
export class Ambience {
  /** In the order they were asked: of two for the same key and the same land, the later one is seen. */
  private asks: AmbientAsk[] = [];
  /** How many times what stands changed: who made something of it makes it again. */
  version = 0;

  get size(): number {
    return this.asks.length;
  }

  /** Whether anything is still asked at an hour. */
  standing(now: number): boolean {
    return this.asks.some((a) => a.until > now);
  }

  /** Those past their end go, and those of a module the universe no longer has (`gone`). */
  prune(now: number, gone: (by: string) => boolean): void {
    const kept = this.asks.filter((a) => a.until > now && !gone(a.by));
    if (kept.length === this.asks.length) return;
    this.asks = kept;
    this.version++;
  }

  /** Something asked stands, in the place of what the same module had asked of the same key there: true, or why there is no room. */
  put(ask: AmbientAsk): true | string {
    const others = this.asks.filter((a) => !this.same(a, ask));
    if (others.filter((a) => a.by === ask.by).length >= LIMITS.module.value) return `al più ${LIMITS.module.value} richieste d'atmosfera in piedi per un modulo: togline una con nil`;
    if (others.length >= LIMITS.entries.value) return `al più ${LIMITS.entries.value} richieste d'atmosfera in piedi nel mondo`;
    this.asks = [...others, ask];
    this.version++;
    return true;
  }

  /** What a module asked of a key there goes: the one of these terrains, or all of them without `tiles`. */
  take(ask: Pick<AmbientAsk, 'key' | 'by' | 'region' | 'land' | 'tiles'>): void {
    const kept = this.asks.filter((a) => !(a.by === ask.by && a.key === ask.key && sameWhere(a, ask) && (ask.tiles === undefined || a.tiles === ask.tiles)));
    if (kept.length === this.asks.length) return;
    this.asks = kept;
    this.version++;
  }

  /** Nothing stands any more: another world (a Genesis). */
  clear(): void {
    if (this.asks.length) this.version++;
    this.asks = [];
  }

  private same(a: AmbientAsk, b: AmbientAsk): boolean {
    return a.by === b.by && a.key === b.key && a.tiles === b.tiles && sameWhere(a, b);
  }

  /** What the save keeps: plain data, each with its end and its module. */
  toSave(): AmbientAsk[] {
    return this.asks.map((a) => ({ ...a, until: Math.round(a.until) }));
  }

  /**
   * What a save says, read without trusting it (a master may write the file by hand): what is not a request within the ceilings is not there,
   * and none ends later than one asked now would. `day`: the seconds of a day of the world.
   */
  read(raw: unknown, now: number, day: number): void {
    this.asks = [];
    this.version++;
    if (!Array.isArray(raw)) return;
    for (const r of raw.slice(-LIMITS.entries.value * 4)) {
      if (!r || typeof r !== 'object') continue;
      const { key, value, amount, tiles, region, land, until, by } = r as Record<string, unknown>;
      if (!isAmbientKey(key) || typeof by !== 'string' || !by || by.length > 80 || !finite(until) || until <= now) continue;
      if (region !== undefined && (typeof region !== 'string' || !region || region.length > 120)) continue;
      if (land !== undefined && (region !== undefined || !Number.isInteger(land) || Math.abs(land as number) > 64)) continue;
      const v = ambientValue(key, value, amount, tiles);
      if ('why' in v) continue;
      this.put({ key, ...v.ok, ...(region !== undefined ? { region: region as string } : {}), ...(land !== undefined ? { land: land as number } : {}), until: Math.min(until, now + LIMITS.days.value * day), by });
    }
  }

  /**
   * What a place looks like (`where`: its region, or the land between them), of what `counts` now: for each key what is asked of its own land
   * before what is asked of the whole world, and the last asked first. Undefined when it looks as the hour makes it.
   */
  look(where: AmbientWhere, counts: (a: AmbientAsk) => boolean): AmbientLook | undefined {
    const here = this.asks.filter((a) => holds(a, where) && counts(a)).reverse();
    if (!here.length) return undefined;
    const order = [...here.filter((a) => !ofTheWorld(a)), ...here.filter(ofTheWorld)];
    const first = (key: AmbientKey): AmbientAsk | undefined => order.find((a) => a.key === key);
    const look: AmbientLook = {};
    const tint = first('tint');
    if (tint?.amount) look.tint = [String(tint.value), tint.amount];
    const fog = first('fog');
    if (fog?.value) look.fog = Number(fog.value);
    const sky = first('sky');
    if (sky && sky.value !== 'clear') look.sky = sky.value as AmbientLook['sky'];
    const precip = first('precip');
    if (precip?.amount && precip.value !== 'none') look.precip = [precip.value as Exclude<AmbientPrecip, 'none'>, precip.amount];
    const ground: NonNullable<AmbientLook['ground']> = [];
    for (const a of order) {
      if (a.key !== 'ground' || ground.length >= MAX_GROUNDS) continue;
      ground.push(a.tiles ? [String(a.value), a.amount ?? 0, a.tiles] : [String(a.value), a.amount ?? 0]);
      // Without its terrains it has them all: what comes after is under it.
      if (!a.tiles) break;
    }
    if (ground.some(([, amount]) => amount > 0)) look.ground = ground;
    return Object.keys(look).length ? look : undefined;
  }
}

/**
 * What the weather of a place is in a few plain words, for whoever is asked about it (T813): an individual of the world knows what the sky does
 * over them. English, the internal language: who answers says it in the words of the world. The colours of the light and of the ground are left
 * out, a module chooses them for reasons of its own. No look, or none of its weather, is a clear sky.
 */
export function weatherWords(look: AmbientLook | undefined): string {
  const out: string[] = [];
  if (look?.precip) {
    const [kind, amount] = look.precip;
    const how = amount < 0.35 ? 'light' : amount < 0.65 ? 'steady' : 'heavy';
    out.push(kind === 'dust' ? `${how} dust driven by the wind` : kind === 'ash' ? `${how} ash falling from the sky` : `${how} ${kind}`);
  }
  if (look?.sky) out.push(look.sky === 'storm' ? 'a stormy sky' : look.sky === 'overcast' ? 'an overcast sky' : 'a dusky sky');
  if (look?.fog) out.push(look.fog < 0.35 ? 'a light mist' : look.fog < 0.65 ? 'fog' : 'thick fog');
  return out.join(', ') || 'a clear sky, dry';
}

/** The view of some places from what each looks like: each look once. Undefined when all of them look as the hour makes them. */
export function ambientViewOf(places: Iterable<{ cx: number; cy: number }>, lookAt: (cx: number, cy: number) => AmbientLook | undefined): AmbientView | undefined {
  const looks: AmbientLook[] = [];
  const known = new Map<string, number>();
  const at: Record<string, number> = {};
  for (const { cx, cy } of places) {
    const look = lookAt(cx, cy);
    if (!look) continue;
    const key = JSON.stringify(look);
    let i = known.get(key);
    if (i === undefined) {
      known.set(key, (i = looks.length));
      looks.push(look);
    }
    at[`${cx},${cy}`] = i;
  }
  return looks.length ? { looks, at } : undefined;
}

/** A look read from the wire: only its fields, each checked as what a module asks. Undefined when nothing of it holds. */
function readLook(raw: unknown): AmbientLook | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const { tint, fog, sky, precip, ground } = raw as Record<string, unknown>;
  const look: AmbientLook = {};
  const pair = (key: AmbientKey, v: unknown): AmbientValue | undefined => {
    const r = Array.isArray(v) ? ambientValue(key, v[0], v[1], v[2]) : undefined;
    return r && 'ok' in r ? r.ok : undefined;
  };
  const t = pair('tint', tint);
  if (t?.amount) look.tint = [String(t.value), t.amount];
  const f = ambientValue('fog', fog);
  if ('ok' in f && f.ok.value) look.fog = Number(f.ok.value);
  const s = ambientValue('sky', sky);
  if ('ok' in s && s.ok.value !== 'clear') look.sky = s.ok.value as AmbientLook['sky'];
  const p = pair('precip', precip);
  if (p?.amount && p.value !== 'none') look.precip = [p.value as Exclude<AmbientPrecip, 'none'>, p.amount];
  if (Array.isArray(ground)) {
    const list = ground.slice(0, MAX_GROUNDS).flatMap((g): Array<[string, number, string?]> => {
      const v = pair('ground', g);
      return v ? [v.tiles ? [String(v.value), v.amount ?? 0, v.tiles] : [String(v.value), v.amount ?? 0]] : [];
    });
    if (list.length) look.ground = list;
  }
  return Object.keys(look).length ? look : undefined;
}

/** A view read from the wire without trusting it: looks within the lists and the strengths of the Contract, places that are places; else nothing. */
export function readAmbientView(raw: unknown): AmbientView | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const { looks, at } = raw as Record<string, unknown>;
  if (!Array.isArray(looks) || !looks.length || looks.length > MAX_LOOKS || !at || typeof at !== 'object' || Array.isArray(at)) return undefined;
  const read = looks.map(readLook);
  const places = Object.entries(at as Record<string, unknown>);
  if (places.length > MAX_PLACES) return undefined;
  const out: AmbientView = { looks: read.map((l) => l ?? {}), at: {} };
  for (const [key, i] of places) if (/^-?\d{1,9},-?\d{1,9}$/.test(key) && Number.isInteger(i) && read[i as number]) out.at[key] = i as number;
  return Object.keys(out.at).length ? out : undefined;
}

/** What a place looks like in a view, by its key; undefined where it looks as the hour makes it. */
export const lookIn = (view: AmbientView | undefined, key: string): AmbientLook | undefined => {
  const i = view && Object.prototype.hasOwnProperty.call(view.at, key) ? view.at[key]! : undefined;
  return i === undefined ? undefined : view!.looks[i];
};

/** The terrain as the colour of the ground reads it. */
export interface GroundTerrain {
  layer?: string;
  indoor?: boolean;
}

/**
 * The colour that settles on a terrain of a place, and how strong: the first of its look that names its code; one without codes takes all the
 * land, never the water, a wall or the floor of a room. Undefined where none does.
 */
export function groundOf(look: AmbientLook | undefined, code: string, terrain: GroundTerrain | undefined): [string, number] | undefined {
  for (const [colour, amount, tiles] of look?.ground ?? []) {
    if (tiles !== undefined ? !tiles.includes(code) : !terrain || terrain.layer === 'liquid' || terrain.layer === 'wall' || terrain.indoor) continue;
    return amount > 0 ? [colour, amount] : undefined;
  }
  return undefined;
}
