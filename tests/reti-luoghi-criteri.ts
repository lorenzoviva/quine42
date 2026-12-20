// T730 (ADR-0396): what the tests of the nets in the places share: a universe with kinds of net of its own (the kinds of reference
// of T729 written as its modules: no universe has its own until the Genesis of the nets), a town in its atlas, and the criteria of the
// study (docs/design/catena-delle-scale.md § 8.2, row C8; docs/design/reti-su-piu-blocchi.md § 10.1) checked on the world the kernel
// laid, from outside the code that lays it: the same world in whatever order its places are planned, every tile of a seat goes on
// beyond its border, a body walks every span from node to node, every inhabited place of a town touches a way.
import { hash32 } from '../src/kernel/rng';
import type { Chunk, Kernel } from '../src/kernel/kernel';
import { LEVEL } from '../src/kernel/relief';
import { STEP } from '../src/kernel/network';
import { placeBiome } from '../src/kernel/distributions';
import { defaultCodes } from '../src/kernel/stamps';
import { placeSeat, type PlaceSeat } from '../src/kernel/netseat';
import { SignedNets, readPlanNets } from '../src/kernel/netsign';
import { STRIPS, STRIP_TRAITS, type NetSpan, type WorldNets } from '../src/kernel/worldnet';
import { NO_WORK, worksView } from '../src/kernel/seatworks';
import { REFERENCE } from './reti-mondo-criteri';

type Files = Record<string, string>;

/** The files of a universe with kinds of net of reference as its modules (`net.<name>`), each with the terrains its strips write if said. */
export function withNets(files: Files, kinds: readonly string[], tiles?: Record<string, string>): Files {
  const out = { ...files };
  for (const r of REFERENCE.filter((k) => kinds.includes(k.id))) {
    out[`modules/${r.id}/manifest.json`] = JSON.stringify({ id: r.id, name: r.name, kind: 'data', version: '0.1.0', description: r.name, net: { ...r.net, ...(tiles ? { tiles } : {}) } }, null, 2) + '\n';
    const route = r.net.route;
    if (r.xml && route && typeof route === 'object') out[`modules/${r.id}/${route.program}`] = r.xml;
  }
  return out;
}

/** The files of a universe with a town in its atlas: a region of an environment around a place. */
export function withTown(files: Files, center: [number, number], radius: number, environment = 'village', id = 'citta-di-prova'): Files {
  const atlas = JSON.parse(files['world/atlas.json']);
  atlas.regions.push({ id, name: 'Città di prova', description: 'case attorno a una piazza, botteghe sulla via', environment, center, radius });
  return { ...files, 'world/atlas.json': JSON.stringify(atlas, null, 2) + '\n' };
}

/** The files of a universe whose environment says how dense the grid of its streets is. */
export function withGrid(files: Files, environment: string, grid: 'every' | 'sparse' | 'none'): Files {
  const path = Object.keys(files).find((p) => /^modules\/[^/]+\/manifest\.json$/.test(p) && files[p].includes(`"${environment}"`) && JSON.parse(files[p]).layouts?.[environment]);
  if (!path) throw new Error(`nessun modulo ha l'ambiente ${environment}`);
  const m = JSON.parse(files[path]);
  m.layouts[environment] = { ...m.layouts[environment], grid };
  return { ...files, [path]: JSON.stringify(m, null, 2) + '\n' };
}

/** The place around which a town stands best within `reach` of the start: the most places of grass (not water, not snow) in its square of `r` each way. */
export function townSite(k: Kernel, reach = 6, r = 2): [number, number] {
  const grass = new Map<string, boolean>();
  const isGrass = (cx: number, cy: number): boolean => {
    const key = `${cx},${cy}`;
    let g = grass.get(key);
    if (g === undefined) grass.set(key, (g = placeBiome(k.placeDraft(cx, cy).join(''), k.palette) === 'grassland'));
    return g;
  };
  let best: [number, number] = [reach, 0], most = -1;
  for (let cy = -reach; cy <= reach; cy++)
    for (let cx = -reach; cx <= reach; cx++) {
      if (Math.max(Math.abs(cx), Math.abs(cy)) < r + 2) continue;
      let n = 0;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (isGrass(cx + dx, cy + dy)) n++;
      if (n > most) [best, most] = [[cx, cy], n];
    }
  return best;
}

