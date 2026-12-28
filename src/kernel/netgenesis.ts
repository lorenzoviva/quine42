// The Genesis of the nets and the kinds of net with the world on (T732, C10 of the chain of docs/design/catena-delle-scale.md §§ 6.3-6.4,
// 8.2; D3 B and D5 of T679; ADR-0398). The kinds of net of a world are a list that grows: a kind written does not change, a new one is
// added. The Genesis writes the first (`genesis.nets`), the director of the library one a land asks for and the world lacks (`library.net`),
// the Referente one the master asks for (`net.design`), `--rigenera reti` the first of a universe of before; always **within the author's
// premises for the setting** (`netPremises` of the seed's module `world.nets`: which levels, routes and strips its nets may have, how
// many kinds at most, and the seed's kinds of the setting, what the local models write and what stays where the Council's do not hold).
//
// Pure: what a kind is checked against (`netPremisesErrors`), how the Council's answer becomes a module (`assembleNet`, the kernel writes the
// manifest, rule 5), what the files of a kind are (`netModuleFiles`). Who asks and proves is `agents/nets.ts`; who writes is the kernel.

import { NET_LEVELS, NET_LIMITS, NET_PREFIX, NET_ROUTES, FIELD_ROUTES, SECTIONS, STRIPS, netErrors, type NetLevel, type StripKind, type Strip } from './worldnet';

/** The module of the seed that holds the author's premises for the nets of every setting. */
export const NET_PREMISES_MODULE = 'world.nets';
export const NET_PREMISES_PATH = `modules/${NET_PREMISES_MODULE}/manifest.json`;

/** The routes a premise may allow: the kernel's three, a program on the sheet of the district, along the rivers. */
export const PREMISE_ROUTES = [...NET_ROUTES, 'program', ...FIELD_ROUTES] as const;
export type PremiseRoute = (typeof PREMISE_ROUTES)[number];

/** A kind of net of the seed, as the premises keep it: the id and the name of its module, its `net`, its program where it has one. */
export interface SeedNet {
  id: string;
  name: string;
  net: Record<string, unknown>;
  xml?: string;
  /** A world of the setting always has it (T831: a town its sewers): the kernel adds it where the Council left it out, over the kinds asked. */
  always?: boolean;
}

/** The author's premises for the nets of a setting. */
export interface NetPremises {
  /** How many kinds of net a world of the setting has at most (within `NET_LIMITS.types`). */
  types: number;
  levels: readonly NetLevel[];
  routes: readonly PremiseRoute[];
  strips: readonly StripKind[];
  /** The seed's kinds of the setting: the local models' answer, and what stays where the Council's answer does not hold. */
  seed: readonly SeedNet[];
}

/**
 * The premises of a world whose setting says none (a theme written by hand, a universe of before T732): on the ground and under it, every
 * route and strip, six kinds at most, and no kind of the seed (nothing is written in its place: the world has a net less, never a broken one).
 */
export const DEFAULT_NET_PREMISES: NetPremises = { types: 6, levels: ['ground', 'under'], routes: PREMISE_ROUTES, strips: STRIPS, seed: [] };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const NAME_MAX = NET_LIMITS.text;

