# model.sculpt · gemini-4-neon · 34 s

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

The program you wrote:
<!--
Fattoria (farmhouse & farm):
- Casa colonica: pavimento h (due stanze divise dal tramezzo j con porta interna i), scala s lungo il muro, muri esterni w, porta d sul fronte.
- Portico: pavimento p davanti alla porta con pilastri P agli angoli, strada r dritta fino al bordo.
- Stalla/fienile: ala laterale con pavimento a e muri v, addossata a un fianco casuale della casa.
- Aia e dintorni: aia c con pozzo Q, recinto x, pascolo/frutteto g con alberi t, campi arati f/l.
- Variazione tra semi: profondita' della casa, lato della stalla, posizione del pozzo e degli alberi, trama dei campi.
- Per taglia: a Huge casa, portico, stalla, aia compatta e recinto; a Gargantuan grande aia con pozzo, ampio pascolo alberato e campi arati.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhjiswdpPavcrxQgtflm">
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

    <!-- Pulizia marcatore m, tramezzo interno j e porta interna i (3 celle al centro) -->
    <prl in="m" out="h"/>
    <all in="[Hj]h" out="*j" symmetry="(x)"/>
    <all in="Hj" out="ii" symmetry="(x)" steps="1"/>
    <prl in="H" out="i"/>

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
    <map scale="5 5 1" values="BEhjiswdpbavxQqucrgflWVPFRJKXLACyOoNTkUG#20#21#90#91#92">
      <union symbol="+" values="WV"/>
      <union symbol="=" values="PF"/>

      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="j" out="jjjjj/jjjjj/jjjjj/jjjjj/jjjjj"/>
      <rule in="i" out="iiiii/iiiii/iiiii/iiiii/iiiii"/>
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

      <!-- Tramezzo interno j: 1 piano (32 voxel), solaio F a z=32, aria al secondo piano, tetto R a z=64 -->
      <all in="B j" out="j W" steps="32"/>
      <all in="B j" out="j F" steps="1"/>
      <all in="B j" out="j B" steps="31"/>
      <prl in="j" out="R"/>

      <!-- Porta interna i: seme O a terra, muro W sopra fino a 32, solaio F, aria al secondo piano, tetto R -->
      <all in="B i" out="i O" steps="1"/>
      <all in="B i" out="i W" steps="31"/>
      <all in="B i" out="i F" steps="1"/>
      <all in="B i" out="i B" steps="31"/>
      <prl in="i" out="R"/>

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

      <!-- C. Scala piena: parti incluse, finestre, tetti, camino -->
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
It does not pass: taglia Enorme, seme 1: porta: 10 × 30 voxel (0,63 × 1,88 caselle), una porta è almeno 11 × 30 a ogni taglia — the leaf the action open takes away: its width and its height
What the game made of it, in text:
### Seed 1 at huge: grid 150×150×120, one character = 3×3 cells (the back at the top, the front at the bottom; «.» empty)
Letters: P pavimento legno, c aia, r strada, g pascolo, W intonaco casa, V pietra stalla, F solaio legno, R tegole rosse, J tegole brune, K camino mattoni, X legno scuro, A acqua pozzo, C pietra pozzo, O porta legno, o assi porta, N infissi legno, k gradini scala, G vetro finestra
Plan (the letter on top of every column):
```
gggggggggggggggggggggggggggggggggggggggggggggggggg
gggggggggggggggggggggggggggggggggggggggggggggggggg
gggggggggggggggggggggggggggggggggggggggggggggggggg
ggcccccccccccccccccccccccccccccccccccccccccccccccc
ggcccccccccccccccccccccccccccccccccccccccccccccccc
ggcccccccccccccccccccccccccccccccccccccccccccccccc
ggcccccccccccccccccccccccccccccccccccccccccccccccc
ggcccccccccccccccccccccccccccccccccccccccccccccccc
ggcccccccccccccccccccccccccccccccccccccccccccccccc
ggcccccccccccccccccccccccccccccccccccccccccccccccc
ggcccccccccccccccccccccccccccccccccccccccccccCCccc
ggcccccccccccccccccccccccccccccccccccccccccccCcccc
ggcccccccccccccccccccccccccccccccccccccccccccccccc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc
ggccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJcc
ggccccccccccccccccJJJJJJJJJJJJJJJJcccccccccccccccc
ggccccccccccccccccJJJJJJJJJJJJJJJJcccccccccccccccc
ggccccccccccccccccJJJJJJJJJJJJJJJJcccccccccccccccc
ggccccccccccccccccJJJJJJJJJJJJJJJJcccccccccccccccc
ggccccccccccccccccJJJJJJJJJJJJJJJccccccccccccccccc
ggcccccccccccccccccccccrrrrrcccccccccccccccccccccc
ggcccccccccccccccccccccrrrrrcccccccccccccccccccccc
ggcccccccccccccccccccccrrrrrcccccccccccccccccccccc
gggggggggggggggggggggggrrrrrgggggggggggggggggggggg
gggggggggggggggggggggggrrrrrgggggggggggggggggggggg
gggggggggggggggggggggggrrrrrgggggggggggggggggggggg
```
Heights (the top of every column, from 0 to z: 36 steps of the height of the grid):
```
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00222222022022222202222022020220222202222220220222
00200000000000000000000000000000000000000000000000
00200000000000000000000000000000000000000000000000
00200000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00200000000000000000000000000000000000000000000000
00200000000000000000000000000000000000000000022000
00200000000000000000000000000000000000000000022000
00200000000000000000000000000000000000000000000000
00000000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjj000000000
00200000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjj000000000
00200000000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjj000000000
00000000000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjj000000000
00200000000jjkkllllllllllllllllllllllkkjj000000000
00200000000jjkkllllllllllllllllllllllkkjj000000000
00200000000jjkkllmmmmmmmmmmmmmmmmmmllkkjj000000000
00200000000jjkkllmmmmmmmmmmmmmmmmmmllkkjj000000000
00200000000jjkkllmmmnnnnnnnnnnnnmmmllkkjj000000000
00200000000jjkkllmmmnnnnnnnnnnnnmmmllkkjj000000000
00000000000jjkkllmmmnnoooooooonnpmmllkkjjcccccccc0
00200000000jjkkllmmmnnoooooooonnmmmllkkjjcccccccc0
00200000000jjkkllmmmnnoooooooonnmmmllkkjjcdddddcc0
00000000000jjkkllmmmnnoooooooonnmmmllkkjjcdddddcc0
00200000000jjkkllmmmnnoooooooonnmmmllkkjjcdddddcc0
00200000000jjkkllmmmnnnnnnnnnnnnmmmllkkjjcdddddcc0
00200000000jjkkllmmmnnnnnnnnnnnnmmmllkkjjcdddddcc0
00200000000jjkkllmmmmmmmmmmmmmmmmmmllkkjjcdddddcc0
00200000000jjkkllmmmmmmmmmmmmmmmmmmllkkjjcdddddcc0
00200000000jjkkllmmmmmmmmmmmmmmmmmmllkkjjcdddddcc0
00000000000jjkkllllllllllllllllllllllkkjjcdddddcc0
00200000000jjkkllllllllllllllllllllllkkjjcdddddcc0
00200000000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjjcdddddcc0
00000000000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjjcdddddcc0
00200000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjjcccccccc0
00200000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjjcccccccc0
002000000000000000abbbbbbbbbbbbbba0000000000000000
002000000000000000abbbbbbbbbbbbbba0000000000000000
002000000000000000abbbbbbbbbbbbbba0000000000000000
002000000000000000abbbbbbbbbbbbbba0000000000000000
000000000000000000aaaaaaaaaaaaaaaa0000000000000000
00200000000000000000000000000000000000000000000000
00222202222022220222222000000220222222022022222202
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
```
Front (looking from the front; the sky at the top):
```
.......................RRRRR......................
.....................RRRRRRRRR....................
...................RRRRRRRRRRRRRR.................
.................RRRRRRRRRRRRRRRRR................
...............RRRRRRRRRRRRRRRRRRRRR..............
.............RRRRRRRRRRRRRRRRRRRRRRRRR............
............RRRRRRRRRRRRRRRRRRRRRRRRRRRR..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWWWWWWWWWWWWWWWWWWWWWWWWWW..........
............WWWGGGWWGGWWWGGWWWGGWWGGGWWW..........
............WWWGGGWWGGWWWGGWWWGGWWGGGWWW....J.....
............WWWGGGWWGGWWWGGWWWGGWWGGGWWW..JJJJJ...
............WWWGGGWWGGWWWGGWWWGGWWGGGWWWJJJJJJJJ..
............WWWWWWWWJJJJJJJJJJJJWWWWWWWWVVVVVVVV..
............WWWWWWWJJJJJJJJJJJJJJWWWWWWWVVVVVVVV..
............WWWWWWWXWWWWWWWWWWWWXWWWWWWWVVVVVVVV..
............WWWWWWWXWWWNooooOWWWXWWWWWWWVVVVVVVV..
............WWWWWWWXWWWNooooOWWWXWWWWWWWVVVVVVVV..
............WWWWWWWXWWWNooooOWWWXWWWWWWWVVVVVVVV..
............WWWWNGXXWWWOooooWWWWXGNWWNGWWWGGWWWW..
............WWWWGGGXWWWWooooWWWWXGGWWGGGWWGGWWWW..
............WWWWGGGXWWWWooooWWWWXGGWWGGGWWGGWWWW..
............WWWWGGGXWWWWooooWWWWXGGWWGGGWWGGWWWW..
..XX..XXXXX.XXWWNXXXWXXWooooWXXWXXNWXXGXXWXXWWXXX.
..XX..XXXXX.XXWWWXXXWXXNooooOXXWXXWWXXWXXVXXVVXXX.
..XXggXXXXXgXXWWWXXXWXXroooogXXWXXWWXXWXXVXXVVXXXg
```
Right side (looking from the right):
```
.........................RR.......................
.......................RRRRRR.....................
.....................RRRRRRRRRR...................
...................RRRRRRRRRRRRRR.................
.................RRRRRRRRRRRRRRRRRR...............
...............RRRRRRRRRRRRRRRRRRRRRR.............
.............RRRRRRRRRRRRRRRRRRRRRRRRR............
.............WWWWWWWWWWWWWWWWWWWWWWWWW............
.............WWWWWWWWWWWWWWWWWWWWWWWWW............
.............WWWWWWWWWWWWWWWWWWWWWWWWW............
.............WWWWWWWWWWWWWWWWWWWWWWWWW............
.............WWGGWWGGGWWWGGWWWGGWWWGGW............
.............WWGGWWGGGWWWGGJJJJJJJJGGW............
.............WWGGWWGGGWWWJJJJJJJJJJJJW............
.............WWGGWWGGGWJJJJJJJJJJJJJJJ............
.............WWWWWWWWWWVVVVVVVVVVVVVVV..JJ........
.............WWWWWWWWWWVVVVVVVVVVVVVVVVJJJJ.......
.............WWWWWWWWWWVVVVVVVVVVVVVVV....X.......
.............WWWWWWWWWWVVVVVVVVVVVVVVV....X.......
.............WWWWWWWWWWVVVVVVVVVVVVVVV....X.......
.............WWWWWWWWWWVVVVVVVVVVVVVVV....X.......
.............WWWWWWWWWWWWGGWWNGGWWNGNW....X.......
.............WWWWWWWWWWWWGGWWWGGWWWGGW....X.......
.............WWWWWWWWWWWWGGWWWGGWWWGGW....X.......
.............WWWWWWWWWWWWGGWWWGGWWWGGW....X.......
......XX..CXXWWWWWWWWWWWWGGWWNGGWWNGNWX..XX.......
......XX..CCXWWWWWWWWWWVVVVVVVVVVVVVVVX..XX.......
....ccXX.cCCXWWWWWWWWWWVVVVVVVVVVVVVVVXccXX.cc....
```
Cut at z=11 (the letters at that height: doors, rooms, stairs):
```
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
............WWW..WWW..WWW..WWW..WW..WWWW..........
............WWW..WWW..WWW..WWW..WW..WWWW..........
..................kkkk................WW..........
..................kkkk................WW..........
............W.....kkkk................WW..........
............W.........................WW..........
............W.........................WW..........
......................................WW..........
......................................WW..........
............W.........................WW..........
............W.........................WWWWWWWWWW..
............W.........................WWWWWWWWWW..
.............WWWWWWWWWWooooWWWWWWWWWWWWW..........
..............WWWWWWWWWooooWWWWWWWWWWWWW..........
............W.........................WW.......W..
............W.........................WW.......W..
............W.........................WW.......W..
......................................WW..........
......................................WW..........
............W.........................WW.......W..
............W.........................WW.......W..
......................................WW.......W..
......................................WW..........
............W..........................W..........
............WWWW...WWWWoooooWWWWW..WW..WWW..WWWW..
..................................................
..................................................
..................................................
..................................................
...................X............X.................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
```
Cut at z=43 (the letters at that height: doors, rooms, stairs):
```
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
............WWW..WWW..WWW..WWW..WW..WWWW..........
............WWW..WWW..WWW..WWW..WW..WWWW..........
..................................................
.......................................G..........
............W.........................WW..........
............W.........................WW..........
............W..........................W..........
..................................................
.......................................W..........
............W.........................WW..........
............W.........................WW..........
............W.........................WW..........
..........................................JJJJJ...
..........................................JJJJJ...
............W.........................WW..JJJJJ...
............W.........................WW..JJJJJ...
............W..........................W..JJJJJ...
..........................................JJJJJ...
..........................................JJJJJ...
............W.........................WW..JJJJJ...
............W.........................WW..JJJJJ...
.......................................W..JJJJJ...
..........................................JJJJJ...
............W..........................G..JJJJ....
............WWW..WWW..WWW..WWW..WW..WWWW..........
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
```
Cut at z=75 (the letters at that height: doors, rooms, stairs):
```
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
...................RRRRRRRRRRRRRR.................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
```
### Seed 2: plan and heights side by side
```
gggggggggggggggggggggggggggggggggggggggggggggggggg   00000000000000000000000000000000000000000000000000
gggggggggggggggggggggggggggggggggggggggggggggggggg   00000000000000000000000000000000000000000000000000
gggggggggggggggggggggggggggggggggggggggggggggggggg   00000000000000000000000000000000000000000000000000
ggcccccccccccccccccccccccccccccccccccccccccccccccc   00000000000000000000000000000000000000000000000000
ggcccccccccccccccccccccccccccccccccccccccccccccccc   00202222022220220222202222220220222202222220220222
ggcccccccccccccccccccccccccccccccccccccccccccccccc   00200000000000000000000000000000000000000000000000
ggcccccccccccccccccccccccccccccccccccccccccccccccc   00000000000000000000000000000000000000000000000000
ggcccccccccccccccccccccccccccccccccccccccccccccccc   00200000000000000000000000000000000000000000000000
ggccccccccccccccccccccccccccccccccccccccCccccccccc   00200000000000000000000000000000000000002200000000
ggccccccccccccccccccccccccccccccccccccccCCcccccccc   00200000000000000000000000000000000000002200000000
ggcccccccccccccccccccccccccccccccccccccccccccccccc   00200000000000000000000000000000000000000000000000
ggcccccccccccccccccccccccccccccccccccccccccccccccc   00000000000000000000000000000000000000000000000000
ggcccccccccccccccccccccccccccccccccccccccccccccccc   00200000000000000000000000000000000000000000000000
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00200000000jjjjjjjjjjjjjjjjjjjjmjjjjjjjjj000000000
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00200000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjj000000000
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00200000000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjj000000000
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJcc   00200000000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjjcccccccc0
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllllllllllllllllllllllkkjjcccccccc0
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00000000000jjkkllllllllllllllllllllllkkjjcdddddcc0
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmmmmmmmmmmmmmmmmllkkjjcdddddcc0
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmmmmmmmmmmmmmmmmllkkjjcdddddcc0
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00000000000jjkkllmmmnnnnnnnnnnnnmmmllkkjjcdddddcc0
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmnnnnnnnnnnnnmmmllkkjjcdddddcc0
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmnnoooooooonnmmmllkkjjcdddddcc0
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmnnoooooooonnmmmllkkjjcdddddcc0
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmnnoooooooonnmmmllkkjjcdddddcc0
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmnnoooooooonnmmmllkkjjcdddddcc0
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmnnoooooooonnmmmllkkjjcdddddcc0
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00000000000jjkkllmmmnnnnnnnnnnnnmmmllkkjjcdddddcc0
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmnnnnnnnnnnnnmmmllkkjjcdddddcc0
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00200000000jjkkllmmmmmmmmmmmmmmmmmmllkkjjcccccccc0
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRJJJJJJJJJc   00000000000jjkkllmmmmmmmmmmmmmmmmmmllkkjjcccccccc0
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00200000000jjkkllmmmmmmmmmmmmmmmmmmllkkjj000000000
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00000000000jjkkllllllllllllllllllllllkkjj000000000
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00200000000jjkkllllllllllllllllllllllkkjj000000000
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00200000000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjj000000000
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00000000000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjj000000000
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00200000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjj000000000
ggccccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccccccccc   00000000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjj000000000
ggccccccccccccccccJJJJJJJJJJJJJJJJcccccccccccccccc   002000000000000000abbbbbbbbbbbbbba0000000000000000
ggccccccccccccccccJJJJJJJJJJJJJJJJcccccccccccccccc   002000000000000000abbbbbbbbbbbbbba0000000000000000
ggccccccccccccccccJJJJJJJJJJJJJJJJcccccccccccccccc   000000000000000000abbbbbbbbbbbbbba0000000000000000
ggccccccccccccccccJJJJJJJJJJJJJJJJcccccccccccccccc   002000000000000000abbbbbbbbbbbbbba0000000000000000
ggccccccccccccccccJJJJJJJJJJJJJJJccccccccccccccccc   002000000000000000aaaaaaaaaaaaaaaa0000000000000000
ggcccccccccccccccccccccrrrrrcccccccccccccccccccccc   00200000000000000000000000000000000000000000000000
ggcccccccccccccccccccccrrrrrcccccccccccccccccccccc   00202202222220220202202000000220222222022022222202
ggcccccccccccccccccccccrrrrrcccccccccccccccccccccc   00000000000000000000000000000000000000000000000000
gggggggggggggggggggggggrrrrrgggggggggggggggggggggg   00000000000000000000000000000000000000000000000000
gggggggggggggggggggggggrrrrrgggggggggggggggggggggg   00000000000000000000000000000000000000000000000000
gggggggggggggggggggggggrrrrrgggggggggggggggggggggg   00000000000000000000000000000000000000000000000000
```
### Seed 3: plan and heights side by side
```
gggggggggggggggggggggggggggggggggggggggggggggggggg   00000000000000000000000000000000000000000000000000
gggggggggggggggggggggggggggggggggggggggggggggggggg   00000000000000000000000000000000000000000000000000
gggggggggggggggggggggggggggggggggggggggggggggggggg   00000000000000000000000000000000000000000000000000
ggcccccccccccccccccccccccccccccccccccccccccggggggg   00000000000000000000000000000000000000000000000000
ggcccccccccccccccccccccccccccccccccccccccccggggggg   00202202222022222202202022020220202202222220000000
ggcccccccccccccccccccccccccccccccccccccccccggggggg   00000000000000000000000000000000000000000020000000
ggcccccccccccccccccccccccccccccccccccccccccggggggg   00000000000000000000000000000000000000000020000000
ggcccccccccccccccccccccccccccccccccccccccccggggggg   00000000000000000000000000000000000000000020000000
ggcccccccccccccccccccccccccccccccccccccccccggggggg   00000000000000000000000000000000000000000000000000
ggcccccccccccccccccccccccccccccccccccccccccggggggg   00000000000000000000000000000000000000000020000000
ggcccCCccccccccccccccccccccccccccccccccccccggggggg   00000220000000000000000000000000000000000020000000
ggcccCcccccccccccccccccccccccccccccccccccccggggggg   00000220000000000000000000000000000000000000000000
ggcccccccccccccccccccccccccccccccccccccccccggggggg   00000000000000000000000000000000000000000020000000
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   00000000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjj020000000
ggcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   00000000000jjjjjjjjjjjjjjjjjjjjjjjjjjjjjj020000000
llcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   00000000000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjj020000000
llcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   00000000000jjkkkkkkkkkkkkkkkkkkkkkkkkkkjj020000000
llcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   00000000000jjkkllllllllllllllllllllllkkjj020000000
llcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   00000000000jjkkllllllllllllllllllllllkkjj000000000
llcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   00000000000jjkkllmmmmmmmmmmmmmmmmmmllkkjj020000000
llcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   00000000000jjkkllmmmmmmmmmmmmmmmmmmllkkjj020000000
llcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   00000000000jjkkllmmmnnnnnnnnnnnnmmmllkkjj000000000
llcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   00000000000jjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
llcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   00000000000jjkkllmmmnnoooooooonnmmmllkkjj020000000
llcccccccccRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   000ccccccccjjkkllmmmnnoooooooonnmmmllkkjj020000000
llcJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   000ccccccccjjkkllmmmnnoooooooonnmmmllkkjj020000000
llcJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   000ccdddddcjjkkllmmmnnoooooooonnmmmllkkjj000000000
llcJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   000ccdddddcjjkkllmmmnnoooooooonnmmmllkkjj020000000
llcJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   000ccdddddcjjkkllmmmnnoooooooonnmmmllkkjj020000000
llcJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   000ccdddddcjjkkllmmmnnoooooooonnmmmllkkjj020000000
llcJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   000ccdddddcjjkkllmmmnnnnnnnnnnnnmmmllkkjj020000000
llcJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   000ccdddddcjjkkllmmmnnnnnnnnnnnnmmmllkkjj000000000
llcJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   000ccdddddcjjkkllmmmmmmmmmmmmmmmmmmllkkjj020000000
llcJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   000ccdddddcjjkkllmmmmmmmmmmmmmmmmmmllkkjj020000000
llcJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   000ccdddddcjjkkllmmmmmmmommmmmmmmmmllkkjj020000000
llcJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   000ccdddddcjjkkllllllllllllllllllllllkkjj020000000
llcJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   000ccdddddcjjkkllllllllllllllllllllllkkjj000000000
ggcJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   000ccdddddcjjkkkkkkkkkkkkkkkkkkkkkkkkkkjj020000000
ggcJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   000ccdddddcjjkkkkkkkkkkkkkkkkkkkkkkkkkkjj020000000
ggcJJJJJJJJRRRRRRRRRRRRRRRRRRRRRRRRRRRRRcccggggggg   000ccccccccjjjjjjjjjjjjjjjjjjjjjjjjjjjjjj020000000
ggccccccccccccccccJJJJJJJJJJJJJJJJcccccccccggggggg   000ccccccccjjjjjjjjjjjjjjjjjjjjjjjjjjjjj0020000000
ggccccccccccccccccJJJJJJJJJJJJJJJJcccccccccggggggg   000000000000000000abbbbbbbbbbbbbba0000000020000000
ggccccccccccccccccJJJJJJJJJJJJJJJJcccccccccggggggg   000000000000000000abbbbbbbbbbbbbba0000000020000000
ggccccccccccccccccJJJJJJJJJJJJJJJJcccccccccggggggg   000000000000000000abbbbbbbbbbbbbba0000000000000000
ggccccccccccccccccJJJJJJJJJJJJJJJJcccccccccggggggg   000000000000000000aaaaaaaaaaaaaaaa0000000020000000
ggcccccccccccccccccccccrrrrrcccccccccccccccggggggg   000000000000000000aaaaaaaaaaaaaaaa0000000020000000
ggcccccccccccccccccccccrrrrrcccccccccccccccggggggg   00000000000000000000000000000000000000000000000000
ggcccccccccccccccccccccrrrrrcccccccccccccccggggggg   00222222022220222202222000000220222222022220000000
gggggggggggggggggggggggrrrrrgggggggggggggggggggggg   00000000000000000000000000000000000000000000000000
gggggggggggggggggggggggrrrrrgggggggggggggggggggggg   00000000000000000000000000000000000000000000000000
```
How much the plans of the seeds differ: 0.28 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 150×150×120, 178 nodi, 922 passi, finito in 1380 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=Honey, E=terreno (marcatore), h=honey, j=jungle, i=indigo, s=slate, w=white, d=dead, dark, p=purple, P=pavimento legno, a=alive, gray, v=olive, c=aia, r=strada, x=x, Q=aQua, g=pascolo, m=magenta, b=black, q=aqua, W=intonaco casa, V=pietra stalla, F=solaio legno, R=tegole rosse, J=tegole brune, K=camino mattoni, X=legno scuro, A=acqua pozzo, C=pietra pozzo, y=yellow, O=porta legno, o=assi porta, N=infissi legno, T=Teal (marcatore), k=gradini scala, U=fascia di prova, G=vetro finestra, #90=? (marcatore), #91=? (marcatore), #92=? (marcatore), #93=terreno di prova (marcatore), #94=porta di prova, #95=solaio di prova, #96=pavimento di prova, #97=? (marcatore).
Alla fine: W 94526, R 48845, V 11050, c 10281, P 5857, J 5594, F 4715, o 3510, g 3500, k 2720, G 2703, X 2583, N 2367, r 300, O 240, C 128, A 36, K 11.
  #3 map scala 1/5 1/5 1: ×1, 900 celle x0-29 y0-29 z0-119, passi 1
