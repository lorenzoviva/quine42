// The documentation in levels (T524, ADR-0266): which document sits at which level, who reads it, and the checks that keep level 1 honest.
// Pure functions over the files of the repository; `tools/documenti/mappa.ts` prints the map, `tests/documenti.test.ts` runs the checks.

import fs from 'node:fs';
import path from 'node:path';

/** The levels: the overview (1), the core (2), the details (3), and the registers, which are searched and never read whole. */
export type DocLevel = 'overview' | 'core' | 'detail' | 'register';

export interface DocEntry {
  /** A file or a folder, relative to the root of the repository. */
  path: string;
  level: DocLevel;
  /** Who reads it, and how. */
  readers: string;
}

export const OVERVIEW = 'docs/panoramica.md';
export const CORE = 'AGENTS.md';
export const DETAILS = 'docs/architettura-dettagli.md';
export const DETAILS_DIR = 'docs/architettura';
export const QUADRO = 'docs/pipeline/quadro.md';

/**
 * Level 1 fits two pages. Measured in characters of the file (link targets included) and in lines: a limit in lines alone is kept
 * by writing longer lines, as the quadro once did (60 lines, 25 KB).
 */
export const OVERVIEW_LIMITS = { chars: 10_000, lines: 120 };

/**
 * The orchestrator's quadro (P5 of T524, ADR-0312): measured in characters as well as lines, so a snapshot never grows into a diary
 * by stretching lines under 75.
 */
export const QUADRO_LIMITS = { chars: 10_000, lines: 75 };

/** A task number such as T524 or T50a: never in level 1 (overview) nor in level 2 (core, answer 7A of D/T524). */
export const TASK_REF = /\bT\d{2,4}[a-z]?\b/;

/** Each entry of the core's subsystem index stays on a single line of at most this many characters (P1 of T524, ADR-0266). */
export const CORE_INDEX_LINE_LIMIT = 300;

/**
 * The ratchet on the core (P3 of T524, the answers 1A and 2A of D/T524, ADR-0303). `bytes`: AGENTS.md in UTF-8, a KB of 1024 bytes as in
 * the map; only the tasks of the chain of ADR-0266 lower it and nobody raises it, so whoever needs room moves the «how» of something to the
 * details. `rule`: the characters of an inviolable rule, which says its norm with its exceptions; its functions, files and cases live in the
 * section of the details it names after the arrow.
 */
export const CORE_LIMITS = { bytes: 60 * 1024, rule: 600 };

/** A token every 3.5 characters: an estimate for Italian text with code, good enough to compare documents. */
export const CHARS_PER_TOKEN = 3.5;

