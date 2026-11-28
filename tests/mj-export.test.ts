// The export to MarkovJunior of mxgmn (T538, A1-13 of T500, ADR-0283; src/mj/export.ts, docs/design/markov-allineamento.md § 3.8).
// A program of ours exported runs in the reference (lab/banco/conformita/riferimento.ts, the original line by line) and gives the grid
// our engine gives, voxel by voxel: every program of the seed that exports, the programs of the bench (the differences of T498 and T500,
// the loops of the author's fort) and the models of mxgmn's repository read by our compiler and written back. What does not export says why.

import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CASES, REPO_3D } from '../lab/banco/conformita/casi';
import { inEngine, inReference, roundTrip, sameUpToNames } from '../lab/banco/conformita/esporta';
import { runReference } from '../lab/banco/conformita/riferimento';
import { OFFICIAL_FILES } from '../lab/mjx/official/index';
import { FormCache, Forms, InlineRunner, type ModelInfo } from '../src/kernel/forms';
import { exportModel, exportMjx, isRefusal, ORIGINAL_MAX_VALUES, startText, startVox, type MjExport, type MjExportResult } from '../src/mj/export';
import { compileMjx } from '../src/mj/model';

const exported = (r: MjExportResult): MjExport => {
  if (isRefusal(r)) throw new Error(`non si esporta: ${r.refused.join('; ')}`);
  return r;
};
const refused = (r: MjExportResult): string => (isRefusal(r) ? r.refused.join('; ') : '');
/** The export, in the reference and in our engine, on these seeds: the same grid, voxel by voxel. */
function sameRun(src: string, opts: Parameters<typeof exportMjx>[1] = {}, seeds = [1, 2, 3], steps = 5000) {
  const m = compileMjx(src, { ...opts, semantics: 'mj' });
  const e = exported(exportModel(m, { source: src }));
  for (const seed of seeds) {
    const theirs = inReference(e, seed, steps);
    const ours = inEngine(m, e, seed, steps);
    expect(theirs.letters, `seme ${seed}`).toBe(ours.letters);
    expect(theirs.finished, `seme ${seed}`).toBe(ours.finished);
  }
  return e;
}

