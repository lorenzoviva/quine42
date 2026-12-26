// T780 (ADR-0446): the dungeon and the lair are programs of the seed (`world.stamps`), drawn on the land a place has, with the codes of their
// environment; the two procedures of the kernel draw again, tile by tile, the places drawn with them, and nothing written since can ask for them.
// And whose they are: an environment of the seed says its settings, a Genesis of another world does not take it, a universe that has it keeps it.
import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { ChunkPlan } from '../src/kernel/agents/cartography';
import { Council } from '../src/kernel/agents/council';
import { planGenesis } from '../src/kernel/agents/genesis';
import { bundledFiles } from '../src/kernel/bundle';
import { MemoryChunks } from '../src/kernel/chunks';
import { Kernel, type Chunk } from '../src/kernel/kernel';
import { layout, type LayoutResult } from '../src/kernel/layout';
import { fitStamps, stampShapes, type MjNode } from '../src/kernel/mj';
import { memoryStore } from '../src/kernel/repo';
import { hashStr, hex, Rng } from '../src/kernel/rng';
import type { Sandbox } from '../src/kernel/sandbox';
import { drawProgram, stampLand, STAMP_PROGRAM_LETTERS, stampProgramErrors, type StampDrawing } from '../src/kernel/stampprogram';
import { isDugStamp, PROGRAM_STAMP_SHAPES, SEED_STAMPS, shapePattern, STAMP_ROLES, stampProgramOf, stampShapeErrors, type StampDef } from '../src/kernel/stamps';
import { environmentFor, settingErrors, settingsOf, THEME_SETTINGS, TIMELESS_LAYOUTS, WORLD_THEMES } from '../src/kernel/themes';
import type { EnvironmentDef, FileMap, TerrainDef } from '../src/kernel/types';
import { mergeKeyed, seedHashes, SEED_FILE, upgradeFromSeed } from '../src/kernel/universes';
import { Validator } from '../src/kernel/validator';
import { STRUCTURE_VPT, TILE } from '../src/mj/classes';

const S = 18;
const LAYOUTS = 'modules/world.layouts/manifest.json';
const STAMPS = 'modules/world.stamps/manifest.json';
const palette: Record<string, TerrainDef> = JSON.parse(bundledFiles['modules/world.terrain/manifest.json']).tiles;
const layouts: Record<string, EnvironmentDef> = JSON.parse(bundledFiles[LAYOUTS]).layouts;
const SIDES = [1, -1, S, -S];

/**
 * The lands a place may have: open, a river's bed across, a brook, a street on one side, on two, on four, a shore. What is not the stamp's is a road;
 * the sea and the brook are waters it may cover, and the brook parts its land in two.
 */
const LANDS: Record<string, (x: number, y: number, seed: number) => 'g' | 'w' | 'held'> = {
  open: () => 'g',
  river: (x, y, seed) => (Math.abs(y - (8 + Math.round(3 * Math.sin((x + seed) / 4)))) <= 1 ? 'held' : 'g'),
  brook: (x, y, seed) => (Math.abs(x + ((seed % 3) - 1) * (y - 9) - 7 - (seed % 5)) <= 1 ? 'w' : 'g'),
  street: (x) => (x < 5 ? 'held' : 'g'),
  corner: (x, y) => (x < 5 || y < 5 ? 'held' : 'g'),
  block: (x, y) => (x < 5 || y < 5 || x > 12 || y > 12 ? 'held' : 'g'),
  shore: (x, y, seed) => (x + y + (seed % 5) < 14 ? 'w' : 'g'),
};

function landOf(kind: string, seed: number): { land: Uint8Array; held: Set<number> } {
  const cells: string[] = [];
  const held = new Set<number>();
  for (let i = 0; i < S * S; i++) {
    const c = LANDS[kind](i % S, Math.floor(i / S), seed);
    if (c === 'held') held.add(i);
    cells.push(c === 'held' ? 'p' : c);
  }
  return { land: stampLand(cells, S, S, held, undefined, { vpt: STRUCTURE_VPT, ground: { walked: 'gp', swum: 'w', deep: '' } }), held };
}

