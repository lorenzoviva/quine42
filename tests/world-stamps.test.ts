// T779 (ADR-0415, studio § 6.2): the ten data stamp shapes in `world.stamps` across three generations (`at20`, `at16`, `metric`),
// bundled-seed K4 preservation for earlier generations, environment merge rule in `upgradeFromSeed` / `keepEnvironments`, validator schema
// (rule 2 & rule 10), and custom shapes written by the Cartographer (`cartographer.environment`, `genesis.layouts`).

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { Council } from '../src/kernel/agents/council';
import { planGenesis } from '../src/kernel/agents/genesis';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { layout } from '../src/kernel/layout';
import { compile, repairProgram, type MjNode } from '../src/kernel/mj';
import { memoryStore } from '../src/kernel/repo';
import { Rng } from '../src/kernel/rng';
import type { Sandbox } from '../src/kernel/sandbox';
import { heldFromSeed } from '../src/kernel/seeddrift';
import {
  DATA_STAMP_SHAPES,
  defaultCodes,
  hasStampShape,
  knownStampShapes,
  patternFromData,
  PROCEDURAL_STAMPS,
  PROGRAM_STAMP_SHAPES,
  SEED_STAMPS,
  shapePattern,
  stamp,
  STAMP_LETTERS,
  STAMP_LIMITS,
  STAMP_SHAPES,
  stampPatternErrors,
  stampsErrors,
  stampShapeErrors,
  type StampCodes,
  type StampDef,
} from '../src/kernel/stamps';
import type { FileMap, TerrainDef } from '../src/kernel/types';
import { keepEnvironments, prepareUniverse, seedHashes, upgradeFromSeed } from '../src/kernel/universes';
import { Validator } from '../src/kernel/validator';
import { STRUCTURE_VPT, TILE } from '../src/mj/classes';

const STAMPS_MANIFEST = 'modules/world.stamps/manifest.json';
const palette: Record<string, TerrainDef> = JSON.parse(bundledFiles['modules/world.terrain/manifest.json']).tiles;

class CountingRng extends Rng {
  draws = 0;
  next(): number {
    this.draws++;
    return super.next();
  }
}

type Pat = Array<Array<keyof StampCodes | null>>;
const rowsOf = (p: Pat): string[] => p.map((row) => row.map((c) => (c ? STAMP_LETTERS[c] : '.')).join(''));
const keyOf = (p: Pat): string => rowsOf(p).join('/');

