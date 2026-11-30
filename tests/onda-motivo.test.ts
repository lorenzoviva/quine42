// The reason when the wave of a massing does not close (T618, D3 A of T596): the two massings of the paid trial that fell with «le condizioni
// iniziali sono contraddittorie» alone (the court of neapolis, the first try of the rows of orichalcum) go back to the Architect with the
// bays that contradict the wave, their letters, the side and the faces of the set that do not meet; the turret of the first round, which the
// trial found by exclusion, is found by the same search. Since T634 the proof stops both before the wave, on the letters (`bayErrors`):
// the search answers the wave woven as the proof would weave it. Offline.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { allowsOf, buildComplex, complexModules, complexUnderSet, fabricSources, moduleFiles, runMassing, setOf, stitch, wantedBay, weave, type ComplexModule } from '../src/kernel/complex';
import { preparedUnder, readUnder, underMasks } from '../src/kernel/complexunder';
import type { Fabric } from '../src/kernel/bricks';
import { cellMasks } from '../src/kernel/brickfabric';
import { proveMassing } from '../src/kernel/massing';
import { readMassing, sampleMassing } from '../src/kernel/agents/architect';
import { WAVE_WHY, waveWhy, waveWhyText } from '../src/kernel/wavewhy';
import { CONTRADICTORY_START } from '../src/mj/wfc';

const modules = complexModules(bundledFiles);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;

/** What the wave of a massing says at a seed, woven as the proof weaves it (`explain`), the chain's prefix taken away. */
function woven(trial: ComplexModule, files: Record<string, string>, name: string, seed: number): string {
  try {
    buildComplex(trial, files, name, seed, { bare: true, retries: 0, explain: true });
    return '';
  } catch (e) {
    return (e as Error).message.replace(/^nessun seme regge [^:]*: /, '');
  }
}

/** The court of neapolis (lab/strutture-modulari/prova-pagata/risposte/002): four buildings side by side around the yard. */
const COURT = `<sequence values="ASUOYGHBFqQkKjJabcdefgmnoprstwy" symmetry="(xy)"><one><rule in="OOOOOOO/OUUUUUO/OUUUUUO/OUUUUUO/OUUUUUO/OUUUUUO/OOOOOOO" out="*******/*eefge*/*rYYYt*/*sYGYw*/*pYYYy*/*mnomm*/*******"/></one><prl><rule in="A A A A A A A e" out="a * F B B B B H"/><rule in="A A A A A A A f" out="a * F j k k k q"/><rule in="A A A A A A A g" out="a * F J K K K Q"/><rule in="A A A A A A A m" out="b * F B B B B H"/><rule in="A A A A A A A n" out="b * F j k k k q"/><rule in="A A A A A A A o" out="b * F J K K K Q"/><rule in="A A A A A A A p" out="c * * F B B B H"/><rule in="A A A A A A A r" out="c * * F j k k q"/><rule in="A A A A A A A s" out="c * * F J K K Q"/><rule in="A A A A A A A t" out="d * * F B B B H"/><rule in="A A A A A A A w" out="d * * F j k k q"/><rule in="A A A A A A A y" out="d * * F J K K Q"/></prl><prl in="U" out="Y"/><prl in="O" out="S"/></sequence>`;

/** The first try of the rows of orichalcum (risposte/033): the landing of the core at the end of the row. */
const ROWS = `<sequence values="ASUOGYHBFqQkKjJbcwWeE" symmetry="(xy)"><one steps="3"><rule in="[USO][USO][USO][USO][USO]/[USO]UUU[USO]/[USO]UUU[USO]/[USO][USO][USO][USO][USO]" out="*****/*ccc*/*eEc*/*****"/><rule in="[USO][USO][USO][USO][USO]/[USO]UUU[USO]/[USO]UUU[USO]/[USO][USO][USO][USO][USO]" out="*****/*bbb*/*wWb*/*****"/><rule in="[USO][USO][USO][USO]/[USO]UU[USO]/[USO]UU[USO]/[USO][USO][USO][USO]" out="****/*bb*/*wW*/****"/></one><prl><rule in="A A A A b" out="b A A A b"/><rule in="A A A A w" out="b A A A w"/><rule in="A A A A W" out="b A A A W"/><rule in="A A A A c" out="c A A A c"/><rule in="A A A A e" out="c A A A e"/><rule in="A A A A E" out="c A A A E"/></prl><prl><rule in="A A b" out="F B H"/><rule in="A A w" out="F j q"/><rule in="A A W" out="F J Q"/><rule in="A A A c" out="F B B H"/><rule in="A A A e" out="F j k q"/><rule in="A A A E" out="F J K Q"/></prl><prl in="U" out="G" p="0.3" steps="1"/><prl in="U" out="Y"/><prl in="O" out="S"/></sequence>`;

