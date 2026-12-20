// The program of the grandstand of the hippodrome (T742), its boxes computed: writes universe/models/impianto-tribuna.xml. After a change
// the fingerprints of the engine are taken again (tests/fixtures/mj-engine-hashes.json, universe/impianto-tribuna#1 and #2), the floor of its
// entry in models/index.json is measured again (measureStructureFloor) and the photos are made again (foto.ts).
//
//   node lab/banco/impianti/costruisci-tribuna.mjs
import fs from 'node:fs';

const L = [];
const box = (cx, cy, z, w, d, h, c, on) => L.push(`  <box at="${cx} ${cy} ${z}" size="${w} ${d} ${h}" color="${c}"${on ? ` on="${on}"` : ''}/>`);
const line = (a, b, r, c, on) => L.push(`  <line at="${a.join(' ')}" to="${b.join(' ')}" r="${r}" color="${c}"${on ? ` on="${on}"` : ''}/>`);
const note = (t) => L.push(`\n  <!-- ${t} -->`);
/** The centre and the width of the columns x0..x1. */
const span = (x0, x1) => [(x0 + x1) / 2, x1 - x0 + 1];
const POSTS = [3, 34, 65, 96, 127, 158, 189, 220];
const MID = 111.5;

note('The front walk: a deck of boards two voxels high, a step from the ground, all along the front.');
box(MID, 56, 0, 222, 13, 2, 'D');
for (const y of [52, 55, 58, 61]) box(MID, y, 1, 222, 1, 1, 'R');

note('Three tiers rising away from the track, solid timber: the front of each is the bench, its seat the plank on its edge,\n       a dark line under the seat; the walk behind it the boards of the tier.');
const tiers = [
  { y0: 36, y1: 49, top: 8 },
  { y0: 22, y1: 35, top: 14 },
  { y0: 4, y1: 21, top: 20 },
];
for (const t of tiers) {
  const [cy, d] = span(t.y0, t.y1);
  box(MID, cy, 0, 222, d, t.top, 'R');
  box(MID, cy, t.top - 1, 222, d, 1, 'T');
  box(MID, t.y1 - 1.5, t.top - 2, 222, 4, 2, 'S');
  box(MID, t.y1, t.top - 3, 222, 1, 1, 'P');
}

note('The two stairs, at the ends: every tier climbed in two steps of three voxels, the step of the body (rule 10).');
for (const cx of [8.5, 214.5]) {
  for (const t of tiers) {
    const front = [t.y1 - 6, t.y1];
    const back = [t.y0, t.y1 - 7];
    const [fy, fd] = span(...front);
    const [by, bd] = span(...back);
    box(cx, fy, t.top - 3, 12, fd, 3, 'B');
    box(cx, fy, t.top - 4, 12, fd, 1, 'K');
    box(cx, by, t.top - 1, 12, bd, 1, 'K');
  }
}

note('The back wall: boards with their shadow lines, the posts of the frame, the rail, the plate and a brace in every bay.');
box(MID, 2.5, 0, 222, 2, 50, 'W');
for (let z = 3; z <= 47; z += 4) box(MID, 2.5, z, 222, 2, 1, 'w');
for (const x of POSTS) box(x, 2, 0, 3, 3, 50, 'P');
box(MID, 1.5, 20, 222, 2, 2, 'P');
box(MID, 2, 48, 222, 3, 2, 'P');
POSTS.slice(0, -1).forEach((x, k) => {
  const a = x + 2, b = POSTS[k + 1] - 2;
  const [from, to] = k % 2 ? [b, a] : [a, b];
  line([from, 1, 22], [to, 1, 46], 0, 'P');
  line([from, 1, 23], [to, 1, 47], 0, 'P');
});

note('The posts of the front, on the deck, open toward the track; the plate over them and the knee braces.');
for (const x of POSTS) box(x, 60.5, 2, 3, 2, 48, 'P');
box(MID, 60.5, 48, 222, 2, 2, 'P');
for (const x of POSTS) {
  if (x > 3) line([x - 2, 60.5, 42], [x - 7, 60.5, 47], 0, 'P');
  if (x < 220) line([x + 2, 60.5, 42], [x + 7, 60.5, 47], 0, 'P');
}

note('The canopy of striped canvas over everything, and the pavilion over the middle bay, where the lords sit.');
box(MID, 31.5, 50, 222, 62, 2, 'C');
for (let i = 0; i < 8; i++) box(MID, 31.5, 52 + i, 32 - 4 * i, 62, 1, 'C');
// The stripes of the canopy, front to back, symmetric about the middle: red where k is even, k the band from the middle.
const bands = [];
for (let k = 0; k < 14; k++) {
  const x0 = 112 + 8 * k, x1 = Math.min(222, x0 + 7);
  if (k % 2 === 0) bands.push([x0, x1], [223 - x1, 223 - x0]);
}
const red = new Map();
for (const [a, b] of bands) red.set(`${Math.min(a, b)}`, [Math.min(a, b), Math.max(a, b)]);
for (const [a, b] of [...red.values()].sort((p, q) => p[0] - q[0])) {
  const [cx, w] = span(a, b);
  box(cx, 31.5, 50, w, 62, 2, 'r', 'C');
}
// The pavilion's own narrower stripes.
for (const [a, b] of [[100, 103], [108, 115], [120, 123]]) {
  const [cx, w] = span(a, b);
  box(cx, 31.5, 52, w, 62, 8, 'r', 'C');
}