/** Independent reference of the original TypeScript stamp definitions before T779, for 4 000-seed regression checks. */
function legacyPattern(shape: (typeof DATA_STAMP_SHAPES)[number], rng: Rng, vpt: number, metric: boolean): Pat {
  const mk = (w: number, h: number, fill: keyof StampCodes | null = null): Pat => Array.from({ length: h }, () => Array<keyof StampCodes | null>(w).fill(fill));
  const box = (p: Pat, x0: number, y0: number, x1: number, y1: number, edge: keyof StampCodes, inside?: keyof StampCodes) => {
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        if (x === x0 || x === x1 || y === y0 || y === y1) p[y][x] = edge;
        else if (inside) p[y][x] = inside;
      }
  };
  const room = (p: Pat, x0: number, y0: number, w: number, h: number) => {
    box(p, x0, y0, x0 + w - 1, y0 + h - 1, 'wall', 'floor');
    p[y0 + h - 1][x0 + Math.floor(w / 2)] = 'door';
  };
  const at20 = vpt === TILE;
  switch (shape) {
    case 'house': {
      const w = (at20 ? 5 : 7) + rng.int(2);
      const h = (at20 ? 4 : 7) + rng.int(2);
      const p = mk(w, h);
      room(p, 0, 0, w, h);
      return p;
    }
    case 'castle': {
      const p = mk(15, 15, 'ground');
      box(p, 0, 0, 14, 14, 'water');
      box(p, 1, 1, 13, 13, 'wall', 'ground');
      for (const [x, y] of [[1, 1], [12, 1], [1, 12], [12, 12]]) box(p, x, y, x + 1, y + 1, 'wall', 'wall');
      if (at20) room(p, 5, 4, 5, 5);
      else room(p, 4, 3, 7, 7);
      p[13][7] = 'door';
      p[14][7] = 'bridge';
      for (let y = at20 ? 9 : 10; y <= 12; y++) p[y][7] = 'road';
      return p;
    }
    case 'fortress': {
      if (at20) {
        const p = mk(13, 13, 'ground');
        box(p, 0, 0, 12, 12, 'wall', 'wall');
        box(p, 2, 2, 10, 10, 'wall', 'ground');
        for (let y = 3; y <= 9; y++) for (let x = 3; x <= 9; x++) p[y][x] = 'ground';
        p[12][6] = 'door';
        p[11][6] = 'road';
        p[10][6] = 'door';
        room(p, 4, 3, 5, 4);
        return p;
      }
      const p = mk(14, 14, 'ground');
      box(p, 0, 0, 13, 13, 'wall', 'wall');
      box(p, 2, 2, 11, 11, 'wall', 'ground');
      p[13][6] = 'door';
      p[12][6] = 'road';
      p[11][6] = 'door';
      room(p, 3, 3, 7, 7);
      return p;
    }
    case 'tower': {
      const p = mk(7, 7);
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < 7; x++) {
          const d = Math.hypot(x - 3, y - 3);
          if (d <= 3.2) p[y][x] = d > 2.2 ? 'wall' : 'floor';
        }
      p[6][3] = 'door';
      return p;
    }
    case 'temple': {
      if (at20) {
        const p = mk(9, 8);
        box(p, 0, 0, 8, 7, 'wall', 'floor');
        for (const y of [2, 5]) for (const x of [2, 4, 6]) p[y][x] = 'wall';
        p[7][4] = 'door';
        p[7][3] = 'door';
        return p;
      }
      const p = mk(10, 10);
      box(p, 0, 0, 9, 9, 'wall', 'floor');
      for (const y of [3, 6]) for (const x of [3, 6]) p[y][x] = 'wall';
      p[9][4] = 'door';
      p[9][5] = 'door';
      return p;
    }
    case 'pyramid': {
      const p = mk(11, 11, 'wall');
      for (let y = at20 ? 4 : 3; y <= (at20 ? 6 : 7); y++) for (let x = at20 ? 4 : 3; x <= (at20 ? 6 : 7); x++) p[y][x] = 'floor';
      for (let y = at20 ? 7 : 8; y <= 9; y++) p[y][5] = 'floor';
      p[10][5] = 'door';
      return p;
    }
    case 'huts': {
      const side = !at20 && metric ? 4 : 3;
      const p = mk(side, side);
      room(p, 0, 0, side, side);
      return p;
    }
    case 'pen': {
      const h = !at20 && metric ? 9 : 8;
      const p = mk(10, h, 'ground');
      box(p, 0, 0, 9, h - 1, 'fence', 'ground');
      p[h - 1][4] = 'road';
      p[h - 1][5] = 'road';
      room(p, 1, 1, 4, !at20 && metric ? 4 : 3);
      return p;
    }
    case 'barracks': {
      if (at20) {
        const p = mk(11, 5);
        box(p, 0, 0, 10, 4, 'wall', 'floor');
        for (let y = 1; y < 4; y++) p[y][5] = 'wall';
        p[2][5] = 'door';
        p[4][2] = 'door';
        p[4][8] = 'door';
        return p;
      }
      const p = mk(14, 7);
      room(p, 0, 0, 7, 7);
      room(p, 7, 0, 7, 7);
      return p;
    }
    case 'well': {
      const p = mk(3, 3, 'road');
      p[1][1] = 'water';
      return p;
    }
  }
}

const VALID_ZIGGURAT: StampDef = {
  description: 'santuario a gradoni con cella di 5×5',
  rows: [
    'GGGGGGGGG',
    'GWWWWWWWG',
    'GWFFFFFWG',
    'GWFFFFFWG',
    'GWFFFFFWG',
    'GWFFFFFWG',
    'GWFFFFFWG',
    'GWWWDWWWG',
    'GGGGRGGGG',
  ],
};

