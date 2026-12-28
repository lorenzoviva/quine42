// Offline models: deterministic, themed (medieval), no network. They answer every agent task from
// its structured `data`, so the whole Council works in tests and without an API key. They sometimes
// answer badly on purpose, so the discard-and-regenerate path is always exercised.

import { emptyUsage, type Limits, type AiModels, type TextCall } from './models';
import { SEED_WORLD } from '../lived';
import { ruleDecisions, type DecisionCall, type DecisionModels, type Decisions } from './decisions';
import { hashStr, Rng } from '../rng';
import type { Concept, ForgeLine, ForgeRequest, PhysicsSpec } from '../agents/forge';
import type { NpcContext } from '../agents/minds';
import { fallbackDeath } from '../gameSetup';
import { trimGlance } from '../glance';
import { italianName } from '../internalNames';
import { symbolTokens } from '../../mj/symbols';
import { boxOf, classOf, landmarkClassOf } from '../../mj/classes';
import { MOCK_SMALL_HOUSE_PROGRAM } from './mockStructure';
import { parseXml, type XmlElement } from '../../mj/xml';
import { RESERVED_PART_SYMBOLS } from '../worldparts';
import { mockVesselProgram } from './mockVessel';
import { vehicleMediumIn } from '../vehicleclaim';
import { saysDrift } from '../windborne';
import { STRATA_EXAMPLE } from '../strata';
import type { WorldProp } from '../worldprops';
import type { ListsStart } from '../agents/ownlists';

/** The vehicles and the furniture of a universe (T823): offline those its age starts from, each by its key; and what carries people along its main roads, where the start says none. */
function plainLists(s: ListsStart | undefined): Record<string, unknown> {
  if (!s) return {};
  const coach = { key: 'coach', medium: 'land', line: true, request: 'corriera coperta, coi sedili in fila, che passa a orario per le strade maestre', words: ['corriera', 'corriere'], words_en: ['coach', 'coaches'] };
  const rides: Array<Record<string, unknown>> = s.rides.map((r) => ({ key: r.key }));
  return {
    ...(s.asked.rides ? { rides: s.roads && !s.rides.some((r) => r.line) ? [...rides.slice(0, 5), coach] : rides.slice(0, 6) } : {}),
    ...(s.asked.furniture ? { furniture: Object.entries(s.furniture).flatMap(([key, k]) => (k.request !== undefined ? [{ key }] : [])) } : {}),
  };
}

/** The plainest precinct (T795), of any size its land holds: buildings of the world on a yard, called as its kind is. */
function plainPrecinct(d: { kind?: { key?: string; names?: string[] }; sizes?: Array<[number, number]>; tiles?: string[]; structures?: string[] }): Record<string, unknown> {
  const [width, height] = d.sizes?.[0] ?? [2, 2];
  const word = d.kind?.names?.[0] ?? 'campo della fiera';
  const tile = d.tiles?.includes('p') ? { tile: 'p' } : {};
  return {
    key: d.kind?.key ?? 'fairground',
    name: word,
    place: word.charAt(0).toUpperCase() + word.slice(1),
    concept: `${word}: uno spiazzo battuto con un edificio in piedi`,
    names: d.kind?.names ?? [word],
    width,
    height,
    program: '<sequence values="APBCEXLY" symmetry="()">\n  <one in="P" out="L" steps="1"/>\n  <all in="P" out="Y"/>\n</sequence>',
    places: [
      { letter: 'L', part: 'lot', role: 'civic', concept: d.structures?.[0] ?? 'casa comune', ...tile },
      { letter: 'Y', part: 'yard', ...tile },
    ],
  };
}

/**
 * A mechanic as a bundle (T788, ADR-0447), as a careful engineer writes one: a lottery. Its system keeps in its store how many tickets were
 * played and shows it to every wanderer; its stall is a thing of the world that sells the tickets and opens a board of its own; its ticket is
 * a plain item of its pack. The ids the code names are those the kernel gives (`obj.<name>`, `item.<name>`).
 */
const LOTTERY_BUNDLE = {
  name: 'Lotteria',
  description: 'Al banco si comprano i biglietti; dalla scheda si giocano, e il borgo tiene il conto di quanti ne sono stati giocati.',
  panel: {
    title: 'Lotteria',
    elements: [
      { type: 'text', label: 'Biglietti', field: 'lottery.tickets' },
      { type: 'text', label: 'Giocati nel borgo', field: 'lottery.played' },
      { type: 'button', id: 'gioca', label: 'Gioca un biglietto' },
    ],
  },
  logic: [
    '-- Lotteria: i biglietti comprati al banco si giocano dalla scheda; il conto dei giocati resta nel magazzino.',
    'local M = {}',
    'local TICKET = "item.biglietto-della-lotteria"',
    'local function shown(user)',
    '  ecs.set(user, "lottery", { tickets = inventory.count(user, TICKET), played = world.store_get("played") or 0 })',
    'end',
    'function M.on_ui(user, action)',
    '  if action ~= "gioca" then return nil end',
    '  if inventory.count(user, TICKET) < 1 then',
    '    shown(user)',
    '    return "Non hai biglietti: si comprano al banco."',
    '  end',
    '  inventory.remove(user, TICKET, 1)',
    '  world.store_set("played", (world.store_get("played") or 0) + 1)',
    '  shown(user)',
    '  return "Hai giocato un biglietto."',
    'end',
    'function M.update(dt)',
    '  for _, w in ipairs(world.wanderers()) do shown(w.id) end',
    'end',
    'return M',
  ].join('\n'),
  cases: [
    {
      title: 'Si compra un biglietto',
      story: 'Il viandante compra un biglietto al banco: la scheda ne conta uno.',
      entities: [{ module: 'obj.banco-della-lotteria', x: 1, y: 0 }],
      steps: [{ type: 'act', entity: 0, action: 'buy' }],
      duration: 1,
      watch: ['lottery.tickets'],
      lines: [4, 5, 19],
    },
    {
      title: 'Si gioca un biglietto',
      story: 'Il viandante ha un biglietto e lo gioca: i giocati nel borgo salgono a uno.',
      items: [{ name: 'Biglietto della lotteria' }],
      steps: [{ type: 'button', action: 'gioca' }],
      duration: 1,
      watch: ['lottery.played'],
      lines: [13, 14],
    },
  ],
  things: [
    {
      name: 'Banco della lotteria',
      description: 'Un banco di legno con una cassetta per i biglietti e un tabellone appeso.',
      look: 'un banco basso di legno chiaro con una cassetta di latta sopra e una tavola scura appesa dietro, larga quanto il banco',
      solid: true,
      takeable: false,
      actions: [
        { id: 'buy', label: 'Compra un biglietto' },
        { id: 'board', label: 'Guarda il tabellone' },
      ],
      logic: [
        '-- Banco della lotteria: vende i biglietti e mostra il tabellone.',
        'local M = {}',
        'function M.on_act(id, user, action)',
        '  if action == "buy" then',
        '    inventory.add(user, "item.biglietto-della-lotteria", 1)',
        '    return "Ecco il tuo biglietto."',
        '  end',
        '  if action == "board" then ui.open(user, "tabellone", { entity = id }) end',
        '  return nil',
        'end',
        'function M.on_ui(user, action, value, ctx)',
        '  if action == "chiudi" then ui.close(user) end',
        '  return nil',
        'end',
        'return M',
      ].join('\n'),
      panels_json: JSON.stringify([
        { id: 'tabellone', title: 'Tabellone', elements: [{ type: 'label', label: 'I biglietti giocati finora nel borgo' }, { type: 'text', label: 'Giocati', field: 'lottery.played' }, { type: 'button', id: 'chiudi', label: 'Chiudi' }] },
      ]),
    },
  ],
  pack: [{ name: 'Biglietto della lotteria', description: 'Un rettangolo di carta spessa con un numero stampato a mano.', category: 'misc', weight: 0.1, stack: 20, tags: ['biglietto'], look: 'un cartoncino color crema grande quanto un palmo' }],
};

/** Offline planet names for `genesis.atlas` (T450). */
const PLANET_NAMES = ['Aldora', 'Crios', 'Vespera', 'Talia', 'Orione', 'Nereide', 'Solaria', 'Aurelia'];
const SUFFIX = ['di Valmora', 'dei Sussurri', 'del Re Muto', 'delle Lanterne', 'Senza Ritorno', "dell'Eco", 'del Primo Passo', 'delle Rune', 'del Nastro', 'Immobile'];

const VILLAGER = [
  'Benvenuto a Valmora, viandante. Il pane del forno di piazza è il migliore del regno.',
  'Mio nonno camminò verso est per quaranta giorni. Dice che la strada lo riportò a casa: io dico che sbagliava strada.',
  'Le lettere che brillano nel terreno? Mia madre diceva di non toccarle in ordine sbagliato. Superstizioni.',
  'Al mercato di domani arrivano i tessitori dal nord: se cerchi stoffa buona, è il momento.',
  'Le guardie del castello pagano bene chi porta notizie dei briganti del bosco.',
  'Dicono che il vecchio mago della torre sappia leggere le rune. Io non ci andrei, di notte.',
  'Se hai sete, il pozzo dietro la locanda ha l’acqua più fresca.',
  "Ho perso una pecora nel bosco dei sussurri. Se la trovi, ti offro una forma di formaggio.",
  'Il fabbro dice che quest’inverno sarà lungo: sta già forgiando ferri per le slitte.',
  'Le rune isolate portano fortuna, dicono. Io ne tengo una sotto il cuscino.',
];
const CAT = ['Miao.', 'Il gatto ti fissa, poi si lecca una zampa con aria di superiorità.', 'Il gatto si struscia contro una runa e fa le fusa.', 'Mrrr... (insegue una farfalla e la perde)'];

const NPC_WORDS = ['fabbro', 'mercante', 'vecchio', 'vecchia', 'donna', 'uomo', 'bambino', 'bambina', 'guardia', 'mago', 'strega', 'monaco', 'pastore', 'cacciatore', 'eremita', 'oste', 'contadino', 'contadina', 'bardo', 'cavaliere'];
const ITEM_WORDS = ['forbici', 'chiave', 'mela', 'pane', 'lanterna', 'corda', 'spada', 'pozione', 'moneta', 'libro', 'pergamena', 'fiasco', 'ascia', 'martello', 'bacche', 'fungo', 'erba', 'pietra', 'piuma', 'anello'];
const EDIBLE = ['mela', 'pane', 'pozione', 'bacche', 'fungo', 'erba', 'fiasco'];
const STOP = new Set(['un', 'una', 'uno', 'il', 'lo', 'la', 'i', 'gli', 'le', 'che', 'di', 'del', 'della', 'con', 'e', 'a', 'in', 'per', 'crea', 'aggiungi', 'metti', 'voglio', 'fammi', 'genera', 'nuovo', 'nuova', 'personaggio', 'npc', 'oggetto', 'strumento', 'risultato', 'combinazione']);

const NAMES = ['Berta', 'Gualtiero', 'Ilde', 'Ottone', 'Mirella', 'Tancredi', 'Gemma', 'Ugolino', 'Fiora', 'Corrado', 'Agnese', 'Bastiano'];
/** The names of the reserve of the individuals (T664): unlike every name of `NAMES`, so that the individuation never meets them. */
const RESERVE_WOMEN = ['Rosaura', 'Vittoria', 'Lisetta', 'Palmira', 'Ondina', 'Clarice', 'Sabina', 'Edvige', 'Gelsomina', 'Ermengarda', 'Ortensia', 'Iolanda', 'Zaira', 'Cesira', 'Delfina', 'Maddalena', 'Nunzia', 'Kalinda', 'Wanda', 'Yolanda', 'Assunta', 'Beatrice', 'Elvia', 'Ulrica'];
const RESERVE_MEN = ['Ludovico', 'Severino', 'Pietro', 'Amilcare', 'Riccardo', 'Domenico', 'Arnaldo', 'Teodoro', 'Gervasio', 'Fortunato', 'Cipriano', 'Ubaldo', 'Nazzareno', 'Ermete', 'Isidoro', 'Leopoldo', 'Bartolo', 'Callisto', 'Dionigi', 'Edoardo', 'Faustino', 'Ignazio', 'Melchiorre', 'Romolo'];
const RESERVE_ANIMALS = ['Fulmine', 'Macchia', 'Zampa', 'Brina', 'Ombretta', 'Pruno', 'Sorgo', 'Nebbia', 'Grillo', 'Pagliuzza', 'Ruggero', 'Tartufo'];
/** Offline river and lake names for the reserve (T706, ADR-0373): distinct from places, regions and minor waters. */
const MOCK_RIVERS = ['Fiume Brenta', 'Fiume Chiaro', 'Torrente d’Argento', 'Fiume delle Pietre', 'Torrente dei Salici', 'Fiume Smeraldo', 'Torrente del Rame', 'Fiume d’Ambra', 'Torrente del Lupo', 'Fiume delle Felci', 'Torrente del Mulino', 'Fiume delle Nubi', 'Torrente del Falco', 'Fiume delle Canne', 'Torrente Bianco', 'Fiume del Tasso'];
const MOCK_RIVERS_DRY = ['Rio Rosso', 'Torrente delle Gole', 'Rio della Polvere', 'Arroyo del Corvo', 'Rio del Canyon', 'Torrente delle Spine', 'Rio della Cenere', 'Arroyo del Rame', 'Rio delle Pietre', 'Torrente del Falco', 'Rio del Coyote', 'Arroyo d’Ocra', 'Rio del Tramonto', 'Torrente Secco', 'Rio delle Ossa', 'Arroyo della Sabbia'];
const MOCK_LAKES = ['Lago dello Specchio', 'Lago dei Giunchi', 'Lago delle Nubi', 'Lago Verde', 'Lago d’Argento', 'Lago del Vento', 'Lago delle Pietre', 'Lago dei Cigni', 'Lago d’Ambra', 'Lago del Falco'];
const MOCK_LAKES_DRY = ['Salina del Corvo', 'Salina della Polvere', 'Salina d’Argento', 'Salina delle Ossa', 'Lago Rosso', 'Salina del Vento', 'Lago del Canyon', 'Salina d’Ocra', 'Lago delle Gole', 'Salina della Cenere'];
/** The repertoire of the local models' people (T664): lines of no world in particular, whole, with no name in them. */
const LOCAL_LINES = [
  { on: 'greet', text: 'Buongiorno a te.' },
  { on: 'greet', text: 'Che bella giornata, oggi.' },
  { on: 'work', text: 'Il lavoro non aspetta nessuno.' },
  { on: 'work', text: 'Ancora un poco e ho finito.' },
  { on: 'rest', text: 'A quest’ora si sta bene sulla soglia.' },
  { on: 'bye', text: 'Buon cammino.' },
  { on: 'busy', text: 'Scusa, ho le mani occupate.' },
];
const ANIMAL_LINES = [
  { on: 'greet', text: 'Ti annusa le mani e scodinzola.' },
  { on: 'rest', text: 'Si acciambella e chiude gli occhi.' },
  { on: 'work', text: 'Drizza le orecchie e guarda lontano.' },
  { on: 'bye', text: 'Ti segue con lo sguardo.' },
];
const STOCK: Array<[string, string, string, number, number, string[], Record<string, number>?]> = [
  ['Fiasco di vino', 'drink', 'un fiasco impagliato', 1.2, 4, ['locanda', 'cucina'], { thirst: 20, energy: -5 }],
  ['Castagne secche', 'food', 'un sacchetto di castagne', 0.3, 10, ['bosco', 'cucina'], { hunger: 15 }],
  ['Ago e filo', 'tool', 'per rammendare', 0.05, 5, ['stoffa', 'casa']],
  ['Falcetto', 'tool', "una piccola falce per l'erba", 0.8, 1, ['contadino', 'taglio', 'metallo']],
  ['Fune di canapa', 'material', 'corda robusta', 0.8, 5, ['bottega']],
  ['Lucerna', 'light', 'una lampada a olio di terracotta', 0.5, 1, ['luce', 'casa']],
  ['Ricotta', 'food', 'ricotta fresca in un canestro', 0.5, 3, ['cucina', 'contadino'], { hunger: 20 }],
  ['Erba medica', 'medicine', 'un mazzetto di erbe che curano', 0.05, 10, ['erbe'], { health: 15 }],
];
/** Offline lexicon and stock items for non-Earth worlds (ADR-0360): vivid world names, never explained like a glossary. */
const NON_EARTH_LEXICON: ReadonlyArray<{ word: string; kind: 'food' | 'plant' | 'animal' | 'material'; note: string }> = [
  { word: 'bacche lunn', kind: 'plant', note: 'piccole bacche azzurrine e aspre coltivate nelle serre idroponiche' },
  { word: 'sworkak', kind: 'animal', note: 'pesce pallido dalle scaglie sottili pescato nei mari freddi di Brina' },
  { word: 'foglie vesh', kind: 'plant', note: 'foglie grigio-verdi dall’odore pungente usate per infusi e impacchi' },
  { word: 'fibra krel', kind: 'material', note: 'filamento tenace intrecciato da radici di serra per cime e fasce' },
  { word: 'grano voss', kind: 'plant', note: 'spiga corta e chiara che cresce sotto le lampade delle stazioni' },
  { word: 'miele di tora', kind: 'food', note: 'nettare denso e ambrato raccolto dai bachi di serra tora' },
];
const NON_EARTH_STOCK: ReadonlyArray<Record<string, unknown>> = [
  { name: 'Cesta di bacche lunn', category: 'food', description: 'una cesta leggera colma di bacche lunn appena colte in serra', weight: 0.4, stack: 6, tags: ['cucina', 'serra', 'frutta'], effects: { hunger: 18, thirst: 8 }, equippable: false, look: 'una cesta metallica traforata piena di bacche azzurrine', shape: 'fruit', use: 'consume' },
  { name: 'Sworkak (pesce di Brina)', category: 'food', description: 'trancio essiccato di sworkak salato per i turni di bordo', weight: 0.5, stack: 6, tags: ['cucina', 'stazione', 'viaggio'], effects: { hunger: 26, thirst: -4 }, equippable: false, look: 'un pesce pallido e lungo, seccato al freddo', shape: 'bread', use: 'consume' },
  { name: 'Fiasca di infuso vesh', category: 'drink', description: 'fiasca termica con infuso caldo di foglie vesh', weight: 0.6, stack: 4, tags: ['cucina', 'stazione', 'erbe'], effects: { thirst: 28, energy: 10 }, equippable: false, look: 'una fiasca d’acciaio dal tappo scuro', shape: 'bottle', use: 'consume' },
  { name: 'Impacco di foglie vesh', category: 'medicine', description: 'fascia sterile imbevuta d’estratto di foglie vesh', weight: 0.15, stack: 8, tags: ['cura', 'erbe', 'stazione'], effects: { health: 22 }, equippable: false, look: 'un panno chiaro macchiato di verde-grigio', shape: 'sack', use: 'consume' },
  { name: 'Cima di fibra krel', category: 'material', description: 'matassa robusta di fibra krel, utile per ancorarsi e salire sulle pareti', weight: 0.7, stack: 5, tags: ['bottega', 'stazione', 'viaggio'], equippable: true, bonus: { climb: 12 }, look: 'una matassa argentea e tesa di fibra intrecciata', shape: 'rope', use: 'wear' },
  { name: 'Galletta di grano voss', category: 'food', description: 'gallette croccanti di grano voss pressato per le lunghe traversate', weight: 0.25, stack: 10, tags: ['cucina', 'viaggio'], effects: { hunger: 20 }, equippable: false, look: 'dischi sottili e pallidi legati in un pacchetto', shape: 'bread', use: 'consume' },
  { name: 'Vasetto di miele di tora', category: 'food', description: 'miele di tora ambrato, sigillato sotto vuoto', weight: 0.35, stack: 5, tags: ['cucina', 'serra'], effects: { hunger: 16, energy: 12 }, equippable: false, look: 'un vasetto trasparente pieno di nettare dorato', shape: 'bottle', use: 'consume' },
  { name: 'Torcia a diodi', category: 'light', description: 'lampada da scafo a luce fredda', weight: 0.5, stack: 1, tags: ['luce', 'stazione', 'metallo'], equippable: true, look: 'una torcia cilindrica scura con lente azzurra', shape: 'tool', use: 'light' },
];
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
const words = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').match(/[a-z]+/g) ?? [];

