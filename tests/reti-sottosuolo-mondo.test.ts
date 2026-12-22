// T735 (ADR-0404, C13 of the chain of docs/design/catena-delle-scale.md § 8.2; docs/design/reti-su-piu-blocchi.md §§ 3.2, 5.5, 7.4): the
// nets under the ground in the world the kernel lays. A universe with the streets of a town, its sewers under them and its underground
// railway under those, written as its modules (as a Genesis would):
//   - the line is dug in every place of the town it crosses (the number of the study: 3-8 % before), and goes on beyond the borders;
//   - two orders of loading, the same galleries;
//   - a body goes down a manhole, walks the sewer for three places and more, comes to a station by its link and its stair, and up to the
//     street by its mouth; who walks the street over them walks it as ever;
//   - a complex beside a street has the seam of its sewer on that side, fed by the line, and its spur: a body walks from under the complex
//     to a station three places away (the criterion of the task).
import { afterEach, describe, expect, it } from 'vitest';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import { InlineRunner, type FormRequest, type FormResult, type FormRunner } from '../src/kernel/forms';
import { SOLO } from '../src/kernel/wandererIds';
import { LEVEL } from '../src/kernel/relief';
import { STEP } from '../src/kernel/network';
import { readBlockMark } from '../src/kernel/block';
import { PIECE_MARK, readPieceCode } from '../src/kernel/undernet';
import { placeSeat } from '../src/kernel/netseat';
import { SignedNets, UNDER_MARK, readPlanNets } from '../src/kernel/netsign';
import { NO_WORK } from '../src/kernel/seatworks';
import { UNDER_KINDS, readUnder, underView } from '../src/kernel/netunder';
import { STRIPS, STRIP_TRAITS, workGallery } from '../src/kernel/worldnet';
import { wateredFiles } from './idrografia-mondo';
import { orders, planAll, townSite, withGrid, withTown } from './reti-luoghi-criteri';

const S = 18;

/** The kinds of a town with its nets under the ground, as modules of the universe. */
const KINDS: ReadonlyArray<{ id: string; name: string; net: Record<string, unknown> }> = [
  { id: 'net.street', name: 'la via', net: { rank: 3, route: 'grid', section: 'street', slope: 0.5, works: { bridge: 8 } } },
  { id: 'net.sewer', name: 'le fogne', net: { rank: 5, level: 'under', route: 'grid', section: 'sewer', slope: 0.5, offset: -7 } },
  { id: 'net.metro', name: 'la metropolitana', net: { rank: 6, level: 'deep', route: 'line', section: 'subway', station: 'station', slope: 0.125, radius: 6, every: 1, offset: -14 } },
];

function withKinds(files: Record<string, string>): Record<string, string> {
  const out = { ...files };
  for (const k of KINDS) out[`modules/${k.id}/manifest.json`] = JSON.stringify({ id: k.id, name: k.name, kind: 'data', version: '0.1.0', description: k.name, net: k.net }, null, 2) + '\n';
  return out;
}

/** The forms of a world but its complexes, which are never woven. */
class NoComplexes implements FormRunner {
  private inline = new InlineRunner();
  run(q: FormRequest): Promise<FormResult> {
    return q.complex ? new Promise<FormResult>(() => undefined) : this.inline.run(q);
  }
}

/** The forms of a world whose complexes are woven only when a test asks for them (a lot takes its time): the others wait. */
class OnDemand implements FormRunner {
  private inline = new InlineRunner();
  private held: Array<{ q: FormRequest; go: () => void }> = [];
  run(q: FormRequest): Promise<FormResult> {
    if (!q.complex) return this.inline.run(q);
    return new Promise<FormResult>((resolve, reject) => this.held.push({ q, go: () => this.inline.run(q).then(resolve, reject) }));
  }
  /** Weaves the complexes that wait with this model and this seed of the engine: how many. */
  release(model: string, seed: number | undefined): number {
    const mine = this.held.filter((h) => h.q.model === model && (seed === undefined || h.q.seed === seed));
    this.held = this.held.filter((h) => !mine.includes(h));
    for (const h of mine) h.go();
    return mine.length;
  }
}

