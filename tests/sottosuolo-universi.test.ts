// The underground by universe (T614, U4 of docs/design/sottosuolo-a-blocchi.md § 7; ADR-0317; D4 A and D5 A to T598): the premises of the
// undergrounds of every setting in the seed's modules (the networks they may dig, the share of the cores with a cellar), the sets and the
// programs of aurora (the cellars and the crypts under its houses, even of two storeys) and of the steampunk (the sewers with their manholes,
// climbed by the ladder of T610, and the steam galleries), the world's networks offered only where a set digs them, the proof of a program
// of the underground (`proveUnder`), the Architect writing the underground of its massing at the Genesis (the Genesis itself is in
// massing.test.ts). Offline: no model is called.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { UNDER_ROLES, tagsOfLayer } from '../src/kernel/bricks';
import { proveSet } from '../src/kernel/brickproof';
import { buildComplex, complexErrors, complexModules, complexSet, complexUnderSet, fabricSources, moduleFiles, runMassing, stitch, underPremisesErrors, wantedBay, weave, weaveUnderground, type ComplexModule } from '../src/kernel/complex';
import { cellMasks } from '../src/kernel/brickfabric';
import { coresOf } from '../src/kernel/complexunder';
import type { Fabric } from '../src/kernel/bricks';
import { askWithin, underNetsOf } from '../src/kernel/complexunder';
import { proveUnder, underPremisesOf } from '../src/kernel/massing';
import { pieceCode, underPiece } from '../src/kernel/undernet';
import { UNDER_TASK, sampleUnder, underPathOf, writeUnder } from '../src/kernel/agents/undermassing';
import { Council } from '../src/kernel/agents/council';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { Validator } from '../src/kernel/validator';
import { seedFiles } from '../tools/bricks/seme';
import { underBlockXml, underLotXml } from '../tools/bricks/undermassing';

const files = bundledFiles;
const modules = complexModules(files);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;
const filesOf = (m: ComplexModule) => moduleFiles(files, m.dir);
/** A program of the underground that digs nothing: the candidates and the colours back to the earth. */
const NOTHING = '<sequence values="Ewabcdef"><prl in="w" out="E"/><prl>' + [...'abcdef'].map((c) => `<rule in="${c}" out="E"/>`).join('') + '</prl></sequence>';

