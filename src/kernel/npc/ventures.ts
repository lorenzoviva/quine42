// The ventures (T245d, ADR-0147; docs/design/comportamento-npc.md, section 3): the work of many towards a result one sees, days or
// months long. One file of the world, `world/ventures.json`, written only by the kernel (rule 8b: a wanderer acts in the world, never in
// the file), never sent to a client (it is in no list of `src/session/files.ts`), back with `R` as everything of the world.
// The progress is derived: the phase now is the first whose materials are not all brought or whose work is not done, so there is no
// counter to keep true. Pure: the kernel, the tests and the panel read it.

import { internalFields, internalName, internalVenture } from '../internalNames';
import { hash32, hashStr } from '../rng';
import { fillTemplate, SEED_SOCIETY, type SocietyData } from '../societydata';

export const VENTURES_FILE = 'world/ventures.json';
export const VENTURE_TYPES = ['construction', 'harvest', 'feast', 'research', 'reclamation', 'journey', 'election'] as const;
export type VentureType = (typeof VENTURE_TYPES)[number];
export type VentureState = 'active' | 'waiting' | 'stopped' | 'finished';
/** The trade of a role that takes anyone (T307b: internal, `qualunque` before). */
export const ANY_TRADE = 'any';

/** At most this many in a team, this many ventures open at once, this many kept once finished (the oldest finished go first). */
export const MAX_TEAM = 6;
export const MAX_OPEN = 12;
export const MAX_KEPT = 40;
/** A year of the world, in days, and the day of it the harvest begins (from `world.society`). */
export const YEAR_DAYS = SEED_SOCIETY.ventures.yearDays;
export const HARVEST_DAY = SEED_SOCIETY.ventures.harvest.day;
/** How long a harvest lasts at most, in days: then the season has passed. */
export const HARVEST_DAYS = SEED_SOCIETY.ventures.harvest.days;
/** How near the site one works, in tiles. */
export const SITE_REACH = 3.5;

export interface VenturePhase {
  name: string;
  /** What this phase needs brought (item id → how many). */
  materials: Record<string, number>;
  /** Seconds of work of one person. */
  work: number;
  /** The stage of the building once this phase is done (0..1, T245e). */
  stage: number;
}

export interface VentureRole {
  role: string;
  /** The program of a trade the role wants (`farmer`), or `any`. */
  job: string;
  count: number;
}

export interface VentureMember {
  name: string;
  role: string;
}

/** What a member does at the site of a harvest (a `gather` of a trade): the tile, what it gives, what it leaves. */
export interface VentureTask {
  tile: string;
  item: string;
  drop: string;
  duration: number;
  pose?: string;
}

export interface Venture {
  id: string;
  title: string;
  type: VentureType;
  state: VentureState;
  /** The place (`cx,cy`) and where the work is in it (the centre of the lot, in tiles). */
  chunk: string;
  spot: { x: number; y: number };
  /** A rebuilding: the lot of the place it stands on and the origin of its structure. */
  lot?: number;
  origin?: string;
  /** A new building: its box in the cells of the place, inclusive. */
  area?: { x0: number; y0: number; x1: number; y1: number };
  model?: string;
  concept?: string;
  class?: string;
  size?: string;
  seed?: number;
  yaw?: number;
  phases: VenturePhase[];
  roles: VentureRole[];
  brought: Record<string, number>;
  worked: number;
  team: VentureMember[];
  /** The day it began, the last day someone worked, the day it ended; the day after which it is over anyway (a harvest). */
  start: number;
  last: number;
  end?: number;
  expires?: number;
  task?: VentureTask;
  /** Stopped by a wanderer's action (T245g, the effect `venture`): nobody works at it until someone has it go on again. */
  halted?: boolean;
  /**
   * Where it came from: `regola:ricostruzione`, `regola:casa`, `regola:raccolto`; written by the Narrator (T245g) `trama:<id>` (a plot),
   * `referente` (the master in the corona), `azione` (a wanderer's «Altro…»).
   */
  born_from: string;
  card?: Record<string, unknown>;
}

const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown, n = 80) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined);
const counts = (v: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const [k, n] of Object.entries(v as Record<string, unknown>)) {
    const c = Math.floor(num(n));
    if (c > 0 && k.length <= 60 && k !== '__proto__') out[k] = Math.min(c, 100000);
  }
  return out;
};

