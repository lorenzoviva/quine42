// T734 (ADR-0400, C12 of the chain of docs/design/catena-delle-scale.md § 8.2; docs/design/reti-su-piu-blocchi.md §§ 6.2-6.3): the works of
// the nets. What the profile asks of the ground is a form of the world now:
//   - a viaduct is a deck one walks on and under, a tunnel a covered dig (the ground over it intact, its portals at the two ends), a high
//     bridge a deck over a water a boat sails (the water left under it), the flank of a seat on the ground more than a step high a wall;
//   - on the true relief of the Far West a body walks every tunnel and every viaduct from end to end, never leaves one but along its seat,
//     passes under the decks and swims under the high bridges; the works laid are the numbers of the study's § 6.3;
//   - the fourth way of the ladder: a border the world holds is crossed under it or over it, never on it.
import { describe, expect, it } from 'vitest';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { SOLO } from '../src/kernel/wandererIds';
import { LEVEL } from '../src/kernel/relief';
import { STEP } from '../src/kernel/network';
import { BODY_LEVELS, BORE_CLEAR, DECK_THICK, NO_WORK, PILLAR_EVERY, readWorks, workFloor, worksView } from '../src/kernel/seatworks';
import { HIGH_CLEAR, TILE_LAND, TILE_WATER, WORKS, WorldNets, readNet, type Border, type NetSource, type NetSpan, type NetType } from '../src/kernel/worldnet';
import { wateredFiles } from './idrografia-mondo';
import { netsOf, orders, placeDiff, placeText, planAll, seamBreaks, unwalkedSpans, withNets } from './reti-luoghi-criteri';

const boot = (files: Record<string, string>, chunks = new MemoryChunks()) => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks });
const S = 18;

/** The border between two corners a border apart. */
const between = (a: readonly number[], b: readonly number[]): Border => (a[1] === b[1] ? { x: Math.min(a[0], b[0]), y: a[1], axis: 0 } : { x: a[0], y: Math.min(a[1], b[1]), axis: 1 });
const apart = (w: string) => w === 'viaduct' || w === 'tunnel' || w === 'high';

/** A run of works along a span: the points of the line of its seat (world tiles) from the tile before it to the tile after it, the level and the work of each. */
interface Run {
  span: string;
  /** Its works, the first and every other one (a high bridge is reached on a viaduct). */
  work: string;
  works: ReadonlySet<string>;
  /** Along x (the line of a border of axis 0) or along y. */
  axis: 0 | 1;
  points: Array<{ x: number; y: number; level: number; work: string }>;
}

/**
 * The runs of the works (viaduct, tunnel, high bridge) of the spans given, along the lines of their seats: away from the arcs of the curves
 * (where a net with a radius turns, its seat leaves the line of the border for the arc).
 */
function runsOf(nets: WorldNets, spans: readonly NetSpan[]): Run[] {
  const out: Run[] = [];
  for (const s of spans) {
    if (!s.made || !s.corners) continue;
    const radius = nets.types.find((t) => t.id === s.net)?.radius ?? 0;
    const curved = s.corners.filter(([cx, cy]) => nets.node(cx, cy)?.curves.some((c) => c.net === s.net)).map(([cx, cy]) => [cx * S, cy * S]);
    const nearArc = (x: number, y: number) => curved.some(([ox, oy]) => Math.max(Math.abs(x - ox), Math.abs(y - oy)) <= radius + 2);
    // The tiles of its route one after the other on the line of its seat (the middle of the border), with the axis of each.
    const line: Array<{ x: number; y: number; level: number; work: string; axis: 0 | 1 }> = [];
    for (let c = 0; c + 1 < s.corners.length; c++) {
      const [a, b] = [s.corners[c], s.corners[c + 1]];
      const border = between(a, b);
      const seat = nets.seatsOn(border).find((x) => x.net === s.net || x.also === s.net);
      if (!seat) continue;
      const forward = b[0] > a[0] || b[1] > a[1];
      for (let u = 0; u < S; u++) {
        const t = forward ? u : S - 1 - u;
        const x = border.axis === 0 ? border.x * S + t + 0.5 : border.x * S;
        const y = border.axis === 0 ? border.y * S : border.y * S + t + 0.5;
        line.push({ x, y, level: seat.levels[t], work: WORKS[seat.works[t]], axis: border.axis });
      }
    }
    for (let i = 0; i < line.length; ) {
      if (!apart(line[i].work)) {
        i++;
        continue;
      }
      let j = i;
      while (j < line.length && apart(line[j].work)) j++;
      if (i > 0 && j < line.length && !line.slice(i - 1, j + 1).some((p) => nearArc(p.x, p.y))) out.push({ span: s.id, work: line[i].work, works: new Set(line.slice(i, j).map((p) => p.work)), axis: line[i].axis, points: line.slice(i - 1, j + 1).map(({ x, y, level, work }) => ({ x, y, level, work })) });
      i = j;
    }
  }
  return out;
}

