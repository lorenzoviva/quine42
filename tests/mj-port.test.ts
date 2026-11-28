// The programs of the contract 0.10 written for 0.11 (T533, A1-8, ADR-0278; src/mj/port.ts, docs/design/markov-allineamento.md § 6.2):
// each rewrite on a small program, what it keeps of our semantics under the original's, and that the seed is of the contract 0.11 already
// (a second port changes nothing in it).

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { run, type Program3 } from '../src/mj/engine';
import { compileMjx } from '../src/mj/model';
import { copiesOf, portProgram, programFor0_11 } from '../src/mj/port';
import type { Semantics } from '../src/mj/random';
import { MJX_LIMITS } from '../src/mj/run';

/** A run's letters, layer by layer (`.` the empty cell), its steps and its end. */
function runs(xml: string, semantics: Semantics, seed = 1): { letters: string; steps: number; finished: boolean } {
  const m = compileMjx(xml, { semantics });
  const r = run(m.program as Program3, seed, 100_000, MJX_LIMITS, { deadline: 5_000 });
  return { letters: Array.from(r.grid.cells, (c) => (c === 0 ? '.' : r.grid.alphabet[c])).join(''), steps: r.steps, finished: r.finished };
}

const kinds = (xml: string) => portProgram(xml).done.map((n) => n.kind);

