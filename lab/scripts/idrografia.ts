// T698: the water of today, for docs/design/idrografia.md; offline, without calls, writing nothing in the universes (copies, never the
// originals). Two measures:
//
//   npx vite-node lab/scripts/idrografia.ts -- --oggi universes/<nome>… [--foto <cartella>] [--json f]
//     the seen land of each universe (every plan in maps/ laid as it is): where its water comes from, tile by tile (the river of the draft,
//     the pond, the coastal water, the sea, the water a program draws) and what the programs did of the draft's (kept, eaten, and into what);
//     the rivers: how many pieces, where each piece ends and why (the draft's own line breaks, a program ate the rest, the edge of the seen,
//     the sea), how much they climb (the relief under them) and how far under its banks the kernel lays their water; the places a river
//     crosses and those whose land it parts (only swimming joins the two sides, and the people do not swim); the shores (how high the land
//     stands over the water: climbed out of, or a wall); the lakes (on the relief's hollows or on its slopes); the water at the edge of the
//     seen, where a new hydrography would meet the old one.
//   npx vite-node lab/scripts/idrografia.ts -- --bozza [--mondo collinare|vero|arcipelago] [--seme N] [--lato 40] [--foto <cartella>] [--json f]
//     the generator's water in the wild: a square of places around the start drawn as the draft has it (no plan), with the river's own
//     line (`|noise − 0.5| < 0.014`) apart from what the draft makes of it: how often the line is broken (by the start, the shore, a rock),
//     the pieces, the closed rings, how many reach the sea, how much each climbs; the ponds and the relief under them.
//
// The generator is the universe's own (`modules/world.terrain/logic.lua`, the seed's in these six): a function is added to it here, only in
// the lab (`water_origin`, `lab/idrografia/mondo.ts`), that replays its choices and says for each tile which of them made it water. Its
// nature (the true relief, the archipelago, a planet's) is the one the kernel gives it, as for the draft.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Kernel, Chunk } from '../../src/kernel/kernel';
import type { ChunkPlan } from '../../src/kernel/agents/cartography';
import type { LayoutResult } from '../../src/kernel/layout';
import { LEVEL, worldLevels } from '../../src/kernel/relief';
import { STEP, JUMP } from '../../src/kernel/network';
import { fallsOf, HYDRO_DIR, parseSheet, RIVER_ENDS, sheetErrors, type HydroSheet } from '../../src/kernel/hydro';
import { originOf, seedWorld, seenWorld } from '../idrografia/mondo';
import { png } from './png';

