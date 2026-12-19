// The Victorian London of orichalcum (T616, D1 of T596; the author's 29/11 and 30/11): the seed's set of the steampunk redrawn — the narrow
// houses of the rows two bays wide, touching, their heights from house to house; the terraces with their iron railings («terrazzino in
// metallo»), the bridges of wrought iron between two terraces, crossed by the kernel's walk; the fire escapes of iron to a door; the corner
// tower with its copper dome and its lantern, the accent of a complex; and the kernel's ornaments of a typology (the clocks, the gears, the
// copper pipes, the iron stacks, the warm glass, the beams over the shop), only look, never before a body. Offline: no model is called.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { BAY, brickModules, structuralSet } from '../src/kernel/bricks';
import { buildComplex, complexModules, moduleFiles, runMassing, typologiesErrors, typologyErrors, type ComplexModule, type ComplexResult, type TypologySpec } from '../src/kernel/complex';
import { measureMassing, premisesFor, proveMassing } from '../src/kernel/massing';
import { groundOfForm, walkIn } from '../src/kernel/forms';
import { BRICK_VPT } from '../src/kernel/bricks';
import { DX, DY } from '../src/mj/wfc';

const modules = complexModules(bundledFiles);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;
const steam = mod('steampunk');
const files = moduleFiles(bundledFiles, steam.dir);
const typology = (id: string): TypologySpec => steam.typologies.find((t) => t.id === id)!;
const built = new Map<string, ComplexResult>();
const complex = (name: string, seed: number): ComplexResult => {
  const k = `${name}|${seed}`;
  if (!built.has(k)) built.set(k, buildComplex(steam, files, name, seed));
  return built.get(k)!;
};
/** The names of the colours of a complex's voxels, with how many. */
const named = (r: ComplexResult) => {
  const out = new Map<string, number>();
  const byCode = r.grid.alphabet.map((ch) => r.palette[ch]?.name ?? '');
  for (const c of r.grid.cells) if (c) out.set(byCode[c], (out.get(byCode[c]) ?? 0) + 1);
  return out;
};
/** Whether a way of air crosses the walls on side `d` of a bay (four voxels across them, a body's height, four voxels along at least). */
function doorway(r: ComplexResult, at: [number, number, number], d: number): boolean {
  // Over its underground (T614): the storeys start above its base.
  const g = r.grid, S = r.info.storey, base = r.info.under?.base ?? 0;
  const air = (x: number, y: number, z: number) => x < 0 || y < 0 || z < 0 || x >= g.X || y >= g.Y || z >= g.Z || g.cells[x + y * g.X + z * g.X * g.Y] === 0;
  const z0 = base + at[2] * S + 3;
  let run = 0;
  for (let t = 0; t < BAY; t++) {
    let open = true;
    for (let k = -2; k < 2 && open; k++) {
      const [x, y] = d % 2 === 0 ? [(at[0] + (d === 0 ? 1 : 0)) * BAY + k, at[1] * BAY + t] : [at[0] * BAY + t, (at[1] + (d === 1 ? 1 : 0)) * BAY + k];
      for (let z = z0; z < z0 + 20 && open; z++) if (!air(x, y, z)) open = false;
    }
    run = open ? run + 1 : 0;
    if (run >= 4) return true;
  }
  return false;
}

/** The lowest voxel of a colour's name (or Infinity). */
const lowest = (r: ComplexResult, name: string) => {
  const g = r.grid;
  const codes = new Set(g.alphabet.flatMap((ch, i) => (r.palette[ch]?.name === name ? [i] : [])));
  for (let z = 0; z < g.Z; z++) for (let i = z * g.X * g.Y; i < (z + 1) * g.X * g.Y; i++) if (codes.has(g.cells[i])) return z;
  return Infinity;
};