const drawn = (shape: string, land: Uint8Array, seed: number): StampDrawing => {
  const d = drawProgram(stampProgramOf(shape, { programs: true })!, land, S, S, seed);
  if (typeof d === 'string') throw new Error(`${shape} seme ${seed}: ${d}`);
  return d;
};

const kernelLayout = (k: Kernel, ch: Pick<Chunk, 'cx' | 'cy' | 'draft'>, plan: ChunkPlan) =>
  (k as unknown as { layoutOf(c: unknown, p: ChunkPlan, path: string): { result: LayoutResult; tiles: string } }).layoutOf(ch, plan, 'p');

describe('le due procedure di prima ridisegnano ciò che hanno disegnato (K4)', () => {
  it('disegno, estrazioni ed estrazione successiva di prima, su 4 000 semi, a 20 e a 16 voxel', () => {
    class Counting extends Rng {
      draws = 0;
      next(): number {
        this.draws++;
        return super.next();
      }
    }
    const digest = (shape: string, vpt: number) => {
      let text = '';
      for (let s = 1; s <= 4000; s++) {
        const rng = new Counting(s * 2654435761);
        const p = shapePattern(shape, rng, vpt, true);
        text = hex(hashStr(`${text}|${p.map((r) => r.map((c) => (c ? c[0] + c[1] : '..')).join('')).join('/')}|${rng.draws}|${rng.next()}`));
      }
      return text;
    };
    // Taken on the commit before T780.
    expect(['dungeon', 'lair'].flatMap((shape) => [TILE, STRUCTURE_VPT].map((vpt) => digest(shape, vpt)))).toEqual(['130902c7', '379d458a', 'd31a2ea4', 'd31a2ea4']);
  });

  it('un piano senza il segno ha le procedure, uno nuovo i programmi; nessuna forma dei dati può chiedere le procedure', () => {
    for (const shape of PROGRAM_STAMP_SHAPES) {
      expect(stampProgramOf(shape), shape).toBeUndefined();
      expect(stampProgramOf(shape, { programs: true, stamps: SEED_STAMPS })?.program.length, shape).toBeGreaterThan(5);
      expect(isDugStamp(shape), shape).toBe(true);
      expect(JSON.stringify(SEED_STAMPS[shape])).not.toMatch(/at16|at20/);
    }
    const g = Array.from({ length: S }, () => 'g'.repeat(S));
    const at = (stampPrograms: boolean, vpt = STRUCTURE_VPT) => layout(g, palette, { cx: 1, cy: 2, seed: 7, pathCode: 'p', vpt, metric: true, stampPrograms, program: layouts.dungeon.program });
    const [before, now] = [at(false), at(true)];
    expect(before.halls).toBeUndefined();
    expect(before.lots.length).toBe(1);
    expect(now.halls!.size).toBeGreaterThan(20);
    expect(now.lots).toEqual([]);
    expect(now.grid).not.toEqual(before.grid);
    // The environment validator, and so everything written from now, lays the programs: the procedures are not in its reach.
    const seen: string[] = [];
    const def = { ...layouts.dungeon, program: { type: 'sequence', children: [layouts.dungeon.program, { type: 'one', rules: [{ in: 'bdb', out: 'bvb' }] }] } as MjNode };
    seen.push(...new Validator({} as Sandbox).validateEnvironment('prova', def, palette, [g]));
    expect(seen).toEqual([]);
  });
});