describe('l’esportazione, nodo per nodo (§ 3.8)', () => {
  it('i simboli: una lettera resta sé stessa, #0-#9 la loro cifra, gli altri un segno libero; i pattern con lo strato in cima per primo', () => {
    const src = `<sequence values="B#3#12A" size="6 6 2">
      <color symbol="#3" value="aa0000"/><color symbol="#12" value="00aa00"/>
      <one in="B" out="#3" steps="2"/>
      <one in="#3 B" out="#3 #12"/>
      <all in="B" out="A"/>
    </sequence>`;
    const e = sameRun(src);
    expect(e.symbols).toMatchObject({ B: 'B', '#3': '3', A: 'A' });
    expect(e.symbols['#12']).toMatch(/^[^B3A]$/);
    expect(e.xml).toMatch(/^<sequence values="B3.A">\n {2}<one symmetry="\(xyz\)" steps="2">/);
    // The original's pattern writes the top layer first (Rule.cs), as ours does (the engine holds them from the bottom).
    expect(e.xml).toContain(`<rule in="3 B" out="3 ${e.symbols['#12']}"/>`);
    expect(e.model).toContain('<color symbol="3" value="aa0000"/>');
    expect(e.model).toMatch(/^<model name="Export" length="6" width="6" height="2" d="3">/);
  });

  it('un insieme [..] diventa un’unione sulla radice, e ogni map ha i suoi valori e le sue unioni', () => {
    const src = `<sequence values="BRGW" size="4 4 1">
      <one in="B" out="R" steps="3"/>
      <one in="B" out="G" steps="3"/>
      <map scale="2 2 1" values="BRGW"><rule in="[RG]" out="WW/WW"/><all in="B" out="R"/></map>
    </sequence>`;
    const e = sameRun(src);
    const union = /<union symbol="(.)" values="(RG|GR)"\/>/.exec(e.xml);
    expect(union, e.xml).not.toBeNull();
    // The root's union and the map's: the original reads the unions of a grid on that grid.
    expect(e.xml.split(union![0]).length - 1).toBe(2);
    expect(e.xml).toMatch(/<map values="BRGW" scale="2 2 1" symmetry="\(xy\)">/);
  });

  it('<in>/<out> figli, le regole da file e <import> scritti al loro posto; <pieces> come una sequenza dei suoi nodi, detto non esatto', () => {
    const files = { 'tetto.xml': `<sequence values="BRY"><all in="R" out="Y"/></sequence>`, 'riga.txt': 'BR' };
    const src = `<sequence values="BRY" size="8 8 1">
      <one steps="4"><rule><in>B</in><out>R</out></rule></one>
      <one steps="4"><rule fin="riga" out="RR"/></one>
      <import file="tetto"/>
      <pieces piece="4" margin="2"><all in="B" out="Y"/></pieces>
    </sequence>`;
    const e = sameRun(src, { files }, [1, 2]);
    expect(e.xml).not.toMatch(/import|pieces|fin=|<in>/);
    expect(e.xml).toContain('<rule in="BR" out="RR"/>');
    expect(e.inexact).toHaveLength(1);
    expect(e.inexact[0]).toMatch(/pieces/);
  });

  it('ground, soil, origin="bottom" e le forme in testa diventano la griglia di partenza (start.txt, start.vox); origin al centro resta origin', () => {
    const src = `<sequence values="BGSWT" size="5 4 3" ground="G" soil="S" origin="bottom">
      <box at="2 2 1" size="1 1 2" color="T"/>
      <one in="TB" out="TW" steps="3"/>
    </sequence>`;
    const e = sameRun(src, { base: 1 });
    expect(e.start).toHaveLength(5 * 4 * 3);
    expect(e.xml).not.toMatch(/origin|ground|soil|<box/);
    // The bench's Program.cs reads the start a row per line, a blank line between layers.
    expect(startText(e)!.split('\n\n')).toHaveLength(3);
    expect(startText(e)!.split('\n')[0]).toBe('GGGGG');
    const vox = startVox(e)!;
    expect(String.fromCharCode(...vox.slice(0, 4))).toBe('VOX ');
    expect(new TextDecoder().decode(vox)).toContain('XYZI');

    const centre = sameRun(`<one values="BW" size="7 7 7" origin="True" in="WB" out="WW" steps="20"/>`);
    expect(centre.start).toBeUndefined();
    expect(centre.xml).toMatch(/^<one values="BW" origin="True"/);
  });

  it('la convolution coi vicinati dell’originale, path, l’inferenza su una griglia piana', () => {
    sameRun(`<sequence values="BAW" size="12 12 1">
      <prl in="B" out="A" p="0.45" steps="1"/>
      <convolution neighborhood="Moore" steps="3"><rule in="B" out="A" values="A" sum="5..8"/><rule in="A" out="B" values="A" sum="0..3"/></convolution>
    </sequence>`);
    sameRun(`<sequence values="BRGW" size="9 9 1">
      <one in="B" out="R" steps="1"/><one in="B" out="G" steps="1"/>
      <path from="R" to="G" on="B" color="W" inertia="True"/>
    </sequence>`);
    sameRun(`<sequence values="BRWG" size="8 8 1">
      <one in="B" out="G" steps="1"/>
      <one in="B" out="R" steps="1"/>
      <one in="RB" out="WR"><field for="R" to="G" on="B" recompute="True"/></one>
    </sequence>`);
  });

  it('il convchain piano: il campione come testo per il riferimento e come PNG per l’originale', () => {
    const e = sameRun(`<sequence values="BDA" size="12 12 1"><convchain n="2" on="B" black="D" white="A" steps="4"><sample>AAD/ADD/DDA</sample></convchain></sequence>`);
    expect(Object.keys(e.files)).toEqual(['sample1.txt']);
    expect(e.xml).toContain('sample="sample1"');
    const png = e.pictures.sample1;
    expect([...png.slice(1, 4)].map((c) => String.fromCharCode(c)).join('')).toBe('PNG');
  });

  it('ciò che è del gioco si toglie e non cambia la griglia: part, hidden, glow, animazioni, vpt', () => {
    const src = `<sequence values="BFHL" size="6 6 6" vpt="20">
      <color symbol="F" value="ff8800" glow="True"/><color symbol="H" hidden="True"/>
      <one in="B" out="F" steps="2"/><all in="FB" out="FH"/>
      <animation name="fiamma" frames="2"><prl in="F" out="L" p="0.5"/></animation>
    </sequence>`;
    const e = sameRun(src);
    expect(e.dropped.join('; ')).toMatch(/glow/);
    expect(e.dropped.join('; ')).toMatch(/hidden/);
    expect(e.dropped.join('; ')).toMatch(/1 <animation>/);
    expect(e.dropped).toContain('vpt');
    expect(e.xml).not.toMatch(/animation|glow|hidden|vpt/);
  });

  it('ciò che non si esporta dice perché', () => {
    const why = (src: string, files?: Record<string, string>) => refused(exportMjx(src, files ? { files } : {}));
    expect(why(`<sequence values="BW" size="4 4 4"><one in="B" out="W" steps="1"/><box at="2 2 0" size="1 1 1" color="W"/></sequence>`)).toMatch(/forma dopo la prima regola/);
    expect(why(`<sequence values="BW" size="4 4 4"><map scale="2 2 2" values="BW" clear="False"><rule in="W" out="B"/></map></sequence>`)).toMatch(/clear="False"/);
    expect(why(`<all values="BW" size="4 4 4" in="B" out="W" optional="True"/>`)).toMatch(/optional/);
    expect(why(`<sequence values="BRGW" size="6 6 1"><one in="B" out="R" steps="1"/><one in="B" out="G" steps="1"/><path from="R" to="G" on="B" color="W" steps="2"/></sequence>`)).toMatch(/path.*steps/);
    expect(why(`<convolution values="BW" size="4 4 4" neighborhood="Moore"><rule in="B" out="W" values="W" sum="1..26"/></convolution>`)).toMatch(/Moore/);
    expect(why(`<all values="BW" size="4 4 4" in="BW" out="WW" symmetry="(y)"/>`)).toMatch(/simmetria/);
    expect(why(`<sequence values="BW" size="6 6 6"><convchain n="2" on="B" black="B" white="W"><sample>WB/BW</sample></convchain></sequence>`)).toMatch(/convchain.*più strati/);
    const many = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefg'].slice(0, ORIGINAL_MAX_VALUES + 1).join('');
    expect(why(`<sequence values="${many}" size="4 4 1">${[...many].slice(1).map((c) => `<color symbol="${c}" value="123456"/>`).join('')}<one in="A" out="B" steps="1"/></sequence>`)).toMatch(/al più 31/);
    expect(why(`<sequence values="BW" size="4 4 4"><box at="2 2 0" size="2 2 2" color="W"/></sequence>`)).toMatch(/solo forme/);
  });
});

