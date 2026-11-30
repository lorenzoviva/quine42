// The structural set of the underground in the kernel (T611, U1 of docs/design/sottosuolo-a-blocchi.md, ADR-0306): the manifest's `under`
// beside `bricks` (`layer: "under"`, the letters of `UNDER_ROLES`, the tags of `UNDER_TAGS`, the programs in under/), its validator, the walk
// of a brick from the floors of its passages (`fromFloors`), the test massings of the underground and the seed's set of neapolis (T598's).
// Offline: no model is called.

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BODY_H, FACE_STEP, STOREY, UNDER_ROLES, brickModules, brickSetErrors, structuralSet, tagsOfLayer, underSetErrors, type BrickSet, type BrickSetSpec } from '../src/kernel/bricks';
import { paletteOfSet, proveSet, stackedOnly, testMassings, walkBrick } from '../src/kernel/brickproof';
import { walkIn } from '../src/kernel/forms';
import { Validator } from '../src/kernel/validator';
import { playerFiles } from '../src/session/files';
import { seedFiles } from '../tools/bricks/seme';

const ROOT = path.resolve(__dirname, '..');
const files: Record<string, string> = {};
const walk = (dir: string) => {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else files[path.relative(path.join(ROOT, 'universe'), p).split(path.sep).join('/')] = fs.readFileSync(p, 'utf8');
  }
};
walk(path.join(ROOT, 'universe/modules/bricks.neapolis'));

const mod = brickModules(files).find((m) => m.id === 'bricks.neapolis')!;
const manifest = JSON.parse(files[`${mod.dir}manifest.json`]);
let cached: BrickSet | undefined;
const under = (): BrickSet => {
  if (cached) return cached;
  const { set, errors } = structuralSet(mod.under!, files, mod.dir);
  if (errors.length) throw new Error(errors.join('; '));
  return (cached = set!);
};
const brick = (name: string) => under().bricks.find((b) => b.name === name)!;

