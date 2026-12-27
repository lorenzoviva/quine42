// T835: the streets of some places of a copy of a universe, tile by tile, with what stands along them and what the signs say.
//   npx vite-node lab/banco/strada/carta.ts -- universes/<copy> --a cx,cy [--raggio 1] [--secondi 0]
import { open } from '../gente-cammina/mondo';
import { STRIPS } from '../../../src/kernel/worldnet';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (n: string) => ((i) => (i < 0 ? undefined : argv.splice(i, 2)[1]))(argv.indexOf(n));
const R = Number(flag('--raggio') ?? 1), more = Number(flag('--secondi') ?? 0);
const [cx, cy] = (flag('--a') ?? '0,0').split(',').map(Number);
const { k, keep, turn } = await open(argv[0], cx, cy);
for (let i = 0; i < more * 60; i++) (k.tick(1 / 60), keep(), i % 5 || (await turn()));
const S = k.config.chunkSize;
const L: Record<string, string> = { roadway: '=', sidewalk: '-', track: '#', platform: 'P', verge: ',', parking: 'p', channel: '~', path: ':', conduit: 'c' };
const things = new Map<string, string>(), lines: string[] = [];
for (const id of k.ecs.query('origin', 'pos')) {
  const o = String(k.ecs.get(id, 'origin').key);
  if (!/#[kt]\d+$/.test(o) || k.ecs.has(id, 'structure')) continue;
  const p = k.ecs.get(id, 'pos'), n = k.nameOf(id), f = k.ecs.get(id, 'form');
  things.set(`${Math.floor(p.x)},${Math.floor(p.y)}`, n[0].toUpperCase());
  lines.push(`${o} «${n}» ${p.x.toFixed(2)},${p.y.toFixed(2)} ${f?.model}${f?.wanted ? ` (${f.wanted})` : ''} ${f?.show?.join('+') ?? ''} ${(k.ecs.get(id, 'sign')?.text ?? '').split('\n').join(' | ')} ${k.ecs.get(id, 'status')?.text ?? ''}`);
}
console.log(lines.sort().join('\n'));
for (let y = (cy - R) * S; y < (cy + R + 1) * S; y++) {
  let row = '';
  for (let x = (cx - R) * S; x < (cx + R + 1) * S; x++) {
    if (x % S === 0) row += '|';
    const ch = k.chunks.get(`${Math.floor(x / S)},${Math.floor(y / S)}`);
    const i = ch ? (y - ch.cy * S) * S + (x - ch.cx * S) : 0;
    const t = things.get(`${x},${y}`);
    const st = ch?.seat?.held.has(i) ? STRIPS[ch.seat.strips[i] - 1] : undefined;
    row += t ?? (st ? (ch!.seat!.nodes[i] ? (({ '=': 'n', '-': '+', ',': ';' }) as Record<string, string>)[L[st]] ?? L[st].toUpperCase() : L[st]) : ch?.tiles ? (k.palette[ch.tiles[i]]?.solid ? '▒' : '·') : ' ');
  }
  if (((y % S) + S) % S === 0) console.log('-'.repeat(row.length));
  console.log(String(y).padStart(4) + ' ' + row);
}
const count = new Map<string, number>();
for (const ch of k.chunks.values()) for (const r of (ch as unknown as { street?: Array<{ name: string; thing?: { key: string }; id?: number }> }).street ?? []) count.set(`${r.name}${r.thing ? `:${r.thing.key}` : ''}${r.id === undefined ? ' (none)' : ''}`, (count.get(`${r.name}${r.thing ? `:${r.thing.key}` : ''}${r.id === undefined ? ' (none)' : ''}`) ?? 0) + 1);
console.log(`${k.chunks.size} places:`, JSON.stringify(Object.fromEntries([...count].sort())));
console.log('stops', JSON.stringify([...(k as unknown as { stopsKnown: Map<string, unknown> }).stopsKnown.values()]));
console.log('faults', JSON.stringify(k.faults.list()));
process.exit(0);
