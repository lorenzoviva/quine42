import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

type CdpModule = {
  sweepTempDirs(opts?: { dir?: string; maxAgeMs?: number; nowMs?: number }): { removed: string[]; kept: string[] };
  closeBrowser(opts?: {
    page?: { close?: () => void };
    proc?: unknown;
    dir?: string;
    rm?: typeof fs.rmSync;
    warn?: (msg: string) => void;
    maxRetries?: number;
    retryDelay?: number;
    exitTimeoutMs?: number;
  }): Promise<boolean>;
  launch: (...args: unknown[]) => Promise<unknown>;
};

let cdp: CdpModule;
const dirs: string[] = [];
const children: Array<{ kill: (sig?: NodeJS.Signals) => void; exitCode: number | null; once: (ev: string, fn: () => void) => void }> = [];

beforeAll(async () => {
  cdp = (await import(/* @vite-ignore */ pathToFileURL(path.resolve(__dirname, '../tools/vesti/cdp.mjs')).href)) as CdpModule;
});

afterEach(async () => {
  const waits: Promise<void>[] = [];
  for (const c of children.splice(0)) {
    if (c.exitCode === null) {
      waits.push(new Promise((resolve) => { c.once('close', resolve); setTimeout(resolve, 2000); }));
      try {
        c.kill('SIGKILL');
      } catch {
        /* already dead */
      }
    }
  }
  if (waits.length) await Promise.all(waits);
  for (const d of dirs.splice(0)) {
    fs.rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
});

function makeTempBase() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'vesti-cdp-test-'));
  dirs.push(base);
  return base;
}

function setAge(target: string, ageMs: number, nowMs: number) {
  const t = new Date(nowMs - ageMs);
  fs.utimesSync(target, t, t);
}

