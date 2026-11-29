// The structural sets of the seed and their proof (T591, ADR-0294): the module format, the faces read from the programs, the walk of the
// kernel across every brick and on the test massings, the masks from a massing, the rooms and their functions, the record with the tags and
// the props, and the Scenografo's rules by function. Offline: no model is called.

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { brickModules, brickSetErrors, structuralSet, BRICK_TAGS, type BrickSet, type BrickSetSpec, type Fabric } from '../src/kernel/bricks';
import { compareWalk, orient, proveSet, testMassings, walkBrick } from '../src/kernel/brickproof';
import { assignRoomUses, cellMasks, describeRooms, fabricRecord, fabricRooms, type FabricRoom, type MassingView } from '../src/kernel/brickfabric';
import { readRules, ruleFor } from '../src/kernel/furnish';
import { Validator } from '../src/kernel/validator';
import { seedFiles } from '../tools/bricks/seme';

const ROOT = path.resolve(__dirname, '..');
const files: Record<string, string> = {};
const walk = (dir: string) => {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else files[path.relative(path.join(ROOT, 'universe'), p).split(path.sep).join('/')] = fs.readFileSync(p, 'utf8');
  }
};
walk(path.join(ROOT, 'universe/modules'));

const modules = brickModules(files);
const sets = new Map<string, BrickSet>();
for (const m of modules) {
  const { set, errors } = structuralSet(m.spec, files, m.dir);
  if (errors.length) throw new Error(errors.join('; '));
  sets.set(m.spec.setting, set!);
}
const neapolis = () => sets.get('neapolis')!;

describe('i set strutturali del seme (T591)', () => {
  it('sono tre moduli data, uno per ambientazione, scritti dai costruttori di tools/bricks', () => {
    expect(modules.map((m) => m.id).sort()).toEqual(['bricks.aurora', 'bricks.neapolis', 'bricks.steampunk']);
    const written = seedFiles();
    for (const [rel, text] of Object.entries(written)) expect(files[rel], rel).toBe(text);
    const v = new Validator({ check: () => undefined } as never);
    for (const m of modules) expect(v.parseManifest(`${m.dir}manifest.json`, files[`${m.dir}manifest.json`]).errors).toEqual([]);
  });

  it('ogni set passa i controlli delle facce e il collaudo col cammino del kernel', () => {
    for (const [setting, set] of sets) {
      expect(set.problems, setting).toEqual([]);
      const proof = proveSet(set);
      expect(proof.problems, setting).toEqual([]);
      expect(proof.massings.map((m) => m.name)).toEqual(['la tromba delle scale', 'la casa col soppalco']);
      for (const m of proof.massings) expect(m.both, `${setting} ${m.name}`).toBeGreaterThan(4);
    }
  }, 60_000);

  it('hanno la tromba delle scale di T543, il soppalco e, nello steampunk, la scala d’emergenza di ferro', () => {
    for (const [setting, set] of sets) {
      const tags = new Map(set.bricks.map((b) => [b.name, b.tags]));
      expect(tags.get('nucleo-terra'), setting).toContain('stairwell');
      expect(tags.get('torrino'), setting).toContain('stairwell');
      expect(tags.get('soppalco'), setting).toEqual(expect.arrayContaining(['room', 'mezzanine']));
      for (const b of set.bricks) for (const t of b.tags) expect(BRICK_TAGS).toContain(t);
    }
    expect(sets.get('steampunk')!.bricks.find((b) => b.name === 'scala-emergenza')?.tags).toContain('fire-escape');
    expect(sets.get('aurora')!.bricks.some((b) => b.tags.includes('fire-escape'))).toBe(false);
    // The deck of the mezzanine: iron in the steampunk set, wood in aurora.
    const deckOf = (s: string) => {
      const b = sets.get(s)!.bricks.find((x) => x.name === 'soppalco')!;
      return sets.get(s)!.alphabet[b.voxels.get(50, 20, 32)];
    };
    expect(deckOf('steampunk')).toBe('J');
    expect(deckOf('aurora')).toBe('w');
  });

  it('il soppalco si sale: dal pian terreno il cammino del kernel arriva al ballatoio', () => {
    const set = neapolis();
    expect(walkBrick(set, set.bricks.find((b) => b.name === 'soppalco')!)).toEqual([]);
    const house = testMassings(set).find((m) => m.name === 'la casa col soppalco');
    if (!house || !('weave' in house)) throw new Error('manca la casa');
    const c = compareWalk(house.weave, house.from);
    const gallery = 1 + 0 * house.weave.X + 1 * house.weave.X * house.weave.Y;
    expect(c.walk[gallery]).toBe(1);
    expect(c.graph[gallery]).toBe(1);
  });
});

