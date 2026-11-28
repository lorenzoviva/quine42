# model.sculpt · gemini-4-neon · 68 s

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
  Fattoria (farmhouse complex):
  - Casa colonica (main dwelling): h (interior floor), w (outer wall), j (inner dividing wall), s (stair zone), d (front door).
    Centered on H, ~15x13 cells inside (75x65 voxels), two storeys, divided by j into front hall and back room.
  - Portico e strada: p (porch floor), P (porch posts), r (road from door to front edge).
  - Stalla / fienile (barn wing): a (barn floor), v (barn wall), attached to a random side (left or right) of the house.
  - Aia e annessi (farmyard & annexes): c (yard), Q (well, where 5x5 of yard fits), b/u (granary shed floor/wall, where 7x7 fits).
  - Campi, recinto e alberi (fields, fence, trees): x (fence around yard), g (pasture), l (plowed field furrows), t (trees).
  - Seeds vary: house depth/width by +-1 cell, which side and where the barn wing attaches, barn size, well/granary/tree positions, field pattern.
  - Sizes: Huge (30x30 plan) holds the farmhouse, porch, barn wing, compact yard and fence; Gargantuan (100x100 plan) expands the yard, adds well, granary annex, plowed fields, pasture and trees.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwsjdpPravcQbulgxtm">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Main farmhouse body around H: 6 behind, 6 in front (+1 by chance), 7 to each side (+1 by chance) -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="6"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="6"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="7"/>
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Inner dividing wall j across H (east-west), separating front hall and back room -->
    <all in="[Hj]h" out="*j" symmetry="(x)"/>

    <!-- Stair zone s in the front hall, against inner wall j, 2 cells from left wall (landing), 4 long (x), 2 wide (y) -->
    <one in="wjjjjjjjj/whhhhhhhh/whhhhhhhh" out="*********/***ssss**/***ssss**" symmetry="()" steps="1"/>

    <!-- Front door d (3 cells wide) straight from H to the front wall -->
    <all in="H/h" out="*/m" symmetry="()" steps="1"/>
    <all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <prl><rule in="m" out="h"/><rule in="H" out="j"/></prl>

    <!-- Front porch p (2 cells deep, 5 wide) with corner posts P -->
    <all in="d/E" out="*/p" symmetry="()" steps="1"/>
    <all in="p/E" out="*/p" symmetry="()" steps="1"/>
    <all in="pE" out="*p" symmetry="(x)" steps="1"/>
    <all in="w/pE" out="*/p*" symmetry="(x)" steps="1"/>
    <all in="p/E" out="*/p" symmetry="()" steps="1"/>
    <all in="pE/EE" out="P*/**" symmetry="(x)" steps="1"/>

    <!-- Barn wing a/v attached to a random side (left or right) of the farmhouse -->
    <one in="Ew/Ew/Ew/Ew/Ew/Ew/Ew" out="**/**/**/a*/**/**/**" symmetry="(x)" steps="1"/>
    <all in="aE" out="*a" symmetry="(x)" steps="3"/>
    <prl in="aE" out="*a" p="0.5" steps="1" symmetry="(x)"/>
    <all in="E/a" out="a/*" symmetry="()" steps="3"/>
    <all in="a/E" out="*/a" symmetry="()" steps="3"/>
    <all in="aE" out="*v"/>
    <all in="vE/*v" out="*v/**"/>

    <!-- Farmyard c around the porch, farmhouse and barn; expands further where open ground allows -->
    <all in="[pP]/E" out="*/c" symmetry="()" steps="2"/>
    <all in="[wvpP]E" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*cccc**" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEEE" out="*ccc****" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEEEE" out="*cccc****" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Well Q in the farmyard where 5x5 of yard fits -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- Granary / shed annex b/u in the expanded yard where 9x9 of yard fits -->
    <one in="ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc"
         out="*********/**uuuuu**/**ubbbu**/**ubbbu**/**ubbbu**/**ubbbu**/**ubbbu**/**uuuuu**/*********" steps="1"/>

    <!-- Fence x around the farmyard where ground continues past it -->
    <all in="cE" out="*x" steps="1"/>
    <all in="xE/*x" out="*x/**"/>

    <!-- Road r straight from the porch to the front edge, 3 cells wide -->
    <all in="p/c" out="*/r" symmetry="()" steps="1"/>
    <all in="r/[cxE]" out="*/r" symmetry="()"/>
    <all in="r[cxE]" out="*r" symmetry="(x)" steps="1"/>

    <!-- Pasture g beyond the fence where there is plenty of ground, then plowed fields l via convchain -->
    <all in="xEEEE" out="*ggg*" steps="1"/>
    <all in="gEEE" out="*gg*" steps="3"/>
    <all in="gE/*g" out="*g/**"/>
    <convchain on="g" black="l" white="g" n="3" steps="12">
      <sample>llllggg/llllggg/llllggg/gggllll/gggllll/gggllll/ggggggg</sample>
    </convchain>

    <!-- Trees t in open pasture (7x7 of g) -->
    <one in="ggggggg/ggggggg/ggggggg/ggggggg/ggggggg/ggggggg/ggggggg"
         out="*******/*******/*******/***t***/*******/*******/*******" steps="8"/>
  </map>

  <color symbol="E" value="6E8B4E" name="Terreno" hidden="True"/>
  <color symbol="H" value="FF00FF" name="Origine" hidden="True"/>
  <color symbol="h" value="C49A6C" name="Pavimento casa" area="house"/>
  <color symbol="w" value="D9C7A3" name="Muro casa"/>
  <color symbol="j" value="B8A584" name="Tramezzo"/>
  <color symbol="s" value="8C6239" name="Zona scala"/>
  <color symbol="d" value="6E4726" name="Porta"/>
  <color symbol="p" value="B08D57" name="Portico"/>
  <color symbol="P" value="5C3A21" name="Pilastro portico"/>
  <color symbol="r" value="A89F91" name="Strada"/>
  <color symbol="a" value="9E7B4F" name="Stalla" area="barn"/>
  <color symbol="v" value="8C7A6B" name="Muro stalla"/>
  <color symbol="c" value="C2B280" name="Aia" area="yard"/>
  <color symbol="Q" value="5B8FA8" name="Pozzo"/>
  <color symbol="b" value="A67C52" name="Granaio" area="granary"/>
  <color symbol="u" value="7D6B5D" name="Muro granaio"/>
  <color symbol="l" value="7A5C3E" name="Campo arato" area="field"/>
  <color symbol="g" value="6B8E4E" name="Prato" area="pasture"/>
  <color symbol="x" value="6B4E31" name="Recinto"/>
  <color symbol="t" value="3B6E38" name="Albero"/>
  <color symbol="m" value="FF8800" name="Marcatore" hidden="True"/>