describe('pulizia e chiusura in tools/vesti/cdp.mjs (T848)', () => {
  it('pulisce solo quine-* ferme da più di 6 ore, tiene recenti, file aperti, altri prefissi e non segue collegamenti', async () => {
    const root = makeTempBase();
    const fakeTmp = path.join(root, 'tmp');
    const outside = path.join(root, 'outside');
    fs.mkdirSync(fakeTmp);
    fs.mkdirSync(outside);
    const keepFile = path.join(outside, 'keep.txt');
    fs.writeFileSync(keepFile, 'intatto');

    const nowMs = Date.now();
    const OLD = 7 * 3_600_000;
    const RECENT = 2 * 3_600_000;

    // 1. Vecchia: va tolta (con file dentro vecchi).
    const oldDir = path.join(fakeTmp, 'quine-vesti-old');
    const oldNested = path.join(oldDir, 'Default');
    fs.mkdirSync(oldNested, { recursive: true });
    const oldFile = path.join(oldNested, 'data.txt');
    fs.writeFileSync(oldFile, 'vecchio');
    setAge(oldFile, OLD, nowMs);
    setAge(oldNested, OLD, nowMs);
    setAge(oldDir, OLD, nowMs);

    // 2. Recente: va tenuta (sia dir recente sia dir vecchia con un file dentro recente).
    const recentDir = path.join(fakeTmp, 'quine-vesti-recent');
    fs.mkdirSync(recentDir);
    setAge(recentDir, RECENT, nowMs);

    const oldParentRecentInner = path.join(fakeTmp, 'quine-vesti-active-inner');
    fs.mkdirSync(oldParentRecentInner);
    const freshFile = path.join(oldParentRecentInner, 'fresh.txt');
    fs.writeFileSync(freshFile, 'vivo');
    setAge(freshFile, RECENT, nowMs);
    setAge(oldParentRecentInner, OLD, nowMs);

    // 3. Vecchia con un file aperto da un altro processo: tenuta e nessun errore.
    const openDir = path.join(fakeTmp, 'quine-vesti-open');
    fs.mkdirSync(path.join(openDir, 'sub'), { recursive: true });
    const heldFile = path.join(openDir, 'sub', 'held.lock');
    fs.writeFileSync(heldFile, 'lock');
    setAge(heldFile, OLD, nowMs);
    setAge(path.join(openDir, 'sub'), OLD, nowMs);
    setAge(openDir, OLD, nowMs);

    const holder = spawn(
      process.execPath,
      ['-e', 'const fs=require("fs"); fs.openSync(process.argv[1], "r+"); console.log("ready"); setInterval(()=>{},1000);', heldFile],
      { cwd: openDir, stdio: ['ignore', 'pipe', 'inherit'] },
    );
    children.push(holder);
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout avvio processo')), 5000);
      holder.stdout!.once('data', () => { clearTimeout(timer); resolve(); });
    });

    // 4. Altro prefisso e file semplice: tenuti anche se vecchi.
    const otherPrefix = path.join(fakeTmp, 'other-old');
    const underscorePrefix = path.join(fakeTmp, 'quine_old');
    const plainFile = path.join(fakeTmp, 'quine-file.txt');
    fs.mkdirSync(otherPrefix);
    fs.mkdirSync(underscorePrefix);
    fs.writeFileSync(plainFile, 'file');
    for (const p of [otherPrefix, underscorePrefix, plainFile]) setAge(p, OLD, nowMs);

    // 5. Collegamenti: né uno chiamato quine-* né uno dentro una cartella vecchia vengono seguiti fuori.
    const linkType = process.platform === 'win32' ? 'junction' : 'dir';
    const topLink = path.join(fakeTmp, 'quine-link');
    fs.symlinkSync(outside, topLink, linkType);

    const dirWithInnerLink = path.join(fakeTmp, 'quine-with-link');
    fs.mkdirSync(dirWithInnerLink);
    const innerLink = path.join(dirWithInnerLink, 'inner');
    fs.symlinkSync(outside, innerLink, linkType);
    fs.lutimesSync(topLink, new Date(nowMs - OLD), new Date(nowMs - OLD));
    fs.lutimesSync(innerLink, new Date(nowMs - OLD), new Date(nowMs - OLD));
    setAge(dirWithInnerLink, OLD, nowMs);
    setAge(keepFile, OLD, nowMs);
    setAge(outside, OLD, nowMs);

    const res = cdp.sweepTempDirs({ dir: fakeTmp, nowMs });

    expect(res.removed.sort()).toEqual(['quine-vesti-old', 'quine-with-link']);
    expect(fs.existsSync(oldDir)).toBe(false);
    expect(fs.existsSync(dirWithInnerLink)).toBe(false);

    expect(fs.existsSync(recentDir)).toBe(true);
    expect(fs.existsSync(oldParentRecentInner)).toBe(true);
    expect(fs.existsSync(openDir)).toBe(true);
    expect(fs.existsSync(heldFile)).toBe(true);
    expect(fs.existsSync(otherPrefix)).toBe(true);
    expect(fs.existsSync(underscorePrefix)).toBe(true);
    expect(fs.existsSync(plainFile)).toBe(true);
    expect(fs.existsSync(topLink)).toBe(true);
    expect(fs.readFileSync(keepFile, 'utf8')).toBe('intatto');
  });

  it('la chiusura aspetta Chrome, riprova a togliere la cartella e segnala in una riga se non ci riesce', async () => {
    const root = makeTempBase();
    const profileDir = path.join(root, 'quine-vesti-close');
    fs.mkdirSync(profileDir);
    const lockFile = path.join(profileDir, 'held.txt');
    fs.writeFileSync(lockFile, 'busy');

    // Processo padre (`proc`) + nipote che rilascia la cartella 350 ms dopo la morte del padre:
    // `closeBrowser` deve aspettare l'uscita di `proc` e poi riprovare con `maxRetries` e `retryDelay`.
    const marker = path.join(root, 'grandchild.pid');
    const parent = spawn(
      process.execPath,
      [
        '-e',
        `const { spawn } = require('node:child_process');
         const fs = require('node:fs');
         const child = spawn(process.execPath, ['-e', 'setTimeout(() => process.exit(0), 450);'], { cwd: process.argv[1], detached: true, stdio: 'ignore' });
         child.unref();
         fs.writeFileSync(process.argv[2], String(child.pid));
         setInterval(() => {}, 1000);`,
        profileDir,
        marker,
      ],
      { stdio: 'ignore' },
    );
    children.push(parent);
    for (let i = 0; i < 50 && !fs.existsSync(marker); i++) await new Promise((r) => setTimeout(r, 50));
    expect(fs.existsSync(marker)).toBe(true);

    let pageClosed = false;
    const ok = await cdp.closeBrowser({
      page: { close: () => { pageClosed = true; } },
      proc: parent,
      dir: profileDir,
      maxRetries: 15,
      retryDelay: 100,
    });
    expect(pageClosed).toBe(true);
    expect(ok).toBe(true);
    expect(parent.exitCode !== null || parent.signalCode !== null).toBe(true);
    expect(fs.existsSync(profileDir)).toBe(false);

    // Se la cartella resta bloccata dopo i tentativi, segnala in una riga senza lanciare eccezioni.
    const stuckDir = path.join(root, 'quine-vesti-stuck');
    fs.mkdirSync(stuckDir);
    const stuckHolder = spawn(process.execPath, ['-e', 'console.log("ready"); setInterval(()=>{},1000);'], {
      cwd: stuckDir,
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    children.push(stuckHolder);
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout processo stuck')), 5000);
      stuckHolder.stdout!.once('data', () => { clearTimeout(timer); resolve(); });
    });

    const warnings: string[] = [];
    const failedOk = await cdp.closeBrowser({
      dir: stuckDir,
      maxRetries: 1,
      retryDelay: 10,
      warn: (m) => warnings.push(m),
    });
    expect(failedOk).toBe(false);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).not.toContain('\n');
    expect(warnings[0]).toContain(stuckDir);
  });

  it('launch chiama sweepTempDirs prima di partire', () => {
    const src = fs.readFileSync(path.resolve(__dirname, '../tools/vesti/cdp.mjs'), 'utf8');
    const launchStart = src.indexOf('export async function launch(');
    const mkdtempAt = src.indexOf("mkdtempSync(path.join(os.tmpdir(), 'quine-vesti-'))", launchStart);
    const sweepAt = src.indexOf('sweepTempDirs()', launchStart);
    expect(sweepAt).toBeGreaterThan(launchStart);
    expect(sweepAt).toBeLessThan(mkdtempAt);
  });
});
