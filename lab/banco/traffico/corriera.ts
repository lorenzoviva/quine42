// npx vite-node lab/banco/traffico/corriera.ts -- universes/<copia> <cx>,<cy> <x>,<y> [secondi]
// T839: a ride on the line of the main roads as who plays takes it: they wait near a stop (x, y), get on when its doors open, sit, and get off at the next.
import { open } from '../gente-cammina/mondo';

/* eslint-disable @typescript-eslint/no-explicit-any */
const [dir, at, stop, most = '600'] = process.argv.slice(2).filter((a) => a !== '--');
const [cx, cy] = at.split(',').map(Number), [sx, sy] = stop.split(',').map(Number);
const { k, keep, turn } = await open(dir, cx, cy, 30);
const K = k as any, W = K.wheels, c = k.carpet()!;
const stand = (x: number, y: number) => (Object.assign(k.wandererPos(), { x: 0, y: 0 }), Object.assign(c, { ox: x, oy: y }));
const stops = () => [...k.chunks.values()].flatMap((ch: any) => (ch.street ?? []).filter((r: any) => r.name === 'road.stop' && r.id !== undefined).map((r: any) => `${ch.cx * 18 + (r.tile % 18)},${ch.cy * 18 + Math.floor(r.tile / 18)}`));
k.bus.on('ui:message', (m: any) => console.log(k.time.toFixed(1), `«${m.text}»`));
stand(sx, sy);
let bus: number | undefined, was = false;
for (let n = 1, t0 = k.time, told = 0; k.time - t0 < Number(most); n++) {
  k.tick(1 / 30);
  keep();
  if (n % 8 === 0) await turn();
  if (n === 90) console.log('paline', stops().join(' '));
  if (bus === undefined) {
    const id = (W.ids() as number[]).find((e) => W.seen(e).open && ((p, w) => Math.hypot(p.x - w.x, p.y - w.y) < 9)(k.ecs.get(e, 'pos'), k.wandererAt('me')!));
    if (id === undefined) continue;
    const { pose, box } = K.rolling(id);
    stand(pose.x - Math.cos(pose.heading) * (box[1] + 0.8) - Math.sin(pose.heading) * 1.5, pose.y + Math.sin(pose.heading) * (box[1] + 0.8) - Math.cos(pose.heading) * 1.5);
    k.tick(1 / 30);
    c.active = true;
    await k.perform(id, 'board');
    if (k.aboard() === id) (bus = id), (was = true);
    console.log(k.time.toFixed(1), k.ecs.get(id, 'module').id, 'alla fermata', pose.x.toFixed(1), pose.y.toFixed(1), 'a bordo', k.aboard() === id, k.postureOf(k.wandererEntity).kind);
    continue;
  }
  const s = W.seen(bus), p = k.ecs.get(bus, 'pos'), w = k.wandererAt('me')!;
  if (!s) throw new Error('il mezzo non c’è più');
  if (k.time - told > 5) (told = k.time), console.log(k.time.toFixed(1), 'in viaggio', p.x.toFixed(1), p.y.toFixed(1), 'v', s.v.toFixed(1), 'io', w.x.toFixed(1), w.y.toFixed(1));
  if (s.open && !was) {
    await k.perform(bus, 'over');
    console.log(k.time.toFixed(1), 'la fermata dopo', p.x.toFixed(1), p.y.toFixed(1), 'sceso', k.aboard() === undefined);
    break;
  }
  was = s.open;
}
process.exit(0);