describe('il collaudo trova ciò che le facce non vedono (D8)', () => {
  it('una panca di traverso in un cortile chiude il passaggio, anche se le facce dicono aperto', () => {
    const base = modules.find((m) => m.id === 'bricks.neapolis')!;
    const spec: BrickSetSpec = JSON.parse(JSON.stringify(base.spec));
    spec.bricks.push({ name: 'cortile-sbarrato', family: 'yard', size: [1, 1, 1], weight: 1, indoor: false, covered: false, roles: { '*': 'Y' }, tags: ['yard'], props: [{ kind: 'bench', letters: 'w' }], program: 'bricks/cortile-sbarrato.xml' });
    const more = { ...files, [`${base.dir}bricks/cortile-sbarrato.xml`]: '<sequence values="Bcw" size="32 32 32"><box at="15.5 15.5 0" size="32 32 1" color="c"/><box at="15.5 15.5 1" size="32 2 6" color="w"/></sequence>' };
    const { set } = structuralSet(spec, more, base.dir);
    const bad = set!.bricks.find((b) => b.name === 'cortile-sbarrato')!;
    const faces = set!.faces.find((f) => f.brick === 'cortile-sbarrato')!.faces;
    expect(faces.slice(0, 4).every((f) => f.startsWith('P'))).toBe(true);
    expect(walkBrick(set!, bad).join('\n')).toMatch(/non arriva al passaggio/);
  });

  it('un programma che manca, non compila o scrive lettere che il set non ha torna col nome del tassello', () => {
    const base = modules.find((m) => m.id === 'bricks.neapolis')!;
    const spec: BrickSetSpec = JSON.parse(JSON.stringify(base.spec));
    spec.bricks = spec.bricks.slice(0, 3);
    const names = spec.bricks.map((b) => b.name);
    const broken = { ...files, [`${base.dir}${spec.bricks[1].program}`]: '<sequence values="BZ" size="32 32 32"><box at="1 1 0" size="2 2 2" color="Z"/></sequence>' };
    delete broken[`${base.dir}${spec.bricks[0].program}`];
    broken[`${base.dir}${spec.bricks[2].program}`] = '<sequence values="B"><nodo/></sequence>';
    const { errors } = structuralSet(spec, broken, base.dir);
    expect(errors).toHaveLength(3);
    errors.forEach((e, i) => expect(e).toContain(names[i]));
  });

  it('il validatore vuole i set solo nei moduli data, coi tag e i props del vocabolario', () => {
    const v = new Validator({ check: () => undefined } as never);
    const spec = JSON.parse(files['modules/bricks.aurora/manifest.json']);
    expect(v.parseManifest('modules/x/manifest.json', JSON.stringify({ ...spec, kind: 'entity', appearance: { glyph: 'x', color: '#000000' } })).errors.join(' ')).toMatch(/solo in un modulo data/);
    const bad = JSON.parse(JSON.stringify(spec.bricks));
    bad.bricks[0].tags = ['grattacielo'];
    bad.bricks[1].program = '../../universe.json';
    bad.bricks[2].props = [{ kind: 'drago', letters: 'h' }];
    const errs = brickSetErrors(bad).join('\n');
    expect(errs).toMatch(/tags/);
    expect(errs).toMatch(/program/);
    expect(errs).toMatch(/prop/);
  });
});

/** A small massing by hand: two buildings side by side on a street (the letters of the massing, a building for each column). */
function twoHouses(): MassingView {
  // y 0 the street; y 1-2 two houses of 2 × 2 bays (x 0-1 and x 2-3), one storey under a terrace.
  const X = 4, Y = 3, Z = 2;
  return {
    X,
    Y,
    Z,
    letter: (x, y, z) => (x < 0 || y < 0 || x >= X || y >= Y || z < 0 || z >= Z ? (y < 0 && z === 0 ? 'S' : 'A') : y === 0 ? (z === 0 ? 'S' : 'A') : z === 0 ? 'H' : 'R'),
    building: (x, y) => (x < 0 || y < 1 || x >= X || y >= Y ? -1 : x < 2 ? 0 : 1),
    shops: (b) => b === 1,
  };
}

describe('le maschere dalla massa', () => {
  it('fra due edifici il muro di confine, sulla strada la porta di ogni bottega', () => {
    const set = neapolis();
    const m = twoHouses();
    const masks = cellMasks(set, m);
    expect(masks.counts.partyWalls).toBeGreaterThan(0);
    expect(masks.counts.shopDoors).toBe(2);
    // The bay of house 0 by house 1 (x 1, y 1, ground): nothing passes at +x.
    const i = 1 + 1 * m.X;
    const allowed = set.patterns.filter((p) => masks.at[i][p.index]);
    expect(allowed.length).toBeGreaterThan(0);
    expect(allowed.every((p) => p.faces[0].k !== 'P' && p.faces[0].k !== 'D')).toBe(true);
    // The shop's bay on the street (x 2, y 1): a door at -y.
    const j = 2 + 1 * m.X;
    expect(set.patterns.filter((p) => masks.at[j][p.index]).every((p) => p.faces[3].k === 'D')).toBe(true);
    expect(() => cellMasks(set, { ...m, letter: () => 'é' })).toThrow(/nessun tassello/);
  });
});