describe('il seme: le premesse e i set del sottosuolo di ogni ambientazione (T614)', () => {
  it('ogni modulo ha le premesse dei suoi sottosuoli e il set; neapolis resta quello di T612', () => {
    expect(mod('neapolis').underPremises).toEqual({ nets: ['cellar', 'sewer', 'metro'], cellars: { min: 0.4 } });
    expect(mod('aurora').underPremises).toEqual({ nets: ['cellar'], cellars: { min: 0.5 } });
    expect(mod('steampunk').underPremises).toEqual({ nets: ['sewer', 'metro'] });
    const v = new Validator({ check: () => undefined } as never);
    for (const m of modules) {
      expect(m.under?.layer, m.setting).toBe('under');
      expect(v.parseManifest(`${m.dir}manifest.json`, files[`${m.dir}manifest.json`]).errors, m.setting).toEqual([]);
      for (const [rel, text] of Object.entries(seedFiles())) if (rel.startsWith(m.dir)) expect(files[rel], rel).toBe(text);
    }
    // neapolis's programs are those of T612 and T613, all three networks.
    expect(files[`${mod('neapolis').dir}massings/under-block.xml`]).toContain(underBlockXml());
    expect(files[`${mod('neapolis').dir}massings/under-lot.xml`]).toContain(underLotXml());
  });

  it('le premesse hanno la loro forma: le reti conosciute e una volta, la quota delle cantine da 0 a 1; stanno accanto al set del sottosuolo', () => {
    expect(underPremisesErrors({ nets: ['cellar'] })).toEqual([]);
    expect(underPremisesErrors({ nets: ['cellar', 'cellar'] }).join()).toMatch(/una volta ciascuna/);
    expect(underPremisesErrors({ nets: ['catacomb'] }).join()).toMatch(/nets/);
    expect(underPremisesErrors({ nets: ['cellar'], cellars: { min: 2 } }).join()).toMatch(/da 0 a 1/);
    expect(underPremisesErrors({ nets: ['sewer'], cellars: { min: 0.5 } }).join()).toMatch(/senza la rete delle cantine/);
    expect(underPremisesErrors({ nets: [], depth: 3 }).join()).toMatch(/non è una premessa del sottosuolo/);
    const manifest = JSON.parse(files[`${mod('aurora').dir}manifest.json`]);
    const { under: _u, ...alone } = manifest;
    expect(complexErrors({ ...alone, massings: manifest.massings.map(({ under: _x, ...m }: Record<string, unknown>) => m) }).join()).toMatch(/underPremises sta accanto a under/);
  });

  it('aurora: le cantine e le cripte di pietra; lo steampunk: le fogne col tubo del vapore e le gallerie del vapore; i set passano il collaudo', () => {
    const names = (s: string) => mod(s).under!.bricks.map((b) => b.name);
    expect(names('aurora').filter((n) => n.startsWith('cripta-')).length).toBe(names('aurora').filter((n) => n.startsWith('cantina-')).length);
    expect(names('aurora')).not.toContain('fogna');
    expect(names('aurora')).not.toContain('galleria');
    expect(names('steampunk')).toEqual(expect.arrayContaining(['fogna', 'tombino', 'scala-servizio', 'galleria', 'binario-stazione', 'scala-metro-fondo', 'scala-metro-mezzo']));
    expect(names('steampunk').some((n) => n.startsWith('cantina-'))).toBe(false);
    for (const s of ['aurora', 'steampunk']) {
      const set = complexUnderSet(mod(s), filesOf(mod(s)))!;
      expect(set, s).toBeTruthy();
      for (const b of set.bricks) {
        for (const t of b.tags) expect(tagsOfLayer('under'), b.name).toContain(t);
        for (const ls of Object.values(b.roles)) for (const l of ls) expect(UNDER_ROLES, b.name).toHaveProperty(l);
      }
      const proof = proveSet(set);
      expect(proof.problems, s).toEqual([]);
    }
    expect(mod('aurora').under!.bricks.filter((b) => b.tags.includes('crypt' as never)).every((b) => b.tags.includes('cellar' as never))).toBe(true);
    // The steampunk's own letters: the copper of the steam's pipes, the boards of the platform.
    expect(mod('steampunk').under!.letters.R?.name).toBe('tubi di rame');
    expect(files[`${mod('steampunk').dir}under/galleria.xml`]).toContain('color="R"');
  });
});

describe('le reti del mondo solo dove il set le scava (T614)', () => {
  it('aurora non riceve fogne né metropolitana; lo steampunk le riceve come neapolis', () => {
    expect(underNetsOf(mod('aurora').under)).toEqual({ sewer: false, metro: false });
    expect(underNetsOf(mod('steampunk').under)).toEqual({ sewer: true, metro: true });
    const piece = underPiece(7, { x: 0, y: 0, side: 2 }, 'block', 0);
    expect(piece.sewer.length).toBe(4);
    const aurora = askWithin(piece, underNetsOf(mod('aurora').under));
    expect(aurora).toEqual({ sewer: [] });
    expect(pieceCode(aurora)).toBe('s0m-');
    expect(askWithin(piece, underNetsOf(mod('steampunk').under))).toEqual(piece);
    // A crossing of two lines renounces only where there is a metro to renounce.
    expect(askWithin({ sewer: [0], metro: 1, renounced: ['metro-crossing'], fed: { sewer: [0], metro: [{ side: 1 }] } }, { sewer: true, metro: false })).toEqual({ sewer: [0], fed: { sewer: [0] } });
  });
});

