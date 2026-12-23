// T768 (docs/design/confine-kernel-universo.md § 4): the prototype of the living Contract between the kernel and the universes. Read only.
//
// The Contract has four faces, and each is said today in more than one place by hand. This script reads every place from the code as it is
// and puts them side by side, as the matrix `primitive or schema ↔ who can use it ↔ who teaches it and who checks it`, then lists where
// they disagree (the «scollamenti»):
//
//   1. the Lua API (what the sandbox really gives, asked of a VM), the validator's list, the Host, the Engineer's prompt, the core;
//      the hooks the kernel calls; the effects and who applies them;
//   2. the fields of a manifest (types.ts), who checks them (validator.ts), who writes them (the agents, their prompts);
//   3. the tags of the MarkovJunior of the game (src/mj/model.ts) and the prompts that teach them;
//   4. the tasks of the Council (CENSUS): who asks them in the code, whether the local models answer, the prompt of their agent.
//
// What the seed itself uses of the API (its dogfooding), and, given universes, what the Engineer really wrote in them.
//
//   npx vite-node lab/scripts/contratto-matrice.ts                         # the mismatches and the numbers
//   npx vite-node lab/scripts/contratto-matrice.ts -- --matrice            # the whole matrix too, in Markdown
//   npx vite-node lab/scripts/contratto-matrice.ts -- --universi <cartella> # and what the modules of those universes call
//   npx vite-node lab/scripts/contratto-matrice.ts -- --json               # everything, for a test or a page
//
// A prototype: it reads names, never meanings. What it cannot read from the code (the files a task writes, the loop of a task) the study
// proposes to declare in the census, where a test can hold it.

import fs from 'node:fs';
import path from 'node:path';
import { CENSUS } from '../../src/kernel/coefficients';
import { Sandbox, type Host } from '../../src/kernel/sandbox';
import { LUA_API } from '../../src/kernel/validator';
import { fakeHost } from '../../tests/helpers';

const ROOT = path.resolve(__dirname, '..', '..');
const argv = process.argv.slice(2).filter((a) => a !== '--');
const flag = (n: string) => argv.includes(`--${n}`);
const opt = (n: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1] : undefined);

const read = (rel: string): string => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
const exists = (rel: string): boolean => fs.existsSync(path.join(ROOT, rel));
function walk(rel: string, keep: (name: string) => boolean): string[] {
  const out: string[] = [];
  const dir = path.join(ROOT, rel);
  if (!fs.existsSync(dir)) return out;
  for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = `${rel}/${d.name}`;
    if (d.isDirectory()) out.push(...walk(p, keep));
    else if (keep(d.name)) out.push(p);
  }
  return out.sort();
}
const lineOf = (text: string, index: number): number => text.slice(0, index).split('\n').length;
/** The text between a line that opens a block and the closing brace at its own indentation. */
function block(text: string, open: RegExp): string {
  const m = open.exec(text);
  if (!m) return '';
  const start = m.index;
  const indent = /^[ \t]*/.exec(text.slice(text.lastIndexOf('\n', start) + 1))?.[0] ?? '';
  const close = new RegExp(`\\n${indent}\\}`, 'g');
  close.lastIndex = start;
  const end = close.exec(text);
  return text.slice(start, end ? end.index + end[0].length : undefined);
}

/**
 * The mismatches somebody decided: each with its reason. What the test of the Contract would read (the study, § 4.4): a mismatch fails
 * `npm test` unless it is mended or declared here, so a new primitive cannot come in with its prompt and its core left behind.
 */
const DECLARED: Array<[RegExp, string]> = [
  [/^il compito review\.fourthwall non ha una risposta dei modelli locali$/, 'per scelta: offline il kernel ritira da sé e non chiede (`reviewFourthWall`, kernel.ts)'],
  [/^<(tile|tiles|tileset|neighbor|neighbors)> lo legge il parser/, 'per scelta, da confermare: il Concilio usa i tileset di `models/` (`<wfc tileset>`), non ne scrive'],
  [/^il campo (underPremises|netPremises) lo usa il seme/, 'per scelta: le premesse sono dell’autore, il Concilio scrive entro di esse (ADR-0317, ADR-0398)'],
];
const mismatches: Array<{ face: string; what: string; where: string; declared?: string }> = [];
const miss = (face: string, what: string, where: string) => {
  const why = DECLARED.find(([re]) => re.test(what))?.[1];
  mismatches.push({ face, what, where, ...(why ? { declared: why } : {}) });
};

