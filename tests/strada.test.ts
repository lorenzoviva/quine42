// T835, ADR-0456: what stands along the streets of a universe, pure. The list says it (`world/props.json`, with the spots of the streets), the kerb holds it (as long as it is, a body and a half
// behind it), the corners of a crossing share the works (the post, the signals, the names), the posts say what is where and how far; the reserve asks names for streets and lines; the
// Sculptor is told what a signal and a signpost must do, and sent back when they do not; the seed's programs are as their generator writes them.
import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { propsAsk, propsOfAnswer, propsProblems, PROPS_FIELD_SCHEMA } from '../src/kernel/agents/props';
import { drawNames, COMMONS_LINES, COMMONS_ROADS, LIBRARY_NAMES_TASK, namesWanted } from '../src/kernel/agents/cartography';
import { checkProgram, describe as asksSculptor } from '../src/kernel/agents/sculptor';
import { propRequest } from '../src/kernel/modeldirector';
import { libraryDeficits, WAYS_TARGET, type LibraryState } from '../src/kernel/library';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { Kernel } from '../src/kernel/kernel';
import { cornerWork, DEFAULT_SPOTS, seatSpots, shownWords, SPOT_FREE, standTiles } from '../src/kernel/netspots';
import { memoryStore } from '../src/kernel/repo';
import { instanceSeed } from '../src/kernel/rng';
import { bareName, boardFor, boardsOf, pacesTo, SIGN_LINES, SIGN_REACH, signLines, signText, waysKnown, type Landmark } from '../src/kernel/signposts';
import { crossingArms, drawThing, endQuadrant, footBox, guessedFoot, kerbHolds, kerbPoint, kerbRow, KERB_DEPTH, KERB_EDGE, roadEnds, STREET_STAND_INS, streetStandIn, tilesTaken, waysideTile } from '../src/kernel/streetthings';
import { plainProp, PROP_SPOTS, propForSpot, propsFor, PROPS_LIMITS, SEED_PROPS, SPOT_ACTS, worldPropsErrors, type WorldProp } from '../src/kernel/worldprops';
import { STRIPS, type NodeArm, type StripKind } from '../src/kernel/worldnet';
import { classOf } from '../src/mj/classes';
import { compileMjx } from '../src/mj/model';
import { act, runMjx } from '../src/mj/run';
import { streetFiles } from '../tools/generici/strada';
import FIVE from '../lab/banco/strada/neapolis-cinque.json';

const five = FIVE.props as unknown as WorldProp[];
const thing = (key: string, tiles: [number, number, number], more: Partial<WorldProp> = {}): WorldProp => ({ key, name: key, description: 'Una cosa della strada.', look: 'a thing', class: 'furniture', places: ['street'], tiles, ...more });
const dir = (d: string) => ({ north: 'nord', south: 'sud', east: 'est', west: 'ovest', 'north-east': 'nord-est', 'north-west': 'nord-ovest', 'south-east': 'sud-est', 'south-west': 'sud-ovest' })[d] ?? d;

