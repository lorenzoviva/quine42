// T835, ADR-0456: the seed's street things, written by hand: what stands along the streets of a world until the Sculptor gives it its own (`streetStandIn`, src/kernel/streetthings.ts), and
// the looks of the three things the kernel makes work: the post of a crossroads with a board for each way, the signal with its lamps on four sides, the sign over the mouth of a station.
// Kept in `universe/models/` (rule 11; the files are the truth, this writes them again: `tools/generici/costruisci.ts`, checked by `tests/strada.test.ts`). 20 voxels a tile, the front toward
// large y; what stops a body never deeper than a kerb takes (`KERB_DEPTH`). They belong to no age: iron, wood, a plain paint; the seed picks a colour.

import { SPOT_ACTS } from '../../src/kernel/worldprops';

interface Letter {
  color?: string;
  name: string;
  glow?: true;
  alpha?: number;
  hidden?: true;
}

class Street {
  private lines: string[] = [];
  constructor(readonly X: number, readonly Y: number, readonly Z: number) {}
  note(text: string): this {
    this.lines.push(`  <!-- ${text} -->`);
    return this;
  }
  raw(xml: string): this {
    this.lines.push(`  ${xml}`);
    return this;
  }
  /** A block from a voxel to another, both in it. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, color: string): this {
    return this.raw(`<box at="${(x0 + x1) / 2} ${(y0 + y1) / 2} ${z0}" size="${x1 - x0 + 1} ${y1 - y0 + 1} ${z1 - z0 + 1}" color="${color}"/>`);
  }
  /** One of some paints for a letter, the seed's to choose. */
  paint(from: string, to: string): this {
    this.note('The paint: the seed chooses one.');
    this.raw(`<one steps="1">${[...to].map((c) => `<rule in="${from}" out="${c}"/>`).join('')}</one>`);
    return this.raw(`<all symmetry="(xyz)">${[...to].map((c) => `<rule in="${c}${from}" out="*${c}"/>`).join('')}</all>`);
  }
  text(head: string, name: string, letters: Record<string, Letter>, acts: Record<string, { label: string; swaps: Array<[string, string]> }> = {}): string {
    const colors = Object.entries(letters).map(([ch, l]) =>
      l.hidden ? `  <color symbol="${ch}" hidden="True" name="${l.name}"/>` : `  <color symbol="${ch}" value="${l.color}"${l.alpha !== undefined ? ` alpha="${l.alpha}"` : ''}${l.glow ? ' glow="True"' : ''} name="${l.name}"/>`,
    );
    const actions = Object.entries(acts).map(([id, a]) => `<action name="${id}" label="${a.label}"><all>${a.swaps.map(([i, o]) => `<rule in="${i}" out="${o}"/>`).join('')}</all></action>`);
    return [`<!-- ${head} -->`, `<sequence values="B${Object.keys(letters).join('')}" size="${this.X} ${this.Y} ${this.Z}" name="${name}">`, ...colors, ...this.lines, '</sequence>', ...actions, ''].join('\n');
  }
}

const IRON = '3d4247', STEEL = '7b8288', STONE = '9a948a', WOOD = '9a7048', DARKWOOD = '6b4c30';
const PAINTS: Record<'P' | 'a' | 'b' | 'c', Letter> = {
  P: { color: '5d6d62', name: 'vernice' },
  a: { color: '4f6a5a', name: 'verde' },
  b: { color: '566579', name: 'azzurro cupo' },
  c: { color: '7c5a4a', name: 'bruno' },
};

function post(): string {
  return new Street(20, 20, 30)
    .note('A squat pillar on its foot: a ring at the waist, a cap.')
    .box(5, 5, 0, 14, 14, 2, 'S').box(6, 6, 3, 13, 13, 22, 'P').box(5, 5, 14, 14, 14, 15, 'I').box(5, 5, 23, 14, 14, 25, 'I').box(7, 7, 26, 12, 12, 28, 'P')
    .paint('P', 'abc')
    .text('A pillar of the street: what stands for a small tall thing of a kerb until the world has its own.', 'Colonnina', { S: { color: STONE, name: 'pietra' }, I: { color: IRON, name: 'ferro' }, ...PAINTS });
}