/**
 * The offline Sculptor's program when the library has none of the class (T336, ADR-0176): on the ground a goal and a walker, the walker
 * goes down the potential of a `field` toward the goal leaving a wall, which then rises to the top of the box. It passes the validator.
 */
/** The `<worn>` section the offline Sculptor writes for a zone (T290): the second letter of the program's values, one voxel over the zone. */
export function mockWorn(program: string, zone: string): string {
  const values = /<(?!!)[a-z]+\b[^>]*\svalues="([^"]*)"/i.exec(program.replace(/<!--[\s\S]*?-->/g, ''))?.[1] ?? '';
  const main = symbolTokens(values).filter((t) => t.code !== undefined && !t.error)[1]?.text ?? 'W';
  const rules = zone === 'back' ? [`[rm]/z`, `[rm] z`].map((i) => `<rule in="${i}" out="${main}${i.slice(4)}"/>`) : [`<rule in="[rm] z" out="${main} z"/>`, `<rule in="[rm]z" out="${main}z"/>`, `<rule in="z[rm]" out="z${main}"/>`, `<rule in="[rm]/z" out="${main}/z"/>`];
  return `<worn zone="${zone}">\n  <all>${rules.join('')}</all>\n</worn>`;
}

/** The nodes of a program (as `MJX_NODES`): what stands one after the other in a `<sequence>`. */
const NODE_TAGS = new Set(['one', 'all', 'prl', 'sequence', 'markov', 'convolution', 'path', 'map', 'wfc', 'convchain', 'pieces', 'box', 'ellipsoid', 'cylinder', 'cone', 'line']);

/**
 * The offline Sculptor's part of a program (T472, when the local models are asked to cut one, `MockAiModels.parts`): the last rule node of its
 * root `<sequence>` (an `all`, a `prl` or a `one` that starts its own line, after another node), with the letters its rules read and draw;
 * `<none/>` where there is none, or where the grid uses the letters the parts of the seed keep.
 */