describe('le cose della strada nell’elenco dell’universo', () => {
  it('i cinque arredi dell’autore reggono con quelli da cui parte una città, e nessun tema del seme li ha: sono solo di Neapolis', () => {
    expect(five.map((p) => p.name)).toEqual(['semaforo', 'cartello stradale', 'colonnina dei pompieri', 'colonnina del parcheggio', 'cartellone pubblicitario']);
    expect(worldPropsErrors(five)).toEqual([]);
    for (const list of Object.values(SEED_PROPS)) for (const p of list) (expect(five.map((x) => x.key)).not.toContain(p.key), expect(p.spot, p.key).toBeUndefined());
  });

  it('ciò che è fatto per un posto: uno solo per posto, in una casella, solo in strada, fuori dal conto dei venti e mai fra gli arredi', () => {
    const base = SEED_PROPS.moderno;
    const signal = five[0], sign = thing('street-name', [1, 0.5, 2.5], { spot: 'road.sign' });
    const full = [...base, ...Array.from({ length: PROPS_LIMITS.most - base.length }, (_, i) => thing(`thing-${i}`, [1, 0.5, 1]))];
    expect(worldPropsErrors([...full, signal, sign], ['street', 'yard'])).toEqual([]);
    expect(worldPropsErrors([...full, thing('one-more', [1, 1, 1])]).join()).toMatch(/al più 20/);
    expect(worldPropsErrors([signal, { ...signal, key: 'other-light' }]).join()).toMatch(/una cosa sola/);
    expect(worldPropsErrors([{ ...signal, tiles: [2, 1, 3] }]).join()).toMatch(/in una casella/);
    expect(worldPropsErrors([{ ...signal, places: ['street', 'yard'] }]).join()).toMatch(/solo in "street"/);
    expect(worldPropsErrors([{ ...signal, spot: 'road.lamp' }]).join()).toMatch(/spot/);
    // Only the sign over a mouth is as tall as five tiles.
    expect(worldPropsErrors([{ ...signal, key: 'mouth', spot: 'metro.sign', tiles: [1, 1, 5] }])).toEqual([]);
    expect(worldPropsErrors([{ ...signal, tiles: [1, 1, 4] }]).length).toBe(1);
    expect(propsFor([...base, signal], ['street']).some((p) => p.spot)).toBe(false);
    expect(propForSpot([...base, signal], 'road.signal')).toBe(signal);
    expect(plainProp(signal)).toMatchObject({ spot: 'road.signal' });
    expect(plainProp(base[0])).not.toHaveProperty('spot');
  });

  it('l’Artista è chiesto dei lavori della strada, e ciò che risponde si legge; dove il mondo non ha strade no', () => {
    const ask = propsAsk(['street', 'yard'], SEED_PROPS.moderno);
    for (const s of PROP_SPOTS) expect(ask).toContain(`"${s}"`);
    expect(propsAsk(['yard'], SEED_PROPS.moderno)).not.toContain('road.signal');
    expect((PROPS_FIELD_SCHEMA as { items: { properties: Record<string, { enum?: string[] }> } }).items.properties.spot.enum).toEqual([...PROP_SPOTS]);
    const said = propsOfAnswer([{ ...five[0], tiles: undefined, width: 1, depth: 1, height: 3 }, { ...five[2], tiles: undefined, width: 0.5, depth: 0.5, height: 1, spot: 'none' }]) as WorldProp[];
    expect(said[0].spot).toBe('road.signal');
    expect(said[1]).not.toHaveProperty('spot');
    expect(propsProblems(said, [], [])).toEqual([]);
  });

  it('allo Scultore si dice che cosa deve fare: le azioni del segnale, il cordolo; un programma senza torna col motivo', () => {
    const req = propRequest('prop-neapolis-traffic-light', five[0]);
    expect(Object.keys(req.acts!)).toEqual(['go-x', 'wait-x', 'go-y', 'wait-y']);
    expect(propRequest('x', five[2]).acts).toBeUndefined();
    const text = asksSculptor(req, { ...classOf('monument')!, tiles: [1, 1, 3] });
    for (const a of Object.keys(req.acts!)) expect(text).toContain(`"${a}"`);
    const cls = { ...classOf('monument')!, tiles: [1, 1, 3] as [number, number, number] };
    const xml = bundledFiles['models/street-signal.xml'].replace('size="20 20 66"', 'size="20 20 60"').replace('10 10 64', '10 10 58');
    const acts = Object.keys(SPOT_ACTS['road.signal']!);
    // The seed's own, in its box: every action there, no two the same.
    const own = { ...cls, tiles: [1, 1, 3.3] as [number, number, number] };
    expect(checkProgram(bundledFiles['models/street-signal.xml'], own, undefined, {}, { acts }).error).toBeUndefined();
    const lost = checkProgram(xml.replace(/<action name="wait-y"[\s\S]*?<\/action>\n/, ''), own, undefined, {}, { acts });
    expect(lost.error).toMatch(/manca <action name="wait-y">/);
    const same = checkProgram(bundledFiles['models/street-signal.xml'].replace(/(<action name="go-y"[^>]*>)[\s\S]*?(<\/action>)/, '$1<all><rule in="G" out="Z"/><rule in="r" out="X"/></all>$2'), own, undefined, {}, { acts });
    expect(same.error).toMatch(/lasciano lo stesso modello/);
    // Too deep for a kerb.
    const box = '<sequence values="BC" size="20 20 20"><color symbol="C" value="777777"/><box at="9.5 9.5 0" size="20 20 20" color="C"/></sequence>';
    expect(checkProgram(box, { ...cls, tiles: [1, 1, 1] }, undefined, {}, { kerb: true }).error).toMatch(/cordolo|riempie/);
  });
});