/** The turret of the first round of neapolis (giro-1/risposte/001), terraces only beside it: now `turretErrors` says it before the wave. */
const TURRET = `<sequence values="ASUOYGHBRqQkKTVvwWa" symmetry="(xy)"><one steps="4"><rule in="[UO][UO][UO][UO]/[UO]UU[UO]/[UO]UU[UO]/[UO][UO][UO][UO]" out="****/*wW*/*vv*/****"/></one><all steps="2"><rule in="AA/AA wW/vv" out="kK/BB ****"/><rule in="AA/AA kK/BB" out="kK/BB ****"/></all><prl p="0.5" steps="2"><rule in="AA/AA kK/BB" out="kK/BB ****"/></prl><all><rule in="AA/AA kK/BB" out="TV/RR ****"/></all><prl><rule in="v" out="H"/><rule in="w" out="q"/><rule in="W" out="Q"/></prl><prl><rule in="A T" out="a *"/><rule in="A V" out="a *"/><rule in="A R" out="a *"/></prl><all in="A a" out="a A"/><prl in="U" out="G" p="0.5" steps="1"/><prl in="U" out="Y"/><prl in="O" out="S"/></sequence>`;

/** A massing of `m` read as the Architect's answer, every typology at the same weight. */
function read(m: ComplexModule, program: string, name: string, layers: number) {
  const r = readMassing({ name, concept: 'un quartiere della prova', layers, program, weights: m.typologies.map((t) => ({ typology: t.id, weight: 0.5 })) }, m, new Set(m.massings.map((x) => x.name)));
  if ('error' in r) throw new Error(r.error);
  return r;
}

/** The wave of a massing at a seed as `buildComplex` weaves it: the set, the masks, the massing. */
function waveOf(m: ComplexModule, program: string, layers: number, seed: number) {
  const r = read(m, program, 'prova', layers);
  const trial = { ...m, massings: [...m.massings, r.spec] };
  const files = { ...moduleFiles(bundledFiles, m.dir), [m.dir + r.spec.program]: r.xml };
  const set = setOf(trial, files);
  const { massing, buildings } = runMassing(trial, r.spec, r.xml, seed);
  const view = { X: massing.X, Y: massing.Y, Z: massing.Z, letter: massing.letter, building: massing.building, shops: (b: number) => buildings[b]?.typology.ground === 'shops', allows: allowsOf(buildings) };
  return { set, view, masks: cellMasks(set, view), trial, files, spec: r.spec };
}

