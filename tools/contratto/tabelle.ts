// The tables of the document of the Contract (T771, ADR-0417): docs/architettura/contratto.md says the four faces in prose written by hand,
// and between two marks the tables made here from the registry (src/kernel/contract.ts) and from the census (src/kernel/coefficients.ts).
// `npm run contratto` writes them; tests/contratto.test.ts fails when the file is not what the command would write. Pure functions of the
// registry and, for the libraries (T789), of the manifests of the seed's: the document changes only when a row or one of those does.

import { CENSUS, COEFFICIENT_INFO } from '../../src/kernel/coefficients';
import { AGENTS, type AgentId } from '../../src/kernel/agents/council';
import { ASK_REASONS, EFFECTS, GUARDED_COMPONENTS, HOOK_ARGS, LUA_ASKS, LUA_COMPONENTS, LUA_EVENTS, LUA_FORBIDDEN, LUA_GLOBALS, LUA_HOOKS, LUA_LIMITS, LUA_PRIMITIVES, LUA_REGISTRY_FIELDS, LUA_SECTIONS, MANIFEST_FIELDS, MJ_TAGS, MODEL_AREAS, MODULE_EVENT, PANEL_ELEMENTS, PANEL_REASONS, TEXT_SUBJECTS, WANDERER_COMPONENTS, WORLD_TEXTS, type Audience, type LuaAsk, type LuaAskField, type LuaEvent, type LuaLimit, type ManifestField, type PanelElementKind, type WorldText } from '../../src/kernel/contract';
import { bundledFiles } from '../../src/kernel/bundle';
import type { EffectType, Manifest } from '../../src/kernel/types';

export const CONTRACT_DOC = 'docs/architettura/contratto.md';

/** Who a row is for, in the words of the document. */
const FOR: Record<Audience, string> = { engineer: 'Ingegnere', core: 'moduli `core.*`', generator: 'generatore', runes: 'rune' };
/** The titles of the sections of the reference, in the document's language. */
const SECTION: Record<(typeof LUA_SECTIONS)[number]['id'], string> = {
  entities: 'Entità e componenti',
  world: 'Il mondo attorno',
  things: 'Contenitori, inventari, oggetti',
  placed: 'Le cose che restano, e le loro forme',
  store: 'Ciò che dura',
  land: 'La terra: natura, ora del giorno, regioni, strati, acque, copertura, campi, vento, atmosfera',
  nets: 'Le reti del mondo',
  vehicles: 'I veicoli',
  carrying: 'Portato da',
  postures: 'Le pose: sedersi, sdraiarsi, cavalcare',
  people: 'Le persone e il loro lavoro',
  input: 'Tasti ed eventi',
  council: 'Chiedere al Concilio',
  panels: 'Pannelli',
  lib: 'Le funzioni pure',
};
/** The types of the fields of a question to the Council, in the words of the document. */
const ASK_TYPE: Record<LuaAskField['type'], string> = { text: 'testo libero', ref: 'riferimento', enum: 'elenco chiuso', options: 'opzioni', key: 'chiave di un’opzione' };
/** The registries Lua reads, and the functions that read them. */
const REGISTRY: Record<keyof typeof LUA_REGISTRY_FIELDS, [title: string, by: string]> = {
  places: ['i luoghi scritti', 'world.places'],
  people: ['gli individui', 'world.people, world.person'],
  ventures: ['le imprese', 'world.ventures'],
  precincts: ['gli impianti', 'world.precincts'],
  rides: ['i mezzi', 'world.rides'],
};
const SHAPE = { json: 'JSON', text: 'testo', choice: 'decisione chiusa', loop: 'JSON, a turni dove il livello lo dice' } as const;
const MJ_KIND = { node: 'nodo', rule: 'regola', aside: 'accanto al programma', tileset: 'tileset', sound: 'suono' } as const;