// ------------------------------------------------------------------------------------------------ 1. The Lua API

const NAMESPACES = ['ecs', 'world', 'inventory', 'items', 'input', 'bus', 'ui'] as const;

/** What a module really sees: asked of a VM with the real prelude. */
async function runtimeApi(): Promise<Record<string, string[]>> {
  const { host } = fakeHost();
  const sandbox = await Sandbox.create(host as Host);
  const src = `local M = {}
function M.list()
  local out = {}
  for _, name in ipairs({ ${NAMESPACES.map((n) => `"${n}"`).join(', ')} }) do
    local t = _ENV[name]
    local fns = {}
    if type(t) == "table" then for k, v in pairs(t) do if type(v) == "function" then fns[#fns + 1] = k end end end
    table.sort(fns)
    out[name] = table.concat(fns, ",")
  end
  return out
end
return M`;
  const err = sandbox.loadModule('contract.probe', src);
  if (err) throw new Error(`il preludio non carica la sonda: ${err}`);
  const got = sandbox.run('contract.probe', 'list') as Record<string, string> | undefined;
  sandbox.close();
  if (!got) throw new Error('la sonda non ha risposto');
  return Object.fromEntries(NAMESPACES.map((n) => [n, String(got[n] ?? '').split(',').filter(Boolean)]));
}

const prelude = read('src/kernel/prelude.lua');
const sandboxTs = read('src/kernel/sandbox.ts');
const kernelTs = read('src/kernel/kernel.ts');
const engineer = read('universe/prompts/agents/engineer.md');
const core = read('AGENTS.md');
const coreApi = core.slice(core.indexOf('### API Lua'), core.indexOf('## Protocollo delle sessioni'));

/** The names a text says after a namespace: `world.free`, and the short form of the core, `world.free/free_real/tile`. */
function namedIn(text: string, ns: string): Set<string> {
  const out = new Set<string>();
  // Never after a dot or a letter: `core.items.use` is a hook of the seed's module, not `items.use`.
  for (const m of text.matchAll(new RegExp(`(?<![\\w.])${ns}\\.([a-z_]+(?:/\\s*[a-z_]+)*)`, 'g'))) for (const n of m[1].split('/')) out.add(n.trim());
  return out;
}

const hostDeclared = [...block(sandboxTs, /export interface Host \{/).matchAll(/^\s{2}(\w+)\(/gm)].map((m) => m[1]);
const hostEmpty = [...block(sandboxTs, /function emptyHost\(\): Host \{/).matchAll(/^\s{4}(\w+):/gm)].map((m) => m[1]);
const hostKernel = [...block(kernelTs, /private makeHost\(\): Host \{/).matchAll(/^\s{6}(\w+):/gm)].map((m) => m[1]);
const hostCalled = new Set([...prelude.matchAll(/\bhost\.(\w+)/g)].map((m) => m[1]));

const seedLua = walk('universe/modules', (n) => n === 'logic.lua');
const seedText = seedLua.map((f) => read(f).replace(/--[^\n]*/g, '')).join('\n');
const universesDir = opt('universi');
const universeLua: string[] = [];
if (universesDir) {
  const each = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('.') || e.name === 'maps') continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) each(p);
      else if (e.name === 'logic.lua') universeLua.push(p);
    }
  };
  each(path.resolve(universesDir));
}
// Only what the universes wrote: a logic.lua the seed has under the same module is the seed's.
const seedModules = new Set(seedLua.map((f) => f.split('/')[2]));
const ownLua = universeLua.filter((p) => !seedModules.has(path.basename(path.dirname(p))));
const ownText = ownLua.map((p) => fs.readFileSync(p, 'utf8').replace(/--[^\n]*/g, '')).join('\n');
const uses = (text: string, ns: string, fn: string): number => (text.match(new RegExp(`\\b${ns}\\s*[.:]\\s*${fn}\\b`, 'g')) ?? []).length;