/** Why the premises of one setting are written badly (the validator's, rule 2). */
export function onePremisesErrors(raw: unknown, at: string): string[] {
  if (!isObj(raw)) return [`${at}: un oggetto { types, levels, routes, strips, seed }`];
  const out: string[] = [];
  if (!Number.isInteger(raw.types) || (raw.types as number) < 1 || (raw.types as number) > NET_LIMITS.types) out.push(`${at}.types: quanti tipi di rete al più, un intero da 1 a ${NET_LIMITS.types}`);
  const list = (k: string, allowed: readonly string[]) => {
    const v = raw[k];
    if (!Array.isArray(v) || !v.length || v.some((x) => !allowed.includes(x as string))) out.push(`${at}.${k}: una lista non vuota fra ${allowed.join(', ')}`);
  };
  list('levels', NET_LEVELS);
  list('routes', PREMISE_ROUTES);
  list('strips', STRIPS);
  if (!Array.isArray(raw.seed) || raw.seed.length > NET_LIMITS.types) out.push(`${at}.seed: i tipi di rete del seme dell'ambientazione, una lista di al più ${NET_LIMITS.types}`);
  else {
    const ids = new Set<string>();
    raw.seed.forEach((s, k) => {
      if (!isObj(s) || typeof s.id !== 'string' || !s.id.startsWith(NET_PREFIX) || typeof s.name !== 'string' || !s.name.trim() || !isObj(s.net)) out.push(`${at}.seed[${k}]: { id: net.<nome>, name, net }`);
      else {
        if (ids.has(s.id)) out.push(`${at}.seed[${k}]: ${s.id} due volte`);
        ids.add(s.id);
        for (const e of netErrors(s.net)) out.push(`${at}.seed[${k}] (${s.id}): ${e}`);
        if (s.always !== undefined && typeof s.always !== 'boolean') out.push(`${at}.seed[${k}].always: true o false`);
        if (s.xml !== undefined && typeof s.xml !== 'string') out.push(`${at}.seed[${k}].xml: il testo del programma del tracciato`);
      }
    });
    if (!out.length && Number.isInteger(raw.types) && raw.seed.length > (raw.types as number)) out.push(`${at}.seed: più tipi (${raw.seed.length}) di quanti le premesse ne ammettono (${raw.types})`);
  }
  // The seed's kinds keep their own premises.
  if (!out.length) for (const s of raw.seed as SeedNet[]) for (const e of netPremisesErrors(raw as unknown as NetPremises, s.net)) out.push(`${at}.seed (${s.id}): ${e}`);
  return out;
}

/** Why the premises of the nets (`netPremises` of the module, setting → premises) are written badly. */
export function netPremisesFieldErrors(raw: unknown): string[] {
  if (!isObj(raw) || !Object.keys(raw).length || Object.keys(raw).length > 16) return ['netPremises: un oggetto ambientazione → premesse delle reti, al più 16'];
  const out: string[] = [];
  for (const [k, v] of Object.entries(raw)) {
    if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(k)) out.push(`netPremises.${k}: il nome di un'ambientazione (minuscole, cifre, trattini)`);
    out.push(...onePremisesErrors(v, `netPremises.${k}`));
  }
  return out;
}

/**
 * The premises of the nets of a setting, read without trusting the files: the setting's of the module `world.nets` where they hold; else the
 * kernel's (`DEFAULT_NET_PREMISES`), with no kind of the seed. `own` says whether they are the author's.
 */
export function netPremisesOf(files: Readonly<Record<string, string>>, setting: string | undefined): NetPremises & { own: boolean } {
  const text = files[NET_PREMISES_PATH];
  if (setting && text) {
    try {
      const raw = (JSON.parse(text) as { netPremises?: Record<string, unknown> }).netPremises;
      const mine = raw && isObj(raw) && Object.prototype.hasOwnProperty.call(raw, setting) ? raw[setting] : undefined;
      if (mine !== undefined && !onePremisesErrors(mine, setting).length) return { ...(mine as unknown as NetPremises), own: true };
    } catch {
      /* a manifest that does not read leaves the kernel's premises */
    }
  }
  return { ...DEFAULT_NET_PREMISES, own: false };
}

/**
 * The seed's kinds of the setting a world always has and this one has not (`always`, T831), in their order: none where the world has one of that
 * id, or one on the same way at the same level (its own sewers, whatever they are called).
 */
export function dueNets(p: Pick<NetPremises, 'seed'>, have: ReadonlyArray<{ id: string; level?: unknown; route?: unknown }>): SeedNet[] {
  return p.seed.filter((s) => s.always === true && !have.some((h) => h.id === s.id || ((h.level ?? 'ground') === (s.net.level ?? 'ground') && premiseRouteOf(h.route) === premiseRouteOf(s.net.route))));
}

