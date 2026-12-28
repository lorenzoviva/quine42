// T828: the rails drawn whole. Pure (`railHeights`, src/render/terrainmesh.ts): where the track climbs a level the rails slope to it before
// the higher tile, over two tiles, through the vertices of its pieces, never under the floor they lie on; where the line is level they lie on
// the floor as before, to the bit. On places the kernel laid: every rail drawn goes on into the next one at the same point and the same
// height, from piece to piece and from place to place, on a railway and in the tunnels and the stations of an underground railway, round its
// arcs; nothing ends but where the track does, a switch opens its blades or a seat of the ground is in its bore.
import { describe, expect, it } from 'vitest';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { memoryStore } from '../src/kernel/repo';
import { LEVEL } from '../src/kernel/network';
import { arcPiece, straightPiece, type TrackPiece } from '../src/kernel/track';
import { UNDER_KINDS } from '../src/kernel/netunder';
import { BORE_CLEAR } from '../src/kernel/seatworks';
import { CUT_ABOVE, inCutDisc } from '../src/kernel/underground';
import { rgbOf } from '../src/render/materials';
import { buildCut, chunkInput } from '../src/render/terrain';
import { RAIL_RAMP, STEEL, chunkArrays, inputSource, railHeights, railPoint, stretchesOf, type RailPiece } from '../src/render/terrainmesh';
import { wateredFiles } from './idrografia-mondo';
import { WORKS } from '../src/kernel/worldnet';
import { netsOf, planAll, townSite, withGrid, withNets, withTown } from './reti-luoghi-criteri';
import { NoComplexes } from './reti-sottosuolo-criteri';

const S = 18;
/** The floor of a piece's own levels, as on the ground of a seat. */
const own = (_p: RailPiece, _x: number, _z: number, level: number): number => level * LEVEL;
const straight = (x0: number, x1: number, levels: number[], y = 0): TrackPiece => straightPiece('ground', x0, y, x1, y, levels)!;

describe('le quote delle rotaie (T828)', () => {
  it('dove la linea è piana stanno sul pavimento, uguali al bit', () => {
    const pieces = [straight(0, 18, [3]), straight(18, 36, [3]), arcPiece('ground', 36, 0, 42, 6, 36, 6, 3)!];
    for (const h of railHeights(pieces, own).values()) {
      expect(h.floor.every((f) => f === 3 * LEVEL)).toBe(true);
      expect(h.at.every((y) => y === 3 * LEVEL)).toBe(true);
    }
  });

  it('un gradino è una rampa di due caselle prima della casella alta, nei due versi; mai sotto il pavimento', () => {
    const levels = [3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 3, 3, 3, 3, 3, 3];
    const p = straight(0, 18, levels);
    const { floor, at } = railHeights([p], own).get(p.id)!;
    expect(at.length).toBe(stretchesOf(p) + 1);
    const y = (x: number) => at[x * 2] / LEVEL;
    expect([0, 4, 4.5, 5, 5.5, 6, 12, 12.5, 13, 13.5, 14, 18].map(y)).toEqual([3, 3, 3.25, 3.5, 3.75, 4, 4, 3.75, 3.5, 3.25, 3, 3]);
    floor.forEach((f, i) => {
      expect(at[i]).toBeGreaterThanOrEqual(f!);
      expect(at[i + 1]).toBeGreaterThanOrEqual(f!);
    });
    // No steeper than a level in its ramp, wherever the levels go.
    for (let i = 1; i < at.length; i++) expect(Math.abs(at[i] - at[i - 1])).toBeLessThanOrEqual(LEVEL / RAIL_RAMP / 2 + 1e-9);
  });

  it('fra due pezzi, un rettilineo e un arco, e oltre un pezzo più corto della rampa: la stessa quota al vertice', () => {
    const low = straight(0, 18, [2]), short = straight(18, 19, [2]), arc = arcPiece('ground', 19, 0, 25, 6, 19, 6, 3)!;
    const h = railHeights([low, short, arc], own);
    const end = (p: TrackPiece, last: boolean) => (last ? h.get(p.id)!.at.at(-1)! : h.get(p.id)!.at[0]) / LEVEL;
    expect([end(low, true), end(short, false), end(short, true), end(arc, false)]).toEqual([2.5, 2.5, 3, 3]);
    // The order they are given in, and who gives them, change nothing: a place and the one beside it have the same slope.
    const back = railHeights([arc, low, short], own);
    for (const p of [low, short, arc]) expect(back.get(p.id)).toEqual(h.get(p.id));
  });

  it('dove non si disegna niente non c’è una quota da raggiungere', () => {
    const p = straight(0, 6, [3, 3, 3, 9, 9, 9]);
    const { floor, at } = railHeights([p], (_p, _x, _z, level) => (level === 9 ? undefined : level * LEVEL)).get(p.id)!;
    expect(floor.slice(6).every((f) => f === undefined)).toBe(true);
    expect(at.slice(0, 7).every((y) => y === 3 * LEVEL)).toBe(true);
  });
});

