// The fifth trial of the modular structures (T568, docs/design/strutture-modulari.md § 14, lab/strutture-modulari/coerenti/README.md): T543's
// set and way A, with the choices made once per building before the wave (the layer of the buildings of the massing), the detail a pass of
// dressing over the mass (the program of the facades) and the roof a pass of its own (the program of the roofs); a mass per setting (neapolis:
// T543's insulae, a villetta, a tower; aurora: houses apart in their gardens, three storeys at most; steampunk: in between). Measured at
// several seeds as T543 (rule 10 with and without the stitching, the kernel's walk, the rooms, the variance between seeds and between
// buildings, the times within the world's ceilings on a lot and on a block), with the coherence (windows aligned, the rhythm of the bays,
// closed roofs, a palette per building) and the detail beside T543 and T559, and the premises of every setting's mass; photographed beside
// T543's and T559's districts at the same views. No calls to a model, nothing of the game changes.
//
//   npx vite-node lab/scripts/strutture-modulari-coerenti.ts -- [--semi 4] [--foto] [--json lab/strutture-modulari/coerenti/misure.json]

import fs from 'node:fs';
import path from 'node:path';
import { walkIn } from '../../src/kernel/forms';
import { WORLD_NODE_LIMITS, worldNodeErrors } from '../../src/kernel/validator';
import { FORM_LIMITS } from '../../src/mj/run';
import { compileMjx } from '../../src/mj/model';
import { DEFAULT_RENDER, render, sheet, shrink, type Picture } from '../../src/mj/photo';
import type { Grid3, PaletteEntry } from '../../src/mj/engine';
import { brickSet as t543Set, propagatorEntries } from '../strutture-modulari/grande/facce';
import { massing as t543Massing } from '../strutture-modulari/grande/massa';
import { AIR as T543_AIR, PALETTE as T543_PALETTE, SETS as T543_SETS } from '../strutture-modulari/grande/tasselli';
import { viaA as t543ViaA } from '../strutture-modulari/grande/via-a';
import { bricksUsed, difference, reachedBays, roomsOf, voxelsOf as t543Voxels, type Fabric } from '../strutture-modulari/grande/misure';
import { detailOf, type Detail } from '../strutture-modulari/conferma/dettaglio';
import { benchModel } from '../strutture-modulari/conferma/sorgente';
import { loadBenchSource } from '../strutture-modulari/conferma/caricatore';
import { LOCANDE, OFFICINE, VILLE } from '../strutture-modulari/conferma/masse';
import { buildSet } from '../strutture-modulari/estratti/insieme';
import { massing as t557Massing } from '../strutture-modulari/estratti/masse';
import { buildComplex as t557Complex, runComplex as t557Run } from '../strutture-modulari/estratti/programma';
import { buildComplex, setOf, type Complex } from '../strutture-modulari/coerenti/complesso';
import { buildingsByHeight, coherenceOf, premisesOf, type Coherence, type Premises, type Scene } from '../strutture-modulari/coerenti/coerenza';
import { buildingsOf, cellMasks, massingSpecFor, SETTINGS } from '../strutture-modulari/coerenti/edifici';
import { FACADE_XML } from '../strutture-modulari/coerenti/facciate';
import { massing, massingText, massingXml, type Ground, type Setting } from '../strutture-modulari/coerenti/masse';
import { engineRun, wave } from '../strutture-modulari/coerenti/onda';
import { roofXml } from '../strutture-modulari/coerenti/tetti';
import { crop } from '../strutture-modulari/coerenti/voxel';
import { C, H, VPT } from '../strutture-modulari/coerenti/tasselli';
import { png } from './png';

const args = process.argv.slice(2).filter((a) => a !== '--');
const opt = (k: string, d: string) => (args.includes(`--${k}`) ? args[args.indexOf(`--${k}`) + 1] : d);
const SEEDS = Number(opt('semi', '4'));
const photos = args.includes('--foto');
const jsonOut = opt('json', '');
const here = path.resolve('lab/strutture-modulari/coerenti');
const seeds = [...Array(SEEDS).keys()].map((k) => k + 1);
const pct = (a: number, b: number) => `${a}/${b} (${b ? Math.round((100 * a) / b) : 100} %)`;
const r3 = (v: number) => Math.round(1000 * v) / 1000;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const pairs = <T,>(xs: T[], f: (a: T, b: T) => number) => {
  const out: number[] = [];
  for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) out.push(f(xs[i], xs[j]));
  return out;
};
const out: Record<string, unknown> = {};
const SETTING_LIST: Setting[] = ['neapolis', 'aurora', 'steampunk'];

