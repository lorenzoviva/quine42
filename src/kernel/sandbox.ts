// Host side of the Lua sandbox (wasmoon = Lua 5.4 compiled to WebAssembly).
// The kernel talks to Lua only through the table returned by prelude.lua.

import { LUA_REGISTRYINDEX, LuaEngine, LuaFactory, LuaMultiReturn, LuaType, LuaTypeExtension, type Decoration, type LuaGlobal, type LuaThread } from 'wasmoon';
import { keyNumber, lengthOf, numberField, numberKey } from './luatable';
import prelude from './prelude.lua?raw';

/**
 * Functions the kernel exposes to Lua. snake_case because Lua calls them by these names.
 * Return `undefined` (never `null`) for "nothing": wasmoon probes results for `.then`.
 */
export interface Host {
  query(names: string): string;
  get(id: number, name: string): unknown;
  /** Replaces a component (not on the player's core components). Returns success. */
  set(id: number, name: string, data: unknown): boolean;
  spawn(components: unknown): number | undefined;
  destroy(id: number): void;
  first(name: string): number | undefined;
  /** Whether an action is held: by the wanderer acting, or by the wanderer whose body is `id` (T263, ADR-0139). */
  held(action: string, id?: number): boolean;
  /** Whether an action was pressed (T783, ADR-0433): for one tick a press, by the wanderer acting or by the one whose body is `id`. */
  pressed(action: string, id?: number): boolean;
  /** Where a wanderer points (T783): `{x, y, dx, dy}`, a copy, or undefined for a body that is no wanderer's. What their client said, cut to its reach. */
  aim(id?: number): unknown;
  /** Every wanderer in this kernel: their body, who they are, where they are in the world (T263, ADR-0139). */
  wanderers(): unknown;
  /** The next point of the way from (x, y) to (tx, ty) on the tiles of the places loaded (T245b, ADR-0140), for a body of half-size r (T299), or undefined. */
  path(x: number, y: number, tx: number, ty: number, r?: number): { x: number; y: number } | undefined;
  /** An individual uses a thing as the wanderer does with «Usa» (T245c, ADR-0141): its `on_act`, with the individual as user. The text, or undefined. */
  act(user: number, target: number, action?: string): string | undefined;
  /** The next step of the venture an individual works at (T245d, ADR-0147): `{does, x, y, …}`, or undefined. */
  venture(id: number): unknown;
  /** Brings to the venture nearby what `id` carries (an individual's `load`, a wanderer's bag): how many were taken. */
  venture_bring(id: number, item?: string | null): number;
  /**
   * The registries of the world for Lua (T785, ADR-0422; registries.ts), read only and copies (`flat`), loaded or not: the places written within
   * r tiles of a point, the individuals of a place (its key, `cx,cy`; none: of the world), one by name, the ventures of a place. Only the fields
   * the Contract names (`LUA_REGISTRY_FIELDS`): never a memory, a sheet, a bond nor a word of a wanderer.
   */
  places(x: unknown, y: unknown, r: unknown): unknown;
  people(place?: unknown): unknown;
  person(name: unknown): unknown;
  ventures(place?: unknown): unknown;
  /** The precincts of the world (T795): where each is, the net of its ring, what runs on it. */
  precincts(): unknown;
  /** The vehicles of the world's library (T839): which, of which kind, how large, which one carries people along the main roads. */
  rides(): unknown;
  /** A line in the chronicle of an individual (T785), of the module running: true, or why the kernel does not write it. */
  chronicle(name: unknown, text: unknown): true | string;
  /** Answers a policy offer from `life:day`, `ventures:day`, `people:fork` or `people:dress` (T792, T791; ADR-0429, ADR-0431): true, or why refused. */
  choose(offer: unknown, choice: unknown, keyCount?: number): true | string;
  /** A draw of the universe for a text and two whole numbers (T785, `steadyDraw`): 0..1, the same whenever it is asked. */
  draw(key: string, a?: unknown, b?: unknown): number;
  /** A knob of the lobby (T785, `LUA_KNOBS`), 0..1; undefined for what is no knob. */
  knob(name: unknown): number | undefined;
  /** The centre of the nearest tile with this code within r of (x, y) (T245b), or undefined. */
  find_tile(code: string, x: number, y: number, r: number): { x: number; y: number } | undefined;
  /** What the module running keeps under a key in its lasting store (T245a, ADR-0138), or undefined. */
  store_get(key: string): unknown;
  /** Keeps a value in the store of the module running (nil takes it away); false when the key, the value or the caps say no. */
  store_set(key: string, value: unknown): boolean;
  /** z: the height of the feet (tiles, `pos.z`), the floor of a structure one is on (T53b). */
  free(x: number, y: number, r: number, z?: number): boolean;
  free_real(x: number, y: number, r: number, z?: number): boolean;
  /** Whether one point sees another (T783, ADR-0433; sight.ts), the feet at `z0` and `z1` there; false beyond the ceilings of the module running. */
  los(x0: unknown, y0: unknown, x1: unknown, y1: unknown, z0?: unknown, z1?: unknown): boolean;
  /** Where a line stops (T783): `{x, y, z, d, hit, id}`, a copy; undefined when what is asked is no line. */
  cast(x: unknown, y: unknown, dx: unknown, dy: unknown, max: unknown, tag?: unknown, z?: unknown): unknown;
  /** A sound of the library heard once around a point (T784, ADR-0439; cues.ts): true, or why not (`CUE_REASONS`). */
  sound(name: unknown, x: unknown, y: unknown): true | string;
  /** An effect of the closed list (`LUA_FLASHES`) seen for a moment at a point (T784): true, or why not. */
  flash(kind: unknown, x: unknown, y: unknown, color?: unknown, size?: unknown, seconds?: unknown, z?: unknown): true | string;
  tile(x: number, y: number): string;
  player_get(key: string): unknown;
  /** Returns an error message to raise in Lua, or undefined. */
  player_set(key: string, value: unknown): string | undefined;
  carpet(): unknown;
  /** The nature of the world (T437, ADR-0224): `{geography, sky, day, gravity, oxygen}`, a copy; Lua reads it, never writes it. */
  nature(): unknown;
  /** The hour of the world (T774, ADR-0427): `{day, phase, seconds, length}`, a copy; the day the kernel counts, the phase its people live by. */
  day(): unknown;
  /** The light of the hour (T774), 0..1: at a point (a planet's own day), or the world's without one. */
  daylight(x?: unknown, y?: unknown): number;
  /**
   * The atlas at a tile (T441, ADR-0229): `{name, description, island}`, the region of the place (the Cartographer's or the master's, never one
   * held) and the id of the island whose land, beach or shallows the tile is, a copy; undefined where there is neither.
   */
  region_at(x: number, y: number): unknown;
  /**
   * Whether a body breathes at a tile (T446, ADR-0238): the terrain, a vehicle's deck, the master's region, the environment, the body of the
   * void. True or false, also where the world does not count the breath; read only.
   */
  air_at(x: number, y: number): boolean;
  /**
   * The stratum under a tile at `depth` tiles below the ground (T479, ADR-0253): `{code, id, name, description, color}`, a fresh copy,
   * or undefined off the loaded places. Read only: Lua reads the strata (a well finding an aquifer, a mine finding an ore vein), never writes them.
   */
  stratum_at(x: number, y: number, depth?: number): unknown;
  /**
   * The hydrography at a tile (T702, ADR-0376): `{kind, level, frozen}` on a tile of a river (`river`), of a lake (`lake`), of a branch
   * of a delta (`delta`), of a spring (`spring`) or of the bed of a river that dried (`dry`), `level` the level of its water (a quarter
   * of a tile each), a fresh copy; undefined on any other tile and in a world without its hydrography. Read only: the waters are the kernel's.
   */
  hydro_at(x: number, y: number): unknown;
  /**
   * The cover of a tile (T545, ADR-0269): `{model, n, x, y}` of each instance drawn there, fresh copies, in the order of its terrain's
   * kinds; an empty list where there is none. Read only: the cover is how a terrain looks, never state.
   */
  cover_at(x: number, y: number): unknown;
  /**
   * The nets for Lua (T732, ADR-0398; netlua.ts), read only and copies of the loaded places, within the ceilings (`NET_LUA`): a border
   * between two places (`{x, y, axis, size, decided, held, free, seats}`), the nets at a tile, the nearest tile of a net, the way along a net,
   * the spots around. Undefined (or an empty list) where nothing is known.
   */
  net_border(x: unknown, y: unknown, axis: unknown): unknown;
  net_at(x: unknown, y: unknown): unknown;
  net_near(net: unknown, x: unknown, y: unknown, r: unknown): unknown;
  net_route(net: unknown, x0: unknown, y0: unknown, x1: unknown, y1: unknown): unknown;
  net_spots(x: unknown, y: unknown, r: unknown, spot?: unknown): unknown;
  /** Asks a span of a kind between two nodes (T732): `{id}` of the ask the kernel keeps, or `{why}`; checked and counted in the contents of the hour. */
  net_ask(net: unknown, from: unknown, to: unknown): unknown;
  /** Carries a body along a way of the nets (T732, T781, as «carried by», ADR-0298): optional `{speed, laps, lane}`; the kernel checks it and carries; who rides may always get off. */
  net_ride(who: unknown, via: unknown, opts?: unknown): boolean;
  /** The stretches of the roads of the loaded places near a point (T839, ADR-0461): copies `{id, net, half, verge, wide, laid, served, from, to, points}`, within `NET_LUA.roads`. */
  net_roads(x: unknown, y: unknown, r: unknown): unknown;
  /**
   * A land vehicle the module made goes along the middle of a road by itself (T839, ADR-0461): the kernel drives it, so far to the right, round what stands there, behind and before who is in its way; how it
   * goes comes back as events. True, or why not (`DRIVE_REASONS`).
   */
  net_drive(id: unknown, via: unknown, opts?: unknown): true | string;
  /**
   * An instance of cover becomes a thing of the world (T545, ADR-0269): of the tile at (x, y), the one said (`model` and `n`) or the
   * nearest to the point, as the module `module` (an entity), put by the kernel at its point with its look and written in its place's
   * plan. The new thing's id, or undefined (none there, not a thing, too many in the place, on a mirror).
   */
  uncover(x: unknown, y: unknown, module: unknown, model?: unknown, n?: unknown): number | undefined;
  /**
   * Reads a sample from a cellular automaton field at world tile `(x, y)` (T482): a number for scalar/discrete fields, or a fresh copy of a
   * vector (`{depth, surface, vx, vy}` for `flow`, `{vx, vy}` for `wind`); undefined if the field does not exist or `(x, y)` is outside.
   */
  field(id: string, x: number, y: number): unknown;
  /**
   * Places a bounded source or sink in a cellular automaton field at `(x, y)` (T482, V-048): clamped per call and per tick, NaN/invalid
   * ignored, false if refused or on a mirror client.
   */
  field_add(id: string, x: number, y: number, amount: number, amountY?: number): boolean;
  /**
   * The world's wind at `(x, y)` (T484, ADR-0255): a fresh copy `{vx, vy, speed}` in the world's units (a full prevailing wind is 1, a gust
   * at most 1.5); undefined in a world without wind.
   */
  wind(x: number, y: number): unknown;
  /**
   * What the module running asks of the ambience (T774, ADR-0427; ambient.ts): a key of the closed list (`LUA_AMBIENT`) for the region of a
   * point, or for the whole world without one (a system only), for `seconds` of the world; no value takes it back. True, or why not.
   */
  ambient_set(key: unknown, value?: unknown, x?: unknown, y?: unknown, seconds?: unknown, amount?: unknown, tiles?: unknown): true | string;
  /**
   * The islands of an archipelago within r tiles of (x, y) (T441), or the stations and asteroids of the void (T445, `body`): `{id, name, x, y,
   * radius, islet, body}` each, the nearest first, at most `MAX_ISLANDS_SEEN`; empty in a world that is neither. Read only: they are the kernel's.
   */
  islands(x: number, y: number, r: number): unknown;
  /**
   * A vehicle now (T439, ADR-0227): `{heading, speed, turn, thrust, steer, power, anchored, helm, bumped, medium, max, aboard}`, a copy, or
   * undefined if `id` is not one. `helm` and `aboard` are the bodies of wanderers.
   */
  vehicle(id: number): unknown;
  /**
   * Asks a vehicle (T439): thrust and steer −1…1 (the helmsman's keys win), power 0…1, the anchor, the helm for a wanderer aboard (`false`
   * lets it go). Never where it is: the kernel moves it. Each value checked, what is not one ignored; false if `id` is not a vehicle.
   */
  vehicle_set(id: number, thrust?: unknown, steer?: unknown, power?: unknown, anchored?: unknown, helm?: unknown): boolean;
  /** The vehicle whose deck an entity (a wanderer's body, a thing) stands on (T439), or undefined. */
  vehicle_of(id: number): number | undefined;
  /**
   * A blow to a vehicle's hull (T444, ADR-0333): `amount` up to 100 divided by its toughness, negative mends it; at 0 it goes down and leaves
   * its wreck. What is left of the hull, or undefined: not a vehicle, not a number, one another wanderer is on in a game without pvp.
   */
  vehicle_damage(id: number, amount: unknown): number | undefined;
  /**
   * Carries `id` by `by` (T511, ADR-0298): at a point of its frame (`lx`, `ly` tiles from its middle, +y where it faces, within `CARRY_REACH`;
   * `lz` over its feet, within `CARRY_LIFT`; `yaw` its turn), each nil for where `id` is now; `leave` the words to get off a wanderer is given.
   * The kernel checks it all (no circle, no chain beyond `MAX_CHAIN`, a wanderer only by their own doing in a multiplayer game, the place a body
   * may be): false when not. Never where it goes after: the kernel carries. `trail` (T738, ADR-0411): a vehicle on rails after another along
   * their track, so many tiles behind it (negative: ahead), or `true` where it stands; the rest of the point does not count.
   */
  carry(id: unknown, by: unknown, lx?: unknown, ly?: unknown, lz?: unknown, yaw?: unknown, leave?: unknown, trail?: unknown): boolean;
  /** Lets go of what `id` is carried by (T511): it stays where it is; false if nothing carried it. */
  release(id: unknown): boolean;
  /** What carries `id` (T511): a copy `{by, lx, ly, lz, yaw, leave}`, or undefined. */
  carrier(id: unknown): unknown;
  /** What `id` carries (T511), directly: the ids, a list. */
  carrying(id: unknown): number[];
  /**
   * A body in a posture (T832, ADR-0451): on a place of the thing `on` (the nearest free one, or number `seat`), on the ground where it is without; `stand`
   * gets it up. True, or why not (`POSTURE_REASONS`). Never where on the thing: the kernel knows its places, and that one is of one body.
   */
  posture(id: unknown, kind: unknown, on?: unknown, seat?: unknown): true | string;
  /** The places of a thing where they are now (T832): a list of copies `{n, posture, x, y, z, yaw, taken}`. */
  seats(id: unknown): unknown;
  time(): number;
  log(msg: string): void;
  /**
   * An event said by the module running (T773, ADR-0421): the kernel hears it at once, the modules that listen to it at the next tick.
   * True when it was taken; false (or nothing) when its data is not plain data within the ceilings, the module said too many, or on a mirror.
   */
  emit(name: string, data: unknown): boolean | void;
  /**
   * A question of the module running to the Council (T786, ADR-0426): `{ticket}` for a question the kernel took, whose answer the module
   * hears later as the event `council:answer`; `{why}` when it is not one, the module does not listen, or it asked too many. Never a payer:
   * the kernel decides who pays.
   */
  ask(kind: unknown, data: unknown): { ticket: string } | { why: string };
  /**
   * The module running asks to be called back in so many seconds of the world (T854, ADR-0465): `{ticket}`, and then it hears the event
   * `timer` once with that name and that data; `{why}` (`AFTER_REASONS`) when not. `after_cancel` takes back one of its own.
   */
  after(seconds: unknown, name: unknown, data: unknown): { ticket: string } | { why: string };
  after_cancel(ticket: unknown): boolean;
  describe(value: unknown): string;
  fault(key: string, message: string): void;
  speed_at(x: number, y: number): number;
  spawn_module(module: string, x: number, y: number): number | undefined;
  player_id(): number;
  player_pos(): { x: number; y: number };
  nearest(x: number, y: number, r: number, tag?: string): number | undefined;
  has_tag(id: number, tag: string): boolean;
  break_entity(id: number): void;
  /**
   * A thing of the module `module` put down at a point to stay (T775, ADR-0428): written in the plan of its place with who asked (the module
   * running, the wanderer acting), where the kernel finds that it stands free and closes no way. `{id}`, or `{why}` (`LUA_PLACE_REASONS`).
   */
  place(module: unknown, x: unknown, y: unknown, yaw?: unknown, state?: unknown): { id: number } | { why: string };
  /** Takes away for good a thing the module running put down with `place` (T775); false when it is not one of its own. */
  unplace(id: unknown): boolean;
  /** Who a thing is at every opening of the world (T775): its origin, or undefined for what does not stay. */
  origin(id: unknown): string | undefined;
  /** An action of the program of a thing done on it (T775), as from its menu: whether its form changed. */
  form_do(id: unknown, action: unknown): boolean;
  /** The names of the actions of a thing that would change its form now (T775). */
  form_actions(id: unknown): unknown;
  /** The form of a thing as its program makes it, without the actions done on it (T775): whether it changed. */
  form_reset(id: unknown): boolean;
  /** `world.form_show` (T835): a thing drawn with some of its actions done, for as long as it is said. */
  form_show(id: unknown, actions: unknown): boolean;
  say(text: string): void;
  speak(id: number, text: string): void;
  inv_add(id: number, item: string, n: number): number;
  inv_remove(id: number, item: string, n: number): number;
  inv_count(id: number, item: string): number;
  inv_equipped(id: number): string | undefined;
  /** What somebody carries or a container holds, place by place (T856, ADR-0467): a copy, the data of each thing with it. */
  inv_list(id: unknown): unknown;
  /** What one thing knows of itself (T856): in a place counted from 1, or lying there (no `slot`); a copy, or undefined. */
  inv_data(id: unknown, slot: unknown): unknown;
  /** Its module writes it, with what the bag shows of it (T856): true, or why not. */
  inv_set_data(id: unknown, slot: unknown, data: unknown, show: unknown): true | import('./contract').DataReason;
  /** What is in a place goes to somebody or into a container, as it is (T856): how many went. */
  inv_move(from: unknown, slot: unknown, to: unknown, n: unknown): number;
  /** A container its module shuts, or lets open again (T856): whether it is one of its own. */
  lock(id: unknown, shut: unknown): boolean;
  locked(id: unknown): boolean;
  item_find(name: string): string | undefined;
  /** A copy of an item definition (name, category, weight, tags, effects). */
  item_def(id: string): unknown;
  /** The money of the world (T855, ADR-0463): a copy, or undefined where it says nothing. */
  currency(): unknown;
  /** Takes a price from what somebody carries, with the change and the thing bought, all or nothing (T855): true, or why not. */
  pay(id: unknown, price: unknown, item: unknown, n: unknown): true | import('./contract').PayReason;
  /** A number of an item's bonus (difesa, velocita…), 0 if none. */
  item_bonus(id: string, name: string): number;
  /** The item in a slot of a module's panel, or undefined. */
  slot_get(panel: string, slot: string): string | undefined;
  /**
   * Opens a panel of a module to the wanderer the module running is the doing of (T782, ADR-0430): their action, or an event they caused; from
   * a thing (`entity`) near them, when there is one. True, or why not (`PANEL_REASONS`): never to another wanderer, never at will.
   */
  panel_open(user: unknown, panel: unknown, entity?: unknown): true | string;
  /** Closes the panel open to a wanderer (T782), of the module running or opened by it: whether there was one. */
  panel_close(user: unknown): boolean;
  /** Changes the tile at a carpet cell (persisted with the place). Returns success. */
  set_tile(x: number, y: number, code: string): boolean;
  /** Opens a container for the player (the container panel). */
  open(id: number): boolean;
  /** Gives an entity an empty container filled from a loot table on first opening. */
  make_container(id: number, size: number, loot: string): boolean;
}