interface ApiRow { name: string; sandbox: boolean; validator: boolean; engineer: boolean; core: boolean; seed: number; universes: number }

// ------------------------------------------------------------------------------------------------ the hooks

const kernelFiles = walk('src/kernel', (n) => n.endsWith('.ts'));
const kernelSources = new Map(kernelFiles.map((f) => [f, read(f)]));
const hooksCalled = new Map<string, string[]>();
/** The arguments of a call that opens at `from` (just after its parenthesis), split at the commas of its own level. */
function argsAt(text: string, from: number): string[] {
  const out: string[] = [];
  let depth = 0, start = from;
  for (let i = from; i < Math.min(text.length, from + 600); i++) {
    const c = text[i];
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') {
      if (depth === 0) {
        out.push(text.slice(start, i));
        return out;
      }
      depth--;
    } else if (c === ',' && depth === 0) {
      out.push(text.slice(start, i));
      start = i + 1;
    }
  }
  return out;
}
for (const [f, text] of kernelSources) {
  for (const m of text.matchAll(/(?:\brunModule|\bhasHook|sandbox\.(?:run|has))\(/g)) {
    // The second argument is the hook: a name, or a choice between names (`custom ? 'on_use' : 'use'`).
    const second = argsAt(text, m.index + m[0].length)[1] ?? '';
    for (const h of second.matchAll(/'([a-z_]+)'/g)) {
      const list = hooksCalled.get(h[1]) ?? [];
      list.push(`${f.replace('src/kernel/', '')}:${lineOf(text, m.index)}`);
      hooksCalled.set(h[1], list);
    }
  }
}
const hooksEngineer = new Set([...engineer.matchAll(/\bM\.([a-z_]+)\(/g)].map((m) => m[1]));
const coreHooks = coreApi.slice(coreApi.indexOf('Hook:'), coreApi.indexOf('Componenti noti'));
const hooksCore = new Set([...coreHooks.matchAll(/`(?:core\.[a-z]+\.)?([a-z_]+)(?:\([^`]*\))?`/g)].map((m) => m[1]));
/**
 * The hooks that are not the Engineer's: the two of the seed's `core.effects` and `core.items`, which the kernel calls by name, and those of
 * the generator of the terrain. The Council forges no core module and no generator: they are the core's to say, not the prompt's.
 */
const RESERVED_HOOKS: Record<string, string> = { apply: 'core.effects', handles: 'core.effects', use: 'core.items', generate_chunk: 'il generatore', generate_relief: 'il generatore', sample_relief: 'il generatore', sample_climate: 'il generatore' };
const hooksSeed = new Map<string, string[]>();
for (const f of seedLua) for (const m of read(f).matchAll(/^function M\.([a-zA-Z_]+)\(/gm)) hooksSeed.set(m[1], [...(hooksSeed.get(m[1]) ?? []), f.split('/')[2]]);

// ------------------------------------------------------------------------------------------------ the effects

const typesTs = read('src/kernel/types.ts');
const effectTypes = [...new Set([...block(typesTs, /export type Effect\b/).matchAll(/type: '([a-z_]+)'/g)].map((m) => m[1]))];
const effectsInLua = new Set([...read('universe/modules/core.effects/logic.lua').matchAll(/^function F\.([a-z_]+)\(/gm)].map((m) => m[1]));
const applyBody = block(kernelTs, /\n {2}(?:private )?applyEffects\(/);
const effectsInKernel = new Set([...applyBody.matchAll(/(?:case '|type === ')([a-z_]+)'/g)].map((m) => m[1]));
const validatorTs = read('src/kernel/validator.ts');
const validateBody = block(validatorTs, /export function validateEffects\(/);
const effectsValidated = new Set([...validateBody.matchAll(/(?:case '|type === ')([a-z_]+)'/g)].map((m) => m[1]));

// ------------------------------------------------------------------------------------------------ 2. The manifest

const manifestFields = [...block(typesTs, /export interface Manifest \{/).matchAll(/^ {2}(\w+)\??:/gm)].map((m) => m[1]);
const coreManifest = core.slice(core.indexOf('### Manifest'), core.indexOf('### API Lua'));
const agentFiles = walk('src/kernel/agents', (n) => n.endsWith('.ts'));
/** Code without its comments: a name said only in a comment is not a name the code uses. */
const bare = (ts: string): string => ts.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const agentText = new Map(agentFiles.map((f) => [f, bare(read(f))]));
const promptFiles = walk('universe/prompts', (n) => n.endsWith('.md'));
const promptText = new Map(promptFiles.map((f) => [f, read(f)]));
const word = (text: string, w: string) => new RegExp(`(?<![A-Za-z_])${w}(?![A-Za-z_])`).test(text);

// ------------------------------------------------------------------------------------------------ 3. MarkovJunior

const modelTs = read('src/mj/model.ts');
const mjTags = new Set<string>();
for (const m of modelTs.matchAll(/new Set\(\[([^\]]*)\]\)/g)) for (const t of m[1].matchAll(/'([a-z]+)'/g)) mjTags.add(t[1]);
for (const m of modelTs.matchAll(/(?:case |tag === |name === )'([a-z]+)'/g)) mjTags.add(m[1]);
// The Italian names of before the internal language (ADR-0153) are read, never taught.
for (const old of ['animazione', 'azione']) mjTags.delete(old);

// ------------------------------------------------------------------------------------------------ 4. The Council

const mockTs = read('src/kernel/ai/mock.ts');
const tasksCalled = new Map<string, Array<{ at: string; by: string; agent?: string }>>();
for (const [f, text] of kernelSources) {
  if (f.endsWith('coefficients.ts') || f.includes('/ai/mock')) continue;
  for (const m of text.matchAll(/\.(ask|askPlain|write|decide)\s*(?:<[^()]{0,300}?>)?\(\s*'([a-z]+)'\s*,\s*'([a-zA-Z.]+)'/g)) {
    const list = tasksCalled.get(m[3]) ?? [];
    list.push({ at: `${f.replace('src/kernel/', '')}:${lineOf(text, m.index)}`, by: m[1], agent: m[2] });
    tasksCalled.set(m[3], list);
  }
}
/** A task the code names in a string without asking it in a call this script can read (through a variable, a helper). */
const tasksNamed = (task: string): string[] => [...kernelSources].filter(([f, text]) => !f.endsWith('coefficients.ts') && !f.includes('/ai/') && text.includes(`'${task}'`)).map(([f]) => f.replace('src/kernel/', ''));

async function main(): Promise<void> {
  const api = await runtimeApi();
  const rows: ApiRow[] = [];
  const engineerSays = Object.fromEntries(NAMESPACES.map((n) => [n, namedIn(engineer, n)]));
  const coreSays = Object.fromEntries(NAMESPACES.map((n) => [n, namedIn(coreApi, n)]));
  for (const ns of NAMESPACES) {
    const all = new Set([...api[ns], ...(LUA_API[ns] ?? []), ...engineerSays[ns], ...coreSays[ns]]);
    for (const fn of [...all].sort()) {
      const row: ApiRow = { name: `${ns}.${fn}`, sandbox: api[ns].includes(fn), validator: (LUA_API[ns] ?? []).includes(fn), engineer: engineerSays[ns].has(fn), core: coreSays[ns].has(fn), seed: uses(seedText, ns, fn), universes: uses(ownText, ns, fn) };
      rows.push(row);
      if (row.sandbox && !row.validator) miss('API Lua', `${row.name} esiste nella sandbox ma il validatore la rifiuta nel codice generato`, 'src/kernel/validator.ts → LUA_API');
      if (!row.sandbox && row.validator) miss('API Lua', `${row.name} è ammessa dal validatore ma la sandbox non la dà`, 'src/kernel/prelude.lua');
      if (row.sandbox && row.validator && !row.engineer) miss('API Lua', `${row.name} non è nel prompt dell'Ingegnere: il Concilio non può usarla`, 'universe/prompts/agents/engineer.md');
      if (!row.sandbox && row.engineer) miss('API Lua', `${row.name} è nel prompt dell'Ingegnere ma non esiste`, 'universe/prompts/agents/engineer.md');
      if (row.sandbox && !row.core) miss('API Lua', `${row.name} non è nel nucleo`, 'AGENTS.md § API Lua');
      if (!row.sandbox && row.core) miss('API Lua', `${row.name} è nel nucleo ma non esiste`, 'AGENTS.md § API Lua');
    }
  }
  for (const h of hostDeclared) {
    if (!hostKernel.includes(h)) miss('Host', `${h} è dichiarata e il kernel non la dà`, 'src/kernel/kernel.ts → makeHost');
    if (!hostEmpty.includes(h)) miss('Host', `${h} manca nell'Host vuoto della prova di caricamento`, 'src/kernel/sandbox.ts → emptyHost');
    if (!hostCalled.has(h)) miss('Host', `${h} è nell'Host ma il preludio non la chiama: nessuna API la espone`, 'src/kernel/prelude.lua');
  }
  for (const h of hostCalled) if (!hostDeclared.includes(h)) miss('Host', `il preludio chiama host.${h}, che l'Host non dichiara`, 'src/kernel/sandbox.ts → Host');

  // The hooks.
  const hookNames = [...new Set([...hooksCalled.keys(), ...hooksEngineer, ...hooksCore])].sort();
  const hookRows = hookNames.map((h) => ({ name: h, kernel: hooksCalled.get(h) ?? [], engineer: hooksEngineer.has(h), core: hooksCore.has(h), seed: [...new Set(hooksSeed.get(h) ?? [])] }));
  for (const h of hookRows) {
    if (h.kernel.length && !h.engineer && !RESERVED_HOOKS[h.name]) miss('Hook', `${h.name} è chiamato dal kernel ma non è nel prompt dell'Ingegnere`, 'universe/prompts/agents/engineer.md');
    if (!h.kernel.length && h.engineer) miss('Hook', `${h.name} è nel prompt dell'Ingegnere ma il kernel non lo chiama`, 'universe/prompts/agents/engineer.md');
    if (h.kernel.length && !h.core) miss('Hook', `${h.name} è chiamato dal kernel ma non è nel nucleo`, 'AGENTS.md § API Lua');
    if (!h.kernel.length && h.core) miss('Hook', `${h.name} è nel nucleo ma il kernel non lo chiama`, 'AGENTS.md § API Lua');
  }

  // The effects.
  const effectRows = effectTypes.map((t) => ({ type: t, validated: effectsValidated.has(t), lua: effectsInLua.has(t), kernel: effectsInKernel.has(t) }));
  for (const e of effectRows) {
    if (!e.lua && !e.kernel) miss('Effetti', `l'effetto ${e.type} è nel tipo e nessuno lo applica (né core.effects né applyEffects)`, 'src/kernel/types.ts → Effect');
    if (!e.validated) miss('Effetti', `l'effetto ${e.type} non ha un ramo suo in validateEffects`, 'src/kernel/validator.ts');
  }
  for (const t of effectsInLua) if (!effectTypes.includes(t)) miss('Effetti', `core.effects applica ${t}, che il tipo Effect non ha`, 'universe/modules/core.effects/logic.lua');

  // The manifest.
  const fieldRows = manifestFields.map((f) => {
    const agents = [...agentText].filter(([, t]) => word(t, f)).map(([p]) => path.basename(p, '.ts'));
    const prompts = [...promptText].filter(([, t]) => word(t, f)).map(([p]) => p.replace('universe/prompts/', ''));
    return { field: f, validator: word(validatorTs, f), core: word(coreManifest, f), agents, prompts, seed: walk('universe/modules', (n) => n === 'manifest.json').filter((m) => Object.prototype.hasOwnProperty.call(JSON.parse(read(m)), f)).length };
  });
  for (const r of fieldRows) {
    if (!r.core) miss('Manifest', `il campo ${r.field} non è nel nucleo`, 'AGENTS.md § Manifest');
    if (!r.agents.length && !r.prompts.length && r.seed) miss('Manifest', `il campo ${r.field} lo usa il seme (${r.seed} moduli) ma nessun agente né prompt lo nomina: il Concilio non lo scrive`, 'src/kernel/agents/, universe/prompts/');
  }

  // MarkovJunior.
  const teaching = [...promptText].filter(([p]) => /sculptor|musician|cartographer|physicist/.test(p));
  const tagRows = [...mjTags].sort().map((t) => ({ tag: t, prompts: teaching.filter(([, text]) => new RegExp(`<${t}[\\s>/]`).test(text)).map(([p]) => p.replace('universe/prompts/agents/', '')) }));
  for (const r of tagRows) if (!r.prompts.length) miss('MarkovJunior', `<${r.tag}> lo legge il parser e nessun prompt lo insegna`, 'universe/prompts/agents/sculptor*.md');

  // The Council.
  const taskRows = CENSUS.map((c) => {
    const called = tasksCalled.get(c.compito) ?? [];
    const named = called.length ? [] : tasksNamed(c.compito);
    return { task: c.compito, agent: c.agente, knob: c.coefficiente ?? '—', cap: c.tetto ?? '—', way: c.via === 'decide' ? 'decisione chiusa' : called.some((x) => x.by === 'write') ? 'testo' : 'JSON', called: called.map((x) => x.at), named, mock: mockTs.includes(`'${c.compito}'`), prompt: exists(`universe/prompts/agents/${c.agente}.md`), agents: [...new Set(called.map((x) => x.agent))] };
  });
  for (const r of taskRows) {
    if (!r.called.length && !r.named.length) miss('Concilio', `il compito ${r.task} è nel censimento e nessun codice lo chiede`, 'src/kernel/coefficients.ts → CENSUS');
    if (r.way !== 'decisione chiusa' && !r.mock) miss('Concilio', `il compito ${r.task} non ha una risposta dei modelli locali`, 'src/kernel/ai/mock.ts');
    if (!r.prompt) miss('Concilio', `l'agente ${r.agent} del compito ${r.task} non ha il suo prompt`, 'universe/prompts/agents/');
    for (const a of r.agents) if (a && a !== r.agent) miss('Concilio', `il compito ${r.task} è di ${r.agent} nel censimento ma lo chiede ${a}`, r.called[0] ?? '');
  }
  for (const [task, at] of tasksCalled) if (!CENSUS.some((c) => c.compito === task)) miss('Concilio', `il compito ${task} è chiesto dal codice e non è nel censimento: nessuna manopola lo regola`, at[0].at);

  if (flag('json')) {
    console.log(JSON.stringify({ api: rows, host: { declared: hostDeclared, kernel: hostKernel, empty: hostEmpty }, hooks: hookRows, effects: effectRows, manifest: fieldRows, mj: tagRows, council: taskRows, mismatches }, null, 1));
    return;
  }

  const yes = (b: boolean) => (b ? '●' : '○');
  const out: string[] = [];
  out.push('## La matrice del Contratto, letta dal codice\n');
  out.push(`- **API Lua**: ${rows.filter((x) => x.sandbox).length} funzioni nella sandbox in ${NAMESPACES.length} tabelle; ${rows.filter((x) => x.sandbox && x.engineer).length} nel prompt dell'Ingegnere; ${rows.filter((x) => x.sandbox && x.seed > 0).length} usate dal seme (${seedLua.length} logic.lua)${universesDir ? `; ${rows.filter((x) => x.sandbox && x.universes > 0).length} usate dal codice che il Concilio ha scritto negli universi dati (${ownLua.length} logic.lua)` : ''}.`);
  out.push(`- **Host**: ${hostDeclared.length} funzioni dichiarate, ${hostKernel.length} date dal kernel, ${hostEmpty.length} nell'Host vuoto.`);
  out.push(`- **Hook**: ${hookRows.filter((h) => h.kernel.length).length} chiamati dal kernel, ${hookRows.filter((h) => h.engineer).length} nel prompt dell'Ingegnere.`);
  out.push(`- **Effetti**: ${effectRows.length} tipi; ${effectRows.filter((e) => e.lua).length} applicati da \`core.effects\` (Lua), ${effectRows.filter((e) => e.kernel && !e.lua).length} solo dal kernel.`);
  out.push(`- **Manifest**: ${fieldRows.length} campi; ${fieldRows.filter((f) => f.agents.length || f.prompts.length).length} nominati da un agente o da un prompt.`);
  out.push(`- **MarkovJunior**: ${tagRows.length} tag letti dal parser; ${tagRows.filter((t) => t.prompts.length).length} insegnati da un prompt.`);
  out.push(`- **Concilio**: ${taskRows.length} compiti nel censimento (${taskRows.filter((t) => t.way === 'decisione chiusa').length} decisioni chiuse); ${taskRows.filter((t) => t.called.length).length} chiesti in una chiamata che si legge, ${taskRows.filter((t) => !t.called.length && t.named.length).length} solo nominati.`);

  const open = mismatches.filter((m) => !m.declared);
  const declared = mismatches.filter((m) => m.declared);
  out.push(`\n## Gli scollamenti: ${open.length} aperti, ${declared.length} dichiarati\n`);
  const faces = [...new Set(mismatches.map((m) => m.face))];
  out.push('| Faccia | Aperti | Dichiarati |\n|---|---:|---:|');
  for (const f of faces) out.push(`| ${f} | ${open.filter((m) => m.face === f).length} | ${declared.filter((m) => m.face === f).length} |`);
  for (const f of faces) {
    if (!open.some((x) => x.face === f)) continue;
    out.push(`\n### ${f}\n`);
    for (const m of open.filter((x) => x.face === f)) out.push(`- ${m.what} — \`${m.where}\``);
  }
  if (declared.length) {
    out.push('\n### Dichiarati, col motivo\n');
    for (const m of declared) out.push(`- ${m.what} — ${m.declared}`);
  }

  if (flag('matrice')) {
    out.push('\n## 1. L’API Lua\n');
    out.push(`| Funzione | Sandbox | Validatore | Ingegnere | Nucleo | Usi nel seme |${universesDir ? ' Usi negli universi |' : ''}`);
    out.push(`|---|:-:|:-:|:-:|:-:|---:|${universesDir ? '---:|' : ''}`);
    for (const x of rows) out.push(`| \`${x.name}\` | ${yes(x.sandbox)} | ${yes(x.validator)} | ${yes(x.engineer)} | ${yes(x.core)} | ${x.seed} |${universesDir ? ` ${x.universes} |` : ''}`);
    out.push('\n### Gli hook\n');
    out.push('| Hook | Chiamato dal kernel | Ingegnere | Nucleo | Moduli del seme che lo hanno |\n|---|---|:-:|:-:|---|');
    for (const h of hookRows) out.push(`| \`${h.name}\` | ${h.kernel.slice(0, 2).join(', ') || '—'} | ${yes(h.engineer)} | ${yes(h.core)} | ${h.seed.join(', ') || '—'} |`);
    out.push('\n### Gli effetti\n');
    out.push('| Effetto | Validato | Lo applica |\n|---|:-:|---|');
    for (const e of effectRows) out.push(`| \`${e.type}\` | ${yes(e.validated)} | ${e.lua ? '`core.effects` (Lua)' : e.kernel ? 'il kernel' : '—'} |`);
    out.push('\n## 2. I campi del manifest\n');
    out.push('| Campo | Validatore | Nucleo | Agenti che lo nominano | Prompt | Moduli del seme |\n|---|:-:|:-:|---|---|---:|');
    for (const f of fieldRows) out.push(`| \`${f.field}\` | ${yes(f.validator)} | ${yes(f.core)} | ${f.agents.join(', ') || '—'} | ${f.prompts.length || '—'} | ${f.seed} |`);
    out.push('\n## 3. I tag di MarkovJunior\n');
    out.push('| Tag | Prompt che lo insegnano |\n|---|---|');
    for (const t of tagRows) out.push(`| \`<${t.tag}>\` | ${t.prompts.join(', ') || '—'} |`);
    out.push('\n## 4. I compiti del Concilio\n');
    out.push('| Compito | Agente | Manopola | Tetto | Forma | Chiesto in | Modelli locali |\n|---|---|---|---|---|---|:-:|');
    for (const t of taskRows) out.push(`| \`${t.task}\` | ${t.agent} | ${t.knob} | ${t.cap} | ${t.way} | ${t.called[0] ?? (t.named[0] ? `(${t.named[0]})` : '—')} | ${yes(t.mock)} |`);
  }
  console.log(out.join('\n'));
}

void main();
