// The vehicles of a setting (T678, ADR-0364): what the people of a world ride, as its age has them. In the fourth run of the beta every
// universe had 0-1 vehicles in its library (neapolis only a sledge, where the author expected scooters and motorbikes): the Council forged one
// when a request happened to name it, and the composer could put only what the library had (ADR-0342: the AI writes the library, the kernel
// composes the world). Here, pure: the vehicles a theme of the Genesis rides (`SETTING_RIDES`, a list for each of the seven themes; a theme
// written by hand, one of its own on land and one on the water, which the Narrator names), the requests the Forge receives for them, and which of
// them the library lacks (`ridesLacking`: a vehicle of the Council of the same medium whose name says it). The Genesis asks the Forge for the
// ones its cast lacks; the director of the library (`rides`, library.ts) for those a world of before lacks.
//
// And what runs on the lines of the world's rails (T770, ADR-0420): never of a setting's list, but of the kind of net itself. A line that is
// served (`net.service`) and has no car of its own lacks one (`lineCarsLacking`): its first car, then the one that follows it; the request is
// made of what the kind of net says (`lineRequest`), so no word for what runs on rails is written here.

// What a setting rides is data of the seed's base module `world.settings` (T778, ADR-0443): `Manifest.rides`, by the id of the theme, and `own` for a
// theme written by hand; the words that recognise each are lists (wordlists.ts), never expressions. A universe has its own copy of them
// (`settingsdata.ts`, `ridesOf`); without it, or with one that does not hold, the seed's.

import seedManifest from '../../universe/modules/world.settings/manifest.json';
import { LINK_WORDS } from './language';
import type { LineService } from './trains';
import { themeOfText, WORLD_THEMES, type WorldTheme } from './themes';
import type { VehicleMedium } from './vehicle';
import { vehicleMediumIn, worldMedia } from './vehicleclaim';
import { namesOne, tokensOf, unaccented, type WordsByLanguage } from './wordlists';

/** A vehicle of a setting (`Manifest.rides`). */
export interface SettingRide {
  /** Its own key, stable: the deficit of the library says it (`rides:<key>`). */
  key: string;
  medium: VehicleMedium;
  /**
   * What the Forge is asked, in the language of the world as the Genesis's cast (the Italian of today's universes): its first word the noun its
   * name begins with, so even the local models name it as what it is (and give it `vehicle`).
   */
  request: string;
  /**
   * The words of a name that are this vehicle (accents off, lower case), in the first words of the name: a vehicle of the library named so is
   * it. Without them any vehicle of its medium is it (a theme written by hand: the Narrator names its own).
   */
  words?: WordsByLanguage;
}

/** The vehicles of the settings, by the id of their theme; `own`, those of a world whose theme is written by hand. */
export type RidesBySetting = Readonly<Record<string, readonly SettingRide[]>>;

/** The key of the vehicles of a theme written by hand: one on land, one on the water; the Narrator names them as its age has them. */
export const OWN_RIDES = 'own';

/** What the bundled seed says, whatever universe is there. */
export const SEED_RIDES: RidesBySetting = (seedManifest as unknown as { rides: RidesBySetting }).rides;

/**
 * The vehicles of each theme of the Genesis (`WORLD_THEMES`) in the seed, the most common first: what its people leave in the street, in the yard,
 * on the shore. Never what runs on rails (a line of the world asks for its own: `lineCarsLacking`) nor what flies (an airship, a flying car stay things).
 */
export const SETTING_RIDES = Object.fromEntries(WORLD_THEMES.map((t) => [t.id, SEED_RIDES[t.id] ?? []])) as unknown as Readonly<Record<WorldTheme['id'], readonly SettingRide[]>>;

/** The most vehicles a setting asks the library for (T678): beyond, the world has enough of them, whatever their names. */
export const RIDES_FLOOR = 5;

/** The vehicles of its setting a Genesis asks the Forge for (T678), the most common first: the director of the library asks for the rest. */
export const GENESIS_RIDES = 3;

/**
 * The vehicles of a universe's setting (T678): those of its theme (`prompts/theme.md` a text of the list as it is), else one on land and one on
 * the water of its own; of the media its world has (the void only in a world of the void). `rides`, the catalogue of the universe (`ridesOf`).
 */
