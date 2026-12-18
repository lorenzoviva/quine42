// The proof of a massing on three seeds and the next seed in the world (T617, D2 A of T596): a massing that one of the three seeds of its
// proof does not weave is fragile and goes back to the Architect with the seed and why; in the world, where the seed of a place does not
// weave, the kernel takes the next (`nextComplexSeed`, by count, the same for everyone) up to `COMPLEX_RETRIES`, then the form fails and the
// world notes the shortfall. The fragile massing is the one of the workshops of orichalcum the paid trial found (T596), its choice taken
// away and the seed's typologies in its place. Offline.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { buildComplex, COMPLEX_RETRIES, complexModelId, complexModules, moduleFiles, nextComplexSeed, type ComplexModule } from '../src/kernel/complex';
import { MASSING_WEAVE_SEEDS, proveMassing } from '../src/kernel/massing';
import { MASSING_TASK, readMassing, sampleMassing } from '../src/kernel/agents/architect';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { FileMap } from '../src/kernel/types';

const modules = complexModules(bundledFiles);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;

/** The workshops among courtyards of the paid trial (lab/strutture-modulari/prova-pagata/orichalcum), without the kernel's choice. */
const WORKSHOPS = `<sequence values="ASUOGYHBFqQkKjJbcwWeE" symmetry="(xy)"><one steps="4"><rule in="[USO][USO][USO][USO]/[USO]UU[USO]/[USO]UU[USO]/[USO]UU[USO]/[USO][USO][USO][USO]" out="****/*cc*/*ec*/*Ec*/****"/><rule in="[USO][USO][USO][USO]/[USO]UU[USO]/[USO]UU[USO]/[USO]UU[USO]/[USO][USO][USO][USO]" out="****/*bb*/*bb*/*wW*/****"/><rule in="[USO][USO][USO][USO]/[USO]UU[USO]/[USO]UU[USO]/[USO][USO][USO][USO]" out="****/*bb*/*wW*/****"/></one><prl><rule in="A A A A b" out="b A A A b"/><rule in="A A A A w" out="b A A A w"/><rule in="A A A A W" out="b A A A W"/><rule in="A A A A c" out="c A A A c"/><rule in="A A A A e" out="c A A A e"/><rule in="A A A A E" out="c A A A E"/></prl><prl><rule in="A A b" out="F B H"/><rule in="A A w" out="F j q"/><rule in="A A W" out="F J Q"/><rule in="A A A c" out="F B B H"/><rule in="A A A e" out="F j k q"/><rule in="A A A E" out="F J K Q"/></prl><prl in="U" out="G" p="0.35" steps="1"/><prl in="U" out="Y"/><prl in="O" out="S"/></sequence>`;

/** A massing of `m` read as the Architect's answer, with every typology of the module at the same weight. */
function read(m: ComplexModule, program: string, name: string) {
  const r = readMassing({ name, concept: 'botteghe sparse tra cortili e orti', layers: 4, program, weights: m.typologies.map((t) => ({ typology: t.id, weight: 0.5 })) }, m, new Set(m.massings.map((x) => x.name)));
  if ('error' in r) throw new Error(r.error);
  return r;
}

/** The module with the massing in it, and its files. */
function withMassing(m: ComplexModule, r: ReturnType<typeof read>) {
  return { mod: { ...m, massings: [...m.massings, r.spec] }, files: { ...moduleFiles(bundledFiles, m.dir), [m.dir + r.spec.program]: r.xml } };
}

