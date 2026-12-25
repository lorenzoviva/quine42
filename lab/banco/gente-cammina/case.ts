// T807: whether the people of a copy get home: for every structure of the places around, up to six points of its floor (the homes the routines give), the way
// from the street as the people look for it (`routeStep`) and as they walk it (`sys.wander`, axis by axis, a tenth of a tile at a time), against where a body
// gets at all (a flood on an eighth of a tile, every door open).
//   npx vite-node lab/banco/gente-cammina/case.ts -- <universe folder> [--a cx,cy] [--r 0.35,0.22]
import { open } from './mondo';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(name);
  return i < 0 ? undefined : argv.splice(i, 2)[1];
};
const [cx, cy] = (flag('--a') ?? '0,0').split(',').map(Number);
const radii = (flag('--r') ?? '0.35,0.22').split(',').map(Number);
const { k } = await open(argv[0], cx, cy);
for (let i = 0; i < 60; i++) k.tick(1 / 60);
type Points = Array<{ x: number; y: number }>;
const priv = k as unknown as { interiorPoints(id: number): Points };
const places = (k.npc as unknown as { places: { routeStep(x: number, y: number, tx: number, ty: number, r?: number): { x: number; y: number } | undefined } }).places;
const D = 0.125;
const all = Object.fromEntries(radii.map((r) => [r, { points: 0, open: 0, found: 0, arrived: 0, missed: 0 }]));
for (const id of k.ecs.query('structure', 'pos', 'origin')) {
  const pts = priv.interiorPoints(id);
  if (!pts.length) continue;
  const some = pts.filter((_, i) => i % Math.max(1, Math.floor(pts.length / 6)) === 0).slice(0, 6);
  const c = k.ecs.get(id, 'pos');
  const line: string[] = [];
  for (const r of radii) {
    // The street: the free point outside the structure's walls nearest to it that a body reaches far from there.
    const reach = Math.max(...pts.map((p) => Math.hypot(p.x - c.x, p.y - c.y))) + 6;
    const seen = new Set<string>(), key = (i: number, j: number) => `${i},${j}`;
    const starts: Array<[number, number]> = [];
    for (let a = 0; a < 64; a++) {
      const i = Math.round((c.x + Math.cos((a * Math.PI) / 32) * reach) / D), j = Math.round((c.y + Math.sin((a * Math.PI) / 32) * reach) / D);
      if (k.freeAsWay(i * D, j * D, r)) starts.push([i, j]);
    }
    const z = new Map<string, number>();
    const list = starts.slice();
    for (const [i, j] of list) seen.add(key(i, j)), z.set(key(i, j), k.floorAsWay(i * D, j * D));
    for (let n = 0; n < list.length && n < 200_000; n++) {
      const [i, j] = list[n], h = z.get(key(i, j))!;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const q = key(i + di, j + dj);
        if (seen.has(q) || Math.hypot((i + di) * D - c.x, (j + dj) * D - c.y) > reach + 1 || !k.freeAsWay((i + di) * D, (j + dj) * D, r, h)) continue;
        seen.add(q), z.set(q, k.floorAsWay((i + di) * D, (j + dj) * D, h)), list.push([i + di, j + dj]);
      }
    }
    let walked = 0, found = 0, arrived = 0;
    for (const p of some) {
      let on = false;
      for (let di = -3; di <= 3 && !on; di++) for (let dj = -3; dj <= 3 && !on; dj++) on = seen.has(key(Math.round(p.x / D) + di, Math.round(p.y / D) + dj));
      // From a start in the middle of a tile the way takes.
      const from = starts.map(([i, j]) => [Math.floor(i * D) + 0.5, Math.floor(j * D) + 0.5]).find(([x, y]) => k.freeAsWay(x, y, r)) ?? [c.x + reach, c.y];
      const way = places.routeStep(from[0], from[1], p.x, p.y, r);
      // The walk itself.
      const q = { x: from[0], y: from[1], z: k.floorAsWay(from[0], from[1]) };
      for (let t = 0; way && t < 900; t++) {
        const n = places.routeStep(q.x, q.y, p.x, p.y, r);
        const d = n && Math.hypot(n.x - q.x, n.y - q.y);
        if (!n || !d) break;
        const ux = ((n.x - q.x) / d) * Math.min(0.1, d), uy = ((n.y - q.y) / d) * Math.min(0.1, d);
        if (k.freeAsWay(q.x + ux, q.y, r, q.z)) q.x += ux;
        if (k.freeAsWay(q.x, q.y + uy, r, q.z)) q.y += uy;
        q.z = k.floorAsWay(q.x, q.y, q.z);
        if (Math.hypot(q.x - p.x, q.y - p.y) < 0.4) break;
      }
      const there = Math.hypot(q.x - p.x, q.y - p.y) < 0.45;
      if (on) walked++;
      if (way) found++;
      if (there) arrived++;
      else if (on) console.log('   missed', k.ecs.get(id, 'origin').key, `r ${r}`, 'stands at', q.x.toFixed(2), q.y.toFixed(2), 'home', p.x.toFixed(2), p.y.toFixed(2), 'from', from.join());
      all[r].points++, (all[r].open += +on), (all[r].found += +!!way), (all[r].arrived += +there), (all[r].missed += +(on && !there));
    }
    line.push(`r ${r}: open ${walked}/${some.length}, found ${found}, arrived ${arrived}`);
  }
  console.log(k.ecs.get(id, 'form').model, k.ecs.get(id, 'origin').key, `${c.x},${c.y}`, line.join('; '));
}
console.log(JSON.stringify(all));
process.exit(0);
