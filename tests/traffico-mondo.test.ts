// T839, ADR-0461: who goes along the roads of a whole world by itself. A city for a thousand seconds: vehicles come in out of sight, each with somebody at its controls, keep to the right, turn at the
// crossings and go away; no hull touches another nor anybody, no jam lasts, the light at red stops them, who crosses is waited for, the line stands at its stops for who gets on. Two who play see the
// same ones; the numbers of the manifest never go over the kernel's; where there is no road for wheels nobody comes.
import { beforeAll, describe, expect, it } from 'vitest';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { LUA_LIMITS } from '../src/kernel/contract';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { awayFrom, hullsMeet, type OnFoot, type Rolling } from '../src/kernel/wheelrides';
import type { WheelRides } from '../src/kernel/wheelrides';
import { PROPS_FILE, startingProps, writeWorldProps, type WorldProp } from '../src/kernel/worldprops';
import type { LandKind } from '../src/mj/classes';
import { wateredFiles } from './idrografia-mondo';
import { planAll, townSite, withNets, withTown } from './reti-luoghi-criteri';
import { SAID } from './strade';
import FIVE from '../lab/banco/strada/neapolis-cinque.json';

type Files = Record<string, string>;
type Id = number;
interface OnRoad { role: 'own' | 'line'; driver?: Id; kind: string; stays?: number; way?: string; left?: string; lane: number }
interface End { key: string; x: number; y: number; here: boolean; ways?: number; main?: true }
interface Road { id: string; half: number; verge: number; wide: number; served: boolean; laid: boolean; points: Array<{ x: number; y: number }>; from: End; to: End }
interface Inner {
  wheels: WheelRides;
  rolling(id: Id): Rolling | undefined;
  walkerNow(id: Id): OnFoot | undefined;
  vehicleSpec(id: Id): { kind?: string } | undefined;
  netRoadsSeen(x: number, y: number, r: number): Road[];
  wheelsGoOn(place: unknown, tile: number): boolean;
  lineRide(): string | undefined;
  npc: { places: { placeFor(id: Id, who: { name: string }, where: string, activity: string): { x: number; y: number } | undefined } };
}
const inner = (k: Kernel) => k as unknown as Inner;

const boot = (files: Files) => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
const square = (cx: number, cy: number, r: number): Array<[number, number]> => Array.from({ length: (2 * r + 1) ** 2 }, (_, i) => [cx - r + (i % (2 * r + 1)), cy - r + Math.floor(i / (2 * r + 1))]);

/** A vehicle of the world's library, of a kind. */
const vehicle = (kind: LandKind): [string, string] => {
  const id = `obj.prova-${kind}`;
  const m = { id, name: `Mezzo di prova ${kind}`, kind: 'entity', version: '0.1.0', origin: 'agente', description: 'Un mezzo per le prove.', appearance: { glyph: 'M', color: '#888888', look: 'x', model: `landcraft-${kind}`, class: 'landcraft' }, physics: { solid: true, radius: 0.4 }, vehicle: { medium: 'land', kind, ...SAID[kind] } };
  return [`modules/${id}/manifest.json`, JSON.stringify(m, null, 1)];
};
/** The list of a modern city, every crossing with its signal. */
const props = (): WorldProp[] => [...startingProps('moderno').slice(0, 14), ...(FIVE.props as unknown as WorldProp[]).map((p) => (p.spot ? { ...p, weight: 5 } : p))];

/** A town on its best grass, with its streets and some vehicles in its library; its numbers changed where one says. */
async function town(kinds: readonly LandKind[] = ['car', 'motorbike', 'bicycle', 'van'], nets = ['net.road', 'net.street'], numbers: Record<string, unknown> = {}, radius = 3, theme: 'moderno' | 'medievale' = 'moderno'): Promise<{ files: Files; at: [number, number] }> {
  const base = wateredFiles('hills', 1337, theme), at = townSite(await boot(base));
  const files: Files = { ...withTown(withNets(base, nets), at, radius), [PROPS_FILE]: writeWorldProps(props()), ...Object.fromEntries(kinds.map(vehicle)) };
  const path = 'modules/sys.traffic/manifest.json', m = JSON.parse(files[path]) as { singleton: { traffic: Record<string, unknown> } };
  Object.assign(m.singleton.traffic, numbers);
  return { files: { ...files, [path]: JSON.stringify(m, null, 2) }, at };
}