export function settingRides(theme: string | undefined, geography: unknown, rides: RidesBySetting = SEED_RIDES): SettingRide[] {
  const media = worldMedia(geography);
  const id = theme === undefined ? WORLD_THEMES[0].id : (themeOfText(theme)?.id ?? OWN_RIDES);
  const list = Object.hasOwn(rides, id) ? rides[id] : (SEED_RIDES[id] ?? []);
  return list.filter((r) => media.includes(r.medium)).slice(0, RIDES_FLOOR);
}

/**
 * The first words of a name, without accents, before what it belongs to («Motorino rosso del fornaio» → «motorino rosso»): up to the first sign
 * or the first word that links it to something else (`LINK_WORDS`), as long as something stands before and after it.
 */
export function rideHead(name: string): string {
  const said = (unaccented(name).split(/[,;:(–—-]/)[0] ?? '').split(/\s+/);
  const at = said.findIndex((w, i) => i > 0 && i < said.length - 1 && LINK_WORDS.has(w));
  return (at < 0 ? said : said.slice(0, at)).join(' ');
}

/** Whether a vehicle of the library (its name and medium) is a vehicle of the setting. */
export const isRide = (r: SettingRide, v: { name: string; medium: VehicleMedium }): boolean => v.medium === r.medium && (!r.words || namesOne(tokensOf(rideHead(v.name)), r.words));

/** The keys of the setting's vehicles the library lacks (T678), in the setting's order: none of the library's vehicles of its medium is named so. */
export function ridesLacking(setting: readonly SettingRide[], library: ReadonlyArray<{ name: string; medium: VehicleMedium }>): string[] {
  return setting.filter((r) => !library.some((v) => isRide(r, v))).map((r) => r.key);
}

/**
 * Whether a request of the Genesis's cast already asks for a vehicle of the setting (its words in the first words of the request; for a theme
 * written by hand, any vehicle of its medium): the kernel does not ask it twice.
 */
export const asksRide = (r: SettingRide, request: string, media?: readonly VehicleMedium[]): boolean =>
  r.words ? namesOne(tokensOf(rideHead(request)), r.words) : vehicleMediumIn(request, [], media) === r.medium;

// --- What runs on the lines (T770, ADR-0420) ------------------------------------------------------------------------------------------

/** A served line of the world's rails as its kind of net says it: its service, the name of the line, whether its rails lie in the street. */
export interface ServedNet extends LineService {
  name: string;
  /** What its module says it is, where it says more than its name. */
  about?: string;
  street: boolean;
}

/** A car a line of the world lacks: what the Forge is asked, and which of the line's two cars it will be. */
export interface LineCar {
  /** The deficit of the library says it (`rides:<key>`): the id of the kind of net, with `COACH` for the car that follows. */
  key: string;
  line: ServedNet;
  /** The module of the line's first car, for the car that follows it in its train; absent, this is the first. */
  behind?: string;
}

/** What marks the key of the car that follows the first one. */
export const COACH = ':coach';

/** Whether the key of a ride is a line's (its kind of net, `net.<name>`), not one of a setting's (`SettingRide.key`). */
export const isLineKey = (key: string): boolean => key.startsWith('net.');

/**
 * The cars the served lines of a world lack (T770), a line after the other: its first car, where the line says none that is there and the
 * library has none that is no other line's; then, once the Council made it one, the car that follows it, where its train has more than one.
 * `cars`: the vehicles on rails of the library long enough for a line (their module), and whether the Council made them. At most two a line.
 */
export function lineCarsLacking(lines: readonly ServedNet[], cars: ReadonlyMap<string, { council: boolean }>): LineCar[] {
  const said = new Set(lines.flatMap((l) => [l.vehicle, l.coach]));
  const free = [...cars.keys()].some((id) => !said.has(id));
  return lines.flatMap((line): LineCar[] => {
    const first = line.vehicle !== undefined ? cars.get(line.vehicle) : undefined;
    if (!first) return free ? [] : [{ key: line.net, line }];
    return line.cars > 1 && first.council && !(line.coach !== undefined && cars.has(line.coach)) ? [{ key: `${line.net}${COACH}`, line, behind: line.vehicle! }] : [];
  });
}

/** What is asked for a line, in a line (the words of the kind of net; the shortfalls and the feed show it): what the Forge is told more is its own (`ForgeLine`). */
export const lineRequest = (car: LineCar, first?: string): string =>
  car.behind ? `la carrozza che segue «${first ?? car.behind}» sui binari di «${car.line.name}»` : `${car.line.ride ?? 'ciò che porta la gente'}, sui binari di «${car.line.name}»`;