// ---------------------------------------------------------------- the sets and the programs

{
  const sets: Record<string, unknown> = {};
  for (const s of SETTING_LIST) {
    const t0 = performance.now();
    const set = setOf(s);
    sets[s] = { bricks: set.bricks.length, patterns: set.patterns.length, propagator: propagatorEntries(set), problems: set.problems, ms: Math.round(performance.now() - t0) };
    console.log(`set ${s}: ${set.bricks.length} tasselli strutturali (aria compresa), ${set.patterns.length} motivi con le simmetrie, ${propagatorEntries(set)} coppie nel propagatore; problemi ${set.problems.length}`);
  }
  out.sets = sets;
  // The programs as text, and what the world's validator says of them.
  fs.mkdirSync(path.join(here, 'programmi'), { recursive: true });
  const programs: Record<string, { chars: number; worldErrors: string[] }> = {};
  const check = (name: string, xml: string, size: [number, number, number]) => {
    const p = compileMjx(xml, { size, semantics: name.startsWith('massa-neapolis-lotto') || name.startsWith('massa-neapolis-blocco') ? 'ours' : 'mj' });
    programs[name] = { chars: xml.length, worldErrors: worldNodeErrors({ program: p.program }, xml) };
    fs.writeFileSync(path.join(here, 'programmi', `${name}.xml`), xml + '\n');
  };
  for (const s of SETTING_LIST)
    for (const g of SETTINGS[s].grounds) {
      const spec = massingSpecFor(SETTINGS[s], g);
      const st = spec.storeys[g]!;
      check(`massa-${s}-${g}`, massingXml(spec, g), [g === 'blocco' ? 15 : 7, g === 'blocco' ? 15 : 7, st + 1]);
    }
  check('facciate', FACADE_XML, [64, 64, 64]);
  for (const k of ['padiglione', 'falde-x', 'falde-y'] as const) for (const sl of [1, 0.5] as const) check(`tetto-${k}-${sl === 1 ? '45' : '27'}`, roofXml(k, sl), [64, 64, 64]);
  out.programs = programs;
  for (const [k, v] of Object.entries(programs)) console.log(`programma ${k}: ${v.chars} caratteri; i tetti del mondo: ${v.worldErrors.length ? v.worldErrors.join('; ') : 'rispettati'}`);
}

// ---------------------------------------------------------------- the runs

interface Run {
  setting: Setting;
  ground: Ground;
  seed: number;
  used: number;
  tries: number;
  buildings: number;
  typologies: Record<string, number>;
  masks: { distinct: number; partyWalls: number; shopDoors: number; stairDoors: number; fences: number };
  before: Record<string, [number, number]>;
  after: Record<string, [number, number]>;
  opened: number;
  lost: number;
  terraces: [number, number];
  roofs: { terraces: number; pitched: number; chimneys: number; dormers: number; failed: number };
  facades: { facades: number; windows: number; balconies: number; sheet: { X: number; Y: number; Z: number }; failed: number };
  rooms: { rooms: number; largest: number; square: number };
  used2: number;
  of: number;
  entropy: number;
  ms: Record<string, number>;
  coherence: Coherence;
  premises: Premises;
  voxels: number;
}

const kept = new Map<string, Complex>();
const runs: Run[] = [];
const sceneOf = (cx: Complex): Scene => ({ grid: cx.voxels.grid, palette: cx.voxels.colours.palette, X: cx.massing.grid.X, Y: cx.massing.grid.Y, buildings: cx.buildings.map((b) => ({ columns: b.columns })) });
const reachCounts = (cx: Complex, r: typeof cx.after) => ({ ground: r.ground, above: r.above, stairs: r.stairs, yards: r.yards, bridges: r.bridges });

