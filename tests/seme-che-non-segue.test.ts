// What of the seed a universe does not follow any more (T772, ADR-0423): the list from the hashes of `seed.json`, the same the study counted on
// the six copies; taking a file back from the seed, only the master and never what says which world this is; no base module is of the example
// world, and one that is missing or broken is a fault with its name.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../src/kernel/ai/mock';
import { bundledFiles } from '../src/kernel/bundle';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { baseModules, driftOf, fromSeed, heldFromSeed, seedDrift, seedPrintsOf, seedRows } from '../src/kernel/seeddrift';
import type { FileMap } from '../src/kernel/types';
import { SEED_FILE, seedHashes, upgradeFromSeed } from '../src/kernel/universes';
import { KERNEL_VERSION } from '../src/kernel/version';

const WORK = 'modules/sys.work/logic.lua';
const WORK_MANIFEST = 'modules/sys.work/manifest.json';

/** A universe born from a seed: its files and their hashes, and it says this kernel. */
const born = (seed: FileMap = bundledFiles): FileMap => ({ ...seed, 'universe.json': JSON.stringify({ ...JSON.parse(seed['universe.json']), kernel: KERNEL_VERSION }, null, 2) + '\n', [SEED_FILE]: JSON.stringify(seedHashes(seed), null, 1) + '\n' });
const without = (files: FileMap, prefix: string): FileMap => Object.fromEntries(Object.entries(files).filter(([p]) => !p.startsWith(prefix)));
const boot = (files: FileMap, seed: FileMap | undefined = bundledFiles) => Kernel.boot({ files, seed, store: memoryStore(), ai: new MockAiModels() });
const seedFaults = (k: Kernel) => k.faults.list().filter((f) => f.key.startsWith('seed:'));

describe("l'elenco di ciò che non segue più (T772)", () => {
  it('sulle sei copie è quello di confine-seme.ts', () => {
    // The hashes of the files that differ and the lists as the script counted them (`--fissa`): [taken from the seed, the universe's now, the seed's today].
    const copies = JSON.parse(readFileSync('tests/fixtures/seme-che-non-segue.json', 'utf8')) as Record<string, { files: Record<string, [string, string | null, string | null]>; same: number; rewritten: string[]; deleted: string[]; behind: string[] }>;
    expect(Object.keys(copies)).toEqual(['astra', 'aurora', 'neapolis', 'orichalcum', 'sidera', 'thalassa']);
    for (const [name, c] of Object.entries(copies)) {
      const column = (i: number) => Object.fromEntries(Object.entries(c.files).flatMap(([p, h]) => (h[i] === null ? [] : [[p, h[i] as string]])));
      // Those the universe left as they were follow, changed or not by the seed.
      const kept = Object.fromEntries(Array.from({ length: c.same }, (_, i) => [`models/uguale-${i}.xml`, 'aa']));
      const d = driftOf({ ...column(0), ...kept }, { ...column(1), ...kept }, { ...column(2), ...Object.fromEntries(Object.keys(kept).map((p, i) => [p, i % 2 ? 'aa' : 'bb'])) });
      expect(d, name).toEqual({ rewritten: c.rewritten, deleted: c.deleted, behind: c.behind });
    }
    // The numbers of the study (§ 1.6).
    expect(Object.values(copies).map((c) => [c.same, c.rewritten.length, c.deleted.length, c.behind.length])).toEqual([[464, 9, 21, 2], [464, 9, 21, 3], [463, 10, 21, 3], [463, 10, 21, 3], [464, 9, 21, 2], [463, 9, 22, 2]]);
  });

  it('un file riscritto resta nell’elenco a ogni caricamento, finché il seme e il mondo non dicono lo stesso', () => {
    const mine: FileMap = { ...born(), [WORK]: `${bundledFiles[WORK]}\n-- mio\n` };
    expect(seedDrift(mine, bundledFiles)).toMatchObject({ rewritten: ['universe.json', WORK].filter((p) => mine[p] !== bundledFiles[p]), behind: [] });
    const next: FileMap = { ...bundledFiles, [WORK]: `${bundledFiles[WORK]}\n-- corretto\n`, 'modules/sys.fire/logic.lua': `${bundledFiles['modules/sys.fire/logic.lua']}\n-- corretto\n` };
    let up = upgradeFromSeed(mine, next).files;
    // Who did not touch its file took the correction; the rewritten one is known to miss it, at this load and at the next ones.
    expect(up['modules/sys.fire/logic.lua']).toBe(next['modules/sys.fire/logic.lua']);
    expect(seedDrift(up, next).behind).toEqual([WORK]);
    const again = upgradeFromSeed(up, next);
    expect(again.changes).toEqual({});
    up = upgradeFromSeed(again.files, next).files;
    expect(seedDrift(up, next).behind).toEqual([WORK]);
    // The seed comes to say what the world says: nothing is missed, and from there it follows.
    const met: FileMap = { ...next, [WORK]: mine[WORK] };
    up = upgradeFromSeed(up, met).files;
    expect(seedPrintsOf(up)[WORK]).toBe(seedHashes(met)[WORK]);
    expect(upgradeFromSeed(up, next).files[WORK]).toBe(next[WORK]);
  });

  it('ciò che il master vede: prima ciò che manca di qualcosa, gli esempi della Genesi solo contati', () => {
    const next: FileMap = { ...bundledFiles, [WORK]: `${bundledFiles[WORK]}\n-- corretto\n` };
    const files = without(without({ ...born(), [WORK]: '-- mio\n', 'prompts/theme.md': 'altro' }, 'modules/items.base/'), 'modules/sys.fire/');
    const v = seedRows(files, next);
    expect(v.examples).toBe(1);
    expect(v.rows[0]).toEqual({ path: WORK, state: 'behind' });
    // A module gone whole is one row, its manifest.
    expect(v.rows[1]).toEqual({ path: 'modules/sys.fire/manifest.json', state: 'deleted' });
    expect(v.rows.find((r) => r.path === 'prompts/theme.md')).toMatchObject({ state: 'rewritten', held: expect.any(String) });
    expect(v.rows.some((r) => r.path.startsWith('modules/items.base/'))).toBe(false);
  });
});