note('The scalloped valance along the front, a flap under every stripe, and a band along the ends.');
for (let x0 = 0; x0 < 224; x0 += 8) {
  const a = Math.max(1, x0), b = Math.min(222, x0 + 7);
  const k = x0 >= 112 ? (x0 - 112) / 8 : (104 - x0) / 8;
  const c = k % 2 === 0 ? 'r' : 'C';
  const [cx, w] = span(a, b);
  box(cx, 62, 48, w, 1, 2, c);
  if (b - a === 7) {
    box(cx, 62, 47, 6, 1, 1, c);
    box(cx, 62, 46, 4, 1, 1, c);
    box(cx, 62, 45, 2, 1, 1, c);
  }
}
box(1, 31.5, 47, 1, 62, 3, 'r');
box(222, 31.5, 47, 1, 62, 3, 'r');

note('The arms of the house on the pavilion\'s gable, toward the track: a blue shield with a gold cross.');
for (const [z, a, b] of [[58, 108, 115], [57, 107, 116], [56, 107, 116], [55, 107, 116], [54, 107, 116], [53, 108, 115], [52, 109, 114], [51, 110, 113]]) {
  const [cx, w] = span(a, b);
  box(cx, 62, z, w, 1, 1, 'F', 'Cr');
}
box(MID, 62, 51, 2, 1, 8, 'g', 'F');
box(MID, 62, 55, 10, 1, 1, 'g', 'F');

note('Drapes over the benches of the lords\' bay, and two banners hanging in front of its posts.');
box(MID, 49, 0, 28, 1, 5, 'F', 'R');
box(MID, 49, 4, 28, 1, 1, 'g', 'F');
box(MID, 35, 8, 28, 1, 3, 'F', 'R');
box(MID, 35, 10, 28, 1, 1, 'g', 'F');
for (const x of [96, 127]) {
  box(x, 62, 29, 5, 1, 16, 'F');
  box(x, 62, 41, 5, 1, 1, 'g');
  box(x, 62, 28, 3, 1, 1, 'F');
  box(x, 62, 27, 1, 1, 1, 'F');
}

note('A pole with a pennant on the pavilion and over the second posts from the ends, all flying the same way.');
const pennant = (x0, y, z) => {
  for (const [dz, n] of [[0, 9], [-1, 7], [-2, 5], [-3, 3]]) box(x0 + (n - 1) / 2, y, z + dz, n, 1, 1, 'r');
};
box(MID, 60.5, 60, 2, 2, 10, 'P');
box(MID, 60.5, 70, 2, 2, 1, 'g');
pennant(113, 60, 69);
for (const x of [34, 189]) {
  box(x, 60.5, 52, 1, 2, 12, 'P');
  box(x, 60.5, 64, 1, 2, 1, 'g');
  pennant(x + 1, 60, 63);
}

const head = `<!--
The grandstand of the hippodrome (T742), written by hand: 14 × 4 tiles at 16 voxels a tile (224 × 64), the canopy at 3.2 tiles, the
pavilion of the middle bay at 3.7 and its pennant at 4.4. Its front, toward the track, is large y, the side the kernel turns toward the
lot's front (yaw 0 looks to large y). Three tiers of timber rise from the front deck to the back wall, six voxels each: one sits on them, one
jumps on the lowest from the deck, and the stairs at the two ends climb them in steps of three (the step of the body, rule 10). The
front is open between the posts; over everything a canopy of red and cream canvas with its scalloped valance; a back wall of boards with
its frame and braces. The same at every seed.
-->
<sequence values="BDTSRKPWwCrFg" size="224 64 72" symmetry="(xy)">
  <color symbol="D" value="9a7a52" name="assito della passerella"/>
  <color symbol="T" value="a8845a" name="assi delle gradinate"/>
  <color symbol="S" value="c8a06a" name="sedili"/>
  <color symbol="R" value="7a5636" name="fronte delle panche"/>
  <color symbol="K" value="b48c5c" name="gradini"/>
  <color symbol="P" value="5a3e26" name="travi e pali"/>
  <color symbol="W" value="8a6a44" name="tavole del muro"/>
  <color symbol="w" value="6e5234" name="commessure"/>
  <color symbol="C" value="efe4c8" name="tela chiara"/>
  <color symbol="r" value="b0302a" name="tela rossa"/>
  <color symbol="F" value="2f4f8f" name="drappi azzurri"/>
  <color symbol="g" value="d8b040" name="oro"/>`;
fs.writeFileSync('universe/models/impianto-tribuna.xml', `${head}\n${L.join('\n')}\n</sequence>\n`);
console.log(`universe/models/impianto-tribuna.xml: ${L.length} nodi`);
