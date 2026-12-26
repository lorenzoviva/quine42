// The people of the world as one object (T327, ADR-0166; T793): what may come into `src/kernel/npc/`, what it may import, and which ECS
// components it shares with the Lua modules of the seed. Read from the sources as they are, with no build:
//  1. Outside `npc/`, only its two faces are imported: `npc/index.ts` (the behaviour, the facade) and `npc/model.ts` (the data).
//  2. Inside `npc/`, nothing of the kernel's class, the wanderers, the session, the renderer, the UI, the sound, the server, the site,
//     the tools, the lab or the tests: the world comes in through the port (`npc/host.ts`).
//  3. The data (`society`, `plots`, `jobs`, `ventures`, `route`, `outfits`, `life`, `reserve`, `model`) know nothing of the behaviour, nor
//     of the agents' code.
//  4. No import cycle (of values: `import type` is gone at run time) passes through a file of `npc/`.
//  5. Every ECS component touched by `npc/` and read or written by a module of the seed (in Lua or in its `ui` panel fields) is declared
//     in the Contract (`LUA_COMPONENTS` in `src/kernel/contract.ts`), with its fields documented.
// The tests and the lab are benches: they may open the inside to try one piece.

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LUA_COMPONENTS } from '../src/kernel/contract';

const ROOT = path.resolve(__dirname, '..');
const NPC = 'src/kernel/npc/';
const FACES = new Set([`${NPC}index.ts`, `${NPC}model.ts`]);
const DATA = new Set(['society', 'plots', 'jobs', 'ventures', 'route', 'outfits', 'life', 'reserve', 'animals', 'model'].map((f) => `${NPC}${f}.ts`));
const PRODUCT = ['src', 'server', 'site', 'tools'];
const NOT_FOR_NPC = ['src/kernel/kernel.ts', 'src/kernel/wanderers.ts', 'src/session/', 'src/render/', 'src/ui/', 'src/audio/', 'src/main.ts', 'src/master.ts', 'server/', 'site/', 'tools/', 'lab/', 'tests/'];
const EXT = /\.(ts|tsx|mts|js|mjs)$/;

interface Import {
  from: string;
  to: string;
  typeOnly: boolean;
}

function walk(dir: string, out: string[] = []): string[] {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return out;
  for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.') || e.name === 'dist') continue;
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) walk(rel, out);
    else if (EXT.test(e.name) && !e.name.endsWith('.d.ts')) out.push(rel);
  }
  return out;
}

/** The file a relative specifier names, from the root (undefined for a package, or what is not a source file). */
function resolve(from: string, spec: string): string | undefined {
  if (!spec.startsWith('.')) return undefined;
  const base = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec.split('?')[0]));
  for (const c of [base, `${base}.ts`, `${base}.tsx`, `${base}.mts`, `${base}.js`, `${base}.mjs`, `${base}/index.ts`]) {
    if (EXT.test(c) && fs.existsSync(path.join(ROOT, c))) return c;
  }
  return undefined;
}