for (const setting of SETTING_LIST)
  for (const ground of SETTINGS[setting].grounds)
    for (const seed of seeds) {
      const cx = buildComplex(setting, ground, seed);
      if (!cx) {
        console.log(`${setting} ${ground} seme ${seed}: l'onda rifiuta questo seme e i quattro dopo`);
        continue;
      }
      kept.set(`${setting}|${ground}|${seed}`, cx);
      const { X, Y } = cx.massing.grid;
      let tR = 0, tReached = 0;
      for (let z = 0; z < cx.massing.storeys; z++)
        for (let y = 0; y < Y; y++)
          for (let x = 0; x < X; x++) {
            const i = x + y * X + z * X * Y;
            if (cx.massing.letter(x, y, z) !== 'R' || cx.fabric.set.patterns[cx.fabric.at[i]].brick.family !== 'roof') continue;
            tR++;
            if (cx.reached[i]) tReached++;
          }
      const u = bricksUsed(cx.fabric);
      const rooms = roomsOf(cx.fabric);
      const arch: Record<string, number> = {};
      for (const b of cx.buildings) arch[b.typology.id] = (arch[b.typology.id] ?? 0) + 1;
      const run: Run = {
        setting, ground, seed, used: cx.used, tries: cx.woven.tries, buildings: cx.buildings.length, typologies: arch,
        masks: { distinct: cx.masks.distinct.length, ...cx.masks.counts },
        before: reachCounts(cx, cx.before), after: reachCounts(cx, cx.after), opened: cx.stitched.opened, lost: cx.stitched.lost,
        terraces: [tReached, tR],
        roofs: { terraces: cx.roofs.plans.filter((p) => p.kind === 'terrazza').length, pitched: cx.roofs.plans.filter((p) => p.kind !== 'terrazza').length, chimneys: cx.roofs.chimneys, dormers: cx.roofs.dormers, failed: cx.roofs.failed },
        facades: { facades: cx.facades.facades, windows: cx.facades.windows, balconies: cx.facades.balconies, sheet: cx.facades.sheet, failed: cx.facades.failed },
        rooms: { rooms: rooms.rooms, largest: rooms.largest, square: rooms.square },
        used2: u.used, of: u.of, entropy: r3(u.entropy),
        ms: Object.fromEntries(Object.entries(cx.ms).map(([k, v]) => [k, Math.round(v)])),
        coherence: coherenceOf(sceneOf(cx)),
        premises: premisesOf(sceneOf(cx)),
        voxels: cx.voxels.grid.cells.length,
      };
      runs.push(run);
      const a = run.after, b = run.before;
      console.log(
        `${setting} ${ground} seme ${seed}${cx.used !== seed ? ` (preso ${cx.used})` : ''}: ${run.buildings} edifici (${Object.entries(arch).map(([k, v]) => `${v} ${k}`).join(', ')}); onda ${run.tries} tentativi; ` +
          `prima della ricucitura terra ${pct(...b.ground)}, sopra ${pct(...b.above)}, scale ${pct(...b.stairs)}; dopo (${run.opened} vani rivestiti, ${run.lost} fuori) terra ${pct(...a.ground)}, sopra ${pct(...a.above)}, scale ${pct(...a.stairs)}; ` +
          `terrazze raggiunte ${pct(...run.terraces)}; tetti: ${run.roofs.terraces} terrazze, ${run.roofs.pitched} a falde o a padiglione, ${run.roofs.chimneys} comignoli, ${run.roofs.dormers} abbaini; facciate ${run.facades.facades}, finestre ${run.facades.windows}, balconi ${run.facades.balconies}; ` +
          `stanze ${rooms.rooms} (la più grande ${rooms.largest} vani); ms ${JSON.stringify(run.ms)}; coerenza ${JSON.stringify(run.coherence)}; premesse ${JSON.stringify(run.premises)}`,
      );
    }
out.runs = runs;

