// T835: somebody who knows nothing but what the signs say walks to a place of a copy of a universe: from the start, the way of the last post read, until another one is in sight.
//   npx vite-node lab/banco/strada/segui.ts -- universes/<copy> "L’Ippodromo" [--vista 14] [--da cx,cy]
import { open } from '../gente-cammina/mondo';
import { walkedFrom } from '../../../tests/cammino';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (n: string) => ((i) => (i < 0 ? undefined : argv.splice(i, 2)[1]))(argv.indexOf(n));
const SIGHT = Number(flag('--vista') ?? 14), [cx, cy] = (flag('--da') ?? '0,0').split(',').map(Number);
const goal = argv[1];
const { k, keep, turn } = await open(argv[0], cx, cy);
const S = k.config.chunkSize, c = k.carpet()!;
const DIR: Record<string, [number, number]> = { '↑': [0, -1], '↗': [1, -1], '→': [1, 0], '↘': [1, 1], '↓': [0, 1], '↙': [-1, 1], '←': [-1, 0], '↖': [-1, -1] };
const read = new Set<string>();
let way: [number, number] | undefined, left = 0, walked = 0;
const stand = async (x: number, y: number) => {
  Object.assign(k.wandererPos(), { x: 0, y: 0 });
  delete k.wandererPos().z;
  Object.assign(c, { ox: x, oy: y });
  for (let r = 0; r <= 2; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r) await k.planAhead(Math.floor(x / S) + dx, Math.floor(y / S) + dy);
  for (let i = 0; i < 70; i++) (k.tick(1 / 60), keep(), i % 10 || (await turn()));
};
const posts = () => k.ecs.query('sign', 'pos', 'origin').filter((id) => k.ecs.get(id, 'module')?.id === 'object.signpost').map((id) => ({ key: String(k.ecs.get(id, 'origin').key), text: String(k.ecs.get(id, 'sign').text), ...(k.ecs.get(id, 'pos') as { x: number; y: number }) }));
let near = 0;
for (let step = 0; step < 60; step++) {
  const x = c.ox, y = c.oy, name = k.chunkAt(x, y)?.place?.name;
  if (name === goal) {
    console.log(`arrivato a «${name}» in ${step} tratte, ${walked.toFixed(0)} passi, ${read.size} pali letti`);
    process.exit(0);
  }
  const seen = posts().filter((p) => !read.has(p.key) && p.text.includes(goal)).map((p) => ({ ...p, d: Math.hypot(p.x - x, p.y - y) })).filter((p) => p.d <= SIGHT + (read.size ? 0 : 12)).sort((a, b) => a.d - b.d)[0];
  let to: [number, number];
  if (seen) {
    read.add(seen.key);
    const line = seen.text.split('\n').find((l) => l.includes(goal))!;
    const [arrow] = line, paces = Number(/(\d+) passi/.exec(line)![1]);
    way = DIR[arrow];
    left = paces;
    console.log(`palo ${seen.key} a ${seen.d.toFixed(0)} caselle, in «${name}»: ${line}`);
    to = [seen.x, seen.y];
    near = 0;
  } else {
    if (!way) throw new Error('nessun palo in vista alla partenza');
    if (left < -60) {
      console.log(`perso a ${(x / S).toFixed(1)},${(y / S).toFixed(1)} dopo ${walked.toFixed(0)} passi`);
      process.exit(1);
    }
    const n = Math.hypot(...way), leg = Math.min(18, Math.max(10, left));
    to = [x + (way[0] / n) * leg, y + (way[1] / n) * leg];
    near++;
  }
  const from = walkedFrom(k, x, y, 34), path = from.way(to[0], to[1], 6);
  if (!path) throw new Error(`fermo a ${x},${y}`);
  const end = path.at(-1)!, d = from.to(to[0], to[1], 6)!;
  walked += d;
  if (!seen) left -= d;
  await stand(end.x, end.y);
}
console.log('troppe tratte');
process.exit(1);