/** The rails a place draws: of each bar of steel, the two ends of its top, in the middle of it. */
function rails(k: Kernel, ch: Chunk): Array<[number[], number[]]> {
  const solid = chunkArrays(inputSource(structuredClone(chunkInput(k, ch)))).solid;
  if (!solid) return [];
  const top = rgbOf(STEEL).map((v) => Math.fround(v * 1.08));
  const out: Array<[number[], number[]]> = [];
  const { position: p, color: c, normal: n } = solid;
  expect(p.some(Number.isNaN)).toBe(false);
  for (let v = 0; v < p.length / 3; v += 6) {
    if (n[v * 3 + 1] < 0.9 || top.some((x, i) => c[v * 3 + i] !== x)) continue;
    const at = (i: number) => [p[(v + i) * 3] + ch.cx * S, p[(v + i) * 3 + 1], p[(v + i) * 3 + 2] + ch.cy * S];
    const mid = (a: number[], b: number[]) => a.map((x, i) => (x + b[i]) / 2);
    // A quad is six vertices: a, b, c, a, c, d; the bar goes from the side a-b to the side c-d.
    const e: [number[], number[]] = [mid(at(0), at(1)), mid(at(2), at(5))];
    if (Math.abs(Math.hypot(at(0)[0] - at(1)[0], at(0)[2] - at(1)[2]) - 0.09) < 1e-3) out.push(e);
  }
  return out;
}

/** The ends of the rails of some places that go on into no other rail (at the same point and height), and how many rails there are, how many slope. */
function loose(k: Kernel, places: ReadonlyArray<readonly [number, number]>): { ends: number[][]; bars: number; sloped: number } {
  const all = places.flatMap(([x, y]) => rails(k, k.chunks.get(`${x},${y}`)!));
  const seen = new Map<string, number[][]>();
  const key = (p: number[], dx = 0, dz = 0) => `${Math.round(p[0] * 50) + dx},${Math.round(p[2] * 50) + dz}`;
  for (const bar of all) for (const e of bar) (seen.get(key(e)) ?? seen.set(key(e), []).get(key(e))!).push(e);
  const near = (e: number[]): number => {
    let n = 0;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const o of seen.get(key(e, dx, dz)) ?? []) if (Math.hypot(o[0] - e[0], o[2] - e[2]) < 0.02 && Math.abs(o[1] - e[1]) < 1e-3) n++;
    return n;
  };
  return { ends: all.flat().filter((e) => near(e) < 2), bars: all.length, sloped: all.filter(([a, b]) => Math.abs(a[1] - b[1]) > 1e-3).length };
}

const METRO: Record<string, Record<string, unknown>> = {
  'net.street': { rank: 3, route: 'grid', section: 'street', slope: 0.5, works: { bridge: 8 } },
  'net.metro': { rank: 6, level: 'deep', route: 'line', section: 'subway', station: 'station', slope: 0.125, radius: 6, every: 1, offset: -14 },
};

