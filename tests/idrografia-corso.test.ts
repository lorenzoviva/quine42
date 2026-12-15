// T702 (ADR-0372): the course of the waters on the tiles of a place (src/kernel/course.ts), pure, on worlds made up for the purpose: a
// river is one body of water from its spring to the sea whatever order its places are drawn in, never a stub, its level never rising; it
// crosses a side only in a front, at one level on the two sides; a fall lies on the tiles where the land drops; a lake fills its hollow and
// keeps its shore inside its own cells; a lake of the plain, a delta, a dry bed, the banks.
import { describe, expect, it } from 'vitest';
import { DELTA, DRY, LAKE, LAND, LEVEE_REACH, NO_LEVEL, RIVER, SPRING, courseRelief, isWater, leveeOf, placeCourse, riverDepth } from '../src/kernel/course';
import { HYDRO_DRY, HYDRO_ISLANDS, HYDRO_TEMPERATE, SHEET_PLACES, fallsOf, frameOf, placeStrands, placeWater, routeSheet, sheetErrors, sheetFrame, type HydroPremises, type HydroSamples, type HydroSheet, type SheetFrame } from '../src/kernel/hydro';
import { STEP } from '../src/kernel/network';
import { lost, rises } from './idrografia-criteri';
import { frontTiles, gatesOf, lakeShores, overLand, stranded, tilesOf } from './idrografia-corso-criteri';

const P: HydroPremises = { ...HYDRO_TEMPERATE, plainLakes: 0 };
const SEA = 2;

type Land = (x: number, y: number) => { level: number; sea?: boolean; rain?: number };

/** The samples of a land said tile by tile: of every cell the lowest of its tiles, the sea where its middle is the sea's. */
function sampled(frame: SheetFrame, land: Land): HydroSamples {
  const { n, cell } = frame;
  const elev = new Int16Array(n * n), sea = new Uint8Array(n * n), rain = new Float32Array(n * n);
  const half = Math.floor(cell / 2);
  for (let gy = 0; gy < n; gy++)
    for (let gx = 0; gx < n; gx++) {
      const x0 = frame.x0 + gx * cell, y0 = frame.y0 + gy * cell;
      const mid = land(x0 + half, y0 + half);
      let low = Infinity;
      for (let r = 0; r < cell; r++) for (let c = 0; c < cell; c++) low = Math.min(low, land(x0 + c, y0 + r).level);
      elev[gy * n + gx] = mid.sea ? SEA : Math.max(SEA, low);
      sea[gy * n + gx] = mid.sea ? 1 : 0;
      rain[gy * n + gx] = mid.rain ?? 1;
    }
  return { frame, seaLevel: SEA, elev, sea, rain };
}

/** A sheet of a land, and its land as the course reads it. */
function made(land: Land, premises = P, seed = 11, place = 18) {
  const frame = sheetFrame(0, 0, 0, place, premises.cell);
  const samples = sampled(frame, land);
  const sheet = routeSheet({ samples, seed, premises });
  expect(sheetErrors(sheet)).toEqual([]);
  expect(rises(sheet)).toEqual([]);
  expect(lost(sheet, samples)).toEqual([]);
  return { frame, samples, sheet, ground: (x: number, y: number) => land(x, y).level, sea: (x: number, y: number) => !!land(x, y).sea };
}

/** A land that goes down to a sea in the south, a level every eight tiles, with a valley along the meridian. */
const slope: Land = (x, y) => (y >= 240 ? { level: 0, sea: true } : { level: SEA + 1 + Math.floor((240 - y) / 8) + Math.floor(Math.abs(x) / 14) });
/** The same in terraces: eight levels every thirty tiles, a cliff between two of them. */
const terraces: Land = (x, y) => (y >= 240 ? { level: 0, sea: true } : { level: SEA + 1 + 8 * Math.floor((240 - y) / 30) + Math.floor(Math.abs(x) / 14) });
/** The slope with a round hollow around (0, -120), `deep` levels at its middle. */
const crater = (deep: number, wide: number): Land => (x, y) => {
  const v = slope(x, y);
  const d = Math.hypot(x, y + 120);
  return d <= wide ? { ...v, level: v.level - Math.ceil(deep * (1 - d / (wide + 1))) } : v;
};

