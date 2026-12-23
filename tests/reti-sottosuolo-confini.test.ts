// T735 (ADR-0404, C13 of the chain of docs/design/catena-delle-scale.md § 8.2; docs/design/reti-su-piu-blocchi.md §§ 3.2, 5.5, 7.4, 7.5):
// the nets under the ground along the borders. Pure first (the graph and `netunder.ts`): a net under the ground runs at one depth under
// the street it follows, its galleries are the tiles of its walked strips, they go on beyond the borders, a station has its platforms, its
// mouth and its link to the sewer, a gallery its manholes; what goes to the thin clients comes back the same, and what does not hold is
// not read. In the world, in reti-sottosuolo-mondo.test.ts.
import { describe, expect, it } from 'vitest';
import { CLIMB, STEP } from '../src/kernel/network';
import { WARD_SPACING } from '../src/kernel/distributions';
import { placeSeat, type PlaceSeat } from '../src/kernel/netseat';
import { SignedNets, signOf } from '../src/kernel/netsign';
import { DEFAULT_SPOTS } from '../src/kernel/netspots';
import { BORE_CLEAR, NO_WORK, pinnedLevels, workFloor } from '../src/kernel/seatworks';
import { MANHOLE_EVERY, PLATFORM_RISE, UNDER_COVER, UNDER_KINDS, boreUnder, emptyUnder, hasBore, placeUnder, readUnder, spurOf, underKept, underView, withSpurs, type PlaceUnder } from '../src/kernel/netunder';
import { BURIED_COVER, SECTIONS, TILE_LAND, WORKS, WorldNets, isBuried, netErrors, readNet, sideBorder, workGallery, type NetDensity, type NetSource, type NetType } from '../src/kernel/worldnet';

const S = 18;

/** The kinds of a town with its nets under the ground: the streets, the sewers under them, the underground railway under those. */
const KINDS: ReadonlyArray<{ id: string; name: string; net: Record<string, unknown> }> = [
  { id: 'net.street', name: 'la via', net: { rank: 3, route: 'grid', section: 'street', slope: 0.5, works: { bridge: 8 } } },
  { id: 'net.sewer', name: 'le fogne', net: { rank: 5, level: 'under', route: 'grid', section: 'sewer', slope: 0.5, offset: -7 } },
  { id: 'net.metro', name: 'la metropolitana', net: { rank: 6, level: 'deep', route: 'line', section: 'subway', station: 'station', slope: 0.125, radius: 6, every: 1, offset: -14 } },
];
const types = (only?: readonly string[]): NetType[] =>
  KINDS.filter((k) => !only || only.includes(k.id)).map((k) => {
    const t = readNet(k.id, k.name, k.net);
    if (!t) throw new Error(`${k.id} non si legge: ${netErrors(k.net).join('; ')}`);
    return t;
  });

/** A plain at one level, a town everywhere: a street on every border. `level`, another ground. */
const plain = (level: (x: number, y: number) => number = () => 8, district: NetDensity | undefined = 'every'): NetSource => ({ place: S, seaLevel: 0, level, kind: () => TILE_LAND, district: () => district });

/** The nets under a place of a graph, as a plan that signs it would dig them: read back from its signature. */
function underAt(nets: WorldNets, cx: number, cy: number, source: NetSource, seed: number, blocked?: (i: number) => boolean, change?: (seat: PlaceSeat) => void): { under: PlaceUnder | undefined; seat: PlaceSeat } {
  const signed = new SignedNets(S, cx, cy, signOf(nets, cx, cy));
  const seat = placeSeat(signed, cx, cy);
  change?.(seat);
  const ground = seat.layers.ground;
  // The seat on the ground as a place has it: the tiles it holds, their strips, their levels.
  const held = new Set<number>(), pins: Record<string, number> = {};
  const strips = new Uint8Array(S * S);
  if (ground)
    for (let i = 0; i < S * S; i++)
      if (ground.net[i]) {
        held.add(i);
        strips[i] = ground.strip[i];
        pins[i] = ground.level[i];
      }
  const under = placeUnder({
    nets: signed,
    seat,
    ground: { held, closed: new Set(), strips, pins, bridges: [] },
    seed,
    relief: (i) => source.level(cx * S + (i % S), cy * S + Math.floor(i / S)),
    kind: (i) => (blocked?.(i) ? 'none' : 'land'),
    rules: () => DEFAULT_SPOTS,
  });
  return { under, seat };
}