describe("il motivo quando l'onda di una massa non si chiude", () => {
  it('la corte di neapolis torna coi vani: la stanza d’angolo che si aprirebbe solo verso un altro edificio', () => {
    const { trial, files, spec } = waveOf(mod('neapolis'), COURT, 7, 1);
    const seeds = [1, 2, 3].map((seed) => woven(trial, files, spec.name, seed));
    for (const e of seeds) expect(e).toMatch(/^seme \d: l'onda non si chiude/);
    for (const e of seeds) {
      expect(e).toContain(`${CONTRADICTORY_START}: `);
      // The bays, where they are and their letters; the room of the corner and the building beside it.
      expect(e).toMatch(/\d vani non si accordano fra loro \(\d,\d,\d `[A-Za-z]`/);
      expect(e).toMatch(/in \d,\d,4 `B` il tassello «[^»]+» ha [^,]+ verso \d,\d,4 `A`, dove il vicino ha [^;]*aria/);
      expect(e).toMatch(/`B` in \d,\d,4 ci starebbe solo con un passaggio verso \d,\d,4, che è di un altro edificio/);
    }
  }, 120_000);

  it('le file di orichalcum tornano coi vani: la porta del pianerottolo che dà sull’aria', () => {
    // Without the premise of T616 (two buildings at least on a lot): the wave says why, not the premises.
    const s: ComplexModule = { ...mod('steampunk'), premises: { ...mod('steampunk').premises, buildings: undefined } };
    const { trial, files, spec } = waveOf(s, ROWS, 4, 1);
    const seeds = [1, 2, 3].map((seed) => woven(trial, files, spec.name, seed)).filter((e) => /^seme \d: l'onda non si chiude/.test(e));
    expect(seeds.length).toBeGreaterThan(0);
    for (const e of seeds) expect(e).toMatch(/in \d,\d,1 `A` il tassello «aria» ha aria verso \d,\d,1 `[jk]`, dove il vicino ha porta a quota \d/);
  }, 120_000);

  it('il collaudo ferma le due masse prima dell’onda, col vano e la regola (T634): la porta del pianerottolo verso un altro edificio, sull’aria', () => {
    const n = mod('neapolis');
    const court = read(n, COURT, 'corte', 7);
    const p = proveMassing(n, moduleFiles(bundledFiles, n.dir), court.spec, court.xml, { weave: true });
    expect(p.errors.length).toBeGreaterThan(0);
    expect(p.errors.some((e) => /fragile|l'onda non si chiude/.test(e))).toBe(false);
    expect(p.errors[0]).toMatch(/^seme 1: il pianerottolo `q` in \d,\d,0 ha la porta solo sul lato opposto alla rampa `Q`, verso \d,\d: lì c'è un altro edificio/);
    const s: ComplexModule = { ...mod('steampunk'), premises: { ...mod('steampunk').premises, buildings: undefined } };
    const rows = read(s, ROWS, 'file', 4);
    const q = proveMassing(s, moduleFiles(bundledFiles, s.dir), rows.spec, rows.xml, { weave: true });
    expect(q.errors.some((e) => /fragile|l'onda non si chiude/.test(e))).toBe(false);
    expect(q.errors[0]).toMatch(/^seme 1: il pianerottolo `j` in 3,3,1 ha la porta solo sul lato opposto alla rampa `J`, verso 3,4: lì c'è `A`/);
  }, 60_000);

  it('il torrino del primo giro, prima del suo controllo, si trova con la stessa ricerca', () => {
    const { set, view, masks } = waveOf(mod('neapolis'), TURRET, 6, 1);
    const w = waveWhy(set, masks, view)!;
    expect(w.complete).toBe(true);
    expect(w.bays.some((b) => b.letter === 'T')).toBe(true);
    expect(waveWhyText(w)).toMatch(/il tassello «aria» ha aria verso \d,\d,5 `T`, dove il vicino ha porta/);
  });

  it('pura e dentro i suoi tetti: lo stesso motivo a ogni prova, nessuno dove l’onda non contraddice, la ricerca interrotta lo dice', () => {
    const { set, view, masks } = waveOf(mod('steampunk'), ROWS, 4, 2);
    const a = waveWhy(set, masks, view)!;
    const b = waveWhy(set, masks, view)!;
    expect(waveWhyText(a)).toBe(waveWhyText(b));
    expect(a.tries).toBeLessThanOrEqual(WAVE_WHY.tries);
    // Every bay said is needed: without its bans the box would live (the deletion filter keeps only those).
    expect(a.bays.length).toBeGreaterThan(1);
    expect(a.bays.length).toBeLessThan(8);
    const cut = waveWhy(set, masks, view, { tries: 2 })!;
    expect(cut.complete).toBe(false);
    expect(waveWhyText(cut)).toMatch(/ricerca interrotta|si svuota per prima/);
    const sample = waveOf(mod('steampunk'), sampleMassing(), 4, 1);
    expect(waveWhy(sample.set, sample.masks, sample.view)).toBeUndefined();
  });

  it('nel mondo il motivo resta breve: il seme seguente, senza la ricerca', () => {
    const { trial, files, spec } = waveOf(mod('neapolis'), COURT, 7, 1);
    expect(() => buildComplex(trial, files, spec.name, 1, { bare: true, retries: 0 })).toThrow(new RegExp(`seme 1: l'onda non si chiude \\(${CONTRADICTORY_START}\\)`));
    expect(() => buildComplex(trial, files, spec.name, 1, { bare: true, retries: 0, explain: true })).toThrow(/vani non si accordano fra loro/);
  });
  it('regge i lotti di più edifici e il sottosuolo: nessun motivo dove l’onda del seme si chiude, il complesso col suo sottosuolo anche a explain', () => {
    const n = mod('neapolis');
    const files = moduleFiles(bundledFiles, n.dir);
    const set = setOf(n, files);
    // The massings of the seed, the lots of many buildings (T615) among them: their bans do not contradict each other.
    for (const spec of n.massings) {
      const { massing: m, buildings } = runMassing(n, spec, files[n.dir + spec.program], 1);
      const view = { X: m.X, Y: m.Y, Z: m.Z, letter: m.letter, building: m.building, shops: (b: number) => buildings[b]?.typology.ground === 'shops', allows: allowsOf(buildings) };
      expect(waveWhy(set, cellMasks(set, view), view), spec.name).toBeUndefined();
    }
    // The underground of the block (T612): its masks on the columns of the buildings above, read as the search reads a massing.
    const spec = n.massings.find((x) => x.name === 'block')!;
    expect(spec.under).toBeDefined();
    const { massing: m, buildings } = runMassing(n, spec, files[n.dir + spec.program], 1);
    const masks = cellMasks(set, { X: m.X, Y: m.Y, Z: m.Z, letter: m.letter, building: m.building, shops: (b) => buildings[b]?.typology.ground === 'shops', allows: allowsOf(buildings) });
    const w = weave(set, masks, m.X, m.Y, m.Z, 1);
    const f: Fabric = { set, X: m.X, Y: m.Y, Z: m.Z, at: w.at! };
    stitch(f, masks, fabricSources(f, m), (p, i) => wantedBay(m)(p, i, m.X, m.Y));
    const um = readUnder(files[n.dir + spec.under!], preparedUnder(m, f), m, 1);
    const under = complexUnderSet(n, files)!;
    expect(waveWhy(under, underMasks(under, um), { X: um.X, Y: um.Y, Z: um.Z, letter: um.letter, building: um.owner })).toBeUndefined();
    // Asking the reason changes nothing of a complex that weaves: the lot keeps its buildings and its underground.
    const plain = buildComplex(n, files, 'lot', 1);
    const told = buildComplex(n, files, 'lot', 1, { explain: true });
    expect(told.info.under).toEqual(plain.info.under);
    expect(told.info.seed).toBe(plain.info.seed);
    expect(told.info.buildings.length).toBeGreaterThan(1);
    expect(told.info.under).toBeDefined();
  }, 120_000);
});