describe('riprendere un file dal seme (T772)', () => {
  it('riscrive il file, la sua impronta, e un modulo che manca torna intero', () => {
    const one = fromSeed({ ...born(), [WORK]: '-- mio\n' }, bundledFiles, WORK);
    expect(one).toMatchObject({ ok: true, paths: [WORK] });
    if (one.ok) expect(Object.keys(one.changes).sort()).toEqual([WORK, SEED_FILE].sort());
    const whole = fromSeed(without(born(), 'modules/sys.work/'), bundledFiles, WORK);
    expect(whole.ok && whole.paths.sort()).toEqual(Object.keys(bundledFiles).filter((p) => p.startsWith('modules/sys.work/')).sort());
  });

  it('un manifest tiene l’aspetto e le voci che sono solo del mondo', () => {
    const p = 'modules/core.player/manifest.json';
    const own = { ...JSON.parse(bundledFiles[p]), description: 'mia', appearance: { look: 'una tuta con la bombola', glyph: '@', color: '#fff' } };
    const got = fromSeed({ ...born(), [p]: JSON.stringify(own) }, bundledFiles, p);
    expect(got.ok && JSON.parse(got.changes[p])).toEqual({ ...JSON.parse(bundledFiles[p]), appearance: own.appearance });
    const r = 'modules/magic.runes/manifest.json';
    const runes = JSON.parse(bundledFiles[r]);
    const mine = { ...runes, runes: { ...runes.runes, 'mia-runa': { name: 'mia', glyph: 'M', color: '#fff' } }, description: 'mia' };
    const back = fromSeed({ ...born(), [r]: JSON.stringify(mine) }, bundledFiles, r);
    expect(back.ok && JSON.parse(back.changes[r])).toEqual({ ...runes, runes: { ...runes.runes, 'mia-runa': mine.runes['mia-runa'] } });
  });

  it('un programma riprende anche la sua voce, le altre restano com’erano', () => {
    const index = JSON.parse(bundledFiles['models/index.json']);
    const [a, b] = Object.keys(index).filter((id) => bundledFiles[`models/${id}.xml`] !== undefined);
    const mine = { ...index, [a]: { ...index[a], name: 'mio' }, [b]: { ...index[b], name: 'mio' }, solo: { class: 'object', name: 'del mondo' } };
    const got = fromSeed({ ...born(), 'models/index.json': JSON.stringify(mine), [`models/${a}.xml`]: '<one in="B" out="W"/>' }, bundledFiles, `models/${a}.xml`);
    expect(got.ok && JSON.parse(got.changes['models/index.json'])).toEqual({ ...mine, [a]: { ...mine[a], ...index[a] } });
  });

  it('ciò che dice quale mondo è non si riprende, né gli esempi tolti, né ciò che il seme non ha', () => {
    const files = { ...without(born(), 'modules/items.base/'), 'world/style.md': 'mio', 'prompts/theme.md': 'mio', 'models/index.json': '{}', 'modules/world.layouts/manifest.json': '{}', 'modules/world.stamps/manifest.json': '{}', 'modules/world.terrain/manifest.json': '{}', 'modules/bricks.neapolis/manifest.json': '{}' };
    for (const p of ['universe.json', 'world/style.md', 'prompts/theme.md', 'models/index.json', 'modules/world.layouts/manifest.json', 'modules/world.stamps/manifest.json', 'modules/world.terrain/manifest.json', 'modules/bricks.neapolis/manifest.json', 'modules/items.base/manifest.json', 'modules/sys.work/manifest.json', 'models/mai.xml', '__proto__', 'constructor', '../universe.json', ''])
      expect(heldFromSeed(files, bundledFiles, p), p).toEqual(expect.any(String));
    // The lands are taken back when there are none left: nothing of the world is lost.
    expect(heldFromSeed(without(born(), 'modules/world.terrain/'), bundledFiles, 'modules/world.terrain/manifest.json')).toBeUndefined();
  });

  it('nel mondo: un commit del kernel, e da lì il file segue di nuovo', async () => {
    const k = await boot({ ...born(), [WORK]: `${bundledFiles[WORK]}\n-- mio\n` });
    expect(k.seedView()?.rows.map((r) => r.path)).toContain(WORK);
    const r = await k.takeFromSeed(WORK);
    expect(r).toMatchObject({ ok: true, commit: k.repo.head().id });
    expect(k.repo.head()).toMatchObject({ author: 'kernel', message: `il master riprende dal seme: ${WORK}` });
    expect(k.repo.head().files[WORK]).toBe(bundledFiles[WORK]);
    expect(k.seedView()?.rows.map((x) => x.path)).not.toContain(WORK);
    const next = { ...bundledFiles, [WORK]: `${bundledFiles[WORK]}\n-- corretto\n` };
    expect(upgradeFromSeed(k.repo.head().files, next).files[WORK]).toBe(next[WORK]);
    expect(await k.takeFromSeed(WORK)).toMatchObject({ ok: false });
    expect(await k.takeFromSeed('universe.json')).toMatchObject({ ok: false });
  }, 60_000);

  it('un universo che si legge soltanto non riprende niente e non ha elenco', async () => {
    const files: FileMap = { ...born(), [WORK]: '-- mio\n' };
    files['universe.json'] = JSON.stringify({ ...JSON.parse(files['universe.json']), kernel: '9.9.0', kernels: { from: '9.9' } });
    const k = await boot(without(files, 'modules/sys.fire/'));
    expect(k.readOnly()).toBeDefined();
    expect(k.seedView()).toBeUndefined();
    expect(seedFaults(k)).toEqual([]);
    expect(await k.takeFromSeed(WORK)).toMatchObject({ ok: false, reason: expect.stringMatching(/si legge soltanto/) });
  }, 60_000);
});

