# model.sculpt · gemini-4-neon · 67 s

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
Fattoria (farmhouse & farm):
- Casa colonica: pavimento h (due stanze divise dal tramezzo j), scala s lungo il muro, muri esterni w, porta d sul fronte.
- Portico: pavimento p davanti alla porta con pilastri P agli angoli, strada r dritta fino al bordo.
- Stalla/fienile: ala laterale con pavimento a e muri v, addossata a un fianco casuale della casa.
- Aia e dintorni: aia c con pozzo Q, recinto x, pascolo/frutteto g con alberi t, campi arati f/l.
- Variazione tra semi: profondita' della casa, lato della stalla, posizione del pozzo e degli alberi, trama dei campi.
- Per taglia: a Huge casa, portico, stalla, aia compatta e recinto; a Gargantuan grande aia con pozzo, ampio pascolo alberato e campi arati.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhjswdpPavcrxQgtflm">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Corpo principale della casa colonica intorno ad H (15x13 celle interne = 75x65 voxel) -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="6"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="6"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="7"/>
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Zona della scala: 2 celle di pianerottolo, 4 di scala, 2 di larghezza lungo il muro posteriore -->
    <one in="wwwwwwww/whhhhhhh/whhhhhhh" out="********/w**ssss*/w**ssss*" symmetry="()" steps="1"/>

    <!-- Ala laterale (stalla / fienile) su un fianco casuale -->
    <one in="Ew/Ew/Ew/Ew/Ew/Ew/Ew" out="**/**/**/a*/**/**/**" symmetry="(x)" steps="1"/>
    <all in="aE" out="*a" symmetry="(x)" steps="3"/>
    <all in="E/a" out="a/*" symmetry="()" steps="3"/>
    <all in="a/E" out="*/a" symmetry="()" steps="3"/>
    <all in="aE" out="*v"/>
    <all in="vE/*v" out="*v/**"/>

    <!-- Porta frontale (3 celle) e strada dritta fino al bordo -->
    <all in="H/h" out="*/m" symmetry="()" steps="1"/>
    <all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <all in="d/E" out="*/r" symmetry="()"/>
    <all in="r/E" out="*/r" symmetry="()"/>

    <!-- Portico davanti alla porta (3 celle di profondita', allargato lungo la facciata) e pilastri -->
    <all in="d/r" out="*/p" symmetry="()" steps="1"/>
    <all in="p/r" out="*/p" symmetry="()" steps="2"/>
    <all in="pE" out="*p" symmetry="(x)" steps="3"/>
    <all in="pE/EE" out="PE/**" symmetry="(x)"/>

    <!-- Pulizia marcatore m e tramezzo interno j che divide la casa in due stanze -->
    <prl in="m" out="h"/>
    <all in="[Hj]h" out="*j" symmetry="(x)"/>
    <prl in="H" out="j"/>

    <!-- Aia intorno agli edifici, piu' ampia dove il terreno continua -->
    <all in="[wvPp]E" out="*c" steps="2"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*cccc**" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEEE" out="*ccc****" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Pozzo nell'aia dove c'e' spazio 5x5 -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- Recinto intorno all'aia dove il terreno continua -->
    <all in="cEE" out="*x*"/>
    <all in="xE/*x" out="*x/**"/>

    <!-- Pascolo / frutteto oltre il recinto e alberi sparsi -->
    <all in="xE" out="*g" steps="1"/>
    <all in="gE" out="*g" steps="6"/>
    <one in="ggggggg/ggggggg/ggggggg/ggggggg/ggggggg/ggggggg/ggggggg" out="*******/*******/*******/***t***/*******/*******/*******"/>

    <!-- Campi arati oltre il pascolo (a Gargantuan) con solchi via convchain -->
    <all in="gE" out="*f" steps="1"/>
    <all in="fE" out="*f"/>
    <convchain on="f" black="f" white="l" n="3" steps="6"><sample>fffff/lllll/fffff/lllll/fffff</sample></convchain>
  </map>

  <color symbol="E" value="7ca854" hidden="True" name="terreno"/>
  <color symbol="h" value="d8c8a8" name="pavimento casa"/>
  <color symbol="j" value="a89070" name="tramezzo"/>
  <color symbol="s" value="b88448" name="scala"/>
  <color symbol="w" value="e8dcc8" name="muro casa"/>
  <color symbol="d" value="6e472b" name="porta"/>
  <color symbol="p" value="c8a878" name="portico"/>
  <color symbol="P" value="7a5230" name="pilastro portico"/>
  <color symbol="a" value="c2a67a" name="pavimento stalla"/>
  <color symbol="v" value="b07850" name="muro stalla"/>
  <color symbol="c" value="c8b48a" name="aia"/>
  <color symbol="r" value="a89474" name="strada"/>
  <color symbol="x" value="8a623c" name="recinto"/>
  <color symbol="Q" value="788894" name="pozzo"/>
  <color symbol="g" value="7ca854" name="pascolo"/>
  <color symbol="t" value="4a7834" name="albero"/>
  <color symbol="f" value="8c6a42" name="campo"/>
  <color symbol="l" value="6b4f2e" name="solco"/>
  <color symbol="m" value="ff00ff" name="marcatore"/>
</sequence>

## What the game made of it
### huge, seed 1: grid 30×30×120, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: h pavimento casa, j tramezzo, s scala, w muro casa, d porta, p portico, P pilastro portico, a pavimento stalla, v muro stalla, c aia, r strada, x recinto, Q pozzo, g pascolo
Plan (the letter of every cell):
```
gggggggggggggggggggggggggggggg
gggggggggggggggggggggggggggggg
gxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
gxcccccccccccccccccccccccccccc
gxcccccccccccccccccccccccccccc
gxccccccccccQccccccccccccccccc
gxcccccccccccccccccccccccccccc
gxcccccccccccccccccccccccccccc
gxcccccwwwwwwwwwwwwwwwwwcccccc
gxcccccwhhsssshhhhhhhhhwcccccc
gxcccccwhhsssshhhhhhhhhwcccccc
gxcccccwhhhhhhhhhhhhhhhwcccccc
gxcccccwhhhhhhhhhhhhhhhwcccccc
gxcccccwhhhhhhhhhhhhhhhwcccccc
gxcccccwhhhhhhhhhhhhhhhwvvvvvc
gxcccccwjjjjjjjjjjjjjjjwaaaavc
gxcccccwhhhhhhhhhhhhhhhwaaaavc
gxcccccwhhhhhhhhhhhhhhhwaaaavc
gxcccccwhhhhhhhhhhhhhhhwaaaavc
gxcccccwhhhhhhhhhhhhhhhwaaaavc
gxcccccwhhhhhhhhhhhhhhhwaaaavc
gxcccccwhhhhhhhhhhhhhhhwaaaavc
gxcccccwwwwwwwdddwwwwwwwvvvvvc
gxcccccccccpppppppppcccccccccc
gxcccccccccpppppppppcccccccccc
gxcccccccccPpppppppPcccccccccc
gxccccccccccccrrrccccccccccccc
gxxxxxxxxxxxxxrrrxxxxxxxxxxxxx
ggggggggggggggrrrggggggggggggg
ggggggggggggggrrrggggggggggggg
```
### huge, seed 2: grid 30×30×120, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: h pavimento casa, j tramezzo, s scala, w muro casa, d porta, p portico, P pilastro portico, a pavimento stalla, v muro stalla, c aia, r strada, x recinto, Q pozzo, g pascolo
Plan (the letter of every cell):
```
gggggggggggggggggggggggggggggg
gggggggggggggggggggggggggggggg
gxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
gxcccccccccccccccccccccccccccc
gxcccccccccccccccccccccccccccc
gxcccccccccccccccccccccccccccc
gxcccccccccccccccccccccccccccc
gxcccccccccccccccccccccccccccc
gxcccccwwwwwwwwwwwwwwwwwcccccc
gxcccccwhhsssshhhhhhhhhwcccccc
gxcccccwhhsssshhhhhhhhhwvvvvvc
gxcccccwhhhhhhhhhhhhhhhwaaaavc
gxcccccwhhhhhhhhhhhhhhhwaaaavc
gxcccccwhhhhhhhhhhhhhhhwaaaavc
gxcccccwhhhhhhhhhhhhhhhwaaaavc
gxccQccwjjjjjjjjjjjjjjjwaaaavc
gxcccccwhhhhhhhhhhhhhhhwaaaavc
gxcccccwhhhhhhhhhhhhhhhwaaaavc
gxcccccwhhhhhhhhhhhhhhhwvvvvvc
gxcccccwhhhhhhhhhhhhhhhwcccccc
gxcccccwhhhhhhhhhhhhhhhwcccccc
gxcccccwhhhhhhhhhhhhhhhwcccccc
gxcccccwwwwwwwdddwwwwwwwcccccc
gxcccccccccpppppppppcccccccccc
gxcccccccccpppppppppcccccccccc
gxcccccccccPpppppppPcccccccccc
gxccccccccccccrrrccccccccccccc
gxxxxxxxxxxxxxrrrxxxxxxxxxxxxx
ggggggggggggggrrrggggggggggggg
ggggggggggggggrrrggggggggggggg
```
### huge, seed 3: grid 30×30×120, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: h pavimento casa, j tramezzo, s scala, w muro casa, d porta, p portico, P pilastro portico, a pavimento stalla, v muro stalla, c aia, r strada, x recinto, Q pozzo, g pascolo, l solco
Plan (the letter of every cell):
```
gggggggggggggggggggggggggggggg
gggggggggggggggggggggggggggggg
gxxxxxxxxxxxxxxxxxxxxxxxxxgggg
gccccccccccccccccccccccccxgggg
gccccccccccccccccccccccccxgggg
gccccccccccccccccccccccccxgggg
gccccccccccccccccccccccccxgggg
gccccccccccccccccccccccccxgggg
gccccccwwwwwwwwwwwwwwwwwcxgggg
lccccccwhhsssshhhhhhhhhwcxgggg
lccccccwhhsssshhhhhhhhhwcxgggg
lccccccwhhhhhhhhhhhhhhhwcxgggg
lccQcccwhhhhhhhhhhhhhhhwcxgggg
lccccccwhhhhhhhhhhhhhhhwcxgggg
lccccccwhhhhhhhhhhhhhhhwcxgggg
lcvvvvvwjjjjjjjjjjjjjjjwcxgggg
lcvaaaawhhhhhhhhhhhhhhhwcxgggg
lcvaaaawhhhhhhhhhhhhhhhwcxgggg
lcvaaaawhhhhhhhhhhhhhhhwcxgggg
lcvaaaawhhhhhhhhhhhhhhhwcxgggg
lcvaaaawhhhhhhhhhhhhhhhwcxgggg
lcvaaaawhhhhhhhhhhhhhhhwcxgggg
gcvaaaawhhhhhhhhhhhhhhhwcxgggg
gcvvvvvwwwwwwwdddwwwwwwwcxgggg
gccccccccccpppppppppcccccxgggg
gccccccccccpppppppppcccccxgggg
gccccccccccPpppppppPcccccxgggg
gcccccccccccccrrrccccccccxgggg
gxxxxxxxxxxxxxrrrxxxxxxxxxgggg
ggggggggggggggrrrggggggggggggg
```
### gargantuan, seed 1: grid 100×100×160, one character = 2×2 cells (the back at the top, the front at the bottom; «.» empty)
Letters: h pavimento casa, j tramezzo, s scala, w muro casa, d porta, p portico, P pilastro portico, a pavimento stalla, v muro stalla, c aia, r strada, x recinto, Q pozzo, g pascolo, t albero, f campo, l solco
Plan (the letter of every cell):
```
llllllllffffffflffflllffffffffllllfflfflffffffffff
ffffflffflllffffffflllfflfflffllffffllffffffffffff
ffffffffffffflllllffflfflffffffffflfllfffffffflllf
lllllffllllfffllllfffffflfffffffffffllfllllffllffl
fffffffflllffffflllllllflffffffllllffffffffllllfff
fllllllffllffffflllllllffffffffffffffffffflfffffff
flffffffffllffffffffllfffflffffffffffflffflfffllfl
flffffffffllfflfffffllffffffllfflllfflllfffffflfff
ffflfllfffllfffffflfllfffflffllllfffflllfffffflfff
ffflffffffllflfffflfflffffflfllllffllllfffffllfffl
ffflffffffllfllffllllffffffffllllffllffflfffffllfl
ffflfffffffffllflllllffflllllfffflfllffffflfffffff
lfflfffffllllllffffllffffffffffffffflllllllflfffff
flllfffffffllffllllllllllllfglgffffllffflllflfffff
fllfffffllflffffggggggggggggggggggggglfflllflffffl
fllflllfllfffffgggggggggggggggggggggggfffllflfffff
flfflllflflfffggggggggggggggggggggggggglfllflllfff
fffflffflflllggggxxxxxxxxxxxxxxxxxxxxgggfllflllfff
ffflflfffflllggggcccccccccccccccccccxggglllffflfll
flflflfffffffggggcccccccccccccccccccxggglllffflfll
fffffffffffllggggcccccccccccccccccccxgggllllfflfll
lllffllffffffggggcccccccccccccccccccxgggllfffflffl
lllllllllllllggggccccwhsshhhhwccccccxggglllffflffl
lllllfflllfffggggccccwhhhhhhhwccccccxggglffflfffll
lflllffffflllggggccccwhhhhhhhwccccccxggglfffffflll
llfffffffflllggggccccwjjjjjjjwaaccccxggglfffffffff
lffffffffffllggggccccwhhhhhhhwaaccccxggglflfflffff
llfflllffffffggggccccwhhhhhhhwaaccccxggglflfflfffl
ffffllllfffffggggccccwhhhhhhhwavccccxggglfflllffff
ffffllllllfffggggccccccpppppccccccccxggglflflllfff
ffffllllllfflggggcccccccpppcccccccccxgggllllllllff
flllfflffffflggggccccccccrccccccccccxggglffllllfff
ffllffllfffffggggccccccccrccccccccccxggglffllllfff
ffffffllfffffggggccccccccrccccccccccxggglfffllllll
flffffllfffffggggcccccccrrccccccccccxggglfffllffff
flflllflffflllgggggggggggrgggggggggggggllffflfffff
fllllllllfflfffggggggggggrggggggggggggfllfflllllff
ffffllffffllfflfgggggggggrggggggggggglflflllllllll
ffffllllffllfffflgggggggrrgggggggggglfflffffffffff
ffffllllffflfffffffffffflrllfflllffffffllffffflfff
fffflllllfflffflflfflffflrllfllllffffffffffffflfff
lfffllllllflffflffffllfflrllfffflffflllffffffflffl
llfflllllfflffflllflllfffrfffffflfflfffffffffflfll
llfffllllfflffflllllllfffrffflfflfflflffffllfflfll
llfffflfflfllllllfllfflllrffflfffffllffffffffffffl
flfffffffffflflllfllfffflrlfflfffffffflfffffllffff
lfffflfffffflfflffllfffflrlfflflllllffffffffflfffl
llfffffffffflfflfffffllfrrlfflflfffflfllllflllffff
fflllflllflfllflfffffllffrlfffflfffllffllfffffffff
llllllllffffffflfffllflffrlffffllffllfflfffffffflf
```
How much the plans of the seeds differ: 0.32 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).

