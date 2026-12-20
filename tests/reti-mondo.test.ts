// T729 (ADR-0390), C7 of the chain of the scales: the nets of the world on the borders between its places, pure (src/kernel/worldnet.ts,
// netseat.ts, netproof.ts, districtsheet.ts). The kind of net as a module read without trusting it; the three routes of the kernel and the
// route of a program on the sheet of the district; nodes, spans, lines; the seat of a border with the doubled sections; the curve of a
// rail in a node; the profile within the slope and the works; the refusals; the two supports, with the hydrography read as a net of the
// field. And the criterion that lets the next task start (docs/design/reti-su-piu-blocchi.md § 10.1, point 2): a world composed in three
// orders is the same world, every tile of a seat goes on beyond its border, a body walks every span from node to node, on eight seeds and
// two reliefs (here the two of the proof; on the reliefs of the game in reti-mondo-colline.test.ts and reti-mondo-far-west.test.ts).
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { Validator } from '../src/kernel/validator';
import { STEP } from '../src/kernel/network';
import { WARD_SPACING } from '../src/kernel/distributions';
import { routeSheet, sheetFrame, HYDRO_TEMPERATE } from '../src/kernel/hydro';
import { DISTRICT_MESH, districtCells, districtOf, districtSheet, meshOf, runDistrict } from '../src/kernel/districtsheet';
import { letterAt } from '../src/kernel/sheet';
import { NET_PROOF_RELIEFS, NET_PROOF_SEEDS, netMeasureText, proofSource, proveNet, seatsIn, unwalked } from '../src/kernel/netproof';
import { NO_SEAT, WATER_NET, placeSeat, waterCrossings, waterPart } from '../src/kernel/netseat';
import { HIGH_CLEAR, NET_LIMITS, NET_WHY, ROUTE_SHEET, SECTIONS, STRIPS, TILE_LAND, TILE_WATER, WORKS, WorldNets, borderKey, netErrors, netTypes, readNet, routeProgramErrors, sectionWidth, sideBorder, stripsAcross, symmetric, type Border, type NetSource } from '../src/kernel/worldnet';
import { madeUp } from './idrografia-criteri';
import { REFERENCE, RING_PROGRAM, TREE_PROGRAM, edgeBreaks, referenceTypes, seatText, seatsOf, threeOrders, unjoined } from './reti-mondo-criteri';

/** A kind of net as a module would write it: a highroad between the wards, with what a test changes of it (well or badly). */
const spec = (over: Record<string, unknown> = {}): Record<string, unknown> => ({ rank: 2, route: 'wards', section: 'highroad', slope: 0.5, ...over });

