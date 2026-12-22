// T733 (ADR-0403, C11 of the chain of docs/design/catena-delle-scale.md §§ 7, 8.2): the nets on the land already seen, pure.
//   - the survey of a seen place as a text, the room of a side, of a corner, of a border;
//   - the narrow section of a kind; the tiles a wanderer changed; the revision of a plan read without trusting it;
//   - the ladder in the graph: on a border of the seen land a seat lies on the ground as it is where its half finds room, narrowed all
//     along where only the narrow section does, by a way round where the straight route is closed, and not at all otherwise (the terminus);
//     the land nobody saw is laid as ever;
//   - the works site on the tiles of a place: its stages, its fences with their gaps.
import { describe, expect, it } from 'vitest';
import { SECTIONS, WORKS, WorldNets, borderPlaces, narrowOf, sectionWidth, type Border, type NetSource, type NetSpan } from '../src/kernel/worldnet';
import { proofSource } from '../src/kernel/netproof';
import { placeSeat, seatGround } from '../src/kernel/netseat';
import { SignedNets, signOf } from '../src/kernel/netsign';
import { NO_SITE, SITE_DONE, SITE_GAP, addPart, borderRoom, cornerRoom, cornerRooms, landOf, landText, openLand, readLand, readPlanWorks, readSite, readSites, sideRoom, sitePlace, siteStages, siteView, stageAt, touchedTiles, worksDone, type PlanWorks } from '../src/kernel/netsite';
import type { TerrainDef } from '../src/kernel/types';
import { referenceTypes } from './reti-mondo-criteri';

const S = 18;
const LAID = WORKS.indexOf('laid');
const full = (v = 1) => new Uint8Array(S * S).fill(v);

/** The borders of a route, corner by corner. */
function bordersOf(span: NetSpan): Border[] {
  const out: Border[] = [];
  const c = span.corners ?? [];
  for (let k = 0; k + 1 < c.length; k++) out.push(c[k][1] === c[k + 1][1] ? { x: Math.min(c[k][0], c[k + 1][0]), y: c[k][1], axis: 0 } : { x: c[k][0], y: Math.min(c[k][1], c[k + 1][1]), axis: 1 });
  return out;
}
const keyOf = (b: Border) => `${b.axis}:${b.x},${b.y}`;

