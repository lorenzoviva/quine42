// What the wind carries (T551, C7 of docs/design/terreno-ricco.md, ADR-0294): one primitive at two levels, both hung on the world's wind
// (ADR-0255, `wind.ts`).
//
// 1. The particles, only how the world looks: what the wind takes from a terrain or from its cover (the leaves of a wood, the pollen and the
//    fluff of a meadow, the chaff of the ripe wheat, the dust of a beaten track, the sand of a dune, the snow of a frosted height, and the
//    spray where the waves break on a shore). A terrain says it (`TerrainDef.windborne`), a kind of its cover too (`CoverKind.windborne`:
//    how the cover of T545 declares its particles); every client draws them from the coarse view of the wind it already has, many, as
//    instances, with a cap measured on the frame (`src/render/windborne.ts`). Never in the state, never on the wire, never in a plan.
// 2. The things, physical: a thing of the world the wind moves (a tumbleweed), `physics.drift` 0-1, which the Physicist writes for what is
//    light and dry. The kernel steps them (`Kernel.driftTick`): few, under a cap, nearest the wanderers, on the server in a multiplayer game, as
//    every entity. A terrain may say which thing the wind rolls over it (`{ module, rate }` in its `windborne`): the kernel puts a few of them
//    on every place of it, from the seed, as it puts the capsule on a landing, never in the plan.
//
// Unsaid (no field), what a terrain's name says (`windborneByName`, as the cover by the name of T546: the universes of before take it without
// a call, never written to disk); an empty list says none. Pure and lean, without imports: the renderer, the validator and the cover (which
// the worker of the ground imports) read it.


// --- The particles ---------------------------------------------------------------------------------------------------------------

/** What the wind may take from a terrain or a cover as particles: each kind is drawn its own way on the client (size, fall, flutter). */
export const PARTICLE_KINDS = ['leaf', 'petal', 'pollen', 'fluff', 'chaff', 'dust', 'sand', 'snow', 'spray'] as const;
export type ParticleKind = (typeof PARTICLE_KINDS)[number];

/**
 * One thing the wind takes from a terrain or a cover: particles of a `kind` (only how it looks, with an optional `color`), or, of a terrain
 * only, a thing of the world (`module`, a module whose physics drifts). `rate` 0-1: how much of it, at a full wind.
 */
export interface Windborne {
  kind?: ParticleKind;
  module?: string;
  rate: number;
  color?: string;
}

/** At most three a terrain, two a kind of cover; the rate within 0-1 in steps of 0.05, 0.5 when it is not said. */
export const WINDBORNE_LIMITS = { terrain: 3, cover: 2, rate: [0, 1] as const, step: 0.05, rate0: 0.5 } as const;

const HEX = /^#[0-9a-fA-F]{6}$/;
const MODULE_ID = /^[a-z0-9][a-z0-9_.:-]{0,79}$/i;
const isKind = (v: unknown): v is ParticleKind => typeof v === 'string' && (PARTICLE_KINDS as readonly string[]).includes(v);
const roundRate = (r: number) => Number((Math.round(r / WINDBORNE_LIMITS.step) * WINDBORNE_LIMITS.step).toFixed(2));

/**
 * What a terrain (`things` true) or a kind of cover (`things` false) says the wind takes, without trusting it: entries with one particle
 * kind the kernel knows or (a terrain only) a module's id, a finite rate clamped to its range (0.5 unsaid), a colour `#rrggbb` of particles
 * kept where it is one; the first of a kind or a module kept, those at 0 and those past the limit dropped. `null` where it says none (an
 * empty list), undefined where what is there is not a list (then the name says it).
 */
export function readWindborne(raw: unknown, things = true): Windborne[] | null | undefined {
  if (!Array.isArray(raw)) return undefined;
  const max = things ? WINDBORNE_LIMITS.terrain : WINDBORNE_LIMITS.cover;
  const out: Windborne[] = [];
  for (const e of raw) {
    if (out.length >= max) break;
    if (!e || typeof e !== 'object' || Array.isArray(e)) continue;
    const { kind, module, rate, color } = e as Record<string, unknown>;
    const particle = isKind(kind);
    const thing = things && typeof module === 'string' && MODULE_ID.test(module);
    if (particle === thing) continue;
    const r = rate === undefined ? WINDBORNE_LIMITS.rate0 : typeof rate === 'number' && Number.isFinite(rate) ? Math.min(1, Math.max(0, roundRate(rate))) : undefined;
    if (r === undefined || r <= 0) continue;
    if (out.some((o) => (particle ? o.kind === kind : o.module === module))) continue;
    if (particle) out.push({ kind: kind as ParticleKind, rate: r, ...(typeof color === 'string' && HEX.test(color) ? { color: color.toLowerCase() } : {}) });
    else out.push({ module: module as string, rate: r });
  }
  return out.length ? out : null;
}