describe('sul cordolo', () => {
  const S = 18;
  /** A street along the north side: roadway 0-1, sidewalk 2-3. */
  const ground = () => {
    const held = new Set<number>(), strips = new Uint8Array(S * S), nodes = new Uint8Array(S * S), net = new Uint8Array(S * S);
    for (let c = 0; c < S; c++) for (let r = 0; r < 4; r++) (held.add(r * S + c), (strips[r * S + c] = STRIPS.indexOf((r < 2 ? 'roadway' : 'sidewalk') as StripKind) + 1), (net[r * S + c] = 1));
    return { held, closed: new Set<number>(), strips, nodes, net, nets: ['net.street'], bridges: [] as number[] };
  };

  it('una cosa lunga tre caselle le prende tutte sul bordo, o non ci sta: mai una porta, mai una casella presa', () => {
    const at = standTiles({ size: S, ground: ground(), doors: [] });
    expect([...at.keys()].every((i) => Math.floor(i / S) === 2)).toBe(true);
    expect(kerbRow(S, at, 2 * S + 8, 3, new Set())).toEqual([2 * S + 7, 2 * S + 8, 2 * S + 9]);
    expect(kerbRow(S, at, 2 * S + 8, 2, new Set())).toHaveLength(2);
    // At the end of the row, or beside what stands there, it goes the other way.
    expect(kerbRow(S, at, 2 * S, 3, new Set())).toEqual([2 * S, 2 * S + 1, 2 * S + 2]);
    expect(kerbRow(S, at, 2 * S + 8, 3, new Set([2 * S + 9]))).toEqual([2 * S + 6, 2 * S + 7, 2 * S + 8]);
    expect(kerbRow(S, at, 2 * S + 8, 3, new Set([2 * S + 9, 2 * S + 6]))).toBeUndefined();
    // A door two tiles from the sidewalk: nothing on the seat before it.
    const door = standTiles({ size: S, ground: ground(), doors: [5 * S + 9] });
    for (const c of [8, 9, 10]) expect(door.has(2 * S + c)).toBe(false);
    expect(kerbRow(S, door, 2 * S + 7, 3, new Set())).toEqual([2 * S + 5, 2 * S + 6, 2 * S + 7]);
    expect([0.5, 1, 1.5, 2, 3].map(tilesTaken)).toEqual([1, 1, 2, 2, 3]);
  });

  it('una curva fa una scala di caselle, e ogni gradino è un angolo: il cartello è uno solo, non uno a gradino', () => {
    const g = ground();
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) (g.held.add(r * S + c), (g.net[r * S + c] = 1), (g.nodes[r * S + c] = 1), (g.strips[r * S + c] = STRIPS.indexOf((c + r < 6 ? 'roadway' : 'sidewalk') as StripKind) + 1));
    const steps = [...standTiles({ size: S, ground: g, doors: [] })].filter(([, t]) => t.place === 'corner');
    expect(steps.length).toBeGreaterThan(2);
    const spots = seatSpots({ size: S, cx: 0, cy: 0, seed: 1, ground: g, rules: () => DEFAULT_SPOTS, doors: [] }).filter((s) => s.place === 'corner');
    expect(spots).toHaveLength(1);
    expect(steps.map(([i]) => i)).toContain(spots[0].tile);
  });

  it('di spalle alla carreggiata, appoggiata al cordolo: un corpo e mezzo libero dietro ogni cosa del seme', () => {
    for (const id of STREET_STAND_INS) {
      const m = compileMjx(bundledFiles[`models/${id}.xml`]), r = runMjx(m, instanceSeed(1));
      const { X, Y, cells, alphabet } = r.grid;
      const foot = new Uint8Array(X * Y);
      for (let i = 0; i < cells.length; i++) if (cells[i] && m.program.palette[alphabet[cells[i]]]?.color && !m.program.palette[alphabet[cells[i]]]?.hidden && Math.floor(i / (X * Y)) < 30) foot[i % (X * Y)] = 1;
      const box = footBox(foot, X, Y, 20)!;
      expect(kerbHolds(box), id).toBe(true);
      const p = kerbPoint(S, [2 * S + 8], { dx: 0, dy: -1 }, box);
      // Its front toward who walks; from its inner edge to the wall at least a body and a half, its outer edge on its tile.
      expect(p.yaw).toBe(0);
      expect(4 - (p.y + box.y1), id).toBeGreaterThanOrEqual(SPOT_FREE - 1e-6);
      expect(p.y + box.y0, id).toBeGreaterThanOrEqual(2 + KERB_EDGE - 1e-3);
    }
    expect(kerbHolds({ x0: -0.5, x1: 0.5, y0: -0.5, y1: 0.5 })).toBe(false);
    expect(guessedFoot([3, 1, 1])).toMatchObject({ x0: -1.5, x1: 1.5, y1: KERB_DEPTH / 2 });
    // A hoarding looks at the road; two tiles stand on the middle of the two.
    const p = kerbPoint(S, [2 * S + 8, 2 * S + 9], { dx: 0, dy: -1 }, guessedFoot([2, 0.5, 3]), true);
    expect(p).toMatchObject({ x: 9, yaw: Math.PI });
    expect(footBox(new Uint8Array(4), 2, 2, 20)).toBeUndefined();
  });

  it('ciò che sta al posto di un modello che manca si sceglie dalla misura, mai dal nome', () => {
    expect(five.map(streetStandIn)).toEqual(['street-signal', 'street-post', 'street-post', 'street-post', 'street-board']);
    expect(streetStandIn(thing('a', [3, 1, 1]))).toBe('street-bench');
    expect(streetStandIn(thing('a', [1.5, 0.5, 1]))).toBe('street-rail');
    expect(streetStandIn(thing('a', [0.5, 0.5, 3], { light: true }))).toBe('street-lamp');
    expect(streetStandIn(thing('a', [1.5, 1.5, 3], { class: 'tree' }))).toBe('tree');
    for (const list of Object.values(SEED_PROPS)) for (const p of list) expect(bundledFiles[`models/${streetStandIn(p)}.xml`], p.key).toBeDefined();
  });

  it('il sorteggio: per peso, mai ciò che non ci sta, e una strada non è una fila dello stesso cestino', () => {
    const list = [thing('bin', [0.5, 0.5, 1], { weight: 5 }), thing('bench', [3, 1, 1], { weight: 5 }), thing('post', [0.5, 0.5, 1.5])];
    const seen = new Map<string, number>();
    for (let x = 0; x < 400; x++) {
      const t = drawThing(list, 7, x, 3, new Map(), () => true)!;
      seen.set(t.key, (seen.get(t.key) ?? 0) + 1);
    }
    expect(seen.get('bin')!).toBeGreaterThan(120);
    expect(seen.get('post')!).toBeLessThan(80);
    for (let x = 0; x < 50; x++) expect(drawThing(list, 7, x, 3, new Map(), (t) => t.tiles[0] <= 1)!.key).not.toBe('bench');
    let again = 0;
    for (let x = 0; x < 400; x++) if (drawThing(list, 7, x, 3, new Map([['bin', 4]]), () => true)!.key === 'bin') again++;
    expect(again).toBeLessThan(60);
    expect(drawThing(list, 7, 1, 1, new Map(), () => false)).toBeUndefined();
  });
});