function bench(): string {
  const s = new Street(40, 20, 20).note('Two iron sides, the slats of the seat, two slats for the back, toward y=0.');
  for (const x of [4, 33]) s.box(x, 4, 0, x + 2, 5, 17, 'I').box(x, 14, 0, x + 2, 15, 8, 'I').box(x, 4, 7, x + 2, 15, 8, 'I');
  for (const y of [5, 8, 11, 14]) s.box(1, y, 9, 38, y + 1, 9, 'W');
  return s.box(1, 3, 12, 38, 3, 13, 'W').box(1, 3, 16, 38, 3, 17, 'W').text('A bench for two: what stands for a long low thing of a kerb until the world has its own.', 'Panca', { I: { color: IRON, name: 'ferro' }, W: { color: WOOD, name: 'legno' } });
}

function rail(): string {
  const s = new Street(30, 10, 20).note('Two posts, two bars across.');
  for (const x of [1, 26]) s.box(x, 3, 0, x + 2, 6, 17, 'P').box(x, 3, 18, x + 2, 6, 18, 'I');
  return s.box(4, 4, 7, 25, 5, 8, 'I').box(4, 4, 14, 25, 5, 15, 'I').paint('P', 'abc').text('A low rail: what stands for a thin long thing of a kerb until the world has its own.', 'Ringhiera bassa', { I: { color: STEEL, name: 'barre' }, ...PAINTS });
}

function board(): string {
  const s = new Street(40, 10, 60).note('Two legs, a frame, sheets pasted over: patches of colour, no writing.');
  for (const x of [5, 32]) s.box(x, 3, 0, x + 2, 5, 24, 'D');
  s.box(1, 2, 25, 38, 5, 57, 'D').box(3, 6, 27, 36, 6, 55, 'F');
  s.box(5, 6, 38, 20, 6, 53, 'P').box(23, 6, 44, 34, 6, 53, 'O').box(23, 6, 30, 34, 6, 41, 'Q').box(5, 6, 30, 20, 6, 35, 'O');
  return s.paint('P', 'abc').text('A hoarding on two legs: what stands for a wide tall thing of a kerb until the world has its own.', 'Tavola delle affissioni', {
    D: { color: DARKWOOD, name: 'legno scuro' }, F: { color: 'e2dac6', name: 'carta' }, O: { color: 'c98a4a', name: 'foglio ocra' }, Q: { color: 'a9b7a0', name: 'foglio salvia' }, ...PAINTS,
  });
}

function lamp(): string {
  return new Street(20, 20, 60)
    .note('A post on its foot, a lantern of four panes with the light inside.')
    .box(6, 6, 0, 13, 13, 2, 'I').box(8, 8, 3, 11, 11, 42, 'I').box(7, 7, 20, 12, 12, 21, 'I')
    .box(5, 5, 43, 14, 14, 43, 'I').box(5, 5, 44, 14, 14, 53, 'G').box(6, 6, 44, 13, 13, 53, 'B').box(8, 8, 44, 11, 11, 50, 'L')
    .box(5, 5, 44, 5, 5, 53, 'I').box(14, 5, 44, 14, 5, 53, 'I').box(5, 14, 44, 5, 14, 53, 'I').box(14, 14, 44, 14, 14, 53, 'I')
    .box(4, 4, 54, 15, 15, 55, 'I').box(7, 7, 56, 12, 12, 57, 'I')
    .text('A lamp on a post: what stands for what gives light in the streets until the world has its own.', 'Lampione', { I: { color: IRON, name: 'ferro' }, G: { color: 'cfe0dc', name: 'vetro', alpha: 0.35 }, L: { color: 'ffd27a', name: 'luce', glow: true } });
}