/** Every document of docs/ and the core, with its level. A new file or folder at the top of docs/ gets a line here (a folder, or files inside it). */
export const DOC_LEVELS: DocEntry[] = [
  { path: OVERVIEW, level: 'overview', readers: "l'autore e ogni agente, per primo e intero: CLAUDE.md e GEMINI.md la importano" },
  { path: CORE, level: 'core', readers: 'ogni sessione, intero: CLAUDE.md e GEMINI.md lo importano dopo la panoramica' },
  { path: 'CLAUDE.md', level: 'core', readers: 'Claude Code, con la panoramica e il nucleo' },
  { path: 'GEMINI.md', level: 'core', readers: 'Gemini CLI, con la panoramica e il nucleo' },
  { path: DETAILS, level: 'detail', readers: "l'indice dei sottosistemi, coi file sorgente e le ancore di prima" },
  { path: DETAILS_DIR, level: 'detail', readers: "un file per sottosistema: si legge il file dell'area che il task tocca" },
  { path: 'docs/glossario.md', level: 'detail', readers: 'chi conia o cerca un nome; tests/glossario.test.ts' },
  { path: 'docs/lingua-interna.md', level: 'detail', readers: 'chi tocca un nome su disco, sul filo o in Lua' },
  { path: 'docs/lingue.md', level: 'detail', readers: 'chi tocca la lingua del mondo' },
  { path: 'docs/fasi.md', level: 'detail', readers: "l'autore, il pianificatore; pipeline.mjs step" },
  { path: 'docs/design.md', level: 'detail', readers: 'il design di partenza, di rado' },
  { path: 'docs/design', level: 'detail', readers: 'gli studi, uno per area, quando un task nasce da uno' },
  { path: 'docs/guide', level: 'detail', readers: 'chi fa ciò che la guida dice' },
  { path: 'docs/self-hosting.md', level: 'detail', readers: 'chi ospita un server' },
  { path: 'docs/beta', level: 'detail', readers: 'i beta tester e chi prepara una run' },
  { path: 'docs/lancio', level: 'detail', readers: "l'autore, per il lancio" },
  { path: 'docs/sicurezza', level: 'detail', readers: 'chi tocca server, sessione, sandbox, validatore, crediti; il registro si cerca' },
  { path: 'docs/pipeline/README.md', level: 'detail', readers: 'chi esegue un task della pipeline: le regole del lavoro in parallelo' },
  { path: 'docs/pipeline/orchestra.md', level: 'detail', readers: "l'orchestratore, all'inizio di ogni epoca" },
  { path: 'docs/pipeline/pianifica.md', level: 'detail', readers: 'il pianificatore: dal to-do al backlog' },
  { path: 'docs/pipeline/modelli.md', level: 'detail', readers: 'chi sceglie il provider e lo sforzo di un task' },
  { path: 'docs/pipeline/quadro.md', level: 'register', readers: "la fotografia di oggi, che l'orchestratore riscrive e chi lo sostituisce legge per prima" },
  { path: 'docs/pipeline/orchestrazione.md', level: 'register', readers: "il diario dell'orchestratore: si cerca" },
  { path: 'docs/pipeline/consumi.jsonl', level: 'register', readers: 'i consumi dei task, per le stime' },
  { path: 'docs/pipeline/domande', level: 'register', readers: "le domande per l'autore; l'elenco è aperte.md" },
  { path: 'docs/README.md', level: 'detail', readers: 'la mappa dei livelli e dove sono finiti i file storici' },
  { path: 'docs/conversazioni.md', level: 'detail', readers: 'il censimento delle chiamate ai modelli' },
  { path: 'docs/glossario-censimento.md', level: 'register', readers: 'derivato: tools/glossario/glossario.mjs' },
  { path: 'docs/lingue-censimento.md', level: 'register', readers: 'derivato, un censimento' },
  { path: 'docs/temi-censimento.md', level: 'register', readers: 'derivato, un censimento' },
  { path: 'docs/adr', level: 'register', readers: "per numero; l'indice è adr/README.md" },
  { path: 'docs/plans', level: 'register', readers: 'la pipeline e il pianificatore; un task riceve il suo blocco in .pipeline-task.md' },
  { path: 'docs/userchats', level: 'register', readers: "le richieste dell'autore: to-do.md e le sue copie datate" },
  { path: 'docs/archivio', level: 'register', readers: 'le metodologie di prima' },
  { path: 'docs/catture', level: 'register', readers: 'immagini' },
  { path: 'docs/img', level: 'register', readers: 'immagini' },
];

/** The anchor GitHub gives a heading: lower case, without punctuation, spaces as hyphens. */
export function slugOf(heading: string): string {
  return heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N} _-]/gu, '')
    .replace(/ /g, '-');
}