describe('gli angoli di un incrocio', () => {
  const four = { walk: [true, true, true, true], drive: [true, true, true, true] };

  it('un palo, due segnali di fronte dove il mondo li ha, i nomi delle vie: la stessa risposta per i quattro luoghi', () => {
    for (let x = -6; x < 6; x++) {
      const works = [0, 1, 2, 3].map((q) => cornerWork(7, x, 2, q, four, 1));
      expect([...works].sort()).toEqual(['road.sign', 'road.signal', 'road.signal', 'road.signpost']);
      // The two signals across from each other: a street sees one on either hand.
      const signals = works.flatMap((w, q) => (w === 'road.signal' ? [q] : []));
      expect(signals[0] ^ signals[1]).toBe(3);
      expect([0, 1, 2, 3].map((q) => cornerWork(7, x, 2, q, four, 0)).filter((w) => w === 'road.sign')).toHaveLength(3);
    }
    // The share of the crossings that have signals follows the weight.
    let some = 0;
    for (let x = 0; x < 400; x++) if ([0, 1, 2, 3].some((q) => cornerWork(7, x, 9, q, four, 0.4) === 'road.signal')) some++;
    expect(some).toBeGreaterThan(120);
    expect(some).toBeLessThan(200);
  });

  it('tre strade: un palo e un segnale; una curva ha i nomi; dove le ruote non si incrociano niente segnali', () => {
    const tee = { walk: [true, true, false, true], drive: [true, true, false, true] };
    const works = [0, 1, 2, 3].map((q) => cornerWork(7, 3, 3, q, tee, 1));
    expect(works.filter(Boolean).sort()).toEqual(['road.signal', 'road.signpost']);
    expect(works[0]).toBeUndefined();
    const turn = { walk: [true, false, false, true], drive: [true, false, false, true] };
    expect([0, 1, 2, 3].map((q) => cornerWork(7, 3, 3, q, turn, 1))).toEqual([undefined, undefined, 'road.sign', undefined]);
    expect([0, 1, 2, 3].map((q) => cornerWork(7, 3, 3, q, { ...four, drive: [true, true, false, false] }, 1))).not.toContain('road.signal');
  });

  it('le strade di un nodo: i binari da soli e ciò che sta sotto non sono una via; dove una finisce, il palo è di uno dei due luoghi accanto', () => {
    const arm = (side: number, section: StripKind[], level = 'ground') => ({ side, seat: { level, section: section.map((strip) => ({ strip, width: 1 })) } }) as unknown as NodeArm;
    const arms = crossingArms([arm(0, ['verge', 'track', 'verge']), arm(1, ['sidewalk', 'roadway', 'sidewalk']), arm(2, ['path']), arm(3, ['path'], 'under')]);
    expect(arms).toEqual({ walk: [false, true, true, false], drive: [false, true, false, false] });
    const end = crossingArms([arm(3, ['roadway'])]);
    expect(roadEnds(end)).toBe(true);
    expect([2, 3]).toContain(endQuadrant(7, 1, 1, end));
    expect(roadEnds(arms)).toBe(false);
    expect(crossingArms(undefined).walk).not.toContain(true);
  });

  it('un palo senza incrocio: accanto alle vie, mai dove chiude il passo', () => {
    const S = 10;
    const way = (i: number) => i % S === 5 || Math.floor(i / S) === 4;
    const tile = waysideTile(S, (i) => i >= 0 && i < S * S, way, [5, 5])!;
    expect(way(tile)).toBe(false);
    expect(Math.hypot((tile % S) - 5, Math.floor(tile / S) - 4)).toBeLessThan(2.3);
    // Only a corridor one tile wide: nowhere.
    expect(waysideTile(S, (i) => i % S === 5, () => false, [5, 5])).toBeUndefined();
  });
});