const turn = () => new Promise<void>((r) => void setImmediate(r));
/** The wanderer stands at a point of the world, the carpet still. */
const stand = (k: Kernel, x: number, y: number): void => {
  k.carpet()!.active = false;
  Object.assign(k.wandererPos(), { x: 0, y: 0 });
  Object.assign(k.carpet()!, { ox: x, oy: y });
};
const keep = (k: Kernel): void => {
  for (const id of k.ecs.query('needs')) for (const f of ['hunger', 'thirst', 'energy', 'health', 'oxygen']) if (typeof k.ecs.get(id, 'needs')[f] === 'number') k.ecs.get(id, 'needs')[f] = 100;
};
/** So many seconds of the world, `dt` each step; the other work of the machine goes on. */
async function run(k: Kernel, seconds: number, each?: () => void, dt = 1 / 15): Promise<void> {
  const end = k.time + seconds;
  for (let n = 1; k.time < end - 1e-6; n++) {
    k.tick(dt);
    keep(k);
    each?.();
    if (n % 8 === 0) await turn();
  }
}
const road = (k: Kernel, id: Id): OnRoad | undefined => k.ecs.get(id, 'on_road');
/** The crossing of four roads nearest to a point. */
const crossing = (k: Kernel, x: number, y: number): { x: number; y: number; wide: number } => {
  const roads = inner(k).netRoadsSeen(x, y, 40), ends = roads.flatMap((r) => [r.from, r.to]).filter((e) => e.here && (e.ways ?? 0) >= 4);
  const e = ends.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  return { x: e.x, y: e.y, wide: Math.max(...roads.filter((r) => r.from.key === e.key || r.to.key === e.key).map((r) => r.wide)) };
};