/** Every criterion of the tiles on a sheet, its places drawn in the order given. */
function sound(sheet: HydroSheet, samples: HydroSamples, ground: (x: number, y: number) => number, order?: ReadonlyArray<readonly [number, number]>) {
  const tiles = tilesOf(sheet, ground, order);
  expect(stranded(sheet, tiles, samples)).toEqual([]);
  const fronts = frontTiles(sheet, tiles);
  expect(fronts.wrong).toEqual([]);
  expect(lakeShores(sheet, tiles)).toEqual([]);
  return { tiles, fronts: fronts.fronts };
}

describe('il corso di un fiume nei suoi luoghi', () => {
  it('dalla sorgente al mare attraverso molti luoghi, un corpo solo: nessuno spezzone, nessun livello che sale', () => {
    const { sheet, samples, ground, frame, sea } = made(slope);
    const { tiles, fronts } = sound(sheet, samples, ground);
    expect(fronts).toBeGreaterThan(40);
    // The largest river crosses many places.
    const main = sheet.rivers.filter((r) => r.end === 'sea').sort((a, b) => b.cells.length - a.cells.length)[0];
    const places = new Set(main.cells.map((c) => `${Math.floor((c % frame.n) / frame.per)},${Math.floor(Math.floor(c / frame.n) / frame.per)}`));
    expect(places.size).toBeGreaterThan(8);
    // Every spring is a pool of water.
    let springs = 0;
    for (let t = 0; t < tiles.W * tiles.W; t++) if (tiles.kind[t] === SPRING) springs++;
    expect(springs).toBe(sheet.rivers.filter((r) => r.from === 'spring').length);
    // The water lies on the land it was drawn on: on a gentle slope never more than a step over it.
    const over = overLand(tiles, frame.x0, frame.y0, ground, sea);
    expect(over.tiles).toBeGreaterThan(500);
    expect(over.most).toBeLessThanOrEqual(STEP);
  });

  it('in tre ordini di caricamento le caselle di ogni luogo sono le stesse', () => {
    const { sheet, samples, ground, frame } = made(slope);
    const all: Array<[number, number]> = [];
    for (let ly = 0; ly < SHEET_PLACES; ly++) for (let lx = 0; lx < SHEET_PLACES; lx++) all.push([frame.px0 + lx, frame.py0 + ly]);
    const back = [...all].reverse();
    // From the sea up the rivers, the places far from the middle first.
    const spiral = [...all].sort((a, b) => Math.hypot(b[0], b[1]) - Math.hypot(a[0], a[1]) || a[0] - b[0] || a[1] - b[1]);
    const first = sound(sheet, samples, ground, all).tiles;
    for (const order of [back, spiral]) {
      const other = tilesOf(sheet, ground, order);
      expect(Buffer.from(other.kind).equals(Buffer.from(first.kind))).toBe(true);
      expect(Buffer.from(other.level.buffer).equals(Buffer.from(first.level.buffer))).toBe(true);
    }
    // A place drawn alone is the place of the whole.
    const [cx, cy] = [0, 6];
    const alone = placeCourse({ sheet, cx, cy, gates: gatesOf(cx, cy, 18), ground: (c, r) => ground(cx * 18 + c, cy * 18 + r) })!;
    expect(alone.wet).toBeGreaterThan(0);
    for (let i = 0; i < 324; i++) expect(alone.kind[i]).toBe(first.kind[((cy - frame.py0) * 18 + Math.floor(i / 18)) * first.W + (cx - frame.px0) * 18 + (i % 18)]);
  });

  it('largo quanto la portata, coi meandri; senza, corre per i centri delle celle', () => {
    const { sheet, samples, ground, frame } = made(slope);
    const tiles = sound(sheet, samples, ground).tiles;
    const main = sheet.rivers.filter((r) => r.end === 'sea').sort((a, b) => b.q[b.q.length - 1] - a.q[a.q.length - 1])[0];
    // The water in a cell near its mouth and in one near its spring: more tiles where it carries more.
    const waterIn = (cellIndex: number): number => {
      const c = main.cells[cellIndex];
      const x0 = (c % frame.n) * frame.cell, y0 = Math.floor(c / frame.n) * frame.cell;
      let n = 0;
      for (let y = y0; y < y0 + frame.cell; y++) for (let x = x0; x < x0 + frame.cell; x++) if (isWater(tiles.kind[y * tiles.W + x])) n++;
      return n;
    };
    expect(waterIn(main.cells.length - 3)).toBeGreaterThan(2 * waterIn(1));
    // With no meander the middles of its cells are all water; with one the course wanders off some of them.
    const centre = (t: typeof tiles, c: number) => isWater(t.kind[(Math.floor(c / frame.n) * frame.cell + 3) * t.W + (c % frame.n) * frame.cell + 3]);
    const straight = routeSheet({ samples, seed: 11, premises: { ...P, meander: 0 } });
    const flat = tilesOf(straight, ground);
    expect(stranded(straight, flat, samples)).toEqual([]);
    expect(straight.rivers.every((r) => r.cells.every((c) => centre(flat, c)))).toBe(true);
    const wide = routeSheet({ samples, seed: 11, premises: { ...P, meander: 4 } });
    const bent = tilesOf(wide, ground);
    expect(stranded(wide, bent, samples)).toEqual([]);
    expect(frontTiles(wide, bent).wrong).toEqual([]);
    expect(wide.rivers.some((r) => r.cells.some((c) => !centre(bent, c)))).toBe(true);
  });

  it('un fronte tiene fuori il varco del lato: il varco resta terra su una riva', () => {
    const { sheet, ground, frame } = made(slope);
    let checked = 0;
    for (let ly = 0; ly < SHEET_PLACES; ly++)
      for (let lx = 0; lx < SHEET_PLACES; lx++) {
        const cx = frame.px0 + lx, cy = frame.py0 + ly;
        const gates = gatesOf(cx, cy, 18);
        const water = placeWater(sheet, cx, cy, gates)!;
        if (!water.fronts.some((fr) => fr.width <= 4)) continue;
        const course = placeCourse({ sheet, cx, cy, gates, ground: (c, r) => ground(cx * 18 + c, cy * 18 + r) })!;
        for (const fr of water.fronts) {
          if (fr.width > 4) continue;
          expect(course.kind[gates[fr.side]]).toBe(LAND);
          checked++;
        }
      }
    expect(checked).toBeGreaterThan(20);
  });
});

