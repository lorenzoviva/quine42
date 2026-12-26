// The catalogues as they were written in the kernel until T778 (`themes.ts`, `rides.ts`, `furniture.ts`, `complexinterior.ts` of the kernel
// 0.14.61): the regular expressions on the names of the vehicles and of the furniture, word for word, and what the kernel answered with them.
// The independent reference of tests/world-settings.test.ts and of lab/scripts/cataloghi-parita.ts: the lists of words of the seed's module
// `world.settings` give the same answers on every name of the libraries. Never imported by `src/`, never corrected: it says what was.

import type { RoomUse } from '../src/kernel/brickfabric';
import type { ZoneKind } from '../src/kernel/complexplan';
import { INTERIOR_LIMITS, type InteriorRule } from '../src/kernel/furnish';
import type { VehicleMedium } from '../src/kernel/vehicle';
import { vehicleMediumIn } from '../src/kernel/vehicleclaim';

export interface RideBefore {
  key: string;
  medium: VehicleMedium;
  request: string;
  words: RegExp;
}

const ride = (key: string, medium: VehicleMedium, request: string, words: RegExp): RideBefore => ({ key, medium, request, words });

// The vehicles one meets on the water in more than one setting: a rowing boat by a shore.
const BOAT = ride('boat', 'water', 'barca a remi tirata a riva o legata a un palo, con cui si va sull’acqua vicina', /\b(?:barc(?:a|he|hetta|hette|one|oni)|gozz[oi]|sandol[oi]|boats?|rowboats?|skiffs?|dinghy)\b/);

