# model.sculpt · gemini-4-neon · 64 s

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
Fattoria (casa colonica a due piani con portico, fienile laterale, aia, pozzo, orto e alberi):
- Corpo principale (h pavimento, w muro esterno, j muro interno divisorio, s zona scala): due piani, circa 75x65 voxel interni, diviso in due stanze (sala anteriore e stanza posteriore) con porta interna; scala lungo il muro divisorio.
- Ingresso anteriore: porta d (3 celle), portico p con pilastri b, strada r fino al bordo anteriore.
- Variazioni tra i semi: profondità del corpo (12 o 13 celle), posizione della scala lungo il muro interno, lato del fienile (destra o sinistra), posizione di pozzo, orto e alberi.
- A Large (20x20): casa principale a due piani con due stanze, scala, portico e strada.
- A Huge (30x30): si aggiungono il fienile laterale (a pavimento, v muri), l'aia (c) cinta da steccato (x), il pozzo (Q), l'orto (l) e gli alberi (t).
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwjsdpbravcxlQtm">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Corpo principale attorno a H: 15 celle largo, 12-13 celle profondo -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="7"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="5"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="7"/>
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Muro interno orizzontale che divide la sala anteriore dalla stanza posteriore -->
    <one in="h/H" out="j/*" symmetry="()" steps="1"/>
    <all in="jh" out="*j" symmetry="(x)"/>

    <!-- Zona scala lungo il muro interno nella sala anteriore (4x2 celle, con 2 celle di pianerottolo prima e dopo) -->
    <one in="jjjjjjjj/hhhhhhhh/hhhhhhhh" out="********/**ssss**/**ssss**" symmetry="()" steps="1"/>

    <!-- Porta anteriore centrata su H, portico con pilastri e strada fino al bordo -->
    <all in="H/h" out="*/m" symmetry="()" steps="1"/>
    <all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <all in="d/E" out="*/p" symmetry="()" steps="1"/>
    <all in="p/E" out="*/p" symmetry="()" steps="1"/>
    <all in="pE" out="*p" symmetry="(x)" steps="2"/>
    <all in="Ep/EE" out="*b/**" symmetry="(x)" steps="1"/>
    <all in="d/p/p/E" out="*/*/*/r" symmetry="()" steps="1"/>
    <all in="r/E" out="*/r" symmetry="()"/>
    <prl><rule in="m" out="h"/><rule in="H" out="h"/></prl>

    <!-- Fienile laterale (solo dove c'è spazio oltre il muro, a Huge) -->
    <one in="wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE" out="*******/*******/aa*****/*******/*******" symmetry="(x)" steps="1"/>
    <all in="aE" out="*a" symmetry="(x)" steps="2"/>
    <all in="E/a" out="a/*" symmetry="()" steps="3"/>
    <all in="a/E" out="*/a" symmetry="()" steps="3"/>
    <all in="aE" out="*v"/>
    <all in="vE/*v" out="*v/**"/>

    <!-- Aia e steccato (solo dove c'è spazio davanti/di lato, a Huge) -->
    <all in="pEEEEE" out="*ccc**" symmetry="(x)" steps="1"/>
    <all in="c/E" out="*/c" symmetry="()" steps="2"/>
    <all in="E/c" out="c/*" symmetry="()" steps="2"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cE" out="*x"/>
    <all in="xE/*x" out="*x/**"/>

    <!-- Pozzo nell'aia, orto e alberi dove c'è terreno libero (a Huge) -->
    <one in="ccc/ccc/ccc" out="***/*Q*/***" steps="1"/>
    <one in="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE" out="*****/*****/**l**/*****/*****" steps="1"/>
    <all in="lE" out="*l" steps="2"/>
    <one in="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE" out="*****/*****/**t**/*****/*****" steps="3"/>
  </map>

  <color symbol="E" value="6E8B4F" hidden="True" name="Terreno"/>
  <color symbol="H" value="FFFFFF" hidden="True" name="Centro"/>
  <color symbol="h" value="C9A875" name="Pavimento casa" area="house"/>
  <color symbol="w" value="D8CEBE" name="Muro casa"/>
  <color symbol="j" value="B5A792" name="Muro interno"/>
  <color symbol="s" value="8B5E3C" name="Scala"/>
  <color symbol="d" value="6B4226" name="Porta"/>
  <color symbol="p" value="B8A990" name="Portico" area="porch"/>
  <color symbol="b" value="5C3A21" name="Pilastro portico"/>
  <color symbol="r" value="9E9280" name="Strada"/>
  <color symbol="a" value="C4A46C" name="Pavimento fienile" area="barn"/>
  <color symbol="v" value="7A5230" name="Muro fienile"/>
  <color symbol="c" value="D4C5A1" name="Aia" area="yard"/>
  <color symbol="x" value="6E4B2E" name="Steccato"/>
  <color symbol="l" value="7A5C3E" name="Orto" area="field"/>
  <color symbol="Q" value="7D848A" name="Pozzo"/>
  <color symbol="t" value="3B6E38" name="Albero"/>
  <color symbol="m" value="FF00FF" hidden="True" name="Segno"/>
</sequence>

## What the game made of it
### large, seed 1: grid 20×20×80, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E Terreno, h Pavimento casa, w Muro casa, j Muro interno, d Porta, p Portico, b Pilastro portico, r Strada, c Aia, x Steccato, Q Pozzo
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
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwwwwwwwdddwwwwwwwE
EEExcccpppppppcccxEE
EEExcQcbpppppbcccxEE
EEExcccxErrrExcccxEE
```
### large, seed 2: grid 20×20×80, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E Terreno, h Pavimento casa, w Muro casa, j Muro interno, d Porta, p Portico, b Pilastro portico, r Strada, c Aia, x Steccato, Q Pozzo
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
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwwwwwwwdddwwwwwwwE
EEExcccpppppppcccxEE
EEExcccbpppppbcQcxEE
EEExcccxErrrExcccxEE
```
### large, seed 3: grid 20×20×80, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E Terreno, h Pavimento casa, w Muro casa, j Muro interno, d Porta, p Portico, c Aia, x Steccato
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
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwhhhhhhhhhhhhhhhwE
EEwwwwwwwdddwwwwwwwE
EEExcccpppppppcccxEE
EEExcccpppppppcccxEE
```
### huge, seed 1: grid 30×30×120, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E Terreno, h Pavimento casa, w Muro casa, j Muro interno, d Porta, p Portico, b Pilastro portico, r Strada, a Pavimento fienile, v Muro fienile, c Aia, x Steccato, l Orto, Q Pozzo, t Albero
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEtEEEEEEEEEEEEEEE
EEEtEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEwwwwwwwwwwwwwwwwwEEEEEE
EEEEEEEwhhhhhhhhhhhhhhhwEEtEEE
EEEEEEEwhhhhhhhhhhhhhhhwEEEEEE
EEEEEEEwhhhhhhhhhhhhhhhwEEEEEE
EEEEEEEwhhhhhhhhhhhhhhhwEEEEEE
EEEEEEEwhhhhhhhhhhhhhhhwEEEEEE
EEEvvvvwhhhhhhhhhhhhhhhwEEEEEE
EEEvaaawjjjjjjjjjjjjjjjwEEEEEE
EEEvaaawhhhhhhhhhhhhhhhwEEEEEE
EEEvaaawhhhhhhhhhhhhhhhwEEEEEE
EEEvaaaahhhhhhhhhhhhhhhwEEEEEE
EEEvaaawhhhhhhhhhhhhhhhwEEEEEE
EEEvaaawhhhhhhhhhhhhhhhwEEEEEE
EEEvaaawhhhhhhhhhhhhhhhwEElEEE
EEEvvvvwwwwwwwdddwwwwwwwElllEE
EEEEEEEExcccpppppppcccxElllllE
EEEEEEEExcQcbpppppbcccxEElllEE
EEEEEEEExcccxErrrExcccxEEElEEE
EEEEEEEExxxxxErrrExxxxxEEEEEEE
EEEEEEEEEEEEEErrrEEEEEEEEEEEEE
EEEEEEEEEEEEEErrrEEEEEEEEEEEEE
EEEEEEEEEEEEEErrrEEEEEEEEEEEEE
EEEEEEEEEEEEEErrrEEEEEEEEEEEEE
```
How much the plans of the seeds differ: 0.13 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).

## Block 2 of 2: the whole program. First correct the composition if the plans say so (the concept, the variety between the seeds, the box, the road to the edge, what the larger size holds). Then add the second map with a block for every plan letter, the heights (the columns, the strip of the stair, the slabs) and the full scale (the doors, the parts included, windows, roofs, cleaning, the colours, the actions). Answer with the whole program.

## Risposta

<!--
Fattoria (casa colonica a due piani con portico, fienile laterale, aia, pozzo, orto e alberi):
- Corpo principale (h pavimento, w muro esterno, j muro interno divisorio, i porta interna, s zona scala): due piani, circa 70-75x60-65 voxel interni, diviso in due stanze (sala anteriore e stanza posteriore) con porta interna; scala lungo il muro divisorio.
- Ingresso anteriore: porta d (3 celle), portico p con pilastri b, strada r fino al bordo anteriore.
- Variazioni tra i semi: profondità e larghezza del corpo, posizione del muro interno, posizione della porta interna e della scala, lato del fienile (destra o sinistra), posizione di pozzo, orto e alberi.
- A Large (20x20): casa principale a due piani con due stanze, scala, portico, aia con steccato e strada.
- A Huge (30x30): si aggiungono il fienile laterale (a pavimento, v muri), il pozzo (Q), l'orto (l) e gli alberi (t).
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwjisdpbravcxlQtm">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Corpo principale attorno a H: 13-15 celle largo, 12-13 celle profondo -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="6"/>
    <prl in="E/h" out="h/*" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="5"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="6"/>
    <one in="hE" out="*h" symmetry="(x)" steps="1"/>
    <all in="hE/*h" out="*h/**"/>
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Muro interno orizzontale che divide la sala anteriore dalla stanza posteriore -->
    <one in="h/H" out="j/*" symmetry="()" steps="1"/>
    <all in="jh" out="*j" symmetry="(x)"/>

    <!-- Porta anteriore centrata su H, portico con pilastri e strada fino al bordo -->
    <all in="H/h" out="*/m" symmetry="()" steps="1"/>
    <all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <all in="d/E" out="*/p" symmetry="()" steps="1"/>
    <all in="p/E" out="*/p" symmetry="()" steps="1"/>
    <all in="pE" out="*p" symmetry="(x)" steps="2"/>
    <all in="Ep/EE" out="*b/**" symmetry="(x)" steps="1"/>
    <all in="d/p/p/E" out="*/*/*/r" symmetry="()" steps="1"/>
    <all in="r/E" out="*/r" symmetry="()"/>
    <prl><rule in="m" out="h"/><rule in="H" out="h"/></prl>

    <!-- Zona scala lungo il muro interno nella sala anteriore (4x2 celle, con 2 celle di pianerottolo prima e dopo) -->
    <one in="jjjjjjjj/hhhhhhhh/hhhhhhhh" out="********/**ssss**/**ssss**" symmetry="()" steps="1"/>

    <!-- Porta interna nel muro divisorio, lontano dalla scala -->
    <one in="hhh/jjj/hhh" out="***/iii/***" symmetry="()" steps="1"/>

    <!-- Fienile laterale (solo dove c'è spazio oltre il muro, a Huge) -->
    <one in="wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE/wEEEEEE" out="*******/*******/aa*****/*******/*******" symmetry="(x)" steps="1"/>
    <all in="aE" out="*a" symmetry="(x)" steps="2"/>
    <all in="E/a" out="a/*" symmetry="()" steps="3"/>
    <all in="a/E" out="*/a" symmetry="()" steps="3"/>
    <all in="aE" out="*v"/>
    <all in="vE/*v" out="*v/**"/>

    <!-- Aia e steccato -->
    <all in="pEEEEE" out="*ccc**" symmetry="(x)" steps="1"/>
    <all in="c/E" out="*/c" symmetry="()" steps="2"/>
    <all in="E/c" out="c/*" symmetry="()" steps="2"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cE" out="*x"/>
    <all in="xE/*x" out="*x/**"/>

    <!-- Pozzo nell'aia, orto e alberi dove c'è terreno libero (a Huge) -->
    <one in="ccc/ccc/ccc" out="***/*Q*/***" steps="1"/>
    <one in="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE" out="*****/*****/**l**/*****/*****" steps="1"/>
    <all in="lE" out="*l" steps="2"/>
    <one in="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE" out="*****/*****/**t**/*****/*****" steps="3"/>

    <map scale="5 5 1" values="BEhwjisdpbravcxlQtWUNGOofFTkRPJVAIXKLy#20#21#90#91#92">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="j" out="jjjjj/jjjjj/jjjjj/jjjjj/jjjjj"/>
      <rule in="i" out="iiiii/iiiii/iiiii/iiiii/iiiii"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="p" out="ppppp/ppppp/ppppp/ppppp/ppppp"/>
      <rule in="b" out="ppppp/pbbbp/pbbbp/pbbbp/ppppp"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="x" out="ccccc/cxxxc/cxxxc/cxxxc/ccccc"/>
      <rule in="l" out="lllll/lllll/lllll/lllll/lllll"/>
      <rule in="Q" out="ccccc/cQQQc/cQQQc/cQQQc/ccccc"/>
      <rule in="t" out="EEEEE/EtttE/EtttE/EtttE/EEEEE"/>

      <union symbol="+" values="WV"/>
      <union symbol="=" values="fFA"/>

      <!-- B. Altezze: muri esterni della casa (2 piani = 64 voxel) -->
      <all in="B w" out="w W" steps="6"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="18"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="12"/>
      <prl in="w" out="R"/>

      <!-- Muro della porta anteriore (seme O a z=0, muro pieno al piano terra, finestra al piano superiore) -->
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d W" steps="37"/>
      <all in="B d" out="d U" steps="14"/>
      <all in="B d" out="d W" steps="12"/>
      <prl in="d" out="R"/>

      <!-- Muro interno e porta interna (1 piano = 32 voxel, poi solaio F) -->
      <all in="B j" out="j W" steps="32"/>
      <prl in="j" out="F"/>
      <all in="B i" out="i O" steps="1"/>
      <all in="B i" out="i W" steps="31"/>
      <prl in="i" out="F"/>

      <!-- Pavimenti, zona scala e solaio della casa -->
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

      <!-- Portico e pilastri (33 voxel liberi sotto il tetto J a z=34) -->
      <all in="B p" out="y P" steps="1"/>
      <all in="B y" out="y B" steps="33"/>
      <prl in="y" out="J"/>
      <all in="B b" out="b X" steps="34"/>
      <prl in="b" out="J"/>

      <!-- Fienile (1 piano = 36 voxel, tetto I) -->
      <all in="B v" out="v V" steps="36"/>
      <prl in="v" out="I"/>
      <all in="B a" out="a A" steps="1"/>
      <all in="B a" out="a B" steps="35"/>
      <prl in="a" out="I"/>

      <!-- Steccato, pozzo e alberi -->
      <all in="B x" out="x X" steps="8"/>
      <prl in="x" out="X"/>
      <all in="B Q" out="Q K" steps="8"/>
      <prl in="Q" out="K"/>
      <all in="B t" out="t X" steps="16"/>
      <prl in="t" out="L"/>
      <all in="L B" out="* L" steps="4"/>
      <all in="LB" out="*L" steps="4"/>

      <!-- C. Parti incluse: porte, scala, finestre -->
      <import file="part-door"/>
      <import file="part-stair"/>
      <import file="part-window"/>
      <prl in="U" out="W"/>

      <!-- Tetti spioventi (casa, fienile, portico) e camino -->
      <all in="RB" out="*R" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**" out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="12" symmetry="()"/>
      <all in="IB" out="*I" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **I**/**I**/IIIII/**I**/**I**" out="*****/*****/**I**/*****/***** *****/*****/*****/*****/*****" steps="8" symmetry="()"/>
      <all in="JB" out="*J" steps="1"/>
      <one in="B B R" out="* K *" steps="1" symmetry="()"/>
      <all in="B K" out="K *" steps="10"/>
    </map>
  </map>

  <color symbol="E" value="6E8B4F" hidden="True" name="Terreno"/>
  <color symbol="H" value="FFFFFF" hidden="True" name="Centro"/>
  <color symbol="h" value="C9A875" name="Pavimento casa"/>
  <color symbol="w" value="D8CEBE" name="Muro casa"/>
  <color symbol="j" value="B5A792" name="Muro interno"/>
  <color symbol="i" value="6B4226" name="Porta interna"/>
  <color symbol="s" value="8B5E3C" name="Scala"/>
  <color symbol="d" value="6B4226" name="Porta"/>
  <color symbol="p" value="B8A990" name="Portico"/>
  <color symbol="b" value="5C3A21" name="Pilastro portico"/>
  <color symbol="r" value="9E9280" name="Strada"/>
  <color symbol="a" value="C4A46C" name="Pavimento fienile"/>
  <color symbol="v" value="7A5230" name="Muro fienile"/>
  <color symbol="c" value="D4C5A1" name="Aia" area="yard"/>
  <color symbol="x" value="6E4B2E" name="Steccato"/>
  <color symbol="l" value="7A5C3E" name="Orto" area="field"/>
  <color symbol="Q" value="7D848A" name="Pozzo"/>
  <color symbol="t" value="3B6E38" name="Albero"/>
  <color symbol="m" value="FF00FF" hidden="True" name="Segno"/>

  <color symbol="W" value="DFD5C5" name="Intonaco"/>
  <color symbol="U" value="DFD5C5" name="Fascia finestre"/>
  <color symbol="N" value="5A3E28" name="Infisso"/>
  <color symbol="G" value="88B2C8" name="Vetro"/>
  <color symbol="O" value="7B4B2A" name="Porta"/>
  <color symbol="o" value="4F2E18" name="Assi porta"/>
  <color symbol="#20" value="7B4B2A" hidden="True" name="Porta aperta"/>
  <color symbol="#21" value="4F2E18" hidden="True" name="Assi porta aperta"/>
  <color symbol="f" value="B89362" name="Pavimento legno" area="house"/>
  <color symbol="F" value="A68254" name="Solaio legno"/>
  <color symbol="T" value="8B5E3C" name="Zona scala"/>
  <color symbol="k" value="7A5230" name="Gradini"/>
  <color symbol="R" value="A94E35" name="Tetto tegole"/>
  <color symbol="P" value="BEB3A0" name="Pietra portico" area="porch"/>
  <color symbol="J" value="8C583A" name="Tettoia legno"/>
  <color symbol="V" value="7A5230" name="Legno fienile"/>
  <color symbol="A" value="C8A86B" name="Paglia fienile" area="barn"/>
  <color symbol="I" value="94442E" name="Tetto fienile"/>
  <color symbol="X" value="634328" name="Legno scuro"/>
  <color symbol="K" value="848A8E" name="Pietra"/>
  <color symbol="L" value="467A3D" name="Chioma"/>
  <color symbol="y" value="FF00FF" hidden="True" name="Segno portico"/>
  <color symbol="#90" value="FF00FF" hidden="True" name="Segno scala"/>
  <color symbol="#91" value="FF00FF" hidden="True" name="Segno scala"/>
  <color symbol="#92" value="FF00FF" hidden="True" name="Segno scala"/>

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
