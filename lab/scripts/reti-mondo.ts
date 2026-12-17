// T679: where the physical networks of a world break, are blocked or never appear, in the universes on disk (copies, never the originals);
// offline, without calls, writing nothing in them:
//   npx vite-node lab/scripts/reti-mondo.ts -- universes/<nome>… [--vicoli] [--esempi 6] [--json <file>]
// Every universe is read as the browser takes it (`prepareUniverse`, a kernel on the local models), every place of its maps reloaded from its
// plan (`reloadPlanned`: never planned anew). Then, from the tiles the world has:
//   A. the ways on the ground: the layout's path code and whether it is a road by its name (`streetOf`), the sidewalk, the lines (`align`),
//      what is dug (`cut`); the stretches of each (cells joined by their sides across the places): how many, how long, how many places the
//      longest spans; what a way does at a border between two places (it goes on, it ends on ground one walks, it ends on something solid);
//      the gates (one tile an edge, from a hash of the edge): whether the two sides are both road, and how far the two gates of a place that
//      face each other are (the jog a road through the place must make); the slope between two tiles of a way side by side;
//      what stands on the roadway and on the sidewalk; the doors of the lots that look on a way;
//   B. the networks under the ground (`undernet.ts`): the lines the seed draws over the places the universe has, the complexes the world
//      built, the piece each receives, the underpasses between them, and how much of the drawn lines is dug;
//   C. the vehicles and what goes on rails: the modules whose name says a rail vehicle and what `vehicleMediumIn` makes of them, the
//      structures that are stations, the vehicles the world has;
//   D. with --vicoli (slow: it weaves every complex as the world does, a block takes 10-40 s): the open bays on the ground of each complex
//      (streets, lanes, yards, gardens) the kernel's walk reaches from outside on foot, only with the world's jump (as the complex's own proof
//      walks) or never; the props dressed with a model, left empty, kept; and where a model stands in the middle of a bay of passage;
//   E. with --vicoli: every complex in its world, the forms of what stands on its places made as the world makes them, then the wanderer's
//      own collision from the tiles the networks of its places reach: the open bays the wanderer gets to, those a person of the world gets
//      to (a wider body), and what the edge of its lot looks on.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { bundledFiles } from '../../src/kernel/bundle';
import { prepareUniverse } from '../../src/kernel/universes';
import { readConfig } from '../../src/kernel/universe';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { LEVEL } from '../../src/kernel/relief';
import { STEP } from '../../src/kernel/network';
import { defaultCodes } from '../../src/kernel/stamps';
import { isRoad, streetOf } from '../../src/kernel/streets';
import { isLine, lineLook } from '../../src/kernel/align';
import { cutOf } from '../../src/kernel/cut';
import { crossingOf, isVoid } from '../../src/kernel/nature';
import { gates } from '../../src/kernel/layout';
import { lineAt, underPiece, underpassesBetween, UNDER_NET, UNDER_NETS, type UnderNet } from '../../src/kernel/undernet';
import { blockLot, blockPlaces, readBlocks, sideOf, type Block } from '../../src/kernel/block';
import { vehicleMediumIn } from '../../src/kernel/vehicleclaim';
import { isComplexModel } from '../../src/kernel/complex';
import { underNetsOf } from '../../src/kernel/complexunder';
import { BAY, BODY_H, BRICK_VPT } from '../../src/kernel/bricks';
import { BODY_R, complexGround, runForm, toLocal, walkIn, type Ground } from '../../src/kernel/forms';
import type { ChunkRecord, ChunkStore } from '../../src/kernel/chunks';
import type { TerrainDef } from '../../src/kernel/types';

const args = process.argv.filter((a) => a !== '--').slice(2);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const shown = Number(opt('--esempi') ?? 6);
const lanes = args.includes('--vicoli');
// T697: only the forms (part D), without the walk in the world (part E, the slow one).
const formsOnly = args.includes('--senza-mondo');
const dirs = args.filter((a, i) => !a.startsWith('--') && !['--esempi', '--json'].includes(args[i - 1] ?? ''));
const report: Record<string, unknown> = {};