/** The boards of a signpost, over the heads: an arm each way, its tip cut to a point; hidden until the kernel shows it. */
function signpost(): string {
  const s = new Street(40, 40, 58).note('The post on its stone, a cap over the boards.');
  s.box(16, 16, 0, 23, 23, 2, 'S').box(18, 18, 3, 21, 21, 54, 'W').box(17, 17, 55, 22, 22, 56, 'D');
  s.note('A board for each way, not seen until something lies that way: east and west over north and south, so none hides another.');
  /** An arm along x or y, `d` its way: from the post to its tip, `h` its lowest voxel. */
  const arm = (axis: 'x' | 'y', d: 1 | -1, h: number, letter: string, edge: string) => {
    for (let k = 0; k < 17; k++) {
      const u = d > 0 ? 22 + k : 17 - k, cut = Math.max(0, k - 13);
      const put = (z0: number, z1: number, c: string) => (axis === 'x' ? s.box(u, 19, z0, u, 20, z1, c) : s.box(19, u, z0, 20, u, z1, c));
      put(h + cut, h + 7 - cut, letter);
      if (k > 1 && k < 13) put(h + 3, h + 4, edge);
    }
  };
  arm('x', 1, 44, 'e', 'E');
  arm('x', -1, 44, 'w', 'V');
  arm('y', -1, 35, 'n', 'N');
  arm('y', 1, 35, 's', 'M');
  const board = { L: { color: 'c9a36c', name: 'tavola' }, K: { color: '5a3f27', name: 'incisione' } } as const;
  const hid = Object.fromEntries([['e', 'tavola a est'], ['w', 'tavola a ovest'], ['n', 'tavola a nord'], ['s', 'tavola a sud'], ['E', 'segno a est'], ['V', 'segno a ovest'], ['N', 'segno a nord'], ['M', 'segno a sud']].map(([k, name]) => [k, { hidden: true as const, name }]));
  const says: Record<string, [string, string, string]> = { north: ['n', 'N', 'Verso nord'], east: ['e', 'E', 'Verso est'], south: ['s', 'M', 'Verso sud'], west: ['w', 'V', 'Verso ovest'] };
  return s.text(
    'The post of a crossroads (T835): the kernel shows the board of every way something lies, and writes what it is. The boards are over the heads; what stops a body is the post alone.',
    'Palo dei cartelli',
    { S: { color: STONE, name: 'pietra' }, W: { color: WOOD, name: 'legno' }, D: { color: DARKWOOD, name: 'cappello' }, ...board, ...hid },
    Object.fromEntries(Object.keys(SPOT_ACTS['road.signpost']!).map((a) => [a, { label: says[a][2], swaps: [[says[a][0], 'L'], [says[a][1], 'K']] as Array<[string, string]> }])),
  );
}

/** The signal: three lamps on each of its four faces, the letters of the faces along x apart from those along y. */
function signal(): string {
  const s = new Street(20, 20, 66).note('The post, the head with its four faces, a hood over each lamp.');
  s.box(6, 6, 0, 13, 13, 2, 'S').box(8, 8, 3, 11, 11, 41, 'I').box(5, 5, 42, 14, 14, 63, 'H').box(6, 6, 64, 13, 13, 64, 'I');
  s.note('The lamps, unlit: red over amber over green; on the faces along x the letters R A G, on those along y the letters r a g.');
  ([[57, 'R', 'r'], [50, 'A', 'a'], [43, 'G', 'g']] as const).forEach(([z, x, y]) => {
    for (const u of [4, 15]) s.box(u, 7, z, u, 12, z + 4, x).box(7, u, z, 12, u, z + 4, y);
    for (const u of [3, 16]) s.box(u, 7, z + 5, u, 12, z + 5, 'H').box(7, u, z + 5, 12, u, z + 5, 'H');
    for (const u of [4, 15]) s.box(u, 7, z + 5, u, 12, z + 5, 'H').box(7, u, z + 5, 12, u, z + 5, 'H');
  });
  const letters: Record<string, Letter> = {
    S: { color: STONE, name: 'base' }, I: { color: STEEL, name: 'palo' }, H: { color: '2c3034', name: 'testa' },
    R: { color: '5a2622', name: 'rosso spento, facce lungo x' }, A: { color: '5c4a22', name: 'ambra spenta, facce lungo x' }, G: { color: '22452f', name: 'verde spento, facce lungo x' },
    r: { color: '5a2622', name: 'rosso spento, facce lungo y' }, a: { color: '5c4a22', name: 'ambra spenta, facce lungo y' }, g: { color: '22452f', name: 'verde spento, facce lungo y' },
    X: { color: 'ff4a3a', name: 'rosso acceso', glow: true }, Y: { color: 'ffb52e', name: 'ambra accesa', glow: true }, Z: { color: '3fe07a', name: 'verde acceso', glow: true },
  };
  return s.text('The signal of a crossing (T835), its lamps unlit: `sys.signals` shows one of its four actions at a time. The faces x=0 and large x are read by who goes east or west, y=0 and large y by who goes north or south.', 'Segnale di incrocio', letters, {
    'go-x': { label: 'Via libera lungo x', swaps: [['G', 'Z'], ['r', 'X']] },
    'wait-x': { label: 'Cambia lungo x', swaps: [['A', 'Y'], ['r', 'X']] },
    'go-y': { label: 'Via libera lungo y', swaps: [['g', 'Z'], ['R', 'X']] },
    'wait-y': { label: 'Cambia lungo y', swaps: [['a', 'Y'], ['R', 'X']] },
  });
}