## Block 2 of 2: the whole program. First correct the composition if the plans say so (the concept, the variety between the seeds, the box, the road to the edge, what the larger size holds). Then add the second map with a block for every plan letter, the heights (the columns, the strip of the stair, the slabs) and the full scale (the doors, the parts included, windows, roofs, cleaning, the colours, the actions). Answer with the whole program.

## Risposta

<!--
Fattoria (farmhouse & farm):
- Casa colonica: pavimento h (due stanze divise dal tramezzo j), scala s lungo il muro, muri esterni w, porta d sul fronte.
- Portico: pavimento p davanti alla porta con pilastri P agli angoli, strada r dritta fino al bordo.
- Stalla/fienile: ala laterale con pavimento a e muri v, addossata a un fianco casuale della casa.
- Aia e dintorni: aia c con pozzo Q, recinto x, pascolo/frutteto g con alberi t, campi arati f/l.
- Variazione tra semi: profondita' della casa, lato della stalla, posizione del pozzo e degli alberi, trama dei campi.
- Per taglia: a Huge casa, portico, stalla, aia compatta e recinto; a Gargantuan grande aia con pozzo, ampio pascolo alberato e campi arati.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhjswdpPavcrxQgtflm">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Corpo principale della casa colonica intorno ad H (15x13 celle interne = 75x65 voxel) -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="6"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="6"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="7"/>
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Zona della scala: 2 celle di pianerottolo, 4 di scala, 2 di larghezza lungo il muro posteriore -->
    <one in="wwwwwwww/whhhhhhh/whhhhhhh" out="********/w**ssss*/w**ssss*" symmetry="()" steps="1"/>

    <!-- Ala laterale (stalla / fienile) su un fianco casuale -->
    <one in="Ew/Ew/Ew/Ew/Ew/Ew/Ew" out="**/**/**/a*/**/**/**" symmetry="(x)" steps="1"/>
    <all in="aE" out="*a" symmetry="(x)" steps="3"/>
    <all in="E/a" out="a/*" symmetry="()" steps="3"/>
    <all in="a/E" out="*/a" symmetry="()" steps="3"/>
    <all in="aE" out="*v"/>
    <all in="vE/*v" out="*v/**"/>

    <!-- Porta frontale (3 celle) e strada dritta fino al bordo -->
    <all in="H/h" out="*/m" symmetry="()" steps="1"/>
    <all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <all in="d/E" out="*/r" symmetry="()"/>
    <all in="r/E" out="*/r" symmetry="()"/>

    <!-- Portico davanti alla porta (3 celle di profondita', allargato lungo la facciata) e pilastri -->
    <all in="d/r" out="*/p" symmetry="()" steps="1"/>
    <all in="p/r" out="*/p" symmetry="()" steps="2"/>
    <all in="pE" out="*p" symmetry="(x)" steps="3"/>
    <all in="pE/EE" out="PE/**" symmetry="(x)"/>

    <!-- Pulizia marcatore m e tramezzo interno j che divide la casa in due stanze -->
    <prl in="m" out="h"/>
    <all in="[Hj]h" out="*j" symmetry="(x)"/>
    <prl in="H" out="j"/>

    <!-- Aia intorno agli edifici, piu' ampia dove il terreno continua -->
    <all in="[wvPp]E" out="*c" steps="2"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*cccc**" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEEE" out="*ccc****" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Pozzo nell'aia dove c'e' spazio 5x5 -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- Recinto intorno all'aia dove il terreno continua -->
    <all in="cEE" out="*x*"/>
    <all in="xE/*x" out="*x/**"/>

    <!-- Pascolo / frutteto oltre il recinto e alberi sparsi -->
    <all in="xE" out="*g" steps="1"/>
    <all in="gE" out="*g" steps="6"/>
    <one in="ggggggg/ggggggg/ggggggg/ggggggg/ggggggg/ggggggg/ggggggg" out="*******/*******/*******/***t***/*******/*******/*******"/>

    <!-- Campi arati oltre il pascolo (a Gargantuan) con solchi via convchain -->
    <all in="gE" out="*f" steps="1"/>
    <all in="fE" out="*f"/>
    <convchain on="f" black="f" white="l" n="3" steps="6"><sample>fffff/lllll/fffff/lllll/fffff</sample></convchain>

    <!-- Scala piena 5x5x1 -->
    <map scale="5 5 1" values="BEhjswdpbavxQqucrgflWVPFRJKXLACyOoNTkUG#20#21#90#91#92">
      <union symbol="+" values="WV"/>
      <union symbol="=" values="PF"/>

      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="j" out="jjjjj/jjjjj/jjjjj/jjjjj/jjjjj"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="p" out="ppppp/ppppp/ppppp/ppppp/ppppp"/>
      <rule in="P" out="ppppp/pbbbp/pbbbp/pbbbp/ppppp"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="x" out="ccccc/ccccc/ccxcc/ccccc/ccccc"/>
      <rule in="Q" out="QQQQQ/QqqqQ/QqqqQ/QqqqQ/QQQQQ"/>
      <rule in="g" out="ggggg/ggggg/ggggg/ggggg/ggggg"/>
      <rule in="t" out="ggggg/guuug/guuug/guuug/ggggg"/>
      <rule in="f" out="fffff/fffff/fffff/fffff/fffff"/>
      <rule in="l" out="lllll/lllll/lllll/lllll/lllll"/>

      <!-- B. Le altezze -->
      <!-- Muri esterni casa (2 piani = 64 voxel, con fasce finestre U) -->
      <all in="B w" out="w W" steps="6"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="12"/>
      <all in="B w" out="w W" steps="6"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="12"/>
      <prl in="w" out="R"/>

      <!-- Porta frontale d: seme O a terra, muro W sopra, finestra al secondo piano -->
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d W" steps="31"/>
      <all in="B d" out="d W" steps="6"/>
      <all in="B d" out="d U" steps="14"/>
      <all in="B d" out="d W" steps="12"/>
      <prl in="d" out="R"/>

      <!-- Tramezzo interno j: 1 piano (32 voxel), poi diventa solaio F -->
      <all in="B j" out="j W" steps="32"/>
      <prl in="j" out="F"/>

      <!-- Pavimenti, scala e solai della casa -->
      <all steps="1"><rule in="B h" out="h P"/><rule in="B s" out="s P"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all in="B h" out="h B" steps="31"/>
      <all in="B s" out="s B" steps="30"/>
      <all steps="1"><rule in="B h" out="h F"/><rule in="B s" out="s F"/></all>
      <all steps="31"><rule in="B h" out="h B"/><rule in="B s" out="s B"/></all>
      <prl><rule in="h" out="R"/><rule in="s" out="R"/></prl>

      <!-- Stalla / fienile (40 voxel, con fascia finestre U e tetto J) -->
      <all in="B v" out="v V" steps="6"/>
      <all in="B v" out="v U" steps="14"/>
      <all in="B v" out="v V" steps="20"/>
      <prl in="v" out="J"/>
      <all in="B a" out="a P" steps="1"/>
      <all in="B a" out="a B" steps="39"/>
      <prl in="a" out="J"/>

      <!-- Portico: pavimento P, pilastri X alti 34, tetto J a z=34 -->
      <all in="B p" out="y P" steps="1"/>
      <all in="B y" out="y B" steps="33"/>
      <prl in="y" out="J"/>
      <all in="B b" out="b X" steps="34"/>
      <prl in="b" out="J"/>

      <!-- Recinto: collega i pali x e alza di 8 -->
      <all in="xccccx" out="xxxxxx" steps="1"/>
      <all in="B x" out="x X" steps="8"/>
      <prl in="x" out="X"/>

      <!-- Pozzo: bordo pietra C alto 7, acqua A alta 3 -->
      <all in="B Q" out="Q C" steps="7"/>
      <prl in="Q" out="C"/>
      <all in="B q" out="q A" steps="3"/>
      <prl in="q" out="A"/>

      <!-- Alberi: tronco X alto 18 e chioma L -->
      <all in="B u" out="u X" steps="18"/>
      <prl in="u" out="L"/>
      <all in="LB" out="*L" steps="5"/>

      <!-- C. Scala piena: porta interna, parti incluse, finestre, tetti, camino -->
      <!-- Porta interna nel tramezzo j tra le due stanze (larga 11, lungo x) -->
      <one in="P/W/W/W/W/W/P" out="*/O/O/O/O/O/*" symmetry="()" steps="1"/>
      <all in="OW" out="*O" symmetry="(x)" steps="5"/>

      <!-- Parti incluse -->
      <import file="part-door"/>
      <import file="part-stair"/>
      <import file="part-window"/>
      <prl in="U" out="W"/>

      <!-- Tetto della casa (R): gronda + falde 1:2 -->
      <all in="RB" out="*R" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**" out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="18" symmetry="()"/>

      <!-- Tetto della stalla e del portico (J): gronda + falde 1:2 -->
      <all in="JB" out="*J" steps="1"/>
      <all in="*****/*****/**B**/*****/***** **J**/**J**/JJJJJ/**J**/**J**" out="*****/*****/**J**/*****/***** *****/*****/*****/*****/*****" steps="10" symmetry="()"/>

      <!-- Camino sul tetto della casa -->
      <one in="B B R" out="* K *" steps="1" symmetry="()"/>
      <all in="B K" out="K *" steps="10"/>
    </map>
  </map>

  <color symbol="E" value="7ca854" hidden="True" name="terreno"/>
  <color symbol="W" value="e8dcc8" name="intonaco casa"/>
  <color symbol="V" value="b89878" name="pietra stalla"/>
  <color symbol="P" value="d4b484" name="pavimento legno"/>
  <color symbol="F" value="c2a274" name="solaio legno"/>
  <color symbol="R" value="b85438" name="tegole rosse"/>
  <color symbol="J" value="8c4a32" name="tegole brune"/>
  <color symbol="K" value="7a4438" name="camino mattoni"/>
  <color symbol="X" value="6e4c2e" name="legno scuro"/>
  <color symbol="L" value="4a7c38" name="chioma albero"/>
  <color symbol="A" value="4c84a8" name="acqua pozzo"/>
  <color symbol="C" value="8a8e94" name="pietra pozzo"/>
  <color symbol="O" value="7c4c28" name="porta legno"/>
  <color symbol="o" value="543218" name="assi porta"/>
  <color symbol="N" value="5c3c22" name="infissi legno"/>
  <color symbol="G" value="98c4d8" name="vetro finestra"/>
  <color symbol="k" value="b88850" name="gradini scala"/>
  <color symbol="c" value="c8b48a" area="yard" name="aia"/>
  <color symbol="r" value="a89474" name="strada"/>
  <color symbol="g" value="7ca854" area="pasture" name="pascolo"/>
  <color symbol="f" value="8c6a42" area="field" name="campo arato"/>
  <color symbol="l" value="6b4f2e" area="field" name="solco"/>
  <color symbol="#20" value="7c4c28" hidden="True"/>
  <color symbol="#21" value="543218" hidden="True"/>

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
