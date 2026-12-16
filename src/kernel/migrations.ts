// The migrations of the universes (T302, ADR-0152): the one place where a universe of a contract `X.Y` is ported to the next.
// The author decided (D36) that a universe no longer compatible is neither thrown away nor migrated by default: it is labelled with the
// range of the kernels it runs on (`kernels`, version.ts) and left standing with the fault `universe:kernel`. When a contract changes and
// a migration is worth writing, it goes in MIGRATIONS: a pure function from the files of `from` to the files of `to`, with its test.
// The first is 0.1 → 0.2 (T307a, ADR-0153, ADR-0155): the internal language of the world's simulation; then 0.2 → 0.3 (T307b,
// ADR-0158): the internal language of society, work and the Council; then 0.3 → 0.4 (T308a, ADR-0159): the fields and the paths of the
// universe's files; then 0.4 → 0.5 (T308b, ADR-0163): the wire and Lua, the components and their fields, the API, the bus's events;
// then 0.5 → 0.6 (T342, ADR-0175): the symbols of the MarkovJunior programs, a digit alone written `#` and the digit; then 0.6 → 0.7
// (T310b, ADR-0190): the values the Council's schemas still listed in Italian (where a thing stands in a plan, the type of an
// environment, the ways of a mind, the places of the things, the roles of the stamps, the bonuses) and the kind of every bond as an id;
// then 0.7 → 0.8 (T370, ADR-0206): the lot of 2 × 2 places of the Gargantuan structures, a contract of the ground and of the plans that
// changes no file (a plan of before has no block, and stays as it is); then 0.8 → 0.9 (T405, ADR-0209): the structures that grow by rules
// at 16 voxels a tile, which the entries of before do not take (they say the 20 they were sculpted at); … then 0.12 → 0.13 (T620,
// ADR-0310): the setting of the world, said in universe.json; then 0.13 → 0.14 (T718, ADR-0377): the Medium structure from the metre, which
// the entries of before do not take (they say the 20 they were sculpted at).
// The universe's places live apart (`maps/`, a chunk store): a migration says how a place's plan is ported too (`migratePlan`), and the
// kernel ports every plan it reads (`migratePlanRecord`). The kernel runs the chain at boot (`Kernel.boot`), before the files are read; the
// pages, the multiplayer worlds and the tools run it before they take the seed (`prepareUniverse`, universes.ts), so the seed's new files
// reach a universe in the same load. A ported universe says it in `kernels.from`.

import type { ChunkPlan } from './agents/cartography';
import { COMPONENT_FIELDS, INTERNAL_NAMES, internalAgent, internalCardId, internalCardsIn, internalCoefficients, internalComponent, internalComponentField, internalComponentName, internalEvent, internalFields, internalGraph, internalJobProgram, internalManifest, internalManifest0_5, internalModelId, internalModelId0_3, internalModelInfo, internalModuleId, internalName, internalPath, internalPeople, internalPlots, internalSculptors, internalSoloIn, internalSoundPurpose, internalStoreKey, internalVenture, type FieldShapeId } from './internalNames';
import { STORE_DIR } from './store';
import { ShortfallLog, SHORTFALLS_FILE, type ShortfallNote } from './shortfalls';
import { relationKind } from './npc/model';
import { hashDigits } from '../mj/symbols';
import { holdsSymbols, PATTERN_TEXTS, rewriteMjxSource, UNION_SIGNS } from '../mj/source';
import { portProgram, programFor0_11, type PortNote } from '../mj/port';
import { rootVptOf } from '../mj/model';
import { hashStr, hex } from './rng';
import type { FileMap } from './types';
import { SWIM_PACE, TERRAIN_LIMITS, WATER_CODES } from './nature';
import { checkKernelVersion, compareContracts, contractOf, KERNEL_VERSION, parseContract, parseVersion, runsOnThisKernel, showContract, universeKernels, type Contract } from './version';

export interface Migration {
  /** The contract it reads, `X.Y`. */
  from: string;
  /** The contract it writes, the next one, `X.Y`. */
  to: string;
  /** What it changes, in words for the master and the commit. */
  descrizione: string;
  /** The universe's files of `from` → those of `to`. Pure: the same files give the same files; universe.json's kernels are the kernel's. */
  migrate(files: FileMap): FileMap;
  /**
   * A place's plan of `from` → of `to`. The plans are read one at a time, when a place is loaded, and a plan does not say its contract:
   * so this must be idempotent (a plan already of `to` stays as it is), and it runs on every plan read.
   */
  migratePlan?(plan: ChunkPlan): ChunkPlan;
}

/** The migrations from one contract to the next, in order (their functions are below). */
export const MIGRATIONS: readonly Migration[] = [
  {
    from: '0.1',
    to: '0.2',
    descrizione:
      'la lingua interna della simulazione (T307a): classi, taglie, effetti e i loro campi, categorie, forme degli oggetti, id dei terreni, ambienti e timbri del seme, azioni dei programmi, rune in latino ed elementi, pannelli, passi dei casi',
    migrate: (files) => migrate0_2(files),
    migratePlan: (plan) => plan0_2(plan),
  },
  {
    from: '0.2',
    to: '0.3',
    descrizione:
      'la lingua interna della società e del Concilio (T307b): momenti, «dove», attività, specie e genere, mestieri e i loro programmi, comportamenti ed esiti del lavoro, id dei moduli del seme (sys.work, job.*, obj.*), imprese, trame e missioni, suoni (usi, effetti, programmi del seme), parti dei modelli, agenti e i loro prompt, classi dello Scultore, coefficienti, carte e grafo, modalità della partita, esiti delle mancanze',
    migrate: (files) => migrate0_3(files),
    migratePlan: (plan) => plan0_3(plan),
  },
  {
    from: '0.3',
    to: '0.4',
    descrizione:
      'la lingua interna dei file dell’universo (T308a): i nomi di campo di ogni file (universe.json, manifest, persone, trame, bibbia, atlante, regole, stato, viandanti, imprese, carte, consumi, mancanze, piani, indice dei modelli), i timbri delle carte, il viandante della partita singola (io → me), i percorsi del mondo (world/players/, world/state.json, world/ventures.json, world/stores/…) e l’attributo suolo dei programmi',
    migrate: (files) => migrate0_4(files),
    migratePlan: (plan) => plan0_4(plan),
  },
  {
    from: '0.4',
    to: '0.5',
    descrizione:
      'la lingua interna del filo e di Lua (T308b): i componenti che Lua vede e i loro campi (luce → light, stati → states, mestiere → job, raggio → radius, fino → expires…), nei manifest, nei casi, nei pannelli, negli stati dei viandanti e nel Lua dei moduli del Concilio; l’API (world.impresa → world.venture, world.impresa_porta → world.venture_bring), l’evento morte → death, le chiavi del deposito di sys.work (deposito: → deposit:)',
    migrate: (files) => migrate0_5(files),
  },
  {
    from: '0.5',
    to: '0.6',
    descrizione:
      'i simboli dei programmi MarkovJunior (T342): una cifra da sola non è più un simbolo, si scrive # e la cifra (3 → #3) nei values, nei pattern (attributi, figli <in> e <out>, file di regole, tessere e campioni), nelle unioni, nei colori e nei simboli dei nodi; un’unione "#" prende un segno libero; la tinta dei modelli in models/index.json',
    migrate: (files) => migrate0_6(files),
  },
  {
    from: '0.6',
    to: '0.7',
    descrizione:
      'i valori che gli schemi del Concilio elencavano ancora in italiano (T310b): dove sta una cosa in un piano (dentro → inside, fuori → outside, ovunque → anywhere), il tipo di un ambiente (esterno → outdoor, interno → indoor, misto → mixed), i modi della mente (vaga → wander, segui → follow, resta → stay) nei manifest, nei casi e nel Lua del Concilio, i posti delle cose (testa → head, corpo → torso…) e ciò che uno slot accetta, i bonus (difesa → defense…) anche in items.bonus del Lua, i ruoli dei timbri (muro → wall…) nei programmi degli ambienti, i comandi degli strumenti (usa → use); il tipo di ogni legame come id (kind) in world/people.json',
    migrate: (files) => migrate0_7(files),
    migratePlan: (plan) => plan0_7(plan),
  },
  {
    from: '0.7',
    to: '0.8',
    descrizione:
      'il lotto di 2 × 2 luoghi delle strutture gargantuesche (T370): una gargantuesca nuova è 25 × 25 caselle (500 voxel di lato) e sta nel mezzo di quattro luoghi, che i loro piani segnano (block) e lo stato ricorda (blocks); una gargantuesca di prima dice in models/index.json la sua densità (vpt 20) e resta di 10 × 10 caselle, nel lotto del suo luogo',
    migrate: (files) => migrate0_8(files),
  },
  {
    from: '0.8',
    to: '0.9',
    descrizione:
      'le strutture che crescono a regole a 16 voxel per casella (T405): una voce nuova è più grande di un quarto in caselle con gli stessi voxel (porte e piani di 1,25 viandanti); una voce di prima dice in models/index.json la densità a cui è stata scolpita (vpt 20) e resta com’era, una gargantuesca di prima anche la sua scatola nel programma (size), sul lotto che ha',
    migrate: (files) => migrate0_9(files),
  },
  {
    from: '0.9',
    to: '0.10',
    descrizione:
      'l’acqua si nuota (T437): i codici dell’acqua di ogni universo, w (fiumi, laghi, stagni, fossati) e o (il mare), dicono come li attraversa un corpo (cross: swim), quanto è profonda la loro acqua (depth: shallow, deep) e il passo a nuoto (speed 0.4, se non era già un passo da nuoto); restano solidi per chi cammina, e i luoghi pianificati restano come sono',
    migrate: (files) => migrate0_10(files),
  },
  {
    from: '0.10',
    to: '0.11',
    descrizione:
      'la semantica di MarkovJunior di mxgmn (T533): ogni programma gira come nell’originale, col suo caso (System.Random) e l’ordine delle sue corrispondenze, e ogni modello cambia aspetto (lo stesso concetto, un’altra istanza); i programmi di prima riscritti perché tengano il loro senso: le sequence annidate aperte, i nodi dopo una map portati dentro di lei, le regole che non cambiano niente tolte e quelle che possono scrivere ciò che c’è ristrette a ciò che cambiano, i pesi p delle regole di una one scritti come copie, p="0" di una prl tolto, i passi che il nostro motore faceva (convolution, path), d="2" tolto; nei modelli, negli strati degli ambienti e negli automi a regole; il rilievo collinare resta quello di prima. Ciò che va riscritto a mano (i cicli di un markov con dentro una sequence) va nelle mancanze',
    migrate: (files) => migrate0_11(files),
  },
  {
    from: '0.11',
    to: '0.12',
    descrizione:
      'i semi delle istanze mescolati (T570): il gioco dà ancora alle istanze di un modello i semi 1…N, ma ogni programma gira col suo seme mescolato da un hash (instanceSeed), perché semi consecutivi tirano numeri simili e un modello cambiava poco da un’istanza all’altra; ogni modello cambia aspetto (lo stesso concetto, un’altra istanza), i file dell’universo e i piani restano come sono',
    migrate: (files) => migrate0_12(files),
  },
  {
    from: '0.12',
    to: '0.13',
    descrizione:
      'l’ambientazione del mondo detta (T620): universe.json dice di quale set strutturale sono i suoi complessi (setting: aurora, neapolis, steampunk) e il kernel la legge prima del testo del tema; la migrazione la scrive una volta dal nome dell’universo, se è un’ambientazione, o dal titolo del suo tema, quello inglese del seme o quello italiano di prima (Le Città del Vapore → steampunk); i complessi restano accesi o spenti come erano, il resto non cambia',
    migrate: (files) => migrate0_13(files),
  },
  {
    from: '0.13',
    to: '0.14',
    descrizione:
      'la Media dal metro (T718): una struttura Media nuova è il monolocale di 4 × 4 × 4 caselle a 16 voxel per casella, un piano e il tetto, e i lotti fino a 6 × 6 dei luoghi nuovi la reggono (la casa comune dei lotti piccoli è la Media, con un id suo); una voce Media (o più piccola) di prima dice in models/index.json la densità a cui è stata scolpita (vpt 20) e resta di 2,5 caselle com’era, i luoghi di prima tengono i lotti e le case che avevano finché la libreria non ha la casa comune Media',
    migrate: (files) => migrate0_14(files),
  },
];

