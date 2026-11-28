# model.sculpt · gemini-4-neon · 59 s

## Richiesta

Sculpt: fattoria
What it looks like: fattoria: a building one enters, with the door at the front
Class: structure · box 100 × 100 × 80 voxels · at least 40 tall
Body: a tile is 16 voxels, a step 3, a person 24 tall; the area is 6.25 × 6.25 tiles.
Parts that never shrink, at every size: a door at least 11 × 30, a room at least 28 a side under a ceiling at least 30 up, a lean-to at least 30 clear and 20 deep (1.75 tiles a room). Build what fits at their measure: if the whole building does not fit, build less of it, not a smaller one (a small fort is one tower with a wide base, a small farm a house with a lean-to and the hay behind).
The same program also serves the size huge (box 150 × 150 × 120, 9.375 × 9.375 tiles, a tile is 16 voxels, a step 3, a person 24 tall): there it must contain more, another kind of part or a quarter more parts (an annex, a fence, fields, a wall, towers), not the same building bigger. It runs with 4 seeds: each one is another building of the same kind.
It is a dwelling (see «What fits»): the house takes most of the area, not a cottage in a garden. At least 10 tiles² of covered floor where a body stands (its centre, half a body off every wall) on the ground floor and on another storey, the ground floor in 2 rooms or more of at least 1.5 tiles² each (the hall and a room) divided by an inner wall with a door: about 75 × 65 voxels inside the outer walls at every size, two storeys.
It is not a fortification: no merlons, no arrow slits, nothing of a fort; its flat tops end in a cornice, a solid parapet, a railing, a skylight or a dome, as its world builds them.