/** One venture as the file says it, made right (a field out of range is clamped, one that is wrong drops the venture). Unknown fields stay. */
export function readVenture(raw: unknown, society: SocietyData = SEED_SOCIETY): Venture | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  // Values of the contract 0.2 (T307b), then fields of 0.3 (`luogo`, `squadra`, T308a): the migration ports the file, this a stray one.
  const r = internalFields('venture', internalVenture(raw as Record<string, unknown>));
  const id = str(r.id, 40);
  const luogo = str(r.chunk, 24);
  const rawType = typeof r.type === 'string' ? internalName('imprese', r.type) : r.type;
  const tipo = VENTURE_TYPES.includes(rawType as VentureType) ? (rawType as VentureType) : undefined;
  const posto = r.spot as { x?: unknown; y?: unknown } | undefined;
  if (!id || !luogo || !/^-?\d+,-?\d+$/.test(luogo) || !tipo || !posto || !Number.isFinite(posto.x) || !Number.isFinite(posto.y)) return undefined;
  const fasi = (Array.isArray(r.phases) ? r.phases : []).slice(0, 8).flatMap((f): VenturePhase[] => {
    const o = (f && typeof f === 'object' ? f : {}) as Record<string, unknown>;
    const nome = str(o.name, 40);
    return nome ? [{ name: nome, materials: counts(o.materials), work: Math.max(0, Math.min(1e6, num(o.work))), stage: Math.max(0, Math.min(1, num(o.stage, 1))) }] : [];
  });
  if (!fasi.length) return undefined;
  const ruoli = (Array.isArray(r.roles) ? r.roles : []).slice(0, MAX_TEAM).flatMap((x): VentureRole[] => {
    const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
    const ruolo = str(o.role, 30);
    const mestiere = str(o.job, 40);
    return ruolo ? [{ role: ruolo, job: mestiere ? internalName('mestieri', mestiere) : ANY_TRADE, count: Math.max(1, Math.min(MAX_TEAM, Math.floor(num(o.count, 1)))) }] : [];
  });
  const fallbackRole = society.words.ventures.workerRole;
  const squadra = (Array.isArray(r.team) ? r.team : []).slice(0, MAX_TEAM).flatMap((x): VentureMember[] => {
    const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
    const nome = str(o.name, 60);
    return nome ? [{ name: nome, role: str(o.role, 30) ?? fallbackRole }] : [];
  });
  const rawState = typeof r.state === 'string' ? internalName('imprese', r.state) : r.state;
  const stato = (['active', 'waiting', 'stopped', 'finished'] as const).find((s) => s === rawState) ?? 'active';
  const v: Venture = {
    ...(r as object),
    id,
    title: str(r.title, 80) ?? society.words.ventures.fallbackTitle,
    type: tipo,
    state: stato,
    chunk: luogo,
    spot: { x: Number(posto.x), y: Number(posto.y) },
    phases: fasi,
    roles: ruoli.length ? ruoli : [{ role: fallbackRole, job: ANY_TRADE, count: 3 }],
    brought: counts(r.brought),
    worked: Math.max(0, Math.min(1e7, num(r.worked))),
    team: squadra,
    start: Math.floor(num(r.start)),
    last: Math.floor(num(r.last, num(r.start))),
    born_from: str(r.born_from, 60) ?? 'regola',
  } as Venture;
  if (r.halted === true) v.halted = true;
  else delete v.halted;
  if (r.end !== undefined) v.end = Math.floor(num(r.end));
  if (r.expires !== undefined) v.expires = Math.floor(num(r.expires));
  return v;
}

export function readVentures(src: string | undefined, society: SocietyData = SEED_SOCIETY): Venture[] {
  if (!src) return [];
  try {
    const parsed = JSON.parse(src);
    const list = Array.isArray(parsed?.ventures) ? parsed.ventures : Array.isArray(parsed?.imprese) ? parsed.imprese : [];
    const seen = new Set<string>();
    return list.flatMap((x: unknown) => {
      const v = readVenture(x, society);
      if (!v || seen.has(v.id)) return [];
      seen.add(v.id);
      return [v];
    });
  } catch {
    // A file that does not read is no venture: the world stands, the next save writes it again.
    return [];
  }
}

export function writeVentures(list: readonly Venture[]): string {
  return JSON.stringify({ ventures: list }, null, 1) + '\n';
}

