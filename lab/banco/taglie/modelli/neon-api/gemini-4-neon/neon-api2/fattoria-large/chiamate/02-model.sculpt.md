# model.sculpt · gemini-4-neon · 55 s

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

## Your program so far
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

## What the game made of it
### large, seed 1: grid 20×20×80, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E terreno, h pavimento casa, w muro casa, j tramezzo, s scala, d porta, r strada, p portico
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEE
EEwwwwwwwwwwwwwwwwwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwjjjjjjjjjjjjjjjwE
EEwhhsssshhhhhhhhhwE
EEwhhsssshhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwwwwwwwdddwwwwwwwE
EEEEEEEpprrrppEEEEEE
EEEEEEEpprrrppEEEEEE
```
### large, seed 2: grid 20×20×80, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E terreno, h pavimento casa, w muro casa, j tramezzo, s scala, d porta, r strada, p portico
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEE
EEwwwwwwwwwwwwwwwwwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwjjjjjjjjjjjjjjjwE
EEwhhsssshhhhhhhhhwE
EEwhhsssshhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwwwwwwwdddwwwwwwwE
EEEEEEEpprrrppEEEEEE
EEEEEEEpprrrppEEEEEE
```
### large, seed 3: grid 20×20×80, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E terreno, h pavimento casa, w muro casa, j tramezzo, s scala, d porta, r strada, p portico
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEE
EEwwwwwwwwwwwwwwwwwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwjjjjjjjjjjjjjjjwE
EEwhhsssshhhhhhhhhwE
EEwhhsssshhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwwwwwwwdddwwwwwwwE
EEEEEEEpprrrppEEEEEE
```
### huge, seed 1: grid 30×30×120, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E terreno, h pavimento casa, w muro casa, j tramezzo, s scala, d porta, r strada, p portico, a fienile, v muro fienile, y porta fienile, c aia, f staccionata, g campo, l solco, Q pozzo
Plan (the letter of every cell):
```
EEggggggggggllllllllllllllgggl
Eggggggggggggggggggggggggggggl
llllllllllllllllllllllllllllll
lglfffffffffffffffffffffffffff
lglfcccccccccccccccccccccccccf
lglfcccccccccccccccccccccccccf
lglfcccccccccccccccccccccQcccf
lglfcccwwwwwwwwwwwwwwwwwcccccf
lglfcccwhhhhhhhhhhhhhhhwcccccf
lglfcccwhhhhhhhhhhhhhhhwcccccf
gglfcccwhhhhhhhhhhhhhhhwvvvvvl
gglfcccwhhhhhhhhhhhhhhhwaaaavl
gglfcccwhhhhhhhhhhhhhhhwaaaavl
gglfcccwhhhhhhhhhhhhhhhwaaaavl
lglfcccwjjjjjjjjjjjjjjjwaaaavE
lglfcccwhhsssshhhhhhhhhwaaaavg
lglfcccwhhsssshhhhhhhhhwaaaavg
lglfcccwhhhhhhhhhhhhhhhwaaaavg
lglfcccwhhhhhhhhhhhhhhhwvyvvvg
lglfcccwhhhhhhhhhhhhhhhwcccccf
lglfcccwhhhhhhhhhhhhhhhwcccccf
lglfcccwhhhhhhhhhhhhhhhwcccccf
lglfcccwwwwwwwdddwwwwwwwcccccf
lglfccccccccpprrrppccccccccccf
lglfccccccccpprrrppccccccccccf
lglfccccccccpprrrppccccccccccf
lglfffffffffpprrrppfffffffffff
lgllllllllllpprrrppllllllllllg
Egggggggggggpprrrppggggggggggl
EEllllllllllpprrrppggggggggggl
```
How much the plans of the seeds differ: 0.10 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).

## Block 2 of 2: the whole program. First correct the composition if the plans say so (the concept, the variety between the seeds, the box, the road to the edge, what the larger size holds). Then add the second map with a block for every plan letter, the heights (the columns, the strip of the stair, the slabs) and the full scale (the doors, the parts included, windows, roofs, cleaning, the colours, the actions). Answer with the whole program.

## Risposta

<!--
Fattoria: casa colonica a due piani con portico, fienile laterale, aia recintata, campi coltivati, pozzo e alberi.
Lettere del piano:
  h pavimento casa, w muro esterno casa, j tramezzo interno, s zona scala, d porta d'ingresso, r strada
  p portico, P pilastri del portico
  a pavimento fienile, v muro fienile, y porta fienile
  c aia, x staccionata, g campo coltivato, l solco del campo, Q pozzo, t albero
  m marcatore temporaneo (ripulito), Y marcatore collegamento fienile (ripulito)
Disposizione: corpo principale centrato su H (13-15 x 13-15 celle interne, diviso da j in sala anteriore e stanza posteriore),
porta d al centro del fronte con portico p/P davanti all'ingresso e strada r fino al bordo, scala s nella sala contro j;
a Huge si aggiungono fienile laterale a/v/y collegato alla strada, aia c con pozzo Q e staccionata x, campi g/l e alberi t.
I semi variano: larghezza e profondita' della casa, posizione del tramezzo e della scala, lato del fienile, pozzo, solchi e alberi.
Taglie: a Large entra la casa colonica con portico e strada; a Huge si aggiungono fienile, aia, pozzo, staccionata, campi e alberi.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwjsdrpPavycxglQtmY">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Corpo principale della casa: 6-7 dietro H, 6-7 davanti, 6-7 per lato -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="6"/>
    <prl in="E/h" out="h/*" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="6"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="6"/>
    <prl in="hE" out="*h" p="0.5" steps="1" symmetry="()"/>
    <prl in="Eh" out="h*" p="0.5" steps="1" symmetry="()"/>

    <!-- Muri esterni e angoli -->
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Tramezzo interno orizzontale (su H o 1 cella dietro) -->
    <one in="h/H" out="j/*" symmetry="()" steps="1"/>
    <all in="jh" out="*j" symmetry="(x)"/>

    <!-- Porta d'ingresso al centro del fronte (3 celle) -->
    <all in="H/h" out="*/m" symmetry="()" steps="1"/>
    <all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <prl><rule in="m" out="h"/><rule in="H" out="h"/></prl>

    <!-- Portico davanti all'ingresso: 2 celle profondo, 7 celle largo, pilastri P agli angoli -->
    <all in="d/E" out="*/p" symmetry="()" steps="1"/>
    <all in="p/E" out="*/p" symmetry="()" steps="1"/>
    <all in="pE" out="*p" symmetry="(x)" steps="2"/>
    <all in="Ep/EE" out="*P/**" symmetry="(x)" steps="1"/>

    <!-- Strada dal portico fino al bordo del lotto (3 celle larga) -->
    <all in="d/p" out="*/m" symmetry="()" steps="1"/>
    <all in="m/p" out="*/m" symmetry="()" steps="1"/>
    <all in="[mr]/E" out="*/r" symmetry="()"/>
    <prl in="m" out="p"/>

    <!-- Zona della scala nella sala anteriore lungo j (a sinistra o a destra) -->
    <one in="wjjjjjjj/whhhhhhh/whhhhhhh" out="********/***ssss*/***ssss*" symmetry="(x)" steps="1"/>

    <!-- Fienile laterale (solo se ci sono almeno 6 celle libere di fianco: Huge+) -->
    <one in="wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE" out="*******/*******/*******/**a****/*******/*******/*******" symmetry="(x)" steps="1"/>
    <all in="aE" out="*a" symmetry="(x)" steps="2"/>
    <all in="E/a" out="a/*" symmetry="()" steps="3"/>
    <all in="a/E" out="*/a" symmetry="()" steps="3"/>
    <all in="aE" out="*v"/>
    <all in="vE/*v" out="*v/**"/>
    <!-- Porta del fienile sul fronte (3 celle larga) -->
    <one in="aaa/vvv/EEE" out="***/yyy/***" symmetry="()" steps="1"/>

    <!-- Aia attorno alla casa e al fienile (solo dove restano almeno 4 celle libere: Huge+) -->
    <all in="[wv]EEEE" out="*ccc*" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cE" out="*x"/>
    <all in="xE/*x" out="*x/**"/>

    <!-- Collega la porta del fienile alla strada -->
    <markov>
      <one in="yr" out="Yr"/>
      <path from="y" to="r" on="cx" color="r" inertia="True"/>
    </markov>
    <prl in="Y" out="y"/>

    <!-- Pozzo nell'aia (dove c'e' 3x3 libero) -->
    <one in="ccc/ccc/ccc" out="***/cQc/***" steps="1"/>

    <!-- Campi coltivati fuori dalla staccionata (Huge+) -->
    <all in="xEE" out="*gg" steps="1"/>
    <all in="gE" out="*g" steps="2"/>
    <convchain on="g" black="g" white="l" n="3" steps="10">
      <sample>ggggggg/lllllll/ggggggg/lllllll/ggggggg/lllllll/ggggggg</sample>
    </convchain>

    <!-- Alberi sul terreno libero rimasto -->
    <one in="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE" out="*****/*****/**t**/*****/*****" steps="4"/>

    <map scale="5 5 1" values="BEhwjsdrpPavycxglQtWVfFRJNOoGkbKqAL#20#21#90#91#92UT">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="j" out="jjjjj/jjjjj/jjjjj/jjjjj/jjjjj"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="p" out="ppppp/ppppp/ppppp/ppppp/ppppp"/>
      <rule in="P" out="ppppp/pPPPp/pPPPp/pPPPp/ppppp"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="y" out="yyyyy/yyyyy/yyyyy/yyyyy/yyyyy"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="x" out="ccccc/ccccc/cxxx c/ccccc/ccccc"/>
      <rule in="g" out="ggggg/ggggg/ggggg/ggggg/ggggg"/>
      <rule in="l" out="lllll/lllll/lllll/lllll/lllll"/>
      <rule in="Q" out="QQQQQ/QAAAQ/QAAAQ/QAAAQ/QQQQQ"/>
      <rule in="t" out="EEEEE/EtttE/EtttE/EtttE/EEEEE"/>

      <union symbol="+" values="WV"/>
      <union symbol="=" values="fF"/>

      <!-- B. Altezze: casa colonica (2 piani = 64 voxel) -->
      <!-- Muri esterni w: 2 piani con fascia finestre U -->
      <all in="B w" out="w W" steps="6"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="12"/>
      <all in="B w" out="w W" steps="6"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="12"/>
      <prl in="w" out="R"/>

      <!-- Porta d'ingresso d: seme O a z=0, muro W al piano terra, fascia U al primo piano -->
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d W" steps="31"/>
      <all in="B d" out="d W" steps="6"/>
      <all in="B d" out="d U" steps="14"/>
      <all in="B d" out="d W" steps="12"/>
      <prl in="d" out="R"/>

      <!-- Tramezzo interno j: muro W al piano terra, solaio F a z=32, aria sopra -->
      <all in="B j" out="j W" steps="32"/>
      <all in="B j" out="j F" steps="1"/>
      <all in="B j" out="j B" steps="31"/>
      <prl in="j" out="R"/>

      <!-- Pavimenti e scala h, s -->
      <all steps="1">
        <rule in="B h" out="h f"/>
        <rule in="B s" out="s f"/>
      </all>
      <all in="B s" out="s T" steps="1"/>
      <all in="B h" out="h B" steps="31"/>
      <all in="B s" out="s B" steps="30"/>
      <all steps="1">
        <rule in="B h" out="h F"/>
        <rule in="B s" out="s F"/>
      </all>
      <all steps="31">
        <rule in="B h" out="h B"/>
        <rule in="B s" out="s B"/>
      </all>
      <prl>
        <rule in="h" out="R"/>
        <rule in="s" out="R"/>
      </prl>

      <!-- Portico p e pilastri P: tettoia a z=34 (33 voxel liberi sotto) -->
      <all in="B p" out="p q" steps="1"/>
      <all in="B p" out="p B" steps="33"/>
      <prl in="p" out="J"/>
      <all in="B P" out="P b" steps="34"/>
      <prl in="P" out="J"/>

      <!-- Fienile a, v, y: 1 piano alto (40 voxel) con tetto J -->
      <all in="B v" out="v V" steps="8"/>
      <all in="B v" out="v U" steps="12"/>
      <all in="B v" out="v V" steps="20"/>
      <prl in="v" out="J"/>

      <all in="B y" out="y O" steps="1"/>
      <all in="B y" out="y V" steps="39"/>
      <prl in="y" out="J"/>

      <all in="B a" out="a f" steps="1"/>
      <all in="B a" out="a B" steps="39"/>
      <prl in="a" out="J"/>

      <!-- Staccionata x: 10 voxel alta -->
      <all in="B x" out="x b" steps="10"/>
      <prl in="x" out="b"/>

      <!-- Pozzo Q: anello in pietra alto 12 -->
      <all in="B Q" out="Q Q" steps="11"/>

      <!-- Alberi t: tronco b alto 18 e chioma L -->
      <all in="B t" out="t b" steps="18"/>
      <prl in="t" out="L"/>
      <all in="LB" out="*L" steps="4"/>
      <all in="B L" out="L *" steps="4"/>

      <!-- C. Scala piena: porta interna nel tramezzo, parti incluse, tetti, camino -->
      <!-- Porta interna nel tramezzo tra le due stanze (11 voxel larga) -->
      <one in="f/W/W/W/W/W/f" out="*/O/O/O/O/O/*" symmetry="()" steps="1"/>
      <all in="OW" out="*O" symmetry="(x)" steps="5"/>

      <import file="part-door"/>
      <import file="part-stair"/>
      <import file="part-window"/>
      <prl in="U" out="W"/>

      <!-- Tetti spioventi: grondaia + falde 1:2 -->
      <all in="RB" out="*R" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**" out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="14" symmetry="()"/>

      <all in="JB" out="*J" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **J**/**J**/JJJJJ/**J**/**J**" out="*****/*****/**J**/*****/***** *****/*****/*****/*****/*****" steps="8" symmetry="()"/>

      <!-- Camino sul tetto della casa -->
      <one in="B B R" out="* K *" steps="1" symmetry="()"/>
      <all in="B K" out="K *" steps="10"/>
    </map>
  </map>

  <color symbol="B" value="000000" hidden="True"/>
  <color symbol="E" value="7c9a5e" hidden="True" name="terreno"/>
  <color symbol="H" value="ff00ff" hidden="True" name="origine"/>
  <color symbol="W" value="e0d5c0" name="muro intonacato"/>
  <color symbol="V" value="9e7348" name="legno del fienile"/>
  <color symbol="f" value="c49a6c" area="house" name="pavimento in legno"/>
  <color symbol="F" value="a88258" name="solaio"/>
  <color symbol="R" value="b84a32" name="tetto in coppi"/>
  <color symbol="J" value="5e4b3c" name="tetto in scandole"/>
  <color symbol="N" value="6e4e35" name="cornice in legno"/>
  <color symbol="O" value="7d4e2d" name="porta"/>
  <color symbol="o" value="54321a" name="assi della porta"/>
  <color symbol="G" value="8cb8c9" name="vetro"/>
  <color symbol="k" value="8c6239" name="gradini"/>
  <color symbol="b" value="5c3a21" name="trave in legno"/>
  <color symbol="K" value="9c4436" name="camino in mattoni"/>
  <color symbol="q" value="b5a894" area="porch" name="lastricato del portico"/>
  <color symbol="r" value="999082" name="strada in pietra"/>
  <color symbol="c" value="c8b88a" area="yard" name="aia"/>
  <color symbol="g" value="759448" area="field" name="campo coltivato"/>
  <color symbol="l" value="5c7538" area="field" name="solco"/>
  <color symbol="Q" value="7d848c" name="pietra del pozzo"/>
  <color symbol="A" value="4a8eb2" name="acqua"/>
  <color symbol="L" value="467a3a" name="chioma"/>
  <color symbol="#20" value="000000" hidden="True"/>
  <color symbol="#21" value="000000" hidden="True"/>
  <color symbol="#90" value="000000" hidden="True"/>
  <color symbol="#91" value="000000" hidden="True"/>
  <color symbol="#92" value="000000" hidden="True"/>
  <color symbol="U" value="e0d5c0" name="fascia finestre"/>
  <color symbol="T" value="8c6239" name="zona scala"/>
  <color symbol="h" value="c49a6c" area="house" name="pavimento casa"/>
  <color symbol="w" value="e0d5c0" name="muro casa"/>
  <color symbol="j" value="b8a890" name="tramezzo"/>
  <color symbol="s" value="8c6239" name="scala"/>
  <color symbol="d" value="7d4e2d" name="porta"/>
  <color symbol="p" value="b5a894" area="porch" name="portico"/>
  <color symbol="P" value="5c3a21" name="pilastro portico"/>
  <color symbol="a" value="b89664" area="barn" name="fienile"/>
  <color symbol="v" value="9e7348" name="muro fienile"/>
  <color symbol="y" value="5e3b1e" name="porta fienile"/>
  <color symbol="x" value="7a5838" name="staccionata"/>
  <color symbol="t" value="467a3a" name="albero"/>
  <color symbol="m" value="ffaa00" hidden="True" name="marcatore"/>
  <color symbol="Y" value="ffaa00" hidden="True" name="marcatore"/>

  <action name="open" label="Apri la porta">
    <all>
      <rule in="O" out="#20"/>
      <rule in="o" out="#21"/>
    </all>
  </action>
  <action name="close" label="Chiudi la porta">
    <all>
      <rule in="#20" out="O"/>
      <rule in="#21" out="o"/>
    </all>
  </action>
</sequence>
