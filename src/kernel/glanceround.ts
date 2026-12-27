// The round of the glances over a universe born before them (T838, ADR-0458): `npm run genera -- <universo> --rigenera testi`. What one sees of the
// people, the things, the items, the regions and the environments the world has already (`glance.ts`) is asked in batches to a light model, once: what
// has one keeps it, what is still the seed's follows the seed, what the master wrote stays theirs. Nothing else of the world changes, and until then (or
// where an answer does not hold) the local rule reads the descriptions. Pure but for the steps: which texts lack one, and the files with them.

import { ATLAS_FILE } from './atlas';
import type { DeferredStep } from './deferred';
import type { Kernel } from './kernel';
import { taskMayWrite } from './coefficients';
import { seedPrintsOf } from './seeddrift';
import type { FileMap } from './types';
import { seedHashes } from './universes';

const PEOPLE_FILE = 'world/people.json';

/** How many texts a call asks. */
export const GLANCE_BATCH = 20;
/** The model of the round and its effort: a sentence each, from what is written already (`--modello` says another). */
export const GLANCE_MODEL = 'claude-haiku-5-5';
export const GLANCE_EFFORT = 'low';

/** What a glance is written from: what it is of, and what the world says of it. */
export interface GlanceTarget {
  /** `person:<name>`, `module:<id>`, `item:<id>`, `region:<id>`, `environment:<id>`. */
  id: string;
  kind: 'person' | 'animal' | 'thing' | 'place';
  name: string;
  /** Its description; of an individual their look, their age and their trade. */
  text: string;
}

type Raw = Record<string, unknown>;
const isRaw = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const lacks = (o: Raw): boolean => !text(o.glance);

function parsed(src: string | undefined): Raw | undefined {
  if (src === undefined) return undefined;
  try {
    const v = JSON.parse(src);
    return isRaw(v) ? v : undefined;
  } catch {
    return undefined;
  }
}

/** The individuals of a registry, those met and those of its reserve. */
function* individuals(people: Raw): Generator<Raw> {
  for (const p of Array.isArray(people.people) ? people.people : []) if (isRaw(p)) yield p;
  for (const n of Array.isArray(people.reserve) ? people.reserve : []) if (isRaw(n)) for (const m of Array.isArray(n.members) ? n.members : []) if (isRaw(m)) yield m;
}

/** Every text of a file that may have a glance, by its id: what is walked to say which lack one, and to write them. */
function* textsOf(path: string, file: Raw): Generator<{ id: string; of: Raw; kind: GlanceTarget['kind']; text: string }> {
  if (path === PEOPLE_FILE) {
    for (const p of individuals(file)) {
      if (p.died !== undefined || !text(p.name)) continue;
      yield { id: `person:${text(p.name)}`, of: p, kind: p.species === 'animal' ? 'animal' : 'person', text: [text(p.look), text(p.age), text(p.job)].filter(Boolean).join('; ') };
    }
  } else if (path === ATLAS_FILE) {
    for (const r of Array.isArray(file.regions) ? file.regions : []) if (isRaw(r) && r.master !== true && text(r.id)) yield { id: `region:${text(r.id)}`, of: r, kind: 'place', text: text(r.description) };
  } else {
    if ((file.kind === 'entity' || file.kind === 'item') && text(file.id)) yield { id: `module:${text(file.id)}`, of: file, kind: file.persona !== undefined ? 'person' : 'thing', text: text(file.description) };
    for (const it of Array.isArray(file.items) ? file.items : []) if (isRaw(it) && text(it.id)) yield { id: `item:${text(it.id)}`, of: it, kind: 'thing', text: text(it.description) };
    if (isRaw(file.layouts)) for (const [id, l] of Object.entries(file.layouts)) if (isRaw(l)) yield { id: `environment:${id}`, of: l, kind: 'place', text: text(l.description) };
  }
}

/** The files the round reads and writes: the people, the atlas, the manifests of the Council; never one that is the seed's as it came. */
function* filesOf(files: FileMap): Generator<[string, Raw]> {
  const taken = seedPrintsOf(files);
  for (const path of Object.keys(files).sort()) {
    // The people, the atlas and the manifests of the Council: the lanes of the task that writes them (`CENSUS`), and no other file.
    if (!taskMayWrite('library.glance', path)) continue;
    if (Object.hasOwn(taken, path) && seedHashes({ [path]: files[path] })[path] === taken[path]) continue;
    const file = parsed(files[path]);
    if (file) yield [path, file];
  }
}

/** What has no glance and something to write one from: the people first, then the places, then the things. */
export function glanceTargets(files: FileMap): GlanceTarget[] {
  const out = new Map<string, GlanceTarget>();
  for (const [path, file] of filesOf(files)) for (const t of textsOf(path, file)) if (lacks(t.of) && t.text && !out.has(t.id)) out.set(t.id, { id: t.id, kind: t.kind, name: text(t.of.name) || t.id, text: t.text });
  const rank = { person: 0, animal: 0, place: 1, thing: 2 } as const;
  return [...out.values()].sort((a, b) => rank[a.kind] - rank[b.kind]);
}

/** The files with these glances, id → text, where one was missing: only those that change, and nothing else of them. */
export function withGlances(files: FileMap, glances: ReadonlyMap<string, string>): FileMap {
  const changes: FileMap = {};
  for (const [path, file] of filesOf(files)) {
    let touched = false;
    for (const t of textsOf(path, file)) {
      const said = glances.get(t.id);
      if (!said || !lacks(t.of)) continue;
      // Beside the text it was written from, so that who reads the file finds them together.
      const rest = Object.entries(t.of).filter(([k]) => k !== 'glance');
      const at = rest.findIndex(([k]) => k === (path === PEOPLE_FILE ? 'look' : 'description')) + 1 || rest.length;
      for (const k of Object.keys(t.of)) delete t.of[k];
      Object.assign(t.of, Object.fromEntries([...rest.slice(0, at), ['glance', said], ...rest.slice(at)]));
      touched = true;
    }
    if (touched) changes[path] = JSON.stringify(file, null, 2) + '\n';
  }
  return changes;
}

/** Steps of `--rigenera testi`: a batch a step, named after its first text, so that a run taken up again goes on where it was. */
export async function* glanceSteps(k: Kernel, o: { log?: (line: string) => void }, done: Set<string>): AsyncGenerator<DeferredStep> {
  const targets = glanceTargets(k.files);
  o.log?.(`testi: ${targets.length} persone, luoghi e cose senza ciò che se ne vede`);
  for (let i = 0; i < targets.length; i += GLANCE_BATCH) {
    const batch = targets.slice(i, i + GLANCE_BATCH);
    const id = `testi:${batch[0].id}`;
    if (done.has(id)) continue;
    yield {
      id,
      run: async () => {
        const n = await k.writeGlances(batch.map((t) => t.id));
        o.log?.(`  ${n} di ${batch.length}: ${batch.slice(0, 4).map((t) => t.name).join(', ')}${batch.length > 4 ? '…' : ''}`);
        return true;
      },
    };
  }
}
