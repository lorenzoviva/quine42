// T696: the measures of docs/design/catena-delle-scale.md, on copies of the universes on disk (never the originals) and on the seed's
// modules; offline, without calls, writing nothing in them. What the two studies before it (T679 the networks, T680 the plan of a storey)
// did not measure, where the chain of the scales has a gap:
//
//   npx vite-node lab/scripts/catena-scale.ts -- --libreria universes/<nome>… [--json f]
//     the pools the lower layers draw from: the doors the library has (the models whose id or name says a door, a gate, a shutter), the
//     pieces of furniture by the finer kinds of room the author asks for (a bathroom, a kitchen, a fitting room, the tills…), the vehicles
//     for the garages, the things of a sidewalk, the signs; and the large works the world's own texts name (an airport, a racecourse, a
//     shopping centre: what a layer of districts would have to place).
//   npx vite-node lab/scripts/catena-scale.ts -- --bordi universes/<nome>… [--foto <cartella>] [--json f]
//     the land already seen against a network that comes later: for every border between two places, how wide a straight course could run
//     on it today without touching a wall, a lot or a structure (tile by tile along the border, up to 4 tiles into each place: a street
//     twice as wide as T679's, 2 of sidewalk and 2 of half roadway a side); the spans between the nodes of the wards that cross seen land,
//     along the border lattice: at full width, narrowed, as a lane, broken; and the same with the widest way round.
//   npx vite-node lab/scripts/catena-scale.ts -- --lotti universes/<nome>… [--campioni 24] [--json f]
//     what is left for the lots: every settled environment of the universe laid out on drafts of its own world with the band along its
//     borders kept by the kernel (2, 3, 4 tiles a side, on the four sides or on two), as `layout` keeps the apron of a block: how many
//     lots, how many hold a Large structure, how many places lose every lot.
//   npx vite-node lab/scripts/catena-scale.ts -- --masse [--semi 12] [--tessuti 2] [--json f]
//     the complexes: the ring of bays every massing of the seed leaves around its buildings (what a street takes without touching them),
//     and the same massings on a ground one ring of bays narrower (an avenue): whether they still stand, with how many buildings.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { readConfig } from '../../src/kernel/universe';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { layout } from '../../src/kernel/layout';
import { blockLot, type Block } from '../../src/kernel/block';
import { WARD_SPACING, wardOf, type Ward } from '../../src/kernel/distributions';
import { GROUND_BAYS, buildComplex, complexModules, moduleFiles, quarterOf, runMassing, settles } from '../../src/kernel/complex';
import { LARGE_LOT, SMALL_LOT } from '../../src/kernel/stamps';
import { STRUCTURE_VPT } from '../../src/mj/classes';
import type { ChunkRecord, ChunkStore } from '../../src/kernel/chunks';
import type { FileMap, TerrainDef } from '../../src/kernel/types';
import { png } from './png';

