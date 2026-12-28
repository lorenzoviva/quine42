// The living Contract between the kernel and the universes (T771, ADR-0417; docs/architettura/contratto.md): its registry
// (src/kernel/contract.ts) and the census held to the code, one rule after the other (docs/design/confine-kernel-universo.md § 2.4).
// A row taken from the registry, or a primitive given without its row, its lane or its document, fails here. What somebody decided to
// leave apart is in `DECLARED`, each with its reason: a line may always be taken away, and adding one means writing why.

import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { AGENTS, ROLE_TAILS } from '../src/kernel/agents/council';
import { bundledFiles } from '../src/kernel/bundle';
import { CENSUS, maxOutputTokensFor, taskMayWrite, taskWrites } from '../src/kernel/coefficients';
import { DEFAULT_MAX_OUTPUT_TOKENS, MAX_OUTPUT_TOKENS } from '../src/kernel/ai/models';
import {
  EFFECTS,
  engineerReference,
  GUARDED_COMPONENTS,
  HOOK_ARGS,
  KERNEL_EVENTS,
  LUA_COMPONENTS,
  LUA_EVENTS,
  LUA_FORBIDDEN,
  LUA_GLOBALS,
  LUA_HOOKS,
  LUA_LIMITS,
  LUA_PRIMITIVES,
  LUA_REGISTRY_FIELDS,
  LUA_SECTIONS,
  LUA_TABLES,
  luaApi,
  MANIFEST_FIELDS,
  MJ_TAGS,
  MODEL_AREAS,
  REFERENCE_TITLE,
  WANDERER_COMPONENTS,
  type ManifestField,
  TEXT_SUBJECTS,
  WORLD_TEXTS,
} from '../src/kernel/contract';
import { Kernel } from '../src/kernel/kernel';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { TextCall } from '../src/kernel/ai/models';
import { councilMayWrite, inLane } from '../src/kernel/paths';
import { memoryStore } from '../src/kernel/repo';
import { Sandbox, type Host } from '../src/kernel/sandbox';
import { SEAT_AREAS } from '../src/kernel/seats';
import { EFFECT_TYPES, type FileMap } from '../src/kernel/types';
import { apiErrors, LUA_API } from '../src/kernel/validator';
import { agentCommits, attributedWrites, contentCommits, effectTypesIn, hooksCalled, kernelSays, kernelSources, luaCode, luaEventsHeard, luaHooks, luaUses, parserTags, preludeEnvironment, read, ROOT, seedLua, tasksAsked, walk } from '../tools/contratto/codice';
import { kernelWordLists, wordLists } from '../tools/contratto/parole';
import { CONTRACT_DOC, renderContract } from '../tools/contratto/tabelle';
import { fakeHost } from './helpers';
import { DT } from './world';

/** What the rules below would call a mismatch and somebody decided: each with its reason. */
const DECLARED = {
  /** Tasks of the census the local models do not answer. */
  withoutLocalAnswer: {
    'review.fourthwall': 'offline the kernel withdraws by itself what its own filter of words finds, and does not ask (`reviewFourthWall`)',
  } as Record<string, string>,
  /**
   * What `commitContent` is called with that is no task of the census: the name the cards of that content are signed with, which says who
   * pays for them (`payerOf`). The writes themselves are of the task that was asked.
   */
  commitLabels: {
    'items.citati': 'the items somebody mentioned: the wanderer who spoke pays, not the world as for every `content.*` (the task asked is `content.define`)',
    'npc.birth': 'a birth, the effect `birth` of an action the Narrator judged: no call of its own',
  } as Record<string, string>,
  /**
   * The commits made as the Council without `commitContent`, by the function they are in: no cards are stamped there. What they write
   * that is the answer of a task is said at the write (`by`); the commit itself stays under `councilMayWrite` alone.
   */
  agentCommits: {
    nameIsland: 'the name of an island from a plan of before the composed places: no task of the census asks it any more',
    ensureAtlas: 'the atlas the kernel draws by itself for a universe that has none',
    setCover: 'the cover of a terrain (`terrain.cover`, said at the write): the terrain is no card',
    repairTerrains: 'the repair of the terrains of a universe of before, only in the deferred regeneration',
    keepLook: 'a text of «Esamina» or «Leggi» kept (`text.examine`, `text.read`, said at the write): a look is no card',
    recordRule: 'a judgement kept as a rule: its card is signed when the rule is made (`recordRule`), the write says its task',
    addDirective: 'a directive of the master: their own words, no task wrote them',
    requestResculpt: 'the wish of a visitor that a model be sculpted again: a mark on the manifest, no content',
    addModel: 'the form an action leaves (`model.action`, said at the write): no card, the model has its own',
    addWorldPart: 'a model that includes a part the world already has: nothing new to sign',
    writeAtlasFile: 'the atlas the master draws by hand in the studio',
    learnAction: 'an action learnt from a judgement (`action.judge`, said at the write): the rule of the judgement is the card',
    applyReshape: 'the physics of a terrain reshaped (`physics.reshape`, said at the write): the terrain is no card',
    applyAutomata: 'an automaton of the world declared: `universe.json` by the master\'s command, no file of the Council',
    commit: 'the commit the people\'s modules ask of the kernel for what is no content (an event of the calendar without a tale, a repair of the registry)',
    repairGenerated: 'a repair of generated code (`forge.fix`, said at the write): the module keeps the card it was born with',
    rewriteLogic: 'the code of a module that is there asked again (`forge.code`, said at the write), only in the deferred regeneration: the module keeps the card it was born with',
    reviewFourthWall: 'what breaks the fourth wall is withdrawn: files taken away, nothing signed',
  } as Record<string, string>,
  /** Fields of a manifest no function checks beyond their type. */
  uncheckedFields: 'the fields with an empty `checks` in the registry: read as they are, never trusted for more than their type',
};

