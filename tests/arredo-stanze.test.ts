// How much furniture a room of a complex has (T682): in the run 4 of the beta the houses of neapolis's complexes were almost bare even after
// the Scenografo. Where the pieces were lost, and what changed:
//   - a building of a narrow lot is often woven of corridor bays alone (a whole bay walled about with its doors): no room of the record, no
//     function, no piece. Its corridors are rooms now where the storey has none (`furnishingRooms`);
//   - a room took the rule's count whatever its size, the ids at random (two beds, no wardrobe): the count grows with the room (`USE_ROUND`),
//     one of each piece first, and the rounds go room by room so the upper storeys are not left to the caps;
//   - the Scenografo's rules by storey counted the landings of the stairs, and a room no rule of its takes stayed bare: the storeys are the
//     record's (`complexStoreyAt`), and the kernel's rule for the function comes after the Scenografo's;
//   - a block has up to eleven buildings, six were furnished.
// Measured on many seeds with the seed's library (the kernel's rules by function): 1.81 pieces a lived room before, 4.6 after.

import { describe, expect, it } from 'vitest';
import { bundledFiles } from '../src/kernel/bundle';
import { BAY } from '../src/kernel/bricks';
import { complexModelId, complexStoreyAt, furnishingRooms, type ComplexInfo } from '../src/kernel/complex';
import { complexSeedInterior, COMPLEX_FURNISHING } from '../src/kernel/complexinterior';
import { Forms, InlineRunner, walkIn, type FormResult } from '../src/kernel/forms';
import { BAY_KEEP, type InteriorRule } from '../src/kernel/furnish';
import type { FabricRecord } from '../src/kernel/brickfabric';
import type { FileMap } from '../src/kernel/types';

/** The functions a room is lived in: where a body expects furniture. */
const LIVED = new Set(['living', 'bedroom', 'kitchen', 'shop', 'hotel-room', 'tavern', 'bar', 'saloon', 'dining-hall']);

/** The pieces in every room of the record, by the bay under the middle of each piece and its storey. */
function perRoom(r: FormResult): { info: ComplexInfo; count: number[]; pieces: Array<{ id: string; room: number | undefined; storey: number }> } {
  const info = r.complex as ComplexInfo;
  const storeyAt = complexStoreyAt(info);
  const roomOf = new Map<string, number>();
  info.record.rooms.forEach((x, n) => x.bays.forEach(([a, b, c]) => roomOf.set(`${a},${b},${c}`, n)));
  const count = new Array(info.record.rooms.length).fill(0);
  const pieces = (r.furniture ?? []).map((it) => {
    const cx = (it.box[0] + it.box[3]) / 2, cy = (it.box[1] + it.box[4]) / 2, storey = storeyAt(it.box[2]);
    const room = roomOf.get(`${Math.floor(cx / BAY)},${Math.floor(cy / BAY)},${storey}`);
    if (room !== undefined) count[room]++;
    return { id: it.id, room, storey };
  });
  return { info, count, pieces };
}