describe('il collaudo di una massa su tre semi', () => {
  it('tesse tre semi, ognuno da sé; la massa fragile torna col seme e il motivo, quella del campione entra', () => {
    expect(MASSING_WEAVE_SEEDS).toEqual([1, 2, 3]);
    // Without the premise of T616 (two buildings at least on a lot): here the massing is fragile for its wave, not for its houses.
    const s: ComplexModule = { ...mod('steampunk'), premises: { ...mod('steampunk').premises, buildings: undefined } };
    const fragile = read(s, WORKSHOPS, 'officine');
    const p = proveMassing(s, moduleFiles(bundledFiles, s.dir), fragile.spec, fragile.xml, { weave: true });
    // Since T634 the proof says it before the wave, on the letters, with the seed: the landing whose door gives on the air.
    expect(p.errors[0]).toMatch(/^seme 1: il pianerottolo `j` in \d,\d,1 ha la porta solo sul lato opposto alla rampa `J`/);
    expect(p.errors.some((e) => /fragile|l'onda non si chiude/.test(e))).toBe(false);
    // And the wave itself, as before the plan (T724), does not close at those seeds: the door of the landing is the set's, on the air.
    const w = withMassing(s, fragile);
    for (const seed of MASSING_WEAVE_SEEDS) expect(() => buildComplex(w.mod, w.files, fragile.spec.name, seed, { bare: true, retries: 0, plan: false })).toThrow(/l'onda non si chiude/);
    // On its plan the kernel walls that door up (the landing has no room before it), and the same seeds weave.
    for (const seed of MASSING_WEAVE_SEEDS) expect(buildComplex(w.mod, w.files, fragile.spec.name, seed, { bare: true, retries: 0 }).info.seed).toBe(seed);
    // Its premises hold: it is the weave alone that sends it back.
    expect(proveMassing(s, moduleFiles(bundledFiles, s.dir), fragile.spec, fragile.xml).errors).toEqual([]);
    const sample = read(s, sampleMassing(), 'campione');
    expect(proveMassing(s, moduleFiles(bundledFiles, s.dir), sample.spec, sample.xml, { weave: true }).errors).toEqual([]);
  }, 120_000);
});

describe('il seme seguente nel mondo', () => {
  it('dove il seme non si tesse, il seguente che si tesse: per conto, mai per orologio, lo stesso a ogni prova', () => {
    expect(COMPLEX_RETRIES).toBe(7);
    expect([0, 1, 2].map((k) => nextComplexSeed(2, k))).toEqual([2, 1002, 2002]);
    const { mod: m, files } = withMassing(mod('steampunk'), read(mod('steampunk'), WORKSHOPS, 'officine'));
    // The chain is the same whoever decides the inside: here the wave of before the plan (T724), which the fragile massing does not close.
    const old = { bare: true, plan: false } as const;
    // The seed 2 of the place weaves only five seeds later (with the four seeds of before it had no complex).
    const a = buildComplex(m, files, 'officine', 2, old);
    expect(a.info.seed).toBe(5002);
    expect(a.info.late).toBeUndefined();
    const b = buildComplex(m, files, 'officine', 2, old);
    expect(b.info.seed).toBe(a.info.seed);
    expect(Buffer.from(b.grid.cells).equals(Buffer.from(a.grid.cells))).toBe(true);
    // Its seed alone does not weave.
    expect(() => buildComplex(m, files, 'officine', 2, { ...old, retries: 0 })).toThrow(/nessun seme regge .*\(1 da 2\)/);
    // A place none of whose eight seeds weaves: the form fails.
    expect(() => buildComplex(m, files, 'officine', 7, old)).toThrow(/nessun seme regge .*\(8 da 7\)/);
  }, 120_000);

  it('un complesso che non si tesse a nessun seme è una mancanza della massa, e il lotto resta', async () => {
    const a = mod('aurora');
    const r = read(a, WORKSHOPS, 'officine');
    const manifest = JSON.parse(bundledFiles[`${a.dir}manifest.json`]);
    manifest.massings.push(r.spec);
    // The workshops as they are written (T689): aurora's shares of the storeys would lower them, and lowered they weave at every seed.
    delete manifest.premises.storeyShares;
    // A set that cannot dress a plan (T724: no room with one door and three open sides) is woven as before the plan, where the fragile
    // massing does not close at every seed: on its plan the kernel walls up the door that gave on the air, and every seed weaves.
    manifest.bricks.bricks = manifest.bricks.bricks.filter((b: { name: string }) => b.name !== 'porta');
    const cfg = JSON.parse(bundledFiles['universe.json']);
    const files: FileMap = {
      ...bundledFiles,
      'universe.json': JSON.stringify({ ...cfg, complexes: true, ai: { ...cfg.ai, maxModels: 0 } }, null, 2) + '\n',
      [`${a.dir}manifest.json`]: JSON.stringify(manifest, null, 2) + '\n',
      [a.dir + r.spec.program]: r.xml,
    };
    const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    const id = complexModelId('aurora', r.spec.name);
    expect(k.forms.info(id)).toBeTruthy();
    // The seeds of the forms, one after another, until one complex is made and one fails: the first notes nothing, the second its shortfall.
    let ready: number | undefined, failed: number | undefined;
    for (let seed = 1; seed <= 16 && (ready === undefined || failed === undefined); seed++) {
      const before = k.shortfalls.list().length;
      const f = await k.forms.settled(id, seed);
      if (f?.status === 'ready') {
        ready ??= seed;
        expect(f.result?.complex?.massing).toBe('officine');
        expect(k.shortfalls.list()).toHaveLength(before);
      } else {
        expect(f?.status).toBe('failed');
        expect(f?.error).toMatch(/nessun seme regge .*\(8 da /);
        failed ??= seed;
      }
    }
    expect(ready).toBeDefined();
    expect(failed).toBeDefined();
    const noted = k.shortfalls.list();
    expect(noted).toHaveLength(1);
    expect(noted[0]).toMatchObject({ request: `il complesso «${r.spec.concept}» (officine)`, agent: 'sculptor', task: MASSING_TASK, outcome: 'fault' });
    expect(noted[0].reason).toMatch(new RegExp(`^al seme ${failed}: nessun seme regge`));
  }, 180_000);
});