describe('le rotaie disegnate, di luogo in luogo (T828)', () => {
  it('la metropolitana di una città: nelle gallerie e nelle stazioni le due rotaie sono intere e continuano da un luogo all’altro', async () => {
    const seed = 42, R = 3;
    const base = wateredFiles('hills', seed);
    const town = townSite(await Kernel.boot({ files: base, store: memoryStore(), ai: new MockAiModels() }), 6, 2);
    const cfg = JSON.parse(base['universe.json']);
    let files: Record<string, string> = { ...base, 'universe.json': JSON.stringify({ ...cfg, setting: 'neapolis', ai: { ...cfg.ai, maxModels: 0 } }) };
    for (const [id, net] of Object.entries(METRO)) files[`modules/${id}/manifest.json`] = JSON.stringify({ id, name: id, kind: 'data', version: '0.1.0', description: id, net });
    files = withGrid(withTown(files, town, 2), 'village', 'every');
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks(), forms: new NoComplexes() });
    const places: Array<[number, number]> = [];
    for (let y = town[1] - R; y <= town[1] + R; y++) for (let x = town[0] - R; x <= town[0] + R; x++) places.push([x, y]);
    k.carpet()!.active = false;
    await planAll(k, places);
    const dug = places.filter(([x, y]) => k.chunks.get(`${x},${y}`)?.under?.lowerKind.some((v) => UNDER_KINDS[v - 1] === 'track'));
    expect(dug.length).toBeGreaterThan(6);
    expect(dug.some(([x, y]) => k.chunks.get(`${x},${y}`)!.under!.lowerKind.some((v) => UNDER_KINDS[v - 1] === 'platform'))).toBe(true);
    const { ends, bars, sloped } = loose(k, places);
    expect(bars).toBeGreaterThan(400);
    // Nothing of it is on the ground: the rails are the tunnels', and some of them climb.
    expect(places.every(([x, y]) => !k.trackIn(k.chunks.get(`${x},${y}`)!))).toBe(true);
    expect(sloped).toBeGreaterThan(0);
    const [x0, z0, x1, z1] = [(town[0] - R) * S, (town[1] - R) * S, (town[0] + R + 1) * S, (town[1] + R + 1) * S];
    const inside = ends.filter(([x, , z]) => x > x0 + 1 && z > z0 + 1 && x < x1 - 1 && z < z1 - 1);
    // An end is where its track ends: at a vertex only one piece comes to, or where the gallery gave way.
    const pieces = new Map(places.flatMap(([x, y]) => k.chunks.get(`${x},${y}`)!.track?.pieces ?? []).map((p) => [p.id, p]));
    const count = new Map<string, number>();
    for (const p of pieces.values()) for (const v of [p.from, p.to]) count.set(v, (count.get(v) ?? 0) + 1);
    const over = [...pieces.values()].flatMap((p) => [[p.from, 0] as const, [p.to, p.len] as const].filter(([v]) => count.get(v) === 1).map(([, s]) => railPoint(p, s)));
    const covered = (x: number, z: number) => [-0.3, 0.3].some((dx) => [-0.3, 0.3].some((dz) => !k.worksAt(Math.floor(x + dx), Math.floor(z + dz))?.under));
    expect(inside.filter(([x, , z]) => !over.some((o) => Math.hypot(o.x - x, o.z - z) < 1.5) && !covered(x, z))).toEqual([]);

    // Who stands on the track sees the tunnel go on out of the disc of the cut: over its mouth the earth, from the ground down to the vault and
    // no further (before, nothing: the sky between the ground and the rails).
    const towards = { x: 0, y: 1 } as const;
    let mouths = 0;
    for (const [cx, cy] of dug.slice(0, 4)) {
      const u = k.chunks.get(`${cx},${cy}`)!.under!;
      const i = u.lowerKind.findIndex((v) => UNDER_KINDS[v - 1] === 'track');
      const tile = { x: cx * S + (i % S), y: cy * S + Math.floor(i / S) }, cut = u.lower[i] * LEVEL + CUT_ABOVE;
      const mesh = buildCut(k, { cut, tile, around: true }, towards)!;
      const p = mesh.geometry.getAttribute('position').array;
      /** The lowest and the highest of the sides of the cut on the plane between two tiles. */
      const side = (x: number, z: number, dx: number, dz: number): [number, number] | undefined => {
        const ys: number[] = [];
        for (let q = 0; q < p.length; q += 18) {
          const vs = [0, 1, 2, 3, 4, 5].map((v) => [p[q + v * 3] + tile.x, p[q + v * 3 + 1], p[q + v * 3 + 2] + tile.y]);
          const on = vs.every(([vx, , vz]) => (dx ? Math.abs(vx - (dx > 0 ? x + 1 : x)) < 1e-3 && vz > z - 1e-3 && vz < z + 1 + 1e-3 : Math.abs(vz - (dz > 0 ? z + 1 : z)) < 1e-3 && vx > x - 1e-3 && vx < x + 1 + 1e-3));
          if (on) ys.push(...vs.map((v) => v[1]));
        }
        return ys.length ? [Math.min(...ys), Math.max(...ys)] : undefined;
      };
      for (let dy = -10; dy <= 10; dy++)
        for (let dx = -10; dx <= 10; dx++) {
          if (!inCutDisc(dx, dy, towards)) continue;
          const [x, z] = [tile.x + dx, tile.y + dy];
          const here = k.boreAt(x, z, cut);
          for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            if (here === undefined || inCutDisc(dx + ox, dy + oz, towards)) continue;
            const there = k.boreAt(x + ox, z + oz, cut);
            if (k.tileAt(x + ox, z + oz) === undefined) continue;
            const got = side(x, z, ox, oz);
            expect(got, `${x},${z} verso ${ox},${oz}`).toBeDefined();
            const floor = there !== undefined && Math.abs(there - here) <= 2 ? (there + BORE_CLEAR) * LEVEL : cut;
            expect(got![0]).toBeCloseTo(floor, 3);
            if (there !== undefined) mouths++;
          }
        }
    }
    expect(mouths).toBeGreaterThan(0);
  }, 600_000);

  it('il tunnel di una ferrovia a terra: nello scavo coperto le rotaie stanno sul suo pavimento e continuano fuori dai portali (T851)', async () => {
    const k = await Kernel.boot({ files: withNets(wateredFiles('true', 1337, 'western'), ['net.rail']), store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    const nets = netsOf(k);
    const places = new Map<string, [number, number]>();
    for (const s of nets.spansIn(-3, -3, 2, 2).filter((x) => x.net === 'net.rail' && x.made))
      s.corners!.slice(1).forEach(([x, y], n) => {
        const [ax, ay] = s.corners![n], b = { x: Math.min(ax, x), y: Math.min(ay, y), axis: (ay === y ? 0 : 1) as 0 | 1 };
        if (!nets.seatsOn(b).some((seat) => seat.net === 'net.rail' && [...seat.works].some((w) => WORKS[w] === 'tunnel'))) return;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) places.set(`${b.x + dx},${b.y + dy}`, [b.x + dx, b.y + dy]);
      });
    expect(places.size).toBeGreaterThan(0);
    k.carpet()!.active = false;
    const list = [...places.values()].slice(0, 60);
    await planAll(k, list);
    const { ends, bars } = loose(k, list);
    expect(bars).toBeGreaterThan(100);
    const bore = (x: number, z: number) => k.worksAt(Math.floor(x), Math.floor(z))?.bore;
    const under = list.flatMap(([x, y]) => rails(k, k.chunks.get(`${x},${y}`)!)).map(([a, b]) => a.map((v, i) => (v + b[i]) / 2)).filter(([x, , z]) => bore(x, z) !== undefined);
    expect(under.length).toBeGreaterThan(40);
    // On the floor of the dig, a ramp of the track at the most over it; never on the hill.
    for (const [x, y, z] of under) {
      expect(y).toBeGreaterThan(bore(x, z)! * LEVEL);
      expect(y).toBeLessThan((bore(x, z)! + 1) * LEVEL + 0.1);
      expect(k.groundAt(x, z) - y).toBeGreaterThan(1);
    }
    // No rail ends in the dig or at its mouth, but where the places looked at do.
    const here = (x: number, z: number) => [-1, 1].every((dx) => [-1, 1].every((dz) => places.has(`${Math.floor((x + dx) / S)},${Math.floor((z + dz) / S)}`)));
    expect(ends.filter(([x, , z]) => here(x, z) && [-0.6, 0.6].some((dx) => [-0.6, 0.6].some((dz) => bore(x + dx, z + dz) !== undefined)))).toEqual([]);
  }, 900_000);

  it('la ferrovia delle colline: le rotaie salgono senza gradini, anche dove passano da un luogo all’altro', async () => {
    const k = await Kernel.boot({ files: withNets(wateredFiles('hills', 42), ['net.rail']), store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    const places: Array<[number, number]> = [];
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) places.push([x, y]);
    k.carpet()!.active = false;
    await planAll(k, places);
    const { ends, bars, sloped } = loose(k, places);
    expect(bars).toBeGreaterThan(400);
    expect(sloped).toBeGreaterThan(8);
    const tracks = places.flatMap(([x, y]) => k.trackIn(k.chunks.get(`${x},${y}`)!) ?? []);
    const pieces = new Map(tracks.flatMap((t) => t.pieces).map((p) => [p.id, p]));
    const count = new Map<string, number>();
    for (const p of pieces.values()) for (const v of [p.from, p.to]) count.set(v, (count.get(v) ?? 0) + 1);
    const over = [...pieces.values()].flatMap((p) => [[p.from, 0] as const, [p.to, p.len] as const].filter(([v]) => count.get(v) === 1).map(([, s]) => railPoint(p, s)));
    const switches = tracks.flatMap((t) => t.switches);
    const [lo, hi] = [-4 * S + 1, 5 * S - 1];
    const left = ends.filter(([x, , z]) => x > lo && z > lo && x < hi && z < hi && !over.some((o) => Math.hypot(o.x - x, o.z - z) < 1.5) && !switches.some((s) => Math.hypot(s.x - x, s.y - z) < 2.5));
    expect(left).toEqual([]);
  }, 600_000);
});
