// T740 (C18 of the chain of docs/design/catena-delle-scale.md §§ 6.3, 8.2): the nets over the ground and the proof of the primitive.
//   - a line of pylons (`net.power`, the seed's kind of `neapolis`) across eight places: its spans over the ground, a body walks under them
//     (rule 10), its masts every nine tiles of the world on the two sides of the border, walls on the ground, the same in the two places;
//   - the pneumatic tubes of the author's example (D5 of T679) written as a module of the universe alone (`lab/banco/reti-aeree/tubi/`: a
//     kind of net and a mouth with its Lua, no code of the kernel knows a tube), on a town seen before it had any net: the works sites raise
//     the masts and then the tubes, nothing built changes, and who enters a mouth comes out of another.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { LEVEL } from '../src/kernel/relief';
import { AERIAL_CLEAR, NO_WORK } from '../src/kernel/seatworks';
import { borderPlaces, type Border } from '../src/kernel/worldnet';
import { netPremisesOf } from '../src/kernel/netgenesis';
import { bundledFiles } from '../src/kernel/bundle';
import { readPlanWorks, readLand } from '../src/kernel/netsite';
import { wateredFiles } from './idrografia-mondo';
import { netsOf, planAll, townSite, withGrid, withTown } from './reti-luoghi-criteri';

type Files = Record<string, string>;
const boot = (files: Files, chunks = new MemoryChunks()) => Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks });
const square = (cx: number, cy: number, r: number): Array<[number, number]> => {
  const out: Array<[number, number]> = [];
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) out.push([x, y]);
  return out;
};
type Inner = { advanceWorks(ch: Chunk): boolean; prepareNets(): Promise<void>; rideTick(dt: number): void };
const inner = (k: Kernel) => k as unknown as Inner;

/** The files of the module of the pneumatic tubes, as a universe holds them (`modules/…`). */
const TUBI = path.join(__dirname, '..', 'lab', 'banco', 'reti-aeree', 'tubi');
function tubiFiles(): Files {
  const out: Files = {};
  const walk = (dir: string, rel: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) walk(path.join(dir, e.name), `${rel}${e.name}/`);
      else out[`${rel}${e.name}`] = readFileSync(path.join(dir, e.name), 'utf8').replace(/\r\n/g, '\n');
    }
  };
  walk(path.join(TUBI, 'modules'), 'modules/');
  return out;
}

/** A universe with the seed's line of pylons of `neapolis` as one of its modules. */
function withPower(files: Files): Files {
  const power = netPremisesOf(bundledFiles, 'neapolis').seed.find((s) => s.id === 'net.power');
  if (!power) throw new Error('il seme di neapolis non ha l’elettrodotto');
  return { ...files, 'modules/net.power/manifest.json': JSON.stringify({ id: power.id, name: power.name, kind: 'data', version: '0.1.0', description: power.name, net: power.net }, null, 2) + '\n' };
}

/** The borders of a route corner by corner. */
function bordersOf(corners: ReadonlyArray<readonly [number, number]>): Border[] {
  const out: Border[] = [];
  for (let k = 0; k + 1 < corners.length; k++) {
    const [x0, y0] = corners[k], [x1, y1] = corners[k + 1];
    out.push(y0 === y1 ? { x: Math.min(x0, x1), y: y0, axis: 0 } : { x: x0, y: Math.min(y0, y1), axis: 1 });
  }
  return out;
}

/** The tile of a place beside a border, at `t` along it, `k` tiles in (the place `(cx, cy)` is one of the border's two). */
function tileBeside(b: Border, cx: number, cy: number, t: number, k: number, S: number): number {
  if (b.axis === 0) return (cy === b.y ? k : S - 1 - k) * S + t;
  return t * S + (cx === b.x ? k : S - 1 - k);
}