describe('i sottosuoli del seme nel complesso (T614)', () => {
  /** The surface of a seed of aurora's lot as buildComplex weaves it before its underground. */
  const surface = (seed: number) => {
    const m = mod('aurora'), f = filesOf(m);
    const spec = m.massings.find((x) => x.name === 'lot')!;
    const { massing, buildings } = runMassing(m, spec, f[m.dir + spec.program], seed);
    const set = complexSet(m, f);
    const masks = cellMasks(set, { X: massing.X, Y: massing.Y, Z: massing.Z, letter: massing.letter, building: massing.building, shops: (b) => buildings[b]?.typology.ground === 'shops' });
    const fab: Fabric = { set, X: massing.X, Y: massing.Y, Z: massing.Z, at: weave(set, masks, massing.X, massing.Y, massing.Z, seed).at! };
    stitch(fab, masks, fabricSources(fab, massing), (p, i) => wantedBay(massing)(p, i, massing.X, massing.Y));
    return { m, f, spec, massing, fab };
  };

  it('aurora: il nucleo di una casa di due piani scende col segmento di un piano del set; le cripte accanto alle cantine', () => {
    const { m, f, spec, massing, fab } = surface(6);
    const cores = coresOf(massing, fab);
    expect(cores.length).toBeGreaterThan(0);
    // Under the top of its stair (the turret's segment, nucleo-cima), the set's segment of a storey in the core's turn.
    expect(cores.some((c) => c.segment)).toBe(true);
    for (const c of cores.filter((x) => x.segment)) {
      expect(fab.set.patterns[c.segment![0]].brick.name).toBe('nucleo-piano');
      expect(fab.set.patterns[c.segment![0]].t).toBe(c.t);
      expect(fab.set.patterns[fab.at[c.landing[0] + c.landing[1] * fab.X + fab.X * fab.Y]].brick.name).toBe('nucleo-cima');
    }
    const u = weaveUnderground(complexUnderSet(m, f)!, f[m.dir + spec.under!], massing, fab, 6, 8000, { sewer: [] });
    const names = [...u.fabric!.at].map((i) => u.fabric!.set.patterns[i].brick.name);
    expect(names.filter((n) => n.startsWith('cantina-')).length).toBeGreaterThan(0);
    // The crypts: the same faces as a cellar, drawn by their weight (at the seed 1 one bay in three).
    const one = surface(1);
    const u1 = weaveUnderground(complexUnderSet(m, f)!, f[m.dir + spec.under!], one.massing, one.fab, 1, 8000, { sewer: [] });
    expect([...u1.fabric!.at].some((i) => u1.fabric!.set.patterns[i].brick.name.startsWith('cripta-'))).toBe(true);
    expect(names).toContain('scala-cantina');
  }, 60_000);

  it('aurora: le cantine e le cripte sotto le case, anche di due piani (il nucleo scende col segmento di un piano del set); nessuna fogna', () => {
    const m = mod('aurora');
    const lot = buildComplex(m, filesOf(m), 'lot', 1, { net: { sewer: [0, 2] } }).info;
    expect(lot.underProblem).toBeUndefined();
    expect(lot.under?.bays.C).toBeGreaterThan(0);
    expect(lot.under?.bays.W ?? 0).toBe(0);
    expect(lot.underDug).toMatchObject({ sewer: false, metro: false });
    expect(lot.underDug!.cellars).toBeGreaterThan(0);
    // The walk reached every bay under the ground, and the cellar rule holds.
    expect(lot.proof.under).toMatchObject({ missing: [], cellar: true });
    expect(lot.renounced).toBeUndefined();
  }, 60_000);

  it('steampunk: la fogna col tombino che si sale per la scala a pioli, la galleria del vapore con la stazione sotto un blocco; nessuna cantina', () => {
    const m = mod('steampunk');
    const lot = buildComplex(m, filesOf(m), 'lot', 1, { net: { sewer: [0, 2] } }).info;
    expect(lot.underProblem).toBeUndefined();
    expect(lot.under?.bays.W).toBeGreaterThan(0);
    expect(lot.under?.manholes.length).toBeGreaterThan(0);
    expect(lot.under?.bays.C ?? 0).toBe(0);
    const block = buildComplex(m, filesOf(m), 'block', 1, { net: { sewer: [0, 1, 2, 3], metro: 0 } }).info;
    expect(block.underProblem).toBeUndefined();
    expect(block.underDug).toMatchObject({ sewer: true, metro: true, cellars: 0 });
    expect(block.under?.bays.P).toBeGreaterThan(0);
    expect(block.under?.stairs.map((s) => s.kind)).toEqual(expect.arrayContaining(['service', 'metro']));
    expect(block.proof.under).toMatchObject({ missing: [], cellar: true });
  }, 120_000);
});

