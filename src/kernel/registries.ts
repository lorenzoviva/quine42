// What Lua reads of the registries of the world (T785, ADR-0422; primitive `O` of T183, docs/design/confine-kernel-universo.md § 5.9): the
// places written, the individuals, the ventures, also where nobody is. A module that works out of sight could already write there (its
// store, `on_return`); what it lacked was to know.
//
// Three things hold here, whatever a registry holds: only the fields the Contract names go out (`LUA_REGISTRY_FIELDS`, contract.ts), so a
// field added to an individual stays home until it is named there (as src/session/files.ts for the clients, rule 8f), and the memories, the
// sheets, the bonds and the words of the wanderers never do (rule 9); an answer is made of what is written and never of what is loaded, so
// the world does not change by who is looking (`loaded` alone says it); a registry read again and again is parsed once for each time it is
// written. Pure: the kernel gives the files and the places (`Kernel.placesSeen`, `peopleSeen`, `venturesSeen`), and counts who reads.

import { LUA_REGISTRY_FIELDS, type LuaRegistry } from './contract';
import { alive, chunkOf, lifeStage, readPeopleView, ventureProgress, type Individual, type Venture } from './npc/model';
import { PRECINCT_NET, sectionRings, type PrecinctBound, type PrecinctVoice } from './precinct';
import { SEED_SOCIETY, type SocietyData } from './societydata';
import type { FileMap } from './types';

/** A row of a registry as Lua gets it: the fields named in the Contract, those that are there. */
export type Seen<R extends LuaRegistry> = Partial<Record<keyof (typeof LUA_REGISTRY_FIELDS)[R], string | number | boolean>>;

const FIELDS = Object.fromEntries(Object.entries(LUA_REGISTRY_FIELDS).map(([r, fields]) => [r, Object.keys(fields)])) as Record<LuaRegistry, string[]>;

/** The fields of a row the Contract names, and no other; what is undefined is not there. */
export function named<R extends LuaRegistry>(registry: R, row: object): Seen<R> {
  const from = row as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const k of FIELDS[registry]) if (from[k] !== undefined && from[k] !== null) out[k] = from[k];
  return out as Seen<R>;
}

/** The key of a place as Lua says it (`"3,-2"`), or undefined when it is not one. */
export function placeKey(raw: unknown): string | undefined {
  const m = typeof raw === 'string' ? /^\s*(-?\d{1,9})\s*,\s*(-?\d{1,9})\s*$/.exec(raw) : null;
  // Through a number and back: `-0` and `007` are the places 0 and 7. (`+ 0`: the zero of a key has no sign.)
  return m ? `${Number(m[1]) + 0},${Number(m[2]) + 0}` : undefined;
}

// --- The individuals ------------------------------------------------------------------------------------

/**
 * The place an individual belongs to: where they were met, where a birth or a wedding brought them. Who the master declared and the world
 * still awaits (T376) has none yet: where they will be is the master's plan, as a region held (ADR-0201).
 */
const homeOf = (p: Individual): string | undefined => (p.origin || p.declared?.why ? chunkOf(p) : undefined);

/** An individual as Lua sees them. */
export const personRow = (p: Individual, society: SocietyData = SEED_SOCIETY): Seen<'people'> => named('people', { ...p, home: homeOf(p), stage: lifeStage(p, society), alive: alive(p) });

/** The individuals of `world/people.json` as Lua sees them: read once for each time the file is written. */
export class PeopleSeen {
  private read?: { text: string | undefined; society: SocietyData; all: Array<Seen<'people'>>; byName: Map<string, Seen<'people'>>; byHome: Map<string, Array<Seen<'people'>>> };

  private of(files: FileMap, society: SocietyData = SEED_SOCIETY) {
    const text = files['world/people.json'];
    if (this.read && this.read.text === text && this.read.society === society) return this.read;
    const rows = readPeopleView(files, society).people.map((p) => personRow(p, society));
    // The living first, each in the order of the registry: past the ceiling it is the dead who are left out.
    const all = [...rows.filter((p) => p.alive), ...rows.filter((p) => !p.alive)];
    const byName = new Map<string, Seen<'people'>>();
    const byHome = new Map<string, Array<Seen<'people'>>>();
    for (const p of all) {
      if (!byName.has(String(p.name))) byName.set(String(p.name), p);
      if (p.home === undefined) continue;
      const there = byHome.get(String(p.home));
      if (there) there.push(p);
      else byHome.set(String(p.home), [p]);
    }
    return (this.read = { text, society, all, byName, byHome });
  }

  /** The individuals of a place (its key), or of all the world. */
  list(files: FileMap, place?: string, society: SocietyData = SEED_SOCIETY): ReadonlyArray<Seen<'people'>> {
    const r = this.of(files, society);
    return place === undefined ? r.all : r.byHome.get(place) ?? [];
  }