describe('una città per mille secondi (T839)', () => {
  let k: Kernel, K: Inner, node: { x: number; y: number; wide: number };
  const touched: string[] = [], over: string[] = [], red: string[] = [], still = new Map<string, number>(), kinds = new Map<string, number>(), empty = new Set<Id>();
  let most = 0, through = 0, left = 0, right = 0, waited = 0, stops = 0;
  beforeAll(async () => {
    const { files, at } = await town();
    k = await boot(files);
    K = inner(k);
    await planAll(k, square(at[0], at[1], 3));
    stand(k, at[0] * k.config.chunkSize + 2, at[1] * k.config.chunkSize + 2);
    await run(k, 2);
    node = crossing(k, k.carpet()!.ox, k.carpet()!.oy);
    const people = [[-6, -6], [6, -6], [6, 6], [-6, 6]].map(([dx, dy]) => k.spawnModuleEntity(k.modules.get('npc.villager')!, node.x + dx, node.y + dy));
    const moved = new Set<Id>(), was = new Map<Id, { x: number; y: number }>(), open = new Set<Id>();
    let since = 0;
    await run(k, 1000, () => {
      // Who plays goes over the road by the crossing, to and fro, and stands on either side a while.
      since += 1 / 15;
      const t = since % 40, side = t < 14 ? -6 : t < 20 ? -6 + 2 * (t - 14) : t < 34 ? 6 : 6 - 2 * (t - 34);
      stand(k, node.x + node.wide + 3, node.y + side);
      const ids = K.wheels.ids();
      most = Math.max(most, ids.length);
      const here = ids.flatMap((id) => {
        const r = K.rolling(id), s = K.wheels.seen(id)!, o = road(k, id);
        if (s.v > 0 && !moved.has(id)) moved.add(id), kinds.set(`${o?.role} ${K.vehicleSpec(id)?.kind}`, (kinds.get(`${o?.role} ${K.vehicleSpec(id)?.kind}`) ?? 0) + 1);
        return r && o && moved.has(id) ? [{ id, r, s, o }] : [];
      });
      for (const [i, a] of here.entries()) {
        for (const b of here.slice(i + 1)) if (hullsMeet(a.r.box, a.r.pose, b.r.box, b.r.pose, -0.05)) touched.push(`${k.time.toFixed(1)}: ${a.id} e ${b.id}`);
        for (const id of [...people, k.wandererEntity]) {
          const w = K.walkerNow(id);
          // One that stands does nobody any harm, whoever walks up to it.
          if (w && a.s.v > 0 && awayFrom(a.r.box, a.r.pose, w.x, w.y) < w.r - 0.12) over.push(`${k.time.toFixed(1)}: ${a.id} (${a.s.v.toFixed(1)}) su ${id}`);
          else if (w && a.s.by === id) waited++;
        }
        // Somebody sits at its controls, all the time.
        if (a.o.driver === undefined || k.ecs.get(a.o.driver, 'carrier')?.by !== a.id) empty.add(a.id);
        // How long one stands that means to go on, and why.
        if (a.s.still > 45) still.set(`${a.id} ${a.s.why ?? ''} ${a.s.by ?? ''} ${a.s.by !== undefined ? k.ecs.get(a.s.by, 'module')?.id : ''} a ${a.r.pose.x.toFixed(1)},${a.r.pose.y.toFixed(1)} ${a.o.kind} stays ${a.o.stays} ways ${a.s.ways} t ${k.time.toFixed(0)}`.slice(0, 200), a.s.still);
        const p = a.r.pose, q = was.get(a.id), d = Math.max(Math.abs(p.x - node.x), Math.abs(p.y - node.y)), before = q && Math.max(Math.abs(q.x - node.x), Math.abs(q.y - node.y));
        if (before !== undefined && before >= node.wide && d < node.wide) {
          through++;
          const axis = Math.abs(p.x - node.x) >= Math.abs(p.y - node.y) ? 'x' : 'y';
          for (const s of k.ecs.query('signal', 'pos')) {
            const at = k.ecs.get(s, 'pos'), says = k.ecs.get(s, 'signal');
            if (Math.abs(at.x - node.x) < 7 && Math.abs(at.y - node.y) < 7 && says[axis] === 'stop' && says[`next_${axis}`] - k.time < 16 && says[`next_${axis}`] - k.time > 1.5) red.push(`${k.time.toFixed(1)}: ${a.id} lungo ${axis}`);
          }
        }
        // On which side of its road it keeps, where that runs straight.
        if (a.s.v > 2 && a.o.role === 'own')
          for (const r of K.netRoadsSeen(p.x, p.y, 2)) {
            const [u, v] = [r.points[0], r.points[r.points.length - 1]], l = Math.hypot(v.x - u.x, v.y - u.y), along = ((p.x - u.x) * (v.x - u.x) + (p.y - u.y) * (v.y - u.y)) / l, cos = (Math.sin(p.heading) * (v.x - u.x) + Math.cos(p.heading) * (v.y - u.y)) / l;
            if (r.points.length !== 2 || along < r.wide + 2 || along > l - r.wide - 2 || Math.abs(cos) < 0.99) continue;
            const off = (((p.y - u.y) * (v.x - u.x) - (p.x - u.x) * (v.y - u.y)) / l) * Math.sign(cos);
            if (off > 0.3) right++;
            else left++;
          }
        if (a.s.open && !open.has(a.id)) open.add(a.id), stops++;
        if (!a.s.open) open.delete(a.id);
        was.set(a.id, { x: p.x, y: p.y });
      }
    });
  }, 900_000);

  it('nessuno tocca nessuno, né un altro mezzo né una persona', () => {
    expect(touched).toEqual([]);
    expect(over).toEqual([]);
  });

  it('nessun ingorgo dura: chi vuole andare avanti non resta fermo più di un minuto e mezzo', () => {
    expect([...still].filter(([, s]) => s > 90)).toEqual([]);
  });

  it('ne passano, di più generi, ognuno con qualcuno alla guida; mai più di quanti dice il manifest', () => {
    console.log({ most, through, left, right, waited, stops, kinds: [...kinds], still: [...still], faults: k.faults.list().slice(0, 4) });
    expect(through).toBeGreaterThan(20);
    expect([...kinds.keys()].filter((x) => x.startsWith('own')).length).toBeGreaterThan(2);
    expect([...empty]).toEqual([]);
    expect(most).toBeLessThanOrEqual(12);
    expect(k.faults.list()).toEqual([]);
  });

  it('nessuno ha il suo posto in mezzo a una strada: si legge, si parla, si mangia altrove', () => {
    const S = k.config.chunkSize;
    let asked = 0, roads = 0;
    for (const ch of [...k.chunks.values()].filter((c) => c.stage === 'planned')) {
      if (!Array.from({ length: S * S }, (_, i) => i).some((i) => K.wheelsGoOn(ch, i))) continue;
      roads++;
      const id = k.spawnModuleEntity(k.modules.get('npc.villager')!, ch.cx * S + 9, ch.cy * S + 9, ch.key)!;
      for (const name of ['Ada', 'Bruno', 'Carla', 'Dino'])
        for (const [where, activity] of [['square', 'chat'], ['square', 'read'], ['work', 'work'], ['fields', 'eat']]) {
          const at = K.npc.places.placeFor(id, { name }, where, activity);
          if (!at) continue;
          asked++;
          expect(K.wheelsGoOn(ch, (Math.floor(at.y) - ch.cy * S) * S + Math.floor(at.x) - ch.cx * S), `${ch.key} ${name} ${where} ${activity}`).toBe(false);
        }
      k.ecs.destroy(id);
    }
    expect(roads).toBeGreaterThan(8);
    expect(asked).toBeGreaterThan(100);
  });

  it('vanno a destra, si fermano al rosso, aspettano chi attraversa', () => {
    expect(right).toBeGreaterThan(20 * left);
    expect(red).toEqual([]);
    expect(waited).toBeGreaterThan(0);
  });
});

