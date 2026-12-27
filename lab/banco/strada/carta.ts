// T835: the strips of the seats of some places of a copy of a universe, tile by tile, with the nodes and what stands on them.
//   npx vite-node lab/banco/strada/carta.ts -- universes/<copy> --a cx,cy [--raggio 1]
import { open } from '../gente-cammina/mondo';
import { STRIPS } from '../../../src/kernel/worldnet';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (n: string) => ((i) => (i < 0 ? undefined : argv.splice(i, 2)[1]))(argv.indexOf(n));
const R = Number(flag('--raggio') ?? 1);
const [cx, cy] = (flag('--a') ?? '0,0').split(',').map(Number);
const { k } = await open(argv[0], cx, cy);
const S = k.config.chunkSize;
const L: Record<string, string> = { roadway: '=', sidewalk: '-', track: '#', platform: 'P', verge: ',', parking: 'p', channel: '~', path: ':', conduit: 'c' };
const things = new Map<string, string>();
for (const id of k.ecs.query('origin', 'pos')) {
  const o = String(k.ecs.get(id, 'origin').key);
  if (!/#[ks]\d+$/.test(o)) continue;
  const p = k.ecs.get(id, 'pos'), n = k.ecs.get(id, 'spot')?.name ?? k.nameOf(id);
  things.set(`${Math.floor(p.x)},${Math.floor(p.y)}`, n[0].toUpperCase());
  console.log(`${o} ${n} ${p.x.toFixed(2)},${p.y.toFixed(2)} ${k.ecs.get(id, 'form')?.model} ${k.ecs.get(id, 'sign')?.text ?? ''}`);
}
for (let y = (cy - R) * S; y < (cy + R + 1) * S; y++) {
  let row = '';
  for (let x = (cx - R) * S; x < (cx + R + 1) * S; x++) {
    if (x % S === 0) row += '|';
    const ch = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`);
    const i = ch ? (y - ch.cy * S) * S + (x - ch.cx * S) : 0;
    const t = things.get(`${x},${y}`);
    const st = ch?.seat?.held.has(i) ? STRIPS[ch.seat.strips[i] - 1] : undefined;
    row += t ?? (st ? (ch!.seat!.nodes[i] ? { '=': 'n', '-': '+', ',': ';' }[L[st]] ?? L[st].toUpperCase() : L[st]) : ch?.tiles ? (k.palette[ch.tiles[i]]?.solid ? '▒' : '·') : ' ');
  }
  if (((y % S) + S) % S === 0) console.log('-'.repeat(row.length));
  console.log(String(y).padStart(4) + ' ' + row);
}
for (const ch of k.chunks.values()) if (Math.abs(ch.cx - cx) <= R && Math.abs(ch.cy - cy) <= R) console.log(ch.key, ch.stage, ch.place?.name, 'spots', JSON.stringify(ch.plan?.spots)?.slice(0, 300), 'mouths', ch.under?.mouths, 'manholes', ch.under?.manholes?.length);
process.exit(0);