const args = process.argv.filter((a) => a !== '--').slice(2);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const VALUED = ['--json', '--foto', '--campioni', '--semi', '--tessuti'];
const dirs = args.filter((a, i) => !a.startsWith('--') && !VALUED.includes(args[i - 1] ?? ''));
const report: Record<string, unknown> = {};
const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(1)} %` : '—');
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// The run is at the foot of the file (`main`): the tables below are read by it.

/** The files of a universe on disk as the browser takes them (its maps apart). */
async function filesOf(dir: string): Promise<FileMap> {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const raw: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) raw[p] = await fs.readFile(path.join(dir, p), 'utf8');
  return prepareUniverse(raw, bundledFiles).files;
}

/** A kernel over a universe on disk with its planned places loaded from their plans (never planned anew). */
async function world(dir: string, withPlaces: boolean) {
  const files = await filesOf(dir);
  const cfg = readConfig(files).config;
  const store: ChunkStore = {
    async load(key) {
      const t = await fs.readFile(path.join(dir, 'maps', `${key.replace(/[:,]/g, '_')}.json`), 'utf8').catch(() => undefined);
      return t ? (JSON.parse(t) as ChunkRecord) : undefined;
    },
    async save() {},
    async clear() {},
  };
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: store });
  let loaded = 0;
  if (withPlaces) {
    const maps = (await fs.readdir(path.join(dir, 'maps'))).filter((f) => f.endsWith('.json'));
    const places = maps.map((f) => /_(-?\d+)_(-?\d+)\.json$/.exec(f)).filter((m): m is RegExpExecArray => !!m).map((m) => [Number(m[1]), Number(m[2])] as const);
    for (const [cx, cy] of places) if (await k.reloadPlanned(cx, cy)) loaded++;
  }
  return { k, files, cfg, loaded, name: path.basename(dir) };
}

// ---------------------------------------------------------------------------------------------------------------------------- the library

/** The words of a kind of thing, on the id and the name of a model or of a module (folded: no accents, lower case). */
const WORDS: Record<string, RegExp> = {
  // The doors: what closes an opening of a wall.
  porte: /\b(port[ae]|porton[ei]|portoncin[oi]|usci[oa]?|serrand[ae]|saracinesc[ae]|cancell[oi]|cancellett[oi]|battent[ei]|door|doors|gate|gates|shutter|shutters|portcullis|hatch)\b/,
  finestre: /\b(finestr[ae]|persian[ae]|vetrat[ae]|vetrin[ae]|window|windows)\b/,
  // The rooms of a dwelling.
  camera: /\b(lett[oi]|bed|beds|brand[ae]|giacigli[oi]|cull[ae]|armadi[oi]?|wardrobe|cassetton[ei]|como|comodin[oi])\b/,
  cucina: /\b(forn[oi]|fornell[oi]|stove|oven|focolar[ei]|cucin[ae]|lavell[oi]|acquai[oi]|credenz[ae]|madi[ae]|cupboard|dispens[ae]|frigorifer[oi]|ghiacciai[ae])\b/,
  bagno: /\b(bagn[oi]|vasc[ae]|tinozz[ae]|lavab[oi]|lavandin[oi]|latrin[ae]|docci[ae]|catin[oi]|gabinett[oi]|water|wc|bidet|pital[ei]|bath|bathtub|tub|sink|toilet|basin|washstand)\b/,
  salone: /\b(divan[oi]|sofa|poltron[ae]|armchair|tavol[oi]|tavolin[oi]|table|sedi[ae]|chair|librer[ie]+|bookcase|stuf[ae]|camin[oi]|televisor[ei]|radio|grammofon[oi]|pianofort[ei]|tappet[oi])\b/,
  sgabuzzino: /\b(scaffal[ei]|shelf|shelves|rastrellier[ae]|rack|cass[ae]|crate|baril[ei]|bott[ei]|barrel|scop[ae]|secchi[oi]?|bucket)\b/,
  // The parts of a shop.
  esposizione: /\b(scaffal[ei]|shelf|shelves|vetrin[ae]|espositor[ei]|manichin[oi]|mannequin|bancarell[ae]|stall|rastrellier[ae]|rack|stender|appendiabit[oi])\b/,
  casse: /\b(bancon[ei]|banc[oh]i?|counter|registrator[ei]|till)\b/,
  camerini: /\b(camerin[oi]|specchi[oi]?|mirror|paravent[oi]|separe|tend[ae]|fitting)\b/,
  distributori: /\b(distributor[ei]|macchinett[ae]|vending|jukebox|flipper|slot)\b/,
  // The things of a street.
  marciapiede: /\b(cabin[ae]|lampion[ei]|lantern[ae]|semafor[oi]|idrant[ei]|cartell[oi]|segnal[ei]|insegn[ae]|panchin[ae]|pensilin[ae]|colonnin[ae]|parchimetr[oi]|fontanell[ae]|cestin[oi]|bidon[ei]|cassonett[oi]|tombin[oi]|pal[oi]|edicol[ae]|chiosc[oh]i?|hydrant|lamppost|streetlamp|sign|signpost|bench|booth|bollard|dissuasor[ei]|pilon[ei]|tralicc[io]+)\b/,
};

/** The large works a world's own texts may name: what a layer of districts would have to place. */
const WORKS: Record<string, RegExp> = {
  aeroporto: /\baeroport[oi]\b|\bairport/,
  ippodromo: /\bippodrom[oi]\b|\bracecourse/,
  'centro commerciale': /\bcentr[oi] commercial[ei]\b|\bgalleri[ae] commercial[ei]\b|\bmall\b/,
  stadio: /\bstadi[oi]?\b|\barena\b|\bstadium/,
  stazione: /\bstazion[ei]\b|\bstation/,
  'porto o scalo': /\bport[oi]\b|\bscal[oi]\b|\bdarsen[ae]\b|\bharbour|\bdock/,
  mercato: /\bmercat[oi]\b|\bfier[ae]\b|\bmarket/,
  ospedale: /\bospedal[ei]\b|\bospizi[oi]?\b|\bhospital/,
  'università o scuola': /\buniversita\b|\bscuol[ae]\b|\baccademi[ae]\b|\bcollegi[oi]?\b/,
  teatro: /\bteatr[oi]\b|\bcinema\b|\bopera\b/,
  'chiesa grande': /\bcattedral[ei]\b|\bduom[oi]\b|\babbazi[ae]\b|\bmonaster[oi]+\b|\btempi[oi]\b/,
  castello: /\bcastell[oi]\b|\bfortezz[ae]\b|\brocc[ah]e?\b|\bcittadell[ae]\b/,
  fabbrica: /\bfabbric[ah]e?\b|\bopifici[oi]?\b|\bfonderi[ae]\b|\bacciaieri[ae]\b|\bcantier[ei]\b|\barsenal[ei]\b/,
  miniera: /\bminier[ae]\b|\bcav[ae]\b|\bmine\b/,
  dungeon: /\bdungeon\b|\bcatacomb[ae]\b|\bcript[ae]\b|\bsegret[ae]\b|\bsotterrane[oi]\b/,
  'ferrovia o tram': /\bferrovi[ae]\b|\bbinar[io]+\b|\btram\b|\btranvi[ae]\b|\bfunicolar[ei]\b|\bfunivi[ae]\b|\btren[oi]\b/,
  metropolitana: /\bmetropolitan[ae]\b|\bmetro\b|\bsotterranea\b/,
  'acquedotto o canale': /\bacquedott[oi]\b|\bcanal[ei]\b|\bdig[ah]e?\b|\bnavigl[io]+\b/,
  tralicci: /\btralicc[io]+\b|\bcentral[ei]\b|\bcondott[ae]\b|\btub[oi]\b/,
  faro: /\bfar[oi]\b/,
  parco: /\bparc[oh]i?\b|\bgiardin[oi] pubblic[oi]\b|\bzoo\b|\bluna park\b|\bgiostr[ae]\b/,
  'albergo o locanda': /\balbergh?[oi]\b|\bostell[oi]\b|\blocand[ae]\b|\btavern[ae]\b|\bhotel\b/,
  carcere: /\bcarcer[ei]\b|\bprigion[ei]\b/,
  cimitero: /\bcimiter[oi]\b|\bnecropol[ie]\b/,
};

async function library(dir: string): Promise<Record<string, unknown>> {
  const files = await filesOf(dir);
  const name = path.basename(dir);
  const index = JSON.parse(files['models/index.json'] ?? '{}') as Record<string, { class?: string; name?: string; role?: string; author?: string }>;
  const models = Object.entries(index).map(([id, m]) => ({ id, cls: m.class ?? '?', name: m.name ?? id, text: fold(`${id.replace(/[-_.]/g, ' ')} ${m.name ?? ''}`), seed: !!bundledFiles[`models/${id}.xml`] }));
  const manifests = Object.keys(files).filter((p) => /^modules\/[^/]+\/manifest\.json$/.test(p)).map((p) => JSON.parse(files[p]!) as { id: string; name?: string; kind?: string; vehicle?: { medium?: string }; spawn?: unknown; appearance?: { class?: string }; physics?: { solid?: boolean }; persona?: unknown; role?: string });
  console.log(`\n# ${name}: ${models.length} modelli, ${manifests.length} moduli`);
  const result: Record<string, unknown> = {};
  const say = (list: Array<{ name: string }>, n = 8) => list.slice(0, n).map((m) => m.name).join(', ') + (list.length > n ? `, … (${list.length})` : '');

  // The doors and the windows: any model that says one (the seed's parts apart: they are pieces a Sculptor puts in a program, not models one lays).
  for (const kind of ['porte', 'finestre'] as const) {
    // Only what one lays in an opening: never a structure whose description says its door, nor a person who paints them.
    const all = models.filter((m) => (m.id.startsWith('part-') || ['furniture', 'object', 'monument'].includes(m.cls)) && WORDS[kind]!.test(m.text));
    const parts = all.filter((m) => m.id.startsWith('part-'));
    const own = all.filter((m) => !m.id.startsWith('part-'));
    console.log(`${kind}: ${own.length} modelli (${say(own) || '—'}); parti del seme ${parts.length} (${parts.map((m) => m.id).join(', ') || '—'})`);
    result[kind] = { models: own.map((m) => m.name), parts: parts.map((m) => m.id) };
  }
  // The furniture by the finer kinds of room.
  const furniture = models.filter((m) => m.cls === 'furniture' && !m.id.startsWith('part-'));
  console.log(`mobili della libreria (classe furniture, senza le parti): ${furniture.length}`);
  const rooms: Record<string, string[]> = {};
  for (const kind of ['camera', 'cucina', 'bagno', 'salone', 'sgabuzzino', 'esposizione', 'casse', 'camerini', 'distributori'] as const) {
    const got = furniture.filter((m) => WORDS[kind]!.test(m.text));
    rooms[kind] = got.map((m) => m.name);
    console.log(`  ${kind}: ${got.length}${got.length ? ` (${say(got, 6)})` : ''}`);
  }
  result.furniture = { all: furniture.length, rooms };
  // The vehicles (a garage, the parking strip of a street).
  const vehicles = manifests.filter((m) => m.vehicle);
  console.log(`veicoli: ${vehicles.length}${vehicles.length ? ` (${vehicles.map((m) => `${m.name ?? m.id}, ${m.vehicle?.medium ?? '?'}`).join('; ')})` : ''}`);
  result.vehicles = vehicles.map((m) => ({ name: m.name ?? m.id, medium: m.vehicle?.medium }));
  // The things of a sidewalk: the modules of the catalogue that are solid things of the world, and the models.
  const things = manifests.filter((m) => (m.kind === 'entity' || m.kind === 'item') && !m.persona && !m.vehicle).map((m) => ({ name: m.name ?? m.id, text: fold(`${m.id.replace(/[-_.]/g, ' ')} ${m.name ?? ''}`), spawn: !!m.spawn }));
  const street = things.filter((m) => WORDS.marciapiede!.test(m.text));
  const streetModels = models.filter((m) => ['furniture', 'monument', 'object', 'building'].includes(m.cls) && WORDS.marciapiede!.test(m.text));
  console.log(`cose di un marciapiede: ${street.length} moduli del catalogo (${say(street) || '—'}), ${streetModels.length} modelli (${say(streetModels) || '—'})`);
  result.street = { modules: street.map((m) => m.name), models: streetModels.map((m) => m.name) };
  const signs = manifests.filter((m) => m.id === 'object.sign' || /\b(cartell[oi]|insegn[ae]|sign)\b/.test(fold(`${m.id.replace(/[-_.]/g, ' ')} ${m.name ?? ''}`)));
  console.log(`cartelli e insegne: ${signs.map((m) => m.name ?? m.id).join(', ') || '—'}`);
  // The roles of the structures (what a district could ask for).
  const roles: Record<string, number> = {};
  for (const m of Object.values(index)) if ((m.class === 'structure' || m.class === 'building') && m.role) roles[m.role] = (roles[m.role] ?? 0) + 1;
  console.log(`strutture col ruolo: ${Object.entries(roles).map(([r, n]) => `${r} ${n}`).join(', ') || 'nessuna'}`);
  result.roles = roles;

  // The large works the world's texts name: the bible, the atlas, the reserve of names, the promises, the plots.
  const texts: Record<string, string> = {};
  for (const p of ['world/bible.json', 'world/atlas.json', 'world/names.json', 'world/promises.json', 'world/plots.json', 'world/canon.md', 'world/lexicon.md']) if (files[p]) texts[p] = fold(files[p]!);
  const regions = ((JSON.parse(files['world/atlas.json'] ?? '{}') as { regions?: Array<{ name?: string; environment?: string; description?: string }> }).regions ?? []).map((r) => ({ name: r.name ?? '', text: fold(`${r.name ?? ''} ${r.description ?? ''}`) }));
  const works: Record<string, { mentions: number; regions: string[] }> = {};
  for (const [what, re] of Object.entries(WORKS)) {
    const g = new RegExp(re.source, 'g');
    const mentions = Object.values(texts).reduce((n, t) => n + (t.match(g)?.length ?? 0), 0);
    const inRegions = regions.filter((r) => re.test(r.text)).map((r) => r.name);
    if (mentions) works[what] = { mentions, regions: inRegions };
  }
  const told = Object.entries(works).sort((a, b) => b[1].mentions - a[1].mentions);
  console.log(`opere grandi nominate dai testi del mondo (bibbia, atlante, nomi, promesse, trame): ${told.map(([w, v]) => `${w} ×${v.mentions}${v.regions.length ? ` [regioni: ${v.regions.join('; ')}]` : ''}`).join(', ') || 'nessuna'}`);
  result.works = works;
  return result;
}