describe('il seme', () => {
  it('ogni programma del seme che si esporta, alla scatola del gioco: nel riferimento la griglia del nostro motore, voxel per voxel (semi 1 e 2)', { timeout: 240_000 }, () => {
    const files: Record<string, string> = {};
    for (const f of fs.readdirSync('universe/models')) if (/\.(xml|txt|json)$/.test(f)) files[`models/${f}`] = fs.readFileSync(`universe/models/${f}`, 'utf8');
    const forms = new Forms(new InlineRunner(new FormCache()));
    forms.load(files);
    const index = JSON.parse(files['models/index.json']) as Record<string, ModelInfo>;
    const done: string[] = [];
    const reasons = new Set<string>();
    for (const id of Object.keys(index)) {
      const xml = files[`models/${id}.xml`];
      if (!xml || /^\s*<tileset\b/.test(xml.replace(/<!--[\s\S]*?-->/g, ''))) continue;
      const q = /<sound\b/.test(xml) ? undefined : forms.request(id, 1);
      const m = compileMjx(q?.xml ?? xml, { ...(q?.size ? { size: q.size } : {}), ...(typeof q?.base === 'number' ? { base: q.base } : {}), ...(q?.files ? { files: q.files, ...(q.model ? { self: q.model } : {}) } : {}), semantics: 'mj' });
      const e = exportModel(m, { name: id, source: xml });
      if (isRefusal(e)) {
        for (const r of e.refused) reasons.add(r);
        continue;
      }
      expect(e.inexact, id).toEqual([]);
      for (const seed of [1, 2]) {
        const theirs = inReference(e, seed, 200_000);
        const ours = inEngine(m, e, seed, 200_000);
        expect(theirs.letters === ours.letters, `${id}, seme ${seed}`).toBe(true);
        expect(theirs.finished, `${id}, seme ${seed}`).toBe(ours.finished);
      }
      done.push(id);
    }
    // At the export's day 39 of the seed's 149 programs (lab/banco/conformita/esportazione.md): the others draw with shapes after a rule,
    // hold more than 31 values, or use what the original has not.
    expect(done.length).toBeGreaterThanOrEqual(30);
    expect([...reasons].every((r) => r.length > 10)).toBe(true);
  });
});