describe('il set dello steampunk (T616)', () => {
  const sets = new Map(brickModules(bundledFiles).map((m) => [m.spec.setting, structuralSet(m.spec, bundledFiles, m.dir).set!]));
  it('ha le stanze delle case strette, le ringhiere di ferro dei terrazzini, il ponte ad arco di ferro, solo lui', () => {
    const s = sets.get('steampunk')!;
    const names = s.bricks.map((b) => b.name);
    for (const n of ['porta-testa', 'stanza-stretta', 'stanza-fondo', 'ingresso-stretto']) {
      expect(names, n).toContain(n);
      for (const other of ['neapolis', 'aurora']) expect(sets.get(other)!.bricks.map((b) => b.name)).not.toContain(n);
    }
    const letterAt = (setting: string, brick: string, x: number, y: number, z: number) => {
      const set = sets.get(setting)!;
      return set.alphabet[set.bricks.find((b) => b.name === brick)!.voxels.get(x, y, z)];
    };
    // The terrace's edge: iron posts and rails, the brass handrail, in the steampunk; the parapet of masonry in neapolis.
    expect(letterAt('steampunk', 'tetto-bordo', 1, 0, 3)).toBe('Y');
    expect(letterAt('steampunk', 'tetto-bordo', 2, 0, 3)).toBe('.');
    expect(letterAt('steampunk', 'tetto-bordo', 2, 0, 7)).toBe('A');
    expect(letterAt('neapolis', 'tetto-bordo', 2, 0, 3)).toBe('W');
    // The bridge: a deck of iron plates under an arch; neapolis keeps T543's slab.
    expect(letterAt('steampunk', 'ponte', 16, 16, 0)).toBe('J');
    expect(letterAt('steampunk', 'ponte', 0, 16, 14)).toBe('A');
    // The brass, the copper and the iron of the steampunk's set, its own colours.
    const steamLetters = JSON.parse(bundledFiles[`${steam.dir}manifest.json`]).bricks.letters;
    expect([steamLetters.A.color, steamLetters.U.color, steamLetters.J.color]).toEqual(['b08a3a', 'b06a34', '3a3430']);
    expect(letterAt('neapolis', 'ponte', 16, 16, 0)).toBe('F');
    // The turret's lid of the terrace's iron, the roofs without solar panels (a Victorian London).
    expect(letterAt('steampunk', 'torrino', 16, 16, 31)).toBe('R');
    expect(names.some((n) => n.includes('solar'))).toBe(false);
    expect(names).toEqual(expect.arrayContaining(['tetto-boiler', 'tetto-stack', 'tetto-vane']));
  });
});