describe('le stanze, la loro funzione e la scheda della forma', () => {
  const house = (): Fabric => {
    const t = testMassings(neapolis()).find((m) => m.name === 'la casa col soppalco');
    if (!t || !('weave' in t)) throw new Error('manca la casa');
    return t.weave;
  };

  it('il soppalco e le stanze davanti sono una stanza sola; la porta d’ingresso la dice', () => {
    const rooms = fabricRooms(house());
    expect(rooms).toHaveLength(1);
    expect(rooms[0].entrance).toBe(true);
    // Five bays (the mezzanine's four, the two in front) less the void over the room: 5 × 4 tiles.
    expect(rooms[0].bays).toHaveLength(6);
    expect(rooms[0].tiles).toBe(20);
  });

  it('la funzione di ogni stanza dipende da che cosa è l’edificio', () => {
    const r = (storey: number, tiles: number, entrance = false): FabricRoom => ({ building: 0, storey, bays: [storey * 100 + tiles], tiles, entrance });
    const dwelling = [r(0, 16, true), r(0, 24), r(0, 8), r(1, 24), r(1, 16), r(1, 4)];
    assignRoomUses(dwelling, 'dwelling');
    expect(dwelling.map((x) => x.use)).toEqual(['entrance', 'living', 'kitchen', 'bedroom', 'bedroom', 'bathroom']);
    const inn = [r(0, 32), r(0, 12), r(0, 4), r(1, 12), r(1, 12), r(1, 8), r(1, 4)];
    assignRoomUses(inn, 'inn');
    expect(inn.map((x) => x.use)).toEqual(['tavern', 'kitchen', 'storeroom', 'hotel-room', 'hotel-room', 'hotel-room', 'bathroom']);
    const saloon = [r(0, 32), r(0, 8), r(1, 16), r(1, 12)];
    assignRoomUses(saloon, 'saloon');
    expect(saloon.map((x) => x.use)).toEqual(['saloon', 'kitchen', 'living', 'kitchen']);
    const shop = [r(0, 16), r(0, 4)];
    assignRoomUses(shop, 'shop');
    expect(shop.map((x) => x.use)).toEqual(['shop', 'storeroom']);
  });

  it('la scheda dice per ogni vano il tassello, i tag, i props col loro riquadro, l’edificio e la stanza', () => {
    const w = house();
    const rec = fabricRecord(w, () => 0, () => 'restaurant');
    expect(rec.rooms).toHaveLength(1);
    expect(rec.rooms[0].use).toBe('dining-hall');
    const mezz = rec.bays.filter((b) => b.brick === 'soppalco');
    expect(mezz).toHaveLength(4);
    expect(mezz.every((b) => b.tags.includes('mezzanine') && b.building === 0)).toBe(true);
    expect(rec.bays.find((b) => b.brick.startsWith('strada'))?.room).toBeUndefined();
    expect(describeRooms(rec)[0]).toMatch(/dining-hall, 20 tiles²/);
    // A terrace with the laundry: the prop where its letters are, in the complex's voxels.
    const set = neapolis();
    const laundry = orient(set, 'tetto-laundry', '0,0,0', () => true, 0)!;
    const one: Fabric = { set, X: 1, Y: 1, Z: 2, at: Int32Array.from([orient(set, 'aria', '0,0,0')!.index, laundry.index]) };
    const bay = fabricRecord(one).bays.find((b) => b.brick === 'tetto-laundry')!;
    expect(bay.props).toEqual([{ kind: 'laundry', box: [3, 4, 34, 28, 4, 61] }]);
  });

  it('le regole dello Scenografo possono dire la funzione della stanza', () => {
    const { rules } = readRules({ rules: [{ use: 'kitchen', furniture: ['stufa'], count: 1 }, { use: 'grotta', furniture: ['letto'], count: 1 }, { furniture: ['sedia'], count: 2 }] }, () => true);
    expect(rules[0].use).toBe('kitchen');
    expect(rules[1].use).toBeUndefined();
    expect(ruleFor(rules, { storey: 0, kind: 'room', use: 'kitchen' })?.furniture).toEqual(['stufa']);
    expect(ruleFor(rules, { storey: 0, kind: 'room', use: 'bedroom' })?.furniture).toEqual(['letto']);
    expect(ruleFor(rules.slice(0, 1).concat(rules.slice(2)), { storey: 0, kind: 'room' })?.furniture).toEqual(['sedia']);
  });
});
