# model.sculpt · gemini-4-neon · 60 s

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

The program you wrote:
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
It does not pass: taglia Grande, seme 1: casa: pavimento coperto 9,6 · 11,2 caselle² per piano, un'abitazione ne vuole almeno 10 al piano terra e a un altro piano: dai alla casa più del lotto (un corpo più largo e più profondo), non un giardino più grande — a dwelling: the covered floor of each storey where the centre of a body stands (half a body off every wall), cut into rooms where a passage is narrower than 0.4 tiles (a door in a wall cuts), in tiles² (a tile is 16 × 16 voxels)
What the game made of it, in text:
### Seed 1 at large: grid 100×100×80, one character = 2×2 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E marker, W Intonaco della casa, J Muro interno, f Pavimento di legno, F Solaio di legno, R Tegole della casa, K Camino, M Strada sterrata, O Porta di legno, o Assi della porta, N Infisso di legno, k Gradini di legno, G Vetro della finestra
Plan (the letter on top of every column):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRKRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE
EEEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEEE
EEEEEEEEEEEEEEEEEEEEEEEMMMMMMMEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEMMMMMMMEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEMMMMMMMEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEMMMMMMMEEEEEEEEEEEEEEEEEEEE
```
Heights (the top of every column, from 0 to z: 36 steps of the height of the grid):
```
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
0000000sssssssssssssssssssssssssssssssssssssss0000
0000000sttttttttttttttttttttttttttttttttttttts0000
0000000sttttttttttttttttttttttttttttttttttttts0000
0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts0000
0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts0000
0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts0000
0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts0000
0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts0000
0000000sttuuvvwwwwwwwzwwwwwwwwwwwwwwwwwvvuutts0000
0000000sttuuvvwwwwwwzzwwwwwwwwwwwwwwwwwvvuutts0000
0000000sttuuvvwwwxxxxxxxxxxxxxxxxxxxwwwvvuutts0000
0000000sttuuvvwwwxxxxxxxxxxxxxxxxxxxwwwvvuutts0000
0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
0000000sttuuvvwwwxxxxxxxxxxxxxxxxxxxwwwvvuutts0000
0000000sttuuvvwwwxxxxxxxxxxxxxxxxxxxwwwvvuutts0000
0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts0000
0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts0000
0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts0000
0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts0000
0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts0000
0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts0000
0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts0000
0000000sttttttttttttttttttttttttttttttttttttts0000
0000000sttttttttttttttttttttttttttttttttttttts0000
0000000ssssssssssssssssssssssssssssssssssssss00000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
```
Front (looking from the front; the sky at the top):
```
....................KK............................
...................RRRRRRRRRRRRRR.................
.................RRRRRRRRRRRRRRRRRR...............
...............RRRRRRRRRRRRRRRRRRRRRR.............
.............RRRRRRRRRRRRRRRRRRRRRRRRRR...........
...........RRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.........
.........RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.......
.......RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWNGGNWWWNGGNWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNGGGWWWNGGGWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNGGGWWWNGGGWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNGGGWWWNGGGWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNGGGWWWNGGGWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNGGGWWWNGGGWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNNNNWWWNNNNWWWNNNNNWWWNNNNWWWNNNNWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWNNNNNNNWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWWW.....
.......WWWWWWNGGNWWWWWWoooooooWWWWWWGGGNWWWWW.....
.......WWWWWWNGGGWWWWWWoooooooWWWWWWGGGNWWWWW.....
.......WWWWWWNGGGWWWWWWoooooooWWWWWWGGGNWWWWW.....
.......WWWWWWNGGGWWWWWWoooooooWWWWWWGGGNWWWWW.....
.......WWWWWWNGGGWWWWWWoooooooWWWWWWGGGNWWWWW.....
.......WWWWWWNGGGWWWWWWoooooooWWWWWWGGGNWWWWW.....
.......WWWWWWNNNNWWWWWWoooooooWWWWWWNNNNWWWWW.....
.......WWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWNoooooooNWWWWWWWWWWWWWW.....
EEEEEEEEEEEEEEEEEEEEEEEMMMMMMMEEEEEEEEEEEEEEEEEEEE
```
Right side (looking from the right):
```
...............KK.................................
...............KK..RRRRRRRRRRRRRR.................
...............KKRRRRRRRRRRRRRRRRRR...............
...............RRRRRRRRRRRRRRRRRRRRRR.............
.............RRRRRRRRRRRRRRRRRRRRRRRRRR...........
...........RRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.........
.........RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.......
.......RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWNGGNWWWNGGNWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNGGGWWWNGGGWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNGGGWWWNGGGWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNGGGWWWNGGGWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNGGGWWWNGGGWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNGGGWWWNGGGWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNNNNWWWNNNNWWWNNNNNWWWNNNNWWWNNNNWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWNGGNWWWNGGNWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNGGGWWWNGGGWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNGGGWWWNGGGWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNGGGWWWNGGGWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNGGGWWWNGGGWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNGGGWWWNGGGWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWNNNNWWWNNNNWWWNNNNNWWWNNNNWWWNNNNWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
.......WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW.....
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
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
........WWNGGGWWWNGGGWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWW..WWWWW..WWWWW...WWWW...WWWW...WWW.....
.......WWWW..WWWWW..WWWWW...WWWW...WWWW...WWW.....
.......NWW.................................WW.....
.......G....................................G.....
.......G....................................G.....
.......GWW.................................WG.....
.......WWW................................WWW.....
.......WWW................................WWW.....
.......WWW................................WWW.....
.......NWW.................................WW.....
.......G....................................G.....
.......G....................................G.....
.......GWW.................................WG.....
.......WWW................................WWW.....
.......WWW................................WWW.....
.......WWW................................WWW.....
.......NWW.................................WW.....
.......G..JJJJJJJJJJJJJJJJJJJJJJNoooooooNJJ.G.....
.......G..JJJJJJJJJJJJJJJJJJJJJJNoooooooNJJ.G.....
.......G..JJJJJJJJJJJJJJJJJJJJJJNoooooooNJ..G.....
.......NWW............kkkkkk..............WWW.....
.......WWW............kkkkkk..............WWW.....
.......WWW............kkkkkk..............WWW.....
.......WWW............kkkkkk..............WWW.....
.......G...............kkkkk................G.....
.......G....................................G.....
.......G....................................G.....
.......NWW................................WWW.....
.......WWW................................WWW.....
.......WWW................................WWW.....
.......WWW................................WWW.....
.......G....................................G.....
.......G....................................G.....
.......G....................................G.....
.......NWWWWW....WWWWWWoooooooWWWWWW...WWWWWW.....
.......WWWWWWW..WWWWWWWoooooooWWWWWW...WWWWWW.....
.......WWWWWWWGGWWWWWWWoooooooWWWWWWGGGWWWWWW.....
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
........WWNGGGWWWNGGGWWWNGGGNWWWGGGNWWWGGGNWW.....
.......WWWW..WWWWW..WWWWW...WWWW...WWWW...WWW.....
.......WWWW..WWWWW..WWWWW...WWWW...WWWW...WWW.....
.......NWW.................................WW.....
.......G....................................G.....
.......G....................................G.....
.......GWW.................................WG.....
.......WWW................................WWW.....
.......WWW................................WWW.....
.......WWW................................WWW.....
.......NWW.................................WW.....
.......G....................................G.....
.......G....................................G.....
.......GWW.................................WG.....
.......WWW................................WWW.....
.......WWW................................WWW.....
.......WWW................................WWW.....
.......NWW.................................WW.....
.......G....................................G.....
.......G....................................G.....
.......G....................................G.....
.......NWW................................WWW.....
.......WWW................................WWW.....
.......WWW................................WWW.....
.......WWW................................WWW.....
.......G....................................G.....
.......G....................................G.....
.......G....................................G.....
.......NWW................................WWW.....
.......WWW................................WWW.....
.......WWW................................WWW.....
.......WWW................................WWW.....
.......G....................................G.....
.......G....................................G.....
.......G....................................G.....
.......NWW....WWW....WWW....WWWW...WWWW...WWW.....
.......WWWW..WWWWW..WWWWW...WWWW...WWWW...WWW.....
.......WWWWGGWWWWWGGWWWWWGGGWWWWGGGWWWWGGGWWW.....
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
.....................K............................
..................................................
..................RRRRRRRRRRRRRRRRR...............
..................RRRRRRRRRRRRRRRRR...............
..................RRRRRRRRRRRRRRRRR...............
..................RRRRRRRRRRRRRRRRR...............
..................RRRRRRRRRRRRRRRRR...............
..................RRRRRRRRRRRRRRRRR...............
..................RRRRRRRRRRRRRRRRR...............
..................RRRRRRRRRRRRRRRRR...............
..................RRRRRRRRRRRRRRRRR...............
..................RRRRRRRRRRRRRRRRR...............
..................RRRRRRRRRRRRRRRRR...............
..................RRRRRRRRRRRRRRRRR...............
..................RRRRRRRRRRRRRRRRR...............
..................RRRRRRRRRRRRRRRRR...............
..................RRRRRRRRRRRRRRRRR...............
..................RRRRRRRRRRRRRRRRR...............
..................RRRRRRRRRRRRRRRR................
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
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEEE   0000000sssssssssssssssssssssssssssssssssssssss0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttttttttttttttttttttttttttttttttttttts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttttttttttttttttttttttttttttttttttttts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxxxxxxxxxxxxxxxxxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxxxxxxxxxxxxxxxxxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxyyyyyyyyyyyyyyyxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxxxxxxxxxxxxxxxxxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwxxxxxxxxxxxxxxxxxxxwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttttttttttttttttttttttttttttttttttttts0000
EEEEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEEE   0000000sttttttttttttttttttttxtttttttttttttttts0000
EEEEEEEERRRRRRRRRRRRRRRRRRRMKRRRRRRRRRRRRRRRREEEEE   0000000ssssssssssssssssssssxxssssssssssssssss00000
EEEEEEEEEEEEEEEEEEEEEEEMMMMMMMEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEMMMMMMMEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEMMMMMMMEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEMMMMMMMEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
### Seed 3: plan and heights side by side
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000ssssssssssssssssssssssssssssssssssssssssssss00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000stttttttttttttttttttttttttttttttttttttttttts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000stttttttttttttttttttttttttttttttttttttttttts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxxxxxxxxxxxxxxxxxxxxxxxwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxxxxxxxxxxxxxxxxxxxxxxxwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxyyyyyyyyyyyyyyyyyyyyxxwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxyyyyyyyyyyyyyyyyyyyyxxwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxyyyyyyyyyyyyyyyyyyyyxxwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxyyyyyyyyyyyyyyyyyyyyxxwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxyyyyyyyyyyyyyyyyyyyyxxwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxyyyyyyyyyyyyyyyyyyyyxxwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxyyyyyyyyyyyyyyyyyyyyxxwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxyyyyyyyyyyyyyyyyyyyyxzwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRKRRRRRRRRRREE   0000sttuuvvwwwxxyyyyyyyyyyyyyyyyyyyyzzwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxyyyyyyyyyyyyyyyyyyyyxxwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxyyyyyyyyyyyyyyyyyyyyxxwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxyyyyyyyyyyyyyyyyyyyyxxwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxyyyyyyyyyyyyyyyyyyyyxxwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxyyyyyyyyyyyyyyyyyyyyxxwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxyyyyyyyyyyyyyyyyyyyyxxwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxxxxxxxxxxxxxxxxxxxxxxxwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwxxxxxxxxxxxxxxxxxxxxxxxxwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000sttuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuutts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000stttttttttttttttttttttttttttttttttttttttttts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREE   0000stttttttttttttttttttttttttttttttttttttttttts00
EEEEERRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRREEE   00000sssssssssssssssssssssssssssssssssssssssssss00
EEEEEEEEEEEEEEEEEEEEEEEMMMMMMMEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEMMMMMMMEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEMMMMMMMEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEMMMMMMMEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
How much the plans of the seeds differ: 0.13 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 100×100×80, 160 nodi, 660 passi, finito in 764 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=Honey, E=Emerald (marcatore), h=honey, w=white, j=jungle, i=indigo, s=slate, d=dead, dark, r=red, m=magenta, W=Intonaco della casa, J=Muro interno, f=Pavimento di legno, F=Solaio di legno, R=Tegole della casa, K=Camino, O=Porta di legno, o=Assi della porta, N=Infisso di legno, T=Teal (marcatore), k=Gradini di legno, U=blUe (marcatore), G=Vetro della finestra, #90=#000000 (marcatore), #91=#000000 (marcatore), #92=#000000 (marcatore), #93=terreno di prova (marcatore), #94=porta di prova, #95=solaio di prova, #96=pavimento di prova, #97=? (marcatore).
Alla fine: W 71881, R 39425, J 7775, o 4260, E 4225, F 4065, f 3900, G 2748, k 2720, N 2407, O 240, M 150, K 30.
  #3 map scala 1/5 1/5 1: ×1, 400 celle x0-19 y0-19 z0-79, passi 1
