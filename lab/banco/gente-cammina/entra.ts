// T807: whether a body goes in by the door of each house the Sculptor made: straight through its middle, from outside to inside, the door open.
//   npx vite-node lab/banco/gente-cammina/entra.ts -- <universe folder> [--a cx,cy]
import { open } from './mondo';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(name);
  return i < 0 ? undefined : argv.splice(i, 2)[1];
};
const [cx, cy] = (flag('--a') ?? '0,0').split(',').map(Number);
const { k } = await open(argv[0], cx, cy);
for (let i = 0; i < 60; i++) k.tick(1 / 60);
type Door = { x: number; y: number; nx: number; ny: number; ux: number; uy: number; half: number; thick: number; floor: number; key: string };
const priv = k as unknown as { solidOwners: Map<number, unknown>; doorSpotsOf(s: unknown): Door[]; interiorPoints(id: number): Array<{ x: number; y: number }> };
for (const id of k.ecs.query('structure', 'pos', 'origin')) {
  const doors = priv.doorSpotsOf(priv.solidOwners.get(id));
  const c = k.ecs.get(id, 'pos'), out: string[] = [];
  for (const d of doors.slice(0, 40)) {
    if (doors.length > 1 && d.floor - k.groundAt(d.x, d.y) > 0.6) continue;
    const side = Math.sign((c.x - d.x) * d.nx + (c.y - d.y) * d.ny) || 1;
    for (const r of [0.22, 0.3, 0.35]) {
      let best = 0;
      for (let u = -0.2; u <= 0.2001; u += 0.025) {
        let z = k.floorAsWay(d.x - d.nx * side * 1.2, d.y - d.ny * side * 1.2), t = -1.2;
        for (; t <= 1.0; t += 0.05) {
          const x = d.x + d.nx * side * t + d.ux * u, y = d.y + d.ny * side * t + d.uy * u;
          if (!k.freeAsWay(x, y, r, z)) break;
          z = k.floorAsWay(x, y, z);
        }
        best = Math.max(best, t);
      }
      out.push(`${doors.length > 1 ? d.key + ' ' : ''}r ${r}: ${best >= 0.95 ? 'enters' : `stops at ${best.toFixed(2)}`} (half ${d.half.toFixed(2)})`);
    }
  }
  const mid = doors[0];
  console.log(k.ecs.get(id, 'form').model, k.ecs.get(id, 'origin').key, `inside ${priv.interiorPoints(id).length}`, `${doors.length} doors`, mid ? `middle off the tile's ${(((mid.x * Math.abs(mid.ux) + mid.y * Math.abs(mid.uy)) % 1 + 1) % 1 - 0.5).toFixed(2)}` : '', out.slice(0, 6).join('; '));
}
process.exit(0);
