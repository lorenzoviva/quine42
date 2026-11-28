// The examples from MarkovJunior of mxgmn (T536, A1-11 of T500, ADR-0281, docs/design/markov-allineamento.md § 4): the third source of the
// Sculptor's examples, by trade. The landscaper's are models of the original's repository whole: as the Sculptor reads them, in our dialect
// and with our engine's semantics (no `original`, the contract 0.11's `mj`), they run voxel by voxel, with the steps and the end, as the C#
// ran them (lab/banco/conformita/uscite.json). The mason's and the architect's are an excerpt of SeaVilla and ModernHouse: every element is
// the original's, in its order, each piece compiles and runs in our dialect, and the whole models run as the original in mj-conformita.

import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gridHash } from '../lab/banco/conformita/casi';
import { DEFAULT_SCULPTORS, EXAMPLE_CHARS, examplesFor, ORIGINAL_EXAMPLES, originalExamples, SCULPTOR_PROMPT, sculpt, sculptorSection, SPECIALTIES, type SculptRequest } from '../src/kernel/agents/sculptor';
import { bundledFiles } from '../src/kernel/bundle';
import { run, type Program3 } from '../src/mj/engine';
import { compileMjx } from '../src/mj/model';
import { MJX_LIMITS } from '../src/mj/run';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { Council } from '../src/kernel/agents/council';

interface Recorded {
  modelli: Record<string, { size: [number, number, number]; steps: number; seeds: Record<string, { steps: number; finished: boolean; hash: string }> }>;
}
/** A Council that keeps what it sent (as in sculptor-specialties.test.ts). */
function recording() {
  const calls: TextCall[] = [];
  class Recording extends MockAiModels {
    async text(call: TextCall): Promise<string> {
      calls.push(call);
      return super.text(call);
    }
  }
  return { calls, council: new Council(new Recording(), () => ({ files: bundledFiles, palette: {}, catalog: [] })) };
}
const ONE = { semplici: 1, revisione: false, giudizio: false };
const BENCH = 'lab/banco/conformita';
const recorded = JSON.parse(fs.readFileSync(`${BENCH}/uscite.json`, 'utf8')) as Recorded;
const original = (name: string) => fs.readFileSync(`${BENCH}/mxgmn/${name}.xml`, 'utf8').replace(/^﻿/, '').replace(/\r/g, '');

/** The programs of a file of examples, each with the model it comes from: the name that opens the paragraph before its fence. */
function fenced(text: string): Array<{ model: string; xml: string }> {
  const out: Array<{ model: string; xml: string }> = [];
  for (const m of text.matchAll(/(?:^|\n\n)([A-Za-z0-9]+), [^\n]*[\s\S]*?\n```xml\n([\s\S]*?)\n```/g)) out.push({ model: m[1], xml: m[2] });
  return out;
}

/** A program as the Sculptor would write it: our dialect, our engine's semantics (the contract 0.11's), the grid as uscite.json hashes it. */
function ours(xml: string, size: [number, number, number], seed: number, steps: number) {
  const p = compileMjx(xml, { size }).program as Program3;
  const r = run(p, seed, steps > 0 ? steps : 5_000_000, MJX_LIMITS);
  const bg = /values="\s*(.)/.exec(xml)![1];
  const at = (x: number, y: number, z: number) => {
    const c = r.grid.cells[x + y * r.grid.X + z * r.grid.X * r.grid.Y];
    return c === 0 ? bg : r.grid.alphabet[c];
  };
  const text = Array.from({ length: r.grid.Z }, (_, z) => Array.from({ length: r.grid.Y }, (_, y) => Array.from({ length: r.grid.X }, (_, x) => at(x, y, z)).join('')).join('\n')).join('\n\n');
  return { steps: r.steps, finished: r.finished, hash: gridHash(text) };
}

/** The elements of a text of XML in their order, without comments and with their attributes as written, the spaces between them one. */
const elements = (xml: string): string[] => [...xml.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<[^!?][^>]*>/g)].map((m) => m[0].replace(/\s+/g, ' ').replace(/\s*(\/?)>$/, '$1>'));

/** Whether `part` is in `whole` in the same order, with gaps (an excerpt leaves out what it does not show). */
function inOrder(part: string[], whole: string[]): string | undefined {
  let i = 0;
  for (const e of part) {
    while (i < whole.length && whole[i] !== e) i++;
    if (i === whole.length) return e;
    i++;
  }
  return undefined;
}

const landscaper = bundledFiles[ORIGINAL_EXAMPLES.landscaper!]!;
const buildings = bundledFiles[ORIGINAL_EXAMPLES.mason!]!;