/** The chain from the contract `from` to `to`, one step at a time; undefined when a step is missing (or `to` is not after `from`). */
export function migrationPath(from: Contract, to: Contract, list: readonly Migration[] = MIGRATIONS): Migration[] | undefined {
  if (compareContracts(from, to) >= 0) return undefined;
  const chain: Migration[] = [];
  let at = from;
  while (compareContracts(at, to) < 0) {
    const step = list.find((m) => {
      const a = parseContract(m.from);
      const b = parseContract(m.to);
      return !!a && !!b && compareContracts(a, at) === 0 && compareContracts(b, at) > 0 && compareContracts(b, to) <= 0;
    });
    if (!step) return undefined;
    chain.push(step);
    at = parseContract(step.to)!;
  }
  return chain;
}

export interface MigrationResult {
  files: FileMap;
  /** The migrations applied, «0.1→0.2: …»; empty when the universe stays as it is. */
  applied: string[];
}

/**
 * A universe's files for the kernel `kernelVersion` (`day`: the day of the shortfalls the step 0.10 → 0.11 notes, T533): the same files when it runs on it already, when it cannot be read, when it is of a
 * contract after this kernel's, or when a step of the chain is missing; ported by the chain otherwise, with `kernel` and
 * `kernels.from` of this kernel (a ported universe was born again with this contract).
 */
export function migrateUniverse(files: FileMap, kernelVersion: string = KERNEL_VERSION, list: readonly Migration[] = MIGRATIONS, day: string = new Date().toISOString().slice(0, 10)): MigrationResult {
  const same = { files, applied: [] };
  const kernel = parseVersion(kernelVersion);
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(files['universe.json'] ?? '');
  } catch {
    return same;
  }
  if (!kernel || !parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return same;
  if (checkKernelVersion(parsed.kernel, kernelVersion, parsed.kernels).ok) return same;
  const read = universeKernels(parsed).kernels;
  if (!read) return same;
  const chain = migrationPath(read.last, contractOf(kernel), list);
  if (!chain) return same;
  let out = files;
  // What the step 0.10 → 0.11 leaves to be rewritten by hand (T533): read on the programs it ports, noted among the shortfalls of the day.
  let left: Array<Omit<ShortfallNote, 'who'>> = [];
  for (const m of chain) {
    if (m.from === '0.10') left = portShortfalls(out);
    out = m.migrate(out);
  }
  if (left.length) {
    const log = new ShortfallLog();
    log.load(out[SHORTFALLS_FILE]);
    for (const n of left) log.note({ ...n, who: 'comune' }, day);
    out = { ...out, [SHORTFALLS_FILE]: log.toJson() };
  }
  let config: Record<string, unknown>;
  try {
    config = JSON.parse(out['universe.json'] ?? '');
  } catch {
    return same;
  }
  const ported = { ...config, kernel: kernelVersion, kernels: { from: showContract(contractOf(kernel)) } };
  return { files: { ...out, 'universe.json': JSON.stringify(ported, null, 2) + '\n' }, applied: chain.map((m) => `${m.from}→${m.to}: ${m.descrizione}`) };
}

/**
 * A universe's files (all of them, or the few a page needs, with universe.json among them) as this kernel reads them: ported in memory
 * when they are of an older contract, nothing written (T308a). What reads a universe on the disk without opening it (the site's routes,
 * the tools) reads these: a universe not opened since its contract changed has the paths and the fields of before.
 */
export function portedFiles(files: FileMap): FileMap {
  return migrateUniverse(files).files;
}

/** The paths a page reads of a universe, with where they were before the contract 0.4 (T308a): those of 0.3 are ported by `portedFiles`. */
export function pathsBefore(paths: readonly string[]): string[] {
  const before = INTERNAL_NAMES.find((d) => d.id === 'percorsi')?.names ?? {};
  const back = (p: string): string | undefined => {
    if (p === 'world/players/me.json') return 'world/giocatori/io.json';
    for (const [it, en] of Object.entries(before)) if (en.startsWith('world/') && (en.endsWith('/') ? p.startsWith(en) : p === en)) return it + p.slice(en.length);
    return undefined;
  };
  return [...new Set(paths.flatMap((p) => [p, back(p) ?? p]))];
}

/**
 * Whether the text of a universe.json opens on this kernel once ported (T317, ADR-0156): it runs here, or the migrations bring it here.
 * Only one for which this is false is read-only; one that is not readable is left to the fault of the configuration.
 */
export function opensOnThisKernel(src: string | undefined, list: readonly Migration[] = MIGRATIONS): boolean {
  if (runsOnThisKernel(src)) return true;
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(src ?? '');
  } catch {
    return true;
  }
  const kernel = parseVersion(KERNEL_VERSION);
  const read = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? universeKernels(parsed).kernels : undefined;
  return !!(kernel && read && migrationPath(read.last, contractOf(kernel), list));
}

/**
 * A plan read from the chunk store, ported by every migration that ports plans (all idempotent: a plan does not say its contract). The
 * kernel calls it on every plan it reads; what is not a plan comes back as it is.
 */
export function migratePlanRecord<T extends { plan?: ChunkPlan }>(record: T, list: readonly Migration[] = MIGRATIONS): T {
  if (!record || typeof record !== 'object' || !record.plan || typeof record.plan !== 'object') return record;
  let plan = record.plan;
  for (const m of list) if (m.migratePlan) plan = m.migratePlan(plan);
  return plan === record.plan ? record : { ...record, plan };
}

// --- 0.1 → 0.2 (T307a, ADR-0153, ADR-0155): the internal language of the world's simulation ------------------------------------------
// Classes, sizes, effects and their fields, categories, the common shapes of the items, the terrains' ids, the seed's environments, the
// stamps, the actions of the programs, the magic runes' tokens (Latin) and their elements, the elements of the panels, the steps of the
// cases: everything the table of internalNames.ts says for the step T307a, wherever a universe of 0.1 has it.
// What the Council wrote and only its own module reads (the ids of its actions, environments, items, models) stays as it is. The Lua of
// the Council's modules is ported only where the kernel reads a value (a category compared, an effect handed to core.effects); the
// player's modules and the seed's are not touched: the seed brings its own, and what the player wrote is theirs (rule 3).

const SEED = 'seed.json';
const hashOf = (s: string) => hex(hashStr(s));
const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const namesOf = (domain: string): Readonly<Record<string, string>> => INTERNAL_NAMES.find((d) => d.id === domain)?.names ?? {};
const has = (domain: string, v: unknown): v is string => typeof v === 'string' && Object.hasOwn(namesOf(domain), v);
const word = (domain: string, v: unknown): unknown => (typeof v === 'string' ? internalName(domain, v) : v);

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** The JSON of a file changed by `fn` and written back with the indentation it had; the same text when nothing changes or it is not JSON. */
function rewriteJson(text: string, fn: (v: unknown) => unknown): string {
  const before = parseJson(text);
  if (before === undefined) return text;
  const after = fn(parseJson(text));
  if (JSON.stringify(after) === JSON.stringify(before)) return text;
  const indent = /^[[{]\r?\n( +)/.exec(text)?.[1].length ?? 2;
  return JSON.stringify(after, null, indent) + (text.endsWith('\n') ? '\n' : '');
}

/** An object's keys renamed, in their order; a key whose new name is there already gives way to it. */
function renameKeys(o: Record<string, unknown>, fn: (k: string) => string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) {
    const key = fn(k);
    if (key !== k && Object.hasOwn(o, key)) continue;
    out[key] = v;
  }
  return out;
}

/** A magic rune's token in Latin (`fuoco` → `ignis`); any other token as it is. */
const runeToken = (t: string): string => internalName('rune', t);
/** A formula of tokens (`terra fuoco`) in Latin (`terra ignis`). */
const formula = (f: string): string => f.split(/(\s+)/).map((t) => (/\s/.test(t) ? t : runeToken(t))).join('');

/** The stamps of an environment's program with their shapes internal, at any depth. */
function stampsOf(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(stampsOf);
  if (!isRecord(node)) return node;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node)) out[k] = stampsOf(v);
  if (out.type === 'stamp' && typeof out.shape === 'string') out.shape = internalName('timbri', out.shape);
  return out;
}

/** Every `rune:<token>` of the seven runes at any depth (items in bags, chests, slots, on furniture) in Latin; a hand's tokens too. */
function runesOf(v: unknown): unknown {
  if (typeof v === 'string') {
    const m = /^rune:(.+)$/.exec(v);
    return m && has('rune', m[1]) ? `rune:${runeToken(m[1])}` : v;
  }
  if (Array.isArray(v)) return v.map(runesOf);
  if (!isRecord(v)) return v;
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v)) out[k] = runesOf(x);
  if (isRecord(out.hand) && Array.isArray(out.hand.tokens)) out.hand = { ...out.hand, tokens: out.hand.tokens.map((t) => (typeof t === 'string' ? runeToken(t) : t)) };
  return out;
}

/** A manifest of 0.1 in 0.2: the values (internalManifest), the runes and incantations by Latin token, the seed's environments and the stamps, the terrains' ids. */
function manifest0_2(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  const m = internalManifest(raw) as Record<string, unknown>;
  if (isRecord(m.runes)) {
    m.runes = renameKeys(m.runes, runeToken);
    if (typeof m.description === 'string') m.description = formulasInText(m.description);
  }
  if (isRecord(m.spells)) m.spells = renameKeys(m.spells, formula);
  if (isRecord(m.layouts)) m.layouts = renameKeys(Object.fromEntries(Object.entries(m.layouts).map(([id, def]) => [id, isRecord(def) && 'program' in def ? { ...def, program: stampsOf(def.program) } : def])), (id) => internalName('ambienti', id));
  if (isRecord(m.tiles)) {
    const taken = new Set(Object.values(m.tiles).flatMap((t) => (isRecord(t) && typeof t.id === 'string' ? [t.id] : [])));
    m.tiles = Object.fromEntries(
      Object.entries(m.tiles).map(([code, t]) => {
        if (!isRecord(t) || t.id !== undefined || !has('terreni', t.name)) return [code, t];
        const id = internalName('terreni', t.name);
        if (taken.has(id)) return [code, t];
        taken.add(id);
        return [code, { id, ...t }];
      }),
    );
  }
  return m;
}

/** models/index.json: the ids the kernel names (classes' models, common shapes, common houses), classes and sizes, the environments of the sounds. */
function index0_2(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  const out: Record<string, unknown> = {};
  for (const [id, info] of Object.entries(raw)) {
    const to = internalModelId(id);
    if (to !== id && Object.hasOwn(raw, to)) continue;
    let v = internalModelInfo(info);
    if (isRecord(v) && isRecord(v.suono) && Array.isArray(v.suono.ambienti)) v = { ...v, suono: { ...v.suono, ambienti: v.suono.ambienti.map((a) => word('ambienti', a)) } };
    out[to] = v;
  }
  return out;
}

/** world/stato.json: the rare sizes' owners by internal size, the actions done on the forms, the runes carried and stored. */
function state0_2(raw: unknown): unknown {
  const st = runesOf(raw);
  if (!isRecord(st)) return st;
  if (isRecord(st.rari)) st.rari = renameKeys(st.rari, (k) => internalName('taglie', k));
  if (isRecord(st.forme)) st.forme = Object.fromEntries(Object.entries(st.forme).map(([k, d]) => [k, Array.isArray(d) ? d.map((a) => word('azioni-seme', a)) : d]));
  return st;
}

/** A house of a plan or of a venture: its class, size and model internal. */
function house0_2(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  const o = { ...raw };
  if ('classe' in o) o.classe = word('classi', o.classe);
  if ('taglia' in o) o.taglia = word('taglie', o.taglia);
  if (typeof o.modello === 'string') o.modello = internalModelId(o.modello);
  return o;
}

/** world/imprese.json: every venture's house. */
const ventures0_2 = (raw: unknown): unknown => (isRecord(raw) && Array.isArray(raw.imprese) ? { ...raw, imprese: raw.imprese.map(house0_2) } : raw);

