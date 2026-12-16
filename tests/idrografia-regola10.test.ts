// T703 (ADR-0379): the rule 10 with the rivers, in worlds born with their hydrography. In a new Far West no fall of a river is swum up (the
// server's step and the walk of Lua alike), one goes down a fall only into deep water, and the kernel lays nothing beside a fall: no ford,
// no footbridge, no ramp behind it (D3 of the author: what lies behind a fall is reached climbing, or with the means). In a new world of the
// hills with its villages, and in the Far West as it is, every place people live in that a water divides has a ford or a footbridge, and the
// people pass on it.
import { describe, expect, it } from 'vitest';
import type { Kernel } from '../src/kernel/kernel';
import { fallsOf, frameOf } from '../src/kernel/hydro';
import { JUMP } from '../src/kernel/network';
import { DEEP_WATER } from '../src/kernel/course';
import { crossingOf, terrainPhysics } from '../src/kernel/nature';
import { LEVEL } from '../src/kernel/relief';
import { findRoute, ROUTE_BODY } from '../src/kernel/npc/route';
import { firstSheet, longRivers, placesOf, wateredWorld } from './idrografia-mondo';
import { asVillage, composing } from './world';

const S = 18;
type Tile = readonly [number, number];

const codeAt = (k: Kernel, x: number, y: number): string | undefined => k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`)?.tiles[(y - Math.floor(y / S) * S) * S + (x - Math.floor(x / S) * S)];
const swum = (k: Kernel, x: number, y: number) => crossingOf(k.palette[codeAt(k, x, y) ?? '']) === 'swim';
const levelOf = (k: Kernel, x: number, y: number) => Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL);
/** Deep water as the rule says it: the terrain's, or a bed `DEEP_WATER` levels under the surface. */
const deep = (k: Kernel, x: number, y: number) => {
  const t = k.palette[codeAt(k, x, y) ?? ''];
  const d = terrainPhysics(t).depth;
  return d === 'deep' || (d === 'shallow' && k.relief.level(x, y) - k.relief.bed(x, y) >= DEEP_WATER);
};

/** The wanderer's middle on a tile of the carpet, the carpet still, its real place at the middle of the circle. */
function standAt(k: Kernel, x: number, y: number): void {
  const c = k.carpet()!;
  c.active = false;
  const p = k.wandererPos();
  Object.assign(c, { ox: x - p.x, oy: y - p.y });
}
const tileOf = (k: Kernel): Tile => {
  const c = k.wandererCarpet();
  return [Math.floor(c.x), Math.floor(c.y)];
};

/** Every fall between two tiles of water side by side in the places given (across their borders too): the low tile and the high one. */
function fallsIn(k: Kernel, places: ReadonlyArray<readonly [number, number]>): Array<{ low: Tile; high: Tile }> {
  const out: Array<{ low: Tile; high: Tile }> = [];
  for (const [cx, cy] of places)
    for (let r = 0; r < S; r++)
      for (let c = 0; c < S; c++) {
        const x = cx * S + c, y = cy * S + r;
        if (!swum(k, x, y)) continue;
        for (const [nx, ny] of [[x + 1, y], [x, y + 1]] as const) {
          if (!k.chunks.get(`${Math.floor(nx / S)},${Math.floor(ny / S)}`)?.plan || !swum(k, nx, ny)) continue;
          const a = levelOf(k, x, y), b = levelOf(k, nx, ny);
          if (Math.abs(a - b) > JUMP) out.push(a < b ? { low: [x, y], high: [nx, ny] } : { low: [nx, ny], high: [x, y] });
        }
      }
  return out;
}

describe('la regola 10 coi fiumi in un Far West nuovo', () => {
  it('nessuna cascata si risale a nuoto, né col passo del server né col cammino; si scende solo nell’acqua profonda', async () => {
    const k = await wateredWorld('true', 1337, 'western');
    await k.planAhead(0, 0);
    const sheet = firstSheet(k);
    const f = frameOf(sheet);
    const place = (c: number): [number, number] => [f.px0 + Math.floor((c % f.n) / f.per), f.py0 + Math.floor(Math.floor(c / f.n) / f.per)];
    const near = new Map<string, [number, number]>();
    for (const x of fallsOf(sheet).filter((fl) => fl.high)) for (const p of [place(x.from), place(x.to)]) if (Math.hypot(p[0], p[1]) < 10) near.set(p.join(), p);
    expect(near.size).toBeGreaterThan(2);
    for (const [cx, cy] of near.values()) await k.planAhead(cx, cy);
    const falls = fallsIn(k, [...near.values()]);
    expect(falls.length).toBeGreaterThan(3);
    let down = 0, held = 0;
    for (const { low, high } of falls) {
      const [lx, ly] = low, [hx, hy] = high;
      // Up the fall, by the server's step: the middle of the body never comes onto the tile above.
      standAt(k, lx + 0.5, ly + 0.5);
      k.stepWanderer('me', { x: hx + 0.5, y: hy + 0.5 }, 1.5);
      expect(tileOf(k), `risalendo la cascata ${low} → ${high} (${levelOf(k, lx, ly)} → ${levelOf(k, hx, hy)})`).toEqual([lx, ly]);
      // By the walk of Lua (`world.free_real`), held toward it.
      standAt(k, lx + 0.5, ly + 0.5);
      const key = hx > lx ? 'right' : hx < lx ? 'left' : hy > ly ? 'down' : 'up';
      k.input.setHeld(key, true);
      for (let i = 0; i < 40; i++) k.tick(1 / 60);
      k.input.setHeld(key, false);
      expect(tileOf(k), `col cammino ${low} → ${high}`).not.toEqual([hx, hy]);
      // Down the fall: only into deep water.
      standAt(k, hx + 0.5, hy + 0.5);
      k.stepWanderer('me', { x: lx + 0.5, y: ly + 0.5 }, 1.5);
      const went = tileOf(k)[0] === lx && tileOf(k)[1] === ly;
      expect(went, `scendendo la cascata ${high} → ${low}, acqua profonda: ${deep(k, lx, ly)}`).toBe(deep(k, lx, ly));
      if (went) down++;
      else held++;
    }
    expect(held).toBeGreaterThan(0);
    void down;
  }, 300_000);

  it('accanto a una cascata il kernel non posa niente: né guado, né passerella, né rampa dietro di lei', async () => {
    const k = await wateredWorld('true', 7, 'western');
    await k.planAhead(0, 0);
    const sheet = firstSheet(k);
    const f = frameOf(sheet);
    const place = (c: number): [number, number] => [f.px0 + Math.floor((c % f.n) / f.per), f.py0 + Math.floor(Math.floor(c / f.n) / f.per)];
    const near = new Map<string, [number, number]>();
    for (const x of fallsOf(sheet).filter((fl) => fl.high)) for (const p of [place(x.from), place(x.to)]) if (Math.hypot(p[0], p[1]) < 12) near.set(p.join(), p);
    for (const [cx, cy] of near.values()) await k.planAhead(cx, cy);
    const falls = fallsIn(k, [...near.values()]);
    expect(falls.length).toBeGreaterThan(5);
    const kk = k as unknown as { crossingCodesOf(): { ford: string; footbridge: string }; layoutOf(ch: object, plan: object, path: string, quiet: boolean): { result: { grid: string[] } }; pathCode(): string };
    const codes = kk.crossingCodesOf();
    const crossing = (x: number, y: number) => [codes.ford, codes.footbridge].includes(codeAt(k, x, y) ?? '');
    for (const { low, high } of falls)
      for (const [x, y] of [low, high]) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) expect(crossing(x + dx, y + dy), `una traversata accanto alla cascata in ${x},${y}`).toBe(false);
    let behind = 0, stranded = 0;
    for (const [cx, cy] of near.values()) {
      const ch = k.chunks.get(`${cx},${cy}`)!;
      // The layout's tiles are the place's but for its crossings: no path is laid for the falls.
      const { result } = kk.layoutOf(ch, ch.plan!, kk.pathCode(), true);
      const tiles = ch.tiles;
      for (let i = 0; i < S * S; i++) if (tiles[i] !== result.grid.join('')[i] && !ch.plan!.edits?.[String(i)]) expect([codes.ford, codes.footbridge]).toContain(tiles[i]);
      // What lies behind a fall is kept as it is: no ramp goes there, no earth moved on it.
      const net = ch.network!;
      const ramped = new Set(net.ramps.flat());
      for (const e of net.enclaves.filter((x) => x.fall)) {
        behind++;
        expect(e.kept).toBe(true);
        for (const c of e.cells) {
          expect(ramped.has(c), `una rampa dietro la cascata in ${cx},${cy}`).toBe(false);
          expect(net.moved[c], `terra mossa dietro la cascata in ${cx},${cy}`).toBeUndefined();
        }
      }
      stranded += net.stranded.length;
    }
    expect(behind).toBeGreaterThan(0);
    // The falls strand nothing: what only they part from the network lies behind them (the seed 7 has one tile no ramp reached before).
    expect(stranded).toBeLessThanOrEqual(1);
  }, 300_000);
});

/**
 * In the places people live in among those given (a house, a person of the plan): on foot, as the people go (no swimming: the water stops
 * them), from the start of the place, everything the world gives as reachable there (the gates, the doors, the ways) that the network
 * reaches; and a way of the people over every crossing, from the land at one end to the land at the other. What was counted.
 */
function peoplePass(k: Kernel, places: ReadonlyArray<readonly [number, number]>): { lived: number; fords: number; bridges: number; crossedOn: number } {
  const kk = k as unknown as {
    crossingCodesOf(): { ford: string; footbridge: string };
    modules: Map<string, { manifest: { persona?: unknown } }>;
    layoutOf(ch: object, plan: object, path: string, quiet: boolean): { result: { start: number; mustReach: number[] } };
    pathCode(): string;
  };
  const codes = kk.crossingCodesOf();
  const path = kk.pathCode();
  expect(k.palette[codes.ford].name).toBe('guado');
  expect(k.palette[codes.footbridge].name).toBe('passerella');
  let lived = 0, fords = 0, bridges = 0, crossedOn = 0;
  for (const [cx, cy] of places) {
    const ch = k.chunks.get(`${cx},${cy}`)!;
    const people = ch.lots.length > 0 || ch.plan!.objects.some((o) => !!kk.modules.get(o.module)?.manifest.persona);
    if (!people) continue;
    lived++;
    const net = ch.network!;
    const x0 = cx * S, y0 = cy * S;
    if ([...ch.tiles].includes(codes.ford)) fords++;
    if ([...ch.tiles].includes(codes.footbridge)) bridges++;
    // The tiles, as the network reads them (a building's lot is walked: its walls are its model's): no swimming, within a step.
    const walked = (c: number, r: number) => c >= x0 && r >= y0 && c < x0 + S && r < y0 + S && k.palette[codeAt(k, c, r) ?? '']?.solid === false;
    // The ways of the people: what their body passes, the models too.
    const passable = (c: number, r: number) => c >= x0 && r >= y0 && c < x0 + S && r < y0 + S && k.free(c + 0.5, r + 0.5, ROUTE_BODY);
    const step = (c: number, r: number, nc: number, nr: number) => !k.riseOnStep(c, r, nc, nr);
    const { result } = kk.layoutOf(ch, ch.plan!, path, true);
    const targets = [...result.mustReach, ...[...Array(S * S).keys()].filter((i) => ch.tiles[i] === path)];
    const start = result.start;
    expect(net.reach[start]).toBe(1);
    const from: Tile = [x0 + (start % S), y0 + Math.floor(start / S)];
    const seen = new Set<string>([from.join()]);
    const q: Tile[] = [from];
    for (let h = 0; h < q.length; h++) {
      const [c, r] = q[h];
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const n: Tile = [c + dc, r + dr];
        if (seen.has(n.join()) || !walked(n[0], n[1]) || !step(c, r, n[0], n[1])) continue;
        seen.add(n.join());
        q.push(n);
      }
    }
    for (const i of targets) {
      if (!net.reach[i] || !walked(x0 + (i % S), y0 + Math.floor(i / S))) continue;
      expect(seen.has(`${x0 + (i % S)},${y0 + Math.floor(i / S)}`), `${cx},${cy}: la casella ${i} si raggiunge solo a nuoto`).toBe(true);
    }
    for (const code of [codes.ford, codes.footbridge]) {
      const at = [...ch.tiles].findIndex((t) => t === code);
      if (at < 0) continue;
      const c = x0 + (at % S), r = y0 + Math.floor(at / S);
      // Its two ends along the axis it runs on (the longer run of its tiles), each the land just past it.
      const endOf = (dc: number, dr: number): { at: Tile; run: number } => {
        let x = c, y = r, run = 0;
        while (codeAt(k, x, y) === code) (x += dc), (y += dr), run++;
        return { at: [x, y], run };
      };
      const axes = [[endOf(1, 0), endOf(-1, 0)], [endOf(0, 1), endOf(0, -1)]].sort((a, b) => b[0].run + b[1].run - (a[0].run + a[1].run));
      const ends = axes[0].map((e) => e.at);
      if (!ends.every(([x, y]) => k.palette[codeAt(k, x, y) ?? '']?.solid === false && passable(x, y))) continue;
      const land = ends;
      const way = findRoute(land[0], land[1], passable, step);
      expect(way, `${cx},${cy}: nessuna via sulla traversata ${code}`).toBeDefined();
      expect(way!.some(([x, y]) => codeAt(k, x, y) === code)).toBe(true);
      crossedOn++;
    }
  }
  return { lived, fords, bridges, crossedOn };
}

describe('i guadi e le passerelle in un mondo nuovo', () => {
  it('nelle colline coi borghi ogni luogo abitato che un’acqua divide ha un guado o una passerella, e le persone passano', async () => {
    const k = await wateredWorld('hills', 1337);
    composing(k, undefined, (p, cx, cy) => (cx === 0 && cy === 0 ? p : asVillage(p)));
    await k.planAhead(0, 0);
    const sheet = firstSheet(k);
    const places = [...new Map(longRivers(sheet).slice(0, 4).flatMap((rv) => placesOf(sheet, rv)).map((p) => [p.join(), p])).values()];
    for (const [cx, cy] of places) await k.planAhead(cx, cy);
    const got = peoplePass(k, places);
    expect(got.lived).toBeGreaterThan(3);
    expect(got.bridges).toBeGreaterThan(0);
    expect(got.crossedOn).toBeGreaterThan(0);
  }, 300_000);

  it('in un Far West nuovo, com’è, le locande divise da un ruscello hanno il loro guado, e le persone passano', async () => {
    const k = await wateredWorld('true', 1337, 'western');
    await k.planAhead(0, 0);
    const sheet = firstSheet(k);
    const places = [...new Map(longRivers(sheet).slice(0, 6).flatMap((rv) => placesOf(sheet, rv)).map((p) => [p.join(), p])).values()];
    for (const [cx, cy] of places) await k.planAhead(cx, cy);
    const got = peoplePass(k, places);
    expect(got.lived).toBeGreaterThan(1);
    expect(got.fords).toBeGreaterThan(0);
    expect(got.crossedOn).toBeGreaterThan(0);
  }, 300_000);
});
