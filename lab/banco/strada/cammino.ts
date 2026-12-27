// T835: how much longer one walks than the crow flies, in the places of a copy of a universe: from the nodes of its streets to points one to three places away.
//   npx vite-node lab/banco/strada/cammino.ts -- universes/<copy> [--a cx,cy] [--raggio 3]
import { open } from '../gente-cammina/mondo';
import { walkedFrom } from '../../../tests/cammino';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (n: string) => ((i) => (i < 0 ? undefined : argv.splice(i, 2)[1]))(argv.indexOf(n));
const R = Number(flag('--raggio') ?? 3);
const [cx, cy] = (flag('--a') ?? '0,0').split(',').map(Number);
const { k, keep, turn } = await open(argv[0], cx, cy);
const S = k.config.chunkSize;
for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) await k.planAhead(x, y);
for (let i = 0; i < 600; i++) k.tick(1 / 60), keep(), i % 10 || (await turn());
const rows: Array<{ e: number; m: number; w: number; town: number }> = [];
for (let y = cy - 1; y <= cy + 2; y++)
  for (let x = cx - 1; x <= cx + 2; x++) {
    const w = walkedFrom(k, x * S, y * S, 60);
    for (let gy = cy - R + 1; gy <= cy + R; gy++)
      for (let gx = cx - R + 1; gx <= cx + R; gx++) {
        const dx = (gx - x) * S, dy = (gy - y) * S;
        if (Math.hypot(dx, dy) < S || Math.max(Math.abs(dx), Math.abs(dy)) > 57) continue;
        const d = w.to(gx * S, gy * S, 3);
        if (d === undefined) continue;
        rows.push({ e: Math.hypot(dx, dy), m: Math.abs(dx) + Math.abs(dy), w: d, town: k.districtAt(x, y) !== 'none' && k.districtAt(gx, gy) !== 'none' ? 1 : 0 });
      }
  }
for (const town of [0, 1]) {
  const r = rows.filter((q) => q.town === town);
  if (!r.length) continue;
  const q = (f: (z: (typeof r)[0]) => number) => r.map(f).sort((a, b) => a - b);
  const at = (l: number[], p: number) => l[Math.floor(p * (l.length - 1))].toFixed(2);
  const e = q((z) => z.w / z.e), m = q((z) => z.w / z.m), oct = q((z) => z.w / (0.5 * z.e + 0.5 * z.m));
  console.log(`town ${town}: ${r.length} ways; walked/crow ${at(e, 0.1)} ${at(e, 0.5)} ${at(e, 0.9)}; walked/blocks ${at(m, 0.1)} ${at(m, 0.5)} ${at(m, 0.9)}; walked/middle ${at(oct, 0.1)} ${at(oct, 0.5)} ${at(oct, 0.9)}`);
}
process.exit(0);