/**
 * The words of a world in the kernel (rule 10, the author's answer 8 A of T768): how many regular expressions of each file list them. A
 * ratchet: no file gains one (a new thing is recognised by a declared field), and whoever moves some to the data lowers its line.
 *
 * Raised once from 62 in 20 files to 177 in 33 files (67 in `ai/mock.ts`) when `wordLists` switched from the lexical scanner to the
 * TypeScript syntax tree (`RegularExpressionLiteral`): the scanner lost track after template literals with `${…}` and hid the expressions
 * written after them (ADR-0443).
 */
const WORLD_WORDS: Record<string, number> = {
  'agents/forge.ts': 4,
  'agents/genesis.ts': 1,
  'agents/sculptor.ts': 2,
  'ai/anthropic.ts': 2,
  'ai/mock.ts': 67,
  'ai/subscription.ts': 1,
  'align.ts': 6,
  'atlas.ts': 2,
  'cards.ts': 1,
  'cellar.ts': 11,
  'coherence.ts': 1,
  'complex.ts': 4,
  'complexprops.ts': 1,
  'cover.ts': 5,
  'distributions.ts': 4,
  'fitted.ts': 1,
  'grain.ts': 3,
  'graph.ts': 1,
  'inset.ts': 3,
  'interior.ts': 1,
  'kernel.ts': 2,
  'modeldirector.ts': 2,
  'npc/jobs.ts': 1,
  'promises.ts': 10,
  'regenerate.ts': 1,
  'screens.ts': 1,
  'stamps.ts': 5,
  'stations.ts': 9,
  'streets.ts': 1,
  'validator.ts': 1,
  'vehicleclaim.ts': 4,
  'wearing.ts': 3,
  'windborne.ts': 16,
};

const ENGINEER = LUA_PRIMITIVES.filter((p) => p.for === 'engineer');
const censusTasks = new Set(CENSUS.map((c) => c.compito));
const PROOFS = walk('tests/contratto', (n) => n === 'logic.lua');
const proofId = (file: string): string => file.split('/')[2];

/** A world with the modules of proof beside the seed, its first place planned. */
async function bootWithProofs(): Promise<Kernel> {
  const files: FileMap = { ...bundledFiles };
  for (const f of PROOFS) {
    // A proof that must be something else than a system (an item, whose things it writes the data of) brings its own manifest.
    const own = f.replace(/logic.lua$/, 'manifest.json');
    files[`modules/${proofId(f)}/manifest.json`] = fs.existsSync(path.join(ROOT, own)) ? read(own) : JSON.stringify({ id: proofId(f), name: 'Prova del Contratto', kind: 'system', logic: 'logic.lua', order: 99 });
    files[`modules/${proofId(f)}/logic.lua`] = read(f);
  }
  const k = await Kernel.boot({ files, store: memoryStore(), ai: new MockAiModels() });
  for (let i = 0; i < 200 && k.chunks.get('0,0')?.stage !== 'planned'; i++) {
    k.tick(DT);
    await new Promise((r) => setTimeout(r, 15));
  }
  k.tick(DT);
  return k;
}

