// The migration 0.10 → 0.11 (T533, A1-8, ADR-0278): from 0.11 every program runs under the semantics of MarkovJunior of mxgmn, and a
// universe of 0.10 opens with its programs written for it (src/mj/port.ts): its models, the programs of the strata of its environments,
// those of its automata by rules; the relief of `Hills` stays as it was (the places laid out on it, and its sea); what the port leaves to
// be rewritten by hand (a loop) is noted among the shortfalls of the Sculptor, once, on the day it is ported; a handmade card of 0.10 is
// ported when it is read; a file of the seed the universe never changed follows the seed, which brings it ported.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { migrateUniverse, MIGRATIONS, opensOnThisKernel, portedProgram, portShortfalls } from '../src/kernel/migrations';
import { flatRelief, HILLS, Relief } from '../src/kernel/relief';
import { hashStr, hex } from '../src/kernel/rng';
import { readShortfalls, SHORTFALLS_FILE } from '../src/kernel/shortfalls';
import { prepareUniverse, SEED_FILE } from '../src/kernel/universes';
import { KERNEL_CONTRACT, KERNEL_VERSION } from '../src/kernel/version';
import type { FileMap } from '../src/kernel/types';
import { run, type Program3 } from '../src/mj/engine';
import { compileMjx } from '../src/mj/model';
import { MJX_LIMITS } from '../src/mj/run';

const json = (s: string | undefined) => JSON.parse(s ?? 'null');
const write = (v: unknown) => JSON.stringify(v, null, 2) + '\n';
const h = (s: string) => hex(hashStr(s));
const LAYOUTS = 'modules/world.layouts/manifest.json';
const DAY = '2026-11-28';

/** A model of the Council of 0.10: an `all` that writes what is already there (under the original's semantics it never finishes). */
const SPREAD = `<sequence values="BWk" size="6 1 1">\n  <one in="B" out="k" steps="1"/>\n  <all in="k*" out="kk"/>\n</sequence>\n`;
/** A loop of 0.10: a markov with a sequence inside, which the port leaves to be rewritten by hand. */
const LOOP = `<sequence values="BAC" size="4 1 1">\n  <markov>\n    <sequence>\n      <one in="B" out="A"/>\n    </sequence>\n    <all in="A" out="C"/>\n  </markov>\n</sequence>\n`;
/** The program of the strata of an environment, with a weighted one. */
const STRATA = `<sequence values="Egs#1#2" symmetry="(xy)">\n  <one>\n    <rule in="g E" out="* #1" p="3"/>\n    <rule in="g E" out="* #2"/>\n  </one>\n</sequence>`;
/** An automaton by rules (ADR-0254), with a rule that changes nothing. */
const RULES = `<sequence values="BA" symmetry="(xy)">\n  <prl in="A" out="A"/>\n  <prl in="AB" out="AA" p="0.1"/>\n</sequence>`;

/** A universe of 0.10 with programs of the Council, a strata program in an environment of its own, an automaton by rules. */
function universe0_10(): FileMap {
  const cfg = json(bundledFiles['universe.json']);
  const layouts = json(bundledFiles[LAYOUTS]);
  const index = json(bundledFiles['models/index.json']);
  const files: FileMap = {
    ...bundledFiles,
    'universe.json': write({ ...cfg, kernel: '0.10.47', kernels: { from: '0.10' }, nature: { geography: 'continent', automata: [{ id: 'muschio', family: 'rules', program: RULES }] } }),
    [LAYOUTS]: write({ ...layouts, layouts: { ...layouts.layouts, palude: { name: 'Palude', environment: 'outdoor', program: layouts.layouts.village.program, strata: STRATA } } }),
    'models/index.json': write({ ...index, 'obj-steccato': { class: 'furniture', name: 'Steccato', author: 'scultore' }, 'obj-ciclo': { class: 'furniture', name: 'Ciclo', author: 'scultore' } }),
    'models/obj-steccato.xml': SPREAD,
    'models/obj-ciclo.xml': LOOP,
  };
  // The seed's hashes, as a universe that follows the seed keeps them (its own files are not the seed's).
  const seed: Record<string, string> = {};
  for (const [p, text] of Object.entries(bundledFiles)) if (p !== SEED_FILE) seed[p] = h(text);
  return { ...files, [SEED_FILE]: JSON.stringify(seed, null, 1) + '\n' };
}

const finishes = (xml: string) => run(compileMjx(xml).program as Program3, 1, 100_000, MJX_LIMITS, { deadline: 5_000 }).finished;

