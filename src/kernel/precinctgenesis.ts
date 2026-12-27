// A precinct written by the Council (T795, ADR-0454): how its answer becomes a module of the world and what it is proved against before it comes
// in. The kernel writes the manifest (rule 5): a data module `precinct.<key>` with one voice and its program in `precincts/`, beside the seed's
// `world.precincts`, read by the same `readPrecincts`. The proof (rule 2) is the seed's (`precinctErrors`, `provePrecinct`) and what only a
// world can say: the codes one walks on in its palette, the massings its complexes have, the models of its library, the footprints its asker's
// land holds, and that on every lot there is room for a building.
//
// Pure: the answer, the world's lists and the seeds of the proof in; a voice with its program, or the reasons in the words the Council reads, out.

import { INTERIOR_ROLES } from './roleinteriors';
import { SHEET_LIMITS, sheetProgramErrors } from './sheet';
import { placeSeat } from './netseat';
import { SignedNets } from './netsign';
import { sectionOf, sectionWidth, type Strip } from './worldnet';
import { GROUND_FAMILIES, groundId, wordsFor, type GroundKind } from './groundasks';
import { NO_SIGN, PRECINCT_LIMITS, PRECINCT_SHEET, lotOf, precinctErrors, precinctPlaces, provePrecinct, runPrecinct, seatField, type PrecinctPlaceSpec, type PrecinctSpec, type PrecinctVoice } from './precinct';

/** The least side of a lot of a precinct, in tiles: a Medium building stands on it (ADR-0377). */
export const PRECINCT_LOT = 4;

/** What the world offers a precinct. */
export interface PrecinctGround {
  /** The codes of its palette one walks outdoors, with their names. */
  tiles: ReadonlyMap<string, string>;
  /** The massings of its complexes with the side of their ground in places (1 a lot, 2 a block). */
  massings: ReadonlyMap<string, { side: number; concept: string }>;
  /** The models of its library made for a precinct (`impianto-…`), with their names. */
  models: ReadonlyMap<string, string>;
  environments: ReadonlySet<string>;
  /** The buildings of its library, by the concept a lot asks one with. */
  structures?: readonly string[];
  /** The footprints the land that asks for it holds, [width, height] in places; none said, any within the bounds. */
  sizes?: ReadonlyArray<readonly [number, number]>;
}

/** A precinct as the Council answers it (`precinctSchema`): flat fields, the kernel assembles the voice. */
export interface PrecinctAnswer {
  key?: unknown;
  name?: unknown;
  place?: unknown;
  concept?: unknown;
  names?: unknown;
  width?: unknown;
  height?: unknown;
  program?: unknown;
  places?: unknown;
  /** The inner seat: the letters of the places and of the borders it runs through, its strips from one side to the other, the radius of its curves. */
  seat?: unknown;
  /** Whether the seat is one closed ring. */
  ring?: unknown;
  environments?: unknown;
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const line = (v: unknown, most: number): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, most).trim() : '');

/** Of an asker, what its voice must be: its setting, its kind, the words its name holds; and the ids no voice may take. */
export interface PrecinctWish {
  setting: string;
  kind?: GroundKind;
  words?: readonly string[];
  taken: ReadonlySet<string>;
}

/**
 * The voice of an answer (rule 5: the kernel assembles it): the fields it knows, copied as they are where the validator judges them; the setting,
 * the words it is asked with and what runs on its ring are the kernel's. A model the library has not leaves the lot to its role; an environment the
 * world has not is left out. Why not, where something it cannot do without is missing.
 */