// The summaries: by setting and ground.
{
  const summary: Array<Record<string, unknown>> = [];
  for (const setting of SETTING_LIST)
    for (const ground of SETTINGS[setting].grounds) {
      const rs = runs.filter((r) => r.setting === setting && r.ground === ground);
      if (!rs.length) continue;
      const sum = (k: 'ground' | 'above' | 'stairs', w: 'before' | 'after') => rs.reduce((acc, r) => [acc[0] + r[w][k][0], acc[1] + r[w][k][1]], [0, 0]) as [number, number];
      const avg = (f: (r: Run) => number) => r3(mean(rs.map(f)));
      const s = {
        setting, ground, seeds: rs.length, refused: rs.filter((r) => r.used !== r.seed).length,
        tries: rs.map((r) => r.tries),
        before: { ground: sum('ground', 'before'), above: sum('above', 'before'), stairs: sum('stairs', 'before') },
        after: { ground: sum('ground', 'after'), above: sum('above', 'after'), stairs: sum('stairs', 'after') },
        terraces: rs.reduce((acc, r) => [acc[0] + r.terraces[0], acc[1] + r.terraces[1]], [0, 0]),
        roofs: { terraces: rs.reduce((n, r) => n + r.roofs.terraces, 0), pitched: rs.reduce((n, r) => n + r.roofs.pitched, 0), chimneys: rs.reduce((n, r) => n + r.roofs.chimneys, 0), dormers: rs.reduce((n, r) => n + r.roofs.dormers, 0) },
        buildings: avg((r) => r.buildings),
        windows: avg((r) => r.facades.windows), balconies: avg((r) => r.facades.balconies),
        rooms: avg((r) => r.rooms.rooms), largest: Math.max(...rs.map((r) => r.rooms.largest)),
        used: avg((r) => r.used2), of: rs[0].of, entropy: avg((r) => r.entropy),
        ms: Object.fromEntries(Object.keys(rs[0].ms).map((k) => [k, Math.round(mean(rs.map((r) => r.ms[k])))])),
        coherence: Object.fromEntries(Object.keys(rs[0].coherence).map((k) => {
          const vs = rs.map((r) => (r.coherence as unknown as Record<string, number | null>)[k]).filter((v): v is number => v !== null);
          return [k, vs.length ? r3(mean(vs)) : null];
        })),
        premises: Object.fromEntries(Object.keys(rs[0].premises).map((k) => [k, avg((r) => (r.premises as unknown as Record<string, number>)[k])])),
        maxStoreys: Math.max(...rs.map((r) => r.premises.maxStoreys)),
      };
      summary.push(s);
      console.log(`RIASSUNTO ${setting} ${ground}, ${rs.length} semi: ${JSON.stringify(s)}`);
    }
  out.summary = summary;
}

// ---------------------------------------------------------------- the engine within the world's ceilings

{
  const engine: Array<Record<string, unknown>> = [];
  for (const setting of SETTING_LIST)
    for (const ground of SETTINGS[setting].grounds) {
      const cx = kept.get(`${setting}|${ground}|1`) ?? [...kept.entries()].find(([k]) => k.startsWith(`${setting}|${ground}|`))?.[1];
      if (!cx) continue;
      const set = setOf(setting);
      const m = cx.massing;
      const e = engineRun(set, m, cx.masks, cx.used, cx.woven, { limits: FORM_LIMITS, ceilings: WORLD_NODE_LIMITS, tries: 100, deadline: 30_000 });
      const rec = { setting, ground, voxelSide: m.grid.X * C, layers: m.storeys, waveCells: m.grid.X * m.grid.Y * m.storeys, patterns: set.patterns.length, waveMB: r3(cx.woven.bytes / 2 ** 20), facadeSheet: cx.facades.sheet, facadeCells: cx.facades.cells, roofCells: cx.roofs.cells, ...e, ms: Math.round(e.ms) };
      engine.push(rec);
      console.log(`motore ${setting} ${ground} (${m.grid.X * C}×${m.grid.Y * C}×${m.storeys * H} voxel, ${set.patterns.length} motivi, ${e.letters} lettere composte nella map), tetti del mondo: ${e.ok ? `fatto in ${e.ms.toFixed(0)} ms, uguale al laboratorio: ${e.same ? 'sì' : 'NO'}` : `rifiutato: ${e.error}`}; il foglio delle facciate ${cx.facades.sheet.X}×${cx.facades.sheet.Y}×${cx.facades.sheet.Z} (${(cx.facades.cells / 1e6).toFixed(1)} milioni di celle), il tetto più grande ${(cx.roofs.cells / 1e6).toFixed(2)} milioni`);
    }
  out.engine = engine;
  out.ceilings = { world: WORLD_NODE_LIMITS, form: FORM_LIMITS };
}