/** Puts the wanderer at a point of the carpet, its feet at a height (tiles). */
function standAt(k: Kernel, x: number, y: number, z: number) {
  const p = k.wandererPos();
  Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
  p.z = k.floorAt(x, y, z);
}

/** Walks the wanderer toward a point as the server walks a client's steps, and says where it got. */
function walkTo(k: Kernel, x: number, y: number, steps = 60) {
  for (let n = 0; n < steps; n++) {
    const c = k.wandererCarpet();
    if (Math.hypot(x - c.x, y - c.y) < 0.05) break;
    k.stepWanderer(SOLO, { x, y }, 0.1);
  }
  return k.wandererCarpet();
}

/** Walks a run from the tile before it to the tile after it: where it stops, and how far (levels) its feet were from the seat. */
function walkRun(k: Kernel, run: Run): { stopped?: string; off: number } {
  const first = run.points[0];
  standAt(k, first.x, first.y, first.level * LEVEL);
  let off = 0;
  for (const p of run.points.slice(1)) {
    const c = walkTo(k, p.x, p.y);
    if (Math.hypot(p.x - c.x, p.y - c.y) > 0.3) return { stopped: `${run.span} ${run.work}: fermo a ${c.x.toFixed(2)},${c.y.toFixed(2)} prima di ${p.x},${p.y}`, off };
    off = Math.max(off, Math.abs((k.wandererPos().z ?? 0) / LEVEL - p.level));
  }
  return { off };
}