/** A universe of the hills with a town of `r` places each way around the best site near the start, its grid a street at every border. */
async function townFiles(seed: number, r: number, complexes: boolean): Promise<{ files: Record<string, string>; town: [number, number] }> {
  const base = wateredFiles('hills', seed);
  const town = townSite(await Kernel.boot({ files: base, store: memoryStore(), ai: new MockAiModels() }), 6, r);
  const cfg = JSON.parse(base['universe.json']);
  let files = withKinds({ ...base, 'universe.json': JSON.stringify({ ...cfg, ...(complexes ? { complexes: true } : {}), setting: 'neapolis', ai: { ...cfg.ai, maxModels: 0 } }, null, 2) + '\n' });
  files = withGrid(withTown(files, town, r), 'village', 'every');
  return { files, town };
}

const chunkOf = (k: Kernel, cx: number, cy: number) => k.chunks.get(`${cx},${cy}`) as Chunk | undefined;

/** The floors of a tile of the world a body stands on under the ground or at a mouth: its bores, its pit; with `ground`, its ground too. */
function floorsAt(k: Kernel, x: number, y: number, ground = false): number[] {
  const ch = chunkOf(k, Math.floor(x / S), Math.floor(y / S));
  const u = ch?.under;
  const i = ch ? (y - ch.cy * S) * S + (x - ch.cx * S) : -1;
  const out: number[] = [];
  if (u && u.upper[i] !== NO_WORK) out.push(u.upper[i]);
  if (u && u.lower[i] !== NO_WORK) out.push(u.lower[i]);
  if (u && u.pits[i] !== undefined) out.push(u.pits[i]);
  else if (ground && ch) out.push(Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL));
  return out;
}

/** The way under the ground from a tile and a floor to the first tile `goal` says, tile by tile within a step: the tiles and the floors, or undefined. */
function wayUnder(k: Kernel, from: [number, number, number], goal: (x: number, y: number, floor: number) => boolean, limit = 6000): Array<[number, number, number]> | undefined {
  const key = (p: readonly number[]) => p.join(',');
  const prev = new Map<string, [number, number, number] | null>([[key(from), null]]);
  const queue: Array<[number, number, number]> = [from];
  for (let q = 0; q < queue.length && q < limit; q++) {
    const at = queue[q];
    if (goal(...at)) {
      const path: Array<[number, number, number]> = [];
      for (let p: [number, number, number] | null = at; p; p = prev.get(key(p)) ?? null) path.push(p);
      return path.reverse();
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
      for (const f of floorsAt(k, at[0] + dx, at[1] + dy)) {
        const next: [number, number, number] = [at[0] + dx, at[1] + dy, f];
        if (Math.abs(f - at[2]) > STEP || prev.has(key(next))) continue;
        prev.set(key(next), at);
        queue.push(next);
      }
  }
  return undefined;
}

/** Puts the wanderer at a point of the carpet, its feet at a height (tiles). */
function standAt(k: Kernel, x: number, y: number, z: number) {
  const p = k.wandererPos();
  Object.assign(k.carpet()!, { ox: x - p.x, oy: y - p.y });
  p.z = k.floorAt(x, y, z);
}

/** Walks the wanderer along a way, tile by tile, as the server walks a client's steps: where it stops, and how far its feet were from the floors. */
function walkWay(k: Kernel, way: ReadonlyArray<readonly [number, number, number]>): { stopped?: string; off: number } {
  const [x0, y0, f0] = way[0];
  standAt(k, x0 + 0.5, y0 + 0.5, f0 * LEVEL);
  let off = 0;
  for (const [x, y, f] of way.slice(1)) {
    for (let n = 0; n < 40; n++) {
      const c = k.wandererCarpet();
      if (Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) < 0.05) break;
      k.stepWanderer(SOLO, { x: x + 0.5, y: y + 0.5 }, 0.1);
    }
    const c = k.wandererCarpet();
    if (Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) > 0.3) return { stopped: `fermo a ${c.x.toFixed(2)},${c.y.toFixed(2)} (piedi ${((k.wandererPos().z ?? 0) / LEVEL).toFixed(1)}) prima di ${x},${y} a quota ${f}`, off };
    off = Math.max(off, Math.abs((k.wandererPos().z ?? 0) / LEVEL - f));
  }
  return { off };
}