// ---------------------------------------------------------------- the kernel's walk on the voxels, beside the graph

{
  const walks: Record<string, unknown> = {};
  for (const setting of SETTING_LIST)
    for (const ground of ['lotto', 'blocco', 'villetta', 'torre'] as Ground[]) {
      const cx = kept.get(`${setting}|${ground}|1`);
      if (!cx) continue;
      const g = cx.voxels.grid;
      const t0 = performance.now();
      const walked = walkIn({ X: g.X, Y: g.Y, Z: g.Z, cells: g.cells, alphabet: g.alphabet }, cx.voxels.colours.palette, VPT, 0, [], 1);
      const ms = performance.now() - t0;
      const { X, Y } = cx.massing.grid;
      const Z = cx.massing.storeys;
      const byWalk = new Uint8Array(X * Y * Z);
      for (const c of walked.celle) byWalk[Math.floor(c.x / C) + Math.floor(c.y / C) * X + Math.min(Z - 1, Math.floor(c.z / H)) * X * Y] = 1;
      let both = 0, onlyGraph = 0, onlyWalk = 0;
      const graphOnly: string[] = [];
      for (let i = 0; i < X * Y * Z; i++) {
        const p = cx.fabric.set.patterns[cx.fabric.at[i]];
        const fam = p.brick.family;
        const x = i % X, y = Math.floor(i / X) % Y, z = Math.floor(i / (X * Y));
        const wanted = ['room', 'corridor', 'core'].includes(fam) || (fam === 'turret' && p.orig === '0,0,0') || (fam === 'roof' && cx.massing.letter(x, y, z) === 'R' && cx.reached[i]);
        if (!wanted) continue;
        const a = !!cx.reached[i], b = !!byWalk[i];
        if (a && b) both++;
        else if (a) onlyGraph++, graphOnly.push(`${x},${y},${z} ${p.brick.name}`);
        else if (b) onlyWalk++;
      }
      walks[`${setting}|${ground}`] = { voxels: g.cells.length, ms: Math.round(ms), both, onlyGraph, onlyWalk, graphOnly: graphOnly.slice(0, 12) };
      console.log(`cammino del kernel ${setting} ${ground} (${g.X}×${g.Y}×${g.Z}, coi tetti e le facciate): ${ms.toFixed(0)} ms; vani raggiunti dai due ${both}, solo dal grafo ${onlyGraph}, solo dal cammino ${onlyWalk}${graphOnly.length ? `; solo dal grafo: ${graphOnly.slice(0, 6).join('; ')}` : ''}`);
    }
  out.walks = walks;
}

// ---------------------------------------------------------------- the variance: between seeds, the wave alone, between buildings