describe('le stanze dei complessi si arredano tutte (T682)', () => {
  it('le regole del seme danno a una stanza prima un mobile di ogni cosa che la sua funzione chiede', () => {
    const spec = complexSeedInterior([
      { id: 'letto', name: 'Letto' },
      { id: 'branda', name: 'Branda da campo' },
      { id: 'obj-armadio', name: 'Armadio' },
      { id: 'forno', name: 'Forno' },
      { id: 'tavolo', name: 'Tavolo' },
      { id: 'credenza', name: 'Credenza' },
    ])!;
    const of = (use: string) => spec.rules.find((r) => r.use === use);
    expect(of('bedroom')?.furniture).toEqual(['letto', 'obj-armadio', 'branda']);
    expect(of('kitchen')?.furniture).toEqual(['forno', 'credenza', 'tavolo']);
    expect(of('kitchen')?.count).toBe(3);
  });

  it('i corridoi di un piano senza stanze prendono le funzioni che l’edificio darebbe lì; dove il piano ha stanze restano passaggi', () => {
    const bay = (x: number, y: number, z: number, building: number, tags: string[], room?: number) => ({ at: [x, y, z] as [number, number, number], brick: tags[0], cell: 'a', t: 0, tags, building, ...(room !== undefined ? { room } : {}) });
    const record: FabricRecord = {
      bays: [
        // A dwelling with its living room on the ground, a corridor beside it, and an upper storey of three corridor bays.
        bay(0, 0, 0, 0, ['room'], 0), bay(1, 0, 0, 0, ['corridor']),
        bay(0, 0, 1, 0, ['corridor']), bay(1, 0, 1, 0, ['corridor']), bay(2, 0, 1, 0, ['corridor']),
        // A dwelling of corridors alone, one storey: its door bay is the entrance.
        bay(4, 0, 0, 1, ['corridor', 'door']), bay(5, 0, 0, 1, ['corridor']), bay(6, 0, 0, 1, ['corridor']), bay(7, 0, 0, 1, ['corridor']),
        // A street is no building's.
        bay(3, 0, 0, -1, ['street']),
      ],
      rooms: [{ building: 0, storey: 0, tiles: 4, use: 'living', bays: [[0, 0, 0]] }],
    };
    const buildings = [0, 1].map(() => ({ typology: 't', name: 't', use: 'dwelling' as const, storeys: 2, box: [0, 0, 0, 0] as [number, number, number, number] }));
    const rooms = furnishingRooms({ record, buildings });
    expect(rooms[0]).toEqual(record.rooms[0]);
    const at = (x: number, z: number) => rooms.find((r) => r.bays.some((b) => b[0] === x && b[2] === z));
    // The corridor beside the living room stays a passage.
    expect(at(1, 0)).toBeUndefined();
    // Above: bedrooms, the last of three a bathroom.
    expect([0, 1, 2].map((x) => at(x, 1)?.use)).toEqual(['bedroom', 'bedroom', 'bathroom']);
    expect(at(0, 1)?.building).toBe(0);
    // The house of corridors: the entrance, then the rooms of a single storey's dwelling.
    expect([4, 5, 6, 7].map((x) => at(x, 0)?.use)).toEqual(['entrance', 'living', 'bedroom', 'kitchen']);
    // Without the buildings (an old record): the record's rooms alone.
    expect(furnishingRooms({ record })).toBe(record.rooms);
    expect(COMPLEX_FURNISHING.buildings).toBeGreaterThanOrEqual(11);
  });

  // Lots and villas of every setting, at many seeds (a block takes a minute: `lab/scripts/arredo-stanze.ts` measures them).
  const CASES: Array<[string, string, number]> = [
    ['neapolis', 'lot', 1], ['neapolis', 'lot', 2], ['neapolis', 'villa', 1], ['neapolis', 'villa', 2],
    ['aurora', 'lot', 1], ['aurora', 'lot', 2], ['steampunk', 'lot', 1], ['steampunk', 'lot', 2],
  ];

  it('su molti semi una stanza abitata ha i mobili della sua funzione, di più se è grande', async () => {
    const forms = new Forms(new InlineRunner());
    forms.load(bundledFiles);
    let rooms = 0, pieces = 0, bare = 0, big = 0, bigPieces = 0, wide = 0, widePieces = 0, wideBare = 0;
    for (const [setting, massing, seed] of CASES) {
      const f = await forms.settled(complexModelId(setting, massing), seed);
      expect(f?.furnished, `${setting} ${massing} ${seed}`).toBe(true);
      const { info, count } = perRoom(f!.result!);
      info.record.rooms.forEach((x, n) => {
        if (!x.use || !LIVED.has(x.use)) return;
        rooms++;
        pieces += count[n];
        if (!count[n]) bare++;
        if (x.tiles >= 16) (big++, (bigPieces += count[n]));
        if (x.tiles >= 8) (wide++, (widePieces += count[n]), count[n] || wideBare++);
      });
    }
    expect(rooms).toBeGreaterThan(20);
    // On their plans (T724) the rooms are those of the homes: many of one bay (two tiles by two with its walls: a kitchen, a bathroom, the
    // room of the door), where a piece stands only in the corner its doors leave (the doors at the low end of their sides); the furniture
    // by unit and by zone is C5's. Before the plan a room of the record was several bays wide open (about 4.6 pieces a room, T682), and
    // half the bays of a building were corridor cells with none.
    expect(pieces / rooms).toBeGreaterThanOrEqual(1);
    // A room of two bays or more is furnished as before: a piece and a half at least, hardly ever bare.
    expect(wide).toBeGreaterThan(20);
    expect(widePieces / wide).toBeGreaterThanOrEqual(1.5);
    expect(wideBare / wide).toBeLessThanOrEqual(0.15);
    // A room of four bays or more holds more than the rule's count of the seed (two or three).
    expect(big).toBeGreaterThan(3);
    expect(bigPieces / big).toBeGreaterThan(3);
  }, 300_000);

  // In the browser (T724) the far bay of a bedroom of three bays of aurora held four pieces, two tiles by two, and nobody stood in it any
  // more: the proof of a complex walks the bare building. Of every bay of a room with a function a quarter of the places stays (`BAY_KEEP`).
  it('i mobili non chiudono nessun vano: nel complesso arredato il corpo sta ancora in ogni vano di ogni stanza, a ogni piano', async () => {
    expect(BAY_KEEP).toBeGreaterThan(0);
    const forms = new Forms(new InlineRunner());
    forms.load(bundledFiles);
    const closed: string[] = [];
    // A place to stand, not the rim of the bay beside: a patch of a quarter of a tile by a quarter (the places are the voxels where the
    // middle of the body stands; a bay kept by `BAY_KEEP` has a hundred or more).
    const PATCH = 16;
    let bays = 0, pieces = 0, most = 0;
    for (const [setting, massing, seed] of CASES) {
      const f = await forms.settled(complexModelId(setting, massing), seed);
      const r = f!.result!, info = r.complex as ComplexInfo;
      expect(info.plan, `${setting} ${massing} ${seed}`).toBeDefined();
      const base = info.under?.base ?? 0;
      // Where the body stands in the furnished building, walked from the street as the proof walks the bare one: by bay and storey.
      const stood = new Map<string, number>();
      for (const c of walkIn(r.grid, r.palette, f!.vpt, base, [], 1, { jumps: false }).celle) {
        if (c.z < base) continue;
        const k = `${Math.floor(c.x / BAY)},${Math.floor(c.y / BAY)},${Math.floor((c.z - base) / info.storey)}`;
        stood.set(k, (stood.get(k) ?? 0) + 1);
      }
      pieces += r.furniture?.length ?? 0;
      // The pieces of every bay: none holds what four took in the browser.
      const inBay = new Map<string, number>();
      const storeyAt = complexStoreyAt(info);
      for (const it of r.furniture ?? []) {
        if (it.box[2] < base) continue;
        const k = `${Math.floor((it.box[0] + it.box[3]) / 2 / BAY)},${Math.floor((it.box[1] + it.box[4]) / 2 / BAY)},${storeyAt(it.box[2])}`;
        inBay.set(k, (inBay.get(k) ?? 0) + 1);
      }
      for (const room of info.plan!.rooms)
        for (const b of room.bays) {
          bays++;
          most = Math.max(most, inBay.get(b.join()) ?? 0);
          if ((stood.get(b.join()) ?? 0) < PATCH) closed.push(`${setting} ${massing} ${seed}: ${room.use} ${b.join()} (${inBay.get(b.join()) ?? 0} mobili)`);
        }
    }
    expect(bays).toBeGreaterThan(150);
    expect(pieces).toBeGreaterThan(100);
    expect(closed).toEqual([]);
    // A bay holds a piece or two, four small ones at most (without the rule a shop's bay of neapolis held four and nobody stood in it).
    expect(most).toBeLessThanOrEqual(4);
  }, 300_000);

  it('le regole dello Scenografo per piano contano i piani del complesso; le stanze che non prendono hanno quelle del kernel', async () => {
    const model = complexModelId('steampunk', 'lot');
    const rules: InteriorRule[] = [{ storey: 2, use: 'bedroom', furniture: ['credenza'], count: 1 }];
    const index = JSON.parse(bundledFiles['models/index.json']);
    index[model] = { class: 'structure', size: 'huge', name: 'isolato', author: 'kernel', interior: { rules, author: 'prova' } };
    const forms = new Forms(new InlineRunner());
    forms.load({ ...bundledFiles, 'models/index.json': JSON.stringify(index) } as FileMap);
    expect(forms.ownInterior(model)?.author).toBe('prova');
    const f = await forms.settled(model, 1);
    const { info, pieces } = perRoom(f!.result!);
    // Its bedrooms are on the storeys 1, 2 and 3 (on its plan, T724, on the ground too where a home is there): the credenza only on the
    // second, as the record counts it, the others have their beds.
    const bedrooms = info.record.rooms.map((x, n) => ({ ...x, n })).filter((x) => x.use === 'bedroom');
    expect([...new Set(bedrooms.map((x) => x.storey))].filter((s) => s >= 1).sort()).toEqual([1, 2, 3]);
    const inBedroom = pieces.filter((p) => p.room !== undefined && info.record.rooms[p.room].use === 'bedroom');
    expect(inBedroom.filter((p) => p.id === 'credenza').length).toBeGreaterThan(0);
    for (const p of inBedroom) expect(p.id, `piano ${p.storey}`).toBe(p.storey === 2 ? 'credenza' : 'letto');
    expect(inBedroom.some((p) => p.storey !== 2)).toBe(true);
  }, 300_000);
});
