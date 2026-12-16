// T708 (ADR-0385): the regeneration of the hydrography (`npm run genera -- <universo> --rigenera idrografia`, D1 D of T698). Every sheet
// written that no place was laid from is made again by this kernel; a sheet a place with the mark lies on (or beside) is kept, and so is a
// sheet a kept one takes its rivers from; the sheets under the land planned so far are made where none is written (a universe of before
// gets its hydrography before anyone opens it, with the seen land as a wall). Nothing laid changes (criterion 16), nothing is committed by
// the kernel; the command commits once, with its tag of before, and calls no model.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MockAiModels } from '../src/kernel/ai/mock';
import { MemoryChunks } from '../src/kernel/chunks';
import { emptyUsage, type AiModels, type TextCall } from '../src/kernel/ai/models';
import type { WeeklyUsage } from '../src/kernel/deferred';
import { exitsOf, frameOf, parseSheet, sheetErrors, sheetPath, SHEET_PLACES } from '../src/kernel/hydro';
import { beforeTag } from '../src/kernel/regenerate';
import { generateUniverse, parseArgs, regenerateUniverse } from '../tools/generazione/genera';
import { worldFiles } from './idrografia-criteri';
import { laid, wateredWorld } from './idrografia-mondo';

const SEED = 1337;
const models = () => {
  const ai = new MockAiModels();
  ai.latency = 0;
  return ai;
};