describe('la terra già vista, pura (T733)', () => {
  it('il rilievo di un luogo: il testo, la stanza di un lato, di un angolo, di un confine', () => {
    const free = full();
    // A wall three tiles from the west side, at one tile of it; a thing in the north-east corner.
    free[5 * S + 3] = 0;
    free[0 * S + (S - 2)] = 0;
    const back = readLand(landText(free), S)!;
    expect([...back]).toEqual([...free]);
    expect(readLand('zz', S)).toBeUndefined();
    expect(readLand(landText(free).slice(1), S)).toBeUndefined();
    expect(sideRoom(free, S, 0)).toBe(3);
    expect(sideRoom(free, S, 1)).toBe(1);
    expect(sideRoom(free, S, 2)).toBe(0);
    expect(sideRoom(free, S, 3)).toBe(6);
    expect(cornerRoom(free, S, 0)).toBe(5);
    expect(cornerRoom(free, S, 1)).toBe(1);
    expect(cornerRoom(free, S, 2)).toBe(8);
    expect(cornerRoom(free, S, 3)).toBe(8);
    // A border between a seen place and one nobody saw: the room of the seen side; between two nobody saw: none said.
    const land = (cx: number, cy: number) => (cx === 0 && cy === 0 ? free : undefined);
    expect(borderRoom({ x: 0, y: 0, axis: 1 }, S, land)).toBe(3);
    expect(borderRoom({ x: 1, y: 0, axis: 1 }, S, land)).toBe(1);
    expect(borderRoom({ x: 0, y: 0, axis: 0 }, S, land)).toBe(0);
    expect(borderRoom({ x: 0, y: 1, axis: 0 }, S, land)).toBe(6);
    expect(borderRoom({ x: 5, y: 5, axis: 0 }, S, land)).toBeUndefined();
    // The corner north-west of the place (0, 0) is its own north-west corner: the south-east of the four around it.
    expect(cornerRooms(0, 0, S, land)).toEqual([8, 8, 8, 5]);
    expect(cornerRooms(1, 0, S, land)).toEqual([8, 8, 1, 8]);
    expect(cornerRooms(7, 7, S, land)).toBeUndefined();
  });

  it('il suolo libero: prato e alberi sì, mai un muro, un pavimento, un’acqua, una roccia, né ciò che il luogo tiene', () => {
    const palette: Record<string, TerrainDef> = {
      g: { name: 'prato', color: '#0', solid: false, layer: 'ground' },
      t: { name: 'albero', color: '#0', solid: true, layer: 'vegetation' },
      r: { name: 'roccia', color: '#0', solid: true, layer: 'rock' },
      w: { name: 'acqua', color: '#0', solid: true, layer: 'liquid' },
      m: { name: 'muro', color: '#0', solid: true, layer: 'wall' },
      f: { name: 'assito', color: '#0', solid: false, layer: 'floor', indoor: true },
      d: { name: 'porta', color: '#0', solid: false, layer: 'door' },
    } as unknown as Record<string, TerrainDef>;
    expect(['g', 't', 'r', 'w', 'm', 'f', 'd', '?'].map((c) => openLand(palette[c]))).toEqual([true, true, false, false, false, false, false, false]);
    const tiles = 'gtrwmfd'.padEnd(S * S, 'g');
    const land = landOf(tiles, S, palette, (i) => i === 10);
    expect([...land.slice(0, 12)]).toEqual([1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 1]);
  });

  it('la sezione stretta di un tipo: quella che dice, o le sue fasce dimezzate; niente per binari, acqua e ciò che è già stretto', () => {
    const narrow = (section: string, said?: string) => narrowOf({ section: SECTIONS[section], ...(said ? { narrow: SECTIONS[said] } : {}) })?.map((s) => `${s.strip}:${s.width}`).join(' ');
    expect(narrow('street')).toBe('sidewalk:1 roadway:2 sidewalk:1');
    expect(narrow('highroad')).toBe('roadway:2');
    expect(narrow('avenue')).toBe('sidewalk:1 roadway:2 sidewalk:1');
    expect(narrow('avenue', 'street')).toBe('sidewalk:2 roadway:4 sidewalk:2');
    for (const s of ['railway', 'tramway', 'canal', 'footpath', 'cartway', 'lane', 'tube']) expect(narrow(s), s).toBeUndefined();
    // A narrow section said that is no narrower is none.
    expect(narrow('lane', 'street')).toBeUndefined();
  });

  it('ciò che un viandante ha cambiato: le modifiche, gli scavi, l’acqua scorsa, la copertura fatta cosa; letto senza fidarsi', () => {
    const got = touchedTiles({ edits: { 4: 'p', '-1': 'p', x: 'p' }, digs: { 7: -2 }, water: { 9: [1, 2] }, uncovered: [{ tile: 11 }, { tile: 99999 }, null] }, S);
    expect([...got].sort((a, b) => a - b)).toEqual([4, 7, 9, 11]);
    expect(touchedTiles({}, S).size).toBe(0);
    expect(touchedTiles({ edits: [1, 2] as unknown, digs: 'x' as unknown }, S).size).toBe(0);
  });

  it('la revisione di un piano: letta senza fidarsi, un cantiere aggiunto una volta, i lati scritti restano, le fasi a giorni', () => {
    expect(readPlanWorks(undefined)).toBeUndefined();
    expect(readPlanWorks({ v: 1, sides: ['', '', '', ''], corners: ['', '', '', ''], parts: [] })).toBeUndefined();
    expect(readPlanWorks({ v: 1, sides: ['', ''], corners: ['', '', '', ''], parts: [{ id: 'a', start: 0, stage: 0, sides: 1, corners: 0 }] })).toBeUndefined();
    let works = addPart(undefined, { id: 'net.road:0,0,0', start: 100, sides: [[0, 'A'], [1, '']], corners: [[0, 'N']] }, 100);
    expect(works.parts).toEqual([{ id: 'net.road:0,0,0', start: 100, stage: 0, sides: 1, corners: 1 }]);
    expect(works.sides).toEqual(['A', '', '', '']);
    // The same site twice is once; a second site keeps the side the first wrote and takes the node as it is now.
    works = addPart(works, { id: 'net.road:0,0,0', start: 200, sides: [[2, 'B']], corners: [] }, 200);
    expect(works.parts.length).toBe(1);
    works = addPart(works, { id: 'net.street:1:0,0', start: 300, sides: [[0, 'Z'], [2, 'B']], corners: [[0, 'N2']] }, 300);
    expect(works.sides).toEqual(['A', '', 'B', '']);
    expect(works.corners[0]).toBe('N2');
    expect(works.parts[1]).toEqual({ id: 'net.street:1:0,0', start: 300, stage: 0, sides: 5, corners: 1 });
    expect(works.at).toBe(300);
    const read = readPlanWorks(JSON.parse(JSON.stringify(works)))!;
    expect(read).toEqual(works);
    // What is not a part is left out; a stage out of range too.
    const dirty = readPlanWorks({ ...works, parts: [...works.parts, { id: 'x y', start: 0, stage: 0, sides: 1, corners: 0 }, { id: 'ok', start: 0, stage: 9, sides: 1, corners: 0 }, { id: 'ok2', start: NaN, stage: 1, sides: 1, corners: 0 }] })!;
    expect(dirty.parts.map((p) => p.id)).toEqual(works.parts.map((p) => p.id));
    expect(worksDone(read)).toBe(false);
    expect(worksDone({ parts: read.parts.map((p) => ({ ...p, stage: SITE_DONE })) })).toBe(true);
    // The fences as it begins, then a stage a day.
    expect([0, 599, 600, 1200, 1800, 99999].map((now) => stageAt(0, now, 600))).toEqual([1, 1, 2, 3, 4, 4]);
    expect(stageAt(1000, 0, 600)).toBe(1);
    expect(readSites([{ id: 'net.road:0,0,0', net: 'net.road', start: 5, places: ['0,0', 'x', '1,-2'], narrowed: true }, { id: 'bad id', net: 'net.road', start: 5, places: [] }, 7])).toEqual([{ id: 'net.road:0,0,0', net: 'net.road', start: 5, places: ['0,0', '1,-2'], narrowed: true }]);
  });
});

