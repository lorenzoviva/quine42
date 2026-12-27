// A headless Chrome of its own for the skins' tools (T284): never the author's browser or profile, a temporary folder that goes away,
// and the DevTools protocol over a WebSocket of Node. Used by misura.mjs (what the effects cost) and cattura.mjs (screenshots).

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TEMP_PREFIX = 'quine-';
const STALE_MS = 6 * 3_600_000;

/** Checks whether a directory and everything inside it were untouched before `cutoffMs`, without following links. */
function isStaleTree(dirPath, cutoffMs) {
  let entries;
  try {
    const st = fs.lstatSync(dirPath);
    if (st.isSymbolicLink() || !st.isDirectory() || st.mtimeMs >= cutoffMs) return false;
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return false;
  }
  for (const entry of entries) {
    const child = path.join(dirPath, entry.name);
    let st;
    try {
      st = fs.lstatSync(child);
    } catch {
      return false;
    }
    if (st.mtimeMs >= cutoffMs) return false;
    if (st.isSymbolicLink()) continue;
    if (st.isDirectory() && !isStaleTree(child, cutoffMs)) return false;
  }
  return true;
}

/** Removes stale `quine-*` directories in `dir` (untouched for >6h), skipping links, other prefixes, and open folders. */
export function sweepTempDirs({ dir = os.tmpdir(), maxAgeMs = STALE_MS, nowMs = Date.now() } = {}) {
  const base = path.resolve(dir);
  const cutoffMs = nowMs - maxAgeMs;
  const removed = [];
  const kept = [];
  let entries;
  try {
    entries = fs.readdirSync(base, { withFileTypes: true });
  } catch {
    return { removed, kept };
  }
  for (const entry of entries) {
    if (!entry.name.startsWith(TEMP_PREFIX)) continue;
    const fullPath = path.join(base, entry.name);
    if (path.dirname(path.resolve(fullPath)) !== base) continue;
    let st;
    try {
      st = fs.lstatSync(fullPath);
    } catch {
      kept.push(entry.name);
      continue;
    }
    if (st.isSymbolicLink() || !st.isDirectory()) continue;
    if (!isStaleTree(fullPath, cutoffMs)) {
      kept.push(entry.name);
      continue;
    }
    // Atomic rename fails immediately on Windows if any process holds an open handle or cwd inside `fullPath`.
    const probe = path.join(base, `${entry.name}.removing-${process.pid}`);
    try {
      fs.renameSync(fullPath, probe);
    } catch {
      kept.push(entry.name);
      continue;
    }
    try {
      fs.rmSync(probe, { recursive: true, force: true });
      removed.push(entry.name);
    } catch {
      try { fs.renameSync(probe, fullPath); } catch { /* ignore */ }
      kept.push(entry.name);
    }
  }
  return { removed, kept };
}

function waitExit(proc, timeoutMs = 5000) {
  if (!proc || proc.exitCode !== null || proc.signalCode !== null) return Promise.resolve();
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(finish, timeoutMs);
    proc.once('exit', finish);
    proc.once('close', finish);
    proc.once('error', finish);
  });
}

/** Closes the DevTools page, waits for Chrome to exit, and removes the temporary profile directory with retries. */
export async function closeBrowser({
  page,
  proc,
  dir,
  rm = fs.rmSync,
  warn = console.warn,
  maxRetries = 10,
  retryDelay = 200,
  exitTimeoutMs = 5000,
} = {}) {
  try {
    page?.close?.();
  } catch {
    /* already closed */
  }
  if (proc) {
    try {
      proc.kill();
    } catch {
      /* already exited */
    }
    await waitExit(proc, exitTimeoutMs);
    if (proc.exitCode === null && proc.signalCode === null) {
      try {
        proc.kill('SIGKILL');
      } catch {
        /* ignore */
      }
      await waitExit(proc, 1000);
    }
  }
  if (!dir) return true;
  let lastErr;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      await rm(dir, { recursive: true, force: true, maxRetries, retryDelay });
      return true;
    } catch (err) {
      lastErr = err;
      if (attempt < maxRetries && retryDelay > 0) await sleep(retryDelay);
    }
  }
  const msg = lastErr instanceof Error ? lastErr.message : String(lastErr);
  warn(`[cdp] impossibile rimuovere ${dir}: ${msg.replace(/\s+/g, ' ').trim()}`);
  return false;
}

const KNOWN = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

/** The page must be on this machine: these tools never open anything else. */
export function checkLocal(url) {
  const host = new URL(url).hostname;
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(host)) throw new Error('solo una pagina su questa macchina (127.0.0.1 o localhost)');
}

export function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const pending = new Map();
  const listeners = new Map();
  ws.addEventListener('message', (e) => {
    const msg = JSON.parse(String(e.data));
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`${msg.error.message}`));
      else resolve(msg.result);
    } else if (msg.method) for (const f of listeners.get(msg.method) ?? []) f(msg.params);
  });
  const open = new Promise((r) => ws.addEventListener('open', r));
  return {
    open,
    send: (method, params = {}) =>
      new Promise((resolve, reject) => {
        pending.set(++id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      }),
    on: (method, f) => listeners.set(method, [...(listeners.get(method) ?? []), f]),
    off: (method) => listeners.delete(method),
    close: () => ws.close(),
  };
}

/** Starts Chrome and connects to its first page. `flags` are added to the usual ones. */
export async function launch({ chrome = KNOWN.find((p) => fs.existsSync(p)), width = 1920, height = 1080, flags = [] } = {}) {
  if (!chrome) throw new Error('Chrome non trovato: --chrome <percorso>');
  sweepTempDirs();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quine-vesti-'));
  const proc = spawn(
    chrome,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${dir}`,
      `--window-size=${width},${height}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-background-networking',
      '--mute-audio',
      ...flags,
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  let page;
  try {
    const portFile = path.join(dir, 'DevToolsActivePort');
    for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await sleep(100);
    const port = fs.readFileSync(portFile, 'utf8').split('\n')[0].trim();
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
    page = connect(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
    await page.open;
    return {
      page,
      chrome,
      product: version.Browser,
      browserWs: version.webSocketDebuggerUrl,
      close: () => closeBrowser({ page, proc, dir }),
    };
  } catch (err) {
    await closeBrowser({ page, proc, dir });
    throw err;
  }
}

/** Puts on a skin for the site's origin: the browser remembers it, as the picker does. */
export async function wearSkin(page, siteUrl, skin) {
  await page.send('Page.navigate', { url: new URL('/site/notizie.html', siteUrl).href });
  await sleep(1500);
  await page.send('Runtime.evaluate', { expression: `localStorage.setItem('quine:sito:veste', ${JSON.stringify(skin)})` });
}
