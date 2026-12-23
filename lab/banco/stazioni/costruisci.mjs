// The programs of the stations of the seed (T739), their boxes computed: writes universe/models/impianto-stazione.xml (the building of a
// stop), universe/models/stazione-pensilina.xml (the shelter of a platform), universe/models/stazione-tabellone.xml (the board of the runs). After a change
// the fingerprints of the engine are taken again (tests/fixtures/mj-engine-hashes.json) and the floor of the station's entry in
// models/index.json is measured again (measureStructureFloor).
//
//   node lab/banco/stazioni/costruisci.mjs
import fs from 'node:fs';

let L = [];
/** A box over the columns x0..x1, the rows y0..y1, the layers z0..z1 (inclusive). */
const box = (x0, x1, y0, y1, z0, z1, c, on) =>
  L.push(`  <box at="${(x0 + x1) / 2} ${(y0 + y1) / 2} ${z0}" size="${x1 - x0 + 1} ${y1 - y0 + 1} ${z1 - z0 + 1}" color="${c}"${on ? ` on="${on}"` : ''}/>`);
const note = (t) => L.push(`\n  <!-- ${t} -->`);
const write = (name, head) => {
  fs.writeFileSync(`universe/models/${name}.xml`, `${head}\n${L.join('\n')}\n</sequence>\n`);
  console.log(`universe/models/${name}.xml: ${L.length} nodi`);
  L = [];
};

// --- The station: 7 × 4 tiles at 16 voxels a tile ------------------------------------------------------------------------------------------
// The walls from x 2 to 109, from y 2 (the town) to y 51 (the platform); the canopy over the front, to y 62.
note('The walls: plaster on a stone plinth, stone at the corners, a string course under the eaves.');
box(2, 109, 2, 3, 0, 37, 'W');
box(2, 109, 50, 51, 0, 37, 'W');
box(2, 3, 2, 51, 0, 37, 'W');
box(108, 109, 2, 51, 0, 37, 'W');
box(2, 109, 2, 51, 0, 4, 'S', 'W');
box(2, 109, 2, 51, 35, 35, 'S', 'W');
for (const [a, b] of [[2, 5], [106, 109]]) for (let z = 5; z <= 34; z += 6) {
  box(a, b, 2, 3, z, z + 2, 'S', 'W');
  box(a, b, 50, 51, z, z + 2, 'S', 'W');
}

note('The floor of the hall and of the office, the partition between them with its open passage and the window of the tickets.');
box(4, 107, 4, 49, 0, 0, 'n');
box(76, 77, 4, 49, 0, 37, 'W');
box(76, 77, 8, 23, 1, 30, 'B');
box(76, 77, 8, 23, 0, 0, 'n');
box(76, 77, 32, 43, 12, 24, 'B');
box(74, 79, 31, 44, 11, 11, 'P');

note('The two doorways, one before the other: the front on the platform and the back on the town, their leaves open flat against the walls.');
for (const [y0, y1, out] of [[50, 51, 52], [2, 3, 1]]) {
  box(32, 47, y0, y1, 1, 30, 'B');
  box(32, 47, y0, y1, 0, 0, 'n');
  box(31, 31, y0, y1, 1, 31, 'P');
  box(48, 48, y0, y1, 1, 31, 'P');
  box(31, 48, y0, y1, 31, 31, 'P');
  for (const [a, b] of [[23, 30], [49, 56]]) {
    box(a, b, out, out, 1, 30, 'O');
    box(a + 1, b - 1, out, out, 17, 27, 'G', 'O');
  }
}

note('The windows: two on each long side and one on each short one, glass in a wooden frame on a stone sill.');
for (const [y0, y1] of [[50, 51], [2, 3]])
  for (const [a, b] of [[10, 19], [60, 69], [84, 99]]) {
    box(a - 1, b + 1, y0, y1, 11, 27, 'P');
    box(a, b, y0, y1, 12, 26, 'G');
    box((a + b - 1) / 2, (a + b + 1) / 2, y0, y1, 12, 26, 'P');
    box(a - 1, b + 1, y0, y1, 10, 10, 'S');
  }