// --------------------------------------------------------------------------------------------------------------- the borders of seen land

/** How deep a course of the widest street goes into a place from its border: 2 tiles of sidewalk and 2 of half a roadway. */
const DEPTH = 4;
/** What a tile of a planned place is for a course that comes later. */
const enum Occ {
  Free = 0,
  Water = 1,
  Hard = 2,
  Thing = 3,
  /** The outer ring of bays of a complex's lot: its own street. */
  Lane = 4,
}

async function borders(dir: string): Promise<Record<string, unknown>> {
  const { k, cfg, loaded, name } = await world(dir, true);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const kk = k as any;
  const S = k.config.chunkSize;
  const pal = k.palette as Record<string, TerrainDef>;
  const chunks = [...k.chunks.values()].filter((ch) => ch.stage === 'planned');
  const has = new Map(chunks.map((ch) => [ch.key, ch] as const));
  console.log(`\n# ${name} (seme ${cfg.seed}): ${loaded} luoghi pianificati`);

  // What every tile of a planned place is.
  const occ = new Map<string, Uint8Array>();
  for (const ch of chunks) {
    const o = new Uint8Array(S * S);
    for (let i = 0; i < S * S; i++) {
      const t = pal[ch.tiles[i] ?? ''];
      o[i] = t?.indoor || t?.layer === 'wall' || t?.layer === 'door' ? Occ.Hard : t?.layer === 'liquid' ? Occ.Water : Occ.Free;
    }
    for (const lot of ch.lots) for (let y = lot.y0; y <= lot.y1; y++) for (let x = lot.x0; x <= lot.x1; x++) o[y * S + x] = Occ.Hard;
    const block: Block | undefined = k.blockOfPlace(ch.cx, ch.cy);
    if (block) {
      const r = blockLot(block, S);
      const anchor = has.get(block.anchor);
      const complex = !!anchor?.plan?.structures?.some((s) => !!(s as { complex?: unknown }).complex);
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          const col = ch.cx * S + x, row = ch.cy * S + y;
          if (col < r.x0 || col > r.x1 || row < r.y0 || row > r.y1) continue;
          const ring = Math.min(col - r.x0, r.x1 - col, row - r.y0, r.y1 - row) < 2;
          o[y * S + x] = complex && ring ? Occ.Lane : Occ.Hard;
        }
    }
    occ.set(ch.key, o);
  }
  // The structures by their box, the solid things of the world.
  for (const id of k.ecs.query('structure', 'form', 'pos')) {
    const p = k.ecs.get(id, 'pos') as { x: number; y: number };
    const box = k.forms.entryTiles((k.ecs.get(id, 'form') as { model: string }).model);
    if (!box) continue;
    const hx = box[0] / 2, hy = box[1] / 2;
    for (let row = Math.floor(p.y - hy); row <= Math.floor(p.y + hy - 1e-6); row++)
      for (let col = Math.floor(p.x - hx); col <= Math.floor(p.x + hx - 1e-6); col++) {
        const o = occ.get(`${Math.floor(col / S)},${Math.floor(row / S)}`);
        const i = (row - Math.floor(row / S) * S) * S + (col - Math.floor(col / S) * S);
        if (o && o[i] !== Occ.Lane) o[i] = Occ.Hard;
      }
  }
  let things = 0;
  for (const id of k.ecs.query('pos', 'module')) {
    const pos = k.ecs.get(id, 'pos') as { x: number; y: number } | undefined;
    const mod = k.modules.get((k.ecs.get(id, 'module') as { id: string } | undefined)?.id ?? '')?.manifest;
    if (!pos || !mod || mod.persona || mod.vehicle || mod.physics?.solid !== true || k.ecs.has(id, 'structure')) continue;
    const col = Math.floor(pos.x), row = Math.floor(pos.y);
    const o = occ.get(`${Math.floor(col / S)},${Math.floor(row / S)}`);
    const i = (row - Math.floor(row / S) * S) * S + (col - Math.floor(col / S) * S);
    if (o && o[i] === Occ.Free) (o[i] = Occ.Thing), things++;
  }
  const drafts = new Map<string, string>();
  const liquid = (col: number, row: number): boolean => {
    const cx = Math.floor(col / S), cy = Math.floor(row / S);
    let d = drafts.get(`${cx},${cy}`);
    if (d === undefined) drafts.set(`${cx},${cy}`, (d = String(kk.genDraft(cx, cy))));
    const code = d[(row - cy * S) * S + (col - cx * S)];
    return !!code && pal[code]?.layer === 'liquid';
  };
  const at = (col: number, row: number): Occ | undefined => occ.get(`${Math.floor(col / S)},${Math.floor(row / S)}`)?.[(row - Math.floor(row / S) * S) * S + (col - Math.floor(col / S) * S)];

  /**
   * A border by the corner it starts from and its axis (0: it runs along x, between the places above and below; 1: along y, between the
   * places left and right): the width a straight course has on it today (the fewest free tiles across it over its 18 tiles, up to `DEPTH`
   * a side; a side nobody planned gives them all), with the complexes' own lanes counted or not; whether it meets water, things to move.
   */
  interface Border { seen: number; width: number; laned: number; water: boolean; things: boolean; wet: number }
  const borderMemo = new Map<string, Border>();
  const borderAt = (x: number, y: number, axis: 0 | 1): Border => {
    const key = `${x},${y},${axis}`;
    let b = borderMemo.get(key);
    if (b) return b;
    // The two places it parts.
    const sides: Array<[number, number]> = axis === 0 ? [[x, y - 1], [x, y]] : [[x - 1, y], [x, y]];
    const seen = sides.filter(([cx, cy]) => has.has(`${cx},${cy}`)).length;
    let width = Infinity, laned = Infinity, water = false, th = false, wet = 0;
    const isWet = (col: number, row: number) => (at(col, row) === undefined ? liquid(col, row) : at(col, row) === Occ.Water);
    for (let a = 0; a < S; a++) {
      let w = 0, wl = 0;
      // The tiles of the line itself: the two beside the border.
      if (axis === 0 ? isWet(x * S + a, y * S - 1) || isWet(x * S + a, y * S) : isWet(x * S - 1, y * S + a) || isWet(x * S, y * S + a)) wet++;
      for (const dir of [-1, 1] as const) {
        let free = 0, lane = 0, stop = false, stopLane = false;
        for (let d = 0; d < DEPTH; d++) {
          const off = dir < 0 ? -1 - d : d;
          const col = axis === 0 ? x * S + a : x * S + off, row = axis === 0 ? y * S + off : y * S + a;
          const o = at(col, row);
          if (o === undefined) {
            // Land nobody planned: the course is written before the place.
            if (!stop) free++;
            if (!stopLane) lane++;
            continue;
          }
          if (o === Occ.Hard) stop = stopLane = true;
          if (o === Occ.Lane) stop = true;
          if (!stop) free++;
          if (!stopLane) lane++;
          if (o === Occ.Water && !stopLane) water = true;
          if (o === Occ.Thing && !stopLane) th = true;
        }
        w += free;
        wl += lane;
      }
      width = Math.min(width, w);
      laned = Math.min(laned, wl);
    }
    b = { seen, width, laned, water, things: th, wet };
    borderMemo.set(key, b);
    return b;
  };

  // The borders of the seen land: between two planned places, and on its rim.
  const klass = (w: number) => (w >= 8 ? 'piena' : w >= 6 ? 'media' : w >= 4 ? 'stretta' : w >= 2 ? 'corsia' : 'chiusa');
  /** A border whose line lies on water for half its length or more: no street stands there, a bridge at most. */
  const sea = (b: Border) => b.wet * 2 >= S;
  const klassOf = (b: Border, pick: (b: Border) => number) => (sea(b) ? 'acqua' : klass(pick(b)));
  const KLASSES = ['piena', 'media', 'stretta', 'corsia', 'chiusa', 'acqua'] as const;
  const tally = (list: Border[], pick: (b: Border) => number) => Object.fromEntries(KLASSES.map((c) => [c, list.filter((b) => klassOf(b, pick) === c).length])) as Record<(typeof KLASSES)[number], number>;
  const inner: Border[] = [], rim: Border[] = [];
  const xs = chunks.map((c) => c.cx), ys = chunks.map((c) => c.cy);
  const x0 = Math.min(...xs) - 1, x1 = Math.max(...xs) + 2, y0 = Math.min(...ys) - 1, y1 = Math.max(...ys) + 2;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++)
      for (const axis of [0, 1] as const) {
        const b = borderAt(x, y, axis);
        if (b.seen === 2) inner.push(b);
        else if (b.seen === 1) rim.push(b);
      }
  const tell = (label: string, list: Border[]) => {
    const w = tally(list, (b) => b.width), l = tally(list, (b) => b.laned);
    const dry = list.filter((b) => !sea(b)).length;
    const line = (t: Record<string, number>) => KLASSES.map((c) => (c === 'acqua' ? `; sull'acqua ${t[c]}` : `${c} ${t[c]} (${pct(t[c]!, dry)})`)).join(', ').replace(', ;', ';');
    console.log(`${label}: ${list.length}; larghezza libera oggi → ${line(w)}`);
    const some = list.filter((b) => !sea(b));
    console.log(`    contando i vicoli di bordo dei complessi come sede → ${line(l)}; all'asciutto: con un ponte da fare ${some.filter((b) => b.wet > 0).length}, con cose da spostare ${some.filter((b) => b.things).length}`);
    return { borders: list.length, dry, width: w, laned: l, bridges: some.filter((b) => b.wet > 0).length, things: some.filter((b) => b.things).length };
  };
  console.log(`cose solide sul suolo libero dei luoghi: ${things}`);
  console.log(`(piena: 8 caselle o più, la via doppia; media 6-7; stretta 4-5, la via di T679; corsia 2-3; chiusa: meno di 2; sull'acqua: la linea del confine è acqua per metà o più; le percentuali sui confini all'asciutto)`);
  const result: Record<string, unknown> = { places: loaded };
  result.inner = tell('confini fra due luoghi già pianificati', inner);
  result.rim = tell("confini sull'orlo della terra vista (un lato solo pianificato)", rim);

  // The spans between the nodes of the wards that touch seen land: along the lattice of the borders.
  const dryCorner = (x: number, y: number) => ![[-1, -1], [0, -1], [-1, 0], [0, 0]].some(([dx, dy]) => liquid(x * S + dx!, y * S + dy!));
  const wards = new Map<string, Ward>();
  for (const ch of chunks)
    for (const [dx, dy] of [[0, 0], [WARD_SPACING, 0], [-WARD_SPACING, 0], [0, WARD_SPACING], [0, -WARD_SPACING]] as const) {
      const w = wardOf(cfg.seed, ch.cx + dx, ch.cy + dy);
      if (wards.has(`${w.i},${w.j}`)) continue;
      const corners: Array<[number, number]> = [];
      for (let y = w.j * WARD_SPACING; y < (w.j + 1) * WARD_SPACING; y++) for (let x = w.i * WARD_SPACING; x < (w.i + 1) * WARD_SPACING; x++) corners.push([x, y]);
      corners.sort((p, q) => (p[0] - w.cx) ** 2 + (p[1] - w.cy) ** 2 - ((q[0] - w.cx) ** 2 + (q[1] - w.cy) ** 2) || p[1] - q[1] || p[0] - q[0]);
      const corner = corners.find(([x, y]) => dryCorner(x, y));
      if (corner) wards.set(`${w.i},${w.j}`, { ...w, cx: corner[0], cy: corner[1] });
    }
  /** The borders of a route from a corner to another: along x first, or along y first. */
  const route = (a: Ward, b: Ward, first: boolean): Border[] => {
    const list: Border[] = [];
    const along = (xa: number, xb: number, y: number) => {
      for (let x = Math.min(xa, xb); x < Math.max(xa, xb); x++) list.push(borderAt(x, y, 0));
    };
    const down = (ya: number, yb: number, x: number) => {
      for (let y = Math.min(ya, yb); y < Math.max(ya, yb); y++) list.push(borderAt(x, y, 1));
    };
    if (first) (along(a.cx, b.cx, a.cy), down(a.cy, b.cy, b.cx));
    else (down(a.cy, b.cy, a.cx), along(a.cx, b.cx, b.cy));
    return list;
  };
  /** The widest way between two corners over the lattice of the borders, within their box grown by `MARGIN` places: its narrowest border and its length. */
  const MARGIN = 3;
  const widest = (a: Ward, b: Ward, pick: (bd: Border) => number): { width: number; length: number } => {
    const bx0 = Math.min(a.cx, b.cx) - MARGIN, bx1 = Math.max(a.cx, b.cx) + MARGIN, by0 = Math.min(a.cy, b.cy) - MARGIN, by1 = Math.max(a.cy, b.cy) + MARGIN;
    let best = { width: 0, length: 0 };
    // The widest first: for each threshold from the full width down, the shortest way of borders at least that wide.
    for (const need of [8, 6, 4, 2]) {
      const dist = new Map<string, number>([[`${a.cx},${a.cy}`, 0]]);
      const queue: Array<[number, number]> = [[a.cx, a.cy]];
      for (let q = 0; q < queue.length; q++) {
        const [x, y] = queue[q]!;
        const d = dist.get(`${x},${y}`)!;
        const next: Array<[number, number, Border]> = [
          [x + 1, y, borderAt(x, y, 0)],
          [x - 1, y, borderAt(x - 1, y, 0)],
          [x, y + 1, borderAt(x, y, 1)],
          [x, y - 1, borderAt(x, y - 1, 1)],
        ];
        for (const [nx, ny, bd] of next) {
          if (nx < bx0 || nx > bx1 || ny < by0 || ny > by1 || sea(bd) || pick(bd) < need || dist.has(`${nx},${ny}`)) continue;
          dist.set(`${nx},${ny}`, d + 1);
          queue.push([nx, ny]);
        }
      }
      const got = dist.get(`${b.cx},${b.cy}`);
      if (got !== undefined) {
        best = { width: need, length: got };
        break;
      }
    }
    return best;
  };
  const spans: Array<{ direct: number; directLaned: number; round: number; roundLaned: number; length: number; roundLength: number; seen: number }> = [];
  for (const w of wards.values())
    for (const [di, dj] of [[1, 0], [0, 1]] as const) {
      const o = wards.get(`${w.i + di},${w.j + dj}`);
      if (!o) continue;
      const routes = [true, false].map((first) => route(w, o, first));
      const seen = Math.max(...routes.map((r) => r.filter((b) => b.seen > 0).length));
      if (!seen) continue;
      /** A route by its narrowest border on dry land; -1 where it lies on water for two borders in a row (a bridge longer than a road builds). */
      const routeWidth = (r: Border[], pick: (bd: Border) => number) => {
        for (let i = 1; i < r.length; i++) if (sea(r[i]!) && sea(r[i - 1]!)) return -1;
        const dryOnes = r.filter((bd) => !sea(bd));
        return dryOnes.length ? Math.min(...dryOnes.map(pick)) : 8;
      };
      const narrow = (pick: (bd: Border) => number) => Math.max(...routes.map((r) => routeWidth(r, pick)));
      const length = routes[0]!.length;
      const round = widest(w, o, (bd) => bd.width), roundLaned = widest(w, o, (bd) => bd.laned);
      const direct = narrow((bd) => bd.width), directLaned = narrow((bd) => bd.laned);
      spans.push({ direct, directLaned, round: Math.max(direct, round.width || -1), roundLaned: Math.max(directLaned, roundLaned.width || -1), length, roundLength: roundLaned.width > Math.max(0, directLaned) ? roundLaned.length : length, seen });
    }
  const spanKlass = (w: number) => (w < 0 ? 'acqua' : klass(w));
  const spanTally = (pick: (s: (typeof spans)[number]) => number) => Object.fromEntries(KLASSES.map((c) => [c, spans.filter((s) => spanKlass(pick(s)) === c).length]));
  const spanLine = (t: Record<string, number>) => KLASSES.map((c) => `${c} ${t[c]}`).join(', ');
  console.log(`tratte fra i nodi di due contrade vicine che toccano terra vista: ${spans.length}`);
  console.log(`    sul tracciato diritto (il migliore dei due a gomito): ${spanLine(spanTally((s) => s.direct))}; contando i vicoli dei complessi: ${spanLine(spanTally((s) => s.directLaned))}`);
  console.log(`    col giro più largo entro ${MARGIN} luoghi: ${spanLine(spanTally((s) => s.round))}; contando i vicoli dei complessi: ${spanLine(spanTally((s) => s.roundLaned))}`);
  const longer = spans.filter((s) => s.roundLength > s.length);
  console.log(`    tratte che il giro allunga: ${longer.length} su ${spans.length}, in media di ${(longer.reduce((n, s) => n + (s.roundLength - s.length), 0) / Math.max(1, longer.length)).toFixed(1)} confini (un confine sono ${S} caselle)`);
  result.spans = { count: spans.length, direct: spanTally((s) => s.direct), directLaned: spanTally((s) => s.directLaned), round: spanTally((s) => s.round), roundLaned: spanTally((s) => s.roundLaned), longer: longer.length };

  // The map: the seen land by what stands on it, every border by the width a course has on it today.
  const folder = opt('--foto');
  if (folder) {
    const P = 3, lo = [(x0 - 1) * S, (y0 - 1) * S] as const, wpx = (x1 - x0 + 2) * S, hpx = (y1 - y0 + 2) * S;
    const data = new Uint8ClampedArray(wpx * P * hpx * P * 4);
    const put = (col: number, row: number, c: readonly [number, number, number]) => {
      const x = col - lo[0], y = row - lo[1];
      if (x < 0 || y < 0 || x >= wpx || y >= hpx) return;
      for (let dy = 0; dy < P; dy++) for (let dx = 0; dx < P; dx++) data.set([c[0], c[1], c[2], 255], ((y * P + dy) * wpx * P + x * P + dx) * 4);
    };
    const GROUND: Record<number, readonly [number, number, number]> = { [Occ.Free]: [206, 214, 178], [Occ.Water]: [112, 158, 204], [Occ.Hard]: [78, 74, 72], [Occ.Thing]: [150, 110, 60], [Occ.Lane]: [164, 160, 156] };
    for (let row = lo[1]; row < lo[1] + hpx; row++)
      for (let col = lo[0]; col < lo[0] + wpx; col++) {
        const o = at(col, row);
        put(col, row, o === undefined ? (liquid(col, row) ? [196, 214, 232] : [238, 240, 228]) : GROUND[o]!);
      }
    const LINE: Record<string, readonly [number, number, number]> = { piena: [40, 170, 70], media: [150, 200, 40], stretta: [240, 200, 30], corsia: [240, 130, 30], chiusa: [215, 40, 40] };
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++)
        for (const axis of [0, 1] as const) {
          const b = borderAt(x, y, axis);
          if (!b.seen) continue;
          if (sea(b)) continue;
          const c = LINE[klass(b.laned)]!;
          for (let a = 1; a < S - 1; a++) for (const off of [-1, 0]) put(axis === 0 ? x * S + a : x * S + off, axis === 0 ? y * S + off : y * S + a, c);
        }
    for (const w of wards.values()) for (let dy = -2; dy < 2; dy++) for (let dx = -2; dx < 2; dx++) put(w.cx * S + dx, w.cy * S + dy, [255, 255, 255]);
    await fs.mkdir(folder, { recursive: true });
    await fs.writeFile(path.join(folder, `bordi-${name}.png`), png({ w: wpx * P, h: hpx * P, data }));
    console.log(`    carta: ${path.join(folder, `bordi-${name}.png`)}`);
  }
  return result;
}