describe('la rigenerazione dell’idrografia nel kernel', () => {
  it('un foglio senza luoghi si rifà uguale; uno scritto male si rifà come lo fa il kernel; uno con un luogo col segno resta, e con lui quello da cui prende i fiumi', async () => {
    const k = await wateredWorld('hills', SEED);
    k.repo.write('world/prova.md', 'la Genesi\n');
    k.repo.commit('genesi: un mondo delle colline', 'agent');
    const first = k.ensureHydroSheet(0, 0, 0)!;
    expect(exitsOf(first, 1).length).toBeGreaterThan(0);
    const second = k.ensureHydroSheet(0, 1, 0)!;
    // The second takes the rivers that leave the first eastward.
    expect(second.inflows.some((w) => w.side === 0)).toBe(true);
    const texts = { a: k.files[sheetPath(0, 0, 0)]!, b: k.files[sheetPath(0, 1, 0)]! };
    const atlas = k.files['world/atlas.json'];

    // No place laid: both made again, equal; nothing changes, not even the atlas.
    const equal = await k.regenerateHydro();
    expect(equal.reason).toBeUndefined();
    expect(equal.same).toEqual(['0_0_0', '0_1_0']);
    expect(equal.remade).toEqual([]);
    expect(equal.kept).toEqual([]);
    expect(equal.changes).toEqual({});
    expect(k.files['world/atlas.json']).toBe(atlas);

    // A sheet written wrong (another world's): made again as the kernel makes it, its waters in the atlas again.
    const other = await wateredWorld('hills', 2024);
    other.ensureHydroSheet(0, 0, 0);
    const wrong = other.ensureHydroSheet(0, 1, 0) && other.files[sheetPath(0, 1, 0)]!;
    expect(wrong).not.toBe(texts.b);
    k.files = { ...k.files, [sheetPath(0, 1, 0)]: wrong as string };
    const fixed = await k.regenerateHydro();
    expect(fixed.remade).toEqual(['0_1_0']);
    expect(fixed.same).toEqual(['0_0_0']);
    expect(fixed.changes[sheetPath(0, 1, 0)]).toBe(texts.b);
    expect(k.files[sheetPath(0, 1, 0)]).toBe(texts.b);
    expect(k.repo.working[sheetPath(0, 1, 0)]).toBe(texts.b);

    // A place with the mark on the second: the second stays, and the first too, whose rivers it takes on its western side.
    expect(await k.planAhead(40, 0)).toBe('nuovo');
    expect(k.chunks.get('40,0')!.plan!.hydro).toBe(true);
    const was = laid(k, 40, 0);
    const kept = await k.regenerateHydro();
    expect(kept.kept).toEqual(['0_0_0', '0_1_0']);
    expect(kept.remade).toEqual([]);
    expect(kept.same).toEqual([]);
    expect(kept.changes).toEqual({});
    expect(k.files[sheetPath(0, 0, 0)]).toBe(texts.a);
    expect(await k.reloadPlanned(40, 0)).toBe(true);
    expect(laid(k, 40, 0)).toEqual(was);
  }, 240_000);

  it('un universo di prima: i fogli sotto il visto nascono prima che lo si apra, col visto come un muro; il visto resta com’era; un luogo nuovo col segno li tiene', async () => {
    const store = memoryStore();
    const chunks = new MemoryChunks();
    const born = await Kernel.boot({ files: worldFiles('hills', SEED), store, ai: models(), chunks });
    born.repo.write('world/prova.md', 'la Genesi\n');
    born.repo.commit('genesi: un mondo di prima', 'agent');
    const seen: Array<[number, number]> = [];
    for (let cy = -1; cy <= 1; cy++) for (let cx = -1; cx <= 1; cx++) seen.push([cx, cy]);
    for (const [cx, cy] of seen) expect(await born.planAhead(cx, cy)).toBe('nuovo');
    const was = new Map(seen.map(([cx, cy]) => [`${cx},${cy}`, laid(born, cx, cy)]));
    const files = { ...born.repo.head().files };

    const k = await Kernel.boot({ files, store, ai: models(), chunks });
    expect(k.lateHydro()).toBe(true);
    expect(k.files[sheetPath(0, 0, 0)]).toBeUndefined();
    const r = await k.regenerateHydro();
    expect(r.made).toEqual(['0_0_0']);
    expect(r.remade).toEqual([]);
    expect(Object.keys(r.changes)).toContain(sheetPath(0, 0, 0));
    expect(r.changes['universe.json']).toBeUndefined();
    const sheet = parseSheet(r.changes[sheetPath(0, 0, 0)]!)!;
    expect(sheetErrors(sheet)).toEqual([]);
    const f = frameOf(sheet);
    expect(sheet.seen).toEqual(seen.map(([cx, cy]) => cx - f.px0 + (cy - f.py0) * SHEET_PLACES).sort((a, z) => a - z));
    // Criterion 16: the seen land laid as it was (all of it loaded, as it was when it was compared: the hills level the water by the places loaded).
    for (const [cx, cy] of seen) expect(await k.reloadPlanned(cx, cy)).toBe(true);
    for (const [cx, cy] of seen) {
      expect(k.ofBefore(cx, cy)).toBe(true);
      expect(laid(k, cx, cy), `${cx},${cy}`).toEqual(was.get(`${cx},${cy}`));
    }
    // Again: the seen land is no place with the mark, the sheet is made again equal.
    const again = await k.regenerateHydro();
    expect(again.same).toEqual(['0_0_0']);
    expect(again.changes).toEqual({});
    // A new place beside the seen has the mark: the sheet stays.
    expect(await k.planAhead(2, 0)).toBe('nuovo');
    expect(k.chunks.get('2,0')!.plan!.hydro).toBe(true);
    const held = await k.regenerateHydro();
    expect(held.kept).toEqual(['0_0_0']);
    expect(held.changes).toEqual({});
  }, 240_000);

  it('niente dove non si può: un universo che si legge soltanto, il mondo d’esempio che aspetta la Genesi', async () => {
    const waiting = await Kernel.boot({ files: worldFiles('hills', SEED), store: memoryStore(), ai: models() });
    expect((await waiting.regenerateHydro()).reason).toMatch(/Genesi/);
  });
});

// ------------------------------------------------------------------------------------------------ the command

/** A queue that is not a queue: the offline models answer (only the generation that makes the universe calls them). */
class FakeQueue implements AiModels {
  readonly name = 'abbonamento-claude';
  readonly usage = emptyUsage();
  limits = { text: Infinity };
  onCall?: AiModels['onCall'];
  private mock = models();
  async text(call: TextCall): Promise<string> {
    this.usage.text++;
    return this.mock.text(call);
  }
}
const still = async (): Promise<WeeklyUsage> => ({ usato: 30, reset: '2026-12-19T09:00:00.000Z' });