describe('i moduli di base (T772)', () => {
  it('nessuno ha un `origin`; ciò che ne ha uno è un esempio, e il kernel non ci conta', () => {
    // What the kernel looks for by its kind or by its id, and the data it derives the world from: never of the example world.
    const mustBeBase = (m: Record<string, any>) => ['system', 'generator', 'player'].includes(m.kind) || /^(core|sys|job|magic|runes|world|bricks|lib)\./.test(m.id) || ['jobs', 'tiles', 'layouts', 'stamps', 'bricks', 'precincts', 'delves', 'netPremises', 'society', 'themes', 'timeless', 'rides', 'furniture', 'rooms'].some((f) => m[f] !== undefined) || m.tags?.includes('stock-animal');
    const base = new Set(baseModules(bundledFiles).map((m) => m.id));
    let seen = 0;
    for (const [p, src] of Object.entries(bundledFiles)) {
      if (!/^modules\/[^/]+\/manifest\.json$/.test(p)) continue;
      const m = JSON.parse(src);
      seen++;
      if (mustBeBase(m)) expect(m.origin, m.id).toBeUndefined();
      else expect(m.origin, m.id).toBe('esempio');
      expect(base.has(m.id), m.id).toBe(m.origin === undefined);
    }
    expect(seen).toBeGreaterThan(50);
    expect([...base]).toEqual(expect.arrayContaining(['sys.work', 'core.player', 'world.terrain', 'world.precincts', 'bricks.neapolis']));
  });

  it('il mondo intero non ha guasti del seme; senza `sys.work` c’è il suo, e riprenderlo lo chiude', async () => {
    const whole = await boot(born());
    expect(seedFaults(whole)).toEqual([]);
    const k = await boot(without(born(), 'modules/sys.work/'));
    expect(seedFaults(k).map((f) => f.key)).toEqual(['seed:sys.work']);
    expect(k.faults.get('seed:sys.work')!.message).toMatch(/manca/);
    // It holds back no commit: what is missing is not a state that is not valid.
    expect(k.saveFile('modules/sys.fire/logic.lua', `${bundledFiles['modules/sys.fire/logic.lua']}\n-- mio\n`)).toMatchObject({ committed: true });
    expect(await k.takeFromSeed(WORK_MANIFEST)).toMatchObject({ ok: true });
    expect(k.modules.has('sys.work')).toBe(true);
    expect(k.files[WORK]).toBe(bundledFiles[WORK]);
    expect(seedFaults(k)).toEqual([]);
    // Without a seed (a test, the bench) nothing is said.
    const bare = await Kernel.boot({ files: without(born(), 'modules/sys.work/'), store: memoryStore(), ai: new MockAiModels() });
    expect([seedFaults(bare), bare.seedView()]).toEqual([[], undefined]);
  }, 120_000);

  it('uno guasto ha lo stesso guasto col motivo, anche col manifest illeggibile; un altro guasto non impedisce di riprenderlo', async () => {
    const k = await boot(born());
    k.saveFile(WORK, 'questo non è lua (', true);
    k.saveFile('modules/sys.fire/logic.lua', 'nemmeno questo (', true);
    expect(seedFaults(k).map((f) => f.key).sort()).toEqual(['seed:sys.fire', 'seed:sys.work']);
    expect(k.faults.get('seed:sys.work')!.message).toMatch(/è guasto/);
    expect(await k.takeFromSeed(WORK)).toMatchObject({ ok: true });
    expect(k.faults.has('seed:sys.work')).toBe(false);
    k.saveFile(WORK_MANIFEST, '{ rotto', true);
    expect(k.faults.has('seed:sys.work')).toBe(true);
    expect(await k.takeFromSeed(WORK_MANIFEST)).toMatchObject({ ok: true });
    expect(seedFaults(k).map((f) => f.key)).toEqual(['seed:sys.fire']);
    // The other one, written without a commit, stays out of this one.
    expect(k.repo.head().files['modules/sys.fire/logic.lua']).toBe(bundledFiles['modules/sys.fire/logic.lua']);
    expect(k.repo.head().files[WORK]).toBe(bundledFiles[WORK]);
    expect(k.repo.head().files[WORK_MANIFEST]).toBe(bundledFiles[WORK_MANIFEST]);
  }, 60_000);

  it('se il mondo si romperebbe resta com’era', async () => {
    const seed = { ...bundledFiles, [WORK]: 'un seme guasto (' };
    const mine = `${bundledFiles[WORK]}\n-- mio\n`;
    const k = await boot({ ...born(), [WORK]: mine }, seed);
    const head = k.repo.head().id;
    expect(await k.takeFromSeed(WORK)).toMatchObject({ ok: false, reason: expect.stringMatching(/si romperebbe/) });
    expect(k.files[WORK]).toBe(mine);
    expect(k.repo.head().id).toBe(head);
    expect(seedFaults(k)).toEqual([]);
  }, 60_000);
});