for (const [x0, x1] of [[2, 3], [108, 109]]) {
  box(x0, x1, 19, 34, 11, 27, 'P');
  box(x0, x1, 20, 33, 12, 26, 'G');
  box(x0, x1, 26, 27, 12, 26, 'P');
  box(x0, x1, 19, 34, 10, 10, 'S');
}

note('Inside: the benches of the hall along its walls, the counter of the office, its shelves.');
box(5, 9, 10, 43, 5, 6, 'P');
box(4, 4, 10, 43, 7, 13, 'P');
for (const y of [11, 26, 41]) box(6, 8, y, y + 1, 1, 4, 'i');
box(56, 72, 5, 9, 5, 6, 'P');
for (const x of [58, 69]) box(x, x + 1, 6, 8, 1, 4, 'i');
box(80, 84, 30, 45, 1, 10, 'O');
box(79, 85, 29, 46, 11, 11, 'P');
box(100, 107, 6, 20, 1, 18, 'P');
for (const z of [6, 12]) box(100, 105, 7, 19, z, z + 3, 'k');

note('The ceiling, and the roof: a low hip of tiles, its eaves over the walls, the ridge on top.');
box(4, 107, 4, 49, 37, 37, 'n');
for (let k = 0; k <= 12; k++) box(2 * k, 111 - 2 * k, 2 * k, 53 - 2 * k, 38 + k, 38 + k, k % 2 ? 'r' : 'R');
box(26, 85, 26, 27, 51, 51, 'K');

note('A chimney on the office.');
box(92, 97, 14, 19, 40, 56, 'S');
box(91, 98, 13, 20, 57, 58, 'K');

note('The canopy over the platform side: iron posts, a beam, a light roof that falls away from the building.');
for (const x of [4, 28, 50, 76, 106]) {
  box(x, x + 1, 60, 61, 0, 32, 'i');
  box(x - 1, x + 2, 59, 62, 0, 1, 'S');
}
box(2, 109, 60, 61, 32, 33, 'i');
for (const x of [4, 28, 50, 76, 106]) box(x, x + 1, 52, 61, 34, 34, 'i');
box(2, 109, 52, 56, 36, 36, 'r');
box(2, 109, 57, 63, 35, 35, 'R');

note('The clock over the front door, under the canopy.');
box(36, 43, 52, 52, 31, 34, 'k');
box(39, 40, 52, 52, 32, 34, 'i', 'k');

write(
  'impianto-stazione',
  `<!--
The station of a stop (T739), written by hand: 7 × 4 tiles at 16 voxels a tile (112 × 64), one storey, a low hip roof. Its front is large
y, the side the kernel turns toward the rails: a canopy on iron posts, the door of the hall, a clock. The door of the back, before it, gives
on the town: one walks from the street through the hall to the platform (rule 10). In the hall two benches and the window of the tickets;
through a passage the office, its counter and its shelves. The same at every seed.
-->
<sequence values="BWSPOGRrKnik" size="112 64 60" symmetry="(xy)">
  <color symbol="W" value="d9c49a" name="intonaco"/>
  <color symbol="S" value="9a9184" name="pietra"/>
  <color symbol="P" value="5a3e26" name="legno scuro"/>
  <color symbol="O" value="2f5a48" name="porte e banco verdi"/>
  <color symbol="G" value="9fc4cf" name="vetro"/>
  <color symbol="R" value="a8573a" name="tegole"/>
  <color symbol="r" value="8f4830" name="tegole in ombra"/>
  <color symbol="K" value="6e3a28" name="colmo"/>
  <color symbol="n" value="8f7250" name="assito"/>
  <color symbol="i" value="3a3f42" name="ferro"/>
  <color symbol="k" value="e6dcc0" name="carta e quadrante"/>`,
);

