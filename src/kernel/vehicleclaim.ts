// The vehicles of the Council (T487, ADR-0244): what looks like a vehicle behaves as one. A thing of the world whose name says a boat, a barge,
// a raft, a cart or a capsule promises a deck one stands on and a helm one steers by: without `vehicle` in its manifest the kernel would
// draw a boat that never moves, a lie as a wall one walks through (rule 10). Here, pure: the words that say a vehicle (the head of a name,
// in the languages of the world), what the kernel gives one when the Council does not say (`vehicleFor`), what the validator refuses of a
// forged module (`vehicleClaimErrors`), the repair of the universes made before (`repairVehicleClaims`) and where a vehicle comes into a
// place: where it floats or rolls with all of its hull, near a shore one boards from (`vehicleSpot`).

import { isLandKind, LAND_KINDS, PLAIN_LAND, type LandKind } from '../mj/classes';
import { landKindIn, SEED_LANDCRAFT, type LandcraftSaid } from './landcraft';
import { BOARD_REACH, DRAUGHTS, VEHICLE_LIMITS, VEHICLE_MEDIA, type Draught, type VehicleMedium } from './vehicle';
import type { FileMap, Manifest } from './types';
import { hasRails, netTypes, onBorders } from './worldnet';

/** The origins of what the Council made (a forged module says one): the repair touches only these, never a module written by hand. */
export const COUNCIL_ORIGINS: ReadonlySet<string> = new Set(['genesi', 'agente', 'cartografo', 'combinazione']);

// --- The words ---------------------------------------------------------------------------------------------------------------------

// What may come before the noun of a name: articles and the adjectives that go before it (Italian and English, as `isStructure`).
const LEAD = String.raw`(?:(?:l['’]|un['’])\s*|(?:la|il|lo|una|un|uno|le|i|gli|the|an?|old|vecchi[oae]|antic[oaeh]i?|piccol[oaei]|grand[ei]|lung[oaeh]i?|nuov[oaei]|bell[aeo]|bel|robust[oaei]|modest[oaei]|small|big|great|little|large|long|new|sturdy)\s+)*`;

/**
 * The nouns that say a vehicle, by what it moves on, in Italian (the head of a name: «Chiatta a vapore della darsena», «Vecchio carro del
 * fieno»): what the kernel can make move. What runs on rails (a tram, a train, the cart of a mine: `rail`, T737, ADR-0410) only in a world
 * that has rails (`worldMedia`), as a capsule only in a world of the void; what flies (an airship) stays a thing. The other languages are T239's.
 */
const IT_HEADS: Record<VehicleMedium, string> = {
  water: 'barca|barche|barchetta|barchette|barcone|barconi|barcaccia|chiatta|chiatte|chiattone|chiattoni|zattera|zattere|canoa|canoe|piroga|piroghe|kayak|gondola|gondole|battello|battelli|traghetto|traghetti|piroscafo|piroscafi|vaporetto|vaporetti|nave|navi|veliero|velieri|scialuppa|scialuppe|peschereccio|pescherecci|gozzo|gozzi|brigantino|brigantini|galeone|galeoni|caravella|caravelle|vascello|vascelli|goletta|golette|feluca|feluche|giunca|giunche|catamarano|catamarani|motoscafo|motoscafi|rimorchiatore|rimorchiatori|sandolo|sandoli|imbarcazione|imbarcazioni|natante|natanti|drakkar',
  // What rolls on its own wheels with an engine or pedals (T512: the «motorino» of `neapolis`): a rider in the saddle steers it.
  land: 'carro|carri|carretto|carretti|carretta|carrette|carrozza|carrozze|calesse|calessi|diligenza|diligenze|biroccio|birocci|barroccio|barrocci|slitta|slitte|biga|bighe|cocchio|cocchi|landò|risciò|motorino|motorini|scooter|ciclomotore|ciclomotori|moto|motocicletta|motociclette|motocarro|motocarri|motocarrozzetta|bicicletta|biciclette|bici|triciclo|tricicli|monopattino|monopattini|automobile|automobili|auto|utilitaria|utilitarie|furgone|furgoni|furgoncino|furgoncini|camion|camioncino|camioncini|taxi|jeep|fuoristrada|rover|trattore|trattori|velocipede|velocipedi|autobus|omnibus|corriera|filobus|pullman|torpedone|torpedoni',
  void: 'capsula|capsule|navetta|navette|astronave|astronavi',
  // What runs on the rails of the nets (T737): its track carries it and turns it.
  rail: String.raw`tram|tramvai|treno|treni|trenino|trenini|locomotiva|locomotive|locomotore|locomotori|vagone|vagoni|vagoncino|vagoncini|vaporiera|vaporiere|littorina|littorine|automotrice|automotrici|elettromotrice|elettromotrici|draisina|draisine|funicolare|funicolari|carrello\s+(?:da\s+miniera|minerario)|carrelli\s+(?:da\s+miniera|minerari)`,
};