/** The strips of a section said by name or spelled, or undefined where it is neither. */
function stripsOf(raw: unknown): StripKind[] | undefined {
  if (typeof raw === 'string') return Object.prototype.hasOwnProperty.call(SECTIONS, raw) ? SECTIONS[raw].map((s) => s.strip) : undefined;
  if (!Array.isArray(raw)) return undefined;
  return (raw as Strip[]).map((s) => (isObj(s) ? (s.strip as StripKind) : ('' as StripKind)));
}

/** The route of a kind as the premises name it. */
export const premiseRouteOf = (route: unknown): PremiseRoute | undefined => (isObj(route) ? 'program' : (PREMISE_ROUTES as readonly unknown[]).includes(route ?? 'wards') ? ((route ?? 'wards') as PremiseRoute) : undefined);

/** Why a kind of net (its `net`) is outside the premises of its setting, in the words the Council reads; empty where it is inside. */
export function netPremisesErrors(p: Pick<NetPremises, 'levels' | 'routes' | 'strips'>, raw: unknown): string[] {
  if (!isObj(raw)) return ['net: un oggetto'];
  const out: string[] = [];
  const level = (raw.level ?? 'ground') as NetLevel;
  if (!p.levels.includes(level)) out.push(`net.level: in questo mondo una rete sta ${p.levels.join(', ')}, non ${String(level)}`);
  const route = premiseRouteOf(raw.route);
  if (route && !p.routes.includes(route)) out.push(`net.route: in questo mondo il tracciato è uno tra ${p.routes.join(', ')}, non ${route}`);
  const sections: Array<[string, unknown]> = [['section', raw.section], ['narrow', raw.narrow], ['station', raw.station], ...(isObj(raw.shared) ? Object.entries(raw.shared).map(([k, v]): [string, unknown] => [`shared.${k}`, v]) : [])];
  for (const [k, v] of sections) {
    if (v === undefined) continue;
    const strips = stripsOf(v) ?? [];
    const bad = [...new Set(strips.filter((s) => !p.strips.includes(s)))];
    if (bad.length) out.push(`net.${k}: in questo mondo le fasce sono ${p.strips.join(', ')}; non ${bad.join(', ')}`);
  }
  return out;
}

// --- The answer of the Council, made a module --------------------------------------------------------------------------------------

/** A kind of net as the Council answers it (`netSchema`): flat fields, the kernel assembles the manifest. */
export interface NetAnswer {
  key?: unknown;
  name?: unknown;
  rank?: unknown;
  level?: unknown;
  route?: unknown;
  /** A kind between the wards (`wards`, `line`) on the ground that leaves the borders out of town (T744): its ways follow the land. */
  offGrid?: unknown;
  along?: unknown;
  section?: unknown;
  station?: unknown;
  slope?: unknown;
  radius?: unknown;
  every?: unknown;
  density?: unknown;
  bridge?: unknown;
  viaduct?: unknown;
  tunnel?: unknown;
  spots?: unknown;
  /** A net off the ground: its levels from the ground (T735: a gallery under the street a body walks is 7 under it, a railway under that 14;
   * T740: a line on its masts 16 over it); over it, every how many tiles a mast. */
  offset?: unknown;
  supports?: unknown;
  /**
   * A line of rails, on the ground or in a gallery (T851): its trains (T738), one every so many seconds, of so many cars, and what runs there in the words of the world
   * (T770): the module is the library's, and the kernel's to write (`service.vehicle`, `service.coach`).
   */
  runs?: unknown;
  cars?: unknown;
  ride?: unknown;
  note?: unknown;
}

/** The id of the module of a kind from the key the Council gave (English, lower case): `net.<key>`, a simple name; undefined where none is left. */
export function netIdOf(key: unknown): string | undefined {
  if (typeof key !== 'string') return undefined;
  const k = key.normalize('NFD').toLowerCase().replace(/^net\./, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/g, '');
  return k ? `${NET_PREFIX}${k}` : undefined;
}

/**
 * The module of a kind of net from the Council's answer (rule 5: the kernel assembles the manifest, its shape guaranteed): the fields it
 * knows copied as they are (the validator and the proof judge them), a net along the rivers on the field. Undefined without an id or a name.
 */