export const RIDES_BEFORE: Readonly<Record<string, readonly RideBefore[]>> = {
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

export const OWN_RIDES_BEFORE: readonly RideBefore[] = [
  ride('own-land', 'land', 'mezzo con cui la gente di questo mondo va per le sue strade, come lo ha il suo tempo (un carro, un carretto, una bicicletta, un motorino…): si sale e si guida', /./),
  ride('own-water', 'water', 'barca con cui la gente di questo mondo va sull’acqua vicina, come la ha il suo tempo', /./),
];

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const headBefore = (name: string) => fold(name).split(/\s+(?:of|with|for|from|del|della|dello|dei|degli|delle|di|da|con|per)\s+|[,;:(–—-]/)[0] ?? '';
const isOwn = (r: RideBefore) => r.key.startsWith('own-');
export const isRideBefore = (r: RideBefore, v: { name: string; medium: VehicleMedium }): boolean => v.medium === r.medium && (isOwn(r) || r.words.test(headBefore(v.name)));
export const asksRideBefore = (r: RideBefore, request: string, media?: readonly VehicleMedium[]): boolean =>
  isOwn(r) ? vehicleMediumIn(request, [], media) === r.medium : r.words.test(headBefore(request));

export interface KindBefore {
  key: string;
  words: RegExp;
  uses: readonly RoomUse[];
  home: boolean;
  request: string;
  used?: true;
}

const BED_WORDS = /\b(lett[oi]|bed|branda|giaciglio|culla|cuccett)/;
const WARDROBE_WORDS = /\b(armad|wardrobe|cassettone|comò|cassapanca|baule|chest)/;
const STOVE_WORDS = /\b(forn[oi]|stove|oven|fornell|focolare|camino|stufa)/;
const CUPBOARD_WORDS = /\b(credenz|madia|cupboard|dresser|dispensa)/;
const TABLE_WORDS = /\b(tavol|table|desco)/;
const CHAIR_WORDS = /\b(sedi[ae]|chairs?|sgabell|stools?|seggiol)/;
const SOFA_WORDS = /\b(divan|sofa|poltron|armchair)/;
const COUNTER_WORDS = /\b(bancone|banco|counter)\b/;
const SHELF_WORDS = /\b(scaffal|shelf|rastrellier|rack)/;
const BATH_WORDS = /\b(vasc[ah]|tinozz|lavab|catin|bidet|gabinett|latrin|toilet|bathtub|tub\b|washstand|basin|doccia|shower|bagnarol)/;
const FITTING_WORDS = /\b(camerin|paravent|spogliatoi|fitting|changing|cabin[ae] (di )?prova)/;
const VENDING_WORDS = /\b(distributor[ei]|vending|macchinett)/;
const TILL_WORDS = /\b(registrator|cassa registratrice|register|till|cash)/;

/** Every list of words of the furniture, by the name it had. */
export const FURNITURE_WORDS_BEFORE: Readonly<Record<string, RegExp>> = { bed: BED_WORDS, wardrobe: WARDROBE_WORDS, stove: STOVE_WORDS, cupboard: CUPBOARD_WORDS, table: TABLE_WORDS, chair: CHAIR_WORDS, sofa: SOFA_WORDS, counter: COUNTER_WORDS, shelf: SHELF_WORDS, bath: BATH_WORDS, fitting: FITTING_WORDS, vending: VENDING_WORDS, till: TILL_WORDS };

const kind = (key: string, words: RegExp, uses: readonly RoomUse[], home: boolean, request: string, used?: true): KindBefore => ({ key, words, uses, home, request, ...(used ? { used } : {}) });

export const KINDS_BEFORE: readonly KindBefore[] = [
  kind('table', TABLE_WORDS, ['kitchen', 'living', 'dining-hall', 'tavern', 'bar', 'saloon'], true, 'tavolo da pranzo delle case di questo mondo, come lo fanno il suo tempo e i suoi artigiani, attorno a cui la famiglia mangia: un mobile da mettere in una stanza'),
  kind('chair', CHAIR_WORDS, ['kitchen', 'living', 'dining-hall'], true, 'sedia delle case di questo mondo, come la fanno il suo tempo e i suoi artigiani, su cui ci si siede a tavola: un mobile da mettere in una stanza'),
  kind('bed', BED_WORDS, ['bedroom', 'hotel-room'], true, 'letto delle case di questo mondo, come lo fanno il suo tempo e i suoi artigiani, in cui si dorme: un mobile da mettere in una camera'),
  kind('wardrobe', WARDROBE_WORDS, ['bedroom', 'hotel-room', 'living'], true, 'armadio delle camere di questo mondo, come lo fanno il suo tempo e i suoi artigiani, in cui si ripongono i panni: un mobile da mettere in una stanza'),
  kind('stove', STOVE_WORDS, ['kitchen'], true, 'fornello delle cucine di questo mondo, come lo ha il suo tempo, su cui si cuoce il mangiare: un mobile da mettere in una cucina'),
  kind('cupboard', CUPBOARD_WORDS, ['kitchen', 'living', 'dining-hall'], true, 'credenza delle cucine di questo mondo, come la fanno il suo tempo e i suoi artigiani, in cui si tengono i piatti e le provviste: un mobile da mettere in una stanza'),
  kind('counter', COUNTER_WORDS, ['shop', 'tavern', 'bar', 'saloon', 'dining-hall'], false, 'bancone delle botteghe e delle osterie di questo mondo, come lo ha il suo tempo, dietro cui sta chi serve: un mobile da mettere in una sala'),
  kind('shelf', SHELF_WORDS, ['shop', 'storeroom'], false, 'scaffale delle botteghe e dei magazzini di questo mondo, come lo ha il suo tempo, su cui si mette in fila la merce: un mobile da mettere contro un muro'),
  // A function used without furniture (T727, C5): asked only where the kinds of unit of the world have rooms of that function.
  kind('bath', BATH_WORDS, ['bathroom'], false, 'vasca o tinozza del bagno delle case di questo mondo, come la ha il suo tempo, in cui ci si lava: un mobile da mettere in un bagno', true),
  kind('sofa', SOFA_WORDS, ['living'], false, 'divano del salotto delle case di questo mondo, come lo fanno il suo tempo e i suoi artigiani, su cui la famiglia siede la sera: un mobile da mettere in una stanza', true),
  kind('fitting', FITTING_WORDS, ['fitting'], false, 'camerino con la tenda delle botteghe di vestiti di questo mondo, come lo ha il suo tempo, in cui si provano i panni: un mobile da mettere contro un muro', true),
  kind('vending', VENDING_WORDS, ['vending'], false, 'distributore automatico di questo mondo, come lo ha il suo tempo, da cui si prende da mangiare e da bere: un mobile da mettere contro un muro', true),
];

export const ESSENTIAL_BEFORE: Readonly<Partial<Record<RoomUse, readonly string[]>>> = {
  kitchen: ['table', 'chair'],
  living: ['table', 'chair', 'sofa'],
  'dining-hall': ['table', 'chair'],
  bathroom: ['bath'],
  fitting: ['fitting'],
  vending: ['vending'],
};

const textBefore = (p: { id: string; name: string }): string => `${p.id.replace(/[-_]/g, ' ')} ${p.name}`.toLowerCase();
export const isKindBefore = (words: RegExp, p: { id: string; name: string }): boolean => !p.id.startsWith('part-') && words.test(textBefore(p));

const BARRELS = /\b(botte|botti|barile|barili|barrel|cask)\b/;

export const ROOMS_BEFORE: ReadonlyArray<{ use: RoomUse; words: readonly RegExp[]; count: number }> = [
  { use: 'bedroom', words: [BED_WORDS, WARDROBE_WORDS], count: 2 },
  { use: 'hotel-room', words: [/\b(lett[oi]|bed|branda)/, /\b(armad|wardrobe|cassettone|comò)/], count: 2 },
  { use: 'kitchen', words: [STOVE_WORDS, CUPBOARD_WORDS, TABLE_WORDS, CHAIR_WORDS], count: 3 },
  // The living room's sofa first (T727): a living room of one bay holds one piece, and a cupboard alone was no living room.
  { use: 'living', words: [SOFA_WORDS, /\b(credenz|madia|cupboard|dresser)/, TABLE_WORDS, CHAIR_WORDS, /\b(armad|wardrobe)/], count: 3 },
  { use: 'dining-hall', words: [/\b(tavol|table|desco|pan(c|ch)[ae]|bench)/, CHAIR_WORDS, /\b(credenz|madia|cupboard)/, /\b(banco|bancone|counter)\b/], count: 3 },
  { use: 'tavern', words: [/\b(bancone|banco|counter)\b/, BARRELS, /\b(tavol|table)/], count: 3 },
  { use: 'bar', words: [/\b(bancone|banco|counter)\b/, BARRELS, /\b(tavol|table)/], count: 2 },
  { use: 'saloon', words: [/\b(bancone|banco|counter)\b/, BARRELS, /\b(tavol|table)/], count: 3 },
  { use: 'shop', words: [/\b(bancone|banco|counter)\b/, /\b(bancarell|stall|vetrin|scaffal|shelf)/, /\b(cassa|crate)\b/], count: 2 },
  { use: 'storeroom', words: [BARRELS, /\b(cassa|casse|crate|furniture)\b/, /\b(scaffal|shelf|rastrellier|rack)/], count: 3 },
  // The functions the plan gives since T727 (C5): the bathroom, the fitting rooms, the vending machines. The garage stays free for its
  // vehicle, the common hall is a passage.
  { use: 'bathroom', words: [BATH_WORDS], count: 1 },
  { use: 'fitting', words: [FITTING_WORDS], count: 2 },
  { use: 'vending', words: [VENDING_WORDS, SHELF_WORDS], count: 2 },
];

export const ZONES_BEFORE: ReadonlyArray<{ zone: ZoneKind; words: readonly RegExp[]; count: number }> = [
  { zone: 'fitting', words: [FITTING_WORDS], count: 2 },
  { zone: 'till', words: [TILL_WORDS, COUNTER_WORDS], count: 1 },
  { zone: 'vending', words: [VENDING_WORDS], count: 1 },
  { zone: 'kitchenette', words: [STOVE_WORDS, CUPBOARD_WORDS], count: 2 },
  { zone: 'closet', words: [WARDROBE_WORDS, SHELF_WORDS], count: 1 },
];

/** The rules by function and by zone the kernel made of a library (`complexSeedInterior`), as it made them. */
export function seedRulesBefore(catalogue: ReadonlyArray<{ id: string; name: string }>): InteriorRule[] {
  const list = catalogue.filter((p) => !p.id.startsWith('part-')).map((p) => ({ id: p.id, text: textBefore(p) }));
  const rules: InteriorRule[] = [];
  const take = (words: readonly RegExp[]) => {
    const byWord = words.map((w) => list.filter((p) => w.test(p.text)).map((p) => p.id));
    const furniture: string[] = [];
    for (let n = 0; byWord.some((ids) => n < ids.length); n++) for (const ids of byWord) if (n < ids.length && !furniture.includes(ids[n])) furniture.push(ids[n]);
    return { furniture: furniture.slice(0, INTERIOR_LIMITS.furniture), kinds: byWord.filter((ids) => ids.length).length };
  };
  for (const room of ROOMS_BEFORE) {
    const { furniture, kinds } = take(room.words);
    if (furniture.length) rules.push({ use: room.use, furniture, count: Math.min(INTERIOR_LIMITS.count, Math.max(room.count, kinds)) });
  }
  for (const z of ZONES_BEFORE) {
    const { furniture } = take(z.words);
    if (furniture.length) rules.push({ zone: z.zone, furniture, count: z.count });
  }
  return rules.slice(0, INTERIOR_LIMITS.rules);
}