/** The same in English (a model may slip into it), anywhere in the first words of a name: «Steam barge», «Old fishing boat». */
const EN_WORDS: Record<VehicleMedium, string> = {
  water: 'boats?|barges?|rafts?|canoes?|kayaks?|gondolas?|ferry|ferries|steamboats?|steamers?|ships?|sailboats?|rowboats?|dinghy|dinghies|skiffs?|punts?|sloops?|schooners?|galleons?|brigs?|brigantines?|caravels?|longships?|catamarans?|tugboats?|lifeboats?|riverboats?|houseboats?|keelboats?',
  land: 'carts?|wagons?|waggons?|carriages?|stagecoach(?:es)?|buggy|buggies|chariots?|sleds?|sledges?|sleighs?|oxcarts?|handcarts?|scooters?|mopeds?|motorbikes?|motorcycles?|bikes?|bicycles?|tricycles?|(?<!(?:rail|cable|tram|mine|street)\\s)cars?|automobiles?|trucks?|vans?|jeeps?|taxis?|taxicabs?|tractors?|rickshaws?|rovers?|velocipedes?|omnibus(?:es)?|(?:trolley)?bus(?:es)?',
  void: 'capsules?|shuttles?|spaceships?|starships?|landers?',
  rail: String.raw`trams?|tramcars?|streetcars?|trolleys?|trolley\s+cars?|trains?|locomotives?|railcars?|rail\s+cars?|railbus(?:es)?|handcars?|draisines?|minecarts?|mine\s+carts?|funiculars?|cable\s+cars?`,
};

/**
 * What a name says of what only looks like a vehicle, anywhere in it: a wreck, a boat hauled out or run aground, a model, a toy, a picture, a
 * sign, a carving. It is decoration, and says so: nothing promises it moves.
 */
const NOT_A_RIDE = /relitt|rottam|carcass|arenat|affondat|naufragat|sfasciat|\brott[oaei]\b|in secca|in bottiglia|modellin|giocattol|miniatur|dipint|quadro|affresc|insegn|scolpit|intagliat|statua|\bdi carta\b|\bwreck|\bsunken\b|\bstranded\b|\bbeached\b|\bbroken\b|\bruined\b|\bmodel\b|\btoy\b|\bminiature\b|\bpainting\b|\bpainted\b|\bsign\b|\bbottle\b|\bcarv(?:ed|ing)\b|\bstatue\b|\breplica\b|\bpaper\b/i;

/** The tags that declare a vehicle, when the name does not say which: the medium then comes from the other tags. */
const DECLARED = /^(?:veicol[oi]|vehicles?|mezzo di trasporto|mezzi di trasporto)$/i;

const IT_RE = Object.fromEntries(VEHICLE_MEDIA.map((m) => [m, new RegExp(String.raw`^${LEAD}(?:${IT_HEADS[m]})(?![a-zà-ÿ])`, 'i')])) as Record<VehicleMedium, RegExp>;
const EN_RE = Object.fromEntries(VEHICLE_MEDIA.map((m) => [m, new RegExp(String.raw`\b(?:${EN_WORDS[m]})\b`, 'i')])) as Record<VehicleMedium, RegExp>;
const WORD_RE = Object.fromEntries(VEHICLE_MEDIA.map((m) => [m, new RegExp(String.raw`^(?:${IT_HEADS[m]}|${EN_WORDS[m]})$`, 'i')])) as Record<VehicleMedium, RegExp>;