/** The anchors of a Markdown text: the explicit `<a id="…">` and the headings. */
export function anchorsOf(text: string): Set<string> {
  const anchors = new Set<string>();
  for (const m of text.matchAll(/<a id="([^"]+)"/g)) anchors.add(m[1]);
  for (const m of text.matchAll(/^#{1,6} (.+)$/gm)) anchors.add(slugOf(m[1]));
  return anchors;
}

export interface Link {
  href: string;
  line: number;
}

/** The links of a Markdown text that point inside the repository (not to a site, not to an address), skipping fenced code blocks. */
export function linksOf(text: string): Link[] {
  const links: Link[] = [];
  let fence = '';
  text
    .replace(/\r/g, '')
    .split('\n')
    .forEach((line, i) => {
      const open = /^\s*(`{3,}|~{3,})/.exec(line);
      if (open) {
        if (!fence) fence = open[1][0].repeat(open[1].length);
        else if (open[1][0] === fence[0] && open[1].length >= fence.length) fence = '';
        return;
      }
      if (fence) return;
      for (const m of line.matchAll(/\]\(([^)\s]+)\)/g)) {
        if (/^[a-z]+:/i.test(m[1])) continue;
        links.push({ href: m[1], line: i + 1 });
      }
    });
  return links;
}

/** The links of a file that lead nowhere: a missing file, or a missing anchor in a Markdown file. */
export function brokenLinks(root: string, file: string, anchorCache?: Map<string, Set<string>>): string[] {
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  const broken: string[] = [];
  for (const { href, line } of linksOf(text)) {
    const [target, anchor] = href.split('#');
    const rel = target ? path.posix.normalize(path.posix.join(path.posix.dirname(file), target)) : file;
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) {
      broken.push(`${file}:${line}: ${href} non esiste`);
      continue;
    }
    if (anchor && rel.endsWith('.md')) {
      let anchors = anchorCache?.get(abs);
      if (!anchors) {
        anchors = anchorsOf(fs.readFileSync(abs, 'utf8'));
        anchorCache?.set(abs, anchors);
      }
      if (!anchors.has(anchor)) broken.push(`${file}:${line}: ${href} non ha l'ancora #${anchor}`);
    }
  }
  return broken;
}

/** Every Markdown file belonging to the entries of `DOC_LEVELS` at the given level, sorted and deduplicated. */
export function levelFiles(root: string, level: DocLevel): string[] {
  const seen = new Set<string>();
  const collect = (rel: string) => {
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) return;
    const stat = fs.statSync(abs);
    if (stat.isFile()) {
      if (rel.endsWith('.md')) seen.add(rel);
      return;
    }
    for (const d of fs.readdirSync(abs, { withFileTypes: true })) {
      const child = path.posix.join(rel, d.name);
      if (d.isDirectory()) collect(child);
      else if (d.name.endsWith('.md')) seen.add(child);
    }
  };
  for (const entry of DOC_LEVELS) {
    if (entry.level === level) collect(entry.path);
  }
  return [...seen].sort();
}

/** The text of a `## ` section, without its heading, up to the next `## `. */
export function sectionOf(text: string, title: string): string {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => l.startsWith(`## ${title}`));
  if (start < 0) return '';
  const end = lines.findIndex((l, i) => i > start && l.startsWith('## '));
  return lines.slice(start + 1, end < 0 ? undefined : end).join('\n');
}

export interface CoreRule {
  id: string;
  /** The line where the rule starts, from 1. */
  line: number;
  text: string;
  chars: number;
}

/**
 * The inviolable rules of the core: each starts with `0.`, `8b.`, `8b-bis.`, … at the start of a line of their section and runs, with its
 * continuation lines, to the next rule or the end of the section; what comes before the first rule (an introduction) is no rule.
 */
export function coreRules(core: string): CoreRule[] {
  const text = core.replace(/\r/g, '');
  const lines = sectionOf(text, 'Regole inviolabili').split('\n');
  // the first line of the section, counted from 1: the heading's index plus two
  const offset = text.split('\n').findIndex((l) => l.startsWith('## Regole inviolabili')) + 2;
  const rules: CoreRule[] = [];
  lines.forEach((line, i) => {
    const m = /^(\d+[a-z]?(?:-bis)?)\. \*\*/.exec(line);
    if (m) rules.push({ id: m[1], line: offset + i, text: line, chars: 0 });
    else if (rules.length && line.trim()) rules[rules.length - 1].text += `\n${line}`;
  });
  for (const rule of rules) rule.chars = [...rule.text].length;
  return rules;
}

/** The ids of the inviolable rules of the core, in their order. */
export function coreRuleIds(core: string): string[] {
  return coreRules(core).map((r) => r.id);
}

/** What breaks the ratchet and rules of the core: AGENTS.md over its bytes, a rule over its characters, or any task number (CORE_LIMITS, answer 7A). */
export function coreProblems(core: string): string[] {
  const clean = core.replace(/\r/g, '');
  const problems: string[] = [];
  const bytes = new TextEncoder().encode(clean).length;
  if (bytes > CORE_LIMITS.bytes) {
    problems.push(`${CORE} ha ${bytes} byte, più dei ${CORE_LIMITS.bytes} del suo tetto: sposta nei dettagli il «come» di qualcosa`);
  }
  for (const rule of coreRules(clean)) {
    if (rule.chars > CORE_LIMITS.rule) {
      problems.push(
        `${CORE}:${rule.line}: la regola ${rule.id} ha ${rule.chars} caratteri, più di ${CORE_LIMITS.rule}: funzioni, file e casi vanno nella sezione dei dettagli`,
      );
    }
  }
  const taskRe = new RegExp(TASK_REF.source, 'g');
  clean.split('\n').forEach((line, i) => {
    const visible = line.replace(/\]\([^)]*\)/g, ']');
    for (const m of visible.matchAll(taskRe)) {
      problems.push(`${CORE}:${i + 1}: nomina un task (${m[0]}): il nucleo cita solo gli ADR`);
    }
  });
  return problems;
}