interface KernelLua {
  native_pattern(limit: number): void;
  reset(): void;
  load_module(id: string, src: string, chunkname: string, uses?: string): string | null;
  load_library(id: string, src: string, chunkname: string): string | null;
  library_functions(id: string): string | null;
  unload_module(id: string): void;
  seed(n: number): void;
  has(id: string, fn: string): boolean;
  run(id: string, fn: string, a?: unknown, b?: unknown, c?: unknown, d?: unknown, e?: unknown): unknown;
  run_seeded(seed: number, id: string, fn: string, a?: unknown, b?: unknown, c?: unknown, d?: unknown, e?: unknown): unknown;
  hear(id: string, name: string, data: unknown, seed?: number): unknown;
  check(src: string, chunkname: string): string | null;
  rune_kind(src: string): string;
  set_line(key: string, src: string): string | null;
  remove_line(key: string): void;
  run_line(key: string, lock?: boolean): string | null;
  eval(src: string): string | null;
  tick_begin(): void;
  tick_end(): number;
  unwind(open: number): void;
}

// The memory of universe code (ADR-0105), enforced by the allocator, where no way of making a value escapes.
/** What the VM may hold, the kernel's part included. */
const MEMORY_MAX = 64 * 1024 * 1024;
/** The longest string, however it is made (`..`, `rep`, `concat`, what the Host gives). */
const MAX_STRING = 1024 * 1024;
/** Bytes one call may allocate in all: copying is work too, and a loop on `s .. 'x'` costs one instruction per copy. */
const CHURN_MAX = 256 * 1024 * 1024;
/** Lua's tag for a new string, passed as the old size when a new object is allocated. */
const LUA_TSTRING = 4;
/** What a string takes beyond its characters. */
const STRING_HEADER = 32;

