# model.sculpt · gemini-4-neon · 70 s

## Richiesta

Sculpt: fattoria
What it looks like: fattoria: a building one enters, with the door at the front
Class: structure · size huge (9.375 × 9.375 × 7.5 tiles, 16 voxels per tile) · box 150 × 150 × 120 voxels · at least 40 tall
Body: a tile is 16 voxels, a step 3, a person 24 tall; the area is 9.375 × 9.375 tiles.
Parts that never shrink, at every size: a door at least 11 × 30, a room at least 28 a side under a ceiling at least 30 up, a lean-to at least 30 clear and 20 deep (1.75 tiles a room). Build what fits at their measure: if the whole building does not fit, build less of it, not a smaller one (a small fort is one tower with a wide base, a small farm a house with a lean-to and the hay behind).
The same program also serves the size gargantuan (box 500 × 500 × 160, 31.25 × 31.25 tiles, a tile is 16 voxels, a step 3, a person 24 tall): there it must contain more, another kind of part or a quarter more parts (an annex, a fence, fields, a wall, towers), not the same building bigger. It runs with 4 seeds: each one is another building of the same kind.
It is a dwelling (see «What fits»): the house takes most of the area, not a cottage in a garden. At least 10 tiles² of covered floor where a body stands (its centre, half a body off every wall) on the ground floor and on another storey, the ground floor in 2 rooms or more of at least 1.5 tiles² each (the hall and a room) divided by an inner wall with a door: about 75 × 65 voxels inside the outer walls at every size, two storeys.
It is not a fortification: no merlons, no arrow slits, nothing of a fort; its flat tops end in a cornice, a solid parapet, a railing, a skylight or a dome, as its world builds them.

