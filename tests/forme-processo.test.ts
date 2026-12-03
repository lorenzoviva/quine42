// The forms of a world in a process of their own (T658, ADR-0340): a program of MarkovJunior held the world's process 1-6 s at a time (a common house
// 2 s at every opening, a block of a complex 50 s in steps of up to 5), and the steps of who walked waited and came in a burst. The world now asks;
// the process of forms makes, writes in the universe's folder of forms and says the name of the file; the world reads it. A form already in the
// folder is not made again, and the ground of a complex comes made. Offline, with the process of forms in this same thread.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { moduleFiles, complexModules } from '../src/kernel/complex';
import { complexGround, formKey, Forms, groundOfForm, runForm, type FormRequest, type FormResult, type FormRunner } from '../src/kernel/forms';
import { STRUCTURE_VPT } from '../src/mj/classes';
import { decodeForm, diskForms, encodeForm, formName, pruneForms } from '../src/session/formsDisk';
import { MAX_DEATHS, readMade, RemoteForms, serveForms, type FormAnswer, type FormMade, type FormsLink } from '../src/session/formsProcess';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'quine-forme-'));
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

const HOUSE = '<sequence values="BW" size="6 6 6"><box at="1 1 0" size="4 4 4" color="W"/></sequence>';
const house = (seed = 1): FormRequest => ({ xml: HOUSE, seed, vpt: 20, model: 'casetta' });
const aurora = complexModules(bundledFiles).find((m) => m.setting === 'aurora')!;
const lot: FormRequest = { xml: '', seed: 1, vpt: STRUCTURE_VPT, model: 'complex-aurora-lot', complex: { dir: aurora.dir, massing: 'lot', files: moduleFiles(bundledFiles, aurora.dir) } };

/** A process of forms in this thread, on a folder, and a world's link to it; what it made and how many it wrote. */
function pair(dir?: string) {
  const disk = dir ? diskForms(dir) : undefined;
  let written = 0;
  const counting = disk && { ...disk, write: (k: string, r: FormResult) => (written++, disk.write(k, r)) };
  const made: FormMade[] = [];
  const answers: Array<(m: FormAnswer) => void> = [];
  const stops: Array<(why: string) => void> = [];
  const make = serveForms((m) => {
    made.push(m);
    const result = readMade(m, disk);
    queueMicrotask(() => answers.forEach((f) => f(result ? { id: m.id, result } : { id: m.id, error: m.error ?? 'illeggibile' })));
  }, counting);
  const link: FormsLink = { ask: (m) => queueMicrotask(() => make(m)), onAnswer: (f) => void answers.push(f), onStop: (f) => void stops.push(f) };
  return { link, made, written: () => written, stop: (why: string) => stops.forEach((f) => f(why)) };
}

const never: FormRunner & { idle(): Promise<void> } = { run: () => Promise.reject(new Error('il mondo non fa forme da sé')), idle: async () => undefined };

