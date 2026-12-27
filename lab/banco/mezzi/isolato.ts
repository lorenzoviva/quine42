// T833: a vehicle of a copy driven round a whole block of its own town, in the kernel without a page. Near a parked vehicle whose name says a word, the rectangle of streets round something
// solid where its hull passes with a margin; then whoever is at its helm holds the key of the street they are in and, near each corner, the next one, a little early or late. How long it
// takes, how many times it touches something, where it ends; the line for the same turn in the game (`browser.mjs giro`). Nothing is written.
//
//   npx vite-node lab/banco/mezzi/isolato.ts -- <universe folder> <word of its name> [--a cx,cy] [--giri 0|1|2|3] [--margine 0.25] [--sinistra] [--lato 10,26]
import { open } from '../gente-cammina/mondo';
import { helmCourse } from '../../../src/kernel/vehicle';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(name);
  return i < 0 ? undefined : argv.splice(i, 2)[1];
};
const [cx, cy] = (flag('--a') ?? '0,0').split(',').map(Number), turns = Number(flag('--giri') ?? 0), margin = Number(flag('--margine') ?? 0.25);
const [short, long] = (flag('--lato') ?? '10,26').split(',').map(Number);
const left = argv.includes('--sinistra') && !!argv.splice(argv.indexOf('--sinistra'), 1);
const [dir, word] = argv;
const { k, keep, turn } = await open(dir, cx, cy);
type Inside = { hullOf(id: number): { points: Float64Array; box: readonly number[] }; vehicleSpec(id: number): unknown; hullFits(id: number, spec: unknown, at: { x: number; y: number; heading: number }, ignore: ReadonlySet<number>, points?: Float64Array): boolean; solidTiles: Set<string>; tileAt(x: number, y: number): string | undefined; solidForms: Map<string, unknown[]> };
const inner = k as unknown as Inside;
for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) await k.planAhead(x, y);
for (let i = 0; i < 200; i++) k.tick(1 / 60), keep(), i % 10 || (await turn());
const name = (id: number) => k.modules.get(k.ecs.get(id, 'module')?.id)?.manifest.name ?? '';
const found = k.ecs.query('vehicle', 'pos').filter((id) => new RegExp(word, 'i').test(name(id)));
await Promise.all(found.map((id) => ((f) => k.forms.wait(f.model, f.seed, f.tint))(k.ecs.get(id, 'form'))));
for (let i = 0; i < 5; i++) k.tick(1 / 60), keep();
const step = 0.5, S = k.config.chunkSize, x0 = (cx - 1) * S, y0 = (cy - 1) * S, n = (3 * S) / step;
const deg = (h: number) => Math.round((h * 180) / Math.PI);
type Loop = { id: number; x: [number, number]; y: [number, number]; away: number; full: number };
const loops: Loop[] = [];
for (const id of found) {
  const p = k.ecs.get(id, 'pos'), spec = inner.vehicleSpec(id), self = new Set([id]);
  // Its own hull, a margin wider all round.
  const pts = inner.hullOf(id).points.map((v) => v + Math.sign(v) * margin);
  const room = [0, Math.PI / 2].map((heading) => {
    const out = new Uint8Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out[i + j * n] = inner.hullFits(id, spec, { x: x0 + i * step, y: y0 + j * step, heading }, self, pts) ? 1 : 0;
    return out;
  });
  const at = (v: number, o: number) => Math.round((v - o) / step);
  const pi = at(p.x, x0), pj = at(p.y, y0);
  for (let i0 = Math.max(0, pi - 2 * long); i0 < Math.min(n, pi + 2 * long); i0 += 2)
    for (let i1 = i0 + 2 * short; i1 <= i0 + 2 * long && i1 < n; i1 += 2)
      for (let j0 = Math.max(0, pj - 2 * long); j0 < Math.min(n, pj + 2 * long); j0 += 2)
        for (let j1 = j0 + 2 * short; j1 <= j0 + 2 * long && j1 < n; j1 += 2) {
          let ok = true;
          for (let i = i0; i <= i1 && ok; i++) ok = !!room[1][i + j0 * n] && !!room[1][i + j1 * n];
          for (let j = j0; j <= j1 && ok; j++) ok = !!room[0][i0 + j * n] && !!room[0][i1 + j * n];
          if (!ok) continue;
          // Something to go round: most of what is inside.
          let full = 0, all = 0;
          for (let j = j0 + 3; j < j1 - 2; j += 2) for (let i = i0 + 3; i < i1 - 2; i += 2) all++, (full += room[0][i + j * n] || room[1][i + j * n] ? 0 : 1);
          if (full < 0.45 * all) continue;
          // The start: from its berth onto the nearest side.
          const X: [number, number] = [x0 + i0 * step, x0 + i1 * step], Y: [number, number] = [y0 + j0 * step, y0 + j1 * step];
          const away = Math.min(...[X[0], X[1]].map((x) => (p.y >= Y[0] && p.y <= Y[1] ? Math.abs(p.x - x) : Infinity)), ...[Y[0], Y[1]].map((y) => (p.x >= X[0] && p.x <= X[1] ? Math.abs(p.y - y) : Infinity)));
          if (away <= 3) loops.push({ id, x: X, y: Y, away, full: full / all });
        }
}
loops.sort((a, b) => b.full - a.full || a.away - b.away);
console.log(`${found.length} × «${word}», ${loops.length} giri; il primo: ${JSON.stringify(loops[0])}`);
if (!loops.length) process.exit(1);
const { id, x: X, y: Y } = loops[0], p = k.ecs.get(id, 'pos'), v = k.ecs.get(id, 'vehicle');
// On from the side it stands by, the way it faces where it lies along it, right or left round.
type Way = 'right' | 'down' | 'left' | 'up';
const sides: Array<{ way: Way; to: number }> = left
  ? [{ way: 'down', to: Y[1] }, { way: 'right', to: X[1] }, { way: 'up', to: Y[0] }, { way: 'left', to: X[0] }]
  : [{ way: 'right', to: X[1] }, { way: 'down', to: Y[1] }, { way: 'left', to: X[0] }, { way: 'up', to: Y[0] }];