export function assemblePrecinct(a: unknown, o: PrecinctWish, ground: PrecinctGround): { spec: PrecinctSpec; xml: string } | { error: string } {
  if (!isObj(a)) return { error: 'precinct, un oggetto' };
  const id = groundId(a.key, o.taken);
  if (!id) return { error: 'key, un nome semplice in inglese' };
  const xml = typeof a.program === 'string' ? a.program.trim() : '';
  if (!xml) return { error: 'program, il programma MarkovJunior dell’impianto' };
  const places: Record<string, PrecinctPlaceSpec> = {};
  for (const p of Array.isArray(a.places) ? a.places : []) {
    if (!isObj(p) || typeof p.letter !== 'string') return { error: 'places, una lista { letter, part, … }' };
    if (places[p.letter]) return { error: `places: la lettera "${p.letter}" due volte` };
    const part = p.part as PrecinctPlaceSpec['part'];
    const model = part === 'lot' && typeof p.model === 'string' && ground.models.has(p.model) ? p.model : undefined;
    places[p.letter] = {
      part,
      ...(part === 'complex' ? { massing: p.massing as string } : {}),
      ...(part === 'lot' ? { ...(model ? { model } : {}), ...(p.role !== undefined && p.role !== '' ? { role: p.role as PrecinctPlaceSpec['role'] } : {}), concept: line(p.concept, PRECINCT_LIMITS.name) } : {}),
      ...((part === 'yard' || part === 'lot') && p.tile !== undefined && p.tile !== '' ? { tile: p.tile as string } : {}),
      ...(part === 'yard' && typeof p.rides === 'number' && p.rides > 0 ? { rides: p.rides } : {}),
    };
  }
  const seat = isObj(a.seat) && typeof a.seat.letters === 'string' && a.seat.letters ? a.seat : undefined;
  const ring = a.ring === true && !!seat;
  const service = ring ? o.kind?.service : undefined;
  const environments = (Array.isArray(a.environments) ? a.environments : []).filter((e): e is string => typeof e === 'string' && ground.environments.has(e)).slice(0, 8);
  const lots = Object.values(places).filter((p) => p.part === 'lot').length;
  const names = wordsFor(o.words?.length ? o.words : [], [...(Array.isArray(a.names) ? a.names : []), ...(o.kind?.names ?? [])], PRECINCT_LIMITS.names, PRECINCT_LIMITS.name);
  return {
    xml,
    spec: {
      id,
      name: line(a.name, PRECINCT_LIMITS.name),
      place: line(a.place, PRECINCT_LIMITS.name),
      concept: line(a.concept, PRECINCT_LIMITS.concept),
      setting: o.setting,
      ...(names.length ? { names } : {}),
      footprint: [a.width as number, a.height as number],
      program: `precincts/${id}.xml`,
      places,
      ...(seat ? { seat: { letters: String(seat.letters), section: seat.section as string | Strip[], ...(typeof seat.radius === 'number' ? { radius: seat.radius } : {}) } } : {}),
      ...(ring || lots ? { premises: { ...(ring ? { ring: true } : {}), ...(lots ? { lots } : {}) } } : {}),
      ...(service ? { service: { ...service } } : {}),
      ...(environments.length ? { environments } : {}),
      ...(o.kind ? { tags: [o.kind.key] } : {}),
    },
  };
}

/** A voice as the kernel reads it, from its spec and its program (what `readPrecincts` gives of its files). */
export function voiceOf(spec: PrecinctSpec, xml: string, module = `${GROUND_FAMILIES.precincts.prefix}${spec.id}`): PrecinctVoice {
  const section = spec.seat ? sectionOf(spec.seat.section) : undefined;
  return { ...spec, module, xml, ...(section ? { section } : {}) };
}

/**
 * Why a precinct the Council wrote does not come in (rule 2), in the words it reads; empty, it holds: the shape of the voice and of its program,
 * what the world has (its codes, its massings), the footprint its asker's land holds, a ring where something must run; then its proof on six
 * seeds (`provePrecinct`), and on each a building's room on every lot. `S` the side of a place.
 */