/** The ids of the rules the overview gives a line: `- **8b**` in its section. */
export function overviewRuleIds(overview: string): string[] {
  return [...sectionOf(overview, 'Le regole inviolabili').matchAll(/^- \*\*(\d+[a-z]?(?:-bis)?)\*\* /gm)].map((m) => m[1]);
}

export interface CoreIndexEntry {
  line: number;
  text: string;
  chars: number;
  multiline: boolean;
}

/** The entries of the core's subsystem index (`## Indice architettura…`, up to the next `##` or `###`). */
export function coreIndexEntries(core: string): CoreIndexEntry[] {
  const lines = core.replace(/\r/g, '').split('\n');
  const start = lines.findIndex((l) => l.startsWith('## Indice architettura'));
  if (start < 0) return [];
  const end = lines.findIndex((l, i) => i > start && /^#{2,3} /.test(l));
  const sliceEnd = end < 0 ? lines.length : end;
  const entries: CoreIndexEntry[] = [];
  for (let i = start + 1; i < sliceEnd; i++) {
    const line = lines[i];
    if (line.startsWith('- ')) {
      entries.push({ line: i + 1, text: line, chars: [...line].length, multiline: false });
    } else if (entries.length && line.trim() && !line.startsWith('>')) {
      const prev = entries[entries.length - 1];
      prev.text += `\n${line}`;
      prev.chars = [...prev.text].length;
      prev.multiline = true;
    }
  }
  return entries;
}

/** Problems with the core's subsystem index: missing/empty, multi-line entries, or entries over CORE_INDEX_LINE_LIMIT chars. */
export function coreIndexProblems(core: string): string[] {
  const entries = coreIndexEntries(core);
  if (!entries.length) return [`${CORE} non ha l'indice dei sottosistemi`];
  const problems: string[] = [];
  for (const e of entries) {
    if (e.multiline) {
      problems.push(`${CORE}:${e.line}: voce dell'indice su più righe (${e.chars} caratteri; deve stare in una riga ≤ ${CORE_INDEX_LINE_LIMIT})`);
    } else if (e.chars > CORE_INDEX_LINE_LIMIT) {
      problems.push(`${CORE}:${e.line}: voce dell'indice lunga ${e.chars} caratteri, più di ${CORE_INDEX_LINE_LIMIT}`);
    }
  }
  return problems;
}

/** The explicit `<a id="…">` anchors of the details index, in order. */
export function detailAnchors(details: string): string[] {
  return [...details.matchAll(/<a id="([^"]+)"/g)].map((m) => m[1]);
}

/** The subsystem ids that have a file in `docs/architettura/<id>.md`, sorted. */
export function detailIds(root: string): string[] {
  const dir = path.join(root, DETAILS_DIR);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith('.md'))
    .map((d) => d.name.slice(0, -3))
    .sort();
}