describe('i programmi dell’originale, letti dal nostro compilatore ed esportati', () => {
  const flat = (t: string) => t.replace(/\s+/g, '');
  it('le differenze di T500 (c1-c11) e di T498, i cicli del forte: l’esportato fa nel riferimento ciò che fa il loro testo, passi compresi', { timeout: 120_000 }, () => {
    const list: Array<{ name: string; xml: string; size: [number, number, number]; steps: number; start: string }> = [];
    for (const c of CASES) list.push({ ...c, xml: fs.readFileSync(`lab/banco/conformita/programmi/${c.name}.xml`, 'utf8').trim(), start: flat(fs.readFileSync(`lab/banco/conformita/programmi/${c.name}.txt`, 'utf8')) });
    const dir = 'lab/banco/markov/programmi';
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.xml'))) {
      const name = f.slice(0, -4);
      const layers = fs.readFileSync(`${dir}/${name}.txt`, 'utf8').trim().split(/\n\s*\n/).map((l) => l.trim().split('\n').map((r) => r.trim()));
      list.push({ name, xml: fs.readFileSync(`${dir}/${f}`, 'utf8').trim(), size: [layers[0][0].length, layers[0].length, layers.length], steps: name.startsWith('l4') ? 20_000 : name.startsWith('l') ? 100_000 : 2000, start: layers.flat().join('') });
    }
    let same = 0;
    for (const p of list)
      for (const seed of [1, 2, 3]) {
        const r = roundTrip(p.xml, p.size, seed, p.steps, OFFICIAL_FILES, p.start);
        if (p.name === 'c6-conv-moore-3d') {
          expect(refused(r.exported)).toMatch(/Moore/);
          continue;
        }
        // The original refuses its own text (a union inside a node): the export writes the union on the root, and runs.
        if (p.name === 'c8-unione-nel-nodo') {
          expect(r.refusedByOriginal).toBeDefined();
          expect(r.back!.letters).toHaveLength(p.start.length);
          continue;
        }
        expect(sameUpToNames(r.original!.letters, r.back!.letters), `${p.name} ${seed}`).toBe(true);
        expect([r.back!.steps, r.back!.finished], `${p.name} ${seed}`).toEqual([r.original!.steps, r.original!.finished]);
        same++;
      }
    expect(same).toBe((list.length - 2) * 3);
  });

  // The 36 3D models of the repository: those without a wfc (and with at most 31 values), read and written back; the three largest
  // (SoftPath, Voronoi, StochasticVoronoi) are in lab/scripts/esporta-mj.ts -- --mxgmn, with the same outcome.
  const HEAVY = new Set(['SoftPath', 'Voronoi', 'StochasticVoronoi']);
  it('i modelli 3D di mxgmn senza wfc: letti, esportati e fatti girare, la griglia e i passi del loro testo (seme 1)', { timeout: 180_000 }, () => {
    let same = 0;
    for (const m of REPO_3D) {
      if (HEAVY.has(m.name)) continue;
      const xml = fs.readFileSync(`lab/banco/conformita/mxgmn/${m.name}.xml`, 'utf8');
      const r = roundTrip(xml, m.size, 1, m.steps, OFFICIAL_FILES);
      if (isRefusal(r.exported)) {
        expect(refused(r.exported), m.name).toMatch(/wfc/);
        continue;
      }
      expect(sameUpToNames(r.original!.letters, r.back!.letters), m.name).toBe(true);
      expect([r.back!.steps, r.back!.finished], m.name).toEqual([r.original!.steps, r.original!.finished]);
      same++;
    }
    expect(same).toBe(18);
    // A sanity check of the comparison: two different grids are not the same up to names.
    expect(sameUpToNames('ABAB', 'XYYX')).toBe(false);
    expect(runReference('<one values="BW" in="B" out="W" steps="1"/>', [2, 1, 1], 1, 10).text).toMatch(/W/);
  });
});