</sequence>

## What the game made of it
### huge, seed 1: grid 30×30×120, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E Terreno, h Pavimento casa, w Muro casa, j Tramezzo, d Porta, p Portico, P Pilastro portico, r Strada, a Stalla, v Muro stalla, c Aia, Q Pozzo, x Recinto
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
Exxxxxxxxxxxxxxxxxxxxxxxxxxxxx
Excccccccccccccccccccccccccccc
Excccccccccccccccccccccccccccc
ExcccccccQcccccccccccccccccccc
Excccccccccccccccccccccccccccc
Excccccccccccccccccccccccccccc
Excccccwwwwwwwwwwwwwwwwwcccccc
Excccccwhhhhhhhhhhhhhhhwcccccc
Excccccwhhhhhhhhhhhhhhhwcccccc
Excccccwhhhhhhhhhhhhhhhwcccccc
Excccccwhhhhhhhhhhhhhhhwcccccc
Excccccwhhhhhhhhhhhhhhhwcccccc
Excccccwhhhhhhhhhhhhhhhwvvvvvv
Excccccwjjjjjjjjjjjjjjjwaaaaav
Excccccwhhhhhhhhhhhhhhhwaaaaav
Excccccwhhhhhhhhhhhhhhhwaaaaav
Excccccwhhhhhhhhhhhhhhhwaaaaav
Excccccwhhhhhhhhhhhhhhhwaaaaav
Excccccwhhhhhhhhhhhhhhhwaaaaav
Excccccwhhhhhhhhhhhhhhhwaaaaav
Excccccwwwwwwwdddwwwwwwwvvvvvv
Excccccccccccpppppcccccccccccc
Excccccccccccpppppcccccccccccc
ExcccccccccccPpppPcccccccccccc
Excccccccccccrrrrrcccccccccccc
Exxxxxxxxxxxxrrrrrxxxxxxxxxxxx
EEEEEEEEEEEEErrrrrEEEEEEEEEEEE
EEEEEEEEEEEEErrrrrEEEEEEEEEEEE
```
### huge, seed 2: grid 30×30×120, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E Terreno, h Pavimento casa, w Muro casa, j Tramezzo, d Porta, p Portico, P Pilastro portico, r Strada, a Stalla, v Muro stalla, c Aia, Q Pozzo, x Recinto
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
Exxxxxxxxxxxxxxxxxxxxxxxxxxxxx
Excccccccccccccccccccccccccccc
Excccccccccccccccccccccccccccc
ExcccQcccccccccccccccccccccccc
Excccccccccccccccccccccccccccc
Excccccccccccccccccccccccccccc
Excccccwwwwwwwwwwwwwwwwwcccccc
Excccccwhhhhhhhhhhhhhhhwcccccc
Excccccwhhhhhhhhhhhhhhhwcccccc
Excccccwhhhhhhhhhhhhhhhwcccccc
Excccccwhhhhhhhhhhhhhhhwcccccc
Excccccwhhhhhhhhhhhhhhhwcccccc
Excccccwhhhhhhhhhhhhhhhwcccccc
Excccccwjjjjjjjjjjjjjjjwvvvvvc
Excccccwhhhhhhhhhhhhhhhwaaaavc
Excccccwhhhhhhhhhhhhhhhwaaaavc
Excccccwhhhhhhhhhhhhhhhwaaaavc
Excccccwhhhhhhhhhhhhhhhwaaaavc
Excccccwhhhhhhhhhhhhhhhwaaaavc
Excccccwhhhhhhhhhhhhhhhwaaaavc
Excccccwwwwwwwdddwwwwwwwaaaavc
Excccccccccccpppppccccccvvvvvc
Excccccccccccpppppcccccccccccc
ExcccccccccccPpppPcccccccccccc
Excccccccccccrrrrrcccccccccccc
Exxxxxxxxxxxxrrrrrxxxxxxxxxxxx
EEEEEEEEEEEEErrrrrEEEEEEEEEEEE
EEEEEEEEEEEEErrrrrEEEEEEEEEEEE
```
### huge, seed 3: grid 30×30×120, one character = 1×1 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E Terreno, h Pavimento casa, w Muro casa, j Tramezzo, d Porta, p Portico, P Pilastro portico, r Strada, a Stalla, v Muro stalla, c Aia, Q Pozzo, x Recinto
Plan (the letter of every cell):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
Exxxxxxxxxxxxxxxxxxxxxxxxxxxxx
Excccccccccccccccccccccccccccc
Excccccccccccccccccccccccccccc
Excccccccccccccccccccccccccccc
Excccccccccccccccccccccccccccc
Excccccccccccccccccccccccccccc
Excccccwwwwwwwwwwwwwwwwwcccccc
Excccccwhhhhhhhhhhhhhhhwcccccc
Excccccwhhhhhhhhhhhhhhhwcccccc
Excccccwhhhhhhhhhhhhhhhwcccccc
Excccccwhhhhhhhhhhhhhhhwcccccc
Excccccwhhhhhhhhhhhhhhhwcccccc
Excccccwhhhhhhhhhhhhhhhwcccccc
Excccccwjjjjjjjjjjjjjjjwcccccc
ExccQccwhhhhhhhhhhhhhhhwvvvvvc
Excccccwhhhhhhhhhhhhhhhwaaaavc
Excccccwhhhhhhhhhhhhhhhwaaaavc
Excccccwhhhhhhhhhhhhhhhwaaaavc
Excccccwhhhhhhhhhhhhhhhwaaaavc
Excccccwhhhhhhhhhhhhhhhwaaaavc
Excccccwhhhhhhhhhhhhhhhwaaaavc
Excccccwwwwwwwdddwwwwwwwaaaavc
Excccccccccccpppppccccccvvvvvc
Excccccccccccpppppcccccccccccc
ExcccccccccccPpppPcccccccccccc
Excccccccccccrrrrrcccccccccccc
Exxxxxxxxxxxxrrrrrxxxxxxxxxxxx
EEEEEEEEEEEEErrrrrEEEEEEEEEEEE
```
### gargantuan, seed 1: grid 100×100×160, one character = 2×2 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E Terreno, h Pavimento casa, w Muro casa, j Tramezzo, d Porta, p Portico, P Pilastro portico, r Strada, a Stalla, v Muro stalla, c Aia, Q Pozzo, b Granaio, u Muro granaio, l Campo arato, g Prato, x Recinto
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
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEllllglglgglglglllllglggglgggllllllEEEEEE
EEEEEEEEEEggglgggllllglgllggggglllllgglgggllEEEEEE
EEEEEEEEEEgggllgllllgggglgglglglgllggllllglEEEEEEE
EEEEEEEEEElllgglllgggglgllggggglgllggggggllgEEEEEE
EEEEEEEEEElggllxxxxxxxxxxxxxxxxxxxxxxxxlgglgEEEEEE
EEEEEEEEEEgggllcccccccccccccccccccccccclllggEEEEEE
EEEEEEEEEEglgllcccccccccccccccccccccccclllglEEEEEE
EEEEEEEEEEglgglccccccccccccccccccccccccllgggEEEEEE
EEEEEEEEEEglllxccccccccccccccccccccccccllgggEEEEEE
EEEEEEEEEEgggggccccccccccccccccccccccccllglgEEEEEE
EEEEEEEEEElllggccccccccccccccccccccccccllglgEEEEEE
EEEEEEEEEElllgxccccccwhhhhhhhwccccccccclgllgEEEEEE
EEEEEEEEEElglllccccccwhhhhhhhwccccccccclgllgEEEEEE
EEEEEEEEEElllggccccccwhhhhhhhwccccccccclggglEEEEEE
EEEEEEEEEEllllxccccccwjjjjjjjwaavccccccgllllEEEEEE
EEEEEEEEEEglgglccccccwhhhhhhhwaavccccccglgglEEEEEE
EEEEEEEEEEgglggccccccwhhhhhhhwaavcccccclggggEEEEEE
EEEEEEEEEEglgggccccccwhhhhhhhwaavccccccllglgEEEEEE
EEEEEEEEEEglgllcccccccccpppcccccccccccclgglgEEEEEE
EEEEEEEEEEglgglcccccccccrpccccccccccccclgggEEEEEEE
EEEEEEEEEEgllglcccccccccrrrcccccccccccclgglEEEEEEE
EEEEEEEEEEgllglcccccccccrrrcccccccccccclggggEEEEEE
EEEEEEEEEEgllglccccubbucrrrccccccccccccgglggEEEEEE
EEEEEEEEEElglllccccubbucrrrcccccccccccclggllEEEEEE
EEEEEEEEEElllggcccccccccrrrcccccccccccclgglgEEEEEE
EEEEEEEEEEgggllcccccccccrrrcccccccccccxllgllEEEEEE
EEEEEEEEEElgggllllglggglrrrlllgllllllllllggEEEEEEE
EEEEEEEEEEggggggggglglllrrrlggllgllllggglllgEEEEEE
EEEEEEEEEEggggglgllgglllrrrlgllgllllgglgllggEEEEEE
EEEEEEEEEEllllllgllgggggrrrlglggllgggggllgggEEEEEE
EEEEEEEEEEEEllllgggggggErrrllllEgElgggglEggEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEErrrEEEEEEEEEEEEEEEEEEEEEEE
```
How much the plans of the seeds differ: 0.16 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).

