// V-058 (T658, ADR-0340): the process of forms beside each world. It writes only in its universe's folder of forms, the world only reads it,
// neither may start a thread or a process (under Node's permission model a thread started with flags of its own would have the disk); what
// crosses the channel is a name the world checks, or bytes it validates; the server passes on only `make` from the world and only `made` from
// the process of forms, rewritten from its fields.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { formsFlags, worldFlags, WorldHost } from '../../server/worldHost';
import { decodeForm, diskForms, encodeForm } from '../../src/session/formsDisk';
import { readMade } from '../../src/session/formsProcess';
import { runForm } from '../../src/kernel/forms';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'quine-forme-v058-'));
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));
const FAKE = path.resolve('tests/sicurezza/fixtures/mondo-finto.mjs');
const FAST = { notice: 300, kill: 1500, boot: 60000, healthy: 100000, call: 3000, deaths: 4 };
const permission = process.allowedNodeEnvironmentFlags.has('--permission');

const until = async (what: () => unknown, ms = 15000, label = 'attesa') => {
  const end = Date.now() + ms;
  for (;;) {
    const v = what();
    if (v) return v;
    if (Date.now() > end) throw new Error(`scaduta: ${label}`);
    await new Promise((r) => setTimeout(r, 20));
  }
};

describe('V-058 il processo delle forme (T658)', () => {
  it.skipIf(!permission)('V-058 scrive solo nella cartella delle forme del suo universo; il mondo la legge soltanto; né l’uno né l’altro ha thread o figli', () => {
    const entry = path.join(tmp, 'programma', 'mondo.mjs');
    const formsDir = path.join(tmp, '.forms', 'uno');
    const forms = formsFlags({ entry, formsDir, memoryMb: 512 });
    const world = worldFlags({ entry, formsDir, ledgerFile: path.join(tmp, '.balances', 'uno.json') });
    const writes = (flags: string[]) => flags.filter((f) => f.startsWith('--allow-fs-write='));
    expect(writes(forms)).toEqual([`--allow-fs-write=${formsDir}${path.sep}*`]);
    expect(writes(world)).toEqual([`--allow-fs-write=${path.join(tmp, '.balances', 'uno.json')}*`]);
    expect(world).toContain(`--allow-fs-read=${formsDir}${path.sep}*`);
    // The folder and what is in it, never a folder whose name starts the same (`uno2`), never one above.
    expect([...forms, ...world].some((f) => f.endsWith(`${formsDir}*`) || f.includes(`${path.join(tmp, '.forms')}${path.sep}*`))).toBe(false);
    for (const f of [...forms, ...world]) expect(f).not.toMatch(/--allow-worker|--allow-child-process|--allow-addons|--allow-wasi/);
    expect(forms).toContain(`--max-old-space-size=512`);
    // Without a folder, nothing to write at all.
    expect(writes(formsFlags({ entry }))).toEqual([]);
  });

  it('V-058 il mondo legge solo un nome di file della sua cartella, e solo ciò che è una forma intera', () => {
    const dir = path.join(tmp, 'cartella');
    const disk = diskForms(dir);
    const q = { xml: '<sequence values="BW" size="4 4 4"><box at="0 0 0" size="2 2 2" color="W"/></sequence>', seed: 1, vpt: 20 };
    expect(disk.write('k', runForm(q))).toBe(true);
    fs.writeFileSync(path.join(tmp, 'fuori.form'), encodeForm(runForm(q)));
    for (const file of ['../fuori', '..\\fuori', path.join(tmp, 'fuori'), 'A'.repeat(64), '', 'k']) expect(readMade({ id: 1, file }, disk)).toBeUndefined();
    expect(readMade({ id: 1, data: 'QUJD' })).toBeUndefined();
    // Sides past the engine's limits, or that do not add up to the cells: not read.
    const whole = encodeForm(runForm(q));
    const head = JSON.parse(whole.toString('utf8', 4, 4 + whole.readUInt32LE(0)));
    const lie = (patch: Record<string, unknown>) => {
      const h = Buffer.from(JSON.stringify({ ...head, ...patch }));
      const size = Buffer.alloc(4);
      size.writeUInt32LE(h.length);
      return Buffer.concat([size, h, whole.subarray(4 + whole.readUInt32LE(0))]);
    };
    expect(decodeForm(lie({}))).toBeDefined();
    expect(decodeForm(lie({ X: 1e9, Y: 1, Z: 1 }))).toBeUndefined();
    expect(decodeForm(lie({ X: head.X + 1 }))).toBeUndefined();
    expect(decodeForm(lie({ alphabet: [1, 2] }))).toBeUndefined();
    expect(decodeForm(lie({ ground: { vpt: 20, base: 0, sizes: { foot: 9e9 } } }))).toBeUndefined();
  });

  it('V-058 il server passa solo make dal mondo e solo made dal processo delle forme, riscritto dai suoi campi; se muore, il mondo lo sa', async () => {
    const h = new WorldHost({ name: 'finto', base: 'http://localhost:1', internal: 'x', entry: FAKE, entryArgs: ['pronto'], reads: [], times: FAST });
    try {
      expect(await h.start()).toEqual({ ok: true });
      const child = (h as unknown as { child: { send(m: unknown): void; on(e: string, f: (m: never) => void): void } }).child;
      const seen: Array<Record<string, unknown>> = [];
      child.on('message', (m: never) => {
        const x = m as { t: string; m: Record<string, unknown> };
        if (x.t === 'visto-forme') seen.push(x.m);
      });
      // What the world says it made is no answer of anybody's: it goes nowhere.
      child.send({ t: 'sonda-finta' });
      child.send({ t: 'sonda-fai', id: 1, q: { model: 'nome', xml: '', seed: 1, vpt: 20 } });
      child.send({ t: 'sonda-fai', id: 2, q: { model: 'byte', xml: '', seed: 1, vpt: 20 } });
      child.send({ t: 'sonda-fai', id: 3, q: { model: 'lungo', xml: '', seed: 1, vpt: 20 } });
      // A request with nothing to make is not passed on.
      child.send({ t: 'sonda-fai', id: 4 });
      await until(() => seen.length >= 3, 15000, 'risposte');
      const byId = (id: number) => seen.find((m) => m.id === id)!;
      // A name passes as a name, alone (the world checks it); bytes alone; an error, cut.
      expect(byId(1)).toEqual({ t: 'made', id: 1, file: '../../fuori' });
      expect(byId(2)).toEqual({ t: 'made', id: 2, data: 'QUJD' });
      expect(String(byId(3).error).length).toBe(500);
      expect(seen.some((m) => m.id === 4 || m.file === 'dal mondo')).toBe(false);
      child.send({ t: 'sonda-fai', id: 5, q: { model: 'muori', xml: '', seed: 1, vpt: 20 } });
      await until(() => seen.some((m) => m.t === 'forms-stopped'), 15000, 'fermo');
    } finally {
      await h.stop();
    }
  }, 60_000);

  it('V-058 senza processo delle forme (noForms) il mondo non ne ha e nessuno ne parte', async () => {
    const h = new WorldHost({ name: 'finto', base: 'http://localhost:1', internal: 'x', entry: FAKE, entryArgs: ['pronto'], reads: [], times: FAST, noForms: true });
    try {
      expect(await h.start()).toEqual({ ok: true });
      const child = (h as unknown as { child: { send(m: unknown): void } }).child;
      child.send({ t: 'sonda-fai', id: 1, q: { model: 'byte', xml: '', seed: 1, vpt: 20 } });
      await new Promise((r) => setTimeout(r, 500));
      expect((h as unknown as { forms?: unknown }).forms).toBeUndefined();
    } finally {
      await h.stop();
    }
  }, 30_000);
});

