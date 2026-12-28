// T851: what the runs under the ground cost in a universe on the disk, in Node: reading their lines, and the tick beside a station with and without them.
//   npx vite-node lab/banco/metropolitana/costo.ts -- universes/<copia> [x,y]
import { boot } from '../gente-cammina/mondo';

/* eslint-disable @typescript-eslint/no-explicit-any */
const args = process.argv.slice(2).filter((a) => a !== '--'), [x, y] = (args[1] ?? '37.5,12').split(',').map(Number);
const mean = (a: number[]) => (a.reduce((s, v) => s + v, 0) / Math.max(1, a.length)).toFixed(3), q = (a: number[], f: number) => ([...a].sort((p, r) => p - r)[Math.floor(a.length * f)] ?? 0).toFixed(3);
for (const served of [false, true]) {
  const { k } = await boot(args[0], {
    edit: (files) => {
      if (served) return;
      // The premises as they were: the line gets no service.
      const p = 'modules/world.nets/manifest.json', m = JSON.parse(files[p]);
      files[p] = JSON.stringify({ ...m, description: `${m.description} ` }, null, 2);
    },
  });
  const K = k as any, S = k.config.chunkSize;
  const c = k.carpet()!;
  c.active = false;
  Object.assign(k.wandererPos(), { x: 0, y: 0 });
  Object.assign(c, { ox: x, oy: y });
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) await k.planAhead(Math.floor(x / S) + i, Math.floor(y / S) + j);
  for (let n = 0; n < 120; n++) k.tick(1 / 30), n % 10 || (await new Promise((r) => setTimeout(r, 0)));
  const t0 = performance.now();
  k.pumpLines(true);
  const read = performance.now() - t0;
  const runs: number[] = [], ticks: number[] = [], tick = K.runsTick.bind(K);
  K.runsTick = (dt: number) => ((t, out) => (runs.push(performance.now() - t), out))(performance.now(), tick(dt));
  let cars = 0;
  for (let n = 0; n < 3600; n++) {
    const t = performance.now();
    k.tick(1 / 30);
    ticks.push(performance.now() - t);
    cars = Math.max(cars, K.runCars());
    const needs = k.ecs.get(k.wandererEntity, 'needs');
    if (needs) for (const f of ['hunger', 'thirst', 'energy', 'health']) needs[f] = 100;
    if (n % 10 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  console.log(`${served ? 'con' : 'senza'} le corse sotto il suolo: ${k.runsSeen().map((r) => r.key).join(' ')}; linee lette in ${read.toFixed(0)} ms; fino a ${cars} carrozze; le corse ${mean(runs)} ms a tick (p95 ${q(runs, 0.95)}, p99 ${q(runs, 0.99)}); il tick ${mean(ticks)} (p95 ${q(ticks, 0.95)})`);
}
process.exit(0);