/** The first words of a name, before what it belongs to («Steam barge of the dock» → «Steam barge»). */
const firstPhrase = (name: string) => name.split(/\s+(?:of|with|for|from|on|in|at|by|del|della|dello|dei|degli|delle|di|da|con|per)\s+|[,;:(–—-]/i)[0] ?? '';

/**
 * The medium a name (and its tags) says a vehicle moves on, among those the world has (`media`: the void only in a world of the void), or
 * undefined: not a vehicle, or a vehicle of what the kernel cannot make move, or what only looks like one (a wreck, a model).
 */
export function vehicleMediumIn(name: string, tags: readonly unknown[] = [], media: readonly VehicleMedium[] = ['water', 'land']): VehicleMedium | undefined {
  const n = String(name ?? '').trim();
  const words = tags.filter((t): t is string => typeof t === 'string').map((t) => t.trim());
  if (!n || NOT_A_RIDE.test(n) || words.some((t) => NOT_A_RIDE.test(t))) return undefined;
  for (const m of media) if (IT_RE[m].test(n)) return m;
  const head = firstPhrase(n);
  for (const m of media) if (EN_RE[m].test(head)) return m;
  // A thing whose tags say it is a vehicle: its medium from the other tags.
  if (words.some((t) => DECLARED.test(t))) for (const m of media) if (words.some((t) => WORD_RE[m].test(t))) return m;
  return undefined;
}

/**
 * The media of a world (T487): the water and the land always (a barge where no water is has no place to come into), the void only in a world
 * of the void, the rails only in a world whose nets lay rails (T737, `rails`: a tram in a world without a track would be a thing that looks
 * like a vehicle and never moves). The rails first: where a world has them, «mine cart» is what runs on them, not a cart of the road.
 */
export function worldMedia(geography: unknown, rails = false): VehicleMedium[] {
  const out: VehicleMedium[] = geography === 'void' ? ['water', 'land', 'void'] : ['water', 'land'];
  return rails ? ['rail', ...out] : out;
}

/** Whether the files of a universe lay rails (T737): a kind of net of its (`net.<name>`) whose own section has a track. */
export function laysRails(files: Readonly<Record<string, string>>): boolean {
  return netTypes(files).some((t) => onBorders(t) && hasRails(t));
}

/** A manifest that presents itself as a vehicle (T487): the medium it promises; a thing of the world (not someone, nor a thing one takes). */
export function claimedMedium(m: Pick<Manifest, 'kind' | 'name' | 'tags' | 'persona' | 'takeable'>, media?: readonly VehicleMedium[]): VehicleMedium | undefined {
  if (m.kind !== 'entity' || m.persona !== undefined) return undefined;
  return vehicleMediumIn(m.name, m.tags ?? [], media);
}

// --- What the kernel gives one ------------------------------------------------------------------------------------------------------

/** What a vehicle of each medium makes when the Council says nothing of its numbers: a barge, a cart, a capsule (the seed's). */
export const MEDIUM_DEFAULTS: Readonly<Record<VehicleMedium, { speed: number; accel: number; turn: number }>> = {
  water: { speed: 2.5, accel: 0.8, turn: 0.6 },
  land: { speed: 3, accel: 1.5, turn: 0.9 },
  void: { speed: 6, accel: 2, turn: 1.2 },
  // A tram (T737): as fast as a cart at a trot, slow to gather way; its track turns it.
  rail: { speed: 4, accel: 1, turn: 2 },
};

/**
 * What a name says of a sail (T484): a ship that goes by the wind («Veliero», «Galeone», «Barca a vela», «Sloop»). The kernel gives it
 * `SAIL` of its way from the wind, so in a world with wind it sails and close to it slows; a rowing boat, a barge, a raft have none.
 */
const SAILS = /\b(?:vel[ae]|velier[oi]|brigantin[oi]|galeon[ei]|caravell[ae]|vascell[oi]|golett[ae]|feluc(?:a|he)|giunc(?:a|he)|catamaran[oi]|drakkar|sails?|sailboats?|sailing|sloops?|schooners?|galleons?|brigs?|brigantines?|caravels?|longships?|catamarans?|junks?)\b/i;

/** The share of its way a vessel whose name says a sail takes from the wind (the rest from its oars): head to wind it still creeps. */
export const SAIL = 0.75;

/** Whether a name says a sail (T484). */
export const saysSail = (name: unknown): boolean => typeof name === 'string' && SAILS.test(name);

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const within = (v: number, [lo, hi]: readonly [number, number]) => Math.round(Math.min(hi, Math.max(lo, v)) * 100) / 100;

/**
 * The `vehicle` of a manifest the kernel writes (T487, T450, T444): the medium, the numbers the Physicist said within the kernel's limits (else
 * the medium's own), the draught and optional sail only on the water (shallow if not said deep), optional airtight cabin (`air`), and the hull's toughness and sinking time when said (ADR-0333).
 * On land its kind (T833, ADR-0453): the one said, else the one its name says in the words of its world (`landcraft`), else an open cart.
 */
export function vehicleFor(
  medium: VehicleMedium,
  said: { speed?: unknown; accel?: unknown; turn?: unknown; draught?: unknown; sail?: unknown; air?: unknown; toughness?: unknown; sink?: unknown; kind?: unknown } = {},
  name?: string,
  landcraft: LandcraftSaid = SEED_LANDCRAFT,
): { medium: VehicleMedium; kind?: LandKind; speed: number; accel: number; turn: number; draught?: Draught; sail?: number; air?: boolean; toughness?: number; sink?: number } {
  const d = MEDIUM_DEFAULTS[medium];
  const draught = medium === 'water' ? ((DRAUGHTS as readonly unknown[]).includes(said.draught) ? (said.draught as Draught) : 'shallow') : undefined;
  const sail = medium === 'water' ? (num(said.sail) ? (said.sail > 0 ? within(said.sail, [0, 1]) : undefined) : saysSail(name) ? SAIL : undefined) : undefined;
  const air = said.air === true && medium !== 'void' ? true : undefined;
  return {
    medium,
    ...(medium === 'land' ? { kind: isLandKind(said.kind) ? said.kind : (landKindIn(name, landcraft) ?? PLAIN_LAND) } : {}),
    speed: within(num(said.speed) ? said.speed : d.speed, VEHICLE_LIMITS.speed),
    accel: within(num(said.accel) ? said.accel : d.accel, VEHICLE_LIMITS.accel),
    turn: within(num(said.turn) ? said.turn : d.turn, VEHICLE_LIMITS.turn),
    ...(draught ? { draught } : {}),
    ...(sail !== undefined ? { sail } : {}),
    ...(air ? { air } : {}),
    // How sturdy its hull is and how long it takes to go down (T444), only when the Physicist says it: what it does not say is the kernel's.
    ...(num(said.toughness) ? { toughness: within(said.toughness, VEHICLE_LIMITS.toughness) } : {}),
    ...(medium === 'water' && num(said.sink) ? { sink: within(said.sink, VEHICLE_LIMITS.sink) } : {}),
  };
}

// --- The class a vehicle wears (T573) ------------------------------------------------------------------------------------------

/** The classes of what one enters and lives in (a house, a palace, a well): never the look of something one rides (T573). */
const ENTERED: ReadonlySet<string> = new Set(['structure', 'building']);

/**
 * Whether a vehicle of a medium may wear a model of a class (T573, the «gozzo» of the third run that looked like a house): on the water only
 * a vessel, whose hull the Sculptor of ships checks (ADR-0228: the waterline, the deck from the boarding, the helm); on rails only a railcar
 * (T770, ADR-0420: as long as people need and its track lets it, its floor at the platforms); on land only a landcraft (T833, ADR-0453: as large as
 * its kind, its bow ahead, a place for who drives it), never a piece of furniture on wheels; in the void never a building one enters. An unknown class
 * (a model the library does not have) does not fit.
 */
export function vehicleWears(medium: VehicleMedium, cls: string | undefined): boolean {
  if (typeof cls !== 'string' || !cls) return false;
  return medium === 'water' ? cls === 'vessel' : medium === 'rail' ? cls === 'railcar' : medium === 'land' ? cls === 'landcraft' : !ENTERED.has(cls);
}

/**
 * The class the manifest of a vehicle says (T573): on the water a vessel, on rails a railcar (T770: a piece of furniture is one tile long, and
 * three of them are no train), on land a landcraft (T833); in the void what it said, unless that is a building one enters (then a vessel, as the
 * seed's capsule).
 */
export function vehicleClassFor(medium: VehicleMedium, said: string | undefined): string {
  if (medium === 'water') return 'vessel';
  if (medium === 'rail') return 'railcar';
  if (medium === 'land') return 'landcraft';
  return typeof said === 'string' && said && !ENTERED.has(said) ? said : 'vessel';
}

// --- The validator --------------------------------------------------------------------------------------------------------------------

/**
 * What the validator refuses of a forged module (T487, «ciò che sembra si comporta»): a thing of the world that presents itself as a vehicle
 * (its name, its tags) and has no `vehicle`; the reason goes back to who wrote it. A wreck, a model, a vehicle of what the kernel cannot move
 * do not present themselves as one. One that goes by land says its kind (T833): how large it is and how one is on it.
 */
export function vehicleClaimErrors(m: Manifest, media?: readonly VehicleMedium[]): string[] {
  if (m.vehicle !== undefined) {
    // A vehicle wears only a model of its class (T573): a boat drawn as a house is driven as a palace.
    const medium = (VEHICLE_MEDIA as readonly unknown[]).includes(m.vehicle?.medium) ? (m.vehicle.medium as VehicleMedium) : undefined;
    const cls = m.appearance?.class;
    if (medium === 'land' && !isLandKind(m.vehicle.kind)) return [`«${m.name}» va su terra ma non dice che mezzo è: vehicle.kind (${LAND_KINDS.join(', ')}), da cui la sua misura e come ci si sta`];
    if (!medium || cls === undefined || vehicleClassFor(medium, cls) === cls) return [];
    return [`«${m.name}» è un mezzo che si guida (${MEDIUM_WORDS[medium]}) ma ha la classe ${cls}: un mezzo si disegna come ciò che è. Dagli appearance.class "${vehicleClassFor(medium, cls)}"`];
  }
  const medium = claimedMedium(m, media);
  if (!medium) return [];
  return [`«${m.name}» si presenta come un mezzo che si guida (${MEDIUM_WORDS[medium]}) ma non ha vehicle: un mezzo che non si guida inganna come un muro che si attraversa. Dagli vehicle { medium: "${medium}" }, o fanne ciò che è davvero (un relitto, un modellino, una cosa ormeggiata per sempre) e dillo nel nome`];
}

const MEDIUM_WORDS: Record<VehicleMedium, string> = { water: "sull'acqua", land: 'su terra', void: 'nel vuoto', rail: 'su rotaia' };

// --- The repair of the universes made before --------------------------------------------------------------------------------------

/**
 * The vehicles in disguise of the universes written by hand for the kernel's bench (T512, `lab/banco/universi-cloud`, installed by
 * `npm run universi:cloud`): their modules say no origin, as what the author writes, so the repair would leave them; these few, named by the
 * universe and the module, are the kernel's own content, and take `vehicle` as the Council's do, with the numbers of what they are and
 * without the actions of their menu that faked the ride (the «Monta e accendi» of the `neapolis` motorino gave a state of speed and
 * left the scooter where it was). The bench itself says `vehicle` from now on: this is for the copies installed before.
 */
export const BENCH_RIDES: Readonly<Record<string, Readonly<Record<string, { name: string; vehicle: { speed: number; accel: number; turn: number }; drop: readonly string[] }>>>> = {
  neapolis: { 'obj.motorino': { name: 'Motorino', vehicle: { speed: 5, accel: 2.5, turn: 1.6 }, drop: ['monta', 'smonta'] } },
};

/**
 * The universes made before T487 (T487 point 4): the modules the Council forged that present themselves as vehicles and have no `vehicle`
 * (the barge of `orichalcum`) take it from the kernel, with the medium their name says and the medium's numbers; solid, not pushed, not
 * taken. A vehicle of the Council, repaired now or before, says the class of its medium (T573, `vehicleClassFor`: on the water a vessel, so
 * the Sculptor makes it float): the «gozzo» of `neapolis`, made before as a structure, was repaired keeping the house it had been sculpted
 * as, and was driven as a palace. Its model of another class stays in the library, but the kernel does not let a vehicle wear it
 * (`vehicleWears`): the generic of its class until the Sculptor makes it anew under the same id. One that goes by land says its kind too (T833),
 * by the words of its name (`landcraft`, those of its world), and no size of its own: its kind is one. What is written by hand or is someone is left
 * as it is, but the few of the bench the kernel names (`BENCH_RIDES`, T512: the motorino of `neapolis`). Pure: the files changed (none, most times), the modules that take `vehicle` and those that change class only.
 */
export function repairVehicleClaims(files: FileMap, landcraft: LandcraftSaid = SEED_LANDCRAFT): { changes: Record<string, string>; repaired: string[]; reclassed: string[] } {
  const changes: Record<string, string> = {};
  const repaired: string[] = [];
  const reclassed: string[] = [];
  let geography: unknown, name: unknown;
  try {
    const cfg = JSON.parse(files['universe.json'] ?? '{}');
    geography = cfg?.nature?.geography;
    name = cfg?.name;
  } catch {
    geography = undefined;
  }
  const benchOf = (typeof name === 'string' && Object.hasOwn(BENCH_RIDES, name) ? BENCH_RIDES[name] : undefined) ?? {};
  const media = worldMedia(geography, laysRails(files));
  for (const path of Object.keys(files).sort()) {
    if (!/^modules\/[^/]+\/manifest\.json$/.test(path)) continue;
    let m: Record<string, any>;
    try {
      m = JSON.parse(files[path]);
    } catch {
      continue;
    }
    if (!m || typeof m !== 'object' || Array.isArray(m) || m.persona !== undefined) continue;
    // The bench's (T512): a module of its universe, never changed into something else (its name still the same).
    const bench = m.origin === undefined && typeof m.id === 'string' && Object.hasOwn(benchOf, m.id) ? benchOf[m.id] : undefined;
    if (!COUNCIL_ORIGINS.has(m.origin) && !(bench && m.name === bench.name)) continue;
    let medium: VehicleMedium | undefined;
    let claimed = false;
    if (m.vehicle === undefined) {
      if (m.takeable === true) continue;
      medium = claimedMedium(m as Manifest, media);
      if (!medium) continue;
      m.vehicle = vehicleFor(medium, bench?.vehicle, m.name, landcraft);
      if (bench && Array.isArray(m.actions)) m.actions = m.actions.filter((a: unknown) => !(a && typeof a === 'object' && bench.drop.includes((a as { id?: unknown }).id as string)));
      m.physics = { ...(m.physics && typeof m.physics === 'object' ? m.physics : {}), solid: true, pushable: false };
      if (m.components && typeof m.components === 'object') delete m.components.vel;
      claimed = true;
    } else {
      const said = m.vehicle && typeof m.vehicle === 'object' ? m.vehicle.medium : undefined;
      medium = (VEHICLE_MEDIA as readonly unknown[]).includes(said) ? (said as VehicleMedium) : undefined;
      if (!medium) continue;
    }
    const app = m.appearance && typeof m.appearance === 'object' && !Array.isArray(m.appearance) ? m.appearance : undefined;
    const cls = vehicleClassFor(medium, app?.class);
    // The bench's are written by hand: they keep the class of the model their author gave them.
    let changed = !!app && !bench && app.class !== cls && (medium === 'water' || medium === 'land' || app.class !== undefined);
    if (changed) app!.class = cls;
    if (medium === 'land' && !bench) {
      if (!isLandKind(m.vehicle.kind)) (m.vehicle = { ...m.vehicle, kind: landKindIn(m.name, landcraft) ?? PLAIN_LAND }), (changed = true);
      // The size of the piece of furniture it was (`taglia` in a file of the contract 0.2).
      for (const f of ['size', 'taglia']) if (app && app[f] !== undefined) delete app[f], (changed = true);
    }
    if (!claimed && !changed) continue;
    changes[path] = JSON.stringify(m, null, 2) + '\n';
    (claimed ? repaired : reclassed).push(String(m.id ?? path));
  }
  return { changes, repaired, reclassed };
}

// --- Where a vehicle comes into a place -------------------------------------------------------------------------------------------

/** The ground of a place as `vehicleSpot` reads it: its side, whether a tile carries the hull, whether one walks on it (local tiles). */
export interface SpotGround {
  side: number;
  carries(col: number, row: number): boolean;
  walks(col: number, row: number): boolean;
  /**
   * Where no hull may come (T678): a building's lot and its doors, the border a gate opens on, the box of a vehicle already there, a solid thing.
   * Absent, nowhere: the catalogue asks only whether a vehicle can move in a place's draft.
   */
  taken?(col: number, row: number): boolean;
  /**
   * The street of the place (T678), for a vehicle that parks: 2 the road, 1 its sidewalk, 0 the rest. A vehicle parks on the road along it, by
   * its kerb, as it would be left, and another passes beside it (T833, `parking`); without a road on the sidewalk; without a street where it fits.
   * Absent, it does not park (a boat).
   */
  street?(col: number, row: number): 0 | 1 | 2;
  /** How far a tile is from the middle of the nearest crossing of the roads (T839, tiles): by the road one rather parks out of its mouths (`CORNER`). Absent, there is none near. */
  crossing?(col: number, row: number): number;
  /** The border of the place, where nothing parks but a hull goes out by (T833): it parks only where it could have come. Absent, not checked. */
  border?(col: number, row: number): boolean;
  /**
   * The tiles a body walks that stay joined (T678, rule 10): a hull put there never parts them (a car across a lane, before a door). Absent,
   * not checked (a boat on the water stops nobody who walks).
   */
  way?(col: number, row: number): boolean;
}

/**
 * The vehicles a place has at most (T678): a centre with wide streets has three, as many as `validatePlan` keeps of a plan; before, one.
 * The kernel puts each where it moves, parked as it would be, never on another's box.
 */
export const PLACE_RIDES = 3;

/** The tiles a hull's box covers where it came in (T678): its box and the margin around it, the bow along `heading`, inside the place. */
export function spotTiles(spot: VehicleSpot, box: readonly [number, number], side: number): number[] {
  const across = Math.max(0.5, Number.isFinite(box[0]) ? box[0] : 1), along = Math.max(0.5, Number.isFinite(box[1]) ? box[1] : 1);
  const turned = Math.abs(Math.sin(spot.heading)) > Math.SQRT1_2;
  const hx = (turned ? along : across) / 2 + SPOT_MARGIN, hy = (turned ? across : along) / 2 + SPOT_MARGIN;
  const out: number[] = [];
  for (let r = Math.max(0, Math.floor(spot.y - hy)); r <= Math.min(side - 1, Math.ceil(spot.y + hy) - 1); r++)
    for (let c = Math.max(0, Math.floor(spot.x - hx)); c <= Math.min(side - 1, Math.ceil(spot.x + hx) - 1); c++) out.push(c + r * side);
  return out;
}

/** Where a vehicle comes into a place: its middle (local tiles) and where its bow points (the yaw of its form: 0 toward +y, π/2 toward +x). */
export interface VehicleSpot {
  x: number;
  y: number;
  heading: number;
}

/** How much of a tile is left around a hull's box when it comes into a place (it sways, its form is not the box to the voxel). */
export const SPOT_MARGIN = 0.25;

/** How wide a way what is parked leaves on one side of it, for its whole length (T833), in tiles: what another car or cart goes by on. */
export const PASSAGE = 2.5;

/**
 * How far from the middle of a crossing one parks by the road (T839, tiles), or as far as there is room: nearer is where those who drive wait for it, and beside what is parked they would
 * wait in the lane of who comes out of it.
 */
export const CORNER = 12;

/** How much of a road may be left between what is parked and its kerb (tiles): by the kerb, not in the middle of the way. */
const BY_KERB = 0.5;

/**
 * How a box parks where it is (T678, T833; `SpotGround.street`), the most as one would leave it: 4 on the road along it, by its kerb, with the `PASSAGE` on the road beside it; 3 (a
 * little less the more it takes of the sidewalk) with its wheels over the kerb, where the road is too narrow for both; 2 along the road or by its kerb, the passage over a sidewalk too;
 * 1 all on the street (its sidewalk, a square); 0 off every street. Undefined where it would shut the street to whoever drives: a car in a lane, which a bicycle leaves free.
 */
function parking(g: SpotGround, open: (c: number, r: number) => boolean, spot: VehicleSpot, across: number, along: number, [c0, c1, r0, r1]: readonly [number, number, number, number]): number | undefined {
  const S = g.side, street = g.street!;
  const inside = (c: number, r: number) => c >= 0 && r >= 0 && c < S && r < S;
  let roads = 0, walks = 0, all = 0;
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) all++, ((k) => (k === 2 ? roads++ : k ? walks++ : 0))(street(c, r));
  if (!roads && !walks) return 0;
  // Across the bow (u) and along it (w): the bow toward +y looks at rows, toward +x at columns. Beyond the place the street goes on.
  const turned = spot.heading !== 0, u0 = turned ? spot.y : spot.x, w0 = turned ? spot.x : spot.y;
  const road = (u: number, w: number) => ((c, r) => !inside(c, r) || (street(c, r) === 2 && open(c, r)))(turned ? w : u, turned ? u : w);
  const way = (u: number, w: number) => ((c, r) => !inside(c, r) || open(c, r))(turned ? w : u, turned ? u : w);
  /** How wide it is free beside the box on a side, row by row of its length (`ends`: and one more at its bow and its stern, to come out). */
  const beside = (side: 1 | -1, free: (u: number, w: number) => boolean, ends: number): number[] => {
    const edge = u0 + (side * across) / 2, out: number[] = [];
    for (let w = Math.floor(w0 - along / 2) - ends; w <= Math.ceil(w0 + along / 2) - 1 + ends; w++) {
      let u = side > 0 ? Math.floor(edge) : Math.ceil(edge) - 1, wide = 0;
      for (; wide < PASSAGE && free(u, w); u += side) wide = side > 0 ? u + 1 - edge : edge - u;
      out.push(wide);
    }
    return out;
  };
  let best: number | undefined;
  for (const side of [1, -1] as const) {
    if (Math.min(...beside(side, way, 1)) < PASSAGE) continue;
    const onRoad = Math.min(...beside(side, road, 1)) >= PASSAGE, kerb = Math.max(...beside(side === 1 ? -1 : 1, road, 0)) <= BY_KERB;
    // How much of the box itself is over the kerb, on the side away from the road.
    let over = 0;
    for (let k = 0.25; k < across; k += 0.5) if (!road(Math.floor(u0 - side * (across / 2 - k)), Math.floor(w0))) over += 0.5;
    const how = onRoad && kerb && over < across ? (over ? 3 - over / 10 : 4) : roads && (onRoad || kerb) && over < across ? 2 : roads + walks === all ? 1 : 0;
    best = Math.max(best ?? 0, how);
  }
  return best;
}