const args = process.argv.filter((a) => a !== '--').slice(2);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const VALUED = ['--json', '--foto', '--mondo', '--seme', '--lato'];
const dirs = args.filter((a, i) => !a.startsWith('--') && !VALUED.includes(args[i - 1] ?? ''));
const report: Record<string, unknown> = {};
const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(1)} %` : '—');
const say = (s: string) => console.log(s);

// ------------------------------------------------------------------------------------ an area: a dense grid over some places

interface Area {
  name: string;
  S: number;
  /** Top-left tile and size, in tiles. */
  x0: number;
  y0: number;
  W: number;
  H: number;
  /** 1 where the tile's place is one of the area's. */
  inside: Uint8Array;
  /** The water one swims, as the plans lay it (the draft's in a draft area). */
  water: Uint8Array;
  /** The draft's water. */
  drawn: Uint8Array;
  /** Where the draft's water comes from (`water_origin`, char codes). */
  origin: Uint8Array;
  /** Walked land (open, not water). */
  walk: Uint8Array;
  /** A lot (a structure stands on it) or a door, a floor of the plans: a wall alone is not (a dry-stone wall, the ruins of a layout; T752). */
  built: Uint8Array;
  /** A ford or a footbridge of the kernel (T703): walked, and the river goes on under it. */
  cross: Uint8Array;
  /** Whether the area's places are laid on the hydrography (their plans have the mark, T708). */
  hydro: boolean;
  /** The relief's level of the tile, before anything is laid. */
  relief: Int16Array;
  /** The level the feet have (the water's surface on water): the kernel's (`groundAt`); the relief's in a draft area. */
  level: Int16Array;
  /** The places of the area. */
  places: Array<{ cx: number; cy: number; lots: number; inhabited?: boolean; targets?: number[] }>;
  trueRelief: boolean;
}

const idx = (a: Area, col: number, row: number) => (col < a.x0 || row < a.y0 || col >= a.x0 + a.W || row >= a.y0 + a.H ? -1 : (row - a.y0) * a.W + (col - a.x0));

function emptyArea(name: string, S: number, places: Array<[number, number]>, trueRelief: boolean): Area {
  const cxs = places.map((p) => p[0]), cys = places.map((p) => p[1]);
  const x0 = Math.min(...cxs) * S, y0 = Math.min(...cys) * S;
  const W = (Math.max(...cxs) + 1) * S - x0, H = (Math.max(...cys) + 1) * S - y0;
  const n = W * H;
  return {
    name, S, x0, y0, W, H, trueRelief, hydro: false,
    inside: new Uint8Array(n), water: new Uint8Array(n), drawn: new Uint8Array(n), origin: new Uint8Array(n).fill(46), walk: new Uint8Array(n), built: new Uint8Array(n), cross: new Uint8Array(n),
    relief: new Int16Array(n), level: new Int16Array(n), places: [],
  };
}

/** The seen land of a universe: one area for each band (the orbit, every planet), with what the plans laid. */
function seenAreas(k: Kernel, name: string): Area[] {
  const S = k.config.chunkSize;
  const swum = (c: string | undefined) => !!c && k.palette[c]?.layer === 'liquid' && k.palette[c]?.cross === 'swim';
  // The ford and the footbridge (T703) are walked: the people pass the river there.
  const crossing = (c: string | undefined) => !!c && (k.palette[c]?.id === 'ford' || k.palette[c]?.id === 'footbridge');
  const walked = (c: string | undefined) => !!c && !k.palette[c]?.solid && (k.palette[c]?.layer !== 'liquid' || crossing(c)) && k.palette[c]?.cross !== 'none';
  // A house has a door or a floor; a wall without them is a wall (the dry-stone walls of the ruins at -5,-5 of the hills, T752).
  const builtCode = (c: string | undefined) => !!c && !crossing(c) && /door|floor/.test(k.palette[c]?.layer ?? '');
  const layout = k as unknown as { layoutOf(ch: Chunk, plan: ChunkPlan, pathCode: string, quiet: boolean): { result: LayoutResult }; pathCode(): string };
  const planned = [...k.chunks.values()].filter((ch) => ch.stage === 'planned');
  const bands = new Map<number, Chunk[]>();
  for (const ch of planned) bands.set(k.bandOf(ch.cx), [...(bands.get(k.bandOf(ch.cx)) ?? []), ch]);
  const out: Area[] = [];
  for (const [band, list] of [...bands].sort((a, b) => a[0] - b[0])) {
    const label = band ? `${name} · ${k.planets()[band - 1]?.name ?? `pianeta ${band}`}` : name;
    const a = emptyArea(label, S, list.map((c) => [c.cx, c.cy]), k.relief.hasCliffs(list[0].cx * S));
    a.hydro = list.some((c) => c.plan?.hydro === true);
    for (const ch of list) {
      const o = originOf(k, ch.cx, ch.cy, ch.plan);
      const lotCells = new Set<number>();
      for (const l of [...ch.lots, ...(ch.blockLot ? [ch.blockLot] : [])]) for (let r = l.y0; r <= l.y1; r++) for (let c = l.x0; c <= l.x1; c++) if (r >= 0 && c >= 0 && r < S && c < S) lotCells.add(r * S + c);
      // The kernel's own test of a place (T703, `Kernel.crossed`): people live there (a house, a block, a person of its plan), and what
      // its people reach (the start, the gates, the doors, the edge of a block's lot), from its layout as the kernel makes it.
      const plan = ch.plan!;
      const inhabited = ch.lots.length > 0 || !!ch.blockLot || plan.objects.some((ob) => !!k.modules.get(ob.module)?.manifest.persona);
      const { result } = layout.layoutOf(ch, plan, layout.pathCode(), true);
      a.places.push({ cx: ch.cx, cy: ch.cy, lots: ch.lots.length, inhabited, targets: [result.start, ...result.mustReach] });
      for (let i = 0; i < S * S; i++) {
        const col = ch.cx * S + (i % S), row = ch.cy * S + Math.floor(i / S);
        const t = idx(a, col, row);
        a.inside[t] = 1;
        a.water[t] = swum(ch.tiles[i]) ? 1 : 0;
        a.drawn[t] = swum(ch.draft[i]) ? 1 : 0;
        a.origin[t] = o.charCodeAt(i);
        a.walk[t] = walked(ch.tiles[i]) ? 1 : 0;
        a.built[t] = lotCells.has(i) || builtCode(ch.tiles[i]) ? 1 : 0;
        a.cross[t] = crossing(ch.tiles[i]) ? 1 : 0;
        a.relief[t] = k.relief.level(col, row);
        a.level[t] = Math.round(k.groundAt(col + 0.5, row + 0.5) / LEVEL);
      }
    }
    out.push(a);
  }
  return out;
}

/** A square of places around the start as the draft has them (no plan): the generator's water in the wild. */
function draftArea(k: Kernel, label: string, side: number): Area {
  const S = k.config.chunkSize;
  const h = Math.floor(side / 2);
  const places: Array<[number, number]> = [];
  for (let cy = -h; cy < side - h; cy++) for (let cx = -h; cx < side - h; cx++) places.push([cx, cy]);
  const a = emptyArea(label, S, places, k.relief.hasCliffs(0));
  const swum = (c: string | undefined) => !!c && k.palette[c]?.layer === 'liquid' && k.palette[c]?.cross === 'swim';
  const walked = (c: string | undefined) => !!c && !k.palette[c]?.solid && k.palette[c]?.layer !== 'liquid' && k.palette[c]?.cross !== 'none';
  for (const [cx, cy] of places) {
    const d = k.placeDraft(cx, cy).join('');
    const o = originOf(k, cx, cy);
    a.places.push({ cx, cy, lots: 0 });
    for (let i = 0; i < S * S; i++) {
      const col = cx * S + (i % S), row = cy * S + Math.floor(i / S);
      const t = idx(a, col, row);
      a.inside[t] = 1;
      a.water[t] = a.drawn[t] = swum(d[i]) ? 1 : 0;
      a.origin[t] = o.charCodeAt(i);
      a.walk[t] = walked(d[i]) ? 1 : 0;
      a.relief[t] = k.relief.level(col, row);
      a.level[t] = a.relief[t];
    }
  }
  return a;
}

// ------------------------------------------------------------------------------------ the measures

const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const ch = (s: string) => s.charCodeAt(0);
const R = ch('R'), r = ch('r');
const isSeaOrigin = (o: number) => o === ch('O') || o === ch('C') || o === ch('S') || o === ch('L');

/** Components of the tiles `on` gives, 4- or 8-connected: for each tile its component (-1 off), and the list of components. */
function components(a: Area, on: (t: number) => boolean, eight = false): { of: Int32Array; list: number[][] } {
  const of = new Int32Array(a.W * a.H).fill(-1);
  const list: number[][] = [];
  const dirs = eight ? N8 : N4;
  for (let s = 0; s < a.W * a.H; s++) {
    if (of[s] >= 0 || !on(s)) continue;
    const comp = [s];
    of[s] = list.length;
    for (let j = 0; j < comp.length; j++) {
      const t = comp[j];
      const c = t % a.W, rr = (t - c) / a.W;
      for (const [dc, dr] of dirs) {
        const nc = c + dc, nr = rr + dr;
        if (nc < 0 || nr < 0 || nc >= a.W || nr >= a.H) continue;
        const u = nr * a.W + nc;
        if (of[u] >= 0 || !on(u)) continue;
        of[u] = list.length;
        comp.push(u);
      }
    }
    list.push(comp);
  }
  return { of, list };
}

const near4 = (a: Area, t: number): number[] => {
  const c = t % a.W, rr = (t - c) / a.W;
  const out: number[] = [];
  for (const [dc, dr] of N4) {
    const nc = c + dc, nr = rr + dr;
    out.push(nc < 0 || nr < 0 || nc >= a.W || nr >= a.H ? -1 : nr * a.W + nc);
  }
  return out;
};
const stats = (xs: number[]) => {
  if (!xs.length) return { n: 0 };
  const s = [...xs].sort((p, q) => p - q);
  return { n: s.length, min: s[0], p50: s[s.length >> 1], p90: s[Math.floor(s.length * 0.9)], max: s[s.length - 1], mean: +(s.reduce((p, q) => p + q, 0) / s.length).toFixed(1) };
};
const hist = (xs: number[], edges: number[]) => {
  const out: Record<string, number> = {};
  for (const x of xs) {
    let i = 0;
    while (i < edges.length && x > edges[i]) i++;
    const key = i === 0 ? `≤${edges[0]}` : i === edges.length ? `>${edges[edges.length - 1]}` : `${edges[i - 1] + 1}-${edges[i]}`;
    out[key] = (out[key] ?? 0) + 1;
  }
  return out;
};

/** What the draft's water became in the plans, and the water the plans draw where the draft had none. */
function inventory(a: Area, k: Kernel | undefined) {
  const by = (o: number) => String.fromCharCode(o);
  const kept: Record<string, number> = {}, eaten: Record<string, number> = {}, into: Record<string, number> = {};
  let added = 0, water = 0;
  for (let t = 0; t < a.W * a.H; t++) {
    if (!a.inside[t]) continue;
    if (a.water[t]) water++;
    if (a.drawn[t] && a.water[t]) kept[by(a.origin[t])] = (kept[by(a.origin[t])] ?? 0) + 1;
    if (a.drawn[t] && !a.water[t] && a.cross[t]) {
      into.guado = (into.guado ?? 0) + 1;
      continue;
    }
    if (a.drawn[t] && !a.water[t]) {
      eaten[by(a.origin[t])] = (eaten[by(a.origin[t])] ?? 0) + 1;
      const what = a.built[t] ? 'costruito' : a.walk[t] ? 'terra che si cammina' : 'solido (alberi, roccia)';
      into[what] = (into[what] ?? 0) + 1;
    }
    if (!a.drawn[t] && a.water[t]) added++;
  }
  void k;
  return { water, kept, eaten, into, added };
}

/** The rivers: the tiles of the river's line that are water (in the plans, or in the draft), their pieces and their ends. */
function rivers(a: Area, draft: boolean) {
  const on = (t: number) => !!a.inside[t] && a.origin[t] === R && (draft ? !!a.drawn[t] : !!a.water[t] || !!a.cross[t]);
  const four = components(a, on);
  const eight = components(a, on, true);
  const ends: Record<string, number> = {};
  const endAt: Array<{ t: number; why: string }> = [];
  let loops = 0, toSea = 0, both = 0;
  const lengths: number[] = [];
  for (const comp of four.list) {
    lengths.push(comp.length);
    let e = 0, sea = 0;
    for (const t of comp) {
      const nb = near4(a, t);
      const deg = nb.filter((u) => u >= 0 && on(u)).length;
      const seaHere = nb.some((u) => u >= 0 && a.inside[u] && (draft ? a.drawn[u] : a.water[u]) && isSeaOrigin(a.origin[u]));
      if (seaHere) sea++;
      if (deg > 1) continue;
      e++;
      // Why the river ends here, in this order: it flows into other water; the seen ends; the draft goes on and a program ate it; the draft's
      // own line breaks (a corner only, a rock, the shore, the start).
      let why: string;
      const other = nb.find((u) => u >= 0 && a.inside[u] && (draft ? a.drawn[u] : a.water[u]) && !on(u));
      if (other !== undefined) why = isSeaOrigin(a.origin[other]) ? 'nel mare' : a.origin[other] === ch('P') ? 'in uno stagno' : 'in acqua di un programma';
      else if (nb.some((u) => u < 0 || !a.inside[u])) why = 'al limite del visto';
      else if (!draft && nb.some((u) => u >= 0 && a.origin[u] === R && a.drawn[u] && !a.water[u])) why = 'mangiato da un programma';
      else {
        const c = t % a.W, rr = (t - c) / a.W;
        const diag = N8.slice(4).some(([dc, dr]) => {
          const u = idx(a, a.x0 + c + dc, a.y0 + rr + dr);
          return u >= 0 && on(u);
        });
        const cut = nb.some((u) => u >= 0 && a.origin[u] === r);
        why = diag ? 'la bozza: solo un angolo' : cut ? 'la bozza: la riva, una roccia, il centro' : 'la bozza: la linea finisce';
      }
      ends[why] = (ends[why] ?? 0) + 1;
      endAt.push({ t, why });
    }
    if (e === 0) loops++;
    if (sea) toSea++;
    if (sea && e === 0) both++;
  }
  return { pieces: four.list.length, pieces8: eight.list.length, tiles: lengths.reduce((p, q) => p + q, 0), lengths: stats(lengths), loops, toSea, ends, endAt, of: four.of, list: four.list };
}

/**
 * Where every piece of a river of the hydrography goes (T708): a river is as wide as its discharge, so its ends are not tiles with one
 * neighbour (what `rivers` counts for the line of the noise, one or two tiles wide): a piece is a 4-connected body of river water (its fords
 * and footbridges with it), and what it touches says where it goes: the sea, a lake, the bed where it dries, the edge of the seen (the
 * sheet goes on beyond). A piece that touches none is a stump or a ring: what the hydrography must never leave. And the pieces a program
 * ate the end of: river water of the draft that the plan made land beside it.
 */
function outlets(a: Area, rv: ReturnType<typeof rivers>) {
  const D = ch('D'), P = ch('P');
  const goes: Record<string, number> = { mare: 0, lago: 0, secca: 0, 'limite del visto': 0, 'senza sbocco': 0 };
  let eaten = 0, many = 0;
  const stumps: number[] = [];
  for (const comp of rv.list) {
    let sea = false, lake = false, dry = false, edge = false, ate = false;
    for (const t of comp)
      for (const u of near4(a, t)) {
        if (u < 0 || !a.inside[u]) {
          edge = true;
          continue;
        }
        if (a.water[u] && isSeaOrigin(a.origin[u])) sea = true;
        if (a.water[u] && a.origin[u] === P) lake = true;
        if (a.origin[u] === D) dry = true;
        if (a.origin[u] === R && a.drawn[u] && !a.water[u] && !a.cross[u]) ate = true;
      }
    const ways = [sea && 'mare', lake && 'lago', dry && 'secca', edge && 'limite del visto'].filter(Boolean) as string[];
    if (!ways.length) {
      goes['senza sbocco']++;
      stumps.push(comp[0]);
    }
    for (const w of ways) goes[w]++;
    if (ways.length > 1) many++;
    if (ate) eaten++;
  }
  return { pieces: rv.list.length, goes, piecesWithMoreThanOneWay: many, eatenByAProgram: eaten, stumps: stumps.map((t) => [a.x0 + (t % a.W), a.y0 + Math.floor(t / a.W)]) };
}

/** The sheets of the hydrography written in the universe (§ 4.5 of the study): their rivers, where they end, the levels, the lakes, the falls. */
function sheets(k: Kernel) {
  const out: Record<string, unknown> = {};
  for (const p of Object.keys(k.files).filter((f) => f.startsWith(HYDRO_DIR)).sort()) {
    const sheet = parseSheet(k.files[p]) as HydroSheet | undefined;
    if (!sheet) {
      out[p] = 'non si legge';
      continue;
    }
    const ends: Record<string, number> = {}, from: Record<string, number> = {};
    for (const rv of sheet.rivers) (ends[rv.end] = (ends[rv.end] ?? 0) + 1), (from[rv.from] = (from[rv.from] ?? 0) + 1);
    // Criterion 14: no level rises downstream; criterion 15: every river ends somewhere.
    let rises = 0;
    for (const rv of sheet.rivers) for (let i = 1; i < rv.level.length; i++) if (rv.level[i] > rv.level[i - 1]) rises++;
    const nowhere = sheet.rivers.filter((rv) => !RIVER_ENDS.includes(rv.end)).length;
    // Every river to its trunk's end, tributaries included.
    const finals: Record<string, number> = {};
    for (const rv0 of sheet.rivers) {
      let rv = rv0;
      for (let g = 0; g < 4096 && rv.end === 'river'; g++) {
        const next = sheet.rivers.find((o) => o !== rv && o.cells.includes(rv.to));
        if (!next) break;
        rv = next;
      }
      finals[rv.end] = (finals[rv.end] ?? 0) + 1;
    }
    const falls = fallsOf(sheet);
    out[p.slice(HYDRO_DIR.length, -5)] = {
      rivers: sheet.rivers.length, from, ends, toTheEnd: finals, rises, nowhere,
      springs: sheet.rivers.filter((rv) => rv.from === 'spring').length, deltas: sheet.rivers.filter((rv) => rv.delta).length, dryBeds: sheet.rivers.filter((rv) => rv.dry).length,
      lakes: sheet.lakes.length, salt: sheet.lakes.filter((l) => l.terminal).length, plain: sheet.lakes.filter((l) => l.dug).length,
      falls: falls.length, fallsOverJump: falls.filter((f) => f.high).length, highestFall: Math.max(0, ...falls.map((f) => f.drop)),
      gorgeCells: sheet.rivers.reduce((n, rv) => n + rv.cut.filter((c) => c > STEP * 4).length, 0),
      seen: sheet.seen?.length ?? 0, errors: sheetErrors(sheet),
    };
  }
  return out;
}

/** How much a river climbs: the relief under each piece, and where the kernel lays its water (the feet's level). */
function climbs(a: Area, rv: ReturnType<typeof rivers>, draft: boolean) {
  const span: number[] = [], sunk: number[] = [], levels: number[] = [], falls: number[] = [];
  let sunkTiles = 0, sunk4 = 0, sunk8 = 0;
  for (const comp of rv.list) {
    if (comp.length < 8) continue;
    let lo = Infinity, hi = -Infinity;
    const lv = new Set<number>();
    for (const t of comp) {
      lo = Math.min(lo, a.relief[t]);
      hi = Math.max(hi, a.relief[t]);
      if (!draft) {
        lv.add(a.level[t]);
        const s = a.relief[t] - a.level[t];
        if (s > 0) sunkTiles++;
        if (s > 4) sunk4++;
        if (s > 8) sunk8++;
        sunk.push(s);
        for (const u of near4(a, t)) if (u > t && u >= 0 && a.inside[u] && a.water[u] && Math.abs(a.level[u] - a.level[t]) > STEP) falls.push(Math.abs(a.level[u] - a.level[t]));
      }
    }
    span.push(hi - lo);
    if (!draft) levels.push(lv.size);
  }
  return { span: stats(span), spanHist: hist(span, [2, 4, 8, 16, 32]), ...(draft ? {} : { sunk: stats(sunk), sunkTiles, sunk4, sunk8, surfaces: stats(levels), falls: falls.length, maxFall: falls.length ? Math.max(...falls) : 0 }) };
}

/** The shores: how high the walked land beside the water stands over its surface (levels), by what water it is. */
function shores(a: Area) {
  const kinds: Record<string, number[]> = {};
  for (let t = 0; t < a.W * a.H; t++) {
    if (!a.inside[t] || !a.water[t]) continue;
    const kind = isSeaOrigin(a.origin[t]) ? 'mare' : a.origin[t] === R ? 'fiume' : a.origin[t] === ch('P') ? 'stagno' : a.drawn[t] ? 'altra' : 'di un programma';
    for (const u of near4(a, t)) {
      if (u < 0 || !a.inside[u] || !a.walk[u]) continue;
      (kinds[kind] ??= []).push(a.level[u] - a.level[t]);
    }
  }
  const out: Record<string, unknown> = {};
  for (const [kind, ds] of Object.entries(kinds)) {
    const out1 = ds.filter((d) => d <= STEP).length, jump = ds.filter((d) => d > STEP && d <= JUMP).length, wall = ds.filter((d) => d > JUMP).length;
    out[kind] = { lati: ds.length, 'si esce (entro un gradino)': pct(out1, ds.length), 'col salto': pct(jump, ds.length), muro: pct(wall, ds.length), sotto: ds.filter((d) => d < 0).length, piu_alta: Math.max(...ds) };
  }
  return out;
}

/** The lakes and ponds (bodies of water with no river and no sea): on a hollow of the relief, or on its slope. */
function lakes(a: Area, draft: boolean) {
  // In a world of the hydrography (T708) a lake is the sheet's (P), apart from the rivers that run into it and out of it.
  const wet = (t: number) => !!a.inside[t] && (draft ? !!a.drawn[t] : !!a.water[t]) && (!a.hydro || a.origin[t] === ch('P'));
  const bodies = components(a, wet);
  let n = 0, inHollow = 0, hollowTiles = 0, tiles = 0, programs = 0;
  const under: number[] = [], over: number[] = [], sizes: number[] = [];
  for (const comp of bodies.list) {
    if (comp.some((t) => a.origin[t] === R || isSeaOrigin(a.origin[t]))) continue;
    if (comp.length < 4) continue;
    n++;
    tiles += comp.length;
    sizes.push(comp.length);
    if (comp.every((t) => !a.drawn[t])) programs++;
    let lo = Infinity, hi = -Infinity, rim = Infinity, edge = false;
    for (const t of comp) {
      lo = Math.min(lo, a.relief[t]);
      hi = Math.max(hi, a.relief[t]);
      for (const u of near4(a, t)) {
        if (u < 0 || !a.inside[u]) edge = true;
        else if (!wet(u)) rim = Math.min(rim, a.relief[u]);
      }
    }
    if (edge) continue;
    under.push(hi - lo);
    // On a hollow: the water at the lowest of its rim would cover all of it (the relief under it never higher than its rim's lowest).
    over.push(Math.max(0, hi - rim));
    if (hi <= rim) {
      inHollow++;
      hollowTiles += comp.length;
    }
  }
  return { bodies: n, tiles, sizes: stats(sizes), fromPrograms: programs, measured: under.length, inHollow, hollowShare: pct(inHollow, under.length), reliefUnder: stats(under), overRim: stats(over) };
}

/**
 * The places a river crosses (its water on two sides of the place) and those whose walked land only swimming joins; of those, the ones
 * with buildings on two parts, and the kernel's own test (T752): a place people live in whose start, gates and doors the feet do not
 * join (walked tiles, fords and footbridges, within a step), which must be none; an empty place may be parted (rule 10: one swims,
 * the footbridges are for the places people live in, D4 of T698, ADR-0379).
 */
function cuts(a: Area) {
  const S = a.S;
  let crossed = 0, parted = 0, partedBuilt = 0, partedRiver = 0, withWater = 0;
  const partedBuiltAt: Array<[number, number]> = [];
  const inhabitedParted: Array<[number, number]> = [];
  let gatesParted = 0, inhabited = 0;
  for (const p of a.places) {
    const cells: number[] = [];
    for (let rr = 0; rr < S; rr++) for (let c = 0; c < S; c++) cells.push(idx(a, p.cx * S + c, p.cy * S + rr));
    if (p.inhabited) inhabited++;
    if (!cells.some((t) => a.water[t])) continue;
    withWater++;
    if (p.targets) {
      // The parts on foot within a step, as the kernel's test reads them.
      const foot = new Int32Array(S * S).fill(-1);
      let n = 0;
      for (let s = 0; s < S * S; s++) {
        if (foot[s] >= 0 || !a.walk[cells[s]]) continue;
        const comp = [s];
        foot[s] = n;
        for (let j = 0; j < comp.length; j++) {
          const q = comp[j], c = q % S, rr = Math.floor(q / S);
          for (const [dc, dr] of N4) {
            const nc = c + dc, nr = rr + dr;
            if (nc < 0 || nr < 0 || nc >= S || nr >= S) continue;
            const u = nr * S + nc;
            if (foot[u] >= 0 || !a.walk[cells[u]] || Math.abs(a.level[cells[u]] - a.level[cells[q]]) > STEP) continue;
            foot[u] = n;
            comp.push(u);
          }
        }
        n++;
      }
      const reached = new Set(p.targets.filter((t) => t >= 0 && t < S * S && foot[t] >= 0).map((t) => foot[t]));
      if (reached.size > 1) {
        if (p.inhabited) inhabitedParted.push([p.cx, p.cy]);
        else gatesParted++;
      }
    }
    // A river crosses the place: its line's water on two of its sides.
    const sides = new Set<number>();
    cells.forEach((t, i) => {
      if (!a.water[t] || a.origin[t] !== R) return;
      const c = i % S, rr = Math.floor(i / S);
      if (c === 0) sides.add(0);
      if (c === S - 1) sides.add(1);
      if (rr === 0) sides.add(2);
      if (rr === S - 1) sides.add(3);
    });
    if (sides.size >= 2) crossed++;
    // The walked land of the place in parts of 8 tiles or more; parted when only the water joins two of them.
    const local = new Int32Array(S * S).fill(-1);
    const parts: number[][] = [];
    for (let s = 0; s < S * S; s++) {
      if (local[s] >= 0 || !a.walk[cells[s]]) continue;
      const comp = [s];
      local[s] = parts.length;
      for (let j = 0; j < comp.length; j++) {
        const q = comp[j], c = q % S, rr = Math.floor(q / S);
        for (const [dc, dr] of N4) {
          const nc = c + dc, nr = rr + dr;
          if (nc < 0 || nr < 0 || nc >= S || nr >= S) continue;
          const u = nr * S + nc;
          if (local[u] >= 0 || !a.walk[cells[u]]) continue;
          local[u] = parts.length;
          comp.push(u);
        }
      }
      parts.push(comp);
    }
    const big = parts.filter((c) => c.length >= 8);
    if (big.length < 2) continue;
    // Joined through the water? Merge walked and water and count again.
    const both = new Int32Array(S * S).fill(-1);
    let n = 0;
    for (let s = 0; s < S * S; s++) {
      if (both[s] >= 0 || !(a.walk[cells[s]] || a.water[cells[s]])) continue;
      const comp = [s];
      both[s] = n;
      for (let j = 0; j < comp.length; j++) {
        const q = comp[j], c = q % S, rr = Math.floor(q / S);
        for (const [dc, dr] of N4) {
          const nc = c + dc, nr = rr + dr;
          if (nc < 0 || nr < 0 || nc >= S || nr >= S) continue;
          const u = nr * S + nc;
          if (both[u] >= 0 || !(a.walk[cells[u]] || a.water[cells[u]])) continue;
          both[u] = n;
          comp.push(u);
        }
      }
      n++;
    }
    const joinedBySwim = new Set(big.map((c) => both[c[0]]));
    if (joinedBySwim.size < big.length) {
      parted++;
      const builtParts = big.filter((c) => c.some((q) => {
        const cc = q % S, rr = Math.floor(q / S);
        return N4.some(([dc, dr]) => {
          const t = idx(a, p.cx * S + cc + dc, p.cy * S + rr + dr);
          return t >= 0 && a.built[t];
        });
      })).length;
      if (builtParts >= 2) (partedBuilt++, partedBuiltAt.push([p.cx, p.cy]));
      if (cells.some((t) => a.water[t] && a.origin[t] === R)) partedRiver++;
    }
  }
  return { places: a.places.length, withWater, crossedByRiver: crossed, partedBySwimming: parted, partedWithBuildingsOnTwoSides: partedBuilt, partedBuiltAt, partedWhereARiverRuns: partedRiver, inhabited, inhabitedParted, emptyWithGatesParted: gatesParted };
}

/** The water at the edge of the seen: tiles of water on the border of a seen place whose neighbour across is not seen, in runs. */
function frontier(a: Area) {
  const runs: Record<string, number> = {};
  let tiles = 0;
  const seen = new Set<number>();
  for (let t = 0; t < a.W * a.H; t++) {
    if (!a.inside[t] || !a.water[t] || seen.has(t)) continue;
    const out = near4(a, t).some((u) => u < 0 || !a.inside[u]);
    if (!out) continue;
    // A run: the water of the edge joined along it.
    const run = [t];
    seen.add(t);
    for (let j = 0; j < run.length; j++)
      for (const u of near4(a, run[j])) {
        if (u < 0 || seen.has(u) || !a.inside[u] || !a.water[u] || !near4(a, u).some((v) => v < 0 || !a.inside[v])) continue;
        seen.add(u);
        run.push(u);
      }
    tiles += run.length;
    const kind = run.some((q) => isSeaOrigin(a.origin[q])) ? 'mare' : run.some((q) => a.origin[q] === R) ? 'fiume' : run.some((q) => a.origin[q] === ch('P')) ? 'stagno' : 'di un programma';
    runs[kind] = (runs[kind] ?? 0) + 1;
  }
  return { tiles, runs };
}

/** In the hills the feet and the network of a place alone may lay the same water at two levels (T504 made them one only for the true relief). */
function hillsNetwork(k: Kernel) {
  const S = k.config.chunkSize;
  const liquid = (code: string) => k.palette[code]?.layer === 'liquid';
  let tiles = 0, differ = 0, max = 0, places = 0;
  for (const c of k.chunks.values()) {
    if (c.stage !== 'planned' || k.relief.hasCliffs(c.cx * S)) continue;
    const alone = worldLevels([{ cx: c.cx, cy: c.cy, tiles: c.tiles, draft: c.draft }], S, liquid, (col, row) => k.relief.level(col, row), k.seaLevel)[0];
    let d = 0;
    for (let i = 0; i < S * S; i++) {
      if (!liquid(c.tiles[i])) continue;
      tiles++;
      const feet = Math.round(k.groundAt(c.cx * S + (i % S) + 0.5, c.cy * S + Math.floor(i / S) + 0.5) / LEVEL);
      const gap = Math.abs(feet - alone[i]);
      if (gap) (d++, (max = Math.max(max, gap)));
    }
    differ += d;
    if (d) places++;
  }
  return { waterTiles: tiles, differ, places, max };
}

// ------------------------------------------------------------------------------------ the pictures

function picture(a: Area, rv: ReturnType<typeof rivers>, file: string, scale: number, stumps: Array<[number, number]> = []): void {
  const w = a.W * scale, h = a.H * scale;
  const data = new Uint8ClampedArray(w * h * 4);
  let lo = Infinity, hi = -Infinity;
  for (let t = 0; t < a.W * a.H; t++) if (a.inside[t]) (lo = Math.min(lo, a.relief[t])), (hi = Math.max(hi, a.relief[t]));
  const put = (t: number, rgb: [number, number, number]) => {
    const c = t % a.W, rr = (t - c) / a.W;
    for (let y = 0; y < scale; y++)
      for (let x = 0; x < scale; x++) {
        const p = ((rr * scale + y) * w + c * scale + x) * 4;
        data[p] = rgb[0];
        data[p + 1] = rgb[1];
        data[p + 2] = rgb[2];
        data[p + 3] = 255;
      }
  };
  for (let t = 0; t < a.W * a.H; t++) {
    if (!a.inside[t]) {
      put(t, [17, 17, 17]);
      continue;
    }
    const o = a.origin[t];
    if (a.water[t]) put(t, isSeaOrigin(o) ? [29, 63, 115] : o === R ? [60, 140, 255] : o === ch('P') ? [69, 198, 214] : a.drawn[t] ? [90, 120, 200] : [163, 91, 214]);
    else if (a.drawn[t]) put(t, o === R ? [240, 140, 30] : [214, 176, 74]);
    else if (a.built[t]) put(t, [70, 66, 62]);
    else if (o === r) put(t, [235, 120, 170]);
    else {
      const v = hi > lo ? (a.relief[t] - lo) / (hi - lo) : 0.5;
      const g = Math.round(95 + 130 * v);
      put(t, a.walk[t] ? [g, g, Math.round(g * 0.88)] : [Math.round(g * 0.55), Math.round(g * 0.7), Math.round(g * 0.5)]);
    }
  }
  // The borders of the places, faint.
  for (let rr = 0; rr < a.H; rr++)
    for (let c = 0; c < a.W; c++)
      if ((c + a.x0) % a.S === 0 || (rr + a.y0) % a.S === 0) {
        const p = (rr * scale * w + c * scale) * 4;
        data[p] = Math.max(0, data[p] - 30);
        data[p + 1] = Math.max(0, data[p + 1] - 30);
        data[p + 2] = Math.max(0, data[p + 2] - 30);
      }
  // The ends of the rivers: red the draft's own, orange a program's, yellow the edge of the seen, green the sea or a pond.
  const colour: Record<string, [number, number, number]> = { 'nel mare': [40, 220, 70], 'in uno stagno': [40, 220, 70], 'in acqua di un programma': [40, 220, 70], 'al limite del visto': [255, 230, 0], 'mangiato da un programma': [255, 150, 0] };
  // In a world of the hydrography a tile of a river with one neighbour is where it springs (green); a piece without an outlet is marked red.
  const ends = a.hydro ? [...rv.endAt.filter((e) => e.why.startsWith('la bozza')).map((e) => ({ t: e.t, why: 'sorgente' })), ...stumps.map(([x, y]) => ({ t: idx(a, x, y), why: 'senza sbocco' }))] : rv.endAt;
  if (a.hydro) colour.sorgente = [40, 220, 90];
  for (const e of ends) {
    const c = e.t % a.W, rr = (e.t - c) / a.W;
    const rgb = colour[e.why] ?? [255, 40, 40];
    for (let y = -1; y <= 1; y++)
      for (let x = -1; x <= 1; x++) {
        const t = idx(a, a.x0 + c + x, a.y0 + rr + y);
        if (t >= 0) put(t, rgb);
      }
  }
  writeFileSync(file, png({ w, h, data }));
}

// ------------------------------------------------------------------------------------ the runs

function printRivers(label: string, rv: ReturnType<typeof rivers>, cl: ReturnType<typeof climbs>) {
  say(`  ${label}: ${rv.tiles} caselle in ${rv.pieces} pezzi (${rv.pieces8} contando gli angoli); lunghezze ${JSON.stringify(rv.lengths)}`);
  say(`    anelli chiusi ${rv.loops}; pezzi che toccano il mare ${rv.toSea}; dove finiscono: ${JSON.stringify(rv.ends)}`);
  say(`    il rilievo sotto ogni pezzo di 8 caselle o più (livelli fra il più basso e il più alto): ${JSON.stringify(cl.span)} ${JSON.stringify(cl.spanHist)}`);
  if (cl.sunk) say(`    l'acqua sotto il rilievo che il generatore le dà: ${JSON.stringify(cl.sunk)}; caselle sotto: ${cl.sunkTiles}, di oltre 4 livelli ${cl.sunk4}, di oltre 8 ${cl.sunk8}; peli per pezzo ${JSON.stringify(cl.surfaces)}; salti fra due caselle d'acqua oltre il gradino ${cl.falls} (al più ${cl.maxFall})`);
}

async function today(): Promise<void> {
  const foto = opt('--foto');
  if (foto) mkdirSync(foto, { recursive: true });
  for (const dir of dirs) {
    const t0 = performance.now();
    const { k, name, loaded, plans } = await seenWorld(dir);
    say(`\n# ${name}: ${loaded} luoghi posati su ${plans} piani, seme ${k.config.seed}, rilievo ${k.nature().relief ?? 'collinare'}, geografia ${k.nature().geography}, mare al livello ${k.seaLevel} (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
    const out: Record<string, unknown> = {};
    for (const a of seenAreas(k, name)) {
      const inv = inventory(a, k);
      const rvDraft = rivers(a, true), rvPlan = rivers(a, false);
      const clDraft = climbs(a, rvDraft, true), clPlan = climbs(a, rvPlan, false);
      const sh = shores(a), lk = lakes(a, false), cu = cuts(a), fr = frontier(a);
      say(`\n## ${a.name}: ${a.places.length} luoghi, rilievo ${a.trueRelief ? 'vero' : 'collinare'}`);
      say(`  acqua nei piani: ${inv.water} caselle; dalla bozza tenuta ${JSON.stringify(inv.kept)} (R fiume, P stagno, C acqua di costa, O/S mare, L laguna); messa dai programmi ${inv.added}`);
      say(`  acqua della bozza tolta dai programmi: ${JSON.stringify(inv.eaten)}, diventata ${JSON.stringify(inv.into)}`);
      if (!a.hydro) {
        printRivers('i fiumi della bozza sul visto', rvDraft, clDraft);
        printRivers('i fiumi nei piani', rvPlan, clPlan);
      } else {
        // A river of the hydrography is as wide as its discharge: its ends are not tiles with one neighbour (`outlets` below says where each piece goes).
        say(`  i fiumi dell'idrografia nei piani: ${rvPlan.tiles} caselle in ${rvPlan.pieces} pezzi (${rvPlan.pieces8} contando gli angoli); lunghezze ${JSON.stringify(rvPlan.lengths)}`);
        say(`    il rilievo sotto ogni pezzo: ${JSON.stringify(clPlan.span)}; l'acqua sotto il rilievo del generatore ${JSON.stringify(clPlan.sunk)}; peli per pezzo ${JSON.stringify(clPlan.surfaces)}; salti fra due caselle d'acqua oltre il gradino ${clPlan.falls} (al più ${clPlan.maxFall})`);
      }
      say(`  le rive (livelli della terra sopra il pelo, lati d'acqua con la terra che si cammina): ${JSON.stringify(sh)}`);
      say(`  laghi e stagni (né fiume né mare, 4 caselle o più): ${JSON.stringify(lk)}`);
      say(`  i luoghi: ${JSON.stringify(cu)}`);
      say(`  l'acqua al limite del visto: ${JSON.stringify(fr)}`);
      const ol = a.hydro ? outlets(a, rvPlan) : undefined;
      if (ol) say(`  i fiumi dell'idrografia, pezzo per pezzo (un pezzo largo quanto la sua portata): ${JSON.stringify(ol)}`);
      out[a.name] = { outlets: ol, places: a.places.length, trueRelief: a.trueRelief, inventory: inv, riversDraft: { ...rvDraft, endAt: undefined, of: undefined, list: undefined, climb: clDraft }, riversPlan: { ...rvPlan, endAt: undefined, of: undefined, list: undefined, climb: clPlan }, shores: sh, lakes: lk, places_: cu, frontier: fr };
      if (foto) picture(a, rvPlan, path.join(foto, `oggi-${a.name.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()}.png`), 2, (ol?.stumps ?? []) as Array<[number, number]>);
    }
    const sh = sheets(k);
    if (Object.keys(sh).length) {
      say(`
## i fogli dell'idrografia scritti`);
      for (const [key, v] of Object.entries(sh)) say(`  ${key}: ${JSON.stringify(v)}`);
      out.sheets = sh;
    }
    if (!k.relief.hasCliffs(0) || k.planets().length) {
      const hn = hillsNetwork(k);
      if (hn.waterTiles) say(`  colline: l'acqua dove la rete di un luogo da solo e i piedi la mettono a livelli diversi: ${hn.differ} caselle su ${hn.waterTiles} in ${hn.places} luoghi, al più ${hn.max} livelli`);
      out.hillsNetwork = hn;
    }
    report[name] = out;
  }
}

