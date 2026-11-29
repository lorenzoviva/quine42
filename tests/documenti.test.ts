// The documentation in levels (T524, ADR-0266): level 1 fits two pages, says no state of the day, reaches every link, has a line
// for every inviolable rule of the core and a link for every section of the details; every document at the top of docs/ has a level;
// the core stays within its ratchet and each of its rules within its characters (T580).
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CORE,
  CORE_INDEX_LINE_LIMIT,
  CORE_LIMITS,
  anchorsOf,
  coreIndexEntries,
  coreIndexProblems,
  coreProblems,
  coreRuleIds,
  coreRules,
  importOrderProblems,
  linksOf,
  overviewLoadingProblems,
  overviewProblems,
  overviewRuleIds,
  sectionOf,
  slugOf,
  unlevelled,
  VOLATILE,
} from '../tools/documenti/livelli';

const ROOT = path.resolve(__dirname, '..');

describe('i livelli della documentazione', () => {
  it('la panoramica tiene: tetto, link, regole, sezioni, il rimando dal nucleo', () => {
    expect(overviewProblems(ROOT)).toEqual([]);
  });

  it('CLAUDE.md e GEMINI.md importano la panoramica prima del nucleo; orchestra.md e pianifica.md la nominano', () => {
    expect(overviewLoadingProblems(ROOT)).toEqual([]);
  });

  it(`ogni voce dell'indice del nucleo sta in una riga entro ${CORE_INDEX_LINE_LIMIT} caratteri`, () => {
    expect(coreIndexProblems(fs.readFileSync(path.join(ROOT, CORE), 'utf8'))).toEqual([]);
  });

  it(`il nucleo sta nel suo tetto a cricchetto (${CORE_LIMITS.bytes / 1024} KB) e ogni regola in ${CORE_LIMITS.rule} caratteri`, () => {
    expect(coreProblems(fs.readFileSync(path.join(ROOT, CORE), 'utf8'))).toEqual([]);
  });

  it('ogni documento in cima a docs/ ha un livello', () => {
    expect(unlevelled(ROOT)).toEqual([]);
  });
});