/**
 * Where a hull so wide goes out of a place (T833): of the squares of tiles it is as wide as, the ones from which it reaches the border of the place without squeezing. What is parked
 * where none is stays there for ever: a car in a garden behind the houses, which no car could have come into.
 */
function outWays(S: number, wide: number, free: (c: number, r: number) => boolean): Uint8Array {
  const n = Math.max(1, Math.ceil(wide - 1e-9)), room = new Uint8Array(S * S), out = new Uint8Array(S * S);
  const at = (c: number, r: number) => {
    for (let y = r; y < r + n; y++) for (let x = c; x < c + n; x++) if (!free(x, y)) return false;
    return true;
  };
  const queue: number[] = [];
  for (let r = 0; r + n <= S; r++)
    for (let c = 0; c + n <= S; c++) {
      if (!at(c, r)) continue;
      const i = c + r * S;
      room[i] = 1;
      if (c === 0 || r === 0 || c + n === S || r + n === S) (out[i] = 1), queue.push(i);
    }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], c = i % S, r = Math.floor(i / S);
    for (const [x, y] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) {
      const j = x + y * S;
      if (x < 0 || y < 0 || x >= S || y >= S || !room[j] || out[j]) continue;
      out[j] = 1;
      queue.push(j);
    }
  }
  return out;
}