## Block 2 of 2: the whole program. First correct the composition if the plans say so (the concept, the variety between the seeds, the box, the road to the edge, what the larger size holds). Then add the second map with a block for every plan letter, the heights (the columns, the strip of the stair, the slabs) and the full scale (the doors, the parts included, windows, roofs, cleaning, the colours, the actions). Answer with the whole program.

## Risposta

<!--
  Fattoria (farmhouse complex):
  - Casa colonica (main dwelling): h (interior floor), w (outer wall), j (inner dividing wall), i (inner door), s (stair zone), d (front door).
    Centered on H, ~15x13 cells inside (75x65 voxels), two storeys, divided by j into front hall and back room with inner door i.
  - Portico e strada: p (porch floor), P (porch posts), r (road from door to front edge).
  - Stalla / fienile (barn wing): a (barn floor), v (barn wall), attached to a random side (left or right) of the house.
  - Aia e annessi (farmyard & annexes): c (yard), Q (well, where 5x5 of yard fits), b/u (granary shed floor/wall, where 9x9 fits).
  - Campi, recinto e alberi (fields, fence, trees): x (fence around yard), g (pasture), l (plowed field furrows), t (trees).
  - Seeds vary: house depth/width, which side and where the barn wing attaches, barn size, well/granary/tree positions, field pattern.
  - Sizes: Huge (30x30 plan) holds the farmhouse, porch, barn wing, compact yard, well and fence; Gargantuan (100x100 plan) expands the yard, adds granary annex, plowed fields, pasture and trees.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwsjidpPravcQbulgxtm">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Main farmhouse body around H: 6 behind, 6 in front (+1 by chance), 7 to each side (+1 by chance) -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="6"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="6"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="7"/>
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Inner dividing wall j across H (east-west), separating front hall and back room -->
    <all in="[Hj]h" out="*j" symmetry="(x)"/>

    <!-- Front door d (3 cells wide) straight from H to the front wall; inner door i (3 cells wide) at H -->
    <all in="H/h" out="*/m" symmetry="()" steps="1"/>
    <all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <prl><rule in="m" out="h"/><rule in="H" out="i"/></prl>
    <all in="ij" out="*i" symmetry="(x)" steps="1"/>

    <!-- Stair zone s in the front hall, against inner wall j, 2 cells from left wall (landing), 4 long (x), 2 wide (y) -->
    <one in="wjjjjjj/whhhhhh/whhhhhh" out="*******/***ssss/***ssss" symmetry="()" steps="1"/>

    <!-- Front porch p (3 cells deep, 5 wide) with corner posts P -->
    <all in="d/E" out="*/p" symmetry="()" steps="1"/>
    <all in="p/E" out="*/p" symmetry="()" steps="1"/>
    <all in="pE" out="*p" symmetry="(x)" steps="1"/>
    <all in="w/pE" out="*/p*" symmetry="(x)" steps="1"/>
    <all in="p/E" out="*/p" symmetry="()" steps="1"/>
    <all in="pE/EE" out="P*/**" symmetry="(x)" steps="1"/>

    <!-- Barn wing a/v attached to a random side (left or right) of the farmhouse -->
    <one in="Ew/Ew/Ew/Ew/Ew/Ew/Ew" out="**/**/**/a*/**/**/**" symmetry="(x)" steps="1"/>
    <all in="aE" out="*a" symmetry="(x)" steps="3"/>
    <prl in="aE" out="*a" p="0.5" steps="1" symmetry="(x)"/>
    <all in="E/a" out="a/*" symmetry="()" steps="3"/>
    <all in="a/E" out="*/a" symmetry="()" steps="3"/>
    <all in="aE" out="*v"/>
    <all in="vE/*v" out="*v/**"/>

    <!-- Farmyard c around the porch, farmhouse and barn; expands further where open ground allows -->
    <all in="[pP]/E" out="*/c" symmetry="()" steps="2"/>
    <all in="[wvpP]E" out="*c" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*cccc**" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEEE" out="*ccc****" steps="1"/>
    <all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEEEE" out="*cccc****" steps="1"/>
    <all in="cE/*c" out="*c/**"/>

    <!-- Well Q in the farmyard where 5x5 of yard fits -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- Granary / shed annex b/u in the expanded yard where 9x9 of yard fits -->
    <one in="ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc/ccccccccc"
         out="*********/**uuuuu**/**ubbbu**/**ubbbu**/**ubbbu**/**ubbbu**/**ubbbu**/**uuuuu**/*********" steps="1"/>

    <!-- Fence x around the farmyard where ground continues past it -->
    <all in="cE" out="*x" steps="1"/>
    <all in="xE/*x" out="*x/**"/>

    <!-- Road r straight from the porch to the front edge, 3 cells wide -->
    <all in="p/c" out="*/r" symmetry="()" steps="1"/>
    <all in="r/[cxE]" out="*/r" symmetry="()"/>
    <all in="r[cxE]" out="*r" symmetry="(x)" steps="1"/>

    <!-- Pasture g beyond the fence where there is plenty of ground -->
    <all in="xEEEE" out="*ggg*" steps="1"/>
    <all in="gEEE" out="*gg*" steps="3"/>
    <all in="gE/*g" out="*g/**"/>

    <!-- Trees t in open pasture (5x5 of g) before plowing -->
    <one in="ggggg/ggggg/ggggg/ggggg/ggggg" out="*****/*****/**t**/*****/*****" steps="12"/>

    <!-- Plowed fields l via convchain on remaining pasture g -->
    <convchain on="g" black="l" white="g" n="3" steps="12">
      <sample>llllggg/llllggg/llllggg/gggllll/gggllll/gggllll/ggggggg</sample>
    </convchain>

    <!-- Full scale: 5x5 voxels per plan cell -->
    <map scale="5 5 1" values="BEhwsjidpPravcQbulgxtWAfFRJyKMqXLYTk#90#91#92OoNUG#20#21">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="j" out="jjjjj/jjjjj/jjjjj/jjjjj/jjjjj"/>
      <rule in="i" out="iiiii/iiiii/iiiii/iiiii/iiiii"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="p" out="ppppp/ppppp/ppppp/ppppp/ppppp"/>
      <rule in="P" out="ppppp/pPPPp/pPPPp/pPPPp/ppppp"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="Q" out="MMMMM/MqqqM/MqqqM/MqqqM/MMMMM"/>
      <rule in="b" out="bbbbb/bbbbb/bbbbb/bbbbb/bbbbb"/>
      <rule in="u" out="uuuuu/uuuuu/uuuuu/uuuuu/uuuuu"/>
      <rule in="l" out="lllll/lllll/lllll/lllll/lllll"/>
      <rule in="g" out="ggggg/ggggg/ggggg/ggggg/ggggg"/>
      <rule in="x" out="ccccc/cXXXc/cXXXc/cXXXc/ccccc"/>
      <rule in="t" out="ggggg/gLLLg/gLLLg/gLLLg/ggggg"/>

      <union symbol="+" values="WA"/>
      <union symbol="=" values="fFab"/>

      <!-- B. Heights: columns rise by steps -->
      <!-- House outer wall w: two storeys (64 tall) with window bands U -->
      <all in="B w" out="w W" steps="6"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="18"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w W" steps="12"/>
      <prl in="w" out="R"/>

      <!-- Front door d: O seed at z=0, W above, second storey window band U, roof R -->
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d W" steps="37"/>
      <all in="B d" out="d U" steps="14"/>
      <all in="B d" out="d W" steps="12"/>
      <prl in="d" out="R"/>

      <!-- Inner wall j and inner door i: ground storey wall (z=0..31), slab F at z=32, open loft above, roof R at z=64 -->
      <all in="B j" out="j W" steps="32"/>
      <all in="B i" out="i O" steps="1"/>
      <all in="B i" out="i W" steps="31"/>
      <all steps="1"><rule in="B j" out="j F"/><rule in="B i" out="i F"/></all>
      <all steps="31"><rule in="B j" out="j B"/><rule in="B i" out="i B"/></all>
      <prl><rule in="j" out="R"/><rule in="i" out="R"/></prl>

      <!-- House floor h and stair zone s: z=0 floor f, z=1 stair strip T, z=32 slab F, z=64 roof R -->
      <all steps="1"><rule in="B h" out="h f"/><rule in="B s" out="s f"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all in="B h" out="h B" steps="31"/>
      <all in="B s" out="s B" steps="30"/>
      <all steps="1"><rule in="B h" out="h F"/><rule in="B s" out="s F"/></all>
      <all steps="31"><rule in="B h" out="h B"/><rule in="B s" out="s B"/></all>
      <prl><rule in="h" out="R"/><rule in="s" out="R"/></prl>

      <!-- Porch posts P (rise 33) and porch roof marker y from p (rises to z=34 -> J) -->
      <all in="B P" out="P X" steps="33"/>
      <prl in="P" out="J"/>
      <all in="B p" out="y *" steps="1"/>
      <all in="B y" out="y B" steps="33"/>
      <prl in="y" out="J"/>

      <!-- Barn wing v (wall, 40 tall with window band) and a (floor, roof J at 40) -->
      <all in="B v" out="v A" steps="6"/>
      <all in="B v" out="v U" steps="14"/>
      <all in="B v" out="v A" steps="20"/>
      <prl in="v" out="J"/>
      <all in="B a" out="y *" steps="1"/>
      <all in="B y" out="y B" steps="39"/>
      <prl in="y" out="J"/>

      <!-- Granary u (wall, 36 tall) and b (floor, roof J at 36) -->
      <all in="B u" out="u A" steps="36"/>
      <prl in="u" out="J"/>
      <all in="B b" out="y *" steps="1"/>
      <all in="B y" out="y B" steps="35"/>
      <prl in="y" out="J"/>

      <!-- Well Q (rim M rises 6, water q stays at 0) -->
      <all in="B M" out="M *" steps="6"/>

      <!-- Fence X (rises 9) -->
      <all in="B X" out="X *" steps="9"/>

      <!-- Trees L (trunk rises 14, then foliage Y crown) -->
      <all in="B L" out="L *" steps="14"/>
      <all in="B L" out="Y *" steps="1"/>
      <all in="YB" out="*Y" steps="3"/>
      <all in="B Y" out="Y *" steps="5"/>

      <!-- C. Full scale: windows outside pieces -->
      <import file="part-window"/>
      <prl in="U" out="W"/>

      <!-- Doors, stairs, roofs inside pieces -->
      <pieces piece="125" margin="24">
        <import file="part-door"/>
        <import file="part-stair"/>

        <!-- Eaves and hip roofs for house (R) and barn/granary/porch (J) -->
        <all in="RB" out="*R" steps="1"/>
        <all in="*****/*****/**B**/*****/***** **R**/**R**/RRRRR/**R**/**R**"
             out="*****/*****/**R**/*****/***** *****/*****/*****/*****/*****" steps="14" symmetry="()"/>

        <all in="JB" out="*J" steps="1"/>
        <all in="*****/*****/**B**/*****/***** **J**/**J**/JJJJJ/**J**/**J**"
             out="*****/*****/**J**/*****/***** *****/*****/*****/*****/*****" steps="8" symmetry="()"/>
      </pieces>

      <!-- Chimney on the main roof -->
      <one in="B B R" out="* K *" steps="1" symmetry="()"/>
      <all in="B K" out="K *" steps="12"/>
    </map>
  </map>

  <color symbol="E" value="6E8B4E" name="Terreno" hidden="True"/>
  <color symbol="H" value="FF00FF" name="Origine" hidden="True"/>
  <color symbol="f" value="C49A6C" name="Pavimento casa" area="house"/>
  <color symbol="F" value="B38B59" name="Solaio"/>
  <color symbol="W" value="E6D7B9" name="Muro intonacato"/>
  <color symbol="A" value="9E9589" name="Muro in pietra"/>
  <color symbol="R" value="B84A39" name="Tetto in tegole"/>
  <color symbol="J" value="6E5849" name="Tetto in legno"/>
  <color symbol="K" value="7A4B3A" name="Camino"/>
  <color symbol="O" value="6E4726" name="Porta"/>
  <color symbol="o" value="4F3118" name="Assi della porta"/>
  <color symbol="N" value="593A1E" name="Infisso"/>
  <color symbol="G" value="8CC2D9" name="Vetro"/>
  <color symbol="k" value="8C6239" name="Scala"/>
  <color symbol="p" value="B8A68E" name="Portico"/>
  <color symbol="r" value="A89F91" name="Strada"/>
  <color symbol="a" value="9E7B4F" name="Stalla" area="barn"/>
  <color symbol="b" value="A67C52" name="Granaio" area="granary"/>
  <color symbol="c" value="C7B78B" name="Aia" area="yard"/>
  <color symbol="M" value="8A857E" name="Pietra del pozzo"/>
  <color symbol="q" value="4A89A8" name="Acqua"/>
  <color symbol="X" value="6B4E31" name="Legno"/>
  <color symbol="l" value="7A5C3E" name="Campo arato" area="field"/>
  <color symbol="g" value="6B8E4E" name="Prato" area="pasture"/>
  <color symbol="L" value="5C4028" name="Tronco"/>
  <color symbol="Y" value="3B6E38" name="Chioma"/>
  <color symbol="h" value="C49A6C" name="Casa" hidden="True"/>
  <color symbol="w" value="E6D7B9" name="Muro" hidden="True"/>
  <color symbol="j" value="E6D7B9" name="Tramezzo" hidden="True"/>
  <color symbol="i" value="6E4726" name="Porta interna" hidden="True"/>
  <color symbol="s" value="8C6239" name="Zona scala" hidden="True"/>
  <color symbol="d" value="6E4726" name="Ingresso" hidden="True"/>
  <color symbol="P" value="6B4E31" name="Pilastro" hidden="True"/>
  <color symbol="v" value="9E9589" name="Muro stalla" hidden="True"/>
  <color symbol="u" value="9E9589" name="Muro granaio" hidden="True"/>
  <color symbol="Q" value="8A857E" name="Pozzo" hidden="True"/>
  <color symbol="x" value="6B4E31" name="Recinto" hidden="True"/>
  <color symbol="t" value="3B6E38" name="Albero" hidden="True"/>
  <color symbol="m" value="FF8800" name="Marcatore" hidden="True"/>
  <color symbol="y" value="FF8800" name="Marcatore tetto" hidden="True"/>
  <color symbol="T" value="8C6239" name="Fascia scala" hidden="True"/>
  <color symbol="U" value="E6D7B9" name="Fascia finestre" hidden="True"/>
  <color symbol="#20" value="6E4726" name="Porta aperta" hidden="True"/>
  <color symbol="#21" value="4F3118" name="Assi aperte" hidden="True"/>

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