describe('ciò che un palo dice', () => {
  const at = (kind: Landmark['kind'], name: string, x: number, y: number, more: Partial<Landmark> = {}): Landmark => ({ kind, name, x, y, r: 9, ...more });

  it('la direzione, la distanza, la tavola della strada che ci va', () => {
    const marks = [at('mouth', 'Metropolitana', 100, 0, { net: 'net.metro' }), at('precinct', 'L’Ippodromo', -240, -260), at('region', 'Mulinella', 0, 80)];
    const lines = signLines(0, 0, marks);
    expect(signText(lines, ['Via dei Cordai', 'Corso Garibaldi'])).toBe('Via dei Cordai · Corso Garibaldi\n↓ Mulinella, 80 passi\n→ Metropolitana, 110 passi\n↖ L’Ippodromo, 350 passi');
    expect(boardsOf(lines)).toEqual(['east', 'north', 'south']);
    expect(pacesTo(30, 40)).toBe(50);
    expect(pacesTo(400, 0)).toBe(400);
    // Of the streets there are the one that goes that way most; none that does, across the fields.
    expect(boardFor(-10, -9, [false, true, true, false])).toBe('north');
    expect(boardFor(-10, -1, [false, true, false, true])).toBe('west');
    expect(waysKnown(0, 0, marks, dir)).toBe('Metropolitana: est, 110; L’Ippodromo: nord-ovest, 350 (passi)');
  });

  it('un incrocio senza niente di notevole non dice niente; ciò che è lontano, o dove si è già, non si scrive; un nome una volta sola', () => {
    expect(signLines(0, 0, [])).toEqual([]);
    expect(signText([])).toBe('');
    expect(waysKnown(0, 0, [at('region', 'Mulinella', 50, 0)], dir)).toBeUndefined();
    expect(signLines(0, 0, [at('region', 'Qui', 5, 0), at('region', 'Oltre', SIGN_REACH.region.reach + 20, 0)])).toEqual([]);
    const twice = signLines(0, 0, [at('precinct', 'Le Terme', 100, 0), at('region', 'Le Terme', 100, 0)]);
    expect(twice).toHaveLength(1);
    // Of every net the nearest stop; regions in different ways before two the same way; a few lines, the nearest first.
    const many = signLines(0, 0, [
      at('stop', 'Stazione (ferrovia)', 60, 0, { net: 'a' }), at('stop', 'Stazione (ferrovia nuova)', 120, 0, { net: 'a' }), at('stop', 'Fermata (tram)', 0, 90, { net: 'b' }),
      ...Array.from({ length: 6 }, (_, i) => at('region', `Terra ${i}`, 40 + 10 * i, 4)), at('region', 'Di là', -200, 0), ...Array.from({ length: 6 }, (_, i) => at('place', `Luogo ${i}`, 0, -20 - 9 * i)),
    ]);
    expect(many.length).toBeLessThanOrEqual(SIGN_LINES);
    expect(many.map((l) => l.name)).toContain('Di là');
    expect(many.filter((l) => l.name.startsWith('Stazione'))).toHaveLength(1);
    for (let i = 1; i < many.length; i++) expect(many[i].paces).toBeGreaterThanOrEqual(many[i - 1].paces);
    expect(['la metropolitana', 'Il Centro', 'l’alzaia', 'Linea 4'].map(bareName)).toEqual(['Metropolitana', 'Centro', 'Alzaia', 'Linea 4']);
  });
});