/** A place's nets under the ground as a picture, a character a tile: for who reads a failure. */
function picture(u: PlaceUnder | undefined): string {
  if (!u) return '(niente)';
  const rows: string[] = [];
  for (let r = 0; r < S; r++) {
    let row = '';
    for (let c = 0; c < S; c++) {
      const i = r * S + c;
      const up = u.upperKind[i] ? UNDER_KINDS[u.upperKind[i] - 1][0] : '', lo = u.lowerKind[i] ? UNDER_KINDS[u.lowerKind[i] - 1][0] : '';
      row += u.pits[i] !== undefined ? 'O' : u.manholes.includes(i) ? 'M' : up && lo ? up.toUpperCase() : up || (lo ? lo : '.');
    }
    rows.push(row);
  }
  return rows.join('\n');
}

describe('le reti sotto il suolo nel grafo (T735)', () => {
  it('le sezioni e i posti nuovi si leggono; un tombino è di una rete sotto il suolo', () => {
    expect(SECTIONS.sewer).toEqual([{ strip: 'path', width: 2 }]);
    expect(SECTIONS.subway).toEqual([{ strip: 'track', width: 2 }]);
    const [street, sewer, metro] = types();
    expect(isBuried(street)).toBe(false);
    expect(sewer).toMatchObject({ level: 'under', offset: -7, half: 1, route: 'grid' });
    expect(metro).toMatchObject({ level: 'deep', offset: -14, half: 1, radius: 6 });
    expect(metro.station).toEqual(SECTIONS.station);
    expect(netErrors({ ...KINDS[1].net, spots: [{ spot: 'manhole', name: 'sewer.manhole', every: 6 }] })).toEqual([]);
    expect(netErrors({ ...KINDS[0].net, spots: [{ spot: 'manhole', name: 'sewer.manhole' }] }).join()).toMatch(/manhole è il tombino di una rete sotto il suolo/);
    expect(WORKS[10]).toBe('gallery');
  });

  it('una fogna corre a una quota sotto la via che segue, casella per casella; una rete troppo vicina al suolo non è una galleria', () => {
    // A ground that rises: the street takes its profile, and the sewer is seven levels under it all along.
    const src = plain((x, y) => 8 + Math.floor((x + y) / 9));
    const nets = new WorldNets({ seed: 5, types: types(['net.street', 'net.sewer']), source: src });
    let tiles = 0;
    for (let cy = -3; cy <= 3; cy++)
      for (let cx = -3; cx <= 3; cx++)
        for (const side of [0, 2] as const) {
          const seats = nets.seatsOn(sideBorder(cx, cy, side));
          const street = seats.find((s) => s.net === 'net.street'), sewer = seats.find((s) => s.net === 'net.sewer');
          if (!street || !sewer) continue;
          for (let t = 0; t < S; t++) {
            expect(sewer.levels[t], `${cx},${cy} lato ${side} casella ${t}`).toBe(street.levels[t] - 7);
            expect(workGallery(sewer.works[t])).toBe(true);
            tiles++;
          }
        }
    expect(tiles).toBeGreaterThan(500);
    // The pipe of reference (four levels under the ground: no room for a body) stays a pipe.
    const pipe = readNet('net.pipe', 'il tubo', { rank: 5, level: 'under', route: 'grid', section: 'sewer', slope: 0.5 })!;
    const shallow = new WorldNets({ seed: 5, types: [types(['net.street'])[0], pipe], source: src });
    const seat = shallow.seatsOn(sideBorder(0, 0, 0)).find((s) => s.net === 'net.pipe')!;
    expect(seat).toBeDefined();
    expect([...new Set(seat.works)].map((w) => WORKS[w])).toEqual(['buried']);
    expect(BURIED_COVER).toBe(BORE_CLEAR + 1);
  });

  it('niente si scava sotto la terra già vista: una linea sotto il suolo finisce prima', () => {
    const seen = (b: { x: number; y: number }) => b.x >= 2 && b.x <= 3 && b.y >= 0 && b.y <= 1;
    const src: NetSource = { ...plain(), room: (b) => (seen(b) ? 6 : undefined) };
    const nets = new WorldNets({ seed: 5, types: types(['net.street', 'net.sewer']), source: src, detour: true });
    for (let cy = -1; cy <= 2; cy++)
      for (let cx = 0; cx <= 5; cx++)
        for (const side of [0, 2] as const) {
          const b = sideBorder(cx, cy, side);
          const sewer = nets.seatsOn(b).find((s) => s.net === 'net.sewer');
          if (seen(b)) expect(sewer, `${cx},${cy} ${side}`).toBeUndefined();
        }
    // Beside it the sewers are there.
    expect(nets.seatsOn(sideBorder(-2, -2, 0)).some((s) => s.net === 'net.sewer')).toBe(true);
  });
});