export interface VentureProgress {
  /** The phase now (its index; `fasi.length` when all are done). */
  fase: number;
  /** The stage of the last phase done: what one sees (0 when none is). */
  stadio: number;
  /** What the phase now still needs brought. */
  manca: Record<string, number>;
  /** Seconds of work the phase now still needs. */
  daLavorare: number;
  finita: boolean;
}

/** Materials and work up to a phase, summed: what being past it means. */
function upTo(v: Venture, k: number): { materiali: Record<string, number>; lavoro: number } {
  const materiali: Record<string, number> = {};
  let lavoro = 0;
  for (let i = 0; i <= k && i < v.phases.length; i++) {
    for (const [it, n] of Object.entries(v.phases[i].materials)) materiali[it] = (materiali[it] ?? 0) + n;
    lavoro += v.phases[i].work;
  }
  return { materiali, lavoro };
}

/** Where a venture is, from what was brought and worked: nothing else (the state of the work is the work itself). */
export function ventureProgress(v: Venture): VentureProgress {
  for (let k = 0; k < v.phases.length; k++) {
    const need = upTo(v, k);
    const manca: Record<string, number> = {};
    for (const [it, n] of Object.entries(need.materiali)) if ((v.brought[it] ?? 0) < n) manca[it] = n - (v.brought[it] ?? 0);
    if (Object.keys(manca).length || v.worked < need.lavoro) {
      return { fase: k, stadio: k > 0 ? v.phases[k - 1].stage : 0, manca, daLavorare: Math.max(0, need.lavoro - v.worked), finita: false };
    }
  }
  return { fase: v.phases.length, stadio: 1, manca: {}, daLavorare: 0, finita: true };
}

/** What may still be brought: what the phases still need in all (more is not taken). */
export function stillNeeded(v: Venture): Record<string, number> {
  const all = upTo(v, v.phases.length - 1).materiali;
  const out: Record<string, number> = {};
  for (const [it, n] of Object.entries(all)) if ((v.brought[it] ?? 0) < n) out[it] = n - (v.brought[it] ?? 0);
  return out;
}

/** Work counts only as far as the materials let it: up to the end of the last phase whose materials are all there. */
export function workAllowed(v: Venture): number {
  let allowed = 0;
  for (let k = 0; k < v.phases.length; k++) {
    const need = upTo(v, k);
    if (Object.entries(need.materiali).some(([it, n]) => (v.brought[it] ?? 0) < n)) break;
    allowed = need.lavoro;
  }
  return allowed;
}

/** Seconds of work added (never past what the materials allow, never backwards). The phases it closed, by index. */
export function addWork(v: Venture, seconds: number): number[] {
  if (!Number.isFinite(seconds) || seconds <= 0) return [];
  const before = ventureProgress(v).fase;
  v.worked = Math.max(v.worked, Math.min(v.worked + seconds, workAllowed(v)));
  const after = ventureProgress(v).fase;
  return Array.from({ length: after - before }, (_, i) => before + i);
}

/** Things brought (at most what is still needed). How many were taken; and the phases it closed (a phase with no work left). */
export function bring(v: Venture, item: string, n: number): { taken: number; closed: number[] } {
  const want = stillNeeded(v)[item] ?? 0;
  const taken = Math.max(0, Math.min(Math.floor(Number.isFinite(n) ? n : 0), want));
  if (!taken) return { taken: 0, closed: [] };
  const before = ventureProgress(v).fase;
  v.brought[item] = (v.brought[item] ?? 0) + taken;
  const after = ventureProgress(v).fase;
  return { taken, closed: Array.from({ length: after - before }, (_, i) => before + i) };
}

/**
 * The state one reads, derived: finished when every phase is done (or a harvest's season passed); stopped with nobody in the team;
 * waiting when the phase now lacks a material that neither the team nor the deposits have; else going on.
 */
export function ventureState(v: Venture, today: number, available: (item: string) => number): VentureState {
  const p = ventureProgress(v);
  if (p.finita || (v.expires !== undefined && today > v.expires)) return 'finished';
  if (!v.team.length || v.halted) return 'stopped';
  const missing = Object.keys(p.manca);
  if (missing.length && missing.every((it) => available(it) <= 0)) return 'waiting';
  return 'active';
}

/** Someone who could work: their name, the program of their trade, the place they belong to (`cx,cy`). */
export interface VentureCandidate {
  nome: string;
  mestiere?: string;
  luogo?: string;
}

const placeXY = (k: string | undefined) => {
  const m = k ? /^(-?\d+),(-?\d+)$/.exec(k) : null;
  return m ? [Number(m[1]), Number(m[2])] : undefined;
};