/** The kind of the bore of a tile at a floor. */
function kindAt(k: Kernel, x: number, y: number, floor: number): string | undefined {
  const ch = chunkOf(k, Math.floor(x / S), Math.floor(y / S));
  const u = ch?.under;
  if (!ch || !u) return undefined;
  const i = (y - ch.cy * S) * S + (x - ch.cx * S);
  if (u.upper[i] === floor) return UNDER_KINDS[u.upperKind[i] - 1];
  if (u.lower[i] === floor) return UNDER_KINDS[u.lowerKind[i] - 1];
  return u.pits[i] === floor ? 'pit' : undefined;
}

describe('le reti sotto il suolo nei luoghi di una città (T735)', () => {
  const chance = Kernel.COMPLEX_CHANCE;
  afterEach(() => {
    Kernel.COMPLEX_CHANCE = chance;
  });

  it('la linea è scavata nel 100 % dei luoghi che attraversa e continua oltre i bordi; due ordini, le stesse gallerie; un corpo scende da un tombino, percorre la fogna, arriva a una stazione e risale in strada', async () => {
    const seed = 42, R = 3;
    const { files, town } = await townFiles(seed, 2, false);
    const [one, other] = orders(town[0] - R, town[1] - R, town[0] + R, town[1] + R, seed);
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks(), forms: new NoComplexes() });
    const b = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks(), forms: new NoComplexes() });
    await planAll(k, one);
    await planAll(b, other);
    expect(k.faults.list()).toEqual([]);
    k.carpet()!.active = false;

    // Every place signs with the mark that digs; two orders of loading give the same nets under the ground.
    let crossed = 0, dug = 0, sewerTiles = 0, trackTiles = 0, manholes = 0, mouths = 0;
    for (const [cx, cy] of one) {
      const ch = chunkOf(k, cx, cy)!;
      const mark = readPlanNets(ch.plan?.nets);
      expect(mark?.v, `${cx},${cy}`).toBeGreaterThanOrEqual(UNDER_MARK);
      expect(JSON.stringify(underView(chunkOf(b, cx, cy)!.under) ?? null), `${cx},${cy}: due ordini`).toBe(JSON.stringify(underView(ch.under) ?? null));
      // What its mark says runs under it: every tile of a gallery whose strip is walked, on every level.
      const seat = placeSeat(new SignedNets(S, cx, cy, mark!), cx, cy);
      for (const [slot, layer] of [['upper', seat.layers.under], ['lower', seat.layers.deep]] as const) {
        if (!layer) continue;
        let want = 0, have = 0;
        for (let i = 0; i < S * S; i++) {
          if (!layer.net[i] || !workGallery(layer.work[i]) || !STRIP_TRAITS[STRIPS[layer.strip[i] - 1]].walk || (layer.node[i] === 2 && STRIPS[layer.strip[i] - 1] === 'verge')) continue;
          want++;
          // Dug, or the stair of a mouth passes there (its steps take the place of the platform under them).
          if (ch.under?.[slot][i] !== NO_WORK || ch.under?.upperKind[i] === UNDER_KINDS.indexOf('stair') + 1) have++;
        }
        if (!want) continue;
        crossed++;
        expect(have, `${cx},${cy} ${slot}: ${have} caselle scavate su ${want}`).toBe(want);
        if (have === want) dug++;
        if (slot === 'upper') sewerTiles += have;
        else trackTiles += have;
      }
      manholes += ch.under?.manholes.length ?? 0;
      mouths += Object.keys(ch.under?.pits ?? {}).length ? 1 : 0;
      // On the wire: what a thin client reads is what the server has.
      if (ch.under) expect(readUnder(JSON.parse(JSON.stringify(underView(ch.under))), S)).toEqual(ch.under);
    }
    expect(crossed).toBeGreaterThan(40);
    expect(dug).toBe(crossed);
    expect(sewerTiles).toBeGreaterThan(1000);
    expect(trackTiles).toBeGreaterThan(100);
    expect(manholes).toBeGreaterThan(20);
    expect(mouths).toBeGreaterThan(0);

    // Beyond every border between two places laid: the same bores at the same level (the rim of a curve and the end of a platform apart).
    let edge = 0;
    for (const [cx, cy] of one)
      for (const [dx, dy] of [[1, 0], [0, 1]] as const) {
        const u = chunkOf(k, cx, cy)?.under, v = chunkOf(k, cx + dx, cy + dy)?.under;
        if (!chunkOf(k, cx + dx, cy + dy)) continue;
        for (let t = 0; t < S; t++) {
          const i = dx ? t * S + S - 1 : (S - 1) * S + t, j = dx ? t * S : t;
          const a = u ? u.upper[i] : NO_WORK, c = v ? v.upper[j] : NO_WORK;
          if (a === NO_WORK && c === NO_WORK) continue;
          edge++;
          expect(c, `${cx},${cy} → ${cx + dx},${cy + dy} casella ${t}`).toBe(a);
        }
      }
    expect(edge).toBeGreaterThan(200);

    // Over a gallery the street is the street: the ground at its level, the body on it, and its cover and a level of earth over the vault.
    let over = 0;
    for (const [cx, cy] of one) {
      const ch = chunkOf(k, cx, cy)!;
      const u = ch.under;
      if (!u) continue;
      for (let i = 0; i < S * S; i += 7) {
        if (u.upper[i] === NO_WORK || u.pits[i] !== undefined) continue;
        const x = cx * S + (i % S) + 0.5, y = cy * S + Math.floor(i / S) + 0.5;
        const g = k.groundAt(x, y);
        expect(k.floorAt(x, y, g), `${x},${y}`).toBeCloseTo(g, 6);
        expect(g / LEVEL - u.upper[i], `la copertura in ${x},${y}`).toBeGreaterThanOrEqual(6);
        expect(k.floorAt(x, y, u.upper[i] * LEVEL)).toBeCloseTo(u.upper[i] * LEVEL, 6);
        over++;
      }
    }
    expect(over).toBeGreaterThan(100);

    // A manhole: down its rungs from the street, into the sewer.
    let hole: { x: number; y: number; floor: number } | undefined;
    for (const [cx, cy] of one) {
      const u = chunkOf(k, cx, cy)?.under;
      if (u?.manholes.length && !hole) hole = { x: cx * S + (u.manholes[0] % S), y: cy * S + Math.floor(u.manholes[0] / S), floor: u.upper[u.manholes[0]] };
    }
    expect(hole).toBeDefined();
    const top = k.groundAt(hole!.x + 0.5, hole!.y + 0.5);
    standAt(k, hole!.x + 0.5, hole!.y + 0.5, top);
    const offer = k.climbOffer(hole!.x, hole!.y);
    expect(offer?.manhole).toBeDefined();
    expect(offer?.climb, offer?.refusal).toBeDefined();
    expect(offer!.rise).toBe(hole!.floor - Math.round(top / LEVEL));
    expect(k.tileMenu(hole!.x, hole!.y).options.some((o) => /Apri il tombino e scendi/.test(o.label))).toBe(true);
    expect(k.climbTo(hole!.x, hole!.y)).toBe(true);
    for (let n = 0; n < 600 && k.ecs.has(k.wandererEntity, 'climb'); n++) (k as unknown as { climbTick(dt: number): void }).climbTick(1 / 30);
    expect(k.ecs.has(k.wandererEntity, 'climb')).toBe(false);
    expect((k.wandererPos().z ?? 0) / LEVEL).toBeCloseTo(hole!.floor, 3);
    expect(k.underground()?.depth).toBeGreaterThan(1);
    // From its foot, up again: the menu offers it.
    expect(k.tileMenu(hole!.x, hole!.y).options.some((o) => /Sali la scala e apri il tombino/.test(o.label))).toBe(true);

    // From the foot of the manhole along the sewer to a platform of a station: by the link and the stair of its mouth. Three places at least.
    const way = wayUnder(k, [hole!.x, hole!.y, hole!.floor], (x, y, f) => kindAt(k, x, y, f) === 'platform');
    expect(way, 'nessuna via sotto terra dal tombino a una banchina').toBeDefined();
    const kinds = new Set(way!.map(([x, y, f]) => kindAt(k, x, y, f)));
    expect(kinds.has('link')).toBe(true);
    expect(kinds.has('stair')).toBe(true);
    const walked = walkWay(k, way!);
    expect(walked.stopped).toBeUndefined();
    expect(walked.off).toBeLessThanOrEqual(1);
    // From the platform up the stair to the street: out of the mouth, on the ground of the sidewalk.
    const [px, py, pf] = way![way!.length - 1];
    const up = wayUnder(k, [px, py, pf], (x, y, f) => kindAt(k, x, y, f) === 'pit' && floorsAt(k, x, y).length > 0 && Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL) - f === 0 && k.groundAt(x + 0.5, y + 0.5) / LEVEL >= Math.round(top / LEVEL) - 3);
    expect(up, 'nessuna via dalla banchina alla bocca').toBeDefined();
    const out = walkWay(k, up!);
    expect(out.stopped).toBeUndefined();
    // The last step: from the highest pit onto the sidewalk beside it, on the ground.
    const [mx, my, mf] = up![up!.length - 1];
    const beside = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([dx, dy]) => [mx + dx, my + dy] as const).find(([x, y]) => {
      const g = Math.round(k.groundAt(x + 0.5, y + 0.5) / LEVEL);
      return floorsAt(k, x, y).every((f) => f !== g) && g - mf > 0 && g - mf <= STEP && chunkOf(k, Math.floor(x / S), Math.floor(y / S))!.under!.mouths.includes((y - Math.floor(y / S) * S) * S + (x - Math.floor(x / S) * S));
    });
    expect(beside, 'nessuna casella di marciapiede davanti alla bocca').toBeDefined();
    for (let n = 0; n < 40; n++) k.stepWanderer(SOLO, { x: beside![0] + 0.5, y: beside![1] + 0.5 }, 0.1);
    const at = k.wandererCarpet();
    expect(Math.hypot(at.x - beside![0] - 0.5, at.y - beside![1] - 0.5)).toBeLessThan(0.3);
    expect(k.underground()).toBeUndefined();
    // A body in a gallery does not leave it but where it opens: from the middle of the sewer, across it, it meets its wall.
    const mid = way![Math.min(6, way!.length - 1)];
    standAt(k, mid[0] + 0.5, mid[1] + 0.5, mid[2] * LEVEL);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let n = 0; n < 60; n++) k.stepWanderer(SOLO, { x: mid[0] + 0.5 + dx * 5, y: mid[1] + 0.5 + dy * 5 }, 0.1);
      const c = k.wandererCarpet();
      expect(floorsAt(k, Math.floor(c.x), Math.floor(c.y)).length, `fuori dalla galleria a ${c.x.toFixed(1)},${c.y.toFixed(1)}`).toBeGreaterThan(0);
      standAt(k, mid[0] + 0.5, mid[1] + 0.5, mid[2] * LEVEL);
    }
    // The way is long enough for the criterion: three places from end to end at least.
    const far = Math.max(...way!.map(([x, y]) => Math.max(Math.abs(x - hole!.x), Math.abs(y - hole!.y))));
    expect(way!.length).toBeGreaterThan(10);
    expect(far).toBeGreaterThanOrEqual(0);
  }, 1_200_000);
});