describe('la scala nel grafo delle reti (T733)', () => {
  const types = referenceTypes(['net.road']);
  const half = types[0].half;
  /** A graph on a proof relief whose source says the room of some borders and of the corners around the seen places. */
  const graph = (seed: number, room?: (b: Border) => number | undefined, corner?: NetSource['corner']) => new WorldNets({ seed, types, source: { ...proofSource('hills', seed), district: undefined, ...(room ? { room } : {}), ...(corner ? { corner } : {}) }, detour: true });
  /** The spans of the highroad made around the start on the land nobody saw, with their borders. */
  const made = (seed: number) => graph(seed).spansIn(-2, -2, 2, 2).filter((s) => s.made && (s.corners?.length ?? 0) >= 3);

  it('dove la stanza regge la sezione la sede è posata sul suolo com’è, senza quote sue; la terra mai vista è posata come sempre', () => {
    let laid = 0;
    for (const seed of [1337, 42, 7]) {
      const plain = graph(seed);
      for (const span of made(seed).slice(0, 4)) {
        const borders = bordersOf(span);
        // The middle border of its route is of the land already seen, with all the room.
        const seen = borders[borders.length >> 1];
        const nets = graph(seed, (b) => (keyOf(b) === keyOf(seen) ? 6 : undefined));
        const again = nets.span(span.net, span.i, span.j, span.d)!;
        if (!again.made) continue;
        laid++;
        expect(again.narrowed, span.id).toBeUndefined();
        const seat = nets.seatsOn(seen).find((s) => s.net === span.net);
        if (!seat) continue;
        expect([...seat.works].every((w) => w === LAID), `${span.id} ${keyOf(seen)}`).toBe(true);
        expect(seat.half).toBe(half);
        // On the tiles of a place the laid seat pins nothing: its ground stays where it is.
        const [p] = borderPlaces(seen);
        const ground = seatGround(placeSeat(nets, p[0], p[1]), 'g'.repeat(S * S), { g: { name: 'prato', color: '#0', solid: false, layer: 'ground' } as unknown as TerrainDef, p: { name: 'via', color: '#0', solid: false, layer: 'ground' } as unknown as TerrainDef }, { road: 'p', ground: 'g', bridge: 'p', water: 'g' })!;
        const side = seen.axis === 0 ? 3 : 1;
        const strip = [...ground.held].filter((i) => (side === 3 ? Math.floor(i / S) >= S - half : i % S >= S - half) && !ground.nodes[i]);
        expect(strip.length, `${span.id}: la fascia nel luogo`).toBeGreaterThan(0);
        for (const i of strip) expect(ground.pins[i], `${span.id} casella ${i}`).toBeUndefined();
        // The borders of its route nobody saw are as the graph without a seen land has them, where the route is the same.
        if (JSON.stringify(again.corners) === JSON.stringify(span.corners))
          for (const b of borders) if (keyOf(b) !== keyOf(seen) && !bordersOf(again).some((o) => Math.abs(borders.indexOf(b) - borders.indexOf(seen)) <= 1 && keyOf(o) === keyOf(b))) expect([...(nets.seatsOn(b)[0]?.works ?? [])].includes(LAID), keyOf(b)).toBe(false);
        expect(plain.seatsOn(seen).some((s) => [...s.works].includes(LAID))).toBe(false);
      }
    }
    expect(laid).toBeGreaterThan(3);
  });

  it('dove regge solo la sezione stretta la tratta si stringe per intero; dove è chiusa gira entro pochi luoghi o si ferma al capolinea', () => {
    let narrowed = 0, round = 0, ended = 0;
    for (const seed of [1337, 42, 7, 2024]) {
      for (const span of made(seed).slice(0, 6)) {
        const borders = bordersOf(span);
        const seen = borders[borders.length >> 1];
        // Room for the narrow section alone (a cartway: one tile a side) on every border of the rectangle of its two nodes.
        const [a, b] = [span.from!, span.to!];
        const inBox = (o: Border) => o.x >= Math.min(a[0], b[0]) - 1 && o.x <= Math.max(a[0], b[0]) && o.y >= Math.min(a[1], b[1]) - 1 && o.y <= Math.max(a[1], b[1]);
        const lean = graph(seed, (o) => (inBox(o) ? 1 : undefined));
        const thin = lean.span(span.net, span.i, span.j, span.d)!;
        if (thin.made && thin.narrowed) {
          narrowed++;
          // Narrow from node to node: every border of its route, seen or not.
          for (const o of bordersOf(thin)) {
            const seat = lean.seatsOn(o).find((s) => s.net === span.net)!;
            expect(seat, `${span.id} ${keyOf(o)}`).toBeDefined();
            expect(seat.narrowed, `${span.id} ${keyOf(o)}`).toBe(true);
            expect(sectionWidth(seat.section)).toBe(2);
          }
        }
        // Its two nodes on one line of the lattice: one route between them. With its middle border closed it goes round beyond the
        // rectangle of its nodes, within a few places, or it is not there (and then its line ends at the node before: its terminus).
        const straight = a[0] === b[0] || a[1] === b[1];
        const shut = graph(seed, (o) => (straight ? (keyOf(o) === keyOf(seen) ? 0 : undefined) : inBox(o) ? 0 : undefined));
        const turned = shut.span(span.net, span.i, span.j, span.d)!;
        if (turned.made) {
          round++;
          expect(straight, span.id).toBe(true);
          expect(turned.detour, span.id).toBe(true);
          expect(bordersOf(turned).some((o) => keyOf(o) === keyOf(seen)), span.id).toBe(false);
          expect(bordersOf(turned).length, span.id).toBeGreaterThan(borders.length);
          expect(shut.walk(turned), span.id).toBeUndefined();
        } else {
          ended++;
          expect(turned.why, span.id).toBe('held');
          for (const o of borders) expect(shut.seatsOn(o).filter((x) => x.net === span.net)).toEqual([]);
        }
        // Nothing of a seat on a border with no room, whatever the ladder found.
        expect(shut.seatsOn(seen).filter((x) => x.net === span.net)).toEqual([]);
      }
    }
    expect(narrowed).toBeGreaterThan(0);
    expect(round).toBeGreaterThan(0);
    expect(narrowed + round + ended).toBeGreaterThan(8);
  });

  it('il nodo vuole il suo quadrato: dove un angolo della terra vista non lo lascia la tratta non passa di lì; due grafi danno le stesse risposte', () => {
    const seed = 1337;
    const span = made(seed)[0];
    const borders = bordersOf(span);
    const [x, y] = span.corners![1];
    // Every border has all the room, but the corner after its first node leaves no square.
    const room = (b: Border) => (borders.some((o) => keyOf(o) === keyOf(b)) ? 6 : undefined);
    const corner: NetSource['corner'] = (cx, cy) => (cx === x && cy === y ? [0, 8, 8, 8] : undefined);
    const nets = graph(seed, room, corner);
    const got = nets.span(span.net, span.i, span.j, span.d)!;
    if (got.made) expect(got.corners!.some((c) => c[0] === x && c[1] === y)).toBe(false);
    else expect(got.why).toBe('held');
    const other = graph(seed, room, corner);
    for (let cy = -4; cy <= 4; cy++) for (let cx = -4; cx <= 4; cx++) expect(signOf(other, cx, cy)).toEqual(signOf(nets, cx, cy));
  });
});