describe('le reti aeree (T740)', () => {
  it('il filo: campate e sostegni letti senza fidarsi, andata e ritorno; un corpo passa sotto una campata alta, non sotto una bassa', async () => {
    const { readWorks, worksView, spanTooLow, hasWork } = await import('../src/kernel/seatworks');
    const S = 18;
    const w = readWorks({ s: { '5': 60, '6': 61 }, m: { '23': 60 }, t: { '5': 'q' } }, S)!;
    expect([w.spans, w.masts, w.decks, w.bores]).toEqual([2, 1, 0, 0]);
    expect(String.fromCodePoint(w.top[5])).toBe('q');
    expect(readWorks(worksView(w), S)).toEqual(w);
    for (const junk of [{ s: { '-1': 3 } }, { s: { '1.5': 2 } }, { s: { '400': 1 } }, { s: { '3': 99999 } }, { m: { '3': '7' } }, { m: [3] }]) expect(readWorks(junk, S)).toBeUndefined();
    // Under a span over the head nothing stops a body; one the ground rose under stops it; a tile of a span or a mast is a work a body meets.
    expect(spanTooLow(w, 5, 60 - AERIAL_CLEAR)).toBe(false);
    expect(spanTooLow(w, 5, 59)).toBe(true);
    expect([hasWork(w, 5), hasWork(w, 23), hasWork(w, 0)]).toEqual([true, true, false]);
  });

  it('una linea di tralicci su otto luoghi: le campate sopra un corpo, i sostegni ogni nove caselle sui due lati del confine, muri a terra', async () => {
    const seed = 1337;
    const k = await boot(withPower(wateredFiles('hills', seed)));
    const S = k.config.chunkSize;
    const nets = netsOf(k);
    // The line along the row of wards −3: its spans one after the other, the borders of eight places at least.
    const spans = nets.spansIn(-3, -3, 3, -3).filter((s) => s.net === 'net.power' && s.d === 0 && s.made && s.corners).sort((a, b) => a.i - b.i);
    const borders: Border[] = [];
    for (const s of spans) {
      if (borders.length >= 8) break;
      borders.push(...bordersOf(s.corners!));
    }
    expect(borders.length, 'confini della linea').toBeGreaterThanOrEqual(8);
    const places = new Map<string, [number, number]>();
    for (const b of borders) for (const [cx, cy] of borderPlaces(b)) places.set(`${cx},${cy}`, [cx, cy]);
    await planAll(k, [...places.values()]);
    expect(k.faults.list()).toEqual([]);
    let spanTiles = 0, masts = 0, under = 0, gantries = 0;
    for (const b of borders) {
      const [p, q] = borderPlaces(b);
      const sides = [p, q].map(([cx, cy]) => ({ cx, cy, ch: k.chunks.get(`${cx},${cy}`) as Chunk }));
      for (const { ch } of sides) expect(ch?.works?.spans, `${ch?.key}: le campate`).toBeGreaterThan(0);
      const along0 = b.axis === 0 ? b.x * S : b.y * S;
      for (let t = 0; t < S; t++) {
        const at = sides.map(({ cx, cy, ch }) => ({ cx, cy, ch, i: tileBeside(b, cx, cy, t, 0, S) }));
        const spanned = at.filter(({ ch, i }) => ch.works!.span[i] !== NO_WORK);
        // Over the ground, a body under it: on both sides of the border at the same level (outside the squares of the nodes, where the line may turn).
        for (const { cx, cy, ch, i } of spanned) {
          spanTiles++;
          const x = cx * S + (i % S) + 0.5, y = cy * S + Math.floor(i / S) + 0.5;
          expect(ch.works!.span[i] - k.groundAt(x, y) / LEVEL, `${ch.key} casella ${i}: la campata sopra il suolo`).toBeGreaterThanOrEqual(AERIAL_CLEAR);
          // Nothing but the ground stops who passes under it.
          if (ch.works!.mast[i] === NO_WORK && k.palette[ch.tiles[i]]?.solid === false && k.palette[ch.tiles[i]]?.layer !== 'liquid' && k.bodyFree(x, y, 0.3)) under++;
        }
        if (spanned.length === 2) expect(spanned[0].ch.works!.span[spanned[0].i], `${b.axis}:${b.x},${b.y} casella ${t}: le due metà`).toBe(spanned[1].ch.works!.span[spanned[1].i]);
        // The masts: on the kerb of each side, every nine tiles of the world, walls on the ground.
        const legs = at.filter(({ cx, cy, ch }) => {
          for (let d = 0; d <= 6; d++) {
            const i = tileBeside(b, cx, cy, t, d, S);
            if (ch.works!.mast[i] !== NO_WORK) {
              masts++;
              const x = ch.cx * S + (i % S) + 0.5, y = ch.cy * S + Math.floor(i / S) + 0.5;
              expect(k.bodyFree(x, y, 0.3), `${ch.key} sostegno ${i}`).toBe(false);
              expect((((along0 + t) % 9) + 9) % 9, `${ch.key} sostegno ${i}: il passo`).toBe(0);
              return true;
            }
          }
          return false;
        });
        if (legs.length === 2) gantries++;
      }
    }
    expect(spanTiles).toBeGreaterThan(8 * 12);
    expect(masts, 'sostegni').toBeGreaterThanOrEqual(8);
    expect(gantries, 'tralicci a due gambe').toBeGreaterThanOrEqual(4);
    expect(under, 'caselle sotto le campate che un corpo attraversa').toBeGreaterThan(8 * 6);
    // The works of the places go to a thin client and come back the same.
    const ch = k.chunks.get([...places.keys()][0]) as Chunk;
    const { worksView, readWorks } = await import('../src/kernel/seatworks');
    const back = readWorks(JSON.parse(JSON.stringify(worksView(ch.works))), S)!;
    expect([...back.span]).toEqual([...ch.works!.span]);
    expect([...back.mast]).toEqual([...ch.works!.mast]);
  }, 600_000);

  it('i tubi pneumatici di sidera sono un modulo dell’universo: sulla terra vista salgono i sostegni e poi i tubi, niente di costruito cambia, si entra in una bocca e si esce da un’altra', async () => {
    // No code of the kernel knows a tube: the module is the universe's.
    const src = path.join(__dirname, '..', 'src');
    const words: string[] = [];
    const scan = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (e.isDirectory()) scan(path.join(dir, e.name));
        else if (/\.(ts|lua)$/.test(e.name) && /net\.tubi|tubi\.bocca|tub[oi] pneumatic|pneumatic tube/i.test(readFileSync(path.join(dir, e.name), 'utf8'))) words.push(e.name);
      }
    };
    scan(src);
    expect(words, 'il kernel non sa che cos’è un tubo pneumatico').toEqual([]);

    // A town of villages seen before it had any kind of net.
    const seed = 1337;
    const base = wateredFiles('hills', seed);
    const town = townSite(await boot(base));
    const store = new MemoryChunks();
    const plain = await boot(withGrid(withTown(base, town, 2), 'village', 'every'), store);
    const places = square(town[0], town[1], 2);
    await planAll(plain, places);
    const S = plain.config.chunkSize;
    // It receives the tubes: nothing else.
    const k = await boot({ ...plain.repo.working, ...tubiFiles() }, store);
    await planAll(k, places);
    await inner(k).prepareNets();
    expect(k.faults.list()).toEqual([]);
    expect(k.netKinds().map((n) => n.id)).toEqual(['net.tubi']);
    const said = JSON.parse(k.repo.working[Kernel.NETS_FILE]) as { land: Record<string, string> };
    const land = new Map(places.map(([cx, cy]) => [`${cx},${cy}`, readLand(said.land[`${cx},${cy}`], S)!]));
    const before = new Map(places.map(([cx, cy]) => {
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
      return [ch.key, { tiles: ch.tiles, lots: JSON.stringify(ch.lots), structures: k.ecs.query('structure', 'pos', 'chunk').filter((id) => k.ecs.get(id, 'chunk').key === ch.key).map((id) => JSON.stringify(k.ecs.get(id, 'pos'))).sort().join() }];
    }));
    let began = 0;
    for (const [cx, cy] of places) began += await k.decideWorks(cx, cy);
    expect(began, 'cantieri dei tubi').toBeGreaterThan(0);
    const revised = places.filter(([cx, cy]) => (k.chunks.get(`${cx},${cy}`) as Chunk).plan?.works);
    const advance = () => {
      let n = 0;
      for (const ch of k.chunks.values()) if (ch.stage === 'planned' && ch.plan?.works && inner(k).advanceWorks(ch)) n++;
      return n;
    };
    const count = (what: 'masts' | 'spans') => revised.reduce((n, [cx, cy]) => n + ((k.chunks.get(`${cx},${cy}`) as Chunk).works?.[what] ?? 0), 0);
    const day = k.daySeconds();
    // The fences (1): nothing stands yet. The bed (2): the masts rise. The seat (3): the tubes. The furniture (4): the mouths.
    advance();
    expect([count('masts'), count('spans')]).toEqual([0, 0]);
    k.time += day;
    advance();
    expect(count('masts'), 'sostegni alla seconda fase').toBeGreaterThan(0);
    expect(count('spans')).toBe(0);
    k.time += day;
    advance();
    expect(count('spans'), 'tubi alla terza fase').toBeGreaterThan(0);
    k.time += day;
    advance();
    for (const [cx, cy] of revised) expect(readPlanWorks((k.chunks.get(`${cx},${cy}`) as Chunk).plan!.works)!.parts.every((p) => p.stage === 4), `${cx},${cy}`).toBe(true);
    // Nothing built changes: the lots, the structures; a tile only where a mast stands on land the survey found free.
    for (const [cx, cy] of places) {
      const ch = k.chunks.get(`${cx},${cy}`) as Chunk;
      const was = before.get(ch.key)!;
      expect(JSON.stringify(ch.lots), `${ch.key} lotti`).toBe(was.lots);
      expect(k.ecs.query('structure', 'pos', 'chunk').filter((id) => k.ecs.get(id, 'chunk').key === ch.key).map((id) => JSON.stringify(k.ecs.get(id, 'pos'))).sort().join(), `${ch.key} strutture`).toBe(was.structures);
      for (let i = 0; i < S * S; i++) if (ch.tiles[i] !== was.tiles[i]) expect(ch.works?.mast[i] !== NO_WORK && land.get(ch.key)![i] === 1, `${ch.key} casella ${i}`).toBe(true);
      for (let i = 0; i < S * S; i++) if (ch.works && ch.works.mast[i] !== NO_WORK) expect(land.get(ch.key)![i], `${ch.key} sostegno ${i} su terra libera`).toBe(1);
    }
    // The mouths, furnished by the kernel on the spots at the foot of the masts (the kind's rule `pole`): the universe's module.
    const mouths = k.ecs.query('module', 'pos').filter((id) => k.ecs.get(id, 'module').id === 'tubi.bocca');
    expect(mouths.length, 'bocche').toBeGreaterThanOrEqual(2);

    // Who enters a mouth comes out of another: the universe's Lua asks the way and the ride, the kernel carries.
    const me = k.wandererEntity;
    let arrived = false, left = false, high = -Infinity;
    k.bus.on('net:arrived', (e: { id: number }) => {
      if (e.id === me) arrived = true;
    });
    k.bus.on('net:left', (e: { id: number }) => {
      if (e.id === me) left = true;
    });
    let from: number | undefined;
    for (const id of mouths) {
      const p = k.ecs.get(id, 'pos');
      // Beside it, where a body stands.
      const spot = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: Math.floor(p.x) + dx + 0.5, y: Math.floor(p.y) + dy + 0.5 })).find((q) => k.bodyFree(q.x, q.y, 0.3));
      if (!spot) continue;
      const w = k.wandererAt('me')!;
      const c = k.carpet()!;
      Object.assign(c, { ox: c.ox + spot.x - w.x, oy: c.oy + spot.y - w.y });
      k.wandererPos().z = k.groundAt(spot.x, spot.y);
      await k.perform(id, 'act:entra');
      if ((k as unknown as { rides: Map<number, unknown> }).rides.has(me)) {
        from = id;
        break;
      }
    }
    expect(from, 'una bocca da cui si entra').toBeDefined();
    const start = { ...k.wandererAt('me')! };
    for (let t = 0; t < 2000 && !arrived && !left; t++) {
      inner(k).rideTick(0.05);
      if (!arrived) high = Math.max(high, k.wandererPos().z! - k.groundAt(k.wandererAt('me')!.x, k.wandererAt('me')!.y));
    }
    expect({ arrived, left }).toEqual({ arrived: true, left: false });
    // In the tube, over the heads; out, on the ground, by another mouth.
    expect(high / LEVEL, 'in volo nel tubo').toBeGreaterThanOrEqual(AERIAL_CLEAR);
    const end = k.wandererAt('me')!;
    expect(Math.abs(k.wandererPos().z! - k.groundAt(end.x, end.y))).toBeLessThan(1e-6);
    expect(Math.hypot(end.x - start.x, end.y - start.y), 'il viaggio').toBeGreaterThan(4);
    const near = mouths.filter((id) => id !== from).map((id) => {
      const p = k.ecs.get(id, 'pos');
      return Math.hypot(p.x - end.x, p.y - end.y);
    });
    expect(Math.min(...near), 'accanto a un’altra bocca').toBeLessThan(8);
    expect(k.bodyFree(end.x, end.y, 0.3)).toBe(true);
    expect(k.faults.list()).toEqual([]);
  }, 900_000);
});
