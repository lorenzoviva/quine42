// T835: the stops of the lines of a copy of a universe in the wards around a place: which there are, how long the graph takes to say it from cold.
//   npx vite-node lab/banco/strada/fermate.ts -- universes/<copy> [--a cx,cy] [--raggio 1]
import { open } from '../gente-cammina/mondo';
import { WARD_SPACING } from '../../../src/kernel/distributions';
import type { WorldNets } from '../../../src/kernel/worldnet';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (n: string) => ((i) => (i < 0 ? undefined : argv.splice(i, 2)[1]))(argv.indexOf(n));
const R = Number(flag('--raggio') ?? 1);
const [cx, cy] = (flag('--a') ?? '0,0').split(',').map(Number);
const { k } = await open(argv[0], cx, cy);
const nets = (k as unknown as { worldNets(): WorldNets | undefined }).worldNets()!;
console.log('ward', WARD_SPACING);
let sum = 0;
for (let j = Math.floor(cy / WARD_SPACING) - R; j <= Math.floor(cy / WARD_SPACING) + R; j++)
  for (let i = Math.floor(cx / WARD_SPACING) - R; i <= Math.floor(cx / WARD_SPACING) + R; i++) {
    const t = performance.now();
    const m = nets.masterNode(i, j);
    const n = m && nets.node(m[0], m[1]);
    const ms = performance.now() - t;
    sum += ms;
    console.log(`${i},${j}: ${m} ${ms.toFixed(0)} ms ${n?.arms.map((a) => `${a.seat.net}@${a.seat.level}${a.seat.station ? '*' : ''}:${a.side}`).join(' ') ?? '-'}`);
  }
console.log(`${sum.toFixed(0)} ms`);
process.exit(0);