/**
 * The team, without calls (section 3.3): who is no longer there leaves; the roles left are filled by trade, then by nearness (the
 * same place, then the nearest), then by a draw of the seed of the universe for the name, never by the clock. Who is in another
 * venture open is not free. At most `MAX_TEAM`. Returns who joined and who left.
 */
export function fillTeam(v: Venture, candidates: readonly VentureCandidate[], busy: ReadonlySet<string>, seed: number): { joined: VentureMember[]; left: string[] } {
  const alive = new Map(candidates.map((c) => [c.nome, c]));
  const left = v.team.filter((m) => !alive.has(m.name)).map((m) => m.name);
  v.team = v.team.filter((m) => alive.has(m.name));
  const joined: VentureMember[] = [];
  const here = placeXY(v.chunk)!;
  const dist = (c: VentureCandidate) => {
    const p = placeXY(c.luogo);
    return p ? Math.max(Math.abs(p[0] - here[0]), Math.abs(p[1] - here[1])) : 99;
  };
  const taken = new Set(v.team.map((m) => m.name));
  for (const role of v.roles) {
    let have = v.team.filter((m) => m.role === role.role).length;
    if (have >= role.count) continue;
    const free = candidates
      .filter((c) => !taken.has(c.nome) && !busy.has(c.nome) && dist(c) <= 2)
      .map((c) => ({ c, fit: role.job === ANY_TRADE || c.mestiere === role.job ? 0 : 1, d: dist(c), h: hash32(seed, hashStr(c.nome), hashStr(v.id)) }))
      .sort((a, b) => a.fit - b.fit || a.d - b.d || a.h - b.h || (a.c.nome < b.c.nome ? -1 : 1));
    for (const { c } of free) {
      if (have >= role.count || v.team.length >= MAX_TEAM) break;
      const m = { name: c.nome, role: role.role };
      v.team.push(m);
      joined.push(m);
      taken.add(c.nome);
      have++;
    }
  }
  return { joined, left };
}

/** What a member does next (the kernel says it to `build`): bring a material they can get, work on the site, or harvest. */
export type VentureStep =
  | { does: 'carry'; item: string; x: number; y: number }
  | { does: 'work'; x: number; y: number; pose: string }
  | ({ does: 'gather'; x: number; y: number } & VentureTask);

/** Each member stands at their own spot around the site: the same spot for the same name. */
export function spotOf(v: Venture, nome: string): { x: number; y: number } {
  const i = Math.max(0, v.team.findIndex((m) => m.name === nome));
  const a = (i / Math.max(1, v.team.length)) * Math.PI * 2 + (hashStr(v.id) % 628) / 100;
  const r = v.area ? Math.max(1.5, Math.min(3, (v.area.x1 - v.area.x0 + 2) / 2)) : 2;
  return { x: v.spot.x + Math.cos(a) * r, y: v.spot.y + Math.sin(a) * r };
}

/** The next step of a member: undefined when there is nothing they can do now (they go back to their trade). */
export function nextStep(v: Venture, nome: string, has: (item: string) => number): VentureStep | undefined {
  if (!v.team.some((m) => m.name === nome)) return undefined;
  const p = ventureProgress(v);
  if (p.finita) return undefined;
  if (v.task) return { does: 'gather', x: v.spot.x, y: v.spot.y, ...v.task };
  const missing = Object.keys(p.manca);
  if (missing.length) {
    const item = missing.find((it) => has(it) > 0);
    return item ? { does: 'carry', item: item, x: v.spot.x, y: v.spot.y } : undefined;
  }
  const at = spotOf(v, nome);
  return { does: 'work', x: at.x, y: at.y, pose: 'work' };
}

/** The phases of a house rebuilt or built new (from `world.society`: materials, work, stages, small scale). */
export function housePhases(classe: string | undefined, size?: string, society: SocietyData = SEED_SOCIETY): VenturePhase[] {
  const house = society.ventures.house;
  // A small house (the class `building` of before, the Medium structure from the metre, T718) scales work and materials by `smallScale`.
  const k = classe === 'structure' && size !== 'medium' ? 1 : house.smallScale;
  const n = (x: number) => Math.max(1, Math.round(x * k));
  return house.phases.map((p) => ({
    name: p.name,
    materials: Object.fromEntries(Object.entries(p.materials).map(([it, count]) => [it, n(count)])),
    work: p.work > 0 ? n(p.work) : 0,
    stage: p.stage,
  }));
}