/**
 * Lua's allocator, measured. Limits hold only while universe code runs, inside its pcall: there a refused allocation is an
 * ordinary error, outside it (the kernel pushing arguments from JS) Lua would panic and the wasm instance would die.
 */
class Meter {
  on = false;
  depth = 0;
  private used = 0;
  private churn = 0;
  private pointer = 0;

  install(global: LuaGlobal): void {
    const module = global.lua.module;
    this.pointer = module.addFunction((_ud: number, ptr: number, old: number, size: number) => {
      if (size === 0) {
        if (ptr) {
          this.used -= old;
          module._free(ptr);
        }
        return 0;
      }
      const grow = ptr ? size - old : size;
      if (this.on && grow > 0) {
        if (this.used + grow > MEMORY_MAX || this.churn + grow > CHURN_MAX || (!ptr && old === LUA_TSTRING && size > MAX_STRING + STRING_HEADER)) return 0;
        this.churn += grow;
      }
      const r = module._realloc(ptr, size);
      if (r) this.used += grow;
      return r;
    }, 'iiiii');
    global.lua.lua_setallocf(global.address, this.pointer, null);
  }

  /** What Lua calls around universe code; it gives back the bytes allocated when the outermost call ends. */
  toggle = (on: boolean): number => {
    if (on) {
      if (this.depth++ === 0) this.churn = 0;
      this.on = true;
      return 0;
    }
    this.on = false;
    return --this.depth === 0 ? this.churn : 0;
  };