/** What is wrong with what a terrain (`where` 'tile') or a kind of its cover ('cover') says the wind takes (the validator); nothing if it is good. */
export function windborneErrors(code: string, raw: unknown, where: 'tile' | 'cover' = 'tile', liquid = false): string[] {
  if (raw === undefined) return [];
  const at = where === 'tile' ? `tile "${code}": windborne` : `tile "${code}": cover.windborne`;
  if (!Array.isArray(raw)) return [`${at} è un elenco di {kind, rate} o {module, rate}`];
  const errors: string[] = [];
  const max = where === 'tile' ? WINDBORNE_LIMITS.terrain : WINDBORNE_LIMITS.cover;
  if (raw.length > max) errors.push(`${at} al più ${max} voci`);
  const seen = new Set<string>();
  for (const e of raw) {
    if (!e || typeof e !== 'object' || Array.isArray(e)) {
      errors.push(`${at}: ogni voce è {kind, rate} o {module, rate}`);
      continue;
    }
    const { kind, module, rate, color } = e as Record<string, unknown>;
    if (kind !== undefined && module !== undefined) errors.push(`${at}: una voce dice kind o module, non entrambi`);
    else if (kind !== undefined) {
      if (!isKind(kind)) errors.push(`${at}: kind è uno tra ${PARTICLE_KINDS.join(', ')}`);
      else if (kind === 'spray' && where === 'tile' && !liquid) errors.push(`${at}: spray solo su un liquido (gli spruzzi dove l'onda rompe sulla riva)`);
      if (color !== undefined && (typeof color !== 'string' || !HEX.test(color))) errors.push(`${at}: color è #rrggbb`);
    } else if (module !== undefined) {
      if (where === 'cover') errors.push(`${at}: una cosa del mondo (module) solo sul terreno, non sulla copertura`);
      else if (typeof module !== 'string' || !MODULE_ID.test(module)) errors.push(`${at}: module è l'id di un modulo`);
      if (color !== undefined) errors.push(`${at}: color solo per le particelle`);
    } else errors.push(`${at}: ogni voce dice kind (le particelle) o module (una cosa che il vento porta)`);
    const key = String(kind ?? module);
    if (seen.has(key)) errors.push(`${at} nomina «${key}» due volte`);
    seen.add(key);
    if (rate !== undefined && (typeof rate !== 'number' || !Number.isFinite(rate) || rate < 0 || rate > 1)) errors.push(`${at}: rate fra 0 e 1`);
  }
  return errors;
}

// --- The repair by the name ----------------------------------------------------------------------------------------------------------

/** The seed's thing the wind rolls (T551): what the name of an arid terrain gives, where the universe has it. */
export const TUMBLEWEED = 'object.tumbleweed';

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** What keeps a ground from giving its dust: the paved, which the wind does not lift. */
const PAVED = /asfalt|lastric|selciat|marciapied|pavimentat|cement|\bpavement|asphalt|\btarmac|cobble|sidewalk|\bpaved/;

/** Water that does not break on a shore: a river, a lake, a pond, a marsh (the spray is the sea's). */
const STILL_WATER = /fium|torrent|ruscell|\brio\b|\blag[oh]|stagn|palud|\bpozz|canal|\briver|\bstream|\bbrook|\blake|\bpond|\bmarsh|\bswamp|\bcanal/;
const SEA = /\bmar[ei]\b|marin|ocean|onde|scogli|costa|laguna|\bsea\b|\bsurf|\bwaves?\b|\bshore|\bcoast|\blagoon|\breef/;

