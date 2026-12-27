// The program of the stables of the hippodrome (T742), its boxes computed: writes universe/models/impianto-scuderia.xml. After a change
// the fingerprints of the engine are taken again (tests/fixtures/mj-engine-hashes.json, universe/impianto-scuderia#1 and #2), the floor of its
// entry in models/index.json is measured again (measureStructureFloor) and the photos are made again (foto.ts).
//
//   node lab/banco/impianti/costruisci-scuderia.mjs
import fs from 'node:fs';

const L = [];
/** A box over the columns x0..x1, the rows y0..y1, the layers z0..z1 (inclusive). */
const box = (x0, x1, y0, y1, z0, z1, c, on) =>
  L.push(`  <box at="${(x0 + x1) / 2} ${(y0 + y1) / 2} ${z0}" size="${x1 - x0 + 1} ${y1 - y0 + 1} ${z1 - z0 + 1}" color="${c}"${on ? ` on="${on}"` : ''}/>`);
const line = (a, b, r, c, on) => L.push(`  <line at="${a.join(' ')}" to="${b.join(' ')}" r="${r}" color="${c}"${on ? ` on="${on}"` : ''}/>`);
const note = (t) => L.push(`\n  <!-- ${t} -->`);
const mirror = (x0, x1) => [223 - x1, 223 - x0];

const STALLS = [[4, 35], [38, 69], [72, 101]].flatMap(([a, b]) => [[a, b], mirror(a, b)]).sort((p, q) => p[0] - q[0]);
const PARTITIONS = [[36, 37], [70, 71], [102, 103]].flatMap(([a, b]) => [[a, b], mirror(a, b)]).sort((p, q) => p[0] - q[0]);
const centre = ([a, b]) => (a + b) / 2;

note('The walls: boards on a stone plinth, battens over the joints, posts and plates of the frame.');
box(2, 221, 3, 4, 0, 31, 'W');
box(2, 221, 57, 58, 0, 31, 'W');
box(2, 3, 3, 58, 0, 31, 'W');
box(220, 221, 3, 58, 0, 31, 'W');
box(2, 221, 3, 58, 0, 3, 'S', 'W');
for (let x = 7; x <= 217; x += 6) {
  box(x, x, 58, 58, 4, 29, 'w', 'W');
  box(x, x, 3, 3, 4, 29, 'w', 'W');
}
for (let y = 8; y <= 54; y += 6) {
  box(2, 2, y, y, 4, 29, 'w', 'W');
  box(221, 221, y, y, 4, 29, 'w', 'W');
}
for (const [a, b] of [[2, 4], ...PARTITIONS, [219, 221]]) {
  box(a, b, 57, 59, 4, 31, 'P');
  box(a, b, 2, 4, 4, 29, 'P');
}
box(2, 221, 57, 59, 30, 31, 'P');
box(2, 221, 3, 4, 30, 31, 'P');

note('The doorway in the middle of the front, sixteen voxels wide and thirty high: its two leaves open flat against the wall.');
box(104, 119, 57, 58, 1, 30, 'B');
box(104, 119, 57, 58, 0, 0, 'n');
for (const [a, b] of [[94, 101], [122, 129]]) {
  box(a, b, 59, 59, 1, 29, 'O');
  for (const z of [4, 15, 26]) box(a, b, 59, 59, z, z, 'o');
  const [h0, h1] = a < 112 ? [b - 3, b] : [a, a + 3];
  for (const z of [4, 26]) box(h0, h1, 59, 59, z, z, 'i');
  line(a < 112 ? [a, 59, 5] : [b, 59, 5], a < 112 ? [b, 59, 14] : [a, 59, 14], 0, 'o', 'O');
  line(a < 112 ? [a, 59, 16] : [b, 59, 16], a < 112 ? [b, 59, 25] : [a, 59, 25], 0, 'o', 'O');
}

note('A stall door for every stall: the lower leaf shut, the upper open on the dark of the stall, a frame, a brace, two hinges.');
for (const s of STALLS) {
  const c = centre(s), x0 = c - 6.5, x1 = c + 6.5;
  box(x0, x1, 57, 58, 16, 25, 'B');
  box(x0, x1, 57, 58, 1, 15, 'O');
  box(x0 - 1, x0 - 1, 57, 58, 1, 26, 'o');
  box(x1 + 1, x1 + 1, 57, 58, 1, 26, 'o');
  box(x0 - 1, x1 + 1, 57, 58, 26, 26, 'o');
  box(x0, x1, 58, 58, 3, 3, 'o', 'O');
  box(x0, x1, 58, 58, 13, 13, 'o', 'O');
  line([x0, 58, 4], [x1, 58, 12], 0, 'o', 'O');
  const hinge = c < 112 ? [x0, x0 + 3] : [x1 - 3, x1];
  box(hinge[0], hinge[1], 58, 58, 3, 3, 'i', 'o');
  box(hinge[0], hinge[1], 58, 58, 13, 13, 'i', 'o');
}

note('Inside: the floor of the aisle and of the passage, straw in the stalls, the partitions with their rails and the posts of the loft.');
box(4, 219, 5, 56, 0, 0, 'n');
for (const [a, b] of STALLS) box(a, b, 21, 56, 0, 0, 'y');
for (const [a, b] of PARTITIONS) {
  box(a, b, 21, 56, 1, 17, 'W');
  box(a, b, 21, 56, 18, 18, 'P');
  box(a, b, 21, 22, 1, 31, 'P');
}

note('In every stall a heap of straw and a manger with hay against the front wall.');
for (const [a, b] of STALLS) {
  const left = a < 112;
  L.push(`  <ellipsoid at="${left ? a + 8 : b - 8} 27 1" size="11 7 3" color="y"/>`);
  const [m0, m1] = left ? [b - 7, b - 2] : [a + 2, a + 7];
  box(m0, m1, 52, 56, 9, 12, 'P');
  box(m0 + 1, m1 - 1, 53, 55, 12, 12, 'h');
}