Parts of the seed the program includes with <import file="…"/> (each says what it reads and writes; never use S nor #90-#97):
- <import file="part-cellar"/>: The cellar (part-cellar): a part one lives in under the ground, included with <import file="part-cellar"/> after your floors have risen and before part-stair, when the request asks for a cellar: the box then has that many voxels under the soil. You mark with D the first layer under the soil, under the floor of the rooms the cellar goes under, before anything else is written there: <all in="h B" out="* D"/> under a plan letter h on the soil, before it rises. D must hold 44 × 14 at least (44 along x) and room beside the stair, and stay 10 voxels back from your front wall: the floor opens over the upper treads (20 × 10 for a cellar of one tile), and one walks between them and the door. It digs the cellar down to the bottom of the box: D is its floor, V its walls, two thick along its edge; from a landing of 5, its stair climbs along its front wall (the side of large y) toward large x by treads of 5 and risers of 3 until your floor, with 5 of floor past its top (a deeper cellar needs a longer room: a tread more for every 3 voxels). Without room under the soil it does nothing. Its letters: D (yours, then the floor of the cellar), V the walls, k the steps (give D, V and k your colours), #90-#93 its own markers; the union "=" is the letters of your floors and slabs (<union symbol="=" values="…"/> in your program wins over this one).
- <import file="part-door"/>: The door (part-door): a part one lives in, included with <import file="part-door"/> after your walls have risen. You write the seed of the door with O: at least 11 wide, at the foot of a wall and through its whole thickness, on the layer of the floor, with wall above it. The door rises 30 through the wall (as tall as a person), gets its lintel and its jambs (N) and its dark planks (o). Its letters: O the door and o the planks (yours: give them your colours), N the frame; the union "+" is the letters of your walls (<union symbol="+" values="…"/> in your program wins over this one). The actions that open and close it are yours (<action name="open"> on O and o).
- <import file="part-stair"/>: The stair (part-stair): a part one lives in, included with <import file="part-stair"/> after your walls, floors and slabs have risen. You mark the strip of the stair with T, with a rule of yours written with symmetry="()": at least 16 long (x) and 10 wide (y), in the air just above a floor (a storey is 32: the stair is twice as high as it is long). The stair takes the first 16 cells from the small-x end of the strip and gives the rest back to the air, climbs toward large x two voxels up for one forward (a body climbs it at every size), opens the slab above those 16 cells (through a slab of any thickness) and is solid under the steps. A body climbs it only in line: leave at least 10 voxels of free floor before the small-x end (it walks onto the first step from there, not from the side) and floor past the 16th cell, where the stair comes out onto the floor above. Its letters: T the strip (yours), k the steps (give k the colour you want), #90, #91 and #92 its own markers; the union "=" is the letters of your floors and slabs (<union symbol="=" values="…"/> in your program wins over this one). The door is yours.
- <import file="part-window"/>: Rows of windows (part-window), included after the walls have risen, outside <pieces> and before part-slits: mark with U a band of your walls through their whole thickness, as tall as a window with its sill and lintel (8 to 16), with your wall above and under it. On every straight stretch of a face with air in front and past its ends (a corner, a door) it centres a window 8 wide (9 on an odd stretch), then outward piers of 6 and windows of 8 while 3 of wall stay at the end (on a stretch that runs to the edge of the box, from its free end; none on the faces of an inner corner, a room): the frame N, the sill jutting out by one, the glass G, the wall open behind it. What is left of the band stays U: turn it back to your wall after (<prl in="U" out="W"/>). Give N and G your colours.

## Your program so far
<!--
Fattoria (farmhouse and farmstead):
- Casa principale (h pavimento, w muri esterni, j muro interno, s scala, d porta): corpo centrale a due piani diviso in due stanze al piano terra, attorno a H.
- Portico anteriore (p pavimento, P pilastri): davanti alla porta principale, riparato, da cui parte la strada sterrata (r) fino al bordo.
- Stalla/fienile laterale (a pavimento, v muri): ala addossata a un lato della casa scelto a caso.
- Aia (c) cinta da staccionata (x): si allarga dove c'è spazio; ospita pozzo (Q), covoni di fieno (y) e, nelle taglie grandi, una torre colombaia (k).
- Campi arati (g terreno, f solchi) e alberi (t) attorno alla staccionata quando il terreno prosegue (Gargantuan).
- I semi variano la profondità della casa, il lato della stalla, la posizione di scala, pozzo, covoni, colombaia e alberi, e la trama dei solchi.
-->
<sequence values="BHEhwjsdpPavcrxQygftkz" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwjsdpPavcrxQygftkz">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Corpo principale della casa attorno a H -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="6"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="7"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="7"/>

    <!-- Muro interno lungo x che divide la casa in due stanze -->
    <all in="[Hj]h" out="*j" symmetry="(x)"/>

    <!-- Muri esterni della casa -->
    <all in="[hj]E" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Zona scala lungo una parete, con pianerottolo davanti -->
    <one in="wwwwwwww/whhhhhhh/whhhhhhh" out="********/w**ssss*/w**ssss*" symmetry="()" steps="1"/>

    <!-- Ala stalla/fienile su un lato a caso -->
    <one in="Ew/Ew/Ew/Ew/Ew/Ew/Ew" out="**/**/**/a*/**/**/**" symmetry="(x)" steps="1"/>
    <all in="aE" out="*a" symmetry="(x)" steps="3"/>
    <all in="E/a" out="a/*" symmetry="()" steps="3"/>
    <all in="a/E" out="*/a" symmetry="()" steps="3"/>
    <all in="aE" out="*v"/>
    <all in="vE/*v" out="*v/**"/>

    <!-- Porta anteriore, portico e strada fino al bordo -->
    <all in="H/h" out="*/z" symmetry="()" steps="1"/>
    <all in="z/h" out="*/z" symmetry="()"/>
    <all in="z/w" out="*/d" symmetry="()" steps="1"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <all in="d/E" out="*/p" symmetry="()" steps="1"/>
    <all in="p/E" out="*/p" symmetry="()" steps="1"/>
    <all in="pE" out="*p" symmetry="(x)" steps="2"/>
    <all in="Ep/EE" out="*P/**" symmetry="(x)" steps="1"/>
    <all in="d/p/p/E" out="*/*/*/r" symmetry="()" steps="1"/>
    <all in="r/E" out="*/r" symmetry="()"/>
    <all in="rE" out="*r" symmetry="(x)" steps="1"/>
    <prl in="z" out="h"/>
    <prl in="H" out="j"/>

    <!-- Aia attorno alla casa e alla stalla, più ampia se il terreno prosegue -->
    <all in="[wvPp]E" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cE" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*cccc**" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEEE" out="*cccc***" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEEEE" out="*ccccc***" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Staccionata attorno all'aia -->
    <all in="cE" out="*x"/>
    <all in="xE/*x" out="*x/**"/>

    <!-- Pozzo, covoni e colombaia nell'aia dove c'è spazio -->
    <one in="ccccccc/ccccccc/ccccccc/ccccccc/ccccccc/ccccccc/ccccccc" out="*******/*******/**kkk**/**kkk**/**kkk**/*******/*******" steps="1"/>
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**y**/*****/*****" steps="3"/>

    <!-- Campi arati oltre la staccionata (Gargantuan) -->
    <all in="xEEEEEE" out="*ggggg*" steps="1"/>
    <all in="gE/*g" out="*g/**"/>
    <all in="gEEEEEE" out="*ggggg*" steps="1"/>
    <all in="gE/*g" out="*g/**"/>
    <convchain on="g" black="g" white="f" n="2" steps="10">
      <sample>gggggg/ffffff/gggggg/ffffff/gggggg/ffffff</sample>
    </convchain>

    <!-- Alberi sul terreno libero -->
    <one in="EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE" out="*******/*******/*******/***t***/*******/*******/*******" steps="12"/>
  </map>

  <color symbol="E" value="6A8E4E" hidden="True" name="terreno"/>
  <color symbol="H" value="FFFFFF" hidden="True" name="origine"/>
  <color symbol="h" value="C9A875" name="pavimento casa" area="house"/>
  <color symbol="w" value="D8CEBE" name="muro casa"/>
  <color symbol="j" value="B8A992" name="muro interno"/>
  <color symbol="s" value="8B5A2B" name="scala"/>
  <color symbol="d" value="6E3B1E" name="porta"/>
  <color symbol="p" value="B3966F" name="portico" area="porch"/>
  <color symbol="P" value="5C3A21" name="pilastro"/>
  <color symbol="a" value="A6885E" name="stalla" area="barn"/>
  <color symbol="v" value="8C6D46" name="muro stalla"/>
  <color symbol="c" value="C4B08B" name="aia" area="yard"/>
  <color symbol="r" value="9E8B6E" name="strada" area="road"/>
  <color symbol="x" value="6E4E2E" name="staccionata"/>
  <color symbol="Q" value="5A7D9A" name="pozzo"/>
  <color symbol="y" value="D9B44A" name="covone"/>
  <color symbol="g" value="7D5C3B" name="campo" area="field"/>
  <color symbol="f" value="5E4329" name="solco" area="field"/>
  <color symbol="t" value="3D6B35" name="albero"/>
  <color symbol="k" value="B58E6B" name="colombaia"/>
  <color symbol="z" value="FF00FF" hidden="True" name="marcatore"/>
</sequence>

## What the game made of it
### huge, seed 1: grid 30×30×120, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E terreno, h pavimento casa, w muro casa, j muro interno, s scala, d porta, p portico, P pilastro, a stalla, v muro stalla, c aia, r strada, x staccionata, Q pozzo, y covone
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEExxxxxxxxxxxxxxxxxxxxxxxxxx
EEEExccccccccccccccccccccccccc
EEEExccccccccccccccccccccccccc
EEEExcccccccccccccccccccvvvvvc
EEEExccwwwwwwwwwwwwwwwwwaaaavc
EEEExccwhhsssshhhhhhhhhwaaaavc
EEEExccwhhsssshhhhhhhhhwaaaavc
EEEExccwhhhhhhhhhhhhhhhwaaaavc
EEEExccwhhhhhhhhhhhhhhhwaaaavc
EEEExccwhhhhhhhhhhhhhhhwaaaavc
EEEExccwhhhhhhhhhhhhhhhwaaaavc
EEEExccwjjjjjjjjjjjjjjjwvvvvvc
EEEExccwhhhhhhhhhhhhhhhwcccccc
EEEExccwhhhhhhhhhhhhhhhwcccccc
EEEExccwhhhhhhhhhhhhhhhwcccycc
EEEExccwhhhhhhhhhhhhhhhwcccccc
EEEExccwhhhhhhhhhhhhhhhwcccccc
EEEExccwhhhhhhhhhhhhhhhwcccycc
EEEExccwhhhhhhhhhhhhhhhwcccccc
EEEExccwwwwwwwdddwwwwwwwcccccc
EEEExcccccccpppppppccccccccccc
EEEExcccccccPpppppPcccccccQccc
EEEExccccccccrrrrrcccccccccccc
EEEExccccccccrrrrrcccccccccccc
EEEExxxxxxxxxrrrrrxxxxxxxxxxxx
EEEEEEEEEEEEErrrrrEEEEEEEEEEEE
```
### huge, seed 2: grid 30×30×120, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E terreno, h pavimento casa, w muro casa, j muro interno, s scala, d porta, p portico, P pilastro, a stalla, v muro stalla, c aia, r strada, x staccionata, Q pozzo, y covone, k colombaia
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
xxxxxxxxxxxxxxxxxxxxxxxxxxxEEE
ccccccccccccccccccccccccccxEEE
ccccccccccccccccccccccccccxEEE
ccccccccccccccccccccccycccxEEE
cccccccyccQccccccyccccccccxEEE
cckkkcccccccccccccccccccccxEEE
cckkkcccccccccccccccccccccxEEE
cckkkccwwwwwwwwwwwwwwwwwccxEEE
cccccccwhhsssshhhhhhhhhwccxEEE
cccccccwhhsssshhhhhhhhhwccxEEE
cccccccwhhhhhhhhhhhhhhhwccxEEE
cccccccwhhhhhhhhhhhhhhhwccxEEE
cccccccwhhhhhhhhhhhhhhhwccxEEE
cccccccwhhhhhhhhhhhhhhhwccxEEE
cccccccwjjjjjjjjjjjjjjjwccxEEE
ccvvvvvwhhhhhhhhhhhhhhhwccxEEE
ccvaaaawhhhhhhhhhhhhhhhwccxEEE
ccvaaaawhhhhhhhhhhhhhhhwccxEEE
ccvaaaawhhhhhhhhhhhhhhhwccxEEE
ccvaaaawhhhhhhhhhhhhhhhwccxEEE
ccvaaaawhhhhhhhhhhhhhhhwccxEEE
ccvaaaawhhhhhhhhhhhhhhhwccxEEE
ccvaaaawwwwwwwdddwwwwwwwccxEEE
ccvvvvvcccccpppppppcccccccxEEE
ccccccccccccPpppppPcccccccxEEE
cccccccccccccrrrrrccccccccxEEE
cccccccccccccrrrrrccccccccxEEE
xxxxxxxxxxxxxrrrrrxxxxxxxxxEEE
EEEEEEEEEEEEErrrrrEEEEEEEEEEEE
```
### huge, seed 3: grid 30×30×120, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E terreno, h pavimento casa, w muro casa, j muro interno, s scala, d porta, p portico, P pilastro, a stalla, v muro stalla, c aia, r strada, x staccionata, Q pozzo, y covone, k colombaia
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
xxxxxxxxxxxxxxxxxxxxxxxxxxxEEE
ccccccccccccccccccccccccccxEEE
ccccccccccccccccccccccccccxEEE
cckkkccccccccccQccccccccccxEEE
cckkkccccyccccccccycccccccxEEE
cckkkcccccccccccccccccccccxEEE
ccccccccccccccccccccccccccxEEE
cccccccwwwwwwwwwwwwwwwwwccxEEE
cccccccwhhsssshhhhhhhhhwccxEEE
cccccccwhhsssshhhhhhhhhwccxEEE
ccvvvvvwhhhhhhhhhhhhhhhwccxEEE
ccvaaaawhhhhhhhhhhhhhhhwccxEEE
ccvaaaawhhhhhhhhhhhhhhhwccxEEE
ccvaaaawhhhhhhhhhhhhhhhwccxEEE
ccvaaaawjjjjjjjjjjjjjjjwccxEEE
ccvaaaawhhhhhhhhhhhhhhhwccxEEE
ccvaaaawhhhhhhhhhhhhhhhwccxEEE
ccvaaaawhhhhhhhhhhhhhhhwccxEEE
ccvvvvvwhhhhhhhhhhhhhhhwccxEEE
cccccccwhhhhhhhhhhhhhhhwccxEEE
cccccccwhhhhhhhhhhhhhhhwccxEEE
ccccyccwhhhhhhhhhhhhhhhwccxEEE
cccccccwhhhhhhhhhhhhhhhwccxEEE
cccccccwwwwwwwdddwwwwwwwccxEEE
ccccccccccccpppppppcccccccxEEE
ccccccccccccPpppppPcccccccxEEE
cccccccccccccrrrrrccccccccxEEE
cccccccccccccrrrrrccccccccxEEE
xxxxxxxxxxxxxrrrrrxxxxxxxxxEEE
```
### gargantuan, seed 1: grid 100×100×160, one character = 2×2 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E terreno, h pavimento casa, w muro casa, j muro interno, s scala, d porta, p portico, P pilastro, a stalla, v muro stalla, c aia, r strada, x staccionata, Q pozzo, y covone, g campo, f solco, t albero, k colombaia
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEffffffffffffffffffffgffffffffffffffffEEEEE
EEEEEEEEffffffffffggfffffffgggfffffffffffggggEEEEE
EEEEEEEEffffffffffgggffggggfggfggggffffffggfgEEEEE
EEEEEEEEfffffgggffggggfggggggggfgfggggfffggggEEEEE
EEEEEEEEffffggggggggggggggggggggggggffgggfgggEEEEE
EEEEEEEEffgggxxxxxxxxxxxxxxxxxxxxxxxxxxxggfggEEEEE
EEEEEEEEfffggxccccccccccccccccccccccccccfggfgEEEEE
EEEEEEEEffffgxccccccccccccccccccccccccccffgggEEEEE
EEEEEEEEffffgxccccccccccccccccccccccccccffgffEEEEE
EEEEEEEEffffgxccccccccccccccccccccccccccfffffEEEEE
EEEEEEEEffffgxccccccccccccccccccccccccccfffffEEEEE
EEEEEEEEffffgxccccccccccccccccccccccccccffffgEEEEE
EEEEEEEEfffggxccccccccccccccccccccccccccffffgEEEEE
EEEEEEEEfffggxccccccccccccccccvvccccccccffffgEEEEE
EEEEEEEEffffgxcccccccwhsshhhhwaaccccccccffgffEEEEE
EEEEEEEEffffgxcccccccwhhhhhhhwaaccccccccfffffEEEEE
EEEEEEEEffffgxcccccccwhhhhhhhwaaccccccccffffgEEEEE
EEEEEEEEfffggxcccccccwjjjjjjjwvvccccccccffffgEEEEE
EEEEEEEEfffggxcccccccwhhhhhhhwccccccccccfffggEEEEE
EEEEEEEEffgggxcccccccwhhhhhhhwccccccccccfffggEEEEE
EEEEEEEEffgggxcccccccwhhhhhhhwccccccccccfgfggEEEEE
EEEEEEEEffgggxcccccccwwwpdwwwcckkcccccccfggggEEEEE
EEEEEEEEffffgxccccccccccpppcccccccccccccffgggEEEEE
EEEEEEEEffffgxccccccccccrrrcccccccccccccffgggEEEEE
EEEEEEEEffffgxccccccccccrrrcccccccccccccfffggEEEEE
EEEEEEEEffffgxccccccccccrrrcccccccccccccffffgEEEEE
EEEEEEEEffffgxccccccccccrrrcccccccccccccffffgEEEEE
EEEEEEEEfffffxccccccccccrrrcccccccccccccfggfgEEEEE
EEEEEEEEfffffxccccccccccrrrcccccccccccccfggggEEEEE
EEEEEEEEfffffxccccccccccrrrcccccccccccccfggggEEEEE
EEEEEEEEfffggxxxxxxxxxxxrrrxxxxxxxxxxxxxgfffgEEEEE
EEEEEEEEfgfgggggggggggggrrrggggggggggggggfffgEEEEE
EEEEEEEEfgggggggggffffffrrrggggggggggffgggffgEEEEE
EEEEEEEEffgggggggffffffgrrrgggggggffffffggggfEEEEE
EEEEEEEEffffffgffffffffgrrrgffgggfffffffffffgEEEEE
EEEEEEEEffffffffffffffffrrrffffffffffffffffffEEEEE
EEEEEEEEEEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEEE
```
How much the plans of the seeds differ: 0.40 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).