describe('il processo delle forme (T658)', () => {
  it('la forma chiesta arriva dalla cartella, uguale a quella fatta nel mondo; chiesta di nuovo non si rifà', async () => {
    const dir = path.join(tmp, 'una');
    const p = pair(dir);
    const forms = new RemoteForms(() => p.link, never);
    const got = await forms.run(house());
    const here = runForm(house());
    expect(Buffer.from(got.grid.cells).equals(Buffer.from(here.grid.cells))).toBe(true);
    expect(p.made[0]!.file).toBe(formName(formKey(house())));
    expect(fs.existsSync(path.join(dir, `${p.made[0]!.file}.form`))).toBe(true);
    // A world that opens again: another process of forms on the same folder finds it, and writes nothing.
    const again = pair(dir);
    const second = await new RemoteForms(() => again.link, never).run(house());
    expect(again.written()).toBe(0);
    expect(again.made[0]!.file).toBe(p.made[0]!.file);
    expect(Buffer.from(second.grid.cells).equals(Buffer.from(here.grid.cells))).toBe(true);
  });

  it('senza cartella la forma torna coi suoi byte; il mondo legge solo un nome di file, mai un percorso', async () => {
    const p = pair();
    const got = await new RemoteForms(() => p.link, never).run(house(2));
    expect(p.made[0]!.data).toBeTypeOf('string');
    expect(Buffer.from(got.grid.cells).equals(Buffer.from(runForm(house(2)).grid.cells))).toBe(true);
    const dir = path.join(tmp, 'nomi');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(tmp, 'fuori.form'), encodeForm(runForm(house())));
    expect(readMade({ id: 1, file: '../fuori' }, diskForms(dir))).toBeUndefined();
    expect(readMade({ id: 1, file: 'a'.repeat(64) }, diskForms(dir))).toBeUndefined();
    expect(readMade({ id: 1 }, diskForms(dir))).toBeUndefined();
  });

  it('il suolo di un complesso arriva fatto, è quello che il kernel calcolerebbe, e Forms lo prende così com’è', async () => {
    const dir = path.join(tmp, 'complesso');
    const p = pair(dir);
    const got = await new RemoteForms(() => p.link, never).run(lot);
    expect(got.ground).toBeDefined();
    const g = got.ground!;
    const base = got.complex?.under?.base ?? 0;
    const want = groundOfForm(got.grid, got.palette, lot.vpt, base < got.grid.Z ? base : 0);
    expect(g.vpt).toBe(lot.vpt);
    expect(Buffer.from(g.floor).equals(Buffer.from(want.floor))).toBe(true);
    expect(Buffer.from(g.levels.z.buffer).equals(Buffer.from(want.levels.z.buffer))).toBe(true);
    expect(Array.from(g.levels.start)).toEqual(Array.from(want.levels.start));
    // Through the disk and back, the same arrays.
    const back = decodeForm(encodeForm(got))!;
    expect(Array.from(back.ground!.levels.start)).toEqual(Array.from(want.levels.start));
    expect(Buffer.from(back.ground!.levels.block).equals(Buffer.from(want.levels.block))).toBe(true);
    // The kernel's forms take it: no ground made again in the world's thread.
    const forms = new Forms({ run: async () => got });
    forms.load(bundledFiles);
    let f = forms.get('complex-aurora-lot', 1);
    for (let i = 0; i < 50 && f?.status !== 'ready'; i++, f = forms.get('complex-aurora-lot', 1)) await new Promise((r) => setTimeout(r, 10));
    expect(f?.status).toBe('ready');
    expect(f!.levels).toBe(g.levels);
    expect(f!.foot).toBe(g.foot);
    // Of another density it is not taken.
    const other = new Forms({ run: async () => ({ ...got, ground: { ...g, vpt: g.vpt + 1 } }) });
    other.load(bundledFiles);
    let o = other.get('complex-aurora-lot', 1);
    for (let i = 0; i < 50 && o?.status !== 'ready'; i++, o = other.get('complex-aurora-lot', 1)) await new Promise((r) => setTimeout(r, 10));
    expect(o!.levels).not.toBe(g.levels);
    expect(Array.from(o!.levels!.start)).toEqual(Array.from(g.levels.start));
    expect(complexGround(house(), runForm(house()))).toBeUndefined();
  }, 120_000);

  it('chi è chiesto mentre si tesse un complesso aspetta un suo passo, non il complesso', async () => {
    const made: FormMade[] = [];
    const turns: Array<() => void> = [];
    const make = serveForms((m) => void made.push(m), undefined, (fn) => void turns.push(fn));
    make({ id: 1, q: lot });
    // The complex begins and takes a step; then a house is asked.
    turns.shift()!();
    turns.shift()!();
    make({ id: 2, q: house(3) });
    let n = 0;
    while (turns.length && n++ < 10_000) turns.shift()!();
    expect(made.map((m) => m.id)).toEqual([2, 1]);
    expect(made.every((m) => typeof m.data === 'string')).toBe(true);
    expect(decodeForm(Buffer.from(made[1]!.data!, 'base64'))?.ground).toBeDefined();
  }, 120_000);

  it('un file rovinato o che non torna non si legge: la forma si rifà', () => {
    const whole = encodeForm({ ...runForm(lot), ground: complexGround(lot, runForm(lot)) });
    expect(decodeForm(whole)?.ground).toBeDefined();
    expect(decodeForm(whole.subarray(0, whole.length - 1))).toBeUndefined();
    expect(decodeForm(Buffer.concat([whole, Buffer.from([0])]))).toBeUndefined();
    const head = whole.readUInt32LE(0);
    const json = JSON.parse(whole.toString('utf8', 4, 4 + head));
    const lie = Buffer.from(JSON.stringify({ ...json, ground: { ...json.ground, sizes: { ...json.ground.sizes, start: json.ground.sizes.start - 4, z: json.ground.sizes.z + 4 } } }));
    const size = Buffer.alloc(4);
    size.writeUInt32LE(lie.length);
    expect(decodeForm(Buffer.concat([size, lie, whole.subarray(4 + head)]))).toBeUndefined();
  }, 120_000);

  it('il processo che si ferma fa fallire la forma che faceva, le altre si richiedono; dopo MAX_DEATHS il mondo le fa da sé', async () => {
    let links = 0;
    const asked: number[] = [];
    let answer: ((m: FormAnswer) => void) | undefined;
    let stop: ((why: string) => void) | undefined;
    const dead: number[] = [];
    const fallback: FormRunner & { idle(): Promise<void> } = { run: async (q) => runForm(q), idle: async () => undefined };
    const forms = new RemoteForms(
      () => {
        links++;
        return { ask: (m) => void asked.push(m.id), onAnswer: (f) => void (answer = f), onStop: (f) => void (stop = f) };
      },
      fallback,
      (_why, n) => void dead.push(n),
    );
    const a = forms.run(house(1));
    const b = forms.run(house(2));
    expect(asked).toEqual([1, 2]);
    stop!('memoria');
    await expect(a).rejects.toThrow(/si è fermato: memoria/);
    // The second asked again of a new one.
    expect(links).toBe(2);
    expect(asked).toEqual([1, 2, 3]);
    answer!({ id: 3, result: runForm(house(2)) });
    await expect(b).resolves.toBeDefined();
    // Each one that stops while making a form: that form fails.
    for (let i = 1; i < MAX_DEATHS; i++) {
      const c = forms.run(house(20 + i));
      stop!('ancora');
      await expect(c).rejects.toThrow(/si è fermato/);
    }
    expect(forms.remote).toBe(false);
    expect(dead).toEqual([1, 2, 3]);
    // From now on the world's own turns.
    await expect(forms.run(house(3))).resolves.toBeDefined();
    expect(links).toBe(MAX_DEATHS);
    await forms.idle();
  });

  it('idle aspetta tutto ciò che è stato chiesto', async () => {
    const p = pair(path.join(tmp, 'idle'));
    const forms = new RemoteForms(() => p.link, never);
    let done = 0;
    for (let s = 1; s <= 3; s++) void forms.run(house(10 + s)).then(() => done++);
    await forms.idle();
    expect(done).toBe(3);
  });

  it('la cartella resta nei suoi limiti: via le altre versioni del motore, i file a metà e i meno usati', () => {
    const base = path.join(tmp, 'limiti');
    const keep = path.join(base, 'motore');
    fs.mkdirSync(path.join(base, 'vecchio'), { recursive: true });
    fs.mkdirSync(keep, { recursive: true });
    fs.writeFileSync(path.join(base, 'vecchio', 'x.form'), 'x');
    fs.writeFileSync(path.join(keep, 'a.form.123.abcd'), 'metà');
    const old = new Date(Date.now() - 60_000);
    for (const [name, size, when] of [['vecchia', 400, old], ['nuova', 400, new Date()]] as const) {
      fs.writeFileSync(path.join(keep, `${name}.form`), Buffer.alloc(size));
      fs.utimesSync(path.join(keep, `${name}.form`), when, when);
    }
    pruneForms(base, 'motore', 500);
    expect(fs.readdirSync(base)).toEqual(['motore']);
    expect(fs.readdirSync(keep)).toEqual(['nuova.form']);
    // A folder that is not there changes nothing and throws nothing.
    expect(() => pruneForms(path.join(tmp, 'nessuna'), 'motore')).not.toThrow();
  });
});
