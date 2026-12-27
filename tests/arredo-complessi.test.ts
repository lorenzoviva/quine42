// The furniture of the complexes' buildings (T646): a complex the Scenografo has not furnished wears the kernel's rules by the functions of
// its rooms (`complexSeedInterior`), and the Scenografo is still asked for it; with the Scenografo's rules, those. Either way every building
// with a room a rule takes has its pieces, in the rooms of their function: the crop reaches the tower's storeys across its lot, and the
// colours of the furniture fit the 255 letters of a block.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { complexSeedInterior, COMPLEX_SEED_AUTHOR } from '../src/kernel/complexinterior';
import { complexModelId, complexStoreyAt, roomUseAt, type ComplexInfo } from '../src/kernel/complex';
import { Forms, InlineRunner, type FormResult } from '../src/kernel/forms';
import { Kernel } from '../src/kernel/kernel';
import { memoryStore } from '../src/kernel/repo';
import { MemoryChunks } from '../src/kernel/chunks';
import { MockAiModels } from '../src/kernel/ai/mock';
import type { InteriorRule } from '../src/kernel/furnish';
import type { FileMap } from '../src/kernel/types';

const TOWER = complexModelId('neapolis', 'tower');
const BLOCK = complexModelId('neapolis', 'block');

/** The seed's files, the library saying an interior for a complex as `Kernel.setInterior` writes it. */
const withInterior = (model: string, rules: InteriorRule[]): FileMap => {
  const index = JSON.parse(bundledFiles['models/index.json']);
  index[model] = { class: 'structure', size: 'huge', name: 'torre', author: 'kernel', interior: { rules, author: 'prova' } };
  return { ...bundledFiles, 'models/index.json': JSON.stringify(index) };
};

/** The furniture of its rooms: the outdoor things (T834, ADR-0450) are among its pieces, with their `prop`, and stand in no room. */
const indoors = (r: FormResult) => (r.furniture ?? []).filter((it) => !it.prop);

/** Every piece placed, with the function of the room under its middle (`roomUseAt`, as the record says) and its building. */
function placed(r: FormResult): Array<{ id: string; use: string | undefined; building: number; down: boolean; storey: number }> {
  const info = r.complex as ComplexInfo;
  const useAt = roomUseAt(info);
  const bay = 32;
  const buildingAt = new Map(info.record.bays.map((b) => [`${b.at[0]},${b.at[1]}`, b.building]));
  const storeyAt = complexStoreyAt(info);
  return indoors(r).map((it) => {
    const cx = (it.box[0] + it.box[3]) / 2, cy = (it.box[1] + it.box[4]) / 2;
    // In a cellar (T683, ADR-0368): under the ground, no function; the cellar's rule placed it.
    return { id: it.id, use: useAt(cx, cy, it.box[2] + 1), building: buildingAt.get(`${Math.floor(cx / bay)},${Math.floor(cy / bay)}`) ?? -1, down: it.box[2] < (info.under?.base ?? 0), storey: storeyAt(it.box[2]) };
  });
}