note('Along the back wall two water troughs and the saddles on their pegs, over the head of whoever walks the aisle.');
for (const [a, b] of [[62, 83], [140, 161]]) {
  box(a, b, 6, 9, 0, 5, 't');
  box(a + 1, b - 1, 7, 8, 4, 5, 'a');
}
for (const c of [30, 60, 163, 193]) {
  box(c, c, 5, 6, 14, 14, 'P');
  box(c - 2, c + 2, 5, 8, 15, 17, 'Q');
}

note('The loft over the whole stable, its floor on the walls at two tiles.');
box(4, 219, 5, 56, 32, 32, 'n');

note('The roof: a gable along the stable, its eaves over the walls, slates in courses, the ridge on top.');
for (let z = 30; z <= 45; z++) {
  const k = z - 30, yf = 62 - 2 * k, yb = 1 + 2 * k, c = z % 2 ? 'r' : 'R';
  box(1, 222, yf - 2, yf, z, z, c);
  box(1, 222, yb, yb + 2, z, z, c);
  if (z >= 32 && yb + 3 <= yf - 3) {
    box(2, 3, yb + 3, yf - 3, z, z, 'W');
    box(220, 221, yb + 3, yf - 3, z, z, 'W');
  }
}
box(1, 222, 30, 33, 46, 46, 'K');

note('The dormer of the hay door over the doorway, its little gable roof, the beam of the hoist with its rope.');
box(102, 121, 44, 58, 32, 39, 'W');
box(102, 102, 57, 58, 32, 39, 'P');
box(121, 121, 57, 58, 32, 39, 'P');
box(106, 117, 52, 58, 33, 39, 'B');
box(105, 105, 58, 58, 32, 40, 'o');
box(118, 118, 58, 58, 32, 40, 'o');
box(106, 117, 50, 53, 33, 38, 'h');
box(106, 117, 53, 53, 34, 34, 'y', 'h');
box(106, 117, 53, 53, 37, 37, 'y', 'h');
box(111, 112, 53, 53, 33, 38, 'y', 'h');
for (let k = 0; k <= 5; k++) {
  const z = 40 + k, c = z % 2 ? 'r' : 'R';
  box(100 + 2 * k, 123 - 2 * k, 42, 58, z, z, c);
  if (102 + 2 * k <= 121 - 2 * k) box(103 + 2 * k, 120 - 2 * k, 58, 58, z, z, 'W', 'Rr');
}
box(111, 112, 52, 61, 42, 43, 'P');
box(111, 112, 60, 61, 40, 41, 'o');
box(111, 112, 60, 61, 34, 39, 'q');
box(111, 112, 60, 61, 33, 33, 'i');

note('A weathervane on the ridge: a horse running, in iron.');
box(111, 112, 31, 32, 47, 53, 'i');
box(108, 114, 31, 31, 54, 55, 'i');
box(114, 115, 31, 31, 56, 56, 'i');
box(115, 116, 31, 31, 57, 57, 'i');
box(109, 109, 31, 31, 52, 53, 'i');
box(113, 113, 31, 31, 52, 53, 'i');
box(107, 107, 31, 31, 55, 55, 'i');
box(106, 106, 31, 31, 54, 54, 'i');

const head = `<!--
The stables of the hippodrome (T742), written by hand: 14 × 4 tiles at 16 voxels a tile (224 × 64), the walls at two tiles, the ridge at
2.9. Its front is large y, the side the kernel turns toward the lot's front (yaw 0 looks to large y): there the doorway in the middle,
sixteen voxels wide and thirty high, its leaves open against the wall, and three stall doors on each side, their lower leaves shut (what
looks shut is shut, rule 10), the upper open. One walks in on the floor of the passage to the aisle along the back wall, and from the aisle
into the six stalls: straw, a heap of it, a manger, and nothing else (its entry in the index says no interior: no table comes in a stall). Over everything the loft, its hay seen through the door of the dormer; a gable roof of
slate; a weathervane. The same at every seed.
-->
<sequence values="BSPWwOoRrKnyhitaQq" size="224 64 60" symmetry="(xy)">
  <color symbol="S" value="8a8478" name="zoccolo di pietra"/>
  <color symbol="P" value="5a3e26" name="travi e pali"/>
  <color symbol="W" value="8e6c46" name="tavole"/>
  <color symbol="w" value="6e5234" name="coprigiunti"/>
  <color symbol="O" value="4f6b3a" name="porte verdi"/>
  <color symbol="o" value="3e2a1c" name="telai e traverse"/>
  <color symbol="R" value="66707a" name="lastre di ardesia"/>
  <color symbol="r" value="545c66" name="ardesia in ombra"/>
  <color symbol="K" value="3c4248" name="colmo"/>
  <color symbol="n" value="8f7250" name="assito"/>
  <color symbol="y" value="d8c070" name="paglia"/>
  <color symbol="h" value="c4a850" name="fieno"/>
  <color symbol="i" value="3a3a3e" name="ferro"/>
  <color symbol="t" value="7d766c" name="abbeveratoio di pietra"/>
  <color symbol="a" value="5a8aa8" name="acqua"/>
  <color symbol="Q" value="7a3e1e" name="selle"/>
  <color symbol="q" value="a89060" name="fune"/>`;
fs.writeFileSync('universe/models/impianto-scuderia.xml', `${head}\n${L.join('\n')}\n</sequence>\n`);
console.log(`universe/models/impianto-scuderia.xml: ${L.length} nodi`);
