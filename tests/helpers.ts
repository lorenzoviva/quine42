import { italianName } from '../src/kernel/internalNames';
﻿import type { Host } from '../src/kernel/sandbox';

/** A host with a fake player and carpet, recording faults and logs. */
export function fakeHost() {
  const player = { x: 0, y: 0, speed: 6 };
  const carpet = { strength: 1, rate: 6, active: true, ox: 0, oy: 0 };
  const faults: Record<string, string> = {};
  const logs: string[] = [];
  const host: Host = {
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
    chronicle: () => 'prova',
    choose: () => 'prova',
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
    tile: () => 'g',
    player_get: (k) => (player as any)[k],
    player_set: (k, v) => {
      if (typeof v !== 'number' || !Number.isFinite(v)) return `${k} deve essere un numero`;
      (player as any)[k] = v;
      return undefined;
    },
    carpet: () => carpet,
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
    net_ask: () => ({ why: 'prova' }),
    net_ride: () => false,
    net_roads: () => [],
    net_drive: () => 'made',
    uncover: () => undefined,
    field: () => undefined,
    field_add: () => false,
    wind: () => undefined,
    ambient_set: () => true,
    islands: () => [],
    time: () => 1.5,
    log: (m) => logs.push(m),
    emit: () => true,
    ask: () => ({ why: 'prova' }),
    describe: (v) => (v === carpet ? 'carpet{...}' : typeof v),
    speed_at: () => 1,
    spawn_module: () => undefined,
    player_id: () => 1,
    player_pos: () => ({ x: player.x, y: player.y }),
    nearest: () => undefined,
    has_tag: () => false,
    break_entity: () => {},
    place: () => ({ why: 'nowhere' }),
    unplace: () => false,
    origin: () => undefined,
    form_do: () => false,
    form_actions: () => [],
    form_reset: () => false,
    form_show: () => false,
    say: (m) => logs.push(m),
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
    set_tile: () => false,
    open: () => false,
    make_container: () => false,
    item_bonus: () => 0,
    slot_get: () => undefined,
    panel_open: () => 'user',
    panel_close: () => false,
    fault: (k, m) => {
      faults[k] = m;
    },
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
    after: () => ({ why: 'module' }),
    after_cancel: () => false,
  };
  return { host, player, carpet, faults, logs };
}

/**
 * Programs of the seed that do not pass the sound analysis and stay as they are, because the author chose them by ear: what the thresholds say of them, so that nothing else slips in.
 * «morte» is the same on every seed (ADR-0125 calls it `ripetitivo`); the game plays one seed of it. To change it, ask the author.
 */
const SOUNDS_KEPT_BY_THE_AUTHOR: Record<string, string[]> = { 'sound-effect-death': ['repetitive'] };
export const keptByTheAuthor = (id: string): string[] => SOUNDS_KEPT_BY_THE_AUTHOR[id] ?? [];
/** What the validator says of a program of the seed: nothing, or the defects of the author's choice. */
export const expectedModelErrors = (id: string): RegExp[] => keptByTheAuthor(id).map((defect) => new RegExp(`^models/${id}\.xml: suono ${italianName('solo-codice', defect)}: `));