function born(): FileMap {
  return prepareUniverse({ ...bundledFiles }, bundledFiles).files;
}

describe('world.stamps: modulo di base del seme e 4 000 semi (T779)', () => {
  it('il modulo del seme esiste, non ha origin, contiene 10 forme × 3 generazioni (30 voci) e le due a programma (T780), ed è valido', () => {
    const raw = bundledFiles[STAMPS_MANIFEST];
    expect(raw).toBeDefined();
    const parsed = JSON.parse(raw);
    expect(parsed.id).toBe('world.stamps');
    expect(parsed.kind).toBe('data');
    expect(parsed.origin).toBeUndefined();
    expect(Object.keys(parsed.stamps).sort()).toEqual([...DATA_STAMP_SHAPES, ...PROGRAM_STAMP_SHAPES].sort());
    let voices = 0;
    for (const id of DATA_STAMP_SHAPES) {
      const def = parsed.stamps[id] as StampDef;
      expect(def.rows !== undefined || def.house !== undefined, `${id} metric`).toBe(true);
      expect(def.at16, `${id} at16`).toBeDefined();
      expect(def.at20, `${id} at20`).toBeDefined();
      voices += 3;
    }
    expect(voices).toBe(30);
    for (const proc of PROCEDURAL_STAMPS) expect(parsed.stamps[proc]).toBeUndefined();
    expect(stampsErrors(parsed.stamps)).toEqual([]);
    const v = new Validator({} as Sandbox);
    expect(v.parseManifest(STAMPS_MANIFEST, raw).errors).toEqual([]);
  });

  it('disegno, estrazioni ed estrazione successiva uguali al riferimento su 4 000 semi in tutte e tre le generazioni', () => {
    const gens = [
      { id: 'at20', vpt: TILE, metric: false },
      { id: 'at16', vpt: STRUCTURE_VPT, metric: false },
      { id: 'metric', vpt: STRUCTURE_VPT, metric: true },
    ] as const;
    for (const shape of DATA_STAMP_SHAPES) {
      for (const g of gens) {
        const expectedDraws = shape === 'house' ? 2 : 0;
        for (let s = 1; s <= 4000; s++) {
          const seed = s * 2654435761;
          const a = new CountingRng(seed);
          const b = new CountingRng(seed);
          const got = shapePattern(shape, a, g.vpt, g.metric);
          const ref = legacyPattern(shape, b, g.vpt, g.metric);
          if (keyOf(got) !== keyOf(ref) || a.draws !== expectedDraws || a.draws !== b.draws || a.next() !== b.next()) {
            throw new Error(`differenza su ${shape} (${g.id}) al seme ${s}: draws ${a.draws}/${b.draws}`);
          }
        }
      }
    }
  });

  it('le generazioni di prima (at20, at16) si leggono dal seme impacchettato anche se l’universo riscrive la forma (K4)', () => {
    const customCastle: StampDef = {
      description: 'castello diverso per i luoghi nuovi',
      rows: [
        'WWWWWWW',
        'WFFFFFW',
        'WFFFFFW',
        'WFFFFFW',
        'WFFFFFW',
        'WFFFFFW',
        'WWWDWWW',
      ],
    };
    const custom = { ...SEED_STAMPS, castle: customCastle };
    // Earlier generations ignore the universe's override: K4 reads the bundled seed.
    expect(rowsOf(shapePattern('castle', new Rng(7), TILE, false, custom))).toEqual(SEED_STAMPS.castle.at20 && 'rows' in SEED_STAMPS.castle.at20 ? SEED_STAMPS.castle.at20.rows : []);
    expect(rowsOf(shapePattern('castle', new Rng(7), STRUCTURE_VPT, false, custom))).toEqual(SEED_STAMPS.castle.at16 && 'rows' in SEED_STAMPS.castle.at16 ? SEED_STAMPS.castle.at16.rows : []);
    // Metric / new places use the universe's shape.
    expect(rowsOf(shapePattern('castle', new Rng(7), STRUCTURE_VPT, true, custom))).toEqual(customCastle.rows);
    expect(rowsOf(patternFromData(customCastle, new Rng(7)))).toEqual(customCastle.rows);
  });

  it('se world.stamps manca o è guasto, vale il seme impacchettato e seed:world.stamps è segnalato', async () => {
    const missing = born();
    delete missing[STAMPS_MANIFEST];
    const km = await Kernel.boot({ files: missing, seed: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(km.faults.get('seed:world.stamps')?.message).toMatch(/manca/);
    expect(Object.keys(km.stampCatalog()).sort()).toEqual([...DATA_STAMP_SHAPES, ...PROGRAM_STAMP_SHAPES].sort());

    const broken = born();
    broken[STAMPS_MANIFEST] = JSON.stringify({ id: 'world.stamps', name: 'Timbri', kind: 'data', version: '0.1.0', stamps: { bad: { rows: ['WWW', 'WFW', 'WWW'] } } });
    const kb = await Kernel.boot({ files: broken, seed: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    expect(kb.faults.get('seed:world.stamps')?.message).toMatch(/guasto/);
    expect(kb.stampCatalog().castle).toEqual(SEED_STAMPS.castle);
  }, 60_000);
});

describe('la regola degli ambienti per world.stamps (T779)', () => {
  it('ciò che l’universo ha resta, dal seme arrivano solo le forme nuove (file intatto e file riscritto)', () => {
    const now = JSON.parse(bundledFiles[STAMPS_MANIFEST]);
    const oldManifest = structuredClone(now);
    // Simulate an older seed where `well` was 5×5 and `amphitheatre` did not exist yet.
    oldManifest.stamps.well.rows = ['RRRRR', 'RRRRR', 'RR~RR', 'RRRRR', 'RRRRR'];
    const oldText = JSON.stringify(oldManifest, null, 2) + '\n';
    const nextManifest = structuredClone(now);
    nextManifest.stamps.amphitheatre = VALID_ZIGGURAT;
    const nextSeed = { ...bundledFiles, [STAMPS_MANIFEST]: JSON.stringify(nextManifest, null, 2) + '\n' };

    // Case 1: untouched file (hash matches seed.json) — old `well` stays, `amphitheatre` arrives.
    const seedBefore = { ...bundledFiles, [STAMPS_MANIFEST]: oldText };
    const untouched: FileMap = { ...seedBefore, 'seed.json': JSON.stringify(seedHashes(seedBefore), null, 1) + '\n' };
    const up1 = upgradeFromSeed(untouched, nextSeed);
    const got1 = JSON.parse(up1.files[STAMPS_MANIFEST]);
    expect(got1.stamps.well).toEqual(oldManifest.stamps.well);
    expect(got1.stamps.amphitheatre).toEqual(VALID_ZIGGURAT);
    expect(upgradeFromSeed(up1.files, nextSeed).changes[STAMPS_MANIFEST]).toBeUndefined();

    // Case 2: rewritten file in a universe of another age — custom `ziggurat` and edited `well` stay, `amphitheatre` arrives.
    const ownManifest = structuredClone(oldManifest);
    ownManifest.stamps.ziggurat = VALID_ZIGGURAT;
    const rewritten: FileMap = {
      ...untouched,
      'prompts/theme.md': 'Una metropoli degli anni Novanta sul mare.\n',
      [STAMPS_MANIFEST]: JSON.stringify(ownManifest, null, 2) + '\n',
    };
    const up2 = upgradeFromSeed(rewritten, nextSeed);
    const got2 = JSON.parse(up2.files[STAMPS_MANIFEST]);
    expect(got2.stamps.well).toEqual(oldManifest.stamps.well);
    expect(got2.stamps.ziggurat).toEqual(VALID_ZIGGURAT);
    expect(got2.stamps.amphitheatre).toEqual(VALID_ZIGGURAT);
    expect(upgradeFromSeed(up2.files, nextSeed).changes[STAMPS_MANIFEST]).toBeUndefined();

    // Direct `keepEnvironments` and `heldFromSeed`.
    expect(keepEnvironments(oldText, nextSeed[STAMPS_MANIFEST])).toContain('"amphitheatre"');
    expect(JSON.parse(keepEnvironments(oldText, nextSeed[STAMPS_MANIFEST])).stamps.well).toEqual(oldManifest.stamps.well);
    expect(heldFromSeed(rewritten, nextSeed, STAMPS_MANIFEST)).toMatch(/disegna i luoghi/);
    const deleted = { ...rewritten };
    delete deleted[STAMPS_MANIFEST];
    expect(heldFromSeed(deleted, nextSeed, STAMPS_MANIFEST)).toBeUndefined();
  });
});

describe('validatore e posa di forme nuove (T779)', () => {
  it('una forma nuova valida passa il validatore, compila e si posa con lotto e porta raggiungibile', () => {
    expect(stampShapeErrors('ziggurat', VALID_ZIGGURAT)).toEqual([]);
    expect(stampShapeErrors('obelisk', { description: 'un obelisco nel piazzale', rows: ['RRR', 'RKR', 'RRR'] })).toEqual([]);
    expect(stampShapeErrors('cottage', { house: { w: [4, 6], h: [4, 5] } })).toEqual([]);

    const customStamps = { ...SEED_STAMPS, ziggurat: VALID_ZIGGURAT };
    expect(hasStampShape('ziggurat', customStamps)).toBe(true);
    expect(knownStampShapes(customStamps)).toContain('ziggurat');
    expect(knownStampShapes(customStamps).length).toBe(STAMP_SHAPES.length + 1);

    const prog: MjNode = { type: 'stamp', shape: 'ziggurat' };
    expect(() => compile(prog, 0, customStamps)).not.toThrow();
    expect(repairProgram(prog, [], 0, customStamps)).toEqual(prog);

    const draft = Array.from({ length: 18 }, () => 'g'.repeat(18));
    const r = layout(draft, palette, { cx: 2, cy: 3, seed: 11, pathCode: 'p', metric: true, program: prog, stamps: customStamps });
    expect(r.lots.length).toBe(1);
    const b = r.lots[0]!;
    expect([b.x1 - b.x0 + 1, b.y1 - b.y0 + 1]).toEqual([7, 7]);
    expect(b.doors.length).toBe(1);
    expect(r.reachable.has(b.doors[0]!)).toBe(true);

    // Direct `stamp()` with custom shape works too.
    const cells = Array(18 * 18).fill('g');
    expect(stamp(cells, 18, 18, undefined, 'ziggurat', defaultCodes(palette, 'p'), new Rng(5), undefined, { vpt: STRUCTURE_VPT, metric: true, claimed: new Set(), stamps: customStamps })).toBe(true);
    expect(cells.filter((c) => c === 'f').length).toBe(25);
  });

  it('ogni forma guasta è rifiutata col motivo', () => {
    // Bad id, procedural id, built-in collision.
    expect(stampShapeErrors('Ziggurat', VALID_ZIGGURAT).join()).toMatch(/id non valido/);
    expect(stampShapeErrors('con', VALID_ZIGGURAT).join()).toMatch(/id non valido/);
    for (const p of PROCEDURAL_STAMPS) expect(stampShapeErrors(p, VALID_ZIGGURAT).join(), p).toMatch(/procedura del kernel/);
    expect(stampShapeErrors('castle', VALID_ZIGGURAT).join()).toMatch(/forma del seme/);

    // Missing or conflicting pattern fields.
    expect(stampPatternErrors({}, 't').join()).toMatch(/richiede "rows" .* "house" oppure "program"/);
    expect(stampPatternErrors({ rows: ['RRR'], house: { w: [4, 4], h: [4, 4] } }, 't').join()).toMatch(/una sola fra/);

    // Jagged, empty, oversized, unknown role letter.
    expect(stampShapeErrors('jagged', { rows: ['RRRR', 'RRR'] }).join()).toMatch(/stessa lunghezza/);
    expect(stampShapeErrors('blank', { rows: ['...', '...'] }).join()).toMatch(/griglia vuota/);
    expect(stampShapeErrors('huge', { rows: Array(17).fill('R'.repeat(17)) }).join()).toMatch(/1..16/);
    expect(stampShapeErrors('badch', { rows: ['RRR', 'RZR', 'RRR'] }).join()).toMatch(/lettera sconosciuta «Z»/);

    // Unenclosed indoor floor.
    expect(stampShapeErrors('openfloor', { rows: ['WWWW', 'WFFG', 'WFFW', 'WWDW'] }).join()).toMatch(/pavimento interno.*non chiuso/);
    expect(stampShapeErrors('edgefloor', { rows: ['FFFF', 'WWWW', 'WWDW', 'GGGG'] }).join()).toMatch(/sul bordo/);

    // Building without a door.
    expect(stampShapeErrors('nodoor', { rows: ['WWWW', 'WFFW', 'WFFW', 'WWWW'] }).join()).toMatch(/senza porta/);

    // Building narrower than 4×4 (MEDIUM_LOT).
    expect(stampShapeErrors('tiny', { rows: ['WWW', 'WFW', 'WDW'] }).join()).toMatch(/3×3.*almeno 4×4/);

    // Unreachable door (moat without a bridge, or outer wall without a gate — rule 10).
    expect(
      stampShapeErrors('nobridge', {
        rows: [
          '~~~~~~~~',
          '~GGGGGG~',
          '~GWWWWG~',
          '~GWFFWG~',
          '~GWFFWG~',
          '~GWWDWG~',
          '~GGGGGG~',
          '~~~~~~~~',
        ],
      }).join(),
    ).toMatch(/non è raggiungibile dall'esterno/);

    // Invalid house ranges.
    expect(stampShapeErrors('smallhouse', { house: { w: [3, 4], h: [4, 5] } }).join()).toMatch(/intervallo non valido/);
    expect(stampShapeErrors('revh', { house: { w: [8, 6], h: [4, 5] } }).join()).toMatch(/intervallo non valido/);

    // Too many shapes, or stamps on a non-data manifest.
    const tooMany: Record<string, StampDef> = {};
    for (let i = 0; i <= STAMP_LIMITS.maxShapes; i++) tooMany[`s${i}`] = { rows: ['RRR', 'R~R', 'RRR'] };
    expect(stampsErrors(tooMany).join()).toMatch(new RegExp(`al più ${STAMP_LIMITS.maxShapes}`));

    const v = new Validator({} as Sandbox);
    const badKind = JSON.stringify({ id: 'obj.bad', name: 'Bad', kind: 'entity', appearance: { glyph: 'x', color: '#ffffff' }, stamps: { ziggurat: VALID_ZIGGURAT } });
    expect(v.parseManifest('modules/obj.bad/manifest.json', badKind).errors.join()).toMatch(/stamps vale solo in un modulo data/);
  });
});

describe('il Cartografo scrive forme nuove (T779)', () => {
  it('cartographer.environment accetta una forma nuova valida, la scrive in world.stamps e la posa nel mondo', async () => {
    const k = await Kernel.boot({ files: born(), seed: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
    const res = await k.createEnvironment('una ziggurat nel deserto');
    expect(res.ok, res.summary).toBe(true);
    expect(res.summary).toContain('ziggurat');
    expect(k.stampCatalog().ziggurat).toBeDefined();
    const manifest = JSON.parse(k.repo.head().files[STAMPS_MANIFEST]);
    expect(manifest.stamps.ziggurat).toBeDefined();
    expect(k.content.layouts.ziggurat_sabbie).toBeDefined();
    // Lay out a chunk using the new environment and its new stamp.
    const r = layout(Array.from({ length: 18 }, () => 'g'.repeat(18)), k.palette, {
      cx: 4,
      cy: 4,
      seed: k.config.seed,
      pathCode: 'p',
      metric: true,
      program: k.content.layouts.ziggurat_sabbie.program,
      stamps: k.stampCatalog(),
    });
    expect(r.lots.length).toBe(1);
    expect(r.reachable.has(r.lots[0]!.doors[0]!)).toBe(true);
  }, 60_000);

  it('cartographer.environment rifiuta una forma guasta rimandando il motivo al Cartografo', async () => {
    const feedbacks: string[] = [];
    class BrokenStampAi extends MockAiModels {
      private calls = 0;
      async text(call: TextCall): Promise<string> {
        if (call.task === 'cartographer.environment') {
          this.calls++;
          if (call.prompt.includes('THE PREVIOUS ATTEMPT DID NOT WORK')) feedbacks.push(call.prompt);
          // Always return a stamp whose building has no door.
          return JSON.stringify({
            id: 'cripta_chiusa',
            name: 'Cripta chiusa',
            description: 'un blocco chiuso senza porta',
            type: 'outdoor',
            new_stamps: [{ id: 'closed_box', description: 'scatola chiusa', rows: ['WWWW', 'WFFW', 'WFFW', 'WWWW'] }],
            program_json: JSON.stringify({ type: 'stamp', shape: 'closed_box' }),
            new_terrains: [],
            region: { name: 'Cripta chiusa', description: 'chiusa', direction: 'north', distance: 4, radius: 1 },
          });
        }
        return super.text(call);
      }
      get count(): number {
        return this.calls;
      }
    }
    const ai = new BrokenStampAi();
    const k = await Kernel.boot({ files: born(), seed: bundledFiles, store: memoryStore(), ai });
    const res = await k.createEnvironment('una cripta chiusa');
    expect(res.ok).toBe(false);
    expect(res.summary).toMatch(/senza porta/);
    expect(ai.count).toBe(2);
    expect(feedbacks[0]).toMatch(/senza porta/);
    expect(k.stampCatalog().closed_box).toBeUndefined();
    expect(JSON.parse(k.repo.head().files[STAMPS_MANIFEST]).stamps.closed_box).toBeUndefined();
  }, 60_000);

  it('genesis.layouts accetta forme nuove valide e scarta quelle guaste col motivo', async () => {
    class GenesisStampAi extends MockAiModels {
      async text(call: TextCall): Promise<string> {
        if (call.task === 'genesis.layouts') {
          const base = JSON.parse(await super.text(call));
          base.new_stamps = [
            { id: 'ziggurat', ...VALID_ZIGGURAT },
            { id: 'broken_box', rows: ['WWWW', 'WFFW', 'WFFW', 'WWWW'] },
          ];
          base.environments.push({
            id: 'santuario',
            name: 'Santuario a gradoni',
            description: 'un santuario con la forma nuova',
            type: 'outdoor',
            biome: ['grassland', 'sand'],
            program_json: JSON.stringify({ type: 'sequence', children: [{ type: 'prl', rules: [{ in: 't', out: 'g', p: 0.7 }] }, { type: 'stamp', shape: 'ziggurat' }] }),
          });
          return JSON.stringify(base);
        }
        return super.text(call);
      }
    }
    const ai = new GenesisStampAi();
    const council = new Council(ai, () => ({ files: bundledFiles, palette, catalog: [] }));
    const v = new Validator({} as Sandbox);
    const drafts = [Array.from({ length: 18 }, () => 'g'.repeat(18))];
    const plan = await planGenesis(
      council,
      'Un mondo antico di templi a gradoni nel deserto.',
      bundledFiles,
      (id, def, pal, strata, stamps) => v.validateEnvironment(id, def, pal, drafts, strata, stamps),
    );
    expect(plan.files[STAMPS_MANIFEST]).toBeDefined();
    const saved = JSON.parse(plan.files[STAMPS_MANIFEST]);
    expect(saved.stamps.ziggurat).toBeDefined();
    expect(saved.stamps.broken_box).toBeUndefined();
    const savedLayouts = JSON.parse(plan.files['modules/world.layouts/manifest.json']);
    expect(savedLayouts.layouts.santuario).toBeDefined();
    expect(council.feed.some((e) => e.kind === 'scarta' && e.text.includes('broken_box') && e.text.includes('senza porta'))).toBe(true);
  }, 60_000);
});
