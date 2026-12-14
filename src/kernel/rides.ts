// The vehicles of a setting (T678, ADR-0364): what the people of a world ride, as its age has them. In the fourth run of the beta every
// universe had 0-1 vehicles in its library (neapolis only a sledge, where the author expected scooters and motorbikes): the Council forged one
// when a request happened to name it, and the composer could put only what the library had (ADR-0342: the AI writes the library, the kernel
// composes the world). Here, pure: the vehicles a theme of the Genesis rides (`SETTING_RIDES`, a list for each of the seven themes; a theme
// written by hand, one of its own on land and one on the water, which the Narrator names), the requests the Forge receives for them, and which of
// them the library lacks (`ridesLacking`: a vehicle of the Council of the same medium whose name says it). The Genesis asks the Forge for the
// ones its cast lacks; the director of the library (`rides`, library.ts) for those a world of before lacks.

import { themeOfText, type WorldTheme } from './themes';
import type { VehicleMedium } from './vehicle';
import { vehicleMediumIn, worldMedia } from './vehicleclaim';

/** A vehicle of a setting. */
export interface SettingRide {
  /** Its own key, stable: the deficit of the library says it (`rides:<key>`). */
  key: string;
  medium: VehicleMedium;
  /**
   * What the Forge is asked, in the language of the world as the Genesis's cast (the Italian of today's universes): its first word the noun its
   * name begins with, so even the local models name it as what it is (and give it `vehicle`).
   */
  request: string;
  /** The words of a name that are this vehicle (accents off, lower case), in the first words of the name: a vehicle of the library named so is it. */
  words: RegExp;
}

const ride = (key: string, medium: VehicleMedium, request: string, words: RegExp): SettingRide => ({ key, medium, request, words });

// The vehicles one meets on the water in more than one setting: a rowing boat by a shore.
const BOAT = ride('boat', 'water', 'barca a remi tirata a riva o legata a un palo, con cui si va sull’acqua vicina', /\b(?:barc(?:a|he|hetta|hette|one|oni)|gozz[oi]|sandol[oi]|boats?|rowboats?|skiffs?|dinghy)\b/);

/**
 * The vehicles of each theme of the Genesis (`WORLD_THEMES`), the most common first: what its people leave in the street, in the yard, on the
 * shore. Never what runs on rails or flies (the kernel moves neither: a tram, an airship, a flying car stay things).
 */
export const SETTING_RIDES: Readonly<Record<WorldTheme['id'], readonly SettingRide[]>> = {
  moderno: [
    ride('scooter', 'land', 'motorino parcheggiato a bordo strada, col casco appeso al manubrio, su cui si sale e si va per la città', /\b(?:motorin[oi]|scooters?|ciclomotor[ei]|vespa|mopeds?)\b/),
    ride('motorbike', 'land', 'moto parcheggiata sul cavalletto lungo il marciapiede, su cui si sale e si corre per i viali', /\b(?:moto|motociclett[ae]|motorbikes?|motorcycles?)\b/),
    ride('bicycle', 'land', 'bicicletta da città appoggiata al palo di un lampione, con cui si pedala per le strade', /\b(?:biciclett[ae]|bici|bicycles?|bikes?)\b/),
    ride('car', 'land', 'utilitaria parcheggiata lungo il marciapiede, con cui si guida per i viali e fino alla tangenziale', /\b(?:utilitari[ae]|automobil[ei]|auto|macchin[ae]|cars?|taxi|furgon(?:e|i|cino))\b/),
    BOAT,
  ],
  medievale: [
    ride('cart', 'land', 'carretto a mano dei contadini, con due ruote e le stanghe, che si spinge per le strade del borgo', /\b(?:carrett[oiae]|handcarts?|carts?)\b/),
    ride('wagon', 'land', 'carro del fieno a quattro ruote, con cui si va per le strade dei carrettieri', /\b(?:carr[oi]|wagons?|oxcarts?)\b/),
    BOAT,
  ],
  steampunk: [
    ride('carriage', 'land', 'carrozza di città con le lanterne di ottone, ferma davanti a un portone, con cui si va per le strade di ciottoli', /\b(?:carrozz[ae]|calesse|calessi|lando|carriages?)\b/),
    ride('velocipede', 'land', 'velocipede di ferro a ruota alta, appoggiato a un lampione a gas, con cui si pedala per le strade', /\b(?:velociped[ei]|biciclett[ae]|bicycles?|velocipedes?)\b/),
    ride('cart', 'land', 'carretto delle consegne delle officine, a due ruote, che si spinge per le strade', /\b(?:carrett[oiae]|carts?|handcarts?)\b/),
    ride('steamboat', 'water', 'battello a vapore dei canali, col fumaiolo di rame, legato a una banchina', /\b(?:battell[oi]|vaporett[oi]|piroscaf[oi]|steamboats?|steamers?)\b/),
  ],
  futuristico: [
    ride('scooter', 'land', 'scooter elettrico con le luci al neon, parcheggiato sotto un viadotto, su cui si sale e si va per la metropoli', /\b(?:scooters?|motorin[oi]|ciclomotor[ei]|mopeds?)\b/),
    ride('motorbike', 'land', 'moto a celle dei corrieri, parcheggiata lungo il marciapiede, su cui si sale e si corre fra le torri', /\b(?:moto|motociclett[ae]|motorbikes?|motorcycles?)\b/),
    ride('taxi', 'land', 'taxi a guida manuale fermo a bordo strada sotto la pioggia, con cui si va per i viali', /\b(?:taxi|auto|automobil[ei]|utilitari[ae]|cars?|taxicabs?)\b/),
    ride('motorboat', 'water', 'motoscafo delle coste allagate, legato a un pontile', /\b(?:motoscaf[oi]|barc(?:a|he|hetta|one)|motorboats?|boats?)\b/),
  ],
  western: [
    ride('wagon', 'land', 'carro dei coloni col telone, fermo davanti all’emporio, con cui si va per le piste', /\b(?:carr[oi]|wagons?)\b/),
    ride('buggy', 'land', 'calesse leggero a due ruote, fermo davanti al saloon, con cui si va in città', /\b(?:calesse|calessi|bigh[ae]|buggy|buggies)\b/),
    ride('stagecoach', 'land', 'diligenza della posta, ferma alla stazione di posta, con cui si va da una città all’altra', /\b(?:diligenz[ae]|stagecoach(?:es)?)\b/),
    BOAT,
  ],
  pirates: [
    ride('longboat', 'water', 'scialuppa a remi tirata sulla spiaggia, con cui si va dalla riva alle navi della baia', /\b(?:scialupp[ae]|longboats?|lifeboats?)\b/),
    ride('fishing', 'water', 'gozzo dei pescatori legato al molo, con cui si esce a pescare fra le isole', /\b(?:gozz[oi]|pescherecc(?:io|i)|barc(?:a|he|hetta|one)|boats?|skiffs?)\b/),
    ride('cart', 'land', 'carretto della canna da zucchero, a due ruote, che si spinge dalle piantagioni al porto', /\b(?:carrett[oiae]|carts?|handcarts?)\b/),
  ],
  space: [
    ride('shuttle', 'void', 'navetta da carico ormeggiata a un bordo d’attracco, con cui si attraversa il vuoto fra le stazioni', /\b(?:navett[ae]|shuttles?)\b/),
    ride('rover', 'land', 'rover a sei ruote delle piste dei pianeti, fermo accanto a una cupola, con cui si va per le piane di frontiera', /\b(?:rovers?|jeep|fuoristrada)\b/),
  ],
};