describe('il tipo di rete: un modulo letto senza fidarsi', () => {
  it('i tipi di riferimento si leggono, coi loro predefiniti entro i tetti', () => {
    const types = referenceTypes();
    expect(types.map((t) => t.id)).toEqual(REFERENCE.map((r) => r.id));
    const rail = types.find((t) => t.id === 'net.rail')!;
    expect(rail).toMatchObject({ support: 'border', level: 'ground', route: 'line', half: 2, radius: 6, every: 2, offset: 0 });
    expect(rail.station).toEqual(SECTIONS.station);
    const road = types.find((t) => t.id === 'net.road')!;
    expect(road).toMatchObject({ route: 'wards', half: 3, radius: 0, works: { earth: 4, bridge: 18, viaduct: 18, tunnel: 36 } });
    expect(road.shared.get('net.rail')).toEqual(SECTIONS.tramway);
    expect(types.find((t) => t.id === 'net.sewer')).toMatchObject({ level: 'under', offset: -4, route: 'grid', density: 'every' });
    expect(types.find((t) => t.id === 'net.tubes')).toMatchObject({ level: 'above', offset: 12, route: 'program', program: { path: 'routes/tree.xml', letter: 'R' } });
  });

  it('un binario e ciò che corre su linee non girano a gomito: il raggio è almeno 6, anche se non lo dicono', () => {
    expect(readNet('net.tram', 'tram', spec({ route: 'grid', section: 'tramway', slope: 0.125 }))!.radius).toBe(NET_LIMITS.rail);
    expect(readNet('net.pylons', 'tralicci', spec({ route: 'line', level: 'above', section: 'tube' }))!.radius).toBe(NET_LIMITS.rail);
    expect(readNet('net.road', 'strada', spec())!.radius).toBe(0);
    expect(netErrors(spec({ section: 'railway', radius: 3 })).join()).toMatch(/non girano a gomito: almeno 6/);
    expect(netErrors(spec({ route: 'line', radius: 0 })).join()).toMatch(/non girano a gomito/);
    expect(netErrors(spec({ section: 'railway', radius: 8 }))).toEqual([]);
    expect(netErrors(spec({ section: 'railway', radius: 9 })).join()).toMatch(/da 0 a 8/);
  });

  it('ciò che è scritto male torna col motivo', () => {
    expect(netErrors(undefined).join()).toMatch(/un oggetto/);
    expect(netErrors(spec({ rank: 12 })).join()).toMatch(/net\.rank/);
    expect(netErrors(spec({ route: 'ovunque' })).join()).toMatch(/net\.route: uno tra wards, grid, line/);
    expect(netErrors(spec({ route: { program: '../x.xml' } })).join()).toMatch(/routes\/<nome>\.xml/);
    expect(netErrors(spec({ route: { program: 'routes/a.xml', letter: 'b' } })).join()).toMatch(/che non sia fra quelle che prepara il kernel/);
    expect(netErrors(spec({ section: 'boulevard' })).join()).toMatch(/una sezione per nome/);
    expect(netErrors(spec({ section: [{ strip: 'roadway', width: 3 }] })).join()).toMatch(/larga 3 caselle: un numero pari/);
    expect(netErrors(spec({ section: [{ strip: 'roadway', width: 14 }] })).join()).toMatch(/width/);
    expect(netErrors(spec({ section: [{ strip: 'lawn', width: 2 }] })).join()).toMatch(/strip uno tra roadway/);
    expect(netErrors(spec({ slope: 2 })).join()).toMatch(/net\.slope/);
    expect(netErrors(spec({ level: 'sky' })).join()).toMatch(/net\.level/);
    expect(netErrors(spec({ support: 'air' })).join()).toMatch(/net\.support/);
    expect(netErrors(spec({ works: { tunnel: 999 } })).join()).toMatch(/net\.works\.tunnel/);
    expect(netErrors(spec({ offset: 4 })).join()).toMatch(/una rete a terra non ne ha/);
    expect(netErrors(spec({ level: 'under', offset: 3 })).join()).toMatch(/da -8 a -2/);
    expect(netErrors(spec({ every: 0 })).join()).toMatch(/net\.every/);
    expect(netErrors(spec({ density: 'none' })).join()).toMatch(/net\.density/);
    expect(netErrors(spec({ shared: { tram: 'tramway' } })).join()).toMatch(/l'id del modulo di un'altra rete/);
    expect(netErrors(spec({ shared: { 'net.tram': 'tramway' } }), { nets: new Set(['net.rail']) }).join()).toMatch(/net\.shared\.net\.tram/);
    expect(netErrors(spec({ tiles: { roadway: 'ab' } })).join()).toMatch(/il codice di un terreno/);
    expect(netErrors(spec({ tiles: { roadway: 'z' } }), { palette: new Set(['a']) }).join()).toMatch(/net\.tiles\.roadway/);
    expect(netErrors(spec({ spots: [{ spot: 'roof', name: 'road.sign' }] })).join()).toMatch(/spot uno tra kerb/);
    expect(netErrors(spec({ spots: [{ spot: 'kerb', name: 'Road Sign' }] })).join()).toMatch(/il nome del posto/);
    expect(netErrors(spec({ supports: { every: 40 } })).join()).toMatch(/net\.supports/);
    expect(netErrors(spec({ service: { every: 5 } })).join()).toMatch(/net\.service/);
    // A section that turns on a radius reads the same from either lot.
    const lopsided = [{ strip: 'sidewalk', width: 2 }, { strip: 'track', width: 2 }];
    expect(netErrors(spec({ section: lopsided, radius: 6 })).join()).toMatch(/uguale dai due lati/);
    expect(netErrors(spec({ section: [{ strip: 'sidewalk', width: 2 }, { strip: 'roadway', width: 4 }] }))).toEqual([]);
    expect(readNet('net.x', 'x', spec({ rank: 12 }))).toBeUndefined();
    expect(readNet('strada', 'x', spec())).toBeUndefined();
  });

  it('le sezioni doppie dello studio: metà per ognuno dei due luoghi del confine', () => {
    const wide = Object.fromEntries(Object.entries(SECTIONS).map(([k, s]) => [k, sectionWidth(s)]));
    expect(wide).toMatchObject({ street: 8, tramway: 8, avenue: 12, highroad: 6, footpath: 2, railway: 4, station: 6, canal: 8, lane: 4, cartway: 2 });
    for (const [name, s] of Object.entries(SECTIONS)) (expect(symmetric(s), name).toBe(true), expect(sectionWidth(s) % 2, name).toBe(0));
    expect(stripsAcross(SECTIONS.street)).toEqual(['sidewalk', 'sidewalk', 'roadway', 'roadway', 'roadway', 'roadway', 'sidewalk', 'sidewalk']);
    expect(stripsAcross(SECTIONS.tramway).filter((s) => s === 'track')).toHaveLength(2);
    // The terrain of a strip: its own, else the kind's for that strip.
    const t = readNet('net.via', 'via', spec({ section: [{ strip: 'sidewalk', width: 1, tile: 'm' }, { strip: 'roadway', width: 2 }, { strip: 'sidewalk', width: 1 }], tiles: { roadway: 'a', sidewalk: 's' } }))!;
    expect(t.section.map((s) => s.tile)).toEqual(['m', 'a', 's']);
  });

  it('i tipi di un universo: i moduli net.<nome>, nell’ordine in cui prendono i confini; il seme non ne ha', () => {
    expect(netTypes(bundledFiles)).toEqual([]);
    const manifest = (id: string, net: unknown, kind = 'data') => JSON.stringify({ id, name: id, kind, net });
    const files: Record<string, string> = {
      'modules/net.via/manifest.json': manifest('net.via', spec({ rank: 3, route: 'grid', section: 'street' })),
      'modules/net.ferro/manifest.json': manifest('net.ferro', spec({ rank: 1, route: 'line', section: 'railway', slope: 0.125 })),
      'modules/net.anello/manifest.json': manifest('net.anello', spec({ rank: 3, route: { program: 'routes/ring.xml' }, section: 'lane' })),
      'modules/net.anello/routes/ring.xml': RING_PROGRAM,
      // Left out: a program that is missing, a kind written badly, a module that is not a data module, one that is not called net.<name>.
      'modules/net.senza/manifest.json': manifest('net.senza', spec({ route: { program: 'routes/none.xml' } })),
      'modules/net.rotta/manifest.json': manifest('net.rotta', spec({ slope: 9 })),
      'modules/net.cosa/manifest.json': manifest('net.cosa', spec(), 'entity'),
      'modules/strade/manifest.json': manifest('strade', spec()),
    };
    expect(netTypes(files).map((t) => `${t.id}:${t.rank}`)).toEqual(['net.ferro:1', 'net.anello:3', 'net.via:3']);
  });

  it('il validatore: un modulo data che si chiama net.<nome>, la forma entro i tetti (regola 2)', () => {
    const v = new Validator(undefined as never);
    const mod = (over: Record<string, unknown>) => JSON.stringify({ id: 'net.road', name: 'La strada maestra', kind: 'data', net: spec(), ...over });
    expect(v.parseManifest('modules/net.road/manifest.json', mod({})).errors).toEqual([]);
    for (const r of REFERENCE) expect(v.parseManifest(`modules/${r.id}/manifest.json`, JSON.stringify({ id: r.id, name: r.name, kind: 'data', net: r.net })).errors, r.id).toEqual([]);
    expect(v.parseManifest('modules/net.road/manifest.json', mod({ kind: 'entity', appearance: { glyph: 'x', color: '#fff' } })).errors.join()).toMatch(/net vale solo in un modulo data/);
    expect(v.parseManifest('modules/strada/manifest.json', mod({ id: 'strada' })).errors.join()).toMatch(/si chiama net\.<nome>/);
    expect(v.parseManifest('modules/net.road/manifest.json', mod({ net: spec({ slope: 3 }) })).errors.join()).toMatch(/net\.slope/);
  });
});