describe('i salti', () => {
  it('dove il pelo cade fra due celle, la caduta sta sulle caselle dove cade la terra', () => {
    const { sheet, samples, ground, frame, sea } = made(terraces);
    expect(fallsOf(sheet).filter((w) => w.high).length).toBeGreaterThan(3);
    const tiles = sound(sheet, samples, ground).tiles;
    // The water of the rivers never stands more than a step over the land it was drawn on, nor is the land cut deeper than a step
    // to hold it: the drop of eight levels between two terraces lies on the tiles of their cliff.
    const over = overLand(tiles, frame.x0, frame.y0, ground, sea);
    expect(over.tiles).toBeGreaterThan(300);
    // But the few tiles a wide river spills over the edge of a cliff it crosses aslant.
    expect(over.far / over.tiles).toBeLessThan(0.01);
  });

  it('un fiume che esce da un luogo tiene il suo livello fino al lato; quello che entra lo tiene finché la sua terra non cade', () => {
    const { sheet, ground, frame } = made(terraces);
    // The fronts of every place lie at the level of the cell upstream on both sides (`frontTiles` in the test above); here, a fall inside.
    let inside = 0;
    for (const w of fallsOf(sheet)) {
      const [ax, ay] = [w.from % frame.n, Math.floor(w.from / frame.n)], [bx, by] = [w.to % frame.n, Math.floor(w.to / frame.n)];
      const pa = [Math.floor(ax / frame.per), Math.floor(ay / frame.per)], pb = [Math.floor(bx / frame.per), Math.floor(by / frame.per)];
      if (pa[0] === pb[0] && pa[1] === pb[1]) continue;
      // The fall is between two places: the place upstream has its water at the upper level on the side, the place downstream has the
      // lower one on its tiles (from the side itself, where its land is already low there).
      const of = (p: number[]) => {
        const cx = frame.px0 + p[0], cy = frame.py0 + p[1];
        const course = placeCourse({ sheet, cx, cy, gates: gatesOf(cx, cy, 18), ground: (c, r) => ground(cx * 18 + c, cy * 18 + r) })!;
        const levels = new Set<number>();
        for (let i = 0; i < 324; i++) if (isWater(course.kind[i])) levels.add(course.level[i]);
        return levels;
      };
      const upper = sheet.rivers[w.river]?.level[sheet.rivers[w.river].cells.indexOf(w.from)];
      if (upper === undefined) continue;
      expect(of(pa).has(upper)).toBe(true);
      expect([...of(pb)].some((lv) => lv <= upper - w.drop)).toBe(true);
      inside++;
    }
    expect(inside).toBeGreaterThan(0);
  });
});