/**
 * Where in a place a vehicle comes in (T487, point 3): a middle where its whole box (`box`: across, along its bow, in tiles) stands on what
 * carries it, inside the place, the bow along a side of it, never on what is taken (T678: a lot, a door, the border, another vehicle); of
 * those, first the ones a wanderer boards from the ground (a tile of the hull within `BOARD_REACH` of one that is walked), then, for one that
 * parks (T678, `street`), the ones on the road along it and by its kerb, out of the mouths of its crossings first (T839, `CORNER`), then the nearest to `near` (the tile the plan gave it), then the first
 * in reading order; and of those the first that leaves the way whole (`way`: the tiles one walks joined as they were, rule 10). What parks never shuts
 * the street to another, and stands only where it could have come (T833, `parking`, `outWays`).
 * Undefined if nowhere: a barge in a place without water does not come into it. Deterministic, no random draw.
 */
export function vehicleSpot(g: SpotGround, box: readonly [number, number], near?: readonly [number, number]): VehicleSpot | undefined {
  const S = Math.max(0, Math.floor(g.side));
  if (!S) return undefined;
  const across = Math.max(0.5, Number.isFinite(box[0]) ? box[0] : 1), along = Math.max(0.5, Number.isFinite(box[1]) ? box[1] : 1);
  // How far every tile is from one that is walked (8 neighbours), up to the reach of boarding.
  const reach = Math.ceil(BOARD_REACH);
  const dist = new Int16Array(S * S).fill(reach + 1);
  const queue: number[] = [];
  for (let i = 0; i < S * S; i++) if (g.walks(i % S, Math.floor(i / S))) {
    dist[i] = 0;
    queue.push(i);
  }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], c = i % S, r = Math.floor(i / S);
    if (dist[i] >= reach) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nc = c + dx, nr = r + dy;
      if (nc < 0 || nr < 0 || nc >= S || nr >= S) continue;
      const j = nc + nr * S;
      if (dist[j] > dist[i] + 1) {
        dist[j] = dist[i] + 1;
        queue.push(j);
      }
    }
  }
  const carried = new Uint8Array(S * S);
  for (let i = 0; i < S * S; i++) carried[i] = g.carries(i % S, Math.floor(i / S)) && !g.taken?.(i % S, Math.floor(i / S)) ? 1 : 0;
  // Where one who parks goes by and comes out (T833): the border of the place too, where nothing is left.
  const open = (c: number, r: number) => g.carries(c, r) && (!g.taken?.(c, r) || g.border?.(c, r) === true);
  const out = g.street && g.border ? outWays(S, across, open) : undefined, wide = Math.max(1, Math.ceil(across - 1e-9));
  const comesOut = (c0: number, c1: number, r0: number, r1: number) => {
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (out![c + r * S] && c + wide - 1 <= c1 && r + wide - 1 <= r1) return true;
    return false;
  };
  type Candidate = { spot: VehicleSpot; boards: boolean; corner: number; park: number; d: number; n: number; box: [number, number, number, number] };
  /** How far by the road from the mouths of its crossings, as far as it matters; 0 off the road. */
  const corner = (park: number, c0: number, c1: number, r0: number, r1: number): number => {
    let near = g.crossing && park >= 2 ? CORNER : 0;
    for (let r = r0; near && r <= r1; r++) for (let c = c0; c <= c1; c++) near = Math.min(near, Math.floor(g.crossing!(c, r)));
    return near;
  };
  const found: Candidate[] = [];
  for (const heading of [0, Math.PI / 2]) {
    const hx = (heading ? along : across) / 2 + SPOT_MARGIN, hy = (heading ? across : along) / 2 + SPOT_MARGIN;
    // Middles every half tile, so a box of an even or an odd width fits as well.
    for (let ky = 1; ky < 2 * S; ky++) for (let kx = 1; kx < 2 * S; kx++) {
      const x = kx / 2, y = ky / 2;
      const c0 = Math.floor(x - hx), c1 = Math.ceil(x + hx) - 1, r0 = Math.floor(y - hy), r1 = Math.ceil(y + hy) - 1;
      if (c0 < 0 || r0 < 0 || c1 >= S || r1 >= S) continue;
      let fits = true, boards = false;
      for (let r = r0; r <= r1 && fits; r++) for (let c = c0; c <= c1; c++) {
        const i = c + r * S;
        if (!carried[i]) {
          fits = false;
          break;
        }
        if (dist[i] <= reach - 1) boards = true;
      }
      if (!fits || (out && !comesOut(c0, c1, r0, r1))) continue;
      const d = near ? Math.hypot(x - (near[0] + 0.5), y - (near[1] + 0.5)) : 0;
      const park = g.street ? parking(g, open, { x, y, heading }, across, along, [c0, c1, r0, r1]) : 0;
      if (park === undefined) continue;
      found.push({ spot: { x, y, heading }, boards, corner: corner(park, c0, c1, r0, r1), park, d, n: found.length, box: [c0, c1, r0, r1] });
    }
  }
  // Boarded from the ground, parked as it would be, the nearest, the first: the same order as before T678 where nothing parks.
  found.sort((a, b) => Number(b.boards) - Number(a.boards) || b.corner - a.corner || b.park - a.park || (Math.abs(a.d - b.d) > 1e-9 ? a.d - b.d : 0) || a.n - b.n);
  if (!g.way || !found.length) return found[0]?.spot;
  // The way (rule 10): the tiles one walks, each part of them still one part without the hull's tiles.
  const way = new Uint8Array(S * S);
  for (let i = 0; i < S * S; i++) way[i] = g.way(i % S, Math.floor(i / S)) ? 1 : 0;
  const before = partsOf(way, S);
  for (const f of found) {
    const [c0, c1, r0, r1] = f.box;
    const cut = new Set<number>();
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (way[c + r * S]) cut.add(c + r * S);
    if (!cut.size || keepsWay(way, S, before, cut)) return f.spot;
  }
  return undefined;
}