export interface DetailIndexEntry {
  id: string;
  line: number;
  hrefs: string[];
}

/** Every explicit anchor in the details index, with its line and the relative links on that same line. */
export function detailIndexEntries(details: string): DetailIndexEntry[] {
  const entries: DetailIndexEntry[] = [];
  details
    .replace(/\r/g, '')
    .split('\n')
    .forEach((line, i) => {
      const ids = [...line.matchAll(/<a id="([^"]+)"/g)].map((m) => m[1]);
      if (!ids.length) return;
      const hrefs = linksOf(line).map((l) => l.href);
      for (const id of ids) entries.push({ id, line: i + 1, hrefs });
    });
  return entries;
}

/**
 * Everything wrong with the split details (P4 of T524, ADR-0311): index anchors and `docs/architettura/*.md` files must match 1-to-1,
 * every anchor line must link to its file so old `architettura-dettagli.md#<id>` links still lead there, and no link may be broken.
 */
export function detailProblems(root: string): string[] {
  const problems: string[] = [];
  const ids = detailIds(root);
  if (!ids.length) return [`${DETAILS_DIR} non ha file di sottosistema`];

  const details = fs.readFileSync(path.join(root, DETAILS), 'utf8');
  const entries = detailIndexEntries(details);
  const idSet = new Set(ids);
  const seen = new Set<string>();

  for (const { id, line, hrefs } of entries) {
    if (seen.has(id)) problems.push(`${DETAILS}:${line}: l'ancora #${id} è ripetuta`);
    seen.add(id);
    const expected = `architettura/${id}.md`;
    if (!hrefs.includes(expected)) problems.push(`${DETAILS}:${line}: l'ancora #${id} non porta a ${expected}`);
    if (!idSet.has(id)) problems.push(`${DETAILS}:${line}: l'ancora #${id} non ha il file ${DETAILS_DIR}/${id}.md`);
  }
  for (const id of ids) {
    if (!seen.has(id)) problems.push(`${DETAILS_DIR}/${id}.md non ha la sua ancora #${id} in ${DETAILS}`);
  }

  problems.push(...brokenLinks(root, DETAILS));
  for (const id of ids) problems.push(...brokenLinks(root, `${DETAILS_DIR}/${id}.md`));
  return problems;
}

export interface CoreDetailRef {
  target: string;
  line: number;
  /** True when the core still points to an old `#anchor` instead of `<id>.md`. */
  old: boolean;
}