/** world/rules.json: the effects a rule names, by their internal type (the other words of the list stay: `forma`, `ricetta: …`). */
const rules0_2 = (raw: unknown): unknown =>
  isRecord(raw) && Array.isArray(raw.regole) ? { ...raw, regole: raw.regole.map((r) => (isRecord(r) && Array.isArray(r.effetti) ? { ...r, effetti: r.effetti.map((e) => word('effetti', e)) } : r)) } : raw;

/** world/atlas.json: the environment of every region of the seed's environments. */
const atlas0_2 = (raw: unknown): unknown =>
  isRecord(raw) && Array.isArray(raw.regioni) ? { ...raw, regioni: raw.regioni.map((r) => (isRecord(r) && 'ambiente' in r ? { ...r, ambiente: word('ambienti', r.ambiente) } : r)) } : raw;

/** world/carte.json: the uses of the models the kernel renamed follow them (`modello:albero` → `modello:tree`). */
function cards0_2(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  const out = { ...raw };
  const rename = (k: string) => (k.startsWith('modello:') ? `modello:${internalModelId(k.slice('modello:'.length))}` : k);
  for (const field of ['utilizzi', 'allaNascita']) if (isRecord(out[field])) out[field] = renameKeys(out[field] as Record<string, unknown>, rename);
  return out;
}

const RUNE_WORDS = Object.keys(namesOf('rune')).join('|');
/** A formula in a text (two runes or more in a row, `terra fuoco fuoco`), and a token in guillemets (`«fuoco»`), in Latin. */
function formulasInText(text: string): string {
  const run = new RegExp(`(?<![\\p{L}])(?:${RUNE_WORDS})(?: (?:${RUNE_WORDS}))+(?![\\p{L}])`, 'gu');
  return text.replace(run, (f) => formula(f)).replace(new RegExp(`«(${RUNE_WORDS})»`, 'g'), (_, t: string) => `«${runeToken(t)}»`);
}