  close(global: LuaGlobal): void {
    const module = global.lua.module;
    global.close();
    if (this.pointer) module.removeFunction(this.pointer);
  }
}

/**
 * How many calls from the kernel into Lua may be open at once, re-entering through the Host (T439): beyond, the call is a fault and does not
 * go in. Without it a re-entry with no end stopped only when a stack overflowed, and an overflow in the middle of the VM's own C code (the
 * strings it interns) left it broken: the next call never came back (rule 7). Far over what a module does (an action that acts on another).
 */
export const MAX_NESTING = 32;

/** How deep a Lua table given to the kernel is read: what is deeper does not arrive. */
const MAX_TABLE_DEPTH = 64;
/**
 * How many keys one table given to the kernel may hold when written out in full. A table shared at every level is small in Lua and 2^64 when anyone
 * walks it (every JSON.stringify of the kernel): what is past this does not arrive (V-027).
 */
const MAX_TABLE_SIZE = 1 << 20;

/** A JS object as Lua sees it: its own data fields and nothing else (no prototype, no method, no call). */
function visible(self: object, key: string | number): boolean {
  if (!Object.prototype.hasOwnProperty.call(self, key)) return false;
  const t = typeof (self as Record<string, unknown>)[key];
  return t !== 'function' && t !== 'symbol' && t !== 'bigint';
}

/**
 * The lists whose places the kernel counts, an empty one too: the slots of an inventory (inventory.ts). A nil in the last place of any other
 * list makes it shorter, as in Lua; here it empties the place, or a bag would lose it for good.
 */
const PLACES = new WeakSet<object>();

/** What Lua reads of a view at a key (luatable.ts): of a list its numbers and nothing else, of an object a field, by its text or by its number. */
function fieldOf(self: object, key: unknown): unknown {
  let k: string | number;
  if (Array.isArray(self)) {
    if (typeof key !== 'number') return undefined;
    k = key - 1;
  } else if (typeof key === 'number') k = numberField(self, key);
  else if (typeof key === 'string') k = key;
  else return undefined;
  if (!visible(self, k)) return undefined;
  const v = (self as Record<string, unknown>)[k] ?? undefined;
  if (k === 'slots' && Array.isArray(v) && 'equipped' in self) PLACES.add(v);
  return v;
}

/** What Lua writes in a view at a key: nil is `null` here, a function (`undefined`) is no data and changes nothing. */
function writeField(self: object, key: unknown, value: unknown): void {
  if (value === undefined) return;
  if (Array.isArray(self)) {
    // A list grows by one at a time: `length` or an index far ahead is a list of billions of holes for whoever reads it next (V-027).
    const at = typeof key === 'number' ? key - 1 : -1;
    if (!Number.isInteger(at) || at < 0 || at > self.length) return;
    if (value !== null) self[at] = value;
    else if (at < self.length) {
      self[at] = null;
      if (at === self.length - 1 && !PLACES.has(self)) self.length = lengthOf(self);
    }
    return;
  }
  const number = typeof key === 'number' && Number.isFinite(key);
  if (!number && typeof key !== 'string') return;
  const o = self as Record<string, unknown>;
  const k = number ? numberField(o, key) : (key as string);
  // What is not its own comes from the prototype chain: never written, or written through (`__proto__`).
  if (k in o && !Object.prototype.hasOwnProperty.call(o, k)) return;
  // What a module keeps by number is a table of its own, and forgets; a field with a name may be one the kernel reads, and stays, empty.
  if (value === null && number) delete o[k];
  else o[k] = value;
}

/** The keys of a view for `pairs`: a list from its first to its last, an object as its fields were put, the numbers as numbers. */
function keysOf(self: object): Array<string | number> {
  if (Array.isArray(self)) return Array.from({ length: self.length }, (_, i) => i + 1);
  return Object.getOwnPropertyNames(self).map((k) => keyNumber(k) ?? k);
}

interface Reading {
  done: Map<number, { value: unknown; size: number }>;
  open: Set<number>;
  depth: number;
  /** The keys read so far, a table met twice counted twice. */
  size: number;
}

/**
 * A flat table (T773, ADR-0421): what the kernel gives Lua as a copy and not as a view. A JS object crosses as a view of its fields, and
 * every field Lua reads crosses again (1 µs each, 10 to write); wrapped in `flat` it becomes a Lua table of its own data, with tables in it,
 * made once in the crossing: Lua reads it, walks it with `pairs` and keeps it at no further cost, and what it writes in it is its own.
 * For all that Lua never needs to write back (T804, ADR-0435): the data of an event, and whatever a function of the Host gives but the live
 * ones (`LIVE`). Only data crosses (numbers, texts, booleans, lists and objects of them): a function, a null, a cycle, what is deeper than
 * `MAX_FLAT_DEPTH` or beyond `MAX_FLAT_SIZE` values is not there.
 */
export class Flat {
  constructor(readonly value: unknown) {}
}

/** `value` as a flat table: `sandbox.run(id, 'on_event', name, flat(data))`, or what a function of the Host gives back. */
export const flat = (value: unknown): Flat => new Flat(value);

/** How deep a flat table goes (as deep as a store keeps, store.ts), and how many values it holds in all: a cycle stops here. */
const MAX_FLAT_DEPTH = 17;
const MAX_FLAT_SIZE = 1 << 16;
/** The bytes of a text that go through the buffer the crossing keeps; a longer one has a buffer of its own for the time of the copy. */
const FLAT_SCRATCH = 4096;
/** The names of fields the crossing keeps as C strings (the fields of the kernel's data are few and always the same), and how long one may be. */
const FLAT_KEYS = 1024;
const FLAT_KEY_LENGTH = 64;
/** A key of an object that a number of Lua may have been written under until 0.14.53 (`numberField`, luatable.ts), and the metatable that finds it. */
const DIGITS = /^-?\d+$/;
const OLD_NUMBERS = 'quine_old_numbers';