/** The imports of a source file: static (`import`, `export … from`), side effects and dynamic ones; type-only when nothing of it runs. */
function importsOf(file: string, text: string): Import[] {
  const out: Import[] = [];
  const add = (spec: string, typeOnly: boolean) => {
    const to = resolve(file, spec);
    if (to) out.push({ from: file, to, typeOnly });
  };
  const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
  for (const m of code.matchAll(/(?:^|[\n;])\s*(import|export)\s+(type\s+)?([^'";]*?)\s*from\s*['"]([^'"]+)['"]/g)) {
    const names = m[3].trim();
    const list = /^\{([\s\S]*)\}$/.exec(names)?.[1];
    const allTypes = list !== undefined && list.split(',').map((s) => s.trim()).filter(Boolean).every((s) => s.startsWith('type '));
    add(m[4], !!m[2] || allTypes);
  }
  for (const m of code.matchAll(/(?:^|[\n;])\s*import\s*['"]([^'"]+)['"]/g)) add(m[1], false);
  for (const m of code.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)) add(m[1], false);
  return out;
}

/** The groups of files that import each other round (strongly connected, more than one file). */
function cycles(edges: ReadonlyArray<{ from: string; to: string }>): string[][] {
  const next = new Map<string, string[]>();
  for (const e of edges) next.set(e.from, [...(next.get(e.from) ?? []), e.to]);
  const index = new Map<string, number>();
  const low = new Map<string, number>();
  const stack: string[] = [];
  const on = new Set<string>();
  const out: string[][] = [];
  let n = 0;
  const visit = (v: string) => {
    index.set(v, n);
    low.set(v, n++);
    stack.push(v);
    on.add(v);
    for (const w of next.get(v) ?? []) {
      if (!index.has(w)) {
        visit(w);
        low.set(v, Math.min(low.get(v)!, low.get(w)!));
      } else if (on.has(w)) low.set(v, Math.min(low.get(v)!, index.get(w)!));
    }
    if (low.get(v) === index.get(v)) {
      const group: string[] = [];
      let w: string;
      do {
        w = stack.pop()!;
        on.delete(w);
        group.push(w);
      } while (w !== v);
      if (group.length > 1) out.push(group.sort());
    }
  };
  for (const v of next.keys()) if (!index.has(v)) visit(v);
  return out;
}

/** ECS component names touched by a TypeScript file (`ecs.get/set/has/remove/query`). */
function npcComponentsOf(text: string): Set<string> {
  const out = new Set<string>();
  const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
  for (const m of code.matchAll(/\becs\.(?:get|set|has|remove)\(\s*[^,]+,\s*['"]([^'"]+)['"]/g)) out.add(m[1]);
  for (const m of code.matchAll(/\becs\.query\(([^)]+)\)/g)) {
    for (const c of m[1].matchAll(/['"]([^'"]+)['"]/g)) out.add(c[1]);
  }
  return out;
}

/** ECS component names read or written by a Lua file (`ecs.get/set/first/each`). */
function luaComponentsOf(text: string): Set<string> {
  const out = new Set<string>();
  const code = text.replace(/--\[\[[\s\S]*?\]\]/g, '').replace(/--[^\n]*/g, '');
  for (const m of code.matchAll(/\becs\.(?:get|set)\(\s*[^,]+,\s*['"]([^'"]+)['"]/g)) out.add(m[1]);
  for (const m of code.matchAll(/\becs\.first\(\s*['"]([^'"]+)['"]/g)) out.add(m[1]);
  for (const m of code.matchAll(/\becs\.each\(\s*['"]([^'"]+)['"]/g)) {
    for (const c of m[1].split(',').map((s) => s.trim()).filter(Boolean)) out.add(c);
  }
  return out;
}

/** ECS component names read by a manifest's `ui` panel fields (`field`, `ink`, `paper`). */
function manifestPanelComponentsOf(raw: string): Set<string> {
  const out = new Set<string>();
  const m = JSON.parse(raw) as { ui?: { elements?: Array<Record<string, unknown>> } | Array<{ elements?: Array<Record<string, unknown>> }> };
  const panels = !m.ui ? [] : Array.isArray(m.ui) ? m.ui : [m.ui];
  for (const p of panels) {
    for (const el of p.elements ?? []) {
      for (const prop of ['field', 'ink', 'paper']) {
        const v = el[prop];
        if (typeof v === 'string' && v.includes('.')) out.add(v.split('.')[0]);
      }
    }
  }
  return out;
}

/** Shared components between `npc/` and Lua modules (or their panels) that are not declared in the Contract. */
function undeclaredSharedComponents(
  npcComponents: ReadonlySet<string>,
  moduleComponents: ReadonlyMap<string, ReadonlySet<string>>,
  declared: ReadonlySet<string>,
): string[] {
  const wrong: string[] = [];
  for (const [mod, comps] of [...moduleComponents.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    for (const c of [...comps].sort()) {
      if (npcComponents.has(c) && !declared.has(c)) wrong.push(`${mod} → ${c}`);
    }
  }
  return wrong;
}

/** Reads every seed module's ECS component usage from its Lua file and its manifest `ui` panel fields. */
function seedModuleComponents(): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  const base = path.join(ROOT, 'universe', 'modules');
  for (const e of fs.readdirSync(base, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const dir = path.join(base, e.name);
    const comps = new Set<string>();
    const manifestPath = path.join(dir, 'manifest.json');
    if (fs.existsSync(manifestPath)) {
      for (const c of manifestPanelComponentsOf(fs.readFileSync(manifestPath, 'utf8'))) comps.add(c);
    }
    const luaPath = path.join(dir, 'logic.lua');
    if (fs.existsSync(luaPath)) {
      for (const c of luaComponentsOf(fs.readFileSync(luaPath, 'utf8'))) comps.add(c);
    }
    if (comps.size > 0) out.set(e.name, comps);
  }
  return out;
}

const files = PRODUCT.flatMap((d) => walk(d));
const imports = files.flatMap((f) => importsOf(f, fs.readFileSync(path.join(ROOT, f), 'utf8')));
const inside = (f: string) => f.startsWith(NPC);
const npcComponents = new Set<string>();
for (const f of files.filter(inside)) for (const c of npcComponentsOf(fs.readFileSync(path.join(ROOT, f), 'utf8'))) npcComponents.add(c);
const seedModules = seedModuleComponents();
const declaredComponents = new Map(LUA_COMPONENTS.map((c) => [c.name, c]));
const declaredNames = new Set(declaredComponents.keys());

describe("l'NPC come oggetto coeso: il confine di src/kernel/npc/ (T327, ADR-0166)", () => {
  it('legge davvero gli import (il test non passa a vuoto)', () => {
    expect(files.length).toBeGreaterThan(150);
    expect(files.filter(inside).length).toBeGreaterThanOrEqual(10);
    expect(imports.length).toBeGreaterThan(800);
    expect(imports).toContainEqual({ from: 'src/kernel/kernel.ts', to: `${NPC}index.ts`, typeOnly: false });
    expect(imports.some((i) => i.from === 'src/kernel/graph.ts' && i.to === `${NPC}model.ts`)).toBe(true);
    const kinds = importsOf(`${NPC}x.ts`, "import type { A } from './host';\nimport { type B, type C } from './host';\nimport { D, type E } from './host';\nimport { F } from './nowhere';").map((i) => i.typeOnly);
    expect(kinds).toEqual([true, true, false]);
  });

  it('fuori dal confine si importano solo le due facce: npc/index.ts e npc/model.ts', () => {
    const wrong = imports.filter((i) => !inside(i.from) && inside(i.to) && !FACES.has(i.to)).map((i) => `${i.from} → ${i.to}`);
    expect(wrong).toEqual([]);
  });

  it('dentro il confine niente kernel, viandanti, sessione, rendering, interfaccia, suono, server', () => {
    const wrong = imports.filter((i) => inside(i.from) && NOT_FOR_NPC.some((p) => (p.endsWith('/') ? i.to.startsWith(p) : i.to === p))).map((i) => `${i.from} → ${i.to}`);
    expect(wrong).toEqual([]);
  });

  it('i dati non sanno niente del comportamento né del codice degli agenti', () => {
    const wrong = imports
      .filter((i) => DATA.has(i.from) && ((inside(i.to) && !DATA.has(i.to)) || (i.to.startsWith('src/kernel/agents/') && !i.typeOnly)))
      .map((i) => `${i.from} → ${i.to}`);
    expect(wrong).toEqual([]);
  });

  it('nessun ciclo di import passa da un file di npc/', () => {
    const run = imports.filter((i) => !i.typeOnly);
    expect(cycles(run).filter((g) => g.some(inside))).toEqual([]);
    // The finder finds them: the cycle of before T327 (society ⇄ wanderers) would be one.
    expect(cycles([{ from: `${NPC}society.ts`, to: 'src/kernel/wanderers.ts' }, { from: 'src/kernel/wanderers.ts', to: `${NPC}society.ts` }, { from: 'src/kernel/wanderers.ts', to: 'src/kernel/paths.ts' }])).toEqual([[`${NPC}society.ts`, 'src/kernel/wanderers.ts']]);
  });
});

describe('i componenti ECS condivisi fra src/kernel/npc/ e Lua (T793)', () => {
  it('legge davvero i componenti toccati da npc/ e dai moduli del seme, e fallisce se un modulo ne legge uno non dichiarato', () => {
    for (const c of ['activity', 'goal', 'identity', 'job', 'load', 'mind', 'origin', 'pos', 'work', 'worksite']) {
      expect(npcComponents.has(c), `npc/ tocca ${c}`).toBe(true);
    }
    expect(seedModules.get('sys.work')?.has('job')).toBe(true);
    expect(seedModules.get('sys.work')?.has('work')).toBe(true);
    expect(seedModules.get('sys.work')?.has('worksite')).toBe(true);
    expect(seedModules.get('sys.follow')?.has('mind')).toBe(true);

    // A module reading an undeclared component touched by npc/ (in Lua or via a UI panel) makes the check fail.
    const probe = new Map<string, Set<string>>([
      ['prova.lua', luaComponentsOf('-- ecs.get(id, "glyph")\nlocal i = ecs.get(id, "identity")\necs.each("origin, pos", function() end)\nlocal mine = ecs.get(id, "own_state")')],
      ['prova.panel', manifestPanelComponentsOf(JSON.stringify({ ui: { elements: [{ type: 'text', field: 'identity.name' }, { type: 'text', field: 'own_panel.x' }] } }))],
    ]);
    expect(undeclaredSharedComponents(npcComponents, probe, declaredNames)).toEqual([
      'prova.lua → identity',
      'prova.lua → origin',
      'prova.panel → identity',
    ]);
  });

  it('ogni componente condiviso fra npc/ e i moduli del seme è dichiarato in LUA_COMPONENTS (contract.ts)', () => {
    expect(undeclaredSharedComponents(npcComponents, seedModules, declaredNames)).toEqual([]);
  });

  it('ogni componente condiviso fra npc/ e i moduli del seme ha i campi dichiarati nel Contratto', () => {
    const shared = new Set<string>();
    for (const comps of seedModules.values()) {
      for (const c of comps) if (npcComponents.has(c)) shared.add(c);
    }
    expect(shared.size).toBeGreaterThanOrEqual(8);
    const missingFields = [...shared].sort().filter((c) => !declaredComponents.get(c)?.fields.trim());
    expect(missingFields).toEqual([]);
  });
});