describe('il foglio del distretto: una maglia doppia, un confine di un foglio solo', () => {
  it('ogni confine del mondo è di un foglio solo, quello del luogo che gli dà il nome', () => {
    const owners = new Map<string, number>();
    for (let j = -2; j <= 2; j++)
      for (let i = -2; i <= 2; i++) {
        const cells = districtCells(i, j);
        expect(cells).toHaveLength(DISTRICT_MESH * DISTRICT_MESH);
        for (const c of cells) {
          if (c.kind === 'place' || c.kind === 'corner') continue;
          if (c.owned) {
            const key = `${c.kind}:${c.x},${c.y}`;
            owners.set(key, (owners.get(key) ?? 0) + 1);
            expect(districtOf(c.x, c.y)).toEqual([i, j]);
            expect(meshOf(i, j, c.kind, c.x, c.y)).toEqual([c.mx, c.my]);
          }
        }
      }
    // Every border named by a place of the wards asked, once.
    for (let y = -2 * WARD_SPACING; y < 3 * WARD_SPACING; y++) for (let x = -2 * WARD_SPACING; x < 3 * WARD_SPACING; x++) for (const kind of ['across', 'along']) expect(owners.get(`${kind}:${x},${y}`), `${kind} ${x},${y}`).toBe(1);
    expect(owners.size).toBe(2 * (5 * WARD_SPACING) ** 2);
  });

  it('un programma gira sul foglio preparato e si legge sui confini suoi; uno che non finisce non regge', () => {
    const prepare = () => districtSheet(0, 0, ROUTE_SHEET, (c) => (c.kind === 'place' ? (c.x < 2 ? 'H' : 'L') : c.kind === 'corner' ? 'n' : c.owned ? 'b' : 'o'));
    const sheet = prepare();
    const [mx, my] = meshOf(0, 0, 'across', 2, 1);
    expect(letterAt(sheet, mx, my, 0)).toBe('b');
    expect(letterAt(sheet, mx - 1, my, 0)).toBe('H');
    expect(letterAt(sheet, mx + 1, my, 0)).toBe('L');
    const got = runDistrict(0, 0, prepare, RING_PROGRAM, 7, 1);
    if ('why' in got) throw new Error(got.why);
    // The ring: the borders between the inhabited column and the land beside it, and only those of the sheet's own.
    const taken = got.cells.filter((c) => c.letter === 'R');
    expect(taken.map((c) => `${c.kind}:${c.x},${c.y}`).sort()).toEqual(['across:2,0', 'across:2,1', 'across:2,2', 'across:2,3']);
    expect(got.cells.every((c) => c.owned)).toBe(true);
    expect(routeProgramErrors(RING_PROGRAM)).toEqual([]);
    expect(routeProgramErrors(TREE_PROGRAM)).toEqual([]);
    expect(routeProgramErrors('<sequence values="ALHWbwsxonNt"><all in="b" out="L"/></sequence>').join()).toMatch(/non hanno la lettera "R"/);
    expect(routeProgramErrors('<sequence values="ALHWbwsxonNtR"><all in="b"').join()).toMatch(/non si compila|XML/);
    // A program that never ends is cut by its steps, at every seed: it does not hold.
    const endless = '<sequence values="ALHWbwsxonNtR"><markov><one in="b" out="R"/><one in="R" out="b"/></markov></sequence>';
    expect(runDistrict(0, 0, prepare, endless, 7, 1)).toMatchObject({ why: expect.stringMatching(/non finisce/) });
  });
});

/** The ground along a border as the graph reads it, from outside: the two tiles at each of its tiles. */
function groundOf(src: NetSource, b: Border): Array<{ land: number; water: number; both: boolean }> {
  const S = src.place;
  const out: Array<{ land: number; water: number; both: boolean }> = [];
  for (let t = 0; t < S; t++) {
    const [ax, ay, bx, by] = b.axis === 0 ? [b.x * S + t, b.y * S - 1, b.x * S + t, b.y * S] : [b.x * S - 1, b.y * S + t, b.x * S, b.y * S + t];
    const wa = src.kind(ax, ay) === TILE_WATER, wb = src.kind(bx, by) === TILE_WATER;
    out.push({ land: Math.round((src.level(ax, ay) + src.level(bx, by)) / 2), water: Math.max(wa ? src.level(ax, ay) : -Infinity, wb ? src.level(bx, by) : -Infinity), both: wa && wb });
  }
  return out;
}