const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(1)} %` : '—');
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

for (const dir of dirs) report[path.basename(dir)] = await measure(path.resolve(dir));
const out = opt('--json');
if (out) await fs.writeFile(out, JSON.stringify(report, null, 1));
process.exit(0);

async function measure(dir: string): Promise<Record<string, unknown>> {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: dir, encoding: 'utf8', maxBuffer: 1e9 }).split('\0').filter(Boolean);
  const raw: Record<string, string> = {};
  for (const p of tracked) if (!p.startsWith('maps/') && !p.startsWith('.')) raw[p] = await fs.readFile(path.join(dir, p), 'utf8');
  const up = prepareUniverse(raw, bundledFiles);
  const cfg = readConfig(up.files).config;
  const store: ChunkStore = {
    async load(key) {
      const t = await fs.readFile(path.join(dir, 'maps', `${key.replace(/[:,]/g, '_')}.json`), 'utf8').catch(() => undefined);
      return t ? (JSON.parse(t) as ChunkRecord) : undefined;
    },
    async save() {},
    async clear() {},
  };
  const k = await Kernel.boot({ files: up.files, store: memoryStore(), ai: new MockAiModels(), chunks: store });
  const maps = (await fs.readdir(path.join(dir, 'maps'))).filter((f) => f.endsWith('.json'));
  const places = maps.map((f) => /_(-?\d+)_(-?\d+)\.json$/.exec(f)).filter((m): m is RegExpExecArray => !!m).map((m) => [Number(m[1]), Number(m[2])] as const);
  let loaded = 0;
  for (const [cx, cy] of places) if (await k.reloadPlanned(cx, cy)) loaded++;
  const name = path.basename(dir);
  console.log(`\n# ${name} (seme ${cfg.seed}, kernel ${up.files['universe.json'] ? (JSON.parse(up.files['universe.json']) as { kernel?: string }).kernel : '?'}, rilievo ${k.nature().relief ?? 'collinare'}, ${k.nature().geography ?? 'continente'}): ${loaded} luoghi caricati su ${places.length} piani`);
  const S = k.config.chunkSize;
  const pal = k.palette as Record<string, TerrainDef>;
  const chunks = [...k.chunks.values()].filter((ch) => ch.stage === 'planned');
  const has = new Map(chunks.map((ch) => [ch.key, ch] as const));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const kk = k as any;
  const pathCode: string = kk.pathCode();
  const base = defaultCodes(pal, pathCode).ground;
  const result: Record<string, unknown> = { places: loaded };

  // --- A. The ways on the ground ---------------------------------------------------------------------------------------------------------
  const street = Object.values(k.content.layouts).map((def) => streetOf(pal, pathCode, base, def)).find((s) => s);
  const walkable = (c: string | undefined) => !!c && pal[c]?.solid === false;
  const roadCodes = new Set(Object.keys(pal).filter((c) => isRoad(pal[c], c)));
  const sideCodes = new Set(Object.keys(pal).filter((c) => /marciapied|\bsidewalks?\b|\bpavements?\b|footpath|\bkerb|\bcurbs?\b/.test(fold(`${pal[c]?.name ?? ''} ${pal[c]?.id ?? ''}`)) && walkable(c)));
  const lineCodes = new Map(Object.keys(pal).filter((c) => isLine(pal[c], c)).map((c) => [c, lineLook(pal[c]!, c)] as const));
  const railCodes = new Set([...lineCodes].filter(([, kind]) => kind === 'rails').map(([c]) => c));
  const cutCodes = Object.keys(pal).filter((c) => cutOf(pal[c], c) > 0);
  const say = (codes: Iterable<string>) => [...codes].map((c) => `"${c}" ${pal[c]?.name}${pal[c]?.solid ? ' (solido)' : ''}`).join(', ') || 'nessuno';
  console.log(`## A. Le vie in superficie`);
  console.log(`la via del layout: "${pathCode}" ${pal[pathCode]?.name} (${roadCodes.has(pathCode) ? 'una strada per il suo nome' : 'non una strada: un sentiero, nessuna strada larga'}); il suolo di base "${base}" ${pal[base]?.name}`);
  console.log(`la strada larga: ${street ? `${street.width} caselle, marciapiede ${street.sidewalk ? `"${street.sidewalk}" ${pal[street.sidewalk]?.name}` : 'nessuno'}` : 'nessuna'}`);
  console.log(`terreni che sono strade per il nome: ${say(roadCodes)}; marciapiedi: ${say(sideCodes)}`);
  console.log(`linee (align: line): ${[...lineCodes].map(([c, kind]) => `"${c}" ${pal[c]?.name} (${kind}${pal[c]?.solid ? ', solido' : ''})`).join(', ') || 'nessuna'}; terreni che si scavano (cut): ${say(cutCodes)}`);

  const tile = (col: number, row: number) => k.tileAt(col, row);
  const planned = (col: number, row: number) => has.has(`${Math.floor(col / S)},${Math.floor(row / S)}`);
  const lv = (col: number, row: number) => Math.round(k.groundAt(col + 0.5, row + 0.5) / LEVEL);
  const DIRS: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  /** The stretches of a set of codes: cells joined by their sides, across the places. */
  const stretches = (codes: ReadonlySet<string>) => {
    const seen = new Set<string>();
    const list: Array<{ tiles: number; places: Set<string>; at: [number, number]; ends: number }> = [];
    for (const ch of chunks)
      for (let i = 0; i < S * S; i++) {
        const col = ch.cx * S + (i % S), row = ch.cy * S + Math.floor(i / S);
        if (seen.has(`${col},${row}`) || !codes.has(tile(col, row) ?? '')) continue;
        const part = { tiles: 0, places: new Set<string>(), at: [col, row] as [number, number], ends: 0 };
        const queue: Array<[number, number]> = [[col, row]];
        seen.add(`${col},${row}`);
        while (queue.length) {
          const [c, r] = queue.pop()!;
          part.tiles++;
          part.places.add(`${Math.floor(c / S)},${Math.floor(r / S)}`);
          let same = 0;
          for (const [dc, dr] of DIRS) {
            const nc = c + dc, nr = r + dr;
            if (!codes.has(tile(nc, nr) ?? '')) continue;
            same++;
            if (seen.has(`${nc},${nr}`)) continue;
            seen.add(`${nc},${nr}`);
            queue.push([nc, nr]);
          }
          if (same <= 1) part.ends++;
        }
        list.push(part);
      }
    return list.sort((a, b) => b.tiles - a.tiles);
  };
  const tell = (label: string, codes: ReadonlySet<string>) => {
    if (!codes.size) return undefined;
    const list = stretches(codes);
    const cells = list.reduce((n, p) => n + p.tiles, 0);
    const withIt = new Set(list.flatMap((p) => [...p.places]));
    const one = list.filter((p) => p.places.size === 1).length;
    const top = list.slice(0, 3).map((p) => `${p.tiles} caselle in ${p.places.size} luoghi`).join('; ');
    console.log(`${label}: ${cells} caselle in ${withIt.size} luoghi su ${chunks.length}; ${list.length} tratti, ${one} (${pct(one, list.length)}) dentro un luogo solo; i più lunghi: ${top || '—'}`);
    return { cells, places: withIt.size, stretches: list.length, inOnePlace: one, longest: list.slice(0, 3).map((p) => ({ tiles: p.tiles, places: p.places.size })) };
  };
  // The ways of the layout: the code its paths are dug with, and every road by its name.
  const wayCodes = new Set([...roadCodes, pathCode]);
  result.paths = tell(`la via del layout "${pathCode}"`, new Set([pathCode]));
  result.roads = tell('strade', roadCodes);
  result.sidewalks = tell('marciapiedi', sideCodes);
  for (const [c, kind] of lineCodes) result[`line:${c}`] = tell(`linea "${c}" ${pal[c]?.name} (${kind})`, new Set([c]));

  // What a way does at the border of two places: each pair of tiles that face across an edge both places have.
  const border = (codes: ReadonlySet<string>) => {
    let on = 0, off = 0, solid = 0, lone = 0;
    for (const ch of chunks)
      for (const [dc, dr] of [[1, 0], [0, 1]] as const) {
        if (!has.has(`${ch.cx + dc},${ch.cy + dr}`)) {
          // A way that arrives at an edge the universe has no place beyond: not counted, the world goes on there.
          continue;
        }
        for (let a = 0; a < S; a++) {
          const col = dc ? ch.cx * S + S - 1 : ch.cx * S + a, row = dr ? ch.cy * S + S - 1 : ch.cy * S + a;
          const here = tile(col, row), there = tile(col + dc, row + dr);
          const h = codes.has(here ?? ''), t = codes.has(there ?? '');
          if (h && t) on++;
          else if (h || t) {
            const other = h ? there : here;
            if (walkable(other)) off++;
            else solid++;
            lone++;
          }
        }
      }
    return { on, off, solid, lone };
  };
  const tellBorder = (label: string, codes: ReadonlySet<string>) => {
    if (!codes.size) return undefined;
    const b = border(codes);
    const all = b.on + b.lone;
    console.log(`${label} sul bordo fra due luoghi: ${all} caselle arrivano al bordo; ${b.on} (${pct(b.on, all)}) continuano dall'altra parte, ${b.off} finiscono su suolo che si cammina, ${b.solid} contro qualcosa di solido`);
    return b;
  };
  result.pathBorders = tellBorder(`la via del layout "${pathCode}"`, new Set([pathCode]));
  result.roadBorders = tellBorder('strade', roadCodes);
  result.sidewalkBorders = tellBorder('marciapiedi', sideCodes);
  if (railCodes.size) result.railBorders = tellBorder('binari', railCodes);

  // The gates: the tile of each edge both places share, what it is on the two sides; the jog between the two gates that face each other.
  let gatePairs = 0, bothRoad = 0, oneRoad = 0, noRoad = 0, gateSolid = 0, gateWater = 0, gateVoid = 0, bothWay = 0;
  const swum = (c: string | undefined) => !!c && crossingOf(pal[c]) === 'swim';
  const jogs: number[] = [];
  let through = 0, throughPlaces = 0;
  for (const ch of chunks) {
    const block = k.blockOfPlace(ch.cx, ch.cy);
    const g = gates(ch.cx, ch.cy, S, cfg.seed);
    const cell = (i: number): [number, number] => [ch.cx * S + (i % S), ch.cy * S + Math.floor(i / S)];
    // West-east and north-south: the rows and the columns of the two gates that face each other (the kernel's own for a place of no block).
    if (!block) {
      jogs.push(Math.abs(Math.floor(g[0]! / S) - Math.floor(g[1]! / S)), Math.abs((g[2]! % S) - (g[3]! % S)));
      // A road through the place: the two gates that face each other joined by road tiles alone.
      for (const [a, b] of [[g[0]!, g[1]!], [g[2]!, g[3]!]] as const) {
        throughPlaces++;
        const [ac, ar] = cell(a), [bc, br] = cell(b);
        if (!wayCodes.has(tile(ac, ar) ?? '') || !wayCodes.has(tile(bc, br) ?? '')) continue;
        const seen = new Set<string>([`${ac},${ar}`]);
        const queue: Array<[number, number]> = [[ac, ar]];
        let found = false;
        while (queue.length && !found) {
          const [c, r] = queue.pop()!;
          for (const [dc, dr] of DIRS) {
            const nc = c + dc, nr = r + dr;
            if (Math.floor(nc / S) !== ch.cx || Math.floor(nr / S) !== ch.cy || seen.has(`${nc},${nr}`) || !wayCodes.has(tile(nc, nr) ?? '')) continue;
            if (nc === bc && nr === br) found = true;
            seen.add(`${nc},${nr}`);
            queue.push([nc, nr]);
          }
        }
        if (found) through++;
      }
    }
    // The east and the south gate, with the tile that faces it in the place beyond.
    for (const [i, dc, dr] of [[g[1]!, 1, 0], [g[3]!, 0, 1]] as const) {
      if (!has.has(`${ch.cx + dc},${ch.cy + dr}`) || block || k.blockOfPlace(ch.cx + dc, ch.cy + dr)) continue;
      const [c, r] = cell(i);
      const here = tile(c, r), there = tile(c + dc, r + dr);
      gatePairs++;
      const h = roadCodes.has(here ?? ''), t = roadCodes.has(there ?? '');
      if (h && t) bothRoad++;
      else if (h || t) oneRoad++;
      else noRoad++;
      if (wayCodes.has(here ?? '') && wayCodes.has(there ?? '')) bothWay++;
      if (isVoid(pal[here ?? '']) || isVoid(pal[there ?? ''])) gateVoid++;
      else if (swum(here) || swum(there)) gateWater++;
      else if (!walkable(here) || !walkable(there)) gateSolid++;
    }
  }
  const mean = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
  console.log(`varchi fra due luoghi (fuori dai blocchi): ${gatePairs}; strada (per il nome) da tutte e due le parti ${bothRoad} (${pct(bothRoad, gatePairs)}), da una sola ${oneRoad}, da nessuna ${noRoad}; la via del layout o una strada da tutte e due ${bothWay} (${pct(bothWay, gatePairs)}); varchi sull'acqua che si nuota ${gateWater}, sul vuoto ${gateVoid}, non camminabili da una parte ${gateSolid}`);
  console.log(`lo scarto fra i due varchi che si guardano in un luogo: in media ${mean(jogs).toFixed(1)} caselle (su ${S}), ${pct(jogs.filter((j) => j <= 1).length, jogs.length)} entro una casella, ${pct(jogs.filter((j) => j >= 5).length, jogs.length)} da 5 in su`);
  console.log(`traversate da varco a varco (ovest-est, nord-sud) fatte solo di caselle della via del layout o di strada: ${through} su ${throughPlaces} (${pct(through, throughPlaces)})`);
  result.gates = { pairs: gatePairs, bothRoad, oneRoad, noRoad, bothWay, water: gateWater, void: gateVoid, solid: gateSolid, meanJog: mean(jogs), through, throughOf: throughPlaces };

  // The slope along a way: the levels between two tiles of it side by side (a level is a quarter of a tile; the step is two).
  const slope = (label: string, codes: ReadonlySet<string>) => {
    if (!codes.size) return undefined;
    const by: Record<number, number> = {};
    let pairs = 0;
    for (const ch of chunks)
      for (let i = 0; i < S * S; i++) {
        const col = ch.cx * S + (i % S), row = ch.cy * S + Math.floor(i / S);
        if (!codes.has(tile(col, row) ?? '')) continue;
        for (const [dc, dr] of [[1, 0], [0, 1]] as const) {
          if (!planned(col + dc, row + dr) || !codes.has(tile(col + dc, row + dr) ?? '')) continue;
          pairs++;
          const d = Math.abs(lv(col, row) - lv(col + dc, row + dr));
          by[d] = (by[d] ?? 0) + 1;
        }
      }
    const over = Object.entries(by).filter(([d]) => Number(d) > STEP).reduce((n, [, c]) => n + c, 0);
    const sloped = Object.entries(by).filter(([d]) => Number(d) >= 1).reduce((n, [, c]) => n + c, 0);
    console.log(`pendenza lungo ${label}: ${pairs} coppie di caselle accanto; in piano ${pct(by[0] ?? 0, pairs)}, con un dislivello ${pct(sloped, pairs)} (1 livello = 25 % di pendenza: ${by[1] ?? 0}; 2 livelli = 50 %: ${by[2] ?? 0}), oltre il gradino ${over}`);
    return { pairs, by };
  };
  result.waySlope = slope('le vie del layout e le strade', wayCodes);
  if (railCodes.size) result.railSlope = slope('i binari', railCodes);

  // What stands on the roadway and on the sidewalk: the solid things of the world (not people, not vehicles) by the tile under them. Not
  // what stands inside a structure (within the box of its model's entry around its middle): a bed in a house whose lot has the road's code.
  const onWay: Record<string, Record<string, number>> = { road: {}, sidewalk: {}, rail: {} };
  const houses: Array<{ x: number; y: number; half: number }> = [];
  for (const id of k.ecs.query('structure', 'form', 'pos')) {
    const p = k.ecs.get(id, 'pos') as { x: number; y: number };
    const box = k.forms.entryTiles((k.ecs.get(id, 'form') as { model: string }).model);
    if (box) houses.push({ x: p.x, y: p.y, half: Math.max(box[0], box[1]) / 2 });
  }
  let solids = 0, indoors = 0;
  for (const id of k.ecs.query('pos', 'module')) {
    const pos = k.ecs.get(id, 'pos') as { x: number; y: number } | undefined;
    const mod = k.modules.get((k.ecs.get(id, 'module') as { id: string } | undefined)?.id ?? '')?.manifest;
    if (!pos || !mod || mod.persona || mod.vehicle || mod.physics?.solid !== true || k.ecs.has(id, 'structure')) continue;
    if (houses.some((h) => Math.abs(pos.x - h.x) <= h.half && Math.abs(pos.y - h.y) <= h.half)) {
      indoors++;
      continue;
    }
    const code = tile(Math.floor(pos.x), Math.floor(pos.y)) ?? '';
    solids++;
    const where = roadCodes.has(code) ? 'road' : sideCodes.has(code) ? 'sidewalk' : railCodes.has(code) ? 'rail' : undefined;
    if (where) onWay[where]![mod.name ?? mod.id] = (onWay[where]![mod.name ?? mod.id] ?? 0) + 1;
  }
  const count = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
  const top = (r: Record<string, number>) => Object.entries(r).sort((a, b) => b[1] - a[1]).slice(0, shown).map(([n, c]) => `${n} ×${c}`).join(', ');
  console.log(`cose solide del mondo fuori dalle strutture: ${solids} (dentro una struttura ${indoors}); sulla carreggiata ${count(onWay.road!)} (${top(onWay.road!) || '—'}); sul marciapiede ${count(onWay.sidewalk!)} (${top(onWay.sidewalk!) || '—'}); sui binari ${count(onWay.rail!)}`);
  result.things = { solids, indoors, road: count(onWay.road!), sidewalk: count(onWay.sidewalk!), rail: count(onWay.rail!) };

  // The doors of the lots: whether a road or a sidewalk lies within two tiles of each (a front on the street).
  let doors = 0, onStreet = 0, lots = 0, lotsOnStreet = 0;
  for (const ch of chunks)
    for (const lot of ch.lots) {
      lots++;
      let any = false;
      for (const d of lot.doors) {
        doors++;
        const col = ch.cx * S + (d % S), row = ch.cy * S + Math.floor(d / S);
        let near = false;
        for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2 && !near; dx++) near = wayCodes.has(tile(col + dx, row + dy) ?? '') || sideCodes.has(tile(col + dx, row + dy) ?? '');
        if (near) (onStreet++, (any = true));
      }
      if (any) lotsOnStreet++;
    }
  console.log(`lotti: ${lots}, con una porta entro due caselle da una via, da una strada o da un marciapiede ${lotsOnStreet} (${pct(lotsOnStreet, lots)}); porte ${doors}, di cui sulla strada ${onStreet}`);
  result.lots = { lots, lotsOnStreet, doors, onStreet };

  // The band along the borders of the places: what stands today within two and within three tiles of an edge (the ring of one is the draft's).
  for (const w of [2, 3]) {
    const band = { cells: 0, built: 0, solid: 0, water: 0, walked: 0 };
    let withBuilt = 0;
    for (const ch of chunks) {
      if (k.blockOfPlace(ch.cx, ch.cy)) continue;
      let built = 0;
      for (let i = 0; i < S * S; i++) {
        const x = i % S, y = Math.floor(i / S);
        if (Math.min(x, y, S - 1 - x, S - 1 - y) >= w) continue;
        const t = pal[ch.tiles[i] ?? ''];
        band.cells++;
        if (t?.indoor || t?.layer === 'wall' || t?.layer === 'door') (band.built++, built++);
        else if (t?.layer === 'liquid') band.water++;
        else if (t?.solid) band.solid++;
        else band.walked++;
      }
      if (built) withBuilt++;
    }
    const free = chunks.filter((ch) => !k.blockOfPlace(ch.cx, ch.cy)).length;
    console.log(`la fascia di ${w} caselle lungo i bordi (luoghi fuori dai blocchi): camminata ${pct(band.walked, band.cells)}, acqua ${pct(band.water, band.cells)}, terreno solido ${pct(band.solid, band.cells)}, muri e interni ${pct(band.built, band.cells)}; luoghi con un edificio nella fascia ${withBuilt} su ${free} (${pct(withBuilt, free)})`);
    result[`band${w}`] = { ...band, placesWithBuilt: withBuilt, places: free };
  }

  // --- B. The networks under the ground --------------------------------------------------------------------------------------------------
  console.log(`## B. Le reti del sottosuolo`);
  const blocks: Block[] = readBlocks((JSON.parse(up.files['world/state.json'] ?? '{}') as { blocks?: unknown }).blocks);
  // Only a world that builds complexes has networks under the ground, and only those the set of its underground digs (T614).
  const mod = k.config.complexes === true ? k.complexModule() : undefined;
  const digs = underNetsOf(mod?.under);
  const nets = { sewer: !!mod?.under && digs.sewer, metro: !!mod?.under && digs.metro };
  console.log(`il modulo dei complessi: ${mod ? `${mod.setting} (${mod.massings.length} masse; il suo sottosuolo scava: fogne ${nets.sewer ? 'sì' : 'no'}, metropolitana ${nets.metro ? 'sì' : 'no'})` : 'nessuno: il mondo non costruisce complessi, e nessuna rete del sottosuolo vi si scava'}; complessi del mondo: ${blocks.length} (${blocks.filter((b) => sideOf(b) === 1).length} su un lotto, ${blocks.filter((b) => sideOf(b) > 1).length} su un blocco)`);
  const under: Record<string, unknown> = { complexes: blocks.length };
  for (const net of UNDER_NETS) {
    // The places of the universe a line of the network crosses: the rows and the columns of the seed.
    const on = chunks.filter((ch) => lineAt(cfg.seed, net, 0, ch.cy) || lineAt(cfg.seed, net, 1, ch.cx));
    const rows = [...new Set(chunks.map((ch) => ch.cy))].filter((y) => lineAt(cfg.seed, net, 0, y));
    const cols = [...new Set(chunks.map((ch) => ch.cx))].filter((x) => lineAt(cfg.seed, net, 1, x));
    // The complexes that receive a piece of it, and the places of theirs the line crosses.
    const pieces = blocks.map((b) => ({ b, piece: underPiece(cfg.seed, b, sideOf(b) === 1 ? 'lot' : 'block', 0, S) }));
    const taking = nets[net] ? pieces.filter(({ piece }) => (net === 'sewer' ? piece.sewer.length > 0 : piece.metro !== undefined)) : [];
    const dug = new Set(taking.flatMap(({ b }) => blockPlaces(b).filter(([cx, cy]) => lineAt(cfg.seed, net, 0, cy) || lineAt(cfg.seed, net, 1, cx)).map(([cx, cy]) => `${cx},${cy}`)));
    console.log(`${net === 'sewer' ? 'fogne' : 'metropolitana'} (una linea ogni ${UNDER_NET[net as UnderNet]} luoghi): ${rows.length} file e ${cols.length} colonne sui luoghi dell'universo, ${on.length} luoghi attraversati; complessi che ne ricevono un pezzo ${taking.length} su ${blocks.length}; luoghi dove la linea può essere scavata (sotto un complesso) ${dug.size} su ${on.length} (${pct(dug.size, on.length)})`);
    under[net] = { rows: rows.length, cols: cols.length, placesCrossed: on.length, complexes: taking.length, placesDug: dug.size };
  }
  // The underpasses: every pair of complexes side by side.
  let pairs = 0, passes = 0;
  const said: string[] = [];
  for (const a of blocks)
    for (const b of blocks) {
      if (a === b) continue;
      const n = sideOf(a);
      const beside = (b.x === a.x + n && b.y === a.y) || (b.y === a.y + n && b.x === a.x);
      if (!beside) continue;
      pairs++;
      const ps = underpassesBetween(cfg.seed, { mark: a, ground: sideOf(a) === 1 ? 'lot' : 'block' }, { mark: b, ground: sideOf(b) === 1 ? 'lot' : 'block' }, S, nets);
      passes += ps.length;
      for (const p of ps) said.push(`${a.x},${a.y}→${b.x},${b.y} ${p.net}`);
    }
  // How far the nearest complex is from each: the gap a network would have to cross with nothing dug.
  const gaps = blocks.map((a) => {
    const la = blockLot(a, S);
    let best = Infinity;
    for (const b of blocks) {
      if (a === b) continue;
      const lb = blockLot(b, S);
      best = Math.min(best, Math.max(0, lb.x0 - la.x1 - 1, la.x0 - lb.x1 - 1) + Math.max(0, lb.y0 - la.y1 - 1, la.y0 - lb.y1 - 1));
    }
    return best;
  });
  console.log(`coppie di complessi accanto: ${pairs}; passanti sotto l'anello che i loro pezzi ammettono: ${passes}${said.length ? ` (${said.join('; ')})` : ''}; dal lotto di ogni complesso a quello più vicino: ${gaps.map((g) => (Number.isFinite(g) ? `${g}` : '—')).join(', ') || '—'} caselle di terra non scavata`);
  under.pairs = pairs;
  under.underpasses = passes;
  under.gaps = gaps;
  result.under = under;

  // --- C. What goes on rails, the stations, the vehicles ---------------------------------------------------------------------------------
  console.log(`## C. Rotaie, stazioni, veicoli`);
  // Whole words: a «tramoggia» is no tram.
  const RAIL = /\b(tren[oi]|tram|tranvia|locomotiv[ae]|vagon[ei]|metropolitana|metro|funicolare|carrell[oi] (da|di) miniera|trains?|locomotives?|wagons?|railcars?|streetcars?|trolleys?|subway|minecarts?|mine carts?|monorail|monorotaia)\b/;
  const railThings: string[] = [];
  let vehicles = 0;
  const media: Record<string, number> = {};
  for (const m of k.modules.values()) {
    const man = m.manifest;
    if (man.kind !== 'entity' || man.persona) continue;
    if (man.vehicle) {
      vehicles++;
      const med = (man.vehicle as { medium?: string }).medium ?? '?';
      media[med] = (media[med] ?? 0) + 1;
    }
    const text = fold(`${man.name ?? ''} ${(man.tags ?? []).join(' ')}`);
    if (RAIL.test(text)) railThings.push(`${man.name}${man.vehicle ? ' [veicolo]' : ''} → ${vehicleMediumIn(man.name ?? '', man.tags ?? [], ['water', 'land']) ?? 'non un mezzo'}`);
  }
  const stations: string[] = [];
  let stationsOnRails = 0;
  for (const ch of chunks)
    for (const s of ch.plan?.structures ?? []) {
      if (!/stazion|station|fermata|capolinea|de[il] tram|ferrovi|railway|scalo/.test(fold(String((s as { concept?: string }).concept ?? '')))) continue;
      // The tiles of rails its own place has: a station with none is a station of nothing.
      const rails = [...ch.tiles].filter((c) => railCodes.has(c)).length;
      if (rails) stationsOnRails++;
      stations.push(`${ch.key} «${(s as { concept?: string }).concept}» (${rails} caselle di binari nel suo luogo)`);
    }
  const inWorld = (JSON.parse(up.files['world/state.json'] ?? '{}') as { vehicles?: Array<{ module: string }> }).vehicles ?? [];
  console.log(`moduli che sono veicoli: ${vehicles} (${Object.entries(media).map(([m, n]) => `${m} ${n}`).join(', ') || '—'}); veicoli nel mondo salvato: ${inWorld.length} (${[...new Set(inWorld.map((v) => v.module))].join(', ') || '—'})`);
  console.log(`cose il cui nome dice un mezzo su rotaia: ${railThings.length}${railThings.length ? `: ${railThings.slice(0, shown).join('; ')}` : ''}`);
  console.log(`strutture dei piani che sono stazioni, fermate o rimesse di ciò che va su rotaia: ${stations.length}, con dei binari nel loro luogo ${stationsOnRails}${stations.length ? `: ${stations.slice(0, shown).join('; ')}` : ''}`);
  result.rail = { vehicles, media, railThings, stations, stationsOnRails, inWorld: inWorld.length };

  if (lanes) {
    result.lanes = measureLanes(k, shown);
    if (!formsOnly) result.inWorld = await measureInWorld(k, S, shown);
  }
  return result;
}