/** Every `→ \`<id>.md\`` (or old `→ \`#<id>\``) pointer in the core, with its line. */
export function coreDetailRefs(core: string): CoreDetailRef[] {
  const refs: CoreDetailRef[] = [];
  core
    .replace(/\r/g, '')
    .split('\n')
    .forEach((line, i) => {
      for (const m of line.matchAll(/→\s*((?:`(?:#[a-z0-9-]+|[a-z0-9-]+\.md)`)(?:\s*,\s*`(?:#[a-z0-9-]+|[a-z0-9-]+\.md)`)*)/g)) {
        for (const t of m[1].matchAll(/`([^`]+)`/g)) {
          refs.push({ target: t[1], line: i + 1, old: t[1].startsWith('#') });
        }
      }
    });
  return refs;
}

/** Everything wrong with level 2 links (AGENTS.md, CLAUDE.md, GEMINI.md) and the core's `→ <id>.md` pointers to detail files. */
export function coreLinkProblems(root: string): string[] {
  const cache = new Map<string, Set<string>>();
  const problems: string[] = [];
  for (const file of levelFiles(root, 'core')) {
    problems.push(...brokenLinks(root, file, cache));
  }
  const core = fs.readFileSync(path.join(root, CORE), 'utf8');
  for (const { href, line } of linksOf(core)) {
    if (href.startsWith(`${DETAILS}#`)) {
      problems.push(`${CORE}:${line}: ${href} punta all'ancora invece del file in ${DETAILS_DIR}/`);
    }
  }
  for (const ref of coreDetailRefs(core)) {
    if (ref.old) {
      problems.push(`${CORE}:${ref.line}: usa l'ancora ${ref.target} invece del file in ${DETAILS_DIR}/`);
    } else if (!fs.existsSync(path.join(root, DETAILS_DIR, ref.target))) {
      problems.push(`${CORE}:${ref.line}: → ${ref.target} non esiste in ${DETAILS_DIR}/`);
    }
  }
  return problems;
}

/** Broken links across every Markdown document at level 3 (detail) in `DOC_LEVELS` (P5 of T524, ADR-0312). */
export function level3LinkProblems(root: string): string[] {
  const cache = new Map<string, Set<string>>();
  const problems: string[] = [];
  for (const file of levelFiles(root, 'detail')) {
    problems.push(...brokenLinks(root, file, cache));
  }
  return problems;
}

/** Everything wrong with the orchestrator's quadro: over its character or line limit (P5 of T524, ADR-0312). */
export function quadroProblems(text: string): string[] {
  const clean = text.replace(/\r/g, '');
  const chars = [...clean].length;
  const lines = clean ? clean.replace(/\n$/, '').split('\n').length : 0;
  const problems: string[] = [];
  if (chars > QUADRO_LIMITS.chars) {
    problems.push(`${QUADRO} ha ${chars} caratteri, più dei ${QUADRO_LIMITS.chars} del suo tetto (riscrivi, non aggiungere)`);
  }
  if (lines > QUADRO_LIMITS.lines) {
    problems.push(`${QUADRO} ha ${lines} righe, più delle ${QUADRO_LIMITS.lines} del suo tetto`);
  }
  return problems;
}

/** What says the state of a day, which level 1 never says: a task, a version. */
export const VOLATILE = [
  { what: 'un task', re: TASK_REF },
  { what: 'una versione', re: /\b\d+\.\d+\.\d+\b/ },
];

/** Everything that is wrong with level 1 against the core and the details; an empty list when it holds. */
export function overviewProblems(root: string): string[] {
  const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');
  const overview = read(OVERVIEW);
  const core = read(CORE);
  const problems: string[] = [];

  const chars = [...overview].length;
  const lines = overview.split('\n').length;
  if (chars > OVERVIEW_LIMITS.chars) problems.push(`la panoramica ha ${chars} caratteri, più di ${OVERVIEW_LIMITS.chars}`);
  if (lines > OVERVIEW_LIMITS.lines) problems.push(`la panoramica ha ${lines} righe, più di ${OVERVIEW_LIMITS.lines}`);

  overview.split('\n').forEach((line, i) => {
    const visible = line.replace(/\]\([^)]*\)/g, ']');
    for (const { what, re } of VOLATILE) {
      const m = re.exec(visible);
      if (m) problems.push(`${OVERVIEW}:${i + 1}: dice ${what} (${m[0]}), che sta nel quadro o nelle fasi`);
    }
  });

  problems.push(...brokenLinks(root, OVERVIEW));

  const rules = coreRuleIds(core);
  const lined = overviewRuleIds(overview);
  for (const id of rules) if (!lined.includes(id)) problems.push(`la regola ${id} di ${CORE} non ha la sua riga nella panoramica`);
  for (const id of lined) if (!rules.includes(id)) problems.push(`la panoramica ha una riga per la regola ${id}, che ${CORE} non ha`);
  if (lined.join(' ') !== rules.filter((id) => lined.includes(id)).join(' ')) problems.push(`le regole della panoramica non sono nell'ordine di ${CORE}`);

  const links = linksOf(overview);
  const linked = new Set(links.map((l) => l.href));
  for (const { href, line } of links) {
    if (href.startsWith('architettura-dettagli.md#')) {
      problems.push(`${OVERVIEW}:${line}: ${href} punta all'ancora invece del file in ${DETAILS_DIR}/`);
    }
  }
  for (const id of detailIds(root)) {
    if (!linked.has(`architettura/${id}.md`)) problems.push(`il file ${DETAILS_DIR}/${id}.md non ha un link nella panoramica`);
  }

  if (!linksOf(core).some((l) => l.href === OVERVIEW)) problems.push(`${CORE} non rimanda alla panoramica (${OVERVIEW})`);
  return problems;
}