#4-23 all×14, prl×2, one×2: 269 celle x3-17 y3-19 z0, passi 2-49
   #38 map scala 5 5 1: ×1, 10000 celle x0-99 y0-99 z0-79, passi 50
   #39 all . w → w W passi=6: ×6, 15900 celle x15-89 y15-89 z0-6, passi 51-56, w→W 7950, .→w 7950
   #40 all . w → w U passi=14: ×14, 37100 celle x15-89 y15-89 z6-20, passi 57-70, w→U 18550, .→w 18550
   #41 all . w → w W passi=12: ×12, 31800 celle x15-89 y15-89 z20-32, passi 71-82, w→W 15900, .→w 15900
   #42 all . w → w W passi=6: ×6, 15900 celle x15-89 y15-89 z32-38, passi 83-88, w→W 7950, .→w 7950
   #43 all . w → w U passi=14: ×14, 37100 celle x15-89 y15-89 z38-52, passi 89-102, w→U 18550, .→w 18550
   #44 all . w → w W passi=12: ×12, 31800 celle x15-89 y15-89 z52-64, passi 103-114, w→W 15900, .→w 15900
#45-52 prl×2, all×6: 27000 celle x15-89 y15-89 z0-64, passi 115-212
#53-54 all×2: 16000 celle x20-84 y50-54 z32-64, passi 213-244
#55-62 prl×2, all×6: 18125 celle x20-84 y20-84 z0-64, passi 245-312
   #63 all . h → h . passi=31: ×31, 229400 celle x20-84 y20-84 z1-32, passi 313-343, h→. 114700, .→h 114700
