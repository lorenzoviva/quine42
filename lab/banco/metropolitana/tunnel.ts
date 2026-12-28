// T851: where the railways of the ground of a universe on the disk go through a tunnel (the covered dig of ADR-0400), to look at their rails from inside: from the graph, no place composed.
//   npx vite-node lab/banco/metropolitana/tunnel.ts -- universes/<nome> [contrade attorno alla partenza, 3]
import { boot } from '../gente-cammina/mondo';
import { hasRails, WORKS } from '../../../src/kernel/worldnet';

/* eslint-disable @typescript-eslint/no-explicit-any */
const args = process.argv.slice(2).filter((a) => a !== '--'), R = Number(args[1] ?? 3);
const { k } = await boot(args[0]);
const nets = (k as any).worldNets(), S = nets.S, rails = new Set(nets.types.filter((t: any) => t.level === 'ground' && hasRails(t)).map((t: any) => t.id));
for (const s of nets.spansIn(-R, -R, R - 1, R - 1)) {
  if (!s.made || !rails.has(s.net)) continue;
  s.corners.slice(1).forEach(([x, y]: number[], n: number) => {
    const [ax, ay] = s.corners[n], b = { x: Math.min(ax, x), y: Math.min(ay, y), axis: ay === y ? 0 : 1 };
    const seat = nets.seatsOn(b).find((q: any) => q.net === s.net), dug = seat ? [...seat.works].flatMap((w: number, t: number) => (WORKS[w] === 'tunnel' ? [t] : [])) : [];
    if (dug.length) console.log(`${s.id}: ${dug.length} caselle in galleria attorno a ${b.x * S + (b.axis ? 0 : dug[0])},${b.y * S + (b.axis ? dug[0] : 0)}, pavimento a ${seat.levels[dug[0]] / 4}`);
  });
}
process.exit(0);