let dir: string;
const realFetch = globalThis.fetch;
let fetched: string[];
beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'quine-rigenera-idro-'));
  fetched = [];
  vi.stubGlobal('fetch', (url: string | URL | Request, init?: RequestInit) => {
    fetched.push(String(url));
    if (!String(url).startsWith('http://127.0.0.1:')) throw new Error(`fetch fuori dalla macchina: ${String(url)}`);
    return realFetch(url, init);
  });
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
});
const git = (name: string, ...args: string[]) => execFileSync('git', ['-c', 'user.name=prova', '-c', 'user.email=prova@quine', ...args], { cwd: path.join(dir, name), encoding: 'utf8' });

describe('il comando: npm run genera -- <universo> --rigenera idrografia', () => {
  it('le parole: solo --universi, perché non chiama modelli', () => {
    const o = parseArgs(['fiumi', '--rigenera', 'idrografia'], 'H:/x');
    expect(typeof o === 'object' && o.rigenera).toBe('idrografia');
    expect(parseArgs(['fiumi', '--rigenera', 'idrografia', '--universi', 'H:/u'], 'H:/x')).toMatchObject({ rigenera: 'idrografia', dir: path.resolve('H:/u') });
    expect(parseArgs(['fiumi', '--rigenera', 'idrografia', '--tetto', '3'])).toMatch(/solo --universi/);
    expect(beforeTag('idrografia')).toBe('prima-della-rigenerazione-idrografia');
  });

  it('un universo generato offline il cui foglio manca: il foglio torna com’era, un commit del kernel, il tag di prima, nessun modello', async () => {
    const made = await generateUniverse({ name: 'fiumi', dir, queue: new FakeQueue(), weekly: still, luoghi: 1, modelli: 0, brani: 0, libreria: 0 });
    expect(made.esito).toBe('finito');
    const root = path.join(dir, 'fiumi');
    const conf = JSON.parse(readFileSync(path.join(root, 'universe.json'), 'utf8'));
    expect(conf.nature.hydro).toBe(true);
    const file = path.join(root, 'world', 'hydro', '0_0_0.json');
    const sheet = readFileSync(file, 'utf8');
    git('fiumi', 'rm', '-q', 'world/hydro/0_0_0.json');
    git('fiumi', 'commit', '-qm', 'un foglio perso');
    expect(existsSync(file)).toBe(false);
    fetched = [];
    const lines: string[] = [];
    const out = await regenerateUniverse({ name: 'fiumi', dir, mode: 'idrografia', log: (l) => lines.push(l) });
    expect(out).toMatchObject({ esito: 'finito', fatti: ['fatto:0_0_0'] });
    expect(readFileSync(file, 'utf8')).toBe(sheet);
    expect(git('fiumi', 'log', '-1', '--format=%s').trim()).toMatch(/^idrografia rigenerata: nuovi 0_0_0/);
    expect(git('fiumi', 'tag', '--list').split('\n')).toContain('prima-della-rigenerazione-idrografia');
    expect(git('fiumi', 'status', '--porcelain').trim()).toBe('');
    expect(fetched.filter((u) => /gemini|googleapis|openrouter|anthropic|\/api\/coda/.test(u))).toEqual([]);
    expect(lines.some((l) => /fogli tenuti/.test(l))).toBe(true);
    // Again: the sheet has the places of the Genesis on it, it stays; nothing to commit.
    const head = git('fiumi', 'rev-parse', 'HEAD').trim();
    const again = await regenerateUniverse({ name: 'fiumi', dir, mode: 'idrografia' });
    expect(again).toMatchObject({ esito: 'finito', motivo: expect.stringMatching(/niente cambia/), fatti: [] });
    expect(git('fiumi', 'rev-parse', 'HEAD').trim()).toBe(head);
    expect((await regenerateUniverse({ name: 'nessuno', dir, mode: 'idrografia' })).motivo).toMatch(/non esiste/);
  }, 240_000);
});