// ------------------------------------------------------------------------------------------------------------------- what is left for lots

async function lots(dir: string): Promise<Record<string, unknown>> {
  const { k, cfg, name } = await world(dir, false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const kk = k as any;
  const S = k.config.chunkSize;
  const pal = k.palette as Record<string, TerrainDef>;
  const pathCode: string = kk.pathCode();
  const samples = Number(opt('--campioni') ?? 24);
  const envs = Object.entries(k.content.layouts).filter(([, def]) => settles(def));
  console.log(`\n# ${name} (seme ${cfg.seed}): ${envs.length} ambienti abitati (${envs.map(([, d]) => d.name).join(', ')})`);
  // Drafts of the world's own land, far from what is planned: the first `samples` that are mostly land one walks on.
  const drafts: Array<{ cx: number; cy: number; rows: string[] }> = [];
  for (let n = 0; drafts.length < samples && n < samples * 40; n++) {
    const cx = 37 + ((n * 7) % 61), cy = -29 + ((n * 13) % 53);
    const d = String(kk.genDraft(cx, cy));
    let land = 0;
    for (const c of d) if (pal[c] && pal[c]!.layer !== 'liquid' && !pal[c]!.solid) land++;
    if (land >= 0.85 * S * S) drafts.push({ cx, cy, rows: Array.from({ length: S }, (_, y) => d.slice(y * S, (y + 1) * S)) });
  }
  /** The band a course keeps along the borders of a place: `depth` tiles on the sides said (west, east, north, south). */
  const band = (depth: number, sides: readonly [boolean, boolean, boolean, boolean]): Set<number> => {
    const out = new Set<number>();
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if ((sides[0] && x < depth) || (sides[1] && x >= S - depth) || (sides[2] && y < depth) || (sides[3] && y >= S - depth)) out.add(y * S + x);
    return out;
  };
  const ALL = [true, true, true, true] as const, TWO = [true, false, true, false] as const;
  const variants: Array<{ label: string; apron?: Set<number> }> = [
    { label: 'oggi (nessuna fascia)' },
    { label: 'fascia 2 sui quattro lati (la via di T679)', apron: band(2, ALL) },
    { label: 'fascia 3 sui quattro lati', apron: band(3, ALL) },
    { label: 'fascia 4 sui quattro lati (la via doppia)', apron: band(4, ALL) },
    { label: 'fascia 4 su due lati (una via ogni due confini)', apron: band(4, TWO) },
    { label: 'fascia 6 su due lati (un viale ogni due confini)', apron: band(6, TWO) },
  ];
  const result: Record<string, unknown> = {};
  for (const v of variants) {
    const t = { places: 0, failed: 0, lots: 0, large: 0, huge: 0, small: 0, odd: 0, withLarge: 0, none: 0, floor: 0, stranded: 0 };
    for (const [, def] of envs)
      for (const d of drafts) {
        t.places++;
        let r: ReturnType<typeof layout>;
        try {
          r = layout(d.rows, pal, { cx: d.cx, cy: d.cy, seed: cfg.seed, pathCode, vpt: STRUCTURE_VPT, swim: true, program: def.program, ...(v.apron ? { apron: v.apron } : {}) });
        } catch {
          t.failed++;
          continue;
        }
        let large = false;
        for (const lot of r.lots) {
          const w = lot.x1 - lot.x0 + 1, h = lot.y1 - lot.y0 + 1;
          t.lots++;
          t.floor += lot.floor.length;
          if (Math.min(w, h) >= 10) t.huge++;
          if (Math.min(w, h) >= LARGE_LOT) (t.large++, (large = true));
          else if (Math.max(w, h) < SMALL_LOT) t.small++;
          else t.odd++;
          // A lot in the band is one the program was not kept from: none should be.
          if (v.apron && lot.floor.some((i) => v.apron!.has(i))) t.stranded++;
        }
        if (large) t.withLarge++;
        if (!r.lots.length) t.none++;
      }
    const ok = t.places - t.failed;
    console.log(`${v.label}: ${ok} luoghi stesi${t.failed ? ` (${t.failed} programmi falliti)` : ''}; lotti ${t.lots} (${(t.lots / Math.max(1, ok)).toFixed(2)} a luogo), che reggono una Grande ${t.large} (di cui un'Enorme ${t.huge}), casette ${t.small}, né l'una né l'altra ${t.odd}; luoghi con un lotto da Grande ${t.withLarge} (${pct(t.withLarge, ok)}), senza nessun lotto ${t.none} (${pct(t.none, ok)}); pavimento interno ${(t.floor / Math.max(1, ok)).toFixed(1)} caselle a luogo${t.stranded ? `; lotti nella fascia ${t.stranded}` : ''}`);
    result[v.label] = t;
  }
  return result;
}

// --------------------------------------------------------------------------------------------------------------------------- the massings

function massings(): Record<string, unknown> {
  const files = bundledFiles;
  const mods = complexModules(files);
  const seeds = Number(opt('--semi') ?? 12), woven = Number(opt('--tessuti') ?? 2);
  const today = { lot: GROUND_BAYS.lot, block: GROUND_BAYS.block };
  const sizes: Record<'lot' | 'block', number[]> = { lot: [today.lot, today.lot - 1, today.lot - 2], block: [today.block, today.block - 1, today.block - 2] };
  const result: Record<string, unknown> = {};
  const grounds = GROUND_BAYS as Record<'lot' | 'block', number>;
  for (const mod of mods) {
    const mf = moduleFiles(files, mod.dir);
    for (const spec of mod.massings) {
      if (spec.body) continue;
      for (const n of sizes[spec.ground]) {
        grounds[spec.ground] = n;
        const quarters = mod.quarters.filter((q) => q.band === undefined && (q.massings[spec.name] ?? 0) > 0).map((q) => q.name);
        let ran = 0, threw = 0, buildings = 0, built = 0, ringBuilt = 0, ringBays = 0, storeys = 0;
        const why: Record<string, number> = {};
        for (let s = 1; s <= seeds; s++) {
          try {
            const { massing, buildings: bs } = runMassing(mod, spec, mf[mod.dir + spec.program]!, s, 10_000, quarterOf(mod, quarters.length ? quarters[s % quarters.length] : undefined));
            ran++;
            buildings += bs.length;
            storeys += bs.reduce((a, b) => a + b.storeys, 0);
            for (let y = 0; y < massing.Y; y++)
              for (let x = 0; x < massing.X; x++) {
                const ring = x === 0 || y === 0 || x === massing.X - 1 || y === massing.Y - 1;
                const has = massing.building(x, y) >= 0;
                if (has) built++;
                if (ring) (ringBays++, has && ringBuilt++);
              }
          } catch (e) {
            threw++;
            const m = (e as Error).message.replace(/\d+/g, 'n').slice(0, 60);
            why[m] = (why[m] ?? 0) + 1;
          }
        }
        // A few woven whole, without their underground (what stands over the ground is the same).
        let wove = 0, late = 0, failed = 0, ms = 0;
        for (let s = 1; s <= woven; s++) {
          const t0 = performance.now();
          try {
            const r = buildComplex(mod, mf, spec.name, s, { under: false, ...(quarters.length ? { quarter: quarters[s % quarters.length]! } : {}) });
            wove++;
            if ((r.info as { late?: boolean }).late) late++;
          } catch {
            failed++;
          }
          ms += performance.now() - t0;
        }
        grounds[spec.ground] = today[spec.ground];
        const label = `${mod.setting}/${spec.name} su ${n} × ${n} vani${n === today[spec.ground] ? ' (oggi)' : ''}`;
        console.log(`${label}: masse fatte ${ran} su ${seeds}${threw ? ` (${Object.entries(why).map(([m, c]) => `${c}× ${m}`).join('; ')})` : ''}; edifici ${(buildings / Math.max(1, ran)).toFixed(1)} a massa, piani ${(storeys / Math.max(1, buildings)).toFixed(1)} a edificio, vani costruiti ${(built / Math.max(1, ran)).toFixed(1)}; nell'anello di bordo ${ringBuilt} vani costruiti su ${ringBays}; tessuti ${wove} su ${woven}${late ? ` (${late} in ritardo)` : ''}${failed ? `, falliti ${failed}` : ''}, ${(ms / Math.max(1, woven) / 1000).toFixed(1)} s`);
        result[label] = { ran, threw, buildings, storeys, built, ringBuilt, ringBays, wove, failed, late, why };
      }
    }
  }
  return result;
}

async function main(): Promise<void> {
  if (args.includes('--libreria')) for (const dir of dirs) report[path.basename(dir)] = await library(path.resolve(dir));
  else if (args.includes('--bordi')) for (const dir of dirs) report[path.basename(dir)] = await borders(path.resolve(dir));
  else if (args.includes('--lotti')) for (const dir of dirs) report[path.basename(dir)] = await lots(path.resolve(dir));
  else if (args.includes('--masse')) report.masse = massings();
  else console.log('uso: --libreria | --bordi | --lotti universes/<nome>…, oppure --masse');
  const out = opt('--json');
  if (out) {
    await fs.mkdir(path.dirname(path.resolve(out)), { recursive: true });
    await fs.writeFile(out, `${JSON.stringify(report, null, 1)}\n`);
  }
  process.exit(0);
}

await main();
