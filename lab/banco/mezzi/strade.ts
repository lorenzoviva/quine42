// T833: the streets of a copy as a vehicle finds them: a place drawn tile by tile (what carries wheels, what is road and sidewalk, what is solid), its vehicles where they are parked,
// and how wide the free way is there. Nothing is written.
//   npx vite-node lab/banco/mezzi/strade.ts -- <universe folder> [--a cx,cy] [--carta]
import { open } from '../gente-cammina/mondo';
import { isRoad, sidewalkOf } from '../../../src/kernel/streets';
import { crossingOf } from '../../../src/kernel/nature';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(name);
  return i < 0 ? undefined : argv.splice(i, 2)[1];
};
const map = argv.includes('--carta') && !!argv.splice(argv.indexOf('--carta'), 1);
const R = Number(flag('--raggio') ?? 0);
const [cx, cy] = (flag('--a') ?? '0,0').split(',').map(Number);
const { k } = await open(argv[0], cx, cy);
const S = k.config.chunkSize;
const inner = k as unknown as { palette: Record<string, never>; tileAt(x: number, y: number): string | undefined; solidTiles: Set<string>; solidForms: Map<string, Array<{ id: number }>>; berths: Map<number, { key: string }> };
const walk = sidewalkOf(inner.palette, '');
const r2 = (n: number) => Math.round(n * 100) / 100;
for (const id of k.ecs.query('vehicle', 'pos')) {
  const p = k.ecs.get(id, 'pos'), v = k.ecs.get(id, 'vehicle'), m = k.modules.get(k.ecs.get(id, 'module')?.id)?.manifest;
  const t = inner.tileAt(Math.floor(p.x), Math.floor(p.y)) ?? '';
  console.log(`${m?.name} (${m?.vehicle?.medium}) at ${r2(p.x)},${r2(p.y)} in ${Math.floor(p.x / S)},${Math.floor(p.y / S)} heading ${r2(v.heading)} on «${(inner.palette[t] as { name?: string })?.name}» model ${k.ecs.get(id, 'form')?.model} ${k.ecs.get(id, 'chunk')?.key ?? ''}`);
}
if (map)
  for (let y = (cy - R) * S; y < (cy + R + 1) * S; y++) {
    let row = '';
    for (let x = (cx - R) * S; x < (cx + R + 1) * S; x++) {
      const c = inner.tileAt(x, y) ?? '?', t = inner.palette[c];
      const key = `${x},${y}`;
      const vehicle = k.ecs.query('vehicle', 'pos').some((id) => Math.floor(k.ecs.get(id, 'pos').x) === x && Math.floor(k.ecs.get(id, 'pos').y) === y);
      const solid = inner.solidTiles.has(key) || (inner.solidForms.get(key) ?? []).some((s) => !k.ecs.has(s.id, 'vehicle'));
      row += vehicle ? '@' : solid ? '#' : t && isRoad(t, c) ? '=' : c === walk ? '-' : t && crossingOf(t) === 'walk' ? '.' : '~';
    }
    console.log(row);
  }
process.exit(0);
