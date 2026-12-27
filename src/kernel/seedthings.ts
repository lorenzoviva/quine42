// The things of the example world a world being born still needs (T831, ADR-0448). A Genesis takes away the modules of the seed with
// `origin: "esempio"`, to make room for the world's own (kernel.ts, `runGenesis`); but the base modules count on some of them: the horse the
// service of the precincts runs, what stands in the crypts and the mines of the delves, the board and the shelter of a platform. Without them
// the halls were bare and no race was run, and nobody said so. Here is which of them stay, read from the files and never from a list:
//
//   - what a base module (a module of the seed without an `origin`) names, in its Lua or in its manifest; not in its `cases`, the scenes of the
//     Systems Room, which are no part of the world;
//   - what is made for a spot (`spot`) nothing of the world's own is made for: a thing of the world, whoever wrote it, takes the place of the
//     seed's (`madeFor` draws among the world's own first; a creature the Council wrote stands for the seed's by its tags, `standsFor`);
//   - what the kernel itself makes by name (the wreck of a vehicle, the sign a name is written on).
//
// The same rule gives them back to a universe born before it, when it is opened (`upgradeFromSeed`). Pure: files in, ids out.

import { platformSpot } from './stations';
import type { FileMap, Manifest } from './types';
import { WRECK } from './wreck';

/** The seed's sign (T662, T835): what carries the name of a shop, of a street, of a line; in the look the list of the world gives it, where it has one. */
export const SEED_SIGN = 'object.sign';

/** The origin of what is of the example world. */
export const EXAMPLE_ORIGIN = 'esempio';

/** The modules of the example world the kernel makes by name. */
const KERNEL_MAKES: readonly string[] = [WRECK, SEED_SIGN];

/** The spots a module is made for: those its manifest says, and the one its name says (a tram shelter, a board of the trains: `platformSpot`). */
export function spotsOf(m: Partial<Manifest>): string[] {
  const out = Array.isArray(m.spot) ? m.spot.filter((s): s is string => typeof s === 'string') : [];
  const said = platformSpot(m.name);
  return said && !out.includes(said) ? [...out, said] : out;
}

/**
 * Whether a module is one of the example world's that a world keeps for its base modules alone (what `neededExamples` keeps): the seed's own thing,
 * by hand, on its spot or made by the kernel. No place draws it, the Council is not told of it, and no regeneration sculpts it again at a price.
 */
export const keptExample = (m: Partial<Manifest>): boolean => m.origin === EXAMPLE_ORIGIN && !m.spawn && (spotsOf(m).length > 0 || KERNEL_MAKES.includes(String(m.id)));

const plain = (v: unknown): string => (typeof v === 'string' ? v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim() : '');

/** The classes of the creatures: what the Council writes of them says what they are in its tags. */
const CREATURES: ReadonlySet<string> = new Set(['animal', 'beast']);

/**
 * Whether a creature of the world stands for one of the seed's that has a spot (T831: a horse of the Council for the horse of the races): of its
 * class, called as it is in one of its tags or by the first word of its name; one that repeats (never an individual, `unique`), nor a vehicle. The
 * Council has no field for a spot (`spot` is of who writes the seed), and the word is the example's own name, never a list here.
 */
export function standsFor(m: Partial<Manifest>, example: Partial<Manifest>): boolean {
  if (m.kind !== 'entity' || m.unique === true || m.vehicle !== undefined || m.origin === EXAMPLE_ORIGIN) return false;
  const cls = example.appearance?.class;
  const word = plain(example.name);
  if (!word || !cls || !CREATURES.has(cls) || m.appearance?.class !== cls) return false;
  return plain(m.name).split(/[^a-z0-9]+/)[0] === word || (Array.isArray(m.tags) && m.tags.some((t) => plain(t) === word));
}

const MANIFEST = /^modules\/([^/]+)\/manifest\.json$/;

function manifestsOf(files: FileMap): Map<string, Partial<Manifest> & Record<string, unknown>> {
  const out = new Map<string, Partial<Manifest> & Record<string, unknown>>();
  for (const p of Object.keys(files)) {
    const dir = MANIFEST.exec(p)?.[1];
    if (!dir) continue;
    try {
      const m = JSON.parse(files[p]);
      if (m && typeof m === 'object' && !Array.isArray(m)) out.set(dir, m);
    } catch {
      /* a manifest that does not read says nothing */
    }
  }
  return out;
}

/** The texts written in a value, at any depth. */
function textsIn(v: unknown, into: Set<string>): void {
  if (typeof v === 'string') into.add(v);
  else if (Array.isArray(v)) for (const x of v) textsIn(x, into);
  else if (v && typeof v === 'object') for (const x of Object.values(v)) textsIn(x, into);
}

/**
 * The modules of the example world the world of `files` needs, by folder: among the examples of `seed`, what a base module names, what is made
 * for a spot nothing of the world's own is made for, what the kernel makes. The base modules as the world has them, else as the seed does.
 */
export function neededExamples(files: FileMap, seed: FileMap = files): Set<string> {
  const theirs = manifestsOf(seed);
  const examples = [...theirs].filter(([, m]) => m.origin === EXAMPLE_ORIGIN);
  const out = new Set<string>();
  if (!examples.length) return out;
  const mine = manifestsOf(files);
  const named = new Set<string>(KERNEL_MAKES);
  const base = [...theirs].filter(([, m]) => m.origin === undefined).map(([dir]) => dir);
  for (const dir of base) {
    const { cases: _cases, ...said } = mine.get(dir) ?? theirs.get(dir)!;
    textsIn(said, named);
  }
  const bases = new Set(base);
  const lua = (all: FileMap, p: string) => p.endsWith('.lua') && bases.has(p.split('/')[1]) && all[p] !== undefined;
  for (const p of new Set([...Object.keys(files), ...Object.keys(seed)])) {
    if (!p.startsWith('modules/')) continue;
    const text = lua(files, p) ? files[p] : lua(seed, p) ? seed[p] : undefined;
    if (text) for (const m of text.matchAll(/(["'])([\w.-]+)\1/g)) named.add(m[2]);
  }
  // The spots the world's own things are made for: whoever wrote them, but the seed's examples.
  const filled = new Set<string>();
  for (const m of mine.values()) if (m.origin !== EXAMPLE_ORIGIN) for (const s of spotsOf(m)) filled.add(s);
  for (const [dir, m] of examples) {
    const spots = spotsOf(m);
    if ((typeof m.id === 'string' && named.has(m.id)) || spots.some((s) => !filled.has(s))) out.add(dir);
  }
  return out;
}

/** The files of the examples a world needs and does not have (`neededExamples`): what it takes back from the seed. */
export function lackingExamples(files: FileMap, seed: FileMap): FileMap {
  const out: FileMap = {};
  for (const dir of neededExamples(files, seed)) {
    if (files[`modules/${dir}/manifest.json`] !== undefined) continue;
    for (const p of Object.keys(seed)) if (p.startsWith(`modules/${dir}/`) && files[p] === undefined) out[p] = seed[p];
  }
  return out;
}
