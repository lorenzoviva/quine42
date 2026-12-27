// T659 (ADR-0342): what the library of a universe on the disk already has for the kernel to compose its world from, and what is missing:
//   npx vite-node lab/scripts/libreria-mondo.ts -- universes/<nome> [universes/<altro> …] [--json f]
// The library (environments, regions, catalogue, items, structures worn again, complexes, furniture, trades), the world composed so far (the
// plans of its places, their names, its people), the promises (what the bible and the atlas name and no place has yet) and the bill (the
// calls of `world/usage.json` by what they were for). No calls, writes nothing in the universe: read it on a copy.
import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { readAtlas, regionAt } from '../../src/kernel/atlas';
import { readIndex } from '../../src/kernel/bring';
import { complexModuleOf, settles } from '../../src/kernel/complex';
import { placesOf } from '../../src/kernel/complexprops';
import { propModelId, propsFor, propsOf } from '../../src/kernel/worldprops';
import { matchJob, type JobProgram } from '../../src/kernel/npc/jobs';
import { reusableOf, reusableStructures, structureModel } from '../../src/kernel/reuse';
import { hashStr, hex } from '../../src/kernel/rng';
import { themeOfText, TIMELESS_LAYOUTS } from '../../src/kernel/themes';
import type { FileMap } from '../../src/kernel/types';
import { readNames } from '../../src/kernel/names';
import { readPromises } from '../../src/kernel/promises';
import { readRoleInteriors } from '../../src/kernel/roleinteriors';
import { DISTRIBUTIONS_MODULE } from '../../src/kernel/distributions';

type Json = Record<string, any>;

// What the local models wrote in a universe of the Council before T433: the signs `pulisci-offline.ts` cleans by, from `ai/mock.ts` (that
// script runs when imported, so its two tests are said again here, in short).
const LOCAL_NOUNS = ['Bosco', 'Selva', 'Macchia', 'Foresta', 'Lago', 'Guado', 'Stagno', 'Palude', 'Colle', 'Rupe', 'Altura', 'Cava', 'Piana', 'Radura', 'Prato', 'Campagna', 'Borgo'];
const LOCAL_SUFFIXES = ['di Valmora', 'dei Sussurri', 'del Re Muto', 'delle Lanterne', 'Senza Ritorno', "dell'Eco", 'del Primo Passo', 'delle Rune', 'del Nastro', 'Immobile'];
const LOCAL_STORY = 'È nata qui e da qui non è mai riuscita ad andarsene, anche se ci ha provato.';
const isLocalPlan = (p: Json | undefined): boolean => LOCAL_NOUNS.some((n) => LOCAL_SUFFIXES.some((s) => p?.place?.name === `${n} ${s}`));
const isLocalPerson = (p: Json): boolean => p.story === LOCAL_STORY;

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
const share = (n: number, d: number) => (d ? Math.round((n / d) * 1000) / 10 : 0);
const mean = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) / 100 : 0);
const tally = <T>(xs: T[], key: (x: T) => string): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const x of xs) out[key(x)] = (out[key(x)] ?? 0) + 1;
  return out;
};
const parse = (text: string | undefined): any => {
  try {
    return text === undefined ? undefined : JSON.parse(text);
  } catch {
    return undefined;
  }
};