describe('il Contratto fra il kernel e gli universi', () => {
  describe('1 · la sandbox dà le funzioni del registro e nessun’altra, il validatore ammette le stesse', () => {
    let seen: Record<string, string[]> = {};
    let globals: Record<string, boolean> = {};

    beforeAll(async () => {
      const sandbox = await Sandbox.create(fakeHost().host as Host);
      const names = [...LUA_GLOBALS.map((g) => g.name), ...LUA_FORBIDDEN, '_G', 'setmetatable', 'rawset', 'rawget', 'collectgarbage', 'coroutine'];
      const src = `local M = {}
function M.tables()
  local out = {}
  for _, name in ipairs({ ${LUA_TABLES.map((t) => `"${t}"`).join(', ')} }) do
    local t = _ENV[name]
    local fns = {}
    if type(t) == "table" then for k, v in pairs(t) do if type(v) == "function" then fns[#fns + 1] = k end end end
    table.sort(fns)
    out[name] = table.concat(fns, ",")
  end
  return out
end
function M.globals()
  local out = {}
  for _, name in ipairs({ ${names.map((n) => `"${n}"`).join(', ')} }) do out[name] = _ENV[name] ~= nil end
  return out
end
return M`;
      expect(sandbox.loadModule('contract.probe', src)).toBeNull();
      const tables = sandbox.run('contract.probe', 'tables') as Record<string, string>;
      seen = Object.fromEntries(LUA_TABLES.map((t) => [t, String(tables[t] ?? '').split(',').filter(Boolean)]));
      globals = sandbox.run('contract.probe', 'globals') as Record<string, boolean>;
      sandbox.close();
    });

    it('ogni tabella ha esattamente le funzioni del registro', () => {
      const registry = luaApi();
      for (const t of LUA_TABLES) expect(seen[t], t).toEqual([...registry[t]].sort());
      expect(new Set(LUA_PRIMITIVES.map((p) => p.name)).size, 'una riga per funzione').toBe(LUA_PRIMITIVES.length);
    });

    it('il validatore ammette quelle e rifiuta il resto', () => {
      expect(LUA_API).toEqual(luaApi());
      for (const p of LUA_PRIMITIVES) expect(apiErrors(`local v = ${p.name}()`), p.name).toEqual([]);
      for (const t of LUA_TABLES) expect(apiErrors(`${t}.a_function_nobody_wrote()`), t).toHaveLength(1);
      for (const n of LUA_FORBIDDEN) expect(apiErrors(n === 'os' || n === 'io' || n === 'debug' || n === 'package' ? `${n}.x()` : `${n}("x")`), n).toHaveLength(1);
    });

    it('ciò che un modulo vede accanto alle tabelle è ciò che il registro dice, e niente di proibito', () => {
      const env = preludeEnvironment();
      const said = [...LUA_GLOBALS.map((g) => g.name), ...LUA_TABLES].sort();
      expect([...env.base, ...env.bindings].sort()).toEqual(said);
      for (const g of LUA_GLOBALS) expect(globals[g.name], g.name).toBe(true);
      for (const n of [...LUA_FORBIDDEN, '_G', 'setmetatable', 'rawset', 'rawget', 'collectgarbage', 'coroutine']) expect(globals[n], n).toBe(false);
    });

    it('ogni funzione dice da quale contratto esiste, per chi è e in quale sezione si insegna', () => {
      const sections = new Set<string>(LUA_SECTIONS.map((s) => s.id));
      for (const p of LUA_PRIMITIVES) {
        expect(p.since, p.name).toMatch(/^\d+\.\d+$/);
        expect(sections.has(p.section), p.name).toBe(true);
        expect(LUA_TABLES as readonly string[]).toContain(p.name.split('.')[0]);
      }
    });
  });

  describe('2 · ogni primitiva per l’Ingegnere è nel riferimento generato, che non nomina niente che non esiste', () => {
    const reference = engineerReference();
    // Every table of the API, `council` too (T786): what a text names with one of them is a function of the registry.
    const mentions = (text: string): string[] => [...new Set([...text.matchAll(new RegExp(`(?<![\\w.])(${LUA_TABLES.join('|')})\\.([a-z_][a-z0-9_]*)`, 'g'))].map((m) => `${m[1]}.${m[2]}`))];

    it('le insegna tutte, con gli argomenti, e nessuna di quelle riservate', () => {
      expect(reference.startsWith(REFERENCE_TITLE)).toBe(true);
      for (const p of ENGINEER) expect(reference, p.name).toContain(`\`${p.name}(${p.args})\``);
      for (const p of LUA_PRIMITIVES.filter((x) => x.for !== 'engineer')) expect(reference, p.name).not.toContain(p.name);
      for (const m of mentions(reference)) expect(ENGINEER.some((p) => p.name === m), `il riferimento nomina ${m}`).toBe(true);
    });

    it('il prompt del seme è prosa: ciò che nomina esiste, e l’elenco non è più suo', () => {
      const prose = bundledFiles['prompts/agents/engineer.md'];
      for (const m of mentions(prose)) expect(ENGINEER.some((p) => p.name === m), `engineer.md nomina ${m}`).toBe(true);
      for (const h of [...prose.matchAll(/\bM\.([a-z_]+)\b/g)].map((m) => m[1])) expect(LUA_HOOKS.some((x) => x.name === h && x.for === 'engineer'), `engineer.md nomina M.${h}`).toBe(true);
      expect(prose).not.toContain('## Available API');
      expect(prose.length).toBeLessThan(reference.length);
    });

    it('il kernel lo mette in coda al ruolo dell’Ingegnere, e a nessun altro', () => {
      expect(ROLE_TAILS.engineer).toBe(reference);
      expect(Object.keys(ROLE_TAILS)).toEqual(['engineer']);
    });

    it('è giusto anche nell’universo che ha riscritto il suo engineer.md, e sta nella parte che la cache serve', async () => {
      /** The local models, keeping what each agent was told. */
      class Told extends MockAiModels {
        calls: TextCall[] = [];
        async text(call: TextCall): Promise<string> {
          this.calls.push(call);
          return super.text(call);
        }
      }
      // A prompt of the universe's own, with a list of its own that names what does not exist: the kernel's follows it all the same.
      const own = '# Il mio Ingegnere\n\nScrivi poco, e commenta ogni funzione.\n\n## Available API\n- `world.teleport(x, y)` porta ovunque\n';
      const ai = new Told();
      const k = await Kernel.boot({ files: { ...bundledFiles, 'prompts/agents/engineer.md': own }, store: memoryStore(), ai });
      expect((await k.forgeModule('un secchio di latta', 'agente', 'object')).ok).toBe(true);
      const engineer = ai.calls.filter((c) => c.agent === 'engineer');
      expect(engineer.length).toBeGreaterThan(0);
      for (const c of engineer) {
        expect(c.system.startsWith(`${own.trimEnd()}\n\n${REFERENCE_TITLE}`), c.task).toBe(true);
        expect(c.system, c.task).toContain(reference);
        expect(c.system.split(REFERENCE_TITLE).length, c.task).toBe(2);
        // The role and what follows it are the stable head of the call: where the first stable part ends is after the reference.
        if (c.cacheBreaks?.length) expect(c.cacheBreaks[0], c.task).toBeGreaterThanOrEqual(c.system.indexOf(reference) + reference.length);
      }
      // The same text at every call, whatever the task and the world say after it.
      expect(new Set(engineer.map((c) => c.system.slice(0, own.trimEnd().length + 2 + reference.length))).size).toBe(1);
      for (const c of ai.calls.filter((x) => x.agent !== 'engineer')) expect(c.system, `${c.agent}: ${c.task}`).not.toContain(REFERENCE_TITLE);
      // What the universe's own list taught wrongly the validator still refuses: the reference is what holds.
      expect(apiErrors('world.teleport(1, 2)')).toHaveLength(1);
    }, 120_000);
  });

  describe('3 · ogni hook che il kernel chiama è nel registro, e ogni hook del registro è chiamato', () => {
    const called = hooksCalled();

    it('gli stessi nomi dalle due parti', () => {
      expect([...new Set(called.map((h) => h.hook))].sort()).toEqual(LUA_HOOKS.map((h) => h.name).sort());
    });

    it(`nessuna chiamata passa più di ${HOOK_ARGS} argomenti, e quanti il registro ne dice`, () => {
      for (const h of called) {
        if (h.args === undefined) continue;
        expect(h.args, `${h.hook} a ${h.at}`).toBeLessThanOrEqual(HOOK_ARGS);
        const row = LUA_HOOKS.find((x) => x.name === h.hook)!;
        expect(h.args, `${h.hook} a ${h.at}`).toBe(row.args.split(',').filter((a) => a.trim()).length);
      }
    });

    it(`a un modulo arrivano tutti e ${HOOK_ARGS}`, async () => {
      const sandbox = await Sandbox.create(fakeHost().host as Host);
      expect(sandbox.loadModule('contract.five', 'local M = {}\nfunction M.five(a, b, c, d, e) return a + b + c + d + e end\nreturn M')).toBeNull();
      expect(sandbox.run('contract.five', 'five', 1, 2, 3, 4, 5)).toBe(15);
      sandbox.close();
    });

    it('il riferimento elenca quelli per l’Ingegnere; gli altri li ha il seme', () => {
      const reference = engineerReference();
      const taught = [...reference.matchAll(/`M\.([a-z_]+)\(/g)].map((m) => m[1]).sort();
      expect(taught).toEqual(LUA_HOOKS.filter((h) => h.for === 'engineer').map((h) => h.name).sort());
      const seed = new Set(walk('universe/modules', (n) => n === 'logic.lua').flatMap((f) => luaHooks(read(f))));
      for (const h of LUA_HOOKS.filter((x) => x.for !== 'engineer')) expect(seed.has(h.name), `${h.name} (${h.of})`).toBe(true);
    });

    it('gli eventi: ciò che il kernel ascolta dai moduli, e ciò che dice ai moduli è l’elenco chiuso del registro', () => {
      expect(luaEventsHeard()).toEqual(LUA_EVENTS.filter((e) => e.from === 'module').map((e) => e.name).sort());
      // Every event of the registry is said somewhere (`happened`, `did`), and the kernel says no event the registry does not have.
      const says = kernelSays();
      expect(says.open, 'un evento il cui nome non si legge dal codice').toEqual([]);
      expect(says.names).toEqual([...KERNEL_EVENTS].sort());
      expect(new Set(LUA_EVENTS.map((e) => `${e.from} ${e.name}`)).size, 'una riga per evento e per chi lo dice').toBe(LUA_EVENTS.length);
      for (const e of LUA_EVENTS) {
        expect(e.since, e.name).toMatch(/^\d+\.\d+$/);
        // What an event of the kernel says is in its row: every one says when.
        if (e.from === 'kernel') expect(e.data, e.name).toContain('time=');
      }
    });

    it('gli eventi: il riferimento li insegna tutti all’Ingegnere, coi tetti del registro', () => {
      const reference = engineerReference();
      for (const e of LUA_EVENTS.filter((x) => x.from === 'kernel')) expect(reference, e.name).toContain(`\`"${e.name}"\` \`${e.data}\``);
      expect(reference).toContain(`at most ${LUA_LIMITS.events.subscriptions.value}`);
      expect(reference).toContain(`at most ${LUA_LIMITS.events.emits.value} events a tick`);
      expect(reference).toContain(`${LUA_LIMITS.events.dataSize.value} characters`);
      // The ceilings are numbers the kernel keeps: each a positive integer with what it bounds.
      for (const [group, rows] of Object.entries(LUA_LIMITS))
        for (const [name, l] of Object.entries(rows)) {
          expect(Number.isInteger(l.value) && l.value > 0, `${group}.${name}`).toBe(true);
          expect(l.doc.length, `${group}.${name}`).toBeGreaterThan(10);
        }
    });

    it('i registri letti da Lua: il riferimento ne insegna ogni campo, col suo significato', () => {
      const reference = engineerReference();
      for (const [registry, fields] of Object.entries(LUA_REGISTRY_FIELDS)) {
        expect(reference, registry).toContain(`{${Object.keys(fields).map((f) => `${f}=`).join(', ')}}`);
        for (const [f, doc] of Object.entries(fields)) expect(reference, `${registry}.${f}`).toContain('`' + f + '` ' + doc);
      }
    });

    it('i componenti che il pavimento tiene sono quelli del registro', () => {
      expect([...GUARDED_COMPONENTS].sort()).toEqual(['carpet', 'carrier', 'chunk', 'container', 'fitted', 'module', 'pos', 'posture', 'vehicle', 'wreck']);
      expect([...WANDERER_COMPONENTS].sort()).toEqual(['hand', 'inventory', 'needs', 'player', 'slots']);
      expect(new Set(LUA_COMPONENTS.map((c) => c.name)).size).toBe(LUA_COMPONENTS.length);
    });
  });

  describe('4 · ogni tipo di effetto è validato e applicato da qualcuno', () => {
    it('una riga per tipo, validato dal kernel, applicato da chi la riga dice', async () => {
      expect(Object.keys(EFFECTS).sort()).toEqual([...EFFECT_TYPES].sort());
      const validated = effectTypesIn('src/kernel/validator.ts', 'validateEffects');
      const kernel = effectTypesIn('src/kernel/kernel.ts', 'applyEffects');
      const sandbox = await Sandbox.create(fakeHost().host as Host);
      expect(sandbox.loadModule('core.effects', bundledFiles['modules/core.effects/logic.lua'])).toBeNull();
      for (const t of EFFECT_TYPES) {
        expect(validated.has(t), `${t} validato`).toBe(true);
        const lua = sandbox.run('core.effects', 'handles', t) === true;
        if (EFFECTS[t].by === 'kernel') {
          expect(kernel.has(t), `${t} applicato dal kernel`).toBe(true);
          expect(lua, `${t} non è di core.effects`).toBe(false);
        } else expect(lua, `${t} applicato da core.effects`).toBe(true);
      }
      sandbox.close();
    });
  });

  describe('5 · ogni campo di un manifest ha la sua riga, e chi lo scrive è un compito, l’autore o il kernel', () => {
    const fields = Object.entries(MANIFEST_FIELDS) as Array<[string, ManifestField]>;
    const seedManifests = walk('universe/modules', (n) => n === 'manifest.json').map((f) => JSON.parse(read(f)) as Record<string, unknown>);

    it('ogni campo che un modulo del seme usa è nel registro', () => {
      const known = new Set(fields.map(([name]) => name));
      for (const m of seedManifests) for (const k of Object.keys(m)) expect(known.has(k), `${String(m.id)}: ${k}`).toBe(true);
    });

    it('chi scrive è un compito del censimento, «kernel» o «author»', () => {
      for (const [name, f] of fields) {
        expect(f.writes.length, name).toBeGreaterThan(0);
        for (const w of f.writes) expect(w === 'kernel' || w === 'author' || censusTasks.has(w), `${name}: ${w}`).toBe(true);
      }
    });

    it('un campo che il seme usa e nessun compito scrive dice perché', () => {
      for (const [name, f] of fields) {
        const byTask = f.writes.some((w) => censusTasks.has(w));
        const byKernel = f.writes.includes('kernel');
        const used = seedManifests.some((m) => Object.hasOwn(m, name));
        if (!byTask && !byKernel && used) expect(f.why, `${name}: il Concilio non lo scrive`).toBeTruthy();
        if (byTask) expect(f.why, `${name}: ha un compito e un perché`).toBeUndefined();
      }
    });

    it('chi lo controlla esiste nel kernel', () => {
      const src = kernelSources();
      const declared = new Set<string>();
      for (const sf of src.files.values()) for (const m of sf.text.matchAll(/(?:function\*? |^\s{2}(?:private |static |async )*)([A-Za-z]\w*)\s*(?:<[^>]*>)?\(/gm)) declared.add(m[1]);
      for (const [name, f] of fields) for (const c of f.checks ? f.checks.split(', ') : []) expect(declared.has(c), `${name}: ${c}`).toBe(true);
      expect(DECLARED.uncheckedFields).toBeTruthy();
    });
  });

  describe('5b · i testi del mondo: a schermo ci va solo ciò che si vede, e chi lo scrive è un compito', () => {
    it('ogni soggetto ha un campo per ciò che si vede, scritto da compiti che possono scrivere quel file', () => {
      for (const [name, s] of Object.entries(TEXT_SUBJECTS)) {
        expect(s.fields.glance, name).toBeTruthy();
        const tasks = s.writes.filter((w) => w !== 'author');
        expect(tasks.length, name).toBeGreaterThan(0);
        // A module has a name of its own in place of the star.
        const file = s.file.replace('*', 'prova');
        for (const t of tasks) {
          expect(censusTasks.has(t), `${name}: ${t}`).toBe(true);
          expect(taskMayWrite(t, file), `${t} non scrive ${file}`).toBe(true);
        }
      }
    });

    it('di ciò che è, si mostra solo quello: l’aspetto e la descrizione hanno un altro lettore', () => {
      expect(Object.entries(WORLD_TEXTS).filter(([, t]) => t.shown === 'never').map(([k]) => k)).toEqual(['look', 'description']);
    });
  });

  describe('6 · ogni tag di MarkovJunior è insegnato da un prompt o è riservato', () => {
    it('i tag del parser sono quelli del registro', () => {
      expect([...parserTags()].sort()).toEqual(Object.keys(MJ_TAGS).sort());
    });

    it('ogni prompt nominato lo insegna davvero; chi non ne ha dice perché', () => {
      for (const [tag, t] of Object.entries(MJ_TAGS)) {
        if (!t.taught.length) {
          expect(t.reserved, `<${tag}>`).toBeTruthy();
          continue;
        }
        expect(t.reserved, `<${tag}>`).toBeUndefined();
        for (const p of t.taught) {
          const text = bundledFiles[`prompts/agents/${p}`];
          expect(text, `prompts/agents/${p}`).toBeDefined();
          expect(new RegExp(`<${tag}[\\s>/]`).test(text), `<${tag}> in ${p}`).toBe(true);
        }
      }
    });

    it('ogni area che il kernel legge di un modello è nel registro, e la insegnano i prompt che dice (T832)', () => {
      for (const area of Object.keys(SEAT_AREAS)) expect(MODEL_AREAS[area], area).toBeDefined();
      for (const [area, a] of Object.entries(MODEL_AREAS)) {
        expect(a.taught.length, area).toBeGreaterThan(0);
        for (const p of a.taught) expect(bundledFiles[`prompts/agents/${p}`], `${area} in ${p}`).toContain(`area="${area}"`);
      }
    });
  });

  describe('7 · ogni compito chiesto dal codice è nel censimento, col suo agente, la sua forma e i suoi percorsi', () => {
    const asked = tasksAsked(Object.keys(AGENTS));
    const writes = attributedWrites();

    it('ogni compito chiesto è nel censimento, e ogni compito del censimento è chiesto', () => {
      const names = new Set(asked.map((a) => a.task));
      for (const t of names) expect(censusTasks.has(t), `${t} (${asked.find((a) => a.task === t)?.at})`).toBe(true);
      for (const c of CENSUS) expect(names.has(c.compito), c.compito).toBe(true);
      expect(new Set(CENSUS.map((c) => c.compito)).size).toBe(CENSUS.length);
    });

    it('l’agente e la forma sono quelli che il codice usa', () => {
      const SHAPE_OF = { ask: 'json', askPlain: 'json', write: 'text', decide: 'choice' } as const;
      for (const a of asked) {
        const row = CENSUS.find((c) => c.compito === a.task)!;
        if (a.agent) expect(a.agent, `${a.task} a ${a.at}`).toBe(row.agente);
        // A task that also works by turns (`loop`, T788) is asked with a schema, in one call or a turn at a time.
        expect(SHAPE_OF[a.by], `${a.task} a ${a.at}`).toBe(row.shape === 'loop' ? 'json' : row.shape);
      }
      for (const c of CENSUS) expect(c.shape === 'choice', c.compito).toBe(c.via === 'decide');
      for (const c of CENSUS) {
        if (c.via === 'decide') expect(c.maxOutputTokens, c.compito).toBeUndefined();
        else {
          expect(Number.isInteger(c.maxOutputTokens) && c.maxOutputTokens! > 0 && c.maxOutputTokens! <= MAX_OUTPUT_TOKENS, c.compito).toBe(true);
          expect(maxOutputTokensFor(c.compito), c.compito).toBe(c.maxOutputTokens);
        }
      }
      expect(maxOutputTokensFor(undefined)).toBe(DEFAULT_MAX_OUTPUT_TOKENS);
      expect(maxOutputTokensFor('unknown.task')).toBe(DEFAULT_MAX_OUTPUT_TOKENS);
    });

    it('i tetti ai token di risposta tengono almeno il doppio delle misure vere di T743 (ADR-0437 / T811)', () => {
      const fixture = JSON.parse(read('tests/fixtures/tetti-risposta-misure.json')) as {
        tiers: number[];
        reasoningFloor: number;
        measured: Record<string, { answers: number; maxTokens: number }>;
        analogies: Record<string, string>;
      };
      expect(MAX_OUTPUT_TOKENS).toBe(64_000);
      for (const c of CENSUS) {
        if (c.via === 'decide') continue;
        expect(fixture.tiers, `${c.compito}: fascia non ammessa (${c.maxOutputTokens})`).toContain(c.maxOutputTokens);
        expect(c.maxOutputTokens!, `${c.compito}: sotto la soglia del ragionamento`).toBeGreaterThanOrEqual(fixture.reasoningFloor);
      }
      for (const [task, { maxTokens }] of Object.entries(fixture.measured)) {
        expect(censusTasks.has(task), task).toBe(true);
        const cap = maxOutputTokensFor(task);
        const floor = Math.min(MAX_OUTPUT_TOKENS, maxTokens * 2);
        const tier = fixture.tiers.find((t) => t >= floor) ?? MAX_OUTPUT_TOKENS;
        expect(cap, `${task}: tetto ${cap} sotto il doppio della misura (${maxTokens} × 2 = ${maxTokens * 2}, fascia ${tier})`).toBeGreaterThanOrEqual(tier);
        if (maxTokens <= MAX_OUTPUT_TOKENS) expect(cap, `${task}: la risposta misurata (${maxTokens}) supera il tetto (${cap})`).toBeGreaterThan(maxTokens);
      }
      for (const [task, peer] of Object.entries(fixture.analogies)) {
        expect(censusTasks.has(task), task).toBe(true);
        expect(maxOutputTokensFor(task), `${task} >= ${peer}`).toBeGreaterThanOrEqual(maxOutputTokensFor(peer));
      }
    });

    it('ha la risposta dei modelli locali, o il motivo', () => {
      const mock = walk('src/kernel/ai', (n) => n.startsWith('mock')).map(read).join('\n');
      const without = CENSUS.filter((c) => c.via !== 'decide' && !mock.includes(`'${c.compito}'`)).map((c) => c.compito);
      expect(without.sort()).toEqual(Object.keys(DECLARED.withoutLocalAnswer).sort());
    });

    it('ogni percorso sta dentro ciò che il Concilio può cambiare', () => {
      for (const c of CENSUS) {
        for (const lane of c.writes) {
          const sample = lane.replace(/\*\*/g, 'x.json').replace(/\*/g, 'x');
          expect(councilMayWrite(sample), `${c.compito}: ${lane}`).toBe(true);
          expect(inLane(lane, sample), `${c.compito}: ${lane}`).toBe(true);
          expect(taskMayWrite(c.compito, sample), `${c.compito}: ${lane}`).toBe(true);
        }
        expect(taskMayWrite(c.compito, 'universe.json'), c.compito).toBe(false);
        expect(taskMayWrite(c.compito, 'seed.json'), c.compito).toBe(false);
        expect(taskMayWrite(c.compito, 'prompts/agents/engineer.md'), c.compito).toBe(false);
      }
      expect(taskWrites('a.task.nobody.wrote')).toBeUndefined();
      expect(taskMayWrite('a.task.nobody.wrote', 'world/bible.json')).toBe(false);
    });

    it('ogni compito che scrive ha una scrittura che lo dice, e ogni scrittura è di compiti che possono', () => {
      const attributed = new Set(writes.flatMap((w) => w.tasks));
      for (const w of writes) {
        expect(w.open, `${w.at}: chi scrive non si legge dal codice`).toBe(false);
        expect(w.tasks.length, w.at).toBeGreaterThan(0);
        for (const t of w.tasks) {
          expect(censusTasks.has(t), `${w.at}: ${t}`).toBe(true);
          if (w.path) expect(taskMayWrite(t, w.path), `${w.at}: ${t} → ${w.path}`).toBe(true);
        }
      }
      const withWrites = CENSUS.filter((c) => c.writes.length).map((c) => c.compito);
      expect([...attributed].sort()).toEqual(withWrites.sort());
    });

    it('i commit di contenuto sono di un compito del censimento, o di un nome dichiarato', () => {
      for (const c of contentCommits()) {
        for (const t of c.tasks) expect(censusTasks.has(t) || t in DECLARED.commitLabels, `${c.within} (${c.at}): ${t}`).toBe(true);
      }
      const labels = new Set(contentCommits().flatMap((c) => c.tasks).filter((t) => !censusTasks.has(t)));
      expect([...labels].sort()).toEqual(Object.keys(DECLARED.commitLabels).sort());
    });

    it('i commit del Concilio senza compito sono quelli dichiarati, e non crescono', () => {
      expect([...new Set(agentCommits().map((c) => c.within))].sort()).toEqual(Object.keys(DECLARED.agentCommits).sort());
    });
  });

  describe('8 · il documento è aggiornato', () => {
    it(`${CONTRACT_DOC} è ciò che \`npm run contratto\` scriverebbe`, () => {
      const doc = fs.readFileSync(path.join(ROOT, CONTRACT_DOC), 'utf8').replace(/\r\n/g, '\n');
      expect(renderContract(doc) === doc, `lancia \`npm run contratto\``).toBe(true);
    });
  });

  describe('9 · il collaudo: ogni primitiva per l’Ingegnere è usata dal seme o da un modulo di prova', () => {
    const seed = [...seedLua().values()];
    const proofs = PROOFS.map((f) => luaCode(read(f)));
    const unused = ENGINEER.filter((p) => !seed.some((code) => luaUses(code, p.name)));

    it('ciò che il seme non chiama lo chiama una prova', () => {
      for (const p of unused) expect(proofs.some((code) => luaUses(code, p.name)), `${p.name}: né il seme né una prova di tests/contratto/`).toBe(true);
    });

    it('le prove usano solo l’API, e girano su un mondo vero senza un guasto', async () => {
      for (const f of PROOFS) expect(apiErrors(read(f)), f).toEqual([]);
      const k = await bootWithProofs();
      const answers: Record<string, unknown> = {};
      for (const f of PROOFS) {
        const r = k.runModule(proofId(f), 'probe');
        expect(r.failed, `${proofId(f)}: ${k.faults.list().map((x) => `${x.key}: ${x.message}`).join('; ')}`).toBe(false);
        Object.assign(answers, r.value as Record<string, unknown>);
      }
      for (const p of unused) expect(answers[p.name], `${p.name} sul mondo vero`).toBe(true);
      // A proof proves only what the seed leaves out: a function the seed calls is tried by the game itself.
      expect(Object.keys(answers).sort()).toEqual(unused.map((p) => p.name).sort());
      expect(k.faults.list().filter((x) => x.key.startsWith('module:prova.'))).toEqual([]);
    }, 240_000);
  });

  describe('10 · le parole di un mondo nel kernel non crescono', () => {
    it('nessun file ne guadagna una; chi ne toglie abbassa la sua riga', () => {
      const now: Record<string, number> = {};
      for (const l of kernelWordLists()) now[l.file] = (now[l.file] ?? 0) + 1;
      expect(now, 'una cosa nuova si riconosce da un campo dichiarato (`role`, `tags`, `spot`), non dal nome; chi ne ha tolte abbassa la riga in WORLD_WORDS').toEqual(WORLD_WORDS);
      expect(Object.values(WORLD_WORDS).reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(177);
    });

    it('legge dall’albero sintattico prima, dentro e oltre un testo a modello, ignorando divisioni ed espressioni con due rami', () => {
      const sample = [
        'const prima = /albero|pietra|fiume/i;',
        'const div = a / b / c;',
        'const divParole = x / albero | pietra | fiume / y;',
        'const corta = /casa|torre/;',
        'const msg = `qui ${/sedia|tavolo|panca/.test(x)} e ${n / 2}`;',
        'const oltre = /barca|nave|vela/u;',
      ].join('\n');
      expect(wordLists(sample, 'finto.ts')).toEqual([
        { file: 'finto.ts', line: 1, words: 3, src: '/albero|pietra|fiume/i' },
        { file: 'finto.ts', line: 5, words: 3, src: '/sedia|tavolo|panca/' },
        { file: 'finto.ts', line: 6, words: 3, src: '/barca|nave|vela/u' },
      ]);
    });
  });
});