/** The post of a stop: the plate that is seen from the road, on both its faces what stops there; the table of the hours under it. */
function stop(): string {
  const s = new Street(24, 20, 60).note('The post on its foot, a plate high up, the table of the hours at the height of the eyes.');
  s.box(8, 6, 0, 15, 13, 2, 'S').box(10, 8, 3, 13, 11, 55, 'I').box(10, 8, 56, 13, 11, 57, 'P');
  s.box(1, 8, 40, 22, 11, 54, 'P').box(2, 7, 41, 21, 7, 53, 'F').box(2, 12, 41, 21, 12, 53, 'F');
  s.note('On each face of the plate a body on its two wheels, no writing.');
  for (const y of [7, 12]) s.box(5, y, 45, 18, y, 50, 'P').box(7, y, 48, 16, y, 49, 'F').box(6, y, 43, 8, y, 44, 'I').box(15, y, 43, 17, y, 44, 'I');
  s.box(5, 7, 20, 18, 12, 34, 'I').box(6, 13, 21, 17, 13, 33, 'F');
  s.note('Its rows, a column of hours beside each.');
  for (const z of [31, 28, 25, 22]) s.box(7, 13, z, 11, 13, z, 'I').box(13, 13, z, 16, 13, z, 'P');
  return s.paint('P', 'abc').text('The post of a stop of the main roads (T839): what stands there until the world has its own.', 'Palina della fermata', { S: { color: STONE, name: 'pietra' }, I: { color: IRON, name: 'ferro' }, F: { color: 'efe6cf', name: 'smalto chiaro' }, ...PAINTS });
}

function mouth(): string {
  const s = new Street(26, 26, 104).note('A tall post; a lantern of four panes on its top, seen from every street, with the sign of a stair that goes down.');
  s.box(8, 8, 0, 17, 17, 3, 'S').box(11, 11, 4, 14, 14, 79, 'I').box(10, 10, 40, 15, 15, 41, 'I');
  s.box(2, 2, 80, 23, 23, 81, 'R').box(2, 2, 82, 23, 23, 98, 'L').box(3, 3, 82, 22, 22, 98, 'B').box(2, 2, 99, 23, 23, 100, 'R').box(8, 8, 101, 17, 17, 102, 'R');
  for (const [x, y] of [[2, 2], [22, 2], [2, 22], [22, 22]]) s.box(x, y, 82, x + 1, y + 1, 98, 'R');
  s.note('Three steps down on each pane.');
  for (const [k, z] of [[0, 93], [1, 89], [2, 85]]) for (const u of [2, 23]) s.box(6 + 4 * k, u, z, 11 + 4 * k, u, z + 1, 'R').box(u, 6 + 4 * k, z, u, 11 + 4 * k, z + 1, 'R');
  return s.text('The sign over the mouth of an underground station (T835), tall enough to be seen three streets off: what stands there until the world has its own.', 'Insegna della stazione sotto la strada', {
    S: { color: STONE, name: 'pietra' }, I: { color: STEEL, name: 'palo' }, R: { color: 'b23a30', name: 'smalto rosso' }, L: { color: 'fff0c8', name: 'pannello luminoso', glow: true },
  });
}

const THINGS: Readonly<Record<string, { make: () => string; class: string; name: string; seeds?: number }>> = {
  'street-post': { make: post, class: 'monument', name: 'Colonnina', seeds: 3 },
  'street-bench': { make: bench, class: 'furniture', name: 'Panca' },
  'street-rail': { make: rail, class: 'furniture', name: 'Ringhiera bassa', seeds: 3 },
  'street-board': { make: board, class: 'monument', name: 'Tavola delle affissioni', seeds: 3 },
  'street-lamp': { make: lamp, class: 'monument', name: 'Lampione' },
  'street-signpost': { make: signpost, class: 'monument', name: 'Palo dei cartelli' },
  'street-signal': { make: signal, class: 'monument', name: 'Segnale di incrocio' },
  'street-mouth': { make: mouth, class: 'monument', name: 'Insegna della stazione sotto la strada' },
  'street-stop': { make: stop, class: 'monument', name: 'Palina della fermata', seeds: 3 },
};

/** The programs of the street things and the seed's index with their entries. */
export function streetFiles(index: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  const list = { ...index };
  for (const [id, t] of Object.entries(THINGS)) {
    out[`models/${id}.xml`] = t.make();
    list[id] = { class: t.class, name: t.name, author: 'a mano (Claude Code, T835)', ...(t.seeds ? { seeds: t.seeds } : {}) };
  }
  out['models/index.json'] = JSON.stringify(list, null, 1) + '\n';
  return out;
}