export function assembleNet(a: NetAnswer): SeedNet | undefined {
  const id = netIdOf(a.key);
  const name = typeof a.name === 'string' ? a.name.trim().slice(0, NAME_MAX) : '';
  if (!id || !name) return undefined;
  const net: Record<string, unknown> = { rank: a.rank, route: a.route ?? 'wards', section: a.section, slope: a.slope };
  if (a.route === 'bank') net.support = 'field';
  // Off the grid out of town (T744): only what runs between the wards on the ground; the validator says the rest.
  if (a.offGrid === true && (a.route === 'wards' || a.route === 'line') && (a.level === undefined || a.level === 'ground' || a.level === '')) net.support = 'field';
  if (a.level !== undefined && a.level !== 'ground' && a.level !== '') net.level = a.level;
  if (a.route === 'bank' && a.along !== undefined && a.along !== '') net.along = a.along;
  if (a.station !== undefined && a.station !== '') net.station = a.station;
  for (const k of ['radius', 'every'] as const) if (typeof a[k] === 'number' && (a[k] as number) > 0) net[k] = a[k];
  // Off the ground (T740): how far from it; over it, its masts.
  if (net.level !== undefined && typeof a.offset === 'number' && a.offset !== 0) net.offset = a.offset;
  if (net.level === 'above' && typeof a.supports === 'number' && a.supports > 0) net.supports = { every: a.supports };
  if (a.density === 'every' || a.density === 'sparse') net.density = a.density;
  // The trains of a line (T738), said in seconds and cars; none where it says none (the validator says where a service may be).
  if (typeof a.runs === 'number' && a.runs > 0) net.service = { every: a.runs, ...(typeof a.cars === 'number' && a.cars > 0 ? { cars: a.cars } : {}), ...(typeof a.ride === 'string' && a.ride.trim() ? { ride: a.ride.trim().slice(0, NET_LIMITS.ride).trim() } : {}) };
  const works: Record<string, unknown> = {};
  for (const k of ['bridge', 'viaduct', 'tunnel'] as const) if (typeof a[k] === 'number') works[k] = a[k];
  if (Object.keys(works).length) net.works = works;
  // The spots of the bank by their place alone: the name a thing of the library says it is made for is the kernel's (`bank.<place>`).
  const spots = Array.isArray(a.spots) ? [...new Set(a.spots.map((x) => (typeof x === 'string' ? x : x && typeof x === 'object' ? (x as { spot?: unknown }).spot : undefined)).filter((x): x is string => typeof x === 'string'))] : [];
  if (a.route === 'bank' && spots.length) net.spots = spots.slice(0, NET_LIMITS.spots).map((spot) => ({ spot, name: `bank.${spot}` }));
  return { id, name, net };
}

/** The answer of a kind of the seed (what the local models give): its fields flat, as the Council would answer. */
export function seedAnswer(s: SeedNet): NetAnswer {
  const n = s.net;
  const works = isObj(n.works) ? n.works : {};
  return {
    key: s.id.slice(NET_PREFIX.length),
    name: s.name,
    rank: n.rank,
    ...(n.level !== undefined ? { level: n.level } : {}),
    route: n.route,
    ...(n.support === 'field' && (n.route === 'wards' || n.route === 'line') ? { offGrid: true } : {}),
    ...(n.along !== undefined ? { along: n.along } : {}),
    section: n.section,
    ...(n.station !== undefined ? { station: n.station } : {}),
    slope: n.slope,
    ...(n.radius !== undefined ? { radius: n.radius } : {}),
    ...(n.every !== undefined ? { every: n.every } : {}),
    ...(n.offset !== undefined ? { offset: n.offset } : {}),
    ...(n.density !== undefined ? { density: n.density } : {}),
    ...(works.bridge !== undefined ? { bridge: works.bridge } : {}),
    ...(works.viaduct !== undefined ? { viaduct: works.viaduct } : {}),
    ...(works.tunnel !== undefined ? { tunnel: works.tunnel } : {}),
    ...(Array.isArray(n.spots) && n.spots.length ? { spots: n.spots.map((x) => (x && typeof x === 'object' ? (x as { spot?: unknown }).spot : x)) } : {}),
    ...(n.offset !== undefined ? { offset: n.offset } : {}),
    ...(isObj(n.supports) && n.supports.every !== undefined ? { supports: n.supports.every } : {}),
    ...(isObj(n.service) && n.service.every !== undefined ? { runs: n.service.every } : {}),
    ...(isObj(n.service) && n.service.cars !== undefined ? { cars: n.service.cars } : {}),
    ...(isObj(n.service) && n.service.ride !== undefined ? { ride: n.service.ride } : {}),
  };
}

