// T807: what the people of a copy put on the wire of a game of many, with the world as the world's process runs it (60 ticks a second) and one client who
// stands still among them: bytes a second, how many things of the world move in an update, what the server's tick costs. The copy only read.
//   npx vite-node lab/banco/gente-cammina/filo.ts -- <universe folder> [--a cx,cy] [--minuti 3]
import { fakeLink, type ServerMsg } from '../../../src/session/protocol';
import { SessionClient } from '../../../src/session/client';
import { SessionServer } from '../../../src/session/server';
import { open } from './mondo';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(name);
  return i < 0 ? undefined : argv.splice(i, 2)[1];
};
const [cx, cy] = (flag('--a') ?? '0,0').split(',').map(Number);
const seconds = Number(flag('--minuti') ?? 3) * 60;
const HZ = 60;
const { k, keep, turn } = await open(argv[0], cx, cy, HZ, true);
const at = { ...k.wandererCarpet() };
const server = new SessionServer(k);
const { server: s, client: c } = fakeLink();
let bytes = 0, updates = 0, moved = 0;
const kinds: Record<string, number> = {};
c.onMessage((m: ServerMsg) => {
  const n = JSON.stringify(m).length;
  bytes += n;
  for (const [key, v] of Object.entries(m)) if (key !== 't' && v !== undefined) kinds[key] = (kinds[key] ?? 0) + JSON.stringify(v).length;
  if (m.t !== 'update') return;
  updates++;
  moved += m.entities?.length ?? 0;
});
server.connect(s);
const session = new SessionClient(c, { id: 'me' });
await session.ready;
const step = async (n: number) => {
  for (let i = 0; i < n; i++) {
    server.tick(1 / HZ);
    if (i % 6 === 0) await turn();
    if (i % HZ === 0) keep();
  }
};
await step(HZ * 2);
// The client's wanderer where the bench stood, the carpet still.
k.as('me', () => {
  const p = k.wandererPos();
  Object.assign(k.carpet()!, { ox: at.x - p.x, oy: at.y - p.y, active: false });
});
await step(HZ * 5);
for (const id of k.ecs.query('mind', 'pos')) await k.ensureIdentity(id);
await step(HZ * 10);
bytes = updates = moved = 0;
for (const key of Object.keys(kinds)) delete kinds[key];
const costs: number[] = [];
const near = () => k.ecs.query('mind', 'pos').filter((id) => Math.hypot(k.ecs.get(id, 'pos').x - at.x, k.ecs.get(id, 'pos').y - at.y) <= 24).length;
for (let i = 0; i < seconds * HZ; i++) {
  const t = performance.now();
  server.tick(1 / HZ);
  costs.push(performance.now() - t);
  if (i % 6 === 0) await turn();
  if (i % HZ === 0) keep();
}
costs.sort((a, b) => a - b);
console.log(`people within sight ${near()}; ${(bytes / seconds).toFixed(0)} bytes a second, ${(updates / seconds).toFixed(1)} updates a second, ${(moved / Math.max(1, updates)).toFixed(2)} things of the world in each`);
console.log(`server tick: mean ${(costs.reduce((a, b) => a + b, 0) / costs.length).toFixed(3)} ms, median ${costs[costs.length >> 1].toFixed(3)}, p95 ${costs[Math.floor(costs.length * 0.95)].toFixed(3)}, p99 ${costs[Math.floor(costs.length * 0.99)].toFixed(3)}, max ${costs.at(-1)!.toFixed(1)}`);
console.log('by field, bytes a second:', JSON.stringify(Object.fromEntries(Object.entries(kinds).map(([key, n]): [string, number] => [key, Math.round(n / seconds)]).sort((a, b) => b[1] - a[1]).slice(0, 8))));
process.exit(0);