/** The entry files that import the overview before the core, and the pipeline guides that name it (P7 of T524, ADR-0266). */
export const OVERVIEW_IMPORTERS = [
  { file: 'CLAUDE.md', overview: '@docs/panoramica.md', core: '@AGENTS.md' },
  { file: 'GEMINI.md', overview: '@./docs/panoramica.md', core: '@./AGENTS.md' },
] as const;

export const OVERVIEW_PIPELINE_DOCS = ['docs/pipeline/orchestra.md', 'docs/pipeline/pianifica.md'] as const;

/** Checks that an entry file imports the overview on its own line before the core. */
export function importOrderProblems(file: string, text: string, overviewImport: string, coreImport: string): string[] {
  const lines = text.replace(/\r/g, '').split('\n').map((l) => l.trim());
  const oi = lines.indexOf(overviewImport);
  const ci = lines.indexOf(coreImport);
  const problems: string[] = [];
  if (oi < 0) problems.push(`${file} non importa la panoramica (${overviewImport})`);
  if (ci < 0) problems.push(`${file} non importa il nucleo (${coreImport})`);
  if (oi >= 0 && ci >= 0 && oi > ci) problems.push(`${file} importa il nucleo prima della panoramica`);
  return problems;
}

/** What is wrong with who loads the overview: CLAUDE.md and GEMINI.md import it before the core; orchestra.md and pianifica.md name it. */
export function overviewLoadingProblems(root: string): string[] {
  const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');
  const problems: string[] = [];
  for (const { file, overview, core } of OVERVIEW_IMPORTERS) {
    problems.push(...importOrderProblems(file, read(file), overview, core));
  }
  for (const file of OVERVIEW_PIPELINE_DOCS) {
    const text = read(file);
    const linksOverview = linksOf(text).some(
      (l) => path.posix.normalize(path.posix.join(path.posix.dirname(file), l.href.split('#')[0])) === OVERVIEW,
    );
    if (!text.includes(OVERVIEW) && !linksOverview) {
      problems.push(`${file} non nomina la panoramica (${OVERVIEW})`);
    }
    problems.push(...brokenLinks(root, file).filter((p) => p.includes('panoramica.md')));
  }
  return problems;
}

/** The documents at the top of docs/ that have no level in DOC_LEVELS. */
export function unlevelled(root: string): string[] {
  const known = DOC_LEVELS.map((d) => d.path);
  return fs
    .readdirSync(path.join(root, 'docs'), { withFileTypes: true })
    .filter((d) => d.isDirectory() || d.name.endsWith('.md'))
    .map((d) => (d.isDirectory() ? `docs/${d.name}/` : `docs/${d.name}`))
    .filter((p) => !known.some((k) => k === p || `${k}/` === p || k.startsWith(p)))
    .map((p) => p.replace(/\/$/, ''));
}

function sizeOf(abs: string): { bytes: number; chars: number; files: number } {
  const stat = fs.statSync(abs);
  if (stat.isFile()) {
    if (!/\.(md|jsonl)$/.test(abs)) return { bytes: 0, chars: 0, files: 0 };
    const text = fs.readFileSync(abs, 'utf8');
    return { bytes: stat.size, chars: [...text].length, files: 1 };
  }
  const total = { bytes: 0, chars: 0, files: 0 };
  for (const name of fs.readdirSync(abs)) {
    const s = sizeOf(path.join(abs, name));
    total.bytes += s.bytes;
    total.chars += s.chars;
    total.files += s.files;
  }
  return total;
}

export interface MapRow extends DocEntry {
  files: number;
  bytes: number;
  tokens: number;
}

/** The map of the documents: each with its level, its size in text files and the tokens it would cost to read it whole. */
export function docMap(root: string): MapRow[] {
  return DOC_LEVELS.filter((d) => fs.existsSync(path.join(root, d.path))).map((d) => {
    const s = sizeOf(path.join(root, d.path));
    return { ...d, files: s.files, bytes: s.bytes, tokens: Math.round(s.chars / CHARS_PER_TOKEN) };
  });
}
