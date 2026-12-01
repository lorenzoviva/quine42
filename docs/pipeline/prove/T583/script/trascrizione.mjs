// Misura una trascrizione di Claude Code (JSONL): token, tempi, chiamate per strumento, e la fase di orientamento
// (tutto ciò che viene prima della prima modifica di un file: Edit, Write, MultiEdit, NotebookEdit).
// Uso: node trascrizione.mjs <file.jsonl> [--json] [--dal <ISO>] [--al <ISO>]
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const asJson = args.includes('--json');
const from = args.includes('--dal') ? args[args.indexOf('--dal') + 1] : undefined;
const to = args.includes('--al') ? args[args.indexOf('--al') + 1] : undefined;

const EDIT = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit']);
const SOURCE = /(^|\/)(src|server|tools|site)\//;
const SEARCH_BASH = /(^|[|;&(\s])(grep|rg|find|git grep|git log -S|ls)\s/;
const READ_BASH = /(^|[|;&(\s])(cat|head|tail|sed -n|awk|wc)\s/;
const GRAPH_BASH = /graphify\.exe|Scripts\/graphify|(^|[\s;&|])graphify (query|explain|path|affected|god-nodes|update|section)/;

export function measure(lines) {
  const seen = new Map(); // message id -> usage (dedupe streamed blocks)
  const tools = {};
  const bash = { search: 0, read: 0, graph: 0, other: 0 };
  let first, last, firstEdit, tokensAtFirstEdit;
  const tally = () => {
    const t = { input: 0, cacheWrite: 0, cacheRead: 0, output: 0 };
    for (const u of seen.values()) {
      t.input += u.input_tokens ?? 0;
      t.cacheWrite += u.cache_creation_input_tokens ?? 0;
      t.cacheRead += u.cache_read_input_tokens ?? 0;
      t.output += u.output_tokens ?? 0;
    }
    return t;
  };
  let calls = 0;
  let callsAtFirstEdit;
  let turns = 0;
  // Active time: the gaps over five minutes (a rate limit, a pause) do not count.
  const GAP = 5 * 60000;
  let active = 0;
  let prev;
  const gaps = [];
  let activeAtFirstEdit;
  for (const l of lines) {
    const ts = l.timestamp;
    if (!ts) continue;
    if (from && ts < from) continue;
    if (to && ts > to) continue;
    if (l.type !== 'assistant' && l.type !== 'user') continue;
    first ??= ts;
    last = ts;
    if (prev) {
      const d = Date.parse(ts) - Date.parse(prev);
      if (d > GAP) gaps.push(Math.round(d / 6000) / 10);
      else active += d;
    }
    prev = ts;
    if (l.type !== 'assistant') continue;
    const m = l.message;
    if (!m) continue;
    if (m.id && m.usage && !seen.has(m.id)) {
      seen.set(m.id, m.usage);
      turns++;
    } else if (m.id && m.usage) {
      // keep the largest output count seen for a streamed message
      const u = seen.get(m.id);
      if ((m.usage.output_tokens ?? 0) > (u.output_tokens ?? 0)) seen.set(m.id, m.usage);
    }
    for (const c of m.content ?? []) {
      if (c.type !== 'tool_use') continue;
      calls++;
      tools[c.name] = (tools[c.name] ?? 0) + 1;
      if (c.name === 'Bash' || c.name === 'PowerShell') {
        const cmd = String(c.input?.command ?? '');
        if (GRAPH_BASH.test(cmd)) bash.graph++;
        else if (SEARCH_BASH.test(cmd)) bash.search++;
        else if (READ_BASH.test(cmd)) bash.read++;
        else bash.other++;
      }
      // The orientation ends at the first edit of a source (not a test, not a probe): with Edit/Write, or a script that writes one.
      const target = String(c.input?.file_path ?? '');
      const cmd = String(c.input?.command ?? '');
      const sourceEdit =
        (EDIT.has(c.name) && SOURCE.test(target.replace(/\\/g, '/')) && !/\/tests?\//.test(target.replace(/\\/g, '/'))) ||
        ((c.name === 'Bash' || c.name === 'PowerShell') && /writeFileSync|sed -i|perl -pi/.test(cmd) && /(^|[\s'"`/])(src|server|tools|site)\//.test(cmd) && !/tests\//.test(cmd));
      if (sourceEdit && !firstEdit) {
        firstEdit = ts;
        tokensAtFirstEdit = tally();
        callsAtFirstEdit = calls - 1;
        activeAtFirstEdit = active;
      }
    }
  }
  const total = tally();
  const minutes = (a, b) => (a && b ? Math.round(((Date.parse(b) - Date.parse(a)) / 60000) * 10) / 10 : undefined);
  const round = (ms) => Math.round((ms / 60000) * 10) / 10;
  return {
    turns,
    calls,
    tools,
    bash,
    minutes: minutes(first, last),
    activeMinutes: round(active),
    gaps,
    tokens: total,
    orientation: firstEdit
      ? { minutes: round(activeAtFirstEdit), calls: callsAtFirstEdit, tokens: tokensAtFirstEdit }
      : undefined,
    first,
    last,
  };
}

export function readJsonl(file) {
  return fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((s) => {
      try {
        return JSON.parse(s);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

if (file && path.basename(process.argv[1] ?? '') === 'trascrizione.mjs') {
  const main = measure(readJsonl(file));
  const dir = file.replace(/\.jsonl$/, '');
  const subs = [];
  const subDir = path.join(dir, 'subagents');
  if (fs.existsSync(subDir)) {
    for (const f of fs.readdirSync(subDir).filter((f) => f.endsWith('.jsonl'))) {
      subs.push({ file: f, ...measure(readJsonl(path.join(subDir, f))) });
    }
  }
  if (asJson) console.log(JSON.stringify({ main, subs }, null, 2));
  else {
    const k = (n) => (n / 1000).toFixed(0) + 'k';
    const line = (name, r) =>
      `${name}: ${r.minutes} min (attivi ${r.activeMinutes}, pause ${JSON.stringify(r.gaps)}), ${r.turns} turni, ${r.calls} chiamate ${JSON.stringify(r.tools)} bash ${JSON.stringify(r.bash)}; token in ${k(r.tokens.input)} cw ${k(r.tokens.cacheWrite)} cr ${k(r.tokens.cacheRead)} out ${k(r.tokens.output)}` +
      (r.orientation
        ? `; orientamento ${r.orientation.minutes} min, ${r.orientation.calls} chiamate, cr ${k(r.orientation.tokens.cacheRead)} cw ${k(r.orientation.tokens.cacheWrite)} out ${k(r.orientation.tokens.output)}`
        : '');
    console.log(line('principale', main));
    for (const s of subs) console.log(line('  sub ' + s.file, s));
  }
}