/** The XML of a program: the seed's names of the actions (`<action name="apri">` → `open`), the rest as it is. */
const xml0_2 = (xml: string): string => xml.replace(/(<action\b[^>]*?\bname=")([^"]+)(")/g, (_, a: string, n: string, b: string) => `${a}${internalName('azioni-seme', n)}${b}`);

// The Lua of the Council's modules: a lexer just good enough to replace a string or a key in place and leave everything else as it is
// (comments, long strings, spacing). A token replaced by a token of the same kind keeps the code as valid as it was.

interface LuaToken {
  kind: 'name' | 'string' | 'op' | 'other';
  /** Where it is in the source, and its text; for a quoted string, the value between the quotes. */
  start: number;
  end: number;
  text: string;
  value?: string;
}

function luaTokens(src: string): LuaToken[] {
  const out: LuaToken[] = [];
  let i = 0;
  const longClose = (at: number): number => {
    const m = /^\[(=*)\[/.exec(src.slice(at));
    if (!m) return -1;
    const close = src.indexOf(`]${m[1]}]`, at + m[0].length);
    return close < 0 ? src.length : close + m[1].length + 2;
  };
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (src.startsWith('--', i)) {
      const long = longClose(i + 2);
      if (long >= 0) i = long;
      else {
        const nl = src.indexOf('\n', i);
        i = nl < 0 ? src.length : nl;
      }
      continue;
    }
    if (c === '[' && /^\[=*\[/.test(src.slice(i))) {
      const end = longClose(i);
      out.push({ kind: 'other', start: i, end, text: src.slice(i, end) });
      i = end;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      let value = '';
      let plain = true;
      while (j < src.length && src[j] !== c && src[j] !== '\n') {
        if (src[j] === '\\') {
          plain = false;
          j += 2;
          continue;
        }
        value += src[j++];
      }
      const end = Math.min(src.length, j + 1);
      out.push({ kind: 'string', start: i, end, text: src.slice(i, end), ...(plain ? { value } : {}) });
      i = end;
      continue;
    }
    const name = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i, i + 200));
    if (name) {
      out.push({ kind: 'name', start: i, end: i + name[0].length, text: name[0] });
      i += name[0].length;
      continue;
    }
    const op = /^(==|~=|<=|>=|\.\.\.|\.\.|::|[{}()[\];,.=<>+\-*/%^#&|~:])/.exec(src.slice(i, i + 3));
    if (op) {
      out.push({ kind: 'op', start: i, end: i + op[0].length, text: op[0] });
      i += op[0].length;
      continue;
    }
    const other = /^[0-9][0-9A-Za-z_.]*/.exec(src.slice(i, i + 64))?.[0] ?? c;
    out.push({ kind: 'other', start: i, end: i + other.length, text: other });
    i += other.length;
  }
  return out;
}

/**
 * The Lua of a module of 0.1 in 0.2, where the kernel reads a value: a category compared (`d.category == "cibo"` → `"food"`), an effect
 * built as a table (`{ tipo = "fuoco", raggio = 2 }` → `{ type = "fire", radius = 2 }`). Nothing else changes.
 */
export function luaFor0_2(src: string): string {
  const toks = luaTokens(src);
  const edits: Array<{ start: number; end: number; text: string }> = [];
  const quote = (t: LuaToken, value: string) => `${t.text[0]}${value}${t.text[0]}`;
  const isCategoryAt = (i: number) => toks[i]?.kind === 'name' && toks[i].text === 'category' && toks[i - 1]?.text === '.';
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    // A category compared, on either side of == or ~=.
    if (t.kind === 'string' && t.value !== undefined && has('categorie', t.value)) {
      const before = toks[i - 1]?.text === '==' || toks[i - 1]?.text === '~=' ? isCategoryAt(i - 2) : false;
      let after = false;
      if (toks[i + 1]?.text === '==' || toks[i + 1]?.text === '~=') {
        let j = i + 2;
        while (toks[j]?.kind === 'name' && toks[j + 1]?.text === '.') j += 2;
        after = isCategoryAt(j);
      }
      if (before || after) edits.push({ start: t.start, end: t.end, text: quote(t, internalName('categorie', t.value)) });
    }
    // A table constructor that is an effect: its own `tipo = "<effect>"`.
    if (t.text === '{') {
      const keys: number[] = [];
      let depth = 0;
      let effect: number | undefined;
      for (let j = i + 1; j < toks.length; j++) {
        const x = toks[j];
        if (x.text === '{' || x.text === '(' || x.text === '[') depth++;
        else if (x.text === '}' || x.text === ')' || x.text === ']') {
          if (depth === 0) break;
          depth--;
        } else if (depth === 0 && x.kind === 'name' && toks[j + 1]?.text === '=' && toks[j + 2]?.text !== '=' && (toks[j - 1]?.text === '{' || toks[j - 1]?.text === ',' || toks[j - 1]?.text === ';')) {
          keys.push(j);
          if (x.text === 'tipo' && toks[j + 2]?.kind === 'string' && has('effetti', toks[j + 2].value)) effect = j + 2;
        }
      }
      if (effect !== undefined) {
        for (const k of keys) {
          const to = internalName('campi-effetti', toks[k].text);
          if (to !== toks[k].text) edits.push({ start: toks[k].start, end: toks[k].end, text: to });
        }
        edits.push({ start: toks[effect].start, end: toks[effect].end, text: quote(toks[effect], internalName('effetti', toks[effect].value!)) });
      }
    }
  }
  if (!edits.length) return src;
  let out = '';
  let at = 0;
  for (const e of edits.sort((a, b) => a.start - b.start)) {
    if (e.start < at) continue;
    out += src.slice(at, e.start) + e.text;
    at = e.end;
  }
  return out + src.slice(at);
}

/** The modules of the Council (their manifest says where they come from): only their Lua is ported. */
function councilModules(files: FileMap): Set<string> {
  const out = new Set<string>();
  for (const [p, text] of Object.entries(files)) {
    const m = /^modules\/([^/]+)\/manifest\.json$/.exec(p);
    if (!m) continue;
    const man = parseJson(text);
    if (isRecord(man) && typeof man.origin === 'string' && man.origin && man.origin !== 'esempio') out.add(m[1]);
  }
  return out;
}

function migrate0_2(files: FileMap): FileMap {
  const council = councilModules(files);
  // The models the kernel names by an Italian id take the internal one, when the universe does not have it already.
  const renamed = new Map<string, string>();
  for (const p of Object.keys(files)) {
    const m = /^models\/([^/]+)\.xml$/.exec(p);
    if (!m) continue;
    const to = `models/${internalModelId(m[1])}.xml`;
    if (to !== p && files[to] === undefined) renamed.set(p, to);
  }
  const out: FileMap = {};
  for (const [p, text] of Object.entries(files)) {
    if (p === SEED) continue;
    let next = text;
    if (/^modules\/[^/]+\/manifest\.json$/.test(p)) next = rewriteJson(text, manifest0_2);
    else if (/^modules\/([^/]+)\/.+\.lua$/.test(p) && council.has(/^modules\/([^/]+)\//.exec(p)![1])) next = luaFor0_2(text);
    else if (p === 'models/index.json') next = rewriteJson(text, index0_2);
    else if (/^models\/[^/]+\.xml$/.test(p)) next = xml0_2(text);
    else if (p === 'world/stato.json' || /^world\/giocatori\/[^/]+\.json$/.test(p)) next = rewriteJson(text, p === 'world/stato.json' ? state0_2 : runesOf);
    else if (p === 'world/imprese.json') next = rewriteJson(text, ventures0_2);
    else if (p === 'world/rules.json') next = rewriteJson(text, rules0_2);
    else if (p === 'world/atlas.json') next = rewriteJson(text, atlas0_2);
    else if (p === 'world/carte.json') next = rewriteJson(text, cards0_2);
    else if (p === 'world/canone.md') next = formulasInText(text);
    out[renamed.get(p) ?? p] = next;
  }
  // seed.json says which files were the seed's as they are: one the migration changed or renamed that was the seed's stays the seed's
  // (its hash follows it), so the seed of 0.2 replaces it at the next upgrade; one the universe had changed stays its own.
  if (files[SEED] !== undefined) {
    const base = parseJson(files[SEED]);
    if (isRecord(base)) {
      const next: Record<string, unknown> = {};
      for (const [p, hash] of Object.entries(base)) {
        // A model of the seed the universe no longer has keeps its new name, so that the seed does not bring it back as new.
        const gone = files[p] === undefined && /^models\/([^/]+)\.xml$/.exec(p);
        const to = renamed.get(p) ?? (gone ? `models/${internalModelId(gone[1])}.xml` : p);
        const pristine = files[p] !== undefined && hashOf(files[p]) === hash;
        next[to] = pristine && out[to] !== undefined ? hashOf(out[to]) : hash;
      }
      out[SEED] = JSON.stringify(next, null, 1) + '\n';
    } else out[SEED] = files[SEED];
  }
  return out;
}

/** A plan of 0.1 in 0.2 (idempotent): the seed's environment by its internal id, the structures' sizes, the runes' tokens, the houses. */
function plan0_2(plan: ChunkPlan): ChunkPlan {
  const p = plan as ChunkPlan & Record<string, unknown>;
  const layout = typeof p.layout === 'string' ? internalName('ambienti', p.layout) : p.layout;
  const strutture = Array.isArray(p.strutture) ? p.strutture.map((s) => (isRecord(s) && typeof s.taglia === 'string' ? { ...s, taglia: internalName('taglie', s.taglia) } : s)) : p.strutture;
  const runes = Array.isArray(p.runes) ? p.runes.map((r) => (typeof r === 'string' ? formula(r) : r)) : p.runes;
  const houses = Array.isArray(p.case) ? p.case.map(house0_2) : p.case;
  const next = { ...p, layout, ...(p.strutture !== undefined ? { strutture } : {}), runes, ...(p.case !== undefined ? { case: houses } : {}) } as ChunkPlan;
  return JSON.stringify(next) === JSON.stringify(plan) ? plan : next;
}

// --- 0.2 → 0.3 (T307b, ADR-0153, ADR-0158): the internal language of society, work and the Council ------------------------------------
// The moments, places and activities of the routines, species and gender, the trades and their programs, the behaviours, the seed's
// modules the kernel names (`sys.lavoro` → `sys.work`, `lavoro.*` → `job.*`, `obj.letto` → `obj.bed`…), the ventures, the plots and the
// quests, the sounds (their uses, the effects the game cues, the seed's programs `suono-*` → `sound-*`), the parts of the models, the
// agents (and the files of their prompts, their gerboas in the corona), the Sculptor's classes, the coefficients, the cards and the
// graph, the mode of the game, the outcomes of the shortfalls. As in 0.2, what the Council wrote and only its module reads stays.

/** Every string of a JSON value that is the id of a seed's module the kernel names (`obj.letto`), internal: they are dotted ids, never words. */
function seedModulesOf(v: unknown): unknown {
  if (typeof v === 'string') return has('moduli-seme', v) ? internalModuleId(v) : v;
  if (Array.isArray(v)) return v.map(seedModulesOf);
  if (!isRecord(v)) return v;
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v)) out[k] = k === 'carta' && isRecord(x) && typeof x.autore === 'string' ? { ...x, autore: internalAgent(x.autore) } : seedModulesOf(x);
  return out;
}

/** The component `mestiere` of a thing of a case of the bench, as the kernel writes it in 0.3 (the seed's `sys.work` has two). */
function caseJob(job: Record<string, unknown>): Record<string, unknown> {
  const o: Record<string, unknown> = { ...job };
  if (typeof o.id === 'string') o.id = internalName('mestieri', o.id);
  if (typeof o.fase === 'string') o.fase = internalName('momenti', o.fase);
  if (Array.isArray(o.compiti)) o.compiti = (internalJobProgram({ giornata: { x: o.compiti } }) as { giornata: { x: unknown } }).giornata.x;
  for (const [it, en] of [['casa', 'home'], ['piazza', 'square'], ['lavoro', 'work']] as const)
    if (it in o && !(en in o)) {
      o[en] = o[it];
      delete o[it];
    }
  return o;
}

/** A manifest of 0.2 in 0.3: the seed's module ids it names, the programs of its trades, the jobs of its cases, the gerboa it shows. */
function manifest0_3(raw: unknown): unknown {
  const m = seedModulesOf(raw);
  if (!isRecord(m)) return m;
  if (Array.isArray(m.mestieri)) m.mestieri = m.mestieri.map(internalJobProgram);
  if (Array.isArray(m.casi))
    m.casi = m.casi.map((c) =>
      isRecord(c) && Array.isArray(c.cose)
        ? { ...c, cose: c.cose.map((x) => (isRecord(x) && isRecord(x.componenti) && isRecord(x.componenti.mestiere) ? { ...x, componenti: { ...x.componenti, mestiere: caseJob(x.componenti.mestiere) } } : x)) }
        : c,
    );
  if (isRecord(m.appearance) && typeof m.appearance.model === 'string') m.appearance = { ...m.appearance, model: internalModelId0_3(m.appearance.model) };
  return m;
}

/** models/index.json: the ids of the seed's sound programs and of the gerboas, the purposes of the sounds. */
function index0_3(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  const out: Record<string, unknown> = {};
  for (const [id, info] of Object.entries(raw)) {
    const to = internalModelId0_3(id);
    if (to !== id && Object.hasOwn(raw, to)) continue;
    out[to] = isRecord(info) && isRecord(info.suono) ? seedModulesOf({ ...info, suono: internalSoundPurpose(info.suono) }) : seedModulesOf(info);
  }
  return out;
}

/** universe.json: the Sculptor's classes, the coefficients and the agents by their internal keys; the mode of the game. */
function config0_3(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  const c: Record<string, unknown> = { ...raw };
  if (isRecord(c.ai)) {
    const ai: Record<string, unknown> = { ...c.ai };
    if (isRecord(ai.scultori)) ai.scultori = internalSculptors(ai.scultori);
    if (isRecord(ai.coefficienti)) ai.coefficienti = internalCoefficients(ai.coefficienti);
    if (isRecord(ai.agenti)) ai.agenti = renameKeys(ai.agenti, internalAgent);
    if (isRecord(ai.minimi)) {
      const mi: Record<string, unknown> = { ...ai.minimi };
      if (isRecord(mi.scultori)) mi.scultori = internalSculptors(mi.scultori);
      if (isRecord(mi.coefficienti)) mi.coefficienti = internalCoefficients(mi.coefficienti);
      ai.minimi = mi;
    }
    c.ai = ai;
  }
  if (isRecord(c.partita) && typeof c.partita.modalita === 'string') c.partita = { ...c.partita, modalita: internalName('partita', c.partita.modalita) };
  return c;
}

/** world/carte.json: the ids of the cards (`modello:` → `model:`, `persona:` → `individual:`), and the authors of the places' cards. */
function cards0_3(raw: unknown): unknown {
  const v = seedModulesOf(raw);
  if (!isRecord(v)) return v;
  const out = { ...v };
  for (const field of ['utilizzi', 'allaNascita']) if (isRecord(out[field])) out[field] = renameKeys(out[field] as Record<string, unknown>, internalCardId);
  // The places' cards are stamps themselves (`{ nome, autore, pagante, titolare }`).
  if (isRecord(out.luoghi)) out.luoghi = Object.fromEntries(Object.entries(out.luoghi).map(([k, c]) => [k, isRecord(c) && typeof c.autore === 'string' ? { ...c, autore: internalAgent(c.autore) } : c]));
  return out;
}

/** world/mancanze.json: the outcome and the agent of every entry. */
const shortfalls0_3 = (raw: unknown): unknown =>
  isRecord(raw) && Array.isArray(raw.voci)
    ? { ...raw, voci: raw.voci.map((e) => (isRecord(e) ? { ...e, ...(typeof e.esito === 'string' ? { esito: internalName('partita', e.esito) } : {}), ...(typeof e.agente === 'string' ? { agente: internalAgent(e.agente) } : {}) } : e)) }
    : raw;

/** world/imprese.json: every venture. */
const ventures0_3 = (raw: unknown): unknown => (isRecord(raw) && Array.isArray(raw.imprese) ? { ...raw, imprese: raw.imprese.map(internalVenture) } : raw);

/** The XML of a program: the parts of its letters (`part="gamba"` → `leg`), the rest as it is. */
const xml0_3 = (xml: string): string => xml.replace(/(<color\b[^>]*?\bpart=")([^"]+)(")/g, (_, a: string, n: string, b: string) => `${a}${internalName('parti', n)}${b}`);

/**
 * The Lua of a module of 0.2 in 0.3, where the kernel reads a value: a seed's module named by its id (`"obj.letto"`), an activity given to
 * the component the renderer draws (`ecs.set(id, "attivita", { tipo = "dorme" })` → `"sleep"`). Nothing else changes.
 */
export function luaFor0_3(src: string): string {
  const toks = luaTokens(src);
  const edits: Array<{ start: number; end: number; text: string }> = [];
  const quote = (t: LuaToken, value: string) => `${t.text[0]}${value}${t.text[0]}`;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.kind === 'string' && t.value !== undefined && has('moduli-seme', t.value)) edits.push({ start: t.start, end: t.end, text: quote(t, internalModuleId(t.value)) });
    // `"attivita", { … tipo = "<activity>" … }`: the table right after the component's name.
    if (t.kind === 'string' && t.value === 'attivita' && toks[i + 1]?.text === ',' && toks[i + 2]?.text === '{') {
      let depth = 0;
      for (let j = i + 3; j < toks.length; j++) {
        const x = toks[j];
        if (x.text === '{' || x.text === '(' || x.text === '[') depth++;
        else if (x.text === '}' || x.text === ')' || x.text === ']') {
          if (depth === 0) break;
          depth--;
        } else if (depth === 0 && x.kind === 'name' && x.text === 'tipo' && toks[j + 1]?.text === '=' && toks[j + 2]?.kind === 'string' && has('attivita', toks[j + 2].value))
          edits.push({ start: toks[j + 2].start, end: toks[j + 2].end, text: quote(toks[j + 2], internalName('attivita', toks[j + 2].value!)) });
      }
    }
  }
  if (!edits.length) return src;
  let out = '';
  let at = 0;
  for (const e of edits.sort((a, b) => a.start - b.start)) {
    if (e.start < at) continue;
    out += src.slice(at, e.start) + e.text;
    at = e.end;
  }
  return out + src.slice(at);
}

/** Where a file of 0.2 goes in 0.3: the seed's modules and their stores, the prompts of the agents, the models the kernel names. */
function path0_3(p: string): string {
  const mod = /^modules\/([^/]+)(\/.*)$/.exec(p);
  if (mod && has('moduli-seme', mod[1])) return `modules/${internalModuleId(mod[1])}${mod[2]}`;
  const store = /^world\/magazzino\/([^/]+)\.json$/.exec(p);
  if (store && has('moduli-seme', store[1])) return `world/magazzino/${internalModuleId(store[1])}.json`;
  const prompt = /^prompts\/agents\/([^/]+)\.md$/.exec(p);
  if (prompt && has('agenti', prompt[1])) return `prompts/agents/${internalAgent(prompt[1])}.md`;
  const model = /^models\/([^/]+)\.xml$/.exec(p);
  if (model && internalModelId0_3(model[1]) !== model[1]) return `models/${internalModelId0_3(model[1])}.xml`;
  return p;
}

function migrate0_3(files: FileMap): FileMap {
  const council = councilModules(files);
  const out: FileMap = {};
  for (const [p, text] of Object.entries(files)) {
    if (p === SEED) continue;
    const to = path0_3(p);
    // A universe that has both the old path and the new one keeps the new one.
    if (to !== p && files[to] !== undefined) continue;
    const mod = /^modules\/([^/]+)\//.exec(p)?.[1];
    let next = text;
    if (/^modules\/[^/]+\/manifest\.json$/.test(p)) next = rewriteJson(text, manifest0_3);
    else if (/^modules\/[^/]+\/.+\.lua$/.test(p) && mod && council.has(mod)) next = luaFor0_3(text);
    else if (p === 'models/index.json') next = rewriteJson(text, index0_3);
    else if (/^models\/[^/]+\.xml$/.test(p)) next = xml0_3(text);
    else if (p === 'universe.json') next = rewriteJson(text, config0_3);
    else if (p === 'world/people.json') next = rewriteJson(text, (v) => seedModulesOf(internalPeople(v)));
    else if (p === 'world/plots.json') next = rewriteJson(text, (v) => seedModulesOf(internalPlots(v)));
    else if (p === 'world/imprese.json') next = rewriteJson(text, ventures0_3);
    else if (p === 'world/carte.json') next = rewriteJson(text, cards0_3);
    else if (p === 'world/mancanze.json') next = rewriteJson(text, shortfalls0_3);
    else if (p === 'world/grafo.json') next = rewriteJson(text, internalGraph);
    else if (/\.json$/.test(p)) next = rewriteJson(text, seedModulesOf);
    out[to] = next;
  }
  // seed.json follows, as in 0.2: a file of the seed the migration changed or moved, untouched by the universe, stays the seed's.
  if (files[SEED] !== undefined) {
    const base = parseJson(files[SEED]);
    if (isRecord(base)) {
      const next: Record<string, unknown> = {};
      for (const [p, hash] of Object.entries(base)) {
        const to = path0_3(p);
        const pristine = files[p] !== undefined && hashOf(files[p]) === hash;
        next[to] = pristine && out[to] !== undefined ? hashOf(out[to]) : hash;
      }
      out[SEED] = JSON.stringify(next, null, 1) + '\n';
    } else out[SEED] = files[SEED];
  }
  return out;
}

/** A plan of 0.2 in 0.3 (idempotent): the seed's modules of its things by their internal ids, the agent who signed its card. */
function plan0_3(plan: ChunkPlan): ChunkPlan {
  let p = plan as ChunkPlan & Record<string, unknown>;
  if (isRecord(p.carta) && typeof p.carta.autore === 'string' && internalAgent(p.carta.autore) !== p.carta.autore) p = { ...p, carta: { ...p.carta, autore: internalAgent(p.carta.autore) } } as typeof p;
  if (!Array.isArray(p.objects)) return p;
  let changed = p !== plan;
  const objects = p.objects.map((o) => {
    if (!isRecord(o) || typeof o.module !== 'string' || !has('moduli-seme', o.module)) return o;
    changed = true;
    return { ...o, module: internalModuleId(o.module) };
  });
  return changed ? ({ ...p, objects } as ChunkPlan) : plan;
}

// --- 0.3 → 0.4 (T308a, ADR-0153, ADR-0159): the fields and the files of a universe ------------------------------------------------------
// Every field the table names, file by file and object by object (`internalFields`, the shapes of internalNames.ts), the cards' stamps
// wherever they are (`carta` → `card`), the wanderer of a game alone (`io` → `me`, also the name of their file), and the paths of the
// world (`world/giocatori/` → `world/players/`, `world/stato.json` → `world/state.json`…). The state of before T245a is ported too: its
// important structures are the Huge ones, its wanderer is `me`'s own file. The plans are ported as they are read. The Lua is not touched:
// what it reads of these files comes through the kernel (a job's tasks, a venture's step), which hands it the fields of 0.4.

/** A universe's JSON of 0.3 in 0.4 by its shape, with the stamps and the wanderer alone of 0.4. */
const fields0_4 = (shape: FieldShapeId) => (v: unknown): unknown => internalSoloIn(internalCardsIn(internalFields(shape, v)));

/** The shape of every JSON file of the universe that has one (by its path of 0.3). */
function shape0_4(p: string): FieldShapeId | undefined {
  if (/^modules\/[^/]+\/manifest\.json$/.test(p)) return 'manifest';
  if (/^world\/giocatori\/[^/]+\.json$/.test(p)) return 'wanderer';
  return (
    {
      'universe.json': 'config',
      'models/index.json': 'modelIndex',
      'world/people.json': 'people',
      'world/plots.json': 'plots',
      'world/bible.json': 'bible',
      'world/atlas.json': 'atlas',
      'world/rules.json': 'rules',
      'world/stato.json': 'state',
      'world/imprese.json': 'ventures',
      'world/carte.json': 'cards',
      'world/consumi.json': 'usage',
      'world/mancanze.json': 'shortfalls',
    } as Record<string, FieldShapeId>
  )[p];
}

/** The attribute of the programs that marks the world's ground (`suolo="E"` → `soil="E"`, ADR-0135). */
const xml0_4 = (xml: string): string => xml.replace(/(<[A-Za-z]+\b[^>]*?\s)suolo=(")/g, '$1soil=$2');

/** Where a file of 0.3 goes in 0.4: the world's paths (`world/giocatori/io.json` → `world/players/me.json`). */
const path0_4 = (p: string): string => internalPath(p);

function migrate0_4(files: FileMap): FileMap {
  const out: FileMap = {};
  for (const [p, text] of Object.entries(files)) {
    if (p === SEED) continue;
    const to = path0_4(p);
    // A universe that has both the old path and the new one keeps the new one.
    if (to !== p && files[to] !== undefined) continue;
    const shape = shape0_4(p);
    let next = text;
    if (shape) next = rewriteJson(text, fields0_4(shape));
    else if (/^models\/[^/]+\.xml$/.test(p)) next = xml0_4(text);
    else if (/\.json$/.test(p)) next = rewriteJson(text, (v) => internalSoloIn(internalCardsIn(v)));
    out[to] = next;
  }
  // The state of before T245a: its important structures are the Huge ones, its wanderer is `me`'s own file (if `me` has none).
  const state = parseJson(out['world/state.json'] ?? '');
  if (isRecord(state) && (state.important !== undefined || state.wanderer !== undefined)) {
    const { important, wanderer, ...rest } = state;
    const rares = isRecord(rest.rares) ? { ...rest.rares } : {};
    if (isRecord(important)) rares.huge = { ...important, ...(isRecord(rares.huge) ? rares.huge : {}) };
    if (Object.keys(rares).length) rest.rares = rares;
    if (isRecord(wanderer) && out['world/players/me.json'] === undefined) out['world/players/me.json'] = JSON.stringify(internalFields('wanderer', wanderer), null, 1) + '\n';
    out['world/state.json'] = JSON.stringify(rest, null, 1) + '\n';
  }
  // seed.json follows, as in 0.2 and 0.3: a file of the seed the migration changed or moved, untouched by the universe, stays the seed's.
  if (files[SEED] !== undefined) {
    const base = parseJson(files[SEED]);
    if (isRecord(base)) {
      const next: Record<string, unknown> = {};
      for (const [p, hash] of Object.entries(base)) {
        const to = path0_4(p);
        const pristine = files[p] !== undefined && hashOf(files[p]) === hash;
        next[to] = pristine && out[to] !== undefined ? hashOf(out[to]) : hash;
      }
      out[SEED] = JSON.stringify(next, null, 1) + '\n';
    } else out[SEED] = files[SEED];
  }
  return out;
}

/** A plan of 0.3 in 0.4 (idempotent): its fields (`strutture` → `structures`, `case` → `houses`…), its card and who signed it. */
function plan0_4(plan: ChunkPlan): ChunkPlan {
  const next = fields0_4('plan')(plan) as ChunkPlan;
  return JSON.stringify(next) === JSON.stringify(plan) ? plan : next;
}

// --- 0.4 → 0.5 (T308b, ADR-0153, ADR-0163): the wire and Lua ---------------------------------------------------------------------------
// The components Lua sees and their fields (`luce {raggio}` → `light {radius}`), the API (`world.impresa` → `world.venture`), the bus's
// event (`morte` → `death`). In the files: the components a manifest gives, its panel's fields, its cases; the states a wanderer keeps;
// the keys of the deposits in the store of `sys.work`. In the Lua of the Council's modules, where the kernel reads a name (a component in
// `ecs.*`, a field of one, the API, an event); the player's Lua is theirs (rule 3), the seed brings its own. The protocol changes too,
// but nothing of it is on the disk. The plans have nothing of these.

/** The calls of `ecs` that name a component, and the index of the argument that names it. */
const ECS_NAMED: Readonly<Record<string, number>> = { get: 1, set: 1, first: 0, each: 0 };

/**
 * The Lua of a module of 0.4 in 0.5, where the kernel reads a name: the components named in `ecs.get/set/first/each` (and the keys of
 * `ecs.spawn`'s table), the fields of a component's table where it is built (`ecs.set(u, "luce", { raggio = 3 })`, `ecs.get(u, "luce")
 * or { accesa = false }`) and read on what `ecs.get`/`ecs.each` gave (`local l = ecs.get(u, "luce"); l.accesa`), a state of `stati`
 * built on what `ecs.get` gave (`st.x = { velocita = 1 }`), the API (`world.impresa` → `world.venture`) and the event of death
 * (`bus.emit("morte", { fame = … })` → `"death", { hunger = … }`). A name that is not a component of the table, and a variable that
 * does not come from `ecs`, stay as they are. Nothing else changes.
 */
export function luaFor0_5(src: string): string {
  const toks = luaTokens(src);
  const edits: Array<{ start: number; end: number; text: string }> = [];
  const quote = (t: LuaToken, value: string) => `${t.text[0]}${value}${t.text[0]}`;
  // A component of the table, or one whose name stays and whose fields change (`player {passo}`, `needs {morto}`).
  const isComp = (v: string | undefined): v is string => v !== undefined && (has('componenti', v) || Object.hasOwn(COMPONENT_FIELDS, v));
  const renamed = (t: LuaToken, comp: string) => internalComponentName(comp) !== comp && edits.push({ start: t.start, end: t.end, text: t.kind === 'string' ? quote(t, internalComponentName(comp)) : internalComponentName(comp) });
  const isStates = (comp: string) => internalComponentName(comp) === 'states';
  /** The variables that hold a component, by name: the component's name of 0.4. */
  const bound = new Map<string, string>();
  /** The variables that hold the table of `stati`, whose fields are states. */
  const stateTables = new Set<string>();
  /** The index of the token that closes the group opening at `i` (`(`, `{`, `[`). */
  const close = (i: number): number => {
    let depth = 0;
    for (let j = i; j < toks.length; j++) {
      const x = toks[j].text;
      if (x === '(' || x === '{' || x === '[') depth++;
      else if (x === ')' || x === '}' || x === ']') {
        depth--;
        if (depth === 0) return j;
      }
    }
    return toks.length - 1;
  };
  /** The keys at the top of a table constructor (`{` at `i`), with the index of the token after each `=`. */
  const keysOf = (i: number): Array<{ key: LuaToken; value: number }> => {
    const end = close(i);
    const out: Array<{ key: LuaToken; value: number }> = [];
    let depth = 0;
    for (let j = i + 1; j < end; j++) {
      const x = toks[j];
      if (x.text === '{' || x.text === '(' || x.text === '[') depth++;
      else if (x.text === '}' || x.text === ')' || x.text === ']') depth--;
      else if (depth === 0 && x.kind === 'name' && toks[j + 1]?.text === '=' && toks[j + 2]?.text !== '=' && (toks[j - 1]?.text === '{' || toks[j - 1]?.text === ',' || toks[j - 1]?.text === ';')) out.push({ key: x, value: j + 2 });
    }
    return out;
  };
  /** A component's table (`{` at `i`): its fields; for `stati`, the table of each state. */
  const componentTable = (i: number, comp: string) => {
    for (const { key, value } of keysOf(i)) {
      if (isStates(comp)) {
        if (toks[value]?.text === '{') componentTable(value, 'stati:entry');
        continue;
      }
      const to = internalComponentField(comp === 'stati:entry' ? 'stati' : comp, key.text);
      if (to !== key.text) edits.push({ start: key.start, end: key.end, text: to });
    }
  };
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    // The API: `world.impresa`, `world.impresa_porta`.
    if (t.kind === 'name' && (t.text === 'impresa' || t.text === 'impresa_porta') && (toks[i - 1]?.text === '.' || toks[i - 1]?.text === ':') && toks[i - 2]?.text === 'world') {
      edits.push({ start: t.start, end: t.end, text: internalName('api-lua', `world.${t.text}`).slice('world.'.length) });
      continue;
    }
    // `bus.emit("morte", { fame = …, sete = … })`.
    if (t.kind === 'name' && t.text === 'emit' && toks[i - 1]?.text === '.' && toks[i - 2]?.text === 'bus' && toks[i + 1]?.text === '(' && toks[i + 2]?.kind === 'string' && toks[i + 2].value === 'morte') {
      const name = toks[i + 2];
      edits.push({ start: name.start, end: name.end, text: quote(name, internalEvent('morte')) });
      if (toks[i + 3]?.text === ',' && toks[i + 4]?.text === '{')
        for (const { key } of keysOf(i + 4)) if (key.text === 'fame' || key.text === 'sete') edits.push({ start: key.start, end: key.end, text: internalName('campi-componenti', key.text) });
      continue;
    }
    if (!(t.kind === 'name' && t.text === 'ecs' && toks[i - 1]?.text !== '.' && toks[i + 1]?.text === '.' && toks[i + 2]?.kind === 'name' && toks[i + 3]?.text === '(')) continue;
    const call = toks[i + 2].text;
    const open = i + 3;
    const end = close(open);
    // `ecs.spawn({ luce = { … }, … })`: the keys are components.
    if (call === 'spawn' && toks[open + 1]?.text === '{') {
      for (const { key, value } of keysOf(open + 1)) {
        if (!isComp(key.text)) continue;
        renamed(key, key.text);
        if (toks[value]?.text === '{') componentTable(value, key.text);
      }
      continue;
    }
    if (!Object.hasOwn(ECS_NAMED, call)) continue;
    // The argument that names the component(s): the first, or the one after the first comma at the top.
    let arg = open + 1;
    if (ECS_NAMED[call] === 1) {
      let depth = 0;
      for (let j = open + 1; j < end; j++) {
        const x = toks[j].text;
        if (x === '(' || x === '{' || x === '[') depth++;
        else if (x === ')' || x === '}' || x === ']') depth--;
        else if (depth === 0 && x === ',') {
          arg = j + 1;
          break;
        }
      }
      if (arg === open + 1) continue;
    }
    const nameTok = toks[arg];
    if (nameTok?.kind !== 'string' || nameTok.value === undefined) continue;
    if (call === 'each') {
      // `ecs.each("effimero, pos", function(id, e, p) … end)`: every name of the list, and the parameters that get them.
      const names = nameTok.value.split(/[\s,]+/).filter(Boolean);
      const ported = nameTok.value.replace(/[A-Za-z_][A-Za-z0-9_]*/g, (n) => internalComponentName(n));
      if (ported !== nameTok.value) edits.push({ start: nameTok.start, end: nameTok.end, text: quote(nameTok, ported) });
      if (toks[arg + 1]?.text === ',' && toks[arg + 2]?.text === 'function' && toks[arg + 3]?.text === '(') {
        const params: string[] = [];
        for (let j = arg + 4; j < toks.length && toks[j].text !== ')'; j++) if (toks[j].kind === 'name') params.push(toks[j].text);
        names.forEach((n, k) => {
          const p = params[k + 1];
          if (p && isComp(n)) {
            if (isStates(n)) stateTables.add(p);
            else bound.set(p, n);
          }
        });
      }
      continue;
    }
    if (!isComp(nameTok.value)) continue;
    const comp = nameTok.value;
    renamed(nameTok, comp);
    // `ecs.set(u, "luce", { … })`: the table is the component's.
    if (call === 'set') {
      if (toks[arg + 1]?.text === ',' && toks[arg + 2]?.text === '{') componentTable(arg + 2, comp);
      continue;
    }
    if (call !== 'get') continue;
    // `ecs.get(u, "struttura").stadio`.
    if (toks[end + 1]?.text === '.' && toks[end + 2]?.kind === 'name') {
      const to = internalComponentField(comp, toks[end + 2].text);
      if (to !== toks[end + 2].text) edits.push({ start: toks[end + 2].start, end: toks[end + 2].end, text: to });
    }
    // `ecs.get(u, "luce") or { accesa = false }`.
    if (toks[end + 1]?.text === 'or' && toks[end + 2]?.text === '{') componentTable(end + 2, comp);
    // `local x = ecs.get(…)`, `x = ecs.get(…)`: the variable holds the component.
    if (toks[i - 1]?.text === '=' && toks[i - 2]?.kind === 'name' && toks[i - 3]?.text !== '.' && toks[i - 3]?.text !== ':') {
      if (isStates(comp)) stateTables.add(toks[i - 2].text);
      else bound.set(toks[i - 2].text, comp);
    }
  }
  for (let i = 0; i < toks.length; i++) {
    const v = toks[i];
    if (v.kind !== 'name' || toks[i - 1]?.text === '.' || toks[i - 1]?.text === ':') continue;
    // The fields read and written on a variable that holds a component.
    const comp = bound.get(v.text);
    if (comp && toks[i + 1]?.text === '.' && toks[i + 2]?.kind === 'name') {
      const f = toks[i + 2];
      const to = internalComponentField(comp, f.text);
      if (to !== f.text) edits.push({ start: f.start, end: f.end, text: to });
    }
    if (!stateTables.has(v.text)) continue;
    // A state built on the table of `stati`: `st.a_bordo = { velocita = … }`, `st[e.name] = { … }`.
    if (toks[i + 1]?.text === '.' && toks[i + 2]?.kind === 'name' && toks[i + 3]?.text === '=' && toks[i + 4]?.text === '{') componentTable(i + 4, 'stati:entry');
    if (toks[i + 1]?.text === '[') {
      const j = close(i + 1);
      if (toks[j + 1]?.text === '=' && toks[j + 2]?.text === '{') componentTable(j + 2, 'stati:entry');
    }
  }
  if (!edits.length) return src;
  let out = '';
  let at = 0;
  for (const e of edits.sort((a, b) => a.start - b.start)) {
    if (e.start < at) continue;
    out += src.slice(at, e.start) + e.text;
    at = e.end;
  }
  return out + src.slice(at);
}

/** The JSON of a wanderer of 0.4 in 0.5: the fields of the states they keep. */
const wanderer0_5 = (raw: unknown): unknown => (isRecord(raw) && isRecord(raw.states) ? { ...raw, states: internalComponent('states', raw.states) } : raw);

/** The store of `sys.work` of 0.4 in 0.5: the deposits of the places under their keys of 0.5 (`deposito:0:1` → `deposit:0:1`). */
function workStore0_5(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    const to = internalStoreKey(k);
    if (to !== k && Object.hasOwn(raw, to)) continue;
    out[to] = v;
  }
  return out;
}

function migrate0_5(files: FileMap): FileMap {
  const council = councilModules(files);
  const out: FileMap = {};
  for (const [p, text] of Object.entries(files)) {
    if (p === SEED) continue;
    const mod = /^modules\/([^/]+)\//.exec(p)?.[1];
    let next = text;
    if (/^modules\/[^/]+\/manifest\.json$/.test(p)) next = rewriteJson(text, internalManifest0_5);
    else if (/^modules\/[^/]+\/.+\.lua$/.test(p) && mod && council.has(mod)) next = luaFor0_5(text);
    else if (/^world\/players\/[^/]+\.json$/.test(p)) next = rewriteJson(text, wanderer0_5);
    else if (p === `${STORE_DIR}sys.work.json`) next = rewriteJson(text, workStore0_5);
    out[p] = next;
  }
  return withSeedFollowing(files, out);
}

/** seed.json follows, as in 0.2-0.6: a file of the seed the migration changed, untouched by the universe, stays the seed's. */
function withSeedFollowing(files: FileMap, out: FileMap): FileMap {
  if (files[SEED] !== undefined) {
    const base = parseJson(files[SEED]);
    if (isRecord(base)) {
      const next: Record<string, unknown> = {};
      for (const [p, hash] of Object.entries(base)) {
        const pristine = files[p] !== undefined && hashOf(files[p]) === hash;
        next[p] = pristine && out[p] !== undefined ? hashOf(out[p]) : hash;
      }
      out[SEED] = JSON.stringify(next, null, 1) + '\n';
    } else out[SEED] = files[SEED];
  }
  return out;
}

// --- 0.5 → 0.6 (T342, ADR-0175): the symbols of the MarkovJunior programs ------------------------------------------------------------
// Up to 0.5 a symbol of a program was one character, a letter or a digit; from 0.6 it is a letter or `#` and a number (`#12`), and a
// digit alone is no symbol (src/mj/symbols.ts). Every program of the universe (`models/*.xml`) and every text file it reads (`models/
// *.txt`: rules, tiles, samples) writes its digits `#` and the digit, only where a symbol stands: values, patterns, unions, colours, the
// symbols of the nodes; never sizes, steps, scales, files, names or numbers. A union that was "#" (a sign, then: now it starts a numbered
// symbol) takes a sign the program does not use. The engine reads `#3` as it read `3`: the same program, voxel for voxel. The tint of a
// model in models/index.json is a symbol too. The handmade cards (handmade.ts) and the cards brought from a universe of before
// (`portedFiles`) pass through the same functions.

/** A pattern's text of 0.5 in 0.6, line by line: a note ("#" at the start, then) stays as it was, the rest writes its digits `#d`. */
function patternLines0_6(s: string, sign?: string): string {
  return s
    .split(/(\r?\n)/)
    .map((line, k) => (k % 2 || /^\s*#/.test(line) ? line : hashDigits(sign ? line.replaceAll('#', sign) : line)))
    .join('');
}

/**
 * A MarkovJunior program of the contract 0.5 in 0.6 (T342): its digits `#` and the digit wherever a symbol stands, a union "#" with a
 * sign of its own. Pure and idempotent: a program of 0.6 stays as it is.
 */
export function programFor0_6(xml: string): string {
  // A union "#" of before: the first sign the program does not use takes its place (in 0.6 "#" starts a numbered symbol).
  let sign: string | undefined;
  if (/<union\b[^>]*\bsymbol\s*=\s*["']#["']/.test(xml)) {
    const used = new Set<string>();
    const note = (value: string) => {
      for (const ch of value) used.add(ch);
      return value;
    };
    rewriteMjxSource(xml, (el, outer, name, value) => (holdsSymbols(el, outer, name) ? note(value) : value), (el, value) => (PATTERN_TEXTS.has(el.name) ? note(value) : value));
    sign = UNION_SIGNS.find((s) => !used.has(s));
  }
  return rewriteMjxSource(
    xml,
    (el, outer, name, value) => (holdsSymbols(el, outer, name) ? hashDigits(sign ? value.replaceAll('#', sign) : value) : value),
    (el, value) => (PATTERN_TEXTS.has(el.name) ? patternLines0_6(value, sign) : value),
  );
}

/** A text file of models/ of 0.5 (a rule's sides, a tile, a sample) in 0.6: its digits `#d`, the notes and the line "->" as they are. */
export const patternFileFor0_6 = (text: string): string => patternLines0_6(text);

/**
 * The steps of MIGRATIONS that carry a program on its own (a handmade card's) to the next contract, by the contract they read. A step
 * not here does not: a card of before it stays of its contract, kept and not offered (ADR-0161), as the cards of 0.4 stayed in 0.5.
 */
// 0.8 → 0.9 (T405) changes the density of the entries, not the programs: a handmade card keeps its own (ADR-0161).
// 0.9 → 0.10 (T437) changes the terrains, not the programs. 0.10 → 0.11 (T533) writes a program of before for the original's semantics.
// 0.13 → 0.14 (T718) changes the density of the entries of the Medium structures, not the programs: a handmade card says the one it was tried at.
const PROGRAM_STEPS: Readonly<Record<string, (xml: string) => string>> = { '0.5': programFor0_6, '0.6': (xml) => xml, '0.7': (xml) => xml, '0.8': (xml) => xml, '0.9': (xml) => xml, '0.10': (xml) => programFor0_11(xml), '0.11': (xml) => xml, '0.12': (xml) => xml, '0.13': (xml) => xml };

/**
 * A program alone, of the contract `contract` (`X.Y`), as this kernel reads it (a handmade card's, T342): ported by every step from there
 * to this kernel's contract, with the contract it is of now, when every step carries programs. Otherwise (a step that does not, a
 * contract this kernel has no way from, one after it, one that is not a contract) it stays as it is.
 */
export function portedProgram(xml: string, contract: string): { xml: string; contract: string } {
  const from = parseContract(contract);
  const to = contractOf(parseVersion(KERNEL_VERSION)!);
  const chain = from && migrationPath(from, to);
  if (!chain || !chain.every((m) => PROGRAM_STEPS[m.from])) return { xml, contract };
  let out = xml;
  for (const m of chain) out = PROGRAM_STEPS[m.from](out);
  return { xml: out, contract: showContract(to) };
}

/** models/index.json of 0.5 in 0.6: the tint of a model is a symbol. */
function index0_6(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  const out: Record<string, unknown> = {};
  for (const [id, info] of Object.entries(raw)) out[id] = isRecord(info) && typeof info.tint === 'string' ? { ...info, tint: hashDigits(info.tint) } : info;
  return out;
}

// --- 0.7 → 0.8 (T370, ADR-0206): the lot of 2 × 2 places of the Gargantuan structures -------------------------------------------------
// A Gargantuan structure is 25 × 25 tiles now, on a lot of four places. One of before was 10 × 10 at 20 voxels a tile and stands on a lot
// of its place: its entry says its density (`vpt: 20`), which keeps it at the scale of D&D (`entryBox`), and its place keeps it there
// (`claimSizes` reads the tiles of the entry it wears). The plans of before have no block, and stay as they are.

/** models/index.json of 0.7 in 0.8: a Gargantuan structure that does not say its density says the one it was sculpted at. */
function index0_8(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  const out: Record<string, unknown> = {};
  for (const [id, info] of Object.entries(raw)) out[id] = isRecord(info) && info.class === 'structure' && info.size === 'gargantuan' && info.vpt === undefined ? { ...info, vpt: 20 } : info;
  return out;
}

function migrate0_8(files: FileMap): FileMap {
  const out: FileMap = {};
  for (const [p, text] of Object.entries(files)) if (p !== SEED) out[p] = p === 'models/index.json' ? rewriteJson(text, index0_8) : text;
  return withSeedFollowing(files, out);
}

// --- 0.8 → 0.9 (T405, ADR-0209): the structures that grow by rules at 16 voxels a tile ---------------------------------------------------
// An entry of a structure that grows by rules (the class `structure` from Large up) that does not say its density is at 16 since 0.9 (`vptOf`):
// the same voxels, a quarter larger in tiles. One of before was sculpted at 20 and stands on lots cut for it: it says it (`vpt: 20`), and
// keeps its box (`entryBox`: the scale of D&D at its density, 100 at Large, 150 at Huge). A Gargantuan one without a density was 500 voxels
// (T370), which the scale of D&D at 20 is not (200): its program says its box (`size`, its cellar under it), as the author's fort does.
// The plans and the blocks are as they were.

/** The sizes of the class `structure` that grow by rules (`growsByRules`): Large, its own, and up. */
const GROWING = new Set([undefined, 'large', 'huge', 'gargantuan']);

/** The root of a program (its first tag, comments skipped) with `size`, if it does not say one. */
function withRootSize(xml: string, size: [number, number, number]): string {
  const bare = xml.replace(/<!--[\s\S]*?-->/g, (c) => ' '.repeat(c.length));
  const m = /<[a-z]+\b[^>]*>/i.exec(bare);
  if (!m || /\ssize="/.test(m[0])) return xml;
  const at = m.index + m[0].length - (m[0].endsWith('/>') ? 2 : 1);
  return `${xml.slice(0, at)} size="${size.join(' ')}"${xml.slice(at)}`;
}

function migrate0_9(files: FileMap): FileMap {
  const out: FileMap = {};
  for (const [p, text] of Object.entries(files)) if (p !== SEED) out[p] = text;
  const raw = files['models/index.json'];
  if (raw === undefined) return withSeedFollowing(files, out);
  const boxed: Record<string, [number, number, number]> = {};
  out['models/index.json'] = rewriteJson(raw, (index) => {
    if (!isRecord(index)) return index;
    const next: Record<string, unknown> = {};
    for (const [id, info] of Object.entries(index)) {
      const size = isRecord(info) && typeof info.size === 'string' ? info.size : undefined;
      if (!isRecord(info) || info.class !== 'structure' || !GROWING.has(size) || info.vpt !== undefined || (info.size !== undefined && typeof info.size !== 'string')) {
        next[id] = info;
        continue;
      }
      next[id] = { ...info, vpt: 20 };
      const cellar = typeof info.cellar === 'number' && Number.isInteger(info.cellar) && info.cellar >= 1 && info.cellar <= 3 ? info.cellar : 0;
      if (size === 'gargantuan') boxed[id] = [500, 500, 160 + cellar * 20];
    }
    return next;
  });
  for (const [id, size] of Object.entries(boxed)) {
    const path = `models/${id}.xml`;
    if (out[path] !== undefined) out[path] = withRootSize(out[path], size);
  }
  const ported = withSeedFollowing(files, out);
  // The index stops following the seed: the seed's entries at 16 would replace the ones of before, whose places were cut at 20. It still
  // receives the seed's new entries (`mergeEntries`), as an index the Sculptor wrote.
  const base = ported[SEED] !== undefined ? parseJson(ported[SEED]) : undefined;
  const before = files[SEED] !== undefined ? parseJson(files[SEED]) : undefined;
  if (isRecord(base) && isRecord(before) && out['models/index.json'] !== raw && before['models/index.json'] !== undefined) {
    ported[SEED] = JSON.stringify({ ...base, 'models/index.json': before['models/index.json'] }, null, 1) + '\n';
  }
  return ported;
}

function migrate0_6(files: FileMap): FileMap {
  const out: FileMap = {};
  for (const [p, text] of Object.entries(files)) {
    if (p === SEED) continue;
    let next = text;
    if (p === 'models/index.json') next = rewriteJson(text, index0_6);
    else if (/^models\/[^/]+\.xml$/.test(p)) next = programFor0_6(text);
    else if (/^models\/[^/]+\.txt$/.test(p)) next = patternFileFor0_6(text);
    out[p] = next;
  }
  return withSeedFollowing(files, out);
}

// --- 0.6 → 0.7 (T310b, ADR-0190): the values the Council's schemas still listed in Italian, the kind of a bond as an id --------------
// The prompts are English since T310 (ADR-0165) and the schemas' fields are English since T310b; the values a universe keeps that the
// schemas used to list in Italian take their internal names (the domains of the step T310b in internalNames.ts): where a thing stands in
// a plan (`objects[].where`, `fresh[].where`: inside, outside, anywhere), the type of an environment (`layouts[].environment`: outdoor,
// indoor, mixed), the roles of a stamp's codes in the programs of the environments (`wall`, `floor`…), the places of the things
// (`items[].slot`: head, torso…) and what a panel's slot accepts, the bonuses of the things (`items[].bonus`: defense, speed…), the
// controls of a tool (`item.controls`: use, action), the ways of a mind (`mind.mode` in the components a manifest gives and in its cases:
// wander, follow, stay). In the Lua of the Council's modules, where the kernel reads a value: a way compared with or given to `mode`, a
// bonus asked of `items.bonus`; the ids of a panel's slots are the module's own words and stay, as the player's Lua (rule 3) and the
// seed's, which brings its own. Every bond of `world/people.json` gets its kind as an id (`kind`, from the Italian word of today), so the
// society no longer guesses it from the word.

/** The `mind` component wherever it is in a JSON value (a manifest's components, a case's wanderer and entities): its way internal. */
function mindsOf(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(mindsOf);
  if (!isRecord(v)) return v;
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v)) out[k] = k === 'mind' && isRecord(x) && typeof x.mode === 'string' ? { ...x, mode: internalName('azioni-npc', x.mode) } : mindsOf(x);
  return out;
}

/** The stamps of an environment's program with the roles of their codes internal, at any depth. */
function stampCodesOf(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(stampCodesOf);
  if (!isRecord(node)) return node;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node)) out[k] = stampCodesOf(v);
  if (out.type === 'stamp' && isRecord(out.codes)) out.codes = renameKeys(out.codes, (k) => internalName('ruoli-timbri', k));
  return out;
}

/** A thing of a pack (or of a case) with its place and its bonuses internal. */
function item0_7(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  const o: Record<string, unknown> = { ...raw };
  if (typeof o.slot === 'string') o.slot = internalName('posti', o.slot);
  if (isRecord(o.bonus)) o.bonus = renameKeys(o.bonus, (k) => internalName('bonus', k));
  return o;
}

/** A manifest of 0.6 in 0.7: its environments, its things, its tool's controls, the minds it gives and those of its cases, what its slots accept. */
function manifest0_7(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  const m = mindsOf(raw) as Record<string, unknown>;
  if (isRecord(m.layouts))
    m.layouts = Object.fromEntries(
      Object.entries(m.layouts).map(([id, def]) => {
        if (!isRecord(def)) return [id, def];
        const d: Record<string, unknown> = { ...def };
        if (typeof d.environment === 'string') d.environment = internalName('tipi-ambiente', d.environment);
        if ('program' in d) d.program = stampCodesOf(d.program);
        return [id, d];
      }),
    );
  if (Array.isArray(m.items)) m.items = m.items.map(item0_7);
  if (isRecord(m.item) && isRecord(m.item.controls)) m.item = { ...m.item, controls: renameKeys(m.item.controls, (k) => internalName('comandi', k)) };
  if (isRecord(m.ui) && Array.isArray(m.ui.elements))
    m.ui = { ...m.ui, elements: m.ui.elements.map((e) => (isRecord(e) && Array.isArray(e.accepts) ? { ...e, accepts: e.accepts.map((a) => word('posti', a)) } : e)) };
  if (Array.isArray(m.cases)) m.cases = m.cases.map((c) => (isRecord(c) && isRecord(c.wanderer) && Array.isArray(c.wanderer.items) ? { ...c, wanderer: { ...c.wanderer, items: c.wanderer.items.map(item0_7) } } : c));
  return m;
}

/**
 * The Lua of a module of 0.6 in 0.7, where the kernel reads a value: a way of the mind compared with or given to `mode`
 * (`mind.mode ~= "segui"`, `mind.mode = "vaga"`, `{ mode = "vaga" }`), a bonus asked of `items.bonus(it, "difesa")`. Nothing else changes.
 */
export function luaFor0_7(src: string): string {
  const toks = luaTokens(src);
  const edits: Array<{ start: number; end: number; text: string }> = [];
  const quote = (t: LuaToken, value: string) => `${t.text[0]}${value}${t.text[0]}`;
  /** The field a string at `i` is compared with or given to, on either side (`a.b.mode == "x"`, `"x" == a.mode`, `{ mode = "x" }`). */
  const fieldOf = (i: number): string | undefined => {
    const before = toks[i - 1]?.text;
    if ((before === '==' || before === '~=' || before === '=') && toks[i - 2]?.kind === 'name') return toks[i - 2].text;
    const after = toks[i + 1]?.text;
    if (after === '==' || after === '~=') {
      let j = i + 2;
      let last: string | undefined;
      while (toks[j]?.kind === 'name') {
        last = toks[j].text;
        if (toks[j + 1]?.text !== '.') break;
        j += 2;
      }
      return last;
    }
    return undefined;
  };
  /** Whether the string at `i` is the second argument of `a.b(…)`: the function's name. */
  const argTwoOf = (i: number): string | undefined => {
    if (toks[i - 1]?.text !== ',') return undefined;
    let depth = 0;
    for (let j = i - 2; j >= 0; j--) {
      const x = toks[j].text;
      if (x === ')' || x === ']' || x === '}') depth++;
      else if (x === '(' || x === '[' || x === '{') {
        if (depth === 0) return x === '(' && toks[j - 1]?.kind === 'name' && toks[j - 2]?.text === '.' && toks[j - 3]?.kind === 'name' ? `${toks[j - 3].text}.${toks[j - 1].text}` : undefined;
        depth--;
      } else if (depth === 0 && x === ',') return undefined;
    }
    return undefined;
  };
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.kind !== 'string' || t.value === undefined) continue;
    if (has('azioni-npc', t.value) && fieldOf(i) === 'mode') edits.push({ start: t.start, end: t.end, text: quote(t, internalName('azioni-npc', t.value)) });
    else if (has('bonus', t.value) && argTwoOf(i) === 'items.bonus') edits.push({ start: t.start, end: t.end, text: quote(t, internalName('bonus', t.value)) });
  }
  if (!edits.length) return src;
  let out = '';
  let at = 0;
  for (const e of edits.sort((a, b) => a.start - b.start)) {
    if (e.start < at) continue;
    out += src.slice(at, e.start) + e.text;
    at = e.end;
  }
  return out + src.slice(at);
}