describe.each(NET_PROOF_RELIEFS)('il mondo di prova «%s», otto semi: continuità e indipendenza dall’ordine', (relief) => {
  it.each(NET_PROOF_SEEDS)('seme %i: tre ordini lo stesso mondo, ogni casella di sede continua oltre il bordo, un corpo percorre ogni tratta', (seed) => {
    const types = referenceTypes();
    const source = proofSource(relief, seed);
    const orders = threeOrders(4, seed);
    const worlds = orders.map((order) => {
      const nets = new WorldNets({ seed, types, source });
      return { nets, seats: seatsOf(nets, order) };
    });
    // The same places whatever the order they are asked in (criterion 2).
    for (const [key, s] of worlds[0].seats) {
      const text = seatText(s);
      expect(seatText(worlds[1].seats.get(key)!) === text, `${key}, al contrario`).toBe(true);
      expect(seatText(worlds[2].seats.get(key)!) === text, `${key}, a caso`).toBe(true);
    }
    // And whether the spans are asked before the places or after.
    const first = new WorldNets({ seed, types, source });
    const spans = first.spansIn(-2, -2, 1, 1);
    expect(seatText(placeSeat(first, 0, 0))).toBe(seatText(worlds[0].seats.get('0,0')!));
    expect(worlds[0].nets.spansIn(-2, -2, 1, 1)).toEqual(spans);
    const { nets, seats } = worlds[0];
    const edges = edgeBreaks(seats);
    expect(edges.breaks).toEqual([]);
    expect(edges.held).toBeGreaterThan(200);
    // A span is whole or absent: every one made is walked from node to node, along its middle and by a body on its tiles.
    const made = spans.filter((s) => s.made);
    expect(made.length).toBeGreaterThan(3);
    expect(made.map((s) => nets.walk(s)).filter(Boolean)).toEqual([]);
    expect(unjoined(nets, seats, spans)).toEqual([]);
    // Two spans of one kind that share a border lay the same seat on it.
    expect(nets.disagreements(-3, -3, 2, 2)).toEqual([]);
    // And further out, once: the same criteria on the places of five wards a side.
    const wide = seatsOf(nets, threeOrders(9, seed)[0]);
    expect(edgeBreaks(wide).breaks).toEqual([]);
    expect(unjoined(nets, wide, nets.spansIn(-3, -3, 2, 2))).toEqual([]);
    for (const s of spans) {
      if (s.made) expect(s.why).toBeUndefined();
      else expect(Object.keys(NET_WHY)).toContain(s.why);
    }
    // The seats of the ground: within the slope of their kind, a step at most between two tiles, never under a water they cross, and each
    // work where the profile asks it of the ground.
    for (const type of types.filter((t) => t.level === 'ground')) {
      const list = seatsIn(nets, type.id, -4, -4, 4, 4).filter((s) => s.net === type.id && !s.also);
      expect(unwalked(nets, list)).toEqual([]);
      for (const seat of list) {
        const ground = groundOf(source, seat.border);
        for (let t = 0; t < nets.S; t++) {
          const lv = seat.levels[t], work = WORKS[seat.works[t]];
          if (t) expect(Math.abs(lv - seat.levels[t - 1]), `${type.id} ${borderKey(seat.border)} casella ${t}`).toBeLessThanOrEqual(1);
          for (let u = t + 1; u < nets.S; u++) if (Math.abs(seat.levels[u] - lv) > type.slope * (u - t) + 1) throw new Error(`${type.id} ${borderKey(seat.border)}: da ${t} a ${u} sale di ${Math.abs(seat.levels[u] - lv)} livelli, oltre la pendenza`);
          // Over a water a bridge: a high one (T734) two tiles over it at least, the water left under it.
          if (ground[t].both) {
            expect(['bridge', 'high']).toContain(work);
            expect(lv).toBeGreaterThanOrEqual(work === 'high' ? ground[t].water + HIGH_CLEAR : ground[t].water);
          } else {
            expect(['bridge', 'high']).not.toContain(work);
            // A shore the seat runs along: the land's level, a level over the water at least.
            const g = Number.isFinite(ground[t].water) ? Math.max(landBeside(source, seat.border, t), ground[t].water + 1) : ground[t].land;
            const e = lv - g;
            const asked = e === 0 ? 'level' : e > type.works.earth ? 'viaduct' : e < -type.works.earth ? 'tunnel' : e > 0 ? 'embankment' : 'cutting';
            // A short run of earth between two viaducts is the viaduct, between two tunnels the tunnel (T734, `WORK_MERGE`).
            const merged = asked === 'embankment' ? 'viaduct' : asked === 'cutting' ? 'tunnel' : asked;
            expect([asked, merged], `${type.id} ${borderKey(seat.border)} casella ${t}: sede ${lv}, suolo ${g}`).toContain(work);
          }
        }
      }
    }
    // What is not on the ground lies as far off it as its kind says, and asks no work of it.
    for (const seat of seatsIn(nets, 'net.sewer', -4, -4, 4, 4)) expect([...new Set(seat.works)].map((w) => WORKS[w])).toEqual(['buried']);
    for (const seat of seatsIn(nets, 'net.tubes', -4, -4, 4, 4)) expect([...new Set(seat.works)].map((w) => WORKS[w])).toEqual(['aerial']);
  });
});

/** The level of the land beside a border at one of its tiles, where one side only is water: the other side's. */
function landBeside(src: NetSource, b: Border, t: number): number {
  const S = src.place;
  const [ax, ay, bx, by] = b.axis === 0 ? [b.x * S + t, b.y * S - 1, b.x * S + t, b.y * S] : [b.x * S - 1, b.y * S + t, b.x * S, b.y * S + t];
  return src.kind(ax, ay) === TILE_WATER ? src.level(bx, by) : src.level(ax, ay);
}