## Block 2 of 2: the whole program. First correct the composition if the plans say so (the concept, the variety between the seeds, the box, the road to the edge, what the larger size holds). Then add the second map with a block for every plan letter, the heights (the columns, the strip of the stair, the slabs) and the full scale (the doors, the parts included, windows, roofs, cleaning, the colours, the actions). Answer with the whole program.

## Risposta

<!--
Fattoria (farmhouse and farmstead):
- Casa principale (h pavimento, w muri esterni, j muro interno, s scala, d porta): corpo centrale a due piani diviso in due stanze al piano terra, attorno a H.
- Portico anteriore (p pavimento, P pilastri): davanti alla porta principale, riparato, da cui parte la strada sterrata (r) fino al bordo.
- Stalla/fienile laterale (a pavimento, v muri): ala addossata a un lato della casa scelto a caso.
- Aia (c) cinta da staccionata (x): si allarga dove c'è spazio; ospita pozzo (Q), covoni di fieno (y) e, nelle taglie grandi, una torre colombaia (k).
- Campi arati (g terreno, f solchi) e alberi (t) attorno alla staccionata quando il terreno prosegue (Gargantuan).
- I semi variano la profondità della casa, il lato della stalla, la posizione di scala, pozzo, covoni, colombaia e alberi, e la trama dei solchi.
-->
<sequence values="BHEhwjsdpPavcrxQygftkz" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwjsdpPavcrxQygftkz">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Corpo principale della casa attorno a H -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="6"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="7"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="7"/>

    <!-- Muro interno lungo x che divide la casa in due stanze -->
    <all in="[Hj]h" out="*j" symmetry="(x)"/>

    <!-- Muri esterni della casa -->
    <all in="[hj]E" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Zona scala lungo una parete, con pianerottolo davanti -->
    <one in="wwwwwwww/whhhhhhh/whhhhhhh" out="********/w**ssss*/w**ssss*" symmetry="()" steps="1"/>

    <!-- Ala stalla/fienile su un lato a caso -->
    <one in="Ew/Ew/Ew/Ew/Ew/Ew/Ew" out="**/**/**/a*/**/**/**" symmetry="(x)" steps="1"/>
    <all in="aE" out="*a" symmetry="(x)" steps="3"/>
    <all in="E/a" out="a/*" symmetry="()" steps="3"/>
    <all in="a/E" out="*/a" symmetry="()" steps="3"/>
    <all in="aE" out="*v"/>
    <all in="vE/*v" out="*v/**"/>

    <!-- Porta anteriore, portico e strada fino al bordo -->
    <all in="H/h" out="*/z" symmetry="()" steps="1"/>
    <all in="z/h" out="*/z" symmetry="()"/>
    <all in="z/w" out="*/d" symmetry="()" steps="1"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <all in="d/E" out="*/p" symmetry="()" steps="1"/>
    <all in="p/E" out="*/p" symmetry="()" steps="1"/>
    <all in="pE" out="*p" symmetry="(x)" steps="2"/>
    <all in="Ep/EE" out="*P/**" symmetry="(x)" steps="1"/>
    <all in="d/p/p/E" out="*/*/*/r" symmetry="()" steps="1"/>
    <all in="r/E" out="*/r" symmetry="()"/>
    <all in="rE" out="*r" symmetry="(x)" steps="1"/>
    <prl in="z" out="h"/>
    <prl in="H" out="j"/>

    <!-- Aia attorno alla casa e alla stalla, più ampia se il terreno prosegue -->
    <all in="[wvPp]E" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cE" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*cccc**" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEEE" out="*cccc***" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEEEE" out="*ccccc***" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Staccionata attorno all'aia -->
    <all in="cE" out="*x"/>
    <all in="xE/*x" out="*x/**"/>

    <!-- Pozzo, covoni e colombaia nell'aia dove c'è spazio -->
    <one in="ccccccc/ccccccc/ccccccc/ccccccc/ccccccc/ccccccc/ccccccc" out="*******/*******/**kkk**/**kkk**/**kkk**/*******/*******" steps="1"/>
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**y**/*****/*****" steps="3"/>

    <!-- Campi arati oltre la staccionata (Gargantuan) -->
    <all in="xEEEEEE" out="*ggggg*" steps="1"/>
    <all in="gE/*g" out="*g/**"/>
    <all in="gEEEEEE" out="*ggggg*" steps="1"/>
    <all in="gE/*g" out="*g/**"/>
    <convchain on="g" black="g" white="f" n="2" steps="10">
      <sample>gggggg/ffffff/gggggg/ffffff/gggggg/ffffff</sample>
    </convchain>

    <!-- Alberi sul terreno libero -->
    <one in="EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE/EEEEEEE" out="*******/*******/*******/***t***/*******/*******/*******" steps="12"/>

    <map scale="5 5 1" values="BEhswjdDpPavcQygftWVJFeRrxAiLCmqOoNTkUG#90#91#92#20#21">
      <union symbol="+" values="WVJ"/>
      <union symbol="=" values="fFe"/>

      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="j" out="jjjjj/jjjjj/jjjjj/jjjjj/jjjjj"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="d" out="DDDDD/DDDDD/DDDDD/DDDDD/DDDDD"/>
      <rule in="p" out="ppppp/ppppp/ppppp/ppppp/ppppp"/>
      <rule in="P" out="ppppp/pPPPp/pPPPp/pPPPp/ppppp"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="r" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="x" out="ccxcc/ccxcc/xxxxx/ccxcc/ccxcc"/>
      <rule in="Q" out="QQQQQ/QAAAQ/QAAAQ/QAAAQ/QQQQQ"/>
      <rule in="y" out="cyyyc/yyyyy/yyyyy/yyyyy/cyyyc"/>
      <rule in="g" out="ggggg/ggggg/ggggg/ggggg/ggggg"/>
      <rule in="f" out="iiiii/iiiii/iiiii/iiiii/iiiii"/>
      <rule in="t" out="EEEEE/EtttE/EtttE/EtttE/EEEEE"/>
      <rule in="k" out="qqqqq/qqqqq/qqqqq/qqqqq/qqqqq"/>

      <!-- B. Altezze: muri esterni della casa (2 piani, 64 voxel) -->
      <all in="B w" out="w W" steps="6"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="12"/>
      <all in="B w" out="w W" steps="6"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="12"/>
      <prl in="w" out="R"/>

      <!-- Colonna della porta anteriore: seme O al piede, muro pieno al piano terra, finestra al primo piano -->
      <all in="B D" out="D O" steps="1"/>
      <all in="B D" out="D W" steps="31"/>
      <all in="B D" out="D W" steps="6"/>
      <all in="B D" out="D U" steps="14"/>
      <all in="B D" out="D W" steps="12"/>
      <prl in="D" out="R"/>

      <!-- Muro interno al piano terra (32), poi solaio e spazio aperto al piano superiore -->
      <all in="B j" out="j J" steps="32"/>
      <all in="B j" out="j F" steps="1"/>
      <all in="B j" out="j B" steps="31"/>
      <prl in="j" out="R"/>

      <!-- Pavimenti, fascia scala T, solaio e soffitto della casa -->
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

      <!-- Stalla/fienile laterale (42 voxel) -->
      <all in="B v" out="v V" steps="6"/>
      <all in="B v" out="v U" steps="12"/>
      <all in="B v" out="v V" steps="24"/>
      <prl in="v" out="r"/>
      <all in="B a" out="a e" steps="1"/>
      <all in="B a" out="a B" steps="41"/>
      <prl in="a" out="r"/>

      <!-- Portico anteriore: pilastri 33, tettoia a 34 -->
      <all in="B P" out="P *" steps="33"/>
      <all in="B P" out="r *" steps="1"/>
      <all in="B p" out="m *" steps="1"/>
      <all in="B m" out="m B" steps="33"/>
      <prl in="m" out="r"/>

      <!-- Torre colombaia (56 voxel) -->
      <all in="B q" out="q W" steps="36"/>
      <all in="B q" out="q U" steps="10"/>
      <all in="B q" out="q W" steps="10"/>
      <prl in="q" out="r"/>

      <!-- Staccionata, pozzo, covoni, alberi -->
      <all in="B x" out="x *" steps="9"/>
      <all in="B Q" out="Q *" steps="6"/>
      <all in="B A" out="A *" steps="3"/>
      <all in="B y" out="y *" steps="9"/>
      <all in="***/*B*/*** *y*/yyy/*y*" out="***/*y*/*** ***/***/***" steps="3" symmetry="()"/>
      <all in="B t" out="t *" steps="18"/>
      <all in="B t" out="L *" steps="1"/>
      <all in="LB" out="*L" steps="5"/>
      <all in="B L" out="L *" steps="5"/>
      <all in="***/*B*/*** *L*/LLL/*L*" out="***/*L*/*** ***/***/***" steps="3" symmetry="()"/>

      <!-- C. Scala piena: porta interna tra le due stanze, finestre e camino (fuori da pieces) -->
      <one in="f/J/J/J/J/J/f" out="*/O/O/O/O/O/*" symmetry="()" steps="1"/>
      <all in="OJ" out="*O" symmetry="(x)" steps="5"/>

      <import file="part-window"/>
      <all in="U V" out="V *" symmetry="(xy)"/>
      <all in="V U" out="* V" symmetry="(xy)"/>
      <prl in="U" out="W"/>

      <!-- Porte, scala e tetti spioventi (in pieces per Gargantuan) -->
      <pieces piece="125" margin="24">
        <import file="part-door"/>
        <import file="part-stair"/>

        <!-- Gronde e tetti a padiglione -->
        <all in="RB" out="*R" steps="1"/>
        <all in="rB" out="*r" steps="1"/>
        <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**" out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="12" symmetry="()"/>
        <all in="*****/*****/**B**/*****/***** **r**/**r**/rrrrr/**r**/**r**" out="*****/*****/**r**/*****/***** *****/*****/*****/*****/*****" steps="8" symmetry="()"/>
      </pieces>

      <!-- Camino sul tetto principale -->
      <one in="B B R" out="* C *" steps="1" symmetry="()"/>
      <all in="B C" out="C *" steps="12"/>
    </map>
  </map>

  <color symbol="E" value="6A8E4E" hidden="True" name="terreno"/>
  <color symbol="H" value="FFFFFF" hidden="True" name="origine"/>
  <color symbol="W" value="E2D9C8" name="intonaco"/>
  <color symbol="V" value="8C6D46" name="legno stalla"/>
  <color symbol="J" value="CFC3AE" name="muro interno"/>
  <color symbol="f" value="B89361" name="pavimento casa" area="house"/>
  <color symbol="F" value="A68253" name="solaio"/>
  <color symbol="e" value="9C7E54" name="pavimento stalla" area="barn"/>
  <color symbol="p" value="B3966F" name="portico" area="porch"/>
  <color symbol="P" value="5C3A21" name="pilastro"/>
  <color symbol="R" value="B55239" name="tegole"/>
  <color symbol="r" value="8F412C" name="tettoia"/>
  <color symbol="O" value="6E3B1E" name="porta"/>
  <color symbol="o" value="4F2914" name="assi porta"/>
  <color symbol="N" value="5E4329" name="cornice"/>
  <color symbol="G" value="7FB3C8" name="vetro"/>
  <color symbol="k" value="7A5230" name="gradini"/>
  <color symbol="T" value="8B5A2B" hidden="True" name="fascia scala"/>
  <color symbol="U" value="E2D9C8" hidden="True" name="fascia finestre"/>
  <color symbol="c" value="C4B08B" name="aia" area="yard"/>
  <color symbol="d" value="9E8B6E" name="strada" area="road"/>
  <color symbol="x" value="6E4E2E" name="staccionata"/>
  <color symbol="Q" value="8A8E91" name="pietra pozzo"/>
  <color symbol="A" value="4A89AA" name="acqua"/>
  <color symbol="y" value="D9B44A" name="fieno"/>
  <color symbol="g" value="7D5C3B" name="campo" area="field"/>
  <color symbol="i" value="5E4329" name="solco" area="field"/>
  <color symbol="t" value="5C3D24" name="tronco"/>
  <color symbol="L" value="4B7A3F" name="chioma"/>
  <color symbol="C" value="7A6E65" name="camino"/>
  <color symbol="h" value="C9A875" hidden="True" name="testa casa"/>
  <color symbol="s" value="8B5A2B" hidden="True" name="testa scala"/>
  <color symbol="w" value="D8CEBE" hidden="True" name="testa muro"/>
  <color symbol="j" value="B8A992" hidden="True" name="testa muro interno"/>
  <color symbol="D" value="6E3B1E" hidden="True" name="testa porta"/>
  <color symbol="a" value="A6885E" hidden="True" name="testa stalla"/>
  <color symbol="v" value="8C6D46" hidden="True" name="testa muro stalla"/>
  <color symbol="m" value="B3966F" hidden="True" name="marcatore portico"/>
  <color symbol="q" value="B58E6B" hidden="True" name="testa colombaia"/>
  <color symbol="z" value="FF00FF" hidden="True" name="marcatore"/>
  <color symbol="#20" value="000000" hidden="True" name="porta aperta"/>
  <color symbol="#21" value="000000" hidden="True" name="assi aperte"/>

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
