// T813: what the weather of the seed (`sys.weather`) costs, in microseconds a tick, on a copy of a universe opened offline.
//
//   npx vite-node lab/scripts/misura-tempo-che-fa.ts -- <folder of the universe> [cx,cy]
//
// The time of its `update` alone, tick by tick, for a minute of the world; the whole tick beside it.
import { open } from '../banco/gente-cammina/mondo';

const [dir, at = '0,0'] = process.argv.slice(2).filter((a) => a !== '--');
if (!dir) throw new Error('which universe? npx vite-node lab/scripts/misura-tempo-che-fa.ts -- universes/aurora');
const [cx, cy] = at.split(',').map(Number) as [number, number];
const { k, keep, turn } = await open(dir, cx, cy);
const own: number[] = [], all: number[] = [];
let mine = 0;
const run = k.runModule.bind(k);
k.runModule = (id, fn, ...rest) => {
  if (id !== 'sys.weather') return run(id, fn, ...rest);
  const t0 = performance.now();
  try {
    return run(id, fn, ...rest);
  } finally {
    mine += performance.now() - t0;
  }
};
for (let i = 0; i < 3600; i++) {
  mine = 0;
  const t0 = performance.now();
  k.tick(1 / 60);
  all.push(performance.now() - t0);
  own.push(mine);
  if (i % 60 === 0) keep(), await turn();
}
const at_ = (list: number[], q: number) => Math.round([...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(q * list.length))]! * 1000);
const mean = (list: number[]) => Math.round((list.reduce((s, v) => s + v, 0) / list.length) * 1000);
for (const [name, list] of [['sys.weather', own], ['tick', all]] as const) console.log(`${name}: mean ${mean(list)} µs, median ${at_(list, 0.5)}, p99 ${at_(list, 0.99)}, worst ${at_(list, 1)}`);
console.log(JSON.stringify(k.ecs.get(k.ecs.query('weather_now')[0]!, 'weather_now')).slice(0, 400));
process.exit(0);