describe('i nodi, le linee, le curve', () => {
  const seed = 5;
  const source = proofSource('hills', seed);
  const nets = new WorldNets({ seed, types: referenceTypes(), source });
  const spans = nets.spansIn(-3, -3, 3, 3);

  it('un nodo per contrada, all’asciutto, nella sua cella; le tratte fra contrade vicine; le linee su file e colonne tirate dal seme', () => {
    const S = nets.S;
    let nodes = 0;
    for (let j = -3; j <= 4; j++)
      for (let i = -3; i <= 4; i++) {
        const m = nets.masterNode(i, j);
        if (!m) continue;
        nodes++;
        expect(Math.floor(m[0] / WARD_SPACING)).toBe(i);
        expect(Math.floor(m[1] / WARD_SPACING)).toBe(j);
        for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) expect(source.kind(m[0] * S + dx, m[1] * S + dy)).toBe(TILE_LAND);
      }
    expect(nodes).toBeGreaterThan(40);
    // The highroad has a span from every ward to the next east and south; the railway only on its lines, one row and one column in two.
    const road = spans.filter((s) => s.net === 'net.road'), rail = spans.filter((s) => s.net === 'net.rail');
    expect(road).toHaveLength(2 * 49);
    const rows = new Set(rail.filter((s) => s.d === 0).map((s) => s.j)), cols = new Set(rail.filter((s) => s.d === 1).map((s) => s.i));
    expect(rows.size).toBeGreaterThanOrEqual(3);
    for (const r of rows) expect(rows.has(r + 1)).toBe(false);
    for (const c of cols) expect(cols.has(c + 1)).toBe(false);
    for (const s of rail) expect(s.line).toBe(`net.rail:${s.d}:${s.d === 0 ? s.j : s.i}`);
    // A span made runs from the node of its ward to the next, corner by corner, a border at a time, never out of the two nodes' rectangle.
    for (const s of spans.filter((x) => x.made)) {
      expect(s.corners![0]).toEqual(s.from);
      expect(s.corners![s.corners!.length - 1]).toEqual(s.to);
      for (let k = 1; k < s.corners!.length; k++) expect(Math.abs(s.corners![k][0] - s.corners![k - 1][0]) + Math.abs(s.corners![k][1] - s.corners![k - 1][1])).toBe(1);
      for (const [x, y] of s.corners!) (expect(x).toBeGreaterThanOrEqual(Math.min(s.from![0], s.to![0])), expect(x).toBeLessThanOrEqual(Math.max(s.from![0], s.to![0])), expect(y).toBeGreaterThanOrEqual(Math.min(s.from![1], s.to![1])), expect(y).toBeLessThanOrEqual(Math.max(s.from![1], s.to![1])));
    }
  });

  it('il raggio di curva ai nodi ferroviari: mai un gomito, la curva taglia l’angolo del luogo dentro la svolta', () => {
    const S = nets.S;
    const turns = spans.filter((s) => s.made && s.net === 'net.rail').flatMap((s) => s.turns!.map((k) => ({ s, k })));
    expect(turns.length).toBeGreaterThan(8);
    for (const { s, k } of turns) {
      const [x, y] = s.corners![k];
      const node = nets.node(x, y)!;
      expect(node.pinned, `${s.id} gira in ${x},${y}`).toBe(true);
      const [px, py] = s.corners![k - 1], [qx, qy] = s.corners![k + 1];
      const curve = node.curves.find((c) => c.net === 'net.rail' && [[px, py], [qx, qy]].every(([ox, oy]) => (oy === y ? (ox < x ? c.arms[0] === 0 : c.arms[0] === 1) : oy < y ? c.arms[1] === 2 : c.arms[1] === 3)));
      expect(curve, `${s.id} gira in ${x},${y} senza una curva`).toBeDefined();
      expect(curve!.radius).toBeGreaterThanOrEqual(6);
      // The place inside the turn, and the centre of the arc a radius into it from the corner.
      expect([curve!.cx, curve!.cy]).toEqual([curve!.arms[0] === 0 ? x - 1 : x, curve!.arms[1] === 2 ? y - 1 : y]);
      expect([Math.abs(curve!.ox - x * S), Math.abs(curve!.oy - y * S)]).toEqual([curve!.radius, curve!.radius]);
      expect(Math.floor((curve!.ox + (curve!.arms[0] === 0 ? -0.5 : 0.5)) / S)).toBe(curve!.cx);
      // The rail on the tiles: around the corner, within the radius, every tile of track lies on the arc (a tile off its line at most) and
      // none on the two borders it left; the arc is whole, from one border to the other.
      let onArc = 0;
      const R = curve!.radius;
      for (const [cx, cy] of [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]]) {
        const seat = placeSeat(nets, cx, cy);
        const g = seat.layers.ground!;
        for (let ly = 0; ly < S; ly++)
          for (let lx = 0; lx < S; lx++) {
            const i = ly * S + lx;
            if (!g.net[i] || STRIPS[g.strip[i] - 1] !== 'track') continue;
            const wx = cx * S + lx + 0.5, wy = cy * S + ly + 0.5;
            // Only the quarter the curve sweeps: between the corner's two borders and the centre.
            const U = (curve!.arms[0] === 0 ? -1 : 1) * (wx - x * S), V = (curve!.arms[1] === 2 ? -1 : 1) * (wy - y * S);
            if (U <= -2 || V <= -2 || U >= R || V >= R) continue;
            const d = Math.hypot(wx - curve!.ox, wy - curve!.oy);
            const through = node.arms.filter((a) => a.seat.net === 'net.rail' || a.seat.also === 'net.rail').length > 2;
            if (!through) expect(Math.abs(d - R), `${s.id} in ${x},${y}: un binario a ${d.toFixed(1)} caselle dal centro`).toBeLessThanOrEqual(1.5);
            if (Math.abs(d - R) <= 1.5) onArc++;
            expect(g.level[i]).toBe(node.level);
          }
      }
      // A quarter of a circle of radius 6, two tiles wide: about eighteen tiles.
      expect(onArc, `${s.id} in ${x},${y}`).toBeGreaterThanOrEqual(12);
      // The corner is reserved in the place inside the turn: there the arc lies, its rails on it.
      const inner = placeSeat(nets, curve!.cx, curve!.cy).layers.ground!;
      let inside = 0;
      for (let i = 0; i < S * S; i++) {
        if (!inner.net[i] || STRIPS[inner.strip[i] - 1] !== 'track') continue;
        const d = Math.hypot(curve!.cx * S + (i % S) + 0.5 - curve!.ox, curve!.cy * S + Math.floor(i / S) + 0.5 - curve!.oy);
        if (Math.abs(d - R) <= 1.5 && Math.abs(curve!.cx * S + (i % S) + 0.5 - x * S) < R && Math.abs(curve!.cy * S + Math.floor(i / S) + 0.5 - y * S) < R) inside++;
      }
      expect(inside, `${s.id} in ${x},${y}`).toBeGreaterThanOrEqual(10);
    }
    // No node of the railway is an elbow: two borders at a right angle and nothing else always have their curve.
    for (let y = -12; y <= 16; y++)
      for (let x = -12; x <= 16; x++) {
        const node = nets.node(x, y);
        const arms = node?.arms.filter((a) => a.seat.net === 'net.rail' || a.seat.also === 'net.rail') ?? [];
        if (arms.length === 2 && arms[0].side < 2 !== arms[1].side < 2) expect(node!.curves.some((c) => c.net === 'net.rail'), `gomito in ${x},${y}`).toBe(true);
      }
  });

  it('dove il binario gira e la strada che ne divide la sede prosegue, la strada arriva al nodo senza binario e il binario prende l’arco da solo', () => {
    const S = nets.S;
    let found = 0;
    for (let y = -8; y <= 9; y++)
      for (let x = -8; x <= 9; x++) {
        const node = nets.node(x, y);
        const rail = node?.arms.filter((a) => a.seat.net === 'net.rail') ?? [];
        const road = node?.arms.filter((a) => a.seat.level === 'ground' && (a.seat.net === 'net.road' || a.seat.also === 'net.road')) ?? [];
        const curve = node?.curves.find((c) => c.net === 'net.rail');
        if (!node || rail.length !== 2 || !curve || !rail.some((a) => a.seat.also === 'net.road') || road.length < 3) continue;
        found++;
        const R = curve.radius;
        for (const [cx, cy] of [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]]) {
          const g = placeSeat(nets, cx, cy).layers.ground!;
          for (let ly = 0; ly < S; ly++)
            for (let lx = 0; lx < S; lx++) {
              const i = ly * S + lx;
              const wx = cx * S + lx + 0.5 - x * S, wy = cy * S + ly + 0.5 - y * S;
              if (Math.abs(wx) >= R || Math.abs(wy) >= R) continue;
              // Within the radius of the node every tile of rail is on the arc: no stub of track runs on to the middle of the node.
              if (g.net[i] && STRIPS[g.strip[i] - 1] === 'track') expect(Math.abs(Math.hypot(cx * S + lx + 0.5 - curve.ox, cy * S + ly + 0.5 - curve.oy) - R), `nodo ${x},${y}`).toBeLessThanOrEqual(1.5);
              // And the square of the node is held: the road goes through it.
              if (Math.abs(wx) < 3 && Math.abs(wy) < 3) expect(g.net[i], `nodo ${x},${y}: ${lx},${ly} di ${cx},${cy}`).toBeGreaterThan(0);
            }
        }
      }
    expect(found).toBeGreaterThan(2);
    // A body walks every highroad that passes there, on the tiles.
    const wide = seatsOf(nets, threeOrders(9, seed)[0]);
    expect(unjoined(nets, wide, spans.filter((s) => s.net === 'net.road'))).toEqual([]);
  });

  it('accanto al nodo di una contrada la sezione della ferrovia è quella della stazione; un capolinea dove la tratta dopo non c’è', () => {
    // The railway alone: where the highroad shares its border the section is the one written for the two.
    const rails = new WorldNets({ seed, types: referenceTypes(['net.rail']), source });
    const made = rails.spansIn(-3, -3, 3, 3).filter((s) => s.made);
    expect(made.length).toBeGreaterThan(5);
    let stations = 0, ends = 0;
    for (const s of made) {
      const first: Border = s.corners![1][1] === s.corners![0][1] ? { x: Math.min(s.corners![0][0], s.corners![1][0]), y: s.corners![0][1], axis: 0 } : { x: s.corners![0][0], y: Math.min(s.corners![0][1], s.corners![1][1]), axis: 1 };
      const seat = rails.seatsOn(first).find((x) => x.net === 'net.rail')!;
      (expect(seat.station).toBe(true), expect(seat.section).toEqual(SECTIONS.station), expect(seat.half).toBe(3), stations++);
      const node = rails.node(s.from![0], s.from![1])!;
      expect(node.master).toBe(true);
      const before = rails.span('net.rail', s.i - (s.d === 0 ? 1 : 0), s.j - (s.d === 1 ? 1 : 0), s.d);
      expect(node.ends.includes(s.line)).toBe(!before?.made);
      if (!before?.made) ends++;
    }
    expect(stations).toBeGreaterThan(3);
    expect(ends).toBeGreaterThan(0);
  });

  it('chi viene dopo prende la quota di chi c’è già: un incrocio a livello, un confine condiviso con la sezione scritta per i due', () => {
    const S = nets.S;
    let crossings = 0, shared = 0;
    for (let y = -12; y <= 16; y++)
      for (let x = -12; x <= 16; x++) {
        const node = nets.node(x, y);
        if (!node) continue;
        const ground = node.arms.filter((a) => a.seat.level === 'ground');
        // Every seat that reaches a node on the ground itself arrives within a step of its level (one that passes over it or under it does not).
        for (const a of ground) {
          const t = a.side === 1 || a.side === 3 ? 0 : S - 1;
          if (WORKS[a.seat.works[t]] === 'viaduct' || WORKS[a.seat.works[t]] === 'tunnel') continue;
          expect(Math.abs(a.seat.levels[t] - node.level!), `nodo ${x},${y}`).toBeLessThanOrEqual(STEP);
        }
        const kinds = new Set(ground.flatMap((a) => [a.seat.net, ...(a.seat.also ? [a.seat.also] : [])]));
        if (kinds.has('net.rail') && (kinds.has('net.road') || kinds.has('net.street'))) crossings++;
        for (const a of ground) {
          if (a.seat.net !== 'net.rail' || a.seat.also !== 'net.road') continue;
          shared++;
          // The railway took the border first; the highroad shares it with the section it wrote for the two, on the railway's profile.
          expect(a.seat.section).toEqual(SECTIONS.tramway);
          expect(a.seat.half).toBe(4);
        }
      }
    expect(crossings).toBeGreaterThan(3);
    expect(shared).toBeGreaterThan(0);
    // One seat a level on a border: the street never lies where the railway or the highroad lies.
    for (let y = -8; y <= 8; y++)
      for (let x = -8; x <= 8; x++)
        for (const axis of [0, 1] as const) {
          const seats = nets.seatsOn({ x, y, axis });
          for (const level of ['above', 'ground', 'under', 'deep'] as const) expect(seats.filter((s) => s.level === level).length).toBeLessThanOrEqual(1);
        }
  });

  it('la griglia di un distretto: ogni confine dove dice «every», uno su due dove dice «sparse», nessuno fuori', () => {
    const grid = new WorldNets({ seed, types: referenceTypes(['net.street']), source });
    let every = 0, sparse = 0, none = 0;
    for (let y = -10; y <= 10; y++)
      for (let x = -10; x <= 10; x++)
        for (const axis of [0, 1] as const) {
          const b: Border = { x, y, axis };
          const said = [source.district!(x, y), axis === 0 ? source.district!(x, y - 1) : source.district!(x - 1, y)];
          const seat = grid.seatsOn(b)[0];
          if (!said.includes('every') && !said.includes('sparse')) (expect(seat, borderKey(b)).toBeUndefined(), none++);
          else if (seat) said.includes('every') ? every++ : sparse++;
        }
    expect(none).toBeGreaterThan(100);
    expect(every).toBeGreaterThan(40);
    expect(sparse).toBeGreaterThan(10);
    // One border in two: where only «sparse» is said, the lines taken are every other one.
    const lines = new Set<number>();
    for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) if (source.district!(x, y) === 'sparse' && source.district!(x, y - 1) === 'sparse' && grid.seatsOn({ x, y, axis: 0 }).length) lines.add(((y % 2) + 2) % 2);
    expect(lines.size).toBeLessThanOrEqual(1);
    // What the grid wanted and did not lay is said, with its reason; a tract alone is not laid.
    for (const r of grid.refusedIn(-10, -10, 10, 10)) expect(Object.keys(NET_WHY)).toContain(r.why);
  });

  it('il tracciato a programma: l’anello attorno all’abitato e l’albero dei tubi, solo sui confini che il programma prende', () => {
    const ring = new WorldNets({ seed, types: referenceTypes(['net.ring']), source });
    let taken = 0;
    for (let y = -10; y <= 10; y++)
      for (let x = -10; x <= 10; x++)
        for (const axis of [0, 1] as const) {
          const seat = ring.seatsOn({ x, y, axis })[0];
          if (!seat) continue;
          taken++;
          // The ring lies between an inhabited place and one that is not.
          const a = source.district!(x, y), b = axis === 0 ? source.district!(x, y - 1) : source.district!(x - 1, y);
          expect(!!a !== !!b, borderKey({ x, y, axis })).toBe(true);
        }
    expect(taken).toBeGreaterThan(10);
    // The tubes over the ground: a tree from the nodes, twelve borders a district at most, on its own level.
    const tubes = new WorldNets({ seed, types: referenceTypes(['net.tubes']), source });
    const perSheet = new Map<string, number>();
    for (let y = -8; y < 8; y++)
      for (let x = -8; x < 8; x++)
        for (const axis of [0, 1] as const) {
          const seat = tubes.seatsOn({ x, y, axis })[0];
          if (!seat) continue;
          expect(seat.level).toBe('above');
          const key = districtOf(x, y).join();
          perSheet.set(key, (perSheet.get(key) ?? 0) + 1);
        }
    expect(perSheet.size).toBeGreaterThan(4);
    for (const n of perSheet.values()) expect(n).toBeLessThanOrEqual(12);
    const seat = placeSeat(tubes, 0, 0);
    expect(seat.layers.ground).toBeUndefined();
  });
});

