// V-078 (T778, ADR-0443): the catalogues of the settings are data a universe has, in a folder the Council may write (`modules/world.*`): the words
// that name a vehicle or a piece of furniture were expressions of the kernel. What must hold: no expression ever comes from a file; the kernel's
// time over a name does not depend on what the file says; what is refused leaves the seed's, whole; what is asked of the Forge, and paid, is a
// sentence within a ceiling and only by the director of the library within its caps; a client gets the words of the rooms alone (rule 8f).

import { describe, expect, it } from 'vitest';
import { MockAiModels } from '../../src/kernel/ai/mock';
import { bundledFiles } from '../../src/kernel/bundle';
import { taskMayWrite } from '../../src/kernel/coefficients';
import { MANIFEST_FIELDS } from '../../src/kernel/contract';
import { isKind, SEED_FURNISHING } from '../../src/kernel/furniture';
import { Kernel } from '../../src/kernel/kernel';
import { memoryStore } from '../../src/kernel/repo';
import { asksRide, isRide, SEED_RIDES, SETTING_RIDES } from '../../src/kernel/rides';
import { furnishingOf, ridesOf, SETTINGS_FIELDS, SETTINGS_LIMITS, WHOLE_FIELDS } from '../../src/kernel/settingsdata';
import { SETTINGS_FILE, SETTINGS_MODULE } from '../../src/kernel/themes';
import { WORD_LIMITS, wordsErrors, type WordsByLanguage } from '../../src/kernel/wordlists';

const SEED = JSON.parse(bundledFiles[SETTINGS_FILE]) as Record<string, any>;
const written = (patch: (m: Record<string, any>) => void): string => {
  const m = structuredClone(SEED);
  patch(m);
  return JSON.stringify(m, null, 2) + '\n';
};
/** What stops the engine of the expressions, and what only means something to it. */
const HOSTILE = ['(a+)+$', '(.*)*x', '^', 'a|b', '[a-z]+', '\\bcarro\\b', 'carro?', '.', '*', 'carro\u0000', '${carro}', '<b>'];

describe('V-078 · i cataloghi delle ambientazioni nei dati', () => {
  it('V-078 una lista ammette solo parole piane: mai un’espressione, in nessun campo', () => {
    for (const bad of HOSTILE)
      for (const field of ['words', 'stems']) expect(wordsErrors({ it: { [field]: [bad] } }, 'w').length, `${field} ${JSON.stringify(bad)}`).toBeGreaterThan(0);
    // No word of the seed is one either, whatever field it is in.
    const said = JSON.stringify([SEED.rides, SEED.furniture, SEED.rooms]);
    for (const m of said.matchAll(/"(?:words|stems)":\[([^\]]*)\]/g)) for (const w of JSON.parse(`[${m[1]}]`)) expect(w).toMatch(/^[\p{Ll}\p{N}]+(?: [\p{Ll}\p{N}]+)*$/u);
  });

  it('V-078 un catalogo rifiutato lascia intero quello del seme, col guasto detto, e niente si chiede alla Fucina', async () => {
    for (const patch of [
      (m: Record<string, any>) => (m.rides.medievale[0].words = { it: { words: ['(a+)+$'] } }),
      (m: Record<string, any>) => (m.furniture.table.words = { it: { stems: ['.*'] } }),
      (m: Record<string, any>) => (m.rooms.bedroom.things = [{ it: { stems: ['(x|x)*'] } }]),
    ]) {
      const files = { ...bundledFiles, [SETTINGS_FILE]: written(patch) };
      const k = await Kernel.boot({ files, seed: bundledFiles, store: memoryStore(), ai: new MockAiModels() });
      expect(k.modules.has(SETTINGS_MODULE)).toBe(false);
      expect(k.faults.list().some((f) => f.key === `seed:${SETTINGS_MODULE}`)).toBe(true);
      expect([ridesOf(files) === SEED_RIDES, furnishingOf(files) === SEED_FURNISHING]).toContain(true);
      for (const by of [...Object.values(ridesOf(files)).flatMap((l) => l.map((r) => r.words)), ...furnishingOf(files).kinds.map((x) => x.words), ...furnishingOf(files).rooms.flatMap((r) => r.things)])
        if (by) expect(wordsErrors(by, 'w')).toEqual([]);
    }
  }, 60_000);

  it('V-078 il tempo su un nome lo tiene il tetto delle liste, non ciò che il file o il nome dicono', () => {
    // The largest catalogue the validator lets in, on the names that cost an expression most.
    const words = (field: 'words' | 'stems'): string[] => Array.from({ length: WORD_LIMITS.entries }, (_, i) => `aaa aaa aaa aa${'a'.repeat(14)}${i}${field}`.toLowerCase());
    const by = Object.fromEntries(['it', 'en', 'fr', 'es'].map((l) => [l, { words: words('words'), stems: words('stems') }])) as WordsByLanguage;
    expect(wordsErrors(by, 'w')).toEqual([]);
    const names = ['a'.repeat(100_000), 'aaa '.repeat(25_000), `${'del '.repeat(25_000)}x`, `${' '.repeat(100_000)}x`, '('.repeat(100_000)];
    const t0 = performance.now();
    for (const name of names) {
      isKind({ words: by }, { id: 'x', name });
      for (const r of SETTING_RIDES.moderno) {
        isRide(r, { name, medium: r.medium });
        asksRide(r, name);
      }
    }
    expect(performance.now() - t0).toBeLessThan(5_000);
  });

  it('V-078 ciò che si chiede alla Fucina ha un tetto, e del Concilio lo scrivono solo i due compiti degli elenchi di un universo', () => {
    const long = { ...bundledFiles, [SETTINGS_FILE]: written((m) => (m.rides.medievale[0].request = 'x'.repeat(SETTINGS_LIMITS.request + 1))) };
    expect(ridesOf(long)).toBe(SEED_RIDES);
    for (const field of Object.keys(SETTINGS_FIELDS) as Array<keyof typeof SETTINGS_FIELDS>) expect(MANIFEST_FIELDS[field].writes, field).toEqual([...((WHOLE_FIELDS as readonly string[]).includes(field) || field === 'whole' ? ['genesis.style', 'library.props'] : []), 'author']);
    // Of what the Council writes for itself, nothing but the environments of a Genesis or of the Cartographer reaches a module of the world.
    expect(taskMayWrite('forge.concept', SETTINGS_FILE)).toBe(false);
    expect(taskMayWrite('content.items', SETTINGS_FILE)).toBe(false);
    // T823: the vehicles, the furniture and the rooms of a universe, by the tasks that write its other lists; nothing else of the world's modules.
    expect(taskMayWrite('library.props', SETTINGS_FILE)).toBe(true);
    expect(taskMayWrite('library.props', 'modules/world.nets/manifest.json')).toBe(false);
  });
});