describe('le schiere di orichalcum (T616)', () => {
  it('le premesse dell’autore: da due a quattro piani, almeno due edifici sul lotto; le case accostate in fila, mai due di una casa', () => {
    expect(steam.premises).toEqual({ storeys: { min: 2, max: 4 }, footprint: { max: 16 }, buildings: { min: 2 }, attic: 0.25 });
    // The station's hall alone, as neapolis's tower: a building on a lot of its own.
    expect(premisesFor(steam, steam.massings.find((m) => m.name === 'station')!).buildings).toBeUndefined();
    let touching = 0, n = 0;
    for (const name of ['lot', 'block'])
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const spec = steam.massings.find((m) => m.name === name)!;
        const r = runMassing(steam, spec, files[steam.dir + spec.program], seed);
        const m = measureMassing(r.massing, r.buildings, seed);
        expect(m.buildings, `${name} ${seed}`).toBeGreaterThanOrEqual(2);
        expect(m.storeys.min).toBeGreaterThanOrEqual(2);
        expect(m.storeys.max).toBeLessThanOrEqual(4);
        // A narrow house: two bays wide and three deep (six bays); the tower nine.
        expect(m.footprint.max).toBeLessThanOrEqual(9);
        touching += m.touching;
        n++;
        // The corner tower at most once (the accent of a complex).
        expect(r.buildings.filter((b) => b.typology.id === 'torre-orologio').reduce((k, b) => k + (b.columns.length === 9 ? 1 : 0), 0)).toBeLessThanOrEqual(1);
      }
    expect(touching / n).toBeGreaterThan(0.6);
  });

  it('reggono il collaudo di una massa: le premesse sui sei semi, l’onda che si chiude da sé ai tre semi, il cammino del kernel', { timeout: 180_000 }, () => {
    for (const name of ['lot', 'block']) {
      const spec = steam.massings.find((m) => m.name === name)!;
      expect(proveMassing(steam, files, spec, files[steam.dir + spec.program], { weave: true }).errors, name).toEqual([]);
    }
  });

  it('si tessono al loro seme, col cammino del kernel: il pian terreno raggiunto, i muri di confine interi', { timeout: 120_000 }, () => {
    for (const [name, seed] of [['lot', 1], ['lot', 2], ['lot', 3], ['block', 1], ['block', 2]] as const) {
      const r = complex(name, seed);
      expect(r.info.proof.onlyGraph, `${name} ${seed}`).toEqual([]);
      expect(r.info.proof.groundOut, `${name} ${seed}`).toEqual([]);
      expect(r.info.problems).toBeUndefined();
    }
  });

  it('la scala d’emergenza di ferro porta a una porta del primo piano; i ponti di ferro fra due terrazzi si attraversano', { timeout: 180_000 }, () => {
    let bridges = 0;
    for (const [name, seed] of [['lot', 2], ['lot', 4], ['block', 2], ['block', 3]] as const) {
      const r = complex(name, seed);
      const g = r.grid, S = r.info.storey;
      // The walk of the kernel from outside on the final voxels: the bays where a body stands.
      // Over its underground (T614), from the street as the proof walks (`proveComplex`): its base under the street, the cellar rule.
      const base = r.info.under?.base ?? 0;
      const vg = { X: g.X, Y: g.Y, Z: g.Z, cells: g.cells, alphabet: g.alphabet };
      const walked = walkIn(vg, r.palette, BRICK_VPT, base, [], 1, base ? { ground: groundOfForm(vg, r.palette, BRICK_VPT, base) } : {});
      const reached = new Set(walked.celle.map((c) => `${Math.floor(c.x / BAY)},${Math.floor(c.y / BAY)},${Math.floor((c.z - base) / S)}`));
      for (const b of r.info.record.bays.filter((x) => x.tags.includes('bridge'))) {
        bridges++;
        expect(reached.has(`${b.at[0]},${b.at[1]},${b.at[2]}`), `${name} ${seed}: il ponte in ${b.at}`).toBe(true);
      }
      // Every fire escape: its landing on the first storey reached, and the bay of the house beside it (a room, a corridor) too.
      const heads = r.info.record.bays.filter((x) => x.tags.includes('fire-escape') && x.at[2] === 1 && x.cell === '0,1,1');
      expect(heads.length, `${name} ${seed}`).toBeGreaterThan(0);
      for (const h of heads) {
        expect(reached.has(`${h.at[0]},${h.at[1]},1`), `${name} ${seed}: la scala in ${h.at}`).toBe(true);
        const d = [0, 1, 2, 3].find((e) => r.info.record.bays.some((q) => q.at[0] === h.at[0] + DX[e] && q.at[1] === h.at[1] + DY[e] && q.at[2] === 1 && q.building !== undefined && ['room', 'corridor'].some((t) => q.tags.includes(t))));
        expect(d, `${name} ${seed}: la casa in cima alla scala ${h.at}`).toBeDefined();
        expect(reached.has(`${h.at[0] + DX[d!]},${h.at[1] + DY[d!]},1`)).toBe(true);
        // The door at its head: a way of air through the wall, from the landing up to a body's head.
        expect(doorway(r, h.at, d!), `${name} ${seed}: la porta in cima alla scala ${h.at}`).toBe(true);
      }
    }
    expect(bridges).toBeGreaterThan(0);
  });
});