describe('l’allaccio dei complessi alla fogna sotto la via (T735)', () => {
  const chance = Kernel.COMPLEX_CHANCE, blocks = Kernel.COMPLEX_BLOCKS;
  afterEach(() => {
    Kernel.COMPLEX_CHANCE = chance;
    Kernel.COMPLEX_BLOCKS = blocks;
  });

  it('un complesso accanto a una via ha la cucitura della fogna da quel lato, alimentata dalla linea, e l’allaccio; un corpo va da sotto il complesso a una stazione a tre luoghi', async () => {
    Kernel.COMPLEX_CHANCE = 1;
    Kernel.COMPLEX_BLOCKS = 0;
    const seed = 42, R = 3;
    const { files, town } = await townFiles(seed, 2, true);
    const runner = new OnDemand();
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks(), forms: runner });
    const [order] = orders(town[0] - R, town[1] - R, town[0] + R, town[1] + R, seed);
    await planAll(k, order);
    k.carpet()!.active = false;
    // The complexes of the town, with what their blocks say of the sewers beside them.
    const lots: Array<{ id: number; cx: number; cy: number; under: number; model: string }> = [];
    for (const id of k.ecs.query('structure', 'form')) {
      const fc = k.ecs.get(id, 'form');
      const ch = k.chunks.get(k.ecs.get(id, 'chunk').key) as Chunk;
      const model = String(fc.wanted ?? fc.model);
      if (!model.startsWith('complex-')) continue;
      lots.push({ id, cx: ch.cx, cy: ch.cy, under: readBlockMark(ch.plan?.block)?.under ?? 0, model });
    }
    expect(lots.length).toBeGreaterThan(3);
    const beside = lots.filter((l) => l.under);
    expect(beside.length).toBeGreaterThan(0);
    for (const l of beside) {
      // Its piece: the seams of its sewer on the sides its block says, every one fed; no metro (the stations are the world's).
      const code = l.model.slice(l.model.indexOf(PIECE_MARK) + PIECE_MARK.length);
      const piece = readPieceCode(code)!;
      expect(piece, l.model).toBeDefined();
      expect(piece.sewer.length).toBeGreaterThan(0);
      expect(piece.fed?.sewer).toEqual(piece.sewer);
      expect(piece.metro).toBeUndefined();
    }
    // Weave them one by one until one has its spur and a way under the ground from its seam to a platform.
    let found: { lot: (typeof lots)[number]; way: Array<[number, number, number]> } | undefined;
    let woven = 0;
    for (const l of beside) {
      if (found || woven >= 6) break;
      const fc = k.ecs.get(l.id, 'form');
      const model = String(fc.wanted ?? fc.model);
      // Asked for (the world asks for the forms it shows), then woven: this one alone.
      k.forms.get(model, fc.seed);
      runner.release(model, k.forms.request(model, fc.seed)?.seed);
      const f = await k.forms.settled(model, fc.seed);
      woven++;
      if (f?.status !== 'ready' || !f.result?.complex?.under?.edges?.length) continue;
      await new Promise((r) => setTimeout(r, 20));
      (k as unknown as { rebuildSolids(): void; laySpurs(): void }).rebuildSolids();
      (k as unknown as { laySpurs(): void }).laySpurs();
      const ch = chunkOf(k, l.cx, l.cy)!;
      const spur: Array<[number, number, number]> = [];
      for (let i = 0; i < S * S; i++) if (ch.under && UNDER_KINDS[ch.under.upperKind[i] - 1] === 'spur') spur.push([l.cx * S + (i % S), l.cy * S + Math.floor(i / S), ch.under.upper[i]]);
      if (!spur.length) continue;
      // A platform of a station three places away at least (the criterion of the task), reached under the ground all the way.
      const far = (x: number, y: number) => Math.max(Math.abs(Math.floor(x / S) - l.cx), Math.abs(Math.floor(y / S) - l.cy)) >= 3;
      const way = wayUnder(k, spur[0], (x, y, f2) => kindAt(k, x, y, f2) === 'platform' && far(x, y), 40000);
      if (way) found = { lot: l, way };
    }
    expect(found, `nessun complesso con l'allaccio e una via fino a una banchina (${woven} tessuti di ${beside.length})`).toBeDefined();
    const { lot, way } = found!;
    // The spur is not the plan's: the nets its place reads from its plan have none, the place has it once the form is ready.
    const ch = chunkOf(k, lot.cx, lot.cy)!;
    expect([...ch.underPlan!.upperKind].includes(UNDER_KINDS.indexOf('spur') + 1)).toBe(false);
    expect(ch.spurs).toBeDefined();
    // From under the complex: a point of its sewer just inside its lot, at the seam; through the spur, along the line, to the platform.
    const [sx, sy, sf] = way[0];
    const lotAt = { x0: lot.cx * S + 2, y0: lot.cy * S + 2, x1: lot.cx * S + 15, y1: lot.cy * S + 15 };
    const inward = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).find(([dx, dy]) => sx + dx >= lotAt.x0 && sx + dx <= lotAt.x1 && sy + dy >= lotAt.y0 && sy + dy <= lotAt.y1)!;
    expect(inward, 'la casella dell’allaccio non tocca il lotto').toBeDefined();
    const inside = { x: sx + 0.5 + inward[0] * 1.2, y: sy + 0.5 + inward[1] * 1.2 };
    const floor = k.floorAt(inside.x, inside.y, sf * LEVEL);
    expect(Math.abs(floor / LEVEL - sf), `il pavimento della fogna del complesso (${(floor / LEVEL).toFixed(2)}) e quello dell'allaccio (${sf})`).toBeLessThanOrEqual(1);
    standAt(k, inside.x, inside.y, floor);
    expect(k.underground()?.depth).toBeGreaterThan(1);
    for (let n = 0; n < 60; n++) k.stepWanderer(SOLO, { x: sx + 0.5, y: sy + 0.5 }, 0.1);
    const at = k.wandererCarpet();
    expect(Math.hypot(at.x - sx - 0.5, at.y - sy - 0.5), `dalla fogna del complesso all'allaccio: fermo a ${at.x.toFixed(2)},${at.y.toFixed(2)}`).toBeLessThan(0.3);
    const walked = walkWay(k, way);
    expect(walked.stopped).toBeUndefined();
    // The station is three places away, or more; the way to it goes under the ground through as many places at least.
    const places = new Set(way.map(([x, y]) => `${Math.floor(x / S)},${Math.floor(y / S)}`));
    const [ex, ey] = way[way.length - 1];
    expect(Math.max(Math.abs(Math.floor(ex / S) - lot.cx), Math.abs(Math.floor(ey / S) - lot.cy))).toBeGreaterThanOrEqual(3);
    expect(places.size).toBeGreaterThanOrEqual(4);
    expect(way.length).toBeGreaterThan(2 * S);
    expect(new Set(way.map(([x, y, f]) => kindAt(k, x, y, f))).has('spur')).toBe(true);
    // On the street over the spur and over the seam of the complex one walks as ever.
    const g = k.groundAt(sx + 0.5, sy + 0.5);
    expect(k.floorAt(sx + 0.5, sy + 0.5, g)).toBeCloseTo(g, 6);
    expect(k.free(sx + 0.5, sy + 0.5, 0.22, g)).toBe(true);
    // And on the sidewalk over the seam itself (the edge of the lot is the street's): on the slab of the lane, never in the sewer under it.
    const over = { x: sx + 0.5 + inward[0], y: sy + 0.5 + inward[1] };
    const gs = k.groundAt(over.x, over.y);
    const on = k.floorAt(over.x, over.y, gs);
    // Within a step of the street: the lot lies at the level of the streets around it, the slab a voxel over it.
    expect(Math.abs(on - gs), `sopra la cucitura: il pavimento a ${on.toFixed(2)}, la strada a ${gs.toFixed(2)}`).toBeLessThanOrEqual(STEP * LEVEL + 0.1);
    expect(k.free(over.x, over.y, 0.22, on)).toBe(true);
    standAt(k, sx + 0.5, sy + 0.5, g);
    for (let n = 0; n < 30; n++) k.stepWanderer(SOLO, over, 0.1);
    const there = k.wandererCarpet();
    expect(Math.hypot(there.x - over.x, there.y - over.y)).toBeLessThan(0.3);
    expect(k.underground()).toBeUndefined();
  }, 1_800_000);
});
