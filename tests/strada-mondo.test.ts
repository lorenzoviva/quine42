// T835, ADR-0456: the streets of a world furnished. A town with its streets, the list of the author's five with those of its age: at its crossings a post that tells the truth (walked, the way and
// the length), two signals across from each other that change with the clock of the world and are the same when it is opened again; along the kerbs the things of its list and of no other, with
// their names, a bench one sits on, a hoarding as long as it is; the same in every order; what is broken stays broken. An offline Genesis of every theme with the names on its signs.
import { beforeAll, describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import type { FormComp } from '../src/kernel/forms';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { NAMES_FILE, readNames, writeNames, type NameEntry } from '../src/kernel/names';
import { SPOT_FREE } from '../src/kernel/netspots';
import { memoryStore } from '../src/kernel/repo';
import { signLines, type Landmark } from '../src/kernel/signposts';
import { WORLD_THEMES } from '../src/kernel/themes';
import { PROPS_FILE, startingProps, writeWorldProps, type WorldProp } from '../src/kernel/worldprops';
import { STRIPS } from '../src/kernel/worldnet';
import { wateredFiles } from './idrografia-mondo';
import { walkedFrom } from './cammino';
import { planAll, townSite, withNets, withTown } from './reti-luoghi-criteri';
import FIVE from '../lab/banco/strada/neapolis-cinque.json';

type Files = Record<string, string>;
type Id = number;
const five = FIVE.props as unknown as WorldProp[];

const boot = async (files: Files, chunks = new MemoryChunks(), ai: MockAiModels = new MockAiModels()) => Kernel.boot({ files, store: memoryStore(), ai, chunks });
const square = (cx: number, cy: number, r: number): Array<[number, number]> => Array.from({ length: (2 * r + 1) ** 2 }, (_, i) => [cx - r + (i % (2 * r + 1)), cy - r + Math.floor(i / (2 * r + 1))]);
const street = (k: Kernel) => k.ecs.query('origin', 'pos').filter((id) => /#t\d+$/.test(String(k.ecs.get(id, 'origin').key)));
const recs = (k: Kernel) => [...k.chunks.values()].flatMap((c) => ((c as Chunk).street ?? []).map((r) => ({ ch: c as Chunk, r })));
const ofModule = (k: Kernel, id: string): Id[] => street(k).filter((e) => k.ecs.get(e, 'module')?.id === id);
const ROADS: NameEntry[] = ['Via dei Cordai', 'Corso Garibaldi', 'Vicolo del Forno', 'Via delle Monache', 'Via San Biagio', 'Via della Neve', 'Via dei Pescatori', 'Calata del Porto', 'Via Tribunali', 'Via Duomo', 'Vico Lungo', 'Via del Pozzo'].map((name) => ({ name, kind: 'road' as const, region: 'citta-di-prova' }));

/** A world with its streets and a town on its best grass, its own list where one is said, two regions of its own beside the town. */
async function town(list: readonly WorldProp[] | undefined, seed = 1337): Promise<{ files: Files; at: [number, number] }> {
  const base = wateredFiles('hills', seed);
  const at = townSite(await boot(base));
  const files: Files = { ...withTown(withNets(base, ['net.road', 'net.street']), at, 2), [NAMES_FILE]: writeNames([...readNames(base), ...ROADS]), ...(list ? { [PROPS_FILE]: writeWorldProps(list) } : {}) };
  const atlas = JSON.parse(files['world/atlas.json']) as { regions: Array<Record<string, unknown>> };
  atlas.regions.push({ id: 'mulino', name: 'Mulino di Prova', description: 'un mulino', environment: 'meadow', center: [at[0] + 3, at[1] - 3], radius: 0 }, { id: 'fonte', name: 'Fonte di Prova', description: 'una fonte', environment: 'meadow', center: [at[0] - 3, at[1] + 2], radius: 0 }, { id: 'pieve', name: 'Pieve Lontana', description: 'una pieve', environment: 'meadow', center: [at[0] - 9, at[1] - 8], radius: 1 });
  return { files: { ...files, 'world/atlas.json': JSON.stringify(atlas, null, 2) + '\n' }, at };
}
/** The list of a modern city with the author's five, every crossing with its signal. */
const neapolis = (): WorldProp[] => [...startingProps('moderno').slice(0, 14), ...five.map((p) => (p.spot ? { ...p, weight: 5 } : p))];

const settle = async (k: Kernel, at: readonly [number, number]) => {
  const S = k.config.chunkSize, c = k.carpet()!;
  c.active = false;
  Object.assign(k.wandererPos(), { x: 0, y: 0 });
  Object.assign(c, { ox: at[0] * S + 2, oy: at[1] * S + 2 });
  for (let i = 0; i < 130; i++) (k.tick(1 / 60), i % 10 || (await new Promise<void>((r) => void setImmediate(r))));
};

describe('una città col suo elenco (T835)', () => {
  let k: Kernel, files: Files, at: [number, number];
  const calls: string[] = [];
  beforeAll(async () => {
    ({ files, at } = await town(neapolis()));
    const ai = new MockAiModels(), text = ai.text.bind(ai);
    ai.text = (call: TextCall) => (calls.push(call.task ?? ''), text(call));
    k = await boot(files, new MemoryChunks(), ai);
    await planAll(k, square(at[0], at[1], 3));
    await settle(k, at);
  }, 300_000);

  it('le cose del suo elenco e di nessun altro, coi loro nomi, in più caselle dove sono lunghe; il marciapiede dietro sempre libero', () => {
    const S = k.config.chunkSize, list = neapolis();
    const things = recs(k).filter(({ r }) => r.thing && r.id !== undefined);
    expect(things.length).toBeGreaterThan(20);
    const keys = new Set(things.map(({ r }) => r.thing!.key));
    for (const key of keys) expect(list.map((p) => p.key)).toContain(key);
    for (const key of ['hydrant', 'parking-meter', 'road-sign', 'lamp']) expect(keys, key).toContain(key);
    const taken = new Set(recs(k).flatMap(({ ch, r }) => r.tiles.map((t) => `${ch.key}:${t}`)));
    for (const { ch, r } of things) {
      const strip = (t: number) => (ch.seat!.held.has(t) ? STRIPS[ch.seat!.strips[t] - 1] : undefined);
      expect(k.nameOf(r.id!)).toBe(r.thing!.name);
      expect(k.ecs.get(r.id!, 'spot')).toEqual({ name: r.thing!.name, about: r.thing!.description });
      if (r.place !== 'kerb') continue;
      expect(r.tiles.length).toBe(Math.max(1, Math.ceil(r.thing!.tiles[0] - 0.05)));
      for (const t of r.tiles) {
        const behind = t - r.dx - r.dy * S;
        expect([strip(t), strip(t + r.dx + r.dy * S), strip(behind)]).toEqual(['sidewalk', 'roadway', 'sidewalk']);
        expect(taken.has(`${ch.key}:${behind}`)).toBe(false);
      }
    }
    const wide = things.filter(({ r }) => r.tiles.length > 1);
    expect(wide.length).toBeGreaterThan(0);
    expect(k.faults.list()).toEqual([]);
    expect(calls.filter((c) => !c.startsWith('genesis'))).toEqual([]);
  });

  it('ciò che un corpo trova sul cordolo, a voxel: un corpo e mezzo passa dietro ogni cosa la cui forma è pronta', async () => {
    const S = k.config.chunkSize;
    let seen = 0;
    for (const { ch, r } of recs(k).filter(({ r }) => r.thing && r.place === 'kerb' && r.id !== undefined)) {
      const fc: FormComp = k.ecs.get(r.id!, 'form');
      await k.forms.wait(fc.model, fc.seed);
      (k as unknown as { raiseStreet(ch: Chunk, r: unknown): void }).raiseStreet(ch, r);
      // What is too deep for a kerb is not there at all (the seed's tree, whose crown starts low).
      if (r.id === undefined) continue;
      const now: FormComp = k.ecs.get(r.id!, 'form'), f = k.forms.ready(now.model, now.seed)!, p = k.ecs.get(r.id!, 'pos'), g = f.result!.grid;
      // The far edge of the sidewalk, from the kerb: two tiles.
      const edge = r.dx ? ch.cx * S + (r.tile % S) + (r.dx < 0 ? 2 : -1) : ch.cy * S + Math.floor(r.tile / S) + (r.dy < 0 ? 2 : -1);
      let near = Infinity;
      for (let vy = 0; vy < g.Y; vy++) for (let vx = 0; vx < g.X; vx++) if (f.foot![vy * g.X + vx]) {
        const lx = (vx + 0.5 - g.X / 2) / f.vpt, ly = (vy + 0.5 - g.Y / 2) / f.vpt;
        const wx = p.x + lx * Math.cos(now.yaw) + ly * Math.sin(now.yaw), wy = p.y - lx * Math.sin(now.yaw) + ly * Math.cos(now.yaw);
        near = Math.min(near, Math.abs(edge - (r.dx ? wx : wy)) - 0.5 / f.vpt);
      }
      expect(near, `${r.thing!.key} (${now.model})`).toBeGreaterThanOrEqual(SPOT_FREE - 0.01);
      seen++;
    }
    expect(seen).toBeGreaterThan(10);
  }, 120_000);

  it('ai pali: la direzione e la distanza sono quelle che si camminano; le tavole mostrano le strade; si legge senza chiamate', async () => {
    const S = k.config.chunkSize;
    // The places a tick has let go come back, so that one walks to the lands beside the town.
    await planAll(k, square(at[0], at[1], 3));
    const posts = recs(k).filter(({ r }) => r.post && !r.post.plain && r.id !== undefined);
    expect(posts.length).toBeGreaterThan(2);
    expect(posts.some(({ r }) => String(k.ecs.get(r.id!, 'sign').text).includes('Mulino di Prova'))).toBe(true);
    const marks = (k as unknown as { landmarks(): readonly Landmark[] }).landmarks();
    expect(marks.map((m) => m.name)).toEqual(expect.arrayContaining(['Mulino di Prova', 'Pieve Lontana']));
    let walked = 0;
    const DIR: Record<string, [number, number]> = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0], 'north-east': [1, -1], 'north-west': [-1, -1], 'south-east': [1, 1], 'south-west': [-1, 1] };
    for (const { ch, r } of posts.slice(0, 10)) {
      const x = ch.cx * S + (r.tile % S) + 0.5, y = ch.cy * S + Math.floor(r.tile / S) + 0.5;
      const lines = signLines(x, y, marks, r.post!.arms);
      const text: string = k.ecs.get(r.id!, 'sign').text;
      for (const l of lines) expect(text).toContain(`${l.name}, ${l.paces} passi`);
      expect(k.ecs.get(r.id!, 'form').show).toEqual(['west', 'east', 'north', 'south'].filter((b) => lines.some((l) => l.board === b)));
      const from = walkedFrom(k, x, y, 62);
      for (const l of lines) {
        // Of those of a name (the stops of the coach, a ward and the next) the nearest, as the post says.
        const m = marks.filter((q) => q.name === l.name).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
        if (Math.max(Math.abs(m.x - x), Math.abs(m.y - y)) > 58) continue;
        const d = from.to(m.x, m.y, 4), way = from.way(m.x, m.y, 4);
        if (d === undefined || !way) continue;
        walked++;
        // As long as it says, within a quarter and the tens it is rounded to.
        expect(Math.abs(d - l.paces), `${l.name}: detti ${l.paces}, camminati ${d.toFixed(0)}`).toBeLessThanOrEqual(0.25 * l.paces + 12);
        // The way there goes where it points: at its end, and nearer at every half of it.
        const mid = way[Math.floor(way.length / 2)], end = way.at(-1)!, [dx, dy] = DIR[l.way];
        expect((end.x - x) * dx + (end.y - y) * dy, l.name).toBeGreaterThan(0.6 * Math.hypot(end.x - x, end.y - y) * Math.hypot(dx, dy));
        expect(Math.hypot(m.x - mid.x, m.y - mid.y), l.name).toBeLessThan(Math.hypot(m.x - x, m.y - y));
      }
    }
    expect(walked).toBeGreaterThan(3);
    let said = '';
    k.bus.on('ui:dialog', ({ text }: { text: string }) => (said = text));
    const n = calls.length;
    await k.perform(posts[0].r.id!, 'leggi');
    expect(said).toBe(`«${k.ecs.get(posts[0].r.id!, 'sign').text}»`);
    expect(calls.length).toBe(n);
  }, 120_000);

  it('chi abita lì sa la strada: una riga corta fra ciò che sa', () => {
    const S = k.config.chunkSize;
    (k as unknown as { stopsKnown: Map<string, Landmark> }).stopsKnown.set('prova', { kind: 'mouth', name: 'Metropolitana', x: (at[0] + 3) * S, y: at[1] * S, r: 9, net: 'net.metro' });
    (k as unknown as { marksRead?: unknown }).marksRead = undefined;
    const line = k.waysFrom(at[0] * S, at[1] * S)!;
    expect(line).toBe('Fermata (diligenza): nord-est, 40; Metropolitana: est, 60 (passi)');
    expect(line.length).toBeLessThan(300);
    (k as unknown as { stopsKnown: Map<string, Landmark> }).stopsKnown.delete('prova');
  });

  it('il segnale: i due pali di un incrocio dicono la stessa cosa, cambia da sé, chi guida lo legge, chi guarda lo sente dire', () => {
    const signals = ofModule(k, 'object.signal');
    expect(signals.length).toBeGreaterThan(1);
    const S = k.config.chunkSize;
    const node = (id: Id) => { const p = k.ecs.get(id, 'pos'); return `${Math.round(p.x / S)},${Math.round(p.y / S)}`; };
    const by = new Map<string, Id[]>();
    for (const id of signals) by.set(node(id), [...(by.get(node(id)) ?? []), id]);
    const pair = [...by.values()].find((l) => l.length === 2)!;
    expect(pair).toBeDefined();
    const said: string[] = [];
    for (let s = 0; s < 40; s++) {
      for (let i = 0; i < 20; i++) k.tick(0.05);
      const [a, b] = pair.map((id) => k.ecs.get(id, 'signal'));
      expect({ x: a.x, y: a.y }).toEqual({ x: b.x, y: b.y });
      // Never go to both ways.
      expect([a.x, a.y].filter((v) => v !== 'stop')).toHaveLength(1);
      expect(k.ecs.get(pair[0], 'form').show).toEqual([a.x !== 'stop' ? `${a.x}-x` : `${a.y}-y`]);
      said.push(`${a.x}/${a.y}`);
    }
    expect(new Set(said)).toEqual(new Set(['go/stop', 'wait/stop', 'stop/go', 'stop/wait']));
    const p = k.ecs.get(pair[0], 'pos'), c = k.carpet()!;
    Object.assign(c, { ox: p.x + 1, oy: p.y + 1 });
    k.tick(0.05);
    const seen = k.hoverAt(p.x - c.ox, p.y - c.oy) as { name: string; extra?: string };
    expect(seen.name).toBe('semaforo');
    expect(seen.extra).toMatch(/via libera|cambiare/);
    // Who drives finds it by its spot, and by its tag.
    const host = (k as unknown as { sandbox: { host: { net_spots(x: number, y: number, r: number, spot: string): Array<{ name: string }>; nearest(x: number, y: number, r: number, tag: string): number } } }).sandbox.host;
    expect(host.net_spots(p.x, p.y, 9, 'road.signal').length).toBeGreaterThan(0);
    expect(k.ecs.get(host.nearest(p.x, p.y, 2, 'signal'), 'signal').x).toBeDefined();
    // Its menu does not offer its lamps.
    expect(k.actionsFor(pair[0]).some((a) => a.id.startsWith('modello:'))).toBe(false);
  });

  it('su una panchina del marciapiede ci si siede; una cosa rotta non torna', async () => {
    const bench = recs(k).find(({ r }) => r.thing?.key === 'bench');
    if (bench) {
      const fc: FormComp = k.ecs.get(bench.r.id!, 'form');
      await k.forms.wait(fc.model, fc.seed);
      expect(k.seatsAt(bench.r.id!).length).toBeGreaterThan(0);
      expect(k.seatsAt(bench.r.id!)[0].posture).toBe('sit');
    }
    const { ch, r } = recs(k).find(({ r }) => r.thing?.key === 'hydrant')!;
    (k as unknown as { breakEntity(id: Id): void }).breakEntity(r.id!);
    (k as unknown as { applyPlan(ch: Chunk, plan: unknown): void }).applyPlan(ch, ch.plan!);
    expect(street(k).some((id) => k.ecs.get(id, 'origin').key === r.origin)).toBe(false);
  }, 60_000);

  it('a una riapertura, e in un altro ordine: le stesse cose negli stessi posti, il segnale dove l’orologio lo porta', async () => {
    const again = await boot(files);
    await planAll(again, square(at[0], at[1], 3).reverse());
    const place = (w: Kernel, key: string) => ((w.chunks.get(key) as Chunk).street ?? []).filter((r) => !r.post).map((r) => `${r.tile}:${r.name}:${r.thing?.key ?? ''}:${r.tiles.length}`).sort();
    for (const [x, y] of square(at[0], at[1], 1)) expect(place(again, `${x},${y}`), `${x},${y}`).toEqual(place(k, `${x},${y}`));
    await settle(again, at);
    const T = 12_345.5;
    // The hour jumps: who waits to be called back is called at the next tick, and heard at the one after (T854).
    for (const w of [k, again]) {
      (w as unknown as { time: number }).time = T;
      for (let i = 0; i < 4; i++) w.tick(0.2);
    }
    const says = (w: Kernel) => Object.fromEntries(ofModule(w, 'object.signal').map((id) => [w.ecs.get(id, 'origin').key, [w.ecs.get(id, 'signal').x, w.ecs.get(id, 'signal').y].join('/')]));
    const a = says(k), b = says(again), both = Object.keys(a).filter((o) => o in b);
    expect(both.length).toBeGreaterThan(1);
    for (const o of both) expect(b[o]).toBe(a[o]);
  }, 300_000);
});