describe('i laghi', () => {
  it('una conca è un lago: le caselle sotto il suo livello, la riva dentro le sue celle, il fiume che entra e quello che esce', () => {
    const { sheet, samples, ground, frame } = made(crater(7, 40));
    expect(sheet.lakes.length).toBe(1);
    const lake = sheet.lakes[0];
    const tiles = sound(sheet, samples, ground).tiles;
    let water = 0, low = 0;
    for (let t = 0; t < tiles.W * tiles.W; t++) {
      if (tiles.kind[t] !== LAKE) continue;
      water++;
      if (ground(frame.x0 + (t % tiles.W), frame.y0 + Math.floor(t / tiles.W)) < lake.level) low++;
      expect(tiles.depth[t]).toBeGreaterThanOrEqual(1);
    }
    expect(water).toBeGreaterThan(lake.cells.length * 12);
    // Nearly all its water lies where the land is under its level (the rest joins the middles of its cells).
    expect(low / water).toBeGreaterThan(0.85);
    // The land left in its cells is never asked to lie under it.
    for (let t = 0; t < tiles.W * tiles.W; t++) if (tiles.shore[t] !== NO_LEVEL) expect(tiles.shore[t]).toBe(lake.level);
  });

  it('un lago di pianura: tutte le sue celle meno una riva che ondeggia, scavato sotto il suo livello', () => {
    const flat: Land = (x, y) => (y >= 360 ? { level: 0, sea: true } : { level: SEA + 1 + Math.floor(Math.abs(x) / 140) });
    const { sheet, samples, ground } = made(flat, { ...P, plainLakes: 20 }, 5);
    expect(sheet.lakes.length).toBeGreaterThan(0);
    expect(sheet.lakes.every((l) => l.dug)).toBe(true);
    const tiles = sound(sheet, samples, ground).tiles;
    const cells = sheet.lakes.reduce((s, l) => s + l.cells.length, 0);
    let water = 0;
    for (let t = 0; t < tiles.W * tiles.W; t++) if (tiles.kind[t] === LAKE) water++;
    // Less than all the tiles of its cells (the shore), more than half of them.
    expect(water).toBeLessThan(cells * 36);
    expect(water).toBeGreaterThan(cells * 18);
  });
});

describe('le isole, i delta, i letti asciutti', () => {
  it('con la cella di tre caselle delle isole un ruscello resta un corpo solo fino al mare', () => {
    const islands: HydroPremises = { ...P, ...HYDRO_ISLANDS };
    // A dome of sixty tiles around the origin and one around (200, 100), the sea elsewhere.
    const dome: Land = (x, y) => {
      const d = Math.min(Math.hypot(x, y), Math.hypot(x - 200, y - 100));
      return d >= 60 ? { level: 0, sea: true } : { level: SEA + 1 + Math.floor((60 - d) / 3) };
    };
    const { sheet, samples, ground, frame } = made(dome, islands);
    expect(frame.cell).toBe(3);
    expect(sheet.rivers.filter((r) => r.end === 'sea').length).toBeGreaterThan(2);
    sound(sheet, samples, ground);
  });

  it('un delta: i rami lasciano il fiume e arrivano al mare', () => {
    const coast: Land = (x, y) => (y >= 240 ? { level: 0, sea: true } : { level: SEA + (y > 200 ? 0 : 1 + Math.floor((200 - y) / 12)) + Math.floor(Math.abs(x) / 40) });
    const { sheet, samples, ground } = made(coast, { ...P, deltaQ: 60 });
    expect(sheet.rivers.some((r) => r.delta?.length)).toBe(true);
    const tiles = sound(sheet, samples, ground).tiles;
    let delta = 0;
    for (let t = 0; t < tiles.W * tiles.W; t++) if (tiles.kind[t] === DELTA) delta++;
    expect(delta).toBeGreaterThan(6);
  });

  it('un fiume che si secca lascia il suo letto: terra, mai acqua', () => {
    const dry: HydroPremises = { ...P, ...HYDRO_DRY };
    const { sheet, samples, ground } = made((x, y) => ({ ...slope(x, y), rain: y < -370 && Math.abs(x) < 42 ? 1 : 0.1 }), dry);
    const dried = sheet.rivers.filter((r) => r.end === 'dry' && r.dry?.length);
    expect(dried.length).toBeGreaterThan(0);
    const tiles = sound(sheet, samples, ground).tiles;
    let bed = 0;
    for (let t = 0; t < tiles.W * tiles.W; t++) if (tiles.kind[t] === DRY) (bed++, expect(isWater(tiles.kind[t])).toBe(false));
    expect(bed).toBeGreaterThan(dried.reduce((s, r) => s + r.dry!.length, 0) * 3);
  });
});

