// What a library costs (T789, ADR-0457): a copy of it for each module that uses it, when the module loads; a call, which never crosses; the bag
// read by `lib.contents`. Medians, on the VM of the game with the Host of the tests: `npx vite-node lab/scripts/librerie-costo.ts`.
import { bundledFiles } from '../../src/kernel/bundle';
import { Sandbox, type Host } from '../../src/kernel/sandbox';
import { fakeHost } from '../../tests/helpers';

const fake = fakeHost();
const bag = { slots: Array.from({ length: 24 }, (_, i) => (i % 3 ? null : { item: `item.${i}`, count: 2 })), equipped: null };
(fake.host as Host).get = () => bag;
const sb = await Sandbox.create(fake.host as Host);
const median = (n: number, f: () => void): number => {
  const all = Array.from({ length: n }, () => {
    const t = performance.now();
    f();
    return (performance.now() - t) * 1000;
  }).sort((a, b) => a - b);
  return all[n >> 1];
};
const LOOP = 2000;
const loop = (body: string): string => `local M = {} local own = function(v, a, b) if v < a then return a end if v <= b then return v end return b end function M.f() for i = 1, ${LOOP} do ${body} end end return M`;
sb.loadLibrary('lib.text', bundledFiles['modules/lib.text/logic.lua']);
console.log('un modulo vuoto si carica (µs)', median(200, () => sb.loadModule('a', 'return {}')).toFixed(1));
console.log('lo stesso con la sua copia di lib.text', median(200, () => sb.loadModule('a', 'return {}', 'a', ['lib.text'])).toFixed(1));
for (const [name, body] of [['una funzione del modulo', 'own(i, 0, 9)'], ['lib.clamp', 'lib.clamp(i, 0, 9)'], ['lib.contents di una borsa di 24 posti', 'lib.contents(ecs.get(1, "inventory"))']] as const) {
  sb.loadModule('b', loop(body));
  const few = body.includes('contents');
  if (few) sb.loadModule('b', loop(body).replace(`${LOOP} do`, '20 do'));
  console.log(`${name} (µs a chiamata)`, (median(50, () => void sb.run('b', 'f')) / (few ? 20 : LOOP)).toFixed(3));
}
console.log(fake.faults);
process.exit(0);