/** world/people.json of 0.6 in 0.7: every bond with its kind as an id (from the word of today, the Italian one), the awaited ones too. */
function people0_7(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  const kinded = (r: unknown): unknown => (isRecord(r) && typeof r.bond === 'string' && typeof r.kind !== 'string' ? { ...r, kind: relationKind(r.bond) } : r);
  const out: Record<string, unknown> = { ...raw };
  if (Array.isArray(out.people)) out.people = out.people.map((p) => (isRecord(p) && Array.isArray(p.family) ? { ...p, family: p.family.map(kinded) } : p));
  if (Array.isArray(out.expected)) out.expected = out.expected.map(kinded);
  return out;
}

function migrate0_7(files: FileMap): FileMap {
  const council = councilModules(files);
  const out: FileMap = {};
  for (const [p, text] of Object.entries(files)) {
    if (p === SEED) continue;
    const mod = /^modules\/([^/]+)\//.exec(p)?.[1];
    let next = text;
    if (/^modules\/[^/]+\/manifest\.json$/.test(p)) next = rewriteJson(text, manifest0_7);
    else if (/^modules\/[^/]+\/.+\.lua$/.test(p) && mod && council.has(mod)) next = luaFor0_7(text);
    else if (p === 'world/people.json') next = rewriteJson(text, people0_7);
    out[p] = next;
  }
  return withSeedFollowing(files, out);
}

