// T807: one structure of a copy as a body meets it, on an eighth of a tile: the ground its people walk (every door open) and the doors.
//   npx vite-node lab/banco/gente-cammina/casa.ts -- <universe folder> --a cx,cy --casa <origin> [--r 0.22]
// `.` a body stands there, `#` it does not, `D` where a door is, `+` the middle of a tile where it stands, `x` where it does not.
import { open } from './mondo';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(name);
  return i < 0 ? undefined : argv.splice(i, 2)[1];
};
const [cx, cy] = (flag('--a') ?? '0,0').split(',').map(Number);
const origin = flag('--casa'), r = Number(flag('--r') ?? 0.22);
const { k } = await open(argv[0], cx, cy);
for (let i = 0; i < 60; i++) k.tick(1 / 60);
const id = k.ecs.query('structure', 'origin').find((e) => k.ecs.get(e, 'origin').key === origin)!;
const c = k.ecs.get(id, 'pos');
const priv = k as unknown as { interiorPoints(id: number): Array<{ x: number; y: number }>; solidOwners: Map<number, { form: { result: { actions: unknown[]; grid: { X: number; Y: number; Z: number } }; vpt: number; reach: number; base: number } }>; doorSpotsOf(s: unknown): Array<{ x: number; y: number; ux: number; uy: number; half: number; thick: number; floor: number; open: boolean; key: string }> };
const s = priv.solidOwners.get(id)!;
const doors = priv.doorSpotsOf(s);
console.log(k.ecs.get(id, 'form').model, 'at', c, 'grid', s.form.result.grid.X, s.form.result.grid.Y, s.form.result.grid.Z, 'vpt', s.form.vpt, 'base', s.form.base, 'structure', JSON.stringify(k.ecs.get(id, 'structure')), 'actions', JSON.stringify(s.form.result.actions).slice(0, 300));
console.log('doors', JSON.stringify(doors));
console.log('inside', priv.interiorPoints(id).length, JSON.stringify(priv.interiorPoints(id).slice(0, 3)));
const R = Math.min(9, s.form.reach + 1);
for (let y = c.y - R; y <= c.y + R; y += 0.125) {
  let line = `${y.toFixed(2).padStart(7)} `;
  for (let x = c.x - R; x <= c.x + R; x += 0.125) {
    const free = k.freeAsWay(x, y, r, k.floorAt(x, y));
    const mid = Math.abs((x - Math.floor(x)) - 0.5) < 0.01 && Math.abs((y - Math.floor(y)) - 0.5) < 0.01;
    const door = doors.some((d) => Math.hypot(d.x - x, d.y - y) < 0.09);
    line += door ? 'D' : mid ? (free ? '+' : 'x') : free ? '.' : '#';
  }
  console.log(line);
}
process.exit(0);