describe('le riscritture della migrazione 0.10 → 0.11, una alla volta', () => {
  it('d="2": il nodo e la regola che il nostro motore saltava se ne vanno', () => {
    const xml = `<sequence values="BAC" size="3 1 1">\n  <one in="B" out="A" d="2"/>\n  <all>\n    <rule in="B" out="C"/>\n    <rule in="C" out="A" d="2"/>\n  </all>\n</sequence>`;
    const p = portProgram(xml);
    expect(p.xml).not.toMatch(/d="2"/);
    expect(p.done.map((n) => n.kind)).toEqual(['d2', 'd2']);
    expect(runs(p.xml, 'mj').letters).toBe(runs(xml, 'ours').letters);
  });

  it('una sequence dentro una sequence si apre, con la sua symmetry sui figli che non ne hanno', () => {
    const xml = `<sequence values="BAC" size="4 4 1" symmetry="()">\n  <one in="B" out="A" steps="1"/>\n  <sequence symmetry="(xy)">\n    <all in="AB" out="AA"/>\n    <all in="BA" out="CA" symmetry="()"/>\n  </sequence>\n</sequence>`;
    const p = portProgram(xml);
    expect(p.done.map((n) => n.kind)).toEqual(['sequence']);
    expect(p.xml).toBe(`<sequence values="BAC" size="4 4 1" symmetry="()">\n  <one in="B" out="A" steps="1"/>\n  <all in="AB" out="AA" symmetry="(xy)"/>\n  <all in="BA" out="CA" symmetry="()"/>\n</sequence>`);
    // Under ours the same program, voxel for voxel; under the original's the nested sequence would be asked again.
    for (const seed of [1, 2, 3]) expect(runs(p.xml, 'ours', seed)).toEqual(runs(xml, 'ours', seed));
  });

  it('una sequence dentro una map si apre (le strutture del Concilio: 49 programmi negli universi)', () => {
    const xml = `<sequence values="BA" size="4 4 1">\n  <map scale="2 2 1" values="BAC">\n    <rule in="A" out="A"/>\n    <sequence symmetry="(x)">\n      <all in="AB" out="AC"/>\n    </sequence>\n  </map>\n</sequence>`;
    const p = portProgram(xml);
    expect(p.done.map((n) => n.kind)).toEqual(['sequence']);
    expect(p.xml).toContain('    <all in="AB" out="AC" symmetry="(x)"/>\n  </map>');
  });

  it('i nodi dopo una map le vanno dentro, in fondo, con la symmetry che avevano', () => {
    const xml = `<sequence values="BA" size="2 2 1" origin="True">\n  <map scale="2 2 1" values="BAC" symmetry="()">\n    <rule in="A" out="A"/>\n  </map>\n  <!-- on the new grid -->\n  <all in="AB" out="AC"/>\n  <union symbol="+" values="AC"/>\n</sequence>`;
    const p = portProgram(xml);
    expect(p.done.map((n) => n.kind)).toEqual(['moved']);
    expect(p.xml).toBe(`<sequence values="BA" size="2 2 1" origin="True">\n  <map scale="2 2 1" values="BAC" symmetry="()">\n    <rule in="A" out="A"/>\n    <!-- on the new grid -->\n    <all in="AB" out="AC" symmetry="(xyz)"/>\n  </map>\n  <union symbol="+" values="AC"/>\n</sequence>`);
    // The original ends the run with the map's nodes: inside it, the node runs, as ours ran it after.
    expect(runs(p.xml, 'mj').letters).toBe(runs(xml, 'ours').letters);
    expect(runs(xml, 'mj').letters).not.toBe(runs(xml, 'ours').letters);
  });

  it('una regola che non cambia niente se ne va, e il nodo che resta senza regole', () => {
    const xml = `<sequence values="BAK" size="3 1 1">\n  <all in="K" out="K"/>\n  <prl>\n    <rule in="A" out="A"/>\n    <rule in="B" out="A"/>\n  </prl>\n</sequence>`;
    const p = portProgram(xml);
    expect(p.xml).toBe(`<sequence values="BAK" size="3 1 1">\n  <prl>\n    <rule in="B" out="A"/>\n  </prl>\n</sequence>`);
    expect(p.done.map((n) => n.kind)).toEqual(['no-op', 'no-op']);
    // Under the original's semantics the prl with "A" → "A" never finishes.
    expect(runs(xml, 'mj').finished).toBe(false);
    expect(runs(p.xml, 'mj')).toMatchObject({ letters: 'AAA', finished: true });
  });

  it('una regola che può scrivere ciò che c’è combacia solo dove cambia qualcosa: k* → kk diventa k[…], e la all finisce', () => {
    const xml = `<sequence values="BWk" size="6 1 1">\n  <one in="B" out="k" steps="1"/>\n  <all in="k*" out="kk"/>\n</sequence>`;
    const p = portProgram(xml);
    expect(p.xml).toContain('<all in="k[BW]" out="kk"/>');
    expect(p.done.map((n) => n.kind)).toEqual(['narrowed']);
    expect(runs(xml, 'mj').finished).toBe(false);
    const after = runs(p.xml, 'mj');
    expect(after).toMatchObject({ letters: 'kkkkkk', finished: true });
  });

  it('una cella in un insieme o in un’unione si restringe come *; una regola con due celle così si divide in due', () => {
    expect(programFor0_11(`<sequence values="BEOk" size="4 1 1">\n  <all in="k [BEOk]" out="k k"/>\n</sequence>`)).toContain('<all in="k [BEO]" out="k k"/>');
    expect(programFor0_11(`<sequence values="BNOW" size="4 1 1">\n  <union symbol="+" values="NW"/>\n  <all in="O+" out="*N"/>\n</sequence>`)).toContain('<all in="OW" out="*N"/>');
    const split = portProgram(`<sequence values="BxW" size="3 3 1">\n  <prl in="[xW]W/[xW]W" out="WW/WW"/>\n</sequence>`);
    expect(split.done.map((n) => n.kind)).toEqual(['split']);
    expect(split.xml).toContain('<rule in="xW/[xW]W" out="WW/WW"/>');
    expect(split.xml).toContain('<rule in="[xW]W/xW" out="WW/WW"/>');
  });

  it('i pesi delle regole di una one diventano copie: l’originale sceglie uniforme fra le corrispondenze, e una regola scritta tre volte pesa tre', () => {
    expect(copiesOf([1, 0.08])).toEqual([13, 1]);
    expect(copiesOf([0.45, 0.3, 0.25])).toEqual([7, 5, 4]); // within 5 %: 0.4375, 0.3125, 0.25
    expect(copiesOf([3, 1, 1])).toEqual([3, 1, 1]);
    expect(copiesOf([1, 0.025])).toEqual([24, 1]);
    const xml = `<sequence values="BrW" size="3 3 1">\n  <one steps="4">\n    <rule in="r" out="W" p="3"/>\n    <rule in="r" out="B"/>\n  </one>\n</sequence>`;
    const p = portProgram(xml);
    expect(p.done.map((n) => n.kind)).toEqual(['weights']);
    expect(p.xml).toBe(`<sequence values="BrW" size="3 3 1">\n  <one steps="4">\n    <rule in="r" out="W"/>\n    <rule in="r" out="W"/>\n    <rule in="r" out="W"/>\n    <rule in="r" out="B"/>\n  </one>\n</sequence>`);
    // Equal weights simply go.
    expect(portProgram(`<sequence values="BA" size="2 1 1">\n  <one>\n    <rule in="B" out="A" p="0.5"/>\n    <rule in="AB" out="AA" p="0.5"/>\n  </one>\n</sequence>`).done.map((n) => n.kind)).toEqual(['p-dropped']);
  });

  it('le copie pesano come pesava p: un passo a caso su molti semi, nelle stesse proporzioni', () => {
    // One cell, two rules: W with weight 3, B with weight 1. Ours drew by p; the original, with the copies, uniformly among the matches.
    const xml = `<sequence values="BrWK" size="1 1 1" origin="True">\n  <one steps="1">\n    <rule in="r" out="W" p="3"/>\n    <rule in="r" out="K"/>\n  </one>\n</sequence>`;
    const ported = programFor0_11(xml);
    const share = (src: string, semantics: Semantics) => {
      let w = 0;
      for (let seed = 1; seed <= 400; seed++) if (runs(src, semantics, seed).letters === 'W') w++;
      return w / 400;
    };
    expect(share(xml, 'ours')).toBeCloseTo(0.75, 1);
    expect(share(ported, 'mj')).toBeCloseTo(0.75, 1);
    // Without the copies the original would draw it half the time.
    expect(share(xml, 'mj')).toBeCloseTo(0.5, 1);
  });

  it('p="0" di una prl se ne va: il nostro motore lo leggeva come 1', () => {
    const xml = `<sequence values="BA" size="3 1 1">\n  <prl in="B" out="A" p="0"/>\n</sequence>`;
    const p = portProgram(xml);
    expect(p.xml).toBe(`<sequence values="BA" size="3 1 1">\n  <prl in="B" out="A"/>\n</sequence>`);
    expect(p.done.map((n) => n.kind)).toEqual(['p-zero']);
    expect(runs(p.xml, 'mj').letters).toBe(runs(xml, 'ours').letters);
  });

  it('la convolution prende i passi che il nostro motore faceva, path in una sequenza un passo', () => {
    expect(programFor0_11(`<sequence values="BA" size="4 4 1">\n  <convolution neighborhood="Moore">\n    <rule in="B" out="A" sum="5..8" values="A"/>\n  </convolution>\n</sequence>`)).toContain('<convolution neighborhood="Moore" steps="200">');
    expect(programFor0_11(`<sequence values="BA" size="4 4 1">\n  <convolution neighborhood="Moore" steps="40">\n    <rule in="B" out="A" sum="5..8" values="A"/>\n  </convolution>\n</sequence>`)).toContain('steps="30"');
    expect(kinds(`<sequence values="BvPY" size="5 1 1">\n  <path from="v" to="P" on="Y" color="P"/>\n</sequence>`)).toEqual(['path']);
    expect(kinds(`<sequence values="BvPY" size="5 1 1">\n  <markov>\n    <path from="v" to="P" on="Y" color="P"/>\n  </markov>\n</sequence>`)).toEqual([]);
  });

  it('ciò che non riscrive lo dice: un markov con dentro una sequence è un ciclo, da riscrivere a mano', () => {
    const xml = `<sequence values="BAC" size="4 1 1">\n  <markov>\n    <sequence>\n      <one in="B" out="A"/>\n    </sequence>\n    <all in="A" out="C"/>\n  </markov>\n</sequence>`;
    const p = portProgram(xml);
    expect(p.xml).toBe(xml);
    expect(p.left.map((n) => n.kind)).toEqual(['cycle']);
    expect(p.left[0].line).toBe(3);
  });

  it('ciò che non si legge come XML torna com’è, col motivo', () => {
    const p = portProgram('<sequence values="BA"><one in="B" out="A">');
    expect(p.xml).toBe('<sequence values="BA"><one in="B" out="A">');
    expect(p.left.map((n) => n.kind)).toEqual(['unread']);
  });
});

describe('il seme è del contratto 0.11', () => {
  const dir = path.join('universe', 'models');
  const files: Record<string, string> = {};
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.xml')) files[`models/${f}`] = fs.readFileSync(path.join(dir, f), 'utf8');

  it('ogni suo programma, portato di nuovo, resta com’è (la migrazione l’ha scritto, e i cicli sono riscritti a mano)', () => {
    const changed = Object.entries(files).filter(([, xml]) => portProgram(xml, files).xml !== xml).map(([p]) => p);
    expect(changed).toEqual([]);
  });

  it('i soli cicli rimasti sono quelli riscritti a mano per la semantica dell’originale: la ruota e il circuito', () => {
    const left = Object.entries(files).filter(([, xml]) => portProgram(xml, files).left.length).map(([p]) => p).sort();
    expect(left).toEqual(['models/circuito-3D.xml', 'models/part-wheel.xml']);
  });
});