/** The parts of the tiles one walks joined side by side, each tile with its part (-1 not walked or cut away). */
function partsOf(way: Uint8Array, S: number, cut?: ReadonlySet<number>): Int32Array {
  const part = new Int32Array(S * S).fill(-1);
  let n = 0;
  const queue: number[] = [];
  for (let i = 0; i < S * S; i++) {
    if (!way[i] || part[i] >= 0 || cut?.has(i)) continue;
    part[i] = n;
    queue.length = 0;
    queue.push(i);
    for (let q = 0; q < queue.length; q++) {
      const j = queue[q], c = j % S, r = Math.floor(j / S);
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nc = c + dc, nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= S || nr >= S) continue;
        const k = nc + nr * S;
        if (!way[k] || part[k] >= 0 || cut?.has(k)) continue;
        part[k] = n;
        queue.push(k);
      }
    }
    n++;
  }
  return part;
}

/** Whether every part of the way is still one part without `cut` (a part all cut away is gone, never parted). */
function keepsWay(way: Uint8Array, S: number, before: Int32Array, cut: ReadonlySet<number>): boolean {
  const after = partsOf(way, S, cut);
  const of = new Map<number, number>();
  for (let i = 0; i < S * S; i++) {
    if (after[i] < 0) continue;
    const was = of.get(before[i]);
    if (was === undefined) of.set(before[i], after[i]);
    else if (was !== after[i]) return false;
  }
  return true;
}