/** The numbers of a world where only the line runs. */
const ONLY_LINE = { themes: [{ id: 'medievale', most: 0, one: 99 }] };
/** The stops of the line that are in the world, and the vehicles of it that go. */
const stopsOf = (k: Kernel) => k.ecs.query('module', 'pos').filter((id) => k.ecs.get(id, 'module').id === 'object.road-stop').map((id) => ({ id, ...(k.ecs.get(id, 'pos') as { x: number; y: number }) }));
const lineOf = (k: Kernel): Id[] => inner(k).wheels.ids().filter((id) => road(k, id)?.role === 'line');

describe('la linea delle strade maestre (T839)', () => {
  it('finché il mondo non ha la sua va quella del seme che è del suo tempo: una diligenza, un omnibus a cavallo, un autobus', async () => {
    const of = async (theme: 'medievale' | 'steampunk' | 'moderno') => ((k) => [inner(k).lineRide(), k.modules.get(inner(k).lineRide()!)?.manifest.name])(await boot(wateredFiles('hills', 1337, theme)));
    expect(await of('medievale')).toEqual(['vehicle.coach', 'Diligenza']);
    expect(await of('steampunk')).toEqual(['vehicle.omnibus', 'Omnibus']);
    expect(await of('moderno')).toEqual(['vehicle.bus', 'Autobus']);
  }, 120_000);

  it('passa a orario, si ferma alla fermata, ci si sale e ci si siede, si riparte, si scende alla fermata dopo', async () => {
    const { files, at } = await town([], ['net.road', 'net.street'], ONLY_LINE, 3, 'medievale');
    const k = await boot(files), K = inner(k);
    await planAll(k, square(at[0], at[1] - 1, 3));
    // The node of the ward the main road bends at, and its stops beside it.
    const S = k.config.chunkSize, main = K.netRoadsSeen(at[0] * S, at[1] * S, 54).flatMap((r) => [r.from, r.to]).find((e) => e.main)!;
    stand(k, main.x + 6, main.y + 6);
    await run(k, 4);
    const stops = stopsOf(k).filter((s) => Math.hypot(s.x - main.x, s.y - main.y) < 20);
    expect(stops.length).toBeGreaterThan(1);
    // What it says there: its two ways and in how long, the same when asked again.
    const post = stops[0], said: string[] = [];
    for (const e of ['ui:message', 'ui:dialog']) k.bus.on(e, ({ text }: { text: string }) => said.push(text));
    stand(k, post.x + 0.9, post.y);
    await run(k, 0.5);
    expect(k.actionsFor(post.id).map((a) => a.label)).toContain('Leggi la tabella delle corse');
    await k.perform(post.id, 'act:hours');
    expect(said.join(' ')).toMatch(/^Diligenza verso (est|sud|ovest|nord): la prossima corsa (adesso|fra)/);
    // It comes within its interval, and stands there with its doors open as long as its manifest says; it leaves at the hour written on the post, or a little late, never before. It has come in where
    // nobody sees it, and near enough to stay.
    const opened = new Map<Id, number>(), stood: number[] = [], late: number[] = [], born = new Map<Id, number>();
    const { near, unseen, line: hours } = JSON.parse(files['modules/sys.traffic/manifest.json']).singleton.traffic;
    let coach: Id | undefined, going = '';
    await run(k, 230, () => {
      for (const id of lineOf(k)) {
        const s = K.wheels.seen(id)!, o = road(k, id)!, p = k.ecs.get(id, 'pos'), w = k.wandererAt('me')!;
        if (!born.has(id)) born.set(id, Math.hypot(p.x - w.x, p.y - w.y));
        if (s.open && !opened.has(id)) opened.set(id, k.time);
        if (s.open || !opened.has(id)) continue;
        stood.push(k.time - opened.get(id)!), opened.delete(id);
        // Where the line ends it stands as long as somebody looks.
        if (!o.left) continue;
        const [x, y] = o.left.split(',').map(Number), wards = Math.floor(x / 72) + Math.floor(y / 72), at = o.way === 'e' || o.way === 's' ? hours.first + wards * hours.between : hours.back - wards * hours.between;
        late.push((((k.time - at) % hours.every) + hours.every) % hours.every);
      }
    });
    expect(stood.length).toBeGreaterThan(1);
    for (const s of stood) expect(s).toBeGreaterThan(8.9);
    for (const s of late) expect(s, late.map((v) => v.toFixed(0)).join(' ')).toBeLessThan(45);
    for (const d of born.values()) expect(d > unseen - 1 && d < near, d.toFixed(1)).toBe(true);
    // The next that stands at a stop: from beside it one gets on and is seated.
    for (let n = 0; n < 260 && coach === undefined; n++) {
      await run(k, 1);
      coach = lineOf(k).find((id) => K.wheels.seen(id)!.open);
    }
    expect(coach).toBeDefined();
    const v = K.rolling(coach!)!, h = v.pose.heading;
    going = K.wheels.moduleOf(coach!)!;
    expect(going).toBe('sys.traffic');
    // Its right, a step from its side.
    stand(k, v.pose.x - Math.cos(h) * (v.box[1] + 0.8), v.pose.y + Math.sin(h) * (v.box[1] + 0.8));
    await run(k, 0.2);
    expect(k.actionsFor(coach!)[0]).toMatchObject({ id: 'board', label: 'Sali', enabled: true });
    expect(k.actionsFor(coach!).some((a) => a.id === 'sit' || a.id === 'helm')).toBe(false);
    // Its menu opens wherever on it one clicks, at its far corner too.
    const menus: Array<{ id: Id; options: Array<{ label: string }> }> = [], { ox, oy } = k.carpet()!, side = v.box[1] - 0.3, back = v.box[2] + 0.4;
    k.bus.on('ui:actions', (m: (typeof menus)[number]) => menus.push(m));
    // Who waits at the post, facing it: E is for what has come, and for the post again once that is gone.
    const waits = stopsOf(k).sort((a, b) => Math.hypot(a.x - v.pose.x, a.y - v.pose.y) - Math.hypot(b.x - v.pose.x, b.y - v.pose.y))[0], to = Math.hypot(waits.x - v.pose.x, waits.y - v.pose.y);
    stand(k, waits.x + ((waits.x - v.pose.x) / to) * 0.8, waits.y + ((waits.y - v.pose.y) / to) * 0.8);
    await run(k, 0.1);
    expect(k.targetInFront(), `la palina a ${to.toFixed(1)}`).toBe(coach);
    await k.interact();
    expect(menus.splice(0)).toMatchObject([{ id: coach }]);
    k.ecs.get(coach!, 'vehicle').run = 'shut';
    expect(k.targetInFront()).toBe(waits.id);
    k.ecs.get(coach!, 'vehicle').run = 'open';
    stand(k, v.pose.x - Math.cos(h) * (v.box[1] + 0.8), v.pose.y + Math.sin(h) * (v.box[1] + 0.8));
    await run(k, 0.1);
    expect(k.contextAt(v.pose.x + Math.cos(h) * side + Math.sin(h) * back - ox, v.pose.y - Math.sin(h) * side + Math.cos(h) * back - oy)).toBe(true);
    expect(menus).toMatchObject([{ id: coach }]);
    expect(menus[0].options.map((o) => o.label).join(' ')).toContain('Sali');
    k.carpet()!.active = true;
    await k.perform(coach!, 'board');
    expect(k.aboard()).toBe(coach);
    expect(k.postureOf(k.wandererEntity)).toMatchObject({ kind: 'sit', seated: true });
    // Nobody but who drives it holds its reins.
    expect(k.actionsFor(coach!).find((a) => a.id === 'helm')).toMatchObject({ enabled: false });
    // It leaves with them, and no one gets off while it goes.
    const from = { ...v.pose };
    let moving = 0, off = false, far = 0, apart = 0;
    for (let n = 0; n < 200 && !(moving && K.wheels.seen(coach!)?.open); n++)
      await run(k, 1, () => {
        const s = K.wheels.seen(coach!)!, p = K.rolling(coach!)!.pose, w = k.wandererAt('me')!;
        if (s.v > 1 && !moving++) off = k.actionsFor(coach!).find((a) => a.id === 'over')!.enabled;
        far = Math.max(far, Math.hypot(p.x - from.x, p.y - from.y));
        apart = Math.max(apart, awayFrom(v.box, p, w.x, w.y));
      });
    expect(moving).toBeGreaterThan(0);
    expect(off).toBe(false);
    expect(apart).toBeLessThan(0.2);
    expect(far).toBeGreaterThan(20);
  }, 900_000);
});

