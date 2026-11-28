# model.sculpt · gemini-4-neon · 35 s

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
It does not pass: taglia Enorme, seme 1: stanze: una stanza a terra di 1,1 caselle² non si raggiunge a piedi dalla porta: apri una porta (part-door) nella parete che la separa dalle altre
What the game made of it, in text:
### Seed 1 at huge: grid 150×150×120, one character = 3×3 cells (the back at the top, the front at the bottom; «.» empty)
Letters: E terreno, c cortile, n lastricato, W cinta muraria, t torre, G vetro, r strada, f pavimento del mastio, F solaio del mastio, K mura del mastio, V mura della caserma, g corpo di guardia, R tetto della caserma, q acqua del pozzo, O porta, o assi della porta, N stipite, k gradini, U feritoia, M merli
Plan (the letter on top of every column):
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE
EEEEEMtttMEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEtttEEEE
EEEEEtttttEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEtttttEEE
EEEEEtttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttEEE
EEEEEttttMWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWtttttEEE
EEEEEtttcccccccccccccccccccccccccccccccccccttttEEE
EEEEEEEWcccccccccccccccccccccccccccccccccccWWEEEEE
EEEEEEEWcccccccccccccccccccccccccccccccccccWWEEEEE
EEEEEEEWcccccccccccccccccccccccccccccccccccWWEEEEE
EEEEEEEWcccccccccccccccccccccccccccccccccccWWEEEEE
EEEEEEEWcccccccccccccccccccccccccccccccccccWWEEEEE
EEEEEEEWcccccccccccccccccccccccccccccccccccWWEEEEE
EEEEEEEWcccccccccccccccccccccccccccccccccccWWEEEEE
EEEEEEEWcccccccccccccccccccccccccccccccccccWWEEEEE
EEEEEEEWcccccccccccccccccccccccccccccccccccWWEEEEE
EEEEEEEWccccccccccMKKKKKKKKKKKKKKccccccccccWWEEEEE
EEEEEEEWccccccccccKKFFFFFFFFFFFKKccccccccccWWEEEEE
EEEEEEEWccccccccccKKFFFFFFFFFFFFKccccccccccWWEEEEE
EEEEEEEWccccccccccNKFFFFFFFFFFFFKMcccccccccWWEEEEE
EEEEEEEWccccccccccKKFFFFFFFFFFFFKKcccccccccWWEEEEE
EEEEEEEWccccccccccMKFFFFFFFFFFFFKccccccccccWWEEEEE
EEEEEEEWccccccccccKKFFFFFFFFFFFFKccccccccccWWEEEEE
EEEEEEEWccccccccccKKFFFFFFFFFFFFKccccccccccWWEEEEE
EEEEEEEWRRRRRRRRRRKKFFFFFFFFFFFFKNcccccccccWWEEEEE
EEEEEEEWRRRRRRRRRRNKFFFFFFFFFFFFKMcccccccccWWEEEEE
EEEEEEEWRRRRRRRRRRKKFFFFFFFFFFFFKccccccccccWWEEEEE
EEEEEEEWRRRRRRRRRRRKFFFFFFFFFFFFKccccccccccWWEEEEE
EEEEEEEWRRRRRRRRRRKKFFFFFFFFFFFFKccccccccccWWEEEEE
EEEEEEEWRRRRRRRRRRKKFFFFFFFFFFFFKNcccccccccWWEEEEE
EEEEEEEWRRRRRRRRRRNKFFFFFFFFFFFFKMcccccccccWWEEEEE
EEEEEEEWRRRRRRRRRRKKFFFFFFFFFFFFKccccccccccWWEEEEE
EEEEEEEWRRRRRRRRRRKKKKKKKKKKKKKKKccccccMcccWWEEEEE
EEEEEEEWRRRRRRRRRRMKKKKKKKKKKKKKKcccccMMcccWWEEEEE
EEEEEEEWRRRRRRRRRRcccccnnnnncccccccccccccccWWEEEEE
EEEEEEEWRRRRRRRRRRcccccnnnnncccccccccccccccWWEEEEE
EEEEEEEWcccccccccccccccnnnnncccccccccccccccWWEEEEE
EEEEEEEWcccccccccccccccnnnnncccccccccccccccWWEEEEE
EEEEEEEWcccccccccccccccnnnnncccccccccccccccWWEEEEE
EEEEEtttcccccccccccccccnnnnncccccccccccccccMttMEEE
EEEEEttttccccccccccccccnnnnncccccccccccccccttttEEE
EEEEEtttttWWWWWWWWWWWWWNggggMWWWWWWWWWWWWWtttttEEE
EEEEEtttttEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEtttttEEE
EEEEEMttttEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEttttMEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE
EEEEEEEEEEEEEEEEEEEEEEErrrrrEEEEEEEEEEEEEEEEEEEEEE
```
Heights (the top of every column, from 0 to z: 36 steps of the height of the grid):
```
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000hhhhh0000000000000000000000000000000hhhhhh000
00000hfffh0000000000000000000000000000000hffffh000
00000fffff8888888888888888888888888888888ffffff000
00000hfffh8888888888888888888888888888888hhfffh000
00000hffh0000000000000000000000000000000000hffh000
00000hhhh0000000000000000000000000000000000hfhh000
00000088800000000000000000000000000000000008800000
00000088800000000000000000000000000000000008800000
00000088800000000000000000000000000000000008800000
00000088800000000000000000000000000000000008800000
00000088800000000000000000000000000000000008800000
00000088800000000000000000000000000000000008800000
00000088800000000000000000000000000000000008800000
000000888000000000lljllllllljlllll0000000008800000
000000888000000000ljjjjjjjjjjjjjjl0000000008800000
000000888000000000ljjjjjjjjjjjjjjl0000000008800000
000000888000000000ljjjjjjjjjjjjjjl0000000008800000
000000888000000000ljjjjjjjjjjjjjjl0000000008800000
000000888000000000jjjjjjjjjjjjjjjj0000000008800000
000000888000000000ljjjjjjjjjjjjjjl0000000008800000
000000888000000000ljjjjjjjjjjjjjjl0000000008800000
000000888000000000ljjjjjjjjjjjjjjl0000000008800000
000000889999999999ljjjjjjjjjjjjjjl0000000008800000
000000889999999999ljjjjjjjjjjjjjjl0000000008800000
000000889999999999jjjjjjjjjjjjjjjj0000000008800000
000000889999999999ljjjjjjjjjjjjjjl0000000008800000
000000889999999999ljjjjjjjjjjjjjjl0000000008800000
000000889999999999ljjjjjjjjjjjjjjl0000000008800000
000000889999999999ljjjjjjjjjjjjjjl0000000008800000
000000889999999999ljjjjjjjjjjjjjjl0000000008800000
000000889999999999ljjjjjjjjjjjjjjl0000440008800000
000000889999999999lljllllllljlllll0000440008800000
0000008899999999999bbbb000000bbbb00000000008800000
00000088999999999990000000000000000000000008800000
00000088800000000000000000000000000000000008800000
00000088800000000000000000000000000000000008800000
00000088800000000000000000000000000000000008800000
00000hhhh0000000000000000000000000000000000hfhh000
00000hfffh8888888888888eeeeee888888888888hhfffh000
00000hfffh8888888888888edddde888888888888hffffh000
00000hfffh8888888888888eedeee888888888888hffffh000
00000hhhhh0000000000000000000000000000000hhhfhh000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
00000000000000000000000000000000000000000000000000
```
Front (looking from the front; the sky at the top):
```
...................M.M..M..M.M..M.................
..................MM.MM.M.MM.MM.M.................
..................KKKKKKKKKKKKKKK.................
..................KKKKKKKKKKKKKKK.................
..................KKKKKKKKKKKKKKK.................
.....MMMMM........KKKKKKKKKKKKKKK.........MMMMM...
.....MMMMM........KKKKKKKKKKKKKKK.........MMMMM...
.....ttttt........KKGGKKMKMMKKGGK.........ttttt...
.....ttttt........KKGGKMMMMMKKGGK.........ttttt...
.....ttttt........KKGGKgggggKKGGK.........ttttt...
.....ttttt........KKGGKgggggKKGGK.........ttttt...
.....ttttt........KKKKKgggggKKKKK.........ttttt...
.....ttttt........KKKKKgggggKKKKK.........ttttt...
.....tttttVVVVVVVVKKKKKgggggKKKKK.........ttttt...
.....tttttVVVVVVVVKKKKKNooooOKKKKW.......tttttt...
.....tttttWWWWWWWWWWWWWNooooOWWWWWWWWWWWWWttttt...
.....tttttWWWWWWWWWWWWWNooooOWWWWWWWWWWWWWttttt...
.....tttttWWWWWWWWWWWWWNooooOWWWWWWWWWWWWWttttt...
.....tttttWWWWWWWWWWWWWNooooOWWWWWWWWWWWWWttttt...
.....tttttWWWWWWWWWWWWWNooooOWWWWWWWWWWWWWttttt...
.....tttttWWWWWWWWWWWWWNooooOWWWWWWWWWWWWWttttt...
.....tttttWWWWWWWWWWWWWNooooOWWWWWWWWWWWWWttttt...
.....tttttWWWWWWWWWWWWWNooooOWWWWWWWWWWWWWttttt...
.....tttttWWWWWWWWWWWWWrooooEWWWWWWWWWWWWWttttt...
```
Right side (looking from the right):
```
.................M..M.M...M.M..M..M...............
.................M.MM.MM.MM.MM.M.MM...............
.................KKKKKKKKKKKKKKKKKK...............
.................KKKKKKKKKKKKKKKKKK...............
.................KKKKKKKKKKKKKKKKKK...............
...MM.MM.........KKKKKKKKKKKKKKKKKK.....MMMMM.....
...MM.MM.........KKKKKKKKKKKKKKKKKK.....MMMMM.....
...ttttt.........KKKGGKKKGGKKKGGKKK.....ttttt.....
...ttttt.........KKKGGKKKGGKKKGGKKK.....ttttt.....
...ttttt.........KKKGGKKKGGKKKGGKKK.....ttttt.....
...ttttt.........KKKGGKKKGGKKKGGKKK.....ttttt.....
...ttttt.........KKKKKKKKKKKKKKKKKK.....ttttt.....
...ttttt.........KKKKKKKKKKKKKKKKKK.....ttttt.....
...ttttt.........KKKKKKKKKKKKKKKKKKVV...ttttt.....
...tttttt.......WKKKKKKKKKKKKKKKKKKVV...ttttt.....
...tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
...tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
...tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
...tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
...tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
...tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
...tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
...tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
...tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt.....
```
Cut at z=11 (the letters at that height: doors, rooms, stairs):
```
..................................................
..................................................
..................................................
.....ttttt................................tttt....
.....ttttt................................ttttt...
.....tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt...
.....tttttWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWttttt...
.....ttt...................................tttt...
......tW...................................WW.....
.......W...................................WW.....
.......W...................................WW.....
.......W...................................WW.....
.......W...................................WW.....
.......W...................................WW.....
.......W...................................WW.....
.......W...................................WW.....
.......W...................................WW.....
.......W..........KK..KKK..KKK..K..........WW.....
.......W.................kkkk...K..........WW.....
.......W.................kkkk...K..........WW.....
.......W..........KK.....kkkk..............WW.....
.......W..........KK.....kkk...............WW.....
.......W..........KK............K..........WW.....
.......W..........KK............K..........WW.....
.......W..........KK............K..........WW.....
.......WVVVVVVVVVVKK.......................WW.....
.......WVVVVVVVVVVKK.......................WW.....
.......W.........VKK............K..........WW.....
.......W.........VKK............K..........WW.....
.......W.........VKK............K..........WW.....
.......W.........VKK.......................WW.....
.......W.........VKK.......................WW.....
.......W.........VKK............K..........WW.....
.......W.........VKKKKKoooooK...K..........WW.....
.......W.........VKKKKKoooooKK..K......M...WW.....
.......WVVVVVVVVVV.........................WW.....
.......WVVVVVVVVVV.........................WW.....
.......W...................................WW.....
.......W...................................WW.....
.......W...................................WW.....
.....ttt...................................tttt...
.....tttt..................................tttt...
.....tttttWWWWWWWWWWWWWooooooWWWWWWWWWWWWWttttt...
.....ttttt...............................tttttt...
.....ttttt................................ttttt...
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
.....ttttt................................tttt....
.....ttttt................................ttttt...
.....ttttt................................ttttt...
.....ttttt................................ttttt...
.....ttt...................................tttt...
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................................................
..................KK..KKK..KKK..K.................
..................KK............K.................
..................KK............K.................
..................................................
..................................................
..................KK............K.................
..................KK............K.................
..................KK............K.................
..................................................
..................................................
..................KK............K.................
..................KK............K.................
..................KK............K.................
..................................................
..................................................
..................KK............K.................
..................KK..KKKKKKK...K.................
..................KK..KKKKKKKK..K.................
..................................................
..................................................
..................................................
..................................................
..................................................
.....ttt...................................tttt...
.....tttt..................................tttt...
.....ttttt.............ggggg..............ttttt...
.....ttttt................................ttttt...
.....ttttt................................ttttt...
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
### Seed 1: plan and heights side by side
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEMMttMtMEEEEEEEEEEEEEEEEEEEEEEEMtMttMMEEEEE   0000000pppnpppp0000000000000000000000ppppnppp00000
EEEEEEEEtttttttEEEEEEEEEEEEEEEEEEEEEEEtttttttEEEEE   0000000pnnnnnnn0000000000000000000000pnnnnnnp00000
EEEEEEEEtttttttEEEEEEEEEEEEEEEEEEEEEEEtttttttEEEEE   0000000pnnnnnnpccccccccccccccccccccccpnnnnnnp00000
EEEEEEEEtttttttWWWWWWWWWWWWWWWWWWWWWWWtttttttEEEEE   0000000pnnnnnnpccccccccccccccccccccccnnnnnnnp00000
EEEEEEEEttttttMWWWWWWWWWWWWWWWWWWWWWWWtttttttEEEEE   0000000nnnnnnppccccccccccccccccccccccppnnnnnn00000
EEEEEEEEtttttccccccccccccccccccccccccccctttttEEEEE   0000000pnnnnn000000000000000000000000000nnnnp00000
EEEEEEEEttttMcccccccccccccccccccccccccccMttttEEEEE   0000000pnnnnp000000000000000000000000000pnnnp00000
EEEEEEEEEtMMcccccNNNNcccNNNNMccMNNNMccccMMMtMEEEEE   0000000ppnppp00vvvsvvvsvvvsvvvsvvvsvvv00pppnp00000
EEEEEEEEEEWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWEEEEEEE   0000000000ccc00sssssssssssssssssssssss00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKcccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWEEEEEEE   0000000000ccc0hsssssssssssssssssssssss00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWEEEEEEE   0000000000ccc00sssssssssssssssssssssss00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWEEEEEEE   0000000000ccc0hsssssssssssssssssssssss00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKcccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWEEEEEEE   0000000000ccc0hsssssssssssssssssssssss00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWEEEEEEE   0000000000ccc00sssssssssssssssssssssss00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKcccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWEEEEEEE   0000000000ccc00vvvsvvvsvvvsvvvsvvvsvvv00ccc0000000
EEEEEEEEttMMMccccNNNNccnnnnnnnccNNNNccccMMttMEEEEE   0000000ppnppp000hhhhh0000000000hhhhh0000pppnp00000
EEEEEEEEttttcccccccccccnnnnnnncccccccccctttttEEEEE   0000000pnnnnp000000000000000000000000000pnnnp00000
EEEEEEEEtttttccccccccccnnnnnnncccccccccctttttEEEEE   0000000pnnnnnppcccccccmmmjmmmmcccccccppnnnnnp00000
EEEEEEEEtttttttWWWWWWWNgggggggNWWWWWWWtttttttEEEEE   0000000pnnnnnnpcccccccmjjjjjjmcccccccpnnnnnnn00000
EEEEEEEEtttttttWWWWWWWNggggggMNWWWWWWWtttttttEEEEE   0000000nnnnnnnpcccccccmmmjmmmmcccccccpnnnnnnp00000
EEEEEEEEtttttttEEEEEEEErrrrrrrEEEEEEEEtttttttEEEEE   0000000pnnnnnnn0000000000000000000000nnnnnnnp00000
EEEEEEEEtttttttEEEEEEEErrrrrrrEEEEEEEEtttttttEEEEE   0000000pnnnnnnp0000000000000000000000pnnnnnnp00000
EEEEEEEEMEMtEMMEEEEEEEErrrrrrrEEEEEEEEMMtEMEMEEEEE   0000000ppppnppp0000000000000000000000pppnpppp00000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
### Seed 2: plan and heights side by side
```
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEMMttMtMEEEEEEEEEEEEEEEEEEEEEEEMtMttMMEEEEE   0000000pppnpppp0000000000000000000000ppppnppp00000
EEEEEEEEtttttttEEEEEEEEEEEEEEEEEEEEEEEtttttttEEEEE   0000000pnnnnnnn0000000000000000000000pnnnnnnp00000
EEEEEEEEtttttttEEEEEEEEEEEEEEEEEEEEEEEtttttttEEEEE   0000000pnnnnnnpccccccccccccccccccccccpnnnnnnp00000
EEEEEEEEtttttttWWWWWWWWWWWWWWWWWWWWWWWtttttttEEEEE   0000000nnnnnnnpccccccccccccccccccccccnnnnnnnn00000
EEEEEEEEttttttMWWWWWWWWWWWWWWWWWWWWWWWtttttttEEEEE   0000000pnnnnnppccccccccccccccccccccccppnnnnnp00000
EEEEEEEEtttttccccccccccccccccccccccccccctttttEEEEE   0000000pnnnnn000000000000000000000000000nnnnp00000
EEEEEEEEttttMcccccccccccccccccccccccccccMttttEEEEE   0000000pnnnnp000000000000000000000000000pnnnp00000
EEEEEEEEMMtWcccccNNNNcccNNNNMccMNNNMccccMttMMEEEEE   0000000pppnpp00vvvsvvvsvvvsvvvsvvvsvvv00pnppp00000
EEEEEEEEEEWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWEEEEEEE   0000000000ccc00sssssssssssssssssssssss00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKcccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWEEEEEEE   0000000000ccc0hsssssssssssssssssssssss00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWEEEEEEE   0000000000ccc00sssssssssssssssssssssss00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWEEEEEEE   0000000000ccc0hsssssssssssssssssssssss00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKcccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWEEEEEEE   0000000000ccc0hsssssssssssssssssssssss00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKNccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKFFFFFFFFFFFFFFFFFKKMccWWWEEEEEEE   0000000000ccc0hvsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKKccWWWEEEEEEE   0000000000ccc00sssssssssssssssssssssss00ccc0000000
EEEEEEEEEEWWWccKKKFFFFFFFFFFFFFFFFFKKcccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWEEEEEEE   0000000000ccc00vsssssssssssssssssssssv00ccc0000000
EEEEEEEEEEWWWccMKKKKKKKKKKKKKKKKKKKKKMccWWWEEEEEEE   0000000000ccc00vvvsvvvsvvvsvvvsvvvsvvv00ccc0000000
EEEEEEEEttMMMccccNNNNccnnnnnnnccNNNNccccMMttMEEEEE   0000000ppnppp000hhhhh0000000000hhhhh0000pppnp00000
EEEEEEEEttttcccccccccccnnnnnnncccccccccctttttEEEEE   0000000pnnnnp000000000000000000000000000pnnnp00000
EEEEEEEEtttttccccccccccnnnnnnncccccccccctttttEEEEE   0000000pnnnnnppcccccccmmmjmmmmcccccccppnnnnnp00000
EEEEEEEEtttttttWWWWWWWNgggggggNWWWWWWWtttttttEEEEE   0000000pnnnnnnpcccccccmjjjjjjmcccccccpnnnnnnp00000
EEEEEEEEtttttttWWWWWWWNggggggMNWWWWWWWtttttttEEEEE   0000000nnnnnnnncccccccmmmjmmmmcccccccnnnnnnnn00000
EEEEEEEEtttttttEEEEEEEErrrrrrrEEEEEEEEtttttttEEEEE   0000000pnnnnnnp0000000000000000000000pnnnnnnp00000
EEEEEEEEtttttttEEEEEEEErrrrrrrEEEEEEEEtttttttEEEEE   0000000pnnnnnnp0000000000000000000000pnnnnnnp00000
EEEEEEEEMMtEMEMEEEEEEEErrrrrrrEEEEEEEEMMtEMEMEEEEE   0000000pppnpppp0000000000000000000000pppnpppp00000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
EEEEEEEEEEEEEEEEEEEEEEErrrrrrrEEEEEEEEEEEEEEEEEEEE   00000000000000000000000000000000000000000000000000
```
How much the plans of the seeds differ: 0.53 (0 the same building, 1 nothing in common; a building that varies stays between 0.15 and 0.6).
Here is what the program did when the game ran it, node by node:
Traccia, seme 156122244: griglia 150×150×120, 166 nodi, 737 passi, finito in 785 ms.
x sinistra→destra, y fondo→davanti, z basso→alto; «.» è la cella vuota; #n è il nodo nell'ordine dell'XML; ×n quante volte ha agito.
Lettere: H=centro, E=terreno (marcatore), h=honey, w=white, s=slate, d=dead, dark, m=magenta, c=cortile, n=lastricato, Q=aQua, a=alive, gray, v=olive, W=cinta muraria, t=torre, G=vetro, r=strada, y=yellow, P=Purple, z=z, f=pavimento del mastio, F=solaio del mastio, K=mura del mastio, V=mura della caserma, g=corpo di guardia, R=tetto della caserma, O=porta, o=assi della porta, N=stipite, T=scala, k=gradini, U=feritoia, M=merli, #90=#000000 (marcatore), #91=#000000 (marcatore), #92=#000000 (marcatore), #94=#000000 (marcatore), #93=terreno di prova (marcatore), #95=solaio di prova, #96=pavimento di prova, #97=? (marcatore).
Alla fine: W 50924, K 46287, t 40574, V 13600, E 8475, c 7175, o 4260, F 2990, U 2748, k 2720, f 2200, M 1920, N 1526, G 1464, R 1050, g 837, n 300, r 300, O 240, q 9.
  #3 map scala 1/5 1/5 1: ×1, 900 celle x0-29 y0-29 z0-119, passi 1