/**
 * D. The open bays of every complex of the world, walked as the kernel proves them (with the world's jump) and on foot (as a person of the
 * world goes, and a wanderer who does not jump), and the props that stand in a bay of passage.
 */
function measureLanes(k: Kernel, shown: number): unknown {
  console.log(`## D. I vicoli e i props dei complessi`);
  const OPEN = ['street', 'lane', 'yard', 'garden', 'portico'] as const;
  type Open = (typeof OPEN)[number];
  const rows: unknown[] = [];
  const sum = { mouths: 0, bays: 0, foot: 0, jump: 0, never: 0, dressed: 0, none: 0, kept: 0, inWay: 0, nearCentre: 0, wayProps: 0, openOut: 0, under: 0, underLost: 0 };
  const by: Record<Open, { bays: number; foot: number; jump: number; never: number }> = { street: z(), lane: z(), yard: z(), garden: z(), portico: z() };
  function z() {
    return { bays: 0, foot: 0, jump: 0, never: 0 };
  }
  const BODY = Math.ceil(2 * BODY_R * BRICK_VPT);
  for (const id of k.ecs.query('form', 'pos')) {
    const form = k.ecs.get(id, 'form') as { model?: string; seed?: number } | undefined;
    const pos = k.ecs.get(id, 'pos') as { x: number; y: number };
    if (!form?.model || !isComplexModel(form.model) || k.forms.isUnderpass(form.model)) continue;
    const q = k.forms.request(form.model, form.seed ?? 1, undefined, { bare: true });
    if (!q) continue;
    const t0 = performance.now();
    let r: ReturnType<typeof runForm>;
    try {
      r = runForm(q);
    } catch (e) {
      console.log(`  ${form.model} a (${Math.floor(pos.x)}, ${Math.floor(pos.y)}): la forma non si tesse (${(e as Error).message.slice(0, 120)})`);
      continue;
    }
    const info = r.complex;
    const ground = complexGround(q, r);
    if (!info || !ground) continue;
    const { base } = ground;
    const { X, Y } = r.grid;
    const walk = (jumps: boolean) => {
      const w = walkIn(r.grid, r.palette, q.vpt, base, [], 1, { ground, jumps });
      // The columns of the grid a body's feet reach on the ground storey (from a step under the ground to under the first storey).
      const cols = new Uint8Array(X * Y);
      for (const c of w.celle) if (c.z >= base - 3 && c.z < base + info.storey - BODY_H) cols[c.x + c.y * X] = 1;
      return cols;
    };
    const foot = walk(false), jump = walk(true);
    const inBay = (cols: Uint8Array, bx: number, by0: number) => {
      let n = 0;
      for (let y = by0 * BAY; y < (by0 + 1) * BAY; y++) for (let x = bx * BAY; x < (bx + 1) * BAY; x++) n += cols[x + y * X]!;
      return n;
    };
    const row = { model: form.model, at: [Math.floor(pos.x), Math.floor(pos.y)], seed: info.seed, ms: Math.round(performance.now() - t0), bays: 0, mouths: 0, foot: 0, jump: 0, never: 0, proof: info.proof, props: info.props, problems: info.problems, under: info.under ? { bays: info.under.bays, seams: info.under.seams } : undefined, underProblem: info.underProblem, renounced: info.renounced, blocked: [] as string[] };
    // The bays over the flights of a mouth of the underground (T710, ADR-0388): no ground, the stair's; said apart, never an open bay.
    const mouths = new Set((info.under?.stairs ?? []).filter((s) => s.kind !== 'cellar' && s.flights).map((s) => `${s.flights![0]},${s.flights![1]}`));
    for (const b of info.record.bays) {
      if (b.at[2] !== 0) continue;
      const kind = OPEN.find((t) => b.tags.includes(t));
      if (!kind) continue;
      if (mouths.has(`${b.at[0]},${b.at[1]}`)) {
        sum.mouths++;
        row.mouths++;
        continue;
      }
      const f = inBay(foot, b.at[0], b.at[1]), j = inBay(jump, b.at[0], b.at[1]);
      // Reached: a patch a body stands on (its own square); less is the rim of a neighbour's floor.
      const how = f >= BODY * BODY ? 'foot' : j >= BODY * BODY ? 'jump' : 'never';
      row.bays++;
      row[how]++;
      by[kind].bays++;
      by[kind][how]++;
      if (how !== 'foot') row.blocked.push(`${b.at[0]},${b.at[1]} ${b.brick}${how === 'jump' ? ' (solo saltando)' : ''}`);
      // A prop that wears a model in a bay of passage: how far its middle is from the bay's, and the widest way left beside it.
      for (const p of b.props ?? []) {
        if (kind !== 'street' && kind !== 'lane') continue;
        if (!p.model) continue;
        sum.wayProps++;
        const [x0, y0, , x1, y1] = p.box;
        const bx0 = b.at[0] * BAY, by0 = b.at[1] * BAY;
        const gaps = [x0 - bx0, bx0 + BAY - 1 - x1, y0 - by0, by0 + BAY - 1 - y1];
        const mid = Math.hypot((x0 + x1) / 2 - (bx0 + BAY / 2), (y0 + y1) / 2 - (by0 + BAY / 2));
        // Near the middle (T679's measure): its middle within a quarter of the bay from the bay's.
        if (mid <= BAY / 4) sum.nearCentre++;
        // In the way (T697, V1): no side of the bay with a tile free beside it (the way a person of the world and the wanderer go by).
        if (Math.max(...gaps) < BRICK_VPT) (sum.inWay++, row.blocked.push(`${b.at[0]},${b.at[1]} ${p.kind} (${p.model}) al centro del vano: libero ai lati ${gaps.map((g) => (g / BRICK_VPT).toFixed(2)).join(' / ')} caselle`));
      }
    }
    for (const p of info.problems ?? []) row.blocked.push(`problema: ${p.slice(0, 300)}`);
    for (const o of info.proof.openOut ?? []) row.blocked.push(`collaudo: vano aperto chiuso per una persona del mondo ${o}`);
    sum.bays += row.bays;
    sum.foot += row.foot;
    sum.jump += row.jump;
    sum.never += row.never;
    sum.dressed += info.props?.dressed ?? 0;
    sum.openOut += info.proof.openOut?.length ?? 0;
    if (info.under) sum.under++;
    else if (info.underProblem) sum.underLost++;
    sum.none += info.props?.none ?? 0;
    sum.kept += info.props?.kept ?? 0;
    rows.push(row);
    console.log(`  ${form.model} a (${row.at.join(', ')}), seme ${info.seed}, ${row.ms} ms: vani aperti a terra ${row.bays}, a piedi ${row.foot}, solo saltando ${row.jump}, mai ${row.never}${row.mouths ? `, sopra le rampe di una bocca ${row.mouths}` : ''}; collaudo: ${info.proof.both} vani, solo il grafo ${info.proof.onlyGraph.length}, stanze a terra fuori ${info.proof.groundOut.length}${info.proof.openOut ? `, vani aperti chiusi ${info.proof.openOut.length}` : ''}${info.problems?.length ? `, problemi ${info.problems.length}` : ''}; props vestiti ${info.props?.dressed ?? 0}, vuoti ${info.props?.none ?? 0}, del set ${info.props?.kept ?? 0}; sottosuolo ${info.under ? `${Object.entries(info.under.bays).map(([n, c]) => `${n} ${c}`).join(' ')}, cuciture ${info.under.seams}` : (info.underProblem ?? 'nessuno')}${info.renounced?.length ? `, rinunce ${info.renounced.join(' ')}` : ''}`);
    for (const line of row.blocked.slice(0, shown)) console.log(`      ${line}`);
  }
  console.log(`in tutto: ${rows.length} complessi, ${sum.bays} vani aperti a terra: a piedi ${sum.foot} (${pct(sum.foot, sum.bays)}), solo saltando ${sum.jump} (${pct(sum.jump, sum.bays)}), mai ${sum.never} (${pct(sum.never, sum.bays)}); sopra le rampe di una bocca del sottosuolo, fuori dal conto, ${sum.mouths}`);
  console.log(`per tipo: ${OPEN.map((t) => `${t} ${by[t].bays} (a piedi ${by[t].foot}, saltando ${by[t].jump}, mai ${by[t].never})`).join('; ')}`);
  console.log(`props: vestiti con un modello ${sum.dressed}, posti lasciati vuoti ${sum.none}, rimasti del set ${sum.kept}; in un vano di strada o di vicolo ${sum.wayProps}, di cui al centro del vano (nessun lato con una casella libera) ${sum.inWay}, col mezzo a meno di un quarto del vano dal centro ${sum.nearCentre}`);
  console.log(`collaudo: vani aperti chiusi per una persona del mondo ${sum.openOut}; sottosuolo tenuto in ${sum.under} complessi, perso in ${sum.underLost}`);
  return { complexes: rows, sum, by };
}