/** The same roads, those that meet at a crossing (`key`) in pieces of two tiles, as a way of the field is made: where two of them meet is no crossing. */
const inPieces = (roads: Road[], key: string, x: number, y: number, r: number): Road[] =>
  roads
    .flatMap((q) => {
      const a = q.points[0], b = q.points[q.points.length - 1], n = q.points.length === 2 && (q.from.key === key || q.to.key === key) ? Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / 2) : 1;
      const at = (i: number) => ({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n }), end = (i: number): End => (i === 0 ? q.from : i === n ? q.to : { key: `${q.id}#${i}`, ...at(i), here: true });
      return n < 2 ? [q] : Array.from({ length: n }, (_, i) => ({ ...q, id: `${q.id}#${i}`, from: end(i), to: end(i + 1), points: [at(i), at(i + 1)] }));
    })
    .filter(({ points: p }) => p.some((c, i) => i && ((d) => d <= r)(((a, l) => ((t) => Math.hypot(a.x + (c.x - a.x) * t - x, a.y + (c.y - a.y) * t - y))(Math.max(0, Math.min(1, ((x - a.x) * (c.x - a.x) + (y - a.y) * (c.y - a.y)) / (l * l)))))(p[i - 1], Math.hypot(c.x - p[i - 1].x, c.y - p[i - 1].y)))));