export const HOUSE_ROLES: VentureRole[] = SEED_SOCIETY.ventures.house.roles.map((r) => ({ ...r }));

export const HARVEST_ROLES: VentureRole[] = SEED_SOCIETY.ventures.harvest.roles.map((r) => ({ ...r }));

/** A new id, the same for the same origin: two kernels that see the same thing make the same venture. */
export function ventureId(origin: string): string {
  return `i-${(hashStr(origin) >>> 0).toString(36)}`;
}

/** The ventures open (not finished) of a place, or of all. */
export const openVentures = (list: readonly Venture[], luogo?: string) => list.filter((v) => v.state !== 'finished' && (!luogo || v.chunk === luogo));

/**
 * The ventures to keep: all the open ones and, of the finished, those that stand as buildings (a new house is the venture that built
 * it) and the last others, up to `MAX_KEPT`.
 */
export function pruneVentures(list: readonly Venture[]): Venture[] {
  const done = list.filter((v) => v.state === 'finished' && !v.area);
  const drop = new Set(done.slice(0, Math.max(0, done.length - MAX_KEPT)).map((v) => v.id));
  return list.filter((v) => !drop.has(v.id));
}

/** Seconds of the world in an hour of the world (`daySeconds / 24`, default 25 s for a 600 s day). */
export const HOUR_SECONDS = 25;
export const hourSeconds = (daySeconds = 600): number => (Number.isFinite(daySeconds) && daySeconds > 0 ? daySeconds / 24 : HOUR_SECONDS);

/** A line of the panel: what the phase now still needs, in words of the world (the names of the items from `name`, using the world's day). */
export function missingWords(v: Venture, name: (item: string) => string, daySeconds = 600, society: SocietyData = SEED_SOCIETY): string {
  const vw = society.words.ventures;
  const p = ventureProgress(v);
  if (p.finita) return vw.missingDone;
  const m = Object.entries(p.manca).map(([it, n]) => `${n} × ${name(it)}`);
  const w = p.daLavorare > 0 ? fillTemplate(vw.missingHours, { hours: Math.ceil(p.daLavorare / hourSeconds(daySeconds)) }) : '';
  return [...m, w].filter(Boolean).join(', ') || vw.missingNone;
}

/** A short text cut at a whole word (a phase's name the Narrator wrote too long). */
const words = (v: unknown, n: number): string | undefined => {
  const s = str(v, 200);
  if (!s || s.length <= n) return s;
  const cut = s.slice(0, n + 1).replace(/\s+\S*$/, '');
  return (cut || s.slice(0, n)).replace(/[\s,;:.]+$/, '');
};

/** A venture as the Narrator writes it (T245g, `venture.plan`): what it is and how it goes; where and who the kernel says. */
export interface VenturePlan {
  title: string;
  type: VentureType;
  /** A new building rises with it (only a construction): the kernel finds the free ground and the model. */
  building: boolean;
  concept?: string;
  phases: VenturePhase[];
  roles: VentureRole[];
}

/** What a plan may refer to: the items of the registry, those some trade brings, the programs of the trades. */
export interface VenturePlanWorld {
  items: ReadonlySet<string>;
  producible: ReadonlySet<string>;
  jobs: ReadonlySet<string>;
}

/** A venture of the Narrator: at most this many phases, materials a phase, things of one material, hours of work a phase (`daySeconds / 24`). */
export const PLAN_PHASES = 6;
export const PLAN_MATERIALS = 4;
export const PLAN_COUNT = 60;
export const PLAN_HOURS = 240;

/**
 * A plan of the Narrator checked by reference, as the programs of the trades are (rule 2): a type of the list that is not the harvest (the
 * calendar's), phases with a name, materials that are items of the registry that some trade brings (else the venture would wait for ever),
 * hours of work within the bounds, roles of the trades the universe has (or `any`), a team of at most `MAX_TEAM`. The stages of a building
 * are the kernel's: even steps up to 1. `none` when the Narrator says there is no common work to do.
 */