describe('il collaudo di un programma del sottosuolo (T614)', () => {
  it('i programmi del seme sul lotto tengono le premesse della loro ambientazione', () => {
    for (const s of ['aurora', 'steampunk']) {
      const m = mod(s);
      const lot = m.massings.find((x) => x.name === 'lot')!;
      const r = proveUnder(m, filesOf(m), lot, filesOf(m)[m.dir + lot.under!]);
      expect(r.errors, s).toEqual([]);
      expect(r.measures.length).toBe(3);
    }
  }, 120_000);

  it('ciò che rompe le premesse o non scava niente non entra, e il motivo lo dice', () => {
    const a = mod('aurora');
    const lot = a.massings.find((x) => x.name === 'lot')!;
    // A program that digs nothing.
    const none = proveUnder(a, filesOf(a), lot, NOTHING);
    expect(none.errors.join()).toMatch(/non scava niente/);
    // neapolis's cellars where the author wants none (the premises without the cellars).
    const n = mod('neapolis');
    const villa = n.massings.find((x) => x.name === 'villa')!;
    const noCellars = proveUnder({ ...n, underPremises: { nets: ['sewer', 'metro'] } }, filesOf(n), villa, filesOf(n)[n.dir + villa.under!]);
    expect(noCellars.errors.join()).toMatch(/scava delle cantine, che questo universo non ha/);
    // neapolis's program in aurora: the world offers no sewer there, so it digs the cellars only, and holds.
    expect(proveUnder(a, filesOf(a), lot, underLotXml()).errors).toEqual([]);
    // A sewer dug anyway, under a building: aurora's set has no brick for it.
    const sewer = NOTHING.replace('values="Ewabcdef">', 'values="EwabcdefW"><one in="a" out="W" steps="1"/>');
    expect(proveUnder(a, filesOf(a), lot, sewer).errors.join()).toMatch(/nessun tassello del sottosuolo di aurora sta su "W"/);
    // The path is the program's own, never the massing's; never on a station.
    expect(proveUnder(a, filesOf(a), { ...lot, under: lot.program }, sampleUnder({ nets: ['cellar'] })).errors.join()).toMatch(/non quello della massa/);
  }, 120_000);
});

describe("l'Architetto scrive il sottosuolo della sua massa (T614)", () => {
  it('coi modelli locali il campione, le reti delle premesse: in aurora le cantine soltanto', () => {
    expect(sampleUnder({ nets: ['cellar'] })).not.toContain('<one in="*ll wEE"');
    expect(sampleUnder({ nets: ['sewer', 'metro'] })).not.toContain('FNB');
    expect(underPathOf('case-sparse')).toBe('massings/under-case-sparse.xml');
    expect(underPathOf('x'.repeat(40))).toMatch(/^massings\/under-x{33}\.xml$/);
  });

  it('un sottosuolo che non scava niente torna una volta col motivo; il secondo che regge entra', async () => {
    const a = mod('aurora');
    const lot = a.massings.find((x) => x.name === 'lot')!;
    const prompts: string[] = [];
    class Twice extends MockAiModels {
      override async text(call: TextCall): Promise<string> {
        if (call.task !== UNDER_TASK) return super.text(call);
        prompts.push(call.prompt);
        return JSON.stringify({ program: prompts.length === 1 ? NOTHING : filesOf(a)[a.dir + lot.under!].replace(/<!--[\s\S]*?-->\s*/g, '') });
      }
    }
    const c = new Council(new Twice(), () => ({ files, palette: {}, catalog: [] }));
    const spec = { ...lot, name: 'borgo', concept: 'un borgo', under: undefined };
    const r = await writeUnder(c, { mod: a, spec, xml: filesOf(a)[a.dir + lot.program], files: filesOf(a), world: 'un borgo di colline' });
    expect(r?.calls).toBe(2);
    expect(r?.path).toBe('massings/under-borgo.xml');
    expect(prompts[0]).toContain('le reti: cellar');
    expect(prompts[1]).toContain('does not hold');
    expect(prompts[1]).toContain('non scava niente');
    expect(underPremisesOf(a).nets).toEqual(['cellar']);
  }, 120_000);
});