#4-36 all×27, prl×3, one×3: 660 celle x3-27 y2-29 z0, passi 2-55
   #38 map scala 5 5 1: ×1, 22500 celle x0-149 y0-149 z0-119, passi 56
#39-40 all×2: 33000 celle x55-99 y50-104 z0-20, passi 57-76
#41-42 all×2: 52800 celle x55-99 y50-104 z20-52, passi 77-108
#43-49 all×5, prl×2: 33850 celle x55-99 y50-104 z0-64, passi 109-188
   #50 all . h → h . passi=31: ×31, 85250 celle x60-94 y55-99 z1-32, passi 189-219, h→. 42625, .→h 42625
#51-52 all×2: 15150 celle x60-94 y55-99 z2-33, passi 220-250
   #53 all . h → h . (+1) passi=31: ×31, 97650 celle x60-94 y55-99 z33-64, passi 251-281, h→. 42625, .→h 42625, s→. 6200, .→s 6200
     r1 . h → h . ×42625; r2 . s → s . ×6200
   #54 prl h → F (+1): ×1, 1575 celle x60-94 y55-99 z64, passi 282, h→F 1375, s→F 200
     r1 h → F ×1375; r2 s → F ×200
   #55 all . y → y W passi=27: ×27, 98550 celle x20-134 y15-129 z0-27, passi 283-309, y→W 49275, .→y 49275
   #56 prl y → W: ×1, 1825 celle x20-134 y15-129 z27, passi 310, y→W 1825
   #57 all . z → z t passi=51: ×51, 81600 celle x15-139 y10-134 z0-51, passi 311-361, z→t 40800, .→z 40800