#4-41 all×30, one×3, prl×1: 950 celle x0-29 y0-29 z0, passi 2-92
   #47 map scala 5 5 1: ×1, 22500 celle x0-149 y0-149 z0-119, passi 93
#48-49 all×2: 57000 celle x35-119 y40-114 z0-20, passi 94-113
#50-51 all×2: 51300 celle x35-119 y40-114 z20-38, passi 114-131
   #52 all . w → w U passi=14: ×14, 39900 celle x35-119 y40-114 z38-52, passi 132-145, w→U 19950, .→w 19950
   #53 all . w → w W passi=12: ×12, 34200 celle x35-119 y40-114 z52-64, passi 146-157, w→W 17100, .→w 17100
#54-61 prl×2, all×6: 31900 celle x35-119 y40-114 z0-64, passi 158-255
#62-71 all×8, prl×2: 36975 celle x40-114 y45-109 z0-64, passi 256-355
   #72 all . h → h . passi=31: ×31, 266600 celle x40-114 y45-109 z1-32, passi 356-386, h→. 133300, .→h 133300
#73-74 all×2: 21000 celle x40-114 y45-109 z2-33, passi 387-417
   #75 all . h → h . (+1) passi=31: ×31, 279000 celle x40-114 y45-109 z33-64, passi 418-448, h→. 133300, .→h 133300, s→. 6200, .→s 6200
     r1 . h → h . ×133300; r2 . s → s . ×6200