describe('la prova di un tipo di rete (regola 2)', () => {
  it('i tipi di riferimento reggono: posano, e ogni sede si cammina', () => {
    for (const r of REFERENCE) {
      const p = proveNet(r.id, r.name, r.net, { xml: r.xml, seeds: [1, 2, 3] });
      expect(p.errors, `${r.id}: ${netMeasureText(p.measure)}`).toEqual([]);
      expect(p.measure.worlds).toBe(6);
      expect(p.measure.borders).toBeGreaterThan(20);
      expect(p.type?.id).toBe(r.id);
    }
  });

  it('torna col motivo e con le misure: la forma, il programma, ciò che non posa niente', () => {
    expect(proveNet('net.x', 'x', { rank: 1 }).errors.join()).toMatch(/net\.section/);
    expect(proveNet('strada', 'x', spec()).errors.join()).toMatch(/si chiama net\.<nome>/);
    expect(proveNet('net.x', 'x', spec({ route: { program: 'routes/a.xml' } })).errors.join()).toMatch(/il programma del tracciato: manca/);
    // A program that takes no border lays nothing.
    const idle = proveNet('net.x', 'x', spec({ route: { program: 'routes/a.xml' } }), { xml: '<sequence values="ALHWbwsxonNtR"><all in="RR" out="RR"/></sequence>', seeds: [1], reliefs: ['hills'] });
    expect(idle.errors.join()).toMatch(/non posa una sede in nessuno/);
    // A program that never ends does not hold on any sheet.
    const endless = proveNet('net.x', 'x', spec({ route: { program: 'routes/a.xml' } }), { xml: '<sequence values="ALHWbwsxonNtR"><markov><one in="b" out="R"/><one in="R" out="b"/></markov></sequence>', seeds: [1], reliefs: ['hills'] });
    expect(endless.errors.join()).toMatch(/non regge su 25 fogli di distretto su 25/);
    // A canal between the nodes of two wards: level at the surface of the water it meets (T707, its intake), and no bridge: refused nearly
    // everywhere (no water on its way, or its stretch not level), and the measure says why.
    const canal = proveNet('net.canale', 'canale', spec({ section: 'canal', slope: 0, works: { bridge: 0 } }), { seeds: [1, 2] });
    expect(canal.measure.spans).toBeGreaterThan(50);
    expect((canal.measure.refused.dry ?? 0) + (canal.measure.refused.slope ?? 0)).toBeGreaterThan(canal.measure.made);
    expect(canal.measure.refused.dry).toBeGreaterThan(0);
    // What runs on the field is only read here: who traces it comes with its own task.
    const river = proveNet('net.fiume', 'fiume', { support: 'field', rank: 0, section: 'canal', slope: 0.5 });
    expect(river.errors).toEqual([]);
    expect(river.type).toMatchObject({ support: 'field' });
    expect(river.measure.worlds).toBe(0);
  });
});