const looksOf = (g: Grid3) => {
  const counts = new Map<string, number>();
  for (let i = 0; i < g.cells.length; i += 13) if (g.cells[i]) counts.set(g.alphabet[g.cells[i]], (counts.get(g.alphabet[g.cells[i]]) ?? 0) + 1);
  const total = [...counts.values()].reduce((a, b) => a + b, 0) || 1;
  return new Map([...counts].map(([k, v]) => [k, v / total]));
};
const spreadOf = (a: Map<string, number>, b: Map<string, number>) => {
  let d = 0;
  for (const k of new Set([...a.keys(), ...b.keys()])) d += Math.abs((a.get(k) ?? 0) - (b.get(k) ?? 0));
  return d / 2;
};
{
  const variance: Record<string, unknown> = {};
  for (const setting of SETTING_LIST) {
    const cxs = seeds.map((s) => kept.get(`${setting}|blocco|${s}`)).filter((c): c is Complex => !!c);
    if (cxs.length < 2) continue;
    const massingDiff = mean(pairs(cxs, (a, b) => {
      let d = 0, n = 0;
      for (let z = 0; z < a.massing.storeys; z++) for (let y = 0; y < a.massing.grid.Y; y++) for (let x = 0; x < a.massing.grid.X; x++) n++, (d += a.massing.letter(x, y, z) !== b.massing.letter(x, y, z) ? 1 : 0);
      return d / n;
    }));
    const archDiff = mean(pairs(cxs, (a, b) => {
      const h = (c: Complex) => {
        const m = new Map<string, number>();
        for (const bb of c.buildings) m.set(bb.typology.id, (m.get(bb.typology.id) ?? 0) + bb.columns.length);
        const t = [...m.values()].reduce((x, y) => x + y, 0) || 1;
        return new Map([...m].map(([k, v]) => [k, v / t]));
      };
      return spreadOf(h(a), h(b));
    }));
    const lookDiff = mean(pairs(cxs.map((c) => looksOf(c.voxels.grid)), spreadOf));
    // The wave alone: the massing of the first seed, four seeds of the wave.
    const base = cxs[0];
    const spec = massingSpecFor(SETTINGS[setting], 'blocco');
    const m = massing(spec, 'blocco', base.used);
    const set = setOf(setting);
    const bs = buildingsOf(m, SETTINGS[setting].typologies);
    const masks = cellMasks(set, m, bs);
    const fabs: Fabric[] = [];
    for (let k = 1; k <= 4; k++) {
      const w = wave(set, m, masks, 500 + k);
      if (w.observed) fabs.push({ set, X: w.X, Y: w.Y, Z: w.Z, at: w.observed, letter: m.letter });
    }
    const waveDiff = mean(pairs(fabs, difference));
    const between = mean(cxs.map((c) => coherenceOf(sceneOf(c)).between));
    variance[setting] = { massing: r3(massingDiff), typologies: r3(archDiff), looks: r3(lookDiff), wave: r3(waveDiff), waves: fabs.length, betweenBuildings: r3(between) };
    console.log(`VARIANZA ${setting} (blocco): la massa cambia il ${Math.round(100 * massingDiff)} % dei vani fra due semi; le tipologie distano ${r3(archDiff)}, i colori ${r3(lookDiff)}; l'onda sola (stessa massa) cambia il tassello o la simmetria del ${Math.round(100 * waveDiff)} % dei vani; fra gli edifici di un blocco i colori distano ${r3(between)}`);
    console.log(`la massa di ${setting}, blocco, seme ${base.used}:\n${massingText(base.massing)}`);
  }
  out.variance = variance;
}

// ---------------------------------------------------------------- T543 and T559 beside: the coherence, the detail, the premises