  /** One individual by name. */
  get(files: FileMap, name: string, society: SocietyData = SEED_SOCIETY): Seen<'people'> | undefined {
    return this.of(files, society).byName.get(name);
  }
}

// --- The ventures ---------------------------------------------------------------------------------------

/** A venture as Lua sees it: the phase it is at, and how far along it is, the phases done and the share of the work of the one now. */
export function ventureRow(v: Venture): Seen<'ventures'> {
  const p = ventureProgress(v);
  const now = v.phases[p.fase];
  const share = now && now.work > 0 ? Math.min(1, Math.max(0, 1 - p.daLavorare / now.work)) : 0;
  const progress = p.finita || v.state === 'finished' ? 1 : Math.round(((p.fase + share) / Math.max(1, v.phases.length)) * 100) / 100;
  return named('ventures', { ...v, place: v.chunk, phase: v.state === 'finished' ? undefined : now?.name, progress, x: v.spot.x, y: v.spot.y });
}

// --- The precincts --------------------------------------------------------------------------------------

/**
 * A precinct as Lua sees it (T795, ADR-0454): where it was laid, and of its voice what a module may run on it: the net of its way where that is one
 * closed ring (the strip one walks in its middle), how wide, what runs there and how. What the voice is made of stays home.
 */
export function precinctRow(b: PrecinctBound, v: PrecinctVoice | undefined, S: number, name: string): Seen<'precincts'> {
  const rings = v?.premises?.ring && v.section ? sectionRings(v.section) : [];
  const way = rings.length ? rings.length - 1 : undefined;
  const s = way !== undefined ? v?.service : undefined;
  return named('precincts', { id: b.id, name, x: Math.floor((b.x + b.w / 2) * S), y: Math.floor((b.y + b.h / 2) * S), width: b.w, height: b.h, ...(way !== undefined ? { ring: `${PRECINCT_NET}${b.id}.${way}`, lane: rings[way].width } : {}), ...(s ? { runs: s.module, count: s.count, speed: s.speed, laps: s.laps } : {}) });
}

// --- The places -----------------------------------------------------------------------------------------

/** A place with a plan: where it is, its name, its environment (none: the open sea, the void). */
export interface WrittenPlace {
  cx: number;
  cy: number;
  name: string;
  environment?: string;
  /** How many things the modules have put in it to stay (T775): for the ceiling of the universe, never for Lua. */
  placed?: number;
}

/** A place written, from what its plan, its map or the graph says: without an environment where it has none. */
export const writtenPlace = (cx: number, cy: number, name: string | undefined, environment: string | undefined, placed?: number): WrittenPlace => ({ cx, cy, name: name ?? '', ...(environment ? { environment } : {}), ...(placed ? { placed } : {}) });

/**
 * The places of the world that are written, whether loaded or not: what the universe said when it was opened (its maps, or the keys of its
 * store) and every plan saved since. Kept for a world (`world`, the head of the keys of its plans): a Genesis makes another, with none. Until
 * the maps are read, in the first moments, the places are those of the graph of the last commit.
 */
export class WrittenPlaces {
  private world?: string;
  private listed?: Map<string, WrittenPlace>;
  private saved = new Map<string, WrittenPlace>();

  /** What is kept is of this world; of another, it goes. */
  private of(world: string): void {
    if (this.world === world) return;
    this.listed = this.world === undefined ? undefined : new Map();
    this.world = world;
    this.saved.clear();
  }

  /** What the universe has, read at its opening. */
  list(world: string, places: Iterable<WrittenPlace>): void {
    if (this.world !== undefined && this.world !== world) return;
    this.of(world);
    this.listed = new Map([...places].map((p) => [`${p.cx},${p.cy}`, p]));
  }

  /** A plan saved now: a new place, or one that has another name. */
  save(world: string, p: WrittenPlace): void {
    this.of(world);
    this.saved.set(`${p.cx},${p.cy}`, p);
  }

  /** How many things the modules have put in the places of the world to stay (T775), loaded or not. */
  placed(world: string): number {
    this.of(world);
    let n = 0;
    for (const [key, p] of this.listed ?? []) if (!this.saved.has(key)) n += p.placed ?? 0;
    for (const p of this.saved.values()) n += p.placed ?? 0;
    return n;
  }

  /** The place at a key, if it is written; `before` gives those of the graph while the maps are not read. */
  get(world: string, key: string, before: () => ReadonlyMap<string, WrittenPlace>): WrittenPlace | undefined {
    this.of(world);
    return this.saved.get(key) ?? (this.listed ?? before()).get(key);
  }
}