/** A plan of 0.6 in 0.7 (idempotent): where its things and its new ones stand (`inside`, `outside`, `anywhere`). */
function plan0_7(plan: ChunkPlan): ChunkPlan {
  const p = plan as ChunkPlan & Record<string, unknown>;
  const where = (o: unknown): unknown => (isRecord(o) && typeof o.where === 'string' ? { ...o, where: internalName('dove-piano', o.where) } : o);
  const next = { ...p, ...(Array.isArray(p.objects) ? { objects: p.objects.map(where) } : {}), ...(Array.isArray(p.fresh) ? { fresh: p.fresh.map(where) } : {}) } as ChunkPlan;
  return JSON.stringify(next) === JSON.stringify(plan) ? plan : next;
}

// --- 0.9 → 0.10 (T437, ADR-0224): the water is swum ---------------------------------------------------------------------------------
// Up to 0.9 the water codes of every palette (`w` rivers, lakes, ponds, moats; `o` the sea) were solid liquids, uncrossable, and the layout
// dug paths across them. From 0.10 a body swims them, in every universe (the author, D64): their terrains say it (`cross: swim`, the
// primitive of nature.ts), with the depth of their water and a pace of swimming (the 1 the Cartographer gave the water it drew was never
// one). They stay `solid`: `solid` is what is not walked. Nothing else changes: the other liquids (lava) are not crossed, as before; the
// plans of the places stay as they are (the layout that stops digging the water, T438, marks the plans it makes, as ADR-0211 did with
// `vpt`); a universe.json without `nature` is the world of today. The seed's terrains say it themselves, so a manifest that followed the
// seed keeps following it.