interface Other {
  label: string;
  grid: Grid3;
  palette: Record<string, PaletteEntry>;
  scene: Scene;
}
const others: Other[] = [];
{
  for (const style of ['palazzina', 'popolare', 'villa'] as const) {
    const set = t543Set([...T543_SETS[style], T543_AIR]);
    const m = t543Massing('blocco', 1);
    const w = t543ViaA(set, m.grid, m.letter, 1);
    if (!w.observed) continue;
    const f: Fabric = { set, X: w.X, Y: w.Y, Z: w.Z, at: w.observed, letter: m.letter };
    const grid = t543Voxels(f, 0, 0, w.X - 1, w.Y - 1, 1);
    const top = (x: number, y: number) => {
      let t = 0;
      for (let z = 0; z < m.grid.Z; z++) if ('HBqQkK'.includes(m.letter(x, y, z))) t = z + 1;
      return t;
    };
    const buildings = buildingsByHeight(m.grid.X, m.grid.Y, top, true);
    const palette = T543_PALETTE as Record<string, PaletteEntry>;
    others.push({ label: `T543 ${style}`, grid, palette, scene: { grid, palette, X: m.grid.X, Y: m.grid.Y, buildings } });
    void reachedBays;
  }
  const T559 = [
    { key: 'moderna', models: ['moderna/1', 'moderna/2'], spec: VILLE },
    { key: 'steampunk', models: ['steampunk/1', 'steampunk/2'], spec: OFFICINE },
    { key: 'locanda', models: ['locanda/2', 'locanda/1/seconda'], spec: LOCANDE },
  ];
  for (const t of T559) {
    const sources = t.models.map((at) => benchModel(at)).flatMap((bm) => [loadBenchSource(bm, 1), loadBenchSource(bm, 1, { stairless: true })]);
    const set = buildSet(`conferma/${t.key}`, sources, { target: 50 });
    const cx = t557Complex(set, t.spec);
    for (let s = 1; s <= 8; s++) {
      const m = t557Massing(t.spec, 'blocco', s);
      let any = false;
      for (let y = 0; y < m.grid.Y && !any; y++) for (let x = 0; x < m.grid.X && !any; x++) if ('HY'.includes(m.letter(x, y, 0)) && m.letter(x, y, 1) === 'B') any = true;
      if (!any) continue;
      const r = t557Run(cx, 'blocco', s);
      if (!r.finished || r.grid.X !== m.grid.X * C) continue;
      const top = (x: number, y: number) => {
        let tt = 0;
        for (let z = 0; z < m.grid.Z; z++) if ('HBY'.includes(m.letter(x, y, z))) tt = z + 1;
        return tt;
      };
      const buildings = buildingsByHeight(m.grid.X, m.grid.Y, top, false);
      const palette = cx.program.palette as Record<string, PaletteEntry>;
      others.push({ label: `T559 ${t.key}`, grid: r.grid, palette, scene: { grid: r.grid, palette, X: m.grid.X, Y: m.grid.Y, buildings } });
      break;
    }
  }
  const beside: Record<string, { detail: Detail; coherence: Coherence; premises: Premises }> = {};
  for (const o of others) {
    beside[o.label] = { detail: detailOf(o.grid), coherence: coherenceOf(o.scene), premises: premisesOf(o.scene) };
  }
  for (const setting of SETTING_LIST) {
    const cx = kept.get(`${setting}|blocco|1`) ?? [...kept.entries()].find(([k]) => k.startsWith(`${setting}|blocco|`))?.[1];
    if (cx) beside[`T568 ${setting}`] = { detail: detailOf(cx.voxels.grid), coherence: coherenceOf(sceneOf(cx)), premises: premisesOf(sceneOf(cx)) };
    // And the same complex bare (the wave and the stitching, no facades, no roofs): what the passes add.
    const bare = buildComplex(setting, 'blocco', cx?.seed ?? 1, { bare: true });
    if (bare) beside[`T568 ${setting}, senza vestizione né tetti`] = { detail: detailOf(bare.voxels.grid), coherence: coherenceOf(sceneOf(bare)), premises: premisesOf(sceneOf(bare)) };
  }
  out.beside = beside;
  for (const [k, v] of Object.entries(beside))
    console.log(`ACCANTO ${k}: dettaglio ${JSON.stringify(v.detail)}; coerenza ${JSON.stringify(v.coherence)}; premesse ${JSON.stringify(v.premises)}`);
}

// ---------------------------------------------------------------- photos