describe('l’appoggio: i confini e il campo, letti allo stesso modo', () => {
  // A made-up land that slopes to the sea in the east, with a valley along one row: a river runs down it and crosses the borders of the places.
  const premises = { ...HYDRO_TEMPERATE, plainLakes: 0, jitter: 0 };
  const frame = sheetFrame(0, 0, 0, 18, premises.cell);
  const samples = madeUp(frame, 0, (gx, gy) => ({ elev: gx > 40 ? 0 : Math.round(8 - gx / 6 + Math.min(6, Math.abs(gy - 4))), sea: gx > 40, rain: 1 }));
  const sheet = routeSheet({ samples, seed: 3, premises });

  it('l’idrografia è una rete del campo: i suoi fronti sono gli stessi dai due luoghi di un lato', () => {
    expect(sheet.rivers.length).toBeGreaterThan(0);
    let fronts = 0, strands = 0;
    for (let cy = -6; cy <= 6; cy++)
      for (let cx = -12; cx <= 12; cx++) {
        const here = waterPart(sheet, cx, cy)!;
        strands += here.strands.length;
        for (const f of here.fronts) {
          fronts++;
          expect(f.net).toBe(WATER_NET);
          expect(f.along).toBe(false);
          const [nx, ny] = f.side === 0 ? [cx - 1, cy] : f.side === 1 ? [cx + 1, cy] : f.side === 2 ? [cx, cy - 1] : [cx, cy + 1];
          const there = waterPart(sheet, nx, ny)!;
          expect(there.fronts.some((o) => o.side === (f.side ^ 1) && o.at === f.at && o.width === f.width && o.level === f.level), `${cx},${cy} lato ${f.side}`).toBe(true);
        }
      }
    expect(fronts).toBeGreaterThan(10);
    expect(strands).toBeGreaterThan(5);
    expect(waterPart(sheet, 400, 0)).toBeUndefined();
  });

  it('un luogo posa un corso del campo dai suoi fronti: sul bordo solo lì, e la casella di fronte è dello stesso corso', () => {
    const flat: NetSource = { place: 18, seaLevel: 0, level: () => 3, kind: () => TILE_LAND };
    const nets = new WorldNets({ seed: 3, types: [], source: flat });
    let checked = 0;
    for (let cy = -6; cy <= 6; cy++)
      for (let cx = -12; cx <= 11; cx++) {
        const a = placeSeat(nets, cx, cy, [waterPart(sheet, cx, cy)!]), b = placeSeat(nets, cx + 1, cy, [waterPart(sheet, cx + 1, cy)!]);
        const ga = a.layers.ground, gb = b.layers.ground;
        for (let t = 0; t < 18; t++) {
          const i = t * 18 + 17, j = t * 18;
          const wa = !!ga?.net[i], wb = !!gb?.net[j];
          expect(wa, `${cx},${cy} riga ${t}`).toBe(wb);
          if (wa) (expect(ga!.level[i]).toBe(gb!.level[j]), expect(STRIPS[ga!.strip[i] - 1]).toBe('channel'), checked++);
          // On the border a course lies only in its fronts.
          expect(wa).toBe(a.fronts.some((f) => f.side === 1 && t >= f.at && t < f.at + f.width));
        }
      }
    expect(checked).toBeGreaterThan(3);
  });

  it('una sede sul confine passa un fronte d’acqua su un ponte, lì e solo lì; una rete del campo non ha sedi nel grafo', () => {
    const flat: NetSource = { place: 18, seaLevel: 0, level: () => 9, kind: () => TILE_LAND, district: () => 'every' };
    const street = referenceTypes(['net.street']);
    const river = readNet('net.fiume', 'il fiume', { support: 'field', rank: 0, section: 'canal', slope: 0.5 })!;
    const nets = new WorldNets({ seed: 3, types: [...street, river], source: flat, crossings: (b) => waterCrossings(sheet, b) });
    const dry = new WorldNets({ seed: 3, types: street, source: flat });
    let bridged = 0;
    for (let y = -5; y <= 5; y++)
      for (let x = -10; x <= 10; x++)
        for (const axis of [0, 1] as const) {
          const b: Border = { x, y, axis };
          const crossings = waterCrossings(sheet, b);
          const seats = nets.seatsOn(b);
          expect(seats.every((s) => s.net === 'net.street')).toBe(true);
          const seat = seats[0];
          if (!seat) continue;
          for (let t = 0; t < 18; t++) {
            const front = crossings.find((c) => t >= c.at && t < c.at + c.width);
            expect(WORKS[seat.works[t]] === 'bridge', `${borderKey(b)} casella ${t}`).toBe(!!front);
            if (front) (expect(seat.levels[t]).toBeGreaterThanOrEqual(front.level), bridged++);
          }
          if (!crossings.length) expect(Array.from(seat.levels)).toEqual(Array.from(dry.seatsOn(b)[0].levels));
        }
    expect(bridged).toBeGreaterThan(5);
    // The side of a place that a front crosses: the same crossings from the border, whoever asks.
    const side = sideBorder(2, 4, 0);
    expect(waterCrossings(sheet, side)).toEqual(waterCrossings(sheet, { x: 2, y: 4, axis: 1 }));
  });

  it('il posto di una sede in un luogo: le fasce lungo i lati, il quadrato del nodo, niente sul resto', () => {
    const flat: NetSource = { place: 18, seaLevel: 0, level: () => 5, kind: () => TILE_LAND, district: () => 'every' };
    const nets = new WorldNets({ seed: 1, types: referenceTypes(['net.street']), source: flat });
    const seat = placeSeat(nets, 0, 0);
    const g = seat.layers.ground!;
    // A street on all four sides: four tiles of it in the place on each, ten by ten left inside (the study's § 6.1).
    let free = 0;
    for (let y = 0; y < 18; y++)
      for (let x = 0; x < 18; x++) {
        const i = y * 18 + x, inside = x >= 4 && x < 14 && y >= 4 && y < 14;
        expect(!!g.net[i], `${x},${y}`).toBe(!inside);
        if (inside) (expect(g.level[i]).toBe(NO_SEAT), free++);
        else expect(g.level[i]).toBe(5);
      }
    expect(free).toBe(100);
    expect(seat.held).toBe(18 * 18 - 100);
    // Along a side: two tiles of roadway on the border, two of sidewalk toward the lots; in the node the roadway crosses, the sidewalk in the corner.
    expect([0, 1, 2, 3].map((x) => STRIPS[g.strip[9 * 18 + x] - 1])).toEqual(['roadway', 'roadway', 'sidewalk', 'sidewalk']);
    expect(STRIPS[g.strip[0] - 1]).toBe('roadway');
    expect(STRIPS[g.strip[3 * 18 + 3] - 1]).toBe('sidewalk');
    expect(g.node[0]).toBe(1);
    expect(g.node[9 * 18]).toBe(0);
    expect(seat.fronts).toHaveLength(4);
    expect(seat.fronts.every((f) => f.along && f.at === 0 && f.width === 18 && f.depth === 4 && f.level === 5)).toBe(true);
    expect(seat.nodes.every((n) => n && n.half === 4 && n.level === 5 && n.pinned)).toBe(true);
    // The two places of a side sign the same text for it.
    const east = placeSeat(nets, 1, 0);
    expect(seat.sign[1]).toBe(east.sign[0]);
    expect(seat.sign[1]).toContain('net.street;');
    expect(seat.sign[1]).toContain('sidewalk:2,roadway:4,sidewalk:2');
    // And the node of the corner they share, whoever of the two writes it.
    expect(seat.corners[1]).toBe(east.corners[0]);
    expect(seat.corners[3]).toBe(east.corners[2]);
  });
});