describe('i due disegni come programmi del seme', () => {
  it('il modulo del seme li ha, validi, e li si legge riga per riga', () => {
    const m = JSON.parse(bundledFiles[STAMPS]);
    for (const shape of PROGRAM_STAMP_SHAPES) {
      const def = m.stamps[shape] as StampDef;
      expect(stampShapeErrors(shape, def, { allowBuiltin: true }), shape).toEqual([]);
      expect(def.program!.length).toBeGreaterThan(20);
      expect(def.dug).toBe(true);
    }
    expect(Object.keys(STAMP_PROGRAM_LETTERS).sort()).toEqual([...STAMP_ROLES].sort());
    expect(new Set(Object.values(STAMP_PROGRAM_LETTERS)).size).toBe(STAMP_ROLES.length);
  });

  it('su mille semi in una terra aperta: ogni sala si raggiunge dall’ingresso, il sotterraneo ha posto per una struttura Enorme', () => {
    const { land } = landOf('open', 1);
    const doors: number[] = [];
    for (let seed = 1; seed <= 1000; seed++)
      for (const shape of PROGRAM_STAMP_SHAPES) {
        const d = drawn(shape, land, seed * 7919);
        const where = `${shape} seme ${seed}`;
        // The proof again, by another way: from the land outside, over what one walks, to every tile one walks of it.
        const walks = new Set(d.walked);
        const seen = new Set<number>();
        const queue = d.fronts.flatMap((f) => SIDES.map((s) => f + s)).filter((i) => walks.has(i));
        for (const i of queue) seen.add(i);
        for (let q = 0; q < queue.length; q++) for (const s of SIDES) if (walks.has(queue[q] + s) && !seen.has(queue[q] + s)) (seen.add(queue[q] + s), queue.push(queue[q] + s));
        if (seen.size !== walks.size || !d.fronts.length) throw new Error(`${where}: ${walks.size - seen.size} caselle non raggiunte`);
        for (const f of d.fronts) if (d.roles.has(f)) throw new Error(`${where}: un ingresso dà sulla roccia`);
        if (shape === 'dungeon') {
          if (d.box[0] < 10 || d.box[1] < 10) throw new Error(`${where}: ${d.box.join(' × ')} caselle`);
          const roles = [...d.roles.values()];
          doors.push(roles.filter((r) => r === 'door').length);
          // A hall is walled: beside its floor there is floor, a door or a wall, never the bare rock; a door stands in a wall, on both its sides.
          for (const [i, r] of d.roles) {
            const beside = SIDES.map((s) => d.roles.get(i + s));
            if (r === 'floor' && beside.some((b) => b !== 'floor' && b !== 'door' && b !== 'wall')) throw new Error(`${where}: una sala senza muro in ${i}`);
            if (r === 'door' && !((beside[0] === 'wall' && beside[1] === 'wall') || (beside[2] === 'wall' && beside[3] === 'wall'))) throw new Error(`${where}: una porta fuori da un muro in ${i}`);
          }
        } else if (d.halls.length < 24) throw new Error(`${where}: una tana di ${d.halls.length} caselle`);
      }
    // More than one hall, always.
    expect(Math.min(...doors)).toBeGreaterThanOrEqual(3);
  }, 240_000);

  it('dove la terra è stretta il disegno la segue: attorno a un fiume, di qua da un ruscello, accanto a una via, sulla riva; mai su ciò che non è suo', () => {
    for (const kind of Object.keys(LANDS)) {
      const sizes = new Map<string, number>();
      for (let seed = 1; seed <= 60; seed++) {
        const { land, held } = landOf(kind, seed);
        for (const shape of PROGRAM_STAMP_SHAPES) {
          const d = drawn(shape, land, seed * 104729);
          for (const i of d.roles.keys()) if (held.has(i) || land[i] === 0) throw new Error(`${shape} ${kind} seme ${seed}: disegna su una casella non sua (${i})`);
          sizes.set(shape, Math.max(sizes.get(shape) ?? 0, d.walked.length));
        }
      }
      // A hall of three tiles by three and a den at least, in the eight by eight the streets leave of a block.
      for (const shape of PROGRAM_STAMP_SHAPES) expect(sizes.get(shape), `${shape} ${kind}`).toBeGreaterThanOrEqual(9);
    }
    // No land for it: nothing, never a drawing that does not fit.
    const none = new Uint8Array(S * S);
    for (let y = 7; y < 11; y++) for (let x = 7; x < 11; x++) none[y * S + x] = 1;
    expect(drawProgram(stampProgramOf('dungeon', { programs: true })!, none, S, S, 5)).toMatch(/non disegna niente/);
  }, 120_000);

  it('nel luogo: i codici sono quelli dell’ambiente, le porte dai varchi si raggiungono, nessun lotto, e in una cava le porte sono varchi', () => {
    const draft = (seed: number) => {
      const rng = new Rng(seed);
      return Array.from({ length: S }, () => Array.from({ length: S }, () => (rng.next() < 0.25 ? 't' : rng.next() < 0.05 ? 'r' : 'g')).join(''));
    };
    for (let seed = 1; seed <= 60; seed++) {
      const opts = { cx: seed, cy: -seed, seed: 7, pathCode: 'p', swim: true, metric: true, stampPrograms: true, stages: true };
      const r = layout(draft(seed), palette, { ...opts, program: layouts.dungeon.program });
      const text = r.grid.join('');
      expect(r.lots, `seme ${seed}`).toEqual([]);
      const doors = [...text].flatMap((c, i) => (c === 'd' ? [i] : []));
      expect(doors.length).toBeGreaterThanOrEqual(3);
      for (const i of [...doors, ...[...text].flatMap((c, k) => (c === 'l' ? [k] : [])), ...r.gates]) expect(r.reachable.has(i), `seme ${seed}, casella ${i}`).toBe(true);
      // The way to the gates goes round the rock, never through it.
      const was = r.stages!.programmed.join('');
      for (let i = 0; i < S * S; i++) if ('kbld'.includes(was[i]) && text[i] !== was[i]) throw new Error(`seme ${seed}: il sentiero taglia il disegno in ${i}`);
      for (const h of r.halls!) expect('lp', `seme ${seed}`).toContain(text[h]);
      // A mine: its walls are the rock, and a door in the bare rock is a gap of the floor, not a lintel in the air.
      const mine = layout(draft(seed), palette, { ...opts, program: { type: 'stamp', shape: 'dungeon', codes: { rock: 'k', wall: 'k', floor: 's' } } });
      expect(mine.grid.join(''), `seme ${seed}`).not.toMatch(/[dbh]/);
      expect(mine.halls!.size).toBe(r.halls!.size);
      const lair = layout(draft(seed), palette, { ...opts, program: layouts.dragon_lair.program });
      expect(lair.halls!.size, `seme ${seed}`).toBeGreaterThan(20);
      expect(lair.lots).toEqual([]);
    }
  }, 60_000);

  it('le case di un ambiente che ha anche uno scavo restano i suoi lotti', () => {
    const hut = { type: 'one', rules: [{ in: 'gggggg/gggggg/gggggg/gggggg/gggggg/gggggg', out: '******/*hhhh*/*hffh*/*hffh*/*hhdh*/******' }], steps: 1 };
    const program = { type: 'sequence', children: [hut, { type: 'stamp', shape: 'dungeon', codes: { rock: 'k', wall: 'b', floor: 'l' } }] } as MjNode;
    let both = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const r = layout(Array.from({ length: S }, () => 'g'.repeat(S)), palette, { cx: seed, cy: 1, seed: 3, pathCode: 'p', metric: true, stampPrograms: true, program });
      expect(r.lots.length).toBe(1);
      const [b] = r.lots;
      expect([b.x1 - b.x0 + 1, b.y1 - b.y0 + 1]).toEqual([4, 4]);
      if (r.halls) both++;
      for (const h of r.halls ?? []) expect(b.floor).not.toContain(h);
    }
    expect(both).toBeGreaterThan(5);
  });

  it('un programma guasto è rifiutato col motivo', () => {
    const ok = SEED_STAMPS.dungeon as StampDef;
    const why = (def: unknown) => stampShapeErrors('grotta', def).join('; ');
    expect(why({ program: ["<sequence values='ZHLKG'><one steps='1' in='ZZZ/ZZZ/ZZZ' out='KKK/KGK/*G*'/></sequence>"] })).toBe('');
    expect(why({ ...ok, rows: ['RRR'] })).toMatch(/una sola fra/);
    expect(why({ rows: ['RRR', 'RRR'], dug: true })).toMatch(/solo con "program"/);
    expect(why({ rows: ['RRR'], at16: { program: ok.program } })).toMatch(/generazione di prima/);
    expect(why({ program: 'testo' })).toMatch(/righe di un programma/);
    expect(why({ program: [] })).toMatch(/righe di un programma/);
    expect(why({ program: ['x'.repeat(401)] })).toMatch(/righe di un programma/);
    expect(why({ program: ['<sequence><all in="Z" out="K"/></sequence>'] })).toMatch(/values/);
    expect(why({ program: ['<sequence values="ZK"><all in="Z" out="K"></sequence>'] })).toMatch(/non si compila/);
    // Tried on a place all its own: a drawing nobody walks, one nobody enters, halls shut in the rock, a program without an end.
    expect(why({ program: ['<sequence values="ZK"><all in="Z" out="KK"/></sequence>'] })).toMatch(/su un luogo tutto libero/);
    expect(why({ program: ['<sequence values="ZK"><all in="Z" out="K"/></sequence>'] })).toMatch(/niente di ciò che disegna si cammina/);
    expect(why({ program: ['<sequence values="ZKG"><all in="Z" out="K"/><one steps="1" in="KKK/KKK/KKK" out="***/*G*/***"/></sequence>'] })).toMatch(/nessun ingresso/);
    expect(why({ program: ['<sequence values="ZKG"><one steps="1" in="ZZZ/ZZZ/ZZZ" out="KKK/KGK/KKK"/><one steps="1" in="ZZZ" out="KGG"/></sequence>'] })).toMatch(/non si raggiungono/);
    expect(why({ program: ['<markov values="ZKG"><all in="Z" out="K"/><all in="K" out="Z"/></markov>'] })).toMatch(/non finisce/);
    expect(why({ ...ok, dug: 1 })).toMatch(/dug: true/);
    expect(why({ ...ok, least: [10] })).toMatch(/least/);
    expect(why({ ...ok, least: [10, 40] })).toMatch(/least/);
    expect(stampProgramErrors({ program: ["<sequence values='ZHLKG'><map scale='2 2 1' values='ZHLKG'><rule in='Z' out='K'/></map></sequence>"] }, 't').join()).toMatch(/solo regole/);
  });
});