/** A cell of a table: a bar would close it. */
const cell = (s: string): string => s.replace(/\|/g, '\\|');
const code = (s: string): string => `\`${s}\``;
const table = (head: string[], rows: string[][], align: string[] = []): string => [`| ${head.join(' | ')} |`, `|${head.map((_, i) => align[i] ?? '---').join('|')}|`, ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n');

const agentName = (id: string): string => AGENTS[id as AgentId]?.name ?? id;

/** Who writes a field, in the words of the document: a task as code, the kernel, the author. */
const writer = (w: string): string => (w === 'kernel' ? 'kernel' : w === 'author' ? 'autore' : code(w));

/** The blocks of the document, by the name of their mark. */
export function contractTables(): Record<string, string> {
  const api: string[] = [];
  for (const s of LUA_SECTIONS) {
    const rows = LUA_PRIMITIVES.filter((p) => p.section === s.id);
    if (!rows.length) continue;
    api.push(`**${SECTION[s.id]}**`, '');
    api.push(
      table(
        ['Funzione', 'Torna', 'Per', 'Da', 'Tetti'],
        rows.map((p) => [code(`${p.name}(${p.args})`), p.returns || '—', FOR[p.for], p.since, 'limits' in p ? p.limits : '—']),
      ),
      '',
    );
  }
  const engineer = LUA_PRIMITIVES.filter((p) => p.for === 'engineer').length;
  api.push(`${LUA_PRIMITIVES.length} funzioni in ${new Set(LUA_PRIMITIVES.map((p) => p.name.split('.')[0])).size} tabelle, ${engineer} per l'Ingegnere.`);

  const globals = [
    table(
      ['Nome', 'Per', 'Che cos\'è'],
      LUA_GLOBALS.map((g) => [code(g.name), FOR[g.for], g.doc || '—']),
    ),
    '',
    `Mai nella sandbox (regola 1): ${LUA_FORBIDDEN.map(code).join(', ')}.`,
  ].join('\n');

  const hooks = [
    table(
      ['Hook', 'Per', 'Di chi', 'Da', 'Quando'],
      LUA_HOOKS.map((h) => [code(`M.${h.name}(${h.args})`), FOR[h.for], h.of ?? 'ogni modulo', h.since, h.doc]),
    ),
    '',
    `Un hook riceve al più ${HOOK_ARGS} argomenti.`,
  ].join('\n');

  const said = LUA_EVENTS as readonly LuaEvent[];
  const events = [
    table(
      ['Evento', 'Lo dice', 'Lo sente', 'Con', 'Da', 'Che cosa succede'],
      said.map((e) => [
        code(e.name),
        e.from === 'module' ? 'un modulo (`bus.emit`)' : 'il kernel',
        e.from === 'module' ? `il kernel, subito; i moduli come ${code(`${MODULE_EVENT}${e.name}`)}, al tick dopo` : e.spread ? 'i moduli che lo nominano in `events`, uno a tick' : e.own ? 'il solo modulo per cui è, se lo nomina in `events`, al tick dopo' : 'i moduli che lo nominano in `events`, al tick dopo',
        code(e.data),
        e.since,
        e.doc,
      ]),
    ),
    '',
    `${said.filter((e) => e.from === 'kernel').length} eventi del kernel, ${said.filter((e) => e.from === 'module').length} che il kernel ascolta dai moduli.`,
  ].join('\n');

  const limits = table(
    ['Tetto', 'Valore', 'Che cosa limita'],
    Object.entries(LUA_LIMITS as Record<string, Record<string, LuaLimit>>).flatMap(([group, rows]) => Object.entries(rows).map(([name, l]) => [code(`${group}.${name}`), String(l.value), l.doc])),
  );

  const registries = table(
    ['Registro', 'Lo legge', 'Campo', 'Che cos\'è'],
    (Object.keys(LUA_REGISTRY_FIELDS) as Array<keyof typeof LUA_REGISTRY_FIELDS>).flatMap((r) => Object.entries(LUA_REGISTRY_FIELDS[r]).map(([name, doc]) => [REGISTRY[r][0], REGISTRY[r][1].split(', ').map(code).join(', '), code(name), doc])),
  );

  const kinds = Object.entries(LUA_ASKS) as Array<[string, LuaAsk]>;
  const asks = [
    table(
      ['Genere', 'Compito', 'Torna in `answer`', 'Campo', 'Tipo', 'Che cos\'è'],
      kinds.flatMap(([kind, a]) =>
        Object.entries(a.fields).map(([name, f]) => [
          code(kind),
          code(a.task),
          a.answer,
          `${code(name)}${f.required ? '' : ' (facoltativo)'}`,
          `${ASK_TYPE[f.type]}${f.type === 'text' ? `, al più ${f.max} caratteri` : f.type === 'enum' ? `: ${(f.of ?? []).map(code).join(', ')}` : ''}`,
          f.doc,
        ]),
      ),
    ),
    '',
    `${kinds.length} generi, un elenco chiuso. Quando nessun modello risponde l'evento dice perché (${code('why')}): ${ASK_REASONS.map(code).join(', ')}.`,
  ].join('\n');

  const elements = Object.entries(PANEL_ELEMENTS) as Array<[string, PanelElementKind]>;
  const panels = [
    table(
      ['Elemento', 'Deve avere', 'Può avere', 'Dà al modulo', 'Che cos\'è'],
      elements.map(([type, e]) => [code(type), e.needs.map(code).join(', '), e.may.length ? e.may.map(code).join(', ') : '—', e.gives ?? '—', e.doc]),
    ),
    '',
    `${elements.length} elementi, un elenco chiuso; ${code('label')} sta su ognuno. Quando non apre, ${code('ui.open')} dice perché: ${Object.keys(PANEL_REASONS).map(code).join(', ')}.`,
  ].join('\n');

  const components = [
    table(
      ['Componente', 'Campi', 'Lo scrive', '`ecs.set`', 'Che cos\'è'],
      LUA_COMPONENTS.map((c) => [code(c.name), c.fields ? code(c.fields) : '—', c.owner === 'kernel' ? 'solo il kernel' : 'un modulo', c.set === 'no' ? 'mai' : c.set === 'others' ? 'non su un viandante' : 'sì', c.doc || '—']),
    ),
    '',
    `Il pavimento (regola 7) non lascia sostituire ${[...GUARDED_COMPONENTS].map(code).join(', ')}, e su un viandante ${[...WANDERER_COMPONENTS].map(code).join(', ')}.`,
  ].join('\n');

  const effects = table(
    ['Effetto', 'Lo applica', 'Che cosa fa'],
    (Object.keys(EFFECTS) as EffectType[]).map((t) => [code(t), EFFECTS[t].by === 'kernel' ? 'il kernel' : '`core.effects` (Lua)', EFFECTS[t].doc]),
  );

  const fields = Object.entries(MANIFEST_FIELDS) as Array<[string, ManifestField]>;
  const manifest = [
    table(
      ['Campo', 'Moduli', 'Lo controlla', 'Lo scrive', 'Che cos\'è'],
      fields.map(([name, f]) => [code(name), f.kinds === 'all' ? 'tutti' : f.kinds, f.checks ? f.checks.split(', ').map(code).join(', ') : '—', f.writes.map(writer).join(', '), f.doc]),
    ),
    '',
    `${fields.length} campi. Quelli che nessun compito del Concilio scrive, col motivo:`,
    '',
    ...fields.filter(([, f]) => f.why).map(([name, f]) => `- ${code(name)}: ${f.why}`),
  ].join('\n');

  const texts = [
    table(
      ['Testo', 'Chi lo legge', 'A schermo', 'Che cos\'è'],
      Object.entries(WORLD_TEXTS).map(([name, t]) => [code(name), t.reader, t.shown, t.doc]),
    ),
    '',
    table(
      ['Di che cosa', 'File', ...Object.keys(WORLD_TEXTS).map(code), 'Chi scrive ciò che si vede'],
      Object.entries(TEXT_SUBJECTS).map(([name, s]) => [name, code(s.file), ...(Object.keys(WORLD_TEXTS) as WorldText[]).map((t) => (s.fields[t] ? code(s.fields[t]!) : '—')), s.writes.map(writer).join(', ')]),
    ),
  ].join('\n');

  const seeds = Object.keys(bundledFiles)
    .filter((p) => /^modules\/lib\.[a-z0-9]+\/manifest\.json$/.test(p))
    .sort()
    .map((p) => JSON.parse(bundledFiles[p]) as Manifest);
  const libraries = table(
    ['Funzione', 'Torna', 'Che cosa fa'],
    seeds.flatMap((m) => (m.exports ?? []).map((e) => [code(`${m.id}.${e.name}(${e.args})`), e.returns, e.doc])),
  );

  const mj = table(
    ['Tag', 'Che cos\'è', 'Lo insegna', 'Riservato perché'],
    Object.entries(MJ_TAGS).map(([tag, t]) => [code(`<${tag}>`), MJ_KIND[t.kind], t.taught.length ? t.taught.map(code).join(', ') : '—', t.reserved ?? '—']),
  );

  const areas = table(
    ['Area', 'Di chi', 'Da', 'Che cos\'è', 'Lo insegna'],
    Object.entries(MODEL_AREAS).map(([name, a]) => [code(`area="${name}"`), a.of, a.since, a.doc, a.taught.map(code).join(', ')]),
  );

  const council = [
    table(
      ['Compito', 'Agente', 'Manopola', 'Tetto', 'Token', 'Forma', 'Scrive'],
      CENSUS.map((c) => [code(c.compito), agentName(c.agente), c.coefficiente ? `${COEFFICIENT_INFO[c.coefficiente].nome} (${code(c.coefficiente)})` : 'nessuna: la Genesi', c.tetto ? code(c.tetto) : '—', c.maxOutputTokens ? String(c.maxOutputTokens) : '—', SHAPE[c.shape], c.writes.length ? c.writes.map(code).join(', ') : '—']),
    ),
    '',
    `${CENSUS.length} compiti: ${CENSUS.filter((c) => c.shape === 'json').length} rispondono con un JSON, ${CENSUS.filter((c) => c.shape === 'text').length} con un testo loro, ${CENSUS.filter((c) => c.shape === 'choice').length} sono decisioni chiuse, ${CENSUS.filter((c) => c.shape === 'loop').length} lavora anche a turni; ${CENSUS.filter((c) => c.writes.length).length} scrivono nell'universo.`,
  ].join('\n');

  return { api: api.join('\n'), libraries, globals, hooks, events, registries, asks, panels, limits, components, effects, manifest, texts, mj, areas, council };
}

const open = (id: string): string => `<!-- contratto:${id} -->`;
const close = (id: string): string => `<!-- /contratto:${id} -->`;

/** The document with its tables made again: what stands between the marks of a block is replaced, the prose stays. */
export function renderContract(doc: string): string {
  let out = doc.replace(/\r\n/g, '\n');
  for (const [id, text] of Object.entries(contractTables())) {
    const from = out.indexOf(open(id));
    const to = out.indexOf(close(id));
    if (from < 0 || to < from) throw new Error(`${CONTRACT_DOC}: mancano i segni del blocco «${id}» (${open(id)} … ${close(id)})`);
    out = `${out.slice(0, from + open(id).length)}\n${text}\n${out.slice(to)}`;
  }
  return out;
}

/** Everything of the Contract as data, for a page or another tool. */
export function contractJson(): unknown {
  return { primitives: LUA_PRIMITIVES, globals: LUA_GLOBALS, hooks: LUA_HOOKS, events: LUA_EVENTS, registries: LUA_REGISTRY_FIELDS, asks: LUA_ASKS, panels: PANEL_ELEMENTS, limits: LUA_LIMITS, components: LUA_COMPONENTS, effects: EFFECTS, texts: { kinds: WORLD_TEXTS, subjects: TEXT_SUBJECTS }, manifest: MANIFEST_FIELDS, mj: MJ_TAGS, areas: MODEL_AREAS, council: CENSUS };
}