#58-63 prl×2, all×4: 47325 celle x15-139 y10-134 z0-51, passi 362-438
#64-65 prl×1, all×1: 27825 celle x25-54 y75-109 z0-32, passi 439-471
#66-117 prl×6, all×15: 31756 celle x25-119 y49-129 z0-51, passi 472-611
#118-166 prl×14, all×18: 50320 celle x15-139 y10-134 z0-70, passi 612-735
Senza effetto (non hanno mai cambiato una cella):
#69 all S#93 → *S passi=20: in quel momento nella griglia non c'erano celle "S", ""
#70 all S/#93 → */S passi=1: in quel momento nella griglia non c'erano celle "S", ""
#71 all . S → S * passi=39: in quel momento nella griglia non c'erano celle "S"
#72 one #93#93#93#93#93#93#93#93#93#93#93#93#93/SSSSSSS… → *************/*OOOOOOOOOOO*/*OOOOOOOOOOO* passi=1: in quel momento nella griglia non c'erano celle "", "S"
#73 prl #93 → . passi=1: in quel momento nella griglia non c'erano celle ""
#78 all S#93 → *S passi=27: in quel momento nella griglia non c'erano celle "S", ""
#79 all S/#93 → */S passi=17: in quel momento nella griglia non c'erano celle "S", ""
#80 prl SSSSS/SSSSS/SSSSS/SSSSS/SSSSS → *****/*****/**#96**/*****/***** passi=1: in quel momento nella griglia non c'erano celle "S"
#81 all . S → S * passi=63: in quel momento nella griglia non c'erano celle "S"
#82 all . #96 → I * passi=1: in quel momento nella griglia non c'erano celle ""
#83 all . I → I * passi=30: in quel momento nella griglia non c'erano celle "I"
#84 all . I → #95 * passi=1: in quel momento nella griglia non c'erano celle "I"
… e altri 35
Fix it and answer with the whole program.

