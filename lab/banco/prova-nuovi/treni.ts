// T743: how long after a wanderer arrives beside a line its trains come, in seconds of the world, and the longest ticks meanwhile. A copy only read.
//   npx vite-node lab/banco/prova-nuovi/treni.ts -- <universe folder> --a cx,cy [--secondi 180]
import { open } from '../gente-cammina/mondo';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (n: string) => { const i = argv.indexOf(n); return i < 0 ? undefined : argv.splice(i, 2)[1]; };
const [cx, cy] = (flag('--a') ?? '0,0').split(',').map(Number);
const seconds = Number(flag('--secondi') ?? 180);
const HZ = 60;
const { k, keep, turn } = await open(argv[0], cx, cy, HZ);
const t0 = k.time;
let seen: number | undefined;
const slow: string[] = [];
let over = 0;
for (let n = 0; n < seconds * HZ; n++) {
  const a = performance.now();
  k.tick(1 / HZ);
  const ms = performance.now() - a;
  if (ms > 50) over++;
  if (ms > 300) slow.push(`${(n / HZ).toFixed(0)}s:${ms.toFixed(0)}ms`);
  if (n % 6 === 0) await turn();
  if (n % HZ === 0) keep();
  if (seen === undefined && k.runsSeen().length) { seen = n / HZ; break; }
}
console.log(`${argv[0]} at ${cx},${cy}: the first run after ${seen?.toFixed(1) ?? `more than ${seconds}`} s of the world (since ${t0.toFixed(0)}); ticks over 50 ms ${over}, over 300: ${slow.join(' ') || 'none'}; ${k.runsSeen().map((r) => r.key).join(', ')}`);
process.exit(0);