/** Every file of a universe's working tree that git tracks, as the kernel's map of files. */
async function filesOf(dir: string): Promise<FileMap> {
  const tracked = execFileSync('git', ['ls-files'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\n').filter(Boolean);
  const files: Record<string, string> = {};
  for (const p of tracked) if (/\.(json|md|xml|lua)$/.test(p)) files[p] = await fs.readFile(path.join(dir, p), 'utf8');
  return files as FileMap;
}

/** What a call was for (the rows of `CENSUS`), for the bill: who writes the library, who composes the world, who talks. */
const GROUPS: Array<[string, RegExp]> = [
  ['genesi', /^genesis\./],
  ['luoghi', /^(chunk\.plan|region\.quarter|cartographer\.environment|environment\.recut)$/],
  ['cose', /^(forge\.|content\.|craft\.judge$|craft\.free$|mechanic\.design$)/],
  ['persone', /^(npc\.individuate|npc\.sheet|plot\.weave|job\.program|venture\.plan)$/],
  ['modelli', /^(model\.|typology\.|massing\.|set\.brick$|sound\.compose$|interior\.design$)/],
  ['conversazioni', /^(npc\.reply|npc\.dialogue|action\.judge|text\.|referente\.|agent\.chat|player\.death|spell\.name|rune\.invent|council\.session|physics\.|terrain\.cover)/],
];
const groupOf = (task: string) => GROUPS.find(([, re]) => re.test(task))?.[0] ?? 'altro';

/** The distinctive words of a name the world says: its capitalised words after the first, or its long words when it has none. */
function distinctive(name: string): string[] {
  const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const proper = words.slice(1).filter((w) => /^\p{Lu}/u.test(w) && w.length >= 4).map(norm);
  return proper.length ? proper : words.filter((w) => w.length >= 5).map(norm);
}
const says = (text: string, words: string[]) => words.length > 0 && words.every((w) => new RegExp(`\\b${w}`).test(text));

async function measure(dir: string): Promise<Json> {
  const files = await filesOf(dir);
  const read = (p: string): any => parse(files[p]);
  const config = read('universe.json') ?? {};
  const bible = read('world/bible.json') ?? {};
  const manifests = Object.keys(files).filter((p) => /^modules\/[^/]+\/manifest\.json$/.test(p)).map((p) => read(p) as Json).filter(Boolean);

  // --- The library ------------------------------------------------------------------------------------------------------------------
  const layouts: Record<string, Json> = {};
  const tiles: Record<string, Json> = {};
  for (const m of manifests) {
    Object.assign(layouts, m.layouts ?? {});
    Object.assign(tiles, m.tiles ?? {});
  }
  const atlas = readAtlas(files);
  const regions = atlas.regions.filter((r) => r.island === undefined);
  const regional = new Set(regions.filter((r) => !r.master).map((r) => r.environment));
  const inRegion = (cx: number, cy: number) => (cx === 0 && cy === 0 ? undefined : regionAt(atlas, cx, cy));
  const covered: Record<string, number> = {};
  for (const R of [2, 5, 10, 20]) {
    let n = 0;
    for (let cy = -R; cy <= R; cy++) for (let cx = -R; cx <= R; cx++) if (inRegion(cx, cy)) n++;
    covered[`entro ${R}`] = share(n, (2 * R + 1) ** 2);
  }

  const entities = manifests.filter((m) => m.kind === 'entity');
  const characters = entities.filter((m) => m.persona);
  const things = entities.filter((m) => !m.persona);
  const items: Json[] = manifests.flatMap((m) => (Array.isArray(m.items) ? m.items : []));
  const recipes = manifests.flatMap((m) => (Array.isArray(m.recipes) ? m.recipes : []));
  const itemNames = new Set(items.map((i) => norm(String(i.name ?? ''))));

  const index = readIndex(files);
  const ids = Object.keys(index);
  const own = (id: string) => !/^(corona|fantasy|schermo|circuito)-/.test(id);
  const byClass = tally(ids.filter(own), (id) => String(index[id].class ?? '?'));
  const reusable = reusableStructures(files);
  const structureEntries = ids.filter((id) => ['structure', 'building'].includes(index[id].class) && own(id) && files[`models/${id}.xml`] !== undefined);
  const complexEntries = ids.filter((id) => id.startsWith('complex-'));
  const interiors = [...structureEntries, ...complexEntries].filter((id) => index[id].interior);
  // The types of building the world wears: what a plan may wear again, its common houses, its complexes.
  const worn = [...new Set([...reusable.flatMap((s) => s.entries.map((e) => e.id)), ...ids.filter((id) => id.startsWith('casa-comune-')), ...complexEntries])];
  const mod = complexModuleOf(files, themeOfText(files[String(config.theme ?? 'prompts/theme.md')] ?? '')?.id, config.setting);
  const props = mod ? propsFor(propsOf(files, mod.setting), placesOf(mod.spec.bricks)).map((t) => t.key) : [];

  const jobs: Json[] = manifests.flatMap((m) => (m.kind === 'data' && Array.isArray(m.jobs) ? m.jobs.map((j: Json) => ({ ...j, module: m.id, origin: m.origin })) : []));
  const programs = jobs.filter((j) => j.day && Array.isArray(j.names));
  for (const a of jobs.filter((j) => j.same_as && Array.isArray(j.names))) programs.find((p) => p.id === a.same_as)?.names.push(...a.names);
  const jobLines = programs.flatMap((p) => Object.values(p.day as Record<string, Json[]>).flatMap((ts) => (Array.isArray(ts) ? ts : []).map((t) => t.says).filter(Boolean)));

  const library = {
    ambienti: { tutti: Object.keys(layouts).length, 'di una regione': Object.keys(layouts).filter((id) => regional.has(id)).length, abitati: Object.keys(layouts).filter((id) => settles(layouts[id])).length, 'senza epoca del seme': Object.keys(layouts).filter((id) => TIMELESS_LAYOUTS.has(id)).length },
    terreni: { tutti: Object.keys(tiles).length, 'con copertura': Object.values(tiles).filter((t) => Array.isArray(t.cover) && t.cover.length).length },
    atlante: { regioni: regions.length, 'del master': regions.filter((r) => r.master).length, 'con un quartiere': regions.filter((r) => r.quarter).length, isole: atlas.regions.length - regions.length, 'luoghi in una regione (%)': covered },
    catalogo: { personaggi: characters.length, cose: things.length, 'con regola di comparsa (spawn)': entities.filter((m) => m.spawn).length, 'con un contesto': entities.filter((m) => m.context).length, 'con un modello proprio': entities.filter((m) => m.appearance?.model && index[m.appearance.model]).length, veicoli: entities.filter((m) => m.vehicle).length, scale: entities.filter((m) => m.ladder).length, 'per origine': tally(entities, (m) => String(m.origin ?? 'seme o a mano')) },
    oggetti: { definiti: items.length, ricette: recipes.length, 'con i tag': items.filter((i) => Array.isArray(i.tags) && i.tags.length).length },
    strutture: { 'concetti che si vestono di nuovo': reusable.length, voci: reusable.reduce((n, s) => n + s.entries.length, 0), 'con la cantina': reusable.filter((s) => s.cellar).length, 'tipi che il mondo veste': worn.length, 'di cui con una scelta degli interni': worn.filter((id) => index[id]?.interior).length, 'voci di strutture ed edifici': structureEntries.length, complessi: complexEntries.length, "con l'interno": interiors.length, "autori dell'interno": tally(interiors, (id) => String(index[id].interior.author ?? '?')) },
    complessi: mod ? { accesi: config.complexes === true ? 'sì' : 'no', ambientazione: mod.setting, masse: mod.massings.length, tipologie: mod.typologies.length, quartieri: mod.quarters.length, 'tipi di prop': props.length, 'prop con un modello': props.filter((k) => index[propModelId(mod.setting, k)]).length } : null,
    modelli: byClass,
    mestieri: { programmi: programs.length, 'scritti dal Narratore': programs.filter((p) => p.origin === 'job.program').length, nomi: programs.reduce((n, p) => n + p.names.length, 0), 'frasi di circostanza (says)': jobLines.length, 'frasi diverse': new Set(jobLines).size },
    rune: { frammenti: manifests.flatMap((m) => (Array.isArray(m.fragments) ? m.fragments : [])).length, incantesimi: manifests.flatMap((m) => (Array.isArray(m.spells) ? m.spells : [])).length },
  };

  // --- The world composed so far ----------------------------------------------------------------------------------------------------
  // The plans of this world: the kernel reads only those saved under its name, its seed and the print of its bible's title (`recordKey`).
  const mine = `maps/${config.name}_${config.seed}_${hex(hashStr(String(bible.title ?? '')))}${config.nature?.hydro === true ? 'h' : ''}_`;
  const maps = Object.keys(files).filter((p) => /^maps\/.+_(-?\d+)_(-?\d+)\.json$/.test(p));
  const plans = maps.filter((p) => p.startsWith(mine)).map((p) => {
    const m = /_(-?\d+)_(-?\d+)\.json$/.exec(p)!;
    return { cx: Number(m[1]), cy: Number(m[2]), plan: (read(p)?.plan ?? {}) as Json };
  });
  const planned = new Set(plans.map((p) => `${p.cx},${p.cy}`));
  let ring = 0;
  for (; ring < 40; ring++) {
    let whole = true;
    for (let cy = -ring - 1; cy <= ring + 1 && whole; cy++) for (let cx = -ring - 1; cx <= ring + 1; cx++) if (!planned.has(`${cx},${cy}`)) whole = false;
    if (!whole) break;
  }
  const kindOf = new Map(entities.map((m) => [String(m.id), m.persona ? 'personaggio' : 'cosa']));
  const objects: Json[] = plans.flatMap((p) => ((Array.isArray(p.plan.objects) ? p.plan.objects : []) as Json[]).map((o) => ({ ...o, layout: p.plan.layout })));
  const ground: string[] = plans.flatMap((p) => (Array.isArray(p.plan.ground) ? p.plan.ground.map(String) : []));
  const structures: Json[] = plans.flatMap((p) => (Array.isArray(p.plan.structures) ? p.plan.structures : []));
  const names = plans.map((p) => String(p.plan.place?.name ?? ''));
  const withRegion = plans.map((p) => ({ ...p, region: inRegion(p.cx, p.cy) }));
  const perLayout = new Map<string, Map<string, number>>();
  for (const o of objects) {
    const m = perLayout.get(String(o.layout)) ?? new Map<string, number>();
    m.set(String(o.module), (m.get(String(o.module)) ?? 0) + 1);
    perLayout.set(String(o.layout), m);
  }
  const pairs = [...perLayout.values()].flatMap((m) => [...m.values()]);

  // The individuals of this world: those of a type it has, not the local models'. The others are strangers the registry kept (of a world
  // the folder had before, or of a session of the local models), counted apart.
  const registry: Json[] = (read('world/people.json')?.people ?? []) as Json[];
  const people = registry.filter((p) => entities.some((m) => m.id === p.kind) && !isLocalPerson(p));
  const firstNames = tally(people, (p) => norm(String(p.name ?? '')).split(' ')[0] ?? '');
  const matchable = programs.map((p) => ({ id: p.id, names: p.names.map(String) })) as unknown as JobProgram[];
  const jobless = people.filter((p) => p.species !== 'animal' && p.job && !matchJob(String(p.job), matchable));
  const origins = new Set(people.map((p) => String(p.origin ?? '').split('#')[0]).filter(Boolean));

  const world = {
    luoghi: {
      pianificati: plans.length,
      'piani di un altro mondo, mai letti': maps.length - plans.length,
      'anello intero attorno al centro': ring,
      'in una regione': withRegion.filter((p) => p.region).length,
      "con l'ambiente della regione": withRegion.filter((p) => p.region && p.region.environment === p.plan.layout).length,
      'dei modelli locali': plans.filter((p) => isLocalPlan(p.plan)).length,
      'senza nome («Terra senza nome»)': names.filter((n) => n === 'Terra senza nome').length,
      'per autore': tally(plans, (p) => String(p.plan.card?.author ?? (p.plan.layout ? 'kernel' : 'kernel (mare, vuoto)'))),
      'ambienti usati': new Set(plans.map((p) => p.plan.layout).filter(Boolean)).size,
    },
    piani: {
      'cose a luogo (media)': mean(plans.map((p) => (Array.isArray(p.plan.objects) ? p.plan.objects.length : 0))),
      'luoghi con un personaggio (%)': share(plans.filter((p) => (p.plan.objects ?? []).some((o: Json) => kindOf.get(String(o.module)) === 'personaggio')).length, plans.length),
      'cose per genere': tally(objects, (o) => kindOf.get(String(o.module)) ?? 'modulo che non c’è più'),
      'coppie ambiente-cosa': pairs.length,
      'coppie viste una volta sola (%)': share(pairs.filter((n) => n === 1).length, pairs.length),
      'nomi a terra': ground.length,
      'nomi a terra diversi': new Set(ground.map(norm)).size,
      'nomi a terra che sono oggetti definiti (%)': share(ground.filter((g) => itemNames.has(norm(g))).length, ground.length),
      strutture: structures.length,
      'concetti diversi': new Set(structures.map((s) => norm(String(s.concept ?? '')))).size,
      'di un concetto della libreria (%)': share(structures.filter((s) => reusableOf(reusable, String(s.concept ?? ''))).length, structures.length),
      'col loro modello scolpito (%)': share(structures.filter((s) => s.complex || index[structureModel(String(s.concept ?? ''), s.size)] || reusableOf(reusable, String(s.concept ?? ''))).length, structures.length),
      'col seme del luogo (vestite di nuovo)': structures.filter((s) => typeof s.seed === 'number' && !s.complex).length,
      complessi: structures.filter((s) => s.complex).length,
      'cose nuove chieste alla Fucina': plans.reduce((n, p) => n + (Array.isArray(p.plan.fresh) ? p.plan.fresh.length : 0), 0),
      'rune a luogo (media)': mean(plans.map((p) => (Array.isArray(p.plan.runes) ? p.plan.runes.length : 0))),
    },
    nomi: {
      diversi: new Set(names.map(norm)).size,
      'uguali a quello della regione': withRegion.filter((p) => p.region && norm(p.region.name) === norm(String(p.plan.place?.name ?? ''))).length,
      'che cominciano col nome della regione': withRegion.filter((p) => p.region && norm(String(p.plan.place?.name ?? '')).startsWith(norm(p.region.name))).length,
      'che nominano la regione': withRegion.filter((p) => p.region && says(norm(String(p.plan.place?.name ?? '')), distinctive(p.region.name))).length,
    },
    persone: {
      'nel registro': registry.length,
      'estranei: dei modelli locali': registry.filter(isLocalPerson).length,
      'estranei: di un tipo che il mondo non ha': registry.filter((p) => !isLocalPerson(p) && !entities.some((m) => m.id === p.kind)).length,
      'individui di questo mondo': people.length,
      animali: people.filter((p) => p.species === 'animal').length,
      'luoghi che ne hanno': origins.size,
      'per tipo (al più)': Math.max(0, ...Object.values(tally(people, (p) => String(p.kind ?? '?')))),
      'tipi con un individuo': new Set(people.map((p) => p.kind)).size,
      'con la scheda dell’Attore': people.filter((p) => p.sheet ?? p.scheda).length,
      'con ricordi': people.filter((p) => Array.isArray(p.memories) && p.memories.length).length,
      ricordi: people.reduce((n, p) => n + (Array.isArray(p.memories) ? p.memories.length : 0), 0),
      'nomi di battesimo ripetuti': Object.values(firstNames).filter((n) => n > 1).length,
      'mestieri diversi': new Set(people.map((p) => norm(String(p.job ?? ''))).filter(Boolean)).size,
      'mestieri senza programma': [...new Set(jobless.map((p) => String(p.job)))],
      dichiarati: people.filter((p) => p.declared).length,
    },
  };

  // --- The promises: what the world names and no place has yet ------------------------------------------------------------------------
  const texts = [
    ...people.flatMap((p) => [p.story, p.persona]),
    ...entities.flatMap((m) => [m.description, m.lore, m.context]),
    ...plans.map((p) => p.plan.place?.description),
    ...(Array.isArray(bible.facts) ? bible.facts : []),
    ...(read('world/plots.json')?.plots ?? []).flatMap((t: Json) => [t.mystery, ...(t.beats ?? []).flatMap((b: Json) => [b.where, b.what])]),
  ].filter((t): t is string => typeof t === 'string').map(norm);
  const placeNames = names.map(norm);
  const built = [...structures.map((s) => norm(String(s.concept ?? ''))), ...entities.map((m) => norm(String(m.name ?? ''))), ...ids.map((id) => norm(String(index[id].name ?? id)))];
  const promised: Array<{ nome: string; 'nel mondo': string; citazioni: number }> = ((Array.isArray(bible.places) ? bible.places.map(String) : []) as string[]).map((line) => {
    const name = line.split(/,|:| — | - /)[0].trim();
    const words = distinctive(name);
    // A region is the promised place when its name says it, or when its name begins with the same common noun and its description says the
    // rest («Cantiere della metropolitana linea due» is the «Cantiere di Piazza Garibaldi», whose description names the line).
    const head = norm(name).split(' ')[0];
    const region = regions.find((r) => says(norm(r.name), words) || (norm(r.name).split(' ')[0] === head && says(norm(`${r.name} ${r.description}`), words)));
    const reached = !!region && withRegion.some((p) => p.region?.id === region.id);
    const where = placeNames.some((n) => says(n, words)) ? 'un luogo' : region ? (reached ? 'una regione raggiunta' : 'una regione senza luoghi') : built.some((n) => says(n, words)) ? 'una cosa o una struttura' : 'niente';
    return { nome: name, 'nel mondo': where, citazioni: texts.filter((t) => says(t, words)).length };
  });
  const cast: Array<{ nome: string; 'nel mondo': string }> = ((Array.isArray(bible.characters) ? bible.characters.map(String) : []) as string[]).map((line) => {
    const name = line.split(/,|:| — | - /)[0].replace(/^(il|la|lo)\s+(professor|dottor|signor|signora)\s+/i, '').trim();
    const words = name.split(/\s+/).map(norm).filter((w) => w.length >= 3);
    const person = people.some((p) => says(norm(String(p.name ?? '')), words));
    // A line of the bible that is a type of the cast (the Genesis appends them): whether someone of that type lives in the world.
    const type = characters.find((m) => says(norm(String(m.name ?? '')), words));
    const lives = !!type && people.some((p) => p.kind === type.id);
    return { nome: name, 'nel mondo': type ? (lives ? 'un tipo con individui' : 'un tipo senza individui') : person ? 'una persona col suo individuo' : 'una persona che non c’è' };
  });
  const promises = {
    'luoghi della bibbia': promised.length,
    'luoghi della bibbia per ciò che il mondo ne ha': tally(promised, (p) => p['nel mondo']),
    'regioni senza un luogo pianificato': regions.filter((r) => !withRegion.some((p) => p.region?.id === r.id)).map((r) => `${r.name} (${r.center.join(',')}, raggio ${r.radius})`),
    'persone della bibbia': cast.length,
    'persone della bibbia per ciò che il mondo ne ha': tally(cast, (p) => p['nel mondo']),
    'trame': (read('world/plots.json')?.plots ?? []).length,
    'trame di soli estranei': (read('world/plots.json')?.plots ?? []).filter((t: Json) => !(t.involved ?? []).some((n: string) => people.some((q) => q.name === n))).length,
    elenco: { luoghi: promised, persone: cast.filter((c) => c['nel mondo'] === 'una persona che non c’è' || c['nel mondo'] === 'un tipo senza individui') },
  };

  // --- The bill ---------------------------------------------------------------------------------------------------------------------
  const bill: Record<string, { chiamate: number; token: number; '% dei token': number; usd: number }> = {};
  for (const day of Object.values((read('world/usage.json')?.days ?? {}) as Record<string, Json>))
    for (const tasks of Object.values(day as Record<string, Json>))
      for (const [task, u] of Object.entries(tasks as Record<string, Json>)) {
        const g = (bill[groupOf(task)] ??= { chiamate: 0, token: 0, '% dei token': 0, usd: 0 });
        g.chiamate += Number(u.calls) || 0;
        g.token += (Number(u.prompt) || 0) + (Number(u.output) || 0) + (Number(u.thoughts) || 0);
        g.usd = Math.round((g.usd + (Number(u.usd) || 0)) * 1000) / 1000;
      }
  const tokens = Object.values(bill).reduce((n, g) => n + g.token, 0);
  for (const g of Object.values(bill)) g['% dei token'] = share(g.token, tokens);
  const total = { chiamate: Object.values(bill).reduce((n, g) => n + g.chiamate, 0), token: tokens };

  // --- What the chain of ADR-0342 added to the library (T669: the round of the library measures it before and after) --------------------
  const peopleFile = read('world/people.json') ?? {};
  const reserve: Json[] = Array.isArray(peopleFile.reserve) ? peopleFile.reserve : [];
  const reserveKinds = new Set(reserve.flatMap((n) => (Array.isArray(n.members) ? n.members : []).map((m: Json) => String(m.kind))));
  const dist = read(`modules/${DISTRIBUTIONS_MODULE}/manifest.json`) ?? {};
  const nameList = readNames(files);
  const promiseList = readPromises(files);
  const roleInteriors = readRoleInteriors(files);
  const roleOf = (r: (typeof reusable)[number]) => r.role;
  const chain = {
    'regioni con la loro distribuzione': regions.filter((r) => r.distribution).length,
    distribuzioni: Array.isArray(dist.distributions) ? dist.distributions.length : 0,
    'terre comuni coi pesi': dist.commons ? 'sì' : 'no',
    'nomi di riserva': nameList.length,
    'nomi di riserva liberi': nameList.filter((n) => !n.at).length,
    'nomi di riserva per genere': tally(nameList, (n) => n.kind),
    'nuclei di riserva': reserve.length,
    'persone di riserva': reserve.reduce((n, k) => n + (Array.isArray(k.members) ? k.members.length : 0), 0),
    'individui con il repertorio': people.filter((p) => Array.isArray(p.repertoire) && p.repertoire.length).length,
    'tipi di personaggio senza individuo né riserva': characters.filter((m) => !people.some((p) => p.kind === m.id) && !reserveKinds.has(String(m.id))).length,
    'strutture con il ruolo': reusable.filter(roleOf).length,
    'strutture uniche': reusable.filter((r) => r.unique).length,
    'strutture per ruolo': tally(reusable.filter(roleOf), (r) => String(r.role)),
    'ruoli con gli interni': roleInteriors.size,
    promesse: promiseList.length,
    'promesse per stato': tally(promiseList, (p) => String(p.state)),
    'promesse della bibbia': promiseList.filter((p) => p.by === 'bible').length,
  };

  const head = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();
  return { universo: path.basename(dir), testa: head, kernel: config.kernel, titolo: bible.title, libreria: library, mondo: world, promesse: promises, catena: chain, conto: { 'in tutto': total, ...bill } };
}

const args = process.argv.slice(2).filter((a) => a !== '--');
const jsonAt = args.indexOf('--json');
const json = jsonAt >= 0 ? args[jsonAt + 1] : undefined;
const dirs = args.filter((a, i) => !a.startsWith('--') && (jsonAt < 0 || i !== jsonAt + 1));
if (!dirs.length) {
  console.error('uso: npx vite-node lab/scripts/libreria-mondo.ts -- universes/<nome> [universes/<altro> …] [--json f]');
  process.exit(1);
}
const out: Json[] = [];
for (const d of dirs) out.push(await measure(path.resolve(d)));
if (json) await fs.writeFile(json, JSON.stringify(out, null, 1) + '\n');

/** A table with a row for every leaf of the measures and a column for every universe (the lists as their length). */
const rows = new Map<string, string[]>();
const walk = (o: Json, prefix: string, col: number) => {
  for (const [k, v] of Object.entries(o ?? {})) {
    const key = prefix ? `${prefix} · ${k}` : k;
    if (k === 'elenco') continue;
    if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, key, col);
    else {
      const row = rows.get(key) ?? new Array(out.length).fill('');
      row[col] = Array.isArray(v) ? `${v.length}${v.length && v.length <= 4 ? ` (${v.join('; ')})` : ''}` : String(v ?? '');
      rows.set(key, row);
    }
  }
};
out.forEach((m, i) => walk(m, '', i));
console.log(`| | ${out.map((m) => m.universo).join(' | ')} |\n|---|${out.map(() => '---:').join('|')}|`);
for (const [k, r] of rows) console.log(`| ${k} | ${r.join(' | ')} |`);
for (const m of out) {
  console.log(`\n${m.universo}: i luoghi della bibbia`);
  for (const p of m.promesse.elenco.luoghi) console.log(`  ${p.nome}: ${p['nel mondo']} (${p.citazioni} citazioni)`);
  if (m.promesse.elenco.persone.length) console.log(`${m.universo}: le persone della bibbia che il mondo non ha: ${m.promesse.elenco.persone.map((c: Json) => `${c.nome} (${c['nel mondo']})`).join(', ')}`);
}