/**
 * The C API of the VM as the wasm module exports it. wasmoon reaches the same functions by name at every call (`ccall`), which costs
 * more than the call itself: a flat table is made of three calls a field, so they are made straight.
 */
interface RawLua {
  _lua_createtable(L: number, narr: number, nrec: number): void;
  _lua_pushnil(L: number): void;
  _lua_pushnumber(L: number, n: number): void;
  _lua_pushinteger(L: number, n: bigint): void;
  _lua_pushboolean(L: number, b: number): void;
  _lua_pushlstring(L: number, s: number, len: number): number;
  _lua_setfield(L: number, idx: number, k: number): void;
  _lua_rawset(L: number, idx: number): void;
  _lua_rawseti(L: number, idx: number, n: bigint): void;
  _lua_setmetatable(L: number, idx: number): number;
  _lua_newuserdatauv(L: number, size: number, values: number): number;
  _lua_getfield(L: number, idx: number, k: number): number;
  _lua_getmetatable(L: number, idx: number): number;
  _lua_settop(L: number, idx: number): void;
  _lua_rotate(L: number, idx: number, n: number): void;
  _lua_type(L: number, idx: number): number;
  _luaL_testudata(L: number, idx: number, name: number): number;
  _lua_tonumberx(L: number, idx: number, isnum: number): number;
  _lua_tolstring(L: number, idx: number, len: number): number;
  _lua_checkstack(L: number, n: number): number;
  _lua_gettop(L: number): number;
  _malloc(size: number): number;
  _free(pointer: number): void;
  stringToUTF8(text: string, pointer: number, max: number): number;
  stringToNewUTF8(text: string): number;
  lengthBytesUTF8(text: string): number;
  /** The memory of the VM: another array when it grows, so never kept. */
  HEAPU8: Uint8Array;
  HEAPU32: Uint32Array;
}

const utf8 = new TextDecoder('utf-8', { ignoreBOM: true });

/**
 * The only crossing between JS and Lua once the prelude has loaded (ADR-0101). It replaces wasmoon's proxy, whose metatable
 * gives Lua prototypes, methods and calls: a JS object becomes a view of its own data fields; a Lua table becomes plain data,
 * without functions, without the names of `Object.prototype`, without cycles and with a bounded depth, so no Lua function ever
 * runs out of `guarded`.
 */
class Crossing extends LuaTypeExtension<unknown> {
  private gc: number;
  private index: number;
  private raw: RawLua;
  /** Where the bytes of a text wait to be copied into Lua, and the names of fields kept as C strings (`pushFlat`). */
  private scratch: number;
  private keys = new Map<string, number>();
  /** The name of the metatable of the views, as a C string. */
  private own: number;
  /** The field of a metatable where a table nobody writes keeps what it shows (`frozen`, prelude.lua), as a C string. */
  private data: number;

  constructor(global: LuaGlobal) {
    super(global, 'quine_view');
    const lua = global.lua;
    // Made in the prelude, kept where no Lua finds it.
    lua.lua_getglobal(global.address, '__old_numbers');
    lua.lua_setfield(global.address, LUA_REGISTRYINDEX, OLD_NUMBERS);
    lua.lua_pushnil(global.address);
    lua.lua_setglobal(global.address, '__old_numbers');
    this.raw = lua.module as unknown as RawLua;
    this.scratch = this.raw._malloc(FLAT_SCRATCH);
    this.own = this.raw.stringToNewUTF8(this.name);
    this.data = this.raw.stringToNewUTF8('__data');
    this.gc = lua.module.addFunction((L: number) => {
      const ud = lua.luaL_checkudata(L, 1, this.name);
      lua.unref(lua.module.getValue(ud, '*'));
      return 0;
    }, 'ii');
    // The read of a field of a view, what a system does most at every tick: made on the stack of Lua itself. A function given to wasmoon has
    // its arguments read and its answer written by name (`ccall`): nine tenths of what a read cost.
    this.index = lua.module.addFunction((L: number) => {
      const self = this.viewAt(L, 1);
      const type = this.raw._lua_type(L, 2);
      const key = type === LuaType.String ? this.textAt(L, 2) : type === LuaType.Number ? this.raw._lua_tonumberx(L, 2, 0) : undefined;
      const v = self === undefined || key === undefined ? undefined : fieldOf(self, key);
      if (typeof v === 'object' && v !== null) this.pushView(L, v);
      else if (!this.pushScalar(L, v)) this.raw._lua_pushnil(L);
      return 1;
    }, 'ii');
    if (lua.luaL_newmetatable(global.address, this.name)) {
      const at = lua.lua_gettop(global.address);
      const field = (name: string, fn: (...args: any[]) => unknown) => {
        global.pushValue(fn);
        lua.lua_setfield(global.address, at, name);
      };
      lua.lua_pushstring(global.address, 'protected metatable');
      lua.lua_setfield(global.address, at, '__metatable');
      lua.lua_pushcclosure(global.address, this.gc, 0);
      lua.lua_setfield(global.address, at, '__gc');
      // What an error says of one («attempt to call a table value»): for whoever wrote the module it is a table.
      lua.lua_pushstring(global.address, 'table');
      lua.lua_setfield(global.address, at, '__name');
      lua.lua_pushcclosure(global.address, this.index, 0);
      lua.lua_setfield(global.address, at, '__index');
      field('__newindex', (self: object, key: unknown, value: unknown) => {
        try {
          writeField(self, key, value);
        } catch {
          // A frozen object stays as it is.
        }
      });
      field('__tostring', (self: object) => (Array.isArray(self) ? self.filter((x) => typeof x !== 'object' && typeof x !== 'function').join(',') : '[object Object]'));
      field('__len', (self: object) => (PLACES.has(self) ? (self as unknown[]).length : lengthOf(self)));
      field('__pairs', (self: object) => {
        const keys = keysOf(self);
        let i = 0;
        // What holds nothing is not there, as in Lua: neither what was nil from the start nor what the walk itself takes away.
        const next = () => {
          while (i < keys.length) {
            const k = keys[i++];
            const v = fieldOf(self, k);
            if (v !== undefined) return LuaMultiReturn.of(k, v);
          }
          return LuaMultiReturn.of(undefined);
        };
        return LuaMultiReturn.of(next, self);
      });
      field('__eq', (self: unknown, other: unknown) => self === other);
    }
    lua.lua_pop(global.address, 1);
  }

  isType(_thread: LuaThread, _index: number, type: LuaType): boolean {
    return type === LuaType.Table || type === LuaType.Function || type === LuaType.Userdata;
  }

  pushValue(thread: LuaThread, value: Decoration<unknown>): boolean {
    const target = value.target;
    if (typeof target !== 'object' || target === null) return false;
    if (target instanceof Flat) this.pushFlat(thread.address, target.value, [], { left: MAX_FLAT_SIZE });
    else this.pushView(thread.address, target);
    return true;
  }

  /** An object of the kernel on the Lua stack as the view it is: a userdata that holds its reference, given back when Lua forgets it (`gc`). */
  private pushView(L: number, v: object): void {
    const raw = this.raw;
    const at = raw._lua_newuserdatauv(L, 4, 0);
    raw.HEAPU32[at >> 2] = this.thread.lua.ref(v);
    raw._lua_getfield(L, LUA_REGISTRYINDEX, this.own);
    raw._lua_setmetatable(L, -2);
  }