/** A theme written by hand (T678): one vehicle of its own on land, one on the water; the Narrator names them as its age has them. */
const OWN_RIDES: readonly SettingRide[] = [
  ride('own-land', 'land', 'mezzo con cui la gente di questo mondo va per le sue strade, come lo ha il suo tempo (un carro, un carretto, una bicicletta, un motorino…): si sale e si guida', /./),
  ride('own-water', 'water', 'barca con cui la gente di questo mondo va sull’acqua vicina, come la ha il suo tempo', /./),
];

/** The most vehicles a setting asks the library for (T678): beyond, the world has enough of them, whatever their names. */
export const RIDES_FLOOR = 5;

/** The vehicles of its setting a Genesis asks the Forge for (T678), the most common first: the director of the library asks for the rest. */
export const GENESIS_RIDES = 3;

/**
 * The vehicles of a universe's setting (T678): those of its theme (`prompts/theme.md` a text of the list as it is), else one on land and one on
 * the water of its own; of the media its world has (the void only in a world of the void).
 */
export function settingRides(theme: string | undefined, geography: unknown): SettingRide[] {
  const media = worldMedia(geography);
  const id = theme === undefined ? 'medievale' : themeOfText(theme)?.id;
  const list = id ? SETTING_RIDES[id] : OWN_RIDES;
  return list.filter((r) => media.includes(r.medium)).slice(0, RIDES_FLOOR);
}

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** The first words of a name, before what it belongs to («Motorino rosso del fornaio» → «motorino rosso»). */
const head = (name: string) => fold(name).split(/\s+(?:of|with|for|from|del|della|dello|dei|degli|delle|di|da|con|per)\s+|[,;:(–—-]/)[0] ?? '';

/** Whether a ride is one of a theme written by hand (`OWN_RIDES`): any vehicle of its medium is it. */
const own = (r: SettingRide) => r.key.startsWith('own-');

/** Whether a vehicle of the library (its name and medium) is a vehicle of the setting. */
export const isRide = (r: SettingRide, v: { name: string; medium: VehicleMedium }): boolean => v.medium === r.medium && (own(r) || r.words.test(head(v.name)));

/** The keys of the setting's vehicles the library lacks (T678), in the setting's order: none of the library's vehicles of its medium is named so. */
export function ridesLacking(setting: readonly SettingRide[], library: ReadonlyArray<{ name: string; medium: VehicleMedium }>): string[] {
  return setting.filter((r) => !library.some((v) => isRide(r, v))).map((r) => r.key);
}

/**
 * Whether a request of the Genesis's cast already asks for a vehicle of the setting (its words in the first words of the request; for a theme
 * written by hand, any vehicle of its medium): the kernel does not ask it twice.
 */
export const asksRide = (r: SettingRide, request: string, media?: readonly VehicleMedium[]): boolean =>
  own(r) ? vehicleMediumIn(request, [], media) === r.medium : r.words.test(head(request));
