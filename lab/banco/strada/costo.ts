// T835: what the streets cost in the copy of a universe: laying the things of a place, the look once a second, the signals (Lua), the stops read in the pauses.
//   npx vite-node lab/banco/strada/costo.ts -- universes/<copy> [--a cx,cy]
import { open } from '../gente-cammina/mondo';
const argv = process.argv.slice(2).filter((a) => a !== '--');
const at = argv.indexOf('--a') < 0 ? [0, 0] : argv[argv.indexOf('--a') + 1].split(',').map(Number);
const { k, keep, turn } = await open(argv[0], at[0], at[1]);
type Any = Record<string, (...a: unknown[]) => unknown> & { chunks: Map<string, { plan?: unknown; stage: string; street?: unknown[] }> };
const K = k as unknown as Any;
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
const lay: number[] = [];
for (let n = 0; n < 3; n++) for (const ch of K.chunks.values()) {
  if (ch.stage !== 'planned') continue;
  const { result } = K.layoutOf(ch, ch.plan, K.pathCode(), true) as { result: unknown };
  for (const r of ch.street ?? []) K.dropStreet(r);
  const t = performance.now();
  K.placeStreet(ch, ch.plan, result);
  lay.push(performance.now() - t);
}
const spent = { streetTick: 0, pumpStops: 0 };
for (const f of ['streetTick', 'pumpStops'] as const) {
  const real = K[f].bind(k);
  K[f] = (...a: unknown[]) => { const t = performance.now(); try { return real(...a); } finally { spent[f] += performance.now() - t; } };
}
for (let i = 0; i < 60 * 120; i++) (k.tick(1 / 60), keep(), i % 10 || (await turn()));
console.log(`posare: ${mean(lay).toFixed(2)} ms a luogo (${lay.length}), il più lungo ${Math.max(...lay).toFixed(1)}`);
console.log(`in 120 s del mondo: lo sguardo ${(spent.streetTick - spent.pumpStops).toFixed(0)} ms, le fermate ${spent.pumpStops.toFixed(0)} ms; sys.signals`, (k as unknown as { meter: { last: Map<string, unknown> } }).meter.last.get('sys.signals'));
console.log(`${k.ecs.query('spot').length} cose di strada, ${k.ecs.query('signal').length} segnali, ${[...K.chunks.values()].length} luoghi`);
process.exit(0);