  /** The object a view on the Lua stack stands for, or undefined where there is no view. */
  private viewAt(L: number, index: number): object | undefined {
    const at = this.raw._luaL_testudata(L, index, this.own);
    return at ? (this.thread.lua.getRef(this.raw.HEAPU32[at >> 2]!) as object | undefined) : undefined;
  }

  /** A text on the Lua stack, up to its first zero as wasmoon reads one. */
  private textAt(L: number, index: number): string {
    const from = this.raw._lua_tolstring(L, index, 0);
    const bytes = this.raw.HEAPU8;
    let to = from, plain = true;
    for (; bytes[to]; to++) if (bytes[to]! > 127) plain = false;
    return plain && to - from <= FLAT_KEY_LENGTH ? String.fromCharCode(...bytes.subarray(from, to)) : utf8.decode(bytes.subarray(from, to));
  }

  /** A number, a text or a boolean on the Lua stack; false, and nothing there, for the rest. */
  private pushScalar(L: number, v: unknown): boolean {
    switch (typeof v) {
      case 'number':
        // An integer stays one in Lua (`tostring(id)` is "12", not "12.0"); beyond what a double counts exactly it is a float.
        if (Number.isSafeInteger(v)) this.raw._lua_pushinteger(L, BigInt(v));
        else this.raw._lua_pushnumber(L, v);
        return true;
      case 'string':
        this.pushText(L, v);
        return true;
      case 'boolean':
        this.raw._lua_pushboolean(L, v ? 1 : 0);
        return true;
      default:
        return false;
    }
  }

  /**
   * One value of a flat table on the Lua stack (T773): a number, a text or a boolean as they are, a list or an object as a new table of
   * what they hold. `open` are the objects being copied above this one (a cycle is not followed), `room` the values still allowed.
   */
  private pushFlat(L: number, v: unknown, open: object[], room: { left: number }): void {
    const raw = this.raw;
    room.left--;
    if (this.pushScalar(L, v)) return;
    if (typeof v !== 'object' || v === null || room.left <= 0 || open.length >= MAX_FLAT_DEPTH || open.includes(v) || !raw._lua_checkstack(L, 4)) {
      raw._lua_pushnil(L);
      return;
    }
    open.push(v);
    if (Array.isArray(v)) {
      raw._lua_createtable(L, v.length, 0);
      const at = raw._lua_gettop(L);
      for (let i = 0; i < v.length && room.left > 0; i++) {
        this.pushFlat(L, v[i], open, room);
        raw._lua_rawseti(L, at, BigInt(i + 1));
      }
    } else {
      const names = Object.keys(v);
      raw._lua_createtable(L, 0, names.length);
      const at = raw._lua_gettop(L);
      let old = false;
      for (const name of names) {
        if (room.left <= 0) break;
        const value = (v as Record<string, unknown>)[name];
        // What a view would not show is not copied either: no method, and no field that holds nothing.
        if (value === undefined || value === null || typeof value === 'function' || typeof value === 'symbol' || typeof value === 'bigint') continue;
        const number = keyNumber(name);
        if (number !== undefined) {
          this.pushFlat(L, number, open, room);
          this.pushFlat(L, value, open, room);
          raw._lua_rawset(L, at);
          continue;
        }
        old ||= DIGITS.test(name);
        const key = this.keyOf(name);
        if (key) {
          this.pushFlat(L, value, open, room);
          raw._lua_setfield(L, at, key);
        } else {
          this.pushText(L, name);
          this.pushFlat(L, value, open, room);
          raw._lua_rawset(L, at);
        }
      }
      if (old) {
        this.thread.lua.luaL_getmetatable(L, OLD_NUMBERS);
        raw._lua_setmetatable(L, at);
      }
    }
    open.pop();
  }

  /** A text into Lua, with its length (a zero inside it stays). */
  private pushText(L: number, text: string): void {
    const raw = this.raw;
    // Three bytes at most for each unit of a JS string, and the closing zero.
    if (text.length * 3 + 1 <= FLAT_SCRATCH) {
      raw._lua_pushlstring(L, this.scratch, raw.stringToUTF8(text, this.scratch, FLAT_SCRATCH));
      return;
    }
    const own = raw.stringToNewUTF8(text);
    try {
      raw._lua_pushlstring(L, own, raw.lengthBytesUTF8(text));
    } finally {
      raw._free(own);
    }
  }

  /** The name of a field as a C string the crossing keeps, or 0 when it is not kept (too long, too many, a zero inside it). */
  private keyOf(name: string): number {
    const known = this.keys.get(name);
    if (known !== undefined) return known;
    if (this.keys.size >= FLAT_KEYS || name.length > FLAT_KEY_LENGTH || name.includes('\0')) return 0;
    const pointer = this.raw.stringToNewUTF8(name);
    this.keys.set(name, pointer);
    return pointer;
  }

  getValue(thread: LuaThread, index: number, reading?: unknown): unknown {
    const lua = thread.lua;
    const type = lua.lua_type(thread.address, index);
    if (type === LuaType.Table) {
      const now = (reading as Reading) ?? { done: new Map(), open: new Set(), depth: 0, size: 0 };
      if (!this.behind(thread.address, index)) return this.readTable(thread, index, now);
      const value = this.readTable(thread, lua.lua_gettop(thread.address), now);
      this.raw._lua_settop(thread.address, -2);
      return value;
    }
    if (type !== LuaType.Userdata) return undefined;
    if (lua.luaL_testudata(thread.address, index, this.name)) return super.getValue(thread, index);
    // An error wasmoon itself raised: only its text; any other userdata means nothing here.
    const inner = lua.luaL_testudata(thread.address, index, 'js_error') ? lua.getRef(lua.module.getValue(lua.lua_touserdata(thread.address, index), '*')) : undefined;
    return inner instanceof Error ? inner.message : undefined;
  }

  close(): void {
    this.thread.lua.module.removeFunction(this.gc);
    this.thread.lua.module.removeFunction(this.index);
    this.raw._free(this.scratch);
    this.raw._free(this.own);
    this.raw._free(this.data);
    for (const pointer of this.keys.values()) this.raw._free(pointer);
    this.keys.clear();
  }

  /** Of a table nobody writes (a library's, T789) what it shows, put on the Lua stack: it holds nothing itself. False, and nothing there, for the rest. */
  private behind(L: number, index: number): boolean {
    const raw = this.raw;
    if (!raw._lua_checkstack(L, 3) || !raw._lua_getmetatable(L, index)) return false;
    if (raw._lua_getfield(L, -1, this.data) !== LuaType.Table) {
      raw._lua_settop(L, -3);
      return false;
    }
    // [metatable, data] → [data]
    raw._lua_rotate(L, -2, 1);
    raw._lua_settop(L, -2);
    return true;
  }

  private keyAt(thread: LuaThread): string | number | undefined {
    const t = thread.lua.lua_type(thread.address, -2);
    if (t === LuaType.Number) return thread.lua.lua_tonumberx(thread.address, -2, null);
    return t === LuaType.String || t === LuaType.Boolean ? thread.indexToString(-2) : undefined;
  }

