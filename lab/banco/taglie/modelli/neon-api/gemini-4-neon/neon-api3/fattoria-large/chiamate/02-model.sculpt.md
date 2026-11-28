# model.sculpt · gemini-4-neon · 73 s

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
Fattoria: casa colonica a due piani con fienile laterale, aia, orto, pozzo, staccionata e alberi.
Lettere del piano:
  h = interno casa (sala e stanza al piano terra, divise da muro interno j)
  w = muro esterno della casa
  j = muro divisorio interno
  s = zona scala interna
  d = porta d'ingresso sul davanti (3 celle = 15 voxel)
  r = strada sterrata fino al bordo anteriore
  a = fienile / tettoia laterale (presente da Huge in poi)
  v = muro del fienile
  c = aia / cortile (da Huge in poi)
  g = orto / campo coltivato (trama convchain nell'aia)
  x = staccionata attorno all'aia
  Q = pozzo nell'aia
  t = alberi sparsi sul terreno libero
  m = segnaposto temporaneo (pulito a fine piano)
Cosa cambia tra i semi: posizione della scala s, lato del fienile a, trama dell'orto g, posizione del pozzo Q e degli alberi t.
Cosa entra alle taglie: a Large la casa colonica a due piani con due stanze e strada; a Huge si aggiungono fienile laterale, aia, orto, staccionata, pozzo e alberi.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwjsdravcgxQtm">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Corpo principale della casa colonica: 15x13 celle interne (75x65 voxel) -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="6"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="6"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="7"/>

    <!-- Muri esterni della casa -->
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Porta d'ingresso sul davanti (3 celle) e strada fino al bordo -->
    <all in="H/h" out="*/m" symmetry="()" steps="1"/>
    <all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="[dr]/E" out="*/r" symmetry="()"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <all in="rE" out="*r" symmetry="(x)" steps="1"/>
    <prl in="m" out="h"/>

    <!-- Muro interno divisorio lungo x attraverso il centro H: due stanze da 75x30 voxel -->
    <prl in="H" out="j"/>
    <all in="jh" out="*j" symmetry="(x)"/>

    <!-- Zona della scala lungo il muro interno, lato sala anteriore -->
    <one in="jjjjjjjjjj/hhhhhhhhhh/hhhhhhhhhh" out="**********/***ssss***/***ssss***" symmetry="()" steps="1"/>

    <!-- Fienile laterale (solo se c'è abbastanza terreno libero, da Huge in poi) -->
    <one in="EEEEEEw/EEEEEEw/EEEEEEw" out="*******/*****a*/*******" symmetry="(x)" steps="1"/>
    <all in="Ea" out="a*" symmetry="(x)" steps="3"/>
    <all in="E/a" out="a/*" symmetry="()" steps="3"/>
    <all in="a/E" out="*/a" symmetry="()" steps="3"/>
    <all in="aE" out="*v"/>
    <all in="vE/*v" out="*v/**"/>

    <!-- Aia attorno alla fattoria dove il terreno prosegue -->
    <all in="[wv]EEEE" out="*cc**" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Orto / campo nell'aia tramite convchain -->
    <convchain on="c" black="c" white="g" n="3" steps="6">
      <sample>cccgggg/cccgggg/cccgggc/ggccccc/ggcccgg/gggccgg/cggggcc</sample>
    </convchain>

    <!-- Staccionata attorno all'aia e all'orto -->
    <all in="[cg]EE" out="*x*" steps="1"/>
    <all in="xE/*x" out="*x/**"/>

    <!-- Pozzo nell'aia -->
    <one in="ccc/ccc/ccc" out="***/***/*Q*" steps="1"/>

    <!-- Alberi sul terreno libero -->
    <one in="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE" out="*****/*****/**t**/*****/*****" steps="4"/>
  </map>

  <color symbol="E" value="6f8c4e" hidden="True"/>
  <color symbol="H" value="ff0000" name="Origine"/>
  <color symbol="h" value="c8a27a" name="Pavimento della casa" area="house"/>
  <color symbol="w" value="d9cdb8" name="Muro della casa"/>
  <color symbol="j" value="b8a890" name="Muro interno"/>
  <color symbol="s" value="8c5a32" name="Scala interna"/>
  <color symbol="d" value="6b4226" name="Porta d'ingresso"/>
  <color symbol="r" value="b09a78" name="Strada sterrata" area="road"/>
  <color symbol="a" value="b58d5a" name="Pavimento del fienile" area="barn"/>
  <color symbol="v" value="7a5230" name="Muro del fienile"/>
  <color symbol="c" value="a89f78" name="Aia" area="yard"/>
  <color symbol="g" value="5a7a3a" name="Orto" area="field"/>
  <color symbol="x" value="6e4b2a" name="Staccionata"/>
  <color symbol="Q" value="788088" name="Pozzo"/>
  <color symbol="t" value="3d6b35" name="Albero"/>
  <color symbol="m" value="ff00ff" hidden="True"/>
</sequence>

## What the game made of it
### large, seed 1: grid 20×20×80, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E marker, h Pavimento della casa, w Muro della casa, j Muro interno, s Scala interna, d Porta d'ingresso, r Strada sterrata
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEE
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
EEwhhhsssshhhhhhhhwE
EEwhhhsssshhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwwwwwwwdddwwwwwwwE
EEEEEEEEErrrEEEEEEEE
EEEEEEEEErrrEEEEEEEE
```
### large, seed 2: grid 20×20×80, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E marker, h Pavimento della casa, w Muro della casa, j Muro interno, s Scala interna, d Porta d'ingresso, r Strada sterrata
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEE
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
EEwhhhhhsssshhhhhhwE
EEwhhhhhsssshhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwwwwwwwdddwwwwwwwE
EEEEEEEEErrrEEEEEEEE
EEEEEEEEErrrEEEEEEEE
```
### large, seed 3: grid 20×20×80, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E marker, h Pavimento della casa, w Muro della casa, j Muro interno, s Scala interna, d Porta d'ingresso, r Strada sterrata
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEE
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
EEwhhhhhhhsssshhhhwE
EEwhhhhhhhsssshhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwwwwwwwdddwwwwwwwE
EEEEEEEEErrrEEEEEEEE
EEEEEEEEErrrEEEEEEEE
```
### huge, seed 1: grid 30×30×120, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E marker, h Pavimento della casa, w Muro della casa, j Muro interno, s Scala interna, d Porta d'ingresso, r Strada sterrata, a Pavimento del fienile, v Muro del fienile, c Aia, g Orto, x Staccionata, Q Pozzo, t Albero
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEtEEEEEEEtEEEEEEEEtEEtEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
ExxxxxxxxxxxxxxxxxxxxxxxxxxEEE
ExgggccggccggccgggccccgggcxEEE
ExgggccggccggccgggccccgggcxEEE
ExccccgwwwwwwwwwwwwwwwwwccxEEE
ExgccQgwhhhhhhhhhhhhhhhwggxEEE
ExgccccwhhhhhhhhhhhhhhhwggxEEE
ExccggcwhhhhhhhhhhhhhhhwggxEEE
ExcgggcwhhhhhhhhhhhhhhhwggxEEE
ExcggccwhhhhhhhhhhhhhhhwggxEEE
ExcggccwhhhhhhhhhhhhhhhwggxEEE
EEvvvvvwjjjjjjjjjjjjjjjwccxEEE
EEvaaaawhhhsssshhhhhhhhwccxEEE
EEvaaaawhhhsssshhhhhhhhwccxEEE
EEvaaaawhhhhhhhhhhhhhhhwccxEEE
EEvaaaawhhhhhhhhhhhhhhhwccxEEE
EEvaaaawhhhhhhhhhhhhhhhwccxEEE
EEvaaaawhhhhhhhhhhhhhhhwggxEEE
EEvaaaawwwwwwwdddwwwwwwwggxEEE
EEvvvvvccgggggrrrcgggcccccxEEE
ExgccggccgggggrrrcgggcccccxEEE
ExgccggcccccccrrrxxxxxxxxxxEEE
ExxxxxxxxxxxxxrrrEEEEEEEEEEEEE
EEEEEEEEEEEEEErrrEEEEEEEEEEEEE
EEEEEEEEEEEEEErrrEEEEEEEEEEEEE
EEEEEEEEEEEEEErrrEEEEEEEEEEEEE
```
How much the plans of the seeds differ: 0.05 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).

## Block 2 of 2: the whole program. First correct the composition if the plans say so (the concept, the variety between the seeds, the box, the road to the edge, what the larger size holds). Then add the second map with a block for every plan letter, the heights (the columns, the strip of the stair, the slabs) and the full scale (the doors, the parts included, windows, roofs, cleaning, the colours, the actions). Answer with the whole program.

## Risposta

<!--
Fattoria: casa colonica a due piani con fienile laterale, aia, orto, pozzo, staccionata e alberi.
Lettere del piano:
  h = interno casa (sala e stanza al piano terra, divise da muro interno j)
  w = muro esterno della casa
  j = muro divisorio interno
  i = porta interna tra le due stanze
  s = zona scala interna
  d = porta d'ingresso sul davanti (3 celle = 15 voxel)
  r = strada sterrata fino al bordo anteriore
  a = fienile laterale (presente da Huge in poi)
  v = muro del fienile
  c = aia / cortile (da Huge in poi)
  g = orto / campo coltivato (trama convchain nell'aia)
  x = staccionata attorno all'aia
  Q = pozzo nell'aia
  t = alberi sparsi sul terreno libero
  m = segnaposto temporaneo (pulito a fine piano)
Cosa cambia tra i semi: larghezza della casa, posizione della scala s e della porta interna i, lato del fienile a, trama dell'orto g, posizione del pozzo Q e degli alberi t.
Cosa entra alle taglie: a Large la casa colonica a due piani con due stanze, scala, camino e strada; a Huge si aggiungono fienile laterale, aia, orto, staccionata, pozzo e alberi.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwjisdravcgxQtm">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Corpo principale della casa colonica: 13-15 x 13 celle interne (65-75 x 65 voxel) -->
    <all in="E[Hh]" out="h*" symmetry="()" steps="6"/>
    <all in="[Hh]E" out="*h" symmetry="()" steps="6"/>
    <prl in="Eh" out="h*" p="0.5" steps="1" symmetry="()"/>
    <prl in="hE" out="*h" p="0.5" steps="1" symmetry="()"/>
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="6"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="6"/>

    <!-- Muri esterni della casa -->
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Porta d'ingresso sul davanti (3 celle) e strada fino al bordo -->
    <all in="H/h" out="*/m" symmetry="()" steps="1"/>
    <all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="[dr]/E" out="*/r" symmetry="()"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <all in="rE" out="*r" symmetry="(x)" steps="1"/>
    <prl in="m" out="h"/>

    <!-- Muro interno divisorio lungo x attraverso il centro H -->
    <prl in="H" out="j"/>
    <all in="jh" out="*j" symmetry="(x)"/>

    <!-- Zona della scala lungo il muro interno, lato sala anteriore -->
    <one in="jjjjjjjjjj/hhhhhhhhhh/hhhhhhhhhh" out="**********/***ssss***/***ssss***" symmetry="()" steps="1"/>

    <!-- Porta interna nel muro divisorio, libera dalla scala -->
    <one in="hhhhh/jjjjj/hhhhh" out="*****/**i**/*****" symmetry="()" steps="1"/>
    <all in="ij" out="*i" symmetry="(x)" steps="1"/>

    <!-- Fienile laterale (solo se c'è abbastanza terreno libero, da Huge in poi) -->
    <one in="EEEEEEw/EEEEEEw/EEEEEEw" out="*******/*****a*/*******" symmetry="(x)" steps="1"/>
    <all in="Ea" out="a*" symmetry="(x)" steps="3"/>
    <all in="E/a" out="a/*" symmetry="()" steps="3"/>
    <all in="a/E" out="*/a" symmetry="()" steps="3"/>
    <all in="aE" out="*v"/>
    <all in="vE/*v" out="*v/**"/>

    <!-- Aia attorno alla fattoria dove il terreno prosegue -->
    <all in="[wv]EEEE" out="*cc**" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Orto / campo nell'aia tramite convchain -->
    <convchain on="c" black="c" white="g" n="3" steps="6">
      <sample>cccgggg/cccgggg/cccgggc/ggccccc/ggcccgg/gggccgg/cggggcc</sample>
    </convchain>

    <!-- Staccionata attorno all'aia e all'orto -->
    <all in="[cg]EE" out="*x*" steps="1"/>
    <all in="xE/*x" out="*x/**"/>

    <!-- Pozzo nell'aia -->
    <one in="ccc/ccc/ccc" out="***/***/*Q*" steps="1"/>

    <!-- Alberi sul terreno libero -->
    <one in="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE" out="*****/*****/**t**/*****/*****" steps="4"/>

    <map scale="5 5 1" values="BEhwjisdavxQtWJfFRVAPXqLCKMYZpOoNTkUG#20#21#90#91#92">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="j" out="jjjjj/jjjjj/jjjjj/jjjjj/jjjjj"/>
      <rule in="i" out="iiiii/iiiii/iiiii/iiiii/iiiii"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="r" out="MMMMM/MMMMM/MMMMM/MMMMM/MMMMM"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="c" out="YYYYY/YYYYY/YYYYY/YYYYY/YYYYY"/>
      <rule in="g" out="ZZZZZ/ZZZZZ/ZZZZZ/ZZZZZ/ZZZZZ"/>
      <rule in="x" out="EEEEE/EExEE/ExxxE/EExEE/EEEEE"/>
      <rule in="Q" out="qqqqq/qpppq/qpppq/qpppq/qqqqq"/>
      <rule in="t" out="EEEEE/EEEEE/EEtEE/EEEEE/EEEEE"/>

      <union symbol="+" values="WJ"/>
      <union symbol="=" values="fF"/>

      <!-- B. Le altezze: pareti esterne casa (2 piani = 64 voxel) -->
      <all in="B w" out="w W" steps="6"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="12"/>
      <all in="B w" out="w W" steps="6"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="12"/>
      <prl in="w" out="R"/>

      <!-- Porta d'ingresso (seme O a z=0, muro W sopra, finestra al primo piano) -->
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d W" steps="31"/>
      <all in="B d" out="d W" steps="6"/>
      <all in="B d" out="d U" steps="14"/>
      <all in="B d" out="d W" steps="12"/>
      <prl in="d" out="R"/>

      <!-- Muro interno e porta interna (piano terra) -->
      <all in="B j" out="j J" steps="32"/>
      <all in="B j" out="j F" steps="1"/>
      <all in="B j" out="j B" steps="31"/>
      <prl in="j" out="R"/>

      <all in="B i" out="i O" steps="1"/>
      <all in="B i" out="i J" steps="31"/>
      <all in="B i" out="i F" steps="1"/>
      <all in="B i" out="i B" steps="31"/>
      <prl in="i" out="R"/>

      <!-- Pavimenti, zona scala e solaio -->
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

      <!-- Fienile laterale (1 piano = 36 voxel) -->
      <all in="B v" out="v V" steps="36"/>
      <prl in="v" out="P"/>
      <all in="B a" out="a A" steps="1"/>
      <all in="B a" out="a B" steps="35"/>
      <prl in="a" out="P"/>

      <!-- Staccionata, pozzo e alberi -->
      <all in="B x" out="x X" steps="10"/>
      <prl in="x" out="X"/>

      <all in="B q" out="q *" steps="8"/>

      <all in="B t" out="t L" steps="16"/>
      <prl in="t" out="C"/>
      <all in="CB" out="*C" steps="4"/>
      <all in="B C" out="C *" steps="4"/>

      <!-- C. Scala intera: porte, scala, finestre, tetti, camino -->
      <import file="part-door"/>
      <import file="part-stair"/>
      <import file="part-window"/>
      <prl in="U" out="W"/>

      <!-- Tetto a padiglione della casa -->
      <all in="RB" out="*R" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**" out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="12" symmetry="()"/>

      <!-- Tetto a padiglione del fienile -->
      <all in="PB" out="*P" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **P**/**P**/PPPPP/**P**/**P**" out="*****/*****/**P**/*****/***** *****/*****/*****/*****/*****" steps="6" symmetry="()"/>

      <!-- Camino in mattoni sul tetto della casa -->
      <one in="B B R" out="* K *" steps="1" symmetry="()"/>
      <all in="B K" out="K *" steps="10"/>
      <all in="KB" out="*K" steps="1"/>
    </map>
  </map>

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

  <color symbol="E" value="6f8c4e" hidden="True"/>
  <color symbol="W" value="e6dcc8" name="Intonaco della casa"/>
  <color symbol="J" value="d4c8b4" name="Muro interno"/>
  <color symbol="f" value="b88b5a" name="Pavimento di legno" area="house"/>
  <color symbol="F" value="a67848" name="Solaio di legno"/>
  <color symbol="R" value="b84a39" name="Tegole della casa"/>
  <color symbol="V" value="7a5230" name="Legno del fienile"/>
  <color symbol="A" value="9c7a4c" name="Pavimento del fienile" area="barn"/>
  <color symbol="P" value="8c4a32" name="Tetto del fienile"/>
  <color symbol="X" value="6e4b2a" name="Staccionata"/>
  <color symbol="q" value="788088" name="Pietra del pozzo"/>
  <color symbol="p" value="4a80a8" name="Acqua del pozzo"/>
  <color symbol="L" value="5c3d24" name="Tronco"/>
  <color symbol="C" value="3d6b35" name="Chioma"/>
  <color symbol="K" value="8f3d2e" name="Camino"/>
  <color symbol="M" value="b09a78" name="Strada sterrata" area="road"/>
  <color symbol="Y" value="a89f78" name="Aia" area="yard"/>
  <color symbol="Z" value="5a7a3a" name="Orto" area="field"/>
  <color symbol="O" value="7d4e2d" name="Porta di legno"/>
  <color symbol="o" value="5c371e" name="Assi della porta"/>
  <color symbol="N" value="4a3222" name="Infisso di legno"/>
  <color symbol="G" value="8cb8cc" name="Vetro della finestra"/>
  <color symbol="k" value="8c5a32" name="Gradini di legno"/>
  <color symbol="T" value="8c5a32" hidden="True"/>
  <color symbol="U" value="e6dcc8" hidden="True"/>
  <color symbol="#20" value="000000" hidden="True"/>
  <color symbol="#21" value="000000" hidden="True"/>
  <color symbol="#90" value="000000" hidden="True"/>
  <color symbol="#91" value="000000" hidden="True"/>
  <color symbol="#92" value="000000" hidden="True"/>
</sequence>