// --- The shelter: 2.5 × 0.9 tiles at 20 voxels a tile ---------------------------------------------------------------------------------------
note('The posts at the four corners and in the middle of the back, on their feet.');
for (const x of [1, 24, 47]) {
  box(x, x + 1, 1, 2, 0, 42, 'i');
  box(x - 1, x + 2, 0, 3, 0, 0, 'S');
}
for (const x of [1, 47]) {
  box(x, x + 1, 14, 15, 0, 41, 'i');
  box(x - 1, x + 2, 13, 16, 0, 0, 'S');
}
note('The back: boards to the height of a seat, glass over them; the two flanks half open.');
box(3, 23, 1, 2, 3, 15, 'O');
box(26, 46, 1, 2, 3, 15, 'O');
box(3, 23, 1, 2, 16, 36, 'G');
box(26, 46, 1, 2, 16, 36, 'G');
for (const x of [1, 48]) box(x, x, 3, 8, 16, 36, 'G');
note('The bench along the back.');
box(4, 45, 3, 7, 8, 9, 'P');
for (const x of [8, 24, 40]) box(x, x + 1, 4, 6, 0, 7, 'i');
note('The roof: a light plate that falls toward the back, its edge of iron.');
box(0, 49, 0, 8, 43, 43, 'R');
box(0, 49, 9, 17, 44, 44, 'R');
box(0, 49, 17, 17, 43, 45, 'i');
write(
  'stazione-pensilina',
  `<!--
The shelter of a platform (T739), written by hand: 2.5 × 0.9 tiles at 20 voxels a tile, 2.3 tall. Its open front is large y, the side the
kernel turns toward the rails: a bench along the back, boards and glass behind it, a light roof on iron posts.
-->
<sequence values="BiSOGPR" size="50 18 46" symmetry="(xy)">
  <color symbol="i" value="3a3f42" name="ferro"/>
  <color symbol="S" value="9a9184" name="pietra"/>
  <color symbol="O" value="2f5a48" name="tavole verdi"/>
  <color symbol="G" value="9fc4cf" name="vetro"/>
  <color symbol="P" value="7a5632" name="panca"/>
  <color symbol="R" value="8f4830" name="tetto"/>`,
);

// --- The board: 0.9 × 0.3 tiles at 20 voxels a tile -----------------------------------------------------------------------------------------
note('Two posts on their feet.');
for (const x of [2, 14]) {
  box(x, x + 1, 2, 3, 0, 40, 'i');
  box(x - 1, x + 2, 1, 4, 0, 0, 'S');
}
note('The panel in its frame, the head of the line over it, the rows of the runs on its two faces.');
box(0, 17, 1, 4, 18, 38, 'O');
box(1, 16, 0, 5, 19, 32, 'k');
for (const z of [21, 24, 27, 30]) {
  box(3, 9, 0, 5, z, z, 'i', 'k');
  box(12, 14, 0, 5, z, z, 'i', 'k');
}
box(1, 16, 0, 5, 34, 37, 'y');
note('A little roof over it.');
box(0, 17, 0, 5, 41, 41, 'R');
box(0, 17, 1, 4, 42, 42, 'R');
write(
  'stazione-tabellone',
  `<!--
The board of the runs on a platform (T739), written by hand: 0.9 × 0.3 tiles at 20 voxels a tile, 2.1 tall. Two iron posts, a panel with
the rows of the hours on its two faces under the band of the line, a little roof.
-->
<sequence values="BiSOkyR" size="18 6 43" symmetry="(xy)">
  <color symbol="i" value="3a3f42" name="ferro"/>
  <color symbol="S" value="9a9184" name="pietra"/>
  <color symbol="O" value="2f5a48" name="cornice verde"/>
  <color symbol="k" value="e6dcc0" name="carta"/>
  <color symbol="y" value="d6b33c" name="fascia della linea"/>
  <color symbol="R" value="8f4830" name="tettuccio"/>`,
);