Parts of the seed the program includes with <import file="…"/> (each says what it reads and writes; never use S nor #90-#97):
- <import file="part-cellar"/>: The cellar (part-cellar): a part one lives in under the ground, included with <import file="part-cellar"/> after your floors have risen and before part-stair, when the request asks for a cellar: the box then has that many voxels under the soil. You mark with D the first layer under the soil, under the floor of the rooms the cellar goes under, before anything else is written there: <all in="h B" out="* D"/> under a plan letter h on the soil, before it rises. D must hold 44 × 14 at least (44 along x) and room beside the stair, and stay 10 voxels back from your front wall: the floor opens over the upper treads (20 × 10 for a cellar of one tile), and one walks between them and the door. It digs the cellar down to the bottom of the box: D is its floor, V its walls, two thick along its edge; from a landing of 5, its stair climbs along its front wall (the side of large y) toward large x by treads of 5 and risers of 3 until your floor, with 5 of floor past its top (a deeper cellar needs a longer room: a tread more for every 3 voxels). Without room under the soil it does nothing. Its letters: D (yours, then the floor of the cellar), V the walls, k the steps (give D, V and k your colours), #90-#93 its own markers; the union "=" is the letters of your floors and slabs (<union symbol="=" values="…"/> in your program wins over this one).
- <import file="part-door"/>: The door (part-door): a part one lives in, included with <import file="part-door"/> after your walls have risen. You write the seed of the door with O: at least 11 wide, at the foot of a wall and through its whole thickness, on the layer of the floor, with wall above it. The door rises 30 through the wall (as tall as a person), gets its lintel and its jambs (N) and its dark planks (o). Its letters: O the door and o the planks (yours: give them your colours), N the frame; the union "+" is the letters of your walls (<union symbol="+" values="…"/> in your program wins over this one). The actions that open and close it are yours (<action name="open"> on O and o).
- <import file="part-stair"/>: The stair (part-stair): a part one lives in, included with <import file="part-stair"/> after your walls, floors and slabs have risen. You mark the strip of the stair with T, with a rule of yours written with symmetry="()": at least 16 long (x) and 10 wide (y), in the air just above a floor (a storey is 32: the stair is twice as high as it is long). The stair takes the first 16 cells from the small-x end of the strip and gives the rest back to the air, climbs toward large x two voxels up for one forward (a body climbs it at every size), opens the slab above those 16 cells (through a slab of any thickness) and is solid under the steps. A body climbs it only in line: leave at least 10 voxels of free floor before the small-x end (it walks onto the first step from there, not from the side) and floor past the 16th cell, where the stair comes out onto the floor above. Its letters: T the strip (yours), k the steps (give k the colour you want), #90, #91 and #92 its own markers; the union "=" is the letters of your floors and slabs (<union symbol="=" values="…"/> in your program wins over this one). The door is yours.
- <import file="part-window"/>: Rows of windows (part-window), included after the walls have risen, outside <pieces> and before part-slits: mark with U a band of your walls through their whole thickness, as tall as a window with its sill and lintel (8 to 16), with your wall above and under it. On every straight stretch of a face with air in front and past its ends (a corner, a door) it centres a window 8 wide (9 on an odd stretch), then outward piers of 6 and windows of 8 while 3 of wall stay at the end (on a stretch that runs to the edge of the box, from its free end; none on the faces of an inner corner, a room): the frame N, the sill jutting out by one, the glass G, the wall open behind it. What is left of the band stays U: turn it back to your wall after (<prl in="U" out="W"/>). Give N and G your colours.

## Block 1 of 2: the composition. Begin with a few comment lines (the parts of this concept, their letters, where each goes relative to the others, what the seeds change, what fits at each size), then write the root, the first map and level A only: the plan on the coarse grid, no second map. Give every plan letter a <color> with a name. XML only.

## Risposta

```xml
<!--
Fattoria: casa colonica a due piani con portico, fienile laterale, aia recintata, campi coltivati, pozzo e alberi.
Lettere del piano:
  h pavimento casa, w muro esterno casa, j tramezzo interno, s zona scala, d porta d'ingresso, r strada
  p portico, P pilastri del portico
  a pavimento fienile, v muro fienile, y porta fienile
  c aia, f staccionata, g campo coltivato, l solco del campo, Q pozzo, t albero
  m marcatore temporaneo per l'asse d'ingresso (ripulito in h)
Disposizione: corpo principale centrato su H (15x14 celle interne, diviso da j in sala anteriore e stanza posteriore),
porta d al centro del fronte con strada r fino al bordo, scala s nella sala contro j, portico davanti all'ingresso;
dove lo spazio lo consente (Huge+) un fienile laterale (destra o sinistra a caso), aia c con pozzo Q e staccionata f,
campi g/l e alberi t attorno.
I semi variano: profondita' della casa (+0 o +1), lato del fienile, posizione del pozzo, disposizione di solchi e alberi.
Taglie: a Large entra la casa colonica con portico e strada; a Huge si aggiungono fienile, aia, pozzo, staccionata, campi e alberi.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwjsdrpPavycfglQtm">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Corpo principale della casa: 7 dietro H, 6 davanti (+1 a caso), 7 per lato -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="7"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="6"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="7"/>

    <!-- Muri esterni e angoli -->
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Tramezzo interno orizzontale dietro H: divide sala anteriore e stanza posteriore -->
    <all in="h/H" out="j/*" symmetry="()" steps="1"/>
    <all in="jh" out="*j" symmetry="(x)"/>

    <!-- Porta d'ingresso al centro del fronte (3 celle) e strada fino al bordo -->
    <all in="H/h" out="*/m" symmetry="()" steps="1"/>
    <all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <all in="[dr]/E" out="*/r" symmetry="()"/>
    <prl><rule in="m" out="h"/><rule in="H" out="h"/></prl>

    <!-- Zona della scala nella sala anteriore lungo j, 2 celle dal muro sinistro -->
    <one in="wjjjjjjj/whhhhhhh/whhhhhhh" out="********/***ssss*/***ssss*" symmetry="()" steps="1"/>

    <!-- Portico davanti all'ingresso -->
    <all in="w/r" out="*/p" symmetry="()" steps="1"/>
    <all in="wp/E*" out="**/*" symmetry="(x)" steps="0"/>
    <all in="w/E" out="*/p" symmetry="()" steps="1"/>
    <all in="p/E" out="*/p" symmetry="()" steps="1"/>
    <prl in="p" out="E" p="0.0"/>
    <!-- Teniamo il portico solo per 2 celle ai lati della strada -->
    <all in="d/r" out="*/r" symmetry="()" steps="1"/>
    <prl in="p" out="E"/>
    <all in="wr/EE" out="**/*" symmetry="(x)" steps="0"/>
    <all in="dr/EE" out="*/p*" symmetry="(x)" steps="0"/>
    <all in="wr" out="*r" symmetry="(x)" steps="0"/>
    <all in="Er" out="pr" symmetry="(x)" steps="1"/>
    <all in="Ep" out="pp" symmetry="(x)" steps="1"/>
    <all in="pp/EE" out="**/PE" symmetry="(x)" steps="1"/>
    <!-- Pilastri P agli angoli esterni del portico -->
    <prl in="P" out="p"/>
    <one in="wp/Ep" out="**/*P" symmetry="(x)" steps="1"/>

    <!-- Fienile laterale (solo se ci sono almeno 6 celle libere di fianco: Huge+) -->
    <one in="wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE" out="*******/*******/*******/**a****/*******/*******/*******" symmetry="(x)" steps="1"/>
    <all in="wa" out="*a" symmetry="(x)" steps="0"/>
    <all in="aE" out="*a" symmetry="(x)" steps="2"/>
    <all in="E/a" out="a/*" symmetry="()" steps="3"/>
    <all in="a/E" out="*/a" symmetry="()" steps="3"/>
    <all in="aE" out="*v"/>
    <all in="vE/*v" out="*v/**"/>
    <!-- Porta del fienile sul fronte -->
    <one in="aaa/vvv/EEE" out="***/vyv/***" symmetry="()" steps="1"/>

    <!-- Aia attorno alla casa e al fienile (solo dove restano almeno 4 celle libere: Huge+) -->
    <all in="[wv]EEEE" out="*ccc*" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cE" out="*f"/>
    <all in="fE/*f" out="*f/**"/>

    <!-- Collega la porta del fienile alla strada -->
    <markov>
      <one in="yr" out="yr" steps="0"/>
      <path from="y" to="r" on="cfE" color="r" inertia="True"/>
    </markov>

    <!-- Pozzo nell'aia (dove c'e' 3x3 libero) -->
    <one in="ccc/ccc/ccc" out="***/cQc/***" steps="1"/>

    <!-- Campi coltivati fuori dalla staccionata (Huge+) -->
    <all in="fEE" out="*gg" steps="1"/>
    <all in="gE" out="*g" steps="2"/>
    <convchain on="g" black="g" white="l" n="3" steps="10">
      <sample>ggggggg/lllllll/ggggggg/lllllll/ggggggg/lllllll/ggggggg</sample>
    </convchain>

    <!-- Alberi sul terreno libero rimasto -->
    <one in="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE" out="*****/*****/**t**/*****/*****" steps="4"/>
  </map>

  <color symbol="B" value="000000" hidden="True"/>
  <color symbol="E" value="7c9a5e" hidden="True" name="terreno"/>
  <color symbol="H" value="ff00ff" name="origine"/>
  <color symbol="h" value="c8a878" area="house" name="pavimento casa"/>
  <color symbol="w" value="d8cdb8" name="muro casa"/>
  <color symbol="j" value="b8a890" name="tramezzo"/>
  <color symbol="s" value="8c6239" name="scala"/>
  <color symbol="d" value="6e4726" name="porta"/>
  <color symbol="r" value="9e9585" name="strada"/>
  <color symbol="p" value="b5a58d" area="porch" name="portico"/>
  <color symbol="P" value="5c3a21" name="pilastro portico"/>
  <color symbol="a" value="b89664" area="barn" name="fienile"/>
  <color symbol="v" value="9e7b56" name="muro fienile"/>
  <color symbol="y" value="5e3b1e" name="porta fienile"/>
  <color symbol="c" value="c2b280" area="yard" name="aia"/>
  <color symbol="f" value="7a5838" name="staccionata"/>
  <color symbol="g" value="6f8c46" area="field" name="campo"/>
  <color symbol="l" value="597036" area="field" name="solco"/>
  <color symbol="Q" value="6c7a89" name="pozzo"/>
  <color symbol="t" value="3d6e35" name="albero"/>
  <color symbol="m" value="ffaa00" name="marcatore"/>
</sequence>
```