describe('le gallerie di un luogo (T735, netunder.ts)', () => {
  const src = plain();
  const nets = new WorldNets({ seed: 11, types: types(), source: src });

  it('ogni casella camminata di una galleria è scavata, le fogne sopra la metropolitana; continuano oltre i bordi alla stessa quota', () => {
    const unders = new Map<string, PlaceUnder | undefined>();
    const seats = new Map<string, PlaceSeat>();
    for (let cy = -4; cy <= 4; cy++)
      for (let cx = -4; cx <= 4; cx++) {
        const got = underAt(nets, cx, cy, src, 11);
        unders.set(`${cx},${cy}`, got.under);
        seats.set(`${cx},${cy}`, got.seat);
      }
    // The rim of a curve is a circle and crosses the borders (as on the ground): there a tile may face none.
    const curved = (key: string, i: number) => seats.get(key)!.layers.deep?.node[i] === 2;
    let sewers = 0, tracks = 0, platforms = 0, both = 0, edge = 0;
    for (const [key, u] of unders) {
      const [cx, cy] = key.split(',').map(Number);
      expect(u, key).toBeDefined();
      for (let i = 0; i < S * S; i++) {
        const up = u!.upper[i], lo = u!.lower[i];
        if (up !== NO_WORK && UNDER_KINDS[u!.upperKind[i] - 1] === 'gallery') {
          sewers++;
          expect(up).toBe(8 - 7);
        }
        if (lo !== NO_WORK) {
          const kind = UNDER_KINDS[u!.lowerKind[i] - 1];
          if (kind === 'track') (tracks++, expect(lo).toBe(8 - 14));
          if (kind === 'platform') (platforms++, expect(lo).toBe(8 - 14 + PLATFORM_RISE));
        }
        // Two bores of one tile are two rooms: the upper one over the vault of the lower one.
        if (up !== NO_WORK && lo !== NO_WORK) (both++, expect(up - lo).toBeGreaterThanOrEqual(UNDER_COVER));
      }
      // Beyond the east and the south border: the same bores at the same level, slot by slot.
      for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
        const v = unders.get(`${cx + dx},${cy + dy}`);
        if (!v) continue;
        for (let t = 0; t < S; t++) {
          const i = dx ? t * S + S - 1 : (S - 1) * S + t, j = dx ? t * S : t;
          for (const slot of ['upper', 'lower'] as const) {
            if ((u![slot][i] === NO_WORK && v[slot][j] === NO_WORK) || (slot === 'lower' && (curved(key, i) || curved(`${cx + dx},${cy + dy}`, j)))) continue;
            // A platform ends where its station does (the border beside the node of a ward): the track goes on, the platform meets a wall.
            if (slot === 'lower' && UNDER_KINDS[u!.lowerKind[i] - 1] !== 'track' && UNDER_KINDS[v.lowerKind[j] - 1] !== 'track') continue;
            edge++;
            expect(v[slot][j], `${key} → ${cx + dx},${cy + dy} ${slot} casella ${t}`).toBe(u![slot][i]);
          }
        }
      }
    }
    expect(sewers).toBeGreaterThan(2000);
    expect(tracks).toBeGreaterThan(200);
    expect(platforms).toBeGreaterThan(100);
    expect(both).toBeGreaterThan(100);
    expect(edge).toBeGreaterThan(300);
  });

  it('una stazione sotto il nodo di una contrada: le banchine, la bocca con due caselle a cielo aperto, la scala fino alla banchina, il passaggio dalla fogna', () => {
    // The node of the ward (0, 0), and the four places around it.
    const m = nets.masterNode(0, 0)!;
    expect(m).toBeDefined();
    const around: Array<[number, number]> = [[m[0] - 1, m[1] - 1], [m[0], m[1] - 1], [m[0] - 1, m[1]], [m[0], m[1]]];
    let mouths = 0;
    for (const [cx, cy] of around) {
      const { under: u, seat } = underAt(nets, cx, cy, src, 11);
      expect(u, picture(u)).toBeDefined();
      expect(seat.nodes.some((n) => n?.master)).toBe(true);
      const pits = Object.entries(u!.pits).map(([i, lv]) => [Number(i), lv] as const);
      if (!pits.length) continue;
      mouths++;
      // Two tiles open to the sky, a step and two under the street; then the stair under the sidewalk, a step a tile, down to the platform.
      expect(pits.map(([, lv]) => lv).sort((a, b) => b - a), picture(u)).toEqual([6, 4]);
      const stairs: number[] = [], links: number[] = [];
      for (let i = 0; i < S * S; i++) {
        if (UNDER_KINDS[u!.upperKind[i] - 1] === 'stair') stairs.push(u!.upper[i]);
        if (UNDER_KINDS[u!.upperKind[i] - 1] === 'link') links.push(u!.upper[i]);
      }
      expect(stairs.sort((a, b) => b - a), picture(u)).toEqual([2, 0, -2, -4]);
      // The link: from the step at the level of the sewer, across to it.
      expect(links, picture(u)).toEqual([1]);
      // A body walks from the street down to the platform, and from the sewer to the stair: every step within a step.
      const floors = (i: number): number[] => [...(u!.pits[i] !== undefined ? [u!.pits[i]] : []), ...(u!.upper[i] !== NO_WORK ? [u!.upper[i]] : []), ...(u!.lower[i] !== NO_WORK ? [u!.lower[i]] : [])];
      const start = pits.find(([, lv]) => lv === 6)![0];
      const seen = new Set<string>([`${start},6`]);
      const queue: Array<[number, number]> = [[start, 6]];
      for (let q = 0; q < queue.length; q++) {
        const [i, lv] = queue[q];
        const c = i % S, r = (i - c) / S;
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nc = c + dc, nr = r + dr;
          if (nc < 0 || nr < 0 || nc >= S || nr >= S) continue;
          for (const f of floors(nr * S + nc)) {
            const key = `${nr * S + nc},${f}`;
            if (seen.has(key) || Math.abs(f - lv) > STEP) continue;
            seen.add(key);
            queue.push([nr * S + nc, f]);
          }
        }
      }
      const reached = (kind: string, slot: 'upper' | 'lower') => [...seen].some((k) => {
        const [i, f] = k.split(',').map(Number);
        return u![slot][i] === f && UNDER_KINDS[u![slot === 'upper' ? 'upperKind' : 'lowerKind'][i] - 1] === kind;
      });
      expect(reached('platform', 'lower'), picture(u)).toBe(true);
      expect(reached('track', 'lower'), picture(u)).toBe(true);
      expect(reached('gallery', 'upper'), picture(u)).toBe(true);
      // Nothing stands on a mouth nor before it; no building over a bore.
      expect(u!.mouths.length).toBe(3);
      for (const i of u!.mouths) expect(underKept(u).has(i)).toBe(true);
    }
    // Two of the four places around the node have the mouth, on one diagonal.
    expect(mouths).toBe(2);
  });

  it('i tombini: sopra le fogne, al passo della loro regola sulla coordinata del mondo, mai in un nodo; la scala a pioli entro ciò che si arrampica', () => {
    let n = 0;
    const along = new Set<number>();
    for (let cy = -3; cy <= 3; cy++)
      for (let cx = -3; cx <= 3; cx++) {
        const { under: u, seat } = underAt(nets, cx, cy, src, 11);
        for (const i of u!.manholes) {
          n++;
          expect(UNDER_KINDS[u!.upperKind[i] - 1]).toBe('gallery');
          expect(seat.layers.under!.node[i]).toBe(0);
          const rise = 8 - u!.upper[i];
          expect(rise).toBeGreaterThanOrEqual(UNDER_COVER);
          expect(rise).toBeLessThanOrEqual(CLIMB);
          // On the row of the place that names the border: its first column (west) or its first row (north).
          const c = i % S, r = (i - c) / S;
          expect(c === 0 || r === 0).toBe(true);
          along.add((((c === 0 ? cy * S + r : cx * S + c) % MANHOLE_EVERY) + MANHOLE_EVERY) % MANHOLE_EVERY);
        }
      }
    expect(n).toBeGreaterThan(60);
    // One rhythm for the whole world: a row of manholes goes on beyond the borders.
    expect(along.size).toBe(1);
  });

  it('niente sotto il lotto di un blocco: la banchina si stringe, la linea passa', () => {
    const m = nets.masterNode(0, 0)!;
    const lot = (i: number) => {
      const c = i % S, r = (i - c) / S;
      return c >= 2 && c <= 15 && r >= 2 && r <= 15;
    };
    for (const [cx, cy] of [[m[0], m[1]], [m[0] - 1, m[1] - 1]] as const) {
      const free = underAt(nets, cx, cy, src, 11).under!, kept = underAt(nets, cx, cy, src, 11, lot).under!;
      let tracks = 0;
      for (let i = 0; i < S * S; i++) {
        if (lot(i)) expect(hasBore(kept, i) || kept.pits[i] !== undefined, `${cx},${cy} casella ${i}`).toBe(false);
        else if (UNDER_KINDS[free.lowerKind[i] - 1] === 'track') (tracks++, expect(kept.lower[i]).toBe(free.lower[i]));
      }
      expect(tracks).toBeGreaterThan(10);
    }
  });

  it('dove sta un corpo: il pavimento più vicino ai piedi; le quote appuntate: i pozzi delle bocche, la terra sopra una galleria mai sotto la sua copertura', () => {
    const u = emptyUnder(S);
    u.upper[5] = 1;
    u.upperKind[5] = 1;
    u.lower[5] = -6;
    u.lowerKind[5] = 2;
    u.pits[9] = 4;
    // On the street, in the sewer, in the tunnel under it.
    expect(workFloor(undefined, 5, 8, 8, u)).toEqual({ level: 8, on: 'ground' });
    expect(workFloor(undefined, 5, 8, 1, u)).toEqual({ level: 1, on: 'under' });
    expect(workFloor(undefined, 5, 8, 2, u)).toEqual({ level: 1, on: 'under' });
    expect(workFloor(undefined, 5, 8, -6, u)).toEqual({ level: -6, on: 'under' });
    expect(workFloor(undefined, 5, 8, -5, u)).toEqual({ level: -6, on: 'under' });
    expect(workFloor(undefined, 5, 8, undefined, u)).toEqual({ level: 8, on: 'ground' });
    expect(boreUnder(u, 5, 3)).toEqual({ level: 1, kind: 'gallery' });
    expect(boreUnder(u, 5, 0)).toEqual({ level: -6, kind: 'track' });
    expect(boreUnder(u, 5, -7)).toBeUndefined();
    const pinned = pinnedLevels({ 3: 8 }, undefined, () => 5, u)!;
    expect(pinned(9)).toBe(4);
    expect(pinned(3)).toBe(8);
    // Over a bore no seat pins: the relief's, never under the vault and a level of earth.
    expect(pinned(5)).toBe(1 + UNDER_COVER);
    expect(pinnedLevels(undefined, undefined, () => 12, u)!(5)).toBe(12);
    expect(pinnedLevels(undefined, undefined, () => 5, u, () => true)!(5)).toBeUndefined();
    expect(pinned(0)).toBeUndefined();
  });

  it('l’allaccio: dalle due caselle fuori dal lotto alla galleria sotto la via, alla quota della cucitura; niente oltre un gradino, niente attraverso altro', () => {
    const u = emptyUnder(S);
    // A sewer along the west border (the column 0), a lot from the column 2.
    for (let r = 0; r < S; r++) ((u.upper[r * S] = 1), (u.upperKind[r * S] = 1));
    const spur = spurOf(u, [[1, 8], [1, 9]], -1, 0, 1)!;
    expect(spur).toEqual({ tiles: [8 * S + 1, 9 * S + 1], level: 1 });
    const joined = withSpurs(u, [spur]);
    expect(joined).not.toBe(u);
    expect(joined.upper[8 * S + 1]).toBe(1);
    expect(UNDER_KINDS[joined.upperKind[8 * S + 1] - 1]).toBe('spur');
    expect(u.upper[8 * S + 1]).toBe(NO_WORK);
    expect(joined.bores).toBe(S + 2);
    // A step off: still joined; more: no spur. Away from the gallery: none. Beside it already: nothing to dig.
    expect(spurOf(u, [[1, 8], [1, 9]], -1, 0, 3)?.level).toBe(3);
    expect(spurOf(u, [[1, 8], [1, 9]], -1, 0, 4)).toBeUndefined();
    expect(spurOf(u, [[5, 8], [5, 9]], 1, 0, 1)).toBeUndefined();
    expect(spurOf(u, [[0, 8], [0, 9]], -1, 0, 1)).toEqual({ tiles: [], level: 1 });
    expect(withSpurs(u, [{ tiles: [], level: 1 }])).toBe(u);
    // Never through the vault of a tunnel under it.
    u.lower[8 * S + 1] = -3;
    u.lowerKind[8 * S + 1] = 2;
    expect(spurOf(u, [[1, 8], [1, 9]], -1, 0, 1)).toBeUndefined();
  });

  it('sul filo: ciò che un luogo ha sotto il suolo va e torna uguale; ciò che non regge non si legge', () => {
    const m = nets.masterNode(0, 0)!;
    for (const [cx, cy] of [[m[0], m[1]], [m[0] - 1, m[1] - 1], [0, 0]] as const) {
      const u = underAt(nets, cx, cy, src, 11).under!;
      const back = readUnder(JSON.parse(JSON.stringify(underView(u))), S)!;
      expect(back).toEqual(u);
    }
    expect(underView(undefined)).toBeUndefined();
    expect(underView(emptyUnder(S))).toBeUndefined();
    for (const junk of [null, 'x', [1], {}, { a: { '-1': [3, 0], '1.5': [2, 0], '400': [1, 0], x: [1, 0] } }, { a: { '3': [99999, 0] } }, { a: { '3': [1, 99] } }, { a: { '3': '7' } }, { m: [3] }]) expect(readUnder(junk, S)).toBeUndefined();
    expect(readUnder({ a: { '3': [1, 0] } }, 0)).toBeUndefined();
    // Two bores too near each other are one: the lower one. A manhole only over an upper bore.
    const near = readUnder({ a: { '3': [1, 0], '4': [1, 0] }, b: { '3': [-2, 1] }, m: [3, 4, 5, 4] }, S)!;
    expect(near.upper[3]).toBe(NO_WORK);
    expect(near.lower[3]).toBe(-2);
    expect(near.manholes).toEqual([4]);
  });
});