describe('i nomi delle vie e delle linee', () => {
  const ask = async (over: Partial<Parameters<typeof drawNames>[1]>, task?: string) => {
    const ai = new MockAiModels(), calls: TextCall[] = [];
    const text = ai.text.bind(ai);
    ai.text = (call: TextCall) => (calls.push(call), text(call));
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai });
    calls.length = 0;
    const names = await drawNames(k.council, { regions: [{ name: 'Borgo', description: 'case', environment: 'village', radius: 1 }], environments: [{ id: 'village', name: 'Villaggio', description: 'case' }], taken: [], ...over }, task ? { task } : {});
    return { names, prompt: calls[0].prompt };
  };

  it('la richiesta dice quanti, dove il mondo ha strade e linee; dove non ne ha non ne chiede', async () => {
    const both = await ask({ ways: { roads: true, lines: true } });
    expect(both.prompt).toContain(`${namesWanted(1).road} streets, 1 line`);
    expect(both.prompt).toContain(`${COMMONS_ROADS} streets and roads (kind "road"), ${COMMONS_LINES} lines (kind "line")`);
    expect(both.names.some((n) => n.kind === 'road' && n.region === 'Borgo')).toBe(true);
    expect(both.names.some((n) => n.kind === 'line')).toBe(true);
    const none = await ask({});
    expect(none.prompt).not.toMatch(/kind "road"|- road:|- line:/);
    expect(none.names.some((n) => n.kind === 'road' || n.kind === 'line')).toBe(false);
    const ways = await ask({ regions: [], waysOnly: true, ways: { roads: true, lines: false } }, LIBRARY_NAMES_TASK);
    expect(ways.prompt).toContain('streets and the lines');
    expect(new Set(ways.names.map((n) => n.kind))).toEqual(new Set(['road']));
  }, 60_000);

  it('l’arricchimento le riempie quando finiscono, come i fiumi', () => {
    const state = (o: Partial<LibraryState>): LibraryState => ({ wanderers: [[0, 0]], lands: [], regions: 48, rolesUsed: [], roleInteriors: [], furniture: false, structures: {}, kinds: 0, kindsWanted: 0, items: 0, itemsWanted: 0, session: false, promises: [], ...o });
    const keys = (o: Partial<LibraryState>) => libraryDeficits(state(o)).map((d) => d.key);
    expect(keys({ roadNames: 0, roadNamesWanted: COMMONS_ROADS })).toEqual([`names:${WAYS_TARGET}`]);
    expect(keys({ roadNames: 8, roadNamesWanted: COMMONS_ROADS, lineNames: 0, lineNamesWanted: COMMONS_LINES })).toEqual([`names:${WAYS_TARGET}`]);
    expect(keys({ roadNames: 8, roadNamesWanted: COMMONS_ROADS, lineNames: 2, lineNamesWanted: COMMONS_LINES })).toEqual([]);
    expect(keys({})).toEqual([]);
  });
});