/** The places of a rectangle, in three orders: row by row from the middle outward, the other way round, shuffled by a hash. */
export function orders(x0: number, y0: number, x1: number, y1: number, seed: number): Array<Array<[number, number]>> {
  const places: Array<[number, number]> = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) places.push([x, y]);
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const spiral = [...places].sort((a, b) => Math.max(Math.abs(a[0] - mx), Math.abs(a[1] - my)) - Math.max(Math.abs(b[0] - mx), Math.abs(b[1] - my)) || a[1] - b[1] || a[0] - b[0]);
  const shuffled = [...places].sort((a, b) => hash32(seed, a[0], a[1], 177) - hash32(seed, b[0], b[1], 177));
  return [spiral, [...spiral].reverse(), shuffled];
}

/** Plans the places given, one after the other in their order, as the deferred generation does (`planAhead`). */
export async function planAll(k: Kernel, order: ReadonlyArray<readonly [number, number]>): Promise<void> {
  for (const [cx, cy] of order) await k.planAhead(cx, cy);
}

/** What a place's text is made of, in its order (`placeText`). */
const PLACE_PARTS = ['draft', 'tiles', 'levels', 'nets', 'layout', 'lots', 'block', 'pins', 'works'] as const;

/**
 * The level a body stands at on a tile of a seat (T734): the walkway of its deck, the floor of its bore, or its ground (a seat on the ground
 * lies at the level of its profile there). In levels, rounded.
 */
export function seatLevel(k: Kernel, x: number, y: number): number {
  const S = k.config.chunkSize;
  const ch = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`) as Chunk | undefined;
  const i = ch ? (y - ch.cy * S) * S + (x - ch.cx * S) : -1;
  const w = ch?.works;
  if (w && w.deck[i] !== NO_WORK) return w.deck[i];
  if (w && w.bore[i] !== NO_WORK) return w.bore[i];
  return Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL);
}

/** The floors of a tile of a seat (T734): its deck's walkway, its bore's floor, its ground where a seat lies on it (or no work is there). */
export function seatFloors(k: Kernel, x: number, y: number): number[] {
  const S = k.config.chunkSize;
  const ch = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`) as Chunk | undefined;
  const i = ch ? (y - ch.cy * S) * S + (x - ch.cx * S) : -1;
  const w = ch?.works;
  const out: number[] = [];
  if (w && w.deck[i] !== NO_WORK) out.push(w.deck[i]);
  if (w && w.bore[i] !== NO_WORK) out.push(w.bore[i]);
  if (!out.length || ch?.pins?.[i] !== undefined) out.push(Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL));
  return out;
}

/** Whether a tile of a place is of a deck or of a bore (T734): its terrain is the place's own, not the seat's. */
const ofWork = (ch: Chunk, i: number): boolean => !!ch.works && (ch.works.deck[i] !== NO_WORK || ch.works.bore[i] !== NO_WORK);

/** Which parts of two places' texts differ, and where the first of them does: empty where the two are the same place. */
export function placeDiff(a: string, b: string): string {
  if (a === b) return '';
  let pa: unknown[], pb: unknown[];
  try {
    pa = JSON.parse(a);
    pb = JSON.parse(b);
  } catch {
    return `${a.slice(0, 60)} ≠ ${b.slice(0, 60)}`;
  }
  return PLACE_PARTS.flatMap((name, i) => {
    const x = JSON.stringify(pa[i]), y = JSON.stringify(pb[i]);
    if (x === y) return [];
    let at = 0;
    while (at < x.length && x[at] === y[at]) at++;
    return [`${name} (da ${at}: «${x.slice(at, at + 24)}» ≠ «${y.slice(at, at + 24)}»)`];
  }).join('; ');
}