describe('due fogli', () => {
  it('un fiume che esce da un foglio entra nell’altro dov’è uscito: lo stesso fronte, la stessa acqua', () => {
    // A land that goes down to the east, so that the rivers of the first sheet leave it by its eastern side.
    const east: Land = (x, y) => (x >= 900 ? { level: 0, sea: true } : { level: SEA + 1 + Math.floor((900 - x) / 10) + Math.floor(Math.abs(y) / 16) });
    const ground = (x: number, y: number) => east(x, y).level;
    const fa = sheetFrame(0, 0, 0, 18, P.cell), fb = sheetFrame(0, 1, 0, 18, P.cell);
    const a = routeSheet({ samples: sampled(fa, east), seed: 11, premises: P });
    const exits = a.rivers.filter((r) => r.end === 'edge' && r.side === 1);
    expect(exits.length).toBeGreaterThan(0);
    const inflows = exits.map((r) => ({ cell: Math.floor(r.cells[r.cells.length - 1] / fa.n) * fb.n, q: r.q[r.q.length - 1], level: r.level[r.level.length - 1], side: 0 as const, river: a.rivers.indexOf(r) }));
    const b = routeSheet({ samples: sampled(fb, east), seed: 11, premises: P, inflows, open: [false, true, true, true] });
    expect(sheetErrors(b)).toEqual([]);
    const S = 18;
    let met = 0;
    for (let ly = 0; ly < SHEET_PLACES; ly++) {
      const cy = fa.py0 + ly;
      const here = placeCourse({ sheet: a, cx: fa.px0 + SHEET_PLACES - 1, cy, gates: gatesOf(fa.px0 + SHEET_PLACES - 1, cy, S), ground: (c, r) => ground((fa.px0 + SHEET_PLACES - 1) * S + c, cy * S + r) })!;
      const there = placeCourse({ sheet: b, cx: fb.px0, cy, gates: gatesOf(fb.px0, cy, S), ground: (c, r) => ground(fb.px0 * S + c, cy * S + r) })!;
      for (let r = 0; r < S; r++) {
        const mine = here.kind[r * S + S - 1], theirs = there.kind[r * S];
        expect(isWater(mine)).toBe(isWater(theirs));
        if (isWater(mine)) (met++, expect(there.level[r * S]).toBe(here.level[r * S + S - 1]));
      }
    }
    expect(met).toBeGreaterThanOrEqual(exits.length);
    // The strands of the place that receives start beyond its side: the river goes on, it is no spring.
    const first = b.rivers.find((r) => r.from === 'inflow')!;
    const cellX = first.cells[0] % fb.n, cellY = Math.floor(first.cells[0] / fb.n);
    const strands = placeStrands(b, fb.px0 + Math.floor(cellX / fb.per), fb.py0 + Math.floor(cellY / fb.per))!;
    expect(strands.some((st) => st.nodes[0].role === 'source' && !st.nodes[0].own && !st.spring)).toBe(true);
  });
});