describe('gli esempi di MarkovJunior di mxgmn per gli Scultori (T536)', () => {
  it('al Paesaggista tre terreni del repository interi, uguali al testo dell’originale', () => {
    const programs = fenced(landscaper);
    expect(programs.map((p) => p.model)).toEqual(['Hills', 'River', 'OpenCave3D']);
    for (const p of programs) expect(p.xml, p.model).toBe(original(p.model).trim());
  });

  it('come lo Scultore li legge (il nostro dialetto, la semantica del contratto 0.11) crescono voxel per voxel come nell’originale, tre semi, coi passi e la fine', { timeout: 120_000 }, () => {
    for (const p of fenced(landscaper)) {
      const r = recorded.modelli[p.model];
      for (const seed of [1, 2, 3]) expect(ours(p.xml, r.size, seed, r.steps), `${p.model} ${seed}`).toEqual(r.seeds[String(seed)]);
    }
  });

  it('a Capomastro e Architetto un estratto di SeaVilla e ModernHouse: ogni elemento è dell’originale, nel suo ordine, e ogni pezzo compila e gira nel nostro dialetto', () => {
    const pieces = fenced(buildings);
    expect(pieces.map((p) => p.model)).toEqual(['SeaVilla', 'SeaVilla', 'ModernHouse', 'ModernHouse']);
    for (const p of pieces) {
      expect(inOrder(elements(p.xml), elements(original(p.model))), p.model).toBeUndefined();
      // The letters it uses, the empty cell first: a piece of a program, alone it finds little, but it compiles and runs as ours.
      const letters = [...new Set([...p.xml.replace(/comment="[^"]*"/g, '').matchAll(/\s(?:in|out|from|to|on|color)="([^"]*)"/g)].flatMap((m) => [...m[1]].filter((ch) => /[A-Za-z]/.test(ch))))].filter((ch) => ch !== 'B');
      const xml = `<sequence values="B${letters.join('')}">\n${p.xml}\n</sequence>`;
      expect(() => run(compileMjx(xml, { size: [12, 12, 4] }).program as Program3, 1, 1000, MJX_LIMITS), p.model).not.toThrow();
    }
    // An excerpt, never the whole model (the author's answer 7): within 2-3 thousand tokens, at most EXAMPLE_CHARS.
    expect(buildings.length).toBeLessThan(EXAMPLE_CHARS);
    expect(original('SeaVilla').length + original('ModernHouse').length).toBeGreaterThan(8 * buildings.length);
  });

  it('a ogni mestiere il suo, con l’attribuzione, senza le note di chi li scrive; agli altri niente; un universo col prompt di prima niente', () => {
    for (const s of SPECIALTIES) {
      const text = originalExamples(bundledFiles, s);
      if (s === 'landscaper') expect(text).toContain('<sequence values="BA">');
      else if (s === 'mason' || s === 'architect') expect(text).toContain('<markov comment="draw all possible bridges">');
      else {
        expect(text, s).toBe('');
        continue;
      }
      expect(text, s).toMatch(/^## /);
      expect(text, s).toContain('Maxim Gumin (github.com/mxgmn/MarkovJunior, MIT licence, © 2022 Maxim Gumin)');
      expect(text.split('\n').some((l) => /^\s*<!--.*-->\s*$/.test(l) || l.startsWith('<!--')), s).toBe(false);
    }
    expect(bundledFiles['prompts/agents/sculptor/mxgmn/LICENSE']).toContain('Copyright (c) 2022 Maxim Gumin');
    expect(landscaper.length).toBeLessThan(EXAMPLE_CHARS);
    const before = { ...bundledFiles, [SCULPTOR_PROMPT]: 'You are the Sculptor: you write MarkovJunior programs in XML.' };
    expect(originalExamples(before, 'landscaper')).toBe('');
    // A universe that made it longer than an example may be: it would go into every request of the trade.
    expect(originalExamples({ ...bundledFiles, [ORIGINAL_EXAMPLES.landscaper!]: landscaper + 'x'.repeat(EXAMPLE_CHARS) }, 'landscaper')).toBe('');
  });

  it('nella richiesta: dopo la sezione del mestiere e prima degli esempi della libreria, ognuno una parte stabile', async () => {
    const tree: SculptRequest = { id: 'quercia-prova', nome: 'Quercia', classe: 'tree', aspetto: 'una quercia nodosa' };
    const { calls, council } = recording();
    await sculpt(council, tree, DEFAULT_SCULPTORS, ONE);
    const call = calls.find((x) => x.task === 'model.sculpt')!;
    const section = sculptorSection(bundledFiles, 'landscaper');
    const mine = originalExamples(bundledFiles, 'landscaper');
    const library = examplesFor(bundledFiles, { ...tree, classe: 'tree' });
    expect(library.length).toBeGreaterThan(0);
    const [a, b, c] = [call.system.indexOf(section), call.system.indexOf(mine), call.system.indexOf('## Examples (programs of the library)')];
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
    expect(c).toBeGreaterThan(b);
    expect(call.cacheBreaks).toContain(b + mine.length);
  }, 30_000);

  it('l’Architetto lo legge dopo il suo prompt; un mestiere senza modelli nell’originale non lo legge', async () => {
    const fort: SculptRequest = { id: 'rocca-prova', nome: 'Rocca', classe: 'structure', taglia: 'large', aspetto: 'una rocca sul colle' };
    const chair: SculptRequest = { id: 'sedia-prova', nome: 'Sedia', classe: 'furniture', aspetto: 'una sedia di legno' };
    for (const [req, has] of [[fort, true], [chair, false]] as const) {
      const { calls, council } = recording();
      await sculpt(council, req, DEFAULT_SCULPTORS, ONE);
      const call = calls.find((x) => x.task === 'model.sculpt')!;
      expect(call.system.includes('draw all possible bridges'), req.id).toBe(has);
      expect(call.system.includes('<sequence values="BA">'), req.id).toBe(false);
    }
  }, 60_000);
});