/** The kinds of particles a terrain's name says (it and en, accents off), in order: the first that says it wins. */
const BY_NAME: ReadonlyArray<{ words: RegExp; out: readonly Windborne[]; layers?: readonly string[] }> = [
  { words: /\bgran[oi]\b|frument|\bspig|\bmess[ei]\b|\borz[oi]\b|segale|\bwheat|cornfield|\bbarley|\brye\b|grain field|stoppi|\bstubble/, out: [{ kind: 'chaff', rate: 0.5 }] },
  { words: /\bfior|fiorit|ciliegi|mandorl|frutteto|\bpesch|\bflower|blossom|\bpetal|orchard|cherry/, out: [{ kind: 'petal', rate: 0.45 }], layers: ['vegetation', 'ground'] },
  { words: /\bnev[ei]|nevos|ghiacc|\bbrin[ae]\b|\bgel[oa]\b|\bsnow|\bice\b|\bicy\b|\bfrost|glacier/, out: [{ kind: 'snow', rate: 0.5 }], layers: ['vegetation', 'ground'] },
  { words: /\bbosc|sottobosc|forest|\bselv|\bmacchi[ae]\b|pioppi|faggi|querc|castagn|\bbetull|ceppai|arbust|\bwoods?\b|woodland|\bthicket|\bgrove|\bcopse|\bshrub/, out: [{ kind: 'leaf', rate: 0.4 }], layers: ['vegetation', 'ground'] },
  { words: /\bsabbi|\bdun[ae]\b|desert|arenil|spiagg|\bsand|\bbeach|\bdunes?\b/, out: [{ kind: 'sand', rate: 0.45 }] },
  { words: /\bprat[oi]|prateri|\berb[ae]\b|erbos|pascol|steppa|savan|\bmeadow|\bgrass|\blawn|\bpastur|\bprairie|\bsteppe/, out: [{ kind: 'pollen', rate: 0.25 }, { kind: 'fluff', rate: 0.15 }] },
  { words: /sterrat|polver|battut|\bpista\b|tratturo|mulattier|sentier|\barat[oa]\b|\bdust|\bdirt\b|\btracks?\b|\btrails?\b|\bpaths?\b|plou?ghed|plowed|\bash(es)?\b|cener/, out: [{ kind: 'dust', rate: 0.3 }] },
];

/** The names of an arid ground, over which the wind rolls the seed's tumbleweeds. */
const ARID = /desert|steppa|steppe|prateri|prairie|\barid|brull|sterpaglia|sterpi|badland|\bscrub|\bmesa\b|\bwasteland/;

/** What a terrain says to what the wind takes from it. */
export interface WindyTerrain {
  name?: unknown;
  id?: unknown;
  layer?: unknown;
  solid?: unknown;
  cross?: unknown;
  depth?: unknown;
  windborne?: unknown;
  cover?: unknown;
}

/** How a body crosses a terrain, as `crossingOf` (nature.ts) says it: here without its imports, the worker of the ground reads this file. */
const crossing = (t: WindyTerrain): 'walk' | 'swim' | 'none' => (t.layer === 'void' ? 'none' : t.solid === false ? 'walk' : t.cross === 'swim' && t.layer === 'liquid' ? 'swim' : 'none');

const nameOf = (t: WindyTerrain): string => fold([t.name, t.id].filter((s): s is string => typeof s === 'string').join(' '));

/**
 * What the wind takes from a terrain by its name (T551, as the cover by the name of T546): the water one swims that is the sea (deep, a reef,
 * a name of the sea; never a river nor a lake) its spray at the shore; the ground one walks and the vegetation the particles their words say
 * (a wood its leaves, a meadow its pollen, the wheat its chaff, the sand, the snow, the dust of an unpaved track); an arid ground the seed's
 * tumbleweed too, where `has` says the universe has it. Undefined where the name says nothing. Fresh copies.
 */
export function windborneByName(t: WindyTerrain | undefined, has: (module: string) => boolean = () => false): Windborne[] | undefined {
  if (!t) return undefined;
  const words = nameOf(t);
  const cross = crossing(t);
  if (cross === 'swim') {
    if (STILL_WATER.test(words) && !SEA.test(words)) return undefined;
    // As `terrainPhysics` reads it: deep where it says nothing.
    const depth = t.depth === 'shallow' || t.depth === 'reef' ? t.depth : 'deep';
    return SEA.test(words) || depth === 'deep' || depth === 'reef' ? [{ kind: 'spray', rate: 0.6 }] : undefined;
  }
  const layer = typeof t.layer === 'string' ? t.layer : t.solid === false ? 'ground' : undefined;
  if (layer !== 'ground' && layer !== 'vegetation') return undefined;
  const out: Windborne[] = [];
  if (!PAVED.test(words)) {
    const hit = BY_NAME.find((k) => k.words.test(words) && (k.layers ?? ['ground']).includes(layer));
    if (hit) out.push(...hit.out.map((w) => ({ ...w })));
  }
  if (layer === 'ground' && cross === 'walk' && ARID.test(words) && has(TUMBLEWEED)) out.push({ module: TUMBLEWEED, rate: 0.5 });
  return out.length ? out : undefined;
}