/**
 * E. Every complex in its world (slow, with --vicoli): the forms of what stands on its places made as the world makes them, then the
 * wanderer's own collision (`bodyFree`, `floorAt`, the body of the seed's wanderer) from the tiles the network of its places reaches, every
 * eighth of a tile; the open bays on its ground the body gets to, against those the form alone lets it get to (part D), and what its edge
 * looks on (the tiles beside its lot one walks, and those a tree, a hedge, a rock or a thing closes).
 */
async function measureInWorld(k: Kernel, S: number, shown: number): Promise<unknown> {
  console.log(`## E. I complessi nel mondo: il bordo del lotto e il cammino del viandante`);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const kk = k as any;
  const OPEN = ['street', 'lane', 'yard', 'garden', 'portico'];
  // The wanderer's body (the seed's `core.player`) and a person's of the world whose module says no radius (`spawnModuleEntity`).
  const R = 0.22, PERSON_R = 0.35, D = 0.125;
  const rows: unknown[] = [];
  const sum = { bays: 0, world: 0, person: 0, form: 0, mouths: 0, shut: 0, edge: 0, edgeWalked: 0 };
  for (const id of k.ecs.query('form', 'pos')) {
    const fc = k.ecs.get(id, 'form') as { model?: string; seed?: number; yaw?: number; tint?: string; stratum?: string } | undefined;
    const pos = k.ecs.get(id, 'pos') as { x: number; y: number };
    if (!fc?.model || !isComplexModel(fc.model) || k.forms.isUnderpass(fc.model)) continue;
    const cx = Math.floor(pos.x / S), cy = Math.floor(pos.y / S);
    const mark = k.blockOfPlace(cx, cy) ?? { x: cx, y: cy, side: 1 };
    const lot = blockLot(mark, S);
    const places = blockPlaces(mark);
    const inPlaces = (x: number, y: number) => places.some(([px, py]) => Math.floor(x / S) === px && Math.floor(y / S) === py);
    // The forms of everything that stands on its places, as the world has them when one is there.
    const t0 = performance.now();
    for (const e of k.ecs.query('form', 'pos')) {
      const p = k.ecs.get(e, 'pos') as { x: number; y: number };
      const f = k.ecs.get(e, 'form') as { model?: string; seed?: number; tint?: string; stratum?: string };
      if (f?.model && inPlaces(p.x, p.y)) await k.forms.settled(f.model, f.seed ?? 1, f.tint, 240_000, { stratum: f.stratum });
    }
    kk.rebuildSolids();
    const form = k.forms.ready(fc.model, fc.seed ?? 1, fc.tint, fc.stratum);
    const info = form?.result?.complex;
    if (!form?.result || !info) {
      console.log(`  ${fc.model} a (${Math.floor(pos.x)}, ${Math.floor(pos.y)}): la forma non è pronta (${form?.status ?? 'nessuna'})`);
      continue;
    }
    const g = form.result.grid;
    const yaw = Number.isFinite(fc.yaw) ? fc.yaw! : 0;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const toWorld = (vx: number, vy: number): [number, number] => {
      const lx = (vx - g.X / 2) / BRICK_VPT, lz = (vy - g.Y / 2) / BRICK_VPT;
      return [pos.x + lx * c + lz * s, pos.y - lx * s + lz * c];
    };
    const bayOf = (x: number, y: number): [number, number] | undefined => {
      const [lx, lz] = toLocal(x - pos.x, y - pos.y, yaw);
      const vx = Math.floor(lx * BRICK_VPT + g.X / 2), vy = Math.floor(lz * BRICK_VPT + g.Y / 2);
      return vx < 0 || vy < 0 || vx >= g.X || vy >= g.Y ? undefined : [Math.floor(vx / BAY), Math.floor(vy / BAY)];
    };
    // The walk: from every tile the networks of its places reach, outside the lot.
    const x0 = mark.x * S, y0 = mark.y * S, n = sideOf(mark) * S;
    const N = Math.round(n / D);
    const stand = k.groundAt(pos.x, pos.y);
    /** The bays of its ground a body of half-width `r` gets to, and the share of the lot's points it stands on. */
    const walkWorld = (r: number) => {
      const seen = new Map<number, number>();
      const queue: Array<[number, number, number]> = [];
      const push = (i: number, j: number, z: number) => {
        // One height a point: the ground storey (a body that comes back higher by a stair is another storey, not the lanes').
        if (seen.has(i + j * N)) return;
        seen.set(i + j * N, z);
        queue.push([i, j, z]);
      };
      for (const [px, py] of places) {
        const ch = k.chunks.get(`${px},${py}`);
        const reach = ch?.network?.reach;
        if (!reach) continue;
        for (let t = 0; t < S * S; t++) {
          const col = px * S + (t % S), row = py * S + Math.floor(t / S);
          if (!reach[t] || (col >= lot.x0 && col <= lot.x1 && row >= lot.y0 && row <= lot.y1)) continue;
          const x = col + 0.5, y = row + 0.5;
          if (k.bodyFree(x, y, r, k.groundAt(x, y))) push(Math.floor((x - x0) / D), Math.floor((y - y0) / D), k.groundAt(x, y));
        }
      }
      const seeds = queue.length;
      for (let head = 0; head < queue.length; head++) {
        const [i, j, z] = queue[head]!;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const ni = i + di, nj = j + dj;
          if (ni < 0 || nj < 0 || ni >= N || nj >= N || seen.has(ni + nj * N)) continue;
          const x = at(ni), y = bt(nj);
          if (!k.bodyFree(x, y, r, z)) continue;
          const nz = k.floorAt(x, y, z);
          // The feet follow the floor a step at a time (a stair's tread, a kerb); a drop or a wall higher is not walked.
          if (Math.abs(nz - z) > 0.5) continue;
          push(ni, nj, nz);
        }
      }
      const got = new Map<string, number>();
      let inLot = 0;
      for (const [key, z] of seen) {
        const x = at(key % N), y = bt(Math.floor(key / N));
        if (x >= lot.x0 && x < lot.x1 + 1 && y >= lot.y0 && y < lot.y1 + 1) inLot++;
        if (z > stand + (info.storey - BODY_H) / BRICK_VPT || z < stand - 0.3) continue;
        const b = bayOf(x, y);
        if (b) got.set(`${b[0]},${b[1]}`, (got.get(`${b[0]},${b[1]}`) ?? 0) + 1);
      }
      const side = (lot.x1 - lot.x0 + 1) / D;
      return { got, seeds, share: inLot / (side * side) };
    };
    const at = (i: number) => x0 + (i + 0.5) * D, bt = (j: number) => y0 + (j + 0.5) * D;
    const wanderer = walkWorld(R), person = walkWorld(PERSON_R);
    const { got, seeds } = wanderer;
    // The form alone, on foot, as part D.
    const ground: Ground | undefined = form.floor && form.block && form.levels ? { floor: form.floor, block: form.block, levels: form.levels, ...(form.hole ? { hole: form.hole } : {}) } : undefined;
    const alone = walkIn(g, form.result.palette, BRICK_VPT, form.base, [], 1, { ...(ground ? { ground } : {}), jumps: false });
    const cols = new Uint8Array(g.X * g.Y);
    for (const cell of alone.celle) if (cell.z >= form.base - 3 && cell.z < form.base + info.storey - BODY_H) cols[cell.x + cell.y * g.X] = 1;
    const BODY = Math.ceil(2 * BODY_R * BRICK_VPT);
    const GX = Math.floor(g.X / BAY), GY = Math.floor(g.Y / BAY);
    const row = { model: fc.model, at: [Math.floor(pos.x), Math.floor(pos.y)], ms: Math.round(performance.now() - t0), seeds, share: wanderer.share, bays: 0, world: 0, person: 0, form: 0, mouths: 0, shut: 0, edge: 0, edgeWalked: 0, lost: [] as string[] };
    const solidAt = (x: number, y: number): string | undefined => {
      const code = k.tileAt(Math.floor(x), Math.floor(y));
      if (code && k.palette[code]?.solid) return `${k.palette[code]?.name}`;
      if (!k.bodyFree(x, y, R, k.groundAt(x, y))) return 'una cosa solida o un dislivello';
      return undefined;
    };
    for (const b of info.record.bays) {
      if (b.at[2] !== 0 || !OPEN.some((t) => b.tags.includes(t))) continue;
      let f = 0;
      for (let y = b.at[1] * BAY; y < (b.at[1] + 1) * BAY; y++) for (let x = b.at[0] * BAY; x < (b.at[0] + 1) * BAY; x++) f += cols[x + y * g.X]!;
      const inForm = f >= BODY * BODY, inWorld = (got.get(`${b.at[0]},${b.at[1]}`) ?? 0) >= 9;
      row.bays++;
      if (inForm) row.form++;
      if (inWorld) row.world++;
      const asPerson = (person.got.get(`${b.at[0]},${b.at[1]}`) ?? 0) >= 9;
      if (asPerson) row.person++;
      else if (inWorld) row.lost.push(`${b.at[0]},${b.at[1]} ${b.brick}: una persona del mondo (raggio ${PERSON_R}) non ci arriva`);
      if (inForm && !inWorld) row.lost.push(`${b.at[0]},${b.at[1]} ${b.brick}`);
      // A bay on the edge of the grid: what the two tiles beyond its outer side are, in the world.
      const sides: Array<[number, number]> = [];
      if (b.at[0] === 0) sides.push([-1, 0]);
      if (b.at[0] === GX - 1) sides.push([1, 0]);
      if (b.at[1] === 0) sides.push([0, -1]);
      if (b.at[1] === GY - 1) sides.push([0, 1]);
      for (const [sx, sy] of sides) {
        row.mouths++;
        let open = 0;
        const why = new Set<string>();
        for (const t of [0.25, 0.75]) {
          // Half a tile out of the grid, at a quarter and three quarters of the bay's side.
          const vx = sx ? (sx > 0 ? (b.at[0] + 1) * BAY + BRICK_VPT / 2 : -BRICK_VPT / 2) : (b.at[0] + t) * BAY;
          const vy = sy ? (sy > 0 ? (b.at[1] + 1) * BAY + BRICK_VPT / 2 : -BRICK_VPT / 2) : (b.at[1] + t) * BAY;
          const [wx, wy] = toWorld(vx, vy);
          row.edge++;
          const stop = solidAt(wx, wy);
          if (stop) why.add(stop);
          else (open++, row.edgeWalked++);
        }
        if (!open) (row.shut++, row.lost.push(`${b.at[0]},${b.at[1]} ${b.brick}: il lato sul bordo dà su ${[...why].join(', ')}`));
      }
    }
    for (const key of ['bays', 'world', 'person', 'form', 'mouths', 'shut', 'edge', 'edgeWalked'] as const) sum[key] += row[key];
    rows.push(row);
    console.log(`  ${fc.model} a (${row.at.join(', ')}), seme ${info.seed}${info.late ? ' (in ritardo: non è quello della forma tenuta)' : ''}, ${row.ms} ms, ${seeds} caselle di partenza: vani aperti a terra ${row.bays}; raggiunti dalla forma da sola ${row.form}, nel mondo dal viandante ${row.world} (il ${(100 * row.share).toFixed(0)} % dei punti del lotto), da una persona del mondo ${row.person}; lati aperti sul bordo del lotto ${row.mouths}, chiusi da fuori ${row.shut}; caselle oltre il bordo davanti ai vani aperti ${row.edge}, che si camminano ${row.edgeWalked}`);
    for (const line of row.lost.slice(0, shown)) console.log(`      ${line}`);
  }
  console.log(`in tutto: ${rows.length} complessi, ${sum.bays} vani aperti a terra: raggiunti dalla forma da sola ${sum.form} (${pct(sum.form, sum.bays)}), nel mondo dal viandante ${sum.world} (${pct(sum.world, sum.bays)}), da una persona del mondo ${sum.person} (${pct(sum.person, sum.bays)}); lati aperti sul bordo ${sum.mouths}, chiusi da fuori ${sum.shut} (${pct(sum.shut, sum.mouths)}); caselle oltre il bordo ${sum.edge}, camminabili ${sum.edgeWalked} (${pct(sum.edgeWalked, sum.edge)})`);
  return { complexes: rows, sum };
}