/** The works of a planned place at a tile of the world. */
function worksAt(k: Kernel, x: number, y: number) {
  const ch = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`) as Chunk | undefined;
  const i = ch ? (Math.floor(y) - ch.cy * S) * S + (Math.floor(x) - ch.cx * S) : -1;
  const w = ch?.works;
  return { ch, i, deck: w && w.deck[i] !== NO_WORK ? w.deck[i] : undefined, bore: w && w.bore[i] !== NO_WORK ? w.bore[i] : undefined, pillar: !!w?.pillar[i] };
}

/** A highroad of reference with the works it builds (`works`), as the kernel reads it. */
function road(works: NetType['works'] | Record<string, number>): NetType {
  const t = readNet('net.road', 'la strada maestra', { rank: 2, route: 'wards', section: 'highroad', slope: 0.5, works });
  if (!t) throw new Error('la strada di prova non si legge');
  return t;
}

describe('le opere delle reti nel grafo (T734)', () => {
  it('il ponte alto: sopra un’acqua che una barca naviga, nella gola, l’impalcato due caselle sopra il pelo e l’acqua sotto; più lungo di quanto la rete costruisce, niente', () => {
    // A plain at level 14 cut by a gorge: a river six tiles wide, its surface at level 4, along the column of tiles 100-105.
    const gorge: NetSource = { place: S, seaLevel: 0, level: (x) => (x >= 100 && x < 106 ? 4 : 14), kind: (x) => (x >= 100 && x < 106 ? TILE_WATER : TILE_LAND) };
    const nets = new WorldNets({ seed: 11, types: [road({ bridge: 18, viaduct: 18, tunnel: 36 })], source: gorge });
    const spans = nets.spansIn(0, 0, 3, 3).filter((s) => s.made && s.corners);
    let high = 0;
    for (const s of spans)
      for (let c = 0; c + 1 < s.corners!.length; c++) {
        const seat = nets.seatsOn(between(s.corners![c], s.corners![c + 1]))[0];
        if (!seat || seat.border.axis !== 0) continue;
        for (let t = 0; t < S; t++) {
          const x = seat.border.x * S + t;
          if (x < 100 || x >= 106) continue;
          expect(WORKS[seat.works[t]], `${s.id} ${x}`).toBe('high');
          expect(seat.levels[t]).toBeGreaterThanOrEqual(4 + HIGH_CLEAR);
          high++;
        }
      }
    expect(high).toBeGreaterThan(0);
    // A road that builds no bridge as long as the gorge is wide does not cross it.
    const short = new WorldNets({ seed: 11, types: [road({ bridge: 4, viaduct: 18, tunnel: 36 })], source: gorge });
    const crossing = (n: WorldNets) => n.spansIn(0, 0, 3, 3).filter((s) => s.made && s.corners?.some((c, k) => k > 0 && Math.min(c[0], s.corners![k - 1][0]) * S < 100 && Math.max(c[0], s.corners![k - 1][0]) * S > 105));
    expect(crossing(nets).length).toBeGreaterThan(0);
    expect(crossing(short)).toEqual([]);
  });

  it('la quarta via della scala: un confine tenuto si passa sotto (una galleria) o sopra, mai sopra la terra; spenta, o senza opere, la tratta lì non c’è', () => {
    const flat: NetSource = { place: S, seaLevel: 0, level: () => 8, kind: () => TILE_LAND };
    const kind = road({ bridge: 18, viaduct: 36, tunnel: 72 });
    const free = new WorldNets({ seed: 5, types: [kind], source: flat });
    // A span with a route long enough, and the border in the middle of it: the land a viandante has seen.
    const span = free.spansIn(0, 0, 2, 2).find((s) => s.made && s.corners && s.corners.length >= 5)!;
    expect(span).toBeDefined();
    const mid = Math.floor((span.corners!.length - 1) / 2);
    const held = between(span.corners![mid], span.corners![mid + 1]);
    const key = (b: Border) => `${b.axis}:${b.x},${b.y}`;
    const source: NetSource = { ...flat, held: (b) => key(b) === key(held) };
    const closed = new WorldNets({ seed: 5, types: [kind], source });
    const over = new WorldNets({ seed: 5, types: [kind], source, over: true });
    const none = new WorldNets({ seed: 5, types: [road({ bridge: 18 })], source, over: true });
    const at = (n: WorldNets) => n.span('net.road', span.i, span.j, span.d)!;
    // Closed (the world of today): the span does not go there; by another route, or not at all.
    const shut = at(closed);
    expect(shut.made && shut.corners?.some((c, k) => k > 0 && key(between(shut.corners![k - 1], c)) === key(held))).toBeFalsy();
    // By the fourth way: on the held border only a tunnel (nothing on the ground) or a viaduct; the rest of the span as it was.
    const way = at(over);
    expect(way.made).toBe(true);
    const crossed = way.corners!.some((c, k) => k > 0 && key(between(way.corners![k - 1], c)) === key(held));
    if (crossed) {
      const seat = over.seatsOn(held).find((x) => x.net === 'net.road')!;
      expect(seat).toBeDefined();
      for (const w of seat.works) expect(['tunnel', 'viaduct', 'high']).toContain(WORKS[w]);
      // Under it first: nothing of the seat on the ground.
      expect(WORKS[seat.works[S >> 1]]).toBe('tunnel');
    }
    // A kind that builds neither viaducts nor tunnels has no fourth way.
    const noWay = at(none);
    expect(noWay.made && noWay.corners?.some((c, k) => k > 0 && key(between(noWay.corners![k - 1], c)) === key(held))).toBeFalsy();
  });

  it('le opere sul filo: quelle di un luogo vanno e tornano uguali; ciò che non regge non si legge', () => {
    const w = readWorks({ d: { '19': 40, '20': 41 }, b: { '200': 3 }, p: [19, 200, 999], t: { '19': 'p', '200': 'p', '7': 'xx' } }, S)!;
    expect(w.decks).toBe(2);
    expect(w.bores).toBe(1);
    // A pillar stands only under a deck; a code is one character.
    expect([w.pillar[19], w.pillar[200]]).toEqual([1, 0]);
    expect(String.fromCodePoint(w.top[19])).toBe('p');
    expect(w.top[7]).toBe(0);
    expect(readWorks(worksView(w), S)).toEqual(w);
    for (const junk of [null, 'x', [1], { d: { '-1': 3, '1.5': 2, '400': 1, a: 1 } }, { d: { '3': 99999 } }, { b: { '3': '7' } }]) expect(readWorks(junk, S)).toBeUndefined();
    expect(readWorks({ d: { '3': 4 } }, 0)).toBeUndefined();
  });

  it('dove sta un corpo: il pavimento più vicino ai piedi, mai uno più di un gradino sopra di essi', () => {
    const w = readWorks({ d: { '0': 40 }, b: { '1': 10 } }, S)!;
    // Under the deck on the ground, on the deck on it; over the bore on the hill, in the bore in it.
    expect(workFloor(w, 0, 20, 20)).toEqual({ level: 20, on: 'ground' });
    expect(workFloor(w, 0, 20, 40)).toEqual({ level: 40, on: 'deck' });
    expect(workFloor(w, 0, 20, 39)).toEqual({ level: 40, on: 'deck' });
    expect(workFloor(w, 1, 30, 30)).toEqual({ level: 30, on: 'ground' });
    expect(workFloor(w, 1, 30, 10)).toEqual({ level: 10, on: 'bore' });
    // No feet: the ground storey.
    expect(workFloor(w, 0, 20)).toEqual({ level: 20, on: 'ground' });
  });
});

describe('le opere delle reti nei luoghi del Far West (T734)', () => {
  it('seme 1337: le opere posate, un corpo percorre ogni galleria e ogni viadotto, non ne esce che lungo la sede, passa sotto gli impalcati e nuota sotto il ponte alto; due ordini lo stesso mondo; i numeri del § 6.3', async () => {
    const seed = 1337;
    const files = withNets(wateredFiles('true', seed, 'western'), ['net.rail', 'net.road']);
    const k = await boot(files);
    const nets = netsOf(k);
    const spans = nets.spansIn(-3, -3, 2, 2);
    const runs = runsOf(nets, spans);
    expect(runs.some((r) => r.works.has('tunnel'))).toBe(true);
    expect(runs.some((r) => r.works.has('viaduct'))).toBe(true);
    expect(runs.some((r) => r.works.has('high'))).toBe(true);
    // The places of every run, with a place around.
    const places = new Set<string>();
    for (const r of runs)
      for (const p of r.points)
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) places.add(`${Math.floor(p.x / S) + dx},${Math.floor(p.y / S) + dy}`);
    const list = [...places].map((s) => s.split(',').map(Number) as [number, number]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    await planAll(k, list);
    expect(k.faults.list()).toEqual([]);
    k.carpet()!.active = false;

    // The works laid: decks and bores, the ground under a deck and over a bore the relief's, pillars every PILLAR_EVERY tiles of the world.
    let decks = 0, bores = 0, pillars = 0;
    for (const key of places) {
      const ch = k.chunks.get(key) as Chunk;
      const w = ch.works;
      if (!w) continue;
      decks += w.decks;
      bores += w.bores;
      for (let i = 0; i < S * S; i++) {
        const x = ch.cx * S + (i % S), y = ch.cy * S + Math.floor(i / S);
        const g = Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL);
        if (w.bore[i] !== NO_WORK) {
          expect(ch.pins?.[i], `${x},${y}`).toBeUndefined();
          expect(g - w.bore[i], `galleria ${x},${y}`).toBeGreaterThan(STEP);
        }
        if (w.deck[i] !== NO_WORK) {
          expect(ch.pins?.[i] === undefined || ch.pins[i] < w.deck[i] - STEP, `impalcato ${x},${y}`).toBe(true);
          if (w.pillar[i]) {
            pillars++;
            expect([x, y].some((v) => ((v % PILLAR_EVERY) + PILLAR_EVERY) % PILLAR_EVERY === 0)).toBe(true);
          }
        }
      }
    }
    expect(decks).toBeGreaterThan(20);
    expect(bores).toBeGreaterThan(100);
    expect(pillars).toBeGreaterThan(0);
    // Every seat goes on beyond its border, and a body walks every span among the places laid, on its decks and in its bores.
    expect(seamBreaks(k, list).breaks).toEqual([]);
    const walk = unwalkedSpans(k, nets, spans, list);
    expect(walk.stopped).toEqual([]);

    // A body walks every run of works from end to end, its feet on the seat; and in the middle of it the world's tick keeps them there (its
    // heights are kept on a deck and in a bore as on the floors of a model).
    const settle = () => (k as unknown as { settleHeights(): void }).settleHeights();
    let ticked = 0;
    for (const r of runs) {
      const w = walkRun(k, r);
      expect(w.stopped).toBeUndefined();
      expect(w.off, `${r.span} ${r.work}`).toBeLessThanOrEqual(1);
      // On a tile of the work (the line of the seat is a border: beside it, on either side, where the work is).
      const m = r.points[r.points.length >> 1];
      const on = [-0.5, 0.5].map((o) => (r.axis === 0 ? { x: m.x, y: m.y + o } : { x: m.x + o, y: m.y })).find((q) => {
        const at = worksAt(k, q.x, q.y);
        return at.deck !== undefined || at.bore !== undefined;
      });
      if (!on) continue;
      standAt(k, on.x, on.y, m.level * LEVEL);
      settle();
      settle();
      expect(Math.abs((k.wandererPos().z ?? NaN) / LEVEL - m.level), `${r.span} ${r.work}: dopo il tick`).toBeLessThanOrEqual(1);
      ticked++;
    }
    expect(ticked).toBeGreaterThan(0);

    // It never leaves a deck or a bore but along its seat: from the middle of a run, six tiles across, never from a tile of the work to one off
    // the seat (its parapet, its wall); where the land does not cover a bore the seat lies open on the flank of the hill, and one steps out there.
    const offSeat = (x: number, y: number) => {
      const at = worksAt(k, x, y);
      return at.deck === undefined && at.bore === undefined && at.ch?.pins?.[at.i] === undefined;
    };
    let across = 0;
    for (const r of runs) {
      const m = r.points[r.points.length >> 1];
      for (const sign of [-1, 1]) {
        standAt(k, m.x, m.y, m.level * LEVEL);
        const to = r.axis === 0 ? { x: m.x, y: m.y + sign * 6 } : { x: m.x + sign * 6, y: m.y };
        let was = worksAt(k, m.x, m.y);
        for (let n = 0; n < 80; n++) {
          k.stepWanderer(SOLO, to, 0.1);
          const c = k.wandererCarpet();
          const at = worksAt(k, c.x, c.y);
          if (was.deck !== undefined || was.bore !== undefined) expect(offSeat(c.x, c.y), `${r.span} ${r.work}: da un'opera fuori dalla sede a ${c.x.toFixed(1)},${c.y.toFixed(1)}`).toBe(false);
          was = at;
        }
        across++;
      }
    }
    expect(across).toBeGreaterThan(0);

    // Under a deck: on the ground, where the slab clears a body; across the seat under a viaduct, where its ground is walked.
    let under = 0, crossedUnder = 0;
    for (const r of runs.filter((x) => x.works.has('viaduct') || x.works.has('high'))) {
      for (const p of r.points.slice(1, -1)) {
        const at = worksAt(k, p.x, p.y);
        if (at.deck === undefined || at.pillar) continue;
        const g = k.groundAt(p.x, p.y);
        expect(k.floorAt(p.x, p.y, g), `${p.x},${p.y}`).toBeCloseTo(g, 6);
        if (at.deck - DECK_THICK - g / LEVEL >= BODY_LEVELS && k.free(p.x, p.y, 0.22, g)) under++;
      }
      // The lowest ground of the run: across it under the deck.
      const low = r.points.slice(1, -1).filter((p) => !worksAt(k, p.x, p.y).pillar).sort((a, b) => k.groundAt(a.x, a.y) - k.groundAt(b.x, b.y))[0];
      if (!low) continue;
      const g = k.groundAt(low.x, low.y);
      const from = r.axis === 0 ? { x: low.x, y: low.y - 4.5 } : { x: low.x - 4.5, y: low.y };
      const to = r.axis === 0 ? { x: low.x, y: low.y + 4.5 } : { x: low.x + 4.5, y: low.y };
      standAt(k, from.x, from.y, k.groundAt(from.x, from.y));
      const c = walkTo(k, to.x, to.y, 120);
      if (Math.hypot(c.x - to.x, c.y - to.y) < 0.3 && Math.abs((k.wandererPos().z ?? 0) - g) < 2) crossedUnder++;
    }
    expect(under).toBeGreaterThan(0);
    expect(crossedUnder).toBeGreaterThan(0);

    // Over a bore: the hill as it was, walked on, its vault and a level of earth under it at least; in the bore, its floor.
    let over = 0;
    for (const r of runs.filter((x) => x.works.has('tunnel')))
      for (const p of r.points)
        for (const o of [-0.5, 0.5]) {
          const x = r.axis === 0 ? p.x : p.x + o, y = r.axis === 0 ? p.y + o : p.y;
          const at = worksAt(k, x, y);
          if (at.bore === undefined) continue;
          const g = k.groundAt(x, y);
          expect(k.floorAt(x, y, g), `sopra la galleria ${x},${y}`).toBeCloseTo(g, 6);
          expect(k.floorAt(x, y, at.bore * LEVEL), `nella galleria ${x},${y}`).toBeCloseTo(at.bore * LEVEL, 6);
          expect(g / LEVEL - at.bore).toBeGreaterThan(BORE_CLEAR);
          over++;
        }
    expect(over).toBeGreaterThan(50);

    // The high bridge: its water left under it (where the strip of the seat lies over the land of the bank, a deck as a viaduct's); who swims
    // there swims, the deck two tiles over the water.
    let swum = 0;
    for (const r of runs.filter((x) => x.works.has('high')))
      for (const p of r.points.filter((x) => x.work === 'high')) {
        for (const o of [-0.5, 0.5]) {
          const x = r.axis === 0 ? p.x : p.x + o, y = r.axis === 0 ? p.y + o : p.y;
          const at = worksAt(k, x, y);
          if (at.deck === undefined || !at.ch || k.palette[at.ch.tiles[at.i]]?.layer !== 'liquid') continue;
          const water = k.groundAt(x, y);
          expect(at.deck - water / LEVEL).toBeGreaterThanOrEqual(HIGH_CLEAR - 1);
          expect(k.swimsAt(x, y, water)).toBe(true);
          if (k.bodyFree(x, y, 0.22, water)) swum++;
        }
      }
    expect(swum).toBeGreaterThan(0);

    // The numbers of the study's § 6.3 (the Far West, the true relief): what the seats laid ask of the ground.
    const works: Record<string, number> = {};
    let made = 0, wanted = 0;
    for (const s of nets.spansIn(-2, -2, 1, 1)) {
      wanted++;
      if (!s.made || !s.corners) continue;
      made++;
      for (let c = 0; c + 1 < s.corners.length; c++) {
        const seat = nets.seatsOn(between(s.corners[c], s.corners[c + 1])).find((x) => x.net === s.net);
        if (seat) for (const w of seat.works) works[WORKS[w]] = (works[WORKS[w]] ?? 0) + 1;
      }
    }
    const all = Object.values(works).reduce((a, b) => a + b, 0);
    const pct = (w: string[]) => (100 * w.reduce((n, x) => n + (works[x] ?? 0), 0)) / all;
    expect(made / wanted).toBeGreaterThan(0.4);
    expect(pct(['level'])).toBeGreaterThan(35);
    expect(pct(['embankment', 'cutting'])).toBeGreaterThan(5);
    expect(pct(['viaduct', 'high'])).toBeGreaterThan(0.3);
    expect(pct(['tunnel'])).toBeGreaterThan(0.6);
    expect(pct(['bridge', 'high'])).toBeLessThan(15);
  }, 1_500_000);

  it('seme 1337: due ordini di caricamento, la stessa galleria della ferrovia, con le stesse opere', async () => {
    const seed = 1337;
    const files = withNets(wateredFiles('true', seed, 'western'), ['net.rail', 'net.road']);
    const [one, other] = orders(-10, -7, -7, -2, seed);
    const a = await boot(files), b = await boot(files);
    await planAll(a, one);
    await planAll(b, other);
    let bores = 0;
    for (const [cx, cy] of one) {
      const text = placeText(a, cx, cy);
      expect(placeDiff(text, placeText(b, cx, cy)), `${cx},${cy}`).toBe('');
      bores += (a.chunks.get(`${cx},${cy}`) as Chunk).works?.bores ?? 0;
    }
    expect(bores).toBeGreaterThan(20);
  }, 1_200_000);
});
