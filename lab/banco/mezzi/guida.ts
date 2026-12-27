// T833: how a land vehicle goes through the streets of a town, without a world (`tests/strade.ts`): blocks of streets, their walls, the lamps on the kerbs, cars parked now and then. Round
// a block both ways, from a place by the kerb: how long it takes, how many times it hits something, how long it stands still; the tracks drawn.
//
//   npx vite-node lab/banco/mezzi/guida.ts -- [bicycle,car,…] [--vicolo | --viale] [--ferme] [--carta] [--prima | --dritto]
//
// `--vicolo`: lanes of 1 · 2 · 1 tiles, `--viale`: avenues of 3 · 6 · 3, else streets of 2 · 4 · 2; `--ferme`: with parked cars; `--prima`: as it went before T833 (a boat on the land);
// `--dritto`: on wheels, but steering where the key says whatever is there. `DBG=<corner>` prints what who drives does on the way to a corner.
import { LAND_KINDS, isLandKind, type LandKind } from '../../../src/mj/classes';
import { BLOCK, goRound, SAID, town } from '../../../tests/strade';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const has = (f: string) => argv.includes(f) && !!argv.splice(argv.indexOf(f), 1);
const lane = has('--vicolo'), avenue = has('--viale'), parked = has('--ferme'), drawn = has('--carta'), before = has('--prima'), straight = has('--dritto');
const kinds = (argv[0]?.split(',') ?? LAND_KINDS).filter(isLandKind) as LandKind[];
const t = lane ? town(1, 2, parked) : avenue ? town(3, 6, parked) : town(2, 4, parked);
const deg = (h: number) => ((h * 180) / Math.PI).toFixed(0);

console.log(`${lane ? 'vicoli 1 · 2 · 1' : avenue ? 'viali 3 · 6 · 3' : 'strade 2 · 4 · 2'}${parked ? ', con le auto in sosta' : ''}${before ? ', col moto di prima' : straight ? ', dritti dove dice il tasto' : ''}, isolati di ${BLOCK}`);
for (const kind of kinds)
  for (const right of [true, false]) {
    const r = goRound(t, kind, right, before ? 'before' : straight ? 'straight' : 'drives', (s, corner, at, v, doing) => {
      if (process.env.DBG && corner === Number(process.env.DBG) && Math.round(s * 60) % 6 === 0) console.log(s.toFixed(1), at.x.toFixed(2), at.y.toFixed(2), 'h', deg(v.heading), 'v', v.speed.toFixed(1), JSON.stringify(doing), v.bumped ? 'URTO' : '');
    });
    const end = r.done ? `${r.seconds.toFixed(0).padStart(3)} s` : `fermo verso la svolta ${r.corner + 1} (${r.x.toFixed(1)},${r.y.toFixed(1)} ${deg(r.heading)}°)`;
    console.log(`${kind.padEnd(10)} ${(right ? 'a destra' : 'a sinistra').padEnd(11)} ${end}, ${r.bumps} urti, ${r.still.toFixed(1)} s fermo, ${r.grazing.toFixed(1)} s di striscio, ${r.astern.toFixed(1)} s in retromarcia (${((4 * (BLOCK + t.street)) / SAID[kind].speed).toFixed(0)} s a tutta velocità)`);
    if (!drawn) continue;
    const map: string[][] = Array.from({ length: t.side }, (_, j) => Array.from({ length: t.side }, (_, i) => (t.walls.has(`${i},${j}`) ? '#' : '.')));
    const put = (x: number, y: number, c: string) => map[Math.floor(y)]?.[Math.floor(x)] !== undefined && (map[Math.floor(y)][Math.floor(x)] = c);
    t.posts.forEach(([a, b]) => put(a, b, '!'));
    t.cars.forEach((q) => put(q.x, q.y, '@'));
    r.track.forEach(([a, b]) => put(a, b, 'o'));
    console.log(map.map((row) => row.join('')).join('\n'));
  }
