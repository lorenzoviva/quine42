// T835: a list of the outdoor things for the copy of a universe on the bench: the seed's to start from for its age, with those of a file over them (the five of the author for neapolis).
import fs from 'node:fs';
import { startingProps, worldPropsErrors, writeWorldProps, type WorldProp } from '../../../src/kernel/worldprops';

export function listWith(theme: string, file?: string): string {
  const more = file ? (JSON.parse(fs.readFileSync(file, 'utf8')) as { props: WorldProp[] }).props : [];
  const keys = new Set(more.map((p) => p.key));
  // Of the seed's, as many as the ceiling leaves: the least common go first.
  const base = [...startingProps(theme)].filter((p) => !keys.has(p.key));
  const room = 20 - more.filter((p) => !p.spot).length;
  while (base.length > room) base.splice(base.reduce((b, p, i) => ((p.weight ?? 1) < (base[b].weight ?? 1) ? i : b), 0), 1);
  const list = [...base, ...more];
  const errs = worldPropsErrors(list);
  if (errs.length) throw new Error(errs.join('\n'));
  return writeWorldProps(list);
}
