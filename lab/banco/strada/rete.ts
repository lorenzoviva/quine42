// T835: the lattice of the borders of a copy of a universe: which carry a seat of the ground, how long they take to read, the nodes and what stands at their corners.
//   npx vite-node lab/banco/strada/rete.ts -- universes/<copy> [--a cx,cy] [--raggio 8]
import { open } from '../gente-cammina/mondo';
import type { WorldNets, Border } from '../../../src/kernel/worldnet';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (n: string) => ((i) => (i < 0 ? undefined : argv.splice(i, 2)[1]))(argv.indexOf(n));
const R = Number(flag('--raggio') ?? 8);
const [cx, cy] = (flag('--a') ?? '0,0').split(',').map(Number);
const { k } = await open(argv[0], cx, cy);
const nets = (k as unknown as { worldNets(): WorldNets | undefined }).worldNets()!;
const t0 = performance.now();
const letter = (b: Border): string => {
  const on = nets.seatsOn(b).filter((s) => s.level === 'ground');
  return on.length ? on.map((s) => s.net.slice(4, 6)).join('').slice(0, 3) : '';
};
let worst = 0;
const lines: string[] = [];
for (let y = cy - R; y <= cy + R + 1; y++) {
  let row = '', below = '';
  for (let x = cx - R; x <= cx + R + 1; x++) {
    const t = performance.now();
    const n = nets.node(x, y), e = letter({ x, y, axis: 0 }), s = letter({ x, y, axis: 1 });
    worst = Math.max(worst, performance.now() - t);
    const arms = n?.arms.filter((a) => a.seat.level === 'ground').length ?? 0;
    row += (n?.master ? '@' : arms ? String(arms) : '·') + (e || '   ').padEnd(3, '-').replace(/^ {3}$/, '   ');
    below += (s || ' ').slice(0, 2).padEnd(4);
  }
  lines.push(String(y).padStart(4) + ' ' + row, '     ' + below);
}
console.log('     ' + Array.from({ length: 2 * R + 2 }, (_, i) => String(cx - R + i).padEnd(4)).join(''));
console.log(lines.join('\n'));
console.log(`${((2 * R + 2) ** 2)} corners in ${(performance.now() - t0).toFixed(0)} ms, the longest ${worst.toFixed(0)} ms`);
const spots = new Map<string, number>();
for (const ch of k.chunks.values()) for (const s of ch.plan?.spots ?? []) spots.set(`${s.name}:${s.module ?? s.model}${s.sign ? '+' : ''}`, (spots.get(`${s.name}:${s.module ?? s.model}${s.sign ? '+' : ''}`) ?? 0) + 1);
console.log('spots', Object.fromEntries(spots));
process.exit(0);