export function judgePrecinct(spec: PrecinctSpec, xml: string, ground: PrecinctGround, o: { kind?: GroundKind; S: number }): string[] {
  const out = precinctErrors([spec]);
  if (out.length) return out;
  const own = new Set([...Object.keys(spec.places), ...(spec.seat?.letters ?? '')]);
  out.push(...sheetProgramErrors(xml, [...own], PRECINCT_SHEET));
  const codes = () => [...ground.tiles].map(([c, n]) => `${c} ${n}`).join(', ');
  for (const [l, p] of Object.entries(spec.places)) {
    if (p.tile !== undefined && !ground.tiles.has(p.tile)) out.push(`places.${l}: "${p.tile}" non è un terreno su cui si cammina all'aperto in questo mondo (${codes()})`);
    if (p.part === 'complex' && !ground.massings.has(p.massing ?? '')) out.push(`places.${l}: la massa «${p.massing}» non c'è${ground.massings.size ? ` (${[...ground.massings.keys()].join(', ')})` : ': questo mondo non tesse complessi'}`);
    if (p.part === 'lot' && p.role !== undefined && !INTERIOR_ROLES.includes(p.role)) out.push(`places.${l}: role, ciò a cui serve un edificio (${INTERIOR_ROLES.join(', ')})`);
  }
  const strips = Array.isArray(spec.seat?.section) ? spec.seat.section : [];
  for (const s of strips) if (s.tile !== undefined && !ground.tiles.has(s.tile)) out.push(`seat: "${s.tile}" non è un terreno su cui si cammina all'aperto in questo mondo (${codes()})`);
  if (spec.seat && Array.isArray(spec.seat.section) && sectionWidth(strips) > o.S - 2 * PRECINCT_LOT) out.push(`seat: larga ${sectionWidth(strips)} caselle, un luogo ne ha ${o.S}`);
  if (!Object.values(spec.places).some((p) => p.part === 'lot' || p.part === 'complex')) out.push('places: niente vi sta in piedi, almeno un lotto (lot) o un complesso (complex)');
  if (o.kind?.service && !spec.premises?.ring) out.push('ring: su questo impianto si corre, la sua sede è un anello chiuso (seat, ring true)');
  const [w, h] = spec.footprint;
  if (ground.sizes && !ground.sizes.some(([a, b]) => a === w && b === h)) out.push(`width × height: ${w} × ${h} non sta nella sua terra, che tiene ${ground.sizes.map(([a, b]) => `${a} × ${b}`).join(', ')}`);
  if (out.length) return out;
  const v = voiceOf(spec, xml);
  const sideOf = (m: string) => ground.massings.get(m)?.side;
  out.push(...provePrecinct(v, sideOf, o.S));
  if (out.length) return out;
  for (let k = 0; k < SHEET_LIMITS.tries; k++) {
    const r = runPrecinct(v, 2003 + 11 * k, [0, 0], sideOf);
    if ('why' in r) return [r.why];
    for (const p of precinctPlaces(r)) {
      if (spec.places[p.letter].part !== 'lot') continue;
      const field = seatField(r, v, p.i, p.j, o.S, 0);
      const net = field ? placeSeat(new SignedNets(o.S, p.i, p.j, NO_SIGN), p.i, p.j, [field]).layers.ground?.net : undefined;
      const held = new Set<number>();
      if (net) for (let i = 0; i < o.S * o.S; i++) if (net[i]) held.add(i);
      const lot = lotOf(o.S, held, [Math.sign(p.i - (w - 1) / 2), Math.sign(p.j - (h - 1) / 2)]);
      if (!lot || Math.min(lot.x1 - lot.x0, lot.y1 - lot.y0) + 1 < PRECINCT_LOT) return [`sul luogo ${p.i},${p.j} ("${p.letter}") la sede non lascia un lotto di ${PRECINCT_LOT} caselle: una sezione più stretta, o l’edificio dove la sede non passa`];
    }
  }
  return out;
}

/** The files of the module of a precinct (its manifest, its program), as the kernel writes them. */
export function precinctModuleFiles(spec: PrecinctSpec, xml: string, origin: string): Record<string, string> {
  const id = `${GROUND_FAMILIES.precincts.prefix}${spec.id}`;
  const dir = `modules/${id}/`;
  return {
    [`${dir}manifest.json`]: JSON.stringify({ id, name: spec.name, kind: 'data', version: '0.1.0', origin, description: spec.concept.slice(0, 200), precincts: [spec] }, null, 2) + '\n',
    [`${dir}${spec.program}`]: xml.endsWith('\n') ? xml : `${xml}\n`,
  };
}

/**
 * A voice of the seed as the Council would answer it (what the local models give, the example in the request), fitted to a world: a code its palette
 * has not, or one that is no ground one walks there, is left to the kernel's; none where the world has not the massing it is woven from.
 */
export function precinctAnswer(v: PrecinctVoice, ground: PrecinctGround): PrecinctAnswer | undefined {
  if (Object.values(v.places).some((p) => p.part === 'complex' && !ground.massings.has(p.massing ?? ''))) return undefined;
  const tile = (t: string | undefined) => (t !== undefined && ground.tiles.has(t) ? { tile: t } : {});
  const section = v.seat && (Array.isArray(v.seat.section) ? v.seat.section.map(({ tile: t, ...s }) => ({ ...s, ...tile(t) })) : v.seat.section);
  return {
    key: v.id,
    name: v.name,
    place: v.place,
    concept: v.concept,
    names: v.names ?? [],
    width: v.footprint[0],
    height: v.footprint[1],
    program: v.xml.replace(/<!--[\s\S]*?-->\s*/g, '').trim(),
    places: Object.entries(v.places).map(([letter, { tile: t, ...p }]) => ({ letter, ...p, ...tile(t) })),
    ...(v.seat ? { seat: { letters: v.seat.letters, section, ...(v.seat.radius !== undefined ? { radius: v.seat.radius } : {}) } } : {}),
    ...(v.premises?.ring ? { ring: true } : {}),
    environments: (v.environments ?? []).filter((e) => ground.environments.has(e)),
  };
}
