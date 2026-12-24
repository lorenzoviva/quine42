// T807: why no way goes from a point to another of a copy: the search as the people make it, and the ground around the goal as a body meets it.
//   npx vite-node lab/banco/gente-cammina/via.ts -- <universe folder> --a cx,cy --da x,y --verso x,y [--r 0.35] [--raggio 8]
// The map, two characters a tile: `·` a body stands in the middle, `#` it does not, `*` reached from the start, `o` reaches the goal, `G` the goal, `S` the start.
import { open } from './mondo';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(name);
  return i < 0 ? undefined : argv.splice(i, 2)[1];
};
const pair = (s: string | undefined, unsaid: string) => (s ?? unsaid).split(',').map(Number) as [number, number];
const [cx, cy] = pair(flag('--a'), '0,0'), from = pair(flag('--da'), '0,0'), to = pair(flag('--verso'), '0,0');
const r = Number(flag('--r') ?? 0.35), R = Number(flag('--raggio') ?? 8);
const { k } = await open(argv[0], cx, cy);
for (let i = 0; i < 60; i++) k.tick(1 / 60);
const inner = (k.npc as unknown as { places: { routeStep(x: number, y: number, tx: number, ty: number, r?: number): { x: number; y: number } | undefined; stepFree(c: number, r: number, nc: number, nr: number, body: number): boolean } }).places;
const way = (x: number, y: number, z?: number) => k.freeAsWay(x, y, r, z);
console.log('next point', inner.routeStep(from[0], from[1], to[0], to[1], r), 'the goal is free', k.free(to[0], to[1], r), 'as a way', way(to[0], to[1]), 'its tile', way(Math.floor(to[0]) + 0.5, Math.floor(to[1]) + 0.5));
// The walk, as `sys.wander` makes it, every door open: where it is and where it is told to go, the last twenty steps or the first ones.
const q = { x: from[0], y: from[1], z: k.floorAt(from[0], from[1]) };
const steps: string[] = [];
for (let t = 0; t < 900 && Math.hypot(q.x - to[0], q.y - to[1]) > 0.4; t++) {
  const n = inner.routeStep(q.x, q.y, to[0], to[1], r);
  const d = n && Math.hypot(n.x - q.x, n.y - q.y);
  if (!n || !d) break;
  steps.push(`${q.x.toFixed(2)},${q.y.toFixed(2)} → ${n.x.toFixed(2)},${n.y.toFixed(2)}`);
  const ux = ((n.x - q.x) / d) * Math.min(0.1, d), uy = ((n.y - q.y) / d) * Math.min(0.1, d);
  if (way(q.x + ux, q.y, q.z)) q.x += ux;
  if (way(q.x, q.y + uy, q.z)) q.y += uy;
  q.z = k.floorAt(q.x, q.y, q.z);
}
console.log(`walked ${steps.length} steps to ${q.x.toFixed(2)},${q.y.toFixed(2)}`);
for (const s of steps.length > 40 ? [...steps.slice(0, 5), '…', ...steps.slice(-12)] : steps) console.log(' ', s);
const ways = (inner as unknown as { routes: { ways: Map<string, { cells?: Array<readonly [number, number]> }> } }).routes.ways;
for (const [key, w] of [...ways].slice(-3)) console.log('way', key, w.cells?.map((c) => c.join()).join(' '));
const flood = (x: number, y: number, back: boolean): Set<string> => {
  const seen = new Set([`${Math.floor(x)},${Math.floor(y)}`]);
  const list: Array<[number, number]> = [[Math.floor(x), Math.floor(y)]];
  for (let n = 0; n < list.length && n < 1500; n++) {
    const [c, q] = list[n];
    for (const [dc, dq] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${c + dc},${q + dq}`;
      if (seen.has(key) || !way(c + dc + 0.5, q + dq + 0.5) || !(back ? inner.stepFree(c + dc, q + dq, c, q, r) : inner.stepFree(c, q, c + dc, q + dq, r))) continue;
      seen.add(key);
      list.push([c + dc, q + dq]);
    }
  }
  return seen;
};
const out = flood(from[0], from[1], false), into = flood(to[0], to[1], true);
console.log('reached from the start', out.size, 'tiles; reaches the goal', into.size);
const x0 = Math.floor(to[0]) - R, y0 = Math.floor(to[1]) - R;
for (let y = y0; y <= y0 + 2 * R; y++) {
  let line = `${String(y).padStart(4)} `;
  for (let x = x0; x <= x0 + 2 * R; x++) {
    const key = `${x},${y}`;
    const c = x === Math.floor(to[0]) && y === Math.floor(to[1]) ? 'G' : x === Math.floor(from[0]) && y === Math.floor(from[1]) ? 'S' : into.has(key) ? 'o' : out.has(key) ? '*' : way(x + 0.5, y + 0.5) ? '·' : '#';
    line += c + (k.tileAt(x, y) ?? ' ');
  }
  console.log(line);
}
console.log(`     columns ${x0}…${x0 + 2 * R}; doors near the goal:`, k.ecs.query('structure', 'pos').map((id) => ({ id, d: Math.hypot(k.ecs.get(id, 'pos').x - to[0], k.ecs.get(id, 'pos').y - to[1]) })).sort((a, b) => a.d - b.d).slice(0, 1).map(({ id }) => JSON.stringify({ model: k.ecs.get(id, 'form').model, at: k.ecs.get(id, 'pos'), origin: k.ecs.get(id, 'origin')?.key, structure: k.ecs.get(id, 'structure') })).join());
process.exit(0);