describe('the migration 0.10 → 0.11 (T533)', () => {
  it('is two steps before 0.12 → 0.13 (T620), after it 0.11 → 0.12 (T570), and this kernel is of 0.14, the contract of the Medium from the metre (T718)', () => {
    expect(KERNEL_CONTRACT).toBe('0.14');
    expect(KERNEL_VERSION).toMatch(/^0\.14\.\d+$/);
    expect(MIGRATIONS.at(-4)).toMatchObject({ from: '0.10', to: '0.11' });
    expect(MIGRATIONS.at(-4)?.migratePlan).toBeUndefined();
    expect(opensOnThisKernel(write({ kernel: '0.10.47', kernels: { from: '0.10' } }))).toBe(true);
  });

  it('writes the programs of the Council for the original’s semantics: what never finished finishes', () => {
    const files = universe0_10();
    expect(finishes(SPREAD)).toBe(false);
    const { files: out, applied } = migrateUniverse(files, KERNEL_VERSION, MIGRATIONS, DAY);
    expect(applied.map((a) => a.slice(0, 10))).toEqual(['0.10→0.11:', '0.11→0.12:', '0.12→0.13:', '0.13→0.14:']);
    expect(out['models/obj-steccato.xml']).toContain('<all in="k[BW]" out="kk"/>');
    expect(finishes(out['models/obj-steccato.xml'])).toBe(true);
    expect(json(out['universe.json'])).toMatchObject({ kernel: KERNEL_VERSION, kernels: { from: KERNEL_CONTRACT } });
  });

  it('ports the programs of the strata of the environments and those of the automata by rules', () => {
    const { files: out } = migrateUniverse(universe0_10(), KERNEL_VERSION, MIGRATIONS, DAY);
    const strata = json(out[LAYOUTS]).layouts.palude.strata as string;
    expect(strata).not.toContain('p="3"');
    expect(strata.match(/<rule in="g E" out="\* #1"\/>/g)).toHaveLength(3);
    const automaton = json(out['universe.json']).nature.automata[0];
    expect(automaton.program).not.toContain('<prl in="A" out="A"/>');
    expect(automaton.program).toContain('<prl in="AB" out="AA" p="0.1"/>');
  });

  it('notes what it leaves to be rewritten by hand among the shortfalls of the Sculptor, on the day it ports the universe', () => {
    const files = universe0_10();
    expect(portShortfalls(files).map((n) => n.request)).toEqual(['obj-ciclo']);
    const { files: out } = migrateUniverse(files, KERNEL_VERSION, MIGRATIONS, DAY);
    // The loop stays as it was: by hand.
    expect(out['models/obj-ciclo.xml']).toBe(LOOP);
    const entries = readShortfalls(out[SHORTFALLS_FILE]);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ request: 'obj-ciclo', agent: 'sculptor', task: 'model.port', outcome: 'invalid', who: ['comune'], times: 1, first: DAY, last: DAY });
    expect(entries[0].reason).toMatch(/^migrazione 0\.10 → 0\.11: riga 3, <markov> con dentro una <sequence>/);
  });

  it('is pure: the same files on the same day give the same files', () => {
    const a = migrateUniverse(universe0_10(), KERNEL_VERSION, MIGRATIONS, DAY);
    const b = migrateUniverse(universe0_10(), KERNEL_VERSION, MIGRATIONS, DAY);
    expect(a).toEqual(b);
  });

  it('leaves the seed’s files the universe never changed to the seed, which brings them of 0.11', () => {
    const seed0_10 = universe0_10();
    // A file of the seed of 0.10 the universe never changed: the seed of 0.11 replaces it, written by hand where it had a loop.
    const wheel = `<sequence values="BAC" size="4 1 1">\n  <markov>\n    <sequence>\n      <one in="B" out="A"/>\n    </sequence>\n  </markov>\n</sequence>\n`;
    const hashes = json(seed0_10[SEED_FILE]);
    const files = { ...seed0_10, 'models/part-wheel.xml': wheel, [SEED_FILE]: JSON.stringify({ ...hashes, 'models/part-wheel.xml': h(wheel) }, null, 1) + '\n' };
    expect(portShortfalls(files).map((n) => n.request)).toEqual(['obj-ciclo']);
    const up = prepareUniverse(files, bundledFiles);
    expect(up.applied).toHaveLength(4);
    expect(up.files['models/part-wheel.xml']).toBe(bundledFiles['models/part-wheel.xml']);
  });

  it('ports a handmade card of 0.10 when it is read, with the contract it is of now', () => {
    expect(portedProgram(SPREAD, '0.10')).toEqual({ xml: SPREAD.replace('<all in="k*" out="kk"/>', '<all in="k[BW]" out="kk"/>'), contract: KERNEL_CONTRACT });
    // A card of 0.9 goes through 0.10 too.
    expect(portedProgram(SPREAD, '0.9').contract).toBe(KERNEL_CONTRACT);
  });

  it('keeps the relief of Hills as it was: the flow of before, under which the places of every universe were laid out', () => {
    const relief = new Relief(1337, HILLS);
    // The relief of a world and its sea, as the kernel 0.10 drew them (seed 1337, the seed's universe): unchanged by the switch.
    const levels = Array.from({ length: 12 }, (_, i) => relief.level(i * 7, i * 3));
    expect({ max: relief.max, sea: relief.sea, levels }).toEqual(RELIEF_1337);
    expect(flatRelief().max).toBe(0);
  });
});

/** What the kernel 0.10.47 drew for the relief of seed 1337 (measured before the switch, T533). */
const RELIEF_1337 = { max: 7, sea: 2, levels: [3, 4, 4, 3, 1, 3, 3, 3, 5, 3, 2, 6] };