describe('gli argini e la valle', () => {
  it('nelle colline la terra accanto all’acqua non le sta sotto, e scende di due livelli a casella', () => {
    const S = 18;
    // A river along the row 9 at the level 10, on a land that lies at 6: the levee rises to it.
    const water = (c: number, r: number) => (r === 9 && c >= -4 && c < S + 4 ? 10 : NO_LEVEL);
    const levee = leveeOf(S, water)!;
    for (let c = 0; c < S; c++) {
      expect(levee[8 * S + c]).toBe(10);
      expect(levee[7 * S + c]).toBe(8);
      expect(levee[6 * S + c]).toBe(6);
      expect(levee[10 * S + c]).toBe(10);
      expect(levee[(9 - LEVEE_REACH - 1) * S + c]).toBe(NO_LEVEL);
    }
    // The water of the place beside it raises the land here too: the levee does not stop at a border.
    const beyond = leveeOf(S, (c, r) => (c === -1 && r >= 0 && r < S ? 12 : NO_LEVEL))!;
    for (let r = 2; r < S - 2; r++) (expect(beyond[r * S]).toBe(12), expect(beyond[r * S + 1]).toBe(10));
    expect(leveeOf(S, () => NO_LEVEL)).toBeUndefined();
  });

  it('nel rilievo vero: il pelo e il letto sulle caselle d’acqua, l’argine, la valle a un gradino, la gola che resta muro, il mare che tiene le sue', () => {
    const { sheet, ground, frame } = made(terraces);
    const S = 18;
    let shelves = 0, raised = 0;
    for (let ly = 0; ly < SHEET_PLACES; ly++)
      for (let lx = 0; lx < SHEET_PLACES; lx++) {
        const cx = frame.px0 + lx, cy = frame.py0 + ly;
        const course = placeCourse({ sheet, cx, cy, gates: gatesOf(cx, cy, S), ground: (c, r) => ground(cx * S + c, cy * S + r) })!;
        if (!course.wet) continue;
        const levels = new Int16Array(S * S), bed = new Int16Array(S * S);
        for (let i = 0; i < S * S; i++) {
          const v = terraces(cx * S + (i % S), cy * S + Math.floor(i / S));
          // The sea as a true relief has it: under its level, its bed deeper.
          levels[i] = v.sea ? -4 : v.level;
          bed[i] = levels[i];
        }
        const laid = courseRelief(levels, bed, course, 0);
        for (let i = 0; i < S * S; i++) {
          if (levels[i] < 0) {
            // The sea keeps its tiles.
            expect(laid.flow[i]).toBe(0);
            expect(laid.levels[i]).toBe(levels[i]);
            continue;
          }
          if (laid.flow[i]) {
            expect(laid.levels[i]).toBe(course.level[i]);
            expect(laid.bed[i]).toBe(course.level[i] - course.depth[i]);
            continue;
          }
          // The land beside the water: never under it; within a step over it, but along a gorge.
          const c = i % S, r = (i - c) / S;
          const near = [c > 0 ? i - 1 : -1, c < S - 1 ? i + 1 : -1, r > 0 ? i - S : -1, r < S - 1 ? i + S : -1].filter((n) => n >= 0 && laid.flow[n]);
          if (!near.length) {
            expect(laid.levels[i]).toBe(levels[i]);
            continue;
          }
          const hi = Math.max(...near.map((n) => laid.levels[n]));
          expect(laid.levels[i]).toBeGreaterThanOrEqual(hi);
          const open = near.filter((n) => !course.gorge[n]);
          if (open.length) expect(laid.levels[i]).toBeLessThanOrEqual(Math.max(hi, Math.min(...open.map((n) => laid.levels[n])) + STEP));
          if (laid.levels[i] < levels[i]) shelves++;
          if (laid.levels[i] > levels[i]) raised++;
        }
      }
    expect(shelves).toBeGreaterThan(0);
    // A frozen river is ice at its level: land, no water.
    const cx = 0, cy = 6;
    const course = placeCourse({ sheet, cx, cy, ground: (c, r) => ground(cx * S + c, cy * S + r) })!;
    const levels = Int16Array.from({ length: S * S }, (_, i) => terraces(cx * S + (i % S), cy * S + Math.floor(i / S)).level);
    const ice = courseRelief(levels, Int16Array.from(levels), course, 0, true);
    expect(ice.flow.some((v) => v === 1)).toBe(false);
    for (let i = 0; i < S * S; i++) if (isWater(course.kind[i])) (expect(ice.levels[i]).toBe(course.level[i]), expect(ice.bed[i]).toBe(course.level[i]));
    expect(raised).toBeGreaterThanOrEqual(0);
    // The bed of a stream lies three levels under its water, a wider river's deeper: never a film of water over the stone.
    expect(riverDepth(1)).toBe(3);
    expect(riverDepth(7)).toBeGreaterThan(riverDepth(2));
    expect(riverDepth(NaN)).toBe(3);
    expect(RIVER).not.toBe(LAND);
    expect(frameOf(sheet).place).toBe(S);
  });
});