async function wild(): Promise<void> {
  const kind = opt('--mondo') ?? 'collinare';
  const seed = Number(opt('--seme') ?? 1337);
  const side = Number(opt('--lato') ?? 40);
  const foto = opt('--foto');
  if (foto) mkdirSync(foto, { recursive: true });
  const t0 = performance.now();
  const k = await seedWorld(kind, seed);
  const a = draftArea(k, `bozza ${kind} seme ${seed}`, side);
  say(`\n# ${a.name}: ${side} × ${side} luoghi (${a.W} × ${a.H} caselle) in ${((performance.now() - t0) / 1000).toFixed(0)} s; mare al livello ${k.seaLevel}`);
  // The river's line against what the draft makes of it.
  let line = 0, drawnLine = 0;
  const cut: Record<string, number> = {};
  for (let t = 0; t < a.W * a.H; t++) {
    if (a.origin[t] !== R && a.origin[t] !== r) continue;
    line++;
    if (a.origin[t] === R) drawnLine++;
  }
  // Where the line is cut, by what the draft has there.
  for (let t = 0; t < a.W * a.H; t++) {
    if (a.origin[t] !== r) continue;
    const c = t % a.W, rr = (t - c) / a.W;
    const col = a.x0 + c, row = a.y0 + rr;
    const code = k.placeDraft(Math.floor(col / a.S), Math.floor(row / a.S))[((row % a.S) + a.S) % a.S][((col % a.S) + a.S) % a.S];
    const why = Math.abs(col) < 3 && Math.abs(row) < 3 ? 'il centro' : code === 's' ? 'la spiaggia' : code === 'o' ? 'il mare' : code === 'r' ? 'una roccia' : code === 'k' ? 'il monte' : `«${code}»`;
    cut[why] = (cut[why] ?? 0) + 1;
  }
  const rv = rivers(a, true);
  const cl = climbs(a, rv, true);
  const lk = lakes(a, true);
  say(`  la linea del fiume: ${line} caselle, acqua ${drawnLine} (${pct(drawnLine, line)}); interrotta da ${JSON.stringify(cut)}`);
  printRivers('i fiumi della bozza', rv, cl);
  say(`  stagni e oasi della bozza (4 caselle o più, interi nella finestra): ${JSON.stringify(lk)}`);
  // The open sea and the coasts in the window.
  let sea = 0, land = 0;
  for (let t = 0; t < a.W * a.H; t++) (a.origin[t] === ch('O') || a.origin[t] === ch('S') ? sea++ : land++);
  say(`  mare aperto ${pct(sea, sea + land)} della finestra`);
  report[a.name] = { side, line, drawnLine, cut, rivers: { ...rv, endAt: undefined, of: undefined, list: undefined }, climb: cl, lakes: lk, seaShare: sea / (sea + land) };
  if (foto) picture(a, rv, path.join(foto, `bozza-${kind}-${seed}.png`), 1);
}

if (args.includes('--oggi')) await today();
else if (args.includes('--bozza')) await wild();
else say('uso: --oggi universes/<nome>… | --bozza [--mondo collinare|vero|arcipelago] [--seme N] [--lato 40]');
const json = opt('--json');
if (json) {
  mkdirSync(path.dirname(json), { recursive: true });
  writeFileSync(json, JSON.stringify(report, null, 1) + '\n');
}
process.exit(0);
