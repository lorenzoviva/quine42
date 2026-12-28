// The code of modules that are there already, asked again of the Engineer (T854, ADR-0465): `npm run genera -- <universo> --rigenera codice`.
// The Engineer writes a module once, with the API of that day, and says what it lacked (`missing` → `world/shortfalls.json`): a stove that burns
// until somebody touches it, because nothing could call it back. When the kernel has what was missing nothing tells the module. This round does: the modules
// that waited for something (`--mancanze timer,…`, by the words of what they said was missing), and those named one by one (`--moduli <id,…>`,
// what sells looks for coins by their name also where nobody wrote that it lacked them). Each gets its code and what it said, and gives back
// the code it would have written today; the kernel checks it as a module of the Forge (`Kernel.rewriteLogic`).

import type { DeferredStep } from './deferred';
import type { Kernel } from './kernel';
import { normName } from './content';
import { readShortfalls, SHORTFALLS_FILE, type Shortfall } from './shortfalls';
import type { FileMap, Manifest } from './types';

/** The modules of the Forge: what `forge.code` may write (`CENSUS`). */
const FORGED_RE = /^(?:npc|item|obj)\./;

/** What a module said it lacked when it was written. */
export interface CodeGap {
  name: string;
  reason: string;
}

export interface CodeTarget {
  id: string;
  gaps: CodeGap[];
}

const plain = (s: string): string => normName(s).toLowerCase();
/** The words that say what a thing is, of a name or of a request. */
const wordsIn = (s: string): Set<string> => new Set(plain(s).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3));

/**
 * The module a request of before made: the one its entry says, or, in an entry of before T854, the one whose name is most in the words of the
 * request. Undefined where none is, or two are as near: better none than the code of another.
 */
function moduleOf(e: Shortfall, modules: ReadonlyArray<{ id: string; words: ReadonlySet<string> }>): string | undefined {
  if (e.module !== undefined) return modules.some((m) => m.id === e.module) ? e.module : undefined;
  const said = wordsIn(e.request);
  const near = modules
    .map((m) => ({ id: m.id, share: [...m.words].filter((w) => said.has(w)).length / Math.max(1, m.words.size), n: m.words.size }))
    .filter((m) => m.share >= 0.6)
    .sort((a, b) => b.share - a.share || b.n - a.n);
  return near.length > 1 && near[0].share === near[1].share && near[0].n === near[1].n ? undefined : near[0]?.id;
}

/**
 * The modules to ask again: those named (`modules`), and those whose Engineer said that something was missing (`missing`: words of its name or
 * of the reason). `lost`: the requests no module answers to, and the names that are no module of the Forge.
 */
export function codeTargets(files: FileMap, o: { modules?: readonly string[]; missing?: readonly string[] }): { targets: CodeTarget[]; lost: string[] } {
  const forged: Array<{ id: string; words: Set<string> }> = [];
  for (const [p, text] of Object.entries(files)) {
    const id = /^modules\/([^/]+)\/manifest\.json$/.exec(p)?.[1];
    if (!id || !FORGED_RE.test(id) || files[`modules/${id}/logic.lua`] === undefined) continue;
    try {
      const m = JSON.parse(text) as Manifest;
      if (m.origin && m.origin !== 'esempio') forged.push({ id, words: wordsIn(String(m.name ?? '')) });
    } catch {
      /* a manifest that does not read has no code to ask again */
    }
  }
  const entries = readShortfalls(files[SHORTFALLS_FILE]).filter((e) => e.outcome === 'gap' && e.agent === 'engineer' && e.needs);
  const out = new Map<string, CodeTarget>();
  const lost: string[] = [];
  for (const id of o.modules ?? []) {
    if (forged.some((m) => m.id === id)) out.set(id, { id, gaps: [] });
    else lost.push(id);
  }
  const words = (o.missing ?? []).map(plain).filter(Boolean);
  for (const e of entries) {
    const named = words.some((w) => plain(`${e.needs!.name} ${e.reason}`).includes(w));
    const id = moduleOf(e, forged);
    if (!named && !(id && out.has(id))) continue;
    if (!id) {
      lost.push(e.request);
      continue;
    }
    const t = out.get(id) ?? { id, gaps: [] };
    if (!t.gaps.some((g) => g.name === e.needs!.name && g.reason === e.reason)) t.gaps.push({ name: e.needs!.name, reason: e.reason });
    out.set(id, t);
  }
  return { targets: [...out.values()].sort((a, b) => (a.id < b.id ? -1 : 1)), lost: [...new Set(lost)] };
}

/**
 * The actions of the modules forged before T854 whose id is not the one their code asks for: the Forge wrote `warm-up` in the manifest of a code
 * that compares `"warm_up"`, as the Engineer had been told, and the menu did nothing. The manifest takes the id of the code, where the code has that and not
 * the other. The files that change, and the modules.
 */
export function repairActionIds(files: FileMap): { changes: FileMap; repaired: string[] } {
  const changes: FileMap = {}, repaired: string[] = [];
  for (const [p, text] of Object.entries(files)) {
    const id = /^modules\/(obj\.[^/]+)\/manifest\.json$/.exec(p)?.[1];
    const code = id && files[`modules/${id}/logic.lua`];
    if (!id || !code || !text.includes('"actions"')) continue;
    try {
      const m = JSON.parse(text) as Manifest;
      if (!m.origin || m.origin === 'esempio' || !Array.isArray(m.actions)) continue;
      const has = (s: string) => code.includes(`"${s}"`) || code.includes(`'${s}'`);
      let touched = false;
      const actions = m.actions.map((a) => {
        const asked = typeof a?.id === 'string' ? a.id.replace(/-/g, '_') : '';
        if (!asked || asked === a.id || has(a.id) || !has(asked)) return a;
        touched = true;
        return { ...a, id: asked };
      });
      if (!touched) continue;
      changes[p] = JSON.stringify({ ...m, actions }, null, 2) + '\n';
      repaired.push(id);
    } catch {
      /* a manifest that does not read is not repaired here */
    }
  }
  return { changes, repaired };
}

/** Steps of `--rigenera codice`: a module a step, a commit each. */
export async function* codeSteps(k: Kernel, o: { modules?: readonly string[]; missing?: readonly string[]; log?: (line: string) => void }, done: Set<string>): AsyncGenerator<DeferredStep> {
  const { targets, lost } = codeTargets(k.files, o);
  o.log?.(`codice da richiedere all'Ingegnere: ${targets.map((t) => t.id).join(', ') || 'nessuno'}`);
  if (lost.length) o.log?.(`  senza un modulo della Fucina che risponda: ${lost.map((x) => `«${x.slice(0, 60)}»`).join(', ')}`);
  for (const t of targets) {
    const id = `codice:${t.id}`;
    if (done.has(id)) continue;
    yield {
      id,
      run: async () => {
        const r = await k.rewriteLogic(t.id, t.gaps);
        o.log?.(`  ${t.id}: ${r.ok ? (r.changed ? 'riscritto' : 'va bene com’è') : `resta com'era (${r.reason})`}`);
        return true;
      },
    };
  }
}