  private readTable(thread: LuaThread, index: number, reading: Reading): unknown {
    const lua = thread.lua;
    const id = lua.lua_topointer(thread.address, index) as number;
    const met = reading.done.get(id);
    if (met) {
      if (reading.size + met.size > MAX_TABLE_SIZE) return undefined;
      reading.size += met.size;
      return met.value;
    }
    if (reading.size > MAX_TABLE_SIZE) return undefined;
    const from = reading.size;
    // Every level holds a key and a value on the Lua stack, which C code has to ask for.
    if (reading.open.has(id) || reading.depth >= MAX_TABLE_DEPTH || !lua.lua_checkstack(thread.address, 4)) return undefined;
    reading.open.add(id);
    reading.depth++;
    const keys: (string | number | undefined)[] = [];
    lua.lua_pushnil(thread.address);
    while (lua.lua_next(thread.address, index)) {
      keys.push(this.keyAt(thread));
      thread.pop();
    }
    // A list has the numbers from 1 to how many it holds, in whatever order Lua keeps them; a number of any other table is not a text (luatable.ts).
    const list = keys.length > 0 && keys.every((k) => typeof k === 'number' && Number.isInteger(k) && k >= 1 && k <= keys.length);
    const out: unknown = list ? new Array(keys.length).fill(undefined) : {};
    let i = 0;
    lua.lua_pushnil(thread.address);
    while (lua.lua_next(thread.address, index)) {
      const at = keys[i++];
      reading.size++;
      const value = thread.getValue(-1, undefined, reading);
      if (list) (out as unknown[])[(at as number) - 1] = value;
      else if (at !== undefined && value !== undefined) {
        const key = typeof at === 'number' ? numberKey(at) : at;
        if (!(key in Object.prototype)) (out as Record<string, unknown>)[key] = value;
      }
      thread.pop();
    }
    reading.depth--;
    reading.open.delete(id);
    reading.done.set(id, { value: out, size: reading.size - from });
    return out;
  }
}

/**
 * What the Host gives as it is, a view Lua reads and writes in place (T804, ADR-0435): the components, where the state of the world lives, and the
 * carpet. All the rest crosses as a table of the module's own, whatever the function gives back: a list, a store's value, a place.
 */
const LIVE: ReadonlySet<string> = new Set<keyof Host>(['get', 'carpet']);

/** What Lua holds of the Host: its functions, each giving only data back and raising only text. */
function hostFunctions(host: Host): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const name of Object.keys(host)) {
    const live = LIVE.has(name);
    out[name] = (...args: unknown[]) => {
      let r: unknown;
      try {
        r = (host as unknown as Record<string, (...a: unknown[]) => unknown>)[name](...args);
      } catch (e) {
        throw String((e as Error)?.message ?? e);
      }
      if (r === null || typeof r === 'function') return undefined;
      return live || typeof r !== 'object' || r instanceof Flat ? r : flat(r);
    };
  }
  return out;
}

/** A library as the sandbox loads it (T789): its id (`lib.<name>`), its Lua, the path its errors name. */
export interface LibrarySource {
  id: string;
  src: string;
  path: string;
}

/** The ids a module uses as the prelude reads them. */
const usesText = (uses: readonly string[]): string => uses.join(',');

interface Vm {
  engine: LuaEngine;
  K: KernelLua;
  meter: Meter;
}

/**
 * `make()` with the clock stopped. Lua mixes the second it is born at in the hash of its texts, and the order `pairs` walks a table in comes from
 * there: a world opened again, or two kernels with the same seed, would each walk the same table in an order of their own (ADR-0055).
 */
function outOfTime<T>(make: () => T): T {
  const now = Date.now;
  Date.now = () => 0;
  try {
    return make();
  } finally {
    Date.now = now;
  }
}

/** A VM of its own: wasm instance, Lua state, the prelude, the crossing. */
async function openVm(host: Host, wasmUri?: string): Promise<Vm> {
  const lua = await new LuaFactory(wasmUri).getLuaModule();
  const engine = outOfTime(() => new LuaEngine(lua, { openStandardLibs: true, injectObjects: false, enableProxy: false }));
  const meter = new Meter();
  meter.install(engine.global);
  engine.global.set('__meter', meter.toggle);
  engine.global.set('__host', hostFunctions(host));
  // K's functions become JS here, before the crossing refuses Lua functions for good.
  const K = engine.doStringSync(prelude) as KernelLua;
  engine.global.registerTypeExtension(10, new Crossing(engine.global));
  return { engine, K, meter };
}

/** The world a module not yet approved loads in: nothing it does reaches anything. */
function emptyHost(): Host {
  return {
    query: () => '',
    get: () => undefined,
    set: () => false,
    spawn: () => undefined,
    destroy: () => {},
    first: () => undefined,
    held: () => false,
    pressed: () => false,
    aim: () => ({ x: 0, y: 3, dx: 0, dy: 1 }),
    wanderers: () => [],
    path: () => undefined,
    find_tile: () => undefined,
    act: () => undefined,
    venture: () => undefined,
    venture_bring: () => 0,
    places: () => [],
    people: () => [],
    person: () => undefined,
    ventures: () => [],
    precincts: () => [],
    rides: () => [],
    chronicle: () => 'il modulo non è ancora approvato',
    choose: () => 'il modulo non è ancora approvato',
    draw: () => 0.5,
    knob: () => 1,
    store_get: () => undefined,
    store_set: () => false,
    free: () => true,
    free_real: () => true,
    sound: () => 'module',
    flash: () => 'module',
    los: () => true,
    cast: () => ({ x: 0, y: 0, z: 0, d: 0 }),
    tile: () => '',
    player_get: () => 0,
    player_set: () => undefined,
    carpet: () => ({ strength: 1, rate: 6, active: true, ox: 0, oy: 0 }),
    nature: () => ({ geography: 'continent', sky: 'earth', day: 600, gravity: 1, oxygen: false }),
    day: () => ({ day: 0, phase: 'day', seconds: 72, length: 600 }),
    daylight: () => 1,
    region_at: () => undefined,
    air_at: () => true,
    stratum_at: () => undefined,
    hydro_at: () => undefined,
    cover_at: () => [],
    net_border: () => undefined,
    net_at: () => [],
    net_near: () => undefined,
    net_route: () => undefined,
    net_spots: () => [],
    net_ask: () => ({ why: 'il modulo non è ancora approvato' }),
    net_ride: () => false,
    net_roads: () => [],
    net_drive: () => 'made',
    uncover: () => undefined,
    field: () => undefined,
    wind: () => undefined,
    ambient_set: () => 'il modulo non è ancora approvato',
    field_add: () => false,
    islands: () => [],
    vehicle: () => undefined,
    vehicle_set: () => false,
    vehicle_of: () => undefined,
    vehicle_damage: () => undefined,
    carry: () => false,
    release: () => false,
    carrier: () => undefined,
    carrying: () => [],
    posture: () => 'busy',
    seats: () => [],
    time: () => 0,
    log: () => {},
    emit: () => false,
    ask: () => ({ why: 'module' }),
    after: () => ({ why: 'module' }),
    after_cancel: () => false,
    describe: () => '',
    fault: () => {},
    speed_at: () => 1,
    spawn_module: () => undefined,
    player_id: () => 0,
    player_pos: () => ({ x: 0, y: 0 }),
    nearest: () => undefined,
    has_tag: () => false,
    break_entity: () => {},
    place: () => ({ why: 'module' }),
    unplace: () => false,
    origin: () => undefined,
    form_do: () => false,
    form_actions: () => [],
    form_reset: () => false,
    form_show: () => false,
    say: () => {},
    speak: () => {},
    inv_add: () => 0,
    inv_remove: () => 0,
    inv_count: () => 0,
    inv_equipped: () => undefined,
    inv_list: () => [],
    inv_data: () => undefined,
    inv_set_data: () => 'module',
    inv_move: () => 0,
    lock: () => false,
    locked: () => false,
    item_find: () => undefined,
    item_def: () => undefined,
    currency: () => undefined,
    pay: () => 'none',
    item_bonus: () => 0,
    slot_get: () => undefined,
    panel_open: () => 'user',
    panel_close: () => false,
    set_tile: () => false,
    open: () => false,
    make_container: () => false,
  };
}