describe('ciò che i controlli leggono', () => {
  it("l'ancora di un titolo è quella di GitHub", () => {
    expect(slugOf('Regole inviolabili')).toBe('regole-inviolabili');
    expect(slugOf("Gemini, l'Attore, i coefficienti")).toBe('gemini-lattore-i-coefficienti');
    const anchors = anchorsOf('<a id="stack"></a>\n## Stack e persistenza\n### Più giù\n');
    expect([...anchors]).toEqual(['stack', 'stack-e-persistenza', 'più-giù']);
  });

  it('i link verso un sito non contano, quelli del repository sì, con la loro riga', () => {
    const links = linksOf('[a](https://x.org) [b](../AGENTS.md#regole)\n[c](design/)');
    expect(links).toEqual([
      { href: '../AGENTS.md#regole', line: 1 },
      { href: 'design/', line: 2 },
    ]);
  });

  it('le regole si leggono dal nucleo e dalla panoramica', () => {
    const core = '## Regole inviolabili\n\n0. **Uno**\n8b. **Due**\n8b-bis. **Tre**\n   10. **non è a inizio riga**\n## Stack\n11. **fuori**\n';
    expect(coreRuleIds(core)).toEqual(['0', '8b', '8b-bis']);
    const overview = '## Le regole inviolabili, una riga ciascuna\n\n- **0** Uno.\n- **8b-bis** Tre.\n## Altro\n- **9** fuori\n';
    expect(overviewRuleIds(overview)).toEqual(['0', '8b-bis']);
    expect(sectionOf(overview, 'Altro').trim()).toBe('- **9** fuori');
  });

  it('una regola del nucleo va dal suo numero alla prossima, con le righe che la continuano, e si misura in caratteri', () => {
    const core = [
      '# Nucleo',
      '## Regole inviolabili',
      '',
      'Ogni regola dice la norma: questa riga non è una regola.',
      '',
      '0. **Uno**: breve.',
      '6. **Due**: prima riga',
      '   seconda riga',
      `9. **Tre**: ${'à'.repeat(CORE_LIMITS.rule)}`,
      '## Stack',
      '11. **fuori**',
    ].join('\n');
    const rules = coreRules(core);
    expect(rules.map((r) => ({ id: r.id, line: r.line }))).toEqual([
      { id: '0', line: 6 },
      { id: '6', line: 7 },
      { id: '9', line: 9 },
    ]);
    expect(rules[1].text).toBe('6. **Due**: prima riga\n   seconda riga');
    expect(rules[1].chars).toBe(38);
    expect(coreProblems(core)).toEqual([expect.stringContaining(`${CORE}:9: la regola 9 ha ${CORE_LIMITS.rule + 12} caratteri`)]);
  });

  it('il tetto del nucleo si misura in byte UTF-8, senza contare i ritorni a capo di Windows', () => {
    const at = `${'a'.repeat(1023)}\n`.repeat(CORE_LIMITS.bytes / 1024);
    expect(coreProblems(at)).toEqual([]);
    expect(coreProblems(at.replace(/\n/g, '\r\n'))).toEqual([]);
    expect(coreProblems(`${at}a`)).toEqual([expect.stringContaining(`${CORE_LIMITS.bytes + 1} byte`)]);
    expect(coreProblems('è'.repeat(CORE_LIMITS.bytes / 2 + 1))).toHaveLength(1);
  });

  it('un task o una versione sono stati del giorno, il resto no', () => {
    const says = (text: string) => VOLATILE.filter(({ re }) => re.test(text)).map(({ what }) => what);
    expect(says('fatto da T524')).toEqual(['un task']);
    expect(says('il kernel 0.10.41')).toEqual(['una versione']);
    expect(says('vista in 3/4, ADR-0266, X.Y.Z, 120 righe')).toEqual([]);
  });

  it("ogni voce dell'indice del nucleo viene letta fino al sottotitolo e misurata in caratteri", () => {
    const short = '- **Lessico**: parole del mondo → `#lessico`';
    const long = `- **Troppo lunga**: ${'a'.repeat(CORE_INDEX_LINE_LIMIT)}`;
    const doc = [
      '## Indice architettura del gioco e sottosistemi',
      '> nota',
      short,
      long,
      '- **Spezzata**: prima riga',
      '  seconda riga',
      '### Manifest',
      `- **Fuori**: ${'b'.repeat(CORE_INDEX_LINE_LIMIT + 50)}`,
    ].join('\n');
    const entries = coreIndexEntries(doc);
    expect(entries.map((e) => ({ line: e.line, multiline: e.multiline }))).toEqual([
      { line: 3, multiline: false },
      { line: 4, multiline: false },
      { line: 5, multiline: true },
    ]);
    expect(coreIndexProblems(doc)).toHaveLength(2);
    expect(coreIndexProblems(`## Indice architettura del gioco e sottosistemi\n${short}\n`)).toEqual([]);
    expect(coreIndexProblems('## Altro\n')).toEqual([`${CORE} non ha l'indice dei sottosistemi`]);
  });

  it('controlla che la panoramica sia importata prima del nucleo, con LF o CRLF', () => {
    expect(importOrderProblems('CLAUDE.md', '@docs/panoramica.md\n@AGENTS.md\n', '@docs/panoramica.md', '@AGENTS.md')).toEqual([]);
    expect(importOrderProblems('GEMINI.md', '@./docs/panoramica.md\r\n@./AGENTS.md\r\n', '@./docs/panoramica.md', '@./AGENTS.md')).toEqual([]);
    expect(importOrderProblems('CLAUDE.md', '@AGENTS.md\n@docs/panoramica.md\n', '@docs/panoramica.md', '@AGENTS.md')).toEqual([
      'CLAUDE.md importa il nucleo prima della panoramica',
    ]);
    expect(importOrderProblems('CLAUDE.md', '@AGENTS.md\n', '@docs/panoramica.md', '@AGENTS.md')).toEqual([
      'CLAUDE.md non importa la panoramica (@docs/panoramica.md)',
    ]);
    expect(importOrderProblems('GEMINI.md', '@./docs/panoramica.md\n', '@./docs/panoramica.md', '@./AGENTS.md')).toEqual([
      'GEMINI.md non importa il nucleo (@./AGENTS.md)',
    ]);
  });
});