#64-65 all×2: 19800 celle x20-84 y20-84 z2-33, passi 344-374
   #66 all . h → h . (+1) passi=31: ×31, 241800 celle x20-84 y20-84 z33-64, passi 375-405, h→. 114700, .→h 114700, s→. 6200, .→s 6200
     r1 . h → h . ×114700; r2 . s → s . ×6200
#67-117 prl×5, all×13: 26450 celle x20-84 y20-89 z0-64, passi 406-536
   #128 all .U → #90*: ×1, 15008 celle x14-90 y14-90 z6-51, passi 537, .→#90 15008
#129-144 prl×9, all×4: 23644 celle x14-90 y14-90 z6-51, passi 538-631
#145-152 prl×2, all×4: 26529 celle x14-90 y14-90 z6-51, passi 632-637
#153-154 prl×1, all×1: 23216 celle x14-90 y14-90 z6-64, passi 638-639
#155-160 all×3, one×1: 33530 celle x16-88 y16-88 z65-79, passi 640-658
Senza effetto (non hanno mai cambiato una cella):
#6 prl Eh → h* passi=1
#7 prl hE → *h passi=1
#24 one EEEEEEw/EEEEEEw/EEEEEEw → *******/*****a*/******* passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#25 all Ea → a* passi=3: in quel momento nella griglia non c'erano celle "a"
#26 all E/a → a/* passi=3: in quel momento nella griglia non c'erano celle "a"
#27 all a/E → */a passi=3: in quel momento nella griglia non c'erano celle "a"
#28 all aE → *v: in quel momento nella griglia non c'erano celle "a"
#29 all vE/*v → *v/**: in quel momento nella griglia non c'erano celle "v"
#30 all [wv]EEEE → *cc** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#31 all cE/*c → *c/**: in quel momento nella griglia non c'erano celle "c"
#32 convchain su c → c/g N=3 passi=6
#33 all [cg]EE → *x* passi=1: in quel momento nella griglia non c'erano celle "cg"
… e altri 52
Fix it and answer with the whole program.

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
Cosa cambia tra i semi: larghezza e profondità della casa, posizione della scala s e della porta interna i, lato del fienile a, trama dell'orto g, posizione del pozzo Q, del camino e degli alberi t.
Cosa entra alle taglie: a Large la casa colonica a due piani con due stanze, scala, camino e strada; a Huge si aggiungono fienile laterale, aia, orto, staccionata, pozzo e alberi.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwjisdravcgxQtm">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Corpo principale della casa colonica: 15-16 x 14-15 celle interne (75-80 x 70-75 voxel) -->
    <all in="E[Hh]" out="h*" symmetry="()" steps="7"/>
    <all in="[Hh]E" out="*h" symmetry="()" steps="7"/>
    <prl in="Eh" out="h*" p="0.5" steps="1" symmetry="()"/>
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="7"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="6"/>
    <one in="E/h" out="m/*" symmetry="()" steps="1"/>
    <prl in="m" out="E" p="0.5" steps="1"/>
    <all in="Em/hh" out="mm/**" symmetry="(x)"/>
    <prl in="m" out="h"/>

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
      <one in="BBB/BBB/BBB RRR/RRR/RRR" out="***/***/*K* ***/***/***" steps="1" symmetry="()"/>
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
