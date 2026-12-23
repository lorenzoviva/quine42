// T744 (ADR-0413): what the tests of a run of a line over a way of the field share (tests/fuori-griglia-corsa.test.ts, alone;
// tests/fuori-griglia-molti.test.ts, from two clients): a world of hills born with its hydrography whose railway leaves the borders out of
// town and says a service, the span of it to ride, the two stops of its run with the most of a way between them.
import type { LineWay } from '../src/kernel/trains';
import type { NetSpan, WorldNets } from '../src/kernel/worldnet';
import { wateredFiles } from './idrografia-mondo';
import { SERVICE, withTrain } from './treno-criteri';
import { OFF_GRID } from './fuori-griglia-criteri';

export const LINE_SEED = 42;

/** The files of the world: the kinds of reference off the grid as its modules, its railway with the service of the tests, the train of the tests. */
export function lineFiles(seed = LINE_SEED): Record<string, string> {
  const out = withTrain(wateredFiles('hills', seed));
  for (const r of OFF_GRID) {
    const net = r.id === 'net.rail' ? { ...r.net, service: SERVICE } : r.net;
    out[`modules/${r.id}/manifest.json`] = JSON.stringify({ id: r.id, name: r.name, kind: 'data', version: '0.1.0', description: r.name, net }, null, 2) + '\n';
  }
  return out;
}

/** A span of the railway off the grid near the start of the world, its way forty tiles or more. */
export function pickRail(nets: WorldNets): NetSpan {
  const spans = nets.spansIn(-2, -2, 1, 1).filter((s) => s.made && s.field && s.net === 'net.rail' && s.field.len >= 40);
  const far = (s: NetSpan) => Math.hypot(...s.field!.places[0]);
  const got = spans.sort((a, b) => far(a) - far(b) || (a.id < b.id ? -1 : 1))[0];
  if (!got) throw new Error('nessuna tratta fuori griglia della ferrovia attorno alla partenza');
  return got;
}

/** How many tiles of the way of a line between two points of it run on pieces of a way of the field. */
export function wayBetween(way: LineWay, a: number, b: number): number {
  let n = 0;
  for (let u = a; u <= b; u += 1) if (way.path.at(u).piece.startsWith('f')) n++;
  return n;
}

/** The stop of a line whose leg to the stop after has the most of a way of the field. */
export function longestWayLeg(way: LineWay): number {
  let first = 0;
  for (let i = 1; i + 1 < way.stops.length; i++) if (wayBetween(way, way.stops[i], way.stops[i + 1]) > wayBetween(way, way.stops[first], way.stops[first + 1])) first = i;
  return first;
}