describe('le regole del seme per funzione', () => {
  it('scelgono dai nomi della libreria i mobili di ogni funzione, mai le parti né ciò che non c’entra', () => {
    const spec = complexSeedInterior([
      { id: 'letto', name: 'Letto' },
      { id: 'credenza', name: 'Credenza' },
      { id: 'barile', name: 'Barile' },
      { id: 'furniture', name: 'Cassa' },
      { id: 'obj-forno-a-legna', name: 'Forno a legna della bottega' },
      { id: 'obj-armadio-di-noce', name: 'Armadio di noce' },
      { id: 'part-leaf', name: 'Parte: le ante (la madia di prova)' },
      { id: 'fantasy-trono-di-pietra', name: 'Trono di pietra' },
    ])!;
    expect(spec.author).toBe(COMPLEX_SEED_AUTHOR);
    const of = (use: string) => spec.rules.find((r) => r.use === use)?.furniture;
    expect(of('bedroom')).toEqual(['letto', 'obj-armadio-di-noce']);
    expect(of('kitchen')).toEqual(['obj-forno-a-legna', 'credenza']);
    expect(of('storeroom')).toEqual(['barile', 'furniture']);
    expect(of('entrance')).toBeUndefined();
    expect(spec.rules.flatMap((r) => r.furniture)).not.toContain('part-leaf');
    // A throne (T837) is of the great hall of a castle, and of no other room.
    expect(of('great-hall')).toEqual(['fantasy-trono-di-pietra', 'credenza']);
    expect(spec.rules.filter((r) => r.use !== 'great-hall').flatMap((r) => r.furniture)).not.toContain('fantasy-trono-di-pietra');
    expect(complexSeedInterior([{ id: 'sarcofago', name: 'Sarcofago' }])).toBeUndefined();
  });

  it('un complesso senza l’interno dello Scenografo prende quelle del kernel; lo Scenografo resta da chiamare', async () => {
    const forms = new Forms(new InlineRunner());
    forms.load(bundledFiles);
    expect(forms.ownInterior(TOWER)).toBeUndefined();
    expect(forms.interiorSpec(TOWER)?.author).toBe(COMPLEX_SEED_AUTHOR);
    expect(forms.request(TOWER, 1)?.interior).toBeDefined();
    // Any other building keeps waiting for its own (a structure that grows by rules has no rooms with a function).
    expect(forms.interiorSpec('structure')).toBeUndefined();
    const k = await Kernel.boot({ files: bundledFiles, store: memoryStore(), ai: new MockAiModels(), chunks: new MemoryChunks() });
    expect(k.furnishing.wants(TOWER)).toBe(true);
  });
});