/** The files of the module of a kind of net (its manifest, its program where it has one), as the kernel writes them. */
export function netModuleFiles(s: SeedNet, origin: string, description?: string): Record<string, string> {
  const dir = `modules/${s.id}/`;
  const route = s.net.route;
  const out: Record<string, string> = {
    [`${dir}manifest.json`]: JSON.stringify({ id: s.id, name: s.name, kind: 'data', version: '0.1.0', origin, description: (description ?? s.name).slice(0, 200), net: s.net }, null, 2) + '\n',
  };
  if (isObj(route) && typeof route.program === 'string' && s.xml) out[`${dir}${route.program}`] = s.xml;
  return out;
}

/**
 * The service the author's premises of a setting learnt to give a line under the ground (T851, ADR-0464), for the kinds a world already has: `was`, the
 * module of the premises as the universe had it, `now`, as it is given it. Of the seed's kinds that run there since, the world's on the same way at the
 * same level that says none has the same service (how often, how many cars, what runs there): nothing a place signed. Once, with the premises that bring
 * it: a line born knowing them that says none has none, and one the master takes it away from stays without. The files that change.
 */
export function newServices(files: Readonly<Record<string, string>>, was: string | undefined, now: string | undefined, setting: string | undefined): Record<string, string> {
  if (now === undefined || was === now) return {};
  const lines = (text: string | undefined) => netPremisesOf(text === undefined ? {} : { [NET_PREMISES_PATH]: text }, setting).seed.filter((s) => isObj(s.net.service) && (s.net.level ?? 'ground') !== 'ground');
  const same = (a: Record<string, unknown>, b: Record<string, unknown>) => a.level === b.level && premiseRouteOf(a.route) === premiseRouteOf(b.route);
  const had = lines(was), news = lines(now).filter((s) => !had.some((h) => same(h.net, s.net)));
  const out: Record<string, string> = {};
  for (const id of news.length ? netIdsOf(files) : []) {
    const path = `modules/${id}/manifest.json`;
    let man: { net?: unknown } | undefined;
    try {
      man = JSON.parse(files[path]) as { net?: unknown };
    } catch {
      continue;
    }
    const net = man?.net;
    if (!isObj(net) || net.service !== undefined) continue;
    const from = news.find((s) => same(s.net, net));
    const served = from && { ...net, service: { ...(from.net.service as Record<string, unknown>) } };
    // Never one the validator would refuse (a line with no platforms: nobody would get on).
    if (served && !netErrors(served).length) out[path] = JSON.stringify({ ...man, net: served }, null, 2) + '\n';
  }
  return out;
}

/** The ids of the kinds of net a universe has (its modules `net.<name>` with a manifest), in order. */
export function netIdsOf(files: Readonly<Record<string, string>>): string[] {
  const out: string[] = [];
  for (const p of Object.keys(files)) {
    const m = /^modules\/(net\.[^/]+)\/manifest\.json$/.exec(p);
    if (m) out.push(m[1]);
  }
  return out.sort();
}

/** The routes of the seed's kinds and of the world's that are of the ground: what a land asks for (`netsLacking`). */
export const ASKED_ROUTES = ['wards', 'grid'] as const;
export type AskedRoute = (typeof ASKED_ROUTES)[number];