export function validateVenturePlan(raw: unknown, world: VenturePlanWorld, daySeconds = 600): { plan?: VenturePlan; none?: true; errors: string[] } {
  const hour = hourSeconds(daySeconds);
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (r.none === true) return { none: true, errors: [] };
  const errors: string[] = [];
  const title = str(r.title, 80);
  if (!title) errors.push('manca il titolo');
  const rawType = typeof r.type === 'string' ? internalName('imprese', r.type.trim().toLowerCase()) : undefined;
  const type = VENTURE_TYPES.find((t) => t === rawType);
  if (!type) errors.push(`«${String(r.type)}» non è un tipo di impresa (${VENTURE_TYPES.filter((t) => t !== 'harvest').join(', ')})`);
  else if (type === 'harvest') errors.push('il raccolto lo porta il calendario: scegli un altro tipo');
  const building = r.building === true && type === 'construction';
  const concept = str(r.concept, 60);
  if (building && !concept) errors.push('un edificio nuovo dice che cosa è (concept)');
  const list = Array.isArray(r.phases) ? r.phases : [];
  if (!list.length) errors.push('nessuna fase');
  if (list.length > PLAN_PHASES) errors.push(`più di ${PLAN_PHASES} fasi`);
  const phases = list.slice(0, PLAN_PHASES).map((f, i): VenturePhase => {
    const o = (f && typeof f === 'object' ? f : {}) as Record<string, unknown>;
    const name = words(o.name, 40);
    if (!name) errors.push(`fase ${i + 1}: senza nome`);
    const materials: Record<string, number> = {};
    const mats = Array.isArray(o.materials) ? o.materials : [];
    if (mats.length > PLAN_MATERIALS) errors.push(`fase ${i + 1}: più di ${PLAN_MATERIALS} materiali`);
    for (const m of mats.slice(0, PLAN_MATERIALS)) {
      const mo = (m && typeof m === 'object' ? m : {}) as Record<string, unknown>;
      const item = typeof mo.item === 'string' ? mo.item.trim() : '';
      if (!world.items.has(item)) errors.push(`fase ${i + 1}: «${item}» non è un oggetto del registro`);
      else if (!world.producible.has(item)) errors.push(`fase ${i + 1}: «${item}» non lo porta nessun mestiere del mondo`);
      const n = Math.floor(num(mo.count));
      if (n < 1 || n > PLAN_COUNT) errors.push(`fase ${i + 1}: ${item} in quantità fuori da 1-${PLAN_COUNT}`);
      if (item) materials[item] = (materials[item] ?? 0) + Math.max(1, Math.min(PLAN_COUNT, n || 1));
    }
    const hours = num(o.hours);
    if (!(hours >= 1 && hours <= PLAN_HOURS)) errors.push(`fase ${i + 1}: ore di lavoro fuori da 1-${PLAN_HOURS}`);
    const n = Math.min(list.length, PLAN_PHASES);
    return { name: name ?? `fase ${i + 1}`, materials, work: Math.round(Math.max(1, Math.min(PLAN_HOURS, hours || 1)) * hour), stage: building ? Math.round((0.2 + (0.8 * i) / Math.max(1, n - 1)) * 100) / 100 : 1 };
  });
  if (building && phases.length) phases[phases.length - 1].stage = 1;
  const roleList = Array.isArray(r.roles) ? r.roles : [];
  const roles: VentureRole[] = [];
  let team = 0;
  for (const x of roleList.slice(0, 4)) {
    const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
    const role = str(o.role, 30);
    const job = typeof o.job === 'string' && o.job.trim() ? internalName('mestieri', o.job.trim()) : ANY_TRADE;
    if (!role) {
      errors.push('un ruolo senza nome');
      continue;
    }
    if (job !== ANY_TRADE && !world.jobs.has(job)) errors.push(`il ruolo «${role}» vuole «${job}», che non è un mestiere del mondo (${[...world.jobs].join(', ')} o ${ANY_TRADE})`);
    const count = Math.max(1, Math.min(MAX_TEAM - team, Math.floor(num(o.count, 1))));
    if (count < 1 || team >= MAX_TEAM) continue;
    team += count;
    roles.push({ role, job, count });
  }
  if (!roles.length) errors.push('nessun ruolo');
  if (errors.length) return { errors };
  return { plan: { title: title!, type: type!, building, ...(building ? { concept } : {}), phases, roles }, errors };
}

/** What a plan says in the world: the fourth wall reads it before the venture is born (rule 0). */
export function venturePlanText(p: Pick<VenturePlan, 'title' | 'concept' | 'phases' | 'roles'>): string {
  return [p.title, p.concept ?? '', ...p.phases.map((f) => f.name), ...p.roles.map((r) => r.role)].filter(Boolean).join('\n');
}