export class Sandbox {
  /** The calls into Lua open now (`MAX_NESTING`). */
  private nesting = 0;

  private constructor(
    private engine: LuaEngine,
    private K: KernelLua,
    private meter: Meter,
    private host: Host,
    private probeVm: Vm,
  ) {}

  static async create(host: Host, wasmUri?: string): Promise<Sandbox> {
    const [live, probe] = await Promise.all([openVm(host, wasmUri), openVm(emptyHost(), wasmUri)]);
    return new Sandbox(live.engine, live.K, live.meter, host, probe);
  }

  /**
   * From JS into Lua: no limit on what the kernel pushes (see Meter), and the floor under a VM that cannot go on: what comes
   * out of it as an exception is a fault, never an exception in the tick.
   */
  private enter<T>(key: string, fallback: T, call: () => T): T {
    if (this.nesting >= MAX_NESTING) {
      this.host.fault(key, `troppe chiamate annidate fra il kernel e Lua (al più ${MAX_NESTING})`);
      return fallback;
    }
    this.nesting++;
    const { on, depth } = this.meter;
    this.meter.on = false;
    try {
      return call();
    } catch (e) {
      this.meter.depth = depth;
      try {
        this.K.unwind(depth);
      } catch {
        // The VM is gone: each call ends here until a restart.
      }
      this.host.fault(key, String((e as Error)?.message ?? e).slice(0, 400));
      return fallback;
    } finally {
      this.meter.on = on;
      this.nesting--;
    }
  }

  /**
   * Dry load of a module not yet approved (V-008): in a VM of its own, wiped before each one, with a Host that does nothing. `libraries`: those it
   * uses (T789), loaded there before it.
   */
  probe(src: string, chunkname: string, libraries: readonly LibrarySource[] = []): string | null {
    const { K } = this.probeVm;
    K.reset();
    for (const l of libraries) {
      const err = K.load_library(l.id, l.src, l.path);
      if (err) return err;
    }
    return K.load_module('prova', src, chunkname, usesText(libraries.map((l) => l.id))) ?? null;
  }

  /** Dry load of a library not yet approved (T789): why it does not load, or the names of its functions. */
  probeLibrary(l: LibrarySource): { error: string } | { functions: string[] } {
    const { K } = this.probeVm;
    K.reset();
    const error = K.load_library(l.id, l.src, l.path);
    return error ? { error } : { functions: (K.library_functions(l.id) ?? '').split(',').filter(Boolean) };
  }

  /** Whether the module tried last (`probe`) has a function of that name: what its manifest says of it can be held to its code. */
  probed(fn: string): boolean {
    return !!this.probeVm.K.has('prova', fn);
  }

  /** Fresh universe environment: clears modules, rune lines and reassigned bindings. */
  reset(): void {
    this.enter('sandbox:reset', undefined, () => this.K.reset());
  }

  /** `uses`: the libraries it finds in `lib` (T789), loaded before it (`loadLibrary`); one that is not there is why it does not load. */
  loadModule(id: string, src: string, chunkname = id, uses: readonly string[] = []): string | null {
    return this.enter(`module:${id}:load`, 'la sandbox non risponde', () => this.K.load_module(id, src, chunkname, usesText(uses)) ?? null);
  }

  /** A library (T789, ADR-0457): Lua without the Host, of which every module that uses it gets a copy of its own at its next load. */
  loadLibrary(id: string, src: string, chunkname = id): string | null {
    return this.enter(`module:${id}:load`, 'la sandbox non risponde', () => this.K.load_library(id, src, chunkname) ?? null);
  }

  /** Reseeds math.random of universe code (T35): the same seed, the same draws, on every machine. */
  seed(n: number): void {
    this.enter('sandbox:seed', undefined, () => this.K.seed(n >>> 0));
  }

  unloadModule(id: string): void {
    this.enter('sandbox:unload', undefined, () => this.K.unload_module(id));
  }

  has(id: string, fn: string): boolean {
    return this.enter('sandbox:has', false, () => !!this.K.has(id, fn));
  }

  run(id: string, fn: string, ...args: unknown[]): unknown {
    return this.enter(`module:${id}:${fn}`, undefined, () => this.K.run(id, fn, ...args));
  }

  /**
   * An event to a module (T773, ADR-0421): its `on_event(name, data)`, with `data` given as a flat table, a copy of its own for each
   * listener. False when the tick has not the budget of a whole call left and the call was not made: the event waits for the next tick. True otherwise, also
   * when the module failed (its fault is raised) or the sandbox could not go in: an event is never said twice. `seed`: the seed of the
   * call's random generator, set in the same crossing.
   */
  hear(id: string, name: string, data: unknown, seed?: number): boolean {
    return this.enter(`module:${id}:on_event`, true, () => this.K.hear(id, name, flat(data), seed === undefined ? undefined : seed >>> 0) !== false);
  }

  /**
   * As `run`, with the seed of the call's random generator (T35) set in the same crossing (T773): `seed` then `run` are two calls from
   * the kernel into Lua, and each costs about 30 µs whatever it does. The draws are the same.
   */
  runSeeded(seed: number, id: string, fn: string, ...args: unknown[]): unknown {
    return this.enter(`module:${id}:${fn}`, undefined, () => this.K.run_seeded(seed >>> 0, id, fn, ...args));
  }

  /** The tick's budget begins (ADR-0105): universe code from here to tickEnd shares it. */
  tickBegin(): void {
    this.enter('sandbox:tick', undefined, () => this.K.tick_begin());
  }

  /** The tick's budget ends: how many calls did not run because it was gone. */
  tickEnd(): number {
    return this.enter('sandbox:tick', 0, () => this.K.tick_end());
  }

  /** Syntax check of a Lua chunk without running it. */
  check(src: string, chunkname = 'check'): string | null {
    return this.enter('sandbox:check', 'la sandbox non risponde', () => this.K.check(src, chunkname) ?? null);
  }

  runeKind(src: string): { kind: 'expr' | 'stmt' } | { error: string } {
    const r = this.enter('sandbox:rune', 'error: la sandbox non risponde', () => this.K.rune_kind(src));
    if (r === 'expr' || r === 'stmt') return { kind: r };
    return { error: r.replace(/^error: /, '') };
  }

  setLine(key: string, src: string): string | null {
    return this.enter(`rune:${key}`, 'la sandbox non risponde', () => this.K.set_line(key, src) ?? null);
  }

  removeLine(key: string): void {
    this.enter(`rune:${key}`, undefined, () => this.K.remove_line(key));
  }

  /** Runs a rune line; `lock`: its writes to the bindings (x y speed carpet time) are ignored (T37). */
  runLine(key: string, lock = false): string | null {
    return this.enter(`rune:${key}`, null, () => this.K.run_line(key, lock) ?? null);
  }

  eval(src: string): string | null {
    return this.enter('sandbox:eval', null, () => this.K.eval(src) ?? null);
  }

  close(): void {
    this.meter.close(this.engine.global);
    this.probeVm.meter.close(this.probeVm.engine.global);
  }
}