if (photos) {
  const dir = path.join(here, 'foto');
  fs.mkdirSync(dir, { recursive: true });
  const bg: [number, number, number] = [236, 233, 226];
  const write = (pic: Picture, name: string) => fs.writeFileSync(path.join(dir, name), png(pic));
  const shot = (g: Grid3, palette: Record<string, PaletteEntry>, view = 0, px = 1) => render(g, palette, view, px === 1 ? DEFAULT_RENDER : { ...DEFAULT_RENDER, px, top: px, front: px });
  const stack = (rows: Picture[]): Picture => {
    const w = Math.max(...rows.map((r) => r.w)), h = rows.reduce((a, r) => a + r.h, 0);
    const data = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) data.set([...bg, 255], i * 4);
    let oy = 0;
    for (const r of rows) {
      for (let y = 0; y < r.h; y++) data.set(r.data.subarray(y * r.w * 4, (y + 1) * r.w * 4), (oy + y) * w * 4);
      oy += r.h;
    }
    return { w, h, data };
  };
  const first = (setting: Setting, ground: Ground) => kept.get(`${setting}|${ground}|1`) ?? [...kept.entries()].find(([k]) => k.startsWith(`${setting}|${ground}|`))?.[1];
  // The blocks, from the front and the back.
  for (const setting of SETTING_LIST) {
    const cx = first(setting, 'blocco');
    if (cx) write(sheet([shot(cx.voxels.grid, cx.voxels.colours.palette, 0), shot(cx.voxels.grid, cx.voxels.colours.palette, 2)], 1, 10, bg), `${setting}-blocco.png`);
    const seedsPics = seeds.slice(0, 3).map((s) => kept.get(`${setting}|blocco|${s}`)).filter((c): c is Complex => !!c).map((c) => shrink(shot(c.voxels.grid, c.voxels.colours.palette), 420));
    if (seedsPics.length) write(sheet(seedsPics, 1, 10, bg), `${setting}-blocchi-semi.png`);
    const lots = seeds.slice(0, 3).map((s) => kept.get(`${setting}|lotto|${s}`)).filter((c): c is Complex => !!c).map((c) => shot(c.voxels.grid, c.voxels.colours.palette));
    if (lots.length) write(sheet(lots, 1, 10, bg), `${setting}-lotti.png`);
  }
  // Neapolis's additions: the villetta and the tower, beside its lot of T543's insula.
  {
    const pics = (['lotto', 'villetta', 'torre'] as Ground[]).map((g) => first('neapolis', g)).filter((c): c is Complex => !!c).map((c) => shot(c.voxels.grid, c.voxels.colours.palette));
    if (pics.length) write(sheet(pics, 1, 12, bg), 'neapolis-insula-villetta-torre.png');
  }
  // Before and after the passes: the wave and the stitching alone, then with the facades and the roofs.
  {
    const rows: Picture[] = [];
    for (const setting of ['neapolis', 'aurora'] as Setting[]) {
      const cx = first(setting, 'blocco');
      if (!cx) continue;
      const bare = buildComplex(setting, 'blocco', cx.seed, { bare: true });
      if (bare) rows.push(sheet([shrink(shot(bare.voxels.grid, bare.voxels.colours.palette), 560), shrink(shot(cx.voxels.grid, cx.voxels.colours.palette), 560)], 1, 12, bg));
    }
    if (rows.length) write(stack(rows), 'prima-e-dopo-la-vestizione.png');
  }
  // Close: three buildings of every setting, at three pixels a voxel.
  {
    const rows: Picture[] = [];
    for (const setting of SETTING_LIST) {
      const cx = first(setting, 'blocco');
      if (!cx) continue;
      const picks = [...cx.buildings].sort((a, b) => b.storeys - a.storeys || b.columns.length - a.columns.length).slice(0, 3);
      rows.push(sheet(picks.map((b) => shot(crop(cx.voxels.grid, b.box.x0 * C - 8, b.box.y0 * C - 12, 0, (b.box.x1 + 1) * C + 8, (b.box.y1 + 1) * C + 8, cx.voxels.grid.Z), cx.voxels.colours.palette, 0, 2)), 1, 12, bg));
    }
    if (rows.length) write(stack(rows), 'edifici-da-vicino.png');
  }
  // Beside T543 and T559: the blocks at the same view and the same width (T559's accanto-a-t543.png).
  {
    const w = 460;
    const rows: Picture[] = [];
    const t543 = others.filter((o) => o.label.startsWith('T543'));
    const t559 = others.filter((o) => o.label.startsWith('T559'));
    if (t543.length) rows.push(sheet(t543.map((o) => shrink(shot(o.grid, o.palette), w)), 1, 12, bg));
    if (t559.length) rows.push(sheet(t559.map((o) => shrink(shot(o.grid, o.palette), w)), 1, 12, bg));
    const mine = SETTING_LIST.map((s) => first(s, 'blocco')).filter((c): c is Complex => !!c);
    if (mine.length) rows.push(sheet(mine.map((c) => shrink(shot(c.voxels.grid, c.voxels.colours.palette), w)), 1, 12, bg));
    if (rows.length) write(stack(rows), 'accanto-a-t543-e-t559.png');
  }
  console.log(`foto in ${path.relative(process.cwd(), dir)}`);
}

if (jsonOut) {
  fs.mkdirSync(path.dirname(path.resolve(jsonOut)), { recursive: true });
  fs.writeFileSync(path.resolve(jsonOut), JSON.stringify(out, (_k, v) => (v instanceof Map ? Object.fromEntries(v) : v instanceof Set ? [...v] : v), 1) + '\n');
  console.log(`misure in ${jsonOut}`);
}
