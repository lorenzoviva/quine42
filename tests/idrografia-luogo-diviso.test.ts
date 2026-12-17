// T752: the place −5,−5 of the new hills of T708 (`lab/scripts/idrografia-nuovi.ts`, seed 1337, `lab/idrografia/misure/nuovi.txt`), the
// one the measure found parted by its river «with houses on both sides and no ford nor footbridge». Its tiles and levels are copied here
// as the kernel laid them: the «houses» are the dry-stone walls (`h`, layer `wall`) of its layout, the ruins («Rovine», no lot, no
// person in its plan). No one lives there, so the kernel lays no footbridge (D4 of T698, ADR-0379: the footbridges are for the places
// people live in), and rule 10 holds as it says: the place is joined on foot or swimming. Were a house there, its test would join its
// gates on foot.
import { describe, expect, it } from 'vitest';
import { STEP } from '../src/kernel/network';
import { placeCrossings, type CrossingGround } from '../src/kernel/crossings';

const S = 18;
const TILES = [
  'gggggggggggwwwgggg',
  'gpgpggpgggwwwwgggg',
  'ggpgghghhwwwwwrprg',
  'ggggggggwwwwgggggg',
  'gggggggwwwwgggrgrj',
  'ggpgggwwwwrgrggjgp',
  'ggggwwwwwghhghgggg',
  'ggwwwwwwggrgrggpgt',
  'gwwwwwwpggggttgpgt',
  'gwwwwggggtttttttpg',
  'gwwggpgpgtgttggttt',
  'wwwghhghggttgtgttg',
  'wwwpppgggggtgtttgt',
  'wwwgpppppgggtggttg',
  'gggpgrgrpppghhghtt',
  'gggggpggggpppggggg',
  'gggggrgrggggppgggg',
  'gggggggggggggppggg',
].join('');
const LEVELS = [
  '333333322222223333',
  '223333332222224333',
  '222333332222224433',
  '222333332222445433',
  '223333322224555533',
  '233333222245555533',
  '333322222455555533',
  '332222224445555432',
  '322222233344554432',
  '322223333334444332',
  '222433333334443333',
  '222233322333443333',
  '222222222233343333',
  '222222222233344333',
  '222222222233444333',
  '222222222224444333',
  '222222222224443333',
  '322222222224433333',
]
  .join('')
  .split('')
  .map(Number);
/** The first gate (the start) and what the layout gives as reachable: the gates of the other three sides. */
const START = 14 * S + 0;
const GATES = [5 * S + 17, 0 * S + 6, 17 * S + 6];

const at = (c: number, r: number) => r * S + c;
const ground: CrossingGround = {
  size: S,
  levels: LEVELS,
  walked: (i) => TILES[i] === 'g' || TILES[i] === 'p',
  water: (i) => TILES[i] === 'w',
  // A river four or five tiles wide: no brook, so no ford.
  brook: () => false,
  way: (i) => TILES[i] === 'p',
};
/** The kernel's targets: the gates and the ways inside the place (`Kernel.crossed`). */
const targets = [...GATES];
for (let r = 1; r < S - 1; r++) for (let c = 1; c < S - 1; c++) if (TILES[at(c, r)] === 'p') targets.push(at(c, r));

/** The parts of the place joined within a step over what `open` lets through. */
function parts(open: (i: number) => boolean): Int32Array {
  const part = new Int32Array(S * S).fill(-1);
  let id = 0;
  for (let s = 0; s < S * S; s++) {
    if (part[s] >= 0 || !open(s)) continue;
    const q = [s];
    part[s] = id;
    for (let h = 0; h < q.length; h++) {
      const i = q[h], c = i % S, r = Math.floor(i / S);
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= S || nr >= S) continue;
        const n = at(nc, nr);
        if (part[n] >= 0 || !open(n) || Math.abs(LEVELS[i] - LEVELS[n]) > STEP) continue;
        part[n] = id;
        q.push(n);
      }
    }
    id++;
  }
  return part;
}
const partsOf = (part: Int32Array, tiles: number[]) => new Set(tiles.map((t) => part[t]));

describe('il luogo −5,−5 delle colline diviso dal fiume (T752)', () => {
  it('a piedi è diviso in tre: il varco in alto oltre il fiume, quello a destra fra il fiume, i muri a secco e la macchia', () => {
    const feet = parts(ground.walked);
    expect(partsOf(feet, [START, ...GATES]).size).toBe(3);
    expect(feet[GATES[0]]).not.toBe(feet[START]);
    expect(feet[GATES[1]]).not.toBe(feet[START]);
    expect(feet[GATES[2]]).toBe(feet[START]);
  });

  it('nessuno ci vive: nessuna traversata, e la regola 10 vale a nuoto', () => {
    expect(placeCrossings(ground, { start: START, targets, inhabited: false })).toEqual({ fords: [], footbridges: [] });
    const swimming = parts((i) => ground.walked(i) || ground.water(i));
    expect(partsOf(swimming, [START, ...GATES]).size).toBe(1);
  });

  it('se ci vivesse qualcuno, il collaudo del luogo unirebbe i varchi a piedi con le passerelle', () => {
    const got = placeCrossings(ground, { start: START, targets, inhabited: true });
    expect(got.fords).toEqual([]);
    expect(got.footbridges.length).toBeGreaterThan(0);
    for (const i of got.footbridges) {
      expect(TILES[i]).toBe('w');
      const c = i % S, r = Math.floor(i / S);
      expect(c > 0 && r > 0 && c < S - 1 && r < S - 1).toBe(true);
    }
    const laid = new Set(got.footbridges);
    const feet = parts((i) => ground.walked(i) || laid.has(i));
    expect(partsOf(feet, [START, ...GATES]).size).toBe(1);
  });
});