describe('altri mondi, altri numeri (T839)', () => {
  it('una strada fatta di tanti pezzi è una strada sola: chi va arriva all’incrocio dopo', async () => {
    const { files, at } = await town();
    const k = await boot(files), K = inner(k), seen = K.netRoadsSeen.bind(K);
    await planAll(k, square(at[0], at[1], 3));
    stand(k, at[0] * k.config.chunkSize + 2, at[1] * k.config.chunkSize + 2);
    k.tick(1 / 30);
    const node = crossing(k, k.carpet()!.ox, k.carpet()!.oy), before = new Map<Id, boolean>(), lost = new Set<Id>();
    const met = seen(node.x, node.y, 0.5), key = [met[0].from, met[0].to].find((e) => Math.hypot(e.x - node.x, e.y - node.y) < 0.1)!.key;
    expect(Math.min(...met.map((r) => Math.hypot(r.points[1].x - r.points[0].x, r.points[1].y - r.points[0].y)))).toBeGreaterThan(17);
    K.netRoadsSeen = (x, y, r) => inPieces(seen(x, y, r), key, x, y, r);
    let through = 0, long = 0;
    await run(k, 120, () => {
      // One its module has just let go is a rider till the next tick.
      for (const id of K.wheels.ids().filter((e) => k.ecs.has(e, 'pos'))) {
        const p = k.ecs.get(id, 'pos'), inside = Math.max(Math.abs(p.x - node.x), Math.abs(p.y - node.y)) < node.wide, o = road(k, id);
        if (inside && before.get(id) === false) through++;
        before.set(id, inside);
        // Nobody gives up between two of its pieces.
        if (o?.stays !== undefined && Math.hypot(p.x - node.x, p.y - node.y) < 16) lost.add(id);
        long = Math.max(long, ...K.wheels.courses(id).map((c) => c.len));
      }
    });
    expect(long).toBeGreaterThan(16);
    expect(through).toBeGreaterThan(1);
    expect([...lost]).toEqual([]);
  }, 600_000);

  it('ciò che scrive il manifest non passa i tetti del kernel, e in un mondo senza strade per le ruote non viene nessuno', async () => {
    // As many as one likes, and near: the world has room for sixteen that go by themselves.
    const crowd = await town(['bicycle', 'motorbike'], ['net.road', 'net.street'], { most: 99, near: 54, unseen: 8, hours: { dawn: 1, day: 1, dusk: 1, night: 1 }, themes: [{ id: 'moderno', most: 60, one: 6 }] });
    const k = await boot(crowd.files), K = inner(k);
    await planAll(k, square(crowd.at[0], crowd.at[1], 3));
    stand(k, crowd.at[0] * k.config.chunkSize + 2, crowd.at[1] * k.config.chunkSize + 2);
    let most = 0, living = 0;
    await run(k, 60, () => {
      most = Math.max(most, K.wheels.size);
      living = Math.max(living, k.ecs.query('on_road').length);
    });
    expect(most).toBeGreaterThan(8);
    expect(most).toBeLessThanOrEqual(LUA_LIMITS.roads.vehicles.value);
    // Whoever did not come in leaves nothing behind: neither a vehicle nor who would have driven it.
    expect(living).toBeLessThanOrEqual(LUA_LIMITS.roads.vehicles.value);
    expect(k.ecs.query('drives').length).toBeLessThanOrEqual(k.ecs.query('on_road').length);
    // Only a railway and paths: no wheels.
    const none = await town(['car', 'bicycle'], ['net.rail']);
    const w = await boot(none.files);
    await planAll(w, square(none.at[0], none.at[1], 2));
    stand(w, none.at[0] * w.config.chunkSize + 2, none.at[1] * w.config.chunkSize + 2);
    await run(w, 20);
    expect(inner(w).netRoadsSeen(none.at[0] * 18, none.at[1] * 18, 54)).toEqual([]);
    expect(w.ecs.query('on_road')).toEqual([]);
    expect(w.faults.list()).toEqual([]);
  }, 600_000);
});