#76-81 prl×2, all×4: 40325 celle x40-144 y45-114 z0-64, passi 449-491
   #82 all . a → a . passi=39: ×39, 54600 celle x120-139 y75-109 z1-40, passi 492-530, a→. 27300, .→a 27300
#83-85 prl×1, all×2: 45376 celle x55-139 y75-129 z0-40, passi 531-565
#86-136 prl×9, all×18: 27115 celle x7-147 y12-137 z0-34, passi 566-753
#147-148 all×1, prl×1: 34837 celle x34-145 y39-115 z6-51, passi 754-755
#149-171 prl×10, all×12: 36421 celle x34-145 y39-115 z6-51, passi 756-882
#172-173 prl×1, all×1: 32131 celle x34-144 y39-115 z6-64, passi 883-884
#174-178 all×4, one×1: 45955 celle x36-145 y41-130 z34-86, passi 885-920
Senza effetto (non hanno mai cambiato una cella):
#6 prl h/E → */h passi=1
#30 prl H → i: in quel momento nella griglia non c'erano celle "H"
#35 all cEEEEEEE → *ccc**** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#36 all cE/*c → *c/**: le celle cercate c'erano, ma mai disposte come nel pattern
#42 one ggggggg/ggggggg/ggggggg/ggggggg/ggggggg/ggggggg… → *******/*******/*******/***t***/*******/*******…: le celle cercate c'erano, ma mai disposte come nel pattern
#43 all gE → *f passi=1: in quel momento nella griglia non c'erano celle "E"
#44 all fE → *f: in quel momento nella griglia non c'erano celle "f", "E"
#45 convchain su f → f/l N=3 passi=6
#96 all . u → u X passi=18: in quel momento nella griglia non c'erano celle "u"
#97 prl u → L: in quel momento nella griglia non c'erano celle "u"
#98 all L. → *L passi=5: in quel momento nella griglia non c'erano celle "L"
#99 all S#93 → *S passi=20: in quel momento nella griglia non c'erano celle "S", ""
… e altri 30
Fix it and answer with the whole program.