/** What the wind takes from a kind of cover by its program's id (T551): a shrub its leaves, a tuft its fluff, the wheat its chaff. */
const COVER_BY_MODEL: ReadonlyArray<{ words: RegExp; out: Windborne }> = [
  { words: /wheat|grano|spig|barley|orz/, out: { kind: 'chaff', rate: 0.4 } },
  { words: /flower|fior|blossom|petal/, out: { kind: 'petal', rate: 0.4 } },
  { words: /shrub|bush|arbust|cespugl|leaf|foglie|leaves|fern|felc/, out: { kind: 'leaf', rate: 0.3 } },
  { words: /tuft|grass|erba|ciuff|reed|cann/, out: { kind: 'fluff', rate: 0.15 } },
];

// --- What a terrain sheds, as the renderer and the kernel read it ------------------------------------------------------------------

/** One kind of particles of a terrain: how many a tile a second at a full wind (`rate`), at the shore only (the spray), its colour. */
export interface ShedParticle {
  kind: ParticleKind;
  rate: number;
  color?: string;
  shore: boolean;
  /** From the cover (the tufts, the shrubs on the tile), not from the terrain itself. */
  cover: boolean;
}

/** What a terrain gives the wind: its particles (only how it looks) and its things (the kernel puts them on its places). */
export interface Shedding {
  particles: ShedParticle[];
  things: Array<{ module: string; rate: number }>;
}

const NONE: Shedding = { particles: [], things: [] };

/**
 * What the wind takes from a terrain (T551): what it says (`windborne`; an empty list: none) or, unsaid, what its name says; and from each
 * kind of its cover (`cover`, as `coverOf` reads it: only the ground one walks has one) what it says or its program's id says, weighted by
 * how dense it grows (two a tile or more: all of it). The spray only of a liquid, at its shore.
 */
export function sheddingOf(t: WindyTerrain | undefined, cover: ReadonlyArray<{ model: string; density: number; windborne?: unknown }> | undefined, has: (module: string) => boolean = () => false): Shedding {
  if (!t) return NONE;
  const said = readWindborne(t.windborne, true);
  const own = said === undefined ? windborneByName(t, has) ?? [] : said ?? [];
  const liquid = crossing(t) === 'swim' || t.layer === 'liquid';
  const particles: ShedParticle[] = [];
  const things: Shedding['things'] = [];
  for (const w of own) {
    if (w.module) things.push({ module: w.module, rate: w.rate });
    else if (w.kind && (w.kind !== 'spray' || liquid)) particles.push({ kind: w.kind, rate: w.rate, ...(w.color ? { color: w.color } : {}), shore: w.kind === 'spray', cover: false });
  }
  for (const c of cover ?? []) {
    const weight = Math.min(1, Math.max(0, c.density) / 2);
    if (!(weight > 0)) continue;
    const saidCover = readWindborne(c.windborne, false);
    const byModel = COVER_BY_MODEL.find((k) => k.words.test(c.model));
    const list = saidCover === undefined ? (byModel ? [{ ...byModel.out }] : []) : saidCover ?? [];
    for (const w of list) if (w.kind && w.kind !== 'spray') particles.push({ kind: w.kind, rate: w.rate * weight, ...(w.color ? { color: w.color } : {}), shore: false, cover: true });
  }
  return particles.length || things.length ? { particles, things } : NONE;
}

// --- The things the wind carries: the drift ------------------------------------------------------------------------------------------

/**
 * The drift of a thing (T551): `speed` the tiles a second a thing of drift 1 goes in a full prevailing wind (the wanderer walks 6), `grip`
 * how fast it takes the wind's way (a second), `bounce` how much of it it keeps against what stops it, `maxMass` the heaviest a wind
 * carries (kg), `byName` the drift of what a name says a tumbleweed, `moving` the most the kernel moves on the loaded window (the nearest a
 * wanderer), `reach` how far from a wanderer one still moves (tiles: beyond it it rests, as a vehicle at anchor never drifts unseen),
 * `perPlace` the most a terrain puts on a place, `tilesPerThing` how many tiles of it make one at rate 1.
 */
export const DRIFT = { speed: 2.4, grip: 1.5, bounce: 0.35, maxMass: 5, byName: 0.8, moving: 32, reach: 48, perPlace: 3, tilesPerThing: 120, gust: 0.3 } as const;