describe('le linee e le stazioni su più contrade (T735)', () => {
  it('una linea della metropolitana da nodo a nodo: la galleria continua, una stazione a ogni nodo di contrada, lo scambio dove due linee si incrociano', () => {
    const src = plain();
    const nets = new WorldNets({ seed: 3, types: types(), source: src });
    const spans = nets.spansIn(-1, -1, 1, 1).filter((s) => s.net === 'net.metro');
    expect(spans.length).toBeGreaterThan(4);
    expect(spans.every((s) => s.made)).toBe(true);
    // A node of a ward where a line along x and one along y meet: tracks on its four sides, platforms in its corners.
    const m = nets.masterNode(0, 0)!;
    const node = nets.node(m[0], m[1])!;
    const arms = node.arms.filter((a) => a.seat.net === 'net.metro');
    expect(arms.length).toBe(4);
    expect(arms.every((a) => a.seat.station)).toBe(true);
    const { under: u } = underAt(nets, m[0], m[1], src, 3);
    // In the square of the node, in the place south-east of it: the two tracks cross, the platform in the corner between them.
    const kinds = new Set<string>();
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) kinds.add(UNDER_KINDS[u!.lowerKind[r * S + c] - 1]);
    expect([...kinds].sort()).toEqual(['platform', 'track']);
    expect(UNDER_KINDS[u!.lowerKind[0] - 1]).toBe('track');
    expect(UNDER_KINDS[u!.lowerKind[2 * S + 2] - 1]).toBe('platform');
    // Along a span: every place it crosses has its tunnel, from node to node.
    const span = spans.filter((s) => s.corners).sort((a, b) => b.corners!.length - a.corners!.length)[0];
    let places = 0;
    for (let k = 0; k + 1 < span.corners!.length; k++) {
      const [a, b] = [span.corners![k], span.corners![k + 1]];
      const horizontal = a[1] === b[1];
      const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]);
      // The two places of the border between the two corners.
      for (const [cx, cy] of horizontal ? [[x, y - 1], [x, y]] : [[x - 1, y], [x, y]]) {
        const got = underAt(nets, cx, cy, src, 3).under;
        places++;
        let tracks = 0;
        for (let i = 0; i < S * S; i++) if (got && UNDER_KINDS[got.lowerKind[i] - 1] === 'track') tracks++;
        expect(tracks, `${cx},${cy}\n${picture(got)}`).toBeGreaterThanOrEqual(S - 6);
      }
    }
    expect(places).toBeGreaterThanOrEqual(2 * WARD_SPACING - 2);
  });

  it('una linea dal tracciato cercato misura da sola: non chiede dove passano la strada maestra e la ferrovia; dove una loro sede scava sopra di lei lo scavo cede', () => {
    // The ground read, place by place, by who asks the spans of the underground railway: the same with a highroad in the world and without.
    const ROAD = readNet('net.road', 'la strada maestra', { rank: 2, route: 'wards', section: 'highroad', slope: 0.5, works: { bridge: 18, viaduct: 18, tunnel: 36 } })!;
    const hills = (x: number, y: number) => 8 + Math.round(3 * Math.sin(x / 9) + 3 * Math.cos(y / 11));
    const reading = () => {
      const read = new Set<string>();
      const src: NetSource = { ...plain(hills, undefined), level: (x, y) => (read.add(`${Math.floor(x / S)},${Math.floor(y / S)}`), hills(x, y)) };
      return { read, src };
    };
    const routes = (nets: WorldNets) => {
      const out: string[] = [];
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++)
          for (const d of [0, 1] as const) {
            const s = nets.span('net.metro', i, j, d);
            if (s) out.push(`${i},${j},${d}:${s.made ? s.corners!.map((c) => c.join(',')).join(';') : s.why}`);
          }
      return out;
    };
    const alone = reading(), beside = reading();
    const lines = routes(new WorldNets({ seed: 5, types: types(['net.metro']), source: alone.src }));
    expect(routes(new WorldNets({ seed: 5, types: [...types(['net.metro']), ROAD], source: beside.src }))).toEqual(lines);
    expect(lines.some((l) => !l.endsWith('node') && l.includes(';'))).toBe(true);
    expect([...beside.read].sort()).toEqual([...alone.read].sort());

    // On a place: a seat of the ground laid lower than the cover of the gallery under it (the cutting of a highroad, the bore of its tunnel).
    const src = plain();
    const nets = new WorldNets({ seed: 3, types: types(), source: src });
    const m = nets.masterNode(0, 0)!;
    const whole = underAt(nets, m[0], m[1], src, 3).under!;
    const low: number[] = [];
    const cut = underAt(nets, m[0], m[1], src, 3, undefined, (seat) => {
      const ground = seat.layers.ground!;
      for (let i = 0; i < S * S && low.length < 6; i++)
        if (ground.net[i] && whole.lower[i] !== NO_WORK && whole.upper[i] === NO_WORK && whole.pits[i] === undefined) {
          ground.level[i] = whole.lower[i] + UNDER_COVER - 1;
          low.push(i);
        }
    }).under!;
    expect(low.length).toBe(6);
    for (const i of low) expect([whole.lower[i] !== NO_WORK, cut.lower[i]]).toEqual([true, NO_WORK]);
    // The rest of the place is as it was.
    let same = 0;
    for (let i = 0; i < S * S; i++) if (!low.includes(i) && whole.lower[i] !== NO_WORK && cut.lower[i] === whole.lower[i]) same++;
    expect(same).toBeGreaterThan(S);
  });
});