## Risposta

<!--
Fattoria (farmhouse & farm):
- Casa colonica: pavimento h (due stanze divise dal tramezzo j con porta interna i), scala s lungo il muro, muri esterni w, porta d sul fronte.
- Portico: pavimento p davanti alla porta con pilastri P agli angoli, strada r dritta fino al bordo.
- Stalla/fienile: ala laterale con pavimento a e muri v, addossata a un fianco casuale della casa.
- Aia e dintorni: aia c con pozzo Q, recinto x, pascolo/frutteto g con alberi t, campi arati f/l.
- Variazione tra semi: profondita' della casa, lato della stalla, posizione del pozzo e degli alberi, trama dei campi.
- Per taglia: a Huge casa, portico, stalla, aia compatta e recinto; a Gargantuan grande aia con pozzo, ampio pascolo alberato e campi arati.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhjiswdpPavcrxQgtflm">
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

    <!-- Pulizia marcatore m, tramezzo interno j e porta interna i (3 celle al centro) -->
    <prl in="m" out="h"/>
    <all in="[Hj]h" out="*j" symmetry="(x)"/>
    <all in="Hj" out="*i" symmetry="(x)" steps="1"/>
    <prl in="H" out="i"/>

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
    <map scale="5 5 1" values="BEhjiswdpbavxQqucrgflWVPFRJKXLACyOoNTkUG#20#21#90#91#92">
      <union symbol="+" values="WV"/>
      <union symbol="=" values="PF"/>

      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="j" out="jjjjj/jjjjj/jjjjj/jjjjj/jjjjj"/>
      <rule in="i" out="iiiii/iiiii/iiiii/iiiii/iiiii"/>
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

      <!-- Tramezzo interno j: 1 piano (32 voxel), solaio F a z=32, aria al secondo piano, tetto R a z=64 -->
      <all in="B j" out="j W" steps="32"/>
      <all in="B j" out="j F" steps="1"/>
      <all in="B j" out="j B" steps="31"/>
      <prl in="j" out="R"/>

      <!-- Porta interna i: seme O a terra, muro W sopra fino a 32, solaio F, aria al secondo piano, tetto R -->
      <all in="B i" out="i O" steps="1"/>
      <all in="B i" out="i W" steps="31"/>
      <all in="B i" out="i F" steps="1"/>
      <all in="B i" out="i B" steps="31"/>
      <prl in="i" out="R"/>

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

      <!-- C. Scala piena: parti incluse, finestre, tetti, camino -->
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