describe('il cantiere sulle caselle di un luogo (T733)', () => {
  const palette = { g: { name: 'prato', color: '#0', solid: false, layer: 'ground' }, p: { name: 'via', color: '#0', solid: false, layer: 'ground' }, k: { name: 'marciapiede', color: '#0', solid: false, layer: 'ground' } } as unknown as Record<string, TerrainDef>;
  /** A place with a street laid on its west side by a works site at a stage: its revision, its seat, its site. */
  function site(stage: number, o: { way?: (i: number) => boolean; open?: (i: number) => boolean; grown?: (i: number) => boolean } = {}) {
    const seed = 5;
    const types = referenceTypes(['net.street']);
    const b: Border = { x: 0, y: 0, axis: 1 };
    const nets = new WorldNets({ seed, types, source: { ...proofSource('hills', seed), district: () => 'every', room: () => 6, corner: () => [8, 8, 8, 8] } });
    const sign = signOf(nets, 0, 0);
    expect(sign.sides[0], 'la via sul lato ovest').not.toBe('');
    const works: PlanWorks = { ...addPart(undefined, { id: 'net.street:1:0,0', start: 0, sides: [[0, sign.sides[0]]], corners: [[0, sign.corners[0]], [2, sign.corners[2]]] }, 0) };
    works.parts[0].stage = stage;
    const tiles = 'g'.repeat(S * S);
    const seat = seatGround(placeSeat(new SignedNets(S, 0, 0, works), 0, 0), tiles, palette, { road: 'p', sidewalk: 'k', ground: 'g', bridge: 'p', water: 'g' })!;
    return { b, works, seat, site: sitePlace({ size: S, cx: 0, cy: 0, works, seat, tiles, bed: 'b', open: o.open ?? (() => true), way: o.way ?? (() => false), door: () => false, grown: o.grown ?? (() => false) }) };
  }

  it('le fasi: deciso niente cambia; le transenne chiudono la fascia coi varchi; il fondo, poi la sede coi suoi terreni; finito, le transenne se ne vanno', () => {
    const decided = site(0);
    expect(decided.site.fence.includes(1)).toBe(false);
    expect(decided.site.codes.size).toBe(0);
    expect(decided.site.open).toBe(0);
    const fenced = site(1);
    const held = [...fenced.seat.held];
    expect(held.length).toBeGreaterThan(4 * (S - 8));
    expect(fenced.site.open).toBe(held.length);
    expect(fenced.site.codes.size).toBe(0);
    // The fences stand on the row of the strip that gives on the rest of the place (the fourth from the west side), with a gap every
    // `SITE_GAP` tiles of the world.
    const fence = [...fenced.site.fence].flatMap((v, i) => (v ? [i] : []));
    expect(fence.length).toBeGreaterThan(8);
    for (const i of fence) expect(fenced.seat.held.has(i)).toBe(true);
    const column = fence.filter((i) => i % S === 3).map((i) => Math.floor(i / S));
    expect(column.length).toBeGreaterThan(6);
    for (const r of column) expect(r % SITE_GAP).not.toBe(SITE_GAP >> 1);
    for (let r = 6; r < S - 6; r++) if (r % SITE_GAP === SITE_GAP >> 1) expect(fenced.site.fence[r * S + 3]).toBe(0);
    // No tile of the strip farther than three tiles from a gap.
    for (let r = 6; r < S - 6; r++) expect([r - 3, r - 2, r - 1, r, r + 1, r + 2, r + 3].some((o) => o >= 0 && o < S && !fenced.site.fence[o * S + 3])).toBe(true);
    // The bed: the bare ground where something grew, the rest as it was; the seat: the terrains of its strips (the sidewalk by the
    // houses, the roadway by the border).
    const bed = site(2, { grown: (i) => i === 8 * S + 1 });
    expect([...bed.site.codes]).toEqual([[8 * S + 1, 'b']]);
    expect(bed.site.fence.includes(1)).toBe(true);
    const seated = site(3);
    expect(seated.site.fence.includes(1)).toBe(true);
    expect(seated.site.codes.get(8 * S + 0)).toBe('p');
    expect(seated.site.codes.get(8 * S + 1)).toBe('p');
    expect(seated.site.codes.get(8 * S + 2)).toBe('k');
    expect(seated.site.codes.get(8 * S + 3)).toBe('k');
    expect(seated.site.codes.get(8 * S + 4)).toBeUndefined();
    const done = site(SITE_DONE);
    expect(done.site.fence.includes(1)).toBe(false);
    expect(done.site.open).toBe(0);
    expect(done.site.codes.get(8 * S + 0)).toBe('p');
    expect([...siteStages(done.works, done.seat, S)].filter((v) => v !== NO_SITE).every((v) => v === SITE_DONE)).toBe(true);
  });

  it('una via del luogo che attraversa la fascia resta aperta; una casella che il luogo tiene non è del cantiere; le transenne sul filo, lette senza fidarsi', () => {
    // The row 9 was a way of the place: the fence leaves it.
    const crossed = site(1, { way: (i) => Math.floor(i / S) === 9 });
    expect(crossed.site.fence[9 * S + 3]).toBe(0);
    expect(crossed.site.fence[8 * S + 3]).toBe(1);
    // A tile a wanderer dug since: no stage, no code, and the works go round it.
    const dug = site(3, { open: (i) => i !== 8 * S + 1 });
    expect(dug.site.stage[8 * S + 1]).toBe(NO_SITE);
    expect(dug.site.codes.has(8 * S + 1)).toBe(false);
    expect(dug.site.codes.get(8 * S + 0)).toBe('p');
    const view = siteView(crossed.site)!;
    expect(view.length).toBeGreaterThan(8);
    const read = readSite([...view, -1, 99999, 'x', view[0]], S)!;
    expect([...read.fence]).toEqual([...crossed.site.fence]);
    expect(readSite([], S)).toBeUndefined();
    expect(readSite('x', S)).toBeUndefined();
    expect(siteView(site(SITE_DONE).site)).toBeUndefined();
  });
});