/** A palette's water of 0.9 in 0.10: `w` and `o`, liquids that are not walked, are swum. */
function tiles0_10(raw: unknown): unknown {
  if (!isRecord(raw) || !isRecord(raw.tiles)) return raw;
  const tiles: Record<string, unknown> = {};
  const [lo, hi] = TERRAIN_LIMITS.swimPace;
  for (const [code, t] of Object.entries(raw.tiles)) {
    const depth = WATER_CODES[code];
    if (!depth || !isRecord(t) || t.solid === false || (t.layer !== undefined && t.layer !== 'liquid') || t.cross !== undefined) {
      tiles[code] = t;
      continue;
    }
    const pace = typeof t.speed === 'number' && t.speed >= lo && t.speed <= hi ? t.speed : SWIM_PACE;
    tiles[code] = { ...t, layer: 'liquid', cross: 'swim', depth, speed: pace };
  }
  return { ...raw, tiles };
}

function migrate0_10(files: FileMap): FileMap {
  const out: FileMap = {};
  for (const [p, text] of Object.entries(files)) {
    if (p === SEED) continue;
    out[p] = /^modules\/[^/]+\/manifest\.json$/.test(p) ? rewriteJson(text, tiles0_10) : text;
  }
  return withSeedFollowing(files, out);
}