describe('il set del sottosuolo del seme (T611)', () => {
  it('sta in bricks.neapolis accanto al set della superficie, scritto dai costruttori di tools/bricks', () => {
    expect(mod.under?.layer).toBe('under');
    expect(mod.under?.setting).toBe('neapolis');
    for (const [rel, text] of Object.entries(seedFiles())) if (rel.startsWith(mod.dir)) expect(files[rel], rel).toBe(text);
    expect(Object.keys(files).filter((p) => p.startsWith(`${mod.dir}under/`))).toHaveLength(mod.under!.bricks.length);
    expect(underSetErrors(manifest)).toEqual([]);
    const v = new Validator({ check: () => undefined } as never);
    expect(v.parseManifest(`${mod.dir}manifest.json`, files[`${mod.dir}manifest.json`]).errors).toEqual([]);
    // The other settings have theirs since T614 (U4): aurora's cellars and crypts, the steampunk's sewers and steam galleries.
    for (const id of ['bricks.aurora', 'bricks.steampunk']) expect(JSON.parse(seedFiles()[`modules/${id}/manifest.json`]).under?.layer).toBe('under');
  });

  it('ha la terra, le cantine, le fogne col tombino, la metropolitana e le scale a segmenti, con le lettere e i tag del sottosuolo', () => {
    const set = under();
    expect(set.bricks).toHaveLength(35);
    expect(set.problems).toEqual([]);
    for (const b of set.bricks) {
      for (const t of b.tags) expect(tagsOfLayer('under'), b.name).toContain(t);
      for (const ls of Object.values(b.roles)) for (const l of ls) expect(UNDER_ROLES, b.name).toHaveProperty(l);
      expect(b.program).toMatch(/^under\//);
    }
    const tagged = (t: string) => set.bricks.filter((b) => b.tags.includes(t as never)).map((b) => b.name);
    expect(tagged('earth')).toEqual(['terra']);
    expect(tagged('manhole')).toEqual(['tombino']);
    expect(tagged('cellar')).toEqual(expect.arrayContaining(['scala-cantina', 'cantina-oooo']));
    expect(tagged('platform').length).toBeGreaterThan(3);
    expect(tagged('tunnel')).toEqual(['galleria', 'binario-stazione']);
    // No brick of the underground has the name of one of the surface: one module, one name a brick.
    const surface = new Set(mod.spec.bricks.map((b) => b.name));
    expect(set.bricks.filter((b) => surface.has(b.name))).toEqual([]);
  });

  it('passa il collaudo: ogni tassello dai suoi passaggi e le tre masse di prova del sottosuolo, grafo e cammino d’accordo', () => {
    const proof = proveSet(under());
    expect(proof.problems).toEqual([]);
    expect(proof.massings.map((m) => m.name)).toEqual(['la cantina sotto il nucleo', 'la fogna con la scala di servizio', 'la scala della metropolitana']);
    const by = Object.fromEntries(proof.massings.map((m) => [m.name, m]));
    expect(by['la cantina sotto il nucleo'].both).toBe(4);
    expect(by['la fogna con la scala di servizio'].both).toBe(5);
    expect(by['la scala della metropolitana'].both).toBe(8);
    for (const m of proof.massings) expect(m.onlyGraph.length + m.onlyWalk.length + m.conflicts.length, m.name).toBe(0);
  }, 60_000);

  it('la banchina sta un gradino sopra il binario, e sopra la banchina c’è un corpo (D1 A di T598)', () => {
    const set = under();
    const top = (name: string, x: number, y: number) => {
      const v = brick(name).voxels;
      let z = 0;
      while (z < v.Z && v.get(x, y, z)) z++;
      return z;
    };
    const platform = top('banchina-oooo', 16, 16);
    const bed = top('binario-stazione', 16, 4);
    expect(platform - bed).toBe(FACE_STEP);
    expect(platform + BODY_H).toBeLessThanOrEqual(STOREY);
    expect(set.faces.find((f) => f.brick === 'binario-stazione')!.faces[1]).toBe('P6o');
  });
});

describe('il cammino di un tassello parte dai pavimenti dei suoi passaggi (T611)', () => {
  it('la banchina, a sei voxel dal fondo, si attraversa; prima il cammino non ci arrivava', () => {
    const set = under();
    const b = brick('banchina-oooo');
    expect(walkBrick(set, b)).toEqual([]);
    // The same walk without the floors it starts from: the platform is a floor the bottom of the grid does not reach.
    const grid = { X: b.voxels.X, Y: b.voxels.Y, Z: b.voxels.Z, cells: b.voxels.cells, alphabet: set.alphabet };
    const from = [[16, 16, 6] as const];
    const without = walkIn(grid, paletteOfSet(set), 16, 0, [], 1, { jumps: false, from, closed: true });
    const withFloors = walkIn(grid, paletteOfSet(set), 16, 0, [], 1, { jumps: false, from, closed: true, fromFloors: true });
    expect(withFloors.celle.length).toBeGreaterThan(20 * without.celle.length);
    expect(withFloors.celle.every((c) => c.z === 6)).toBe(true);
  });

  it('il segmento della scala che passa uno strato si collauda solo impilato, e una massa di prova lo impila', () => {
    const set = under();
    expect(stackedOnly(set, brick('scala-metro-mezzo'))).toBe(true);
    expect(stackedOnly(set, brick('scala-metro-fondo'))).toBe(false);
    expect(walkBrick(set, brick('scala-metro-mezzo'))).toEqual([]);
    expect(walkBrick(set, brick('scala-metro-fondo'))).toEqual([]);
    // Without the foot of the metro's stair, nothing stacks the segment: the proof says so, and that the metro's test massing misses it.
    const spec: BrickSetSpec = { ...mod.under!, bricks: mod.under!.bricks.filter((b) => b.name !== 'scala-metro-fondo') };
    const { set: less } = structuralSet(spec, files, mod.dir);
    expect(testMassings(less!).find((m) => m.name === 'la scala della metropolitana')).toHaveProperty('missing');
    const problems = proveSet(less!).problems.join('\n');
    expect(problems).toMatch(/scala-metro-mezzo: si collauda solo impilato/);
    expect(problems).toMatch(/la scala della metropolitana: il set non ha/);
  }, 60_000);
});

describe('il validatore del formato del sottosuolo (T611)', () => {
  const v = new Validator({ check: () => undefined } as never);
  const errorsOf = (m: unknown) => v.parseManifest('modules/x/manifest.json', JSON.stringify(m)).errors.join('\n');
  const copy = () => JSON.parse(JSON.stringify(manifest));

  it('le lettere della massa e i tag sono quelli del suo strato', () => {
    const m = copy();
    m.under.bricks[0].roles = { '*': 'A' };
    m.under.bricks[1].tags = ['grattacielo'];
    m.bricks.bricks[0].tags = ['sewer'];
    const errs = errorsOf(m);
    expect(errs).toMatch(/roles\.\* vuole lettere della massa del sottosuolo/);
    expect(errs).toMatch(new RegExp(`tassello ${m.under.bricks[1].name}: tags`));
    expect(errs).toMatch(new RegExp(`tassello ${m.bricks.bricks[0].name}: tags`));
    // The surface's letters stay the surface's: a cellar's C is no letter of the massing over the ground.
    expect(brickSetErrors({ ...m.bricks, bricks: [{ ...m.bricks.bricks[0], tags: ['room'], roles: { '*': 'E' } }] }, 'surface').join()).toMatch(/roles/);
  });

  it('under vuole layer "under", i programmi in under/, lo stesso setting e nomi suoi; bricks non è il sottosuolo', () => {
    const m = copy();
    delete m.under.layer;
    m.under.bricks[2].program = 'bricks/terra.xml';
    m.under.bricks[3].name = m.bricks.bricks[0].name;
    m.under.setting = 'aurora';
    const errs = errorsOf(m);
    expect(errs).toMatch(/vuole layer "under"/);
    expect(errs).toMatch(/program, "under\/<nome>\.xml"/);
    expect(errs).toMatch(/ha il nome di uno della superficie/);
    expect(errs).toMatch(/under\.setting/);
    expect(errorsOf({ ...copy(), bricks: { ...copy().bricks, layer: 'under' } })).toMatch(/bricks è il set della superficie/);
    expect(errorsOf({ ...copy(), under: { ...copy().under, layer: 'cantine' } })).toMatch(/under\.layer/);
  });

  it('under sta solo in un modulo data, accanto a bricks', () => {
    const m = copy();
    expect(errorsOf({ ...m, kind: 'entity', appearance: { glyph: 'x', color: '#000000' } })).toMatch(/under vale solo in un modulo data/);
    const { bricks: _b, massings: _m, typologies: _t, premises: _p, quarters: _q, ...alone } = m;
    expect(errorsOf(alone)).toMatch(/sta accanto a bricks/);
    // A module whose underground does not hold keeps its surface: the complexes go on.
    const broken = { ...files, [`${mod.dir}manifest.json`]: JSON.stringify({ ...m, under: { ...m.under, layer: undefined } }) };
    const got = brickModules(broken).find((x) => x.id === 'bricks.neapolis');
    expect(got?.spec.setting).toBe('neapolis');
    expect(got?.under).toBeUndefined();
  });

  it('a un client il set del sottosuolo arriva coi suoi programmi (regola 8f: T612 lo nomina, il client tesse il sottosuolo del complesso)', () => {
    const shown = playerFiles(files);
    expect(JSON.parse(shown[`${mod.dir}manifest.json`]).under).toEqual(manifest.under);
    const programs = Object.keys(files).filter((p) => p.startsWith(`${mod.dir}under/`));
    expect(programs.length).toBe(mod.under!.bricks.length);
    for (const p of programs) expect(shown[p], p).toBe(files[p]);
    expect(shown[`${mod.dir}bricks/porta.xml`]).toBe(files[`${mod.dir}bricks/porta.xml`]);
  });
});
