# model.sculpt · gemini-4-neon · 43 s

## Richiesta

Sculpt: forte
What it looks like: forte: a building one enters, with the door at the front
Class: structure · box 100 × 100 × 80 voxels · at least 40 tall
Body: a tile is 16 voxels, a step 3, a person 24 tall; the area is 6.25 × 6.25 tiles.
Parts that never shrink, at every size: a door at least 11 × 30, a room at least 28 a side under a ceiling at least 30 up, a lean-to at least 30 clear and 20 deep (1.75 tiles a room). Build what fits at their measure: if the whole building does not fit, build less of it, not a smaller one (a small fort is one tower with a wide base, a small farm a house with a lean-to and the hay behind).
The same program also serves the size huge (box 150 × 150 × 120, 9.375 × 9.375 tiles, a tile is 16 voxels, a step 3, a person 24 tall): there it must contain more, another kind of part or a quarter more parts (an annex, a fence, fields, a wall, towers), not the same building bigger. It runs with 4 seeds: each one is another building of the same kind.
It is a fortification: merlons (part-battlements) and arrow slits (part-slits) belong to it.

Parts of the seed the program includes with <import file="…"/> (each says what it reads and writes; never use S nor #90-#97):
- <import file="part-battlements"/>: Battlements (part-battlements): a part included with <import file="part-battlements"/> after your walls have risen. On the edge of every flat top of your walls (the union "+": <union symbol="+" values="…"/> in your program wins over this one) it puts merlons of 5 and gaps of 3, 6 high and one thick, regular from every corner (a corner is always a merlon; where two runs meet in the middle of a side the odd cells go to the merlons). Its letters: M the merlons (give M your colour), #90 and #91 its own markers.
- <import file="part-cellar"/>: The cellar (part-cellar): a part one lives in under the ground, included with <import file="part-cellar"/> after your floors have risen and before part-stair, when the request asks for a cellar: the box then has that many voxels under the soil. You mark with D the first layer under the soil, under the floor of the rooms the cellar goes under, before anything else is written there: <all in="h B" out="* D"/> under a plan letter h on the soil, before it rises. D must hold 44 × 14 at least (44 along x) and room beside the stair, and stay 10 voxels back from your front wall: the floor opens over the upper treads (20 × 10 for a cellar of one tile), and one walks between them and the door. It digs the cellar down to the bottom of the box: D is its floor, V its walls, two thick along its edge; from a landing of 5, its stair climbs along its front wall (the side of large y) toward large x by treads of 5 and risers of 3 until your floor, with 5 of floor past its top (a deeper cellar needs a longer room: a tread more for every 3 voxels). Without room under the soil it does nothing. Its letters: D (yours, then the floor of the cellar), V the walls, k the steps (give D, V and k your colours), #90-#93 its own markers; the union "=" is the letters of your floors and slabs (<union symbol="=" values="…"/> in your program wins over this one).
- <import file="part-door"/>: The door (part-door): a part one lives in, included with <import file="part-door"/> after your walls have risen. You write the seed of the door with O: at least 11 wide, at the foot of a wall and through its whole thickness, on the layer of the floor, with wall above it. The door rises 30 through the wall (as tall as a person), gets its lintel and its jambs (N) and its dark planks (o). Its letters: O the door and o the planks (yours: give them your colours), N the frame; the union "+" is the letters of your walls (<union symbol="+" values="…"/> in your program wins over this one). The actions that open and close it are yours (<action name="open"> on O and o).
- <import file="part-slits"/>: Arrow slits (part-slits): a part included with <import file="part-slits"/> after part-battlements. Under the middle of every merlon of 5 (M) it opens a slit through the wall (the union "%": the letters of the walls that get slits, <union symbol="%" values="…"/> in your program wins over this one): one wide, 6 high, two cells under the top; regular because the merlons are. Its letter: U the slit (give U your colour); #91, #92 and #94 its own markers.
- <import file="part-stair"/>: The stair (part-stair): a part one lives in, included with <import file="part-stair"/> after your walls, floors and slabs have risen. You mark the strip of the stair with T, with a rule of yours written with symmetry="()": at least 16 long (x) and 10 wide (y), in the air just above a floor (a storey is 32: the stair is twice as high as it is long). The stair takes the first 16 cells from the small-x end of the strip and gives the rest back to the air, climbs toward large x two voxels up for one forward (a body climbs it at every size), opens the slab above those 16 cells (through a slab of any thickness) and is solid under the steps. A body climbs it only in line: leave at least 10 voxels of free floor before the small-x end (it walks onto the first step from there, not from the side) and floor past the 16th cell, where the stair comes out onto the floor above. Its letters: T the strip (yours), k the steps (give k the colour you want), #90, #91 and #92 its own markers; the union "=" is the letters of your floors and slabs (<union symbol="=" values="…"/> in your program wins over this one). The door is yours.
- <import file="part-window"/>: Rows of windows (part-window), included after the walls have risen, outside <pieces> and before part-slits: mark with U a band of your walls through their whole thickness, as tall as a window with its sill and lintel (8 to 16), with your wall above and under it. On every straight stretch of a face with air in front and past its ends (a corner, a door) it centres a window 8 wide (9 on an odd stretch), then outward piers of 6 and windows of 8 while 3 of wall stay at the end (on a stretch that runs to the edge of the box, from its free end; none on the faces of an inner corner, a room): the frame N, the sill jutting out by one, the glass G, the wall open behind it. What is left of the band stays U: turn it back to your wall after (<prl in="U" out="W"/>). Give N and G your colours.

The program you wrote:
<!--
  Forte:
  - Mastio (h pavimento, w mura, s zona scala, d porta del mastio): al centro, 2 piani coperti con terrazza merlata e scala interna lungo la parete posteriore.
  - Cortile (c cortile, n lastricato, Q pozzo): circonda il mastio; si espande dove il terreno prosegue (a Huge e Gargantuan).
  - Caserma (a pavimento, v mura): annesso lungo l'interno della cinta quando il cortile è ampio (Huge+).
  - Cinta muraria (W mura, t torri d'angolo, G corpo di guardia, r strada): racchiude il cortile, con torri sugli spigoli esterni e corpo di guardia sul fronte collegato al bordo.
  Variazione tra i semi: profondità del mastio, lato della caserma, posizione del pozzo.
  Scala: a Large il mastio con cortile compatto, cinta, torri e corpo di guardia; a Huge cortile ampio con pozzo e caserma; a Gargantuan cortile ancora più esteso.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwsdmcnQavWtGr">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Mastio attorno a H: 3 dietro, 2 davanti (+1 a caso), 3 per lato -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="3"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="2"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="3"/>
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Zona scala nel mastio: lungo il muro posteriore, 2 celle di pianerottolo a sinistra, 4 celle di scala, 1 cella d'uscita -->
    <one in="wwwwwwwww/whhhhhhhw/whhhhhhhw" out="*********/***ssss**/***ssss**" symmetry="()" steps="1"/>

    <!-- Cortile attorno al mastio: 2 celle di base, poi si espande dove c'è terreno libero (Huge e Gargantuan) -->
    <all in="wE" out="*c" steps="1"/><all in="cE/*c" out="*c/**"/>
    <all in="cE" out="*c" steps="1"/><all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*ccc***" steps="1"/><all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*cc****" steps="1"/><all in="cE/*c" out="*c/**"/>

    <!-- Cinta muraria attorno al cortile -->
    <all in="cE" out="*W" steps="1"/><all in="WE/*W" out="*W/**"/>

    <!-- Torri d'angolo 3x3 sugli spigoli esterni della cinta -->
    <all in="EE/EW" out="**/*t"/>
    <all steps="1"><rule in="t[EW]" out="*t"/><rule in="t*/*[EW]" out="**/*t"/></all>

    <!-- Via d'uscita dal centro verso il fronte: porta del mastio d, lastricato n, corpo di guardia G, strada r -->
    <all in="H/h" out="*/m" symmetry="()" steps="1"/>
    <all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="[dn]/c" out="*/n" symmetry="()"/>
    <all in="[nG]/W" out="*/G" symmetry="()"/>
    <all in="[Gr]/E" out="*/r" symmetry="()"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <all in="nc" out="*n" symmetry="(x)" steps="1"/>
    <all in="GW" out="*G" symmetry="(x)" steps="1"/>
    <all in="rE" out="*r" symmetry="(x)" steps="1"/>
    <prl><rule in="m" out="h"/><rule in="H" out="h"/></prl>

    <!-- Caserma lungo l'interno della cinta (solo se il cortile è abbastanza ampio) -->
    <one in="Wccccc/Wccccc/Wccccc/Wccccc/Wccccc" out="*vvaaa/*vvaaa/*vvaaa/*vvaaa/*vvaaa" symmetry="(x)" steps="1"/>
    <prl in="v" out="a"/>
    <all in="ac" out="*v" steps="1"/>
    <all in="vc/*v" out="*v/**"/>

    <!-- Pozzo nel cortile (solo dove c'è uno spazio 5x5 libero) -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- Livello B e C: scala reale (ogni cella del piano diventa 5x5 voxel) -->
    <map scale="5 5 1" values="BEhwsdcnQavytPzfFKWVgRqOoNTkUGM#20#21#90#91#92#94">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="n" out="nnnnn/nnnnn/nnnnn/nnnnn/nnnnn"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="Q" out="QQQQQ/QqqqQ/QqqqQ/QqqqQ/QQQQQ"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="W" out="yyyyy/yyyyy/yyyyy/yyyyy/yyyyy"/>
      <rule in="t" out="zzzzz/zzzzz/zzzzz/zzzzz/zzzzz"/>
      <rule in="G" out="PPPPP/PPPPP/PPPPP/PPPPP/PPPPP"/>

      <union symbol="+" values="KWgtV"/>
      <union symbol="=" values="fF"/>
      <union symbol="%" values="KWgt"/>

      <!-- Altezze: mura del mastio (65 voxel, due fasce finestre) -->
      <all in="B w" out="w K" steps="6"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w K" steps="18"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w K" steps="12"/>
      <prl in="w" out="K"/>

      <!-- Porta del mastio (seme O a z=0, poi muro K sopra) -->
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d K" steps="63"/>
      <prl in="d" out="K"/>

      <!-- Pavimenti, scala e solai del mastio (2 piani coperti + terrazza) -->
      <all steps="1"><rule in="B h" out="h f"/><rule in="B s" out="s f"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all in="B h" out="h B" steps="31"/>
      <all in="B s" out="s B" steps="30"/>
      <all steps="1"><rule in="B h" out="h F"/><rule in="B s" out="s F"/></all>
      <all steps="31"><rule in="B h" out="h B"/><rule in="B s" out="s B"/></all>
      <prl><rule in="h" out="F"/><rule in="s" out="F"/></prl>

      <!-- Cinta muraria (28 voxel) -->
      <all in="B y" out="y W" steps="27"/>
      <prl in="y" out="W"/>

      <!-- Torri d'angolo (52 voxel) -->
      <all in="B z" out="z t" steps="51"/>
      <prl in="z" out="t"/>

      <!-- Corpo di guardia (44 voxel, seme porta O a z=0) -->
      <all in="B P" out="P O" steps="1"/>
      <all in="B P" out="P g" steps="42"/>
      <prl in="P" out="g"/>

      <!-- Caserma (33 voxel con tetto) -->
      <all in="B a" out="a f" steps="1"/>
      <all in="B a" out="a B" steps="31"/>
      <prl in="a" out="R"/>
      <all in="B v" out="v V" steps="32"/>
      <prl in="v" out="R"/>

      <!-- Pozzo (8 voxel) -->
      <all in="B Q" out="Q W" steps="7"/>
      <prl in="Q" out="W"/>

      <!-- Parti incluse: porte, scala, finestre, merli e feritoie -->
      <import file="part-door"/>
      <import file="part-stair"/>
      <import file="part-window"/>
      <prl in="U" out="K"/>
      <import file="part-battlements"/>
      <import file="part-slits"/>
    </map>
  </map>

  <color symbol="B" value="000000" hidden="True"/>
  <color symbol="E" value="6E8B4B" name="terreno" hidden="True"/>
  <color symbol="H" value="C2B280" name="centro"/>
  <color symbol="f" value="B89F7D" name="pavimento del mastio" area="keep"/>
  <color symbol="F" value="A68D6A" name="solaio del mastio" area="keep"/>
  <color symbol="K" value="8B867E" name="mura del mastio" area="keep"/>
  <color symbol="W" value="6D6A64" name="cinta muraria" area="wall"/>
  <color symbol="t" value="5C5954" name="torre" area="tower"/>
  <color symbol="g" value="524E49" name="corpo di guardia" area="gatehouse"/>
  <color symbol="V" value="968E80" name="mura della caserma" area="barracks"/>
  <color symbol="R" value="A34E3C" name="tetto della caserma" area="barracks"/>
  <color symbol="c" value="8B9A5B" name="cortile" area="courtyard"/>
  <color symbol="n" value="A69E8E" name="lastricato" area="courtyard"/>
  <color symbol="r" value="B5A78C" name="strada" area="road"/>
  <color symbol="q" value="4B7FA3" name="acqua del pozzo" area="courtyard"/>
  <color symbol="O" value="6E472B" name="porta"/>
  <color symbol="o" value="4E311D" name="assi della porta"/>
  <color symbol="N" value="4A4640" name="stipite"/>
  <color symbol="k" value="9C7A54" name="gradini"/>
  <color symbol="T" value="9C7A54" name="scala"/>
  <color symbol="G" value="9EC5D6" name="vetro"/>
  <color symbol="M" value="7A766F" name="merli"/>
  <color symbol="U" value="2B2926" name="feritoia"/>
  <color symbol="#20" value="000000" hidden="True"/>
  <color symbol="#21" value="000000" hidden="True"/>
  <color symbol="#90" value="000000" hidden="True"/>
  <color symbol="#91" value="000000" hidden="True"/>
  <color symbol="#92" value="000000" hidden="True"/>
  <color symbol="#94" value="000000" hidden="True"/>

  <action name="open" label="Apri la porta">
    <all><rule in="O" out="#20"/><rule in="o" out="#21"/></all>
  </action>
  <action name="close" label="Chiudi la porta">
    <all><rule in="#20" out="O"/><rule in="#21" out="o"/></all>
  </action>
</sequence>
It does not pass: taglia Grande, seme 1: stanza: la più grande in cui si sta in piedi ha il lato di 24 voxel (1,50 caselle), una stanza ne vuole almeno 28 (1,75) a ogni taglia: se l'area è piccola fai meno parti, non più piccole — the largest square of covered floor where a body stands (the body counted), under a ceiling at least a storey up
What the game made of it, in text:
### Seed 1 at large: grid 100×100×80, one character = 2×2 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E terreno, c cortile, n lastricato, W cinta muraria, t torre, G vetro, r strada, f pavimento del mastio, F solaio del mastio, K mura del mastio, g corpo di guardia, O porta, o assi della porta, N stipite, k gradini, U feritoia, M merli
Plan (the letter on top of every column):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEMtMttMMMEEEEEEEEEEEEEEEEEEEEEEEEEEEMtMttMMMEE
EEEEEMtttttttEEEEEEEEEEEEEEEEEEEEEEEEEEEtttttttMEE
EEEEEttttttttEEEEEEEEEEEEEEEEEEEEEEEEEEEtttttttEEE
EEEEEtttttttMWWWWWWWWWWWWWWWWWWWWWWWWWWWMtttttttEE
EEEEEMttttttMWWWWWWWWWWWWWWWWWWWWWWWWWWWMttttttMEE
EEEEEtttttcccccccccccccccccccccccccccccccccttttEEE
EEEEEMttttcccccccccccccccccccccccccccccccccttttMEE
EEEEEMMMtMcccccccccccccccccccccccccccccccccWtMMEEE
EEEEEEEEWWcccccccccccccccccccccccccccccccccWWEEEEE
EEEEEEEEWWcccccccccccccccccccccccccccccccccWWEEEEE
EEEEEEEEWWcccccMMKKMMKKMMKKMMKKMMKKMMMcccccWWEEEEE
EEEEEEEEWWcccccMKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE
EEEEEEEEWWcccccKKKKKKKKKKKKKKKKKKKKKKNcccccWWEEEEE
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKccccccWWEEEEE
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKNcccccWWEEEEE
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKccccccWWEEEEE
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKNcccccWWEEEEE
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE
EEEEEEEEWWcccccMKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE
EEEEEEEEWWcccccMKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE
EEEEEEEEWWcccccMMNKMMcKMMnKMMnKMMNKMMccccccWWEEEEE
EEEEEEEEWWcccccccccccccnnnnnnncccccccccccccWWEEEEE
EEEEEEEEWWcccccccccccccnnnnnnncccccccccccccWWEEEEE
EEEEEMMttMcccccccccccccnnnnnnncccccccccccccttMMMEE
EEEEEMttttcccccccccccccnnnnnnncccccccccccccttttEEE
EEEEEtttttcccccccccccccnnnnnnncccccccccccctttttMEE
EEEEEtttttttMWWWWWWWWWNgggggggNWWWWWWWWWtttttttEEE
EEEEEMttttttMWWWWWWWWWNggggggMNWWWWWWWWWttttttttEE
EEEEEttttttttEEEEEEEEEErrrrrrrEEEEEEEEEEMttttttMEE
EEEEEMttttttEEEEEEEEEEErrrrrrrEEEEEEEEEEMttttttMEE
EEEEEMMEtMEMEEEEEEEEEEErrrrrrrEEEEEEEEEEMEMEtMMEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE
```
Heights (the top of every column, from 0 to z: 36 steps of the height of the grid):
```
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000ppppnppp000000000000000000000000000ppppnppp00
00000pnnnnnnn000000000000000000000000000nnnnnnnp00
00000pnnnnnnpcccccccccccccccccccccccccccpnnnnnnp00
00000nnnnnnnpcccccccccccccccccccccccccccpnnnnnnn00
00000pnnnnnppcccccccccccccccccccccccccccppnnnnnp00
00000pnnnn00000000000000000000000000000000nnnnnp00
00000pnnnp00000000000000000000000000000000pnnnnp00
00000pppnp00000000000000000000000000000000ppnppp00
0000000ccc00000000000000000000000000000000ccc00000
0000000ccc0000000hhhh000hhhhh00hhhhh000000ccc00000
0000000ccc00000vvvsvvvsvvvsvvvsvvvsvvv0000ccc00000
0000000ccc00000vsssssssssssssssssssssv0000ccc00000
0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
0000000ccc0000hsssssssssssssssssssssss0000ccc00000
0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
0000000ccc00000vsssssssssssssssssssssv0000ccc00000
0000000ccc00000sssssssssssssssssssssss0000ccc00000
0000000ccc00000vsssssssssssssssssssssv0000ccc00000
0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
0000000ccc0000hsssssssssssssssssssssss0000ccc00000
0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
0000000ccc00000vsssssssssssssssssssssv0000ccc00000
0000000ccc00000sssssssssssssssssssssss0000ccc00000
0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
0000000ccc0000hsssssssssssssssssssssss0000ccc00000
0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
0000000ccc00000vsssssssssssssssssssssv0000ccc00000
0000000ccc00000vvvsvvvsvvvsvvvsvvvsvvv0000ccc00000
0000000ccc00000000000000000000000000000000ccc00000
0000000ccc00000000000000000000000000000000ccc00000
00000pppnp00000000000000000000000000000000ppnppp00
00000pnnnp00000000000000000000000000000000pnnnnp00
00000pnnnnnppcccccccccmmmmjmmmccccccccccppnnnnnp00
00000nnnnnnnpcccccccccmjjjjjjmccccccccccpnnnnnnp00
00000pnnnnnnpcccccccccmmmjmmmmccccccccccnnnnnnnn00
00000pnnnnnnn000000000000000000000000000pnnnnnnp00
00000pnnnnnnp000000000000000000000000000pnnnnnnp00
00000pppnpppp000000000000000000000000000ppppnppp00
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
```
Front (looking from the front; the sky at the top):
```
...............MM..MM..MM..MM..MM..MM.............
...............MMM.MMM.MMM.MMM.MMM.MMM............
...............MMM.MMM.MMM.MMM.MMM.MMM............
...............KKKKKKKKKKKKKKKKKKKKKKK............
...............KKKKKKKKKKKKKKKKKKKKKKK............
...............KUKKKUKKKUKKKUKKKUKKKUK............
...............KUKKKUKKKUKKKUKKKUKKKUK............
.....MMMMMMMM..KKKKKKKKKKKKKKKKKKKKKKK..MMMM.MMM..
.....MMMMMMMM..KKKKKKKKKKKKKKKKKKKKKKK..MMMM.MMM..
.....MMMMMMMM..KKKKKKKKKKKKKKKKKKKKKKK..MMMM.MMM..
.....tttttttt..KKGGGNKKKKKKKKKKKGGGNKK..tttttttt..
.....tUtttttt..KKGGGGKKMMMKMMMKKGGGGKK..ttttttUt..
.....tUtttttt..KKGGGGKKMMMKMMMKKGGGGKK..ttttttUt..
.....tUtttttt..KKGGGGKKMMMKMMMKKGGGGKK..ttttttUt..
.....tttttttt..KKGGGGKKgggggggKKGGGGKK..tttttttt..
.....tttttttt..KKGGGGKKgggggggKKGGGGKK..tttttttt..
.....tttttttt..KKNNNNKKgggggggKKNNNNKK..tttttttt..
.....tttttttt..KKKKKKKKgggggggKKKKKKKK..tttttttt..
.....tttttttt..KKKKKKKKgggggggKKKKKKKK..tttttttt..
.....tttttttt..KKKKKKKKgggggggKKKKKKKK..tttttttt..
.....tttttttt..KKKKKKKKNNNNNNNKKKKKKKK..tttttttt..
.....tttttttt..KKKKKKKNoooooooNKKKKKKK..tttttttt..
.....ttttttttWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE
```
Right side (looking from the right):
```
...............MM..MM..MM..MM..MM..MM.............
...............MMM.MMM.MMM.MMM.MMM.MMM............
...............MMM.MMM.MMM.MMM.MMM.MMM............
...............KKKKKKKKKKKKKKKKKKKKKKK............
...............KKKKKKKKKKKKKKKKKKKKKKK............
...............KUKKKUKKKUKKKUKKKUKKKUK............
...............KUKKKUKKKUKKKUKKKUKKKUK............
.....MMMMMMMM..KKKKKKKKKKKKKKKKKKKKKKK..MMMMMMMM..
.....MMMMMMMM..KKKKKKKKKKKKKKKKKKKKKKK..MMMMMMMM..
.....MMMMMMMM..KKKKKKKKKKKKKKKKKKKKKKK..MMMMMMMM..
.....tttttttt..KKNGGNKKKNGGGNKKKGGGNKK..tttttttt..
.....tUtttttt..KKNGGGKKKNGGGNKKKGGGNKK..ttttttUt..
.....tUtttttt..KKNGGGKKKNGGGNKKKGGGNKK..ttttttUt..
.....tUtttttt..KKNGGGKKKNGGGNKKKGGGNKK..ttttttUt..
.....tttttttt..KKNGGGKKKNGGGNKKKGGGNKK..tttttttt..
.....tttttttt..KKNGGGKKKNGGGNKKKGGGNKK..tttttttt..
.....tttttttt..KKNNNNKKKNNNNNKKKNNNNKK..tttttttt..
.....tttttttt..KKKKKKKKKKKKKKKKKKKKKKK..tttttttt..
.....tttttttt..KKKKKKKKKKKKKKKKKKKKKKK..tttttttt..
.....tttttttt..KKKKKKKKKKKKKKKKKKKKKKK..tttttttt..
.....tttttttt..KKKKKKKKKKKKKKKKKKKKKKK..tttttttt..
.....tttttttt..KKKKKKKKKKKKKKKKKKKKKKK..tttttttt..
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
```
Cut at z=11 (the letters at that height: doors, rooms, stairs):
```
..................................................
..................................................
..................................................
..................................................
..................................................
.....tttttttt...........................tttttttt..
.....tttttttt...........................tttttttt..
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttt..
.....ttttt................................tttttt..
.....ttttt................................tttttt..
.....ttttt................................ttttt...
.......WWW................................WWW.....
.......WWW................................WWW.....
.......WWW.....KKNGGGKKKNGGGKKKKGGGKKK....WWW.....
.......WWW.....KKK..KKKKK...KKKK...KKK....WWW.....
.......WWW.....NK....KKK.kkkKKKK...KKN....WWW.....
.......WWW.....G.........kkkkkk......G....WWW.....
.......WWW.....G.........kkkkkk......G....WWW.....
.......WWW.....GK........kkkkkk....KKG....WWW.....
.......WWW.....KKK.......kkkkkk....KKK....WWW.....
.......WWW.....KKK.......kkkkk.....KKK....WWW.....
.......WWW.....KKK.................KKK....WWW.....
.......WWW.....NK..................KKN....WWW.....
.......WWW.....G.....................G....WWW.....
.......WWW.....G.....................G....WWW.....
.......WWW.....G.....................G....WWW.....
.......WWW.....KKK.................KKN....WWW.....
.......WWW.....KKK.................KKK....WWW.....
.......WWW.....KKK.................KKK....WWW.....
.......WWW.....KKK.................KKK....WWW.....
.......WWW.....G.....................G....WWW.....
.......WWW.....G.....................G....WWW.....
.......WWW.....G.....................G....WWW.....
.......WWW.....KK...KKKoooooooKK...KKN....WWW.....
.......WWW.....KK...KKKoooooooKK...KKK....WWW.....
.......WWW.....KKGGGGKKoooooooKKGGGGK.....WWW.....
.......WWW................................WWW.....
.......WWW................................WWW.....
.....ttttt................................tttttt..
.....ttttt................................tttttt..
.....ttttttttWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
.....ttttttttWWWWWWWWWNoooooooNWWWWWWWWWtttttttt..
.....tttttttt...........................tttttttt..
.....tttttttt...........................tttttttt..
.....ttttttt............................ttttttt...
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
.....tttttttt...........................tttttttt..
.....tttttttt...........................tttttttt..
.....tttttttt...........................tttttttt..
.....tttttttt...........................tttttttt..
.....tttttttt...........................tttttttt..
.....ttttt................................tttttt..
.....ttttt................................tttttt..
.....ttttt.................................tttt...
..................................................
..................................................
...............KKNGGGKKKNGGGKKKKGGGKKK............
...............KKK..KKKKK...KKKK...KKK............
...............NK....KKK....KKKK...KKN............
...............G.....................G............
...............G.....................G............
...............GK..................KKG............
...............KKK.................KKK............
...............KKK.................KKK............
...............KKK.................KKK............
...............NK..................KKN............
...............G.....................G............
...............G.....................G............
...............G.....................G............
...............KKK.................KKN............
...............KKK.................KKK............
...............KKK.................KKK............
...............KKK.................KKK............
...............G.....................G............
...............G.....................G............
...............G.....................G............
...............KK...KKKKKKKKKKKK...KKN............
...............KK...KKKKKKKKKKKK...KKK............
...............KKGGGGKKKKKKKKKKKGGGGK.............
..................................................
..................................................
.....ttttt................................tttttt..
.....ttttt................................tttttt..
.....ttttttt...........ggggggg..........tttttttt..
.....tttttttt.........gggggggg..........tttttttt..
.....tttttttt.........gggggggg..........tttttttt..
.....tttttttt...........................tttttttt..
.....tttttttt...........................tttttttt..
.....ttttttt............................ttttttt...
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
EEEEEMtMttMMMEEEEEEEEEEEEEEEEEEEEEEEEEEEMMttMtMMEE   00000ppppnppp000000000000000000000000000pppnpppp00
EEEEEMttttttMEEEEEEEEEEEEEEEEEEEEEEEEEEEMttttttEEE   00000pnnnnnnp000000000000000000000000000pnnnnnnp00
EEEEEtttttttMEEEEEEEEEEEEEEEEEEEEEEEEEEEtttttttMEE   00000pnnnnnnpcccccccccccccccccccccccccccpnnnnnnp00
EEEEEttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttttEEE   00000nnnnnnnncccccccccccccccccccccccccccnnnnnnnp00
EEEEEMttttttMWWWWWWWWWWWWWWWWWWWWWWWWWWWMtttttttEE   00000pnnnnnppcccccccccccccccccccccccccccppnnnnnn00
EEEEEtttttcccccccccccccccccccccccccccccccccttttMEE   00000pnnnn00000000000000000000000000000000nnnnnp00
EEEEEMttttcccccccccccccccccccccccccccccccccttttMEE   00000pnnnp00000000000000000000000000000000pnnnnp00
EEEEEMttMMcccccccccccccccccccccccccccccccccWtMMEEE   00000pnppp00000000000000000000000000000000ppnppp00
EEEEEEEEWWcccccccccccccccccccccccccccccccccWWEEEEE   0000000ccc00000000000000000000000000000000ccc00000
EEEEEEEEWWcccccccccccccccccccccccccccccccccWWEEEEE   0000000ccc0000000hhhh000hhhhh00hhhhh000000ccc00000
EEEEEEEEWWcccccMMKKMMKKMMKKMMKKMMKKMMMcccccWWEEEEE   0000000ccc00000vvvsvvvsvvvsvvvsvvvsvvv0000ccc00000
EEEEEEEEWWcccccMKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKKKKKKKKKKKKKKKKKKKKccccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE   0000000ccc00000sssssssssssssssssssssss0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKccccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE   0000000ccc00000sssssssssssssssssssssss0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKNcccccWWEEEEE   0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKNcccccWWEEEEE   0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE   0000000ccc00000sssssssssssssssssssssss0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKccccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE   0000000ccc00000sssssssssssssssssssssss0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKccccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   0000000ccc00000vvvsvvvsvvvsvvvsvvvsvvv0000ccc00000
EEEEEEEEWWcccccccNNNNccnnnnnnnccNNNNcccccccWWEEEEE   0000000ccc000000hhhhh0000000000hhhhh000000ccc00000
EEEEEEEEWWcccccccccccccnnnnnnncccccccccccccWWEEEEE   0000000ccc00000000000000000000000000000000ccc00000
EEEEEEEEWWcccccccccccccnnnnnnncccccccccccccWWEEEEE   00000pnppp00000000000000000000000000000000pppnpp00
EEEEEMttttcccccccccccccnnnnnnncccccccccccccttttMEE   00000pnnnp00000000000000000000000000000000pnnnnp00
EEEEEMttttcccccccccccccnnnnnnncccccccccccccttttEEE   00000pnnnn00000000000000000000000000000000nnnnnp00
EEEEEttttttMMWWWWWWWWWNMMggMgMNWWWWWWWWWMttttttMEE   00000nnnnnnppcccccccccmmmjmmmmccccccccccppnnnnnp00
EEEEEttttttttWWWWWWWWWNgggggggNWWWWWWWWWttttttttEE   00000pnnnnnnncccccccccmjjjjjjmccccccccccnnnnnnnn00
EEEEEMtttttttWWWWWWWWWNMMgrMrMEWWWWWWWWWtttttttEEE   00000pnnnnnnpcccccccccmmmjmmmmccccccccccpnnnnnnp00
EEEEEtttttttMEEEEEEEEEErrrrrrrEEEEEEEEEEMttttttMEE   00000pnnnnnnp000000000000000000000000000pnnnnnnp00
EEEEEMttttttMEEEEEEEEEErrrrrrrEEEEEEEEEEMttttttMEE   00000ppppnppp000000000000000000000000000pppnpppp00
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
### Seed 3: plan and heights side by side
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEMtMttMMMEEEEEEEEEEEEEEEEEEEEEEEEEEEMMttMtMMEE   00000ppppnppp000000000000000000000000000pppnpppp00
EEEEEMttttttMEEEEEEEEEEEEEEEEEEEEEEEEEEEMttttttMEE   00000pnnnnnnp000000000000000000000000000pnnnnnnp00
EEEEEtttttttMEEEEEEEEEEEEEEEEEEEEEEEEEEEtttttttEEE   00000pnnnnnnpcccccccccccccccccccccccccccpnnnnnnp00
EEEEEttttttttWWWWWWWWWWWWWWWWWWWWWWWWWWWttttttttEE   00000nnnnnnnncccccccccccccccccccccccccccnnnnnnnn00
EEEEEMttttttMWWWWWWWWWWWWWWWWWWWWWWWWWWWMttttttMEE   00000pnnnnnppcccccccccccccccccccccccccccppnnnnnp00
EEEEEtttttcccccccccccccccccccccccccccccccccttttEEE   00000pnnnn00000000000000000000000000000000nnnnnp00
EEEEEMttttcccccccccccccccccccccccccccccccccttttMEE   00000pnnnp00000000000000000000000000000000pnnnnp00
EEEEEMMMtMcccccccccccccccccccccccccccccccccMMtEEEE   00000pppnp00000000000000000000000000000000pppnpp00
EEEEEEEEWWcccccccccccccccccccccccccccccccccWWEEEEE   0000000ccc00000000000000000000000000000000ccc00000
EEEEEEEEWWcccccccccccccccccccccccccccccccccWWEEEEE   0000000ccc0000000hhhh000hhhhh00hhhhh000000ccc00000
EEEEEEEEWWcccccMMKKMMKKMMKKMMKKMMKKMMMcccccWWEEEEE   0000000ccc00000vvvsvvvsvvvsvvvsvvvsvvv0000ccc00000
EEEEEEEEWWcccccMKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKKKKKKKKKKKKKKKKKKKKNcccccWWEEEEE   0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE   0000000ccc0000hsssssssssssssssssssssss0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKccccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE   0000000ccc00000sssssssssssssssssssssss0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKNcccccWWEEEEE   0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE   0000000ccc0000hsssssssssssssssssssssss0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKccccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE   0000000ccc00000sssssssssssssssssssssss0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMKKFFFFFFFFFFFFFFFFFKKMcccccWWEEEEE   0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKNcccccWWEEEEE   0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccKKKFFFFFFFFFFFFFFFFFKKKcccccWWEEEEE   0000000ccc0000hsssssssssssssssssssssss0000ccc00000
EEEEEEEEWWcccccMKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   0000000ccc0000hvsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMKKKKKKKKKKKKKKKKKKKKKMcccccWWEEEEE   0000000ccc00000vsssssssssssssssssssssv0000ccc00000
EEEEEEEEWWcccccMMNKMMcKMMnKMMnKMMNKMMccccccWWEEEEE   0000000ccc00000vvvsvvvsvvvsvvvsvvvsvvv0000ccc00000
EEEEEEEEWWcccccccccccccnnnnnnncccccccccccccWWEEEEE   0000000ccc00000000000000000000000000000000ccc00000
EEEEEEEEWWcccccccccccccnnnnnnncccccccccccccWWEEEEE   0000000ccc00000000000000000000000000000000ccc00000
EEEEEMMttMcccccccccccccnnnnnnncccccccccccccMMttMEE   00000pppnp00000000000000000000000000000000pppnpp00
EEEEEMttttcccccccccccccnnnnnnncccccccccccccttttMEE   00000pnnnp00000000000000000000000000000000pnnnnp00
EEEEEtttttcccccccccccccnnnnnnncccccccccccctttttEEE   00000pnnnnnppcccccccccmmmmjmmmccccccccccppnnnnnp00
EEEEEtttttttMWWWWWWWWWNgggggggNWWWWWWWWWttttttttEE   00000nnnnnnnpcccccccccmjjjjjjmccccccccccpnnnnnnn00
EEEEEMttttttMWWWWWWWWWNggggggMNWWWWWWWWWtttttttMEE   00000pnnnnnnpcccccccccmmmmjmmmccccccccccnnnnnnnp00
EEEEEttttttttEEEEEEEEEErrrrrrrEEEEEEEEEEMttttttEEE   00000pnnnnnnn000000000000000000000000000pnnnnnnp00
EEEEEMttttttEEEEEEEEEEErrrrrrrEEEEEEEEEEMttttttMEE   00000pnnnnnnp000000000000000000000000000pnnnnnnp00
EEEEEMMEtMEMEEEEEEEEEEErrrrrrrEEEEEEEEEEMEMEtMMEEE   00000pppnpppp000000000000000000000000000ppppnppp00
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
How much the plans of the seeds differ: 0.15 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 100×100×80, 168 nodi, 624 passi, finito in 477 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=centro, E=terreno (marcatore), h=honey, w=white, s=slate, d=dead, dark, m=magenta, c=cortile, n=lastricato, W=cinta muraria, t=torre, G=vetro, r=strada, y=yellow, P=Purple, z=z, f=pavimento del mastio, F=solaio del mastio, K=mura del mastio, g=corpo di guardia, O=porta, o=assi della porta, N=stipite, T=scala, k=gradini, U=feritoia, M=merli, #90=#000000 (marcatore), #91=#000000 (marcatore), #92=#000000 (marcatore), #94=#000000 (marcatore), #93=terreno di prova (marcatore), #95=solaio di prova, #96=pavimento di prova, #97=? (marcatore).
Alla fine: t 40634, K 38655, W 28420, o 4260, E 3725, k 2720, U 2544, F 2290, c 2050, M 1752, G 1704, N 1676, f 1225, g 837, O 240, n 150, r 150.
  #3 map scala 1/5 1/5 1: ×1, 400 celle x0-19 y0-19 z0-79, passi 1
#4-33 all×23, prl×2, one×1: 289 celle x2-18 y2-19 z0, passi 2-35
   #40 map scala 5 5 1: ×1, 10000 celle x0-99 y0-99 z0-79, passi 36
#41-42 all×2: 29000 celle x30-74 y30-74 z0-20, passi 37-56
   #43 all . w → w K passi=18: ×18, 26100 celle x30-74 y30-74 z20-38, passi 57-74, w→K 13050, .→w 13050
   #44 all . w → w U passi=14: ×14, 20300 celle x30-74 y30-74 z38-52, passi 75-88, w→U 10150, .→w 10150
   #45 all . w → w K passi=12: ×12, 17400 celle x30-74 y30-74 z52-64, passi 89-100, w→K 8700, .→w 8700
#46-51 prl×2, all×4: 13250 celle x30-74 y30-74 z0-64, passi 101-168
   #52 all . h → h . passi=31: ×31, 63550 celle x35-69 y35-69 z1-32, passi 169-199, h→. 31775, .→h 31775
#53-54 all×2: 14450 celle x35-69 y35-69 z2-33, passi 200-230
   #55 all . h → h . (+1) passi=31: ×31, 75950 celle x35-69 y35-69 z33-64, passi 231-261, h→. 31775, .→h 31775, s→. 6200, .→s 6200
     r1 . h → h . ×31775; r2 . s → s . ×6200
   #56 prl h → F (+1): ×1, 1225 celle x35-69 y35-69 z64, passi 262, h→F 1025, s→F 200
     r1 h → F ×1025; r2 s → F ×200
   #57 all . y → y W passi=27: ×27, 55350 celle x15-89 y15-89 z0-27, passi 263-289, y→W 27675, .→y 27675
   #58 prl y → W: ×1, 1025 celle x15-89 y15-89 z27, passi 290, y→W 1025
   #59 all . z → z t passi=51: ×51, 81600 celle x10-94 y10-94 z0-51, passi 291-341, z→t 40800, .→z 40800
#60-78 prl×2, all×5: 12265 celle x10-94 y10-94 z0-51, passi 342-417
#79-108 all×10, prl×4: 17590 celle x45-64 y35-89 z0-32, passi 418-516
#119-120 all×1, prl×1: 15157 celle x29-75 y29-75 z6-51, passi 517-518
#121-143 prl×10, all×8: 22173 celle x29-75 y29-75 z6-51, passi 519-586
#144-168 prl×3, all×7: 17499 celle x10-94 y10-94 z6-70, passi 587-622
Senza effetto (non hanno mai cambiato una cella):
#15 all cEEEEEE → *ccc*** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#16 all cE/*c → *c/**: le celle cercate c'erano, ma mai disposte come nel pattern
#17 all cEEEEEE → *cc**** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#18 all cE/*c → *c/**: le celle cercate c'erano, ma mai disposte come nel pattern
#34 one Wccccc/Wccccc/Wccccc/Wccccc/Wccccc → *vvaaa/*vvaaa/*vvaaa/*vvaaa/*vvaaa passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#35 prl v → a: in quel momento nella griglia non c'erano celle "v"
#36 all ac → *v passi=1: in quel momento nella griglia non c'erano celle "a"
#37 all vc/*v → *v/**: in quel momento nella griglia non c'erano celle "v"
#38 one ccccc/ccccc/ccccc/ccccc/ccccc → *****/*****/**Q**/*****/***** passi=1: le celle cercate c'erano, ma mai disposte come nel pattern
#64 all . a → a f passi=1: in quel momento nella griglia non c'erano celle "a"
#65 all . a → a . passi=31: in quel momento nella griglia non c'erano celle "a"
#66 prl a → R: in quel momento nella griglia non c'erano celle "a"
… e altri 54
Fix it and answer with the whole program.

## Risposta

<!--
  Forte:
  - Mastio (h pavimento, w mura, s zona scala, d porta del mastio): al centro, 2 piani coperti con terrazza merlata e scala interna lungo la parete posteriore; sala ampia (almeno 30x35 voxel liberi davanti alla scala).
  - Cortile (c cortile, n lastricato, Q pozzo): circonda il mastio; compatto a Large, si espande dove il terreno prosegue (a Huge e Gargantuan).
  - Caserma (a pavimento, v mura): annesso lungo l'interno della cinta quando il cortile è ampio (Huge+).
  - Cinta muraria (W mura, t torri d'angolo, G corpo di guardia, r strada): racchiude il cortile, con torri sugli spigoli esterni e corpo di guardia sul fronte collegato al bordo.
  Variazione tra i semi: profondità del mastio, lato della caserma, posizione del pozzo.
  Scala: a Large il mastio con cortile compatto, cinta, torri e corpo di guardia; a Huge cortile ampio con pozzo e caserma; a Gargantuan cortile ancora più esteso.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwsdmcnQavWtGr">
    <rule in="E" out="E"/>
    <rule in="H" out="H"/>

    <!-- Mastio attorno a H: 4 dietro, 3 davanti (+1 a caso), 3 per lato (interno 7x8 o 7x9 celle) -->
    <all in="E/[Hh]" out="h/*" symmetry="()" steps="4"/>
    <all in="[Hh]/E" out="*/h" symmetry="()" steps="3"/>
    <prl in="h/E" out="*/h" p="0.5" steps="1" symmetry="()"/>
    <all in="[Hh]E" out="*h" symmetry="(x)" steps="3"/>
    <all in="hE" out="*w"/>
    <all in="wE/*w" out="*w/**"/>

    <!-- Zona scala nel mastio: lungo il muro posteriore, 2 celle di pianerottolo a sinistra, 4 celle di scala, 1 cella d'uscita -->
    <one in="wwwwwwwww/whhhhhhhw/whhhhhhhw" out="*********/***ssss**/***ssss**" symmetry="()" steps="1"/>

    <!-- Cortile attorno al mastio: 1 cella di base (Large), poi si espande dove c'è terreno libero (Huge e Gargantuan) -->
    <all in="wE" out="*c" steps="1"/><all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*ccc***" steps="1"/><all in="cE/*c" out="*c/**"/>
    <all in="cEEEEEE" out="*cc****" steps="1"/><all in="cE/*c" out="*c/**"/>

    <!-- Cinta muraria attorno al cortile -->
    <all in="cE" out="*W" steps="1"/><all in="WE/*W" out="*W/**"/>

    <!-- Torri d'angolo 3x3 sugli spigoli esterni della cinta -->
    <all in="EE/EW" out="**/*t"/>
    <all steps="1"><rule in="t[EW]" out="*t"/><rule in="t*/*[EW]" out="**/*t"/></all>

    <!-- Via d'uscita dal centro verso il fronte: porta del mastio d, lastricato n, corpo di guardia G, strada r -->
    <all in="H/h" out="*/m" symmetry="()" steps="1"/>
    <all in="m/h" out="*/m" symmetry="()"/>
    <all in="m/w" out="*/d" symmetry="()" steps="1"/>
    <all in="[dn]/c" out="*/n" symmetry="()"/>
    <all in="[nG]/W" out="*/G" symmetry="()"/>
    <all in="[Gr]/E" out="*/r" symmetry="()"/>
    <all in="dw" out="*d" symmetry="(x)" steps="1"/>
    <all in="nc" out="*n" symmetry="(x)" steps="1"/>
    <all in="GW" out="*G" symmetry="(x)" steps="1"/>
    <all in="rE" out="*r" symmetry="(x)" steps="1"/>
    <prl><rule in="m" out="h"/><rule in="H" out="h"/></prl>

    <!-- Caserma lungo l'interno della cinta (solo se il cortile è abbastanza ampio) -->
    <one in="Wccccc/Wccccc/Wccccc/Wccccc/Wccccc" out="*vvaaa/*vvaaa/*vvaaa/*vvaaa/*vvaaa" symmetry="(x)" steps="1"/>
    <prl in="v" out="a"/>
    <all in="ac" out="*v" steps="1"/>
    <all in="vc/*v" out="*v/**"/>

    <!-- Pozzo nel cortile (solo dove c'è uno spazio 5x5 libero) -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- Livello B e C: scala reale (ogni cella del piano diventa 5x5 voxel) -->
    <map scale="5 5 1" values="BEhwsdcnQavytPzfFKWVgRqOoNTkUGM#20#21#90#91#92#94">
      <rule in="E" out="EEEEE/EEEEE/EEEEE/EEEEE/EEEEE"/>
      <rule in="h" out="hhhhh/hhhhh/hhhhh/hhhhh/hhhhh"/>
      <rule in="w" out="wwwww/wwwww/wwwww/wwwww/wwwww"/>
      <rule in="s" out="sssss/sssss/sssss/sssss/sssss"/>
      <rule in="d" out="ddddd/ddddd/ddddd/ddddd/ddddd"/>
      <rule in="c" out="ccccc/ccccc/ccccc/ccccc/ccccc"/>
      <rule in="n" out="nnnnn/nnnnn/nnnnn/nnnnn/nnnnn"/>
      <rule in="r" out="rrrrr/rrrrr/rrrrr/rrrrr/rrrrr"/>
      <rule in="Q" out="QQQQQ/QqqqQ/QqqqQ/QqqqQ/QQQQQ"/>
      <rule in="a" out="aaaaa/aaaaa/aaaaa/aaaaa/aaaaa"/>
      <rule in="v" out="vvvvv/vvvvv/vvvvv/vvvvv/vvvvv"/>
      <rule in="W" out="yyyyy/yyyyy/yyyyy/yyyyy/yyyyy"/>
      <rule in="t" out="zzzzz/zzzzz/zzzzz/zzzzz/zzzzz"/>
      <rule in="G" out="PPPPP/PPPPP/PPPPP/PPPPP/PPPPP"/>

      <union symbol="+" values="KWgtV"/>
      <union symbol="=" values="fF"/>
      <union symbol="%" values="KWgt"/>

      <!-- Altezze: mura del mastio (65 voxel, due fasce finestre) -->
      <all in="B w" out="w K" steps="6"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w K" steps="18"/>
      <all in="B w" out="w U" steps="14"/>
      <all in="B w" out="w K" steps="12"/>
      <prl in="w" out="K"/>

      <!-- Porta del mastio (seme O a z=0, poi muro K sopra) -->
      <all in="B d" out="d O" steps="1"/>
      <all in="B d" out="d K" steps="63"/>
      <prl in="d" out="K"/>

      <!-- Pavimenti, scala e solai del mastio (2 piani coperti + terrazza) -->
      <all steps="1"><rule in="B h" out="h f"/><rule in="B s" out="s f"/></all>
      <all in="B s" out="s T" steps="1"/>
      <all in="B h" out="h B" steps="31"/>
      <all in="B s" out="s B" steps="30"/>
      <all steps="1"><rule in="B h" out="h F"/><rule in="B s" out="s F"/></all>
      <all steps="31"><rule in="B h" out="h B"/><rule in="B s" out="s B"/></all>
      <prl><rule in="h" out="F"/><rule in="s" out="F"/></prl>

      <!-- Cinta muraria (28 voxel) -->
      <all in="B y" out="y W" steps="27"/>
      <prl in="y" out="W"/>

      <!-- Torri d'angolo (52 voxel) -->
      <all in="B z" out="z t" steps="51"/>
      <prl in="z" out="t"/>

      <!-- Corpo di guardia (44 voxel, seme porta O a z=0) -->
      <all in="B P" out="P O" steps="1"/>
      <all in="B P" out="P g" steps="42"/>
      <prl in="P" out="g"/>

      <!-- Caserma (33 voxel con tetto) -->
      <all in="B a" out="a f" steps="1"/>
      <all in="B a" out="a B" steps="31"/>
      <prl in="a" out="R"/>
      <all in="B v" out="v V" steps="32"/>
      <prl in="v" out="R"/>

      <!-- Pozzo (8 voxel) -->
      <all in="B Q" out="Q W" steps="7"/>
      <prl in="Q" out="W"/>

      <!-- Parti incluse: porte, scala, finestre, merli e feritoie -->
      <import file="part-door"/>
      <import file="part-stair"/>
      <import file="part-window"/>
      <prl in="U" out="K"/>
      <import file="part-battlements"/>
      <import file="part-slits"/>
    </map>
  </map>

  <color symbol="B" value="000000" hidden="True"/>
  <color symbol="E" value="6E8B4B" name="terreno" hidden="True"/>
  <color symbol="H" value="C2B280" name="centro"/>
  <color symbol="f" value="B89F7D" name="pavimento del mastio" area="keep"/>
  <color symbol="F" value="A68D6A" name="solaio del mastio" area="keep"/>
  <color symbol="K" value="8B867E" name="mura del mastio" area="keep"/>
  <color symbol="W" value="6D6A64" name="cinta muraria" area="wall"/>
  <color symbol="t" value="5C5954" name="torre" area="tower"/>
  <color symbol="g" value="524E49" name="corpo di guardia" area="gatehouse"/>
  <color symbol="V" value="968E80" name="mura della caserma" area="barracks"/>
  <color symbol="R" value="A34E3C" name="tetto della caserma" area="barracks"/>
  <color symbol="c" value="8B9A5B" name="cortile" area="courtyard"/>
  <color symbol="n" value="A69E8E" name="lastricato" area="courtyard"/>
  <color symbol="r" value="B5A78C" name="strada" area="road"/>
  <color symbol="q" value="4B7FA3" name="acqua del pozzo" area="courtyard"/>
  <color symbol="O" value="6E472B" name="porta"/>
  <color symbol="o" value="4E311D" name="assi della porta"/>
  <color symbol="N" value="4A4640" name="stipite"/>
  <color symbol="k" value="9C7A54" name="gradini"/>
  <color symbol="T" value="9C7A54" name="scala"/>
  <color symbol="G" value="9EC5D6" name="vetro"/>
  <color symbol="M" value="7A766F" name="merli"/>
  <color symbol="U" value="2B2926" name="feritoia"/>
  <color symbol="#20" value="000000" hidden="True"/>
  <color symbol="#21" value="000000" hidden="True"/>
  <color symbol="#90" value="000000" hidden="True"/>
  <color symbol="#91" value="000000" hidden="True"/>
  <color symbol="#92" value="000000" hidden="True"/>
  <color symbol="#94" value="000000" hidden="True"/>

  <action name="open" label="Apri la porta">
    <all><rule in="O" out="#20"/><rule in="o" out="#21"/></all>
  </action>
  <action name="close" label="Chiudi la porta">
    <all><rule in="#20" out="O"/><rule in="#21" out="o"/></all>
  </action>
</sequence>