/** A drift as said: a finite number within 0-1 (rounded to the hundredth), or undefined. */
export function readDrift(raw: unknown): number | undefined {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return undefined;
  return Math.min(1, Math.max(0, Math.round(raw * 100) / 100));
}

/** What is wrong with a manifest's drift (the validator): a number within 0-1, only for something light. */
export function driftErrors(physics: { drift?: unknown; mass?: unknown } | undefined): string[] {
  const d = physics?.drift;
  if (d === undefined) return [];
  if (typeof d !== 'number' || !Number.isFinite(d) || d < 0 || d > 1) return ['physics.drift deve stare tra 0 e 1'];
  const mass = typeof physics!.mass === 'number' ? physics!.mass : 1;
  if (d > 0 && mass > DRIFT.maxMass) return [`physics.drift solo per una cosa leggera: massa al più ${DRIFT.maxMass}`];
  return [];
}

/** Whether a name says a thing the wind rolls over the ground (T551): a tumbleweed, a ball of dry brush. */
export function saysDrift(name: unknown): boolean {
  if (typeof name !== 'string') return false;
  const w = fold(name);
  return /cespugl\w* rotolant|rotolacamp|\brotolant\w*\b.*\b(sterp|arbust|cespugl|erb)|palla di sterpi|\bsterpi rotolant|tumble ?weed|tumbleweed|\bsalsola\b|russian thistle/.test(w);
}

/** What the kernel reads of a module to know whether the wind carries it. */
export interface DriftingModule {
  name?: unknown;
  kind?: unknown;
  persona?: unknown;
  vehicle?: unknown;
  physics?: { drift?: unknown; mass?: unknown; solid?: unknown; pushable?: unknown };
}

/**
 * How much the world's wind carries a thing of this module (T551), 0 if not: what its physics says, or, unsaid, what its name says
 * (`saysDrift`: the tumbleweeds of a universe of before); never someone, an item, a vehicle, nor what is heavier than `DRIFT.maxMass`, nor
 * what is solid and not pushed (a wall the wind does not move).
 */
export function driftOf(m: DriftingModule | undefined): number {
  if (!m || m.kind === 'item' || m.kind === 'player' || m.persona || m.vehicle) return 0;
  const ph = m.physics ?? {};
  const mass = typeof ph.mass === 'number' && Number.isFinite(ph.mass) ? ph.mass : 1;
  if (mass > DRIFT.maxMass) return 0;
  if (ph.solid === true && ph.pushable !== true) return 0;
  const said = readDrift(ph.drift);
  if (said !== undefined) return said;
  return saysDrift(m.name) ? DRIFT.byName : 0;
}

/**
 * How many things of a terrain the kernel puts on a place (T551): `rate` × its tiles over `DRIFT.tilesPerThing`, the fraction taken by `u`
 * (0-1, from the seed), never more than `room`.
 */
export function thingsOnPlace(tiles: number, rate: number, u: number, room: number = DRIFT.perPlace): number {
  if (!(tiles > 0) || !(rate > 0) || !(room > 0)) return 0;
  const want = (rate * tiles) / DRIFT.tilesPerThing;
  const n = Math.floor(want) + (u < want - Math.floor(want) ? 1 : 0);
  return Math.max(0, Math.min(room, n));
}

/**
 * Where a thing goes in a tick (T551): its way eases toward the wind's (`wind` in the world's units, times its drift and `DRIFT.speed`,
 * a gust of `gust` −1..1 over it) as fast as `DRIFT.grip` lets it. The new way; the kernel moves it where it fits.
 */
export function driftWay(way: { vx: number; vy: number }, wind: { vx: number; vy: number } | undefined, drift: number, dt: number, gust = 0): { vx: number; vy: number } {
  const f = Number.isFinite(drift) ? Math.max(0, Math.min(1, drift)) : 0;
  const g = 1 + DRIFT.gust * (Number.isFinite(gust) ? Math.max(-1, Math.min(1, gust)) : 0);
  const tx = (wind && Number.isFinite(wind.vx) ? wind.vx : 0) * f * DRIFT.speed * g;
  const ty = (wind && Number.isFinite(wind.vy) ? wind.vy : 0) * f * DRIFT.speed * g;
  const k = Math.min(1, DRIFT.grip * (Number.isFinite(dt) ? Math.max(0, dt) : 0));
  const vx = Number.isFinite(way.vx) ? way.vx : 0, vy = Number.isFinite(way.vy) ? way.vy : 0;
  return { vx: vx + (tx - vx) * k, vy: vy + (ty - vy) * k };
}