export function mockPart(xml: string, nome: string): string {
  let roots: XmlElement[];
  try {
    roots = parseXml(xml);
  } catch {
    return '<none/>';
  }
  const root = roots.find((r) => !['animation', 'action', 'worn'].includes(r.name));
  const values = root?.attrs.values;
  if (!root || root.name !== 'sequence' || !values) return '<none/>';
  const codes = symbolTokens(values).filter((t) => t.code);
  if (codes.some((t) => RESERVED_PART_SYMBOLS.has(t.code!))) return '<none/>';
  const lines = xml.split('\n');
  // The line of the root's closing tag (from 1): the last one before what stands beside it.
  const beside = roots.find((r) => r !== root && r.line > root.line);
  let close = beside ? beside.line - 1 : lines.length;
  while (close > 0 && !lines[close - 1].includes(`</${root.name}>`)) close--;
  const kids = root.children;
  const firstNode = kids.find((k) => NODE_TAGS.has(k.name));
  const letters = (s: string | undefined) => symbolTokens(s ?? '').filter((t) => t.code).map((t) => t.text);
  for (let i = kids.length - 1; i >= 0; i--) {
    const k = kids[i];
    if (!['all', 'prl', 'one'].includes(k.name) || k === firstNode) continue;
    const from = k.line;
    const to = (kids[i + 1]?.line ?? close) - 1;
    if (to < from || !lines[from - 1].trimStart().startsWith(`<${k.name}`)) continue;
    const span = lines.slice(from - 1, to).join('\n');
    if (/<import\b|\s(?:fin|fout|file|tileset|sample)="/.test(span)) continue;
    const rules = [k, ...k.children.filter((c) => c.name === 'rule')];
    const ins = rules.flatMap((r) => [...letters(r.attrs.in), ...letters(r.children.find((c) => c.name === 'in')?.text)]);
    const outs = rules.flatMap((r) => [...letters(r.attrs.out), ...letters(r.children.find((c) => c.name === 'out')?.text)]);
    const reads = [...new Set(ins)];
    const writes = [...new Set(outs)].filter((s) => s !== codes[0].text);
    if (!writes.length) continue;
    return `<part name="finitura" lines="${from}-${to}" reads="${reads.join('')}" writes="${writes.join('')}">The last step of «${nome.replace(/[<>"]/g, '')}»: where ${reads.join(' ') || 'nothing'} is drawn it draws ${writes.join(' ')}. Include it once the shape is built, and give ${writes.join(' ')} your colours.</part>`;
  }
  return '<none/>';
}

export const MOCK_FIELD_PROGRAM = `<sequence values="BCRGW" ground="C" symmetry="(xy)">
  <one in="B C" out="G *" steps="1"/>
  <one in="B C" out="R *" steps="1"/>
  <one temperature="0.2" steps="60">
    <in>RB</in><out>WR</out>
    <field for="R" to="G" on="B"/>
  </one>
  <all in="B W" out="W *"/>
  <prl><rule in="R" out="W"/><rule in="G" out="W"/></prl>
</sequence>`;
/**
 * The seed's pier and reef (T443) as the offline Cartographer writes them for an archipelago (T540): with them the stamp `harbour` lays its pier
 * of `i` and its reefs of `y`, and the offline Pirates have shoals and quays without Gemini. Every other world keeps the palette it had.
 */
const REEF = { code: 'y', name: 'secca', description: "scogli appena sotto il pelo dell'acqua, dove le chiglie si incagliano", color: '#3f8f8c', layer: 'liquid', solid: true, speed: 0.4 };
const ISLAND_TERRAINS = [{ code: 'i', name: 'molo', description: "tavole di legno su pali, sopra l'acqua", color: '#9c7a4e', layer: 'floor', solid: false, speed: 1 }, REEF];
/** What the offline Narrator adds to the first things of an archipelago (T540): a ship's chest (the sunken one of the seabed) and a rowing boat. */
const ISLAND_CAST = [
  { type: 'object', request: 'un forziere da nave cerchiato di ferro' },
  { type: 'object', request: 'una barca a remi dei pescatori' },
];
/** Offline terrains and first things of a world of the void (T450): an airless outer grating, bulkheads, greenhouse glass, docking plating. */
const VOID_GRATING = { code: 'e', name: 'grata esterna', description: 'grata metallica esposta al vuoto, senza aria', color: '#5c6672', layer: 'ground', solid: false, speed: 0.9 };
const VOID_TERRAINS = [
  VOID_GRATING,
  { code: 'a', name: 'paratia blindata', description: 'lamiera spessa rivettata', color: '#6e7b88', layer: 'wall', solid: true, speed: 1 },
  { code: 'c', name: 'vetro di serra', description: 'cupola trasparente delle serre', color: '#7cc2d4', layer: 'wall', solid: true, speed: 1 },
  { code: 'u', name: 'piastra di attracco', description: 'ponte segnato per le capsule', color: '#7a808a', layer: 'floor', solid: false, speed: 1 },
];
const VOID_CAST = [
  { type: 'npc', request: 'un meccanico di scafo che controlla le guarnizioni' },
  { type: 'object', request: 'una vasca idroponica della serra' },
  { type: 'object', request: 'una navetta orbitale da carico' },
];
/** What the local models put in a cellar (T419): the seed's shelf and rack, and a barrel; the crate too (T683, the cellar under the whole house). */
export const CELLAR_FURNITURE = ['cellar-shelf', 'cellar-rack', 'barile', 'furniture'];

/** The world the local models write (T433): the seed's, Valmora; the title of the bible of their Genesis. */
export const LOCAL_WORLD = SEED_WORLD;

/** What one pays with in the world of the local models (T855): the seed's copper coin. */
const LOCAL_COIN = { name: 'Moneta di rame', description: 'Una moneta consumata con un volto illeggibile.', look: 'una piccola moneta tonda di rame, consumata ai bordi' };
const LOCAL_MONEY = { unit: 'monete di rame', one: 'moneta di rame', coins: [{ name: LOCAL_COIN.name, value: 1 }] };

/** Where the answer of a task has what one sees of something (T838): the objects to give it to. */
const GLANCED: Readonly<Record<string, (r: any) => unknown[]>> = {
  'forge.concept': (r) => [r],
  'content.items': (r) => r.items,
  'content.define': (r) => r.items,
  'library.renameItems': (r) => r.items,
  'library.currency': (r) => r.items,
  'npc.individuate': (r) => [r],
  'genesis.people': (r) => (r.nuclei ?? []).flatMap((n: any) => n.members ?? []),
  'library.people': (r) => (r.nuclei ?? []).flatMap((n: any) => n.members ?? []),
  'genesis.layouts': (r) => r.environments,
  'genesis.atlas': (r) => r.regions,
  'library.region': (r) => [r],
  'cartographer.environment': (r) => [r, r.region],
};

/** The answer of a careful writer, with a glance wherever the schema asks one and none was written: of someone from their look, else from the description. */
function glanced(task: string, r: any): unknown {
  const list = r && typeof r === 'object' ? GLANCED[task]?.(r) : undefined;
  for (const o of Array.isArray(list) ? (list as any[]) : []) {
    if (!o || typeof o !== 'object' || o.glance !== undefined) continue;
    const seen = trimGlance(String((o.persona !== undefined && o.family !== undefined ? o.look : o.description) ?? ''));
    if (seen) o.glance = seen;
  }
  return r;
}

export class MockAiModels implements AiModels, DecisionModels {
  readonly name = 'offline';
  /** Only Valmora (T433): over a universe of another world the kernel asks them no new place nor individual. A test may set it to undefined. */
  world: string | undefined = LOCAL_WORLD;
  readonly usage = emptyUsage();
  /** Closed decisions answered (ADR-0157): always with today's rule. */
  decided = 0;
  limits: Limits = { text: Infinity };
  /** Probability that a first chunk plan is broken on purpose. */
  corruptRate = 0.15;
  /**
   * Whether the local Sculptor takes parts of the world from its models (T472, `mockPart`): off, it answers `<none/>`, as a game without a key
   * never asks (the director sculpts only with the models); a test turns it on.
   */
  parts = false;
  latency = 15;
  /** Individuals drawn so far: each a different individual, the same ones in every run (T35). */
  private drawn = 0;

  /** A closed decision (ADR-0157): the local models answer with the rule the kernel brings, so the game without a key is the game of before. */
  async decide(call: DecisionCall): Promise<Decisions> {
    this.decided++;
    return ruleDecisions(call);
  }

  /** Nothing leaves this machine: the local models may read the free text of a module's question (T786). */
  keepsNothing(): boolean {
    return true;
  }

  async text(call: TextCall): Promise<string> {
    this.usage.text++;
    await delay(this.latency);
    const a = glanced(call.task, this.answer(call));
    // Programs (the Sculptor's) are text, not JSON.
    return typeof a === 'string' ? a : JSON.stringify(a);
  }

  private answer(call: TextCall): unknown {
    const d = (call.data ?? {}) as any;
    switch (call.task) {
      case 'forge.concept':
        return this.concept((d.request ?? { prompt: call.prompt }) as ForgeRequest);
      case 'forge.physics':
        return this.physics((d.concept ?? { name: 'Cosa', type: 'object', description: call.prompt, look: call.prompt, class: 'object' }) as Concept);
      case 'forge.code':
        return { logic: this.code((d.concept ?? { name: 'Cosa', type: 'object', description: call.prompt, look: call.prompt, class: 'object' }) as Concept), components_json: '{}' };
      case 'forge.fix':
        return { logic: `-- ${d.manifest?.name ?? 'modulo'}: riparato offline.\nlocal M = {}\n\nreturn M\n` };
      case 'forge.review':
      case 'genesis.review':
        return { approved: true, problems: [] };
      case 'craft.judge':
        return { possible: false, reason: 'Le provi in ogni modo, ma non succede nulla.' };
      case 'npc.reply':
        return this.reply(d.npc as NpcContext, String(d.wandererText ?? ''));
      case 'text.read':
        return { text: this.sign(d.facts ?? {}, d.what?.name ?? '') };
      case 'genesis.bible':
        return { mysteries: ['i vecchi non calpestano le rune: dicono che porti sfortuna'], title: LOCAL_WORLD, tone: 'concreto e caldo', summary: 'Un regno quieto di prati, boschi e borghi.', history: '', places: ['Piazza di Valmora'], characters: ['Abitanti di Valmora'], facts: ['Il pane del forno di piazza è famoso in tutto il regno.'], customs: ['Chi sforna il primo pane del giorno lo lascia sulla soglia per il primo che passa.'] };
      case 'genesis.style':
        return { style: 'voxel medievale, semplice e caldo', shapes: 'persone tozze dalla testa grande, case basse', palette: ['verde', 'ocra', 'blu'], light: 'diurna morbida', rules: ['niente testo'], protagonist: 'un viandante incappucciato', buildings: 'case basse di pietra e legno coi tetti di paglia, finestre piccole con gli scuri', accents: ['il rosso di una porta'] };
      case 'model.sculpt': {
        // Offline the Sculptor answers with the library's hand-written program of the class; without one, a program of the nodes of
        // T333-T336 (a field leads a walker to its goal, the rule written in <in>/<out> children), which holds in every box but a procedural one.
        // A vessel (T440): a simple boat written for the box of its size (a vessel is not one program for every size).
        if (d.classe === 'vessel') return mockVesselProgram(boxOf(classOf('vessel')!, d.request?.taglia), String(d.request?.nome ?? 'Barca'));
        // A Medium structure (T718, ADR-0377): the one-room house from the metre, 4 × 4 × 4 tiles at 16, whatever it is called.
        if (d.classe === 'structure' && d.request?.taglia === 'medium') return MOCK_SMALL_HOUSE_PROGRAM;
        const program = String(d.example ?? MOCK_FIELD_PROGRAM);
        // A thing worn (T290): a section for its zone, a layer of its main letter over the zone, as the prompt asks.
        return d.worn ? `${program.trimEnd()}\n${mockWorn(program, String(d.worn))}\n` : program;
      }
      case 'sound.compose': {
        // Offline the Musician plays the library's hand-written program a little faster or slower: it passes every check, and it is not the same text.
        const r = d.request ?? {};
        const n = hashStr(String(r.richiesta));
        const program = String(d.example ?? '').replace(/bpm="(\d+)"/, (_, b) => `bpm="${Number(b) + (n % 13) - 6}"`);
        return { name: r.nome ?? `Aria ${SUFFIX[n % SUFFIX.length]}`, program, use: r.uso ?? 'music', environments: r.ambienti ?? (d.world?.ambienti ?? []).filter((a: string) => String(r.richiesta).includes(a) || String(r.richiesta).includes(italianName('ambienti', a))), moments: r.momenti ?? [] };
      }
      case 'interior.design':
        return this.interior((d.catalogue ?? []) as string[], Array.isArray(d.strata) ? (d.strata as string[]) : undefined);
      // The interiors by role at the Genesis (T663): the bench's offline answer for every role, as for a type, without strata.
      case 'genesis.interiors':
        return this.interior((d.catalogue ?? []) as string[]);
      // The enrichment (T666, ADR-0350): the same answers as the Genesis's, one land or one role at a time, never a name taken.
      case 'library.interiors':
        return this.interior((d.catalogue ?? []) as string[]);
      // The outdoor things of a universe (T834): the local models know those its age starts from.
      case 'library.props':
        // Its ornaments too (T836), where they are asked: those its age starts from. And its vehicles and its furniture (T823), the start's as they are.
        if (d.alone) return { ...(d.ornaments ? { ornaments: d.ornaments as unknown[] } : {}), ...plainLists(d.lists as ListsStart | undefined) };
        return { ...plainLists(d.lists as ListsStart | undefined), ...(d.ornaments ? { ornaments: d.ornaments as unknown[] } : {}), props: (Array.isArray(d.had) ? (d.start as WorldProp[]).filter((x) => !(d.had as WorldProp[]).some((h) => h.key === x.key) && x.places.some((q) => (d.places as string[]).includes(q))).slice(0, 4) : (d.start ?? [])) as unknown[] };
      // A precinct or a delve (T795): offline the seed's voice its kind is like (`sample`); of a kind the seed has none of, the plainest ground there is.
      case 'genesis.precincts':
      case 'library.precinct':
        return { precinct: d.sample ?? plainPrecinct(d) };
      case 'genesis.delves':
      case 'library.delve':
        return { delve: d.sample ?? {} };
      // The great work of a land (T846): offline a court with its wall, its towers and a tall house, for what the land is led by (`sampleWork`).
      case 'genesis.works':
      case 'library.work':
        return { work: d.sample ?? {} };
      case 'library.people':
        return { nuclei: this.nuclei(d) };
      case 'library.names':
        return { names: this.libraryNames(d) };
      case 'library.region':
        return this.libraryRegion(d);
      case 'library.structure':
        return this.libraryStructure(d);
      // The round of the library (T669, ADR-0354): the repertoire of each individual asked, the same lines offline; each structure a dwelling,
      // its concept as its common name, none unique.
      case 'library.repertoire':
        return { people: (Array.isArray(d.people) ? (d.people as unknown[]) : []).map((name) => ({ name: String(name), lines: LOCAL_LINES })) };
      case 'library.review':
        return { structures: (Array.isArray(d.structures) ? (d.structures as unknown[]) : []).map((concept) => ({ concept: String(concept), role: 'dwelling', common: String(concept), unique: false })) };
      case 'model.action': {
        // Offline the Sculptor recolours part of the most used letter (or chips it away, if it cracks).
        const ls: Array<{ lettera: string }> = d.letters ?? [];
        const r = d.request ?? {};
        const chip = /scheggi|ammacc|incid|crep|romp/.test(`${r.testo} ${r.cambia}`);
        const to = chip || ls.length < 2 ? d.background : ls[1].lettera;
        return `<action name="${r.azione}" label="${r.etichetta}"><prl in="${ls[0]?.lettera ?? 'C'}" out="${to}" p="0.3" steps="1"/></action>`;
      }
      case 'model.judge':
        return { score: 7, recognizable: true, problems: [], advice: [], inStyle: true };
      case 'model.part':
        // A part of the world (T472): the local models find nothing worth sharing, unless a test asks them to cut the last step of a program.
        return this.parts ? mockPart(String(d.xml ?? ''), String(d.request?.nome ?? 'cosa')) : '<none/>';
      case 'genesis.terrain':
        return {
          terrains: [
            { code: 'g', name: 'pascolo', description: 'erba rasa da pecore', color: '#6aa84f', layer: 'ground', solid: false, speed: 1 },
            { code: 'p', name: 'tratturo', description: 'terra battuta dalle greggi', color: '#c8a868', layer: 'ground', solid: false, speed: 1.1 },
            { code: 't', name: 'macchia', description: 'cespugli e querce basse', color: '#2f6a2a', layer: 'vegetation', solid: true, speed: 1 },
            { code: 'w', name: 'torrente', description: 'acqua fredda tra i sassi', color: '#3a78c8', layer: 'liquid', solid: true, speed: 1 },
            { code: 'r', name: 'pietraia', description: 'massi calcarei', color: '#9a9a92', layer: 'rock', solid: true, speed: 1 },
            { code: 'h', name: 'muro a secco', description: 'pietre sovrapposte', color: '#8a7a62', layer: 'wall', solid: true, speed: 1 },
            { code: 'f', name: 'pavimento di cotto', description: 'mattonelle rosse', color: '#b06a4a', layer: 'floor', solid: false, speed: 1 },
            { code: 'd', name: 'uscio', description: 'porta di castagno', color: '#d8a040', layer: 'door', solid: false, speed: 1 },
            { code: 'm', name: 'orto', description: 'solchi di terra coltivata', color: '#6e5434', layer: 'ground', solid: false, speed: 0.8 },
            { code: 's', name: 'sabbia', description: 'sabbia dorata', color: '#d8c27a', layer: 'ground', solid: false, speed: 0.85 },
            { code: 'j', name: 'boscaglia', description: 'intrico di rovi e liane', color: '#1f6b34', layer: 'vegetation', solid: true, speed: 1 },
            { code: 'o', name: 'mare', description: 'acque profonde', color: '#1d4f8a', layer: 'liquid', solid: true, speed: 1 },
            { code: 'k', name: 'monte', description: 'pareti di calcare', color: '#6e6a66', layer: 'rock', solid: true, speed: 1 },
            { code: 'n', name: 'neve', description: 'neve alta', color: '#e8eef2', layer: 'ground', solid: false, speed: 0.7 },
            { code: 'b', name: 'muro di pietra', description: 'grosse pietre squadrate', color: '#8a8580', layer: 'wall', solid: true, speed: 1 },
            { code: 'l', name: 'lastricato', description: 'pietre lisce', color: '#9c958c', layer: 'floor', solid: false, speed: 1 },
            { code: 'z', name: 'ponte levatoio', description: 'assi sul fossato', color: '#8b6a42', layer: 'floor', solid: false, speed: 1 },
            // An archipelago (T540): the seed's pier and reef; the void (T450): grating, bulkheads, greenhouse glass, docking pad.
            ...(d.geography === 'archipelago' ? ISLAND_TERRAINS : []),
            ...(d.geography === 'void' ? VOID_TERRAINS : []),
          ],
          roof: d.geography === 'void' ? '#4a5562' : '#8a3a2a',
        };
      case 'genesis.physics': {
        // The reef of an archipelago (T540) is rock just under the water; the outer grating of space (T450) has no air.
        const ts: Array<{ code?: string }> = Array.isArray(d.terrains) ? d.terrains : [];
        return {
          terrains: [
            ...ts.filter((t) => t.code === REEF.code).map((t) => ({ code: t.code, cross: 'swim', depth: 'reef', speed: REEF.speed })),
            ...ts.filter((t) => t.code === VOID_GRATING.code).map((t) => ({ code: t.code, cross: 'walk', speed: VOID_GRATING.speed, air: false })),
          ],
        };
      }
      case 'physics.reshape': {
        // The Physicist with the world on (T452): the terrain the request names, by its name, and what the words say of it.
        const t = String(d.request ?? '');
        const n = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
        const terrains: Array<{ code: string; name: string }> = Array.isArray(d.terrains) ? d.terrains : [];
        const hit = terrains.filter((x) => x.name && n(t).includes(n(x.name))).sort((a, b) => b.name.length - a.name.length)[0];
        const num = /(\d+(?:[.,]\d+)?)/.exec(t)?.[1];
        const value = num ? Number(num.replace(',', '.')) : undefined;
        const gravity = /gravit/i.test(t) ? (value ?? (/leggera|bassa|meno/i.test(t) ? 0.5 : 1.5)) : undefined;
        if (!hit) return gravity !== undefined ? { terrains: [], gravity, note: 'I corpi pesano diversamente.' } : { terrains: [], refusal: 'non so di quale terreno si parla' };
        const change: Record<string, unknown> = { code: hit.code };
        if (/non si attravers|invalicabil|non si nuota più|non si cammina più/i.test(t)) change.cross = 'none';
        else if (/si nuot|nuotar/i.test(t)) change.cross = 'swim';
        else if (/calpestabil|si cammina/i.test(t)) change.cross = 'walk';
        if (/lent|passo/i.test(t) && value !== undefined) change.speed = value;
        if (/fatic/i.test(t) && value !== undefined) change.fatigue = value;
        if (/profond/i.test(t)) change.depth = 'deep';
        if (/bass/i.test(t) && !/gravit/i.test(t)) change.depth = 'shallow';
        if (/senz['’]?aria|senza aria|non si respira/i.test(t)) change.air = false;
        else if (/con l['’]?aria|torna l['’]?aria|si respira/i.test(t)) change.air = true;
        // Sent back: the Physicist makes it milder, the crossing as it was.
        if (d.sentBack && change.cross !== undefined) delete change.cross;
        return { terrains: Object.keys(change).length > 1 ? [change] : [], ...(gravity !== undefined ? { gravity } : {}), note: 'Chi passa di lì se ne accorgerà.' };
      }
      case 'region.quarter':
        // The quarter of a region (T595): offline the kernel's rule, a quarter of the module drawn from the region (or a new one, if it has none).
        return d.pick && d.pick !== 'new' ? { quarter: d.pick } : { quarter: 'new', name: 'quartiere', concept: 'il quartiere', massings: (Array.isArray(d.massings) ? d.massings : []).map((massing: string) => ({ massing, weight: 0.5 })), typologies: (Array.isArray(d.typologies) ? d.typologies : []).map((typology: string) => ({ typology, weight: 0.5 })) };
      case 'typology.forms':
        // The forms of a typology a region asks for (T595): offline those of a typology of the module of the same use, which hold.
        return d.forms ?? {};
      case 'typology.palette':
        // Its palette (T595): offline that of the same typology, which reads on its walls.
        return d.palette ?? {};
      case 'typology.plan':
        // The plan of its storeys (T728): offline the sample, a kind of unit like the module's and the storeys that hold it, which hold.
        return d.sample ?? {};
      case 'set.brick':
        // A variant of a bay (T595): offline the bay as it is, which keeps its faces and is walked across.
        return { name: 'variante', note: 'un vano come gli altri', program: typeof d.example === 'string' ? d.example : '', props: Array.isArray(d.props) ? d.props : [] };
      // The massing of a region with the world on (T595) is written as the Genesis's.
      case 'massing.write':
      case 'genesis.massing': {
        // The massing of the universe (T594): offline the sample, houses of two storeys apart in their gardens, every typology drawn alike.
        const ids: string[] = Array.isArray(d.typologies) ? d.typologies : [];
        return {
          name: 'case-sparse',
          concept: 'case sparse con i giardini',
          layers: 4,
          program: typeof d.sample === 'string' ? d.sample : '',
          weights: ids.map((typology) => ({ typology, weight: 0.5 })),
          premises: { storeysMax: 2, touchingMax: 0 },
        };
      }
      case 'genesis.nets':
      case 'library.net':
      case 'net.design': {
        // The kinds of net (T732, ADR-0398): offline the seed's of the setting (`sample`), the route asked first, as many as there is room for.
        const sample: Array<{ route?: unknown }> = Array.isArray(d.sample) ? d.sample : [];
        const room = typeof d.room === 'number' ? d.room : sample.length;
        const picked = typeof d.route === 'string' ? sample.filter((x) => x.route === d.route) : sample;
        return { nets: picked.slice(0, Math.max(0, room)) };
      }
      case 'genesis.under':
        // The underground of the Genesis's massing (T614): offline the sample, the networks the universe's premises allow, as the seed digs them.
        return { program: typeof d.sample === 'string' ? d.sample : '', note: 'le cantine sotto le case' };
      case 'genesis.cover': {
        // The cover at the Genesis (T546): by the words of each terrain's name and description, the library's covers where they fit, and one
        // new one for a tilled garden (so that the Landscaper's queue is seen offline too).
        const n = (x: string) => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
        const lib = new Set((Array.isArray(d.library) ? d.library : []).map((m: { id?: string }) => m.id));
        const terrains: Array<{ code: string; name: string; description?: string }> = Array.isArray(d.terrains) ? d.terrains : [];
        return {
          terrains: terrains.map((t) => {
            const w = n(`${t.name} ${t.description ?? ''}`);
            const out: Array<Record<string, unknown>> = [];
            const add = (model: string, density: number) => lib.has(model) && out.push({ model, density });
            if (/sentier|tratturo|strad|battut|selciat|lastric|neve|ghiacc|fango/.test(w)) return { code: t.code, cover: [] };
            if (/gran[oi]|frument|spig|messi/.test(w)) add('cover-wheat', 2.5);
            else if (/\bort[oi]\b|coltiv|semin/.test(w)) {
              add('cover-tuft', 0.4);
              out.push({ model: '', name: 'Cespi di cavolo', look: 'un cespo basso di larghe foglie verdi, chiare in cima e scure al piede', density: 0.8 });
            } else if (/prat|pascol|erba/.test(w)) {
              add('cover-tuft', 1.5);
              add('cover-stones', 0.15);
            } else if (/bosc|radur|macchi/.test(w)) {
              add('cover-shrub', 0.5);
              add('cover-tuft', 0.8);
            } else if (/sabbi|spiagg|dun/.test(w)) add('cover-stones', 0.3);
            return { code: t.code, cover: out };
          }),
        };
      }
      case 'terrain.cover': {
        // The cover with the world on (T545): the terrain the request names, the cover of the library its words say, the density its number.
        const t = String(d.request ?? '');
        const n = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
        const terrains: Array<{ code: string; name: string; cover: Array<{ model: string; density: number }> }> = Array.isArray(d.terrains) ? d.terrains : [];
        const library: Array<{ id: string; name: string }> = Array.isArray(d.library) ? d.library : [];
        const hit = terrains.filter((x) => x.name && n(t).includes(n(x.name))).sort((a, b) => b.name.length - a.name.length)[0];
        const stem = (s: string) => n(s).split(/[^a-z]+/).filter((w) => w.length > 3).map((w) => w.slice(0, 5));
        const model = library.find((m) => stem(m.name).some((w) => n(t).includes(w)) || n(t).includes(n(m.id)));
        // A cover the library does not have (T546): a new one, named by the words of the request, which the Landscaper sculpts.
        const what = !model ? /\b(?:copertura di|più|di)\s+([\p{L}' ]+?)\s+(?:sul|sulla|sui|sugli|sulle|sullo|nel|nella|nei)\b/iu.exec(t)?.[1]?.trim() : undefined;
        if (!hit || (!model && !what)) return { code: '', cover: [], refusal: !hit ? 'non so di quale terreno si parla' : 'il mondo non ha quella copertura' };
        const num = /(\d+(?:[.,]\d+)?)/.exec(t)?.[1];
        const density = /\b(togli|via|niente)\b/i.test(t) ? 0 : num ? Number(num.replace(',', '.')) : 1;
        const kind = model ? { model: model.id } : { model: '', name: what!.charAt(0).toUpperCase() + what!.slice(1), look: `${what} sparsi su ${hit.name}, bassi, più chiari in cima` };
        const kept = hit.cover.filter((k) => !model || k.model !== model.id);
        // Sent back: the kinds it had and the new one, never past the limit.
        const cover = density > 0 ? [...kept.slice(0, d.sentBack ? 2 : 3), { ...kind, density: d.sentBack ? Math.min(4, density) : density }] : kept;
        return { code: hit.code, cover, note: 'Chi passa di lì lo vedrà.' };
      }
      case 'physics.automaton': {
        // The Physicist declares, tunes or removes a cellular automaton (T482, ADR-0254).
        const t = String(d.request ?? '');
        const current: Array<{ id: string; family: string }> = Array.isArray(d.current) ? d.current : [];
        if (/\b(togli|rimuovi|elimina|spegni)\b/i.test(t)) {
          const hit = current.find((a) => new RegExp(`\\b${a.id}\\b`, 'i').test(t)) ?? current[current.length - 1];
          if (!hit) return { action: 'remove', id: '', refusal: 'nessun automa da togliere' };
          return { action: 'remove', id: hit.id, note: `Il campo ${hit.id} si placa.` };
        }
        if (/fumo|calor|odor|nebbia|umid/i.test(t)) {
          const id = /calor/i.test(t) ? 'heat' : /odor/i.test(t) ? 'scent' : 'smoke';
          const wind = current.find((a) => a.family === 'wind');
          return { action: 'set', id, family: 'diffuse', cell: 1, hz: 10, rate: 0.2, decay: 0.01, ...(wind ? { advect: wind.id, advectScale: 1 } : {}), note: 'Si spande nell’aria.' };
        }
        if (/vento|brezza|raffic/i.test(t)) {
          return { action: 'set', id: 'wind', family: 'wind', cell: 1, hz: 10, tau: 0.58, prevailingX: 0.06, prevailingY: 0.02, layerHeight: 3, note: 'Il vento corre tra i monti.' };
        }
        if (/muff|cresc|regol|markov/i.test(t)) {
          const xml = d.sentBack
            ? '<sequence values="FBA" symmetry="(xy)"><convolution neighborhood="Moore" steps="1"><rule in="F" out="B" sum="1..8" values="B" p="0.25"/><rule in="B" out="A"/></convolution></sequence>'
            : /senza simmetria/i.test(t)
              ? '<sequence values="FBA"><convolution neighborhood="Moore" steps="1"><rule in="F" out="B" sum="1..8" values="B" p="0.25"/></convolution></sequence>'
              : '<sequence values="FBA" symmetry="(xy)"><convolution neighborhood="Moore" steps="1"><rule in="F" out="B" sum="1..8" values="B" p="0.25"/><rule in="B" out="A"/></convolution></sequence>';
          return { action: 'set', id: 'moss', family: 'rules', cell: 1, hz: 10, program: xml, steps: 1, note: 'Cresce lento dove trova presa.' };
        }
        if (/fuoc|incendi|brac/i.test(t)) {
          return {
            action: 'set',
            id: 'fire',
            family: 'table',
            cell: 1,
            hz: 10,
            states: 3,
            counted: 1,
            rules: [
              { from: 0, min: 1, max: 8, to: 1, p: 0.2 },
              { from: 1, min: 0, max: 8, to: 2, p: 1 },
            ],
            walls: ['w', 'o'],
            note: 'Il fuoco divampa dove c’è esca.',
          };
        }
        if (/acqu|flusso|corrent|lava/i.test(t)) {
          const isLava = /lava/i.test(t);
          // When sent back for exceeding the load budget, fall back to coarser cell=1 or lower hz.
          const cell = d.sentBack || isLava ? 1 : 0.5;
          const hz = d.sentBack ? 30 : isLava ? 20 : 60;
          return {
            action: 'set',
            id: isLava ? 'lava' : 'water',
            family: 'flow',
            cell,
            hz,
            gravity: isLava ? 3 : 9.8,
            damp: isLava ? 0.85 : 0.995,
            sources: isLava ? [] : ['o'],
            note: isLava ? 'La lava cola lenta sui pendii.' : 'L’acqua scorre e porta corrente.',
          };
        }
        return { action: 'set', id: '', refusal: 'non si capisce quale campo fisico vuoi aggiungere' };
      }
      case 'genesis.layouts':
        if (d.geography === 'void') {
          // With planets (T713) each says its band: the station, the hangar, the greenhouse and the mine of the orbit, the colony of the first planet.
          const orbit = Array.isArray(d.planets) && d.planets.length ? { band: 0 } : {};
          const planet = Array.isArray(d.planets) && d.planets.length ? { band: 1 } : {};
          return {
            environments: [
              {
                id: 'stazione',
                ...orbit,
                name: 'Modulo di stazione',
                description: 'corridoi di lamiera, cabine pressurizzate e grate verso il vuoto',
                type: 'mixed',
                program_json: JSON.stringify({
                  type: 'sequence',
                  children: [
                    { type: 'one', rules: [{ in: 'pppppp/pppppp/pppppp/pppppp/pppppp/pppppp', out: '******/*aaaa*/*affa*/*affa*/*aada*/******' }], steps: 2 },
                    { type: 'prl', rules: [{ in: 'p', out: 'e', p: 0.08 }] },
                  ],
                }),
              },
              {
                id: 'hangar',
                ...orbit,
                name: 'Hangar di attracco',
                description: 'piastre di attracco, paratie aperte e corsie di manovra',
                type: 'mixed',
                // The docking plates inside one hangar that holds a Large (7 × 7 with its walls, T653): plates scattered on the deck would be
                // floors, lots of 7 × 3 or 4 × 6 that `validateEnvironment` refuses (ADR-0334).
                program_json: JSON.stringify({
                  type: 'one',
                  rules: [{ in: 'ppppppppp/ppppppppp/ppppppppp/ppppppppp/ppppppppp/ppppppppp/ppppppppp/ppppppppp/ppppppppp', out: '*********/*aaaaaaa*/*auuuuua*/*auuuuua*/*auuuuua*/*auuuuua*/*auuuuua*/*aaadaaa*/*********' }],
                  steps: 1,
                }),
              },
              {
                id: 'serra',
                ...orbit,
                name: 'Serra idroponica',
                description: 'vasche verdi sotto cupole di vetro e passerelle di lamiera',
                type: 'indoor',
                program_json: JSON.stringify({
                  type: 'sequence',
                  children: [
                    { type: 'one', rules: [{ in: 'pppppp/pppppp/pppppp/pppppp/pppppp/pppppp', out: '******/*cccc*/*cmmc*/*cmmc*/*ccdc*/******' }], steps: 2 },
                  ],
                }),
              },
              {
                id: 'miniera',
                ...orbit,
                name: 'Miniera d’asteroide',
                description: 'scavi nella roccia senz’aria, tra regolite e ghiaccio',
                type: 'outdoor',
                air: false,
                program_json: JSON.stringify({
                  type: 'prl',
                  rules: [{ in: 'r', out: 's', p: 0.35 }],
                }),
              },
              {
                id: 'colonia',
                ...planet,
                name: 'Colonia planetaria',
                description: 'moduli prefabbricati posati sulla terra dei pianeti',
                type: 'mixed',
                program_json: JSON.stringify({
                  type: 'sequence',
                  children: [
                    { type: 'prl', rules: [{ in: 't', out: 'g', p: 0.7 }] },
                    // Modules of 4 × 4 with their walls (T718, ADR-0377): the Medium structure, the one-room house, stands on each; narrower ones the
                    // validator refuses (`narrowLot`).
                    { type: 'one', rules: [{ in: '[gsn][gsn][gsn][gsn][gsn][gsn]/[gsn][gsn][gsn][gsn][gsn][gsn]/[gsn][gsn][gsn][gsn][gsn][gsn]/[gsn][gsn][gsn][gsn][gsn][gsn]/[gsn][gsn][gsn][gsn][gsn][gsn]/[gsn][gsn][gsn][gsn][gsn][gsn]', out: '******/*aaaa*/*affa*/*affa*/*aada*/******' }], steps: 2 },
                  ],
                }),
              },
            ],
          };
        }
        return {
          environments: [
            {
              id: 'stazzo',
              name: 'Stazzo',
              description: 'casupole di pietra e recinti per le greggi',
              type: 'mixed',
              program_json: JSON.stringify({ type: 'sequence', children: [{ type: 'prl', rules: [{ in: 't', out: 'g', p: 0.8 }] }, { type: 'one', rules: [{ in: 'gggg/gggg/gggg/gggg', out: 'hhhh/hffh/hffh/hdhh' }], steps: 2 }, { type: 'path', from: 'd', to: 'p', on: 'gm', color: 'p', steps: 2 }] }),
              biome: ['grassland', 'mountain'],
            },
            { id: 'macchia', name: 'Macchia', description: 'boscaglia fitta con radure', type: 'outdoor', program_json: JSON.stringify({ type: 'prl', rules: [{ in: 'g', out: 't', p: 0.3 }] }), biome: ['forest', 'grassland'] },
            { id: 'rotto', name: 'Programma rotto', description: 'non compila', type: 'outdoor', program_json: '{"type":"teletrasporta","dove":"altrove"}' },
          ],
        };
      case 'genesis.strata': {
        // Offline (T478) the strata of the pastoral world and the example program for every environment; the first one, asked the first time,
        // without its symmetry, so the kernel sends it back once with the reason.
        const envs: Array<{ id?: string }> = Array.isArray(d.environments) ? d.environments : [];
        return {
          strata: [
            { code: 'T', name: 'terra rossa', description: 'terra rossiccia di pascolo, con sassi', color: '#7a4a2e', role: 'topsoil' },
            { code: 'C', name: 'creta', description: 'creta grigia e fredda', color: '#9a8a78', role: 'clay' },
            { code: 'A', name: 'sabbione', description: 'sabbia grossa pressata', color: '#c8b078', role: 'sandbed' },
            { code: 'M', name: 'limo', description: 'limo nero dei torrenti', color: '#3e362c', role: 'mud' },
            { code: 'B', name: 'calcare', description: 'il calcare su cui poggia il monte', color: '#a8a49a', role: 'bedrock' },
            { code: 'V', name: 'vena di ferro', description: 'una vena rugginosa nel calcare', color: '#8a4a2a', role: 'other' },
          ],
          environments: envs.map((e, i) => ({ id: e.id, program: i === 0 && !d.feedback ? STRATA_EXAMPLE.replace(' symmetry="(xy)"', '') : STRATA_EXAMPLE })),
        };
      }
      case 'genesis.cast':
        return {
          modules: [
            { type: 'npc', request: 'un vecchio pastore che conta le pecore e perde il conto' },
            { type: 'object', request: 'una madia di legno per il pane' },
            { type: 'item', request: 'un bastone da pastore' },
            // An archipelago (T540): a chest and a boat; the void (T450): hull mechanic, hydroponic tank, orbital shuttle.
            ...(d.geography === 'archipelago' ? ISLAND_CAST : []),
            ...(d.geography === 'void' ? VOID_CAST : []),
          ],
        };
      case 'content.items': {
        const nonEarth = d.nonEarth === true;
        const items = this.items(d.count ?? 6, d.existing ?? [], d.hints ?? [], d.breath === true, nonEarth);
        // The money of the world, with its first things (T855): the seed's.
        const money = d.currency === true ? { currency: LOCAL_MONEY } : {};
        if (d.currency === true) items.push({ ...LOCAL_COIN, category: 'misc', weight: 0.01, stack: 50, tags: ['denaro'], shape: 'coin', use: 'decoration' });
        if (!nonEarth) return { items, ...money };
        const known = new Set((Array.isArray(d.lexiconWords) ? d.lexiconWords : []).map((w: unknown) => String(w).toLowerCase()));
        return { items, ...money, lexicon: NON_EARTH_LEXICON.filter((w) => !known.has(w.word.toLowerCase())) };
      }
      case 'library.renameItems':
        return this.renameItems(Array.isArray(d.items) ? d.items : [], Array.isArray(d.lexiconWords) ? d.lexiconWords : []);
      case 'library.currency':
        return { currency: LOCAL_MONEY, items: (Array.isArray(d.things) ? d.things : []).includes(LOCAL_COIN.name) ? [] : [{ ...LOCAL_COIN }] };
      case 'library.glance':
        return { glances: (Array.isArray(d.targets) ? d.targets : []).map((t: { id: string; text: string }) => ({ id: t.id, glance: trimGlance(t.text) })) };
      case 'content.define':
        return { items: (d.names ?? []).map((n: string) => this.item(n)) };
      case 'content.physics':
        return { fixes: [] };
      case 'content.review':
        return { approved: true, problems: [] };
      case 'content.recipes': {
        const names: string[] = d.names ?? [];
        const recipes = names.length >= 3 ? [{ name: `${names[names.length - 1]} grezzo`, inputs: [{ item: names[names.length - 2], quantity: 1 }], tools: [], result: { item: names[names.length - 1], quantity: 1 } }] : [];
        return { recipes, loot: [{ table: 'comune', entries: [{ tag: 'food', weight: 3 }, { tag: 'material', weight: 2 }] }] };
      }
      case 'npc.individuate': {
        const rng = new Rng(hashStr(`${d.archetype?.name}|${d.ctx?.place}|${this.drawn++}`));
        // A careful narrator: a name not taken (the kernel says which ones are).
        const avoid: string[] = d.ctx?.avoid ?? [];
        // An individual the master declared (T376): the name and the facts given are kept, the story says them.
        const facts = typeof d.ctx?.facts === 'string' ? d.ctx.facts : undefined;
        const nome = typeof d.ctx?.name === 'string' && d.ctx.name ? d.ctx.name : rng.pick(NAMES.filter((n) => !avoid.includes(n)).length ? NAMES.filter((n) => !avoid.includes(n)) : NAMES);
        const common: string[] = d.ctx?.common ?? [];
        // The bonds of the world with their kinds (T310b), as the Narrator's schema says them.
        const BONDS: Array<[string, string]> = [['fratello', 'sibling'], ['sorella', 'sibling'], ['figlio', 'child'], ['amico', 'friend'], ['rivale', 'rival']];
        return {
          name: nome,
          persona: `Sei ${nome}, ${d.archetype?.description ?? ''}. ${d.archetype?.persona ?? ''}`,
          look: rng.pick(['ha le mani screpolate dal lavoro', 'porta un fazzoletto rosso al collo', 'zoppica leggermente', 'ha un sorriso sdentato e gentile']),
          carries: [common.length ? rng.pick(common) : 'pane', common.length > 1 ? rng.pick(common) : 'moneta', 'Fischietto di canna'],
          job: ((j: string) => (facts ? (/\b(fabbr[oa]|mugnai[oa]|fornai[oa]|pescator[ea]|guardia|locandier[ae]|pastor[ea]|tessitrice|erborist[ae])\b/i.exec(facts)?.[1] ?? j) : j))(rng.pick(['contadina', 'fornaio', 'pastore', 'tessitrice', 'boscaiolo', 'locandiera'])),
          gender: /a$|e$/.test(nome) && !/one$/.test(nome) ? 'female' : 'male',
          age: rng.pick(['giovane', 'adulto', 'anziana']),
          story: facts ? facts.slice(0, 300) : `È nata qui e da qui non è mai riuscita ad andarsene, anche se ci ha provato.`,
          // Someone already known becomes family; otherwise a relative not met yet.
          family: (() => {
            const known = [...String(d.ctx?.society ?? '').split('Nominate')[0].matchAll(/^- ([^,]+),/gm)].pop()?.[1];
            if (known && known !== nome) {
              const [bond, kind] = rng.pick(BONDS);
              return [{ name: known, bond, kind }];
            }
            return [{ name: rng.pick(NAMES.filter((n) => n !== nome)), bond: 'madre', kind: 'parent' }];
          })(),
          routine: [
            { when: 'morning', does: 'apre le imposte', where: 'home' },
            { when: 'day', does: 'lavora', where: 'work' },
            { when: 'evening', does: 'chiacchiera in piazza', where: 'square' },
            { when: 'night', does: 'dorme', where: 'home' },
          ],
          // What they wear (T353): a common garment when the world has one, by the words of its name; an animal nothing. Last, so
          // that the draws before it are those of before.
          wears: ((garments: string[]) => (d.archetype?.specie === 'animal' || !garments.length ? [] : [rng.pick(garments)]))(common.filter((n: string) => /mantell|sciall|cappell|berrett|cappucc|tunic|giubb|grembiul|camici/i.test(n))),
          // Their character (T245h): two axes that stand out and an opinion of the place, drawn after everything else.
          ...(d.archetype?.specie === 'animal'
            ? {}
            : {
                traits: { [rng.pick(['courage', 'openness', 'faith', 'curiosity'])]: rng.pick([0.6, -0.6, 0.8]), [rng.pick(['greed', 'loyalty', 'temper', 'distrust'])]: rng.pick([0.5, -0.5, 0.9]) },
                opinions: [{ about: 'i forestieri', text: rng.pick(['portano guai e storie strane', 'portano notizie, e le notizie fanno bene']), strength: rng.pick([1, 2, 3]) }],
              }),
          // Their repertoire (T664): lines of no world in particular, after every draw.
          lines: d.archetype?.specie === 'animal' ? ANIMAL_LINES : LOCAL_LINES,
        };
      }
      case 'genesis.people':
        return { nuclei: this.nuclei(d) };
      case 'agent.chat': {
        const t = String(d.text ?? '');
        const wants = /\b(crea|creare|aggiungi|fammi|voglio)\b/i.test(t);
        return { reply: wants ? `Si può fare. Lo passo alla Fucina: «${t}».` : `Sono il ${d.agent}. Qui ogni cosa del mondo è un file: tocca un libro o un cristallo e leggerai come è fatta.`, forge_request: wants ? t : '' };
      }
      case 'action.judge':
        return this.judgeAction(d);
      case 'mechanic.design':
        // A mechanic that needs more than a system (T788): a lottery, with the stall that sells the tickets (a thing with a panel of its own)
        // and the ticket (a plain item of its pack). Only where the request says a lottery: every other mechanic is the equipment below.
        if (/lotteria/i.test(String(d.request ?? ''))) return LOTTERY_BUNDLE;
        // A careful engineer: equipment slots whose bonuses become a state of the wanderer (the slots' ids are its own words, the
        // places and the bonuses the ids of T310b; the components of 0.4 in its Lua are ported by the kernel, luaFor0_5).
        return {
          name: 'Equipaggiamento',
          description: 'Slot per indossare e impugnare: armature e vestiti danno difesa e cambiano il passo.',
          panel: {
            title: 'Equipaggiamento',
            elements: [
              { type: 'slot', id: 'head', label: 'Testa', accepts: ['head'] },
              { type: 'slot', id: 'torso', label: 'Corpo', accepts: ['torso', 'clothing'] },
              { type: 'slot', id: 'feet', label: 'Piedi', accepts: ['feet'] },
              { type: 'slot', id: 'weapon', label: 'Arma', accepts: ['weapon'] },
              { type: 'text', label: 'Difesa', field: 'difesa.valore' },
              { type: 'bar', label: 'Salute', field: 'needs.health', max: 100 },
            ],
          },
          components_json: '{"difesa":{"valore":0}}',
          logic: [
            '-- Equipaggiamento: ciò che indossi dà difesa e cambia il passo.',
            'local M = {}',
            'local SLOTS = { "head", "torso", "feet", "weapon" }',
            'function M.on_slot(user, slot, item, panel)',
            '  local difesa, passo = 0, 1',
            '  for _, p in ipairs(SLOTS) do',
            '    local it = ui.slot(panel, p)',
            '    if it then',
            '      difesa = difesa + items.bonus(it, "defense")',
            '      local v = items.bonus(it, "speed")',
            '      if v > 0 then passo = passo * v end',
            '    end',
            '  end',
            '  ecs.set(user, "difesa", { valore = difesa })',
            '  local st = ecs.get(user, "stati") or {}',
            '  st["equipaggiamento"] = { velocita = passo, peso = 0, luce = 0, fino = 0 }',
            '  ecs.set(user, "stati", st)',
            '  if item then return "Ti senti più protetto." end',
            '  return nil',
            'end',
            'return M',
          ].join('\n'),
          cases: [
            {
              title: "Si indossa l'elmo",
              story: "Il viandante mette l'elmo in testa: la difesa sale a 3 e il passo rallenta un poco.",
              items: [{ name: 'Elmo di prova', slot: 'head', bonus_json: '{"defense":3,"speed":0.95}' }],
              steps: [{ type: 'slot', slot: 'head', item: 'Elmo di prova' }],
              duration: 1,
              watch: ['difesa.valore', 'stati.equipaggiamento'],
              lines: [4, 9, 14, 17],
            },
          ],
        };
      case 'referente.coordinate': {
        const t = String(d.text ?? '');
        if (/distrugg.*universo|cancella tutto/i.test(t)) return { reply: 'Questo no.', task: 'none', refusal: "distruggerebbe l'universo" };
        // An individual the master declares (T376): who they are, by name, and where they live («vive a Valdorso», «sta nella Piana»).
        if (/\bindividuo\b|\bsi chiama\b|\bdi nome\b/i.test(t)) {
          const name = /(?:si chiama|di nome)\s+([\p{Lu}][\p{L}']+)/u.exec(t)?.[1];
          const target = /(?:vive|sta|abita|lavora)\s+(?:a|ad|in|nel|nella|nello|al|alla)\s+«?([^«»,.;]+?)»?\s*(?:[,.;]|$)/iu.exec(t)?.[1]?.trim();
          return { reply: 'Lo dico al Narratore.', task: 'individual', request: t, ...(name ? { name } : {}), ...(target ? { target } : {}) };
        }
        // A directive of the master (T374): how the world is made from now on, for the team its words name.
        if (/direttiva|d'ora in (poi|avanti)|da ora in poi/i.test(t)) {
          const section = /nom[ei] dei luoghi|luogh|region|mappa|villagg|città/i.test(t)
            ? 'cartographer'
            : /aspetto|forma|colore|modell|case di|pietra|legno/i.test(t)
              ? 'sculptor-artist'
              : /musica|suon|canzon/i.test(t)
                ? 'musician'
                : /codice|meccanic|fisica|peso/i.test(t)
                  ? 'engineer-physicist'
                  : /storia|storie|trama|personagg|parla|dialog|gente/i.test(t)
                    ? 'narrator'
                    : 'all';
          return { reply: 'La scrivo fra le direttive.', task: 'directive', section, request: t.replace(/^.*?(direttiva|d'ora in (poi|avanti)|da ora in poi)\s*:?\s*/i, '') || t };
        }
        // A work of many (T245g): «fate costruire…», «organizzate una festa», in the place named after «a».
        if (/\bfate (costruire|lavorare)|\borganizzate\b|lavoro di molti|un'impresa/i.test(t)) {
          const target = /\b(?:a|ad|in|nel|nella)\s+«?(\p{Lu}[^«»,.;]*?)»?\s*(?:[,.;]|$)/u.exec(t)?.[1]?.trim();
          return { reply: 'Lo dico al Narratore: la gente ci metterà mano.', task: 'venture', request: t, ...(target ? { target } : {}) };
        }
        // A mechanic the master takes away (T788), and one asked for: «ritira la lotteria», «una meccanica: la lotteria del borgo».
        if (/\britira\b/i.test(t)) return { reply: 'La ritiro, con ciò che era venuto con lei.', task: 'withdraw', target: t.replace(/.*\britira\s+(?:la |il |lo |l['’])?(?:meccanica |pacchetto )?(?:del |della |dello |dell['’]|di )?/i, '').replace(/[.!?]+$/, '').trim() || t, request: t };
        if (/\bmeccanica\b/i.test(t)) return { reply: "La porto all'Ingegnere.", task: 'mechanic', request: t.replace(/^.*?\bmeccanica\b\s*:?\s*/i, '') || t };
        if (/riscolp/i.test(t)) return { reply: 'Lo dico allo Scultore.', task: 'resculpt', target: t.replace(/.*riscolpisci\s+(il |la |lo |l')?/i, '').split(' ')[0], request: t };
        if (/\brun[ae]\b/i.test(t)) return { reply: 'Eccole.', task: 'rune', runes: [t.replace(/.*\brun[ae]\s+/i, '')] };
        if (/musica|brano|canzone|melodia/i.test(t)) return { reply: 'Lo porto al Musicista.', task: 'music', request: t };
        if (/\bcredit[io]\b/i.test(t)) return { reply: 'I crediti non passano dal Concilio.', task: 'none' };
        // The cover of a terrain (T545): what grows or lies on it; before the places («sottobosco» has a «bosco» in it).
        if (/\b(copertura|ciuff[oi]|sassolin[io]|arbust[oi]|sottobosco|spighe|muschio)\b/i.test(t)) return { reply: 'Lo dico al Cartografo.', task: 'cover', request: t };
        // A kind of net (T732): a road, a railway, the streets of the towns, a riverside walk that crosses the places.
        if (/\b(ferrovi[ae]|strada ferrata|binari|strade maestre|strada maestra|rete di strade|lungofiume|alzaia|vie della città|una rete)\b/i.test(t)) return { reply: 'Lo porto al Cartografo.', task: 'net', request: t };
        // Cellular automata (T482): physical or discrete fields moving across loaded places.
        if (/\bautoma\b|campo di (vento|fumo|calore|fuoco|acqua|lava|muffa)|vento che soffia|fumo che si spande|flusso d'acqua/i.test(t)) return { reply: 'Lo porto al Fisico.', task: 'automaton', request: t };
        // The physics with the world on (T452, T450): how bodies go over a terrain, its air, or the weight of every body.
        if (/gravit|si nuot|nuotar|non si attravers|invalicabil|calpestabil|più lent|più fatic|più profond|senz['’]?aria|senza aria|non si respira/i.test(t)) return { reply: 'Lo porto al Fisico.', task: 'physics', request: t };
        if (/regola/i.test(t)) return { reply: 'Sarà una regola del mondo.', task: 'rule', request: t.replace(/.*regola:?\s*/i, '') };
        if (/bosco|luogo|regione|castello|deserto/i.test(t)) return { reply: 'Il Cartografo ci pensa.', task: 'environment', request: t };
        // A thing that stands in a place (T515): «metti una fontana in piazza», the place it goes in «target».
        if (/\b(metti|introduci|fontana|fontanella|pozzo|statua|monumento|obelisco|abbeveratoio|panchina|lampione)\b/i.test(t)) {
          const target = /\b(?:in|nella|nel|nello|alla|al|a)\s+([^,.;]+?)\s*$/iu.exec(t)?.[1];
          return { reply: 'Alla Fucina: la metto lì.', task: 'thing', request: t.replace(/^\s*(metti|introduci)\s+/i, ''), ...(target ? { target } : {}) };
        }
        if (/personaggio|abitante|persona/i.test(t)) return { reply: 'La Fucina lo farà nascere.', task: 'character', request: t };
        if (/spada|oggetto|strumento|crea/i.test(t)) return { reply: 'Alla Fucina.', task: 'item', request: t };
        return { reply: 'Benvenuto nello studio. Chiedi pure: qui si fa il mondo.', task: 'none' };
      }
      case 'npc.sheet': {
        const w = d.who ?? {};
        const bonds: string[] = Array.isArray(w.bonds) ? w.bonds : [];
        return {
          sheet: [
            `Sei ${w.name ?? 'qualcuno'}, ${w.job ?? 'del posto'}. ${w.persona ?? ''}`.trim(),
            'Parli a frasi corte, con un «bonombo» a chi arriva, e non ti fidi di chi parla troppo.',
            bonds.length ? `Tieni ai tuoi: ${bonds.join(', ')}.` : 'Non hai nessuno, e lo dici come se non pesasse.',
            w.story ? `Ciò che ti ha fatto: ${w.story}` : 'Hai sempre vissuto qui.',
            'Vuoi una giornata tranquilla; temi il freddo e le cattive notizie.',
            'Con uno sconosciuto sei cortese e breve; con chi ti è caro ti sciogli.',
          ].join('\n'),
        };
      }
      case 'npc.decide': {
        // T245h: the first option that fits the character a little (the first one when nothing does), and a line.
        const f = d.fork ?? {};
        const ids: string[] = (f.options ?? []).map((o: { id: string }) => o.id);
        const pick = (/devot/.test(String(f.traits)) && ids.includes('pray') ? 'pray' : /diffident/.test(String(f.traits)) ? ids.find((o) => !o.startsWith('ask_')) : ids.find((o) => o.startsWith('ask_'))) ?? ids[0] ?? 'continue';
        const say: Record<string, string> = { wait: 'Aspetto un poco, vediamo.', buy: 'Vado al magazzino, che tanto ci passo.', ask_neighbour: 'Chiedo a chi è qui accanto.', ask_wanderer: 'Ehi, forestiero!', go_home: 'Per oggi basta così.', give_up: 'Lascio stare, vado in piazza.', pray: 'Che mi assista chi può.', continue: 'Pazienza, si va avanti.' };
        return { choice: pick, say: say[pick] ?? 'Bah.' };
      }
      case 'npc.reflect': {
        // T245i: the story with the last line folded in, the strongest opinion held a little more, curiosity a little up.
        const r = d.reflect ?? {};
        const last = String((r.lines ?? []).slice(-1)[0] ?? '').replace(/^giorno \d+: /, '');
        const opinions = (r.opinions ?? []).map((o: { about: string; text: string; strength: number }, i: number) => ({ ...o, strength: i === 0 ? Math.min(3, o.strength + 1) : o.strength }));
        const axes = r.axes ?? {};
        return {
          story: `${String(r.story ?? '').trim() || `${r.name} è nato qui.`} Di recente ${last || 'non è successo molto'}.`.slice(0, 380),
          opinions: opinions.length ? opinions : [{ about: 'il lavoro', text: 'chi lavora sodo non resta mai solo', strength: 1 }],
          traits: typeof axes.curiosity === 'number' ? { curiosity: Math.min(1, axes.curiosity + 0.1) } : {},
        };
      }
      case 'npc.life': {
        const l = d.life ?? {};
        return { tale: `In paese non si parla d'altro: ${l.text}. Chi c'era dice che è andata come doveva.`, memory: `Ricorderemo il giorno in cui ${String(l.text ?? '').replace(/^\p{Lu}/u, (c: string) => c.toLowerCase())}.` };
      }
      case 'npc.dialogue':
        return {
          lines: [
            { who: 'a', say: `${d.b?.name ?? 'Ehi'}, hai sentito anche tu quel rumore stanotte?` },
            { who: 'b', say: d.b?.secrets ? 'Non qui. Ne parliamo dopo.' : 'Sarà stato il vento. Come sempre.' },
          ],
          memory_a: `ha chiesto a ${d.b?.name} del rumore di notte`,
          memory_b: `${d.a?.name} ha fatto domande sul rumore di notte`,
        };
      case 'job.program': {
        // T245g: another name of a program whose word shares its first letters, else a plain day at the work; «storto» is wrong once.
        const trade = String(d.trade ?? 'mestiere');
        const programs: Array<{ id: string; names: string[] }> = (d.programs ?? []).map((l: string) => {
          const [id, names] = String(l).split(' — ');
          return { id, names: (names ?? '').split(', ') };
        });
        const stem = trade.slice(0, 6);
        const same = stem.length >= 5 ? programs.find((p) => p.names.some((n) => n.startsWith(stem))) : undefined;
        if (same) return { same_as: same.id, names: [trade] };
        const id = trade.normalize('NFD').replace(/[^a-z]+/gi, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 30) || 'trade';
        if (/storto/.test(trade) && !d.feedback) return { id, names: [trade], day: { morning: [{ does: 'fly', where: 'moon' }], day: [], evening: [], night: [] } };
        return {
          id,
          names: [trade],
          day: {
            morning: [{ does: 'go', where: 'work' }, { does: 'wait', duration: 60, pose: 'work', says: 'Al lavoro, che il giorno è corto.' }],
            day: [{ does: 'wait', duration: 120, pose: 'work' }],
            evening: [{ does: 'go', where: 'square' }, { does: 'chat' }],
            night: [{ does: 'go', where: 'home' }, { does: 'rest', pose: 'sleep' }],
          },
        };
      }
      case 'venture.plan': {
        // T245g: nothing to do when the reason says so; a building when it speaks of building, else a feast; the first material the trades bring.
        const reason = String(d.reason ?? '');
        if (/\bnient[ei]\b|nessun lavoro/i.test(reason)) return { none: true };
        const place = String(d.place ?? 'il paese');
        const material = String((d.materials ?? [])[0] ?? '').split(' — ')[0];
        const job = String((d.jobs ?? [])[0] ?? '').split(' — ')[0] || 'any';
        const mats = (n: number) => (material ? [{ item: material, count: n }] : []);
        if (/costru|casa|ponte|pozzo|edific|mura/i.test(reason)) {
          return {
            title: `La casa nuova di ${place}`,
            type: 'construction',
            building: true,
            concept: 'una casa di legno',
            phases: [{ name: 'fondamenta', materials: mats(3), hours: 8 }, { name: 'muri', materials: mats(4), hours: 16 }, { name: 'tetto', materials: mats(2), hours: 8 }],
            roles: [{ role: 'capomastro', job, count: 1 }, { role: 'manovale', job: 'any', count: 2 }],
          };
        }
        return {
          title: `La festa di ${place}`,
          type: 'feast',
          phases: [{ name: 'preparativi', materials: mats(2), hours: 6 }, { name: 'la festa', hours: 4 }],
          roles: [{ role: 'cuoco', job, count: 1 }, { role: 'aiutante', job: 'any', count: 2 }],
        };
      }
      case 'plot.weave': {
        const names = [...String(d.society ?? '').split('Nominate')[0].matchAll(/^- ([^,]+),/gm)].map((m) => m[1]);
        const [x, y, z] = [names[0], names[1] ?? names[0], names[2] ?? names[0]];
        return {
          title: 'Il rumore sotto la piazza',
          mystery: `${x} scava di notte sotto la piazza: cerca una runa che suo nonno avrebbe sepolto lì. ${y} lo sa e lo copre.`,
          involved: [x, y, z],
          beats: [
            { day: 0, moment: 'night', who: x, where: 'square', what: 'scava in silenzio vicino al pozzo', line: 'Ancora un poco…', clue: 'terra smossa vicino al pozzo' },
            { day: 1, moment: 'morning', who: y, where: 'square', what: 'ricopre la terra smossa', line: 'Nessuno deve vedere.' },
            { day: 1, moment: 'evening', who: z, where: 'home', what: 'scrive una lettera e la nasconde' },
          ],
          quest: { from: z, text: `Porta questa mela a ${x}, e guarda bene cosa ha nelle mani.`, type: 'talk', to: x, reward: 'Lanterna' },
        };
      }
      case 'genesis.atlas': {
        // The harbour (T443) has no region: it is a shore's, where the sea is.
        const special = (d.layouts ?? []).filter((l: { id: string }) => !/^(village|woods|fields|ruins|inn|harbour)$/.test(l.id));
        const dirs = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
        const planets = Array.isArray(d.planets) && d.planets.length
          ? { planets: d.planets.map((p: { band?: number }, i: number) => ({ band: p.band ?? i + 1, name: PLANET_NAMES[i % PLANET_NAMES.length], description: 'Un pianeta raggiunto in capsula dalle stazioni.' })) }
          : {};
        return { regions: special.map((l: { id: string; name: string; description: string }, i: number) => ({ name: `${l.name} ${SUFFIX[i % SUFFIX.length]}`, description: l.description, environment: l.id, direction: dirs[(i * 3) % 8], distance: 3 + (i % 5), radius: 1 })), ...planets };
      }
      case 'genesis.distributions': {
        // T661 (ADR-0345): a settled land and a wild one, the regions by their environment, the commons over the free environments.
        const envs: Array<{ id: string }> = Array.isArray(d.environments) ? d.environments : [];
        const free: string[] = Array.isArray(d.free) && d.free.length ? d.free : envs.map((e) => e.id);
        const settled = /village|borgo|town|paese|harbour|porto|citt|stazzo|colonia|inn|castle|brick/i;
        const w = (key: string, pairs: Array<[string, number]>) => pairs.map(([k, weight]) => ({ [key]: k, weight }));
        return {
          distributions: [
            { id: 'abitato', name: 'Terra abitata', structures: w('role', [['dwelling', 60], ['shop', 25], ['worship', 10], ['other', 5]]), things: w('role', [['storage', 30], ['civic', 20], ['furniture', 30], ['other', 20]]) },
            { id: 'selva', name: 'Terra selvaggia', structures: w('role', [['none', 60], ['ruin', 30], ['other', 10]]), things: w('role', [['nature', 70], ['other', 30]]) },
          ],
          commons: {
            environments: free.map((id, i) => ({ environment: id, weight: i === 0 ? 3 : 1 })),
            structures: w('role', [['none', 50], ['dwelling', 30], ['other', 20]]),
            things: w('role', [['nature', 60], ['other', 40]]),
          },
          regions: (Array.isArray(d.regions) ? d.regions : []).map((r: { name: string; environment: string }) => ({ region: r.name, distribution: settled.test(r.environment) ? 'abitato' : 'selva' })),
        };
      }
      case 'genesis.names': {
        // T662 (ADR-0346) & T706 (ADR-0373): whole names of no world in particular, each once: places, complexes, signs, waters, rivers and lakes.
        const regions: Array<{ name: string; environment: string }> = Array.isArray(d.regions) ? d.regions : [];
        const envs: Array<{ id: string }> = Array.isArray(d.environments) ? d.environments : [];
        const kinds: string[] = Array.isArray(d.kinds) ? d.kinds : [];
        const taken = new Set((Array.isArray(d.taken) ? d.taken : []).map((t: unknown) => String(t).toLowerCase()));
        const heads = ['Poggio', 'Casale', 'Pieve', 'Fondo', 'Riva', 'Corte', 'Prato', 'Sasso'];
        const tails = ['Ardengo', 'Bellosguardo', 'dei Gelsi', 'Marino', 'del Fico', 'Ombroso', 'Fiorito', 'delle Querce', 'Tondo', 'di Mezzo', 'Lungo', 'Quieto'];
        const shops = ['Bottega', 'Osteria', 'Forno', 'Fucina', 'Locanda', 'Mercerìa'];
        const signs = ['della Luna', 'del Gallo', 'delle Tre Chiavi', 'del Melograno', 'della Stella', 'del Ponte', 'della Rosa', 'del Leone'];
        const waters = ['Rio', 'Lago', 'Canale', 'Fonte'];
        let n = 0;
        const next = (a: string[], b: string[]) => {
          const i = n++;
          return `${a[i % a.length]} ${b[Math.floor(i / a.length) % b.length]}`;
        };
        const names: Array<Record<string, string>> = [];
        const dry = !!(d.hydro as { dryBeds?: boolean } | undefined)?.dryBeds;
        const takeFree = (pool: string[], limit: number, kind: string) => {
          let added = 0;
          for (const candidate of pool) {
            if (added >= limit) break;
            if (taken.has(candidate.toLowerCase())) continue;
            taken.add(candidate.toLowerCase());
            names.push({ name: candidate, kind, region: 'commons' });
            added++;
          }
        };
        for (const r of regions) {
          for (let i = 0; i < 3; i++) names.push({ name: next(heads, tails), kind: 'place', region: r.name, fits: r.environment, description: 'Poche case raccolte e un sentiero che le attraversa.' });
          names.push({ name: `Palazzo ${tails[n++ % tails.length]}`, kind: 'complex', region: r.name, fits: r.environment });
          for (const role of ['shop', 'inn']) names.push({ name: next(shops, signs), kind: 'shop', region: r.name, fits: role });
          names.push({ name: next(waters, tails), kind: 'water', region: r.name, fits: r.environment });
          // T731: the streets of its towns, on the signs at their corners.
          if (kinds.includes('road')) for (let i = 0; i < 3; i++) names.push({ name: next(['Via', 'Corso', 'Vicolo'], tails), kind: 'road', region: r.name });
        }
        if (kinds.includes('road')) for (let i = 0; i < 4; i++) names.push({ name: next(['Strada', 'Viale', 'Piazza', 'Salita'], tails), kind: 'road', region: 'commons' });
        if (kinds.includes('line')) for (let i = 0; i < 2; i++) names.push({ name: `Linea ${tails[n++ % tails.length]}`, kind: 'line', region: 'commons' });
        for (const e of envs.slice(0, 4)) names.push({ name: next(heads, tails), kind: 'place', region: 'commons', fits: e.id });
        names.push({ name: next(waters, tails), kind: 'water', region: 'commons' });
        for (const e of names) taken.add(e.name.toLowerCase());
        if (kinds.includes('river')) takeFree(dry ? MOCK_RIVERS_DRY : MOCK_RIVERS, 12, 'river');
        if (kinds.includes('lake')) takeFree(dry ? MOCK_LAKES_DRY : MOCK_LAKES, 6, 'lake');
        if (kinds.includes('island')) names.push({ name: `Isola ${tails[n++ % tails.length]}`, kind: 'island', region: 'commons' });
        return { names };
      }
      case 'cartographer.environment': {
        const t = String(d.request ?? '');
        const low = t.toLowerCase();
        if (low.includes('ziggurat')) {
          return {
            id: 'ziggurat_sabbie',
            name: 'Ziggurat delle Sabbie',
            description: 'gradoni di pietra intorno a un santuario centrale con un viale d\'accesso',
            type: 'outdoor',
            new_stamps: [
              {
                id: 'ziggurat',
                description: 'santuario a gradoni di 9×9 con cella interna di 5×5 e accesso a sud',
                rows: [
                  'GGGGGGGGG',
                  'GWWWWWWWG',
                  'GWFFFFFWG',
                  'GWFFFFFWG',
                  'GWFFFFFWG',
                  'GWFFFFFWG',
                  'GWFFFFFWG',
                  'GWWWDWWWG',
                  'GGGGRGGGG',
                ],
              },
            ],
            program_json: JSON.stringify({ type: 'sequence', children: [{ type: 'prl', rules: [{ in: 't', out: 'g', p: 0.7 }] }, { type: 'stamp', shape: 'ziggurat' }] }),
            new_terrains: [],
            region: { name: 'Ziggurat delle Sabbie', description: 'un santuario a gradoni visibile da lontano', direction: 'south-east', distance: 5, radius: 1 },
          };
        }
        const elves = /elf|fat|incant/i.test(t);
        const airless = /senz['’]?aria|senza aria|allagat|tossic|vuoto/i.test(t);
        return {
          id: elves ? 'bosco_elfi' : 'luogo_nuovo',
          name: elves ? 'Bosco degli Elfi' : t.slice(0, 30),
          description: elves ? 'alberi altissimi e argentei, case sugli alberi, sentieri di luce' : t,
          type: 'outdoor',
          ...(airless ? { air: false } : {}),
          // The tower with the world's walls (T651): one walled with trees, a vegetation, is no wall, and its lot of 5 × 6 holds no Large.
          program_json: JSON.stringify({ type: 'sequence', children: [{ type: 'prl', rules: [{ in: 'g', out: 'E', p: 0.3 }] }, { type: 'stamp', shape: 'tower' }] }),
          new_terrains: [{ code: 'E', name: elves ? 'albero argenteo' : 'pietra strana', color: '#c8d8e8', layer: 'vegetation', solid: true, description: 'alberi dalla corteccia d\'argento' }],
          region: { name: elves ? 'Bosco degli Elfi' : t.slice(0, 30), description: 'dove la luce cade a fili', direction: 'north-east', distance: 4, radius: 1 },
        };
      }
      case 'environment.recut': {
        // Offline the Cartographer clears the draft and draws two buildings as large as the structures need (T422), with the world's codes.
        const c = d.codes ?? {};
        const n = Math.max(5, Math.min(12, Math.round(Number(d.need) || 7)));
        const ground: string[] = c.ground?.length ? c.ground : ['g'];
        const [wall, floor, door] = [c.wall?.[0] ?? 'h', c.floor?.[0] ?? 'f', c.door?.[0] ?? 'd'];
        const any = ground.length > 1 ? `[${ground.join('')}]` : ground[0];
        const rows = Array.from({ length: n }, (_, y) => (y === 0 ? wall.repeat(n) : y === n - 1 ? wall.repeat(n >> 1) + door + wall.repeat(n - (n >> 1) - 1) : wall + floor.repeat(n - 2) + wall));
        const clear = (c.clear ?? []).length ? [{ type: 'prl', rules: (c.clear as string[]).map((x) => ({ in: x, out: ground[0], p: 1 })) }] : [];
        const program = { type: 'sequence', children: [...clear, { type: 'one', rules: [{ in: Array(n).fill(any.repeat(n)).join('/'), out: rows.join('/') }], steps: 2 }] };
        return { program_json: JSON.stringify(program), note: `due edifici di ${n} × ${n}` };
      }
      case 'council.session':
        return { assessment: 'Il mondo cresce, ma la piazza è vuota di mestieri.', action: 'inhabitant', request: 'una guaritrice che conosce le erbe del bosco' };
      case 'craft.free': {
        // An honest craftsman: one thing you carry becomes what you ask for, unless it is a marvel.
        const carrying: string[] = (d.carrying ?? []).map((c: string) => c.replace(/ ×\d+$/, '')).filter((c: string) => !/^Runa|Borsa/.test(c));
        const t = String(d.text ?? '');
        if (!carrying.length || /drago|oro|stella|magia/i.test(t)) return { possible: false, story: `Con quello che hai non puoi fare ${t}.` };
        return { possible: true, story: `Lavori ${carrying[0]} con pazienza.`, result: t.replace(/^(un|una|uno|il|la)\s+/i, '').replace(/^./, (c) => c.toUpperCase()), description: `${t}, fatto a mano`, quantity: 1, inputs: [{ item: carrying[0], quantity: 1 }], tools: [] };
      }
      case 'player.death': {
        // The level, literally: what the kernel does when the Narrator is silent.
        const v = fallbackDeath(Number(d.level), Array.isArray(d.carried) ? d.carried : []);
        return { story: v.story, lose_all: v.loseAll, restart: v.restart, effects: v.effects };
      }
      case 'rune.invent': {
        // A rune of an element nobody has yet (T57b): the first of a few that is not taken.
        const known: Array<{ token: string; name: string }> = d.known ?? [];
        const CANDIDATES = [
          // As the prompt asks since T310: the token in Latin like the others, the element an English id, the rest in the language of the world.
          { token: 'sanguis', name: 'Wunjo', glyph: 'ᚹ', color: '#c8323c', element: 'blood', description: 'la vena: lega, scambia, chiama', canon: 'segna i patti: chi la pronuncia dà qualcosa di sé per avere qualcosa' },
          { token: 'glacies', name: 'Isaz', glyph: 'ᛁ', color: '#bfe9ff', element: 'ice', description: 'il gelo: ferma, indurisce', canon: "ferma ciò che scorre: l'acqua, il passo, il fuoco" },
          { token: 'umbra', name: 'Eihwaz', glyph: 'ᛇ', color: '#5a4a7a', element: 'shadow', description: 'il tasso: nasconde, attenua', canon: 'spegne la luce attorno e nasconde chi la pronuncia' },
        ];
        return CANDIDATES.find((c) => !known.some((k) => k.token === c.token || k.name === c.name)) ?? { ...CANDIDATES[0], token: 'tonitrus', name: 'Thurisaz' };
      }
      case 'spell.name': {
        // A program (T57a): the first rune gives the main effect, stronger for every time it is repeated;
        // the others follow, weaker. Order matters: «terra ventus» is not «ventus terra».
        const runes: Array<{ token: string; name: string; element: string }> = d.runes ?? [];
        const s = runes.map((r) => r.token).join(' ');
        if (/^terra ventus terra$/.test(s)) {
          return { name: 'Innalza', description: 'La terra si solleva in una collina.', cost: 24, effects: [{ type: 'relief', delta: 2, radius: 1 }] };
        }
        if (/^ventus terra ventus$/.test(s)) {
          return { name: 'Abbassa', description: 'La terra si abbassa in una conca.', cost: 24, effects: [{ type: 'relief', delta: -2, radius: 1 }] };
        }
        // The terrains by their internal ids (T307a): the validator finds the tile of this world that has it.
        const BASE: Record<string, Record<string, unknown>> = { lux: { type: 'light', radius: 4, duration: 60 }, ignis: { type: 'fire', radius: 1, duration: 6 }, vita: { type: 'needs', health: 15 }, scutum: { type: 'shield', duration: 20 }, ventus: { type: 'push', force: 4 }, terra: { type: 'terrain', to: 'path', radius: 1 }, aqua: { type: 'terrain', to: 'water', radius: 0 } };
        const times = (t: string) => runes.filter((r) => r.token === t).length;
        const scaled = (t: string, k: number) => Object.fromEntries(Object.entries(BASE[t] ?? {}).map(([f, v]) => [f, typeof v === 'number' ? Math.min(f === 'radius' ? 3 : 40, Math.round(v * k)) : v]));
        const order = [...new Set(runes.map((r) => r.token))].filter((t) => BASE[t]);
        const effects = order.map((t, i) => scaled(t, i === 0 ? 1 + times(t) : 0.5 * times(t) + 0.5)).slice(0, 3);
        return { name: runes.map((r) => r.name.slice(0, 3)).join('').replace(/^./, (c) => c.toUpperCase()), description: `Le rune ${runes.map((r) => italianName('elementi', r.element)).join(' e ')} insieme.`, cost: 8 * runes.length, effects };
      }
      case 'text.examine':
        return { text: `Osservi ${d.what?.name ?? 'la cosa'} da vicino. ${d.what?.glance ?? ''} Per un istante ti sembra di averla già vista, identica, altrove.` };
      // What a module asks (T786): stock words about what the question names, never about what its free text says.
      case 'lua.say': {
        // A wanderer is named by no name (the kernel does not give it): the word of the world for them.
        const to = d.to === 'the wanderer' ? 'viandante' : d.to;
        return { line: d.on ? `Eh, ${d.on}: se ne parlerà per un pezzo.` : to ? `Buona giornata, ${to}.` : 'Si fa quel che si può, giorno per giorno.' };
      }
      case 'lua.write':
        return { title: d.on ? `A proposito di ${d.on}` : 'Avviso', text: `${d.by ? `${d.by} fa sapere` : 'Si fa sapere'} a tutti che ${d.on ? `di ${d.on} si dirà in piazza` : 'la piazza resta aperta fino a sera'}.` };
      default:
        return {};
    }
  }

  /** A plain-minded Council: a verb it recognises becomes an effect, anything else does not happen. */
  private judgeAction(d: any): unknown {
    const ws = words(d.text ?? '');
    const has = (...xs: string[]) => ws.some((w) => xs.some((x) => w.startsWith(x)));
    const name = d.target?.name ?? 'la cosa';
    const label = String(d.text ?? '').trim().replace(/^./, (c: string) => c.toUpperCase()).slice(0, 30);
    // An entity with a shape of its own changes it: the Sculptor will write the rule.
    if (d.shape && has('scheggi', 'ammacc', 'incid', 'accend', 'spegn', 'dipin')) return { possible: true, story: `${name} cambia sotto le tue mani.`, effects: [{ type: 'needs', energy: -2 }], repeatable: true, label, shape: `${name} ${ws.find((w) => /scheggi|ammacc|incid/.test(w)) ? 'si scheggia in parte' : 'cambia colore in parte'}` };
    // Another wanderer (T43b): a blow hurts, care heals (the kernel takes away what the game does not allow).
    if (d.target?.kind === 'another wanderer' && has('colp', 'pugn', 'ferisc', 'picchi')) return { possible: true, story: `Colpisci ${name}.`, effects: [{ type: 'needs', health: -20, energy: -5 }, { type: 'message', text: 'Ahi!' }], repeatable: true, label };
    if (d.target?.kind === 'another wanderer' && has('cur', 'medic', 'fascia')) return { possible: true, story: `Curi ${name}.`, effects: [{ type: 'needs', health: 15 }], repeatable: true, label };
    // The postures (T832): the kernel finds the seat, the bed, the back.
    if (has('sied', 'seder', 'accomod')) return { possible: true, story: `Ti siedi: ${name}.`, effects: [{ type: 'posture', posture: 'sit' }], repeatable: true, label };
    if (has('sdrai', 'stend', 'distend', 'coric')) return { possible: true, story: `Ti sdrai: ${name}.`, effects: [{ type: 'posture', posture: 'lie' }], repeatable: true, label };
    if (has('alz') && ws.length <= 2) return { possible: true, story: 'Ti alzi.', effects: [{ type: 'posture', posture: 'stand' }], repeatable: false, label };
    if (has('apr', 'forz', 'scassin')) return { possible: true, story: `Fai leva su ${name} finché cede.`, effects: [d.target?.container ? { type: 'open' } : { type: 'container', capacity: 4, loot: 'cassa' }, { type: 'open' }], repeatable: true, label };
    if (has('romp', 'sfond', 'spacc', 'distrugg')) return { possible: true, story: `Colpisci ${name} con tutta la forza: va in pezzi.`, effects: [{ type: 'destroy' }, { type: 'needs', energy: -5 }], repeatable: true, label };
    if (has('bruc', 'incend', 'appicc')) return { possible: true, story: `Le fiamme attecchiscono a ${name}.`, effects: [{ type: 'fire', radius: 1, duration: 8 }], repeatable: true, label };
    if (has('scav')) return { possible: true, story: 'Scavi attorno, la terra si smuove.', effects: [{ type: 'terrain', to: (d.terrains ?? []).find((t: string) => /sentier|terra|strada/.test(t)) ?? d.terrains?.[0], radius: 1 }], repeatable: true, label };
    if (has('innalz', 'sollev')) return { possible: true, story: 'La terra si solleva.', effects: [{ type: 'relief', delta: 2, radius: 1 }], repeatable: true, label };
    if (has('abbass', 'spian')) return { possible: true, story: 'La terra si abbassa.', effects: [{ type: 'relief', delta: -2, radius: 1 }], repeatable: true, label };
    if (has('spin', 'calc')) return { possible: true, story: `Dai una spinta a ${name}.`, effects: [{ type: 'push', force: 2 }], repeatable: true, label };
    // Carried (T511): what one hangs from, climbs on the back of, gets into the pocket of, goes where it goes.
    if (d.target?.kind !== 'another wanderer' && has('append', 'groppa', 'spall', 'taschin', 'agganci', 'portar')) return { possible: true, story: `Ti tieni stretto a ${name}: dove va, vai anche tu.`, effects: [{ type: 'carry', height: 1, leave: 'Lasciati andare' }], repeatable: true, label };
    // A cliff (T477): roped up, the wanderer climbs it for a while.
    if (has('arrampic', 'scalo', 'scalar', 'aggrapp')) return { possible: true, story: 'Ti leghi la corda alla vita e cerchi gli appigli nella roccia.', effects: [{ type: 'state', name: 'in arrampicata', climb: 12, duration: 30 }], repeatable: true, label: 'Arrampicati' };
    if (has('mont', 'cavalc', 'sell')) return { possible: true, story: `Sali in sella: ${name} sbuffa e parte al trotto.`, effects: [{ type: 'state', name: 'a cavallo', speed: 1.8, weight: 30, duration: 0 }], repeatable: true, label: 'Monta in sella' };
    if (has('smont', 'scend')) return { possible: true, story: 'Scendi di sella.', effects: [{ type: 'remove_state', name: 'a cavallo' }], repeatable: true, label: 'Scendi di sella' };
    if (has('riemp')) return { possible: true, story: `Riempi ${name} e bevi; poi è di nuovo vuoto.`, effects: [{ type: 'consume', item: name }, { type: 'needs', thirst: 10 }], repeatable: true, label };
    if (has('bev', 'sorsegg')) return { possible: true, story: `Bevi da ${name}: l'acqua è fresca.`, effects: [{ type: 'needs', thirst: 15 }], repeatable: true, label };
    if (d.target?.kind === 'person' && has('figli', 'bambin')) return { possible: true, story: `${name} ti stringe la mano: tra qualche tempo, una nuova vita.`, effects: [{ type: 'birth' }, { type: 'memory', text: 'abbiamo deciso di avere un figlio', weight: 3 }], repeatable: false, label };
    if (d.target?.kind === 'person' && has('abbracc', 'regal')) return { possible: true, story: `${name} sorride, sorpreso.`, effects: [{ type: 'memory', text: 'il viandante è stato gentile', weight: 2 }, { type: 'bond', bond: 'amico' }], repeatable: false, label };
    if (has('bussa', 'accarezz', 'ascolt')) return { possible: true, story: `${name} non risponde, ma per un attimo ti sembra di sentire un'eco.`, effects: [{ type: 'message', text: 'Nulla cambia.' }], repeatable: false, label };
    return { possible: false, story: `Provi, ma ${name} non si lascia ${d.text}.`, effects: [], repeatable: false, label };
  }

  private item(name: string): unknown {
    const ws = words(name);
    const food = ws.some((w) => EDIBLE.includes(w));
    // A garment (T353): a thing of clothing with its place (the ids of T310b), so that whoever names it wears it.
    const slot = /cappell|berrett|cappucc|elm/i.test(name) ? 'head' : /tunic|giubb|grembiul|camici|corazz|vest/i.test(name) ? 'torso' : /mantell|sciall|capp[ae]\b/i.test(name) ? 'back' : undefined;
    // Every thing with its use (T489): worn, eaten, or kept.
    if (slot) return { name: name.trim().replace(/^./, (c) => c.toUpperCase()), description: `${name}, come lo portano nel regno`, category: 'clothing', weight: 0.8, stack: 1, tags: ['stoffa'], slot, equippable: false, look: name, shape: 'sack', use: 'wear' };
    return { name: name.trim().replace(/^./, (c) => c.toUpperCase()), description: `${name}, come lo si trova nel regno`, category: food ? 'food' : 'misc', weight: 0.5, stack: food ? 5 : 1, tags: [food ? 'cucina' : 'casa'], effects: food ? { hunger: 15 } : undefined, equippable: false, look: name, shape: food ? 'bread' : 'sack', use: food ? 'consume' : 'decoration' };
  }

  private items(count: number, existing: string[], hints: string[], breath = false, nonEarth = false): unknown[] {
    const out: unknown[] = hints.slice(0, 2).map((h) => this.item(h));
    if (breath) {
      if (!existing.includes("Bombola d'ossigeno") && out.length < count)
        out.push({ name: "Bombola d'ossigeno", category: 'tool', description: 'bombola pressurizzata per respirare fuori dalle stazioni', weight: 2.5, stack: 3, tags: ['aria', 'stazione', 'metallo'], effects: { oxygen: 80 }, equippable: false, look: 'una bombola grigia con valvola azzurra', shape: 'bottle', use: 'consume' });
      if (!existing.includes('Tuta pressurizzata') && out.length < count)
        out.push({ name: 'Tuta pressurizzata', category: 'clothing', description: 'tuta stagna che rallenta il consumo di ossigeno', weight: 4, stack: 1, tags: ['aria', 'stazione', 'tuta'], slot: 'torso', bonus: { breath: 10 }, equippable: false, look: 'una tuta chiara con guarnizioni scure', shape: 'sack', use: 'wear' });
    }
    if (nonEarth) {
      for (const item of NON_EARTH_STOCK) {
        if (out.length >= count) break;
        if (existing.includes(String(item.name))) continue;
        out.push({ ...item });
      }
      return out;
    }
    for (const [name, category, description, weight, stack, tags, e] of STOCK) {
      if (out.length >= count) break;
      if (existing.includes(name)) continue;
      out.push({ name, category, description, weight, stack, tags, effects: e ? { hunger: e.hunger, thirst: e.thirst, energy: e.energy, health: e.health } : undefined, equippable: category === 'tool', look: description, shape: category === 'food' ? 'fruit' : category === 'drink' ? 'bottle' : category === 'tool' ? 'tool' : 'sack', use: e ? 'consume' : category === 'light' ? 'light' : 'decoration' });
    }
    return out;
  }

  /** Offline batch rename for `--rigenera oggetti` (ADR-0360): maps terrestrial item names into the world's lexicon deterministically. */
  private renameItems(list: Array<{ id?: string; name?: string; category?: string }>, existingWords: string[]): { items: Array<{ id: string; name: string; description: string; look: string }>; lexicon: typeof NON_EARTH_LEXICON } {
    const known = new Set(existingWords.map((w) => String(w).toLowerCase()));
    const byKind: Record<string, Array<{ name: string; description: string; look: string }>> = {
      food: [
        { name: 'Cesta di bacche lunn', description: 'una cesta leggera colma di bacche lunn appena colte in serra', look: 'una cesta traforata piena di bacche azzurrine' },
        { name: 'Sworkak (pesce di Brina)', description: 'trancio essiccato di sworkak salato per i turni di bordo', look: 'un pesce pallido e lungo essiccato al freddo' },
        { name: 'Galletta di grano voss', description: 'gallette croccanti di grano voss pressato per le traversate', look: 'dischi sottili e pallidi legati in un pacchetto' },
        { name: 'Vasetto di miele di tora', description: 'miele di tora denso e ambrato, sigillato sotto vuoto', look: 'un vasetto trasparente pieno di nettare dorato' },
        { name: 'Zuppa di bacche lunn', description: 'brodo denso e caldo preparato con bacche lunn e grano voss', look: 'una ciotola fumante dal brodo violaceo' },
        { name: 'Trancio di sworkak affumicato', description: 'strisce di sworkak affumicato a lungo per i viaggi nel vuoto', look: 'strisce scure di sworkak legate con spago' },
      ],
      drink: [
        { name: 'Fiasca di infuso vesh', description: 'fiasca termica con infuso caldo di foglie vesh', look: 'una fiasca d’acciaio dal tappo scuro' },
        { name: 'Bottiglia di fermento lunn', description: 'bevanda leggermente frizzante ricavata dalle bacche lunn', look: 'una bottiglia spessa dal riflesso bluastro' },
        { name: 'Fiala di decotto voss', description: 'bevanda calda di grano voss tostato', look: 'una fiala termica opaca' },
      ],
      medicine: [
        { name: 'Impacco di foglie vesh', description: 'fascia sterile imbevuta d’estratto di foglie vesh', look: 'una garza chiara venata di verde-grigio' },
        { name: 'Unguento di miele di tora', description: 'balsamo denso al miele di tora che lenisce tagli e ustioni', look: 'un vasetto d’alluminio con crema ambrata' },
        { name: 'Benda di fibra krel', description: 'striscia pulita tessuta in fibra krel sottile', look: 'un rotolo chiaro di fascia intrecciata' },
      ],
      material: [
        { name: 'Cima di fibra krel', description: 'matassa resistente intrecciata in fibra krel', look: 'una matassa argentea di fibra tesa' },
        { name: 'Fascio di foglie vesh', description: 'mazzetto seccato di foglie vesh di serra', look: 'foglie grigio-verdi legate con un filo metallico' },
        { name: 'Telo di fibra krel', description: 'pezza compatta tessuta in fibra krel grezza', look: 'un ritaglio spesso dal colore cenere' },
      ],
      clothing: [
        { name: 'Mantello di fibra krel', description: 'mantello isolante tessuto in fibra krel spessa', look: 'un mantello grigio-blu dai bordi ribattuti' },
        { name: 'Berretto di fibra krel', description: 'copricapo leggero in fibra krel intrecciata', look: 'un berretto morbido color cenere' },
      ],
      container: [
        { name: 'Sacco di fibra krel', description: 'sacco capiente cucito in fibra krel', look: 'una sacca ruvida color ardesia' },
      ],
    };
    const used = new Set<string>();
    const pick = (cat: string, name: string, idx: number): { name: string; description: string; look: string } => {
      const low = name.toLowerCase();
      if (/pesc|trot|salmon|tonn/.test(low) && !used.has('Sworkak (pesce di Brina)')) return byKind.food[1]!;
      if (/limon|mel[ae]|aranc|frutt|bacc/.test(low) && !used.has('Cesta di bacche lunn')) return byKind.food[0]!;
      if (/vin|sidr|birr|tisan/.test(low) && !used.has('Fiasca di infuso vesh')) return byKind.drink[0]!;
      if (/canap|lin|iut|cord|fun/.test(low) && !used.has('Cima di fibra krel')) return byKind.material[0]!;
      const pool = byKind[cat] ?? byKind.food;
      const free = pool.find((p) => !used.has(p.name));
      if (free) return free;
      const word = NON_EARTH_LEXICON[idx % NON_EARTH_LEXICON.length]!;
      return { name: `Scorta di ${word.word} ${idx + 1}`, description: `scorta sigillata di ${word.word} delle stazioni`, look: `un contenitore con ${word.word}` };
    };
    const items = list.map((it, i) => {
      const chosen = pick(String(it.category ?? 'food'), String(it.name ?? ''), i);
      used.add(chosen.name);
      return { id: String(it.id ?? ''), ...chosen };
    });
    return { items, lexicon: NON_EARTH_LEXICON.filter((w) => !known.has(w.word.toLowerCase())) };
  }

  /**
   * Offline the Scenografo answers as the bench's offline answer (`lab/banco/scenografo/offline/dati.json`, T303): a bench, a sideboard and a
   * barrel in the hall of the ground storey, a bed and a chest in a room, a barrel in the others; what the catalogue lacks is left out, and a
   * catalogue with none of them gives its first pieces. And the cellar (T419): the seed's shelf and rack, which the kernel brings up to its
   * ceiling, and a barrel, four pieces; only if the catalogue has one of them.
   */
  private interior(catalogue: string[], strata?: string[]): unknown {
    const have = (ids: string[]) => {
      const own = ids.filter((id) => catalogue.includes(id));
      return own.length ? own : catalogue.slice(0, 2);
    };
    if (!catalogue.length) return { rules: [] };
    const cellar = CELLAR_FURNITURE.filter((id) => catalogue.includes(id));
    // Per-stratum cellar rules when the building has a cellar and strata are offered (T479, ADR-0253): barrels in clay, shelves/racks in bedrock,
    // before the general cellar fallback. Without `strata` the rules stay identical to before.
    const byStratum: Array<{ room: 'cellar'; stratum: string; furniture: string[]; count: number }> = [];
    if (strata?.length && cellar.length) {
      const barrels = cellar.filter((id) => id === 'barile');
      const stone = cellar.filter((id) => id !== 'barile');
      if (strata.includes('clay') && barrels.length) byStratum.push({ room: 'cellar', stratum: 'clay', furniture: barrels, count: 4 });
      if (strata.includes('bedrock') && stone.length) byStratum.push({ room: 'cellar', stratum: 'bedrock', furniture: stone, count: 3 });
    }
    return {
      rules: [
        { storey: 0, room: 'hall', furniture: have(['banco', 'credenza', 'barile']), count: 3 },
        { room: 'room', furniture: have(['letto', 'furniture']), count: 2 },
        { furniture: have(['barile']), count: 1 },
        ...byStratum,
        ...(cellar.length ? [{ room: 'cellar', furniture: cellar, count: 4 }] : []),
      ],
    };
  }

  private concept(req: ForgeRequest): Concept {
    if (req.line) return this.lineCar(req.line);
    const ws = words(req.prompt);
    const noun = ws.find((w) => NPC_WORDS.includes(w) || ITEM_WORDS.includes(w)) ?? ws.find((w) => !STOP.has(w) && w.length > 2) ?? 'viandante';
    const type = req.kind ?? (NPC_WORDS.includes(noun) ? 'npc' : ITEM_WORDS.includes(noun) ? 'item' : 'object');
    let nome = noun[0].toUpperCase() + noun.slice(1);
    // A careful narrator: no duplicates of what exists.
    const taken = new Set((req.existingNames ?? []).map((n) => n.toLowerCase()));
    if (taken.has(nome.toLowerCase())) {
      const other = (type === 'npc' ? NPC_WORDS : ITEM_WORDS).find((w) => !taken.has(w));
      if (other) nome = other[0].toUpperCase() + other.slice(1);
    }
    const edible = EDIBLE.includes(noun);
    return {
      name: nome,
      type,
      description: req.prompt,
      lore: `Nessuno ricorda da quando ${type === 'npc' ? 'vive' : 'si trova'} qui.`,
      look: req.prompt,
      class: type === 'npc' ? (/gatto|cane|pecora|uccello|corvo|volpe/.test(req.prompt.toLowerCase()) ? 'animal' : 'person') : type === 'item' ? 'object' : (landmarkClassOf(nome) ?? 'furniture'),
      context: { terrains: (req.paletteCodes ?? ['g', 'p']).filter((c) => c === 'g' || c === 'p'), places: 'prati e sentieri', rarity: 0.2 },
      interaction: type === 'npc' ? 'talk' : type === 'object' ? 'use' : 'none',
      controls: type === 'item' ? [edible ? { action: 'use', description: 'mangialo' } : { action: 'action', description: 'usalo su ciò che hai davanti' }] : [],
      unique: type === 'npc' && !/gatto|cane|pecora|uccello|corvo/.test(req.prompt.toLowerCase()),
      persona: type === 'npc' ? `Sei ${nome}, ${req.prompt}. Parli poco, con frasi semplici. Conosci bene i sentieri attorno al borgo.` : undefined,
      tags: type === 'object' ? ['tagliabile'] : [],
      actions: type === 'object' ? [{ id: 'tocca', label: `Tocca ${nome.toLowerCase()}` }] : [],
      container: type === 'object' && /madia|cassa|forziere|credenza|armadio|baule|cesta|scaffale/.test(req.prompt) ? { capacity: 6, loot: 'cucina' } : undefined,
      carries: type === 'npc' ? ['Pagnotta', 'Fune di canapa'] : undefined,
      // A careful narrator (T487): what one rides says what it moves on, the rest none.
      ...(type === 'object' ? { vehicle: vehicleMediumIn(nome, [], req.media) ?? vehicleMediumIn(req.prompt, [], req.media) ?? 'none' } : {}),
      // A careful narrator (T292): furniture and small things are lifted and set down elsewhere; what is built in place is not.
      ...(type === 'object' ? { takeable: /madia|cassa|credenza|armadio|baule|cesta|scaffale|sgabello|panca|sedia|tavol|botte|forziere|cassett/.test(req.prompt.toLowerCase()) && !/pozzo|forno|statua|altare|fontana|colonna|torre/.test(req.prompt.toLowerCase()) } : {}),
    };
  }

  /** A car of a line of the rails (T770): named by the first word of what its kind of net says runs there, the one that follows by the first. */
  private lineCar({ net, behind }: ForgeLine): Concept {
    const [noun = 'vettura'] = words(net.ride ?? '');
    const name = behind ? `Carrozza ${behind.name.toLowerCase()}` : noun[0].toUpperCase() + noun.slice(1);
    const look = net.ride ?? `una carrozza aperta della linea ${net.name}`;
    return { name, type: 'object', description: `${name}: ferma alle banchine di ${net.name}, si sale dai fianchi.`, lore: 'Chi abita lungo la linea ne riconosce il rumore.', look, class: 'railcar', context: { terrains: [], places: net.name, rarity: 0.02 }, interaction: 'none', controls: [], tags: [], vehicle: 'rail' };
  }

  /**
   * The reserve of the individuals at the Genesis (T664): nuclei of two of no world in particular for the land asked, of the kinds given (a person
   * and a relative, or a person and their animal), with names of their own unlike the ones taken and the repertoire of everyone.
   */
  /**
   * The names of the enrichment (T666): for each region asked, three places, a complex, two signs and a water; for the commons, when asked, four
   * places and a water; whole names of no world in particular, never one taken, in the same order on every run.
   */
  private libraryNames(d: { regions?: Array<{ name: string; environment: string }>; environments?: Array<{ id: string }>; taken?: string[]; commons?: boolean; kinds?: string[]; watersOnly?: boolean; waysOnly?: boolean; hydro?: { dryBeds?: boolean } }): Array<Record<string, string>> {
    const taken = new Set((Array.isArray(d.taken) ? d.taken : []).map((t) => String(t).toLowerCase()));
    const heads = ['Poggio', 'Casale', 'Pieve', 'Fondo', 'Riva', 'Corte', 'Prato', 'Sasso', 'Colle', 'Borgo', 'Vigna', 'Ronco'];
    const tails = ['Ardengo', 'Bellosguardo', 'dei Gelsi', 'Marino', 'del Fico', 'Ombroso', 'Fiorito', 'delle Querce', 'Tondo', 'di Mezzo', 'Lungo', 'Quieto', 'dei Mulini', 'Ventoso', 'del Pozzo', 'Selvatico'];
    const shops = ['Bottega', 'Osteria', 'Forno', 'Fucina', 'Locanda', 'Mercerìa'];
    const signs = ['della Luna', 'del Gallo', 'delle Tre Chiavi', 'del Melograno', 'della Stella', 'del Ponte', 'della Rosa', 'del Leone', 'del Cervo', 'della Spiga'];
    const waters = ['Rio', 'Lago', 'Canale', 'Fonte', 'Gora', 'Stagno'];
    const next = (a: string[], b: string[]): string | undefined => {
      for (let i = 0; i < a.length * b.length; i++) {
        const name = `${a[i % a.length]} ${b[Math.floor(i / a.length) % b.length]}`;
        if (taken.has(name.toLowerCase())) continue;
        taken.add(name.toLowerCase());
        return name;
      }
      return undefined;
    };
    const out: Array<Record<string, string>> = [];
    const push = (name: string | undefined, rest: Record<string, string>) => name && out.push({ name, ...rest });
    const dry = !!d.hydro?.dryBeds;
    const takeHydro = (pool: string[], extra: string[], limit: number, kind: 'river' | 'lake') => {
      let added = 0;
      for (const candidate of [...pool, ...extra]) {
        if (added >= limit) break;
        if (taken.has(candidate.toLowerCase())) continue;
        taken.add(candidate.toLowerCase());
        out.push({ name: candidate, kind, region: 'commons' });
        added++;
      }
    };
    const asked = Array.isArray(d.kinds) ? d.kinds : [];
    // The streets and the lines (T835): of the commons whole when they alone are asked, a few of a region with its other names.
    const ways = (n: number, region: string) => {
      if (asked.includes('road')) for (let i = 0; i < n; i++) push(next(['Via', 'Corso', 'Vicolo', 'Strada', 'Viale'], tails), { kind: 'road', region });
      if (asked.includes('line')) for (let i = 0; i < Math.ceil(n / 4); i++) push(next(['Linea', 'Tratta'], tails), { kind: 'line', region });
    };
    if (d.waysOnly) {
      ways(16, 'commons');
      return out;
    }
    if (d.watersOnly) {
      takeHydro(dry ? MOCK_RIVERS_DRY : MOCK_RIVERS, dry ? MOCK_RIVERS : MOCK_RIVERS_DRY, 12, 'river');
      takeHydro(dry ? MOCK_LAKES_DRY : MOCK_LAKES, dry ? MOCK_LAKES : MOCK_LAKES_DRY, 6, 'lake');
      return out;
    }
    for (const r of Array.isArray(d.regions) ? d.regions : []) {
      for (let i = 0; i < 3; i++) push(next(heads, tails), { kind: 'place', region: r.name, fits: r.environment, description: 'Poche case raccolte e un sentiero che le attraversa.' });
      push(next(['Palazzo', 'Villa', 'Rione'], tails), { kind: 'complex', region: r.name, fits: r.environment });
      for (const role of ['shop', 'inn']) push(next(shops, signs), { kind: 'shop', region: r.name, fits: role });
      push(next(waters, tails), { kind: 'water', region: r.name, fits: r.environment });
      ways(3, r.name);
    }
    if (d.commons !== false) {
      ways(4, 'commons');
      for (const e of (Array.isArray(d.environments) ? d.environments : []).slice(0, 4)) push(next(heads, tails), { kind: 'place', region: 'commons', fits: e.id });
      push(next(waters, tails), { kind: 'water', region: 'commons' });
      const kinds = Array.isArray(d.kinds) ? d.kinds : [];
      if (kinds.includes('river')) takeHydro(dry ? MOCK_RIVERS_DRY : MOCK_RIVERS, dry ? MOCK_RIVERS : MOCK_RIVERS_DRY, 6, 'river');
      if (kinds.includes('lake')) takeHydro(dry ? MOCK_LAKES_DRY : MOCK_LAKES, dry ? MOCK_LAKES : MOCK_LAKES_DRY, 3, 'lake');
    }
    return out;
  }

  /**
   * The Cartographer of the enrichment (T666): a new region where a wanderer walks into the commons (the first environment that is not a common
   * countryside, a name never taken, the world's first distribution); the weights of a region (a distribution the world has: a settled one for a
   * settlement, else the first; none, a new one); the weights of the commons (the free environments, the first heavier).
   */
  private libraryRegion(d: { direction?: string; region?: { name: string; environment: string }; environments?: Array<{ id: string } | string>; distributions?: string[]; regions?: string[]; taken?: string[] }): unknown {
    const ids = (Array.isArray(d.environments) ? d.environments : []).map((e) => (typeof e === 'string' ? e : e.id));
    const dists = Array.isArray(d.distributions) ? d.distributions : [];
    const w = (pairs: Array<[string, number]>) => pairs.map(([role, weight]) => ({ role, weight }));
    if (typeof d.direction === 'string') {
      const taken = new Set([...(d.taken ?? []), ...(d.regions ?? [])].map((t) => String(t).toLowerCase()));
      const heads = ['Valle', 'Piana', 'Colli', 'Selva', 'Brughiera', 'Conca', 'Altopiano', 'Costa'];
      const tails = ['Alta', 'dei Venti', 'Remota', 'Grigia', 'del Sole', 'Fonda', 'delle Gru', 'Lontana'];
      let name = '';
      for (let i = 0; i < heads.length * tails.length && !name; i++) {
        const n = `${heads[i % heads.length]} ${tails[Math.floor(i / heads.length) % tails.length]}`;
        if (!taken.has(n.toLowerCase())) name = n;
      }
      const env = ids.find((id) => !/^(village|woods|fields|ruins|inn|harbour)$/.test(id)) ?? ids[0];
      return { name: name || 'Terra Nuova', description: 'Una terra che pochi hanno attraversato, con sentieri appena segnati.', environment: env, radius: 1, ...(dists.length ? { distribution: dists[0] } : {}) };
    }
    if (d.region) {
      const settled = /village|borgo|town|paese|harbour|porto|citt|inn|castle|brick/i.test(d.region.environment);
      const fit = dists.find((id) => (settled ? /abitat|borg|town|citt/i : /selv|wild|bosc/i).test(id)) ?? dists[0];
      if (fit) return { existing: fit };
      return { existing: 'new', distribution: { id: settled ? 'abitato' : 'selva', name: settled ? 'Terra abitata' : 'Terra selvaggia', structures: w(settled ? [['dwelling', 60], ['shop', 30], ['other', 10]] : [['none', 70], ['other', 30]]), things: w([['other', 100]]) } };
    }
    return { commons: { environments: ids.map((environment, i) => ({ environment, weight: i === 0 ? 3 : 1 })), structures: w([['none', 50], ['dwelling', 30], ['other', 20]]), things: w([['nature', 60], ['other', 40]]) } };
  }

  /** A structure of a role for the library (T666): a common name of its role the world has not, the first size offered, never unique. */
  private libraryStructure(d: { role?: string; known?: string[]; sizes?: string[] }): unknown {
    const words: Record<string, string> = { dwelling: 'una casa a due piani', shop: 'una bottega con la vetrina', craft: 'un laboratorio con la tettoia', inn: 'una locanda con la corte', worship: 'una cappella di pietra', civic: 'una loggia del consiglio', defense: 'una torre di guardia', farm: 'un fienile con la stalla', harbour: 'un capanno delle barche', storage: 'un magazzino col portone', ruin: 'un rudere di pietra', monument: 'una colonna votiva' };
    const known = new Set((d.known ?? []).map((k) => String(k).toLowerCase()));
    const base = words[String(d.role)] ?? 'un edificio di legno';
    // Another kind never starts as one the world has (`reusableOf`: a name that starts as another of four words is the same structure, T676d).
    const rest = base.replace(/^S+s/, '');
    const concept = [base, `l'altra ${rest}`, `la terza ${rest}`, `la quarta ${rest}`].find((c) => !known.has(c.toLowerCase())) ?? `ancora ${rest}`;
    return { concept, look: `${concept}, muri chiari e tetto di coppi`, size: (d.sizes ?? [])[0] ?? 'large', unique: false, cellar: false };
  }

  private nuclei(d: { want?: number; kinds?: Array<{ id: string; species?: string }>; taken?: string[]; land?: { name?: string; settles?: boolean }; must?: Array<{ name: string }>; kind?: string }): unknown[] {
    const kinds = Array.isArray(d.kinds) ? d.kinds : [];
    const people = kinds.filter((k) => k.species !== 'animal');
    const animals = kinds.filter((k) => k.species === 'animal');
    if (!people.length) return [];
    const taken = (Array.isArray(d.taken) ? d.taken : []).map((t) => String(t).toLowerCase());
    // Each land from its own point of the pools (lands asked at once do not all write the same names), never a name like one taken.
    const from = hashStr(String(d.land?.name ?? ''));
    const free = (pool: string[]) => pool.map((_, i) => pool[(from + i) % pool.length]).filter((n) => !taken.some((t) => t.startsWith(n.slice(0, 4).toLowerCase()) || n.toLowerCase().startsWith(t.slice(0, 4))));
    const women = free(RESERVE_WOMEN);
    const men = free(RESERVE_MEN);
    const beasts = free(RESERVE_ANIMALS);
    const out: unknown[] = [];
    const want = Math.max(1, Math.min(4, Math.floor(Number(d.want) || 1)));
    const routine = (does: string) => [
      { when: 'morning', does: 'apre la casa', where: 'home', activity: 'eat' },
      { when: 'day', does, where: 'work', activity: 'work' },
      { when: 'evening', does: 'siede sulla soglia', where: 'home', activity: 'chat' },
      { when: 'night', does: 'dorme', where: 'home', activity: 'sleep' },
    ];
    // The people already named (T667, a promise): the first of the first nucleus.
    const must = Array.isArray(d.must) ? d.must.map((m) => String(m?.name ?? '')).filter(Boolean) : [];
    for (let i = 0; i < want; i++) {
      const she = i === 0 && must[0] ? must[0] : women[i];
      // An animal nobody of the world is yet (T669): the first nucleus has it as its pet.
      const beast = i === 0 && d.kind ? animals.find((a) => a.id === d.kind) : undefined;
      const other = (animals.length && i % 2 === 1) || beast ? beasts[i] : men[i];
      if (!she || !other) break;
      // A kind nobody of the world is yet (T669): the first of the first nucleus is one of them.
      const kind = i === 0 && d.kind && people.some((p) => p.id === d.kind) ? d.kind : people[i % people.length].id;
      const pet = other === beasts[i] && animals.length && (i % 2 === 1 || !!beast);
      const a = { kind, name: she, gender: 'female', age: 'adulta', job: i % 2 ? 'tessitrice' : 'fornaia', story: 'Tiene la casa e il lavoro da quando era ragazza.', persona: `Sei ${she}. Parli poco e lavori molto.`, look: 'ha le maniche rimboccate', carries: ['pane'], wears: [], routine: routine('lavora'), family: [{ name: other, bond: pet ? 'padrona' : 'sorella', kind: pet ? 'owner' : 'sibling' }], lines: LOCAL_LINES };
      const b = pet
        ? { kind: (beast ?? animals[0]).id, name: other, gender: 'male', age: 'giovane', job: 'fa la guardia', story: 'Segue la padrona ovunque.', persona: `Sei ${other}, un animale fedele.`, look: 'ha il pelo arruffato', carries: [], wears: [], routine: routine('fa la guardia'), family: [{ name: she, bond: 'animale', kind: 'pet' }], lines: ANIMAL_LINES }
        : { kind, name: other, gender: 'male', age: 'adulto', job: 'contadino', story: 'Lavora la terra dietro la casa.', persona: `Sei ${other}. Hai sempre una storia da raccontare.`, look: 'ha le mani screpolate', carries: ['zappa'], wears: [], routine: routine('zappa i campi'), family: [{ name: she, bond: 'fratello', kind: 'sibling' }], lines: LOCAL_LINES };
      out.push({ ...(d.land?.settles ? { fits: 'dwelling' } : {}), members: [a, b] });
    }
    return out;
  }

  private physics(c: Concept): PhysicsSpec {
    const npc = c.type === 'npc';
    const item = c.type === 'item';
    const controls = c.controls ?? [];
    // A vehicle (T487): a barge's numbers, a cart's; the draught shallow, it floats on every water.
    const ride = c.vehicle && c.vehicle !== 'none' ? { vehicle_speed: c.vehicle === 'rail' ? 4 : c.vehicle === 'land' ? 3 : 2.5, vehicle_accel: 1, vehicle_turn: 0.7, ...(c.vehicle === 'water' ? { draught: 'shallow' } : {}) } : {};
    // A careful physicist (T551): what the wind rolls (a tumbleweed) is light, pushed, and drifts.
    const rolls = c.type === 'object' && !(c.vehicle && c.vehicle !== 'none') && (saysDrift(c.name) || saysDrift(c.description));
    // Solid someone too (T807), as the real models said of 61 people out of 63, asked or not: the Forge knows better (`stopsWalkers`).
    return { solid: !item && !rolls, pushable: rolls, mass: npc ? 70 : item ? 0.5 : rolls ? 0.4 : 40, friction: rolls ? 0.3 : 0.6, radius: npc ? 0.35 : item ? 0.25 : rolls ? 0.32 : 0.45, speed: npc ? 1.1 : 0, weight: item ? 1 : 0, stackable: item && EDIBLE.includes(words(c.name ?? '')[0] ?? ''), max_stack: 10, equippable: item && !controls.some((x) => x.action === 'use'), ...ride, ...(rolls ? { drift: 0.8 } : {}) };
  }

  private code(c: Concept): string {
    const name = (c.name ?? 'Cosa').replace(/"/g, '');
    const lore = (c.lore ?? '').replace(/"/g, '');
    const controls = c.controls ?? [];
    if (c.type === 'item') {
      if (controls.some((x) => x.action === 'use'))
        return `-- ${name}: generato offline.\nlocal M = {}\n\nfunction M.on_use(user, item)\n  inventory.remove(user, item, 1)\n  return "Hai consumato: ${name}."\nend\n\nreturn M\n`;
      return `-- ${name}: generato offline.\nlocal M = {}\n\nfunction M.on_action(user, target, item)\n  if not target then return "Non c'è niente davanti a te." end\n  if world.has_tag(target, "tagliabile") then\n    world.break_entity(target)\n    return "Fatto."\n  end\n  return "Non funziona su questo."\nend\n\nreturn M\n`;
    }
    if (c.type === 'object') return `-- ${name}: generato offline.\nlocal M = {}\n\nfunction M.on_act(id, user, action)\n  return "${name}. ${lore}"\nend\n\nfunction M.on_interact(id)\n  return "${name}."\nend\n\nreturn M\n`;
    return `-- ${name}: generato offline. Il dialogo è simulato dal Narratore (persona).\nlocal M = {}\n\nfunction M.on_spawn(id)\nend\n\nreturn M\n`;
  }

  private reply(npc: Partial<NpcContext> | undefined, text: string): unknown {
    const t = text.toLowerCase();
    const name = npc?.name ?? 'Villico';
    const histLen = npc?.history?.length ?? 0;
    const persona = npc?.persona ?? '';
    const rng = new Rng(hashStr(`${name}|${histLen}|${text}`));
    if (persona.includes('gatto')) return { say: rng.pick(CAT), action: rng.chance(0.3) ? 'follow' : 'none', mood: 'felino' };
    if (/segui|vieni|accompagn/.test(t)) return { say: 'Va bene, ti seguo. Tanto si torna sempre qui.', action: 'follow', mood: 'curioso' };
    if (/ferm|aspett|resta/.test(t)) return { say: 'Resto qui. Il mondo verrà da me.', action: 'stay', mood: 'calmo' };
    if (/vai|lascia|addio/.test(t)) return { say: 'Torno ai miei giri.', action: 'wander', mood: 'tranquillo' };
    if (/dammi|hai qualcosa|regal|scambi/.test(t) && npc?.carrying?.length) return { say: `Tieni, prendi questo: ${npc.carrying[0]}.`, action: 'give', item: npc.carrying[0], mood: 'generoso' };
    // Feelings, promises, requests: what an individual will remember.
    if (/sposami|ti amo|vuoi essere mia|vuoi essere mio/.test(t)) return { say: 'Sì… sì, lo voglio.', action: 'stay', mood: 'felice', memory: 'il viandante mi ha chiesto di sposarlo, e ho detto sì', weight: 3, bond: 'moglie', bond_kind: 'spouse' };
    if (/prometto|giuro/.test(t)) return { say: 'Lo terrò a mente. Non deludermi.', action: 'none', mood: 'speranzoso', memory: `il viandante ha promesso: ${text.slice(0, 80)}`, weight: 3 };
    if (/aiut|posso fare|serve qualcosa|richiesta/.test(t) && npc?.secrets?.includes('richiesta per il viandante')) return { say: 'Sì. Ho bisogno di te. Ti spiego tutto.', action: 'quest', mood: 'sollevato', memory: 'ho affidato una richiesta al viandante', weight: 2 };
    if (npc?.memories && /ricord|ti ricordi/.test(t)) return { say: `Mi ricordo, eccome: ${npc.memories.split('\n').pop()?.replace(/^- \([^)]*\) /, '') ?? ''}`, action: 'none', mood: npc.mood };
    const acque = Array.isArray(npc?.facts?.acque) ? (npc.facts.acque as string[]) : [];
    const dintorni = Array.isArray(npc?.facts?.dintorni) ? (npc.facts.dintorni as string[]) : [];
    const askWater = /\b(fium[ei]|sorgent[ei]|lago|laghi|salin[ae]|acqu[ae]|torrente|rio|arroyo|letto|dintorni|dove siamo|qui intorno)\b/i.test(t);
    const localWater = acque[0] ?? (askWater ? dintorni.find((d) => /\b(fiume|lago)\b/i.test(d)) : undefined);
    if (localWater && (askWater || histLen === 0)) {
      const m = /«([^»]+)»/.exec(localWater);
      if (m) {
        const w = m[1];
        if (/sorgente del fiume/.test(localWater)) return { say: `Qui nasce la sorgente del fiume ${w}: l’acqua è limpida fin dal primo passo.`, action: 'none', mood: npc?.mood ?? 'calmo' };
        if (/lago salato/.test(localWater)) return { say: `Qui vicino si stende il lago salato ${w}: il sole lascia la crosta bianca sulle rive.`, action: 'none', mood: npc?.mood ?? 'calmo' };
        if (/lago/.test(localWater)) return { say: `Qui si stende il lago ${w}: al mattino l’acqua è ferma come uno specchio.`, action: 'none', mood: npc?.mood ?? 'calmo' };
        if (/letto asciutto/.test(localWater)) return { say: `Qui scorre il fiume ${w}, ma più a valle si secca in un letto asciutto.`, action: 'none', mood: npc?.mood ?? 'calmo' };
        const src = /la sorgente è verso ([^)]+)/.exec(localWater);
        return { say: `Qui scorre il fiume ${w}${src ? `; la sorgente sta verso ${src[1]}` : ''}. Chi vive qui ci passa ogni giorno.`, action: 'none', mood: npc?.mood ?? 'calmo' };
      }
    }
    const mention = /\b(?:un|una|uno|del|della|dello)\s+([a-zàèéìòù]{4,})/i.exec(text);
    return { say: VILLAGER[(histLen + rng.int(3)) % VILLAGER.length], action: 'none', mood: npc?.mood ?? 'calmo', mentioned: mention ? [mention[1]] : [] };
  }

  private sign(facts: Record<string, unknown>, name: string): string {
    const near = ((facts.dintorni as string[] | undefined) ?? []).filter((d) => d.startsWith('«')).slice(0, 2);
    const rng = new Rng(hashStr(`${name}|${near.join()}`));
    if (near.length) return near.map((d) => `⟶ ${d.replace(/, a \d+ luoghi da qui|, appena oltre/, '')}`).join('   ');
    return rng.pick(['⟶ Valmora', '«Attenti ai briganti del bosco.» — la guardia', '⟵ Mulino   ⟶ Lago']);
  }
}