## Risposta

<!--
  Forte:
  - Mastio (h pavimento, w mura, s zona scala, d porta del mastio): al centro, 2 piani coperti con terrazza merlata e scala interna lungo la parete posteriore; sala ampia (almeno 30x35 voxel liberi davanti alla scala).
  - Cortile (c cortile, n lastricato, Q pozzo): circonda il mastio; compatto a Large, si espande dove il terreno prosegue (a Huge e Gargantuan).
  - Caserma (a pavimento, v mura, b porta della caserma): annesso lungo l'interno della cinta quando il cortile è ampio (Huge+), con porta aperta sul cortile.
  - Cinta muraria (W mura, t torri d'angolo, G corpo di guardia, r strada): racchiude il cortile, con torri sugli spigoli esterni e corpo di guardia sul fronte collegato al bordo.
  Variazione tra i semi: profondità del mastio, lato della caserma, posizione del pozzo.
  Scala: a Large il mastio con cortile compatto, cinta, torri e corpo di guardia; a Huge cortile ampio con pozzo e caserma; a Gargantuan cortile ancora più esteso.
-->
<sequence values="BHE" symmetry="(xy)" soil="E" origin="bottom">
  <map scale="1/5 1/5 1" values="BHEhwsdmcnQavbWtGr">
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
    <one in="avc/avc/avc" out="*b*/*b*/*b*" steps="1"/>

    <!-- Pozzo nel cortile (solo dove c'è uno spazio 5x5 libero) -->
    <one in="ccccc/ccccc/ccccc/ccccc/ccccc" out="*****/*****/**Q**/*****/*****" steps="1"/>

    <!-- Livello B e C: scala reale (ogni cella del piano diventa 5x5 voxel) -->
    <map scale="5 5 1" values="BEhwsdcnQavbytPzfFKWVgRqOoNTkUGM#20#21#90#91#92#94">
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
      <rule in="b" out="bbbbb/bbbbb/bbbbb/bbbbb/bbbbb"/>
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

      <!-- Caserma (33 voxel con tetto e porta verso il cortile) -->
      <all in="B a" out="a f" steps="1"/>
      <all in="B a" out="a B" steps="31"/>
      <prl in="a" out="R"/>
      <all in="B v" out="v V" steps="32"/>
      <prl in="v" out="R"/>
      <all in="B b" out="b O" steps="1"/>
      <all in="B b" out="b V" steps="31"/>
      <prl in="b" out="R"/>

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