describe('gli edifici dei complessi in cui si entra hanno i mobili della loro funzione', () => {
  it('senza le regole dello Scenografo: ogni edificio del blocco con una stanza di una funzione del seme, nei 255 colori', async () => {
    const forms = new Forms(new InlineRunner());
    forms.load(bundledFiles);
    const rules = forms.interiorSpec(BLOCK)!.rules;
    const f = await forms.settled(BLOCK, 1);
    expect(f?.furnished).toBe(true);
    const r = f!.result!;
    const info = r.complex as ComplexInfo;
    const pieces = placed(r);
    expect(pieces.length).toBeGreaterThan(0);
    for (const p of pieces) {
      // A piece in a cellar (T683): one of the kernel's cellar rule.
      if (p.down) {
        expect(forms.request(BLOCK, 1)!.interior!.rules.find((x) => x.room === 'cellar')?.furniture).toContain(p.id);
        continue;
      }
      const rule = rules.find((x) => x.use === p.use);
      expect(rule, `${p.id} in ${p.use}`).toBeDefined();
      expect(rule!.furniture).toContain(p.id);
    }
    // Every building with a room some rule takes got its pieces (before T646 the last of a block found the letters full and stayed bare).
    const wanted = new Set(info.record.rooms.filter((x) => x.use && rules.some((y) => y.use === x.use)).map((x) => x.building));
    expect(wanted.size).toBeGreaterThan(2);
    expect(new Set(pieces.filter((p) => !p.down).map((p) => p.building))).toEqual(wanted);
    expect(r.grid.alphabet.length).toBeLessThanOrEqual(256);
    // The buildings over a cellar (T724): each is the building of the bay of its cellar's stair, by the record (before, by the boxes: in a
    // block the box of an L-shaped building holds its neighbours', every stair went to the first box, the cellars of the others became
    // earth on their crops and the walk no longer climbed the flights over that well). Its cellar is furnished, and its storeys above
    // the ground where it has rooms a rule takes.
    const groundOf = new Map(info.record.bays.filter((b) => b.at[2] === 0).map((b) => [`${b.at[0]},${b.at[1]}`, b.building]));
    const over = [...new Set((info.under?.stairs ?? []).filter((s) => s.kind === 'cellar').map((s) => groundOf.get(`${s.at[0]},${s.at[1]}`)))];
    expect(over.length).toBeGreaterThan(0);
    let withStoreys = 0;
    for (const k of over) {
      expect(k, 'la scala di una cantina sta in un edificio').toBeGreaterThanOrEqual(0);
      expect(pieces.some((p) => p.down && p.building === k), `la cantina dell'edificio ${k}`).toBe(true);
      if (!info.record.rooms.some((x) => x.building === k && x.storey > 0 && x.use && rules.some((y) => y.use === x.use))) continue;
      withStoreys++;
      expect(pieces.some((p) => !p.down && p.building === k && p.storey > 0), `i piani dell'edificio ${k}`).toBe(true);
    }
    expect(withStoreys).toBeGreaterThan(0);
    // One letter a look: the same piece in two buildings is one colour, and a colour the complex has is its letter.
    const look = (s: string) => JSON.stringify([r.palette[s]?.color, r.palette[s]?.glow ?? null, r.palette[s]?.alpha ?? null]);
    const own = r.grid.alphabet.filter((s) => s >= '' && s < '').map(look);
    const woven = new Set(r.grid.alphabet.filter((s) => s < '' || s >= '').map(look));
    // Its own letters while the block has some left: with its underground (T697, the colours counted before the passes) a block of the seed
    // fills the 255 with its props and facades, and then the furniture takes the nearest colours the complex has.
    expect(own.length > 0 || r.grid.alphabet.length === 256).toBe(true);
    expect(new Set(own).size).toBe(own.length);
    expect(own.filter((l) => woven.has(l))).toEqual([]);
  }, 300_000);

  it('con le regole dello Scenografo: le sue, anche ai piani alti della torre, raggiunti dal suo lotto', async () => {
    const forms = new Forms(new InlineRunner());
    forms.load(withInterior(TOWER, [{ use: 'bedroom', furniture: ['credenza'], count: 1 }]));
    expect(forms.ownInterior(TOWER)?.author).toBe('prova');
    const f = await forms.settled(TOWER, 1);
    const r = f!.result!;
    const info = r.complex as ComplexInfo;
    const pieces = placed(r);
    // The Scenografo's rule takes every bedroom; the rooms its rules do not take have the kernel's by function after them (T682).
    const index = JSON.parse(bundledFiles['models/index.json']) as Record<string, { name?: string }>;
    const seed = complexSeedInterior(forms.furniture().map((id) => ({ id, name: index[id]?.name ?? id })))!.rules;
    expect(pieces.filter((p) => p.use === 'bedroom').length).toBeGreaterThan(0);
    const cellar = forms.request(TOWER, 1)!.interior!.rules.find((x) => x.room === 'cellar');
    for (const p of pieces) {
      if (p.down) expect(cellar?.furniture).toContain(p.id);
      else if (p.use === 'bedroom') expect(p.id).toBe('credenza');
      else expect(seed.find((x) => x.use === p.use)?.furniture, `${p.id} in ${p.use}`).toContain(p.id);
    }
    // Its bedrooms are on many storeys: a piece on most of them (the crop of one bay around the tower did not reach its stairs). On its
    // plan (T724) every bay of the tower is of a room with a function, three times the rooms of before: the most a building's furnishing
    // tries (`FURNISH_CAPS`) is reached before its last storeys (the furniture by unit is C5's), so more than half of them, not all but one.
    const storeys = new Set(info.record.rooms.filter((x) => x.use === 'bedroom').map((x) => x.storey));
    const reached = new Set(indoors(r).map((it) => Math.floor((it.box[2] + 1 - (info.under?.base ?? 0)) / info.storey)));
    expect(storeys.size).toBeGreaterThan(3);
    expect(reached.size).toBeGreaterThan(storeys.size / 2);
    expect(Math.max(...reached)).toBeGreaterThanOrEqual(4);
  }, 300_000);
});