describe('i programmi del seme', () => {
  it('sono come li scrive il loro generatore, e finiscono a ogni seme', () => {
    const files = streetFiles(JSON.parse(bundledFiles['models/index.json']));
    for (const [p, text] of Object.entries(files)) expect(bundledFiles[p], p).toBe(text);
    // The post of a stop (T839) is no stand-in for a thing of the list: it is written with them.
    expect(Object.keys(files).filter((p) => p.endsWith('.xml')).map((p) => p.slice(7, -4)).sort()).toEqual([...STREET_STAND_INS, 'street-stop'].sort());
    for (const id of STREET_STAND_INS) for (const s of [1, 2, 3]) expect(runMjx(compileMjx(bundledFiles[`models/${id}.xml`]), instanceSeed(s)).finished, id).toBe(true);
  });

  it('il segnale: spento com’è fatto, a ogni azione una lampada accesa per faccia; il palo: una tavola per strada, e nient’altro cambia', () => {
    const grown = (id: string, name?: string) => {
      const m = compileMjx(bundledFiles[`models/${id}.xml`]), g = runMjx(m, instanceSeed(1)).grid;
      if (name) act(g, m.actions.find((a) => a.name === name)!, 1);
      const count = (f: (e: NonNullable<(typeof m.program.palette)[string]>, x: number, y: number) => boolean) => g.cells.reduce((n, c, i) => {
        const e = c ? m.program.palette[g.alphabet[c]] : undefined;
        return n + (e?.color && !e.hidden && f(e, i % g.X, Math.floor(i / g.X) % g.Y) ? 1 : 0);
      }, 0);
      return { m, count };
    };
    expect(grown('street-signal').count((e) => !!e.glow)).toBe(0);
    const green = (e: { color?: string; glow?: boolean }) => !!e.glow && /3fe07a/i.test(e.color ?? '');
    const go = grown('street-signal', 'go-x'), other = grown('street-signal', 'go-y');
    // The faces along x are those at the two ends of x.
    expect(go.count((e, x) => green(e) && (x === 4 || x === 15))).toBeGreaterThan(0);
    expect(go.count((e, x) => green(e) && x !== 4 && x !== 15)).toBe(0);
    expect(other.count((e, _x, y) => green(e) && y !== 4 && y !== 15)).toBe(0);
    const bare = grown('street-signpost').count(() => true);
    for (const b of Object.keys(SPOT_ACTS['road.signpost']!)) {
      const one = grown('street-signpost', b);
      expect(one.count(() => true), b).toBeGreaterThan(bare + 60);
      const toward = one.count((_e, x, y) => (b === 'east' ? x > 23 : b === 'west' ? x < 16 : b === 'south' ? y > 23 : y < 16));
      expect(toward, b).toBeGreaterThan(60);
    }
  });

  it('DEFAULT_SPOTS ha i posti dell’elenco; al client solo le parole', () => {
    expect(DEFAULT_SPOTS.filter((r) => r.name === 'road.prop').map((r) => r.spot)).toEqual(['kerb', 'verge']);
    expect(shownWords({ name: 'x'.repeat(200), about: 3, text: 'y', look: 'a secret' })).toEqual({ name: 'x'.repeat(80), text: 'y' });
    expect(shownWords(null)).toEqual({});
  });
});