describe('ogni mondo coi suoi (T835)', () => {
  it('lo stesso paese con un altro elenco: nessun segnale dove l’elenco non ne ha, niente dei generi dell’altro; il cartello e il palo nel loro aspetto', async () => {
    const own: WorldProp[] = [
      { key: 'shrine', name: 'edicola votiva', description: 'Un’edicola coi fiori freschi.', look: 'a small wayside shrine', class: 'monument', places: ['street'], tiles: [0.5, 0.5, 2], weight: 3 },
      { key: 'trough', name: 'abbeveratoio', description: 'L’acqua per i muli.', look: 'a stone trough', class: 'furniture', places: ['street'], tiles: [2, 1, 1], weight: 3 },
      { key: 'torch', name: 'lanterna a olio', description: 'La accende chi passa per ultimo.', look: 'an oil lantern on a post', class: 'monument', places: ['street'], tiles: [0.5, 0.5, 2], light: true },
      { key: 'stone', name: 'pietra di confine', description: 'Porta i nomi delle vie.', look: 'a carved slab', class: 'monument', places: ['street'], tiles: [1, 0.5, 2], spot: 'road.sign' },
    ];
    const { files, at } = await town(own);
    const k = await boot(files);
    await planAll(k, square(at[0], at[1], 2));
    const keys = new Set(recs(k).flatMap(({ r }) => (r.thing ? [r.thing.key] : [])));
    expect([...keys].sort()).toEqual(['shrine', 'torch', 'trough']);
    expect(recs(k).some(({ r }) => r.name === 'road.signal')).toBe(false);
    expect(ofModule(k, 'object.signal')).toEqual([]);
    const signs = ofModule(k, Kernel.SIGN_MODULE);
    expect(signs.length).toBeGreaterThan(0);
    for (const id of signs) (expect(k.nameOf(id)).toBe('pietra di confine'), expect(k.ecs.get(id, 'form').wanted).toBe(k.propModel(own[3])));
    // What the Sculptor is asked for: what stands there, each once, and nothing of the other's.
    const asked = k.streetThings(true).map((t) => t.key).sort();
    expect(asked).toEqual(['shrine', 'stone', 'torch', 'trough']);
    const missing = k.sculpting.missing(true).filter((r) => r.id.includes('prop-'));
    expect(missing.map((r) => r.id).sort()).toEqual(own.map((p) => k.propModel(p)).sort());
  }, 300_000);

  it.each(WORLD_THEMES.map((t) => [t.id, t.text] as const))('una Genesi offline di «%s»: il cartello del seme resta, coi nomi delle vie agli angoli e della linea sul tabellone dove li ha', async (id, text) => {
    const k = await boot(bundledFiles);
    expect(await k.runGenesis(text)).toBe(true);
    expect(k.modules.has(Kernel.SIGN_MODULE)).toBe(true);
    expect(k.catalog().some((e) => e.id === Kernel.SIGN_MODULE)).toBe(false);
    const names = (kind: string) => readNames(k.files).filter((n) => n.kind === kind);
    const nets = k.netKinds().map((n) => n.id);
    expect(names('road').length > 0).toBe(nets.length > 0);
    // A shop's name goes on it (T662): of a place whose largest building is one.
    const inner = k as unknown as { nameComposed(ch: unknown, plan: unknown, keep: boolean): { objects: Array<{ module: string; sign?: string }> } };
    const layout = Object.keys(k.content.layouts)[0];
    const real = k.reusable.bind(k);
    (k as unknown as { reusable: () => unknown[] }).reusable = () => [...real(), { concept: 'una bottega di prova', role: 'shop', entries: [] }];
    const region = readNames(k.files).find((n) => n.kind === 'shop' && n.region)?.region;
    const at = (JSON.parse(k.files['world/atlas.json']) as { regions: Array<{ id: string; center: [number, number]; environment: string }> }).regions.find((r) => r.id === region);
    const plan = { layout: at?.environment ?? layout, place: { name: 'Prova', description: '' }, objects: [], ground: [], structures: [{ concept: 'una bottega di prova', role: 'shop' }] };
    const named = inner.nameComposed({ cx: at?.center[0] ?? 3, cy: at?.center[1] ?? 3, key: 'x', draft: 'g' }, plan, false);
    expect(named.objects).toEqual([{ module: Kernel.SIGN_MODULE, where: 'outside', sign: expect.any(String) }]);
    (k as unknown as { reusable: unknown }).reusable = real;
    if (id !== 'steampunk' && id !== 'moderno') return;
    expect(names('line').length).toBeGreaterThan(0);
    await planAll(k, square(0, 0, 3));
    const boards = k.ecs.query('timetable');
    expect(boards.length).toBeGreaterThan(0);
    // Those of a line on the ground and those of one under it (T851). Where every name of the reserve is taken (offline it has two) a line goes by what it is, or says none.
    const given = names('line').map((n) => n.name), kinds = k.netKinds().map((n) => n.name.toLowerCase());
    for (const b of boards) {
      const text = k.ecs.get(b, 'sign')?.text as string | undefined;
      if (names('line').some((n) => !n.at)) expect(given).toContain(text);
      else expect(text === undefined || given.includes(text) || kinds.some((n) => n.endsWith(text.toLowerCase())), text).toBe(true);
    }
    for (const under of [false, true]) expect(boards.some((b) => !!k.ecs.get(b, 'timetable').net === under && given.includes(k.ecs.get(b, 'sign')?.text)), String(under)).toBe(true);
    if (id === 'moderno') {
      const plates = ofModule(k, Kernel.SIGN_MODULE).filter((e) => recs(k).some(({ r }) => r.id === e && r.name === 'road.sign'));
      expect(plates.length).toBeGreaterThan(0);
      for (const e of plates) for (const n of String(k.ecs.get(e, 'sign').text).split(' · ')) expect(names('road').map((x) => x.name)).toContain(n);
      // The sign over the mouth of its underground.
      expect(ofModule(k, 'object.mouth-sign').length).toBeGreaterThan(0);
    }
    // No theme of the seed has a signal.
    expect(ofModule(k, 'object.signal')).toEqual([]);
  }, 300_000);
});
