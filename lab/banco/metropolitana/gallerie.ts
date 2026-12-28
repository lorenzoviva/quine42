// T851 (ADR-0464): the lines under the ground of a universe on the disk, in Node: where they run, where they stop, how much room their galleries leave a car.
//   npx vite-node lab/banco/metropolitana/gallerie.ts -- universes/<copia> [--attorno i,j] [--contrade 3]
// The universe is read and not written; a line that says no service is given one, as the seed does. For every stretch served around a ward: its stops, its timetable, and along its way the earth over its rails (levels), what a gallery over it leaves
// it, the tiles of its rails with no gallery dug under them (the places are composed: what the graph says is not yet what a place has).
import { boot } from '../gente-cammina/mondo';
import { lineWay, stretchKey, stretchOf } from '../../../src/kernel/trains';
import { NO_WORK } from '../../../src/kernel/seatworks';
import { LEVEL } from '../../../src/kernel/relief';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Every line of its under the ground served, where it says no service. */
function serve(files: Record<string, string>): void {
  for (const [p, text] of Object.entries(files)) {
    if (!p.startsWith('modules/net.') || !p.endsWith('/manifest.json')) continue;
    const m = JSON.parse(text);
    if (m.net?.level === 'deep' && m.net.route === 'line' && !m.net.service) (m.net.service = { every: 240, cars: 3 }), (files[p] = JSON.stringify(m, null, 2));
  }
}
const args = process.argv.slice(2).filter((a) => a !== '--');
const opt = (name: string, or: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : or);
const { k } = await boot(args[0], { edit: serve });
const K = k as any, nets = K.worldNets(), S = nets.S;
const [ci, cj] = opt('--attorno', '0,0').split(',').map(Number), R = Number(opt('--contrade', '3'));
for (const line of K.servedLines()) {
  const type = nets.types.find((t: any) => t.id === line.service.net);
  if (type.level === 'ground') continue;
  console.log(`# ${type.id} «${type.name}»: ${line.service.cars} carrozze (${line.lead.manifest.id}, ${line.coach.manifest.id}), ${line.long.toFixed(1)} caselle, ogni ${line.service.every} s, ${line.n} tratte a percorrenza`);
  const seen = new Set<string>();
  for (const s of nets.spansIn(ci - R, cj - R, ci + R - 1, cj + R - 1).filter((x: any) => x.net === type.id)) {
    if (!s.made) {
      console.log(`  tratta ${s.i},${s.j},${s.d}: non c'è (${s.why})`);
      continue;
    }
    const st = stretchOf(nets, type.id, s.d, s.d === 0 ? s.j : s.i, s.d === 0 ? s.i : s.j, line.n, k.config.seed);
    if (!st || seen.has(stretchKey(st))) continue;
    seen.add(stretchKey(st));
    const w = lineWay(nets, st, line.long, type.radius, type.level);
    if (!w) {
      console.log(`  ${stretchKey(st)}: nessuna via`);
      continue;
    }
    const places = new Set<string>();
    for (let u = 0; u <= w.path.len; u += 4) {
      const p = w.path.pose(u);
      for (const dx of [-1, 1]) for (const dy of [-1, 1]) places.add(`${Math.floor((p.x + dx) / S)},${Math.floor((p.y + dy) / S)}`);
    }
    for (const p of places) await k.planAhead(...(p.split(',').map(Number) as [number, number]));
    let least = Infinity, over = Infinity, bare = 0, tiles = 0, laid = 0, where = '';
    const gaps: string[] = [];
    for (let u = 0; u <= w.path.len; u += 0.5) {
      const p = w.path.pose(u);
      for (const side of [-0.5, 0.5]) {
        const x = Math.floor(p.x + Math.cos(p.heading) * side), y = Math.floor(p.y - Math.sin(p.heading) * side);
        const ch = K.chunkAt(x, y), i = (y - ch.cy * S) * S + (x - ch.cx * S), un = ch.under;
        tiles++;
        if (p.level === -32768) laid++;
        const has = un && [un.upper[i], un.lower[i]].some((f: number) => f !== NO_WORK && Math.abs(f - p.level) <= 2);
        if (!has) {
          bare++;
          if (gaps.length < 6 && !gaps.includes(`${x},${y}`)) gaps.push(`${x},${y}`);
          continue;
        }
        const g = K.groundAt(x + 0.5, y + 0.5) / LEVEL - p.level;
        if (g < least) (least = g), (where = `${x},${y}`);
        if (un.upper[i] !== NO_WORK && un.lower[i] !== NO_WORK) over = Math.min(over, un.upper[i] - un.lower[i]);
      }
    }
    console.log(`  ${stretchKey(st)}: ${w.path.len.toFixed(0)} caselle, fermate ${w.stops.map((u) => `${w.path.pose(u).x.toFixed(0)},${w.path.pose(u).y.toFixed(0)}`).join(' → ')}; terra sopra ≥ ${least.toFixed(0)} livelli (${where}), una galleria sopra a ≥ ${over === Infinity ? '—' : over}; ${bare}/${tiles} caselle senza scavo ${gaps.join(' ')}${laid ? `; ${laid} posate` : ''}`);
  }
}
process.exit(0);