/**
 * A planned place as a text: its draft, its tiles, the level of every tile (not with `levels` false: the land of a place bends to the
 * water of the places loaded around it), the mark of its nets, its lots, its block. Two that are the same are the same place.
 */
export function placeText(k: Kernel, cx: number, cy: number, withLevels = true): string {
  const S = k.config.chunkSize;
  const ch = k.chunks.get(`${cx},${cy}`) as Chunk | undefined;
  if (!ch || ch.stage !== 'planned') return `${cx},${cy}: non pianificato`;
  const levels: number[] = [];
  if (withLevels) for (let r = 0; r < S; r++) for (let c = 0; c < S; c++) levels.push(Math.round(k.groundAt(cx * S + c + 0.5, cy * S + r + 0.5) / LEVEL));
  return JSON.stringify([ch.draft, ch.tiles, levels, ch.plan?.nets ?? null, ch.plan?.layout, ch.lots.map((l) => [l.x0, l.y0, l.x1, l.y1]), ch.plan?.block ?? null, ch.pins ?? null, worksView(ch.works) ?? null]);
}

/** The seat of a planned place read again from the mark of its plan, as the kernel reads it: undefined where it has none. */
export function signedSeat(k: Kernel, cx: number, cy: number): PlaceSeat | undefined {
  const mark = readPlanNets(k.chunks.get(`${cx},${cy}`)?.plan?.nets);
  return mark ? placeSeat(new SignedNets(k.config.chunkSize, cx, cy, mark), cx, cy) : undefined;
}

/**
 * The tiles of the seats on the borders between the planned places given that do not go on beyond their border (criterion 2): a tile a
 * seat holds on the last row or column of a place faces a tile a seat holds in the place beside it; outside the squares of the nodes the
 * same terrain at the same level (but a bridge, which begins where the water under the street does: on one side of a border), in them
 * within a step. How many tiles of border are held, and the first that break.
 */
export function seamBreaks(k: Kernel, places: ReadonlyArray<readonly [number, number]>): { held: number; breaks: string[] } {
  const S = k.config.chunkSize;
  const at = new Set(places.map(([x, y]) => `${x},${y}`));
  const breaks: string[] = [];
  let held = 0;
  // The level a body stands at on the seat: its deck's, its bore's (T734), its ground's.
  const level = (x: number, y: number) => seatLevel(k, x, y);
  const deck = defaultCodes(k.palette, k.palette.p ? 'p' : 'g').bridge;
  for (const [cx, cy] of places)
    for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
      if (!at.has(`${cx + dx},${cy + dy}`)) continue;
      const a = k.chunks.get(`${cx},${cy}`) as Chunk, b = k.chunks.get(`${cx + dx},${cy + dy}`) as Chunk;
      const sa = signedSeat(k, cx, cy)?.layers.ground, sb = signedSeat(k, cx + dx, cy + dy)?.layers.ground;
      for (let t = 0; t < S; t++) {
        const i = dx ? t * S + S - 1 : (S - 1) * S + t, j = dx ? t * S : t;
        const ha = !!a.seat?.held.has(i), hb = !!b.seat?.held.has(j);
        if (!ha && !hb) continue;
        held++;
        const [ax, ay] = [cx * S + (i % S), cy * S + Math.floor(i / S)], [bx, by] = [ax + dx, ay + dy];
        const curve = sa?.node[i] === 2 || sb?.node[j] === 2;
        const node = !!(sa?.node[i] || sb?.node[j]);
        let bad: string | undefined;
        if (ha !== hb) bad = curve ? undefined : 'la sede finisce sul bordo';
        else if (Math.abs(level(ax, ay) - level(bx, by)) > (node ? STEP : 0)) bad = `quote ${level(ax, ay)} e ${level(bx, by)}`;
        // A deck or a bore keeps the place's ground (T734), and where the land does not cover it the seat lies on it: the level says.
        else if (!node && !ofWork(a, i) && !ofWork(b, j) && a.tiles[i] !== b.tiles[j] && a.tiles[i] !== deck && b.tiles[j] !== deck) bad = `terreni ${a.tiles[i]} e ${b.tiles[j]}`;
        if (bad && breaks.length < 8) breaks.push(`${cx},${cy} → ${cx + dx},${cy + dy} casella ${t}: ${bad}`);
      }
    }
  return { held, breaks };
}