const line = (w: Way) => ({ right: left ? Y[1] : Y[0], left: left ? Y[0] : Y[1], down: left ? X[0] : X[1], up: left ? X[1] : X[0] })[w];
const first = sides.findIndex(({ way }) => Math.abs((way === 'right' || way === 'left' ? p.y : p.x) - line(way)) <= 3 && (way === 'right' || way === 'left' ? p.x >= X[0] - 1 && p.x <= X[1] + 1 : p.y >= Y[0] - 1 && p.y <= Y[1] + 1));
const route = [0, 1, 2, 3, 4].map((i) => sides[(Math.max(0, first) + i) % 4]);
const c = k.carpet()!;
let near: [number, number] | undefined;
for (let d = 0.6; d < 4 && !near; d += 0.3) for (let a = 0; a < 16 && !near; a++) if (k.free(p.x + Math.cos((a * Math.PI) / 8) * d, p.y + Math.sin((a * Math.PI) / 8) * d, 0.35)) near = [p.x + Math.cos((a * Math.PI) / 8) * d, p.y + Math.sin((a * Math.PI) / 8) * d];
Object.assign(k.wandererPos(), { x: 0, y: 0 });
delete k.wandererPos().z;
Object.assign(c, { ox: near![0], oy: near![1] });
k.tick(1 / 60);
if (!k.canBoard(id)) console.log('non ci si sale da', near);
k.boardDeck(id);
for (let i = 0; i < turns; i++) k.input.rotate(1);
/** The key of the screen that is a way of the world, the camera turned so. */
const keyOf = (way: Way): Way => (['right', 'down', 'left', 'up'] as const).find((key) => {
  k.input.setHeld(key, true);
  const h = helmCourse((a) => k.input.isHeld(a))!;
  k.input.setHeld(key, false);
  return Math.abs(Math.atan2(Math.sin(h - { right: Math.PI / 2, down: 0, left: -Math.PI / 2, up: Math.PI }[way]), Math.cos(h - { right: Math.PI / 2, down: 0, left: -Math.PI / 2, up: Math.PI }[way]))) < 0.1;
})!;
console.log(`«${name(id)}» da ${p.x},${p.y} verso ${deg(v.heading)}°, camera girata di ${turns} quarti; ${route.map((r) => `${r.way} fino a ${r.to} («${keyOf(r.way)}»)`).join(', ')}`);
console.log(`nel gioco: node lab/banco/mezzi/browser.mjs http://localhost:<n> ${dir.split(/[\\/]/).pop()} docs/catture/T833 --cosa "${word}" --a ${p.x},${p.y} --giro ${X[0]},${Y[0]},${X[1]},${Y[1]}${turns ? ` --giri ${turns}` : ''}${left ? ' --sinistra' : ''}`);
let bumps = 0, seconds = 0, was = false, touched = 0, worst = 0;
const EARLY = [0.8, 0, 1.6, -0.5, 0];
const slow = [0, 0, 0, 0, 0];
for (const [i, { way, to }] of route.entries()) {
  const key = keyOf(way), flat = way === 'right' || way === 'left', sign = way === 'right' || way === 'down' ? 1 : -1;
  k.input.setHeld(key, true);
  let s = 0;
  // The last side only as far as where it began.
  const end = i === 4 ? (flat ? (X[0] + X[1]) / 2 : (Y[0] + Y[1]) / 2) : to;
  for (; s < 40 && ((flat ? p.x : p.y) - end) * sign < -EARLY[i]; s += 1 / 60) {
    const t = performance.now();
    k.tick(1 / 60);
    worst = Math.max(worst, performance.now() - t);
    keep();
    if (v.bumped && !was) bumps++;
    if (v.bumped) touched++;
    was = !!v.bumped;
    if (Math.round(s * 60) % 30 === 0) await turn();
  }
  k.input.setHeld(key, false);
  slow[i] = s;
  seconds += s;
  console.log(`  ${way}: ${s.toFixed(1)} s, a ${p.x.toFixed(1)},${p.y.toFixed(1)} verso ${deg(v.heading)}°${s >= 40 ? ' FERMO' : ''}`);
}
console.log(`giro ${slow.some((s) => s >= 40) ? 'NON finito' : 'finito'} in ${seconds.toFixed(0)} s, ${bumps} urti, ${(touched / 60).toFixed(1)} s contro qualcosa, il tick più lungo ${worst.toFixed(0)} ms, al timone: ${k.atHelm() === id}`);
process.exit(0);
