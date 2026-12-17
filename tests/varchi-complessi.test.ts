// T710: the open bays of the complexes their own bricks closed (T697's proof, ADR-0363): a yard or a portico reached only through doors, the
// ends of corridors and the landing's door of the stairwell 12 voxels wide, narrower than a person of the world (`PERSON_R`, 0,7 tiles); and
// the bays over the flights of a mouth of the underground, counted as ground the joints had opened. Offline: no model is called.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { buildComplex, complexModules, complexSet, moduleFiles, type ComplexModule } from '../src/kernel/complex';
import { BAY, BRICK_VPT, STOREY } from '../src/kernel/bricks';
import { PERSON_R, walkIn } from '../src/kernel/forms';

const files = bundledFiles;
const modules = complexModules(files);
const mod = (setting: string): ComplexModule => modules.find((m) => m.setting === setting)!;
/** The width of a passage a person of the world goes through on the kernel's walk: the body and a voxel on each side. */
const PERSON_W = Math.ceil(2 * PERSON_R * BRICK_VPT) + 2;

describe('i varchi dei tasselli del seme lasciano passare una persona del mondo (T710)', () => {
  it('ogni porta e ogni passaggio dei tre set è largo almeno quanto una persona', () => {
    expect(PERSON_W).toBe(14);
    for (const setting of ['neapolis', 'aurora', 'steampunk']) {
      const set = complexSet(mod(setting), moduleFiles(files, mod(setting).dir));
      let doors = 0;
      for (const p of set.patterns)
        for (let d = 0; d < 4; d++) {
          const f = p.faces[d];
          if (f.k !== 'D' && f.k !== 'P') continue;
          if (f.k === 'D') doors++;
          expect(f.u1 - f.u0 + 1, `${setting} ${p.brick.name} t${p.t} lato ${d}`).toBeGreaterThanOrEqual(PERSON_W);
        }
      expect(doors, setting).toBeGreaterThan(0);
    }
  });

  it('una persona entra da una porta, esce dal fondo di un corridoio, entra nella tromba delle scale', () => {
    const m = mod('neapolis');
    const set = complexSet(m, moduleFiles(files, m.dir));
    // The brick as written (t 0: its door, its corridor's end, its landing's door on -y), behind a bay of street; a person from the street.
    for (const name of ['porta', 'corridoio', 'nucleo-terra']) {
      const p = set.patterns.find((q) => q.brick.name === name && q.t === 0 && q.cell.join() === '0,0,0')!;
      const b = p.brick.voxels;
      const X = BAY, Y = BAY + b.Y, Z = STOREY;
      const cells = new Uint8Array(X * Y * Z);
      for (let y = 0; y < BAY; y++) for (let x = 0; x < X; x++) cells[x + y * X] = 1;
      for (let z = 0; z < Z; z++) for (let y = 0; y < b.Y; y++) for (let x = 0; x < X; x++) cells[x + (BAY + y) * X + z * X * Y] = b.get(x, y, z) ? b.get(x, y, z) + 1 : 0;
      const alphabet = ['.', 'r', ...set.alphabet.slice(1)];
      const palette = Object.fromEntries(alphabet.slice(1).map((a) => [a, { name: a, color: '#888888' }]));
      const walked = walkIn({ X, Y, Z, cells, alphabet }, palette, BRICK_VPT, 0, [], 1, { jumps: false, closed: true, radius: PERSON_R, from: [[16, 8, 1]] });
      // The whole body past the wall (2 voxels) of the bay: its middle 7 voxels in (the landing of the stairwell is 12 deep).
      expect(walked.celle.some((c) => c.y >= BAY + 7), name).toBe(true);
    }
  });
});

describe('le bocche del sottosuolo non sono vani aperti chiusi (T710)', () => {
  it('il vano sopra le rampe di una scala di servizio è della scala: il collaudo non lo conta fra i vani aperti', { timeout: 120_000 }, () => {
    for (const setting of ['steampunk', 'neapolis']) {
      const m = mod(setting);
      // A lot with the world's sewers on two sides: at seed 4 the service stair comes up on the street at its edge (both settings).
      const r = buildComplex(m, moduleFiles(files, m.dir), 'lot', 4, { net: { sewer: [0, 2] } });
      const mouths = (r.info.under?.stairs ?? []).filter((s) => s.kind === 'service');
      expect(mouths.length, setting).toBeGreaterThan(0);
      expect(r.info.proof.openOut, setting).toEqual([]);
      expect(r.info.proof.under?.missing, setting).toEqual([]);
    }
  });
});