// --- 0.10 → 0.11 (T533, ADR-0278): the semantics of MarkovJunior of mxgmn -----------------------------------------------------------
// From 0.11 every program runs as the original runs it (src/mj/random.ts, `DEFAULT_SEMANTICS`): its random numbers (System.Random of .NET),
// the order of its matches and of its symmetries, its branches, its nodes (ADR-0263, ADR-0268, ADR-0273, ADR-0274, ADR-0276, ADR-0277).
// No rewrite gives the grids of before: every model that draws at random is another instance of the same concept. What a program meant
// under ours is kept where it can be, by `portProgram` (src/mj/port.ts): every program of models/ (with the files it imports), the
// programs of the strata of the environments (`layouts[*].strata`, ADR-0249) and those of the automata by rules (`nature.automata[*]`
// of the family `rules`, ADR-0254). The relief of `Hills` (`world/rilievo.xml`, or the kernel's) runs as before (relief.ts): the places
// laid out on it, and its sea, stay where they are. The plans of the places stay as they are: their strata were drawn when they were laid
// out. What the port leaves to be rewritten by hand (a loop: a `markov` with a branch inside) is not changed; the kernel notes it among
// the shortfalls when it ports the universe (`portShortfalls`), and the bench of the migration (lab/scripts/migrazione-0-11.ts) says
// what does not hold once ported, and how to queue it for the Sculptor.

/** A manifest of 0.10 in 0.11: the program of the strata of each environment, ported. */
function manifest0_11(raw: unknown): unknown {
  if (!isRecord(raw) || !isRecord(raw.layouts)) return raw;
  let changed = false;
  const layouts: Record<string, unknown> = {};
  for (const [id, def] of Object.entries(raw.layouts)) {
    if (isRecord(def) && typeof def.strata === 'string') {
      const strata = programFor0_11(def.strata);
      if (strata !== def.strata) {
        changed = true;
        layouts[id] = { ...def, strata };
        continue;
      }
    }
    layouts[id] = def;
  }
  return changed ? { ...raw, layouts } : raw;
}

/** universe.json of 0.10 in 0.11: the programs of the automata by rules, ported. */
function config0_11(raw: unknown): unknown {
  if (!isRecord(raw) || !isRecord(raw.nature) || !Array.isArray(raw.nature.automata)) return raw;
  let changed = false;
  const automata = raw.nature.automata.map((a) => {
    if (!isRecord(a) || a.family !== 'rules' || typeof a.program !== 'string') return a;
    const program = programFor0_11(a.program);
    if (program === a.program) return a;
    changed = true;
    return { ...a, program };
  });
  return changed ? { ...raw, nature: { ...raw.nature, automata } } : raw;
}

function migrate0_11(files: FileMap): FileMap {
  const out: FileMap = {};
  for (const [p, text] of Object.entries(files)) {
    if (p === SEED) continue;
    if (/^models\/[^/]+\.xml$/.test(p)) out[p] = programFor0_11(text, files);
    else if (/^modules\/[^/]+\/manifest\.json$/.test(p)) out[p] = rewriteJson(text, manifest0_11);
    else if (p === 'universe.json') out[p] = rewriteJson(text, config0_11);
    else out[p] = text;
  }
  return withSeedFollowing(files, out);
}

/**
 * What the migration 0.10 → 0.11 leaves to be rewritten by hand in a universe's files of 0.10 (a loop, a rule whose values cannot be told),
 * as shortfalls of the Sculptor (ADR-0130): the kernel notes them when it ports the universe. Pure: the files of before give the notes.
 */
export function portShortfalls(files: FileMap): Array<Omit<ShortfallNote, 'who'>> {
  const notes: Array<Omit<ShortfallNote, 'who'>> = [];
  const seed = parseJson(files[SEED] ?? '');
  const pristine = (p: string) => isRecord(seed) && seed[p] === hashOf(files[p] ?? '');
  for (const [p, text] of Object.entries(files)) {
    // A file of the seed that the universe never changed follows the seed, which brings it ported.
    if (!/^models\/[^/]+\.xml$/.test(p) || pristine(p)) continue;
    const left: PortNote[] = portProgram(text, files).left;
    if (!left.length) continue;
    notes.push({ request: p.slice(7, -4), agent: 'sculptor', task: 'model.port', outcome: 'invalid', reason: `migrazione 0.10 → 0.11: ${left.map((n) => `riga ${n.line}, ${n.what}`).join('; ')}` });
  }
  return notes;
}

// --- 0.11 → 0.12 (T570, ADR-0286): the seeds of the instances mixed ---------------------------------------------------------------------
// The game still gives a model's instances the seeds 1…N (`Forms.seedFor`), and saves, compares and shows those; what changes is the seed
// the engine runs a program with (`instanceSeed`, src/kernel/rng.ts), so every model looks otherwise (the same concept, another instance)
// and no file of a universe needs to change: the programs, the plans and the state stay as they are.

function migrate0_12(files: FileMap): FileMap {
  return files;
}

// --- 0.12 → 0.13 (T620, ADR-0310): the setting of the world said ----------------------------------------------------------------------
// From 0.13 a universe says its setting (`universe.json → setting`: the structural set its complexes are woven of), and the kernel reads it
// before the theme's text (`complexModuleOf`), which a universe of before may have in its own words (orichalcum's theme, Italian, is not the
// seed's word for word). The step writes it once, from what the universe already says: its name, when it is a setting (`aurora`, `neapolis`,
// `steampunk`), else the title of its theme, the seed's English one or the Italian one of before. The table is this step's, frozen: a theme
// or a set that comes later does not change what this migration wrote. Nothing else changes; `complexes` stays what it was.

/** The settings of the seed's structural sets when 0.13 was born. */
const SETTINGS_0_13 = ['aurora', 'neapolis', 'steampunk'] as const;

/** The titles of the themes of the Genesis that have a structural set (`# Theme:` of today, `# Tema:` of before), lowercase, to their setting. */
const THEME_TITLES_0_13: Readonly<Record<string, (typeof SETTINGS_0_13)[number]>> = {
  'the kingdom of valmora': 'aurora',
  'il regno di valmora': 'aurora',
  'the cities of steam': 'steampunk',
  'le città del vapore': 'steampunk',
  'the big city, the nineties': 'neapolis',
  'la grande città, anni novanta': 'neapolis',
};

/** The setting a universe of 0.12 says without saying it: its name, else its theme's title (the first line, `# Theme: …` or `# Tema: …`). */
export function settingFor0_13(name: unknown, theme: string | undefined): string | undefined {
  if (typeof name === 'string' && (SETTINGS_0_13 as readonly string[]).includes(name)) return name;
  const title = /^﻿?\s*#\s*(?:theme|tema)\s*:\s*(.+?)\s*$/im.exec((theme ?? '').split(/\r?\n/).find((l) => l.trim()) ?? '')?.[1];
  return title ? THEME_TITLES_0_13[title.toLowerCase().replace(/\s+/g, ' ')] : undefined;
}

function migrate0_13(files: FileMap): FileMap {
  const config = parseJson(files['universe.json'] ?? '');
  if (!isRecord(config) || typeof config.setting === 'string') return files;
  const setting = settingFor0_13(config.name, files[typeof config.theme === 'string' ? config.theme : 'prompts/theme.md']);
  if (!setting) return files;
  const out: FileMap = {};
  for (const [p, text] of Object.entries(files)) {
    if (p === SEED) continue;
    out[p] = p === 'universe.json' ? rewriteJson(text, (raw) => (isRecord(raw) ? { ...raw, setting } : raw)) : text;
  }
  return withSeedFollowing(files, out);
}

// --- 0.13 → 0.14 (T718, ADR-0377): the Medium structure from the metre -----------------------------------------------------------------
// From 0.14 a structure of size Medium is the one-room house of 4 × 4 × 4 tiles at 16 voxels a tile (`MEDIUM_TILES`, `fromMetre` in
// src/mj/classes.ts), no more the half of a Large by the scale of D&D (2.5 × 2.5 × 2 tiles at 20), where 9 tiles² of floor did not fit. One of
// before was sculpted in that box and stands on the lots that wore it: its entry says the density it was sculpted at (`vpt: 20`) and keeps its
// box (`entryBox`: the scale of D&D at its density), as 0.8 → 0.9 did for the Large. One that says a density keeps it (a house a repair showed
// larger, `edifici-piccoli.ts --ripara`); one whose program says it on its root (`vpt`, by hand) keeps the root's. Small and Tiny keep the box
// of D&D without saying it. The plans of before stay as they are: they have no mark of the metre (`ChunkPlan.metric`), and their lots keep
// their classes and the houses they wore until the library has the Medium common house (`Kernel.commonHouseOf`). Nothing else changes.

/** models/index.json of 0.13 in 0.14: a Medium structure that does not say its density (nor its program on its root) says the one it was sculpted at. */
function index0_14(raw: unknown, files: FileMap): unknown {
  if (!isRecord(raw)) return raw;
  const out: Record<string, unknown> = {};
  for (const [id, info] of Object.entries(raw)) {
    const before = isRecord(info) && info.class === 'structure' && info.size === 'medium' && info.vpt === undefined && rootVptOf(files[`models/${id}.xml`]) === undefined;
    out[id] = before ? { ...info, vpt: 20 } : info;
  }
  return out;
}

function migrate0_14(files: FileMap): FileMap {
  const raw = files['models/index.json'];
  if (raw === undefined) return files;
  const index = rewriteJson(raw, (v) => index0_14(v, files));
  if (index === raw) return files;
  const out: FileMap = {};
  for (const [p, text] of Object.entries(files)) if (p !== SEED) out[p] = p === 'models/index.json' ? index : text;
  return withSeedFollowing(files, out);
}