/**
 * A body on the seats of the planned places given (criterion 2, rule 10): from the tile beside the first node of each span of the nets
 * whose route lies among them, tile by tile on what a body walks of the seats, two tiles side by side within a step. The spans whose
 * two nodes it does not join: none, where the seats are laid as they must be.
 */
export function unwalkedSpans(k: Kernel, nets: WorldNets, spans: readonly NetSpan[], places: ReadonlyArray<readonly [number, number]>): { walked: number; stopped: string[] } {
  const S = k.config.chunkSize;
  const at = new Set(places.map(([x, y]) => `${x},${y}`));
  const seats = new Map<string, PlaceSeat | undefined>();
  const walk = (x: number, y: number): number[] | undefined => {
    const cx = Math.floor(x / S), cy = Math.floor(y / S);
    const key = `${cx},${cy}`;
    const ch = k.chunks.get(key) as Chunk | undefined;
    const i = (y - cy * S) * S + (x - cx * S);
    // A deck or a bore (T734) is walked whatever its ground is.
    if (!ch?.seat?.held.has(i) || ch.seat.closed.has(i) || (!ofWork(ch, i) && k.palette[ch.tiles[i]]?.solid !== false)) return undefined;
    if (!seats.has(key)) seats.set(key, signedSeat(k, cx, cy));
    const g = seats.get(key)?.layers.ground;
    // Only what a body walks of a seat: its strips say.
    if (g && g.strip[i] && !STRIP_TRAITS[STRIPS[g.strip[i] - 1]].walk) return undefined;
    return seatFloors(k, x, y);
  };
  const stopped: string[] = [];
  let walked = 0;
  for (const span of spans) {
    if (!span.made || !span.corners || nets.types.find((t) => t.id === span.net)?.level !== 'ground') continue;
    if (!span.corners.every(([x, y]) => [[0, 0], [-1, 0], [0, -1], [-1, -1]].every(([dx, dy]) => at.has(`${x + dx},${y + dy}`)))) continue;
    walked++;
    const [ax, ay] = span.corners[0], [bx, by] = span.corners[span.corners.length - 1];
    const start = walk(ax * S, ay * S);
    if (start === undefined) {
      stopped.push(`${span.id}: il nodo di partenza ${ax},${ay} non si cammina`);
      continue;
    }
    // A tile and the floor it is stood on: a deck over a street is two (T734).
    const seen = new Set<string>(start.map((lv) => `${ax * S},${ay * S},${lv}`));
    const queue: Array<[number, number, number]> = start.map((lv): [number, number, number] => [ax * S, ay * S, lv]);
    const tiles = new Set<string>([`${ax * S},${ay * S}`]);
    let arrived = false;
    for (let q = 0; q < queue.length && !arrived; q++) {
      const [x, y, lv] = queue[q];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        for (const there of walk(x + dx, y + dy) ?? []) {
          const key = `${x + dx},${y + dy},${there}`;
          if (seen.has(key) || Math.abs(there - lv) > STEP) continue;
          seen.add(key);
          tiles.add(`${x + dx},${y + dy}`);
          if (x + dx === bx * S && y + dy === by * S) arrived = true;
          queue.push([x + dx, y + dy, there]);
        }
      }
    }
    if (!arrived) stopped.push(`${span.id}: da ${ax},${ay} un corpo non arriva a ${bx},${by} (${tiles.size} caselle camminate)`);
  }
  return { walked, stopped };
}

/** The graph of the nets of a kernel, as it lays its places from (a private of the kernel: the tests ask it what it laid). */
export function netsOf(k: Kernel): WorldNets {
  const nets = (k as unknown as { worldNets(): WorldNets | undefined }).worldNets();
  if (!nets) throw new Error('il mondo non ha reti');
  return nets;
}