describe('di chi sono (T780): il layout dice le ambientazioni', () => {
  const byTheme = (id: string) => WORLD_THEMES.find((t) => t.id === id)!;

  it('il seme dice per chi sono il sotterraneo e la tana; nessuno dei due è senza epoca', () => {
    expect(settingsOf(layouts.dungeon)).toEqual(['aurora', 'steampunk']);
    expect(settingsOf(layouts.dragon_lair)).toEqual(['aurora']);
    for (const id of ['dungeon', 'dragon_lair']) expect(TIMELESS_LAYOUTS.has(id), id).toBe(false);
    for (const s of settingsOf(layouts.dungeon)) expect(Object.values(THEME_SETTINGS)).toContain(s);
    for (const [id, def] of Object.entries(layouts)) expect(settingErrors(def.setting), id).toEqual([]);
    expect(environmentFor('dungeon', layouts.dungeon, 'steampunk')).toBe(true);
    expect(environmentFor('dungeon', layouts.dungeon, 'neapolis')).toBe(false);
    expect(environmentFor('dungeon', layouts.dungeon, undefined)).toBe(false);
    expect(environmentFor('woods', layouts.woods, undefined)).toBe(true);
    expect(environmentFor('castle', layouts.castle, 'aurora')).toBe(false);
    for (const bad of [[], [7], ['Aurora'], ['a', 'a'], {}, null, Array.from({ length: 9 }, (_, i) => `a${i}`)]) expect(settingErrors(bad).length, JSON.stringify(bad)).toBeGreaterThan(0);
    expect(new Validator({} as Sandbox).validateEnvironment('x', { ...layouts.dungeon, setting: ['Una Città'] }, palette, [])).toEqual([expect.stringMatching(/setting/)]);
  });

  it('una Genesi offline: un mondo medievale e uno a vapore hanno il loro sotterraneo, uno moderno, futuro, di frontiera, di isole, dello spazio o scritto a mano no', async () => {
    const v = new Validator({} as Sandbox);
    const drafts = [Array.from({ length: S }, () => 'g'.repeat(S))];
    const bornWith = async (theme: string, geography?: 'archipelago' | 'void') => {
      const council = new Council(new MockAiModels(), () => ({ files: bundledFiles, palette, catalog: [] }));
      const plan = await planGenesis(council, theme, bundledFiles, (id, def, pal, strata, stamps) => v.validateEnvironment(id, def, pal, drafts, strata, stamps), undefined, geography);
      return JSON.parse(plan.files[LAYOUTS]).layouts as Record<string, EnvironmentDef>;
    };
    const has = async (id: string) => Object.keys(await bornWith(byTheme(id).text, byTheme(id).nature?.geography as 'archipelago' | 'void' | undefined));
    expect(await has('medievale')).toEqual(expect.arrayContaining(['dungeon', 'dragon_lair', 'woods']));
    const steam = await has('steampunk');
    expect(steam).toContain('dungeon');
    expect(steam).not.toContain('dragon_lair');
    for (const id of ['moderno', 'futuristico', 'western', 'pirates']) {
      const ids = await has(id);
      expect(ids, id).toContain('woods');
      for (const no of ['dungeon', 'dragon_lair']) expect(ids, id).not.toContain(no);
    }
    expect(await has('space')).not.toContain('dungeon');
    expect(Object.keys(await bornWith('Un mondo di mercanti di sale lungo un fiume.'))).not.toContain('dungeon');
  }, 60_000);

  it('una Genesi offline di neapolis nasce senza, una di aurora compone il suo coi programmi, e le cose dentro stanno nelle sale', async () => {
    const city = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    expect(await city.runGenesis(byTheme('moderno').text)).toBe(true);
    expect(city.config.setting).toBe('neapolis');
    expect(Object.keys(city.content.layouts)).not.toContain('dungeon');
    expect(Object.values(city.content.layouts).some((l) => [...stampShapes(l.program)].some((s) => s === 'dungeon' || s === 'lair'))).toBe(false);

    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    expect(await k.runGenesis(byTheme('medievale').text)).toBe(true);
    expect(k.config.setting).toBe('aurora');
    const region = JSON.parse(k.files['world/atlas.json']).regions.find((r: { environment: string }) => r.environment === 'dungeon');
    expect(region, 'la regione del sotterraneo').toBeDefined();
    let halls = 0;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const [cx, cy] = [region.center[0] + dx, region.center[1] + dy];
        await k.planAhead(cx, cy);
        const ch = k.chunks.get(`${cx},${cy}`) as Chunk | undefined;
        if (!ch?.plan?.layout) continue;
        expect(ch.plan, ch.key).toMatchObject({ layout: 'dungeon', carved: true, stampPrograms: true });
        expect(ch.lots, ch.key).toEqual([]);
        const { result } = kernelLayout(k, ch, ch.plan);
        if (!result.halls) continue;
        halls++;
        // What the plan puts inside goes into the halls, never on the grass before the rock.
        const placed = (k as unknown as { placementsOf(c: Chunk, p: ChunkPlan, r: LayoutResult): { pick(where: string, solid?: boolean): number | undefined } }).placementsOf(ch, ch.plan, result);
        for (let n = 0; n < Math.min(6, result.halls.size); n++) expect(result.halls.has(placed.pick('inside')!), ch.key).toBe(true);
        for (let n = 0; n < 6; n++) expect(result.halls.has(placed.pick('outside')!), ch.key).toBe(false);
      }
    expect(halls).toBeGreaterThan(0);
    expect(k.faults.list()).toEqual([]);
  }, 180_000);

  it('un universo nato lo tiene, com’è: i luoghi scritti con le procedure, i nuovi coi programmi e coi suoi codici', async () => {
    // A city of the nineties born when the dungeon was of no age: its environment as the seed had it, its places written with the procedure.
    const m = JSON.parse(bundledFiles[LAYOUTS]);
    const { setting: _s, biome: _b, ...rest } = m.layouts.dungeon;
    const own = { piazza_pesa: m.layouts.village, dungeon: { ...rest, program: { type: 'stamp', shape: 'dungeon', codes: { rock: 'k', floor: 'l' } } } };
    const stamps = JSON.parse(bundledFiles[STAMPS]);
    for (const shape of PROGRAM_STAMP_SHAPES) delete stamps.stamps[shape];
    const files: FileMap = {
      ...bundledFiles,
      'prompts/theme.md': `${byTheme('moderno').text}\n`,
      [LAYOUTS]: JSON.stringify({ ...m, layouts: own }, null, 2) + '\n',
      [STAMPS]: JSON.stringify(stamps, null, 2) + '\n',
      'world/atlas.json': JSON.stringify({ regions: [{ id: 'gallerie', name: 'Le Gallerie', description: 'gallerie sotto la collina', environment: 'dungeon', center: [3, -15], radius: 2 }] }, null, 1) + '\n',
    };
    files[SEED_FILE] = JSON.stringify(seedHashes({ ...bundledFiles, [STAMPS]: files[STAMPS] }), null, 1) + '\n';
    const up = upgradeFromSeed(files, bundledFiles).files;
    // Its environments stay the ones it has; the two drawings come among its stamps, as every new shape.
    expect(JSON.parse(up[LAYOUTS]).layouts).toEqual(own);
    expect(JSON.parse(up[STAMPS]).stamps.dungeon).toEqual(SEED_STAMPS.dungeon);
    const k = await Kernel.boot({ files: up, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    await k.planAhead(2, -16);
    const ch = k.chunks.get('2,-16') as Chunk;
    expect(ch.plan).toMatchObject({ layout: 'dungeon', stampPrograms: true, carved: true });
    const now = kernelLayout(k, ch, ch.plan!);
    expect(now.result.halls!.size).toBeGreaterThan(10);
    // Its codes say no walls: the world's own.
    expect(now.tiles).toMatch(/h/);
    // The same place written before (T743's mark, and before it none): the drawing of the procedure.
    const { stampPrograms: _p, ...before } = ch.plan!;
    const old = kernelLayout(k, ch, before as ChunkPlan);
    expect(old.result.halls).toBeUndefined();
    const again = layout(ch.draft.match(/.{18}/g)!, k.palette, { cx: 2, cy: -16, seed: k.config.seed, pathCode: 'p', swim: true, metric: true, program: own.dungeon.program as MjNode });
    expect(old.result.grid).toEqual(again.grid);
  }, 60_000);

  it('un ambiente del seme per altre ambientazioni non arriva a un mondo medievale', () => {
    const seed = JSON.parse(bundledFiles[LAYOUTS]);
    seed.layouts.condotti = { ...seed.layouts.woods, setting: ['neapolis', 'steampunk'] };
    seed.layouts.catacombe = { ...seed.layouts.woods, setting: 'aurora' };
    seed.layouts.radura = seed.layouts.woods;
    const merged = JSON.parse(mergeKeyed(bundledFiles[LAYOUTS], JSON.stringify(seed), true)!);
    expect(Object.keys(merged.layouts)).toEqual(expect.arrayContaining(['catacombe', 'radura']));
    expect(merged.layouts.condotti).toBeUndefined();
  });

  it('in un altro mondo i codici di un ambiente del seme che non ci sono, o sono altro, lasciano il posto a quelli del mondo', () => {
    const other: Record<string, TerrainDef> = { ...palette, b: { ...palette.t, name: 'siepe' } };
    delete other.l;
    const fit = fitStamps(layouts.dungeon.program, other) as { codes?: Record<string, string> };
    expect(fit.codes).toEqual({ rock: 'k' });
    expect(fitStamps(layouts.dungeon.program, palette)).toEqual(layouts.dungeon.program);
    expect(fitStamps({ type: 'sequence', children: [{ type: 'stamp', shape: 'castle', codes: { wall: 'b' } }] }, other)).toEqual({ type: 'sequence', children: [{ type: 'stamp', shape: 'castle' }] });
    expect(new Validator({} as Sandbox).validateEnvironment('dungeon', { ...layouts.dungeon, program: fitStamps(layouts.dungeon.program, other) }, other, [Array.from({ length: S }, () => 'g'.repeat(S))])).toEqual([]);
  });
});