describe('gli ornamenti delle tipologie (T616)', () => {
  it('le tipologie dello steampunk: la Londra vittoriana, i metalli, la luce calda delle finestre', () => {
    expect(steam.typologies.map((t) => t.id)).toEqual(['casa-mattoni', 'casa-intonaco', 'officina', 'albergo-ghisa', 'torre-orologio', 'stazione-cupola']);
    expect(typology('casa-mattoni')).toMatchObject({ window: 'arched', ground: 'shops', signs: true, roof: 'pitched', dormers: true, texture: 'brick', pipes: true });
    expect(typology('casa-intonaco')).toMatchObject({ timber: true, ground: 'shops', plinth: 'brick', dormers: true });
    expect(typology('officina')).toMatchObject({ window: 'glazing', stacks: 2, clock: true, gears: true, pipes: true });
    expect(typology('torre-orologio')).toMatchObject({ roof: 'dome', lantern: true, clock: true, gears: true });
    for (const id of ['casa-mattoni', 'casa-intonaco', 'officina', 'albergo-ghisa', 'torre-orologio']) expect(typology(id).palette.glass, id).toBe('e9b955');
    // The station's typology as it was (T597).
    expect(typology('stazione-cupola').palette.glass).toBeUndefined();
  });

  it('il kernel le tiene alla coerenza: la lanterna su una cupola, le ciminiere di ferro su un tetto a falde, l’ottone che si legge sul muro', () => {
    const t = typology('torre-orologio');
    expect(typologyErrors(t)).toEqual([]);
    expect(typologyErrors({ ...t, roof: 'pitched' }).join()).toMatch(/lanterna/);
    expect(typologyErrors({ ...typology('officina'), roof: 'dome' }).join()).toMatch(/ciminiere di ferro/);
    expect(typologyErrors({ ...t, palette: { ...t.palette, accent: t.palette.wall } }).join()).toMatch(/palette.accent/);
    expect(typologyErrors({ ...t, palette: { ...t.palette, glass: t.palette.wall } }).join()).toMatch(/colore del vetro/);
    const man = JSON.parse(bundledFiles[`${steam.dir}manifest.json`]);
    const with_ = (patch: Record<string, unknown>) => typologiesErrors([{ ...man.typologies[0], ...patch }]).join();
    expect(with_({ clock: 'sì' })).toMatch(/clock booleano/);
    expect(with_({ stacks: 5 })).toMatch(/stacks/);
    expect(with_({ palette: { ...man.typologies[0].palette, glass: 'oro' } })).toMatch(/palette.glass/);
    expect(with_({})).toBe('');
  });

  it('nel complesso: gli orologi, gli ingranaggi, i tubi di rame, le ciminiere di ferro, la lanterna; mai al pian terreno né davanti a chi cammina', { timeout: 180_000 }, () => {
    const total = { clocks: 0, gears: 0, pipes: 0, stacks: 0, lanterns: 0 };
    for (const [name, seed] of [['lot', 1], ['lot', 2], ['block', 1], ['block', 3]] as const) {
      const r = complex(name, seed);
      total.clocks += r.facades.ornaments.clocks;
      total.gears += r.facades.ornaments.gears;
      total.pipes += r.facades.ornaments.pipes;
      total.stacks += r.roofs.stacks;
      total.lanterns += r.roofs.lanterns;
      // Over its underground (T614), whose base is under the street.
      const S = r.info.storey, base = r.info.under?.base ?? 0;
      // The pipes and the gears above the ground storey; the beams of a plastered house only above its shop of brick.
      for (const n of ['tubo', 'ingranaggio', 'travi']) expect(lowest(r, n), `${name} ${seed} ${n}`).toBeGreaterThanOrEqual(base + S);
      expect(Object.keys(r.palette).length).toBeLessThanOrEqual(255);
    }
    expect(total.clocks).toBeGreaterThan(0);
    expect(total.gears).toBeGreaterThan(0);
    expect(total.pipes).toBeGreaterThan(0);
    expect(total.stacks).toBeGreaterThan(0);
    expect(total.lanterns).toBeGreaterThan(0);
    const names = named(complex('block', 3));
    for (const n of ['quadrante di vetro', 'ingranaggio', 'tubo', 'ciminiera', 'cerchio della ciminiera', 'lanterna', 'cupola']) expect(names.get(n), n).toBeGreaterThan(0);
  });

  it('le altre ambientazioni non cambiano: nessun ornamento nuovo nei loro complessi', { timeout: 120_000 }, () => {
    for (const setting of ['neapolis', 'aurora']) {
      const m = mod(setting);
      const r = buildComplex(m, moduleFiles(bundledFiles, m.dir), 'lot', 1);
      const names = new Set(Object.values(r.palette).map((p) => p.name));
      for (const n of ['quadrante di vetro', 'ingranaggio', 'tubo', 'ciminiera', 'cerchio della ciminiera']) expect(names.has(n), `${setting} ${n}`).toBe(false);
      expect(r.facades.ornaments).toEqual({ clocks: 0, gears: 0, pipes: 0 });
      expect(r.roofs.stacks + r.roofs.lanterns).toBe(0);
    }
  });
});
